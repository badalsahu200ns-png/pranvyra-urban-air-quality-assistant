import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, ShieldAlert, HelpCircle } from 'lucide-react';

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
  const getSemanticStyle = (val: number | null) => {
    if (val === null) {
      return {
        bg: 'bg-[#F0F4F0] dark:bg-[#182C29]',
        text: 'text-[#64736F] dark:text-[#A9BCB7]',
        border: 'border-[#E3EAE5] dark:border-[#25403B]',
        Icon: HelpCircle,
      };
    }
    if (val <= 50) {
      return {
        bg: 'bg-[#16A34A]/10 dark:bg-[#16A34A]/20',
        text: 'text-[#15803D] dark:text-[#4ADE80]',
        border: 'border-[#16A34A]/30',
        Icon: CheckCircle2,
      };
    }
    if (val <= 100) {
      return {
        bg: 'bg-[#84CC16]/15 dark:bg-[#84CC16]/20',
        text: 'text-[#4D7C0F] dark:text-[#BEF264]',
        border: 'border-[#84CC16]/35',
        Icon: CheckCircle2,
      };
    }
    if (val <= 200) {
      return {
        bg: 'bg-[#EAB308]/15 dark:bg-[#EAB308]/20',
        text: 'text-[#A16207] dark:text-[#FDE047]',
        border: 'border-[#EAB308]/40',
        Icon: AlertCircle,
      };
    }
    if (val <= 300) {
      return {
        bg: 'bg-[#F97316]/15 dark:bg-[#F97316]/20',
        text: 'text-[#C2410C] dark:text-[#FDBA74]',
        border: 'border-[#F97316]/40',
        Icon: AlertTriangle,
      };
    }
    if (val <= 400) {
      return {
        bg: 'bg-[#DC2626]/12 dark:bg-[#DC2626]/20',
        text: 'text-[#B91C1C] dark:text-[#FCA5A5]',
        border: 'border-[#DC2626]/35',
        Icon: ShieldAlert,
      };
    }
    return {
      bg: 'bg-[#7F1D1D] text-white',
      text: 'text-white',
      border: 'border-[#7F1D1D]',
      Icon: ShieldAlert,
    };
  };

  const { bg, text, border, Icon } = getSemanticStyle(aqi);

  const sizeClasses = {
    sm: 'text-xs px-2.5 py-1 font-semibold',
    md: 'text-xs px-3 py-1.5 font-bold',
    lg: 'text-sm px-3.5 py-1.5 font-bold',
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border ${bg} ${text} ${border} ${sizeClasses} whitespace-nowrap shrink-0 tabular-nums`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span className="font-mono">AQI {aqi !== null ? aqi : 'N/A'}</span>
      {showCategory && (
        <>
          <span aria-hidden="true" className="opacity-50">
            ·
          </span>
          <span className="font-semibold">{category}</span>
        </>
      )}
    </span>
  );
};

