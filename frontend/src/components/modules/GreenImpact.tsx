import React, { useState, useEffect } from 'react';
import {
  Leaf,
  Bus,
  Users,
  Footprints,
  Flame,
  Recycle,
  Zap,
  IndianRupee,
  Fuel,
  Droplets,
  Trees,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  FileCheck,
  Upload,
  Calendar,
  Award,
  ChevronRight,
  HelpCircle,
  Sparkles,
  RefreshCw,
  Search,
  ExternalLink,
  Target
} from 'lucide-react';
import {
  Language,
  SustainabilityCategory,
  ActionLifecycleState,
  SustainabilitySimulateResponse,
  SustainabilityActionItem,
  PersonalImpactSummary,
  MethodologyFactorItem,
  SustainabilityGoalItem
} from '../../types';
import {
  simulateSustainabilityAction,
  commitSustainabilityAction,
  completeSustainabilityAction,
  submitActionEvidence,
  fetchSustainabilityDashboard,
  fetchSustainabilityMethodology
} from '../../services/api';
import { translations } from '../../i18n/translations';

interface GreenImpactProps {
  language: Language;
}

export const GreenImpact: React.FC<GreenImpactProps> = ({ language }) => {
  const t = translations[language];
  const isHi = language === 'hi';

  // Section 1 & Global Dashboard State
  const [dashboard, setDashboard] = useState<PersonalImpactSummary | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(false);

  // Section 2 Simulator State
  const [activeCategory, setActiveCategory] = useState<SustainabilityCategory>('TRANSPORT');
  const [selectedActionType, setSelectedActionType] = useState('carpooling_3_person');
  const [frequency, setFrequency] = useState(5);
  const [distanceKm, setDistanceKm] = useState(15.0);
  const [baselineVehicle, setBaselineVehicle] = useState('petrol_car');
  const [carpoolOccupancy, setCarpoolOccupancy] = useState(3);
  const [acTempIncrease, setAcTempIncrease] = useState(2.0);
  const [acHours, setAcHours] = useState(6.0);
  const [ledBulbs, setLedBulbs] = useState(5);
  const [organicWasteKg, setOrganicWasteKg] = useState(1.5);
  const [burningHeaps, setBurningHeaps] = useState(4);
  const [waterCatchment, setWaterCatchment] = useState(60.0);
  const [leakCount, setLeakCount] = useState(2);
  const [treeCount, setTreeCount] = useState(2);

  const [simResult, setSimResult] = useState<SustainabilitySimulateResponse | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [commitSuccessNotice, setCommitSuccessNotice] = useState<string | null>(null);

  // Section 4 Evidence & Verification State
  const [selectedActionForEvidence, setSelectedActionForEvidence] = useState<string>('');
  const [evidenceType, setEvidenceType] = useState('transit_ticket');
  const [evidenceTitle, setEvidenceTitle] = useState('');
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [evidenceFileName, setEvidenceFileName] = useState('');
  const [isSubmittingEvidence, setIsSubmittingEvidence] = useState(false);
  const [evidenceNotice, setEvidenceNotice] = useState<{ status: string; notes: string } | null>(null);

  // Section 7 Methodology State
  const [methodologyList, setMethodologyList] = useState<MethodologyFactorItem[]>([]);
  const [methodologySearch, setMethodologySearch] = useState('');

  // Initial Load
  const reloadDashboard = () => {
    setIsLoadingDashboard(true);
    fetchSustainabilityDashboard()
      .then(setDashboard)
      .catch(console.warn)
      .finally(() => setIsLoadingDashboard(false));
  };

  useEffect(() => {
    reloadDashboard();
    fetchSustainabilityMethodology()
      .then((data) => setMethodologyList(data.registry || []))
      .catch(console.warn);
  }, []);

  // Run Simulator on Parameter Changes
  useEffect(() => {
    setIsSimulating(true);
    simulateSustainabilityAction({
      category: activeCategory,
      action_type: selectedActionType,
      frequency_per_week: frequency,
      trip_distance_km: distanceKm,
      carpool_occupancy: carpoolOccupancy,
      baseline_vehicle: baselineVehicle,
      ac_temp_increase_c: acTempIncrease,
      ac_hours_per_day: acHours,
      led_bulbs_replaced: ledBulbs,
      organic_waste_kg_per_day: organicWasteKg,
      open_burning_heaps_prevented: burningHeaps,
      water_catchment_sqm: waterCatchment,
      leaks_repaired_count: leakCount,
      trees_nurtured: treeCount,
    })
      .then(setSimResult)
      .catch(console.warn)
      .finally(() => setIsSimulating(false));
  }, [
    activeCategory,
    selectedActionType,
    frequency,
    distanceKm,
    carpoolOccupancy,
    baselineVehicle,
    acTempIncrease,
    acHours,
    ledBulbs,
    organicWasteKg,
    burningHeaps,
    waterCatchment,
    leakCount,
    treeCount,
  ]);

  // Handle Commit to Action
  const handleCommitAction = async () => {
    if (!simResult) return;
    try {
      await commitSustainabilityAction({
        category: simResult.category,
        action_type: simResult.action_type,
        title: simResult.title,
        frequency_per_week: frequency,
        trip_distance_km: distanceKm,
        carpool_occupancy: carpoolOccupancy,
        baseline_vehicle: baselineVehicle,
        notes: `Committed via Simulator: ${simResult.formula_applied}`,
      });
      setCommitSuccessNotice(
        isHi
          ? `सफलतापूर्वक कमिट किया गया: ${simResult.title}`
          : `Action committed to personal tracker: ${simResult.title}`
      );
      setTimeout(() => setCommitSuccessNotice(null), 4000);
      reloadDashboard();
    } catch (e) {
      console.warn('Commit action error', e);
    }
  };

  // Handle Complete Action
  const handleCompleteAction = async (actionId: string) => {
    try {
      await completeSustainabilityAction({
        action_id: actionId,
        completion_notes: 'User logged action completion',
      });
      reloadDashboard();
    } catch (e) {
      console.warn('Complete action error', e);
    }
  };

  // Handle Submit Evidence
  const handleSubmitEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActionForEvidence) return;
    setIsSubmittingEvidence(true);
    try {
      const rec = await submitActionEvidence({
        action_id: selectedActionForEvidence,
        evidence_type: evidenceType,
        evidence_title: evidenceTitle || 'Clean Commute / Energy Receipt',
        evidence_notes: evidenceNotes,
        file_name: evidenceFileName || 'verification_doc.pdf',
        file_size_kb: 85,
      });
      setEvidenceNotice({
        status: rec.status,
        notes: rec.audit_notes,
      });
      setEvidenceTitle('');
      setEvidenceNotes('');
      setEvidenceFileName('');
      reloadDashboard();
    } catch (err: any) {
      setEvidenceNotice({
        status: 'ERROR',
        notes: err.message || 'Evidence audit failed.',
      });
    } finally {
      setIsSubmittingEvidence(false);
    }
  };

  // 5 Action Category Configurations
  const categoriesList: { key: SustainabilityCategory; label: string; icon: any; color: string }[] = [
    { key: 'TRANSPORT', label: isHi ? 'परिवहन (Transport)' : 'Transport', icon: Bus, color: 'text-sky-400' },
    { key: 'WASTE_MANAGEMENT', label: isHi ? 'कचरा प्रबंधन (Waste)' : 'Waste Management', icon: Recycle, color: 'text-amber-400' },
    { key: 'HOUSEHOLD_ENERGY', label: isHi ? 'घरेलू ऊर्जा (Energy)' : 'Household Energy', icon: Zap, color: 'text-yellow-400' },
    { key: 'WATER_CONSERVATION', label: isHi ? 'जल संरक्षण (Water)' : 'Water Conservation', icon: Droplets, color: 'text-cyan-400' },
    { key: 'GREEN_HABITS', label: isHi ? 'हरित आदतें (Habits)' : 'Green Habits', icon: Trees, color: 'text-emerald-400' },
  ];

  const filteredMethodology = methodologyList.filter((m) => {
    const q = methodologySearch.toLowerCase();
    return (
      m.category.toLowerCase().includes(q) ||
      m.factor_name.toLowerCase().includes(q) ||
      m.source.toLowerCase().includes(q) ||
      m.emission_factor.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-10 animate-fadeIn">
      {/* Title Header with Asset Banner */}
      <div className="relative overflow-hidden ui-card p-6 sm:p-8 shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full ui-badge-good text-xs font-bold uppercase tracking-wider mb-3">
              <Leaf className="w-3.5 h-3.5" />
              {isHi ? 'प्रमाणित पर्यावरण प्रभाव मंच' : 'Evidence-Based Environmental Defense'}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-ink tracking-tight">
              {t.green.title}
            </h1>
            <p className="text-sm text-ink-secondary mt-2 leading-relaxed">
              {t.green.subtitle}
            </p>
          </div>

          {/* Quick Provenance Badges */}
          <div className="flex flex-wrap md:flex-col gap-2 shrink-0">
            <span className="ui-badge-info px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-info-fg)]" />
              SIMULATED SCENARIO
            </span>
            <span className="ui-badge-warn px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[var(--status-warn-fg)]" />
              USER-REPORTED (UNVERIFIED)
            </span>
            <span className="ui-badge-good px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              VERIFIED IMPACT AUDIT
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. SUSTAINABILITY OVERVIEW: Verified & Reported Metrics (Never Mixed)      */}
      {/* ========================================================================= */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <Award className="w-5 h-5 text-brand shrink-0" />
            {isHi ? '1. स्थिरता अवलोकन (Sustainability Overview)' : '1. Sustainability Overview'}
          </h2>
          <button
            type="button"
            onClick={reloadDashboard}
            disabled={isLoadingDashboard}
            className="text-xs text-ink-secondary hover:text-brand flex items-center gap-1.5 transition font-medium"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDashboard ? 'animate-spin' : ''}`} />
            {isHi ? 'रीफ्रेश' : 'Refresh Metrics'}
          </button>
        </div>

        {/* Hero Metrics Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {/* Card 1: Verified CO2e */}
          <div className="ui-card p-4 border-[var(--status-good-border)] flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase text-[var(--status-good-fg)] tracking-wider">
              {isHi ? 'प्रमाणित CO2e बचत' : 'Verified CO2e'}
            </span>
            <div className="my-2">
              <span className="text-2xl font-black text-ink tabular-nums">
                {dashboard?.verified_co2e_kg ?? 0}
              </span>
              <span className="text-xs text-ink-secondary ml-1">kg/mo</span>
            </div>
            <span className="text-[11px] text-[var(--status-good-fg)] font-mono font-medium">
              Evidence Audited
            </span>
          </div>

          {/* Card 2: Self-Reported CO2e (Distinct) */}
          <div className="ui-card p-4 border-[var(--status-warn-border)] flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase text-[var(--status-warn-fg)] tracking-wider">
              {isHi ? 'रिपोर्टेड CO2e' : 'Reported CO2e'}
            </span>
            <div className="my-2">
              <span className="text-2xl font-black text-ink tabular-nums">
                {dashboard?.reported_co2e_kg ?? 0}
              </span>
              <span className="text-xs text-ink-secondary ml-1">kg/mo</span>
            </div>
            <span className="text-[11px] text-[var(--status-warn-fg)] font-mono font-medium">
              Pending Evidence
            </span>
          </div>

          {/* Card 3: Verified Fuel */}
          <div className="ui-card p-4 flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase text-[var(--status-info-fg)] tracking-wider flex items-center gap-1">
              <Fuel className="w-3 h-3 shrink-0" />
              {isHi ? 'ईंधन बचत' : 'Fuel Saved'}
            </span>
            <div className="my-2">
              <span className="text-2xl font-black text-ink tabular-nums">
                {dashboard?.verified_fuel_liters ?? 0}
              </span>
              <span className="text-xs text-ink-secondary ml-1">Liters</span>
            </div>
            <span className="text-[11px] text-ink-secondary font-mono">
              Petrol / Diesel
            </span>
          </div>

          {/* Card 4: Verified Electricity */}
          <div className="ui-card p-4 flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase text-[var(--status-warn-fg)] tracking-wider flex items-center gap-1">
              <Zap className="w-3 h-3 shrink-0" />
              {isHi ? 'बिजली बचत' : 'Clean Power'}
            </span>
            <div className="my-2">
              <span className="text-2xl font-black text-ink tabular-nums">
                {dashboard?.verified_electricity_kwh ?? 0}
              </span>
              <span className="text-xs text-ink-secondary ml-1">kWh</span>
            </div>
            <span className="text-[11px] text-ink-secondary font-mono">
              CEA Indian Grid
            </span>
          </div>

          {/* Card 5: Verified Money Saved */}
          <div className="ui-card p-4 flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase text-brand tracking-wider flex items-center gap-1">
              <IndianRupee className="w-3 h-3 shrink-0" />
              {isHi ? 'वित्तीय बचत' : 'Money Saved'}
            </span>
            <div className="my-2">
              <span className="text-2xl font-black text-brand tabular-nums">
                ₹{Math.round(dashboard?.verified_financial_savings_inr ?? 0)}
              </span>
              <span className="text-xs text-ink-secondary ml-1">/mo</span>
            </div>
            <span className="text-[11px] text-ink-secondary font-mono">
              Fuel + Power Costs
            </span>
          </div>

          {/* Card 6: Streak & Commitments */}
          <div className="ui-card p-4 flex flex-col justify-between">
            <span className="text-[11px] font-bold uppercase text-ink-secondary tracking-wider flex items-center gap-1">
              <Calendar className="w-3 h-3 shrink-0 text-brand" />
              {isHi ? 'कंसिस्टेंसी' : 'Active Streak'}
            </span>
            <div className="my-2">
              <span className="text-2xl font-black text-ink tabular-nums">
                {dashboard?.streak_weeks ?? 0}
              </span>
              <span className="text-xs text-ink-secondary ml-1">Weeks</span>
            </div>
            <span className="text-[11px] text-brand font-mono">
              Non-gamified habit
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SUSTAINABILITY ACTION SIMULATOR: 5 Categories with Transparent Math     */}
      {/* ========================================================================= */}
      <div className="ui-card sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand shrink-0" />
              {isHi ? '2. स्थिरता एक्शन सिम्युलेटर (Sustainability Action Simulator)' : '2. Sustainability Action Simulator'}
            </h2>
            <p className="text-xs text-ink-secondary mt-1">
              {isHi
                ? '5 श्रेणियों में भारतीय मानकों के आधार पर अपने वास्तविक प्रभाव की पारदर्शी गणना करें।'
                : 'Interactive multi-category simulation across 5 Indian action domains.'}
            </p>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap gap-1.5 bg-surface-secondary p-1.5 rounded-2xl border border-token">
            {categoriesList.map((cat) => (
              <button
                key={cat.key}
                type="button"
                aria-pressed={activeCategory === cat.key}
                onClick={() => {
                  setActiveCategory(cat.key);
                  if (cat.key === 'TRANSPORT') setSelectedActionType('carpooling_3_person');
                  else if (cat.key === 'WASTE_MANAGEMENT') setSelectedActionType('kitchen_composting');
                  else if (cat.key === 'HOUSEHOLD_ENERGY') setSelectedActionType('ac_at_26c');
                  else if (cat.key === 'WATER_CONSERVATION') setSelectedActionType('rainwater_harvesting');
                  else setSelectedActionType('tree_nurturing');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${
                  activeCategory === cat.key
                    ? 'bg-brand text-brand-fg shadow-sm'
                    : 'text-ink hover:bg-surface-hover'
                }`}
              >
                <cat.icon className="w-3.5 h-3.5 shrink-0" />
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Type Picker per Category */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {activeCategory === 'TRANSPORT' && (
            <>
              {[
                { type: 'carpooling_3_person', label: isHi ? '3-व्यक्ति कारपूल' : '3-Person Carpool', sub: '1/3 emission share' },
                { type: 'metro_transit', label: isHi ? 'मेट्रो रेल' : 'Metro Transit', sub: '16 g CO2/pkm' },
                { type: 'electric_bus', label: isHi ? 'इलेक्ट्रिक बस' : 'Electric Bus', sub: '12 g CO2/pkm' },
                { type: 'walking_cycling', label: isHi ? 'पैदल / साइकिल' : 'Walking / Cycling', sub: 'Zero tailpipe' },
                { type: 'ev_commuter', label: isHi ? 'ईवी कम्यूट' : 'Electric Vehicle', sub: 'Grid factor applied' },
                { type: 'combining_errands', label: isHi ? 'ट्रिप समेकन' : 'Trip Chaining', sub: '30% cold start avoided' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  aria-pressed={selectedActionType === item.type}
                  onClick={() => setSelectedActionType(item.type)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    selectedActionType === item.type
                      ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                      : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
                  }`}
                >
                  <span className="text-xs font-bold block">{item.label}</span>
                  <span className={`text-[11px] block mt-0.5 ${selectedActionType === item.type ? 'opacity-90' : 'text-ink-secondary'}`}>{item.sub}</span>
                </button>
              ))}
            </>
          )}

          {activeCategory === 'WASTE_MANAGEMENT' && (
            <>
              {[
                { type: 'kitchen_composting', label: isHi ? 'किचन कम्पोस्टिंग' : 'Kitchen Composting', sub: 'IPCC Methane Avoidance' },
                { type: 'zero_waste_burning', label: isHi ? 'कचरा न जलाना' : 'Zero Waste Burning', sub: 'CPCB Toxic Particulate Stop' },
                { type: 'waste_segregation', label: isHi ? 'गीला/सूखा पृथक्करण' : 'Segregation & Reusables', sub: 'Dump yard diversion' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  aria-pressed={selectedActionType === item.type}
                  onClick={() => setSelectedActionType(item.type)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    selectedActionType === item.type
                      ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                      : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
                  }`}
                >
                  <span className="text-xs font-bold block">{item.label}</span>
                  <span className={`text-[11px] block mt-0.5 ${selectedActionType === item.type ? 'opacity-90' : 'text-ink-secondary'}`}>{item.sub}</span>
                </button>
              ))}
            </>
          )}

          {activeCategory === 'HOUSEHOLD_ENERGY' && (
            <>
              {[
                { type: 'ac_at_26c', label: isHi ? 'एसी 26°C पर सेट' : 'AC Set to 26°C', sub: 'BEE 6% Rule per °C' },
                { type: 'led_transition', label: isHi ? 'एलईडी लाइटें' : 'LED Transition', sub: '35W saved per bulb' },
                { type: 'standby_elimination', label: isHi ? 'स्टैंडबाय स्विच-ऑफ' : 'Standby Cut-off', sub: 'Phantom power stop' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  aria-pressed={selectedActionType === item.type}
                  onClick={() => setSelectedActionType(item.type)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    selectedActionType === item.type
                      ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                      : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
                  }`}
                >
                  <span className="text-xs font-bold block">{item.label}</span>
                  <span className={`text-[11px] block mt-0.5 ${selectedActionType === item.type ? 'opacity-90' : 'text-ink-secondary'}`}>{item.sub}</span>
                </button>
              ))}
            </>
          )}

          {activeCategory === 'WATER_CONSERVATION' && (
            <>
              {[
                { type: 'rainwater_harvesting', label: isHi ? 'वर्षा जल संचयन' : 'Rainwater Harvesting', sub: 'CGWB yield & pumping' },
                { type: 'leak_repair', label: isHi ? 'नल लीकेज मरम्मत' : 'Plumbing Leak Repair', sub: '50 L/day saved per tap' },
                { type: 'low_flow_fixtures', label: isHi ? 'लो-फ्लो एरेटर' : 'Low-Flow Aerators', sub: '30% tap water reduction' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  aria-pressed={selectedActionType === item.type}
                  onClick={() => setSelectedActionType(item.type)}
                  className={`p-3 rounded-2xl border text-left transition ${
                    selectedActionType === item.type
                      ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                      : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
                  }`}
                >
                  <span className="text-xs font-bold block">{item.label}</span>
                  <span className={`text-[11px] block mt-0.5 ${selectedActionType === item.type ? 'opacity-90' : 'text-ink-secondary'}`}>{item.sub}</span>
                </button>
              ))}
            </>
          )}

          {activeCategory === 'GREEN_HABITS' && (
            <>
              {[
                { type: 'tree_nurturing', label: isHi ? 'वृक्षारोपण एवं देखभाल' : 'Native Tree Care', sub: 'ICFRE 21 kg CO2/yr' },
              ].map((item) => (
                <button
                  key={item.type}
                  type="button"
                  aria-pressed={selectedActionType === item.type}
                  onClick={() => setSelectedActionType(item.type)}
                  className="p-3 rounded-2xl border text-left transition bg-brand text-brand-fg border-transparent shadow-sm"
                >
                  <span className="text-xs font-bold block">{item.label}</span>
                  <span className="text-[11px] opacity-90 block mt-0.5">{item.sub}</span>
                </button>
              ))}
            </>
          )}
        </div>

        {/* Dynamic Parameter Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 p-4 rounded-2xl bg-surface-secondary border border-token">
          {activeCategory === 'TRANSPORT' && (
            <>
              <div>
                <label htmlFor="green-frequency" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'सप्ताहिक फेरे (Days/Week):' : 'Frequency (Days/Week):'} {frequency}
                </label>
                <input
                  id="green-frequency"
                  type="range"
                  min="1"
                  max="7"
                  value={frequency}
                  onChange={(e) => setFrequency(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="green-distance" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'एक तरफ की दूरी (km):' : 'One-Way Distance (km):'} {distanceKm} km
                </label>
                <input
                  id="green-distance"
                  type="range"
                  min="2"
                  max="50"
                  step="1"
                  value={distanceKm}
                  onChange={(e) => setDistanceKm(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="green-baseline-vehicle" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'आधार वाहन (Baseline):' : 'Baseline Vehicle:'}
                </label>
                <select
                  id="green-baseline-vehicle"
                  value={baselineVehicle}
                  onChange={(e) => setBaselineVehicle(e.target.value)}
                  className="ui-input text-xs"
                >
                  <option value="petrol_car">Petrol Car (14.5 km/L • 142g CO2/km)</option>
                  <option value="diesel_car">Diesel Car (16.0 km/L • 164g CO2/km)</option>
                  <option value="two_wheeler">Two-Wheeler Motorcycle (45 km/L • 46g CO2/km)</option>
                  <option value="cng_auto">CNG Auto (25 km/kg • 78g CO2/km)</option>
                </select>
              </div>
            </>
          )}

          {activeCategory === 'HOUSEHOLD_ENERGY' && (
            <>
              <div>
                <label htmlFor="green-ac-temp" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'एसी तापमान वृद्धि (°C ऊपर):' : 'AC Temp Increase (°C):'} +{acTempIncrease}°C
                </label>
                <input
                  id="green-ac-temp"
                  type="range"
                  min="1"
                  max="4"
                  step="1"
                  value={acTempIncrease}
                  onChange={(e) => setAcTempIncrease(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="green-ac-hours" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'प्रतिदिन एसी चलने के घंटे:' : 'Daily AC Operating Hours:'} {acHours}h
                </label>
                <input
                  id="green-ac-hours"
                  type="range"
                  min="2"
                  max="14"
                  step="1"
                  value={acHours}
                  onChange={(e) => setAcHours(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="green-led-bulbs" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'एलईडी बल्ब बदले गए:' : 'LED Bulbs Replaced:'} {ledBulbs}
                </label>
                <input
                  id="green-led-bulbs"
                  type="range"
                  min="1"
                  max="20"
                  value={ledBulbs}
                  onChange={(e) => setLedBulbs(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>
            </>
          )}

          {activeCategory === 'WASTE_MANAGEMENT' && (
            <>
              <div>
                <label htmlFor="green-organic-waste" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'दैनिक जैविक कचरा (kg):' : 'Daily Organic Food Scraps (kg):'} {organicWasteKg} kg
                </label>
                <input
                  id="green-organic-waste"
                  type="range"
                  min="0.5"
                  max="5.0"
                  step="0.5"
                  value={organicWasteKg}
                  onChange={(e) => setOrganicWasteKg(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="green-burning-heaps" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'रोके गए सूखे पत्तों के ढेर (मासिक):' : 'Prevented Leaf Burning Heaps (Monthly):'} {burningHeaps}
                </label>
                <input
                  id="green-burning-heaps"
                  type="range"
                  min="1"
                  max="12"
                  value={burningHeaps}
                  onChange={(e) => setBurningHeaps(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>
            </>
          )}

          {activeCategory === 'WATER_CONSERVATION' && (
            <>
              <div>
                <label htmlFor="green-catchment" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'छत का क्षेत्रफल (m²):' : 'Rooftop Catchment (m²):'} {waterCatchment} m²
                </label>
                <input
                  id="green-catchment"
                  type="range"
                  min="30"
                  max="200"
                  step="10"
                  value={waterCatchment}
                  onChange={(e) => setWaterCatchment(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="green-leaks" className="text-xs font-semibold text-ink block mb-1.5">
                  {isHi ? 'मरम्मत किए गए लीकेज नल:' : 'Plumbing Leaks Repaired:'} {leakCount}
                </label>
                <input
                  id="green-leaks"
                  type="range"
                  min="1"
                  max="6"
                  value={leakCount}
                  onChange={(e) => setLeakCount(Number(e.target.value))}
                  className="w-full accent-[var(--brand-primary)]"
                />
              </div>
            </>
          )}

          {activeCategory === 'GREEN_HABITS' && (
            <div>
              <label htmlFor="green-trees" className="text-xs font-semibold text-ink block mb-1.5">
                {isHi ? 'संरक्षित किए जा रहे देसी पेड़:' : 'Native Urban Trees Nurtured:'} {treeCount}
              </label>
              <input
                id="green-trees"
                type="range"
                min="1"
                max="10"
                value={treeCount}
                onChange={(e) => setTreeCount(Number(e.target.value))}
                className="w-full accent-[var(--brand-primary)]"
              />
            </div>
          )}
        </div>

        {/* Calculated Simulation Output Banner */}
        {simResult && (
          <div className="p-5 rounded-2xl bg-surface-secondary border border-brand/40 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-token pb-3">
              <div>
                <span className="text-xs font-mono text-brand uppercase tracking-wider font-semibold block">
                  Simulated Potential Impact
                </span>
                <h3 className="text-base font-bold text-ink mt-0.5">
                  {simResult.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleCommitAction}
                className="ui-btn-primary text-xs px-4 py-2 self-start sm:self-auto"
              >
                <Target className="w-4 h-4" />
                {isHi ? 'इस एक्शन को कमिट करें' : 'Commit to This Action'}
              </button>
            </div>

            {commitSuccessNotice && (
              <div role="status" className="p-3 rounded-xl ui-badge-good text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {commitSuccessNotice}
              </div>
            )}

            {/* Independent Metric Grid (Never Mixed) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-surface border border-token">
                <span className="text-ink-secondary block">{isHi ? 'मासिक CO2e' : 'Monthly CO2e Avoided'}</span>
                <span className="text-lg font-black text-ink mt-1 block tabular-nums">
                  {simResult.metrics.co2e_avoided_kg_monthly} kg
                </span>
                <span className="text-[11px] text-brand font-mono">
                  {simResult.metrics.co2e_avoided_kg_annual} kg/year
                </span>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-token">
                <span className="text-ink-secondary block">{isHi ? 'मासिक बचत' : 'Financial Savings'}</span>
                <span className="text-lg font-black text-brand mt-1 block tabular-nums">
                  ₹{simResult.metrics.monthly_financial_savings_inr}
                </span>
                <span className="text-[11px] text-ink-secondary font-mono">
                  ₹{simResult.metrics.annual_financial_savings_inr}/year
                </span>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-token">
                <span className="text-ink-secondary block">
                  {activeCategory === 'WATER_CONSERVATION'
                    ? 'Water Saved'
                    : activeCategory === 'HOUSEHOLD_ENERGY'
                    ? 'Electricity Saved'
                    : 'Fuel Saved'}
                </span>
                <span className="text-lg font-black text-ink mt-1 block tabular-nums">
                  {activeCategory === 'WATER_CONSERVATION'
                    ? `${simResult.metrics.water_saved_liters_monthly} L`
                    : activeCategory === 'HOUSEHOLD_ENERGY'
                    ? `${simResult.metrics.electricity_saved_kwh_monthly} kWh`
                    : `${simResult.metrics.fuel_saved_liters_monthly} L`}
                </span>
                <span className="text-[11px] text-[var(--status-info-fg)] font-mono">
                  Conserved Resource
                </span>
              </div>

              <div className="p-3 rounded-xl bg-surface border border-token">
                <span className="text-ink-secondary block">{isHi ? 'स्थानीय वायु प्रदूषक' : 'Local PM2.5 / NOx Avoided'}</span>
                <span className="text-lg font-black text-[var(--status-warn-fg)] mt-1 block tabular-nums">
                  {simResult.metrics.pm25_avoided_grams_monthly}g PM2.5
                </span>
                <span className="text-[11px] text-ink-secondary font-mono">
                  {simResult.metrics.nox_avoided_grams_monthly}g NOx avoided
                </span>
              </div>
            </div>

            {/* Formula & Scientific Disclosure */}
            <div className="text-xs text-ink-secondary bg-surface p-3.5 rounded-xl border border-token space-y-1">
              <div>
                <strong className="text-ink">Formula Applied: </strong>
                {simResult.formula_applied}
              </div>
              <div>
                <strong className="text-ink">Source Benchmark: </strong>
                {simResult.benchmark_source} ({simResult.reference_year}) — {simResult.emission_factor_used}
              </div>
              <div>
                <strong className="text-[var(--status-warn-fg)]">Limitations: </strong>
                {simResult.limitations}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 3. PERSONAL ACTION TRACKER: Lifecycle & Non-gamified Streaks               */}
      {/* ========================================================================= */}
      <div className="ui-card sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand shrink-0" />
              {isHi ? '3. व्यक्तिगत एक्शन ट्रैकर (Personal Action Tracker)' : '3. Personal Action Tracker'}
            </h2>
            <p className="text-xs text-ink-secondary mt-1">
              {isHi
                ? 'कमिट किए गए कार्यों की स्थिति, साप्ताहिक कैलेंडर और जीवनचक्र ट्रैक करें।'
                : 'Track lifecycle states from SIMULATED to COMMITTED, COMPLETED, and VERIFIED.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-ink bg-surface-secondary px-3.5 py-1.5 rounded-xl border border-token">
            <span className="w-2 h-2 rounded-full bg-brand" />
            <span>{dashboard?.active_commitments_count ?? 0} Active</span>
            <span className="text-ink-secondary">|</span>
            <span>{dashboard?.completed_actions_count ?? 0} Completed</span>
            <span className="text-ink-secondary">|</span>
            <span className="text-brand font-bold">{dashboard?.verified_actions_count ?? 0} Verified</span>
          </div>
        </div>

        {/* Action Items List */}
        <div className="space-y-3">
          {(!dashboard?.recent_actions || dashboard.recent_actions.length === 0) ? (
            <p className="text-xs text-ink-secondary py-4 text-center">No actions committed yet. Use the simulator above to commit.</p>
          ) : (
            dashboard.recent_actions.map((act) => {
              const isVerified = act.state === 'VERIFIED';
              const isCompleted = act.state === 'USER_REPORTED_COMPLETED';
              const isCommitted = act.state === 'COMMITTED';

              return (
                <div
                  key={act.id}
                  className="ui-card-secondary p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-ink">{act.title}</span>
                      <span
                        className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full uppercase tracking-wider font-semibold ${
                          isVerified
                            ? 'ui-badge-good'
                            : isCompleted
                            ? 'ui-badge-warn'
                            : 'ui-badge-info'
                        }`}
                      >
                        {act.state}
                      </span>
                      <span className="text-xs text-ink-secondary">({act.target_frequency})</span>
                    </div>

                    <p className="text-xs text-ink-secondary">
                      Impact: <strong className="text-brand">{act.metrics.co2e_avoided_kg_monthly} kg CO2e/mo</strong>
                      {act.metrics.fuel_saved_liters_monthly > 0 && ` • ${act.metrics.fuel_saved_liters_monthly} L fuel`}
                      {act.metrics.electricity_saved_kwh_monthly > 0 && ` • ${act.metrics.electricity_saved_kwh_monthly} kWh`}
                    </p>

                    {act.verification_notes && (
                      <p className="text-xs text-brand font-mono mt-1">
                        {act.verification_notes}
                      </p>
                    )}
                  </div>

                  {/* Actions CTA */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isCommitted && (
                      <button
                        type="button"
                        onClick={() => handleCompleteAction(act.id)}
                        className="ui-badge-warn px-3 py-1.5 rounded-xl text-xs font-semibold transition hover:opacity-90"
                      >
                        {isHi ? 'पूर्ण मार्क करें' : 'Mark Completed'}
                      </button>
                    )}
                    {!isVerified && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedActionForEvidence(act.id);
                          const el = document.getElementById('evidence-centre');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="ui-badge-good px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1 hover:opacity-90"
                      >
                        <Upload className="w-3 h-3" />
                        {isHi ? 'प्रमाण जोड़ें' : 'Attach Evidence'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4. EVIDENCE & VERIFICATION CENTRE: Upload & Decisions API Scoring          */}
      {/* ========================================================================= */}
      <div id="evidence-centre" className="ui-card sm:p-8 space-y-6 shadow-xl">
        <div>
          <h2 className="text-lg font-bold text-ink flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-brand shrink-0" />
            {isHi ? '4. प्रमाण एवं सत्यापन केंद्र (Evidence & Verification Centre)' : '4. Evidence and Verification Centre'}
          </h2>
          <p className="text-xs text-ink-secondary mt-1">
            {isHi
              ? 'टिकट, ईंधन रसीद या कम्पोस्टिंग फोटो अपलोड करें। जेमिनी डिसीजन्स एपीआई स्वचालित रूप से पूर्णता स्कोर की गणना करता है (शून्य PII नीति)।'
              : 'Upload receipt, transit card, or photo evidence. Gemini Decisions API scores completeness while enforcing strict Zero-PII privacy.'}
          </p>
        </div>

        <form onSubmit={handleSubmitEvidence} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="green-ev-action" className="text-xs font-semibold text-ink block mb-1">
              {isHi ? 'सत्यापित करने हेतु एक्शन चुनें:' : 'Select Action to Verify:'}
            </label>
            <select
              id="green-ev-action"
              value={selectedActionForEvidence}
              onChange={(e) => setSelectedActionForEvidence(e.target.value)}
              required
              className="ui-input text-xs"
            >
              <option value="">-- {isHi ? 'एक्शन चुनें' : 'Select action from tracker'} --</option>
              {dashboard?.recent_actions?.map((act) => (
                <option key={act.id} value={act.id}>
                  {act.title} ({act.state})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="green-ev-type" className="text-xs font-semibold text-ink block mb-1">
              {isHi ? 'प्रमाण का प्रकार:' : 'Evidence Document Type:'}
            </label>
            <select
              id="green-ev-type"
              value={evidenceType}
              onChange={(e) => setEvidenceType(e.target.value)}
              className="ui-input text-xs"
            >
              <option value="transit_ticket">Public Transit Smart Card / Metro Receipt</option>
              <option value="photo_receipt">Shared Fuel Split Receipt / Commute Log</option>
              <option value="utility_bill">Electricity Utility Bill (Showing kWh Reduction)</option>
              <option value="photo_compost">Household Kitchen Composting Bin Photo</option>
              <option value="odometer_reading">Active Mobility Walk/Cycle Pedometer Record</option>
            </select>
          </div>

          <div>
            <label htmlFor="green-ev-title" className="text-xs font-semibold text-ink block mb-1">
              {isHi ? 'प्रमाण शीर्षक / संदर्भ:' : 'Evidence Title / Memo:'}
            </label>
            <input
              id="green-ev-title"
              type="text"
              placeholder={isHi ? 'उदा. नवंबर मेट्रो स्मार्टकार्ड टैप रिकॉर्ड' : 'e.g. November Metro Tap Record'}
              value={evidenceTitle}
              onChange={(e) => setEvidenceTitle(e.target.value)}
              required
              className="ui-input text-xs"
            />
          </div>

          <div>
            <label htmlFor="green-ev-file" className="text-xs font-semibold text-ink block mb-1">
              {isHi ? 'दस्तावेज़ फ़ाइल (Photo/PDF/Receipt):' : 'Attach File (Photo / PDF / Receipt):'}
            </label>
            <div className="flex gap-2">
              <input
                id="green-ev-file"
                type="text"
                placeholder="metro_ticket_nov.pdf"
                value={evidenceFileName}
                onChange={(e) => setEvidenceFileName(e.target.value)}
                className="ui-input text-xs"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="green-ev-notes" className="text-xs font-semibold text-ink block mb-1">
              {isHi ? 'विवरण (व्यक्तिगत PII न लिखें):' : 'Verification Notes (Strictly avoid PII like Aadhaar or Phone):'}
            </label>
            <textarea
              id="green-ev-notes"
              rows={2}
              placeholder={isHi ? 'उदा. दैनिक 12 किमी मेट्रो यात्रा सप्ताह में 5 दिन पूर्ण की गई।' : 'e.g. 12 km daily shared office commute completed on weekdays.'}
              value={evidenceNotes}
              onChange={(e) => setEvidenceNotes(e.target.value)}
              required
              className="ui-input text-xs"
            />
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink-secondary">
              Audited by Google Gemini Decisions API Engine (Zero-PII Compliance)
            </span>
            <button
              type="submit"
              disabled={isSubmittingEvidence}
              className="ui-btn-primary text-xs px-5 py-2.5"
            >
              <ShieldCheck className="w-4 h-4" />
              {isSubmittingEvidence ? 'Auditing with Decisions API...' : (isHi ? 'सत्यापन हेतु भेजें' : 'Submit & Verify Evidence')}
            </button>
          </div>
        </form>

        {evidenceNotice && (
          <div
            role="status"
            className={`p-4 rounded-2xl text-xs ${
              evidenceNotice.status === 'VERIFIED'
                ? 'ui-badge-good'
                : 'ui-badge-warn'
            }`}
          >
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Status: {evidenceNotice.status}
            </p>
            <p className="mt-1 font-mono text-xs">{evidenceNotice.notes}</p>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 5. SUSTAINABILITY GOALS: Target Meters & Progress                          */}
      {/* ========================================================================= */}
      <div className="ui-card sm:p-8 space-y-6 shadow-xl">
        <h2 className="text-lg font-bold text-ink flex items-center gap-2">
          <Target className="w-5 h-5 text-brand shrink-0" />
          {isHi ? '5. स्थिरता लक्ष्य (Sustainability Goals)' : '5. Sustainability Goals'}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {(dashboard?.goals || []).map((goal) => {
            const pct = Math.min(100, Math.round((goal.current_value / goal.metric_target) * 100));
            return (
              <div key={goal.id} className="ui-card-secondary p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-ink">{goal.title}</span>
                  <span className="text-[11px] font-mono text-brand uppercase font-semibold shrink-0">
                    {goal.timeframe}
                  </span>
                </div>

                <div className="w-full bg-surface-hover border border-token rounded-full h-2.5 overflow-hidden">
                  <div
                    className="bg-brand h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-ink-secondary">
                  <span>
                    Current: <strong className="text-ink">{goal.current_value}</strong> / {goal.metric_target} {goal.metric_unit}
                  </span>
                  <span className="text-brand font-bold">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. METHODOLOGY & EMISSION FACTORS REGISTRY (Transparent CPCB & CEA Math)  */}
      {/* ========================================================================= */}
      <div className="ui-card sm:p-8 space-y-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-ink flex items-center gap-2">
              <ExternalLink className="w-5 h-5 text-brand shrink-0" />
              {isHi ? '6. कार्यप्रणाली एवं उत्सर्जन गुणांक (Methodology & Emission Factors)' : '6. Methodology and Emission Factors'}
            </h2>
            <p className="text-xs text-ink-secondary mt-1">
              {isHi
                ? 'सरकारी मानकों (CPCB, BEE, CEA, TERI, MoEFCC) का आधिकारिक पारदर्शी रजिस्ट्री।'
                : 'Complete registry of Indian government benchmarks, peer-reviewed factors, and empirical assumptions.'}
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-ink-muted" />
            <input
              type="text"
              placeholder={isHi ? 'गुणांक खोजें...' : 'Search benchmarks...'}
              aria-label={isHi ? 'गुणांक खोजें' : 'Search benchmarks'}
              value={methodologySearch}
              onChange={(e) => setMethodologySearch(e.target.value)}
              className="ui-input pl-9 pr-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Factors Table */}
        <div className="overflow-x-auto rounded-2xl border border-token no-scrollbar">
          <table className="w-full text-left text-xs text-ink">
            <thead className="bg-surface-secondary text-ink-secondary uppercase text-[11px] tracking-wider border-b border-token">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Factor Name</th>
                <th className="px-4 py-3">Emission Factor Applied</th>
                <th className="px-4 py-3">Official Source</th>
                <th className="px-4 py-3">Year</th>
                <th className="px-4 py-3">Scientific Limitations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] bg-surface font-mono text-xs">
              {filteredMethodology.map((f, i) => (
                <tr key={i} className="hover:bg-surface-hover transition">
                  <td className="px-4 py-3 text-brand font-bold">{f.category}</td>
                  <td className="px-4 py-3 text-ink font-semibold">{f.factor_name}</td>
                  <td className="px-4 py-3 text-[var(--status-info-fg)]">{f.emission_factor}</td>
                  <td className="px-4 py-3 text-ink">{f.source}</td>
                  <td className="px-4 py-3 text-ink-secondary">{f.reference_year}</td>
                  <td className="px-4 py-3 text-ink-secondary font-sans text-xs">{f.limitations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
