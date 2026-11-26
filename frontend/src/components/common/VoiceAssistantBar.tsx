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
    <div className="ui-card p-3 sm:p-4 shadow-xl backdrop-blur-md transition-all">
      <div className="flex flex-col sm:flex-row items-center gap-3">
        {/* Mic Activation Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleListening}
            disabled={isProcessing}
            title={isListening ? 'Stop listening' : 'Start voice input (Hindi / English)'}
            aria-label={isListening ? 'Stop listening' : 'Start voice input'}
            className={`relative p-3 rounded-full transition-all duration-300 flex items-center justify-center ${
              isListening
                ? 'bg-rose-600 text-white shadow-lg scale-105 animate-pulse'
                : 'bg-brand hover:bg-brand-secondary text-brand-fg shadow-md'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            {isListening && (
              <span className="absolute -inset-1 rounded-full border-2 border-rose-400 animate-ping opacity-75"></span>
            )}
          </button>

          {isSpeaking && (
            <button
              type="button"
              onClick={handleStopSpeaking}
              title="Stop voice playback"
              aria-label="Stop voice playback"
              className="p-2.5 rounded-full ui-badge-warn transition"
            >
              <VolumeX className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live Transcript / Text Fallback Input */}
        <form onSubmit={handleManualSubmit} className="flex-1 w-full flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <input
              type="text"
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              aria-label={language === 'hi' ? 'आवाज़ में बोलें या टाइप करें' : 'Speak or type inquiry'}
              placeholder={
                isListening
                  ? t.voice.listening
                  : language === 'hi'
                  ? 'आवाज़ में बोलें या टाइप करें (उदा. क्या आज बच्चे बाहर खेल सकते हैं?)...'
                  : 'Speak or type inquiry (e.g., Is it safe for my child to play today?)...'
              }
              className={`ui-input py-2.5 pl-4 pr-10 text-sm ${
                isListening
                  ? 'border-rose-500 ring-2 ring-rose-500/20'
                  : ''
              }`}
            />
            {isListening && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
                <span className="w-1.5 h-3 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-4 bg-rose-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-3 bg-rose-500 rounded-full animate-bounce"></span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!transcript.trim() || isProcessing}
            className="ui-btn-primary text-xs px-4 py-2.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>

      {/* Error or Permission Alert */}
      {errorMessage && (
        <div role="alert" className="mt-2 text-xs ui-badge-danger rounded-lg p-2 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
