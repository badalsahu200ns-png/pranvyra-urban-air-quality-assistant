import React, { useMemo } from 'react';

interface VoiceCoreVisualProps {
  state: 'idle' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'interrupted';
  isAudioActive?: boolean;
}

export const VoiceCoreVisual: React.FC<VoiceCoreVisualProps> = ({ state, isAudioActive = false }) => {
  // Generate dynamic frequency bars for holographic visualizer
  const bars = useMemo(() => Array.from({ length: 28 }, (_, i) => i), []);

  // Determine state-based glow styles and text
  const stateConfig = useMemo(() => {
    switch (state) {
      case 'listening':
        return {
          glowColor: 'rgba(14, 116, 144, 0.75)',
          ringColor: 'border-cyan-500',
          pulseSpeed: 'animate-pulse',
          label: 'LISTENING FOR QUESTION',
          labelColor: 'text-[var(--status-info-fg)]',
          coreGradient: 'from-cyan-500 via-sky-500 to-blue-600',
        };
      case 'transcribing':
        return {
          glowColor: 'rgba(126, 34, 206, 0.75)',
          ringColor: 'border-purple-500',
          pulseSpeed: 'animate-spin',
          label: 'TRANSCRIBING SPEECH',
          labelColor: 'text-ink',
          coreGradient: 'from-purple-500 via-indigo-500 to-sky-500',
        };
      case 'thinking':
        return {
          glowColor: 'rgba(67, 56, 202, 0.75)',
          ringColor: 'border-indigo-500',
          pulseSpeed: 'animate-spin',
          label: 'REASONING & RUNNING TOOLS',
          labelColor: 'text-[var(--status-info-fg)]',
          coreGradient: 'from-indigo-500 via-blue-500 to-cyan-500',
        };
      case 'speaking':
        return {
          glowColor: 'rgba(22, 78, 72, 0.85)',
          ringColor: 'border-[var(--brand-primary)]',
          pulseSpeed: 'animate-pulse',
          label: 'SYNTHESIZING ENVIRONMENTAL SPEECH',
          labelColor: 'text-[var(--status-good-fg)]',
          coreGradient: 'from-emerald-500 via-teal-500 to-cyan-500',
        };
      case 'interrupted':
        return {
          glowColor: 'rgba(180, 83, 9, 0.75)',
          ringColor: 'border-amber-500',
          pulseSpeed: 'animate-none',
          label: 'SPEECH INTERRUPTED',
          labelColor: 'text-[var(--status-warn-fg)]',
          coreGradient: 'from-amber-500 via-orange-500 to-red-500',
        };
      case 'idle':
      default:
        return {
          glowColor: 'rgba(36, 124, 112, 0.35)',
          ringColor: 'border-token',
          pulseSpeed: 'animate-none',
          label: 'STANDBY • READY TO LISTEN',
          labelColor: 'text-ink-secondary',
          coreGradient: 'from-teal-700 via-emerald-800 to-cyan-900',
        };
    }
  }, [state]);

  const isActive = state === 'listening' || state === 'speaking' || state === 'thinking';

  return (
    <div className="relative flex flex-col items-center justify-center p-6 select-none overflow-hidden">
      {/* Background Holographic Glow Field */}
      <div
        className="absolute w-72 h-72 rounded-full blur-3xl opacity-40 transition-all duration-700 pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${stateConfig.glowColor} 0%, rgba(15,23,42,0) 70%)`,
        }}
      />

      {/* Main Holographic Core Enclosure */}
      <div className="relative w-64 h-64 flex items-center justify-center">
        {/* Outermost Orbital Ring (Slow clockwise) */}
        <div
          className={`absolute w-60 h-60 rounded-full border border-dashed ${stateConfig.ringColor} opacity-40 transition-all duration-700`}
          style={{
            animation: isActive ? 'spin 18s linear infinite' : 'spin 40s linear infinite',
          }}
        >
          {/* Orbital Satellite Dots */}
          <div className="absolute -top-1.5 left-1/2 w-3 h-3 bg-cyan-400 rounded-full shadow-[0_0_10px_#38bdf8]" />
          <div className="absolute -bottom-1.5 left-1/2 w-2.5 h-2.5 bg-violet-400 rounded-full shadow-[0_0_8px_#a855f7]" />
        </div>

        {/* Counter-Rotating Intermediate Glass Ring */}
        <div
          className="absolute w-48 h-48 rounded-full border border-cyan-500/30 backdrop-blur-xs transition-all duration-500"
          style={{
            animation: isActive ? 'spin 12s linear infinite reverse' : 'none',
            boxShadow: isActive ? `0 0 25px ${stateConfig.glowColor}` : 'none',
          }}
        >
          <div className="absolute top-1/2 -left-1.5 w-3 h-3 bg-emerald-400 rounded-full shadow-[0_0_8px_#34d399]" />
          <div className="absolute top-1/2 -right-1.5 w-2 h-2 bg-sky-300 rounded-full shadow-[0_0_6px_#7dd3fc]" />
        </div>

        {/* Concentric Waveform Ring */}
        <div
          className={`absolute w-36 h-36 rounded-full border-2 ${stateConfig.ringColor} opacity-70 transition-transform duration-300 ${
            state === 'speaking' || state === 'listening' ? 'scale-110' : 'scale-100'
          }`}
          style={{
            boxShadow: `inset 0 0 15px ${stateConfig.glowColor}`,
          }}
        />

        {/* Luminous Central AI Core Sphere */}
        <div
          className={`relative w-24 h-24 rounded-full bg-gradient-to-tr ${stateConfig.coreGradient} flex items-center justify-center shadow-2xl transition-all duration-500 ${
            isActive ? 'scale-105' : 'scale-95'
          }`}
          style={{
            boxShadow: `0 0 35px ${stateConfig.glowColor}, inset 0 0 15px rgba(255,255,255,0.6)`,
          }}
        >
          {/* Internal Iris / Core Lattice */}
          <div className="w-14 h-14 rounded-full bg-slate-950/80 backdrop-blur-md flex items-center justify-center border border-white/20">
            <div
              className={`w-6 h-6 rounded-full bg-cyan-200 transition-all duration-300 ${
                state === 'listening' || state === 'speaking' ? 'scale-125 animate-ping' : 'scale-90'
              }`}
              style={{
                boxShadow: '0 0 12px #38bdf8',
              }}
            />
          </div>
        </div>
      </div>

      {/* Sound-Reactive Waveform Lattice (Active during speaking & listening) */}
      <div className="mt-4 flex items-center justify-center gap-1 h-10 w-full max-w-xs">
        {bars.map((idx) => {
          // Dynamic height modulation based on state
          let heightPct = 12;
          if (state === 'speaking' || isAudioActive) {
            const wave = Math.sin((idx * 0.4) + (Date.now() / 150)) * 0.5 + 0.5;
            heightPct = Math.max(15, Math.min(95, wave * 100));
          } else if (state === 'listening') {
            const wave = Math.sin(idx * 0.3) * 0.4 + 0.6;
            heightPct = Math.max(10, wave * 50);
          } else if (state === 'thinking') {
            heightPct = (idx % 4 + 1) * 15;
          }

          return (
            <div
              key={idx}
              className={`w-1 rounded-full transition-all duration-150 ${
                state === 'speaking'
                  ? 'bg-gradient-to-t from-emerald-500 to-cyan-400'
                  : state === 'listening'
                  ? 'bg-gradient-to-t from-sky-500 to-cyan-300'
                  : state === 'thinking'
                  ? 'bg-gradient-to-t from-indigo-500 to-purple-400'
                  : 'bg-surface-hover'
              }`}
              style={{
                height: `${heightPct}%`,
                opacity: isActive ? 0.95 : 0.65,
              }}
            />
          );
        })}
      </div>

      {/* State Telemetry Badge */}
      <div className="mt-3 flex items-center gap-2 px-3.5 py-1 rounded-full bg-surface border border-token shadow-sm">
        <span
          className={`w-2 h-2 rounded-full ${
            state === 'speaking'
              ? 'bg-emerald-500 animate-ping'
              : state === 'listening'
              ? 'bg-cyan-500 animate-pulse'
              : state === 'thinking'
              ? 'bg-indigo-500 animate-spin'
              : 'bg-ink-muted'
          }`}
        />
        <span className={`text-xs font-mono tracking-wider font-semibold ${stateConfig.labelColor}`}>
          {stateConfig.label}
        </span>
      </div>
    </div>
  );
};
