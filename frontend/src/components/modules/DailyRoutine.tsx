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
  EvidenceRecord,
  TimeSlotGuidance,
  ActivityExposureRecord,
  WeatherData,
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
  weather?: WeatherData | null;
  language: Language;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
}

export const DailyRoutine: React.FC<DailyRoutineProps> = ({
  city,
  aqi,
  pm25 = null,
  weather = null,
  language,
  onInspectEvidence,
}) => {
  const t = translations[language];
  const isHi = language === 'hi';
  const [routine, setRoutine] = useState<DailyRoutineResponse | null>(null);
  const [_isLoading, setIsLoading] = useState(false);

  // Action Tracking State
  const [trackedActions, setTrackedActions] = useState<Record<string, TrackedActionStatus>>(loadTrackedActions);

  // Personal Exposure Calculator State
  const [calcActivity, setCalcActivity] = useState<string>('WALKING');
  const [calcDuration, setCalcDuration] = useState<number>(30);
  const [calcTimeOfDay, setCalcTimeOfDay] = useState<string>('07:00 AM');
  const [manualPm25, setManualPm25] = useState<string>('');
  const [calcResult, setCalcResult] = useState<ActivityExposureRecord | null>(null);
  const [calcLoading, setCalcLoading] = useState<boolean>(false);
  const [_exposureHistory, setExposureHistory] = useState<ActivityExposureRecord[]>(loadExposureHistory);
  void _isLoading;
  void _exposureHistory;

  useEffect(() => {
    if (aqi === null) {
      setRoutine(null);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    fetchDailyRoutine(city, aqi, undefined, {
      temperature_c: weather?.temperature_c ?? undefined,
      wind_speed_kmh: weather?.wind_speed_kmh ?? undefined,
    })
      .then(setRoutine)
      .catch(console.warn)
      .finally(() => setIsLoading(false));
  }, [city, aqi, weather?.temperature_c, weather?.wind_speed_kmh]);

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

  const parsedManualPm25 =
    manualPm25.trim() !== '' && Number.isFinite(Number(manualPm25)) && Number(manualPm25) >= 0
      ? Number(manualPm25)
      : null;
  const resolvedPm25 = pm25 != null ? pm25 : parsedManualPm25;

  const handleCalculateExposure = async () => {
    if (resolvedPm25 === null) return;
    setCalcLoading(true);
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
    } catch (e) {
      console.error('Exposure calculation error', e);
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
        return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      case 'Caution':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'Avoid':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
      default:
        return 'bg-rose-500/20 text-rose-400 border-rose-500/40';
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
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Diurnal Dispersion Synchronized
              </span>
              <span className="text-xs text-slate-400">
                Context City: <strong className="text-emerald-400">{city} ({aqi !== null ? `AQI ${aqi}` : 'AQI Unavailable'})</strong>
              </span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2.5 mt-1.5">
              <Calendar className="w-6 h-6 text-emerald-400" />
              <span>{language === 'hi' ? 'दैनिक स्वच्छ-वायु दिनचर्या एवं एक्सपोज़र इंटेलिजेंस' : 'Daily Routine & Personal Exposure Intelligence'}</span>
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              {language === 'hi'
                ? 'सौर तापीय फैलाव और वायुमंडलीय इनवर्जन के आधार पर व्यक्तिगत दिनचर्या और शारीरिक एक्सपोज़र सूचकांक।'
                : 'Hour-by-hour schedule synchronized with solar convective boundary layer mixing and personal exposure tracking.'}
            </p>
          </div>

          {/* Daily Action Progress Pill */}
          <div className="bg-slate-900/90 border border-slate-700/80 px-4 py-3 rounded-2xl shrink-0 min-w-[200px]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 font-semibold">Today's Protection Actions:</span>
              <span className="font-bold text-emerald-400 font-mono">{completedCount}/{totalSlots} Done</span>
            </div>
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Flagship Section 1: Personal Activity Exposure Calculator (AirSafe Model) */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-400" />
              <span>Personal Activity Exposure Calculator (AirSafe Concentration-Time Model)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Physical model: E = C &times; t (&mu;g&middot;h/m&sup3;) multiplied by ventilation minute-volume (V<sub>E</sub>). Environmental indicator, not internal biological dose.
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300 tabular-nums">
            {pm25 != null
              ? `Modelled PM2.5: ${pm25} µg/m³`
              : parsedManualPm25 !== null
              ? `User-Entered PM2.5: ${parsedManualPm25} µg/m³`
              : 'Insufficient Data: Verified PM2.5 Unavailable'}
          </span>
        </div>

        {pm25 === null && (
          <div className="bg-amber-950/30 border border-amber-500/35 rounded-xl p-3.5 text-xs text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="text-amber-300 block">
                {isHi ? 'अपर्याप्त PM2.5 डेटा (कोई काल्पनिक अनुमान नहीं)' : 'Insufficient Verified PM2.5 Data (No Fabricated Fallback)'}
              </strong>
              <span className="text-amber-100/80">
                {isHi
                  ? 'लाइव PM2.5 उपलब्ध नहीं है। सटीक गणना के लिए आप नीचे अपने सेंसर का PM2.5 मान दर्ज कर सकते हैं।'
                  : 'Live PM2.5 is currently unavailable for this location. PRANVYRA never synthesizes PM2.5 from AQI. Optionally enter your own physical sensor PM2.5 reading:'}
              </span>
            </div>
            <input
              type="number"
              min={0}
              max={1500}
              placeholder="User PM2.5 µg/m³"
              value={manualPm25}
              onChange={(e) => setManualPm25(e.target.value)}
              className="w-full sm:w-44 bg-slate-900 border border-amber-500/40 rounded-lg px-3 py-2 text-white font-mono text-xs"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <label className="text-slate-300 font-bold block mb-1.5">Activity Type</label>
            <select
              value={calcActivity}
              onChange={(e) => setCalcActivity(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500 font-medium"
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
            <label className="text-slate-300 font-bold block mb-1.5">Duration (Minutes)</label>
            <input
              type="number"
              min="5"
              max="240"
              step="5"
              value={calcDuration}
              onChange={(e) => setCalcDuration(parseInt(e.target.value, 10) || 30)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-slate-300 font-bold block mb-1.5">Scheduled Time</label>
            <select
              value={calcTimeOfDay}
              onChange={(e) => setCalcTimeOfDay(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-500 font-medium"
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
              onClick={handleCalculateExposure}
              disabled={calcLoading || resolvedPm25 === null}
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs tracking-wider transition flex items-center justify-center gap-1.5 shadow-md shadow-emerald-500/20"
            >
              {calcLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
              <span>{resolvedPm25 === null ? 'PM2.5 Required' : 'Calculate Indicator'}</span>
            </button>
          </div>
        </div>

        {/* Calculation Result Card */}
        {calcResult && (
          <div className="p-4 rounded-xl bg-slate-900/90 border border-emerald-500/40 space-y-3 text-xs animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Raw Concentration &times; Time</span>
                <span className="text-xl font-black text-white font-mono">{calcResult.concentration_time_indicator}</span>
                <span className="text-[10px] text-slate-500 ml-1">&mu;g&middot;h/m&sup3;</span>
              </div>

              <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                <span className="text-[10px] text-emerald-400 uppercase tracking-wider font-bold block">Respiration-Adjusted Indicator</span>
                <span className="text-xl font-black text-emerald-400 font-mono">{calcResult.activity_adjusted_indicator}</span>
                <span className="text-[10px] text-emerald-500 ml-1">&mu;g&middot;h/m&sup3;</span>
              </div>

              <div className="p-3 rounded-lg bg-black/40 border border-slate-800">
                <span className="text-[10px] text-cyan-400 uppercase tracking-wider font-bold block">Optimal Cleaner Window</span>
                <span className="text-xs font-semibold text-slate-200 block mt-1">{calcResult.alternative_window}</span>
              </div>
            </div>

            <p className="text-slate-300 text-[11px] leading-relaxed italic">
              🔬 {calcResult.comparison_note}
            </p>
          </div>
        )}
      </div>

      {/* Flagship Section 2: Synchronized Time Slots Schedule */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-400" />
            <span>Synchronized Diurnal Schedule & Action Tracking</span>
          </h3>
          <span className="text-xs text-slate-400">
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
                className={`bg-[#0F1E36] border rounded-2xl p-5 sm:p-6 shadow-md transition space-y-3 ${
                  isCompleted ? 'border-emerald-500/50 bg-emerald-950/10' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-emerald-400">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm sm:text-base font-bold text-white">
                        {language === 'hi' ? slot.time_window_hi : slot.time_window}
                      </h4>
                      <span className="text-xs text-slate-400">{slot.expected_aqi_behavior}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full border ${badgeClass}`}>
                      {slot.outdoor_suitability}
                    </span>
                    <span className="text-xs text-slate-400 bg-slate-900 px-2.5 py-1 rounded-full border border-slate-800 font-medium">
                      {slot.activity_type}
                    </span>
                  </div>
                </div>

                {/* Action Recommendation */}
                <p className="text-sm text-slate-200 leading-relaxed font-medium">
                  {language === 'hi' ? slot.recommendation_hi : slot.recommendation_en}
                </p>

                {/* Scientific Why / Atmospheric Inversion Explanation */}
                <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-3 text-xs text-slate-400 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-300 block mb-0.5">
                      {t.routine.whyTitle}:
                    </span>
                    <span>{slot.scientific_why}</span>
                  </div>
                </div>

                {/* Interactive Action Tracking Row */}
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleActionStatusChange(slot.slot_id, isCompleted ? 'rescheduled' : 'completed')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition ${
                        isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isCompleted ? 'Completed' : 'Mark Done'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleActionStatusChange(slot.slot_id, 'skipped', 'Weather / Schedule conflict')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition ${
                        isSkipped
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                          : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <SkipForward className="w-3.5 h-3.5" />
                      <span>{isSkipped ? 'Skipped' : 'Skip'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {slot.evidence_record && onInspectEvidence && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEvidence(
                            slot.evidence_record!,
                            language === 'hi' ? slot.time_window_hi : slot.time_window
                          )
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 font-semibold transition"
                      >
                        {isHi ? 'साक्ष्य देखें' : 'Inspect Evidence'}
                      </button>
                    )}
                    {trackedActions[actionKey] && (
                      <span className="text-[10px] text-slate-500 font-mono">
                        Logged {new Date(trackedActions[actionKey].updated_at).toLocaleTimeString('en-IN')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Flagship Section 3: Weather & AQI Qualified Sustainability Actions */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">
              {language === 'hi' ? 'मौसम एवं एक्यूआई के अनुसार दैनिक हरित कदम' : 'Qualified Sustainability Actions (Weather & AQI Synchronized)'}
            </h3>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-[10px]">
            {aqi === null
              ? 'Live AQI Unavailable'
              : aqi <= 200
              ? 'Active Mobility Permitted'
              : 'Prioritize Indoor Energy Shift'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Action 1: Mobility */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-sky-400 font-bold">
              <Bike className="w-4 h-4" />
              <span>{isHi ? 'कम्यूट विकल्प' : 'Smart Commute Option'}</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              {aqi === null
                ? (isHi ? 'इस शहर का लाइव AQI उपलब्ध नहीं होने से कस्टम कम्यूट सुझाव लंबित है।' : 'Live AQI telemetry unavailable for this city; check local roadside visibility before two-wheeler commute.')
                : aqi <= 150
                ? (isHi ? 'वायु गुणवत्ता मध्यम है। 3 किमी तक की यात्रा के लिए पैदल चलें या इलेक्ट्रिक बस लें। 1.2L ईंधन की बचत होगी।' : 'Air quality is moderate. Suitable for short walk/cycle or Metro/E-Bus commute. Saves ~1.2L fuel.')
                : (isHi ? 'बाहरी प्रदूषण अधिक है। दो-पहिया के स्थान पर साझा कारपूल या वातानुकूलित मेट्रो का प्रयोग करें।' : 'Elevated particulate pollution. Choose AC Metro or 3-person carpool over open two-wheeler to cut tailpipe exposure by 66.7%.')}
            </p>
          </div>

          {/* Action 2: Energy Conservation */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-yellow-400 font-bold">
              <Zap className="w-4 h-4" />
              <span>{isHi ? 'घरेलू ऊर्जा अनुकूलन' : 'Home Energy Efficiency'}</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              {isHi
                ? 'रात को एसी 26°C पर रखें। स्टैंडबाय टीवी और कंप्यूटर अनप्लग करें — ~1.08 kWh प्रतिदिन बिजली बचेगी (BEE मानक)।'
                : 'Maintain AC at 26°C tonight. Eliminate standby phantom power — saves ~1.08 kWh/day and avoids 0.77 kg CO2e (CEA Grid factor).'}
            </p>
          </div>

          {/* Action 3: Waste & Composting */}
          <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Flame className="w-4 h-4" />
              <span>{isHi ? 'कचरा एवं खाद प्रबंधन' : 'Zero Waste & Composting'}</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              {isHi
                ? 'दोपहर 12 बजे से पहले गीले कचरे को कम्पोस्ट बिन में डालें। कभी भी सूखे पत्ते न जलाएं (10 किग्रा कचरा 120 ग्राम जहरीला PM2.5 छोड़ता है)।'
                : 'Aerate household compost bin before noon. Never burn leaf piles — avoids 12g PM2.5 and 3.5g NOx per kg waste (CPCB benchmark).'}
            </p>
          </div>
        </div>
      </div>

      {/* Severe Conditions Public Health Banner */}
      {aqi !== null && aqi > 250 && (
        <div className="bg-rose-950/30 border border-rose-500/40 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-200">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block text-rose-300 mb-0.5">
              Public Health Winter Smog Advisory (CPCB / GRAP Guidelines):
            </span>
            <p className="text-rose-200/90 leading-relaxed text-[11px]">
              Air Quality is in the Severe or High Poor category. Schools are advised to suspend all outdoor sports and physical morning drills. Sensitive household members should stay strictly in sealed rooms with air filtration.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
