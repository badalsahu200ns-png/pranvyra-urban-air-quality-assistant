import { getAqiCategoryBilingual } from './cpcbAqi.ts';
import { formatIstTimestamp, utcNowIso } from './provenance.ts';

export interface EvidenceRecord {
  rule_id: string;
  data_source: string;
  observation_timestamp: string | null;
  evaluated_at: string;
  relevant_pollutant: string;
  pollutant_value: number | null;
  pollutant_unit: string;
  data_classification: 'MEASURED' | 'MODELLED' | 'FORECAST' | 'USER_INPUT' | 'QUALITATIVE' | 'UNAVAILABLE';
  calculation_assumptions: string;
  reason: string;
  confidence: 'HIGH' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA';
  limitations: string;
}

export interface FamilyTwinProfileInput {
  infants?: boolean;
  school_children?: boolean;
  adults?: boolean;
  senior_citizens?: boolean;
  respiratory_sensitivities?: boolean;
  pregnant_members?: boolean;
  pets?: boolean;
  outdoor_workers?: boolean;
  household_size?: number;
  school_timings?: string;
  work_timings?: string;
  commute_mode?: 'two_wheeler' | 'public_transit' | 'car' | 'walking_cycling' | 'work_from_home';
  commute_duration_mins?: number;
  outdoor_exercise_time?: 'early_morning' | 'afternoon' | 'evening' | 'night' | 'none';
  exercise_duration_mins?: number;
  cooking_style?: 'lpg_exhaust' | 'lpg_no_exhaust' | 'chulha_solid_fuel';
  cooking_duration_mins?: number;
  incense_or_coils?: boolean;
  ventilation_habits?: 'closed_windows' | 'morning_ventilation' | 'afternoon_ventilation' | 'always_open';
  budget_preference?: 'zero' | 'under_500' | 'under_1000' | 'under_5000' | 'above_5000';
}

export interface HourlyPointInput {
  timestamp?: string;
  hour_label?: string;
  aqi?: number | null;
  pm25?: number | null;
  pm10?: number | null;
}

export interface RoutineComparisonSlot {
  slot_id: string;
  label_en: string;
  label_hi: string;
  time_block: string;
  current_routine_en: string;
  current_routine_hi: string;
  recommended_routine_en: string;
  recommended_routine_hi: string;
  change_summary_en: string;
  change_summary_hi: string;
  cost_tier: 'FREE' | 'UNDER_500' | 'MODERATE';
  estimated_cost_inr: number;
  cost_label: string;
  priority: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  applies_to: string;
  current_exposure_ug_h_m3: number | null;
  recommended_exposure_ug_h_m3: number | null;
  exposure_formula: string;
  evidence_record: EvidenceRecord;
}

export interface FamilyTwinInput {
  city: string;
  aqi: number | null;
  category?: string;
  pm25: number | null;
  pm10?: number | null;
  dominant_pollutant?: string;
  observation_timestamp?: string | null;
  observation_type?: string;
  source_attribution?: string;
  hourly_trends?: HourlyPointInput[];
  weather?: {
    temperature_c?: number | null;
    relative_humidity?: number | null;
    wind_speed_kmh?: number | null;
  } | null;
  profile: FamilyTwinProfileInput;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function mapClassification(
  obsType?: string
): 'MEASURED' | 'MODELLED' | 'FORECAST' | 'USER_INPUT' | 'QUALITATIVE' | 'UNAVAILABLE' {
  const norm = String(obsType || '').toLowerCase();
  if (norm === 'measured') return 'MEASURED';
  if (norm === 'forecast') return 'FORECAST';
  if (norm === 'modelled' || norm === 'modeled') return 'MODELLED';
  if (norm === 'unavailable') return 'UNAVAILABLE';
  return 'MODELLED';
}

function getHourFromLabel(point: HourlyPointInput): number | null {
  if (point.timestamp) {
    const match = point.timestamp.match(/T(\d{2}):/);
    if (match) return Number(match[1]);
  }
  if (point.hour_label) {
    const m = point.hour_label.match(/^(\d{2}):/);
    if (m) return Number(m[1]);
  }
  return null;
}

function averagePm25ForHours(
  hourly: HourlyPointInput[],
  startHour: number,
  endHour: number
): number | null {
  const vals: number[] = [];
  for (const pt of hourly) {
    const h = getHourFromLabel(pt);
    if (h !== null && h >= startHour && h <= endHour && pt.pm25 !== null && pt.pm25 !== undefined && Number.isFinite(pt.pm25)) {
      vals.push(Number(pt.pm25));
    }
  }
  if (!vals.length) return null;
  return round2(vals.reduce((a, b) => a + b, 0) / vals.length);
}

export function buildFamilyAirTwin(input: FamilyTwinInput) {
  const evaluatedAt = formatIstTimestamp();
  const profile = input.profile || {};
  const aqi = input.aqi !== null && input.aqi !== undefined && Number.isFinite(input.aqi) ? Number(input.aqi) : null;
  const pm25 = input.pm25 !== null && input.pm25 !== undefined && Number.isFinite(input.pm25) ? Number(input.pm25) : null;
  const hourly = Array.isArray(input.hourly_trends) ? input.hourly_trends : [];
  const dataClass = aqi === null && pm25 === null ? 'UNAVAILABLE' : mapClassification(input.observation_type);
  const dataSource = input.source_attribution || (aqi === null ? 'Telemetry Unavailable' : 'Open-Meteo Atmospheric Chemistry (CAMS/Global)');
  const obsTs = input.observation_timestamp || null;
  const dominant = input.dominant_pollutant || (pm25 !== null ? 'PM2.5' : 'Unavailable');

  const [catEn, catHi] = aqi !== null ? getAqiCategoryBilingual(aqi) : ['Data Unavailable', 'डेटा अनुपलब्ध'];

  const hasVulnerable = Boolean(
    profile.infants ||
      profile.senior_citizens ||
      profile.respiratory_sensitivities ||
      profile.pregnant_members
  );

  // Resolve hourly window PM2.5 strictly from verified Open-Meteo hourly forecast when available
  const morningPm25 = averagePm25ForHours(hourly, 6, 9);
  const middayPm25 = averagePm25ForHours(hourly, 12, 15);
  const eveningPm25 = averagePm25ForHours(hourly, 17, 20);
  const hasHourlyPm25 = morningPm25 !== null && middayPm25 !== null;

  // Determine the cleanest forecast window if hourly data exists
  let cleanestWindow = '12:30 PM – 3:30 PM';
  let cleanestPm25 = middayPm25;
  if (hourly.length >= 6) {
    let bestPt: HourlyPointInput | null = null;
    for (const pt of hourly.slice(0, 24)) {
      if (pt.pm25 !== null && pt.pm25 !== undefined && Number.isFinite(pt.pm25)) {
        if (!bestPt || Number(pt.pm25) < Number(bestPt.pm25)) {
          bestPt = pt;
        }
      }
    }
    if (bestPt?.hour_label) {
      cleanestWindow = `Around ${bestPt.hour_label} (lowest forecasted PM2.5: ${round2(Number(bestPt.pm25))} µg/m³)`;
      cleanestPm25 = round2(Number(bestPt.pm25));
    }
  }

  const budgetMaxInr =
    profile.budget_preference === 'zero'
      ? 0
      : profile.budget_preference === 'under_500'
      ? 500
      : profile.budget_preference === 'under_1000'
      ? 1000
      : profile.budget_preference === 'under_5000'
      ? 5000
      : 15000;

  const slots: RoutineComparisonSlot[] = [];
  const windKmh = input.weather?.wind_speed_kmh ?? null;

  // 1. Exercise / Outdoor Walk Slot
  const exTime = profile.outdoor_exercise_time || 'early_morning';
  const exDuration = Math.max(10, Math.min(180, Number(profile.exercise_duration_mins || 40)));
  if (exTime !== 'none') {
    const isHighRiskEx = aqi !== null && (aqi > 200 || (aqi > 120 && hasVulnerable));
    const currentExPm =
      exTime === 'early_morning'
        ? morningPm25 ?? pm25
        : exTime === 'afternoon'
        ? middayPm25 ?? pm25
        : eveningPm25 ?? pm25;
    // Minute ventilation multiplier V_E = 2.5x (moderate brisk walk/jog average; AirSafe model)
    const veEx = 2.5;
    const curExp =
      currentExPm !== null ? round2(currentExPm * (exDuration / 60) * veEx) : null;

    let recPm: number | null = null;
    let recFactor = 1.0;
    let recTextEn = '';
    let recTextHi = '';
    let changeEn = '';
    let changeHi = '';
    let formulaNote = '';

    if (aqi === null) {
      recTextEn = 'Live telemetry is unavailable; check local visibility and prefer indoor stretching if haze or smoke is visible.';
      recTextHi = 'लाइव डेटा उपलब्ध नहीं है; धुंध या धुआं दिखने पर घर के अंदर हल्की कसरत करें।';
      changeEn = 'Precautionary check until live PM2.5 telemetry returns.';
      changeHi = 'लाइव PM2.5 डेटा आने तक सावधानी बरतें।';
      formulaNote = 'Insufficient PM2.5 telemetry to compute numeric exposure indicator.';
    } else if (isHighRiskEx) {
      // Shift indoors: documented conservative indoor infiltration ratio (0.60 of outdoor ambient for closed room without HEPA; WHO/ISHRAE)
      recPm = currentExPm;
      recFactor = 0.6;
      recTextEn = `Move ${exDuration}-min workout indoors with windows closed (yoga, mobility, or indoor walk).`;
      recTextHi = `${exDuration} मिनट की कसरत खिड़कियां बंद करके घर के अंदर (योग या स्ट्रेचिंग) करें।`;
      changeEn = 'Indoor shift during elevated AQI avoids direct outdoor exertion inhalation.';
      changeHi = 'उच्च AQI में घर के अंदर व्यायाम से बाहरी धुएं का सीधा प्रवेश रुकता है।';
      formulaNote =
        currentExPm !== null
          ? `Current: ${currentExPm} µg/m³ × (${exDuration}/60)h × 2.5 V_E | Recommended (closed indoor room I/O=0.60): ${currentExPm} × 0.60 × (${exDuration}/60)h × 2.5 V_E`
          : 'PM2.5 unavailable; qualitative indoor shift applied.';
    } else if (exTime === 'early_morning' && hasHourlyPm25 && middayPm25 !== null && morningPm25 !== null && middayPm25 < morningPm25) {
      recPm = middayPm25;
      recFactor = 1.0;
      recTextEn = `Reschedule ${exDuration}-min outdoor walk from early morning to midday (${cleanestWindow}) away from arterial roads.`;
      recTextHi = `${exDuration} मिनट की सुबह की सैर को दोपहर (${cleanestWindow}) में शांत पार्क में स्थानांतरित करें।`;
      changeEn = `Uses lower forecasted midday PM2.5 (${middayPm25} vs ${morningPm25} µg/m³ morning).`;
      changeHi = `दोपहर में कम पूर्वानुमानित PM2.5 (${middayPm25} बनाम सुबह ${morningPm25} µg/m³) का लाभ।`;
      formulaNote = `Current (06–09h forecast): ${morningPm25} × (${exDuration}/60) × 2.5 V_E | Recommended (12–15h forecast): ${middayPm25} × (${exDuration}/60) × 2.5 V_E`;
    } else {
      recPm = currentExPm;
      recFactor = 1.0;
      recTextEn = `Keep ${exDuration}-min light outdoor walk on low-traffic interior park paths; avoid brisk sprinting near junctions.`;
      recTextHi = `कम ट्रैफिक वाले पार्क में ${exDuration} मिनट की हल्की सैर जारी रखें; मुख्य चौराहों से दूर रहें।`;
      changeEn = 'Route kept away from direct tailpipe corridors (qualitative micro-environment improvement).';
      changeHi = 'मुख्य ट्रैफिक से दूरी बनाए रखने की सलाह।';
      formulaNote =
        currentExPm !== null
          ? `Baseline: ${currentExPm} × (${exDuration}/60) × 2.5 V_E (no verified hourly reduction assumed when morning/midday delta is absent).`
          : 'PM2.5 unavailable.';
    }

    const recExp = recPm !== null ? round2(recPm * recFactor * (exDuration / 60) * veEx) : null;

    slots.push({
      slot_id: 'twin_exercise',
      label_en: 'Daily Exercise & Walk Window',
      label_hi: 'दैनिक व्यायाम एवं सैर समय',
      time_block: exTime === 'early_morning' ? '06:00 – 07:30' : exTime === 'afternoon' ? '13:00 – 15:00' : '18:00 – 19:30',
      current_routine_en: `${exDuration} min outdoor workout during ${exTime.replace('_', ' ')} window.`,
      current_routine_hi: `${exTime.replace('_', ' ')} के समय ${exDuration} मिनट बाहरी व्यायाम।`,
      recommended_routine_en: recTextEn,
      recommended_routine_hi: recTextHi,
      change_summary_en: changeEn,
      change_summary_hi: changeHi,
      cost_tier: 'FREE',
      estimated_cost_inr: 0,
      cost_label: '₹0 (Free schedule shift)',
      priority: isHighRiskEx ? 'CRITICAL' : aqi !== null && aqi > 100 ? 'HIGH' : 'MODERATE',
      applies_to: profile.senior_citizens ? 'Seniors & Active Adults' : 'Active Household Members',
      current_exposure_ug_h_m3: curExp,
      recommended_exposure_ug_h_m3: recExp,
      exposure_formula: formulaNote,
      evidence_record: {
        rule_id: isHighRiskEx ? 'RULE_TWIN_EX_INDOOR_SHIFT_V1' : 'RULE_TWIN_EX_WINDOW_OPT_V1',
        data_source: dataSource,
        observation_timestamp: obsTs,
        evaluated_at: evaluatedAt,
        relevant_pollutant: 'PM2.5',
        pollutant_value: currentExPm,
        pollutant_unit: 'µg/m³',
        data_classification: hasHourlyPm25 ? 'FORECAST' : dataClass,
        calculation_assumptions:
          'AirSafe concentration-time model E = C × t × V_E with V_E = 2.5x for moderate outdoor walking/exercise; closed-room indoor/outdoor PM2.5 ratio = 0.60 (ISHRAE/WHO conservative estimate when no HEPA purifier is active).',
        reason:
          aqi === null
            ? 'Live AQI/PM2.5 unavailable; precautionary hygiene guidance shown.'
            : `Triggered because city CPCB NAQI is ${aqi} (${catEn})${hasVulnerable ? ' with vulnerable household members' : ''}${windKmh !== null ? ` and surface wind is ${windKmh} km/h` : ''}.`,
        confidence: currentExPm === null ? 'INSUFFICIENT_DATA' : hasHourlyPm25 ? 'MODERATE' : 'LOW',
        limitations:
          'Atmospheric grid data (Open-Meteo) does not measure hyper-local park vs. roadside gradients; exposure indicator is an environmental metric, not a clinical lung dose.',
      },
    });
  }

  // 2. Commute Slot (Work / Primary Transit)
  const commuteMode = profile.commute_mode || 'public_transit';
  const commuteMins = Math.max(10, Math.min(240, Number(profile.commute_duration_mins || 45)));
  const commutePm = morningPm25 ?? pm25;
  if (commuteMode !== 'work_from_home') {
    const modeVe = commuteMode === 'walking_cycling' ? 3.0 : commuteMode === 'two_wheeler' ? 2.2 : 1.5;
    const curCommuteExp = commutePm !== null ? round2(commutePm * (commuteMins / 60) * modeVe) : null;
    const canAffordN95 = budgetMaxInr >= 250;

    let recFactor = 1.0;
    let recEn = '';
    let recHi = '';
    let changeEn = '';
    let changeHi = '';
    let costTier: 'FREE' | 'UNDER_500' | 'MODERATE' = 'FREE';
    let costInr = 0;
    let costLabel = '₹0 (Free)';
    let ruleId = 'RULE_TWIN_COMMUTE_GENERAL_V1';
    let assumption = 'AirSafe E = C × t × V_E without added mechanical filtration.';

    if (commuteMode === 'car') {
      recFactor = 0.35; // Documented SAE cabin recirculation reduction (~65% conservative in-cabin reduction)
      recEn = 'Switch car AC to Cabin Air Recirculation mode in traffic; briefly vent 30s every 40 mins to prevent CO2 buildup.';
      recHi = 'ट्रैफिक में कार एसी को केबिन रीसर्कुलेशन मोड पर रखें; हर 40 मिनट में 30 सेकंड के लिए हल्की हवा आने दें।';
      changeEn = 'In-cabin recirculation reduces roadside PM2.5 infiltration (~65% conservative assumption).';
      changeHi = 'केबिन रीसर्कुलेशन सड़क के धुएं का प्रवेश काफी कम करता है।';
      ruleId = 'RULE_TWIN_CAR_RECIRC_V1';
      assumption = 'SAE cabin air filtration conservative factor 0.35 applied to ambient PM2.5 during recirculation.';
    } else if (commuteMode === 'two_wheeler' || commuteMode === 'walking_cycling' || commuteMode === 'public_transit') {
      if (aqi !== null && aqi > 100 && canAffordN95) {
        recFactor = 0.25; // Conservative real-world fitted N95 penetration factor (75% effective reduction vs 95% lab filter efficiency)
        recEn = `Wear a well-fitted BIS/NIOSH-certified N95/FFP2 respirator during your ${commuteMins}-min ${commuteMode.replace('_', ' ')} commute; replace cloth masks.`;
        recHi = `${commuteMins} मिनट के सफर में अच्छी फिटिंग वाला प्रमाणित N95/FFP2 मास्क पहनें; सूती रुमाल पर्याप्त नहीं है।`;
        changeEn = 'Properly sealed N95 respirator reduces inhaled PM2.5 (conservative 75% real-world fit factor applied).';
        changeHi = 'प्रमाणित N95 मास्क सड़क के PM2.5 कणों से प्रभावी सुरक्षा देता है।';
        costTier = 'UNDER_500';
        costInr = 250;
        costLabel = '₹150–₹300 (Reusable N95)';
        ruleId = 'RULE_TWIN_COMMUTE_N95_V1';
        assumption = 'Conservative 0.25 penetration factor (75% real-world field effectiveness for properly fitted N95/FFP2; lab rating is 95%).';
      } else {
        recFactor = 1.0;
        recEn = 'Prefer interior/less congested streets, keep distance behind heavy diesel vehicles, and consider AC metro/bus on poor AQI days.';
        recHi = 'भारी डीजल वाहनों के ठीक पीछे न चलें; खराब AQI के दिनों में एसी मेट्रो या बस को प्राथमिकता दें।';
        changeEn = 'Zero-cost route & spacing discipline (qualitative improvement; no unverified numeric reduction claimed).';
        changeHi = 'शून्य-लागत सुरक्षित दूरी और मार्ग चयन।';
        ruleId = 'RULE_TWIN_COMMUTE_ZERO_COST_V1';
      }
    }

    const recCommuteExp = commutePm !== null ? round2(commutePm * recFactor * (commuteMins / 60) * modeVe) : null;

    slots.push({
      slot_id: 'twin_commute',
      label_en: 'Daily Commute Protection',
      label_hi: 'दैनिक यात्रा सुरक्षा',
      time_block: profile.work_timings || '08:30 – 09:30 & 18:00 – 19:00',
      current_routine_en: `${commuteMins} min daily ${commuteMode.replace('_', ' ')} travel without structured particulate protection.`,
      current_routine_hi: `बिना विशेष सुरक्षा के ${commuteMins} मिनट ${commuteMode.replace('_', ' ')} यात्रा।`,
      recommended_routine_en: recEn,
      recommended_routine_hi: recHi,
      change_summary_en: changeEn,
      change_summary_hi: changeHi,
      cost_tier: costTier,
      estimated_cost_inr: costInr,
      cost_label: costLabel,
      priority: commuteMode === 'two_wheeler' && aqi !== null && aqi > 150 ? 'CRITICAL' : 'HIGH',
      applies_to: 'Commuting Adults',
      current_exposure_ug_h_m3: curCommuteExp,
      recommended_exposure_ug_h_m3: recCommuteExp,
      exposure_formula:
        commutePm !== null
          ? `Current: ${commutePm} × (${commuteMins}/60) × ${modeVe} V_E | Recommended: factor ${recFactor} applied`
          : 'Insufficient PM2.5 telemetry to compute numeric commute exposure.',
      evidence_record: {
        rule_id: ruleId,
        data_source: dataSource,
        observation_timestamp: obsTs,
        evaluated_at: evaluatedAt,
        relevant_pollutant: dominant === 'None' ? 'PM2.5' : dominant,
        pollutant_value: commutePm,
        pollutant_unit: 'µg/m³',
        data_classification: hasHourlyPm25 ? 'FORECAST' : dataClass,
        calculation_assumptions: assumption,
        reason: `Household commutes via ${commuteMode.replace('_', ' ')} (${commuteMins} mins) under ${aqi !== null ? `AQI ${aqi} (${catEn})` : 'unavailable live telemetry'} and budget tier '${profile.budget_preference || 'under_500'}'.`,
        confidence: commutePm === null ? 'INSUFFICIENT_DATA' : 'MODERATE',
        limitations:
          'Roadside tailpipe concentrations can exceed city-grid modelled PM2.5; N95 protection depends strictly on airtight facial seal.',
      },
    });
  }

  // 3. School Commute & Playground Slot (if school_children)
  if (profile.school_children) {
    const schoolPm = morningPm25 ?? pm25;
    const schoolMins = 30;
    const curSchoolExp = schoolPm !== null ? round2(schoolPm * (schoolMins / 60) * 2.0) : null;
    const usePediatricN95 = aqi !== null && aqi > 150 && budgetMaxInr >= 200;
    const recSchoolExp =
      schoolPm !== null ? round2(schoolPm * (usePediatricN95 ? 0.3 : 1.0) * (schoolMins / 60) * 2.0) : null;

    slots.push({
      slot_id: 'twin_school',
      label_en: 'School Transit & Outdoor Play',
      label_hi: 'स्कूल यात्रा एवं बाहरी खेल',
      time_block: profile.school_timings || '07:30 – 14:30',
      current_routine_en: 'Standard school van/auto transit and morning outdoor assembly/PT.',
      current_routine_hi: 'सामान्य स्कूल वैन/ऑटो यात्रा और सुबह बाहरी पीटी।',
      recommended_routine_en:
        usePediatricN95
          ? 'Use child-sized pediatric N95 mask in open school autos/vans; request indoor substitution for morning PT when AQI > 200.'
          : 'Prefer shaded/away-from-road waiting areas during school pickup; keep outdoor sports in midday rather than early morning smog.',
      recommended_routine_hi:
        usePediatricN95
          ? 'खुले स्कूल ऑटो/वैन में बच्चों का N95 मास्क पहनाएं; AQI > 200 होने पर सुबह की पीटी घर के अंदर करने का अनुरोध करें।'
          : 'स्कूल पिकअप के समय मुख्य सड़क से दूर प्रतीक्षा करें और सुबह की धुंध में भारी खेल से बचें।',
      change_summary_en: usePediatricN95
        ? 'Pediatric respirator shielding during high-AQI morning school corridor transit.'
        : 'Zero-cost pickup positioning & midday play prioritization.',
      change_summary_hi: usePediatricN95
        ? 'उच्च AQI में बच्चों के लिए N95 मास्क सुरक्षा।'
        : 'शून्य-लागत सुरक्षित प्रतीक्षा एवं दोपहर खेल समय।',
      cost_tier: usePediatricN95 ? 'UNDER_500' : 'FREE',
      estimated_cost_inr: usePediatricN95 ? 200 : 0,
      cost_label: usePediatricN95 ? '₹150–₹250 (Pediatric N95)' : '₹0 (Free)',
      priority: aqi !== null && aqi > 200 ? 'CRITICAL' : 'HIGH',
      applies_to: 'School Children',
      current_exposure_ug_h_m3: curSchoolExp,
      recommended_exposure_ug_h_m3: recSchoolExp,
      exposure_formula:
        schoolPm !== null
          ? `30-min school transit at ${schoolPm} µg/m³ × 2.0 V_E${usePediatricN95 ? ' (conservative 0.30 pediatric mask factor)' : ' (qualitative route shift)'}`
          : 'Insufficient PM2.5 telemetry.',
      evidence_record: {
        rule_id: 'RULE_TWIN_SCHOOL_PEDIATRIC_V1',
        data_source: dataSource,
        observation_timestamp: obsTs,
        evaluated_at: evaluatedAt,
        relevant_pollutant: 'PM2.5',
        pollutant_value: schoolPm,
        pollutant_unit: 'µg/m³',
        data_classification: hasHourlyPm25 ? 'FORECAST' : dataClass,
        calculation_assumptions:
          '30-min morning transit duration at V_E = 2.0; pediatric N95 conservative real-world penetration factor = 0.30 (AIIMS pediatric exposure guidance).',
        reason: 'Household includes school-going children traveling during morning inversion/rush hours.',
        confidence: schoolPm === null ? 'INSUFFICIENT_DATA' : 'MODERATE',
        limitations: 'Adult masks do not seal on children; individual school ventilation practices are not directly monitored.',
      },
    });
  }

  // 4. Household Window Ventilation Slot
  const ventHabit = profile.ventilation_habits || 'afternoon_ventilation';
  const needsVentShift = ventHabit === 'morning_ventilation' || ventHabit === 'always_open' || ventHabit === 'closed_windows';
  slots.push({
    slot_id: 'twin_ventilation',
    label_en: 'Home Window Ventilation Timing',
    label_hi: 'घर की खिड़की वेंटिलेशन समय',
    time_block: '12:30 – 15:00 (Solar Convective Window)',
    current_routine_en:
      ventHabit === 'morning_ventilation'
        ? 'Windows opened early morning (06:00–08:30) during ground inversion.'
        : ventHabit === 'always_open'
        ? 'Windows kept continuously open through peak morning and evening traffic.'
        : ventHabit === 'closed_windows'
        ? 'Windows permanently shut all day (elevates indoor CO2 buildup).'
        : 'Windows ventilated during midday solar dispersion window.',
    current_routine_hi:
      ventHabit === 'morning_ventilation'
        ? 'सुबह 6–8:30 बजे धुंध के समय खिड़कियां खुली रखना।'
        : ventHabit === 'always_open'
        ? 'ट्रैफिक घंटों में भी खिड़कियां लगातार खुली रखना।'
        : ventHabit === 'closed_windows'
        ? 'पूरे दिन खिड़कियां बंद रखना (CO2 बढ़ने का जोखिम)।'
        : 'दोपहर में वेंटिलेशन करना।',
    recommended_routine_en:
      aqi !== null && aqi > 300
        ? 'Keep exterior windows sealed; use brief 10-minute midday interior door airing only and seal door-bottom gaps.'
        : `Cross-ventilate for 20–30 minutes during ${cleanestWindow}; keep street-facing windows shut during 06:00–09:00 and 18:30–21:30.`,
    recommended_routine_hi:
      aqi !== null && aqi > 300
        ? 'बाहरी खिड़कियां बंद रखें; दोपहर में केवल 10 मिनट के लिए हल्का वेंटिलेशन करें।'
        : `${cleanestWindow} के दौरान 20–30 मिनट क्रॉस-वेंटिलेशन करें; सुबह 6–9 और शाम 6:30–9:30 बजे खिड़कियां बंद रखें।`,
    change_summary_en: needsVentShift
      ? 'Aligns home air exchange with highest planetary boundary layer dispersion and avoids CO2 stagnation.'
      : 'Good habit maintained; verify windows stay closed during evening rush.',
    change_summary_hi: needsVentShift
      ? 'दोपहर के स्वच्छ समय में वेंटिलेशन से धुंध और CO2 दोनों नियंत्रित रहते हैं।'
      : 'अच्छी आदत जारी रखें।',
    cost_tier: 'FREE',
    estimated_cost_inr: 0,
    cost_label: '₹0 (Free behavioral shift)',
    priority: needsVentShift ? 'HIGH' : 'LOW',
    applies_to: 'Whole Household',
    current_exposure_ug_h_m3: null,
    recommended_exposure_ug_h_m3: null,
    exposure_formula: 'Qualitative indoor-outdoor air-exchange optimization (requires physical indoor CO2/PM2.5 monitor for exact indoor concentration).',
    evidence_record: {
      rule_id: 'RULE_TWIN_VENT_SOLAR_MIXING_V1',
      data_source: `${dataSource} + CPCB Boundary Layer Dispersion Principles`,
      observation_timestamp: obsTs,
      evaluated_at: evaluatedAt,
      relevant_pollutant: 'PM2.5 / Indoor CO2',
      pollutant_value: middayPm25 ?? pm25,
      pollutant_unit: 'µg/m³',
      data_classification: hasHourlyPm25 ? 'FORECAST' : dataClass,
      calculation_assumptions:
        'Midday solar heating raises the convective mixing layer, reducing near-surface particulate accumulation compared to nocturnal radiation inversions (ISHRAE 10001).',
      reason: `User ventilation habit is '${ventHabit.replace('_', ' ')}'${hasHourlyPm25 && morningPm25 && middayPm25 ? ` (forecasted morning PM2.5 ${morningPm25} vs midday ${middayPm25} µg/m³)` : ''}.`,
      confidence: hasHourlyPm25 ? 'MODERATE' : 'LOW',
      limitations: 'Dust storms or nearby afternoon waste burning override typical diurnal dispersion patterns; check local visibility before opening windows.',
    },
  });

  // 5. Kitchen Cooking & Indoor Combustion Slot
  const cookStyle = profile.cooking_style || 'lpg_exhaust';
  const hasIndoorSmoke = cookStyle !== 'lpg_exhaust' || Boolean(profile.incense_or_coils);
  slots.push({
    slot_id: 'twin_cooking_indoor',
    label_en: 'Cooking Fumes & Indoor Sources',
    label_hi: 'रसोई का धुआं एवं घरेलू स्रोत',
    time_block: '08:00 – 09:00 & 19:30 – 21:00',
    current_routine_en: `${cookStyle === 'chulha_solid_fuel' ? 'Solid-fuel / chulha cooking' : cookStyle === 'lpg_no_exhaust' ? 'LPG cooking without active exhaust fan' : 'LPG cooking with exhaust fan'}${profile.incense_or_coils ? ' + daily incense/mosquito coils' : ''}.`,
    current_routine_hi: `${cookStyle === 'chulha_solid_fuel' ? 'चूल्हा/ठोस ईंधन पर खाना पकाना' : cookStyle === 'lpg_no_exhaust' ? 'बिना एग्जॉस्ट फैन के LPG रसोई' : 'एग्जॉस्ट के साथ LPG रसोई'}${profile.incense_or_coils ? ' + दैनिक अगरबत्ती/मच्छर कॉइल' : ''}।`,
    recommended_routine_en:
      cookStyle === 'chulha_solid_fuel'
        ? 'Establish immediate cross-draft during cooking, isolate sleeping rooms, and prioritize clean fuel transition (LPG/induction).'
        : `Close kitchen door to bedrooms during tadka/frying, run exhaust/cross-window for 10 mins post-cooking${profile.incense_or_coils ? ', and switch mosquito coils to electric racket/mesh screens' : ''}.`,
    recommended_routine_hi:
      cookStyle === 'chulha_solid_fuel'
        ? 'खाना पकाते समय तुरंत क्रॉस-वेंटिलेशन रखें, शयनकक्ष का दरवाजा बंद रखें और LPG/इंडक्शन को प्राथमिकता दें।'
        : `तड़के के दौरान रसोई का दरवाजा बंद रखें और 10 मिनट तक एग्जॉस्ट चलाएं${profile.incense_or_coils ? ', तथा मच्छर कॉइल की जगह इलेक्ट्रिक बैट/जाली अपनाएं' : ''}।`,
    change_summary_en: hasIndoorSmoke
      ? 'Directly eliminates primary indoor PM2.5 & PAH combustion spikes without expensive equipment.'
      : 'Maintains clean kitchen extraction and wet-mopping floor hygiene.',
    change_summary_hi: hasIndoorSmoke
      ? 'बिना महंगे उपकरण के घर के अंदर PM2.5 धुएं के मुख्य स्रोतों को रोकता है।'
      : 'स्वच्छ रसोई निकासी और गीला पोछा नियम जारी रखें।',
    cost_tier: profile.incense_or_coils && budgetMaxInr >= 300 ? 'UNDER_500' : 'FREE',
    estimated_cost_inr: profile.incense_or_coils && budgetMaxInr >= 300 ? 300 : 0,
    cost_label: profile.incense_or_coils && budgetMaxInr >= 300 ? '₹250–₹350 (Electric bat/screen)' : '₹0 (Free)',
    priority: cookStyle === 'chulha_solid_fuel' ? 'CRITICAL' : hasIndoorSmoke ? 'HIGH' : 'MODERATE',
    applies_to: 'Kitchen & Bedrooms',
    current_exposure_ug_h_m3: null,
    recommended_exposure_ug_h_m3: null,
    exposure_formula: 'Qualitative indoor source control (exact indoor PM2.5 reduction requires an indoor particle sensor; PRANVYRA does not fabricate unmeasured indoor µg/m³ values).',
    evidence_record: {
      rule_id: 'RULE_TWIN_INDOOR_SOURCE_CTRL_V1',
      data_source: 'CSIR-NEERI Indian Kitchen Air Dynamics & WHO Household Fuel Combustion Guidelines',
      observation_timestamp: obsTs,
      evaluated_at: evaluatedAt,
      relevant_pollutant: 'Indoor PM2.5 / CO / PAHs',
      pollutant_value: null,
      pollutant_unit: 'µg/m³',
      data_classification: 'QUALITATIVE',
      calculation_assumptions:
        'User-reported cooking fuel, exhaust status, and coil/incense habits determine source-control priority; no synthetic indoor PM2.5 number is fabricated.',
      reason: `Configured cooking style is '${cookStyle}' and incense/mosquito coils = ${Boolean(profile.incense_or_coils)}.`,
      confidence: 'HIGH',
      limitations: 'Connect an indoor PM2.5/CO2 monitor in the Indoor Air Audit tab to quantify actual kitchen concentration peaks.',
    },
  });

  // Aggregate Before vs After Exposure Comparison (strictly from slots with verified PM2.5 data)
  const quantifiedSlots = slots.filter(
    (s) => s.current_exposure_ug_h_m3 !== null && s.recommended_exposure_ug_h_m3 !== null
  );

  let impactComparison: Record<string, unknown>;
  if (pm25 === null || quantifiedSlots.length === 0) {
    impactComparison = {
      calculation_status: 'INSUFFICIENT_DATA',
      insufficient_data_reason:
        pm25 === null
          ? 'Live PM2.5 telemetry is currently unavailable for this location. Exposure indicators require verified PM2.5 concentration data and are never fabricated.'
          : 'No outdoor timed activities (exercise/commute/school) were selected for quantitative concentration-time comparison. Qualitative indoor and ventilation improvements still apply.',
      data_basis: 'UNAVAILABLE',
      current_daily_exposure_ug_h_m3: null,
      recommended_daily_exposure_ug_h_m3: null,
      delta_ug_h_m3: null,
      delta_percent: null,
      activities: [],
      formula_used: 'AirSafe Concentration-Time Model: E = Σ [C_pm25 × (minutes / 60) × V_E × protection_factor]',
      limitations: 'Environmental exposure indicator only — not an internal biological dose or clinical health outcome.',
    };
  } else {
    const currentTotal = round2(
      quantifiedSlots.reduce((acc, s) => acc + Number(s.current_exposure_ug_h_m3 || 0), 0)
    );
    const recommendedTotal = round2(
      quantifiedSlots.reduce((acc, s) => acc + Number(s.recommended_exposure_ug_h_m3 || 0), 0)
    );
    const delta = round2(currentTotal - recommendedTotal);
    const deltaPct = currentTotal > 0 ? round2((delta / currentTotal) * 100) : 0;

    impactComparison = {
      calculation_status: 'COMPUTED',
      insufficient_data_reason: null,
      data_basis: hasHourlyPm25 ? 'LIVE_HOURLY_FORECAST_PM25' : 'CURRENT_MODELLED_PM25_ONLY',
      current_daily_exposure_ug_h_m3: currentTotal,
      recommended_daily_exposure_ug_h_m3: recommendedTotal,
      delta_ug_h_m3: delta,
      delta_percent: deltaPct,
      activities: quantifiedSlots.map((s) => ({
        slot_id: s.slot_id,
        label: s.label_en,
        current_exposure: s.current_exposure_ug_h_m3,
        recommended_exposure: s.recommended_exposure_ug_h_m3,
        formula: s.exposure_formula,
        rule_id: s.evidence_record.rule_id,
      })),
      formula_used: 'AirSafe Concentration-Time Model: E = Σ [C_pm25 × (minutes / 60) × V_E × protection_factor]',
      limitations:
        'Modeled environmental exposure indicator based on Open-Meteo grid PM2.5 and documented conservative mitigation factors (N95 field factor 0.25, car recirculation 0.35, closed indoor I/O 0.60). Not a guaranteed clinical health outcome.',
    };
  }

  const freeCount = slots.filter((s) => s.cost_tier === 'FREE').length;
  const lowCostCount = slots.filter((s) => s.cost_tier === 'UNDER_500').length;
  const estimatedOneTimeCostInr = slots.reduce((acc, s) => acc + s.estimated_cost_inr, 0);

  return {
    city: input.city,
    current_aqi: aqi,
    category: catEn,
    category_hi: catHi,
    pm25_ugm3: pm25,
    data_classification: dataClass,
    data_source: dataSource,
    observation_timestamp: obsTs,
    evaluated_at: evaluatedAt,
    generated_at: utcNowIso(),
    cleanest_window: cleanestWindow,
    cleanest_window_pm25: cleanestPm25,
    budget_summary: {
      free_actions_count: freeCount,
      low_cost_actions_count: lowCostCount,
      estimated_one_time_cost_inr: estimatedOneTimeCostInr,
      budget_tier_selected: profile.budget_preference || 'under_500',
    },
    household_summary_en:
      aqi !== null
        ? `Family Air Twin built ${slots.length} pollution-aware routine recommendations (${freeCount} free) for ${input.city} at CPCB NAQI ${aqi} (${catEn}).`
        : `Family Air Twin built ${slots.length} precautionary household recommendations (${freeCount} free) for ${input.city} while live telemetry is unavailable.`,
    household_summary_hi:
      aqi !== null
        ? `फैमिली एयर ट्विन ने ${input.city} (AQI ${aqi}, ${catHi}) के लिए ${slots.length} दिनचर्या सुझाव (${freeCount} निःशुल्क) तैयार किए हैं।`
        : `लाइव डेटा उपलब्ध न होने पर ${input.city} के लिए ${slots.length} सावधानी-आधारित पारिवारिक सुझाव तैयार किए गए हैं।`,
    routine_comparison: slots,
    impact_comparison: impactComparison,
    medical_disclaimer:
      'PRANVYRA provides evidence-backed environmental exposure mitigation guidance, not clinical diagnosis or medical treatment.',
  };
}
