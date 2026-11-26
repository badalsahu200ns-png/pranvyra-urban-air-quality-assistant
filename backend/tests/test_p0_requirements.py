"""
P0 Engineering, Security, Gemini SDK, Map Config & Durable Persistence Tests.
Covers P0-A through P0-E requirements:
- Security bounds on IndoorSensorReadingRequest (negative, >100% humidity, NaN/inf)
- Upload & evidence payload size/MIME/path-traversal validation
- VOICE_SESSION_RATE_LIMIT_PER_MINUTE enforcement (HTTP 429 + Retry-After)
- Durable SQLite persistence across simulated restarts (community, sustainability, feedback)
- Gemini Copilot & Decisions SDK success, timeout, invalid credentials, and fallback distinction
- Google Maps non-secret config endpoint
"""
import os
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch

import requests
from fastapi import HTTPException
from pydantic import ValidationError

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.api.air_quality import get_map_configuration_status
from app.api.community import COMMUNITY_REPORTS_STORE, list_community_reports, submit_community_report
from app.api.decisions import evaluate_decision_endpoint
from app.api.feedback import FEEDBACK_SUBMISSIONS_LOG, submit_feedback
from app.api.green_impact import (
    _SESSION_ACTIONS,
    commit_to_sustainability_action_api,
    complete_sustainability_action_api,
    get_sustainability_dashboard_api,
    submit_action_evidence_api,
)
from app.api.voice import create_voice_session, handle_voice_query
from app.config import settings
from app.models.schemas import (
    CommunityReportRequest,
    DecisionsRequest,
    EvidenceSubmissionRequest,
    FeedbackRequest,
    IndoorSensorReadingRequest,
    SustainabilityCommitRequest,
    SustainabilityCompleteRequest,
    VoiceQueryRequest,
)
from app.services.database import list_feedback_submissions, set_db_path_for_testing
from app.services.decisions_service import evaluate_decision_request
from app.services.gemini_service import ask_gemini_copilot
from app.services.rate_limiter import voice_rate_limiter


class TestP0Requirements(unittest.TestCase):
    """Regression and boundary tests for all P0 fixes."""

    def setUp(self):
        self._tmp_dir = tempfile.TemporaryDirectory()
        self._db_path = os.path.join(self._tmp_dir.name, "p0_test.db")
        set_db_path_for_testing(self._db_path)
        voice_rate_limiter.reset()

    def tearDown(self):
        set_db_path_for_testing(None)
        voice_rate_limiter.reset()
        self._tmp_dir.cleanup()

    # --------------------------------------------------
    # P0-D: Security Input Validation & Rate Limiting
    # --------------------------------------------------
    def test_indoor_sensor_bounds_and_finite_validation(self):
        """IndoorSensorReadingRequest rejects negative, over-limit, and non-finite sensor readings."""
        valid = IndoorSensorReadingRequest(
            room_id="bedroom_1",
            room_name="Master Bedroom",
            timestamp="2026-11-25T10:00:00Z",
            co2_ppm=0.0,
            pm25_ugm3=5000.0,
            relative_humidity_pct=100.0,
            temperature_c=-30.0,
        )
        self.assertEqual(valid.relative_humidity_pct, 100.0)

        invalid_payloads = [
            {"pm25_ugm3": -1.0},
            {"pm10_ugm3": -0.5},
            {"co2_ppm": -10.0},
            {"co2_ppm": 60000.0},
            {"relative_humidity_pct": 105.0},
            {"relative_humidity_pct": -5.0},
            {"temperature_c": 95.0},
            {"pm25_ugm3": float("nan")},
            {"co2_ppm": float("inf")},
        ]
        for bad in invalid_payloads:
            with self.subTest(bad=bad):
                with self.assertRaises(ValidationError):
                    IndoorSensorReadingRequest(
                        room_id="r1",
                        room_name="Room 1",
                        timestamp="2026-11-25T10:00:00Z",
                        **bad,
                    )

    def test_community_photo_and_evidence_upload_limits(self):
        """Rejects oversized base64 uploads, unsafe MIME types, invalid KB bounds, and strips path traversal."""
        with self.assertRaises(ValidationError):
            CommunityReportRequest(
                city="Delhi",
                locality="Dwarka",
                description="Smoke reported",
                photo_base64="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
            )

        with self.assertRaises(ValidationError):
            CommunityReportRequest(
                city="Delhi",
                locality="Dwarka",
                description="Oversized image",
                photo_base64="data:image/png;base64," + ("A" * 2_800_005),
            )

        valid_report = CommunityReportRequest(
            city="Delhi",
            locality="Dwarka",
            description="Dry leaf burning",
            photo_base64="data:image/png;base64,iVBORw0KGgo=",
        )
        self.assertTrue(valid_report.photo_base64.startswith("data:image/png;base64,"))

        with self.assertRaises(ValidationError):
            EvidenceSubmissionRequest(
                action_id="act-1",
                evidence_type="transit_ticket",
                evidence_title="Metro pass",
                file_size_kb=20000,
            )

        with self.assertRaises(ValidationError):
            EvidenceSubmissionRequest(
                action_id="act-1",
                evidence_type="transit_ticket",
                evidence_title="Bad mime",
                file_base64="data:application/x-msdownload;base64,AAAA",
            )

        sanitized = EvidenceSubmissionRequest(
            action_id="act-1",
            evidence_type="transit_ticket",
            evidence_title="Metro ticket",
            file_name="../../etc/passwd_receipt.pdf",
            file_size_kb=120,
        )
        self.assertEqual(sanitized.file_name, "passwd_receipt.pdf")

    def test_voice_rate_limit_enforced(self):
        """VOICE_SESSION_RATE_LIMIT_PER_MINUTE enforces HTTP 429 with Retry-After header."""
        with patch.object(settings, "VOICE_SESSION_RATE_LIMIT_PER_MINUTE", 2):
            with patch.object(settings, "ELEVENLABS_API_KEY", ""):
                r1 = create_voice_session()
                r2 = create_voice_session()
                self.assertEqual(r1.provider, "web_speech_api")
                self.assertEqual(r2.provider, "web_speech_api")
                with self.assertRaises(HTTPException) as ctx:
                    create_voice_session()
                self.assertEqual(ctx.exception.status_code, 429)
                self.assertIn("Retry-After", ctx.exception.headers or {})

            # Separate bucket for voice_query
            req = VoiceQueryRequest(transcript="Is air safe?", language="en", context_aqi=120)
            with patch.object(settings, "GEMINI_API_KEY", ""):
                with patch("app.services.open_meteo.requests.get", side_effect=requests.ConnectionError("offline")):
                    handle_voice_query(req)
                    handle_voice_query(req)
                    with self.assertRaises(HTTPException) as q_ctx:
                        handle_voice_query(req)
                    self.assertEqual(q_ctx.exception.status_code, 429)

    # --------------------------------------------------
    # P0-E: Durable SQLite Persistence Across Restarts
    # --------------------------------------------------
    def test_durable_persistence_across_simulated_restarts(self):
        """Community reports, sustainability actions, and feedback survive in-memory clears via SQLite."""
        # 1. Community report persistence
        rep = submit_community_report(
            CommunityReportRequest(
                city="Pune",
                locality="Kothrud",
                hazard_type="construction_dust",
                description="Uncovered demolition debris near school gate",
            )
        )
        COMMUNITY_REPORTS_STORE.clear()
        loaded_reports = list_community_reports(city="Pune")
        self.assertEqual(len(loaded_reports), 1)
        self.assertEqual(loaded_reports[0]["report_id"], rep.report_id)

        # 2. Sustainability action lifecycle persistence
        committed = commit_to_sustainability_action_api(
            SustainabilityCommitRequest(
                category="TRANSPORT",
                action_type="public_transit",
                title="Metro Commute",
                frequency_per_week=5,
                trip_distance_km=12.0,
            )
        )
        complete_sustainability_action_api(
            SustainabilityCompleteRequest(action_id=committed.id, completion_notes="Used metro all week")
        )
        with patch.object(settings, "GEMINI_API_KEY", ""):
            ev = submit_action_evidence_api(
                EvidenceSubmissionRequest(
                    action_id=committed.id,
                    evidence_type="transit_ticket",
                    evidence_title="Monthly Metro Receipt",
                    evidence_notes="Delhi Metro smart card statement for November commute",
                    file_name="metro_nov.pdf",
                    file_size_kb=150,
                )
            )
        self.assertEqual(ev.status, "VERIFIED")
        self.assertIn("Deterministic", ev.verifier)

        _SESSION_ACTIONS.clear()
        set_db_path_for_testing(self._db_path)  # Simulate process restart opening same DB
        dash = get_sustainability_dashboard_api()
        self.assertEqual(dash.verified_actions_count, 1)
        self.assertGreater(dash.verified_co2e_kg, 0.0)
        self.assertEqual(dash.recent_actions[0].id, committed.id)

        # 3. Feedback queue persistence
        fb = submit_feedback(
            FeedbackRequest(
                username="Asha Rao",
                email="asha@example.com",
                category="Bug Report",
                message="Testing durable feedback queue persistence across restart.",
            )
        )
        FEEDBACK_SUBMISSIONS_LOG.clear()
        rows = list_feedback_submissions()
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["reference_id"], fb.reference_id)
        self.assertEqual(rows[0]["delivery_status"], "PERSISTED_IN_SQLITE_QUEUE")

    # --------------------------------------------------
    # P0-C: Gemini Success, Timeout, Invalid Key & Fallback
    # --------------------------------------------------
    def test_gemini_copilot_success_timeout_invalid_key_fallback(self):
        """Distinguishes AI-generated responses from deterministic fallback across failure modes."""
        # Success
        ok_resp = MagicMock()
        ok_resp.status_code = 200
        ok_resp.json.return_value = {
            "candidates": [{
                "content": {
                    "parts": [{
                        "text": '{"summary":"Live AI summary","language":"en","recommendations":["Stay indoors"],"explanation":"PM2.5 elevated","confidence_and_limitations":"Verified","sources":["CPCB"]}'
                    }]
                }
            }]
        }
        with patch.object(settings, "GEMINI_API_KEY", "AIzaDummyKeyForUnitTestingOnly123456"):
            with patch("app.services.gemini_service.requests.post", return_value=ok_resp):
                with patch("app.services.open_meteo.requests.get", side_effect=requests.ConnectionError("offline")):
                    res_ok = ask_gemini_copilot("Is air safe?", "en", {"location": "Delhi", "aqi": 180})
        self.assertTrue(res_ok["is_ai_generated"])
        self.assertEqual(res_ok["provider"], "gemini_flash_copilot")

        # Timeout fallback
        with patch.object(settings, "GEMINI_API_KEY", "AIzaDummyKeyForUnitTestingOnly123456"):
            with patch("app.services.gemini_service.requests.post", side_effect=requests.Timeout("timed out")):
                with patch("app.services.open_meteo.requests.get", side_effect=requests.ConnectionError("offline")):
                    res_to = ask_gemini_copilot("Is air safe?", "en", {"location": "Delhi", "aqi": 180})
        self.assertFalse(res_to["is_ai_generated"])
        self.assertEqual(res_to["provider"], "deterministic_cpcb_fallback")

        # Invalid API key (HTTP 400/403) fallback
        bad_key_resp = MagicMock()
        bad_key_resp.status_code = 400
        with patch.object(settings, "GEMINI_API_KEY", "AIzaInvalidCredentials1234567890"):
            with patch("app.services.gemini_service.requests.post", return_value=bad_key_resp):
                with patch("app.services.open_meteo.requests.get", side_effect=requests.ConnectionError("offline")):
                    res_bad = ask_gemini_copilot("Is air safe?", "en", {"location": "Delhi", "aqi": 180})
        self.assertFalse(res_bad["is_ai_generated"])
        self.assertEqual(res_bad["provider"], "deterministic_cpcb_fallback")

    def test_decisions_sdk_success_and_fallback_attribution(self):
        """google-genai SDK structured decision path distinguishes AI vs deterministic fallback."""
        mock_sdk_resp = MagicMock()
        mock_sdk_resp.text = (
            '{"answers":[{"id":"hazard_category","answer":"open_waste_burning",'
            '"confidence":0.91,"reasoning":"Smoke from burning leaves"}]}'
        )
        mock_client = MagicMock()
        del mock_client.decisions  # Simulate google-genai 2.33.0 (models.generate_content only)
        mock_client.models.generate_content.return_value = mock_sdk_resp

        with patch("app.services.decisions_service._init_genai_client", return_value=mock_client):
            res_ai = evaluate_decision_request(
                use_case="community_report",
                input_text="Dry leaves burning outside gate",
                confidence_threshold=0.70,
            )
        self.assertTrue(res_ai["is_ai_generated"])
        self.assertEqual(res_ai["model"], settings.GEMINI_MODEL)
        self.assertIn("google-genai", res_ai["provenance"])

        # SDK error -> deterministic fallback
        mock_client.models.generate_content.side_effect = RuntimeError("API_KEY_INVALID")
        with patch("app.services.decisions_service._init_genai_client", return_value=mock_client):
            res_fb = evaluate_decision_endpoint(
                DecisionsRequest(
                    use_case="community_report",
                    input_text="Illegal factory black soot emissions",
                    confidence_threshold=0.70,
                )
            )
        self.assertFalse(res_fb.is_ai_generated)
        self.assertEqual(res_fb.model, "deterministic-rules-v1")
        self.assertIn("Deterministic", res_fb.provenance)

    # --------------------------------------------------
    # P0-B: OpenStreetMap + Leaflet Map Config & Coordinate/Search HTTP Tests
    # --------------------------------------------------
    def test_openstreetmap_leaflet_config_endpoint_non_secret(self):
        """Map config endpoint documents OpenStreetMap + Leaflet without requiring API keys."""
        cfg = get_map_configuration_status()
        self.assertEqual(cfg["provider"], "openstreetmap_leaflet")
        self.assertFalse(cfg["requires_api_key"])
        self.assertEqual(cfg["tile_url"], "https://tile.openstreetmap.org/{z}/{x}/{y}.png")
        self.assertIn("OpenStreetMap", cfg["attribution"])
        self.assertIn("VITE_OSM_TILE_URL", cfg["optional_frontend_env"])
        self.assertNotIn("api_key", cfg)
        self.assertNotIn("VITE_GOOGLE_MAPS_API_KEY", str(cfg))

    def test_osm_air_quality_http_gps_search_and_validation(self):
        """FastAPI TestClient checks for /map-config, GPS coordinates, reverse-geocode fallback, and /search."""
        from datetime import datetime, timezone
        from fastapi.testclient import TestClient
        from app.main import app
        from app.services import open_meteo

        open_meteo._REVERSE_GEOCODE_CACHE.clear()
        open_meteo._SEARCH_CACHE.clear()
        open_meteo._GEOCODE_CACHE.clear()
        client = TestClient(app)

        # 1. /api/air-quality/map-config returns OpenStreetMap + Leaflet contract
        map_cfg = client.get("/api/air-quality/map-config")
        self.assertEqual(map_cfg.status_code, 200)
        self.assertEqual(map_cfg.json()["provider"], "openstreetmap_leaflet")
        self.assertFalse(map_cfg.json()["requires_api_key"])

        # 2. Partial or out-of-range coordinates return HTTP 422
        self.assertEqual(client.get("/api/air-quality/current?lat=20.3").status_code, 422)
        self.assertEqual(client.get("/api/air-quality/current?lat=99&lon=85").status_code, 422)
        self.assertEqual(client.get("/api/air-quality/forecast?lon=85.8").status_code, 422)
        self.assertEqual(client.get("/api/air-quality/search?q=%20%20").status_code, 422)

        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:00")

        def fake_get(url, params=None, headers=None, timeout=None):
            resp = MagicMock()
            if "nominatim.openstreetmap.org" in url:
                resp.status_code = 200
                resp.json.return_value = {
                    "address": {"city": "Jaipur", "state": "Rajasthan", "country": "India"}
                }
            elif "geocoding-api.open-meteo.com" in url:
                resp.status_code = 200
                resp.json.return_value = {
                    "results": [
                        {
                            "name": "Cuttack",
                            "admin1": "Odisha",
                            "country": "India",
                            "latitude": 20.4625,
                            "longitude": 85.883,
                        }
                    ]
                }
            elif "air-quality-api.open-meteo.com" in url:
                resp.status_code = 200
                resp.json.return_value = {
                    "current": {
                        "time": now_iso,
                        "pm2_5": 42.0,
                        "pm10": 78.0,
                        "nitrogen_dioxide": 24.0,
                    },
                    "current_units": {
                        "pm2_5": "µg/m³",
                        "pm10": "µg/m³",
                        "nitrogen_dioxide": "µg/m³",
                    },
                }
            elif "https://api.open-meteo.com" in url:
                resp.status_code = 200
                resp.json.return_value = {
                    "current": {"time": now_iso, "temperature_2m": 26.5, "relative_humidity_2m": 50, "wind_speed_10m": 8.0, "wind_direction_10m": 120}
                }
            else:
                resp.status_code = 404
                resp.json.return_value = {}
            return resp

        # 3. GPS coordinate lookup resolves non-registry Jaipur via Nominatim
        with patch("app.services.open_meteo.requests.get", side_effect=fake_get):
            gps_res = client.get("/api/air-quality/current?lat=26.9124&lon=75.7873")
            self.assertEqual(gps_res.status_code, 200)
            body = gps_res.json()
            self.assertEqual(body["location"]["name"], "Jaipur")
            self.assertAlmostEqual(body["location"]["latitude"], 26.9124, places=3)
            self.assertAlmostEqual(body["location"]["longitude"], 75.7873, places=3)

            # 4. City search endpoint returns validated Open-Meteo result
            search_res = client.get("/api/air-quality/search?q=Cuttack&limit=5")
            self.assertEqual(search_res.status_code, 200)
            s_body = search_res.json()
            self.assertGreaterEqual(len(s_body["results"]), 1)
            self.assertEqual(s_body["results"][0]["name"], "Cuttack")

        # 5. Nominatim outage falls back honestly to coordinate label (never Bhubaneswar)
        open_meteo._REVERSE_GEOCODE_CACHE.clear()

        def fake_get_no_nominatim(url, params=None, headers=None, timeout=None):
            if "nominatim.openstreetmap.org" in url:
                err = MagicMock()
                err.status_code = 503
                return err
            return fake_get(url, params=params, headers=headers, timeout=timeout)

        with patch("app.services.open_meteo.requests.get", side_effect=fake_get_no_nominatim):
            fallback_res = client.get("/api/air-quality/current?lat=26.9124&lon=75.7873")
            self.assertEqual(fallback_res.status_code, 200)
            fb_name = fallback_res.json()["location"]["name"]
            self.assertIn("26.912", fb_name)
            self.assertNotIn("Bhubaneswar", fb_name)


if __name__ == "__main__":
    unittest.main()
