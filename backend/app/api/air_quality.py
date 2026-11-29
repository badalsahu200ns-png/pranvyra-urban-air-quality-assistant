from fastapi import APIRouter, Query, HTTPException
from fastapi.params import Param
from typing import Optional, Tuple
from app.models.schemas import (
    AirQualityCurrentResponse,
    AirQualityForecastResponse,
    SimulationRequest,
    SimulationResponse,
    LocationInfo,
    Pollutants,
    WeatherData,
    MonitoringStation,
    ObservationRecord,
)
from app.services.open_meteo import (
    LocationResolutionError,
    geocode_indian_city,
    search_indian_cities,
    reverse_geocode_coordinates,
    fetch_live_air_quality_data,
    fetch_live_air_quality_forecast,
    INDIAN_CITIES_REGISTRY,
)
from app.services.openaq import find_nearest_station_by_coords, get_nearby_stations
from app.services.cpcb_aqi import compute_indian_naqi
from app.services.provenance import validate_coordinates

router = APIRouter(prefix="/api/air-quality", tags=["Air Intelligence"])


def _resolve_coordinates_label(lat: float, lon: float, explicit_city: Optional[str]) -> Tuple[str, str, str]:
    """
    Resolves display location labels for validated GPS coordinates without
    ever silently substituting another city like Bhubaneswar.
    """
    if explicit_city and explicit_city.strip():
        return explicit_city.strip(), "India", "India"

    rev = reverse_geocode_coordinates(lat, lon)
    if rev.get("resolved") and rev.get("name"):
        return rev["name"], rev.get("state", "India"), rev.get("country", "India")

    nearest = find_nearest_station_by_coords(lat, lon)
    if nearest and nearest.get("city"):
        return nearest["city"], nearest.get("state", "India"), "India"

    return f"Coordinates ({lat:.3f}, {lon:.3f})", "India", "India"


@router.get("/cities")
def list_quick_cities():
    """Returns quick-select Indian cities with geographic coordinates."""
    return list(INDIAN_CITIES_REGISTRY.values())


@router.get("/search")
def search_air_quality_cities(
    q: str = Query(..., min_length=1, description="Indian city, district, or locality query"),
    limit: int = Query(5, ge=1, le=10, description="Maximum number of results"),
):
    """Searches Indian cities and localities via registry + Open-Meteo Geocoding API."""
    q_val = q.default if isinstance(q, Param) else q
    limit_val = limit.default if isinstance(limit, Param) else limit
    cleaned = (q_val or "").strip()
    if not cleaned:
        raise HTTPException(status_code=422, detail="Search query cannot be empty.")
    return search_indian_cities(cleaned, count=limit_val)


@router.get("/map-config")
def get_map_configuration_status():
    """
    Returns non-secret OpenFreeMap (MapLibre GL JS) primary and OpenStreetMap + Leaflet
    rollback map configuration status for diagnostics.
    """
    return {
        "provider": "openstreetmap_leaflet",
        "rollback_provider": "openstreetmap_leaflet",
        "style_url": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        "dark_style_url": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        "tile_url": "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        "attribution": "© OpenStreetMap contributors",
        "rollback_attribution": "© OpenStreetMap contributors",
        "requires_api_key": False,
        "optional_frontend_env": [
            "VITE_MAP_PROVIDER",
            "VITE_OPENFREEMAP_STYLE_URL",
            "VITE_OPENFREEMAP_DARK_STYLE_URL",
            "VITE_OSM_TILE_URL",
            "VITE_OSM_ATTRIBUTION",
        ],
    }


@router.get("/current", response_model=AirQualityCurrentResponse)
def get_current_air_quality(
    city: Optional[str] = Query(None, description="Indian city or district name"),
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
):
    """
    Returns CPCB-calculated AQI, individual sub-indices, pollutants, weather vectors,
    reference stations, and strict observation provenance.
    Never silently substitutes another city or fabricates missing data.
    """
    city = city.default if isinstance(city, Param) else city
    lat = lat.default if isinstance(lat, Param) else lat
    lon = lon.default if isinstance(lon, Param) else lon

    if (lat is None) != (lon is None):
        raise HTTPException(status_code=422, detail="Both latitude and longitude must be provided together.")

    if lat is None and lon is None:
        target_city = "Bhubaneswar" if city is None else city
        if not target_city.strip():
            raise HTTPException(status_code=422, detail="City name cannot be empty.")
        try:
            geo = geocode_indian_city(target_city)
        except ValueError as exc:
            if isinstance(exc, LocationResolutionError):
                raise HTTPException(status_code=404, detail=str(exc)) from exc
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        lat = float(geo["lat"])
        lon = float(geo["lon"])
        city_name = geo["name"]
        state_name = geo.get("state", "India")
        country_name = "India"
    else:
        coords_ok, coord_err = validate_coordinates(lat, lon)
        if not coords_ok:
            raise HTTPException(status_code=422, detail=coord_err or "Invalid coordinates.")
        lat = float(lat)  # type: ignore[arg-type]
        lon = float(lon)  # type: ignore[arg-type]
        city_name, state_name, country_name = _resolve_coordinates_label(lat, lon, city)

    raw_data = fetch_live_air_quality_data(lat, lon, city_name)
    stations_data = get_nearby_stations(city_name, lat, lon)

    naqi = raw_data["naqi"]
    pollutants = raw_data["pollutants"]
    weather = raw_data["weather"]

    location_obj = LocationInfo(
        name=city_name,
        state=state_name,
        country=country_name,
        latitude=lat,
        longitude=lon,
    )

    pollutants_obj = Pollutants(
        pm25=pollutants.get("pm25"),
        pm10=pollutants.get("pm10"),
        no2=pollutants.get("no2"),
        so2=pollutants.get("so2"),
        co=pollutants.get("co"),
        o3=pollutants.get("o3"),
    )

    weather_obj = WeatherData(
        temperature_c=weather.get("temperature_c"),
        relative_humidity=weather.get("relative_humidity"),
        wind_speed_kmh=weather.get("wind_speed_kmh"),
        wind_direction_deg=weather.get("wind_direction_deg"),
        weather_condition=weather.get("weather_condition", "Unavailable"),
        uv_index=weather.get("uv_index"),
        last_updated=weather.get("last_updated"),
        status=weather.get("status", "unavailable"),
    )

    stations_objs = [
        MonitoringStation(
            id=s["id"],
            name=s["name"],
            city=s["city"],
            state=s["state"],
            latitude=s.get("latitude"),
            longitude=s.get("longitude"),
            distance_km=s["distance_km"],
            last_updated=s["last_updated"],
            source=s["source"],
            provenance=s["provenance"],
        )
        for s in stations_data
    ]

    obs_objs = [ObservationRecord(**o) for o in raw_data.get("observations", [])]

    return AirQualityCurrentResponse(
        status=raw_data["status"],
        error_detail=raw_data.get("error_detail"),
        location=location_obj,
        aqi=naqi["aqi"],
        category=naqi["category"],
        category_hi=naqi.get("category_hi", "डेटा अनुपलब्ध"),
        color=naqi["color"],
        dominant_pollutant=naqi["dominant_pollutant"],
        advisory_en=naqi["advisory_en"],
        advisory_hi=naqi["advisory_hi"],
        pollutants=pollutants_obj,
        sub_indices=naqi["sub_indices"],
        weather=weather_obj,
        nearby_stations=stations_objs,
        source=raw_data["source"],
        provenance=raw_data["provenance"],
        observation_type=raw_data["observation_type"],
        observation_timestamp=raw_data.get("observation_timestamp"),
        retrieval_timestamp=raw_data.get("retrieval_timestamp"),
        freshness_status=raw_data.get("freshness_status", "unavailable"),
        missing_data_status=raw_data.get("missing_data_status", "unavailable"),
        validation_status=raw_data.get("validation_status", "unavailable"),
        observations=obs_objs,
        timestamp=raw_data["timestamp"],
        is_scenario=False,
        missing_data_warnings=raw_data.get("warnings", []),
    )


@router.get("/forecast", response_model=AirQualityForecastResponse)
def get_air_quality_forecast(
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
    city: Optional[str] = Query(None, description="City name"),
    base_aqi: Optional[int] = Query(None, description="Deprecated; live CAMS/SILAM forecast is queried directly"),
):
    """
    Returns real 24-hour hourly and 5-day air quality forecasts from Open-Meteo CAMS/SILAM.
    Never fabricates diurnal curves when the forecast provider is unreachable.
    """
    city = city.default if isinstance(city, Param) else city
    lat = lat.default if isinstance(lat, Param) else lat
    lon = lon.default if isinstance(lon, Param) else lon

    if (lat is None) != (lon is None):
        raise HTTPException(status_code=422, detail="Both latitude and longitude must be provided together.")

    if lat is None and lon is None:
        target_city = "Bhubaneswar" if city is None else city
        if not target_city.strip():
            raise HTTPException(status_code=422, detail="City name cannot be empty.")
        try:
            geo = geocode_indian_city(target_city)
        except LocationResolutionError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        lat = float(geo["lat"])
        lon = float(geo["lon"])
        city_name = geo["name"]
        state_name = geo.get("state", "India")
        country_name = "India"
    else:
        coords_ok, coord_err = validate_coordinates(lat, lon)
        if not coords_ok:
            raise HTTPException(status_code=422, detail=coord_err or "Invalid coordinates.")
        lat = float(lat)  # type: ignore[arg-type]
        lon = float(lon)  # type: ignore[arg-type]
        city_name, state_name, country_name = _resolve_coordinates_label(lat, lon, city)

    forecasts = fetch_live_air_quality_forecast(lat, lon, city_name)

    location_obj = LocationInfo(
        name=city_name,
        state=state_name,
        country=country_name,
        latitude=lat,
        longitude=lon,
    )

    return AirQualityForecastResponse(
        status=forecasts["status"],
        error_detail=forecasts.get("error_detail"),
        location=location_obj,
        hourly_trends=forecasts["hourly_trends"],
        daily_projections=forecasts["daily_projections"],
        forecast_provenance=forecasts["forecast_provenance"],
        observation_type=forecasts["observation_type"],
        generated_at=forecasts["generated_at"],
        warnings=forecasts.get("warnings", []),
    )


@router.post("/simulate", response_model=SimulationResponse)
def simulate_scenario(payload: SimulationRequest):
    """
    Calculates Indian CPCB NAQI for manual what-if test inputs.
    Strictly labelled as SIMULATED SCENARIO to preserve scientific truth.
    """
    pollutants_dict = {
        "pm25": payload.pm25,
        "pm10": payload.pm10,
        "no2": payload.no2,
        "so2": payload.so2,
        "co": payload.co,
        "o3": payload.o3,
    }

    naqi = compute_indian_naqi(pollutants_dict)

    if not naqi["is_valid"] or naqi["aqi"] is None:
        raise HTTPException(status_code=400, detail="Invalid scenario input. PM2.5 or PM10 concentration is required.")

    return SimulationResponse(
        scenario_name=payload.scenario_name,
        aqi=naqi["aqi"],
        category=naqi["category"],
        category_hi=naqi.get("category_hi", naqi["category"]),
        color=naqi["color"],
        dominant_pollutant=naqi["dominant_pollutant"],
        sub_indices=naqi["sub_indices"],
        advisory_en=naqi["advisory_en"],
        advisory_hi=naqi["advisory_hi"],
        is_scenario=True,
        provenance_warning="SIMULATED SCENARIO — Not real environmental telemetry.",
    )
