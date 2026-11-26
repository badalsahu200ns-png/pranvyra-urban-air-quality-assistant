"""
PRANVYRA Voice Intelligence Gateway.
Integrates ElevenLabs Speech Engine / Conversational AI with Google Gemini reasoning
and deterministic CPCB domain intelligence.
"""
import requests
from datetime import datetime
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Query, Request, Response
from app.config import settings
from app.models.schemas import (
    VoiceSessionResponse,
    VoiceQueryRequest,
    VoiceQueryResponse,
    DailyBriefingResponse,
    VoiceToolExecutionRequest,
    CopilotEvidence,
    GreetingRequest,
    GreetingResponse
)
from app.services.greeting_service import generate_personalized_greeting
from app.services.gemini_service import (
    execute_tool_internally,
    process_voice_turn,
    format_speech_friendly_text
)
from app.services.open_meteo import LocationResolutionError, geocode_indian_city, fetch_live_air_quality_data
from app.services.provenance import utc_now_iso
from app.services.rate_limiter import voice_rate_limiter

router = APIRouter(prefix="/api/voice", tags=["Voice Intelligence"])


def _enforce_voice_rate_limit(request: Optional[Request], endpoint_tag: str) -> None:
    client_host = request.client.host if (request is not None and request.client) else "local"
    key = f"{endpoint_tag}:{client_host}"
    allowed, retry_after = voice_rate_limiter.check_and_consume(
        key,
        limit=settings.VOICE_SESSION_RATE_LIMIT_PER_MINUTE,
    )
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Voice rate limit exceeded ({settings.VOICE_SESSION_RATE_LIMIT_PER_MINUTE} requests/min). Retry in {retry_after}s.",
            headers={"Retry-After": str(retry_after)},
        )


@router.get("/session", response_model=VoiceSessionResponse)
@router.post("/session", response_model=VoiceSessionResponse)
def create_voice_session(request: Request = None):
    """
    Creates a secure, short-lived session token or signed URL from ElevenLabs.
    The secret API key is never exposed to the client bundle.
    Gracefully falls back to browser Web Speech API when offline or network isolated.
    """
    _enforce_voice_rate_limit(request, "voice_session")
    api_key = settings.ELEVENLABS_API_KEY.strip() if settings.ELEVENLABS_API_KEY else ""
    agent_id = settings.ELEVENLABS_SPEECH_ENGINE_ID.strip() if settings.ELEVENLABS_SPEECH_ENGINE_ID else ""

    if not api_key or not agent_id:
        return VoiceSessionResponse(
            status="fallback",
            provider="web_speech_api",
            agent_id=agent_id or "f1abxvIEijusskcPWE5x",
            message="ElevenLabs credentials not configured on server. Engaging Tier 2 Web Speech API engine."
        )

    # Attempt to request a signed URL from ElevenLabs Conversational AI
    url = f"{settings.ELEVENLABS_API_BASE}/v1/convai/conversation/get_signed_url?agent_id={agent_id}"
    headers = {"xi-api-key": api_key}

    try:
        resp = requests.get(url, headers=headers, timeout=2.0)
        if resp.status_code == 200:
            data = resp.json()
            signed_url = data.get("signed_url")
            if signed_url:
                return VoiceSessionResponse(
                    status="ok",
                    provider="elevenlabs",
                    signed_url=signed_url,
                    agent_id=agent_id,
                    expires_in_seconds=900,
                    message="ElevenLabs Speech Engine session established successfully."
                )
    except Exception:
        # Network isolated / sandbox / timeout -> fallback smoothly
        pass

    return VoiceSessionResponse(
        status="fallback",
        provider="web_speech_api",
        agent_id=agent_id,
        message="ElevenLabs endpoint offline or sandbox network-isolated. Engaging Tier 2 Web Speech API engine."
    )


@router.post("/query", response_model=VoiceQueryResponse)
def handle_voice_query(payload: VoiceQueryRequest, request: Request = None):
    """
    Processes spoken user questions using Gemini Copilot with domain tools.
    Returns both structured visual evidence and phonetic, speech-friendly text.
    """
    _enforce_voice_rate_limit(request, "voice_query")
    if not payload.transcript or not payload.transcript.strip():
        raise HTTPException(status_code=422, detail="Voice transcript cannot be empty.")

    context = {
        "location": payload.context_location or "Bhubaneswar",
        "aqi": payload.context_aqi,
        "category": payload.context_category,
        "dominant_pollutant": payload.context_dominant_pollutant,
        "profile": payload.context_profile or {},
        "room_audit": payload.context_room_audit or {},
        "routine": payload.context_daily_routine or {}
    }

    result = process_voice_turn(payload.transcript, payload.language, context)

    evidence_dict = result.get("current_evidence") or {}
    evidence_obj = CopilotEvidence(
        aqi=evidence_dict.get("aqi"),
        category=evidence_dict.get("category"),
        dominant_pollutant=evidence_dict.get("dominant_pollutant"),
        location=evidence_dict.get("location"),
        provenance=evidence_dict.get("provenance")
    ) if evidence_dict else None

    return VoiceQueryResponse(
        transcript=payload.transcript,
        spoken_text=result["spoken_text"],
        display_summary=result["display_summary"],
        recommendations=result.get("recommendations", []),
        current_evidence=evidence_obj,
        language=payload.language,
        provider=result.get("provider", "deterministic_cpcb_fallback"),
        is_ai_generated=result.get("is_ai_generated", False),
    )


@router.get("/briefing", response_model=DailyBriefingResponse)
def get_daily_clean_air_briefing(
    city: str = Query("Bhubaneswar", description="Indian city name"),
    language: str = Query("en", description="Language code (en or hi)")
):
    """
    Produces the 6-component 'My Daily Clean-Air Briefing':
    1. Current local air conditions
    2. Dominant pollutant concern
    3. Recommended outdoor activity window
    4. Family precautions
    5. Indoor ventilation guidance
    6. One practical sustainable action
    """
    try:
        coords = geocode_indian_city(city)
    except LocationResolutionError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    air_data = fetch_live_air_quality_data(coords["lat"], coords["lon"], coords["name"])

    aqi = air_data["naqi"]["aqi"]
    category = air_data["naqi"]["category"]
    category_hi = air_data["naqi"].get("category_hi", "डेटा अनुपलब्ध")
    color = air_data["naqi"]["color"]
    dominant = air_data["naqi"]["dominant_pollutant"]
    wind_kmh = air_data["weather"].get("wind_speed_kmh")
    temp_c = air_data["weather"].get("temperature_c")
    is_available = aqi is not None

    if not is_available:
        cond_en = f"Live air quality telemetry is currently unavailable for {coords['name']} ({air_data.get('error_detail') or 'provider unreachable'}). No fabricated AQI is shown."
        cond_hi = f"{coords['name']} के लिए लाइव वायु गुणवत्ता डेटा वर्तमान में उपलब्ध नहीं है। कोई अनुमानित संख्या नहीं दिखाई जा रही है।"
        dom_en = "Dominant pollutant cannot be determined while live telemetry is unavailable."
        dom_hi = "लाइव डेटा उपलब्ध न होने के कारण मुख्य प्रदूषक ज्ञात नहीं है।"
        opt_window_en = "Check local visibility; prefer midday hours (12:30 PM - 3:30 PM) when clear"
        opt_window_hi = "स्थानीय दृश्यता जांचें; साफ मौसम में दोपहर 12:30 से 3:30 बजे का समय चुनें"
        window_rationale_en = "Precautionary solar convective window used when live telemetry is offline."
        fam_en = "Sensitive groups (infants, asthmatics, seniors) should avoid visible smoke or heavy roadside traffic."
        fam_hi = "शिशुओं, बुजुर्गों और दमा रोगियों को दिखने वाले धुएं और भारी ट्रैफिक से बचना चाहिए।"
    else:
        met_note_en = f" Temperature is {temp_c}°C with wind speed of {wind_kmh} km/h." if temp_c is not None and wind_kmh is not None else ""
        met_note_hi = f" तापमान {temp_c}°C और हवा की गति {wind_kmh} किमी/घंटा है।" if temp_c is not None and wind_kmh is not None else ""
        cond_en = f"In {coords['name']}, current CPCB NAQI is {aqi} ({category}, {air_data['observation_type']}).{met_note_en}"
        cond_hi = f"{coords['name']} में वर्तमान वायु गुणवत्ता सूचकांक (AQI) {aqi} है, जो '{category_hi}' श्रेणी में है।{met_note_hi}"
        dom_en = f"Primary atmospheric pollutant is {dominant}, capable of penetrating deep into alveolar lung tissues."
        dom_hi = f"हवा में प्रमुख हानिकारक प्रदूषक {dominant} है, जो सांस के माध्यम से फेफड़ों में गहराई तक पहुंच सकता है।"

        if aqi > 250:
            opt_window_en = "Avoid all outdoor workouts today; exercise indoors."
            opt_window_hi = "आज बाहर किसी भी तरह की कसरत से बचें; घर के अंदर ही योग करें।"
            window_rationale_en = "Atmospheric boundary layer is low and vehicular particulate emissions remain trapped near the surface."
        else:
            opt_window_en = "1:00 PM to 3:45 PM"
            opt_window_hi = "दोपहर 1:00 बजे से 3:45 बजे के बीच"
            window_rationale_en = "Peak midday solar convection lifts ground-level smog, offering the cleanest surface breathing air of the day."

        if aqi > 200:
            fam_en = "High-risk groups—infants, asthmatics, and seniors—should remain indoors and wear authentic N95 respirators if traveling."
            fam_hi = "शिशुओं, बुजुर्गों और दमा रोगियों को घर के अंदर रहना चाहिए और बाहर जाने पर प्रमाणित N95 मास्क पहनना चाहिए।"
        else:
            fam_en = "Healthy adults can carry on standard daytime activities. Sensitive individuals should avoid early morning cardio near traffic."
            fam_hi = "स्वस्थ वयस्क सामान्य दिनचर्या जारी रख सकते हैं। संवेदनशील लोग सुबह भारी ट्रैफिक वाले इलाकों में टहलने से बचें।"

    # 5. Indoor ventilation guidance
    vent_en = "Keep home windows shut during morning rush hours. Cross-ventilate briefly between 1:00 PM and 3:30 PM if outdoor air is clear. Use wet mopping instead of broom sweeping."
    vent_hi = "सुबह के ट्रैफिक समय खिड़कियां बंद रखें। दोपहर 1:00 से 3:30 के बीच साफ हवा होने पर ही वेंटिलेशन करें और झाड़ू के बजाय गीला पोछा लगाएं।"

    # 6. Sustainable action
    act_en = "Prefer metro, e-bus, or shared transit where practical, and avoid any open burning of leaves or waste."
    act_hi = "संभव हो तो मेट्रो, ई-बस या साझा वाहन चुनें और सूखे पत्ते या कचरा बिल्कुल न जलाएं।"

    components = {
        "current_conditions": cond_en if language != "hi" else cond_hi,
        "dominant_pollutant_concern": dom_en if language != "hi" else dom_hi,
        "outdoor_activity_window": f"{opt_window_en}. {window_rationale_en}" if language != "hi" else f"{opt_window_hi}।",
        "family_precautions": fam_en if language != "hi" else fam_hi,
        "indoor_ventilation_guidance": vent_en if language != "hi" else vent_hi,
        "sustainable_action": act_en if language != "hi" else act_hi,
    }

    spoken_en = format_speech_friendly_text(
        f"Here is your PRANVYRA Clean-Air Briefing for {coords['name']}. "
        f"{cond_en} {dom_en} "
        f"Outdoor guidance: {opt_window_en}. "
        f"{fam_en} For your home: {vent_en} "
        f"Clean habit: {act_en}",
        language="en"
    )

    spoken_hi = format_speech_friendly_text(
        f"नमस्ते! {coords['name']} के लिए प्राणवीरा क्लीन-एयर दैनिक ब्रीफिंग। "
        f"{cond_hi} {dom_hi} "
        f"बाहरी गतिविधि सलाह: {opt_window_hi}। "
        f"{fam_hi} घर की सुरक्षा के लिए: {vent_hi} "
        f"हरित कदम: {act_hi}",
        language="hi"
    )

    return DailyBriefingResponse(
        status="ok" if is_available else "unavailable",
        city=coords["name"],
        generated_at=utc_now_iso(),
        aqi=aqi,
        category=category,
        category_hi=category_hi,
        color=color,
        dominant_pollutant=dominant,
        provenance=air_data["provenance"],
        components=components,
        spoken_briefing_en=spoken_en,
        spoken_briefing_hi=spoken_hi,
        optimal_activity_window=opt_window_en,
        optimal_activity_window_hi=opt_window_hi
    )


@router.post("/tool")
def execute_voice_tool(payload: VoiceToolExecutionRequest):
    """
    Executes domain tools when called by conversational AI agents or client tools.
    Integrates seamlessly with all 8 domain tools.
    """
    valid_tools = [
        "get_air_quality", "get_weather", "get_forecast",
        "assess_indoor_air", "calculate_green_impact",
        "generate_daily_routine", "generate_community_advisory",
        "get_family_profile"
    ]
    if payload.tool_name not in valid_tools:
        raise HTTPException(status_code=400, detail=f"Unknown tool '{payload.tool_name}'. Must be one of {valid_tools}")

    result = execute_tool_internally(payload.tool_name, payload.arguments, payload.context)
    return {
        "status": "success",
        "tool_name": payload.tool_name,
        "result": result
    }



@router.post("/greeting", response_model=GreetingResponse)
def get_voice_greeting(payload: GreetingRequest):
    """
    Returns time-based personalized greeting calculated using Asia/Kolkata timezone.
    Follows exact IST minute boundaries and sanitizes preferred name.
    """
    try:
        greeting_data = generate_personalized_greeting(
            preferred_name=payload.preferred_name,
            language=payload.language
        )
        greeting_data["spoken_text"] = greeting_data["text_en"]
        greeting_data["spoken_text_hi"] = greeting_data["text_hi"]
        return GreetingResponse(**greeting_data)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
