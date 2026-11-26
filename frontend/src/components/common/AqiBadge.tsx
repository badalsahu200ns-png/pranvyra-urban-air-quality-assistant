import React from 'react';

interface AqiBadgeProps {
  aqi: number | null;
  category: string;
  size?: 'sm' | 'md' | 'lg';
  showCategory?: boolean;
}

export const AqiBadge: React.FC<AqiBadgeProps> = ({
  aqi,
  category,
  size = 'md',
  showCategory = true,
}) => {
  const getBadgeTokens = (val: number | null) => {
    if (val === null) {
      return {
        bg: 'var(--status-neutral-bg)',
        fg: 'var(--status-neutral-fg)',
        border: 'var(--status-neutral-border)',
        dot: '#64748B',
      };
    }
    if (val <= 50) {
      return {
        bg: 'var(--aqi-good-bg)',
        fg: 'var(--aqi-good-fg)',
        border: 'var(--aqi-good-border)',
        dot: '#10B981',
      };
    }
    if (val <= 100) {
      return {
        bg: 'var(--aqi-sat-bg)',
        fg: 'var(--aqi-sat-fg)',
        border: 'var(--aqi-sat-border)',
        dot: '#84CC16',
      };
    }
    if (val <= 200) {
      return {
        bg: 'var(--aqi-mod-bg)',
        fg: 'var(--aqi-mod-fg)',
        border: 'var(--aqi-mod-border)',
        dot: '#F59E0B',
      };
    }
    if (val <= 300) {
      return {
        bg: 'var(--aqi-poor-bg)',
        fg: 'var(--aqi-poor-fg)',
        border: 'var(--aqi-poor-border)',
        dot: '#F97316',
      };
    }
    if (val <= 400) {
      return {
        bg: 'var(--aqi-vpoor-bg)',
        fg: 'var(--aqi-vpoor-fg)',
        border: 'var(--aqi-vpoor-border)',
        dot: '#EF4444',
      };
    }
    return {
      bg: 'var(--aqi-sev-bg)',
      fg: 'var(--aqi-sev-fg)',
      border: 'var(--aqi-sev-border)',
      dot: '#FCA5A5',
    };
  };

  const tokens = getBadgeTokens(aqi);

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-0.5 font-semibold',
    md: 'text-sm px-3 py-1 font-bold',
    lg: 'text-base px-4 py-1.5 font-extrabold',
  }[size];

  return (
    <span
      role="status"
      aria-label={`AQI ${aqi !== null ? aqi : 'Unavailable'} ${category}`}
      style={{
        backgroundColor: tokens.bg,
        color: tokens.fg,
        borderColor: tokens.border,
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border ${sizeClasses} shadow-sm transition-all whitespace-nowrap`}
    >
      <span
        aria-hidden="true"
        className="inline-block rounded-full h-2.5 w-2.5 shrink-0"
        style={{ backgroundColor: tokens.dot }}
      />
      <span>AQI {aqi !== null ? aqi : 'N/A'}</span>
      {showCategory && (
        <span
          className="text-[11px] font-semibold border-l pl-1.5"
          style={{ borderColor: tokens.border }}
        >
          {category}
        </span>
      )}
    </span>
  );
};
