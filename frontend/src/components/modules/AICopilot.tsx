import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Send,
  Volume2,
  VolumeX,
  RefreshCw,
  Cpu,
  ShieldCheck,
  FileCode2,
  AlertTriangle,
} from 'lucide-react';
import {
  AirQualityCurrentResponse,
  CopilotChatResponse,
  EvidenceRecord,
  FamilyGuardianProfile,
  FamilyProfile,
  FamilyTwinResponse,
  Language,
} from '../../types';
import { consultAICopilot } from '../../services/api';
import { speechEngine } from '../../services/speech';
import { translations } from '../../i18n/translations';

interface AICopilotProps {
  language: Language;
  currentCity: string;
  currentAqi: number | null;
  currentData?: AirQualityCurrentResponse | null;
  familyProfile?: FamilyProfile;
  guardianProfile?: FamilyGuardianProfile;
  activeTwinPlan?: FamilyTwinResponse | null;
  initialPrompt?: string;
  promptSequence?: number;
  onInspectEvidence?: (record: EvidenceRecord, title?: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text?: string;
  response?: CopilotChatResponse;
  timestamp: string;
}

export const AICopilot: React.FC<AICopilotProps> = ({
  language,
  currentCity,
  currentAqi,
  currentData,
  familyProfile,
  guardianProfile,
  activeTwinPlan,
  initialPrompt,
  promptSequence,
  onInspectEvidence,
}) => {
  const t = translations[language];
  const isHi = language === 'hi';
  const aqiLabelHi = currentAqi !== null ? String(currentAqi) : 'उपलब्ध नहीं';
  const aqiLabelEn = currentAqi !== null ? String(currentAqi) : 'currently unavailable';

  const [inputPrompt, setInputPrompt] = useState(initialPrompt || '');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_msg',
      sender: 'assistant',
      text: isHi
        ? `नमस्ते! मैं आपका प्राणवीरा स्वच्छ-वायु सहायक हूँ। वर्तमान में ${currentCity} का AQI ${aqiLabelHi} है। आप बच्चों की सुरक्षा, फैमिली एयर ट्विन नियमों, इनडोर वायु या किफायती विकल्पों के बारे में कुछ भी पूछ सकते हैं।`
        : `Hello! I am your PRANVYRA Clean-Air Copilot. Current CPCB NAQI in ${currentCity} is ${aqiLabelEn}. Ask me to explain your Family Air Twin recommendations, inspect evidence rules, or compare low-cost household actions.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);
  const lastHandledSeqRef = useRef<number | undefined>(undefined);

  const quickPrompts = [
    t.copilot.prompt1,
    t.copilot.prompt2,
    t.copilot.prompt3,
    t.copilot.prompt4,
    isHi
      ? `${currentCity} के लिए मेरी फैमिली एयर ट्विन सिफारिशों के पीछे का साक्ष्य समझाएं`
      : `Explain the evidence and free actions in my Family Air Twin plan for ${currentCity}`,
  ];

  const handleSendPrompt = async (textToSend: string) => {
    const promptText = textToSend.trim();
    if (!promptText || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      sender: 'user',
      text: promptText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputPrompt('');
    setIsLoading(true);

    try {
      const evidenceRules = activeTwinPlan?.routine_comparison.map((slot) => ({
        rule_id: slot.evidence_record.rule_id,
        title: slot.label_en,
        reason: slot.evidence_record.reason,
        change_summary: slot.change_summary_en,
        cost_label: slot.cost_label,
      }));

      const resp = await consultAICopilot(
        promptText,
        language,
        currentCity,
        currentAqi,
        guardianProfile || familyProfile,
        {
          pm25: currentData?.pollutants?.pm25 ?? null,
          category: currentData?.category,
          dominantPollutant: currentData?.dominant_pollutant,
          observationType: currentData?.observation_type,
          provenance: currentData?.provenance,
          twinSummary: activeTwinPlan?.impact_comparison ?? null,
          evidenceRules,
        }
      );

      const botMsg: ChatMessage = {
        id: `bot_${Date.now()}`,
        sender: 'assistant',
        response: resp,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Copilot error', err);
      const fallbackMsg: ChatMessage = {
        id: `bot_err_${Date.now()}`,
        sender: 'assistant',
        text: isHi
          ? 'कोपायलट सेवा से संपर्क नहीं हो सका। कृपया पुनः प्रयास करें।'
          : 'Unable to reach Copilot engine. Please check your query or retry.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-submit whenever navigated from Evidence Ledger / Family Air Twin / Voice Modal
  useEffect(() => {
    if (
      initialPrompt &&
      initialPrompt.trim() &&
      promptSequence !== undefined &&
      promptSequence !== lastHandledSeqRef.current
    ) {
      lastHandledSeqRef.current = promptSequence;
      handleSendPrompt(initialPrompt);
    }
  }, [initialPrompt, promptSequence]);

  const handleVoiceReadout = (msgId: string, textToRead: string) => {
    if (activeSpeechId === msgId) {
      speechEngine.stopSpeaking();
      setActiveSpeechId(null);
    } else {
      speechEngine.stopSpeaking();
      setActiveSpeechId(msgId);
      speechEngine.speak(
        textToRead,
        language,
        () => setActiveSpeechId(msgId),
        () => setActiveSpeechId(null)
      );
    }
  };

  const handleOpenRuleChip = (ruleId: string) => {
    if (!onInspectEvidence) return;
    const match = activeTwinPlan?.routine_comparison.find(
      (s) => s.evidence_record.rule_id === ruleId
    );
    if (match) {
      onInspectEvidence(match.evidence_record, isHi ? match.label_hi : match.label_en);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title Header */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Schema-Validated Server-Side Grounding
              </span>
              {activeTwinPlan && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Family Air Twin Context Synced ({activeTwinPlan.routine_comparison.length} rules)
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2.5">
              <Bot className="w-6 h-6 text-emerald-400" />
              {t.copilot.title}
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              {t.copilot.subtitle}
            </p>
          </div>
        </div>

        {/* Quick prompt pills */}
        <div className="pt-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
            {t.copilot.quickPromptsTitle}
          </span>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendPrompt(p)}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-full bg-slate-900 border border-slate-700 hover:border-emerald-500/60 text-xs text-slate-200 hover:text-white transition text-left"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Chat Messages Feed */}
      <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';

          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-2xl p-4 sm:p-5 space-y-3 ${
                  isUser
                    ? 'bg-emerald-600 text-white shadow-lg'
                    : 'bg-[#0F1E36] border border-slate-800 text-slate-200 shadow-md'
                }`}
              >
                {msg.text && <p className="text-sm leading-relaxed">{msg.text}</p>}

                {msg.response && (
                  <div className="space-y-4">
                    {/* Engine Mode + Tool Calls Strip */}
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-bold ${
                          msg.response.engine_mode === 'gemini_verified'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-cyan-500/15 text-cyan-200 border-cyan-500/35'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {msg.response.engine_mode === 'gemini_verified'
                          ? 'Gemini Verified (Schema-Grounded)'
                          : 'Deterministic CPCB Engine (Fallback)'}
                      </span>

                      {msg.response.tool_calls_executed && msg.response.tool_calls_executed.length > 0 && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 bg-slate-900/90 py-0.5 px-2 rounded-md border border-slate-800">
                          <Cpu className="w-3 h-3 text-cyan-400" />
                          <span>Tools: {msg.response.tool_calls_executed.join(', ')}</span>
                        </span>
                      )}
                    </div>

                    {msg.response.engine_mode === 'deterministic_fallback' && msg.response.fallback_reason && (
                      <div className="text-[11px] text-amber-200/90 bg-amber-950/30 border border-amber-500/30 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>{msg.response.fallback_reason}</span>
                      </div>
                    )}

                    {/* Summary */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-1">
                        {t.copilot.summaryTitle}
                      </h4>
                      <p className="text-sm font-semibold text-white leading-relaxed">
                        {msg.response.summary}
                      </p>
                    </div>

                    {/* Cited Rule IDs */}
                    {msg.response.cited_rule_ids && msg.response.cited_rule_ids.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                          Cited Rules:
                        </span>
                        {msg.response.cited_rule_ids.map((rid) => (
                          <button
                            key={rid}
                            type="button"
                            onClick={() => handleOpenRuleChip(rid)}
                            className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 border border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/15 transition"
                          >
                            <FileCode2 className="w-3 h-3" />
                            {rid}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Evidence Box */}
                    {msg.response.current_evidence && (
                      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
                        <span className="font-bold text-slate-300 block">
                          {t.copilot.evidenceTitle}
                        </span>
                        <div className="grid grid-cols-2 gap-2 text-slate-400">
                          <p>
                            Location: <strong className="text-white">{msg.response.current_evidence.location}</strong>
                          </p>
                          <p className="tabular-nums">
                            AQI:{' '}
                            <strong className="text-emerald-400">
                              {msg.response.current_evidence.aqi ?? 'Unavailable'} ({msg.response.current_evidence.category})
                            </strong>
                          </p>
                          <p>
                            Dominant: <strong className="text-amber-400">{msg.response.current_evidence.dominant_pollutant}</strong>
                          </p>
                          <p className="truncate">
                            Provenance: <span className="text-[10px]">{msg.response.current_evidence.provenance}</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Actionable Recommendations */}
                    {msg.response.recommendations && msg.response.recommendations.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                          {t.copilot.recommendationsTitle}
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-200">
                          {msg.response.recommendations.map((rec, rIdx) => (
                            <li key={rIdx} className="flex items-start gap-2">
                              <span className="text-emerald-400 mt-0.5">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Explanation */}
                    {msg.response.explanation && (
                      <div className="p-3 bg-slate-900/80 rounded-xl border border-slate-800 text-xs text-slate-300 leading-relaxed">
                        <strong className="text-slate-200 block mb-0.5">{t.copilot.explanationTitle}:</strong>
                        <span>{msg.response.explanation}</span>
                      </div>
                    )}

                    {/* Confidence & Sources Footer */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-slate-800 text-[10px] text-slate-400">
                      <span className="italic">{msg.response.confidence_and_limitations}</span>

                      <button
                        type="button"
                        onClick={() =>
                          handleVoiceReadout(
                            msg.id,
                            `${msg.response?.summary}. ${msg.response?.recommendations.join('. ')}`
                          )
                        }
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-emerald-400 hover:text-white transition flex items-center gap-1 font-semibold shrink-0"
                      >
                        {activeSpeechId === msg.id ? (
                          <>
                            <VolumeX className="w-3 h-3 text-rose-400" />
                            <span>{t.copilot.stopAudio}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3 h-3" />
                            <span>{t.copilot.readAloud}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <span className="text-[10px] opacity-60">{msg.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-3 p-4 bg-[#0F1E36] border border-slate-800 rounded-2xl w-fit">
            <RefreshCw className="w-4 h-4 text-emerald-400 animate-spin" />
            <span className="text-xs text-slate-300 font-medium animate-pulse">
              {t.copilot.processing}
            </span>
          </div>
        )}
      </div>

      {/* Query Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendPrompt(inputPrompt);
        }}
        className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-2.5 flex items-center gap-2 shadow-lg"
      >
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          placeholder={t.copilot.askPlaceholder}
          disabled={isLoading}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!inputPrompt.trim() || isLoading}
          className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-800 text-white font-bold text-xs tracking-wider transition flex items-center gap-2"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t.copilot.sendBtn}</span>
        </button>
      </form>
    </div>
  );
};
