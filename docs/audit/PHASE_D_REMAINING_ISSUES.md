# PRANVYRA — Phase D Remaining Issues & Deferred Scope

**Phase Completed:** Phase D (Data Integrity, Provider Honesty, Security & Contract Remediation)  
**Scope Exclusion:** Phase E (Family Air Twin, Evidence Ledger, Impact Simulator), Phase F, Phase G, and Phase H were explicitly excluded per authorization instructions and have **not** been started.

---

## 1. Verified External / Integration Gaps (Not Live-Verified in Sandbox)

1. **Live Upstream Network Verification Pending:**
   - Open-Meteo Air Quality, Open-Meteo Forecast/Weather, Open-Meteo Geocoding, Google Gemini REST API, and ElevenLabs ConvAI/TTS endpoints were unreachable inside the network-isolated sandbox. Live end-to-end verification in a connected runtime is still required before claiming production connectivity for those integrations.
2. **Real Ground-Station AQI Telemetry Not Connected:**
   - `backend/app/services/openaq.py` now accurately classifies the built-in 10-city station list as `REFERENCE_REGISTRY`. Live OpenAQ / CPCB CAAQMS per-station pollutant ingestion is not yet implemented, so individual monitoring stations remain directory references without live per-station sensor values.
3. **Exposure-Aware Routing Corridor Coverage Unavailable:**
   - `backend/app/api/routing.py` honestly reports `has_sufficient_coverage: False` and `routes: []` because real road-network routing geometry and per-waypoint air-quality interpolation are not connected.

---

## 2. Persistence, Validation & Security Items Outside Phase D Scope

4. **In-Memory Backend Persistence:**
   - `community.py` (`COMMUNITY_REPORTS_STORE`), `green_impact.py` (`_SESSION_ACTIONS`), and `feedback.py` remain in-memory Python lists that reset on backend restart. Durable local database/file persistence belongs to later phases.
5. **Unenforced Rate Limiting & Upload Size Bounds:**
   - `VOICE_SESSION_RATE_LIMIT_PER_MINUTE` in `backend/app/config.py` is not enforced with middleware yet, and base64 attachment sizes (`community.py`, `green_impact.py`) and explicit `IndoorSensorReadingRequest` bounds checking can be tightened further.
6. **Gemini Prompt-Injection & JSON Schema Strictness:**
   - `gemini_service.py` now places the API key securely in the `x-goog-api-key` header and instructs the model not to fabricate readings, but formal Pydantic validation of LLM output numbers against tool ground truth remains a hardening candidate for Phase E+.
7. **Live Email Delivery for Contact/Feedback:**
   - `feedback.py` and `ContactFeedbackModal.tsx` now accurately disclose in-memory session queue logging; automated SMTP or webhook delivery is unconfigured.

---

## 3. UI/UX & Infrastructure Observations

8. **Frontend Light Theme & Accent Styling (`App.tsx`):**
   - Theme switching (`light`, `dark`, `nature`, `custom`) preserves layout and contrast fixes deferred from earlier phases, and Vite emits a chunk-size advisory (`1,003.88 kB` bundle > 500 kB) that can be resolved with route/tab lazy-loading in a later UI optimization phase.
9. **`pytest` Not Installed in Local Python Environment:**
   - `backend/requirements.txt` specifies `pytest==7.4.4`, `httpx==0.27.0`, and `google-genai` (or SDK dependencies), whereas global Python 3.11.9 currently executes tests cleanly via `unittest`. Dependencies were left unmodified per Phase D rules.
10. **Pre-existing Audit Baseline vs Current Behavior:**
    - Earlier static assertions in `frontend/tests/smoke_test.mjs` verify keyword presence (e.g., `Room-Check Certified Architecture`, `VISUAL OBSERVATION`, `UNKNOWN (Unmeasured)`). Live headless-browser UI interaction tests (Playwright/Vitest) are not yet installed.
