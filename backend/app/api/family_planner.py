from fastapi import APIRouter
from datetime import datetime, timezone, timedelta
from app.models.schemas import (
    FamilyProfile,
    FamilyGuidanceResponse,
    ActionableGuidanceItem,
    FamilyGuardianProfile,
    FamilyGuardianResponse,
    GuardianAction,
)
from app.services.cpcb_aqi import get_aqi_category

router = APIRouter(prefix="/api/family-planner", tags=["Family Air Guardian"])


@router.post("/guardian", response_model=FamilyGuardianResponse)
def generate_guardian_plan(profile: FamilyGuardianProfile, aqi: int = 145, city: str = "Bhubaneswar"):
    """
    Evaluates comprehensive household demographic vulnerability and daily routine
    to produce prioritized, evidence-based environmental protection actions.
    """
    category_name, _, _, _ = get_aqi_category(aqi)
    actions = []
    now_ist = (datetime.now(timezone.utc) + timedelta(hours=5, minutes=30)).strftime("%Y-%m-%d %H:%M IST")

    # 1. Infants & Toddlers
    if profile.infants:
        priority = "CRITICAL" if aqi > 150 else "HIGH"
        actions.append(GuardianAction(
            id="guardian_infants_microenv",
            title="Maintain Enclosed Nursery Micro-Environment",
            title_hi="शिशु कक्ष के लिए बंद माइक्रो-पर्यावरण बनाएं",
            priority=priority,
            why_it_matters="Infants inhale 3 times more air volume per kilogram of body mass than adults and possess immature bronchial defense mechanisms.",
            why_it_matters_hi="शिशु वयस्कों की तुलना में अपने शरीर के वजन के अनुपात में 3 गुना अधिक हवा सांस में लेते हैं और उनकी श्वसन नलिकाएं अभी विकसित हो रही होती हैं।",
            applies_to="Infants & Toddlers (<2 years)",
            applies_to_hi="शिशु एवं नन्हे बच्चे (<2 वर्ष)",
            timing_window="All Day (Especially 06:00 - 10:00 and 19:00 - 23:00)",
            timing_window_hi="पूरे दिन (विशेषकर सुबह 6-10 बजे और शाम 7-11 बजे)",
            estimated_effort="5 mins",
            cost_tier="FREE",
            cost_description="₹0 (Using existing doors and windows)",
            scientific_evidence="WHO Global Air Quality Guidelines 2021; CPCB Pediatric Air Exposure Study.",
            source_timestamp=now_ist,
            limitations="Passive room sealing reduces particulate penetration by 30-50% but does not generate oxygen or remove CO2; ensure brief afternoon air exchange."
        ))

    # 2. Respiratory & Asthma Sensitivities
    if profile.respiratory_sensitivities:
        priority = "CRITICAL" if aqi > 100 else "HIGH"
        actions.append(GuardianAction(
            id="guardian_respiratory_protocol",
            title="Pre-Exposure Preventative Protocols & Inhaler Readiness",
            title_hi="अस्थमा पूर्व-बचाव प्रोटोकॉल एवं इनहेलर तैयारी",
            priority=priority,
            why_it_matters="Fine particulate matter (PM2.5) directly penetrates deep lung bronchioles, triggering airway hyper-responsiveness and acute bronchospasms.",
            why_it_matters_hi="PM2.5 के महीन कण फेफड़ों की ब्रोन्कियोल्स में गहराई तक प्रवेश कर सांस की नली में सूजन और तीव्र ऐंठन पैदा करते हैं।",
            applies_to="Individuals with Asthma / COPD / Bronchitis",
            applies_to_hi="अस्थमा / सीओपीडी / ब्रोंकाइटिस से पीड़ित सदस्य",
            timing_window="Early Morning (05:00 - 08:30)",
            timing_window_hi="प्रातःकाल (05:00 - 08:30)",
            estimated_effort="2 mins",
            cost_tier="FREE",
            cost_description="₹0 (Readiness check)",
            scientific_evidence="Global Initiative for Asthma (GINA) Environmental Exposure Management 2023.",
            source_timestamp=now_ist,
            limitations="PRANVYRA offers environmental exposure mitigation only; prescription regimens must be strictly determined by your physician."
        ))

    # 3. Pregnant Members
    if profile.pregnant_members:
        priority = "CRITICAL" if aqi > 150 else "HIGH"
        actions.append(GuardianAction(
            id="guardian_pregnancy_shield",
            title="Corridor Exposure Shielding for Expecting Mothers",
            title_hi="गर्भवती माताओं के लिए सड़क प्रदूषण सुरक्षा",
            priority=priority,
            why_it_matters="Ultrafine particles (<0.1 um) and polycyclic aromatic hydrocarbons can cross the placental barrier, impacting fetal birth weight and placental vascular flow.",
            why_it_matters_hi="अति-महीन कण प्लेसेंटल बैरियर को पार कर सकते हैं, जिससे गर्भस्थ शिशु के वजन और स्वास्थ्य पर प्रतिकूल प्रभाव पड़ता है।",
            applies_to="Pregnant Household Members",
            applies_to_hi="गर्भवती सदस्य",
            timing_window="During Necessary Outdoor Transit",
            timing_window_hi="आवश्यक बाहरी यात्रा के दौरान",
            estimated_effort="Immediate on transit",
            cost_tier="UNDER_500",
            cost_description="₹150–₹350 for certified N95 respirators",
            scientific_evidence="Lancet Planetary Health: Ambient particulate matter exposure and adverse pregnancy outcomes in India.",
            source_timestamp=now_ist,
            limitations="Respirator fit must be airtight; loose cloth masks do not block ultrafine traffic soot."
        ))

    # 4. Senior Citizens
    if profile.senior_citizens:
        priority = "HIGH" if aqi > 100 else "MODERATE"
        actions.append(GuardianAction(
            id="guardian_seniors_walk_shift",
            title="Shift Morning Walks to Midday Solar Window",
            title_hi="बुजुर्गों की सुबह की सैर दोपहर में स्थानांतरित करें",
            priority=priority,
            why_it_matters="Morning thermal inversion traps vehicular exhaust near the ground. Cold air coupled with high PM2.5 causes acute autonomic stress and blood pressure spikes in seniors.",
            why_it_matters_hi="सवेरे की थर्मल इनवर्जन परत जमीन के पास धुआं रोकती है। ठंड और PM2.5 मिलकर बुजुर्गों में रक्तचाप बढ़ाते हैं।",
            applies_to="Senior Citizens (60+ years)",
            applies_to_hi="वरिष्ठ नागरिक (60+ वर्ष)",
            timing_window="Shift from 06:30 to 11:30 - 14:30 or Indoor Yoga",
            timing_window_hi="सुबह 06:30 की जगह 11:30 - 14:30 या घर पर योगासन",
            estimated_effort="Routine timing shift",
            cost_tier="FREE",
            cost_description="₹0",
            scientific_evidence="Indian Heart Association Advisory on Cold-Smog Induced Myocardial Strain.",
            source_timestamp=now_ist,
            limitations="Indoor exercise spaces must also have reasonable ventilation to prevent CO2 accumulation."
        ))

    # 5. School Children
    if profile.school_children:
        actions.append(GuardianAction(
            id="guardian_school_transit",
            title="Child-Sized N95 Respirator for School Commutes",
            title_hi="स्कूल यात्रा के लिए बच्चों का उपयुक्त N95 मास्क",
            priority="HIGH" if aqi > 150 else "MODERATE",
            why_it_matters="Children riding in open school autos, rickshaws, or non-AC buses are exposed directly to diesel tailpipe emissions at exhaust pipe height.",
            why_it_matters_hi="स्कूल वैन, ऑटो या खुले रिक्शा में बच्चे सीधे सड़क और साइलेंसर के स्तर पर डीजल धुएं के संपर्क में आते हैं।",
            applies_to="School-going Children (Ages 4–16)",
            applies_to_hi="स्कूल जाने वाले बच्चे (4-16 वर्ष)",
            timing_window="Morning (07:00 - 08:30) & Afternoon (13:30 - 15:30)",
            timing_window_hi="प्रातः (07:00 - 08:30) एवं दोपहर (13:30 - 15:30)",
            estimated_effort="2 mins before leaving home",
            cost_tier="UNDER_500",
            cost_description="₹100–₹250 (Washable/reusable pediatric N95)",
            scientific_evidence="AIIMS Pediatric Respiratory Study on School Commute Exposures.",
            source_timestamp=now_ist,
            limitations="Adult-size masks leave gaps around small children's noses; must use pediatric certified sizes."
        ))

    # 6. Outdoor Workers
    if profile.outdoor_workers:
        actions.append(GuardianAction(
            id="guardian_outdoor_workers",
            title="Occupational PM2.5 Shielding & Frequent Saline Rinses",
            title_hi="बाहर काम करने वालों के लिए सुरक्षा और नेज़ल सलाइन रिन्स",
            priority="CRITICAL" if aqi > 200 else "HIGH",
            why_it_matters="Continuous 6–10 hour outdoor occupational activity multiplies cumulative inhaled PM2.5 dose by 4–8x compared to indoor workers.",
            why_it_matters_hi="लगातार 6-10 घंटे बाहर रहने से फेफड़ों में जाने वाले हानिकारक कणों की मात्रा 4-8 गुना बढ़ जाती है।",
            applies_to="Outdoor Workers, Field Staff & Delivery Agents",
            applies_to_hi="फील्ड स्टाफ, डिलीवरी कर्मचारी एवं बाहरी श्रमिक",
            timing_window="Continuous During Work Shifts",
            timing_window_hi="काम की पूरी शिफ्ट के दौरान",
            estimated_effort="Continuous wear + 2 min rinse at shift end",
            cost_tier="UNDER_500",
            cost_description="₹150 for reusable FFP2/N95 respirator",
            scientific_evidence="National Institute of Occupational Health (NIOH) Field Worker Exposure Findings.",
            source_timestamp=now_ist,
            limitations="Replace masks when breathing resistance increases or filter material becomes soiled."
        ))

    # 7. Commute Mode Actions
    if profile.commute_mode == "two_wheeler":
        actions.append(GuardianAction(
            id="guardian_two_wheeler_shield",
            title="Airtight Respirator Seal for Two-Wheeler Commuting",
            title_hi="दोपहिया चालकों के लिए एयरटाइट मास्क सील",
            priority="CRITICAL" if aqi > 150 else "HIGH",
            why_it_matters="Two-wheeler riders travel directly behind vehicle exhausts where PM2.5 and black carbon spikes reach up to 10x ambient station levels. Handkerchiefs and dupattas provide <15% filtration.",
            why_it_matters_hi="दोपहिया चालक सीधे साइलेंसर के धुएं के पीछे चलते हैं जहाँ प्रदूषण सामान्य से 10 गुना तक बढ़ जाता है। रुमाल या गमछा 15% से कम सुरक्षा देता है।",
            applies_to="Two-Wheeler Riders",
            applies_to_hi="दोपहिया वाहन चालक",
            timing_window="During Peak Commute",
            timing_window_hi="सफर के दौरान",
            estimated_effort="1 min before ride",
            cost_tier="UNDER_500",
            cost_description="₹150–₹300 for certified N95 with nose-clip",
            scientific_evidence="IIT Delhi & IIT Kanpur Roadside Commuter Inhalation Studies.",
            source_timestamp=now_ist,
            limitations="Masks with exhalation valves protect the wearer but do not filter outgoing breath."
        ))
    elif profile.commute_mode == "car":
        actions.append(GuardianAction(
            id="guardian_car_recirculation",
            title="Engage Car AC Cabin Air Recirculation Mode",
            title_hi="कार में केबिन एयर रीसर्कुलेशन मोड चालू करें",
            priority="HIGH",
            why_it_matters="Fresh-air mode draws roadside tailpipe gases directly into the car cabin. Recirculation mode cuts in-cabin PM2.5 levels by over 80% within 3 minutes.",
            why_it_matters_hi="फ्रेश एयर मोड बाहर का जहरीला धुआं कार के अंदर खींचता है। रीसर्कुलेशन मोड 3 मिनट में अंदर का प्रदूषण 80% तक घटा देता है।",
            applies_to="Car Commuters",
            applies_to_hi="कार चालक एवं यात्री",
            timing_window="Immediately Upon Entering Heavy Traffic",
            timing_window_hi="ट्रैफिक में प्रवेश करते ही तुरंत",
            estimated_effort="1 second button push",
            cost_tier="FREE",
            cost_description="₹0 (Built-in dashboard control)",
            scientific_evidence="Society of Automotive Engineers (SAE) Cabin Air Filtration Standard 2022.",
            source_timestamp=now_ist,
            limitations="On journeys exceeding 45 minutes, crack a window for 30 seconds every 40 mins to avoid CO2 drowsiness."
        ))

    # 8. Cooking Style
    if profile.cooking_style == "chulha_solid_fuel":
        actions.append(GuardianAction(
            id="guardian_chulha_mitigation",
            title="Urgent Biomass Combustion Ventilation & Cross-Draft",
            title_hi="चूल्हे के धुएं की त्वरित निकासी एवं क्रॉस-वेंटिलेशन",
            priority="CRITICAL",
            why_it_matters="Solid biomass burning emits extreme levels of carbon monoxide and fine particulates exceeding 1,000 ug/m3 inside living quarters.",
            why_it_matters_hi="लकड़ी या उपले जलाने से घर के अंदर कार्बन मोनोऑक्साइड और PM2.5 का स्तर 1,000 ug/m3 से भी ऊपर चला जाता है।",
            applies_to="Solid Fuel Cooking Households",
            applies_to_hi="चूल्हा उपयोग करने वाले परिवार",
            timing_window="During Active Cooking Hours",
            timing_window_hi="खाना पकाने के दौरान",
            estimated_effort="Immediate door/window adjustment",
            cost_tier="FREE",
            cost_description="₹0",
            scientific_evidence="Pradhan Mantri Ujjwala Yojana Health Impact Assessment; WHO Household Fuel Combustion Guidelines.",
            source_timestamp=now_ist,
            limitations="Natural ventilation cannot fully replace transitioning to cleaner fuels such as LPG or induction."
        ))
    elif profile.cooking_style == "lpg_no_exhaust":
        actions.append(GuardianAction(
            id="guardian_lpg_exhaust_action",
            title="Create Cross-Draft Window Airflow for Tadka Oil Fumes",
            title_hi="तड़के के धुएं के लिए क्रॉस-ड्राफ्ट खिड़की वेंटिलेशन",
            priority="HIGH",
            why_it_matters="Deep frying and mustard/refined oil tadka vaporize acrolein and ultrafine lipid aerosols that linger for hours without an exhaust fan.",
            why_it_matters_hi="तड़के और तलने से निकलने वाले वाष्पीकृत तेल के कण बिना एग्जॉस्ट फैन के कमरों में घंटों तैरते रहते हैं।",
            applies_to="Kitchen & Surrounding Living Areas",
            applies_to_hi="रसोई एवं आसपास के कमरे",
            timing_window="During and 10 mins after cooking",
            timing_window_hi="खाना बनाने के समय और 10 मिनट बाद तक",
            estimated_effort="1 min to open cross-windows",
            cost_tier="FREE",
            cost_description="₹0",
            scientific_evidence="CSIR-NEERI Indian Kitchen Air Dynamics.",
            source_timestamp=now_ist,
            limitations="Ensure kitchen door to bedrooms is kept closed during cooking."
        ))

    # 9. Incense / Mosquito Coils
    if profile.incense_or_coils:
        actions.append(GuardianAction(
            id="guardian_incense_alternative",
            title="Transition from Burning Coils to Electronic Repellents",
            title_hi="अगरबत्ती एवं मच्छर कॉइल के सुरक्षित विकल्प अपनाएं",
            priority="HIGH",
            why_it_matters="One burning mosquito coil emits PM2.5 mass comparable to 75–100 cigarettes and releases heavy polycyclic aromatic hydrocarbons (PAHs) into enclosed rooms.",
            why_it_matters_hi="एक मच्छर कॉइल जलाने से 75-100 सिगरेट जितना खतरनाक PM2.5 धुआं और हानिकारक रसायन कमरे में भर जाते हैं।",
            applies_to="Bedrooms & Prayer Rooms",
            applies_to_hi="शयनकक्ष एवं पूजा कक्ष",
            timing_window="Evening & Night Hours",
            timing_window_hi="शाम और रात के समय",
            estimated_effort="Replace burning with electronic devices",
            cost_tier="UNDER_500",
            cost_description="₹150–₹350 (Electric liquid vaporizer / mosquito bat)",
            scientific_evidence="Chest Journal: Comparative particulate exposure from mosquito coils vs cigarette smoke.",
            source_timestamp=now_ist,
            limitations="Ensure liquid vaporizers are kept at least 2 meters away from sleeping children's heads."
        ))

    # 10. Household Pets
    if profile.pets:
        actions.append(GuardianAction(
            id="guardian_pet_hygiene",
            title="Post-Walk Pet Paw & Fur De-sooting Protocol",
            title_hi="सैर के बाद पालतू जानवर के पंजे और फर की सफाई",
            priority="MODERATE",
            why_it_matters="Dogs walk at street-dust level and track heavy vehicular soot particles into household carpets and beds.",
            why_it_matters_hi="कुत्ते जमीन के बिल्कुल करीब चलते हैं और उनके बालों व पंजों में सड़क की कालिख चिपककर घर के बिस्तरों तक पहुंचती है।",
            applies_to="Household Pets (Dogs/Cats)",
            applies_to_hi="पालतू जानवर",
            timing_window="Immediately after returning from outdoor walk",
            timing_window_hi="सैर से घर लौटने के तुरंत बाद",
            estimated_effort="2 mins with a damp cloth",
            cost_tier="FREE",
            cost_description="₹0",
            scientific_evidence="Veterinary Environmental Health Guidelines on Urban Soot Ingestion in Canines.",
            source_timestamp=now_ist,
            limitations="Avoid vigorous dry brushing indoors, which aerosolizes street dust into the room."
        ))

    # 11. Ventilation Habit Guidance
    if profile.ventilation_habits == "morning_ventilation":
        actions.append(GuardianAction(
            id="guardian_ventilation_correction",
            title="Reschedule Window Ventilation from Morning to 12 PM - 3 PM",
            title_hi="खिड़की खोलने का समय सुबह से बदलकर दोपहर 12 से 3 बजे करें",
            priority="HIGH",
            why_it_matters="Opening windows at 6–8 AM pulls in peak ground-inversion smog. Midday solar heating breaks the inversion layer, creating the cleanest ambient air window of the day.",
            why_it_matters_hi="सुबह 6-8 बजे खिड़की खोलने से बाहर का घना प्रदूषण घर में भर जाता है। दोपहर की धूप इनवर्जन परत को तोड़ती है, जिससे हवा सबसे साफ होती है।",
            applies_to="Whole Household",
            applies_to_hi="पूरा घर",
            timing_window="12:00 PM – 15:00 PM",
            timing_window_hi="दोपहर 12:00 बजे से 3:00 बजे तक",
            estimated_effort="1 min to open and close windows",
            cost_tier="FREE",
            cost_description="₹0",
            scientific_evidence="CPCB Boundary Layer Air Dispersion Dynamics in Indian Subcontinent.",
            source_timestamp=now_ist,
            limitations="On dust storm days, keep windows sealed even during afternoon hours."
        ))

    if not actions:
        actions.append(GuardianAction(
            id="guardian_baseline_hygiene",
            title="Daily Wet-Mopping & Clean-Air Household Hygiene",
            title_hi="दैनिक गीला पोछा और स्वच्छ-वायु स्वच्छता नियम",
            priority="MODERATE",
            why_it_matters="Dry broom sweeping aerosolizes settled dust into the breathing zone. Wet mopping with plain water removes over 90% of settled particulate matter without resuspension.",
            why_it_matters_hi="सूखी झाड़ू लगाने से धूल उड़कर सांस के रास्ते में आ जाती है। सादे पानी से गीला पोछा लगाने से 90% से अधिक धूल बिना उड़े साफ हो जाती है।",
            applies_to="All Household Members",
            applies_to_hi="घर के सभी सदस्य",
            timing_window="Morning Cleaning Routine",
            timing_window_hi="सुबह की सफाई के दौरान",
            estimated_effort="Daily household routine",
            cost_tier="FREE",
            cost_description="₹0",
            scientific_evidence="Indian Society of Heating, Refrigerating and Air Conditioning Engineers (ISHRAE) Indoor Guidelines.",
            source_timestamp=now_ist,
            limitations="Microfiber cloths capture finer particles than standard cotton rags."
        ))

    summary_en = f"Family Air Guardian analyzed {len(actions)} high-impact protection actions for your household in {city} under {category_name} AQI ({aqi})."
    summary_hi = f"फैमिली एयर गार्जियन ने {city} में {category_name} वायु गुणवत्ता (AQI {aqi}) के अंतर्गत आपके परिवार के लिए {len(actions)} महत्वपूर्ण सुरक्षा कदम तैयार किए हैं।"

    return FamilyGuardianResponse(
        city=city,
        current_aqi=aqi,
        category=category_name,
        actions=actions,
        household_summary_en=summary_en,
        household_summary_hi=summary_hi,
        generated_at=now_ist,
    )


@router.post("/recommendations", response_model=FamilyGuidanceResponse)
def generate_family_recommendations(profile: FamilyProfile, aqi: int = 145):
    """
    Evaluates household demographic vulnerability and lifestyle habits
    to produce tailored, non-clinical environmental risk reduction actions.
    (Maintained for backward compatibility)
    """
    category_name, _, _, _ = get_aqi_category(aqi)
    recommendations = []
    
    if profile.infants:
        priority = "Critical" if aqi > 150 else "High"
        recommendations.append(ActionableGuidanceItem(
            id="rec_infants",
            target_group="Infants & Toddlers",
            priority=priority,
            title_en="Strict Infant Micro-Environment Protection",
            title_hi="शिशुओं के लिए सुरक्षित इनडोर वातावरण",
            action_en="Keep infants inside an enclosed room during morning and evening smog peaks. Use wet-mopping rather than brooms near cribs.",
            action_hi="सुबह और शाम के समय नवजात शिशुओं को बंद कमरे में रखें। पालने के पास झाड़ू लगाने की जगह हमेशा गीले पोछे का उपयोग करें।",
            scientific_rationale="Infants possess developing alveoli and inhale 3x more air volume relative to their body mass than adults.",
            budget_tier="Free / ₹0"
        ))

    if profile.respiratory_sensitivities:
        priority = "Critical" if aqi > 100 else "High"
        recommendations.append(ActionableGuidanceItem(
            id="rec_respiratory",
            target_group="Asthma & Respiratory Sensitivities",
            priority=priority,
            title_en="Pre-Exposure Preventative Protocols",
            title_hi="अस्थमा एवं श्वसन संवेदनशीलता सुरक्षा",
            action_en="Keep prescribed rescue inhalers readily accessible. Avoid early morning brisk walking when ground inversion traps vehicular gases.",
            action_hi="डॉक्टर द्वारा निर्धारित इनहेलर हमेशा पास रखें। सवेरे जब जमीन के पास धुंध और गैसें घनी हों, तब तेज चहलकदमी से बचें।",
            scientific_rationale="Particulate matter below 2.5 micrometers penetrates deep into bronchial walls, triggering bronchospasms.",
            budget_tier="Free / ₹0"
        ))

    if profile.senior_citizens:
        priority = "High" if aqi > 100 else "Moderate"
        recommendations.append(ActionableGuidanceItem(
            id="rec_seniors",
            target_group="Senior Citizens",
            priority=priority,
            title_en="Reschedule Morning Walk to Midday",
            title_hi="सुबह की सैर का समय बदलें",
            action_en="Shift morning walks from 6:30 AM to after 11:00 AM, or replace with indoor light stretching exercises.",
            action_hi="सवेरे 6:30 बजे की सैर को सुबह 11:00 बजे के बाद स्थानांतरित करें, या घर में ही हल्का योग करें।",
            scientific_rationale="Seniors face elevated cardiovascular stress and blood pressure spikes during cold air + high PM2.5 inhalation.",
            budget_tier="Free / ₹0"
        ))

    if profile.pregnant_members:
        priority = "Critical" if aqi > 150 else "High"
        recommendations.append(ActionableGuidanceItem(
            id="rec_pregnancy",
            target_group="Pregnant Household Members",
            priority=priority,
            title_en="Minimize Traffic Corridor Inhalation",
            title_hi="गर्भवती महिलाओं के लिए वायु सुरक्षा",
            action_en="Avoid riding open two-wheelers through heavy traffic; wear an authenticated N95 mask when commuting is essential.",
            action_hi="ट्रैफिक वाले रास्तों पर खुले दोपहिया वाहन से यात्रा से बचें; यात्रा आवश्यक होने पर प्रमाणित N95 मास्क पहनें।",
            scientific_rationale="Ultrafine particles (<0.1 um) can cross the placental barrier, impacting fetal birth weight and developmental health.",
            budget_tier="Under ₹500"
        ))

    if profile.school_children:
        recommendations.append(ActionableGuidanceItem(
            id="rec_school",
            target_group="School Children",
            priority="High" if aqi > 200 else "Moderate",
            title_en="School Transit & Morning Assembly Precautions",
            title_hi="स्कूल यात्रा एवं प्रार्थना सभा सावधानियां",
            action_en="Ensure children wear pediatric N95 respirators in school vans or autos. Request schools suspend outdoor morning physical PT during 'Poor' or 'Severe' AQI.",
            action_hi="स्कूल वैन या ऑटो में बच्चों को N95 मास्क पहनाएं। एक्यूआई 'खराब' या 'गंभीर' होने पर स्कूल में सुबह की पीटी स्थगित करने का अनुरोध करें।",
            scientific_rationale="Open school transit expose children to diesel exhaust plumes at street level.",
            budget_tier="Under ₹500"
        ))

    if profile.two_wheeler_commute:
        recommendations.append(ActionableGuidanceItem(
            id="rec_two_wheeler",
            target_group="Two-Wheeler Commuters",
            priority="Critical" if aqi > 150 else "High",
            title_en="Roadside Tailpipe Shielding with N95 Respirators",
            title_hi="दोपहिया चालकों के लिए N95 मास्क सुरक्षा",
            action_en="Wear a certified N95 / FFP2 mask with an airtight nasal seal. Cloth bandanas and handkerchiefs filter less than 15% of PM2.5.",
            action_hi="नाक पर अच्छी तरह सील होने वाला प्रमाणित N95/FFP2 मास्क पहनें। सूती रुमाल या गमछा 15% से भी कम PM2.5 छान पाता है।",
            scientific_rationale="Direct following distance behind diesel trucks exposes two-wheeler riders to 4x higher PM2.5 concentrations than indoor ambient air.",
            budget_tier="Under ₹500"
        ))

    if profile.incense_mosquito_coils:
        recommendations.append(ActionableGuidanceItem(
            id="rec_incense",
            target_group="Indoor Air Quality Habits",
            priority="High",
            title_en="Switch from Burning Coils to Electric Repellents",
            title_hi="अगरबत्ती व मच्छर कॉइल के सुरक्षित विकल्प",
            action_en="Burning one mosquito coil releases PM2.5 equivalent to smoking 75–100 cigarettes. Use electronic mosquito bats, mesh screens, or electric vaporizers.",
            action_hi="एक मच्छर कॉइल जलाने से 75-100 सिगरेट जितना खतरनाक PM2.5 धुआं निकलता है। इसके बदले इलेक्ट्रॉनिक बैट या खिड़की की जाली का उपयोग करें।",
            scientific_rationale="Coil and agarbatti combustion emits heavy polycyclic aromatic hydrocarbons (PAHs) directly into stagnant bedroom air.",
            budget_tier="₹500–₹1,000"
        ))

    if profile.home_cooking_fire:
        recommendations.append(ActionableGuidanceItem(
            id="rec_cooking",
            target_group="Kitchen Environment",
            priority="High",
            title_en="Tadka & Cooking Smoke Extraction",
            title_hi="रसोई का धुआं और तड़के की निकासी",
            action_en="Keep kitchen door closed and run the exhaust fan for 5 minutes after high-heat oil frying or tadka to prevent smoke settling in bedrooms.",
            action_hi="खाना बनाते समय रसोई का दरवाजा बंद रखें और तड़के के बाद 5 मिनट तक एग्जॉस्ट फैन चालू रखें ताकि धुआं कमरों में न फैले।",
            scientific_rationale="Heated cooking oils vaporize into acrolein and ultrafine carbon particles, exacerbating airway inflammation.",
            budget_tier="Free / ₹0"
        ))

    if profile.pets:
        recommendations.append(ActionableGuidanceItem(
            id="rec_pets",
            target_group="Household Pets",
            priority="Moderate",
            title_en="Pet Walk Timing & Paw Hygiene",
            title_hi="पालतू जानवरों की सुरक्षा एवं स्वच्छता",
            action_en="Wipe pet paws and fur with a damp cloth after walks to remove tracked-in street soot. Avoid long runs on asphalt roads during high AQI.",
            action_hi="टहलने के बाद पालतू जानवर के पंजे और बालों को गीले कपड़े से पोंछें ताकि सड़क का कालिख घर में न आए।",
            scientific_rationale="Animals breathe close to the asphalt surface where heavy particulate and road dust settle.",
            budget_tier="Free / ₹0"
        ))

    if not recommendations:
        recommendations.append(ActionableGuidanceItem(
            id="rec_general",
            target_group="All Household Members",
            priority="Moderate",
            title_en="General Clean-Air Hygiene Practice",
            title_hi="सामान्य स्वच्छ वायु स्वच्छता नियम",
            action_en="Wet-mop floors daily, keep doors closed during morning traffic hours, and ventilate during warm afternoon hours (12 PM - 3 PM).",
            action_hi="रोजाना गीला पोछा लगाएं, सुबह के ट्रैफिक के समय दरवाजे बंद रखें और दोपहर 12 से 3 बजे के बीच कमरे हवादार करें।",
            scientific_rationale="Simple behavioral hygiene eliminates over 40% of avoidable indoor particulate exposure.",
            budget_tier="Free / ₹0"
        ))

    risk_level = "High" if aqi > 200 else ("Moderate" if aqi > 100 else "Low")
    summary = f"Generated {len(recommendations)} tailored guidance actions for your household under {category_name} AQI ({aqi})."

    return FamilyGuidanceResponse(
        aqi_context=aqi,
        aqi_category=category_name,
        profile_summary=summary,
        risk_level=risk_level,
        recommendations=recommendations,
        medical_disclaimer="PRANVYRA provides environmental risk mitigation intelligence, not clinical medical diagnosis. Please consult a qualified medical professional for personal health concerns."
    )
