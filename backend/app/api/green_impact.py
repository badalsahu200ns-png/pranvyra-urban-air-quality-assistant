"""
Personal Sustainability Impact Tracker API Routes.
Provides simulation, action lifecycle tracking, evidence verification,
and transparent methodology registries.
"""
from fastapi import APIRouter, HTTPException
from datetime import datetime, timezone
import uuid
from typing import Dict, Any, List, Optional
from app.models.schemas import (
    GreenImpactAction, GreenImpactResponse,
    SustainabilitySimulateRequest, SustainabilitySimulateResponse,
    SustainabilityActionItem, SustainabilityCommitRequest,
    SustainabilityCompleteRequest, EvidenceSubmissionRequest,
    EvidenceVerificationRecord, PersonalImpactSummary, SustainabilityGoalItem
)
from app.services.impact_calculator import (
    calculate_sustainability_impact,
    calculate_comprehensive_sustainability_action,
    METHODOLOGY_REGISTRY
)
from app.services.decisions_service import evaluate_decision_request, score_evidence_completeness
from app.services.database import (
    get_sustainability_action,
    insert_sustainability_action,
    list_sustainability_actions,
    list_sustainability_goals,
    update_sustainability_action,
)

router = APIRouter(tags=["Personal Sustainability Impact Tracker"])

# Deprecated legacy alias; durable source of truth is SQLite (database.py).
_SESSION_ACTIONS: List[Dict[str, Any]] = []

_SESSION_GOALS: List[Dict[str, Any]] = [
    {
        "id": "goal-1",
        "title": "Monthly Commute Decarbonization",
        "category": "TRANSPORT",
        "metric_target": 60.0,
        "metric_unit": "kg_co2e",
        "timeframe": "MONTHLY",
        "current_value": 0.0,
        "status": "IN_PROGRESS"
    },
    {
        "id": "goal-2",
        "title": "Household Clean Power Conservation",
        "category": "HOUSEHOLD_ENERGY",
        "metric_target": 50.0,
        "metric_unit": "kwh",
        "timeframe": "MONTHLY",
        "current_value": 0.0,
        "status": "IN_PROGRESS"
    },
    {
        "id": "goal-3",
        "title": "Domestic Water Leak & Rainwater Conservation",
        "category": "WATER_CONSERVATION",
        "metric_target": 3000.0,
        "metric_unit": "liters_water",
        "timeframe": "MONTHLY",
        "current_value": 0.0,
        "status": "IN_PROGRESS"
    }
]


# ----------------------------------------------------
# Backward-Compatible Endpoint
# ----------------------------------------------------
@router.post("/api/green-impact/calculate", response_model=GreenImpactResponse)
def calculate_green_impact_api(payload: GreenImpactAction):
    """
    Quantifies avoided CO2e, financial savings, and local criteria pollutants
    using transparent Indian benchmarks and documented factors.
    """
    result = calculate_sustainability_impact(
        action_type=payload.action_type,
        frequency_per_week=payload.frequency_per_week,
        trip_distance_km=payload.trip_distance_km,
        baseline_transport=payload.baseline_transport,
    )
    return GreenImpactResponse(
        action_type=result["action_type"],
        co2e_avoided_kg_monthly=result["co2e_avoided_kg_monthly"],
        co2e_avoided_kg_annual=result["co2e_avoided_kg_annual"],
        monthly_financial_savings_inr=result["monthly_financial_savings_inr"],
        annual_financial_savings_inr=result["annual_financial_savings_inr"],
        fuel_saved_liters_monthly=result["fuel_saved_liters_monthly"],
        local_pollutants_reduced_grams=result["local_pollutants_reduced_grams"],
        methodology_and_assumptions=result["methodology_and_assumptions"],
    )


# ----------------------------------------------------
# Personal Sustainability Impact Tracker Endpoints
# ----------------------------------------------------
@router.post("/api/sustainability/simulate", response_model=SustainabilitySimulateResponse)
def simulate_sustainability_action_api(payload: SustainabilitySimulateRequest):
    """
    Simulates multi-category sustainability actions with independent non-mixed metrics,
    formula disclosure, emission factors, and explicit government sources.
    """
    result = calculate_comprehensive_sustainability_action(
        category=payload.category,
        action_type=payload.action_type,
        frequency_per_week=payload.frequency_per_week,
        trip_distance_km=payload.trip_distance_km or 12.0,
        carpool_occupancy=payload.carpool_occupancy or 3,
        baseline_vehicle=payload.baseline_vehicle or "petrol_car",
        ac_temp_increase_c=payload.ac_temp_increase_c or 2.0,
        ac_hours_per_day=payload.ac_hours_per_day or 6.0,
        led_bulbs_replaced=payload.led_bulbs_replaced or 5,
        organic_waste_kg_per_day=payload.organic_waste_kg_per_day or 1.5,
        open_burning_heaps_prevented=payload.open_burning_heaps_prevented or 4,
        water_catchment_sqm=payload.water_catchment_sqm or 60.0,
        leaks_repaired_count=payload.leaks_repaired_count or 2,
        trees_nurtured=payload.trees_nurtured or 2,
    )
    return SustainabilitySimulateResponse(**result)


@router.post("/api/sustainability/actions/commit", response_model=SustainabilityActionItem)
def commit_to_sustainability_action_api(payload: SustainabilityCommitRequest):
    """Commits to an action, moving lifecycle state to COMMITTED."""
    sim = calculate_comprehensive_sustainability_action(
        category=payload.category,
        action_type=payload.action_type,
        frequency_per_week=payload.frequency_per_week,
        trip_distance_km=payload.trip_distance_km or 12.0,
        carpool_occupancy=payload.carpool_occupancy or 3,
        baseline_vehicle=payload.baseline_vehicle or "petrol_car"
    )

    action_id = f"act-{uuid.uuid4().hex[:8]}"
    now_str = datetime.now(timezone.utc).isoformat()
    new_action = {
        "id": action_id,
        "category": payload.category.upper(),
        "action_type": payload.action_type,
        "title": payload.title or sim["title"],
        "target_frequency": f"{payload.frequency_per_week} days/week",
        "state": "COMMITTED",
        "metrics": sim["metrics"],
        "committed_at": now_str,
        "completed_at": None,
        "evidence_id": None,
        "evidence_summary": payload.notes,
        "verification_score": None,
        "verification_notes": None
    }
    insert_sustainability_action(new_action)
    _SESSION_ACTIONS.insert(0, new_action)
    return SustainabilityActionItem(**new_action)


@router.post("/api/sustainability/actions/complete", response_model=SustainabilityActionItem)
def complete_sustainability_action_api(payload: SustainabilityCompleteRequest):
    """Marks an action as USER_REPORTED_COMPLETED and persists it durably in SQLite."""
    action = get_sustainability_action(payload.action_id)
    if not action:
        raise HTTPException(status_code=404, detail="Action not found")
    action["state"] = "USER_REPORTED_COMPLETED"
    action["completed_at"] = payload.date_completed or datetime.now(timezone.utc).isoformat()
    if payload.completion_notes:
        action["evidence_summary"] = (action.get("evidence_summary") or "") + f" Completed: {payload.completion_notes}"
    update_sustainability_action(action)
    return SustainabilityActionItem(**action)


@router.post("/api/sustainability/actions/submit-evidence", response_model=EvidenceVerificationRecord)
def submit_action_evidence_api(payload: EvidenceSubmissionRequest):
    """
    Submits evidence (receipt, photo, odometer log) and executes Decisions completeness scoring and PII check.
    Transitions lifecycle state to VERIFIED or VERIFICATION_PENDING and persists to SQLite.
    """
    target_action = get_sustainability_action(payload.action_id)
    if not target_action:
        raise HTTPException(status_code=404, detail="Action not found for evidence submission")

    # Evaluate via Decisions gateway (respecting AI vs deterministic attribution and strict PII checks)
    dec_res = evaluate_decision_request(
        use_case="evidence_completeness",
        input_data={
            "evidence_type": payload.evidence_type,
            "evidence_notes": payload.evidence_notes,
            "file_name": payload.file_name,
            "file_size_kb": payload.file_size_kb or 50,
        },
        confidence_threshold=0.70,
    )

    score = dec_res["overall_confidence"]
    answers = {a["id"]: a for a in dec_res["answers"]}
    is_clean = answers.get("is_pii_clean", {}).get("answer") == "clean"
    verification_grade = answers.get("verification_grade", {}).get("answer", "VERIFICATION_PENDING")

    evidence_id = f"ev-{uuid.uuid4().hex[:6]}"
    now_str = datetime.now(timezone.utc).isoformat()

    # Update action state durably
    target_action["evidence_id"] = evidence_id
    target_action["verification_score"] = score
    target_action["state"] = verification_grade
    audit_text = f"Decisions Score ({dec_res['model']}): {score}. PII: {'PASS' if is_clean else 'FAIL'}. {answers.get('verification_grade', {}).get('reasoning', '')}"
    target_action["verification_notes"] = audit_text
    target_action["evidence_summary"] = f"{payload.evidence_title} ({payload.evidence_type})"
    update_sustainability_action(target_action)

    return EvidenceVerificationRecord(
        evidence_id=evidence_id,
        action_id=payload.action_id,
        evidence_type=payload.evidence_type,
        status=verification_grade,
        completeness_score=score,
        pii_check_passed=is_clean,
        audit_notes=audit_text,
        verified_at=now_str,
        verifier=dec_res["provenance"],
    )


@router.get("/api/sustainability/dashboard", response_model=PersonalImpactSummary)
def get_sustainability_dashboard_api():
    """
    Aggregates personal sustainability impact dashboard metrics.
    Strictly separates:
    - Simulated potential
    - User-reported completed
    - Verified with evidence audit
    """
    simulated_co2 = 0.0
    reported_co2 = 0.0
    verified_co2 = 0.0
    verified_fuel = 0.0
    verified_kwh = 0.0
    verified_savings = 0.0
    verified_water = 0.0
    verified_pm25 = 0.0
    verified_nox = 0.0

    cat_dist: Dict[str, float] = {
        "TRANSPORT": 0.0,
        "WASTE_MANAGEMENT": 0.0,
        "HOUSEHOLD_ENERGY": 0.0,
        "WATER_CONSERVATION": 0.0,
        "GREEN_HABITS": 0.0,
    }

    active_commits = 0
    completed_cnt = 0
    verified_cnt = 0
    actions = list_sustainability_actions()
    goals = list_sustainability_goals()

    for act in actions:
        m = act["metrics"]
        co2_m = m.get("co2e_avoided_kg_monthly", 0.0)
        cat = act.get("category", "TRANSPORT")

        if act["state"] in ["SIMULATED", "COMMITTED"]:
            simulated_co2 += co2_m
            if act["state"] == "COMMITTED":
                active_commits += 1

        elif act["state"] == "USER_REPORTED_COMPLETED":
            reported_co2 += co2_m
            completed_cnt += 1
            cat_dist[cat] = cat_dist.get(cat, 0.0) + co2_m

        elif act["state"] == "VERIFIED":
            verified_co2 += co2_m
            completed_cnt += 1
            verified_cnt += 1
            verified_fuel += m.get("fuel_saved_liters_monthly", 0.0)
            verified_kwh += m.get("electricity_saved_kwh_monthly", 0.0)
            verified_savings += m.get("monthly_financial_savings_inr", 0.0)
            verified_water += m.get("water_saved_liters_monthly", 0.0)
            verified_pm25 += m.get("pm25_avoided_grams_monthly", 0.0)
            verified_nox += m.get("nox_avoided_grams_monthly", 0.0)
            cat_dist[cat] = cat_dist.get(cat, 0.0) + co2_m

    # Compute dynamic goal progress from verified actions in SQLite
    goals_out = []
    for g in goals:
        g_copy = dict(g)
        cat_key = g_copy["category"]
        if g_copy["metric_unit"] == "kg_co2e":
            val = sum(a["metrics"].get("co2e_avoided_kg_monthly", 0.0) for a in actions if a.get("category") == cat_key and a.get("state") == "VERIFIED")
        elif g_copy["metric_unit"] == "kwh":
            val = sum(a["metrics"].get("electricity_saved_kwh_monthly", 0.0) for a in actions if a.get("category") == cat_key and a.get("state") == "VERIFIED")
        elif g_copy["metric_unit"] == "liters_water":
            val = sum(a["metrics"].get("water_saved_liters_monthly", 0.0) for a in actions if a.get("category") == cat_key and a.get("state") == "VERIFIED")
        else:
            val = 0.0
        g_copy["current_value"] = round(val, 2)
        g_copy["status"] = "ACHIEVED" if val >= g_copy["metric_target"] else "IN_PROGRESS"
        goals_out.append(SustainabilityGoalItem(**g_copy))

    now_str = datetime.now(timezone.utc).isoformat()
    return PersonalImpactSummary(
        total_actions_tracked=len(actions),
        streak_weeks=1 if verified_cnt > 0 else 0,
        active_commitments_count=active_commits,
        completed_actions_count=completed_cnt,
        verified_actions_count=verified_cnt,
        simulated_co2e_kg=round(simulated_co2, 2),
        reported_co2e_kg=round(reported_co2, 2),
        verified_co2e_kg=round(verified_co2, 2),
        verified_fuel_liters=round(verified_fuel, 2),
        verified_electricity_kwh=round(verified_kwh, 2),
        verified_financial_savings_inr=round(verified_savings, 2),
        verified_water_saved_liters=round(verified_water, 2),
        verified_pm25_avoided_grams=round(verified_pm25, 2),
        verified_nox_avoided_grams=round(verified_nox, 2),
        category_distribution={k: round(v, 2) for k, v in cat_dist.items()},
        goals=goals_out,
        recent_actions=[SustainabilityActionItem(**a) for a in actions],
        timestamp=now_str
    )


@router.get("/api/sustainability/methodology")
def get_sustainability_methodology_registry_api():
    """Returns official registry of all emission factors, formulas, and government sources."""
    return {
        "status": "success",
        "standards_organization": "CPCB, BEE, CEA, TERI, MoEFCC, CGWB, IPCC",
        "factors_count": len(METHODOLOGY_REGISTRY),
        "registry": METHODOLOGY_REGISTRY
    }
