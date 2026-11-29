import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle } from 'lucide-react';
import { Language, MapAvatarPreference, MonitoringStation } from '../../types';
import {
  CPCB_AQI_TIERS,
  ConsentedUserLocation,
  MapMetricMode,
  UNAVAILABLE_AQI_COLOR,
  buildAvatarBadgeHtml,
  createSafePopupContent,
  escapeHtml,
  formatMetricLabel,
  getCenterLabel,
  getCpcbAqiColor,
  getHeatmapEligiblePoints,
  getMetricColor,
  getStationBadgeMeta,
  isPlottableCoordinate,
  isValidCoordinate,
} from './mapUtils';

export {
  CPCB_AQI_TIERS,
  UNAVAILABLE_AQI_COLOR,
  getCpcbAqiColor,
  getHeatmapEligiblePoints,
  getMetricColor,
  isPlottableCoordinate,
  isValidCoordinate,
};
export type { ConsentedUserLocation, MapMetricMode };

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
    const metricLabel = formatMetricLabel(metricMode, aqi, pm25, pm10);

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
