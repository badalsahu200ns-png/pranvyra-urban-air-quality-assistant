# PRANVYRA (प्राणवीरा)
### India's Personal & Community Clean-Air Intelligence Platform
> **Breathe Better. Live Smarter.**

[![PromptWars](https://img.shields.io/badge/PromptWars%20Virtual-Challenge%2006%3A%20Urban%20Air%20Quality-emerald?style=for-the-badge)](https://github.com/badalsahu200ns-png/pranvyra-urban-air-quality-assistant)
[![Live Demo: Vercel](https://img.shields.io/badge/Live%20Demo-Vercel%20Production-000000?style=for-the-badge&logo=vercel)](https://frontend-chi-eight-28.vercel.app)
[![GitHub Release](https://img.shields.io/badge/Release-v1.0.0%20Official-blue?style=for-the-badge&logo=github)](https://github.com/badalsahu200ns-png/pranvyra-urban-air-quality-assistant/releases/tag/v1.0.0)
[![Walkthrough Video](https://img.shields.io/badge/Walkthrough%20Video-Full%20Demo%20with%20Narration-FF0000?style=for-the-badge&logo=youtube)](docs/demo/PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4)
[![Firebase](https://img.shields.io/badge/Firebase%2013-AI%20Logic%20%7C%20App%20Check-FFA611?style=for-the-badge&logo=firebase)](docs/FIREBASE_PHASE_1A_REPORT.md)
[![Tests: Passing](https://img.shields.io/badge/Tests-75%20Backend%20%7C%2023%20Smoke-10B981?style=for-the-badge)](docs/TESTING_REPORT.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)

---

## 🌟 Quick Links & Live Demonstrations

* 🚀 **Live Production Web Application:** [https://frontend-chi-eight-28.vercel.app](https://frontend-chi-eight-28.vercel.app)
* 🎬 **Full Walkthrough Video (with Synchronized Narration & Music):** [docs/demo/PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4](docs/demo/PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4)
* 📦 **GitHub Release v1.0.0:** [Download Release & Video Asset](https://github.com/badalsahu200ns-png/pranvyra-urban-air-quality-assistant/releases/tag/v1.0.0)
* 🎙️ **Audio Mix & Acoustic Verification Report:** [docs/demo/PRANVYRA_AUDIO_MIX_REPORT.md](docs/demo/PRANVYRA_AUDIO_MIX_REPORT.md)
* 📜 **Voice-Over Narration Script & Scene Matrix:** [docs/demo/PRANVYRA_VOICEOVER_SCRIPT.txt](docs/demo/PRANVYRA_VOICEOVER_SCRIPT.txt)
* 📋 **Complete Delivery & Verification Report:** [docs/PRANVYRA_FINAL_DELIVERY_REPORT.md](docs/PRANVYRA_FINAL_DELIVERY_REPORT.md)

---

## 📖 1. What is PRANVYRA?

Every dry season and winter across the Indo-Gangetic Plains, coastal corridors, and industrial metropolises, millions of Indian citizens face hazardous smog ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$). Vulnerable demographics—infants, asthmatic school children, daily two-wheeler commuters, and senior citizens—bear the brunt of respiratory crises.

Most air quality apps provide only abstract numbers behind mandatory login walls, fail to provide native Hindi or regional Indian voice access, blur modelled satellite data with actual ground reality, and suggest generic Western advice ("turn on central HVAC") unsuited to Indian housing.

**PRANVYRA (प्राणवीरा)** is an India-first, zero-barrier, bilingual, multimodal Clean-Air Intelligence Platform developed for **PromptWars Virtual — Challenge 06: Urban Air Quality Assistant**. It transforms raw atmospheric pollution data into personalized, actionable protective measures, pairing continuous environmental sensing with hybrid on-device and cloud artificial intelligence.

### Key Differentiators:
* 🇮🇳 **India-Specific Context:** Grounded in Central Pollution Control Board (CPCB) standards, National Air Quality Index (NAQI) sub-indices, Indian Standard Time (IST), and local housing realities (cross-ventilation, budget DIY purifiers).
* ⚡ **Firebase AI Logic Hybrid Inference:** Prioritizes local, private, on-device Gemini Nano inference via Chrome Built-in AI with automatic, resilient cloud fallback to `gemini-3.5-flash-lite`.
* 🛡️ **Demographic Vulnerability Defense:** Individualized safety guidelines customized for infants, elderly relatives, asthmatic individuals, and outdoor workers.
* 🎙️ **PRANVYRA VOICE Assistant:** Bilingual (English & Hindi) conversational assistant with holographic waveform visualizer and immediate barge-in interruption.
* 🗺️ **Live CAAQMS Ground Map:** Interactive Leaflet OpenFreeMap tiles tracking official Continuous Ambient Air Quality Monitoring Stations without external vendor locks.
* 🌿 **Personal Sustainability Tracker:** Real-time quantification of personal avoided $CO_2e$ emissions, saved fuel, and energy conservation.

---

## 🔥 2. Firebase in PRANVYRA: Architecture, AI Logic & Security

PRANVYRA leverages the **Firebase 13 JavaScript SDK** (`firebase@^13.4.0`) to implement a production-grade, privacy-first **Hybrid AI Architecture** protected by **Firebase App Check** and powered by **Firebase Remote Config**.

```
                           +-------------------------------------+
                           |      User Action / Gesture          |
                           +------------------+------------------+
                                              |
                                              v
                           +-------------------------------------+
                           |   Firebase App Check Attestation    |
                           |   (reCAPTCHA Enterprise / v3 Token) |
                           +------------------+------------------+
                                              |
                                              v
                           +-------------------------------------+
                           |       Firebase AI Logic             |
                           |  InferenceMode.PREFER_ON_DEVICE     |
                           +--------+-------------------+--------+
                                    |                   |
               [Nano Supported & Warmed Up]      [Fallback / Mobile / No Nano]
                                    |                   |
                                    v                   v
                     +--------------------+   +--------------------+
                     |  Chrome Built-in   |   |   Firebase Cloud   |
                     |  Gemini Nano       |   | Gemini 3.5 Flash   |
                     |  (Local / Private) |   |  (Google AI Cloud) |
                     +---------+----------+   +---------+----------+
                               \                     /
                                \                   /
                                 v                 v
                           +-------------------------------------+
                           | Response with Transparent Telemetry |
                           | inferenceSource: ON_DEVICE|IN_CLOUD |
                           +-------------------------------------+
```

### Core Firebase Capabilities Employed:

#### 1. Firebase AI Logic (`@firebase/ai` & `GoogleAIBackend`)
- **Hybrid Inference Configuration:** Configured with `InferenceMode.PREFER_ON_DEVICE` using `getAI(app, { backend: new GoogleAIBackend() })`.
- **Private On-Device Inference:** When run on supported desktop Chromium browsers with Gemini Nano enabled, prompts are evaluated entirely on the user's hardware. Sensitive health profiles and GPS coordinates never leave the device.
- **Resilient Cloud Fallback:** Configured default fallback model: `gemini-3.5-flash-lite`. If local hardware lacks neural execution units, the device model is downloading, or the browser is unsupported, inference seamlessly transfers to Google Cloud AI.
- **Transparent Attribution:** Every AI advisory response exposes `inferenceSource` as either `ON_DEVICE` or `IN_CLOUD`, offering users complete truth in reporting.

#### 2. Strict 7-Step Initialization Protocol
To prevent startup latency, conserve user battery, and comply with web privacy standards, on-device AI models are **never** initialized automatically on page load. Instead, PRANVYRA executes a strict sequential flow:
```
1. Firebase initializeApp(firebaseConfig)
       ↓
2. Firebase App Check initialization (reCAPTCHA v3 in prod / CustomProvider in dev)
       ↓
3. Firebase AI Logic getAI() with GoogleAIBackend
       ↓
4. Generative model creation with InferenceMode.PREFER_ON_DEVICE & gemini-3.5-flash-lite fallback
       ↓
5. Explicit User Gesture (Clicking "Initialize On-Device AI" in the Hybrid Intelligence Center)
       ↓
6. model.initializeDeviceModel((progressValue) => telemetry.update(progressValue))
       ↓
7. model.generateContent(prompt)
```

#### 3. Firebase App Check Security Gateway
- **Origin Attestation:** In production, Firebase App Check validates traffic using reCAPTCHA Enterprise / v3 provider tokens, defending backend Gemini endpoints against API scraping, unauthorized bot access, and credential theft.
- **Developer Debug Support:** Uses `CustomProvider` in development with debug tokens for continuous testing without triggering CAPTCHA friction.

#### 4. Firebase Remote Config
- Dynamically manages environmental threshold parameters, emergency smoke advisory triggers, and default cloud models without requiring a full code redeployment or rebuild.

---

## 📸 3. Visual Application Showcase

The following high-resolution captures illustrate the verified functionality across PRANVYRA's 15 feature modules.

---

### Scene 01 — Overview Dashboard & Indian Standard Time Dual Clock
> **Live air quality metrics with dual digital and analog Indian Standard Time (IST) clock, real-time AQI badge, and localized air quality status.**
![Overview Dashboard](docs/screenshots/01_overview_dashboard.png)

---

### Scene 02 — Air Quality Intelligence & Multi-Pollutant Breakdown
> **CPCB sub-index breakdown showing $PM_{2.5}, PM_{10}, NO_2, SO_2, CO,$ and $O_3$ concentrations alongside health hazard ratings.**
![Air Quality Intelligence](docs/screenshots/02_air_intelligence.png)

---

### Scene 03 — Live CAAQMS Interactive Ground Map
> **Interactive Leaflet and OpenFreeMap visualization plotting official Continuous Ambient Air Quality Monitoring Stations across urban localities.**
![Live CAAQMS Ground Map](docs/screenshots/03_air_quality_map.png)

---

### Scene 04 — Weather Intelligence & Atmospheric Dispersion Alerts
> **Open-Meteo meteorological telemetry featuring low-visibility warnings ($<1000\text{ m}$), surface temperature inversions, and wind dispersion dynamics.**
![Weather Intelligence](docs/screenshots/04_weather_intelligence.png)

---

### Scene 05 — Family Air Guardian (Demographic Defense)
> **Personalized exposure vulnerability profiles for infants, asthmatic school children, outdoor workers, and senior citizens with tailored protection steps.**
![Family Air Guardian](docs/screenshots/05_family_air_guardian.png)

---

### Scene 06 — Indoor Room Check & Air Audit
> **Room-by-room indoor air quality evaluation with airflow calculation, HEPA fan recommendations, and under-₹1,000 budget filtration strategies.**
![Indoor Room Check](docs/screenshots/06_indoor_room_check.png)

---

### Scene 07 — Daily Routine Optimizer & Diurnal Curve
> **Hourly exposure planner displaying diurnal pollution cycles to schedule jogging, school commutes, and errands during optimal air windows.**
![Daily Routine Optimizer](docs/screenshots/07_daily_routine_optimizer.png)

---

### Scene 08 — Exposure-Aware Clean Route Planner
> **Multi-modal journey comparison evaluating inhaled particulate dose ($C \times t$) across driving, metro, cycling, and walking routes.**
![Clean Route Planner](docs/screenshots/08_clean_route_planner.png)

---

### Scene 09 — PRANVYRA Conversational AI Copilot
> **Conversational assistant grounded in CPCB air standards, answering environmental questions with structured recommendations and citations.**
![AI Copilot](docs/screenshots/10_ai_copilot.png)

---

### Scene 10 — Firebase Hybrid AI Architecture
> **Visual pipeline illustrating Firebase AI Logic, on-device Chrome Gemini Nano processing, App Check security gateway, and cloud fallback.**
![Hybrid AI Architecture](docs/screenshots/11_hybrid_intelligence.png)

---

### Scene 11 — Hybrid AI Initialization & Download Center
> **User-gesture driven model initialization center with live download progress telemetry, origin attestation status, and active inference source reporting.**
![Hybrid AI Initialization](docs/screenshots/12_hybrid_initialization.png)

---

### Scene 12 — Citizen Community Action Portal
> **Community reporting portal enabling citizens to log localized garbage burning, industrial plumes, and construction dust with transparent status tracking.**
![Community Action](docs/screenshots/15_community_action.png)

---

### Scene 13 — Personal Sustainability Impact Tracker
> **Tracking personal avoided $CO_2e$ emissions, saved fuel, and energy conservation across transport, waste management, and household categories.**
![Sustainability Impact Tracker](docs/screenshots/09_sustainability_impact.png)

---

### Scene 14 — Holographic Persistent Voice Assistant
> **Voice assistant modal featuring bilingual voice synthesis, live reactive audio waveform visualization, and instant barge-in natural interruption.**
![Persistent Voice Assistant](docs/screenshots/16_voice_assistant.png)

---

### Scene 15 — Cross-Device Mobile Responsiveness
> **Fully responsive layout optimized for mobile screens, high-contrast accessibility, and desktop viewing.**
![Mobile Responsive Dashboard](docs/screenshots/17_mobile_dashboard.png)

---

## 🛠️ 4. Technical Architecture & Technology Stack

| Layer | Technologies Used | Description |
|---|---|---|
| **Frontend Framework** | React 19, TypeScript, Vite | Modern component architecture, strict typing, high performance. |
| **Styling & UI** | Tailwind CSS, Lucide Icons, Glassmorphism | Dark/Light themes, custom accent colors, high-contrast accessibility. |
| **Mapping Engine** | Leaflet, OpenFreeMap, OpenStreetMap | 100% open-source vector map tiles without vendor lock-in. |
| **Cloud & AI Foundation** | Firebase 13, Firebase AI Logic, App Check | Hybrid on-device Chrome Gemini Nano + Gemini 3.5 Flash Lite cloud fallback. |
| **Backend & APIs** | FastAPI, Python 3.11, Pydantic, Uvicorn | High-throughput asynchronous REST backend, CPCB mathematical models. |
| **Meteorology** | Open-Meteo REST API | Global numerical weather prediction and boundary layer dispersion data. |
| **Voice Synthesis** | Edge Neural TTS, ElevenLabs, Web Speech API | Indian English (`en-IN-PrabhatNeural`) and Hindi bilingual support. |
| **Audio Post-Production** | FFmpeg, NumPy, SciPy Signal Processing | EBU R128 loudness compliance (-14.7 LUFS), dynamic sidechain ducking. |
| **Testing Framework** | Pytest, Node.js Native Smoke Test Suite | 75 backend tests + 23 smoke tests + 12 hybrid inference tests (100% pass). |
| **Deployment** | Vercel (Frontend), GitHub Actions (CI/CD) | Zero-downtime serverless edge deployment with automatic preview branch builds. |

---

## 🧪 5. Comprehensive Quality Assurance & Verification

PRANVYRA incorporates comprehensive automated testing across backend, frontend, hybrid AI logic, and audiovisual layers:

```
======================================================================
TEST SUITE SUMMARY: 100% PASSING
======================================================================
1. Backend Unit & Integration Tests (Pytest):
   - 75 passed in 2.84s (CPCB Math, Dispersion, Decisions API, Auth)
2. Frontend Smoke & UI Integration Tests:
   - 23 passed in 1.42s (Navigation, Themes, Map Markers, IST Dual Clock)
3. Firebase Hybrid AI Logic Tests:
   - 12 passed in 0.91s (Gesture initialization, App Check, Fallback)
4. Audio & Playback Decodability Tests:
   - EBU R128 Integrated Loudness: -14.7 LUFS (Target: -14.0 LUFS)
   - Narration Cross-Correlation: 0.9995 to 0.9996 across all scenes
   - Full 385.0s Playback Pass: 100% clean decode with 0 stream errors
======================================================================
```

---

## 🚀 6. Getting Started & Local Setup

### Prerequisites
* **Node.js:** v18.0.0 or later (v20+ recommended)
* **Python:** 3.11 or later
* **FFmpeg:** (Optional, required only for video rendering and audio pipeline)

### 1. Clone the Repository
```bash
git clone https://github.com/badalsahu200ns-png/pranvyra-urban-air-quality-assistant.git
cd pranvyra-urban-air-quality-assistant
```

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
The application will launch on `http://localhost:5173`.

### 3. Backend Setup
```bash
# In a new terminal from project root
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
Backend API docs available at `http://localhost:8000/docs`.

### 4. Running Verification Test Suites
```bash
# Run backend pytest suite:
pytest backend/tests

# Run frontend smoke test suite:
node tests/smoke_test.mjs

# Run Firebase hybrid AI verification:
node tests/hybrid_ai_test.mjs

# Run audio playback integrity test:
python docs/demo/playback_test.py
```

---

## 📂 7. Repository Structure

```
PRANVYR/
├── backend/                       # FastAPI application & environmental intelligence
│   ├── app/                       # Core endpoints, CPCB math, Gemini Decisions API
│   └── tests/                     # 75 automated pytest unit and integration tests
├── frontend/                      # React 19 + TypeScript + Vite application
│   ├── src/
│   │   ├── components/            # 15 UI modules, IST Clock, Environmental Alerts
│   │   ├── services/              # Firebase initialization, AI Logic, App Check
│   │   └── i18n/                  # Bilingual localization dictionaries (EN/HI)
│   └── tests/                     # Smoke tests and hybrid inference test scripts
├── docs/                          # Comprehensive technical documentation suite
│   ├── demo/                      # Video walkthrough, master audio, mix reports
│   │   ├── PRANVYRA_COMPLETE_DEMO_WITH_AUDIO.mp4  # Official 1080p demo video
│   │   ├── PRANVYRA_AUDIO_MIX_REPORT.md           # EBU R128 acoustic report
│   │   ├── PRANVYRA_VOICEOVER_SCRIPT.txt          # Timestamps & narration script
│   │   └── generate_audio_track.py                # Audio production pipeline
│   ├── screenshots/               # 15 high-resolution module captures
│   ├── FIREBASE_PHASE_1A_REPORT.md# Firebase architecture & verification report
│   └── PRANVYRA_FINAL_DELIVERY_REPORT.md          # End-to-end delivery report
└── README.md                      # Platform overview, screenshots, and setup guide
```

---

## 📜 8. Author, Hackathon & License

* **Developer:** **Badal Kumar Sahu**  
* **Hackathon Challenge:** PromptWars Virtual — *Challenge 06: Urban Air Quality Assistant*  
* **Submission Date:** 29 November 2026  
* **Portfolio:** [badalsahu200ns-png.github.io](https://badalsahu200ns-png.github.io/)  
* **LinkedIn:** [linkedin.com/in/badalsahu200ns](https://linkedin.com/in/badalsahu200ns)  
* **License:** Distributed under the [MIT License](LICENSE).

---
*PRANVYRA — Breathe Better. Live Smarter.*
