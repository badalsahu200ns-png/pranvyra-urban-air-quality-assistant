import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Map as MapIcon,
  MapPin,
  Radio,
  Info,
  FileCheck2,
  Bot,
  Clock,
  Navigation,
  Search,
  Filter,
  RotateCcw,
  Trash2,
  User,
  Layers,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { GoogleAirQualityMap, getCpcbMarkerPalette } from '../maps/GoogleAirQualityMap';
import { StandingUserAvatar } from '../maps/AvatarIllustrations';
import { AqiBadge } from '../common/AqiBadge';
import {
  AirQualityCurrentResponse,
  AvatarPreference,
  EvidenceRecord,
  Language,
  MapAvailabilityFilter,
  MapLayerMode,
  MapStationRecord,
  MapStationsResponse,
  UserSelectedMapLocation,
} from '../../types';
import { fetchMapStations } from '../../services/api';

interface LiveMapViewProps {
  currentData: AirQualityCurrentResponse | null;
  currentCity: string;
  language: Language;
  onCityChange: (city: string) => void;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
  onAskCopilot?: (prompt: string) => void;
  avatarPreference: AvatarPreference;
  onAvatarPreferenceChange: (pref: AvatarPreference) => void;
  userDisplayName: string;
  userSelectedLocation: UserSelectedMapLocation | null;
  onUserLocationSelect: (loc: UserSelectedMapLocation) => void;
  onUserLocationRemove: () => void;
  mapLocationConsent: boolean;
  onMapLocationConsentChange: (consented: boolean) => void;
}

const INDIA_QUICK_CITIES = [
  'Bhubaneswar',
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Lucknow',
  'Patna',
];

const LAYER_MODES: Array<{
  key: MapLayerMode;
  labelEn: string;
  labelHi: string;
  descEn: string;
}> = [
  { key: 'all', labelEn: 'All Stations', labelHi: 'सभी स्टेशन', descEn: 'All verified stations & city atmospheric grid' },
  { key: 'aqi', labelEn: 'AQI Category', labelHi: 'AQI श्रेणी', descEn: 'CPCB NAQI category classification' },
  { key: 'pm25', labelEn: 'PM2.5 Layer', labelHi: 'PM2.5 परत', descEn: 'Stations reporting PM2.5 (µg/m³)' },
  { key: 'pm10', labelEn: 'PM10 Layer', labelHi: 'PM10 परत', descEn: 'Stations reporting PM10 (µg/m³)' },
  { key: 'coverage', labelEn: 'Data Coverage', labelHi: 'डेटा कवरेज', descEn: 'Measured vs. Modelled vs. Reference Directory' },
];

const AQI_CATEGORY_OPTIONS = [
  'All',
  'Good',
  'Satisfactory',
  'Moderate',
  'Poor',
  'Very Poor',
  'Severe',
  'Unavailable',
] as const;

const AVATAR_OPTIONS: Array<{
  value: AvatarPreference;
  labelEn: string;
  labelHi: string;
}> = [
  { value: 'neutral', labelEn: 'Neutral', labelHi: 'तटस्थ' },
  { value: 'male', labelEn: 'Male', labelHi: 'पुरुष' },
  { value: 'female', labelEn: 'Female', labelHi: 'महिला' },
];

export const LiveMapView: React.FC<LiveMapViewProps> = ({
  currentData,
  currentCity,
  language,
  onCityChange,
  onInspectEvidence,
  onAskCopilot,
  avatarPreference,
  onAvatarPreferenceChange,
  userDisplayName,
  userSelectedLocation,
  onUserLocationSelect,
  onUserLocationRemove,
  mapLocationConsent,
  onMapLocationConsentChange,
}) => {
  const isHi = language === 'hi';

  // Station API state
  const [stationPayload, setStationPayload] = useState<MapStationsResponse | null>(null);
  const [isLoadingStations, setIsLoadingStations] = useState<boolean>(false);
  const [stationError, setStationError] = useState<string | null>(null);
  const [selectedStation, setSelectedStation] = useState<MapStationRecord | null>(null);

  // Debounced city search state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isSearchingCity, setIsSearchingCity] = useState<boolean>(false);
  const debounceTimerRef = useRef<number | null>(null);

  // Functional Map Filters & Layer state
  const [activeLayer, setActiveLayer] = useState<MapLayerMode>('all');
  const [aqiCategoryFilter, setAqiCategoryFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<MapAvailabilityFilter>('all');

  const loadStationsForCity = useCallback(
    async (city: string, lat?: number, lon?: number, signal?: AbortSignal) => {
      setIsLoadingStations(true);
      setStationError(null);
      try {
        const res = await fetchMapStations(city, lat, lon, signal);
        if (signal?.aborted) return;
        if (res.status === 'not_found' || res.status === 'error') {
          setStationError(res.error_detail || 'Unable to load monitoring stations.');
          setStationPayload(res);
        } else {
          setStationPayload(res);
          setSelectedStation((prev) =>
            prev && res.stations.some((s) => s.station_id === prev.station_id) ? prev : null
          );
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!signal?.aborted) {
          setStationError('Network error while fetching monitoring stations.');
        }
      } finally {
        if (!signal?.aborted) {
          setIsLoadingStations(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    const dataMatchesCity =
      Boolean(currentData?.location?.name) &&
      currentData!.location.name.trim().toLowerCase() === currentCity.trim().toLowerCase();
    const lat = dataMatchesCity ? currentData?.location?.latitude : undefined;
    const lon = dataMatchesCity ? currentData?.location?.longitude : undefined;
    const hasCoords =
      typeof lat === 'number' &&
      typeof lon === 'number' &&
      Number.isFinite(lat) &&
      Number.isFinite(lon) &&
      !(lat === 0 && lon === 0);

    loadStationsForCity(
      currentCity,
      hasCoords ? lat : undefined,
      hasCoords ? lon : undefined,
      controller.signal
    );

    return () => controller.abort();
  }, [
    currentCity,
    currentData?.location?.name,
    currentData?.location?.latitude,
    currentData?.location?.longitude,
    loadStationsForCity,
  ]);

  const executeCitySearch = useCallback(
    async (rawQuery: string) => {
      const cleaned = rawQuery.trim();
      if (!cleaned) {
        setSearchError(null);
        return;
      }
      setIsSearchingCity(true);
      setSearchError(null);
      try {
        const res = await fetchMapStations(cleaned);
        if (res.status === 'not_found' || !res.location) {
          // NEVER silently fall back to Bhubaneswar
          setSearchError(
            isHi
              ? `"${cleaned}" भारत में नहीं मिला। कृपया मान्य भारतीय शहर का नाम दर्ज करें।`
              : `City "${cleaned}" could not be resolved in India. Please try a valid Indian city name.`
          );
          return;
        }
        setStationPayload(res);
        setSelectedStation(null);
        onCityChange(res.location.name || cleaned);
      } catch {
        setSearchError(
          isHi
            ? 'शहर खोज सेवा तक पहुंचने में त्रुटि हुई।'
            : 'Unable to reach city search service. Please retry.'
        );
      } finally {
        setIsSearchingCity(false);
      }
    },
    [isHi, onCityChange]
  );

  const handleSearchInputChange = (value: string) => {
    setSearchQuery(value);
    setSearchError(null);
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    const trimmed = value.trim();
    if (trimmed.length >= 3) {
      const exactQuick = INDIA_QUICK_CITIES.find(
        (c) => c.toLowerCase() === trimmed.toLowerCase()
      );
      if (exactQuick) {
        debounceTimerRef.current = window.setTimeout(() => {
          executeCitySearch(exactQuick);
        }, 350);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    executeCitySearch(searchQuery);
  };

  const allStations = useMemo(() => stationPayload?.stations || [], [stationPayload]);

  const availableSources = useMemo(() => {
    const set = new Set<string>();
    for (const s of allStations) {
      if (s.source) set.add(s.source);
    }
    return ['All', ...Array.from(set)];
  }, [allStations]);

  // Apply real functional filtering across layer, AQI category, source, and data availability
  const filteredStations = useMemo(() => {
    return allStations.filter((st) => {
      if (activeLayer === 'pm25' && (st.pollutants?.pm25 === null || st.pollutants?.pm25 === undefined)) {
        return false;
      }
      if (activeLayer === 'pm10' && (st.pollutants?.pm10 === null || st.pollutants?.pm10 === undefined)) {
        return false;
      }
      if (activeLayer === 'aqi' && st.aqi === null) {
        return false;
      }

      if (aqiCategoryFilter !== 'All') {
        if (aqiCategoryFilter === 'Unavailable') {
          if (st.aqi !== null) return false;
        } else if (st.aqi === null || st.aqi_category.toLowerCase() !== aqiCategoryFilter.toLowerCase()) {
          return false;
        }
      }

      if (sourceFilter !== 'All' && st.source !== sourceFilter) {
        return false;
      }

      if (availabilityFilter === 'with_readings') {
        if (st.data_status !== 'available' && st.data_status !== 'stale') return false;
      } else if (availabilityFilter === 'metadata_only') {
        if (st.data_status !== 'metadata_only' && st.data_status !== 'unavailable') return false;
      }

      return true;
    });
  }, [allStations, activeLayer, aqiCategoryFilter, sourceFilter, availabilityFilter]);

  const hasActiveFilters =
    activeLayer !== 'all' ||
    aqiCategoryFilter !== 'All' ||
    sourceFilter !== 'All' ||
    availabilityFilter !== 'all';

  const resetAllFilters = () => {
    setActiveLayer('all');
    setAqiCategoryFilter('All');
    setSourceFilter('All');
    setAvailabilityFilter('all');
  };

  const currentDataMatchesCity =
    Boolean(currentData?.location?.name) &&
    currentData!.location.name.trim().toLowerCase() === currentCity.trim().toLowerCase();
  const mapLat =
    stationPayload?.location?.latitude ??
    (currentDataMatchesCity ? currentData?.location?.latitude : null) ??
    null;
  const mapLng =
    stationPayload?.location?.longitude ??
    (currentDataMatchesCity ? currentData?.location?.longitude : null) ??
    null;
  const resolvedCityName =
    stationPayload?.location?.name ||
    (currentDataMatchesCity ? currentData?.location?.name : null) ||
    currentCity;
  const resolvedStateName =
    stationPayload?.location?.state ||
    (currentDataMatchesCity ? currentData?.location?.state : null) ||
    'India';
  const obsTimestamp =
    currentData?.observation_timestamp ||
    stationPayload?.retrieved_at ||
    currentData?.timestamp ||
    null;

  const activeLayerSpec = LAYER_MODES.find((l) => l.key === activeLayer) || LAYER_MODES[0];

  const handleInspectMapEvidence = () => {
    if (!onInspectEvidence || !currentData) return;
    const obsType = (currentData.observation_type || 'unavailable').toLowerCase();
    onInspectEvidence(
      {
        rule_id: 'SPATIAL_COVERAGE_GOOGLE_MAPS',
        data_source: stationPayload?.source_summary || currentData.source || 'Unavailable',
        observation_timestamp: obsTimestamp,
        evaluated_at: new Date().toISOString(),
        relevant_pollutant: activeLayer === 'pm25' ? 'PM2.5' : activeLayer === 'pm10' ? 'PM10' : 'CPCB NAQI',
        pollutant_value:
          activeLayer === 'pm25'
            ? currentData.pollutants?.pm25 ?? null
            : activeLayer === 'pm10'
            ? currentData.pollutants?.pm10 ?? null
            : currentData.aqi ?? null,
        pollutant_unit: activeLayer === 'pm25' || activeLayer === 'pm10' ? 'µg/m³' : 'CPCB NAQI',
        data_classification:
          obsType === 'measured'
            ? 'MEASURED'
            : obsType === 'modelled'
            ? 'MODELLED'
            : obsType === 'forecast'
            ? 'FORECAST'
            : 'UNAVAILABLE',
        calculation_assumptions:
          'Google Maps renders only coordinate-validated stations returned by /api/air-quality/stations. Reference CPCB/SPCB stations without connected live CAAQMS feeds are explicitly labelled metadata_only with null readings.',
        reason: `Displaying ${filteredStations.length} of ${allStations.length} validated marker(s) for ${resolvedCityName} under layer "${activeLayerSpec.labelEn}".`,
        confidence:
          (stationPayload?.station_counts?.measured ?? 0) > 0
            ? 'HIGH'
            : currentData.aqi !== null
            ? 'MODERATE'
            : 'INSUFFICIENT_DATA',
        limitations:
          'No artificial heatmaps or synthetic micro-sensor readings are generated. User-selected avatar pins represent clicked coordinates only and are not verified postal addresses.',
      },
      `${resolvedCityName} — Google Maps Spatial Coverage`
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Page Header + Debounced City Search */}
      <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
              <MapIcon className="w-4 h-4" aria-hidden="true" />
              <span>{isHi ? 'Google Maps वायु गुणवत्ता मानचित्र' : 'Live Air Quality Map · Google Maps'}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#172321] dark:text-white tracking-tight">
              {resolvedCityName}, {resolvedStateName}
            </h1>
            <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
              {isHi
                ? 'सत्यापित मॉनिटरिंग स्टेशन, आधिकारिक CPCB NAQI मार्कर और इंटरैक्टिव उपयोगकर्ता अवतार पिन। कोई नकली रीडिंग नहीं।'
                : 'Verified monitoring stations, official CPCB NAQI badges, and click-to-place standing user avatar. Zero fabricated readings.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AqiBadge aqi={currentData?.aqi ?? null} category={currentData?.category || 'Unavailable'} size="md" />
            {onInspectEvidence && currentData && (
              <button
                type="button"
                onClick={handleInspectMapEvidence}
                className="px-3.5 py-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs font-semibold text-[#164E48] dark:text-[#B8E36A] hover:border-[#247C70] transition flex items-center gap-1.5"
              >
                <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isHi ? 'साक्ष्य जांचें' : 'Inspect Evidence'}</span>
              </button>
            )}
            {onAskCopilot && (
              <button
                type="button"
                onClick={() =>
                  onAskCopilot(
                    `Explain the current spatial air quality and monitoring station coverage for ${resolvedCityName}.`
                  )
                }
                className="px-3.5 py-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition flex items-center gap-1.5"
              >
                <Bot className="w-3.5 h-3.5 text-[#B8E36A]" aria-hidden="true" />
                <span>{isHi ? 'कोपायलट से पूछें' : 'Ask Copilot'}</span>
              </button>
            )}
          </div>
        </div>

        {/* City Search Bar */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-[#E3EAE5] dark:border-[#25403B]">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#64736F] dark:text-[#A9BCB7] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchInputChange(e.target.value)}
              placeholder={
                isHi
                  ? 'भारतीय शहर खोजें (जैसे Delhi, Mumbai, Bengaluru, Pune, Cuttack)...'
                  : 'Search Indian city (e.g., Delhi, Mumbai, Bengaluru, Hyderabad, Pune, Jaipur)...'
              }
              aria-label={isHi ? 'भारतीय शहर खोजें' : 'Search Indian city'}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#172321] dark:text-white placeholder-[#899691] focus:outline-none focus:border-[#247C70] transition"
            />
          </div>
          <button
            type="submit"
            disabled={isSearchingCity || !searchQuery.trim()}
            className="px-5 py-2.5 rounded-xl bg-[#164E48] hover:bg-[#103B36] disabled:opacity-50 text-white text-xs font-semibold transition whitespace-nowrap"
          >
            {isSearchingCity
              ? isHi
                ? 'खोज रहा है...'
                : 'Searching...'
              : isHi
              ? 'शहर केंद्रित करें'
              : 'Search City'}
          </button>
        </form>

        {searchError && (
          <div
            role="alert"
            className="px-3.5 py-2.5 rounded-xl bg-[#FEF2F2] dark:bg-[#3A1616]/50 border border-[#FCA5A5] dark:border-[#7F1D1D] text-xs text-[#991B1B] dark:text-[#FCA5A5] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{searchError}</span>
          </div>
        )}

        {/* Quick Cities */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#64736F] dark:text-[#A9BCB7] mr-1">
            {isHi ? 'प्रमुख शहर:' : 'Quick Cities:'}
          </span>
          {INDIA_QUICK_CITIES.map((city) => {
            const active = resolvedCityName.toLowerCase() === city.toLowerCase();
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setSearchError(null);
                  setSearchQuery('');
                  onCityChange(city);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? 'bg-[#164E48] border-[#164E48] text-white'
                    : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-[#DCE8E4] hover:border-[#247C70]'
                }`}
              >
                {city}
              </button>
            );
          })}
        </div>
      </div>

      {/* Functional Layers & Filters Toolbar */}
      <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-4 sm:p-5 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#172321] dark:text-white">
            <Layers className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
            <span>{isHi ? 'मानचित्र परतें और वास्तविक स्टेशन फ़िल्टर' : 'Map Layers & Station Filters'}</span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
            <span className="font-mono font-semibold text-[#164E48] dark:text-[#B8E36A] tabular-nums">
              {filteredStations.length}/{allStations.length}{' '}
              {isHi ? 'स्टेशन दृश्यमान' : 'stations visible'}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-2.5 py-1 rounded-lg bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-[11px] font-semibold text-[#164E48] dark:text-[#B8E36A] hover:border-[#247C70] transition inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>{isHi ? 'रीसेट' : 'Reset'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Layer Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {LAYER_MODES.map((layer) => {
            const active = activeLayer === layer.key;
            return (
              <button
                key={layer.key}
                type="button"
                onClick={() => setActiveLayer(layer.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                  active
                    ? 'bg-[#164E48] border-[#164E48] text-white'
                    : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-[#DCE8E4] hover:border-[#247C70]'
                }`}
              >
                {isHi ? layer.labelHi : layer.labelEn}
              </button>
            );
          })}
        </div>

        {/* Filter Controls Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#E3EAE5] dark:border-[#25403B] text-xs">
          <div>
            <label
              htmlFor="map-filter-category"
              className="block text-[11px] font-semibold text-[#64736F] dark:text-[#A9BCB7] mb-1"
            >
              <Filter className="w-3 h-3 inline mr-1" aria-hidden="true" />
              {isHi ? 'AQI श्रेणी फ़िल्टर' : 'AQI Category'}
            </label>
            <select
              id="map-filter-category"
              value={aqiCategoryFilter}
              onChange={(e) => setAqiCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#172321] dark:text-white focus:outline-none focus:border-[#247C70]"
            >
              {AQI_CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="map-filter-source"
              className="block text-[11px] font-semibold text-[#64736F] dark:text-[#A9BCB7] mb-1"
            >
              {isHi ? 'डेटा स्रोत' : 'Data Source'}
            </label>
            <select
              id="map-filter-source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#172321] dark:text-white focus:outline-none focus:border-[#247C70]"
            >
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="map-filter-availability"
              className="block text-[11px] font-semibold text-[#64736F] dark:text-[#A9BCB7] mb-1"
            >
              {isHi ? 'डेटा उपलब्धता' : 'Data Availability'}
            </label>
            <select
              id="map-filter-availability"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as MapAvailabilityFilter)}
              className="w-full px-3 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#172321] dark:text-white focus:outline-none focus:border-[#247C70]"
            >
              <option value="all">{isHi ? 'सभी उपलब्ध स्टेशन' : 'All Validated Stations'}</option>
              <option value="with_readings">
                {isHi ? 'लाइव / मॉडल्ड रीडिंग सहित' : 'Live / Modelled Readings Only'}
              </option>
              <option value="metadata_only">
                {isHi ? 'केवल संदर्भ निर्देशिका / अनुपलब्ध' : 'Reference Registry / Unavailable'}
              </option>
            </select>
          </div>
        </div>

        {/* Active Layer Attribution */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64736F] dark:text-[#A9BCB7] pt-1">
          <span>
            <strong className="text-[#172321] dark:text-white">{activeLayerSpec.labelEn}:</strong>{' '}
            {activeLayerSpec.descEn}
          </span>
          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
            <Clock className="w-3 h-3 text-[#247C70]" aria-hidden="true" />
            {obsTimestamp
              ? new Date(obsTimestamp).toLocaleString('en-IN', { hour12: true })
              : 'Timestamp unavailable'}
          </span>
        </div>
      </div>

      {/* Main Map + Right Control Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-4 shadow-sm space-y-3">
          {mapLat !== null && mapLng !== null ? (
            <GoogleAirQualityMap
              currentCity={currentCity}
              latitude={mapLat}
              longitude={mapLng}
              cityName={resolvedCityName}
              aqi={currentData?.aqi ?? null}
              category={currentData?.category || 'Unavailable'}
              stations={filteredStations}
              language={language}
              heightClass="h-[460px]"
              activeLayer={activeLayer}
              selectedStationId={selectedStation?.station_id ?? null}
              onSelectStation={setSelectedStation}
              userSelectedLocation={userSelectedLocation}
              onUserLocationSelect={onUserLocationSelect}
              onUserLocationRemove={onUserLocationRemove}
              avatarPreference={avatarPreference}
              userDisplayName={userDisplayName}
              enableUserPin
              isLoadingStations={isLoadingStations}
              stationError={stationError}
              onRetryStations={() => loadStationsForCity(resolvedCityName, mapLat, mapLng)}
            />
          ) : (
            <div className="h-[460px] rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] flex items-center justify-center text-sm text-[#64736F] dark:text-[#A9BCB7]">
              {isHi ? 'सत्यापित निर्देशांक लोड हो रहे हैं...' : 'Loading verified location coordinates...'}
            </div>
          )}

          {/* Official CPCB Color Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
            <div className="flex flex-wrap items-center gap-3">
              {[
                { label: 'Good (0–50)', color: '#16A34A' },
                { label: 'Satisfactory (51–100)', color: '#84CC16' },
                { label: 'Moderate (101–200)', color: '#EAB308' },
                { label: 'Poor (201–300)', color: '#F97316' },
                { label: 'Very Poor (301–400)', color: '#DC2626' },
                { label: 'Severe (401+)', color: '#7F1D1D' },
                { label: 'Ref / Unavailable', color: '#64736F' },
              ].map((band) => (
                <span key={band.label} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: band.color }}
                    aria-hidden="true"
                  />
                  <span>{band.label}</span>
                </span>
              ))}
            </div>
          </div>

          {stationPayload?.warnings && stationPayload.warnings.length > 0 && (
            <div className="rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] px-3.5 py-2.5 text-[11px] text-[#64736F] dark:text-[#A9BCB7] flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-[#247C70] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{stationPayload.warnings[0]}</span>
            </div>
          )}
        </div>

        {/* Right Sidebar: Interactive User Avatar Controls + Verified Stations */}
        <div className="lg:col-span-4 space-y-5">
          {/* Interactive Personalized User Avatar Panel */}
          <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#172321] dark:text-white flex items-center gap-2">
                <User className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
                <span>{isHi ? 'इंटरैक्टिव उपयोगकर्ता अवतार' : 'Interactive Map Avatar'}</span>
              </h2>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A] border border-[#E3EAE5] dark:border-[#25403B]">
                {userDisplayName.trim() || (isHi ? 'अतिथि' : 'Guest')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {AVATAR_OPTIONS.map((opt) => {
                const active = avatarPreference === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onAvatarPreferenceChange(opt.value)}
                    className={`p-2.5 rounded-xl border transition flex flex-col items-center gap-1.5 ${
                      active
                        ? 'bg-[#164E48]/10 dark:bg-[#182C29] border-[#164E48] dark:border-[#B8E36A] ring-1 ring-[#164E48]/20'
                        : 'bg-[#F7F9F6] dark:bg-[#182C29]/60 border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70]'
                    }`}
                  >
                    <StandingUserAvatar preference={opt.value} size={42} />
                    <span
                      className={`text-[11px] font-bold ${
                        active
                          ? 'text-[#164E48] dark:text-[#B8E36A]'
                          : 'text-[#172321] dark:text-[#DCE8E4]'
                      }`}
                    >
                      {isHi ? opt.labelHi : opt.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
              {isHi
                ? 'अवतार केवल आपकी स्पष्ट पसंद पर आधारित है (नाम से कभी अनुमान नहीं लगाया जाता)। मानचित्र पर कहीं भी क्लिक करके अपना खड़ा अवतार रखें।'
                : 'Avatar style follows your explicit choice only (never inferred from your name). Click any point on the map to place or move your standing avatar.'}
            </p>

            {/* Current User-Selected Pin Card */}
            {userSelectedLocation ? (
              <div className="rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#164E48] dark:text-[#B8E36A] flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    {isHi ? 'उपयोगकर्ता-चयनित पिन सक्रिय' : 'User-Selected Pin Active'}
                  </span>
                  <button
                    type="button"
                    onClick={onUserLocationRemove}
                    className="px-2 py-1 rounded-lg bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>{isHi ? 'हटाएं' : 'Remove'}</span>
                  </button>
                </div>
                <div className="font-mono text-[11px] text-[#172321] dark:text-white tabular-nums">
                  {userSelectedLocation.latitude.toFixed(5)}°N, {userSelectedLocation.longitude.toFixed(5)}°E
                </div>
                <p className="text-[10px] text-[#64736F] dark:text-[#A9BCB7]">
                  {isHi
                    ? 'यह क्लिक किया गया बिंदु है, सत्यापित डाक पता नहीं।'
                    : 'User-selected point (not an officially verified address).'}
                </p>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-dashed border-[#CBD5CE] dark:border-[#2F4F49] p-3 text-[11px] text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-2">
                <Navigation className="w-3.5 h-3.5 text-[#247C70] shrink-0" aria-hidden="true" />
                <span>
                  {isHi
                    ? 'मानचित्र पर किसी भी स्थान पर क्लिक करके अपना अवतार मार्कर रखें।'
                    : 'Click any valid location on the Google Map to drop your standing avatar marker.'}
                </span>
              </div>
            )}

            {/* Consent Toggle for Local Pin Persistence */}
            <label className="flex items-start gap-2 text-[11px] text-[#64736F] dark:text-[#A9BCB7] pt-1 border-t border-[#E3EAE5] dark:border-[#25403B] cursor-pointer">
              <input
                type="checkbox"
                checked={mapLocationConsent}
                onChange={(e) => onMapLocationConsentChange(e.target.checked)}
                className="mt-0.5 rounded border-[#E3EAE5] accent-[#164E48]"
              />
              <span>
                {isHi
                  ? 'मेरा चयनित मानचित्र पिन केवल इसी ब्राउज़र में सहेजें (वैकल्पिक सहमति)'
                  : 'Remember my selected map pin locally in this browser (optional opt-in consent)'}
              </span>
            </label>
          </div>

          {/* Verified Monitoring Stations List */}
          <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#172321] dark:text-white flex items-center gap-2">
                <Radio className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
                <span>{isHi ? 'सत्यापित स्टेशन सूची' : 'Verified Stations'}</span>
              </h2>
              <span className="text-xs font-mono font-semibold text-[#64736F] dark:text-[#A9BCB7] tabular-nums">
                {filteredStations.length}
              </span>
            </div>

            {filteredStations.length > 0 ? (
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                {filteredStations.map((st) => {
                  const isSel = selectedStation?.station_id === st.station_id;
                  const palette = getCpcbMarkerPalette(st.aqi, st.data_status);
                  return (
                    <button
                      key={st.station_id}
                      type="button"
                      onClick={() => setSelectedStation(st)}
                      className={`w-full text-left rounded-xl p-3 text-xs space-y-1.5 border transition ${
                        isSel
                          ? 'bg-[#164E48]/10 dark:bg-[#1E3531] border-[#164E48] dark:border-[#B8E36A]'
                          : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-[#172321] dark:text-white flex items-start gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#247C70] shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{st.station_name}</span>
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold font-mono shrink-0"
                          style={{ backgroundColor: palette.bg, color: palette.text }}
                        >
                          {st.aqi !== null ? `AQI ${st.aqi}` : palette.label}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
                        <span className="truncate">{st.source}</span>
                        <span className="font-mono tabular-nums shrink-0">
                          {st.distance_km > 0 ? `${st.distance_km} km` : 'Center'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#64736F] dark:text-[#A9BCB7] pt-1 border-t border-[#E3EAE5]/70 dark:border-[#25403B]/70">
                        <span className="uppercase font-semibold text-[#164E48] dark:text-[#B8E36A]">
                          {st.data_classification.replace('_', ' ')}
                        </span>
                        <span className="font-mono tabular-nums">
                          PM2.5: {st.pollutants?.pm25 !== null && st.pollutants?.pm25 !== undefined ? `${st.pollutants.pm25}` : '--'} · PM10: {st.pollutants?.pm10 !== null && st.pollutants?.pm10 !== undefined ? `${st.pollutants.pm10}` : '--'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] p-4 text-xs text-[#64736F] dark:text-[#A9BCB7] space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-[#172321] dark:text-white">
                  <Info className="w-3.5 h-3.5 text-[#247C70]" aria-hidden="true" />
                  <span>
                    {hasActiveFilters
                      ? isHi
                        ? 'फ़िल्टर से कोई स्टेशन मेल नहीं खाया'
                        : 'No Stations Match Active Filters'
                      : isHi
                      ? 'कोई सत्यापित स्टेशन उपलब्ध नहीं'
                      : 'No Verified Stations Returned'}
                  </span>
                </div>
                <p className="leading-relaxed">
                  {hasActiveFilters
                    ? isHi
                      ? 'सभी उपलब्ध स्टेशन देखने के लिए फ़िल्टर रीसेट करें।'
                      : 'Reset one or more filters to view all available stations in this city.'
                    : isHi
                    ? 'PRANVYRA कभी भी नकली स्टेशन मार्कर नहीं बनाता।'
                    : 'PRANVYRA never synthesizes fake station markers when upstream feeds return none.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-3 py-1.5 rounded-lg bg-[#164E48] text-white text-[11px] font-semibold hover:bg-[#103B36] transition"
                  >
                    {isHi ? 'फ़िल्टर रीसेट करें' : 'Reset Filters'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
