# PRANVYRA — Phase 1 Complete Repository & Functional Audit Report

**Audit Date:** 2026-11-25  
**Workspace:** `D:\PRANVYR`  
**GitHub Repository:** `https://github.com/badalsahu200ns-png/pranvyra-urban-air-quality-assistant` (`main` @ `520801354e0025055946efddc4e41f1eac0ba3e1`)  
**Stack:** React 18 + Vite 5 + TypeScript + Tailwind CSS (Frontend) | FastAPI + Pydantic + Python 3.11.9 (Backend)

---

## 1. Executive Summary

PRANVYRA is a functional React/Vite/TypeScript + FastAPI application implementing 8 primary workspace modules, bilingual English/Hindi localization, a CPCB NAQI computation engine, Open-Meteo weather and air quality adapters, household protection plans, indoor sensor evaluation (`Room-Check` 4-tier methodology), personal exposure calculators, sustainability impact tracking, community hazard reporting, Gemini Copilot / structured classifier endpoints, and a Web Speech API + ElevenLabs voice modal.

Following the recent Phase D data-integrity remediation (`docs/audit/PHASE_D_CHANGELOG.md`), fabricated fallbacks (silent Bhubaneswar substitution, synthetic weather/pollutant baselines, fake OpenAQ telemetry stamping, pre-seeded Green Impact achievements, and hardcoded corridor routes) were removed and replaced with honest `unavailable` / `REFERENCE_REGISTRY` / insufficient-coverage states.

However, auditing the actual repository against the 12 target modules and Google Maps requirements reveals critical architectural and product gaps:

1. **Google Maps Does Not Exist Yet:** `GoogleMapProvider`, `GoogleAirQualityMap`, `LiveMapView`, `@googlemaps/js-api-loader`, `@vis.gl/react-google-maps`, Google Maps JavaScript API script tags, Map IDs, and Google Maps environment variables are **completely absent** from the codebase. Mapping is currently handled by **Leaflet** (`leaflet ^1.9.4`) inside `AirQualityMap.tsx` as a sub-panel of `AirIntelligence`.
2. **4 Target Modules Are Missing or Merged Rather Than Standalone:** `Live Air Quality Map`, `Family Air Twin`, `Air-to-Action Planner`, `Evidence Ledger`, and `Settings` do not exist as distinct 12-tab modules/pages (`Header.tsx` defines 8 tabs, `Settings` is split across two modals, `Evidence Ledger` is embedded in `GreenImpact`, and `Family Air Twin` is not built — only `FamilyPlanner` / Family Air Guardian exists).
3. **External Live Telemetry & Ground Stations Offline/Unconnected:** Real CPCB CAAQMS / OpenAQ station telemetry is not polled (only a 10-city static `REFERENCE_REGISTRY` is returned), route exposure comparison is disabled (`has_sufficient_coverage: False`), and outbound live Open-Meteo / Gemini / ElevenLabs requests cannot be live-verified inside the network-isolated environment.
4. **Missing Runtime Packages:** `pytest` and `pytest-asyncio` (declared in `backend/requirements.txt`) are not installed in Python 3.11.9, and `google-genai` (optionally imported by `backend/app/services/decisions_service.py`) is neither listed in `backend/requirements.txt` nor installed.
5. **Baseline Checks Pass Within Offline Scope:** `python -m unittest` passes **67/67** tests, `verify_greetings.py` passes **8/8**, `frontend/tests/smoke_test.mjs` passes **22/22**, `tsc --noEmit` exits **0**, and `npm --prefix frontend run build` succeeds.

---

## 2. Architecture Assessment

### 2.1 Repository Structure
- **`backend/app/main.py`**: FastAPI application mounting 12 routers (`/api/air-quality`, `/api/family-planner`, `/api/indoor-air`, `/api/daily-routine`, `/api/sustainability` + `/api/green-impact`, `/api/copilot`, `/api/community`, `/api/feedback`, `/api/voice`, `/api/weather`, `/api/routing`, `/api/decisions`) plus `/health` and `/`.
- **`backend/app/services/`**:
  - Core calculations & validation: `cpcb_aqi.py`, `provenance.py`, `indoor_evaluator.py`, `impact_calculator.py`, `greeting_service.py`
  - External & AI adapters: `open_meteo.py`, `openaq.py`, `weather_service.py`, `gemini_service.py`, `decisions_service.py`
  - Asset helper: `generate_assets.py`
- **`frontend/src/`**:
  - Entry & state shell: `App.tsx` (state-based tab switching via `NavTab`, no `react-router-dom`)
  - Common UI/modals: `Header.tsx`, `Footer.tsx`, `AirQualityMap.tsx`, `AqiBadge.tsx`, `ContactFeedbackModal.tsx`, `FirstUseNamePrompt.tsx`, `GreetingSettingsModal.tsx`, `ThemeAppearanceModal.tsx`, `Logo.tsx`, `VoiceAssistantBar.tsx` (unused)
  - Module views (8): `OverviewDashboard.tsx`, `AirIntelligence.tsx` (includes `RoutePlannerCard.tsx` and `AirQualityMap.tsx`), `FamilyPlanner.tsx`, `IndoorAir.tsx`, `DailyRoutine.tsx`, `GreenImpact.tsx`, `AICopilot.tsx`, `CommunityAction.tsx`
  - Overview sub-cards: `DailyBriefingCard.tsx`, `WeatherIntelligenceCard.tsx`
  - Voice UI: `VoiceModal.tsx`, `TalkToPranvyraButton.tsx`, `AudioWaveform.tsx`, `VoiceCoreVisual.tsx`
  - Client services: `api.ts`, `storage.ts`, `speech.ts`, `greeting.ts`
- **Persistence & Auth:** Zero-authentication architecture (`README` / `Footer`). Client preferences, indoor readings, exposure history, and tracked daily actions persist in `localStorage` (`frontend/src/services/storage.ts`, 14 `STORAGE_KEYS` + 1 `SESSION_KEYS`). Backend stores community reports (`COMMUNITY_REPORTS_STORE`), green-impact actions (`_SESSION_ACTIONS`), feedback submissions (`FEEDBACK_SUBMISSIONS_LOG`), and 15-minute weather cache (`WEATHER_CACHE`) strictly **in memory** — no SQLite/PostgreSQL database exists.

### 2.2 Dependency & Unused Code Audit
- **Frontend (`frontend/package.json`):** `react 18.2.0`, `react-dom 18.2.0`, `leaflet 1.9.4`, `recharts 2.12.3`, `lucide-react 0.359.0`, `@elevenlabs/react 1.22.1`. Missing any Google Maps SDK (`@googlemaps/js-api-loader` or `@vis.gl/react-google-maps`).
- **Backend (`backend/requirements.txt`):** `fastapi>=0.110.0`, `uvicorn[standard]>=0.28.0`, `pydantic>=2.6.0`, `httpx>=0.27.0`, `requests>=2.31.0`, `python-dotenv>=1.0.0`, `pytest>=8.0.0`, `pytest-asyncio>=0.23.0`.
  - **Gap 1:** `pytest` / `pytest-asyncio` are declared in `requirements.txt` but missing in the Python 3.11.9 environment (`No module named pytest`).
  - **Gap 2:** `decisions_service.py` attempts `from google import genai`, which is omitted from `requirements.txt` and unavailable at runtime (`GENAI_SDK_AVAILABLE = False`).
- **Unused / Orphaned Code:**
  - `frontend/src/components/common/VoiceAssistantBar.tsx` is not imported anywhere in `App.tsx` or active modules (superseded by `TalkToPranvyraButton.tsx` + `VoiceModal.tsx`).
  - `backend/app/api/daily_routine.py` exposes `/api/daily-routine/planner` (`generate_granular_planner`), which has no consumer in `frontend/src/services/api.ts`.
  - `backend/app/api/indoor_air.py` exposes `POST /api/indoor-air/photo-assessment`, which is not called by `IndoorAir.tsx`.

---

## 3. Complete Feature Matrix (12 Target Modules)

| # | Requested Module | Actual Implementation | Status | Working | Partially Working | Broken / Missing | Dependent APIs | Simulated / Offline Behaviour | Missing Tests |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **Overview** | `OverviewDashboard.tsx`, `DailyBriefingCard.tsx`, `WeatherIntelligenceCard.tsx` | **WORKING** (with offline degradation) | Hero city banner, nullable AQI display (`--` when unavailable), 6 quick-action nav cards, 6-component Daily Briefing with TTS audio, Weather dispersion card | Weather & AQI cards depend on backend connectivity to Open-Meteo | Live values unavailable inside offline environment; DailyBriefing & Weather cards fall back to retry/unavailable notice | `GET /api/air-quality/current`, `GET /api/voice/briefing`, `GET /api/weather/{current,hourly,forecast}` | Non-simulated; renders explicit `unavailable` state when upstream fails | Live-rendered React UI/DOM tests (Playwright/Vitest) |
| 2 | **Air Quality Intelligence** | `AirIntelligence.tsx`, `open_meteo.py`, `cpcb_aqi.py`, `provenance.py` | **WORKING** (Modelled data only) | City search & 10 quick cities, exact CPCB NAQI piecewise calculation (incl. PM requirement), bilingual `category_hi`, provenance/freshness/type display, What-If Simulator | 24h & 5-day charts require live Open-Meteo AQ forecast; station cards show static `Reference Registry` | No live ground-sensor (CPCB/OpenAQ) pollutant feed; charts show unavailable banner when offline | `GET /api/air-quality/{current,forecast,cities}`, `POST /api/air-quality/simulate` | What-If Simulator is explicitly labelled `SIMULATED SCENARIO`; Open-Meteo current AQ is labelled `modelled` | Frontend interactive component tests; live Open-Meteo integration smoke check |
| 3 | **Live Air Quality Map** | Embedded in `AirIntelligence.tsx` via `AirQualityMap.tsx` (Leaflet) | **PARTIALLY WORKING / WRONG MAP PROVIDER** | Leaflet dark map centered on resolved coordinates, AQI circle overlay, XSS-safe `escapeHtml()` popups, coordinate-validated station pins | Embedded only inside `AirIntelligence`; no standalone `Live Air Quality Map` tab | **Google Maps provider (`GoogleMapProvider`, `GoogleAirQualityMap`, `LiveMapView`) completely missing**; CartoDB CDN tiles require online browser; stations carry no per-station live AQI values | Uses `location` & `nearby_stations` from `/api/air-quality/current` + Leaflet/CartoDB tiles | No simulated map pins (synthetic polar offsets removed); stations are static registry coordinates | Leaflet / Google Maps rendering & geolocation consent automated tests |
| 4 | **Family Air Twin** | **MISSING** (Nearest: `FamilyPlanner.tsx` — "Family Air Guardian") | **MISSING / PARTIAL EQUIVALENT** | `FamilyPlanner` generates prioritized, cost-tiered bilingual actions across 8 household demographics + commute/cooking habits with consent-gated `localStorage` | No digital-twin simulation, longitudinal household exposure twin, or per-member personalized AQI twin model exists | `Family Air Twin` tab/model/API absent; `FamilyPlanner` disables plan generation when live `currentAqi === null` (no manual reference AQI override) | `POST /api/family-planner/guardian` (unused legacy `/recommendations` exists) | Rules-based expert matrix using current city AQI | Interactive FamilyPlanner tests; tests when `currentAqi === null` |
| 5 | **Air-to-Action Planner** | Split across `FamilyPlanner.tsx`, `DailyRoutine.tsx`, `RoutePlannerCard.tsx` | **PARTIALLY WORKING** | Cost-tiered (`FREE`, `UNDER_500`, `MODERATE`) household actions & daily qualified sustainability actions work when `aqi != null` | No unified cross-module `Air-to-Action Planner` workflow or action dependency graph | Exposure-aware route planning (`POST /api/routing/compare` in `RoutePlannerCard.tsx`) is **non-functional** (`has_sufficient_coverage: False`, `routes: []`) because road routing & corridor telemetry aren't connected | `POST /api/family-planner/guardian`, `POST /api/routing/compare`, `POST /api/daily-routine/generate` | Routing returns explicit insufficient coverage; Family/Routine use deterministic CPCB rules | Cross-module action state tests; live routing geometry test when added |
| 6 | **Indoor Air Audit** | `IndoorAir.tsx`, `indoor_air.py`, `indoor_evaluator.py` | **WORKING** (with dead photo endpoint) | Room-Check 4-tier evaluation (`GREEN`, `YELLOW`, `RED`, `UNKNOWN`), unmeasured blank defaults (`UNKNOWN`), CSV parser, behavioral audit across 4 budget tiers (`₹0` to `Above ₹1,000`), `localStorage` history | Photo upload pairs preview with honest `"VISUAL OBSERVATION (Manual Checklist Only)"` local timeout | Frontend does not call `POST /api/indoor-air/photo-assessment`; `IndoorSensorReadingRequest` lacks Pydantic numeric min/max bounds (`co2 < 0`, `humidity > 100`) | `POST /api/indoor-air/sensor-reading`, `POST /api/indoor-air/audit`, `POST /api/indoor-air/photo-assessment` (unused by UI) | Behavioral risk score is rule-based estimate (`Estimated assessment... Physical indoor monitor not connected`); photo checklist is manual | Validation tests for negative/out-of-range indoor sensor values; CSV import frontend test |
| 7 | **Daily Routine Planner** | `DailyRoutine.tsx`, `daily_routine.py` | **WORKING** | 4-slot diurnal schedule (`early_morning`, `afternoon`, `evening`, `night`), weather-aware guidance (`temp`, `wind`, `rain`), `AirSafe` `C × t` exposure calculator, `localStorage` action completion tracker | Exposure calculator accepts live PM2.5 when available or transparently labels `~round(aqi * 0.65)` as `Est. PM2.5 (from AQI)` | Routine and exposure cards stay empty/disabled when `currentAqi === null`; `/api/daily-routine/planner` (6-slot granular planner) is unused by frontend | `POST /api/daily-routine/generate`, `POST /api/daily-routine/exposure`, `/api/daily-routine/planner` (unused) | Exposure uses deterministic minute-volume multipliers (`1.0x`–`4.8x`) | Frontend state tests for `aqi === null`; backend test calling `/planner` |
| 8 | **Community Intelligence** | `CommunityAction.tsx`, `community.py` | **PARTIALLY WORKING** | City-scoped citizen hazard report submission (`UNVERIFIED` status), empty-state handling per city, bilingual WhatsApp RWA advisory bulletin generator | Hazard classification (`POST /api/decisions/classify-community-report`) exists on backend but is not wired into `CommunityAction.tsx` | All reports sit in an **in-memory** Python list (`COMMUNITY_REPORTS_STORE`) lost on server restart; no photo size/MIME validation; RWA advisory disabled when `currentAqi === null` | `POST /api/community/report`, `GET /api/community/reports`, `POST /api/community/rwa-advisory` | No fake seed data; all reports strictly `UNVERIFIED`; no municipal dispatch | API persistence & oversized base64 rejection tests |
| 9 | **Green Impact** | `GreenImpact.tsx`, `green_impact.py`, `impact_calculator.py` | **WORKING** (In-memory persistence) | Clean zeroed dashboard (`0` verified/reported until user acts), 5 impact categories (Transport, Energy, Waste, Water, Trees), What-If simulator, lifecycle (`SIMULATED` -> `COMMITTED` -> `COMPLETED` -> `VERIFIED`), CEA/BEE/IPCC/TERI methodology registry | Dashboard aggregates active session records in memory | Session actions and goals (`_SESSION_ACTIONS`, `_SESSION_GOALS`) reset on backend restart; frontend defaults `?? 0` when backend unreachable | `/api/green-impact/calculate`, `/api/sustainability/{dashboard,simulate,commit,complete,methodology}` | What-If simulator is explicitly distinct from verified ledger | End-to-end persistence restart test; negative frequency/distance validation tests |
| 10 | **Evidence Ledger** | Embedded in `GreenImpact.tsx` + `green_impact.py` + `decisions_service.py` | **PARTIALLY WORKING** | Evidence submission scores completeness, checks PII (Aadhaar / phone patterns), promotes verified CO2e savings cleanly | Not a dedicated standalone `Evidence Ledger` tab/view; relies on text `file_name` + self-reported `file_size_kb` | No actual multipart binary upload, file storage, hash integrity check, or real backend audit persistence (`_SESSION_ACTIONS` in-memory only) | `POST /api/sustainability/evidence`, `POST /api/decisions/score-evidence` | Uses deterministic completeness scoring (`deterministic-rules-v1`) when Gemini SDK absent | Binary/MIME upload validation tests; PII edge-case tests in UI |
| 11 | **AI Copilot** | `AICopilot.tsx`, `gemini_service.py`, `ai_copilot.py`, `VoiceModal.tsx` | **WORKING** (with offline deterministic fallback) | Conversational Q&A with tool execution (`get_air_quality`, `get_weather*`, `get_forecast`, `calculate_green_impact`, etc.), structured JSON evidence/recommendations/disclaimers, TTS playback, `x-goog-api-key` header | When `GEMINI_API_KEY` is blank or offline, gracefully falls back to `build_expert_dynamic_response` (`deterministic_cpcb_fallback`) | Live Gemini REST call (`gemini-2.5-flash`) and `google-genai` Decisions SDK (`gemini-decision-1`) unverified online; `AICopilot` ignores `initialPrompt` prop updates after mount; `VoiceModal` ElevenLabs falls back to browser Web Speech API | `POST /api/copilot/chat`, `GET /api/voice/session`, `POST /api/voice/query`, `POST /api/decisions/*` | Offline mode uses CPCB rule-based prose explicitly labelled as deterministic fallback | Live Gemini API roundtrip check; `AICopilot` prop sync & prompt-injection output checks |
| 12 | **Settings** | Split across `ThemeAppearanceModal.tsx`, `GreetingSettingsModal.tsx`, `Header.tsx` | **PARTIALLY WORKING** | Theme mode persistence, high-contrast toggle, custom wallpaper canvas compression (`<=4 MB`), greeting toggle/language/volume/preferred name validation & IST preview, full `localStorage` reset | No dedicated `Settings` tab/page or unified settings drawer | `App.tsx:91-92` maps `light` mode to dark `bg-slate-900 text-slate-100`; `accent` color chosen in `ThemeAppearanceModal` is never applied in `App.tsx`; map/avatar preferences do not exist | `GET /api/voice/greeting` | Client-only greeting fallback (`generateClientGreeting`) matches backend IST boundaries | Visual theme/light-mode contrast tests; accent styling verification |

---

## 4. UI/UX Issues

1. **Missing Standalone Views vs Prompt Spec:** Users looking for standalone `Live Air Quality Map`, `Family Air Twin`, `Air-to-Action Planner`, `Evidence Ledger`, or `Settings` tabs will not find them in `Header.tsx` (`8` tabs only; settings live under two small header icon buttons: Palette & Gear).
2. **Broken Light Theme & Unused Accent Color:** In `frontend/src/App.tsx:87-98`, `themeConfig.mode === 'light'` still returns `'bg-slate-900 text-slate-100'`, and `themeConfig.accent` (`emerald`, `cyan`, `amber`, etc.) configured in `ThemeAppearanceModal.tsx` is never read by `App.tsx` or any theme CSS variables.
3. **Offline/Unavailable State Ergonomics Across Dependent Modules:** Because Phase D rightly removed silent `142` AQI fallbacks, when live AQI is unavailable (`currentData?.aqi === null`), `FamilyPlanner`, `DailyRoutine`, and `CommunityAction` RWA bulletin generation wait disabled unless a user switches to an online backend or manually supplies a reference scenario — there is no clear `"Use Reference / Simulated AQI"` override banner inside those planning tabs.
4. **`AICopilot` Voice-to-Text Transfer Bug (`AICopilot.tsx:47`):** `useState(initialPrompt || '')` initializes once on mount; submitting a voice prompt from `VoiceModal` while `ai-copilot` is already mounted (or before switching back) does not sync subsequent `voiceQuery` updates into `inputPrompt`.
5. **Bundle Size Warning:** `vite build` produces a single `1,003.88 kB` JavaScript bundle (`281.22 kB` gzipped) with no `React.lazy()` code-splitting per tab/Recharts/Leaflet.
6. **Dead Component:** `frontend/src/components/common/VoiceAssistantBar.tsx` remains in the repository unused.

---

## 5. Data Integrity Issues

1. **No Live Ground-Sensor Polling (`openaq.py`):** CPCB/OpenAQ real-time station APIs are not queried. `openaq.py` serves a static 10-city directory honestly marked `REFERENCE_REGISTRY`. Consequently, individual ground monitoring stations show coordinates and source metadata only — **never live station-specific PM2.5/AQI readings**.
2. **Modelled vs Measured Telemetry (`open_meteo.py`):** Ambient AQI data comes from Open-Meteo's CAMS/SILAM atmospheric model (`observation_type: "modelled"` / `"forecast"`), properly distinguished from ground stations, but offline environments return `status: "unavailable"` and `aqi: null`.
3. **Unimplemented Corridor Routing (`routing.py`):** Exposure-aware green routing currently returns `has_sufficient_coverage: False`, `routes: []` because real road-network directions and along-route telemetry do not exist yet.
4. **Missing Input Bounds on Indoor Sensor Payloads (`schemas.py:626-645`):** `IndoorSensorReadingRequest` defines `Optional[float] = None` for `co2_ppm`, `pm25_ugm3`, `pm10_ugm3`, `temperature_c`, `relative_humidity_pct`, and `voc_index` without Pydantic constraints (`ge=0`, `relative_humidity_pct <= 100`), allowing negative or physically impossible numbers into `indoor_evaluator.py`.
5. **Ephemeral Backend State:** Community reports (`COMMUNITY_REPORTS_STORE`), Green Impact tracker actions/goals (`_SESSION_ACTIONS`, `_SESSION_GOALS`), and Feedback submissions (`FEEDBACK_SUBMISSIONS_LOG`) reside solely in Python process memory and vanish on server reload.
6. **Approximate PM2.5 Ratio in Daily Routine (`DailyRoutine.tsx:86`):** When live PM2.5 is absent (`pm25 == null`) while AQI is present, the Personal Exposure Calculator derives `Math.round(aqi * 0.65)` (transparently labelled `Est. PM2.5 (from AQI)`), which is only a heuristic approximation rather than measured PM2.5.

---

## 6. Google Maps Diagnosis (STEP 4 Verification)

Inspection of `D:\PRANVYR\frontend` and `D:\PRANVYR\backend` confirms the following exact state:

| Audit Check Item | Observed Repository State | Diagnosis |
|---|---|---|
| `GoogleMapProvider` | **Not found anywhere in repo** | **MISSING** |
| `GoogleAirQualityMap` | **Not found anywhere in repo** | **MISSING** |
| `LiveMapView` | **Not found anywhere in repo** | **MISSING** |
| Required Dependencies (`@googlemaps/js-api-loader`, `@vis.gl/react-google-maps`, `@types/google.maps`) | None present in `frontend/package.json` (`leaflet ^1.9.4` + `@types/leaflet ^1.9.8` are installed instead) | **MISSING** |
| Google Maps JavaScript API (`maps.googleapis.com/maps/api/js`) | Absent from `frontend/index.html` and all `.ts`/`.tsx` files (`index.html` loads `unpkg.com/leaflet@1.9.4/dist/leaflet.css` and Google Fonts only) | **MISSING** |
| API Key & Restrictions (`VITE_GOOGLE_MAPS_API_KEY`, referrer restrictions) | Absent from `frontend/.env.example`, `backend/.env.example`, `backend/app/config.py`, and frontend source | **MISSING** |
| Billing & Quota Error Handling (`gm_authFailure`, `OVER_QUERY_LIMIT`, `REQUEST_DENIED`) | No Google Maps script loader or error boundary exists | **MISSING** |
| Map ID Configuration (`VITE_GOOGLE_MAPS_MAP_ID` / AdvancedMarkerElement) | Absent | **MISSING** |
| Existing Map Component (`AirQualityMap.tsx`) | Uses **Leaflet** (`L.map`, CartoDB Dark Matter raster tiles, `L.circle` city pulse, `L.marker` only when `typeof st.latitude === 'number' && typeof st.longitude === 'number'`) | **WORKING (Leaflet, non-Google)** |
| Marker Rendering & Info Windows | `AirQualityMap.tsx` renders city circle + station markers with `escapeHtml()` sanitized Leaflet `bindPopup(...)` strings | **WORKING (Leaflet)** |
| User-Selected Location | Driven by `currentCity` dropdown / search (`Header.tsx`, `AirIntelligence.tsx`) synced to Leaflet `setView([latitude, longitude], 12)` | **WORKING** |
| Geolocation Consent | `Header.tsx:58-81` (`handleLocateMe`) explicitly triggers `navigator.geolocation.getCurrentPosition` on user click and alerts on denial | **WORKING** |
| Explicit Avatar Preferences | No map marker/avatar preference setting exists in `storage.ts`, modals, or map UI | **MISSING** |

**Conclusion:** Google Maps cannot be repaired in-place because it has never been added to `D:\PRANVYR`. Any transition from Leaflet to Google Maps requires explicit package installation, key/Map ID env setup (`VITE_GOOGLE_MAPS_API_KEY` restricted by HTTP referrer, never embedding backend keys), billing/quota fallback UI (or Leaflet fallback), and creating `GoogleMapProvider` / `GoogleAirQualityMap` / `LiveMapView`.

---

## 7. AI & Voice Integration Status

| Integration | Files | Implementation Status | Runtime / Verification Findings |
|---|---|---|---|
| **Google Gemini Copilot (`gemini-2.5-flash`)** | `backend/app/services/gemini_service.py`, `backend/app/api/ai_copilot.py` | **IMPLEMENTED (with Deterministic Fallback)** | Uses `requests.post` to `generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent` with `x-goog-api-key` header and `4.0s` timeout. **Live API response unverified** in sandbox due to outbound DNS/network isolation; falls back to `build_expert_dynamic_response` (`provider: "deterministic_cpcb_fallback"`). |
| **Google Gemini Decisions (`gemini-decision-1`)** | `backend/app/services/decisions_service.py`, `backend/app/api/decisions.py` | **PARTIAL / SDK MISSING** | Attempts `from google import genai` and `client.decisions.create(model="gemini-decision-1")`. **`google-genai` is NOT in `backend/requirements.txt` and NOT installed** (`GENAI_SDK_AVAILABLE = False`), so all calls currently run the local `"deterministic-rules-v1"` keyword classifier. |
| **ElevenLabs Speech / ConvAI** | `backend/app/api/voice.py`, `frontend/package.json` (`@elevenlabs/react`), `VoiceModal.tsx` | **IMPLEMENTED (with Web Speech Fallback)** | `GET /api/voice/session` calls `{ELEVENLABS_API_BASE}/v1/convai/conversation/get-signed-url?agent_id=...` with `xi-api-key` if configured; otherwise returns `status: "fallback"`, `provider: "web_speech_api"`. Live ElevenLabs signed URL unverified in offline sandbox. |
| **Client Web Speech Engine & Greetings** | `frontend/src/services/speech.ts`, `greeting.ts`, `backend/app/services/greeting_service.py` | **WORKING** | Browser `SpeechRecognition` + `SpeechSynthesis` supporting `en-IN`, `hi-IN`, and 9 regional Indian language codes, plus exact `Asia/Kolkata` IST minute-boundary greetings (`05:00–12:00`, `12:01–17:00`, `17:01–22:00`, `22:01–04:59`). |

---

## 8. Security Issues

1. **Missing Input Validation Bounds (`backend/app/models/schemas.py:626-645`):** `IndoorSensorReadingRequest` lacks numeric min/max validators (`ge=0`, `le=100` for RH%), allowing negative or absurd values to be persisted/evaluated.
2. **Unbounded File/Base64 Inputs (`community.py`, `green_impact.py`, `schemas.py`):** `CommunityReportRequest.photo_base64` has no maximum byte length or MIME allowlist; `EvidenceSubmissionRequest.file_size_kb` trusts client-reported size without actual upload inspection.
3. **Unenforced Rate Limiting (`backend/app/config.py:32`, `voice.py`, `ai_copilot.py`):** `VOICE_SESSION_RATE_LIMIT_PER_MINUTE = 20` is configured in `Settings` but never enforced in FastAPI middleware or route handlers, leaving LLM/ElevenLabs endpoints unprotected against abuse if deployed publicly.
4. **LLM Prompt Injection & Ground-Truth Drift (`gemini_service.py:519-532`):** User `prompt` is interpolated inside `user_content` without explicit delimiter escaping or post-LLM numerical verification against tool outputs.
5. **Dependency Hygiene Mismatch (`backend/requirements.txt`):** `google-genai` is missing from `requirements.txt`, while `pytest` / `pytest-asyncio` are listed yet missing from the active interpreter.
6. **Verified Security Controls (Passing):**
   - `GEMINI_API_KEY` sent via `x-goog-api-key` header (not URL query string).
   - CORS configured via `settings.ALLOWED_ORIGINS` in `main.py:29` (not wildcard `["*"]`).
   - Leaflet popups HTML-escaped via `escapeHtml()` in `AirQualityMap.tsx:14-21`.
   - Zero API keys/secrets exposed in `frontend/src`, `frontend/dist`, `.env.example`, or GitHub `main`; `backend/.env` is excluded via `.gitignore`.

---

## 9. Baseline Test Execution Results

All baseline commands were executed directly against `D:\PRANVYR` on **2026-11-25** with zero code modifications:

| Check | Exact Command | Result | Details / Warnings |
|---|---|---|---|
| Pytest Availability | `python -m pytest --version` | **FAILED (Not Installed)** | `No module named pytest` in Python 3.11.9 |
| Backend Unit & Data Integrity Suite | `python -m unittest discover -s backend/tests -p "test_*.py" -v` | **67 / 67 PASSED (`1.881s`)** | `test_api.py` (23), `test_cpcb_aqi.py` (9), `test_data_integrity.py` (14), `test_sustainability_and_decisions.py` (15), `test_weather_greetings.py` (6). *Note: Outbound Open-Meteo/Gemini calls failed DNS resolution in sandbox (`NameResolutionError`), verifying offline unavailable/fallback paths; mocked HTTP tests passed.* |
| IST Greeting Schedule Check | `python backend/tests/verify_greetings.py` | **8 / 8 PASSED** | `ALL 8 BOUNDARY TESTS PASSED PERFECTLY!` across `04:59`–`22:01` IST |
| Frontend Smoke & Bundle Hygiene | `node frontend/tests/smoke_test.mjs` | **22 / 22 PASSED** | Static structural, bilingual, secret-leak, and asset checks (`ALL AUTOMATED FRONTEND TESTS PASSED (22/22)`) |
| Standalone TypeScript Check | `.\frontend\node_modules\.bin\tsc.cmd -p frontend\tsconfig.json --noEmit` | **PASSED (Exit 0)** | Zero TypeScript errors |
| Frontend Production Build | `npm --prefix frontend run build` | **PASSED (`28.71s`)** | `2108 modules transformed` -> `dist/index.html` (`1.33 kB`), `dist/assets/index-D36UTlZp.css` (`58.63 kB`), `dist/assets/index-CTo8EWxB.js` (`1,003.88 kB`). *Warning: JS bundle > 500 kB chunk-size threshold.* |

---

## 10. Prioritized Implementation Roadmap

### P0 — Critical Blockers (Architecture, Security & Map Foundation)
1. **Resolve Mapping Strategy (Google Maps vs Leaflet):** Confirm whether to replace/supplement Leaflet with Google Maps (`@vis.gl/react-google-maps` or `@googlemaps/js-api-loader`), add `GoogleMapProvider`, `GoogleAirQualityMap`, `LiveMapView`, HTTP-referrer-restricted `VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAPS_MAP_ID`, billing/quota error boundary, and explicit avatar preferences.
2. **Backend Dependency & Validation Hardening:** Sync `backend/requirements.txt` and virtual environment (`pytest`, `google-genai`), enforce strict Pydantic numeric bounds on `IndoorSensorReadingRequest`, add size/MIME caps for base64 uploads, and enforce `VOICE_SESSION_RATE_LIMIT_PER_MINUTE`.
3. **Live External Integration Verification:** Execute connected-network smoke tests for Open-Meteo AQ/Weather/Geocoding, Gemini `generateContent`, `google-genai` Decisions, and ElevenLabs ConvAI signed URLs; decide whether to integrate a live CPCB/OpenAQ ground-station API token.

### P1 — Missing / Incomplete Target Modules & UX Fixes
4. **Complete 12-Module Navigation & Missing Screens:** Add/elevate dedicated navigation or integrated views for `Live Air Quality Map`, `Family Air Twin` (true longitudinal household risk/exposure twin), `Air-to-Action Planner`, `Evidence Ledger`, and a unified `Settings` page (fixing `light` mode styling in `App.tsx`, wiring `themeConfig.accent`, and adding map avatar preferences).
5. **Fix Copilot & Degraded-State UX:** Sync `initialPrompt` updates in `AICopilot.tsx` via `useEffect`, remove unused `VoiceAssistantBar.tsx`, and provide an explicit user-triggered "Use Manual Reference AQI (Simulated)" mode when live telemetry is offline so Family/Routine/Community tools remain demonstrable with clear `SIMULATED` badges.
6. **Persistent Storage Layer:** Replace volatile in-memory Python lists (`COMMUNITY_REPORTS_STORE`, `_SESSION_ACTIONS`, `FEEDBACK_SUBMISSIONS_LOG`) with durable SQLite/file persistence.

### P2 — Performance, Routing & Test Maturity
7. **Bundle Splitting & Code Quality:** Add `React.lazy` route/tab splitting in `App.tsx` to shrink the `1,003.88 kB` bundle below 500 kB.
8. **Live Corridor Routing (Optional / Data-Gated):** Connect Google Maps Routes API / OpenRouteService + interpolated telemetry before re-enabling `POST /api/routing/compare` (`has_sufficient_coverage: True`).
9. **Automated Integration & UI Testing:** Add FastAPI `TestClient`/`httpx` HTTP contract tests (verifying CORS preflight, status codes, and validation errors over ASGI) and React component tests (Vitest / Playwright) for UI state transitions.
