import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Wind,
  Flame,
  Sparkles,
  Shield,
  Info,
  RefreshCw,
  DoorOpen,
  Camera,
  FileSpreadsheet,
  Cpu,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Clock,
  Coins,
  BookOpen,
  CheckSquare,
  Square
} from 'lucide-react';
import {
  EvidenceRecord,
  IndoorAirAuditResponse,
  IndoorSensorReading,
  RoomEvaluationResponse,
  ParameterEvaluation,
  ParameterStatus,
  RoomActionItem,
  Language
} from '../../types';
import {
  fetchIndoorAudit,
  fetchRoomEvaluation,
  submitIndoorPhotoAssessment,
} from '../../services/api';
import { saveIndoorReading } from '../../services/storage';
import { translations } from '../../i18n/translations';

interface IndoorAirProps {
  language: Language;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
  onAskCopilot?: (prompt: string) => void;
}

type InputTab = 'manual' | 'qualitative' | 'csv' | 'http_json' | 'photo';

export const IndoorAir: React.FC<IndoorAirProps> = ({
  language,
  onInspectEvidence,
}) => {
  const _t = translations[language];
  void _t;
  const isHi = language === 'hi';

  const [selectedRoom, setSelectedRoom] = useState<string>('Living Room');
  const [activeInputTab, setActiveInputTab] = useState<InputTab>('manual');

  // Standard Measurement Schema Inputs (unmeasured by default)
  const [co2, setCo2] = useState<string>('');
  const [pm25, setPm25] = useState<string>('');
  const [pm10, setPm10] = useState<string>('');
  const [temp, setTemp] = useState<string>('');
  const [humidity, setHumidity] = useState<string>('');
  const [voc, setVoc] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Qualitative Room-by-Room Audit State (No Physical Sensor)
  const [auditCooking, setAuditCooking] = useState<string>('lpg_no_exhaust');
  const [auditVentilation, setAuditVentilation] = useState<string>('windows_only');
  const [auditDust, setAuditDust] = useState<string>('moderate');
  const [auditInfiltration, setAuditInfiltration] = useState<string>('minor_gaps');
  const [auditIncense, setAuditIncense] = useState<boolean>(false);
  const [auditSmoking, setAuditSmoking] = useState<boolean>(false);
  const [auditPurifier, setAuditPurifier] = useState<boolean>(false);
  const [qualitativeResult, setQualitativeResult] = useState<IndoorAirAuditResponse | null>(null);
  const [qualitativeLoading, setQualitativeLoading] = useState<boolean>(false);

  // CSV Upload State
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvRowsPreview, setCsvRowsPreview] = useState<any[]>([]);
  const csvFileRef = useRef<HTMLInputElement>(null);

  // Photo Assessment State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoObservations, setPhotoObservations] = useState<string[]>([]);
  const [photoDisclaimer, setPhotoDisclaimer] = useState<string | null>(null);
  const [photoLoading, setPhotoLoading] = useState<boolean>(false);
  const photoFileRef = useRef<HTMLInputElement>(null);

  // Evaluation Response & Local Completed Actions
  const [evaluation, setEvaluation] = useState<RoomEvaluationResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [completedActions, setCompletedActions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    handleRunEvaluation();
  }, [selectedRoom]);

  const handleRunQualitativeAudit = async () => {
    setQualitativeLoading(true);
    setValidationError(null);
    try {
      const res = await fetchIndoorAudit({
        room_type: selectedRoom.toLowerCase(),
        cooking_type: auditCooking,
        ventilation_type: auditVentilation,
        dust_accumulation: auditDust,
        outdoor_infiltration: auditInfiltration,
        incense_or_coils: auditIncense,
        smoking_exposure: auditSmoking,
        has_air_purifier: auditPurifier,
      });
      setQualitativeResult(res);
    } catch (e) {
      setValidationError(e instanceof Error ? e.message : 'Qualitative indoor audit failed.');
    } finally {
      setQualitativeLoading(false);
    }
  };

  const handleRunEvaluation = async (customObservations?: string[]) => {
    setIsLoading(true);
    setValidationError(null);
    try {
      const reading: IndoorSensorReading = {
        room_id: selectedRoom.toLowerCase().replace(/\s+/g, '_'),
        room_name: selectedRoom,
        timestamp: new Date().toISOString(),
        co2_ppm: co2 !== '' ? parseFloat(co2) : null,
        pm25_ugm3: pm25 !== '' ? parseFloat(pm25) : null,
        pm10_ugm3: pm10 !== '' ? parseFloat(pm10) : null,
        temperature_c: temp !== '' ? parseFloat(temp) : null,
        relative_humidity_pct: humidity !== '' ? parseFloat(humidity) : null,
        voc_index: voc !== '' ? parseFloat(voc) : null,
        source:
          activeInputTab === 'csv'
            ? 'CSV_UPLOAD'
            : activeInputTab === 'http_json'
            ? 'HTTP_JSON_SENSOR'
            : activeInputTab === 'photo'
            ? 'USER_REPORTED_ESTIMATE'
            : 'MANUAL_ENTRY',
        photo_url: photoPreview,
        photo_observations: customObservations || photoObservations,
      };

      const res = await fetchRoomEvaluation(reading);
      setEvaluation(res);
      const hasAnySensor = [co2, pm25, pm10, temp, humidity, voc].some((v) => v.trim() !== '');
      if (hasAnySensor) {
        saveIndoorReading(reading);
      }
    } catch (e) {
      setValidationError(e instanceof Error ? e.message : 'Room evaluation error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCsvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n').filter((l) => l.trim().length > 0);
      if (lines.length > 1) {
        const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
        const preview: any[] = [];
        for (let i = 1; i < Math.min(lines.length, 5); i++) {
          const parts = lines[i].split(',').map((p) => p.trim());
          const obj: any = {};
          headers.forEach((h, idx) => {
            obj[h] = parts[idx];
          });
          preview.push(obj);
        }
        setCsvRowsPreview(preview);

        // Auto-populate latest row if available
        const latest = preview[0];
        if (latest.co2) setCo2(latest.co2);
        if (latest.pm25) setPm25(latest.pm25);
        if (latest.pm10) setPm10(latest.pm10);
        if (latest.temp) setTemp(latest.temp);
        if (latest.humidity) setHumidity(latest.humidity);
        if (latest.voc) setVoc(latest.voc);
      }
    };
    reader.readAsText(file);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      setPhotoPreview(dataUrl);
      setPhotoLoading(true);
      setValidationError(null);
      try {
        const res = await submitIndoorPhotoAssessment(selectedRoom);
        const obs = (res.observations || []).map((o) =>
          o.includes('VISUAL OBSERVATION') ? o : `VISUAL OBSERVATION: ${o}`
        );
        setPhotoObservations(obs);
        setPhotoDisclaimer(res.disclaimer || null);
        await handleRunEvaluation(obs);
      } catch (err) {
        setValidationError(err instanceof Error ? err.message : 'Photo assessment failed');
      } finally {
        setPhotoLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleActionComplete = (id: string) => {
    setCompletedActions((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const rooms = [
    'Living Room',
    'Bedroom',
    'Kitchen',
    "Children's Room",
    'Study Room',
    'Custom Room'
  ];

  const getStatusBadge = (status: ParameterStatus) => {
    switch (status) {
      case 'GREEN':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <CheckCircle2 className="w-3 h-3" />
            <span>GREEN (Clean)</span>
          </span>
        );
      case 'YELLOW':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
            <AlertTriangle className="w-3 h-3" />
            <span>YELLOW (Moderate)</span>
          </span>
        );
      case 'RED':
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
            <XCircle className="w-3 h-3" />
            <span>RED (Action Needed)</span>
          </span>
        );
      case 'UNKNOWN':
      default:
        return (
          <span className="flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
            <HelpCircle className="w-3 h-3" />
            <span>UNKNOWN (Unmeasured)</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Room-Check Certified Architecture
              </span>
              <span className="text-xs text-slate-400">NBC 2016 & ISHRAE Standard 10001</span>
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2.5 mt-1.5">
              <Home className="w-6 h-6 text-emerald-400" />
              <span>Indoor Air Action Engine & Sensor Intelligence</span>
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              Understand your home room-by-room, identify likely pollution sources, and execute verified practical actions.
            </p>
          </div>

          {/* Quick Room Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-900 p-1.5 rounded-2xl border border-slate-800 shrink-0">
            {rooms.map((rm) => (
              <button
                key={rm}
                onClick={() => setSelectedRoom(rm)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  selectedRoom === rm
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {rm}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Method Input Panel */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-lg space-y-6">
        {/* Method Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Input Method:</span>
            <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveInputTab('manual')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'manual' ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Manual Reading</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInputTab('qualitative')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'qualitative' ? 'bg-purple-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{isHi ? 'गुणात्मक कमरा ऑडिट' : 'Room Checklist Audit'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInputTab('csv')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'csv' ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV Sensor Log</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInputTab('http_json')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'http_json' ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>HTTP Sensor API</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInputTab('photo')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'photo' ? 'bg-emerald-500 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Photo Checklist</span>
              </button>
            </div>
          </div>

          {activeInputTab === 'qualitative' ? (
            <button
              type="button"
              onClick={handleRunQualitativeAudit}
              disabled={qualitativeLoading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-md"
            >
              {qualitativeLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckSquare className="w-3.5 h-3.5" />}
              <span>{isHi ? 'कमरा ऑडिट चलाएं' : 'Run Qualitative Room Audit'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleRunEvaluation()}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition shadow-md shadow-emerald-500/20"
            >
              {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Shield className="w-3.5 h-3.5" />}
              <span>Evaluate Room Now</span>
            </button>
          )}
        </div>

        {validationError && (
          <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Tab 1: Manual Telemetry */}
        {activeInputTab === 'manual' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <label className="text-slate-400 font-bold block">CO2 (PPM)</label>
              <input
                type="number"
                placeholder="Unmeasured"
                value={co2}
                onChange={(e) => setCo2(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">Threshold: &le;800</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <label className="text-slate-400 font-bold block">PM2.5 (&mu;g/m&sup3;)</label>
              <input
                type="number"
                placeholder="Unmeasured"
                value={pm25}
                onChange={(e) => setPm25(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">CPCB Good: &le;30</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <label className="text-slate-400 font-bold block">PM10 (&mu;g/m&sup3;)</label>
              <input
                type="number"
                placeholder="Unmeasured"
                value={pm10}
                onChange={(e) => setPm10(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">Threshold: &le;50</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <label className="text-slate-400 font-bold block">Temp (&deg;C)</label>
              <input
                type="number"
                step="0.1"
                placeholder="Unmeasured"
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">Comfort: 20-26&deg;C</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <label className="text-slate-400 font-bold block">Humidity (%)</label>
              <input
                type="number"
                placeholder="Unmeasured"
                value={humidity}
                onChange={(e) => setHumidity(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">Healthy: 40-60%</span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
              <label className="text-slate-400 font-bold block">VOC Index</label>
              <input
                type="number"
                placeholder="Unmeasured"
                value={voc}
                onChange={(e) => setVoc(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[10px] text-slate-500 block">Normal: &le;100</span>
            </div>
          </div>
        )}

        {/* Tab 1B: Qualitative Room-by-Room Checklist Audit (No Physical Sensor) */}
        {activeInputTab === 'qualitative' && (
          <div className="space-y-5 text-xs">
            <div className="p-3.5 rounded-xl bg-purple-950/25 border border-purple-500/35 text-purple-100 flex items-center justify-between gap-2">
              <span>
                <strong>Qualitative Household Audit (No Physical Sensor Required):</strong> Assess cooking fuel, ventilation, dust, and infiltration practices in <strong>{selectedRoom}</strong>. Clearly separated from measured physical sensors.
              </span>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-200 border border-purple-400/30 shrink-0">
                Qualitative
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-slate-300 font-bold block mb-1">Cooking Source</label>
                <select
                  value={auditCooking}
                  onChange={(e) => setAuditCooking(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="lpg_exhaust">LPG / Induction + Working Exhaust</option>
                  <option value="lpg_no_exhaust">LPG without Exhaust Fan</option>
                  <option value="traditional_chulha">Solid Fuel / Traditional Chulha</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-bold block mb-1">Ventilation Setup</label>
                <select
                  value={auditVentilation}
                  onChange={(e) => setAuditVentilation(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="cross_ventilation">Cross-Ventilated Windows</option>
                  <option value="windows_only">Single-Side Windows</option>
                  <option value="sealed_ac">Sealed AC Room</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-bold block mb-1">Visible Dust Level</label>
                <select
                  value={auditDust}
                  onChange={(e) => setAuditDust(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="low">Low (Daily Wet Mopping)</option>
                  <option value="moderate">Moderate (Weekly Sweeping)</option>
                  <option value="high">High (Roadside / Dry Broom)</option>
                </select>
              </div>
              <div>
                <label className="text-slate-300 font-bold block mb-1">Door/Window Infiltration</label>
                <select
                  value={auditInfiltration}
                  onChange={(e) => setAuditInfiltration(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="sealed">Weather-Stripped / Sealed</option>
                  <option value="minor_gaps">Minor Sliding Track Gaps</option>
                  <option value="high_gaps">Large Gaps Facing Traffic Road</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={auditIncense}
                  onChange={(e) => setAuditIncense(e.target.checked)}
                  className="accent-purple-500"
                />
                <span className="text-slate-200 font-medium">Incense / Dhoop / Mosquito Coils</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={auditSmoking}
                  onChange={(e) => setAuditSmoking(e.target.checked)}
                  className="accent-purple-500"
                />
                <span className="text-slate-200 font-medium">Indoor Tobacco Smoke Exposure</span>
              </label>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={auditPurifier}
                  onChange={(e) => setAuditPurifier(e.target.checked)}
                  className="accent-emerald-500"
                />
                <span className="text-slate-200 font-medium">True HEPA Air Purifier Active</span>
              </label>
            </div>

            {qualitativeResult && (
              <div className="bg-slate-900/90 border border-purple-500/35 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">
                      Qualitative Audit Score ({selectedRoom}) — Not a Sensor Reading
                    </span>
                    <div className="flex items-baseline gap-2.5 mt-1">
                      <span className="text-3xl font-black text-white tabular-nums">
                        {qualitativeResult.estimated_risk_score}/100
                      </span>
                      <span
                        className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
                        style={{
                          color: qualitativeResult.color,
                          borderColor: `${qualitativeResult.color}66`,
                          backgroundColor: `${qualitativeResult.color}1a`,
                        }}
                      >
                        {qualitativeResult.estimated_risk_label}
                      </span>
                    </div>
                  </div>
                  {qualitativeResult.evidence_record && onInspectEvidence && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspectEvidence(
                          qualitativeResult.evidence_record!,
                          `${selectedRoom} — Qualitative Indoor Audit`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-semibold"
                    >
                      Inspect Evidence Ledger
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-300">{qualitativeResult.sensor_notice}</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.entries(qualitativeResult.interventions_by_budget).map(([tier, items]) => (
                    <div key={tier} className="bg-[#0F1E36] border border-slate-800 rounded-xl p-3.5 space-y-2">
                      <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider block">
                        {tier}
                      </span>
                      {items.map((it, idx) => (
                        <div key={idx} className="text-xs text-slate-300 border-t border-slate-800/70 pt-2">
                          <strong className="text-white block">{isHi ? it.title_hi : it.title_en}</strong>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {isHi ? it.description_hi : it.description_en}
                          </p>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: CSV Upload */}
        {activeInputTab === 'csv' && (
          <div className="space-y-4">
            <input ref={csvFileRef} type="file" accept=".csv" onChange={handleCsvChange} className="hidden" />
            <div
              onClick={() => csvFileRef.current?.click()}
              className="p-6 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl bg-slate-900/40 text-center cursor-pointer transition"
            >
              <FileSpreadsheet className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <span className="text-xs font-bold text-slate-200 block">
                {csvFileName ? `Loaded: ${csvFileName}` : 'Click to Upload Sensor Log (.csv)'}
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Supports standard headers: timestamp, co2, pm25, pm10, temp, humidity, voc
              </span>
            </div>

            {csvRowsPreview.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs text-slate-300">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                    <tr>
                      {Object.keys(csvRowsPreview[0]).map((h) => (
                        <th key={h} className="p-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRowsPreview.map((row, idx) => (
                      <tr key={idx} className="border-t border-slate-800/80">
                        {Object.values(row).map((v: any, cidx) => (
                          <td key={cidx} className="p-2 font-mono text-[11px]">{v}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Generic HTTP/JSON Ingestion */}
        {activeInputTab === 'http_json' && (
          <div className="space-y-3 p-4 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-cyan-400" />
              <span>Generic HTTP REST Sensor Ingestion Endpoint</span>
            </span>
            <p className="text-slate-400 text-[11px]">
              Directly stream telemetry from ESP32, Raspberry Pi, Home Assistant, or Balenair sensors:
            </p>
            <div className="bg-black/80 rounded-lg p-3 font-mono text-[11px] text-emerald-400 overflow-x-auto">
              curl -X POST {typeof window !== 'undefined' ? window.location.origin : ''}/api/indoor-air/sensor-reading \<br />
              &nbsp;&nbsp;-H "Content-Type: application/json" \<br />
              &nbsp;&nbsp;-d '{`{"room_id":"living_room","room_name":"${selectedRoom}","source":"HTTP_JSON_SENSOR","timestamp":"${new Date().toISOString()}","co2_ppm":${co2 || 650},"pm25_ugm3":${pm25 || 42},"temperature_c":${temp || 24.5},"relative_humidity_pct":${humidity || 52}}`}'
            </div>
          </div>
        )}

        {/* Tab 4: Photo Assessment */}
        {activeInputTab === 'photo' && (
          <div className="space-y-4">
            <input ref={photoFileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            <div
              onClick={() => photoFileRef.current?.click()}
              className="p-6 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-xl bg-slate-900/40 text-center cursor-pointer transition"
            >
              <Camera className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <span className="text-xs font-bold text-slate-200 block">
                Upload Room Photo for Visual Layout Observation
              </span>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Strict Engineering Principle: Photos detect visual risk factors (dust build-up, window gaps, lack of exhaust). Photos never guess chemical/PM2.5 numbers.
              </span>
            </div>

            {photoPreview && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-40 rounded-xl overflow-hidden border border-slate-700">
                  <img src={photoPreview} alt="Room visual observation preview" className="w-full h-full object-cover" />
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2 text-xs">
                  <span className="font-bold text-slate-200 block">Visual Observations Checklist:</span>
                  {photoLoading ? (
                    <span className="text-slate-400 flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Loading structured checklist...
                    </span>
                  ) : (
                    <>
                      {photoObservations.map((obs, idx) => (
                        <p key={idx} className="text-slate-300 text-[11px] leading-relaxed">
                          • {obs}
                        </p>
                      ))}
                      {photoDisclaimer && (
                        <p className="text-[10px] text-amber-300/90 pt-1 border-t border-slate-800">
                          {photoDisclaimer}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Room-Check 4-Tier Environmental Evaluation Output */}
      {evaluation && (
        <div className="space-y-6">
          {/* Overall Room Status Banner */}
          <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                  Overall Room Health Status ({evaluation.room_name})
                </span>
                {evaluation.input_classification_label && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                      evaluation.input_classification === 'MEASURED_SENSOR'
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                        : evaluation.input_classification === 'QUALITATIVE_OBSERVATION'
                        ? 'bg-purple-500/15 text-purple-300 border-purple-500/35'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    }`}
                  >
                    {evaluation.input_classification_label}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(evaluation.overall_status)}
                <span className="text-xs text-slate-300">
                  {language === 'hi' ? evaluation.overall_summary_hi : evaluation.overall_summary_en}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {evaluation.evidence_record && onInspectEvidence && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEvidence(
                      evaluation.evidence_record!,
                      `${evaluation.room_name} — Indoor Sensor Evaluation`
                    )
                  }
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-200 text-xs font-semibold transition"
                >
                  Inspect Evidence
                </button>
              )}
              <span className="text-[11px] text-slate-500 font-mono">
                Evaluated: {evaluation.timestamp}
              </span>
            </div>
          </div>

          {/* Parameter-by-Parameter Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {evaluation.parameters.map((param: ParameterEvaluation) => (
              <div
                key={param.parameter}
                className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200">{param.parameter_label}</span>
                    {getStatusBadge(param.status)}
                  </div>

                  <div className="text-2xl font-black font-mono text-white">
                    {param.reading !== null ? `${param.reading} ${param.unit}` : 'Unmeasured'}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {language === 'hi' ? param.explanation_hi : param.explanation}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[11px] space-y-1">
                  <span className="text-emerald-400 font-semibold block">
                    Action: {language === 'hi' ? param.action_recommendation_hi : param.action_recommendation}
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Ref: {param.threshold_reference} ({param.threshold_source})
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* What We Found & Likely Sources */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Info className="w-4 h-4 text-cyan-400" />
                <span>What We Found in {evaluation.room_name}</span>
              </h4>
              <ul className="space-y-1 text-xs text-slate-300">
                {evaluation.what_we_found.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-cyan-400 mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-2">
              <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>Likely Environmental Sources</span>
              </h4>
              <ul className="space-y-1 text-xs text-slate-300">
                {evaluation.likely_sources.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-amber-400 mt-0.5">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Action Plans by Category */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-emerald-400" />
              <span>Step-by-Step Practical Solutions (Free Solutions First)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                ...evaluation.immediate_actions,
                ...evaluation.free_solutions,
                ...evaluation.low_cost_solutions,
                ...evaluation.equipment_solutions
              ].map((item: RoomActionItem) => {
                const isDone = completedActions[item.id] || false;
                return (
                  <div
                    key={item.id}
                    className={`bg-[#0F1E36] border rounded-2xl p-5 shadow-sm space-y-3 transition flex flex-col justify-between ${
                      isDone ? 'border-emerald-500/60 bg-emerald-950/15' : 'border-slate-800'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {item.category}
                        </span>
                        <span className="text-xs font-bold text-emerald-400">
                          {item.cost_estimate}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h4 className={`text-sm font-bold text-white ${isDone ? 'line-through text-slate-400' : ''}`}>
                          {item.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => toggleActionComplete(item.id)}
                          className="text-slate-400 hover:text-emerald-400 transition shrink-0"
                          title="Mark action complete"
                        >
                          {isDone ? <CheckSquare className="w-5 h-5 text-emerald-400" /> : <Square className="w-5 h-5" />}
                        </button>
                      </div>

                      {/* Step by Step Checklist */}
                      <div className="space-y-1 text-xs text-slate-300">
                        {item.step_by_step.map((step, sidx) => (
                          <div key={sidx} className="flex items-start gap-1.5">
                            <span className="text-emerald-400 font-bold shrink-0">{sidx + 1}.</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-800 text-[11px] space-y-1 text-slate-400">
                      <div className="text-rose-400 text-[10px]">
                        <strong>What to avoid:</strong> {item.what_to_avoid}
                      </div>
                      <div className="text-slate-500 text-[10px]">
                        <strong>Verification:</strong> {item.verification_method}
                      </div>
                      <div className="text-slate-500 italic text-[10px]">
                        🔬 {item.scientific_evidence} ({item.evidence_source})
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plant Nuance Note & Disclaimers */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2 text-xs text-slate-400">
            <p className="flex items-start gap-2 text-slate-300">
              <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                <strong>Note on Houseplants:</strong> While indoor plants (e.g. Snake Plant, Areca Palm) provide psychological satisfaction and minor VOC exchange, peer-reviewed building science studies confirm they do <em>not</em> replace mechanical HEPA filtration for microscopic PM2.5.
              </span>
            </p>
            {evaluation.disclaimers.map((disc, idx) => (
              <p key={idx} className="text-[11px] text-slate-500 italic">
                ⚠️ {disc}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
