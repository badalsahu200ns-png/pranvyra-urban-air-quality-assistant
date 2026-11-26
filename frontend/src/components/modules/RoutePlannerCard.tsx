import React, { useState, useEffect, useCallback } from 'react';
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

function getDefaultEndpoints(city: string): { origin: string; destination: string } {
  const normalized = (city || 'Bhubaneswar').trim();
  if (normalized.toLowerCase() === 'delhi') {
    return { origin: 'Connaught Place, Delhi', destination: 'Noida Sector 62' };
  }
  return { origin: `Central Area, ${normalized}`, destination: `Transit Hub, ${normalized}` };
}

export const RoutePlannerCard: React.FC<RoutePlannerCardProps> = ({ currentCity, language }) => {
  const isHi = language === 'hi';
  const initial = getDefaultEndpoints(currentCity);
  const [origin, setOrigin] = useState<string>(initial.origin);
  const [destination, setDestination] = useState<string>(initial.destination);
  const [travelMode, setTravelMode] = useState<'WALKING' | 'CYCLING' | 'DRIVING'>('WALKING');
  const [departureTime, setDepartureTime] = useState<string>('08:30 AM');
  const [routeResult, setRouteResult] = useState<RouteComparisonResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runComparison = useCallback(
    async (
      nextOrigin: string,
      nextDestination: string,
      nextMode: 'WALKING' | 'CYCLING' | 'DRIVING',
      nextTime: string
    ) => {
      if (!nextOrigin.trim() || !nextDestination.trim()) {
        setErrorMessage(
          isHi
            ? 'कृपया प्रस्थान और गंतव्य दोनों स्थान दर्ज करें।'
            : 'Please provide both origin and destination locations.'
        );
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      try {
        const res = await compareRoutes({
          origin: nextOrigin.trim(),
          destination: nextDestination.trim(),
          travel_mode: nextMode,
          departure_time: nextTime.trim() || '08:30 AM',
        });
        setRouteResult(res);
      } catch (e: any) {
        setErrorMessage(
          e?.message ||
            (isHi
              ? 'रूट तुलना सेवा अभी उपलब्ध नहीं है।'
              : 'Route comparison service is currently unreachable.')
        );
      } finally {
        setIsLoading(false);
      }
    },
    [isHi]
  );

  // Sync default corridor endpoints whenever active city changes
  useEffect(() => {
    const next = getDefaultEndpoints(currentCity);
    setOrigin(next.origin);
    setDestination(next.destination);
    runComparison(next.origin, next.destination, travelMode, departureTime);
    // Intentionally reset corridor endpoints only when currentCity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentCity]);

  const handleModeChange = (nextMode: 'WALKING' | 'CYCLING' | 'DRIVING') => {
    setTravelMode(nextMode);
    runComparison(origin, destination, nextMode, departureTime);
  };

  const handleCompare = () => {
    runComparison(origin, destination, travelMode, departureTime);
  };

  const travelModes: { key: 'WALKING' | 'CYCLING' | 'DRIVING'; label: string; icon: React.ReactNode }[] = [
    { key: 'WALKING', label: isHi ? 'पैदल' : 'Walking', icon: <Footprints className="w-3.5 h-3.5" /> },
    { key: 'CYCLING', label: isHi ? 'साइकिल' : 'Bicycle', icon: <Bike className="w-3.5 h-3.5" /> },
    { key: 'DRIVING', label: isHi ? 'ड्राइविंग / कैब' : 'Driving / Cab', icon: <Car className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="ui-card sm:p-8 shadow-xl space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-token pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="ui-badge-info px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">
              {isHi ? 'AQI-नेविगेशन एवं ग्रीन पाथ' : 'AQI-Navigation & Green Paths'}
            </span>
            <span className="text-xs text-ink-secondary">
              {isHi ? 'कोरिडोर स्टेशन कवरेज जांच' : 'Spatial Station Buffer Sampling'}
            </span>
          </div>
          <h3 className="text-xl font-black text-ink flex items-center gap-2.5 mt-1.5">
            <Navigation className="w-5 h-5 text-brand shrink-0" />
            <span>
              {isHi ? 'स्वच्छ-वायु मार्ग योजनाकार' : 'Exposure-Aware Clean Route Planner'}
            </span>
          </h3>
          <p className="text-xs text-ink-secondary mt-0.5">
            {isHi
              ? 'निकलने से पहले मुख्य सड़कों और कम-प्रदूषण वाले विकल्पों की तुलना करें (सत्यापित कोरिडोर डेटा उपलब्ध होने पर)।'
              : 'Compare direct arterial highways against lower-pollution bypasses when verified corridor telemetry is available.'}
          </p>
        </div>

        {/* Travel Mode Pills */}
        <div className="flex flex-wrap items-center gap-1.5 bg-surface-secondary p-1 rounded-xl border border-token shrink-0">
          {travelModes.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={travelMode === m.key}
              onClick={() => handleModeChange(m.key)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                travelMode === m.key
                  ? 'bg-brand text-brand-fg shadow-sm'
                  : 'text-ink hover:bg-surface-hover'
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
          <label htmlFor="route-origin" className="text-ink-secondary font-bold block mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-brand" />
            <span>{isHi ? 'प्रस्थान बिंदु' : 'Origin Point'}</span>
          </label>
          <input
            id="route-origin"
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            className="ui-input text-xs font-medium"
          />
        </div>

        <div>
          <label htmlFor="route-destination" className="text-ink-secondary font-bold block mb-1 flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[var(--status-danger-fg)]" />
            <span>{isHi ? 'गंतव्य बिंदु' : 'Destination Point'}</span>
          </label>
          <input
            id="route-destination"
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            className="ui-input text-xs font-medium"
          />
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-end gap-2">
          <div className="flex-1 min-w-0">
            <label htmlFor="route-departure" className="text-ink-secondary font-bold block mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[var(--status-info-fg)]" />
              <span>{isHi ? 'प्रस्थान समय' : 'Departure Time'}</span>
            </label>
            <input
              id="route-departure"
              type="text"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="ui-input text-xs font-medium"
            />
          </div>
          <button
            type="button"
            onClick={handleCompare}
            disabled={isLoading}
            className="ui-btn-primary text-xs px-5 h-[42px] shrink-0"
          >
            {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
            <span>{isHi ? 'तुलना करें' : 'Compare'}</span>
          </button>
        </div>
      </div>

      {/* Explicit Error Banner */}
      {errorMessage && (
        <div role="alert" className="ui-badge-danger p-3.5 rounded-xl text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Comparison Results */}
      {routeResult && (
        <div className="space-y-4 pt-2">
          {!routeResult.has_sufficient_coverage ? (
            <div role="status" className="ui-badge-warn p-4 rounded-xl text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p>
                  <strong>{isHi ? 'कवरेज सूचना:' : 'Coverage Notice:'}</strong>{' '}
                  {isHi
                    ? 'विश्वसनीय प्रदूषण तुलना के लिए पर्याप्त कोरिडोर सेंसर कवरेज उपलब्ध नहीं है। वैज्ञानिक सटीकता बनाए रखने के लिए मार्ग अनुशंसा स्थगित की गई है।'
                    : 'Insufficient environmental coverage for a reliable pollution comparison. Environmental recommendations are deferred to protect scientific accuracy.'}
                </p>
                <p className="text-[11px] opacity-90">
                  {routeResult.origin} &rarr; {routeResult.destination} ({routeResult.travel_mode}, {routeResult.departure_time})
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {routeResult.routes.map((route: RouteOption) => {
                const isRecommended = route.route_id === routeResult.recommended_route_id;
                return (
                  <div
                    key={route.route_id}
                    className={`rounded-2xl p-5 border shadow-sm space-y-3 transition flex flex-col justify-between ${
                      isRecommended
                        ? 'bg-surface-secondary border-brand ring-1 ring-brand/40'
                        : 'bg-surface-secondary border-token'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-black text-ink flex items-center gap-1.5">
                          {isRecommended && <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />}
                          <span>{route.route_name}</span>
                        </span>
                        {isRecommended && (
                          <span className="text-[11px] font-bold uppercase px-2.5 py-0.5 rounded bg-brand text-brand-fg shadow-sm">
                            Recommended Clean Route
                          </span>
                        )}
                      </div>

                      {/* Distance & Duration & Exposure Grid */}
                      <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                        <div className="p-2.5 rounded-xl bg-surface border border-token">
                          <span className="text-[11px] text-ink-secondary block uppercase">Distance</span>
                          <span className="text-sm font-bold text-ink font-mono">{route.distance_km} km</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-surface border border-token">
                          <span className="text-[11px] text-ink-secondary block uppercase">Duration</span>
                          <span className="text-sm font-bold text-ink font-mono">{route.duration_minutes} min</span>
                        </div>
                        <div className={`p-2.5 rounded-xl border ${isRecommended ? 'ui-badge-good' : 'bg-surface border-token text-ink'}`}>
                          <span className="text-[11px] uppercase block font-medium">Exposure (C&times;t)</span>
                          <span className="text-sm font-black font-mono">{route.estimated_exposure_indicator}</span>
                          <span className="text-[10px] ml-0.5">&mu;g&middot;h/m&sup3;</span>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-xl bg-surface border border-token text-xs space-y-1">
                        <div className="flex justify-between text-ink-secondary text-xs">
                          <span>Traffic Proximity Risk:</span>
                          <span className={`font-bold ${route.traffic_proximity_risk === 'HIGH' ? 'text-[var(--status-danger-fg)]' : 'text-[var(--status-good-fg)]'}`}>
                            {route.traffic_proximity_risk}
                          </span>
                        </div>
                        <div className="flex justify-between text-ink-secondary text-xs">
                          <span>Active Station Coverage:</span>
                          <span className="font-mono text-ink font-semibold">{route.data_coverage_percentage}%</span>
                        </div>
                        <div className="flex justify-between text-ink-secondary text-xs">
                          <span>Uncertainty Rating:</span>
                          <span className="font-semibold text-ink">{route.uncertainty_rating}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-token text-xs text-ink-secondary flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-brand shrink-0" />
                      <span className="truncate">{route.coverage_summary}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Scientific Methodology & Disclosures */}
          <div className="p-3.5 rounded-xl bg-surface-secondary border border-token text-xs text-ink-secondary space-y-1">
            <p className="flex items-start gap-1.5 text-ink">
              <Info className="w-3.5 h-3.5 text-[var(--status-info-fg)] shrink-0 mt-0.5" />
              <span><strong>{isHi ? 'कार्यप्रणाली:' : 'Methodology:'}</strong> {routeResult.comparison_methodology}</span>
            </p>
            <p className="text-ink-secondary italic pl-5">
              <strong>{isHi ? 'वैज्ञानिक सीमा:' : 'Scientific Limitation:'}</strong> {routeResult.limitations_disclosure}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
