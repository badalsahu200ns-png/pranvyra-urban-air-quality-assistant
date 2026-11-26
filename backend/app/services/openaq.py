"""
Monitoring Station Reference Registry for Indian Ground CAAQMS Locations.
Provides station discovery and nearest-station matching by GPS coordinates.

Scientific Integrity Rules:
- This module is a static station coordinate directory, NOT a live measurement feed.
- Entries are labelled REFERENCE_REGISTRY unless live station telemetry is fetched.
- Never fabricates station names for unknown cities and never substitutes another city.
"""
import math
from typing import List, Dict, Any, Optional
from app.services.provenance import validate_coordinates

CITY_COORDINATES = {
    "bhubaneswar": (20.2961, 85.8245, "Odisha"),
    "delhi": (28.6139, 77.2090, "Delhi"),
    "mumbai": (19.0760, 72.8777, "Maharashtra"),
    "bengaluru": (12.9716, 77.5946, "Karnataka"),
    "kolkata": (22.5726, 88.3639, "West Bengal"),
    "chennai": (13.0827, 80.2707, "Tamil Nadu"),
    "hyderabad": (17.3850, 78.4867, "Telangana"),
    "lucknow": (26.8467, 80.9462, "Uttar Pradesh"),
    "patna": (25.5941, 85.1376, "Bihar"),
    "pune": (18.5204, 73.8567, "Maharashtra"),
}

STATIONS_DATABASE = {
    "bhubaneswar": [
        {"id": "OD_BBSR_01", "name": "IRC Village, Nayapalli CAAQMS", "city": "Bhubaneswar", "state": "Odisha", "distance_km": 2.4, "lat": 20.301, "lon": 85.819},
        {"id": "OD_BBSR_02", "name": "Patia InfoCity Station", "city": "Bhubaneswar", "state": "Odisha", "distance_km": 6.8, "lat": 20.354, "lon": 85.817},
        {"id": "OD_BBSR_03", "name": "Chandrasekharpur OSPCB Ground Station", "city": "Bhubaneswar", "state": "Odisha", "distance_km": 4.1, "lat": 20.322, "lon": 85.820},
        {"id": "OD_BBSR_04", "name": "Palaspalli Airport Road Monitor", "city": "Bhubaneswar", "state": "Odisha", "distance_km": 3.9, "lat": 20.252, "lon": 85.814},
    ],
    "delhi": [
        {"id": "DL_DEL_01", "name": "Anand Vihar DPCC CAAQMS", "city": "Delhi", "state": "Delhi", "distance_km": 5.2, "lat": 28.647, "lon": 77.315},
        {"id": "DL_DEL_02", "name": "Punjabi Bagh Air Station", "city": "Delhi", "state": "Delhi", "distance_km": 7.4, "lat": 28.674, "lon": 77.131},
        {"id": "DL_DEL_03", "name": "Mandir Marg Central Delhi Station", "city": "Delhi", "state": "Delhi", "distance_km": 2.8, "lat": 28.636, "lon": 77.201},
        {"id": "DL_DEL_04", "name": "R K Puram Sector 8 CPCB Station", "city": "Delhi", "state": "Delhi", "distance_km": 6.1, "lat": 28.564, "lon": 77.174},
    ],
    "mumbai": [
        {"id": "MH_MUM_01", "name": "Bandra Kurla Complex (BKC) MPCB", "city": "Mumbai", "state": "Maharashtra", "distance_km": 3.6, "lat": 19.066, "lon": 72.868},
        {"id": "MH_MUM_02", "name": "Colaba Coastal Air Monitor", "city": "Mumbai", "state": "Maharashtra", "distance_km": 8.1, "lat": 18.906, "lon": 72.814},
        {"id": "MH_MUM_03", "name": "Worli Naka Central Station", "city": "Mumbai", "state": "Maharashtra", "distance_km": 4.5, "lat": 19.014, "lon": 72.818},
    ],
    "bengaluru": [
        {"id": "KA_BLR_01", "name": "BTM Layout KSPCB Station", "city": "Bengaluru", "state": "Karnataka", "distance_km": 5.3, "lat": 12.916, "lon": 77.610},
        {"id": "KA_BLR_02", "name": "City Railway Station CAAQMS", "city": "Bengaluru", "state": "Karnataka", "distance_km": 1.9, "lat": 12.978, "lon": 77.569},
        {"id": "KA_BLR_03", "name": "Hebbal Outer Ring Road Station", "city": "Bengaluru", "state": "Karnataka", "distance_km": 8.2, "lat": 13.035, "lon": 77.597},
    ],
    "kolkata": [
        {"id": "WB_KOL_01", "name": "Victoria Memorial Green Zone WBPCB", "city": "Kolkata", "state": "West Bengal", "distance_km": 3.1, "lat": 22.544, "lon": 88.342},
        {"id": "WB_KOL_02", "name": "Jadavpur University Station", "city": "Kolkata", "state": "West Bengal", "distance_km": 6.5, "lat": 22.498, "lon": 88.371},
        {"id": "WB_KOL_03", "name": "Rabindra Bharati University Station", "city": "Kolkata", "state": "West Bengal", "distance_km": 4.8, "lat": 22.628, "lon": 88.378},
    ],
    "chennai": [
        {"id": "TN_CHN_01", "name": "Alandur Bus Depot TNPCB Station", "city": "Chennai", "state": "Tamil Nadu", "distance_km": 6.2, "lat": 13.003, "lon": 80.201},
        {"id": "TN_CHN_02", "name": "Velachery Residential Air Monitor", "city": "Chennai", "state": "Tamil Nadu", "distance_km": 5.0, "lat": 12.975, "lon": 80.221},
    ],
    "hyderabad": [
        {"id": "TS_HYD_01", "name": "Sanathnagar Industrial CAAQMS", "city": "Hyderabad", "state": "Telangana", "distance_km": 4.7, "lat": 17.456, "lon": 78.443},
        {"id": "TS_HYD_02", "name": "Zoo Park Nehru Monitor", "city": "Hyderabad", "state": "Telangana", "distance_km": 5.8, "lat": 17.351, "lon": 78.452},
    ],
    "lucknow": [
        {"id": "UP_LKO_01", "name": "Talkatora Industrial Area CAAQMS", "city": "Lucknow", "state": "Uttar Pradesh", "distance_km": 3.9, "lat": 26.832, "lon": 80.898},
        {"id": "UP_LKO_02", "name": "Lalbagh Central Lucknow Station", "city": "Lucknow", "state": "Uttar Pradesh", "distance_km": 2.1, "lat": 26.848, "lon": 80.939},
    ],
    "patna": [
        {"id": "BR_PAT_01", "name": "DRM Office Danapur Station", "city": "Patna", "state": "Bihar", "distance_km": 6.3, "lat": 25.629, "lon": 85.044},
        {"id": "BR_PAT_02", "name": "Muradpur Patna University CAAQMS", "city": "Patna", "state": "Bihar", "distance_km": 3.2, "lat": 25.620, "lon": 85.172},
    ],
    "pune": [
        {"id": "MH_PUN_01", "name": "Shivajinagar Central MPCB Station", "city": "Pune", "state": "Maharashtra", "distance_km": 2.3, "lat": 18.531, "lon": 73.844},
        {"id": "MH_PUN_02", "name": "Katraj Lake Monitoring Station", "city": "Pune", "state": "Maharashtra", "distance_km": 7.1, "lat": 18.457, "lon": 73.867},
    ],
}

MAX_STATION_MATCH_RADIUS_KM = 50.0


def _format_station_record(station: Dict[str, Any], distance_km: float) -> Optional[Dict[str, Any]]:
    """Formats and coordinate-validates a reference station record."""
    st_lat = station.get("lat")
    st_lon = station.get("lon")
    valid, _ = validate_coordinates(st_lat, st_lon)
    if not valid:
        return None
    return {
        "id": station["id"],
        "name": station["name"],
        "city": station["city"],
        "state": station["state"],
        "latitude": float(st_lat),
        "longitude": float(st_lon),
        "distance_km": round(float(distance_km), 2),
        "last_updated": "Static Registry Metadata (Live CPCB/OpenAQ feed not connected)",
        "source": "CPCB / SPCB Station Reference Directory",
        "provenance": "REFERENCE_REGISTRY",
    }


def haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates spherical distance between two geographic coordinates in kilometers."""
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c, 2)


def find_stations_within_radius(
    lat: float,
    lon: float,
    max_radius_km: float = MAX_STATION_MATCH_RADIUS_KM,
    limit: int = 5,
) -> List[Dict[str, Any]]:
    """
    Returns registered Indian CAAQMS reference stations within max_radius_km,
    sorted by distance. Never fabricates stations or pollutant measurements.
    """
    valid, _ = validate_coordinates(lat, lon)
    if not valid:
        return []

    matches: List[Dict[str, Any]] = []
    for stations in STATIONS_DATABASE.values():
        for st in stations:
            st_lat = st.get("lat")
            st_lon = st.get("lon")
            st_valid, _ = validate_coordinates(st_lat, st_lon)
            if not st_valid:
                continue
            d = haversine_distance_km(lat, lon, float(st_lat), float(st_lon))  # type: ignore[arg-type]
            if d <= max_radius_km:
                formatted = _format_station_record(st, d)
                if formatted is not None:
                    matches.append(formatted)

    matches.sort(key=lambda x: x["distance_km"])
    return matches[: max(1, limit)]


def find_nearest_station_by_coords(
    lat: float,
    lon: float,
    max_radius_km: float = MAX_STATION_MATCH_RADIUS_KM,
) -> Optional[Dict[str, Any]]:
    """
    Finds the closest known Indian CAAQMS reference station within max_radius_km.
    Returns None if coordinates are invalid or no registered station is within range.
    """
    matches = find_stations_within_radius(lat, lon, max_radius_km=max_radius_km, limit=1)
    return matches[0] if matches else None


def get_nearby_stations(
    city_name: str,
    lat: Optional[float] = None,
    lon: Optional[float] = None,
) -> List[Dict[str, Any]]:
    """
    Returns registered reference CAAQMS stations for the given Indian city
    or within 50 km of valid coordinates. Never fabricates stations for unknown cities.
    """
    cleaned = (city_name or "").strip().lower()
    stations = STATIONS_DATABASE.get(cleaned)
    has_valid_coords, _ = validate_coordinates(lat, lon)

    if stations:
        results = []
        for s in stations:
            st_lat = s.get("lat")
            st_lon = s.get("lon")
            dist = s["distance_km"]
            if has_valid_coords and st_lat is not None and st_lon is not None:
                dist = haversine_distance_km(lat, lon, st_lat, st_lon)  # type: ignore[arg-type]
            formatted = _format_station_record(s, dist)
            if formatted is not None:
                results.append(formatted)
        results.sort(key=lambda x: x["distance_km"])
        return results

    if has_valid_coords:
        return find_stations_within_radius(lat, lon, max_radius_km=MAX_STATION_MATCH_RADIUS_KM, limit=5)  # type: ignore[arg-type]

    return []
