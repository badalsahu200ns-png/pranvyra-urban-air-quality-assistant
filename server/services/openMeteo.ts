import { computeIndianNaqi, getAqiCategoryBilingual } from './cpcbAqi.ts';
import {
  assessTimestampFreshness,
  buildObservationRecord,
  deduplicateObservations,
  normalizePollutantValue,
  utcNowIso,
  validateCoordinates,
} from './provenance.ts';
import type { ObservationRecordData } from './provenance.ts';

export class LocationResolutionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocationResolutionError';
  }
}

export interface CityCoords {
  name: string;
  state: string;
  lat: number;
  lon: number;
}

export const INDIAN_CITIES_REGISTRY: Record<string, CityCoords> = {
  bhubaneswar: { name: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lon: 85.8245 },
  delhi: { name: 'Delhi', state: 'Delhi', lat: 28.6139, lon: 77.209 },
  mumbai: { name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lon: 72.8777 },
  bengaluru: { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lon: 77.5946 },
  kolkata: { name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lon: 88.3639 },
  chennai: { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lon: 80.2707 },
  hyderabad: { name: 'Hyderabad', state: 'Telangana', lat: 17.385, lon: 78.4867 },
  lucknow: { name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462 },
  patna: { name: 'Patna', state: 'Bihar', lat: 25.5941, lon: 85.1376 },
  pune: { name: 'Pune', state: 'Maharashtra', lat: 18.5204, lon: 73.8567 },
};

const OPEN_METEO_FIELD_MAP: Record<string, string> = {
  pm25: 'pm2_5',
  pm10: 'pm10',
  no2: 'nitrogen_dioxide',
  so2: 'sulphur_dioxide',
  co: 'carbon_monoxide',
  o3: 'ozone',
};

function formatHourLabel(isoLocal: string): string {
  const match = isoLocal.match(/T(\d{2}):/);
  if (!match) return isoLocal.slice(-5);
  const hour24 = Number(match[1]);
  const ampm = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${hour12} ${ampm}`;
}

function formatDayLabel(dayKey: string): string {
  const d = new Date(`${dayKey}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dayKey;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}

export async function geocodeIndianCity(cityQuery: string): Promise<CityCoords> {
  const cleaned = (cityQuery || '').trim().toLowerCase();
  if (!cleaned) {
    throw new Error('City name cannot be empty.');
  }

  if (INDIAN_CITIES_REGISTRY[cleaned]) {
    return { ...INDIAN_CITIES_REGISTRY[cleaned] };
  }

  try {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', cityQuery.trim());
    url.searchParams.set('count', '1');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    url.searchParams.set('country_code', 'IN');

    const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(4000) });
    if (!resp.ok) {
      throw new LocationResolutionError(
        `Geocoding service returned HTTP ${resp.status} for '${cityQuery.trim()}'.`
      );
    }
    const data = (await resp.json()) as { results?: Array<Record<string, unknown>> };
    const results = data.results || [];
    if (!results.length) {
      throw new LocationResolutionError(
        `Location '${cityQuery.trim()}' was not found in India.`
      );
    }
    const r = results[0];
    const lat = Number(r.latitude);
    const lon = Number(r.longitude);
    const [valid, err] = validateCoordinates(lat, lon);
    if (!valid) {
      throw new LocationResolutionError(err || 'Geocoding returned invalid coordinates.');
    }
    return {
      name: String(r.name || cityQuery.trim()),
      state: String(r.admin1 || 'India'),
      lat,
      lon,
    };
  } catch (err) {
    if (err instanceof LocationResolutionError) throw err;
    throw new LocationResolutionError(
      `Unable to resolve location '${cityQuery.trim()}': geocoding provider unreachable.`
    );
  }
}

export async function fetchLiveAirQualityData(
  lat: number,
  lon: number,
  cityName: string
) {
  const retrievalTs = utcNowIso();
  const pollutantsData: Record<string, number | null> = {
    pm25: null,
    pm10: null,
    no2: null,
    so2: null,
    co: null,
    o3: null,
  };
  const warnings: string[] = [];
  const observationRecords: ObservationRecordData[] = [];

  const [coordsOk, coordErr] = validateCoordinates(lat, lon);
  if (!coordsOk) {
    return {
      status: 'unavailable',
      error_detail: coordErr,
      pollutants: pollutantsData,
      weather: {
        temperature_c: null,
        relative_humidity: null,
        wind_speed_kmh: null,
        wind_direction_deg: null,
        weather_condition: 'Unavailable',
        uv_index: null,
        last_updated: null,
        status: 'unavailable',
      },
      naqi: computeIndianNaqi(pollutantsData),
      source: 'Open-Meteo Air Quality Service (Validation Failed)',
      provenance: 'UNAVAILABLE (Invalid or missing geographic coordinates)',
      observation_type: 'unavailable',
      observation_timestamp: null,
      retrieval_timestamp: retrievalTs,
      freshness_status: 'unavailable',
      missing_data_status: 'unavailable',
      validation_status: 'missing_coordinates',
      observations: [] as ObservationRecordData[],
      warnings: [coordErr || 'Invalid coordinates.'],
      timestamp: retrievalTs,
    };
  }

  const weatherData: Record<string, unknown> = {
    temperature_c: null,
    relative_humidity: null,
    wind_speed_kmh: null,
    wind_direction_deg: null,
    weather_condition: 'Unavailable',
    uv_index: null,
    last_updated: null,
    status: 'unavailable',
  };

  let aqAvailable = false;
  let aqError: string | null = null;
  let obsTimestamp: string | null = null;
  let freshnessStatus = 'unavailable';
  let tsValidation = 'missing_timestamp';

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', String(lat));
  aqUrl.searchParams.set('longitude', String(lon));
  aqUrl.searchParams.set(
    'current',
    'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set('timezone', 'UTC');

  const metUrl = new URL('https://api.open-meteo.com/v1/forecast');
  metUrl.searchParams.set('latitude', String(lat));
  metUrl.searchParams.set('longitude', String(lon));
  metUrl.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code'
  );
  metUrl.searchParams.set('timezone', 'UTC');

  const [aqSettled, metSettled] = await Promise.allSettled([
    fetch(aqUrl.toString(), { signal: AbortSignal.timeout(4000) }),
    fetch(metUrl.toString(), { signal: AbortSignal.timeout(4000) }),
  ]);

  if (aqSettled.status === 'fulfilled') {
    const aqResp = aqSettled.value;
    if (!aqResp.ok) {
      aqError = `Open-Meteo Air Quality API returned HTTP ${aqResp.status}.`;
      warnings.push(aqError);
    } else {
      try {
        const aqJson = (await aqResp.json()) as {
          current?: Record<string, unknown>;
          current_units?: Record<string, string>;
        };
        const cur = aqJson.current || {};
        const units = aqJson.current_units || {};
        const rawTime = cur.time;
        if (typeof rawTime === 'string' && !rawTime.endsWith('Z') && !rawTime.includes('+')) {
          obsTimestamp = rawTime.length === 16 ? `${rawTime}:00Z` : `${rawTime}Z`;
        } else {
          obsTimestamp = typeof rawTime === 'string' ? rawTime : null;
        }

        [freshnessStatus, tsValidation] = assessTimestampFreshness(obsTimestamp, retrievalTs);
        if (tsValidation === 'inconsistent_timestamp') {
          warnings.push(`Inconsistent observation timestamp received from Open-Meteo: ${obsTimestamp}.`);
        } else if (tsValidation === 'stale') {
          warnings.push(`Modelled observation timestamp is stale (${obsTimestamp}).`);
        } else if (tsValidation === 'missing_timestamp') {
          warnings.push('Open-Meteo response omitted observation timestamp.');
        }

        if (Object.keys(cur).length > 0) {
          aqAvailable = true;
          for (const [pol, apiField] of Object.entries(OPEN_METEO_FIELD_MAP)) {
            const rawVal = cur[apiField];
            const rawUnit = units[apiField];
            const [normVal, canonUnit, valStatus] = normalizePollutantValue(pol, rawVal, rawUnit);
            let recValStatus: string;
            if (valStatus === 'valid' && tsValidation === 'inconsistent_timestamp') {
              pollutantsData[pol] = null;
              recValStatus = 'inconsistent_timestamp';
            } else {
              pollutantsData[pol] = normVal;
              recValStatus =
                valStatus === 'valid' && freshnessStatus === 'stale' ? 'stale' : valStatus;
            }

            if (
              valStatus === 'invalid_unit' ||
              valStatus === 'out_of_range' ||
              valStatus === 'invalid_value'
            ) {
              warnings.push(
                `Rejected ${pol.toUpperCase()} reading from Open-Meteo (${valStatus}; unit=${rawUnit}).`
              );
            }

            observationRecords.push(
              buildObservationRecord({
                provider: 'Open-Meteo CAMS/SILAM',
                location: cityName,
                latitude: lat,
                longitude: lon,
                pollutant: pol,
                concentration:
                  recValStatus === 'valid' || recValStatus === 'stale' ? normVal : null,
                unit: canonUnit,
                observation_timestamp: obsTimestamp,
                retrieval_timestamp: retrievalTs,
                observation_type: 'modelled',
                source_attribution: 'Open-Meteo Air Quality Model (CAMS / SILAM)',
                data_freshness: freshnessStatus,
                missing_data_status: normVal !== null ? 'present' : 'missing',
                validation_status: recValStatus,
              })
            );
          }
        }
      } catch {
        aqError = 'Unexpected error parsing Open-Meteo Air Quality data.';
        warnings.push(aqError);
      }
    }
  } else {
    aqError = 'Open-Meteo Air Quality API unreachable or timed out.';
    warnings.push(aqError);
  }

  if (metSettled.status === 'fulfilled' && metSettled.value.ok) {
    try {
      const metJson = (await metSettled.value.json()) as { current?: Record<string, unknown> };
      const curMet = metJson.current || {};
      if (Object.keys(curMet).length > 0) {
        weatherData.temperature_c =
          curMet.temperature_2m !== undefined && curMet.temperature_2m !== null
            ? Number(curMet.temperature_2m)
            : null;
        weatherData.relative_humidity =
          curMet.relative_humidity_2m !== undefined && curMet.relative_humidity_2m !== null
            ? Number(curMet.relative_humidity_2m)
            : null;
        weatherData.wind_speed_kmh =
          curMet.wind_speed_10m !== undefined && curMet.wind_speed_10m !== null
            ? Number(curMet.wind_speed_10m)
            : null;
        weatherData.wind_direction_deg =
          curMet.wind_direction_10m !== undefined && curMet.wind_direction_10m !== null
            ? Number(curMet.wind_direction_10m)
            : null;
        weatherData.weather_condition = 'Modelled Surface Met';
        weatherData.last_updated = (curMet.time as string) || retrievalTs;
        weatherData.status = 'ok';
      }
    } catch {
      warnings.push('Associated meteorological snapshot unavailable from Open-Meteo.');
    }
  } else {
    warnings.push('Associated meteorological snapshot unavailable from Open-Meteo.');
  }

  const [dedupedObs, dupCount] = deduplicateObservations(observationRecords);
  if (dupCount > 0) {
    warnings.push(`Removed ${dupCount} duplicate observation record(s).`);
  }

  const naqiResult = computeIndianNaqi(pollutantsData);
  const presentCount = Object.values(pollutantsData).filter((v) => v !== null).length;

  let status: string;
  let missingStatus: string;
  let obsType: string;
  let sourceAttribution: string;
  let provenance: string;
  let valStatus: string;

  if (!aqAvailable || !naqiResult.is_valid) {
    status = presentCount > 0 ? 'partial' : 'unavailable';
    missingStatus = presentCount > 0 ? 'partial' : 'unavailable';
    obsType = presentCount > 0 ? 'modelled' : 'unavailable';
    sourceAttribution =
      presentCount === 0
        ? 'Open-Meteo Air Quality Service (Unavailable)'
        : 'Open-Meteo Air Quality Model (Incomplete Pollutants)';
    provenance = !aqAvailable
      ? 'UNAVAILABLE (Live Open-Meteo Air Quality telemetry unreachable)'
      : 'UNAVAILABLE (Insufficient particulate data for CPCB NAQI)';
    valStatus = aqAvailable ? tsValidation : 'unavailable';
  } else {
    status = presentCount === Object.keys(OPEN_METEO_FIELD_MAP).length ? 'ok' : 'partial';
    missingStatus =
      presentCount === Object.keys(OPEN_METEO_FIELD_MAP).length ? 'complete' : 'partial';
    obsType = 'modelled';
    sourceAttribution = 'Open-Meteo Air Quality Model (CAMS / SILAM)';
    provenance = 'MODELLED (Open-Meteo CAMS / SILAM Atmospheric Model; CPCB NAQI derived)';
    valStatus = freshnessStatus === 'stale' ? 'stale' : 'valid';
  }

  return {
    status,
    error_detail: aqError,
    pollutants: pollutantsData,
    weather: weatherData,
    naqi: naqiResult,
    source: sourceAttribution,
    provenance,
    observation_type: obsType,
    observation_timestamp: obsTimestamp,
    retrieval_timestamp: retrievalTs,
    freshness_status: aqAvailable ? freshnessStatus : 'unavailable',
    missing_data_status: missingStatus,
    validation_status: valStatus,
    observations: dedupedObs,
    warnings,
    timestamp: retrievalTs,
  };
}

export async function fetchLiveAirQualityForecast(
  lat: number,
  lon: number,
  cityName: string
) {
  const retrievalTs = utcNowIso();
  const [coordsOk, coordErr] = validateCoordinates(lat, lon);
  if (!coordsOk) {
    return {
      status: 'unavailable',
      error_detail: coordErr,
      hourly_trends: [],
      daily_projections: [],
      forecast_provenance: 'UNAVAILABLE (Invalid geographic coordinates)',
      observation_type: 'unavailable',
      generated_at: retrievalTs,
      warnings: [coordErr || 'Invalid coordinates.'],
    };
  }

  let msg = '';
  try {
    const url = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
    url.searchParams.set('latitude', String(lat));
    url.searchParams.set('longitude', String(lon));
    url.searchParams.set(
      'hourly',
      'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
    );
    url.searchParams.set('forecast_days', '5');
    url.searchParams.set('timezone', 'Asia/Kolkata');

    const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
    if (!resp.ok) {
      msg = `Open-Meteo Air Quality Forecast API returned HTTP ${resp.status}.`;
      return {
        status: 'unavailable',
        error_detail: msg,
        hourly_trends: [],
        daily_projections: [],
        forecast_provenance: 'UNAVAILABLE (Open-Meteo AQ Forecast unreachable)',
        observation_type: 'unavailable',
        generated_at: retrievalTs,
        warnings: [msg],
      };
    }

    const data = (await resp.json()) as {
      hourly?: Record<string, unknown[]>;
      hourly_units?: Record<string, string>;
    };
    const hourly = data.hourly || {};
    const hourlyUnits = data.hourly_units || {};
    const times = (hourly.time as string[]) || [];

    if (!times.length) {
      return {
        status: 'unavailable',
        error_detail: 'Open-Meteo returned empty forecast time series.',
        hourly_trends: [],
        daily_projections: [],
        forecast_provenance: 'UNAVAILABLE (Empty forecast series)',
        observation_type: 'unavailable',
        generated_at: retrievalTs,
        warnings: ['Open-Meteo returned empty forecast time series.'],
      };
    }

    const hourlyTrends: Array<Record<string, unknown>> = [];
    const dailyBuckets = new Map<string, number[]>();

    for (let i = 0; i < times.length; i++) {
      const tStr = times[i];
      const pols: Record<string, number | null> = {};
      for (const [pol, apiField] of Object.entries(OPEN_METEO_FIELD_MAP)) {
        const arr = hourly[apiField] || [];
        const rawVal = i < arr.length ? arr[i] : null;
        const [normVal, , vStatus] = normalizePollutantValue(pol, rawVal, hourlyUnits[apiField]);
        pols[pol] = vStatus === 'valid' ? normVal : null;
      }

      const naqi = computeIndianNaqi(pols);
      const aqiVal = naqi.aqi;
      const dayKey = tStr.split('T')[0];

      if (aqiVal !== null) {
        if (!dailyBuckets.has(dayKey)) dailyBuckets.set(dayKey, []);
        dailyBuckets.get(dayKey)!.push(aqiVal);
      }

      if (i < 24) {
        hourlyTrends.push({
          timestamp: tStr,
          hour_label: formatHourLabel(tStr),
          aqi: aqiVal,
          pm25: pols.pm25,
          pm10: pols.pm10,
          category: naqi.category,
          temperature_c: null,
        });
      }
    }

    const dailyProjections: Array<Record<string, unknown>> = [];
    for (const [dayKey, vals] of Array.from(dailyBuckets.entries()).slice(0, 5)) {
      if (!vals.length) continue;
      const avgV = Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
      const [cat] = getAqiCategoryBilingual(avgV);
      dailyProjections.push({
        date: dayKey,
        day_label: formatDayLabel(dayKey),
        min_aqi: Math.min(...vals),
        max_aqi: Math.max(...vals),
        avg_aqi: avgV,
        category: cat,
        primary_risk_period: 'Morning & Evening Boundary Layer Windows (Model Forecast)',
      });
    }

    return {
      status: hourlyTrends.length || dailyProjections.length ? 'ok' : 'unavailable',
      error_detail: null,
      hourly_trends: hourlyTrends,
      daily_projections: dailyProjections,
      forecast_provenance: 'FORECAST (Open-Meteo CAMS / SILAM Atmospheric Model)',
      observation_type: 'forecast',
      generated_at: retrievalTs,
      warnings: [],
    };
  } catch (err) {
    msg = `Open-Meteo Air Quality Forecast service unreachable for ${cityName}: ${err instanceof Error ? err.message : 'network error'}`;
  }

  return {
    status: 'unavailable',
    error_detail: msg,
    hourly_trends: [],
    daily_projections: [],
    forecast_provenance: 'UNAVAILABLE (Open-Meteo AQ Forecast unreachable)',
    observation_type: 'unavailable',
    generated_at: retrievalTs,
    warnings: [msg],
  };
}
