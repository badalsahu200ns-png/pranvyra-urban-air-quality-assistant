# PRANVYRA — Data Source & Scientific Integrity Audit

**Audit Date:** 2026-11-25  
**Workspace:** `D:\PRANVYR`

This audit evaluates every environmental data source against the scientific transparency rules in Phase 2.

---

## 1. Data Source Inventory & Actual Behavior

| Integration | Claimed Behavior | Actual Implementation | Provenance Honesty Rating |
|---|---|---|---|
| **Open-Meteo Air Quality** (`open_meteo.py`) | Live CAMS/SILAM atmospheric chemistry telemetry | Calls `https://air-quality-api.open-meteo.com/v1/air-quality` (`timeout=0.8s`). Converts CO from µg/m³ to mg/m³. On failure/non-200, uses `CITY_BASELINES`. | **DEFECTIVE** — Non-200 HTTP responses silently return hardcoded `CITY_BASELINES` still labelled `"MODELLED (Atmospheric Chemical Transport Assimilation)"` with empty `warnings`. Partial failures (AQ succeeds, Met fails) silently mix live + baseline data. |
| **Open-Meteo Geocoding** (`open_meteo.py`) | Resolves any Indian city/locality via `geocoding-api.open-meteo.com` | Checks 10-city `INDIAN_CITIES_REGISTRY`, then calls Open-Meteo geocoder (`timeout=0.8s`). | **CRITICAL DEFECT (Wrong-City Fallback)** — Line 66: if geocoder fails or returns 0 results (e.g., invalid city `"Atlantis"` or `"Shimla"` offline), silently returns `{"name": city_query.title(), "state": "India", "lat": 20.2961, "lon": 85.8245}` (Bhubaneswar's coordinates!) and then looks up `CITY_BASELINES["bhubaneswar"]`. |
| **Open-Meteo Forecast** (`open_meteo.py` `generate_forecast_trends`) | Modelled 24h & 5-day AQI forecast | Does **NOT** call Open-Meteo forecast endpoint. Multiplies `base_aqi` by hardcoded 24h `diurnal_factors` and linear `drift`, derives PM2.5 (`val * 0.55`) and PM10 (`val * 0.95`). | **MISLABELLED** — Synthetic mathematical curve is labelled `"MODELLED (Atmospheric Chemical Transport CAMS / SILAM)"`. |
| **OpenAQ / CPCB CAAQMS** (`openaq.py`) | Real ground-station telemetry via OpenAQ v2 & CPCB/SPCB | Does **NOT** call OpenAQ API (`api.openaq.org` is never referenced in code). Uses hardcoded `STATIONS_DATABASE` for 10 cities; fabricates `f"{city_name.title()} District CAAQMS Station"` (`3.5 km`) for any other city; stamps current UTC hour as `last_updated`. | **MISLABELLED / FABRICATED** — Hardcoded registry entries and fabricated unknown-city stations are labelled `"provenance": "MEASURED"` and `"source": "CPCB / SPCB Ground Station (CAAQMS Network)"`. |
| **Open-Meteo Weather** (`weather_service.py`) | Live weather + 15-min cache + offline baseline | Calls `api.open-meteo.com/v1/forecast` (`timeout=1.0s`). Properly sets `is_live=True` and `provenance="MEASURED_MODELLED..."` on HTTP 200, else `VALIDATED_REGIONAL_BASELINE`. | **PARTIAL DEFECT** — For unknown cities offline, line 169 silently falls back to `CITY_WEATHER_BASELINES["bhubaneswar"]` without warning that Bhubaneswar weather is being shown for another city. |
| **CPCB NAQI Engine** (`cpcb_aqi.py`) | Official Indian National Air Quality Index | Implements CPCB breakpoints for PM2.5, PM10, NO2, SO2, CO (mg/m³), O3 with half-up rounding, continuous transition bridges, and 500 cap. | **MOSTLY SOUND, 1 BUG** — Line 146 (`if not has_particulates and max_sub_index == 0`) permits computing AQI without PM2.5 or PM10 if any gas is >0; also CPCB's 3-pollutant minimum rule (including PM2.5 or PM10) is not enforced or disclosed. |
| **Route Exposure** (`routing.py`) | Station buffer sampling along real routes | Hardcodes only Delhi and Bhubaneswar coordinates/PM2.5 (`98.0` vs `54.0` µg/m³), `freshness_minutes=15`, `data_coverage_percentage=88.0`, `uncertainty_rating="LOW"`. Any other city gets Bhubaneswar coordinates & values. | **FABRICATED / WRONG-CITY FALLBACK** |
| **Client Fallbacks** (`frontend/src/services/api.ts`) | Offline resilience | On backend error, returns hardcoded Bhubaneswar coordinates, AQI 142, `OD_BBSR_01` (`MEASURED`), and weather for any city. | **WRONG-CITY FALLBACK & MISLABELLED** |

---

## 2. Provenance Model Gaps Against Phase 2 Requirements

Every observation currently lacks several mandatory provenance fields:
1. **Per-Pollutant Provenance:** Pollutants are flat floats (`pm25: 48.0`); no per-pollutant unit, observation timestamp, retrieval timestamp, missing-data status, or validation status.
2. **Observation vs Retrieval Timestamp:** Only a single `timestamp` string (retrieval time in `datetime.utcnow()`) is returned; Open-Meteo's actual `current.time` is discarded in `open_meteo.py`.
3. **Data Freshness:** No freshness age calculation or stale-reading warning (`> 2 hours`, `> 6 hours`, etc.).
4. **Coordinate & Bounds Validation:** No validation of `lat` (`[-90, 90]`, India bounds) or `lon` (`[-180, 180]`), negative concentrations from upstream, or unit mismatches (`CO` µg/m³ vs mg/m³).
5. **Measured vs Modelled vs Forecast vs Synthetic:** Currently blurred in `openaq.py`, `open_meteo.py`, `routing.py`, and `api.ts`.
6. **AQI Standard Identification:** Mostly labelled `CPCB NAQI`, except `AirIntelligence.tsx` line 137 labels `30 µg/m³ (CPCB)` as "Safe Limit" (actually CPCB Good upper bound is 30, 24-hr NAAQS standard is 60 µg/m³).
7. **Duplicate Observations / Inconsistent Timestamps:** Not handled or tested anywhere.
