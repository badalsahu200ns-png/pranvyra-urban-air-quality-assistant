# PRANVYRA — Implementation Roadmap

**Date:** November 18, 2026  
**Developer:** Badal Kumar Sahu  

This roadmap details the sequential, risk-controlled phases of implementation.

---

## Roadmap Phases

```
+-------------------------------------------------------------------------------+
| PHASE 0: Baseline Audit, Open-Source Research & Attribution Docs (DONE)       |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 1: PRANVYRA VOICE (Repair, Renaming, Multi-State UX, Onboarding)        |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 2: Personalisation, Theme Customisation & User Background Upload        |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 3: Family Air Guardian (Household Layer, Routines, Prioritized Actions) |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 4: Indoor Air Action Engine (Room-Check Logic, Sensor Adapters, CSV)    |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 5: Flagship AI Daily Life Planner & Personal Exposure Intelligence      |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 6: Exposure-Aware Route Planner (Geometry Sampling, Coverage Analysis)  |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 7: Gemini Tools & Voice Integration (Tools 12-17, Structured Responses) |
+---------------------------------------+---------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------------+
| PHASE 8: Full Regression Testing, Security Verification & Production Build    |
+-------------------------------------------------------------------------------+
```

---

## Risk Management & Verification Strategy

1. **CPCB Math Invariance:** Any code change touching `cpcb_aqi.py` or NAQI calculations must run the 25 backend unit tests immediately.
2. **Zero Secret Leakage:** Production builds must be scanned after each phase using `frontend/tests/smoke_test.mjs` to ensure no API key or token enters client bundles.
3. **No Breaking Changes:** Existing API routes (`/api/air-quality/*`, `/api/weather/*`, `/api/voice/*`, etc.) must remain backward-compatible.
4. **Fallback Resilience:** Every new external integration (OSRM, routing, sensor CSV, photo upload) must include offline baseline fallback handling.
