from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    RouteComparisonRequest,
    RouteComparisonResponse,
)

router = APIRouter(prefix="/api/routing", tags=["Exposure-Aware Route Planner"])


@router.post("/compare", response_model=RouteComparisonResponse)
def compare_route_exposure(req: RouteComparisonRequest):
    """
    Exposure-aware route comparison endpoint.

    Scientific Integrity Rule:
    Real-time road-corridor routing (OSRM/OpenStreetMap) and hyperlocal corridor station
    telemetry are not connected in this deployment. Rather than fabricating
    Bhubaneswar/Delhi PM2.5 readings or 88% station coverage, this endpoint
    honestly reports has_sufficient_coverage=False and defers route selection.
    """
    if not req.origin.strip() or not req.destination.strip():
        raise HTTPException(status_code=422, detail="Origin and destination are required.")

    travel_mode = req.travel_mode.upper().strip() or "WALKING"

    methodology = (
        "AirSafe concentration-time exposure comparison (C * t in ug*h/m3) requires verified "
        "route geometry (OSRM/OpenStreetMap) and spatially matched live roadside/CAAQMS pollutant telemetry."
    )

    limitations = (
        "Insufficient environmental coverage: real-time road-network routing and per-waypoint "
        "live station measurements are not connected for this corridor. Exposure comparison is "
        "deferred to avoid fabricating route pollution values or coverage percentages."
    )

    return RouteComparisonResponse(
        origin=req.origin.strip(),
        destination=req.destination.strip(),
        departure_time=req.departure_time,
        travel_mode=travel_mode,
        routes=[],
        recommended_route_id=None,
        comparison_methodology=methodology,
        limitations_disclosure=limitations,
        has_sufficient_coverage=False,
    )
