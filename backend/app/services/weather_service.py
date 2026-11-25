"""
PRANVYRA Live Weather Intelligence Service.
Integrates Open-Meteo Weather Forecast API with 15-minute caching and
meteorological/air-quality dispersion analysis.

Scientific Integrity Rules:
- Never fabricate weather readings or forecasts when Open-Meteo is unreachable.
- Never silently substitute another city's weather baseline.
- Never cache failed responses.
"""
import logging
import time
from datetime import datetime
from typing import Dict, Any, List, Optional, Tuple
import requests

from app.services.provenance import utc_now_iso, validate_coordinates

logger = logging.getLogger(__name__)

# In-memory weather cache: key -> (timestamp, data)
WEATHER_CACHE: Dict[str, Tuple[float, Dict[str, Any]]] = {}
CACHE_TTL_SECONDS = 900  # 15 minutes

WMO_WEATHER_CODES: Dict[int, Tuple[str, str]] = {
    0: ("Clear Sky", "साफ आसमान"),
    1: ("Mainly Clear", "मुख्यतः साफ"),
    2: ("Partly Cloudy", "आंशिक रूप से बादल"),
    3: ("Overcast", "घने बादल"),
    45: ("Fog", "कोहरा"),
    48: ("Depositing Rime Fog", "घना कोहरा"),
    51: ("Light Drizzle", "हल्की बूंदाबांदी"),
    53: ("Moderate Drizzle", "मध्यम बूंदाबांदी"),
    55: ("Dense Drizzle", "तेज बूंदाबांदी"),
    61: ("Slight Rain", "हल्की बारिश"),
    63: ("Moderate Rain", "मध्यम बारिश"),
    65: ("Heavy Rain", "भारी बारिश"),
    71: ("Slight Snow", "हल्की बर्फबारी"),
    73: ("Moderate Snow", "मध्यम बर्फबारी"),
    75: ("Heavy Snow", "भारी बर्फबारी"),
    80: ("Slight Rain Showers", "हल्की बौछारें"),
    81: ("Moderate Rain Showers", "मध्यम बौछारें"),
    82: ("Violent Rain Showers", "तेज बौछारें"),
    95: ("Thunderstorm", "गरज के साथ तूफान"),
    96: ("Thunderstorm with Hail", "ओलावृष्टि के साथ तूफान"),
    99: ("Severe Thunderstorm with Hail", "भारी ओलावृष्टि के साथ तूफान"),
}


def get_weather_condition_text(code: int) -> Tuple[str, str]:
    """Returns English and Hindi descriptions for a WMO weather code."""
    return WMO_WEATHER_CODES.get(code, ("Partly Cloudy", "आंशिक रूप से बादल"))


def explain_weather_air_quality_interaction(
    temp_c: float,
    wind_kmh: float,
    humidity: float,
    rain_prob: int,
) -> Dict[str, str]:
    """
    Produces scientifically grounded explanations of how current meteorological
    parameters influence local air quality and particulate dispersion.
    """
    en_points = []
    hi_points = []

    if wind_kmh < 7.0:
        dispersion_potential = "Poor"
        en_points.append("Light wind velocity (<7 km/h) creates stagnant boundary conditions, hindering surface pollutant dispersion.")
        hi_points.append("हवा की गति धीमी (<7 किमी/घंटा) होने से प्रदूषक जमीन के करीब जमा रहते हैं और प्राकृतिक फैलाव नहीं हो पाता।")
    elif wind_kmh > 15.0:
        dispersion_potential = "High"
        en_points.append(f"Moderate surface wind ({wind_kmh:.1f} km/h) aids horizontal particulate ventilation and dilutes local vehicle exhaust plumes.")
        hi_points.append(f"सक्रिय सतही हवा ({wind_kmh:.1f} किमी/घंटा) प्रदूषक कणों को बहाकर वायु को अपेक्षाकृत तेजी से साफ करने में मदद करती है।")
    else:
        dispersion_potential = "Moderate"
        en_points.append(f"Gentle wind speed ({wind_kmh:.1f} km/h) maintains moderate regional atmospheric transport.")
        hi_points.append(f"सामान्य हवा गति ({wind_kmh:.1f} किमी/घंटा) मध्यम स्तर का वायु प्रवाह बनाए रखती है।")

    if temp_c < 20.0:
        inversion_risk = "High" if wind_kmh < 7.0 else "Moderate"
        en_points.append("Cooler temperatures promote shallow nocturnal boundary layer inversion, which can trap early morning smoke close to ground level.")
        hi_points.append("कम तापमान के कारण सुबह 'तापमान व्युत्क्रमण' (Inversion) होता है, जिससे धुआं और धूल जमीन की निचली सतह पर फंस जाते हैं।")
    elif temp_c > 35.0:
        inversion_risk = "Low"
        en_points.append("High ambient temperatures stimulate strong vertical thermal convection, lifting ground particulate matter but accelerating photochemical ground-level ozone formation.")
        hi_points.append("अत्यधिक तापमान से धूल ऊपर उठती है, लेकिन धूप की तेजी से जमीन पर ओजोन (Ground-level Ozone) की मात्रा बढ़ सकती है।")
    else:
        inversion_risk = "Low"
        en_points.append("Daytime solar insolation supports steady convective mixing height, reducing immediate breathing-zone stagnation.")
        hi_points.append("दिन की धूप से हवा गर्म होकर ऊपर उठती है, जिससे सांस लेने के स्तर पर प्रदूषण का ठहराव कम होता है।")

    if rain_prob > 40:
        rain_washout = f"Likely ({rain_prob}%)"
        en_points.append(f"Elevated rain probability ({rain_prob}%) may induce wet scavenging of coarse particles (PM10), though fine aerosol PM2.5 requires prolonged precipitation for significant washout.")
        hi_points.append(f"बारिश की संभावना ({rain_prob}%) धूल के मोटे कणों को दबा सकती है, हालांकि PM2.5 जैसे बारीक कणों को साफ करने के लिए निरंतर वर्षा की आवश्यकता होती है।")
    else:
        rain_washout = "Minimal"

    if humidity > 70.0:
        humidity_impact = f"High relative humidity ({humidity:.0f}%) can enhance hygroscopic haze growth."
        en_points.append(f"High relative humidity ({humidity:.0f}%) can cause hygroscopic growth of fine particulate salts, increasing optical haze and respiratory tract irritation.")
        hi_points.append(f"हवा में अत्यधिक नमी ({humidity:.0f}%) के कारण प्रदूषण के कण फूल जाते हैं, जिससे धुंध बढ़ती है और सांस में जलन हो सकती है।")
    else:
        humidity_impact = f"Relative humidity ({humidity:.0f}%) is below hygroscopic haze amplification threshold."

    return {
        "en": " ".join(en_points),
        "hi": " ".join(hi_points),
        "dispersion_potential": dispersion_potential,
        "inversion_risk": inversion_risk,
        "rain_washout_effect": rain_washout,
        "humidity_impact": humidity_impact,
    }


def _unavailable_weather_response(city_name: str, lat: float, lon: float, reason: str) -> Dict[str, Any]:
    now_ts = utc_now_iso()
    return {
        "status": "unavailable",
        "error_detail": reason,
        "city": city_name,
        "latitude": lat,
        "longitude": lon,
        "current": None,
        "hourly_forecast": [],
        "daily_forecast": [],
        "interaction": None,
        "weather_air_quality_interaction_en": f"Weather dispersion analysis unavailable: {reason}",
        "weather_air_quality_interaction_hi": "मौसम डेटा उपलब्ध न होने के कारण वायु फैलाव विश्लेषण अनुपलब्ध है।",
        "provider": "Open-Meteo Weather Forecast API (Unavailable)",
        "provenance": "UNAVAILABLE (Open-Meteo Weather API unreachable)",
        "observation_type": "unavailable",
        "timestamp": now_ts,
        "is_cached": False,
        "is_live": False,
        "units": {
            "temperature": "°C",
            "apparent_temperature": "°C",
            "wind_speed": "km/h",
            "precipitation": "mm",
            "humidity": "%",
        },
    }


def fetch_live_weather_intelligence(
    lat: float,
    lon: float,
    city_name: str,
) -> Dict[str, Any]:
    """
    Retrieves current modelled weather, 24h hourly forecast, and 5-day daily outlook
    from Open-Meteo Forecast API. Caches successful live responses for 15 minutes.
    Never fabricates weather readings on outage.
    """
    coords_ok, coord_err = validate_coordinates(lat, lon)
    if not coords_ok:
        return _unavailable_weather_response(city_name, 0.0, 0.0, coord_err or "Invalid coordinates.")

    cache_key = f"{round(lat, 2)}_{round(lon, 2)}_{city_name.lower().strip()}"
    now_ts = time.time()

    if cache_key in WEATHER_CACHE:
        cached_time, cached_data = WEATHER_CACHE[cache_key]
        if now_ts - cached_time < CACHE_TTL_SECONDS:
            return {**cached_data, "is_cached": True}

    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m",
        "hourly": "temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
        "timezone": "Asia/Kolkata",
        "forecast_days": 5,
    }

    try:
        resp = requests.get(url, params=params, timeout=3.0)
        if resp.status_code != 200:
            return _unavailable_weather_response(city_name, lat, lon, f"Open-Meteo returned HTTP {resp.status_code}.")

        data = resp.json()
        cur = data.get("current") or {}
        if not cur or cur.get("temperature_2m") is None:
            return _unavailable_weather_response(city_name, lat, lon, "Open-Meteo returned empty current weather payload.")

        code = int(cur.get("weather_code", 0) or 0)
        c_en, c_hi = get_weather_condition_text(code)

        def _at(arr: Optional[List[Any]], idx: int, default: Any) -> Any:
            if not arr or idx >= len(arr) or arr[idx] is None:
                return default
            return arr[idx]

        live_hourly = data.get("hourly") or {}
        hourly_forecast: List[Dict[str, Any]] = []
        if "time" in live_hourly:
            times = live_hourly["time"][:24]
            for i, t_str in enumerate(times):
                h_code = int(_at(live_hourly.get("weather_code"), i, 0))
                h_c_en, _ = get_weather_condition_text(h_code)
                hourly_forecast.append({
                    "time": t_str,
                    "hour_label": datetime.fromisoformat(t_str).strftime("%I:%M %p"),
                    "temperature_c": float(_at(live_hourly.get("temperature_2m"), i, cur["temperature_2m"])),
                    "apparent_temperature_c": float(_at(live_hourly.get("apparent_temperature"), i, cur.get("apparent_temperature", cur["temperature_2m"]))),
                    "precipitation_probability": int(_at(live_hourly.get("precipitation_probability"), i, 0)),
                    "precipitation_mm": float(_at(live_hourly.get("precipitation"), i, 0.0)),
                    "weather_code": h_code,
                    "weather_condition": h_c_en,
                    "wind_speed_kmh": float(_at(live_hourly.get("wind_speed_10m"), i, 0.0)),
                    "relative_humidity": float(_at(live_hourly.get("relative_humidity_2m"), i, 0.0)),
                })

        live_daily = data.get("daily") or {}
        daily_outlook: List[Dict[str, Any]] = []
        if "time" in live_daily:
            d_times = live_daily["time"][:5]
            for i, d_str in enumerate(d_times):
                d_code = int(_at(live_daily.get("weather_code"), i, 0))
                d_c_en, d_c_hi = get_weather_condition_text(d_code)
                sr_raw = str(_at(live_daily.get("sunrise"), i, ""))
                ss_raw = str(_at(live_daily.get("sunset"), i, ""))
                daily_outlook.append({
                    "date": d_str,
                    "day_label": datetime.fromisoformat(d_str).strftime("%a, %b %d"),
                    "temp_max_c": float(_at(live_daily.get("temperature_2m_max"), i, cur["temperature_2m"])),
                    "temp_min_c": float(_at(live_daily.get("temperature_2m_min"), i, cur["temperature_2m"])),
                    "precipitation_probability_max": int(_at(live_daily.get("precipitation_probability_max"), i, 0)),
                    "precipitation_sum_mm": float(_at(live_daily.get("precipitation_sum"), i, 0.0)),
                    "weather_code": d_code,
                    "weather_condition": d_c_en,
                    "weather_condition_hi": d_c_hi,
                    "wind_speed_max_kmh": float(_at(live_daily.get("wind_speed_10m_max"), i, 0.0)),
                    "sunrise": sr_raw.split("T")[-1][:5] if "T" in sr_raw else "06:00",
                    "sunset": ss_raw.split("T")[-1][:5] if "T" in ss_raw else "17:30",
                })

        temp_min = daily_outlook[0]["temp_min_c"] if daily_outlook else float(cur["temperature_2m"])
        temp_max = daily_outlook[0]["temp_max_c"] if daily_outlook else float(cur["temperature_2m"])
        sunrise = daily_outlook[0]["sunrise"] if daily_outlook else "--:--"
        sunset = daily_outlook[0]["sunset"] if daily_outlook else "--:--"
        precip_prob = (
            hourly_forecast[0]["precipitation_probability"]
            if hourly_forecast
            else (daily_outlook[0]["precipitation_probability_max"] if daily_outlook else 0)
        )

        current_weather = {
            "temperature_c": float(cur["temperature_2m"]),
            "apparent_temperature_c": float(cur.get("apparent_temperature", cur["temperature_2m"])),
            "relative_humidity": float(cur.get("relative_humidity_2m", 0.0)),
            "wind_speed_kmh": float(cur.get("wind_speed_10m", 0.0)),
            "wind_direction_deg": float(cur.get("wind_direction_10m", 0.0)),
            "weather_code": code,
            "weather_condition": c_en,
            "weather_condition_hi": c_hi,
            "precipitation_mm": float(cur.get("precipitation", 0.0)),
            "precipitation_probability": precip_prob,
            "temp_min_c": temp_min,
            "temp_max_c": temp_max,
            "sunrise": sunrise,
            "sunset": sunset,
            "uv_index": None,
            "last_updated": cur.get("time", utc_now_iso()),
        }

        interaction = explain_weather_air_quality_interaction(
            current_weather["temperature_c"],
            current_weather["wind_speed_kmh"],
            current_weather["relative_humidity"],
            current_weather["precipitation_probability"],
        )

        retrieval_iso = utc_now_iso()
        result = {
            "status": "ok",
            "error_detail": None,
            "city": city_name,
            "latitude": lat,
            "longitude": lon,
            "current": current_weather,
            "hourly_forecast": hourly_forecast,
            "daily_forecast": daily_outlook,
            "interaction": {
                "summary_en": interaction["en"],
                "summary_hi": interaction["hi"],
                "dispersion_potential": interaction["dispersion_potential"],
                "inversion_risk": interaction["inversion_risk"],
                "rain_washout_effect": interaction["rain_washout_effect"],
                "humidity_impact": interaction["humidity_impact"],
            },
            "weather_air_quality_interaction_en": interaction["en"],
            "weather_air_quality_interaction_hi": interaction["hi"],
            "provider": "Open-Meteo High-Resolution Weather Forecast API",
            "provenance": "MODELLED (Numerical Weather Prediction ECMWF/ICON)",
            "observation_type": "modelled",
            "timestamp": retrieval_iso,
            "is_cached": False,
            "is_live": True,
            "units": {
                "temperature": "°C",
                "apparent_temperature": "°C",
                "wind_speed": "km/h",
                "precipitation": "mm",
                "humidity": "%",
            },
        }
        WEATHER_CACHE[cache_key] = (now_ts, result)
        return result

    except requests.Timeout:
        logger.warning("Open-Meteo Weather API timed out for %s", city_name)
        return _unavailable_weather_response(city_name, lat, lon, "Open-Meteo Weather API request timed out.")
    except requests.RequestException as exc:
        logger.warning("Open-Meteo Weather API unreachable for %s: %s", city_name, exc)
        return _unavailable_weather_response(city_name, lat, lon, "Open-Meteo Weather API unreachable.")
    except Exception as exc:
        logger.warning("Unexpected error parsing Open-Meteo Weather API for %s: %s", city_name, exc)
        return _unavailable_weather_response(city_name, lat, lon, "Failed to parse Open-Meteo Weather response.")
