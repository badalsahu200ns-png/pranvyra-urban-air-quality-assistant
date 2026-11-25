"""
Data Provenance & Scientific Validation Utilities for PRANVYRA.
Enforces strict validation of coordinates, pollutant units, concentrations,
timestamps, freshness, duplicate observations, and observation classification
(measured, modelled, forecast, simulated, unavailable).
"""
import math
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple


# Canonical pollutant units expected by the CPCB NAQI engine
CANONICAL_UNITS: Dict[str, str] = {
    "pm25": "ug/m3",
    "pm10": "ug/m3",
    "no2": "ug/m3",
    "so2": "ug/m3",
    "co": "mg/m3",
    "o3": "ug/m3",
}

# Plausible upper physical bounds to catch unit errors or sensor faults
POLLUTANT_BOUNDS: Dict[str, Tuple[float, float]] = {
    "pm25": (0.0, 2000.0),
    "pm10": (0.0, 3000.0),
    "no2": (0.0, 2000.0),
    "so2": (0.0, 3000.0),
    "co": (0.0, 150.0),
    "o3": (0.0, 1500.0),
}


def utc_now_iso() -> str:
    """Returns timezone-aware current UTC timestamp in ISO-8601 Z format."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_iso_timestamp(ts: Optional[str]) -> Optional[datetime]:
    """Parses an ISO-8601 timestamp (with or without Z/offset) into UTC datetime."""
    if not ts or not isinstance(ts, str):
        return None
    cleaned = ts.strip()
    if not cleaned:
        return None
    try:
        if cleaned.endswith("Z"):
            cleaned = cleaned[:-1] + "+00:00"
        dt = datetime.fromisoformat(cleaned)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        return None


def validate_coordinates(lat: Optional[float], lon: Optional[float]) -> Tuple[bool, Optional[str]]:
    """Validates geographic coordinates are present, finite, and within WGS84 bounds."""
    if lat is None or lon is None:
        return False, "Missing latitude or longitude coordinates."
    if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
        return False, "Coordinates must be numeric."
    if not (math.isfinite(lat) and math.isfinite(lon)):
        return False, "Coordinates must be finite numbers."
    if not (-90.0 <= lat <= 90.0) or not (-180.0 <= lon <= 180.0):
        return False, f"Coordinates out of valid range: ({lat}, {lon})."
    return True, None


def normalize_unit_string(unit: Optional[str]) -> str:
    """Normalizes common microgram/milligram unit notations."""
    if not unit or not isinstance(unit, str):
        return ""
    u = unit.strip().lower()
    u = u.replace("µ", "u").replace("μ", "u").replace("³", "3").replace(" ", "")
    return u


def normalize_pollutant_value(
    pollutant: str,
    value: Any,
    unit: Optional[str] = None,
) -> Tuple[Optional[float], str, str]:
    """
    Validates and normalizes a pollutant concentration to canonical CPCB units.
    Returns (normalized_value_or_None, canonical_unit, validation_status).
    """
    pol = pollutant.lower().strip()
    canonical_unit = CANONICAL_UNITS.get(pol, "ug/m3")

    if value is None:
        return None, canonical_unit, "missing"

    try:
        num = float(value)
    except (TypeError, ValueError):
        return None, canonical_unit, "invalid_value"

    if not math.isfinite(num) or num < 0.0:
        return None, canonical_unit, "out_of_range"

    norm_u = normalize_unit_string(unit) if unit is not None else normalize_unit_string(canonical_unit)

    if pol == "co":
        if norm_u in ("mg/m3", ""):
            converted = num
        elif norm_u in ("ug/m3", "ug/m^3"):
            converted = round(num / 1000.0, 4)
        else:
            return None, canonical_unit, "invalid_unit"
    else:
        if norm_u in ("ug/m3", "ug/m^3", ""):
            converted = num
        elif norm_u in ("mg/m3", "mg/m^3"):
            converted = round(num * 1000.0, 4)
        else:
            return None, canonical_unit, "invalid_unit"

    low, high = POLLUTANT_BOUNDS.get(pol, (0.0, 5000.0))
    if not (low <= converted <= high):
        return None, canonical_unit, "out_of_range"

    return round(converted, 3), canonical_unit, "valid"


def assess_timestamp_freshness(
    observation_ts: Optional[str],
    retrieval_ts: Optional[str] = None,
    max_age_hours: float = 6.0,
    max_future_minutes: float = 15.0,
) -> Tuple[str, str]:
    """
    Evaluates timestamp consistency and data freshness.
    Returns (freshness_status, validation_status):
      freshness_status: 'fresh' | 'stale' | 'unknown'
      validation_status: 'valid' | 'stale' | 'inconsistent_timestamp' | 'missing_timestamp'
    """
    obs_dt = parse_iso_timestamp(observation_ts)
    if obs_dt is None:
        return "unknown", "missing_timestamp"

    ret_dt = parse_iso_timestamp(retrieval_ts) or datetime.now(timezone.utc)
    delta_seconds = (ret_dt - obs_dt).total_seconds()

    if delta_seconds < -(max_future_minutes * 60.0):
        return "unknown", "inconsistent_timestamp"

    if delta_seconds > max_age_hours * 3600.0:
        return "stale", "stale"

    return "fresh", "valid"


def build_observation_record(
    *,
    provider: str,
    location: str,
    latitude: Optional[float],
    longitude: Optional[float],
    pollutant: str,
    concentration: Optional[float],
    unit: str,
    observation_timestamp: Optional[str],
    retrieval_timestamp: str,
    observation_type: str,
    source_attribution: str,
    data_freshness: str,
    missing_data_status: str,
    validation_status: str,
) -> Dict[str, Any]:
    """Builds a structured observation record matching ObservationRecord schema."""
    return {
        "provider": provider,
        "location": location,
        "latitude": latitude,
        "longitude": longitude,
        "pollutant": pollutant.upper(),
        "concentration": concentration,
        "unit": unit,
        "observation_timestamp": observation_timestamp,
        "retrieval_timestamp": retrieval_timestamp,
        "observation_type": observation_type,
        "source_attribution": source_attribution,
        "data_freshness": data_freshness,
        "missing_data_status": missing_data_status,
        "validation_status": validation_status,
    }


def deduplicate_observations(records: List[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], int]:
    """
    Deduplicates observation records by (provider, pollutant, observation_timestamp, lat, lon).
    Retains valid/non-missing records over invalid/missing duplicates.
    Returns (deduplicated_list, duplicate_count).
    """
    seen: Dict[Tuple[Any, ...], Dict[str, Any]] = {}
    duplicates = 0

    for rec in records:
        lat = rec.get("latitude")
        lon = rec.get("longitude")
        key = (
            str(rec.get("provider", "")).lower(),
            str(rec.get("pollutant", "")).lower(),
            str(rec.get("observation_timestamp") or ""),
            round(float(lat), 4) if isinstance(lat, (int, float)) else None,
            round(float(lon), 4) if isinstance(lon, (int, float)) else None,
        )
        if key not in seen:
            seen[key] = rec
        else:
            duplicates += 1
            existing = seen[key]
            # Prefer record with a valid concentration if existing was missing/invalid
            if existing.get("validation_status") != "valid" and rec.get("validation_status") == "valid":
                seen[key] = rec

    return list(seen.values()), duplicates
