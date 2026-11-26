import React, { useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  ShieldAlert,
  Info,
  CheckCircle,
  HelpCircle,
  RefreshCw,
  Cpu,
  Layers,
  FileText
} from 'lucide-react';
import { CopilotChatResponse, FamilyProfile, Language } from '../../types';
import { consultAICopilot } from '../../services/api';
import { speechEngine } from '../../services/speech';
import { translations } from '../../i18n/translations';

interface AICopilotProps {
  language: Language;
  currentCity: string;
  currentAqi: number | null;
  familyProfile?: FamilyProfile;
  initialPrompt?: string;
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
  familyProfile,
  initialPrompt,
}) => {
  const t = translations[language];
  const aqiLabelHi = currentAqi !== null ? String(currentAqi) : 'उपलब्ध नहीं';
  const aqiLabelEn = currentAqi !== null ? String(currentAqi) : 'currently unavailable';

  const [inputPrompt, setInputPrompt] = useState(initialPrompt || '');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_msg',
      sender: 'assistant',
      text:
        language === 'hi'
          ? `नमस्ते! मैं आपका प्राणवीरा स्वच्छ-वायु सहायक हूँ। वर्तमान में ${currentCity} का AQI ${aqiLabelHi} है। आप बच्चों की सुरक्षा, दैनिक दिनचर्या, इनडोर वायु या हरित विकल्पों के बारे में कुछ भी पूछ सकते हैं।`
          : `Hello! I am your PRANVYRA Clean-Air Copilot. The current AQI in ${currentCity} is ${aqiLabelEn}. Ask me anything about child outdoor safety, daily routines, indoor air upgrades under ₹1,000, or sustainable transit.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [activeSpeechId, setActiveSpeechId] = useState<string | null>(null);

  const quickPrompts = [
    t.copilot.prompt1,
    t.copilot.prompt2,
    t.copilot.prompt3,
    t.copilot.prompt4,
    t.copilot.prompt5,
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
      const resp = await consultAICopilot(
        promptText,
        language,
        currentCity,
        currentAqi,
        familyProfile
      );

      const botMsg: ChatMessage = {
        id: `bot_${Date.now()}`,
        sender: 'assistant',
        response: resp,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error('Copilot error', err);
      const fallbackMsg: ChatMessage = {
        id: `bot_err_${Date.now()}`,
        sender: 'assistant',
        text: 'Unable to reach Copilot engine. Please check your query or retry.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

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

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Title Header */}
      <div className="ui-card sm:p-8 shadow-xl">
        <h2 className="text-2xl font-black text-ink flex items-center gap-2.5">
          <Bot className="w-6 h-6 text-brand shrink-0" />
          {t.copilot.title}
        </h2>
        <p className="text-sm text-ink-secondary mt-1 max-w-2xl">
          {t.copilot.subtitle}
        </p>

        {/* Quick prompt pills */}
        <div className="pt-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-ink-secondary block mb-2">
            {t.copilot.quickPromptsTitle}
          </span>
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleSendPrompt(p)}
                disabled={isLoading}
                className="px-3.5 py-1.5 rounded-full bg-surface-secondary border border-token hover:border-brand text-xs text-ink hover:bg-surface-hover transition text-left font-medium"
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
                <div className="w-8 h-8 rounded-full ui-badge-good flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-2xl p-4 sm:p-5 space-y-3 ${
                  isUser
                    ? 'bg-brand text-brand-fg shadow-md'
                    : 'bg-surface border border-token text-ink shadow-sm'
                }`}
              >
                {/* Standard Text message (or welcome) */}
                {msg.text && (
                  <p className={`text-sm leading-relaxed ${isUser ? 'text-brand-fg' : 'text-ink'}`}>{msg.text}</p>
                )}

                {/* Structured Copilot Response */}
                {msg.response && (
                  <div className="space-y-4">
                    {/* Tool Calls Execution Tag */}
                    {msg.response.tool_calls_executed && msg.response.tool_calls_executed.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-brand bg-surface-secondary py-1.5 px-2.5 rounded-lg border border-token">
                        <Cpu className="w-3.5 h-3.5 shrink-0" />
                        <span>Tools Invoked:</span>
                        <span className="text-ink font-semibold">
                          {msg.response.tool_calls_executed.join(', ')}
                        </span>
                      </div>
                    )}

                    {/* Summary */}
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-brand mb-1">
                        {t.copilot.summaryTitle}
                      </h4>
                      <p className="text-sm font-semibold text-ink leading-relaxed">
                        {msg.response.summary}
                      </p>
                    </div>

                    {/* Evidence Box */}
                    {msg.response.current_evidence && (
                      <div className="ui-card-secondary p-3 text-xs space-y-1">
                        <span className="font-bold text-ink block">
                          {t.copilot.evidenceTitle}
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-ink-secondary">
                          <p>
                            Location: <strong className="text-ink">{msg.response.current_evidence.location}</strong>
                          </p>
                          <p>
                            AQI:{' '}
                            <strong className="text-brand">
                              {msg.response.current_evidence.aqi} ({msg.response.current_evidence.category})
                            </strong>
                          </p>
                          <p>
                            Dominant: <strong className="text-[var(--status-warn-fg)]">{msg.response.current_evidence.dominant_pollutant}</strong>
                          </p>
                          <p className="truncate">
                            Provenance: <span className="text-[11px] text-ink">{msg.response.current_evidence.provenance}</span>
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Actionable Recommendations */}
                    {msg.response.recommendations && msg.response.recommendations.length > 0 && (
                      <div className="space-y-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-ink">
                          {t.copilot.recommendationsTitle}
                        </h4>
                        <ul className="space-y-1.5 text-xs text-ink-secondary">
                          {msg.response.recommendations.map((rec, rIdx) => (
                            <li key={rIdx} className="flex items-start gap-2">
                              <span className="text-brand mt-0.5 font-bold">•</span>
                              <span className="text-ink">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Explanation */}
                    {msg.response.explanation && (
                      <div className="p-3 bg-surface-secondary rounded-xl border border-token text-xs text-ink-secondary leading-relaxed">
                        <strong className="text-ink block mb-0.5">{t.copilot.explanationTitle}:</strong>
                        <span>{msg.response.explanation}</span>
                      </div>
                    )}

                    {/* Confidence & Sources Footer */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-2 border-t border-token text-[11px] text-ink-secondary">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            msg.response.is_ai_generated
                              ? 'ui-badge-info'
                              : 'ui-badge-warn'
                          }`}
                        >
                          {msg.response.is_ai_generated
                            ? 'AI Generated (Gemini)'
                            : 'Deterministic Rule Fallback'}
                        </span>
                        <span className="italic">{msg.response.confidence_and_limitations}</span>
                      </div>

                      {/* Read Aloud Button */}
                      <button
                        type="button"
                        onClick={() =>
                          handleVoiceReadout(
                            msg.id,
                            `${msg.response?.summary}. ${msg.response?.recommendations.join('. ')}`
                          )
                        }
                        className="ui-btn-secondary px-2.5 py-1 text-xs text-brand shrink-0"
                      >
                        {activeSpeechId === msg.id ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-[var(--status-danger-fg)]" />
                            <span>{t.copilot.stopAudio}</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{t.copilot.readAloud}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex justify-end">
                  <span className={`text-[11px] ${isUser ? 'opacity-85' : 'text-ink-muted'}`}>{msg.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-center gap-3 p-4 ui-card w-fit">
            <RefreshCw className="w-4 h-4 text-brand animate-spin" />
            <span className="text-xs text-ink font-medium animate-pulse">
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
        className="bg-surface border border-token rounded-2xl p-2.5 flex items-center gap-2 shadow-lg"
      >
        <input
          type="text"
          value={inputPrompt}
          onChange={(e) => setInputPrompt(e.target.value)}
          placeholder={t.copilot.askPlaceholder}
          aria-label={t.copilot.askPlaceholder}
          disabled={isLoading}
          className="flex-1 bg-transparent px-3 py-2 text-sm text-ink placeholder-[var(--text-muted)] focus:outline-none min-w-0"
        />
        <button
          type="submit"
          disabled={!inputPrompt.trim() || isLoading}
          className="ui-btn-primary px-5 py-2.5 text-xs tracking-wider shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{t.copilot.sendBtn}</span>
        </button>
      </form>
    </div>
  );
};
