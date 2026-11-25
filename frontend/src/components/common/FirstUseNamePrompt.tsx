import React, { useState, useEffect } from 'react';
import { Sparkles, X, Check, Shield } from 'lucide-react';
import {
  loadPreferredName,
  savePreferredName,
  hasNamePromptBeenDismissed,
  setNamePromptDismissed,
  validatePreferredName
} from '../../services/storage';
import { Language } from '../../types';
import { translations } from '../../i18n/translations';

interface FirstUseNamePromptProps {
  language: Language;
  onNameSaved?: (name: string) => void;
}

export const FirstUseNamePrompt: React.FC<FirstUseNamePromptProps> = ({
  language,
  onNameSaved,
}) => {
  const t = translations[language];
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [inputName, setInputName] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const existingName = loadPreferredName();
    const dismissed = hasNamePromptBeenDismissed();
    if (!existingName && !dismissed) {
      setIsVisible(true);
    }
  }, []);

  if (!isVisible) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const { valid, sanitized, error } = validatePreferredName(inputName);
    if (!valid) {
      setErrorMsg(error || 'Please enter a valid name (1-30 letters).');
      return;
    }

    savePreferredName(sanitized);
    setNamePromptDismissed(true);
    setIsVisible(false);
    onNameSaved?.(sanitized);
  };

  const handleSkip = () => {
    setNamePromptDismissed(true);
    setIsVisible(false);
  };

  return (
    <div className="bg-gradient-to-r from-emerald-950/60 via-[#0F1E36] to-slate-900 border border-emerald-500/40 rounded-2xl p-4 sm:p-5 shadow-lg animate-fadeIn">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0 mt-0.5">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{t.greetings.promptTitle}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                Optional
              </span>
            </h3>
            <p className="text-xs text-slate-300">
              {t.greetings.promptSubtitle}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <div className="relative">
            <input
              type="text"
              value={inputName}
              onChange={(e) => {
                setInputName(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={t.greetings.namePlaceholder}
              maxLength={30}
              className="bg-slate-900/90 border border-slate-700 focus:border-emerald-500 rounded-xl px-3.5 py-1.5 text-xs text-white placeholder-slate-500 outline-none w-44 transition"
            />
          </div>

          <button
            type="submit"
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition shadow-md flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{t.greetings.saveName}</span>
          </button>

          <button
            type="button"
            onClick={handleSkip}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs font-medium transition"
          >
            {t.greetings.skip}
          </button>
        </form>
      </div>

      {errorMsg && (
        <div className="text-[11px] text-rose-400 mt-2 pl-10 font-medium">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
