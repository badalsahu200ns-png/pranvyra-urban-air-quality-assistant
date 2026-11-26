import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle } from 'lucide-react';
import { Language, MapAvatarPreference, MonitoringStation } from '../../types';

export interface ConsentedUserLocation {
  latitude: number;
  longitude: number;
  accuracy_m?: number;
  timestamp: string;
}

export type MapMetricMode = 'aqi' | 'pm25' | 'pm10';

export interface LeafletAirQualityMapProps {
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
  pm25?: number | null;
  pm10?: number | null;
  userLocation?: ConsentedUserLocation | null;
  avatarPreference: MapAvatarPreference;
  showAqiZone: boolean;
  showStations: boolean;
  showHeatmap: boolean;
  metricMode: MapMetricMode;
  fitTrigger?: number;
}

const DEFAULT_OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export const CPCB_AQI_TIERS = [
  { label: 'Good', labelHi: 'अच्छा', range: '0–50', min: 0, max: 50, color: '#10B981' },
  { label: 'Satisfactory', labelHi: 'संतोषजनक', range: '51–100', min: 51, max: 100, color: '#84CC16' },
  { label: 'Moderate', labelHi: 'मध्यम', range: '101–200', min: 101, max: 200, color: '#F59E0B' },
  { label: 'Poor', labelHi: 'खराब', range: '201–300', min: 201, max: 300, color: '#F97316' },
  { label: 'Very Poor', labelHi: 'बहुत खराब', range: '301–400', min: 301, max: 400, color: '#EF4444' },
  { label: 'Severe', labelHi: 'गंभीर', range: '401–500', min: 401, max: 500, color: '#7F1D1D' },
] as const;

export const UNAVAILABLE_AQI_COLOR = '#9CA3AF';

export function isValidCoordinate(lat: unknown, lon: unknown): boolean {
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

export function isPlottableCoordinate(lat: unknown, lon: unknown): boolean {
  return isValidCoordinate(lat, lon) && !(lat === 0 && lon === 0);
}

export function getCpcbAqiColor(aqi: number | null | undefined): string {
  if (typeof aqi !== 'number' || !Number.isFinite(aqi) || aqi < 0) {
    return UNAVAILABLE_AQI_COLOR;
  }
  if (aqi <= 50) return '#10B981';
  if (aqi <= 100) return '#84CC16';
  if (aqi <= 200) return '#F59E0B';
  if (aqi <= 300) return '#F97316';
  if (aqi <= 400) return '#EF4444';
  return '#7F1D1D';
}

export function getMetricColor(
  mode: MapMetricMode,
  aqi: number | null | undefined,
  pm25?: number | null,
  pm10?: number | null
): string {
  if (mode === 'pm25') {
    if (typeof pm25 !== 'number' || !Number.isFinite(pm25) || pm25 < 0) {
      return UNAVAILABLE_AQI_COLOR;
    }
    if (pm25 <= 30) return '#10B981';
    if (pm25 <= 60) return '#84CC16';
    if (pm25 <= 90) return '#F59E0B';
    if (pm25 <= 120) return '#F97316';
    if (pm25 <= 250) return '#EF4444';
    return '#7F1D1D';
  }
  if (mode === 'pm10') {
    if (typeof pm10 !== 'number' || !Number.isFinite(pm10) || pm10 < 0) {
      return UNAVAILABLE_AQI_COLOR;
    }
    if (pm10 <= 50) return '#10B981';
    if (pm10 <= 100) return '#84CC16';
    if (pm10 <= 250) return '#F59E0B';
    if (pm10 <= 350) return '#F97316';
    if (pm10 <= 430) return '#EF4444';
    return '#7F1D1D';
  }
  return getCpcbAqiColor(aqi);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createSafePopupContent(
  lines: Array<{ label?: string; value: string; muted?: boolean }>
): HTMLElement {
  const root = document.createElement('div');
  root.style.fontFamily = 'Inter, sans-serif';
  root.style.backgroundColor = '#FFFFFF';
  root.style.color = '#172321';
  root.style.padding = '2px 4px';
  root.style.maxWidth = '260px';

  lines.forEach((item, idx) => {
    const row = document.createElement('div');
    row.style.marginTop = idx === 0 ? '0px' : '4px';
    row.style.fontSize = idx === 0 ? '13px' : '11px';
    row.style.fontWeight = idx === 0 ? '700' : '400';
    row.style.lineHeight = '1.35';
    row.style.color = item.muted ? '#465A54' : '#172321';

    if (item.label) {
      const strong = document.createElement('strong');
      strong.textContent = `${item.label}: `;
      row.appendChild(strong);
    }
    row.appendChild(document.createTextNode(item.value));
    root.appendChild(row);
  });

  return root;
}

function buildAvatarBadgeHtml(avatar: MapAvatarPreference): string {
  const palette =
    avatar === 'male'
      ? { bg: '#0EA5E9', fg: '#E0F2FE' }
      : avatar === 'female'
      ? { bg: '#EC4899', fg: '#FCE7F3' }
      : { bg: '#10B981', fg: '#D1FAE5' };

  const shape =
    avatar === 'male'
      ? `<circle cx="16" cy="12" r="4.5" fill="${palette.fg}"/><path d="M9 24c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5" fill="${palette.fg}"/>`
      : avatar === 'female'
      ? `<circle cx="16" cy="11.5" r="4.2" fill="${palette.fg}"/><path d="M8.5 24l2.2-5.8h10.6l2.2 5.8z" fill="${palette.fg}"/>`
      : `<circle cx="16" cy="16" r="5" fill="${palette.fg}"/><circle cx="16" cy="16" r="2.2" fill="#065F46"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="${palette.bg}" stroke="#FFFFFF" stroke-width="2.5"/>${shape}</svg>`;
}

function getStationBadgeMeta(st: MonitoringStation): {
  tag: 'LIVE' | 'MODELLED' | 'REFERENCE';
  bg: string;
} {
  const prov = (st.provenance || '').toUpperCase();
  const obs = (st.observation_type || '').toLowerCase();
  if (prov === 'MEASURED' || obs === 'measured') {
    return { tag: 'LIVE', bg: '#10B981' };
  }
  if (prov === 'MODELLED' || obs === 'modelled') {
    return { tag: 'MODELLED', bg: '#0EA5E9' };
  }
  return { tag: 'REFERENCE', bg: '#D97706' };
}

function getCenterLabel(observationType?: string): 'MODELLED' | 'LIVE' | 'UNAVAILABLE' {
  const norm = (observationType || '').toLowerCase();
  if (norm === 'measured') return 'LIVE';
  if (norm === 'unavailable') return 'UNAVAILABLE';
  return 'MODELLED';
}

export function getHeatmapEligiblePoints(
  latitude: number,
  longitude: number,
  metricMode: MapMetricMode,
  aqi: number | null,
  pm25: number | null | undefined,
  pm10: number | null | undefined,
  stations: MonitoringStation[]
): Array<{ lat: number; lon: number; value: number; color: string }> {
  const points: Array<{ lat: number; lon: number; value: number; color: string }> = [];

  const cityVal = metricMode === 'aqi' ? aqi : metricMode === 'pm25' ? pm25 : pm10;
  if (isPlottableCoordinate(latitude, longitude) && typeof cityVal === 'number' && Number.isFinite(cityVal)) {
    points.push({
      lat: latitude,
      lon: longitude,
      value: cityVal,
      color: getMetricColor(metricMode, aqi, pm25, pm10),
    });
  }

  stations.forEach((st) => {
    const stLat = st.latitude;
    const stLon = st.longitude;
    if (typeof stLat !== 'number' || typeof stLon !== 'number' || !isPlottableCoordinate(stLat, stLon)) {
      return;
    }
    const stVal = metricMode === 'aqi' ? st.aqi : metricMode === 'pm25' ? st.pm25 : st.pm10;
    if (typeof stVal === 'number' && Number.isFinite(stVal)) {
      points.push({
        lat: stLat,
        lon: stLon,
        value: stVal,
        color: getMetricColor(metricMode, st.aqi, st.pm25, st.pm10),
      });
    }
  });

  return points;
}

export const LeafletAirQualityMap: React.FC<LeafletAirQualityMapProps> = ({
  latitude,
  longitude,
  cityName,
  aqi,
  category,
  stations,
  language = 'en',
  source = 'Open-Meteo Atmospheric Service',
  timestamp,
  observationType = 'modelled',
  freshnessStatus = 'unknown',
  pm25 = null,
  pm10 = null,
  userLocation,
  avatarPreference,
  showAqiZone,
  showStations,
  showHeatmap,
  metricMode,
  fitTrigger = 0,
}) => {
  const isHi = language === 'hi';
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const overlayGroupRef = useRef<L.LayerGroup | null>(null);
  const [tileError, setTileError] = useState<boolean>(false);

  const heatmapPoints = useMemo(
    () => getHeatmapEligiblePoints(latitude, longitude, metricMode, aqi, pm25, pm10, stations),
    [latitude, longitude, metricMode, aqi, pm25, pm10, stations]
  );

  // Initialize Leaflet map once on mount and clean up completely on unmount
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const initialLat = isPlottableCoordinate(latitude, longitude) ? latitude : 20.2961;
    const initialLon = isPlottableCoordinate(latitude, longitude) ? longitude : 85.8245;

    const map = L.map(container, {
      center: [initialLat, initialLon],
      zoom: 12,
      zoomControl: true,
      attributionControl: true,
    });

    const tileUrl =
      (import.meta.env.VITE_OSM_TILE_URL || DEFAULT_OSM_TILE_URL).trim() || DEFAULT_OSM_TILE_URL;
    const attribution =
      (import.meta.env.VITE_OSM_ATTRIBUTION || DEFAULT_OSM_ATTRIBUTION).trim() ||
      DEFAULT_OSM_ATTRIBUTION;

    const tileLayer = L.tileLayer(tileUrl, {
      maxZoom: 19,
      attribution,
      crossOrigin: true,
    });

    tileLayer.on('tileerror', () => {
      setTileError(true);
    });
    tileLayer.on('tileload', () => {
      setTileError(false);
    });

    tileLayer.addTo(map);

    const overlayGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    overlayGroupRef.current = overlayGroup;

    // Ensure Leaflet recalculates viewport dimensions after initial layout & container resizes
    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      overlayGroup.clearLayers();
      map.remove();
      mapInstanceRef.current = null;
      overlayGroupRef.current = null;
    };
    // Mount-only lifecycle; center/layers sync in the dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync markers, circles, heatmap, popups, and bounds when environmental state changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    const overlayGroup = overlayGroupRef.current;
    if (!map || !overlayGroup) return;
    if (!isPlottableCoordinate(latitude, longitude)) return;

    overlayGroup.clearLayers();

    const boundsPoints: L.LatLngExpression[] = [[latitude, longitude]];
    const zoneColor = getMetricColor(metricMode, aqi, pm25, pm10);
    const centerTag = getCenterLabel(observationType);

    const metricLabel =
      metricMode === 'pm25'
        ? pm25 !== null && pm25 !== undefined
          ? `PM2.5 ${pm25} µg/m³`
          : 'PM2.5 --'
        : metricMode === 'pm10'
        ? pm10 !== null && pm10 !== undefined
          ? `PM10 ${pm10} µg/m³`
          : 'PM10 --'
        : aqi !== null
        ? `AQI ${aqi}`
        : 'AQI N/A';

    // 1. Optional City AQI Zone Circle
    if (showAqiZone) {
      L.circle([latitude, longitude], {
        radius: 3500,
        color: zoneColor,
        weight: 2,
        opacity: 0.85,
        fillColor: zoneColor,
        fillOpacity: 0.2,
      }).addTo(overlayGroup);
    }

    // 2. City Center Marker with explicit MODELLED / LIVE / UNAVAILABLE badge
    const safeCityTitle = escapeHtml(cityName);
    const safeMetricLabel = escapeHtml(metricLabel);
    const centerBadgeIcon = L.divIcon({
      className: 'pranvyra-leaflet-center-icon',
      html: `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9999px;background:#172321;color:#FFFFFF;border:2px solid ${zoneColor};box-shadow:0 3px 10px rgba(0,0,0,0.35);font-family:Inter,sans-serif;font-size:11px;font-weight:700;white-space:nowrap;transform:translate(-50%,-50%);"><span style="width:8px;height:8px;border-radius:9999px;background:${zoneColor};display:inline-block;"></span><span>${safeCityTitle}</span><span style="opacity:0.85;font-weight:600;">${safeMetricLabel}</span><span style="font-size:9px;padding:1px 5px;border-radius:9999px;background:rgba(255,255,255,0.16);">${centerTag}</span></div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const cityMarker = L.marker([latitude, longitude], {
      icon: centerBadgeIcon,
      title: `${cityName} (${centerTag})`,
    });

    cityMarker.bindPopup(
      createSafePopupContent([
        { value: `${cityName} Air Quality Summary (${centerTag})` },
        {
          label: 'CPCB NAQI',
          value: aqi !== null ? `${aqi} (${category})` : `Unavailable (${category})`,
        },
        {
          label: 'Particulates',
          value: `PM2.5: ${pm25 ?? '--'} µg/m³ • PM10: ${pm10 ?? '--'} µg/m³`,
        },
        { label: 'Classification', value: `${observationType} • freshness: ${freshnessStatus}` },
        { label: 'Source', value: source, muted: true },
        {
          label: 'Observed',
          value: timestamp ? new Date(timestamp).toLocaleString() : 'Unavailable',
          muted: true,
        },
      ])
    );
    cityMarker.addTo(overlayGroup);

    // 3. Monitoring Station Pins (strictly validated coordinates only)
    if (showStations) {
      stations.forEach((st) => {
        const stLat = st.latitude;
        const stLon = st.longitude;
        if (typeof stLat !== 'number' || typeof stLon !== 'number' || !isPlottableCoordinate(stLat, stLon)) {
          return;
        }
        boundsPoints.push([stLat, stLon]);

        const badge = getStationBadgeMeta(st);
        const stColor =
          badge.tag === 'LIVE'
            ? getMetricColor(metricMode, st.aqi, st.pm25, st.pm10)
            : badge.bg;

        const stationIcon = L.divIcon({
          className: 'pranvyra-leaflet-station-icon',
          html: `<div style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:9999px;background:${badge.bg};color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.4);font-family:Inter,sans-serif;font-size:10px;font-weight:700;white-space:nowrap;transform:translate(-50%,-50%);"><span style="width:6px;height:6px;border-radius:9999px;background:${stColor};border:1px solid rgba(255,255,255,0.8);display:inline-block;"></span><span>${badge.tag}</span></div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const popupLines: Array<{ label?: string; value: string; muted?: boolean }> = [
          { value: st.name },
          { label: 'Location', value: `${st.city}, ${st.state} (${st.distance_km} km)` },
          { label: 'Classification', value: `${badge.tag} (${st.provenance})` },
        ];

        if (st.aqi != null || st.pm25 != null || st.pm10 != null) {
          popupLines.push({
            label: 'Readings',
            value: `AQI: ${st.aqi ?? '--'} • PM2.5: ${st.pm25 ?? '--'} µg/m³ • PM10: ${st.pm10 ?? '--'} µg/m³`,
          });
        } else {
          popupLines.push({
            label: 'Telemetry',
            value: 'Coordinate reference only — live station pollutant readings unavailable',
          });
        }

        popupLines.push({ label: 'Source', value: st.source, muted: true });
        popupLines.push({ label: 'Last Updated', value: st.last_updated, muted: true });

        const marker = L.marker([stLat, stLon], {
          icon: stationIcon,
          title: `${st.name} (${badge.tag})`,
        });
        marker.bindPopup(createSafePopupContent(popupLines));
        marker.addTo(overlayGroup);
      });
    }

    // 4. Spatial Heatmap Overlay (ONLY when >= 3 valid points have real pollutant/AQI values)
    if (showHeatmap && heatmapPoints.length >= 3) {
      heatmapPoints.forEach((pt) => {
        L.circle([pt.lat, pt.lon], {
          radius: 4200,
          stroke: false,
          fillColor: pt.color,
          fillOpacity: 0.16,
          interactive: false,
        }).addTo(overlayGroup);

        L.circle([pt.lat, pt.lon], {
          radius: 2100,
          stroke: false,
          fillColor: pt.color,
          fillOpacity: 0.24,
          interactive: false,
        }).addTo(overlayGroup);
      });
    }

    // 5. Explicit Consented User Location Avatar Marker
    if (
      userLocation &&
      typeof userLocation.latitude === 'number' &&
      typeof userLocation.longitude === 'number' &&
      isPlottableCoordinate(userLocation.latitude, userLocation.longitude)
    ) {
      const uLat = userLocation.latitude;
      const uLon = userLocation.longitude;
      boundsPoints.push([uLat, uLon]);

      if (
        typeof userLocation.accuracy_m === 'number' &&
        Number.isFinite(userLocation.accuracy_m) &&
        userLocation.accuracy_m > 0 &&
        userLocation.accuracy_m <= 50000
      ) {
        L.circle([uLat, uLon], {
          radius: userLocation.accuracy_m,
          color: '#0EA5E9',
          weight: 1,
          opacity: 0.5,
          fillColor: '#0EA5E9',
          fillOpacity: 0.1,
          interactive: false,
        }).addTo(overlayGroup);
      }

      const avatarIcon = L.divIcon({
        className: 'pranvyra-leaflet-avatar-icon',
        html: `<div style="transform:translate(-50%,-50%);filter:drop-shadow(0 2px 6px rgba(0,0,0,0.45));">${buildAvatarBadgeHtml(
          avatarPreference
        )}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const userMarker = L.marker([uLat, uLon], {
        icon: avatarIcon,
        title: `Your Location (${avatarPreference} avatar)`,
      });

      userMarker.bindPopup(
        createSafePopupContent([
          { value: 'Consented Browser Location' },
          { label: 'Avatar Mode', value: avatarPreference },
          { label: 'Coordinates', value: `${uLat.toFixed(4)}, ${uLon.toFixed(4)}` },
          {
            label: 'Captured',
            value: new Date(userLocation.timestamp).toLocaleTimeString(),
            muted: true,
          },
        ])
      );
      userMarker.addTo(overlayGroup);
    }

    // Fit map bounds cleanly to all valid points
    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [40, 40], maxZoom: 13 });
    } else {
      map.setView([latitude, longitude], 12);
    }
  }, [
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
    pm25,
    pm10,
    userLocation,
    avatarPreference,
    showAqiZone,
    showStations,
    showHeatmap,
    metricMode,
    heatmapPoints,
    fitTrigger,
  ]);

  return (
    <div className="space-y-2">
      {tileError && (
        <div
          role="status"
          className="ui-badge-warn rounded-xl px-3 py-2 text-xs flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            {isHi
              ? 'OpenStreetMap मैप टाइल्स लोड करने में समस्या आ रही है। डेटा मार्कर और निर्देशांक अभी भी सक्रिय हैं।'
              : 'Some OpenStreetMap base tiles could not be loaded (network/tile policy). Verified markers and coordinates remain active.'}
          </span>
        </div>
      )}

      <div
        ref={mapContainerRef}
        data-testid="leaflet-air-quality-map"
        aria-label={`Interactive OpenStreetMap air quality map for ${cityName}`}
        className="w-full h-[360px] sm:h-[420px] lg:h-[460px] rounded-2xl overflow-hidden border border-token shadow-lg bg-surface-secondary z-0"
      />
    </div>
  );
};
