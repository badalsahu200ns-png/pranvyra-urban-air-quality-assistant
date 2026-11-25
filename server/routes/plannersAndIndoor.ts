import crypto from 'node:crypto';
import { Router } from 'express';
import { getAqiCategory } from '../services/cpcbAqi.ts';
import { buildFamilyAirTwin } from '../services/familyTwin.ts';
import { evaluateRoomReading, validateIndoorReadingInput } from '../services/indoorEvaluator.ts';
import {
  LocationResolutionError,
  fetchLiveAirQualityData,
  fetchLiveAirQualityForecast,
  geocodeIndianCity,
} from '../services/openMeteo.ts';
import { formatIstTimestamp, utcNowIso } from '../services/provenance.ts';

export const plannersAndIndoorRouter = Router();

// ---------- FAMILY AIR TWIN ----------
plannersAndIndoorRouter.post('/api/family-planner/twin', async (req, res) => {
  try {
    const body = req.body || {};
    const city = String(body.city || 'Bhubaneswar').trim() || 'Bhubaneswar';
    const profile = body.profile || {};

    let aqi: number | null =
      body.aqi !== undefined && body.aqi !== null && !Number.isNaN(Number(body.aqi))
        ? Number(body.aqi)
        : null;
    let pm25: number | null =
      body.pm25 !== undefined && body.pm25 !== null && !Number.isNaN(Number(body.pm25))
        ? Number(body.pm25)
        : null;
    let pm10: number | null =
      body.pm10 !== undefined && body.pm10 !== null && !Number.isNaN(Number(body.pm10))
        ? Number(body.pm10)
        : null;
    let category: string | undefined = body.category ? String(body.category) : undefined;
    let dominantPollutant: string | undefined = body.dominant_pollutant
      ? String(body.dominant_pollutant)
      : undefined;
    let observationTimestamp: string | null = body.observation_timestamp
      ? String(body.observation_timestamp)
      : null;
    let observationType: string = body.observation_type ? String(body.observation_type) : 'modelled';
    let sourceAttribution: string = body.source_attribution
      ? String(body.source_attribution)
      : 'Open-Meteo CAMS Regional Atmospheric Model (CPCB NAQI)';
    let hourlyTrends = Array.isArray(body.hourly_trends) ? body.hourly_trends : [];
    let weather = body.weather || null;

    const shouldFetchLive =
      body.auto_fetch_live !== false && (aqi === null || pm25 === null || hourlyTrends.length === 0);

    if (shouldFetchLive) {
      try {
        const geo = await geocodeIndianCity(city);
        const [liveAq, liveForecast] = await Promise.all([
          aqi === null || pm25 === null
            ? fetchLiveAirQualityData(geo.lat, geo.lon, geo.name)
            : Promise.resolve(null),
          hourlyTrends.length === 0
            ? fetchLiveAirQualityForecast(geo.lat, geo.lon, geo.name)
            : Promise.resolve(null),
        ]);

        if (liveAq && liveAq.status === 'ok') {
          if (aqi === null) aqi = liveAq.naqi.aqi;
          if (pm25 === null) pm25 = liveAq.pollutants.pm25 ?? null;
          if (pm10 === null) pm10 = liveAq.pollutants.pm10 ?? null;
          if (!category) category = liveAq.naqi.category;
          if (!dominantPollutant) dominantPollutant = liveAq.naqi.dominant_pollutant;
          if (!observationTimestamp) observationTimestamp = liveAq.observation_timestamp;
          observationType = liveAq.observation_type || observationType;
          sourceAttribution = liveAq.source || sourceAttribution;
          if (!weather) weather = liveAq.weather;
        }
        if (liveForecast && liveForecast.status === 'ok' && Array.isArray(liveForecast.hourly_trends)) {
          hourlyTrends = liveForecast.hourly_trends;
        }
      } catch (err) {
        if (err instanceof LocationResolutionError) {
          res.status(404).json({ detail: err.message });
          return;
        }
        // Gracefully fall through with available inputs (never fabricating PM2.5)
      }
    }

    const twin = buildFamilyAirTwin({
      city,
      aqi,
      category,
      pm25,
      pm10,
      dominant_pollutant: dominantPollutant,
      observation_timestamp: observationTimestamp,
      observation_type: observationType,
      source_attribution: sourceAttribution,
      hourly_trends: hourlyTrends,
      weather,
      profile,
    });

    res.json(twin);
  } catch (err) {
    res.status(500).json({ detail: err instanceof Error ? err.message : 'Family Air Twin generation failed' });
  }
});

// ---------- FAMILY PLANNER ----------
plannersAndIndoorRouter.post('/api/family-planner/guardian', (req, res) => {
  const profile = req.body || {};
  const aqi = Number(req.query.aqi ?? 145);
  const city = String(req.query.city || 'Bhubaneswar');
  const [categoryName] = getAqiCategory(aqi);
  const nowIst = formatIstTimestamp();
  const actions: Array<Record<string, unknown>> = [];

  if (profile.infants) {
    actions.push({
      id: 'guardian_infants_microenv',
      title: 'Maintain Enclosed Nursery Micro-Environment',
      title_hi: 'शिशु कक्ष के लिए बंद माइक्रो-पर्यावरण बनाएं',
      priority: aqi > 150 ? 'CRITICAL' : 'HIGH',
      why_it_matters: 'Infants inhale 3 times more air volume per kilogram of body mass than adults and possess immature bronchial defense mechanisms.',
      why_it_matters_hi: 'शिशु वयस्कों की तुलना में अपने शरीर के वजन के अनुपात में 3 गुना अधिक हवा सांस में लेते हैं और उनकी श्वसन नलिकाएं अभी विकसित हो रही होती हैं।',
      applies_to: 'Infants & Toddlers (<2 years)',
      applies_to_hi: 'शिशु एवं नन्हे बच्चे (<2 वर्ष)',
      timing_window: 'All Day (Especially 06:00 - 10:00 and 19:00 - 23:00)',
      timing_window_hi: 'पूरे दिन (विशेषकर सुबह 6-10 बजे और शाम 7-11 बजे)',
      estimated_effort: '5 mins',
      cost_tier: 'FREE',
      cost_description: '₹0 (Using existing doors and windows)',
      scientific_evidence: 'WHO Global Air Quality Guidelines 2021; CPCB Pediatric Air Exposure Study.',
      source_timestamp: nowIst,
      limitations: 'Passive room sealing reduces particulate penetration by 30-50% but does not generate oxygen or remove CO2; ensure brief afternoon air exchange.',
    });
  }

  if (profile.respiratory_sensitivities) {
    actions.push({
      id: 'guardian_respiratory_protocol',
      title: 'Pre-Exposure Preventative Protocols & Inhaler Readiness',
      title_hi: 'अस्थमा पूर्व-बचाव प्रोटोकॉल एवं इनहेलर तैयारी',
      priority: aqi > 100 ? 'CRITICAL' : 'HIGH',
      why_it_matters: 'Fine particulate matter (PM2.5) directly penetrates deep lung bronchioles, triggering airway hyper-responsiveness and acute bronchospasms.',
      why_it_matters_hi: 'PM2.5 के महीन कण फेफड़ों की ब्रोन्कियोल्स में गहराई तक प्रवेश कर सांस की नली में सूजन और तीव्र ऐंठन पैदा करते हैं।',
      applies_to: 'Individuals with Asthma / COPD / Bronchitis',
      applies_to_hi: 'अस्थमा / सीओपीडी / ब्रोंकाइटिस से पीड़ित सदस्य',
      timing_window: 'Early Morning (05:00 - 08:30)',
      timing_window_hi: 'प्रातःकाल (05:00 - 08:30)',
      estimated_effort: '2 mins',
      cost_tier: 'FREE',
      cost_description: '₹0 (Readiness check)',
      scientific_evidence: 'Global Initiative for Asthma (GINA) Environmental Exposure Management 2023.',
      source_timestamp: nowIst,
      limitations: 'PRANVYRA offers environmental exposure mitigation only; prescription regimens must be strictly determined by your physician.',
    });
  }

  if (profile.pregnant_members) {
    actions.push({
      id: 'guardian_pregnancy_shield',
      title: 'Corridor Exposure Shielding for Expecting Mothers',
      title_hi: 'गर्भवती माताओं के लिए सड़क प्रदूषण सुरक्षा',
      priority: aqi > 150 ? 'CRITICAL' : 'HIGH',
      why_it_matters: 'Ultrafine particles (<0.1 um) and polycyclic aromatic hydrocarbons can cross the placental barrier, impacting fetal birth weight and placental vascular flow.',
      why_it_matters_hi: 'अति-महीन कण प्लेसेंटल बैरियर को पार कर सकते हैं, जिससे गर्भस्थ शिशु के वजन और स्वास्थ्य पर प्रतिकूल प्रभाव पड़ता है।',
      applies_to: 'Pregnant Household Members',
      applies_to_hi: 'गर्भवती सदस्य',
      timing_window: 'During Necessary Outdoor Transit',
      timing_window_hi: 'आवश्यक बाहरी यात्रा के दौरान',
      estimated_effort: 'Immediate on transit',
      cost_tier: 'UNDER_500',
      cost_description: '₹150–₹350 for certified N95 respirators',
      scientific_evidence: 'Lancet Planetary Health: Ambient particulate matter exposure and adverse pregnancy outcomes in India.',
      source_timestamp: nowIst,
      limitations: 'Respirator fit must be airtight; loose cloth masks do not block ultrafine traffic soot.',
    });
  }

  if (profile.senior_citizens) {
    actions.push({
      id: 'guardian_seniors_walk_shift',
      title: 'Shift Morning Walks to Midday Solar Window',
      title_hi: 'बुजुर्गों की सुबह की सैर दोपहर में स्थानांतरित करें',
      priority: aqi > 100 ? 'HIGH' : 'MODERATE',
      why_it_matters: 'Morning thermal inversion traps vehicular exhaust near the ground. Cold air coupled with high PM2.5 causes acute autonomic stress and blood pressure spikes in seniors.',
      why_it_matters_hi: 'सवेरे की थर्मल इनवर्जन परत जमीन के पास धुआं रोकती है। ठंड और PM2.5 मिलकर बुजुर्गों में रक्तचाप बढ़ाते हैं।',
      applies_to: 'Senior Citizens (60+ years)',
      applies_to_hi: 'वरिष्ठ नागरिक (60+ वर्ष)',
      timing_window: 'Shift from 06:30 to 11:30 - 14:30 or Indoor Yoga',
      timing_window_hi: 'सुबह 06:30 की जगह 11:30 - 14:30 या घर पर योगासन',
      estimated_effort: 'Routine timing shift',
      cost_tier: 'FREE',
      cost_description: '₹0',
      scientific_evidence: 'Indian Heart Association Advisory on Cold-Smog Induced Myocardial Strain.',
      source_timestamp: nowIst,
      limitations: 'Indoor exercise spaces must also have reasonable ventilation to prevent CO2 accumulation.',
    });
  }

  if (profile.school_children) {
    actions.push({
      id: 'guardian_school_transit',
      title: 'Child-Sized N95 Respirator for School Commutes',
      title_hi: 'स्कूल यात्रा के लिए बच्चों का उपयुक्त N95 मास्क',
      priority: aqi > 150 ? 'HIGH' : 'MODERATE',
      why_it_matters: 'Children riding in open school autos, rickshaws, or non-AC buses are exposed directly to diesel tailpipe emissions at exhaust pipe height.',
      why_it_matters_hi: 'स्कूल वैन, ऑटो या खुले रिक्शा में बच्चे सीधे सड़क और साइलेंसर के स्तर पर डीजल धुएं के संपर्क में आते हैं।',
      applies_to: 'School-going Children (Ages 4–16)',
      applies_to_hi: 'स्कूल जाने वाले बच्चे (4-16 वर्ष)',
      timing_window: 'Morning (07:00 - 08:30) & Afternoon (13:30 - 15:30)',
      timing_window_hi: 'प्रातः (07:00 - 08:30) एवं दोपहर (13:30 - 15:30)',
      estimated_effort: '2 mins before leaving home',
      cost_tier: 'UNDER_500',
      cost_description: '₹100–₹250 (Washable/reusable pediatric N95)',
      scientific_evidence: 'AIIMS Pediatric Respiratory Study on School Commute Exposures.',
      source_timestamp: nowIst,
      limitations: "Adult-size masks leave gaps around small children's noses; must use pediatric certified sizes.",
    });
  }

  if (profile.outdoor_workers) {
    actions.push({
      id: 'guardian_outdoor_workers',
      title: 'Occupational PM2.5 Shielding & Frequent Saline Rinses',
      title_hi: 'बाहर काम करने वालों के लिए सुरक्षा और नेज़ल सलाइन रिन्स',
      priority: aqi > 200 ? 'CRITICAL' : 'HIGH',
      why_it_matters: 'Continuous 6–10 hour outdoor occupational activity multiplies cumulative inhaled PM2.5 dose by 4–8x compared to indoor workers.',
      why_it_matters_hi: 'लगातार 6-10 घंटे बाहर रहने से फेफड़ों में जाने वाले हानिकारक कणों की मात्रा 4-8 गुना बढ़ जाती है।',
      applies_to: 'Outdoor Workers, Field Staff & Delivery Agents',
      applies_to_hi: 'फील्ड स्टाफ, डिलीवरी कर्मचारी एवं बाहरी श्रमिक',
      timing_window: 'Continuous During Work Shifts',
      timing_window_hi: 'काम की पूरी शिफ्ट के दौरान',
      estimated_effort: 'Continuous wear + 2 min rinse at shift end',
      cost_tier: 'UNDER_500',
      cost_description: '₹150 for reusable FFP2/N95 respirator',
      scientific_evidence: 'National Institute of Occupational Health (NIOH) Field Worker Exposure Findings.',
      source_timestamp: nowIst,
      limitations: 'Replace masks when breathing resistance increases or filter material becomes soiled.',
    });
  }

  if (profile.commute_mode === 'two_wheeler') {
    actions.push({
      id: 'guardian_two_wheeler_shield',
      title: 'Airtight Respirator Seal for Two-Wheeler Commuting',
      title_hi: 'दोपहिया चालकों के लिए एयरटाइट मास्क सील',
      priority: aqi > 150 ? 'CRITICAL' : 'HIGH',
      why_it_matters: 'Two-wheeler riders travel directly behind vehicle exhausts where PM2.5 and black carbon spikes reach up to 10x ambient station levels. Handkerchiefs and dupattas provide <15% filtration.',
      why_it_matters_hi: 'दोपहिया चालक सीधे साइलेंसर के धुएं के पीछे चलते हैं जहाँ प्रदूषण सामान्य से 10 गुना तक बढ़ जाता है।',
      applies_to: 'Two-Wheeler Riders',
      applies_to_hi: 'दोपहिया वाहन चालक',
      timing_window: 'During Peak Commute',
      timing_window_hi: 'सफर के दौरान',
      estimated_effort: '1 min before ride',
      cost_tier: 'UNDER_500',
      cost_description: '₹150–₹300 for certified N95 with nose-clip',
      scientific_evidence: 'IIT Delhi & IIT Kanpur Roadside Commuter Inhalation Studies.',
      source_timestamp: nowIst,
      limitations: 'Masks with exhalation valves protect the wearer but do not filter outgoing breath.',
    });
  } else if (profile.commute_mode === 'car') {
    actions.push({
      id: 'guardian_car_recirculation',
      title: 'Engage Car AC Cabin Air Recirculation Mode',
      title_hi: 'कार में केबिन एयर रीसर्कुलेशन मोड चालू करें',
      priority: 'HIGH',
      why_it_matters: 'Fresh-air mode draws roadside tailpipe gases directly into the car cabin. Recirculation mode cuts in-cabin PM2.5 levels by over 80% within 3 minutes.',
      why_it_matters_hi: 'फ्रेश एयर मोड बाहर का जहरीला धुआं कार के अंदर खींचता है। रीसर्कुलेशन मोड 3 मिनट में अंदर का प्रदूषण 80% तक घटा देता है।',
      applies_to: 'Car Commuters',
      applies_to_hi: 'कार चालक एवं यात्री',
      timing_window: 'Immediately Upon Entering Heavy Traffic',
      timing_window_hi: 'ट्रैफिक में प्रवेश करते ही तुरंत',
      estimated_effort: '1 second button push',
      cost_tier: 'FREE',
      cost_description: '₹0 (Built-in dashboard control)',
      scientific_evidence: 'Society of Automotive Engineers (SAE) Cabin Air Filtration Standard 2022.',
      source_timestamp: nowIst,
      limitations: 'On journeys exceeding 45 minutes, crack a window for 30 seconds every 40 mins to avoid CO2 drowsiness.',
    });
  }

  if (profile.cooking_style === 'chulha_solid_fuel') {
    actions.push({
      id: 'guardian_chulha_mitigation',
      title: 'Urgent Biomass Combustion Ventilation & Cross-Draft',
      title_hi: 'चूल्हे के धुएं की त्वरित निकासी एवं क्रॉस-वेंटिलेशन',
      priority: 'CRITICAL',
      why_it_matters: 'Solid biomass burning emits extreme levels of carbon monoxide and fine particulates exceeding 1,000 ug/m3 inside living quarters.',
      why_it_matters_hi: 'लकड़ी या उपले जलाने से घर के अंदर कार्बन मोनोऑक्साइड और PM2.5 का स्तर 1,000 ug/m3 से भी ऊपर चला जाता है।',
      applies_to: 'Solid Fuel Cooking Households',
      applies_to_hi: 'चूल्हा उपयोग करने वाले परिवार',
      timing_window: 'During Active Cooking Hours',
      timing_window_hi: 'खाना पकाने के दौरान',
      estimated_effort: 'Immediate door/window adjustment',
      cost_tier: 'FREE',
      cost_description: '₹0',
      scientific_evidence: 'Pradhan Mantri Ujjwala Yojana Health Impact Assessment; WHO Household Fuel Combustion Guidelines.',
      source_timestamp: nowIst,
      limitations: 'Natural ventilation cannot fully replace transitioning to cleaner fuels such as LPG or induction.',
    });
  } else if (profile.cooking_style === 'lpg_no_exhaust') {
    actions.push({
      id: 'guardian_lpg_exhaust_action',
      title: 'Create Cross-Draft Window Airflow for Tadka Oil Fumes',
      title_hi: 'तड़के के धुएं के लिए क्रॉस-ड्राफ्ट खिड़की वेंटिलेशन',
      priority: 'HIGH',
      why_it_matters: 'Deep frying and mustard/refined oil tadka vaporize acrolein and ultrafine lipid aerosols that linger for hours without an exhaust fan.',
      why_it_matters_hi: 'तड़के और तलने से निकलने वाले वाष्पीकृत तेल के कण बिना एग्जॉस्ट फैन के कमरों में घंटों तैरते रहते हैं।',
      applies_to: 'Kitchen & Surrounding Living Areas',
      applies_to_hi: 'रसोई एवं आसपास के कमरे',
      timing_window: 'During and 10 mins after cooking',
      timing_window_hi: 'खाना बनाने के समय और 10 मिनट बाद तक',
      estimated_effort: '1 min to open cross-windows',
      cost_tier: 'FREE',
      cost_description: '₹0',
      scientific_evidence: 'CSIR-NEERI Indian Kitchen Air Dynamics.',
      source_timestamp: nowIst,
      limitations: 'Ensure kitchen door to bedrooms is kept closed during cooking.',
    });
  }

  if (profile.incense_or_coils) {
    actions.push({
      id: 'guardian_incense_alternative',
      title: 'Transition from Burning Coils to Electronic Repellents',
      title_hi: 'अगरबत्ती एवं मच्छर कॉइल के सुरक्षित विकल्प अपनाएं',
      priority: 'HIGH',
      why_it_matters: 'One burning mosquito coil emits PM2.5 mass comparable to 75–100 cigarettes and releases heavy polycyclic aromatic hydrocarbons (PAHs) into enclosed rooms.',
      why_it_matters_hi: 'एक मच्छर कॉइल जलाने से 75-100 सिगरेट जितना खतरनाक PM2.5 धुआं कमरे में भर जाता है।',
      applies_to: 'Bedrooms & Prayer Rooms',
      applies_to_hi: 'शयनकक्ष एवं पूजा कक्ष',
      timing_window: 'Evening & Night Hours',
      timing_window_hi: 'शाम और रात के समय',
      estimated_effort: 'Replace burning with electronic devices',
      cost_tier: 'UNDER_500',
      cost_description: '₹150–₹350 (Electric liquid vaporizer / mosquito bat)',
      scientific_evidence: 'Chest Journal: Comparative particulate exposure from mosquito coils vs cigarette smoke.',
      source_timestamp: nowIst,
      limitations: "Ensure liquid vaporizers are kept at least 2 meters away from sleeping children's heads.",
    });
  }

  if (profile.pets) {
    actions.push({
      id: 'guardian_pet_hygiene',
      title: 'Post-Walk Pet Paw & Fur De-sooting Protocol',
      title_hi: 'सैर के बाद पालतू जानवर के पंजे और फर की सफाई',
      priority: 'MODERATE',
      why_it_matters: 'Dogs walk at street-dust level and track heavy vehicular soot particles into household carpets and beds.',
      why_it_matters_hi: 'कुत्ते जमीन के बिल्कुल करीब चलते हैं और उनके बालों व पंजों में सड़क की कालिख चिपककर घर में पहुंचती है।',
      applies_to: 'Household Pets (Dogs/Cats)',
      applies_to_hi: 'पालतू जानवर',
      timing_window: 'Immediately after returning from outdoor walk',
      timing_window_hi: 'सैर से घर लौटने के तुरंत बाद',
      estimated_effort: '2 mins with a damp cloth',
      cost_tier: 'FREE',
      cost_description: '₹0',
      scientific_evidence: 'Veterinary Environmental Health Guidelines on Urban Soot Ingestion in Canines.',
      source_timestamp: nowIst,
      limitations: 'Avoid vigorous dry brushing indoors, which aerosolizes street dust into the room.',
    });
  }

  if (profile.ventilation_habits === 'morning_ventilation') {
    actions.push({
      id: 'guardian_ventilation_correction',
      title: 'Reschedule Window Ventilation from Morning to 12 PM - 3 PM',
      title_hi: 'खिड़की खोलने का समय सुबह से बदलकर दोपहर 12 से 3 बजे करें',
      priority: 'HIGH',
      why_it_matters: 'Opening windows at 6–8 AM pulls in peak ground-inversion smog. Midday solar heating breaks the inversion layer, creating the cleanest ambient air window of the day.',
      why_it_matters_hi: 'सुबह 6-8 बजे खिड़की खोलने से बाहर का घना प्रदूषण घर में भर जाता है। दोपहर की धूप इनवर्जन परत को तोड़ती है।',
      applies_to: 'Whole Household',
      applies_to_hi: 'पूरा घर',
      timing_window: '12:00 PM – 15:00 PM',
      timing_window_hi: 'दोपहर 12:00 बजे से 3:00 बजे तक',
      estimated_effort: '1 min to open and close windows',
      cost_tier: 'FREE',
      cost_description: '₹0',
      scientific_evidence: 'CPCB Boundary Layer Air Dispersion Dynamics in Indian Subcontinent.',
      source_timestamp: nowIst,
      limitations: 'On dust storm days, keep windows sealed even during afternoon hours.',
    });
  }

  if (!actions.length) {
    actions.push({
      id: 'guardian_baseline_hygiene',
      title: 'Daily Wet-Mopping & Clean-Air Household Hygiene',
      title_hi: 'दैनिक गीला पोछा और स्वच्छ-वायु स्वच्छता नियम',
      priority: 'MODERATE',
      why_it_matters: 'Dry broom sweeping aerosolizes settled dust into the breathing zone. Wet mopping with plain water removes over 90% of settled particulate matter without resuspension.',
      why_it_matters_hi: 'सूखी झाड़ू लगाने से धूल उड़कर सांस के रास्ते में आ जाती है। सादे पानी से गीला पोछा लगाने से 90% से अधिक धूल बिना उड़े साफ हो जाती है।',
      applies_to: 'All Household Members',
      applies_to_hi: 'घर के सभी सदस्य',
      timing_window: 'Morning Cleaning Routine',
      timing_window_hi: 'सुबह की सफाई के दौरान',
      estimated_effort: 'Daily household routine',
      cost_tier: 'FREE',
      cost_description: '₹0',
      scientific_evidence: 'Indian Society of Heating, Refrigerating and Air Conditioning Engineers (ISHRAE) Indoor Guidelines.',
      source_timestamp: nowIst,
      limitations: 'Microfiber cloths capture finer particles than standard cotton rags.',
    });
  }

  const actionsWithEvidence = actions.map((act) => ({
    ...act,
    evidence_record: {
      rule_id: `CPCB_${String(act.id || 'GUARDIAN').toUpperCase()}`,
      data_source: `CPCB NAQI Decision Rules & ${city} Current Context`,
      observation_timestamp: nowIst,
      evaluated_at: nowIst,
      relevant_pollutant: 'CPCB NAQI',
      pollutant_value: Number.isFinite(aqi) ? aqi : null,
      pollutant_unit: 'NAQI',
      data_classification: 'MODELLED',
      calculation_assumptions: `Evaluated deterministic household protection rule against CPCB NAQI ${aqi} (${categoryName}) and user-declared household sensitivities.`,
      reason: String(act.why_it_matters || ''),
      confidence: 'HIGH',
      limitations: String(
        act.limitations ||
          'Environmental exposure guidance only; not clinical medical advice.'
      ),
    },
  }));

  res.json({
    city,
    current_aqi: aqi,
    category: categoryName,
    actions: actionsWithEvidence,
    household_summary_en: `Family Air Guardian analyzed ${actionsWithEvidence.length} high-impact protection actions for your household in ${city} under ${categoryName} AQI (${aqi}).`,
    household_summary_hi: `फैमिली एयर गार्जियन ने ${city} में ${categoryName} वायु गुणवत्ता (AQI ${aqi}) के अंतर्गत आपके परिवार के लिए ${actionsWithEvidence.length} महत्वपूर्ण सुरक्षा कदम तैयार किए हैं।`,
    generated_at: nowIst,
  });
});

plannersAndIndoorRouter.post('/api/family-planner/recommendations', (req, res) => {
  const profile = req.body || {};
  const aqi = Number(req.query.aqi ?? 145);
  const [categoryName] = getAqiCategory(aqi);
  const recommendations: Array<Record<string, unknown>> = [];

  if (profile.infants) {
    recommendations.push({
      id: 'rec_infants',
      target_group: 'Infants & Toddlers',
      priority: aqi > 150 ? 'Critical' : 'High',
      title_en: 'Strict Infant Micro-Environment Protection',
      title_hi: 'शिशुओं के लिए सुरक्षित इनडोर वातावरण',
      action_en: 'Keep infants inside an enclosed room during morning and evening smog peaks. Use wet-mopping rather than brooms near cribs.',
      action_hi: 'सुबह और शाम के समय नवजात शिशुओं को बंद कमरे में रखें। पालने के पास झाड़ू लगाने की जगह हमेशा गीले पोछे का उपयोग करें।',
      scientific_rationale: 'Infants possess developing alveoli and inhale 3x more air volume relative to their body mass than adults.',
      budget_tier: 'Free / ₹0',
    });
  }
  if (profile.respiratory_sensitivities) {
    recommendations.push({
      id: 'rec_respiratory',
      target_group: 'Asthma & Respiratory Sensitivities',
      priority: aqi > 100 ? 'Critical' : 'High',
      title_en: 'Pre-Exposure Preventative Protocols',
      title_hi: 'अस्थमा एवं श्वसन संवेदनशीलता सुरक्षा',
      action_en: 'Keep prescribed rescue inhalers readily accessible. Avoid early morning brisk walking when ground inversion traps vehicular gases.',
      action_hi: 'डॉक्टर द्वारा निर्धारित इनहेलर हमेशा पास रखें। सवेरे जब जमीन के पास धुंध और गैसें घनी हों, तब तेज चहलकदमी से बचें।',
      scientific_rationale: 'Particulate matter below 2.5 micrometers penetrates deep into bronchial walls, triggering bronchospasms.',
      budget_tier: 'Free / ₹0',
    });
  }
  if (profile.senior_citizens) {
    recommendations.push({
      id: 'rec_seniors',
      target_group: 'Senior Citizens',
      priority: aqi > 100 ? 'High' : 'Moderate',
      title_en: 'Reschedule Morning Walk to Midday',
      title_hi: 'सुबह की सैर का समय बदलें',
      action_en: 'Shift morning walks from 6:30 AM to after 11:00 AM, or replace with indoor light stretching exercises.',
      action_hi: 'सवेरे 6:30 बजे की सैर को सुबह 11:00 बजे के बाद स्थानांतरित करें, या घर में ही हल्का योग करें।',
      scientific_rationale: 'Seniors face elevated cardiovascular stress and blood pressure spikes during cold air + high PM2.5 inhalation.',
      budget_tier: 'Free / ₹0',
    });
  }
  if (profile.pregnant_members) {
    recommendations.push({
      id: 'rec_pregnancy',
      target_group: 'Pregnant Household Members',
      priority: aqi > 150 ? 'Critical' : 'High',
      title_en: 'Minimize Traffic Corridor Inhalation',
      title_hi: 'गर्भवती महिलाओं के लिए वायु सुरक्षा',
      action_en: 'Avoid riding open two-wheelers through heavy traffic; wear an authenticated N95 mask when commuting is essential.',
      action_hi: 'ट्रैफिक वाले रास्तों पर खुले दोपहिया वाहन से यात्रा से बचें; यात्रा आवश्यक होने पर प्रमाणित N95 मास्क पहनें।',
      scientific_rationale: 'Ultrafine particles (<0.1 um) can cross the placental barrier, impacting fetal birth weight and developmental health.',
      budget_tier: 'Under ₹500',
    });
  }
  if (profile.school_children) {
    recommendations.push({
      id: 'rec_school',
      target_group: 'School Children',
      priority: aqi > 200 ? 'High' : 'Moderate',
      title_en: 'School Transit & Morning Assembly Precautions',
      title_hi: 'स्कूल यात्रा एवं प्रार्थना सभा सावधानियां',
      action_en: "Ensure children wear pediatric N95 respirators in school vans or autos. Request schools suspend outdoor morning physical PT during 'Poor' or 'Severe' AQI.",
      action_hi: "स्कूल वैन या ऑटो में बच्चों को N95 मास्क पहनाएं। एक्यूआई 'खराब' या 'गंभीर' होने पर स्कूल में सुबह की पीटी स्थगित करने का अनुरोध करें।",
      scientific_rationale: 'Open school transit expose children to diesel exhaust plumes at street level.',
      budget_tier: 'Under ₹500',
    });
  }
  if (profile.two_wheeler_commute) {
    recommendations.push({
      id: 'rec_two_wheeler',
      target_group: 'Two-Wheeler Commuters',
      priority: aqi > 150 ? 'Critical' : 'High',
      title_en: 'Roadside Tailpipe Shielding with N95 Respirators',
      title_hi: 'दोपहिया चालकों के लिए N95 मास्क सुरक्षा',
      action_en: 'Wear a certified N95 / FFP2 mask with an airtight nasal seal. Cloth bandanas and handkerchiefs filter less than 15% of PM2.5.',
      action_hi: 'नाक पर अच्छी तरह सील होने वाला प्रमाणित N95/FFP2 मास्क पहनें। सूती रुमाल या गमछा 15% से भी कम PM2.5 छान पाता है।',
      scientific_rationale: 'Direct following distance behind diesel trucks exposes two-wheeler riders to 4x higher PM2.5 concentrations than indoor ambient air.',
      budget_tier: 'Under ₹500',
    });
  }
  if (profile.incense_mosquito_coils) {
    recommendations.push({
      id: 'rec_incense',
      target_group: 'Indoor Air Quality Habits',
      priority: 'High',
      title_en: 'Switch from Burning Coils to Electric Repellents',
      title_hi: 'अगरबत्ती व मच्छर कॉइल के सुरक्षित विकल्प',
      action_en: 'Burning one mosquito coil releases PM2.5 equivalent to smoking 75–100 cigarettes. Use electronic mosquito bats, mesh screens, or electric vaporizers.',
      action_hi: 'एक मच्छर कॉइल जलाने से 75-100 सिगरेट जितना खतरनाक PM2.5 धुआं निकलता है। इसके बदले इलेक्ट्रॉनिक बैट या खिड़की की जाली का उपयोग करें।',
      scientific_rationale: 'Coil and agarbatti combustion emits heavy polycyclic aromatic hydrocarbons (PAHs) directly into stagnant bedroom air.',
      budget_tier: '₹500–₹1,000',
    });
  }
  if (profile.home_cooking_fire) {
    recommendations.push({
      id: 'rec_cooking',
      target_group: 'Kitchen Environment',
      priority: 'High',
      title_en: 'Tadka & Cooking Smoke Extraction',
      title_hi: 'रसोई का धुआं और तड़के की निकासी',
      action_en: 'Keep kitchen door closed and run the exhaust fan for 5 minutes after high-heat oil frying or tadka to prevent smoke settling in bedrooms.',
      action_hi: 'खाना बनाते समय रसोई का दरवाजा बंद रखें और तड़के के बाद 5 मिनट तक एग्जॉस्ट फैन चालू रखें।',
      scientific_rationale: 'Heated cooking oils vaporize into acrolein and ultrafine carbon particles, exacerbating airway inflammation.',
      budget_tier: 'Free / ₹0',
    });
  }
  if (profile.pets) {
    recommendations.push({
      id: 'rec_pets',
      target_group: 'Household Pets',
      priority: 'Moderate',
      title_en: 'Pet Walk Timing & Paw Hygiene',
      title_hi: 'पालतू जानवरों की सुरक्षा एवं स्वच्छता',
      action_en: 'Wipe pet paws and fur with a damp cloth after walks to remove tracked-in street soot. Avoid long runs on asphalt roads during high AQI.',
      action_hi: 'टहलने के बाद पालतू जानवर के पंजे और बालों को गीले कपड़े से पोंछें ताकि सड़क का कालिख घर में न आए।',
      scientific_rationale: 'Animals breathe close to the asphalt surface where heavy particulate and road dust settle.',
      budget_tier: 'Free / ₹0',
    });
  }

  if (!recommendations.length) {
    recommendations.push({
      id: 'rec_general',
      target_group: 'All Household Members',
      priority: 'Moderate',
      title_en: 'General Clean-Air Hygiene Practice',
      title_hi: 'सामान्य स्वच्छ वायु स्वच्छता नियम',
      action_en: 'Wet-mop floors daily, keep doors closed during morning traffic hours, and ventilate during warm afternoon hours (12 PM - 3 PM).',
      action_hi: 'रोजाना गीला पोछा लगाएं, सुबह के ट्रैफिक के समय दरवाजे बंद रखें और दोपहर 12 से 3 बजे के बीच कमरे हवादार करें।',
      scientific_rationale: 'Simple behavioral hygiene eliminates over 40% of avoidable indoor particulate exposure.',
      budget_tier: 'Free / ₹0',
    });
  }

  res.json({
    aqi_context: aqi,
    aqi_category: categoryName,
    profile_summary: `Generated ${recommendations.length} tailored guidance actions for your household under ${categoryName} AQI (${aqi}).`,
    risk_level: aqi > 200 ? 'High' : aqi > 100 ? 'Moderate' : 'Low',
    recommendations,
    medical_disclaimer:
      'PRANVYRA provides environmental risk mitigation intelligence, not clinical medical diagnosis. Please consult a qualified medical professional for personal health concerns.',
  });
});

// ---------- INDOOR AIR ----------
plannersAndIndoorRouter.post('/api/indoor-air/sensor-reading', (req, res) => {
  const payload = req.body || { room_id: 'room_1', room_name: 'Room' };
  const validationErrors = validateIndoorReadingInput(payload);
  if (validationErrors.length > 0) {
    res.status(422).json({ detail: validationErrors.join(' ') });
    return;
  }
  res.json(evaluateRoomReading(payload));
});

plannersAndIndoorRouter.post('/api/indoor-air/evaluate', (req, res) => {
  const payload = req.body || { room_id: 'room_1', room_name: 'Room' };
  const validationErrors = validateIndoorReadingInput(payload);
  if (validationErrors.length > 0) {
    res.status(422).json({ detail: validationErrors.join(' ') });
    return;
  }
  res.json(evaluateRoomReading(payload));
});

plannersAndIndoorRouter.post('/api/indoor-air/photo-assessment', (req, res) => {
  const roomName = (req.body && req.body.room_name) || 'Living Room';
  res.json({
    room_name: roomName,
    analysis_mode: 'manual_checklist_only',
    observations: [
      'VISUAL CHECKLIST (Manual Inspection Required): Automated computer-vision inspection is not enabled; manually check sliding window tracks for gaps.',
      'VISUAL CHECKLIST (Manual Inspection Required): Inspect heavy curtains, rugs, and upholstery near exterior doors for settled road dust.',
      'VISUAL CHECKLIST (Manual Inspection Required): Note whether opposite windows/doors allow midday cross-ventilation when outdoor air is cleaner.',
    ],
    disclaimer:
      'Automated image analysis is not enabled, and photographs can never measure numerical PM2.5, CO2, or chemical gas concentrations. Physical sensors are required for measurements.',
  });
});

plannersAndIndoorRouter.post('/api/indoor-air/audit', (req, res) => {
  const audit = req.body || {};
  let riskScore = 20;
  if (audit.incense_or_coils) riskScore += 25;
  if (audit.cooking_type === 'lpg_no_exhaust') riskScore += 20;
  else if (audit.cooking_type === 'traditional_chulha') riskScore += 35;
  if (audit.smoking_exposure) riskScore += 30;
  if (audit.outdoor_infiltration === 'high_gaps') riskScore += 15;
  else if (audit.outdoor_infiltration === 'minor_gaps') riskScore += 8;
  if (audit.dust_accumulation === 'high') riskScore += 12;
  if (audit.has_air_purifier) riskScore = Math.max(10, riskScore - 25);
  riskScore = Math.min(100, riskScore);

  let riskLabel = 'High Risk / Immediate Mitigation';
  let color = '#EF4444';
  if (riskScore <= 35) {
    riskLabel = 'Low Risk / Well Managed';
    color = '#10B981';
  } else if (riskScore <= 65) {
    riskLabel = 'Moderate Risk / Action Needed';
    color = '#F59E0B';
  }

  const auditIst = formatIstTimestamp();
  res.json({
    room_type: audit.room_type || 'bedroom',
    assessment_type: 'QUALITATIVE_HOUSEHOLD_AUDIT',
    estimated_risk_score: riskScore,
    estimated_risk_label: riskLabel,
    color,
    sensor_notice: 'Qualitative household checklist assessment based on behavioral inputs. Physical indoor monitor not connected.',
    plant_nuance_note:
      'Note on Houseplants: While indoor plants like snake plants add psychological well-being, peer-reviewed studies confirm they do NOT meaningfully replace mechanical HEPA air filtration for PM2.5.',
    evidence_record: {
      rule_id: 'INDOOR_QUALITATIVE_AUDIT_V1',
      data_source: 'User-Reported Room & Household Checklist (No Physical Sensor)',
      observation_timestamp: auditIst,
      evaluated_at: auditIst,
      relevant_pollutant: 'Qualitative Indoor Risk Index',
      pollutant_value: riskScore,
      pollutant_unit: '/100',
      data_classification: 'QUALITATIVE',
      calculation_assumptions:
        'Additive risk weights applied for indoor combustion (incense/coils +25, unvented LPG +20, solid biomass +35, tobacco smoke +30), infiltration gaps (+8 to +15), dust (+12), minus HEPA purifier credit (-25).',
      reason: `Qualitative room audit for ${audit.room_type || 'bedroom'} classified as ${riskLabel} (${riskScore}/100).`,
      confidence: 'MODERATE',
      limitations:
        'Qualitative checklist estimates behavioral risk drivers only and cannot replace a calibrated PM2.5 or CO2 indoor sensor.',
    },
    interventions_by_budget: {
      'Free / ₹0': [
        {
          title_en: 'Wet Mopping & Damp Dusting',
          title_hi: 'गीला पोछा और नम कपड़े से धूल पोंछना',
          description_en: 'Replace dry broom sweeping (jhadu) with wet microfiber mopping. Dry sweeping launches settled PM2.5 back into breathing zones for hours.',
          description_hi: 'सूखे झाड़ू के बदले हमेशा गीले माइक्रोफाइबर पोछे का उपयोग करें।',
          budget_category: 'Free / ₹0',
          impact_level: 'High',
        },
        {
          title_en: 'Diurnal Ventilation Window Timing',
          title_hi: 'दोपहर में सुरक्षित वेंटिलेशन समय',
          description_en: 'Open windows only between 12:30 PM and 3:30 PM when solar heat lifts surface inversion. Keep windows tightly shut between 6 AM - 9 AM and 7 PM - 10 PM.',
          description_hi: 'खिड़कियां केवल दोपहर 12:30 से 3:30 बजे के बीच खोलें।',
          budget_category: 'Free / ₹0',
          impact_level: 'High',
        },
        {
          title_en: 'Eliminate Indoor Combustion Smoke',
          title_hi: 'घर के अंदर अगरबत्ती व कॉइल का धुआं बंद करें',
          description_en: 'Refrain from burning agarbatti, dhoop, and mosquito coils in bedrooms. Even natural incense produces fine toxic organic resins.',
          description_hi: 'शयनकक्ष में अगरबत्ती, धूपबत्ती या मच्छर कॉइल न जलाएं।',
          budget_category: 'Free / ₹0',
          impact_level: 'High',
        },
      ],
      'Under ₹500': [
        {
          title_en: 'Silicone Door Bottom Draft Sweep',
          title_hi: 'दरवाजे के नीचे सिलिकॉन ड्राफ्ट सील',
          description_en: 'Install a stick-on silicone strip at the bottom of the main entry door to seal the 1-2 cm gap through which outdoor road dust enters.',
          description_hi: 'मुख्य दरवाजे के नीचे सिलिकॉन डोर सील लगाएं।',
          budget_category: 'Under ₹500',
          impact_level: 'High',
        },
        {
          title_en: 'Window Foam / Rubber Weather Stripping',
          title_hi: 'खिड़कियों के लिए रबर वेदर स्ट्रिप',
          description_en: 'Apply self-adhesive EPDM rubber tape along sliding aluminum window tracks to prevent street soot infiltration on windy days.',
          description_hi: 'स्लाइडिंग खिड़कियों के जोड़ों पर रबर टेप लगाएं।',
          budget_category: 'Under ₹500',
          impact_level: 'Medium',
        },
        {
          title_en: 'Electric Mosquito Racket / Netting',
          title_hi: 'इलेक्ट्रिक मॉस्किटो बैट / खिड़की की जाली',
          description_en: 'Use a rechargeable handheld insect racket or nylon window net instead of chemical coil smoke.',
          description_hi: 'धुआं करने वाले कॉइल के स्थान पर इलेक्ट्रिक बैट या जाली का उपयोग करें।',
          budget_category: 'Under ₹500',
          impact_level: 'Medium',
        },
      ],
      '₹500–₹1,000': [
        {
          title_en: 'Kitchen Exhaust Ducting & Louvered Shutter',
          title_hi: 'रसोई एग्जॉस्ट में बैकड्राफ्ट शटर लगाना',
          description_en: 'Fit a one-way gravity louver flap on the kitchen exhaust vent so street smog cannot blow back into your kitchen when the fan is off.',
          description_hi: 'रसोई के एग्जॉस्ट पंखे पर वन-वे ग्रेविटी फ्लैप लगाएं।',
          budget_category: '₹500–₹1,000',
          impact_level: 'Medium',
        },
        {
          title_en: 'Washable AC Pre-Filter Mesh Upgrade',
          title_hi: 'एसी के लिए अपग्रेडेड वॉशबल प्री-फिल्टर मेश',
          description_en: 'Upgrade split AC dust mesh with electrostatic anti-microbial pre-filter inserts to trap coarse PM10 before circulating room air.',
          description_hi: 'स्प्लिट एसी के लिए इलेक्ट्रोस्टैटिक प्री-फिल्टर मेश लगाएं।',
          budget_category: '₹500–₹1,000',
          impact_level: 'Medium',
        },
      ],
      'Above ₹1,000': [
        {
          title_en: 'True HEPA (H13) Air Purifier for Bedrooms',
          title_hi: 'शयनकक्ष के लिए ट्रू HEPA (H13) एयर प्यूरीफायर',
          description_en: 'Select a mechanical HEPA H13 air purifier with Clean Air Delivery Rate (CADR) matching your room volume. Ensure ionizers/ozone generators are turned OFF.',
          description_hi: 'कमरे के आकार के अनुसार CADR 200+ m3/h क्षमता वाला ट्रू HEPA H13 प्यूरीफायर चुनें।',
          budget_category: 'Above ₹1,000',
          impact_level: 'High',
          caution_note: 'Avoid purifiers that release ozone or rely exclusively on UV light. Mechanical filtration is the only medically verified method.',
        },
        {
          title_en: 'Exhaust Fan Replacement (High Static Pressure)',
          title_hi: 'हाई-स्पीड किचन एग्जॉस्ट फैन',
          description_en: 'Replace weak ornamental vents with a high static pressure motor exhaust fan to rapidly clear mustard oil tadka emissions.',
          description_hi: 'मजबूत सक्शन क्षमता वाला एग्जॉस्ट पंखा लगाएं।',
          budget_category: 'Above ₹1,000',
          impact_level: 'Medium',
        },
      ],
    },
  });
});

// ---------- DAILY ROUTINE ----------
plannersAndIndoorRouter.post('/api/daily-routine/exposure', (req, res) => {
  const body = req.body || {};
  const activityType = String(body.activity_type || 'WALKING');
  const durationMinutes = Number(body.duration_minutes ?? 30);
  const pm25 = Number(body.pm25_ugm3 ?? 60);

  const multipliers: Record<string, number> = {
    RESTING: 1.0,
    WALKING: 2.2,
    COMMUTING: 2.5,
    OUTDOOR_WORK: 2.8,
    CYCLING: 3.5,
    RUNNING: 4.8,
  };
  const multiplier = multipliers[activityType.toUpperCase()] ?? 2.0;
  const rawIndicator = Math.round(pm25 * (durationMinutes / 60.0) * 100) / 100;
  const adjustedIndicator = Math.round(rawIndicator * multiplier * 100) / 100;

  res.json({
    id: `exp_${crypto.randomBytes(4).toString('hex')}`,
    activity_type: activityType,
    duration_minutes: durationMinutes,
    time_of_day: String(body.time_of_day || 'Morning'),
    location: String(body.location || 'Bhubaneswar'),
    pm25_ugm3: pm25,
    concentration_time_indicator: rawIndicator,
    activity_adjusted_indicator: adjustedIndicator,
    comparison_note: `A ${durationMinutes}-minute outdoor ${activityType.toLowerCase()} session at ${pm25.toFixed(1)} ug/m3 PM2.5 yields a concentration-time exposure indicator of ${rawIndicator} ug*h/m3 (adjusted for increased respiration volume: ${adjustedIndicator} ug*h/m3).`,
    alternative_window: '12:30 PM - 3:30 PM (Midday solar convective dispersion reduces ambient PM2.5 by ~35-50%)',
    timestamp: formatIstTimestamp(),
  });
});

plannersAndIndoorRouter.post('/api/daily-routine/generate', (req, res) => {
  const payload = req.body || {};
  const aqi = Number(payload.aqi ?? 145);
  const city = String(payload.city || 'Bhubaneswar');
  const isSevere = aqi > 300;
  const isVeryPoor = aqi > 200 && aqi <= 300;
  const isModerate = aqi > 100 && aqi <= 200;

  let optWindowEn = '6:30 AM – 9:00 AM & 12:00 PM – 4:30 PM';
  let optWindowHi = 'सुबह 6:30 से 9:00 और दोपहर 12:00 से शाम 4:30';
  let dispersionSummary = 'Unrestricted atmospheric ventilation with clean regional airflow and minimal stagnation.';

  if (isSevere) {
    optWindowEn = 'Strictly Indoors (Outdoor exercise cancelled)';
    optWindowHi = 'केवल घर के अंदर (बाहरी कसरत पूरी तरह स्थगित)';
    dispersionSummary = 'Severe nocturnal radiation inversion; mixing height < 150m throughout daytime. Zero safe outdoor cardio window.';
  } else if (isVeryPoor) {
    optWindowEn = '1:30 PM – 3:15 PM (Non-strenuous walk only, N95 required)';
    optWindowHi = 'दोपहर 1:30 बजे से 3:15 बजे (केवल हल्की सैर, N95 मास्क के साथ)';
    dispersionSummary = 'Solar convective thermals elevate the mixing layer above 800m briefly between 1:30 PM and 3:15 PM, reducing surface PM2.5.';
  } else if (isModerate) {
    optWindowEn = '12:30 PM – 4:00 PM (Optimal solar dispersion window)';
    optWindowHi = 'दोपहर 12:30 बजे से शाम 4:00 बजे (अधिकतम वायु फैलाव समय)';
    dispersionSummary = 'Maximum vertical solar convection lifts ground-level traffic emissions. Moderate surface breeze aids particulate dilution.';
  }

  let s1Suit = isSevere ? 'Strictly Avoid' : isVeryPoor ? 'Avoid' : isModerate ? 'Caution' : 'Safe';
  let s1RecEn = isSevere
    ? 'Cancel all outdoor morning walks, jogging, and school sports assemblies. Exercise strictly indoors in a closed room with HEPA filtration.'
    : isVeryPoor
    ? 'Avoid brisk running or outdoor cardio. If commuting on two-wheelers or walking, wear an authenticated N95 respirator.'
    : 'Gentle outdoor walking is permissible. Keep sensitive members, asthmatics, and infants indoors until 8:30 AM.';
  let s1RecHi = isSevere
    ? 'सुबह की सैर, जॉगिंग और स्कूल खेलकूद पूरी तरह रद्द रखें। केवल घर के अंदर ही हल्का योग करें।'
    : isVeryPoor
    ? 'बाहर दौड़ने या तेज कसरत से बचें। यदि बाहर जाना पड़े तो N95 मास्क अवश्य लगाएं।'
    : 'हल्की सैर कर सकते हैं। बुजुर्गों और शिशुओं को सुबह 8:30 बजे तक घर के अंदर ही रखें।';
  let s1Why = isSevere
    ? 'Cold ground radiation inversion traps vehicular emissions and night biomass smoke within the lowest 50 meters of the atmosphere.'
    : isVeryPoor
    ? 'Morning rush hour emissions combine with lingering radiation fog, creating intense particulate surface density.'
    : 'Particulate levels are moderate but morning surface humidity can mildly reduce natural dispersal.';

  if (payload.temperature_c !== undefined && payload.temperature_c !== null && Number(payload.temperature_c) <= 14) {
    s1RecEn += ` Low morning temperature (${Number(payload.temperature_c).toFixed(1)}°C) tightens inversion boundary layer; wear thermal layers and an N95.`;
    s1RecHi += ` सुबह का कम तापमान (${Number(payload.temperature_c).toFixed(1)}°C) प्रदूषण की परत को नीचे बांधे रखता है; गर्म कपड़े और N95 मास्क पहनें।`;
  }
  if (payload.wind_speed_kmh !== undefined && payload.wind_speed_kmh !== null && Number(payload.wind_speed_kmh) < 6) {
    s1Why += ` Very low wind speed (${Number(payload.wind_speed_kmh).toFixed(1)} km/h) creates localized air stagnation.`;
  }

  let s2RecEn = isSevere
    ? 'Solar heating elevates boundary layer height, temporarily diluting surface toxins. Safe for brief necessary errands; keep windows cracked only for 30 minutes if cross-breeze exists.'
    : `Optimal window of the day (${optWindowEn}) for brief outdoor activities, grocery transit, school pickup, and home cross-ventilation.`;
  let s2RecHi = isSevere
    ? 'धूप निकलने से प्रदूषण थोड़ा ऊपर उठता है। आवश्यक कामकाज के लिए यह समय अपेक्षाकृत ठीक है।'
    : `दिन का सबसे सुरक्षित समय (${optWindowHi})। खरीदारी, स्कूल से बच्चों को लाने और घर में ताजी हवा के आदान-प्रदान के लिए उपयुक्त।`;

  if (payload.temperature_c !== undefined && payload.temperature_c !== null && Number(payload.temperature_c) >= 36) {
    s2RecEn += ` Caution: Peak temperature reaches ${Number(payload.temperature_c).toFixed(1)}°C. Limit direct sun exposure and hydrate adequately.`;
    s2RecHi += ` सावधानी: दोपहर का तापमान ${Number(payload.temperature_c).toFixed(1)}°C तक पहुंच रहा है। सीधी धूप से बचें और पर्याप्त पानी पिएं।`;
  }
  if (payload.precipitation_probability !== undefined && payload.precipitation_probability !== null && Number(payload.precipitation_probability) >= 40) {
    s2RecEn += ` Rain probability is ${payload.precipitation_probability}%; wet scavenging cleans ambient air but carry rain gear.`;
    s2RecHi += ` बारिश की संभावना ${payload.precipitation_probability}% है; बारिश से प्रदूषण धुलता है लेकिन छाता साथ रखें।`;
  }

  const slots = [
    {
      slot_id: 'early_morning',
      time_window: 'Early Morning: 6 AM – 9 AM',
      time_window_hi: 'प्रातःकाल: सुबह 6 बजे से 9 बजे',
      expected_aqi_behavior: `Peak surface smog due to nocturnal inversion trap (${aqi + 25} est.)`,
      recommendation_en: s1RecEn,
      recommendation_hi: s1RecHi,
      activity_type: 'Restricted / Indoor Exercise Only',
      outdoor_suitability: s1Suit,
      scientific_why: s1Why,
    },
    {
      slot_id: 'afternoon',
      time_window: 'Afternoon: 12 PM – 4 PM',
      time_window_hi: 'दोपहर: 12 बजे से 4 बजे',
      expected_aqi_behavior: `Lowest relative surface particulate concentration (${Math.max(30, Math.floor(aqi * 0.72))} est.)`,
      recommendation_en: s2RecEn,
      recommendation_hi: s2RecHi,
      activity_type: 'Ventilation Window & Safe Transit',
      outdoor_suitability: isSevere ? 'Caution' : 'Safe',
      scientific_why: isSevere
        ? 'Convective thermal mixing lifts surface pollutants into upper atmosphere, providing temporary ground-level relief.'
        : 'Peak vertical thermal convection lifts particulate matter away from the human breathing zone.',
    },
    {
      slot_id: 'evening',
      time_window: 'Evening: 5 PM – 8 PM',
      time_window_hi: 'संध्याकाल: शाम 5 बजे से 8 बजे',
      expected_aqi_behavior: `Rapid pollutant spike from sunset traffic rush (${aqi + 20} est.)`,
      recommendation_en:
        isSevere || isVeryPoor
          ? "Evening office rush hour generates heavy NO2 and PM2.5. Shut all home windows before 5:15 PM. Reschedule kids' playtime to indoors."
          : 'Moderate traffic smoke. Keep outdoor recreation short and away from arterial highways and congested intersections.',
      recommendation_hi:
        isSevere || isVeryPoor
          ? 'शाम के ट्रैफिक से NO2 और PM2.5 में भारी वृद्धि होती है। शाम 5:15 से पहले घर की खिड़कियां बंद कर दें।'
          : 'सड़कों पर मध्यम धुआं रहेगा। मुख्य सड़कों और चौराहों से दूर पार्कों में ही हल्का समय बिताएं।',
      activity_type: 'Enclose Windows / Shield Commute',
      outdoor_suitability: isSevere || isVeryPoor ? 'Avoid' : 'Caution',
      scientific_why:
        isSevere || isVeryPoor
          ? 'Sunset triggers rapid planetary boundary layer collapse, trapping fresh vehicular tailpipe emissions near road level.'
          : 'Gradual solar cooling reduces vertical thermal mixing as evening commuter traffic surges.',
    },
    {
      slot_id: 'night',
      time_window: 'Night: 9 PM Onward',
      time_window_hi: 'रात्रि: रात 9 बजे के बाद',
      expected_aqi_behavior: 'Stable nocturnal inversion trapping ground emissions',
      recommendation_en: isSevere
        ? 'Heavy nocturnal inversion. Run bedroom air purifier or keep bedroom door sealed. Do not sleep with open balcony doors.'
        : 'Ensure bedrooms are sealed from exterior street infiltration. Avoid lighting incense, dhoop, or mosquito coils overnight.',
      recommendation_hi: isSevere
        ? 'रात के समय गहरा प्रदूषण जमीन पर जम जाता है। शयनकक्ष की खिड़कियां-दरवाजे बंद रखें और प्यूरीफायर चालू रखें।'
        : 'शयनकक्ष को बाहर की सड़क से सील रखें। रात को कमरे में मच्छर अगरबत्ती या कॉइल जलाकर न सोएं।',
      activity_type: 'Indoor Air Cleanse & Recovery',
      outdoor_suitability: isSevere ? 'Strictly Avoid' : 'Safe (Indoors)',
      scientific_why: isSevere
        ? 'Night temperature inversion locks industrial plumes and freight truck transit emissions close to residential ground.'
        : "Stable nocturnal boundary layer keeps outdoor air stagnant until the following morning's sunrise.",
    },
  ];

  const evalIst = formatIstTimestamp();
  const slotsWithEvidence = slots.map((slot) => ({
    ...slot,
    evidence_record: {
      rule_id: `CPCB_ROUTINE_${slot.slot_id.toUpperCase()}`,
      data_source: `CPCB Diurnal Boundary Layer Rules & ${city} Current Context`,
      observation_timestamp: evalIst,
      evaluated_at: evalIst,
      relevant_pollutant: 'CPCB NAQI',
      pollutant_value: Number.isFinite(aqi) ? aqi : null,
      pollutant_unit: 'NAQI',
      data_classification: 'MODELLED',
      calculation_assumptions: `Diurnal planetary boundary layer suitability evaluated from current NAQI (${aqi})${
        payload.wind_speed_kmh !== undefined && payload.wind_speed_kmh !== null
          ? `, wind speed ${Number(payload.wind_speed_kmh).toFixed(1)} km/h`
          : ''
      }${
        payload.temperature_c !== undefined && payload.temperature_c !== null
          ? `, temperature ${Number(payload.temperature_c).toFixed(1)}°C`
          : ''
      }.`,
      reason: slot.scientific_why,
      confidence: 'MODERATE',
      limitations:
        'Diurnal slot windows use regional dispersion patterns and current city AQI; sudden local fires, dust storms, or construction spikes may alter hyperlocal conditions.',
    },
  }));

  res.json({
    city,
    current_aqi: aqi,
    slots: slotsWithEvidence,
    generated_at: utcNowIso(),
    optimal_exercise_window: optWindowEn,
    optimal_exercise_window_hi: optWindowHi,
    dispersion_factor_summary: dispersionSummary,
  });
});

plannersAndIndoorRouter.post('/api/daily-routine/planner', (req, res) => {
  const payload = req.body || {};
  const aqi = Number(payload.aqi ?? 145);
  const city = String(payload.city || 'Bhubaneswar');
  const isSevere = aqi > 300;
  const isVeryPoor = aqi > 200 && aqi <= 300;
  const isModerate = aqi > 100 && aqi <= 200;

  const optWindowEn = '12:30 PM – 4:00 PM (Midday Solar Dispersion Window)';
  const optWindowHi = 'दोपहर 12:30 बजे से शाम 4:00 बजे (अधिकतम वायु फैलाव समय)';

  res.json({
    city,
    current_aqi: aqi,
    slots: [
      {
        slot_id: 'slot_0600',
        time_window: '06:00 AM — Early Morning Inversion',
        time_window_hi: 'प्रातः 06:00 — सुबह का इनवर्जन पीक',
        expected_aqi_behavior: `Surface smog trap (${aqi + 25} est.)`,
        recommendation_en: 'Avoid early morning brisk outdoor running. Cold ground radiation inversion locks night tailpipe soot within the lowest 50 meters.',
        recommendation_hi: 'सवेरे की तेज दौड़ से बचें। ठंड और इनवर्जन से जमीन के पास धुआं जमा रहता है।',
        activity_type: 'Indoor Yoga / Breathing Exercises',
        outdoor_suitability: isSevere || isVeryPoor ? 'Strictly Avoid' : isModerate ? 'Caution' : 'Safe',
        scientific_why: 'CPCB planetary boundary layer findings: Minimum morning mixing height suppresses vertical pollutant dispersion.',
      },
      {
        slot_id: 'slot_0700',
        time_window: '07:00 AM — Morning School & Commute',
        time_window_hi: 'प्रातः 07:00 — स्कूल एवं दफ़्तर प्रस्थान',
        expected_aqi_behavior: `Traffic rush hour particulate surge (${aqi + 15} est.)`,
        recommendation_en: 'Wear an airtight N95 respirator during commute. Two-wheeler riders and school vans face direct diesel exhaust plumes.',
        recommendation_hi: 'सफर में N95 मास्क पहनें। दोपहिया वाहन और स्कूल वैन में सीधा डीजल धुआं मिलता है।',
        activity_type: 'Shielded Transit (N95 Respirator)',
        outdoor_suitability: isSevere ? 'Strictly Avoid' : 'Caution',
        scientific_why: 'Morning commuter rush coincides with lingering radiation fog, creating peak ground-level particulate density.',
      },
      {
        slot_id: 'slot_0830',
        time_window: '08:30 AM — Work / School Arrival',
        time_window_hi: 'प्रातः 08:30 — स्कूल व कार्यालय आगमन',
        expected_aqi_behavior: 'Arterial roadside smoke lingering',
        recommendation_en: 'Ensure office and classroom windows facing main roads are kept shut. Run indoor ventilation or ceiling fans on low to prevent stagnant CO2.',
        recommendation_hi: 'सड़क किनारे की खिड़कियां बंद रखें और इनडोर वेंटिलेशन चालू रखें।',
        activity_type: 'Enclosed Indoor Work Routine',
        outdoor_suitability: isSevere ? 'Caution' : 'Safe (Indoors)',
        scientific_why: 'Heavy arterial traffic peaks; indoor filtration reduces ambient particulate penetration by 40-70%.',
      },
      {
        slot_id: 'slot_1300',
        time_window: '01:00 PM — Midday Solar Clean Window',
        time_window_hi: 'दोपहर 01:00 — दोपहर का स्वच्छ वायु समय',
        expected_aqi_behavior: `Lowest diurnal particulate concentration (${Math.max(30, Math.floor(aqi * 0.72))} est.)`,
        recommendation_en: `Day's optimal air quality window (${optWindowEn}). Best time for brief outdoor errands, light walking, and household cross-ventilation.`,
        recommendation_hi: `दिन का सबसे सुरक्षित समय (${optWindowHi})। खरीदारी, हल्की सैर और घर को हवादार करने के लिए श्रेष्ठ।`,
        activity_type: 'Fresh Air Cross-Ventilation & Walking',
        outdoor_suitability: isSevere ? 'Caution' : 'Safe',
        scientific_why: 'Maximum vertical solar convection expands atmospheric boundary layer to 1,200m+, lifting and diluting surface PM2.5.',
      },
      {
        slot_id: 'slot_1700',
        time_window: '05:00 PM — Evening Commute & Sunset',
        time_window_hi: 'संध्या 05:00 — शाम का ट्रैफ़िक व सूर्यास्त',
        expected_aqi_behavior: `Rapid pollutant spike from sunset inversion (${aqi + 20} est.)`,
        recommendation_en: "Close all residential windows before 5:15 PM. Wear an N95 during evening commute. Reschedule children's outdoor sports to indoors.",
        recommendation_hi: 'शाम 5:15 से पहले खिड़कियां बंद करें। शाम के सफर में मास्क लगाएं और बच्चों को घर में खेलने दें।',
        activity_type: 'Seal Windows & Shield Return Transit',
        outdoor_suitability: isSevere || isVeryPoor ? 'Avoid' : 'Caution',
        scientific_why: 'Sunset triggers boundary layer collapse, trapping fresh evening vehicular emissions near the surface.',
      },
      {
        slot_id: 'slot_2100',
        time_window: '09:00 PM — Night Rest & Recovery',
        time_window_hi: 'रात्रि 09:00 — रात्रि विश्राम एवं शयनकक्ष सुरक्षा',
        expected_aqi_behavior: 'Stable nocturnal inversion trapping ground emissions',
        recommendation_en: 'Seal bedroom doors and windows against nocturnal freight truck transit soot. Run HEPA air purifier on sleep mode. Zero mosquito coils.',
        recommendation_hi: 'रात को खिड़कियां-दरवाजे बंद रखें और प्यूरीफायर चालू रखें। मच्छर कॉइल जलाकर न सोएं।',
        activity_type: 'Bedroom Air Purification & Rest',
        outdoor_suitability: 'Safe (Indoors)',
        scientific_why: "Stable nocturnal boundary layer keeps outdoor air stagnant until the following morning's sunrise.",
      },
    ],
    generated_at: utcNowIso(),
    optimal_exercise_window: optWindowEn,
    optimal_exercise_window_hi: optWindowHi,
    dispersion_factor_summary:
      'Vertical solar convection lifts surface pollutants. Lowest diurnal particulate density occurs at midday.',
  });
});
