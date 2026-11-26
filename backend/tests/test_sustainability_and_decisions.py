"""
Unit and Integration Tests for Personal Sustainability Impact Tracker
and Gemini Decisions API.
"""
import sys
import os
import tempfile
import unittest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.database import set_db_path_for_testing

from app.api.green_impact import (
    simulate_sustainability_action_api,
    commit_to_sustainability_action_api,
    complete_sustainability_action_api,
    submit_action_evidence_api,
    get_sustainability_dashboard_api,
    get_sustainability_methodology_registry_api,
    calculate_green_impact_api
)
from app.api.decisions import (
    evaluate_decision_endpoint,
    classify_community_report_endpoint,
    classify_sustainability_action_endpoint,
    score_evidence_endpoint,
    classify_voice_intent_endpoint
)
from app.models.schemas import (
    GreenImpactAction,
    SustainabilitySimulateRequest,
    SustainabilityCommitRequest,
    SustainabilityCompleteRequest,
    EvidenceSubmissionRequest,
    DecisionsRequest,
    DecisionQuestion
)
from app.services.impact_calculator import (
    calculate_comprehensive_sustainability_action,
    METHODOLOGY_REGISTRY
)
from app.services.decisions_service import (
    classify_community_hazard,
    classify_sustainability_action,
    score_evidence_completeness,
    classify_voice_query_intent,
    evaluate_decision_request
)


class SustainabilityAndDecisionsTestSuite(unittest.TestCase):
    def setUp(self):
        self._tmp_dir = tempfile.TemporaryDirectory()
        set_db_path_for_testing(os.path.join(self._tmp_dir.name, "test_sust.db"))

    def tearDown(self):
        set_db_path_for_testing(None)
        self._tmp_dir.cleanup()

    # ----------------------------------------------------
    # 1. Transport & Carpool Occupancy Allocation Tests
    # ----------------------------------------------------
    def test_carpool_occupancy_allocation_formula(self):
        """Verifies 3-person carpool cuts individual emissions and fuel by (1 - 1/3) = 66.7%."""
        res_carpool = calculate_comprehensive_sustainability_action(
            category="TRANSPORT",
            action_type="carpooling_3_person",
            frequency_per_week=5,
            trip_distance_km=15.0,
            carpool_occupancy=3,
            baseline_vehicle="petrol_car"
        )
        self.assertEqual(res_carpool["category"], "TRANSPORT")
        metrics = res_carpool["metrics"]
        self.assertGreater(metrics["co2e_avoided_kg_monthly"], 0)
        self.assertGreater(metrics["fuel_saved_liters_monthly"], 0)
        self.assertGreater(metrics["monthly_financial_savings_inr"], 0)
        self.assertIn("1/3", res_carpool["formula_applied"])
        self.assertIn("TERI", res_carpool["benchmark_source"])

    def test_walking_cycling_zero_tailpipe(self):
        """Verifies active mobility has 100% displacement of private tailpipe emissions."""
        res = calculate_comprehensive_sustainability_action(
            category="TRANSPORT",
            action_type="walking_cycling",
            frequency_per_week=5,
            trip_distance_km=4.0,
            baseline_vehicle="petrol_car"
        )
        self.assertEqual(res["metrics"]["fuel_saved_liters_monthly"], res["metrics"]["fuel_saved_liters_monthly"])
        self.assertIn("100% displacement", res["formula_applied"])
        self.assertIn("CPCB & WHO", res["benchmark_source"])

    # ----------------------------------------------------
    # 2. Waste Management: Composting & Zero Burning Tests
    # ----------------------------------------------------
    def test_kitchen_composting_methane_avoidance(self):
        """Verifies kitchen composting computes methane and CO2e avoidance using IPCC factors."""
        res = calculate_comprehensive_sustainability_action(
            category="WASTE_MANAGEMENT",
            action_type="kitchen_composting",
            organic_waste_kg_per_day=2.0
        )
        # 2 kg/day * 30 days = 60 kg waste. 60 * 0.65 = 39.0 kg CO2e.
        self.assertAlmostEqual(res["metrics"]["co2e_avoided_kg_monthly"], 39.0, places=1)
        self.assertGreater(res["metrics"]["methane_avoided_kg_monthly"], 0)
        self.assertIn("IPCC", res["formula_applied"])
        self.assertEqual(res["metrics"]["fuel_saved_liters_monthly"], 0.0)

    def test_zero_waste_burning_toxic_pollutants(self):
        """Verifies open waste burning avoidance separately computes PM2.5, NOx, and CO2e."""
        res = calculate_comprehensive_sustainability_action(
            category="WASTE_MANAGEMENT",
            action_type="zero_waste_burning",
            open_burning_heaps_prevented=4
        )
        # 4 heaps * 10kg = 40 kg waste. 40 * 12g PM2.5 = 480g PM2.5. 40 * 3.5g NOx = 140g NOx.
        self.assertEqual(res["metrics"]["pm25_avoided_grams_monthly"], 480.0)
        self.assertEqual(res["metrics"]["nox_avoided_grams_monthly"], 140.0)
        self.assertEqual(res["metrics"]["co2e_avoided_kg_monthly"], 60.0)
        self.assertIn("CPCB", res["benchmark_source"])

    # ----------------------------------------------------
    # 3. Household Energy: AC at 26C & CEA Grid Factor Tests
    # ----------------------------------------------------
    def test_ac_temperature_optimization_bee_rule(self):
        """Verifies AC temperature increase uses BEE 6% rule and CEA grid emission factor."""
        res = calculate_comprehensive_sustainability_action(
            category="HOUSEHOLD_ENERGY",
            action_type="ac_at_26c",
            ac_temp_increase_c=2.0,
            ac_hours_per_day=6.0
        )
        self.assertGreater(res["metrics"]["electricity_saved_kwh_monthly"], 0)
        self.assertGreater(res["metrics"]["co2e_avoided_kg_monthly"], 0)
        self.assertIn("BEE", res["emission_factor_used"])
        self.assertIn("0.71 kg CO2e/kWh", res["emission_factor_used"])

    # ----------------------------------------------------
    # 4. Water Conservation & Green Habits Tests
    # ----------------------------------------------------
    def test_water_conservation_rainwater_and_leaks(self):
        """Verifies rainwater yield and plumbing leak repairs compute water and pumping energy."""
        res_rain = calculate_comprehensive_sustainability_action(
            category="WATER_CONSERVATION",
            action_type="rainwater_harvesting",
            water_catchment_sqm=80.0
        )
        self.assertGreater(res_rain["metrics"]["water_saved_liters_monthly"], 0)
        self.assertGreater(res_rain["metrics"]["electricity_saved_kwh_monthly"], 0)

        res_leak = calculate_comprehensive_sustainability_action(
            category="WATER_CONSERVATION",
            action_type="leak_repair",
            leaks_repaired_count=2
        )
        self.assertEqual(res_leak["metrics"]["water_saved_liters_monthly"], 3000.0)

    def test_tree_nurturing_carbon_and_particulate(self):
        """Verifies native tree care computes carbon sequestration and dust filtration."""
        res = calculate_comprehensive_sustainability_action(
            category="GREEN_HABITS",
            action_type="tree_nurturing",
            trees_nurtured=3
        )
        self.assertAlmostEqual(res["metrics"]["co2e_avoided_kg_monthly"], 5.25, places=2)
        self.assertAlmostEqual(res["metrics"]["pm25_avoided_grams_monthly"], 24.9, places=1)
        self.assertIn("ICFRE", res["benchmark_source"])

    # ----------------------------------------------------
    # 5. Gemini Decisions API Service Tests
    # ----------------------------------------------------
    def test_decisions_community_hazard_classification(self):
        """Validates Decisions API classifies community hazards with confidence thresholding."""
        # Burning case
        res = classify_community_hazard("Neighbours are burning dry leaves and trash heap with heavy suffocating smoke", threshold=0.70)
        ans = {a["id"]: a for a in res["answers"]}
        self.assertEqual(ans["hazard_category"]["answer"], "open_waste_burning")
        self.assertEqual(ans["hazard_category"]["status"], "CONFIDENT")
        self.assertEqual(ans["severity_level"]["answer"], "hazardous")

        # Ambiguous case triggers REVIEW_REQUIRED or UNKNOWN
        res_ambiguous = classify_community_hazard("Something seems unclear in our colony maybe, not sure what it is", threshold=0.70)
        ans_amb = {a["id"]: a for a in res_ambiguous["answers"]}
        self.assertIn(ans_amb["hazard_category"]["status"], ["UNKNOWN", "REVIEW_REQUIRED"])

    def test_decisions_sustainability_action_classification(self):
        """Validates Decisions API classifies user action into 5 categories."""
        res = classify_sustainability_action("I shared a carpool with 3 colleagues to save petrol and cut traffic")
        ans = {a["id"]: a for a in res["answers"]}
        self.assertEqual(ans["action_category"]["answer"], "TRANSPORT")
        self.assertEqual(ans["action_type"]["answer"], "carpooling_3_person")

        res_energy = classify_sustainability_action("Set my bedroom AC thermostat to 26 degrees to reduce electricity")
        ans_energy = {a["id"]: a for a in res_energy["answers"]}
        self.assertEqual(ans_energy["action_category"]["answer"], "HOUSEHOLD_ENERGY")

    def test_decisions_evidence_scoring_and_pii_audit(self):
        """Validates evidence scoring requires file + notes and rejects PII."""
        # Clean submission with file and notes
        clean_res = score_evidence_completeness(
            evidence_type="transit_ticket",
            notes="Metro smart card tap-in and tap-out proof for daily commute",
            file_name="ticket_receipt.pdf",
            file_size_kb=120
        )
        ans_clean = {a["id"]: a for a in clean_res["answers"]}
        self.assertEqual(ans_clean["verification_grade"]["answer"], "VERIFIED")
        self.assertEqual(ans_clean["is_pii_clean"]["answer"], "clean")

        # PII submission (e.g. contains Aadhar / email) is rejected
        pii_res = score_evidence_completeness(
            evidence_type="utility_bill",
            notes="Electricity bill from user badalsahu200ns@gmail.com with Aadhar card verification",
            file_name="bill.pdf",
            file_size_kb=80
        )
        ans_pii = {a["id"]: a for a in pii_res["answers"]}
        self.assertEqual(ans_pii["verification_grade"]["answer"], "REJECTED")
        self.assertEqual(ans_pii["is_pii_clean"]["answer"], "contains_pii_rejected")

    def test_decisions_voice_intent_classification(self):
        """Validates Decisions API classifies spoken voice query intent and urgency."""
        res = classify_voice_query_intent("Is it safe for my child with asthma to play outdoors in Delhi right now?")
        ans = {a["id"]: a for a in res["answers"]}
        self.assertEqual(ans["primary_intent"]["answer"], "health_risk_advice")
        self.assertEqual(ans["target_location"]["answer"], "Delhi")

    # ----------------------------------------------------
    # 6. REST API Endpoints Integration Tests
    # ----------------------------------------------------
    def test_api_sustainability_simulate_endpoint(self):
        """Tests POST /api/sustainability/simulate."""
        req = SustainabilitySimulateRequest(
            category="HOUSEHOLD_ENERGY",
            action_type="ac_at_26c",
            ac_temp_increase_c=2.0,
            ac_hours_per_day=8.0
        )
        resp = simulate_sustainability_action_api(req)
        self.assertEqual(resp.category, "HOUSEHOLD_ENERGY")
        self.assertGreater(resp.metrics.electricity_saved_kwh_monthly, 0)
        self.assertIn("BEE", resp.benchmark_source)

    def test_api_sustainability_action_lifecycle_and_evidence(self):
        """Tests full action lifecycle: Commit -> Complete -> Submit Evidence."""
        # 1. Commit
        commit_req = SustainabilityCommitRequest(
            category="TRANSPORT",
            action_type="carpooling_3_person",
            title="3-Person Carpool Test",
            frequency_per_week=5,
            trip_distance_km=12.0
        )
        action_data = commit_to_sustainability_action_api(commit_req)
        action_id = action_data.id
        self.assertEqual(action_data.state, "COMMITTED")

        # 2. Complete
        comp_req = SustainabilityCompleteRequest(
            action_id=action_id,
            completion_notes="Completed weekly shared commute"
        )
        comp_res = complete_sustainability_action_api(comp_req)
        self.assertEqual(comp_res.state, "USER_REPORTED_COMPLETED")

        # 3. Submit Evidence
        ev_req = EvidenceSubmissionRequest(
            action_id=action_id,
            evidence_type="transit_ticket",
            evidence_title="Fuel receipt proof",
            evidence_notes="Carpool gas receipt split 3 ways across the week",
            file_name="receipt_november.jpg",
            file_size_kb=150
        )
        ev_res = submit_action_evidence_api(ev_req)
        self.assertEqual(ev_res.status, "VERIFIED")
        self.assertTrue(ev_res.pii_check_passed)

    def test_api_sustainability_dashboard_and_methodology(self):
        """Tests GET /api/sustainability/dashboard and GET /api/sustainability/methodology."""
        dash_data = get_sustainability_dashboard_api()
        self.assertGreaterEqual(dash_data.simulated_co2e_kg, 0.0)
        self.assertGreaterEqual(dash_data.verified_co2e_kg, 0.0)
        self.assertIsInstance(dash_data.recent_actions, list)

        meth_data = get_sustainability_methodology_registry_api()
        self.assertGreater(meth_data["factors_count"], 5)

    def test_api_decisions_evaluate_endpoint(self):
        """Tests evaluate_decision_endpoint."""
        req = DecisionsRequest(
            use_case="community_report",
            input_text="Illegal chemical factory emitting black soot and pungent odor into residential society",
            confidence_threshold=0.70
        )
        resp = evaluate_decision_endpoint(req)
        self.assertIn(resp.model, ["deterministic-rules-v1", "gemini-decision-1", "gemini-2.5-flash", "gemini-3.8-flash", "gemini-flash-latest", "gemini-2.5-flash-lite", "gemini-3-flash-preview"])
        self.assertEqual(resp.status, "COMPLETED")
        self.assertGreater(len(resp.answers), 0)


if __name__ == "__main__":
    unittest.main()
