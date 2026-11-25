"""
PRANVYRA Live Weather Intelligence API Router.
Provides current weather, 24-hour hourly projections, and 5-day daily forecasts
with air-quality dispersion analysis and explicit unavailability handling.
"""
from typing import Optional
from fastapi import APIRouter, Query, HTTPException
from fastapi.params import Param

from app.models.schemas import (
    LocationInfo,
    WeatherAirQualityInteraction,
    WeatherCurrentResponse,
    WeatherHourlyResponse,
    WeatherForecastResponse,
)
from app.services.open_meteo import LocationResolutionError, geocode_indian_city
from app.services.provenance import validate_coordinates
from app.services.weather_service import fetch_live_weather_intelligence

router = APIRouter(prefix="/api/weather", tags=["Weather Intelligence"])


def _resolve_weather_location(city: Optional[str], lat: Optional[float], lon: Optional[float]):
    city = city.default if isinstance(city, Param) else city
    lat = lat.default if isinstance(lat, Param) else lat
    lon = lon.default if isinstance(lon, Param) else lon
    if lat is None or lon is None:
        target_city = "Bhubaneswar" if city is None else city
        if not target_city.strip():
            raise HTTPException(status_code=422, detail="City name cannot be empty.")
        try:
            geo = geocode_indian_city(target_city)
            return geo["lat"], geo["lon"], geo["name"], geo.get("state", "India")
        except LocationResolutionError as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
    coords_ok, coord_err = validate_coordinates(lat, lon)
    if not coords_ok:
        raise HTTPException(status_code=422, detail=coord_err or "Invalid coordinates.")
    resolved_name = city.strip() if (city and city.strip()) else f"{lat:.3f}, {lon:.3f}"
    return lat, lon, resolved_name, "India"


@router.get("/current", response_model=WeatherCurrentResponse)
def get_current_weather(
    city: Optional[str] = Query(None, description="Indian city or district name"),
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
):
    """Returns location-specific current weather and dispersion commentary."""
    r_lat, r_lon, city_name, state_name = _resolve_weather_location(city, lat, lon)
    data = fetch_live_weather_intelligence(r_lat, r_lon, city_name)

    loc_obj = LocationInfo(name=data["city"], state=state_name, country="India", latitude=data["latitude"], longitude=data["longitude"])
    inter_obj = WeatherAirQualityInteraction(**data["interaction"]) if data.get("interaction") else None

    return WeatherCurrentResponse(
        status=data["status"],
        error_detail=data.get("error_detail"),
        city=data["city"],
        latitude=data["latitude"],
        longitude=data["longitude"],
        location=loc_obj,
        current=data["current"],
        weather=data["current"],
        interaction=inter_obj,
        weather_air_quality_interaction_en=data["weather_air_quality_interaction_en"],
        weather_air_quality_interaction_hi=data["weather_air_quality_interaction_hi"],
        provider=data["provider"],
        source=data["provider"],
        provenance=data["provenance"],
        observation_type=data.get("observation_type", "modelled"),
        timestamp=data.get("timestamp"),
        is_cached=data.get("is_cached", False),
        is_live=data.get("is_live", False),
        units=data["units"],
    )


@router.get("/hourly", response_model=WeatherHourlyResponse)
def get_hourly_weather(
    city: Optional[str] = Query(None, description="Indian city or district name"),
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
):
    """Returns 24-hour hour-by-hour temperature, rain probability, wind, and conditions."""
    r_lat, r_lon, city_name, state_name = _resolve_weather_location(city, lat, lon)
    data = fetch_live_weather_intelligence(r_lat, r_lon, city_name)
    loc_obj = LocationInfo(name=data["city"], state=state_name, country="India", latitude=data["latitude"], longitude=data["longitude"])

    return WeatherHourlyResponse(
        status=data["status"],
        error_detail=data.get("error_detail"),
        city=data["city"],
        latitude=data["latitude"],
        longitude=data["longitude"],
        location=loc_obj,
        hourly=data["hourly_forecast"],
        provider=data["provider"],
        source=data["provider"],
        provenance=data["provenance"],
        timestamp=data.get("timestamp"),
    )


@router.get("/forecast", response_model=WeatherForecastResponse)
def get_weather_forecast(
    city: Optional[str] = Query(None, description="Indian city or district name"),
    lat: Optional[float] = Query(None, description="Latitude"),
    lon: Optional[float] = Query(None, description="Longitude"),
):
    """Returns complete multi-day weather outlook and air dispersion insights."""
    r_lat, r_lon, city_name, state_name = _resolve_weather_location(city, lat, lon)
    data = fetch_live_weather_intelligence(r_lat, r_lon, city_name)
    loc_obj = LocationInfo(name=data["city"], state=state_name, country="India", latitude=data["latitude"], longitude=data["longitude"])
    inter_obj = WeatherAirQualityInteraction(**data["interaction"]) if data.get("interaction") else None

    return WeatherForecastResponse(
        status=data["status"],
        error_detail=data.get("error_detail"),
        city=data["city"],
        latitude=data["latitude"],
        longitude=data["longitude"],
        location=loc_obj,
        current=data["current"],
        hourly=data["hourly_forecast"],
        daily=data["daily_forecast"],
        interaction=inter_obj,
        weather_air_quality_interaction_en=data["weather_air_quality_interaction_en"],
        weather_air_quality_interaction_hi=data["weather_air_quality_interaction_hi"],
        provider=data["provider"],
        source=data["provider"],
        provenance=data["provenance"],
        is_cached=data.get("is_cached", False),
        timestamp=data.get("timestamp"),
        units=data["units"],
    )
