import { Router } from 'express';
import { settings } from '../config.ts';
import { computeIndianNaqi } from '../services/cpcbAqi.ts';
import {
  askGeminiCopilot,
  executeToolInternally,
  formatSpeechFriendlyText,
  processVoiceTurn,
} from '../services/geminiService.ts';
import { generatePersonalizedGreeting } from '../services/greetingService.ts';
import {
  INDIAN_CITIES_REGISTRY,
  LocationResolutionError,
  fetchLiveAirQualityData,
  fetchLiveAirQualityForecast,
  geocodeIndianCity,
} from '../services/openMeteo.ts';
import {
  buildMapStationsPayload,
  fetchLiveOpenAqStations,
  getNearbyStations,
} from '../services/openaq.ts';
import { utcNowIso, validateCoordinates } from '../services/provenance.ts';
import { fetchLiveWeatherIntelligence } from '../services/weatherService.ts';

export const airAndWeatherRouter = Router();

// Short-lived in-memory TTL cache for station map queries (120 seconds)
const stationMapCache = new Map<string, { expiresAt: number; payload: unknown }>();
const STATION_CACHE_TTL_MS = 120_000;

async function resolveLocation(
  cityParam: unknown,
  latParam: unknown,
  lonParam: unknown
): Promise<{ lat: number; lon: number; cityName: string; stateName: string; explicitCity: boolean }> {
  const city = typeof cityParam === 'string' ? cityParam : undefined;
  const lat = latParam !== undefined && latParam !== '' ? Number(latParam) : undefined;
  const lon = lonParam !== undefined && lonParam !== '' ? Number(lonParam) : undefined;

  if (lat === undefined || lon === undefined || Number.isNaN(lat) || Number.isNaN(lon)) {
    const targetCity = city === undefined ? 'Bhubaneswar' : city;
    if (!targetCity.trim()) {
      const err = new Error('City name cannot be empty.') as Error & { status?: number };
      err.status = 422;
      throw err;
    }
    const geo = await geocodeIndianCity(targetCity);
    return {
      lat: geo.lat,
      lon: geo.lon,
      cityName: geo.name,
      stateName: geo.state || 'India',
      explicitCity: Boolean(city && city.trim()),
    };
  }

  const [coordsOk, coordErr] = validateCoordinates(lat, lon);
  if (!coordsOk) {
    const err = new Error(coordErr || 'Invalid coordinates.') as Error & { status?: number };
    err.status = 422;
    throw err;
  }

  return {
    lat,
    lon,
    cityName: city && city.trim() ? city.trim() : `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    stateName: 'India',
    explicitCity: Boolean(city && city.trim()),
  };
}

// ---------- MAPS CONFIG & STATIONS ----------
export function sanitizeGoogleMapId(rawMapId: string | undefined, apiKey: string): string {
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

airAndWeatherRouter.get('/api/maps/config', (_req, res) => {
  const apiKey = (
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    settings.VITE_GOOGLE_MAPS_API_KEY ||
    settings.GOOGLE_MAPS_API_KEY ||
    ''
  ).trim();
  const rawMapId =
    process.env.VITE_GOOGLE_MAPS_MAP_ID ||
    process.env.GOOGLE_MAPS_MAP_ID ||
    settings.VITE_GOOGLE_MAPS_MAP_ID ||
    'DEMO_MAP_ID';
  const mapId = sanitizeGoogleMapId(rawMapId, apiKey);

  res.setHeader('Cache-Control', 'no-store');
  res.json({
    apiKey,
    mapId,
    configured: Boolean(apiKey),
  });
});

// ---------- AIR QUALITY ----------
airAndWeatherRouter.get('/api/air-quality/cities', (_req, res) => {
  res.json(Object.values(INDIAN_CITIES_REGISTRY));
});

airAndWeatherRouter.get('/api/air-quality/stations', async (req, res) => {
  try {
    const resolved = await resolveLocation(req.query.city, req.query.lat, req.query.lon);
    const cacheKey = `${resolved.cityName.toLowerCase()}|${resolved.lat.toFixed(3)}|${resolved.lon.toFixed(3)}`;
    const cached = stationMapCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const [rawData, openAqCandidates] = await Promise.all([
      fetchLiveAirQualityData(resolved.lat, resolved.lon, resolved.cityName),
      fetchLiveOpenAqStations(resolved.lat, resolved.lon, resolved.cityName, resolved.stateName),
    ]);

    const payload = buildMapStationsPayload({
      cityName: resolved.cityName,
      stateName: resolved.stateName,
      lat: resolved.lat,
      lon: resolved.lon,
      cityTelemetry: {
        status: rawData.status,
        aqi: rawData.naqi.aqi,
        category: rawData.naqi.category,
        category_hi: rawData.naqi.category_hi,
        pollutants: rawData.pollutants,
        source: rawData.source,
        observation_timestamp: rawData.observation_timestamp || rawData.timestamp || null,
        freshness_status: rawData.freshness_status,
        observation_type: rawData.observation_type,
      },
      extraCandidates: openAqCandidates,
    });

    stationMapCache.set(cacheKey, { expiresAt: Date.now() + STATION_CACHE_TTL_MS, payload });
    res.json(payload);
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({
      detail: err instanceof Error ? err.message : 'Station map lookup failed',
    });
  }
});

airAndWeatherRouter.get('/api/air-quality/current', async (req, res) => {
  try {
    const resolved = await resolveLocation(req.query.city, req.query.lat, req.query.lon);
    let { lat, lon, cityName, stateName } = resolved;

    const rawData = await fetchLiveAirQualityData(lat, lon, cityName);
    const stationsData = getNearbyStations(cityName, lat, lon);

    if (!resolved.explicitCity && stationsData.length > 0 && stationsData[0].city) {
      cityName = String(stationsData[0].city);
      stateName = String(stationsData[0].state || stateName);
    }

    const naqi = rawData.naqi;
    res.json({
      status: rawData.status,
      error_detail: rawData.error_detail,
      location: {
        name: cityName,
        state: stateName,
        country: 'India',
        latitude: lat,
        longitude: lon,
      },
      aqi: naqi.aqi,
      category: naqi.category,
      category_hi: naqi.category_hi || 'डेटा अनुपलब्ध',
      color: naqi.color,
      dominant_pollutant: naqi.dominant_pollutant,
      advisory_en: naqi.advisory_en,
      advisory_hi: naqi.advisory_hi,
      pollutants: {
        pm25: rawData.pollutants.pm25 ?? null,
        pm10: rawData.pollutants.pm10 ?? null,
        no2: rawData.pollutants.no2 ?? null,
        so2: rawData.pollutants.so2 ?? null,
        co: rawData.pollutants.co ?? null,
        o3: rawData.pollutants.o3 ?? null,
      },
      sub_indices: naqi.sub_indices,
      weather: rawData.weather,
      nearby_stations: stationsData,
      source: rawData.source,
      provenance: rawData.provenance,
      observation_type: rawData.observation_type,
      observation_timestamp: rawData.observation_timestamp,
      retrieval_timestamp: rawData.retrieval_timestamp,
      freshness_status: rawData.freshness_status || 'unavailable',
      missing_data_status: rawData.missing_data_status || 'unavailable',
      validation_status: rawData.validation_status || 'unavailable',
      observations: rawData.observations || [],
      timestamp: rawData.timestamp,
      is_scenario: false,
      missing_data_warnings: rawData.warnings || [],
    });
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({ detail: err instanceof Error ? err.message : 'Air quality lookup failed' });
  }
});

airAndWeatherRouter.get('/api/air-quality/forecast', async (req, res) => {
  try {
    const resolved = await resolveLocation(
      req.query.city ?? 'Bhubaneswar',
      req.query.lat,
      req.query.lon
    );
    const forecasts = await fetchLiveAirQualityForecast(
      resolved.lat,
      resolved.lon,
      resolved.cityName
    );
    res.json({
      status: forecasts.status,
      error_detail: forecasts.error_detail,
      location: {
        name: resolved.cityName,
        country: 'India',
        latitude: resolved.lat,
        longitude: resolved.lon,
      },
      hourly_trends: forecasts.hourly_trends,
      daily_projections: forecasts.daily_projections,
      forecast_provenance: forecasts.forecast_provenance,
      observation_type: forecasts.observation_type,
      generated_at: forecasts.generated_at,
      warnings: forecasts.warnings || [],
    });
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({ detail: err instanceof Error ? err.message : 'Forecast lookup failed' });
  }
});

airAndWeatherRouter.post('/api/air-quality/simulate', (req, res) => {
  const payload = req.body || {};
  const naqi = computeIndianNaqi({
    pm25: payload.pm25 ?? null,
    pm10: payload.pm10 ?? null,
    no2: payload.no2 ?? null,
    so2: payload.so2 ?? null,
    co: payload.co ?? null,
    o3: payload.o3 ?? null,
  });

  if (!naqi.is_valid || naqi.aqi === null) {
    res.status(400).json({
      detail: 'Invalid scenario input. PM2.5 or PM10 concentration is required.',
    });
    return;
  }

  res.json({
    scenario_name: payload.scenario_name || 'Custom Scenario',
    aqi: naqi.aqi,
    category: naqi.category,
    category_hi: naqi.category_hi || naqi.category,
    color: naqi.color,
    dominant_pollutant: naqi.dominant_pollutant,
    sub_indices: naqi.sub_indices,
    advisory_en: naqi.advisory_en,
    advisory_hi: naqi.advisory_hi,
    is_scenario: true,
    provenance_warning: 'SIMULATED SCENARIO — Not real environmental telemetry.',
  });
});

// ---------- WEATHER ----------
airAndWeatherRouter.get('/api/weather/current', async (req, res) => {
  try {
    const resolved = await resolveLocation(req.query.city, req.query.lat, req.query.lon);
    const data = await fetchLiveWeatherIntelligence(resolved.lat, resolved.lon, resolved.cityName);
    res.json({
      status: data.status,
      error_detail: data.error_detail ?? null,
      city: data.city,
      latitude: data.latitude,
      longitude: data.longitude,
      location: {
        name: data.city,
        state: resolved.stateName,
        country: 'India',
        latitude: data.latitude,
        longitude: data.longitude,
      },
      current: data.current,
      weather: data.current,
      interaction: data.interaction ?? null,
      weather_air_quality_interaction_en: data.weather_air_quality_interaction_en,
      weather_air_quality_interaction_hi: data.weather_air_quality_interaction_hi,
      provider: data.provider,
      source: data.provider,
      provenance: data.provenance,
      observation_type: data.observation_type || 'modelled',
      timestamp: data.timestamp,
      is_cached: Boolean(data.is_cached),
      is_live: Boolean(data.is_live),
      units: data.units,
    });
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({ detail: err instanceof Error ? err.message : 'Weather lookup failed' });
  }
});

airAndWeatherRouter.get('/api/weather/hourly', async (req, res) => {
  try {
    const resolved = await resolveLocation(req.query.city, req.query.lat, req.query.lon);
    const data = await fetchLiveWeatherIntelligence(resolved.lat, resolved.lon, resolved.cityName);
    res.json({
      status: data.status,
      error_detail: data.error_detail ?? null,
      city: data.city,
      latitude: data.latitude,
      longitude: data.longitude,
      location: {
        name: data.city,
        state: resolved.stateName,
        country: 'India',
        latitude: data.latitude,
        longitude: data.longitude,
      },
      hourly: data.hourly_forecast,
      provider: data.provider,
      source: data.provider,
      provenance: data.provenance,
      timestamp: data.timestamp,
    });
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({ detail: err instanceof Error ? err.message : 'Hourly weather lookup failed' });
  }
});

airAndWeatherRouter.get('/api/weather/forecast', async (req, res) => {
  try {
    const resolved = await resolveLocation(req.query.city, req.query.lat, req.query.lon);
    const data = await fetchLiveWeatherIntelligence(resolved.lat, resolved.lon, resolved.cityName);
    res.json({
      status: data.status,
      error_detail: data.error_detail ?? null,
      city: data.city,
      latitude: data.latitude,
      longitude: data.longitude,
      location: {
        name: data.city,
        state: resolved.stateName,
        country: 'India',
        latitude: data.latitude,
        longitude: data.longitude,
      },
      current: data.current,
      hourly: data.hourly_forecast,
      daily: data.daily_forecast,
      interaction: data.interaction ?? null,
      weather_air_quality_interaction_en: data.weather_air_quality_interaction_en,
      weather_air_quality_interaction_hi: data.weather_air_quality_interaction_hi,
      provider: data.provider,
      source: data.provider,
      provenance: data.provenance,
      is_cached: Boolean(data.is_cached),
      timestamp: data.timestamp,
      units: data.units,
    });
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    const status = (err as { status?: number })?.status || 500;
    res.status(status).json({ detail: err instanceof Error ? err.message : 'Weather forecast lookup failed' });
  }
});

// ---------- AI COPILOT ----------
airAndWeatherRouter.post('/api/copilot/chat', async (req, res) => {
  const payload = req.body || {};
  const result = await askGeminiCopilot(
    String(payload.prompt || ''),
    String(payload.language || 'en'),
    {
      location: payload.context_location || 'Bhubaneswar',
      aqi: payload.context_aqi ?? null,
      pm25: payload.context_pm25 ?? null,
      category: payload.context_category ?? null,
      dominant_pollutant: payload.context_dominant_pollutant ?? null,
      observation_type: payload.context_observation_type ?? null,
      provenance: payload.context_provenance ?? null,
      profile: payload.context_profile || {},
      twin_summary: payload.context_twin_summary || null,
      evidence_rules: Array.isArray(payload.context_evidence_rules)
        ? payload.context_evidence_rules
        : [],
      indoor_summary: payload.context_indoor_summary || null,
    }
  );
  const { provider: _provider, ...rest } = result;
  res.json(rest);
});

// ---------- VOICE ----------
async function handleVoiceSession(_req: unknown, res: { json: (body: unknown) => void }) {
  const apiKey = settings.ELEVENLABS_API_KEY.trim();
  const agentId = settings.ELEVENLABS_SPEECH_ENGINE_ID.trim();

  if (!apiKey || !agentId) {
    res.json({
      status: 'fallback',
      provider: 'web_speech_api',
      agent_id: agentId || 'f1abxvIEijusskcPWE5x',
      message: 'ElevenLabs credentials not configured on server. Engaging Tier 2 Web Speech API engine.',
      supported_languages: ['en', 'hi', 'or', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa'],
    });
    return;
  }

  try {
    const url = `${settings.ELEVENLABS_API_BASE}/v1/convai/conversation/get_signed_url?agent_id=${encodeURIComponent(agentId)}`;
    const resp = await fetch(url, {
      headers: { 'xi-api-key': apiKey },
      signal: AbortSignal.timeout(2500),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { signed_url?: string };
      if (data.signed_url) {
        res.json({
          status: 'ok',
          provider: 'elevenlabs',
          signed_url: data.signed_url,
          agent_id: agentId,
          expires_in_seconds: 900,
          message: 'ElevenLabs Speech Engine session established successfully.',
          supported_languages: ['en', 'hi', 'or', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa'],
        });
        return;
      }
    }
  } catch {
    // Fall back to Web Speech API
  }

  res.json({
    status: 'fallback',
    provider: 'web_speech_api',
    agent_id: agentId,
    message: 'ElevenLabs endpoint offline or sandbox network-isolated. Engaging Tier 2 Web Speech API engine.',
    supported_languages: ['en', 'hi', 'or', 'bn', 'ta', 'te', 'mr', 'gu', 'kn', 'ml', 'pa'],
  });
}

airAndWeatherRouter.get('/api/voice/session', handleVoiceSession);
airAndWeatherRouter.post('/api/voice/session', handleVoiceSession);

airAndWeatherRouter.post('/api/voice/query', async (req, res) => {
  const payload = req.body || {};
  const transcript = String(payload.transcript || '').trim();
  if (!transcript) {
    res.status(422).json({ detail: 'Voice transcript cannot be empty.' });
    return;
  }
  const result = await processVoiceTurn(transcript, String(payload.language || 'en'), {
    location: payload.context_location || 'Bhubaneswar',
    aqi: payload.context_aqi ?? null,
    category: payload.context_category,
    dominant_pollutant: payload.context_dominant_pollutant,
    profile: payload.context_profile || {},
    room_audit: payload.context_room_audit || {},
    routine: payload.context_daily_routine || {},
  });
  res.json(result);
});

airAndWeatherRouter.get('/api/voice/briefing', async (req, res) => {
  try {
    const city = String(req.query.city || 'Bhubaneswar');
    const language = String(req.query.language || 'en');
    const coords = await geocodeIndianCity(city);
    const airData = await fetchLiveAirQualityData(coords.lat, coords.lon, coords.name);

    const aqi = airData.naqi.aqi;
    const category = airData.naqi.category;
    const categoryHi = airData.naqi.category_hi || 'डेटा अनुपलब्ध';
    const color = airData.naqi.color;
    const dominant = airData.naqi.dominant_pollutant;
    const windKmh = airData.weather.wind_speed_kmh as number | null;
    const tempC = airData.weather.temperature_c as number | null;
    const isAvailable = aqi !== null;

    let condEn: string;
    let condHi: string;
    let domEn: string;
    let domHi: string;
    let optWindowEn: string;
    let optWindowHi: string;
    let windowRationaleEn: string;
    let famEn: string;
    let famHi: string;

    if (!isAvailable) {
      condEn = `Live air quality telemetry is currently unavailable for ${coords.name} (${airData.error_detail || 'provider unreachable'}). No fabricated AQI is shown.`;
      condHi = `${coords.name} के लिए लाइव वायु गुणवत्ता डेटा वर्तमान में उपलब्ध नहीं है। कोई अनुमानित संख्या नहीं दिखाई जा रही है।`;
      domEn = 'Dominant pollutant cannot be determined while live telemetry is unavailable.';
      domHi = 'लाइव डेटा उपलब्ध न होने के कारण मुख्य प्रदूषक ज्ञात नहीं है।';
      optWindowEn = 'Check local visibility; prefer midday hours (12:30 PM - 3:30 PM) when clear';
      optWindowHi = 'स्थानीय दृश्यता जांचें; साफ मौसम में दोपहर 12:30 से 3:30 बजे का समय चुनें';
      windowRationaleEn = 'Precautionary solar convective window used when live telemetry is offline.';
      famEn = 'Sensitive groups (infants, asthmatics, seniors) should avoid visible smoke or heavy roadside traffic.';
      famHi = 'शिशुओं, बुजुर्गों और दमा रोगियों को दिखने वाले धुएं और भारी ट्रैफिक से बचना चाहिए।';
    } else {
      const metEn = tempC !== null && windKmh !== null ? ` Temperature is ${tempC}°C with wind speed of ${windKmh} km/h.` : '';
      const metHi = tempC !== null && windKmh !== null ? ` तापमान ${tempC}°C और हवा की गति ${windKmh} किमी/घंटा है।` : '';
      condEn = `In ${coords.name}, current CPCB NAQI is ${aqi} (${category}, ${airData.observation_type}).${metEn}`;
      condHi = `${coords.name} में वर्तमान वायु गुणवत्ता सूचकांक (AQI) ${aqi} है, जो '${categoryHi}' श्रेणी में है।${metHi}`;
      domEn = `Primary atmospheric pollutant is ${dominant}, capable of penetrating deep into alveolar lung tissues.`;
      domHi = `हवा में प्रमुख हानिकारक प्रदूषक ${dominant} है, जो सांस के माध्यम से फेफड़ों में गहराई तक पहुंच सकता है।`;

      if (aqi > 250) {
        optWindowEn = 'Avoid all outdoor workouts today; exercise indoors.';
        optWindowHi = 'आज बाहर किसी भी तरह की कसरत से बचें; घर के अंदर ही योग करें।';
        windowRationaleEn = 'Atmospheric boundary layer is low and vehicular particulate emissions remain trapped near the surface.';
      } else {
        optWindowEn = '1:00 PM to 3:45 PM';
        optWindowHi = 'दोपहर 1:00 बजे से 3:45 बजे के बीच';
        windowRationaleEn = 'Peak midday solar convection lifts ground-level smog, offering the cleanest surface breathing air of the day.';
      }

      if (aqi > 200) {
        famEn = 'High-risk groups—infants, asthmatics, and seniors—should remain indoors and wear authentic N95 respirators if traveling.';
        famHi = 'शिशुओं, बुजुर्गों और दमा रोगियों को घर के अंदर रहना चाहिए और बाहर जाने पर प्रमाणित N95 मास्क पहनना चाहिए।';
      } else {
        famEn = 'Healthy adults can carry on standard daytime activities. Sensitive individuals should avoid early morning cardio near traffic.';
        famHi = 'स्वस्थ वयस्क सामान्य दिनचर्या जारी रख सकते हैं। संवेदनशील लोग सुबह भारी ट्रैफिक वाले इलाकों में टहलने से बचें।';
      }
    }

    const ventEn = 'Keep home windows shut during morning rush hours. Cross-ventilate briefly between 1:00 PM and 3:30 PM if outdoor air is clear. Use wet mopping instead of broom sweeping.';
    const ventHi = 'सुबह के ट्रैफिक समय खिड़कियां बंद रखें। दोपहर 1:00 से 3:30 के बीच साफ हवा होने पर ही वेंटिलेशन करें और झाड़ू के बजाय गीला पोछा लगाएं।';
    const actEn = 'Prefer metro, e-bus, or shared transit where practical, and avoid any open burning of leaves or waste.';
    const actHi = 'संभव हो तो मेट्रो, ई-बस या साझा वाहन चुनें और सूखे पत्ते या कचरा बिल्कुल न जलाएं।';

    const isHi = language === 'hi';
    res.json({
      status: isAvailable ? 'ok' : 'unavailable',
      city: coords.name,
      generated_at: utcNowIso(),
      aqi,
      category,
      category_hi: categoryHi,
      color,
      dominant_pollutant: dominant,
      provenance: airData.provenance,
      components: {
        current_conditions: isHi ? condHi : condEn,
        dominant_pollutant_concern: isHi ? domHi : domEn,
        outdoor_activity_window: isHi ? `${optWindowHi}।` : `${optWindowEn}. ${windowRationaleEn}`,
        family_precautions: isHi ? famHi : famEn,
        indoor_ventilation_guidance: isHi ? ventHi : ventEn,
        sustainable_action: isHi ? actHi : actEn,
      },
      spoken_briefing_en: formatSpeechFriendlyText(
        `Here is your PRANVYRA Clean-Air Briefing for ${coords.name}. ${condEn} ${domEn} Outdoor guidance: ${optWindowEn}. ${famEn} For your home: ${ventEn} Clean habit: ${actEn}`,
        'en'
      ),
      spoken_briefing_hi: formatSpeechFriendlyText(
        `नमस्ते! ${coords.name} के लिए प्राणवीरा क्लीन-एयर दैनिक ब्रीफिंग। ${condHi} ${domHi} बाहरी गतिविधि सलाह: ${optWindowHi}। ${famHi} घर की सुरक्षा के लिए: ${ventHi} हरित कदम: ${actHi}`,
        'hi'
      ),
      optimal_activity_window: optWindowEn,
      optimal_activity_window_hi: optWindowHi,
    });
  } catch (err) {
    if (err instanceof LocationResolutionError) {
      res.status(404).json({ detail: err.message });
      return;
    }
    res.status(422).json({ detail: err instanceof Error ? err.message : 'Briefing error' });
  }
});

airAndWeatherRouter.post('/api/voice/tool', async (req, res) => {
  const payload = req.body || {};
  const validTools = [
    'get_air_quality',
    'get_weather',
    'get_forecast',
    'assess_indoor_air',
    'calculate_green_impact',
    'generate_daily_routine',
    'generate_community_advisory',
    'get_family_profile',
  ];
  if (!validTools.includes(payload.tool_name)) {
    res.status(400).json({ detail: `Unknown tool '${payload.tool_name}'. Must be one of ${validTools.join(', ')}` });
    return;
  }
  const result = await executeToolInternally(
    payload.tool_name,
    payload.arguments || {},
    payload.context || {}
  );
  res.json({ status: 'success', tool_name: payload.tool_name, result });
});

airAndWeatherRouter.post('/api/voice/greeting', (req, res) => {
  try {
    const payload = req.body || {};
    const data = generatePersonalizedGreeting(payload.preferred_name, payload.language || 'en');
    res.json(data);
  } catch (err) {
    res.status(422).json({ detail: err instanceof Error ? err.message : 'Invalid greeting request' });
  }
});

// ---------- ROUTING ----------
airAndWeatherRouter.post('/api/routing/compare', (req, res) => {
  const payload = req.body || {};
  const origin = String(payload.origin || '').trim();
  const destination = String(payload.destination || '').trim();
  if (!origin || !destination) {
    res.status(422).json({ detail: 'Origin and destination are required.' });
    return;
  }
  res.json({
    origin,
    destination,
    departure_time: payload.departure_time || 'Now',
    travel_mode: String(payload.travel_mode || 'WALKING').toUpperCase().trim() || 'WALKING',
    routes: [],
    recommended_route_id: null,
    comparison_methodology:
      'AirSafe concentration-time exposure comparison (C * t in ug*h/m3) requires verified route geometry (OSRM/Maps) and spatially matched live roadside/CAAQMS pollutant telemetry.',
    limitations_disclosure:
      'Insufficient environmental coverage: real-time road-network routing and per-waypoint live station measurements are not connected for this corridor. Exposure comparison is deferred to avoid fabricating route pollution values or coverage percentages.',
    has_sufficient_coverage: false,
  });
});
