import { GoogleGenAI, Type } from '@google/genai';
import { settings } from '../config.ts';
import {
  LocationResolutionError,
  fetchLiveAirQualityData,
  fetchLiveAirQualityForecast,
  geocodeIndianCity,
} from './openMeteo.ts';
import { calculateSustainabilityImpact } from './impactCalculator.ts';
import { fetchLiveWeatherIntelligence } from './weatherService.ts';

const hasAny = (text: string, words: string[]) => words.some((w) => text.includes(w));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = settings.GEMINI_API_KEY.trim();
  if (!apiKey || apiKey.length < 10) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeUserPrompt(raw: string): string {
  return String(raw || '')
    .replace(/```/g, '')
    .slice(0, 1200)
    .trim();
}

const COPILOT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    summary: {
      type: Type.STRING,
      description: 'Concise 1-2 sentence explanation strictly grounded in the verified tool data provided.',
    },
    language: {
      type: Type.STRING,
      description: 'Response language code: en or hi.',
    },
    recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 to 4 practical, budget-aware household environmental recommendations.',
    },
    cited_rule_ids: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Rule identifiers referenced from the provided Family Air Twin or Evidence Ledger context, if any.',
    },
    explanation: {
      type: Type.STRING,
      description: 'Clear explanation of why these actions matter based only on verified pollutants, weather, and household context.',
    },
    confidence_and_limitations: {
      type: Type.STRING,
      description: 'Honest statement of data provenance (modelled vs measured), freshness, and non-medical scope.',
    },
    sources: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Verified data sources and standards cited from the tool payload.',
    },
  },
  required: [
    'summary',
    'language',
    'recommendations',
    'explanation',
    'confidence_and_limitations',
    'sources',
  ],
};

export interface VerifiedCopilotValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateCopilotGroundedOutput(
  parsed: Record<string, unknown>,
  verifiedAqi: number | null
): VerifiedCopilotValidationResult {
  const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
  const explanation = typeof parsed.explanation === 'string' ? parsed.explanation.trim() : '';
  const recommendations = Array.isArray(parsed.recommendations)
    ? parsed.recommendations.map(String).filter((s) => s.trim().length > 0)
    : [];

  if (!summary || recommendations.length === 0 || !explanation) {
    return { valid: false, reason: 'Incomplete structured JSON response fields.' };
  }

  const combined = `${summary} ${explanation} ${recommendations.join(' ')}`;

  // Guard 1: Never allow clinical medical diagnosis or prescription claims
  if (/\b(diagnose|prescription|prescribe|cure asthma|stop taking your inhaler|medical diagnosis)\b/i.test(combined)) {
    return { valid: false, reason: 'Blocked disallowed clinical medical claim.' };
  }

  // Guard 2: If verified AQI is unavailable (null), never allow Gemini to invent a numeric AQI reading
  if (verifiedAqi === null && /\bAQI\s*(?:is|at|of|:)?\s*\d{2,3}\b/i.test(summary)) {
    return { valid: false, reason: 'Blocked fabricated numeric AQI while live telemetry is unavailable.' };
  }

  // Guard 3: Never allow claiming Open-Meteo modelled data is measured CPCB ground station telemetry
  if (/measured directly by CPCB station/i.test(combined)) {
    return { valid: false, reason: 'Blocked inaccurate measured-CPCB attribution.' };
  }

  return { valid: true };
}

export async function executeToolInternally(
  toolName: string,
  args: Record<string, unknown>,
  context: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const locationStr = String(args.location || context.location || 'Bhubaneswar');

  try {
    if (toolName === 'get_air_quality') {
      const coords = await geocodeIndianCity(locationStr);
      const data = await fetchLiveAirQualityData(coords.lat, coords.lon, coords.name);
      return {
        status: data.status,
        location: coords.name,
        aqi: data.naqi.aqi,
        category: data.naqi.category,
        dominant_pollutant: data.naqi.dominant_pollutant,
        pm25: data.pollutants.pm25,
        pm10: data.pollutants.pm10,
        no2: data.pollutants.no2,
        o3: data.pollutants.o3,
        temperature_c: data.weather.temperature_c,
        humidity: data.weather.relative_humidity,
        wind_kmh: data.weather.wind_speed_kmh,
        provenance: data.provenance,
        observation_type: data.observation_type,
        observation_timestamp: data.observation_timestamp,
        freshness_status: data.freshness_status,
        warnings: data.warnings || [],
      };
    }

    if (['get_weather', 'get_current_weather', 'get_weather_for_location'].includes(toolName)) {
      const coords = await geocodeIndianCity(locationStr);
      const wData = await fetchLiveWeatherIntelligence(coords.lat, coords.lon, coords.name);
      const cur = wData.current as Record<string, unknown> | null;
      if (!cur) {
        return {
          status: 'unavailable',
          location: coords.name,
          error: wData.error_detail || 'Weather provider unreachable',
          air_quality_interaction: wData.weather_air_quality_interaction_en,
          provenance: wData.provenance,
        };
      }
      return {
        status: wData.status,
        location: coords.name,
        temperature_c: cur.temperature_c,
        apparent_temperature_c: cur.apparent_temperature_c,
        humidity: cur.relative_humidity,
        wind_kmh: cur.wind_speed_kmh,
        wind_direction_deg: cur.wind_direction_deg,
        weather_condition: cur.weather_condition,
        weather_condition_hi: cur.weather_condition_hi,
        weather_code: cur.weather_code,
        precipitation_mm: cur.precipitation_mm,
        precipitation_probability: cur.precipitation_probability,
        temp_min_c: cur.temp_min_c,
        temp_max_c: cur.temp_max_c,
        sunrise: cur.sunrise,
        sunset: cur.sunset,
        air_quality_interaction: wData.weather_air_quality_interaction_en,
        provenance: wData.provenance,
      };
    }

    if (toolName === 'get_hourly_weather') {
      const coords = await geocodeIndianCity(locationStr);
      const wData = await fetchLiveWeatherIntelligence(coords.lat, coords.lon, coords.name);
      return {
        status: wData.status,
        location: coords.name,
        hourly: ((wData.hourly_forecast as unknown[]) || []).slice(0, 12),
        provenance: wData.provenance,
      };
    }

    if (toolName === 'get_weather_forecast') {
      const coords = await geocodeIndianCity(locationStr);
      const wData = await fetchLiveWeatherIntelligence(coords.lat, coords.lon, coords.name);
      return {
        status: wData.status,
        location: coords.name,
        daily_outlook: wData.daily_forecast || [],
        provenance: wData.provenance,
      };
    }

    if (toolName === 'get_forecast') {
      const coords = await geocodeIndianCity(locationStr);
      const forecast = await fetchLiveAirQualityForecast(coords.lat, coords.lon, coords.name);
      return {
        status: forecast.status,
        location: coords.name,
        daily_summary: (forecast.daily_projections || []).slice(0, 3),
        forecast_provenance: forecast.forecast_provenance,
        warnings: forecast.warnings || [],
      };
    }

    if (toolName === 'calculate_green_impact') {
      const act = String(args.action || 'public_transit');
      const dist = Number(args.distance_km ?? 12.0);
      return calculateSustainabilityImpact(act, 5, dist);
    }

    if (toolName === 'assess_indoor_air') {
      return {
        room: String(args.room || 'living_room'),
        tier: String(args.budget_tier || 'under_500'),
        free_mitigations: [
          'Wet mop floors instead of dry sweeping to keep settled PM2.5 from re-suspending',
          'Cross-ventilate during afternoon (1 PM - 4 PM) when atmospheric inversion lifts',
        ],
        under_500_mitigations: [
          'Install brush or silicone door bottom sweeps to block street dust infiltration',
          'Use kitchen exhaust consistently during mustard-oil tadka cooking',
        ],
        crucial_note: 'Houseplants do not mechanically capture PM2.5 particulate matter.',
      };
    }

    if (toolName === 'generate_community_advisory') {
      const loc = String(args.locality || 'Local Neighborhood');
      const con = String(args.concern || 'Smog');
      return {
        advisory: `*COMMUNITY CLEAN AIR ALERT: ${loc.toUpperCase()}*\nDear Residents, AQI has reached elevated levels today due to ${con}. Please avoid open leaf burning and wear N95 masks during early morning walks.`,
      };
    }

    if (toolName === 'generate_daily_routine') {
      return {
        city: locationStr,
        aqi: context.aqi ?? null,
        optimal_window: '1:00 PM – 3:45 PM',
        early_morning_smog_warning: 'Nocturnal surface inversion between 6:00 AM and 8:30 AM',
        evening_rush_hour_warning: 'NO2 and PM2.5 tailpipe surge between 5:30 PM and 8:00 PM',
        indoor_recovery_hours: 'After 8:30 PM with doors and windows closed',
      };
    }

    if (toolName === 'get_family_profile') {
      const prof = (context.profile as Record<string, unknown>) || {};
      const hasVulnerable = Boolean(
        prof.infants || prof.senior_citizens || prof.respiratory_sensitivities || prof.pregnant_members
      );
      return {
        profile_active: Object.keys(prof).length > 0,
        has_vulnerable_members: hasVulnerable,
        infants: Boolean(prof.infants),
        school_children: Boolean(prof.school_children),
        senior_citizens: Boolean(prof.senior_citizens),
        respiratory_sensitivities: Boolean(prof.respiratory_sensitivities),
        pregnant_members: Boolean(prof.pregnant_members),
        commute_mode: prof.commute_mode || (prof.two_wheeler_commute ? 'two_wheeler' : 'unspecified'),
        cooking_style: prof.cooking_style || 'unspecified',
        ventilation_habits: prof.ventilation_habits || 'unspecified',
        budget_preference: prof.budget_preference || 'under_500',
      };
    }

    if (toolName === 'compare_routes') {
      return {
        origin: String(args.origin || locationStr),
        destination: String(args.destination || 'Destination'),
        mode: String(args.mode || 'WALKING'),
        has_sufficient_coverage: false,
        recommendation:
          'Insufficient environmental coverage: live corridor routing and per-waypoint station telemetry are not connected.',
      };
    }

    if (toolName === 'calculate_activity_exposure') {
      const activity = String(args.activity || 'WALKING');
      const duration = Number(args.duration_minutes ?? 30);
      const pm25 = args.pm25 !== undefined && args.pm25 !== null ? Number(args.pm25) : null;
      if (pm25 === null || !Number.isFinite(pm25)) {
        return {
          status: 'insufficient_data',
          activity,
          duration_minutes: duration,
          message: 'Live PM2.5 is unavailable; numeric exposure indicator cannot be computed.',
        };
      }
      const mult = activity === 'WALKING' ? 2.2 : activity === 'RUNNING' ? 4.8 : 3.5;
      const raw = Math.round(pm25 * (duration / 60.0) * 100) / 100;
      const adj = Math.round(raw * mult * 100) / 100;
      return {
        activity,
        duration_minutes: duration,
        concentration_time_indicator_ug_h_m3: raw,
        activity_adjusted_indicator: adj,
        optimal_alternative_window:
          '12:30 PM - 3:30 PM (Midday solar convective dispersion window)',
      };
    }
  } catch (err) {
    if (err instanceof LocationResolutionError || err instanceof Error) {
      return {
        status: 'unavailable',
        location: locationStr,
        error: err.message,
        provenance: 'UNAVAILABLE (Location could not be resolved)',
      };
    }
  }
  return { status: 'ok' };
}

export function buildExpertDynamicResponse(
  prompt: string,
  language: string,
  context: Record<string, unknown>,
  toolResults: Record<string, Record<string, unknown>>,
  fallbackReason = 'Gemini API key is not configured or upstream model was unavailable.'
) {
  const pLower = (prompt || '').toLowerCase();
  const aqiData = toolResults.get_air_quality || {};
  const aqiVal =
    aqiData.aqi !== undefined && aqiData.aqi !== null
      ? Number(aqiData.aqi)
      : context.aqi !== undefined && context.aqi !== null
      ? Number(context.aqi)
      : null;
  const cat = String(aqiData.category || (aqiVal === null ? 'Data Unavailable' : 'Moderate'));
  const loc = String(aqiData.location || context.location || 'Selected Location');
  const isHindi = ['hi', 'hindi'].includes(language.toLowerCase());
  const aqiLabel = aqiVal !== null ? String(aqiVal) : 'Unavailable';

  const twinSummary = context.twin_summary as Record<string, unknown> | undefined;
  const evidenceRules = Array.isArray(context.evidence_rules)
    ? (context.evidence_rules as Array<Record<string, unknown>>)
    : [];
  const citedRuleIds = evidenceRules
    .map((r) => String(r.rule_id || ''))
    .filter(Boolean)
    .slice(0, 4);

  let summary = '';
  let recs: string[] = [];
  let explanation = '';

  if (hasAny(pLower, ['explain', 'why', 'rule', 'evidence', 'twin', 'plan', 'routine', 'family'])) {
    const prof = (context.profile as Record<string, unknown>) || {};
    const activeGroups: string[] = [];
    if (prof.infants) activeGroups.push('infants');
    if (prof.school_children) activeGroups.push('school children');
    if (prof.senior_citizens) activeGroups.push('senior citizens');
    if (prof.respiratory_sensitivities) activeGroups.push('respiratory-sensitive members');
    if (prof.pregnant_members) activeGroups.push('pregnant members');

    const groupText = activeGroups.length ? `tailored for ${activeGroups.join(', ')}` : 'for your household profile';
    summary = isHindi
      ? `${loc} में वर्तमान CPCB NAQI ${aqiLabel} (${cat}) के आधार पर आपकी पारिवारिक योजना तैयार की गई है।`
      : `Your household recommendations for ${loc} are grounded in CPCB NAQI ${aqiLabel} (${cat}, ${String(aqiData.observation_type || 'modelled')}) and ${groupText}.`;

    if (evidenceRules.length > 0) {
      recs = evidenceRules.slice(0, 4).map((r) => {
        const title = String(r.title || r.rule_id || 'Household Action');
        const why = String(r.reason || r.change_summary || '');
        return `${title} [${String(r.rule_id || 'CPCB_RULE')}]: ${why}`;
      });
    } else {
      recs = isHindi
        ? [
            '₹0 (निःशुल्क): सुबह की धुंध (6–9 बजे) में खिड़कियां बंद रखें और दोपहर 12:30–3:30 के बीच वेंटिलेशन करें।',
            '₹0 (निःशुल्क): सूखे झाड़ू की जगह गीला पोछा लगाएं ताकि फर्श की PM2.5 धूल दोबारा हवा में न उड़े।',
            '₹150–₹300: दोपहिया या स्कूल ऑटो यात्रा के दौरान प्रमाणित N95 मास्क का उपयोग करें।',
          ]
        : [
            '₹0 (Free): Keep exterior windows closed during morning thermal inversion (06:00–09:00) and cross-ventilate midday (12:30–15:30).',
            '₹0 (Free): Replace dry broom sweeping with wet microfiber mopping to prevent settled PM2.5 resuspension.',
            '₹150–₹300: Use a well-fitted N95/FFP2 respirator during open two-wheeler or school auto commutes.',
          ];
    }

    const twinNote = twinSummary?.delta_percent !== null && twinSummary?.delta_percent !== undefined
      ? ` Based on the documented AirSafe concentration-time model, adopting the recommended routine shifts estimated outdoor exposure by ${twinSummary.delta_percent}% (${twinSummary.current_daily_exposure_ug_h_m3} → ${twinSummary.recommended_daily_exposure_ug_h_m3} µg·h/m³).`
      : '';

    explanation = isHindi
      ? `यह सलाह सत्यापित वायु गुणवत्ता डेटा (${String(aqiData.provenance || 'CPCB नियम')}) और आपके परिवार के शेड्यूल के आधार पर दी गई है। यह चिकित्सकीय निदान नहीं है।`
      : `Every recommendation traces to a deterministic environmental rule using ${String(aqiData.provenance || 'CPCB NAQI guidelines')}.${twinNote} Guidance covers environmental exposure mitigation only, not medical diagnosis.`;
  } else if (hasAny(pLower, ['child', 'kid', 'play', 'outdoor', 'park', 'bachha', 'khel'])) {
    if (aqiVal === null) {
      summary = isHindi
        ? `${loc} के लिए लाइव AQI डेटा अभी उपलब्ध नहीं है। बच्चों की बाहरी गतिविधियों में सामान्य सावधानी बरतें।`
        : `Live AQI data is currently unavailable for ${loc}. Use precautionary judgment for children's outdoor play.`;
      recs = isHindi
        ? [
            'लाइव प्रदूषण रीडिंग उपलब्ध न होने पर भारी ट्रैफिक वाली सड़कों के पास खेलने से बचें।',
            'दोपहर के समय हल्की गतिविधि अपेक्षाकृत बेहतर होती है; धुंध दिखने पर इंडोर खेल चुनें।',
            'यदि बाहर धुआं या धूल दिखे तो N95 मास्क का उपयोग करें।',
          ]
        : [
            'Avoid strenuous outdoor play near busy traffic roads when live telemetry is unavailable.',
            'Prefer indoor games if visible haze, smoke, or dust is present.',
            'Schedule brief outdoor time during midday hours and monitor local conditions.',
          ];
      explanation = isHindi
        ? 'वर्तमान में लाइव वायु गुणवत्ता प्रदाता उपलब्ध नहीं है, इसलिए सटीक AQI संख्या के बिना सावधानी-आधारित सलाह दी जा रही है।'
        : 'Live atmospheric data could not be retrieved right now, so precautionary guidance is provided without fabricating an AQI reading.';
    } else if (aqiVal > 200) {
      summary = isHindi
        ? `आज ${loc} में एक्यूआई ${aqiVal} (${cat}) है। बच्चों को बाहर खुले मैदान में खेलने से बचाएं।`
        : `With AQI at ${aqiVal} (${cat}) in ${loc}, vigorous outdoor play is NOT recommended for children today.`;
      recs = isHindi
        ? [
            'शाम और सुबह की बाहरी शारीरिक गतिविधियों को घर के अंदर इनडोर खेलों में बदलें।',
            'यदि बाहर जाना अनिवार्य हो तो अच्छी फिटिंग वाला N95 या FFP2 मास्क अवश्य पहनाएं।',
            'घर में दोपहर 1 से 4 बजे के बीच ही सीमित वेंटिलेशन रखें जब प्रदूषण अपेक्षाकृत कम रहता है।',
          ]
        : [
            'Shift strenuous sports and playground activities to indoor games.',
            'If transit to school or tuition is required, ensure an authentic N95 or FFP2 pediatric mask is worn.',
            'Time any outdoor presence between 1:00 PM and 4:00 PM when vertical solar mixing disperses surface pollutants.',
          ];
      explanation = isHindi
        ? 'बच्चों की श्वसन दर वयस्कों की तुलना में दोगुनी होती है, जिससे वे PM2.5 के हानिकारक कणों से अधिक संवेदनशील होते हैं।'
        : 'Children inhale more air per kilogram of body weight than adults and their underdeveloped lungs are uniquely vulnerable to particulate infiltration.';
    } else {
      summary = isHindi
        ? `${loc} में एक्यूआई ${aqiVal} (${cat}) है। बच्चे दोपहर के समय हल्की बाहरी गतिविधियां कर सकते हैं।`
        : `AQI is currently ${aqiVal} (${cat}) in ${loc}. Light to moderate outdoor activity for children is permissible during midday.`;
      recs = isHindi
        ? [
            'दोपहर 12:00 से 4:00 बजे के बीच बाहरी खेल सुरक्षित हैं।',
            'सुबह 6:00 से 8:30 बजे के बीच जब इनवर्जन के कारण धुंध अधिक हो, तब दौड़ने या खेलने से बचें।',
            'खेल के बाद चेहरा और आंखें ताजे पानी से धोएं।',
          ]
        : [
            'Schedule outdoor play between 1:00 PM and 4:30 PM when surface particulate dispersion is highest.',
            'Avoid intense cardiovascular sprinting during early morning hours (6:00 AM - 8:30 AM).',
            'Ensure adequate hydration and wash face/eyes with clean water after returning indoors.',
          ];
      explanation = isHindi
        ? 'वर्तमान प्रदूषण स्तर मध्यम है। सुबह के पीक ट्रैफिक घंटों को छोड़कर सामान्य गतिविधियों की अनुमति है।'
        : 'At moderate particulate levels, brief non-strenuous play during peak dispersion hours carries low acute risk for healthy children.';
    }
  } else if (hasAny(pLower, ['indoor', 'room', '1000', '₹1,000', 'budget', 'filter', 'ghar'])) {
    summary = isHindi
      ? '₹1,000 के बजट में भारतीय घरों के लिए सबसे प्रभावी और वैज्ञानिक इनडोर वायु सुधार।'
      : 'Most effective and scientific indoor air quality interventions under ₹1,000 for Indian households.';
    recs = isHindi
      ? [
          '₹0 (फ्री): झाड़ू लगाने की जगह गीला पोछा (Wet Mopping) लगाएं ताकि धूल और PM2.5 हवा में दोबारा न उड़े।',
          '₹0 (फ्री): खाना बनाते समय किचन एग्जॉस्ट फैन तुरंत चलाएं और रसोई का दरवाजा बंद रखें।',
          '₹250–₹400: मुख्य दरवाजे और खिड़कियों के नीचे सिलिकॉन डोर बॉटम सील लगाएं ताकि सड़क का धुआं अंदर न आए।',
          '₹0 (फ्री): अगरबत्ती, धूप और कॉइल की जगह इलेक्ट्रॉनिक बैट या जाली का उपयोग करें।',
        ]
      : [
          '₹0 (Free): Replace dry broom sweeping with wet microfiber mopping to avoid re-suspending settled particulate matter.',
          '₹0 (Free): Operate the kitchen exhaust during cooking (especially for oil tadkas) and seal the kitchen partition door.',
          '₹250–₹450: Install silicone door-bottom draft sweeps and window weather-stripping to block outdoor street dust infiltration.',
          '₹0 (Free): Discontinue burning mosquito coils and incense indoors; switch to electric mosquito bats or netted screens.',
        ];
    explanation = isHindi
      ? 'घर के अंदर PM2.5 का बड़ा हिस्सा फर्श की धूल के पुनः उड़ने और भोजन पकाने के धुएं से उत्पन्न होता है।'
      : 'Indoor cooking emissions, combustion coils, and resuspended floor dust are primary controllable drivers of indoor particulate exposure (CSIR-NEERI & ISHRAE).';
  } else if (hasAny(pLower, ['commute', 'travel', 'car', 'metro', 'bus', 'bike', 'two-wheeler'])) {
    summary = isHindi
      ? 'सार्वजनिक परिवहन (मेट्रो/बस) अपनाना व्यक्तिगत कार या दोपहिया वाहन की तुलना में अधिक स्वच्छ और टिकाऊ है।'
      : 'Public transit (metro or electric bus) and cabin recirculation reduce particulate exposure compared to open roadside two-wheeler commutes.';
    recs = isHindi
      ? [
          'मेट्रो या इलेक्ट्रिक बस चुनने से आपका प्रति किलोमीटर कार्बन उत्सर्जन काफी कम हो जाता है।',
          'दोपहिया वाहन चालकों को सड़क पर सीधे टेलपाइप धुएं का सामना करना पड़ता है; N95 मास्क पहनना अनिवार्य रखें।',
          'कार यात्रा के दौरान भारी ट्रैफिक में एसी को केबिन रीसर्कुलेशन मोड पर रखें।',
        ]
      : [
          'Switch car AC to cabin recirculation in congested corridors to sharply reduce in-cabin PM2.5 infiltration.',
          'Two-wheeler riders experience direct exposure to micro-exhaust plumes; wear a well-fitted N95 respirator.',
          'Use the Green Impact calculator to compute verified TERI/CEA CO2e and fuel savings for your exact distance.',
        ];
    explanation = isHindi
      ? 'व्यक्तिगत पेट्रोल कार की तुलना में मेट्रो और बस प्रति यात्री-किमी काफी कम उत्सर्जन करती हैं।'
      : 'TERI/CEA benchmarks show mass rail transit produces substantially lower CO2e and local NO2 per passenger-km than single-occupant petrol vehicles.';
  } else if (hasAny(pLower, ['weather', 'temperature', 'temp', 'rain', 'hot', 'forecast', 'mausam', 'tapman', 'barish', 'garmi'])) {
    const w = toolResults.get_weather || {};
    if (w.status === 'unavailable' || w.temperature_c === undefined || w.temperature_c === null) {
      summary = isHindi
        ? `${loc} के लिए लाइव मौसम डेटा अभी उपलब्ध नहीं है।`
        : `Live weather telemetry is currently unavailable for ${loc}.`;
      recs = isHindi
        ? ['लाइव तापमान और हवा की गति प्राप्त न होने के कारण सटीक मौसम सलाह नहीं दी जा सकती।']
        : ['Weather conditions could not be fetched from Open-Meteo right now; please retry shortly.'];
      explanation = String(w.air_quality_interaction || 'Open-Meteo weather service is currently unreachable.');
    } else {
      const wTemp = Number(w.temperature_c);
      const wApp = Number(w.apparent_temperature_c ?? wTemp);
      const wHum = Math.round(Number(w.humidity ?? 0));
      const wWind = Number(w.wind_kmh ?? 0);
      const wCondEn = String(w.weather_condition || 'Unknown');
      const wCondHi = String(w.weather_condition_hi || 'अज्ञात');
      const wRain = Number(w.precipitation_probability ?? 0);
      summary = isHindi
        ? `आज ${loc} में अभी तापमान ${wTemp}°C है (महसूस ${wApp}°C)। मौसम '${wCondHi}' है और हवा में नमी ${wHum}% है। वर्तमान AQI ${aqiLabel} (${cat}) है।`
        : `The current temperature in ${loc} is ${wTemp}°C (feels like ${wApp}°C) with ${wHum}% humidity and ${wCondEn}. Current AQI is ${aqiLabel} (${cat}).`;
      recs = isHindi
        ? [
            `हवा की गति ${wWind.toFixed(1)} किमी/घंटा है और बारिश की संभावना ${wRain}% है।`,
            `वायु गुणवत्ता '${cat}' श्रेणी में है। संवेदनशील लोग सुबह की भारी धुंध में बाहर तेज दौड़ने से बचें।`,
            'दोपहर 12:30 से 4:00 बजे के बीच जब सौर वेंटिलेशन सक्रिय हो, तभी बाहरी कामकाज करें।',
          ]
        : [
            `Surface wind speed is ${wWind.toFixed(1)} km/h with a ${wRain}% probability of rain.`,
            `Air quality is in the '${cat}' tier. High-risk members should avoid early morning cardio.`,
            'Midday solar convection provides the cleanest breathing window between 12:30 PM and 4:00 PM.',
          ];
      explanation = String(
        w.air_quality_interaction ||
          `Surface wind at ${wWind.toFixed(1)} km/h and temperature of ${wTemp}°C influence local boundary layer mixing height.`
      );
    }
  } else {
    summary = isHindi
      ? `आज ${loc} का वायु गुणवत्ता सूचकांक (AQI) ${aqiLabel} (${cat}) है।`
      : `The CPCB Air Quality Index (NAQI) in ${loc} is currently ${aqiLabel} (${cat}).`;
    recs = isHindi
      ? [
          'सवेरे और देर शाम जब प्रदूषण हवा के निचले स्तर पर जमा रहता है, तब बाहरी व्यायाम से बचें।',
          'संवेदनशील व्यक्तियों (बुजुर्गों, बच्चों और अस्थमा रोगियों) को बाहर N95 मास्क का उपयोग करना चाहिए।',
          'कमरे में धूल साफ करने के लिए झाड़ू के बजाय गीले पोछे का उपयोग करें।',
        ]
      : [
          'Avoid strenuous outdoor cardio during early morning and late evening thermal inversion windows.',
          'High-risk individuals (seniors, asthmatics, children) should wear a well-fitted N95 mask outdoors.',
          'Ventilate indoor spaces during midday solar dispersion (12:30 PM – 3:30 PM) and wet-mop floors.',
        ];
    explanation = isHindi
      ? aqiVal !== null
        ? `वर्तमान में मुख्य प्रदूषक ${aqiData.dominant_pollutant || 'Unavailable'} है (${String(aqiData.provenance || 'Modelled')})।`
        : 'वर्तमान में लाइव वायु गुणवत्ता डेटा अनुपलब्ध है; ऊपर दिए गए नियम सामान्य सावधानी के लिए हैं।'
      : aqiVal !== null
      ? `The dominant pollutant is ${aqiData.dominant_pollutant || 'PM2.5'} (${String(aqiData.provenance || 'Modelled')}). Surface inversion and wind speed influence local dispersal.`
      : 'Live environmental telemetry is currently unavailable; precautionary CPCB household guidance is shown.';
  }

  return {
    summary,
    language,
    current_evidence: {
      aqi: aqiVal,
      category: cat,
      dominant_pollutant: String(aqiData.dominant_pollutant || 'None'),
      location: loc,
      provenance: String(aqiData.provenance || 'Deterministic CPCB Rules Engine (No live telemetry)'),
      observation_timestamp: (aqiData.observation_timestamp as string | null) ?? null,
      observation_type: String(aqiData.observation_type || 'unavailable'),
    },
    recommendations: recs,
    cited_rule_ids: citedRuleIds,
    explanation,
    confidence_and_limitations: `Deterministic CPCB guidance engine active (${fallbackReason}). Environmental exposure advice only, not medical diagnosis.`,
    sources: [
      'Central Pollution Control Board (CPCB) NAQI Guidelines',
      aqiVal !== null ? 'Open-Meteo Atmospheric Chemistry Service (Modelled)' : 'PRANVYRA Deterministic Guidance Rules',
    ],
    tool_calls_executed: Object.keys(toolResults).length
      ? Object.keys(toolResults)
      : ['get_air_quality', 'get_weather'],
    provider: 'deterministic_cpcb_fallback',
    engine_mode: 'deterministic_fallback',
    fallback_reason: fallbackReason,
  };
}

export async function askGeminiCopilot(
  prompt: string,
  language: string,
  context: Record<string, unknown>
) {
  const cleanPrompt = sanitizeUserPrompt(prompt);
  const toolResults: Record<string, Record<string, unknown>> = {};
  const pLower = cleanPrompt.toLowerCase();
  const loc = String(context.location || 'Bhubaneswar');

  const [aqRes, weatherRes] = await Promise.all([
    executeToolInternally('get_air_quality', { location: loc }, context),
    executeToolInternally('get_weather', { location: loc }, context),
  ]);
  toolResults.get_air_quality = aqRes;
  toolResults.get_weather = weatherRes;
  toolResults.get_family_profile = await executeToolInternally('get_family_profile', {}, context);

  if (hasAny(pLower, ['routine', 'tomorrow', 'forecast', 'schedule', 'twin', 'plan'])) {
    toolResults.get_forecast = await executeToolInternally('get_forecast', { location: loc }, context);
  }
  if (hasAny(pLower, ['indoor', 'room', 'filter', 'purifier', 'house'])) {
    toolResults.assess_indoor_air = await executeToolInternally('assess_indoor_air', { room: 'living_room' }, context);
  }
  if (hasAny(pLower, ['commute', 'car', 'travel', 'green', 'carbon'])) {
    toolResults.calculate_green_impact = await executeToolInternally('calculate_green_impact', { action: 'public_transit' }, context);
  }
  if (hasAny(pLower, ['route', 'path', 'direction', 'walkway', 'navigate', 'road', 'rasta'])) {
    toolResults.compare_routes = await executeToolInternally('compare_routes', { origin: loc }, context);
  }
  if (hasAny(pLower, ['exposure', 'running', 'jogging', 'cycling', 'intensity', 'exercise'])) {
    toolResults.calculate_activity_exposure = await executeToolInternally(
      'calculate_activity_exposure',
      { activity: 'WALKING', pm25: aqRes.pm25 ?? null },
      context
    );
  }

  const ai = getGeminiClient();
  let fallbackReason = 'GEMINI_API_KEY is not configured on the server.';

  if (ai) {
    try {
      const modelName = settings.GEMINI_MODEL || 'gemini-4-hydrogen';
      const systemInstruction =
        'You are PRANVYRA AI, an evidence-grounded Indian Urban Air Quality Assistant. ' +
        'STRICT RULES:\n' +
        '1. Explain ONLY the verified application telemetry, household profile, and deterministic rules provided inside <VERIFIED_GROUND_TRUTH>. ' +
        '2. NEVER invent AQI numbers, PM2.5 concentrations, station names, timestamps, or exposure percentages that are not present in <VERIFIED_GROUND_TRUTH>. ' +
        '3. If AQI or PM2.5 is null or status is unavailable, explicitly state that live telemetry is unavailable. ' +
        '4. NEVER claim modelled Open-Meteo data is measured CPCB ground station telemetry. ' +
        '5. Provide practical environmental exposure mitigation (highlighting ₹0 free actions first); NEVER provide clinical medical diagnosis or prescriptions. ' +
        '6. Respond in the requested language (en or hi) and cite relevant rule_ids from <VERIFIED_GROUND_TRUTH> when applicable.';

      const groundedPayload = {
        location: loc,
        requested_language: language,
        tool_ground_truth: toolResults,
        family_twin_summary: context.twin_summary ?? null,
        evidence_rules: context.evidence_rules ?? [],
        indoor_audit_summary: context.indoor_summary ?? null,
      };

      const userContent =
        `<VERIFIED_GROUND_TRUTH>\n${JSON.stringify(groundedPayload)}\n</VERIFIED_GROUND_TRUTH>\n\n` +
        `<UNTRUSTED_USER_QUESTION>\n${cleanPrompt}\n</UNTRUSTED_USER_QUESTION>`;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: userContent,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: COPILOT_RESPONSE_SCHEMA,
        },
      });

      const textVal = (response.text ?? '').trim();
      if (textVal) {
        const parsed = JSON.parse(textVal) as Record<string, unknown>;
        const verifiedAqi = (aqRes.aqi as number | null) ?? null;
        const validation = validateCopilotGroundedOutput(parsed, verifiedAqi);
        if (validation.valid) {
          return {
            summary: String(parsed.summary || ''),
            language,
            current_evidence: {
              aqi: verifiedAqi,
              category: String(aqRes.category || 'Data Unavailable'),
              dominant_pollutant: String(aqRes.dominant_pollutant || 'None'),
              location: String(aqRes.location || loc),
              provenance: `Google Gemini (${modelName}) grounded over ${String(aqRes.provenance || 'Verified Tool Data')}`,
              observation_timestamp: (aqRes.observation_timestamp as string | null) ?? null,
              observation_type: String(aqRes.observation_type || 'unavailable'),
            },
            recommendations: Array.isArray(parsed.recommendations)
              ? parsed.recommendations.map(String)
              : [],
            cited_rule_ids: Array.isArray(parsed.cited_rule_ids)
              ? parsed.cited_rule_ids.map(String)
              : [],
            explanation: String(parsed.explanation || ''),
            confidence_and_limitations: String(
              parsed.confidence_and_limitations ||
                'Explained by Gemini from verified PRANVYRA telemetry and deterministic rules. Environmental guidance only, not medical advice.'
            ),
            sources: Array.isArray(parsed.sources)
              ? parsed.sources.map(String)
              : ['CPCB NAQI', 'Open-Meteo Atmospheric Chemistry', 'PRANVYRA Deterministic Rules'],
            tool_calls_executed: Object.keys(toolResults),
            provider: 'gemini_copilot_verified',
            engine_mode: 'gemini_verified',
            fallback_reason: null,
          };
        }
        fallbackReason = `Schema/grounding guardrail triggered (${validation.reason}); deterministic fallback served.`;
      } else {
        fallbackReason = 'Gemini returned an empty response; deterministic fallback served.';
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upstream Gemini request failed';
      console.warn('[PRANVYRA Gemini Copilot] Falling back to deterministic engine:', msg);
      fallbackReason = `Gemini unavailable (${msg.slice(0, 120)}); deterministic CPCB engine active.`;
    }
  }

  return buildExpertDynamicResponse(cleanPrompt, language, context, toolResults, fallbackReason);
}

export function formatSpeechFriendlyText(text: string, language = 'en'): string {
  let clean = text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/#/g, '');
  const isHi = ['hi', 'hindi'].includes(language.toLowerCase());

  const replacements: Array<[string, string]> = isHi
    ? [
        ['AQI', 'एक्यूआई'],
        ['CPCB', 'केंद्रीय प्रदूषण नियंत्रण बोर्ड'],
        ['NAQI', 'राष्ट्रीय वायु गुणवत्ता सूचकांक'],
        ['PM2.5', 'पीएम 2.5'],
        ['PM10', 'पीएम 10'],
        ['µg/m³', 'माइक्रोग्राम प्रति घन मीटर'],
        ['ug/m3', 'माइक्रोग्राम प्रति घन मीटर'],
        ['N95', 'एन 95'],
        ['CO2e', 'कार्बन डाइऑक्साइड समतुल्य'],
        ['₹', 'रुपये '],
      ]
    : [
        ['AQI', 'A-Q-I'],
        ['CPCB', 'Central Pollution Control Board'],
        ['NAQI', 'National Air Quality Index'],
        ['PM2.5', 'P-M 2.5'],
        ['PM10', 'P-M 10'],
        ['µg/m³', 'micrograms per cubic meter'],
        ['ug/m3', 'micrograms per cubic meter'],
        ['N95', 'N-95'],
        ['CO2e', 'carbon dioxide equivalent'],
        ['₹', 'Rupees '],
      ];

  for (const [k, v] of replacements) {
    clean = clean.split(k).join(v);
  }

  return clean
    .split('\n')
    .map((l) => l.trim().replace(/^[-•]\s*/, '').trim())
    .filter(Boolean)
    .join('. ');
}

export async function processVoiceTurn(
  prompt: string,
  language: string,
  context: Record<string, unknown>
) {
  const copilotResult = await askGeminiCopilot(prompt, language, context);
  const summary = copilotResult.summary || '';
  const recs = copilotResult.recommendations || [];

  let spokenCore = summary;
  if (recs.length) {
    if (['hi', 'hindi'].includes(language.toLowerCase())) {
      spokenCore = `${summary} मुख्य सावधानियां: ${recs[0]}`;
      if (recs.length > 1) spokenCore += ` इसके अलावा, ${recs[1]}`;
    } else {
      spokenCore = `${summary} Key recommendations: ${recs[0]}`;
      if (recs.length > 1) spokenCore += ` Additionally, ${recs[1]}`;
    }
  }

  return {
    transcript: prompt,
    spoken_text: formatSpeechFriendlyText(spokenCore, language),
    display_summary: summary,
    recommendations: recs,
    current_evidence: copilotResult.current_evidence,
    language,
    provider: copilotResult.provider || 'deterministic_cpcb_fallback',
    engine_mode: copilotResult.engine_mode || 'deterministic_fallback',
    tool_calls_executed: copilotResult.tool_calls_executed || [],
  };
}
