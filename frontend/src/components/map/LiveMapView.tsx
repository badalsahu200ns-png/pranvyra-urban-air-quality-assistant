import React, { useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Loader2,
  MapPin,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import { Language, MapAvatarPreference, MonitoringStation } from '../../types';
import {
  loadMapAvatarPreference,
  saveMapAvatarPreference,
} from '../../services/storage';
import { GoogleMapProvider, useGoogleMaps } from './GoogleMapProvider';
import {
  ConsentedUserLocation,
  GoogleAirQualityMap,
} from './GoogleAirQualityMap';

interface LiveMapViewProps {
  latitude: number;
  longitude: number;
  cityName: string;
  aqi: number | null;
  category: string;
  stations: MonitoringStation[];
  language?: Language;
  source?: string;
  timestamp?: string | null;
  observationType?: string;
  freshnessStatus?: string;
}

const LiveMapInner: React.FC<LiveMapViewProps> = ({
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
}) => {
  const { status, errorMessage, mapId } = useGoogleMaps();
  const [avatarPreference, setAvatarPreference] = useState<MapAvatarPreference>(
    loadMapAvatarPreference
  );
  const [geoConsentGranted, setGeoConsentGranted] = useState<boolean>(false);
  const [isLocating, setIsLocating] = useState<boolean>(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<ConsentedUserLocation | null>(null);

  const isHi = language === 'hi';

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
        setGeoConsentGranted(true);
        setUserLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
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

  const validStations = stations.filter(
    (s) =>
      typeof s.latitude === 'number' &&
      typeof s.longitude === 'number' &&
      Number.isFinite(s.latitude) &&
      Number.isFinite(s.longitude)
  );

  return (
    <div className="space-y-3">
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

      {geoError && (
        <div role="alert" className="ui-badge-warn rounded-xl px-3 py-2 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{geoError}</span>
        </div>
      )}

      {/* Map Viewport States: Loading, Missing Key / Auth / Error, or Live Google Map */}
      {status === 'loading' && (
        <div className="w-full h-[360px] rounded-2xl border border-token bg-surface-secondary flex flex-col items-center justify-center gap-2 text-ink-secondary text-xs">
          <Loader2 className="w-6 h-6 animate-spin text-brand" />
          <span>Loading Google Maps JavaScript API...</span>
        </div>
      )}

      {(status === 'missing_key' || status === 'auth_error' || status === 'load_error') && (
        <div className="w-full rounded-2xl border border-[var(--status-warn-border)] bg-[var(--status-warn-bg)] p-5 space-y-3 text-xs text-ink">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[var(--status-warn-fg)] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-[var(--status-warn-fg)]">
                {status === 'missing_key'
                  ? 'Google Maps API Key Not Configured'
                  : 'Google Maps Unavailable / Configuration Error'}
              </p>
              <p className="text-ink leading-relaxed">{errorMessage}</p>
              <p className="text-xs text-ink-secondary">
                Required setup: enable <strong>Maps JavaScript API</strong> + Cloud Billing in Google Cloud Console, restrict by HTTP referrer, and set <code className="px-1 py-0.5 bg-surface border border-token rounded">VITE_GOOGLE_MAPS_API_KEY</code> (plus optional <code className="px-1 py-0.5 bg-surface border border-token rounded">VITE_GOOGLE_MAPS_MAP_ID</code>) in <code className="px-1 py-0.5 bg-surface border border-token rounded">frontend/.env</code>.
              </p>
            </div>
          </div>

          <div className="bg-surface border border-token rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
              Target Coordinates: <strong className="text-ink">{cityName}</strong> ({latitude.toFixed(4)}°N, {longitude.toFixed(4)}°E)
            </span>
            <span>Verified Station Coordinates Ready: {validStations.length}</span>
          </div>
        </div>
      )}

      {status === 'ready' && (
        <GoogleAirQualityMap
          latitude={latitude}
          longitude={longitude}
          cityName={cityName}
          aqi={aqi}
          category={category}
          stations={stations}
          source={source}
          timestamp={timestamp}
          observationType={observationType}
          freshnessStatus={freshnessStatus}
          userLocation={userLocation}
          avatarPreference={avatarPreference}
        />
      )}

      {/* Map Data Provenance & Marker Mode Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary px-1">
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-brand shrink-0" />
          <span>
            Station pins ({validStations.length}): Coordinate reference & source freshness shown in InfoWindows ({mapId ? 'AdvancedMarkerElement' : 'Standard Marker'}).
          </span>
        </span>
        {stations.length === 0 && (
          <span className="text-[var(--status-warn-fg)] font-medium">No nearby CAAQMS reference stations registered within 50 km.</span>
        )}
      </div>
    </div>
  );
};

export const LiveMapView: React.FC<LiveMapViewProps> = (props) => {
  return (
    <GoogleMapProvider>
      <LiveMapInner {...props} />
    </GoogleMapProvider>
  );
};
