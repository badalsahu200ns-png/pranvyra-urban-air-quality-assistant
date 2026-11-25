import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CloudSun,
  Wind,
  Droplets,
  CloudRain,
  Sunrise,
  TrendingUp,
  RefreshCw,
  Compass,
  Sun,
  ShieldCheck,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Language,
  WeatherCurrentResponse,
  WeatherHourlyResponse,
  WeatherForecastResponse,
} from '../../types';
import {
  fetchCurrentWeather,
  fetchHourlyWeather,
  fetchWeatherForecast,
} from '../../services/api';
import { translations } from '../../i18n/translations';

interface WeatherIntelligenceCardProps {
  city: string;
  lat?: number;
  lon?: number;
  language: Language;
}

function fmtNum(val: unknown, digits: number): string {
  return typeof val === 'number' && Number.isFinite(val) ? val.toFixed(digits) : '--';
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
  const reqSeqRef = useRef<number>(0);

  const loadAllWeatherData = useCallback(async () => {
    const seq = ++reqSeqRef.current;
    setIsLoading(true);
    try {
      const [curr, hourly, daily] = await Promise.all([
        fetchCurrentWeather(city, lat, lon),
        fetchHourlyWeather(city, lat, lon),
        fetchWeatherForecast(city, lat, lon),
      ]);
      if (seq !== reqSeqRef.current) return;
      setCurrentWeather(curr);
      setHourlyWeather(hourly);
      setForecastWeather(daily);
    } catch (e) {
      if (seq !== reqSeqRef.current) return;
      console.warn('Weather loading error', e);
    } finally {
      if (seq === reqSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [city, lat, lon]);

  useEffect(() => {
    loadAllWeatherData();
  }, [loadAllWeatherData]);

  const weather = currentWeather?.current || currentWeather?.weather;
  const interaction = currentWeather?.interaction;

  // Dispersion badge colors
  const getDispersionBadge = (disp: string = 'Moderate') => {
    switch (disp.toLowerCase()) {
      case 'high':
        return { bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', text: 'High (Rapid Dilution)' };
      case 'moderate':
        return { bg: 'bg-amber-500/20 text-amber-400 border-amber-500/40', text: 'Moderate (Standard)' };
      case 'poor':
        return { bg: 'bg-orange-500/20 text-orange-400 border-orange-500/40', text: 'Poor (Smog Accumulation)' };
      default:
        return { bg: 'bg-red-500/20 text-red-400 border-red-500/40', text: 'Stagnant (Severe Inversion)' };
    }
  };

  const getInversionBadge = (inv: string = 'Low') => {
    switch (inv.toLowerCase()) {
      case 'none':
        return { bg: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40', text: 'None' };
      case 'low':
        return { bg: 'bg-blue-500/20 text-blue-400 border-blue-500/40', text: 'Low' };
      case 'moderate':
        return { bg: 'bg-amber-500/20 text-amber-400 border-amber-500/40', text: 'Moderate' };
      default:
        return { bg: 'bg-red-500/20 text-red-400 border-red-500/40', text: 'Severe (Ground Trap)' };
    }
  };

  if (isLoading && !currentWeather) {
    return (
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 text-center animate-pulse">
        <div className="flex items-center justify-center gap-2 text-slate-400 text-sm">
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
          <span>{t.weather.loading}</span>
        </div>
      </div>
    );
  }

  if (currentWeather?.status === 'unavailable' || !weather) {
    return (
      <div className="bg-[#0F1E36] border border-amber-500/30 rounded-3xl p-6 shadow-xl space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <CloudSun className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">{t.weather.title} — {city}</h2>
              <p className="text-xs text-amber-300">
                {currentWeather?.error_detail || 'Live meteorological telemetry is currently unavailable.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadAllWeatherData}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 flex items-center gap-1.5"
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
    <div className="bg-[#0F1E36] border border-slate-800/90 rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
            <CloudSun className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>{t.weather.title}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 border border-slate-700 font-mono">
                {city}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.weather.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedView('hourly')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedView === 'hourly'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            24h Hourly
          </button>
          <button
            onClick={() => setSelectedView('daily')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
              selectedView === 'daily'
                ? 'bg-emerald-500 text-white shadow-md'
                : 'bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            5-Day Outlook
          </button>
          <button
            onClick={loadAllWeatherData}
            disabled={isLoading}
            title="Refresh weather"
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      {weather && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {/* Temperature & Condition */}
          <div className="col-span-2 sm:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                {t.weather.currentTemp}
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl sm:text-4xl font-black text-white font-['Plus_Jakarta_Sans',sans-serif]">
                  {fmtNum(weather.temperature_c, 1)}°
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {t.weather.feelsLike}: <strong className="text-amber-300">{fmtNum(weather.apparent_temperature_c, 1)}°C</strong>
                </span>
              </div>
              <div className="text-xs font-semibold text-emerald-400">
                {language === 'hi' ? weather.weather_condition_hi : weather.weather_condition}
              </div>
            </div>
            <div className="text-right space-y-1 font-mono text-[11px] text-slate-400">
              <div>H: <span className="text-rose-400 font-bold">{fmtNum(weather.temp_max_c, 0)}°</span></div>
              <div>L: <span className="text-cyan-400 font-bold">{fmtNum(weather.temp_min_c, 0)}°</span></div>
            </div>
          </div>

          {/* Relative Humidity */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Droplets className="w-3.5 h-3.5 text-cyan-400" />
              <span className="font-semibold">{t.weather.humidity}</span>
            </div>
            <div className="text-xl font-bold text-white">
              {weather.relative_humidity != null ? `${weather.relative_humidity}%` : '--'}
            </div>
            <div className="text-[10px] text-slate-400">
              {weather.relative_humidity != null && weather.relative_humidity > 70 ? 'Moisture haze potential' : 'Comfortable'}
            </div>
          </div>

          {/* Wind Speed & Direction */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Wind className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-semibold">{t.weather.windSpeed}</span>
            </div>
            <div className="text-xl font-bold text-white">
              {fmtNum(weather.wind_speed_kmh, 1)} <span className="text-xs font-normal text-slate-400">km/h</span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1">
              <Compass className="w-3 h-3 text-slate-500" />
              <span>{weather.wind_direction_deg != null ? `${weather.wind_direction_deg}° Direction` : '--'}</span>
            </div>
          </div>

          {/* Rain Probability */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <CloudRain className="w-3.5 h-3.5 text-blue-400" />
              <span className="font-semibold">{t.weather.rainProbability}</span>
            </div>
            <div className="text-xl font-bold text-white">
              {weather.precipitation_probability}%
            </div>
            <div className="text-[10px] text-slate-400">
              {weather.precipitation_mm > 0 ? `${weather.precipitation_mm} mm expected` : 'Zero rainfall'}
            </div>
          </div>

          {/* Sunrise / Sunset */}
          <div className="col-span-2 sm:col-span-1 bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1 text-[11px] text-slate-400 font-semibold">
              <Sunrise className="w-3.5 h-3.5 text-amber-400" />
              <span>Solar Cycle</span>
            </div>
            <div className="text-xs font-mono text-white flex items-center justify-between pt-0.5">
              <span>↑ {weather.sunrise}</span>
              <span>↓ {weather.sunset}</span>
            </div>
            <div className="text-[10px] text-slate-500">
              Convective lift window
            </div>
          </div>

          {/* UV Index */}
          <div className="col-span-2 sm:col-span-1 bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <Sun className="w-3.5 h-3.5 text-yellow-400" />
              <span className="font-semibold">{t.weather.uvIndex}</span>
            </div>
            <div className="text-xl font-bold text-white">
              {weather.uv_index != null ? weather.uv_index.toFixed(1) : '--'}
            </div>
            <div className="text-[10px] text-slate-400">
              {weather.uv_index != null ? (weather.uv_index > 6 ? 'High solar exposure' : 'Moderate') : 'Unavailable'}
            </div>
          </div>
        </div>
      )}

      {/* Visual Graphs / Forecast Section */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-4 sm:p-5">
        {selectedView === 'hourly' && hourlyWeather && hourlyWeather.hourly.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <h3 className="font-bold text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>{t.weather.hourlyTitle}</span>
              </h3>
              <div className="flex items-center gap-4 text-slate-400 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                  <span>Temp (°C)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-400 inline-block" />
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
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="hour_label" stroke="#64748B" fontSize={10} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={10} domain={['auto', 'auto']} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0B132B',
                      borderColor: '#334155',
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
            <h3 className="font-bold text-white text-xs flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-400" />
              <span>{t.weather.dailyTitle}</span>
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {forecastWeather.daily.map((day) => (
                <div
                  key={day.date}
                  className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-center space-y-1.5"
                >
                  <span className="text-xs font-bold text-slate-300 block">{day.day_label}</span>
                  <span className="text-[10px] text-slate-500 font-mono block">{day.date.slice(5)}</span>
                  <div className="text-sm font-semibold text-emerald-400 py-1">
                    {language === 'hi' ? (day.weather_condition_hi || day.weather_condition) : day.weather_condition}
                  </div>
                  <div className="text-xs font-mono flex items-center justify-center gap-2 text-white">
                    <span className="text-rose-400 font-bold">{fmtNum(day.temp_max_c, 0)}°</span>
                    <span className="text-slate-600">/</span>
                    <span className="text-cyan-400 font-bold">{fmtNum(day.temp_min_c, 0)}°</span>
                  </div>
                  <div className="text-[10px] text-blue-400 pt-0.5">
                    💧 {day.precipitation_probability_max}% rain
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Atmospheric Science & Pollution Correlation Panel */}
      {interaction && (
        <div className="bg-[#0B132B] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>{t.weather.interactionTitle}</span>
            </h3>
            <span className="text-[10px] text-slate-500 font-mono">Atmospheric Physics Engine</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400 block">{t.weather.dispersionPotential}</span>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${dispInfo.bg}`}>
                {dispInfo.text}
              </span>
            </div>

            <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400 block">{t.weather.inversionRisk}</span>
              <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border ${invInfo.bg}`}>
                {invInfo.text}
              </span>
            </div>

            <div className="bg-slate-900/90 rounded-xl p-3 border border-slate-800 space-y-1">
              <span className="text-[11px] text-slate-400 block">{t.weather.rainWashout}</span>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/40">
                {interaction.rain_washout_effect}
              </span>
            </div>
          </div>

          <div className="bg-slate-900/60 rounded-xl p-3.5 border border-slate-800/80 text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
            <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-slate-200">
                {language === 'hi' ? interaction.summary_hi : interaction.summary_en}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {interaction.humidity_impact}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Data Provenance Footer */}
      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1">
        <span>Source: {currentWeather?.source || 'Open-Meteo Weather Forecast API'}</span>
        <span>Updated: {currentWeather?.timestamp ? new Date(currentWeather.timestamp).toLocaleTimeString() : 'Recent'}</span>
      </div>
    </div>
  );
};
