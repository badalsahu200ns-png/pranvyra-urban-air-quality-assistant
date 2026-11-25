import React, { useState, useEffect } from 'react';
import {
  Search,
  Wind,
  Droplets,
  Thermometer,
  ShieldAlert,
  Sliders,
  CheckCircle,
  AlertTriangle,
  Radio,
  Clock,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  MapPin
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { AqiBadge } from '../common/AqiBadge';
import { GoogleAirQualityMap } from '../maps/GoogleAirQualityMap';
import { RoutePlannerCard } from './RoutePlannerCard';
import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  AvatarPreference,
  EvidenceRecord,
  SimulationResponse,
  Language,
  UserSelectedMapLocation,
} from '../../types';
import { fetchAirQualityForecast, runScenarioSimulation } from '../../services/api';
import { translations } from '../../i18n/translations';

interface AirIntelligenceProps {
  currentData: AirQualityCurrentResponse | null;
  language: Language;
  onCitySearch: (city: string) => void;
  isLoading: boolean;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
  onAskCopilot?: (prompt: string) => void;
  avatarPreference?: AvatarPreference;
  userDisplayName?: string;
  userSelectedLocation?: UserSelectedMapLocation | null;
  onUserLocationSelect?: (loc: UserSelectedMapLocation) => void;
  onUserLocationRemove?: () => void;
}

const QUICK_CITIES = [
  'Bhubaneswar',
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Hyderabad',
  'Lucknow',
  'Patna',
  'Pune',
];

export const AirIntelligence: React.FC<AirIntelligenceProps> = ({
  currentData,
  language,
  onCitySearch,
  isLoading,
  onInspectEvidence,
  avatarPreference = 'neutral',
  userDisplayName = '',
  userSelectedLocation = null,
  onUserLocationSelect,
  onUserLocationRemove,
}) => {
  const t = translations[language];
  const [searchInput, setSearchInput] = useState('');
  const [forecast, setForecast] = useState<AirQualityForecastResponse | null>(null);

  // Scenario Simulator State
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [simName, setSimName] = useState('Heavy Winter Inversion');
  const [simPm25, setSimPm25] = useState(185);
  const [simPm10, setSimPm10] = useState(290);
  const [simNo2, setSimNo2] = useState(65);
  const [simSo2, setSimSo2] = useState(25);
  const [simCo, setSimCo] = useState(2.2);
  const [simO3, setSimO3] = useState(45);
  const [simResult, setSimResult] = useState<SimulationResponse | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  // Fetch forecast when city changes
  useEffect(() => {
    let cancelled = false;
    if (
      currentData &&
      Number.isFinite(currentData.location.latitude) &&
      Number.isFinite(currentData.location.longitude) &&
      !(currentData.location.latitude === 0 && currentData.location.longitude === 0)
    ) {
      fetchAirQualityForecast(
        currentData.location.latitude,
        currentData.location.longitude,
        currentData.location.name
      )
        .then((res) => {
          if (!cancelled) setForecast(res);
        })
        .catch((err) => {
          if (!cancelled) {
            console.warn(err);
            setForecast(null);
          }
        });
    } else {
      setForecast(null);
    }
    return () => {
      cancelled = true;
    };
  }, [currentData?.location.name, currentData?.location.latitude, currentData?.location.longitude]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      onCitySearch(searchInput.trim());
      setSearchInput('');
    }
  };

  const handleRunSimulation = async () => {
    setIsSimulating(true);
    try {
      const res = await runScenarioSimulation({
        scenario_name: simName,
        pm25: Number(simPm25),
        pm10: Number(simPm10),
        no2: Number(simNo2),
        so2: Number(simSo2),
        co: Number(simCo),
        o3: Number(simO3),
      });
      setSimResult(res);
    } catch (e) {
      console.error('Simulation error', e);
    } finally {
      setIsSimulating(false);
    }
  };

  if (!currentData && isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm animate-pulse">{t.common.loading}</p>
      </div>
    );
  }

  const p = currentData?.pollutants;
  const w = currentData?.weather;

  const pollutantCards = [
    { key: 'pm25', name: 'PM2.5', value: p?.pm25, unit: 'µg/m³', limit: 'Good ≤30 · 24h NAAQS 60 µg/m³', si: currentData?.sub_indices?.pm25, desc: 'Fine respirable particles' },
    { key: 'pm10', name: 'PM10', value: p?.pm10, unit: 'µg/m³', limit: 'Good ≤50 · 24h NAAQS 100 µg/m³', si: currentData?.sub_indices?.pm10, desc: 'Coarse dust & road soot' },
    { key: 'no2', name: 'NO2', value: p?.no2, unit: 'µg/m³', limit: 'Good ≤40 · 24h NAAQS 80 µg/m³', si: currentData?.sub_indices?.no2, desc: 'Vehicular tailpipe emission' },
    { key: 'so2', name: 'SO2', value: p?.so2, unit: 'µg/m³', limit: 'Good ≤40 · 24h NAAQS 80 µg/m³', si: currentData?.sub_indices?.so2, desc: 'Industrial coal/diesel gas' },
    { key: 'co', name: 'CO', value: p?.co, unit: 'mg/m³', limit: 'Good ≤1.0 · 8h NAAQS 2.0 mg/m³', si: currentData?.sub_indices?.co, desc: 'Incomplete combustion smoke' },
    { key: 'o3', name: 'Ozone (O3)', value: p?.o3, unit: 'µg/m³', limit: 'Good ≤50 · 8h NAAQS 100 µg/m³', si: currentData?.sub_indices?.o3, desc: 'Ground photochemical oxidant' },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Search & Quick Cities Bar */}
      <div className="bg-[#0F1E36]/90 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-lg space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none transition"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition shadow-md shadow-emerald-500/20"
          >
            {language === 'hi' ? 'खोजें' : 'Search'}
          </button>
        </form>

        {/* Quick select pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1 text-xs">
          <span className="text-slate-400 font-semibold">{t.common.quickCities}</span>
          {QUICK_CITIES.map((c) => (
            <button
              key={c}
              onClick={() => onCitySearch(c)}
              className={`px-2.5 py-1 rounded-full border transition ${
                currentData?.location.name.toLowerCase() === c.toLowerCase()
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold'
                  : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:border-slate-500'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Data Availability Alert */}
      {currentData?.status === 'unavailable' && (
        <div className="bg-amber-950/40 border border-amber-500/40 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-amber-300">
              {language === 'hi' ? 'लाइव डेटा उपलब्ध नहीं है' : 'Live Telemetry Unavailable'}
            </p>
            <p className="mt-0.5 text-amber-100/90">
              {currentData.error_detail || currentData.advisory_en}
            </p>
          </div>
        </div>
      )}

      {/* Hero AQI Status Card */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0F1E36] to-[#0B132B] border border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl">
        {/* Subtle background glow */}
        <div
          className="absolute -right-20 -top-20 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: currentData?.color || '#10B981' }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          {/* Main Score Column */}
          <div className="space-y-3 lg:col-span-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <MapPin className="w-4 h-4 text-emerald-400" />
              <span>{currentData?.location.name}, {currentData?.location.state || 'India'}</span>
              <span className="text-slate-600">•</span>
              <span className="bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded text-[10px] border border-emerald-500/30">
                CPCB NAQI STANDARD
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <span className="text-6xl sm:text-7xl font-black text-white font-['Plus_Jakarta_Sans',sans-serif]">
                {currentData?.aqi !== null ? currentData?.aqi : '--'}
              </span>
              <div className="space-y-1">
                <AqiBadge aqi={currentData?.aqi ?? null} category={currentData?.category || 'Unavailable'} size="lg" />
                <p className="text-xs text-slate-300 font-medium">
                  {language === 'hi' ? currentData?.advisory_hi : currentData?.advisory_en}
                </p>
              </div>
            </div>

            {/* Dominant Pollutant & Weather row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block">{t.hero.dominantPollutant}</span>
                <span className="text-base font-bold text-amber-400">{currentData?.dominant_pollutant || '--'}</span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-rose-400" /> {t.hero.temp}
                </span>
                <span className="text-base font-bold text-white">
                  {w?.temperature_c != null ? `${w.temperature_c}°C` : '--'}
                </span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-cyan-400" /> {t.hero.humidity}
                </span>
                <span className="text-base font-bold text-white">
                  {w?.relative_humidity != null ? `${w.relative_humidity}%` : '--'}
                </span>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-emerald-400" /> {t.hero.wind}
                </span>
                <span className="text-base font-bold text-white">
                  {w?.wind_speed_kmh != null ? `${w.wind_speed_kmh} km/h` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Column: Scenario Simulator Button & Provenance Notice */}
          <div className="bg-slate-900/70 border border-slate-800/80 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
              {t.common.provenance}
            </h4>
            <div className="space-y-1.5 text-xs text-slate-400">
              <p><strong className="text-slate-300">Standard:</strong> CPCB NAQI Piecewise Sub-Index</p>
              <p><strong className="text-slate-300">Observation Source:</strong> {currentData?.source || 'Unavailable'}</p>
              <p><strong className="text-slate-300">Classification:</strong> {currentData?.provenance || 'Unavailable'}</p>
              {currentData?.observation_type && (
                <p>
                  <strong className="text-slate-300">Type / Freshness:</strong>{' '}
                  <span className="uppercase font-semibold text-cyan-300">{currentData.observation_type}</span> ({currentData.freshness_status || 'unknown'})
                </p>
              )}
              <p className="text-[11px] text-slate-400 pt-1 font-mono tabular-nums">
                Observed: {currentData?.observation_timestamp ? new Date(currentData.observation_timestamp).toLocaleString('en-IN', { hour12: true }) : currentData?.timestamp ? new Date(currentData.timestamp).toLocaleString('en-IN', { hour12: true }) : 'Unavailable'}
              </p>
            </div>

            <div className="space-y-2 pt-1">
              {onInspectEvidence && currentData && (
                <button
                  type="button"
                  onClick={() => {
                    const obsType = (currentData.observation_type || 'modelled').toLowerCase();
                    onInspectEvidence(
                      {
                        rule_id: 'CPCB_NAQI_MULTI_POLLUTANT',
                        data_source: currentData.source || 'Unavailable',
                        observation_timestamp: currentData.observation_timestamp || currentData.timestamp || null,
                        evaluated_at: new Date().toISOString(),
                        relevant_pollutant: currentData.dominant_pollutant || 'PM2.5 / PM10',
                        pollutant_value: currentData.aqi,
                        pollutant_unit: 'CPCB NAQI',
                        data_classification:
                          obsType === 'measured'
                            ? 'MEASURED'
                            : obsType === 'forecast'
                            ? 'FORECAST'
                            : obsType === 'unavailable'
                            ? 'UNAVAILABLE'
                            : 'MODELLED',
                        calculation_assumptions:
                          'Indian CPCB NAQI (2014) takes the maximum sub-index across monitored criteria pollutants, requiring PM2.5 or PM10 presence.',
                        reason: currentData.advisory_en,
                        confidence: currentData.aqi === null ? 'INSUFFICIENT_DATA' : obsType === 'measured' ? 'HIGH' : 'MODERATE',
                        limitations:
                          'Open-Meteo regional CAMS model output is never presented as measured physical CPCB station telemetry. Nearby CAAQMS stations are shown as reference registry locations.',
                      },
                      `${currentData.location.name} — Multi-Pollutant NAQI Provenance`
                    );
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-xs font-bold text-cyan-200 transition flex items-center justify-center gap-1.5"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>{language === 'hi' ? 'एयर एविडेंस लेजर खोलें' : 'Inspect Air Evidence Ledger'}</span>
                </button>
              )}

              <button
                onClick={() => setIsSimulatorOpen(true)}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-500 text-xs font-bold text-emerald-400 transition flex items-center justify-center gap-1.5"
              >
                <Sliders className="w-4 h-4" />
                <span>{language === 'hi' ? 'व्हाट-इफ परिदृश्य सिम्युलेटर' : 'What-If Scenario Simulator'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Pollutant Sub-Index Breakdown Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white">
            {language === 'hi' ? 'प्रमुख प्रदूषक स्तर एवं सीपीसीबी सब-इंडेक्स' : 'Criteria Pollutants & CPCB Sub-Indices'}
          </h3>
          <span className="text-xs text-slate-400">
            {language === 'hi' ? 'सीपीसीबी 24-घंटे मानक' : 'CPCB 24-hr Standards'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pollutantCards.map((item) => {
            const hasVal = item.value !== null && item.value !== undefined;
            return (
              <div
                key={item.key}
                className="bg-[#0F1E36] border border-slate-800 hover:border-slate-700 rounded-2xl p-4 transition shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-white">{item.name}</span>
                  {item.si !== null && item.si !== undefined ? (
                    <span className="text-xs font-mono font-bold bg-slate-800 text-emerald-400 px-2 py-0.5 rounded border border-slate-700">
                      Sub-Index {item.si}
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">Unmonitored</span>
                  )}
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-white">
                    {hasVal ? item.value : '--'}
                  </span>
                  <span className="text-xs text-slate-400">{item.unit}</span>
                </div>

                <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/80">
                  <span>Safe Limit: {item.limit}</span>
                  <span className="text-slate-500 truncate max-w-[130px]">{item.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 24-Hour Diurnal Curve & 5-Day Projection Charts */}
      {forecast && (forecast.status === 'unavailable' || (forecast.hourly_trends.length === 0 && forecast.daily_projections.length === 0)) ? (
        <div className="bg-[#0F1E36] border border-amber-500/30 rounded-2xl p-5 text-xs text-amber-200 flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {forecast.error_detail || 'Live air-quality forecast data is currently unavailable from the upstream model.'}
          </span>
        </div>
      ) : forecast && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 24-Hour Trend */}
          <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                {language === 'hi' ? '24-घंटे वायु गुणवत्ता प्रवृत्ति' : '24-Hour AQI Diurnal Curve'}
              </h4>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Atmospheric Model
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecast.hourly_trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.6} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="hour_label" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} tickLine={false} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B132B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                    labelStyle={{ color: '#94A3B8' }}
                  />
                  <Area type="monotone" dataKey="aqi" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#aqiGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-400 italic">
              Notice the diurnal peak during early morning surface thermal inversion (6 AM - 8:30 AM).
            </p>
          </div>

          {/* 5-Day Forecast Projection */}
          <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-400" />
                {language === 'hi' ? '5-दिवसीय प्रक्षेपण' : '5-Day Forecast Projections'}
              </h4>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                Daily Range
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecast.daily_projections} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="day_label" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0B132B', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }}
                    labelStyle={{ color: '#94A3B8' }}
                  />
                  <Bar dataKey="avg_aqi" name="Avg AQI" radius={[6, 6, 0, 0]}>
                    {forecast.daily_projections.map((entry, index) => {
                      const avgAqi = entry.avg_aqi ?? 0;
                      const color = avgAqi > 200 ? '#F97316' : avgAqi > 100 ? '#F59E0B' : '#10B981';
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-slate-400 italic">
              Chemical transport assimilation accounts for regional wind trajectories and boundary layer height.
            </p>
          </div>
        </div>
      )}

      {/* Interactive Environmental Ground Map & Monitoring Stations */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-white flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-400" />
            {language === 'hi' ? 'इंटरैक्टिव ग्राउंड मैप एवं स्टेशन' : 'Interactive Ground Map & CAAQMS Stations'}
          </h4>
          <span className="text-xs text-slate-400 font-mono">
            {currentData?.location?.name}
            {typeof currentData?.location?.latitude === 'number' &&
            Number.isFinite(currentData.location.latitude) &&
            typeof currentData?.location?.longitude === 'number' &&
            Number.isFinite(currentData.location.longitude)
              ? ` [${currentData.location.latitude.toFixed(2)}°N, ${currentData.location.longitude.toFixed(2)}°E]`
              : ''}
          </span>
        </div>

        {/* Map */}
        {currentData && (
          <GoogleAirQualityMap
            currentCity={currentData.location.name}
            latitude={currentData.location.latitude}
            longitude={currentData.location.longitude}
            cityName={currentData.location.name}
            aqi={currentData.aqi}
            category={currentData.category}
            legacyStations={currentData.nearby_stations}
            language={language}
            heightClass="h-80"
            avatarPreference={avatarPreference}
            userDisplayName={userDisplayName}
            userSelectedLocation={userSelectedLocation}
            onUserLocationSelect={onUserLocationSelect}
            onUserLocationRemove={onUserLocationRemove}
            enableUserPin={Boolean(onUserLocationSelect)}
          />
        )}

        {/* Stations List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {currentData?.nearby_stations && currentData.nearby_stations.length > 0 ? (
            currentData.nearby_stations.map((st) => (
              <div
                key={st.id}
                className="bg-slate-900/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between text-xs"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-white block">{st.name}</span>
                  <span className="text-slate-400 block text-[11px]">
                    {st.city}, {st.state} • {st.distance_km} km away
                  </span>
                  <span className="text-[10px] text-emerald-400 font-mono">
                    {st.source} [{st.provenance}]
                  </span>
                </div>
                <span
                  className={`px-2 py-1 rounded text-[10px] font-bold border shrink-0 ${
                    st.provenance === 'MEASURED'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-slate-800 text-amber-300 border-slate-700'
                  }`}
                >
                  {st.provenance === 'MEASURED' ? 'Live Telemetry' : 'Reference Registry'}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-slate-400">No active physical stations located in immediate radius.</p>
          )}
        </div>
      </div>

      {/* Exposure-Aware Route Planner Component (AQI-Navigation / Green Paths) */}
      <RoutePlannerCard
        currentCity={currentData?.location.name || 'Bhubaneswar'}
        language={language}
      />

      {/* What-If Scenario Simulator Modal */}
      {isSimulatorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
        >
          <div className="bg-[#0F1E36] border border-slate-700 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-5 text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-emerald-400" />
                  What-If Environmental Scenario Simulator
                </h3>
                <span className="text-[11px] text-amber-400 font-mono uppercase tracking-wider block">
                  ⚠️ STRICTLY SIMULATED — Does not alter live telemetry
                </span>
              </div>
              <button
                onClick={() => setIsSimulatorOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Sliders for Pollutant Concentrations */}
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>PM2.5 (Fine Particulate): {simPm25} µg/m³</span>
                  <span className="text-slate-400">Safe: ≤30</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="500"
                  value={simPm25}
                  onChange={(e) => setSimPm25(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold mb-1">
                  <span>PM10 (Coarse Dust): {simPm10} µg/m³</span>
                  <span className="text-slate-400">Safe: ≤50</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="600"
                  value={simPm10}
                  onChange={(e) => setSimPm10(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-400 mb-1">NO2 (µg/m³)</label>
                  <input
                    type="number"
                    value={simNo2}
                    onChange={(e) => setSimNo2(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">CO (mg/m³)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={simCo}
                    onChange={(e) => setSimCo(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>
              </div>
            </div>

            {/* Simulation Result Box */}
            {simResult && (
              <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase font-bold text-amber-400">
                    SIMULATED OUTCOME:
                  </span>
                  <span className="text-lg font-black text-white">
                    AQI {simResult.aqi} ({simResult.category})
                  </span>
                </div>
                <p className="text-xs text-slate-300">
                  Dominant Driver: <strong>{simResult.dominant_pollutant}</strong>
                </p>
                <p className="text-xs text-slate-400">{simResult.advisory_en}</p>
                <span className="text-[10px] text-slate-500 block font-mono">
                  {simResult.provenance_warning}
                </span>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setIsSimulatorOpen(false)}
                className="px-4 py-2 rounded-lg text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
              <button
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="px-6 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs tracking-wider transition"
              >
                {isSimulating ? 'Computing CPCB NAQI...' : 'Calculate Scenario AQI'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
