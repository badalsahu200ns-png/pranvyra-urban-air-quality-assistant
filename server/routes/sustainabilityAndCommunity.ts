import crypto from 'node:crypto';
import { Router } from 'express';
import { settings } from '../config.ts';
import { getAqiCategory } from '../services/cpcbAqi.ts';
import {
  evaluateDecisionRequest,
  scoreEvidenceCompleteness,
} from '../services/decisionsService.ts';
import {
  METHODOLOGY_REGISTRY,
  calculateComprehensiveSustainabilityAction,
  calculateSustainabilityImpact,
} from '../services/impactCalculator.ts';
import { utcNowIso } from '../services/provenance.ts';

export const sustainabilityAndCommunityRouter = Router();

interface TrackedAction {
  id: string;
  category: string;
  action_type: string;
  title: string;
  target_frequency: string;
  state: string;
  metrics: Record<string, number>;
  committed_at: string;
  completed_at: string | null;
  evidence_id: string | null;
  evidence_summary: string | null;
  verification_score: number | null;
  verification_notes: string | null;
}

const SESSION_ACTIONS: TrackedAction[] = [];

const SESSION_GOALS = [
  {
    id: 'goal-1',
    title: 'Monthly Commute Decarbonization',
    category: 'TRANSPORT',
    metric_target: 60.0,
    metric_unit: 'kg_co2e',
    timeframe: 'MONTHLY',
    current_value: 0.0,
    status: 'IN_PROGRESS',
  },
  {
    id: 'goal-2',
    title: 'Household Clean Power Conservation',
    category: 'HOUSEHOLD_ENERGY',
    metric_target: 50.0,
    metric_unit: 'kwh',
    timeframe: 'MONTHLY',
    current_value: 0.0,
    status: 'IN_PROGRESS',
  },
  {
    id: 'goal-3',
    title: 'Domestic Water Leak & Rainwater Conservation',
    category: 'WATER_CONSERVATION',
    metric_target: 3000.0,
    metric_unit: 'liters_water',
    timeframe: 'MONTHLY',
    current_value: 0.0,
    status: 'IN_PROGRESS',
  },
];

const COMMUNITY_REPORTS_STORE: Array<Record<string, unknown>> = [];
const FEEDBACK_SUBMISSIONS_LOG: Array<Record<string, unknown>> = [];
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------- GREEN IMPACT & SUSTAINABILITY ----------
sustainabilityAndCommunityRouter.post('/api/green-impact/calculate', (req, res) => {
  const payload = req.body || {};
  res.json(
    calculateSustainabilityImpact(
      String(payload.action_type || 'public_transit'),
      Number(payload.frequency_per_week ?? 5),
      Number(payload.trip_distance_km ?? 12.0),
      String(payload.baseline_transport || 'petrol_car')
    )
  );
});

sustainabilityAndCommunityRouter.post('/api/sustainability/simulate', (req, res) => {
  res.json(calculateComprehensiveSustainabilityAction(req.body || {}));
});

sustainabilityAndCommunityRouter.post('/api/sustainability/actions/commit', (req, res) => {
  const payload = req.body || {};
  const sim = calculateComprehensiveSustainabilityAction(payload);
  const newAction: TrackedAction = {
    id: `act-${crypto.randomBytes(4).toString('hex')}`,
    category: String(payload.category || 'TRANSPORT').toUpperCase(),
    action_type: String(payload.action_type || 'metro_transit'),
    title: payload.title || sim.title,
    target_frequency: `${payload.frequency_per_week ?? 5} days/week`,
    state: 'COMMITTED',
    metrics: sim.metrics,
    committed_at: new Date().toISOString(),
    completed_at: null,
    evidence_id: null,
    evidence_summary: payload.notes || null,
    verification_score: null,
    verification_notes: null,
  };
  SESSION_ACTIONS.unshift(newAction);
  res.json(newAction);
});

sustainabilityAndCommunityRouter.post('/api/sustainability/actions/complete', (req, res) => {
  const payload = req.body || {};
  const action = SESSION_ACTIONS.find((a) => a.id === payload.action_id);
  if (!action) {
    res.status(404).json({ detail: 'Action not found' });
    return;
  }
  action.state = 'USER_REPORTED_COMPLETED';
  action.completed_at = payload.date_completed || new Date().toISOString();
  if (payload.completion_notes) {
    action.evidence_summary = `${action.evidence_summary || ''} Completed: ${payload.completion_notes}`.trim();
  }
  res.json(action);
});

sustainabilityAndCommunityRouter.post('/api/sustainability/actions/submit-evidence', (req, res) => {
  const payload = req.body || {};
  const target = SESSION_ACTIONS.find((a) => a.id === payload.action_id);
  if (!target) {
    res.status(404).json({ detail: 'Action not found for evidence submission' });
    return;
  }

  const decRes = scoreEvidenceCompleteness(
    String(payload.evidence_type || 'photo_receipt'),
    payload.evidence_notes,
    payload.file_name,
    payload.file_size_kb ?? 50,
    0.7
  );

  const score = decRes.overall_confidence;
  const answersMap = Object.fromEntries(decRes.answers.map((a) => [a.id, a]));
  const isClean = answersMap.is_pii_clean?.answer === 'clean';
  const verificationGrade = String(answersMap.verification_grade?.answer || 'VERIFICATION_PENDING');
  const evidenceId = `ev-${crypto.randomBytes(3).toString('hex')}`;
  const nowStr = new Date().toISOString();

  target.evidence_id = evidenceId;
  target.verification_score = score;
  target.state = verificationGrade;
  const auditText = `Decisions API Score: ${score}. PII: ${isClean ? 'PASS' : 'FAIL'}. ${answersMap.verification_grade?.reasoning || ''}`;
  target.verification_notes = auditText;
  target.evidence_summary = `${payload.evidence_title || 'Evidence'} (${payload.evidence_type || 'receipt'})`;

  res.json({
    evidence_id: evidenceId,
    action_id: payload.action_id,
    evidence_type: payload.evidence_type,
    status: verificationGrade,
    completeness_score: score,
    pii_check_passed: isClean,
    audit_notes: auditText,
    verified_at: nowStr,
    verifier: decRes.provenance || 'Deterministic Local Rules Engine (Evidence Completeness Check)',
  });
});

sustainabilityAndCommunityRouter.get('/api/sustainability/dashboard', (_req, res) => {
  let simulatedCo2 = 0;
  let reportedCo2 = 0;
  let verifiedCo2 = 0;
  let verifiedFuel = 0;
  let verifiedKwh = 0;
  let verifiedSavings = 0;
  let verifiedWater = 0;
  let verifiedPm25 = 0;
  let verifiedNox = 0;

  const catDist: Record<string, number> = {
    TRANSPORT: 0,
    WASTE_MANAGEMENT: 0,
    HOUSEHOLD_ENERGY: 0,
    WATER_CONSERVATION: 0,
    GREEN_HABITS: 0,
  };

  let activeCommits = 0;
  let completedCnt = 0;
  let verifiedCnt = 0;

  for (const act of SESSION_ACTIONS) {
    const m = act.metrics || {};
    const co2M = m.co2e_avoided_kg_monthly || 0;
    const cat = act.category || 'TRANSPORT';

    if (act.state === 'SIMULATED' || act.state === 'COMMITTED') {
      simulatedCo2 += co2M;
      if (act.state === 'COMMITTED') activeCommits += 1;
    } else if (act.state === 'USER_REPORTED_COMPLETED') {
      reportedCo2 += co2M;
      completedCnt += 1;
      catDist[cat] = (catDist[cat] || 0) + co2M;
    } else if (act.state === 'VERIFIED') {
      verifiedCo2 += co2M;
      completedCnt += 1;
      verifiedCnt += 1;
      verifiedFuel += m.fuel_saved_liters_monthly || 0;
      verifiedKwh += m.electricity_saved_kwh_monthly || 0;
      verifiedSavings += m.monthly_financial_savings_inr || 0;
      verifiedWater += m.water_saved_liters_monthly || 0;
      verifiedPm25 += m.pm25_avoided_grams_monthly || 0;
      verifiedNox += m.nox_avoided_grams_monthly || 0;
      catDist[cat] = (catDist[cat] || 0) + co2M;
    }
  }

  const goalsOut = SESSION_GOALS.map((g) => {
    let val = 0;
    for (const a of SESSION_ACTIONS) {
      if (a.category === g.category && a.state === 'VERIFIED') {
        if (g.metric_unit === 'kg_co2e') val += a.metrics.co2e_avoided_kg_monthly || 0;
        else if (g.metric_unit === 'kwh') val += a.metrics.electricity_saved_kwh_monthly || 0;
        else if (g.metric_unit === 'liters_water') val += a.metrics.water_saved_liters_monthly || 0;
      }
    }
    return {
      ...g,
      current_value: round2(val),
      status: val >= g.metric_target ? 'ACHIEVED' : 'IN_PROGRESS',
    };
  });

  res.json({
    total_actions_tracked: SESSION_ACTIONS.length,
    streak_weeks: verifiedCnt > 0 ? 1 : 0,
    active_commitments_count: activeCommits,
    completed_actions_count: completedCnt,
    verified_actions_count: verifiedCnt,
    simulated_co2e_kg: round2(simulatedCo2),
    reported_co2e_kg: round2(reportedCo2),
    verified_co2e_kg: round2(verifiedCo2),
    verified_fuel_liters: round2(verifiedFuel),
    verified_electricity_kwh: round2(verifiedKwh),
    verified_financial_savings_inr: round2(verifiedSavings),
    verified_water_saved_liters: round2(verifiedWater),
    verified_pm25_avoided_grams: round2(verifiedPm25),
    verified_nox_avoided_grams: round2(verifiedNox),
    category_distribution: Object.fromEntries(
      Object.entries(catDist).map(([k, v]) => [k, round2(v)])
    ),
    goals: goalsOut,
    recent_actions: SESSION_ACTIONS,
    timestamp: new Date().toISOString(),
  });
});

sustainabilityAndCommunityRouter.get('/api/sustainability/methodology', (_req, res) => {
  res.json({
    status: 'success',
    standards_organization: 'CPCB, BEE, CEA, TERI, MoEFCC, CGWB, IPCC',
    factors_count: METHODOLOGY_REGISTRY.length,
    registry: METHODOLOGY_REGISTRY,
  });
});

// ---------- COMMUNITY ----------
const PHONE_PII_REGEX = /(?:\+91[\s-]?)?[6-9]\d{9}\b/;
const EMAIL_PII_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

sustainabilityAndCommunityRouter.post('/api/community/report', (req, res) => {
  const report = req.body || {};
  const locality = String(report.locality || '').trim();
  const description = String(report.description || '').trim();

  if (!locality || !description) {
    res.status(422).json({ detail: 'Locality and hazard description are required.' });
    return;
  }

  if (PHONE_PII_REGEX.test(description) || EMAIL_PII_REGEX.test(description) || PHONE_PII_REGEX.test(locality) || EMAIL_PII_REGEX.test(locality)) {
    res.status(422).json({
      detail:
        'Privacy Guardrail: Please remove personal phone numbers or email addresses before submitting a public community report.',
    });
    return;
  }

  if (report.privacy_consent === false) {
    res.status(422).json({
      detail: 'Explicit privacy confirmation is required before publishing a community report.',
    });
    return;
  }

  const reportId = `REP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const ts = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())} ${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())} UTC`;

  const entry = {
    report_id: reportId,
    city: String(report.city || 'Bhubaneswar').trim(),
    locality,
    hazard_type: String(report.hazard_type || 'open_burning'),
    description,
    has_photo: Boolean(report.photo_base64),
    timestamp: ts,
    status: 'UNVERIFIED',
    privacy_verified: true,
  };
  COMMUNITY_REPORTS_STORE.unshift(entry);

  res.json({
    report_id: reportId,
    city: entry.city,
    locality: entry.locality,
    hazard_type: entry.hazard_type,
    timestamp: ts,
    status: 'UNVERIFIED',
    privacy_verified: true,
    disclaimer:
      'Community reports are citizen-submitted, scrubbed of household PII, and marked UNVERIFIED until independently validated. Reports are not automatically dispatched to municipal authorities without formal civic integration.',
  });
});

sustainabilityAndCommunityRouter.get('/api/community/reports', (req, res) => {
  const target = String(req.query.city || 'Bhubaneswar').trim().toLowerCase();
  res.json(
    COMMUNITY_REPORTS_STORE.filter(
      (r) => String(r.city || '').trim().toLowerCase() === target
    )
  );
});

sustainabilityAndCommunityRouter.post('/api/community/rwa-advisory', (req, res) => {
  const body = req.body || {};
  const isHi = ['hi', 'hindi'].includes(String(body.language || 'en').toLowerCase());
  const rwaName = String(body.rwa_name || 'Resident Welfare Association');
  const locality = String(body.locality || 'Local Sector');
  const city = String(body.city || 'Bhubaneswar');
  const aqi = Number(body.aqi ?? 150);
  const [cpcbCategory] = Number.isFinite(aqi) ? getAqiCategory(aqi) : ['Unavailable'];
  const category = cpcbCategory !== 'Unavailable' ? cpcbCategory : String(body.category || 'Moderate');
  const primaryConcern = String(body.primary_concern || 'Particulate smog');

  const whatsappMsg = isHi
    ? `🌿 *आरडब्ल्यूए स्वच्छ वायु सूचना — ${rwaName}*\n📍 *क्षेत्र:* ${locality}, ${city}\n📊 *आज का वायु गुणवत्ता स्तर (CPCB मानक):* AQI ${aqi} (${category})\n⚠️ *मुख्य चिंता:* ${primaryConcern}\n\n*निवासियों के लिए आवश्यक निर्देश:*\n1. 🚫 कॉलोनी परिसर में सूखे पत्ते, कचरा या प्लास्टिक जलाना पूर्णतः वर्जित है।\n2. 🚰 सफाई कर्मचारियों से कहें कि झाड़ू लगाने से पहले हल्का पानी का छिड़काव करें ताकि धूल न उड़े।\n3. 🚸 बुजुर्ग और बच्चे सुबह 6 से 9 बजे के बीच खुले मैदान में टहलने से बचें।\n4. 😷 बाहर निकलने पर N95 मास्क का उपयोग करें।\n\n🔒 _गोपनीयता सूचना: इस सार्वजनिक बुलेटिन में किसी भी परिवार का निजी डेटा शामिल नहीं है।_\n— *${rwaName} प्रबंध समिति* | *PRANVYRA Clean-Air Grid*`
    : `🌿 *RWA CLEAN-AIR BULLETIN — ${rwaName}*\n📍 *Locality:* ${locality}, ${city}\n📊 *Air Quality Today (CPCB NAQI):* AQI ${aqi} (${category})\n⚠️ *Key Alert:* ${primaryConcern}\n\n*Recommended Community Actions:*\n1. 🚫 Strict zero-tolerance for open biomass, dry leaf, or plastic burning.\n2. 🚰 Instruct maintenance staff to wet-sprinkle unpaved paths before morning sweeping.\n3. 🚸 Encourage seniors and children to reschedule early morning cardio indoors.\n4. 😷 Wear certified N95 respirators during outdoor transit.\n\n🔒 _Privacy Note: Community bulletin generated with zero private household PII._\n— *Managing Committee, ${rwaName}* | *Powered by PRANVYRA*`;

  const checklist = isHi
    ? [
        'कॉलोनी गेट पर कूड़ा जलाने पर रोक का बोर्ड लगाएं',
        'सुबह झाड़ू से पहले सड़कों पर पानी छिड़काव सुनिश्चित करें',
        'गार्ड्स को रात में कचरे की आग की जगह इलेक्ट्रिक हीटर उपलब्ध कराएं',
        'निवासियों को शेयरिंग / कारपूलिंग के लिए प्रेरित करें',
      ]
    : [
        'Mandate water sprinkling before compound sweeping',
        'Provide electric room heaters to night security guards to prevent open waste fires',
        'Set up dedicated organic waste leaf composting pit',
        'Broadcast carpool schedules for common school drop-offs',
      ];

  res.json({
    rwa_name: rwaName,
    aqi_category_verified: category,
    whatsapp_message: whatsappMsg,
    action_checklist: checklist,
    privacy_notice: 'No personal household names, flat numbers, phone numbers, or medical profiles are included in this bulletin.',
    generated_at: utcNowIso(),
  });
});

// ---------- FEEDBACK ----------
sustainabilityAndCommunityRouter.post('/api/feedback/submit', (req, res) => {
  const payload = req.body || {};
  const username = String(payload.username || '').trim();
  const email = String(payload.email || '').trim();
  const message = String(payload.message || '').trim();

  if (!username) {
    res.status(400).json({ detail: 'Username is required.' });
    return;
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    res.status(400).json({ detail: 'A valid email address is required.' });
    return;
  }
  const words = message.split(/\s+/).filter(Boolean);
  if (!words.length) {
    res.status(400).json({ detail: 'Feedback message cannot be empty.' });
    return;
  }
  if (words.length > 1000) {
    res.status(400).json({
      detail: `Message exceeds the 1,000 words limit. Your message has ${words.length} words.`,
    });
    return;
  }

  const now = new Date();
  const ymd = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
  const referenceId = `FB-${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const ts = utcNowIso();

  FEEDBACK_SUBMISSIONS_LOG.push({
    reference_id: referenceId,
    username,
    email,
    phone: payload.phone ? String(payload.phone).trim() : null,
    category: payload.category || 'general',
    message,
    word_count: words.length,
    recipient_email: settings.FEEDBACK_RECIPIENT_EMAIL,
    submitted_at: ts,
    delivery_status: 'LOGGED_IN_MEMORY_QUEUE',
  });

  res.json({
    status: 'success',
    reference_id: referenceId,
    message: `Thank you, ${username}! Your feedback has been recorded in the session review queue for ${settings.FEEDBACK_RECIPIENT_EMAIL} (outbound SMTP email dispatch is not enabled in this local environment).`,
    recipient_email: settings.FEEDBACK_RECIPIENT_EMAIL,
    timestamp: ts,
  });
});

sustainabilityAndCommunityRouter.get('/api/feedback/creator-info', (_req, res) => {
  res.json({
    name: 'Badal Kumar Sahu',
    email: settings.FEEDBACK_RECIPIENT_EMAIL,
    portfolio: 'https://badalsahu200ns-png.github.io/',
    linkedin: 'https://linkedin.com/in/badalsahu200ns',
    platform: "PRANVYRA — India's Clean-Air Intelligence Platform",
    challenge: 'PromptWars Virtual — Challenge 06: Urban Air Quality Assistant',
  });
});

// ---------- DECISIONS ----------
sustainabilityAndCommunityRouter.post('/api/decisions/evaluate', (req, res) => {
  const payload = req.body || {};
  res.json(
    evaluateDecisionRequest({
      use_case: String(payload.use_case || 'general'),
      input_text: payload.input_text,
      input_data: payload.input_data,
      confidence_threshold: payload.confidence_threshold ?? 0.7,
    })
  );
});

sustainabilityAndCommunityRouter.post('/api/decisions/classify-community-report', (req, res) => {
  const payload = req.body || {};
  res.json(
    evaluateDecisionRequest({
      use_case: 'community_report',
      input_text: payload.description || payload.text || '',
      input_data: payload,
      confidence_threshold: Number(payload.confidence_threshold ?? 0.7),
    })
  );
});

sustainabilityAndCommunityRouter.post('/api/decisions/classify-sustainability-action', (req, res) => {
  const payload = req.body || {};
  res.json(
    evaluateDecisionRequest({
      use_case: 'sustainability_action',
      input_text: payload.notes || payload.title || payload.text || '',
      input_data: payload,
      confidence_threshold: Number(payload.confidence_threshold ?? 0.7),
    })
  );
});

sustainabilityAndCommunityRouter.post('/api/decisions/score-evidence', (req, res) => {
  const payload = req.body || {};
  res.json(
    evaluateDecisionRequest({
      use_case: 'evidence_completeness',
      input_data: payload,
      confidence_threshold: Number(payload.confidence_threshold ?? 0.7),
    })
  );
});

sustainabilityAndCommunityRouter.post('/api/decisions/classify-voice-intent', (req, res) => {
  const payload = req.body || {};
  res.json(
    evaluateDecisionRequest({
      use_case: 'voice_intent',
      input_text: payload.prompt || payload.transcript || payload.text || '',
      confidence_threshold: Number(payload.confidence_threshold ?? 0.7),
    })
  );
});
