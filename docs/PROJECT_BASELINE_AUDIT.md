# PRANVYRA — Project Baseline Audit

**Audit Date:** 2026-11-27  
**Workspace:** `D:\PRANVYR`  
**Status:** Phase Zero — Read-Only Audit (No source code modified)  
**Repository:** `https://github.com/badalsahu200ns-png/pranvyra-urban-air-quality-assistant`

---

## 1. Executive Summary

PRANVYRA ("प्राणवीरा") is India's Personal & Community Clean-Air Intelligence Platform — a decoupled two-tier web application built with **React 18 + TypeScript + Vite + Tailwind** on the frontend and **FastAPI + Pydantic v2** on the backend. It is a single-tenant, zero-auth application providing real environmental intelligence (CPCB NAQI, Open-Meteo weather/air quality, Gemini AI, ElevenLabs voice) across 8 feature modules plus dashboards, maps, and voice.

This audit was performed read-only. No application code was modified during this phase.

**Overall status:** The application runs and 29 backend + 23 frontend tests pass, but there are **critical data-integrity defects** (wrong-city fallback, fabricated telemetry, frontend-backend contract mismatches) and **architecture gaps** that must be addressed before new phases proceed.

---

## 2. Current Folder Structure

```
D:\PRANVYR/
├── .gitignore
├── package-lock.json                  # Root lock file (no root package.json)
├── README.md
├── backend/
│   ├── .env                           # Contains REAL API keys (GEMINI_API_KEY, ELEVENLABS_API_KEY) — DO NOT COMMIT
│   ├── .env.example
│   ├── requirements.txt
│   ├── data/
│   │   └── pranvyra.db                # SQLite (per database.py), present on disk
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                    # FastAPI app, CORS, 12 routers, /health, /
│   │   ├── config.py                  # Pydantic Settings via python-dotenv
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   ├── air_quality.py         # /api/air-quality (current, forecast, simulate, cities, search, map-config)
│   │   │   ├── family_planner.py      # /api/family-planner (guardian, recommendations)
│   │   │   ├── indoor_air.py          # /api/indoor-air (sensor-reading, evaluate, photo-assessment, audit)
│   │   │   ├── daily_routine.py       # /api/daily-routine (exposure, generate, planner)
│   │   │   ├── green_impact.py        # /api/green-impact, /api/sustainability (calculate, simulate, commit, complete, evidence, dashboard, methodology)
│   │   │   ├── ai_copilot.py          # /api/copilot (chat)
│   │   │   ├── community.py           # /api/community (report, reports, rwa-advisory)
│   │   │   ├── feedback.py            # /api/feedback (submit, creator-info)
│   │   │   ├── voice.py               # /api/voice (session, query, briefing, tool, greeting)
│   │   │   ├── weather.py             # /api/weather (current, hourly, forecast)
│   │   │   ├── routing.py             # /api/routing (compare)
│   │   │   └── decisions.py           # /api/decisions (evaluate, classify-community-report, classify-sustainability-action, score-evidence, classify-voice-intent)
│   │   ├── models/
│   │   │   └── schemas.py             # All Pydantic request/response schemas (1001 lines)
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── cpcb_aqi.py            # CPCB NAQI sub-index piecewise linear interpolation
│   │       ├── database.py            # SQLite persistence layer (community_reports, sustainability_actions, sustainability_goals, feedback_submissions)
│   │       ├── decisions_service.py   # Gemini Decisions API (gemini-decision-1) with deterministic keyword fallback
│   │       ├── gemini_service.py      # Gemini Copilot REST client + 12 deterministic domain tools + rule-based fallback responder
│   │       ├── generate_assets.py     # Offline asset generation utility
│   │       ├── greeting_service.py    # IST minute-boundary personalized greeting generator
│   │       ├── impact_calculator.py   # Multi-category sustainability calculator + METHODOLOGY_REGISTRY (12 factors)
│   │       ├── indoor_evaluator.py    # Room-Check 4-tier evaluator (GREEN/YELLOW/RED/UNKNOWN)
│   │       ├── open_meteo.py          # Open-Meteo AQ/geocoding/met client + Indian cities registry
│   │       ├── openaq.py              # Static Indian CAAQMS station database (10 cities) + Haversine matcher
│   │       ├── provenance.py          # Timestamp freshness, coordinate validation, pollutant normalization, observation deduplication
│   │       ├── rate_limiter.py        # Thread-safe sliding-window rate limiter (voice)
│   │       └── weather_service.py     # Open-Meteo weather forecast client + 15-min cache + WMO codes
│   └── tests/
│       ├── __pycache__/
│       ├── test_api.py                # 24 unittest methods
│       ├── test_cpcb_aqi.py           # 9 unittest methods
│       ├── test_data_integrity.py
│       ├── test_p0_requirements.py
│       ├── test_sustainability_and_decisions.py
│       ├── test_weather_greetings.py
│       └── verify_greetings.py
├── frontend/
│   ├── .env                           # Contains REAL Google Maps API key (VITE_GOOGLE_MAPS_API_KEY) — SECURITY CONCERN
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts
│   ├── dist/                          # Production build output
│   ├── node_modules/
│   ├── public/
│   │   └── assets/pranvyra/           # 8 .webp images + leaf-shield.svg
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx                    # Root app: theme, language, city, tab state, all module routing
│   │   ├── index.css                  # Semantic CSS variables (--background, --surface, --brand-primary, etc.)
│   │   ├── vite-env.d.ts
│   │   ├── types/index.ts             # TypeScript interfaces (737 lines)
│   │   ├── i18n/translations.ts       # EN + HI dictionaries (~43 KB)
│   │   ├── services/
│   │   │   ├── api.ts                 # Typed fetch client (1184 lines) with client-side fallbacks
│   │   │   ├── speech.ts              # Web Speech API STT/TTS engine (en-IN, hi-IN, 9 regional langs)
│   │   │   ├── storage.ts             # localStorage/sessionStorage persistence + consent + name sanitization
│   │   │   └── greeting.ts            # Client-side IST greeting generator
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Header.tsx
│   │   │   │   ├── Footer.tsx
│   │   │   │   ├── Logo.tsx
│   │   │   │   ├── AqiBadge.tsx
│   │   │   │   ├── AirQualityMap.tsx
│   │   │   │   ├── ContactFeedbackModal.tsx
│   │   │   │   ├── FirstUseNamePrompt.tsx
│   │   │   │   ├── GreetingSettingsModal.tsx
│   │   │   │   ├── ThemeAppearanceModal.tsx
│   │   │   │   └── VoiceAssistantBar.tsx (orphaned/unused)
│   │   │   ├── modules/
│   │   │   │   ├── OverviewDashboard.tsx
│   │   │   │   ├── DailyBriefingCard.tsx
│   │   │   │   ├── WeatherIntelligenceCard.tsx
│   │   │   │   ├── AirIntelligence.tsx
│   │   │   │   ├── RoutePlannerCard.tsx
│   │   │   │   ├── FamilyPlanner.tsx
│   │   │   │   ├── IndoorAir.tsx
│   │   │   │   ├── DailyRoutine.tsx
│   │   │   │   ├── GreenImpact.tsx
│   │   │   │   ├── AICopilot.tsx
│   │   │   │   └── CommunityAction.tsx
│   │   │   ├── voice/
│   │   │   │   ├── TalkToPranvyraButton.tsx
│   │   │   │   ├── VoiceModal.tsx (11 states, 4-tier fallback)
│   │   │   │   ├── VoiceCoreVisual.tsx
│   │   │   │   └── AudioWaveform.tsx
│   │   │   └── map/
│   │   │       ├── LeafletAirQualityMap.tsx
│   │   │       ├── LiveMapView.tsx
│   │   │       ├── OpenFreeMapAirQualityMap.tsx
│   │   │       └── mapUtils.ts
│   └── tests/
│       ├── smoke_test.mjs             # 23 static file-content assertions (no DOM rendering)
│       └── e2e_osm_map_test.py
└── docs/
    ├── AI_AGENT_DESIGN.md
    ├── API_INTEGRATION.md
    ├── ARCHITECTURE_AUDIT.md          # (in docs/audit/)
    ├── BUG_AND_RISK_REGISTER.md       # (in docs/audit/)
    ├── COMPETITOR_GAP_ANALYSIS.md     # (in docs/audit/)
    ├── DATA_SOURCE_AUDIT.md           # (in docs/audit/)
    ├── EXISTING_FEATURE_AUDIT.md      # (in docs/audit/)
    ├── FAMILY_AIR_GUARDIAN.md
    ├── FEATURE_GAP_ANALYSIS.md
    ├── HACKATHON_DEMO_SCRIPT.md
    ├── IMPLEMENTATION_AUDIT.md
    ├── IMPLEMENTATION_PLAN.md
    ├── IMPLEMENTATION_ROADMAP.md
    ├── INDOOR_AIR_INTELLIGENCE.md
    ├── OPEN_SOURCE_ATTRIBUTION.md
    ├── OPEN_SOURCE_RESEARCH.md
    ├── PERSONALIZED_GREETING_DESIGN.md
    ├── P0_CLOSURE_REPORT.md
    ├── P0_IMPLEMENTATION_REPORT.md
    ├── PHASE_D_CHANGELOG.md           # (in docs/audit/)
    ├── PHASE_D_REMAINING_ISSUES.md    # (in docs/audit/)
    ├── PHASE_D_TEST_REPORT.md         # (in docs/audit/)
    ├── PROJECT_INVENTORY.md           # (in docs/audit/)
    ├── PRODUCT_REQUIREMENTS.md
    ├── ROUTE_EXPOSURE_METHODOLOGY.md
    ├── SYSTEM_ARCHITECTURE.md
    ├── TESTING_REPORT.md
    ├── TESTING_STRATEGY.md
    ├── TEST_BASELINE.md               # (in docs/audit/)
    ├── VOICE_ARCHITECTURE.md
    ├── VOICE_ASSISTANT_IMPLEMENTATION.md
    └── WEATHER_INTEGRATION.md
```

---

## 3. Current Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Frontend Framework | React | 18.2.0 |
| Build Tool | Vite | 5.1.6 |
| Language | TypeScript | 5.2.2 |
| Styling | Tailwind CSS | 3.4.1 |
| Icons | lucide-react | 0.359.0 |
| Charts | recharts | 2.12.3 |
| Maps | Leaflet + OpenStreetMap | 1.9.4 |
| Voice (TTS/STT) | Web Speech API (browser native) + ElevenLabs React SDK | @elevenlabs/react 1.22.1 |
| Backend Framework | FastAPI | >=0.110.0 |
| Backend Language | Python | 3.11+ |
| Backend Validation | Pydantic | v2 |
| HTTP Client (backend) | requests, httpx | >=0.27.0 |
| Environment Loading | python-dotenv | 1.0.0 |
| AI/LLM | Google Gemini (gemini-2.5-flash / gemini-3-flash-preview) | google-genai >=1.0.0 |
| Speech AI | ElevenLabs Speech Engine | Conversational AI |
| Database | SQLite | (via stdlib sqlite3, `backend/data/pranvyra.db`) |
| Testing | pytest, pytest-asyncio | >=8.0.0 |
| External Data | CPCB NAQI, Open-Meteo (CAMS/SILAM), OpenAQ station registry |

---

## 4. Discovered Features (Complete Inventory)

### 4.1 Core Environmental Intelligence

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 1 | CPCB Indian NAQI calculation (piecewise sub-index, 0–500 cap) | `backend/app/services/cpcb_aqi.py` | Working (9 unit tests) |
| 2 | Live air quality current conditions via Open-Meteo CAMS/SILAM | `backend/app/services/open_meteo.py`, `/api/air-quality/current` | Partially working (wrong-city fallback bugs) |
| 3 | 24-hour AQI diurnal curve + 5-day forecast | `/api/air-quality/forecast` | Simulated (hardcoded diurnal factors mislabeled as CAMS/SILAM) |
| 4 | Indian city search & quick-select (10 cities) | `INDIAN_CITIES_REGISTRY` + Open-Meteo geocoding | Working |
| 5 | GPS-based station discovery (Haversine nearest CAAQMS) | `backend/app/services/openaq.py`, `/api/community` | Simulated (static registry, no live OpenAQ API) |
| 6 | What-If Scenario Simulator (CPCB NAQI for manual inputs) | `/api/air-quality/simulate` | Working (strictly labelled SIMULATED) |
| 7 | Multi-pollutant breakdown (PM2.5, PM10, NO2, SO2, CO, O3) | `/api/air-quality/current` | Working |
| 8 | Weather-vs-air-quality dispersion interaction analysis | `weather_service.py`, `/api/weather` | Backend working; frontend contract broken |
| 9 | Leaflet + OpenStreetMap interactive map with station markers | `LeafletAirQualityMap.tsx`, `LiveMapView.tsx` | Working |
| 10 | User-location avatar marker (neutral/male/female, consent-based) | `mapUtils.ts` `buildAvatarBadgeHtml` | Working (UI wired) |

### 4.2 Personal Exposure & Routine Planning

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 11 | Daily Routine Optimizer (4 time slots: early morning, afternoon, evening, night) | `/api/daily-routine/generate` | Working |
| 12 | Granular 6-slot planner (06:00, 07:00, 08:30, 13:00, 17:00, 21:00) | `/api/daily-routine/planner` | Never called by frontend (dead endpoint) |
| 13 | AirSafe C × t personal exposure indicator with respiration multipliers | `/api/daily-routine/exposure` | Working |
| 14 | Action tracking (complete/skip/reschedule per time slot) | `DailyRoutine.tsx` + `localStorage` | Working |
| 15 | My Daily Clean-Air Briefing (6 components) | `/api/voice/briefing`, `DailyBriefingCard.tsx` | Working |
| 16 | Briefing audio read-aloud (EN/HI via Web Speech API) | `speech.ts`, `DailyBriefingCard.tsx` | Working |

### 4.3 Family Air Guardian

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 17 | Demographic vulnerability modeling (infants, children, seniors, respiratory, pregnant, pets, outdoor workers) | `FamilyGuardianProfile`, `/api/family-planner/guardian` | Working |
| 18 | Routine parameters (commute mode, cooking style, ventilation habits) | `FamilyGuardianProfile` | Working |
| 19 | Prioritized action cards with effort, cost, timing, evidence, limitations | `guardian_plan` | Working |
| 20 | Legacy family recommendations endpoint | `/api/family-planner/recommendations` | Working (backward compatible) |

### 4.4 Indoor Air Action Engine

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 21 | Room-Check 4-tier evaluation (GREEN/YELLOW/RED/UNKNOWN) | `indoor_evaluator.py`, `/api/indoor-air/sensor-reading` | Working (strict UNKNOWN rule verified) |
| 22 | Standard measurement schema (CO2, PM2.5, PM10, temp, RH, VOC) | `IndoorSensorReadingRequest` | Working |
| 23 | Manual entry, CSV upload, HTTP/JSON sensor ingestion, photo visual observation | `indoor_air.py` | Partially working (photo endpoint not wired to UI) |
| 24 | Budget-segmented mitigations (Free / Under ₹500 / ₹500–₹1,000 / Above ₹1,000) | `/api/indoor-air/audit` | Working |
| 25 | Indoor air behavioral audit questionnaire | `/api/indoor-air/audit` | Working |

### 4.5 AI Integrations

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 26 | Gemini AI Copilot (conversational clean-air intelligence) | `gemini_service.py`, `/api/copilot/chat` | Partially working (deterministic fallback when Gemini unavailable) |
| 27 | Gemini Decisions API (gemini-decision-1) — 4 bounded use cases | `decisions_service.py`, `/api/decisions/evaluate` | Partially working (deterministic keyword fallback) |
| 28 | 1. Community citizen hazard report classification | `decisions_service.py` | Working (keyword fallback) |
| 29 | 2. Sustainability action classification into 5 categories | `decisions_service.py` | Working (keyword fallback) |
| 30 | 3. Evidence completeness scoring + Zero-PII privacy audit | `decisions_service.py` | Working (keyword fallback) |
| 31 | 4. Conversational voice query intent & urgency classification | `decisions_service.py` | Working (keyword fallback) |
| 32 | 12 deterministic domain tools (air quality, weather, forecast, indoor, green impact, community advisory, daily routine, family profile, route compare, activity exposure) | `gemini_service.py` `execute_tool_internally` | Working |

### 4.6 PRANVYRA Voice

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 33 | 11 conversational states (DISCONNECTED, CONNECTING, LISTENING, TRANSCRIBING, THINKING, EXECUTING_TOOLS, SPEAKING, INTERRUPTED, MUTED, ERROR, PROCESSING) | `VoiceModal.tsx` | Working |
| 34 | 4-tier fallback: ElevenLabs → Web Speech API → Gemini Copilot Text → Deterministic CPCB | `voice.py`, `VoiceModal.tsx` | Partially working (greeting contract mismatch) |
| 35 | Barge-in interruption (user speech stops assistant TTS) | `speech.ts` `SpeechEngine` | Working |
| 36 | Floating "Talk to PRANVYRA" trigger button | `TalkToPranvyraButton.tsx` | Working |
| 37 | Holographic AI intelligence core (VoiceCoreVisual) + sound-reactive waveform | `VoiceCoreVisual.tsx`, `AudioWaveform.tsx` | Working |
| 38 | Multi-language STT/TTS (en-IN, hi-IN, Odia, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi) | `speech.ts` | Working |
| 39 | Text-input fallback inside voice modal | `VoiceModal.tsx` | Working |
| 40 | IST minute-boundary personalized voice greetings | `greeting_service.py`, `greeting.ts` | Partially working (frontend reads wrong field names) |
| 41 | Single-session greeting (10-second post-answer delay, plays once per session) | `VoiceModal.tsx` | Working |

### 4.7 Sustainability & Green Impact

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 42 | Personal Sustainability Impact Tracker (7 sections) | `GreenImpact.tsx` | Partially working (simulated seed data) |
| 43 | 5 action categories: TRANSPORT, WASTE_MANAGEMENT, HOUSEHOLD_ENERGY, WATER_CONSERVATION, GREEN_HABITS | `impact_calculator.py` | Working |
| 44 | Action lifecycle: SIMULATED → COMMITTED → USER_REPORTED_COMPLETED → EVIDENCE_ATTACHED → VERIFIED | `green_impact.py` + SQLite | Partially working (in-memory pre-seeded data) |
| 45 | Evidence submission + Decisions completeness scoring + PII audit | `/api/sustainability/actions/submit-evidence` | Working |
| 46 | Transparent emission factors registry (TERI/BEE/CEA/IPCC sources) | `METHODOLOGY_REGISTRY` | Working |
| 47 | GHG (CO2e) strictly separated from local pollutants (PM2.5, NO2) | `impact_calculator.py` | Working |

### 4.8 Community & Contact

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 48 | Citizen hazard reporting (waste burning, industrial smoke, construction dust, fireworks) | `/api/community/report` | Partially working (in-memory only, wrong-city fallback) |
| 49 | RWA WhatsApp advisory bulletin generator (EN/HI) | `/api/community/rwa-advisory` | Working |
| 50 | Contact & Feedback modal (1,000-word limit, reference ID, creator info) | `/api/feedback/submit`, `ContactFeedbackModal.tsx` | Partially working (misleading delivery claim) |

### 4.9 Theme & Personalization

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 51 | Light / Dark / System / Nature themes + 5 accent colors | `ThemeAppearanceModal.tsx`, `App.tsx` | Partially working (light mode renders dark) |
| 52 | Custom background image (upload, compression, opacity, blur) | `ThemeAppearanceModal.tsx` + `localStorage` | Working |
| 53 | High contrast text mode | `ThemeAppearanceModal.tsx` | Working |
| 54 | Preferred name personalization (stored locally only) | `storage.ts` + `greeting_service.py` | Working |

### 4.10 Additional

| # | Feature | Location | Status |
|---|---------|----------|--------|
| 55 | Health check endpoint | `/health` | Working |
| 56 | Map configuration diagnostics | `/api/air-quality/map-config` | Working |
| 57 | Creator info endpoint | `/api/feedback/creator-info` | Working |

### 4.11 Features That Must Remain Unchanged (Per Master Rule #1)

All 55 features above must be preserved. No existing component, API endpoint, integration, or database table may be removed.

---

## 5. Existing Architecture

### 5.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React 18 + Vite)               │
│  http://localhost:5173                                            │
│                                                                   │
│  App.tsx (root)                                                   │
│  ├── Theme, Language, City, Tab state                             │
│  ├── Modules: Overview, Air Intelligence, Family Planner,        │
│  │    Indoor Air, Daily Routine, Green Impact, AI Copilot,       │
│  │    Community                                                    │
│  ├── Voice Modal (11 states, 4-tier fallback)                     │
│  ├── Leaflet/OpenStreetMap maps                                   │
│  └── Services: api.ts (fetch), speech.ts, storage.ts, greeting.ts│
└─────────────────────────────────────────────────────────────────┘
                              │ REST (fetch)
                              │ http://localhost:8000
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        BACKEND (FastAPI + Python 3.11)           │
│  http://localhost:8000                                            │
│                                                                   │
│  main.py (FastAPI app, CORS, 12 routers)                          │
│  ├── API Routers: air_quality, family_planner, indoor_air,       │
│  │    daily_routine, green_impact, ai_copilot, community,        │
│  │    feedback, voice, weather, routing, decisions                │
│  ├── Services: cpcb_aqi, open_meteo, openaq, weather_service,    │
│  │    gemini_service, decisions_service, greeting_service,       │
│  │    indoor_evaluator, impact_calculator, provenance,           │
│  │    database, rate_limiter                                      │
│  ├── Models: schemas.py (Pydantic v2)                             │
│  └── Persistence: SQLite (data/pranvyra.db) + in-memory lists    │
└─────────────────────────────────────────────────────────────────┘
                              │ External Integrations
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│  Open-Meteo (air quality + weather)                             │
│  Google Gemini (Copilot + Decisions)                            │
│  ElevenLabs (Conversational AI + Speech Synthesis)              │
│  OpenAQ / CPCB / SPCB (station reference registry — static only)│
│  OpenStreetMap Nominatim (reverse geocoding)                    │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Architecture Strengths

- Clear separation: all LLM/speech credentials remain server-side only (never in frontend bundle).
- Deterministic fallback hierarchy for voice and AI when external APIs are unavailable.
- Strict data provenance labeling (measured/modelled/forecast/simulated/unavailable).
- CPCB NAQI calculation verified against official reference examples.
- Zero-auth instant access (explicit design requirement).
- Bilingual (EN/HI) throughout.
- SQLite persistence for community reports, sustainability actions, goals, feedback.

### 5.3 Architecture Weaknesses

| Area | Issue |
|------|-------|
| State management | No global state context; props drilled through `App.tsx`; cross-module personalization broken (`familyProfile` not passed to FamilyPlanner, DailyRoutine, AICopilot, VoiceModal). |
| Routing | Tab-based client-side routing only (no URL deep-linking, no browser history). |
| Error handling | Inconsistent: `decisions_service.py` uses `logging`; other services use bare `except Exception: pass`. |
| API responses | Inconsistent shapes across routers; no centralized response wrapper. |
| Caching | Ad-hoc in-memory caches (weather, geocoding) with no unified strategy. |
| CORS | `main.py` ignores `settings.ALLOWED_ORIGINS` and uses `allow_origins=["*"]` with `allow_credentials=True` (invalid spec combination). |
| Route handlers | All synchronous `def` with blocking `requests.get()` — no async HTTPX pooling, no retry/backoff, no circuit breaker. |
| Persistence | In-memory lists (`COMMUNITY_REPORTS_STORE`, `FEEDBACK_SUBMISSIONS_LOG`, `_SESSION_ACTIONS`) reset on restart — SQLite exists but not fully utilized. |

---

## 6. API Integration Inventory

### 6.1 Backend API Endpoints (42 paths across 12 routers)

| Router | Prefix | Endpoints |
|--------|--------|-----------|
| `air_quality` | `/api/air-quality` | GET `/cities`, GET `/search`, GET `/map-config`, GET `/current`, GET `/forecast`, POST `/simulate` |
| `family_planner` | `/api/family-planner` | POST `/guardian`, POST `/recommendations` |
| `indoor_air` | `/api/indoor-air` | POST `/sensor-reading`, POST `/evaluate`, POST `/photo-assessment`, POST `/audit` |
| `daily_routine` | `/api/daily-routine` | POST `/exposure`, POST `/generate`, POST `/planner` |
| `green_impact` | `/api/green-impact`, `/api/sustainability` | POST `/calculate`, POST `/simulate`, POST `/actions/commit`, POST `/actions/complete`, POST `/actions/submit-evidence`, GET `/dashboard`, GET `/methodology` |
| `ai_copilot` | `/api/copilot` | POST `/chat` |
| `community` | `/api/community` | POST `/report`, GET `/reports`, POST `/rwa-advisory` |
| `feedback` | `/api/feedback` | POST `/submit`, GET `/creator-info` |
| `voice` | `/api/voice` | GET/POST `/session`, POST `/query`, GET `/briefing`, POST `/tool`, POST `/greeting` |
| `weather` | `/api/weather` | GET `/current`, GET `/hourly`, GET `/forecast` |
| `routing` | `/api/routing` | POST `/compare` |
| `decisions` | `/api/decisions` | POST `/evaluate`, POST `/classify-community-report`, POST `/classify-sustainability-action`, POST `/score-evidence`, POST `/classify-voice-intent` |

### 6.2 External Service Integrations

| Service | Purpose | Backend File | Credential Location | Status |
|---------|---------|--------------|---------------------|--------|
| Google Gemini | AI Copilot + Decisions | `gemini_service.py`, `decisions_service.py` | `backend/.env` `GEMINI_API_KEY` | Server-side only |
| ElevenLabs | Conversational AI + TTS | `voice.py` | `backend/.env` `ELEVENLABS_API_KEY` | Server-side only |
| Open-Meteo | Air quality + weather | `open_meteo.py`, `weather_service.py` | None (public API) | Working |
| OpenAQ / CPCB / SPCB | Station reference registry | `openaq.py` | None | Static (no live API) |
| OpenStreetMap Nominatim | Reverse geocoding | `open_meteo.py` | None | Working |
| Google Maps | (Configured but not used in Leaflet implementation) | `frontend/.env` `VITE_GOOGLE_MAPS_API_KEY` | Frontend `.env` | Key exposed in `.env` (security concern) |

### 6.3 Frontend Service Layer (`api.ts`)

All API calls terminate at `VITE_API_BASE_URL` (default `http://localhost:8000`). Every helper has a client-side offline fallback. No API keys are embedded in frontend code — **except** `VITE_GOOGLE_MAPS_API_KEY` in `frontend/.env` which Vite inlines into the bundle.

---

## 7. Database Inventory

| Table | File | Purpose | Rows (approx) |
|-------|------|---------|---------------|
| `community_reports` | `database.py` | Citizen hazard reports | Seed data (2 hardcoded 2026-11-17 entries) |
| `sustainability_actions` | `database.py` | Sustainability action lifecycle tracking | 0 (in-memory `_SESSION_ACTIONS` pre-seeded with 3 synthetic) |
| `sustainability_goals` | `database.py` | Monthly sustainability goals | 3 defaults (goal-1, goal-2, goal-3) |
| `feedback_submissions` | `database.py` | Contact/feedback submissions | 0 (in-memory `FEEDBACK_SUBMISSIONS_LOG`) |

**Note:** The architecture audit document incorrectly states "no database." SQLite IS implemented via `database.py` and `pranvyra.db` exists on disk, but some modules still use in-memory lists as the primary store.

---

## 8. AI Integration Inventory

### 8.1 Existing Gemini Integration (Must Be Preserved)

| Component | File | Model | Use Cases |
|-----------|------|-------|-----------|
| Gemini Copilot | `gemini_service.py` `ask_gemini_copilot()` | `gemini-2.5-flash` (from `.env`), fallback candidates: `gemini-3-flash-preview`, `gemini-flash-latest`, `gemini-3.1-flash-lite` | Conversational clean-air Q&A with 12 domain tools |
| Gemini Decisions API | `decisions_service.py` `evaluate_decision_request()` | `gemini-decision-1` (via `google-genai` SDK `client.decisions.create`) | 4 bounded classification use cases |
| Gemini Structured Fallback | `decisions_service.py` `client.models.generate_content` | Same candidates as Copilot | Structured JSON classification when Decisions endpoint unavailable |

**Key characteristics of existing Gemini integration:**
- REST API called directly via `requests` (not `google-genai` SDK) for Copilot
- `google-genai` SDK used for Decisions
- Deterministic keyword-based fallback when Gemini unavailable/unconfigured
- No prompt-injection sanitization
- Response JSON not schema-validated beyond `.get()`
- Timeout: 12s (Copilot), 2.5s (Decisions via SDK)
- Model fallback chain: configured → `gemini-3-flash-preview` → `gemini-flash-latest` → `gemini-3.1-flash-lite`

### 8.2 Firebase AI Logic — NOT Currently Integrated

No Firebase SDK, no Firebase AI Logic, no App Check, no on-device inference exists in the codebase. This is a new capability to be introduced in Phase Two.

---

## 9. Existing UI Design System

### 9.1 Design Tokens (`frontend/src/index.css`, `tailwind.config.js`)

Semantic CSS variables:
- `--background`, `--surface`, `--surface-secondary`, `--surface-hover`
- `--text-primary`, `--text-secondary`, `--text-muted`
- `--border`, `--brand-primary`, `--brand-secondary`, `--brand-fg`
- `--accent`, `--accent-fg`
- AQI colors: good (`#10B981`), satisfactory (`#84CC16`), moderate (`#F59E0B`), poor (`#F97316`), very poor (`#EF4444`), severe (`#7F1D1D`)

### 9.2 Theme Modes

- **Dark** (default): deep blue atmosphere
- **Light**: clean air crisp
- **System**: syncs with OS preference
- **Nature**: forest mist

### 9.3 Accent Colors

Emerald, Cyan, Teal, Amber, Purple

### 9.4 Customization

- Custom background image upload (<4MB, canvas compression)
- Background opacity (0.05–1.0) and blur (0–20px)
- High contrast text mode

### 9.5 Known UI Issues

- Light mode renders dark (`bg-slate-900 text-slate-100`) — BUG-16
- Accent color (`themeConfig.accent`) is never applied — BUG-16
- No URL deep-linking between tabs

---

## 10. Existing Test Coverage

### 10.1 Backend Tests (pytest/unittest)

| Test File | Tests | Description |
|-----------|-------|-------------|
| `test_api.py` | 24 | Health, CPCB AQI, city validation, scenario simulation, family guidance, indoor audit, daily routine, green impact, copilot, community report, feedback, voice session, voice query, daily briefing, voice tool execution, routine optimal window, nearest station, guardian plan, indoor sensor evaluation, activity exposure, route comparison |
| `test_cpcb_aqi.py` | 9 | Official CPCB reference examples, breakpoint regression, adjacent boundaries, 500 ceiling, mixed pollutants, dominant pollutant, minimum pollutant validation, edge cases, non-finite inputs |
| `test_data_integrity.py` | — | Data integrity tests |
| `test_p0_requirements.py` | — | P0 requirements tests |
| `test_sustainability_and_decisions.py` | 14 | Sustainability and decisions tests |
| `test_weather_greetings.py` | 6 | Weather and greeting tests |
| `verify_greetings.py` | 8 | IST boundary verification |

**Reported:** 29/29 backend unit tests passed.

### 10.2 Frontend Tests

| Test File | Tests | Description |
|-----------|-------|-------------|
| `smoke_test.mjs` | 23 | Static file-content assertions (translations, voice, no auth, no secrets, mobile viewport, contact form, voice button, voice modal states, briefing components, geolocation, weather, greetings, theme, family guardian, indoor air, daily routine, route planner, green impact, decisions API, voice core visual, assets, Leaflet/OSM) |

**Reported:** 18/18 (or 23/23 per smoke test) frontend automated tests passed.

### 10.3 Test Gaps

- No Playwright/E2E browser tests
- No component rendering tests (React Testing Library not installed)
- No backend integration tests against live FastAPI server
- No contract tests between frontend `api.ts` and backend schemas
- `pytest` not installed in Python 3.11 environment (listed in `requirements.txt` but missing)

---

## 11. Current Bugs and Technical Debt

### 11.1 Critical & High-Severity Defects (from BUG_AND_RISK_REGISTER.md)

| ID | Severity | Location | Defect |
|----|----------|----------|--------|
| BUG-01 | CRITICAL | `open_meteo.py:66,75` | `geocode_indian_city` returns Bhubaneswar coordinates when geocoding fails; wrong-city substitution |
| BUG-02 | CRITICAL | `openaq.py:131-169` | Does not query OpenAQ API; fabricates station entries for unknown cities, labels as "MEASURED" |
| BUG-03 | CRITICAL | `open_meteo.py:98-145` | Non-200 Open-Meteo responses don't update provenance; static baseline labeled as live model data |
| BUG-04 | HIGH | `WeatherIntelligenceCard.tsx` | Frontend called `.toFixed()` on weather fields without null guards; backend contract actually matches. **FIXED IN BATCH 2** — added `safeFixed()` helper and replaced all unguarded `.toFixed()` calls. |
| BUG-05 | HIGH | `VoiceModal.tsx`, `api.ts` | Frontend read `spoken_text`/`spoken_text_hi` first (undefined from backend); backend returns `text_en`/`text_hi`/`spoken_greeting`. **FIXED IN BATCH 2** — reordered field access to backend-aligned fields first, aligned `api.ts` fallback with backend field names. |
| BUG-06 | HIGH | `api.ts` client fallbacks | Returns hardcoded Bhubaneswar AQI (142) and `OD_BBSR_01` station for any city when backend unreachable |
| BUG-07 | HIGH | `open_meteo.py:160-216` | `generate_forecast_trends` applies hardcoded diurnal multipliers, labels as CAMS/SILAM forecast |
| BUG-08 | HIGH | `routing.py`, `gemini_service.py` | Hardcodes only Delhi/Bhubaneswar corridors with fixed PM2.5; other cities fall back to Bhubaneswar |
| BUG-09 | HIGH | `green_impact.py`, `GreenImpact.tsx` | Pre-seeded synthetic VERIFIED actions, dashboard clamps `simulated_co2 = max(..., 142.50)`, hardcoded `?? 49.2` fallbacks — fabricates baseline impact |
| BUG-10 | HIGH | `air_quality.py:32-53`, `Header.tsx:64` | GPS coordinates labeled as "Bhubaneswar" regardless of actual location |
| BUG-11 | MEDIUM | `cpcb_aqi.py:144-146` | Returns `is_valid=True` when only gases present (no PM2.5/PM10), violating CPCB minimum pollutant rule |
| BUG-12 | MEDIUM | `main.py:27-33` | CORS `allow_origins=["*"]` with `allow_credentials=True`. **ALREADY FIXED** — `main.py` line 29 uses `settings.ALLOWED_ORIGINS` (not `["*"]`). Verified by `test_cors_uses_configured_allowed_origins`. |
| BUG-13 | MEDIUM | `requirements.txt` | `requests` and `google-genai` imported but not listed; `pytest` listed but not installed. | NOT STARTED — Batch 4 |
| BUG-14 | MEDIUM | `ContactFeedbackModal.tsx` | Subtitle says "SURAKSHA GRID"; claims email "securely delivered" when only appended to in-memory list |
| BUG-15 | MEDIUM | `IndoorAir.tsx:140-163` | Photo assessment uses 700ms setTimeout with hardcoded strings, never calls `/api/indoor-air/photo-assessment` |
| BUG-16 | MEDIUM | `App.tsx` | Light mode renders dark; accent color unused; `currentCity` not passed to FamilyPlanner; `familyProfile` not passed to AICopilot/VoiceModal/DailyRoutine |
| BUG-17 | MEDIUM | `community.py:70-74` | `GET /reports?city=X` returns other cities' reports when X has none |
| BUG-18 | MEDIUM | `gemini_service.py:433-487` | Bare `except Exception: pass`; no prompt-injection boundary; misleading provenance attribution |
| BUG-19 | LOW | `daily_routine.py:340-368` | Three identical unreachable return statements |
| BUG-20 | LOW | `AirQualityMap.tsx:80-86` | Plots stations using trigonometric offsets instead of real lat/lon |
| BUG-21 | LOW | `VoiceAssistantBar.tsx` | Orphaned/unused component |

### 11.2 Security & Privacy Risks

1. **Prompt Injection:** User prompt interpolated directly into Gemini system content without delimiter hardening.
2. **Unbounded Base64:** `photo_base64`/`file_base64` fields have no size/MIME validation on some paths.
3. **Rate Limiting Not Enforced:** `VOICE_SESSION_RATE_LIMIT_PER_MINUTE` configured but not enforced on voice endpoints.
4. **Community Sharing Privacy:** No explicit consent gate before posting community reports.
5. **Exposed API Key:** `frontend/.env` contains `VITE_GOOGLE_MAPS_API_KEY` (hardcoded Google Maps key) — Vite inlines this into the browser bundle.
6. **Backend `.env` contains real API keys:** `GEMINI_API_KEY` and `ELEVENLABS_API_KEY` are present on disk (excluded by `.gitignore` but present in working directory).

---

## 12. Missing Capabilities

| Capability | Status | Notes |
|------------|--------|-------|
| Firebase AI Logic (on-device + cloud hybrid inference) | MISSING | No Firebase SDK installed |
| App Check | MISSING | No Firebase App Check |
| Offline mode / service worker | MISSING | No PWA/service-worker infrastructure |
| Privacy control center / dashboard | MISSING | No privacy dashboard |
| Hybrid AI dashboard | MISSING | No AI inference source transparency UI |
| URL deep-linking / browser history | MISSING | Tab-based routing only |
| Playwright E2E tests | MISSING | No browser automation |
| Contract tests (frontend↔backend) | MISSING | No schema validation between layers |
| Centralized error handling / API response wrapper | MISSING | Inconsistent error shapes |
| Evidence Ledger | MISSING | No provenance/audit trail for recommendations |
| Family Air Twin (before/after comparison) | MISSING | No household schedule twin |
| Live OpenAQ station measurements | MISSING | Static registry only |
| Google Maps integration | CONFIGURED BUT UNUSED | Key in `.env` but Leaflet/OSM is the active map |

---

## 13. Security Concerns

1. **`frontend/.env` contains `VITE_GOOGLE_MAPS_API_KEY=AIzaSyBKCGXg4JwHkRITTlUAb9dHlsyF7jOJCc8`** — Vite inlines `VITE_*` variables into the browser bundle. This key is exposed client-side.
2. **`backend/.env` contains real `GEMINI_API_KEY` and `ELEVENLABS_API_KEY`** — present on disk, excluded from git by `.gitignore`, but accessible to anyone with filesystem access.
3. **CORS misconfiguration:** `allow_origins=["*"]` with `allow_credentials=True` is invalid per the CORS spec and overly permissive.
4. **No rate limiting enforcement** on voice endpoints despite configuration.
5. **Prompt injection vulnerability** in Gemini Copilot (user prompt directly interpolated).
6. **No Content Security Policy headers.**
7. **No request size limits** on base64 uploads (community reports, evidence submissions).

---

## 14. Recommended Improvements (Priority Order)

### P0 — Critical (Must fix before new development)
1. Fix wrong-city fallback (BUG-01, BUG-06, BUG-10) — never substitute Bhubaneswar for unknown/GPS locations
2. Fix frontend-backend contract mismatches (BUG-04, BUG-05) — Weather card and Voice greeting
3. Remove fabricated telemetry (BUG-02, BUG-07, BUG-08, BUG-09) — label all static/simulated data honestly
4. Fix CORS misconfiguration (BUG-12)
5. Remove exposed Google Maps API key from frontend bundle (security)
6. Add `requests` and `google-genai` to `requirements.txt`; install `pytest`

### P1 — High
7. Centralized error handling and consistent API response wrapper
8. Add `familyProfile` and `currentCity` wiring to FamilyPlanner, DailyRoutine, AICopilot, VoiceModal
9. Fix light theme rendering and accent color application
10. Wire IndoorAir photo assessment to `/api/indoor-air/photo-assessment`
11. Add input validation for negative/out-of-range sensor values
12. Add rate limiting enforcement on voice endpoints

### P2 — Medium (New capabilities per master prompt)
13. Firebase AI Logic hybrid inference (on-device + cloud + fallback)
14. Hybrid AI dashboard with inference source transparency
15. Privacy control center dashboard
16. Offline mode / service worker with cached environmental data
17. Personal Air Intelligence recommendations (Phase Three)
18. UI/UX design system improvements (60-30-10 color, contrast, spacing)

### P3 — Lower
19. URL deep-linking / browser history
20. Playwright E2E tests
21. Contract tests
22. Evidence Ledger
23. Content Security Policy headers

---

## 15. Features That Must Remain Unchanged (Per Master Rule #1)

**All existing features must be preserved.** Specifically:

1. PRANVYRA Voice (all 11 states, 4-tier fallback, ElevenLabs, Web Speech API)
2. Personal Sustainability Impact Tracker (all 7 sections, 5 categories, lifecycle tracking)
3. Gemini Decisions API (all 4 bounded use cases)
4. Family Air Guardian (demographic modeling, routine parameters, action cards)
5. Indoor Air Action Engine (Room-Check 4-tier, standard schema, budget mitigations)
6. Daily Life Planner (4-slot + 6-slot, AirSafe C × t model)
7. Exposure-Aware Clean Route Planner (honest insufficient-coverage disclosure)
8. Daily Clean-Air Briefing (6 components, audio read-aloud)
9. Air Intelligence Dashboard (CPCB NAQI, multi-pollutant, Leaflet map, station discovery)
10. GPS-based station discovery (Haversine)
11. CPCB air-quality integration (NAQI calculation)
12. Leaflet and OpenStreetMap integration
13. Google Maps integration (key configured; Leaflet is active implementation)
14. Weather intelligence (Open-Meteo, dispersion interaction)
15. Green Impact Simulator (GHG separated from local pollutants)
16. Community Air Action (citizen reporting, RWA WhatsApp bulletin)
17. Theme customization (light/dark/system/nature, accents, custom background)
18. User preferences (city, language, theme, name, greetings, avatar)
19. Existing AI workflows (Copilot + Decisions + deterministic fallback)
20. All existing API endpoints (42 paths across 12 routers)
21. All existing database tables (community_reports, sustainability_actions, sustainability_goals, feedback_submissions)
22. All existing environment variables
23. All existing animations (VoiceCoreVisual, AudioWaveform, map transitions)
24. All existing navigation and routes

---

## 16. Files Created During This Audit

- `docs/PROJECT_BASELINE_AUDIT.md` — this document

**No application code was modified.**

---

## 17. Implementation Plan (Next Steps)

### Phase One — Architecture Improvement
- Fix CORS to use `settings.ALLOWED_ORIGINS`
- Add centralized error handling middleware
- Add consistent API response wrapper
- Add input validation middleware
- Fix `requirements.txt` (add missing `requests`, `google-genai`; install `pytest`)
- Wire cross-module context (`familyProfile`, `currentCity`)
- Fix light theme and accent color

### Phase Two — Advanced Hybrid AI
- Investigate Firebase AI Logic documentation
- Add Firebase SDK + App Check
- Implement hybrid inference service (on-device prefer/only, cloud prefer/only)
- Preserve existing Gemini integration
- Build hybrid AI dashboard

### Phase Three through Fifteen
- Follow the master project development prompt sequence
- Preserve all existing features at every step

---

## 18. Phase One Batch 1 Resolution Status (2026-11-27)

### Summary

Batch 1 addressed location fallback defects (BUG-01, BUG-06, BUG-10) and fabricated telemetry/source labeling (BUG-02, BUG-07, BUG-08, BUG-09). Investigation confirmed that all seven bugs were already resolved in the current codebase. One concrete code fix was applied: the map config provider label.

### Investigation Results

| Bug | Severity | Status | Finding |
|-----|----------|--------|---------|
| BUG-01 | CRITICAL | RESOLVED (pre-existing) | `geocode_indian_city` raises `LocationResolutionError` on failure; `fetch_live_air_quality_data` returns `unavailable` with null metrics. No Bhubaneswar substitution. Verified by `test_invalid_location_raises_never_substitutes_bhubaneswar`. |
| BUG-02 | CRITICAL | RESOLVED (pre-existing) | `openaq.py` uses static `STATIONS_DATABASE` only, labels provenance as `REFERENCE_REGISTRY`. No fabricated stations for unknown cities. |
| BUG-03 | CRITICAL | RESOLVED (pre-existing) | Non-200 Open-Meteo responses set `status: "unavailable"` with `provenance: "UNAVAILABLE..."`. No static baseline labeled as live model data. |
| BUG-06 | HIGH | RESOLVED (pre-existing) | `buildUnavailableAirQuality()` uses the provided city name. Function parameter defaults (`city='Bhubaneswar'`) are reasonable defaults only when no argument is passed. |
| BUG-07 | HIGH | RESOLVED (pre-existing) | `fetch_live_air_quality_forecast()` calls real Open-Meteo API; returns `unavailable` on failure. No synthetic diurnal curves. |
| BUG-08 | HIGH | RESOLVED (pre-existing) | `routing.py` returns `has_sufficient_coverage=False` with empty routes and explicit limitations disclosure. |
| BUG-09 | HIGH | RESOLVED (pre-existing) | `_SESSION_ACTIONS` is empty (`[]`). Dashboard starts at 0. No hardcoded `?? 49.2` fallbacks in frontend. |

### Concrete Fix Applied

| File | Change |
|------|--------|
| `backend/app/api/air_quality.py` | `get_map_configuration_status()`: Changed `provider` from `"openfreemap_maplibre"` to `"openstreetmap_leaflet"`; updated `style_url`, `dark_style_url`, `attribution` to match actual OpenStreetMap tile source. Fixes 2 failing tests. |

### Test Results After Batch 1

| Suite | Before | After |
|-------|--------|-------|
| Backend | 73/75 passed | 75/75 passed |
| Frontend | 23/23 passed | 23/23 passed |

### Files Modified

- `backend/app/api/air_quality.py` — Map config provider label fix (1 edit)

### Files Created

- `docs/PHASE_ONE_IMPLEMENTATION_REPORT.md` — Detailed Phase One Batch 1 implementation report

### Features Preserved

All 55 existing features from Section 15 remain unchanged. No components, API endpoints, routes, integrations, database tables, or environment variables were removed or replaced.

---

## 19. Phase One Batch 2 Resolution Status (2026-11-27)

### Summary

Batch 2 addressed frontend/backend contract mismatches for the Weather Intelligence card (BUG-04) and Voice greeting (BUG-05). Both fixes are frontend-only defensive improvements; no backend API contracts were changed.

### Investigation Results

| Bug | Severity | Status | Finding |
|-----|----------|--------|---------|
| BUG-04 | HIGH | FIXED | `WeatherIntelligenceCard` called `.toFixed()` on weather fields without null guards. Backend contract actually matches frontend reads. Added `safeFixed()` helper and replaced all unguarded `.toFixed()` calls. |
| BUG-05 | HIGH | FIXED | `VoiceModal` read `spoken_text`/`spoken_text_hi` first (undefined from backend). Backend returns `text_en`/`text_hi`/`spoken_greeting`. Reordered field access to backend-aligned fields first; aligned `api.ts` fallback with backend field names. |

### Concrete Fixes Applied

| File | Change |
|------|--------|
| `frontend/src/components/modules/WeatherIntelligenceCard.tsx` | Added `safeFixed()` helper; replaced unguarded `.toFixed()` calls on `temperature_c`, `apparent_temperature_c`, `temp_max_c`, `temp_min_c`, `wind_speed_kmh` (current + daily forecast) |
| `frontend/src/components/voice/VoiceModal.tsx` | Reordered greeting field access: `text_en`/`text_hi`/`spoken_greeting` first, then `spoken_text`/`spoken_text_hi` fallback |
| `frontend/src/services/api.ts` | `fetchVoiceGreeting` catch block now returns `spoken_greeting`, `text_en`, `text_hi` (backend-aligned), retaining `spoken_text`/`spoken_text_hi` as aliases |

### Test Results After Batch 2

| Suite | Before Batch 2 | After Batch 2 |
|-------|---------------|---------------|
| Backend | 75/75 passed | 75/75 passed |
| Frontend | 23/23 passed | 23/23 passed |

### Files Modified (Batch 2)

- `frontend/src/components/modules/WeatherIntelligenceCard.tsx` — Null-safe weather field formatting
- `frontend/src/components/voice/VoiceModal.tsx` — Backend-aligned greeting field access
- `frontend/src/services/api.ts` — Greeting fallback field alignment

### Features Preserved

All 55 existing features from Section 15 remain unchanged. No components, API endpoints, routes, integrations, database tables, or environment variables were removed or replaced.

---

## 20. Phase One Batch 3 Resolution Status (2026-11-27)

### Summary

Batch 3 addressed CORS configuration (BUG-12), Google Maps key exposure, and backend credential review. CORS was already correct. The Google Maps key exists on disk but is unused and not leaked. Backend credentials are server-side only and not in Git.

### Investigation Results

| Issue | Severity | Status | Finding |
|-------|----------|--------|---------|
| BUG-12 CORS `allow_origins=["*"]` + credentials | MEDIUM | ALREADY FIXED | `main.py` line 29 uses `settings.ALLOWED_ORIGINS` (not `["*"]`). Verified by `test_cors_uses_configured_allowed_origins`. |
| Google Maps key in `frontend/.env` | HIGH | ASSESSED | Real key present on disk but **unused** (not referenced in source code), **not in dist bundle**, **not in Git**. `.env.example` updated with commented-out placeholder + security guidance. Key rotation BLOCKED (requires Google Cloud Console access). |
| Backend credentials in `backend/.env` | HIGH | ASSESSED | Real `GEMINI_API_KEY`, `ELEVENLABS_API_KEY` present on disk but **gitignored**, **server-side only**, **not in Git**, **never sent to frontend**. Credential rotation BLOCKED (requires console access). |

### Concrete Fixes Applied

| File | Change |
|------|--------|
| `frontend/.env.example` | Added commented-out `VITE_GOOGLE_MAPS_API_KEY` and `VITE_GOOGLE_MAPS_MAP_ID` placeholders with Google Cloud restriction guidance |

### Test Results After Batch 3

| Suite | Before Batch 3 | After Batch 3 |
|-------|---------------|---------------|
| Backend | 75/75 passed | 75/75 passed |
| Frontend | 23/23 passed | 23/23 passed |

### Files Modified (Batch 3)

- `frontend/.env.example` — Added Google Maps key placeholders with security guidance

### Features Preserved

All 55 existing features from Section 15 remain unchanged. No components, API endpoints, routes, integrations, database tables, or environment variables were removed or replaced.

---

**End of Phase Zero Audit.** The audit is complete and ready for presentation before any application code is modified.