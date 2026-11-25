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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="greeting-settings-title"
    >
      <div className="bg-[#0F1E36] border border-slate-700/80 rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl space-y-6 relative overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 id="greeting-settings-title" className="text-base font-bold text-white">
                {t.greetings.settingsTitle}
              </h2>
              <p className="text-xs text-slate-400">
                {t.greetings.settingsSubtitle}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback alert */}
        {feedbackMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border flex items-center justify-between ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : feedbackMsg.type === 'error'
                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                : 'bg-slate-800 text-slate-300 border-slate-700'
            }`}
          >
            <span>{feedbackMsg.text}</span>
            <button
              onClick={() => setFeedbackMsg(null)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="space-y-5 text-xs">
          {/* Preferred Name Section */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <User className="w-4 h-4 text-emerald-400" />
                <span>{t.greetings.preferredName}</span>
              </span>
              {preferredName ? (
                <span className="text-[11px] text-emerald-400 font-mono bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Active: {preferredName}
                </span>
              ) : (
                <span className="text-[11px] text-slate-500 italic">
                  Not set (Neutral)
                </span>
              )}
            </div>

            <form onSubmit={handleSaveName} className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t.greetings.namePlaceholder}
                maxLength={30}
                className="bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 outline-none flex-1 transition"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold transition shadow-md flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              {preferredName && (
                <button
                  type="button"
                  onClick={handleDeleteName}
                  title={t.greetings.deleteName}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-slate-700 hover:border-rose-500/30 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>

          {/* Toggle Voice Greetings */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
            <div className="space-y-0.5 max-w-[80%]">
              <span className="font-bold text-white block">
                {t.greetings.enableGreetings}
              </span>
              <p className="text-[11px] text-slate-400 leading-snug">
                {t.greetings.enableSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleGreetings}
              className={`p-1 rounded-xl transition ${
                greetingsEnabled ? 'text-emerald-400' : 'text-slate-600'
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
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <span className="font-bold text-slate-300 block">{t.greetings.languageSelect}</span>
              <div className="flex gap-1.5">
                {(['auto', 'en', 'hi'] as const).map((langOpt) => (
                  <button
                    key={langOpt}
                    type="button"
                    onClick={() => handleLanguageChange(langOpt)}
                    className={`flex-1 py-1.5 rounded-xl text-xs font-semibold transition ${
                      selectedLang === langOpt
                        ? 'bg-emerald-500 text-white shadow'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {langOpt === 'auto' ? 'Auto' : langOpt === 'en' ? 'EN' : 'HI'}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-300 flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{t.greetings.volume}</span>
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  {Math.round(volume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-full accent-emerald-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Test & Preview & Session Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handlePreviewGreeting}
              disabled={isPlayingPreview}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-400 font-semibold text-xs transition border border-slate-700 flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isPlayingPreview ? 'Speaking...' : t.greetings.previewBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleResetSession}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-medium text-xs transition border border-slate-700 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.greetings.resetSession}</span>
            </button>
          </div>

          {/* IST Schedule & Privacy Note */}
          <div className="bg-slate-950/70 rounded-2xl p-3.5 border border-slate-800/80 space-y-2 text-[11px] text-slate-400">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{t.greetings.scheduleNote}</span>
            </div>
            <div className="flex items-start gap-2 pt-1 border-t border-slate-800/60">
              <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{t.greetings.privacyAssurance}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
