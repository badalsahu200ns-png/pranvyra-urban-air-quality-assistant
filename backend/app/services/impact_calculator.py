"""
Transparent Green Impact & Carbon Savings Calculator.
Computes avoided greenhouse gases (CO2e), fuel savings, monetary savings (INR),
and local criteria pollutants (PM2.5, NO2) using verified Indian benchmarks (TERI / BEE).
"""
from typing import Dict, Any

# Indian Empirical Emission & Cost Factors
FACTORS = {
    # CO2e per km in grams
    "petrol_car_co2_g_per_km": 142.0,
    "diesel_car_co2_g_per_km": 164.0,
    "two_wheeler_co2_g_per_km": 46.0,
    "cng_auto_co2_g_per_km": 78.0,
    "metro_co2_g_per_pkm": 16.0,
    "electric_bus_co2_g_per_pkm": 12.0,
    "diesel_bus_co2_g_per_pkm": 28.0,
    "walking_cycling_co2_g_per_km": 0.0,
    
    # Local Tailpipe Pollutants (grams per km)
    "petrol_car_pm25_g_per_km": 0.005,
    "petrol_car_no2_g_per_km": 0.18,
    "diesel_car_pm25_g_per_km": 0.025,
    "diesel_car_no2_g_per_km": 0.45,
    "two_wheeler_pm25_g_per_km": 0.015,
    "two_wheeler_no2_g_per_km": 0.12,

    # Fuel consumption & economic benchmarks in India (2025/2026 average)
    "petrol_price_inr_per_liter": 103.50,
    "diesel_price_inr_per_liter": 89.80,
    "electricity_inr_per_kwh": 7.50,
    "petrol_car_mileage_km_per_l": 14.5,
    "diesel_car_mileage_km_per_l": 16.0,
    "two_wheeler_mileage_km_per_l": 45.0,
    "metro_bus_avg_fare_per_trip_inr": 25.0,
}


def calculate_sustainability_impact(
    action_type: str,
    frequency_per_week: int = 5,
    trip_distance_km: float = 12.0,
    baseline_transport: str = "petrol_car",
) -> Dict[str, Any]:
    """
    Computes transparent green impact metrics.
    Clearly separates GHG (CO2e) from local air pollutants (PM2.5, NO2).
    """
    weeks_per_month = 4.33
    monthly_trips = frequency_per_week * 2 * weeks_per_month  # round trips
    monthly_km = monthly_trips * trip_distance_km
    annual_km = monthly_km * 12

    # Baseline selection
    if baseline_transport == "diesel_car":
        co2_factor_g = FACTORS["diesel_car_co2_g_per_km"]
        fuel_price = FACTORS["diesel_price_inr_per_liter"]
        mileage = FACTORS["diesel_car_mileage_km_per_l"]
        pm25_factor_g = FACTORS["diesel_car_pm25_g_per_km"]
        no2_factor_g = FACTORS["diesel_car_no2_g_per_km"]
    elif baseline_transport == "two_wheeler":
        co2_factor_g = FACTORS["two_wheeler_co2_g_per_km"]
        fuel_price = FACTORS["petrol_price_inr_per_liter"]
        mileage = FACTORS["two_wheeler_mileage_km_per_l"]
        pm25_factor_g = FACTORS["two_wheeler_pm25_g_per_km"]
        no2_factor_g = FACTORS["two_wheeler_no2_g_per_km"]
    else:  # default petrol_car
        co2_factor_g = FACTORS["petrol_car_co2_g_per_km"]
        fuel_price = FACTORS["petrol_price_inr_per_liter"]
        mileage = FACTORS["petrol_car_mileage_km_per_l"]
        pm25_factor_g = FACTORS["petrol_car_pm25_g_per_km"]
        no2_factor_g = FACTORS["petrol_car_no2_g_per_km"]

    # Compute baseline monthly consumption
    baseline_fuel_liters_monthly = monthly_km / mileage
    baseline_transport_cost_monthly = baseline_fuel_liters_monthly * fuel_price

    if action_type == "public_transit":
        # Mode shifts to metro/bus (~20 g CO2/pkm)
        new_co2_factor_g = 20.0
        co2_saved_g_per_km = max(0.0, co2_factor_g - new_co2_factor_g)
        co2e_monthly_kg = round((monthly_km * co2_saved_g_per_km) / 1000.0, 2)
        transit_cost_monthly = monthly_trips * FACTORS["metro_bus_avg_fare_per_trip_inr"]
        monthly_savings_inr = round(max(0.0, baseline_transport_cost_monthly - transit_cost_monthly), 2)
        fuel_saved_l_monthly = round(baseline_fuel_liters_monthly * 0.85, 2)
        local_pm25_avoided_g = round(monthly_km * pm25_factor_g * 0.85, 2)
        local_no2_avoided_g = round(monthly_km * no2_factor_g * 0.80, 2)
        methodology = (
            f"Assumes shift from private {baseline_transport.replace('_', ' ')} to city public transit (bus/metro) using TERI / BEE transit factors. "
            f"Baseline fuel rate: {mileage} km/L at ₹{fuel_price}/L. Emission factor reduction: {co2_factor_g - 20.0} g CO2/km."
        )

    elif action_type == "carpooling":
        # 3 passengers sharing
        co2e_monthly_kg = round(((monthly_km * co2_factor_g) * 0.60) / 1000.0, 2)
        monthly_savings_inr = round(baseline_transport_cost_monthly * 0.55, 2)
        fuel_saved_l_monthly = round(baseline_fuel_liters_monthly * 0.60, 2)
        local_pm25_avoided_g = round(monthly_km * pm25_factor_g * 0.60, 2)
        local_no2_avoided_g = round(monthly_km * no2_factor_g * 0.60, 2)
        methodology = "Assumes 3-person shared commute, cutting individual fuel burn and trip emissions by ~60%."

    elif action_type == "walking_cycling":
        co2e_monthly_kg = round((monthly_km * co2_factor_g) / 1000.0, 2)
        monthly_savings_inr = round(baseline_transport_cost_monthly, 2)
        fuel_saved_l_monthly = round(baseline_fuel_liters_monthly, 2)
        local_pm25_avoided_g = round(monthly_km * pm25_factor_g, 2)
        local_no2_avoided_g = round(monthly_km * no2_factor_g, 2)
        methodology = f"Zero tailpipe emission active mobility replacing {baseline_transport.replace('_', ' ')} trips under {trip_distance_km} km."

    elif action_type == "avoid_waste_burning":
        # Community open burning avoidance: 1 heap of leaves/trash (~10 kg) produces ~15 kg CO2e and 120g toxic PM2.5
        heaps_per_month = frequency_per_week * 4
        co2e_monthly_kg = round(heaps_per_month * 15.0, 2)
        monthly_savings_inr = 0.0  # Public health benefit
        fuel_saved_l_monthly = 0.0
        local_pm25_avoided_g = round(heaps_per_month * 120.0, 2)
        local_no2_avoided_g = round(heaps_per_month * 35.0, 2)
        methodology = "CPCB & NEERI empirical factors for residential municipal solid waste/leaf open burning (12g PM2.5 per kg burned)."

    elif action_type == "composting":
        # Diverts 1.5 kg organic waste daily from anaerobic landfill decomposition
        waste_kg_monthly = frequency_per_week * 1.5 * 4
        co2e_monthly_kg = round(waste_kg_monthly * 0.65, 2)
        monthly_savings_inr = round(waste_kg_monthly * 4.0, 2) # Fertilizer cost saved
        fuel_saved_l_monthly = 0.0
        local_pm25_avoided_g = 0.0
        local_no2_avoided_g = 0.0
        methodology = "Prevents methane generation from organic food waste landfill decomposition (IPCC methane avoidance methodology)."

    else:  # home_energy_efficiency
        # Turning off standby appliances, LED transition, AC set to 26C saves ~60 kWh/month
        kwh_saved_monthly = 60.0
        co2e_monthly_kg = round(kwh_saved_monthly * 0.71, 2) # CEA Grid factor ~0.71 kg CO2/kWh
        monthly_savings_inr = round(kwh_saved_monthly * FACTORS["electricity_inr_per_kwh"], 2)
        fuel_saved_l_monthly = 0.0
        local_pm25_avoided_g = round(kwh_saved_monthly * 0.08, 2) # Coal thermal plant local offset
        local_no2_avoided_g = round(kwh_saved_monthly * 0.35, 2)
        methodology = "Central Electricity Authority (CEA) CO2 baseline database for Indian Grid (0.71 kg CO2/kWh)."

    return {
        "action_type": action_type,
        "co2e_avoided_kg_monthly": co2e_monthly_kg,
        "co2e_avoided_kg_annual": round(co2e_monthly_kg * 12, 2),
        "monthly_financial_savings_inr": monthly_savings_inr,
        "annual_financial_savings_inr": round(monthly_savings_inr * 12, 2),
        "fuel_saved_liters_monthly": fuel_saved_l_monthly,
        "local_pollutants_reduced_grams": {
            "pm25": local_pm25_avoided_g,
            "no2": local_no2_avoided_g,
        },
        "methodology_and_assumptions": methodology,
    }


# ==============================================================================
# Comprehensive Multi-Category Sustainability Calculation Engine
# ==============================================================================
METHODOLOGY_REGISTRY = [
    {
        "category": "TRANSPORT",
        "action_type": "carpooling_3_person",
        "factor_name": "Carpool Occupancy Allocation Factor (1/N)",
        "emission_factor": "1/3 per capita share of vehicle emissions (66.7% personal reduction)",
        "source": "TERI Urban Transport Emission Benchmarks & MoRTH Vehicle Occupancy Studies",
        "reference_year": "2024",
        "limitations": "Assumes passenger commutes simultaneously on identical route corridor without detour penalty exceeding 15%."
    },
    {
        "category": "TRANSPORT",
        "action_type": "metro_transit",
        "factor_name": "Metro Passenger-km Emission Factor",
        "emission_factor": "16.0 g CO2e / passenger-km (Delhi/Bhubaneswar Metro benchmarks)",
        "source": "TERI & DMRC Sustainability Report",
        "reference_year": "2023-24",
        "limitations": "Excludes last-mile feeder connection emissions; assumes scheduled electrified rail fleet."
    },
    {
        "category": "TRANSPORT",
        "action_type": "electric_bus",
        "factor_name": "E-Bus Passenger-km Emission Factor",
        "emission_factor": "12.0 g CO2e / passenger-km",
        "source": "Convergence Energy Services Limited (CESL) National E-Bus Program",
        "reference_year": "2024",
        "limitations": "Subject to regional grid power mix emissions (CEA CO2 Database)."
    },
    {
        "category": "TRANSPORT",
        "action_type": "walking_cycling",
        "factor_name": "Zero-Tailpipe Active Mobility Factor",
        "emission_factor": "0.0 g CO2e/km, 0.0 g PM2.5/km, 0.0 g NO2/km",
        "source": "CPCB & WHO Urban Active Mobility Standard",
        "reference_year": "2023",
        "limitations": "Restricted to safe pedestrian/cyclist corridors; not advised during Severe AQI (>400) spikes."
    },
    {
        "category": "TRANSPORT",
        "action_type": "ev_commuter",
        "factor_name": "Indian EV Grid Charging vs Tailpipe Factor",
        "emission_factor": "0.14 kWh/km at 0.71 kg CO2e/kWh = 99.4 g CO2e/km (Zero tailpipe PM2.5/NOx)",
        "source": "Bureau of Energy Efficiency (BEE) & CEA India Grid Database",
        "reference_year": "2024",
        "limitations": "Accounts for upstream thermal grid emissions in India; net benefit grows as renewable share expands."
    },
    {
        "category": "WASTE_MANAGEMENT",
        "action_type": "zero_waste_burning",
        "factor_name": "Residential Open Waste & Leaf Burning Emission Factors",
        "emission_factor": "12.0 g PM2.5 / kg, 3.5 g NOx / kg, 1,500 g CO2e / kg dry waste burned",
        "source": "CPCB & NEERI National Emission Inventory for Municipal Solid Waste",
        "reference_year": "2023",
        "limitations": "Actual particulate output varies based on moisture content and presence of chlorinated plastics."
    },
    {
        "category": "WASTE_MANAGEMENT",
        "action_type": "kitchen_composting",
        "factor_name": "IPCC Organic Waste Landfill Methane Avoidance Factor",
        "emission_factor": "0.65 kg CO2e avoided and 0.026 kg CH4 avoided per kg organic kitchen waste",
        "source": "IPCC 2019 Refinement for Solid Waste Disposal Sites & MoHUA SBM Urban 2.0",
        "reference_year": "2024",
        "limitations": "Assumes aerobic household composting practice; anaerobic pile mismanagement can emit localized odours."
    },
    {
        "category": "HOUSEHOLD_ENERGY",
        "action_type": "ac_at_26c",
        "factor_name": "BEE Air Conditioner Thermostat Optimization Rule",
        "emission_factor": "6.0% electricity saved per 1°C increase over 20°C (~1.08 kWh/day saved on 1.5-ton unit)",
        "source": "Bureau of Energy Efficiency (BEE) National Cooling Action Plan",
        "reference_year": "2024",
        "limitations": "Cooling savings depend on room insulation, ambient outdoor temperature and building envelope."
    },
    {
        "category": "HOUSEHOLD_ENERGY",
        "action_type": "led_transition",
        "factor_name": "BEE Domestic Lighting Efficient Factor",
        "emission_factor": "35W saved per bulb replaced over 5 daily operating hours; CEA grid factor 0.71 kg CO2/kWh",
        "source": "EESL UJALA Scheme & CEA CO2 Baseline Database (Ver 19.0)",
        "reference_year": "2024",
        "limitations": "Assumes replacement of legacy incandescent/CFL bulbs with BEE 5-star LEDs."
    },
    {
        "category": "WATER_CONSERVATION",
        "action_type": "rainwater_harvesting",
        "factor_name": "Rooftop Rainwater Yield & Pumping Avoidance Factor",
        "emission_factor": "Yield = Area (sqm) × Rainfall (mm) × 0.85; 0.4 kWh avoided pumping energy per 1,000L",
        "source": "Central Ground Water Board (CGWB) & Bureau of Indian Standards (BIS)",
        "reference_year": "2023",
        "limitations": "Yield is subject to seasonal monsoon rainfall distribution across Indian climatic zones."
    },
    {
        "category": "WATER_CONSERVATION",
        "action_type": "leak_repair",
        "factor_name": "Domestic Plumbing Leakage Rate Factor",
        "emission_factor": "30 L to 60 L / day saved per leaking faucet/flush fixture repaired",
        "source": "CPHEEO Manual on Water Supply and Treatment, MoHUA",
        "reference_year": "2022",
        "limitations": "Dependent on municipal water pressure and orifice size of deteriorated washer/gasket."
    },
    {
        "category": "GREEN_HABITS",
        "action_type": "tree_nurturing",
        "factor_name": "Urban Native Canopy Carbon & Dust Sequestration Factor",
        "emission_factor": "21.0 kg CO2e / tree / year sequestered; ~100 g PM filtered / tree / year",
        "source": "Indian Council of Forestry Research and Education (ICFRE) & FRI Dehradun",
        "reference_year": "2023",
        "limitations": "Applies to mature native species (Neem, Peepal, Jamun, Shisham); juvenile saplings require 3-5 years to reach peak sequestration."
    }
]


def calculate_comprehensive_sustainability_action(
    category: str,
    action_type: str,
    frequency_per_week: int = 5,
    trip_distance_km: float = 12.0,
    carpool_occupancy: int = 3,
    baseline_vehicle: str = "petrol_car",
    ac_temp_increase_c: float = 2.0,
    ac_hours_per_day: float = 6.0,
    led_bulbs_replaced: int = 5,
    organic_waste_kg_per_day: float = 1.5,
    open_burning_heaps_prevented: int = 4,
    water_catchment_sqm: float = 60.0,
    leaks_repaired_count: int = 2,
    trees_nurtured: int = 2,
) -> Dict[str, Any]:
    """
    Multi-category environmental impact calculation engine.
    Strictly separates:
    - CO2e (kg)
    - Fuel saved (liters)
    - Electricity saved (kWh)
    - Money saved (INR)
    - PM2.5 avoided (grams)
    - NOx avoided (grams)
    - Methane avoided (kg)
    - Water saved (liters)
    """
    category = category.upper().strip()
    weeks_per_month = 4.33
    monthly_trips = frequency_per_week * 2 * weeks_per_month
    monthly_km = monthly_trips * trip_distance_km

    # Vehicle baseline lookup
    if baseline_vehicle == "diesel_car":
        co2_g = FACTORS["diesel_car_co2_g_per_km"]
        fuel_price = FACTORS["diesel_price_inr_per_liter"]
        mileage = FACTORS["diesel_car_mileage_km_per_l"]
        pm25_g = FACTORS["diesel_car_pm25_g_per_km"]
        no2_g = FACTORS["diesel_car_no2_g_per_km"]
    elif baseline_vehicle == "two_wheeler":
        co2_g = FACTORS["two_wheeler_co2_g_per_km"]
        fuel_price = FACTORS["petrol_price_inr_per_liter"]
        mileage = FACTORS["two_wheeler_mileage_km_per_l"]
        pm25_g = FACTORS["two_wheeler_pm25_g_per_km"]
        no2_g = FACTORS["two_wheeler_no2_g_per_km"]
    elif baseline_vehicle == "cng_auto":
        co2_g = FACTORS["cng_auto_co2_g_per_km"]
        fuel_price = 85.0
        mileage = 25.0
        pm25_g = 0.003
        no2_g = 0.15
    else:  # petrol_car default
        co2_g = FACTORS["petrol_car_co2_g_per_km"]
        fuel_price = FACTORS["petrol_price_inr_per_liter"]
        mileage = FACTORS["petrol_car_mileage_km_per_l"]
        pm25_g = FACTORS["petrol_car_pm25_g_per_km"]
        no2_g = FACTORS["petrol_car_no2_g_per_km"]

    baseline_fuel_monthly = monthly_km / mileage
    baseline_cost_monthly = baseline_fuel_monthly * fuel_price
    baseline_co2e_kg = (monthly_km * co2_g) / 1000.0

    # Default metrics
    co2e_kg_m = 0.0
    fuel_l_m = 0.0
    kwh_m = 0.0
    savings_inr_m = 0.0
    pm25_g_m = 0.0
    nox_g_m = 0.0
    methane_kg_m = 0.0
    water_l_m = 0.0

    title = "Sustainable Action"
    formula = ""
    emission_factor_str = ""
    source = ""
    ref_year = "2024"
    limitations = ""

    if category == "TRANSPORT":
        if "carpool" in action_type:
            title = f"{carpool_occupancy}-Person Carpooling Commute"
            # 1/N allocation: each rider saves (1 - 1/N)
            occupancy = max(2, carpool_occupancy)
            share_avoided = (occupancy - 1) / float(occupancy)
            co2e_kg_m = round(baseline_co2e_kg * share_avoided, 2)
            fuel_l_m = round(baseline_fuel_monthly * share_avoided, 2)
            savings_inr_m = round(baseline_cost_monthly * share_avoided, 2)
            pm25_g_m = round(monthly_km * pm25_g * share_avoided, 2)
            nox_g_m = round(monthly_km * no2_g * share_avoided, 2)
            formula = f"Avoided = Baseline × (1 - 1/{occupancy}). Personal footprint cut by {round(share_avoided*100, 1)}%."
            emission_factor_str = f"Occupancy allocation 1/{occupancy} applied to {baseline_vehicle} baseline ({co2_g} g CO2e/km)."
            source = "TERI Urban Commute Study & MoRTH Guidelines"
            limitations = "Assumes passengers travel simultaneous route with minimal detour distance (<15%)."

        elif "metro" in action_type:
            title = "Metro Rail Public Transit"
            metro_factor = FACTORS["metro_co2_g_per_pkm"]
            saved_co2_g_per_km = max(0.0, co2_g - metro_factor)
            co2e_kg_m = round((monthly_km * saved_co2_g_per_km) / 1000.0, 2)
            fuel_l_m = round(baseline_fuel_monthly, 2)
            transit_fares = monthly_trips * FACTORS["metro_bus_avg_fare_per_trip_inr"]
            savings_inr_m = round(max(0.0, baseline_cost_monthly - transit_fares), 2)
            pm25_g_m = round(monthly_km * pm25_g, 2)  # Zero tailpipe on passenger
            nox_g_m = round(monthly_km * no2_g, 2)
            formula = f"Avoided CO2e = km × ({co2_g} - {metro_factor} g/pkm) / 1000. Zero tailpipe criteria pollutants."
            emission_factor_str = f"{metro_factor} g CO2e/passenger-km for electrified urban metro rail."
            source = "TERI & DMRC Sustainability Benchmark"
            limitations = "First/last mile connection mode not included; assumes electric grid fleet."

        elif "electric_bus" in action_type or "ebus" in action_type:
            title = "Zero-Emission Electric City Bus"
            ebus_factor = FACTORS["electric_bus_co2_g_per_pkm"]
            saved_co2_g_per_km = max(0.0, co2_g - ebus_factor)
            co2e_kg_m = round((monthly_km * saved_co2_g_per_km) / 1000.0, 2)
            fuel_l_m = round(baseline_fuel_monthly, 2)
            transit_fares = monthly_trips * 15.0
            savings_inr_m = round(max(0.0, baseline_cost_monthly - transit_fares), 2)
            pm25_g_m = round(monthly_km * pm25_g, 2)
            nox_g_m = round(monthly_km * no2_g, 2)
            formula = f"Avoided CO2e = km × ({co2_g} - {ebus_factor} g/pkm) / 1000."
            emission_factor_str = f"{ebus_factor} g CO2e/pkm for CESL electric buses."
            source = "CESL National E-Bus Program & BEE"
            limitations = "Depends on state electricity generation mix."

        elif "walking" in action_type or "cycling" in action_type:
            title = "Active Mobility (Walking / Cycling)"
            co2e_kg_m = round(baseline_co2e_kg, 2)
            fuel_l_m = round(baseline_fuel_monthly, 2)
            savings_inr_m = round(baseline_cost_monthly, 2)
            pm25_g_m = round(monthly_km * pm25_g, 2)
            nox_g_m = round(monthly_km * no2_g, 2)
            formula = f"100% displacement of private {baseline_vehicle} trips under {trip_distance_km} km."
            emission_factor_str = "0.0 g/km tailpipe & lifecycle fuel combustion emissions."
            source = "CPCB & WHO Urban Active Mobility Standard"
            limitations = "Advised when AQI is below 200. Wear N95 during elevated morning inversion."

        elif "ev" in action_type:
            title = "Electric Vehicle (EV) Transition"
            # EV consumes ~0.14 kWh/km, Grid factor ~0.71 kg CO2/kWh -> ~99.4 g CO2/km
            ev_kwh_per_km = 0.14
            ev_co2_g_km = ev_kwh_per_km * 0.71 * 1000  # 99.4 g
            co2e_saved_g = max(0.0, co2_g - ev_co2_g_km)
            co2e_kg_m = round((monthly_km * co2e_saved_g) / 1000.0, 2)
            fuel_l_m = round(baseline_fuel_monthly, 2)
            ev_charging_cost = (monthly_km * ev_kwh_per_km) * FACTORS["electricity_inr_per_kwh"]
            savings_inr_m = round(max(0.0, baseline_cost_monthly - ev_charging_cost), 2)
            pm25_g_m = round(monthly_km * pm25_g, 2)  # Zero tailpipe PM2.5
            nox_g_m = round(monthly_km * no2_g, 2)   # Zero tailpipe NOx
            formula = f"Avoided CO2e = km × ({co2_g} - {round(ev_co2_g_km, 1)} g) / 1000. 100% tailpipe criteria pollutants avoided."
            emission_factor_str = f"0.14 kWh/km at CEA Indian Grid Factor 0.71 kg CO2e/kWh."
            source = "BEE EV Energy Efficiency Standards & CEA India Database"
            limitations = "Upstream thermal power generation emissions included; tyre/brake wear particulate not included."

        else:  # combining errands
            title = "Trip Chaining & Combining Errands"
            co2e_kg_m = round(baseline_co2e_kg * 0.30, 2)
            fuel_l_m = round(baseline_fuel_monthly * 0.30, 2)
            savings_inr_m = round(baseline_cost_monthly * 0.30, 2)
            pm25_g_m = round(monthly_km * pm25_g * 0.30, 2)
            nox_g_m = round(monthly_km * no2_g * 0.30, 2)
            formula = "Reduces total vehicle cold-start trips and driving distance by ~30%."
            emission_factor_str = f"30% reduction across baseline {baseline_vehicle} factors."
            source = "TERI Sustainable Urban Logistics"
            limitations = "Requires weekly trip planning and route consolidation."

    elif category == "WASTE_MANAGEMENT":
        if "burning" in action_type:
            title = "Zero Open Waste & Leaf Burning"
            # CPCB: 12g PM2.5/kg, 3.5g NOx/kg, 1.5 kg CO2e/kg. 1 heap ~ 10 kg
            kg_prevented = open_burning_heaps_prevented * 10.0
            co2e_kg_m = round(kg_prevented * 1.5, 2)
            pm25_g_m = round(kg_prevented * 12.0, 2)
            nox_g_m = round(kg_prevented * 3.5, 2)
            savings_inr_m = 0.0  # Public health & air purity benefit
            formula = "Prevented Mass (kg) × [1.5 kg CO2e/kg, 12g PM2.5/kg, 3.5g NOx/kg]."
            emission_factor_str = "CPCB & NEERI Residential Municipal Solid Waste Open Burning Factors."
            source = "CPCB National Emission Inventory & NEERI Research"
            limitations = "Excludes hazardous dioxin/furan toxicity index."

        elif "composting" in action_type:
            title = "Household Kitchen Composting"
            # Diverts organic waste from anaerobic landfill decomposition
            # IPCC: 0.65 kg CO2e and 0.026 kg CH4 avoided per kg organic waste
            kg_composted_m = organic_waste_kg_per_day * 30.0
            co2e_kg_m = round(kg_composted_m * 0.65, 2)
            methane_kg_m = round(kg_composted_m * 0.026, 2)
            savings_inr_m = round(kg_composted_m * 4.0, 2)  # Organic compost value (₹4/kg)
            formula = "Organic waste kg × 0.65 kg CO2e/kg (IPCC Landfill Methane Avoidance Model)."
            emission_factor_str = "0.65 kg CO2e avoided & 0.026 kg CH4 avoided per kg food waste."
            source = "IPCC 2019 Refinement & MoHUA SBM Urban 2.0"
            limitations = "Requires aerated composting bin to prevent localized anaerobic fermentation."

        else:  # segregation & reusables
            title = "Wet/Dry Segregation & Reusables Adoption"
            co2e_kg_m = 18.5
            methane_kg_m = 0.45
            savings_inr_m = 150.0
            formula = "Avoided single-use packaging and contamination of recyclable fractions."
            emission_factor_str = "0.40 kg CO2e/kg sorted material diverted from dump yards."
            source = "MoEFCC Solid Waste Management Rules 2016"
            limitations = "Requires municipal segregated collection compliance."

    elif category == "HOUSEHOLD_ENERGY":
        if "ac" in action_type:
            title = f"AC Set to {int(24 + ac_temp_increase_c)}°C (BEE Thermostat Rule)"
            # BEE: 6% saving per 1 deg C. 1.5 ton AC ~1.5kW, savings per hour ~0.06 * temp_increase * 1.5 kW
            daily_kwh_saved = ac_hours_per_day * 1.5 * (0.06 * ac_temp_increase_c)
            kwh_m = round(daily_kwh_saved * 30.0, 2)
            co2e_kg_m = round(kwh_m * 0.71, 2)  # CEA Grid Factor
            savings_inr_m = round(kwh_m * FACTORS["electricity_inr_per_kwh"], 2)
            pm25_g_m = round(kwh_m * 0.08, 2)   # Thermal plant offset
            nox_g_m = round(kwh_m * 0.35, 2)
            formula = f"Hours ({ac_hours_per_day}) × 1.5 kW × 6%/°C × {ac_temp_increase_c}°C × 30 days."
            emission_factor_str = "BEE 6% Rule per 1°C increase; CEA Indian Grid Baseline 0.71 kg CO2e/kWh."
            source = "Bureau of Energy Efficiency (BEE) & Central Electricity Authority (CEA)"
            limitations = "Actual savings depend on outdoor ambient heat, room size, and building envelope."

        elif "led" in action_type:
            title = f"LED Lighting Transition ({led_bulbs_replaced} Fixtures)"
            # 35W saved per bulb, 5 hours/day
            kwh_m = round((led_bulbs_replaced * 35.0 * 5.0 * 30.0) / 1000.0, 2)
            co2e_kg_m = round(kwh_m * 0.71, 2)
            savings_inr_m = round(kwh_m * FACTORS["electricity_inr_per_kwh"], 2)
            pm25_g_m = round(kwh_m * 0.08, 2)
            nox_g_m = round(kwh_m * 0.35, 2)
            formula = f"Bulbs ({led_bulbs_replaced}) × 35W saved × 5h/day × 30 days / 1000."
            emission_factor_str = "35W differential between incandescent/CFL and 9W LED; CEA Grid 0.71 kg CO2e/kWh."
            source = "EESL UJALA Scheme & CEA Database"
            limitations = "Assumes bulbs operate during peak evening lighting hours."

        else:  # standby switch-off / solar
            title = "Standby Power Elimination & Efficient Appliances"
            kwh_m = 25.0
            co2e_kg_m = round(kwh_m * 0.71, 2)
            savings_inr_m = round(kwh_m * FACTORS["electricity_inr_per_kwh"], 2)
            pm25_g_m = round(kwh_m * 0.08, 2)
            nox_g_m = round(kwh_m * 0.35, 2)
            formula = "Elimination of phantom vampire draw on home electronics."
            emission_factor_str = "CEA National Grid Emission Factor (0.71 kg CO2e/kWh)."
            source = "BEE Star Labeling Program & CEA"
            limitations = "Standby draw varies between appliance generations."

    elif category == "WATER_CONSERVATION":
        if "rainwater" in action_type:
            title = f"Rooftop Rainwater Harvesting ({int(water_catchment_sqm)} m² Roof)"
            # CGWB: Annual yield = Area * Rainfall * 0.85. Avg Indian rainfall ~1,100 mm/year -> ~90 mm/month
            water_l_m = round(water_catchment_sqm * 90.0 * 0.85, 2)
            # Pumping avoidance: 0.4 kWh per 1000L
            kwh_m = round((water_l_m / 1000.0) * 0.4, 2)
            co2e_kg_m = round(kwh_m * 0.71, 2)
            savings_inr_m = round((water_l_m / 1000.0) * 80.0, 2)  # Tanker replacement (₹80/kL)
            formula = f"Catchment ({water_catchment_sqm} m²) × 90 mm avg monthly rain × 0.85 runoff coefficient."
            emission_factor_str = "CGWB Rainwater Runoff Yield Model; 0.4 kWh/kL municipal pumping energy."
            source = "Central Ground Water Board (CGWB) & BIS"
            limitations = "Highly dependent on monsoon seasonal precipitation cycles."

        elif "leak" in action_type:
            title = f"Plumbing Leak Repair ({leaks_repaired_count} Fixtures)"
            water_l_m = round(leaks_repaired_count * 50.0 * 30.0, 2)  # 50L/day/leak
            kwh_m = round((water_l_m / 1000.0) * 0.4, 2)
            co2e_kg_m = round(kwh_m * 0.71, 2)
            savings_inr_m = round((water_l_m / 1000.0) * 80.0, 2)
            formula = f"Leaks ({leaks_repaired_count}) × 50 Liters/day × 30 days."
            emission_factor_str = "CPHEEO Domestic Water Waste Benchmark."
            source = "CPHEEO Manual on Water Supply, MoHUA"
            limitations = "Actual flow depends on household water supply pressure."

        else:  # aerators / water reuse
            title = "Low-Flow Fixtures & Greywater Reuse"
            water_l_m = 1500.0
            kwh_m = 0.60
            co2e_kg_m = 0.43
            savings_inr_m = 120.0
            formula = "30% reduction in tap flow rate via pressure-compensating aerators."
            emission_factor_str = "BIS Water Efficient Fixture Guidelines."
            source = "Bureau of Indian Standards"
            limitations = "Requires retrofitting aerators onto existing threaded spouts."

    else:  # GREEN_HABITS
        title = f"Urban Tree Care & Native Planting ({trees_nurtured} Trees)"
        # ICFRE: 21 kg CO2e / tree / year -> 1.75 kg/month. PM filtering: ~8.3 g/month
        co2e_kg_m = round(trees_nurtured * 1.75, 2)
        pm25_g_m = round(trees_nurtured * 8.3, 2)
        savings_inr_m = 0.0  # Ecosystem service
        formula = f"Trees ({trees_nurtured}) × 1.75 kg CO2e/month sequestration + 8.3g PM2.5 filtered/month."
        emission_factor_str = "ICFRE & Forest Research Institute Urban Canopy Sequestration Factor."
        source = "Indian Council of Forestry Research and Education (ICFRE)"
        limitations = "Applies to native species (Neem, Peepal, Banyan); requires ongoing maintenance."

    return {
        "category": category,
        "action_type": action_type,
        "title": title,
        "metrics": {
            "co2e_avoided_kg_monthly": co2e_kg_m,
            "co2e_avoided_kg_annual": round(co2e_kg_m * 12.0, 2),
            "fuel_saved_liters_monthly": fuel_l_m,
            "electricity_saved_kwh_monthly": kwh_m,
            "monthly_financial_savings_inr": savings_inr_m,
            "annual_financial_savings_inr": round(savings_inr_m * 12.0, 2),
            "pm25_avoided_grams_monthly": pm25_g_m,
            "nox_avoided_grams_monthly": nox_g_m,
            "methane_avoided_kg_monthly": methane_kg_m,
            "water_saved_liters_monthly": water_l_m,
        },
        "formula_applied": formula,
        "emission_factor_used": emission_factor_str,
        "benchmark_source": source,
        "reference_year": ref_year,
        "limitations": limitations,
        "lifecycle_state": "SIMULATED",
    }

