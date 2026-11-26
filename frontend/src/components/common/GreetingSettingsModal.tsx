import React, { useState, useEffect } from 'react';
import {
  X,
  Volume2,
  Clock,
  User,
  Shield,
  Trash2,
  Check,
  Play,
  RotateCcw,
  Sparkles,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import {
  loadPreferredName,
  savePreferredName,
  deletePreferredName,
  validatePreferredName,
  loadGreetingsEnabled,
  saveGreetingsEnabled,
  loadGreetingLanguage,
  saveGreetingLanguage,
  loadGreetingVolume,
  saveGreetingVolume,
  resetSessionGreeting
} from '../../services/storage';
import { generateClientGreeting } from '../../services/greeting';
import { speechEngine } from '../../services/speech';
import { Language } from '../../types';
import { translations } from '../../i18n/translations';

interface GreetingSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
}

export const GreetingSettingsModal: React.FC<GreetingSettingsModalProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  const t = translations[language];

  const [preferredName, setPreferredName] = useState<string>('');
  const [nameInput, setNameInput] = useState<string>('');
  const [greetingsEnabled, setGreetingsEnabled] = useState<boolean>(true);
  const [selectedLang, setSelectedLang] = useState<'auto' | 'en' | 'hi'>('auto');
  const [volume, setVolume] = useState<number>(1.0);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isPlayingPreview, setIsPlayingPreview] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      const savedName = loadPreferredName();
      setPreferredName(savedName);
      setNameInput(savedName);
      setGreetingsEnabled(loadGreetingsEnabled());
      setSelectedLang(loadGreetingLanguage());
      const vol = loadGreetingVolume();
      setVolume(vol);
      speechEngine.setVolume(vol);
      setFeedbackMsg(null);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      handleDeleteName();
      return;
    }
    const { valid, sanitized, error } = validatePreferredName(nameInput);
    if (!valid) {
      setFeedbackMsg({ type: 'error', text: error || 'Please enter a valid name (1-30 letters).' });
      return;
    }
    savePreferredName(sanitized);
    setPreferredName(sanitized);
    setFeedbackMsg({ type: 'success', text: `Name saved as "${sanitized}".` });
  };

  const handleDeleteName = () => {
    deletePreferredName();
    setPreferredName('');
    setNameInput('');
    setFeedbackMsg({ type: 'info', text: t.greetings.nameDeleted });
  };

  const handleToggleGreetings = () => {
    const nextVal = !greetingsEnabled;
    setGreetingsEnabled(nextVal);
    saveGreetingsEnabled(nextVal);
  };

  const handleLanguageChange = (lang: 'auto' | 'en' | 'hi') => {
    setSelectedLang(lang);
    saveGreetingLanguage(lang);
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    saveGreetingVolume(newVol);
    speechEngine.setVolume(newVol);
  };

  const handlePreviewGreeting = () => {
    const previewLang = selectedLang === 'auto' ? language : selectedLang;
    const greeting = generateClientGreeting(preferredName);
    const spokenText = previewLang === 'hi' ? greeting.spoken_text_hi : greeting.spoken_text;

    setIsPlayingPreview(true);
    speechEngine.speak(
      spokenText,
      previewLang,
      () => setIsPlayingPreview(true),
      () => setIsPlayingPreview(false)
    );
  };

  const handleResetSession = () => {
    resetSessionGreeting();
    setFeedbackMsg({ type: 'success', text: t.greetings.sessionResetNotice });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="greeting-settings-title"
    >
      <div className="bg-surface border border-token rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-6 relative overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-token pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl ui-badge-good">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="greeting-settings-title" className="text-base font-bold text-ink">
                {t.greetings.settingsTitle}
              </h2>
              <p className="text-xs text-ink-secondary">
                {t.greetings.settingsSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-surface-secondary text-ink-secondary hover:text-ink hover:bg-surface-hover border border-token transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback alert */}
        {feedbackMsg && (
          <div
            role="status"
            className={`p-3 rounded-xl text-xs font-medium flex items-center justify-between gap-2 ${
              feedbackMsg.type === 'success'
                ? 'ui-badge-good'
                : feedbackMsg.type === 'error'
                ? 'ui-badge-danger'
                : 'ui-badge-neutral'
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              aria-label="Dismiss notification"
              className="text-current opacity-80 hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="space-y-5 text-xs">
          {/* Preferred Name Section */}
          <div className="ui-card-secondary space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="greeting-preferred-name" className="font-bold text-ink flex items-center gap-1.5">
                <User className="w-4 h-4 text-brand" />
                <span>{t.greetings.preferredName}</span>
              </label>
              {preferredName ? (
                <span className="ui-badge-good text-[11px] font-mono px-2.5 py-0.5 rounded-full">
                  Active: {preferredName}
                </span>
              ) : (
                <span className="text-[11px] text-ink-secondary italic">
                  Not set (Neutral)
                </span>
              )}
            </div>

            <form onSubmit={handleSaveName} className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                id="greeting-preferred-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t.greetings.namePlaceholder}
                maxLength={30}
                className="ui-input text-xs flex-1 min-w-0"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="ui-btn-primary text-xs px-3.5 py-2"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save</span>
                </button>
                {preferredName && (
                  <button
                    type="button"
                    onClick={handleDeleteName}
                    title={t.greetings.deleteName}
                    aria-label={t.greetings.deleteName}
                    className="p-2 rounded-xl bg-surface hover:bg-surface-hover text-[var(--status-danger-fg)] border border-token transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Toggle Voice Greetings */}
          <div className="ui-card-secondary flex items-center justify-between gap-3">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="font-bold text-ink block">
                {t.greetings.enableGreetings}
              </span>
              <p className="text-xs text-ink-secondary leading-snug">
                {t.greetings.enableSubtitle}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={greetingsEnabled}
              aria-label={t.greetings.enableGreetings}
              onClick={handleToggleGreetings}
              className={`p-1 rounded-xl transition ${
                greetingsEnabled ? 'text-brand' : 'text-ink-muted'
              }`}
            >
              {greetingsEnabled ? (
                <ToggleRight className="w-8 h-8" />
              ) : (
                <ToggleLeft className="w-8 h-8" />
              )}
            </button>
          </div>

          {/* Language Selection & Volume */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Language */}
            <div className="ui-card-secondary space-y-2">
              <span className="font-bold text-ink block">{t.greetings.languageSelect}</span>
              <div className="flex gap-1.5">
                {(['auto', 'en', 'hi'] as const).map((langOpt) => (
                  <button
                    key={langOpt}
                    type="button"
                    aria-pressed={selectedLang === langOpt}
                    onClick={() => handleLanguageChange(langOpt)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition border ${
                      selectedLang === langOpt
                        ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                        : 'bg-surface text-ink border-token hover:bg-surface-hover'
                    }`}
                  >
                    {langOpt === 'auto' ? 'Auto' : langOpt === 'en' ? 'EN' : 'HI'}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume */}
            <div className="ui-card-secondary space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="greeting-volume-range" className="font-bold text-ink flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-brand" />
                  <span>{t.greetings.volume}</span>
                </label>
                <span className="text-xs font-mono text-ink-secondary">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <input
                id="greeting-volume-range"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-full accent-[var(--brand-primary)] cursor-pointer"
              />
            </div>
          </div>

          {/* Test & Preview & Session Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handlePreviewGreeting}
              disabled={isPlayingPreview}
              className="ui-btn-secondary text-xs text-brand"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isPlayingPreview ? 'Speaking...' : t.greetings.previewBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleResetSession}
              className="ui-btn-secondary text-xs"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.greetings.resetSession}</span>
            </button>
          </div>

          {/* IST Schedule & Privacy Note */}
          <div className="bg-surface-secondary rounded-2xl p-3.5 border border-token space-y-2 text-xs text-ink-secondary">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[var(--status-warn-fg)] shrink-0 mt-0.5" />
              <span>{t.greetings.scheduleNote}</span>
            </div>
            <div className="flex items-start gap-2 pt-1.5 border-t border-token">
              <Shield className="w-4 h-4 text-brand shrink-0 mt-0.5" />
              <span>{t.greetings.privacyAssurance}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
