# PRANVYRA — 4-Minute Hackathon Demonstration Script
## PromptWars Virtual — Challenge 06: Urban Air Quality Assistant
**Project:** PRANVYRA (प्राणवीरा)  
**Tagline:** Breathe Better. Live Smarter.  
**Developer:** Badal Kumar Sahu (`badalsahu200ns@gmail.com`)  
**Target Video Duration:** 3 minutes 50 seconds (< 4 minutes)

---

### Sequence Breakdown & Narration

#### **0:00 – 0:25 | Scene 1: Introduction & Zero-Auth Entry**
- **Visuals:** Open PRANVYRA homepage at `http://localhost:5173`. Show original protective shield-leaf logo and tagline: *"Breathe Better. Live Smarter."* Highlight zero-login instant entry and persistent floating **"Talk to PRANVYRA"** button.
- **Narrator Voiceover (English):**
  > *"Every winter across India, millions of families face hazardous smog. But raw AQI numbers alone don't protect an asthmatic child or a two-wheeler commuter. Welcome to PRANVYRA — India’s Personal and Community Clean-Air Intelligence Platform. Built with zero login barriers, voice-first intelligence with ElevenLabs, authentic CPCB NAQI math, and Google Gemini Flash conversational reasoning."*

---

#### **0:25 – 0:50 | Scene 2: My Daily Clean-Air Briefing & GPS CAAQMS Trigger**
- **Visuals:** Highlight **My Daily Clean-Air Briefing** on the Overview Dashboard. Click *"Listen to Briefing" / "दैनिक ब्रीफिंग सुनें"* and hear the spoken 6-point summary. Click the **GPS Crosshair button** in the header to demonstrate instant nearest CAAQMS station matching for Bhubaneswar or Delhi.
- **Narrator Voiceover:**
  > *"Right on the dashboard, families receive 'My Daily Clean-Air Briefing' — a 6-point actionable intelligence report covering current conditions, dominant PM2.5 concerns, optimal exercise windows, family precautions, wet-mopping ventilation rules, and a daily green commute action. With one tap, listen to the complete briefing spoken aloud. Clicking our GPS trigger instantly finds the nearest official CAAQMS station."*

---

#### **0:50 – 1:25 | Scene 3: PRANVYRA VOICE Intelligence ("Talk to PRANVYRA")**
- **Visuals:** Tap the floating **"Talk to PRANVYRA"** button. The responsive voice dialog opens showing the futuristic holographic AI core and sound-reactive waveform. Speak in Hindi: *"क्या आज दोपहर बच्चों को पार्क में खेलने भेज सकते हैं?"*
  - Demonstrate real-time transcription.
  - Show Gemini Copilot tool execution (`get_air_quality`, `get_weather`).
  - Demonstrate streaming spoken response.
  - Demonstrate **Interruption Detection**: Speak mid-response (*"और खिड़कियां कब खोलें?"*); playback halts instantly and switches back to listening!
- **Narrator Voiceover (Hindi / English):**
  > *"Tap 'Talk to PRANVYRA' for a fluid conversational experience. Let's ask in Hindi: 'क्या आज दोपहर बच्चों को पार्क में खेलने भेज सकते हैं?' Notice the holographic intelligence core and instant tool execution. Gemini retrieves CPCB telemetry and replies naturally. When I interrupt to ask about windows, playback halts instantly. Our four-tier fallback guarantees seamless operation across ElevenLabs, Web Speech API, text chat, and offline mode."*

---

#### **1:25 – 1:55 | Scene 4: Air Intelligence & Scientific What-If Simulator**
- **Visuals:** Switch to **Air Intelligence**. Show Bhubaneswar with CPCB NAQI 142 (Moderate), 6 criteria pollutants, and interactive Leaflet map. Point out Data Provenance badges (*Measured vs Modelled vs Derived*). Open the **What-If Scenario Simulator**, set PM2.5 to 220 µg/m³, and demonstrate the instant `SIMULATED SCENARIO` calculation.
- **Narrator Voiceover:**
  > *"In Air Intelligence, PRANVYRA displays all 6 criteria pollutants with individual sub-indices. Ground sensors are tagged MEASURED, atmospheric chemical forecasts are tagged MODELLED, and our what-if scenario simulator is explicitly isolated so test scenarios are never confused with live telemetry."*

---

#### **1:55 – 2:25 | Scene 5: Family Planner & Indoor Air Audit**
- **Visuals:** Click **Family Planner**. Show demographic risk selections (*Infants*, *Senior Citizens*, *Two-Wheeler Commute*). Click *"Generate Tailored Family Plan"*. Show tailored defense cards with non-medical disclaimers. Switch to **Indoor Air**, audit the *Living Room* with *Incense / Mosquito Coils*, and demonstrate budget-bracketed mitigations starting from ₹0 wet mopping to <₹500 door sweeps.
- **Narrator Voiceover:**
  > *"Our Family Planner protects high-risk members, mandating authenticated N95 respirators over ineffective cloth masks for two-wheeler commuters. In Indoor Air, we audit room-by-room risks, emphasizing that 60% of particulate exposure happens indoors from cooking fumes and dry sweeping, providing actionable mitigations under ₹500."*

---

#### **2:25 – 2:55 | Scene 6: Daily Routine Optimizer & Green Impact**
- **Visuals:** Click **Daily Routine**. Show the dynamic optimal exercise window (e.g. 12:30 PM – 4:00 PM) based on diurnal boundary layer mixing. Switch to **Green Impact**. Set 14 km daily commute by Metro instead of Car. Show *148 kg avoided CO2e* and *₹2,840 monthly savings* with transparent TERI/BEE citations.
- **Narrator Voiceover:**
  > *"Our Daily Routine Optimizer calculates the optimal midday outdoor window based on solar convective dispersion. In Green Impact, citizens calculate their contribution: switching a 14-km commute to metro rail saves 148 kg of CO2e and over ₹2,800 monthly, transparently separating greenhouse gases from local toxic air pollutants."*

---

#### **2:55 – 3:25 | Scene 7: Community Action & Civic RWA Bulletin**
- **Visuals:** Navigate to **Community**. Show civic hazard reporting with photo upload preview tagged `UNVERIFIED`. Click **Generate WhatsApp Bulletin** for *Green Enclave RWA*. Show the formatted bulletin with emojis and community checklist. Click *Copy to Clipboard*.
- **Narrator Voiceover:**
  > *"Clean air requires community solidarity. Citizens can report open leaf burning, clearly labeled UNVERIFIED to avoid panic. With one click, RWA secretaries can generate a ready-to-share WhatsApp clean-air advisory with actionable colony rules like wet-sprinkling roads before sweeping."*

---

#### **3:25 – 3:50 | Scene 8: Contact & Feedback System + Automated Test Suite**
- **Visuals:** Click **CONTACT & FEEDBACK** in the header. Show creator information (*Badal Kumar Sahu, badalsahu200ns@gmail.com, portfolio, LinkedIn*). Fill in feedback and demonstrate the live word counter (`32 / 1000 words`). Submit feedback and showcase the generated Reference ID (`FB-XXXXXX`). Flash terminal showing **29 automated tests passing** (19 backend + 10 frontend) with zero secrets leaked.
- **Narrator Voiceover:**
  > *"Users can connect directly with me via our accessible Feedback Dialog, featuring a 1,000-word live counter and automated reference IDs. With 29 automated tests passing across backend and frontend, and zero secrets leaked, PRANVYRA is production-ready. Breathe better. Live smarter."*
