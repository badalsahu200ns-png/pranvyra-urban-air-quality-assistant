# Exposure-Aware Clean Route Planner — Methodology & Scientific Foundations

**Platform:** PRANVYRA (प्राणवीरा)  
**Module Name:** Exposure-Aware Clean Route Planner  
**Developer:** Badal Kumar Sahu  

---

## 1. Problem Statement & Motivation

Traditional navigation systems (Google Maps, Apple Maps) optimize exclusively for travel time or shortest distance. In heavily polluted Indian metropolitan regions, the shortest route is frequently an arterial highway (e.g. NH-16, Delhi Ring Road) where stop-and-go congestion creates intense micro-environmental spikes of diesel soot, black carbon, and ultrafine particulates directly at tailpipe height.

A commuter choosing a slightly longer route through secondary, tree-lined residential or institutional avenues can significantly reduce cumulative particulate inhalation.

---

## 2. Spatial Sampling & Exposure Calculation

Inspired by open-source systems `AQI-Navigation` and `Green Paths`, PRANVYRA implements spatial buffer sampling along route waypoints:

```
Route A (Arterial Highway):
[Origin] ───────► (Waypoint 1) ───────► (Waypoint 2) ───────► [Destination]
                   │                     │
             ~1.8 km to Station    ~2.4 km to Station
             PM2.5: 98 µg/m³       PM2.5: 106 µg/m³
             Exposure: 40.0 µg·h/m³ (HIGH traffic proximity)

Route B (Green Bypass):
[Origin] ───╲                         ╱───► [Destination]
              (Waypoint 1) ── (Waypoint 2)
                   │             │
             ~1.2 km to Station  ~2.0 km to Station
             PM2.5: 54 µg/m³     PM2.5: 48 µg/m³
             Exposure: 25.2 µg·h/m³ (LOW traffic proximity)
             *37% Lower Exposure despite 1.4 km extra distance*
```

### Cumulative Exposure Indicator:
$$E_{\text{route}} = \overline{C_{\text{PM2.5}}} \times \left(\frac{\text{Duration (minutes)}}{60}\right) \quad (\mu g \cdot h / m^3)$$

Where:
- $\overline{C_{\text{PM2.5}}}$ is the distance-weighted average $PM_{2.5}$ concentration sampled from active CAAQMS monitoring stations within the spatial buffer.
- Duration is calculated dynamically from route distance and travel mode speed (Walking: 4.8 km/h, Cycling: 14 km/h, Driving: 28 km/h).

---

## 3. Data Coverage & Uncertainty Rating

To maintain scientific integrity, every route option discloses its coverage quality:

1. **Active Station Coverage Percentage:**
   The proportion of the route polyline lying within a 5 km buffer radius of an active, reporting CAAQMS ground station.
2. **Uncertainty Rating:**
   - `LOW`: Continuous coverage within 3.5 km of active stations with telemetry freshness < 60 minutes.
   - `MODERATE`: Stations between 3.5 km and 8.0 km away; interpolation model applied.
   - `HIGH`: Stations > 8.0 km away or older than 120 minutes.

---

## 4. Truthful Environmental Science & Sparse Coverage Fallback

PRANVYRA adheres strictly to truthful environmental reporting:

- **Zero Hallucination:** PRANVYRA never invents station readings or fabricates micro-route pollution scores.
- **Sparse Coverage Safe State:** When the user queries routes in areas where monitoring station coverage is sparse (>10 km away or coverage percentage < 40%), the system sets `has_sufficient_coverage: false` and displays:
  > *"Insufficient environmental coverage for a reliable pollution comparison. Environmental recommendations are deferred to protect scientific accuracy."*
- **Non-Guarantee Disclosure:** The system explicitly states that station-based spatial interpolation carries uncertainty in micro-corridors and never promises any route is 100% exposure-free.
