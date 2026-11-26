import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Sun,
  Sunrise,
  Sunset,
  Moon,
  ShieldAlert,
  Wind,
  CheckCircle2,
  Clock,
  Info,
  Footprints,
  Activity,
  Bike,
  Flame,
  CheckSquare,
  Square,
  SkipForward,
  RotateCcw,
  Sparkles,
  TrendingDown,
  Layers,
  RefreshCw,
  Zap
} from 'lucide-react';
import {
  DailyRoutineResponse,
  TimeSlotGuidance,
  ActivityExposureRecord,
  Language
} from '../../types';
import { fetchDailyRoutine, calculatePersonalExposure } from '../../services/api';
import {
  loadExposureHistory,
  saveExposureRecord,
  loadTrackedActions,
  saveTrackedAction,
  TrackedActionStatus
} from '../../services/storage';
import { translations } from '../../i18n/translations';

interface DailyRoutineProps {
  city: string;
  aqi: number | null;
  pm25?: number | null;
  language: Language;
}

export const DailyRoutine: React.FC<DailyRoutineProps> = ({ city, aqi, pm25 = null, language }) => {
  const t = translations[language];
  const isHi = language === 'hi';
  const [routine, setRoutine] = useState<DailyRoutineResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Action Tracking State
  const [trackedActions, setTrackedActions] = useState<Record<string, TrackedActionStatus>>(loadTrackedActions);

  // Personal Exposure Calculator State
  const [calcActivity, setCalcActivity] = useState<string>('WALKING');
  const [calcDuration, setCalcDuration] = useState<number>(30);
  const [calcTimeOfDay, setCalcTimeOfDay] = useState<string>('06:30 AM');
  const [calcResult, setCalcResult] = useState<ActivityExposureRecord | null>(null);
  const [calcLoading, setCalcLoading] = useState<boolean>(false);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [exposureHistory, setExposureHistory] = useState<ActivityExposureRecord[]>(loadExposureHistory);

  useEffect(() => {
    if (aqi === null) {
      setRoutine(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    fetchDailyRoutine(city, aqi)
      .then(setRoutine)
      .catch(console.warn)
      .finally(() => setIsLoading(false));
  }, [city, aqi]);

  const handleActionStatusChange = (slotId: string, status: 'completed' | 'skipped' | 'rescheduled', reason?: string) => {
    const item: TrackedActionStatus = {
      slot_id: slotId,
      action_id: `act_${slotId}`,
      status,
      reason,
      updated_at: new Date().toISOString(),
    };
    saveTrackedAction(item);
    setTrackedActions((prev) => ({ ...prev, [`${slotId}_act_${slotId}`]: item }));
  };

  const resolvedPm25 = pm25 != null ? pm25 : aqi !== null ? Math.round(aqi * 0.65) : null;

  const handleCalculateExposure = async () => {
    if (resolvedPm25 === null) return;
    setCalcLoading(true);
    setCalcError(null);
    try {
      const res = await calculatePersonalExposure({
        activity_type: calcActivity,
        duration_minutes: calcDuration,
        time_of_day: calcTimeOfDay,
        location: city,
        pm25_ugm3: resolvedPm25,
      });
      setCalcResult(res);
      saveExposureRecord(res);
      setExposureHistory(loadExposureHistory());
    } catch (e: any) {
      console.error('Exposure calculation error', e);
      setCalcError(
        e?.message ||
          (isHi
            ? 'व्यक्तिगत एक्सपोज़र सूचकांक की गणना विफल रही। कृपया पुनः प्रयास करें।'
            : 'Unable to calculate exposure indicator right now. Please retry.')
      );
    } finally {
      setCalcLoading(false);
    }
  };

  const getSlotIcon = (slotId: string) => {
    if (slotId.includes('0600') || slotId.includes('0700') || slotId === 'early_morning') return Sunrise;
    if (slotId.includes('1300') || slotId === 'afternoon') return Sun;
    if (slotId.includes('1700') || slotId === 'evening') return Sunset;
    return Moon;
  };

  const getSuitabilityBadge = (status: string) => {
    switch (status) {
      case 'Safe':
      case 'Safe (Indoors)':
        return 'ui-badge-good';
      case 'Caution':
        return 'ui-badge-warn';
      case 'Avoid':
        return 'ui-badge-warn';
      default:
        return 'ui-badge-danger';
    }
  };

  // Completion stats
  const totalSlots = routine?.slots.length || 0;
  const completedCount = routine?.slots.filter(
    (s) => trackedActions[`${s.slot_id}_act_${s.slot_id}`]?.status === 'completed'
  ).length || 0;
  const progressPercent = totalSlots > 0 ? Math.round((completedCount / totalSlots) * 100) : 0;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Title Header with Progress Tracker */}
      <div className="ui-card sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ui-badge-good px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">
                Diurnal Dispersion Synchronized
              </span>
              <span className="text-xs text-ink-secondary">
                Context City: <strong className="text-brand">{city} ({aqi !== null ? `AQI ${aqi}` : 'AQI Unavailable'})</strong>
              </span>
            </div>
            <h2 className="text-2xl font-black text-ink flex items-center gap-2.5 mt-1.5">
              <Calendar className="w-6 h-6 text-brand shrink-0" />
              <span>{language === 'hi' ? 'दैनिक स्वच्छ-वायु दिनचर्या एवं एक्सपोज़र इंटेलिजेंस' : 'Daily Routine & Personal Exposure Intelligence'}</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
              {language === 'hi'
                ? 'सौर तापीय फैलाव और वायुमंडलीय इनवर्जन के आधार पर व्यक्तिगत दिनचर्या और शारीरिक एक्सपोज़र सूचकांक।'
                : 'Hour-by-hour schedule synchronized with solar convective boundary layer mixing and personal exposure tracking.'}
            </p>
          </div>

          {/* Daily Action Progress Pill */}
          <div className="bg-surface-secondary border border-token px-4 py-3 rounded-2xl shrink-0 min-w-[200px] w-full sm:w-auto">
            <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
              <span className="text-ink-secondary font-semibold">Today's Protection Actions:</span>
              <span className="font-bold text-brand font-mono">{completedCount}/{totalSlots} Done</span>
            </div>
            <div className="w-full bg-surface-hover border border-token h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-brand h-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Flagship Section 1: Personal Activity Exposure Calculator (AirSafe Model) */}
      <div className="ui-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-token pb-3">
          <div>
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand shrink-0" />
              <span>Personal Activity Exposure Calculator (AirSafe Concentration-Time Model)</span>
            </h3>
            <p className="text-xs text-ink-secondary mt-0.5">
              Physical model: E = C &times; t (&mu;g&middot;h/m&sup3;) multiplied by ventilation minute-volume (V<sub>E</sub>). Environmental indicator, not internal biological dose.
            </p>
          </div>
          <span className="text-xs font-mono px-3 py-1 rounded-full bg-surface-secondary border border-token text-ink font-medium shrink-0">
            {pm25 != null
              ? `Live PM2.5: ${pm25} µg/m³`
              : aqi !== null
              ? `Est. PM2.5 (from AQI): ~${Math.round(aqi * 0.65)} µg/m³`
              : 'PM2.5 Telemetry Unavailable'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <label htmlFor="routine-activity" className="text-ink font-bold block mb-1.5">Activity Type</label>
            <select
              id="routine-activity"
              value={calcActivity}
              onChange={(e) => setCalcActivity(e.target.value)}
              className="ui-input text-xs font-medium"
            >
              <option value="RESTING">Resting / Sitting (1.0x Minute Volume)</option>
              <option value="WALKING">Walking / Light Commute (2.2x Minute Volume)</option>
              <option value="COMMUTING">Two-Wheeler Commute (2.5x Plume Exposure)</option>
              <option value="OUTDOOR_WORK">Outdoor Physical Work (2.8x Minute Volume)</option>
              <option value="CYCLING">Bicycle Commute (3.5x Minute Volume)</option>
              <option value="RUNNING">Brisk Running / Jogging (4.8x Minute Volume)</option>
            </select>
          </div>

          <div>
            <label htmlFor="routine-duration" className="text-ink font-bold block mb-1.5">Duration (Minutes)</label>
            <input
              id="routine-duration"
              type="number"
              min="5"
              max="240"
              step="5"
              value={calcDuration}
              onChange={(e) => setCalcDuration(parseInt(e.target.value, 10) || 30)}
              className="ui-input font-mono text-xs"
            />
          </div>

          <div>
            <label htmlFor="routine-time" className="text-ink font-bold block mb-1.5">Scheduled Time</label>
            <select
              id="routine-time"
              value={calcTimeOfDay}
              onChange={(e) => setCalcTimeOfDay(e.target.value)}
              className="ui-input text-xs font-medium"
            >
              <option value="06:30 AM">06:30 AM (Morning Inversion Peak)</option>
              <option value="08:00 AM">08:00 AM (Rush Hour Transit)</option>
              <option value="01:30 PM">01:30 PM (Midday Solar Dispersion)</option>
              <option value="06:00 PM">06:00 PM (Evening Commute Surge)</option>
              <option value="09:00 PM">09:00 PM (Night Stagnation)</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              data-testid="calculate-exposure-btn"
              onClick={handleCalculateExposure}
              disabled={calcLoading || resolvedPm25 === null}
              className="w-full ui-btn-primary py-2.5 text-xs tracking-wider"
            >
              {calcLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
              <span>{calcLoading ? 'Calculating...' : 'Calculate Indicator'}</span>
            </button>
          </div>
        </div>

        {calcError && (
          <div role="alert" data-testid="exposure-calc-error" className="ui-badge-danger rounded-xl p-3 text-xs flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{calcError}</span>
          </div>
        )}

        {/* Calculation Result Card */}
        {calcResult && (
          <div data-testid="exposure-calc-result" className="ui-card-secondary border-brand p-4 space-y-3 text-xs animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-surface border border-token">
                <span className="text-[11px] text-ink-secondary uppercase tracking-wider block">Raw Concentration &times; Time</span>
                <span className="text-xl font-black text-ink font-mono">{calcResult.concentration_time_indicator}</span>
                <span className="text-xs text-ink-secondary ml-1">&mu;g&middot;h/m&sup3;</span>
              </div>

              <div className="p-3 rounded-lg ui-badge-good">
                <span className="text-[11px] uppercase tracking-wider font-bold block">Respiration-Adjusted Indicator</span>
                <span className="text-xl font-black font-mono">{calcResult.activity_adjusted_indicator}</span>
                <span className="text-xs ml-1 font-medium">&mu;g&middot;h/m&sup3;</span>
              </div>

              <div className="p-3 rounded-lg bg-surface border border-token">
                <span className="text-[11px] text-[var(--status-info-fg)] uppercase tracking-wider font-bold block">Optimal Cleaner Window</span>
                <span className="text-xs font-semibold text-ink block mt-1">{calcResult.alternative_window}</span>
              </div>
            </div>

            <p className="text-ink-secondary text-xs leading-relaxed italic">
              {calcResult.comparison_note}
            </p>
          </div>
        )}
      </div>

      {/* Flagship Section 2: Synchronized Time Slots Schedule */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-token pb-2">
          <h3 className="text-base font-bold text-ink flex items-center gap-2">
            <Clock className="w-5 h-5 text-brand shrink-0" />
            <span>Synchronized Diurnal Schedule & Action Tracking</span>
          </h3>
          <span className="text-xs text-ink-secondary">
            {routine?.dispersion_factor_summary}
          </span>
        </div>

        <div className="space-y-4">
          {routine?.slots.map((slot: TimeSlotGuidance) => {
            const IconComp = getSlotIcon(slot.slot_id);
            const badgeClass = getSuitabilityBadge(slot.outdoor_suitability);
            const actionKey = `${slot.slot_id}_act_${slot.slot_id}`;
            const currentStatus = trackedActions[actionKey]?.status;
            const isCompleted = currentStatus === 'completed';
            const isSkipped = currentStatus === 'skipped';

            return (
              <div
                key={slot.slot_id}
                className={`ui-card p-5 sm:p-6 transition space-y-3 ${
                  isCompleted ? 'border-brand ring-1 ring-brand/30' : 'border-token'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-token pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-surface-secondary border border-token text-brand shrink-0">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm sm:text-base font-bold text-ink">
                        {language === 'hi' ? slot.time_window_hi : slot.time_window}
                      </h4>
                      <span className="text-xs text-ink-secondary">{slot.expected_aqi_behavior}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${badgeClass}`}>
                      {slot.outdoor_suitability}
                    </span>
                    <span className="text-xs text-ink-secondary bg-surface-secondary px-2.5 py-1 rounded-full border border-token font-medium">
                      {slot.activity_type}
                    </span>
                  </div>
                </div>

                {/* Action Recommendation */}
                <p className="text-sm text-ink leading-relaxed font-medium">
                  {language === 'hi' ? slot.recommendation_hi : slot.recommendation_en}
                </p>

                {/* Scientific Why / Atmospheric Inversion Explanation */}
                <div className="ui-card-secondary p-3 text-xs text-ink-secondary flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-[var(--status-info-fg)] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-ink block mb-0.5">
                      {t.routine.whyTitle}:
                    </span>
                    <span>{slot.scientific_why}</span>
                  </div>
                </div>

                {/* Interactive Action Tracking Row */}
                <div className="pt-2 border-t border-token flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleActionStatusChange(slot.slot_id, isCompleted ? 'rescheduled' : 'completed')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition border ${
                        isCompleted
                          ? 'bg-brand text-brand-fg border-transparent'
                          : 'bg-surface-secondary text-ink border-token hover:bg-surface-hover'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isCompleted ? 'Completed' : 'Mark Done'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleActionStatusChange(slot.slot_id, 'skipped', 'Weather / Schedule conflict')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition border ${
                        isSkipped
                          ? 'ui-badge-warn'
                          : 'bg-surface-secondary text-ink-secondary border-token hover:text-ink hover:bg-surface-hover'
                      }`}
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>{isSkipped ? 'Skipped' : 'Skip'}</span>
                    </button>
                  </div>

                  {trackedActions[actionKey] && (
                    <span className="text-xs text-ink-secondary font-mono">
                      Logged {new Date(trackedActions[actionKey].updated_at).toLocaleTimeString('en-IN')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Flagship Section 3: Weather & AQI Qualified Sustainability Actions */}
      <div className="ui-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-token pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-brand shrink-0" />
            <h3 className="text-base font-bold text-ink">
              {language === 'hi' ? 'मौसम एवं एक्यूआई के अनुसार दैनिक हरित कदम' : 'Qualified Sustainability Actions (Weather & AQI Synchronized)'}
            </h3>
          </div>
          <span className="ui-badge-good text-[11px] px-2.5 py-1 rounded-full font-mono font-semibold">
            {aqi === null
              ? 'Live AQI Unavailable'
              : aqi <= 200
              ? 'Active Mobility Permitted'
              : 'Prioritize Indoor Energy Shift'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Action 1: Mobility */}
          <div className="ui-card-secondary p-4 space-y-2">
            <div className="flex items-center gap-2 text-[var(--status-info-fg)] font-bold">
              <Bike className="w-4 h-4 shrink-0" />
              <span>{isHi ? 'कम्यूट विकल्प' : 'Smart Commute Option'}</span>
            </div>
            <p className="text-ink-secondary text-xs leading-relaxed">
              {aqi === null
                ? (isHi ? 'इस शहर का लाइव AQI उपलब्ध नहीं होने से कस्टम कम्यूट सुझाव लंबित है।' : 'Live AQI telemetry unavailable for this city; check local roadside visibility before two-wheeler commute.')
                : aqi <= 150
                ? (isHi ? 'वायु गुणवत्ता मध्यम है। 3 किमी तक की यात्रा के लिए पैदल चलें या इलेक्ट्रिक बस लें। 1.2L ईंधन की बचत होगी।' : 'Air quality is moderate. Suitable for short walk/cycle or Metro/E-Bus commute. Saves ~1.2L fuel.')
                : (isHi ? 'बाहरी प्रदूषण अधिक है। दो-पहिया के स्थान पर साझा कारपूल या वातानुकूलित मेट्रो का प्रयोग करें।' : 'Elevated particulate pollution. Choose AC Metro or 3-person carpool over open two-wheeler to cut tailpipe exposure by 66.7%.')}
            </p>
          </div>

          {/* Action 2: Energy Conservation */}
          <div className="ui-card-secondary p-4 space-y-2">
            <div className="flex items-center gap-2 text-[var(--status-warn-fg)] font-bold">
              <Zap className="w-4 h-4 shrink-0" />
              <span>{isHi ? 'घरेलू ऊर्जा अनुकूलन' : 'Home Energy Efficiency'}</span>
            </div>
            <p className="text-ink-secondary text-xs leading-relaxed">
              {isHi
                ? 'रात को एसी 26°C पर रखें। स्टैंडबाय टीवी और कंप्यूटर अनप्लग करें — ~1.08 kWh प्रतिदिन बिजली बचेगी (BEE मानक)।'
                : 'Maintain AC at 26°C tonight. Eliminate standby phantom power — saves ~1.08 kWh/day and avoids 0.77 kg CO2e (CEA Grid factor).'}
            </p>
          </div>

          {/* Action 3: Waste & Composting */}
          <div className="ui-card-secondary p-4 space-y-2">
            <div className="flex items-center gap-2 text-[var(--status-warn-fg)] font-bold">
              <Flame className="w-4 h-4 shrink-0" />
              <span>{isHi ? 'कचरा एवं खाद प्रबंधन' : 'Zero Waste & Composting'}</span>
            </div>
            <p className="text-ink-secondary text-xs leading-relaxed">
              {isHi
                ? 'दोपहर 12 बजे से पहले गीले कचरे को कम्पोस्ट बिन में डालें। कभी भी सूखे पत्ते न जलाएं (10 किग्रा कचरा 120 ग्राम जहरीला PM2.5 छोड़ता है)।'
                : 'Aerate household compost bin before noon. Never burn leaf piles — avoids 12g PM2.5 and 3.5g NOx per kg waste (CPCB benchmark).'}
            </p>
          </div>
        </div>
      </div>

      {/* Severe Conditions Public Health Banner */}
      {aqi !== null && aqi > 250 && (
        <div role="alert" className="ui-badge-danger rounded-2xl p-4 flex items-start gap-3 text-xs">
          <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-ink mb-0.5">
              Public Health Winter Smog Advisory (CPCB / GRAP Guidelines):
            </span>
            <p className="text-ink-secondary leading-relaxed text-xs">
              Air Quality is in the Severe or High Poor category. Schools are advised to suspend all outdoor sports and physical morning drills. Sensitive household members should stay strictly in sealed rooms with air filtration.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
