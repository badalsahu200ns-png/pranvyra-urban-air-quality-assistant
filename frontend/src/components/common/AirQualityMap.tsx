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
  heightClass?: string;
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

function getAqiHex(aqi: number | null): string {
  if (aqi === null) return '#64736F';
  if (aqi <= 50) return '#16A34A';
  if (aqi <= 100) return '#84CC16';
  if (aqi <= 200) return '#EAB308';
  if (aqi <= 300) return '#F97316';
  if (aqi <= 400) return '#DC2626';
  return '#7F1D1D';
}

export const AirQualityMap: React.FC<AirQualityMapProps> = ({
  latitude,
  longitude,
  cityName,
  aqi,
  category,
  stations,
  heightClass = 'h-80',
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const verifiedStations = stations.filter(
    (s) => typeof s.latitude === 'number' && typeof s.longitude === 'number'
  );

  useEffect(() => {
    if (!mapContainerRef.current) return;

    delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl;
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

      const isDark = document.documentElement.classList.contains('dark');
      const tileUrl = isDark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

      L.tileLayer(tileUrl, {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([latitude, longitude], 12);
    }

    const map = mapInstanceRef.current;

    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Circle) {
        map.removeLayer(layer);
      }
    });

    const hex = getAqiHex(aqi);
    const cityCircle = L.circle([latitude, longitude], {
      color: hex,
      fillColor: hex,
      fillOpacity: 0.22,
      weight: 2,
      radius: 3500,
    }).addTo(map);

    cityCircle.bindPopup(`
      <div style="font-family: Manrope, sans-serif; color: #172321; padding: 4px;">
        <h4 style="margin: 0; font-weight: 700; font-size: 13px;">${escapeHtml(cityName)}</h4>
        <p style="margin: 4px 0 0; font-size: 12px;">CPCB NAQI: <b>${escapeHtml(aqi ?? 'Unavailable')}</b> (${escapeHtml(category)})</p>
      </div>
    `);

    verifiedStations.forEach((st) => {
      const stMarker = L.marker([st.latitude as number, st.longitude as number]).addTo(map);
      stMarker.bindPopup(`
        <div style="font-family: Manrope, sans-serif; color: #172321; padding: 4px;">
          <h4 style="margin: 0; font-weight: 700; font-size: 13px;">${escapeHtml(st.name)}</h4>
          <p style="margin: 2px 0 0; font-size: 11px; color: #64736F;">${escapeHtml(st.source)} · ${escapeHtml(st.provenance)}</p>
          <p style="margin: 2px 0 0; font-size: 11px;">Distance: <b>${escapeHtml(st.distance_km)} km</b></p>
        </div>
      `);
    });
  }, [latitude, longitude, cityName, aqi, category, verifiedStations]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#E3EAE5] dark:border-[#25403B] z-0`}
    >
      <div ref={mapContainerRef} className="w-full h-full" />
      <div className="absolute bottom-2.5 left-2.5 z-[400] bg-white/95 dark:bg-[#132220]/95 border border-[#E3EAE5] dark:border-[#25403B] px-3 py-1.5 rounded-lg text-[11px] text-[#172321] dark:text-[#DCE8E4] shadow-sm font-medium">
        OpenStreetMap · {verifiedStations.length > 0 ? `${verifiedStations.length} verified station(s)` : 'City coordinate focus (no physical CAAQMS station coordinates returned)'}
      </div>
    </div>
  );
};

