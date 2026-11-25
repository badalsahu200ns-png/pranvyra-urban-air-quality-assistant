export const FACTORS = {
  petrol_car_co2_g_per_km: 142.0,
  diesel_car_co2_g_per_km: 164.0,
  two_wheeler_co2_g_per_km: 46.0,
  cng_auto_co2_g_per_km: 78.0,
  metro_co2_g_per_pkm: 16.0,
  electric_bus_co2_g_per_pkm: 12.0,
  diesel_bus_co2_g_per_pkm: 28.0,
  walking_cycling_co2_g_per_km: 0.0,
  petrol_car_pm25_g_per_km: 0.005,
  petrol_car_no2_g_per_km: 0.18,
  diesel_car_pm25_g_per_km: 0.025,
  diesel_car_no2_g_per_km: 0.45,
  two_wheeler_pm25_g_per_km: 0.015,
  two_wheeler_no2_g_per_km: 0.12,
  petrol_price_inr_per_liter: 103.5,
  diesel_price_inr_per_liter: 89.8,
  electricity_inr_per_kwh: 7.5,
  petrol_car_mileage_km_per_l: 14.5,
  diesel_car_mileage_km_per_l: 16.0,
  two_wheeler_mileage_km_per_l: 45.0,
  metro_bus_avg_fare_per_trip_inr: 25.0,
};

const round2 = (n: number) => Math.round(n * 100) / 100;

export function calculateSustainabilityImpact(
  actionType: string,
  frequencyPerWeek = 5,
  tripDistanceKm = 12.0,
  baselineTransport = 'petrol_car'
) {
  const weeksPerMonth = 4.33;
  const monthlyTrips = frequencyPerWeek * 2 * weeksPerMonth;
  const monthlyKm = monthlyTrips * tripDistanceKm;

  let co2FactorG = FACTORS.petrol_car_co2_g_per_km;
  let fuelPrice = FACTORS.petrol_price_inr_per_liter;
  let mileage = FACTORS.petrol_car_mileage_km_per_l;
  let pm25FactorG = FACTORS.petrol_car_pm25_g_per_km;
  let no2FactorG = FACTORS.petrol_car_no2_g_per_km;

  if (baselineTransport === 'diesel_car') {
    co2FactorG = FACTORS.diesel_car_co2_g_per_km;
    fuelPrice = FACTORS.diesel_price_inr_per_liter;
    mileage = FACTORS.diesel_car_mileage_km_per_l;
    pm25FactorG = FACTORS.diesel_car_pm25_g_per_km;
    no2FactorG = FACTORS.diesel_car_no2_g_per_km;
  } else if (baselineTransport === 'two_wheeler') {
    co2FactorG = FACTORS.two_wheeler_co2_g_per_km;
    fuelPrice = FACTORS.petrol_price_inr_per_liter;
    mileage = FACTORS.two_wheeler_mileage_km_per_l;
    pm25FactorG = FACTORS.two_wheeler_pm25_g_per_km;
    no2FactorG = FACTORS.two_wheeler_no2_g_per_km;
  }

  const baselineFuelLitersMonthly = monthlyKm / mileage;
  const baselineTransportCostMonthly = baselineFuelLitersMonthly * fuelPrice;

  let co2eMonthlyKg = 0;
  let monthlySavingsInr = 0;
  let fuelSavedLMonthly = 0;
  let localPm25AvoidedG = 0;
  let localNo2AvoidedG = 0;
  let methodology = '';

  if (actionType === 'public_transit') {
    const newCo2FactorG = 20.0;
    const co2SavedGPerKm = Math.max(0, co2FactorG - newCo2FactorG);
    co2eMonthlyKg = round2((monthlyKm * co2SavedGPerKm) / 1000);
    const transitCostMonthly = monthlyTrips * FACTORS.metro_bus_avg_fare_per_trip_inr;
    monthlySavingsInr = round2(Math.max(0, baselineTransportCostMonthly - transitCostMonthly));
    fuelSavedLMonthly = round2(baselineFuelLitersMonthly * 0.85);
    localPm25AvoidedG = round2(monthlyKm * pm25FactorG * 0.85);
    localNo2AvoidedG = round2(monthlyKm * no2FactorG * 0.8);
    methodology = `Assumes shift from private ${baselineTransport.replace('_', ' ')} to city public transit (bus/metro) using TERI / BEE transit factors. Baseline fuel rate: ${mileage} km/L at ₹${fuelPrice}/L. Emission factor reduction: ${co2FactorG - 20.0} g CO2/km.`;
  } else if (actionType === 'carpooling') {
    co2eMonthlyKg = round2((monthlyKm * co2FactorG * 0.6) / 1000);
    monthlySavingsInr = round2(baselineTransportCostMonthly * 0.55);
    fuelSavedLMonthly = round2(baselineFuelLitersMonthly * 0.6);
    localPm25AvoidedG = round2(monthlyKm * pm25FactorG * 0.6);
    localNo2AvoidedG = round2(monthlyKm * no2FactorG * 0.6);
    methodology = 'Assumes 3-person shared commute, cutting individual fuel burn and trip emissions by ~60%.';
  } else if (actionType === 'walking_cycling') {
    co2eMonthlyKg = round2((monthlyKm * co2FactorG) / 1000);
    monthlySavingsInr = round2(baselineTransportCostMonthly);
    fuelSavedLMonthly = round2(baselineFuelLitersMonthly);
    localPm25AvoidedG = round2(monthlyKm * pm25FactorG);
    localNo2AvoidedG = round2(monthlyKm * no2FactorG);
    methodology = `Zero tailpipe emission active mobility replacing ${baselineTransport.replace('_', ' ')} trips under ${tripDistanceKm} km.`;
  } else if (actionType === 'avoid_waste_burning') {
    const heapsPerMonth = frequencyPerWeek * 4;
    co2eMonthlyKg = round2(heapsPerMonth * 15.0);
    localPm25AvoidedG = round2(heapsPerMonth * 120.0);
    localNo2AvoidedG = round2(heapsPerMonth * 35.0);
    methodology = 'CPCB & NEERI empirical factors for residential municipal solid waste/leaf open burning (12g PM2.5 per kg burned).';
  } else if (actionType === 'composting') {
    const wasteKgMonthly = frequencyPerWeek * 1.5 * 4;
    co2eMonthlyKg = round2(wasteKgMonthly * 0.65);
    monthlySavingsInr = round2(wasteKgMonthly * 4.0);
    methodology = 'Prevents methane generation from organic food waste landfill decomposition (IPCC methane avoidance methodology).';
  } else {
    const kwhSavedMonthly = 60.0;
    co2eMonthlyKg = round2(kwhSavedMonthly * 0.71);
    monthlySavingsInr = round2(kwhSavedMonthly * FACTORS.electricity_inr_per_kwh);
    localPm25AvoidedG = round2(kwhSavedMonthly * 0.08);
    localNo2AvoidedG = round2(kwhSavedMonthly * 0.35);
    methodology = 'Central Electricity Authority (CEA) CO2 baseline database for Indian Grid (0.71 kg CO2/kWh).';
  }

  return {
    action_type: actionType,
    co2e_avoided_kg_monthly: co2eMonthlyKg,
    co2e_avoided_kg_annual: round2(co2eMonthlyKg * 12),
    monthly_financial_savings_inr: monthlySavingsInr,
    annual_financial_savings_inr: round2(monthlySavingsInr * 12),
    fuel_saved_liters_monthly: fuelSavedLMonthly,
    local_pollutants_reduced_grams: {
      pm25: localPm25AvoidedG,
      no2: localNo2AvoidedG,
    },
    methodology_and_assumptions: methodology,
  };
}

export const METHODOLOGY_REGISTRY = [
  {
    category: 'TRANSPORT',
    action_type: 'carpooling_3_person',
    factor_name: 'Carpool Occupancy Allocation Factor (1/N)',
    emission_factor: '1/3 per capita share of vehicle emissions (66.7% personal reduction)',
    source: 'TERI Urban Transport Emission Benchmarks & MoRTH Vehicle Occupancy Studies',
    reference_year: '2024',
    limitations: 'Assumes passenger commutes simultaneously on identical route corridor without detour penalty exceeding 15%.',
  },
  {
    category: 'TRANSPORT',
    action_type: 'metro_transit',
    factor_name: 'Metro Passenger-km Emission Factor',
    emission_factor: '16.0 g CO2e / passenger-km (Delhi/Bhubaneswar Metro benchmarks)',
    source: 'TERI & DMRC Sustainability Report',
    reference_year: '2023-24',
    limitations: 'Excludes last-mile feeder connection emissions; assumes scheduled electrified rail fleet.',
  },
  {
    category: 'TRANSPORT',
    action_type: 'electric_bus',
    factor_name: 'E-Bus Passenger-km Emission Factor',
    emission_factor: '12.0 g CO2e / passenger-km',
    source: 'Convergence Energy Services Limited (CESL) National E-Bus Program',
    reference_year: '2024',
    limitations: 'Subject to regional grid power mix emissions (CEA CO2 Database).',
  },
  {
    category: 'TRANSPORT',
    action_type: 'walking_cycling',
    factor_name: 'Zero-Tailpipe Active Mobility Factor',
    emission_factor: '0.0 g CO2e/km, 0.0 g PM2.5/km, 0.0 g NO2/km',
    source: 'CPCB & WHO Urban Active Mobility Standard',
    reference_year: '2023',
    limitations: 'Restricted to safe pedestrian/cyclist corridors; not advised during Severe AQI (>400) spikes.',
  },
  {
    category: 'TRANSPORT',
    action_type: 'ev_commuter',
    factor_name: 'Indian EV Grid Charging vs Tailpipe Factor',
    emission_factor: '0.14 kWh/km at 0.71 kg CO2e/kWh = 99.4 g CO2e/km (Zero tailpipe PM2.5/NOx)',
    source: 'Bureau of Energy Efficiency (BEE) & CEA India Grid Database',
    reference_year: '2024',
    limitations: 'Accounts for upstream thermal grid emissions in India; net benefit grows as renewable share expands.',
  },
  {
    category: 'WASTE_MANAGEMENT',
    action_type: 'zero_waste_burning',
    factor_name: 'Residential Open Waste & Leaf Burning Emission Factors',
    emission_factor: '12.0 g PM2.5 / kg, 3.5 g NOx / kg, 1,500 g CO2e / kg dry waste burned',
    source: 'CPCB & NEERI National Emission Inventory for Municipal Solid Waste',
    reference_year: '2023',
    limitations: 'Actual particulate output varies based on moisture content and presence of chlorinated plastics.',
  },
  {
    category: 'WASTE_MANAGEMENT',
    action_type: 'kitchen_composting',
    factor_name: 'IPCC Organic Waste Landfill Methane Avoidance Factor',
    emission_factor: '0.65 kg CO2e avoided and 0.026 kg CH4 avoided per kg organic kitchen waste',
    source: 'IPCC 2019 Refinement for Solid Waste Disposal Sites & MoHUA SBM Urban 2.0',
    reference_year: '2024',
    limitations: 'Assumes aerobic household composting practice; anaerobic pile mismanagement can emit localized odours.',
  },
  {
    category: 'HOUSEHOLD_ENERGY',
    action_type: 'ac_at_26c',
    factor_name: 'BEE Air Conditioner Thermostat Optimization Rule',
    emission_factor: '6.0% electricity saved per 1°C increase over 20°C (~1.08 kWh/day saved on 1.5-ton unit)',
    source: 'Bureau of Energy Efficiency (BEE) National Cooling Action Plan',
    reference_year: '2024',
    limitations: 'Cooling savings depend on room insulation, ambient outdoor temperature and building envelope.',
  },
  {
    category: 'HOUSEHOLD_ENERGY',
    action_type: 'led_transition',
    factor_name: 'BEE Domestic Lighting Efficient Factor',
    emission_factor: '35W saved per bulb replaced over 5 daily operating hours; CEA grid factor 0.71 kg CO2/kWh',
    source: 'EESL UJALA Scheme & CEA CO2 Baseline Database (Ver 19.0)',
    reference_year: '2024',
    limitations: 'Assumes replacement of legacy incandescent/CFL bulbs with BEE 5-star LEDs.',
  },
  {
    category: 'WATER_CONSERVATION',
    action_type: 'rainwater_harvesting',
    factor_name: 'Rooftop Rainwater Yield & Pumping Avoidance Factor',
    emission_factor: 'Yield = Area (sqm) × Rainfall (mm) × 0.85; 0.4 kWh avoided pumping energy per 1,000L',
    source: 'Central Ground Water Board (CGWB) & Bureau of Indian Standards (BIS)',
    reference_year: '2023',
    limitations: 'Yield is subject to seasonal monsoon rainfall distribution across Indian climatic zones.',
  },
  {
    category: 'WATER_CONSERVATION',
    action_type: 'leak_repair',
    factor_name: 'Domestic Plumbing Leakage Rate Factor',
    emission_factor: '30 L to 60 L / day saved per leaking faucet/flush fixture repaired',
    source: 'CPHEEO Manual on Water Supply and Treatment, MoHUA',
    reference_year: '2022',
    limitations: 'Dependent on municipal water pressure and orifice size of deteriorated washer/gasket.',
  },
  {
    category: 'GREEN_HABITS',
    action_type: 'tree_nurturing',
    factor_name: 'Urban Native Canopy Carbon & Dust Sequestration Factor',
    emission_factor: '21.0 kg CO2e / tree / year sequestered; ~100 g PM filtered / tree / year',
    source: 'Indian Council of Forestry Research and Education (ICFRE) & FRI Dehradun',
    reference_year: '2023',
    limitations: 'Applies to mature native species (Neem, Peepal, Jamun, Shisham); juvenile saplings require 3-5 years to reach peak sequestration.',
  },
];

export interface ComprehensiveSustainabilityInput {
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
}

export function calculateComprehensiveSustainabilityAction(input: ComprehensiveSustainabilityInput) {
  const category = (input.category || 'TRANSPORT').toUpperCase().trim();
  const actionType = input.action_type || 'metro_transit';
  const frequencyPerWeek = input.frequency_per_week ?? 5;
  const tripDistanceKm = input.trip_distance_km ?? 12.0;
  const carpoolOccupancy = input.carpool_occupancy ?? 3;
  const baselineVehicle = input.baseline_vehicle || 'petrol_car';
  const acTempIncreaseC = input.ac_temp_increase_c ?? 2.0;
  const acHoursPerDay = input.ac_hours_per_day ?? 6.0;
  const ledBulbsReplaced = input.led_bulbs_replaced ?? 5;
  const organicWasteKgPerDay = input.organic_waste_kg_per_day ?? 1.5;
  const openBurningHeapsPrevented = input.open_burning_heaps_prevented ?? 4;
  const waterCatchmentSqm = input.water_catchment_sqm ?? 60.0;
  const leaksRepairedCount = input.leaks_repaired_count ?? 2;
  const treesNurtured = input.trees_nurtured ?? 2;

  const weeksPerMonth = 4.33;
  const monthlyTrips = frequencyPerWeek * 2 * weeksPerMonth;
  const monthlyKm = monthlyTrips * tripDistanceKm;

  let co2G = FACTORS.petrol_car_co2_g_per_km;
  let fuelPrice = FACTORS.petrol_price_inr_per_liter;
  let mileage = FACTORS.petrol_car_mileage_km_per_l;
  let pm25G = FACTORS.petrol_car_pm25_g_per_km;
  let no2G = FACTORS.petrol_car_no2_g_per_km;

  if (baselineVehicle === 'diesel_car') {
    co2G = FACTORS.diesel_car_co2_g_per_km;
    fuelPrice = FACTORS.diesel_price_inr_per_liter;
    mileage = FACTORS.diesel_car_mileage_km_per_l;
    pm25G = FACTORS.diesel_car_pm25_g_per_km;
    no2G = FACTORS.diesel_car_no2_g_per_km;
  } else if (baselineVehicle === 'two_wheeler') {
    co2G = FACTORS.two_wheeler_co2_g_per_km;
    fuelPrice = FACTORS.petrol_price_inr_per_liter;
    mileage = FACTORS.two_wheeler_mileage_km_per_l;
    pm25G = FACTORS.two_wheeler_pm25_g_per_km;
    no2G = FACTORS.two_wheeler_no2_g_per_km;
  } else if (baselineVehicle === 'cng_auto') {
    co2G = FACTORS.cng_auto_co2_g_per_km;
    fuelPrice = 85.0;
    mileage = 25.0;
    pm25G = 0.003;
    no2G = 0.15;
  }

  const baselineFuelMonthly = monthlyKm / mileage;
  const baselineCostMonthly = baselineFuelMonthly * fuelPrice;
  const baselineCo2eKg = (monthlyKm * co2G) / 1000.0;

  let co2eKgM = 0;
  let fuelLM = 0;
  let kwhM = 0;
  let savingsInrM = 0;
  let pm25GM = 0;
  let noxGM = 0;
  let methaneKgM = 0;
  let waterLM = 0;

  let title = 'Sustainable Action';
  let formula = '';
  let emissionFactorStr = '';
  let source = '';
  const refYear = '2024';
  let limitations = '';

  if (category === 'TRANSPORT') {
    if (actionType.includes('carpool')) {
      title = `${carpoolOccupancy}-Person Carpooling Commute`;
      const occupancy = Math.max(2, carpoolOccupancy);
      const shareAvoided = (occupancy - 1) / occupancy;
      co2eKgM = round2(baselineCo2eKg * shareAvoided);
      fuelLM = round2(baselineFuelMonthly * shareAvoided);
      savingsInrM = round2(baselineCostMonthly * shareAvoided);
      pm25GM = round2(monthlyKm * pm25G * shareAvoided);
      noxGM = round2(monthlyKm * no2G * shareAvoided);
      formula = `Avoided = Baseline × (1 - 1/${occupancy}). Personal footprint cut by ${Math.round(shareAvoided * 1000) / 10}%.`;
      emissionFactorStr = `Occupancy allocation 1/${occupancy} applied to ${baselineVehicle} baseline (${co2G} g CO2e/km).`;
      source = 'TERI Urban Commute Study & MoRTH Guidelines';
      limitations = 'Assumes passengers travel simultaneous route with minimal detour distance (<15%).';
    } else if (actionType.includes('metro')) {
      title = 'Metro Rail Public Transit';
      const metroFactor = FACTORS.metro_co2_g_per_pkm;
      co2eKgM = round2((monthlyKm * Math.max(0, co2G - metroFactor)) / 1000);
      fuelLM = round2(baselineFuelMonthly);
      const transitFares = monthlyTrips * FACTORS.metro_bus_avg_fare_per_trip_inr;
      savingsInrM = round2(Math.max(0, baselineCostMonthly - transitFares));
      pm25GM = round2(monthlyKm * pm25G);
      noxGM = round2(monthlyKm * no2G);
      formula = `Avoided CO2e = km × (${co2G} - ${metroFactor} g/pkm) / 1000. Zero tailpipe criteria pollutants.`;
      emissionFactorStr = `${metroFactor} g CO2e/passenger-km for electrified urban metro rail.`;
      source = 'TERI & DMRC Sustainability Benchmark';
      limitations = 'First/last mile connection mode not included; assumes electric grid fleet.';
    } else if (actionType.includes('electric_bus') || actionType.includes('ebus')) {
      title = 'Zero-Emission Electric City Bus';
      const ebusFactor = FACTORS.electric_bus_co2_g_per_pkm;
      co2eKgM = round2((monthlyKm * Math.max(0, co2G - ebusFactor)) / 1000);
      fuelLM = round2(baselineFuelMonthly);
      const transitFares = monthlyTrips * 15.0;
      savingsInrM = round2(Math.max(0, baselineCostMonthly - transitFares));
      pm25GM = round2(monthlyKm * pm25G);
      noxGM = round2(monthlyKm * no2G);
      formula = `Avoided CO2e = km × (${co2G} - ${ebusFactor} g/pkm) / 1000.`;
      emissionFactorStr = `${ebusFactor} g CO2e/pkm for CESL electric buses.`;
      source = 'CESL National E-Bus Program & BEE';
      limitations = 'Depends on state electricity generation mix.';
    } else if (actionType.includes('walking') || actionType.includes('cycling')) {
      title = 'Active Mobility (Walking / Cycling)';
      co2eKgM = round2(baselineCo2eKg);
      fuelLM = round2(baselineFuelMonthly);
      savingsInrM = round2(baselineCostMonthly);
      pm25GM = round2(monthlyKm * pm25G);
      noxGM = round2(monthlyKm * no2G);
      formula = `100% displacement of private ${baselineVehicle} trips under ${tripDistanceKm} km.`;
      emissionFactorStr = '0.0 g/km tailpipe & lifecycle fuel combustion emissions.';
      source = 'CPCB & WHO Urban Active Mobility Standard';
      limitations = 'Advised when AQI is below 200. Wear N95 during elevated morning inversion.';
    } else if (actionType.includes('ev')) {
      title = 'Electric Vehicle (EV) Transition';
      const evKwhPerKm = 0.14;
      const evCo2GKm = evKwhPerKm * 0.71 * 1000;
      co2eKgM = round2((monthlyKm * Math.max(0, co2G - evCo2GKm)) / 1000);
      fuelLM = round2(baselineFuelMonthly);
      const evChargingCost = monthlyKm * evKwhPerKm * FACTORS.electricity_inr_per_kwh;
      savingsInrM = round2(Math.max(0, baselineCostMonthly - evChargingCost));
      pm25GM = round2(monthlyKm * pm25G);
      noxGM = round2(monthlyKm * no2G);
      formula = `Avoided CO2e = km × (${co2G} - ${evCo2GKm.toFixed(1)} g) / 1000. 100% tailpipe criteria pollutants avoided.`;
      emissionFactorStr = '0.14 kWh/km at CEA Indian Grid Factor 0.71 kg CO2e/kWh.';
      source = 'BEE EV Energy Efficiency Standards & CEA India Database';
      limitations = 'Upstream thermal power generation emissions included; tyre/brake wear particulate not included.';
    } else {
      title = 'Trip Chaining & Combining Errands';
      co2eKgM = round2(baselineCo2eKg * 0.3);
      fuelLM = round2(baselineFuelMonthly * 0.3);
      savingsInrM = round2(baselineCostMonthly * 0.3);
      pm25GM = round2(monthlyKm * pm25G * 0.3);
      noxGM = round2(monthlyKm * no2G * 0.3);
      formula = 'Reduces total vehicle cold-start trips and driving distance by ~30%.';
      emissionFactorStr = `30% reduction across baseline ${baselineVehicle} factors.`;
      source = 'TERI Sustainable Urban Logistics';
      limitations = 'Requires weekly trip planning and route consolidation.';
    }
  } else if (category === 'WASTE_MANAGEMENT') {
    if (actionType.includes('burning')) {
      title = 'Zero Open Waste & Leaf Burning';
      const kgPrevented = openBurningHeapsPrevented * 10.0;
      co2eKgM = round2(kgPrevented * 1.5);
      pm25GM = round2(kgPrevented * 12.0);
      noxGM = round2(kgPrevented * 3.5);
      formula = 'Prevented Mass (kg) × [1.5 kg CO2e/kg, 12g PM2.5/kg, 3.5g NOx/kg].';
      emissionFactorStr = 'CPCB & NEERI Residential Municipal Solid Waste Open Burning Factors.';
      source = 'CPCB National Emission Inventory & NEERI Research';
      limitations = 'Excludes hazardous dioxin/furan toxicity index.';
    } else if (actionType.includes('composting')) {
      title = 'Household Kitchen Composting';
      const kgCompostedM = organicWasteKgPerDay * 30.0;
      co2eKgM = round2(kgCompostedM * 0.65);
      methaneKgM = round2(kgCompostedM * 0.026);
      savingsInrM = round2(kgCompostedM * 4.0);
      formula = 'Organic waste kg × 0.65 kg CO2e/kg (IPCC Landfill Methane Avoidance Model).';
      emissionFactorStr = '0.65 kg CO2e avoided & 0.026 kg CH4 avoided per kg food waste.';
      source = 'IPCC 2019 Refinement & MoHUA SBM Urban 2.0';
      limitations = 'Requires aerated composting bin to prevent localized anaerobic fermentation.';
    } else {
      title = 'Wet/Dry Segregation & Reusables Adoption';
      co2eKgM = 18.5;
      methaneKgM = 0.45;
      savingsInrM = 150.0;
      formula = 'Avoided single-use packaging and contamination of recyclable fractions.';
      emissionFactorStr = '0.40 kg CO2e/kg sorted material diverted from dump yards.';
      source = 'MoEFCC Solid Waste Management Rules 2016';
      limitations = 'Requires municipal segregated collection compliance.';
    }
  } else if (category === 'HOUSEHOLD_ENERGY') {
    if (actionType.includes('ac')) {
      title = `AC Set to ${Math.floor(24 + acTempIncreaseC)}°C (BEE Thermostat Rule)`;
      const dailyKwhSaved = acHoursPerDay * 1.5 * (0.06 * acTempIncreaseC);
      kwhM = round2(dailyKwhSaved * 30.0);
      co2eKgM = round2(kwhM * 0.71);
      savingsInrM = round2(kwhM * FACTORS.electricity_inr_per_kwh);
      pm25GM = round2(kwhM * 0.08);
      noxGM = round2(kwhM * 0.35);
      formula = `Hours (${acHoursPerDay}) × 1.5 kW × 6%/°C × ${acTempIncreaseC}°C × 30 days.`;
      emissionFactorStr = 'BEE 6% Rule per 1°C increase; CEA Indian Grid Baseline 0.71 kg CO2e/kWh.';
      source = 'Bureau of Energy Efficiency (BEE) & Central Electricity Authority (CEA)';
      limitations = 'Actual savings depend on outdoor ambient heat, room size, and building envelope.';
    } else if (actionType.includes('led')) {
      title = `LED Lighting Transition (${ledBulbsReplaced} Fixtures)`;
      kwhM = round2((ledBulbsReplaced * 35.0 * 5.0 * 30.0) / 1000.0);
      co2eKgM = round2(kwhM * 0.71);
      savingsInrM = round2(kwhM * FACTORS.electricity_inr_per_kwh);
      pm25GM = round2(kwhM * 0.08);
      noxGM = round2(kwhM * 0.35);
      formula = `Bulbs (${ledBulbsReplaced}) × 35W saved × 5h/day × 30 days / 1000.`;
      emissionFactorStr = '35W differential between incandescent/CFL and 9W LED; CEA Grid 0.71 kg CO2e/kWh.';
      source = 'EESL UJALA Scheme & CEA Database';
      limitations = 'Assumes bulbs operate during peak evening lighting hours.';
    } else {
      title = 'Standby Power Elimination & Efficient Appliances';
      kwhM = 25.0;
      co2eKgM = round2(kwhM * 0.71);
      savingsInrM = round2(kwhM * FACTORS.electricity_inr_per_kwh);
      pm25GM = round2(kwhM * 0.08);
      noxGM = round2(kwhM * 0.35);
      formula = 'Elimination of phantom vampire draw on home electronics.';
      emissionFactorStr = 'CEA National Grid Emission Factor (0.71 kg CO2e/kWh).';
      source = 'BEE Star Labeling Program & CEA';
      limitations = 'Standby draw varies between appliance generations.';
    }
  } else if (category === 'WATER_CONSERVATION') {
    if (actionType.includes('rainwater')) {
      title = `Rooftop Rainwater Harvesting (${Math.floor(waterCatchmentSqm)} m² Roof)`;
      waterLM = round2(waterCatchmentSqm * 90.0 * 0.85);
      kwhM = round2((waterLM / 1000.0) * 0.4);
      co2eKgM = round2(kwhM * 0.71);
      savingsInrM = round2((waterLM / 1000.0) * 80.0);
      formula = `Catchment (${waterCatchmentSqm} m²) × 90 mm avg monthly rain × 0.85 runoff coefficient.`;
      emissionFactorStr = 'CGWB Rainwater Runoff Yield Model; 0.4 kWh/kL municipal pumping energy.';
      source = 'Central Ground Water Board (CGWB) & BIS';
      limitations = 'Highly dependent on monsoon seasonal precipitation cycles.';
    } else if (actionType.includes('leak')) {
      title = `Plumbing Leak Repair (${leaksRepairedCount} Fixtures)`;
      waterLM = round2(leaksRepairedCount * 50.0 * 30.0);
      kwhM = round2((waterLM / 1000.0) * 0.4);
      co2eKgM = round2(kwhM * 0.71);
      savingsInrM = round2((waterLM / 1000.0) * 80.0);
      formula = `Leaks (${leaksRepairedCount}) × 50 Liters/day × 30 days.`;
      emissionFactorStr = 'CPHEEO Domestic Water Waste Benchmark.';
      source = 'CPHEEO Manual on Water Supply, MoHUA';
      limitations = 'Actual flow depends on household water supply pressure.';
    } else {
      title = 'Low-Flow Fixtures & Greywater Reuse';
      waterLM = 1500.0;
      kwhM = 0.6;
      co2eKgM = 0.43;
      savingsInrM = 120.0;
      formula = '30% reduction in tap flow rate via pressure-compensating aerators.';
      emissionFactorStr = 'BIS Water Efficient Fixture Guidelines.';
      source = 'Bureau of Indian Standards';
      limitations = 'Requires retrofitting aerators onto existing threaded spouts.';
    }
  } else {
    title = `Urban Tree Care & Native Planting (${treesNurtured} Trees)`;
    co2eKgM = round2(treesNurtured * 1.75);
    pm25GM = round2(treesNurtured * 8.3);
    formula = `Trees (${treesNurtured}) × 1.75 kg CO2e/month sequestration + 8.3g PM2.5 filtered/month.`;
    emissionFactorStr = 'ICFRE & Forest Research Institute Urban Canopy Sequestration Factor.';
    source = 'Indian Council of Forestry Research and Education (ICFRE)';
    limitations = 'Applies to native species (Neem, Peepal, Banyan); requires ongoing maintenance.';
  }

  return {
    category,
    action_type: actionType,
    title,
    metrics: {
      co2e_avoided_kg_monthly: co2eKgM,
      co2e_avoided_kg_annual: round2(co2eKgM * 12),
      fuel_saved_liters_monthly: fuelLM,
      electricity_saved_kwh_monthly: kwhM,
      monthly_financial_savings_inr: savingsInrM,
      annual_financial_savings_inr: round2(savingsInrM * 12),
      pm25_avoided_grams_monthly: pm25GM,
      nox_avoided_grams_monthly: noxGM,
      methane_avoided_kg_monthly: methaneKgM,
      water_saved_liters_monthly: waterLM,
    },
    formula_applied: formula,
    emission_factor_used: emissionFactorStr,
    benchmark_source: source,
    reference_year: refYear,
    limitations,
    lifecycle_state: 'SIMULATED',
  };
}
