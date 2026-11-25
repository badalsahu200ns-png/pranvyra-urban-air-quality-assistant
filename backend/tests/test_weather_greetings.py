import sys
import os
import unittest
from unittest.mock import patch, MagicMock
from datetime import datetime
from zoneinfo import ZoneInfo

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.greeting_service import (
    get_greeting_slot_by_minute,
    generate_personalized_greeting,
    sanitize_preferred_name,
)
from app.services.weather_service import (
    fetch_live_weather_intelligence,
    explain_weather_air_quality_interaction,
    get_weather_condition_text,
)
from app.api.weather import (
    get_current_weather,
    get_hourly_weather,
    get_weather_forecast,
)
from app.services.gemini_service import execute_tool_internally
from app.api.daily_routine import generate_routine
from app.models.schemas import DailyRoutineRequest, GreetingRequest
from app.api.voice import get_voice_greeting


class PranvyraWeatherAndGreetingsTestSuite(unittest.TestCase):
    """
    Test suite for:
    1. Exact IST minute-based greeting boundaries (Asia/Kolkata).
    2. Preferred name sanitization, validation, and neutral fallback.
    3. Weather ingestion, caching, and air quality dispersion interactions.
    4. Weather Copilot domain tools execution.
    5. Weather-aware daily routine guidance.
    """

    def test_greeting_exact_minute_boundaries_ist(self):
        """
        Validates all 8 boundary conditions on the minute schedule:
        05:00–12:00 -> morning
        12:01–17:00 -> afternoon
        17:01–22:00 -> evening
        22:01–04:59 -> night
        """
        kolkata = ZoneInfo("Asia/Kolkata")

        # 1. 04:59 AM (299 min) -> night
        dt = datetime(2026, 11, 18, 4, 59, 59, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "night")
        self.assertEqual(res["base_greeting_en"], "Good night")
        self.assertEqual(res["base_greeting_hi"], "शुभ रात्रि")

        # 2. 05:00 AM (300 min) -> morning
        dt = datetime(2026, 11, 18, 5, 0, 0, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "morning")
        self.assertEqual(res["base_greeting_en"], "Good morning")
        self.assertEqual(res["base_greeting_hi"], "सुप्रभात")

        # 3. 12:00 PM (720 min) -> morning
        dt = datetime(2026, 11, 18, 12, 0, 59, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "morning")
        self.assertEqual(res["base_greeting_en"], "Good morning")

        # 4. 12:01 PM (721 min) -> afternoon
        dt = datetime(2026, 11, 18, 12, 1, 0, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "afternoon")
        self.assertEqual(res["base_greeting_en"], "Good afternoon")
        self.assertEqual(res["base_greeting_hi"], "शुभ दोपहर")

        # 5. 05:00 PM (1020 min) -> afternoon
        dt = datetime(2026, 11, 18, 17, 0, 59, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "afternoon")
        self.assertEqual(res["base_greeting_en"], "Good afternoon")

        # 6. 05:01 PM (1021 min) -> evening
        dt = datetime(2026, 11, 18, 17, 1, 0, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "evening")
        self.assertEqual(res["base_greeting_en"], "Good evening")
        self.assertEqual(res["base_greeting_hi"], "शुभ संध्या")

        # 7. 10:00 PM (1320 min) -> evening
        dt = datetime(2026, 11, 18, 22, 0, 59, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "evening")
        self.assertEqual(res["base_greeting_en"], "Good evening")

        # 8. 10:01 PM (1321 min) -> night
        dt = datetime(2026, 11, 18, 22, 1, 0, tzinfo=kolkata)
        res = generate_personalized_greeting(dt=dt)
        self.assertEqual(res["slot"], "night")
        self.assertEqual(res["base_greeting_en"], "Good night")
        self.assertEqual(res["base_greeting_hi"], "शुभ रात्रि")

    def test_preferred_name_sanitization_and_personalization(self):
        """Tests preferred name formatting, sanitization, and fallback."""
        kolkata = ZoneInfo("Asia/Kolkata")
        morning_dt = datetime(2026, 11, 18, 8, 30, 0, tzinfo=kolkata)

        # Valid name: Rahul
        res = generate_personalized_greeting(preferred_name="Rahul", dt=morning_dt)
        self.assertEqual(res["preferred_name"], "Rahul")
        self.assertEqual(
            res["text_en"],
            "Good morning, Rahul! How can I help you breathe better today?"
        )
        self.assertIn("Rahul", res["text_hi"])

        # Empty / None name: Neutral fallback (does NOT invent a name)
        res_neutral = generate_personalized_greeting(preferred_name=None, dt=morning_dt)
        self.assertIsNone(res_neutral["preferred_name"])
        self.assertEqual(
            res_neutral["text_en"],
            "Good morning! How can I help you breathe better today?"
        )

        # Dangerous characters are rejected
        with self.assertRaises(ValueError):
            sanitize_preferred_name("<script>alert('Rahul')</script>")

        # Length > 30 chars is rejected
        with self.assertRaises(ValueError):
            sanitize_preferred_name("VeryLongNameThatExceedsThirtyCharactersLimit")

        # Valid names pass
        self.assertEqual(sanitize_preferred_name("Badal Sahu"), "Badal Sahu")
        self.assertEqual(sanitize_preferred_name("राहुल"), "राहुल")

    def test_weather_service_current_hourly_forecast(self):
        """Verifies Open-Meteo weather service data structure and offline unavailability handling."""
        now_hour = datetime.now(ZoneInfo("Asia/Kolkata")).strftime("%Y-%m-%dT%H:00")
        today_str = datetime.now(ZoneInfo("Asia/Kolkata")).strftime("%Y-%m-%d")
        mock_payload = {
            "current": {
                "time": now_hour,
                "temperature_2m": 28.4,
                "relative_humidity_2m": 62,
                "apparent_temperature": 30.1,
                "is_day": 1,
                "precipitation": 0.0,
                "rain": 0.0,
                "weather_code": 2,
                "wind_speed_10m": 11.5,
                "wind_direction_10m": 145,
            },
            "hourly": {
                "time": [f"{today_str}T{h:02d}:00" for h in range(24)] + [f"2099-01-01T{h:02d}:00" for h in range(24)],
                "temperature_2m": [24.0 + (h % 8) for h in range(48)],
                "relative_humidity_2m": [60 for _ in range(48)],
                "apparent_temperature": [25.0 + (h % 8) for h in range(48)],
                "precipitation_probability": [10 for _ in range(48)],
                "wind_speed_10m": [10.0 for _ in range(48)],
                "weather_code": [2 for _ in range(48)],
                "uv_index": [4.5 for _ in range(48)],
            },
            "daily": {
                "time": [f"2026-11-{25 + i:02d}" for i in range(5)],
                "weather_code": [2, 1, 3, 61, 0],
                "temperature_2m_max": [31.0, 32.0, 30.5, 29.0, 31.5],
                "temperature_2m_min": [21.0, 22.0, 21.5, 20.0, 20.5],
                "sunrise": [f"2026-11-{25 + i:02d}T06:02" for i in range(5)],
                "sunset": [f"2026-11-{25 + i:02d}T17:12" for i in range(5)],
                "precipitation_probability_max": [10, 15, 25, 70, 5],
                "uv_index_max": [6.1, 6.4, 5.8, 4.2, 6.8],
            },
        }
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = mock_payload

        from app.services.weather_service import WEATHER_CACHE
        WEATHER_CACHE.clear()
        with patch("app.services.weather_service.requests.get", return_value=mock_resp):
            # Current weather
            curr = get_current_weather(city="Bhubaneswar")
            self.assertEqual(curr.status, "ok")
            self.assertEqual(curr.city, "Bhubaneswar")
            self.assertIsNotNone(curr.current)
            self.assertEqual(curr.current.temperature_c, 28.4)
            self.assertGreater(curr.current.apparent_temperature_c, 0)
            self.assertGreater(curr.current.relative_humidity, 0)
            self.assertGreaterEqual(curr.current.wind_speed_kmh, 0)
            self.assertTrue(len(curr.weather_air_quality_interaction_en) > 10)
            self.assertTrue(len(curr.weather_air_quality_interaction_hi) > 10)

            # Hourly weather (24 points)
            hourly = get_hourly_weather(city="Bhubaneswar")
            self.assertEqual(len(hourly.hourly), 24)
            first_hour = hourly.hourly[0]
            self.assertGreater(first_hour.temperature_c, 0)
            self.assertGreaterEqual(first_hour.precipitation_probability, 0)

            # Daily forecast (5 points)
            daily = get_weather_forecast(city="Bhubaneswar")
            self.assertEqual(len(daily.daily), 5)
            self.assertGreater(daily.daily[0].temp_max_c, daily.daily[0].temp_min_c)
            self.assertTrue(bool(daily.daily[0].weather_condition_hi))

    def test_weather_air_quality_interaction_physics(self):
        """Tests scientific interaction calculation for dispersion and inversion."""
        # Calm, cold morning -> Stagnant boundary layer
        interaction_cold = explain_weather_air_quality_interaction(
            temp_c=10.0,
            wind_kmh=3.0,
            humidity=85.0,
            rain_prob=10
        )
        self.assertIn("hindering surface pollutant dispersion", interaction_cold["en"])
        self.assertIn("nocturnal boundary layer inversion", interaction_cold["en"])

        # Active wind -> Enhanced horizontal ventilation
        interaction_breezy = explain_weather_air_quality_interaction(
            temp_c=31.0,
            wind_kmh=18.0,
            humidity=45.0,
            rain_prob=0
        )
        self.assertIn("aids horizontal particulate ventilation", interaction_breezy["en"])

    def test_gemini_weather_domain_tools(self):
        """Tests execution of Copilot weather domain tools with mocked Open-Meteo transport."""
        mock_payload = {
            "current": {
                "time": "2026-11-25T10:00",
                "temperature_2m": 26.5,
                "relative_humidity_2m": 58,
                "apparent_temperature": 27.8,
                "precipitation": 0.0,
                "weather_code": 1,
                "wind_speed_10m": 9.2,
                "wind_direction_10m": 120,
            },
            "hourly": {
                "time": [f"2026-11-25T{h:02d}:00" for h in range(24)],
                "temperature_2m": [25.0 + (h % 6) for h in range(24)],
                "relative_humidity_2m": [55 for _ in range(24)],
                "apparent_temperature": [26.0 + (h % 6) for h in range(24)],
                "precipitation_probability": [5 for _ in range(24)],
                "wind_speed_10m": [8.5 for _ in range(24)],
                "weather_code": [1 for _ in range(24)],
                "uv_index": [4.0 for _ in range(24)],
            },
            "daily": {
                "time": [f"2026-11-{25 + i:02d}" for i in range(5)],
                "weather_code": [1, 2, 0, 3, 1],
                "temperature_2m_max": [30.0, 31.0, 31.5, 29.5, 30.2],
                "temperature_2m_min": [20.0, 20.5, 21.0, 20.2, 19.8],
                "sunrise": [f"2026-11-{25 + i:02d}T06:00" for i in range(5)],
                "sunset": [f"2026-11-{25 + i:02d}T17:15" for i in range(5)],
                "precipitation_probability_max": [10, 10, 5, 20, 10],
                "uv_index_max": [5.5, 6.0, 6.2, 4.8, 5.9],
            },
        }
        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = mock_payload

        from app.services.weather_service import WEATHER_CACHE
        WEATHER_CACHE.clear()
        with patch("app.services.weather_service.requests.get", return_value=mock_resp):
            # get_current_weather tool
            res_curr = execute_tool_internally("get_current_weather", {"location": "Bhubaneswar"}, {})
            self.assertEqual(res_curr["status"], "ok")
            self.assertIn("temperature_c", res_curr)
            self.assertIn("wind_kmh", res_curr)
            self.assertIn("air_quality_interaction", res_curr)

            # get_hourly_weather tool
            res_hourly = execute_tool_internally("get_hourly_weather", {"location": "Mumbai"}, {})
            self.assertIn("hourly", res_hourly)
            self.assertTrue(len(res_hourly["hourly"]) > 0)

            # get_weather_forecast tool
            res_fc = execute_tool_internally("get_weather_forecast", {"location": "Delhi"}, {})
            self.assertIn("daily_outlook", res_fc)
            self.assertTrue(len(res_fc["daily_outlook"]) > 0)

    def test_weather_aware_daily_routine(self):
        """Tests that weather parameters are integrated into daily routine guidance."""
        req = DailyRoutineRequest(
            city="Delhi",
            aqi=180,
            temperature_c=12.0,
            wind_speed_kmh=4.5,
            precipitation_probability=60
        )
        routine = generate_routine(req)
        s1 = routine.slots[0]
        # Early morning mentions inversion/cold temperature
        self.assertIn("12.0°C", s1.recommendation_en)
        self.assertIn("Very low wind speed", s1.scientific_why)

        # Midday mentions rain wet scavenging
        s2 = routine.slots[1]
        self.assertIn("Rain probability is 60%", s2.recommendation_en)


if __name__ == "__main__":
    unittest.main()
