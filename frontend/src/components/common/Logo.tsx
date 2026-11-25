import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  iconOnly?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showTagline = true,
  iconOnly = false,
}) => {
  const iconSize = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex items-center justify-center shrink-0">
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 100 100"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="pranvyraShield" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#164E48" />
              <stop offset="100%" stopColor="#103B36" />
            </linearGradient>
            <linearGradient id="pranvyraLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#B8E36A" />
              <stop offset="100%" stopColor="#247C70" />
            </linearGradient>
          </defs>

          <path
            d="M50 8 L84 22 V50 C84 72 50 92 50 92 C50 92 16 72 16 50 V22 Z"
            fill="url(#pranvyraShield)"
            stroke="#247C70"
            strokeWidth="3"
            strokeLinejoin="round"
          />

          <path
            d="M50 24 C61 30, 67 45, 56 59 C48 69, 37 66, 39 51 C40 39, 44 28, 50 24 Z"
            fill="url(#pranvyraLeaf)"
            opacity="0.95"
          />

          <path
            d="M27 47 C37 33, 63 31, 73 45 C78 52, 71 61, 58 63 C43 65, 34 71, 43 80"
            stroke="#FFFFFF"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.92"
          />
          <circle cx="50" cy="46" r="2.8" fill="#FFFFFF" />
        </svg>
      </div>

      {!iconOnly && (
        <div className="flex flex-col min-w-0">
          <span className="font-extrabold tracking-tight text-[#164E48] dark:text-white text-lg sm:text-xl leading-none whitespace-nowrap">
            PRAN<span className="text-[#247C70] dark:text-[#B8E36A]">VYRA</span>
          </span>
          {showTagline && (
            <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] font-medium mt-0.5 truncate">
              Understand the air. Protect your family.
            </span>
          )}
        </div>
      )}
    </div>
  );
};

