import React, { useState, useEffect } from 'react';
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
  Wind
} from 'lucide-react';
import { FamilyGuardianProfile, FamilyGuardianResponse, GuardianAction, Language } from '../../types';
import { fetchFamilyGuardianPlan } from '../../services/api';
import {
  loadGuardianProfile,
  saveGuardianProfile,
  hasUserConsented,
  setUserConsent,
  clearAllLocalData
} from '../../services/storage';
import { translations } from '../../i18n/translations';

interface FamilyPlannerProps {
  language: Language;
  currentAqi: number | null;
  currentCity?: string;
}

export const FamilyPlanner: React.FC<FamilyPlannerProps> = ({
  language,
  currentAqi,
  currentCity = 'Selected Location',
}) => {
  const t = translations[language];
  const [profile, setProfile] = useState<FamilyGuardianProfile>(loadGuardianProfile);
  const [guardianPlan, setGuardianPlan] = useState<FamilyGuardianResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [consented, setConsented] = useState<boolean>(hasUserConsented);
  const [saveAlert, setSaveAlert] = useState(false);
  const [activeBudgetFilter, setActiveBudgetFilter] = useState<string>('ALL');

  useEffect(() => {
    if (currentAqi === null) {
      setGuardianPlan(null);
      return;
    }
    handleGeneratePlan();
  }, [currentAqi, currentCity]);

  const handleToggleDemographic = (key: keyof FamilyGuardianProfile) => {
    const updated = { ...profile, [key]: !profile[key] };
    setProfile(updated);
    if (consented) saveGuardianProfile(updated);
  };

  const handleSelectField = (key: keyof FamilyGuardianProfile, val: any) => {
    const updated = { ...profile, [key]: val };
    setProfile(updated);
    if (consented) saveGuardianProfile(updated);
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

  const handleGeneratePlan = async () => {
    if (currentAqi === null) return;
    setIsLoading(true);
    try {
      const res = await fetchFamilyGuardianPlan(profile, currentAqi, currentCity);
      setGuardianPlan(res);
    } catch (e) {
      console.error('Error generating guardian plan', e);
    } finally {
      setIsLoading(false);
    }
  };

  const demographicOptions = [
    { key: 'infants', label: language === 'hi' ? 'शिशु एवं नन्हे बच्चे (<2 वर्ष)' : 'Infants & Toddlers (<2 yrs)', icon: Baby, desc: 'Immature airway & 3x minute volume/kg' },
    { key: 'school_children', label: language === 'hi' ? 'स्कूल जाने वाले बच्चे' : 'School Children', icon: GraduationCap, desc: 'School commute & playground sports' },
    { key: 'adults', label: language === 'hi' ? 'स्वस्थ वयस्क' : 'Healthy Adults', icon: Home, desc: 'Working & general active population' },
    { key: 'senior_citizens', label: language === 'hi' ? 'वरिष्ठ नागरिक (60+ वर्ष)' : 'Senior Citizens (60+ yrs)', icon: Activity, desc: 'Cardiovascular sensitivity to cold smog' },
    { key: 'respiratory_sensitivities', label: language === 'hi' ? 'अस्थमा / श्वसन रोग' : 'Asthma & Respiratory Sensitivities', icon: HeartPulse, desc: 'Bronchospasm risk from fine PM2.5' },
    { key: 'pregnant_members', label: language === 'hi' ? 'गर्भवती सदस्य' : 'Pregnant Household Members', icon: ShieldAlert, desc: 'Ultrafine particle placental barrier risks' },
    { key: 'pets', label: language === 'hi' ? 'पालतू जानवर (कुत्ते/बिल्ली)' : 'Household Pets', icon: Activity, desc: 'Ground-level soot tracking & respiration' },
    { key: 'outdoor_workers', label: language === 'hi' ? 'फील्ड स्टाफ / बाहरी श्रमिक' : 'Outdoor Workers & Delivery Staff', icon: HardHat, desc: 'Prolonged 6-10h ambient air exposure' },
  ];

  const filteredActions = guardianPlan?.actions.filter((item) => {
    if (activeBudgetFilter === 'ALL') return true;
    if (activeBudgetFilter === 'FREE') return item.cost_tier === 'FREE';
    if (activeBudgetFilter === 'UNDER_500') return item.cost_tier === 'UNDER_500' || item.cost_tier === 'FREE';
    return true;
  }) || [];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Title & Privacy Banner */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Decision Support
              </span>
              <span className="text-xs text-slate-400">
                Current AQI ({currentCity}): <strong className="text-emerald-400">{currentAqi !== null ? currentAqi : 'Unavailable'}</strong>
              </span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2.5 mt-1.5">
              <ShieldAlert className="w-6 h-6 text-emerald-400" />
              <span>{language === 'hi' ? 'फैमिली एयर गार्जियन (Family Air Guardian)' : 'Family Air Guardian'}</span>
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              {language === 'hi'
                ? 'पारिवारिक संवेदनशीलता और दैनिक दिनचर्या के आधार पर साक्ष्य-आधारित वायु सुरक्षा कार्य योजना।'
                : 'Household-aware air quality guidance and daily protection actions.'}
            </p>
          </div>

          {/* Privacy Consent Toggle */}
          <div className="flex items-center gap-3 bg-slate-900/90 border border-slate-700/80 px-4 py-2.5 rounded-2xl shrink-0">
            <Lock className="w-4 h-4 text-emerald-400" />
            <div className="text-xs">
              <span className="font-semibold text-white block">
                {language === 'hi' ? 'स्थानीय प्रोफ़ाइल सहेजें' : 'Store Profile Locally'}
              </span>
              <span className="text-[10px] text-slate-400">
                {consented ? 'Stored in browser only' : 'Session only (Not saved)'}
              </span>
            </div>
            <button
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

      {/* Household Profile Inputs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Household Demographics Card */}
        <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Baby className="w-4 h-4 text-emerald-400" />
              <span>{language === 'hi' ? 'परिवार के सदस्य (Demographics)' : 'Household Members'}</span>
            </h3>
            <span className="text-[11px] text-slate-400">Select all who reside here</span>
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
                  <IconComp className={`w-4 h-4 mt-0.5 shrink-0 ${isChecked ? 'text-emerald-400' : 'text-slate-500'}`} />
                  <div>
                    <span className="text-xs font-bold block">{opt.label}</span>
                    <span className="text-[10px] text-slate-400 block">{opt.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Routine & Household Practices */}
        <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <span>{language === 'hi' ? 'दैनिक आदतें एवं दिनचर्या' : 'Routines & Daily Exposure Factors'}</span>
          </h3>

          <div className="space-y-3.5 text-xs">
            {/* Primary Commute Mode */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5 flex items-center gap-1.5">
                <Bike className="w-3.5 h-3.5 text-cyan-400" />
                <span>{language === 'hi' ? 'दैनिक मुख्य यात्रा साधन' : 'Primary Commute Mode'}</span>
              </label>
              <select
                value={profile.commute_mode || 'public_transit'}
                onChange={(e) => handleSelectField('commute_mode', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
              >
                <option value="two_wheeler">Two-Wheeler (Motorcycle / Scooter) — High Direct Tailpipe Infiltration</option>
                <option value="public_transit">Public Transit (Bus / Metro) — Moderate Platform Exposure</option>
                <option value="car">Car / Cab — Cabin Air Recirculation Capable</option>
                <option value="walking_cycling">Walking / Bicycle — High Respiration Inhalation</option>
                <option value="work_from_home">Work From Home / Minimal Transit</option>
              </select>
            </div>

            {/* Cooking Habits */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>{language === 'hi' ? 'रसोई का प्रकार' : 'Cooking Style & Exhaust'}</span>
              </label>
              <select
                value={profile.cooking_style || 'lpg_exhaust'}
                onChange={(e) => handleSelectField('cooking_style', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-amber-500 text-xs"
              >
                <option value="lpg_exhaust">LPG / Piped Natural Gas with Working Exhaust Fan</option>
                <option value="lpg_no_exhaust">LPG without Exhaust Fan (Tadka Oil Lingering)</option>
                <option value="chulha_solid_fuel">Traditional Chulha / Solid Fuel (High PM2.5 & CO)</option>
              </select>
            </div>

            {/* Ventilation Habits */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-emerald-400" />
                <span>{language === 'hi' ? 'खिड़की खोलने की आदत' : 'Window Ventilation Habits'}</span>
              </label>
              <select
                value={profile.ventilation_habits || 'afternoon_ventilation'}
                onChange={(e) => handleSelectField('ventilation_habits', e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 focus:outline-none focus:border-emerald-500 text-xs"
              >
                <option value="afternoon_ventilation">Afternoon Ventilation (12 PM - 3 PM) — Recommended</option>
                <option value="morning_ventilation">Early Morning Open Windows (Traps Ground Smog)</option>
                <option value="closed_windows">Permanently Closed Windows (CO2 Risk)</option>
                <option value="always_open">Always Open (Direct Street Air Inflow)</option>
              </select>
            </div>

            {/* Incense / Coils Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="flex items-center gap-1.5 text-slate-300">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>{language === 'hi' ? 'अगरबत्ती या मच्छर कॉइल का दैनिक उपयोग' : 'Daily Incense / Mosquito Coil Burning'}</span>
              </span>
              <button
                type="button"
                onClick={() => handleToggleDemographic('incense_or_coils')}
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

      {/* Action Button */}
      <div className="flex justify-center">
        <button
          onClick={handleGeneratePlan}
          disabled={isLoading}
          className="px-8 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm tracking-wide shadow-lg shadow-emerald-500/20 transition flex items-center gap-2"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Analyzing Household Vulnerability...</span>
            </>
          ) : (
            <>
              <ShieldAlert className="w-4 h-4" />
              <span>{language === 'hi' ? 'सुरक्षा योजना तैयार करें' : 'Generate Family Air Guardian Plan'}</span>
            </>
          )}
        </button>
      </div>

      {/* Generated Prioritized Action Cards */}
      {guardianPlan && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-3 gap-3">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <span>{language === 'hi' ? 'प्राथमिकता-आधारित पारिवारिक सुरक्षा कदम' : 'Prioritized Household Protection Actions'}</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  {filteredActions.length} Actions
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {language === 'hi' ? guardianPlan.household_summary_hi : guardianPlan.household_summary_en}
              </p>
            </div>

            {/* Budget Filter Pills */}
            <div className="flex items-center gap-1.5 shrink-0 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 px-2 font-semibold">Budget:</span>
              {(['ALL', 'FREE', 'UNDER_500'] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => setActiveBudgetFilter(b)}
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-lg transition ${
                    activeBudgetFilter === b
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {b === 'ALL' ? 'All' : (b === 'FREE' ? 'Free (₹0)' : '<₹500')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredActions.map((action: GuardianAction) => {
              const isCrit = action.priority === 'CRITICAL';
              const isHigh = action.priority === 'HIGH';
              return (
                <div
                  key={action.id}
                  className={`bg-[#0F1E36] border rounded-2xl p-5 shadow-sm space-y-3 transition flex flex-col justify-between ${
                    isCrit ? 'border-rose-500/40 bg-rose-950/10' : (isHigh ? 'border-amber-500/30' : 'border-slate-800')
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {language === 'hi' ? action.applies_to_hi : action.applies_to}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                          isCrit
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                            : (isHigh
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                                : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40')
                        }`}
                      >
                        {action.priority} Priority
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white leading-snug">
                      {language === 'hi' ? action.title_hi : action.title}
                    </h4>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      {language === 'hi' ? action.why_it_matters_hi : action.why_it_matters}
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-800/80 text-[11px]">
                    <div className="grid grid-cols-2 gap-2 text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate">{language === 'hi' ? action.timing_window_hi : action.timing_window}</span>
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-emerald-400">
                        <Coins className="w-3 h-3 shrink-0" />
                        <span>{action.cost_description}</span>
                      </span>
                    </div>

                    <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800/80 space-y-1">
                      <div className="text-[10px] text-slate-400 flex items-start gap-1">
                        <BookOpen className="w-3 h-3 text-slate-500 shrink-0 mt-0.5" />
                        <span><strong>Evidence:</strong> {action.scientific_evidence}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 italic pl-4">
                        ⚠️ <strong>Limitation:</strong> {action.limitations}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Medical Disclaimer Alert */}
          <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-4 flex items-start gap-3 text-xs text-slate-300">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>{t.common.disclaimer}:</strong> PRANVYRA provides environmental risk mitigation intelligence, not clinical diagnosis or medical treatment. Consult a healthcare professional for personal medical concerns.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
