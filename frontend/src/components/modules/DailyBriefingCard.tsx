import React, { useState, useEffect } from 'react';
import {
  Volume2,
  VolumeX,
  Sparkles,
  Sun,
  ShieldAlert,
  Clock,
  Home,
  Leaf,
  Activity,
  CheckCircle2
} from 'lucide-react';
import { Language, DailyBriefingData } from '../../types';
import { fetchDailyBriefing } from '../../services/api';
import { speechEngine } from '../../services/speech';
import { translations } from '../../i18n/translations';

interface DailyBriefingCardProps {
  city: string;
  language: Language;
}

export const DailyBriefingCard: React.FC<DailyBriefingCardProps> = ({ city, language }) => {
  const t = translations[language];
  const [briefing, setBriefing] = useState<DailyBriefingData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  useEffect(() => {
    loadBriefing();
  }, [city, language]);

  const loadBriefing = async () => {
    setIsLoading(true);
    try {
      const data = await fetchDailyBriefing(city, language);
      setBriefing(data);
    } catch (err) {
      console.warn('Failed to load briefing', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAudio = () => {
    if (!briefing) return;

    if (isPlaying) {
      speechEngine.stopSpeaking();
      setIsPlaying(false);
    } else {
      const textToSpeak = language === 'hi' ? briefing.spoken_briefing_hi : briefing.spoken_briefing_en;
      setIsPlaying(true);
      speechEngine.speak(
        textToSpeak,
        language,
        () => setIsPlaying(true),
        () => setIsPlaying(false)
      );
    }
  };

  return (
    <div className="relative overflow-hidden ui-card p-6 sm:p-8 shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-token">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span className="ui-badge-good px-2.5 py-0.5 rounded-full text-xs font-semibold tracking-wider uppercase flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              {language === 'hi' ? 'दैनिक ब्रीफिंग' : 'AI Daily Briefing'}
            </span>
            <span className="text-xs text-ink-secondary font-medium">
              {city} • {language === 'hi' ? '6-बिंदु विश्लेषण' : '6-Point Action Plan'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-ink tracking-tight">
            {t.dailyBriefing.title}
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-0.5">
            {t.dailyBriefing.subtitle}
          </p>
        </div>

        {/* Audio Listen Button */}
        <button
          type="button"
          onClick={handlePlayAudio}
          disabled={isLoading || !briefing}
          className={`flex items-center justify-center gap-2.5 px-5 py-3 rounded-full font-bold text-sm shadow-md transition-all duration-300 shrink-0 ${
            isPlaying
              ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
              : 'ui-btn-primary rounded-full'
          }`}
        >
          {isPlaying ? (
            <>
              <VolumeX className="w-4 h-4" />
              <span>{t.dailyBriefing.stopAudio}</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4" />
              <span>{t.dailyBriefing.playAudio}</span>
            </>
          )}
        </button>
      </div>

      {/* 6 Structured Components Grid */}
      {isLoading ? (
        <div className="py-12 text-center text-ink-secondary text-sm flex items-center justify-center gap-3">
          <div className="animate-spin rounded-full h-5 w-5 border-2 border-brand border-t-transparent" />
          <span>{t.dailyBriefing.loading}</span>
        </div>
      ) : briefing ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-6">
          {/* 1. Current Conditions */}
          <div className="ui-card-secondary transition-colors">
            <div className="flex items-center gap-2 text-brand mb-2 font-semibold text-xs uppercase tracking-wider">
              <Activity className="w-4 h-4 shrink-0" />
              <span>{t.dailyBriefing.conditions}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {briefing.components.current_conditions}
            </p>
          </div>

          {/* 2. Dominant Pollutant */}
          <div className="ui-card-secondary transition-colors">
            <div className="flex items-center gap-2 text-[var(--status-warn-fg)] mb-2 font-semibold text-xs uppercase tracking-wider">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{t.dailyBriefing.pollutant}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {briefing.components.dominant_pollutant_concern}
            </p>
          </div>

          {/* 3. Outdoor Window */}
          <div className="ui-card-secondary transition-colors">
            <div className="flex items-center gap-2 text-[var(--status-info-fg)] mb-2 font-semibold text-xs uppercase tracking-wider">
              <Clock className="w-4 h-4 shrink-0" />
              <span>{t.dailyBriefing.outdoorWindow}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {briefing.components.outdoor_activity_window}
            </p>
          </div>

          {/* 4. Family Precautions */}
          <div className="ui-card-secondary transition-colors">
            <div className="flex items-center gap-2 text-brand mb-2 font-semibold text-xs uppercase tracking-wider">
              <Sun className="w-4 h-4 shrink-0" />
              <span>{t.dailyBriefing.familyPrecautions}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {briefing.components.family_precautions}
            </p>
          </div>

          {/* 5. Indoor Ventilation */}
          <div className="ui-card-secondary transition-colors">
            <div className="flex items-center gap-2 text-[var(--status-info-fg)] mb-2 font-semibold text-xs uppercase tracking-wider">
              <Home className="w-4 h-4 shrink-0" />
              <span>{t.dailyBriefing.ventilation}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {briefing.components.indoor_ventilation_guidance}
            </p>
          </div>

          {/* 6. Sustainable Action */}
          <div className="ui-card-secondary transition-colors">
            <div className="flex items-center gap-2 text-[var(--status-good-fg)] mb-2 font-semibold text-xs uppercase tracking-wider">
              <Leaf className="w-4 h-4 shrink-0" />
              <span>{t.dailyBriefing.greenAction}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {briefing.components.sustainable_action}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
};
