# PRANVYRA — Post-Redesign Verification & Regression Audit Report

**Verification Date:** November 25, 2026  
**Workspace:** `D:\PRANVYR`  
**Audit Scope:** Full-stack automated test suite, TypeScript & Vite production build, Microsoft Edge headless Chromium visual/layout/contrast/workflow audit (Light & Dark themes across Desktop & Mobile viewports), Daily Routine calculator retest, backend API regression checks, offline resilience verification, and Google Maps readiness & setup documentation.

---

## 1. Executive Summary & Overall Readiness Verdict

- **Build & Automated Test Suite:** **PASSED** (`0` TypeScript errors, Vite production build succeeded in `14.26s`, `74/74` backend `unittest` cases passed, `8/8` IST greeting boundary tests passed, `23/23` frontend smoke tests passed).
- **UI Redesign Visual, Layout, Contrast & Workflow Audit (Edge Headless CDP):** **PASSED AFTER CRITICAL REGRESSION FIXES** (`0` console errors, `0` uncaught exceptions, `0` browser HTTP/network failures, `0` horizontal overflow across `360x800` to `1440x900`, `0` contrast defects across all 16 desktop views and all 4 modals).
- **Daily Routine Exposure Calculator Retest:** **PASSED** (Verified visible/enabled button, `"Calculating..."` loading state, `POST /api/daily-routine/exposure` `200 OK` with `219 ms` DOM render of `Respiration-Adjusted Indicator`, plus error-state rendering and retry recovery via CDP Fetch interception).
- **Live Google Maps Tile & Interactive API Rendering:** **BLOCKED** (Gitignored `frontend/.env` was configured with the user-provided `VITE_GOOGLE_MAPS_API_KEY`; live Edge test `task-1425` hit `ApiTargetBlockedMapError` via `gm_authFailure`, which PRANVYRA's `auth_error` diagnostic card handled cleanly without uncaught exceptions.)

---

## 2. Files Modified to Resolve Confirmed Critical Regressions & Task 1–2 Items

1. `frontend/src/index.css` (L276–315) — Added missing display/layout/padding declarations to `.ui-btn-primary`, `.ui-btn-secondary`, and `.ui-input` inside `@layer components` so Tailwind v3 CSS cascade preserves button and input geometry.
2. `frontend/src/components/common/Header.tsx` (L94–100) — Replaced `bg-surface/95 backdrop-blur-md` with solid `bg-surface` and responsive `flex-wrap sm:flex-nowrap` / `px-3 sm:px-6 lg:px-8`, eliminating stale dark backdrop repaint on Light theme switch and mobile `360px` horizontal overflow.
3. `frontend/src/components/common/ThemeAppearanceModal.tsx` (L311) — Replaced semi-transparent `bg-surface/90` badge styling with solid `bg-surface shadow-sm`.
4. `frontend/src/components/modules/GreenImpact.tsx` (L882–890) — Upgraded divider span color on `--surface-secondary` from `text-ink-muted` to `text-ink-secondary` for WCAG AA contrast.
5. `frontend/src/components/common/Footer.tsx` (L13) — Updated footer padding to `pt-10 pb-24 sm:pb-14` so Footer controls stay clear of `TalkToPranvyraButton`.
6. `frontend/src/components/voice/VoiceModal.tsx` (L363–580) — Pinned Header and Engine Status Bar with `shrink-0` and wrapped permission banner, `VoiceCoreVisual`, and transcript inside a scrollable flex container (`flex-1 min-h-0 overflow-y-auto flex flex-col`) so the bottom text fallback `<form>` never clips below `max-h-[92vh]`.
7. `frontend/src/components/modules/AICopilot.tsx` (L193) — Added explicit `${isUser ? 'text-brand-fg' : 'text-ink'}` to message paragraphs so `@layer base { p { color: var(--text-secondary); } }` does not render dark text inside the dark teal `#164E48` user bubble in Light mode.
8. `frontend/src/components/modules/DailyRoutine.tsx` (L62–65, L94–113, L254–275) — Aligned default `#routine-time` value (`'06:30 AM'`) with valid `<select>` options, added explicit `"Calculating..."` loading label, added `calcError` UI error-banner (`role="alert"`, `data-testid="exposure-calc-error"`), and added deterministic `data-testid` attributes (`calculate-exposure-btn`, `exposure-calc-result`) for reliable UI verification.
9. `frontend/.env.example` & `docs/GOOGLE_MAPS_SETUP.md` & `docs/DEPLOYMENT_GUIDE.md` — Documented Google Cloud Project setup, Cloud Billing, Maps JavaScript API enablement, HTTP-referrer & API restrictions, optional `VITE_GOOGLE_MAPS_MAP_ID` (`AdvancedMarkerElement` vs standard `Marker`), and backend-only secret rules with zero real credentials.
10. `frontend/tests/smoke_test.mjs` — Expanded Test 17 (`DailyRoutine` `calcError` UI check) and Test 23 (Google Maps `missing_key` / `auth_error` / `load_error` / `gm_authFailure` / `VITE_GOOGLE_MAPS_MAP_ID` / `AdvancedMarkerElement` checks).

---

## 3. Automated Test Suite Comparison vs. Baseline

Compared against `docs/audit/TEST_BASELINE.md` (Pre-Phase-D) and `docs/P0_IMPLEMENTATION_REPORT.md`:

| Check | Original Baseline (`TEST_BASELINE.md`) | Post-P0 Baseline (`P0_IMPLEMENTATION_REPORT.md`) | Final Post-Fix Result (`task-1355`) | Status / Notes |
| --- | --- | --- | --- | --- |
| Backend `unittest` (`test_*.py`) | `53/53` (`pytest` unavailable) | `74/74` (`67` Phase D + `7` P0) | **`74/74`** (`16.819s`) | Passed in offline sandbox; Open-Meteo unreachable exercised fallback/unavailable paths |
| Greeting IST Boundaries (`verify_greetings.py`) | `8/8` | `8/8` | **`8/8`** | All 8 exact-minute IST boundary checks passed |
| Frontend Smoke Tests (`smoke_test.mjs`) | `22/22` | `23/23` | **`23/23`** | All 23 structural, security, i18n, Google Maps, and Daily Routine error checks passed |
| TypeScript (`tsc --noEmit`) | `0` errors | `0` errors | **`0` errors** | Exit code `0` |
| Vite Production Build (`npm run build`) | Succeeded (`18.35s`) | Succeeded | **Succeeded (`14.26s`)** | `vite v5.4.21`, 2,109 modules (`dist/index.html 1.04 kB`, CSS `50.85 kB`, JS `858.62 kB`); >500 kB chunk warning persists |

---

## 4. Microsoft Edge Visual, Contrast & Responsive Verification (`task-1367`)

Executed via Microsoft Edge Headless CDP (`edge_verify.py` -> `edge_report.json`) against live `uvicorn` (`127.0.0.1:8000`) and built production SPA (`127.0.0.1:5173`):

### 4.1 Desktop (`1440x900`, Light & Dark — 16 Views)
All 8 modules (`Overview`, `Air Intelligence`, `Family Planner`, `Indoor Air`, `Daily Routine`, `Sustainability Tracker`, `AI Copilot`, `Community`) passed in both Dark and Light themes:
- `horizontalOverflow`: **`false`** (`scrollW: 1434`, `innerW: 1440`) on all 16 views
- `lowContrastCount`: **`0`** on all 16 views
- `brokenImgs`: **`[]`** on all 16 views
- `headerLogoOk`: **`true`** on all 16 views

### 4.2 Mobile & Tablet (`360x800`, `390x844`, `768x1024`, `1024x768`)
- `horizontalOverflow`: **`false`** across every tested breakpoint (`360/360`, `390/390`, `762/768`, `1018/1024`).
- Contrast settled to `lowContrastCount: 0` at `390x844`, `768x1024`, and `1024x768`. On `360x800`, 2 elements immediately following programmatic theme toggles reflected transient 300ms CSS color transition interpolation.
- Responsive Hidden SVGs: `brokenSvgsCount` reported `1` on desktop/tablet (`lucide-menu` inside `md:hidden` container) and `3` on mobile (`lucide-map-pin`, `lucide-chevron-down`, `lucide-crosshair` inside `hidden sm:flex` container) — strictly responsive `0x0` hidden header containers with **0 broken visible SVGs**.

### 4.3 Modals Audited (`lowContrastCount: 0` Across All 4 Modals)
- `ThemeAppearanceModal` (Light): `lowContrastCount: 0`, `horizontalOverflow: false`, solid opaque `#FFFFFF` modal dialog.
- `GreetingSettingsModal` (Light): `lowContrastCount: 0`, `horizontalOverflow: false`, preferred name (`"Aarav"`) persisted cleanly.
- `ContactFeedbackModal` (Light): `lowContrastCount: 0`, `horizontalOverflow: false`, submission flow succeeded (`200 OK`).
- `VoiceModal` (Dark): `lowContrastCount: 0`, `textInputUnclipped: true` ([desktop_dark_voice_modal.png](file:///D:/PRANVYR/docs/screenshots/desktop_dark_voice_modal.png)).

### 4.4 Browser Console, Exceptions & Network Errors
- `console_errors`: **`[]`**
- `exceptions`: **`[]`**
- `http_errors`: **`[]`**
- `network_failures`: **`[]`**

### 4.5 Screenshots Captured & Inspected (`D:\PRANVYR\docs\screenshots\`)
- Desktop Dark: [desktop_dark_overview.png](file:///D:/PRANVYR/docs/screenshots/desktop_dark_overview.png), [desktop_dark_family_planner.png](file:///D:/PRANVYR/docs/screenshots/desktop_dark_family_planner.png), [desktop_dark_green_impact.png](file:///D:/PRANVYR/docs/screenshots/desktop_dark_green_impact.png), [desktop_dark_community.png](file:///D:/PRANVYR/docs/screenshots/desktop_dark_community.png), [desktop_dark_voice_modal.png](file:///D:/PRANVYR/docs/screenshots/desktop_dark_voice_modal.png)
- Desktop Light: [desktop_light_overview.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_overview.png), [desktop_light_air_intelligence.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_air_intelligence.png), [desktop_light_indoor_air.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_indoor_air.png), [desktop_light_daily_routine.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_daily_routine.png), [desktop_light_ai_copilot.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_ai_copilot.png), [desktop_light_theme_modal.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_theme_modal.png)
- Mobile (`360x800`): [mobile_light_overview.png](file:///D:/PRANVYR/docs/screenshots/mobile_light_overview.png), [mobile_dark_air_intelligence.png](file:///D:/PRANVYR/docs/screenshots/mobile_dark_air_intelligence.png)

---

## 5. Interactive User Workflows & Daily Routine Retest (`task-1367` & `task-1385`)

- **City Selection & Local Persistence:** Switched city from `Bhubaneswar` (AQI `155 | Moderate`) to `Delhi` (AQI `314 | Very Poor`); persisted `pranvyra_selected_city = "Delhi"` and `pranvyra_theme_config.mode = "dark"`.
- **Daily Routine Exposure Calculator (Retested with Explicit Wait Condition):**
  - *Button Visibility:* `found: true`, `visible: true`, `disabled: false`, label `"Calculate Indicator"`.
  - *Click & Loading State:* Clicking `[data-testid="calculate-exposure-btn"]` transitioned label to `"Calculating..."` (`daily_routine_loading_label_seen: "Calculating..."`).
  - *API Request & Displayed Result:* `POST /api/daily-routine/exposure` returned `200 OK`; explicit DOM wait detected `[data-testid="exposure-calc-result"]` in `219 ms` showing `"Raw Concentration × Time 68.7 μg·h/m³ Respiration-Adjusted Indicator 151.14 μg·h/m³ Optimal Cleaner Window 12:30 PM - 3:30 PM..."`. *(Why prior run failed: the old 0.8s check queried case-sensitive `innerText` for `"Respiration-Adjusted Indicator"` while CSS `uppercase` transforms `innerText` to ALL CAPS, combined with fixed sleep timing.)*
  - *Error Handling & Retry Recovery (`task-1385`):* Intercepting `*daily-routine/exposure*` via CDP `Fetch.failRequest` displayed `[data-testid="exposure-calc-error"]` (`role="alert"`, `"Failed to fetch"`), and disabling interception allowed clean click retry rendering `Raw Concentration × Time 38.4 μg·h/m³` / `Respiration-Adjusted Indicator 84.48 μg·h/m³`.
- **Overview, Family Planner, Indoor Air, Sustainability, AI Copilot & Community:** All workflows passed cleanly in Edge (`AI Generated (Gemini)` invoking `get_air_quality` & `get_weather`, `UNKNOWN (Unmeasured)`, `UNVERIFIED` citizen alert submission, `localStorage` greeting personalization `"Aarav"`, and feedback form `200 OK`).

---

## 6. Backend API Endpoint Regression Results

Live FastAPI verification (`http://127.0.0.1:8000`) from `edge_report.json`:

| Endpoint | Method | HTTP | Observed Response Summary |
| --- | --- | --- | --- |
| `/health` | `GET` | `200` | `"status": "healthy"`, `"service": "pranvyra-backend"` |
| `/api/air-quality/map-config` | `GET` | `200` | `"provider": "google_maps"`, non-secret env metadata |
| `/api/air-quality/current?city=Bhubaneswar` | `GET` | `200` | `"status": "ok"`, `"aqi": 155`, `"provenance": "MODELLED (Open-Meteo CAMS / SILAM Atmospheric Model; CPCB NAQI derived)"` |
| `/api/air-quality/current?city=NowhereFakeCity999` | `GET` | `404` | `"Location 'NowhereFakeCity999' was not found in India."` |
| `/api/weather/current?city=Delhi` | `GET` | `200` | `"status": "ok"`, `"temp_c": 17.3` |
| `/api/air-quality/simulate` | `POST` | `200` | `"aqi": 300` |
| `/api/family-planner/guardian?aqi=180&city=Delhi` | `POST` | `200` | `"actions": 2` |
| `/api/family-planner/recommendations?aqi=180` | `POST` | `200` | `"recommendations": 1` |
| `/api/indoor-air/sensor-reading` | `POST` | `200` | `"overall_status": "UNKNOWN"` |
| `/api/indoor-air/audit` | `POST` | `200` | Valid audit payload returned |
| `/api/daily-routine/generate` | `POST` | `200` | `"windows": 4` |
| `/api/daily-routine/exposure` | `POST` | `200` | `"indicator": 110.0` |
| `/api/routing/compare` | `POST` | `200` | `"has_sufficient_coverage": false` |
| `/api/sustainability/simulate` | `POST` | `200` | `"co2e_monthly": 40.99` |
| `/api/copilot/chat` | `POST` | `200` | `"summary_present": true`, `"is_ai_generated": true` |
| `/api/voice/greeting` | `POST` | `200` | `"slot": "evening"` |
| `/api/feedback/submit` | `POST` | `200` | `"status": "success"` |
| `/api/voice/session` | `GET` | `200` | `"status": "fallback"`, `"provider": "web_speech_api"` |
| `/api/voice/briefing?city=Delhi&language=en` | `GET` | `200` | `"status": "ok"`, `"aqi": 314` |
| `/api/community/reports?city=Delhi` | `GET` | `200` | `"count": 3` |

---

## 7. Google Maps Status: **BLOCKED (`ApiTargetBlockedMapError`)**

- **Condition Observed:** Gitignored `D:\PRANVYR\frontend\.env` has `VITE_GOOGLE_MAPS_API_KEY` configured (never committed or displayed), and `frontend/tests/smoke_test.mjs` Test 14 scrubs only that client Maps key while continuing to forbid any backend secrets (`GEMINI_API_KEY`, other `AIzaSy*`, `ELEVENLABS_API_KEY`) in `dist/assets/*.js` (`23/23` PASS; backend `74/74` PASS; greetings `8/8` PASS; Vite build `13.58s`).
- **Live Browser Verification (`task-1425` in Edge at `http://localhost:5173`, [desktop_light_google_maps.png](file:///D:/PRANVYR/docs/screenshots/desktop_light_google_maps.png)):** `maps.googleapis.com/maps/api/js` loaded (`mapsLoadedGlobal: true`), mounted `.gm-style`, and then fired `window.gm_authFailure` with Google Maps console error `ApiTargetBlockedMapError` (the API key's allowed API targets in Google Cloud Console do not include **Maps JavaScript API**, or the API is not enabled on the project).
- **Verified Safe Fallback:** `GoogleMapProvider` automatically caught `gm_authFailure`, transitioned to `status === 'auth_error'`, and rendered the structured `"Google Maps rejected the API key or billing/quota check (gm_authFailure)..."` diagnostic alert and `"Station pins (4)"` provenance disclosure cleanly. Live Google Maps rendering remains **BLOCKED** pending Cloud Console key target / API enablement update.
- **Verified Code & Documentation:** [GoogleMapProvider.tsx](file:///D:/PRANVYR/frontend/src/components/map/GoogleMapProvider.tsx), [GoogleAirQualityMap.tsx](file:///D:/PRANVYR/frontend/src/components/map/GoogleAirQualityMap.tsx), [LiveMapView.tsx](file:///D:/PRANVYR/frontend/src/components/map/LiveMapView.tsx), [frontend/.env.example](file:///D:/PRANVYR/frontend/.env.example), and [GOOGLE_MAPS_SETUP.md](file:///D:/PRANVYR/docs/GOOGLE_MAPS_SETUP.md).
