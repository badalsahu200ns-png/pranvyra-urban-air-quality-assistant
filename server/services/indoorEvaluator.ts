import { formatIstTimestamp } from './provenance.ts';

export interface IndoorSensorReadingInput {
  room_id: string;
  room_name: string;
  co2_ppm?: number | null;
  pm25_ugm3?: number | null;
  pm10_ugm3?: number | null;
  temperature_c?: number | null;
  relative_humidity_pct?: number | null;
  voc_index?: number | null;
  source?: string | null;
  sensor_model?: string | null;
  photo_observations?: string[] | null;
}

export function validateIndoorReadingInput(reading: IndoorSensorReadingInput): string[] {
  const errors: string[] = [];
  const check = (val: unknown, name: string, min: number, max: number) => {
    if (val === null || val === undefined || val === '') return;
    const num = Number(val);
    if (!Number.isFinite(num)) {
      errors.push(`${name} must be a valid finite number.`);
    } else if (num < min || num > max) {
      errors.push(`${name} (${num}) is outside plausible bounds [${min}, ${max}].`);
    }
  };
  check(reading.co2_ppm, 'CO2 (ppm)', 250, 10000);
  check(reading.pm25_ugm3, 'PM2.5 (µg/m³)', 0, 2000);
  check(reading.pm10_ugm3, 'PM10 (µg/m³)', 0, 5000);
  check(reading.temperature_c, 'Temperature (°C)', -10, 65);
  check(reading.relative_humidity_pct, 'Relative Humidity (%)', 0, 100);
  check(reading.voc_index, 'VOC Index', 0, 500);
  return errors;
}

export function classifyIndoorInputSource(source?: string | null): {
  code: 'MEASURED_SENSOR' | 'USER_INPUT' | 'QUALITATIVE';
  label: string;
} {
  const s = String(source || 'MANUAL_ENTRY').toUpperCase();
  if (s === 'CSV_UPLOAD' || s === 'HTTP_JSON_SENSOR') {
    return { code: 'MEASURED_SENSOR', label: 'Physical Sensor Telemetry (CSV / HTTP JSON)' };
  }
  if (s === 'USER_REPORTED_ESTIMATE') {
    return { code: 'QUALITATIVE', label: 'Qualitative / Visual Estimate (No Sensor)' };
  }
  return { code: 'USER_INPUT', label: 'Manual User-Entered Reading (Verify Sensor Calibration)' };
}

export function evaluateRoomReading(reading: IndoorSensorReadingInput) {
  const nowIst = formatIstTimestamp();
  const inputClass = classifyIndoorInputSource(reading.source);
  const evaluations: Array<Record<string, unknown>> = [];
  const whatWeFound: string[] = [];
  const likelySources: string[] = [];

  // 1. CO2
  if (reading.co2_ppm !== null && reading.co2_ppm !== undefined) {
    const val = Number(reading.co2_ppm);
    let status: string;
    let expEn: string;
    let expHi: string;
    let recEn: string;
    let recHi: string;
    if (val <= 800) {
      status = 'GREEN';
      expEn = `CO2 concentration (${val} ppm) is well within fresh-air dilution benchmarks.`;
      expHi = `कमरे में CO2 का स्तर (${val} ppm) बहुत अच्छा और सुरक्षित है।`;
      recEn = 'Current fresh-air exchange rate is sufficient. Continue standard routine.';
      recHi = 'हवा का संचार पर्याप्त है। सामान्य दिनचर्या जारी रखें।';
    } else if (val <= 1000) {
      status = 'YELLOW';
      expEn = `CO2 concentration (${val} ppm) reflects moderate bio-effluent accumulation.`;
      expHi = `कमरे में CO2 (${val} ppm) बढ़ रही है, जिससे हल्की सुस्ती आ सकती है।`;
      recEn = 'Crack a window or open internal doors for 10-15 minutes to dilute bio-effluents.';
      recHi = '10-15 मिनट के लिए खिड़की या अंदर का दरवाजा खोलें ताकि ताजी हवा आ सके।';
      whatWeFound.push(`Moderate CO2 accumulation (${val} ppm) indicating insufficient air exchange.`);
      likelySources.push('Occupant respiration in sealed room without active ventilation.');
    } else {
      status = 'RED';
      expEn = `Elevated CO2 (${val} ppm) impairs cognitive performance, focus, and causes drowsiness.`;
      expHi = `कमरे में CO2 का स्तर (${val} ppm) काफी अधिक है, जिससे सिरदर्द और थकान हो सकती है।`;
      recEn = 'Immediate ventilation required. Open cross-windows or turn on fresh air vent.';
      recHi = 'तुरंत खिड़कियां खोलें या वेंटिलेशन चालू करें।';
      whatWeFound.push(`High CO2 concentration (${val} ppm) exceeding ISHRAE threshold (1,000 ppm).`);
      likelySources.push('Multiple occupants in enclosed room with windows and doors completely shut.');
    }
    evaluations.push({
      parameter: 'co2_ppm',
      parameter_label: 'Carbon Dioxide (CO2)',
      reading: val,
      unit: 'ppm',
      status,
      threshold_reference: '<=800 ppm: Clean; 801-1000: Moderate; >1000: Poor',
      threshold_source: 'ISHRAE Standard 10001:2019 & NBC 2016 Part 8',
      explanation: expEn,
      explanation_hi: expHi,
      action_recommendation: recEn,
      action_recommendation_hi: recHi,
      confidence: reading.sensor_model ? 'High (Calibrated NDIR sensor reading)' : 'Moderate (Reported/Manual)',
      limitations: 'NDIR sensor accuracy depends on periodic outdoor fresh-air auto-baseline calibration.',
    });
  } else {
    evaluations.push({
      parameter: 'co2_ppm',
      parameter_label: 'Carbon Dioxide (CO2)',
      reading: null,
      unit: 'ppm',
      status: 'UNKNOWN',
      threshold_reference: '<=800 ppm: Clean; >1000: Poor',
      threshold_source: 'ISHRAE Standard 10001:2019',
      explanation: 'Unmeasured parameter. Carbon dioxide levels cannot be determined without physical sensor telemetry.',
      explanation_hi: 'CO2 का मापन नहीं किया गया है। बिना सेंसर डेटा के इसका स्तर अज्ञात है।',
      action_recommendation: 'Consider checking CO2 if occupants frequently experience afternoon drowsiness in this room.',
      action_recommendation_hi: 'यदि इस कमरे में सुस्ती महसूस होती है, तो वेंटिलेशन का ध्यान रखें।',
      confidence: 'N/A',
      limitations: 'Physical sensor required for numerical evaluation.',
    });
  }

  // 2. PM2.5
  if (reading.pm25_ugm3 !== null && reading.pm25_ugm3 !== undefined) {
    const val = Number(reading.pm25_ugm3);
    let status: string;
    let expEn: string;
    let expHi: string;
    let recEn: string;
    let recHi: string;
    if (val <= 30) {
      status = 'GREEN';
      expEn = `PM2.5 (${val} ug/m3) meets CPCB Good air quality standard.`;
      expHi = `कमरे में PM2.5 (${val} ug/m3) बहुत अच्छा और सुरक्षित है।`;
      recEn = 'Maintain clean indoor habits (wet mopping, closed windows during traffic hours).';
      recHi = 'गीला पोछा लगाने और ट्रैफिक के समय खिड़की बंद रखने का नियम जारी रखें।';
    } else if (val <= 60) {
      status = 'YELLOW';
      expEn = `PM2.5 (${val} ug/m3) is in CPCB Satisfactory range with minor particulate penetration.`;
      expHi = `PM2.5 (${val} ug/m3) संतोषजनक है, लेकिन कुछ धूल के कण मौजूद हैं।`;
      recEn = 'Run HEPA air purifier on medium, or inspect window frames for infiltration drafts.';
      recHi = 'एयर प्यूरीफायर चालू करें या खिड़कियों के गैप की जांच करें।';
      whatWeFound.push(`Mild particulate matter elevation (${val} ug/m3 PM2.5).`);
      likelySources.push('Street soot infiltration through window gaps or indoor dust resuspension.');
    } else {
      status = 'RED';
      expEn = `Elevated PM2.5 (${val} ug/m3) poses respiratory irritation and cardiovascular strain.`;
      expHi = `कमरे में PM2.5 (${val} ug/m3) काफी अधिक है, जिससे फेफड़ों पर दबाव पड़ता है।`;
      recEn = 'Engage mechanical HEPA filtration immediately. Cease any cooking or burning activities.';
      recHi = 'तुरंत HEPA प्यूरीफायर चालू करें और कमरे में किसी भी प्रकार का धुआं बंद करें।';
      whatWeFound.push(`Dangerous PM2.5 level (${val} ug/m3) exceeding CPCB safe threshold (60 ug/m3).`);
      likelySources.push('Direct outdoor smog infiltration, incense/coil combustion, or unventilated frying.');
    }
    evaluations.push({
      parameter: 'pm25_ugm3',
      parameter_label: 'Fine Particulate Matter (PM2.5)',
      reading: val,
      unit: 'ug/m3',
      status,
      threshold_reference: '<=30: Good; 31-60: Satisfactory; >60: Elevated',
      threshold_source: 'CPCB National Ambient Air Quality Standard (NAAQS)',
      explanation: expEn,
      explanation_hi: expHi,
      action_recommendation: recEn,
      action_recommendation_hi: recHi,
      confidence: reading.sensor_model ? 'High (Optical Laser Particle Counter)' : 'Moderate (Reported/Manual)',
      limitations: 'Low-cost optical sensors require correction for high relative humidity (>70%).',
    });
  } else {
    evaluations.push({
      parameter: 'pm25_ugm3',
      parameter_label: 'Fine Particulate Matter (PM2.5)',
      reading: null,
      unit: 'ug/m3',
      status: 'UNKNOWN',
      threshold_reference: '<=30 ug/m3: Good; >60 ug/m3: Elevated',
      threshold_source: 'CPCB NAAQS Standard',
      explanation: 'Unmeasured parameter. PM2.5 fine particle concentration is unknown.',
      explanation_hi: 'PM2.5 का मापन नहीं किया गया है।',
      action_recommendation: 'Wet mop floor surfaces and verify door seals to passively control particulate intrusion.',
      action_recommendation_hi: 'फर्श पर गीला पोछा लगाएं और दरवाजों के नीचे की सील ठीक रखें।',
      confidence: 'N/A',
      limitations: 'Physical laser particle sensor needed for measurement.',
    });
  }

  // 3. PM10
  if (reading.pm10_ugm3 !== null && reading.pm10_ugm3 !== undefined) {
    const val = Number(reading.pm10_ugm3);
    let status: string;
    let expEn: string;
    let expHi: string;
    let recEn: string;
    let recHi: string;
    if (val <= 50) {
      status = 'GREEN';
      expEn = `Coarse dust PM10 (${val} ug/m3) is well controlled.`;
      expHi = `मोटे धूल कण PM10 (${val} ug/m3) नियंत्रण में हैं।`;
      recEn = 'Continue regular cleaning practices.';
      recHi = 'नियमित सफाई जारी रखें।';
    } else if (val <= 100) {
      status = 'YELLOW';
      expEn = `PM10 (${val} ug/m3) shows noticeable coarse dust presence.`;
      expHi = `PM10 (${val} ug/m3) में धूल के कण मौजूद हैं।`;
      recEn = 'Damp-wipe shelves and window sills. Avoid dry broom sweeping.';
      recHi = 'गीले कपड़े से खिड़की और अलमारियों की धूल पोंछें। सूखी झाड़ू न लगाएं।';
      whatWeFound.push(`Moderate coarse dust level (${val} ug/m3 PM10).`);
      likelySources.push('Settled dust resuspended by foot traffic or road dust entry.');
    } else {
      status = 'RED';
      expEn = `High coarse particulate (${val} ug/m3) causing nasal congestion and eye irritation.`;
      expHi = `PM10 (${val} ug/m3) बहुत अधिक है, जिससे आंखों और गले में जलन हो सकती है।`;
      recEn = 'Wet-mop all surfaces. Inspect exterior door and window seals.';
      recHi = 'कमरे में तुरंत गीला पोछा लगाएं और खिड़कियों के गैप बंद करें।';
      whatWeFound.push(`Heavy coarse particulate accumulation (${val} ug/m3 PM10).`);
      likelySources.push('Unsealed street entry, construction dust nearby, or aggressive dry sweeping.');
    }
    evaluations.push({
      parameter: 'pm10_ugm3',
      parameter_label: 'Coarse Particulate Matter (PM10)',
      reading: val,
      unit: 'ug/m3',
      status,
      threshold_reference: '<=50: Good; 51-100: Satisfactory; >100: Elevated',
      threshold_source: 'CPCB NAAQS Standard',
      explanation: expEn,
      explanation_hi: expHi,
      action_recommendation: recEn,
      action_recommendation_hi: recHi,
      confidence: reading.sensor_model ? 'High' : 'Moderate',
      limitations: 'Coarse dust settles rapidly; readings near floor may be higher.',
    });
  } else {
    evaluations.push({
      parameter: 'pm10_ugm3',
      parameter_label: 'Coarse Particulate Matter (PM10)',
      reading: null,
      unit: 'ug/m3',
      status: 'UNKNOWN',
      threshold_reference: '<=50 ug/m3: Good',
      threshold_source: 'CPCB NAAQS Standard',
      explanation: 'Unmeasured parameter.',
      explanation_hi: 'PM10 का मापन नहीं किया गया है।',
      action_recommendation: 'Use wet mopping instead of dry brooms to prevent coarse dust resuspension.',
      action_recommendation_hi: 'सूखी झाड़ू के स्थान पर गीला पोछा उपयोग करें।',
      confidence: 'N/A',
      limitations: 'Sensor measurement not supplied.',
    });
  }

  // 4. Temperature
  if (reading.temperature_c !== null && reading.temperature_c !== undefined) {
    const val = Number(reading.temperature_c);
    let status: string;
    let expEn: string;
    let expHi: string;
    let recEn: string;
    let recHi: string;
    if (val >= 20 && val <= 26) {
      status = 'GREEN';
      expEn = `Indoor temperature (${val} deg C) is within optimal thermal comfort zone.`;
      expHi = `कमरे का तापमान (${val} °C) आरामदायक सीमा में है।`;
      recEn = 'Thermal conditions support natural metabolic comfort.';
      recHi = 'तापमान उपयुक्त है।';
    } else if ((val >= 16 && val < 20) || (val > 26 && val <= 30)) {
      status = 'YELLOW';
      expEn = `Temperature (${val} deg C) slightly deviates from thermal comfort standards.`;
      expHi = `तापमान (${val} °C) थोड़ा असुविधाजनक हो सकता है।`;
      recEn = 'Adjust fans, blinds, or cross-ventilation as appropriate.';
      recHi = 'पंखे या खिड़की के पर्दे से तापमान समायोजित करें।';
    } else {
      status = 'RED';
      expEn = `Temperature (${val} deg C) represents thermal discomfort and increased physiologic stress.`;
      expHi = `कमरे का तापमान (${val} °C) अत्यधिक है।`;
      recEn = 'Take active thermal moderation measures.';
      recHi = 'तापमान नियंत्रण के उपाय करें।';
    }
    evaluations.push({
      parameter: 'temperature_c',
      parameter_label: 'Temperature',
      reading: val,
      unit: 'deg C',
      status,
      threshold_reference: '20-26 deg C: Optimal Comfort',
      threshold_source: 'National Building Code (NBC) 2016 Part 8',
      explanation: expEn,
      explanation_hi: expHi,
      action_recommendation: recEn,
      action_recommendation_hi: recHi,
      confidence: 'High',
      limitations: 'Local temperature may vary near windows or sunlight patches.',
    });
  } else {
    evaluations.push({
      parameter: 'temperature_c',
      parameter_label: 'Temperature',
      reading: null,
      unit: 'deg C',
      status: 'UNKNOWN',
      threshold_reference: '20-26 deg C: Optimal',
      threshold_source: 'NBC 2016 Part 8',
      explanation: 'Unmeasured parameter.',
      explanation_hi: 'तापमान का मापन नहीं किया गया है।',
      action_recommendation: 'Maintain comfortable room temperature to support normal respiratory function.',
      action_recommendation_hi: 'कमरे का तापमान आरामदायक बनाए रखें।',
      confidence: 'N/A',
      limitations: 'Physical sensor reading not provided.',
    });
  }

  // 5. Relative Humidity
  if (reading.relative_humidity_pct !== null && reading.relative_humidity_pct !== undefined) {
    const val = Number(reading.relative_humidity_pct);
    let status: string;
    let expEn: string;
    let expHi: string;
    let recEn: string;
    let recHi: string;
    if (val >= 40 && val <= 60) {
      status = 'GREEN';
      expEn = `Relative humidity (${val}%) is in optimal range, suppressing both viral aerosol survival and mold growth.`;
      expHi = `सापेक्ष आर्द्रता (${val}%) बिल्कुल सही है, जिससे मोल्ड और वायरस नहीं पनपते।`;
      recEn = 'Maintain current moisture balance.';
      recHi = 'वर्तमान नमी स्तर बनाए रखें।';
    } else if ((val >= 30 && val < 40) || (val > 60 && val <= 70)) {
      status = 'YELLOW';
      expEn = `Relative humidity (${val}%) is borderline.`;
      expHi = `सापेक्ष आर्द्रता (${val}%) थोड़ी अधिक या कम है।`;
      recEn = 'If humid (>60%), increase airflow; if dry (<40%), place shallow water tray or indoor plants.';
      recHi = 'अधिक नमी में पंखा चलाएं, सूखी हवा में पानी का कटोरा रखें।';
    } else {
      status = 'RED';
      expEn = `Extreme humidity (${val}%): >70% promotes mold and dust mite proliferation; <30% dries bronchial mucus.`;
      expHi = `अत्यधिक नमी (${val}%) से फफूंद (मोल्ड) या गले में सूखापन बढ़ सकता है।`;
      recEn = 'Active humidity control needed (dehumidification or humidification).';
      recHi = 'नमी नियंत्रण के उपाय करें।';
      whatWeFound.push(`Extreme relative humidity (${val}%).`);
      likelySources.push('Stagnant moisture, unventilated bathroom, or dry atmospheric weather.');
    }
    evaluations.push({
      parameter: 'relative_humidity_pct',
      parameter_label: 'Relative Humidity',
      reading: val,
      unit: '%',
      status,
      threshold_reference: '40-60%: Optimal Healthy Zone',
      threshold_source: 'ASHRAE Standard 55 & ISHRAE Indoor Environment',
      explanation: expEn,
      explanation_hi: expHi,
      action_recommendation: recEn,
      action_recommendation_hi: recHi,
      confidence: 'High',
      limitations: 'Capacitive RH sensors can saturate in prolonged high-humidity bathrooms.',
    });
  } else {
    evaluations.push({
      parameter: 'relative_humidity_pct',
      parameter_label: 'Relative Humidity',
      reading: null,
      unit: '%',
      status: 'UNKNOWN',
      threshold_reference: '40-60%: Healthy Range',
      threshold_source: 'ASHRAE 55',
      explanation: 'Unmeasured parameter.',
      explanation_hi: 'नमी (Humidity) का मापन नहीं किया गया है।',
      action_recommendation: 'Ensure bathrooms are well vented to keep overall room humidity below 65%.',
      action_recommendation_hi: 'बाथरूम में एग्जॉस्ट चलाएं ताकि कमरे में सीलन न आए।',
      confidence: 'N/A',
      limitations: 'Physical sensor reading not provided.',
    });
  }

  // 6. VOC Index
  if (reading.voc_index !== null && reading.voc_index !== undefined) {
    const val = Number(reading.voc_index);
    let status: string;
    let expEn: string;
    let expHi: string;
    let recEn: string;
    let recHi: string;
    if (val <= 100) {
      status = 'GREEN';
      expEn = `VOC Index (${val}) reflects low chemical gas contamination.`;
      expHi = `रासायनिक वाष्प (VOC ${val}) सुरक्षित स्तर पर हैं।`;
      recEn = 'Keep chemical air fresheners and aerosol sprays out of this room.';
      recHi = 'केमिकल रूम फ्रेशनर या स्प्रे से बचें।';
    } else if (val <= 250) {
      status = 'YELLOW';
      expEn = `Elevated VOC Index (${val}) indicating chemical fumes or cleaning agents.`;
      expHi = `कमरे में रासायनिक गैसें या क्लीनर की गंध (VOC ${val}) पाई गई है।`;
      recEn = 'Ventilate room. Avoid synthetic aerosol air fresheners.';
      recHi = 'कमरे को हवादार बनाएं और सिंथेटिक स्प्रे का प्रयोग न करें।';
      whatWeFound.push(`Elevated volatile organic compounds (VOC Index: ${val}).`);
      likelySources.push('Chemical room fresheners, paint off-gassing, or synthetic floor cleaners.');
    } else {
      status = 'RED';
      expEn = `High VOC Index (${val}) can cause headache, eye irritation, and respiratory inflammation.`;
      expHi = `अत्यधिक रासायनिक वाष्प (VOC ${val}) से सिरदर्द और सांस में जलन हो सकती है।`;
      recEn = 'Identify and remove solvent or chemical source immediately. Cross-ventilate room.';
      recHi = 'कमरे से रासायनिक पदार्थ तुरंत हटाएं और हवा आने दें।';
      whatWeFound.push(`Severe VOC contamination (VOC Index: ${val}).`);
      likelySources.push('Fresh paint/varnish, solvent adhesives, or heavy pesticide spraying.');
    }
    evaluations.push({
      parameter: 'voc_index',
      parameter_label: 'Volatile Organic Compounds (VOCs)',
      reading: val,
      unit: 'Index (1-500)',
      status,
      threshold_reference: '<=100: Normal; 101-250: Moderate; >250: High',
      threshold_source: 'Sensirion MOx VOC Index Standard / ISHRAE',
      explanation: expEn,
      explanation_hi: expHi,
      action_recommendation: recEn,
      action_recommendation_hi: recHi,
      confidence: 'Moderate (Metal-Oxide relative index)',
      limitations: 'MOx VOC sensors respond to gas variations rather than specific absolute chemical species.',
    });
  } else {
    evaluations.push({
      parameter: 'voc_index',
      parameter_label: 'Volatile Organic Compounds (VOCs)',
      reading: null,
      unit: 'Index',
      status: 'UNKNOWN',
      threshold_reference: '<=100: Normal',
      threshold_source: 'Sensirion VOC Standard',
      explanation: 'Unmeasured parameter.',
      explanation_hi: 'VOC का मापन नहीं किया गया है।',
      action_recommendation: 'Avoid burning scented candles or spraying synthetic aerosols in enclosed rooms.',
      action_recommendation_hi: 'खुशबूदार मोमबत्ती या स्प्रे के अनावश्यक उपयोग से बचें।',
      confidence: 'N/A',
      limitations: 'Gas sensor telemetry not supplied.',
    });
  }

  const measuredStatuses = evaluations.map((e) => String(e.status)).filter((s) => s !== 'UNKNOWN');
  let overallStatus: string;
  let summaryEn: string;
  let summaryHi: string;

  if (!measuredStatuses.length) {
    overallStatus = 'UNKNOWN';
    summaryEn = `Room '${reading.room_name}' has no active telemetry. All environmental parameters are currently UNKNOWN.`;
    summaryHi = `कमरा '${reading.room_name}' में कोई सेंसर डेटा नहीं मिला है। सभी पैरामीटर वर्तमान में अज्ञात (UNKNOWN) हैं।`;
  } else if (measuredStatuses.includes('RED')) {
    overallStatus = 'RED';
    summaryEn = `Room '${reading.room_name}' has critical environmental indicators requiring immediate intervention.`;
    summaryHi = `कमरा '${reading.room_name}' में कुछ पैरामीटर चिंताजनक (RED) स्तर पर हैं, तुरंत कार्रवाई आवश्यक है।`;
  } else if (measuredStatuses.includes('YELLOW')) {
    overallStatus = 'YELLOW';
    summaryEn = `Room '${reading.room_name}' shows moderate environmental deviations. Simple adjustments recommended.`;
    summaryHi = `कमरा '${reading.room_name}' में मध्यम स्तर का विचलन है। सामान्य सावधानियां पर्याप्त हैं।`;
  } else {
    overallStatus = 'GREEN';
    summaryEn = `All measured environmental parameters for '${reading.room_name}' meet healthy residential benchmarks.`;
    summaryHi = `कमरा '${reading.room_name}' के सभी मापे गए पैरामीटर स्वच्छ और सुरक्षित सीमा में हैं।`;
  }

  if (!whatWeFound.length) {
    if (overallStatus === 'GREEN') {
      whatWeFound.push('All measured parameters are within clean, healthy residential benchmarks.');
    } else if (overallStatus === 'UNKNOWN') {
      whatWeFound.push('No active physical measurements available for this room.');
    } else {
      whatWeFound.push('Mild environmental variations noted across monitored indicators.');
    }
  }

  if (!likelySources.length) {
    likelySources.push('Standard household background conditions.');
  }

  if (reading.photo_observations?.length) {
    for (const obs of reading.photo_observations) {
      whatWeFound.push(`[VISUAL OBSERVATION] ${obs}`);
    }
  }

  const measuredCount = evaluations.filter((e) => e.status !== 'UNKNOWN').length;
  const primaryEval =
    evaluations.find((e) => e.status === 'RED') ||
    evaluations.find((e) => e.status === 'YELLOW') ||
    evaluations.find((e) => e.status !== 'UNKNOWN');

  return {
    room_id: reading.room_id,
    room_name: reading.room_name,
    overall_status: overallStatus,
    overall_summary_en: summaryEn,
    overall_summary_hi: summaryHi,
    input_classification: inputClass.code,
    input_classification_label: inputClass.label,
    parameters: evaluations,
    what_we_found: whatWeFound,
    likely_sources: likelySources,
    evidence_record: {
      rule_id: `INDOOR_EVAL_${overallStatus}`,
      data_source:
        inputClass.code === 'MEASURED_SENSOR'
          ? `Connected Indoor Sensor (${reading.source})`
          : inputClass.code === 'QUALITATIVE'
          ? 'User Visual / Photo Checklist (No Physical Sensor)'
          : `User-Entered Room Reading (${reading.source || 'MANUAL_ENTRY'})`,
      observation_timestamp: nowIst,
      evaluated_at: nowIst,
      relevant_pollutant: primaryEval ? String(primaryEval.parameter_label || primaryEval.parameter) : 'Unmeasured',
      pollutant_value: primaryEval && primaryEval.reading !== null && primaryEval.reading !== undefined ? Number(primaryEval.reading) : null,
      pollutant_unit: primaryEval ? String(primaryEval.unit || '') : '',
      data_classification:
        inputClass.code === 'MEASURED_SENSOR'
          ? 'MEASURED'
          : inputClass.code === 'QUALITATIVE'
          ? 'QUALITATIVE'
          : measuredCount > 0
          ? 'USER_INPUT'
          : 'UNAVAILABLE',
      calculation_assumptions:
        'Parameters evaluated independently against WHO 2021 IAQ, ASHRAE 62.1, ISHRAE 10001, and CPCB indoor benchmarks. Unmeasured parameters remain UNKNOWN and are never imputed.',
      reason: summaryEn,
      confidence:
        measuredCount === 0
          ? 'INSUFFICIENT_DATA'
          : inputClass.code === 'MEASURED_SENSOR'
          ? 'HIGH'
          : 'MODERATE',
      limitations:
        'Indoor sensor accuracy depends on device calibration and placement. Photographs and qualitative inputs cannot measure PM2.5, CO2, or VOC concentrations.',
    },
    immediate_actions: [
      {
        id: 'act_imm_1',
        title: 'Inspect & Adjust Room Airflow Path',
        category: 'IMMEDIATE',
        cost_estimate: '₹0',
        step_by_step: [
          'If CO2 is elevated, crack the room door and a window for 10 minutes to establish a gentle cross-draft.',
          'If outdoor AQI is currently Poor or Severe, keep windows facing busy roads shut and rely on interior cross-flow.',
          'Never leave windows fully open during morning peak inversion (6 AM - 9 AM).',
        ],
        what_to_avoid: 'Do not turn on unverified ozone-generating ionizers or ozone air fresheners.',
        verification_method: 'Check if air feels noticeably fresher and room temperature stabilizes.',
        scientific_evidence: 'ASHRAE 62.1 Ventilation for Acceptable Indoor Air Quality.',
        evidence_source: 'ASHRAE 2022 Indoor Guidelines',
      },
    ],
    free_solutions: [
      {
        id: 'act_free_1',
        title: 'Microfiber Wet-Mopping Sweep Protocol',
        category: 'FREE',
        cost_estimate: '₹0 (Using standard mop & clean water)',
        step_by_step: [
          'Dampen a clean microfiber cloth or mop in warm tap water.',
          'Mop floor systematically from innermost corner towards the doorway.',
          'Damp-wipe window sills, headboards, and ceiling fan blades weekly.',
        ],
        what_to_avoid: 'Avoid dry broom sweeping (jhadu), which aerosolizes settled PM2.5 and PM10 for 2 to 4 hours.',
        verification_method: 'Observe reduction in visible dust settling on black surfaces.',
        scientific_evidence: 'ISHRAE Indoor Environmental Quality Standard 10001: Wet cleaning eliminates up to 88% of resuspended floor dust.',
        evidence_source: 'CSIR-NEERI & ISHRAE Indoor Clean Air Manual',
      },
      {
        id: 'act_free_2',
        title: 'Midday Solar Window Ventilation Protocol',
        category: 'FREE',
        cost_estimate: '₹0',
        step_by_step: [
          'Identify the sunny window in this room.',
          'Open between 12:00 PM and 3:00 PM for a 20-minute fresh air purge.',
          'Close and latch securely before sunset (5:30 PM).',
        ],
        what_to_avoid: 'Do not ventilate during evening traffic peak (6:30 PM - 9:30 PM).',
        verification_method: 'CO2 drops below 800 ppm without outdoor smog odor.',
        scientific_evidence: 'CPCB Boundary Layer Solar Convection Findings.',
        evidence_source: 'CPCB Atmospheric Dispersion Studies',
      },
    ],
    low_cost_solutions: [
      {
        id: 'act_low_1',
        title: 'Stick-on Silicone Door Bottom Draft Sweep',
        category: 'LOW_COST',
        cost_estimate: '₹150 – ₹300',
        step_by_step: [
          'Clean the bottom edge of the entry door with isopropyl alcohol or soap water.',
          'Cut the flexible silicone draft strip to match door width.',
          'Peel the 3M adhesive backing and firmly press to seal the bottom 1-2 cm gap.',
        ],
        what_to_avoid: 'Do not leave gaps at corner edges where street soot can channel.',
        verification_method: 'Hold a thin tissue near the door bottom on a windy day; tissue should remain still.',
        scientific_evidence: 'US EPA Building Air Tightness Study: Sealing entry thresholds reduces outdoor soot infiltration by 35–45%.',
        evidence_source: 'EPA Indoor Air Infiltration Protocol',
      },
      {
        id: 'act_low_2',
        title: 'Velcro Nylon Window Mesh Screen',
        category: 'LOW_COST',
        cost_estimate: '₹250 – ₹450',
        step_by_step: [
          'Attach self-adhesive velcro hook tape around window frame perimeter.',
          'Press fine-mesh nylon insect/dust screen onto the velcro.',
          'Allows afternoon natural ventilation while filtering insects and coarse road debris.',
        ],
        what_to_avoid: 'Do not rely on nylon mesh to filter microscopic PM2.5 (only mechanical HEPA filters PM2.5).',
        verification_method: 'Inspect mesh weekly and rinse under tap water.',
        scientific_evidence: 'NBC 2016 Part 8 Building Services (Natural Ventilation Opening Protection).',
        evidence_source: 'Bureau of Indian Standards NBC 2016',
      },
    ],
    equipment_solutions: [
      {
        id: 'act_eq_1',
        title: 'True HEPA (H13) Mechanical Air Purifier',
        category: 'EQUIPMENT',
        cost_estimate: '₹4,500 – ₹12,000',
        step_by_step: [
          'Position purifier at least 30 cm away from walls for 360-degree air intake.',
          'Run continuously on Auto or Medium mode during evening and night hours.',
          'Replace true HEPA filter every 6 to 9 months depending on seasonal smog load.',
        ],
        what_to_avoid: 'Strictly avoid purifiers that emit ozone, negative ions without HEPA, or claim photocatalytic disinfection without true mechanical filtration.',
        verification_method: 'PM2.5 laser counter drops below 25 ug/m3 within 25 minutes of operation.',
        scientific_evidence: 'WHO & Lancet Respiratory Medicine: Mechanical HEPA H13 filtration captures 99.97% of airborne particles >=0.3 um.',
        evidence_source: 'WHO Clean Air Filtration Assessment',
      },
      {
        id: 'act_eq_2',
        title: 'Exhaust Fan with One-Way Gravity Backdraft Louvers',
        category: 'EQUIPMENT',
        cost_estimate: '₹1,200 – ₹2,500',
        step_by_step: [
          'Install a high static pressure motor exhaust fan in kitchen or bathroom.',
          'Ensure exterior duct has a gravity flap shutter that closes tightly when fan stops.',
          'Run for 5 to 10 minutes post-cooking or post-shower to evacuate moisture and combustion gases.',
        ],
        what_to_avoid: 'Avoid running without exterior backdraft flaps, which lets street smog blow inside when fan is off.',
        verification_method: 'Quick dispersion of cooking aromas and zero backdraft air.',
        scientific_evidence: 'ISHRAE Residential Kitchen Exhaust Design Standard.',
        evidence_source: 'ISHRAE Standards Committee',
      },
    ],
    disclaimers: [
      'Unmeasured parameters are classified as UNKNOWN. PRANVYRA never assumes an unmeasured room is clean.',
      'Photo evaluations represent VISUAL OBSERVATIONS only. Physical particulate matter and chemical gases cannot be measured through photographs.',
      'PRANVYRA provides environmental hygiene decision support, not certified HVAC laboratory diagnostics or clinical medical advice.',
    ],
    timestamp: nowIst,
  };
}
