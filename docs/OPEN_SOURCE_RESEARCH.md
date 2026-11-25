# PRANVYRA — Open-Source Intelligence & Architecture Research

**Date:** November 18, 2026  
**Author:** Badal Kumar Sahu (Solo Developer)  
**Objective:** Systematic architectural analysis of 5 reference open-source projects to extract proven engineering patterns, data schemas, mathematical formulations, and integration strategies for PRANVYRA.

---

## 1. Reference Project A: Room-Check

**Repository:** `https://github.com/MWare-7938/Room-Check`  
**License:** MIT License  
**Core Domain:** Indoor Environmental Quality (IEQ) Monitoring & Threshold Evaluation  

### 1.1 Architectural Analysis & Key Modules
Room-Check provides a modular framework for evaluating indoor environmental sensor streams against predefined and user-customizable safety thresholds.
- **Sensor Adapters (`src/roomcheck/adapters`):** Decouples physical sensor protocols (MQTT, HTTP REST, CSV streams) from the core evaluation engine by converting diverse raw vendor payloads into a normalized `SensorReading` dataclass.
- **Threshold Evaluator (`src/roomcheck/evaluator`):** Evaluates normalized parameters individually using distinct mathematical comparison rules (e.g., upper ceiling for CO2 and PM2.5, comfortable bounding bands for temperature and relative humidity).
- **Four-Tier Parameter Status:**
  - `GREEN`: Parameter within optimal healthy thresholds.
  - `YELLOW`: Parameter in warning/actionable stage (sub-optimal ventilation or moderate particulate accumulation).
  - `RED`: Parameter exceeding critical limits (acute ventilation failure or hazardous particulate concentration).
  - `UNKNOWN`: Sensor missing, disconnected, or value null. **Crucial Rule:** UNKNOWN is strictly preserved and never treated as GREEN or safe.
- **Overall Room State:** Evaluates to the most severe valid parameter status, while explicitly listing unmeasured parameters as UNKNOWN.

### 1.2 Adaptation for PRANVYRA (Indian Household Context)
- Do not blindly copy US-specific building codes (e.g. ASHRAE 62.1 commercial standards designed for mechanical HVAC).
- Adopt the Indian National Building Code (NBC 2016) and Central Pollution Control Board indoor recommendations:
  - **$CO_2$ Thresholds:** Primary indicator of air exchange / ventilation.
    - GREEN: $\le 800\text{ ppm}$ (Fresh air ventilation)
    - YELLOW: $801 - 1,200\text{ ppm}$ (Stale air, ventilation recommended)
    - RED: $> 1,200\text{ ppm}$ (High bio-effluent accumulation, cognitive fatigue)
    - UNKNOWN: No $CO_2$ sensor present
  - **$PM_{2.5}$ Thresholds:** Primary indicator of combustion/dust smoke (CPCB 24h standard = $60\ \mu g/m^3$, WHO annual guide = $15\ \mu g/m^3$).
    - GREEN: $\le 30\ \mu g/m^3$
    - YELLOW: $31 - 60\ \mu g/m^3$
    - RED: $> 60\ \mu g/m^3$
    - UNKNOWN: No $PM_{2.5}$ sensor present
  - **Relative Humidity:**
    - GREEN: $35\% - 65\%$
    - YELLOW: $66\% - 75\%$ or $25\% - 34\%$
    - RED: $> 75\%$ (mold & dust mite breeding) or $< 25\%$ (dry airway irritation)
  - **VOC Index:** Sensor-dependent; qualitatively evaluated based on baseline delta.
- **Architectural Principle:** Never combine $CO_2$, VOC, and $PM_{2.5}$ into a single arbitrary "medical safety score". Maintain separate parameter statuses and explain the specific physiological and ventilation significance of each.

---

## 2. Reference Project B: AirSafe

**Repository:** `https://github.com/JLalithKumar/AirSafe`  
**License:** MIT License  
**Core Domain:** Personal Activity-Based Exposure Estimation & School/Household Directives  

### 2.1 Architectural Analysis & Key Concepts
AirSafe introduces personal activity-adjusted environmental guidance:
- **Activity Categories & Respiration Intensity:** Classifies activities into intensity tiers (Resting, Light Walking, Brisk Walking, Running, Cycling, Intense Cardio) to correlate with human minute ventilation volume ($V_E$ in liters/minute).
- **Concentration-Time Metric:** Introduces the fundamental physical exposure equation:
  $$\text{Exposure Indicator} = \text{Ambient Pollutant Concentration } (\mu g/m^3) \times \text{Duration } (h)$$
  Expressed in $\mu g \cdot h / m^3$.
- **Forecast-Aware Scheduling:** Compares current exposure with future projected hourly concentration curves to recommend safer activity windows.
- **School & Vulnerable Group Directives:** Generates rule-based action triggers for sports assemblies, physical education, and outdoor recesses.

### 2.2 Adaptation for PRANVYRA
- **CPCB NAQI Preservation:** Retain India's CPCB National Air Quality Index calculation; do not substitute US EPA AQI breakpoints.
- **Physical Exposure vs Clinical Inhaled Dose:** Clearly distinguish between:
  1. *Ambient Concentration* ($C$ in $\mu g/m^3$)
  2. *Concentration-Time Indicator* ($C \times t$ in $\mu g \cdot h / m^3$)
  3. *Activity-Adjusted Comparative Indicator* (relative index accounting for exertion)
  4. *Actual Personal Measured Inhaled Dose* (strictly requires calibrated personal lung deposition spirometry, which consumer apps cannot measure).
- Never claim that an activity multiplier represents a clinically validated individual dose. Disclose all modeling assumptions and limitations transparently.

---

## 3. Reference Project C: AQI-Navigation

**Repository:** `https://github.com/GANESH-NADKARNI/AQI-Navigation`  
**License:** MIT License  
**Core Domain:** Environmental Routing & Spatial Air Quality Sampling  

### 3.1 Architectural Analysis & Key Concepts
AQI-Navigation integrates spatial graph routing with air quality overlays:
- **Routing Engine Integration (OSRM / OpenStreetMap):** Generates route alternatives (Shortest vs. Alternative) with polyline geometry, distance, and duration.
- **Spatial Polyline Sampling:** Samples geographic coordinates along candidate paths at regular spatial intervals (e.g. every 500m or 1km).
- **Environmental Spatial Association:** Queries spatial air quality stations or nearest grid values for each sampled waypoint.
- **Comparative Route Indicator:** Computes path-integrated pollution exposure to allow users to compare trade-offs between travel duration and environmental quality.

### 3.2 Adaptation for PRANVYRA
- **Avoid Naive City-Wide Averaging:** City-level CPCB station readings must not be misrepresented as street-level micro-climate measurements.
- **Coverage & Uncertainty Disclosure:** Compute the exact distance to the nearest validated environmental monitoring station for each sampled point.
- **Insufficient Coverage State:** If candidate routes are beyond reliable monitoring station radii or satellite model resolution, the platform must display:
  `"Insufficient environmental coverage for a reliable pollution comparison."`
  and avoid declaring an artificial "cleaner winner".
- **Never Label Any Route "Safe":** Commuter routes are comparative, not zero-risk. Commuters should wear N95 respirators regardless of route choice when regional NAQI is Poor or Severe.

---

## 4. Reference Project D: Green Paths

**Repository:** `https://github.com/DigitalGeographyLab/green-path-server` & `green-paths`  
**License:** MIT License  
**Core Domain:** Street Network Graph Modeling with Environmental Edge Attributes  

### 4.1 Architectural Analysis & Key Concepts
Green Paths represents the gold standard in academic urban environmental routing:
- **Graph-Building Pipeline:** Constructs street network graphs from OpenStreetMap data using `igraph`, `geopandas`, and `shapely`.
- **Edge-Level Environmental Cost Functions:** Attributes each street segment with continuous environmental costs (e.g. ambient air quality exposure, traffic noise decibels, urban vegetation index).
- **Multi-Objective Cost Optimization:** Evaluates Pareto-optimal paths balancing travel distance/time against environmental exposure.

### 4.2 Adaptation for PRANVYRA
- **Pragmatic Staging:** Do not import Helsinki-specific environmental datasets or attempt to build an in-memory 50GB spatial graph on the client.
- **Modular Interface:** Build PRANVYRA's Route Engine with a provider abstraction that initially uses OSRM / Google Maps geometry sampling with Open-Meteo & CPCB station telemetry, while maintaining an interface contract ready for future local spatial graph integration.

---

## 5. Reference Project E: Balenair

**Repository:** `https://github.com/balenair/balenair`  
**License:** Apache 2.0  
**Core Domain:** IoT Sensor Architecture & Device Firmware Integration  

### 5.1 Architectural Analysis & Key Concepts
Balenair documents hardware and software integration for open-source indoor air monitors:
- **Multi-Sensor Hardware:** Pairs physical sensor components (Sensirion SCD30 / SCD40 for NDIR CO2, Plantower PMS5003 for laser scattering PM2.5, Sensirion SGP40 for VOC) with single-board microcontrollers.
- **Device-Independent Ingestion:** Decouples physical hardware from cloud storage using lightweight JSON over HTTP and MQTT payloads.
- **Calibration & Measurement Quality:** Emphasizes that low-cost consumer sensors require baseline zeroing and relative humidity correction factors.

### 5.2 Adaptation for PRANVYRA
- **Zero Mandatory Hardware:** Do not require users to buy or assemble custom microcontrollers to use PRANVYRA.
- **Device-Agnostic Sensor Adapter Interface:** Implement backend and frontend ingestion adapters supporting:
  1. *Manual Measurement Input* (user types their meter reading)
  2. *CSV File Ingestion* (imports standard data logs from air meters like Temtop, Qingping, AirVisual, or Inkbird)
  3. *Generic HTTP/JSON Webhook / API Adapter* (ready to receive live feeds from Home Assistant, custom ESP32/Raspberry Pi, or Balenair-style devices).

---

## 6. Synthesis & Architectural Blueprint for PRANVYRA

```
+-----------------------------------------------------------------------------------+
|                        PRANVYRA UNIFIED DECISION-SUPPORT                          |
+-----------------------------------------------------------------------------------+
| 1. INDOOR ACTION ENGINE  <-- Room-Check (Normalized Schema, Parameter Evaluation, |
|                              UNKNOWN handling, 4-tier status) & Balenair Adapters |
|                                                                                   |
| 2. PERSONAL EXPOSURE     <-- AirSafe (Concentration-Time Indicator, Duration,     |
|    INTELLIGENCE              Activity Intensity Multipliers, CPCB Preserved)      |
|                                                                                   |
| 3. EXPOSURE-AWARE ROUTE  <-- AQI-Navigation (Geometry Sampling, Coverage Analysis,|
|    PLANNER                   Shortest vs Alt) & Green Paths (Cost Optimization)   |
|                                                                                   |
| 4. AI DAILY LIFE PLANNER <-- Unified Orchestration Layer combining Family,       |
|                              Indoor, Outdoor, Weather & Route Telemetry           |
+-----------------------------------------------------------------------------------+
```
