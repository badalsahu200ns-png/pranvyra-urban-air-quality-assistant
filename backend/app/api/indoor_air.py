from fastapi import APIRouter, Body
from typing import Dict, Any, List
from app.models.schemas import (
    IndoorAirAuditRequest,
    IndoorAirAuditResponse,
    IndoorMitigationItem,
    IndoorSensorReadingRequest,
    RoomEvaluationResponse,
)
from app.services.indoor_evaluator import evaluate_room_reading

router = APIRouter(prefix="/api/indoor-air", tags=["Indoor Air Intelligence"])


@router.post("/sensor-reading", response_model=RoomEvaluationResponse)
def evaluate_sensor_reading(reading: IndoorSensorReadingRequest):
    """
    Ingests standard measurement schema data (manual, CSV parsed, or HTTP/JSON)
    and evaluates each parameter against Indian NBC/CPCB thresholds using
    Room-Check 4-tier methodology (GREEN, YELLOW, RED, UNKNOWN).
    """
    return evaluate_room_reading(reading)


@router.post("/evaluate", response_model=RoomEvaluationResponse)
def evaluate_reading_alias(reading: IndoorSensorReadingRequest):
    """
    Convenience endpoint for room indoor evaluation.
    """
    return evaluate_room_reading(reading)


@router.post("/photo-assessment")
def assess_room_photo(payload: Dict[str, Any] = Body(...)):
    """
    Returns an explicit manual-inspection checklist for room photos.
    Strict Engineering Rule:
    Never fabricates computer-vision findings or numerical PM2.5/CO2 readings from photos.
    """
    room_name = payload.get("room_name", "Living Room")
    observations = [
        "VISUAL CHECKLIST (Manual Inspection Required): Automated computer-vision inspection is not enabled; manually check sliding window tracks for gaps.",
        "VISUAL CHECKLIST (Manual Inspection Required): Inspect heavy curtains, rugs, and upholstery near exterior doors for settled road dust.",
        "VISUAL CHECKLIST (Manual Inspection Required): Note whether opposite windows/doors allow midday cross-ventilation when outdoor air is cleaner.",
    ]
    return {
        "room_name": room_name,
        "analysis_mode": "manual_checklist_only",
        "observations": observations,
        "disclaimer": "Automated image analysis is not enabled, and photographs can never measure numerical PM2.5, CO2, or chemical gas concentrations. Physical sensors are required for measurements.",
    }


@router.post("/audit", response_model=IndoorAirAuditResponse)
def audit_indoor_air(audit: IndoorAirAuditRequest):
    """
    Evaluates room configuration and behavioral sources to generate
    practical, budget-segmented Indian household interventions.
    """
    risk_score = 20

    if audit.incense_or_coils:
        risk_score += 25
    if audit.cooking_type == "lpg_no_exhaust":
        risk_score += 20
    elif audit.cooking_type == "traditional_chulha":
        risk_score += 35
    if audit.smoking_exposure:
        risk_score += 30
    if audit.outdoor_infiltration == "high_gaps":
        risk_score += 15
    elif audit.outdoor_infiltration == "minor_gaps":
        risk_score += 8
    if audit.dust_accumulation == "high":
        risk_score += 12

    if audit.has_air_purifier:
        risk_score = max(10, risk_score - 25)

    risk_score = min(100, risk_score)

    if risk_score <= 35:
        risk_label = "Low Risk / Well Managed"
        color = "#10B981"
    elif risk_score <= 65:
        risk_label = "Moderate Risk / Action Needed"
        color = "#F59E0B"
    else:
        risk_label = "High Risk / Immediate Mitigation"
        color = "#EF4444"

    free_items = [
        IndoorMitigationItem(
            title_en="Wet Mopping & Damp Dusting",
            title_hi="गीला पोछा और नम कपड़े से धूल पोंछना",
            description_en="Replace dry broom sweeping (jhadu) with wet microfiber mopping. Dry sweeping launches settled PM2.5 back into breathing zones for hours.",
            description_hi="सूखे झाड़ू के बदले हमेशा गीले माइक्रोफाइबर पोछे का उपयोग करें। सूखा झाड़ू जमी हुई धूल को दोबारा हवा में उड़ा देता है।",
            budget_category="Free / ₹0",
            impact_level="High"
        ),
        IndoorMitigationItem(
            title_en="Diurnal Ventilation Window Timing",
            title_hi="दोपहर में सुरक्षित वेंटिलेशन समय",
            description_en="Open windows only between 12:30 PM and 3:30 PM when solar heat lifts surface inversion. Keep windows tightly shut between 6 AM - 9 AM and 7 PM - 10 PM.",
            description_hi="खिड़कियां केवल दोपहर 12:30 से 3:30 बजे के बीच खोलें जब धूप से प्रदूषण ऊपर उठता है। सुबह 6-9 बजे और शाम 7-10 बजे खिड़कियां बंद रखें।",
            budget_category="Free / ₹0",
            impact_level="High"
        ),
        IndoorMitigationItem(
            title_en="Eliminate Indoor Combustion Smoke",
            title_hi="घर के अंदर अगरबत्ती व कॉइल का धुआं बंद करें",
            description_en="Refrain from burning agarbatti, dhoop, and mosquito coils in bedrooms. Even natural incense produces fine toxic organic resins.",
            description_hi="शयनकक्ष में अगरबत्ती, धूपबत्ती या मच्छर कॉइल न जलाएं। इनके धुएं में फेफड़ों को नुकसान पहुंचाने वाले हानिकारक कार्बन कण होते हैं।",
            budget_category="Free / ₹0",
            impact_level="High"
        ),
    ]

    under_500_items = [
        IndoorMitigationItem(
            title_en="Silicone Door Bottom Draft Sweep",
            title_hi="दरवाजे के नीचे सिलिकॉन ड्राफ्ट सील",
            description_en="Install a stick-on silicone strip at the bottom of the main entry door to seal the 1-2 cm gap through which outdoor road dust enters.",
            description_hi="मुख्य दरवाजे के नीचे 1-2 सेमी के खाली स्थान पर सिलिकॉन डोर सील लगाएं जिससे सड़क की धूल और धुआं अंदर न आ सके।",
            budget_category="Under ₹500",
            impact_level="High"
        ),
        IndoorMitigationItem(
            title_en="Window Foam / Rubber Weather Stripping",
            title_hi="खिड़कियों के लिए रबर वेदर स्ट्रिप",
            description_en="Apply self-adhesive EPDM rubber tape along sliding aluminum window tracks to prevent street soot infiltration on windy days.",
            description_hi="एल्युमिनियम स्लाइडिंग खिड़कियों के जोड़ों पर चिपकने वाली फोम/रबर टेप लगाएं ताकि बाहर का काला धुआं अंदर रिस न सके।",
            budget_category="Under ₹500",
            impact_level="Medium"
        ),
        IndoorMitigationItem(
            title_en="Electric Mosquito Racket / Netting",
            title_hi="इलेक्ट्रिक मॉस्किटो बैट / खिड़की की जाली",
            description_en="Use a rechargeable handheld insect racket or nylon window net instead of chemical coil smoke.",
            description_hi="धुआं करने वाले कॉइल के स्थान पर रीचार्जेबल इलेक्ट्रिक बैट या खिड़कियों पर नायलॉन नेट का उपयोग करें।",
            budget_category="Under ₹500",
            impact_level="Medium"
        ),
    ]

    tier_500_1000_items = [
        IndoorMitigationItem(
            title_en="Kitchen Exhaust Ducting & Louvered Shutter",
            title_hi="रसोई एग्जॉस्ट में बैकड्राफ्ट शटर लगाना",
            description_en="Fit a one-way gravity louver flap on the kitchen exhaust vent so street smog cannot blow back into your kitchen when the fan is off.",
            description_hi="रसोई के एग्जॉस्ट पंखे पर वन-वे ग्रेविटी फ्लैप लगाएं ताकि पंखा बंद होने पर बाहर का धुआं वापस रसोई में न घुसे।",
            budget_category="₹500–₹1,000",
            impact_level="Medium"
        ),
        IndoorMitigationItem(
            title_en="Washable AC Pre-Filter Mesh Upgrade",
            title_hi="एसी के लिए अपग्रेडेड वॉशबल प्री-फिल्टर मेश",
            description_en="Upgrade split AC dust mesh with electrostatic anti-microbial pre-filter inserts to trap coarse PM10 before circulating room air.",
            description_hi="स्प्लिट एसी के लिए इलेक्ट्रोस्टैटिक प्री-फिल्टर मेश लगाएं जो मोटे धूल के कणों (PM10) को हवा में घूमने से पहले ही रोक लेता है।",
            budget_category="₹500–₹1,000",
            impact_level="Medium"
        ),
    ]

    above_1000_items = [
        IndoorMitigationItem(
            title_en="True HEPA (H13) Air Purifier for Bedrooms",
            title_hi="शयनकक्ष के लिए ट्रू HEPA (H13) एयर प्यूरीफायर",
            description_en="Select a mechanical HEPA H13 air purifier with Clean Air Delivery Rate (CADR) matching your room volume (e.g. CADR 200+ m3/h for a 150 sq.ft room). Ensure ionizers/ozone generators are turned OFF.",
            description_hi="कमरे के आकार के अनुसार CADR 200+ m3/h क्षमता वाला ट्रू HEPA H13 प्यूरीफायर चुनें। ओजोन पैदा करने वाले आयनाइज़र बंद रखें।",
            budget_category="Above ₹1,000",
            impact_level="High",
            caution_note="Avoid purifiers that release ozone or rely exclusively on UV light. Mechanical filtration is the only medically verified method."
        ),
        IndoorMitigationItem(
            title_en="Exhaust Fan Replacement (High Static Pressure)",
            title_hi="हाई-स्पीड किचन एग्जॉस्ट फैन",
            description_en="Replace weak ornamental vents with a high static pressure motor exhaust fan to rapidly clear mustard oil tadka emissions.",
            description_hi="कमजोर पंखों के बदले मजबूत सक्शन क्षमता वाला एग्जॉस्ट पंखा लगाएं जो तेल और तड़के के धुएं को तुरंत बाहर निकाल सके।",
            budget_category="Above ₹1,000",
            impact_level="Medium"
        ),
    ]

    return IndoorAirAuditResponse(
        room_type=audit.room_type,
        estimated_risk_score=risk_score,
        estimated_risk_label=risk_label,
        color=color,
        sensor_notice="Estimated assessment based on behavioral inputs. Physical indoor monitor not connected.",
        plant_nuance_note="Note on Houseplants: While indoor plants like snake plants add psychological well-being, peer-reviewed studies confirm they do NOT meaningfully replace mechanical HEPA air filtration for PM2.5.",
        interventions_by_budget={
            "Free / ₹0": free_items,
            "Under ₹500": under_500_items,
            "₹500–₹1,000": tier_500_1000_items,
            "Above ₹1,000": above_1000_items,
        }
    )
