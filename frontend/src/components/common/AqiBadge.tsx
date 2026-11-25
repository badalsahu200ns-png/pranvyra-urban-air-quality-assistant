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
  const getBadgeStyle = (val: number | null) => {
    if (val === null) return { bg: 'bg-slate-700/80', text: 'text-slate-300', border: 'border-slate-600', ring: 'ring-slate-500/20' };
    if (val <= 50) return { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/40', ring: 'ring-emerald-500/30' };
    if (val <= 100) return { bg: 'bg-lime-500/20', text: 'text-lime-400', border: 'border-lime-500/40', ring: 'ring-lime-500/30' };
    if (val <= 200) return { bg: 'bg-amber-500/20', text: 'text-amber-400', border: 'border-amber-500/40', ring: 'ring-amber-500/30' };
    if (val <= 300) return { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/40', ring: 'ring-orange-500/30' };
    if (val <= 400) return { bg: 'bg-red-500/20', text: 'text-red-400', border: 'border-red-500/40', ring: 'ring-red-500/30' };
    return { bg: 'bg-rose-950/80', text: 'text-rose-300', border: 'border-rose-600/60', ring: 'ring-rose-500/40' };
  };

  const style = getBadgeStyle(aqi);

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 font-semibold',
    md: 'text-sm px-3 py-1 font-bold',
    lg: 'text-base px-4 py-1.5 font-extrabold',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${style.bg} ${style.text} ${style.border} ${sizeClasses} shadow-sm backdrop-blur-md transition-all`}
    >
      <span className="relative flex h-2 w-2">
        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${aqi && aqi > 200 ? 'bg-red-400' : 'bg-emerald-400'}`}></span>
        <span className={`relative inline-flex rounded-full h-2 w-2 ${aqi && aqi > 200 ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
      </span>
      <span>AQI {aqi !== null ? aqi : 'N/A'}</span>
      {showCategory && <span className="opacity-80 text-[11px] font-medium border-l border-current/25 pl-1.5">{category}</span>}
    </span>
  );
};
