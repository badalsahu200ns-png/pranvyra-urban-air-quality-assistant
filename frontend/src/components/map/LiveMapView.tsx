import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  Maximize2,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import { Language, MapAvatarPreference, MonitoringStation } from '../../types';
import {
  loadMapAvatarPreference,
  saveMapAvatarPreference,
} from '../../services/storage';
import {
  CPCB_AQI_TIERS,
  ConsentedUserLocation,
  MapEngineProvider,
  MapMetricMode,
  UNAVAILABLE_AQI_COLOR,
  getHeatmapEligiblePoints,
  isPlottableCoordinate,
} from './mapUtils';
import { LeafletAirQualityMap } from './LeafletAirQualityMap';
import { OpenFreeMapAirQualityMap } from './OpenFreeMapAirQualityMap';

export interface LiveMapViewProps {
  latitude: number | null | undefined;
  longitude: number | null | undefined;
  cityName: string;
  aqi: number | null;
  category: string;
  stations: MonitoringStation[];
  language?: Language;
  source?: string;
  timestamp?: string | null;
  observationType?: string;
  freshnessStatus?: string;
  pm25?: number | null;
  pm10?: number | null;
}

function resolveDefaultMapEngine(): MapEngineProvider {
  const configured = (import.meta.env.VITE_MAP_PROVIDER || 'openfreemap').trim().toLowerCase();
  return configured === 'leaflet_osm' ? 'leaflet_osm' : 'openfreemap';
}

export const LiveMapView: React.FC<LiveMapViewProps> = ({
  latitude,
  longitude,
  cityName,
  aqi,
  category,
  stations,
  language = 'en',
  source,
  timestamp,
  observationType,
  freshnessStatus,
  pm25 = null,
  pm10 = null,
}) => {
  const isHi = language === 'hi';
  const [avatarPreference, setAvatarPreference] = useState<MapAvatarPreference>(
    loadMapAvatarPreference
  );
  const [geoConsentGranted, setGeoConsentGranted] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<ConsentedUserLocation | null>(null);

  // Map Engine Selection & Automatic WebGL/Style Rollback to Leaflet OSM
  const [selectedEngine, setSelectedEngine] = useState<MapEngineProvider>(resolveDefaultMapEngine);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  // Layer & Metric Display Controls
  const [metricMode, setMetricMode] = useState<MapMetricMode>('aqi');
  const [showAqiZone, setShowAqiZone] = useState<boolean>(true);
  const [showStations, setShowStations] = useState<boolean>(true);
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [fitTrigger, setFitTrigger] = useState<number>(0);

  const hasValidCityCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    isPlottableCoordinate(latitude, longitude);

  const validStations = useMemo(
    () => stations.filter((s) => isPlottableCoordinate(s.latitude, s.longitude)),
    [stations]
  );

  const heatmapPoints = useMemo(() => {
    if (
      typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      !isPlottableCoordinate(latitude, longitude)
    ) {
      return [];
    }
    return getHeatmapEligiblePoints(
      latitude,
      longitude,
      metricMode,
      aqi,
      pm25,
      pm10,
      validStations
    );
  }, [latitude, longitude, metricMode, aqi, pm25, pm10, validStations]);

  const effectiveEngine: MapEngineProvider =
    selectedEngine === 'openfreemap' && !fallbackReason ? 'openfreemap' : 'leaflet_osm';

  const handleEngineSwitch = (next: MapEngineProvider) => {
    setFallbackReason(null);
    setSelectedEngine(next);
  };

  const handleOpenFreeMapFailure = (reason: string) => {
    setFallbackReason(reason);
  };

  const handleSelectAvatar = (pref: MapAvatarPreference) => {
    setAvatarPreference(pref);
    saveMapAvatarPreference(pref);
  };

  const handleRequestUserLocation = () => {
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError(
        isHi
          ? 'इस ब्राउज़र में जियोलोकेशन उपलब्ध नहीं है।'
          : 'Browser geolocation is not supported in this environment.'
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const uLat = pos.coords.latitude;
        const uLon = pos.coords.longitude;
        if (!isPlottableCoordinate(uLat, uLon)) {
          setGeoConsentGranted(false);
          setUserLocation(null);
          setIsLocating(false);
          setGeoError(
            isHi
              ? 'ब्राउज़र से अमान्य GPS निर्देशांक प्राप्त हुए।'
              : 'Received invalid GPS coordinates from browser geolocation.'
          );
          return;
        }
        setGeoConsentGranted(true);
        setUserLocation({
          latitude: uLat,
          longitude: uLon,
          accuracy_m: pos.coords.accuracy,
          timestamp: new Date().toISOString(),
        });
        setIsLocating(false);
      },
      (err) => {
        setGeoConsentGranted(false);
        setUserLocation(null);
        setIsLocating(false);
        setGeoError(
          err?.message ||
            (isHi
              ? 'स्थान अनुमति अस्वीकार की गई। आपकी सहमति के बिना स्थान नहीं दिखाया जाएगा।'
              : 'Location permission declined. Your position is not tracked without explicit consent.')
        );
      },
      { timeout: 8000, enableHighAccuracy: false }
    );
  };

  const handleClearLocation = () => {
    setGeoConsentGranted(false);
    setUserLocation(null);
    setGeoError(null);
  };

  return (
    <div className="space-y-3" data-testid="live-map-view">
      {/* Controls Bar: Geolocation Consent & Explicit Avatar Selection */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-surface-secondary border border-token rounded-2xl p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRequestUserLocation}
            disabled={isLocating}
            className="ui-btn-primary text-xs px-3 py-1.5 rounded-xl"
          >
            {isLocating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            <span>
              {geoConsentGranted
                ? isHi
                  ? 'GPS स्थान अपडेट करें'
                  : 'Refresh Consented Location'
                : isHi
                ? 'मेरा स्थान मैप पर दिखाएं (सहमति)'
                : 'Share My Location (Consent)'}
            </span>
          </button>

          {userLocation && (
            <button
              type="button"
              onClick={handleClearLocation}
              className="ui-btn-secondary text-xs px-2.5 py-1.5 rounded-xl"
            >
              <XCircle className="w-3.5 h-3.5 text-ink-secondary" />
              <span>{isHi ? 'स्थान हटाएं' : 'Clear'}</span>
            </button>
          )}

          {hasValidCityCoords && (
            <button
              type="button"
              onClick={() => setFitTrigger((c) => c + 1)}
              className="ui-btn-secondary text-xs px-2.5 py-1.5 rounded-xl"
              title={isHi ? 'सभी पिन स्क्रीन में फिट करें' : 'Fit map to all active pins'}
            >
              <Maximize2 className="w-3.5 h-3.5 text-brand" />
              <span>{isHi ? 'व्यू रीसेट करें' : 'Fit Bounds'}</span>
            </button>
          )}
        </div>

        {/* Explicit Neutral / Male / Female Avatar Preference (Never inferred from name) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-ink-secondary flex items-center gap-1 mr-1">
            <User className="w-3.5 h-3.5 text-brand" />
            {isHi ? 'मैप अवतार:' : 'Map Avatar:'}
          </span>
          {(['neutral', 'male', 'female'] as MapAvatarPreference[]).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handleSelectAvatar(opt)}
              aria-pressed={avatarPreference === opt}
              className={`px-2.5 py-1 rounded-lg border text-xs font-semibold capitalize transition ${
                avatarPreference === opt
                  ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                  : 'bg-surface border-token text-ink hover:bg-surface-hover'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {/* Layer Controls, Metric Mode & Map Engine Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 bg-surface-secondary border border-token rounded-2xl px-3 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-ink-secondary font-semibold flex items-center gap-1 mr-1">
            <Layers className="w-3.5 h-3.5 text-brand" />
            {isHi ? 'मैप लेयर्स:' : 'Layers:'}
          </span>
          <button
            type="button"
            aria-pressed={showAqiZone}
            onClick={() => setShowAqiZone((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border font-semibold transition ${
              showAqiZone
                ? 'bg-brand text-brand-fg border-transparent'
                : 'bg-surface border-token text-ink-secondary hover:bg-surface-hover'
            }`}
          >
            {isHi ? 'AQI क्षेत्र' : 'AQI Zone'}
          </button>
          <button
            type="button"
            aria-pressed={showStations}
            onClick={() => setShowStations((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border font-semibold transition ${
              showStations
                ? 'bg-brand text-brand-fg border-transparent'
                : 'bg-surface border-token text-ink-secondary hover:bg-surface-hover'
            }`}
          >
            {isHi ? `स्टेशन (${validStations.length})` : `Stations (${validStations.length})`}
          </button>
          <button
            type="button"
            aria-pressed={showHeatmap}
            onClick={() => setShowHeatmap((v) => !v)}
            className={`px-2.5 py-1 rounded-lg border font-semibold transition ${
              showHeatmap
                ? 'bg-brand text-brand-fg border-transparent'
                : 'bg-surface border-token text-ink-secondary hover:bg-surface-hover'
            }`}
          >
            {isHi ? 'हीटमैप' : 'Heatmap'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Metric Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-ink-secondary font-semibold mr-0.5">
              {isHi ? 'प्रदर्शित मान:' : 'Metric:'}
            </span>
            {(
              [
                { key: 'aqi', label: 'AQI' },
                { key: 'pm25', label: 'PM2.5' },
                { key: 'pm10', label: 'PM10' },
              ] as Array<{ key: MapMetricMode; label: string }>
            ).map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={metricMode === m.key}
                onClick={() => setMetricMode(m.key)}
                className={`px-2.5 py-1 rounded-lg border font-semibold transition ${
                  metricMode === m.key
                    ? 'bg-brand text-brand-fg border-transparent'
                    : 'bg-surface border-token text-ink-secondary hover:bg-surface-hover'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Vector OpenFreeMap vs Raster Leaflet OSM Rollback Toggle */}
          <div
            data-testid="map-engine-toggle"
            className="flex flex-wrap items-center gap-1.5 pl-0 sm:pl-2 sm:border-l border-token"
          >
            <span className="text-ink-secondary font-semibold flex items-center gap-1 mr-0.5">
              <MapIcon className="w-3.5 h-3.5 text-brand" />
              {isHi ? 'इंजन:' : 'Engine:'}
            </span>
            <button
              type="button"
              aria-pressed={effectiveEngine === 'openfreemap'}
              onClick={() => handleEngineSwitch('openfreemap')}
              className={`px-2.5 py-1 rounded-lg border font-semibold transition ${
                effectiveEngine === 'openfreemap'
                  ? 'bg-brand text-brand-fg border-transparent'
                  : 'bg-surface border-token text-ink-secondary hover:bg-surface-hover'
              }`}
            >
              OpenFreeMap
            </button>
            <button
              type="button"
              aria-pressed={effectiveEngine === 'leaflet_osm'}
              onClick={() => handleEngineSwitch('leaflet_osm')}
              className={`px-2.5 py-1 rounded-lg border font-semibold transition ${
                effectiveEngine === 'leaflet_osm'
                  ? 'bg-brand text-brand-fg border-transparent'
                  : 'bg-surface border-token text-ink-secondary hover:bg-surface-hover'
              }`}
            >
              {isHi ? 'Leaflet OSM (रोलबैक)' : 'Leaflet OSM (Rollback)'}
            </button>
          </div>
        </div>
      </div>

      {/* Automatic Rollback Disclosure when WebGL / OpenFreeMap Style Fails */}
      {fallbackReason && (
        <div
          role="status"
          data-testid="map-fallback-notice"
          className="ui-badge-info rounded-xl px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isHi
                ? `OpenFreeMap वेक्टर रेंडरर उपलब्ध नहीं होने पर Leaflet OSM रोलबैक पर स्विच किया गया (${fallbackReason})।`
                : `Switched to OpenStreetMap + Leaflet fallback (${fallbackReason}).`}
            </span>
          </span>
          <button
            type="button"
            onClick={() => handleEngineSwitch('openfreemap')}
            className="underline font-semibold text-xs"
          >
            {isHi ? 'पुनः प्रयास करें' : 'Retry OpenFreeMap'}
          </button>
        </div>
      )}

      {/* Honest Sparse Heatmap Disclosure */}
      {showHeatmap && heatmapPoints.length < 3 && (
        <div
          role="status"
          data-testid="heatmap-insufficient-notice"
          className="ui-badge-warn rounded-xl px-3 py-2 text-xs flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {isHi
              ? `हीटमैप अक्षम: स्थानिक घनत्व अपर्याप्त है (न्यूनतम 3 वैध माप बिंदुओं की आवश्यकता है; उपलब्ध: ${heatmapPoints.length})। नकली बिंदु नहीं बनाए जाते।`
              : `Heatmap suppressed: spatial density is insufficient for ${metricMode.toUpperCase()} interpolation (requires >= 3 valid measured/modelled points; available: ${heatmapPoints.length}). Synthetic grid points are never fabricated.`}
          </span>
        </div>
      )}

      {geoError && (
        <div role="alert" className="ui-badge-warn rounded-xl px-3 py-2 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{geoError}</span>
        </div>
      )}

      {/* Map Viewport: Honest Unavailable Coordinates Guard vs OpenFreeMap / Leaflet */}
      {typeof latitude !== 'number' ||
      typeof longitude !== 'number' ||
      !isPlottableCoordinate(latitude, longitude) ? (
        <div
          role="status"
          data-testid="map-unavailable-coords"
          className="w-full rounded-2xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-5 space-y-2 text-xs text-ink"
        >
          <div className="flex items-start gap-2.5">
            <MapPin className="w-5 h-5 text-[var(--status-warn-fg)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-[var(--status-warn-fg)]">
                {isHi
                  ? `${cityName} के लिए मान्य भौगोलिक निर्देशांक उपलब्ध नहीं हैं`
                  : `Valid Geographic Coordinates Unavailable for ${cityName}`}
              </p>
              <p className="text-ink-secondary leading-relaxed">
                {isHi
                  ? 'अमान्य या अनुपस्थित निर्देशांकों के लिए नकली मैप केंद्र (0, 0) नहीं दिखाया जाता। कृपया एक मान्य भारतीय शहर चुनें या सहमति-आधारित GPS स्थान का उपयोग करें।'
                  : 'PRANVYRA never plots fallback (0, 0) coordinates or fabricated map pins when location resolution fails. Please select a valid Indian city or use consented GPS location.'}
              </p>
            </div>
          </div>
        </div>
      ) : effectiveEngine === 'openfreemap' ? (
        <OpenFreeMapAirQualityMap
          latitude={latitude}
          longitude={longitude}
          cityName={cityName}
          aqi={aqi}
          category={category}
          stations={stations}
          language={language}
          source={source}
          timestamp={timestamp}
          observationType={observationType}
          freshnessStatus={freshnessStatus}
          pm25={pm25}
          pm10={pm10}
          userLocation={userLocation}
          avatarPreference={avatarPreference}
          showAqiZone={showAqiZone}
          showStations={showStations}
          showHeatmap={showHeatmap}
          metricMode={metricMode}
          fitTrigger={fitTrigger}
          onRenderFailure={handleOpenFreeMapFailure}
        />
      ) : (
        <LeafletAirQualityMap
          latitude={latitude}
          longitude={longitude}
          cityName={cityName}
          aqi={aqi}
          category={category}
          stations={stations}
          language={language}
          source={source}
          timestamp={timestamp}
          observationType={observationType}
          freshnessStatus={freshnessStatus}
          pm25={pm25}
          pm10={pm10}
          userLocation={userLocation}
          avatarPreference={avatarPreference}
          showAqiZone={showAqiZone}
          showStations={showStations}
          showHeatmap={showHeatmap}
          metricMode={metricMode}
          fitTrigger={fitTrigger}
        />
      )}

      {/* 6-Tier CPCB AQI Color & Marker Type Legend */}
      <div
        data-testid="map-legend"
        className="bg-surface-secondary border border-token rounded-2xl p-3 space-y-2 text-[11px] text-ink-secondary"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="font-bold text-ink">
            {isHi ? 'CPCB NAQI स्तर:' : 'CPCB NAQI Scale:'}
          </span>
          {CPCB_AQI_TIERS.map((tier) => (
            <span key={tier.label} className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                style={{ backgroundColor: tier.color }}
              />
              <span>
                {isHi ? tier.labelHi : tier.label} ({tier.range})
              </span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
              style={{ backgroundColor: UNAVAILABLE_AQI_COLOR }}
            />
            <span>{isHi ? 'अनुपलब्ध' : 'Unavailable'}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1.5 border-t border-token">
          <span className="font-bold text-ink">
            {isHi ? 'मार्कर प्रकार:' : 'Markers:'}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded-full bg-[#10B981] text-white font-bold text-[9px]">
              LIVE
            </span>
            <span>{isHi ? 'मापा गया स्टेशन' : 'Measured Station'}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded-full bg-[#0EA5E9] text-white font-bold text-[9px]">
              MODELLED
            </span>
            <span>{isHi ? 'वायुमंडलीय मॉडल (Open-Meteo)' : 'Atmospheric Model (Open-Meteo)'}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="px-1.5 py-0.5 rounded-full bg-[#D97706] text-white font-bold text-[9px]">
              REFERENCE
            </span>
            <span>{isHi ? 'पंजीकृत स्टेशन संदर्भ' : 'CAAQMS Coordinate Registry'}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] border border-white inline-block" />
            <span>{isHi ? 'आपका स्थान (सहमति)' : 'Your Location (Consent)'}</span>
          </span>
        </div>
      </div>

      {/* Map Data Provenance Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary px-1">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
          <span>
            {effectiveEngine === 'openfreemap'
              ? isHi
                ? `OpenFreeMap (MapLibre GL JS) • सत्यापित स्टेशन पिन (${validStations.length}): स्रोत व ताजगी पॉपअप में देखें।`
                : `OpenFreeMap (MapLibre GL JS) • Verified station pins (${validStations.length}): coordinate provenance & freshness shown in popups.`
              : isHi
              ? `OpenStreetMap + Leaflet • सत्यापित स्टेशन पिन (${validStations.length}): स्रोत व ताजगी पॉपअप में देखें।`
              : `OpenStreetMap + Leaflet • Verified station pins (${validStations.length}): coordinate provenance & freshness shown in popups.`}
          </span>
        </span>
        {stations.length === 0 && (
          <span className="text-[var(--status-warn-fg)] font-medium">
            {isHi
              ? '50 किमी के दायरे में कोई पंजीकृत CAAQMS संदर्भ स्टेशन नहीं मिला।'
              : 'No nearby CAAQMS reference stations registered within 50 km.'}
          </span>
        )}
      </div>
    </div>
  );
};
