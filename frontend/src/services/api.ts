import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  SimulationResponse,
  FamilyProfile,
  FamilyGuidanceResponse,
  IndoorAirAuditResponse,
  DailyRoutineResponse,
  GreenImpactResponse,
  CopilotChatResponse,
  CommunityReport,
  RwaAdvisoryResponse,
  FeedbackSubmission,
  FeedbackResponse,
  VoiceSessionData,
  VoiceQueryResponseData,
  DailyBriefingData,
  WeatherCurrentResponse,
  WeatherHourlyResponse,
  WeatherForecastResponse,
  GreetingResponseData,
  FamilyGuardianProfile,
  FamilyGuardianResponse,
  FamilyTwinResponse,
  HourlyForecastPoint,
  IndoorSensorReading,
  RoomEvaluationResponse,
  ActivityExposureRecord,
  RouteComparisonResponse,
  MapStationsResponse,
  MapsClientConfig,
} from '../types';
import { generateClientGreeting } from './greeting';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function extractErrorDetail(res: Response, fallbackMsg: string): Promise<string> {
  try {
    const body = await res.json();
    if (body?.detail) return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
  } catch {
    // ignore JSON parse error
  }
  return `${fallbackMsg} (HTTP ${res.status})`;
}

export async function fetchCurrentAirQuality(city: string = 'Bhubaneswar'): Promise<AirQualityCurrentResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/air-quality/current?city=${encodeURIComponent(city)}`);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Air quality request failed');
      return buildUnavailableAirQuality(city, detail);
    }
    return await res.json();
  } catch (err: any) {
    console.warn('Air quality backend unavailable', err);
    return buildUnavailableAirQuality(city, 'Backend air-quality service is unreachable. Please verify the API server is running.');
  }
}

export async function fetchAirQualityByCoords(lat: number, lon: number): Promise<AirQualityCurrentResponse> {
  try {
    const res = await fetch(`${API_BASE}/api/air-quality/current?lat=${lat}&lon=${lon}`);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Coordinate air quality lookup failed');
      return buildUnavailableAirQuality(`${lat.toFixed(3)}, ${lon.toFixed(3)}`, detail, lat, lon);
    }
    return await res.json();
  } catch {
    return buildUnavailableAirQuality(`${lat.toFixed(3)}, ${lon.toFixed(3)}`, 'Backend air-quality service is unreachable.', lat, lon);
  }
}

export async function fetchAirQualityForecast(lat: number, lon: number, city: string, _baseAqi?: number): Promise<AirQualityForecastResponse> {
  try {
    const url = `${API_BASE}/api/air-quality/forecast?lat=${lat}&lon=${lon}&city=${encodeURIComponent(city)}`;
    const res = await fetch(url);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Forecast request failed');
      return buildUnavailableForecast(city, lat, lon, detail);
    }
    return await res.json();
  } catch {
    return buildUnavailableForecast(city, lat, lon, 'Backend air-quality forecast service is unreachable.');
  }
}

export async function runScenarioSimulation(payload: {
  scenario_name: string;
  pm25: number;
  pm10: number;
  no2?: number;
  so2?: number;
  co?: number;
  o3?: number;
}): Promise<SimulationResponse> {
  const res = await fetch(`${API_BASE}/api/air-quality/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Simulation failed' }));
    throw new Error(err.detail || 'Simulation error');
  }
  return await res.json();
}

export async function fetchFamilyPlan(profile: FamilyProfile, aqi: number = 145): Promise<FamilyGuidanceResponse> {
  const res = await fetch(`${API_BASE}/api/family-planner/recommendations?aqi=${aqi}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error('Failed to generate family plan');
  return await res.json();
}

export async function fetchSupportedCities(): Promise<
  Array<{ name: string; state: string; lat: number; lon: number }>
> {
  try {
    const res = await fetch(`${API_BASE}/api/air-quality/cities`);
    if (!res.ok) return [];
    return await res.json();
  } catch {
    return [];
  }
}

let cachedMapsConfig: MapsClientConfig | null = null;

function sanitizeClientMapId(rawMapId: string | undefined, apiKey: string): string {
  const candidate = (rawMapId || '').trim();
  if (!candidate) return 'DEMO_MAP_ID';
  const lower = candidate.toLowerCase();
  if (
    candidate === apiKey ||
    candidate.startsWith('AIza') ||
    /\s/.test(candidate) ||
    lower.includes('your_map_id') ||
    lower.includes('your_google_maps') ||
    lower.includes('placeholder') ||
    lower === 'undefined' ||
    lower === 'null'
  ) {
    return 'DEMO_MAP_ID';
  }
  return candidate;
}

export async function fetchMapsClientConfig(): Promise<MapsClientConfig> {
  const envKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const envMapId = sanitizeClientMapId(import.meta.env.VITE_GOOGLE_MAPS_MAP_ID, envKey);
  if (envKey) {
    return {
      apiKey: envKey,
      mapId: envMapId,
      configured: true,
    };
  }
  if (cachedMapsConfig && cachedMapsConfig.configured) {
    return cachedMapsConfig;
  }
  try {
    const res = await fetch(`${API_BASE}/api/maps/config`);
    if (res.status === 429) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    if (!res.ok) {
      return { apiKey: '', mapId: envMapId, configured: false };
    }
    const data = (await res.json()) as Partial<MapsClientConfig>;
    const resolvedKey = typeof data.apiKey === 'string' ? data.apiKey.trim() : '';
    const cfg: MapsClientConfig = {
      apiKey: resolvedKey,
      mapId: sanitizeClientMapId(typeof data.mapId === 'string' ? data.mapId : envMapId, resolvedKey),
      configured: Boolean(data.configured && resolvedKey),
    };
    if (cfg.configured) {
      cachedMapsConfig = cfg;
    }
    return cfg;
  } catch {
    return { apiKey: '', mapId: envMapId, configured: false };
  }
}

export async function fetchMapStations(
  city?: string,
  lat?: number,
  lon?: number,
  signal?: AbortSignal
): Promise<MapStationsResponse> {
  try {
    const qs = new URLSearchParams();
    if (city && city.trim()) qs.set('city', city.trim());
    if (typeof lat === 'number' && Number.isFinite(lat) && typeof lon === 'number' && Number.isFinite(lon)) {
      qs.set('lat', String(lat));
      qs.set('lon', String(lon));
    }
    const res = await fetch(`${API_BASE}/api/air-quality/stations?${qs.toString()}`, { signal });
    if (res.status === 429) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Station telemetry lookup failed');
      return {
        status: res.status === 404 ? 'not_found' : 'error',
        error_detail: detail,
        location: null,
        stations: [],
        source_summary: 'Unavailable',
        retrieved_at: new Date().toISOString(),
        warnings: [detail],
      };
    }
    const data = (await res.json()) as MapStationsResponse & { error?: { status?: string } };
    if (data?.error?.status === 'RESOURCE_EXHAUSTED') {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    return data;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      status: 'unavailable',
      error_detail: 'Station monitoring API is currently unreachable.',
      location: null,
      stations: [],
      source_summary: 'Unavailable',
      retrieved_at: new Date().toISOString(),
      warnings: ['Backend station service is unreachable.'],
    };
  }
}

export async function fetchFamilyAirTwin(payload: {
  city: string;
  aqi?: number | null;
  category?: string;
  pm25?: number | null;
  pm10?: number | null;
  dominant_pollutant?: string;
  observation_timestamp?: string | null;
  observation_type?: string;
  source_attribution?: string;
  hourly_trends?: HourlyForecastPoint[];
  weather?: {
    temperature_c?: number | null;
    relative_humidity?: number | null;
    wind_speed_kmh?: number | null;
  } | null;
  profile: FamilyGuardianProfile;
}): Promise<FamilyTwinResponse> {
  const res = await fetch(`${API_BASE}/api/family-planner/twin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const detail = await extractErrorDetail(res, 'Failed to build Family Air Twin');
    throw new Error(detail);
  }
  return await res.json();
}

export async function fetchFamilyGuardianPlan(
  profile: FamilyGuardianProfile,
  aqi: number = 145,
  city: string = 'Bhubaneswar'
): Promise<FamilyGuardianResponse> {
  const res = await fetch(`${API_BASE}/api/family-planner/guardian?aqi=${aqi}&city=${encodeURIComponent(city)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  if (!res.ok) throw new Error('Failed to generate guardian plan');
  return await res.json();
}

export async function fetchRoomEvaluation(reading: IndoorSensorReading): Promise<RoomEvaluationResponse> {
  const res = await fetch(`${API_BASE}/api/indoor-air/sensor-reading`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(reading),
  });
  if (!res.ok) {
    const detail = await extractErrorDetail(res, 'Failed to evaluate indoor reading');
    throw new Error(detail);
  }
  return await res.json();
}

export async function submitIndoorPhotoAssessment(
  roomName: string,
  photoBase64?: string
): Promise<{
  room_name: string;
  analysis_mode: string;
  observations: string[];
  disclaimer: string;
}> {
  const res = await fetch(`${API_BASE}/api/indoor-air/photo-assessment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ room_name: roomName, photo_base64: photoBase64 }),
  });
  if (!res.ok) {
    const detail = await extractErrorDetail(res, 'Photo assessment failed');
    throw new Error(detail);
  }
  return await res.json();
}

export async function calculatePersonalExposure(payload: {
  activity_type: string;
  duration_minutes: number;
  time_of_day: string;
  location: string;
  pm25_ugm3: number;
}): Promise<ActivityExposureRecord> {
  const res = await fetch(`${API_BASE}/api/daily-routine/exposure`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Failed to calculate personal exposure');
  return await res.json();
}

export async function compareRoutes(
  payload: {
    origin: string;
    destination: string;
    travel_mode: string;
    departure_time: string;
  },
  signal?: AbortSignal
): Promise<RouteComparisonResponse> {
  const buildUnavailableRouteComparison = (detail: string): RouteComparisonResponse => ({
    origin: payload.origin,
    destination: payload.destination,
    departure_time: payload.departure_time,
    travel_mode: payload.travel_mode as any,
    routes: [],
    recommended_route_id: null,
    comparison_methodology: 'AirSafe C * t comparison requires route geometry and live station coverage.',
    limitations_disclosure: detail,
    has_sufficient_coverage: false,
  });

  try {
    const res = await fetch(`${API_BASE}/api/routing/compare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal,
    });
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Route comparison failed');
      return buildUnavailableRouteComparison(detail);
    }
    return await res.json();
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return buildUnavailableRouteComparison(
      'Unable to reach the routing comparison service right now. Please verify the backend server is running and retry.'
    );
  }
}

export async function fetchIndoorAudit(payload: {
  room_type: string;
  room_size_sqft?: number;
  ventilation_type?: string;
  cooking_type?: string;
  incense_or_coils?: boolean;
  smoking_exposure?: boolean;
  dust_accumulation?: string;
  outdoor_infiltration?: string;
  has_air_purifier?: boolean;
}): Promise<IndoorAirAuditResponse> {
  const res = await fetch(`${API_BASE}/api/indoor-air/audit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Indoor audit request failed');
  return await res.json();
}

export async function fetchDailyRoutine(
  city: string,
  aqi: number,
  profile?: FamilyProfile,
  weatherParams?: {
    temperature_c?: number;
    apparent_temperature_c?: number;
    wind_speed_kmh?: number;
    precipitation_probability?: number;
  }
): Promise<DailyRoutineResponse> {
  const res = await fetch(`${API_BASE}/api/daily-routine/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      city,
      aqi,
      profile,
      ...(weatherParams || {})
    }),
  });
  if (!res.ok) throw new Error('Routine generation failed');
  return await res.json();
}

export async function calculateGreenImpact(payload: {
  action_type: string;
  frequency_per_week: number;
  trip_distance_km: number;
  baseline_transport: string;
}): Promise<GreenImpactResponse> {
  const res = await fetch(`${API_BASE}/api/green-impact/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Green calculation failed');
  return await res.json();
}

export async function simulateSustainabilityAction(payload: {
  category: string;
  action_type: string;
  frequency_per_week?: number;
  trip_distance_km?: number;
  carpool_occupancy?: number;
  baseline_vehicle?: string;
  ac_temp_increase_c?: number;
  ac_hours_per_day?: number;
  led_bulbs_replaced?: number;
  organic_waste_kg_per_day?: number;
  open_burning_heaps_prevented?: number;
  water_catchment_sqm?: number;
  leaks_repaired_count?: number;
  trees_nurtured?: number;
}) {
  const res = await fetch(`${API_BASE}/api/sustainability/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Simulation failed');
  return await res.json();
}

export async function commitSustainabilityAction(payload: {
  category: string;
  action_type: string;
  title: string;
  frequency_per_week?: number;
  trip_distance_km?: number;
  carpool_occupancy?: number;
  baseline_vehicle?: string;
  notes?: string;
}) {
  const res = await fetch(`${API_BASE}/api/sustainability/actions/commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Commit failed');
  return await res.json();
}

export async function completeSustainabilityAction(payload: {
  action_id: string;
  completion_notes?: string;
  date_completed?: string;
}) {
  const res = await fetch(`${API_BASE}/api/sustainability/actions/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Action completion update failed');
  return await res.json();
}

export async function submitActionEvidence(payload: {
  action_id: string;
  evidence_type: string;
  evidence_title: string;
  evidence_notes?: string;
  file_name?: string;
  file_size_kb?: number;
  file_base64?: string;
}) {
  const res = await fetch(`${API_BASE}/api/sustainability/actions/submit-evidence`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Evidence submission failed');
  return await res.json();
}

export async function fetchSustainabilityDashboard() {
  const res = await fetch(`${API_BASE}/api/sustainability/dashboard`);
  if (!res.ok) throw new Error('Failed to fetch sustainability dashboard');
  return await res.json();
}

export async function fetchSustainabilityMethodology() {
  const res = await fetch(`${API_BASE}/api/sustainability/methodology`);
  if (!res.ok) throw new Error('Failed to fetch methodology registry');
  return await res.json();
}

export async function evaluateGeminiDecisions(payload: {
  use_case: string;
  input_text?: string;
  input_data?: Record<string, any>;
  audio_uri?: string;
  confidence_threshold?: number;
}) {
  const res = await fetch(`${API_BASE}/api/decisions/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Decisions evaluation failed');
  return await res.json();
}

export async function consultAICopilot(
  prompt: string,
  language: 'en' | 'hi' = 'en',
  contextLocation: string = 'Bhubaneswar',
  contextAqi?: number | null,
  contextProfile?: FamilyProfile | FamilyGuardianProfile,
  extraContext?: {
    pm25?: number | null;
    category?: string;
    dominantPollutant?: string;
    observationType?: string;
    provenance?: string;
    twinSummary?: unknown;
    evidenceRules?: unknown[];
    indoorSummary?: unknown;
  }
): Promise<CopilotChatResponse> {
  const res = await fetch(`${API_BASE}/api/copilot/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      language,
      context_location: contextLocation,
      context_aqi: contextAqi ?? undefined,
      context_pm25: extraContext?.pm25 ?? undefined,
      context_category: extraContext?.category ?? undefined,
      context_dominant_pollutant: extraContext?.dominantPollutant ?? undefined,
      context_observation_type: extraContext?.observationType ?? undefined,
      context_provenance: extraContext?.provenance ?? undefined,
      context_profile: contextProfile,
      context_twin_summary: extraContext?.twinSummary ?? undefined,
      context_evidence_rules: extraContext?.evidenceRules ?? undefined,
      context_indoor_summary: extraContext?.indoorSummary ?? undefined,
    }),
  });
  if (!res.ok) {
    const detail = await extractErrorDetail(res, 'AI Copilot request encountered an issue');
    throw new Error(detail);
  }
  return await res.json();
}

export async function postCommunityReport(payload: {
  city: string;
  locality: string;
  hazard_type: string;
  description: string;
  photo_base64?: string;
  privacy_consent?: boolean;
}): Promise<{ report_id: string; status: string; disclaimer: string; privacy_verified?: boolean }> {
  const res = await fetch(`${API_BASE}/api/community/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const detail = await extractErrorDetail(res, 'Report submission failed');
    throw new Error(detail);
  }
  return await res.json();
}

export async function fetchCommunityReports(city: string = 'Bhubaneswar'): Promise<CommunityReport[]> {
  const res = await fetch(`${API_BASE}/api/community/reports?city=${encodeURIComponent(city)}`);
  if (!res.ok) throw new Error('Failed to retrieve reports');
  return await res.json();
}

export async function generateRwaAdvisory(payload: {
  rwa_name: string;
  locality: string;
  city: string;
  aqi: number;
  category: string;
  primary_concern: string;
  language: string;
}): Promise<RwaAdvisoryResponse> {
  const res = await fetch(`${API_BASE}/api/community/rwa-advisory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('RWA bulletin generation failed');
  return await res.json();
}

export async function submitContactFeedback(payload: FeedbackSubmission): Promise<FeedbackResponse> {
  const res = await fetch(`${API_BASE}/api/feedback/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: 'Failed to submit feedback' }));
    throw new Error(err.detail || 'Submission failed');
  }
  return await res.json();
}

export async function fetchVoiceSession(): Promise<VoiceSessionData> {
  try {
    const res = await fetch(`${API_BASE}/api/voice/session`);
    if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
    return await res.json();
  } catch {
    return {
      status: 'fallback',
      provider: 'web_speech_api',
      message: 'Running client-side Web Speech API engine',
      supported_languages: ['en', 'hi', 'or', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa']
    };
  }
}

export async function queryVoiceCopilot(payload: {
  transcript: string;
  language: string;
  context_location?: string;
  context_aqi?: number | null;
  context_category?: string;
  context_dominant_pollutant?: string;
  context_profile?: any;
  context_room_audit?: any;
  context_daily_routine?: any;
}): Promise<VoiceQueryResponseData> {
  const res = await fetch(`${API_BASE}/api/voice/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      context_aqi: payload.context_aqi ?? undefined,
    })
  });
  if (!res.ok) throw new Error(`Voice query error ${res.status}`);
  return await res.json();
}

export async function fetchDailyBriefing(city: string, language: 'en' | 'hi' = 'en'): Promise<DailyBriefingData> {
  try {
    const res = await fetch(`${API_BASE}/api/voice/briefing?city=${encodeURIComponent(city)}&language=${language}`);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Daily briefing unavailable');
      return buildUnavailableBriefing(city, language, detail);
    }
    return await res.json();
  } catch {
    return buildUnavailableBriefing(city, language, 'Backend briefing service is unreachable.');
  }
}

// Weather Intelligence Endpoints (never fabricate weather when backend/provider fails)
export async function fetchCurrentWeather(city: string = 'Bhubaneswar', lat?: number, lon?: number): Promise<WeatherCurrentResponse> {
  try {
    let url = `${API_BASE}/api/weather/current?city=${encodeURIComponent(city)}`;
    if (lat !== undefined && lon !== undefined) {
      url += `&lat=${lat}&lon=${lon}`;
    }
    const res = await fetch(url);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Weather unavailable');
      return buildUnavailableWeatherCurrent(city, detail);
    }
    return await res.json();
  } catch {
    return buildUnavailableWeatherCurrent(city, 'Backend weather service is unreachable.');
  }
}

export async function fetchHourlyWeather(city: string = 'Bhubaneswar', lat?: number, lon?: number): Promise<WeatherHourlyResponse> {
  try {
    let url = `${API_BASE}/api/weather/hourly?city=${encodeURIComponent(city)}`;
    if (lat !== undefined && lon !== undefined) {
      url += `&lat=${lat}&lon=${lon}`;
    }
    const res = await fetch(url);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Hourly weather unavailable');
      return { status: 'unavailable', error_detail: detail, city, hourly: [], provider: 'Unavailable', provenance: 'UNAVAILABLE' };
    }
    return await res.json();
  } catch {
    return { status: 'unavailable', error_detail: 'Backend weather service is unreachable.', city, hourly: [], provider: 'Unavailable', provenance: 'UNAVAILABLE' };
  }
}

export async function fetchWeatherForecast(city: string = 'Bhubaneswar', lat?: number, lon?: number): Promise<WeatherForecastResponse> {
  try {
    let url = `${API_BASE}/api/weather/forecast?city=${encodeURIComponent(city)}`;
    if (lat !== undefined && lon !== undefined) {
      url += `&lat=${lat}&lon=${lon}`;
    }
    const res = await fetch(url);
    if (!res.ok) {
      const detail = await extractErrorDetail(res, 'Weather forecast unavailable');
      return { status: 'unavailable', error_detail: detail, city, daily: [], provider: 'Unavailable', provenance: 'UNAVAILABLE' };
    }
    return await res.json();
  } catch {
    return { status: 'unavailable', error_detail: 'Backend weather service is unreachable.', city, daily: [], provider: 'Unavailable', provenance: 'UNAVAILABLE' };
  }
}

// Voice Greeting Endpoint (uses deterministic local IST clock math if backend is offline)
export async function fetchVoiceGreeting(
  preferredName?: string,
  language: string = 'en'
): Promise<GreetingResponseData> {
  try {
    const res = await fetch(`${API_BASE}/api/voice/greeting`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        preferred_name: preferredName || undefined,
        language
      })
    });
    if (!res.ok) throw new Error(`Voice greeting HTTP error: ${res.status}`);
    return await res.json();
  } catch {
    const clientG = generateClientGreeting(preferredName);
    return {
      slot: clientG.slot,
      salutation: clientG.salutation,
      salutation_hi: clientG.salutation_hi,
      spoken_text: clientG.spoken_text,
      spoken_text_hi: clientG.spoken_text_hi,
      preferred_name: clientG.preferred_name,
      ist_time: clientG.ist_time,
      minute_of_day: clientG.minute_of_day,
      language
    };
  }
}

// Honest structured unavailability builders (never fabricate readings or substitute another city)
function buildUnavailableAirQuality(
  city: string,
  reason: string,
  lat: number = 0,
  lon: number = 0
): AirQualityCurrentResponse {
  const now = new Date().toISOString();
  return {
    status: 'unavailable',
    error_detail: reason,
    location: {
      name: city,
      state: 'India',
      country: 'India',
      latitude: lat,
      longitude: lon,
    },
    aqi: null,
    category: 'Data Unavailable',
    category_hi: 'डेटा अनुपलब्ध',
    color: '#9CA3AF',
    dominant_pollutant: 'None',
    advisory_en: `Live air-quality telemetry unavailable for ${city}. ${reason}`,
    advisory_hi: `${city} के लिए लाइव वायु गुणवत्ता डेटा अभी उपलब्ध नहीं है।`,
    pollutants: { pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null },
    sub_indices: { pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null },
    weather: {
      temperature_c: null,
      relative_humidity: null,
      wind_speed_kmh: null,
      weather_condition: 'Unavailable',
      last_updated: null,
      status: 'unavailable',
    },
    nearby_stations: [],
    source: 'Unavailable',
    provenance: 'UNAVAILABLE (Provider or backend unreachable)',
    observation_type: 'unavailable',
    freshness_status: 'unavailable',
    missing_data_status: 'unavailable',
    validation_status: 'unavailable',
    observations: [],
    timestamp: now,
    is_scenario: false,
    missing_data_warnings: [reason],
  };
}

function buildUnavailableForecast(city: string, lat: number, lon: number, reason: string): AirQualityForecastResponse {
  return {
    status: 'unavailable',
    error_detail: reason,
    location: { name: city, country: 'India', latitude: lat, longitude: lon },
    hourly_trends: [],
    daily_projections: [],
    forecast_provenance: 'UNAVAILABLE',
    observation_type: 'unavailable',
    generated_at: new Date().toISOString(),
    warnings: [reason],
  };
}

function buildUnavailableWeatherCurrent(city: string, reason: string): WeatherCurrentResponse {
  return {
    status: 'unavailable',
    error_detail: reason,
    city,
    current: null,
    weather: null,
    interaction: null,
    weather_air_quality_interaction_en: reason,
    weather_air_quality_interaction_hi: 'मौसम डेटा अभी उपलब्ध नहीं है।',
    provider: 'Unavailable',
    source: 'Unavailable',
    provenance: 'UNAVAILABLE',
    is_live: false,
  };
}

function buildUnavailableBriefing(city: string, language: 'en' | 'hi', reason: string): DailyBriefingData {
  const isHi = language === 'hi';
  return {
    status: 'unavailable',
    city,
    generated_at: new Date().toISOString(),
    aqi: null,
    category: 'Data Unavailable',
    category_hi: 'डेटा अनुपलब्ध',
    color: '#9CA3AF',
    dominant_pollutant: 'None',
    provenance: 'UNAVAILABLE',
    components: {
      current_conditions: isHi ? `${city} के लिए लाइव वायु गुणवत्ता डेटा उपलब्ध नहीं है।` : `Live air quality data is unavailable for ${city}. (${reason})`,
      dominant_pollutant_concern: isHi ? 'लाइव डेटा उपलब्ध न होने के कारण मुख्य प्रदूषक अज्ञात है।' : 'Dominant pollutant cannot be determined while live telemetry is unavailable.',
      outdoor_activity_window: isHi ? 'स्थानीय दृश्यता और धुएं की स्थिति देखकर निर्णय लें।' : 'Check local visibility; prefer midday hours when air looks clear.',
      family_precautions: isHi ? 'संवेदनशील सदस्य दिखने वाले धुएं और भारी ट्रैफिक से दूर रहें।' : 'Sensitive members should avoid visible smoke and congested roads.',
      indoor_ventilation_guidance: isHi ? 'साफ हवा के समय ही खिड़कियां खोलें और गीला पोछा लगाएं।' : 'Use wet mopping instead of dry sweeping and ventilate only when outdoor air is clear.',
      sustainable_action: isHi ? 'सार्वजनिक परिवहन चुनें और कचरा जलाने से बचें।' : 'Choose public transit where practical and avoid any open waste burning.',
    },
    spoken_briefing_en: `Live air quality data is currently unavailable for ${city}.`,
    spoken_briefing_hi: `${city} के लिए लाइव वायु गुणवत्ता डेटा अभी उपलब्ध नहीं है।`,
    optimal_activity_window: 'Unavailable (Check local visibility)',
    optimal_activity_window_hi: 'अनुपलब्ध (स्थानीय स्थिति देखें)',
  };
}
