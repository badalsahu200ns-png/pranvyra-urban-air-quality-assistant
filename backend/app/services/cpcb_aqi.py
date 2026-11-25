"""
CPCB (Central Pollution Control Board) Indian National Air Quality Index (NAQI) Calculation Engine.
Strictly implements the official Indian sub-index piecewise linear interpolation
and category classification methodology.
"""
import math
from typing import Dict, Any, Optional, Tuple

# CPCB Breakpoint definitions:
# List of tuples: (B_low, B_high, I_low, I_high)
# Official CPCB reference endpoints:
# Range 0 (Good): 0-50 AQI
# Range 1 (Satisfactory): 51-100 AQI
# Range 2 (Moderate): 101-200 AQI
# Range 3 (Poor): 201-300 AQI
# Range 4 (Very Poor): 301-400 AQI
# Range 5 (Severe): 401-500 AQI (Capped at 500)
BREAKPOINTS = {
    "pm25": [
        (0.0, 30.0, 0, 50),
        (31.0, 60.0, 51, 100),
        (61.0, 90.0, 101, 200),
        (91.0, 120.0, 201, 300),
        (121.0, 250.0, 301, 400),
        (251.0, 500.0, 401, 500),
    ],
    "pm10": [
        (0.0, 50.0, 0, 50),
        (51.0, 100.0, 51, 100),
        (101.0, 250.0, 101, 200),
        (251.0, 350.0, 201, 300),
        (351.0, 430.0, 301, 400),
        (431.0, 600.0, 401, 500),
    ],
    "no2": [
        (0.0, 40.0, 0, 50),
        (41.0, 80.0, 51, 100),
        (81.0, 180.0, 101, 200),
        (181.0, 280.0, 201, 300),
        (281.0, 400.0, 301, 400),
        (401.0, 600.0, 401, 500),
    ],
    "so2": [
        (0.0, 40.0, 0, 50),
        (41.0, 80.0, 51, 100),
        (81.0, 380.0, 101, 200),
        (381.0, 800.0, 201, 300),
        (801.0, 1600.0, 301, 400),
        (1601.0, 2000.0, 401, 500),
    ],
    "co": [  # in mg/m3
        (0.0, 1.0, 0, 50),
        (1.1, 2.0, 51, 100),
        (2.1, 10.0, 101, 200),
        (10.1, 17.0, 201, 300),
        (17.1, 34.0, 301, 400),
        (34.1, 50.0, 401, 500),
    ],
    "o3": [
        (0.0, 50.0, 0, 50),
        (51.0, 100.0, 51, 100),
        (101.0, 168.0, 101, 200),
        (169.0, 208.0, 201, 300),
        (209.0, 748.0, 301, 400),
        (749.0, 1000.0, 401, 500),
    ],
}

CATEGORIES = [
    (0, 50, "Good", "अच्छा", "#10B981", "Minimal impact", "न्यूनतम प्रभाव"),
    (51, 100, "Satisfactory", "संतोषजनक", "#84CC16", "Minor breathing discomfort to sensitive people", "संवेदनशील लोगों को सांस लेने में हल्की परेशानी"),
    (101, 200, "Moderate", "मध्यम", "#F59E0B", "Breathing discomfort to people with asthma and heart disease", "अस्थमा और हृदय रोगियों को सांस लेने में कठिनाई"),
    (201, 300, "Poor", "खराब", "#F97316", "Breathing discomfort to most people on prolonged exposure", "लंबे समय तक रहने पर अधिकांश लोगों को सांस लेने में तकलीफ"),
    (301, 400, "Very Poor", "बहुत खराब", "#EF4444", "Respiratory illness on prolonged exposure; severe effect on vulnerable", "लंबे समय तक रहने पर श्वसन रोग; संवेदनशील लोगों पर गंभीर प्रभाव"),
    (401, 500, "Severe", "गंभीर", "#7F1D1D", "Affects healthy people and seriously impacts those with existing disease", "स्वस्थ लोगों पर भी दुष्प्रभाव और मरीजों पर अत्यंत गंभीर असर"),
]


def round_half_up(val: float) -> int:
    """Standard mathematical rounding (half rounds up) for integer index conversion."""
    return int(math.floor(val + 0.5))


def calculate_sub_index(pollutant: str, concentration: float) -> Optional[int]:
    """Calculates linear sub-index for a single pollutant according to CPCB NAQI."""
    if concentration is None or not math.isfinite(concentration) or concentration < 0:
        return None

    ranges = BREAKPOINTS.get(pollutant.lower())
    if not ranges:
        return None

    # Official CPCB NAQI ceiling: sub-index caps at 500 for concentrations at or above Severe max breakpoint
    if concentration >= ranges[-1][1]:
        return 500

    for idx, (b_low, b_high, i_low, i_high) in enumerate(ranges):
        # Within official bracket [b_low, b_high]
        if b_low <= concentration <= b_high:
            sub_index = i_low + ((i_high - i_low) / (b_high - b_low)) * (concentration - b_low)
            return min(500, max(0, round_half_up(sub_index)))

        # Continuous transition bridge across integer gaps (b_high, next_b_low)
        if idx < len(ranges) - 1:
            next_b_low = ranges[idx + 1][0]
            next_i_low = ranges[idx + 1][2]
            if b_high < concentration < next_b_low:
                sub_index = i_high + ((next_i_low - i_high) / (next_b_low - b_high)) * (concentration - b_high)
                return min(500, max(0, round_half_up(sub_index)))

    return 500


def get_aqi_category(aqi_val: int) -> Tuple[str, str, str, str]:
    """Returns (category_name, hex_color, advisory_en, advisory_hi) for an AQI value."""
    for low, high, name, _name_hi, color, adv_en, adv_hi in CATEGORIES:
        if low <= aqi_val <= high:
            return name, color, adv_en, adv_hi
    return "Severe", "#7F1D1D", "Extremely hazardous conditions. Stay indoors.", "अत्यंत खतरनाक स्थिति। घर के अंदर ही रहें।"


def get_aqi_category_bilingual(aqi_val: Optional[int]) -> Tuple[str, str, str, str, str]:
    """Returns (category_en, category_hi, hex_color, advisory_en, advisory_hi)."""
    if aqi_val is None:
        return (
            "Data Unavailable",
            "डेटा अनुपलब्ध",
            "#9CA3AF",
            "Insufficient pollutant data to compute CPCB AQI.",
            "सीपीसीबी एक्यूआई की गणना के लिए अपर्याप्त डेटा।",
        )
    for low, high, name, name_hi, color, adv_en, adv_hi in CATEGORIES:
        if low <= aqi_val <= high:
            return name, name_hi, color, adv_en, adv_hi
    return (
        "Severe",
        "गंभीर",
        "#7F1D1D",
        "Extremely hazardous conditions. Stay indoors.",
        "अत्यंत खतरनाक स्थिति। घर के अंदर ही रहें।",
    )


def compute_indian_naqi(pollutants: Dict[str, Optional[float]]) -> Dict[str, Any]:
    """
    Computes overall CPCB NAQI and sub-indices.
    Requires at least one particulate matter (PM2.5 or PM10) to generate a valid CPCB AQI.

    pollutants keys: pm25, pm10, no2, so2, co (in mg/m3), o3
    """
    sub_indices: Dict[str, Optional[int]] = {}
    max_sub_index = 0
    dominant_pollutant = "None"
    valid_count = 0

    for pol, conc in pollutants.items():
        if conc is not None and math.isfinite(conc) and conc >= 0:
            si = calculate_sub_index(pol, conc)
            sub_indices[pol] = si
            if si is not None:
                valid_count += 1
                if si >= max_sub_index:
                    if si > max_sub_index or dominant_pollutant == "None":
                        max_sub_index = si
                        dominant_pollutant = pol.upper()
        else:
            sub_indices[pol] = None

    # CPCB NAQI requires at least one particulate matter reading (PM2.5 or PM10)
    has_particulates = (sub_indices.get("pm25") is not None) or (sub_indices.get("pm10") is not None)

    if not has_particulates:
        return {
            "aqi": None,
            "category": "Data Unavailable",
            "category_hi": "डेटा अनुपलब्ध",
            "color": "#9CA3AF",
            "advisory_en": "Insufficient pollutant data to compute CPCB AQI (PM2.5 or PM10 required).",
            "advisory_hi": "सीपीसीबी एक्यूआई की गणना के लिए PM2.5 या PM10 डेटा आवश्यक है।",
            "dominant_pollutant": "None",
            "sub_indices": sub_indices,
            "is_valid": False,
            "valid_pollutant_count": valid_count,
            "methodology": "CPCB National Air Quality Index (NAQI) Standard",
        }

    aqi_value = max_sub_index
    category, category_hi, color, adv_en, adv_hi = get_aqi_category_bilingual(aqi_value)

    return {
        "aqi": aqi_value,
        "category": category,
        "category_hi": category_hi,
        "color": color,
        "advisory_en": adv_en,
        "advisory_hi": adv_hi,
        "dominant_pollutant": dominant_pollutant,
        "sub_indices": sub_indices,
        "is_valid": True,
        "valid_pollutant_count": valid_count,
        "methodology": "CPCB National Air Quality Index (NAQI) Standard",
    }
