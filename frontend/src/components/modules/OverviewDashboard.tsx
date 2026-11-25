import React, { useMemo, useState } from 'react';
import {
  Wind,
  Shield,
  Home,
  Calendar,
  Leaf,
  Bot,
  ChevronRight,
  CheckCircle2,
  Clock,
  Sparkles,
  MapPin,
  TrendingUp,
  FileCheck2,
  Map as MapIcon,
  Sliders,
  Info,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { AqiBadge } from '../common/AqiBadge';
import { GoogleAirQualityMap } from '../maps/GoogleAirQualityMap';
import { DailyBriefingCard } from './DailyBriefingCard';
import { WeatherIntelligenceCard } from './WeatherIntelligenceCard';
import { FirstUseNamePrompt } from '../common/FirstUseNamePrompt';
import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  AvatarPreference,
  EvidenceRecord,
  Language,
  NavTab,
  UserSelectedMapLocation,
} from '../../types';

interface OverviewDashboardProps {
  currentData: AirQualityCurrentResponse | null;
  currentForecast?: AirQualityForecastResponse | null;
  isForecastLoading?: boolean;
  language: Language;
  onNavigateTab: (tab: NavTab) => void;
  onOpenVoice: () => void;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
  onAskCopilot?: (prompt: string) => void;
  avatarPreference?: AvatarPreference;
  userDisplayName?: string;
  userSelectedLocation?: UserSelectedMapLocation | null;
  onUserLocationSelect?: (loc: UserSelectedMapLocation) => void;
  onUserLocationRemove?: () => void;
}

interface PollutantSpec {
  key: 'pm25' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3';
  subIndexKey: string;
  label: string;
  fullNameEn: string;
  fullNameHi: string;
  unit: string;
  cpcbLimit: number;
  limitNote: string;
}

const POLLUTANT_SPECS: PollutantSpec[] = [
  {
    key: 'pm25',
    subIndexKey: 'PM2.5',
    label: 'PM2.5',
    fullNameEn: 'Fine Particulate Matter',
    fullNameHi: 'सूक्ष्म कण (PM2.5)',
    unit: 'µg/m³',
    cpcbLimit: 60,
    limitNote: 'CPCB 24h: 60 µg/m³',
  },
  {
    key: 'pm10',
    subIndexKey: 'PM10',
    label: 'PM10',
    fullNameEn: 'Respirable Coarse Dust',
    fullNameHi: 'धूल कण (PM10)',
    unit: 'µg/m³',
    cpcbLimit: 100,
    limitNote: 'CPCB 24h: 100 µg/m³',
  },
  {
    key: 'no2',
    subIndexKey: 'NO2',
    label: 'NO₂',
    fullNameEn: 'Nitrogen Dioxide',
    fullNameHi: 'नाइट्रोजन डाइऑक्साइड',
    unit: 'µg/m³',
    cpcbLimit: 80,
    limitNote: 'CPCB 24h: 80 µg/m³',
  },
  {
    key: 'so2',
    subIndexKey: 'SO2',
    label: 'SO₂',
    fullNameEn: 'Sulphur Dioxide',
    fullNameHi: 'सल्फर डाइऑक्साइड',
    unit: 'µg/m³',
    cpcbLimit: 80,
    limitNote: 'CPCB 24h: 80 µg/m³',
  },
  {
    key: 'co',
    subIndexKey: 'CO',
    label: 'CO',
    fullNameEn: 'Carbon Monoxide',
    fullNameHi: 'कार्बन मोनोऑक्साइड',
    unit: 'mg/m³',
    cpcbLimit: 2,
    limitNote: 'CPCB 8h: 2 mg/m³',
  },
  {
    key: 'o3',
    subIndexKey: 'O3',
    label: 'O₃',
    fullNameEn: 'Ground-Level Ozone',
    fullNameHi: 'भू-स्तरीय ओज़ोन',
    unit: 'µg/m³',
    cpcbLimit: 100,
    limitNote: 'CPCB 8h: 100 µg/m³',
  },
];

function getRatioBarColor(ratio: number): string {
  if (ratio <= 0.5) return 'bg-[#16A34A]';
  if (ratio <= 0.85) return 'bg-[#84CC16]';
  if (ratio <= 1.2) return 'bg-[#EAB308]';
  if (ratio <= 1.8) return 'bg-[#F97316]';
  return 'bg-[#DC2626]';
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  currentData,
  currentForecast = null,
  isForecastLoading = false,
  language,
  onNavigateTab,
  onOpenVoice,
  onInspectEvidence,
  avatarPreference = 'neutral',
  userDisplayName = '',
  userSelectedLocation = null,
  onUserLocationSelect,
  onUserLocationRemove,
}) => {
  const isHi = language === 'hi';
  const [showAqiOverlay, setShowAqiOverlay] = useState(false);

  const aqi = currentData?.aqi ?? null;
  const category =
    currentData?.category ||
    (currentData?.status === 'unavailable' ? 'Unavailable' : 'Data Unavailable');
  const obsType = (currentData?.observation_type || 'unavailable').toLowerCase();
  const isMeasured = obsType === 'measured';
  const obsTimestamp = currentData?.observation_timestamp || currentData?.timestamp || null;
  const freshness = currentData?.freshness_status || 'unavailable';
  const cityName = currentData?.location?.name || 'Bhubaneswar';
  const stateName = currentData?.location?.state || 'India';

  const handleInspectLiveTelemetry = () => {
    if (!onInspectEvidence || !currentData) return;
    const dataClass: EvidenceRecord['data_classification'] =
      obsType === 'measured'
        ? 'MEASURED'
        : obsType === 'forecast'
        ? 'FORECAST'
        : obsType === 'modelled'
        ? 'MODELLED'
        : 'UNAVAILABLE';
    onInspectEvidence(
      {
        rule_id: 'CPCB_NAQI_LIVE_OVERVIEW',
        data_source: currentData.source || 'Unavailable',
        observation_timestamp: obsTimestamp,
        evaluated_at: new Date().toISOString(),
        relevant_pollutant: currentData.dominant_pollutant || 'PM2.5 / PM10',
        pollutant_value: currentData.aqi,
        pollutant_unit: 'CPCB NAQI',
        data_classification: dataClass,
        calculation_assumptions:
          'CPCB Indian National Air Quality Index (NAQI) 2014 piecewise-linear sub-index computed from verified criteria pollutants requiring at least PM2.5 or PM10.',
        reason: isHi ? currentData.advisory_hi : currentData.advisory_en,
        confidence:
          currentData.status === 'unavailable' || currentData.aqi === null
            ? 'INSUFFICIENT_DATA'
            : isMeasured
            ? 'HIGH'
            : 'MODERATE',
        limitations:
          'Modelled regional grid telemetry (Open-Meteo CAMS) is distinct from physical CPCB ground-station sensors. Environmental guidance only; not clinical medical advice.',
      },
      `${cityName} — CPCB NAQI Overview`
    );
  };

  const pm25TrendSeries = useMemo(() => {
    const raw = currentForecast?.hourly_trends || [];
    const rawIstHour = Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(new Date())
    );
    const nowIstHour = Number.isFinite(rawIstHour) ? rawIstHour % 24 : 0;
    return raw.slice(0, 24).map((pt) => {
      const m = pt.timestamp?.match(/T(\d{2}):/);
      const ptHour = m ? Number(m[1]) : null;
      const period: 'historical' | 'current' | 'upcoming' =
        ptHour === null
          ? 'upcoming'
          : ptHour < nowIstHour
          ? 'historical'
          : ptHour === nowIstHour
          ? 'current'
          : 'upcoming';
      return {
        hour_label: pt.hour_label,
        timestamp: pt.timestamp,
        pm25:
          pt.pm25 !== null && pt.pm25 !== undefined && Number.isFinite(pt.pm25)
            ? Number(pt.pm25)
            : null,
        aqi: pt.aqi,
        category: pt.category,
        period,
      };
    });
  }, [currentForecast]);

  const currentHourLabel = useMemo(() => {
    const cur = pm25TrendSeries.find((p) => p.period === 'current');
    return cur?.hour_label ?? null;
  }, [pm25TrendSeries]);

  const pm25Stats = useMemo(() => {
    const valid = pm25TrendSeries.filter((p) => p.pm25 !== null) as Array<{
      hour_label: string;
      timestamp: string;
      pm25: number;
      aqi: number | null;
      category: string;
      period: 'historical' | 'current' | 'upcoming';
    }>;
    if (!valid.length) return null;
    let minPt = valid[0];
    let maxPt = valid[0];
    let sum = 0;
    for (const pt of valid) {
      if (pt.pm25 < minPt.pm25) minPt = pt;
      if (pt.pm25 > maxPt.pm25) maxPt = pt;
      sum += pt.pm25;
    }
    const anchorEnd = valid.find((p) => p.period === 'current') || valid[valid.length - 1];
    const delta = Math.round((anchorEnd.pm25 - valid[0].pm25) * 10) / 10;
    return {
      min: Math.round(minPt.pm25 * 10) / 10,
      minHour: minPt.hour_label,
      max: Math.round(maxPt.pm25 * 10) / 10,
      maxHour: maxPt.hour_label,
      avg: Math.round((sum / valid.length) * 10) / 10,
      delta,
      deltaFrom: valid[0].hour_label,
      deltaTo: anchorEnd.hour_label,
      count: valid.length,
    };
  }, [pm25TrendSeries]);

  const handleInspectPm25Trend = () => {
    if (!onInspectEvidence || !currentForecast) return;
    onInspectEvidence(
      {
        rule_id: 'OPEN_METEO_PM25_24H_TREND',
        data_source: currentForecast.forecast_provenance || 'Open-Meteo Atmospheric Chemistry Model',
        observation_timestamp: currentForecast.generated_at || null,
        evaluated_at: new Date().toISOString(),
        relevant_pollutant: 'PM2.5',
        pollutant_value: pm25Stats?.avg ?? null,
        pollutant_unit: 'µg/m³ (24h mean)',
        data_classification: currentForecast.observation_type === 'measured' ? 'MEASURED' : 'FORECAST',
        calculation_assumptions:
          '24-hour hourly PM2.5 series from currentForecast.hourly_trends compared against CPCB NAQI Good (30 µg/m³) and 24-hour NAAQS Safe Limit (60 µg/m³).',
        reason: pm25Stats
          ? `24-hour PM2.5 spans ${pm25Stats.min} µg/m³ (${pm25Stats.minHour}) to ${pm25Stats.max} µg/m³ (${pm25Stats.maxHour}), averaging ${pm25Stats.avg} µg/m³.`
          : '24-hour PM2.5 trend data is currently unavailable.',
        confidence: pm25Stats ? 'MODERATE' : 'INSUFFICIENT_DATA',
        limitations:
          'Hourly curve reflects regional atmospheric chemistry model projections (Open-Meteo CAMS/SILAM), not physical CPCB CAAQMS ground sensor telemetry.',
      },
      `${currentForecast.location?.name || cityName} — 24h PM2.5 Trend`
    );
  };

  const quickModules = [
    {
      title: isHi ? 'वायु आसूचना एवं पूर्वानुमान' : 'Air Quality Intelligence',
      desc: isHi
        ? '6 प्रदूषक, सीपीसीबी सब-इंडेक्स और 5-दिवसीय पूर्वानुमान'
        : 'Multi-pollutant CPCB sub-indices, hourly trends & 5-day forecast',
      tab: 'air-intelligence' as NavTab,
      icon: Wind,
    },
    {
      title: isHi ? 'फैमिली एयर ट्विन' : 'Family Air Twin',
      desc: isHi
        ? 'वर्तमान बनाम अनुशंसित पारिवारिक दिनचर्या एवं जोखिम तुलना'
        : 'Current vs. recommended routine comparison & household exposure delta',
      tab: 'family-planner' as NavTab,
      icon: Shield,
    },
    {
      title: isHi ? 'इनडोर वायु ऑडिट' : 'Indoor Air Audit',
      desc: isHi
        ? 'कमरा-वार सेंसर माप, वेंटिलेशन और किफायती उपाय'
        : 'Room-by-room ventilation checklist, sensor readings & budget actions',
      tab: 'indoor-air' as NavTab,
      icon: Home,
    },
    {
      title: isHi ? 'नियम एवं कार्रवाई इंजन' : 'Air-to-Action Planner',
      desc: isHi
        ? 'पारदर्शी CPCB नियम और प्राथमिकता सुरक्षा सुझाव'
        : 'Deterministic CPCB NAQI rule triggers & transparent safety windows',
      tab: 'air-to-action' as NavTab,
      icon: Sliders,
    },
    {
      title: isHi ? 'दैनिक दिनचर्या अनुकूलक' : 'Daily Routine Planner',
      desc: isHi
        ? 'व्यायाम, स्कूल और वेंटिलेशन के लिए सुरक्षित समय'
        : 'Safest exercise, school commute & afternoon ventilation slots',
      tab: 'daily-routine' as NavTab,
      icon: Calendar,
    },
    {
      title: isHi ? 'हरित प्रभाव और एआई कोपायलट' : 'Green Impact & AI Copilot',
      desc: isHi
        ? 'कार्बन बचत गणना या सत्यापित एआई मार्गदर्शन पूछें'
        : 'Quantify household impact or ask grounded air-quality questions',
      tab: 'ai-copilot' as NavTab,
      icon: Bot,
    },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Optional First-Use Personalization Banner */}
      <div className="pranvyra-legacy-surface">
        <FirstUseNamePrompt language={language} />
      </div>

      {/* SECTION A: Air Quality Overview Hero */}
      <section
        aria-label={isHi ? 'वायु गुणवत्ता अवलोकन' : 'Air Quality Overview'}
        className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 sm:p-7 shadow-sm"
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-3.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-[#164E48] dark:text-[#B8E36A]">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {cityName}, {stateName}
                </span>
              </span>
              <span className="text-[#CBD5CE] dark:text-[#2F4F49]" aria-hidden="true">
                ·
              </span>
              <span className="px-2.5 py-0.5 rounded-md bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A] border border-[#E3EAE5] dark:border-[#25403B] text-[11px] font-semibold">
                CPCB NAQI Standard
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${
                  isMeasured
                    ? 'bg-[#DCFCE7] dark:bg-[#14532D]/40 text-[#15803D] dark:text-[#86EFAC] border-[#16A34A]/30'
                    : obsType === 'unavailable'
                    ? 'bg-[#F0F4F0] dark:bg-[#182C29] text-[#64736F] dark:text-[#A9BCB7] border-[#E3EAE5] dark:border-[#25403B]'
                    : 'bg-[#EFF6FF] dark:bg-[#1E3A5F]/40 text-[#1D4ED8] dark:text-[#93C5FD] border-[#2563EB]/25'
                }`}
              >
                {isMeasured
                  ? isHi
                    ? 'मापित स्टेशन (CPCB)'
                    : 'Measured Station'
                  : obsType === 'unavailable'
                  ? isHi
                    ? 'टेलीमेट्री अनुपलब्ध'
                    : 'Telemetry Unavailable'
                  : isHi
                  ? 'मॉडल्ड क्षेत्रीय ग्रिड (प्रत्यक्ष CPCB माप नहीं)'
                  : 'Modelled Atmospheric Grid (Not CPCB Measured)'}
              </span>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#172321] dark:text-white tracking-tight leading-tight">
                {isHi
                  ? 'वायु को समझें। अपने परिवार की रक्षा करें। सूचित निर्णय लें।'
                  : 'Understand the air. Protect your family. Make informed decisions.'}
              </h1>
              <p className="text-sm text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
                {isHi
                  ? currentData?.advisory_hi ||
                    'सत्यापित वायुमंडलीय डेटा के आधार पर अपने परिवार की दैनिक गतिविधियों की योजना बनाएं।'
                  : currentData?.advisory_en ||
                    'Plan outdoor activity, ventilation, and commute protection around transparent air-quality telemetry.'}
              </p>
            </div>

            {/* Provenance, Observation Time & Freshness Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
              <div className="bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl px-3.5 py-2.5">
                <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block">
                  {isHi ? 'डेटा स्रोत' : 'Source Attribution'}
                </span>
                <span className="text-[#172321] dark:text-white font-semibold truncate block mt-0.5">
                  {currentData?.source || 'Unavailable'}
                </span>
              </div>
              <div className="bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl px-3.5 py-2.5">
                <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[#247C70]" aria-hidden="true" />
                  {isHi ? 'अवलोकन समय' : 'Observation Time'}
                </span>
                <span className="text-[#172321] dark:text-white font-mono tabular-nums font-semibold truncate block mt-0.5">
                  {obsTimestamp
                    ? new Date(obsTimestamp).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })
                    : 'Unavailable'}
                </span>
              </div>
              <div className="bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl px-3.5 py-2.5">
                <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block">
                  {isHi ? 'डेटा ताज़गी' : 'Data Freshness'}
                </span>
                <span className="text-[#164E48] dark:text-[#B8E36A] font-semibold capitalize block mt-0.5">
                  {freshness}
                </span>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="pt-1 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('family-planner')}
                className="px-4 py-2.5 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white font-semibold text-xs transition flex items-center gap-1.5 shadow-sm"
              >
                <Shield className="w-4 h-4 text-[#B8E36A]" aria-hidden="true" />
                <span>{isHi ? 'फैमिली एयर ट्विन खोलें' : 'Open Family Air Twin'}</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('air-intelligence')}
                className="px-4 py-2.5 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] text-[#172321] dark:text-white font-semibold text-xs transition border border-[#E3EAE5] dark:border-[#25403B] flex items-center gap-1.5"
              >
                <Wind className="w-4 h-4 text-[#247C70] dark:text-[#B8E36A]" aria-hidden="true" />
                <span>{isHi ? 'वायु आसूचना' : 'Air Intelligence'}</span>
              </button>
              {onInspectEvidence && currentData && (
                <button
                  type="button"
                  onClick={handleInspectLiveTelemetry}
                  className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#132220] hover:bg-[#F7F9F6] dark:hover:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A] font-semibold text-xs transition border border-[#164E48]/25 dark:border-[#25403B] flex items-center gap-1.5"
                >
                  <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isHi ? 'साक्ष्य जांचें' : 'Inspect Evidence'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenVoice}
                className="px-4 py-2.5 rounded-xl bg-[#B8E36A] hover:bg-[#A6D451] text-[#103B36] font-bold text-xs transition flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isHi ? 'प्राणवीरा से बोलें' : 'Talk to PRANVYRA'}</span>
              </button>
            </div>
          </div>

          {/* Right: CPCB NAQI Metric Card */}
          <div className="w-full lg:w-[250px] shrink-0 bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 flex flex-col items-center justify-center text-center space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64736F] dark:text-[#A9BCB7]">
              CPCB Indian NAQI
            </span>
            <span className="text-5xl sm:text-6xl font-extrabold text-[#172321] dark:text-white font-mono tabular-nums tracking-tight leading-none">
              {aqi !== null ? aqi : '--'}
            </span>
            <AqiBadge aqi={aqi} category={category} size="md" />
            <div className="grid grid-cols-2 gap-2 w-full pt-2.5 border-t border-[#E3EAE5] dark:border-[#25403B]">
              <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl p-2">
                <span className="text-[10px] font-semibold text-[#64736F] dark:text-[#A9BCB7] block">
                  PM2.5
                </span>
                <span className="font-mono font-bold text-sm text-[#172321] dark:text-white tabular-nums">
                  {currentData?.pollutants?.pm25 != null ? currentData.pollutants.pm25 : '--'}
                  <span className="text-[10px] font-normal text-[#899691] ml-0.5">µg/m³</span>
                </span>
              </div>
              <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl p-2">
                <span className="text-[10px] font-semibold text-[#64736F] dark:text-[#A9BCB7] block">
                  PM10
                </span>
                <span className="font-mono font-bold text-sm text-[#172321] dark:text-white tabular-nums">
                  {currentData?.pollutants?.pm10 != null ? currentData.pollutants.pm10 : '--'}
                  <span className="text-[10px] font-normal text-[#899691] ml-0.5">µg/m³</span>
                </span>
              </div>
            </div>
            <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] font-mono">
              {aqi !== null
                ? `${isHi ? 'प्रमुख प्रदूषक' : 'Dominant'}: ${currentData?.dominant_pollutant || '--'}`
                : currentData?.provenance || 'Telemetry Unavailable'}
            </span>
          </div>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[#E3EAE5] dark:border-[#25403B] flex items-start gap-2 text-xs text-[#64736F] dark:text-[#A9BCB7]">
          <Info className="w-4 h-4 text-[#247C70] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {isHi
              ? 'पारदर्शिता सूचना: यह पर्यावरणीय निर्णय-सहायता जानकारी है, चिकित्सीय सलाह नहीं। क्षेत्रीय मॉडल्ड डेटा को कभी भी प्रत्यक्ष CPCB ग्राउंड-स्टेशन माप के रूप में प्रस्तुत नहीं किया जाता।'
              : 'Guidance Scope & Limitations: Environmental decision-support only, not clinical medical advice. Regional atmospheric models are labelled clearly and never presented as physical CPCB ground-station sensors.'}
          </p>
        </div>
      </section>

      {/* SECTION B: 6-Pollutant Intelligence Grid */}
      <section aria-label={isHi ? 'प्रमुख प्रदूषक विवरण' : 'Pollutant Intelligence Breakdown'} className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[#172321] dark:text-white">
              {isHi ? '6-प्रदूषक वायु गुणवत्ता विवरण' : '6-Pollutant Intelligence Grid'}
            </h2>
          </div>
          <span className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
            {isHi ? 'CPCB NAAQS मानक सीमाओं के सापेक्ष' : 'Compared against CPCB NAAQS benchmarks'}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {POLLUTANT_SPECS.map((spec) => {
            const rawVal = currentData?.pollutants?.[spec.key] ?? null;
            const subIdx =
              currentData?.sub_indices?.[spec.key] ??
              currentData?.sub_indices?.[spec.subIndexKey] ??
              null;
            const ratio = rawVal !== null ? rawVal / spec.cpcbLimit : 0;
            const widthPct = rawVal !== null ? Math.min(100, Math.max(6, Math.round(ratio * 100))) : 0;
            const normalizedDominant = (currentData?.dominant_pollutant || '')
              .toUpperCase()
              .replace(/[^A-Z0-9]/g, '');
            const normalizedSpecKey = spec.subIndexKey.toUpperCase().replace(/[^A-Z0-9]/g, '');
            const isDominant =
              Boolean(normalizedDominant) && normalizedDominant === normalizedSpecKey;

            return (
              <div
                key={spec.key}
                className={`bg-white dark:bg-[#132220] border rounded-2xl p-4 shadow-sm flex flex-col justify-between space-y-2.5 ${
                  isDominant
                    ? 'border-[#164E48] dark:border-[#B8E36A] ring-1 ring-[#164E48]/15'
                    : 'border-[#E3EAE5] dark:border-[#25403B]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold text-[#172321] dark:text-white block">
                      {spec.label}
                    </span>
                    <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] line-clamp-1">
                      {isHi ? spec.fullNameHi : spec.fullNameEn}
                    </span>
                  </div>
                  {isDominant && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EAF0EC] dark:bg-[#1E3531] text-[#164E48] dark:text-[#B8E36A] text-[10px] font-bold">
                      {isHi ? 'प्रमुख' : 'Peak'}
                    </span>
                  )}
                </div>

                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-xl font-extrabold font-mono text-[#172321] dark:text-white tabular-nums">
                      {rawVal !== null ? rawVal : '--'}
                    </span>
                    <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
                      {spec.unit}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#EAF0EC] dark:bg-[#182C29] overflow-hidden">
                    {rawVal !== null && (
                      <div
                        className={`h-full rounded-full transition-all ${getRatioBarColor(ratio)}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-[#64736F] dark:text-[#A9BCB7] pt-1 border-t border-[#F0F4F0] dark:border-[#1E3531]">
                  <span>{spec.limitNote}</span>
                  {subIdx !== null && (
                    <span className="font-mono font-semibold text-[#164E48] dark:text-[#B8E36A] tabular-nums">
                      SI {subIdx}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION C: 24-Hour PM2.5 Trend Line (Recharts AreaChart + currentForecast) */}
      <section
        aria-label={isHi ? '24-घंटे PM2.5 रुझान चार्ट' : '24-Hour PM2.5 Trend Area Chart'}
        className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A] shrink-0" aria-hidden="true" />
              <h2 className="text-base sm:text-lg font-bold text-[#172321] dark:text-white">
                {isHi ? '24-घंटे PM2.5 ऐतिहासिक एवं दैनिक रुझान' : '24-Hour PM2.5 Historical & Diurnal Trend'}
              </h2>
            </div>
            <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
              <span>{currentForecast?.location?.name || cityName}</span>
              <span aria-hidden="true"> · </span>
              <span>
                {currentForecast?.forecast_provenance ||
                  (isHi ? 'मॉडल श्रृंखला (Open-Meteo CAMS)' : 'Atmospheric Model Series (Open-Meteo CAMS)')}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{isHi ? 'CPCB 24h मानक: 60 µg/m³' : 'CPCB 24h NAAQS limit: 60 µg/m³'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {pm25Stats && (
              <div className="flex flex-wrap items-center gap-4 lg:border-r lg:border-[#E3EAE5] dark:lg:border-[#25403B] lg:pr-4">
                <div>
                  <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block">
                    {isHi ? 'न्यूनतम' : 'Lowest'}
                  </span>
                  <span className="font-mono font-bold text-[#16A34A] tabular-nums">
                    {pm25Stats.min} <span className="text-[10px] font-normal text-[#899691]">µg/m³</span>
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block">
                    {isHi ? 'औसत' : '24h Avg'}
                  </span>
                  <span className="font-mono font-bold text-[#172321] dark:text-white tabular-nums">
                    {pm25Stats.avg} <span className="text-[10px] font-normal text-[#899691]">µg/m³</span>
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block">
                    {isHi ? 'शिखर' : 'Peak'}
                  </span>
                  <span className="font-mono font-bold text-[#F97316] tabular-nums">
                    {pm25Stats.max} <span className="text-[10px] font-normal text-[#899691]">µg/m³</span>
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block">
                    {isHi
                      ? `बदलाव (${pm25Stats.deltaFrom}–${pm25Stats.deltaTo})`
                      : `Change (${pm25Stats.deltaFrom}–${pm25Stats.deltaTo})`}
                  </span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      pm25Stats.delta > 2
                        ? 'text-[#DC2626]'
                        : pm25Stats.delta < -2
                        ? 'text-[#16A34A]'
                        : 'text-[#172321] dark:text-white'
                    }`}
                  >
                    {pm25Stats.delta > 0 ? `+${pm25Stats.delta}` : pm25Stats.delta}{' '}
                    <span className="text-[10px] font-normal text-[#899691]">µg/m³</span>
                  </span>
                </div>
              </div>
            )}

            {pm25Stats && (
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B]">
                <button
                  type="button"
                  onClick={() => setShowAqiOverlay(false)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                    !showAqiOverlay
                      ? 'bg-[#164E48] text-white'
                      : 'text-[#64736F] dark:text-[#A9BCB7] hover:text-[#172321] dark:hover:text-white'
                  }`}
                >
                  PM2.5
                </button>
                <button
                  type="button"
                  onClick={() => setShowAqiOverlay(true)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition whitespace-nowrap ${
                    showAqiOverlay
                      ? 'bg-[#164E48] text-white'
                      : 'text-[#64736F] dark:text-[#A9BCB7] hover:text-[#172321] dark:hover:text-white'
                  }`}
                >
                  PM2.5 + NAQI
                </button>
              </div>
            )}

            {onInspectEvidence && currentForecast && pm25Stats && (
              <button
                type="button"
                onClick={handleInspectPm25Trend}
                className="px-3 py-1.5 rounded-lg bg-[#F0F4F0] dark:bg-[#182C29] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] border border-[#E3EAE5] dark:border-[#25403B] text-[#164E48] dark:text-[#B8E36A] font-semibold text-xs transition whitespace-nowrap shrink-0"
              >
                {isHi ? 'साक्ष्य जांचें' : 'Inspect Evidence'}
              </button>
            )}
          </div>
        </div>

        {isForecastLoading ? (
          <div className="h-[270px] w-full rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] animate-pulse flex items-center justify-center text-xs text-[#64736F] dark:text-[#A9BCB7]">
            {isHi ? '24-घंटे PM2.5 डेटा लोड हो रहा है...' : 'Loading 24-hour PM2.5 trend data...'}
          </div>
        ) : pm25Stats && pm25TrendSeries.length > 0 ? (
          <div className="space-y-3">
            <div className="h-[270px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={pm25TrendSeries}
                  margin={{ top: 14, right: showAqiOverlay ? 8 : 16, left: 0, bottom: 4 }}
                >
                  <defs>
                    <linearGradient id="pranvyraPm25Gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#247C70" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#247C70" stopOpacity={0.03} />
                    </linearGradient>
                    <linearGradient id="pranvyraAqiGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#F97316" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E3EAE5" strokeOpacity={0.7} vertical={false} />
                  <XAxis
                    dataKey="hour_label"
                    stroke="#899691"
                    tick={{ fill: '#64736F', fontSize: 11 }}
                    tickLine={false}
                    interval="preserveStartEnd"
                    minTickGap={24}
                  />
                  <YAxis
                    yAxisId="pm25"
                    stroke="#899691"
                    tick={{ fill: '#64736F', fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={46}
                    domain={[0, (dataMax: number) => Math.max(70, Math.ceil(dataMax * 1.15))]}
                  />
                  {showAqiOverlay && (
                    <YAxis
                      yAxisId="aqi"
                      orientation="right"
                      stroke="#899691"
                      tick={{ fill: '#F97316', fontSize: 11 }}
                      tickLine={false}
                      axisLine={false}
                      width={40}
                      domain={[0, (dataMax: number) => Math.max(150, Math.ceil(dataMax * 1.15))]}
                    />
                  )}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const pt = payload[0].payload as {
                        hour_label: string;
                        pm25: number | null;
                        aqi: number | null;
                        category: string;
                        period: 'historical' | 'current' | 'upcoming';
                      };
                      const periodLabel =
                        pt.period === 'current'
                          ? isHi
                            ? 'वर्तमान घंटा'
                            : 'Current Hour'
                          : pt.period === 'historical'
                          ? isHi
                            ? 'बीता हुआ घंटा (मॉडल्ड)'
                            : 'Elapsed (Modelled)'
                          : isHi
                          ? 'आगामी पूर्वानुमान'
                          : 'Upcoming Forecast';
                      return (
                        <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl px-3.5 py-2.5 shadow-lg text-xs space-y-1">
                          <div className="flex items-center justify-between gap-4">
                            <span className="font-mono font-bold text-[#172321] dark:text-white tabular-nums">
                              {pt.hour_label}
                            </span>
                            <span className="text-[10px] text-[#64736F] dark:text-[#A9BCB7]">
                              {periodLabel}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-[#64736F] dark:text-[#A9BCB7]">PM2.5</span>
                            <span className="font-mono font-bold text-[#164E48] dark:text-[#B8E36A] tabular-nums">
                              {pt.pm25 !== null ? `${pt.pm25} µg/m³` : 'Unavailable'}
                            </span>
                          </div>
                          {pt.aqi !== null && (
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-[#64736F] dark:text-[#A9BCB7]">CPCB NAQI</span>
                              <span className="font-mono font-semibold text-[#172321] dark:text-white tabular-nums">
                                {pt.aqi} ({pt.category})
                              </span>
                            </div>
                          )}
                        </div>
                      );
                    }}
                  />
                  {currentHourLabel && (
                    <ReferenceLine
                      yAxisId="pm25"
                      x={currentHourLabel}
                      stroke="#164E48"
                      strokeDasharray="3 3"
                      label={{
                        value: isHi ? 'अभी' : 'Now',
                        position: 'insideTopLeft',
                        fill: '#164E48',
                        fontSize: 10,
                        fontWeight: 700,
                      }}
                    />
                  )}
                  <ReferenceLine
                    yAxisId="pm25"
                    y={30}
                    stroke="#16A34A"
                    strokeDasharray="4 4"
                    label={{
                      value: 'CPCB Good (30)',
                      position: 'insideTopRight',
                      fill: '#16A34A',
                      fontSize: 10,
                    }}
                  />
                  <ReferenceLine
                    yAxisId="pm25"
                    y={60}
                    stroke="#F97316"
                    strokeDasharray="4 4"
                    label={{
                      value: 'CPCB 24h Limit (60)',
                      position: 'insideTopRight',
                      fill: '#F97316',
                      fontSize: 10,
                    }}
                  />
                  <Area
                    yAxisId="pm25"
                    type="monotone"
                    dataKey="pm25"
                    name="PM2.5 (µg/m³)"
                    stroke="#164E48"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#pranvyraPm25Gradient)"
                    dot={{ r: 2.5, fill: '#164E48', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#B8E36A', stroke: '#164E48', strokeWidth: 2 }}
                    connectNulls={false}
                  />
                  {showAqiOverlay && (
                    <Area
                      yAxisId="aqi"
                      type="monotone"
                      dataKey="aqi"
                      name="CPCB NAQI"
                      stroke="#F97316"
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      fillOpacity={1}
                      fill="url(#pranvyraAqiGradient)"
                      dot={false}
                      activeDot={{ r: 4, fill: '#F97316', stroke: '#FFFFFF', strokeWidth: 2 }}
                      connectNulls={false}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#64736F] dark:text-[#A9BCB7]">
              <span>
                {isHi
                  ? `सबसे स्वच्छ घंटा: ${pm25Stats.minHour} (${pm25Stats.min} µg/m³) · उच्चतम: ${pm25Stats.maxHour} (${pm25Stats.max} µg/m³)`
                  : `Cleanest hour: ${pm25Stats.minHour} (${pm25Stats.min} µg/m³) · Peak hour: ${pm25Stats.maxHour} (${pm25Stats.max} µg/m³)`}
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('air-intelligence')}
                className="text-[#164E48] dark:text-[#B8E36A] hover:underline font-semibold transition whitespace-nowrap"
              >
                {isHi ? '5-दिवसीय पूर्वानुमान देखें →' : 'View 5-day forecast →'}
              </button>
            </div>
          </div>
        ) : (
          <div className="h-[180px] rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] px-5 py-6 flex flex-col items-center justify-center text-center space-y-2">
            <p className="text-sm font-semibold text-[#172321] dark:text-white">
              {isHi ? '24-घंटे का PM2.5 डेटा अभी उपलब्ध नहीं है' : '24-Hour PM2.5 Trend Currently Unavailable'}
            </p>
            <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] max-w-md">
              {isHi
                ? 'ओपन-मेटियो से घंटेवार PM2.5 श्रृंखला प्राप्त नहीं हो सकी। PRANVYRA कभी भी कृत्रिम PM2.5 डेटा नहीं बनाता।'
                : 'Hourly PM2.5 series could not be loaded from Open-Meteo for this location. PRANVYRA never fabricates hourly particulate values.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('air-intelligence')}
              className="mt-1 px-3.5 py-1.5 rounded-lg bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition"
            >
              {isHi ? 'वायु विश्लेषण खोलें' : 'Open Air Intelligence'}
            </button>
          </div>
        )}
      </section>

      {/* SECTION D: Geographic Overview + Daily Clean-Air Briefing */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section
          aria-label={isHi ? 'भौगोलिक अवलोकन मानचित्र' : 'Geographic Air Quality Overview'}
          className="xl:col-span-5 bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapIcon className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#172321] dark:text-white">
                {isHi ? 'लाइव मानचित्र अवलोकन' : 'Geographic Overview'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('live-map')}
              className="text-xs font-semibold text-[#164E48] dark:text-[#B8E36A] hover:underline whitespace-nowrap"
            >
              {isHi ? 'पूर्ण मानचित्र →' : 'Full Map →'}
            </button>
          </div>

          {currentData?.location?.latitude != null && currentData?.location?.longitude != null ? (
            <GoogleAirQualityMap
              currentCity={cityName}
              latitude={currentData.location.latitude}
              longitude={currentData.location.longitude}
              cityName={cityName}
              aqi={aqi}
              category={category}
              legacyStations={currentData.nearby_stations || []}
              language={language}
              heightClass="h-64"
              avatarPreference={avatarPreference}
              userDisplayName={userDisplayName}
              userSelectedLocation={userSelectedLocation}
              onUserLocationSelect={onUserLocationSelect}
              onUserLocationRemove={onUserLocationRemove}
              enableUserPin={Boolean(onUserLocationSelect)}
            />
          ) : (
            <div className="h-64 rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex items-center justify-center text-xs text-[#64736F] dark:text-[#A9BCB7] p-4 text-center">
              {isHi
                ? 'मानचित्र लोड करने के लिए शहर के निर्देशांक प्रतीक्षित हैं।'
                : 'Awaiting verified city coordinates to render geographic overlay.'}
            </div>
          )}

          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
            {isHi
              ? 'केवल सत्यापित स्टेशन निर्देशांक ही मानचित्र पर चिह्नित किए जाते हैं। शहर-स्तरीय ओवरले वर्तमान CPCB NAQI श्रेणी दर्शाता है।'
              : 'Only verified station coordinates are plotted as pins. The city zone overlay reflects the live CPCB NAQI band.'}
          </p>
        </section>

        <div className="xl:col-span-7 pranvyra-legacy-surface">
          <DailyBriefingCard city={cityName} language={language} />
        </div>
      </div>

      {/* SECTION E: Weather & Air Quality Interaction */}
      <div className="pranvyra-legacy-surface">
        <WeatherIntelligenceCard
          city={cityName}
          lat={currentData?.location?.latitude}
          lon={currentData?.location?.longitude}
          language={language}
        />
      </div>

      {/* SECTION F: Core Platform Modules */}
      <section aria-label={isHi ? 'मुख्य मॉड्यूल' : 'Core Intelligence Modules'} className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#172321] dark:text-white">
            {isHi ? 'परिवार सुरक्षा और निर्णय मॉड्यूल' : 'Household Protection & Intelligence Modules'}
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('evidence-ledger')}
            className="text-xs font-semibold text-[#164E48] dark:text-[#B8E36A] hover:underline"
          >
            {isHi ? 'साक्ष्य लेजर देखें →' : 'View Evidence Ledger →'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickModules.map((mod) => {
            const IconComp = mod.icon;
            return (
              <button
                key={mod.tab}
                type="button"
                onClick={() => onNavigateTab(mod.tab)}
                className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70] dark:hover:border-[#B8E36A]/60 rounded-2xl p-5 text-left transition shadow-sm hover:shadow-md group"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="p-2.5 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A]">
                    <IconComp className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <ChevronRight
                    className="w-4 h-4 text-[#899691] group-hover:text-[#164E48] dark:group-hover:text-[#B8E36A] transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="text-sm font-bold text-[#172321] dark:text-white group-hover:text-[#164E48] dark:group-hover:text-[#B8E36A] transition">
                  {mod.title}
                </h3>
                <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] mt-1 leading-relaxed">
                  {mod.desc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* SECTION G: 3 Practical Clean-Air Rules for Indian Households */}
      <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-[#172321] dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          <span>
            {isHi
              ? 'भारतीय घरों के लिए 3 व्यावहारिक स्वच्छ-वायु नियम'
              : '3 Essential Clean-Air Practices for Indian Households'}
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#F7F9F6] dark:bg-[#182C29] rounded-xl p-4 border border-[#E3EAE5] dark:border-[#25403B] space-y-1.5">
            <span className="font-bold text-[#164E48] dark:text-[#B8E36A] block">
              {isHi ? '1. सूखी झाड़ू के बजाय गीला पोंछा' : '1. Wet Mopping Over Dry Sweeping'}
            </span>
            <p className="text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
              {isHi
                ? 'सूखी झाड़ू जमे हुए PM2.5 धूल कणों को फिर से हवा में उड़ाती है। गीले माइक्रोफाइबर कपड़े से पोंछा लगाने से कण भौतिक रूप से साफ हो जाते हैं।'
                : 'Dry sweeping resuspends settled fine dust back into family breathing zones. Wet microfiber mopping physically captures particulate matter at zero extra cost.'}
            </p>
          </div>

          <div className="bg-[#F7F9F6] dark:bg-[#182C29] rounded-xl p-4 border border-[#E3EAE5] dark:border-[#25403B] space-y-1.5">
            <span className="font-bold text-[#164E48] dark:text-[#B8E36A] block">
              {isHi ? '2. दोपहर की वेंटिलेशन खिड़की' : '2. Afternoon Ventilation Window'}
            </span>
            <p className="text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
              {isHi
                ? 'दोपहर 12:30 से 3:30 के बीच सौर ताप से सतही व्युत्क्रमण (inversion) ऊपर उठता है। सुबह के यातायात और देर रात के समय खिड़कियां बंद रखें।'
                : 'Solar heating lifts surface thermal inversion between 12:30 PM and 3:30 PM, creating a safer cross-ventilation window than early-morning rush hours.'}
            </p>
          </div>

          <div className="bg-[#F7F9F6] dark:bg-[#182C29] rounded-xl p-4 border border-[#E3EAE5] dark:border-[#25403B] space-y-1.5">
            <span className="font-bold text-[#164E48] dark:text-[#B8E36A] block">
              {isHi ? '3. यात्रा में N95 मास्क सुरक्षा' : '3. Shield Commuters with N95'}
            </span>
            <p className="text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
              {isHi
                ? 'दोपहिया चालक और ऑटो यात्री सीधे डीजल धुएं के संपर्क में रहते हैं। कपड़े का रूमाल सूक्ष्म PM2.5 नहीं रोकता; सही फिट वाला N95 मास्क पहनें।'
                : 'Two-wheeler riders and auto commuters sit directly in traffic exhaust plumes. Cloth scarves filter very little PM2.5; use a well-fitted N95/KN95 mask.'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => onNavigateTab('green-impact')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A] hover:underline"
          >
            <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHi ? 'हरित प्रभाव सिम्युलेटर खोलें →' : 'Explore Green Impact Tracker →'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
