import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Navigation,
  Footprints,
  Bike,
  Car,
  Clock,
  MapPin,
  AlertTriangle,
  RefreshCw,
  Info,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import { RouteComparisonResponse, RouteOption, Language } from '../../types';
import { compareRoutes } from '../../services/api';

interface RoutePlannerCardProps {
  currentCity: string;
  language: Language;
}

const CITY_ROUTE_DEFAULTS: Record<string, { origin: string; destination: string }> = {
  bhubaneswar: { origin: 'Patia, Bhubaneswar', destination: 'Master Canteen, Bhubaneswar' },
  delhi: { origin: 'Connaught Place, Delhi', destination: 'Noida Sector 62' },
  mumbai: { origin: 'Bandra Kurla Complex, Mumbai', destination: 'Nariman Point, Mumbai' },
  bengaluru: { origin: 'Indiranagar, Bengaluru', destination: 'Whitefield, Bengaluru' },
  bangalore: { origin: 'Indiranagar, Bengaluru', destination: 'Whitefield, Bengaluru' },
  kolkata: { origin: 'Salt Lake Sector V, Kolkata', destination: 'Park Street, Kolkata' },
  chennai: { origin: 'T. Nagar, Chennai', destination: 'OMR Perungudi, Chennai' },
  hyderabad: { origin: 'Hitech City, Hyderabad', destination: 'Banjara Hills, Hyderabad' },
  pune: { origin: 'Hinjewadi Phase 1, Pune', destination: 'Shivajinagar, Pune' },
  lucknow: { origin: 'Gomti Nagar, Lucknow', destination: 'Hazratganj, Lucknow' },
  patna: { origin: 'Boring Road, Patna', destination: 'Gandhi Maidan, Patna' },
};

function getDefaultEndpoints(city: string): { origin: string; destination: string } {
  const cleaned = (city || 'Bhubaneswar').trim();
  const preset = CITY_ROUTE_DEFAULTS[cleaned.toLowerCase()];
  if (preset) return preset;
  return { origin: `City Center, ${cleaned}`, destination: `Railway Station, ${cleaned}` };
}

export const RoutePlannerCard: React.FC<RoutePlannerCardProps> = ({ currentCity, language }) => {
  const initialEndpoints = getDefaultEndpoints(currentCity);
  const [origin, setOrigin] = useState<string>(initialEndpoints.origin);
  const [destination, setDestination] = useState<string>(initialEndpoints.destination);
  const [travelMode, setTravelMode] = useState<'WALKING' | 'CYCLING' | 'DRIVING'>('WALKING');
  const [departureTime, setDepartureTime] = useState<string>('08:30 AM');
  const [routeResult, setRouteResult] = useState<RouteComparisonResponse | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const runCompare = useCallback(
    async (params: {
      origin: string;
      destination: string;
      travelMode: 'WALKING' | 'CYCLING' | 'DRIVING';
      departureTime: string;
    }) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsLoading(true);
      setRouteError(null);
      try {
        const res = await compareRoutes(
          {
            origin: params.origin,
            destination: params.destination,
            travel_mode: params.travelMode,
            departure_time: params.departureTime,
          },
          controller.signal
        );
        if (!controller.signal.aborted) {
          setRouteResult(res);
        }
      } catch (e: unknown) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setRouteError(
            language === 'hi'
              ? 'मार्ग तुलना सेवा से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।'
              : 'Unable to reach route comparison service. Please retry.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    },
    [language]
  );

  useEffect(() => {
    const next = getDefaultEndpoints(currentCity);
    setOrigin(next.origin);
    setDestination(next.destination);
    runCompare({
      origin: next.origin,
      destination: next.destination,
      travelMode,
      departureTime,
    });
    return () => {
      abortControllerRef.current?.abort();
    };
    // Re-run automatically when selected city changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCity]);

  const handleCompare = () => {
    const trimmedOrigin = origin.trim();
    const trimmedDestination = destination.trim();
    if (!trimmedOrigin || !trimmedDestination) {
      setRouteError(
        language === 'hi'
          ? 'कृपया तुलना करने से पहले प्रारंभिक और गंतव्य दोनों स्थान दर्ज करें।'
          : 'Please enter both an origin and a destination before comparing routes.'
      );
      return;
    }
    runCompare({
      origin: trimmedOrigin,
      destination: trimmedDestination,
      travelMode,
      departureTime: departureTime.trim() || 'Now',
    });
  };

  const travelModes: { key: 'WALKING' | 'CYCLING' | 'DRIVING'; label: string; icon: React.ReactNode }[] = [
    { key: 'WALKING', label: 'Walking', icon: <Footprints className="w-3.5 h-3.5" /> },
    { key: 'CYCLING', label: 'Bicycle', icon: <Bike className="w-3.5 h-3.5" /> },
    { key: 'DRIVING', label: 'Driving / Cab', icon: <Car className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
              AQI-Navigation & Green Paths
            </span>
            <span className="text-xs text-slate-400">Spatial Station Buffer Sampling</span>
          </div>
          <h3 className="text-xl font-black text-white flex items-center gap-2.5 mt-1.5">
            <Navigation className="w-5 h-5 text-cyan-400" />
            <span>Exposure-Aware Clean Route Planner</span>
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            Compare direct arterial highways against lower-pollution green bypasses before leaving home.
          </p>
        </div>

        {/* Travel Mode Pills */}
        <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
          {travelModes.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => {
                setTravelMode(m.key);
                runCompare({ origin, destination, travelMode: m.key, departureTime });
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                travelMode === m.key
                  ? 'bg-cyan-500 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {m.icon}
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Origin, Destination & Departure Time Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="text-slate-400 font-bold block mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>Origin Point</span>
          </label>
          <input
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div>
          <label className="text-slate-400 font-bold block mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-rose-400" />
            <span>Destination Point</span>
          </label>
          <input
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="text-slate-400 font-bold block mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Departure Time</span>
            </label>
            <input
              type="text"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-medium focus:outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="button"
            onClick={handleCompare}
            disabled={isLoading}
            className="px-5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-600 text-white font-bold text-xs transition flex items-center gap-1.5 h-[38px] shrink-0"
          >
            {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
            <span>Compare</span>
          </button>
        </div>
      </div>

      {/* Inline Route Error Notice */}
      {routeError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{routeError}</span>
          </span>
          <button
            type="button"
            onClick={handleCompare}
            className="px-3 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-100 font-semibold shrink-0 transition"
          >
            {language === 'hi' ? 'पुनः प्रयास' : 'Retry'}
          </button>
        </div>
      )}

      {/* Comparison Results */}
      {routeResult && (
        <div className="space-y-4 pt-2">
          {!routeResult.has_sufficient_coverage ? (
            <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/40 text-amber-300 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <div>
                <strong>Coverage Notice:</strong> Insufficient environmental coverage for a reliable pollution comparison. Environmental recommendations are deferred to protect scientific accuracy.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {routeResult.routes.map((route: RouteOption) => {
                const isRecommended = route.route_id === routeResult.recommended_route_id;
                return (
                  <div
                    key={route.route_id}
                    className={`rounded-2xl p-5 border shadow-md space-y-3 transition flex flex-col justify-between ${
                      isRecommended
                        ? 'bg-emerald-950/20 border-emerald-500/60 ring-1 ring-emerald-500/30'
                        : 'bg-slate-900/80 border-slate-800'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-white flex items-center gap-1.5">
                          {isRecommended && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                          <span>{route.route_name}</span>
                        </span>
                        {isRecommended && (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500 text-white shadow-sm">
                            Recommended Clean Route
                          </span>
                        )}
                      </div>

                      {/* Distance & Duration & Exposure Grid */}
                      <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                        <div className="p-2.5 rounded-xl bg-black/40 border border-slate-800">
                          <span className="text-[10px] text-slate-400 block uppercase">Distance</span>
                          <span className="text-sm font-bold text-white font-mono">{route.distance_km} km</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-black/40 border border-slate-800">
                          <span className="text-[10px] text-slate-400 block uppercase">Duration</span>
                          <span className="text-sm font-bold text-white font-mono">{route.duration_minutes} min</span>
                        </div>
                        <div className={`p-2.5 rounded-xl border ${isRecommended ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-black/40 border-slate-800 text-slate-300'}`}>
                          <span className="text-[10px] uppercase block opacity-80">Exposure (C&times;t)</span>
                          <span className="text-sm font-black font-mono">{route.estimated_exposure_indicator}</span>
                          <span className="text-[9px] ml-0.5">&mu;g&middot;h/m&sup3;</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs space-y-1">
                        <div className="flex justify-between text-slate-400 text-[11px]">
                          <span>Traffic Proximity Risk:</span>
                          <span className={`font-bold ${route.traffic_proximity_risk === 'HIGH' ? 'text-rose-400' : 'text-emerald-400'}`}>
                            {route.traffic_proximity_risk}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400 text-[11px]">
                          <span>Active Station Coverage:</span>
                          <span className="font-mono text-slate-200">{route.data_coverage_percentage}%</span>
                        </div>
                        <div className="flex justify-between text-slate-400 text-[11px]">
                          <span>Uncertainty Rating:</span>
                          <span className="font-semibold text-slate-300">{route.uncertainty_rating}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800/80 text-[10px] text-slate-400 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span className="truncate">{route.coverage_summary}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Scientific Methodology & Disclosures */}
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <p className="flex items-start gap-1.5 text-slate-300">
              <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span><strong>Methodology:</strong> {routeResult.comparison_methodology}</span>
            </p>
            <p className="text-slate-500 italic pl-5">
              ⚠️ <strong>Scientific Limitation:</strong> {routeResult.limitations_disclosure}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
