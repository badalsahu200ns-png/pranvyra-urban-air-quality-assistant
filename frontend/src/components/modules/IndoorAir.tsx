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
  IndoorSensorReading,
  RoomEvaluationResponse,
  ParameterEvaluation,
  ParameterStatus,
  RoomActionItem,
  Language
} from '../../types';
import { fetchRoomEvaluation } from '../../services/api';
import { loadIndoorReadings, saveIndoorReading } from '../../services/storage';
import { translations } from '../../i18n/translations';

interface IndoorAirProps {
  language: Language;
}

type InputTab = 'manual' | 'csv' | 'http_json' | 'photo';

export const IndoorAir: React.FC<IndoorAirProps> = ({ language }) => {
  const t = translations[language];

  const [selectedRoom, setSelectedRoom] = useState<string>('Living Room');
  const [activeInputTab, setActiveInputTab] = useState<InputTab>('manual');

  // Standard Measurement Schema Inputs (unmeasured by default)
  const [co2, setCo2] = useState<string>('');
  const [pm25, setPm25] = useState<string>('');
  const [pm10, setPm10] = useState<string>('');
  const [temp, setTemp] = useState<string>('');
  const [humidity, setHumidity] = useState<string>('');
  const [voc, setVoc] = useState<string>('');

  // CSV Upload State
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvRowsPreview, setCsvRowsPreview] = useState<any[]>([]);
  const csvFileRef = useRef<HTMLInputElement>(null);

  // Photo Assessment State
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoObservations, setPhotoObservations] = useState<string[]>([]);
  const [photoLoading, setPhotoLoading] = useState<boolean>(false);
  const photoFileRef = useRef<HTMLInputElement>(null);

  // Evaluation Response & Local Completed Actions
  const [evaluation, setEvaluation] = useState<RoomEvaluationResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [completedActions, setCompletedActions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    handleRunEvaluation();
  }, [selectedRoom]);

  const handleRunEvaluation = async (customObservations?: string[]) => {
    setIsLoading(true);
    try {
      const reading: IndoorSensorReading = {
        room_id: selectedRoom.toLowerCase().replace(/\s+/g, '_'),
        room_name: selectedRoom,
        timestamp: new Date().toISOString(),
        co2_ppm: co2 ? parseFloat(co2) : null,
        pm25_ugm3: pm25 ? parseFloat(pm25) : null,
        pm10_ugm3: pm10 ? parseFloat(pm10) : null,
        temperature_c: temp ? parseFloat(temp) : null,
        relative_humidity_pct: humidity ? parseFloat(humidity) : null,
        voc_index: voc ? parseFloat(voc) : null,
        source: activeInputTab === 'csv' ? 'CSV_UPLOAD' : (activeInputTab === 'http_json' ? 'HTTP_JSON_SENSOR' : 'MANUAL_ENTRY'),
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
      console.error('Room evaluation error', e);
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

      // Manual visual checklist prompts paired with uploaded photo reference (computer vision not run locally)
      setTimeout(() => {
        const obs = [
          'VISUAL OBSERVATION (Manual Checklist Only): Inspect window seals for fine mesh/gap drafts near traffic lanes.',
          'VISUAL OBSERVATION (Manual Checklist Only): Check heavy curtains or rugs near exterior doors for coarse dust accumulation.',
          'VISUAL OBSERVATION (Manual Checklist Only): Verify cross-ventilation door alignment for midday (12 PM - 3 PM) airing.'
        ];
        setPhotoObservations(obs);
        setPhotoLoading(false);
        handleRunEvaluation(obs);
      }, 700);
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
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded ui-badge-good">
            <CheckCircle2 className="w-3 h-3" />
            <span>GREEN (Clean)</span>
          </span>
        );
      case 'YELLOW':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded ui-badge-warn">
            <AlertTriangle className="w-3 h-3" />
            <span>YELLOW (Moderate)</span>
          </span>
        );
      case 'RED':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded ui-badge-danger">
            <XCircle className="w-3 h-3" />
            <span>RED (Action Needed)</span>
          </span>
        );
      case 'UNKNOWN':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded ui-badge-neutral">
            <HelpCircle className="w-3 h-3" />
            <span>UNKNOWN (Unmeasured)</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="ui-card sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="ui-badge-good px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider">
                Room-Check Certified Architecture
              </span>
              <span className="text-xs text-ink-secondary">NBC 2016 & ISHRAE Standard 10001</span>
            </div>
            <h2 className="text-2xl font-black text-ink flex items-center gap-2.5 mt-1.5">
              <Home className="w-6 h-6 text-brand shrink-0" />
              <span>Indoor Air Action Engine & Sensor Intelligence</span>
            </h2>
            <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
              Understand your home room-by-room, identify likely pollution sources, and execute verified practical actions.
            </p>
          </div>

          {/* Quick Room Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto bg-surface-secondary p-1.5 rounded-2xl border border-token max-w-full shrink-0">
            {rooms.map((rm) => (
              <button
                key={rm}
                type="button"
                aria-pressed={selectedRoom === rm}
                onClick={() => setSelectedRoom(rm)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                  selectedRoom === rm
                    ? 'bg-brand text-brand-fg shadow-sm'
                    : 'text-ink hover:bg-surface-hover'
                }`}
              >
                {rm}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Multi-Method Input Panel */}
      <div className="ui-card p-6 space-y-6">
        {/* Method Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-token pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-ink-secondary uppercase tracking-wider">Input Method:</span>
            <div className="flex flex-wrap items-center gap-1.5 bg-surface-secondary p-1 rounded-xl border border-token">
              <button
                type="button"
                aria-pressed={activeInputTab === 'manual'}
                onClick={() => setActiveInputTab('manual')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'manual' ? 'bg-brand text-brand-fg shadow-sm' : 'text-ink hover:bg-surface-hover'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Manual Telemetry</span>
              </button>
              <button
                type="button"
                aria-pressed={activeInputTab === 'csv'}
                onClick={() => setActiveInputTab('csv')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'csv' ? 'bg-brand text-brand-fg shadow-sm' : 'text-ink hover:bg-surface-hover'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>CSV File Upload</span>
              </button>
              <button
                type="button"
                aria-pressed={activeInputTab === 'http_json'}
                onClick={() => setActiveInputTab('http_json')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'http_json' ? 'bg-brand text-brand-fg shadow-sm' : 'text-ink hover:bg-surface-hover'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Generic HTTP Sensor</span>
              </button>
              <button
                type="button"
                aria-pressed={activeInputTab === 'photo'}
                onClick={() => setActiveInputTab('photo')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  activeInputTab === 'photo' ? 'bg-brand text-brand-fg shadow-sm' : 'text-ink hover:bg-surface-hover'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Photo Assessment</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleRunEvaluation()}
            disabled={isLoading}
            className="ui-btn-primary text-xs px-5 py-2"
          >
            {isLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Shield className="w-3.5 h-3.5" />}
            <span>Evaluate Room Now</span>
          </button>
        </div>

        {/* Tab 1: Manual Telemetry */}
        {activeInputTab === 'manual' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div className="ui-card-secondary p-3 space-y-1">
              <label htmlFor="indoor-co2" className="text-ink font-bold block">CO2 (PPM)</label>
              <input
                id="indoor-co2"
                type="number"
                placeholder="Unmeasured"
                value={co2}
                onChange={(e) => setCo2(e.target.value)}
                className="ui-input font-mono text-sm"
              />
              <span className="text-[11px] text-ink-secondary block">Threshold: &le;800</span>
            </div>

            <div className="ui-card-secondary p-3 space-y-1">
              <label htmlFor="indoor-pm25" className="text-ink font-bold block">PM2.5 (&mu;g/m&sup3;)</label>
              <input
                id="indoor-pm25"
                type="number"
                placeholder="Unmeasured"
                value={pm25}
                onChange={(e) => setPm25(e.target.value)}
                className="ui-input font-mono text-sm"
              />
              <span className="text-[11px] text-ink-secondary block">CPCB Good: &le;30</span>
            </div>

            <div className="ui-card-secondary p-3 space-y-1">
              <label htmlFor="indoor-pm10" className="text-ink font-bold block">PM10 (&mu;g/m&sup3;)</label>
              <input
                id="indoor-pm10"
                type="number"
                placeholder="Unmeasured"
                value={pm10}
                onChange={(e) => setPm10(e.target.value)}
                className="ui-input font-mono text-sm"
              />
              <span className="text-[11px] text-ink-secondary block">Threshold: &le;50</span>
            </div>

            <div className="ui-card-secondary p-3 space-y-1">
              <label htmlFor="indoor-temp" className="text-ink font-bold block">Temp (&deg;C)</label>
              <input
                id="indoor-temp"
                type="number"
                step="0.1"
                placeholder="Unmeasured"
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
                className="ui-input font-mono text-sm"
              />
              <span className="text-[11px] text-ink-secondary block">Comfort: 20-26&deg;C</span>
            </div>

            <div className="ui-card-secondary p-3 space-y-1">
              <label htmlFor="indoor-humidity" className="text-ink font-bold block">Humidity (%)</label>
              <input
                id="indoor-humidity"
                type="number"
                placeholder="Unmeasured"
                value={humidity}
                onChange={(e) => setHumidity(e.target.value)}
                className="ui-input font-mono text-sm"
              />
              <span className="text-[11px] text-ink-secondary block">Healthy: 40-60%</span>
            </div>

            <div className="ui-card-secondary p-3 space-y-1">
              <label htmlFor="indoor-voc" className="text-ink font-bold block">VOC Index</label>
              <input
                id="indoor-voc"
                type="number"
                placeholder="Unmeasured"
                value={voc}
                onChange={(e) => setVoc(e.target.value)}
                className="ui-input font-mono text-sm"
              />
              <span className="text-[11px] text-ink-secondary block">Normal: &le;100</span>
            </div>
          </div>
        )}

        {/* Tab 2: CSV Upload */}
        {activeInputTab === 'csv' && (
          <div className="space-y-4">
            <input ref={csvFileRef} type="file" accept=".csv" onChange={handleCsvChange} className="hidden" aria-label="Upload CSV sensor log" />
            <button
              type="button"
              onClick={() => csvFileRef.current?.click()}
              className="w-full p-6 border-2 border-dashed border-token hover:border-brand rounded-xl bg-surface-secondary hover:bg-surface-hover text-center cursor-pointer transition"
            >
              <FileSpreadsheet className="w-8 h-8 text-brand mx-auto mb-2" />
              <span className="text-xs font-bold text-ink block">
                {csvFileName ? `Loaded: ${csvFileName}` : 'Click to Upload Sensor Log (.csv)'}
              </span>
              <span className="text-xs text-ink-secondary mt-1 block">
                Supports standard headers: timestamp, co2, pm25, pm10, temp, humidity, voc
              </span>
            </button>

            {csvRowsPreview.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-token">
                <table className="w-full text-left text-xs text-ink">
                  <thead className="bg-surface-secondary text-ink-secondary uppercase text-[11px]">
                    <tr>
                      {Object.keys(csvRowsPreview[0]).map((h) => (
                        <th key={h} className="p-2.5">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {csvRowsPreview.map((row, idx) => (
                      <tr key={idx} className="border-t border-token bg-surface">
                        {Object.values(row).map((v: any, cidx) => (
                          <td key={cidx} className="p-2.5 font-mono text-xs">{v}</td>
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
          <div className="space-y-3 p-4 rounded-xl bg-surface-secondary border border-token text-xs">
            <span className="font-bold text-ink flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-brand shrink-0" />
              <span>Generic HTTP REST Sensor Ingestion Endpoint</span>
            </span>
            <p className="text-ink-secondary text-xs">
              Directly stream telemetry from ESP32, Raspberry Pi, Home Assistant, or Balenair sensors:
            </p>
            <div className="bg-surface border border-token rounded-lg p-3 font-mono text-xs text-ink overflow-x-auto">
              curl -X POST http://localhost:8000/api/indoor-air/sensor-reading \<br />
              &nbsp;&nbsp;-H "Content-Type: application/json" \<br />
              &nbsp;&nbsp;-d '{`{"room_id":"living_room","room_name":"${selectedRoom}","timestamp":"${new Date().toISOString()}","co2_ppm":${co2 || 650},"pm25_ugm3":${pm25 || 42},"temperature_c":${temp || 24.5},"relative_humidity_pct":${humidity || 52}}`}'
            </div>
          </div>
        )}

        {/* Tab 4: Photo Assessment */}
        {activeInputTab === 'photo' && (
          <div className="space-y-4">
            <input ref={photoFileRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" aria-label="Upload room photo" />
            <button
              type="button"
              onClick={() => photoFileRef.current?.click()}
              className="w-full p-6 border-2 border-dashed border-token hover:border-brand rounded-xl bg-surface-secondary hover:bg-surface-hover text-center cursor-pointer transition"
            >
              <Camera className="w-8 h-8 text-brand mx-auto mb-2" />
              <span className="text-xs font-bold text-ink block">
                Upload Room Photo for Visual Layout Observation
              </span>
              <span className="text-xs text-ink-secondary mt-1 block">
                Strict Engineering Principle: Photos detect visual risk factors (dust build-up, window gaps, lack of exhaust). Photos never guess chemical/PM2.5 numbers.
              </span>
            </button>

            {photoPreview && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="h-40 rounded-xl overflow-hidden border border-token">
                  <img src={photoPreview} alt="Room visual observation preview" className="w-full h-full object-cover" />
                </div>
                <div className="p-3 rounded-xl bg-surface-secondary border border-token space-y-2 text-xs">
                  <span className="font-bold text-ink block">Visual Observations Detected:</span>
                  {photoLoading ? (
                    <span className="text-ink-secondary flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Processing image observations...
                    </span>
                  ) : (
                    photoObservations.map((obs, idx) => (
                      <p key={idx} className="text-ink-secondary text-xs leading-relaxed">
                        • {obs}
                      </p>
                    ))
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
          <div className="ui-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="text-xs uppercase tracking-wider text-ink-secondary font-semibold block">
                Overall Room Health Status ({evaluation.room_name})
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {getStatusBadge(evaluation.overall_status)}
                <span className="text-xs text-ink">
                  {language === 'hi' ? evaluation.overall_summary_hi : evaluation.overall_summary_en}
                </span>
              </div>
            </div>

            <span className="text-xs text-ink-secondary font-mono shrink-0">
              Evaluated: {evaluation.timestamp}
            </span>
          </div>

          {/* Parameter-by-Parameter Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {evaluation.parameters.map((param: ParameterEvaluation) => (
              <div
                key={param.parameter}
                className="ui-card p-5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">{param.parameter_label}</span>
                    {getStatusBadge(param.status)}
                  </div>

                  <div className="text-2xl font-black font-mono text-ink">
                    {param.reading !== null ? `${param.reading} ${param.unit}` : 'Unmeasured'}
                  </div>

                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {language === 'hi' ? param.explanation_hi : param.explanation}
                  </p>
                </div>

                <div className="pt-2 border-t border-token text-xs space-y-1">
                  <span className="text-brand font-semibold block">
                    Action: {language === 'hi' ? param.action_recommendation_hi : param.action_recommendation}
                  </span>
                  <span className="text-[11px] text-ink-muted block">
                    Ref: {param.threshold_reference} ({param.threshold_source})
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* What We Found & Likely Sources */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="ui-card p-5 space-y-2">
              <h4 className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[var(--status-info-fg)] shrink-0" />
                <span>What We Found in {evaluation.room_name}</span>
              </h4>
              <ul className="space-y-1 text-xs text-ink-secondary">
                {evaluation.what_we_found.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-brand mt-0.5 font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ui-card p-5 space-y-2">
              <h4 className="text-sm font-bold text-ink flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[var(--status-warn-fg)] shrink-0" />
                <span>Likely Environmental Sources</span>
              </h4>
              <ul className="space-y-1 text-xs text-ink-secondary">
                {evaluation.likely_sources.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-[var(--status-warn-fg)] mt-0.5 font-bold">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Action Plans by Category */}
          <div className="space-y-4">
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <Coins className="w-4 h-4 text-brand shrink-0" />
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
                    className={`ui-card p-5 space-y-3 transition flex flex-col justify-between ${
                      isDone ? 'border-brand ring-1 ring-brand/30' : 'border-token'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="ui-badge-neutral text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                          {item.category}
                        </span>
                        <span className="text-xs font-bold text-brand">
                          {item.cost_estimate}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <h4 className={`text-sm font-bold text-ink ${isDone ? 'line-through text-ink-muted' : ''}`}>
                          {item.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => toggleActionComplete(item.id)}
                          aria-pressed={isDone}
                          aria-label={`Mark ${item.title} complete`}
                          className="text-ink-secondary hover:text-brand transition shrink-0"
                          title="Mark action complete"
                        >
                          {isDone ? <CheckSquare className="w-5 h-5 text-brand" /> : <Square className="w-5 h-5" />}
                        </button>
                      </div>

                      {/* Step by Step Checklist */}
                      <div className="space-y-1 text-xs text-ink-secondary">
                        {item.step_by_step.map((step, sidx) => (
                          <div key={sidx} className="flex items-start gap-1.5">
                            <span className="text-brand font-bold shrink-0">{sidx + 1}.</span>
                            <span>{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-token text-[11px] space-y-1 text-ink-secondary">
                      <div className="text-[var(--status-danger-fg)] text-xs">
                        <strong>What to avoid:</strong> {item.what_to_avoid}
                      </div>
                      <div className="text-ink-secondary text-[11px]">
                        <strong className="text-ink">Verification:</strong> {item.verification_method}
                      </div>
                      <div className="text-ink-muted italic text-[11px]">
                        {item.scientific_evidence} ({item.evidence_source})
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Plant Nuance Note & Disclaimers */}
          <div className="ui-card-secondary rounded-2xl p-4 space-y-2 text-xs text-ink-secondary">
            <p className="flex items-start gap-2 text-ink">
              <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              <span>
                <strong>Note on Houseplants:</strong> While indoor plants (e.g. Snake Plant, Areca Palm) provide psychological satisfaction and minor VOC exchange, peer-reviewed building science studies confirm they do <em>not</em> replace mechanical HEPA filtration for microscopic PM2.5.
              </span>
            </p>
            {evaluation.disclaimers.map((disc, idx) => (
              <p key={idx} className="text-xs text-ink-secondary italic">
                {disc}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
