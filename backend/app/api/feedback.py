import uuid
import re
from datetime import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException
from app.models.schemas import FeedbackRequest, FeedbackResponse
from app.config import settings

router = APIRouter(prefix="/api/feedback", tags=["Contact & Feedback"])

FEEDBACK_SUBMISSIONS_LOG: List[Dict[str, Any]] = []

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@router.post("/submit", response_model=FeedbackResponse)
def submit_feedback(payload: FeedbackRequest):
    """
    Submits user feedback, performs strict 1,000-word validation,
    generates an audit reference ID, and records destination delivery.
    """
    username = payload.username.strip()
    email = payload.email.strip()
    message = payload.message.strip()

    if not username:
        raise HTTPException(status_code=400, detail="Username is required.")

    if not email or not EMAIL_REGEX.match(email):
        raise HTTPException(status_code=400, detail="A valid email address is required.")

    words = message.split()
    word_count = len(words)
    if word_count == 0:
        raise HTTPException(status_code=400, detail="Feedback message cannot be empty.")
    if word_count > 1000:
        raise HTTPException(
            status_code=400,
            detail=f"Message exceeds the 1,000 words limit. Your message has {word_count} words."
        )

    reference_id = f"FB-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"
    ts = datetime.utcnow().isoformat() + "Z"

    submission_record = {
        "reference_id": reference_id,
        "username": username,
        "email": email,
        "phone": payload.phone.strip() if payload.phone else None,
        "category": payload.category,
        "message": message,
        "word_count": word_count,
        "recipient_email": settings.FEEDBACK_RECIPIENT_EMAIL,
        "submitted_at": ts,
        "delivery_status": "LOGGED_IN_MEMORY_QUEUE"
    }
    FEEDBACK_SUBMISSIONS_LOG.append(submission_record)

    return FeedbackResponse(
        status="success",
        reference_id=reference_id,
        message=f"Thank you, {username}! Your feedback has been recorded in the session review queue for {settings.FEEDBACK_RECIPIENT_EMAIL} (outbound SMTP email dispatch is not enabled in this local environment).",
        recipient_email=settings.FEEDBACK_RECIPIENT_EMAIL,
        timestamp=ts
    )


@router.get("/creator-info")
def get_creator_info():
    """Returns official creator profile and direct contact channels."""
    return {
        "name": "Badal Kumar Sahu",
        "email": settings.FEEDBACK_RECIPIENT_EMAIL,
        "portfolio": "https://badalsahu200ns-png.github.io/",
        "linkedin": "https://linkedin.com/in/badalsahu200ns",
        "platform": "PRANVYRA — India's Clean-Air Intelligence Platform",
        "challenge": "PromptWars Virtual — Challenge 06: Urban Air Quality Assistant"
    }
