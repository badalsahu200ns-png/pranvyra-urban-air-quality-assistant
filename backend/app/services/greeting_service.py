"""
PRANVYRA Time-Based Personalized Voice Greeting Service.
Generates timezone-aware greetings for Indian Standard Time (Asia/Kolkata)
with minute-level boundary enforcement, bilingual English and Hindi phrasing,
and strict text sanitization.
"""
import re
from datetime import datetime
from typing import Optional, Dict, Any, Tuple
from zoneinfo import ZoneInfo

KOLKATA_TZ = ZoneInfo("Asia/Kolkata")


def sanitize_preferred_name(name: Optional[str]) -> Optional[str]:
    """
    Validates and sanitizes user-provided preferred name.
    Permits English letters, Devanagari Hindi characters, spaces, hyphens, and apostrophes.
    Rejects HTML, control characters, and inputs >30 characters.
    """
    if name is None:
        return None
    trimmed = name.strip()
    if not trimmed:
        return None
    if len(trimmed) > 30:
        raise ValueError("Preferred name must not exceed 30 characters.")
    
    # English & Devanagari script pattern
    pattern = r"^[a-zA-Z\u0900-\u097F\s'\-]+$"
    if not re.match(pattern, trimmed):
        raise ValueError("Preferred name contains invalid characters. Use letters and spaces only.")
    
    # Sanitize any residual bracket characters
    clean = re.sub(r"[<>&\"/]", "", trimmed)
    return clean


def get_greeting_slot_by_minute(hour: int, minute: int) -> Tuple[str, str, str]:
    """
    Determines greeting slot based on exact minute-of-day in Asia/Kolkata time:
    - 05:00:00 through 12:00:59 (300 to 720 mins) -> "morning", "Good morning", "सुप्रभात"
    - 12:01:00 through 17:00:59 (721 to 1020 mins) -> "afternoon", "Good afternoon", "शुभ दोपहर"
    - 17:01:00 through 22:00:59 (1021 to 1320 mins) -> "evening", "Good evening", "शुभ संध्या"
    - 22:01:00 through 04:59:59 (>1320 or <300 mins) -> "night", "Good night", "शुभ रात्रि"
    """
    total_minutes = hour * 60 + minute

    if 300 <= total_minutes <= 720:
        return "morning", "Good morning", "सुप्रभात"
    elif 721 <= total_minutes <= 1020:
        return "afternoon", "Good afternoon", "शुभ दोपहर"
    elif 1021 <= total_minutes <= 1320:
        return "evening", "Good evening", "शुभ संध्या"
    else:
        return "night", "Good night", "शुभ रात्रि"


def get_current_kolkata_time() -> datetime:
    """Returns current time localized in Asia/Kolkata."""
    return datetime.now(KOLKATA_TZ)


def generate_personalized_greeting(
    preferred_name: Optional[str] = None,
    language: str = "en",
    dt: Optional[datetime] = None
) -> Dict[str, Any]:
    """
    Constructs a personalized greeting using IST schedule.
    Accepts optional dt for precise boundary testing.
    """
    clean_name = sanitize_preferred_name(preferred_name)
    now_ist = dt if dt is not None else get_current_kolkata_time()
    
    # Ensure localized in Asia/Kolkata
    if now_ist.tzinfo is None:
        now_ist = now_ist.replace(tzinfo=KOLKATA_TZ)
    else:
        now_ist = now_ist.astimezone(KOLKATA_TZ)

    slot_id, base_en, base_hi = get_greeting_slot_by_minute(now_ist.hour, now_ist.minute)
    is_hi = language.lower() in ["hi", "hindi"]

    # Templates
    if slot_id == "morning":
        if clean_name:
            text_en = f"Good morning, {clean_name}! How can I help you breathe better today?"
            text_hi = f"सुप्रभात, {clean_name}! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे मदद कर सकता हूँ?"
        else:
            text_en = "Good morning! How can I help you breathe better today?"
            text_hi = "सुप्रभात! आज मैं आपको स्वच्छ और स्वस्थ सांस लेने में कैसे मदद कर सकता हूँ?"
    elif slot_id == "afternoon":
        if clean_name:
            text_en = f"Good afternoon, {clean_name}! Would you like to check your local air quality and weather?"
            text_hi = f"शुभ दोपहर, {clean_name}! क्या आप अपनी स्थानीय वायु गुणवत्ता और मौसम देखना चाहेंगे?"
        else:
            text_en = "Good afternoon! Would you like to check your local air quality and weather?"
            text_hi = "शुभ दोपहर! क्या आप अपनी स्थानीय वायु गुणवत्ता और मौसम देखना चाहेंगे?"
    elif slot_id == "evening":
        if clean_name:
            text_en = f"Good evening, {clean_name}! Let me help you plan a cleaner and healthier evening."
            text_hi = f"शुभ संध्या, {clean_name}! आइए आपकी शाम को अधिक स्वच्छ और स्वस्थ बनाने की योजना बनाएं।"
        else:
            text_en = "Good evening! Let me help you plan a cleaner and healthier evening."
            text_hi = "शुभ संध्या! आइए आपकी शाम को अधिक स्वच्छ और स्वस्थ बनाने की योजना बनाएं।"
    else:  # night
        if clean_name:
            text_en = f"Good night, {clean_name}! Take care and have a restful night."
            text_hi = f"शुभ रात्रि, {clean_name}! अपना ख्याल रखें और एक आरामदायक रात बिताएं।"
        else:
            text_en = "Good night! Take care and have a restful night."
            text_hi = "शुभ रात्रि! अपना ख्याल रखें और एक आरामदायक रात बिताएं।"

    spoken_text = text_hi if is_hi else text_en

    return {
        "slot": slot_id,
        "base_greeting_en": base_en,
        "base_greeting_hi": base_hi,
        "preferred_name": clean_name,
        "spoken_greeting": spoken_text,
        "text_en": text_en,
        "text_hi": text_hi,
        "language": "hi" if is_hi else "en",
        "timezone": "Asia/Kolkata",
        "local_time_ist": now_ist.strftime("%Y-%m-%d %H:%M:%S IST"),
        "hour_ist": now_ist.hour,
        "minute_ist": now_ist.minute
    }
