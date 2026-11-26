import React, { useState, useRef, useEffect } from 'react';
import { X, Palette, Image as ImageIcon, Sliders, Check, RotateCcw, Eye, Sun, Moon, Monitor, Trees } from 'lucide-react';
import { translations } from '../../i18n/translations';
import { Language, ThemeConfig, ThemeMode, AccentColor } from '../../types';
import { defaultThemeConfig, loadThemeConfig, saveThemeConfig, resetThemeConfig } from '../../services/storage';

interface ThemeAppearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onThemeUpdated: (config: ThemeConfig) => void;
}

export const ThemeAppearanceModal: React.FC<ThemeAppearanceModalProps> = ({
  isOpen,
  onClose,
  language,
  onThemeUpdated,
}) => {
  const t = translations[language].theme;
  const [config, setConfig] = useState<ThemeConfig>(loadThemeConfig());
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setConfig(loadThemeConfig());
      setErrorMessage(null);
      setSuccessNotice(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleModeChange = (mode: ThemeMode) => {
    const updated = { ...config, mode };
    setConfig(updated);
    onThemeUpdated(updated);
  };

  const handleAccentChange = (accent: AccentColor) => {
    const updated = { ...config, accent };
    setConfig(updated);
    onThemeUpdated(updated);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage(t.validationError);
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setErrorMessage(t.validationError);
      return;
    }

    setErrorMessage(null);

    // Read and compress image onto canvas to avoid quota issues
    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new Image();
      img.onload = () => {
        const MAX_WIDTH = 1920;
        const MAX_HEIGHT = 1080;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width = Math.round((width * MAX_HEIGHT) / height);
            height = MAX_HEIGHT;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
          const updated = { ...config, customBgDataUrl: compressedDataUrl };
          setConfig(updated);
          onThemeUpdated(updated);
        }
      };
      img.src = readerEvent.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveBackground = () => {
    const updated = { ...config, customBgDataUrl: null };
    setConfig(updated);
    if (fileInputRef.current) fileInputRef.current.value = '';
    onThemeUpdated(updated);
  };

  const handleOpacityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const opacity = parseFloat(e.target.value);
    const updated = { ...config, bgOpacity: opacity };
    setConfig(updated);
    onThemeUpdated(updated);
  };

  const handleBlurChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const blur = parseInt(e.target.value, 10);
    const updated = { ...config, bgBlur: blur };
    setConfig(updated);
    onThemeUpdated(updated);
  };

  const handleContrastToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const highContrast = e.target.checked;
    const updated = { ...config, highContrast };
    setConfig(updated);
    onThemeUpdated(updated);
  };

  const handleSave = () => {
    saveThemeConfig(config);
    setSuccessNotice(true);
    setTimeout(() => {
      setSuccessNotice(false);
      onClose();
    }, 800);
  };

  const handleReset = () => {
    const def = resetThemeConfig();
    setConfig(def);
    onThemeUpdated(def);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const accentColors: { key: AccentColor; name: string; hex: string; ring: string }[] = [
    { key: 'emerald', name: t.accents.emerald, hex: '#10B981', ring: 'ring-emerald-400' },
    { key: 'cyan', name: t.accents.cyan, hex: '#06B6D4', ring: 'ring-cyan-400' },
    { key: 'teal', name: t.accents.teal, hex: '#14B8A6', ring: 'ring-teal-400' },
    { key: 'amber', name: t.accents.amber, hex: '#F59E0B', ring: 'ring-amber-400' },
    { key: 'purple', name: t.accents.purple, hex: '#8B5CF6', ring: 'ring-purple-400' },
  ];

  const modes: { key: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { key: 'dark', label: t.modes.dark, icon: <Moon className="w-4 h-4 text-indigo-400" /> },
    { key: 'light', label: t.modes.light, icon: <Sun className="w-4 h-4 text-amber-400" /> },
    { key: 'system', label: t.modes.system, icon: <Monitor className="w-4 h-4 text-cyan-400" /> },
    { key: 'nature', label: t.modes.nature, icon: <Trees className="w-4 h-4 text-emerald-400" /> },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn"
    >
      <div className="relative w-full max-w-lg bg-surface border border-token rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-token bg-surface-secondary">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl ui-badge-good">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 id="theme-modal-title" className="text-base font-bold text-ink">
                {t.title}
              </h2>
              <p className="text-xs text-ink-secondary">{t.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface-hover transition"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-ink-secondary">
          {errorMessage && (
            <div role="alert" className="p-3 rounded-lg ui-badge-danger text-xs font-medium">
              {errorMessage}
            </div>
          )}

          {successNotice && (
            <div role="status" className="p-3 rounded-lg ui-badge-good text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{t.applied}</span>
            </div>
          )}

          {/* Theme Mode Selector */}
          <div>
            <span className="block text-xs font-bold text-ink uppercase tracking-wider mb-2.5">
              {t.themeMode}
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {modes.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={config.mode === m.key}
                  onClick={() => handleModeChange(m.key)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold transition text-left ${
                    config.mode === m.key
                      ? 'bg-brand text-brand-fg border-transparent shadow-sm'
                      : 'bg-surface-secondary border-token text-ink hover:bg-surface-hover'
                  }`}
                >
                  {m.icon}
                  <span className="truncate">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Accent Color Picker */}
          <div>
            <span className="block text-xs font-bold text-ink uppercase tracking-wider mb-2.5">
              {t.accentColor}
            </span>
            <div className="grid grid-cols-5 gap-2">
              {accentColors.map((acc) => (
                <button
                  key={acc.key}
                  type="button"
                  aria-pressed={config.accent === acc.key}
                  onClick={() => handleAccentChange(acc.key)}
                  title={acc.name}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border transition ${
                    config.accent === acc.key
                      ? 'bg-surface-hover border-brand ring-2 ring-brand/40'
                      : 'bg-surface-secondary border-token hover:bg-surface-hover'
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full shadow-inner mb-1 border border-black/20"
                    style={{ backgroundColor: acc.hex }}
                  />
                  <span className="text-[11px] text-ink font-medium truncate max-w-full">
                    {acc.key}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Custom Background Upload */}
          <div className="p-4 rounded-xl bg-surface-secondary border border-token space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-brand" />
                {t.customBg}
              </span>
              {config.customBgDataUrl && (
                <button
                  type="button"
                  onClick={handleRemoveBackground}
                  className="text-xs font-semibold text-[var(--status-danger-fg)] hover:underline flex items-center gap-1"
                >
                  {t.removeBg}
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              className="hidden"
              id="bg-file-upload"
            />

            {!config.customBgDataUrl ? (
              <label
                htmlFor="bg-file-upload"
                className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-token hover:border-brand rounded-xl cursor-pointer bg-surface hover:bg-surface-hover transition text-center"
              >
                <ImageIcon className="w-8 h-8 text-ink-muted mb-2" />
                <span className="text-xs font-semibold text-ink">{t.uploadPrompt}</span>
                <span className="text-[11px] text-ink-secondary mt-1">PNG, JPG, WebP up to 4MB (saved locally)</span>
              </label>
            ) : (
              <div className="relative rounded-xl overflow-hidden border border-token h-28 flex items-center justify-center bg-surface">
                <img
                  src={config.customBgDataUrl}
                  alt="Custom wallpaper preview"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{
                    filter: `blur(${config.bgBlur}px)`,
                    opacity: config.bgOpacity,
                  }}
                />
                <div className="relative z-10 bg-surface border border-token px-3 py-1 rounded-full text-xs text-ink font-medium flex items-center gap-1.5 shadow-sm">
                  <Eye className="w-3.5 h-3.5 text-brand" />
                  <span>Wallpaper Live Preview</span>
                </div>
              </div>
            )}

            {/* Sliders for Opacity and Blur */}
            {config.customBgDataUrl && (
              <div className="space-y-3 pt-2">
                <div>
                  <div className="flex justify-between text-xs text-ink-secondary mb-1">
                    <label htmlFor="bg-opacity-range" className="font-medium text-ink">{t.opacity}</label>
                    <span className="text-brand font-mono font-semibold">{Math.round(config.bgOpacity * 100)}%</span>
                  </div>
                  <input
                    id="bg-opacity-range"
                    type="range"
                    min="0.05"
                    max="1.0"
                    step="0.05"
                    value={config.bgOpacity}
                    onChange={handleOpacityChange}
                    className="w-full accent-[var(--brand-primary)] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-ink-secondary mb-1">
                    <label htmlFor="bg-blur-range" className="font-medium text-ink">{t.blur}</label>
                    <span className="text-brand font-mono font-semibold">{config.bgBlur}px</span>
                  </div>
                  <input
                    id="bg-blur-range"
                    type="range"
                    min="0"
                    max="20"
                    step="1"
                    value={config.bgBlur}
                    onChange={handleBlurChange}
                    className="w-full accent-[var(--brand-primary)] cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>

          {/* High Text Contrast Mode */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-secondary border border-token">
            <div>
              <label htmlFor="high-contrast-toggle" className="text-xs font-bold text-ink block cursor-pointer">
                {t.highContrast}
              </label>
              <span className="text-xs text-ink-secondary">{t.highContrastDesc}</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                id="high-contrast-toggle"
                type="checkbox"
                checked={config.highContrast}
                onChange={handleContrastToggle}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-surface-hover border border-token peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-token after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand"></div>
            </label>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3.5 border-t border-token bg-surface-secondary">
          <button
            type="button"
            onClick={handleReset}
            className="ui-btn-secondary text-xs px-3 py-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.resetTheme}</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="ui-btn-secondary text-xs px-3.5 py-1.5"
            >
              {translations[language].common.close}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="ui-btn-primary text-xs px-4 py-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{t.saveChanges}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
