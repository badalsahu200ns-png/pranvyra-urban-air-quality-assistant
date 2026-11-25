# PRANVYRA — Architectural Reference Attribution

**Developer:** Badal Kumar Sahu  
**Platform:** PRANVYRA (प्राणवीरा)  

This document acknowledges the architectural concepts, mathematical methodologies, and engineering patterns studied during the development of PRANVYRA's decision-support features. All code in PRANVYRA is written independently and tailored specifically to Indian environmental conditions and the Central Pollution Control Board (CPCB) NAQI standard.

---

## 1. Architectural Concepts Referenced

### 1.1 Indoor Sensor Normalization & Evaluation
- **Concept:** Standardized indoor measurement schema and four-tier threshold evaluation (Optimal, Warning, Critical, Unknown).
- **Inspiration:** Room-Check architecture for decoupling physical device drivers from evaluation logic.
- **PRANVYRA Implementation:** Custom implementation adhering to Indian National Building Code (NBC 2016) and CPCB indoor guidelines, treating unmeasured parameters strictly as `UNKNOWN` rather than safe.

### 1.2 Concentration-Time Exposure Modeling
- **Concept:** Physical equation for pollution exposure ($C \times t$ in $\mu g \cdot h / m^3$) combined with activity intensity tiers.
- **Inspiration:** AirSafe concepts for physical exposure duration tracking.
- **PRANVYRA Implementation:** Preserves CPCB NAQI methodology while calculating transparent concentration-time metrics and activity guidance without making clinical inhaled-dose claims.

### 1.3 Geospatial Polyline Environmental Sampling
- **Concept:** Spatial waypoint sampling along route polylines and comparative exposure indicator calculations.
- **Inspiration:** AQI-Navigation and Green Paths routing concepts.
- **PRANVYRA Implementation:** Modular route engine sampling path geometry, evaluating distance to nearest active CAAQMS monitoring stations, and disclosing environmental data coverage percentages without fabricating street-level readings.

### 1.4 IoT Sensor Ingestion Architecture
- **Concept:** Decoupled multi-sensor adapter interface supporting manual input, CSV batch files, and HTTP/JSON endpoints.
- **Inspiration:** Balenair open-hardware concepts.
- **PRANVYRA Implementation:** Device-independent software adapter layer allowing Indian households to upload logs or connect compatible meters without mandatory proprietary hardware.
