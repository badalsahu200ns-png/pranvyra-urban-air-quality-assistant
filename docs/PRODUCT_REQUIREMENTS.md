# PRANVYRA — Product Requirements Document (PRD)
## India's Personal & Community Clean-Air Intelligence Platform
**Tagline:** Breathe Better. Live Smarter.  
**Challenge:** PromptWars Virtual — Challenge 06: Urban Air Quality Assistant  
**Developer:** Solo Developer (Badal Kumar Sahu)  
**Target Region:** India (Demonstration Hub: Bhubaneswar, Odisha + All Major Metros & Districts)

---

## 1. Executive Summary & Problem Statement
Every winter and throughout the dry season, northern and central Indian plains, coastal hubs, and industrial clusters face hazardous airborne pollution. Severe particulate matter ($PM_{2.5}, PM_{10}$) and toxic gases ($NO_2, SO_2, CO, O_3$) degrade life expectancy and trigger acute respiratory and cardiovascular crises for vulnerable demographics (children, senior citizens, pregnant women, asthmatics).

Existing air quality tools fall short because they:
1. Merely report raw numbers without actionable contextual intelligence for typical Indian households.
2. Force users through registration, phone verification, and login barriers before providing life-critical environmental safety data.
3. Lack native Hindi and regional Indian voice interaction for non-English speakers.
4. Blur the line between modelled satellite estimates and actual CPCB monitoring station measurements.
5. Offer generic Western advice (e.g. "turn on central HVAC") that is ineffective or irrelevant in Indian housing layouts and micro-climates.

**PRANVYRA** bridges this gap as an India-first, zero-barrier, bilingual, multimodal Clean-Air Intelligence Platform built for families, schools, commuters, and Resident Welfare Associations (RWAs).

---

## 2. Core Personas
1. **Pooja (The Caregiver Mother, Delhi NCR & Bhubaneswar):** Needs immediate answers on whether it is safe for her 6-year-old asthmatic child to play outside in the evening. Uses hands-free voice interaction in Hindi.
2. **Rajesh (Two-Wheeler Daily Commuter, Bengaluru / Lucknow):** Exposed to vehicular exhaust during 45-minute daily commutes. Needs route-timing optimization and low-cost filtration advice.
3. **Mrs. & Mr. Sen (Retired Seniors, Kolkata):** Need room-by-room indoor mitigation strategies (managing temple incense, mosquito coils, and cooking fumes) without expensive equipment.
4. **Community RWA Secretary (Patna / Pune):** Needs factual, unexaggerated, shareable WhatsApp notices to prevent biomass and garbage burning in their neighborhood.

---

## 3. Guiding Product Principles
- **Instant Zero-Auth Access:** No login, no signup, no password, no paywall. Instant access to real-time air safety.
- **Data Provenance & Scientific Transparency:** Always distinguish between CPCB measured ground observations, Open-Meteo modelled forecasts, and derived calculations. Never fake data.
- **Voice-First Clean-Air Intelligence:** Real-time conversational turn-taking, streaming spoken response, and immediate interruption detection powered by ElevenLabs Speech Engine and Google Gemini.
- **Four-Tier Fallback Hierarchy:** Tier 1 (ElevenLabs Speech Engine) $\rightarrow$ Tier 2 (Web Speech API) $\rightarrow$ Tier 3 (Gemini Copilot Text Mode) $\rightarrow$ Tier 4 (Clear Offline Explanation).
- **India-First Context:** Native bilingual support (English & Hindi) with voice synthesis, regional language detection (Odia, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi), and hyper-local lifestyle factors (two-wheeler commuting, chulha/cooking emissions, incense/agarbatti, mosquito repellents).
- **Privacy by Design:** Temporary household profile saved in browser `localStorage` only with explicit user consent. One-click data wipe. Zero server-side tracking.
- **Budget-Segmented Interventions:** Recommendations tiered from ₹0 (free behavioural shifts), <₹500 (wet-mopping, natural seals, exhaust timing), ₹500–₹1,000, and >₹1,000.

---

## 4. Feature Modules
| Module | Name | Key Functionality |
|---|---|---|
| **01** | **Air Intelligence** | Live CPCB NAQI calculation, multi-pollutant breakdown ($PM_{2.5}, PM_{10}, NO_2, SO_2, CO, O_3$), Open-Meteo weather integration, interactive Leaflet maps, 24-hour trends, forecast projection, GPS CAAQMS station discovery, and scenario simulator. |
| **02** | **Family Planner** | Temporary demographic risk matrix (infants, kids, adults, elderly, respiratory, pregnancy, pets) + commuting profile. Actionable health cautions with medical disclaimers. |
| **03** | **Indoor Air Intelligence** | Room-by-room assessment (Living, Bed, Kitchen, Kids, Study) auditing ventilation, incense, mosquito coils, infiltration, and exhaust fans. Budget-bracketed mitigation options. |
| **04** | **Daily Routine Optimizer** | Dynamic atmospheric dispersion routine optimizer adjusting exercise, ventilation, and transit to diurnal boundary layer collapse and solar convection curves. |
| **05** | **Personal Sustainability Impact Tracker** | 7-section dashboard (Overview, Action Simulator, Personal Action Tracker, Analytics, Evidence & Verification Centre, Goals, Methodology). Quantifies avoided $CO_2e$, fuel (L), clean electricity (kWh), financial savings (₹), water saved (L), and criteria pollutants ($PM_{2.5}, NO_x$) using verified Indian government benchmarks (CPCB, BEE, CEA, TERI, MoEFCC). |
| **06** | **PRANVYRA AI Copilot & Decisions API** | Conversational assistant powered by Google Gemini Flash and structured `gemini-decision-1` Decisions API with bounded classification for community hazards, sustainability actions, evidence scoring (Zero-PII), and voice intent routing. |
| **07** | **Community Action** | Privacy-conscious civic reporting of waste burning hotspots with photo upload previews (clearly labelled *Unverified*), one-click RWA WhatsApp advisories, and neighborhood checklists. |
| **08** | **PRANVYRA VOICE** | Conversational clean-air voice assistant (*"Talk to PRANVYRA"*): ElevenLabs Speech Engine integration, futuristic holographic AI intelligence core (`VoiceCoreVisual`), real-time sound-reactive waveform, streaming spoken responses, interruption detection, phonetic Indian pronunciation, and 4-tier fallback hierarchy. |
| **09** | **My Daily Clean-Air Briefing** | Dedicated 6-point personalized air intelligence briefing on Overview Dashboard with instant audio read-aloud playback in English and Hindi. |

---

## 5. Contact and Feedback Integration
- Built-in accessible modal for inquiries, bugs, and direct feedback.
- Strict 1,000-word limit validation with live counter and duplicate submission locking.
- Generates unique reference ID (`FB-XXXXXX`) and directs submissions to creator `badalsahu200ns@gmail.com`.
