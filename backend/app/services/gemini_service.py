"""
Google Gemini AI Copilot Integration Service.
Orchestrates backend tool execution, enforces structured response schemas,
and provides robust dynamic fallback when external LLM endpoints or quotas are constrained.
"""
import json
import logging
import requests
from typing import Dict, Any, List, Optional
from app.config import settings
from app.services.open_meteo import (
    LocationResolutionError,
    geocode_indian_city,
    fetch_live_air_quality_data,
    fetch_live_air_quality_forecast,
)
from app.services.impact_calculator import calculate_sustainability_impact
from app.services.weather_service import fetch_live_weather_intelligence

logger = logging.getLogger(__name__)


def execute_tool_internally(tool_name: str, arguments: Dict[str, Any], context: Dict[str, Any]) -> Dict[str, Any]:
    """Deterministic domain tool execution engine."""
    location_str = arguments.get("location") or context.get("location", "Bhubaneswar")

    try:
        if tool_name == "get_air_quality":
            coords = geocode_indian_city(location_str)
            data = fetch_live_air_quality_data(coords["lat"], coords["lon"], coords["name"])
            return {
                "status": data["status"],
                "location": coords["name"],
                "aqi": data["naqi"]["aqi"],
                "category": data["naqi"]["category"],
                "dominant_pollutant": data["naqi"]["dominant_pollutant"],
                "pm25": data["pollutants"]["pm25"],
                "pm10": data["pollutants"]["pm10"],
                "temperature_c": data["weather"].get("temperature_c"),
                "humidity": data["weather"].get("relative_humidity"),
                "wind_kmh": data["weather"].get("wind_speed_kmh"),
                "provenance": data["provenance"],
                "observation_type": data["observation_type"],
                "warnings": data.get("warnings", []),
            }
        elif tool_name in ["get_weather", "get_current_weather", "get_weather_for_location"]:
            coords = geocode_indian_city(location_str)
            w_data = fetch_live_weather_intelligence(coords["lat"], coords["lon"], coords["name"])
            cur = w_data.get("current")
            if not cur:
                return {
                    "status": "unavailable",
                    "location": coords["name"],
                    "error": w_data.get("error_detail", "Weather provider unreachable"),
                    "air_quality_interaction": w_data["weather_air_quality_interaction_en"],
                    "provenance": w_data["provenance"],
                }
            return {
                "status": w_data["status"],
                "location": coords["name"],
                "temperature_c": cur["temperature_c"],
                "apparent_temperature_c": cur["apparent_temperature_c"],
                "humidity": cur["relative_humidity"],
                "wind_kmh": cur["wind_speed_kmh"],
                "wind_direction_deg": cur["wind_direction_deg"],
                "weather_condition": cur["weather_condition"],
                "weather_condition_hi": cur["weather_condition_hi"],
                "weather_code": cur["weather_code"],
                "precipitation_mm": cur["precipitation_mm"],
                "precipitation_probability": cur["precipitation_probability"],
                "temp_min_c": cur["temp_min_c"],
                "temp_max_c": cur["temp_max_c"],
                "sunrise": cur["sunrise"],
                "sunset": cur["sunset"],
                "air_quality_interaction": w_data["weather_air_quality_interaction_en"],
                "provenance": w_data["provenance"],
            }
        elif tool_name == "get_hourly_weather":
            coords = geocode_indian_city(location_str)
            w_data = fetch_live_weather_intelligence(coords["lat"], coords["lon"], coords["name"])
            return {
                "status": w_data["status"],
                "location": coords["name"],
                "hourly": (w_data.get("hourly_forecast") or [])[:12],
                "provenance": w_data["provenance"],
            }
        elif tool_name == "get_weather_forecast":
            coords = geocode_indian_city(location_str)
            w_data = fetch_live_weather_intelligence(coords["lat"], coords["lon"], coords["name"])
            return {
                "status": w_data["status"],
                "location": coords["name"],
                "daily_outlook": w_data.get("daily_forecast") or [],
                "provenance": w_data["provenance"],
            }
        elif tool_name == "get_forecast":
            coords = geocode_indian_city(location_str)
            forecast = fetch_live_air_quality_forecast(coords["lat"], coords["lon"], coords["name"])
            return {
                "status": forecast["status"],
                "location": coords["name"],
                "daily_summary": (forecast.get("daily_projections") or [])[:3],
                "forecast_provenance": forecast["forecast_provenance"],
                "warnings": forecast.get("warnings", []),
            }
        elif tool_name == "calculate_green_impact":
            act = arguments.get("action", "public_transit")
            dist = float(arguments.get("distance_km", 12.0))
            return calculate_sustainability_impact(act, frequency_per_week=5, trip_distance_km=dist)
        elif tool_name == "assess_indoor_air":
            room = arguments.get("room", "living_room")
            tier = arguments.get("budget_tier", "under_500")
            return {
                "room": room,
                "tier": tier,
                "free_mitigations": [
                    "Wet mop floors instead of dry sweeping to keep settled PM2.5 from re-suspending",
                    "Cross-ventilate during afternoon (1 PM - 4 PM) when atmospheric inversion lifts"
                ],
                "under_500_mitigations": [
                    "Install brush or silicone door bottom sweeps to block street dust infiltration",
                    "Use kitchen exhaust consistently during mustard-oil tadka cooking"
                ],
                "crucial_note": "Houseplants do not mechanically capture PM2.5 particulate matter."
            }
        elif tool_name == "generate_community_advisory":
            loc = arguments.get("locality", "Local Neighborhood")
            con = arguments.get("concern", "Smog")
            return {
                "advisory": f"*COMMUNITY CLEAN AIR ALERT: {loc.upper()}*\nDear Residents, AQI has reached elevated levels today due to {con}. Please avoid open leaf burning and wear N95 masks during early morning walks."
            }
        elif tool_name == "generate_daily_routine":
            aqi_val = context.get("aqi")
            return {
                "city": location_str,
                "aqi": aqi_val,
                "optimal_window": "1:00 PM – 3:45 PM",
                "early_morning_smog_warning": "Nocturnal surface inversion between 6:00 AM and 8:30 AM",
                "evening_rush_hour_warning": "NO2 and PM2.5 tailpipe surge between 5:30 PM and 8:00 PM",
                "indoor_recovery_hours": "After 8:30 PM with doors and windows closed"
            }
        elif tool_name == "get_family_profile":
            prof = context.get("profile") or {}
            has_vulnerable = bool(
                prof.get("infants") or prof.get("senior_citizens") or
                prof.get("respiratory_sensitivities") or prof.get("pregnant_members")
            )
            return {
                "profile_active": bool(prof),
                "has_vulnerable_members": has_vulnerable,
                "infants": prof.get("infants", False),
                "school_children": prof.get("school_children", False),
                "senior_citizens": prof.get("senior_citizens", False),
                "respiratory_sensitivities": prof.get("respiratory_sensitivities", False),
                "two_wheeler_commute": prof.get("two_wheeler_commute", False)
            }
        elif tool_name == "compare_routes":
            orig = arguments.get("origin", location_str)
            dest = arguments.get("destination", "Destination")
            mode = arguments.get("mode", "WALKING")
            return {
                "origin": orig,
                "destination": dest,
                "mode": mode,
                "has_sufficient_coverage": False,
                "recommendation": "Insufficient environmental coverage: live corridor routing and per-waypoint station telemetry are not connected.",
            }
        elif tool_name == "calculate_activity_exposure":
            activity = arguments.get("activity", "WALKING")
            duration = int(arguments.get("duration_minutes", 30))
            pm25 = float(arguments.get("pm25", 70.0))
            mult = 2.2 if activity == "WALKING" else (4.8 if activity == "RUNNING" else 3.5)
            raw = round(pm25 * (duration / 60.0), 2)
            adj = round(raw * mult, 2)
            return {
                "activity": activity,
                "duration_minutes": duration,
                "concentration_time_indicator_ug_h_m3": raw,
                "activity_adjusted_indicator": adj,
                "optimal_alternative_window": "12:30 PM - 3:30 PM (Midday solar convective dispersion reduces ambient PM2.5 by ~40%)"
            }
    except (LocationResolutionError, ValueError) as exc:
        return {
            "status": "unavailable",
            "location": location_str,
            "error": str(exc),
            "provenance": "UNAVAILABLE (Location could not be resolved)",
        }
    return {"status": "ok"}


def build_expert_dynamic_response(
    prompt: str,
    language: str,
    context: Dict[str, Any],
    tool_results: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Generates rich, contextual, scientifically accurate structured response
    aligned with CPCB standards when external LLM is offline or in development.
    """
    p_lower = prompt.lower()
    aqi_data = tool_results.get("get_air_quality", {})
    aqi_val = aqi_data.get("aqi") if aqi_data.get("aqi") is not None else context.get("aqi")
    cat = aqi_data.get("category") or ("Data Unavailable" if aqi_val is None else "Moderate")
    loc = aqi_data.get("location") or context.get("location") or "Selected Location"
    is_hindi = language in ["hi", "hindi"]
    aqi_label = str(aqi_val) if aqi_val is not None else "Unavailable"

    if any(k in p_lower for k in ["child", "kid", "play", "outdoor", "park", "bachha", "khel"]):
        if aqi_val is None:
            if is_hindi:
                summary = f"{loc} के लिए लाइव AQI डेटा अभी उपलब्ध नहीं है। बच्चों की बाहरी गतिविधियों में सामान्य सावधानी बरतें।"
                recs = [
                    "लाइव प्रदूषण रीडिंग उपलब्ध न होने पर भारी ट्रैफिक वाली सड़कों के पास खेलने से बचें।",
                    "दोपहर के समय हल्की गतिविधि अपेक्षाकृत बेहतर होती है; धुंध दिखने पर इंडोर खेल चुनें।",
                    "यदि बाहर धुआं या धूल दिखे तो N95 मास्क का उपयोग करें।"
                ]
                explanation = "वर्तमान में लाइव वायु गुणवत्ता प्रदाता उपलब्ध नहीं है, इसलिए सटीक AQI संख्या के बिना सावधानी-आधारित सलाह दी जा रही है।"
            else:
                summary = f"Live AQI data is currently unavailable for {loc}. Use precautionary judgment for children's outdoor play."
                recs = [
                    "Avoid strenuous outdoor play near busy traffic roads when live telemetry is unavailable.",
                    "Prefer indoor games if visible haze, smoke, or dust is present.",
                    "Schedule brief outdoor time during midday hours and monitor local conditions."
                ]
                explanation = "Live atmospheric data could not be retrieved right now, so precautionary guidance is provided without fabricating an AQI reading."
        elif aqi_val > 200:
            if is_hindi:
                summary = f"आज {loc} में एक्यूआई {aqi_val} ({cat}) है। बच्चों को बाहर खुले मैदान में खेलने से बचाएं।"
                recs = [
                    "शाम और सुबह की बाहरी शारीरिक गतिविधियों को घर के अंदर इनडोर खेलों में बदलें।",
                    "यदि बाहर जाना अनिवार्य हो तो अच्छी फिटिंग वाला N95 या FFP2 मास्क अवश्य पहनाएं।",
                    "घर में दोपहर 1 से 4 बजे के बीच ही सीमित वेंटिलेशन रखें जब प्रदूषण अपेक्षाकृत कम रहता है।"
                ]
                explanation = "बच्चों की श्वसन दर वयस्कों की तुलना में दोगुनी होती है, जिससे वे PM2.5 के हानिकारक कणों से अधिक संवेदनशील होते हैं।"
            else:
                summary = f"With AQI at {aqi_val} ({cat}) in {loc}, vigorous outdoor play is NOT recommended for children today."
                recs = [
                    "Shift strenuous sports and playground activities to indoor games.",
                    "If transit to school or tuition is required, ensure an authentic N95 or FFP2 pediatric mask is worn.",
                    "Time any outdoor presence between 1:00 PM and 4:00 PM when vertical solar mixing disperses surface pollutants."
                ]
                explanation = "Children inhale more air per kilogram of body weight than adults and their underdeveloped lungs are uniquely vulnerable to particulate infiltration."
        else:
            if is_hindi:
                summary = f"{loc} में एक्यूआई {aqi_val} ({cat}) है। बच्चे दोपहर के समय हल्की बाहरी गतिविधियां कर सकते हैं।"
                recs = [
                    "दोपहर 12:00 से 4:00 बजे के बीच बाहरी खेल सुरक्षित हैं।",
                    "सुबह 6:00 से 8:30 बजे के बीच जब इनवर्जन के कारण धुंध अधिक हो, तब दौड़ने या खेलने से बचें।",
                    "खेल के बाद चेहरा और आंखें ताजे पानी से धोएं।"
                ]
                explanation = "वर्तमान प्रदूषण स्तर मध्यम है। सुबह के पीक ट्रैफिक घंटों को छोड़कर सामान्य गतिविधियों की अनुमति है।"
            else:
                summary = f"AQI is currently {aqi_val} ({cat}) in {loc}. Light to moderate outdoor activity for children is permissible during midday."
                recs = [
                    "Schedule outdoor play between 1:00 PM and 4:30 PM when surface particulate dispersion is highest.",
                    "Avoid intense cardiovascular sprinting during early morning hours (6:00 AM - 8:30 AM).",
                    "Ensure adequate hydration and wash face/eyes with clean water after returning indoors."
                ]
                explanation = "At moderate particulate levels, brief non-strenuous play during peak dispersion hours carries low acute risk for healthy children."

    elif any(k in p_lower for k in ["indoor", "room", "1000", "₹1,000", "budget", "filter", "ghar"]):
        if is_hindi:
            summary = "₹1,000 के बजट में भारतीय घरों के लिए सबसे प्रभावी और वैज्ञानिक इनडोर वायु सुधार।"
            recs = [
                "₹0 (फ्री): झाड़ू लगाने की जगह गीला पोछा (Wet Mopping) लगाएं ताकि धूल और PM2.5 हवा में दोबारा न उड़े।",
                "₹0 (फ्री): खाना बनाते समय (खासकर सरसों के तेल के तड़के में) किचन एग्जॉस्ट फैन तुरंत चलाएं और रसोई का दरवाजा बंद रखें।",
                "₹250–₹400: मुख्य दरवाजे और खिड़कियों के नीचे सिलिकॉन डोर बॉटम सील (Door Bottom Sweep) लगाएं ताकि सड़क का धुआं अंदर न आए।",
                "₹0 (फ्री): अगरबत्ती, धूप और कॉइल की जगह सिट्रोनेला तेल या इलेक्ट्रॉनिक बैट का उपयोग करें।"
            ]
            explanation = "घर के अंदर 60% से अधिक PM2.5 फर्श पर जमा धूल के पुनः उड़ने और भोजन पकाने के धुएं से उत्पन्न होता है। इन्हें भौतिक रूप से रोककर हवा को स्वच्छ रखा जा सकता है।"
        else:
            summary = "Most effective and scientific indoor air quality interventions under ₹1,000 for Indian households."
            recs = [
                "₹0 (Free): Replace dry broom sweeping with wet microfiber mopping to avoid re-suspending settled particulate matter.",
                "₹0 (Free): Operate the kitchen exhaust during cooking (especially for oil tadkas) and seal the kitchen partition door.",
                "₹250–₹450: Install silicone door-bottom draft sweeps and window weather-stripping to block outdoor street dust infiltration.",
                "₹0 (Free): Discontinue burning mosquito coils and temple incense indoors; switch to electric mosquito bats or netted screens."
            ]
            explanation = "Over 60% of indoor particulate exposure in urban homes arises from indoor cooking emissions and re-suspended dust rather than outdoor air."

    elif any(k in p_lower for k in ["commute", "travel", "car", "metro", "bus", "bike", "two-wheeler"]):
        if is_hindi:
            summary = "सार्वजनिक परिवहन (मेट्रो/बस) अपनाना व्यक्तिगत कार या दोपहिया वाहन की तुलना में अधिक स्वच्छ और टिकाऊ है।"
            recs = [
                "मेट्रो या इलेक्ट्रिक बस चुनने से आपका प्रति किलोमीटर कार्बन उत्सर्जन 85% तक कम हो जाता है।",
                "दोपहिया वाहन चालकों को सड़क पर सीधे टेलपाइप धुएं का सामना करना पड़ता है; N95 मास्क पहनना अनिवार्य रखें।",
                "सप्ताह में 3 दिन कारपूलिंग या बस से यात्रा करने पर प्रति माह ₹2,500+ ईंधन खर्च बचता है।"
            ]
            explanation = "व्यक्तिगत कार औसतन 140 ग्राम CO2 प्रति किमी छोड़ती है जबकि मेट्रो में प्रति यात्री उत्सर्जन केवल 16 ग्राम होता है।"
        else:
            summary = "Public transit (metro or electric bus) is significantly cleaner and reduces health exposure compared to single-occupant vehicles."
            recs = [
                "Switching to metro/bus reduces your personal transport carbon footprint by up to 85% per kilometer.",
                "Two-wheeler riders experience direct exposure to micro-exhaust plumes; wearing an N95 respirator is essential on arterial roads.",
                "Carpooling or mass transit for 12 km commutes saves ~₹2,400 monthly in fuel expenditures."
            ]
            explanation = "A personal petrol car produces ~142g CO2/km versus ~16g CO2/passenger-km for mass rail transit, alongside substantial reductions in local NO2."

    elif any(k in p_lower for k in ["weather", "temperature", "temp", "rain", "hot", "forecast", "mausam", "tapman", "barish", "garmi"]):
        weather_tool_data = tool_results.get("get_current_weather") or tool_results.get("get_weather") or {}
        if weather_tool_data.get("status") == "unavailable" or weather_tool_data.get("temperature_c") is None:
            if is_hindi:
                summary = f"{loc} के लिए लाइव मौसम डेटा अभी उपलब्ध नहीं है।"
                recs = [
                    "लाइव तापमान और हवा की गति प्राप्त न होने के कारण सटीक मौसम सलाह नहीं दी जा सकती।",
                    "बाद में पुनः प्रयास करें और बाहरी गतिविधियों से पहले स्थानीय स्थिति देखें।"
                ]
                explanation = weather_tool_data.get("air_quality_interaction") or "मौसम डेटा प्रदाता वर्तमान में अनुपलब्ध है।"
            else:
                summary = f"Live weather telemetry is currently unavailable for {loc}."
                recs = [
                    "Weather conditions could not be fetched from Open-Meteo right now; please retry shortly.",
                    "Avoid relying on assumed temperature or wind values when planning outdoor exercise."
                ]
                explanation = weather_tool_data.get("air_quality_interaction") or "Open-Meteo weather service is currently unreachable."
        else:
            w_temp = weather_tool_data["temperature_c"]
            w_app_temp = weather_tool_data.get("apparent_temperature_c", w_temp)
            w_hum = weather_tool_data.get("humidity", 0.0)
            w_wind = weather_tool_data.get("wind_kmh", 0.0)
            w_cond_en = weather_tool_data.get("weather_condition", "Unknown")
            w_cond_hi = weather_tool_data.get("weather_condition_hi", "अज्ञात")
            w_rain = weather_tool_data.get("precipitation_probability", 0)

            if any(k in p_lower for k in ["rain", "barish"]):
                if is_hindi:
                    summary = f"आज {loc} में बारिश की संभावना {w_rain}% है और मौसम '{w_cond_hi}' रहने का अनुमान है।"
                    recs = [
                        f"वर्तमान तापमान {w_temp}°C है (महसूस {w_app_temp}°C) और हवा में नमी {w_hum:.0f}% है।",
                        "यदि हल्की वर्षा होती है, तो यह मोटे धूल कणों (PM10) को दबा सकती है, लेकिन बारीक PM2.5 को साफ करने के लिए निरंतर वर्षा की आवश्यकता होती है।",
                        "दोपहिया वाहन चालकों को गीली सड़कों पर सावधानी बरतनी चाहिए और N95 मास्क पहनना चाहिए।"
                    ]
                    explanation = f"स्थानीय वर्षा संभावना {w_rain}% है। वायुमंडलीय नमी {w_hum:.0f}% पर धूल के कण फूल जाते हैं जिससे धुंध बनी रह सकती है।"
                else:
                    summary = f"In {loc}, the probability of precipitation today is {w_rain}%, with {w_cond_en.lower()} skies."
                    recs = [
                        f"Current temperature is {w_temp}°C (feels like {w_app_temp}°C) with relative humidity at {w_hum:.0f}%.",
                        "Rain can induce wet scavenging of larger PM10 particles, but fine PM2.5 requires steady precipitation for significant dilution.",
                        "Commuters should carry rain protection and exercise caution on slick arterial roads."
                    ]
                    explanation = f"Relative humidity is currently {w_hum:.0f}%. High moisture content enhances optical haze, while surface wind at {w_wind:.1f} km/h provides moderate dispersion."
            elif any(k in p_lower for k in ["hot", "feel", "garmi"]):
                if is_hindi:
                    summary = f"आज {loc} में तापमान {w_temp}°C है, लेकिन नमी के कारण यह {w_app_temp}°C जैसा महसूस हो रहा है।"
                    recs = [
                        "दोपहर के समय जब गर्मी और धूप तेज हो, तब भारी शारीरिक परिश्रम से बचें और पर्याप्त पानी पिएं।",
                        "उच्च तापमान से जमीन पर ओजोन (Ozone) प्रदूषण बढ़ सकता है; संवेदनशील लोग दोपहर में घर के अंदर रहें।",
                        f"हवा की गति {w_wind:.1f} किमी/घंटा है जो प्रदूषण के मध्यम फैलाव में सहायक है।"
                    ]
                    explanation = f"तापमान {w_temp}°C और आर्द्रता {w_hum:.0f}% मिलकर 'हीट इंडेक्स' (Heat Index) को {w_app_temp}°C तक पहुंचाते हैं।"
                else:
                    summary = f"In {loc}, current temperature is {w_temp}°C, but due to humidity it feels like {w_app_temp}°C."
                    recs = [
                        "Stay well-hydrated and avoid strenuous cardiovascular exertion during peak midday heat.",
                        "Intense sunlight accelerates photochemical ground-level ozone formation alongside particulate matter.",
                        f"Surface wind velocity of {w_wind:.1f} km/h aids moderate horizontal dilution."
                    ]
                    explanation = f"Ambient temperature of {w_temp}°C combined with {w_hum:.0f}% humidity elevates the apparent heat index to {w_app_temp}°C."
            else:
                if is_hindi:
                    summary = f"आज {loc} में अभी तापमान {w_temp}°C है (महसूस {w_app_temp}°C)। मौसम '{w_cond_hi}' है और हवा में नमी {w_hum:.0f}% है। वर्तमान AQI {aqi_label} ({cat}) है।"
                    recs = [
                        f"हवा की गति {w_wind:.1f} किमी/घंटा है और बारिश की संभावना {w_rain}% है।",
                        f"वायु गुणवत्ता '{cat}' श्रेणी में है। संवेदनशील लोग सुबह की भारी धुंध में बाहर तेज दौड़ने से बचें।",
                        "दोपहर 12:30 से 4:00 बजे के बीच जब सौर वेंटिलेशन सक्रिय हो, तभी बाहरी कामकाज करें।"
                    ]
                    explanation = weather_tool_data.get("air_quality_interaction") or f"मौसम और वायु प्रदूषण परस्पर जुड़े हैं: {w_wind:.1f} किमी/घंटा हवा मध्यम फैलाव प्रदान करती है।"
                else:
                    summary = f"The current temperature in {loc} is {w_temp}°C. It feels like {w_app_temp}°C, with {w_hum:.0f}% humidity. Weather condition is {w_cond_en}. Current AQI is {aqi_label} ({cat})."
                    recs = [
                        f"Surface wind speed is {w_wind:.1f} km/h with a {w_rain}% probability of rain.",
                        f"Air quality is in the '{cat}' tier. High-risk members should avoid early morning cardio.",
                        "Midday solar convection provides the cleanest breathing window between 12:30 PM and 4:00 PM."
                    ]
                    explanation = weather_tool_data.get("air_quality_interaction") or f"Surface wind at {w_wind:.1f} km/h and temperature of {w_temp}°C influence local boundary layer mixing height."

    elif any(k in p_lower for k in ["morning walk", "tahal", "walk", "exercise", "kasrat", "jog"]):
        weather_tool_data = tool_results.get("get_current_weather") or tool_results.get("get_weather") or {}
        w_temp = weather_tool_data.get("temperature_c")
        w_rain = weather_tool_data.get("precipitation_probability")
        temp_phrase_en = f" and temperature at {w_temp}°C" if w_temp is not None else ""
        temp_phrase_hi = f" और तापमान {w_temp}°C" if w_temp is not None else ""
        if aqi_val is not None and aqi_val > 200:
            if is_hindi:
                summary = f"आज {loc} में AQI {aqi_val} ({cat}){temp_phrase_hi} है। सुबह की बाहरी सैर या कसरत सुरक्षित नहीं है।"
                recs = [
                    "सुबह के समय तापमान व्युत्क्रमण (Inversion) के कारण प्रदूषक धुआं जमीन पर जमा रहता है। कसरत घर के अंदर ही करें।",
                    "यदि टहलना आवश्यक हो तो दोपहर 12:30 से 3:30 के बीच ही हल्की सैर करें जब धूप से प्रदूषण ऊपर उठता है।",
                    "बाहर जाते समय प्रमाणित N95 मास्क अवश्य लगाएं।"
                ]
                explanation = "सवेरे के समय फेफड़ों में गहरी सांस लेने से प्रति मिनट लाखों PM2.5 कण श्वसन नलियों में प्रवेश करते हैं।"
            else:
                summary = f"With AQI at {aqi_val} ({cat}){temp_phrase_en} in {loc}, morning outdoor walking or cardio is NOT recommended."
                recs = [
                    "Early morning ground radiation inversion traps vehicular exhaust and biomass smoke at surface breathing height.",
                    "Shift your walking or fitness routine to indoor exercises in a sealed room.",
                    "If transit is unavoidable, wear an authenticated N95 respirator and limit outdoor duration."
                ]
                explanation = "During cardiovascular exercise, minute ventilation increases 5-fold, delivering toxic particulates deep into the bronchioles."
        else:
            if is_hindi:
                summary = f"आज {loc} में AQI {aqi_label} ({cat}){temp_phrase_hi} है। हल्की सुबह की सैर में सामान्य सावधानी रखें।"
                recs = [
                    "भारी ट्रैफिक वाली मुख्य सड़कों से दूर पार्क या शांत गलियों में टहलें।",
                    "दमा या श्वसन रोगी और बुजुर्ग सुबह 8:30 बजे के बाद ही बाहर निकलें जब धूप से धुंध कम हो जाए।",
                    f"बारिश की संभावना {w_rain}% है। छाता साथ रखें।" if w_rain is not None else "बाहर निकलने से पहले स्थानीय मौसम व दृश्यता जांच लें।"
                ]
                explanation = "सुबह की ठंडी हवा में मुख्य सड़कों के पास प्रदूषण अधिक हो सकता है, इसलिए व्यस्त चौराहों से दूरी रखें।"
            else:
                summary = f"In {loc}, AQI is currently {aqi_label} ({cat}){temp_phrase_en}. Light outdoor walking is permissible with standard precautions."
                recs = [
                    "Healthy adults can undertake gentle walks; choose interior park tracks away from arterial traffic corridors.",
                    "Seniors and asthmatics should delay outdoor presence until after 8:30 AM when solar heating initiates mixing.",
                    f"Precipitation probability is {w_rain}%; stay prepared for rain." if w_rain is not None else "Check local visibility and smoke conditions before heading out."
                ]
                explanation = "Choosing low-traffic parks and midday hours reduces peak particulate exposure during outdoor walks."

    else:
        if is_hindi:
            summary = f"आज {loc} का वायु गुणवत्ता सूचकांक (AQI) {aqi_label} ({cat}) है।"
            recs = [
                "सवेरे और देर शाम जब प्रदूषण हवा के निचले स्तर पर जमा रहता है, तब बाहरी व्यायाम से बचें।",
                "संवेदनशील व्यक्तियों (बुजुर्गों, बच्चों और अस्थमा रोगियों) को बाहर N95 मास्क का उपयोग करना चाहिए।",
                "कमरे में धूल साफ करने के लिए झाड़ू के बजाय गीले कपड़े का उपयोग करें।"
            ]
            explanation = (
                f"वर्तमान में मुख्य प्रदूषक {aqi_data.get('dominant_pollutant', 'Unavailable')} है।"
                if aqi_val is not None
                else "वर्तमान में लाइव वायु गुणवत्ता डेटा अनुपलब्ध है; ऊपर दिए गए नियम सामान्य सावधानी के लिए हैं।"
            )
        else:
            summary = f"The Air Quality Index (AQI) in {loc} is currently {aqi_label} ({cat})."
            recs = [
                "Avoid strenuous outdoor cardio during early morning and late evening thermal inversion windows.",
                "High-risk individuals (seniors, asthmatics, children) should wear a well-fitted N95 mask outdoors.",
                "Ventilate indoor spaces only between 1:00 PM and 4:00 PM when vertical atmospheric mixing is strongest."
            ]
            explanation = (
                f"The dominant pollutant is {aqi_data.get('dominant_pollutant', 'PM2.5')}. Surface inversion and wind speed influence local dispersal."
                if aqi_val is not None
                else "Live environmental telemetry is currently unavailable; precautionary CPCB household guidance is shown."
            )

    return {
        "summary": summary,
        "language": language,
        "current_evidence": {
            "aqi": aqi_val,
            "category": cat,
            "dominant_pollutant": aqi_data.get("dominant_pollutant", "None"),
            "location": loc,
            "provenance": aqi_data.get("provenance", "Deterministic CPCB Rules Engine (No live telemetry)")
        },
        "recommendations": recs,
        "explanation": explanation,
        "confidence_and_limitations": "Deterministic CPCB guidance engine (Gemini LLM offline/fallback). Micro-local roadside conditions may vary.",
        "sources": [
            "Central Pollution Control Board (CPCB) NAQI Guidelines",
            "Open-Meteo Atmospheric Chemistry Service" if aqi_val is not None else "PRANVYRA Deterministic Guidance Rules",
        ],
        "tool_calls_executed": list(tool_results.keys()) or ["get_air_quality", "get_weather"],
        "provider": "deterministic_cpcb_fallback",
        "is_ai_generated": False,
    }


def ask_gemini_copilot(
    prompt: str,
    language: str,
    context: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Dispatches query to Google Gemini model if API key is provided,
    otherwise invokes deterministic expert engine with executed tools.
    """
    tool_results = {}
    p_lower = prompt.lower()
    loc = context.get("location", "Bhubaneswar")

    aq_res = execute_tool_internally("get_air_quality", {"location": loc}, context)
    tool_results["get_air_quality"] = aq_res
    tool_results["get_weather"] = execute_tool_internally("get_weather", {"location": loc}, context)

    if any(w in p_lower for w in ["routine", "tomorrow", "forecast", "schedule"]):
        tool_results["get_forecast"] = execute_tool_internally("get_forecast", {"location": loc}, context)

    if any(w in p_lower for w in ["indoor", "room", "filter", "purifier", "house"]):
        tool_results["assess_indoor_air"] = execute_tool_internally("assess_indoor_air", {"room": "living_room"}, context)

    if any(w in p_lower for w in ["commute", "car", "travel", "green", "carbon"]):
        tool_results["calculate_green_impact"] = execute_tool_internally("calculate_green_impact", {"action": "public_transit"}, context)

    if any(w in p_lower for w in ["route", "path", "direction", "walkway", "navigate", "road", "rasta"]):
        tool_results["compare_routes"] = execute_tool_internally("compare_routes", {"origin": loc}, context)

    if any(w in p_lower for w in ["exposure", "running", "jogging", "cycling", "intensity", "exercise"]):
        tool_results["calculate_activity_exposure"] = execute_tool_internally("calculate_activity_exposure", {"activity": "WALKING"}, context)

    api_key = settings.GEMINI_API_KEY
    if api_key and len(api_key.strip()) > 10:
        configured_model = (settings.GEMINI_MODEL or "gemini-3-flash-preview").strip()
        candidate_models = list(
            dict.fromkeys([
                configured_model,
                "gemini-3-flash-preview",
                "gemini-flash-latest",
                "gemini-3.1-flash-lite",
            ])
        )

        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": api_key.strip(),
        }

        system_instruction = (
            "You are PRANVYRA AI, an expert India-first Clean-Air Copilot. "
            "Always respond in valid structured JSON adhering strictly to this schema: "
            "{\"summary\": \"string\", \"language\": \"string\", \"recommendations\": [\"string\"], "
            "\"explanation\": \"string\", \"confidence_and_limitations\": \"string\", \"sources\": [\"string\"]}. "
            "Never invent environmental readings. Use the tool results provided. If a tool reports unavailable data, state that clearly. "
            "Provide environmental advice, never clinical medical diagnosis."
        )

        user_content = (
            f"User Prompt: {prompt}\n"
            f"Requested Language: {language}\n"
            f"Location: {loc}\n"
            f"Tool Ground Truth Data: {json.dumps(tool_results)}"
        )

        payload = {
            "contents": [{"parts": [{"text": user_content}]}],
            "systemInstruction": {"parts": [{"text": system_instruction}]},
            "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"},
        }

        for model_name in candidate_models:
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent"
                resp = requests.post(url, headers=headers, json=payload, timeout=12.0)
                if resp.status_code == 200:
                    resp_json = resp.json()
                    candidates = resp_json.get("candidates", [])
                    if candidates:
                        text_val = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "")
                        parsed = json.loads(text_val)
                        return {
                            "summary": str(parsed.get("summary", "")),
                            "language": language,
                            "current_evidence": {
                                "aqi": aq_res.get("aqi"),
                                "category": aq_res.get("category"),
                                "dominant_pollutant": aq_res.get("dominant_pollutant"),
                                "location": aq_res.get("location", loc),
                                "provenance": f"Google Gemini ({model_name}) over {aq_res.get('provenance', 'Tool Data')}",
                            },
                            "recommendations": [str(r) for r in (parsed.get("recommendations") or [])],
                            "explanation": str(parsed.get("explanation", "")),
                            "confidence_and_limitations": str(parsed.get("confidence_and_limitations", "Explained by Gemini from structured tool outputs.")),
                            "sources": [str(s) for s in (parsed.get("sources") or ["CPCB NAQI", "Open-Meteo", "PRANVYRA Tools Engine"])],
                            "tool_calls_executed": list(tool_results.keys()),
                            "provider": "gemini_flash_copilot",
                            "is_ai_generated": True,
                        }
                elif resp.status_code in (404, 429, 503) and model_name != candidate_models[-1]:
                    logger.warning("Gemini model '%s' returned HTTP %s; retrying fallback model.", model_name, resp.status_code)
                    continue
                else:
                    logger.warning("Gemini API returned HTTP %s; falling back to deterministic engine.", resp.status_code)
                    break
            except Exception as exc:
                logger.warning("Gemini API call failed (%s); falling back to deterministic engine.", exc)
                if model_name != candidate_models[-1] and "timeout" in str(exc).lower():
                    continue
                break

    return build_expert_dynamic_response(prompt, language, context, tool_results)



def format_speech_friendly_text(text: str, language: str = "en") -> str:
    """
    Transforms environmental responses into phonetic, conversational spoken prose
    optimized for speech synthesis models (ElevenLabs & Web Speech API).
    """
    clean = text.replace("**", "").replace("*", "").replace("#", "")
    is_hi = language in ["hi", "hindi"]

    if is_hi:
        replacements = [
            ("AQI", "एक्यूआई"),
            ("CPCB", "केंद्रीय प्रदूषण नियंत्रण बोर्ड"),
            ("NAQI", "राष्ट्रीय वायु गुणवत्ता सूचकांक"),
            ("PM2.5", "पीएम 2.5"),
            ("PM10", "पीएम 10"),
            ("µg/m³", "माइक्रोग्राम प्रति घन मीटर"),
            ("ug/m3", "माइक्रोग्राम प्रति घन मीटर"),
            ("N95", "एन 95"),
            ("CO2e", "कार्बन डाइऑक्साइड समतुल्य"),
            ("₹", "रुपये "),
        ]
    else:
        replacements = [
            ("AQI", "A-Q-I"),
            ("CPCB", "Central Pollution Control Board"),
            ("NAQI", "National Air Quality Index"),
            ("PM2.5", "P-M 2.5"),
            ("PM10", "P-M 10"),
            ("µg/m³", "micrograms per cubic meter"),
            ("ug/m3", "micrograms per cubic meter"),
            ("N95", "N-95"),
            ("CO2e", "carbon dioxide equivalent"),
            ("₹", "Rupees "),
        ]

    for k, v in replacements:
        clean = clean.replace(k, v)

    lines = [l.strip().lstrip("-").lstrip("•").strip() for l in clean.split("\n") if l.strip()]
    return ". ".join(lines)


def process_voice_turn(
    prompt: str,
    language: str,
    context: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Processes a conversational voice turn using Google Gemini domain intelligence
    and prepares both visual structured responses and natural spoken audio text.
    """
    copilot_result = ask_gemini_copilot(prompt, language, context)
    
    summary = copilot_result.get("summary", "")
    recs = copilot_result.get("recommendations", [])
    
    if recs:
        if language in ["hi", "hindi"]:
            spoken_core = f"{summary} मुख्य सावधानियां: {recs[0]}"
            if len(recs) > 1:
                spoken_core += f" इसके अलावा, {recs[1]}"
        else:
            spoken_core = f"{summary} Key recommendations: {recs[0]}"
            if len(recs) > 1:
                spoken_core += f" Additionally, {recs[1]}"
    else:
        spoken_core = summary

    spoken_text = format_speech_friendly_text(spoken_core, language)

    return {
        "transcript": prompt,
        "spoken_text": spoken_text,
        "display_summary": summary,
        "recommendations": recs,
        "current_evidence": copilot_result.get("current_evidence"),
        "language": language,
        "provider": copilot_result.get("provider", "deterministic_cpcb_fallback"),
        "is_ai_generated": bool(copilot_result.get("is_ai_generated", False)),
        "tool_calls_executed": copilot_result.get("tool_calls_executed", [])
    }
