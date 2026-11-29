import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Send,
  AlertTriangle,
  Info,
  Globe,
  Radio,
  CheckCircle2,
  Trash2,
  Sparkles,
  Bot
} from 'lucide-react';
import { AudioWaveform } from './AudioWaveform';
import { VoiceCoreVisual } from './VoiceCoreVisual';
import {
  Language,
  VoiceState,
  VoiceProvider,
  FamilyProfile
} from '../../types';
import {
  fetchVoiceSession,
  queryVoiceCopilot,
  fetchVoiceGreeting
} from '../../services/api';
import {
  speechEngine,
  detectSpeechCapabilities,
  checkMicrophonePermission,
  REGIONAL_INDIAN_LANG_MAP
} from '../../services/speech';
import {
  loadPreferredName,
  loadGreetingsEnabled,
  loadGreetingLanguage,
  hasGreetingPlayedInSession,
  markGreetingPlayedInSession
} from '../../services/storage';
import { translations } from '../../i18n/translations';

interface VoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  currentCity: string;
  currentAqi?: number | null;
  currentCategory?: string;
  currentDominantPollutant?: string;
  familyProfile?: FamilyProfile | null;
  onPromptSubmit?: (prompt: string) => void;
}

export const VoiceModal: React.FC<VoiceModalProps> = ({
  isOpen,
  onClose,
  language,
  currentCity,
  currentAqi = null,
  currentCategory = 'Unavailable',
  currentDominantPollutant = '--',
  familyProfile = null,
  onPromptSubmit
}) => {
  const t = translations[language];

  // Conversation state
  const [voiceState, setVoiceState] = useState<VoiceState>('DISCONNECTED');
  const [activeProvider, setActiveProvider] = useState<VoiceProvider>('web_speech_api');
  const [providerMessage, setProviderMessage] = useState<string>('');
  
  // Selected speech language (default to active UI language)
  const [speechLang, setSpeechLang] = useState<string>(language === 'hi' ? 'hi' : 'en');
  
  // Transcripts & Dialog
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [spokenResponse, setSpokenResponse] = useState<string>('');
  const [history, setHistory] = useState<Array<{ sender: 'user' | 'assistant'; text: string; time: string }>>([]);
  const [textInput, setTextInput] = useState<string>('');

  // Audio & Permissions
  const [micPermission, setMicPermission] = useState<'granted' | 'denied' | 'prompt' | 'unsupported'>('prompt');
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const historyEndRef = useRef<HTMLDivElement | null>(null);
  const greetingTimerRef = useRef<number | null>(null);

  const clearGreetingTimer = () => {
    if (greetingTimerRef.current !== null) {
      window.clearTimeout(greetingTimerRef.current);
      greetingTimerRef.current = null;
    }
  };

  // Auto-scroll chat dialog
  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, liveTranscript]);

  // Sync speech language when UI language changes
  useEffect(() => {
    setSpeechLang(language === 'hi' ? 'hi' : 'en');
  }, [language]);

  // Check capabilities & permission on open
  useEffect(() => {
    if (isOpen) {
      initSession();
    } else {
      cleanupSession();
    }
  }, [isOpen]);

  const initSession = async () => {
    setVoiceState('CONNECTING');
    setErrorMessage(null);

    // 1. Check microphone permission status
    const perm = await checkMicrophonePermission();
    setMicPermission(perm);

    // 2. Fetch session from backend gateway
    try {
      const session = await fetchVoiceSession();
      if (session.status === 'ok' && session.provider === 'elevenlabs') {
        setActiveProvider('elevenlabs');
        setProviderMessage(t.voice.tier1);
      } else {
        setActiveProvider('web_speech_api');
        setProviderMessage(t.voice.tier2);
      }
    } catch {
      setActiveProvider('web_speech_api');
      setProviderMessage(t.voice.tier2);
    }

    // 3. Inspect browser speech capabilities
    const caps = detectSpeechCapabilities();
    if (!caps.recognitionSupported) {
      setActiveProvider('text_fallback');
      setProviderMessage(t.voice.tier3);
      setVoiceState('DISCONNECTED');
      return;
    }

    setVoiceState('DISCONNECTED');
  };

  const cleanupSession = () => {
    clearGreetingTimer();
    speechEngine.stopListening();
    speechEngine.stopSpeaking();
    setVoiceState('DISCONNECTED');
    setLiveTranscript('');
  };

  // Start Voice Listening Turn
  const startListeningTurn = () => {
    clearGreetingTimer();
    if (isMuted) {
      setIsMuted(false);
    }
    setErrorMessage(null);
    setLiveTranscript('');
    setVoiceState('LISTENING');

    const started = speechEngine.startListening(
      speechLang,
      (text, isFinal) => {
        // Natural interruption: if assistant is speaking when user talks, stop speech immediately
        if (speechEngine.getIsSpeaking() || voiceState === 'SPEAKING') {
          speechEngine.stopSpeaking();
          clearGreetingTimer();
          setVoiceState('INTERRUPTED');
        }
        setLiveTranscript(text);
        if (!isFinal) {
          setVoiceState('TRANSCRIBING');
        } else if (isFinal && text.trim()) {
          setVoiceState('THINKING');
          executeConversationalTurn(text.trim());
        }
      },
      (error) => {
        console.warn('Voice listening error', error);
        if (error === 'permission-denied') {
          setMicPermission('denied');
          setErrorMessage(t.voice.permissionDenied);
          setVoiceState('ERROR');
        } else if (error === 'no-speech') {
          setVoiceState('DISCONNECTED');
        } else {
          setErrorMessage(`Speech Error: ${error}`);
          setVoiceState('ERROR');
        }
      },
      (listening) => {
        if (!listening && voiceState === 'LISTENING') {
          // Stopped listening
        }
      }
    );

    if (!started) {
      setVoiceState('ERROR');
    }
  };

  // Stop Listening Turn
  const stopListeningTurn = () => {
    speechEngine.stopListening();
    setVoiceState('DISCONNECTED');
  };

  // Clear conversation history
  const handleClearConversation = () => {
    setHistory([]);
    setLiveTranscript('');
    setSpokenResponse('');
    clearGreetingTimer();
    speechEngine.stopSpeaking();
    setVoiceState('DISCONNECTED');
  };

  // Interruption / Stop Speech
  const handleStopSpeaking = () => {
    clearGreetingTimer();
    speechEngine.stopSpeaking();
    setVoiceState('DISCONNECTED');
  };

  // Execute Conversational Turn with Gemini Domain Copilot
  const executeConversationalTurn = async (queryText: string) => {
    clearGreetingTimer();
    speechEngine.stopListening();
    setVoiceState('THINKING');

    // Add user query to conversation history
    const userMsg = {
      sender: 'user' as const,
      text: queryText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setHistory((prev) => [...prev, userMsg]);
    setLiveTranscript('');

    try {
      setVoiceState('EXECUTING_TOOLS');
      const response = await queryVoiceCopilot({
        transcript: queryText,
        language: speechLang,
        context_location: currentCity,
        context_aqi: currentAqi,
        context_category: currentCategory,
        context_dominant_pollutant: currentDominantPollutant,
        context_profile: familyProfile || undefined
      });

      const spoken = response.spoken_text || response.display_summary;
      setSpokenResponse(spoken);

      const assistantMsg = {
        sender: 'assistant' as const,
        text: response.display_summary || spoken,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setHistory((prev) => [...prev, assistantMsg]);

      // Speak response using voice engine
      setVoiceState('SPEAKING');
      speechEngine.speak(
        spoken,
        speechLang,
        () => {
          setVoiceState('SPEAKING');
        },
        () => {
          setVoiceState('DISCONNECTED');

          // Time-based greeting trigger:
          // Wait 10 seconds after assistant completes answer.
          // If user did not speak/interrupt during this window, speak greeting.
          // Plays strictly once per session.
          if (loadGreetingsEnabled() && !hasGreetingPlayedInSession()) {
            clearGreetingTimer();
            greetingTimerRef.current = window.setTimeout(async () => {
              if (hasGreetingPlayedInSession()) return;
              markGreetingPlayedInSession();

              const prefName = loadPreferredName();
              const prefLangSetting = loadGreetingLanguage();
              const targetLang = prefLangSetting === 'auto' ? speechLang : prefLangSetting;

              try {
                const greetingData = await fetchVoiceGreeting(prefName, targetLang);
                // Read backend-aligned fields first (text_en/text_hi/spoken_greeting),
                // then fall back to client-side fallback fields (spoken_text/spoken_text_hi).
                const greetingSpoken =
                  (targetLang === 'hi'
                    ? greetingData.text_hi || greetingData.spoken_greeting || greetingData.spoken_text_hi
                    : greetingData.text_en || greetingData.spoken_greeting || greetingData.spoken_text) || '';

                const greetingMsg = {
                  sender: 'assistant' as const,
                  text: greetingSpoken,
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                };
                setHistory((prev) => [...prev, greetingMsg]);

                setVoiceState('SPEAKING');
                speechEngine.speak(
                  greetingSpoken,
                  targetLang,
                  () => {
                    setVoiceState('SPEAKING');
                  },
                  () => {
                    setVoiceState('DISCONNECTED');
                  }
                );
              } catch (e) {
                console.warn('Voice greeting trigger error', e);
                setVoiceState('DISCONNECTED');
              }
            }, 10000); // Strict 10-second post-answer delay
          }
        }
      );

      // Notify parent if hooked
      onPromptSubmit?.(queryText);

    } catch (err: any) {
      console.error('Turn execution error', err);
      setErrorMessage(err.message || 'Failed to process voice query');
      setVoiceState('ERROR');
    }
  };

  // Manual text prompt submission inside voice modal
  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      const text = textInput.trim();
      setTextInput('');
      executeConversationalTurn(text);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl bg-surface border border-token rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-token bg-surface-secondary">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl ui-badge-good">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 id="voice-modal-title" className="text-lg font-bold text-ink flex items-center gap-2">
                {t.voice.modalTitle}
              </h2>
              <p className="text-xs text-ink-secondary">
                {t.voice.modalSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearConversation}
                title={t.voice.clearConversation || 'Clear Conversation'}
                className="p-1.5 text-ink-secondary hover:text-[var(--status-danger-fg)] rounded-lg hover:bg-surface-hover transition-colors flex items-center gap-1 text-xs font-medium"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">{t.voice.clearConversation || 'Clear'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close voice modal"
              className="p-2 text-ink-secondary hover:text-ink rounded-full hover:bg-surface-hover transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Engine Status Bar & Language Selector */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-6 py-2.5 bg-surface-secondary border-b border-token text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${
                voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING' ? 'bg-emerald-500' :
                voiceState === 'SPEAKING' ? 'bg-cyan-500' :
                voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS' ? 'bg-purple-500' :
                voiceState === 'INTERRUPTED' ? 'bg-amber-500' :
                voiceState === 'ERROR' ? 'bg-rose-500' : 'bg-ink-muted'
              } opacity-75`} />
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING' ? 'bg-emerald-500' :
                voiceState === 'SPEAKING' ? 'bg-cyan-500' :
                voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS' ? 'bg-purple-500' :
                voiceState === 'INTERRUPTED' ? 'bg-amber-500' :
                voiceState === 'ERROR' ? 'bg-rose-500' : 'bg-ink-muted'
              }`} />
            </span>
            <span className="font-semibold text-ink">
              {voiceState === 'LISTENING' && t.voice.stateListening}
              {voiceState === 'TRANSCRIBING' && t.voice.stateTranscribing}
              {voiceState === 'THINKING' && t.voice.stateThinking}
              {voiceState === 'EXECUTING_TOOLS' && t.voice.stateExecutingTools}
              {voiceState === 'PROCESSING' && (language === 'hi' ? 'जेमिनी द्वारा विश्लेषण...' : 'Reasoning with Gemini...')}
              {voiceState === 'SPEAKING' && t.voice.stateSpeaking}
              {voiceState === 'INTERRUPTED' && t.voice.stateInterrupted}
              {voiceState === 'CONNECTING' && (language === 'hi' ? 'कनेक्ट हो रहा है...' : 'Connecting...')}
              {voiceState === 'DISCONNECTED' && (language === 'hi' ? 'तैयार' : 'Ready')}
              {voiceState === 'MUTED' && (language === 'hi' ? 'म्यूट' : 'Muted')}
              {voiceState === 'ERROR' && (language === 'hi' ? 'त्रुटि' : 'Error')}
            </span>
            <span className="text-ink-muted">|</span>
            <span className="text-brand font-mono text-[11px] truncate max-w-[200px]">
              {providerMessage || t.voice.tier2}
            </span>
          </div>

          {/* Regional Indian Language Selector */}
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-ink-secondary" />
            <select
              aria-label="Voice assistant speech language"
              value={speechLang}
              onChange={(e) => setSpeechLang(e.target.value)}
              className="ui-input py-1 px-2 text-xs w-auto"
            >
              {Object.entries(REGIONAL_INDIAN_LANG_MAP).map(([code, info]) => (
                <option key={code} value={code}>
                  {info.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrollable Middle Region (keeps controls footer visible without clipping) */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col">
        {/* Pre-permission Banner */}
        {micPermission === 'prompt' && voiceState === 'DISCONNECTED' && (
          <div className="shrink-0 mx-6 mt-3 p-3 rounded-2xl ui-badge-good flex items-start gap-3">
            <Info className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-ink mb-0.5">
                {language === 'hi' ? 'माइक्रोफ़ोन अनुमति आवश्यकता' : 'Microphone Access Required'}
              </p>
              <p className="text-ink-secondary leading-relaxed">
                {t.voice.micPrePermission}
              </p>
            </div>
          </div>
        )}

        {/* Permission Denied Warning */}
        {micPermission === 'denied' && (
          <div role="alert" className="shrink-0 mx-6 mt-3 p-3 rounded-2xl ui-badge-danger flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-semibold text-ink mb-0.5">
                {language === 'hi' ? 'माइक्रोफ़ोन अनुमति अस्वीकृत' : 'Microphone Access Denied'}
              </p>
              <p className="text-ink-secondary leading-relaxed">
                {t.voice.permissionDenied}
              </p>
            </div>
          </div>
        )}

        {/* Futuristic Holographic AI Intelligence Core & Sound-Reactive Waveform */}
        <div className="px-6 py-1 bg-surface-secondary border-b border-token flex flex-col items-center justify-center shrink-0">
          <VoiceCoreVisual
            state={
              voiceState === 'LISTENING'
                ? 'listening'
                : voiceState === 'TRANSCRIBING'
                ? 'transcribing'
                : voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS' || voiceState === 'PROCESSING'
                ? 'thinking'
                : voiceState === 'SPEAKING'
                ? 'speaking'
                : voiceState === 'INTERRUPTED'
                ? 'interrupted'
                : 'idle'
            }
            isAudioActive={voiceState === 'SPEAKING' || voiceState === 'LISTENING'}
          />
        </div>

        {/* Live Conversation Transcript Display */}
        <div className="flex-1 min-h-[110px] overflow-y-auto px-6 py-3 space-y-3 bg-app">
          {history.length === 0 && !liveTranscript && (
            <div className="text-center py-6 text-ink-secondary text-xs space-y-3">
              <p className="font-semibold text-ink">
                {t.voice.samplePrompts}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[t.voice.prompt1, t.voice.prompt2, t.voice.prompt3, t.voice.prompt4].map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => executeConversationalTurn(prompt.replace(/"/g, ''))}
                    className="px-3 py-1.5 bg-surface hover:bg-surface-hover text-brand font-medium text-xs rounded-full border border-token transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {history.map((msg, index) => (
            <div
              key={index}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                  msg.sender === 'user'
                    ? 'bg-brand text-brand-fg rounded-br-none shadow-sm'
                    : 'bg-surface text-ink rounded-bl-none border border-token shadow-sm'
                }`}
              >
                {msg.text}
              </div>
              <span className="text-[11px] text-ink-muted mt-1 px-1">
                {msg.time}
              </span>
            </div>
          ))}

          {/* Current Live Transcription bubble */}
          {liveTranscript && (
            <div className="flex flex-col items-end animate-pulse">
              <div className="max-w-[85%] rounded-2xl rounded-br-none px-4 py-2.5 text-sm ui-badge-good">
                {liveTranscript}
              </div>
              <span className="text-[11px] text-brand mt-1 px-1">
                {t.voice.listening}
              </span>
            </div>
          )}

          {/* Processing Indicator */}
          {voiceState === 'PROCESSING' && (
            <div className="flex items-center gap-2 text-xs text-ink-secondary py-1">
              <div className="flex gap-1">
                <span className="h-1.5 w-1.5 bg-brand rounded-full animate-bounce" />
                <span className="h-1.5 w-1.5 bg-brand-secondary rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="h-1.5 w-1.5 bg-accent rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
              <span>{language === 'hi' ? 'जेमिनी कोपायलट विचार कर रहा है...' : 'Gemini Copilot reasoning over air telemetry...'}</span>
            </div>
          )}

          <div ref={historyEndRef} />
        </div>
        </div>

        {/* Controls Footer */}
        <div className="p-4 sm:p-5 border-t border-token bg-surface-secondary space-y-3 shrink-0">
          {/* Main Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Mic Toggle & Call Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING' ? (
                <button
                  type="button"
                  onClick={stopListeningTurn}
                  className="flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-full shadow-lg transition-all scale-105 animate-pulse"
                >
                  <MicOff className="w-4 h-4" />
                  <span>{language === 'hi' ? 'बोलना बंद करें' : 'Done Speaking'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startListeningTurn}
                  disabled={voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS'}
                  className="ui-btn-primary px-6 py-2.5 rounded-full"
                >
                  <Mic className="w-4 h-4" />
                  <span>{language === 'hi' ? 'बातचीत शुरू करें (Tap to Talk)' : 'Start Conversation'}</span>
                </button>
              )}

              {/* Stop Speaking / Interrupt Button */}
              {voiceState === 'SPEAKING' && (
                <button
                  type="button"
                  onClick={handleStopSpeaking}
                  title={t.voice.stopSpeaking}
                  className="ui-badge-warn flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold transition-colors"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>{t.voice.stopSpeaking}</span>
                </button>
              )}

              {/* Mute / Unmute Button */}
              <button
                type="button"
                onClick={() => {
                  if (voiceState === 'MUTED') {
                    setIsMuted(false);
                    setVoiceState('DISCONNECTED');
                  } else {
                    speechEngine.stopListening();
                    speechEngine.stopSpeaking();
                    clearGreetingTimer();
                    setIsMuted(true);
                    setVoiceState('MUTED');
                  }
                }}
                title={isMuted ? t.voice.unmute : t.voice.mute}
                aria-label={isMuted ? t.voice.unmute : t.voice.mute}
                className={`p-2.5 rounded-full border transition-colors ${
                  isMuted ? 'ui-badge-warn' : 'bg-surface border-token text-ink hover:bg-surface-hover'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* End Conversation Button */}
              <button
                type="button"
                onClick={cleanupSession}
                title={t.voice.disconnect}
                className="px-3 py-2 rounded-full bg-surface hover:bg-surface-hover text-ink-secondary hover:text-[var(--status-danger-fg)] text-xs font-medium border border-token transition"
              >
                {t.voice.disconnect}
              </button>
            </div>

            {/* Context Badge */}
            <div className="hidden sm:flex items-center gap-2 text-xs text-ink-secondary bg-surface px-3 py-1.5 rounded-full border border-token">
              <span className="w-2 h-2 rounded-full bg-brand" />
              <span className="font-medium text-ink">{currentCity}</span>
              <span className="text-ink-muted">•</span>
              <span>AQI {currentAqi} ({currentCategory})</span>
            </div>
          </div>

          {/* Text Input Fallback (Allows typing right inside the voice panel) */}
          <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={t.voice.typeFallbackPlaceholder}
              aria-label={t.voice.typeFallbackPlaceholder}
              className="ui-input rounded-full px-4 py-2.5 text-xs sm:text-sm"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || voiceState === 'PROCESSING'}
              className="p-2.5 bg-brand hover:bg-brand-secondary disabled:opacity-50 text-brand-fg rounded-full transition-colors shadow-sm shrink-0"
              aria-label="Send query"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
