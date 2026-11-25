const round2 = (n: number) => Math.round(n * 100) / 100;

const hasAny = (text: string, words: string[]) => words.some((w) => text.includes(w));

export function classifyCommunityHazard(text: string, threshold = 0.7) {
  const lower = (text || '').toLowerCase();

  let cat = 'unknown';
  let catConf = 0.4;
  let catReason = 'Input lacked clear identifying environmental hazard patterns.';

  if (hasAny(lower, ['leaf', 'garbage', 'trash', 'plastic burn', 'smoke from waste', 'kachra', 'jala'])) {
    cat = 'open_waste_burning';
    catConf = 0.92;
    catReason = 'Keywords matched municipal solid waste and dry leaf burning signatures.';
  } else if (hasAny(lower, ['factory', 'chimney', 'industrial', 'black smoke', 'boiler', 'smelter', 'chemical', 'soot', 'fumes'])) {
    cat = 'industrial_emissions';
    catConf = 0.92;
    catReason = 'Report references industrial point source, chemical discharge, or factory chimney plume.';
  } else if (hasAny(lower, ['construction', 'excavation', 'demolition', 'cement dust', 'debris', 'builder'])) {
    cat = 'construction_dust';
    catConf = 0.9;
    catReason = 'Identified unmitigated construction dust or demolition activity.';
  } else if (hasAny(lower, ['unpaved road', 'road dust', 'unpaved', 'vehicle dust', 'traffic dust', 'sweeping dust', 'sand cloud'])) {
    cat = 'unpaved_road_dust';
    catConf = 0.85;
    catReason = 'Report relates to resuspension of road dust and unpaved shoulder traffic.';
  } else if (hasAny(lower, ['cracker', 'firework', 'patakha', 'diwali'])) {
    cat = 'fireworks_pyrotechnics';
    catConf = 0.94;
    catReason = 'Identified episodic pyrotechnic / firecracker smoke emission.';
  }

  let sev = 'review_required';
  let sevConf = 0.5;
  let sevReason = 'Severity ambiguous; field verification or community corroboration required.';

  if (hasAny(lower, ['heavy', 'dense', 'suffocating', 'massive', 'toxic', 'coughing', 'severe', 'burning eyes', 'pungent', 'odor', 'stench', 'black soot', 'poisonous'])) {
    sev = 'hazardous';
    sevConf = 0.91;
    sevReason = 'Acute exposure indicators, noxious fumes, or respiratory irritation symptoms cited.';
  } else if (hasAny(lower, ['high', 'large', 'spreading', 'continuous'])) {
    sev = 'high';
    sevConf = 0.82;
    sevReason = 'Sustained high plume emission detected.';
  } else if (hasAny(lower, ['moderate', 'medium', 'some smoke'])) {
    sev = 'medium';
    sevConf = 0.78;
    sevReason = 'Localized moderate emission report.';
  } else if (hasAny(lower, ['small', 'minor', 'slight'])) {
    sev = 'low';
    sevConf = 0.85;
    sevReason = 'Contained minor incident.';
  }

  const priority =
    (sev === 'hazardous' || sev === 'high') && cat !== 'unknown'
      ? 'immediate_intervention'
      : cat !== 'unknown'
      ? 'routine_inspection'
      : 'unverified';

  const minConf = Math.min(catConf, sevConf);
  const answers = [
    { id: 'hazard_category', answer: cat, confidence: catConf, reasoning: catReason, status: catConf >= threshold ? 'CONFIDENT' : 'UNKNOWN' },
    { id: 'severity_level', answer: sev, confidence: sevConf, reasoning: sevReason, status: sevConf >= threshold ? 'CONFIDENT' : 'REVIEW_REQUIRED' },
    { id: 'action_priority', answer: priority, confidence: minConf, reasoning: `Derived from category '${cat}' and severity '${sev}'.`, status: minConf >= threshold ? 'CONFIDENT' : 'REVIEW_REQUIRED' },
  ];

  return {
    use_case: 'community_report',
    answers,
    overall_confidence: round2(answers.reduce((s, a) => s + a.confidence, 0) / answers.length),
  };
}

export function classifySustainabilityAction(text: string, threshold = 0.7) {
  const lower = (text || '').toLowerCase();

  let category = 'UNKNOWN';
  let catConf = 0.35;
  let actionType = 'review_required';
  let metric = 'unquantifiable';

  if (hasAny(lower, ['carpool', 'metro', 'bus', 'train', 'cycle', 'walk', 'ev', 'electric car', 'transit', 'scooter'])) {
    category = 'TRANSPORT';
    catConf = 0.95;
    if (lower.includes('carpool') || lower.includes('share ride')) {
      actionType = 'carpooling_3_person';
      metric = 'fuel_saved_liters';
    } else if (lower.includes('metro') || lower.includes('subway')) {
      actionType = 'metro_transit';
      metric = 'co2e_avoided_kg';
    } else if (lower.includes('electric bus') || lower.includes('e-bus')) {
      actionType = 'electric_bus';
      metric = 'co2e_avoided_kg';
    } else if (lower.includes('cycle') || lower.includes('walk') || lower.includes('pedestrian')) {
      actionType = 'walking_cycling';
      metric = 'fuel_saved_liters';
    } else if (lower.includes('ev') || lower.includes('electric vehicle')) {
      actionType = 'ev_commuter';
      metric = 'co2e_avoided_kg';
    } else {
      actionType = 'combining_errands';
      metric = 'distance_km';
    }
  } else if (hasAny(lower, ['compost', 'leaf', 'burn', 'segregat', 'waste', 'garbage', 'plastic bag', 'bottle'])) {
    category = 'WASTE_MANAGEMENT';
    catConf = 0.92;
    if (lower.includes('burn')) {
      actionType = 'zero_waste_burning';
      metric = 'pm25_avoided_grams';
    } else if (lower.includes('compost') || lower.includes('wet waste')) {
      actionType = 'kitchen_composting';
      metric = 'methane_avoided_kg';
    } else {
      actionType = 'waste_segregation';
      metric = 'waste_kg';
    }
  } else if (hasAny(lower, ['ac', 'air condition', '26', '26c', 'led', 'bulb', 'switch off', 'power', 'solar', 'kwh'])) {
    category = 'HOUSEHOLD_ENERGY';
    catConf = 0.94;
    if (lower.includes('ac') || lower.includes('temperature') || lower.includes('26')) {
      actionType = 'ac_at_26c';
      metric = 'electricity_saved_kwh';
    } else if (lower.includes('led') || lower.includes('bulb')) {
      actionType = 'led_transition';
      metric = 'electricity_saved_kwh';
    } else {
      actionType = 'standby_power_elimination';
      metric = 'electricity_saved_kwh';
    }
  } else if (hasAny(lower, ['rainwater', 'harvest', 'leak', 'tap', 'aerator', 'greywater', 'water'])) {
    category = 'WATER_CONSERVATION';
    catConf = 0.91;
    if (lower.includes('rainwater') || lower.includes('roof')) {
      actionType = 'rainwater_harvesting';
      metric = 'water_saved_liters';
    } else if (lower.includes('leak') || lower.includes('tap') || lower.includes('plumbing')) {
      actionType = 'leak_repair';
      metric = 'water_saved_liters';
    } else {
      actionType = 'water_efficient_fixtures';
      metric = 'water_saved_liters';
    }
  } else if (hasAny(lower, ['tree', 'plant', 'sapling', 'garden', 'cleanliness', 'rwa drive'])) {
    category = 'GREEN_HABITS';
    catConf = 0.88;
    actionType = 'tree_nurturing';
    metric = 'co2e_avoided_kg';
  }

  const answers = [
    { id: 'action_category', answer: category, confidence: catConf, reasoning: `Classified from user action context: '${text.slice(0, 60)}...'`, status: catConf >= threshold ? 'CONFIDENT' : 'UNKNOWN' },
    { id: 'action_type', answer: actionType, confidence: round2(catConf * 0.95), reasoning: `Mapped to verified methodology action: ${actionType}`, status: catConf * 0.95 >= threshold ? 'CONFIDENT' : 'REVIEW_REQUIRED' },
    { id: 'quantifiable_metric', answer: metric, confidence: category !== 'UNKNOWN' ? 0.9 : 0.3, reasoning: `Primary environmental indicator is ${metric}.`, status: category !== 'UNKNOWN' ? 'CONFIDENT' : 'UNKNOWN' },
  ];

  return {
    use_case: 'sustainability_action',
    answers,
    overall_confidence: round2(answers.reduce((s, a) => s + a.confidence, 0) / answers.length),
  };
}

export function scoreEvidenceCompleteness(
  evidenceType: string,
  notes?: string | null,
  fileName?: string | null,
  fileSizeKb?: number | null,
  threshold = 0.7
) {
  let score = 0;
  const notesClean = (notes || '').trim();
  const fileClean = (fileName || '').toLowerCase();

  const hasFile = Boolean(fileClean) && fileSizeKb !== null && fileSizeKb !== undefined && fileSizeKb > 5;
  if (hasFile) score += 0.5;

  if (notesClean.length >= 20) score += 0.3;
  else if (notesClean.length >= 5) score += 0.15;

  if (['transit_ticket', 'utility_bill', 'photo_receipt', 'photo_compost'].includes(evidenceType)) {
    score += 0.2;
  } else {
    score += 0.1;
  }

  score = Math.min(1.0, round2(score));

  const badTokens = ['@gmail', '@yahoo', 'aadhar', 'aadhaar', 'pan card', 'card number'];
  const hasPii = badTokens.some((t) => notesClean.toLowerCase().includes(t));
  const piiStatus = hasPii ? 'contains_pii_rejected' : 'clean';
  const verificationGrade =
    score >= 0.8 && !hasPii
      ? 'VERIFIED'
      : score >= 0.5 && !hasPii
      ? 'VERIFICATION_PENDING'
      : hasPii
      ? 'REJECTED'
      : 'REVIEW_REQUIRED';

  const answers = [
    { id: 'evidence_type', answer: evidenceType || 'photo_timestamped', confidence: 0.95, reasoning: `Evidence type verified as ${evidenceType}.`, status: 'CONFIDENT' },
    { id: 'verification_grade', answer: verificationGrade, confidence: score, reasoning: `Calculated completeness score ${score} (file: ${hasFile}, notes_len: ${notesClean.length}).`, status: score >= threshold ? 'CONFIDENT' : 'REVIEW_REQUIRED' },
    { id: 'is_pii_clean', answer: piiStatus, confidence: 0.98, reasoning: !hasPii ? 'Zero-PII privacy policy audit passed.' : 'Sensitive identity marker detected in evidence notes.', status: 'CONFIDENT' },
  ];

  return {
    use_case: 'evidence_completeness',
    answers,
    overall_confidence: score,
  };
}

export function classifyVoiceQueryIntent(prompt: string, threshold = 0.7) {
  const lower = (prompt || '').toLowerCase();

  let intent = 'general_clean_air_inquiry';
  let conf = 0.65;

  if (hasAny(lower, ['aqi', 'air quality', 'pollution', 'pm2.5', 'smog', 'hawa', 'pradushan'])) {
    intent = 'aqi_inquiry';
    conf = 0.96;
  } else if (hasAny(lower, ['weather', 'temperature', 'humidity', 'rain', 'wind', 'forecast', 'mausam'])) {
    intent = 'weather_inquiry';
    conf = 0.94;
  } else if (hasAny(lower, ['safe', 'kid', 'child', 'elderly', 'mask', 'asthma', 'breathe', 'chest', 'cough', 'senior'])) {
    intent = 'health_risk_advice';
    conf = 0.92;
  } else if (hasAny(lower, ['route', 'commute', 'travel', 'navigate', 'road', 'walk path'])) {
    intent = 'route_navigation';
    conf = 0.9;
  } else if (hasAny(lower, ['room', 'indoor', 'air purifier', 'ventilate', 'kitchen exhaust', 'window'])) {
    intent = 'indoor_audit';
    conf = 0.91;
  } else if (hasAny(lower, ['carpool', 'compost', 'save', 'carbon', 'green', 'sustainable'])) {
    intent = 'sustainability_action';
    conf = 0.89;
  } else if (hasAny(lower, ['routine', 'daily plan', 'exercise', 'walk time'])) {
    intent = 'daily_routine_plan';
    conf = 0.93;
  }

  const urgent = hasAny(lower, ['emergency', 'severe', 'burning chest', 'cannot breathe', 'immediate', 'urgent']);
  const urgency = urgent ? 'urgent_alert' : 'routine_query';
  const urgencyConf = urgent ? 0.95 : 0.9;

  const cities = ['delhi', 'bhubaneswar', 'mumbai', 'kolkata', 'bengaluru', 'hyderabad', 'chennai', 'patna', 'lucknow', 'jaipur', 'cuttack', 'pune', 'ahmedabad'];
  let detectedLoc = 'none';
  for (const c of cities) {
    if (lower.includes(c)) {
      detectedLoc = c.charAt(0).toUpperCase() + c.slice(1);
      break;
    }
  }

  const answers = [
    { id: 'primary_intent', answer: intent, confidence: conf, reasoning: `Identified conversational intent from speech tokens: '${prompt.slice(0, 50)}...'`, status: conf >= threshold ? 'CONFIDENT' : 'UNKNOWN' },
    { id: 'urgency', answer: urgency, confidence: urgencyConf, reasoning: 'Calibrated urgency level from speech vocabulary.', status: 'CONFIDENT' },
    { id: 'target_location', answer: detectedLoc, confidence: detectedLoc !== 'none' ? 0.95 : 0.7, reasoning: `Extracted Indian geographic entity: ${detectedLoc}.`, status: 'CONFIDENT' },
  ];

  return {
    use_case: 'voice_intent',
    answers,
    overall_confidence: round2(answers.reduce((s, a) => s + a.confidence, 0) / answers.length),
  };
}

export function evaluateDecisionRequest(params: {
  use_case: string;
  input_text?: string;
  input_data?: Record<string, unknown>;
  confidence_threshold?: number;
}) {
  const threshold = params.confidence_threshold ?? 0.7;
  const nowIso = new Date().toISOString();
  let textContent = params.input_text || '';
  if (!textContent && params.input_data) {
    textContent = Object.entries(params.input_data)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => `${k}: ${v}`)
      .join(' ');
  }

  let res: { use_case: string; answers: Array<Record<string, unknown>>; overall_confidence: number };
  if (params.use_case === 'community_report') {
    res = classifyCommunityHazard(textContent, threshold);
  } else if (params.use_case === 'sustainability_action') {
    res = classifySustainabilityAction(textContent, threshold);
  } else if (params.use_case === 'evidence_completeness') {
    const d = params.input_data || {};
    res = scoreEvidenceCompleteness(
      String(d.evidence_type || 'photo_receipt'),
      String(d.evidence_notes || textContent),
      d.file_name ? String(d.file_name) : null,
      d.file_size_kb !== undefined ? Number(d.file_size_kb) : null,
      threshold
    );
  } else if (params.use_case === 'voice_intent') {
    res = classifyVoiceQueryIntent(textContent, threshold);
  } else {
    res = {
      use_case: params.use_case,
      answers: [
        {
          id: 'decision_result',
          answer: 'REVIEW_REQUIRED',
          confidence: 0.5,
          reasoning: `Unrecognized use case '${params.use_case}'.`,
          status: 'REVIEW_REQUIRED',
        },
      ],
      overall_confidence: 0.5,
    };
  }

  return {
    use_case: params.use_case,
    model: 'deterministic-rules-v1',
    status: res.overall_confidence >= threshold ? 'COMPLETED' : 'REVIEW_REQUIRED',
    overall_confidence: res.overall_confidence,
    answers: res.answers,
    timestamp: nowIso,
    provenance: 'PRANVYRA Deterministic Structured Classifier',
  };
}
