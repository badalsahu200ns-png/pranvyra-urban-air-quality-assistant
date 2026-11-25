# PRANVYRA — Master Implementation Plan

**Date:** November 18, 2026  
**Developer:** Badal Kumar Sahu  
**Scope:** Full-stack enhancement across Voice, Indoor Action Engine, Daily Life Planner, Family Air Guardian, Theme Customization, Sensor Adapters, and Exposure-Aware Route Planner.

---

## 1. Technical Dependencies & Environments

### Backend (Python 3.11+ / FastAPI)
- `fastapi`, `pydantic`, `httpx`, `requests`, `python-dotenv`, `uvicorn`.
- Standard library: `zoneinfo`, `math`, `csv`, `json`, `base64`, `io`, `time`, `datetime`.

### Frontend (React 18 / Vite / TypeScript / Tailwind)
- `lucide-react`, `recharts`, `leaflet`, `@types/leaflet`, `@elevenlabs/react`.
- Native browser APIs: `SpeechRecognition`, `SpeechSynthesis`, `Intl.DateTimeFormat`, `localStorage`, `sessionStorage`, `IndexedDB`, `FileReader`, `navigator.geolocation`.

---

## 2. Implementation Milestones

### Milestone 1 — Audit & Research Documentation
- Document baseline architecture, open-source references, gap analysis, and roadmap.
- Status: **Complete**.

### Milestone 2 — PRANVYRA VOICE & Conversational Onboarding
- Rename to `PRANVYRA VOICE`, subtitle update.
- Enhance conversational state machine with visual and audio indicators (`Listening`, `Transcribing`, `Thinking`, `Executing tools`, `Speaking`, `Interrupted`, `Error/Retry`).
- Add conversational transcript clear control.
- Implement gentle, single-question conversational onboarding.
- Update tests.

### Milestone 3 — Personalisation, Themes & Custom Background
- Implement Theme & Appearance manager in `storage.ts` and `Header.tsx` / `ThemeModal.tsx`.
- Support: Light, Dark, System, Nature-inspired themes.
- Support: Custom accent color palette.
- Support: User-uploaded custom background image with client-side preview, file validation, compression, opacity slider (0.1 to 1.0), blur slider (0 to 20px), text contrast mode (auto/high contrast).
- Stored locally in `localStorage` / `IndexedDB` with zero external transmission.

### Milestone 4 — Family Air Guardian
- Upgrade `FamilyPlanner.tsx` $\rightarrow$ `FamilyAirGuardian.tsx`.
- Update naming & subtitle: `Household-aware air quality guidance and daily protection actions`.
- Support expanded household roles: infants, children, adults, seniors, pollution-sensitive, pregnant members, pets, outdoor workers.
- Daily routine inputs: school, work, commute mode, exercise, walking, cooking, combustion, ventilation habits, budget.
- Generate prioritized action cards with effort, cost, who it applies to, when, evidence, source timestamp, and limitations.
- Backend endpoint `/api/family-planner/guardian` + schema support.

### Milestone 5 — Indoor Air Action Engine & Sensor Connectivity
- Transform `IndoorAir.tsx` into a real room-by-room action workflow.
- Support rooms: Living Room, Bedroom, Kitchen, Children's Room, Study Room, Custom Room.
- Implement standard measurement schema (`co2_ppm`, `pm25_ugm3`, `pm10_ugm3`, `temperature_c`, `relative_humidity_pct`, `voc_index`, `sensor_model`, `calibration_status`, etc.).
- Implement Room-Check evaluation logic: GREEN, YELLOW, RED, UNKNOWN (missing readings are strictly UNKNOWN, never GREEN).
- Multiple input methods: Manual input, CSV upload with client-side preview, generic HTTP/JSON adapter.
- Photo upload with Gemini visual observation only (labeled `VISUAL OBSERVATION`, distinct from `SENSOR-MEASURED READING`).
- Practical room solutions: What we found, Likely source, Immediate action, Free solutions first, Low-cost, Equipment-based (HEPA, exhaust), Step-by-step instructions, What not to do, Verification, Evidence.
- Budget tiers: ₹0 (Free), <₹500, ₹500–₹1,000, ₹1,000–₹5,000, >₹5,000.

### Milestone 6 — Flagship AI Daily Life Planner & Personal Exposure Intelligence
- Transform `DailyRoutine.tsx` into the flagship **AI Daily Life Planner**.
- Dynamic time slots (06:00 morning check, 07:00 exercise, 08:30 commute, 13:00 ventilation, 17:00 evening forecast, 21:00 review).
- Every recommendation backed by evidence (source, timestamp, reading/forecast, uncertainty, affected members, alternative).
- Action tracking: Mark complete, skip (with reason), reschedule, daily completion summary.
- Personal Exposure Intelligence (from AirSafe):
  - Concentration-time indicator: $\text{pollutant concentration} \times \text{exposure duration}$ ($\mu g \cdot h / m^3$).
  - Activities: Resting, Walking, Running, Cycling, Outdoor exercise, Commute, Chores.
  - Transparent comparative index with documented assumptions.

### Milestone 7 — Exposure-Aware Route Planner
- Build real route comparison feature inside or alongside the map interface.
- Origin, Destination, Mode (Walking, Cycling, Driving), Departure time.
- Routing engine: OSRM / Leaflet geometry with fallback for Google Maps.
- Route A (shortest/fastest) vs Route B (alternative).
- Polyline waypoint sampling with environmental coverage reporting, comparative exposure indicator, uncertainty disclosures.
- Fallback for sparse data: `Insufficient environmental coverage for a reliable pollution comparison.`

### Milestone 8 — Gemini Domain Tools & PRANVYRA VOICE Integration
- Register new domain tools in `gemini_service.py` for indoor evaluation, room action plan, activity exposure, route comparison, daily life planner, action tracking.
- Test Gemini tool calling and natural speech responses.

### Milestone 9 — Verification, Documentation & Production Build
- Expand backend unit tests and frontend smoke tests.
- Verify 0 secrets, 0 auth walls, responsive design.
- Production build validation (`tsc && vite build`).
- Update all documentation files.
