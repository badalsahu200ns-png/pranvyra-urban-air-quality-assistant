import React, { useMemo } from 'react';
import {
  Sliders,
  Shield,
  Calendar,
  FileCheck2,
  CheckCircle2,
  AlertTriangle,
  Info,
  Wind,
} from 'lucide-react';
import { AqiBadge } from '../common/AqiBadge';
import { AirQualityCurrentResponse, EvidenceRecord, Language, NavTab } from '../../types';

interface AirToActionViewProps {
  currentData: AirQualityCurrentResponse | null;
  language: Language;
  onNavigateTab: (tab: NavTab) => void;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
}

interface CpcbBand {
  name: string;
  nameHi: string;
  range: string;
  min: number;
  max: number;
  hex: string;
  actionEn: string;
  actionHi: string;
}

const CPCB_BANDS: CpcbBand[] = [
  {
    name: 'Good',
    nameHi: 'अच्छा',
    range: '0–50',
    min: 0,
    max: 50,
    hex: '#16A34A',
    actionEn: 'Normal outdoor activity & cross-ventilation safe for all groups.',
    actionHi: 'सभी आयु वर्गों के लिए सामान्य बाहरी गतिविधियां और वेंटिलेशन सुरक्षित।',
  },
  {
    name: 'Satisfactory',
    nameHi: 'संतोषजनक',
    range: '51–100',
    min: 51,
    max: 100,
    hex: '#84CC16',
    actionEn: 'Safe for most; sensitive respiratory individuals avoid heavy traffic corridors.',
    actionHi: 'अधिकांश के लिए सुरक्षित; संवेदनशील लोग भारी ट्रैफिक वाले मार्गों से बचें।',
  },
  {
    name: 'Moderate',
    nameHi: 'मध्यम',
    range: '101–200',
    min: 101,
    max: 200,
    hex: '#EAB308',
    actionEn: 'Shift vigorous exercise to afternoon dispersion window; wear N95 in traffic.',
    actionHi: 'तेज़ व्यायाम दोपहर की स्वच्छ खिड़की में करें; ट्रैफिक में N95 पहनें।',
  },
  {
    name: 'Poor',
    nameHi: 'खराब',
    range: '201–300',
    min: 201,
    max: 300,
    hex: '#F97316',
    actionEn: 'Move children/seniors exercise indoors; wet-mop floors; N95 mandatory for two-wheelers.',
    actionHi: 'बच्चों/वरिष्ठों का व्यायाम घर के अंदर करें; गीला पोंछा लगाएं; दोपहिया पर N95 अनिवार्य।',
  },
  {
    name: 'Very Poor',
    nameHi: 'बहुत खराब',
    range: '301–400',
    min: 301,
    max: 400,
    hex: '#DC2626',
    actionEn: 'Keep windows sealed during peak inversion; avoid outdoor workouts; use HEPA if available.',
    actionHi: 'पीक प्रदूषण में खिड़कियां बंद रखें; बाहरी व्यायाम टालें; संभव हो तो HEPA उपयोग करें।',
  },
  {
    name: 'Severe',
    nameHi: 'गंभीर',
    range: '401–500',
    min: 401,
    max: 999,
    hex: '#7F1D1D',
    actionEn: 'Emergency indoor shelter for vulnerable groups; eliminate all indoor combustion & smoke.',
    actionHi: 'संवेदनशील सदस्यों के लिए घर के अंदर सुरक्षा; धूपबत्ती, कॉइल और धुएं से पूरी तरह बचें।',
  },
];

interface EvaluatedRule {
  ruleId: string;
  priority: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  titleEn: string;
  titleHi: string;
  triggerEn: string;
  triggerHi: string;
  actionEn: string;
  actionHi: string;
  costTier: string;
  evidence: EvidenceRecord;
}

export const AirToActionView: React.FC<AirToActionViewProps> = ({
  currentData,
  language,
  onNavigateTab,
  onInspectEvidence,
}) => {
  const isHi = language === 'hi';
  const aqi = currentData?.aqi ?? null;
  const pm25 = currentData?.pollutants?.pm25 ?? null;
  const pm10 = currentData?.pollutants?.pm10 ?? null;
  const no2 = currentData?.pollutants?.no2 ?? null;
  const wind = currentData?.weather?.wind_speed_kmh ?? null;
  const obsTimestamp = currentData?.observation_timestamp || currentData?.timestamp || null;
  const obsType = (currentData?.observation_type || 'unavailable').toLowerCase();
  const dataClass: EvidenceRecord['data_classification'] =
    obsType === 'measured'
      ? 'MEASURED'
      : obsType === 'modelled'
      ? 'MODELLED'
      : obsType === 'forecast'
      ? 'FORECAST'
      : 'UNAVAILABLE';

  const evaluatedRules = useMemo<EvaluatedRule[]>(() => {
    const nowIso = new Date().toISOString();
    const source = currentData?.source || 'Unavailable';
    const rules: EvaluatedRule[] = [];

    if (aqi === null) {
      rules.push({
        ruleId: 'RULE_INSUFFICIENT_TELEMETRY',
        priority: 'MODERATE',
        titleEn: 'Telemetry Unavailable — Default Precautionary Hygiene',
        titleHi: 'टेलीमेट्री अनुपलब्ध — सामान्य सावधानी नियम',
        triggerEn: 'Live CPCB NAQI is currently unavailable for this location.',
        triggerHi: 'इस स्थान के लिए लाइव CPCB NAQI अभी उपलब्ध नहीं है।',
        actionEn: 'Follow low-cost baseline hygiene (wet mopping, exhaust during cooking) until live readings resume.',
        actionHi: 'लाइव रीडिंग उपलब्ध होने तक गीला पोंछा और रसोई में एग्जॉस्ट जैसी सामान्य सावधानी अपनाएं।',
        costTier: 'FREE',
        evidence: {
          rule_id: 'RULE_INSUFFICIENT_TELEMETRY',
          data_source: source,
          observation_timestamp: obsTimestamp,
          evaluated_at: nowIso,
          relevant_pollutant: 'CPCB NAQI',
          pollutant_value: null,
          pollutant_unit: 'NAQI',
          data_classification: 'UNAVAILABLE',
          calculation_assumptions: 'PRANVYRA refuses to fabricate numeric AQI thresholds when upstream data is missing.',
          reason: 'No valid AQI reading returned; showing conservative zero-cost hygiene guidance.',
          confidence: 'INSUFFICIENT_DATA',
          limitations: 'Refresh or switch city to retry live atmospheric retrieval.',
        },
      });
      return rules;
    }

    // Rule 1: CPCB NAQI Primary Band Rule
    const aqiPriority: EvaluatedRule['priority'] =
      aqi > 300 ? 'CRITICAL' : aqi > 200 ? 'HIGH' : aqi > 100 ? 'MODERATE' : 'LOW';
    rules.push({
      ruleId: aqi > 200 ? 'CPCB_NAQI_HIGH_EXPOSURE_GUARD' : aqi > 100 ? 'CPCB_NAQI_MODERATE_TIMING' : 'CPCB_NAQI_BASELINE_SAFE',
      priority: aqiPriority,
      titleEn:
        aqi > 200
          ? 'High Outdoor Particulate Risk — Shift Strenuous Activity Indoors'
          : aqi > 100
          ? 'Moderate Air Quality — Optimize Outdoor Timing & Commute Protection'
          : 'Acceptable Outdoor Air — Standard Clean-Air Ventilation',
      titleHi:
        aqi > 200
          ? 'उच्च बाहरी जोखिम — कठिन व्यायाम घर के अंदर करें'
          : aqi > 100
          ? 'मध्यम वायु गुणवत्ता — बाहरी समय और मास्क अनुकूलित करें'
          : 'अनुकूल वायु गुणवत्ता — सामान्य प्राकृतिक वेंटिलेशन',
      triggerEn: `Evaluated CPCB NAQI = ${aqi} (${currentData?.category || '--'})`,
      triggerHi: `गणना किया गया CPCB NAQI = ${aqi} (${currentData?.category_hi || currentData?.category || '--'})`,
      actionEn:
        aqi > 200
          ? 'Avoid outdoor running/cycling for children & seniors; require airtight N95 masks on two-wheelers.'
          : aqi > 100
          ? 'Schedule walks between 12:30 PM and 4:00 PM when boundary-layer mixing improves; carry N95 in traffic.'
          : 'Cross-ventilate bedrooms and living spaces freely while avoiding peak roadside traffic.',
      actionHi:
        aqi > 200
          ? 'बच्चों व वरिष्ठों का बाहरी व्यायाम टालें; दोपहिया यात्रा में N95 मास्क अनिवार्य रूप से पहनें।'
          : aqi > 100
          ? 'दोपहर 12:30 से 4:00 के बीच टहलने की योजना बनाएं; व्यस्त सड़कों पर N95 रखें।'
          : 'कमरे में प्राकृतिक हवा आने दें और भारी ट्रैफिक मार्गों से बचें।',
      costTier: aqi > 100 ? 'FREE / N95 <₹500' : 'FREE',
      evidence: {
        rule_id: aqi > 200 ? 'CPCB_NAQI_HIGH_EXPOSURE_GUARD' : aqi > 100 ? 'CPCB_NAQI_MODERATE_TIMING' : 'CPCB_NAQI_BASELINE_SAFE',
        data_source: source,
        observation_timestamp: obsTimestamp,
        evaluated_at: nowIso,
        relevant_pollutant: currentData?.dominant_pollutant || 'CPCB NAQI',
        pollutant_value: aqi,
        pollutant_unit: 'CPCB NAQI',
        data_classification: dataClass,
        calculation_assumptions: 'Deterministic threshold check against official CPCB NAQI 2014 breakpoints (0–500).',
        reason: `Live CPCB NAQI (${aqi}) falls in the ${currentData?.category} band.`,
        confidence: dataClass === 'MEASURED' ? 'HIGH' : 'MODERATE',
        limitations: 'Environmental guidance only; individuals with asthma/COPD should follow their physician’s action plan.',
      },
    });

    // Rule 2: PM2.5 NAAQS 24h Limit Check (60 µg/m³)
    if (pm25 !== null) {
      const exceedsPm25 = pm25 > 60;
      rules.push({
        ruleId: exceedsPm25 ? 'NAAQS_PM25_EXCEEDANCE' : 'NAAQS_PM25_WITHIN_LIMIT',
        priority: pm25 > 120 ? 'CRITICAL' : exceedsPm25 ? 'HIGH' : 'LOW',
        titleEn: exceedsPm25
          ? 'PM2.5 Above CPCB 24-Hour Limit (60 µg/m³)'
          : 'PM2.5 Within CPCB 24-Hour Limit (60 µg/m³)',
        titleHi: exceedsPm25
          ? 'PM2.5 सीपीसीबी 24-घंटे सीमा (60 µg/m³) से ऊपर'
          : 'PM2.5 सीपीसीबी 24-घंटे सीमा (60 µg/m³) के भीतर',
        triggerEn: `Current PM2.5 = ${pm25} µg/m³ vs CPCB 24h NAAQS 60 µg/m³`,
        triggerHi: `वर्तमान PM2.5 = ${pm25} µg/m³ (सीमा: 60 µg/m³)`,
        actionEn: exceedsPm25
          ? 'Close exterior windows facing main roads, eliminate indoor incense/coils, and switch from dry sweeping to wet mopping.'
          : 'Maintain wet mopping and kitchen exhaust during tadka/frying so indoor PM2.5 does not spike above outdoor levels.',
        actionHi: exceedsPm25
          ? 'मुख्य सड़क की ओर खिड़कियां बंद रखें, धूप/कॉइल से बचें और केवल गीले पोंछे का उपयोग करें।'
          : 'गीला पोंछा और खाना बनाते समय एग्जॉस्ट चालू रखें ताकि इनडोर PM2.5 न बढ़े।',
        costTier: 'FREE',
        evidence: {
          rule_id: exceedsPm25 ? 'NAAQS_PM25_EXCEEDANCE' : 'NAAQS_PM25_WITHIN_LIMIT',
          data_source: source,
          observation_timestamp: obsTimestamp,
          evaluated_at: nowIso,
          relevant_pollutant: 'PM2.5',
          pollutant_value: pm25,
          pollutant_unit: 'µg/m³',
          data_classification: dataClass,
          calculation_assumptions: 'Compares real-time PM2.5 concentration against CPCB 24-hour National Ambient Air Quality Standard (60 µg/m³).',
          reason: `PM2.5 is ${pm25} µg/m³ (${exceedsPm25 ? 'above' : 'within'} 60 µg/m³ benchmark).`,
          confidence: dataClass === 'MEASURED' ? 'HIGH' : 'MODERATE',
          limitations: 'Instantaneous hourly concentration compared against a 24-hour regulatory standard for early decision guidance.',
        },
      });
    }

    // Rule 3: Coarse Dust (PM10) Check
    if (pm10 !== null && pm10 > 100) {
      rules.push({
        ruleId: 'NAAQS_PM10_DUST_GUARD',
        priority: pm10 > 250 ? 'HIGH' : 'MODERATE',
        titleEn: 'Elevated Coarse Dust (PM10 > 100 µg/m³)',
        titleHi: 'उच्च धूल कण स्तर (PM10 > 100 µg/m³)',
        triggerEn: `Current PM10 = ${pm10} µg/m³ (CPCB 24h limit: 100 µg/m³)`,
        triggerHi: `वर्तमान PM10 = ${pm10} µg/m³ (सीमा: 100 µg/m³)`,
        actionEn: 'Damp-wipe window sills and balcony railings; place a washable doormat at entry to curb tracked-in road dust.',
        actionHi: 'खिड़की की चौखट व बालकनी को गीले कपड़े से पोंछें और प्रवेश द्वार पर डोरमैट रखें।',
        costTier: 'FREE',
        evidence: {
          rule_id: 'NAAQS_PM10_DUST_GUARD',
          data_source: source,
          observation_timestamp: obsTimestamp,
          evaluated_at: nowIso,
          relevant_pollutant: 'PM10',
          pollutant_value: pm10,
          pollutant_unit: 'µg/m³',
          data_classification: dataClass,
          calculation_assumptions: 'Triggers when ambient PM10 exceeds CPCB 24h NAAQS threshold of 100 µg/m³.',
          reason: `PM10 is ${pm10} µg/m³, indicating elevated road/construction dust load.`,
          confidence: dataClass === 'MEASURED' ? 'HIGH' : 'MODERATE',
          limitations: 'Localized construction near a home may create higher micro-scale dust than regional readings.',
        },
      });
    }

    // Rule 4: Wind Dispersion / Stagnation Check
    if (wind !== null) {
      const stagnant = wind < 6;
      rules.push({
        ruleId: stagnant ? 'METEO_LOW_WIND_STAGNATION' : 'METEO_ACTIVE_DISPERSION',
        priority: stagnant && aqi > 150 ? 'HIGH' : 'LOW',
        titleEn: stagnant
          ? 'Low Wind Speed — Pollutant Dispersion Reduced'
          : 'Active Atmospheric Wind Dispersion',
        titleHi: stagnant
          ? 'धीमी हवा — प्रदूषक जमाव का जोखिम'
          : 'सक्रिय वायु प्रसार स्थिति',
        triggerEn: `Wind Speed = ${wind} km/h (Stagnation threshold < 6 km/h)`,
        triggerHi: `हवा की गति = ${wind} km/h (< 6 km/h पर स्थिरता जोखिम)`,
        actionEn: stagnant
          ? 'Expect local cooking and evening traffic smoke to linger longer. Keep kitchen exhaust running 10 minutes past cooking.'
          : 'Higher wind movement helps dilute surface emissions during daytime hours; prefer brief afternoon cross-ventilation.',
        actionHi: stagnant
          ? 'स्थानीय धुआं और ट्रैफिक उत्सर्जन अधिक समय तक हवा में रह सकता है। खाना बनाने के 10 मिनट बाद तक एग्जॉस्ट चलाएं।'
          : 'अच्छी हवा दिन के समय प्रदूषण को कम करने में मदद करती है।',
        costTier: 'FREE',
        evidence: {
          rule_id: stagnant ? 'METEO_LOW_WIND_STAGNATION' : 'METEO_ACTIVE_DISPERSION',
          data_source: 'Open-Meteo Weather Telemetry',
          observation_timestamp: currentData?.weather?.last_updated || obsTimestamp,
          evaluated_at: nowIso,
          relevant_pollutant: 'Wind Dispersion',
          pollutant_value: wind,
          pollutant_unit: 'km/h',
          data_classification: 'MODELLED',
          calculation_assumptions: 'Surface wind speed below 6 km/h reduces horizontal pollutant dispersion.',
          reason: `Observed wind speed is ${wind} km/h.`,
          confidence: 'MODERATE',
          limitations: 'Micro-climate canyon effects between tall apartment blocks can differ from city-level wind speeds.',
        },
      });
    }

    // Rule 5: NO2 Traffic Exhaust Check
    if (no2 !== null && no2 > 40) {
      rules.push({
        ruleId: 'TRAFFIC_NO2_CORRIDOR_ALERT',
        priority: no2 > 80 ? 'HIGH' : 'MODERATE',
        titleEn: 'Elevated Traffic Exhaust Indicator (NO₂)',
        titleHi: 'यातायात उत्सर्जन संकेतक (NO₂) बढ़ा हुआ',
        triggerEn: `Current NO₂ = ${no2} µg/m³ (CPCB 24h limit: 80 µg/m³)`,
        triggerHi: `वर्तमान NO₂ = ${no2} µg/m³ (सीमा: 80 µg/m³)`,
        actionEn: 'Choose inner residential lanes over arterial diesel corridors for walking and school commutes.',
        actionHi: 'टहलने और स्कूल के रास्ते के लिए मुख्य सड़क के बजाय आंतरिक आवासीय गलियों को चुनें।',
        costTier: 'FREE',
        evidence: {
          rule_id: 'TRAFFIC_NO2_CORRIDOR_ALERT',
          data_source: source,
          observation_timestamp: obsTimestamp,
          evaluated_at: nowIso,
          relevant_pollutant: 'NO2',
          pollutant_value: no2,
          pollutant_unit: 'µg/m³',
          data_classification: dataClass,
          calculation_assumptions: 'NO₂ > 40 µg/m³ signals elevated vehicular combustion exposure near roadways.',
          reason: `Ambient NO₂ concentration is ${no2} µg/m³.`,
          confidence: dataClass === 'MEASURED' ? 'HIGH' : 'MODERATE',
          limitations: 'Roadside micro-exposure can be significantly higher than regional grid means.',
        },
      });
    }

    return rules;
  }, [currentData, aqi, pm25, pm10, no2, wind, obsTimestamp, dataClass]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
            <Sliders className="w-4 h-4" aria-hidden="true" />
            <span>{isHi ? 'पारदर्शी नियम इंजन' : 'Deterministic Air-to-Action Rules Engine'}</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#172321] dark:text-white tracking-tight">
            {isHi ? 'वायु-से-कार्रवाई निर्णय योजनाकार' : 'Air-to-Action Planner'}
          </h1>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] max-w-2xl">
            {isHi
              ? 'हर सुरक्षा सिफारिश स्पष्ट CPCB NAQI नियमों, वास्तविक प्रदूषक मानों और सत्यापित साक्ष्य रिकॉर्ड से संचालित होती है।'
              : 'Every protective action is triggered by deterministic CPCB NAQI thresholds and meteorological dispersion rules — inspect the exact rule and evidence behind each trigger.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <AqiBadge aqi={aqi} category={currentData?.category || 'Unavailable'} size="md" />
          <button
            type="button"
            onClick={() => onNavigateTab('family-planner')}
            className="px-4 py-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition flex items-center gap-1.5"
          >
            <Shield className="w-3.5 h-3.5 text-[#B8E36A]" aria-hidden="true" />
            <span>{isHi ? 'फैमिली एयर ट्विन' : 'Personalize in Family Twin'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('daily-routine')}
            className="px-3.5 py-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs font-semibold text-[#172321] dark:text-white hover:border-[#247C70] transition flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-[#247C70]" aria-hidden="true" />
            <span>{isHi ? 'दैनिक समय सारणी' : 'Daily Windows'}</span>
          </button>
        </div>
      </div>

      {/* Active Triggered Rules */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#172321] dark:text-white flex items-center gap-2">
            <Wind className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
            <span>
              {isHi
                ? `सक्रिय मूल्यांकित नियम (${evaluatedRules.length})`
                : `Active Evaluated Rules for ${currentData?.location?.name || 'Selected City'} (${evaluatedRules.length})`}
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {evaluatedRules.map((rule) => {
            const badgeStyle =
              rule.priority === 'CRITICAL'
                ? 'bg-[#FEE2E2] text-[#991B1B] border-[#DC2626]/30'
                : rule.priority === 'HIGH'
                ? 'bg-[#FFEDD5] text-[#9A3412] border-[#F97316]/30'
                : rule.priority === 'MODERATE'
                ? 'bg-[#FEF9C3] text-[#854D0E] border-[#EAB308]/35'
                : 'bg-[#DCFCE7] text-[#166534] border-[#16A34A]/30';
            return (
              <div
                key={rule.ruleId}
                className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-3.5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${badgeStyle}`}>
                      {rule.priority}
                    </span>
                    <span className="font-mono text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
                      {rule.ruleId}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#172321] dark:text-white">
                    {isHi ? rule.titleHi : rule.titleEn}
                  </h3>
                  <p className="text-xs text-[#247C70] dark:text-[#B8E36A] font-mono">
                    {isHi ? rule.triggerHi : rule.triggerEn}
                  </p>
                  <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
                    {isHi ? rule.actionHi : rule.actionEn}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E3EAE5] dark:border-[#25403B] text-xs">
                  <span className="px-2 py-0.5 rounded bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A] font-semibold text-[11px]">
                    {rule.costTier}
                  </span>
                  {onInspectEvidence && (
                    <button
                      type="button"
                      onClick={() => onInspectEvidence(rule.evidence, isHi ? rule.titleHi : rule.titleEn)}
                      className="inline-flex items-center gap-1.5 text-[#164E48] dark:text-[#B8E36A] hover:underline font-semibold"
                    >
                      <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isHi ? 'साक्ष्य देखें' : 'Inspect Evidence'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* CPCB NAQI Decision Matrix Reference */}
      <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#172321] dark:text-white">
            {isHi ? 'आधिकारिक CPCB NAQI निर्णय मैट्रिक्स' : 'Official CPCB NAQI Decision Matrix'}
          </h2>
          <span className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
            {aqi !== null ? `Active AQI: ${aqi}` : 'Awaiting AQI'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {CPCB_BANDS.map((band) => {
            const isCurrent = aqi !== null && aqi >= band.min && aqi <= band.max;
            return (
              <div
                key={band.name}
                className={`rounded-xl p-4 border transition space-y-1.5 ${
                  isCurrent
                    ? 'bg-[#F0F4F0] dark:bg-[#182C29] border-[#164E48] dark:border-[#B8E36A] ring-1 ring-[#164E48]/20'
                    : 'bg-[#F7F9F6] dark:bg-[#142522] border-[#E3EAE5] dark:border-[#25403B]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#172321] dark:text-white">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: band.hex }}
                      aria-hidden="true"
                    />
                    <span>{isHi ? band.nameHi : band.name}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-[#64736F] dark:text-[#A9BCB7] tabular-nums">
                    {band.range}
                  </span>
                </div>
                <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
                  {isHi ? band.actionHi : band.actionEn}
                </p>
                {isCurrent && (
                  <div className="pt-1 flex items-center gap-1 text-[11px] font-bold text-[#164E48] dark:text-[#B8E36A]">
                    {aqi > 200 ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-[#F97316]" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                    )}
                    <span>{isHi ? 'वर्तमान सक्रिय स्तर' : 'Current Active Band'}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-2 pt-2 border-t border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#64736F] dark:text-[#A9BCB7]">
          <Info className="w-4 h-4 text-[#247C70] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            {isHi
              ? 'यह नियम इंजन केवल पर्यावरणीय निर्णय-सहायता के लिए है। अस्थमा या श्वसन रोग वाले सदस्य अपने चिकित्सक की सलाह का पालन करें।'
              : 'This rules engine provides environmental exposure decision support and is not a substitute for clinical medical advice.'}
          </p>
        </div>
      </section>
    </div>
  );
};
