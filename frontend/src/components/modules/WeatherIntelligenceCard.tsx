import React, { useState, useEffect } from 'react';
import {
  CloudSun,
  Thermometer,
  Wind,
  Droplets,
  CloudRain,
  Sunrise,
  Sunset,
  AlertCircle,
  TrendingUp,
  RefreshCw,
  Compass,
  Sun,
  ShieldCheck,
  Info
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import {
  Language,
  WeatherCurrentResponse,
  WeatherHourlyResponse,
  WeatherForecastResponse
} from '../../types';
import {
  fetchCurrentWeather,
  fetchHourlyWeather,
  fetchWeatherForecast
} from '../../services/api';
import { translations } from '../../i18n/translations';

interface WeatherIntelligenceCardProps {
  city: string;
  lat?: number;
  lon?: number;
  language: Language;
}

/** Safely formats a number with fixed decimals, returning '--' when the value is null/undefined/NaN. */
function safeFixed(value: number | null | undefined, decimals: number): string {
  if (value == null || !Number.isFinite(value)) return '--';
  return value.toFixed(decimals);
}

export const WeatherIntelligenceCard: React.FC<WeatherIntelligenceCardProps> = ({
  city,
  lat,
  lon,
  language,
}) => {
  const t = translations[language];

  const [currentWeather, setCurrentWeather] = useState<WeatherCurrentResponse | null>(null);
  const [hourlyWeather, setHourlyWeather] = useState<WeatherHourlyResponse | null>(null);
  const [forecastWeather, setForecastWeather] = useState<WeatherForecastResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedView, setSelectedView] = useState<'hourly' | 'daily'>('hourly');

  const loadAllWeatherData = async () => {
    setIsLoading(true);
    try {
      const [curr, hourly, daily] = await Promise.all([
        fetchCurrentWeather(city, lat, lon),
        fetchHourlyWeather(city, lat, lon),
        fetchWeatherForecast(city, lat, lon),
      ]);
      setCurrentWeather(curr);
      setHourlyWeather(hourly);
      setForecastWeather(daily);
    } catch (e) {
      console.warn('Weather loading error', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllWeatherData();
  }, [city, lat, lon]);

  const weather = currentWeather?.current || currentWeather?.weather;
  const interaction = currentWeather?.interaction;

  // Dispersion badge colors using semantic status tokens
  const getDispersionBadge = (disp: string = 'Moderate') => {
    switch (disp.toLowerCase()) {
      case 'high':
        return { bg: 'ui-badge-good', text: 'High (Rapid Dilution)' };
      case 'moderate':
        return { bg: 'ui-badge-warn', text: 'Moderate (Standard)' };
      case 'poor':
        return { bg: 'ui-badge-warn', text: 'Poor (Smog Accumulation)' };
      default:
        return { bg: 'ui-badge-danger', text: 'Stagnant (Severe Inversion)' };
    }
  };

  const getInversionBadge = (inv: string = 'Low') => {
    switch (inv.toLowerCase()) {
      case 'none':
        return { bg: 'ui-badge-good', text: 'None' };
      case 'low':
        return { bg: 'ui-badge-info', text: 'Low' };
      case 'moderate':
        return { bg: 'ui-badge-warn', text: 'Moderate' };
      default:
        return { bg: 'ui-badge-danger', text: 'Severe (Ground Trap)' };
    }
  };

  if (isLoading && !currentWeather) {
    return (
      <div className="ui-card text-center animate-pulse">
        <div className="flex items-center justify-center gap-2 text-ink-secondary text-sm">
          <RefreshCw className="w-4 h-4 animate-spin text-brand" />
          <span>{t.weather.loading}</span>
        </div>
      </div>
    );
  }

  if (currentWeather?.status === 'unavailable' || !weather) {
    return (
      <div className="ui-card space-y-3 border-[var(--status-warn-border)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl ui-badge-warn">
              <CloudSun className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-ink">{t.weather.title} — {city}</h2>
              <p className="text-xs text-[var(--status-warn-fg)]">
                {currentWeather?.error_detail || 'Live meteorological telemetry is currently unavailable.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAllWeatherData}
            className="ui-btn-secondary text-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const dispInfo = getDispersionBadge(interaction?.dispersion_potential);
  const invInfo = getInversionBadge(interaction?.inversion_risk);

  return (
    <div className="ui-card sm:p-7 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-token pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl ui-badge-warn">
            <CloudSun className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-ink flex flex-wrap items-center gap-2">
              <span>{t.weather.title}</span>
              <span className="ui-badge-good text-xs px-2.5 py-0.5 rounded-full font-mono">
                {city}
              </span>
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              {t.weather.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedView('hourly')}
            aria-pressed={selectedView === 'hourly'}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
              selectedView === 'hourly'
                ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
            }`}
          >
            24h Hourly
          </button>
          <button
            type="button"
            onClick={() => setSelectedView('daily')}
            aria-pressed={selectedView === 'daily'}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
              selectedView === 'daily'
                ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
            }`}
          >
            5-Day Outlook
          </button>
          <button
            type="button"
            onClick={loadAllWeatherData}
            disabled={isLoading}
            title="Refresh weather"
            aria-label="Refresh weather"
            className="p-2 rounded-xl bg-surface-secondary hover:bg-surface-hover text-ink-secondary hover:text-ink border border-token transition"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-brand' : ''}`} />
          </button>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      {weather && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {/* Temperature & Condition */}
          <div className="col-span-2 sm:col-span-2 ui-card-secondary flex items-center justify-between gap-2">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-ink-secondary uppercase tracking-wider">
                {t.weather.currentTemp}
              </span>
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-ink font-['Plus_Jakarta_Sans',sans-serif] tabular-nums">
                  {safeFixed(weather.temperature_c, 1)}°
                </span>
                <span className="text-xs text-ink-secondary font-medium">
                  {t.weather.feelsLike}: <strong className="text-[var(--status-warn-fg)]">{safeFixed(weather.apparent_temperature_c, 1)}°C</strong>
                </span>
              </div>
              <div className="text-xs font-semibold text-brand">
                {language === 'hi' ? weather.weather_condition_hi : weather.weather_condition}
              </div>
            </div>
            <div className="text-right space-y-1 font-mono text-xs text-ink-secondary shrink-0">
              <div>H: <span className="text-[var(--status-danger-fg)] font-bold">{safeFixed(weather.temp_max_c, 0)}°</span></div>
              <div>L: <span className="text-[var(--status-info-fg)] font-bold">{safeFixed(weather.temp_min_c, 0)}°</span></div>
            </div>
          </div>

          {/* Relative Humidity */}
          <div className="ui-card-secondary p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <Droplets className="w-3.5 h-3.5 text-[var(--status-info-fg)] shrink-0" />
              <span className="font-semibold">{t.weather.humidity}</span>
            </div>
            <div className="text-xl font-bold text-ink tabular-nums">
              {weather.relative_humidity}%
            </div>
            <div className="text-[11px] text-ink-secondary">
              {weather.relative_humidity > 70 ? 'Moisture haze potential' : 'Comfortable'}
            </div>
          </div>

          {/* Wind Speed & Direction */}
          <div className="ui-card-secondary p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <Wind className="w-3.5 h-3.5 text-brand shrink-0" />
              <span className="font-semibold">{t.weather.windSpeed}</span>
            </div>
            <div className="text-xl font-bold text-ink tabular-nums">
              {safeFixed(weather.wind_speed_kmh, 1)} <span className="text-xs font-normal text-ink-secondary">km/h</span>
            </div>
            <div className="text-[11px] text-ink-secondary flex items-center gap-1">
              <Compass className="w-3 h-3 text-ink-muted" />
              <span>{weather.wind_direction_deg}° Direction</span>
            </div>
          </div>

          {/* Rain Probability */}
          <div className="ui-card-secondary p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <CloudRain className="w-3.5 h-3.5 text-[var(--status-info-fg)] shrink-0" />
              <span className="font-semibold">{t.weather.rainProbability}</span>
            </div>
            <div className="text-xl font-bold text-ink tabular-nums">
              {weather.precipitation_probability}%
            </div>
            <div className="text-[11px] text-ink-secondary">
              {weather.precipitation_mm > 0 ? `${weather.precipitation_mm} mm expected` : 'Zero rainfall'}
            </div>
          </div>

          {/* Sunrise / Sunset */}
          <div className="col-span-2 sm:col-span-1 ui-card-secondary p-3.5 space-y-1">
            <div className="flex items-center gap-1 text-[11px] text-ink-secondary font-semibold">
              <Sunrise className="w-3.5 h-3.5 text-[var(--status-warn-fg)] shrink-0" />
              <span>Solar Cycle</span>
            </div>
            <div className="text-xs font-mono text-ink flex items-center justify-between pt-0.5">
              <span>↑ {weather.sunrise}</span>
              <span>↓ {weather.sunset}</span>
            </div>
            <div className="text-[11px] text-ink-secondary">
              Convective lift window
            </div>
          </div>

          {/* UV Index */}
          <div className="col-span-2 sm:col-span-1 ui-card-secondary p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-ink-secondary">
              <Sun className="w-3.5 h-3.5 text-[var(--status-warn-fg)] shrink-0" />
              <span className="font-semibold">{t.weather.uvIndex}</span>
            </div>
            <div className="text-xl font-bold text-ink tabular-nums">
              {weather.uv_index != null ? weather.uv_index.toFixed(1) : '--'}
            </div>
            <div className="text-[11px] text-ink-secondary">
              {weather.uv_index != null ? (weather.uv_index > 6 ? 'High solar exposure' : 'Moderate') : 'Unavailable'}
            </div>
          </div>
        </div>
      )}

      {/* Visual Graphs / Forecast Section */}
      <div className="ui-card-secondary p-4 sm:p-5">
        {selectedView === 'hourly' && hourlyWeather && hourlyWeather.hourly.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <h3 className="font-bold text-ink flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand shrink-0" />
                <span>{t.weather.hourlyTitle}</span>
              </h3>
              <div className="flex items-center gap-4 text-ink-secondary text-[11px] font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  <span>Temp (°C)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                  <span>Rain Prob (%)</span>
                </div>
              </div>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={hourlyWeather.hourly.slice(0, 18)}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="rainGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--grid-line)" />
                  <XAxis dataKey="hour_label" stroke="var(--chart-axis)" fontSize={11} tickLine={false} />
                  <YAxis stroke="var(--chart-axis)" fontSize={11} domain={['auto', 'auto']} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--text-primary)',
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                    formatter={(value: any, name: string) => [
                      name === 'temperature_c' ? `${value}°C` : `${value}%`,
                      name === 'temperature_c' ? 'Temperature' : 'Rain Probability',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="temperature_c"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#tempGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="precipitation_probability"
                    stroke="#3B82F6"
                    strokeWidth={1.5}
                    fillOpacity={1}
                    fill="url(#rainGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {selectedView === 'daily' && forecastWeather && (
          <div className="space-y-3">
            <h3 className="font-bold text-ink text-xs flex items-center gap-2">
              <Sun className="w-4 h-4 text-[var(--status-warn-fg)]" />
              <span>{t.weather.dailyTitle}</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {forecastWeather.daily.map((day) => (
                <div
                  key={day.date}
                  className="bg-surface border border-token rounded-xl p-3 text-center space-y-1.5"
                >
                  <span className="text-xs font-bold text-ink block">{day.day_label}</span>
                  <span className="text-[11px] text-ink-muted font-mono block">{day.date.slice(5)}</span>
                  <div className="text-sm font-semibold text-brand py-1">
                    {language === 'hi' ? (day.weather_condition_hi || day.weather_condition) : day.weather_condition}
                  </div>
                  <div className="text-xs font-mono flex items-center justify-center gap-2 text-ink">
                    <span className="text-[var(--status-danger-fg)] font-bold">{safeFixed(day.temp_max_c, 0)}°</span>
                    <span className="text-ink-muted">/</span>
                    <span className="text-[var(--status-info-fg)] font-bold">{safeFixed(day.temp_min_c, 0)}°</span>
                  </div>
                  <div className="text-[11px] text-[var(--status-info-fg)] font-medium pt-0.5">
                    {day.precipitation_probability_max}% rain
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Atmospheric Science & Pollution Correlation Panel */}
      {interaction && (
        <div className="ui-card-secondary p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand" />
              <span>{t.weather.interactionTitle}</span>
            </h3>
            <span className="text-[11px] text-ink-secondary font-mono">Atmospheric Physics Engine</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-surface rounded-xl p-3 border border-token space-y-1.5">
              <span className="text-[11px] text-ink-secondary block">{t.weather.dispersionPotential}</span>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${dispInfo.bg}`}>
                {dispInfo.text}
              </span>
            </div>

            <div className="bg-surface rounded-xl p-3 border border-token space-y-1.5">
              <span className="text-[11px] text-ink-secondary block">{t.weather.inversionRisk}</span>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${invInfo.bg}`}>
                {invInfo.text}
              </span>
            </div>

            <div className="bg-surface rounded-xl p-3 border border-token space-y-1.5">
              <span className="text-[11px] text-ink-secondary block">{t.weather.rainWashout}</span>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ui-badge-info">
                {interaction.rain_washout_effect}
              </span>
            </div>
          </div>

          <div className="bg-surface rounded-xl p-3.5 border border-token text-xs text-ink-secondary leading-relaxed flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[var(--status-info-fg)] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-ink">
                {language === 'hi' ? interaction.summary_hi : interaction.summary_en}
              </p>
              <p className="text-xs text-ink-secondary mt-1">
                {interaction.humidity_impact}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Data Provenance Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary font-mono pt-1">
        <span>Source: {currentWeather?.source || 'Open-Meteo Weather Forecast API'}</span>
        <span>Updated: {currentWeather?.timestamp ? new Date(currentWeather.timestamp).toLocaleTimeString() : 'Recent'}</span>
      </div>
    </div>
  );
};
