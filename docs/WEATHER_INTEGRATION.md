# PRANVYRA — Live Weather Intelligence & Atmospheric Science Integration

## 1. Executive Summary

Air pollution and urban smog are dynamic atmospheric phenomena governed by meteorology. In Indian cities, severe air quality episodes (such as winter smog across the Indo-Gangetic Plain or localized vehicular trapping) are fundamentally shaped by planetary boundary layer physics, solar convective heating, wind dispersion, and humidity.

PRANVYRA integrates **Live Temperature and Weather Intelligence** directly with its National Air Quality Index (NAQI) telemetry to provide citizens with actionable, scientifically verified environmental guidance.

---

## 2. Atmospheric Science & Pollution Mechanics

PRANVYRA's weather engine computes four foundational atmospheric interactions:

### 2.1 Thermal Inversion vs. Solar Convective Mixing
- **Nocturnal Radiation Inversion:** At night and during early morning hours, the earth's surface radiates heat rapidly into clear skies, cooling the lowest layer of air. Warmer air aloft acts as an atmospheric lid (mixing height collapses below 150 meters), trapping vehicular emissions and biomass smoke close to the human breathing zone.
- **Solar Convection Window:** As midday solar insolation heats the ground surface (typically between 12:30 PM and 3:30 PM), buoyant thermal plumes elevate the planetary boundary layer above 800–1,200 meters. This vertical convection dilutes surface PM2.5 concentrations, creating the safest window for indoor cross-ventilation and outdoor transit.

### 2.2 Wind Velocity & Lateral Dispersion
- **Stagnant Air (< 7 km/h):** Calms and low wind velocities hinder lateral particulate dilution, causing vehicular tailpipe fumes (NO2, PM2.5) to pool along urban canyons and road corridors.
- **Ventilation Breeze (> 15 km/h):** Moderate surface breezes actively disperse localized plumes and promote regional atmospheric transport.

### 2.3 Humidity & Hygroscopic Aerosol Growth
- **High Relative Humidity (> 70%):** Fine aerosol particulate salts (sulfates, nitrates, ammonium) absorb water vapor from humid air, undergoing hygroscopic growth. This swells particle diameter, dramatically degrades optical visibility (smog/haze), and intensifies respiratory tract irritation.

### 2.4 Wet Scavenging (Rain Washout)
- **Precipitation Washout:** Rain droplets physically capture suspended particulate matter (wet deposition). While coarse particles (PM10) are readily scavenged by brief showers, fine sub-micron particles (PM2.5) require steady, prolonged rainfall for substantial ground-level reduction.

---

## 3. Architecture & Data Ingestion

```
+-----------------------------------+
| Open-Meteo Weather Forecast API   |
| (/v1/forecast - 15m Cache)       |
+-----------------+-----------------+
                  |
                  v
+-----------------+-----------------+
| FastAPI Weather Service Gateway   |
| (app/services/weather_service.py) |
+-----------------+-----------------+
                  |
        +---------+---------+
        |                   |
        v                   v
+-------+--------+  +-------+--------+
| Weather Router |  | Gemini Copilot |
| (/api/weather) |  | (Domain Tools) |
+-------+--------+  +-------+--------+
        |                   |
        +---------+---------+
                  |
                  v
+-----------------+-----------------+
| React Frontend UI & Recharts Card |
| (WeatherIntelligenceCard.tsx)     |
+-----------------------------------+
```

### 3.1 Open-Meteo Forecast Endpoint
- **URL:** `https://api.open-meteo.com/v1/forecast`
- **Timezone:** `Asia/Kolkata`
- **Cached Parameters:**
  - `temperature_2m` (°C) & `apparent_temperature` (°C)
  - `relative_humidity_2m` (%)
  - `wind_speed_10m` (km/h) & `wind_direction_10m` (degrees)
  - `weather_code` (WMO Standard Code)
  - `precipitation` (mm) & `precipitation_probability` (%)
  - `temperature_2m_max` / `temperature_2m_min` (°C)
  - `sunrise` & `sunset` (local IST times)
  - `uv_index` (daily solar irradiance rating)

### 3.2 15-Minute In-Memory Caching (`WEATHER_CACHE`)
To protect upstream rate limits and ensure sub-millisecond response latencies, query results are cached in-memory keyed by `(lat, lon, city)` with a 900-second (15-minute) TTL.

### 3.3 Offline Resilience Fallback
If network calls fail or the environment operates in an isolated sandbox, the engine seamlessly provides validated regional baseline structures for Indian metropolitan and tier-2 cities (Bhubaneswar, Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad, Lucknow, Patna, Pune) with zero system downtime.

---

## 4. API Contract Reference

### 4.1 `GET /api/weather/current`
Returns current weather parameters and the atmospheric dispersion assessment:
```json
{
  "city": "Bhubaneswar",
  "latitude": 20.2961,
  "longitude": 85.8245,
  "current": {
    "temperature_c": 29.0,
    "apparent_temperature_c": 31.5,
    "relative_humidity": 68.0,
    "wind_speed_kmh": 11.2,
    "wind_direction_deg": 130.0,
    "weather_code": 1,
    "weather_condition": "Mainly Clear",
    "weather_condition_hi": "मुख्यतः साफ",
    "precipitation_mm": 0.0,
    "precipitation_probability": 15,
    "temp_min_c": 21.0,
    "temp_max_c": 32.0,
    "sunrise": "05:58",
    "sunset": "17:15",
    "uv_index": 4.5
  },
  "weather_air_quality_interaction_en": "Gentle wind speed (11.2 km/h) maintains moderate regional atmospheric transport. Daytime solar insolation supports steady convective mixing height, reducing immediate breathing-zone stagnation.",
  "weather_air_quality_interaction_hi": "सामान्य हवा गति (11.2 किमी/घंटा) मध्यम स्तर का वायु प्रवाह बनाए रखती है। दिन की धूप से हवा गर्म होकर ऊपर उठती है, जिससे सांस लेने के स्तर पर प्रदूषण का ठहराव कम होता है।",
  "provider": "Open-Meteo Weather Forecast Model",
  "provenance": "Open-Meteo 15-minute meteorological baseline with boundary dispersion calculation",
  "is_cached": true,
  "is_live": false,
  "units": {
    "temperature": "°C",
    "apparent_temperature": "°C",
    "wind_speed": "km/h",
    "precipitation": "mm",
    "humidity": "%"
  }
}
```

### 4.2 `GET /api/weather/hourly`
Returns 24-hour hourly trend points for temperature, feels like, humidity, wind, and rain probability.

### 4.3 `GET /api/weather/forecast`
Returns 5-day daily forecast projections including min/max temperatures, sunrise/sunset, and rain probability.

---

## 5. Gemini AI Copilot Weather Tools

PRANVYRA's AI Copilot expands its native domain tools to inspect weather telemetry:
1. `get_current_weather(location)`: Ingests live temperature, humidity, wind, and dispersion analysis.
2. `get_hourly_weather(location)`: Ingests 24-hour temperature and precipitation projections.
3. `get_weather_forecast(location)`: Ingests 5-day outlook.

When users ask questions such as:
- *"Is it going to rain in Bhubaneswar today and will it clean the air?"*
- *"What is the temperature and when is the best time for my morning walk?"*
- *"Why is Delhi air so bad on cold winter mornings?"*

Gemini executes the weather domain tools, grounds its reasoning in actual meteorological telemetry, and explains the boundary layer dispersion physics clearly in English or Hindi.
