export const CANONICAL_UNITS: Record<string, string> = {
  pm25: 'ug/m3',
  pm10: 'ug/m3',
  no2: 'ug/m3',
  so2: 'ug/m3',
  co: 'mg/m3',
  o3: 'ug/m3',
};

export const POLLUTANT_BOUNDS: Record<string, [number, number]> = {
  pm25: [0.0, 2000.0],
  pm10: [0.0, 3000.0],
  no2: [0.0, 2000.0],
  so2: [0.0, 3000.0],
  co: [0.0, 150.0],
  o3: [0.0, 1500.0],
};

export function utcNowIso(): string {
  return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

export function formatIstTimestamp(date: Date = new Date()): string {
  const istMs = date.getTime() + 5.5 * 60 * 60 * 1000;
  const d = new Date(istMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} IST`;
}

export function parseIsoTimestamp(ts: string | null | undefined): Date | null {
  if (!ts || typeof ts !== 'string') return null;
  let cleaned = ts.trim();
  if (!cleaned) return null;
  if (!cleaned.endsWith('Z') && !/[+-]\d{2}:\d{2}$/.test(cleaned)) {
    cleaned += 'Z';
  }
  const dt = new Date(cleaned);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

export function validateCoordinates(
  lat: number | null | undefined,
  lon: number | null | undefined
): [boolean, string | null] {
  if (lat === null || lat === undefined || lon === null || lon === undefined) {
    return [false, 'Missing latitude or longitude coordinates.'];
  }
  if (typeof lat !== 'number' || typeof lon !== 'number') {
    return [false, 'Coordinates must be numeric.'];
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return [false, 'Coordinates must be finite numbers.'];
  }
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return [false, `Coordinates out of valid range: (${lat}, ${lon}).`];
  }
  return [true, null];
}

export function normalizeUnitString(unit: string | null | undefined): string {
  if (!unit || typeof unit !== 'string') return '';
  return unit
    .trim()
    .toLowerCase()
    .replace(/µ|μ/g, 'u')
    .replace(/³/g, '3')
    .replace(/\s+/g, '');
}

export function normalizePollutantValue(
  pollutant: string,
  value: unknown,
  unit?: string | null
): [number | null, string, string] {
  const pol = pollutant.toLowerCase().trim();
  const canonicalUnit = CANONICAL_UNITS[pol] || 'ug/m3';

  if (value === null || value === undefined) {
    return [null, canonicalUnit, 'missing'];
  }

  const num = Number(value);
  if (Number.isNaN(num)) {
    return [null, canonicalUnit, 'invalid_value'];
  }
  if (!Number.isFinite(num) || num < 0) {
    return [null, canonicalUnit, 'out_of_range'];
  }

  const normU =
    unit !== null && unit !== undefined
      ? normalizeUnitString(unit)
      : normalizeUnitString(canonicalUnit);

  let converted: number;
  if (pol === 'co') {
    if (normU === 'mg/m3' || normU === '') {
      converted = num;
    } else if (normU === 'ug/m3' || normU === 'ug/m^3') {
      converted = Math.round((num / 1000) * 10000) / 10000;
    } else {
      return [null, canonicalUnit, 'invalid_unit'];
    }
  } else {
    if (normU === 'ug/m3' || normU === 'ug/m^3' || normU === '') {
      converted = num;
    } else if (normU === 'mg/m3' || normU === 'mg/m^3') {
      converted = Math.round(num * 1000 * 10000) / 10000;
    } else {
      return [null, canonicalUnit, 'invalid_unit'];
    }
  }

  const [low, high] = POLLUTANT_BOUNDS[pol] || [0, 5000];
  if (converted < low || converted > high) {
    return [null, canonicalUnit, 'out_of_range'];
  }

  return [Math.round(converted * 1000) / 1000, canonicalUnit, 'valid'];
}

export function assessTimestampFreshness(
  observationTs: string | null | undefined,
  retrievalTs?: string | null,
  maxAgeHours = 6.0,
  maxFutureMinutes = 15.0
): [string, string] {
  const obsDt = parseIsoTimestamp(observationTs);
  if (!obsDt) return ['unknown', 'missing_timestamp'];

  const retDt = parseIsoTimestamp(retrievalTs) || new Date();
  const deltaSeconds = (retDt.getTime() - obsDt.getTime()) / 1000;

  if (deltaSeconds < -(maxFutureMinutes * 60)) {
    return ['unknown', 'inconsistent_timestamp'];
  }
  if (deltaSeconds > maxAgeHours * 3600) {
    return ['stale', 'stale'];
  }
  return ['fresh', 'valid'];
}

export interface ObservationRecordData {
  provider: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  pollutant: string;
  concentration: number | null;
  unit: string;
  observation_timestamp: string | null;
  retrieval_timestamp: string;
  observation_type: string;
  source_attribution: string;
  data_freshness: string;
  missing_data_status: string;
  validation_status: string;
}

export function buildObservationRecord(params: ObservationRecordData): ObservationRecordData {
  return {
    ...params,
    pollutant: params.pollutant.toUpperCase(),
  };
}

export function deduplicateObservations(
  records: ObservationRecordData[]
): [ObservationRecordData[], number] {
  const seen = new Map<string, ObservationRecordData>();
  let duplicates = 0;

  for (const rec of records) {
    const key = [
      String(rec.provider || '').toLowerCase(),
      String(rec.pollutant || '').toLowerCase(),
      String(rec.observation_timestamp || ''),
      typeof rec.latitude === 'number' ? rec.latitude.toFixed(4) : 'null',
      typeof rec.longitude === 'number' ? rec.longitude.toFixed(4) : 'null',
    ].join('|');

    if (!seen.has(key)) {
      seen.set(key, rec);
    } else {
      duplicates += 1;
      const existing = seen.get(key)!;
      if (existing.validation_status !== 'valid' && rec.validation_status === 'valid') {
        seen.set(key, rec);
      }
    }
  }

  return [Array.from(seen.values()), duplicates];
}
