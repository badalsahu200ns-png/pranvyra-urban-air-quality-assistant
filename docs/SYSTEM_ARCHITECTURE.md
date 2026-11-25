# PRANVYRA — System Architecture
## India's Personal & Community Clean-Air Intelligence Platform
**Tagline:** Breathe Better. Live Smarter.  
**Challenge:** PromptWars Virtual — Challenge 06: Urban Air Quality Assistant  
**Developer:** Badal Kumar Sahu (`badalsahu200ns@gmail.com`)

---

## 1. Architectural Overview

PRANVYRA is structured as a decoupled, multi-tier web application designed for high resilience, edge latency optimization, data transparency, and rock-solid privacy:

```
+-----------------------------------------------------------------------------------+
|                                 CLIENT TIER                                       |
|  React 18 + Vite + TypeScript + Tailwind CSS + Lucide Icons + Recharts + Leaflet |
|                                                                                   |
|  +---------------------+   +-----------------------+   +-----------------------+  |
|  | State & Storage     |   | UI Module Components  |   | Voice Intelligence    |  |
|  | (Local Consent Only)|   | (8 Specialized Views) |   | (ElevenLabs + WebSTT) |  |
|  +---------------------+   +-----------------------+   +-----------------------+  |
|                                       |                                           |
+---------------------------------------|-------------------------------------------+
                                        | HTTPS / REST (JSON) + WebSockets
+---------------------------------------v-------------------------------------------+
|                                BACKEND TIER                                       |
|                  FastAPI (Python 3.11) + Pydantic v2 + HTTPX                     |
|                                                                                   |
|  +-----------------------------------------------------------------------------+  |
|  | API Router Layer                                                            |  |
|  | /api/air-quality | /api/copilot | /api/voice | /api/routine | /api/feedback |  |
|  +-----------------------------------------------------------------------------+  |
|                                       |                                           |
|  +-----------------------------------------------------------------------------+  |
|  | Domain Services Layer                                                       |  |
|  | - CPCB Indian AQI Sub-index Calculation Engine (CPCB NAQI Standard)         |  |
|  | - Open-Meteo Air Quality & Weather Ingestion Client                         |  |
|  | - OpenAQ Station Search & Haversine GPS Nearest CAAQMS Matcher             |  |
|  | - Gemini AI Tool Orchestrator & Structured LLM Parser (8 Domain Tools)      |  |
|  | - ElevenLabs Voice Session Gateway & Speech Normalization Pipeline          |  |
|  | - Transparent Green Impact Quantification Formula Engine (TERI / BEE)       |  |
|  | - In-Memory Fast Failover Circuit Breakers (Offline & Sandbox Resilience)   |  |
|  +-----------------------------------------------------------------------------+  |
|                                       |                                           |
+---------------------------------------|-------------------------------------------+
                                        | External Secure APIs (Server-Side Only)
+---------------------------------------v-------------------------------------------+
|                              EXTERNAL PROVIDERS                                   |
|   [Open-Meteo API]       [OpenAQ API]       [Google Gemini API]   [ElevenLabs API]|
+-----------------------------------------------------------------------------------+
```

---

## 2. Voice Intelligence & 4-Tier Fallback Architecture

PRANVYRA features **PRANVYRA VOICE**, a conversational voice assistant (*"Talk to PRANVYRA"*) integrating Google Gemini Flash for reasoning and ElevenLabs Speech Engine for real-time speech interaction:

```
Browser Microphone
  --> ElevenLabs Speech Recognition / Web Speech API
    --> FastAPI Voice-Session Gateway (/api/voice/query)
      --> Existing Gemini Copilot & 8 Domain Tools
        --> Structured Evidence + Speech-Optimized Phonetic Text
          --> ElevenLabs Speech Synthesis / Local TTS
            --> Browser Audio Playback + Visual Waveform
```

### 4-Tier Fallback Hierarchy
1. **Tier 1: ElevenLabs Speech Engine** — Ultra-low latency neural speech recognition and synthesis connecting via server-issued signed URLs.
2. **Tier 2: Web Speech API** — Native browser `SpeechRecognition` (`hi-IN`/`en-IN`) and `speechSynthesis` querying the FastAPI Gemini Copilot backend.
3. **Tier 3: Gemini Copilot Text Mode** — In-panel interactive text chat when speech recognition is unsupported or microphone permission is denied.
4. **Tier 4: Clear Offline Explanation** — Deterministic client-side CPCB NAQI guidelines and local mitigations with transparent status explanations.

---

## 3. Component Breakdown

### 3.1 Frontend Architecture (React 18 + Vite + TypeScript)
- **`src/components/voice/`**:
  - `TalkToPranvyraButton.tsx`: Persistent floating action button with live pulsating glow.
  - `VoiceModal.tsx`: Complete conversational dialog supporting `DISCONNECTED`, `CONNECTING`, `LISTENING`, `PROCESSING`, `SPEAKING`, `MUTED`, and `ERROR` states, interruption detection, pre-permission reassurance, and text fallback.
  - `AudioWaveform.tsx`: HTML5 Canvas visualizer rendering state-reactive audio waveforms.
- **`src/components/modules/`**:
  - `DailyBriefingCard.tsx`: Dedicated 6-component daily air briefing card with audio read-aloud playback.
  - `OverviewDashboard.tsx`, `AirIntelligence.tsx`, `FamilyPlanner.tsx`, `IndoorAir.tsx`, `DailyRoutine.tsx`, `GreenImpact.tsx`, `AICopilot.tsx`, `CommunityAction.tsx`.
- **`src/services/`**:
  - `api.ts`: Typed REST client with offline resilience.
  - `speech.ts`: Modular SpeechEngine supporting Indian English, Hindi, and 9 regional languages.
  - `storage.ts`: Privacy-respecting local storage with zero-auth operation and one-click data wipe.

### 3.2 Backend Architecture (FastAPI + Python 3.11)
- **`app/api/voice.py`**:
  - `GET /api/voice/session`: Issues short-lived signed URLs from ElevenLabs without exposing API credentials.
  - `POST /api/voice/query`: Orchestrates conversational turns through Gemini Copilot with context awareness.
  - `GET /api/voice/briefing`: Generates 6-point personalized daily clean-air briefings in English and Hindi.
  - `POST /api/voice/tool`: Server tool execution gateway for conversational AI agents.
- **`app/services/gemini_service.py`**:
  - Encapsulates Google Gemini Flash API calls with JSON schema adherence.
  - Implements all 8 domain tools: `get_air_quality`, `get_weather`, `get_forecast`, `assess_indoor_air`, `calculate_green_impact`, `generate_daily_routine`, `generate_community_advisory`, `get_family_profile`.
  - Normalizes Indian environmental acronyms (CPCB, NAQI, PM2.5, µg/m³, N95, ₹) into phonetically fluent spoken text.
- **`app/services/openaq.py`**:
  - Ground truth CAAQMS registry.
  - Haversine distance algorithm matching user GPS coordinates to nearest Indian stations.

---

## 4. Security & Privacy Architecture
- **Zero Exposed Secrets:** Neither `GEMINI_API_KEY` nor `ELEVENLABS_API_KEY` is ever transmitted to the browser or bundled in Vite artifacts.
- **Zero Authentication Requirement:** Users directly access all features without login screens, passwords, or personal data harvesting.
- **Microphone Permission Respect:** Clear, user-friendly explanation displayed prior to browser permission prompt; explicit guidance on unblocking if denied.
