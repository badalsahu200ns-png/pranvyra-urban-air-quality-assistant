# PRANVYRA — Architecture Audit

**Audit Date:** 2026-11-25  
**Workspace:** `D:\PRANVYR`

---

## 1. High-Level System Architecture

PRANVYRA is a decoupled two-tier web application:

- **Frontend:** React 18.2 + TypeScript + Vite 5 + Tailwind CSS 3 SPA (`frontend/`), communicating over REST (`fetch`) to `VITE_API_BASE_URL` (default `http://localhost:8000`). Zero authentication wall; state persisted in browser `localStorage` and `sessionStorage`.
- **Backend:** FastAPI + Pydantic v2 (`backend/app/main.py`) exposing 42 HTTP paths across 12 routers. External integrations (Open-Meteo, Google Gemini, ElevenLabs) run server-side only.
- **Persistence:** Strictly in-memory Python lists/dicts on the backend (`COMMUNITY_REPORTS_STORE`, `FEEDBACK_SUBMISSIONS_LOG`, `_SESSION_ACTIONS`, `_SESSION_GOALS`, `WEATHER_CACHE`) and `localStorage`/`sessionStorage` on the frontend. There is **no database** (no SQLite, Postgres, or file store).

---

## 2. Frontend Architecture Analysis

### 2.1 Routing & Navigation (`App.tsx`, `Header.tsx`)
- Uses client-side state `activeTab: NavTab` (`overview`, `air-intelligence`, `family-planner`, `indoor-air`, `daily-routine`, `green-impact`, `ai-copilot`, `community`) rather than URL routing (`react-router` is not installed).
- Deep-linking to specific tabs or browser back/forward history between modules is not supported.
- **Orphaned / Unused Components:** `VoiceAssistantBar.tsx` exists in `frontend/src/components/common/` alongside the newer `VoiceModal.tsx` + `TalkToPranvyraButton.tsx`.

### 2.2 State & Context Flow Gaps (`App.tsx`)
`App.tsx` holds `language`, `currentCity`, `currentData` (`AirQualityCurrentResponse`), `themeConfig`, and `voiceQuery`, but fails to wire cross-module context:
- `FamilyPlanner` receives `currentAqi` only — NOT `currentCity`.
- `DailyRoutine` receives `city` and `aqi`, but NOT `familyProfile` or live `weather` (`temperature_c`, `wind_speed_kmh`, etc.) even though `fetchDailyRoutine` supports them.
- `AICopilot` receives `currentCity` and `currentAqi`, but NOT `familyProfile`; moreover `initialPrompt={voiceQuery}` is only read on initial mount (`useState(initialPrompt || '')`), so subsequent voice-to-copilot handoffs do not populate the input.
- `VoiceModal` receives `currentCity`, `currentAqi`, `currentCategory`, `currentDominantPollutant`, but NOT `familyProfile`.

### 2.3 Client-Side Fallbacks (`frontend/src/services/api.ts`)
- Almost every API helper catches network/HTTP errors and silently returns fabricated Bhubaneswar-centric mock objects (`aqi: 142`, `latitude: 20.2961, longitude: 85.8245`, `provenance: 'MEASURED'` station `OD_BBSR_01`), masking backend outages and substituting wrong-city data.

### 2.4 Build & Bundle
- `npm run build` (`tsc && vite build`) succeeds cleanly in ~18.4s, producing `dist/assets/index-D2DnMqEY.js` (`1,012.33 kB`, triggering Vite's >500 kB chunk warning due to `recharts` + `leaflet` + `@elevenlabs/react` in a single bundle).

---

## 3. Backend Architecture Analysis

### 3.1 Application Configuration & Security (`config.py`, `main.py`)
- **CORS Misconfiguration:** `config.py` parses `ALLOWED_ORIGINS`, but `main.py` ignores it and passes `allow_origins=["*"]` with `allow_credentials=True` (invalid CORS combination per spec and overly permissive).
- **Secrets Management:** `GEMINI_API_KEY` and `ELEVENLABS_API_KEY` are loaded server-side via `dotenv` and never sent to the frontend. However, `voice.py` has `VOICE_SESSION_RATE_LIMIT_PER_MINUTE` and `VOICE_SESSION_MAX_DURATION_SECONDS` defined in `config.py` that are **never enforced** in `voice.py`.
- **Logging & Error Handling:** Only `decisions_service.py` uses Python `logging`. Other services (`open_meteo.py`, `weather_service.py`, `gemini_service.py`, `voice.py`) use bare `except Exception: pass`, silently swallowing HTTP failures, JSON decode errors, and timeouts.

### 3.2 Coupling & Architectural Gaps
1. **No Unified Provenance / Observation Layer:** Air quality, weather, routing, indoor evaluation, and copilot each invent ad-hoc `source` and `provenance` strings without a canonical provenance schema.
2. **LLM vs Deterministic Coupling:** `gemini_service.py` does have deterministic tool functions, but `build_expert_dynamic_response` is a small keyword `if/elif` tree rather than a true structured Air-to-Action rules engine, and `compare_routes` / `generate_daily_routine` tools inside `gemini_service.py` duplicate and hardcode numbers independently of `routing.py` and `daily_routine.py`.
3. **Sync I/O in FastAPI:** All routes are synchronous `def` endpoints calling `requests.get(...)` with short timeouts (`0.8s`–`2.5s`), which works under FastAPI's threadpool but lacks structured retry/backoff, circuit-breaking, or async HTTPX pooling.
4. **In-Memory Volatility:** All community reports, feedback logs, and sustainability action commitments/evidence reset whenever the Uvicorn process restarts.
5. **Dead / Duplicate Code:** `daily_routine.py` lines 340–368 contain three identical `return DailyRoutineResponse(...)` statements back-to-back.
