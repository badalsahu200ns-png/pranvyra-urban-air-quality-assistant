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
import { AirQualityMap } from '../common/AirQualityMap';
import { EnvironmentalAlertsBanner } from '../common/EnvironmentalAlertsBanner';
import { RoutePlannerCard } from './RoutePlannerCard';
import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  SimulationResponse,
  Language
} from '../../types';
import { fetchAirQualityForecast, isValidCoordinatePair, runScenarioSimulation } from '../../services/api';
import { translations } from '../../i18n/translations';

interface AirIntelligenceProps {
  currentData: AirQualityCurrentResponse | null;
  language: Language;
  onCitySearch: (city: string) => void;
  isLoading: boolean;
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

  // Fetch forecast when city changes (strictly guard against missing / Null Island coords)
  useEffect(() => {
    const lat = currentData?.location?.latitude;
    const lon = currentData?.location?.longitude;
    if (currentData && isValidCoordinatePair(lat, lon)) {
      fetchAirQualityForecast(
        lat,
        lon,
        currentData.location.name
      ).then(setForecast).catch(console.warn);
    } else {
      setForecast(null);
    }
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
        <div className="w-12 h-12 border-4 border-brand border-t-transparent rounded-full animate-spin"></div>
        <p className="text-ink-secondary text-sm animate-pulse">{t.common.loading}</p>
      </div>
    );
  }

  const p = currentData?.pollutants;
  const w = currentData?.weather;

  const pollutantCards = [
    { key: 'pm25', name: 'PM2.5', value: p?.pm25, unit: 'µg/m³', limit: '30 µg/m³ (CPCB)', si: currentData?.sub_indices.pm25, desc: 'Fine respirable particles' },
    { key: 'pm10', name: 'PM10', value: p?.pm10, unit: 'µg/m³', limit: '50 µg/m³ (CPCB)', si: currentData?.sub_indices.pm10, desc: 'Coarse dust & road soot' },
    { key: 'no2', name: 'NO2', value: p?.no2, unit: 'µg/m³', limit: '40 µg/m³ (CPCB)', si: currentData?.sub_indices.no2, desc: 'Vehicular tailpipe emission' },
    { key: 'so2', name: 'SO2', value: p?.so2, unit: 'µg/m³', limit: '40 µg/m³ (CPCB)', si: currentData?.sub_indices.so2, desc: 'Industrial coal/diesel gas' },
    { key: 'co', name: 'CO', value: p?.co, unit: 'mg/m³', limit: '1.0 mg/m³ (CPCB)', si: currentData?.sub_indices.co, desc: 'Incomplete combustion smoke' },
    { key: 'o3', name: 'Ozone (O3)', value: p?.o3, unit: 'µg/m³', limit: '50 µg/m³ (CPCB)', si: currentData?.sub_indices.o3, desc: 'Ground photochemical oxidant' },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Search & Quick Cities Bar */}
      <div className="ui-card p-4 sm:p-5 space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              aria-label={t.common.searchPlaceholder}
              className="ui-input pl-10 pr-4 py-2.5"
            />
          </div>
          <button
            type="submit"
            className="w-full sm:w-auto ui-btn-primary px-6 py-2.5"
          >
            {language === 'hi' ? 'खोजें' : 'Search'}
          </button>
        </form>

        {/* Quick select pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1 text-xs">
          <span className="text-ink-secondary font-semibold">{t.common.quickCities}</span>
          {QUICK_CITIES.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={currentData?.location.name.toLowerCase() === c.toLowerCase()}
              onClick={() => onCitySearch(c)}
              className={`px-3 py-1 rounded-full border font-medium transition ${
                currentData?.location.name.toLowerCase() === c.toLowerCase()
                  ? 'bg-brand text-brand-fg border-transparent font-bold shadow-sm'
                  : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Data Availability Alert */}
      {currentData?.status === 'unavailable' && (
        <div role="alert" className="ui-badge-warn rounded-2xl p-4 flex items-start gap-3 text-xs">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-ink">
              {language === 'hi' ? 'लाइव डेटा उपलब्ध नहीं है' : 'Live Telemetry Unavailable'}
            </p>
            <p className="mt-0.5 text-ink-secondary">
              {currentData.error_detail || currentData.advisory_en}
            </p>
          </div>
        </div>
      )}

      {/* Hero AQI Status Card */}
      <div className="relative overflow-hidden ui-card p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          {/* Main Score Column */}
          <div className="space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-secondary">
              <MapPin className="w-4 h-4 text-brand shrink-0" />
              <span>{currentData?.location.name}, {currentData?.location.state || 'India'}</span>
              <span className="text-ink-muted">•</span>
              <span className="ui-badge-good px-2 py-0.5 rounded text-[10px] font-bold">
                CPCB NAQI STANDARD
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <span className="text-5xl sm:text-7xl font-black text-ink font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
                {currentData?.aqi != null ? currentData.aqi : '--'}
              </span>
              <div className="space-y-1">
                <AqiBadge
                  aqi={currentData?.aqi ?? null}
                  category={currentData?.category || (language === 'hi' ? 'डेटा अनुपलब्ध' : 'Data Unavailable')}
                  size="lg"
                />
                <p className="text-xs text-ink-secondary font-medium">
                  {language === 'hi' ? currentData?.advisory_hi : currentData?.advisory_en}
                </p>
              </div>
            </div>

            {/* Dominant Pollutant & Weather row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3">
              <div className="ui-card-secondary p-3">
                <span className="text-xs text-ink-secondary block">{t.hero.dominantPollutant}</span>
                <span className="text-base font-bold text-[var(--status-warn-fg)]">{currentData?.dominant_pollutant || '--'}</span>
              </div>
              <div className="ui-card-secondary p-3">
                <span className="text-xs text-ink-secondary block flex items-center gap-1">
                  <Thermometer className="w-3.5 h-3.5 text-[var(--status-danger-fg)]" /> {t.hero.temp}
                </span>
                <span className="text-base font-bold text-ink tabular-nums">
                  {w?.temperature_c != null ? `${w.temperature_c}°C` : '--'}
                </span>
              </div>
              <div className="ui-card-secondary p-3">
                <span className="text-xs text-ink-secondary block flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-[var(--status-info-fg)]" /> {t.hero.humidity}
                </span>
                <span className="text-base font-bold text-ink tabular-nums">
                  {w?.relative_humidity != null ? `${w.relative_humidity}%` : '--'}
                </span>
              </div>
              <div className="ui-card-secondary p-3">
                <span className="text-xs text-ink-secondary block flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-brand" /> {t.hero.wind}
                </span>
                <span className="text-base font-bold text-ink tabular-nums">
                  {w?.wind_speed_kmh != null ? `${w.wind_speed_kmh} km/h` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Action Column: Scenario Simulator Button & Provenance Notice */}
          <div className="ui-card-secondary p-5 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-ink flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-brand animate-pulse shrink-0" />
              {t.common.provenance}
            </h4>
            <div className="space-y-1.5 text-xs text-ink-secondary">
              <p><strong className="text-ink">Methodology:</strong> CPCB NAQI Piecewise Sub-Index</p>
              <p><strong className="text-ink">Observation Source:</strong> {currentData?.source || 'Unavailable'}</p>
              <p><strong className="text-ink">Classification:</strong> {currentData?.provenance || 'Unavailable'}</p>
              {currentData?.observation_type && (
                <p>
                  <strong className="text-ink">Type / Freshness:</strong>{' '}
                  {currentData.observation_type} ({currentData.freshness_status || 'unknown'})
                </p>
              )}
              <p className="text-xs text-ink-secondary pt-1 font-mono">
                Updated: {currentData?.timestamp ? new Date(currentData.timestamp).toLocaleTimeString() : 'Unavailable'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsSimulatorOpen(true)}
              className="w-full ui-btn-secondary text-xs text-brand"
            >
              <Sliders className="w-4 h-4" />
              <span>{language === 'hi' ? 'व्हाट-इफ परिदृश्य सिम्युलेटर' : 'What-If Scenario Simulator'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Multi-Pollutant Sub-Index Breakdown Cards */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-ink">
            {language === 'hi' ? 'प्रमुख प्रदूषक स्तर एवं सीपीसीबी सब-इंडेक्स' : 'Criteria Pollutants & CPCB Sub-Indices'}
          </h3>
          <span className="text-xs text-ink-secondary font-medium">
            {language === 'hi' ? 'सीपीसीबी 24-घंटे मानक' : 'CPCB 24-hr Standards'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pollutantCards.map((item) => {
            const hasVal = item.value !== null && item.value !== undefined;
            return (
              <div
                key={item.key}
                className="bg-surface border border-token hover:border-brand rounded-2xl p-4 transition shadow-sm space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-ink">{item.name}</span>
                  {item.si ? (
                    <span className="ui-badge-good text-xs font-mono font-bold px-2 py-0.5 rounded">
                      Sub-Index {item.si}
                    </span>
                  ) : (
                    <span className="text-xs text-ink-muted font-medium">Unmonitored</span>
                  )}
                </div>

                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-extrabold text-ink tabular-nums">
                    {hasVal ? item.value : '--'}
                  </span>
                  <span className="text-xs text-ink-secondary">{item.unit}</span>
                </div>

                <div className="text-xs text-ink-secondary flex items-center justify-between gap-2 pt-1.5 border-t border-token">
                  <span>Safe Limit: {item.limit}</span>
                  <span className="text-ink-muted truncate max-w-[140px]">{item.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 24-Hour Diurnal Curve & 5-Day Projection Charts */}
      {forecast && (forecast.status === 'unavailable' || (forecast.hourly_trends.length === 0 && forecast.daily_projections.length === 0)) ? (
        <div role="status" className="ui-card border-[var(--status-warn-border)] p-5 text-xs text-[var(--status-warn-fg)] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {forecast.error_detail || 'Live air-quality forecast data is currently unavailable from the upstream model.'}
          </span>
        </div>
      ) : forecast && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 24-Hour Trend */}
          <div className="ui-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-ink flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand shrink-0" />
                {language === 'hi' ? '24-घंटे वायु गुणवत्ता प्रवृत्ति' : '24-Hour AQI Diurnal Curve'}
              </h4>
              <span className="text-xs text-ink-secondary uppercase tracking-wider font-semibold">
                Atmospheric Model
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={forecast.hourly_trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="aqiGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.5} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="hour_label" stroke="var(--chart-axis)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--chart-axis)" fontSize={11} tickLine={false} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: 'var(--text-secondary)' }}
                  />
                  <Area type="monotone" dataKey="aqi" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#aqiGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-ink-secondary italic">
              Notice the diurnal peak during early morning surface thermal inversion (6 AM - 8:30 AM).
            </p>
          </div>

          {/* 5-Day Forecast Projection */}
          <div className="ui-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-ink flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand shrink-0" />
                {language === 'hi' ? '5-दिवसीय प्रक्षेपण' : '5-Day Forecast Projections'}
              </h4>
              <span className="text-xs text-ink-secondary uppercase tracking-wider font-semibold">
                Daily Range
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={forecast.daily_projections} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="day_label" stroke="var(--chart-axis)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--chart-axis)" fontSize={11} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    labelStyle={{ color: 'var(--text-secondary)' }}
                  />
                  <Bar dataKey="avg_aqi" name="Avg AQI" radius={[6, 6, 0, 0]}>
                    {forecast.daily_projections.map((entry, index) => {
                      const avgAqi = entry.avg_aqi;
                      const color =
                        avgAqi == null
                          ? '#9CA3AF'
                          : avgAqi <= 50
                          ? '#10B981'
                          : avgAqi <= 100
                          ? '#84CC16'
                          : avgAqi <= 200
                          ? '#F59E0B'
                          : avgAqi <= 300
                          ? '#F97316'
                          : avgAqi <= 400
                          ? '#EF4444'
                          : '#7F1D1D';
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-ink-secondary italic">
              Chemical transport assimilation accounts for regional wind trajectories and boundary layer height.
            </p>
          </div>
        </div>
      )}

      {/* Environmental & Low-Visibility / Inversion Alerts */}
      <EnvironmentalAlertsBanner currentData={currentData} language={language} />

      {/* Interactive Environmental Ground Map & Monitoring Stations */}
      <div className="ui-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-ink flex items-center gap-2">
            <MapPin className="w-4 h-4 text-brand shrink-0" />
            {language === 'hi' ? 'इंटरैक्टिव ग्राउंड मैप एवं स्टेशन' : 'Interactive Ground Map & CAAQMS Stations'}
          </h4>
          <span className="text-xs text-ink-secondary font-mono">
            {currentData?.location.name}{' '}
            {isValidCoordinatePair(currentData?.location.latitude, currentData?.location.longitude)
              ? `[${Math.abs(currentData?.location.latitude as number).toFixed(2)}°${(currentData?.location.latitude as number) >= 0 ? 'N' : 'S'}, ${Math.abs(currentData?.location.longitude as number).toFixed(2)}°${(currentData?.location.longitude as number) >= 0 ? 'E' : 'W'}]`
              : `(${t.map.coordsUnavailable})`}
          </span>
        </div>

        {/* Map */}
        {currentData && (
          <AirQualityMap
            latitude={currentData.location.latitude ?? null}
            longitude={currentData.location.longitude ?? null}
            cityName={currentData.location.name}
            aqi={currentData.aqi}
            category={currentData.category}
            stations={currentData.nearby_stations}
            language={language}
            source={currentData.source}
            timestamp={currentData.last_updated ?? currentData.observation_timestamp ?? currentData.timestamp}
            observationType={currentData.observation_type}
            freshnessStatus={currentData.freshness_status}
            pm25={currentData.pollutants?.pm25 ?? null}
            pm10={currentData.pollutants?.pm10 ?? null}
          />
        )}

        {/* Stations List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          {currentData?.nearby_stations && currentData.nearby_stations.length > 0 ? (
            currentData.nearby_stations.map((st) => (
              <div
                key={st.id}
                className="ui-card-secondary p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <span className="font-bold text-ink block truncate">{st.name}</span>
                  <span className="text-ink-secondary block text-xs">
                    {st.city}, {st.state} • {st.distance_km} km away
                  </span>
                  <span className="text-xs text-brand font-mono block">
                    {st.source} [{st.provenance}]
                  </span>
                  <span className="text-[11px] text-ink-secondary font-mono block">
                    {st.provenance === 'MEASURED'
                      ? `Observed: ${st.last_updated}`
                      : `Reference Metadata (${st.last_updated}) — Live station telemetry unavailable`}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded text-[11px] font-bold shrink-0 ${
                    st.provenance === 'MEASURED'
                      ? 'ui-badge-good'
                      : 'ui-badge-warn'
                  }`}
                >
                  {st.provenance === 'MEASURED' ? 'Live Telemetry' : 'Reference Registry'}
                </span>
              </div>
            ))
          ) : (
            <p className="text-xs text-ink-secondary">No active physical stations located in immediate radius.</p>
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
          aria-labelledby="simulator-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
        >
          <div className="bg-surface border border-token rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-5 text-ink">
            <div className="flex items-center justify-between border-b border-token pb-3">
              <div>
                <h3 id="simulator-modal-title" className="text-lg font-bold text-ink flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-brand" />
                  What-If Environmental Scenario Simulator
                </h3>
                <span className="text-xs text-[var(--status-warn-fg)] font-mono uppercase tracking-wider block mt-0.5">
                  STRICTLY SIMULATED — Does not alter live telemetry
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsSimulatorOpen(false)}
                aria-label="Close simulator"
                className="text-ink-secondary hover:text-ink hover:bg-surface-hover p-1.5 rounded-lg transition"
              >
                ✕
              </button>
            </div>

            {/* Sliders for Pollutant Concentrations */}
            <div className="space-y-4 text-xs">
              <div>
                <div className="flex justify-between font-semibold mb-1 text-ink">
                  <label htmlFor="sim-pm25">PM2.5 (Fine Particulate): {simPm25} µg/m³</label>
                  <span className="text-ink-secondary">Safe: ≤30</span>
                </div>
                <input
                  id="sim-pm25"
                  type="range"
                  min="5"
                  max="500"
                  value={simPm25}
                  onChange={(e) => setSimPm25(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between font-semibold mb-1 text-ink">
                  <label htmlFor="sim-pm10">PM10 (Coarse Dust): {simPm10} µg/m³</label>
                  <span className="text-ink-secondary">Safe: ≤50</span>
                </div>
                <input
                  id="sim-pm10"
                  type="range"
                  min="10"
                  max="600"
                  value={simPm10}
                  onChange={(e) => setSimPm10(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)] cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sim-no2" className="block text-ink-secondary font-semibold mb-1">NO2 (µg/m³)</label>
                  <input
                    id="sim-no2"
                    type="number"
                    value={simNo2}
                    onChange={(e) => setSimNo2(Number(e.target.value))}
                    className="ui-input"
                  />
                </div>
                <div>
                  <label htmlFor="sim-co" className="block text-ink-secondary font-semibold mb-1">CO (mg/m³)</label>
                  <input
                    id="sim-co"
                    type="number"
                    step="0.1"
                    value={simCo}
                    onChange={(e) => setSimCo(Number(e.target.value))}
                    className="ui-input"
                  />
                </div>
              </div>
            </div>

            {/* Simulation Result Box */}
            {simResult && (
              <div className="ui-card-secondary border-[var(--status-warn-border)] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs uppercase font-bold text-[var(--status-warn-fg)]">
                    SIMULATED OUTCOME:
                  </span>
                  <span className="text-lg font-black text-ink">
                    AQI {simResult.aqi} ({simResult.category})
                  </span>
                </div>
                <p className="text-xs text-ink">
                  Dominant Driver: <strong>{simResult.dominant_pollutant}</strong>
                </p>
                <p className="text-xs text-ink-secondary">{simResult.advisory_en}</p>
                <span className="text-[11px] text-ink-secondary block font-mono">
                  {simResult.provenance_warning}
                </span>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsSimulatorOpen(false)}
                className="ui-btn-secondary text-xs"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleRunSimulation}
                disabled={isSimulating}
                className="ui-btn-primary text-xs px-6"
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
