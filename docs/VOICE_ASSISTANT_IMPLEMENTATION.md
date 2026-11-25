# PRANVYRA — Voice Assistant Implementation Architecture

## 1. Executive Summary & Design Mission

**PRANVYRA (प्राणवीरा)** — *Breathe Better. Live Smarter.*  
Developer: **Badal Kumar Sahu** (`badalsahu200ns@gmail.com`)  
Hackathon: **PromptWars Virtual — Challenge 06: Urban Air Quality Assistant**

PRANVYRA has been enhanced with a production-grade, voice-first clean-air intelligence layer providing natural conversational interaction purpose-built for Indian urban environmental defense.

### Core Architectural Principle
**Google Gemini Flash continues to serve as the unified brain and domain reasoning engine.** ElevenLabs Speech Engine provides real-time speech recognition (STT), speech synthesis (TTS), conversational turn-taking, and interruption detection. The system never deploys an independent voice LLM that bypasses Gemini's verified environmental data pipelines or CPCB compliance frameworks.

---

## 2. End-to-End Voice Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as Indian Family / User
    participant Mic as Browser Microphone
    participant UI as React UI (Talk to PRANVYRA)
    participant Gateway as FastAPI Gateway (/api/voice)
    participant Eleven as ElevenLabs Speech Engine
    participant Gemini as Google Gemini Flash Copilot
    participant Tools as 8 CPCB Domain Tools
    participant Audio as Browser Audio / Speaker

    User->>UI: Tap "Talk to PRANVYRA"
    UI->>Gateway: POST /api/voice/session
    Gateway->>Eleven: GET /v1/convai/conversation/get_signed_url
    Eleven-->>Gateway: Short-lived Signed WebSocket URL
    Gateway-->>UI: Return Signed URL (No API keys exposed)
    
    User->>Mic: "Is it safe for my child to play outdoors in Bhubaneswar?"
    Mic->>UI: Audio Stream
    UI->>Eleven: Real-time Audio Stream (WebSocket)
    Eleven->>UI: Live Transcription Bubble
    
    UI->>Gateway: POST /api/voice/query (Transcript + Active State)
    Note over Gateway: Injects City, NAQI, Dominant Pollutant, Family Profile, Room Audit
    Gateway->>Gemini: Prompt + 8 Deterministic Tools Data
    Gemini->>Tools: get_air_quality, get_weather, get_forecast
    Tools-->>Gemini: Ground-Truth Telemetry (CPCB Measured / Modelled)
    Gemini-->>Gateway: Structured JSON Response
    
    Gateway->>Gateway: format_speech_friendly_text (CPCB -> Central Pollution Control Board)
    Gateway-->>UI: VoiceQueryResponse (Spoken Text + Evidence)
    UI->>Eleven: Synthesize Audio Stream
    Eleven-->>Audio: Natural Indian English / Hindi Speech
    Audio-->>User: Spoken Answer + Visual Evidence Display

    Note over User,Audio: Interruption Detection: User speaks mid-playback -> Audio halts instantly
```

---

## 3. Four-Tier Fallback Hierarchy

To guarantee 100% resilience across all network environments, Indian mobile networks, and isolated sandbox deployments, PRANVYRA implements a deterministic four-tier fallback chain:

| Tier | Service | Trigger Condition | Behavior & User Experience |
| :--- | :--- | :--- | :--- |
| **Tier 1** | **ElevenLabs Speech Engine** | Live internet, valid server credentials, supported browser | Ultra-low latency, real-time streaming speech recognition, neural Indian English & Hindi voice, native interruption detection. |
| **Tier 2** | **Web Speech API** | ElevenLabs endpoint offline, sandbox network isolation, or quota ceiling | Client-side `SpeechRecognition` (STT with `hi-IN`/`en-IN`) + `speechSynthesis` (TTS with local Indian voices) executing queries against FastAPI Gemini gateway. |
| **Tier 3** | **Gemini Copilot Text Mode** | Browser speech recognition unsupported or microphone permission denied | Seamless automatic switch to interactive text copilot inside the voice panel with pre-filled sample prompt chips. |
| **Tier 4** | **Clear Offline Explanation** | Complete network disconnection / backend offline | Transparent status banner explaining offline state; instant fallback to deterministic client-side CPCB NAQI lookups and hygiene rules. |

---

## 4. Voice Session Security & Credential Isolation

1. **Zero Client Secrets:** Neither `ELEVENLABS_API_KEY` nor `GEMINI_API_KEY` is ever bundled into Vite client scripts or client-side environment variables.
2. **Ephemeral Signed URLs:** Voice sessions are initialized via server-side generation of short-lived signed URLs (`wss://api.elevenlabs.io/v1/convai/...&token=...`) with a strict 15-minute expiration window.
3. **Session Rate Limiting:** Gateway enforces max session duration (600s) and request pacing to prevent voice endpoint abuse.
4. **Zero Forced Authentication:** Consistent with PRANVYRA's core mission, voice intelligence requires zero login, signup, passwords, or personal identity collection.

---

## 5. Conversational Turn-Taking & Interruption Management

- **Conversational States:**
  - `DISCONNECTED`: Assistant idle, microphone sleeping.
  - `CONNECTING`: Establishing secure gateway handshake and audio context.
  - `LISTENING`: Actively receiving speech with live waveform visualization.
  - `PROCESSING`: Transmitting transcription to Gemini Copilot and executing domain tools.
  - `SPEAKING`: Streaming spoken response through audio output with cyan soundwaves.
  - `MUTED`: User manually muted audio input.
  - `ERROR`: Informative diagnostic state with actionable recovery guidance.
- **Interruption Detection:** When the user begins speaking while the assistant is speaking (`isSpeaking === true`), the client triggers `speechEngine.stopSpeaking()` within <50ms and instantly pivots to `LISTENING`.

---

## 6. Multilingual Speech & Indian Terminology Pronunciation

### Dialect Support
- **Primary Languages:** Hindi (`hi-IN`) and Indian English (`en-IN`).
- **Hinglish:** Natural understanding of mixed colloquial speech (e.g., *"Kya aaj subah bachhe park mein khel sakte hain?"*).
- **Regional Languages:** Pre-configured mapping and voice detection for **Odia (`or-IN`)**, **Bengali (`bn-IN`)**, **Tamil (`ta-IN`)**, **Telugu (`te-IN`)**, **Marathi (`mr-IN`)**, **Gujarati (`gu-IN`)**, **Kannada (`kn-IN`)**, **Malayalam (`ml-IN`)**, and **Punjabi (`pa-IN`)**.

### Phonetic Pre-Processing Engine (`format_speech_friendly_text`)
Raw markdown symbols and cryptic environmental acronyms are sanitized prior to TTS synthesis:
- `CPCB` $\rightarrow$ *"Central Pollution Control Board"* / *"केंद्रीय प्रदूषण नियंत्रण बोर्ड"*
- `NAQI` $\rightarrow$ *"National Air Quality Index"* / *"राष्ट्रीय वायु गुणवत्ता सूचकांक"*
- `PM2.5` $\rightarrow$ *"P-M 2.5"* / *"पीएम 2.5"*
- `µg/m³` $\rightarrow$ *"micrograms per cubic meter"* / *"माइक्रोग्राम प्रति घन मीटर"*
- `N95` $\rightarrow$ *"N-95"* / *"एन 95"*
- `₹` $\rightarrow$ *"Rupees "* / *"रुपये "*
- Markdown asterisks (`**bold**`), bullet dashes, and hash symbols are removed so synthesized audio flows naturally without auditory glitches.

---

## 7. Context Awareness & Active Application State Injection

Every spoken query transmits the complete, consented application state to the backend:
```json
{
  "transcript": "What should my family do right now?",
  "language": "en",
  "context_location": "Bhubaneswar",
  "context_aqi": 142,
  "context_category": "Moderate",
  "context_dominant_pollutant": "PM2.5",
  "context_profile": {
    "infants": true,
    "senior_citizens": true,
    "two_wheeler_commute": true
  },
  "context_room_audit": { "room_type": "living_room" }
}
```
This empowers Gemini to reply with precise, personalized intelligence:
*"In Bhubaneswar today, with the AQI at 142 and PM2.5 dominant, your infant and senior parents should avoid early morning walks before 8:30 AM. Because you commute on a two-wheeler, wear an authenticated N-95 respirator on arterial roads."*

---

## 8. "My Daily Clean-Air Briefing"

Located prominently on the Overview Dashboard, this dedicated card provides a comprehensive 6-point intelligence summary:
1. **Current Local Air Conditions:** Live AQI, category, temperature, and wind speed.
2. **Dominant Pollutant Concern:** Health risks associated with the primary criteria toxin (e.g. PM2.5, NO2).
3. **Recommended Outdoor Activity Window:** Calculated solar mixing window (e.g., 12:30 PM – 4:00 PM).
4. **Family Precautions:** Protection rules for infants, school kids, and seniors.
5. **Indoor Ventilation Guidance:** Actionable advice on wet mopping vs dry sweeping and exhaust timing.
6. **Practical Sustainable Action:** One immediate step (metro transit, carpooling) with quantified fuel and carbon savings.

Users can tap **"Listen to Briefing" / "दैनिक ब्रीफिंग सुनें"** for a full spoken narration in English or Hindi.

---

## 9. Verification & Acceptance Testing

- **Backend Tests:** 19/19 passing in `backend/tests/test_api.py`.
- **Frontend Tests:** 10/10 passing in `frontend/tests/smoke_test.mjs`.
- **Secret Scan:** Verified 0 leaked credentials in client bundles.
- **Production Build:** `npm run build` succeeds cleanly.
