# PRANVYRA — Test Baseline

**Audit Date:** 2026-11-25  
**Workspace:** `D:\PRANVYR`  
**Condition:** Executed prior to any source code modifications. Note: Commands ran inside the network-isolated sandbox (external HTTP calls to Open-Meteo, Gemini, and ElevenLabs fail/timeout and exercise fallback paths).

---

## 1. Backend Test Baseline

### Attempt 1: `pytest` (Configured in `backend/requirements.txt`)
- **Command:** `cd D:\PRANVYR\backend; python -m pytest -v`
- **Exit Code:** `1` (Failed)
- **Output:** `C:\Users\Badal Sahu\AppData\Local\Programs\Python\Python311\python.exe: No module named pytest`
- **Finding:** `pytest` and `pytest-asyncio` are listed in `requirements.txt` but are not installed in the active Python 3.11 environment.

### Attempt 2: Python `unittest` Discovery + Standalone Script
- **Commands:**
  1. `cd D:\PRANVYR\backend; python -m unittest discover -s tests -v`
  2. `cd D:\PRANVYR\backend; python tests/verify_greetings.py`
- **Exit Code:** `0`
- **Actual Results:**
  - `unittest discover`: **53/53 tests passed** in `1.749s` (`OK`).
    - `test_api.py`: 24 tests passed
    - `test_cpcb_aqi.py`: 9 tests passed
    - `test_sustainability_and_decisions.py`: 14 tests passed
    - `test_weather_greetings.py`: 6 tests passed
  - `verify_greetings.py`: **8/8 IST boundary assertions passed** (`ALL 8 BOUNDARY TESTS PASSED PERFECTLY!`).
- **Note on Documentation Discrepancy:** `README.md` and `docs/TESTING_REPORT.md` state `29` backend tests / `66` total tests, while the actual `unittest` suite currently contains **53** `unittest` cases + **8** script checks.

### Attempt 3: FastAPI App Import & OpenAPI Inspection
- **Command:** `cd D:\PRANVYR\backend; python -c "import app.main as m; spec = m.app.openapi(); print('Endpoints:', len(spec['paths']))"`
- **Exit Code:** `0`
- **Result:** FastAPI app imports cleanly; **42 HTTP paths** (43 operations) registered.

---

## 2. Frontend Test & Build Baseline

### Frontend Production Build
- **Command:** `cd D:\PRANVYR\frontend; npm run build` (`tsc && vite build`)
- **Exit Code:** `0`
- **Duration:** `18.35s`
- **Output Artifacts:**
  - `dist/index.html`: `1.33 kB` (gzip `0.76 kB`)
  - `dist/assets/index-CL2HG5qv.css`: `58.48 kB` (gzip `9.61 kB`)
  - `dist/assets/index-D2DnMqEY.js`: `1,012.33 kB` (gzip `285.28 kB`)
- **Warnings:** Vite bundle size warning — `index-D2DnMqEY.js` exceeds `500 kB` after minification.

### Frontend Smoke Tests
- **Command:** `cd D:\PRANVYR\frontend; node tests/smoke_test.mjs`
- **Exit Code:** `0`
- **Result:** **22/22 assertions passed** (`--- ALL AUTOMATED FRONTEND TESTS PASSED (22/22) ---`).
- **Critical Gap in Frontend Testing:** `smoke_test.mjs` ONLY performs static `fs.readFileSync` substring checks on `.tsx`/`.ts`/`.js` files (e.g., `assert(content.includes('fetchCurrentWeather'))`). It does **not** render React components (no Vitest / React Testing Library), does **not** mock or hit live API responses (which is why the broken `WeatherIntelligenceCard` and `VoiceModal` greeting contracts went undetected!), and does **not** run Playwright/E2E or responsive viewport tests.

---

## 3. Baseline Test Coverage Gaps (Against Phase 2 & Phase 11)

| Required Test Category | Current Status |
|---|---|
| Invalid location / unknown city handling | **Missing** (currently silently returns Bhubaneswar!) |
| Wrong-city fallback prevention | **Missing** |
| Missing pollutants & CPCB 3-pollutant validity | **Partial** (only empty dict / all-None tested; gas-only bug untested) |
| Stale readings & data freshness | **Missing** |
| API timeout & provider outage handling | **Missing** (no HTTP mocking tests) |
| Invalid units / negative indoor sensor bounds | **Missing** |
| Forecast vs observation labelling | **Missing** |
| Duplicate observations & inconsistent timestamps | **Missing** |
| Missing coordinates validation | **Missing** |
| Deterministic Air-to-Action rules engine | **Missing** |
| Evidence Ledger provenance & confidence labels | **Missing** |
| Gemini failure / fallback & schema validation | **Partial** (tested only indirectly offline; no mock failure/injection tests) |
| Frontend component rendering & API contract tests | **Missing** (only static string checks exist) |
| End-to-end flagship user journey tests | **Missing** |
