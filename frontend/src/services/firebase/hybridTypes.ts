/**
 * PRANVYRA — Firebase AI Logic Hybrid Inference Type Definitions
 *
 * Core types for on-device (Gemini Nano via Chrome Built-in AI) and
 * cloud fallback (Gemini via Firebase AI Logic) hybrid inference.
 */

export type InferenceSource = 'ON_DEVICE' | 'IN_CLOUD';

export type ModelInitStatus =
  | 'uninitialized'
  | 'checking_support'
  | 'downloading'
  | 'ready'
  | 'unsupported'
  | 'failed'
  | 'unconfigured';

export type AppCheckStatus =
  | 'uninitialized'
  | 'active'
  | 'debug'
  | 'failed'
  | 'unconfigured';

export type FirebaseConnectionStatus =
  | 'uninitialized'
  | 'configured'
  | 'connected'
  | 'error'
  | 'unconfigured';

export interface DownloadProgress {
  bytesLoaded: number;
  totalBytes: number;
  percentage: number;
  stage?: string;
}

export interface HybridInferenceResult<T = string> {
  content: T;
  inferenceSource: InferenceSource;
  modelName: string;
  latencyMs: number;
  timestamp: string;
  rawText?: string;
  cached?: boolean;
}

export interface HybridModelConfig {
  model: string;
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  preferOnDevice?: boolean;
}

export interface RemoteConfigValues {
  hybrid_ai_enabled: boolean;
  hybrid_prefer_on_device: boolean;
  hybrid_briefing_enabled: boolean;
  hybrid_family_guardian_enabled: boolean;
  hybrid_community_classification_enabled: boolean;
  hybrid_max_output_tokens: number;
}

export interface BrowserAiSupportStatus {
  hasChromeBuiltInAi: boolean;
  promptApiState: 'readily' | 'after-download' | 'no' | 'unsupported';
  gpuAvailable: boolean;
  storageEstimateMb?: number;
  summary: string;
}

export interface HybridInitializationState {
  firebaseStatus: FirebaseConnectionStatus;
  appCheckStatus: AppCheckStatus;
  browserSupport: BrowserAiSupportStatus;
  modelStatus: ModelInitStatus;
  downloadProgress: DownloadProgress | null;
  lastInferenceSource: InferenceSource | null;
  lastInferenceTimestamp: string | null;
  errorMessage: string | null;
  isInitializing: boolean;
  gestureCompleted: boolean;
}

// -------------------------------------------------------------
// Working Experiences Input & Structured Output Interfaces
// -------------------------------------------------------------

// Experience B: Private Clean-Air Briefing
export interface CleanAirBriefingRequest {
  city: string;
  aqi: number | null;
  category: string;
  dominantPollutant?: string;
  pm25?: number | null;
  pm10?: number | null;
  temperatureC?: number | null;
  windSpeedKmh?: number | null;
  humidityPct?: number | null;
  language: 'en' | 'hi';
}

export interface CleanAirBriefingOutput {
  headline: string;
  executiveSummary: string;
  recommendedMask: string;
  outdoorWindowAdvice: string;
  vulnerableGroupsNotice: string;
  ventilationGuidance: string;
  authoritativeDisclaimer: string;
}

// Experience C: Family Air Guardian AI
export interface FamilyGuardianAiRequest {
  city: string;
  aqi: number | null;
  category: string;
  householdMembers: {
    hasInfants: boolean;
    hasChildren: boolean;
    hasSeniors: boolean;
    hasAsthmaRespiratory: boolean;
    hasPregnant: boolean;
    hasPets: boolean;
    hasOutdoorWorkers: boolean;
  };
  livingConditions: {
    commuteMode: string;
    cookingStyle: string;
    ventilationHabits: string;
  };
  language: 'en' | 'hi';
}

export interface FamilyGuardianAiOutput {
  vulnerabilityOverview: string;
  urgentProtectiveSteps: Array<{
    targetMember: string;
    action: string;
    timing: string;
    costEstimate: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  indoorAirGuidance: string;
  commuteAdjustment: string;
  healthSafetyNote: string;
}

// Experience D: Pollution Exposure Intelligence
export interface ExposureAiRequest {
  city: string;
  activityType: 'rest' | 'walking' | 'cycling' | 'running' | 'outdoor_manual_work';
  durationMinutes: number;
  pm25Concentration: number | null;
  cpcbAqi: number | null;
  category: string;
  language: 'en' | 'hi';
}

export interface ExposureAiOutput {
  cumulativeDoseInterpretation: string;
  respiratoryBurdenLevel: 'low' | 'moderate' | 'elevated' | 'severe' | 'hazardous';
  optimalReschedulingWindow: string;
  practicalHarmReduction: string[];
  safeThresholdComparison: string;
}

// Experience E: Community Report Intelligence
export interface CommunityReportAiRequest {
  title: string;
  description: string;
  category: string;
  observedSmellOdor: boolean;
  visibleSmoke: boolean;
  city: string;
  neighborhood?: string;
  language: 'en' | 'hi';
}

export interface CommunityReportAiOutput {
  triageSummary: string;
  estimatedSeverity: 'Low' | 'Moderate' | 'High' | 'Critical';
  probablePollutantTypes: string[];
  recommendedMunicipalBody: string;
  recommendedCitizenSafetySteps: string[];
  regulatoryNotice: string; // Strictly preserving UNVERIFIED status
}
