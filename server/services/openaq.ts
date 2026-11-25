import { settings } from '../config.ts';
import { computeIndianNaqi } from './cpcbAqi.ts';
import { utcNowIso, validateCoordinates } from './provenance.ts';

interface StationEntry {
  id: string;
  name: string;
  city: string;
  state: string;
  distance_km: number;
  lat: number;
  lon: number;
}

export interface MapStationPollutants {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  co: number | null;
  o3: number | null;
}

export interface MapStationRecord {
  station_id: string;
  station_name: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  distance_km: number;
  aqi: number | null;
  aqi_category: string;
  aqi_category_hi: string;
  pollutants: MapStationPollutants;
  source: string;
  measured_at: string | null;
  data_classification: 'MEASURED' | 'MODELLED' | 'REFERENCE_REGISTRY' | 'UNAVAILABLE';
  data_status: 'available' | 'stale' | 'metadata_only' | 'unavailable';
  is_regional_model?: boolean;
}

export interface RawStationCandidate {
  station_id?: string;
  station_name?: string;
  city?: string;
  state?: string;
  latitude?: unknown;
  longitude?: unknown;
  distance_km?: number;
  aqi?: number | null;
  aqi_category?: string;
  aqi_category_hi?: string;
  pollutants?: Partial<MapStationPollutants>;
  source?: string;
  measured_at?: string | null;
  data_classification?: MapStationRecord['data_classification'];
  data_status?: MapStationRecord['data_status'];
  is_regional_model?: boolean;
}

export interface CityTelemetryContext {
  status?: string;
  aqi: number | null;
  category: string;
  category_hi?: string;
  pollutants: Partial<MapStationPollutants>;
  source: string;
  observation_timestamp: string | null;
  freshness_status?: string;
  observation_type?: string;
}

export const STATIONS_DATABASE: Record<string, StationEntry[]> = {
  bhubaneswar: [
    { id: 'OD_BBSR_01', name: 'IRC Village, Nayapalli CAAQMS', city: 'Bhubaneswar', state: 'Odisha', distance_km: 2.4, lat: 20.301, lon: 85.819 },
    { id: 'OD_BBSR_02', name: 'Patia InfoCity Station', city: 'Bhubaneswar', state: 'Odisha', distance_km: 6.8, lat: 20.354, lon: 85.817 },
    { id: 'OD_BBSR_03', name: 'Chandrasekharpur OSPCB Ground Station', city: 'Bhubaneswar', state: 'Odisha', distance_km: 4.1, lat: 20.322, lon: 85.82 },
    { id: 'OD_BBSR_04', name: 'Palaspalli Airport Road Monitor', city: 'Bhubaneswar', state: 'Odisha', distance_km: 3.9, lat: 20.252, lon: 85.814 },
  ],
  delhi: [
    { id: 'DL_DEL_01', name: 'Anand Vihar DPCC CAAQMS', city: 'Delhi', state: 'Delhi', distance_km: 5.2, lat: 28.647, lon: 77.315 },
    { id: 'DL_DEL_02', name: 'Punjabi Bagh Air Station', city: 'Delhi', state: 'Delhi', distance_km: 7.4, lat: 28.674, lon: 77.131 },
    { id: 'DL_DEL_03', name: 'Mandir Marg Central Delhi Station', city: 'Delhi', state: 'Delhi', distance_km: 2.8, lat: 28.636, lon: 77.201 },
    { id: 'DL_DEL_04', name: 'R K Puram Sector 8 CPCB Station', city: 'Delhi', state: 'Delhi', distance_km: 6.1, lat: 28.564, lon: 77.174 },
  ],
  mumbai: [
    { id: 'MH_MUM_01', name: 'Bandra Kurla Complex (BKC) MPCB', city: 'Mumbai', state: 'Maharashtra', distance_km: 3.6, lat: 19.066, lon: 72.868 },
    { id: 'MH_MUM_02', name: 'Colaba Coastal Air Monitor', city: 'Mumbai', state: 'Maharashtra', distance_km: 8.1, lat: 18.906, lon: 72.814 },
    { id: 'MH_MUM_03', name: 'Worli Naka Central Station', city: 'Mumbai', state: 'Maharashtra', distance_km: 4.5, lat: 19.014, lon: 72.818 },
  ],
  bengaluru: [
    { id: 'KA_BLR_01', name: 'BTM Layout KSPCB Station', city: 'Bengaluru', state: 'Karnataka', distance_km: 5.3, lat: 12.916, lon: 77.61 },
    { id: 'KA_BLR_02', name: 'City Railway Station CAAQMS', city: 'Bengaluru', state: 'Karnataka', distance_km: 1.9, lat: 12.978, lon: 77.569 },
    { id: 'KA_BLR_03', name: 'Hebbal Outer Ring Road Station', city: 'Bengaluru', state: 'Karnataka', distance_km: 8.2, lat: 13.035, lon: 77.597 },
  ],
  kolkata: [
    { id: 'WB_KOL_01', name: 'Victoria Memorial Green Zone WBPCB', city: 'Kolkata', state: 'West Bengal', distance_km: 3.1, lat: 22.544, lon: 88.342 },
    { id: 'WB_KOL_02', name: 'Jadavpur University Station', city: 'Kolkata', state: 'West Bengal', distance_km: 6.5, lat: 22.498, lon: 88.371 },
    { id: 'WB_KOL_03', name: 'Rabindra Bharati University Station', city: 'Kolkata', state: 'West Bengal', distance_km: 4.8, lat: 22.628, lon: 88.378 },
  ],
  chennai: [
    { id: 'TN_CHN_01', name: 'Alandur Bus Depot TNPCB Station', city: 'Chennai', state: 'Tamil Nadu', distance_km: 6.2, lat: 13.003, lon: 80.201 },
    { id: 'TN_CHN_02', name: 'Velachery Residential Air Monitor', city: 'Chennai', state: 'Tamil Nadu', distance_km: 5.0, lat: 12.975, lon: 80.221 },
  ],
  hyderabad: [
    { id: 'TS_HYD_01', name: 'Sanathnagar Industrial CAAQMS', city: 'Hyderabad', state: 'Telangana', distance_km: 4.7, lat: 17.456, lon: 78.443 },
    { id: 'TS_HYD_02', name: 'Zoo Park Nehru Monitor', city: 'Hyderabad', state: 'Telangana', distance_km: 5.8, lat: 17.351, lon: 78.452 },
  ],
  lucknow: [
    { id: 'UP_LKO_01', name: 'Talkatora Industrial Area CAAQMS', city: 'Lucknow', state: 'Uttar Pradesh', distance_km: 3.9, lat: 26.832, lon: 80.898 },
    { id: 'UP_LKO_02', name: 'Lalbagh Central Lucknow Station', city: 'Lucknow', state: 'Uttar Pradesh', distance_km: 2.1, lat: 26.848, lon: 80.939 },
  ],
  patna: [
    { id: 'BR_PAT_01', name: 'DRM Office Danapur Station', city: 'Patna', state: 'Bihar', distance_km: 6.3, lat: 25.629, lon: 85.044 },
    { id: 'BR_PAT_02', name: 'Muradpur Patna University CAAQMS', city: 'Patna', state: 'Bihar', distance_km: 3.2, lat: 25.62, lon: 85.172 },
  ],
  pune: [
    { id: 'MH_PUN_01', name: 'Shivajinagar Central MPCB Station', city: 'Pune', state: 'Maharashtra', distance_km: 2.3, lat: 18.531, lon: 73.844 },
    { id: 'MH_PUN_02', name: 'Katraj Lake Monitoring Station', city: 'Pune', state: 'Maharashtra', distance_km: 7.1, lat: 18.457, lon: 73.867 },
  ],
};

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const r = 6371.0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dlat = toRad(lat2 - lat1);
  const dlon = toRad(lon2 - lon1);
  const a =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dlon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(r * c * 100) / 100;
}

export function isValidStationCoordinate(lat: unknown, lon: unknown): lat is number {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  if (lat === 0 && lon === 0) return false;
  const [valid] = validateCoordinates(lat, lon);
  return valid;
}

export function findNearestStationByCoords(
  lat: number,
  lon: number,
  maxRadiusKm = 50.0
) {
  const [valid] = validateCoordinates(lat, lon);
  if (!valid) return null;

  let bestStation: Record<string, unknown> | null = null;
  let minDist = Infinity;

  for (const stations of Object.values(STATIONS_DATABASE)) {
    for (const st of stations) {
      const d = haversineDistanceKm(lat, lon, st.lat, st.lon);
      if (d < minDist) {
        minDist = d;
        bestStation = {
          id: st.id,
          name: st.name,
          city: st.city,
          state: st.state,
          latitude: st.lat,
          longitude: st.lon,
          distance_km: d,
          last_updated: 'Static Registry Metadata (Live CPCB/OpenAQ feed not connected)',
          source: 'CPCB / SPCB Station Reference Directory',
          provenance: 'REFERENCE_REGISTRY',
        };
      }
    }
  }

  if (bestStation && (bestStation.distance_km as number) <= maxRadiusKm) {
    return bestStation;
  }
  return null;
}

export function getNearbyStations(
  cityName: string,
  lat?: number | null,
  lon?: number | null
) {
  const cleaned = (cityName || '').trim().toLowerCase();
  const stations = STATIONS_DATABASE[cleaned];
  const [hasValidCoords] = validateCoordinates(lat, lon);

  if (stations) {
    const results = stations.map((s) => {
      const dist =
        hasValidCoords && lat !== null && lat !== undefined && lon !== null && lon !== undefined
          ? haversineDistanceKm(lat, lon, s.lat, s.lon)
          : s.distance_km;
      return {
        id: s.id,
        name: s.name,
        city: s.city,
        state: s.state,
        latitude: s.lat,
        longitude: s.lon,
        distance_km: dist,
        last_updated: 'Static Registry Metadata (Live CPCB/OpenAQ feed not connected)',
        source: 'CPCB / SPCB Station Reference Directory',
        provenance: 'REFERENCE_REGISTRY',
      };
    });
    results.sort((a, b) => a.distance_km - b.distance_km);
    return results;
  }

  if (hasValidCoords && lat !== null && lat !== undefined && lon !== null && lon !== undefined) {
    const nearest = findNearestStationByCoords(lat, lon);
    return nearest ? [nearest] : [];
  }

  return [];
}

function emptyPollutants(): MapStationPollutants {
  return {
    pm25: null,
    pm10: null,
    no2: null,
    so2: null,
    co: null,
    o3: null,
  };
}

function sanitizePollutantVal(v: unknown): number | null {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return null;
  return Math.round(v * 10) / 10;
}

export async function fetchLiveOpenAqStations(
  lat: number,
  lon: number,
  cityName: string,
  stateName: string,
  radiusMeters = 25000
): Promise<RawStationCandidate[]> {
  const apiKey = (process.env.OPENAQ_API_KEY || settings.OPENAQ_API_KEY || '').trim();
  if (!apiKey) return [];
  if (!isValidStationCoordinate(lat, lon)) return [];

  try {
    const url = `https://api.openaq.org/v3/locations?coordinates=${lat.toFixed(4)},${lon.toFixed(4)}&radius=${radiusMeters}&limit=10`;
    const resp = await fetch(url, {
      headers: { 'X-API-Key': apiKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(2500),
    });
    if (!resp.ok) return [];
    const json = (await resp.json()) as {
      results?: Array<{
        id?: number;
        name?: string;
        locality?: string | null;
        coordinates?: { latitude?: number; longitude?: number };
        datetimeLast?: { utc?: string } | null;
        sensors?: Array<{
          parameter?: { name?: string };
          latest?: { value?: number; datetime?: { utc?: string } };
        }>;
      }>;
    };
    const results = Array.isArray(json.results) ? json.results : [];
    const candidates: RawStationCandidate[] = [];

    for (const loc of results) {
      const stLat = loc.coordinates?.latitude;
      const stLon = loc.coordinates?.longitude;
      const pollutants = emptyPollutants();
      let latestUtc: string | null = loc.datetimeLast?.utc ?? null;

      for (const sensor of loc.sensors || []) {
        const param = (sensor.parameter?.name || '').toLowerCase();
        const val = sensor.latest?.value;
        if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) continue;
        if (param === 'pm25') pollutants.pm25 = sanitizePollutantVal(val);
        else if (param === 'pm10') pollutants.pm10 = sanitizePollutantVal(val);
        else if (param === 'no2') pollutants.no2 = sanitizePollutantVal(val);
        else if (param === 'so2') pollutants.so2 = sanitizePollutantVal(val);
        else if (param === 'co') pollutants.co = sanitizePollutantVal(val);
        else if (param === 'o3') pollutants.o3 = sanitizePollutantVal(val);
        if (!latestUtc && sensor.latest?.datetime?.utc) {
          latestUtc = sensor.latest.datetime.utc;
        }
      }

      const naqi = computeIndianNaqi(pollutants);
      let dataStatus: MapStationRecord['data_status'] = 'unavailable';
      if (naqi.is_valid && naqi.aqi !== null) {
        const ageHours = latestUtc ? (Date.now() - Date.parse(latestUtc)) / 3600000 : 999;
        dataStatus = Number.isFinite(ageHours) && ageHours > 6 ? 'stale' : 'available';
      } else if (Object.values(pollutants).some((v) => v !== null)) {
        dataStatus = 'available';
      }

      candidates.push({
        station_id: `OPENAQ_${loc.id ?? candidates.length + 1}`,
        station_name: loc.name || `OpenAQ Monitor #${loc.id ?? candidates.length + 1}`,
        city: loc.locality || cityName,
        state: stateName || 'India',
        latitude: stLat,
        longitude: stLon,
        aqi: naqi.is_valid ? naqi.aqi : null,
        aqi_category: naqi.is_valid ? naqi.category : 'Unavailable',
        aqi_category_hi: naqi.is_valid ? naqi.category_hi : 'डेटा अनुपलब्ध',
        pollutants,
        source: 'OpenAQ v3 Ground Monitoring Network',
        measured_at: latestUtc,
        data_classification: 'MEASURED',
        data_status: dataStatus,
        is_regional_model: false,
      });
    }
    return candidates;
  } catch {
    return [];
  }
}

export function buildMapStationsPayload(params: {
  cityName: string;
  stateName: string;
  lat: number;
  lon: number;
  cityTelemetry?: CityTelemetryContext | null;
  extraCandidates?: RawStationCandidate[];
}) {
  const { cityName, stateName, lat, lon, cityTelemetry, extraCandidates = [] } = params;
  const warnings: string[] = [];
  const validStations: MapStationRecord[] = [];
  let rejectedInvalidCount = 0;

  const pushValidated = (cand: RawStationCandidate) => {
    const cLat = typeof cand.latitude === 'number' ? cand.latitude : Number(cand.latitude);
    const cLon = typeof cand.longitude === 'number' ? cand.longitude : Number(cand.longitude);
    if (!isValidStationCoordinate(cLat, cLon)) {
      rejectedInvalidCount += 1;
      return;
    }

    const pollutants: MapStationPollutants = {
      pm25: sanitizePollutantVal(cand.pollutants?.pm25),
      pm10: sanitizePollutantVal(cand.pollutants?.pm10),
      no2: sanitizePollutantVal(cand.pollutants?.no2),
      so2: sanitizePollutantVal(cand.pollutants?.so2),
      co: sanitizePollutantVal(cand.pollutants?.co),
      o3: sanitizePollutantVal(cand.pollutants?.o3),
    };

    const dist =
      typeof cand.distance_km === 'number' && Number.isFinite(cand.distance_km)
        ? Math.round(cand.distance_km * 100) / 100
        : isValidStationCoordinate(lat, lon)
        ? haversineDistanceKm(lat, lon, cLat, cLon)
        : 0;

    validStations.push({
      station_id: String(cand.station_id || `STN_${validStations.length + 1}`),
      station_name: String(cand.station_name || 'Unnamed Station'),
      city: String(cand.city || cityName),
      state: String(cand.state || stateName || 'India'),
      latitude: Math.round(cLat * 100000) / 100000,
      longitude: Math.round(cLon * 100000) / 100000,
      distance_km: dist,
      aqi: typeof cand.aqi === 'number' && Number.isFinite(cand.aqi) ? Math.round(cand.aqi) : null,
      aqi_category: cand.aqi_category || 'Unavailable',
      aqi_category_hi: cand.aqi_category_hi || 'डेटा अनुपलब्ध',
      pollutants,
      source: cand.source || 'Unavailable',
      measured_at: cand.measured_at ?? null,
      data_classification: cand.data_classification || 'UNAVAILABLE',
      data_status: cand.data_status || 'unavailable',
      is_regional_model: Boolean(cand.is_regional_model),
    });
  };

  // 1. Live measured OpenAQ or injected candidates first
  for (const cand of extraCandidates) {
    pushValidated(cand);
  }

  // 2. City-level regional atmospheric model point (honestly labelled MODELLED — never disguised as physical CAAQMS)
  if (cityTelemetry && isValidStationCoordinate(lat, lon)) {
    const hasAqi = typeof cityTelemetry.aqi === 'number' && Number.isFinite(cityTelemetry.aqi);
    const hasAnyPollutant = Object.values(cityTelemetry.pollutants || {}).some(
      (v) => typeof v === 'number' && Number.isFinite(v)
    );
    const isAvail = cityTelemetry.status !== 'unavailable' && (hasAqi || hasAnyPollutant);
    const obsType = (cityTelemetry.observation_type || 'modelled').toLowerCase();
    const dataClass: MapStationRecord['data_classification'] = !isAvail
      ? 'UNAVAILABLE'
      : obsType === 'measured'
      ? 'MEASURED'
      : 'MODELLED';
    const dataStatus: MapStationRecord['data_status'] = !isAvail
      ? 'unavailable'
      : cityTelemetry.freshness_status === 'stale'
      ? 'stale'
      : 'available';

    pushValidated({
      station_id: `MODEL_GRID_${cityName.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
      station_name: `${cityName} Regional Atmospheric Grid`,
      city: cityName,
      state: stateName || 'India',
      latitude: lat,
      longitude: lon,
      distance_km: 0,
      aqi: isAvail ? cityTelemetry.aqi : null,
      aqi_category: isAvail ? cityTelemetry.category : 'Data Unavailable',
      aqi_category_hi: isAvail ? cityTelemetry.category_hi || 'डेटा अनुपलब्ध' : 'डेटा अनुपलब्ध',
      pollutants: isAvail ? cityTelemetry.pollutants : emptyPollutants(),
      source: isAvail
        ? cityTelemetry.source || 'Open-Meteo Atmospheric Chemistry (CAMS/Global)'
        : 'Telemetry Unavailable',
      measured_at: isAvail ? cityTelemetry.observation_timestamp : null,
      data_classification: dataClass,
      data_status: dataStatus,
      is_regional_model: true,
    });
  }

  // 3. Verified CPCB/SPCB reference ground station locations (strictly metadata_only with null AQI/pollutants — NEVER fabricated)
  const registryStations = getNearbyStations(cityName, lat, lon);
  for (const st of registryStations) {
    pushValidated({
      station_id: String(st.id),
      station_name: String(st.name),
      city: String(st.city),
      state: String(st.state),
      latitude: st.latitude as number,
      longitude: st.longitude as number,
      distance_km: Number(st.distance_km ?? 0),
      aqi: null,
      aqi_category: 'Unavailable',
      aqi_category_hi: 'डेटा अनुपलब्ध',
      pollutants: emptyPollutants(),
      source: 'CPCB / SPCB Station Reference Directory',
      measured_at: null,
      data_classification: 'REFERENCE_REGISTRY',
      data_status: 'metadata_only',
      is_regional_model: false,
    });
  }

  if (rejectedInvalidCount > 0) {
    warnings.push(
      `${rejectedInvalidCount} station record(s) were rejected due to invalid or missing geographic coordinates.`
    );
  }

  const counts = {
    total: validStations.length,
    measured: validStations.filter((s) => s.data_classification === 'MEASURED').length,
    modelled: validStations.filter((s) => s.data_classification === 'MODELLED').length,
    metadata_only: validStations.filter((s) => s.data_status === 'metadata_only').length,
    unavailable: validStations.filter((s) => s.data_status === 'unavailable').length,
  };

  if (counts.measured === 0 && counts.metadata_only > 0) {
    warnings.push(
      'Physical CPCB/SPCB station pins show verified registry coordinates; live station-level CAAQMS sensor feeds require an authenticated OpenAQ/CPCB feed and are marked Unavailable (never fabricated).'
    );
  }

  const overallStatus: 'ok' | 'partial' | 'unavailable' =
    counts.measured > 0 || counts.modelled > 0
      ? counts.measured > 0
        ? 'ok'
        : 'partial'
      : 'unavailable';

  return {
    status: overallStatus,
    location: {
      name: cityName,
      state: stateName || 'India',
      country: 'India',
      latitude: lat,
      longitude: lon,
    },
    stations: validStations,
    station_counts: counts,
    rejected_invalid_count: rejectedInvalidCount,
    source_summary:
      counts.measured > 0
        ? 'OpenAQ v3 Measured Stations + Open-Meteo Atmospheric Grid + CPCB/SPCB Reference Registry'
        : counts.modelled > 0
        ? 'Open-Meteo Regional Atmospheric Grid (Modelled) + CPCB/SPCB Reference Station Registry'
        : 'CPCB/SPCB Reference Station Registry (Live telemetry unavailable)',
    retrieved_at: utcNowIso(),
    warnings,
  };
}

