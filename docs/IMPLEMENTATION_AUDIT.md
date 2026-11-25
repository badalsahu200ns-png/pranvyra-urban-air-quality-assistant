# PRANVYRA (प्राणवीरा) — Comprehensive Baseline Implementation Audit

**Date:** November 18, 2026  
**Auditor:** Badal Kumar Sahu (Solo Developer)  
**System Status:** 25/25 Backend Unit Tests Passing | 13/13 Frontend Smoke Tests Passing | Production Build Clean

---

## 1. Executive Summary

This audit establishes the baseline architectural state of **PRANVYRA (प्राणवीरा)** prior to the major system upgrades: **PRANVYRA VOICE**, **AI Daily Life Planner**, **Family Air Guardian**, **Indoor Air Action Engine**, **Personal Exposure Intelligence**, and **Exposure-Aware Route Planner**.

The purpose of this audit is to protect existing working code, document actual contracts and dependencies, and identify exact gaps against the new master engineering requirements.

---

## 2. Frontend Architectural Inventory

### 2.1 Technology Stack & Structure
- **Framework:** React 18.2.0 + Vite 5.1.6 + TypeScript 5.2.2 + Tailwind CSS 3.4.1.
- **Key Libraries:** `lucide-react`, `recharts` 2.12.3, `leaflet` 1.9.4, `@elevenlabs/react` 1.22.1.
- **Entry Points:** `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/index.css`.
- **Navigation:** Single-page tabbed architecture (`activeTab: NavTab`), zero login/registration wall, instant access.

### 2.2 Active Navigation Tabs & Modules
1. `overview`: `OverviewDashboard.tsx` — Welcome hero, NAQI badge, Daily Briefing Card, Weather Intelligence Card, First-Use Name Prompt, 6 Quick Module triggers, 3 Clean-Air Hygiene pillars.
2. `air-intelligence`: `AirIntelligence.tsx` — 6 CPCB sub-indices, multi-pollutant table, 24h diurnal chart, 5-day forecast, interactive Leaflet CAAQMS station map, What-If Scenario simulator.
3. `family-planner`: `FamilyPlanner.tsx` — Household demographics and commute profile, non-clinical medical disclaimers, tailored advice cards.
4. `indoor-air`: `IndoorAir.tsx` — Room selector, environmental factors audit, budget-bracketed mitigations.
5. `daily-routine`: `DailyRoutine.tsx` — 4 diurnal time windows (Early morning, Midday, Evening, Night), dynamic optimal exercise window, weather-aware warnings.
6. `green-impact`: `GreenImpact.tsx` — Modal transit comparisons, avoided $CO_2e$, fuel saved, financial savings, strict separation of GHG from criteria pollutants ($PM_{2.5}, NO_2$).
7. `ai-copilot`: `AICopilot.tsx` — Conversational chat interface grounded in 11 deterministic backend tools.
8. `community`: `CommunityAction.tsx` — Citizen hotspot reporting with photo upload preview, unverified disclaimer badges, RWA WhatsApp bulletin generator.

### 2.3 Common Components & Modals
- `Header.tsx`: Language toggle (English / Hindi), City search / quick selector with default Bhubaneswar, Geolocation GPS station trigger, Settings modal trigger.
- `AqiBadge.tsx`: Color-coded CPCB NAQI badge with bilingual labels.
- `ContactFeedbackModal.tsx`: Accessible dialog with live 1,000-word limit counter, unique reference ID generation, direct delivery to `badalsahu200ns@gmail.com`.
- `GreetingSettingsModal.tsx`: IST voice greeting toggle, preferred name editor/delete, language selection, volume control slider, live preview button, session reset.
- `FirstUseNamePrompt.tsx`: Lightweight skippable name prompt.
- `TalkToPranvyraButton.tsx`: Persistent floating microphone button.
- `VoiceModal.tsx`: Fullscreen conversational voice dialog with audio waveform, 4-tier fallback, turn-taking, 10s greeting trigger.

### 2.4 Frontend Storage (`storage.ts`)
- Keys in `localStorage`: `pranvyra_user_consent`, `pranvyra_family_profile`, `pranvyra_selected_city`, `pranvyra_language`, `pranvyra_preferred_name`, `pranvyra_greetings_enabled`, `pranvyra_greeting_language`, `pranvyra_greeting_volume`, `pranvyra_name_prompt_dismissed`.
- Keys in `sessionStorage`: `pranvyra_greeting_session_played`.
- Data policy: Consent-gated, zero cloud leakage, instant local wipe via `clearAllLocalData()`.

---

## 3. Backend Architectural Inventory

### 3.1 Technology Stack & Structure
- **Framework:** Python 3.11+ with FastAPI, Pydantic v2, HTTPX, Requests, Uvicorn.
- **Entry Points:** `backend/app/main.py`, `backend/app/config.py`.
- **API Routers:**
  - `/api/air-quality`: Current CPCB NAQI, 24h & 5-day forecasts, What-If simulation, quick cities, nearest CAAQMS station matching.
  - `/api/weather`: Current weather, 24h hourly projection, 5-day forecast with atmospheric dispersion interaction.
  - `/api/voice`: ElevenLabs session creation, query copilot gateway, 6-point daily briefing, IST greeting generation.
  - `/api/family-planner`: Demographic-tailored protection recommendations.
  - `/api/indoor-air`: Room audit with 4 budget categories.
  - `/api/daily-routine`: Weather-aware diurnal routine guidance.
  - `/api/green-impact`: TERI / BEE transit calculations.
  - `/api/copilot`: Gemini Copilot structured chat with domain tools.
  - `/api/community`: Hotspot reporting, RWA bulletin generator.
  - `/api/feedback`: Contact submission with 1,000-word limit validation.

### 3.2 Services & Calculation Engines
- `cpcb_aqi.py`: Pure mathematical implementation of the Central Pollution Control Board (CPCB) piecewise linear interpolation formula across 6 pollutants ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$), dominant pollutant identification, sub-index matrix, and 6 standardized NAQI categories (Good, Satisfactory, Moderate, Poor, Very Poor, Severe).
- `weather_service.py`: Open-Meteo Weather Forecast API ingestion with 15-minute in-memory caching (`WEATHER_CACHE`), WMO weather codes, and physical boundary layer dispersion analysis (thermal inversion, wind dilution, humidity, wet scavenging).
- `greeting_service.py`: Indian Standard Time (`Asia/Kolkata`) minute-boundary scheduler with text sanitization and bilingual templates.
- `gemini_service.py`: Orchestrates Google Gemini Flash model with 11 domain tools and structured JSON responses.
- `impact_calculator.py`: TERI / BEE transit factor calculator separating global $CO_2e$ from local toxic pollutants.
- `openaq.py` & `open_meteo.py`: Atmospheric telemetry ingestion and Indian city geocoding with offline baseline fallbacks.

---

## 4. Voice Intelligence Audit (PRANVYRA VOICE)

### 4.1 Current Voice Lifecycle
1. `TalkToPranvyraButton` or Header Voice icon triggers `isVoiceModalOpen = true`.
2. `VoiceModal` opens $\rightarrow$ queries `/api/voice/session`.
3. If ElevenLabs credentials are valid, returns WebSocket URL; otherwise graceful fallback to `web_speech_api`.
4. Browser microphone permission requested via `navigator.mediaDevices.getUserMedia` or `webkitSpeechRecognition`.
5. Speech recognition captures spoken query $\rightarrow$ transcript sent to `/api/voice/query`.
6. FastAPI injects active context (city, AQI, profile) $\rightarrow$ executes Gemini copilot with domain tools.
7. Text formatted with phonetic speech normalizer (CPCB $\rightarrow$ Central Pollution Control Board, PM2.5 $\rightarrow$ P-M 2.5).
8. Spoken via ElevenLabs or browser `SpeechSynthesis`.
9. 10-second delay timer fires once per session for IST time-based greeting.

### 4.2 Identified Gaps & Deficiencies
- User-facing name is currently `PRANVYRA Voice Intelligence` (must be updated to `PRANVYRA VOICE`).
- Subtitle updated to: `Conversational clean-air intelligence powered by live environmental data and Gemini reasoning.`
- Need explicit visual and audio conversational states: `Listening`, `Transcribing`, `Thinking`, `Executing tools`, `Speaking`, `Interrupted`, `Error/Retry`.
- Clear conversation transcript option should be added.
- Conversational onboarding flow should be expanded for gentle preference collection.

---

## 5. Feature Gap Analysis Matrix

| Feature Area | Current Status | Required Enhancement |
|---|---|---|
| **Voice Interface** | Working with ElevenLabs & Web Speech fallback | Rename to `PRANVYRA VOICE`, add explicit multi-state indicators, clear conversation history, conversational onboarding questions. |
| **Theme & Appearance** | Fixed dark navy theme | Add Theme & Appearance section: Light, Dark, System, Nature-inspired, custom accent color, user-uploaded background image with opacity, blur, contrast controls. |
| **Family Protection** | Demographic checklist & rules | Transform into **Family Air Guardian**: Add outdoor workers, pregnant member option, school/work/commute timings, actionable prioritized tasks with cost and evidence. |
| **Indoor Air** | Static room audit questionnaire | Transform into **Indoor Air Action Engine**: Room-by-room workflows, standard measurement schema (CO2, PM2.5, VOC, temp, humidity), Room-Check evaluation (GREEN/YELLOW/RED/UNKNOWN), CSV upload, generic HTTP/JSON adapter, optional photo upload (Gemini visual clues only labeled `VISUAL OBSERVATION`), budget tiers. |
| **Daily Routine** | 4 generic time windows | Transform into flagship **AI Daily Life Planner**: Dynamic schedule slots, AirSafe concentration-time exposure indicators ($\mu g \cdot h / m^3$), personal activity tracking (walking, running, cycling, commute), completion/skip tracking with reasons, dynamic forecast refresh. |
| **Route Planner** | Station map only | Build **Exposure-Aware Route Planner**: Real route comparison (Route A vs Route B), OSRM / Google Maps geometry sampling, environmental coverage reporting, comparative exposure indicator, uncertainty disclosures, fallback for sparse data. |
| **Sensor Connectivity** | None (manual input only) | Implement modular sensor adapter layer (Manual, CSV, Generic HTTP/JSON) prepared for future Home Assistant, MQTT, ESP32, and Balenair devices. |
| **Documentation & Compliance** | 10 docs exist | Add `IMPLEMENTATION_AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `OPEN_SOURCE_RESEARCH.md`, `FEATURE_GAP_ANALYSIS.md`, `IMPLEMENTATION_ROADMAP.md`, `OPEN_SOURCE_ATTRIBUTION.md`. |

---

## 6. Audit Conclusion

The application has a robust, clean foundation with zero test regressions. The architecture is modular and ready for incremental expansion without breaking existing API contracts or frontend components.
