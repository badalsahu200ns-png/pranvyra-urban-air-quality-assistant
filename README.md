# PRANVYRA (प्राणवीरा)
### India's Personal & Community Clean-Air Intelligence Platform
> **Breathe Better. Live Smarter.**

[![PromptWars](https://img.shields.io/badge/PromptWars%20Virtual-Challenge%2006%3A%20Urban%20Air%20Quality-emerald?style=flat-square)](https://github.com)
[![Live Demo: Vercel](https://img.shields.io/badge/Live%20Demo-Vercel%20Production-000000?style=flat-square&logo=vercel)](https://frontend-chi-eight-28.vercel.app)
[![Walkthrough Video: Synchronized Audio](https://img.shields.io/badge/Walkthrough%20Video-Full%20Demo%20with%20Narration-FF0000?style=flat-square&logo=youtube)](docs/demo/PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![Tests: 75 Backend + 23 Smoke](https://img.shields.io/badge/Tests-All%20Passing-10B981?style=flat-square)](docs/TESTING_REPORT.md)
[![Firebase AI Logic: Hybrid Inference](https://img.shields.io/badge/Firebase%20AI%20Logic-Hybrid%20On--Device%20%2B%20Cloud-FFA611?style=flat-square&logo=firebase)](docs/FIREBASE_HYBRID_INFERENCE_SPECIFICATION.md)
[![Voice: PRANVYRA VOICE](https://img.shields.io/badge/Voice-PRANVYRA%20VOICE-8B5CF6?style=flat-square)](docs/VOICE_ARCHITECTURE.md)
[![Weather: Open--Meteo](https://img.shields.io/badge/Weather-Live%20Intelligence-F59E0B?style=flat-square)](docs/WEATHER_INTEGRATION.md)
[![Bilingual: EN/HI](https://img.shields.io/badge/Languages-English%20%7C%20%E0%A4%B9%E0%A4%BF%E0%A4%82%E0%A4%A6%E0%A4%80-38BDF8?style=flat-square)](src/i18n)

---

### 🌐 Live Production Application & Official Demo Video
- **Live Production App (Vercel):** [https://frontend-chi-eight-28.vercel.app](https://frontend-chi-eight-28.vercel.app)
- **Official Walkthrough Demo Video (with Synchronized Voice-Over & Music):** [docs/demo/PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4](docs/demo/PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4)
- **Audio Mix & Acoustic Verification Report:** [docs/demo/PRANVYRA_AUDIO_MIX_REPORT.md](docs/demo/PRANVYRA_AUDIO_MIX_REPORT.md)
- **Voice-Over Narration Script:** [docs/demo/PRANVYRA_VOICEOVER_SCRIPT.txt](docs/demo/PRANVYRA_VOICEOVER_SCRIPT.txt)
- **Product Completion & Verification Delivery Report:** [docs/PRANVYRA_FINAL_DELIVERY_REPORT.md](docs/PRANVYRA_FINAL_DELIVERY_REPORT.md)

---

## 1. Overview & Problem Statement
Every dry season and winter across the Indo-Gangetic Plains, coastal corridors, and industrial metros, millions of Indian citizens face hazardous smog ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$). Vulnerable groups (infants, asthmatic school children, two-wheeler commuters, and senior citizens) bear the brunt of respiratory crises.

Most air quality apps provide only abstract numbers behind mandatory login walls, fail to provide native Hindi or regional Indian voice access, blur modelled data with ground reality, and suggest generic Western advice ("turn on central HVAC") unsuited to Indian housing.

**PRANVYRA** is an India-first, zero-barrier, bilingual, multimodal Clean-Air Intelligence Platform developed for **PromptWars Virtual — Challenge 06: Urban Air Quality Assistant** by solo developer **Badal Kumar Sahu**. It features **PRANVYRA VOICE**, a conversational clean-air assistant integrating **ElevenLabs Speech Engine** with **Google Gemini Flash** domain reasoning and structured **Google Gemini Decisions API** evaluations.

---

## 2. Key Capabilities & Modules

1. **PRANVYRA VOICE (Conversational Clean-Air Intelligence):**
   - Natural conversational turn-taking, multi-state visual indicator (`LISTENING`, `TRANSCRIBING`, `THINKING`, `EXECUTING_TOOLS`, `SPEAKING`, `INTERRUPTED`, `MUTED`), and immediate natural barge-in interruption.
   - User-initiated only with zero always-listening wake words via floating **"Talk to PRANVYRA"** trigger button.
   - Futuristic holographic AI intelligence core (`VoiceCoreVisual`): luminous circular sphere, concentric rotating glass orbital rings, and sound-reactive waveform lattice.
   - Four-tier fallback hierarchy: Tier 1 (ElevenLabs Speech Engine) $\rightarrow$ Tier 2 (Web Speech API with native Indian dialects) $\rightarrow$ Tier 3 (Gemini Copilot Text Mode) $\rightarrow$ Tier 4 (Deterministic CPCB advisory engine).
   - Zero-leak credential security: signed WebSockets generated server-side; zero API keys exposed in browser bundles.

2. **Personal Sustainability Impact Tracker:**
   - Subtitle: *Quantify personal carbon reductions, fuel savings, and clean habits with transparent benchmarks.*
   - 7 Dashboard Sections: Sustainability Overview, Sustainability Action Simulator, Personal Action Tracker, Environmental Impact Analytics, Evidence and Verification Centre, Sustainability Goals, and Methodology & Emission Factors Registry.
   - 5 Action Categories with distinct formulas: `TRANSPORT` (3-person carpool with 1/N occupancy allocation, metro, e-bus, walking/cycling zero tailpipe, EV commuter), `WASTE MANAGEMENT` (zero leaf/trash burning, kitchen composting with IPCC methane avoidance, segregation), `HOUSEHOLD ENERGY` (AC at 26°C with BEE 6% rule, LED transition, standby power cut-off with CEA 0.71 kg CO2e/kWh grid baseline), `WATER CONSERVATION` (rainwater harvesting, leak repair, pumping energy avoidance), and `GREEN HABITS` (native tree care, community cleanliness).
   - Non-mixed independent reporting: $CO_2e$ avoided, fuel saved (L), electricity saved (kWh), money saved (₹ INR), $PM_{2.5}$ avoided (g), $NO_x$ avoided (g), methane avoided (kg), and water preserved (L).
   - Action lifecycle tracking: `SIMULATED` $\rightarrow$ `COMMITTED` $\rightarrow$ `USER_REPORTED_COMPLETED` $\rightarrow$ `EVIDENCE_ATTACHED` $\rightarrow$ `VERIFIED`.

3. **Google Gemini Decisions API (`gemini-decision-1`):**
   - Structured decision engine using `google-genai` Python SDK for bounded classification with explicit confidence thresholding (returns `UNKNOWN` or `REVIEW_REQUIRED` when uncertain).
   - 4 Bounded Use Cases:
     1. Community citizen hazard report classification (open waste burning, industrial smoke, road/construction dust, fireworks).
     2. Sustainability action classification into the 5 core categories.
     3. Evidence completeness scoring (0.0 to 1.0) and automated Zero-PII privacy audit.
     4. Conversational voice query intent and urgency classification with optional audio payload support.

2. **Theme & Appearance Customisation:**
   - Light, Dark, System, and Nature-inspired themes with customizable accent colors (Emerald, Cyan, Teal, Amber, Purple).
   - User-uploaded background image with client-side preview, validation (<4MB), automatic canvas compression, opacity slider (0.05–1.0), blur slider (0–20px), and high contrast text mode.
   - 100% private: stored strictly in browser `localStorage` with zero external transmission.

3. **Family Air Guardian:**
   - Subtitle: *Household-aware air quality guidance and daily protection actions.*
   - Demographic vulnerability modeling for infants, school children, healthy adults, senior citizens, respiratory/asthma conditions, pregnant members, household pets, and outdoor workers.
   - Routine parameters (two-wheeler/car/transit commute, cooking style with/without exhaust, ventilation timing, incense/coils, budget tier).
   - Prioritized action cards specifying effort, cost, applies-to, timing window, evidence source, and non-clinical limitations.

4. **Indoor Air Action Engine & Sensor Intelligence:**
   - Subtitle: *Understand your home, identify likely pollution sources and take practical action.*
   - Standard measurement schema (`co2_ppm`, `pm25_ugm3`, `pm10_ugm3`, `temperature_c`, `relative_humidity_pct`, `voc_index`).
   - Calibrated Room-Check 4-tier evaluation (`GREEN`, `YELLOW`, `RED`, `UNKNOWN`). Strict rule: unmeasured parameters are evaluated as `UNKNOWN`, never assumed clean.
   - Multi-method input adapters: Manual entry, CSV file upload parser, generic HTTP/JSON REST sensor ingestion (`POST /api/indoor-air/sensor-reading`), and photo visual observation.
   - Budget-segmented solutions: Immediate, Free (₹0 wet mopping), Low-Cost (<₹500 silicone sweeps), and Equipment (HEPA H13, exhaust fans).

5. **Flagship AI Daily Life Planner & Personal Exposure Intelligence:**
   - Diurnal atmospheric boundary layer synchronization: 6 dynamic schedule slots (06:00, 07:00, 08:30, 13:00, 17:00, 21:00).
   - AirSafe physical concentration-time model: $E = C \times t \ (\mu g \cdot h / m^3)$ with minute-ventilation activity multipliers ($V_E$).
   - Action tracking: Mark complete, skip with context reasons, reschedule, and daily progress bar.

6. **Exposure-Aware Clean Route Planner:**
   - Direct arterial highway (Route A) vs Green/Secondary bypass (Route B).
   - Spatial station buffer sampling, distance to nearest active CAAQMS stations, and telemetry freshness.
   - Comparative exposure indicator ($C \times t$ in $\mu g \cdot h / m^3$), data coverage percentage, and uncertainty ratings.
   - Truthful environmental science fallback: flags sparse coverage and defers recommendations when active stations are absent.

7. **My Daily Clean-Air Briefing:**
   - Dedicated 6-point personalized air intelligence summary on the Overview Dashboard.
   - 1. Current Conditions, 2. Dominant Pollutant, 3. Outdoor Window, 4. Family Precautions, 5. Indoor Ventilation, 6. Sustainable Action.
   - One-tap audio read-aloud playback in English and Hindi.

8. **Air Intelligence Dashboard & GPS Station Discovery:**
   - Real-time CPCB National Air Quality Index (NAQI) calculation using authentic sub-index piecewise interpolation.
   - Multi-pollutant breakdown ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$) and meteorological vectors.
   - Interactive Leaflet map displaying city center and nearby CAAQMS stations.
   - Browser Geolocation trigger automatically discovering nearest CAAQMS station via Haversine distance.
   - 24-hour diurnal trend, 5-day forecast projections, and scientific What-If Scenario Simulator.

9. **Live Temperature & Weather Intelligence:**
   - Real-time weather ingestion via Open-Meteo Forecast API with 15-minute caching.
   - Correlates thermal inversion, solar convective lift, wind velocity, humidity, and rain washout with ground-level particulate pollution.
   - Gemini Copilot Domain Tools: `get_current_weather`, `get_hourly_weather`, `get_weather_forecast`.

10. **Green Impact Simulator:**
    - Quantifies personal carbon savings ($CO_2e$ avoided), fuel saved (Liters), and monetary savings (₹) using verified TERI / BEE benchmarks.
    - Explicitly isolates global greenhouse gases from local toxic air pollutants ($PM_{2.5}, NO_2$).

11. **Community Air Action & Contact System:**
    - Citizen reporting for suspected waste burning hotspots with photo upload preview, clearly labelled `UNVERIFIED`.
    - One-click Resident Welfare Association (RWA) WhatsApp advisory bulletin generator.
    - Direct contact and feedback modal routing to developer **Badal Kumar Sahu** (`badalsahu200ns@gmail.com`).

---

## 3. Technology Stack

- **Frontend:**
  - React 18
  - Vite 5
  - TypeScript
  - Tailwind CSS
  - Lucide React
  - Recharts
  - Leaflet & OpenStreetMap
  - ElevenLabs React SDK (`@elevenlabs/react`)
- **Backend:**
  - Python 3.11+
  - FastAPI
  - Pydantic v2
  - HTTPX & Requests
  - Python-dotenv
- **AI & Speech Providers:**
  - Google Gemini API (Gemini 2.5 Flash / Gemini 1.5 Flash)
  - ElevenLabs Speech Engine (Conversational AI & Speech Synthesis)
  - CPCB National Air Quality Index (NAQI) Standards
  - Open-Meteo Air Quality & Weather API
  - OpenAQ / SPCB Station Registry

---

## 4. Getting Started & Local Development

### 4.1 Prerequisites
- Python 3.11+
- Node.js v18+ & npm

### 4.2 Backend Setup
```bash
cd backend

# Create virtual environment (optional)
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
# Copy .env.example to .env and configure GEMINI_API_KEY and ELEVENLABS_API_KEY
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Backend API will be live at `http://localhost:8000`. Swagger API docs available at `http://localhost:8000/docs`.

### 4.3 Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```
Frontend web application will be live at `http://localhost:5173`.

---

## 5. Automated Testing Suite

PRANVYRA includes a complete automated testing suite covering all mandatory acceptance criteria:

```bash
# Run 29 Backend Unit Tests (CPCB Math, Room-Check, AirSafe Exposure, Routes, Weather, IST Greetings)
python -m unittest discover -s backend/tests -p "test_*.py" -v

# Run 18 Frontend Automated Smoke Tests (Theme, Family Guardian, Room-Check, AirSafe, Routes, Zero Secrets)
node frontend/tests/smoke_test.mjs

# Build Frontend Production Bundle
npm --prefix frontend run build
```

**Verification Results:**
- **29/29 Backend Unit Tests Passed** (0.065s execution time).
- **18/18 Frontend Automated Tests Passed** (0.420s execution time).
- **0 Leaked Secrets / API Keys in Client Bundles**.
- **Zero Authentication Walls:** 100% Instant Access.

---

## 6. Complete Documentation Suite

Detailed architecture and engineering guides are available in the `docs/` directory:
- [VOICE_ARCHITECTURE.md](file:///d:/PRANVYR/docs/VOICE_ARCHITECTURE.md) — PRANVYRA VOICE architecture, 11 conversational states, barge-in interruption, and 4-tier fallback hierarchy.
- [FAMILY_AIR_GUARDIAN.md](file:///d:/PRANVYR/docs/FAMILY_AIR_GUARDIAN.md) — Household demographic vulnerability modeling, routine parameters, action prioritization, and scientific evidence citations.
- [INDOOR_AIR_INTELLIGENCE.md](file:///d:/PRANVYR/docs/INDOOR_AIR_INTELLIGENCE.md) — Standard measurement schema, Room-Check 4-tier methodology, unmeasured as UNKNOWN rule, and budget solutions.
- [DAILY_PLANNER.md](file:///d:/PRANVYR/docs/DAILY_PLANNER.md) — Atmospheric boundary layer dynamics, 6 dynamic schedule slots, AirSafe concentration-time ($C \times t$) exposure indicators, and action tracking.
- [ROUTE_EXPOSURE_METHODOLOGY.md](file:///d:/PRANVYR/docs/ROUTE_EXPOSURE_METHODOLOGY.md) — Exposure-Aware Clean Route Planner, spatial buffer station sampling, and sparse coverage disclosures.
- [TESTING_REPORT.md](file:///d:/PRANVYR/docs/TESTING_REPORT.md) — Comprehensive verification report of all 29 backend tests and 18 frontend smoke tests.
- [OPEN_SOURCE_ATTRIBUTION.md](file:///d:/PRANVYR/docs/OPEN_SOURCE_ATTRIBUTION.md) — Attribution and architectural analysis of referenced open-source projects.
- [WEATHER_INTEGRATION.md](file:///d:/PRANVYR/docs/WEATHER_INTEGRATION.md) — Live temperature and weather intelligence architecture, Open-Meteo ingestion, and atmospheric dispersion physics.
- [PERSONALIZED_GREETING_DESIGN.md](file:///d:/PRANVYR/docs/PERSONALIZED_GREETING_DESIGN.md) — IST minute boundary schedule, preferred name privacy, and single-session rate limit.
- [PRODUCT_REQUIREMENTS.md](file:///d:/PRANVYR/docs/PRODUCT_REQUIREMENTS.md) — Product specifications, personas, and feature matrix.
- [SYSTEM_ARCHITECTURE.md](file:///d:/PRANVYR/docs/SYSTEM_ARCHITECTURE.md) — End-to-end component breakdown and data flows.
- [API_INTEGRATION.md](file:///d:/PRANVYR/docs/API_INTEGRATION.md) — CPCB math, external endpoints, and schemas.
- [AI_AGENT_DESIGN.md](file:///d:/PRANVYR/docs/AI_AGENT_DESIGN.md) — Domain tools, Gemini system prompts, and structured JSON parsing.
- [TESTING_STRATEGY.md](file:///d:/PRANVYR/docs/TESTING_STRATEGY.md) — Acceptance criteria, test matrices, and execution logs.
- [DEPLOYMENT_GUIDE.md](file:///d:/PRANVYR/docs/DEPLOYMENT_GUIDE.md) — Cloud deployment guide (Render, Railway, Vercel, Netlify).
- [HACKATHON_DEMO_SCRIPT.md](file:///d:/PRANVYR/docs/HACKATHON_DEMO_SCRIPT.md) — Demonstration script with exact timestamps and voiceover.
- [PRANVYRA_FINAL_DELIVERY_REPORT.md](file:///d:/PRANVYR/docs/PRANVYRA_FINAL_DELIVERY_REPORT.md) — Final product completion, test matrix, and Vercel release verification report.
- [PRANVYRA_AUDIO_MIX_REPORT.md](file:///d:/PRANVYR/docs/demo/PRANVYRA_AUDIO_MIX_REPORT.md) — Voice-over cross-correlation, EBU R128 loudness metrics, and dynamic ducking certification.

---

## 7. Creator & Contact Information

**Developer:** Badal Kumar Sahu  
**Challenge:** PromptWars Virtual — Challenge 06: Urban Air Quality Assistant  
**Email:** [badalsahu200ns@gmail.com](mailto:badalsahu200ns@gmail.com)  
**Portfolio:** [badalsahu200ns-png.github.io](https://badalsahu200ns-png.github.io/)  
**LinkedIn:** [linkedin.com/in/badalsahu200ns](https://linkedin.com/in/badalsahu200ns)  

All feedback submitted via the platform's Contact modal is directly logged and routed to `badalsahu200ns@gmail.com`.
