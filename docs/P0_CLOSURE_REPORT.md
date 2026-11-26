# PRANVYRA — P0 Closure Report

**Closure Review Date:** November 25, 2026  
**Workspace:** `D:\PRANVYR`  
**Overall P0 Closure Status:** **BLOCKED** *(Cannot mark P0 complete while Google Maps live browser rendering remains **BLOCKED** on unconfigured `VITE_GOOGLE_MAPS_API_KEY` credentials.)*  
**P1 Development Status:** **Not Started** (Held strictly pending P0 closure.)

---

## 1. P0 Requirement Status Matrix

| ID | P0 Requirement | Status | Summary Verdict |
| --- | --- | --- | --- |
| **P0-A** | Data Integrity, CPCB NAQI Math & Provenance | **PASS** | Validated NAQI math, honest `MODELLED`/`UNKNOWN`/`UNVERIFIED` labeling, dynamic evidence verifier attribution, zero synthetic city substitution. |
| **P0-B1** | Google Maps Implementation, States, Map ID & Setup Guide | **PASS** | Leaflet removed; loading/missing-key/auth/load-error states, Map ID (`AdvancedMarkerElement` + `Marker` fallback), consent/avatars, `frontend/.env.example`, and `GOOGLE_MAPS_SETUP.md` verified. |
| **P0-B2** | Live Google Maps Browser Tiles & Marker Rendering | **BLOCKED** | Client key configured locally in gitignored `frontend/.env`; live Edge test (`task-1425`) hit Google Maps `ApiTargetBlockedMapError` via `gm_authFailure` (key API target / Maps JavaScript API restriction blocked in Google Cloud Console). PRANVYRA `auth_error` diagnostic UI handled it cleanly. |
| **P0-C1** | Gemini SDK (`google-genai`) & Backend-Only Credentials | **PASS** | `google-genai>=1.0.0` in `backend/requirements.txt`; server `.env` loaded safely; `GEMINI_API_KEY` never exposed in frontend `.env*` or Vite JS bundle; headers-only REST auth. |
| **P0-C2** | Deterministic Fallback & Unavailability Handling | **PASS** | Offline/timeout/invalid-key fallbacks cleanly transition Copilot, Decisions, Air Quality, and Weather to explicit deterministic or `"Data Unavailable"` states without fabricated readings. |
| **P0-D1** | Indoor Sensor Input Bounds & Finite Validation | **PASS** | `IndoorSensorReadingRequest` enforces physical min/max bounds and rejects `NaN`/`inf`; tested via boundary unit suite. |
| **P0-D2** | Evidence & Image Upload Size, MIME & Filename Limits | **PASS** | `CommunityReportRequest` & `EvidenceSubmissionRequest` enforce 2 MB base64 caps, strict MIME allowlists, and `os.path.basename` path-traversal sanitization. |
| **P0-D3** | Voice Session & Voice Query Rate Limiting | **PASS** | `SlidingWindowRateLimiter` enforces `VOICE_SESSION_RATE_LIMIT_PER_MINUTE` on `/api/voice/session` and `/api/voice/query` with HTTP `429` + `Retry-After`. |
| **P0-E** | Durable SQLite Persistence (Community, Actions, Feedback) | **PASS** | Stdlib `sqlite3` persistence (`database.py`) verified across simulated restarts for community reports, sustainability actions/goals, and feedback queue. |
| **P0-F** | Full Test Suite, UI Audit & Daily Routine Retest | **PASS** | `74/74` backend `unittest`, `8/8` IST greetings, `23/23` smoke tests, `0` TS errors, Vite build passed (`14.26s`), Edge audit passed (`21` views, `4` modals), and Daily Routine button/loading/result/error verified. |

> **Verification Note on Test Runner Environment (`pytest`):** `backend/requirements.txt` (L8–9) lists `pytest>=8.0.0` and `pytest-asyncio>=0.23.0`, which are not installed in the host Python 3.11.9 interpreter (`python -m pytest` unavailable). All 74 backend tests execute cleanly using Python stdlib `unittest`.

---

## 2. Detailed Code & Test Evidence by Requirement

### 2.1 Task 1 / P0-B — Google Maps Platform Integration (`PASS` Code/Docs, `BLOCKED` Live Render)

- **Implementation Inspected:**
  - [GoogleMapProvider.tsx](file:///D:/PRANVYR/frontend/src/components/map/GoogleMapProvider.tsx#L35-L145): Reads `VITE_GOOGLE_MAPS_API_KEY` and optional `VITE_GOOGLE_MAPS_MAP_ID` from `import.meta.env`. Loads `https://maps.googleapis.com/maps/api/js?key=...&v=weekly&libraries=marker&callback=__pranvyraInitGoogleMaps`. Handles `missing_key`, `loading`, `ready`, `auth_error` (`window.gm_authFailure`), `load_error` (`script.onerror`, missing `google.maps.Map`, and 10s timeout).
  - [GoogleAirQualityMap.tsx](file:///D:/PRANVYR/frontend/src/components/map/GoogleAirQualityMap.tsx#L27-L270): Validates finite coordinates (`[-90, 90]`, `[-180, 180]`), renders `AdvancedMarkerElement` (`LIVE` / `REF` pills) when `mapId` is configured and falls back cleanly to `google.maps.Marker` when omitted, and builds XSS-safe DOM `InfoWindow` popups via `document.createTextNode`.
  - [LiveMapView.tsx](file:///D:/PRANVYR/frontend/src/components/map/LiveMapView.tsx#L65-L250): Requires explicit click consent for geolocation (`Share My Location (Consent)`), stores explicit `neutral` / `male` / `female` avatar preferences in `localStorage`, and renders the honest `"Google Maps API Key Not Configured"` diagnostic panel when unconfigured.
  - [air_quality.py](file:///D:/PRANVYR/backend/app/api/air_quality.py#L35-L48): Non-secret `GET /api/air-quality/map-config` diagnostic endpoint (`200 OK` observed in `edge_report.json`).
- **Configuration & Setup Documentation Prepared:**
  - [frontend/.env.example](file:///D:/PRANVYR/frontend/.env.example#L1-L32): Documents `VITE_API_BASE_URL`, `VITE_GOOGLE_MAPS_API_KEY` (HTTP-referrer & Maps JavaScript API restrictions + Cloud Billing), `VITE_GOOGLE_MAPS_MAP_ID`, and backend-only secret rules with **zero real credentials**.
  - [GOOGLE_MAPS_SETUP.md](file:///D:/PRANVYR/docs/GOOGLE_MAPS_SETUP.md) & cross-link in [DEPLOYMENT_GUIDE.md](file:///D:/PRANVYR/docs/DEPLOYMENT_GUIDE.md#L39-L53): Step-by-step Google Cloud Console setup, Cloud Billing, key restriction policy, Map ID setup, and troubleshooting table.
- **Test Evidence:**
  - `node frontend/tests/smoke_test.mjs` (`Test 23`): **PASS** (verified map components, all lifecycle states, Map ID `AdvancedMarkerElement` + `Marker` fallback, explicit consent, and avatar persistence).
  - `python -m unittest discover -s backend/tests -p "test_*.py" -v` (`test_google_maps_config_endpoint_non_secret` in [test_p0_requirements.py](file:///D:/PRANVYR/backend/tests/test_p0_requirements.py#L325-L331)): **PASS**.
  - Microsoft Edge live test (`task-1425`, [desktop_light_google_maps.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_google_maps.png)): `maps.googleapis.com` script loaded (`mapsLoadedGlobal: true`), briefly mounted `.gm-style`, and then fired `window.gm_authFailure` with Google Maps console error `ApiTargetBlockedMapError`. `GoogleMapProvider` automatically caught `gm_authFailure` and rendered the honest `auth_error` banner (`"Google Maps rejected the API key or billing/quota check (gm_authFailure)..."`) and `"Station pins (4)"` disclosure with zero uncaught page exceptions.
  - **Block Reason:** `ApiTargetBlockedMapError` indicates that in Google Cloud Console -> *Credentials -> API Key -> API restrictions* (or *APIs & Services -> Library*), **Maps JavaScript API** is blocked/not included in this key's allowed API targets (or not enabled on the project). Live tile rendering therefore remains **BLOCKED**.

---

### 2.2 Task 2 / P0-F — Daily Routine Exposure Calculator Retest (`PASS`)

- **Code Inspected & Updated:** [DailyRoutine.tsx](file:///D:/PRANVYR/frontend/src/components/modules/DailyRoutine.tsx#L60-L115), [DailyRoutine.tsx](file:///D:/PRANVYR/frontend/src/components/modules/DailyRoutine.tsx#L254-L295):
  - Fixed initial `calcTimeOfDay` state from `'07:00 AM'` to `'06:30 AM'` to match `#routine-time` `<option>` choices.
  - Added `calcError` UI error state (`role="alert"`, `data-testid="exposure-calc-error"`), `"Calculating..."` button loading indicator, and `data-testid="calculate-exposure-btn"` / `data-testid="exposure-calc-result"`.
- **Root Cause of Prior False Negative:** The prior script paused `0.8s` and asserted `document.body.innerText.includes('Respiration-Adjusted Indicator')`, whereas CSS `uppercase` transforms Chromium `innerText` to `"RESPIRATION-ADJUSTED INDICATOR"`.
- **Test Evidence (`edge_report.json` `task-1367` & CDP Fetch probe `task-1385`):**
  - *Button Visibility:* `{"found": true, "visible": true, "disabled": false, "label": "Calculate Indicator"}`
  - *Loading State:* `daily_routine_loading_label_seen: "Calculating..."`
  - *API Request & Display:* `POST /api/daily-routine/exposure` returned HTTP `200`; deterministic DOM poll resolved `exposure-calc-result` in `219 ms` (`Raw Concentration × Time 68.7 μg·h/m³`, `Respiration-Adjusted Indicator 151.14 μg·h/m³`, `Optimal Cleaner Window 12:30 PM - 3:30 PM`).
  - *Error Handling & Recovery (`task-1385`):* Intercepting `*daily-routine/exposure*` with `Fetch.failRequest` displayed `exposure-calc-error` (`"Failed to fetch"`); disabling interception allowed retry recovery (`Raw Concentration × Time 38.4 μg·h/m³`, `Respiration-Adjusted Indicator 84.48 μg·h/m³`).

---

### 2.3 Task 3 / P0-C — Gemini Dependency, Backend-Only Credentials & Deterministic Fallback (`PASS`)

- **Code Evidence:**
  - *Dependency & Env Loading:* `google-genai>=1.0.0` declared in [requirements.txt](file:///D:/PRANVYR/backend/requirements.txt#L7). [config.py](file:///D:/PRANVYR/backend/app/config.py#L6-L39) resolves `Path(__file__).resolve().parent.parent / ".env"` so backend `GEMINI_API_KEY`, `GEMINI_MODEL`, and `ELEVENLABS_API_KEY` load regardless of launch working directory.
  - *Backend-Only Credentials:* Frontend `.env.example` documents strictly `VITE_API_BASE_URL`, `VITE_GOOGLE_MAPS_API_KEY`, and `VITE_GOOGLE_MAPS_MAP_ID` with explicit prohibition on private AI keys. Backend [gemini_service.py](file:///D:/PRANVYR/backend/app/services/gemini_service.py#L540-L580) transmits `x-goog-api-key` in HTTP headers (never query params) with fallback across `[configured_model, "gemini-3-flash-preview", "gemini-flash-latest", "gemini-3.1-flash-lite"]`.
  - *Deterministic Fallbacks:* [gemini_service.py](file:///D:/PRANVYR/backend/app/services/gemini_service.py#L580) calls `build_expert_dynamic_response` on missing key/timeout/error (`provider: "deterministic_cpcb_fallback"`, `is_ai_generated: False`); [decisions_service.py](file:///D:/PRANVYR/backend/app/services/decisions_service.py#L460-L570) executes `google.genai.Client.models.generate_content` and falls back deterministically (`model: "deterministic-rules-v1"`, `is_ai_generated: False`) while enforcing authoritative zero-PII checks on `evidence_completeness`; [open_meteo.py](file:///D:/PRANVYR/backend/app/services/open_meteo.py#L56-L108) raises `LocationResolutionError` without silently substituting Bhubaneswar or injecting synthetic AQI baselines.
- **Test Evidence:**
  - `node frontend/tests/smoke_test.mjs` (`Test 14`): **PASS** — scanned built `frontend/dist/assets/*.js` confirming zero occurrences of `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, or key prefixes.
  - [test_data_integrity.py](file:///D:/PRANVYR/backend/tests/test_data_integrity.py#L62-L171) & [L326](file:///D:/PRANVYR/backend/tests/test_data_integrity.py#L326): Verified `test_gemini_api_key_in_header_not_url`, `test_invalid_location_raises_never_substitutes_bhubaneswar`, `test_api_timeout_returns_unavailable_without_fake_data`, `test_provider_outage_http_503_and_connection_error`.
  - [test_p0_requirements.py](file:///D:/PRANVYR/backend/tests/test_p0_requirements.py#L248-L320): Verified `test_gemini_copilot_success_timeout_invalid_key_fallback` and `test_decisions_sdk_success_and_fallback_attribution`.
  - Edge live check (`edge_report.json` L638–639, L735–738): `POST /api/copilot/chat` returned `200 OK` with `is_ai_generated: true` and UI badge `"AI Generated (Gemini)"`.

---

### 2.4 Task 3 / P0-D — Security Input Bounds, Upload Caps & Voice Rate Limiting (`PASS`)

- **Indoor Sensor Input Validation:**
  - *Code:* `IndoorSensorReadingRequest` in [schemas.py](file:///D:/PRANVYR/backend/app/models/schemas.py#L648-L680) enforces `co2_ppm` (`0..50000`), `pm25_ugm3` (`0..5000`), `pm10_ugm3` (`0..10000`), `temperature_c` (`-30..70`), `relative_humidity_pct` (`0..100`), `voc_index` (`0..5000`), plus `ensure_finite_sensor_reading` validator rejecting `NaN` and `inf`.
  - *Test:* `test_indoor_sensor_bounds_and_finite_validation` ([test_p0_requirements.py](file:///D:/PRANVYR/backend/tests/test_p0_requirements.py#L69-L102)) — **PASS**.
- **Evidence & Photo Upload Size / MIME / Path-Traversal Limits:**
  - *Code:* `CommunityReportRequest` ([schemas.py](file:///D:/PRANVYR/backend/app/models/schemas.py#L305-L323)) enforces `description` length (`3..2000`), `photo_base64` (`<= 2_800_000` chars), and PNG/JPEG/WebP data URI regex `_IMAGE_DATA_URI_RE`. `EvidenceSubmissionRequest` ([schemas.py](file:///D:/PRANVYR/backend/app/models/schemas.py#L924-L955)) enforces `file_size_kb` (`1..10240`), `file_base64` (`<= 2_800_000` chars), PNG/JPEG/WebP/PDF data URI regex `_EVIDENCE_DATA_URI_RE`, and `os.path.basename` path-traversal sanitization in `sanitize_file_name`.
  - *Test:* `test_community_photo_and_evidence_upload_limits` ([test_p0_requirements.py](file:///D:/PRANVYR/backend/tests/test_p0_requirements.py#L103-L153)) — **PASS**.
- **Voice Session & Query Rate Limiting:**
  - *Code:* `SlidingWindowRateLimiter` ([rate_limiter.py](file:///D:/PRANVYR/backend/app/services/rate_limiter.py#L11-L46)) shared instance `voice_rate_limiter` called by `_enforce_voice_rate_limit` ([voice.py](file:///D:/PRANVYR/backend/app/api/voice.py#L34-L57), [L105](file:///D:/PRANVYR/backend/app/api/voice.py#L105)) enforces `settings.VOICE_SESSION_RATE_LIMIT_PER_MINUTE` (`20/min`) per client host on both `/api/voice/session` and `/api/voice/query`, raising HTTP `429` with `Retry-After` header.
  - *Test:* `test_voice_rate_limit_enforced` ([test_p0_requirements.py](file:///D:/PRANVYR/backend/tests/test_p0_requirements.py#L154-L176)) — **PASS**.

---

### 2.5 Task 3 / P0-E — Durable SQLite Persistence (`PASS`)

- **Code Evidence:**
  - [database.py](file:///D:/PRANVYR/backend/app/services/database.py#L1-L120+): Implements thread-locked stdlib `sqlite3` persistence (`PRANVYRA_DB_PATH`, defaulting to `backend/data/pranvyra.db`) with tables `community_reports`, `sustainability_actions`, `sustainability_goals` (seeded with `0.0` initial progress), and `feedback_submissions`.
  - Wired into [community.py](file:///D:/PRANVYR/backend/app/api/community.py#L38-L58) (`insert_community_report`, `list_community_reports_by_city`), [green_impact.py](file:///D:/PRANVYR/backend/app/api/green_impact.py#L154-L256) (`insert_sustainability_action`, `get_sustainability_action`, `update_sustainability_action`, `list_sustainability_actions`, `list_sustainability_goals`), and [feedback.py](file:///D:/PRANVYR/backend/app/api/feedback.py#L57-L60) (`insert_feedback_submission`, `delivery_status: "PERSISTED_IN_SQLITE_QUEUE"`).
  - [.gitignore](file:///D:/PRANVYR/.gitignore#L16-L31): Excludes `.env*` (except `!.env.example`), `backend/data/`, `*.db`, `*.sqlite`, and `*.sqlite3`.
- **Test Evidence:**
  - `test_durable_persistence_across_simulated_restarts` ([test_p0_requirements.py](file:///D:/PRANVYR/backend/tests/test_p0_requirements.py#L180-L244)): Verified community reports, committed->completed->verified sustainability actions/dashboard aggregates, and queued feedback survive clearing in-memory caches (`COMMUNITY_REPORTS_STORE.clear()`, `_SESSION_ACTIONS.clear()`, `FEEDBACK_SUBMISSIONS_LOG.clear()`) — **PASS**.

---

## 3. Conditions Required to Close P0 (`BLOCKED` -> `PASS`)

To transition **P0-B2 (Live Google Maps Browser Rendering)** from **BLOCKED** (`ApiTargetBlockedMapError`) to **PASS** and officially close P0 before starting P1:

1. In Google Cloud Console -> **APIs & Services -> Library**, confirm **Maps JavaScript API** and Cloud Billing are enabled on the project.
2. Under **APIs & Services -> Credentials -> [Your Maps API Key] -> API restrictions**, select **Maps JavaScript API** in the allowed APIs list (currently returning `ApiTargetBlockedMapError`), and confirm **Websites (HTTP referrers)** permits `http://localhost:5173/*` (plus `http://127.0.0.1:5173/*` and any production origin).
3. Wait 1–5 minutes for key restriction changes to propagate, then re-open **Air Intelligence** (`http://localhost:5173`) and verify live map tiles, city AQI zone circle, station pins (`InfoWindow` popups), and explicit geolocation consent marker render without `gm_authFailure` or `ApiTargetBlockedMapError`.
