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
      <div className="ui-card sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ui-badge-good px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">
                Decision Support
              </span>
              <span className="text-xs text-ink-secondary">
                Current AQI ({currentCity}): <strong className="text-brand">{currentAqi !== null ? currentAqi : 'Unavailable'}</strong>
              </span>
            </div>
            <h2 className="text-2xl font-black text-ink flex items-center gap-2.5 mt-1.5">
              <ShieldAlert className="w-6 h-6 text-brand shrink-0" />
              <span>{language === 'hi' ? 'फैमिली एयर गार्जियन (Family Air Guardian)' : 'Family Air Guardian'}</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
              {language === 'hi'
                ? 'पारिवारिक संवेदनशीलता और दैनिक दिनचर्या के आधार पर साक्ष्य-आधारित वायु सुरक्षा कार्य योजना।'
                : 'Household-aware air quality guidance and daily protection actions.'}
            </p>
          </div>

          {/* Privacy Consent Toggle */}
          <div className="flex items-center gap-3 bg-surface-secondary border border-token px-4 py-2.5 rounded-2xl shrink-0">
            <Lock className="w-4 h-4 text-brand shrink-0" />
            <div className="text-xs">
              <span className="font-semibold text-ink block">
                {language === 'hi' ? 'स्थानीय प्रोफ़ाइल सहेजें' : 'Store Profile Locally'}
              </span>
              <span className="text-[11px] text-ink-secondary">
                {consented ? 'Stored in browser only' : 'Session only (Not saved)'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={consented}
              onClick={handleConsentToggle}
              aria-label="Toggle profile storage consent"
              className={`w-10 h-5 rounded-full transition-colors relative border border-token ${
                consented ? 'bg-brand' : 'bg-surface-hover'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white shadow transition-transform ${
                  consented ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {saveAlert && (
          <div role="status" className="mt-4 text-xs ui-badge-good rounded-xl p-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Preferences saved in your browser with your explicit consent. Zero external transmission.</span>
          </div>
        )}
      </div>

      {/* Household Profile Inputs Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Household Demographics Card */}
        <div className="ui-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <Baby className="w-4 h-4 text-brand shrink-0" />
              <span>{language === 'hi' ? 'परिवार के सदस्य (Demographics)' : 'Household Members'}</span>
            </h3>
            <span className="text-xs text-ink-secondary">Select all who reside here</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {demographicOptions.map((opt) => {
              const IconComp = opt.icon;
              const isChecked = Boolean(profile[opt.key as keyof FamilyGuardianProfile]);
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={isChecked}
                  onClick={() => handleToggleDemographic(opt.key as keyof FamilyGuardianProfile)}
                  className={`text-left p-3 rounded-xl border transition flex items-start gap-2.5 ${
                    isChecked
                      ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                      : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
                  }`}
                >
                  <IconComp className={`w-4 h-4 mt-0.5 shrink-0 ${isChecked ? 'text-brand-fg' : 'text-brand'}`} />
                  <div>
                    <span className="text-xs font-bold block">{opt.label}</span>
                    <span className={`text-[11px] block mt-0.5 ${isChecked ? 'opacity-90' : 'text-ink-secondary'}`}>{opt.desc}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Routine & Household Practices */}
        <div className="ui-card p-6 space-y-4">
          <h3 className="text-base font-bold text-ink flex items-center gap-2">
            <Sliders className="w-4 h-4 text-brand shrink-0" />
            <span>{language === 'hi' ? 'दैनिक आदतें एवं दिनचर्या' : 'Routines & Daily Exposure Factors'}</span>
          </h3>

          <div className="space-y-3.5 text-xs">
            {/* Primary Commute Mode */}
            <div>
              <label htmlFor="family-commute-mode" className="text-ink font-semibold block mb-1.5 flex items-center gap-1.5">
                <Bike className="w-3.5 h-3.5 text-brand" />
                <span>{language === 'hi' ? 'दैनिक मुख्य यात्रा साधन' : 'Primary Commute Mode'}</span>
              </label>
              <select
                id="family-commute-mode"
                value={profile.commute_mode || 'public_transit'}
                onChange={(e) => handleSelectField('commute_mode', e.target.value)}
                className="ui-input text-xs"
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
              <label htmlFor="family-cooking-style" className="text-ink font-semibold block mb-1.5 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[var(--status-warn-fg)]" />
                <span>{language === 'hi' ? 'रसोई का प्रकार' : 'Cooking Style & Exhaust'}</span>
              </label>
              <select
                id="family-cooking-style"
                value={profile.cooking_style || 'lpg_exhaust'}
                onChange={(e) => handleSelectField('cooking_style', e.target.value)}
                className="ui-input text-xs"
              >
                <option value="lpg_exhaust">LPG / Piped Natural Gas with Working Exhaust Fan</option>
                <option value="lpg_no_exhaust">LPG without Exhaust Fan (Tadka Oil Lingering)</option>
                <option value="chulha_solid_fuel">Traditional Chulha / Solid Fuel (High PM2.5 & CO)</option>
              </select>
            </div>

            {/* Ventilation Habits */}
            <div>
              <label htmlFor="family-ventilation" className="text-ink font-semibold block mb-1.5 flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-brand" />
                <span>{language === 'hi' ? 'खिड़की खोलने की आदत' : 'Window Ventilation Habits'}</span>
              </label>
              <select
                id="family-ventilation"
                value={profile.ventilation_habits || 'afternoon_ventilation'}
                onChange={(e) => handleSelectField('ventilation_habits', e.target.value)}
                className="ui-input text-xs"
              >
                <option value="afternoon_ventilation">Afternoon Ventilation (12 PM - 3 PM) — Recommended</option>
                <option value="morning_ventilation">Early Morning Open Windows (Traps Ground Smog)</option>
                <option value="closed_windows">Permanently Closed Windows (CO2 Risk)</option>
                <option value="always_open">Always Open (Direct Street Air Inflow)</option>
              </select>
            </div>

            {/* Incense / Coils Toggle */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-secondary border border-token">
              <span className="flex items-center gap-1.5 text-ink font-medium">
                <Sparkles className="w-3.5 h-3.5 text-brand shrink-0" />
                <span>{language === 'hi' ? 'अगरबत्ती या मच्छर कॉइल का दैनिक उपयोग' : 'Daily Incense / Mosquito Coil Burning'}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(profile.incense_or_coils)}
                aria-label="Daily Incense or Mosquito Coil Burning"
                onClick={() => handleToggleDemographic('incense_or_coils')}
                className={`w-9 h-5 rounded-full transition-colors relative border border-token shrink-0 ${
                  profile.incense_or_coils ? 'bg-brand' : 'bg-surface-hover'
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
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
          type="button"
          onClick={handleGeneratePlan}
          disabled={isLoading || currentAqi === null}
          className="ui-btn-primary px-8 py-3 text-sm tracking-wide shadow-lg"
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-token pb-3 gap-3">
            <div>
              <h3 className="text-lg font-bold text-ink flex flex-wrap items-center gap-2">
                <span>{language === 'hi' ? 'प्राथमिकता-आधारित पारिवारिक सुरक्षा कदम' : 'Prioritized Household Protection Actions'}</span>
                <span className="ui-badge-good text-xs font-mono px-2.5 py-0.5 rounded-full">
                  {filteredActions.length} Actions
                </span>
              </h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                {language === 'hi' ? guardianPlan.household_summary_hi : guardianPlan.household_summary_en}
              </p>
            </div>

            {/* Budget Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0 bg-surface-secondary p-1 rounded-xl border border-token">
              <span className="text-[11px] text-ink-secondary px-2 font-semibold">Budget:</span>
              {(['ALL', 'FREE', 'UNDER_500'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  aria-pressed={activeBudgetFilter === b}
                  onClick={() => setActiveBudgetFilter(b)}
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg transition ${
                    activeBudgetFilter === b
                      ? 'bg-brand text-brand-fg shadow-sm'
                      : 'text-ink hover:bg-surface-hover'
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
                  className={`ui-card p-5 space-y-3 transition flex flex-col justify-between ${
                    isCrit ? 'border-[var(--status-danger-border)]' : isHigh ? 'border-[var(--status-warn-border)]' : 'border-token'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="ui-badge-good text-[11px] font-bold px-2.5 py-0.5 rounded">
                        {language === 'hi' ? action.applies_to_hi : action.applies_to}
                      </span>
                      <span
                        className={`text-[11px] font-black uppercase px-2.5 py-0.5 rounded ${
                          isCrit
                            ? 'ui-badge-danger'
                            : isHigh
                            ? 'ui-badge-warn'
                            : 'ui-badge-info'
                        }`}
                      >
                        {action.priority} Priority
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-ink leading-snug">
                      {language === 'hi' ? action.title_hi : action.title}
                    </h4>

                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {language === 'hi' ? action.why_it_matters_hi : action.why_it_matters}
                    </p>
                  </div>

                  <div className="space-y-2 pt-3 border-t border-token text-xs">
                    <div className="grid grid-cols-2 gap-2 text-ink-secondary">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-brand shrink-0" />
                        <span className="truncate">{language === 'hi' ? action.timing_window_hi : action.timing_window}</span>
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-brand">
                        <Coins className="w-3.5 h-3.5 shrink-0" />
                        <span>{action.cost_description}</span>
                      </span>
                    </div>

                    <div className="p-2.5 rounded-lg bg-surface-secondary border border-token space-y-1">
                      <div className="text-[11px] text-ink-secondary flex items-start gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
                        <span><strong className="text-ink">Evidence:</strong> {action.scientific_evidence}</span>
                      </div>
                      <div className="text-[11px] text-ink-secondary italic pl-5">
                        <strong className="text-ink">Limitation:</strong> {action.limitations}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Medical Disclaimer Alert */}
          <div role="note" className="ui-badge-warn rounded-2xl p-4 flex items-start gap-3 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="text-ink">
              <strong>{t.common.disclaimer}:</strong> PRANVYRA provides environmental risk mitigation intelligence, not clinical diagnosis or medical treatment. Consult a healthcare professional for personal medical concerns.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
