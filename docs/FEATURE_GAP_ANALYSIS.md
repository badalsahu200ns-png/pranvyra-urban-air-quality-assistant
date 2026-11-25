# PRANVYRA — Feature Gap Analysis

**Date:** November 18, 2026  
**Auditor:** Badal Kumar Sahu (Solo Developer)  

This matrix benchmarks current PRANVYRA capabilities against the master engineering prompt requirements and reference open-source projects.

---

## 1. Comparative Feature Matrix

| # | System Area | Current Baseline Capability | Target Master Upgrade | Gap / Missing Elements |
|---|---|---|---|---|
| **1** | **Voice Assistant** | `PRANVYRA Voice Intelligence` with ElevenLabs & Web Speech API. Speaks 10s IST greeting. | **PRANVYRA VOICE**: Natural conversational turn-taking, multi-state visual indicators, clear history, conversational onboarding. | User-facing title needs rename to `PRANVYRA VOICE`, subtitle update, explicit conversational state display (`Listening`, `Transcribing`, `Thinking`, `Executing tools`, `Speaking`, `Interrupted`), transcript clear button, gentle onboarding dialog. |
| **2** | **Themes & Customization** | Fixed single dark navy theme (`#0B132B`). | **Theme & Appearance Suite**: Light, Dark, System, Nature-inspired, custom accent color, user-uploaded background image with opacity, blur, contrast controls. | Theme selector missing, CSS variables / theme provider needed, image upload + local compression/storage missing. |
| **3** | **Family Protection** | `Family Protection Planner`: Basic demographics & commute checklist. | **Family Air Guardian**: Full household intelligence layer, outdoor workers, pregnant member option, school/work timings, prioritized action cards with evidence, cost, effort. | Rename to `Family Air Guardian`, subtitle update, expanded household roles, prioritized action output schema with cost/effort/evidence. |
| **4** | **Indoor Air Quality** | Static survey with 5 rooms and budget recommendations. | **Indoor Air Action Engine**: Room-by-room workflows (including custom room), normalized sensor schema (CO2, PM2.5, VOC, Temp, Humidity), Room-Check threshold evaluation (GREEN/YELLOW/RED/UNKNOWN), multiple input methods (Manual, CSV, HTTP/JSON, Photo with Gemini visual observation only), verified solutions. | Normalized sensor reading schema missing, CSV parser missing, generic JSON adapter missing, Room-Check evaluation missing, photo upload with Gemini visual observation missing. |
| **5** | **Daily Routine** | 4 static time windows with basic weather adjustments. | **AI Daily Life Planner**: Dynamic schedule slots (6 AM, 7 AM, 8:30 AM, 1 PM, 5 PM, 9 PM), AirSafe physical concentration-time exposure indicators ($\mu g \cdot h / m^3$), personal activity tracking (walking, running, cycling, commute), action completion/skip tracking with reasons, dynamic forecast refresh. | Transform Daily Routine into flagship AI Daily Life Planner with dynamic slot generation, AirSafe concentration-time calculations, action tracking (complete/skip/reschedule), notification triggers. |
| **6** | **Route Navigation** | Leaflet map with city center and nearby CAAQMS stations. | **Exposure-Aware Route Planner**: Route origin/destination input, walking/cycling/driving modes, real route comparison (Route A vs Route B), geometry sampling, environmental coverage reporting, comparative exposure indicator, uncertainty disclosures, insufficient coverage detection. | Route input form missing, alternative route geometry generation missing, waypoint environmental sampling missing, coverage percentage calculation missing, route comparison card missing. |
| **7** | **Sensor Connectivity** | None (manual questions only). | **Modular Sensor Adapter Interface**: Manual entry, CSV ingestion, generic HTTP/JSON webhook/API, future-ready for Home Assistant, ESP32, and Balenair. | Backend sensor ingestion endpoints missing, frontend file upload and table preview missing. |
| **8** | **AI Copilot & Tools** | 11 backend tools for AQI, weather, routine, indoor, green impact. | **Expanded Gemini Domain Tools**: Integrate indoor sensor evaluation, room action plan, personal activity exposure, route comparison, daily life plan, action tracking. | Add tools in `gemini_service.py` for new modules while preserving all existing tools. |

---

## 2. Non-Negotiable Architectural Constraints

1. **Preserve CPCB NAQI:** Maintain India's official National Air Quality Index standard formula; never replace it with US EPA AQI.
2. **Never Fabricate Data:** Never fabricate sensor readings, route pollution values, weather forecasts, or user actions.
3. **No Clinical Diagnoses:** Environmental risk mitigation guidance only. Include non-clinical medical disclaimers on every view.
4. **Zero Authentication Walls:** No login, registration, or password screens.
5. **Zero Secret Leakage:** All API keys (`GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, `GOOGLE_MAPS_SERVER_API_KEY`) stay securely on the backend.
