# PRANVYRA — API Contract Audit

**Audit Date:** 2026-11-25  
**FastAPI OpenAPI Paths Observed:** 42 paths (43 operations)

---

## 1. Complete Backend Endpoint Inventory

| Method | Path | Router | Frontend Consumer | Contract Status |
|---|---|---|---|---|
| `GET` | `/` | `main.py` | None | OK |
| `GET` | `/health` | `main.py` | Monitoring | OK |
| `GET` | `/api/air-quality/cities` | `air_quality.py` | None (frontend hardcodes `QUICK_CITIES`) | Unused by UI |
| `GET` | `/api/air-quality/current` | `air_quality.py` | `fetchCurrentAirQuality`, `fetchAirQualityByCoords` | **Schema OK, Provenance Flawed** |
| `GET` | `/api/air-quality/forecast` | `air_quality.py` | `fetchAirQualityForecast` | **Schema OK, Data Synthetic** |
| `POST` | `/api/air-quality/simulate` | `air_quality.py` | `runScenarioSimulation` | OK |
| `POST` | `/api/family-planner/guardian` | `family_planner.py` | `fetchFamilyGuardianPlan` | **Partial** (`city` omitted by `FamilyPlanner.tsx`) |
| `POST` | `/api/family-planner/recommendations` | `family_planner.py` | `fetchFamilyPlan` (defined in `api.ts`, unused by `FamilyPlanner.tsx`) | Legacy compatible |
| `POST` | `/api/indoor-air/sensor-reading` | `indoor_air.py` | `fetchRoomEvaluation` | OK (needs range validation) |
| `POST` | `/api/indoor-air/evaluate` | `indoor_air.py` | None (alias) | Compatible alias |
| `POST` | `/api/indoor-air/photo-assessment` | `indoor_air.py` | **NOT CALLED** (`IndoorAir.tsx` mocks locally) | Unused by UI |
| `POST` | `/api/indoor-air/audit` | `indoor_air.py` | `fetchIndoorAudit` (unused by `IndoorAir.tsx`) | Legacy compatible |
| `POST` | `/api/daily-routine/exposure` | `daily_routine.py` | `calculatePersonalExposure` | OK |
| `POST` | `/api/daily-routine/generate` | `daily_routine.py` | `fetchDailyRoutine` | OK |
| `POST` | `/api/daily-routine/planner` | `daily_routine.py` | None (6-slot planner unconsumed) | Unused by UI |
| `POST` | `/api/green-impact/calculate` | `green_impact.py` | `calculateGreenImpact` (legacy) | Legacy compatible |
| `POST` | `/api/sustainability/simulate` | `green_impact.py` | `simulateSustainabilityAction` | OK |
| `POST` | `/api/sustainability/actions/commit` | `green_impact.py` | `commitSustainabilityAction` | OK |
| `POST` | `/api/sustainability/actions/complete` | `green_impact.py` | `completeSustainabilityAction` | OK |
| `POST` | `/api/sustainability/actions/submit-evidence` | `green_impact.py` | `submitActionEvidence` | OK |
| `GET` | `/api/sustainability/dashboard` | `green_impact.py` | `fetchSustainabilityDashboard` | **Seeded with fake data** |
| `GET` | `/api/sustainability/methodology` | `green_impact.py` | `fetchSustainabilityMethodology` | OK |
| `POST` | `/api/copilot/chat` | `ai_copilot.py` | `consultAICopilot` | OK |
| `POST` | `/api/community/report` | `community.py` | `postCommunityReport` | OK |
| `GET` | `/api/community/reports` | `community.py` | `fetchCommunityReports` | **Returns other cities when empty** |
| `POST` | `/api/community/rwa-advisory` | `community.py` | `generateRwaAdvisory` | OK |
| `POST` | `/api/feedback/submit` | `feedback.py` | `submitContactFeedback` | OK (in-memory only) |
| `GET` | `/api/feedback/creator-info` | `feedback.py` | None | OK |
| `GET`/`POST` | `/api/voice/session` | `voice.py` | `fetchVoiceSession` | OK |
| `POST` | `/api/voice/query` | `voice.py` | `queryVoiceCopilot` | OK |
| `GET` | `/api/voice/briefing` | `voice.py` | `fetchDailyBriefing` | OK |
| `POST` | `/api/voice/tool` | `voice.py` | None (external webhook) | OK |
| `POST` | `/api/voice/greeting` | `voice.py` | `fetchVoiceGreeting` | **BROKEN CONTRACT WITH FRONTEND** |
| `GET` | `/api/weather/current` | `weather.py` | `fetchCurrentWeather` | **BROKEN CONTRACT WITH FRONTEND** |
| `GET` | `/api/weather/hourly` | `weather.py` | `fetchHourlyWeather` | **BROKEN CONTRACT WITH FRONTEND** |
| `GET` | `/api/weather/forecast` | `weather.py` | `fetchWeatherForecast` | **BROKEN CONTRACT WITH FRONTEND** |
| `POST` | `/api/routing/compare` | `routing.py` | `compareRoutes` | **Hardcoded 2 corridors** |
| `POST` | `/api/decisions/evaluate` | `decisions.py` | `evaluateGeminiDecisions` | OK |
| `POST` | `/api/decisions/classify-community-report` | `decisions.py` | None | OK |
| `POST` | `/api/decisions/classify-sustainability-action` | `decisions.py` | None | OK |
| `POST` | `/api/decisions/score-evidence` | `decisions.py` | None | Internal service used by `green_impact.py` |
| `POST` | `/api/decisions/classify-voice-intent` | `decisions.py` | None | OK |

---

## 2. Critical Frontend–Backend Contract Mismatches

### 2.1 Weather Endpoints (`/api/weather/current`, `/hourly`, `/forecast`)
- **Backend (`schemas.py` lines 418–454):**
  - `WeatherCurrentResponse` returns `{ city, latitude, longitude, current, weather_air_quality_interaction_en, weather_air_quality_interaction_hi, provider, provenance, is_cached, is_live, units }`.
  - `WeatherHourlyResponse` returns `{ city, latitude, longitude, hourly, provider, provenance }`.
  - `WeatherForecastResponse` returns `{ city, latitude, longitude, current, hourly, daily, weather_air_quality_interaction_en, weather_air_quality_interaction_hi, provider, provenance, is_cached, units }`.
  - `WeatherDailyPoint` omits `weather_condition_hi`.
- **Frontend (`types/index.ts` lines 376–397 & `WeatherIntelligenceCard.tsx` lines 86–87, 373, 440–441):**
  - Expects `currentWeather.weather`, `currentWeather.interaction` (an object with `{ summary_en, summary_hi, dispersion_potential, inversion_risk, rain_washout_effect, humidity_impact }`), `currentWeather.source`, `currentWeather.timestamp`, and `day.weather_condition_hi`.
  - **Impact:** When live backend responds, `weather` and `interaction` are `undefined`, leaving `WeatherIntelligenceCard` metrics blank.

### 2.2 Voice Greeting Endpoint (`POST /api/voice/greeting`)
- **Backend (`schemas.py` lines 462–475):** Returns `{ slot, base_greeting_en, base_greeting_hi, preferred_name, spoken_greeting, text_en, text_hi, language, timezone, local_time_ist, hour_ist, minute_ist }`.
- **Frontend (`types/index.ts` lines 400–411 & `VoiceModal.tsx` line 301):** Expects `{ slot, salutation, salutation_hi, spoken_text, spoken_text_hi, preferred_name, ist_time, minute_of_day, language }`.
- **Impact:** In `VoiceModal.tsx` line 301, `targetLang === 'hi' ? greetingData.spoken_text_hi : greetingData.spoken_text` evaluates to `undefined` against the real backend!

### 2.3 Air Quality Geolocation Query (`Header.tsx` -> `GET /api/air-quality/current?lat=...&lon=...`)
- `air_quality.py` lines 32–53: `city` defaults to `"Bhubaneswar"`. When `Header.tsx` calls `fetchAirQualityByCoords(lat, lon)` without `city`, `lat` and `lon` are numeric so `if lat is None ...` is skipped, and `city_name = city.strip()` sets `location.name = "Bhubaneswar"` even if the user's GPS is in Delhi or Mumbai! Then `get_nearby_stations("Bhubaneswar", lat, lon)` returns Bhubaneswar stations with huge distances instead of using `find_nearest_station_by_coords(lat, lon)`!

### 2.4 TypeScript `SustainabilityCommitRequest` vs Backend
- `schemas.py` defines `title: str`, `frequency_per_week`, `trip_distance_km`, `carpool_occupancy`, `baseline_vehicle`, `notes`. `api.ts` sends these correctly, though `types/index.ts` omits the request interface.
