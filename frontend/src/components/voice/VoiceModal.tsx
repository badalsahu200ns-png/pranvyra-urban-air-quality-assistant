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
                const greetingSpoken =
                  (targetLang === 'hi'
                    ? greetingData.spoken_text_hi || greetingData.text_hi || greetingData.spoken_greeting
                    : greetingData.spoken_text || greetingData.text_en || greetingData.spoken_greeting) || '';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl bg-[#0B1528] border border-slate-700/80 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#0F1E36]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 id="voice-modal-title" className="text-lg font-bold text-white flex items-center gap-2">
                {t.voice.modalTitle}
              </h2>
              <p className="text-xs text-slate-400">
                {t.voice.modalSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                onClick={handleClearConversation}
                title={t.voice.clearConversation || 'Clear Conversation'}
                className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs"
              >
                <Trash2 className="w-4 h-4" />
                <span className="hidden sm:inline">{t.voice.clearConversation || 'Clear'}</span>
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close voice modal"
              className="p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Engine Status Bar & Language Selector */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2.5 bg-slate-900/90 border-b border-slate-800/80 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${
                voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING' ? 'bg-emerald-400' :
                voiceState === 'SPEAKING' ? 'bg-cyan-400' :
                voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS' ? 'bg-purple-400' :
                voiceState === 'INTERRUPTED' ? 'bg-amber-400' :
                voiceState === 'ERROR' ? 'bg-rose-400' : 'bg-slate-500'
              } opacity-75`} />
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING' ? 'bg-emerald-500' :
                voiceState === 'SPEAKING' ? 'bg-cyan-500' :
                voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS' ? 'bg-purple-500' :
                voiceState === 'INTERRUPTED' ? 'bg-amber-500' :
                voiceState === 'ERROR' ? 'bg-rose-500' : 'bg-slate-400'
              }`} />
            </span>
            <span className="font-semibold text-slate-300">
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
            <span className="text-slate-500">|</span>
            <span className="text-emerald-400 font-mono text-[11px] truncate max-w-[200px]">
              {providerMessage || t.voice.tier2}
            </span>
          </div>

          {/* Regional Indian Language Selector */}
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={speechLang}
              onChange={(e) => setSpeechLang(e.target.value)}
              className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-2 py-1 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
            >
              {Object.entries(REGIONAL_INDIAN_LANG_MAP).map(([code, info]) => (
                <option key={code} value={code}>
                  {info.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Pre-permission Banner */}
        {micPermission === 'prompt' && voiceState === 'DISCONNECTED' && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 flex items-start gap-3">
            <Info className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300">
              <p className="font-medium text-emerald-300 mb-0.5">
                {language === 'hi' ? 'माइक्रोफ़ोन अनुमति आवश्यकता' : 'Microphone Access Required'}
              </p>
              <p className="text-slate-400 leading-relaxed">
                {t.voice.micPrePermission}
              </p>
            </div>
          </div>
        )}

        {/* Permission Denied Warning */}
        {micPermission === 'denied' && (
          <div className="mx-6 mt-4 p-3 rounded-2xl bg-rose-950/40 border border-rose-500/30 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300">
              <p className="font-medium text-rose-300 mb-0.5">
                {language === 'hi' ? 'माइक्रोफ़ोन अनुमति अस्वीकृत' : 'Microphone Access Denied'}
              </p>
              <p className="text-slate-400 leading-relaxed">
                {t.voice.permissionDenied}
              </p>
            </div>
          </div>
        )}

        {/* Futuristic Holographic AI Intelligence Core & Sound-Reactive Waveform */}
        <div className="px-6 py-2 bg-gradient-to-b from-[#0B1528] to-[#0A1220] flex flex-col items-center justify-center">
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
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3 min-h-[160px] max-h-[300px]">
          {history.length === 0 && !liveTranscript && (
            <div className="text-center py-6 text-slate-400 text-xs space-y-3">
              <p className="font-medium text-slate-300">
                {t.voice.samplePrompts}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {[t.voice.prompt1, t.voice.prompt2, t.voice.prompt3, t.voice.prompt4].map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => executeConversationalTurn(prompt.replace(/"/g, ''))}
                    className="px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700/80 text-emerald-300 text-xs rounded-full border border-slate-700/60 transition-colors"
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
                    ? 'bg-emerald-600 text-white rounded-br-none shadow-md shadow-emerald-600/20'
                    : 'bg-slate-800/90 text-slate-100 rounded-bl-none border border-slate-700/70'
                }`}
              >
                {msg.text}
              </div>
              <span className="text-[10px] text-slate-500 mt-1 px-1">
                {msg.time}
              </span>
            </div>
          ))}

          {/* Current Live Transcription bubble */}
          {liveTranscript && (
            <div className="flex flex-col items-end animate-pulse">
              <div className="max-w-[85%] rounded-2xl rounded-br-none px-4 py-2.5 text-sm bg-emerald-500/30 text-emerald-200 border border-emerald-500/40">
                {liveTranscript}
              </div>
              <span className="text-[10px] text-emerald-400 mt-1 px-1">
                {t.voice.listening}
              </span>
            </div>
          )}

          {/* Processing Indicator */}
          {voiceState === 'PROCESSING' && (
            <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
              <div className="flex gap-1">
                <span className="h-1.5 w-1.5 bg-emerald-400 rounded-full animate-bounce" />
                <span className="h-1.5 w-1.5 bg-teal-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="h-1.5 w-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
              <span>{language === 'hi' ? 'जेमिनी कोपायलट विचार कर रहा है...' : 'Gemini Copilot reasoning over air telemetry...'}</span>
            </div>
          )}

          <div ref={historyEndRef} />
        </div>

        {/* Controls Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-[#0F1E36]/90 space-y-3">
          {/* Main Action Bar */}
          <div className="flex items-center justify-between gap-3">
            {/* Mic Toggle & Call Controls */}
            <div className="flex items-center gap-2">
              {voiceState === 'LISTENING' || voiceState === 'TRANSCRIBING' ? (
                <button
                  onClick={stopListeningTurn}
                  className="flex items-center gap-2 px-5 py-2.5 bg-rose-500 hover:bg-rose-600 text-white font-semibold rounded-full shadow-lg shadow-rose-500/30 transition-all scale-105 animate-pulse"
                >
                  <MicOff className="w-4 h-4" />
                  <span>{language === 'hi' ? 'बोलना बंद करें' : 'Done Speaking'}</span>
                </button>
              ) : (
                <button
                  onClick={startListeningTurn}
                  disabled={voiceState === 'THINKING' || voiceState === 'EXECUTING_TOOLS'}
                  className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white font-semibold rounded-full shadow-lg shadow-emerald-500/25 transition-all transform hover:scale-105"
                >
                  <Mic className="w-4 h-4" />
                  <span>{language === 'hi' ? 'बातचीत शुरू करें (Tap to Talk)' : 'Start Conversation'}</span>
                </button>
              )}

              {/* Stop Speaking / Interrupt Button */}
              {voiceState === 'SPEAKING' && (
                <button
                  onClick={handleStopSpeaking}
                  title={t.voice.stopSpeaking}
                  className="flex items-center gap-1.5 px-3 py-2 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 rounded-full text-xs font-medium transition-colors"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>{t.voice.stopSpeaking}</span>
                </button>
              )}

              {/* Mute / Unmute Button */}
              <button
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
                className={`p-2.5 rounded-full border transition-colors ${
                  isMuted ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {/* End Conversation Button */}
              <button
                onClick={cleanupSession}
                title={t.voice.disconnect}
                className="px-3 py-2 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-rose-400 text-xs font-medium border border-slate-700 transition"
              >
                {t.voice.disconnect}
              </button>
            </div>

            {/* Context Badge */}
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 bg-slate-800/80 px-3 py-1.5 rounded-full border border-slate-700/60">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span>{currentCity}</span>
              <span className="text-slate-500">•</span>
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
              className="flex-1 bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 text-xs sm:text-sm rounded-full px-4 py-2.5 focus:outline-none focus:border-emerald-500 transition-colors"
            />
            <button
              type="submit"
              disabled={!textInput.trim() || voiceState === 'PROCESSING'}
              className="p-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-full transition-colors shadow-md shadow-emerald-500/20"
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
