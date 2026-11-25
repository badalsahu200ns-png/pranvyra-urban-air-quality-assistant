# PRANVYRA — AI Agent Design
## Conversational Clean-Air Intelligence with Google Gemini & ElevenLabs
**Tagline:** Breathe Better. Live Smarter.  
**Developer:** Badal Kumar Sahu (`badalsahu200ns@gmail.com`)

---

## 1. Unified Agent Architecture

PRANVYRA combines **Google Gemini Flash** for reasoning and domain tool execution with **ElevenLabs Speech Engine** for real-time speech recognition (STT) and voice synthesis (TTS):

```
       +---------------------------------------------+
       |             User Speech / Prompt            |
       |  (e.g., "Is it safe for my child to play?") |
       +---------------------------------------------+
                              |
                              v
       +---------------------------------------------+
       |     ElevenLabs Speech Recognition / Web STT |
       |     Real-time transcription + Interruption  |
       +---------------------------------------------+
                              |
                              v
       +---------------------------------------------+
       |         FastAPI Voice-Session Gateway       |
       |  Injects active city, NAQI, profile, audit  |
       +---------------------------------------------+
                              |
                              v
       +---------------------------------------------+
       |           Gemini Flash Engine               |
       |  System Prompt + Function Calling Tools     |
       +---------------------------------------------+
               |                             ^
               | Calls Tool                  | Returns Payload
               v                             |
  +-----------------------------------------------+
  | Tools Execution Layer (8 Deterministic Tools):|
  | 1. get_air_quality(location)                  |
  | 2. get_weather(location)                      |
  | 3. get_forecast(location)                     |
  | 4. assess_indoor_air(room, budget_tier)       |
  | 5. calculate_green_impact(action, distance)   |
  | 6. generate_daily_routine(city, aqi)          |
  | 7. generate_community_advisory(locality)      |
  | 8. get_family_profile(consented_state)        |
  +-----------------------------------------------+
                              |
                              v
       +---------------------------------------------+
       |         Structured Response Parsing         |
       |  Summary, Evidence, Recommendations,        |
       |  Medical Disclaimers, Data Provenance       |
       +---------------------------------------------+
                              |
                              v
       +---------------------------------------------+
       |     Phonetic Speech Normalization Engine    |
       |  CPCB -> Central Pollution Control Board    |
       |  PM2.5 -> P-M 2.5; NAQI -> National AQI     |
       +---------------------------------------------+
                              |
                              v
       +---------------------------------------------+
       |     ElevenLabs TTS / Web Speech Playback    |
       |  Audio output with live waveform visualizer |
       +---------------------------------------------+
```

---

## 2. Tools & Function Calling Definitions

The agent executes deterministic domain tools:
1. `get_air_quality(location: str)`: Fetches live CPCB-calculated AQI, sub-index values, and pollutant metrics ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$).
2. `get_weather(location: str)` / `get_current_weather(location: str)`: Retrieves temperature, apparent temperature (feels like), relative humidity, wind speed & direction, precipitation probability, and boundary layer dispersion commentary.
3. `get_hourly_weather(location: str)`: Retrieves 24-hour hour-by-hour temperature, rain probability, and wind metrics.
4. `get_weather_forecast(location: str)`: Retrieves 5-day multi-day outlook with min/max temperatures and precipitation chances.
5. `get_forecast(location: str)`: Retrieves 24-hour diurnal trend and 5-day projections based on atmospheric dispersion models.
6. `assess_indoor_air(room: str, budget_tier: str)`: Provides room-by-room audit and budget-bracketed mitigations.
7. `calculate_green_impact(action: str, distance_km: float)`: Quantifies avoided $CO_2e$, fuel liters saved, and monetary savings (₹).
8. `generate_daily_routine(city: str, aqi: int)`: Calculates optimal exercise windows and diurnal risk schedules.
9. `generate_community_advisory(locality: str, concern: str)`: Generates unexaggerated WhatsApp notices for RWAs.
10. `get_family_profile(consented_state: dict)`: Evaluates demographic vulnerabilities for tailored advice.

---

## 3. Phonetic Speech Normalization & Pronunciation Pipeline

Raw environmental data contains acronyms that trip standard speech engines. The `format_speech_friendly_text` pipeline sanitizes text before TTS synthesis:
- **Acronyms:** CPCB $\rightarrow$ *"Central Pollution Control Board"*, NAQI $\rightarrow$ *"National Air Quality Index"*, PM2.5 $\rightarrow$ *"P-M 2.5"*.
- **Units:** $\mu g/m^3$ $\rightarrow$ *"micrograms per cubic meter"*.
- **Symbols:** Strips markdown asterisks, hashes, and bullet dashes to produce conversational, natural prose.
- **Multilingual:** Handles Hindi equivalents (e.g. CPCB $\rightarrow$ *"केंद्रीय प्रदूषण नियंत्रण बोर्ड"*, AQI $\rightarrow$ *"एक्यूआई"*).

---

## 4. Conversational Turn Management & Interruption Detection

- **Low-Latency Interruption:** When the user speaks while the assistant is speaking, client-side event listeners trigger `speechEngine.stopSpeaking()` within <50ms and instantly pivot the state to `LISTENING`.
- **4-Tier Resilient Fallback:** Automatically degrades gracefully across ElevenLabs $\rightarrow$ Web Speech API $\rightarrow$ Gemini Text Chat $\rightarrow$ Offline CPCB Guidelines.
- **Medical Guardrails:** Gemini is system-prompted to provide strictly environmental advice with explicit non-clinical disclaimers.

---

## 5. Personalized Voice Greetings & Turn Sequence

- **Schedule Enforcement:** Spoken greetings strictly track Indian Standard Time (`Asia/Kolkata`):
  - Morning (05:00–12:00 IST): "Good morning" / "सुप्रभात"
  - Afternoon (12:01–17:00 IST): "Good afternoon" / "शुभ दोपहर"
  - Evening (17:01–22:00 IST): "Good evening" / "शुभ संध्या"
  - Night (22:01–04:59 IST): "Good night" / "शुभ रात्रि"
- **Intelligent Trigger:** Once the assistant finishes speaking its technical answer, the client waits 10 seconds. If the user does not speak or interrupt during this interval, the personalized greeting is spoken.
- **Rate-Limiting:** Plays strictly **once per application session**, ensuring a polite, respectful user experience.

---

## 6. Google Gemini Decisions API (`gemini-decision-1`)

PRANVYRA incorporates Google's structured decision engine (`gemini-decision-1`) via the official `google-genai` Python SDK to solve bounded classification and confidence scoring challenges without unbounded conversational drifts:

```
[User Text / Audio Input]
         |
         v
[Gemini Decisions API Gateway (/api/decisions)]
         |
         +--> 1. Community Hazard Report Classification (open burning, industrial plume, dust)
         +--> 2. Sustainability Action Domain Classification (Transport, Waste, Energy, Water, Habits)
         +--> 3. Evidence Completeness Scoring (0.0 to 1.0) & Zero-PII Compliance Audit
         +--> 4. Conversational Voice Intent & Urgency Routing (Routine vs Urgent Emergency)
         |
         v
[Calibrated Confidence Threshold Check (Default: >= 0.70)]
   |                                           |
   | (High Confidence >= 0.70)                 | (Low Confidence < 0.70 or Ambiguous)
   v                                           v
[Status: CONFIDENT / COMPLETED]              [Status: UNKNOWN / REVIEW_REQUIRED]
```

### Architectural Guardrails:
1. **Bounded Decisions:** Answers questions with strict categorical options rather than unconstrained free text.
2. **Explicit Confidence Thresholds:** Any decision where confidence drops below the threshold (0.70) automatically yields `UNKNOWN` or `REVIEW_REQUIRED` to prevent AI hallucination on critical environmental reports.
3. **Zero-PII Privacy Enforcer:** Rejects any evidence notes containing personally identifiable numbers (Aadhaar, PAN, phone numbers, email addresses), protecting citizen privacy.
4. **Multimodal Audio Support:** Accepts audio payloads (`audio_uri`, `audio_mime_type="audio/wav"`) for direct speech decision classification.
