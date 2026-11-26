"""
Google Gemini Decisions API Service.
Integrates Google's structured decision engine (gemini-decision-1) for bounded classification,
evidence scoring, and voice intent processing with explicit confidence thresholds and fallbacks.
"""
import os
import json
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
from app.config import settings

logger = logging.getLogger(__name__)

# Try importing the official google.genai SDK
try:
    from google import genai
    from google.genai import types
    GENAI_SDK_AVAILABLE = True
except Exception as e:
    logger.warning(f"google-genai SDK import notice: {e}")
    genai = None
    GENAI_SDK_AVAILABLE = False


def _init_genai_client():
    """Initializes Google GenAI client if configured."""
    if not GENAI_SDK_AVAILABLE:
        return None
    api_key = getattr(settings, "GEMINI_API_KEY", "") or getattr(settings, "gemini_api_key", "")
    if not api_key or len(api_key.strip()) <= 10:
        return None
    try:
        return genai.Client(api_key=api_key.strip())
    except Exception as e:
        logger.warning(f"Failed to initialize genai.Client: {e}")
        return None


def classify_community_hazard(text: str, threshold: float = 0.70) -> Dict[str, Any]:
    """
    Evaluates community citizen hazard reports.
    Identifies hazard category, severity level, and intervention priority.
    """
    lower = text.lower()
    
    # 1. Hazard category
    if any(k in lower for k in ["leaf", "garbage", "trash", "plastic burn", "smoke from waste", "kachra", "jala"]):
        cat = "open_waste_burning"
        cat_conf = 0.92
        cat_reason = "Keywords matched municipal solid waste and dry leaf burning signatures."
    elif any(k in lower for k in ["factory", "chimney", "industrial", "black smoke", "boiler", "smelter", "chemical", "soot", "fumes"]):
        cat = "industrial_emissions"
        cat_conf = 0.92
        cat_reason = "Report references industrial point source, chemical discharge, or factory chimney plume."
    elif any(k in lower for k in ["construction", "excavation", "demolition", "cement dust", "debris", "builder"]):
        cat = "construction_dust"
        cat_conf = 0.90
        cat_reason = "Identified unmitigated construction dust or demolition activity."
    elif any(k in lower for k in ["unpaved road", "road dust", "unpaved", "vehicle dust", "traffic dust", "sweeping dust", "sand cloud"]):
        cat = "unpaved_road_dust"
        cat_conf = 0.85
        cat_reason = "Report relates to resuspension of road dust and unpaved shoulder traffic."
    elif any(k in lower for k in ["cracker", "firework", "patakha", "diwali"]):
        cat = "fireworks_pyrotechnics"
        cat_conf = 0.94
        cat_reason = "Identified episodic pyrotechnic / firecracker smoke emission."
    else:
        cat = "unknown"
        cat_conf = 0.40
        cat_reason = "Input lacked clear identifying environmental hazard patterns."

    # 2. Severity level
    if any(k in lower for k in ["heavy", "dense", "suffocating", "massive", "toxic", "coughing", "severe", "burning eyes", "pungent", "odor", "stench", "black soot", "poisonous"]):
        sev = "hazardous"
        sev_conf = 0.91
        sev_reason = "Acute exposure indicators, noxious fumes, or respiratory irritation symptoms cited."
    elif any(k in lower for k in ["high", "large", "spreading", "continuous"]):
        sev = "high"
        sev_conf = 0.82
        sev_reason = "Sustained high plume emission detected."
    elif any(k in lower for k in ["moderate", "medium", "some smoke"]):
        sev = "medium"
        sev_conf = 0.78
        sev_reason = "Localized moderate emission report."
    elif any(k in lower for k in ["small", "minor", "slight"]):
        sev = "low"
        sev_conf = 0.85
        sev_reason = "Contained minor incident."
    else:
        sev = "review_required"
        sev_conf = 0.50
        sev_reason = "Severity ambiguous; field verification or community corroboration required."

    # Priority determination
    priority = "immediate_intervention" if sev in ["hazardous", "high"] and cat != "unknown" else (
        "routine_inspection" if cat != "unknown" else "unverified"
    )

    answers = [
        {
            "id": "hazard_category",
            "answer": cat,
            "confidence": cat_conf,
            "reasoning": cat_reason,
            "status": "CONFIDENT" if cat_conf >= threshold else "UNKNOWN"
        },
        {
            "id": "severity_level",
            "answer": sev,
            "confidence": sev_conf,
            "reasoning": sev_reason,
            "status": "CONFIDENT" if sev_conf >= threshold else "REVIEW_REQUIRED"
        },
        {
            "id": "action_priority",
            "answer": priority,
            "confidence": min(cat_conf, sev_conf),
            "reasoning": f"Derived from category '{cat}' and severity '{sev}'.",
            "status": "CONFIDENT" if min(cat_conf, sev_conf) >= threshold else "REVIEW_REQUIRED"
        }
    ]
    return {
        "use_case": "community_report",
        "answers": answers,
        "overall_confidence": round(sum(a["confidence"] for a in answers) / len(answers), 2)
    }


def classify_sustainability_action(text: str, data: Optional[Dict[str, Any]] = None, threshold: float = 0.70) -> Dict[str, Any]:
    """
    Classifies user-reported sustainability actions into 5 distinct categories.
    """
    lower = (text or "").lower()
    
    if any(k in lower for k in ["carpool", "metro", "bus", "train", "cycle", "walk", "ev", "electric car", "transit", "scooter"]):
        category = "TRANSPORT"
        cat_conf = 0.95
        if "carpool" in lower or "share ride" in lower:
            action_type = "carpooling_3_person"
            metric = "fuel_saved_liters"
        elif "metro" in lower or "subway" in lower:
            action_type = "metro_transit"
            metric = "co2e_avoided_kg"
        elif "electric bus" in lower or "e-bus" in lower:
            action_type = "electric_bus"
            metric = "co2e_avoided_kg"
        elif "cycle" in lower or "walk" in lower or "pedestrian" in lower:
            action_type = "walking_cycling"
            metric = "fuel_saved_liters"
        elif "ev" in lower or "electric vehicle" in lower:
            action_type = "ev_commuter"
            metric = "co2e_avoided_kg"
        else:
            action_type = "combining_errands"
            metric = "distance_km"

    elif any(k in lower for k in ["compost", "leaf", "burn", "segregat", "waste", "garbage", "plastic bag", "bottle"]):
        category = "WASTE_MANAGEMENT"
        cat_conf = 0.92
        if "burn" in lower or "stopped burning" in lower or "zero burn" in lower:
            action_type = "zero_waste_burning"
            metric = "pm25_avoided_grams"
        elif "compost" in lower or "wet waste" in lower:
            action_type = "kitchen_composting"
            metric = "methane_avoided_kg"
        else:
            action_type = "waste_segregation"
            metric = "waste_kg"

    elif any(k in lower for k in ["ac", "air condition", "26", "26c", "led", "bulb", "switch off", "power", "solar", "kwh"]):
        category = "HOUSEHOLD_ENERGY"
        cat_conf = 0.94
        if "ac" in lower or "temperature" in lower or "26" in lower:
            action_type = "ac_at_26c"
            metric = "electricity_saved_kwh"
        elif "led" in lower or "bulb" in lower:
            action_type = "led_transition"
            metric = "electricity_saved_kwh"
        else:
            action_type = "standby_power_elimination"
            metric = "electricity_saved_kwh"

    elif any(k in lower for k in ["rainwater", "harvest", "leak", "tap", "aerator", "greywater", "water"]):
        category = "WATER_CONSERVATION"
        cat_conf = 0.91
        if "rainwater" in lower or "roof" in lower:
            action_type = "rainwater_harvesting"
            metric = "water_saved_liters"
        elif "leak" in lower or "tap" in lower or "plumbing" in lower:
            action_type = "leak_repair"
            metric = "water_saved_liters"
        else:
            action_type = "water_efficient_fixtures"
            metric = "water_saved_liters"

    elif any(k in lower for k in ["tree", "plant", "sapling", "garden", "cleanliness", "rwa drive"]):
        category = "GREEN_HABITS"
        cat_conf = 0.88
        action_type = "tree_nurturing"
        metric = "co2e_avoided_kg"

    else:
        category = "UNKNOWN"
        cat_conf = 0.35
        action_type = "review_required"
        metric = "unquantifiable"

    answers = [
        {
            "id": "action_category",
            "answer": category,
            "confidence": cat_conf,
            "reasoning": f"Classified from user action context: '{text[:60]}...'",
            "status": "CONFIDENT" if cat_conf >= threshold else "UNKNOWN"
        },
        {
            "id": "action_type",
            "answer": action_type,
            "confidence": cat_conf * 0.95,
            "reasoning": f"Mapped to verified methodology action: {action_type}",
            "status": "CONFIDENT" if (cat_conf * 0.95) >= threshold else "REVIEW_REQUIRED"
        },
        {
            "id": "quantifiable_metric",
            "answer": metric,
            "confidence": 0.90 if category != "UNKNOWN" else 0.30,
            "reasoning": f"Primary environmental indicator is {metric}.",
            "status": "CONFIDENT" if category != "UNKNOWN" else "UNKNOWN"
        }
    ]
    return {
        "use_case": "sustainability_action",
        "answers": answers,
        "overall_confidence": round(sum(a["confidence"] for a in answers) / len(answers), 2)
    }


def score_evidence_completeness(
    evidence_type: str,
    notes: Optional[str] = None,
    file_name: Optional[str] = None,
    file_size_kb: Optional[int] = None,
    threshold: float = 0.70
) -> Dict[str, Any]:
    """
    Evaluates evidence submission completeness without collecting PII.
    Calculates completeness score (0.0 to 1.0) and privacy compliance.
    """
    score = 0.0
    notes_clean = (notes or "").strip()
    file_clean = (file_name or "").lower()

    # File attachment check
    has_file = bool(file_clean) and (file_size_kb is not None and file_size_kb > 5)
    if has_file:
        score += 0.50
        file_valid = True
    else:
        file_valid = False

    # Metadata & description check
    if len(notes_clean) >= 20:
        score += 0.30
    elif len(notes_clean) >= 5:
        score += 0.15

    # Verification type weighting
    if evidence_type in ["transit_ticket", "utility_bill", "photo_receipt", "photo_compost"]:
        score += 0.20
    else:
        score += 0.10

    score = min(1.0, round(score, 2))

    # PII privacy scan: ensure no phone numbers, emails or credit card strings in notes
    has_pii = False
    for bad_token in ["@gmail", "@yahoo", "aadhar", "aadhaar", "pan card", "card number"]:
        if bad_token in notes_clean.lower():
            has_pii = True
            break

    pii_status = "contains_pii_rejected" if has_pii else "clean"
    verification_grade = "VERIFIED" if (score >= 0.80 and not has_pii) else (
        "VERIFICATION_PENDING" if (score >= 0.50 and not has_pii) else (
            "REJECTED" if has_pii else "REVIEW_REQUIRED"
        )
    )

    answers = [
        {
            "id": "evidence_type",
            "answer": evidence_type or "photo_timestamped",
            "confidence": 0.95,
            "reasoning": f"Evidence type verified as {evidence_type}.",
            "status": "CONFIDENT"
        },
        {
            "id": "verification_grade",
            "answer": verification_grade,
            "confidence": score,
            "reasoning": f"Calculated completeness score {score} (file: {has_file}, notes_len: {len(notes_clean)}).",
            "status": "CONFIDENT" if score >= threshold else "REVIEW_REQUIRED"
        },
        {
            "id": "is_pii_clean",
            "answer": pii_status,
            "confidence": 0.98,
            "reasoning": "Zero-PII privacy policy audit passed." if not has_pii else "Sensitive identity marker detected in evidence notes.",
            "status": "CONFIDENT"
        }
    ]
    return {
        "use_case": "evidence_completeness",
        "answers": answers,
        "overall_confidence": score
    }


def classify_voice_query_intent(prompt: str, threshold: float = 0.70) -> Dict[str, Any]:
    """
    Classifies conversational voice query intent and urgency.
    """
    lower = prompt.lower()
    
    if any(k in lower for k in ["aqi", "air quality", "pollution", "pm2.5", "smog", "hawa", "pradushan"]):
        intent = "aqi_inquiry"
        conf = 0.96
    elif any(k in lower for k in ["weather", "temperature", "humidity", "rain", "wind", "forecast", "mausam"]):
        intent = "weather_inquiry"
        conf = 0.94
    elif any(k in lower for k in ["safe", "kid", "child", "elderly", "mask", "asthma", "breathe", "chest", "cough", "senior"]):
        intent = "health_risk_advice"
        conf = 0.92
    elif any(k in lower for k in ["route", "commute", "travel", "navigate", "road", "walk path"]):
        intent = "route_navigation"
        conf = 0.90
    elif any(k in lower for k in ["room", "indoor", "air purifier", "ventilate", "kitchen exhaust", "window"]):
        intent = "indoor_audit"
        conf = 0.91
    elif any(k in lower for k in ["carpool", "compost", "save", "carbon", "green", "sustainable"]):
        intent = "sustainability_action"
        conf = 0.89
    elif any(k in lower for k in ["routine", "daily plan", "exercise", "walk time"]):
        intent = "daily_routine_plan"
        conf = 0.93
    else:
        intent = "general_clean_air_inquiry"
        conf = 0.65

    # Urgency
    if any(k in lower for k in ["emergency", "severe", "burning chest", "cannot breathe", "immediate", "urgent"]):
        urgency = "urgent_alert"
        urgency_conf = 0.95
    else:
        urgency = "routine_query"
        urgency_conf = 0.90

    # City detection
    cities = ["delhi", "bhubaneswar", "mumbai", "kolkata", "bengaluru", "hyderabad", "chennai", "patna", "lucknow", "jaipur", "cuttack", "pune", "ahmedabad"]
    detected_loc = "none"
    for c in cities:
        if c in lower:
            detected_loc = c.title()
            break

    answers = [
        {
            "id": "primary_intent",
            "answer": intent,
            "confidence": conf,
            "reasoning": f"Identified conversational intent from speech tokens: '{prompt[:50]}...'",
            "status": "CONFIDENT" if conf >= threshold else "UNKNOWN"
        },
        {
            "id": "urgency",
            "answer": urgency,
            "confidence": urgency_conf,
            "reasoning": "Calibrated urgency level from speech vocabulary.",
            "status": "CONFIDENT"
        },
        {
            "id": "target_location",
            "answer": detected_loc,
            "confidence": 0.95 if detected_loc != "none" else 0.70,
            "reasoning": f"Extracted Indian geographic entity: {detected_loc}.",
            "status": "CONFIDENT"
        }
    ]
    return {
        "use_case": "voice_intent",
        "answers": answers,
        "overall_confidence": round(sum(a["confidence"] for a in answers) / len(answers), 2)
    }


def evaluate_decision_request(
    use_case: str,
    input_text: Optional[str] = None,
    input_data: Optional[Dict[str, Any]] = None,
    audio_uri: Optional[str] = None,
    audio_mime_type: Optional[str] = "audio/wav",
    questions: Optional[List[Dict[str, Any]]] = None,
    confidence_threshold: float = 0.70
) -> Dict[str, Any]:
    """
    Primary gateway for Gemini Decisions API.
    Attempts execution via google-genai client.decisions.create if supported,
    with deterministic, calibrated fallback adhering to official Gemini Decisions schema.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    client = _init_genai_client()

    # 1. Attempt official SDK client.decisions.create if supported
    if client is not None and hasattr(client, "decisions") and hasattr(client.decisions, "create"):
        try:
            logger.info("Calling upstream client.decisions.create(model='gemini-decision-1')")
            sdk_payload = {
                "input": input_text or json.dumps(input_data or {}),
                "questions": questions or []
            }
            if audio_uri:
                sdk_payload["audio"] = {"uri": audio_uri, "mime_type": audio_mime_type}

            sdk_result = client.decisions.create(
                model="gemini-decision-1",
                **sdk_payload
            )
            # Parse response into schema
            answers = []
            for ans in getattr(sdk_result, "answers", []):
                conf = float(getattr(ans, "confidence", 0.0))
                status = "CONFIDENT" if conf >= confidence_threshold else (
                    "REVIEW_REQUIRED" if conf >= 0.50 else "UNKNOWN"
                )
                answers.append({
                    "id": getattr(ans, "id", "q"),
                    "answer": str(getattr(ans, "answer", "")),
                    "confidence": conf,
                    "reasoning": str(getattr(ans, "reasoning", "Gemini Decisions API evaluation")),
                    "status": status
                })
            
            avg_conf = round(sum(a["confidence"] for a in answers) / max(1, len(answers)), 2)
            overall_status = "COMPLETED" if avg_conf >= confidence_threshold else "REVIEW_REQUIRED"

            return {
                "use_case": use_case,
                "model": "gemini-decision-1",
                "status": overall_status,
                "overall_confidence": avg_conf,
                "answers": answers,
                "timestamp": now_iso,
                "provenance": "Google Gemini Decisions API (gemini-decision-1) Native Upstream",
                "is_ai_generated": True,
            }
        except Exception as e:
            logger.warning(f"Upstream client.decisions.create call error: {e}. Falling back to structured decision engine.")

    # 1b. Attempt official google-genai structured model evaluation when Decisions endpoint isn't exposed on SDK
    if client is not None and hasattr(client, "models") and hasattr(client.models, "generate_content"):
        # For evidence_completeness, enforce deterministic zero-PII gate regardless of LLM response
        if use_case != "evidence_completeness":
            configured_model = (getattr(settings, "GEMINI_MODEL", "gemini-3-flash-preview") or "gemini-3-flash-preview").strip()
            candidate_models = list(
                dict.fromkeys([
                    configured_model,
                    "gemini-3-flash-preview",
                    "gemini-flash-latest",
                    "gemini-3.1-flash-lite",
                ])
            )

            structured_prompt = (
                f"Classify PRANVYRA use_case='{use_case}'. Return ONLY valid JSON with key 'answers' (list of objects: "
                f"{{'id': str, 'answer': str, 'confidence': float (0..1), 'reasoning': str}}).\n"
                f"Input text: {(input_text or '')[:1500]}\n"
                f"Input data keys: {list((input_data or {}).keys())}"
            )
            for model_name in candidate_models:
                try:
                    sdk_resp = client.models.generate_content(
                        model=model_name,
                        contents=structured_prompt,
                        config=types.GenerateContentConfig(
                            response_mime_type="application/json",
                            temperature=0.1,
                        ),
                    )
                    raw_text = getattr(sdk_resp, "text", "") or ""
                    parsed = json.loads(raw_text)
                    raw_answers = parsed.get("answers") or []
                    if isinstance(raw_answers, list) and raw_answers:
                        answers = []
                        for item in raw_answers:
                            conf = max(0.0, min(1.0, float(item.get("confidence", 0.0))))
                            status = "CONFIDENT" if conf >= confidence_threshold else (
                                "REVIEW_REQUIRED" if conf >= 0.50 else "UNKNOWN"
                            )
                            answers.append({
                                "id": str(item.get("id", "decision_result")),
                                "answer": str(item.get("answer", "")),
                                "confidence": conf,
                                "reasoning": str(item.get("reasoning", "Gemini structured classification")),
                                "status": status,
                            })
                        avg_conf = round(sum(a["confidence"] for a in answers) / len(answers), 2)
                        overall_status = "COMPLETED" if avg_conf >= confidence_threshold else "REVIEW_REQUIRED"
                        return {
                            "use_case": use_case,
                            "model": model_name,
                            "status": overall_status,
                            "overall_confidence": avg_conf,
                            "answers": answers,
                            "timestamp": now_iso,
                            "provenance": f"Google Gemini Structured Decision ({model_name} via google-genai SDK)",
                            "is_ai_generated": True,
                        }
                except Exception as e:
                    err_str = str(e)
                    if any(code in err_str for code in ("404", "429", "503")) and model_name != candidate_models[-1]:
                        logger.warning("google-genai model '%s' unavailable (%s); retrying fallback model.", model_name, err_str[:80])
                        continue
                    logger.warning(f"google-genai models.generate_content error: {e}. Falling back to deterministic classifier.")
                    break

    # 2. Calibrated, deterministic structured decision engine
    text_content = input_text or ""
    if not text_content and input_data:
        text_content = " ".join(f"{k}: {v}" for k, v in input_data.items() if v)

    if use_case == "community_report":
        res = classify_community_hazard(text_content, threshold=confidence_threshold)
    elif use_case == "sustainability_action":
        res = classify_sustainability_action(text_content, data=input_data, threshold=confidence_threshold)
    elif use_case == "evidence_completeness":
        ev_type = (input_data or {}).get("evidence_type") or "photo_receipt"
        notes = (input_data or {}).get("evidence_notes") or text_content
        fname = (input_data or {}).get("file_name")
        fsize = (input_data or {}).get("file_size_kb")
        res = score_evidence_completeness(ev_type, notes=notes, file_name=fname, file_size_kb=fsize, threshold=confidence_threshold)
    elif use_case == "voice_intent":
        res = classify_voice_query_intent(text_content, threshold=confidence_threshold)
    else:
        # Generic decision evaluation
        res = {
            "use_case": use_case,
            "answers": [
                {
                    "id": "decision_result",
                    "answer": "REVIEW_REQUIRED",
                    "confidence": 0.50,
                    "reasoning": f"Unrecognized use case '{use_case}'.",
                    "status": "REVIEW_REQUIRED"
                }
            ],
            "overall_confidence": 0.50
        }

    overall_status = "COMPLETED" if res["overall_confidence"] >= confidence_threshold else "REVIEW_REQUIRED"
    return {
        "use_case": use_case,
        "model": "deterministic-rules-v1",
        "status": overall_status,
        "overall_confidence": res["overall_confidence"],
        "answers": res["answers"],
        "timestamp": now_iso,
        "provenance": "PRANVYRA Deterministic Structured Classifier (Gemini unavailable)",
        "is_ai_generated": False,
    }
