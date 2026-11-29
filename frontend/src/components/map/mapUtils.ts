import { MapAvatarPreference, MonitoringStation } from '../../types';

export interface ConsentedUserLocation {
  latitude: number;
  longitude: number;
  accuracy_m?: number;
  timestamp: string;
}

export type MapMetricMode = 'aqi' | 'pm25' | 'pm10';
export type MapEngineProvider = 'openfreemap' | 'leaflet_osm';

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

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function createSafePopupContent(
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

export function buildAvatarBadgeHtml(avatar: MapAvatarPreference): string {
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

export function buildAvatarSvgDataUri(avatar: MapAvatarPreference): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(buildAvatarBadgeHtml(avatar))}`;
}

export function getStationBadgeMeta(st: MonitoringStation): {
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

export function getCenterLabel(observationType?: string): 'MODELLED' | 'LIVE' | 'UNAVAILABLE' {
  const norm = (observationType || '').toLowerCase();
  if (norm === 'measured') return 'LIVE';
  if (norm === 'unavailable') return 'UNAVAILABLE';
  return 'MODELLED';
}

export function formatMetricLabel(
  metricMode: MapMetricMode,
  aqi: number | null,
  pm25?: number | null,
  pm10?: number | null
): string {
  if (metricMode === 'pm25') {
    return pm25 !== null && pm25 !== undefined ? `PM2.5 ${pm25} µg/m³` : 'PM2.5 --';
  }
  if (metricMode === 'pm10') {
    return pm10 !== null && pm10 !== undefined ? `PM10 ${pm10} µg/m³` : 'PM10 --';
  }
  return aqi !== null ? `AQI ${aqi}` : 'AQI N/A';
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

/**
 * Generates a closed GeoJSON [lon, lat] ring approximating a geodesic circle.
 */
export function createGeodesicCircleRing(
  lat: number,
  lon: number,
  radiusMeters: number,
  steps: number = 64
): Array<[number, number]> {
  const earthRadiusM = 6371000;
  const angularDist = radiusMeters / earthRadiusM;
  const latRad = (lat * Math.PI) / 180;
  const lonRad = (lon * Math.PI) / 180;
  const ring: Array<[number, number]> = [];

  for (let i = 0; i <= steps; i += 1) {
    const bearing = (2 * Math.PI * i) / steps;
    const destLat = Math.asin(
      Math.sin(latRad) * Math.cos(angularDist) +
        Math.cos(latRad) * Math.sin(angularDist) * Math.cos(bearing)
    );
    const destLon =
      lonRad +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDist) * Math.cos(latRad),
        Math.cos(angularDist) - Math.sin(latRad) * Math.sin(destLat)
      );
    ring.push([(destLon * 180) / Math.PI, (destLat * 180) / Math.PI]);
  }
  return ring;
}

export function isWebGLSupported(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl2 = canvas.getContext('webgl2');
    if (gl2) return true;
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}
