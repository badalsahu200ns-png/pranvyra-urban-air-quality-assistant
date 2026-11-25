"""
Gemini Decisions API Routes.
Exposes endpoints for bounded classification, evidence completeness scoring,
and conversational voice intent routing.
"""
from fastapi import APIRouter
from typing import Dict, Any, Optional
from app.models.schemas import DecisionsRequest, DecisionsResponse
from app.services.decisions_service import evaluate_decision_request

router = APIRouter(prefix="/api/decisions", tags=["Gemini Decisions API"])


@router.post("/evaluate", response_model=DecisionsResponse)
def evaluate_decision_endpoint(payload: DecisionsRequest):
    """
    Main evaluation endpoint for Gemini Decisions API.
    Routes to gemini-decision-1 structured engine.
    """
    result = evaluate_decision_request(
        use_case=payload.use_case,
        input_text=payload.input_text,
        input_data=payload.input_data,
        audio_uri=payload.audio_uri,
        audio_mime_type=payload.audio_mime_type,
        questions=[q.dict() for q in payload.questions] if payload.questions else None,
        confidence_threshold=payload.confidence_threshold,
    )
    return DecisionsResponse(**result)


@router.post("/classify-community-report")
def classify_community_report_endpoint(payload: Dict[str, Any]):
    """Classifies community hazard report (burning, construction, industrial)."""
    text = payload.get("description", "") or payload.get("text", "")
    threshold = float(payload.get("confidence_threshold", 0.70))
    result = evaluate_decision_request(
        use_case="community_report",
        input_text=text,
        input_data=payload,
        confidence_threshold=threshold,
    )
    return result


@router.post("/classify-sustainability-action")
def classify_sustainability_action_endpoint(payload: Dict[str, Any]):
    """Classifies user sustainability action into 5 categories."""
    text = payload.get("notes", "") or payload.get("title", "") or payload.get("text", "")
    threshold = float(payload.get("confidence_threshold", 0.70))
    result = evaluate_decision_request(
        use_case="sustainability_action",
        input_text=text,
        input_data=payload,
        confidence_threshold=threshold,
    )
    return result


@router.post("/score-evidence")
def score_evidence_endpoint(payload: Dict[str, Any]):
    """Scores evidence completeness and runs PII audit."""
    threshold = float(payload.get("confidence_threshold", 0.70))
    result = evaluate_decision_request(
        use_case="evidence_completeness",
        input_data=payload,
        confidence_threshold=threshold,
    )
    return result


@router.post("/classify-voice-intent")
def classify_voice_intent_endpoint(payload: Dict[str, Any]):
    """Classifies spoken voice intent and urgency."""
    text = payload.get("prompt", "") or payload.get("transcript", "") or payload.get("text", "")
    threshold = float(payload.get("confidence_threshold", 0.70))
    audio_uri = payload.get("audio_uri")
    audio_mime_type = payload.get("audio_mime_type", "audio/wav")
    result = evaluate_decision_request(
        use_case="voice_intent",
        input_text=text,
        audio_uri=audio_uri,
        audio_mime_type=audio_mime_type,
        confidence_threshold=threshold,
    )
    return result
