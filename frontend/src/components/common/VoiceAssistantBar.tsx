import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Volume2, VolumeX, AlertCircle, Sparkles, Send } from 'lucide-react';
import { speechEngine, detectSpeechCapabilities } from '../../services/speech';
import { translations } from '../../i18n/translations';

interface VoiceAssistantBarProps {
  language: 'en' | 'hi';
  onPromptSubmit: (text: string) => void;
  isProcessing?: boolean;
}

export const VoiceAssistantBar: React.FC<VoiceAssistantBarProps> = ({
  language,
  onPromptSubmit,
  isProcessing = false,
}) => {
  const t = translations[language];
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  useEffect(() => {
    const caps = detectSpeechCapabilities();
    setIsSupported(caps.recognitionSupported);
  }, []);

  const toggleListening = () => {
    setErrorMessage(null);
    if (isListening) {
      speechEngine.stopListening();
      setIsListening(false);
    } else {
      if (!isSupported) {
        setErrorMessage(t.voice.notSupported);
        return;
      }

      setTranscript('');
      const started = speechEngine.startListening(
        language,
        (text, isFinal) => {
          setTranscript(text);
          if (isFinal) {
            setIsListening(false);
            if (text.trim()) {
              onPromptSubmit(text.trim());
            }
          }
        },
        (error) => {
          setIsListening(false);
          if (error === 'permission-denied') {
            setErrorMessage(t.voice.permissionDenied);
          } else if (error === 'not-supported') {
            setErrorMessage(t.voice.notSupported);
          } else if (error !== 'no-speech') {
            setErrorMessage(`Voice error: ${error}`);
          }
        },
        (active) => {
          setIsListening(active);
        }
      );

      if (!started) {
        setIsListening(false);
      }
    }
  };

  const handleStopSpeaking = () => {
    speechEngine.stopSpeaking();
    setIsSpeaking(false);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (transcript.trim()) {
      onPromptSubmit(transcript.trim());
      setTranscript('');
    }
  };

  return (
    <div className="bg-[#0F1E36]/90 border border-slate-700/80 rounded-2xl p-3 sm:p-4 shadow-xl backdrop-blur-md transition-all">
      <div className="flex flex-col sm:flex-row items-center gap-3">
        {/* Mic Activation Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleListening}
            disabled={isProcessing}
            title={isListening ? 'Stop listening' : 'Start voice input (Hindi / English)'}
            className={`relative p-3 rounded-full transition-all duration-300 flex items-center justify-center ${
              isListening
                ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/50 scale-105 animate-pulse'
                : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/25'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {isListening && (
              <span className="absolute -inset-1 rounded-full border-2 border-rose-400 animate-ping opacity-75"></span>
            )}
          </button>

          {isSpeaking && (
            <button
              onClick={handleStopSpeaking}
              title="Stop voice playback"
              className="p-2.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30 transition"
            >
              <VolumeX className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live Transcript / Text Fallback Input */}
        <form onSubmit={handleManualSubmit} className="flex-1 w-full flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={
                isListening
                  ? t.voice.listening
                  : language === 'hi'
                  ? 'आवाज़ में बोलें या टाइप करें (उदा. क्या आज बच्चे बाहर खेल सकते हैं?)...'
                  : 'Speak or type inquiry (e.g., Is it safe for my child to play today?)...'
              }
              className={`w-full bg-slate-900/90 border rounded-xl py-2.5 pl-4 pr-10 text-sm text-white placeholder-slate-400 focus:outline-none transition ${
                isListening
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : 'border-slate-700 focus:border-emerald-500'
              }`}
            />
            {isListening && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <span className="w-1.5 h-3 bg-rose-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-4 bg-rose-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-3 bg-rose-400 rounded-full animate-bounce"></span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!transcript.trim() || isProcessing}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-emerald-500 text-white disabled:opacity-40 disabled:hover:bg-slate-800 transition font-medium text-xs flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>

      {/* Error or Permission Alert */}
      {errorMessage && (
        <div className="mt-2 text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-lg p-2 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
