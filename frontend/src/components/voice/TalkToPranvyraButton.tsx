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
          ? 'bg-gradient-to-r from-emerald-400 via-teal-400 to-cyan-400 opacity-90 animate-pulse' 
          : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-600 opacity-60 group-hover:opacity-100'
      }`} />

      <button
        onClick={onClick}
        aria-label={isHi ? 'प्राणवीरा से बात करें - वॉइस असिस्टेंट खोलें' : 'Talk to PRANVYRA - Open Voice Assistant'}
        className="relative flex items-center gap-3 px-5 py-3.5 bg-gradient-to-r from-[#0F2942] to-[#0A1A2F] hover:from-[#133555] hover:to-[#0D233F] border border-emerald-500/50 hover:border-emerald-400 text-white rounded-full shadow-2xl transition-all duration-300 transform group-hover:scale-105 active:scale-95"
      >
        {/* Animated Microphone Icon */}
        <div className={`p-2 rounded-full ${
          isActive 
            ? 'bg-emerald-500 text-white animate-bounce' 
            : 'bg-emerald-500/20 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors'
        }`}>
          <Mic className="w-5 h-5" />
        </div>

        {/* Text Label */}
        <div className="flex flex-col text-left">
          <span className="text-[11px] font-semibold tracking-wider text-cyan-400 uppercase flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-cyan-300" />
            {isHi ? 'प्राणवीरा वॉइस' : 'PRANVYRA VOICE'}
          </span>
          <span className="text-sm font-bold text-slate-100">
            {isHi ? 'प्राणवीरा से बात करें' : 'Talk to PRANVYRA'}
          </span>
        </div>
      </button>
    </div>
  );
};
