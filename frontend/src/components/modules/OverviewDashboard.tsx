import React from 'react';
import {
  Wind,
  Shield,
  Home,
  Calendar,
  Leaf,
  Bot,
  Users,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  MapPin,
  TrendingUp
} from 'lucide-react';
import { AqiBadge } from '../common/AqiBadge';
import { DailyBriefingCard } from './DailyBriefingCard';
import { WeatherIntelligenceCard } from './WeatherIntelligenceCard';
import { FirstUseNamePrompt } from '../common/FirstUseNamePrompt';
import { AirQualityCurrentResponse, Language, NavTab } from '../../types';
import { translations } from '../../i18n/translations';

interface OverviewDashboardProps {
  currentData: AirQualityCurrentResponse | null;
  language: Language;
  onNavigateTab: (tab: NavTab) => void;
  onOpenVoice: () => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  currentData,
  language,
  onNavigateTab,
  onOpenVoice,
}) => {
  const t = translations[language];
  const aqi = currentData?.aqi ?? null;
  const category = currentData?.category || (currentData?.status === 'unavailable' ? 'Unavailable' : 'Data Unavailable');

  const quickActions = [
    {
      title: language === 'hi' ? 'वायु आसूचना एवं पूर्वानुमान' : 'Live Air Intelligence',
      desc: language === 'hi' ? 'विस्तृत 6 प्रदूषक एवं सीपीसीबी सब-इंडेक्स' : 'Multi-pollutant breakdown & CPCB sub-indices',
      tab: 'air-intelligence' as NavTab,
      icon: Wind,
      color: 'text-emerald-400',
    },
    {
      title: language === 'hi' ? 'परिवार सुरक्षा योजना' : 'Family Defense Plan',
      desc: language === 'hi' ? 'बच्चों, बुजुर्गों एवं अस्थमा रोगियों की सुरक्षा' : 'Shield infants, asthmatics & seniors',
      tab: 'family-planner' as NavTab,
      icon: Shield,
      color: 'text-cyan-400',
    },
    {
      title: language === 'hi' ? 'इनडोर वायु गुणवत्ता' : 'Indoor Air Audit',
      desc: language === 'hi' ? 'कमरे के अनुसार बजट आधारित समाधान' : 'Room-by-room audit under ₹1,000 budget',
      tab: 'indoor-air' as NavTab,
      icon: Home,
      color: 'text-amber-400',
    },
    {
      title: language === 'hi' ? 'दैनिक दिनचर्या अनुकूलक' : 'Daily Routine Optimizer',
      desc: language === 'hi' ? 'धुंध से बचने के लिए समय सारणी' : 'Safe exercise & commute windows',
      tab: 'daily-routine' as NavTab,
      icon: Calendar,
      color: 'text-emerald-400',
    },
    {
      title: language === 'hi' ? 'हरित प्रभाव सिम्युलेटर' : 'Green Impact Simulator',
      desc: language === 'hi' ? 'कार्बन कटौती एवं ईंधन आर्थिक बचत' : 'Calculate avoided CO2e & fuel savings',
      tab: 'green-impact' as NavTab,
      icon: Leaf,
      color: 'text-lime-400',
    },
    {
      title: language === 'hi' ? 'प्राणवीरा एआई कोपायलट' : 'PRANVYRA AI Copilot',
      desc: language === 'hi' ? 'गूगल जेमिनी फ्लैश द्वारा संचालित संवाद' : 'Conversational intelligence with live tools',
      tab: 'ai-copilot' as NavTab,
      icon: Bot,
      color: 'text-purple-400',
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Optional First-Use Personalization Greeting Banner */}
      <FirstUseNamePrompt language={language} />

      {/* Welcome & Live Air Status Hero */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0F1E36] via-[#14284B] to-[#0B132B] border border-slate-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-widest">
              <MapPin className="w-4 h-4" />
              <span>{currentData?.location.name || 'Bhubaneswar'}, {currentData?.location.state || 'India'}</span>
              <span className="text-slate-500">•</span>
              <span className="text-slate-300">Live Environmental Status</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-black text-white font-['Plus_Jakarta_Sans',sans-serif] leading-tight">
              {language === 'hi' ? 'बेहतर सांस लें। समझदारी से जिएं।' : 'Breathe Better. Live Smarter.'}
            </h1>

            <p className="text-sm text-slate-300 leading-relaxed">
              {language === 'hi'
                ? currentData?.advisory_hi || 'वर्तमान वायु गुणवत्ता के अनुसार दैनिक गतिविधियों को योजनाबद्ध करें।'
                : currentData?.advisory_en || 'Plan outdoor and household routines around real atmospheric data.'}
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                onClick={() => onNavigateTab('air-intelligence')}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs tracking-wider transition shadow-lg shadow-emerald-500/20 flex items-center gap-1.5"
              >
                <span>{language === 'hi' ? 'वायु गुणवत्ता देखें' : 'View Full Air Intelligence'}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={onOpenVoice}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs transition border border-slate-700 flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>{language === 'hi' ? 'प्राणवीरा से बोलें' : 'Talk to PRANVYRA'}</span>
              </button>
            </div>
          </div>

          {/* AQI Metric Highlight */}
          <div className="bg-[#0B132B]/80 border border-slate-800 rounded-3xl p-6 flex flex-col items-center justify-center shrink-0 min-w-[200px] shadow-inner text-center">
            <span className="text-xs uppercase tracking-wider font-bold text-slate-400">Current NAQI</span>
            <span className="text-6xl font-black text-white my-1 font-['Plus_Jakarta_Sans',sans-serif]">
              {aqi !== null ? aqi : '--'}
            </span>
            <AqiBadge aqi={aqi} category={category} size="md" />
            <span className="text-[10px] text-slate-400 mt-2 font-mono">
              {aqi !== null ? `Dominant: ${currentData?.dominant_pollutant || '--'}` : (currentData?.provenance || 'Telemetry Unavailable')}
            </span>
          </div>
        </div>
      </div>

      {/* Dedicated Section: My Daily Clean-Air Briefing */}
      <DailyBriefingCard
        city={currentData?.location.name || 'Bhubaneswar'}
        language={language}
      />

      {/* Live Temperature & Weather Intelligence Dashboard Card */}
      <WeatherIntelligenceCard
        city={currentData?.location.name || 'Bhubaneswar'}
        lat={currentData?.location.latitude}
        lon={currentData?.location.longitude}
        language={language}
      />

      {/* Intelligence Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">
            {language === 'hi' ? 'मुख्य मंच मॉड्यूल' : 'Core Intelligence Modules'}
          </h2>
          <span className="text-xs text-slate-400">8 Integrated Services</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((action) => {
            const IconComp = action.icon;
            return (
              <button
                key={action.tab}
                onClick={() => onNavigateTab(action.tab)}
                className="bg-[#0F1E36] border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-5 text-left transition shadow-md group hover:bg-[#122442]"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2.5 rounded-xl bg-slate-900 border border-slate-800 ${action.color}`}>
                    <IconComp className="w-5 h-5" />
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-emerald-400 transition group-hover:translate-x-1" />
                </div>
                <h3 className="text-sm font-bold text-white group-hover:text-emerald-300 transition">
                  {action.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {action.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3 Indian Clean-Air Hygiene Pillars */}
      <div className="bg-[#0F1E36] border border-slate-800 rounded-2xl p-6 shadow-md space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {language === 'hi' ? 'भारतीय घरों के लिए 3 आवश्यक स्वच्छ-वायु नियम' : '3 Essential Clean-Air Rules for Indian Households'}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800 space-y-1">
            <span className="font-bold text-emerald-400 block">1. Wet Mopping Over Dry Sweeping</span>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Dry jhadu resuspends settled toxic PM2.5 back into family breathing zones for 4+ hours. Wet microfiber mopping physically captures particulate matter.
            </p>
          </div>

          <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800 space-y-1">
            <span className="font-bold text-cyan-400 block">2. Afternoon Ventilation Window</span>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Solar heating lifts surface thermal inversion between 12:30 PM and 3:30 PM, making it the safest window for air exchange. Keep windows shut during early morning rush.
            </p>
          </div>

          <div className="bg-slate-900/80 rounded-xl p-4 border border-slate-800 space-y-1">
            <span className="font-bold text-amber-400 block">3. Shield Commuters with N95</span>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Two-wheeler riders and school auto commuters sit directly in diesel exhaust plumes. Cloth handkerchiefs filter &lt;15% of PM2.5; an airtight N95 respirator is essential.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
