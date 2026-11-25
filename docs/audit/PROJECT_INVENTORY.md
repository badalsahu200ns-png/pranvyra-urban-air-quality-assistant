# PRANVYRA — Project Inventory

**Audit Date:** 2026-11-25  
**Target Directory Requested:** `D:\pranvyra` (not found on disk)  
**Actual Workspace Inspected:** `D:\PRANVYR`  
**Repository / VCS Status:** Not a Git repository (no `.git` directory)  
**Phase:** Phase A — Preservation-First Audit (No source code modified)

---

## 1. Top-Level Directory Structure

| Path | Purpose | Notes |
|---|---|---|
| `D:\PRANVYR\.gitignore` | Git ignore rules | Present, though workspace is not initialized as a git repo |
| `D:\PRANVYR\README.md` | Project overview & setup guide | Claims 66/66 or 29+18 tests; actual counts differ (see `TEST_BASELINE.md`) |
| `D:\PRANVYR\backend\` | Python 3.11 FastAPI backend | Contains `app/`, `tests/`, `.env`, `.env.example`, `requirements.txt` |
| `D:\PRANVYR\frontend\` | React 18 + Vite + TypeScript + Tailwind frontend | Contains `src/`, `public/`, `tests/`, `dist/`, `node_modules/`, `package.json` |
| `D:\PRANVYR\docs\` | Engineering & architecture documentation | 22 existing Markdown documents + `docs/audit/` created in Phase A |

---

## 2. Runtime & Tooling Environment

| Tool | Observed Version / Path | Notes |
|---|---|---|
| Python | `Python 3.11.9` (`C:\Users\Badal Sahu\AppData\Local\Programs\Python\Python311\python.exe`) | Global Python 3.11 has `fastapi 0.162.7`, `pydantic 2.14.1`, `httpx 0.28.1`, `requests 2.34.2`, `google-genai 2.33.0`, `python-dotenv 1.2.4`, `uvicorn 0.54.0`. **`pytest` is not installed.** |
| Python (alt) | `Python 3.14` (`...\Python314\python.exe`) | Only `pip 26.2.1` installed; unused |
| Node.js / npm | `v26.13.0` / `npm 11.20.0` | `frontend/node_modules` installed |

---

## 3. Backend File Inventory (`D:\PRANVYR\backend`)

### 3.1 Configuration & Entrypoints
- `backend/requirements.txt` — Lists `fastapi>=0.110.0`, `uvicorn[standard]>=0.28.0`, `pydantic>=2.6.0`, `httpx>=0.27.0`, `python-dotenv>=1.0.0`, `pytest>=8.0.0`, `pytest-asyncio>=0.23.0`. Note: `requests` and `google-genai` are imported in code (`open_meteo.py`, `weather_service.py`, `voice.py`, `gemini_service.py`, `decisions_service.py`) but omitted from `requirements.txt`.
- `backend/.env` — Present on disk. Contains configured keys: `PORT`, `HOST`, `ENVIRONMENT`, `ALLOWED_ORIGINS`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `ELEVENLABS_API_KEY`, `ELEVENLABS_SPEECH_ENGINE_ID`, `FEEDBACK_RECIPIENT_EMAIL`. (Secret values not inspected/logged.)
- `backend/.env.example` — Template environment variables.
- `backend/app/config.py` — Pydantic `Settings` loading `.env` via `python-dotenv`.
- `backend/app/main.py` — FastAPI app initialization, CORS middleware, 12 included routers, `/health` and `/`.

### 3.2 API Routers (`backend/app/api/`)
| File | Prefix / Tag | Lines | Role |
|---|---|---|---|
| `air_quality.py` | `/api/air-quality` | 190 | Quick cities, current AQI, forecast trends, what-if simulator |
| `family_planner.py` | `/api/family-planner` | 487 | Family Air Guardian (`/guardian`) & legacy recommendations (`/recommendations`) |
| `indoor_air.py` | `/api/indoor-air` | 199 | Sensor evaluation (`/sensor-reading`, `/evaluate`), photo assessment (`/photo-assessment`), behavioral audit (`/audit`) |
| `daily_routine.py` | `/api/daily-routine` | 368 | Personal exposure C*t (`/exposure`), 4-slot routine (`/generate`), 6-slot planner (`/planner`) |
| `green_impact.py` | `/api/green-impact`, `/api/sustainability` | 388 | Legacy calculator (`/calculate`), simulator (`/simulate`), action lifecycle (`commit`, `complete`, `submit-evidence`), dashboard, methodology |
| `ai_copilot.py` | `/api/copilot` | 26 | Conversational Gemini Copilot chat (`/chat`) |
| `community.py` | `/api/community` | 129 | Community hazard reports (`/report`, `/reports`), RWA WhatsApp bulletin (`/rwa-advisory`) |
| `feedback.py` | `/api/feedback` | 78 | Contact/feedback submission (`/submit`) and creator info (`/creator-info`) |
| `voice.py` | `/api/voice` | 262 | ElevenLabs session (`/session`), voice turn (`/query`), 6-point briefing (`/briefing`), tool proxy (`/tool`), IST greeting (`/greeting`) |
| `weather.py` | `/api/weather` | 126 | Current (`/current`), 24h hourly (`/hourly`), 5-day forecast (`/forecast`) |
| `routing.py` | `/api/routing` | 211 | Exposure-aware route comparison (`/compare`) |
| `decisions.py` | `/api/decisions` | 86 | Gemini Decisions API endpoints (`/evaluate`, `/classify-community-report`, `/classify-sustainability-action`, `/score-evidence`, `/classify-voice-intent`) |

### 3.3 Models & Domain Services
- `backend/app/models/schemas.py` (870 lines) — All Pydantic request/response schemas.
- `backend/app/services/cpcb_aqi.py` (172 lines) — CPCB NAQI sub-index piecewise linear interpolation & category classification.
- `backend/app/services/open_meteo.py` (216 lines) — City registry, geocoding, Open-Meteo AQ/Met calls with silent fallback, synthetic diurnal forecast generator.
- `backend/app/services/openaq.py` (169 lines) — Hardcoded Indian CAAQMS station database (10 cities) and Haversine nearest-station matcher (does NOT call OpenAQ API).
- `backend/app/services/weather_service.py` (354 lines) — Open-Meteo Forecast client, 15-min in-memory cache, WMO codes, dispersion interaction commentary, regional baselines.
- `backend/app/services/greeting_service.py` (130 lines) — `Asia/Kolkata` IST minute-boundary greeting generator & name sanitizer.
- `backend/app/services/indoor_evaluator.py` (540 lines) — Room-Check 4-tier evaluator (`GREEN`, `YELLOW`, `RED`, `UNKNOWN`) against ISHRAE/NBC/CPCB thresholds.
- `backend/app/services/impact_calculator.py` (584 lines) — Multi-category sustainability calculator & `METHODOLOGY_REGISTRY` (12 factors).
- `backend/app/services/gemini_service.py` (570 lines) — 12 internal deterministic domain tools, rule-based fallback responder (`build_expert_dynamic_response`), Gemini REST API call, speech normalizer, voice turn processor.
- `backend/app/services/decisions_service.py` (501 lines) — `google-genai` `client.decisions.create` wrapper with deterministic keyword/rule fallback for 4 use cases.
- `backend/app/services/generate_assets.py` — Offline asset generation utility script.

### 3.4 Backend Tests (`backend/tests/`)
- `test_api.py` (394 lines, 24 `unittest` methods)
- `test_cpcb_aqi.py` (253 lines, 9 `unittest` methods)
- `test_sustainability_and_decisions.py` (294 lines, 14 `unittest` methods)
- `test_weather_greetings.py` (221 lines, 6 `unittest` methods)
- `verify_greetings.py` (25 lines, standalone script verifying 8 IST boundaries)

---

## 4. Frontend File Inventory (`D:\PRANVYR\frontend`)

### 4.1 Configuration & Entrypoints
- `frontend/package.json` — React `18.2.0`, Vite `5.1.6`, TypeScript `5.2.2`, Tailwind CSS `3.4.1`, `@elevenlabs/react 1.22.1`, `leaflet 1.9.4`, `lucide-react 0.359.0`, `recharts 2.12.3`.
- `frontend/.env.example` — `VITE_API_BASE_URL=http://localhost:8000` (no `frontend/.env` present).
- `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig.json`, `frontend/tailwind.config.js`, `frontend/postcss.config.js`.
- `frontend/src/main.tsx`, `frontend/src/App.tsx` (243 lines), `frontend/src/index.css`.

### 4.2 Types, i18n & Services
- `frontend/src/types/index.ts` (737 lines) — TypeScript interfaces (note mismatches with backend schemas documented in `API_CONTRACT_AUDIT.md`).
- `frontend/src/i18n/translations.ts` (~43 KB) — English (`en`) and Hindi (`hi`) dictionaries.
- `frontend/src/services/api.ts` (1184 lines) — Typed fetch client with extensive hardcoded client-side fallbacks.
- `frontend/src/services/storage.ts` (483 lines) — `localStorage` and `sessionStorage` persistence with consent flag and name sanitization.
- `frontend/src/services/greeting.ts` (147 lines) — Client-side IST minute-boundary greeting generator.
- `frontend/src/services/speech.ts` (323 lines) — Web Speech API STT/TTS engine for `en-IN`, `hi-IN`, and 9 regional languages.

### 4.3 Components
- **Common (`frontend/src/components/common/`):** `Header.tsx`, `Footer.tsx`, `Logo.tsx`, `AqiBadge.tsx`, `AirQualityMap.tsx`, `ContactFeedbackModal.tsx`, `FirstUseNamePrompt.tsx`, `GreetingSettingsModal.tsx`, `ThemeAppearanceModal.tsx`, `VoiceAssistantBar.tsx` (note: unused/legacy component? Verify imports).
- **Modules (`frontend/src/components/modules/`):** `OverviewDashboard.tsx`, `DailyBriefingCard.tsx`, `WeatherIntelligenceCard.tsx`, `AirIntelligence.tsx`, `RoutePlannerCard.tsx`, `FamilyPlanner.tsx`, `IndoorAir.tsx`, `DailyRoutine.tsx`, `GreenImpact.tsx`, `AICopilot.tsx`, `CommunityAction.tsx`.
- **Voice (`frontend/src/components/voice/`):** `TalkToPranvyraButton.tsx`, `VoiceModal.tsx`, `VoiceCoreVisual.tsx`, `AudioWaveform.tsx`.
- **Assets (`frontend/public/assets/pranvyra/`):** 8 `.webp` images + `frontend/public/leaf-shield.svg`.
- **Tests (`frontend/tests/`):** `smoke_test.mjs` (279 lines, 22 static file-content assertions; no DOM/component rendering tests).

---

## 5. Existing Documentation Inventory (`D:\PRANVYR\docs/`)
22 Markdown files exist covering architecture, API integration, daily planner, family guardian, indoor air, route exposure, voice, weather, greetings, deployment, testing report, and open-source attribution.
