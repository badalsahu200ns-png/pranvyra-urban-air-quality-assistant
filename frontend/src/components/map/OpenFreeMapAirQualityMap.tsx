import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Language, MapAvatarPreference, MonitoringStation } from '../../types';
import {
  ConsentedUserLocation,
  MapMetricMode,
  buildAvatarBadgeHtml,
  createGeodesicCircleRing,
  createSafePopupContent,
  escapeHtml,
  formatMetricLabel,
  getCenterLabel,
  getHeatmapEligiblePoints,
  getMetricColor,
  getStationBadgeMeta,
  isPlottableCoordinate,
  isWebGLSupported,
} from './mapUtils';

export interface OpenFreeMapAirQualityMapProps {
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
  onRenderFailure?: (reason: string) => void;
}

const DEFAULT_OPENFREEMAP_LIGHT_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const DEFAULT_OPENFREEMAP_DARK_STYLE = 'https://tiles.openfreemap.org/styles/dark';
const OPENFREEMAP_ATTRIBUTION = 'OpenFreeMap © OpenMapTiles Data from OpenStreetMap';

const ZONE_SOURCE_ID = 'pranvyra-aqi-zone';
const ZONE_FILL_LAYER_ID = 'pranvyra-aqi-zone-fill';
const ZONE_LINE_LAYER_ID = 'pranvyra-aqi-zone-line';

const USER_ACC_SOURCE_ID = 'pranvyra-user-accuracy';
const USER_ACC_FILL_LAYER_ID = 'pranvyra-user-accuracy-fill';
const USER_ACC_LINE_LAYER_ID = 'pranvyra-user-accuracy-line';

const HEATMAP_SOURCE_ID = 'pranvyra-heatmap-points';
const HEATMAP_LAYER_ID = 'pranvyra-aqi-heatmap';

function resolveThemeStyleUrl(): string {
  const lightStyle =
    (import.meta.env.VITE_OPENFREEMAP_STYLE_URL || DEFAULT_OPENFREEMAP_LIGHT_STYLE).trim() ||
    DEFAULT_OPENFREEMAP_LIGHT_STYLE;
  const darkStyle =
    (import.meta.env.VITE_OPENFREEMAP_DARK_STYLE_URL || DEFAULT_OPENFREEMAP_DARK_STYLE).trim() ||
    DEFAULT_OPENFREEMAP_DARK_STYLE;

  const isLight =
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light';
  return isLight ? lightStyle : darkStyle;
}

function removeLayerAndSource(map: maplibregl.Map, layerIds: string[], sourceId: string): void {
  layerIds.forEach((id) => {
    if (map.getLayer(id)) {
      map.removeLayer(id);
    }
  });
  if (map.getSource(sourceId)) {
    map.removeSource(sourceId);
  }
}

export const OpenFreeMapAirQualityMap: React.FC<OpenFreeMapAirQualityMapProps> = ({
  latitude,
  longitude,
  cityName,
  aqi,
  category,
  stations,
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
  onRenderFailure,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const styleLoadedRef = useRef<boolean>(false);
  const activeStyleUrlRef = useRef<string>(resolveThemeStyleUrl());
  const failureReportedRef = useRef<boolean>(false);
  const onRenderFailureRef = useRef(onRenderFailure);
  onRenderFailureRef.current = onRenderFailure;

  const [styleUrl, setStyleUrl] = useState<string>(resolveThemeStyleUrl);

  const heatmapPoints = useMemo(
    () => getHeatmapEligiblePoints(latitude, longitude, metricMode, aqi, pm25, pm10, stations),
    [latitude, longitude, metricMode, aqi, pm25, pm10, stations]
  );

  const syncOverlays = useCallback(
    (map: maplibregl.Map, fitView: boolean) => {
      if (!isPlottableCoordinate(latitude, longitude)) return;

      // Clear previous DOM markers
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];

      const zoneColor = getMetricColor(metricMode, aqi, pm25, pm10);
      const centerTag = getCenterLabel(observationType);
      const metricLabel = formatMetricLabel(metricMode, aqi, pm25, pm10);

      // 1. GeoJSON City AQI Zone Polygon (3.5 km geodesic circle)
      if (map.isStyleLoaded()) {
        removeLayerAndSource(map, [ZONE_FILL_LAYER_ID, ZONE_LINE_LAYER_ID], ZONE_SOURCE_ID);
        if (showAqiZone) {
          map.addSource(ZONE_SOURCE_ID, {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: { color: zoneColor },
              geometry: {
                type: 'Polygon',
                coordinates: [createGeodesicCircleRing(latitude, longitude, 3500)],
              },
            },
          });
          map.addLayer({
            id: ZONE_FILL_LAYER_ID,
            type: 'fill',
            source: ZONE_SOURCE_ID,
            paint: {
              'fill-color': zoneColor,
              'fill-opacity': 0.2,
            },
          });
          map.addLayer({
            id: ZONE_LINE_LAYER_ID,
            type: 'line',
            source: ZONE_SOURCE_ID,
            paint: {
              'line-color': zoneColor,
              'line-width': 2,
              'line-opacity': 0.85,
            },
          });
        }

        // 2. Native MapLibre Heatmap Layer (strictly gated on >= 3 valid spatial points)
        removeLayerAndSource(map, [HEATMAP_LAYER_ID], HEATMAP_SOURCE_ID);
        if (showHeatmap && heatmapPoints.length >= 3) {
          const features = heatmapPoints.map((pt) => ({
            type: 'Feature' as const,
            properties: {
              weight: Math.min(1, Math.max(0.15, pt.value / (metricMode === 'aqi' ? 400 : 250))),
            },
            geometry: {
              type: 'Point' as const,
              coordinates: [pt.lon, pt.lat],
            },
          }));

          map.addSource(HEATMAP_SOURCE_ID, {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features,
            },
          });
          map.addLayer({
            id: HEATMAP_LAYER_ID,
            type: 'heatmap',
            source: HEATMAP_SOURCE_ID,
            paint: {
              'heatmap-weight': ['get', 'weight'],
              'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 8, 1, 14, 2.2],
              'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 8, 28, 14, 54],
              'heatmap-opacity': 0.65,
              'heatmap-color': [
                'interpolate',
                ['linear'],
                ['heatmap-density'],
                0,
                'rgba(16, 185, 129, 0)',
                0.2,
                '#10B981',
                0.4,
                '#84CC16',
                0.6,
                '#F59E0B',
                0.8,
                '#F97316',
                1,
                '#EF4444',
              ],
            },
          });
        }

        // 3. User GPS accuracy circle GeoJSON polygon
        removeLayerAndSource(
          map,
          [USER_ACC_FILL_LAYER_ID, USER_ACC_LINE_LAYER_ID],
          USER_ACC_SOURCE_ID
        );
        if (
          userLocation &&
          typeof userLocation.latitude === 'number' &&
          typeof userLocation.longitude === 'number' &&
          isPlottableCoordinate(userLocation.latitude, userLocation.longitude) &&
          typeof userLocation.accuracy_m === 'number' &&
          Number.isFinite(userLocation.accuracy_m) &&
          userLocation.accuracy_m > 0 &&
          userLocation.accuracy_m <= 50000
        ) {
          map.addSource(USER_ACC_SOURCE_ID, {
            type: 'geojson',
            data: {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'Polygon',
                coordinates: [
                  createGeodesicCircleRing(
                    userLocation.latitude,
                    userLocation.longitude,
                    userLocation.accuracy_m
                  ),
                ],
              },
            },
          });
          map.addLayer({
            id: USER_ACC_FILL_LAYER_ID,
            type: 'fill',
            source: USER_ACC_SOURCE_ID,
            paint: { 'fill-color': '#0EA5E9', 'fill-opacity': 0.1 },
          });
          map.addLayer({
            id: USER_ACC_LINE_LAYER_ID,
            type: 'line',
            source: USER_ACC_SOURCE_ID,
            paint: { 'line-color': '#0EA5E9', 'line-width': 1, 'line-opacity': 0.5 },
          });
        }
      }

      const boundsPoints: Array<[number, number]> = [[longitude, latitude]];

      // 4. City Center Marker
      const centerEl = document.createElement('button');
      centerEl.type = 'button';
      centerEl.setAttribute('aria-label', `${cityName} ${metricLabel} (${centerTag})`);
      centerEl.style.cssText =
        'background:none;border:none;padding:0;cursor:pointer;display:inline-flex;align-items:center;';
      centerEl.innerHTML = `<div style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:9999px;background:#172321;color:#FFFFFF;border:2px solid ${zoneColor};box-shadow:0 3px 10px rgba(0,0,0,0.35);font-family:Inter,sans-serif;font-size:11px;font-weight:700;white-space:nowrap;"><span style="width:8px;height:8px;border-radius:9999px;background:${zoneColor};display:inline-block;"></span><span>${escapeHtml(
        cityName
      )}</span><span style="opacity:0.85;font-weight:600;">${escapeHtml(
        metricLabel
      )}</span><span style="font-size:9px;padding:1px 5px;border-radius:9999px;background:rgba(255,255,255,0.16);">${centerTag}</span></div>`;

      const cityPopup = new maplibregl.Popup({ offset: 18 }).setDOMContent(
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

      const cityMarker = new maplibregl.Marker({ element: centerEl, anchor: 'center' })
        .setLngLat([longitude, latitude])
        .setPopup(cityPopup)
        .addTo(map);
      markersRef.current.push(cityMarker);

      // 5. Verified Monitoring Station Markers
      if (showStations) {
        stations.forEach((st) => {
          const stLat = st.latitude;
          const stLon = st.longitude;
          if (
            typeof stLat !== 'number' ||
            typeof stLon !== 'number' ||
            !isPlottableCoordinate(stLat, stLon)
          ) {
            return;
          }
          boundsPoints.push([stLon, stLat]);

          const badge = getStationBadgeMeta(st);
          const stColor =
            badge.tag === 'LIVE'
              ? getMetricColor(metricMode, st.aqi, st.pm25, st.pm10)
              : badge.bg;

          const stEl = document.createElement('button');
          stEl.type = 'button';
          stEl.setAttribute('aria-label', `${st.name} (${badge.tag})`);
          stEl.style.cssText =
            'background:none;border:none;padding:0;cursor:pointer;display:inline-flex;align-items:center;';
          stEl.innerHTML = `<div style="display:inline-flex;align-items:center;gap:4px;padding:3px 7px;border-radius:9999px;background:${badge.bg};color:#FFFFFF;border:2px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.4);font-family:Inter,sans-serif;font-size:10px;font-weight:700;white-space:nowrap;"><span style="width:6px;height:6px;border-radius:9999px;background:${stColor};border:1px solid rgba(255,255,255,0.8);display:inline-block;"></span><span>${badge.tag}</span></div>`;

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

          const stMarker = new maplibregl.Marker({ element: stEl, anchor: 'center' })
            .setLngLat([stLon, stLat])
            .setPopup(new maplibregl.Popup({ offset: 14 }).setDOMContent(createSafePopupContent(popupLines)))
            .addTo(map);
          markersRef.current.push(stMarker);
        });
      }

      // 6. Explicit Consented User Location Avatar Marker
      if (
        userLocation &&
        typeof userLocation.latitude === 'number' &&
        typeof userLocation.longitude === 'number' &&
        isPlottableCoordinate(userLocation.latitude, userLocation.longitude)
      ) {
        const uLat = userLocation.latitude;
        const uLon = userLocation.longitude;
        boundsPoints.push([uLon, uLat]);

        const userEl = document.createElement('button');
        userEl.type = 'button';
        userEl.setAttribute('aria-label', `Your Location (${avatarPreference} avatar)`);
        userEl.style.cssText =
          'background:none;border:none;padding:0;cursor:pointer;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.45));';
        userEl.innerHTML = buildAvatarBadgeHtml(avatarPreference);

        const userPopup = new maplibregl.Popup({ offset: 18 }).setDOMContent(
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

        const userMarker = new maplibregl.Marker({ element: userEl, anchor: 'center' })
          .setLngLat([uLon, uLat])
          .setPopup(userPopup)
          .addTo(map);
        markersRef.current.push(userMarker);
      }

      // Fit map bounds cleanly to all valid points
      if (fitView) {
        if (boundsPoints.length > 1) {
          const bounds = new maplibregl.LngLatBounds(boundsPoints[0], boundsPoints[0]);
          boundsPoints.forEach((pt) => bounds.extend(pt));
          map.fitBounds(bounds, { padding: 48, maxZoom: 13 });
        } else {
          map.jumpTo({ center: [longitude, latitude], zoom: 12 });
        }
      }
    },
    [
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
    ]
  );

  const syncOverlaysRef = useRef(syncOverlays);
  syncOverlaysRef.current = syncOverlays;

  // Watch document theme attribute to switch between Liberty (Light) and Dark styles
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleThemeChange = () => {
      setStyleUrl(resolveThemeStyleUrl());
    };
    const observer = new MutationObserver(handleThemeChange);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  // Initialize MapLibre GL JS map once on mount with WebGL guard & full cleanup
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    if (!isWebGLSupported()) {
      if (!failureReportedRef.current) {
        failureReportedRef.current = true;
        onRenderFailureRef.current?.(
          'WebGL rendering context is unavailable; falling back to OpenStreetMap + Leaflet.'
        );
      }
      return;
    }

    const initialLat = isPlottableCoordinate(latitude, longitude) ? latitude : 20.2961;
    const initialLon = isPlottableCoordinate(latitude, longitude) ? longitude : 85.8245;
    const initialStyle = resolveThemeStyleUrl();
    activeStyleUrlRef.current = initialStyle;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: initialStyle,
        center: [initialLon, initialLat],
        zoom: 12,
        attributionControl: false,
      });
    } catch (err: any) {
      if (!failureReportedRef.current) {
        failureReportedRef.current = true;
        onRenderFailureRef.current?.(
          err?.message || 'Unable to initialize MapLibre WebGL renderer.'
        );
      }
      return;
    }

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: true, showZoom: true }),
      'top-right'
    );
    map.addControl(
      new maplibregl.AttributionControl({
        compact: false,
        customAttribution: OPENFREEMAP_ATTRIBUTION,
      }),
      'bottom-right'
    );

    const handleReady = () => {
      styleLoadedRef.current = true;
      syncOverlaysRef.current(map, true);
    };

    const handleStyleData = () => {
      if (map.isStyleLoaded()) {
        styleLoadedRef.current = true;
        syncOverlaysRef.current(map, false);
      }
    };

    const handleMapError = (evt: any) => {
      const msg = evt?.error?.message || 'OpenFreeMap style or WebGL error';
      const isFatal =
        !styleLoadedRef.current ||
        /webgl|context|style|failed to fetch|networkerror/i.test(String(msg));
      if (isFatal && !failureReportedRef.current) {
        failureReportedRef.current = true;
        onRenderFailureRef.current?.(String(msg));
      }
    };

    map.on('load', handleReady);
    map.on('styledata', handleStyleData);
    map.on('error', handleMapError);

    mapInstanceRef.current = map;

    const rafId = window.requestAnimationFrame(() => {
      map.resize();
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.resize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.off('load', handleReady);
      map.off('styledata', handleStyleData);
      map.off('error', handleMapError);
      map.remove();
      mapInstanceRef.current = null;
      styleLoadedRef.current = false;
    };
    // Mount-only lifecycle; style & overlay updates happen in dedicated effects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch OpenFreeMap Light/Dark style on theme change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || activeStyleUrlRef.current === styleUrl) return;
    activeStyleUrlRef.current = styleUrl;
    styleLoadedRef.current = false;
    map.setStyle(styleUrl);
  }, [styleUrl]);

  // Sync GeoJSON overlays, markers, popups, and bounds when props or fitTrigger change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    syncOverlays(map, true);
  }, [syncOverlays, fitTrigger]);

  return (
    <div
      ref={mapContainerRef}
      data-testid="openfreemap-air-quality-map"
      aria-label={`Interactive OpenFreeMap vector air quality map for ${cityName}`}
      className="w-full h-[360px] sm:h-[420px] lg:h-[460px] rounded-2xl overflow-hidden border border-token shadow-lg bg-surface-secondary z-0"
    />
  );
};
