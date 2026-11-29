import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { BeforeAfterImpactComparison, Language } from '../../types';
import { AlertTriangle, TrendingDown, Calculator, Info, CheckCircle2 } from 'lucide-react';

interface RoutineComparisonCardProps {
  impact: BeforeAfterImpactComparison;
  language: Language;
  cleanestWindow?: string;
}

export const RoutineComparisonCard: React.FC<RoutineComparisonCardProps> = ({
  impact,
  language,
  cleanestWindow,
}) => {
  const isHi = language === 'hi';

  if (impact.calculation_status === 'INSUFFICIENT_DATA') {
    return (
      <div className="bg-[#131D36] border border-amber-500/35 rounded-2xl p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-500/15 text-amber-300 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-white">
                {isHi ? 'पहले और बाद का प्रभाव सिम्युलेटर' : 'Before-and-After Exposure Impact Simulator'}
              </h3>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-500/30">
                {isHi ? 'अपर्याप्त डेटा' : 'Insufficient Verified Data'}
              </span>
            </div>
            <p className="text-sm text-amber-100/90 mt-1.5 leading-relaxed">
              {impact.insufficient_data_reason}
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-400 bg-[#0B132B] border border-slate-800 rounded-xl p-3 flex items-start gap-2">
          <Calculator className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-300">{isHi ? 'दस्तावेजी सूत्र: ' : 'Documented Formula: '}</span>
            {impact.formula_used}
            <div className="mt-1 text-slate-400">{impact.limitations}</div>
          </div>
        </div>
      </div>
    );
  }

  const chartData = impact.activities.map((a) => ({
    name: a.label.replace(/\s*\([^)]*\)/g, '').slice(0, 22),
    Current: a.current_exposure,
    Recommended: a.recommended_exposure,
  }));

  const deltaPct = impact.delta_percent ?? 0;
  const deltaAbs = impact.delta_ug_h_m3 ?? 0;
  const basisLabel =
    impact.data_basis === 'LIVE_HOURLY_FORECAST_PM25'
      ? isHi
        ? 'लाइव घंटेवार PM2.5 पूर्वानुमान पर आधारित'
        : 'Computed from Live Hourly Forecast PM2.5'
      : isHi
      ? 'वर्तमान मॉडल्ड PM2.5 और प्रमाणित सुरक्षा कारकों पर आधारित'
      : 'Computed from Current Modelled PM2.5 & Mitigation Factors';

  return (
    <div className="bg-[#131D36] border border-slate-800 rounded-2xl p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <TrendingDown className="w-4 h-4" />
            <span>{isHi ? 'पहले बनाम बाद का एक्सपोज़र सिम्युलेटर' : 'Before-and-After Exposure Impact Simulator'}</span>
          </div>
          <h3 className="text-lg font-bold text-white mt-0.5">
            {isHi ? 'दैनिक PM2.5 एक्सपोज़र तुलना (AirSafe मॉडल)' : 'Daily PM2.5 Exposure Comparison (AirSafe Model)'}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-lg bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 self-start sm:self-auto">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {basisLabel}
        </span>
      </div>

      {/* 3 Metric KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#0B132B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">
            {isHi ? 'वर्तमान दिनचर्या एक्सपोज़र' : 'Current Routine Exposure'}
          </div>
          <div className="text-2xl font-extrabold text-rose-300 mt-1 tabular-nums">
            {impact.current_daily_exposure_ug_h_m3?.toFixed(1)}
            <span className="text-xs font-medium text-slate-400 ml-1">µg·h/m³</span>
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {isHi ? 'बिना समय/मास्क बदलाव के' : 'Activity-adjusted baseline'}
          </div>
        </div>

        <div className="bg-[#0B132B] border border-emerald-500/30 rounded-xl p-4">
          <div className="text-xs text-slate-400">
            {isHi ? 'अनुशंसित दिनचर्या एक्सपोज़र' : 'Recommended Routine Exposure'}
          </div>
          <div className="text-2xl font-extrabold text-emerald-300 mt-1 tabular-nums">
            {impact.recommended_daily_exposure_ug_h_m3?.toFixed(1)}
            <span className="text-xs font-medium text-slate-400 ml-1">µg·h/m³</span>
          </div>
          <div className="text-[11px] text-emerald-300/80 mt-1">
            {cleanestWindow
              ? `${isHi ? 'स्वच्छ समय: ' : 'Clean window: '}${cleanestWindow}`
              : isHi
              ? 'समय बदलाव व सुरक्षा के साथ'
              : 'With timing & protection shifts'}
          </div>
        </div>

        <div className="bg-emerald-950/30 border border-emerald-500/40 rounded-xl p-4">
          <div className="text-xs text-emerald-200/80">
            {isHi ? 'अनुमानित एक्सपोज़र में कमी' : 'Modeled Exposure Reduction'}
          </div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-1 tabular-nums">
            {deltaPct > 0 ? `-${deltaPct.toFixed(1)}%` : `${deltaPct.toFixed(1)}%`}
          </div>
          <div className="text-[11px] text-emerald-200/80 mt-1 tabular-nums">
            {deltaAbs > 0 ? `-${deltaAbs.toFixed(1)}` : deltaAbs.toFixed(1)} µg·h/m³{' '}
            {isHi ? 'दैनिक बचत' : 'daily avoided indicator'}
          </div>
        </div>
      </div>

      {/* Grouped Bar Chart */}
      {chartData.length > 0 && (
        <div className="bg-[#0B132B] border border-slate-800 rounded-xl p-4">
          <div className="text-xs font-semibold text-slate-300 mb-3">
            {isHi ? 'गतिविधि के अनुसार तुलना (µg·h/m³)' : 'Activity-by-Activity Exposure Indicator (µg·h/m³)'}
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0E172E',
                    borderColor: '#334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="Current"
                  name={isHi ? 'वर्तमान दिनचर्या' : 'Current Routine'}
                  fill="#f43f5e"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Recommended"
                  name={isHi ? 'अनुशंसित दिनचर्या' : 'Recommended Routine'}
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Formula & Limitations Disclosure */}
      <div className="bg-[#0B132B] border border-slate-800 rounded-xl p-3.5 text-xs text-slate-300 space-y-1.5">
        <div className="flex items-start gap-2">
          <Calculator className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-white">{isHi ? 'प्रयुक्त सूत्र: ' : 'Formula Applied: '}</span>
            <code className="text-cyan-200 font-mono text-[11px]">{impact.formula_used}</code>
          </div>
        </div>
        <div className="flex items-start gap-2 text-slate-400">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <p>{impact.limitations}</p>
        </div>
      </div>
    </div>
  );
};
