import React from 'react';
import { Mic, Sparkles } from 'lucide-react';
import { Language, VoiceState } from '../../types';

interface TalkToPranvyraButtonProps {
  language: Language;
  onClick: () => void;
  voiceState?: VoiceState;
}

export const TalkToPranvyraButton: React.FC<TalkToPranvyraButtonProps> = ({
  language,
  onClick,
  voiceState = 'DISCONNECTED'
}) => {
  const isHi = language === 'hi';
  const isActive = voiceState === 'LISTENING' || voiceState === 'SPEAKING' || voiceState === 'PROCESSING';

  return (
    <div className="fixed bottom-6 right-6 z-40 group">
      {/* Outer pulsating ring for active or ready state */}
      <span className={`absolute -inset-1 rounded-full blur-md transition duration-500 ${
        isActive 
          ? 'bg-gradient-to-r from-[var(--brand-primary)] via-[var(--brand-secondary)] to-[var(--accent)] opacity-80 animate-pulse' 
          : 'bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-secondary)] opacity-35 group-hover:opacity-65'
      }`} />

      <button
        type="button"
        onClick={onClick}
        aria-label={isHi ? 'प्राणवीरा से बात करें - वॉइस असिस्टेंट खोलें' : 'Talk to PRANVYRA - Open Voice Assistant'}
        className="relative flex items-center gap-3 px-4 sm:px-5 py-3 bg-brand hover:bg-brand-secondary border border-token text-brand-fg rounded-full shadow-2xl transition-all duration-300 transform group-hover:scale-105 active:scale-95"
      >
        {/* Animated Microphone Icon */}
        <div className={`p-2 rounded-full bg-surface text-ink ${
          isActive ? 'animate-bounce' : ''
        }`}>
          <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-brand" />
        </div>

        {/* Text Label */}
        <div className="flex flex-col text-left">
          <span className="text-[11px] font-semibold tracking-wider uppercase flex items-center gap-1 opacity-90">
            <Sparkles className="w-3 h-3 shrink-0" />
            {isHi ? 'प्राणवीरा वॉइस' : 'PRANVYRA VOICE'}
          </span>
          <span className="text-sm font-bold leading-tight">
            {isHi ? 'प्राणवीरा से बात करें' : 'Talk to PRANVYRA'}
          </span>
        </div>
      </button>
    </div>
  );
};
