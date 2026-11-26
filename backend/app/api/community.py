import uuid
from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter
from app.models.schemas import (
    CommunityReportRequest,
    CommunityReportResponse,
    RwaAdvisoryRequest,
    RwaAdvisoryResponse
)
from app.services.database import insert_community_report, list_community_reports_by_city

router = APIRouter(prefix="/api/community", tags=["Community Air Action"])

# Deprecated direct-list alias preserved only for legacy module imports; source of truth is SQLite.
COMMUNITY_REPORTS_STORE: List[dict] = []


@router.post("/report", response_model=CommunityReportResponse)
def submit_community_report(report: CommunityReportRequest):
    """
    Submits citizen civic air report and stores it durably in SQLite.
    Strictly classified as UNVERIFIED to prevent misleading panic.
    """
    report_id = f"REP-{uuid.uuid4().hex[:6].upper()}"
    ts = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")

    new_entry = {
        "report_id": report_id,
        "city": report.city.strip(),
        "locality": report.locality.strip(),
        "hazard_type": report.hazard_type,
        "description": report.description.strip(),
        "has_photo": bool(report.photo_base64),
        "timestamp": ts,
        "status": "UNVERIFIED",
    }
    insert_community_report(new_entry)
    COMMUNITY_REPORTS_STORE.insert(0, new_entry)

    return CommunityReportResponse(
        report_id=report_id,
        city=report.city.strip(),
        locality=report.locality.strip(),
        hazard_type=report.hazard_type,
        timestamp=ts,
        status="UNVERIFIED",
        disclaimer=(
            "Community reports are citizen-submitted and marked UNVERIFIED until independently validated. "
            "Reports are not automatically dispatched to municipal authorities without formal civic integration."
        ),
    )


@router.get("/reports")
def list_community_reports(city: str = "Bhubaneswar"):
    """Lists durable citizen-submitted community reports strictly for the selected city."""
    return list_community_reports_by_city(city)


@router.post("/rwa-advisory", response_model=RwaAdvisoryResponse)
def generate_rwa_advisory(req: RwaAdvisoryRequest):
    """
    Generates actionable, fact-checked WhatsApp RWA bulletin
    with community clean-air protocols.
    """
    is_hi = req.language in ["hi", "hindi"]

    if is_hi:
        whatsapp_msg = (
            f"🌿 *आरडब्ल्यूए स्वच्छ वायु सूचना — {req.rwa_name}*\n"
            f"📍 *क्षेत्र:* {req.locality}, {req.city}\n"
            f"📊 *आज का वायु गुणवत्ता स्तर:* AQI {req.aqi} ({req.category})\n"
            f"⚠️ *मुख्य चिंता:* {req.primary_concern}\n\n"
            f"*निवासियों के लिए आवश्यक निर्देश:*\n"
            f"1. 🚫 कॉलोनी परिसर में सूखे पत्ते, कचरा या प्लास्टिक जलाना पूर्णतः वर्जित है।\n"
            f"2. 🚰 सफाई कर्मचारियों से कहें कि झाड़ू लगाने से पहले हल्का पानी का छिड़काव करें ताकि धूल न उड़े।\n"
            f"3. 🚸 बुजुर्ग और बच्चे सुबह 6 से 9 बजे के बीच खुले मैदान में टहलने से बचें।\n"
            f"4. 😷 बाहर निकलने पर N95 मास्क का उपयोग करें।\n\n"
            f"— *{req.rwa_name} प्रबंध समिति* | *PRANVYRA Clean-Air Grid*"
        )
        checklist = [
            "कॉलोनी गेट पर कूड़ा जलाने पर रोक का बोर्ड लगाएं",
            "सुबह झाड़ू से पहले सड़कों पर पानी छिड़काव सुनिश्चित करें",
            "गार्ड्स को रात में कचरे की आग की जगह इलेक्ट्रिक हीटर उपलब्ध कराएं",
            "निवासियों को शेयरिंग / कारपूलिंग के लिए प्रेरित करें"
        ]
    else:
        whatsapp_msg = (
            f"🌿 *RWA CLEAN-AIR BULLETIN — {req.rwa_name}*\n"
            f"📍 *Locality:* {req.locality}, {req.city}\n"
            f"📊 *Air Quality Today:* AQI {req.aqi} ({req.category})\n"
            f"⚠️ *Key Alert:* {req.primary_concern}\n\n"
            f"*Recommended Community Actions:*\n"
            f"1. 🚫 Strict zero-tolerance for open biomass, dry leaf, or plastic burning.\n"
            f"2. 🚰 Instruct maintenance staff to wet-sprinkle unpaved paths before morning sweeping.\n"
            f"3. 🚸 Encourage seniors and children to reschedule early morning cardio indoors.\n"
            f"4. 😷 Wear certified N95 respirators during outdoor transit.\n\n"
            f"— *Managing Committee, {req.rwa_name}* | *Powered by PRANVYRA*"
        )
        checklist = [
            "Mandate water sprinkling before compound sweeping",
            "Provide electric room heaters to night security guards to prevent open waste fires",
            "Set up dedicated organic waste leaf composting pit",
            "Broadcast carpool schedules for common school drop-offs"
        ]

    return RwaAdvisoryResponse(
        rwa_name=req.rwa_name,
        whatsapp_message=whatsapp_msg,
        action_checklist=checklist,
        generated_at=datetime.utcnow().isoformat() + "Z"
    )
