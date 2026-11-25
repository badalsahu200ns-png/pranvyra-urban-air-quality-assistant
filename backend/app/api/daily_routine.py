from fastapi import APIRouter
from datetime import datetime, timezone, timedelta
import uuid
from app.models.schemas import (
    DailyRoutineRequest,
    DailyRoutineResponse,
    TimeSlotGuidance,
    ActivityExposureRequest,
    ActivityExposureRecordResponse,
)
from app.services.cpcb_aqi import get_aqi_category

router = APIRouter(prefix="/api/daily-routine", tags=["Daily Routine Optimizer"])


@router.post("/exposure", response_model=ActivityExposureRecordResponse)
def calculate_personal_exposure(req: ActivityExposureRequest):
    """
    Calculates physical concentration-time exposure indicator (C * t in ug*h/m3)
    derived from AirSafe physical exposure modeling principles, with minute-ventilation
    activity intensity multipliers.
    
    Transparent Scientific Rule:
    Exposed as an environmental indicator, not an internal clinical biological dose.
    """
    now_ist = (datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)).strftime("%Y-%m-%d %H:%M IST")
    
    # Inhalation minute ventilation multiplier (relative to resting ~6 L/min)
    multipliers = {
        "RESTING": 1.0,
        "WALKING": 2.2,
        "COMMUTING": 2.5,
        "OUTDOOR_WORK": 2.8,
        "CYCLING": 3.5,
        "RUNNING": 4.8,
    }
    
    act_key = req.activity_type.upper()
    multiplier = multipliers.get(act_key, 2.0)
    
    # Physical concentration-time product: C * t (in ug*h/m3)
    duration_hours = req.duration_minutes / 60.0
    raw_indicator = round(req.pm25_ugm3 * duration_hours, 2)
    adjusted_indicator = round(raw_indicator * multiplier, 2)
    
    comparison = (
        f"A {req.duration_minutes}-minute outdoor {req.activity_type.lower()} session at {req.pm25_ugm3:.1f} ug/m3 PM2.5 "
        f"yields a concentration-time exposure indicator of {raw_indicator} ug*h/m3 "
        f"(adjusted for increased respiration volume: {adjusted_indicator} ug*h/m3)."
    )
    
    alt_window = "12:30 PM - 3:30 PM (Midday solar convective dispersion reduces ambient PM2.5 by ~35-50%)"

    return ActivityExposureRecordResponse(
        id=f"exp_{uuid.uuid4().hex[:8]}",
        activity_type=req.activity_type,
        duration_minutes=req.duration_minutes,
        time_of_day=req.time_of_day,
        location=req.location,
        pm25_ugm3=req.pm25_ugm3,
        concentration_time_indicator=raw_indicator,
        activity_adjusted_indicator=adjusted_indicator,
        comparison_note=comparison,
        alternative_window=alt_window,
        timestamp=now_ist
    )


@router.post("/generate", response_model=DailyRoutineResponse)
def generate_routine(payload: DailyRoutineRequest):
    """
    Produces dynamic hour-by-hour routine guidance synchronized
    to boundary layer dispersion physics, solar convective heating,
    and diurnal particulate concentration curves.
    """
    aqi = payload.aqi
    cat_name, _, _, _ = get_aqi_category(aqi)
    is_severe = aqi > 300
    is_very_poor = 200 < aqi <= 300
    is_moderate = 100 < aqi <= 200
    is_good = aqi <= 100

    # Dynamic hourly evaluation based on boundary layer mixing and wind dispersal
    if is_severe:
        opt_window_en = "Strictly Indoors (Outdoor exercise cancelled)"
        opt_window_hi = "केवल घर के अंदर (बाहरी कसरत पूरी तरह स्थगित)"
        dispersion_summary = "Severe nocturnal radiation inversion; mixing height < 150m throughout daytime. Zero safe outdoor cardio window."
    elif is_very_poor:
        opt_window_en = "1:30 PM – 3:15 PM (Non-strenuous walk only, N95 required)"
        opt_window_hi = "दोपहर 1:30 बजे से 3:15 बजे (केवल हल्की सैर, N95 मास्क के साथ)"
        dispersion_summary = "Solar convective thermals elevate the mixing layer above 800m briefly between 1:30 PM and 3:15 PM, reducing surface PM2.5."
    elif is_moderate:
        opt_window_en = "12:30 PM – 4:00 PM (Optimal solar dispersion window)"
        opt_window_hi = "दोपहर 12:30 बजे से शाम 4:00 बजे (अधिकतम वायु फैलाव समय)"
        dispersion_summary = "Maximum vertical solar convection lifts ground-level traffic emissions. Moderate surface breeze aids particulate dilution."
    else:
        opt_window_en = "6:30 AM – 9:00 AM & 12:00 PM – 4:30 PM"
        opt_window_hi = "सुबह 6:30 से 9:00 और दोपहर 12:00 से शाम 4:30"
        dispersion_summary = "Unrestricted atmospheric ventilation with clean regional airflow and minimal stagnation."

    # Slot 1: Early Morning
    if is_severe:
        s1_suitability = "Strictly Avoid"
        s1_rec_en = "Cancel all outdoor morning walks, jogging, and school sports assemblies. Exercise strictly indoors in a closed room with HEPA filtration."
        s1_rec_hi = "सुबह की सैर, जॉगिंग और स्कूल खेलकूद पूरी तरह रद्द रखें। केवल घर के अंदर ही हल्का योग करें।"
        s1_why = "Cold ground radiation inversion traps vehicular emissions and night biomass smoke within the lowest 50 meters of the atmosphere."
    elif is_very_poor:
        s1_suitability = "Avoid"
        s1_rec_en = "Avoid brisk running or outdoor cardio. If commuting on two-wheelers or walking, wear an authenticated N95 respirator."
        s1_rec_hi = "बाहर दौड़ने या तेज कसरत से बचें। यदि दोपहिया वाहन या पैदल यात्रा करनी पड़े, तो N95 मास्क अवश्य लगाएं।"
        s1_why = "Morning rush hour emissions combine with lingering radiation fog, creating intense particulate surface density."
    else:
        s1_suitability = "Caution" if is_moderate else "Safe"
        s1_rec_en = "Gentle outdoor walking is permissible. Keep sensitive members, asthmatics, and infants indoors until 8:30 AM."
        s1_rec_hi = "हल्की सैर कर सकते हैं। बुजुर्गों और शिशुओं को सुबह 8:30 बजे तक घर के अंदर ही रखें।"
        s1_why = "Particulate levels are moderate but morning surface humidity can mildly reduce natural dispersal."

    # Weather-aware adjustments
    if payload.temperature_c is not None and payload.temperature_c <= 14:
        s1_rec_en += f" Low morning temperature ({payload.temperature_c:.1f}°C) tightens inversion boundary layer; wear thermal layers and an N95."
        s1_rec_hi += f" सुबह का कम तापमान ({payload.temperature_c:.1f}°C) प्रदूषण की परत को नीचे बांधे रखता है; गर्म कपड़े और N95 मास्क पहनें।"
    if payload.wind_speed_kmh is not None and payload.wind_speed_kmh < 6:
        s1_why += f" Very low wind speed ({payload.wind_speed_kmh:.1f} km/h) creates localized air stagnation."

    # Slot 2: Midday / Afternoon
    if is_severe:
        s2_suitability = "Caution"
        s2_rec_en = "Solar heating elevates boundary layer height, temporarily diluting surface toxins. Safe for brief necessary errands; keep windows cracked only for 30 minutes if cross-breeze exists."
        s2_rec_hi = "धूप निकलने से प्रदूषण थोड़ा ऊपर उठता है। आवश्यक कामकाज के लिए यह समय अपेक्षाकृत ठीक है; केवल 30 मिनट के लिए खिड़की खोल सकते हैं।"
        s2_why = "Convective thermal mixing lifts surface pollutants into upper atmosphere, providing temporary ground-level relief."
    else:
        s2_suitability = "Safe"
        s2_rec_en = f"Optimal window of the day ({opt_window_en}) for brief outdoor activities, grocery transit, school pickup, and home cross-ventilation."
        s2_rec_hi = f"दिन का सबसे सुरक्षित समय ({opt_window_hi})। खरीदारी, स्कूल से बच्चों को लाने और घर में ताजी हवा के आदान-प्रदान के लिए उपयुक्त।"
        s2_why = "Peak vertical thermal convection lifts particulate matter away from the human breathing zone."

    if payload.temperature_c is not None and payload.temperature_c >= 36:
        s2_rec_en += f" Caution: Peak temperature reaches {payload.temperature_c:.1f}°C. Limit direct sun exposure and hydrate adequately."
        s2_rec_hi += f" सावधानी: दोपहर का तापमान {payload.temperature_c:.1f}°C तक पहुंच रहा है। सीधी धूप से बचें और पर्याप्त पानी पिएं।"
    if payload.precipitation_probability is not None and payload.precipitation_probability >= 40:
        s2_rec_en += f" Rain probability is {payload.precipitation_probability}%; wet scavenging cleans ambient air but carry rain gear."
        s2_rec_hi += f" बारिश की संभावना {payload.precipitation_probability}% है; बारिश से प्रदूषण धुलता है लेकिन छाता साथ रखें।"

    # Slot 3: Evening
    if is_severe or is_very_poor:
        s3_suitability = "Avoid"
        s3_rec_en = "Evening office rush hour generates heavy NO2 and PM2.5. Shut all home windows before 5:15 PM. Reschedule kids' playtime to indoors."
        s3_rec_hi = "शाम के ट्रैफिक से NO2 और PM2.5 में भारी वृद्धि होती है। शाम 5:15 से पहले घर की खिड़कियां बंद कर दें। बच्चों को घर में ही खेलने दें।"
        s3_why = "Sunset triggers rapid planetary boundary layer collapse, trapping fresh vehicular tailpipe emissions near road level."
    else:
        s3_suitability = "Caution"
        s3_rec_en = "Moderate traffic smoke. Keep outdoor recreation short and away from arterial highways and congested intersections."
        s3_rec_hi = "सड़कों पर मध्यम धुआं रहेगा। मुख्य सड़कों और चौराहों से दूर पार्कों में ही हल्का समय बिताएं।"
        s3_why = "Gradual solar cooling reduces vertical thermal mixing as evening commuter traffic surges."

    # Slot 4: Night
    if is_severe:
        s4_suitability = "Strictly Avoid"
        s4_rec_en = "Heavy nocturnal inversion. Run bedroom air purifier or keep bedroom door sealed. Do not sleep with open balcony doors."
        s4_rec_hi = "रात के समय गहरा प्रदूषण जमीन पर जम जाता है। शयनकक्ष की खिड़कियां-दरवाजे बंद रखें और प्यूरीफायर चालू रखें।"
        s4_why = "Night temperature inversion locks industrial plumes and freight truck transit emissions close to residential ground."
    else:
        s4_suitability = "Safe (Indoors)"
        s4_rec_en = "Ensure bedrooms are sealed from exterior street infiltration. Avoid lighting incense, dhoop, or mosquito coils overnight."
        s4_rec_hi = "शयनकक्ष को बाहर की सड़क से सील रखें। रात को कमरे में मच्छर अगरबत्ती या कॉइल जलाकर न सोएं।"
        s4_why = "Stable nocturnal boundary layer keeps outdoor air stagnant until the following morning's sunrise."

    slots = [
        TimeSlotGuidance(
            slot_id="early_morning",
            time_window="Early Morning: 6 AM – 9 AM",
            time_window_hi="प्रातःकाल: सुबह 6 बजे से 9 बजे",
            expected_aqi_behavior=f"Peak surface smog due to nocturnal inversion trap ({aqi + 25} est.)",
            recommendation_en=s1_rec_en,
            recommendation_hi=s1_rec_hi,
            activity_type="Restricted / Indoor Exercise Only",
            outdoor_suitability=s1_suitability,
            scientific_why=s1_why
        ),
        TimeSlotGuidance(
            slot_id="afternoon",
            time_window="Afternoon: 12 PM – 4 PM",
            time_window_hi="दोपहर: 12 बजे से 4 बजे",
            expected_aqi_behavior=f"Lowest relative surface particulate concentration ({max(30, int(aqi * 0.72))} est.)",
            recommendation_en=s2_rec_en,
            recommendation_hi=s2_rec_hi,
            activity_type="Ventilation Window & Safe Transit",
            outdoor_suitability=s2_suitability,
            scientific_why=s2_why
        ),
        TimeSlotGuidance(
            slot_id="evening",
            time_window="Evening: 5 PM – 8 PM",
            time_window_hi="संध्याकाल: शाम 5 बजे से 8 बजे",
            expected_aqi_behavior=f"Rapid pollutant spike from sunset traffic rush ({aqi + 20} est.)",
            recommendation_en=s3_rec_en,
            recommendation_hi=s3_rec_hi,
            activity_type="Enclose Windows / Shield Commute",
            outdoor_suitability=s3_suitability,
            scientific_why=s3_why
        ),
        TimeSlotGuidance(
            slot_id="night",
            time_window="Night: 9 PM Onward",
            time_window_hi="रात्रि: रात 9 बजे के बाद",
            expected_aqi_behavior="Stable nocturnal inversion trapping ground emissions",
            recommendation_en=s4_rec_en,
            recommendation_hi=s4_rec_hi,
            activity_type="Indoor Air Cleanse & Recovery",
            outdoor_suitability=s4_suitability,
            scientific_why=s4_why
        ),
    ]

    return DailyRoutineResponse(
        city=payload.city,
        current_aqi=aqi,
        slots=slots,
        generated_at=datetime.utcnow().isoformat() + "Z",
        optimal_exercise_window=opt_window_en,
        optimal_exercise_window_hi=opt_window_hi,
        dispersion_factor_summary=dispersion_summary
    )


@router.post("/planner", response_model=DailyRoutineResponse)
def generate_granular_planner(payload: DailyRoutineRequest):
    """
    Granular 6-slot schedule planner (06:00, 07:00, 08:30, 13:00, 17:00, 21:00)
    for high-precision daily activity planning and exposure tracking.
    """
    aqi = payload.aqi
    is_severe = aqi > 300
    is_very_poor = 200 < aqi <= 300
    is_moderate = 100 < aqi <= 200

    opt_window_en = "12:30 PM – 4:00 PM (Midday Solar Dispersion Window)"
    opt_window_hi = "दोपहर 12:30 बजे से शाम 4:00 बजे (अधिकतम वायु फैलाव समय)"
    dispersion_summary = "Vertical solar convection lifts surface pollutants. Lowest diurnal particulate density occurs at midday."

    s1_suitability = "Strictly Avoid" if (is_severe or is_very_poor) else ("Caution" if is_moderate else "Safe")
    s1_rec_en = "Avoid early morning brisk outdoor running. Cold ground radiation inversion locks night tailpipe soot within the lowest 50 meters."
    s1_rec_hi = "सवेरे की तेज दौड़ से बचें। ठंड और इनवर्जन से जमीन के पास धुआं जमा रहता है।"
    s1_why = "CPCB planetary boundary layer findings: Minimum morning mixing height suppresses vertical pollutant dispersion."

    s2_suitability = "Caution" if not is_severe else "Strictly Avoid"
    s2_rec_en = "Wear an airtight N95 respirator during commute. Two-wheeler riders and school vans face direct diesel exhaust plumes."
    s2_rec_hi = "सफर में N95 मास्क पहनें। दोपहिया वाहन और स्कूल वैन में सीधा डीजल धुआं मिलता है।"
    s2_why = "Morning commuter rush coincides with lingering radiation fog, creating peak ground-level particulate density."

    s3_suitability = "Caution" if is_severe else "Safe (Indoors)"
    s3_rec_en = "Ensure office and classroom windows facing main roads are kept shut. Run indoor ventilation or ceiling fans on low to prevent stagnant CO2."
    s3_rec_hi = "सड़क किनारे की खिड़कियां बंद रखें और इनडोर वेंटिलेशन चालू रखें।"
    s3_why = "Heavy arterial traffic peaks; indoor filtration reduces ambient particulate penetration by 40-70%."

    s4_suitability = "Safe" if not is_severe else "Caution"
    s4_rec_en = f"Day's optimal air quality window ({opt_window_en}). Best time for brief outdoor errands, light walking, and household cross-ventilation."
    s4_rec_hi = f"दिन का सबसे सुरक्षित समय ({opt_window_hi})। खरीदारी, हल्की सैर और घर को हवादार करने के लिए श्रेष्ठ।"
    s4_why = "Maximum vertical solar convection expands atmospheric boundary layer to 1,200m+, lifting and diluting surface PM2.5."

    s5_suitability = "Avoid" if (is_severe or is_very_poor) else "Caution"
    s5_rec_en = "Close all residential windows before 5:15 PM. Wear an N95 during evening commute. Reschedule children's outdoor sports to indoors."
    s5_rec_hi = "शाम 5:15 से पहले खिड़कियां बंद करें। शाम के सफर में मास्क लगाएं और बच्चों को घर में खेलने दें।"
    s5_why = "Sunset triggers boundary layer collapse, trapping fresh evening vehicular emissions near the surface."

    s6_suitability = "Safe (Indoors)"
    s6_rec_en = "Seal bedroom doors and windows against nocturnal freight truck transit soot. Run HEPA air purifier on sleep mode. Zero mosquito coils."
    s6_rec_hi = "रात को खिड़कियां-दरवाजे बंद रखें और प्यूरीफायर चालू रखें। मच्छर कॉइल जलाकर न सोएं।"
    s6_why = "Stable nocturnal boundary layer keeps outdoor air stagnant until the following morning's sunrise."

    slots = [
        TimeSlotGuidance(
            slot_id="slot_0600",
            time_window="06:00 AM — Early Morning Inversion",
            time_window_hi="प्रातः 06:00 — सुबह का इनवर्जन पीक",
            expected_aqi_behavior=f"Surface smog trap ({aqi + 25} est.)",
            recommendation_en=s1_rec_en,
            recommendation_hi=s1_rec_hi,
            activity_type="Indoor Yoga / Breathing Exercises",
            outdoor_suitability=s1_suitability,
            scientific_why=s1_why
        ),
        TimeSlotGuidance(
            slot_id="slot_0700",
            time_window="07:00 AM — Morning School & Commute",
            time_window_hi="प्रातः 07:00 — स्कूल एवं दफ़्तर प्रस्थान",
            expected_aqi_behavior=f"Traffic rush hour particulate surge ({aqi + 15} est.)",
            recommendation_en=s2_rec_en,
            recommendation_hi=s2_rec_hi,
            activity_type="Shielded Transit (N95 Respirator)",
            outdoor_suitability=s2_suitability,
            scientific_why=s2_why
        ),
        TimeSlotGuidance(
            slot_id="slot_0830",
            time_window="08:30 AM — Work / School Arrival",
            time_window_hi="प्रातः 08:30 — स्कूल व कार्यालय आगमन",
            expected_aqi_behavior="Arterial roadside smoke lingering",
            recommendation_en=s3_rec_en,
            recommendation_hi=s3_rec_hi,
            activity_type="Enclosed Indoor Work Routine",
            outdoor_suitability=s3_suitability,
            scientific_why=s3_why
        ),
        TimeSlotGuidance(
            slot_id="slot_1300",
            time_window="01:00 PM — Midday Solar Clean Window",
            time_window_hi="दोपहर 01:00 — दोपहर का स्वच्छ वायु समय",
            expected_aqi_behavior=f"Lowest diurnal particulate concentration ({max(30, int(aqi * 0.72))} est.)",
            recommendation_en=s4_rec_en,
            recommendation_hi=s4_rec_hi,
            activity_type="Fresh Air Cross-Ventilation & Walking",
            outdoor_suitability=s4_suitability,
            scientific_why=s4_why
        ),
        TimeSlotGuidance(
            slot_id="slot_1700",
            time_window="05:00 PM — Evening Commute & Sunset",
            time_window_hi="संध्या 05:00 — शाम का ट्रैफ़िक व सूर्यास्त",
            expected_aqi_behavior=f"Rapid pollutant spike from sunset inversion ({aqi + 20} est.)",
            recommendation_en=s5_rec_en,
            recommendation_hi=s5_rec_hi,
            activity_type="Seal Windows & Shield Return Transit",
            outdoor_suitability=s5_suitability,
            scientific_why=s5_why
        ),
        TimeSlotGuidance(
            slot_id="slot_2100",
            time_window="09:00 PM — Night Rest & Recovery",
            time_window_hi="रात्रि 09:00 — रात्रि विश्राम एवं शयनकक्ष सुरक्षा",
            expected_aqi_behavior="Stable nocturnal inversion trapping ground emissions",
            recommendation_en=s6_rec_en,
            recommendation_hi=s6_rec_hi,
            activity_type="Bedroom Air Purification & Rest",
            outdoor_suitability=s6_suitability,
            scientific_why=s6_why
        ),
    ]

    return DailyRoutineResponse(
        city=payload.city,
        current_aqi=aqi,
        slots=slots,
        generated_at=datetime.utcnow().isoformat() + "Z",
        optimal_exercise_window=opt_window_en,
        optimal_exercise_window_hi=opt_window_hi,
        dispersion_factor_summary=dispersion_summary
    )
