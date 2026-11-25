import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ size = 'md', showTagline = true }) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 34;

  return (
    <div className="flex items-center gap-3 select-none">
      {/* Original Shield + Leaf + Airflow Emblem */}
      <div className="relative flex items-center justify-center">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 100 100"
          fill="none"
          className="drop-shadow-[0_2px_8px_rgba(16,185,129,0.35)] transition-transform hover:scale-105"
        >
          <defs>
            <linearGradient id="shieldG" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1B4332" />
              <stop offset="50%" stopColor="#2D6A4F" />
              <stop offset="100%" stopColor="#0B132B" />
            </linearGradient>
            <linearGradient id="leafG" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#52B788" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="airG" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.4" />
              <stop offset="60%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>

          {/* Protective Shield */}
          <path
            d="M50 8 L85 22 V50 C85 72 50 92 50 92 C50 92 15 72 15 50 V22 Z"
            fill="url(#shieldG)"
            stroke="#52B788"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          {/* Organic Leaf Core */}
          <path
            d="M50 24 C62 30, 68 46, 56 60 C48 70, 36 68, 38 52 C39 40, 44 28, 50 24 Z"
            fill="url(#leafG)"
            opacity="0.9"
          />
          <path
            d="M50 26 C50 38, 48 52, 43 62"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.8"
          />

          {/* Dynamic Breathing S-Wave Motif */}
          <path
            d="M26 46 C36 32, 64 30, 74 44 C80 52, 72 62, 58 64 C42 66, 32 72, 42 82"
            stroke="url(#airG)"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
          />

          <circle cx="50" cy="46" r="3" fill="#FFFFFF" />
        </svg>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className="font-extrabold tracking-wider text-white text-xl sm:text-2xl font-['Plus_Jakarta_Sans',sans-serif]">
            PRAN<span className="text-emerald-400">VYRA</span>
          </span>
          <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-1.5 py-0.5 rounded border border-emerald-500/30 uppercase tracking-widest">
            IN
          </span>
        </div>
        {showTagline && (
          <span className="text-[11px] text-slate-300 font-medium tracking-tight">
            Breathe Better. Live Smarter.
          </span>
        )}
      </div>
    </div>
  );
};
