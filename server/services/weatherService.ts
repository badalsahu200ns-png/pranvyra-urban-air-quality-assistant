import { utcNowIso, validateCoordinates } from './provenance.ts';

const WEATHER_CACHE = new Map<string, { ts: number; data: Record<string, unknown> }>();
const CACHE_TTL_MS = 15 * 60 * 1000;

export const WMO_WEATHER_CODES: Record<number, [string, string]> = {
  0: ['Clear Sky', 'साफ आसमान'],
  1: ['Mainly Clear', 'मुख्यतः साफ'],
  2: ['Partly Cloudy', 'आंशिक रूप से बादल'],
  3: ['Overcast', 'घने बादल'],
  45: ['Fog', 'कोहरा'],
  48: ['Depositing Rime Fog', 'घना कोहरा'],
  51: ['Light Drizzle', 'हल्की बूंदाबांदी'],
  53: ['Moderate Drizzle', 'मध्यम बूंदाबांदी'],
  55: ['Dense Drizzle', 'तेज बूंदाबांदी'],
  61: ['Slight Rain', 'हल्की बारिश'],
  63: ['Moderate Rain', 'मध्यम बारिश'],
  65: ['Heavy Rain', 'भारी बारिश'],
  71: ['Slight Snow', 'हल्की बर्फबारी'],
  73: ['Moderate Snow', 'मध्यम बर्फबारी'],
  75: ['Heavy Snow', 'भारी बर्फबारी'],
  80: ['Slight Rain Showers', 'हल्की बौछारें'],
  81: ['Moderate Rain Showers', 'मध्यम बौछारें'],
  82: ['Violent Rain Showers', 'तेज बौछारें'],
  95: ['Thunderstorm', 'गरज के साथ तूफान'],
  96: ['Thunderstorm with Hail', 'ओलावृष्टि के साथ तूफान'],
  99: ['Severe Thunderstorm with Hail', 'भारी ओलावृष्टि के साथ तूफान'],
};

export function getWeatherConditionText(code: number): [string, string] {
  return WMO_WEATHER_CODES[code] || ['Partly Cloudy', 'आंशिक रूप से बादल'];
}

export function explainWeatherAirQualityInteraction(
  tempC: number,
  windKmh: number,
  humidity: number,
  rainProb: number
) {
  const enPoints: string[] = [];
  const hiPoints: string[] = [];
  let dispersionPotential: string;
  let inversionRisk: string;

  if (windKmh < 7.0) {
    dispersionPotential = 'Poor';
    enPoints.push(
      'Light wind velocity (<7 km/h) creates stagnant boundary conditions, hindering surface pollutant dispersion.'
    );
    hiPoints.push(
      'हवा की गति धीमी (<7 किमी/घंटा) होने से प्रदूषक जमीन के करीब जमा रहते हैं और प्राकृतिक फैलाव नहीं हो पाता।'
    );
  } else if (windKmh > 15.0) {
    dispersionPotential = 'High';
    enPoints.push(
      `Moderate surface wind (${windKmh.toFixed(1)} km/h) aids horizontal particulate ventilation and dilutes local vehicle exhaust plumes.`
    );
    hiPoints.push(
      `सक्रिय सतही हवा (${windKmh.toFixed(1)} किमी/घंटा) प्रदूषक कणों को बहाकर वायु को अपेक्षाकृत तेजी से साफ करने में मदद करती है।`
    );
  } else {
    dispersionPotential = 'Moderate';
    enPoints.push(
      `Gentle wind speed (${windKmh.toFixed(1)} km/h) maintains moderate regional atmospheric transport.`
    );
    hiPoints.push(
      `सामान्य हवा गति (${windKmh.toFixed(1)} किमी/घंटा) मध्यम स्तर का वायु प्रवाह बनाए रखती है।`
    );
  }

  if (tempC < 20.0) {
    inversionRisk = windKmh < 7.0 ? 'High' : 'Moderate';
    enPoints.push(
      'Cooler temperatures promote shallow nocturnal boundary layer inversion, which can trap early morning smoke close to ground level.'
    );
    hiPoints.push(
      "कम तापमान के कारण सुबह 'तापमान व्युत्क्रमण' (Inversion) होता है, जिससे धुआं और धूल जमीन की निचली सतह पर फंस जाते हैं।"
    );
  } else if (tempC > 35.0) {
    inversionRisk = 'Low';
    enPoints.push(
      'High ambient temperatures stimulate strong vertical thermal convection, lifting ground particulate matter but accelerating photochemical ground-level ozone formation.'
    );
    hiPoints.push(
      'अत्यधिक तापमान से धूल ऊपर उठती है, लेकिन धूप की तेजी से जमीन पर ओजोन (Ground-level Ozone) की मात्रा बढ़ सकती है।'
    );
  } else {
    inversionRisk = 'Low';
    enPoints.push(
      'Daytime solar insolation supports steady convective mixing height, reducing immediate breathing-zone stagnation.'
    );
    hiPoints.push(
      'दिन की धूप से हवा गर्म होकर ऊपर उठती है, जिससे सांस लेने के स्तर पर प्रदूषण का ठहराव कम होता है।'
    );
  }

  let rainWashout = 'Minimal';
  if (rainProb > 40) {
    rainWashout = `Likely (${rainProb}%)`;
    enPoints.push(
      `Elevated rain probability (${rainProb}%) may induce wet scavenging of coarse particles (PM10), though fine aerosol PM2.5 requires prolonged precipitation for significant washout.`
    );
    hiPoints.push(
      `बारिश की संभावना (${rainProb}%) धूल के मोटे कणों को दबा सकती है, हालांकि PM2.5 जैसे बारीक कणों को साफ करने के लिए निरंतर वर्षा की आवश्यकता होती है।`
    );
  }

  let humidityImpact: string;
  if (humidity > 70.0) {
    humidityImpact = `High relative humidity (${Math.round(humidity)}%) can enhance hygroscopic haze growth.`;
    enPoints.push(
      `High relative humidity (${Math.round(humidity)}%) can cause hygroscopic growth of fine particulate salts, increasing optical haze and respiratory tract irritation.`
    );
    hiPoints.push(
      `हवा में अत्यधिक नमी (${Math.round(humidity)}%) के कारण प्रदूषण के कण फूल जाते हैं, जिससे धुंध बढ़ती है और सांस में जलन हो सकती है।`
    );
  } else {
    humidityImpact = `Relative humidity (${Math.round(humidity)}%) is below hygroscopic haze amplification threshold.`;
  }

  return {
    en: enPoints.join(' '),
    hi: hiPoints.join(' '),
    dispersion_potential: dispersionPotential,
    inversion_risk: inversionRisk,
    rain_washout_effect: rainWashout,
    humidity_impact: humidityImpact,
  };
}

function unavailableWeatherResponse(cityName: string, lat: number, lon: number, reason: string) {
  return {
    status: 'unavailable',
    error_detail: reason,
    city: cityName,
    latitude: lat,
    longitude: lon,
    current: null,
    hourly_forecast: [],
    daily_forecast: [],
    interaction: null,
    weather_air_quality_interaction_en: `Weather dispersion analysis unavailable: ${reason}`,
    weather_air_quality_interaction_hi: 'मौसम डेटा उपलब्ध न होने के कारण वायु फैलाव विश्लेषण अनुपलब्ध है।',
    provider: 'Open-Meteo Weather Forecast API (Unavailable)',
    provenance: 'UNAVAILABLE (Open-Meteo Weather API unreachable)',
    observation_type: 'unavailable',
    timestamp: utcNowIso(),
    is_cached: false,
    is_live: false,
    units: {
      temperature: '°C',
      apparent_temperature: '°C',
      wind_speed: 'km/h',
      precipitation: 'mm',
      humidity: '%',
    },
  };
}

function formatHourlyTime(tStr: string): string {
  const m = tStr.match(/T(\d{2}):(\d{2})/);
  if (!m) return tStr.slice(-5);
  const h24 = Number(m[1]);
  const mins = m[2];
  const ampm = h24 >= 12 ? 'PM' : 'AM';
  const h12 = String(h24 % 12 || 12).padStart(2, '0');
  return `${h12}:${mins} ${ampm}`;
}

function formatDayLabel(dStr: string): string {
  const d = new Date(`${dStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dStr;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    timeZone: 'UTC',
  });
}

export async function fetchLiveWeatherIntelligence(
  lat: number,
  lon: number,
  cityName: string
): Promise<Record<string, unknown>> {
  const [coordsOk, coordErr] = validateCoordinates(lat, lon);
  if (!coordsOk) {
    return unavailableWeatherResponse(cityName, 0, 0, coordErr || 'Invalid coordinates.');
  }

  const cacheKey = `${lat.toFixed(2)}_${lon.toFixed(2)}_${cityName.toLowerCase().trim()}`;
  const now = Date.now();
  const cached = WEATHER_CACHE.get(cacheKey);
  if (cached && now - cached.ts < CACHE_TTL_MS) {
    return { ...cached.data, is_cached: true };
  }

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set(
    'current',
    'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m'
  );
  url.searchParams.set(
    'hourly',
    'temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,wind_speed_10m,relative_humidity_2m'
  );
  url.searchParams.set(
    'daily',
    'weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max'
  );
  url.searchParams.set('timezone', 'Asia/Kolkata');
  url.searchParams.set('forecast_days', '5');

  try {
    const resp = await fetch(url.toString(), { signal: AbortSignal.timeout(4500) });
    if (!resp.ok) {
      return unavailableWeatherResponse(cityName, lat, lon, `Open-Meteo returned HTTP ${resp.status}.`);
    }

    const data = (await resp.json()) as {
      current?: Record<string, unknown>;
      hourly?: Record<string, unknown[]>;
      daily?: Record<string, unknown[]>;
    };
    const cur = data.current || {};
    if (cur.temperature_2m === undefined || cur.temperature_2m === null) {
      return unavailableWeatherResponse(cityName, lat, lon, 'Open-Meteo returned empty current weather payload.');
    }

    const code = Number(cur.weather_code || 0);
    const [cEn, cHi] = getWeatherConditionText(code);

    const at = <T,>(arr: unknown[] | undefined, idx: number, fallback: T): T => {
      if (!arr || idx >= arr.length || arr[idx] === null || arr[idx] === undefined) return fallback;
      return arr[idx] as T;
    };

    const liveHourly = data.hourly || {};
    const hourlyForecast: Array<Record<string, unknown>> = [];
    const hTimes = ((liveHourly.time as string[]) || []).slice(0, 24);
    for (let i = 0; i < hTimes.length; i++) {
      const tStr = hTimes[i];
      const hCode = Number(at(liveHourly.weather_code, i, 0));
      const [hCEn] = getWeatherConditionText(hCode);
      hourlyForecast.push({
        time: tStr,
        hour_label: formatHourlyTime(tStr),
        temperature_c: Number(at(liveHourly.temperature_2m, i, cur.temperature_2m)),
        apparent_temperature_c: Number(
          at(liveHourly.apparent_temperature, i, cur.apparent_temperature ?? cur.temperature_2m)
        ),
        precipitation_probability: Math.round(Number(at(liveHourly.precipitation_probability, i, 0))),
        precipitation_mm: Number(at(liveHourly.precipitation, i, 0)),
        weather_code: hCode,
        weather_condition: hCEn,
        wind_speed_kmh: Number(at(liveHourly.wind_speed_10m, i, 0)),
        relative_humidity: Number(at(liveHourly.relative_humidity_2m, i, 0)),
      });
    }

    const liveDaily = data.daily || {};
    const dailyOutlook: Array<Record<string, unknown>> = [];
    const dTimes = ((liveDaily.time as string[]) || []).slice(0, 5);
    for (let i = 0; i < dTimes.length; i++) {
      const dStr = dTimes[i];
      const dCode = Number(at(liveDaily.weather_code, i, 0));
      const [dCEn, dCHi] = getWeatherConditionText(dCode);
      const srRaw = String(at(liveDaily.sunrise, i, ''));
      const ssRaw = String(at(liveDaily.sunset, i, ''));
      dailyOutlook.push({
        date: dStr,
        day_label: formatDayLabel(dStr),
        temp_max_c: Number(at(liveDaily.temperature_2m_max, i, cur.temperature_2m)),
        temp_min_c: Number(at(liveDaily.temperature_2m_min, i, cur.temperature_2m)),
        precipitation_probability_max: Math.round(Number(at(liveDaily.precipitation_probability_max, i, 0))),
        precipitation_sum_mm: Number(at(liveDaily.precipitation_sum, i, 0)),
        weather_code: dCode,
        weather_condition: dCEn,
        weather_condition_hi: dCHi,
        wind_speed_max_kmh: Number(at(liveDaily.wind_speed_10m_max, i, 0)),
        sunrise: srRaw.includes('T') ? srRaw.split('T')[1].slice(0, 5) : '06:00',
        sunset: ssRaw.includes('T') ? ssRaw.split('T')[1].slice(0, 5) : '17:30',
      });
    }

    const tempMin = dailyOutlook.length ? Number(dailyOutlook[0].temp_min_c) : Number(cur.temperature_2m);
    const tempMax = dailyOutlook.length ? Number(dailyOutlook[0].temp_max_c) : Number(cur.temperature_2m);
    const sunrise = dailyOutlook.length ? String(dailyOutlook[0].sunrise) : '--:--';
    const sunset = dailyOutlook.length ? String(dailyOutlook[0].sunset) : '--:--';
    const precipProb = hourlyForecast.length
      ? Number(hourlyForecast[0].precipitation_probability)
      : dailyOutlook.length
      ? Number(dailyOutlook[0].precipitation_probability_max)
      : 0;

    const currentWeather = {
      temperature_c: Number(cur.temperature_2m),
      apparent_temperature_c: Number(cur.apparent_temperature ?? cur.temperature_2m),
      relative_humidity: Number(cur.relative_humidity_2m ?? 0),
      wind_speed_kmh: Number(cur.wind_speed_10m ?? 0),
      wind_direction_deg: Number(cur.wind_direction_10m ?? 0),
      weather_code: code,
      weather_condition: cEn,
      weather_condition_hi: cHi,
      precipitation_mm: Number(cur.precipitation ?? 0),
      precipitation_probability: precipProb,
      temp_min_c: tempMin,
      temp_max_c: tempMax,
      sunrise,
      sunset,
      uv_index: null,
      last_updated: (cur.time as string) || utcNowIso(),
    };

    const interaction = explainWeatherAirQualityInteraction(
      currentWeather.temperature_c,
      currentWeather.wind_speed_kmh,
      currentWeather.relative_humidity,
      currentWeather.precipitation_probability
    );

    const result = {
      status: 'ok',
      error_detail: null,
      city: cityName,
      latitude: lat,
      longitude: lon,
      current: currentWeather,
      hourly_forecast: hourlyForecast,
      daily_forecast: dailyOutlook,
      interaction: {
        summary_en: interaction.en,
        summary_hi: interaction.hi,
        dispersion_potential: interaction.dispersion_potential,
        inversion_risk: interaction.inversion_risk,
        rain_washout_effect: interaction.rain_washout_effect,
        humidity_impact: interaction.humidity_impact,
      },
      weather_air_quality_interaction_en: interaction.en,
      weather_air_quality_interaction_hi: interaction.hi,
      provider: 'Open-Meteo High-Resolution Weather Forecast API',
      provenance: 'MODELLED (Numerical Weather Prediction ECMWF/ICON)',
      observation_type: 'modelled',
      timestamp: utcNowIso(),
      is_cached: false,
      is_live: true,
      units: {
        temperature: '°C',
        apparent_temperature: '°C',
        wind_speed: 'km/h',
        precipitation: 'mm',
        humidity: '%',
      },
    };

    WEATHER_CACHE.set(cacheKey, { ts: now, data: result });
    return result;
  } catch {
    return unavailableWeatherResponse(cityName, lat, lon, 'Open-Meteo Weather API unreachable or timed out.');
  }
}
