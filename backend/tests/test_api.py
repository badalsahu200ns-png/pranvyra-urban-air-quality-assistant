import sys
import os
import tempfile
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.database import set_db_path_for_testing
from app.services.rate_limiter import voice_rate_limiter

from app.main import health_check
from app.api.air_quality import get_current_air_quality, simulate_scenario, list_quick_cities
from app.api.family_planner import generate_family_recommendations
from app.api.indoor_air import audit_indoor_air
from app.api.daily_routine import generate_routine
from app.api.green_impact import calculate_green_impact_api
from app.api.ai_copilot import chat_with_copilot
from app.api.community import submit_community_report
from app.api.feedback import submit_feedback
from app.models.schemas import (
    SimulationRequest,
    FamilyProfile,
    IndoorAirAuditRequest,
    DailyRoutineRequest,
    GreenImpactAction,
    CopilotChatRequest,
    CommunityReportRequest,
    FeedbackRequest,
)
from app.services.cpcb_aqi import compute_indian_naqi, calculate_sub_index
from app.services.impact_calculator import calculate_sustainability_impact
from fastapi import HTTPException


class PranvyraDirectTestSuite(unittest.TestCase):
    def setUp(self):
        self._tmp_dir = tempfile.TemporaryDirectory()
        set_db_path_for_testing(os.path.join(self._tmp_dir.name, "test_api.db"))
        voice_rate_limiter.reset()

    def tearDown(self):
        set_db_path_for_testing(None)
        voice_rate_limiter.reset()
        self._tmp_dir.cleanup()

    def test_health_check(self):
        """Validates /health endpoint."""
        res = health_check()
        self.assertEqual(res["status"], "healthy")
        self.assertEqual(res["service"], "pranvyra-backend")

    def test_cpcb_aqi_calculation(self):
        """Verifies CPCB piecewise linear formula on standard breakpoints."""
        # PM2.5 = 25 ug/m3 -> Good (0-50)
        si_pm25 = calculate_sub_index("pm25", 25.0)
        self.assertIsNotNone(si_pm25)
        self.assertLessEqual(si_pm25, 50)

        # PM2.5 = 150 ug/m3 -> Very Poor (301-400)
        si_very_poor = calculate_sub_index("pm25", 150.0)
        self.assertIsNotNone(si_very_poor)
        self.assertGreaterEqual(si_very_poor, 301)
        self.assertLessEqual(si_very_poor, 400)

        # Complete Indian NAQI computation
        pollutants = {
            "pm25": 140.0,
            "pm10": 220.0,
            "no2": 45.0,
            "so2": 15.0,
            "co": 1.2,
            "o3": 35.0,
        }
        res = compute_indian_naqi(pollutants)
        self.assertTrue(res["is_valid"])
        self.assertEqual(res["dominant_pollutant"], "PM25")
        self.assertEqual(res["category"], "Very Poor")

    def test_empty_city_validation(self):
        """Mandatory Test 1: Empty city input produces validation error (HTTP 422)."""
        with self.assertRaises(HTTPException) as ctx:
            get_current_air_quality(city="   ")
        self.assertEqual(ctx.exception.status_code, 422)

    def test_invalid_aqi_scenario(self):
        """Mandatory Test 2: Invalid AQI scenario is rejected by Pydantic."""
        with self.assertRaises(Exception):
            SimulationRequest(
                scenario_name="Invalid Negative",
                pm25=-10.0,
                pm10=50.0
            )

    def test_valid_manual_scenario_labelled(self):
        """Mandatory Test 3: Valid manual scenario generates clearly labelled scenario response."""
        req = SimulationRequest(
            scenario_name="Heavy Smog Peak",
            pm25=210.0,
            pm10=340.0,
            no2=65.0,
            so2=25.0,
            co=2.5,
            o3=40.0
        )
        res = simulate_scenario(req)
        self.assertTrue(res.is_scenario)
        self.assertIn("SIMULATED SCENARIO", res.provenance_warning)
        self.assertGreater(res.aqi, 250)

    def test_city_environmental_changes(self):
        """Mandatory Test 4: Changing city updates environmental info (Bhubaneswar vs Delhi)."""
        res_bbsr = get_current_air_quality(city="Bhubaneswar")
        res_delhi = get_current_air_quality(city="Delhi")

        self.assertNotEqual(res_bbsr.location.latitude, res_delhi.location.latitude)
        self.assertEqual(res_bbsr.location.name, "Bhubaneswar")
        self.assertEqual(res_delhi.location.name, "Delhi")

    def test_family_profile_guidance_variations(self):
        """Mandatory Test 5: Changing family selections changes recommendations."""
        prof_adults = FamilyProfile(adults=True)
        res_adults = generate_family_recommendations(prof_adults, aqi=180)
        recs_adults = [r.id for r in res_adults.recommendations]

        prof_vulnerable = FamilyProfile(
            infants=True,
            respiratory_sensitivities=True,
            two_wheeler_commute=True
        )
        res_vulnerable = generate_family_recommendations(prof_vulnerable, aqi=180)
        recs_vulnerable = [r.id for r in res_vulnerable.recommendations]

        self.assertIn("rec_infants", recs_vulnerable)
        self.assertIn("rec_respiratory", recs_vulnerable)
        self.assertIn("rec_two_wheeler", recs_vulnerable)
        self.assertNotIn("rec_infants", recs_adults)

    def test_indoor_air_audit_budget_brackets(self):
        """Verifies indoor air audit returns all 4 budget categories with disclaimers."""
        req = IndoorAirAuditRequest(
            room_type="bedroom",
            incense_or_coils=True,
            cooking_type="lpg_exhaust"
        )
        res = audit_indoor_air(req)
        self.assertIn("Free / ₹0", res.interventions_by_budget)
        self.assertIn("Under ₹500", res.interventions_by_budget)
        self.assertIn("₹500–₹1,000", res.interventions_by_budget)
        self.assertIn("Above ₹1,000", res.interventions_by_budget)
        self.assertIn("Houseplants", res.plant_nuance_note)

    def test_daily_routine_optimizer(self):
        """Verifies daily routine generates 4 distinct time windows with scientific rationale."""
        req = DailyRoutineRequest(city="Bhubaneswar", aqi=190)
        res = generate_routine(req)
        self.assertEqual(len(res.slots), 4)
        slot_ids = [s.slot_id for s in res.slots]
        self.assertListEqual(slot_ids, ["early_morning", "afternoon", "evening", "night"])

    def test_green_impact_documented_assumptions(self):
        """Mandatory Test 10: Green impact calculations use documented assumptions and separate GHG from criteria pollutants."""
        req = GreenImpactAction(action_type="public_transit", frequency_per_week=5, trip_distance_km=15.0)
        res = calculate_green_impact_api(req)
        self.assertGreater(res.co2e_avoided_kg_monthly, 0)
        self.assertGreater(res.monthly_financial_savings_inr, 0)
        self.assertIn("TERI", res.methodology_and_assumptions)
        self.assertIn("pm25", res.local_pollutants_reduced_grams)
        self.assertIn("no2", res.local_pollutants_reduced_grams)

    def test_copilot_structured_response(self):
        """Mandatory Test 8 & 9: Gemini copilot returns structured JSON with evidence, recommendations, and disclaimers."""
        req = CopilotChatRequest(
            prompt="Is it safe for my child to play outdoors in Bhubaneswar today?",
            language="en",
            context_location="Bhubaneswar",
            context_aqi=160
        )
        res = chat_with_copilot(req)
        self.assertIsNotNone(res.summary)
        self.assertIsNotNone(res.current_evidence)
        self.assertGreater(len(res.recommendations), 0)
        self.assertIsNotNone(res.explanation)
        self.assertGreater(len(res.sources), 0)

    def test_community_report_unverified_label(self):
        """Mandatory Test 15: Community reports are labelled unverified."""
        req = CommunityReportRequest(
            city="Bhubaneswar",
            locality="Nayapalli",
            hazard_type="waste_burning",
            description="Leaf pile smoke near park corner."
        )
        res = submit_community_report(req)
        self.assertEqual(res.status, "UNVERIFIED")
        self.assertIn("UNVERIFIED", res.disclaimer)

    def test_feedback_word_limit_enforcement(self):
        """Verifies feedback endpoint enforces word cap, validation, and generates ref ID."""
        # 1. Valid feedback
        req_valid = FeedbackRequest(
            username="Pooja Sharma",
            email="pooja.sharma@example.com",
            phone="9876543210",
            category="Feature Request",
            message="The daily routine optimizer has helped my family avoid morning smog in Patia."
        )
        res_valid = submit_feedback(req_valid)
        self.assertEqual(res_valid.status, "success")
        self.assertTrue(res_valid.reference_id.startswith("FB-"))
        self.assertEqual(res_valid.recipient_email, "badalsahu200ns@gmail.com")

        # 2. Invalid feedback exceeding 1,000 words
        too_long_message = "word " * 1005
        with self.assertRaises(ValueError):
            FeedbackRequest(
                username="Test User",
                email="test@example.com",
                message=too_long_message
            )





    def test_voice_session_creation(self):
        """Validates ElevenLabs voice session endpoint returns session or graceful fallback."""
        from app.api.voice import create_voice_session
        res = create_voice_session()
        self.assertIn(res.status, ["ok", "fallback"])
        self.assertIn(res.provider, ["elevenlabs", "web_speech_api"])
        self.assertIsNotNone(res.agent_id)
        self.assertIn("en", res.supported_languages)
        self.assertIn("hi", res.supported_languages)

    def test_voice_query_turn_processing(self):
        """Validates spoken voice query execution with Gemini copilot and speech formatting."""
        from app.api.voice import handle_voice_query
        from app.models.schemas import VoiceQueryRequest
        req = VoiceQueryRequest(
            transcript="Is it safe for children to play outside in Bhubaneswar?",
            language="en",
            context_location="Bhubaneswar",
            context_aqi=140
        )
        res = handle_voice_query(req)
        self.assertEqual(res.transcript, req.transcript)
        self.assertIsNotNone(res.spoken_text)
        self.assertIsNotNone(res.display_summary)
        self.assertGreater(len(res.recommendations), 0)
        self.assertIn(res.provider, ["deterministic_cpcb_fallback", "gemini_flash_copilot"])

    def test_daily_clean_air_briefing_six_components(self):
        """Validates My Daily Clean-Air Briefing contains all 6 required components."""
        from app.api.voice import get_daily_clean_air_briefing
        briefing = get_daily_clean_air_briefing(city="Bhubaneswar", language="en")
        self.assertEqual(briefing.city, "Bhubaneswar")
        self.assertIn("current_conditions", briefing.components)
        self.assertIn("dominant_pollutant_concern", briefing.components)
        self.assertIn("outdoor_activity_window", briefing.components)
        self.assertIn("family_precautions", briefing.components)
        self.assertIn("indoor_ventilation_guidance", briefing.components)
        self.assertIn("sustainable_action", briefing.components)
        self.assertIsNotNone(briefing.spoken_briefing_en)
        self.assertIsNotNone(briefing.spoken_briefing_hi)
        self.assertIsNotNone(briefing.optimal_activity_window)

    def test_voice_tool_execution(self):
        """Validates domain tool execution through voice agent gateway."""
        from app.api.voice import execute_voice_tool
        from app.models.schemas import VoiceToolExecutionRequest
        req = VoiceToolExecutionRequest(
            tool_name="get_air_quality",
            arguments={"location": "Bhubaneswar"},
            context={"location": "Bhubaneswar"}
        )
        res = execute_voice_tool(req)
        self.assertEqual(res["status"], "success")
        self.assertEqual(res["tool_name"], "get_air_quality")
        self.assertIn("aqi", res["result"])
        self.assertIn("category", res["result"])

    def test_daily_routine_dynamic_optimal_window(self):
        """Verifies daily routine calculates dynamic optimal exercise window."""
        req_moderate = DailyRoutineRequest(city="Bhubaneswar", aqi=145)
        res_moderate = generate_routine(req_moderate)
        self.assertIsNotNone(res_moderate.optimal_exercise_window)
        self.assertIsNotNone(res_moderate.optimal_exercise_window_hi)
        self.assertIn("12:30", res_moderate.optimal_exercise_window)

        req_severe = DailyRoutineRequest(city="Delhi", aqi=350)
        res_severe = generate_routine(req_severe)
        self.assertIn("Indoors", res_severe.optimal_exercise_window)

    def test_nearest_caaqms_station_by_coordinates(self):
        """Verifies nearest CAAQMS reference registry matching by GPS coordinates."""
        from app.services.openaq import find_nearest_station_by_coords
        # Coords close to Bhubaneswar
        res_bbsr = find_nearest_station_by_coords(20.30, 85.82)
        self.assertEqual(res_bbsr["city"], "Bhubaneswar")
        self.assertLess(res_bbsr["distance_km"], 15.0)
        self.assertEqual(res_bbsr["provenance"], "REFERENCE_REGISTRY")
        self.assertIn("latitude", res_bbsr)
        self.assertIn("longitude", res_bbsr)

        # Coords close to Delhi (Anand Vihar)
        res_delhi = find_nearest_station_by_coords(28.65, 77.30)
        self.assertEqual(res_delhi["city"], "Delhi")
        self.assertLess(res_delhi["distance_km"], 15.0)

    def test_family_air_guardian_plan(self):
        """Verifies Family Air Guardian prioritized actions for multi-demographic household."""
        from app.api.family_planner import generate_guardian_plan
        from app.models.schemas import FamilyGuardianProfile
        prof = FamilyGuardianProfile(
            infants=True,
            senior_citizens=True,
            outdoor_workers=True,
            commute_mode="two_wheeler",
            cooking_style="lpg_no_exhaust",
            incense_or_coils=True
        )
        res = generate_guardian_plan(prof, aqi=185, city="Bhubaneswar")
        self.assertEqual(res.city, "Bhubaneswar")
        self.assertEqual(res.current_aqi, 185)
        self.assertGreaterEqual(len(res.actions), 4)
        action_ids = [a.id for a in res.actions]
        self.assertIn("guardian_infants_microenv", action_ids)
        self.assertIn("guardian_outdoor_workers", action_ids)
        self.assertIn("guardian_two_wheeler_shield", action_ids)
        # Verify action fields have required metadata
        for action in res.actions:
            self.assertIn(action.priority, ["CRITICAL", "HIGH", "MODERATE", "LOW"])
            self.assertIn(action.cost_tier, ["FREE", "UNDER_500", "MODERATE"])
            self.assertTrue(len(action.scientific_evidence) > 0)
            self.assertTrue(len(action.limitations) > 0)

    def test_indoor_sensor_evaluation_room_check(self):
        """Verifies Room-Check 4-tier methodology (GREEN, YELLOW, RED, UNKNOWN)."""
        from app.api.indoor_air import evaluate_sensor_reading
        from app.models.schemas import IndoorSensorReadingRequest
        # Test 1: High CO2 triggers RED
        req_red = IndoorSensorReadingRequest(
            room_id="bedroom_1",
            room_name="Master Bedroom",
            timestamp="2026-11-18T10:00:00Z",
            co2_ppm=1250.0,
            pm25_ugm3=22.0,
            temperature_c=23.0,
            relative_humidity_pct=50.0
        )
        res_red = evaluate_sensor_reading(req_red)
        self.assertEqual(res_red.overall_status, "RED")
        co2_eval = next(p for p in res_red.parameters if p.parameter == "co2_ppm")
        self.assertEqual(co2_eval.status, "RED")
        pm25_eval = next(p for p in res_red.parameters if p.parameter == "pm25_ugm3")
        self.assertEqual(pm25_eval.status, "GREEN")
        # Unmeasured parameter MUST be UNKNOWN
        voc_eval = next(p for p in res_red.parameters if p.parameter == "voc_index")
        self.assertEqual(voc_eval.status, "UNKNOWN")

        # Test 2: Completely unmeasured room MUST be UNKNOWN, never GREEN
        req_unmeasured = IndoorSensorReadingRequest(
            room_id="study_1",
            room_name="Study Room",
            timestamp="2026-11-18T10:00:00Z"
        )
        res_unmeasured = evaluate_sensor_reading(req_unmeasured)
        self.assertEqual(res_unmeasured.overall_status, "UNKNOWN")

    def test_personal_activity_exposure_calculation(self):
        """Verifies AirSafe physical C * t exposure indicator and respiration multipliers."""
        from app.api.daily_routine import calculate_personal_exposure
        from app.models.schemas import ActivityExposureRequest
        req = ActivityExposureRequest(
            activity_type="RUNNING",
            duration_minutes=30,
            time_of_day="06:30 AM",
            location="Bhubaneswar",
            pm25_ugm3=80.0
        )
        res = calculate_personal_exposure(req)
        # Raw C * t: 80 * (30/60) = 40.0 ug*h/m3
        self.assertEqual(res.concentration_time_indicator, 40.0)
        # Respiration multiplier for RUNNING: 4.8x -> 40.0 * 4.8 = 192.0 ug*h/m3
        self.assertEqual(res.activity_adjusted_indicator, 192.0)
        self.assertIn("12:30 PM", res.alternative_window)

    def test_exposure_aware_route_comparison(self):
        """Verifies AQI-Navigation honestly reports insufficient live corridor coverage."""
        from app.api.routing import compare_route_exposure
        from app.models.schemas import RouteComparisonRequest
        req = RouteComparisonRequest(
            origin="Patia, Bhubaneswar",
            destination="Master Canteen, Bhubaneswar",
            travel_mode="WALKING",
            departure_time="08:30 AM"
        )
        res = compare_route_exposure(req)
        self.assertFalse(res.has_sufficient_coverage)
        self.assertEqual(res.routes, [])
        self.assertIsNone(res.recommended_route_id)
        self.assertIn("Insufficient", res.limitations_disclosure)


if __name__ == "__main__":
    unittest.main()
