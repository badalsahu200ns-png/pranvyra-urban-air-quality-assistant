import React, { useMemo, useState } from 'react';
import {
  FileCheck2,
  Search,
  Database,
  Clock,
  Shield,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  EvidenceRecord,
  FamilyTwinResponse,
  Language,
  NavTab,
} from '../../types';

interface EvidenceLedgerViewProps {
  currentData: AirQualityCurrentResponse | null;
  currentForecast: AirQualityForecastResponse | null;
  activeTwinPlan: FamilyTwinResponse | null;
  language: Language;
  onInspectEvidence: (record: EvidenceRecord, title?: string) => void;
  onNavigateTab: (tab: NavTab) => void;
}

interface LedgerEntry {
  id: string;
  title: string;
  category: string;
  record: EvidenceRecord;
}

const CLASSIFICATION_FILTERS: Array<EvidenceRecord['data_classification'] | 'ALL'> = [
  'ALL',
  'MEASURED',
  'MODELLED',
  'FORECAST',
  'USER_INPUT',
  'QUALITATIVE',
  'UNAVAILABLE',
];

export const EvidenceLedgerView: React.FC<EvidenceLedgerViewProps> = ({
  currentData,
  currentForecast,
  activeTwinPlan,
  language,
  onInspectEvidence,
  onNavigateTab,
}) => {
  const isHi = language === 'hi';
  const [filterClass, setFilterClass] = useState<EvidenceRecord['data_classification'] | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const entries = useMemo<LedgerEntry[]>(() => {
    const list: LedgerEntry[] = [];
    const nowIso = new Date().toISOString();

    if (currentData) {
      const obsType = (currentData.observation_type || 'unavailable').toLowerCase();
      const dataClass: EvidenceRecord['data_classification'] =
        obsType === 'measured'
          ? 'MEASURED'
          : obsType === 'modelled'
          ? 'MODELLED'
          : obsType === 'forecast'
          ? 'FORECAST'
          : 'UNAVAILABLE';

      list.push({
        id: 'live-naqi-overview',
        title: `${currentData.location.name} — Live CPCB NAQI Assessment`,
        category: 'Live Telemetry',
        record: {
          rule_id: 'CPCB_NAQI_LIVE_OVERVIEW',
          data_source: currentData.source || 'Unavailable',
          observation_timestamp: currentData.observation_timestamp || currentData.timestamp || null,
          evaluated_at: nowIso,
          relevant_pollutant: currentData.dominant_pollutant || 'PM2.5 / PM10',
          pollutant_value: currentData.aqi,
          pollutant_unit: 'CPCB NAQI',
          data_classification: dataClass,
          calculation_assumptions:
            'CPCB Indian NAQI 2014 piecewise-linear sub-index computation requiring PM2.5 or PM10.',
          reason: isHi ? currentData.advisory_hi : currentData.advisory_en,
          confidence:
            currentData.aqi === null ? 'INSUFFICIENT_DATA' : dataClass === 'MEASURED' ? 'HIGH' : 'MODERATE',
          limitations:
            'Regional atmospheric models are clearly separated from physical CPCB ground-station telemetry.',
        },
      });

      const observations = currentData.observations || [];
      observations.forEach((obs, idx) => {
        const obsTypeLower = (obs.observation_type || '').toLowerCase();
        const obsClass: EvidenceRecord['data_classification'] =
          obsTypeLower === 'measured'
            ? 'MEASURED'
            : obsTypeLower === 'modelled'
            ? 'MODELLED'
            : obsTypeLower === 'forecast'
            ? 'FORECAST'
            : 'UNAVAILABLE';
        list.push({
          id: `obs-${obs.pollutant}-${idx}`,
          title: `${obs.location || currentData.location.name} — ${obs.pollutant} Observation`,
          category: 'Pollutant Record',
          record: {
            rule_id: `TELEMETRY_${obs.pollutant.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`,
            data_source: obs.source_attribution || obs.provider,
            observation_timestamp: obs.observation_timestamp,
            evaluated_at: obs.retrieval_timestamp || nowIso,
            relevant_pollutant: obs.pollutant,
            pollutant_value: obs.concentration,
            pollutant_unit: obs.unit,
            data_classification: obsClass,
            calculation_assumptions: `Validation status: ${obs.validation_status}. Missing data status: ${obs.missing_data_status}.`,
            reason: `Retrieved ${obs.pollutant} concentration (${obs.concentration ?? 'Unavailable'} ${obs.unit}) from ${obs.provider}.`,
            confidence:
              obs.concentration === null
                ? 'INSUFFICIENT_DATA'
                : obsClass === 'MEASURED'
                ? 'HIGH'
                : 'MODERATE',
            limitations: `Data freshness: ${obs.data_freshness}. Subject to upstream provider update cadence.`,
          },
        });
      });
    }

    if (currentForecast && currentForecast.hourly_trends?.length > 0) {
      const validPm25 = currentForecast.hourly_trends
        .slice(0, 24)
        .map((p) => p.pm25)
        .filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
      const meanPm25 =
        validPm25.length > 0
          ? Math.round((validPm25.reduce((a, b) => a + b, 0) / validPm25.length) * 10) / 10
          : null;

      list.push({
        id: 'forecast-pm25-24h',
        title: `${currentForecast.location?.name || currentData?.location?.name || 'City'} — 24h PM2.5 Trend Series`,
        category: 'Forecast Model',
        record: {
          rule_id: 'OPEN_METEO_PM25_24H_TREND',
          data_source: currentForecast.forecast_provenance || 'Open-Meteo CAMS Atmospheric Chemistry Model',
          observation_timestamp: currentForecast.generated_at || null,
          evaluated_at: nowIso,
          relevant_pollutant: 'PM2.5',
          pollutant_value: meanPm25,
          pollutant_unit: 'µg/m³ (24h mean)',
          data_classification: currentForecast.observation_type === 'measured' ? 'MEASURED' : 'FORECAST',
          calculation_assumptions:
            '24-hour hourly PM2.5 curve benchmarked against CPCB Good (30 µg/m³) and 24h NAAQS Safe Limit (60 µg/m³).',
          reason:
            meanPm25 !== null
              ? `24-hour mean projected PM2.5 is ${meanPm25} µg/m³ across ${validPm25.length} hourly points.`
              : 'Hourly PM2.5 projection points are currently unavailable.',
          confidence: meanPm25 !== null ? 'MODERATE' : 'INSUFFICIENT_DATA',
          limitations: 'Atmospheric dispersion forecast model; not a direct ground sensor measurement.',
        },
      });
    }

    if (activeTwinPlan?.routine_comparison?.length) {
      activeTwinPlan.routine_comparison.forEach((slot) => {
        list.push({
          id: `twin-${slot.slot_id}`,
          title: `Family Air Twin — ${isHi ? slot.label_hi : slot.label_en}`,
          category: 'Household Plan',
          record: slot.evidence_record,
        });
      });
    }

    return list;
  }, [currentData, currentForecast, activeTwinPlan, isHi]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((item) => {
      if (filterClass !== 'ALL' && item.record.data_classification !== filterClass) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.record.rule_id.toLowerCase().includes(q) ||
        item.record.data_source.toLowerCase().includes(q) ||
        item.record.relevant_pollutant.toLowerCase().includes(q)
      );
    });
  }, [entries, filterClass, searchQuery]);

  const badgeClassFor = (c: EvidenceRecord['data_classification']) => {
    if (c === 'MEASURED') return 'bg-[#DCFCE7] text-[#15803D] border-[#16A34A]/30';
    if (c === 'MODELLED' || c === 'FORECAST') return 'bg-[#EFF6FF] text-[#1D4ED8] border-[#2563EB]/25';
    if (c === 'USER_INPUT' || c === 'QUALITATIVE') return 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]/30';
    return 'bg-[#F0F4F0] text-[#64736F] border-[#E3EAE5]';
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
              <FileCheck2 className="w-4 h-4" aria-hidden="true" />
              <span>{isHi ? 'डेटा पारदर्शिता एवं ऑडिट' : 'Scientific Provenance & Audit Trail'}</span>
            </div>
            <h1 className="text-2xl font-extrabold text-[#172321] dark:text-white tracking-tight">
              {isHi ? 'एयर एविडेंस लेजर (Air Evidence Ledger)' : 'Air Evidence Ledger'}
            </h1>
            <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] max-w-2xl">
              {isHi
                ? 'प्रत्येक डेटा बिंदु और सिफारिश के लिए स्रोत, समय-मुहर, वर्गीकरण, नियम आईडी और सीमाओं का निरीक्षण करें।'
                : 'Inspect the source attribution, observation timestamp, measured vs. modelled classification, rule identifier, and limitations for every active telemetry and household recommendation.'}
            </p>
          </div>

          {!activeTwinPlan && (
            <button
              type="button"
              onClick={() => onNavigateTab('family-planner')}
              className="px-4 py-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition flex items-center gap-1.5 self-start lg:self-center"
            >
              <Shield className="w-3.5 h-3.5 text-[#B8E36A]" aria-hidden="true" />
              <span>{isHi ? 'फैमिली ट्विन साक्ष्य जोड़ें' : 'Generate Family Twin Evidence'}</span>
            </button>
          )}
        </div>

        {/* Search & Classification Filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-[#E3EAE5] dark:border-[#25403B]">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[#899691] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isHi ? 'नियम आईडी, स्रोत या प्रदूषक खोजें...' : 'Filter by rule ID, source, or pollutant...'}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs text-[#172321] dark:text-white placeholder:text-[#899691] focus:outline-none focus:border-[#247C70]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CLASSIFICATION_FILTERS.map((cls) => (
              <button
                key={cls}
                type="button"
                onClick={() => setFilterClass(cls)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                  filterClass === cls
                    ? 'bg-[#164E48] border-[#164E48] text-white'
                    : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#64736F] dark:text-[#A9BCB7] hover:border-[#247C70]'
                }`}
              >
                {cls}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ledger Records List */}
      {filteredEntries.length > 0 ? (
        <div className="space-y-3">
          {filteredEntries.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onInspectEvidence(item.record, item.title)}
              className="w-full text-left bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70] rounded-2xl p-4 sm:p-5 shadow-sm transition group"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${badgeClassFor(
                        item.record.data_classification
                      )}`}
                    >
                      {item.record.data_classification}
                    </span>
                    <span className="text-[11px] font-semibold text-[#247C70] dark:text-[#B8E36A]">
                      {item.category}
                    </span>
                    <span className="font-mono text-[11px] text-[#899691]">{item.record.rule_id}</span>
                  </div>
                  <h2 className="text-sm font-bold text-[#172321] dark:text-white group-hover:text-[#164E48] dark:group-hover:text-[#B8E36A] transition">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] line-clamp-2">
                    {item.record.reason}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-right">
                    <div className="text-xs font-mono font-bold text-[#172321] dark:text-white tabular-nums">
                      {item.record.pollutant_value !== null ? item.record.pollutant_value : '--'}{' '}
                      <span className="text-[10px] font-normal text-[#64736F]">
                        {item.record.pollutant_unit}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-1 justify-end mt-0.5">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      <span className="font-mono tabular-nums">
                        {item.record.observation_timestamp
                          ? new Date(item.record.observation_timestamp).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: true,
                            })
                          : 'N/A'}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
                    <span>{isHi ? 'विवरण' : 'Inspect'}</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-[#F0F4F0] dark:border-[#1E3531] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
                <span className="inline-flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5 text-[#247C70]" aria-hidden="true" />
                  <span>{item.record.data_source}</span>
                </span>
                <span>Confidence: {item.record.confidence}</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-8 text-center space-y-2">
          <Info className="w-6 h-6 text-[#64736F] mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#172321] dark:text-white">
            {isHi ? 'कोई मेल खाने वाला साक्ष्य रिकॉर्ड नहीं मिला' : 'No Matching Evidence Records'}
          </p>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
            {isHi
              ? 'अन्य वर्गीकरण फ़िल्टर आज़माएं या खोज शब्द साफ करें।'
              : 'Try switching the classification filter to ALL or clearing your search query.'}
          </p>
        </div>
      )}
    </div>
  );
};
