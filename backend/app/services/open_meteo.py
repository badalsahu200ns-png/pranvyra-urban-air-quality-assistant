"""
Open-Meteo Air Quality & Geocoding Service Adapter.

Scientific Integrity Rules:
- Never silently substitute Bhubaneswar or any other city when geocoding fails.
- Never inject static baselines or synthetic pollutant readings when live data is missing.
- Validate coordinates, units, numeric ranges, timestamps, and duplicates.
- Clearly classify data as modelled, forecast, or unavailable.
"""
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import requests

from app.services.cpcb_aqi import compute_indian_naqi, get_aqi_category_bilingual
from app.services.provenance import (
    CANONICAL_UNITS,
    assess_timestamp_freshness,
    build_observation_record,
    deduplicate_observations,
    normalize_pollutant_value,
    utc_now_iso,
    validate_coordinates,
)

logger = logging.getLogger(__name__)


class LocationResolutionError(ValueError):
    """Raised when a requested city or locality cannot be resolved to valid coordinates."""


INDIAN_CITIES_REGISTRY = {
    "bhubaneswar": {"name": "Bhubaneswar", "state": "Odisha", "lat": 20.2961, "lon": 85.8245},
    "delhi": {"name": "Delhi", "state": "Delhi", "lat": 28.6139, "lon": 77.2090},
    "mumbai": {"name": "Mumbai", "state": "Maharashtra", "lat": 19.0760, "lon": 72.8777},
    "bengaluru": {"name": "Bengaluru", "state": "Karnataka", "lat": 12.9716, "lon": 77.5946},
    "kolkata": {"name": "Kolkata", "state": "West Bengal", "lat": 22.5726, "lon": 88.3639},
    "chennai": {"name": "Chennai", "state": "Tamil Nadu", "lat": 13.0827, "lon": 80.2707},
    "hyderabad": {"name": "Hyderabad", "state": "Telangana", "lat": 17.3850, "lon": 78.4867},
    "lucknow": {"name": "Lucknow", "state": "Uttar Pradesh", "lat": 26.8467, "lon": 80.9462},
    "patna": {"name": "Patna", "state": "Bihar", "lat": 25.5941, "lon": 85.1376},
    "pune": {"name": "Pune", "state": "Maharashtra", "lat": 18.5204, "lon": 73.8567},
}

OPEN_METEO_FIELD_MAP = {
    "pm25": "pm2_5",
    "pm10": "pm10",
    "no2": "nitrogen_dioxide",
    "so2": "sulphur_dioxide",
    "co": "carbon_monoxide",
    "o3": "ozone",
}


def geocode_indian_city(city_query: str) -> Dict[str, Any]:
    """
    Resolves an Indian city or locality to geographic coordinates.
    Never falls back to Bhubaneswar when unknown or offline.
    """
    cleaned = (city_query or "").strip().lower()
    if not cleaned:
        raise ValueError("City name cannot be empty.")

    if cleaned in INDIAN_CITIES_REGISTRY:
        return dict(INDIAN_CITIES_REGISTRY[cleaned])

    try:
        resp = requests.get(
            "https://geocoding-api.open-meteo.com/v1/search",
            params={"name": city_query.strip(), "count": 1, "language": "en", "format": "json", "country_code": "IN"},
            timeout=3.0,
        )
        if resp.status_code != 200:
            raise LocationResolutionError(
                f"Geocoding service returned HTTP {resp.status_code} for '{city_query.strip()}'."
            )
        data = resp.json()
        results = data.get("results") or []
        if not results:
            raise LocationResolutionError(
                f"Location '{city_query.strip()}' was not found in India."
            )
        r = results[0]
        lat = r.get("latitude")
        lon = r.get("longitude")
        valid, err = validate_coordinates(lat, lon)
        if not valid:
            raise LocationResolutionError(err or "Geocoding returned invalid coordinates.")
        return {
            "name": r.get("name", city_query.strip()),
            "state": r.get("admin1", "India"),
            "lat": float(lat),
            "lon": float(lon),
        }
    except LocationResolutionError:
        raise
    except requests.RequestException as exc:
        logger.warning("Geocoding request failed for '%s': %s", city_query, exc)
        raise LocationResolutionError(
            f"Unable to resolve location '{city_query.strip()}': geocoding provider unreachable."
        ) from exc
    except Exception as exc:
        logger.warning("Unexpected geocoding error for '%s': %s", city_query, exc)
        raise LocationResolutionError(
            f"Unable to resolve location '{city_query.strip()}'."
        ) from exc


def fetch_live_air_quality_data(lat: float, lon: float, city_name: str) -> Dict[str, Any]:
    """
    Fetches modelled atmospheric pollutant concentrations and meteorological parameters
    from Open-Meteo. Never injects synthetic baselines when the provider fails.
    """
    retrieval_ts = utc_now_iso()
    pollutants_data: Dict[str, Optional[float]] = {k: None for k in OPEN_METEO_FIELD_MAP}
    warnings: List[str] = []
    observation_records: List[Dict[str, Any]] = []

    coords_ok, coord_err = validate_coordinates(lat, lon)
    if not coords_ok:
        naqi_unavail = compute_indian_naqi(pollutants_data)
        return {
            "status": "unavailable",
            "error_detail": coord_err,
            "pollutants": pollutants_data,
            "weather": {
                "temperature_c": None,
                "relative_humidity": None,
                "wind_speed_kmh": None,
                "wind_direction_deg": None,
                "weather_condition": "Unavailable",
                "uv_index": None,
                "last_updated": None,
                "status": "unavailable",
            },
            "naqi": naqi_unavail,
            "source": "Open-Meteo Air Quality Service (Validation Failed)",
            "provenance": "UNAVAILABLE (Invalid or missing geographic coordinates)",
            "observation_type": "unavailable",
            "observation_timestamp": None,
            "retrieval_timestamp": retrieval_ts,
            "freshness_status": "unavailable",
            "missing_data_status": "unavailable",
            "validation_status": "missing_coordinates",
            "observations": [],
            "warnings": [coord_err or "Invalid coordinates."],
            "timestamp": retrieval_ts,
        }

    weather_data: Dict[str, Any] = {
        "temperature_c": None,
        "relative_humidity": None,
        "wind_speed_kmh": None,
        "wind_direction_deg": None,
        "weather_condition": "Unavailable",
        "uv_index": None,
        "last_updated": None,
        "status": "unavailable",
    }

    aq_available = False
    aq_error: Optional[str] = None
    obs_timestamp: Optional[str] = None
    freshness_status = "unavailable"
    ts_validation = "missing_timestamp"

    try:
        aq_resp = requests.get(
            "https://air-quality-api.open-meteo.com/v1/air-quality",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
                "timezone": "UTC",
            },
            timeout=3.0,
        )
        if aq_resp.status_code != 200:
            aq_error = f"Open-Meteo Air Quality API returned HTTP {aq_resp.status_code}."
            warnings.append(aq_error)
        else:
            aq_json = aq_resp.json()
            cur = aq_json.get("current") or {}
            units = aq_json.get("current_units") or {}
            raw_time = cur.get("time")
            if raw_time and isinstance(raw_time, str) and not raw_time.endswith("Z") and "+" not in raw_time:
                obs_timestamp = raw_time + ":00Z" if len(raw_time) == 16 else raw_time + "Z"
            else:
                obs_timestamp = raw_time

            freshness_status, ts_validation = assess_timestamp_freshness(obs_timestamp, retrieval_ts)
            if ts_validation == "inconsistent_timestamp":
                warnings.append(f"Inconsistent observation timestamp received from Open-Meteo: {obs_timestamp}.")
            elif ts_validation == "stale":
                warnings.append(f"Modelled observation timestamp is stale ({obs_timestamp}).")
            elif ts_validation == "missing_timestamp":
                warnings.append("Open-Meteo response omitted observation timestamp.")

            if cur:
                aq_available = True
                for pol, api_field in OPEN_METEO_FIELD_MAP.items():
                    raw_val = cur.get(api_field)
                    raw_unit = units.get(api_field)
                    norm_val, canon_unit, val_status = normalize_pollutant_value(pol, raw_val, raw_unit)
                    if val_status == "valid" and ts_validation == "inconsistent_timestamp":
                        # Exclude inconsistent-timestamp values from CPCB index calculation
                        pollutants_data[pol] = None
                        rec_val_status = "inconsistent_timestamp"
                    else:
                        pollutants_data[pol] = norm_val
                        rec_val_status = "stale" if (val_status == "valid" and freshness_status == "stale") else val_status

                    if val_status in ("invalid_unit", "out_of_range", "invalid_value"):
                        warnings.append(
                            f"Rejected {pol.upper()} reading from Open-Meteo ({val_status}; unit={raw_unit})."
                        )

                    observation_records.append(
                        build_observation_record(
                            provider="Open-Meteo CAMS/SILAM",
                            location=city_name,
                            latitude=lat,
                            longitude=lon,
                            pollutant=pol,
                            concentration=norm_val if rec_val_status in ("valid", "stale") else None,
                            unit=canon_unit,
                            observation_timestamp=obs_timestamp,
                            retrieval_timestamp=retrieval_ts,
                            observation_type="modelled",
                            source_attribution="Open-Meteo Air Quality Model (CAMS / SILAM)",
                            data_freshness=freshness_status,
                            missing_data_status="present" if norm_val is not None else "missing",
                            validation_status=rec_val_status,
                        )
                    )
    except requests.Timeout:
        aq_error = "Open-Meteo Air Quality API request timed out."
        warnings.append(aq_error)
        logger.warning("Open-Meteo AQ timeout for %s (%s, %s)", city_name, lat, lon)
    except requests.RequestException as exc:
        aq_error = "Open-Meteo Air Quality API unreachable."
        warnings.append(aq_error)
        logger.warning("Open-Meteo AQ error for %s: %s", city_name, exc)
    except Exception as exc:
        aq_error = "Unexpected error parsing Open-Meteo Air Quality data."
        warnings.append(aq_error)
        logger.warning("Unexpected Open-Meteo AQ parse error for %s: %s", city_name, exc)

    # Fetch accompanying meteorological snapshot (failure does not fabricate values)
    try:
        met_resp = requests.get(
            "https://api.open-meteo.com/v1/forecast",
            params={
                "latitude": lat,
                "longitude": lon,
                "current": "temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code",
                "timezone": "UTC",
            },
            timeout=3.0,
        )
        if met_resp.status_code == 200:
            cur_met = met_resp.json().get("current") or {}
            if cur_met:
                weather_data["temperature_c"] = float(cur_met["temperature_2m"]) if cur_met.get("temperature_2m") is not None else None
                weather_data["relative_humidity"] = float(cur_met["relative_humidity_2m"]) if cur_met.get("relative_humidity_2m") is not None else None
                weather_data["wind_speed_kmh"] = float(cur_met["wind_speed_10m"]) if cur_met.get("wind_speed_10m") is not None else None
                weather_data["wind_direction_deg"] = float(cur_met["wind_direction_10m"]) if cur_met.get("wind_direction_10m") is not None else None
                weather_data["weather_condition"] = "Modelled Surface Met"
                weather_data["last_updated"] = cur_met.get("time") or retrieval_ts
                weather_data["status"] = "ok"
    except Exception as exc:
        logger.warning("Open-Meteo weather snapshot failed for %s: %s", city_name, exc)
        warnings.append("Associated meteorological snapshot unavailable from Open-Meteo.")

    deduped_obs, dup_count = deduplicate_observations(observation_records)
    if dup_count > 0:
        warnings.append(f"Removed {dup_count} duplicate observation record(s).")

    naqi_result = compute_indian_naqi(pollutants_data)
    present_count = sum(1 for v in pollutants_data.values() if v is not None)

    if not aq_available or not naqi_result["is_valid"]:
        status = "partial" if present_count > 0 else "unavailable"
        missing_status = "partial" if present_count > 0 else "unavailable"
        obs_type = "modelled" if present_count > 0 else "unavailable"
        source_attribution = "Open-Meteo Air Quality Service (Unavailable)" if present_count == 0 else "Open-Meteo Air Quality Model (Incomplete Pollutants)"
        provenance = (
            "UNAVAILABLE (Live Open-Meteo Air Quality telemetry unreachable)"
            if not aq_available
            else "UNAVAILABLE (Insufficient particulate data for CPCB NAQI)"
        )
        val_status = ts_validation if aq_available else "unavailable"
    else:
        status = "ok" if present_count == len(OPEN_METEO_FIELD_MAP) else "partial"
        missing_status = "complete" if present_count == len(OPEN_METEO_FIELD_MAP) else "partial"
        obs_type = "modelled"
        source_attribution = "Open-Meteo Air Quality Model (CAMS / SILAM)"
        provenance = "MODELLED (Open-Meteo CAMS / SILAM Atmospheric Model; CPCB NAQI derived)"
        val_status = "stale" if freshness_status == "stale" else "valid"

    return {
        "status": status,
        "error_detail": aq_error,
        "pollutants": pollutants_data,
        "weather": weather_data,
        "naqi": naqi_result,
        "source": source_attribution,
        "provenance": provenance,
        "observation_type": obs_type,
        "observation_timestamp": obs_timestamp,
        "retrieval_timestamp": retrieval_ts,
        "freshness_status": freshness_status if aq_available else "unavailable",
        "missing_data_status": missing_status,
        "validation_status": val_status,
        "observations": deduped_obs,
        "warnings": warnings,
        "timestamp": retrieval_ts,
    }


def fetch_live_air_quality_forecast(lat: float, lon: float, city_name: str) -> Dict[str, Any]:
    """
    Fetches real 24-hour hourly and 5-day daily CAMS/SILAM air quality forecasts
    from Open-Meteo. Never fabricates diurnal curves when the provider is unreachable.
    """
    retrieval_ts = utc_now_iso()
    coords_ok, coord_err = validate_coordinates(lat, lon)
    if not coords_ok:
        return {
            "status": "unavailable",
            "error_detail": coord_err,
            "hourly_trends": [],
            "daily_projections": [],
            "forecast_provenance": "UNAVAILABLE (Invalid geographic coordinates)",
            "observation_type": "unavailable",
            "generated_at": retrieval_ts,
            "warnings": [coord_err or "Invalid coordinates."],
        }

    try:
        resp = requests.get(
            "https://air-quality-api.open-meteo.com/v1/air-quality",
            params={
                "latitude": lat,
                "longitude": lon,
                "hourly": "pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone",
                "forecast_days": 5,
                "timezone": "Asia/Kolkata",
            },
            timeout=4.0,
        )
        if resp.status_code != 200:
            msg = f"Open-Meteo Air Quality Forecast API returned HTTP {resp.status_code}."
            return {
                "status": "unavailable",
                "error_detail": msg,
                "hourly_trends": [],
                "daily_projections": [],
                "forecast_provenance": "UNAVAILABLE (Open-Meteo AQ Forecast unreachable)",
                "observation_type": "unavailable",
                "generated_at": retrieval_ts,
                "warnings": [msg],
            }

        data = resp.json()
        hourly = data.get("hourly") or {}
        hourly_units = data.get("hourly_units") or {}
        times = hourly.get("time") or []
        if not times:
            return {
                "status": "unavailable",
                "error_detail": "Open-Meteo returned empty forecast time series.",
                "hourly_trends": [],
                "daily_projections": [],
                "forecast_provenance": "UNAVAILABLE (Empty forecast series)",
                "observation_type": "unavailable",
                "generated_at": retrieval_ts,
                "warnings": ["Open-Meteo returned empty forecast time series."],
            }

        hourly_trends: List[Dict[str, Any]] = []
        daily_buckets: Dict[str, List[int]] = {}

        for i, t_str in enumerate(times):
            pols: Dict[str, Optional[float]] = {}
            for pol, api_field in OPEN_METEO_FIELD_MAP.items():
                arr = hourly.get(api_field) or []
                raw_val = arr[i] if i < len(arr) else None
                norm_val, _, v_status = normalize_pollutant_value(pol, raw_val, hourly_units.get(api_field))
                pols[pol] = norm_val if v_status == "valid" else None

            naqi = compute_indian_naqi(pols)
            aqi_val = naqi["aqi"]
            cat = naqi["category"]

            day_key = t_str.split("T")[0]
            if aqi_val is not None:
                daily_buckets.setdefault(day_key, []).append(aqi_val)

            if i < 24:
                try:
                    dt_h = datetime.fromisoformat(t_str)
                    hour_label = dt_h.strftime("%I %p").lstrip("0")
                except Exception:
                    hour_label = t_str[-5:]
                hourly_trends.append({
                    "timestamp": t_str,
                    "hour_label": hour_label,
                    "aqi": aqi_val,
                    "pm25": pols["pm25"],
                    "pm10": pols["pm10"],
                    "category": cat,
                    "temperature_c": None,
                })

        daily_projections: List[Dict[str, Any]] = []
        for day_key, vals in list(daily_buckets.items())[:5]:
            if not vals:
                continue
            avg_v = int(round(sum(vals) / len(vals)))
            cat, _, _, _ = get_aqi_category_bilingual(avg_v)[:4]
            try:
                day_label = datetime.fromisoformat(day_key).strftime("%a, %b %d")
            except Exception:
                day_label = day_key
            daily_projections.append({
                "date": day_key,
                "day_label": day_label,
                "min_aqi": min(vals),
                "max_aqi": max(vals),
                "avg_aqi": avg_v,
                "category": cat,
                "primary_risk_period": "Morning & Evening Boundary Layer Windows (Model Forecast)",
            })

        return {
            "status": "ok" if (hourly_trends or daily_projections) else "unavailable",
            "error_detail": None,
            "hourly_trends": hourly_trends,
            "daily_projections": daily_projections,
            "forecast_provenance": "FORECAST (Open-Meteo CAMS / SILAM Atmospheric Model)",
            "observation_type": "forecast",
            "generated_at": retrieval_ts,
            "warnings": [],
        }
    except requests.Timeout:
        msg = "Open-Meteo Air Quality Forecast request timed out."
        logger.warning("%s (%s)", msg, city_name)
    except requests.RequestException as exc:
        msg = "Open-Meteo Air Quality Forecast service unreachable."
        logger.warning("%s (%s): %s", msg, city_name, exc)
    except Exception as exc:
        msg = "Failed to parse Open-Meteo Air Quality Forecast response."
        logger.warning("%s (%s): %s", msg, city_name, exc)

    return {
        "status": "unavailable",
        "error_detail": msg,
        "hourly_trends": [],
        "daily_projections": [],
        "forecast_provenance": "UNAVAILABLE (Open-Meteo AQ Forecast unreachable)",
        "observation_type": "unavailable",
        "generated_at": retrieval_ts,
        "warnings": [msg],
    }
