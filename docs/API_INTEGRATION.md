# PRANVYRA — API Integration Documentation
## Data Ingestion, Environmental Calculations & Voice Gateway Bindings
**Tagline:** Breathe Better. Live Smarter.  
**Developer:** Badal Kumar Sahu (`badalsahu200ns@gmail.com`)

---

## 1. External Data Providers

### 1.1 Open-Meteo Air Quality & Weather API
- **Endpoint:** `https://air-quality-api.open-meteo.com/v1/air-quality` & `https://api.open-meteo.com/v1/forecast`
- **Data Provided:**
  - $PM_{2.5}$ ($\mu g/m^3$), $PM_{10}$ ($\mu g/m^3$)
  - Nitrogen Dioxide $NO_2$ ($\mu g/m^3$)
  - Sulphur Dioxide $SO_2$ ($\mu g/m^3$)
  - Carbon Monoxide $CO$ ($\mu g/m^3$)
  - Ozone $O_3$ ($\mu g/m^3$)
  - Ambient Temperature (°C), Relative Humidity (%), Wind Speed (km/h)
- **Provenance Classification:** `MODELLED` (Atmospheric chemical transport models with CAMS / SILAM assimilation).

### 1.2 Open-Meteo Geocoding API
- **Endpoint:** `https://geocoding-api.open-meteo.com/v1/search`
- **Usage:** Resolves Indian cities, districts, and towns into precise WGS84 latitude/longitude bounding boxes constrained to `country_code=IN`.

### 1.3 OpenAQ API & CAAQMS Registry
- **Endpoint:** `https://api.openaq.org/v2/locations` & `/measurements`
- **Usage:** Identifies active physical monitoring stations across Indian cities (e.g. CPCB, SPCB stations in Bhubaneswar, Delhi, etc.).
- **Provenance Classification:** `MEASURED` (Real ground-sensor telemetry).

### 1.4 ElevenLabs Speech Engine & Conversational AI
- **Endpoint:** `https://api.elevenlabs.io/v1/convai/conversation/get_signed_url?agent_id={agent_id}`
- **Usage:** Backend generates short-lived signed WebSockets without exposing API keys to browser clients.
- **Provider:** ElevenLabs Speech Engine with `eleven_multilingual_v2` model and Indian English / Hindi voice configurations.

### 1.5 Google Gemini Flash API
- **Endpoint:** `https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent`
- **Usage:** Executes structured JSON inference with 8 deterministic CPCB domain tools.

---

## 2. CPCB Indian AQI Calculation Methodology

The Indian National Air Quality Index (NAQI) specifies 8 pollutants ($PM_{10}, PM_{2.5}, NO_2, SO_2, CO, O_3, NH_3, Pb$). Sub-indices $I_i$ are computed using piecewise linear interpolation:

$$I_i = I_{low} + \frac{I_{high} - I_{low}}{B_{high} - B_{low}} \times (C_i - B_{low})$$

Where:
- $C_i$ is pollutant concentration
- $B_{low}, B_{high}$ are breakpoint concentrations enclosing $C_i$
- $I_{low}, I_{high}$ are AQI sub-index category bounds

### Standard Breakpoint Table (CPCB Guidelines)
| Category | AQI Range | $PM_{2.5}$ ($\mu g/m^3$) | $PM_{10}$ ($\mu g/m^3$) | $NO_2$ ($\mu g/m^3$) | $SO_2$ ($\mu g/m^3$) | $CO$ ($mg/m^3$) | $O_3$ ($\mu g/m^3$) |
|---|---|---|---|---|---|---|---|
| **Good** | 0 – 50 | 0 – 30 | 0 – 50 | 0 – 40 | 0 – 40 | 0 – 1.0 | 0 – 50 |
| **Satisfactory** | 51 – 100 | 31 – 60 | 51 – 100 | 41 – 80 | 41 – 80 | 1.1 – 2.0 | 51 – 100 |
| **Moderate** | 101 – 200 | 61 – 90 | 101 – 250 | 81 – 180 | 81 – 380 | 2.1 – 10.0 | 101 – 168 |
| **Poor** | 201 – 300 | 91 – 120 | 251 – 350 | 181 – 280 | 381 – 800 | 10.1 – 17.0 | 169 – 208 |
| **Very Poor** | 301 – 400 | 121 – 250 | 351 – 430 | 281 – 400 | 801 – 1600 | 17.1 – 34.0 | 209 – 748 |
| **Severe** | 401 – 500 | 250+ | 430+ | 400+ | 1600+ | 34.0+ | 748+ |

---

## 3. Internal REST & Voice API Endpoints

### 3.1 Air Quality Intelligence
- `GET /api/air-quality/current?city={name}&lat={lat}&lon={lon}`: Live NAQI, sub-indices, weather, and nearest CAAQMS stations ranked by GPS distance.
- `GET /api/air-quality/forecast?city={name}&lat={lat}&lon={lon}`: 24-hour diurnal trend and 5-day daily projections.
- `POST /api/air-quality/simulate`: What-if simulation strictly labelled `SIMULATED SCENARIO`.

### 3.2 Voice Intelligence Endpoints
- `GET /api/voice/session` / `POST /api/voice/session`: Generates ephemeral signed URL from ElevenLabs (`wss://...`). Gracefully falls back to `web_speech_api` when offline.
- `POST /api/voice/query`: Accepts spoken query transcript, injects active context (city, NAQI, family profile, room audit), executes Gemini reasoning with domain tools, and returns structured response plus phonetic speech text.
- `GET /api/voice/briefing?city={name}&language={en|hi}`: Produces the 6-point "My Daily Clean-Air Briefing" with audio-ready speech scripts.
- `POST /api/voice/tool`: Server tool execution gateway for conversational AI agents.

### 3.3 Lifestyle & Household Endpoints
- `POST /api/family-planner/recommendations`: Demographic risk assessment.
- `POST /api/indoor-air/audit`: Room-by-room risk score and budget tiers.
- `POST /api/daily-routine/generate`: Dynamic hourly routine reflecting atmospheric boundary layer mixing and optimal exercise windows (now weather-aware with temperature, wind, and rain scavenging).
- `POST /api/green-impact/calculate`: Transparent TERI / BEE fuel and carbon savings.
- `POST /api/feedback/submit`: Feedback endpoint with 1,000-word limit validation and reference ID generation.

### 3.4 Live Weather Intelligence Endpoints
- `GET /api/weather/current?city={name}&lat={lat}&lon={lon}`: Real-time temperature, apparent temperature (feels like), humidity, wind speed & direction, precipitation mm and probability, sunrise/sunset, UV index, and atmospheric dispersion interaction commentary.
- `GET /api/weather/hourly?city={name}&lat={lat}&lon={lon}`: 24-hour hour-by-hour temperature, feels like, humidity, wind, and precipitation probability projections.
- `GET /api/weather/forecast?city={name}&lat={lat}&lon={lon}`: 5-day multi-day outlook with daily min/max temperatures, sunrise/sunset, and rain probability.

### 3.5 Personalized Voice Greetings Endpoints
- `POST /api/voice/greeting`: Generates timezone-aware greeting strictly following Indian Standard Time (`Asia/Kolkata`) on the minute schedule:
  - `05:00:00 – 12:00:59`: Morning ("Good morning" / "सुप्रभात")
  - `12:01:00 – 17:00:59`: Afternoon ("Good afternoon" / "शुभ दोपहर")
  - `17:01:00 – 22:00:59`: Evening ("Good evening" / "शुभ संध्या")
  - `22:01:00 – 04:59:59`: Night ("Good night" / "शुभ रात्रि")
  Accepts optional preferred name (sanitized 1–30 chars) and requested language (`en` or `hi`). Uses neutral phrasing when name is absent.

### 3.6 Personal Sustainability Impact Tracker Endpoints
- `POST /api/sustainability/simulate`: Multi-category action simulator across `TRANSPORT`, `WASTE_MANAGEMENT`, `HOUSEHOLD_ENERGY`, `WATER_CONSERVATION`, and `GREEN_HABITS`. Computes non-mixed metrics ($CO_2e$, fuel, kWh, money, water, PM2.5, NOx, methane), transparent formula string, benchmark source, and limitations.
- `POST /api/sustainability/actions/commit`: Transitions action from `SIMULATED` to `COMMITTED` status in personal tracker.
- `POST /api/sustainability/actions/complete`: Marks action as `USER_REPORTED_COMPLETED`.
- `POST /api/sustainability/actions/submit-evidence`: Uploads receipt, ticket, utility bill, or photo log and executes Gemini Decisions API completeness scoring and zero-PII privacy audit. Transitions state to `VERIFIED` or `VERIFICATION_PENDING`.
- `GET /api/sustainability/dashboard`: Aggregates personal impact metrics strictly separating Simulated vs User-Reported vs Verified metrics, tracking non-gamified streaks and goals.
- `GET /api/sustainability/methodology`: Comprehensive registry of emission factors, benchmark sources (CPCB, BEE, CEA, TERI, MoEFCC, CGWB, IPCC), reference years, and scientific boundaries.

### 3.7 Google Gemini Decisions API Endpoints
- `POST /api/decisions/evaluate`: Main gateway implementing `gemini-decision-1` structured engine with explicit confidence thresholds (returns `UNKNOWN` or `REVIEW_REQUIRED` when uncertain). Supports optional audio payload (`audio_uri`, `audio_mime_type`).
- `POST /api/decisions/classify-community-report`: Evaluates citizen reports for open waste burning, industrial smoke plumes, construction dust, unpaved road dust, and pyrotechnics.
- `POST /api/decisions/classify-sustainability-action`: Categorizes free-text user actions into the 5 verified sustainability disciplines.
- `POST /api/decisions/score-evidence`: Evaluates documentation completeness (0.0 to 1.0) and enforces Zero-PII privacy policy.
- `POST /api/decisions/classify-voice-intent`: Classifies spoken query intent, urgency (`urgent_alert` vs `routine_query`), and target Indian city.
