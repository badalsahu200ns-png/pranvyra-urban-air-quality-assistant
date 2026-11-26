"""
Phase D Data Integrity, Provider Honesty, Security & Validation Tests.
Covers: invalid locations, wrong-city fallback prevention, CPCB pollutant-presence
rules, stale observations, API timeouts, provider outages, invalid units,
forecast vs observation classification, duplicate observations, coordinate
validation, timestamp consistency, Gemini header authentication, Hindi AQI
category mapping, and CORS configuration.
"""
import math
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch

import requests
from fastapi import HTTPException

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.api.air_quality import get_current_air_quality, get_air_quality_forecast
from app.api.community import list_community_reports, submit_community_report
from app.api.weather import get_current_weather
from app.config import settings
from app.main import app
from app.models.schemas import CommunityReportRequest
from app.services.cpcb_aqi import compute_indian_naqi, get_aqi_category_bilingual
from app.services.database import set_db_path_for_testing
from app.services.gemini_service import ask_gemini_copilot
from app.services.open_meteo import (
    LocationResolutionError,
    fetch_live_air_quality_data,
    fetch_live_air_quality_forecast,
    geocode_indian_city,
)
from app.services.openaq import find_nearest_station_by_coords, get_nearby_stations
from app.services.provenance import (
    assess_timestamp_freshness,
    build_observation_record,
    deduplicate_observations,
    normalize_pollutant_value,
    parse_iso_timestamp,
    utc_now_iso,
    validate_coordinates,
)
from app.services.weather_service import WEATHER_CACHE, fetch_live_weather_intelligence


class TestPhaseDDataIntegrity(unittest.TestCase):
    """Comprehensive verification of PRANVYRA scientific honesty and data integrity."""

    def setUp(self):
        WEATHER_CACHE.clear()
        self._tmp_dir = tempfile.TemporaryDirectory()
        set_db_path_for_testing(os.path.join(self._tmp_dir.name, "test_integrity.db"))

    def tearDown(self):
        set_db_path_for_testing(None)
        self._tmp_dir.cleanup()

    def test_invalid_location_raises_never_substitutes_bhubaneswar(self):
        """Unknown or offline cities must raise LocationResolutionError / 404, never return Bhubaneswar."""
        empty_geo = MagicMock()
        empty_geo.status_code = 200
        empty_geo.json.return_value = {"results": []}

        with patch("app.services.open_meteo.requests.get", return_value=empty_geo):
            with self.assertRaises(LocationResolutionError):
                geocode_indian_city("AtlantisNonExistent999")

            with self.assertRaises(HTTPException) as aq_ctx:
                get_current_air_quality(city="AtlantisNonExistent999")
            self.assertEqual(aq_ctx.exception.status_code, 404)

            with self.assertRaises(HTTPException) as w_ctx:
                get_current_weather(city="AtlantisNonExistent999")
            self.assertEqual(w_ctx.exception.status_code, 404)

    def test_wrong_city_fallback_prevented_for_community_and_aq(self):
        """Community filtering and AQ failures never silently swap another city's data."""
        submit_community_report(
            CommunityReportRequest(
                city="Bhubaneswar",
                locality="Patia",
                hazard_type="waste_burning",
                description="Leaf fire near main road",
            )
        )
        self.assertEqual(list_community_reports(city="Jaipur"), [])
        self.assertEqual(len(list_community_reports(city="Bhubaneswar")), 1)

        with patch("app.services.open_meteo.requests.get", side_effect=requests.ConnectionError("offline")):
            resp = get_current_air_quality(city="Mumbai")
            self.assertEqual(resp.location.name, "Mumbai")
            self.assertEqual(resp.status, "unavailable")
            self.assertIsNone(resp.aqi)

    def test_missing_pollutants_cpcb_particulate_requirement(self):
        """CPCB NAQI requires PM2.5 or PM10 and at least 3 total pollutants; otherwise returns invalid/insufficient."""
        no_particulates = compute_indian_naqi({"no2": 60.0, "so2": 30.0, "co": 1.2, "o3": 50.0})
        self.assertIsNone(no_particulates["aqi"])
        self.assertFalse(no_particulates["is_valid"])
        self.assertIn("PM2.5 or PM10", no_particulates["advisory_en"])

        valid = compute_indian_naqi({"pm25": 60.0, "no2": 40.0, "so2": 20.0})
        self.assertEqual(valid["aqi"], 100)
        self.assertTrue(valid["is_valid"])
        self.assertEqual(valid["dominant_pollutant"], "PM25")

    def test_stale_observation_detection(self):
        """Observations older than max_age_hours are classified stale and trigger warnings."""
        now_dt = datetime.now(timezone.utc)
        old_ts = (now_dt - timedelta(hours=9)).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        freshness, val_status = assess_timestamp_freshness(old_ts, utc_now_iso(), max_age_hours=6.0)
        self.assertEqual(freshness, "stale")
        self.assertEqual(val_status, "stale")

        mock_aq = MagicMock()
        mock_aq.status_code = 200
        mock_aq.json.return_value = {
            "current": {
                "time": (now_dt - timedelta(hours=8)).strftime("%Y-%m-%dT%H:00"),
                "pm2_5": 55.0,
                "pm10": 95.0,
                "nitrogen_dioxide": 32.0,
            }
        }
        mock_w = MagicMock()
        mock_w.status_code = 200
        mock_w.json.return_value = {"current": {"time": now_dt.strftime("%Y-%m-%dT%H:00"), "temperature_2m": 25.0}}

        with patch("app.services.open_meteo.requests.get", side_effect=[mock_aq, mock_w]):
            data = fetch_live_air_quality_data(28.6139, 77.2090, "Delhi")
            self.assertEqual(data["freshness_status"], "stale")
            self.assertEqual(data["validation_status"], "stale")
            self.assertTrue(any("stale" in w.lower() for w in data["warnings"]))

    def test_api_timeout_returns_unavailable_without_fake_data(self):
        """Upstream timeouts return honest unavailable status with null metrics and no cache pollution."""
        with patch("app.services.open_meteo.requests.get", side_effect=requests.Timeout("timed out")):
            aq = fetch_live_air_quality_data(19.0760, 72.8777, "Mumbai")
            self.assertEqual(aq["status"], "unavailable")
            self.assertIsNone(aq["naqi"]["aqi"])
            self.assertEqual(aq["observation_type"], "unavailable")

            fc = fetch_live_air_quality_forecast(19.0760, 72.8777, "Mumbai")
            self.assertEqual(fc["status"], "unavailable")
            self.assertEqual(fc["hourly_trends"], [])
            self.assertEqual(fc["daily_projections"], [])

        with patch("app.services.weather_service.requests.get", side_effect=requests.Timeout("timed out")):
            weather = fetch_live_weather_intelligence(19.0760, 72.8777, "Mumbai")
            self.assertEqual(weather["status"], "unavailable")
            self.assertIsNone(weather["current"])
            self.assertEqual(WEATHER_CACHE, {})

    def test_provider_outage_http_503_and_connection_error(self):
        """HTTP 5xx or connection outages produce structured unavailable payloads."""
        err_resp = MagicMock()
        err_resp.status_code = 503
        with patch("app.services.open_meteo.requests.get", return_value=err_resp):
            aq = fetch_live_air_quality_data(20.2961, 85.8245, "Bhubaneswar")
            self.assertEqual(aq["status"], "unavailable")
            self.assertIn("503", aq["error_detail"])

        with patch("app.services.weather_service.requests.get", side_effect=requests.ConnectionError("dns failure")):
            w = fetch_live_weather_intelligence(20.2961, 85.8245, "Bhubaneswar")
            self.assertEqual(w["status"], "unavailable")
            self.assertIsNone(w["current"])

    def test_invalid_units_and_non_finite_values_rejected(self):
        """Unsupported units and negative/NaN/inf pollutant concentrations are rejected cleanly."""
        val, unit, status = normalize_pollutant_value("pm25", 40.0, "ppb")
        self.assertIsNone(val)
        self.assertEqual(unit, "ug/m3")
        self.assertEqual(status, "invalid_unit")

        val_conv, unit_conv, status_conv = normalize_pollutant_value("pm25", 0.05, "mg/m3")
        self.assertEqual(val_conv, 50.0)
        self.assertEqual(unit_conv, "ug/m3")
        self.assertEqual(status_conv, "valid")

        co_conv, co_unit, co_status = normalize_pollutant_value("co", 1500.0, "µg/m³")
        self.assertEqual(co_conv, 1.5)
        self.assertEqual(co_unit, "mg/m3")
        self.assertEqual(co_status, "valid")

        for bad in (-5.0, float("nan"), float("inf"), "not-a-number"):
            bad_val, _, bad_status = normalize_pollutant_value("pm10", bad, "ug/m3")
            self.assertIsNone(bad_val)
            self.assertIn(bad_status, ("out_of_range", "invalid_value"))

    def test_forecast_versus_observation_classification(self):
        """Current Open-Meteo telemetry is labelled modelled observation; projections are labelled forecast."""
        now_dt = datetime.now(timezone.utc)
        now_iso = now_dt.strftime("%Y-%m-%dT%H:00")
        mock_aq = MagicMock()
        mock_aq.status_code = 200
        mock_aq.json.return_value = {
            "current": {
                "time": now_iso,
                "pm2_5": 48.0,
                "pm10": 88.0,
                "nitrogen_dioxide": 28.0,
                "sulphur_dioxide": 14.0,
                "carbon_monoxide": 900.0,
                "ozone": 42.0,
            }
        }
        mock_w = MagicMock()
        mock_w.status_code = 200
        mock_w.json.return_value = {"current": {"time": now_iso, "temperature_2m": 27.0, "wind_speed_10m": 10.0}}

        with patch("app.services.open_meteo.requests.get", side_effect=[mock_aq, mock_w]):
            obs = fetch_live_air_quality_data(28.6139, 77.2090, "Delhi")
            self.assertEqual(obs["observation_type"], "modelled")
            self.assertNotIn("MEASURED", obs["provenance"])
            self.assertTrue(len(obs["observations"]) > 0)

        fc_resp = MagicMock()
        fc_resp.status_code = 200
        future_hours = [(now_dt + timedelta(hours=i + 1)).strftime("%Y-%m-%dT%H:00") for i in range(48)]
        fc_resp.json.return_value = {
            "hourly": {
                "time": future_hours,
                "pm2_5": [50.0 + (i % 10) for i in range(48)],
                "pm10": [90.0 + (i % 15) for i in range(48)],
                "nitrogen_dioxide": [30.0 for _ in range(48)],
                "sulphur_dioxide": [12.0 for _ in range(48)],
                "carbon_monoxide": [800.0 for _ in range(48)],
                "ozone": [40.0 for _ in range(48)],
            }
        }
        with patch("app.services.open_meteo.requests.get", return_value=fc_resp):
            fc_api = get_air_quality_forecast(lat=28.6139, lon=77.2090, city="Delhi")
            self.assertEqual(fc_api.status, "ok")
            self.assertEqual(fc_api.observation_type, "forecast")
            self.assertIn("FORECAST", fc_api.forecast_provenance)
            self.assertTrue(len(fc_api.hourly_trends) > 0)
            self.assertIsNotNone(fc_api.hourly_trends[0].aqi)

    def test_duplicate_observations_deduplication(self):
        """Duplicate observation records for identical provider/pollutant/timestamp/coords are collapsed."""
        now_ts = utc_now_iso()
        r_invalid = build_observation_record(
            provider="Open-Meteo",
            location="Delhi",
            latitude=28.6139,
            longitude=77.2090,
            pollutant="pm25",
            concentration=None,
            unit="ug/m3",
            observation_timestamp=now_ts,
            retrieval_timestamp=now_ts,
            observation_type="model_assimilated_observation",
            source_attribution="Open-Meteo",
            data_freshness="unknown",
            missing_data_status="missing",
            validation_status="missing",
        )
        r_valid = build_observation_record(
            provider="Open-Meteo",
            location="Delhi",
            latitude=28.6139,
            longitude=77.2090,
            pollutant="pm25",
            concentration=62.5,
            unit="ug/m3",
            observation_timestamp=now_ts,
            retrieval_timestamp=now_ts,
            observation_type="model_assimilated_observation",
            source_attribution="Open-Meteo",
            data_freshness="fresh",
            missing_data_status="complete",
            validation_status="valid",
        )
        r_distinct = build_observation_record(
            provider="Open-Meteo",
            location="Delhi",
            latitude=28.6139,
            longitude=77.2090,
            pollutant="pm10",
            concentration=110.0,
            unit="ug/m3",
            observation_timestamp=now_ts,
            retrieval_timestamp=now_ts,
            observation_type="model_assimilated_observation",
            source_attribution="Open-Meteo",
            data_freshness="fresh",
            missing_data_status="complete",
            validation_status="valid",
        )
        deduped, dup_count = deduplicate_observations([r_invalid, r_valid, r_valid, r_distinct])
        self.assertEqual(dup_count, 2)
        self.assertEqual(len(deduped), 2)
        pm25_rec = next(r for r in deduped if r["pollutant"] == "PM25")
        self.assertEqual(pm25_rec["concentration"], 62.5)
        self.assertEqual(pm25_rec["validation_status"], "valid")

    def test_missing_and_invalid_coordinates(self):
        """Missing, non-finite, or out-of-range coordinates are rejected cleanly."""
        self.assertFalse(validate_coordinates(None, 85.8)[0])
        self.assertFalse(validate_coordinates(95.0, 85.8)[0])
        self.assertFalse(validate_coordinates(20.3, -181.0)[0])
        self.assertFalse(validate_coordinates(math.nan, 85.8)[0])
        self.assertTrue(validate_coordinates(20.2961, 85.8245)[0])

        far_station = find_nearest_station_by_coords(0.0, 0.0)
        self.assertIsNone(far_station)
        self.assertEqual(get_nearby_stations("UnknownSmallTown"), [])

    def test_timestamp_consistency_and_future_timestamps(self):
        """ISO-8601 timestamps normalize cleanly to UTC and reject malformed or future-skewed readings."""
        dt_z = parse_iso_timestamp("2026-11-25T10:00:00Z")
        dt_ist = parse_iso_timestamp("2026-11-25T15:30:00+05:30")
        self.assertIsNotNone(dt_z)
        self.assertEqual(dt_z, dt_ist)
        self.assertIsNone(parse_iso_timestamp("not-a-timestamp"))

        future_ts = (datetime.now(timezone.utc) + timedelta(hours=2)).replace(microsecond=0).isoformat().replace("+00:00", "Z")
        freshness, status = assess_timestamp_freshness(future_ts, utc_now_iso())
        self.assertEqual(freshness, "unknown")
        self.assertEqual(status, "inconsistent_timestamp")

    def test_gemini_api_key_in_header_not_url(self):
        """Gemini API requests send the API key in x-goog-api-key header, never in URL query params."""
        captured = {}

        def fake_post(url, headers=None, json=None, timeout=None):
            captured["url"] = url
            captured["headers"] = headers or {}
            resp = MagicMock()
            resp.status_code = 200
            resp.json.return_value = {
                "candidates": [{
                    "content": {
                        "parts": [{
                            "text": '{"summary":"Test summary","language":"en","recommendations":["Wear N95"],"explanation":"Ok","confidence_and_limitations":"Test","sources":["CPCB NAQI"]}'
                        }]
                    }
                }]
            }
            return resp

        with patch.object(settings, "GEMINI_API_KEY", "test-secret-key-123456"):
            with patch("app.services.gemini_service.requests.post", side_effect=fake_post):
                with patch("app.services.open_meteo.requests.get", side_effect=requests.ConnectionError("offline")):
                    res = ask_gemini_copilot("Is air safe?", "en", {"location": "Delhi", "aqi": 180})

        self.assertNotIn("key=", captured["url"])
        self.assertEqual(captured["headers"].get("x-goog-api-key"), "test-secret-key-123456")
        self.assertEqual(res["provider"], "gemini_flash_copilot")

    def test_hindi_aqi_category_mapping_all_bands(self):
        """Verifies all six CPCB NAQI categories map to accurate Hindi labels."""
        expected = [
            (25, "अच्छा"),
            (80, "संतोषजनक"),
            (150, "मध्यम"),
            (250, "खराब"),
            (350, "बहुत खराब"),
            (450, "गंभीर"),
        ]
        for aqi_val, expected_hi in expected:
            cat = get_aqi_category_bilingual(aqi_val)
            self.assertEqual(cat[1], expected_hi)

    def test_cors_uses_configured_allowed_origins(self):
        """CORS middleware must use settings.ALLOWED_ORIGINS instead of wildcard ['*']."""
        cors_mw = next((m for m in app.user_middleware if m.cls.__name__ == "CORSMiddleware"), None)
        self.assertIsNotNone(cors_mw)
        origins = cors_mw.kwargs.get("allow_origins", [])
        self.assertNotIn("*", origins)
        self.assertEqual(origins, settings.ALLOWED_ORIGINS)


if __name__ == "__main__":
    unittest.main()
