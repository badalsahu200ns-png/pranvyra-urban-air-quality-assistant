# PRANVYRA VOICE — System Architecture & Conversational Engine

**Platform:** PRANVYRA (प्राणवीरा)  
**Assistant Identity:** PRANVYRA VOICE  
**Subtitle:** *Conversational clean-air intelligence powered by live environmental data and Gemini reasoning.*  
**Developer:** Badal Kumar Sahu  

---

## 1. Architectural Overview

PRANVYRA VOICE upgrades India's clean-air platform into an intuitive, voice-first clean-air intelligence assistant. It pairs Google Gemini's environmental reasoning and validated domain tools with ElevenLabs real-time speech synthesis and browser Web Speech API fallbacks.

```
       ┌──────────────────────── User Speech / Audio ────────────────────────┐
       │                                                                     │
       ▼                                                                     ▼
[Microphone In] ──► [Web Speech API / ElevenLabs STT] ──► [Live Transcriber]
                                                                     │
                                                           User Transcript Query
                                                                     │
                                                                     ▼
                                                   [FastAPI Backend Gateway]
                                                                     │
                                      ┌──────────────────────────────┴──────────────────────────────┐
                                      ▼                                                             ▼
                         [Gemini Flash Intelligence]                                     [Local Deterministic Engine]
                                      │                                                             │
                     ┌────────────────┴────────────────┐                                            │
                     ▼                                 ▼                                            │
           [Domain Tools Engine]              [CPCB NAQI Context]                                   │
           - get_air_quality                  - Real-time Sub-Index                                 │
           - get_weather                      - Dominant Pollutant                                  │
           - compare_routes                   - Meteorological Dispersion                           │
           - calculate_activity_exposure                                                            │
           - evaluate_indoor_air                                                                    │
                     │                                 │                                            │
                     └────────────────┬────────────────┘                                            │
                                      │                                                             │
                                      ▼                                                             ▼
                               [Structured JSON: Evidence, Advisory, Explanation]
                                      │
                           Phonetic Speech Formatter
                                      │
                                      ▼
               ┌──────────────────────┴──────────────────────┐
               ▼                                             ▼
  [Tier 1: ElevenLabs TTS]                       [Tier 2: Browser Web Speech API]
               │                                             │
               └──────────────────────┬──────────────────────┘
                                      │
                                      ▼
                         [Natural Spoken Audio + Waveform UI]
```

---

## 2. Conversational State Machine

PRANVYRA VOICE manages user interaction through an 11-state lifecycle:

| State | Visual Waveform Feedback | Operational Meaning |
| :--- | :--- | :--- |
| `DISCONNECTED` | Flat, dimmed lines | Microphone inactive, session idle |
| `CONNECTING` | Slow pulsing cyan waves | Initializing audio context & speech recognition |
| `LISTENING` | Active emerald waves reacting to microphone input | User is currently speaking |
| `TRANSCRIBING` | Quick amber ripples | Converting spoken audio into text stream |
| `PROCESSING` / `THINKING`| Concentric pulsing violet waves | Gemini reasoning & evaluating prompt |
| `EXECUTING_TOOLS` | Dynamic cycling dual-color waves | Backend invoking environmental domain tools |
| `SPEAKING` | High-amplitude green/cyan audio waves | Synthesized speech output playing to user |
| `INTERRUPTED` | Sharp red-orange snap to silence | User spoke while assistant was speaking; audio halts instantly |
| `MUTED` | Static yellow dash | Microphone muted by user toggle |
| `ERROR` | Static red line | Fallback triggered or permission denied |

---

## 3. Natural Interruption Mechanics (Barge-In)

Ambient assistants must allow users to speak at any moment without waiting for long audio responses to complete:

1. **Continuous Recognition:** When assistant audio is active (`SpeechEngine.getIsSpeaking() === true`), speech recognition remains primed.
2. **Audio Cancellation:** As soon as the user speaks a new word, `onresult` triggers an immediate cancel signal (`speechSynthesis.cancel()` / ElevenLabs audio pause).
3. **State Pivot:** The UI immediately shifts state to `INTERRUPTED`, drops audio output volume to 0, cancels any pending greeting timers, and begins processing the user's new query.
4. **Zero Audio Overlap:** Ensures the user never experiences competing audio layers.

---

## 4. Four-Tier Fallback Hierarchy

PRANVYRA guarantees uninterrupted uptime through four graceful degradation tiers:

1. **Tier 1 (ElevenLabs High-Fidelity Voice):** Real-time neural voice synthesis in natural Indian English and Hindi.
2. **Tier 2 (Browser Web Speech API):** Client-side `SpeechSynthesis` and `SpeechRecognition` utilizing native device neural voices (supporting `hi-IN`, `en-IN`, Odia, Bengali, Tamil).
3. **Tier 3 (Structured Text Copilot):** Visual conversational chat with tool execution cards and citations when audio hardware is unavailable.
4. **Tier 4 (Offline Rule Engine):** Pre-compiled CPCB NAQI and ISHRAE advisory templates ensuring zero blank screens.

---

## 5. Personalized IST Greetings Integration

- **Timezone Anchor:** Strictly evaluated against `Asia/Kolkata` (Indian Standard Time).
- **Time Slots:**
  - Morning: 05:00 AM – 12:00 PM
  - Afternoon: 12:01 PM – 05:00 PM
  - Evening: 05:01 PM – 10:00 PM
  - Night: 10:01 PM – 04:59 AM
- **Session Rate-Limiting:** Plays strictly once per browser session.
- **Timing:** Delayed 10 seconds post-answer so environmental advisory answers are delivered first without conversational clutter.
