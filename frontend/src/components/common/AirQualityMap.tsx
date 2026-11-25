import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { MonitoringStation } from '../../types';

interface AirQualityMapProps {
  latitude: number;
  longitude: number;
  cityName: string;
  aqi: number | null;
  category: string;
  stations: MonitoringStation[];
}

function escapeHtml(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const AirQualityMap: React.FC<AirQualityMapProps> = ({
  latitude,
  longitude,
  cityName,
  aqi,
  category,
  stations,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Fix standard Leaflet default marker icon paths
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [latitude, longitude],
        zoom: 12,
        scrollWheelZoom: false,
      });

      // Dark matter tile layer for sleek modern environmental map
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([latitude, longitude], 12);
    }

    const map = mapInstanceRef.current;

    // Clear previous markers
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Circle) {
        map.removeLayer(layer);
      }
    });

    // City Center Marker with AQI pulse circle
    const cityCircle = L.circle([latitude, longitude], {
      color: aqi && aqi > 200 ? '#EF4444' : aqi && aqi > 100 ? '#F59E0B' : '#10B981',
      fillColor: aqi && aqi > 200 ? '#EF4444' : aqi && aqi > 100 ? '#F59E0B' : '#10B981',
      fillOpacity: 0.35,
      radius: 3500,
    }).addTo(map);

    cityCircle.bindPopup(`
      <div style="font-family: sans-serif; color: #0B132B; padding: 4px;">
        <h4 style="margin: 0; font-weight: bold; font-size: 14px;">${escapeHtml(cityName)} City Center</h4>
        <p style="margin: 4px 0 0; font-size: 12px;">Current CPCB AQI: <b>${escapeHtml(aqi ?? 'Unavailable')}</b> (${escapeHtml(category)})</p>
      </div>
    `);

    // Plot only stations with verified geographic coordinates
    stations.forEach((st) => {
      if (typeof st.latitude !== 'number' || typeof st.longitude !== 'number') {
        return;
      }
      const stMarker = L.marker([st.latitude, st.longitude]).addTo(map);
      stMarker.bindPopup(`
        <div style="font-family: sans-serif; color: #0B132B; padding: 4px;">
          <h4 style="margin: 0; font-weight: bold; font-size: 13px;">${escapeHtml(st.name)}</h4>
          <p style="margin: 2px 0 0; font-size: 11px; color: #4B5563;">${escapeHtml(st.source)} [${escapeHtml(st.provenance)}]</p>
          <p style="margin: 2px 0 0; font-size: 11px;">Distance: <b>${escapeHtml(st.distance_km)} km</b></p>
        </div>
      `);
    });

    return () => {
      // Clean up on unmount
    };
  }, [latitude, longitude, cityName, aqi, category, stations]);

  return (
    <div className="relative w-full h-80 rounded-2xl overflow-hidden border border-slate-700/80 shadow-inner z-0">
      <div ref={mapContainerRef} className="w-full h-full" />
      <div className="absolute bottom-2 left-2 z-[400] bg-[#0B132B]/90 border border-slate-700 px-3 py-1.5 rounded-lg text-[10px] text-slate-300 font-mono backdrop-blur-md flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
        <span>OpenStreetMap • CAAQMS Network Grid</span>
      </div>
    </div>
  );
};
