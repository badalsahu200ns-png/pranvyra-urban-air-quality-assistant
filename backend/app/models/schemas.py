import math
import os
import re
from pydantic import BaseModel, Field, field_validator
from typing import Optional, List, Dict, Any

# Geographic & Station Models
class LocationInfo(BaseModel):
    name: str
    state: Optional[str] = None
    country: str = "India"
    latitude: float
    longitude: float

class MonitoringStation(BaseModel):
    id: str
    name: str
    city: str
    state: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    distance_km: float
    last_updated: str
    source: str = "CPCB / SPCB Station Reference Directory"
    provenance: str = "REFERENCE_REGISTRY"


class ObservationRecord(BaseModel):
    provider: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    pollutant: str
    concentration: Optional[float] = None
    unit: str
    observation_timestamp: Optional[str] = None
    retrieval_timestamp: str
    observation_type: str  # measured, modelled, forecast, simulated, unavailable
    source_attribution: str
    data_freshness: str  # fresh, stale, unknown, unavailable
    missing_data_status: str  # present, missing
    validation_status: str  # valid, invalid_unit, out_of_range, stale, missing_coordinates, inconsistent_timestamp, missing


# Pollutant & Weather Models
class Pollutants(BaseModel):
    pm25: Optional[float] = Field(None, description="PM2.5 in ug/m3")
    pm10: Optional[float] = Field(None, description="PM10 in ug/m3")
    no2: Optional[float] = Field(None, description="NO2 in ug/m3")
    so2: Optional[float] = Field(None, description="SO2 in ug/m3")
    co: Optional[float] = Field(None, description="CO in mg/m3")
    o3: Optional[float] = Field(None, description="O3 in ug/m3")


class WeatherData(BaseModel):
    temperature_c: Optional[float] = None
    relative_humidity: Optional[float] = None
    wind_speed_kmh: Optional[float] = None
    wind_direction_deg: Optional[float] = None
    weather_condition: str = "Unavailable"
    uv_index: Optional[float] = None
    last_updated: Optional[str] = None
    status: str = "ok"


class AirQualityCurrentResponse(BaseModel):
    status: str = "ok"  # ok, partial, unavailable
    error_detail: Optional[str] = None
    location: LocationInfo
    aqi: Optional[int]
    category: str
    category_hi: str
    color: str
    dominant_pollutant: str
    advisory_en: str
    advisory_hi: str
    pollutants: Pollutants
    sub_indices: Dict[str, Optional[int]]
    weather: WeatherData
    nearby_stations: List[MonitoringStation] = []
    source: str
    provenance: str
    observation_type: str = "modelled"  # measured, modelled, forecast, simulated, unavailable
    observation_timestamp: Optional[str] = None
    retrieval_timestamp: Optional[str] = None
    freshness_status: str = "unknown"  # fresh, stale, unknown, unavailable
    missing_data_status: str = "complete"  # complete, partial, unavailable
    validation_status: str = "valid"
    observations: List[ObservationRecord] = []
    timestamp: str
    is_scenario: bool = False
    missing_data_warnings: List[str] = []


class HourlyForecastPoint(BaseModel):
    timestamp: str
    hour_label: str
    aqi: Optional[int] = None
    pm25: Optional[float] = None
    pm10: Optional[float] = None
    category: str
    temperature_c: Optional[float] = None


class DailyForecastPoint(BaseModel):
    date: str
    day_label: str
    min_aqi: Optional[int] = None
    max_aqi: Optional[int] = None
    avg_aqi: Optional[int] = None
    category: str
    primary_risk_period: str


class AirQualityForecastResponse(BaseModel):
    status: str = "ok"  # ok, unavailable
    error_detail: Optional[str] = None
    location: LocationInfo
    hourly_trends: List[HourlyForecastPoint]
    daily_projections: List[DailyForecastPoint]
    forecast_provenance: str = "FORECAST (Open-Meteo CAMS / SILAM Atmospheric Model)"
    observation_type: str = "forecast"
    generated_at: str
    warnings: List[str] = []

# Scenario Simulator
class SimulationRequest(BaseModel):
    scenario_name: str = "Custom What-If Scenario"
    pm25: float = Field(..., ge=0.0, le=1000.0)
    pm10: float = Field(..., ge=0.0, le=1200.0)
    no2: Optional[float] = Field(40.0, ge=0.0, le=800.0)
    so2: Optional[float] = Field(20.0, ge=0.0, le=2000.0)
    co: Optional[float] = Field(1.5, ge=0.0, le=100.0)
    o3: Optional[float] = Field(35.0, ge=0.0, le=1200.0)

class SimulationResponse(BaseModel):
    scenario_name: str
    aqi: int
    category: str
    category_hi: str
    color: str
    dominant_pollutant: str
    sub_indices: Dict[str, Optional[int]]
    advisory_en: str
    advisory_hi: str
    is_scenario: bool = True
    provenance_warning: str = "SIMULATED SCENARIO — Not real environmental telemetry."

# Family Protection Planner
class FamilyProfile(BaseModel):
    infants: bool = False
    school_children: bool = False
    adults: bool = True
    senior_citizens: bool = False
    respiratory_sensitivities: bool = False
    pregnant_members: bool = False
    pets: bool = False
    two_wheeler_commute: bool = False
    car_commute: bool = False
    public_transit: bool = False
    walking_cycling: bool = False
    outdoor_exercise: bool = False
    school_travel: bool = False
    home_cooking_fire: bool = False
    incense_mosquito_coils: bool = False

class ActionableGuidanceItem(BaseModel):
    id: str
    target_group: str
    priority: str  # Critical, High, Moderate, Advisory
    title_en: str
    title_hi: str
    action_en: str
    action_hi: str
    scientific_rationale: str
    budget_tier: str  # ₹0, Under ₹500, ₹500-₹1,000, Above ₹1,000

class FamilyGuidanceResponse(BaseModel):
    aqi_context: int
    aqi_category: str
    profile_summary: str
    risk_level: str
    recommendations: List[ActionableGuidanceItem]
    medical_disclaimer: str = (
        "PRANVYRA provides environmental risk mitigation intelligence, not clinical medical diagnosis "
        "or treatment. Please consult a qualified medical professional for health symptoms."
    )

# Indoor Air Assessment
class IndoorAirAuditRequest(BaseModel):
    room_type: str = "living_room" # living_room, bedroom, kitchen, children_room, study_room
    room_size_sqft: int = 150
    ventilation_type: str = "open_windows" # natural_cross, single_window, closed_ac, exhaust_only
    cooking_type: str = "lpg_exhaust" # lpg_exhaust, lpg_no_exhaust, traditional_chulha, induction
    incense_or_coils: bool = False
    smoking_exposure: bool = False
    dust_accumulation: str = "moderate" # low, moderate, high
    outdoor_infiltration: str = "moderate" # sealed, minor_gaps, high_gaps
    has_air_purifier: bool = False

class IndoorMitigationItem(BaseModel):
    title_en: str
    title_hi: str
    description_en: str
    description_hi: str
    budget_category: str  # Free / ₹0, Under ₹500, ₹500-₹1,000, Above ₹1,000
    impact_level: str     # High, Medium, Low
    caution_note: Optional[str] = None

class IndoorAirAuditResponse(BaseModel):
    room_type: str
    estimated_risk_score: int # 1 to 100
    estimated_risk_label: str
    color: str
    sensor_notice: str = "Estimated assessment based on behavioral inputs. Physical indoor monitor not connected."
    plant_nuance_note: str = (
        "Note on Houseplants: While indoor plants like snake plants add psychological well-being, "
        "peer-reviewed studies confirm they do NOT meaningfully replace mechanical HEPA air filtration for PM2.5."
    )
    interventions_by_budget: Dict[str, List[IndoorMitigationItem]]

# Daily Routine Optimizer
class DailyRoutineRequest(BaseModel):
    city: str = "Bhubaneswar"
    aqi: int = 145
    profile: Optional[FamilyProfile] = None
    temperature_c: Optional[float] = None
    apparent_temperature_c: Optional[float] = None
    wind_speed_kmh: Optional[float] = None
    precipitation_probability: Optional[int] = None

class TimeSlotGuidance(BaseModel):
    slot_id: str
    time_window: str # e.g. "Early Morning: 6 AM - 9 AM"
    time_window_hi: str
    expected_aqi_behavior: str
    recommendation_en: str
    recommendation_hi: str
    activity_type: str
    outdoor_suitability: str # Safe, Caution, Avoid, Strictly Avoid
    scientific_why: str

class DailyRoutineResponse(BaseModel):
    city: str
    current_aqi: int
    slots: List[TimeSlotGuidance]
    generated_at: str
    optimal_exercise_window: Optional[str] = None
    optimal_exercise_window_hi: Optional[str] = None
    dispersion_factor_summary: Optional[str] = None

# Green Impact Simulator
class GreenImpactAction(BaseModel):
    action_type: str # public_transit, carpooling, walking_cycling, avoid_waste_burning, home_energy_efficiency, composting
    frequency_per_week: int = 5
    trip_distance_km: float = 12.0
    baseline_transport: str = "petrol_car" # petrol_car, diesel_car, two_wheeler

class GreenImpactResponse(BaseModel):
    action_type: str
    co2e_avoided_kg_monthly: float
    co2e_avoided_kg_annual: float
    monthly_financial_savings_inr: float
    annual_financial_savings_inr: float
    fuel_saved_liters_monthly: float
    local_pollutants_reduced_grams: Dict[str, float]
    methodology_and_assumptions: str
    ghg_vs_air_quality_note: str = (
        "Greenhouse Gas (CO2e) emissions contribute to global climate change, whereas local toxic pollutants "
        "(PM2.5, NO2) cause immediate localized health damage. They are calculated separately using standard TERI / BEE factors."
    )

# AI Copilot
class CopilotChatRequest(BaseModel):
    prompt: str
    language: str = "en" # "en", "hi", "hinglish"
    context_location: Optional[str] = "Bhubaneswar, Odisha"
    context_aqi: Optional[int] = None
    context_profile: Optional[FamilyProfile] = None

class CopilotEvidence(BaseModel):
    aqi: Optional[int] = None
    category: Optional[str] = None
    dominant_pollutant: Optional[str] = None
    location: Optional[str] = None
    provenance: Optional[str] = None

class CopilotChatResponse(BaseModel):
    summary: str
    language: str
    current_evidence: Optional[CopilotEvidence] = None
    recommendations: List[str] = []
    explanation: str
    confidence_and_limitations: str
    sources: List[str] = []
    tool_calls_executed: List[str] = []
    provider: Optional[str] = None
    is_ai_generated: Optional[bool] = None

# Community Action
_IMAGE_DATA_URI_RE = re.compile(r"^data:image/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$", re.IGNORECASE)
_EVIDENCE_DATA_URI_RE = re.compile(r"^data:(image/(png|jpeg|jpg|webp)|application/pdf);base64,[A-Za-z0-9+/=\s]+$", re.IGNORECASE)


class CommunityReportRequest(BaseModel):
    city: str = Field(..., min_length=1, max_length=100)
    locality: str = Field(..., min_length=1, max_length=150)
    hazard_type: str = Field("waste_burning", min_length=2, max_length=60)
    description: str = Field(..., min_length=3, max_length=2000)
    photo_base64: Optional[str] = Field(None, max_length=2_800_000)

    @field_validator("photo_base64")
    @classmethod
    def validate_photo_base64(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        trimmed = v.strip()
        if len(trimmed) > 2_800_000:
            raise ValueError("Uploaded image exceeds 2 MB maximum size limit.")
        if not _IMAGE_DATA_URI_RE.match(trimmed):
            raise ValueError("photo_base64 must be a valid base64 PNG, JPEG, or WebP image data URI.")
        return trimmed

class CommunityReportResponse(BaseModel):
    report_id: str
    city: str
    locality: str
    hazard_type: str
    timestamp: str
    status: str = "UNVERIFIED"
    disclaimer: str = (
        "Community reports are citizen-submitted and marked UNVERIFIED until independently validated. "
        "Reports are not automatically dispatched to municipal authorities without formal civic integration."
    )

class RwaAdvisoryRequest(BaseModel):
    rwa_name: str = "Green Valley Apartments RWA"
    locality: str = "Saheed Nagar"
    city: str = "Bhubaneswar"
    aqi: int = 210
    category: str = "Poor"
    primary_concern: str = "Morning smog and dry dust sweep"
    language: str = "hi" # "en", "hi", "bilingual"

class RwaAdvisoryResponse(BaseModel):
    rwa_name: str
    whatsapp_message: str
    action_checklist: List[str]
    generated_at: str

# Contact & Feedback Form
class FeedbackRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    phone: Optional[str] = Field(None, max_length=20)
    category: str = "General Feedback"
    message: str = Field(..., min_length=5)

    @field_validator("message")
    @classmethod
    def validate_message_length(cls, v: str) -> str:
        trimmed = v.strip()
        words = trimmed.split()
        if len(words) > 1000:
            raise ValueError(f"Message exceeds 1,000 words limit. Current word count: {len(words)}")
        return trimmed

class FeedbackResponse(BaseModel):
    status: str = "success"
    reference_id: str
    message: str
    recipient_email: str = "badalsahu200ns@gmail.com"
    timestamp: str


# Voice Intelligence & Speech Engine
class VoiceSessionResponse(BaseModel):
    status: str
    provider: str
    signed_url: Optional[str] = None
    agent_id: Optional[str] = None
    expires_in_seconds: Optional[int] = None
    message: Optional[str] = None
    supported_languages: List[str] = ["en", "hi", "or", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa"]


class VoiceQueryRequest(BaseModel):
    transcript: str
    language: str = "en"
    context_location: Optional[str] = "Bhubaneswar"
    context_aqi: Optional[int] = None
    context_category: Optional[str] = None
    context_dominant_pollutant: Optional[str] = None
    context_profile: Optional[Dict[str, Any]] = None
    context_room_audit: Optional[Dict[str, Any]] = None
    context_daily_routine: Optional[Dict[str, Any]] = None


class VoiceQueryResponse(BaseModel):
    transcript: str
    spoken_text: str
    display_summary: str
    recommendations: List[str] = []
    current_evidence: Optional[CopilotEvidence] = None
    language: str = "en"
    provider: str = "gemini_flash_copilot"
    is_ai_generated: Optional[bool] = None
    audio_base64: Optional[str] = None


class DailyBriefingResponse(BaseModel):
    status: str = "ok"
    city: str
    generated_at: str
    aqi: Optional[int] = None
    category: str
    category_hi: str
    color: str
    dominant_pollutant: str
    provenance: Optional[str] = None
    components: Dict[str, str]
    spoken_briefing_en: str
    spoken_briefing_hi: str
    optimal_activity_window: str
    optimal_activity_window_hi: str


class VoiceToolExecutionRequest(BaseModel):
    tool_name: str
    arguments: Dict[str, Any] = {}
    context: Dict[str, Any] = {}


# Weather Intelligence Schemas
class WeatherCurrentInfo(BaseModel):
    temperature_c: float
    apparent_temperature_c: float
    relative_humidity: float
    wind_speed_kmh: float
    wind_direction_deg: float
    weather_code: int
    weather_condition: str
    weather_condition_hi: str
    precipitation_mm: float
    precipitation_probability: int
    temp_min_c: float
    temp_max_c: float
    sunrise: str
    sunset: str
    uv_index: Optional[float] = None
    last_updated: str


class WeatherAirQualityInteraction(BaseModel):
    summary_en: str
    summary_hi: str
    dispersion_potential: str
    inversion_risk: str
    rain_washout_effect: str
    humidity_impact: str


class WeatherHourlyPoint(BaseModel):
    time: str
    hour_label: str
    temperature_c: float
    apparent_temperature_c: float
    precipitation_probability: int
    precipitation_mm: float
    weather_code: int
    weather_condition: str
    wind_speed_kmh: float
    relative_humidity: float


class WeatherDailyPoint(BaseModel):
    date: str
    day_label: str
    temp_max_c: float
    temp_min_c: float
    precipitation_probability_max: int
    precipitation_sum_mm: float
    weather_code: int
    weather_condition: str
    weather_condition_hi: str = ""
    wind_speed_max_kmh: float
    sunrise: str
    sunset: str


class WeatherCurrentResponse(BaseModel):
    status: str = "ok"
    error_detail: Optional[str] = None
    city: str
    latitude: float
    longitude: float
    location: Optional[LocationInfo] = None
    current: Optional[WeatherCurrentInfo] = None
    weather: Optional[WeatherCurrentInfo] = None
    interaction: Optional[WeatherAirQualityInteraction] = None
    weather_air_quality_interaction_en: str = ""
    weather_air_quality_interaction_hi: str = ""
    provider: str
    source: Optional[str] = None
    provenance: str
    observation_type: str = "modelled"
    timestamp: Optional[str] = None
    is_cached: bool = False
    is_live: bool = False
    units: Dict[str, str] = {}


class WeatherHourlyResponse(BaseModel):
    status: str = "ok"
    error_detail: Optional[str] = None
    city: str
    latitude: float
    longitude: float
    location: Optional[LocationInfo] = None
    hourly: List[WeatherHourlyPoint] = []
    provider: str
    source: Optional[str] = None
    provenance: str
    timestamp: Optional[str] = None


class WeatherForecastResponse(BaseModel):
    status: str = "ok"
    error_detail: Optional[str] = None
    city: str
    latitude: float
    longitude: float
    location: Optional[LocationInfo] = None
    current: Optional[WeatherCurrentInfo] = None
    hourly: List[WeatherHourlyPoint] = []
    daily: List[WeatherDailyPoint] = []
    interaction: Optional[WeatherAirQualityInteraction] = None
    weather_air_quality_interaction_en: str = ""
    weather_air_quality_interaction_hi: str = ""
    provider: str
    source: Optional[str] = None
    provenance: str
    is_cached: bool = False
    timestamp: Optional[str] = None
    units: Dict[str, str] = {}


# Greeting Schemas
class GreetingRequest(BaseModel):
    preferred_name: Optional[str] = None
    language: str = "en"


class GreetingResponse(BaseModel):
    slot: str
    base_greeting_en: str
    base_greeting_hi: str
    preferred_name: Optional[str] = None
    spoken_greeting: str
    text_en: str
    text_hi: str
    spoken_text: Optional[str] = None
    spoken_text_hi: Optional[str] = None
    language: str
    timezone: str = "Asia/Kolkata"
    local_time_ist: str
    hour_ist: int
    minute_ist: int


# ====================================================
# Family Air Guardian Models
# ====================================================
class GuardianAction(BaseModel):
    id: str
    title: str
    title_hi: str
    priority: str  # CRITICAL, HIGH, MODERATE, LOW
    why_it_matters: str
    why_it_matters_hi: str
    applies_to: str
    applies_to_hi: str
    timing_window: str
    timing_window_hi: str
    estimated_effort: str
    cost_tier: str  # FREE, UNDER_500, MODERATE
    cost_description: str
    scientific_evidence: str
    source_timestamp: str
    limitations: str


class FamilyGuardianProfile(BaseModel):
    infants: bool = False
    school_children: bool = False
    adults: bool = True
    senior_citizens: bool = False
    respiratory_sensitivities: bool = False
    pregnant_members: bool = False
    pets: bool = False
    outdoor_workers: bool = False
    school_timings: Optional[str] = None
    work_timings: Optional[str] = None
    commute_mode: Optional[str] = "public_transit"
    outdoor_exercise_time: Optional[str] = "morning"
    walking_schedule: Optional[str] = None
    cooking_style: Optional[str] = "lpg_exhaust"
    incense_or_coils: Optional[bool] = False
    ventilation_habits: Optional[str] = "afternoon_ventilation"
    budget_preference: Optional[str] = "under_500"


class FamilyGuardianRequest(BaseModel):
    city: str = "Bhubaneswar"
    aqi: int = 145
    profile: FamilyGuardianProfile


class FamilyGuardianResponse(BaseModel):
    city: str
    current_aqi: int
    category: str
    actions: List[GuardianAction]
    household_summary_en: str
    household_summary_hi: str
    generated_at: str


# ====================================================
# Indoor Air Action Engine & Sensor Reading Models
# ====================================================
class ParameterEvaluation(BaseModel):
    parameter: str
    parameter_label: str
    reading: Optional[float] = None
    unit: str
    status: str  # GREEN, YELLOW, RED, UNKNOWN
    threshold_reference: str
    threshold_source: str
    explanation: str
    explanation_hi: str
    action_recommendation: str
    action_recommendation_hi: str
    confidence: str
    limitations: str


class IndoorSensorReadingRequest(BaseModel):
    room_id: str = Field(..., min_length=1, max_length=100)
    room_name: str = Field(..., min_length=1, max_length=120)
    device_id: Optional[str] = Field(None, max_length=100)
    timestamp: str = Field(..., min_length=4, max_length=64)
    co2_ppm: Optional[float] = Field(None, ge=0.0, le=50000.0)
    pm25_ugm3: Optional[float] = Field(None, ge=0.0, le=5000.0)
    pm10_ugm3: Optional[float] = Field(None, ge=0.0, le=10000.0)
    temperature_c: Optional[float] = Field(None, ge=-30.0, le=70.0)
    relative_humidity_pct: Optional[float] = Field(None, ge=0.0, le=100.0)
    voc_index: Optional[float] = Field(None, ge=0.0, le=5000.0)
    voc_measurement_type: Optional[str] = Field(None, max_length=64)
    source: str = Field("MANUAL_ENTRY", max_length=64)
    sensor_model: Optional[str] = Field(None, max_length=100)
    calibration_status: Optional[str] = Field(None, max_length=64)
    measurement_quality: Optional[str] = Field(None, max_length=64)
    photo_url: Optional[str] = Field(None, max_length=2_800_000)
    photo_observations: Optional[List[str]] = None
    user_reported_conditions: Optional[List[str]] = None

    @field_validator(
        "co2_ppm",
        "pm25_ugm3",
        "pm10_ugm3",
        "temperature_c",
        "relative_humidity_pct",
        "voc_index",
    )
    @classmethod
    def ensure_finite_sensor_reading(cls, v: Optional[float]) -> Optional[float]:
        if v is not None and not math.isfinite(v):
            raise ValueError("Sensor reading must be a finite number.")
        return v


class RoomActionItem(BaseModel):
    id: str
    title: str
    category: str  # IMMEDIATE, FREE, LOW_COST, EQUIPMENT
    cost_estimate: str
    step_by_step: List[str]
    what_to_avoid: str
    verification_method: str
    scientific_evidence: str
    evidence_source: str
    completed: Optional[bool] = False


class RoomEvaluationResponse(BaseModel):
    room_id: str
    room_name: str
    overall_status: str  # GREEN, YELLOW, RED, UNKNOWN
    overall_summary_en: str
    overall_summary_hi: str
    parameters: List[ParameterEvaluation]
    what_we_found: List[str]
    likely_sources: List[str]
    immediate_actions: List[RoomActionItem]
    free_solutions: List[RoomActionItem]
    low_cost_solutions: List[RoomActionItem]
    equipment_solutions: List[RoomActionItem]
    disclaimers: List[str]
    timestamp: str


# ====================================================
# Personal Exposure Activity Models (AirSafe Model)
# ====================================================
class ActivityExposureRequest(BaseModel):
    activity_type: str = "WALKING"  # RESTING, WALKING, RUNNING, CYCLING, OUTDOOR_WORK, COMMUTING
    duration_minutes: int = 30
    time_of_day: str = "07:00 AM"
    location: str = "Bhubaneswar"
    pm25_ugm3: float = 65.0


class ActivityExposureRecordResponse(BaseModel):
    id: str
    activity_type: str
    duration_minutes: int
    time_of_day: str
    location: str
    pm25_ugm3: float
    concentration_time_indicator: float  # pm25 * (duration/60) ug*h/m3
    activity_adjusted_indicator: float  # with ventilation multiplier
    comparison_note: str
    alternative_window: Optional[str] = None
    timestamp: str


# ====================================================
# Route Exposure Models (AQI-Navigation / Green Paths)
# ====================================================
class RouteWaypointSample(BaseModel):
    latitude: float
    longitude: float
    sample_distance_km: float
    pm25_concentration: Optional[float] = None
    nearest_station_name: Optional[str] = None
    nearest_station_distance_km: Optional[float] = None
    freshness_minutes: Optional[int] = None


class RouteOption(BaseModel):
    route_id: str
    route_name: str
    travel_mode: str  # WALKING, CYCLING, DRIVING
    distance_km: float
    duration_minutes: float
    average_pm25: Optional[float] = None
    estimated_exposure_indicator: Optional[float] = None  # ug*h/m3
    traffic_proximity_risk: str  # HIGH, MODERATE, LOW
    data_coverage_percentage: float
    uncertainty_rating: str  # LOW, MODERATE, HIGH
    coverage_summary: str
    waypoints: List[RouteWaypointSample] = []
    polyline_coords: List[List[float]] = []


class RouteComparisonRequest(BaseModel):
    origin: str
    destination: str
    travel_mode: str = "WALKING"  # WALKING, CYCLING, DRIVING
    departure_time: str = "08:30 AM"


class RouteComparisonResponse(BaseModel):
    origin: str
    destination: str
    departure_time: str
    travel_mode: str
    routes: List[RouteOption]
    recommended_route_id: Optional[str] = None
    comparison_methodology: str
    limitations_disclosure: str
    has_sufficient_coverage: bool = True


# ====================================================
# Gemini Decisions API Schemas
# ====================================================
class DecisionQuestion(BaseModel):
    id: str
    question: str
    options: Optional[List[str]] = None
    confidence_threshold: float = 0.70


class DecisionAnswer(BaseModel):
    id: str
    answer: str
    confidence: float
    reasoning: str
    status: str  # CONFIDENT, UNKNOWN, REVIEW_REQUIRED


class DecisionsRequest(BaseModel):
    use_case: str  # community_report, sustainability_action, evidence_completeness, voice_intent
    input_text: Optional[str] = None
    input_data: Optional[Dict[str, Any]] = None
    audio_uri: Optional[str] = None
    audio_mime_type: Optional[str] = "audio/wav"
    questions: Optional[List[DecisionQuestion]] = None
    confidence_threshold: float = 0.70


class DecisionsResponse(BaseModel):
    use_case: str
    model: str
    status: str  # COMPLETED, REVIEW_REQUIRED, UNKNOWN
    overall_confidence: float
    answers: List[DecisionAnswer]
    timestamp: str
    provenance: str
    is_ai_generated: Optional[bool] = None


# ====================================================
# Personal Sustainability Impact Tracker Schemas
# ====================================================
class SustainabilityActionCategory(str):
    TRANSPORT = "TRANSPORT"
    WASTE_MANAGEMENT = "WASTE_MANAGEMENT"
    HOUSEHOLD_ENERGY = "HOUSEHOLD_ENERGY"
    WATER_CONSERVATION = "WATER_CONSERVATION"
    GREEN_HABITS = "GREEN_HABITS"


class ActionLifecycleState(str):
    SIMULATED = "SIMULATED"
    COMMITTED = "COMMITTED"
    USER_REPORTED_COMPLETED = "USER_REPORTED_COMPLETED"
    EVIDENCE_ATTACHED = "EVIDENCE_ATTACHED"
    VERIFICATION_PENDING = "VERIFICATION_PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"


class SustainabilitySimulateRequest(BaseModel):
    category: str = "TRANSPORT"  # TRANSPORT, WASTE_MANAGEMENT, HOUSEHOLD_ENERGY, WATER_CONSERVATION, GREEN_HABITS
    action_type: str = "carpooling_3_person"
    frequency_per_week: int = 5
    trip_distance_km: Optional[float] = 15.0
    carpool_occupancy: Optional[int] = 3
    baseline_vehicle: Optional[str] = "petrol_car"  # petrol_car, diesel_car, two_wheeler, cng_auto
    # Specific parameter overrides
    ac_temp_increase_c: Optional[float] = 2.0  # e.g. 24 -> 26C
    ac_hours_per_day: Optional[float] = 6.0
    led_bulbs_replaced: Optional[int] = 5
    organic_waste_kg_per_day: Optional[float] = 1.5
    open_burning_heaps_prevented: Optional[int] = 4
    water_catchment_sqm: Optional[float] = 60.0
    leaks_repaired_count: Optional[int] = 2
    trees_nurtured: Optional[int] = 2


class SustainabilityMetricBreakdown(BaseModel):
    co2e_avoided_kg_monthly: float
    co2e_avoided_kg_annual: float
    fuel_saved_liters_monthly: float
    electricity_saved_kwh_monthly: float
    monthly_financial_savings_inr: float
    annual_financial_savings_inr: float
    pm25_avoided_grams_monthly: float
    nox_avoided_grams_monthly: float
    methane_avoided_kg_monthly: float
    water_saved_liters_monthly: float


class SustainabilitySimulateResponse(BaseModel):
    category: str
    action_type: str
    title: str
    metrics: SustainabilityMetricBreakdown
    formula_applied: str
    emission_factor_used: str
    benchmark_source: str
    reference_year: str
    limitations: str
    lifecycle_state: str = "SIMULATED"


class SustainabilityActionItem(BaseModel):
    id: str
    category: str
    action_type: str
    title: str
    target_frequency: str
    state: str  # SIMULATED, COMMITTED, USER_REPORTED_COMPLETED, EVIDENCE_ATTACHED, VERIFICATION_PENDING, VERIFIED, REJECTED, EXPIRED
    metrics: SustainabilityMetricBreakdown
    committed_at: Optional[str] = None
    completed_at: Optional[str] = None
    evidence_id: Optional[str] = None
    evidence_summary: Optional[str] = None
    verification_score: Optional[float] = None
    verification_notes: Optional[str] = None


class SustainabilityCommitRequest(BaseModel):
    category: str
    action_type: str
    title: str
    frequency_per_week: int = 5
    trip_distance_km: Optional[float] = 12.0
    carpool_occupancy: Optional[int] = 3
    baseline_vehicle: Optional[str] = "petrol_car"
    notes: Optional[str] = None


class SustainabilityCompleteRequest(BaseModel):
    action_id: str
    completion_notes: Optional[str] = None
    date_completed: Optional[str] = None


class EvidenceSubmissionRequest(BaseModel):
    action_id: str = Field(..., min_length=2, max_length=64)
    evidence_type: str = Field(..., min_length=2, max_length=64)
    evidence_title: str = Field(..., min_length=2, max_length=200)
    evidence_notes: Optional[str] = Field(None, max_length=2000)
    file_name: Optional[str] = Field(None, max_length=255)
    file_size_kb: Optional[int] = Field(None, ge=1, le=10240)
    file_base64: Optional[str] = Field(None, max_length=2_800_000)
    timestamp: Optional[str] = Field(None, max_length=64)

    @field_validator("file_name")
    @classmethod
    def sanitize_file_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = os.path.basename(v.strip())
        if not cleaned:
            raise ValueError("Evidence filename cannot be empty.")
        return cleaned

    @field_validator("file_base64")
    @classmethod
    def validate_evidence_file_base64(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "":
            return None
        trimmed = v.strip()
        if len(trimmed) > 2_800_000:
            raise ValueError("Uploaded evidence payload exceeds 2 MB base64 limit.")
        if not _EVIDENCE_DATA_URI_RE.match(trimmed):
            raise ValueError("file_base64 must be a valid base64 PNG, JPEG, WebP, or PDF data URI.")
        return trimmed


class EvidenceVerificationRecord(BaseModel):
    evidence_id: str
    action_id: str
    evidence_type: str
    status: str  # VERIFIED, VERIFICATION_PENDING, REJECTED
    completeness_score: float
    pii_check_passed: bool
    audit_notes: str
    verified_at: str
    verifier: str


class SustainabilityGoalItem(BaseModel):
    id: str
    title: str
    category: str
    metric_target: float
    metric_unit: str  # kg_co2e, liters_fuel, kwh, liters_water, inr
    timeframe: str  # WEEKLY, MONTHLY
    current_value: float
    status: str  # IN_PROGRESS, ACHIEVED, AT_RISK


class PersonalImpactSummary(BaseModel):
    total_actions_tracked: int
    streak_weeks: int
    active_commitments_count: int
    completed_actions_count: int
    verified_actions_count: int
    # 3-Tier Independent Totals (Never mixed)
    simulated_co2e_kg: float
    reported_co2e_kg: float
    verified_co2e_kg: float
    verified_fuel_liters: float
    verified_electricity_kwh: float
    verified_financial_savings_inr: float
    verified_water_saved_liters: float
    verified_pm25_avoided_grams: float
    verified_nox_avoided_grams: float
    category_distribution: Dict[str, float]
    goals: List[SustainabilityGoalItem]
    recent_actions: List[SustainabilityActionItem]
    timestamp: str


