import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeIndianNaqi, getAqiCategoryBilingual } from '../services/cpcbAqi.ts';
import { buildFamilyAirTwin } from '../services/familyTwin.ts';
import {
  classifyIndoorInputSource,
  evaluateRoomReading,
  validateIndoorReadingInput,
} from '../services/indoorEvaluator.ts';
import {
  buildExpertDynamicResponse,
  validateCopilotGroundedOutput,
} from '../services/geminiService.ts';
import {
  buildMapStationsPayload,
  isValidStationCoordinate,
} from '../services/openaq.ts';
import { sanitizeGoogleMapId } from '../routes/airAndWeather.ts';

describe('CPCB NAQI Calculation & Bilingual Categorization', () => {
  it('computes accurate CPCB NAQI and dominant pollutant across breakpoints', () => {
    const good = computeIndianNaqi({ pm25: 24, pm10: 40, no2: 20 });
    assert.equal(good.is_valid, true);
    assert.equal(good.category, 'Good');
    assert.equal(good.category_hi, 'अच्छा');
    assert.ok(good.aqi !== null && good.aqi <= 50);

    const poor = computeIndianNaqi({ pm25: 105, pm10: 140, no2: 45 });
    assert.equal(poor.is_valid, true);
    assert.equal(poor.category, 'Poor');
    assert.equal(poor.dominant_pollutant, 'PM25');
    assert.ok(poor.aqi !== null && poor.aqi >= 201 && poor.aqi <= 300);

    const severe = computeIndianNaqi({ pm25: 320, pm10: 450 });
    assert.equal(severe.category, 'Severe');
    assert.ok(severe.aqi !== null && severe.aqi >= 401);
  });

  it('marks NAQI unavailable when both PM2.5 and PM10 are missing', () => {
    const res = computeIndianNaqi({ no2: 42, so2: 12, o3: 35 });
    assert.equal(res.is_valid, false);
    assert.equal(res.aqi, null);
    assert.equal(res.category, 'Data Unavailable');
  });

  it('handles null AQI cleanly in getAqiCategoryBilingual', () => {
    const [catEn, catHi] = getAqiCategoryBilingual(null);
    assert.equal(catEn, 'Data Unavailable');
    assert.equal(catHi, 'डेटा अनुपलब्ध');
  });
});

describe('Family Air Twin & Exposure Impact Simulator', () => {
  it('computes before-and-after exposure and full EvidenceRecord metadata with hourly PM2.5', () => {
    const twin = buildFamilyAirTwin({
      city: 'Delhi',
      aqi: 245,
      pm25: 104,
      dominant_pollutant: 'PM2.5',
      observation_timestamp: '2026-11-25 08:00 IST',
      observation_type: 'modelled',
      source_attribution: 'Open-Meteo Atmospheric Chemistry (CAMS/Global)',
      hourly_trends: [
        { timestamp: '2026-11-25T06:00', hour_label: '06:00', pm25: 120, aqi: 295 },
        { timestamp: '2026-11-25T07:00', hour_label: '07:00', pm25: 115, aqi: 280 },
        { timestamp: '2026-11-25T08:00', hour_label: '08:00', pm25: 110, aqi: 265 },
        { timestamp: '2026-11-25T12:00', hour_label: '12:00', pm25: 72, aqi: 140 },
        { timestamp: '2026-11-25T13:00', hour_label: '13:00', pm25: 68, aqi: 128 },
        { timestamp: '2026-11-25T14:00', hour_label: '14:00', pm25: 65, aqi: 118 },
      ],
      weather: { temperature_c: 22, relative_humidity: 58, wind_speed_kmh: 6 },
      profile: {
        school_children: true,
        senior_citizens: true,
        commute_mode: 'two_wheeler',
        commute_duration_mins: 45,
        outdoor_exercise_time: 'early_morning',
        exercise_duration_mins: 40,
        cooking_style: 'lpg_no_exhaust',
        incense_or_coils: true,
        ventilation_habits: 'morning_ventilation',
        budget_preference: 'under_500',
      },
    });

    assert.equal(twin.city, 'Delhi');
    assert.ok(twin.routine_comparison.length >= 4);

    for (const slot of twin.routine_comparison) {
      assert.ok(slot.evidence_record.rule_id.length > 0);
      assert.ok(slot.evidence_record.data_source.length > 0);
      assert.ok(slot.evidence_record.calculation_assumptions.length > 0);
      assert.ok(slot.evidence_record.reason.length > 0);
      assert.ok(slot.evidence_record.limitations.length > 0);
    }

    const impact = twin.impact_comparison as Record<string, unknown>;
    assert.equal(impact.calculation_status, 'COMPUTED');
    assert.equal(impact.data_basis, 'LIVE_HOURLY_FORECAST_PM25');
    assert.ok(
      Number(impact.recommended_daily_exposure_ug_h_m3) < Number(impact.current_daily_exposure_ug_h_m3),
      'Recommended exposure should be lower than current routine exposure'
    );
    assert.ok(Number(impact.delta_percent) > 0);
  });

  it('returns INSUFFICIENT_DATA and never fabricates numbers when PM2.5 is null', () => {
    const twin = buildFamilyAirTwin({
      city: 'Bhubaneswar',
      aqi: null,
      pm25: null,
      observation_type: 'unavailable',
      profile: {
        commute_mode: 'two_wheeler',
        commute_duration_mins: 30,
        outdoor_exercise_time: 'early_morning',
        exercise_duration_mins: 30,
        budget_preference: 'zero',
      },
    });

    const impact = twin.impact_comparison as Record<string, unknown>;
    assert.equal(impact.calculation_status, 'INSUFFICIENT_DATA');
    assert.equal(impact.current_daily_exposure_ug_h_m3, null);
    assert.equal(impact.recommended_daily_exposure_ug_h_m3, null);
    assert.equal(impact.delta_percent, null);
    assert.equal(twin.data_classification, 'UNAVAILABLE');
  });
});

describe('Indoor Air Audit Validation & Source Classification', () => {
  it('rejects out-of-range indoor sensor values cleanly', () => {
    const errors = validateIndoorReadingInput({
      room_id: 'bedroom_1',
      room_name: 'Bedroom',
      pm25_ugm3: -15,
      relative_humidity_pct: 145,
      co2_ppm: 120,
    });
    assert.equal(errors.length, 3);
  });

  it('classifies unmeasured rooms as UNKNOWN without fabricating readings', () => {
    const result = evaluateRoomReading({
      room_id: 'living_1',
      room_name: 'Living Room',
      source: 'MANUAL_ENTRY',
    });
    assert.equal(result.overall_status, 'UNKNOWN');
    assert.equal(result.input_classification, 'USER_INPUT');
    assert.equal(result.evidence_record.confidence, 'INSUFFICIENT_DATA');
    assert.equal(result.evidence_record.data_classification, 'UNAVAILABLE');
  });

  it('distinguishes physical sensor telemetry from manual user input', () => {
    const sensorClass = classifyIndoorInputSource('HTTP_JSON_SENSOR');
    const manualClass = classifyIndoorInputSource('MANUAL_ENTRY');
    const qualClass = classifyIndoorInputSource('USER_REPORTED_ESTIMATE');

    assert.equal(sensorClass.code, 'MEASURED_SENSOR');
    assert.equal(manualClass.code, 'USER_INPUT');
    assert.equal(qualClass.code, 'QUALITATIVE');

    const evalRes = evaluateRoomReading({
      room_id: 'kitchen_1',
      room_name: 'Kitchen',
      pm25_ugm3: 88,
      co2_ppm: 1150,
      source: 'HTTP_JSON_SENSOR',
      sensor_model: 'AirGradient ONE',
    });
    assert.equal(evalRes.overall_status, 'RED');
    assert.equal(evalRes.input_classification, 'MEASURED_SENSOR');
    assert.equal(evalRes.evidence_record.data_classification, 'MEASURED');
    assert.equal(evalRes.evidence_record.confidence, 'HIGH');
    assert.equal(evalRes.evidence_record.pollutant_value, 1150);
  });
});

describe('Gemini Copilot Grounding Validator & Deterministic Fallback', () => {
  it('blocks clinical medical diagnosis claims', () => {
    const check = validateCopilotGroundedOutput(
      {
        summary: 'We can diagnose asthma based on your AQI.',
        recommendations: ['Stop taking your inhaler immediately.'],
        explanation: 'Medical diagnosis provided.',
      },
      180
    );
    assert.equal(check.valid, false);
  });

  it('blocks fabricated numeric AQI when verified telemetry is unavailable', () => {
    const check = validateCopilotGroundedOutput(
      {
        summary: 'Current AQI is 195 in your city today.',
        recommendations: ['Wear an N95 mask outdoors.'],
        explanation: 'High particulates observed.',
      },
      null
    );
    assert.equal(check.valid, false);
  });

  it('blocks inaccurate measured-CPCB claims over modelled data', () => {
    const check = validateCopilotGroundedOutput(
      {
        summary: 'PM2.5 was measured directly by CPCB station near your house.',
        recommendations: ['Close windows during morning smog.'],
        explanation: 'Verified ground reading.',
      },
      142
    );
    assert.equal(check.valid, false);
  });

  it('accepts properly grounded structured responses and runs deterministic fallback with cited rules', () => {
    const validCheck = validateCopilotGroundedOutput(
      {
        summary: 'Modelled CPCB NAQI is 165 (Moderate) in Pune based on Open-Meteo atmospheric data.',
        recommendations: ['Shift outdoor walk to midday 12:30–15:00 when boundary layer mixing peaks.'],
        explanation: 'Rule RULE_TWIN_EX_WINDOW_OPT_V1 recommends midday scheduling to reduce inhaled particulate load.',
      },
      165
    );
    assert.equal(validCheck.valid, true);

    const fallback = buildExpertDynamicResponse(
      'Explain why my Family Air Twin recommends midday ventilation',
      'en',
      {
        location: 'Pune',
        aqi: 165,
        evidence_rules: [
          {
            rule_id: 'RULE_TWIN_VENT_SOLAR_MIXING_V1',
            title: 'Home Window Ventilation Timing',
            reason: 'Midday solar dispersion lowers surface PM2.5.',
          },
        ],
      },
      {
        get_air_quality: {
          aqi: 165,
          category: 'Moderate',
          dominant_pollutant: 'PM2.5',
          location: 'Pune',
          observation_type: 'modelled',
          provenance: 'Open-Meteo Atmospheric Chemistry (Modelled)',
        },
      }
    );

    assert.equal(fallback.engine_mode, 'deterministic_fallback');
    assert.deepEqual(fallback.cited_rule_ids, ['RULE_TWIN_VENT_SOLAR_MIXING_V1']);
    assert.ok(fallback.recommendations.length > 0);
  });
});

describe('Google Maps Station Telemetry & Coordinate Validation', () => {
  it('validates real coordinates and rejects invalid, NaN, out-of-range, and Null Island coordinates', () => {
    assert.equal(isValidStationCoordinate(20.2961, 85.8245), true);
    assert.equal(isValidStationCoordinate(28.6139, 77.209), true);
    assert.equal(isValidStationCoordinate(0, 0), false);
    assert.equal(isValidStationCoordinate(95, 77.2), false);
    assert.equal(isValidStationCoordinate(28.6, 190), false);
    assert.equal(isValidStationCoordinate(Number.NaN, 85.8), false);
    assert.equal(isValidStationCoordinate(null, 85.8), false);
  });

  it('rejects invalid station candidates and never fabricates live AQI for reference registry stations', () => {
    const payload = buildMapStationsPayload({
      cityName: 'Bhubaneswar',
      stateName: 'Odisha',
      lat: 20.2961,
      lon: 85.8245,
      cityTelemetry: {
        status: 'ok',
        aqi: 118,
        category: 'Moderate',
        category_hi: 'मध्यम',
        pollutants: { pm25: 48.2, pm10: 76.5, no2: 18.1, so2: 7.4, co: 0.6, o3: 41.0 },
        source: 'Open-Meteo Atmospheric Chemistry (CAMS/Global)',
        observation_timestamp: '2026-11-25T08:00:00Z',
        freshness_status: 'fresh',
        observation_type: 'modelled',
      },
      extraCandidates: [
        {
          station_id: 'BAD_COORDS_1',
          station_name: 'Corrupt Station',
          latitude: 142.5,
          longitude: 85.8,
          aqi: 99,
        },
        {
          station_id: 'NULL_ISLAND',
          station_name: 'Zero Station',
          latitude: 0,
          longitude: 0,
          aqi: 50,
        },
      ],
    });

    assert.equal(payload.rejected_invalid_count, 2);
    assert.ok(payload.stations.length >= 5);

    const modelStation = payload.stations.find((s) => s.is_regional_model);
    assert.ok(modelStation);
    assert.equal(modelStation.data_classification, 'MODELLED');
    assert.equal(modelStation.data_status, 'available');
    assert.equal(modelStation.aqi, 118);

    const registryStations = payload.stations.filter(
      (s) => s.data_classification === 'REFERENCE_REGISTRY'
    );
    assert.ok(registryStations.length >= 4);
    for (const st of registryStations) {
      assert.equal(st.aqi, null);
      assert.equal(st.data_status, 'metadata_only');
      assert.equal(st.pollutants.pm25, null);
      assert.equal(st.measured_at, null);
    }
  });

  it('marks regional station unavailable cleanly when upstream telemetry fails', () => {
    const payload = buildMapStationsPayload({
      cityName: 'Delhi',
      stateName: 'Delhi',
      lat: 28.6139,
      lon: 77.209,
      cityTelemetry: {
        status: 'unavailable',
        aqi: null,
        category: 'Data Unavailable',
        pollutants: { pm25: null, pm10: null, no2: null, so2: null, co: null, o3: null },
        source: 'Unavailable',
        observation_timestamp: null,
        freshness_status: 'unavailable',
        observation_type: 'unavailable',
      },
    });

    assert.equal(payload.status, 'unavailable');
    const modelStation = payload.stations.find((s) => s.is_regional_model);
    assert.ok(modelStation);
    assert.equal(modelStation.aqi, null);
    assert.equal(modelStation.data_status, 'unavailable');
    assert.equal(modelStation.data_classification, 'UNAVAILABLE');
  });

  it('sanitizes Google Maps Map ID so an API key or placeholder is never passed as mapId', () => {
    const fakeKey = 'AIzaSyTestFakeKey12345678901234567890';
    assert.equal(sanitizeGoogleMapId(fakeKey, fakeKey), 'DEMO_MAP_ID');
    assert.equal(sanitizeGoogleMapId('AIzaSyDifferentKeyValue12345678', ''), 'DEMO_MAP_ID');
    assert.equal(sanitizeGoogleMapId('your_map_id_here', fakeKey), 'DEMO_MAP_ID');
    assert.equal(sanitizeGoogleMapId('   ', fakeKey), 'DEMO_MAP_ID');
    assert.equal(sanitizeGoogleMapId('8e0a97af9386fef', fakeKey), '8e0a97af9386fef');
  });
});

