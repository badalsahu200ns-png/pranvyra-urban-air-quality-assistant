import React, { useEffect } from 'react';
import { EvidenceRecord, Language } from '../../types';
import {
  X,
  ShieldCheck,
  Database,
  Clock,
  Activity,
  AlertTriangle,
  FileCode2,
  Sparkles,
  Scale,
  Info,
} from 'lucide-react';

interface EvidenceLedgerDrawerProps {
  record: EvidenceRecord | null;
  title?: string;
  language: Language;
  onClose: () => void;
  onAskCopilot?: (prompt: string) => void;
}

const CLASSIFICATION_STYLES: Record<
  EvidenceRecord['data_classification'],
  { label: string; labelHi: string; classes: string }
> = {
  MEASURED: {
    label: 'MEASURED · Sensor / Station',
    labelHi: 'MEASURED · प्रत्यक्ष सेंसर माप',
    classes: 'bg-[#16A34A]/10 text-[#15803D] dark:text-[#4ADE80] border-[#16A34A]/30',
  },
  MODELLED: {
    label: 'MODELLED · Atmospheric Grid',
    labelHi: 'MODELLED · मॉडल्ड वायुमंडलीय डेटा',
    classes: 'bg-[#2563EB]/10 text-[#1D4ED8] dark:text-[#93C5FD] border-[#2563EB]/30',
  },
  FORECAST: {
    label: 'FORECAST · Model Output',
    labelHi: 'FORECAST · पूर्वानुमान मॉडल',
    classes: 'bg-[#247C70]/10 text-[#164E48] dark:text-[#B8E36A] border-[#247C70]/30',
  },
  USER_INPUT: {
    label: 'USER_PROVIDED · Manual Input',
    labelHi: 'USER_PROVIDED · उपयोगकर्ता डेटा',
    classes: 'bg-[#EAB308]/15 text-[#A16207] dark:text-[#FDE047] border-[#EAB308]/40',
  },
  QUALITATIVE: {
    label: 'QUALITATIVE · Household Audit',
    labelHi: 'QUALITATIVE · गुणात्मक ऑडिट',
    classes: 'bg-[#F0F4F0] dark:bg-[#182C29] text-[#47716B] dark:text-[#A9BCB7] border-[#E3EAE5] dark:border-[#25403B]',
  },
  UNAVAILABLE: {
    label: 'UNAVAILABLE · No Live Data',
    labelHi: 'UNAVAILABLE · डेटा अनुपलब्ध',
    classes: 'bg-[#F0F4F0] dark:bg-[#182C29] text-[#64736F] dark:text-[#A9BCB7] border-[#E3EAE5] dark:border-[#25403B]',
  },
};

export const EvidenceLedgerDrawer: React.FC<EvidenceLedgerDrawerProps> = ({
  record,
  title,
  language,
  onClose,
  onAskCopilot,
}) => {
  const isHi = language === 'hi';

  useEffect(() => {
    if (!record) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [record, onClose]);

  if (!record) return null;

  const classMeta =
    CLASSIFICATION_STYLES[record.data_classification] || CLASSIFICATION_STYLES.MODELLED;

  const handleExplainInCopilot = () => {
    if (!onAskCopilot) return;
    const q = isHi
      ? `नियम ${record.rule_id} (${title || record.relevant_pollutant}) की व्याख्या करें और बताएं कि यह सिफारिश क्यों दी गई है।`
      : `Explain rule ${record.rule_id} (${title || record.relevant_pollutant}) and why this recommendation applies to my household.`;
    onClose();
    onAskCopilot(q);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#103B36]/45 backdrop-blur-[2px] animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-ledger-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-white dark:bg-[#132220] border-l border-[#E3EAE5] dark:border-[#25403B] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E3EAE5] dark:border-[#25403B] bg-[#F7F9F6] dark:bg-[#0D1716] flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
              <ShieldCheck className="w-4 h-4" />
              <span>{isHi ? 'एयर एविडेंस लेजर' : 'Air Evidence Ledger'}</span>
            </div>
            <h2
              id="evidence-ledger-title"
              className="text-base font-bold text-[#172321] dark:text-white mt-1 leading-snug"
            >
              {title || (isHi ? 'सिफारिश का सत्यापित साक्ष्य' : 'Recommendation Evidence & Provenance')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evidence inspector"
            className="p-2 rounded-lg text-[#64736F] hover:text-[#172321] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-mono font-semibold px-2.5 py-1 rounded-lg bg-[#F0F4F0] dark:bg-[#182C29] text-[#172321] dark:text-white border border-[#E3EAE5] dark:border-[#25403B]">
              <FileCode2 className="w-3.5 h-3.5 text-[#164E48] dark:text-[#B8E36A]" />
              {record.rule_id}
            </span>
            <span className={`font-semibold px-2.5 py-1 rounded-lg border ${classMeta.classes}`}>
              {isHi ? classMeta.labelHi : classMeta.label}
            </span>
            <span className="text-[#64736F] dark:text-[#A9BCB7] font-medium">
              {isHi ? 'विश्वसनीयता: ' : 'Confidence: '}
              <strong className="text-[#172321] dark:text-white">
                {record.confidence.replace('_', ' ')}
              </strong>
            </span>
          </div>

          <div className="bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl p-4 grid grid-cols-2 gap-4">
            <div>
              <div className="text-xs text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#247C70]" />
                {isHi ? 'प्रमुख प्रदूषक' : 'Relevant Pollutant'}
              </div>
              <div className="text-sm font-bold text-[#172321] dark:text-white mt-1">
                {record.relevant_pollutant}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
                {isHi ? 'अवलोकित मान' : 'Observed Value'}
              </div>
              <div className="text-sm font-mono font-bold text-[#164E48] dark:text-[#B8E36A] mt-1 tabular-nums">
                {record.pollutant_value !== null && record.pollutant_value !== undefined
                  ? `${record.pollutant_value} ${record.pollutant_unit}`.trim()
                  : isHi
                  ? 'प्रत्यक्ष माप उपलब्ध नहीं'
                  : 'Unmeasured / N/A'}
              </div>
            </div>
          </div>

          <div className="bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl p-4 space-y-3">
            <div>
              <div className="text-xs text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-[#164E48] dark:text-[#B8E36A]" />
                {isHi ? 'डेटा स्रोत' : 'Data Source Attribution'}
              </div>
              <p className="text-sm font-medium text-[#172321] dark:text-white mt-1">
                {record.data_source}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2.5 border-t border-[#E3EAE5] dark:border-[#25403B]">
              <div>
                <div className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {isHi ? 'अवलोकन समय' : 'Observation Timestamp'}
                </div>
                <div className="text-xs text-[#172321] dark:text-white mt-0.5 font-mono tabular-nums">
                  {record.observation_timestamp || (isHi ? 'अनुपलब्ध' : 'Unavailable')}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {isHi ? 'मूल्यांकन समय' : 'Evaluated At'}
                </div>
                <div className="text-xs text-[#172321] dark:text-white mt-0.5 font-mono tabular-nums">
                  {record.evaluated_at}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl p-4">
            <div className="text-xs text-[#164E48] dark:text-[#B8E36A] font-semibold flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5" />
              {isHi ? 'इस सिफारिश का कारण' : 'Why This Recommendation Was Triggered'}
            </div>
            <p className="text-sm text-[#172321] dark:text-[#DCE8E4] mt-1.5 leading-relaxed">
              {record.reason}
            </p>
          </div>

          <div className="bg-white dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl p-4">
            <div className="text-xs text-[#247C70] dark:text-[#B8E36A] font-semibold flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              {isHi ? 'गणना और मॉडल मान्यताएं' : 'Calculation Methodology & Assumptions'}
            </div>
            <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] mt-1.5 leading-relaxed">
              {record.calculation_assumptions}
            </p>
          </div>

          <div className="bg-[#FEF3C7]/60 dark:bg-[#451A03]/40 border border-[#EAB308]/35 rounded-xl p-4">
            <div className="text-xs text-[#92400E] dark:text-[#FDE68A] font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              {isHi ? 'सीमाएं और पारदर्शिता सूचना' : 'Limitations & Scope Disclosure'}
            </div>
            <p className="text-xs text-[#78350F] dark:text-[#FEF3C7] mt-1.5 leading-relaxed">
              {record.limitations}
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-[#E3EAE5] dark:border-[#25403B] bg-[#F7F9F6] dark:bg-[#0D1716] flex flex-wrap items-center justify-between gap-2">
          {onAskCopilot && (
            <button
              type="button"
              onClick={handleExplainInCopilot}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white text-xs font-semibold transition-colors"
            >
              <Sparkles className="w-4 h-4 text-[#B8E36A]" />
              {isHi ? 'कोपायलट से व्याख्या पूछें' : 'Ask Copilot to Explain Rule'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-[#EAF0EC] dark:bg-[#182C29] hover:bg-[#DCE6DF] text-[#172321] dark:text-white text-xs font-semibold transition-colors"
          >
            {isHi ? 'बंद करें' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};

