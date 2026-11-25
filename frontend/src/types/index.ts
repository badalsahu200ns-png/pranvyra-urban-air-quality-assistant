export type Language = 'en' | 'hi';

export type NavTab =
  | 'overview'
  | 'air-intelligence'
  | 'live-map'
  | 'family-planner'
  | 'air-to-action'
  | 'indoor-air'
  | 'daily-routine'
  | 'community'
  | 'green-impact'
  | 'evidence-ledger'
  | 'ai-copilot'
  | 'settings';

export interface LocationInfo {
  name: string;
  state?: string;
  country: string;
  latitude: floatNumber;
  longitude: floatNumber;
}

export type floatNumber = number;

export interface MonitoringStation {
  id: string;
  name: string;
  city: string;
  state: string;
  latitude?: number | null;
  longitude?: number | null;
  distance_km: number;
  last_updated: string;
  source: string;
  provenance: string;
}

export interface ObservationRecord {
  provider: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  pollutant: string;
  concentration: number | null;
  unit: string;
  observation_timestamp: string | null;
  retrieval_timestamp: string;
  observation_type: string;
  source_attribution: string;
  data_freshness: string;
  missing_data_status: string;
  validation_status: string;
}

export interface Pollutants {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  co: number | null;
  o3: number | null;
}

export interface WeatherData {
  temperature_c: number | null;
  relative_humidity: number | null;
  wind_speed_kmh: number | null;
  wind_direction_deg?: number | null;
  weather_condition: string;
  uv_index?: number | null;
  last_updated?: string | null;
  status?: string;
}

export interface AirQualityCurrentResponse {
  status?: string;
  error_detail?: string | null;
  location: LocationInfo;
  aqi: number | null;
  category: string;
  category_hi: string;
  color: string;
  dominant_pollutant: string;
  advisory_en: string;
  advisory_hi: string;
  pollutants: Pollutants;
  sub_indices: Record<string, number | null>;
  weather: WeatherData;
  nearby_stations: MonitoringStation[];
  source: string;
  provenance: string;
  observation_type?: string;
  observation_timestamp?: string | null;
  retrieval_timestamp?: string | null;
  freshness_status?: string;
  missing_data_status?: string;
  validation_status?: string;
  observations?: ObservationRecord[];
  timestamp: string;
  is_scenario: boolean;
  missing_data_warnings: string[];
}

export interface HourlyForecastPoint {
  timestamp: string;
  hour_label: string;
  aqi: number | null;
  pm25: number | null;
  pm10: number | null;
  category: string;
  temperature_c: number | null;
}

export interface DailyForecastPoint {
  date: string;
  day_label: string;
  min_aqi: number | null;
  max_aqi: number | null;
  avg_aqi: number | null;
  category: string;
  primary_risk_period: string;
}

export interface AirQualityForecastResponse {
  status?: string;
  error_detail?: string | null;
  location: LocationInfo;
  hourly_trends: HourlyForecastPoint[];
  daily_projections: DailyForecastPoint[];
  forecast_provenance: string;
  observation_type?: string;
  generated_at: string;
  warnings?: string[];
}

export interface SimulationResponse {
  scenario_name: string;
  aqi: number;
  category: string;
  category_hi: string;
  color: string;
  dominant_pollutant: string;
  sub_indices: Record<string, number | null>;
  advisory_en: string;
  advisory_hi: string;
  is_scenario: boolean;
  provenance_warning: string;
}

export interface FamilyProfile {
  infants: boolean;
  school_children: boolean;
  adults: boolean;
  senior_citizens: boolean;
  respiratory_sensitivities: boolean;
  pregnant_members: boolean;
  pets: boolean;
  two_wheeler_commute: boolean;
  car_commute: boolean;
  public_transit: boolean;
  walking_cycling: boolean;
  outdoor_exercise: boolean;
  school_travel: boolean;
  home_cooking_fire: boolean;
  incense_mosquito_coils: boolean;
}

export interface ActionableGuidanceItem {
  id: string;
  target_group: string;
  priority: 'Critical' | 'High' | 'Moderate' | 'Advisory';
  title_en: string;
  title_hi: string;
  action_en: string;
  action_hi: string;
  scientific_rationale: string;
  budget_tier: string;
}

export interface FamilyGuidanceResponse {
  aqi_context: number;
  aqi_category: string;
  profile_summary: string;
  risk_level: string;
  recommendations: ActionableGuidanceItem[];
  medical_disclaimer: string;
}

export interface IndoorMitigationItem {
  title_en: string;
  title_hi: string;
  description_en: string;
  description_hi: string;
  budget_category: string;
  impact_level: string;
  caution_note?: string;
}

export interface EvidenceRecord {
  rule_id: string;
  data_source: string;
  observation_timestamp: string | null;
  evaluated_at: string;
  relevant_pollutant: string;
  pollutant_value: number | null;
  pollutant_unit: string;
  data_classification: 'MEASURED' | 'MODELLED' | 'FORECAST' | 'USER_INPUT' | 'QUALITATIVE' | 'UNAVAILABLE';
  calculation_assumptions: string;
  reason: string;
  confidence: 'HIGH' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_DATA';
  limitations: string;
}

export interface IndoorAirAuditResponse {
  room_type: string;
  assessment_type?: string;
  estimated_risk_score: number;
  estimated_risk_label: string;
  color: string;
  sensor_notice: string;
  plant_nuance_note: string;
  evidence_record?: EvidenceRecord;
  interventions_by_budget: Record<string, IndoorMitigationItem[]>;
}

export interface TimeSlotGuidance {
  slot_id: string;
  time_window: string;
  time_window_hi: string;
  expected_aqi_behavior: string;
  recommendation_en: string;
  recommendation_hi: string;
  activity_type: string;
  outdoor_suitability: 'Safe' | 'Caution' | 'Avoid' | 'Strictly Avoid' | 'Safe (Indoors)';
  scientific_why: string;
  evidence_record?: EvidenceRecord;
}

export interface DailyRoutineResponse {
  city: string;
  current_aqi: number;
  slots: TimeSlotGuidance[];
  generated_at: string;
  optimal_exercise_window?: string;
  optimal_exercise_window_hi?: string;
  dispersion_factor_summary?: string;
}

export interface GreenImpactResponse {
  action_type: string;
  co2e_avoided_kg_monthly: number;
  co2e_avoided_kg_annual: number;
  monthly_financial_savings_inr: number;
  annual_financial_savings_inr: number;
  fuel_saved_liters_monthly: number;
  local_pollutants_reduced_grams: {
    pm25: number;
    no2: number;
  };
  methodology_and_assumptions: string;
  ghg_vs_air_quality_note: string;
}

export interface CopilotEvidence {
  aqi?: number;
  category?: string;
  dominant_pollutant?: string;
  location?: string;
  provenance?: string;
}

export interface CopilotChatResponse {
  summary: string;
  language: string;
  current_evidence?: CopilotEvidence;
  recommendations: string[];
  cited_rule_ids?: string[];
  explanation: string;
  confidence_and_limitations: string;
  sources: string[];
  tool_calls_executed: string[];
  engine_mode?: 'gemini_verified' | 'deterministic_fallback';
  fallback_reason?: string | null;
}

export interface CommunityReport {
  report_id: string;
  city: string;
  locality: string;
  hazard_type: string;
  description: string;
  timestamp: string;
  status: 'UNVERIFIED' | 'VALIDATED';
  privacy_verified?: boolean;
}

export interface RwaAdvisoryResponse {
  rwa_name: string;
  aqi_category_verified?: string;
  whatsapp_message: string;
  action_checklist: string[];
  privacy_notice?: string;
  generated_at: string;
}

export interface FeedbackSubmission {
  username: string;
  email: string;
  phone?: string;
  category: string;
  message: string;
}

export interface FeedbackResponse {
  status: string;
  reference_id: string;
  message: string;
  recipient_email: string;
  timestamp: string;
}


// Voice Intelligence & Speech Engine
export type VoiceState = 
  | 'DISCONNECTED'
  | 'CONNECTING'
  | 'LISTENING'
  | 'TRANSCRIBING'
  | 'PROCESSING'
  | 'THINKING'
  | 'EXECUTING_TOOLS'
  | 'SPEAKING'
  | 'INTERRUPTED'
  | 'MUTED'
  | 'ERROR';

export type VoiceProvider = 'elevenlabs' | 'web_speech_api' | 'text_fallback';

export interface VoiceSessionData {
  status: 'ok' | 'fallback' | 'error';
  provider: 'elevenlabs' | 'web_speech_api';
  signed_url?: string;
  agent_id?: string;
  expires_in_seconds?: number;
  message?: string;
  supported_languages: string[];
}

export interface VoiceQueryResponseData {
  transcript: string;
  spoken_text: string;
  display_summary: string;
  recommendations: string[];
  current_evidence?: CopilotEvidence;
  language: string;
  provider: string;
  audio_base64?: string;
}

export interface DailyBriefingData {
  status?: string;
  city: string;
  generated_at: string;
  aqi: number | null;
  category: string;
  category_hi: string;
  color: string;
  dominant_pollutant: string;
  provenance?: string | null;
  components: {
    current_conditions: string;
    dominant_pollutant_concern: string;
    outdoor_activity_window: string;
    family_precautions: string;
    indoor_ventilation_guidance: string;
    sustainable_action: string;
  };
  spoken_briefing_en: string;
  spoken_briefing_hi: string;
  optimal_activity_window: string;
  optimal_activity_window_hi: string;
}

// Live Weather Intelligence
export interface WeatherCurrentInfo {
  temperature_c: number;
  apparent_temperature_c: number;
  relative_humidity: number;
  wind_speed_kmh: number;
  wind_direction_deg: number;
  weather_code: number;
  weather_condition: string;
  weather_condition_hi: string;
  precipitation_mm: number;
  precipitation_probability: number;
  temp_max_c: number;
  temp_min_c: number;
  sunrise: string;
  sunset: string;
  uv_index?: number | null;
  last_updated?: string;
}

export interface WeatherAirQualityInteraction {
  summary_en: string;
  summary_hi: string;
  dispersion_potential: string;
  inversion_risk: string;
  rain_washout_effect: string;
  humidity_impact: string;
}

export interface WeatherHourlyPoint {
  time: string;
  hour_label: string;
  temperature_c: number;
  apparent_temperature_c: number;
  relative_humidity: number;
  precipitation_probability: number;
  weather_code: number;
  weather_condition: string;
  wind_speed_kmh: number;
}

export interface WeatherDailyPoint {
  date: string;
  day_label: string;
  temp_max_c: number;
  temp_min_c: number;
  precipitation_probability_max: number;
  weather_code: number;
  weather_condition: string;
  weather_condition_hi?: string;
  sunrise: string;
  sunset: string;
}

export interface WeatherCurrentResponse {
  status?: string;
  error_detail?: string | null;
  city?: string;
  location?: LocationInfo;
  current?: WeatherCurrentInfo | null;
  weather?: WeatherCurrentInfo | null;
  interaction?: WeatherAirQualityInteraction | null;
  weather_air_quality_interaction_en?: string;
  weather_air_quality_interaction_hi?: string;
  timestamp?: string;
  provider?: string;
  source?: string;
  provenance: string;
  is_live?: boolean;
  is_cached?: boolean;
}

export interface WeatherHourlyResponse {
  status?: string;
  error_detail?: string | null;
  city?: string;
  location?: LocationInfo;
  hourly: WeatherHourlyPoint[];
  provider?: string;
  source?: string;
  provenance?: string;
  timestamp?: string;
}

export interface WeatherForecastResponse {
  status?: string;
  error_detail?: string | null;
  city?: string;
  location?: LocationInfo;
  daily: WeatherDailyPoint[];
  provider?: string;
  source?: string;
  provenance?: string;
  timestamp?: string;
}

// Personalized Voice Greeting
export interface GreetingResponseData {
  slot: 'morning' | 'afternoon' | 'evening' | 'night';
  salutation?: string;
  salutation_hi?: string;
  base_greeting_en?: string;
  base_greeting_hi?: string;
  spoken_greeting?: string;
  text_en?: string;
  text_hi?: string;
  spoken_text?: string;
  spoken_text_hi?: string;
  preferred_name: string | null;
  ist_time?: string;
  local_time_ist?: string;
  minute_of_day?: number;
  language: string;
  audio_base64?: string;
}

// Theme & Appearance
export type ThemeMode = 'dark' | 'light' | 'system' | 'nature';
export type AccentColor = 'emerald' | 'cyan' | 'teal' | 'amber' | 'purple';

export interface ThemeConfig {
  mode: ThemeMode;
  accent: AccentColor;
  customBgDataUrl?: string | null;
  bgOpacity: number; // 0.05 to 1.0, default 0.25
  bgBlur: number; // 0 to 20, default 4
  highContrast: boolean;
}

// Family Air Guardian & Family Air Twin
export interface GuardianAction {
  id: string;
  title: string;
  title_hi: string;
  priority: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  why_it_matters: string;
  why_it_matters_hi: string;
  applies_to: string;
  applies_to_hi: string;
  timing_window: string;
  timing_window_hi: string;
  estimated_effort: string; // e.g. "2 mins"
  cost_tier: 'FREE' | 'UNDER_500' | 'MODERATE';
  cost_description: string;
  scientific_evidence: string;
  source_timestamp: string;
  limitations: string;
  evidence_record?: EvidenceRecord;
}

export interface FamilyGuardianProfile {
  infants: boolean;
  school_children: boolean;
  adults: boolean;
  senior_citizens: boolean;
  respiratory_sensitivities: boolean;
  pregnant_members: boolean;
  pets: boolean;
  outdoor_workers: boolean;
  household_size?: number;
  school_timings?: string;
  work_timings?: string;
  commute_mode?: 'two_wheeler' | 'public_transit' | 'car' | 'walking_cycling' | 'work_from_home';
  commute_duration_mins?: number;
  outdoor_exercise_time?: 'early_morning' | 'afternoon' | 'evening' | 'night' | 'none';
  exercise_duration_mins?: number;
  walking_schedule?: string;
  cooking_style?: 'lpg_exhaust' | 'lpg_no_exhaust' | 'chulha_solid_fuel';
  cooking_duration_mins?: number;
  incense_or_coils?: boolean;
  ventilation_habits?: 'closed_windows' | 'morning_ventilation' | 'afternoon_ventilation' | 'always_open';
  budget_preference?: 'zero' | 'under_500' | 'under_1000' | 'under_5000' | 'above_5000';
}

export interface RoutineComparisonSlot {
  slot_id: string;
  label_en: string;
  label_hi: string;
  time_block: string;
  current_routine_en: string;
  current_routine_hi: string;
  recommended_routine_en: string;
  recommended_routine_hi: string;
  change_summary_en: string;
  change_summary_hi: string;
  cost_tier: 'FREE' | 'UNDER_500' | 'MODERATE';
  estimated_cost_inr: number;
  cost_label: string;
  priority: 'CRITICAL' | 'HIGH' | 'MODERATE' | 'LOW';
  applies_to: string;
  current_exposure_ug_h_m3: number | null;
  recommended_exposure_ug_h_m3: number | null;
  exposure_formula: string;
  evidence_record: EvidenceRecord;
}

export interface ImpactComparisonActivity {
  slot_id: string;
  label: string;
  current_exposure: number;
  recommended_exposure: number;
  formula: string;
  rule_id: string;
}

export interface BeforeAfterImpactComparison {
  calculation_status: 'COMPUTED' | 'INSUFFICIENT_DATA';
  insufficient_data_reason: string | null;
  data_basis: 'LIVE_HOURLY_FORECAST_PM25' | 'CURRENT_MODELLED_PM25_ONLY' | 'UNAVAILABLE';
  current_daily_exposure_ug_h_m3: number | null;
  recommended_daily_exposure_ug_h_m3: number | null;
  delta_ug_h_m3: number | null;
  delta_percent: number | null;
  activities: ImpactComparisonActivity[];
  formula_used: string;
  limitations: string;
}

export interface FamilyTwinResponse {
  city: string;
  current_aqi: number | null;
  category: string;
  category_hi: string;
  pm25_ugm3: number | null;
  data_classification: EvidenceRecord['data_classification'];
  data_source: string;
  observation_timestamp: string | null;
  evaluated_at: string;
  generated_at: string;
  cleanest_window: string;
  cleanest_window_pm25: number | null;
  budget_summary: {
    free_actions_count: number;
    low_cost_actions_count: number;
    estimated_one_time_cost_inr: number;
    budget_tier_selected: string;
  };
  household_summary_en: string;
  household_summary_hi: string;
  routine_comparison: RoutineComparisonSlot[];
  impact_comparison: BeforeAfterImpactComparison;
  medical_disclaimer: string;
}

export interface FamilyGuardianResponse {
  city: string;
  current_aqi: number;
  category: string;
  actions: GuardianAction[];
  household_summary_en: string;
  household_summary_hi: string;
  generated_at: string;
}

// Indoor Air Action Engine (Room-Check Evaluation & Standard Measurement Schema)
export type ParameterStatus = 'GREEN' | 'YELLOW' | 'RED' | 'UNKNOWN';

export interface ParameterEvaluation {
  parameter: string;
  parameter_label: string;
  reading: number | null;
  unit: string;
  status: ParameterStatus;
  threshold_reference: string;
  threshold_source: string;
  explanation: string;
  explanation_hi: string;
  action_recommendation: string;
  action_recommendation_hi: string;
  confidence: string;
  limitations: string;
}

export interface IndoorSensorReading {
  room_id: string;
  room_name: string;
  device_id?: string;
  timestamp: string;
  co2_ppm?: number | null;
  pm25_ugm3?: number | null;
  pm10_ugm3?: number | null;
  temperature_c?: number | null;
  relative_humidity_pct?: number | null;
  voc_index?: number | null;
  voc_measurement_type?: string;
  source: 'MANUAL_ENTRY' | 'CSV_UPLOAD' | 'HTTP_JSON_SENSOR' | 'USER_REPORTED_ESTIMATE';
  sensor_model?: string;
  calibration_status?: string;
  measurement_quality?: string;
  photo_url?: string | null;
  photo_observations?: string[];
  user_reported_conditions?: string[];
}

export interface RoomActionItem {
  id: string;
  title: string;
  category: 'IMMEDIATE' | 'FREE' | 'LOW_COST' | 'EQUIPMENT';
  cost_estimate: string;
  step_by_step: string[];
  what_to_avoid: string;
  verification_method: string;
  scientific_evidence: string;
  evidence_source: string;
  completed?: boolean;
}

export interface RoomEvaluationResponse {
  room_id: string;
  room_name: string;
  overall_status: ParameterStatus;
  overall_summary_en: string;
  overall_summary_hi: string;
  input_classification?: 'MEASURED_SENSOR' | 'USER_INPUT' | 'QUALITATIVE_OBSERVATION';
  input_classification_label?: string;
  evidence_record?: EvidenceRecord;
  parameters: ParameterEvaluation[];
  what_we_found: string[];
  likely_sources: string[];
  immediate_actions: RoomActionItem[];
  free_solutions: RoomActionItem[];
  low_cost_solutions: RoomActionItem[];
  equipment_solutions: RoomActionItem[];
  disclaimers: string[];
  timestamp: string;
}

// Personal Exposure Intelligence (from AirSafe physical modeling)
export type ActivityIntensity = 'RESTING' | 'WALKING' | 'RUNNING' | 'CYCLING' | 'OUTDOOR_WORK' | 'COMMUTING';

export interface ActivityExposureRecord {
  id: string;
  activity_type: ActivityIntensity;
  duration_minutes: number;
  time_of_day: string;
  location: string;
  pm25_ugm3: number;
  concentration_time_indicator: number; // pm25 * (duration / 60) in ug·h/m³
  activity_adjusted_indicator: number; // with ventilation volume multiplier
  comparison_note: string;
  alternative_window?: string;
  timestamp: string;
}

// Exposure-Aware Route Planner (from AQI-Navigation & Green Paths)
export interface RouteWaypointSample {
  latitude: number;
  longitude: number;
  sample_distance_km: number;
  pm25_concentration?: number | null;
  nearest_station_name?: string;
  nearest_station_distance_km?: number;
  freshness_minutes?: number;
}

export interface RouteOption {
  route_id: string;
  route_name: string; // e.g., "Shortest Route (via Arterial Highway)" vs "Green Bypass"
  travel_mode: 'WALKING' | 'CYCLING' | 'DRIVING';
  distance_km: number;
  duration_minutes: number;
  average_pm25: number | null;
  estimated_exposure_indicator: number | null; // ug·h/m³
  traffic_proximity_risk: 'HIGH' | 'MODERATE' | 'LOW';
  data_coverage_percentage: number;
  uncertainty_rating: 'LOW' | 'MODERATE' | 'HIGH';
  coverage_summary: string;
  waypoints: RouteWaypointSample[];
  polyline_coords: [number, number][];
}

export interface RouteComparisonResponse {
  origin: string;
  destination: string;
  departure_time: string;
  travel_mode: 'WALKING' | 'CYCLING' | 'DRIVING';
  routes: RouteOption[];
  recommended_route_id?: string | null;
  comparison_methodology: string;
  limitations_disclosure: string;
  has_sufficient_coverage: boolean;
}

// ====================================================
// Personal Sustainability Impact Tracker Types
// ====================================================
export type SustainabilityCategory =
  | 'TRANSPORT'
  | 'WASTE_MANAGEMENT'
  | 'HOUSEHOLD_ENERGY'
  | 'WATER_CONSERVATION'
  | 'GREEN_HABITS';

export type ActionLifecycleState =
  | 'SIMULATED'
  | 'COMMITTED'
  | 'USER_REPORTED_COMPLETED'
  | 'EVIDENCE_ATTACHED'
  | 'VERIFICATION_PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'EXPIRED';

export interface SustainabilityMetricBreakdown {
  co2e_avoided_kg_monthly: number;
  co2e_avoided_kg_annual: number;
  fuel_saved_liters_monthly: number;
  electricity_saved_kwh_monthly: number;
  monthly_financial_savings_inr: number;
  annual_financial_savings_inr: number;
  pm25_avoided_grams_monthly: number;
  nox_avoided_grams_monthly: number;
  methane_avoided_kg_monthly: number;
  water_saved_liters_monthly: number;
}

export interface SustainabilitySimulateResponse {
  category: SustainabilityCategory;
  action_type: string;
  title: string;
  metrics: SustainabilityMetricBreakdown;
  formula_applied: string;
  emission_factor_used: string;
  benchmark_source: string;
  reference_year: string;
  limitations: string;
  lifecycle_state: ActionLifecycleState;
}

export interface SustainabilityActionItem {
  id: string;
  category: SustainabilityCategory;
  action_type: string;
  title: string;
  target_frequency: string;
  state: ActionLifecycleState;
  metrics: SustainabilityMetricBreakdown;
  committed_at?: string;
  completed_at?: string;
  evidence_id?: string;
  evidence_summary?: string;
  verification_score?: number;
  verification_notes?: string;
}

export interface SustainabilityGoalItem {
  id: string;
  title: string;
  category: string;
  metric_target: number;
  metric_unit: string;
  timeframe: 'WEEKLY' | 'MONTHLY';
  current_value: number;
  status: 'IN_PROGRESS' | 'ACHIEVED' | 'AT_RISK';
}

export interface PersonalImpactSummary {
  total_actions_tracked: number;
  streak_weeks: number;
  active_commitments_count: number;
  completed_actions_count: number;
  verified_actions_count: number;
  simulated_co2e_kg: number;
  reported_co2e_kg: number;
  verified_co2e_kg: number;
  verified_fuel_liters: number;
  verified_electricity_kwh: number;
  verified_financial_savings_inr: number;
  verified_water_saved_liters: number;
  verified_pm25_avoided_grams: number;
  verified_nox_avoided_grams: number;
  category_distribution: Record<string, number>;
  goals: SustainabilityGoalItem[];
  recent_actions: SustainabilityActionItem[];
  timestamp: string;
}

export interface MethodologyFactorItem {
  category: string;
  action_type: string;
  factor_name: string;
  emission_factor: string;
  source: string;
  reference_year: string;
  limitations: string;
}

export interface EvidenceVerificationRecord {
  evidence_id: string;
  action_id: string;
  evidence_type: string;
  status: string;
  completeness_score: number;
  pii_check_passed: boolean;
  audit_notes: string;
  verified_at: string;
  verifier: string;
}

export interface DecisionAnswer {
  id: string;
  answer: string;
  confidence: number;
  reasoning: string;
  status: 'CONFIDENT' | 'UNKNOWN' | 'REVIEW_REQUIRED';
}

export interface DecisionsResponse {
  use_case: string;
  model: string;
  status: string;
  overall_confidence: number;
  answers: DecisionAnswer[];
  timestamp: string;
  provenance: string;
}

export interface AqiAlertConfig {
  enabled: boolean;
  threshold: number;
  showPushToast: boolean;
}

// Google Maps Platform Air Quality Map & Personalized User Avatar
export type AvatarPreference = 'neutral' | 'male' | 'female';

export interface UserSelectedMapLocation {
  latitude: number;
  longitude: number;
  selectedAt: string;
  label: string;
  isVerifiedAddress: false;
}

export interface MapStationRecord {
  station_id: string;
  station_name: string;
  city: string;
  state: string;
  latitude: number;
  longitude: number;
  distance_km: number;
  aqi: number | null;
  aqi_category: string;
  aqi_category_hi?: string;
  pollutants: Pollutants;
  source: string;
  measured_at: string | null;
  data_classification: 'MEASURED' | 'MODELLED' | 'REFERENCE_REGISTRY' | 'UNAVAILABLE';
  data_status: 'available' | 'stale' | 'metadata_only' | 'unavailable';
  is_regional_model?: boolean;
}

export interface MapStationsResponse {
  status: 'ok' | 'partial' | 'unavailable' | 'not_found' | 'error';
  error_detail?: string | null;
  location: LocationInfo | null;
  stations: MapStationRecord[];
  station_counts?: {
    total: number;
    measured: number;
    modelled: number;
    metadata_only: number;
    unavailable: number;
  };
  rejected_invalid_count?: number;
  source_summary: string;
  retrieved_at: string;
  warnings: string[];
}

export interface MapsClientConfig {
  apiKey: string;
  mapId: string;
  configured: boolean;
}

export type MapLayerMode = 'all' | 'aqi' | 'pm25' | 'pm10' | 'coverage';
export type MapAvailabilityFilter = 'all' | 'with_readings' | 'metadata_only';

