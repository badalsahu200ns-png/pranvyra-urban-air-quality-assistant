type Breakpoint = [number, number, number, number];

export const BREAKPOINTS: Record<string, Breakpoint[]> = {
  pm25: [
    [0.0, 30.0, 0, 50],
    [31.0, 60.0, 51, 100],
    [61.0, 90.0, 101, 200],
    [91.0, 120.0, 201, 300],
    [121.0, 250.0, 301, 400],
    [251.0, 500.0, 401, 500],
  ],
  pm10: [
    [0.0, 50.0, 0, 50],
    [51.0, 100.0, 51, 100],
    [101.0, 250.0, 101, 200],
    [251.0, 350.0, 201, 300],
    [351.0, 430.0, 301, 400],
    [431.0, 600.0, 401, 500],
  ],
  no2: [
    [0.0, 40.0, 0, 50],
    [41.0, 80.0, 51, 100],
    [81.0, 180.0, 101, 200],
    [181.0, 280.0, 201, 300],
    [281.0, 400.0, 301, 400],
    [401.0, 600.0, 401, 500],
  ],
  so2: [
    [0.0, 40.0, 0, 50],
    [41.0, 80.0, 51, 100],
    [81.0, 380.0, 101, 200],
    [381.0, 800.0, 201, 300],
    [801.0, 1600.0, 301, 400],
    [1601.0, 2000.0, 401, 500],
  ],
  co: [
    [0.0, 1.0, 0, 50],
    [1.1, 2.0, 51, 100],
    [2.1, 10.0, 101, 200],
    [10.1, 17.0, 201, 300],
    [17.1, 34.0, 301, 400],
    [34.1, 50.0, 401, 500],
  ],
  o3: [
    [0.0, 50.0, 0, 50],
    [51.0, 100.0, 51, 100],
    [101.0, 168.0, 101, 200],
    [169.0, 208.0, 201, 300],
    [209.0, 748.0, 301, 400],
    [749.0, 1000.0, 401, 500],
  ],
};

export const CATEGORIES: Array<[number, number, string, string, string, string, string]> = [
  [0, 50, 'Good', 'अच्छा', '#10B981', 'Minimal impact', 'न्यूनतम प्रभाव'],
  [51, 100, 'Satisfactory', 'संतोषजनक', '#84CC16', 'Minor breathing discomfort to sensitive people', 'संवेदनशील लोगों को सांस लेने में हल्की परेशानी'],
  [101, 200, 'Moderate', 'मध्यम', '#F59E0B', 'Breathing discomfort to people with asthma and heart disease', 'अस्थमा और हृदय रोगियों को सांस लेने में कठिनाई'],
  [201, 300, 'Poor', 'खराब', '#F97316', 'Breathing discomfort to most people on prolonged exposure', 'लंबे समय तक रहने पर अधिकांश लोगों को सांस लेने में तकलीफ'],
  [301, 400, 'Very Poor', 'बहुत खराब', '#EF4444', 'Respiratory illness on prolonged exposure; severe effect on vulnerable', 'लंबे समय तक रहने पर श्वसन रोग; संवेदनशील लोगों पर गंभीर प्रभाव'],
  [401, 500, 'Severe', 'गंभीर', '#7F1D1D', 'Affects healthy people and seriously impacts those with existing disease', 'स्वस्थ लोगों पर भी दुष्प्रभाव और मरीजों पर अत्यंत गंभीर असर'],
];

export function roundHalfUp(val: number): number {
  return Math.floor(val + 0.5);
}

export function calculateSubIndex(
  pollutant: string,
  concentration: number | null | undefined
): number | null {
  if (concentration === null || concentration === undefined || !Number.isFinite(concentration) || concentration < 0) {
    return null;
  }
  const ranges = BREAKPOINTS[pollutant.toLowerCase()];
  if (!ranges) return null;

  if (concentration >= ranges[ranges.length - 1][1]) {
    return 500;
  }

  for (let idx = 0; idx < ranges.length; idx++) {
    const [bLow, bHigh, iLow, iHigh] = ranges[idx];
    if (concentration >= bLow && concentration <= bHigh) {
      const subIndex = iLow + ((iHigh - iLow) / (bHigh - bLow)) * (concentration - bLow);
      return Math.min(500, Math.max(0, roundHalfUp(subIndex)));
    }
    if (idx < ranges.length - 1) {
      const nextBLow = ranges[idx + 1][0];
      const nextILow = ranges[idx + 1][2];
      if (concentration > bHigh && concentration < nextBLow) {
        const subIndex = iHigh + ((nextILow - iHigh) / (nextBLow - bHigh)) * (concentration - bHigh);
        return Math.min(500, Math.max(0, roundHalfUp(subIndex)));
      }
    }
  }
  return 500;
}

export function getAqiCategory(aqiVal: number): [string, string, string, string] {
  for (const [low, high, name, _nameHi, color, advEn, advHi] of CATEGORIES) {
    if (aqiVal >= low && aqiVal <= high) {
      return [name, color, advEn, advHi];
    }
  }
  return [
    'Severe',
    '#7F1D1D',
    'Extremely hazardous conditions. Stay indoors.',
    'अत्यंत खतरनाक स्थिति। घर के अंदर ही रहें।',
  ];
}

export function getAqiCategoryBilingual(
  aqiVal: number | null | undefined
): [string, string, string, string, string] {
  if (aqiVal === null || aqiVal === undefined) {
    return [
      'Data Unavailable',
      'डेटा अनुपलब्ध',
      '#9CA3AF',
      'Insufficient pollutant data to compute CPCB AQI.',
      'सीपीसीबी एक्यूआई की गणना के लिए अपर्याप्त डेटा।',
    ];
  }
  for (const [low, high, name, nameHi, color, advEn, advHi] of CATEGORIES) {
    if (aqiVal >= low && aqiVal <= high) {
      return [name, nameHi, color, advEn, advHi];
    }
  }
  return [
    'Severe',
    'गंभीर',
    '#7F1D1D',
    'Extremely hazardous conditions. Stay indoors.',
    'अत्यंत खतरनाक स्थिति। घर के अंदर ही रहें।',
  ];
}

export function computeIndianNaqi(pollutants: Record<string, number | null | undefined>) {
  const subIndices: Record<string, number | null> = {};
  let maxSubIndex = 0;
  let dominantPollutant = 'None';
  let validCount = 0;

  for (const [pol, conc] of Object.entries(pollutants)) {
    if (conc !== null && conc !== undefined && Number.isFinite(conc) && conc >= 0) {
      const si = calculateSubIndex(pol, conc);
      subIndices[pol] = si;
      if (si !== null) {
        validCount += 1;
        if (si > maxSubIndex || (si === maxSubIndex && dominantPollutant === 'None')) {
          maxSubIndex = si;
          dominantPollutant = pol.toUpperCase();
        }
      }
    } else {
      subIndices[pol] = null;
    }
  }

  const hasParticulates = subIndices.pm25 !== null && subIndices.pm25 !== undefined ||
    subIndices.pm10 !== null && subIndices.pm10 !== undefined;

  if (!hasParticulates) {
    return {
      aqi: null as number | null,
      category: 'Data Unavailable',
      category_hi: 'डेटा अनुपलब्ध',
      color: '#9CA3AF',
      advisory_en: 'Insufficient pollutant data to compute CPCB AQI (PM2.5 or PM10 required).',
      advisory_hi: 'सीपीसीबी एक्यूआई की गणना के लिए PM2.5 या PM10 डेटा आवश्यक है।',
      dominant_pollutant: 'None',
      sub_indices: subIndices,
      is_valid: false,
      valid_pollutant_count: validCount,
      methodology: 'CPCB National Air Quality Index (NAQI) Standard',
    };
  }

  const aqiValue = maxSubIndex;
  const [category, categoryHi, color, advEn, advHi] = getAqiCategoryBilingual(aqiValue);

  return {
    aqi: aqiValue,
    category,
    category_hi: categoryHi,
    color,
    advisory_en: advEn,
    advisory_hi: advHi,
    dominant_pollutant: dominantPollutant,
    sub_indices: subIndices,
    is_valid: true,
    valid_pollutant_count: validCount,
    methodology: 'CPCB National Air Quality Index (NAQI) Standard',
  };
}
