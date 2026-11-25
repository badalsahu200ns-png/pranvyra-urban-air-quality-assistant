import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  Baby,
  GraduationCap,
  HeartPulse,
  Activity,
  Bike,
  Flame,
  Sparkles,
  Lock,
  RefreshCw,
  AlertCircle,
  HardHat,
  Home,
  Clock,
  Coins,
  BookOpen,
  CheckCircle2,
  Sliders,
  Wind,
  ArrowRight,
  ShieldCheck,
  Bot,
  Users,
} from 'lucide-react';
import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  EvidenceRecord,
  FamilyGuardianProfile,
  FamilyGuardianResponse,
  FamilyTwinResponse,
  GuardianAction,
  Language,
  RoutineComparisonSlot,
} from '../../types';
import { fetchFamilyAirTwin, fetchFamilyGuardianPlan } from '../../services/api';
import {
  loadGuardianProfile,
  saveGuardianProfile,
  hasUserConsented,
  setUserConsent,
  clearAllLocalData,
  loadTwinAcceptedSlots,
  saveTwinAcceptedSlots,
} from '../../services/storage';
import { translations } from '../../i18n/translations';
import { RoutineComparisonCard } from './RoutineComparisonCard';

interface FamilyPlannerProps {
  language: Language;
  currentAqi: number | null;
  currentCity?: string;
  currentData?: AirQualityCurrentResponse | null;
  currentForecast?: AirQualityForecastResponse | null;
  profile?: FamilyGuardianProfile;
  onProfileChange?: (next: FamilyGuardianProfile) => void;
  onTwinPlanChange?: (plan: FamilyTwinResponse | null) => void;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
  onAskCopilot?: (prompt: string) => void;
}

export const FamilyPlanner: React.FC<FamilyPlannerProps> = ({
  language,
  currentAqi,
  currentCity = 'Bhubaneswar',
  currentData = null,
  currentForecast = null,
  profile: externalProfile,
  onProfileChange,
  onTwinPlanChange,
  onInspectEvidence,
  onAskCopilot,
}) => {
  const t = translations[language];
  const isHi = language === 'hi';

  const [localProfile, setLocalProfile] = useState<FamilyGuardianProfile>(
    () => externalProfile || loadGuardianProfile()
  );
  const profile = externalProfile || localProfile;

  const [twinPlan, setTwinPlan] = useState<FamilyTwinResponse | null>(null);
  const [guardianPlan, setGuardianPlan] = useState<FamilyGuardianResponse | null>(null);
  const [acceptedSlots, setAcceptedSlots] = useState<Record<string, boolean>>(loadTwinAcceptedSlots);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [consented, setConsented] = useState<boolean>(hasUserConsented);
  const [saveAlert, setSaveAlert] = useState(false);
  const [activeBudgetFilter, setActiveBudgetFilter] = useState<string>('ALL');

  const updateProfile = (updated: FamilyGuardianProfile) => {
    setLocalProfile(updated);
    onProfileChange?.(updated);
    if (consented) saveGuardianProfile(updated);
  };

  const handleToggleDemographic = (key: keyof FamilyGuardianProfile) => {
    updateProfile({ ...profile, [key]: !profile[key] });
  };

  const handleSelectField = (key: keyof FamilyGuardianProfile, val: unknown) => {
    updateProfile({ ...profile, [key]: val });
  };

  const handleConsentToggle = () => {
    const next = !consented;
    setConsented(next);
    setUserConsent(next);
    if (next) {
      saveGuardianProfile(profile);
      setSaveAlert(true);
      setTimeout(() => setSaveAlert(false), 3000);
    } else {
      clearAllLocalData();
    }
  };

  const handleToggleAcceptSlot = (slotId: string) => {
    setAcceptedSlots((prev) => {
      const next = { ...prev, [slotId]: !prev[slotId] };
      saveTwinAcceptedSlots(next);
      return next;
    });
  };

  const handleGeneratePlan = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const twinPromise = fetchFamilyAirTwin({
        city: currentCity,
        aqi: currentData?.aqi ?? currentAqi,
        category: currentData?.category,
        pm25: currentData?.pollutants?.pm25 ?? null,
        pm10: currentData?.pollutants?.pm10 ?? null,
        dominant_pollutant: currentData?.dominant_pollutant,
        observation_timestamp: currentData?.observation_timestamp || currentData?.timestamp || null,
        observation_type: currentData?.observation_type || 'modelled',
        source_attribution: currentData?.source,
        hourly_trends: currentForecast?.hourly_trends || [],
        weather: currentData?.weather
          ? {
              temperature_c: currentData.weather.temperature_c,
              relative_humidity: currentData.weather.relative_humidity,
              wind_speed_kmh: currentData.weather.wind_speed_kmh,
            }
          : null,
        profile,
      });

      const guardianPromise =
        currentAqi !== null
          ? fetchFamilyGuardianPlan(profile, currentAqi, currentCity)
          : Promise.resolve(null);

      const [twinRes, guardianRes] = await Promise.all([twinPromise, guardianPromise]);
      setTwinPlan(twinRes);
      onTwinPlanChange?.(twinRes);
      setGuardianPlan(guardianRes);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Unable to generate Family Air Twin plan.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, [currentAqi, currentCity, currentData, currentForecast, onTwinPlanChange, profile]);

  useEffect(() => {
    handleGeneratePlan();
  }, [currentCity, currentAqi, currentData?.pollutants?.pm25]);

  const demographicOptions = [
    { key: 'infants', label: isHi ? 'शिशु एवं नन्हे बच्चे (<2 वर्ष)' : 'Infants & Toddlers (<2 yrs)', icon: Baby, desc: 'Immature airway & 3x minute volume/kg' },
    { key: 'school_children', label: isHi ? 'स्कूल जाने वाले बच्चे' : 'School Children', icon: GraduationCap, desc: 'School commute & playground sports' },
    { key: 'adults', label: isHi ? 'स्वस्थ वयस्क' : 'Healthy Adults', icon: Home, desc: 'Working & general active population' },
    { key: 'senior_citizens', label: isHi ? 'वरिष्ठ नागरिक (60+ वर्ष)' : 'Senior Citizens (60+ yrs)', icon: Activity, desc: 'Cardiovascular sensitivity to cold smog' },
    { key: 'respiratory_sensitivities', label: isHi ? 'अस्थमा / श्वसन रोग' : 'Asthma & Respiratory Sensitivities', icon: HeartPulse, desc: 'Bronchospasm risk from fine PM2.5' },
    { key: 'pregnant_members', label: isHi ? 'गर्भवती सदस्य' : 'Pregnant Household Members', icon: ShieldAlert, desc: 'Ultrafine particle placental barrier risks' },
    { key: 'pets', label: isHi ? 'पालतू जानवर (कुत्ते/बिल्ली)' : 'Household Pets', icon: Activity, desc: 'Ground-level soot tracking & respiration' },
    { key: 'outdoor_workers', label: isHi ? 'फील्ड स्टाफ / बाहरी श्रमिक' : 'Outdoor Workers & Delivery Staff', icon: HardHat, desc: 'Prolonged 6-10h ambient air exposure' },
  ];

  const filteredTwinSlots =
    twinPlan?.routine_comparison.filter((slot) => {
      if (activeBudgetFilter === 'ALL') return true;
      if (activeBudgetFilter === 'FREE') return slot.cost_tier === 'FREE';
      if (activeBudgetFilter === 'UNDER_500')
        return slot.cost_tier === 'FREE' || slot.cost_tier === 'UNDER_500';
      return true;
    }) || [];

  const filteredGuardianActions =
    guardianPlan?.actions.filter((item) => {
      if (activeBudgetFilter === 'ALL') return true;
      if (activeBudgetFilter === 'FREE') return item.cost_tier === 'FREE';
      if (activeBudgetFilter === 'UNDER_500')
        return item.cost_tier === 'UNDER_500' || item.cost_tier === 'FREE';
      return true;
    }) || [];

  const acceptedCount = filteredTwinSlots.filter((s) => acceptedSlots[s.slot_id]).length;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header & Privacy Consent */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Family Air Twin + Evidence Ledger
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {currentCity}:{' '}
                <strong className="text-emerald-400">
                  {currentAqi !== null ? `CPCB NAQI ${currentAqi}` : 'Live AQI Unavailable'}
                </strong>
                {currentData?.pollutants?.pm25 != null && (
                  <span className="text-cyan-300 ml-2">
                    PM2.5 {currentData.pollutants.pm25} µg/m³
                  </span>
                )}
              </span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2.5 mt-1.5">
              <ShieldAlert className="w-6 h-6 text-emerald-400" />
              <span>{isHi ? 'फैमिली एयर ट्विन एवं सुरक्षा योजना' : 'Family Air Twin & Household Routine Planner'}</span>
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              {isHi
                ? 'अपने परिवार के सदस्यों, स्कूल, यात्रा, व्यायाम और बजट के अनुसार वर्तमान बनाम अनुशंसित दिनचर्या की पारदर्शी तुलना।'
                : 'Configure your household members, daily commute, school, exercise, cooking, and budget to compare your current routine against a verified, pollution-aware daily plan.'}
            </p>
          </div>

          {/* Privacy Consent Toggle */}
          <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 px-4 py-2.5 rounded-2xl shrink-0">
            <Lock className="w-4 h-4 text-emerald-400" />
            <div className="text-xs">
              <span className="font-semibold text-white block">
                {isHi ? 'स्थानीय प्रोफ़ाइल सहेजें' : 'Store Profile Locally'}
              </span>
              <span className="text-[10px] text-slate-400">
                {consented ? 'Stored in browser only' : 'Session only (Not saved)'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleConsentToggle}
              aria-label="Toggle profile storage consent"
              className={`w-10 h-5 rounded-full transition-colors relative ${
                consented ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  consented ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {saveAlert && (
          <div className="mt-4 text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/40 rounded-xl p-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Preferences saved in your browser with your explicit consent. Zero external transmission.</span>
          </div>
        )}
      </div>

      {/* Household Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Household Demographics Card */}
        <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>{isHi ? 'परिवार के सदस्य' : 'Household Members & Sensitivities'}</span>
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">{isHi ? 'कुल सदस्य:' : 'Size:'}</span>
              <input
                type="number"
                min={1}
                max={15}
                value={profile.household_size ?? 3}
                onChange={(e) =>
                  handleSelectField('household_size', Math.max(1, Math.min(15, Number(e.target.value) || 1)))
                }
                aria-label="Household size"
                className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-center font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {demographicOptions.map((opt) => {
              const IconComp = opt.icon;
              const isChecked = Boolean(profile[opt.key as keyof FamilyGuardianProfile]);
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleToggleDemographic(opt.key as keyof FamilyGuardianProfile)}
                  className={`text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                    isChecked
                      ? 'bg-emerald-500/15 border-emerald-500/60 text-white shadow-sm'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <IconComp
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isChecked ? 'text-emerald-400' : 'text-slate-500'
                    }`}
                  />
                  <div>
                    <span className="text-xs font-bold block">{opt.label}</span>
                    <span className="text-[10px] text-slate-400 block">{opt.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Routine, Commute, Exercise, Cooking & Budget */}
        <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>{isHi ? 'दैनिक शेड्यूल, रसोई एवं बजट' : 'Schedules, Commute, Cooking & Intervention Budget'}</span>
          </h3>

          <div className="space-y-3.5 text-xs">
            {/* Commute Mode + Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1.5">
                  <Bike className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{isHi ? 'मुख्य यात्रा साधन' : 'Primary Commute Mode'}</span>
                </label>
                <select
                  value={profile.commute_mode || 'public_transit'}
                  onChange={(e) => handleSelectField('commute_mode', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
                >
                  <option value="two_wheeler">Two-Wheeler (High Direct Exhaust Exposure)</option>
                  <option value="public_transit">Public Transit (Bus / Metro / Auto)</option>
                  <option value="car">Car / Cab (Cabin Recirculation Capable)</option>
                  <option value="walking_cycling">Walking / Bicycle (Elevated Respiration)</option>
                  <option value="work_from_home">Work From Home / Minimal Transit</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  {isHi ? 'यात्रा (मिनट/दिन)' : 'Commute (min/day)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={240}
                  step={5}
                  value={profile.commute_duration_mins ?? 45}
                  onChange={(e) =>
                    handleSelectField('commute_duration_mins', Math.max(0, Math.min(240, Number(e.target.value) || 0)))
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Outdoor Exercise Time + Duration */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isHi ? 'बाहरी व्यायाम / सैर का समय' : 'Outdoor Exercise / Walk Slot'}</span>
                </label>
                <select
                  value={profile.outdoor_exercise_time || 'early_morning'}
                  onChange={(e) => handleSelectField('outdoor_exercise_time', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 text-xs"
                >
                  <option value="early_morning">Early Morning (06:00 – 08:30 AM)</option>
                  <option value="afternoon">Afternoon (12:30 – 03:30 PM)</option>
                  <option value="evening">Evening (05:30 – 08:00 PM)</option>
                  <option value="night">Night (After 08:30 PM)</option>
                  <option value="none">No Outdoor Exercise / Indoors Only</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1">
                  {isHi ? 'व्यायाम (मिनट)' : 'Duration (min)'}
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  step={5}
                  value={profile.exercise_duration_mins ?? 40}
                  onChange={(e) =>
                    handleSelectField('exercise_duration_mins', Math.max(0, Math.min(180, Number(e.target.value) || 0)))
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono tabular-nums"
                />
              </div>
            </div>

            {/* Cooking & Ventilation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isHi ? 'रसोई का प्रकार' : 'Cooking & Exhaust'}</span>
                </label>
                <select
                  value={profile.cooking_style || 'lpg_exhaust'}
                  onChange={(e) => handleSelectField('cooking_style', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500 text-xs"
                >
                  <option value="lpg_exhaust">LPG + Working Exhaust Fan</option>
                  <option value="lpg_no_exhaust">LPG without Exhaust Fan</option>
                  <option value="chulha_solid_fuel">Chulha / Solid Biomass Fuel</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isHi ? 'खिड़की वेंटिलेशन' : 'Window Ventilation'}</span>
                </label>
                <select
                  value={profile.ventilation_habits || 'morning_ventilation'}
                  onChange={(e) => handleSelectField('ventilation_habits', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 text-xs"
                >
                  <option value="morning_ventilation">Morning Open Windows (6–9 AM)</option>
                  <option value="afternoon_ventilation">Afternoon Window (12–3 PM)</option>
                  <option value="closed_windows">Mostly Closed Windows</option>
                  <option value="always_open">Always Open</option>
                </select>
              </div>
            </div>

            {/* Intervention Budget Preference & School Timings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1.5">
                  <Coins className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isHi ? 'बजट प्राथमिकता' : 'Intervention Budget'}</span>
                </label>
                <select
                  value={profile.budget_preference || 'under_500'}
                  onChange={(e) => handleSelectField('budget_preference', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 text-xs"
                >
                  <option value="zero">Free Actions Only (₹0)</option>
                  <option value="under_500">Affordable (Under ₹500)</option>
                  <option value="under_1000">Moderate (Under ₹1,000)</option>
                  <option value="under_5000">Up to ₹5,000</option>
                  <option value="above_5000">Full Protection (₹5,000+)</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-semibold block mb-1 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{isHi ? 'स्कूल / दफ़्तर समय' : 'School / Work Window'}</span>
                </label>
                <input
                  type="text"
                  value={profile.school_timings || '07:30 - 14:30'}
                  onChange={(e) => handleSelectField('school_timings', e.target.value)}
                  placeholder="07:30 - 14:30"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 text-xs"
                />
              </div>
            </div>

            {/* Incense / Coils Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>{isHi ? 'अगरबत्ती या मच्छर कॉइल का दैनिक उपयोग' : 'Daily Incense / Mosquito Coil Burning'}</span>
              </span>
              <button
                type="button"
                onClick={() => handleToggleDemographic('incense_or_coils')}
                aria-label="Toggle incense or mosquito coils"
                className={`w-9 h-5 rounded-full transition-colors relative ${
                  profile.incense_or_coils ? 'bg-purple-500' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full bg-white transition-transform ${
                    profile.incense_or_coils ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Generate CTA */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleGeneratePlan}
          disabled={isLoading}
          className="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 transition flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>{isHi ? 'फैमिली एयर ट्विन गणना जारी...' : 'Building Family Air Twin...'}</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4" />
              <span>{isHi ? 'फैमिली एयर ट्विन एवं तुलना अपडेट करें' : 'Build / Refresh Family Air Twin Plan'}</span>
            </>
          )}
        </button>

        {onAskCopilot && twinPlan && (
          <button
            type="button"
            onClick={() =>
              onAskCopilot(
                isHi
                  ? `${currentCity} के लिए मेरी फैमिली एयर ट्विन योजना और मुख्य नियमों की व्याख्या करें।`
                  : `Explain my Family Air Twin plan for ${currentCity}, why each routine change is recommended, and which actions are free.`
              )
            }
            className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold text-xs flex items-center gap-2 transition"
          >
            <Bot className="w-4 h-4 text-purple-400" />
            <span>{isHi ? 'कोपायलट से योजना समझें' : 'Ask Copilot to Explain My Plan'}</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="bg-rose-950/40 border border-rose-500/40 rounded-2xl p-4 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* FAMILY AIR TWIN: CURRENT VS RECOMMENDED ROUTINE + BEFORE/AFTER IMPACT SIMULATOR */}
      {twinPlan && (
        <div className="space-y-6">
          {/* Twin Summary Bar */}
          <div className="bg-[#0F1E36] border border-emerald-500/30 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  {isHi ? 'वर्तमान बनाम अनुशंसित दिनचर्या' : 'Current vs. Recommended Daily Routine'}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-cyan-300">
                  {twinPlan.data_classification} · {twinPlan.cleanest_window}
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {isHi ? twinPlan.household_summary_hi : twinPlan.household_summary_en}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 pt-1 tabular-nums">
                <span className="text-emerald-300 font-semibold">
                  {twinPlan.budget_summary.free_actions_count} Free (₹0) Actions
                </span>
                <span>•</span>
                <span>{twinPlan.budget_summary.low_cost_actions_count} Affordable (&lt;₹500)</span>
                <span>•</span>
                <span>
                  Est. One-Time Cost: <strong className="text-white">₹{twinPlan.budget_summary.estimated_one_time_cost_inr}</strong>
                </span>
                <span>•</span>
                <span className="text-cyan-300">
                  {acceptedCount}/{filteredTwinSlots.length} {isHi ? 'स्वीकृत' : 'Adopted Today'}
                </span>
              </div>
            </div>

            {/* Budget Filter */}
            <div className="flex items-center gap-1.5 shrink-0 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start md:self-center">
              <span className="text-[10px] text-slate-400 px-2 font-semibold">Filter:</span>
              {(['ALL', 'FREE', 'UNDER_500'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setActiveBudgetFilter(b)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition ${
                    activeBudgetFilter === b
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {b === 'ALL' ? 'All' : b === 'FREE' ? 'Free (₹0)' : '<₹500'}
                </button>
              ))}
            </div>
          </div>

          {/* Before-and-After Exposure Impact Simulator */}
          <RoutineComparisonCard
            impact={twinPlan.impact_comparison}
            language={language}
            cleanestWindow={twinPlan.cleanest_window}
          />

          {/* Side-by-Side Current vs Recommended Routine Cards */}
          <div className="space-y-4">
            {filteredTwinSlots.map((slot: RoutineComparisonSlot) => {
              const isAdopted = Boolean(acceptedSlots[slot.slot_id]);
              return (
                <div
                  key={slot.slot_id}
                  className={`bg-[#0F1E36] border rounded-2xl p-5 space-y-4 transition ${
                    isAdopted ? 'border-emerald-500/60 bg-emerald-950/10' : 'border-slate-800'
                  }`}
                >
                  {/* Slot Top Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-white">
                        {isHi ? slot.label_hi : slot.label_en}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-700">
                        {slot.time_block}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          slot.cost_tier === 'FREE'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                        }`}
                      >
                        {slot.cost_label}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {slot.evidence_record.rule_id}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleAcceptSlot(slot.slot_id)}
                      className={`text-xs font-semibold px-3 py-1 rounded-lg border transition flex items-center gap-1.5 ${
                        isAdopted
                          ? 'bg-emerald-500 text-white border-emerald-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-emerald-500/50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isAdopted ? (isHi ? 'अपनाया गया' : 'Adopted') : isHi ? 'इस बदलाव को अपनाएं' : 'Adopt Change'}</span>
                    </button>
                  </div>

                  {/* Side-by-Side Comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-stretch">
                    <div className="md:col-span-5 bg-rose-950/15 border border-rose-500/25 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                        {isHi ? 'वर्तमान दिनचर्या (पहले)' : 'Current Routine (Before)'}
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed">
                        {isHi ? slot.current_routine_hi : slot.current_routine_en}
                      </p>
                      {slot.current_exposure_ug_h_m3 !== null && (
                        <div className="text-[11px] font-mono text-rose-300 pt-1 tabular-nums">
                          Est. Exposure: {slot.current_exposure_ug_h_m3} µg·h/m³
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-1 flex items-center justify-center">
                      <ArrowRight className="w-5 h-5 text-emerald-400 rotate-90 md:rotate-0" />
                    </div>

                    <div className="md:col-span-5 bg-emerald-950/20 border border-emerald-500/35 rounded-xl p-3.5 space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        {isHi ? 'अनुशंसित दिनचर्या (बाद में)' : 'Recommended Routine (After)'}
                      </div>
                      <p className="text-xs text-slate-100 leading-relaxed font-medium">
                        {isHi ? slot.recommended_routine_hi : slot.recommended_routine_en}
                      </p>
                      {slot.recommended_exposure_ug_h_m3 !== null && (
                        <div className="text-[11px] font-mono text-emerald-300 pt-1 tabular-nums">
                          Est. Exposure: {slot.recommended_exposure_ug_h_m3} µg·h/m³
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom Evidence & Action Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-xs">
                    <span className="text-slate-300">
                      <strong className="text-emerald-300">{isHi ? 'लाभ: ' : 'Why: '}</strong>
                      {isHi ? slot.change_summary_hi : slot.change_summary_en}
                    </span>

                    <div className="flex items-center gap-2">
                      {onInspectEvidence && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectEvidence(
                              slot.evidence_record,
                              isHi ? slot.label_hi : slot.label_en
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-[11px] font-semibold transition flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>{isHi ? 'साक्ष्य जांचें' : 'Inspect Evidence'}</span>
                        </button>
                      )}
                      {onAskCopilot && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskCopilot(
                              isHi
                                ? `नियम ${slot.evidence_record.rule_id} के बारे में बताएं: ${slot.label_hi}`
                                : `Why is rule ${slot.evidence_record.rule_id} (${slot.label_en}) recommended for my household in ${currentCity}?`
                            )
                          }
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[11px] font-semibold transition flex items-center gap-1"
                        >
                          <Bot className="w-3.5 h-3.5 text-purple-400" />
                          <span>{isHi ? 'क्यों?' : 'Ask Copilot'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Existing Family Air Guardian Prioritized Actions (Preserved & Upgraded with Evidence Ledger) */}
      {guardianPlan && filteredGuardianActions.length > 0 && (
        <div className="space-y-4">
          <div className="border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <span>{isHi ? 'प्राथमिकता-आधारित पारिवारिक सुरक्षा कदम' : 'Prioritized Family Guardian Protocols'}</span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                {filteredGuardianActions.length} Actions
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isHi ? guardianPlan.household_summary_hi : guardianPlan.household_summary_en}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredGuardianActions.map((action: GuardianAction) => {
              const isCrit = action.priority === 'CRITICAL';
              const isHigh = action.priority === 'HIGH';
              return (
                <div
                  key={action.id}
                  className={`bg-[#0F1E36] border rounded-2xl p-5 shadow-sm space-y-3 transition flex flex-col justify-between ${
                    isCrit
                      ? 'border-rose-500/40 bg-rose-950/10'
                      : isHigh
                      ? 'border-amber-500/30'
                      : 'border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {isHi ? action.applies_to_hi : action.applies_to}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                          isCrit
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                            : isHigh
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                            : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                        }`}
                      >
                        {action.priority} Priority
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white leading-snug">
                      {isHi ? action.title_hi : action.title}
                    </h4>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {isHi ? action.why_it_matters_hi : action.why_it_matters}
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-800/80 text-[11px]">
                    <div className="grid grid-cols-2 gap-2 text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate">{isHi ? action.timing_window_hi : action.timing_window}</span>
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-emerald-400">
                        <Coins className="w-3 h-3 shrink-0" />
                        <span>{action.cost_description}</span>
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80 space-y-1">
                      <div className="text-[10px] text-slate-400 flex items-start gap-1">
                        <BookOpen className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
                        <span>
                          <strong>Evidence:</strong> {action.scientific_evidence}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 italic pl-4">
                        <strong>Limitation:</strong> {action.limitations}
                      </div>
                    </div>

                    {action.evidence_record && onInspectEvidence && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEvidence(
                            action.evidence_record!,
                            isHi ? action.title_hi : action.title
                          )
                        }
                        className="w-full py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{isHi ? 'साक्ष्य लेजर देखें' : 'Inspect Evidence Ledger'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Medical Disclaimer */}
      <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-300">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong>{t.common.disclaimer}:</strong> PRANVYRA provides evidence-backed environmental exposure
          mitigation guidance, not clinical diagnosis or medical treatment. Consult a qualified physician for
          personal health concerns.
        </div>
      </div>
    </div>
  );
};
