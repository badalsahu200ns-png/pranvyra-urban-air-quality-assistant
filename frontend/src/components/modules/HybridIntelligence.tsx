import React, { useState, useEffect } from 'react';
import {
  Cpu,
  Cloud,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Zap,
  Activity,
  Users,
  Compass,
  AlertTriangle,
  RefreshCw,
  Info,
  Clock,
  ArrowRight,
  HardDrive,
  CheckCircle2,
  XCircle,
  HelpCircle,
  FileText
} from 'lucide-react';
import { AirQualityCurrentResponse, Language } from '../../types';
import {
  subscribeHybridEngine,
  getHybridEngineState,
  initializeDeviceModelWithGesture,
  generateCleanAirBriefing,
  generateFamilyGuardianAdvice,
  generateExposureIntelligence,
  generateCommunityReportTriage,
  HybridInitializationState,
  InferenceSource,
  CleanAirBriefingOutput,
  FamilyGuardianAiOutput,
  ExposureAiOutput,
  CommunityReportAiOutput,
  DownloadProgress,
} from '../../services/firebase';

interface HybridIntelligenceProps {
  language: Language;
  currentCity: string;
  currentAqi: number | null;
  currentData: AirQualityCurrentResponse | null;
}

export const HybridIntelligence: React.FC<HybridIntelligenceProps> = ({
  language,
  currentCity,
  currentAqi,
  currentData,
}) => {
  const isHi = language === 'hi';

  // Engine state subscription
  const [engineState, setEngineState] = useState<HybridInitializationState>(getHybridEngineState);
  const [activeSubTab, setActiveSubTab] = useState<'init' | 'briefing' | 'family' | 'exposure' | 'community'>('init');

  useEffect(() => {
    const unsubscribe = subscribeHybridEngine((state) => {
      setEngineState(state);
    });
    return unsubscribe;
  }, []);

  // -------------------------------------------------------------
  // Experience B: Briefing State
  // -------------------------------------------------------------
  const [briefingOutput, setBriefingOutput] = useState<CleanAirBriefingOutput | null>(null);
  const [briefingSource, setBriefingSource] = useState<InferenceSource | null>(null);
  const [briefingLatency, setBriefingLatency] = useState<number | null>(null);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  const handleGenerateBriefing = async () => {
    setIsBriefingLoading(true);
    setBriefingError(null);
    try {
      const res = await generateCleanAirBriefing({
        city: currentCity,
        aqi: currentAqi,
        category: currentData?.category || (currentAqi ? 'Moderate' : 'Unavailable'),
        dominantPollutant: currentData?.dominant_pollutant || 'PM2.5',
        pm25: currentData?.pollutants?.pm25 ?? null,
        pm10: currentData?.pollutants?.pm10 ?? null,
        temperatureC: currentData?.weather?.temperature_c ?? null,
        windSpeedKmh: currentData?.weather?.wind_speed_kmh ?? null,
        humidityPct: currentData?.weather?.relative_humidity ?? null,
        language,
      });
      setBriefingOutput(res.content);
      setBriefingSource(res.inferenceSource);
      setBriefingLatency(res.latencyMs);
    } catch (err: any) {
      setBriefingError(err?.message || 'Failed to generate clean-air briefing');
    } finally {
      setIsBriefingLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Experience C: Family Guardian State
  // -------------------------------------------------------------
  const [familyMembers, setFamilyMembers] = useState({
    hasInfants: false,
    hasChildren: true,
    hasSeniors: true,
    hasAsthmaRespiratory: false,
    hasPregnant: false,
    hasPets: false,
    hasOutdoorWorkers: false,
  });
  const [commuteMode, setCommuteMode] = useState('Two-Wheeler / Walking');
  const [cookingStyle, setCookingStyle] = useState('LPG with Kitchen Window');
  const [ventilationHabits, setVentilationHabits] = useState('Morning window opening');
  const [familyOutput, setFamilyOutput] = useState<FamilyGuardianAiOutput | null>(null);
  const [familySource, setFamilySource] = useState<InferenceSource | null>(null);
  const [familyLatency, setFamilyLatency] = useState<number | null>(null);
  const [isFamilyLoading, setIsFamilyLoading] = useState(false);
  const [familyError, setFamilyError] = useState<string | null>(null);

  const handleGenerateFamily = async () => {
    setIsFamilyLoading(true);
    setFamilyError(null);
    try {
      const res = await generateFamilyGuardianAdvice({
        city: currentCity,
        aqi: currentAqi,
        category: currentData?.category || 'Moderate',
        householdMembers: familyMembers,
        livingConditions: {
          commuteMode,
          cookingStyle,
          ventilationHabits,
        },
        language,
      });
      setFamilyOutput(res.content);
      setFamilySource(res.inferenceSource);
      setFamilyLatency(res.latencyMs);
    } catch (err: any) {
      setFamilyError(err?.message || 'Failed to generate family guardian guidance');
    } finally {
      setIsFamilyLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Experience D: Pollution Exposure State
  // -------------------------------------------------------------
  const [activityType, setActivityType] = useState<'rest' | 'walking' | 'cycling' | 'running' | 'outdoor_manual_work'>('walking');
  const [durationMinutes, setDurationMinutes] = useState<number>(45);
  const [exposureOutput, setExposureOutput] = useState<ExposureAiOutput | null>(null);
  const [exposureSource, setExposureSource] = useState<InferenceSource | null>(null);
  const [exposureLatency, setExposureLatency] = useState<number | null>(null);
  const [isExposureLoading, setIsExposureLoading] = useState(false);
  const [exposureError, setExposureError] = useState<string | null>(null);

  const handleGenerateExposure = async () => {
    setIsExposureLoading(true);
    setExposureError(null);
    try {
      const res = await generateExposureIntelligence({
        city: currentCity,
        activityType,
        durationMinutes,
        pm25Concentration: currentData?.pollutants?.pm25 ?? (currentAqi ? currentAqi * 0.6 : 65),
        cpcbAqi: currentAqi,
        category: currentData?.category || 'Moderate',
        language,
      });
      setExposureOutput(res.content);
      setExposureSource(res.inferenceSource);
      setExposureLatency(res.latencyMs);
    } catch (err: any) {
      setExposureError(err?.message || 'Failed to generate exposure intelligence');
    } finally {
      setIsExposureLoading(false);
    }
  };

  // -------------------------------------------------------------
  // Experience E: Community Report State
  // -------------------------------------------------------------
  const [reportTitle, setReportTitle] = useState('Open biomass & municipal waste burning in neighborhood');
  const [reportDesc, setReportDesc] = useState('Dense smoke entering residential apartments between 6 AM and 8 AM daily, strong acrid burning smell.');
  const [reportCategory, setReportCategory] = useState('Garbage & Biomass Burning');
  const [reportOdor, setReportOdor] = useState(true);
  const [reportSmoke, setReportSmoke] = useState(true);
  const [reportNeighborhood, setReportNeighborhood] = useState('Sector 4 / Main Market');
  const [communityOutput, setCommunityOutput] = useState<CommunityReportAiOutput | null>(null);
  const [communitySource, setCommunitySource] = useState<InferenceSource | null>(null);
  const [communityLatency, setCommunityLatency] = useState<number | null>(null);
  const [isCommunityLoading, setIsCommunityLoading] = useState(false);
  const [communityError, setCommunityError] = useState<string | null>(null);

  const handleGenerateCommunity = async () => {
    setIsCommunityLoading(true);
    setCommunityError(null);
    try {
      const res = await generateCommunityReportTriage({
        title: reportTitle,
        description: reportDesc,
        category: reportCategory,
        observedSmellOdor: reportOdor,
        visibleSmoke: reportSmoke,
        city: currentCity,
        neighborhood: reportNeighborhood,
        language,
      });
      setCommunityOutput(res.content);
      setCommunitySource(res.inferenceSource);
      setCommunityLatency(res.latencyMs);
    } catch (err: any) {
      setCommunityError(err?.message || 'Failed to triage community report');
    } finally {
      setIsCommunityLoading(false);
    }
  };

  // Gesture-triggered on-device initialization
  const handleTriggerInitialize = () => {
    initializeDeviceModelWithGesture();
  };

  const renderInferenceSourceBadge = (source: InferenceSource | null, latencyMs: number | null) => {
    if (!source) return null;
    const isOnDevice = source === 'ON_DEVICE';

    return (
      <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-token text-xs">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold ${
            isOnDevice
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-500/30'
              : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300 border border-indigo-500/30'
          }`}
        >
          {isOnDevice ? <Cpu className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
          {isOnDevice ? 'ON-DEVICE AI' : 'CLOUD AI'}
        </span>
        {latencyMs !== null && (
          <span className="text-ink-muted flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {latencyMs}ms
          </span>
        )}
        <span className="text-ink-secondary text-xs">
          {isOnDevice
            ? isHi
              ? 'स्थानीय ऑन-डिवाइस जेमिनी नैनो द्वारा निजी तौर पर संसाधित (शून्य क्लाउड टेलीमेट्री)।'
              : 'Processed privately on-device via Gemini Nano (zero prompt data sent to cloud).'
            : isHi
              ? 'सत्यापित ऐप चेक ओरिजिन के साथ फायरबेस एआई लॉजिक क्लाउड फॉलबैक (जेमिनी 3.5 फ्लैश लाइट) द्वारा संसाधित।'
              : 'Processed via Firebase AI Logic cloud fallback (Gemini 3.5 Flash Lite) with App Check origin verification.'}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Native Module Header */}
      <div className="bg-surface rounded-2xl border border-token p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-brand/10 text-brand">
                <Sparkles className="w-6 h-6" />
              </span>
              <h1 className="text-2xl font-black text-ink-primary tracking-tight">
                {isHi ? 'प्राणवीरा हाइब्रिड इंटेलिजेंस' : 'PRANVYRA HYBRID INTELLIGENCE'}
              </h1>
            </div>
            <p className="mt-2 text-sm text-ink-secondary max-w-2xl font-medium">
              {isHi
                ? 'निजी ऑन-डिवाइस बुद्धिमत्ता। शक्तिशाली क्लाउड फॉलबैक। एक संपूर्ण स्वच्छ-वायु अनुभव।'
                : 'Private on-device intelligence. Powerful cloud fallback. One clean-air experience.'}
            </p>
          </div>

          {/* Quick Engine Telemetry Capsule */}
          <div className="flex items-center gap-3 bg-surface-secondary/60 rounded-xl px-4 py-2.5 border border-token text-xs">
            <div>
              <span className="text-ink-muted block text-[10px] uppercase font-semibold">
                {isHi ? 'इन्फरेंस स्थिति' : 'Inference Source'}
              </span>
              <span className="font-bold flex items-center gap-1.5 text-ink-primary">
                {engineState.lastInferenceSource === 'ON_DEVICE' ? (
                  <>
                    <Cpu className="w-3.5 h-3.5 text-emerald-600" />
                    ON-DEVICE AI
                  </>
                ) : engineState.lastInferenceSource === 'IN_CLOUD' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-indigo-600" />
                    CLOUD AI
                  </>
                ) : (
                  <>
                    <Activity className="w-3.5 h-3.5 text-ink-muted" />
                    {isHi ? 'प्रतीक्षारत' : 'Standby'}
                  </>
                )}
              </span>
            </div>
            <div className="h-6 w-px bg-token" />
            <div>
              <span className="text-ink-muted block text-[10px] uppercase font-semibold">
                {isHi ? 'मॉडल स्थिति' : 'Model Status'}
              </span>
              <span className="font-bold text-ink-primary capitalize">
                {engineState.modelStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Architecture Visualization */}
        <div className="mt-6 pt-6 border-t border-token">
          <div className="text-xs font-bold text-ink-muted uppercase tracking-wider mb-3">
            {isHi ? 'हाइब्रिड आर्किटेक्चर पाइपलाइन' : 'Hybrid Inference Pipeline'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="bg-surface-secondary/70 p-3 rounded-xl border border-token flex flex-col items-center text-center">
              <span className="font-bold text-ink-primary">1. USER REQUEST</span>
              <span className="text-[11px] text-ink-muted mt-1">
                {isHi ? 'स्थानीय पर्यावरण डेटा' : 'Authoritative Air Telemetry'}
              </span>
            </div>
            <div className="bg-surface-secondary/70 p-3 rounded-xl border border-token flex flex-col items-center text-center">
              <span className="font-bold text-ink-primary">2. FIREBASE AI LOGIC</span>
              <span className="text-[11px] text-ink-muted mt-1">
                {isHi ? 'सुरक्षित ऐप चेक गेटवे' : 'App Check Verified Origin'}
              </span>
            </div>
            <div className="bg-surface-secondary/70 p-3 rounded-xl border border-token flex flex-col items-center text-center">
              <span className="font-bold text-brand">3. ON-DEVICE / CLOUD</span>
              <span className="text-[11px] text-ink-muted mt-1">
                {isHi ? 'जेमिनी नैनो / 3.5 फ्लैश लाइट' : 'Prefer Nano → Cloud Fallback'}
              </span>
            </div>
            <div className="bg-surface-secondary/70 p-3 rounded-xl border border-token flex flex-col items-center text-center">
              <span className="font-bold text-ink-primary">4. VERIFIED RESULT</span>
              <span className="text-[11px] text-ink-muted mt-1">
                {isHi ? 'सीपीईसीबी मानकीकृत उत्तर' : 'CPCB NAQI Compliant Action'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-token pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab('init')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
            activeSubTab === 'init'
              ? 'bg-brand text-brand-fg shadow-sm'
              : 'bg-surface text-ink-secondary border border-token hover:bg-surface-hover'
          }`}
        >
          <Cpu className="w-4 h-4" />
          {isHi ? 'A. हाइब्रिड इनिशियलाइज़ेशन सेंटर' : 'A. Hybrid AI Initialization Centre'}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('briefing')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
            activeSubTab === 'briefing'
              ? 'bg-brand text-brand-fg shadow-sm'
              : 'bg-surface text-ink-secondary border border-token hover:bg-surface-hover'
          }`}
        >
          <FileText className="w-4 h-4" />
          {isHi ? 'B. प्राइवेट क्लीन-एयर ब्रीफिंग' : 'B. Private Clean-Air Briefing'}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('family')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
            activeSubTab === 'family'
              ? 'bg-brand text-brand-fg shadow-sm'
              : 'bg-surface text-ink-secondary border border-token hover:bg-surface-hover'
          }`}
        >
          <Users className="w-4 h-4" />
          {isHi ? 'C. फैमिली एयर गार्जियन AI' : 'C. Family Air Guardian AI'}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('exposure')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
            activeSubTab === 'exposure'
              ? 'bg-brand text-brand-fg shadow-sm'
              : 'bg-surface text-ink-secondary border border-token hover:bg-surface-hover'
          }`}
        >
          <Activity className="w-4 h-4" />
          {isHi ? 'D. व्यक्तिगत प्रदूषण एक्सपोज़र' : 'D. Pollution Exposure Intelligence'}
        </button>
        <button
          type="button"
          onClick={() => setActiveSubTab('community')}
          className={`px-4 py-2 rounded-xl text-sm font-bold transition flex items-center gap-2 ${
            activeSubTab === 'community'
              ? 'bg-brand text-brand-fg shadow-sm'
              : 'bg-surface text-ink-secondary border border-token hover:bg-surface-hover'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          {isHi ? 'E. कम्युनिटी रिपोर्ट इंटेलिजेंस' : 'E. Community Report Intelligence'}
        </button>
      </div>

      {/* ========================================================= */}
      {/* EXPERIENCE A: Initialization Centre */}
      {/* ========================================================= */}
      {activeSubTab === 'init' && (
        <div className="bg-surface rounded-2xl border border-token p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary flex items-center gap-2">
                <Cpu className="w-5 h-5 text-brand" />
                {isHi ? 'हाइब्रिड AI इनिशियलाइज़ेशन सेंटर' : 'Hybrid AI Initialization Centre'}
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                {isHi
                  ? 'ऑन-डिवाइस जेमिनी नैनो डाउनलोड स्थिति, ब्राउज़र संगतता और फायरबेस ऐप चेक की पुष्टि करें।'
                  : 'Verify on-device Gemini Nano readiness, browser compatibility, and App Check origin security.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleTriggerInitialize}
              disabled={engineState.isInitializing}
              className="px-5 py-2.5 rounded-xl bg-brand text-brand-fg font-black text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {engineState.isInitializing ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {isHi ? 'इनिशियलाइज़ हो रहा है...' : 'INITIALIZING...'}
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  {isHi ? 'ऑन-डिवाइस AI इनिशियलाइज़ करें' : 'INITIALIZE ON-DEVICE AI'}
                </>
              )}
            </button>
          </div>

          {/* Status Diagnostic Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Firebase Connection Status */}
            <div className="p-4 rounded-xl bg-surface-secondary/50 border border-token space-y-2">
              <span className="text-xs font-semibold text-ink-muted uppercase block">
                {isHi ? 'फायरबेस कनेक्शन स्थिति' : 'Firebase Connection Status'}
              </span>
              <div className="flex items-center gap-2">
                {engineState.firebaseStatus === 'configured' || engineState.firebaseStatus === 'connected' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <HelpCircle className="w-5 h-5 text-amber-500" />
                )}
                <span className="font-bold text-ink-primary capitalize">
                  {engineState.firebaseStatus}
                </span>
              </div>
              <p className="text-xs text-ink-secondary">
                {engineState.firebaseStatus === 'configured' || engineState.firebaseStatus === 'connected'
                  ? 'Configured via Vite environment variables.'
                  : 'Requires VITE_FIREBASE_* credentials in .env for cloud fallback.'}
              </p>
            </div>

            {/* App Check Status */}
            <div className="p-4 rounded-xl bg-surface-secondary/50 border border-token space-y-2">
              <span className="text-xs font-semibold text-ink-muted uppercase block">
                {isHi ? 'ऐप चेक (App Check) स्थिति' : 'App Check Security Status'}
              </span>
              <div className="flex items-center gap-2">
                {engineState.appCheckStatus === 'active' || engineState.appCheckStatus === 'debug' ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-amber-500" />
                )}
                <span className="font-bold text-ink-primary capitalize">
                  {engineState.appCheckStatus}
                </span>
              </div>
              <p className="text-xs text-ink-secondary">
                {engineState.appCheckStatus === 'debug'
                  ? 'Development debug provider active.'
                  : engineState.appCheckStatus === 'active'
                  ? 'reCAPTCHA v3 verified origin active.'
                  : 'App Check will initialize automatically before cloud inference.'}
              </p>
            </div>

            {/* Browser Compatibility */}
            <div className="p-4 rounded-xl bg-surface-secondary/50 border border-token space-y-2">
              <span className="text-xs font-semibold text-ink-muted uppercase block">
                {isHi ? 'ब्राउज़र AI संगतता' : 'Browser Compatibility (Gemini Nano)'}
              </span>
              <div className="flex items-center gap-2">
                {engineState.browserSupport.promptApiState === 'readily' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : engineState.browserSupport.promptApiState === 'after-download' ? (
                  <HardDrive className="w-5 h-5 text-amber-500" />
                ) : (
                  <Info className="w-5 h-5 text-ink-muted" />
                )}
                <span className="font-bold text-ink-primary capitalize">
                  {engineState.browserSupport.promptApiState}
                </span>
              </div>
              <p className="text-xs text-ink-secondary">
                {engineState.browserSupport.summary}
              </p>
            </div>

            {/* On-Device Model Status */}
            <div className="p-4 rounded-xl bg-surface-secondary/50 border border-token space-y-2">
              <span className="text-xs font-semibold text-ink-muted uppercase block">
                {isHi ? 'ऑन-डिवाइस मॉडल स्थिति' : 'On-Device Model Status'}
              </span>
              <div className="flex items-center gap-2">
                <span className="font-bold text-ink-primary capitalize">
                  {engineState.modelStatus}
                </span>
              </div>
              <p className="text-xs text-ink-secondary">
                {engineState.gestureCompleted
                  ? 'Gesture completed. Model ready for hybrid inference.'
                  : 'Click INITIALIZE ON-DEVICE AI to prepare the local model.'}
              </p>
            </div>

            {/* Last Inference Source */}
            <div className="p-4 rounded-xl bg-surface-secondary/50 border border-token space-y-2">
              <span className="text-xs font-semibold text-ink-muted uppercase block">
                {isHi ? 'अंतिम इन्फरेंस स्रोत' : 'Last Inference Source'}
              </span>
              <div className="flex items-center gap-2">
                {engineState.lastInferenceSource ? (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      engineState.lastInferenceSource === 'ON_DEVICE'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                    }`}
                  >
                    {engineState.lastInferenceSource === 'ON_DEVICE' ? 'ON-DEVICE AI' : 'CLOUD AI'}
                  </span>
                ) : (
                  <span className="text-ink-muted text-xs">No inferences executed yet</span>
                )}
              </div>
              <p className="text-xs text-ink-secondary">
                {engineState.lastInferenceSource === 'ON_DEVICE'
                  ? 'Gemini Nano (zero cloud transmission).'
                  : engineState.lastInferenceSource === 'IN_CLOUD'
                  ? 'Gemini 3.5 Flash Lite via Firebase AI Logic.'
                  : 'Select an experience below to trigger inference.'}
              </p>
            </div>

            {/* Last Inference Timestamp */}
            <div className="p-4 rounded-xl bg-surface-secondary/50 border border-token space-y-2">
              <span className="text-xs font-semibold text-ink-muted uppercase block">
                {isHi ? 'अंतिम सफल समय' : 'Last Inference Timestamp'}
              </span>
              <span className="font-medium text-xs text-ink-primary font-mono block">
                {engineState.lastInferenceTimestamp
                  ? new Date(engineState.lastInferenceTimestamp).toLocaleString()
                  : '--'}
              </span>
              <p className="text-xs text-ink-secondary">
                Recorded upon successful query completion.
              </p>
            </div>
          </div>

          {/* Download Progress Bar if in progress */}
          {engineState.downloadProgress && (
            <div className="p-4 rounded-xl bg-surface-secondary border border-token space-y-2">
              <div className="flex justify-between text-xs font-semibold text-ink-primary">
                <span>{engineState.downloadProgress.stage || 'Downloading On-Device Model...'}</span>
                <span>{engineState.downloadProgress.percentage}%</span>
              </div>
              <div className="w-full bg-surface rounded-full h-2.5 overflow-hidden border border-token">
                <div
                  className="bg-brand h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${engineState.downloadProgress.percentage}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Message if any */}
          {engineState.errorMessage && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{engineState.errorMessage}</span>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* EXPERIENCE B: Private Clean-Air Briefing */}
      {/* ========================================================= */}
      {activeSubTab === 'briefing' && (
        <div className="bg-surface rounded-2xl border border-token p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary flex items-center gap-2">
                <FileText className="w-5 h-5 text-brand" />
                {isHi ? 'प्राइवेट क्लीन-एयर ब्रीफिंग' : 'Private Clean-Air Briefing'}
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                {isHi
                  ? `वास्तविक CPCB NAQI एवं मौसम डेटा के आधार पर ${currentCity} के लिए वैयक्तिकृत दैनिक स्वच्छ वायु सारांश।`
                  : `Personalized daily clean-air summary for ${currentCity} using authentic CPCB NAQI and weather telemetry.`}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateBriefing}
              disabled={isBriefingLoading}
              className="px-5 py-2.5 rounded-xl bg-brand text-brand-fg font-black text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {isBriefingLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {isHi ? 'ब्रीफिंग तैयार हो रही है...' : 'GENERATING...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {isHi ? 'दैनिक ब्रीफिंग बनाएं' : 'GENERATE BRIEFING'}
                </>
              )}
            </button>
          </div>

          {/* Live Data Context Pill */}
          <div className="flex flex-wrap gap-2 text-xs bg-surface-secondary/70 p-3 rounded-xl border border-token">
            <span className="font-semibold text-ink-primary">City: {currentCity}</span>
            <span>•</span>
            <span className="font-semibold text-brand">
              CPCB NAQI: {currentAqi ?? 'Unavailable'} ({currentData?.category || 'Moderate'})
            </span>
            <span>•</span>
            <span>PM2.5: {currentData?.pollutants?.pm25 ? `${currentData.pollutants.pm25} µg/m³` : 'N/A'}</span>
            <span>•</span>
            <span>Temp: {currentData?.weather?.temperature_c ? `${currentData.weather.temperature_c}°C` : 'N/A'}</span>
          </div>

          {briefingError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{briefingError}</span>
            </div>
          )}

          {briefingOutput && (
            <div className="space-y-4 pt-2">
              <div className="p-5 rounded-2xl bg-surface-secondary/40 border border-token space-y-4">
                <div className="border-b border-token pb-3">
                  <h3 className="text-base font-black text-ink-primary">
                    {briefingOutput.headline}
                  </h3>
                  <p className="text-sm text-ink-secondary mt-1">
                    {briefingOutput.executiveSummary}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'मास्क अनुशंसा' : 'Recommended Respirator'}
                    </span>
                    <p className="text-ink-secondary">{briefingOutput.recommendedMask}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'आउटडोर समय विंडो' : 'Outdoor Window Advice'}
                    </span>
                    <p className="text-ink-secondary">{briefingOutput.outdoorWindowAdvice}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'संवेदनशील समूह सूचना' : 'Vulnerable Groups Notice'}
                    </span>
                    <p className="text-ink-secondary">{briefingOutput.vulnerableGroupsNotice}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'कमरे का संवातन (Ventilation)' : 'Ventilation Guidance'}
                    </span>
                    <p className="text-ink-secondary">{briefingOutput.ventilationGuidance}</p>
                  </div>
                </div>

                <div className="text-[11px] text-ink-muted italic border-t border-token pt-2">
                  {briefingOutput.authoritativeDisclaimer}
                </div>

                {renderInferenceSourceBadge(briefingSource, briefingLatency)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* EXPERIENCE C: Family Air Guardian AI */}
      {/* ========================================================= */}
      {activeSubTab === 'family' && (
        <div className="bg-surface rounded-2xl border border-token p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary flex items-center gap-2">
                <Users className="w-5 h-5 text-brand" />
                {isHi ? 'फैमिली एयर गार्जियन AI' : 'Family Air Guardian AI'}
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                {isHi
                  ? 'पारिवारिक सदस्यों की आयु और स्वास्थ्य के अनुसार लक्षित स्वच्छ-वायु सुरक्षा कार्ययोजना।'
                  : 'Tailored clean-air protection plan tuned to your family members and daily exposure profiles.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateFamily}
              disabled={isFamilyLoading}
              className="px-5 py-2.5 rounded-xl bg-brand text-brand-fg font-black text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {isFamilyLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {isHi ? 'योजना बन रही है...' : 'ANALYZING...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {isHi ? 'पारिवारिक योजना बनाएं' : 'GENERATE FAMILY PLAN'}
                </>
              )}
            </button>
          </div>

          {/* Household Configuration Controls */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              { key: 'hasInfants', label: 'Infants (0-1 yr)' },
              { key: 'hasChildren', label: 'School Children' },
              { key: 'hasSeniors', label: 'Seniors (60+)' },
              { key: 'hasAsthmaRespiratory', label: 'Asthma / Respiratory' },
              { key: 'hasPregnant', label: 'Pregnant Women' },
              { key: 'hasPets', label: 'Domestic Pets' },
              { key: 'hasOutdoorWorkers', label: 'Outdoor Workers' },
            ].map((member) => (
              <label
                key={member.key}
                className="flex items-center gap-2 p-2.5 rounded-xl border border-token bg-surface-secondary/40 cursor-pointer hover:bg-surface-hover transition"
              >
                <input
                  type="checkbox"
                  checked={(familyMembers as any)[member.key]}
                  onChange={(e) =>
                    setFamilyMembers({
                      ...familyMembers,
                      [member.key]: e.target.checked,
                    })
                  }
                  className="rounded text-brand focus:ring-brand"
                />
                <span className="font-medium text-ink-primary">{member.label}</span>
              </label>
            ))}
          </div>

          {familyError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{familyError}</span>
            </div>
          )}

          {familyOutput && (
            <div className="space-y-4 pt-2">
              <div className="p-5 rounded-2xl bg-surface-secondary/40 border border-token space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wide">
                    {isHi ? 'जोखिम अवलोकन' : 'Vulnerability Assessment'}
                  </h3>
                  <p className="text-sm text-ink-secondary mt-1">
                    {familyOutput.vulnerabilityOverview}
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-ink-muted uppercase tracking-wider">
                    {isHi ? 'प्राथमिकता आधारित कदम' : 'Prioritized Protective Actions'}
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {familyOutput.urgentProtectiveSteps.map((step, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-surface border border-token space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-ink-primary bg-surface-secondary px-2 py-0.5 rounded">
                            {step.targetMember}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${
                              step.priority === 'high'
                                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {step.priority}
                          </span>
                        </div>
                        <p className="font-medium text-ink-primary">{step.action}</p>
                        <div className="flex justify-between text-ink-muted text-[11px] pt-1 border-t border-token">
                          <span>Timing: {step.timing}</span>
                          <span>Cost: {step.costEstimate}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-surface border border-token">
                    <span className="font-bold text-ink-primary block mb-1">
                      {isHi ? 'इनडोर वायु प्रबंधन' : 'Indoor Air Guidance'}
                    </span>
                    <p className="text-ink-secondary">{familyOutput.indoorAirGuidance}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-token">
                    <span className="font-bold text-ink-primary block mb-1">
                      {isHi ? 'सफर व स्कूल समायोजन' : 'Commute Adjustment'}
                    </span>
                    <p className="text-ink-secondary">{familyOutput.commuteAdjustment}</p>
                  </div>
                </div>

                <div className="text-[11px] text-ink-muted italic border-t border-token pt-2">
                  {familyOutput.healthSafetyNote}
                </div>

                {renderInferenceSourceBadge(familySource, familyLatency)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* EXPERIENCE D: Pollution Exposure Intelligence */}
      {/* ========================================================= */}
      {activeSubTab === 'exposure' && (
        <div className="bg-surface rounded-2xl border border-token p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-ink-primary flex items-center gap-2">
                <Activity className="w-5 h-5 text-brand" />
                {isHi ? 'प्रदूषण एक्सपोज़र इंटेलिजेंस' : 'Pollution Exposure Intelligence'}
              </h2>
              <p className="text-sm text-ink-secondary mt-1">
                {isHi
                  ? 'शारीरिक गतिविधि और अवधि के आधार पर AirSafe संचयी सांस खुराक (C × t) का मूल्यांकन।'
                  : 'Physics-based AirSafe cumulative dose (C × t) evaluation for outdoor physical activities.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateExposure}
              disabled={isExposureLoading}
              className="px-5 py-2.5 rounded-xl bg-brand text-brand-fg font-black text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {isExposureLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {isHi ? 'खुराक की गणना...' : 'CALCULATING...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {isHi ? 'एक्सपोज़र विश्लेषण करें' : 'ANALYZE EXPOSURE'}
                </>
              )}
            </button>
          </div>

          {/* Interactive Exposure Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-surface-secondary/40 p-4 rounded-xl border border-token text-xs">
            <div>
              <label className="font-bold text-ink-primary block mb-2">
                {isHi ? 'गतिविधि प्रकार (Activity Type)' : 'Activity Type'}
              </label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value as any)}
                className="w-full rounded-xl border border-token bg-surface px-3 py-2 text-ink-primary font-medium"
              >
                <option value="rest">Resting / Sedentary (6 L/min)</option>
                <option value="walking">Brisk Walking (18 L/min)</option>
                <option value="cycling">Urban Cycling (35 L/min)</option>
                <option value="running">Outdoor Jogging / Running (55 L/min)</option>
                <option value="outdoor_manual_work">Outdoor Manual Work (40 L/min)</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between font-bold text-ink-primary mb-2">
                <span>{isHi ? 'अवधि (Duration)' : 'Duration'}</span>
                <span>{durationMinutes} mins</span>
              </div>
              <input
                type="range"
                min={10}
                max={180}
                step={5}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full accent-brand"
              />
            </div>
          </div>

          {exposureError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{exposureError}</span>
            </div>
          )}

          {exposureOutput && (
            <div className="space-y-4 pt-2">
              <div className="p-5 rounded-2xl bg-surface-secondary/40 border border-token space-y-4">
                <div className="flex items-center justify-between border-b border-token pb-3">
                  <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wide">
                    {isHi ? 'संचयी श्वसन भार' : 'Cumulative Respiratory Burden'}
                  </h3>
                  <span
                    className={`px-3 py-1 rounded-full font-bold text-xs uppercase ${
                      exposureOutput.respiratoryBurdenLevel === 'hazardous' || exposureOutput.respiratoryBurdenLevel === 'severe'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {exposureOutput.respiratoryBurdenLevel}
                  </span>
                </div>

                <p className="text-sm text-ink-secondary">
                  {exposureOutput.cumulativeDoseInterpretation}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'पुनर्निर्धारण सुझाव' : 'Optimal Rescheduling Window'}
                    </span>
                    <p className="text-ink-secondary">{exposureOutput.optimalReschedulingWindow}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'मानक तुलना' : 'Safety Standard Comparison'}
                    </span>
                    <p className="text-ink-secondary">{exposureOutput.safeThresholdComparison}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-surface border border-token space-y-2 text-xs">
                  <span className="font-bold text-ink-primary block">
                    {isHi ? 'हानि न्यूनीकरण के उपाय' : 'Practical Harm Reduction Measures'}
                  </span>
                  <ul className="list-disc pl-5 space-y-1 text-ink-secondary">
                    {exposureOutput.practicalHarmReduction.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>

                {renderInferenceSourceBadge(exposureSource, exposureLatency)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* EXPERIENCE E: Community Report Intelligence */}
      {/* ========================================================= */}
      {activeSubTab === 'community' && (
        <div className="bg-surface rounded-2xl border border-token p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-brand" />
                <h2 className="text-lg font-bold text-ink-primary">
                  {isHi ? 'कम्युनिटी रिपोर्ट इंटेलिजेंस' : 'Community Report Intelligence'}
                </h2>
                <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-700 dark:text-amber-300 font-bold text-[10px] uppercase border border-amber-500/30">
                  UNVERIFIED
                </span>
              </div>
              <p className="text-sm text-ink-secondary mt-1">
                {isHi
                  ? 'नागरिक प्रदूषण शिकायतों का त्वरित विश्लेषण एवं उपयुक्त सरकारी पोर्टल का सुझाव।'
                  : 'Automated triage and authority recommendation for citizen-reported environmental incidents.'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleGenerateCommunity}
              disabled={isCommunityLoading}
              className="px-5 py-2.5 rounded-xl bg-brand text-brand-fg font-black text-sm hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-sm"
            >
              {isCommunityLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  {isHi ? 'विश्लेषण हो रहा है...' : 'TRIAGING...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {isHi ? 'रिपोर्ट का विश्लेषण करें' : 'TRIAGE REPORT'}
                </>
              )}
            </button>
          </div>

          {/* Citizen Report Form */}
          <div className="space-y-3 bg-surface-secondary/40 p-4 rounded-xl border border-token text-xs">
            <div>
              <label className="font-bold text-ink-primary block mb-1">Incident Title</label>
              <input
                type="text"
                value={reportTitle}
                onChange={(e) => setReportTitle(e.target.value)}
                className="w-full rounded-xl border border-token bg-surface px-3 py-2 text-ink-primary font-medium"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-ink-primary block mb-1">Category</label>
                <select
                  value={reportCategory}
                  onChange={(e) => setReportCategory(e.target.value)}
                  className="w-full rounded-xl border border-token bg-surface px-3 py-2 text-ink-primary font-medium"
                >
                  <option>Garbage & Biomass Burning</option>
                  <option>Industrial Emission Plume</option>
                  <option>Construction Dust Uncovered</option>
                  <option>Vehicular Smog Hotspot</option>
                  <option>Chemical / Acrid Odor</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-ink-primary block mb-1">Neighborhood / Sector</label>
                <input
                  type="text"
                  value={reportNeighborhood}
                  onChange={(e) => setReportNeighborhood(e.target.value)}
                  className="w-full rounded-xl border border-token bg-surface px-3 py-2 text-ink-primary font-medium"
                />
              </div>
            </div>
            <div>
              <label className="font-bold text-ink-primary block mb-1">Description</label>
              <textarea
                rows={2}
                value={reportDesc}
                onChange={(e) => setReportDesc(e.target.value)}
                className="w-full rounded-xl border border-token bg-surface px-3 py-2 text-ink-primary font-medium"
              />
            </div>
            <div className="flex gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reportOdor}
                  onChange={(e) => setReportOdor(e.target.checked)}
                  className="rounded text-brand focus:ring-brand"
                />
                <span className="font-semibold text-ink-primary">Strong Odor / Chemical Smell</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reportSmoke}
                  onChange={(e) => setReportSmoke(e.target.checked)}
                  className="rounded text-brand focus:ring-brand"
                />
                <span className="font-semibold text-ink-primary">Visible Dark Smoke / Dust Plume</span>
              </label>
            </div>
          </div>

          {communityError && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{communityError}</span>
            </div>
          )}

          {communityOutput && (
            <div className="space-y-4 pt-2">
              <div className="p-5 rounded-2xl bg-surface-secondary/40 border border-token space-y-4">
                <div className="flex items-center justify-between border-b border-token pb-3">
                  <h3 className="text-sm font-bold text-ink-primary uppercase tracking-wide">
                    {isHi ? 'ट्राइएज परिणाम' : 'Citizen Incident Triage'}
                  </h3>
                  <span
                    className={`px-3 py-1 rounded-full font-bold text-xs uppercase ${
                      communityOutput.estimatedSeverity === 'Critical' || communityOutput.estimatedSeverity === 'High'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    Severity: {communityOutput.estimatedSeverity}
                  </span>
                </div>

                <p className="text-sm text-ink-secondary">
                  {communityOutput.triageSummary}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'अनुशंसित शिकायत प्राधिकरण' : 'Recommended Grievance Authority'}
                    </span>
                    <p className="text-ink-secondary font-medium">{communityOutput.recommendedMunicipalBody}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-surface border border-token space-y-1">
                    <span className="font-bold text-ink-primary block">
                      {isHi ? 'संभावित प्रदूषक' : 'Probable Pollutants'}
                    </span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {communityOutput.probablePollutantTypes.map((p, idx) => (
                        <span key={idx} className="bg-surface-secondary px-2 py-0.5 rounded text-[11px] font-semibold text-ink-primary">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-surface border border-token space-y-2 text-xs">
                  <span className="font-bold text-ink-primary block">
                    {isHi ? 'पड़ोसियों के लिए सुरक्षा निर्देश' : 'Immediate Neighborhood Safety Measures'}
                  </span>
                  <ul className="list-disc pl-5 space-y-1 text-ink-secondary">
                    {communityOutput.recommendedCitizenSafetySteps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-800 dark:text-amber-200 text-xs font-semibold">
                  {communityOutput.regulatoryNotice}
                </div>

                {renderInferenceSourceBadge(communitySource, communityLatency)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
