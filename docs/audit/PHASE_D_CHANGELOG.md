# PRANVYRA — Phase D Changelog (Data Integrity & Defect Remediation)

**Phase:** Phase D Only (D1 Data Integrity, D2 Security & Contracts, D3 Tests & Regression Verification)  
**Workspace:** `D:\PRANVYR`  
**Verified Pre-Phase-D Backup:** `D:\pranvyra-backup-promptwars` (123/123 files verified, `.env` preserved)

---

## Summary of Changes

Phase D eliminated silent city substitution, fabricated environmental telemetry, synthetic fallback baselines, seeded fake user achievements, API contract mismatches, and identified security gaps across the backend and frontend while preserving all existing PRANVYRA modules, routes, and bilingual functionality.

---

## Backend Changes

### 1. New Data Validation & Provenance Module
- **`backend/app/services/provenance.py` (New)**
  - Added canonical CPCB unit registry (`CANONICAL_UNITS`) and plausibility bounds (`POLLUTANT_BOUNDS`).
  - Added `utc_now_iso()`, `parse_iso_timestamp()`, `validate_coordinates()`, `normalize_unit_string()`, `normalize_pollutant_value()`, `assess_timestamp_freshness()`, `build_observation_record()`, and `deduplicate_observations()`.

### 2. D1 — Data Integrity & Provider Handling
- **`backend/app/services/open_meteo.py`**
  - Removed silent Bhubaneswar coordinate fallback in `geocode_indian_city()`; unknown/unresolvable locations raise `LocationResolutionError`, and empty inputs raise `ValueError`.
  - Removed `CITY_BASELINES` fallback mixing inside `fetch_live_air_quality_data()`. Upstream timeouts, HTTP failures, and empty payloads now return explicit `status: "unavailable"` structures with `aqi: None` and `observation_type: "unavailable"`.
  - Added coordinate validation, unit normalization, timestamp freshness assessment, and duplicate observation collapse (`deduplicate_observations`).
  - Replaced synthetic diurnal multiplier generation in `generate_forecast_trends` with live Open-Meteo AQ hourly/daily forecast retrieval (`fetch_live_air_quality_forecast()`), returning `status: "unavailable"` and empty series when unreachable.
- **`backend/app/services/openaq.py`**
  - Stopped stamping `datetime.utcnow()` onto static directory stations and stopped fabricating `<City> District CAAQMS Station` (`3.5 km`) records for unknown cities.
  - Reclassified local station directory entries strictly as `provenance: "REFERENCE_REGISTRY"` with explicit `latitude`, `longitude`, and a 50 km distance cutoff for coordinate queries (`find_nearest_station_by_coords()` returns `None` outside range).
- **`backend/app/services/cpcb_aqi.py`**
  - Enforced the CPCB particulate requirement in `compute_indian_naqi()`: at least one particulate reading (`pm25` or `pm10`) is required before issuing a numerical NAQI (`aqi: None`, `is_valid: False` otherwise).
  - Added Hindi category labels (`अच्छा`, `संतोषजनक`, `मध्यम`, `खराब`, `बहुत खराब`, `गंभीर`) and `get_aqi_category_bilingual()`.
- **`backend/app/services/weather_service.py`**
  - Removed hardcoded `CITY_WEATHER_BASELINES` offline fallback; failed or timed-out Open-Meteo Forecast calls return `_unavailable_weather_response()` with `status: "unavailable"`, `current: None`, and zero cache poisoning (`WEATHER_CACHE` stores only successful responses).
  - Added defensive bounds-safe array accessor `_at()` for partial hourly/daily Open-Meteo arrays.
- **`backend/app/api/air_quality.py`**
  - Mapped `LocationResolutionError` to HTTP `404` and invalid empty/coordinate inputs to HTTP `422`.
  - Unwrapped FastAPI `Param` defaults safely (`isinstance(..., Param)`) so direct Python test calls and HTTP requests behave identically, and changed default `city` to `Query(None)` so GPS coordinate lookups without a city parameter do not falsely attach `"Bhubaneswar"`.
  - Populated `category_hi`, `status`, `error_detail`, `observation_type`, `freshness_status`, `missing_data_status`, `validation_status`, and `observations` on current/forecast responses.
- **`backend/app/api/routing.py`**
  - Removed hardcoded Bhubaneswar and Delhi simulated routes; `/api/routing/compare` now returns `has_sufficient_coverage: False`, `routes: []`, `recommended_route_id: None`, and an explicit coverage disclosure until live corridor geometry and per-waypoint station telemetry are connected.
- **`backend/app/api/community.py`**
  - Removed fabricated pre-seeded community hazard reports.
  - Fixed `GET /api/community/reports?city=<X>` filtering so unmatched cities return `[]` instead of cross-city records.
- **`backend/app/api/green_impact.py`**
  - Removed pre-seeded fake `VERIFIED` and `COMMITTED` session actions, removed `max(simulated_co2, 142.50)` synthetic floor clamping, zeroed unverified goal progress values, and removed hardcoded `streak_weeks = 3`.
- **`backend/app/api/indoor_air.py`**
  - Updated `POST /api/indoor-air/photo-assessment` to return explicit `analysis_mode: "manual_checklist_only"` rather than implying automated computer-vision defect detection.
- **`backend/app/api/daily_routine.py`**
  - Removed duplicate unreachable `return DailyRoutineResponse(...)` blocks in `generate_granular_planner()`.
- **`backend/app/models/schemas.py`**
  - Added `ObservationRecord`, station `latitude`/`longitude`, explicit provenance/freshness/status fields on `AirQualityCurrentResponse` & `AirQualityForecastResponse`, dual compatibility fields on `WeatherCurrentResponse`/`WeatherHourlyResponse`/`WeatherForecastResponse`/`WeatherDailyPoint`/`DailyBriefingResponse`, and bilingual `spoken_text`/`spoken_text_hi` compatibility fields on `GreetingResponse`.

### 3. D2 — API Contracts & Security
- **`backend/app/services/gemini_service.py`**
  - Moved `GEMINI_API_KEY` out of the query string into the `x-goog-api-key` HTTP request header (`url = https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent`).
  - Replaced bare `except Exception: pass` with structured `logger.warning(...)` diagnostics.
  - Propagated `LocationResolutionError` / `ValueError` cleanly inside `execute_tool_internally()` to return `status: "unavailable"`.
  - Replaced `"Bhubaneswar"` default context fallback in `build_expert_dynamic_response()` with `"Selected Location"` and removed fabricated route comparisons from the `compare_routes` internal tool.
- **`backend/app/services/decisions_service.py`**
  - Updated local keyword-classifier fallback attribution from `"gemini-decision-1"` / `"Google Gemini Decisions API Engine"` to `"deterministic-rules-v1"` / `"PRANVYRA Deterministic Structured Classifier (Gemini Decisions SDK unavailable)"`.
- **`backend/app/api/weather.py`**
  - Added compatibility fields (`weather`, `interaction`, `location`, `source`, `timestamp`) alongside existing response keys, added `Param` default unwrapping, and stopped defaulting GPS-coordinate lookups to `"Bhubaneswar"`.
- **`backend/app/api/voice.py`**
  - Populated `category_hi` from `get_aqi_category_bilingual`, added honest offline unavailability messaging in `/api/voice/briefing`, and exposed `spoken_text`/`spoken_text_hi` on `GreetingResponse`.
- **`backend/app/api/feedback.py`**
  - Changed response `delivery_status` to `"LOGGED_IN_MEMORY_QUEUE"` with an accurate message noting there is no external SMTP/email relay active.
- **`backend/app/main.py`**
  - Restricted CORS `allow_origins` from wildcard `["*"]` to `settings.ALLOWED_ORIGINS`.
- **`backend/requirements.txt`**
  - Added `requests>=2.31.0`.

---

## Frontend Changes

- **`frontend/src/types/index.ts`**
  - Updated response interfaces (`AirQualityCurrentResponse`, `AirQualityForecastResponse`, `MonitoringStation`, `WeatherCurrentResponse`, `DailyBriefingData`, `GreetingResponse`) for nullable AQI/weather/coordinates and explicit provenance/status fields.
- **`frontend/src/services/api.ts`**
  - Removed all hardcoded Bhubaneswar/offline synthetic AQI, coordinate, forecast, station, briefing, and weather generators; failures now return structured `status: 'unavailable'` responses (`buildUnavailableAirQuality`, `buildUnavailableForecast`, `buildUnavailableWeatherCurrent`, `buildUnavailableBriefing`).
- **`frontend/src/App.tsx`**
  - Removed `currentData?.aqi || 142` substitutions across header badge, `FamilyPlanner`, `DailyRoutine`, `AICopilot`, `CommunityAction`, and `VoiceModal`, passing `currentData?.aqi ?? null`, `currentCity`, and live `pm25` instead.
- **`frontend/src/components/modules/OverviewDashboard.tsx`**
  - Displays `--` and honest unavailability provenance instead of defaulting to `142`.
- **`frontend/src/components/modules/AirIntelligence.tsx`**
  - Renders a live unavailability alert when `currentData.status === 'unavailable'`, displays `--` for missing weather/pollutants, hides Recharts forecast charts with an honest unavailable panel when `forecast.status === 'unavailable'`, displays `observation_type` and `freshness_status`, and labels station registry cards `"Reference Registry"` rather than `"Active"`.
- **`frontend/src/components/common/AirQualityMap.tsx`**
  - Added `escapeHtml()` sanitization for Leaflet popups and removed synthetic polar coordinate offsets (`dLat`/`dLon`); station markers plot only when verified `latitude` and `longitude` are numbers.
- **`frontend/src/components/modules/WeatherIntelligenceCard.tsx`**
  - Reads `currentWeather?.current || currentWeather?.weather`, renders an honest retry panel when `status === 'unavailable'`, removes hardcoded `'5.2'` UV fallback, and safely falls back `day.weather_condition_hi || day.weather_condition`.
- **`frontend/src/components/modules/IndoorAir.tsx`**
  - Cleared pre-filled simulated sensor defaults (`650`, `42`, `75`, `24.5`, `52`, `85` -> `''`) so unmeasured fields start cleanly as `UNKNOWN`; avoids auto-saving blank mount evaluations to `localStorage`; updated photo checklist labels to `"VISUAL OBSERVATION (Manual Checklist Only): ..."`.
- **`frontend/src/components/modules/GreenImpact.tsx`**
  - Replaced synthetic dashboard fallback numbers (`?? 49.2`, `72.2`, `20.3`, `32.4`, `2344`, `3`, `1`, `2`, `1`) with `?? 0` and removed the dummy `"Sample"` receipt button.
- **`frontend/src/components/modules/DailyRoutine.tsx`, `FamilyPlanner.tsx`, `AICopilot.tsx`, `CommunityAction.tsx`**
  - Accepted nullable `aqi: number | null` without `142` fallbacks, surfaced honest unavailability notices when live telemetry is absent, wired `currentCity` to `FamilyPlanner`, added empty-city state to `CommunityAction`, and used live `pm25` when present in `DailyRoutine`.
- **`frontend/src/components/voice/VoiceModal.tsx`**
  - Removed default `currentAqi = 145` fallback and read `spoken_text_hi`/`text_hi`/`spoken_greeting` safely for Hindi/English greetings.
- **`frontend/src/components/common/ContactFeedbackModal.tsx`**
  - Replaced stale `"SURAKSHA GRID"` copy with `"PRANVYRA"` and replaced `"securely delivered to badalsahu200ns@gmail.com"` claims with honest local session queue wording.

---

## Test Suite Updates
- **`backend/tests/test_data_integrity.py` (New)** — 14 unit tests covering Phase D data integrity, provider failure handling, coordinate/unit/timestamp validation, duplicate removal, Hindi CPCB labels, Gemini header auth, and CORS configuration.
- **`backend/tests/test_api.py`** — Updated assertions in `test_voice_query_turn_processing`, `test_nearest_caaqms_station_by_coordinates`, and `test_exposure_aware_route_comparison` to match honest offline/registry/insufficient-coverage behavior.
- **`backend/tests/test_sustainability_and_decisions.py`** — Updated `test_api_sustainability_dashboard_and_methodology` and `test_api_decisions_evaluate_endpoint` assertions for empty initial green-impact session state and honest `"deterministic-rules-v1"` fallback labelling.
- **`backend/tests/test_weather_greetings.py`** — Added `unittest.mock.patch` for Open-Meteo weather HTTP responses in `test_weather_service_current_hourly_forecast` and `test_gemini_weather_domain_tools` so structure tests run deterministically offline without falling back to synthetic city weather baselines.
