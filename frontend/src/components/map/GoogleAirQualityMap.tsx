import React, { useEffect, useRef, useState } from 'react';
import { MapAvatarPreference, MonitoringStation } from '../../types';
import { useGoogleMaps } from './GoogleMapProvider';

export interface ConsentedUserLocation {
  latitude: number;
  longitude: number;
  accuracy_m?: number;
  timestamp: string;
}

interface GoogleAirQualityMapProps {
  latitude: number;
  longitude: number;
  cityName: string;
  aqi: number | null;
  category: string;
  stations: MonitoringStation[];
  source?: string;
  timestamp?: string | null;
  observationType?: string;
  freshnessStatus?: string;
  userLocation?: ConsentedUserLocation | null;
  avatarPreference: MapAvatarPreference;
}

function isValidLatLon(lat: unknown, lon: unknown): boolean {
  return (
    typeof lat === 'number' &&
    typeof lon === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

function buildAvatarSvgDataUri(avatar: MapAvatarPreference): string {
  const palette =
    avatar === 'male'
      ? { bg: '#0EA5E9', symbol: '#E0F2FE' }
      : avatar === 'female'
      ? { bg: '#EC4899', symbol: '#FCE7F3' }
      : { bg: '#10B981', symbol: '#D1FAE5' };

  const badgePath =
    avatar === 'male'
      ? '<circle cx="16" cy="12" r="4.5" fill="#E0F2FE"/><path d="M9 24c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5" fill="#E0F2FE"/>'
      : avatar === 'female'
      ? '<circle cx="16" cy="11.5" r="4.2" fill="#FCE7F3"/><path d="M8.5 24l2.2-5.8h10.6l2.2 5.8z" fill="#FCE7F3"/>'
      : '<circle cx="16" cy="16" r="5" fill="#D1FAE5"/><circle cx="16" cy="16" r="2.2" fill="#065F46"/>';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="${palette.bg}" stroke="#FFFFFF" stroke-width="2.5"/>${badgePath}</svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createSafeInfoContent(lines: Array<{ label?: string; value: string; muted?: boolean }>): HTMLElement {
  const root = document.createElement('div');
  root.style.fontFamily = 'Inter, sans-serif';
  root.style.backgroundColor = '#FFFFFF';
  root.style.color = '#172321';
  root.style.padding = '4px 6px';
  root.style.maxWidth = '260px';

  lines.forEach((item, idx) => {
    const p = document.createElement('div');
    p.style.marginTop = idx === 0 ? '0px' : '4px';
    p.style.fontSize = idx === 0 ? '13px' : '11px';
    p.style.fontWeight = idx === 0 ? '700' : '400';
    p.style.color = item.muted ? '#465A54' : '#172321';

    if (item.label) {
      const strong = document.createElement('strong');
      strong.textContent = `${item.label}: `;
      p.appendChild(strong);
    }
    p.appendChild(document.createTextNode(item.value));
    root.appendChild(p);
  });

  return root;
}

const DARK_MAP_STYLES: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#0f1e36' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b132b' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#081024' }] },
];

export const GoogleAirQualityMap: React.FC<GoogleAirQualityMapProps> = ({
  latitude,
  longitude,
  cityName,
  aqi,
  category,
  stations,
  source = 'Open-Meteo Atmospheric Service',
  timestamp,
  observationType = 'unavailable',
  freshnessStatus = 'unknown',
  userLocation,
  avatarPreference,
}) => {
  const { status, mapId } = useGoogleMaps();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const overlaysRef = useRef<Array<{ setMap?: (m: null) => void; map?: google.maps.Map | null }>>([]);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const [isLightTheme, setIsLightTheme] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const updateTheme = () => {
      setIsLightTheme(document.documentElement.dataset.theme === 'light');
    };
    const observer = new MutationObserver(updateTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (status !== 'ready' || !mapContainerRef.current || !window.google?.maps) return;
    if (!isValidLatLon(latitude, longitude) || longitude < -180 || longitude > 180) return;

    const gmaps = window.google.maps;
    const center = { lat: latitude, lng: longitude };
    const resolvedStyles = mapId ? undefined : isLightTheme ? [] : DARK_MAP_STYLES;

    if (!mapInstanceRef.current) {
      mapInstanceRef.current = new gmaps.Map(mapContainerRef.current, {
        center,
        zoom: 12,
        mapId,
        zoomControl: true,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: true,
        styles: resolvedStyles,
      });
    } else {
      mapInstanceRef.current.setCenter(center);
      mapInstanceRef.current.setZoom(12);
      if (!mapId) {
        const mutableMap = mapInstanceRef.current as unknown as {
          setOptions?: (opts: google.maps.MapOptions) => void;
        };
        mutableMap.setOptions?.({ styles: resolvedStyles });
      }
    }

    const map = mapInstanceRef.current;

    // Clear previous overlays
    overlaysRef.current.forEach((ov) => {
      if (typeof ov.setMap === 'function') {
        ov.setMap(null);
      } else if ('map' in ov) {
        ov.map = null;
      }
    });
    overlaysRef.current = [];

    if (!infoWindowRef.current) {
      infoWindowRef.current = new gmaps.InfoWindow();
    }
    const infoWindow = infoWindowRef.current;

    // 1. City AQI zone circle overlay
    const circleColor =
      aqi === null ? '#64748B' : aqi > 200 ? '#EF4444' : aqi > 100 ? '#F59E0B' : '#10B981';

    const cityCircle = new gmaps.Circle({
      strokeColor: circleColor,
      strokeOpacity: 0.85,
      strokeWeight: 2,
      fillColor: circleColor,
      fillOpacity: 0.22,
      map,
      center,
      radius: 3500,
    });
    overlaysRef.current.push(cityCircle);

    const cityMarker = new gmaps.Marker({
      position: center,
      map,
      title: `${cityName} Center`,
    });
    cityMarker.addListener('click', () => {
      infoWindow.close();
      const content = createSafeInfoContent([
        { value: `${cityName} Air Quality Summary` },
        { label: 'CPCB AQI', value: aqi !== null ? `${aqi} (${category})` : `Unavailable (${category})` },
        { label: 'Classification', value: `${observationType} • freshness: ${freshnessStatus}` },
        { label: 'Source', value: source, muted: true },
        { label: 'Observed', value: timestamp ? new Date(timestamp).toLocaleString() : 'Unavailable', muted: true },
      ]);
      infoWindow.setContent ? infoWindow.setContent(content) : null;
      infoWindow.open({ map, anchor: cityMarker });
    });
    overlaysRef.current.push(cityMarker);

    // 2. Station markers (strictly validated coordinates only)
    const canUseAdvanced = Boolean(mapId && gmaps.marker?.AdvancedMarkerElement);

    stations.forEach((st) => {
      const sLat = st.latitude;
      const sLon = st.longitude;
      if (typeof sLat !== 'number' || typeof sLon !== 'number' || !isValidLatLon(sLat, sLon)) {
        return;
      }

      const pos = { lat: sLat, lng: sLon };
      const isLiveMeasured = st.provenance === 'MEASURED';
      const freshnessNote = isLiveMeasured
        ? `Live measured telemetry (${st.last_updated})`
        : 'Coordinate reference only — live station telemetry unavailable';

      const stationInfoContent = createSafeInfoContent([
        { value: st.name },
        { label: 'Location', value: `${st.city}, ${st.state} (${st.distance_km} km)` },
        { label: 'Provenance', value: st.provenance },
        { label: 'Data Source', value: st.source, muted: true },
        { label: 'Freshness', value: freshnessNote, muted: true },
      ]);

      if (canUseAdvanced && gmaps.marker?.AdvancedMarkerElement) {
        const badge = document.createElement('div');
        badge.style.padding = '3px 7px';
        badge.style.borderRadius = '9999px';
        badge.style.fontSize = '10px';
        badge.style.fontWeight = '700';
        badge.style.color = '#FFFFFF';
        badge.style.backgroundColor = isLiveMeasured ? '#10B981' : '#D97706';
        badge.style.border = '2px solid #FFFFFF';
        badge.style.boxShadow = '0 2px 6px rgba(0,0,0,0.45)';
        badge.textContent = isLiveMeasured ? 'LIVE' : 'REF';

        const advMarker = new gmaps.marker.AdvancedMarkerElement({
          map,
          position: pos,
          title: st.name,
          content: badge,
        });
        advMarker.addListener('click', () => {
          infoWindow.close();
          infoWindow.setContent ? infoWindow.setContent(stationInfoContent) : null;
          infoWindow.open({ map, anchor: advMarker });
        });
        overlaysRef.current.push(advMarker);
      } else {
        const marker = new gmaps.Marker({
          position: pos,
          map,
          title: st.name,
        });
        marker.addListener('click', () => {
          infoWindow.close();
          infoWindow.setContent ? infoWindow.setContent(stationInfoContent) : null;
          infoWindow.open({ map, anchor: marker });
        });
        overlaysRef.current.push(marker);
      }
    });

    // 3. Explicit user location marker (only when user granted consent)
    if (
      userLocation &&
      isValidLatLon(userLocation.latitude, userLocation.longitude) &&
      userLocation.longitude >= -180 &&
      userLocation.longitude <= 180
    ) {
      const userPos = { lat: userLocation.latitude, lng: userLocation.longitude };
      const avatarUrl = buildAvatarSvgDataUri(avatarPreference);
      const userMarker = new gmaps.Marker({
        position: userPos,
        map,
        title: `Your Location (${avatarPreference} avatar)`,
        icon: {
          url: avatarUrl,
          scaledSize: new gmaps.Size(32, 32),
        },
      });
      userMarker.addListener('click', () => {
        infoWindow.close();
        const content = createSafeInfoContent([
          { value: 'Consented Browser Location' },
          { label: 'Avatar Mode', value: avatarPreference },
          { label: 'Coordinates', value: `${userLocation.latitude.toFixed(4)}, ${userLocation.longitude.toFixed(4)}` },
          { label: 'Captured', value: new Date(userLocation.timestamp).toLocaleTimeString(), muted: true },
        ]);
        infoWindow.setContent ? infoWindow.setContent(content) : null;
        infoWindow.open({ map, anchor: userMarker });
      });
      overlaysRef.current.push(userMarker);
    }
  }, [
    status,
    mapId,
    latitude,
    longitude,
    cityName,
    aqi,
    category,
    stations,
    source,
    timestamp,
    observationType,
    freshnessStatus,
    userLocation,
    avatarPreference,
    isLightTheme,
  ]);

  return (
    <div
      ref={mapContainerRef}
      data-testid="google-air-quality-map"
      className="w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden border border-token shadow-lg bg-surface-secondary"
    />
  );
};
