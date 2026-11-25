# PRANVYRA — Testing Strategy & Quality Assurance
## Comprehensive Verification Matrix & Automated Test Reports
**Tagline:** Breathe Better. Live Smarter.  
**Developer:** Badal Kumar Sahu (`badalsahu200ns@gmail.com`)

---

## 1. Automated Testing Frameworks
- **Backend:** `unittest`, `requests`, `fastapi.testclient`, `pydantic v2` runtime validation.
- **Frontend:** Node.js Automated Smoke Test Suite (`smoke_test.mjs`), TypeScript compiler (`tsc`), Vite bundler (`vite build`).
- **Security Scanners:** Zero-secret grep audit across all compiled JS assets in `frontend/dist/assets`.

---

## 2. Test Cases & Verification Matrix

| ID | Test Scenario | Expected Outcome | Status | Verification Tool |
|---|---|---|:---:|---|
| **TC-01** | Empty city search input | Rejects with HTTP 422 / validation error | **PASS** | `backend/tests/test_api.py` |
| **TC-02** | Invalid AQI pollutant scenario input ($PM_{2.5} < 0$) | Rejects with descriptive validation error | **PASS** | `backend/tests/test_api.py` |
| **TC-03** | Valid manual scenario simulation | Generates CPCB AQI tagged `SIMULATED SCENARIO` | **PASS** | `backend/tests/test_api.py` |
| **TC-04** | Changing city updates environmental info | Returns distinct coordinates and AQI for Bhubaneswar vs Delhi | **PASS** | `backend/tests/test_api.py` |
| **TC-05** | Changing family profile toggles risk guidance | Adding "infants" or "asthmatic" triggers high-priority N95 warnings | **PASS** | `backend/tests/test_api.py` |
| **TC-06** | Changing language updates interface strings | English $\leftrightarrow$ Hindi toggle flips labels, titles, and captions | **PASS** | `frontend/tests/smoke_test.mjs` |
| **TC-07** | Voice controls support detection | Detects browser Web Speech API capabilities; graceful fallback when disabled | **PASS** | `frontend/tests/smoke_test.mjs` |
| **TC-08** | Gemini Copilot dynamic structured responses | Returns JSON adhering to schema with summary, evidence, and recommendations | **PASS** | `backend/tests/test_api.py` |
| **TC-09** | Gemini API outage / quota handling | Fallback to deterministic expert engine; zero unhandled 500 exceptions | **PASS** | `backend/tests/test_api.py` |
| **TC-10** | Green Impact calculation transparency | Verified calculations using documented TERI/BEE emission factors | **PASS** | `backend/tests/test_api.py` |
| **TC-11** | Indoor air audit budget brackets | Returns all 4 budget categories with plant nuance note | **PASS** | `backend/tests/test_api.py` |
| **TC-12** | Mobile responsive viewport ($<480px$) | Viewport meta configured for mobile responsiveness | **PASS** | `frontend/tests/smoke_test.mjs` |
| **TC-13** | Zero authentication verification | No login/signup endpoints exist; direct access confirmed | **PASS** | `frontend/tests/smoke_test.mjs` |
| **TC-14** | Client bundle secret scan | Zero occurrences of `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, or private keys in bundle | **PASS** | `frontend/tests/smoke_test.mjs` |
| **TC-15** | Community reports tagged `UNVERIFIED` | Submitted community reports display explicit `UNVERIFIED` status badge | **PASS** | `backend/tests/test_api.py` |
| **TC-16** | Feedback word limit enforcement | $>1000$ words input blocked with HTTP 400; valid feedback gets reference ID | **PASS** | `backend/tests/test_api.py` |
| **TC-17** | ElevenLabs voice session creation | Returns session token or graceful fallback to Web Speech API | **PASS** | `backend/tests/test_api.py` |
| **TC-18** | Spoken voice query turn execution | Processes voice queries through Gemini Copilot with domain tools and phonetic speech text | **PASS** | `backend/tests/test_api.py` |
| **TC-19** | My Daily Clean-Air Briefing 6 components | Produces all 6 structured briefing components in English and Hindi | **PASS** | `backend/tests/test_api.py` |
| **TC-20** | Voice domain tool execution | Gateway executes domain tools triggered by conversational AI | **PASS** | `backend/tests/test_api.py` |
| **TC-21** | Daily routine dynamic optimal window | Evaluates hourly boundary layer dispersion and solar convection | **PASS** | `backend/tests/test_api.py` |
| **TC-22** | Nearest CAAQMS station by GPS | Matches user GPS coordinates to closest Indian CAAQMS station via Haversine | **PASS** | `backend/tests/test_api.py` |

---

## 3. Automated Test Execution Evidence

| **TC-23** | IST minute greeting schedule | Evaluates morning, afternoon, evening, night minute boundaries | **PASS** | `backend/tests/test_weather_greetings.py` |
| **TC-24** | Weather-air quality interaction | Calculates atmospheric dispersion and boundary inversion indices | **PASS** | `backend/tests/test_weather_greetings.py` |
| **TC-25** | Carpool occupancy allocation (1/N) | 3-person carpool cuts individual emissions and fuel by 66.7% | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-26** | Kitchen composting methane avoidance | Computes methane and CO2e avoidance via IPCC landfill factors | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-27** | Zero open burning particulate factors | Separates 12g PM2.5/kg and 3.5g NOx/kg from CO2e | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-28** | AC 26°C and CEA grid factor | Evaluates BEE 6%/°C rule with 0.71 kg CO2e/kWh grid factor | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-29** | Rainwater yield and leak repair | Computes water volume preserved and avoided pumping electricity | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-30** | Decisions API community hazard classification | Classifies burning, industrial plumes, dust with confidence checks | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-31** | Decisions API sustainability classification | Maps user actions into 5 distinct sustainability disciplines | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-32** | Decisions API evidence scoring & Zero-PII | Scores documentation and strictly rejects private PII tokens | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-33** | Decisions API voice query routing | Classifies spoken query intent, urgency, and Indian city | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |
| **TC-34** | Sustainability action lifecycle | Commits, completes, and attaches evidence through REST endpoints | **PASS** | `backend/tests/test_sustainability_and_decisions.py` |

---

## 3. Automated Test Execution Evidence

### Backend Test Suite (Python 3.11)
```
python -m unittest discover -s backend/tests -p "test_*.py" -v
----------------------------------------------------------------------
Ran 44 tests in 2.058s

OK
```

### Frontend Automated Smoke Suite (Node.js)
```
node frontend/tests/smoke_test.mjs
--- RUNNING PRANVYRA FRONTEND AUTOMATED TEST SUITE ---
✓ PASS: Test 6 - Interface labels updated across English and Hindi
✓ PASS: Test 7 - Hindi, English & regional Indian voice engine capabilities handled
✓ PASS: Test 13 - Instant zero-auth access confirmed
✓ PASS: Test 14 - Zero secrets or API keys leaked into frontend bundles
✓ PASS: Test 12 - Mobile viewport configuration validated
✓ PASS: PART 4 - Contact & Feedback modal requirements validated
✓ PASS: Voice Phase 2 - Talk to PRANVYRA persistent voice button verified
✓ PASS: Voice Phase 2 - VoiceModal states & 4-tier fallback hierarchy verified
✓ PASS: Voice Phase 4 - My Daily Clean-Air Briefing 6 components verified
✓ PASS: Environmental Intelligence - Browser Geolocation CAAQMS trigger verified
✓ PASS: Feature 2 - Live Temperature & Weather Intelligence component & API verified
✓ PASS: Feature 1 - Personalized Voice Greetings IST minute boundaries & settings verified
✓ PASS: Feature 1 - 10-Second Greeting Delay, Interruption Cancellation & Single-Session logic verified
✓ PASS: Phase 3 - Theme & Appearance Customisation (Light/Dark/Nature/Custom Wallpaper) verified
✓ PASS: Phase 4 - Family Air Guardian household demographics & prioritized action cards verified
✓ PASS: Phase 5 - Indoor Air Action Engine & Room-Check 4-tier methodology verified
✓ PASS: Phase 6 - AI Daily Life Planner & Personal Exposure Intelligence verified
✓ PASS: Phase 7 - Exposure-Aware Route Planner (AQI-Navigation / Green Paths) verified
✓ PASS: Phase 1 & 2 - Personal Sustainability Impact Tracker 7 sections & 5 categories verified
✓ PASS: Phase 5 - Gemini Decisions API integration & evidence completeness scoring verified
✓ PASS: Phase 6 - PRANVYRA VOICE UI Redesign & Zero Prohibited Copy verified
✓ PASS: Phase 7 - All 8 WebP visual assets verified in public/assets/pranvyra/

--- ALL AUTOMATED FRONTEND TESTS PASSED (22/22) ---
```

### Frontend Production Build
```
npm run build
dist/index.html                     1.33 kB │ gzip:   0.76 kB
dist/assets/index-CL2HG5qv.css     58.48 kB │ gzip:   9.61 kB
dist/assets/index-D2DnMqEY.js   1,012.33 kB │ gzip: 285.28 kB
✓ built in 20.87s
```
