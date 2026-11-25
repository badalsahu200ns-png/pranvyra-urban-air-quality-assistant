import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Clock,
  Info,
  KeyRound,
  MapPin,
  Radio,
  RefreshCw,
} from 'lucide-react';
import {
  AvatarPreference,
  Language,
  MapLayerMode,
  MapStationRecord,
  MonitoringStation,
  UserSelectedMapLocation,
} from '../../types';
import {
  GoogleMapProvider,
  useGoogleMaps,
  useOptionalGoogleMaps,
} from './GoogleMapProvider';
import { fetchMapStations } from '../../services/api';
import {
  StandingUserAvatarPin,
  UserLocationInfoCard,
} from './UserLocationAvatarMarker';

export interface GoogleAirQualityMapProps {
  currentCity?: string;
  latitude?: number;
  longitude?: number;
  cityName?: string;
  aqi?: number | null;
  category?: string;
  stations?: MapStationRecord[];
  legacyStations?: MonitoringStation[];
  language?: Language;
  heightClass?: string;
  activeLayer?: MapLayerMode;
  selectedStationId?: string | null;
  onSelectStation?: (station: MapStationRecord | null) => void;
  userSelectedLocation?: UserSelectedMapLocation | null;
  onUserLocationSelect?: (loc: UserSelectedMapLocation) => void;
  onUserLocationRemove?: () => void;
  avatarPreference?: AvatarPreference;
  userDisplayName?: string;
  enableUserPin?: boolean;
  isLoadingStations?: boolean;
  stationError?: string | null;
  onRetryStations?: () => void;
}

export function isValidCoord(lat: unknown, lng: unknown): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

export function getCpcbMarkerPalette(
  aqi: number | null,
  dataStatus: MapStationRecord['data_status']
): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  if (aqi === null || dataStatus === 'metadata_only' || dataStatus === 'unavailable') {
    return {
      bg: '#64736F',
      text: '#FFFFFF',
      border: '#FFFFFF',
      label: dataStatus === 'metadata_only' ? 'Ref' : 'N/A',
    };
  }
  if (aqi <= 50) return { bg: '#16A34A', text: '#FFFFFF', border: '#FFFFFF', label: 'Good' };
  if (aqi <= 100) return { bg: '#84CC16', text: '#172321', border: '#164E48', label: 'Satisfactory' };
  if (aqi <= 200) return { bg: '#EAB308', text: '#172321', border: '#164E48', label: 'Moderate' };
  if (aqi <= 300) return { bg: '#F97316', text: '#FFFFFF', border: '#FFFFFF', label: 'Poor' };
  if (aqi <= 400) return { bg: '#DC2626', text: '#FFFFFF', border: '#FFFFFF', label: 'Very Poor' };
  return { bg: '#7F1D1D', text: '#FFFFFF', border: '#FFFFFF', label: 'Severe' };
}

function getMarkerMetricLabel(
  station: MapStationRecord,
  activeLayer: MapLayerMode
): { primary: string; sub: string } {
  if (activeLayer === 'pm25') {
    const v = station.pollutants?.pm25;
    return {
      primary: v !== null && v !== undefined ? `${v}` : 'N/A',
      sub: 'PM2.5',
    };
  }
  if (activeLayer === 'pm10') {
    const v = station.pollutants?.pm10;
    return {
      primary: v !== null && v !== undefined ? `${v}` : 'N/A',
      sub: 'PM10',
    };
  }
  if (activeLayer === 'coverage') {
    if (station.data_classification === 'MEASURED') return { primary: 'LIVE', sub: 'CAAQMS' };
    if (station.data_classification === 'MODELLED') return { primary: 'GRID', sub: 'MODEL' };
    return { primary: 'REF', sub: 'DIR' };
  }
  if (station.aqi !== null) {
    return {
      primary: String(station.aqi),
      sub: station.is_regional_model ? 'GRID' : 'NAQI',
    };
  }
  return {
    primary: station.data_status === 'metadata_only' ? 'REF' : 'N/A',
    sub: 'STN',
  };
}

class MapErrorBoundary extends React.Component<
  { children: React.ReactNode; heightClass: string; language: Language },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode; heightClass: string; language: Language }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected map rendering error.' };
  }

  render() {
    if (this.state.hasError) {
      const isHi = this.props.language === 'hi';
      return (
        <div
          className={`${this.props.heightClass} w-full rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex flex-col items-center justify-center p-6 text-center space-y-2`}
          role="alert"
        >
          <AlertTriangle className="w-7 h-7 text-[#DC2626]" aria-hidden="true" />
          <p className="text-sm font-bold text-[#172321] dark:text-white">
            {isHi ? 'मानचित्र लोड करने में त्रुटि हुई' : 'Unable to Render Google Map'}
          </p>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] max-w-sm">
            {this.state.message}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface StationBadgeProps {
  station: MapStationRecord;
  activeLayer: MapLayerMode;
  isSelected: boolean;
  onSelect: () => void;
}

const StationBadgePin: React.FC<StationBadgeProps> = ({
  station,
  activeLayer,
  isSelected,
  onSelect,
}) => {
  const palette = getCpcbMarkerPalette(station.aqi, station.data_status);
  const metric = getMarkerMetricLabel(station, activeLayer);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      aria-label={`${station.station_name}, ${station.aqi !== null ? `AQI ${station.aqi}, ${station.aqi_category}` : 'live reading unavailable'}`}
      className={`flex flex-col items-center cursor-pointer transition-transform duration-150 focus:outline-none ${
        isSelected ? 'scale-110' : 'hover:scale-105'
      }`}
    >
      <div
        className={`px-2 py-1 rounded-xl shadow-md border-2 flex flex-col items-center leading-none min-w-[44px] ${
          station.is_regional_model ? 'ring-2 ring-[#164E48]/35' : ''
        }`}
        style={{
          backgroundColor: palette.bg,
          color: palette.text,
          borderColor: isSelected ? '#B8E36A' : palette.border,
        }}
      >
        <span className="text-[11px] font-extrabold font-mono tabular-nums">
          {metric.primary}
        </span>
        <span className="text-[8px] font-bold uppercase tracking-wider opacity-90 mt-0.5">
          {metric.sub}
        </span>
      </div>
      <span
        className="w-2.5 h-2.5 rotate-45 -mt-1.5 border-r-2 border-b-2"
        style={{
          backgroundColor: palette.bg,
          borderColor: isSelected ? '#B8E36A' : palette.border,
        }}
        aria-hidden="true"
      />
    </button>
  );
};

interface StationInfoCardProps {
  station: MapStationRecord;
  language: Language;
}

const StationInfoCard: React.FC<StationInfoCardProps> = ({ station, language }) => {
  const isHi = language === 'hi';
  const palette = getCpcbMarkerPalette(station.aqi, station.data_status);

  return (
    <div className="p-1.5 text-[#172321] space-y-2.5 font-sans max-w-[290px]">
      <div className="border-b border-[#E3EAE5] pb-2 space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xs font-extrabold text-[#172321] leading-snug">
            {station.station_name}
          </h3>
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0"
            style={{ backgroundColor: palette.bg, color: palette.text }}
          >
            {station.aqi !== null ? `AQI ${station.aqi}` : isHi ? 'अनुपलब्ध' : 'Unavailable'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-[#64736F]">
          <span className="font-mono font-semibold text-[#164E48]">
            {station.station_id}
          </span>
          <span>·</span>
          <span>
            {station.city}, {station.state}
          </span>
          {station.distance_km > 0 && (
            <>
              <span>·</span>
              <span className="font-mono tabular-nums">{station.distance_km} km</span>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
        <div className="bg-[#F7F9F6] border border-[#E3EAE5] rounded-lg px-2 py-1.5">
          <span className="text-[#64736F] block">
            {isHi ? 'CPCB श्रेणी' : 'CPCB Category'}
          </span>
          <span className="font-bold text-[#172321]">
            {station.aqi !== null
              ? isHi
                ? station.aqi_category_hi || station.aqi_category
                : station.aqi_category
              : isHi
              ? 'डेटा अनुपलब्ध'
              : 'Reading Unavailable'}
          </span>
        </div>
        <div className="bg-[#F7F9F6] border border-[#E3EAE5] rounded-lg px-2 py-1.5">
          <span className="text-[#64736F] block">
            {isHi ? 'वर्गीकरण' : 'Classification'}
          </span>
          <span className="font-bold text-[#164E48] uppercase">
            {station.data_classification.replace('_', ' ')}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
        {[
          { k: 'PM2.5', v: station.pollutants?.pm25 },
          { k: 'PM10', v: station.pollutants?.pm10 },
          { k: 'NO₂', v: station.pollutants?.no2 },
          { k: 'SO₂', v: station.pollutants?.so2 },
          { k: 'CO', v: station.pollutants?.co },
          { k: 'O₃', v: station.pollutants?.o3 },
        ].map((pol) => (
          <div
            key={pol.k}
            className="bg-[#F7F9F6] border border-[#E3EAE5] rounded-md px-1.5 py-1 text-center"
          >
            <span className="text-[9px] font-semibold text-[#64736F] block">
              {pol.k}
            </span>
            <span className="font-mono font-bold text-[#172321] tabular-nums">
              {pol.v !== null && pol.v !== undefined ? pol.v : '--'}
            </span>
          </div>
        ))}
      </div>

      <div className="space-y-1 text-[10px] text-[#64736F] pt-1 border-t border-[#E3EAE5]">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[#172321] truncate">{station.source}</span>
          <span className="uppercase font-mono text-[9px] px-1.5 py-0.5 rounded bg-[#EAF0EC] text-[#164E48] shrink-0">
            {station.data_status.replace('_', ' ')}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1">
            <Clock className="w-2.5 h-2.5 text-[#247C70]" aria-hidden="true" />
            {station.measured_at
              ? new Date(station.measured_at).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })
              : isHi
              ? 'लाइव रीडिंग कनेक्ट नहीं'
              : 'No live station timestamp'}
          </span>
          <span className="font-mono tabular-nums">
            {station.latitude.toFixed(3)}, {station.longitude.toFixed(3)}
          </span>
        </div>
      </div>
    </div>
  );
};

interface StationPortalEntry {
  station: MapStationRecord;
  container: HTMLDivElement;
  marker: google.maps.marker.AdvancedMarkerElement;
}

const GoogleAirQualityMapInner: React.FC<GoogleAirQualityMapProps> = ({
  currentCity,
  latitude,
  longitude,
  cityName,
  aqi = null,
  category = 'Unavailable',
  stations,
  legacyStations = [],
  language = 'en',
  heightClass = 'h-[440px]',
  activeLayer = 'all',
  selectedStationId = null,
  onSelectStation,
  userSelectedLocation = null,
  onUserLocationSelect,
  onUserLocationRemove,
  avatarPreference = 'neutral',
  userDisplayName = '',
  enableUserPin = true,
  isLoadingStations = false,
  stationError = null,
  onRetryStations,
}) => {
  const isHi = language === 'hi';
  const resolvedCityLabel = (currentCity || cityName || '').trim() || 'India';
  const {
    status,
    isLoaded,
    isLoading,
    error: mapsError,
    mapId,
    mapsLibrary,
    markerLibrary,
    retry,
  } = useGoogleMaps();

  // Dynamic coordinate lookup when caller supplies `currentCity` without explicit coordinates
  const [resolvedCityCoords, setResolvedCityCoords] = useState<{
    lat: number;
    lng: number;
    city: string;
  } | null>(null);
  const [isResolvingCityCoords, setIsResolvingCityCoords] = useState<boolean>(false);

  const hasExplicitCoords = isValidCoord(latitude, longitude);

  useEffect(() => {
    if (hasExplicitCoords || !currentCity?.trim()) {
      setResolvedCityCoords(null);
      setIsResolvingCityCoords(false);
      return;
    }
    const controller = new AbortController();
    setIsResolvingCityCoords(true);
    fetchMapStations(currentCity.trim(), undefined, undefined, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        if (res.location && isValidCoord(res.location.latitude, res.location.longitude)) {
          setResolvedCityCoords({
            lat: res.location.latitude,
            lng: res.location.longitude,
            city: res.location.name || currentCity.trim(),
          });
        } else {
          setResolvedCityCoords(null);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResolvedCityCoords(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsResolvingCityCoords(false);
        }
      });
    return () => controller.abort();
  }, [currentCity, hasExplicitCoords]);

  const effectiveLat = hasExplicitCoords ? (latitude as number) : (resolvedCityCoords?.lat ?? NaN);
  const effectiveLng = hasExplicitCoords ? (longitude as number) : (resolvedCityCoords?.lng ?? NaN);
  const effectiveCityName = resolvedCityCoords?.city || resolvedCityLabel;

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null);
  const infoWindowContentRef = useRef<HTMLDivElement | null>(null);

  const [mapReadyTick, setMapReadyTick] = useState(0);
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const [userPinInfoOpen, setUserPinInfoOpen] = useState(false);

  const [stationPortals, setStationPortals] = useState<StationPortalEntry[]>([]);
  const [userMarkerPortal, setUserMarkerPortal] = useState<{
    container: HTMLDivElement;
    marker: google.maps.marker.AdvancedMarkerElement;
  } | null>(null);

  // Refs for latest callback/city access inside map event listeners
  const enableUserPinRef = useRef(enableUserPin);
  enableUserPinRef.current = enableUserPin;
  const cityNameRef = useRef(effectiveCityName);
  cityNameRef.current = effectiveCityName;
  const onUserLocationSelectRef = useRef(onUserLocationSelect);
  onUserLocationSelectRef.current = onUserLocationSelect;
  const onSelectStationRef = useRef(onSelectStation);
  onSelectStationRef.current = onSelectStation;

  const effectiveSelectedId =
    selectedStationId !== undefined && onSelectStation ? selectedStationId : internalSelectedId;

  const handleSelectStation = (st: MapStationRecord | null) => {
    setInternalSelectedId(st ? st.station_id : null);
    onSelectStation?.(st);
  };

  // Normalize stations & strictly reject invalid coordinates
  const validatedStations = useMemo<MapStationRecord[]>(() => {
    if (Array.isArray(stations)) {
      return stations.filter((s) => isValidCoord(s.latitude, s.longitude));
    }

    const mapped: MapStationRecord[] = [];
    if (isValidCoord(effectiveLat, effectiveLng)) {
      mapped.push({
        station_id: `MODEL_GRID_${effectiveCityName.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        station_name: `${effectiveCityName} Regional Atmospheric Grid`,
        city: effectiveCityName,
        state: 'India',
        latitude: effectiveLat,
        longitude: effectiveLng,
        distance_km: 0,
        aqi: typeof aqi === 'number' && Number.isFinite(aqi) ? aqi : null,
        aqi_category: aqi !== null ? category : 'Data Unavailable',
        pollutants: { pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null },
        source: 'Open-Meteo Atmospheric Chemistry (Modelled)',
        measured_at: null,
        data_classification: aqi !== null ? 'MODELLED' : 'UNAVAILABLE',
        data_status: aqi !== null ? 'available' : 'unavailable',
        is_regional_model: true,
      });
    }

    for (const st of legacyStations) {
      if (!isValidCoord(st.latitude, st.longitude)) continue;
      mapped.push({
        station_id: st.id,
        station_name: st.name,
        city: st.city,
        state: st.state,
        latitude: st.latitude as number,
        longitude: st.longitude as number,
        distance_km: st.distance_km,
        aqi: null,
        aqi_category: 'Unavailable',
        pollutants: { pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null },
        source: st.source || 'CPCB / SPCB Station Reference Directory',
        measured_at: null,
        data_classification: 'REFERENCE_REGISTRY',
        data_status: 'metadata_only',
        is_regional_model: false,
      });
    }
    return mapped;
  }, [stations, legacyStations, effectiveLat, effectiveLng, effectiveCityName, aqi, category]);

  const coordsValid = isValidCoord(effectiveLat, effectiveLng);
  const hasStaleReading = useMemo(
    () => validatedStations.some((s) => s.data_status === 'stale'),
    [validatedStations]
  );

  // 1. Initialize Google Map instance once when GoogleMapProvider is ready
  useEffect(() => {
    if (!isLoaded || !mapsLibrary || !mapContainerRef.current || !coordsValid) return;
    if (mapInstanceRef.current) return;

    const mapOptions: google.maps.MapOptions & {
      internalUsageAttributionIds?: string[];
    } = {
      center: { lat: effectiveLat, lng: effectiveLng },
      zoom: 11,
      mapId: mapId || 'DEMO_MAP_ID',
      internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio'],
      gestureHandling: 'cooperative',
      zoomControl: true,
      fullscreenControl: true,
      mapTypeControl: true,
      streetViewControl: false,
    };

    const map = new mapsLibrary.Map(mapContainerRef.current, mapOptions);
    mapInstanceRef.current = map;

    const infoDiv = document.createElement('div');
    infoWindowContentRef.current = infoDiv;

    const iw = new mapsLibrary.InfoWindow({
      content: infoDiv,
      maxWidth: 310,
    });
    iw.addListener('closeclick', () => {
      setInternalSelectedId(null);
      setUserPinInfoOpen(false);
      onSelectStationRef.current?.(null);
    });
    infoWindowRef.current = iw;

    const clickListener = map.addListener('click', (ev: google.maps.MapMouseEvent) => {
      setInternalSelectedId(null);
      onSelectStationRef.current?.(null);
      if (!enableUserPinRef.current || !onUserLocationSelectRef.current) {
        iw.close();
        return;
      }
      const latLng = ev.latLng;
      if (!latLng) return;
      const lat = latLng.lat();
      const lng = latLng.lng();
      if (!isValidCoord(lat, lng)) return;

      onUserLocationSelectRef.current({
        latitude: Math.round(lat * 100000) / 100000,
        longitude: Math.round(lng * 100000) / 100000,
        selectedAt: new Date().toISOString(),
        label: `${cityNameRef.current} (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        isVerifiedAddress: false,
      });
      setUserPinInfoOpen(true);
    });

    setMapReadyTick((t) => t + 1);

    return () => {
      clickListener.remove();
      iw.close();
      infoWindowRef.current = null;
      infoWindowContentRef.current = null;
      mapInstanceRef.current = null;
    };
    // Intentionally initialize once per valid loaded container; camera updates handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, mapsLibrary, mapId, coordsValid]);

  // 2. Smoothly re-center map dynamically when currentCity or city coordinates change
  useEffect(() => {
    setInternalSelectedId(null);
    const map = mapInstanceRef.current;
    if (!map || !coordsValid) return;
    map.panTo({ lat: effectiveLat, lng: effectiveLng });
    map.setZoom(11);
  }, [effectiveLat, effectiveLng, effectiveCityName, coordsValid]);

  // 3. Synchronize validated station AdvancedMarkerElements
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !markerLibrary) {
      setStationPortals([]);
      return;
    }

    const entries: StationPortalEntry[] = validatedStations.map((station) => {
      const container = document.createElement('div');
      const marker = new markerLibrary.AdvancedMarkerElement({
        map,
        position: { lat: station.latitude, lng: station.longitude },
        content: container,
        title: `${station.station_name} — ${
          station.aqi !== null ? `AQI ${station.aqi} (${station.aqi_category})` : 'Reading Unavailable'
        }`,
        zIndex: station.is_regional_model ? 600 : 400,
        gmpClickable: true,
      });
      return { station, container, marker };
    });

    setStationPortals(entries);

    return () => {
      for (const entry of entries) {
        entry.marker.map = null;
      }
    };
  }, [validatedStations, markerLibrary, mapReadyTick]);

  // 4. Synchronize User Standing Avatar AdvancedMarkerElement
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (
      !map ||
      !markerLibrary ||
      !userSelectedLocation ||
      !isValidCoord(userSelectedLocation.latitude, userSelectedLocation.longitude)
    ) {
      setUserMarkerPortal(null);
      if (!userSelectedLocation) {
        setUserPinInfoOpen(false);
      }
      return;
    }

    const container = document.createElement('div');
    const marker = new markerLibrary.AdvancedMarkerElement({
      map,
      position: {
        lat: userSelectedLocation.latitude,
        lng: userSelectedLocation.longitude,
      },
      content: container,
      title: `${userDisplayName.trim() || 'Guest User'} — User-Selected Location`,
      zIndex: 1000,
      gmpClickable: true,
    });

    setUserMarkerPortal({ container, marker });

    return () => {
      marker.map = null;
    };
  }, [
    userSelectedLocation?.latitude,
    userSelectedLocation?.longitude,
    userDisplayName,
    markerLibrary,
    mapReadyTick,
  ]);

  // 5. Anchor and open InfoWindow for either selected station or user standing avatar
  const activeStationEntry = useMemo(
    () => stationPortals.find((e) => e.station.station_id === effectiveSelectedId) || null,
    [stationPortals, effectiveSelectedId]
  );

  useEffect(() => {
    const map = mapInstanceRef.current;
    const iw = infoWindowRef.current;
    if (!map || !iw) return;

    if (activeStationEntry) {
      map.panTo({
        lat: activeStationEntry.station.latitude,
        lng: activeStationEntry.station.longitude,
      });
      const currentZoom = map.getZoom() ?? 11;
      if (currentZoom < 12) map.setZoom(12);
      iw.open({ map, anchor: activeStationEntry.marker });
      return;
    }

    if (userPinInfoOpen && userMarkerPortal && userSelectedLocation) {
      iw.open({ map, anchor: userMarkerPortal.marker });
      return;
    }

    iw.close();
  }, [activeStationEntry, userPinInfoOpen, userMarkerPortal, userSelectedLocation]);

  // Graceful state 1: Resolving city coordinates or invalid geographic coordinates
  if (!coordsValid) {
    if (isResolvingCityCoords) {
      return (
        <div
          className={`${heightClass} w-full rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex flex-col items-center justify-center p-6 text-center space-y-2`}
          role="status"
        >
          <Radio className="w-6 h-6 text-[#164E48] dark:text-[#B8E36A] animate-pulse" aria-hidden="true" />
          <p className="text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
            {isHi ? 'शहर के सत्यापित निर्देशांक प्राप्त हो रहे हैं...' : `Resolving verified coordinates for ${resolvedCityLabel}...`}
          </p>
        </div>
      );
    }

    return (
      <div
        className={`${heightClass} w-full rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex flex-col items-center justify-center p-6 text-center space-y-2`}
        role="status"
      >
        <MapPin className="w-7 h-7 text-[#64736F]" aria-hidden="true" />
        <p className="text-sm font-bold text-[#172321] dark:text-white">
          {isHi ? 'मान्य भौगोलिक निर्देशांक अनुपलब्ध' : 'Valid Geographic Coordinates Unavailable'}
        </p>
        <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] max-w-sm">
          {isHi
            ? 'कृपया मानचित्र केंद्रित करने के लिए एक मान्य भारतीय शहर चुनें।'
            : 'Select a valid Indian city to center the air-quality map. PRANVYRA never plots unverified coordinates.'}
        </p>
      </div>
    );
  }

  // Graceful state 2: Missing or Invalid VITE_GOOGLE_MAPS_API_KEY
  if (status === 'missing_key' || status === 'invalid_key') {
    const isInvalid = status === 'invalid_key';
    return (
      <div
        className={`${heightClass} w-full rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex flex-col items-center justify-center p-6 text-center space-y-3`}
        role="alert"
      >
        <div
          className={`p-2.5 rounded-xl ${
            isInvalid ? 'bg-[#FEE2E2] text-[#DC2626]' : 'bg-[#FEF3C7] text-[#B45309]'
          }`}
        >
          <KeyRound className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-sm font-bold text-[#172321] dark:text-white">
            {isInvalid
              ? isHi
                ? 'अमान्य Google Maps API कुंजी'
                : 'Invalid Google Maps API Key'
              : isHi
              ? 'Google Maps API कुंजी कॉन्फ़िगर नहीं है'
              : 'Google Maps API Key Not Configured'}
          </h3>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
            {isInvalid
              ? mapsError ||
                (isHi
                  ? 'कॉन्फ़िगर की गई VITE_GOOGLE_MAPS_API_KEY अमान्य है या Maps JavaScript API के लिए अधिकृत नहीं है। कृपया कुंजी और प्रतिबंध जांचें।'
                  : 'The configured VITE_GOOGLE_MAPS_API_KEY is invalid or unauthorized for the Maps JavaScript API. Verify the key value, enabled APIs, and referrer restrictions.')
              : isHi
              ? 'लाइव Google Maps देखने के लिए पर्यावरण में VITE_GOOGLE_MAPS_API_KEY सेट करें और Maps JavaScript API सक्षम करें।'
              : 'Set VITE_GOOGLE_MAPS_API_KEY (with Maps JavaScript API enabled) to display interactive Google Maps. No placeholder map is substituted.'}
          </p>
        </div>
        <button
          type="button"
          onClick={retry}
          className="px-3.5 py-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isHi ? 'पुनः जांचें' : 'Retry Configuration Check'}</span>
        </button>
      </div>
    );
  }

  // Graceful state 3: Auth, quota, or network load error
  if (status === 'auth_error' || status === 'error') {
    return (
      <div
        className={`${heightClass} w-full rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex flex-col items-center justify-center p-6 text-center space-y-3`}
        role="alert"
      >
        <div className="p-2.5 rounded-xl bg-[#FEE2E2] text-[#DC2626]">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-md">
          <h3 className="text-sm font-bold text-[#172321] dark:text-white">
            {status === 'auth_error'
              ? isHi
                ? 'Google Maps प्रमाणीकरण या कोटा त्रुटि'
                : 'Google Maps Authentication or Quota Error'
              : isHi
              ? 'Google Maps लोड करने में विफल'
              : 'Unable to Load Google Maps'}
          </h3>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
            {mapsError ||
              (isHi
                ? 'कृपया नेटवर्क कनेक्शन और Maps JavaScript API कुंजी प्रतिबंध जांचें।'
                : 'Verify your network connection and that the Maps JavaScript API is enabled for VITE_GOOGLE_MAPS_API_KEY.')}
          </p>
        </div>
        <button
          type="button"
          onClick={retry}
          className="px-3.5 py-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isHi ? 'पुनः प्रयास करें' : 'Retry Map Load'}</span>
        </button>
      </div>
    );
  }

  return (
    <MapErrorBoundary heightClass={heightClass} language={language}>
      <div
        className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#E3EAE5] dark:border-[#25403B] bg-[#F0F4F0] dark:bg-[#132220]`}
      >
        {/* Google Maps Canvas Container */}
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Loading Overlay while GoogleMapProvider finishes initial async load */}
        {isLoading && (
          <div className="absolute inset-0 bg-[#F7F9F6]/80 dark:bg-[#132220]/80 backdrop-blur-[1px] flex items-center justify-center z-20">
            <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] shadow-md flex items-center gap-2 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
              <Radio className="w-4 h-4 animate-pulse" aria-hidden="true" />
              <span>{isHi ? 'Google Maps लोड हो रहा है...' : 'Loading Google Maps...'}</span>
            </div>
          </div>
        )}

        {/* Station Refresh Indicator */}
        {isLoadingStations && isLoaded && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-white/95 dark:bg-[#132220]/95 border border-[#E3EAE5] dark:border-[#25403B] shadow-sm text-[11px] font-semibold text-[#164E48] dark:text-[#B8E36A] flex items-center gap-1.5">
            <Radio className="w-3 h-3 animate-pulse" aria-hidden="true" />
            <span>{isHi ? 'स्टेशन अपडेट हो रहे हैं...' : 'Refreshing stations...'}</span>
          </div>
        )}

        {/* Station Fetch Error Banner */}
        {stationError && (
          <div className="absolute top-3 left-3 right-3 z-20 px-3 py-2 rounded-xl bg-[#FEF2F2]/95 border border-[#FCA5A5] text-[#991B1B] text-xs flex items-center justify-between gap-2 shadow-sm">
            <span className="truncate">{stationError}</span>
            {onRetryStations && (
              <button
                type="button"
                onClick={onRetryStations}
                className="px-2.5 py-1 rounded-lg bg-[#DC2626] text-white text-[11px] font-semibold shrink-0 hover:bg-[#B91C1C] transition"
              >
                {isHi ? 'पुनः प्रयास' : 'Retry'}
              </button>
            )}
          </div>
        )}

        {/* Bottom Interaction & Status Badges */}
        {isLoaded && (
          <div className="pointer-events-none absolute left-3 bottom-3 z-10 flex flex-wrap items-center gap-1.5 max-w-[82%]">
            {enableUserPin && (
              <span className="px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#132220]/95 border border-[#E3EAE5] dark:border-[#25403B] text-[10px] font-semibold text-[#172321] dark:text-[#DCE8E4] shadow-sm inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
                {isHi
                  ? 'अपना अवतार रखने के लिए मानचित्र पर क्लिक करें'
                  : 'Click map to place/move your avatar'}
              </span>
            )}
            {hasStaleReading && (
              <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7]/95 border border-[#F59E0B]/40 text-[10px] font-semibold text-[#92400E] shadow-sm inline-flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                {isHi ? 'कुछ रीडिंग पुरानी हैं' : 'Contains stale readings'}
              </span>
            )}
            {validatedStations.length === 0 && (
              <span className="px-2.5 py-1 rounded-lg bg-white/95 dark:bg-[#132220]/95 border border-[#E3EAE5] dark:border-[#25403B] text-[10px] font-semibold text-[#64736F] dark:text-[#A9BCB7] shadow-sm inline-flex items-center gap-1">
                <Info className="w-3 h-3 text-[#247C70]" aria-hidden="true" />
                {isHi ? 'कोई मिलान स्टेशन नहीं' : 'No matching stations in current view'}
              </span>
            )}
          </div>
        )}

        {/* React Portals for Verified Station AdvancedMarkers */}
        {stationPortals.map((entry) =>
          createPortal(
            <StationBadgePin
              station={entry.station}
              activeLayer={activeLayer}
              isSelected={effectiveSelectedId === entry.station.station_id}
              onSelect={() => {
                setUserPinInfoOpen(false);
                handleSelectStation(entry.station);
              }}
            />,
            entry.container,
            entry.station.station_id
          )
        )}

        {/* React Portal for Standing User Avatar AdvancedMarker */}
        {userMarkerPortal &&
          userSelectedLocation &&
          createPortal(
            <StandingUserAvatarPin
              avatarPreference={avatarPreference}
              displayName={userDisplayName}
              language={language}
              onClick={() => {
                handleSelectStation(null);
                setUserPinInfoOpen((prev) => !prev);
              }}
            />,
            userMarkerPortal.container,
            'user-avatar-marker'
          )}

        {/* React Portal for Active InfoWindow Content */}
        {infoWindowContentRef.current &&
          (activeStationEntry
            ? createPortal(
                <StationInfoCard station={activeStationEntry.station} language={language} />,
                infoWindowContentRef.current,
                `iw-${activeStationEntry.station.station_id}`
              )
            : userPinInfoOpen && userSelectedLocation
            ? createPortal(
                <UserLocationInfoCard
                  location={userSelectedLocation}
                  avatarPreference={avatarPreference}
                  displayName={userDisplayName}
                  language={language}
                  onRemove={() => {
                    setUserPinInfoOpen(false);
                    onUserLocationRemove?.();
                  }}
                />,
                infoWindowContentRef.current,
                'iw-user-pin'
              )
            : null)}
      </div>
    </MapErrorBoundary>
  );
};

/**
 * Reusable GoogleAirQualityMap component backed by GoogleMapProvider.
 * Automatically reuses an ancestor <GoogleMapProvider> if present, or mounts one safely.
 */
export const GoogleAirQualityMap: React.FC<GoogleAirQualityMapProps> = (props) => {
  const existingProvider = useOptionalGoogleMaps();
  if (existingProvider) {
    return <GoogleAirQualityMapInner {...props} />;
  }
  return (
    <GoogleMapProvider language={props.language}>
      <GoogleAirQualityMapInner {...props} />
    </GoogleMapProvider>
  );
};
