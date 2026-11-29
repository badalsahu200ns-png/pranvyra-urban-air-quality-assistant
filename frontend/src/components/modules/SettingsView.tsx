import React from 'react';
import {
  Settings,
  Bell,
  Palette,
  Globe,
  Volume2,
  MessageSquare,
  Trash2,
  Sun,
  Moon,
  Sparkles,
  Monitor,
  User,
} from 'lucide-react';
import {
  AqiAlertConfig,
  AvatarPreference,
  Language,
  ThemeConfig,
  ThemeMode,
} from '../../types';
import { StandingUserAvatar } from '../maps/AvatarIllustrations';

interface SettingsViewProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  alertConfig: AqiAlertConfig;
  onUpdateAlertConfig: (next: AqiAlertConfig) => void;
  themeConfig: ThemeConfig;
  onUpdateThemeConfig: (next: ThemeConfig) => void;
  avatarPreference: AvatarPreference;
  onAvatarPreferenceChange: (pref: AvatarPreference) => void;
  mapLocationConsent: boolean;
  onMapLocationConsentChange: (consented: boolean) => void;
  onOpenThemeModal: () => void;
  onOpenGreetingSettings: () => void;
  onOpenContact: () => void;
  onRequestResetData: () => void;
}

const THEME_OPTIONS: Array<{
  mode: ThemeMode;
  labelEn: string;
  labelHi: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { mode: 'light', labelEn: 'Light (Default)', labelHi: 'लाइट (डिफ़ॉल्ट)', icon: Sun },
  { mode: 'dark', labelEn: 'Dark Teal', labelHi: 'डार्क टील', icon: Moon },
  { mode: 'nature', labelEn: 'Deep Forest', labelHi: 'डीप फ़ॉरेस्ट', icon: Sparkles },
  { mode: 'system', labelEn: 'System', labelHi: 'सिस्टम', icon: Monitor },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  language,
  onLanguageChange,
  alertConfig,
  onUpdateAlertConfig,
  themeConfig,
  onUpdateThemeConfig,
  avatarPreference,
  onAvatarPreferenceChange,
  mapLocationConsent,
  onMapLocationConsentChange,
  onOpenThemeModal,
  onOpenGreetingSettings,
  onOpenContact,
  onRequestResetData,
}) => {
  const isHi = language === 'hi';

  return (
    <div className="space-y-6 animate-fadeIn max-w-4xl">
      {/* Header */}
      <div className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-1">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#164E48] dark:text-[#B8E36A]">
          <Settings className="w-4 h-4" aria-hidden="true" />
          <span>{isHi ? 'प्राथमिकताएं एवं गोपनीयता' : 'Preferences & Privacy'}</span>
        </div>
        <h1 className="text-2xl font-extrabold text-[#172321] dark:text-white tracking-tight">
          {isHi ? 'PRANVYRA सेटिंग्स' : 'PRANVYRA Settings'}
        </h1>
        <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
          {isHi
            ? 'अलर्ट सीमा, थीम, भाषा, वॉइस अभिवादन और स्थानीय ब्राउज़र डेटा प्रबंधित करें।'
            : 'Manage AQI alert thresholds, appearance theme, bilingual preferences, voice greetings, and local-only browser storage.'}
        </p>
      </div>

      {/* Card 1: AQI Threshold Alerts */}
      <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A]">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#172321] dark:text-white">
                {isHi ? 'AQI चेतावनी सीमा एवं पुश सूचना' : 'AQI Alert Threshold & Banner Monitoring'}
              </h2>
              <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
                {isHi
                  ? 'यदि वर्तमान AQI आपकी सीमा से ऊपर जाता है तो हेडर के शीर्ष पर चेतावनी बैनर दिखाई देगा।'
                  : 'Displays a top-of-header alert banner and notification toast when live AQI exceeds your limit.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={alertConfig.enabled}
            onClick={() => onUpdateAlertConfig({ ...alertConfig, enabled: !alertConfig.enabled })}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
              alertConfig.enabled ? 'bg-[#164E48]' : 'bg-[#CBD5CE] dark:bg-[#25403B]'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                alertConfig.enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#E3EAE5] dark:border-[#25403B]">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="settings-aqi-threshold" className="font-semibold text-[#172321] dark:text-white">
              {isHi ? 'चेतावनी सीमा (CPCB NAQI)' : 'Threshold Trigger (CPCB NAQI)'}
            </label>
            <span className="font-mono font-bold text-[#164E48] dark:text-[#B8E36A] tabular-nums">
              &gt; {alertConfig.threshold}
            </span>
          </div>
          <input
            id="settings-aqi-threshold"
            type="range"
            min={50}
            max={400}
            step={10}
            value={alertConfig.threshold}
            onChange={(e) =>
              onUpdateAlertConfig({ ...alertConfig, threshold: Number(e.target.value) })
            }
            className="w-full accent-[#164E48] cursor-pointer"
          />
          <label className="flex items-center gap-2 text-xs text-[#64736F] dark:text-[#A9BCB7] pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={alertConfig.showPushToast}
              onChange={(e) =>
                onUpdateAlertConfig({ ...alertConfig, showPushToast: e.target.checked })
              }
              className="rounded border-[#E3EAE5] accent-[#164E48]"
            />
            <span>
              {isHi
                ? 'सीमा पार होने पर पुश नोटिफिकेशन टोस्ट भी दिखाएं'
                : 'Also display simulated push-notification toast on threshold breach'}
            </span>
          </label>
        </div>
      </section>

      {/* Card 2: Theme & Appearance */}
      <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A]">
              <Palette className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#172321] dark:text-white">
                {isHi ? 'थीम एवं विजुअल मोड' : 'Appearance & Theme Mode'}
              </h2>
              <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
                {isHi
                  ? 'आधिकारिक PRANVYRA लाइट-फर्स्ट पैलेट या डार्क मोड चुनें।'
                  : 'Choose the official PRANVYRA light-first palette or switch to dark mode.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenThemeModal}
            className="px-3 py-1.5 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs font-semibold text-[#164E48] dark:text-[#B8E36A] hover:border-[#247C70] transition"
          >
            {isHi ? 'कस्टम बैकग्राउंड' : 'Advanced Wallpaper'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {THEME_OPTIONS.map((opt) => {
            const IconComp = opt.icon;
            const active = themeConfig.mode === opt.mode;
            return (
              <button
                key={opt.mode}
                type="button"
                onClick={() => onUpdateThemeConfig({ ...themeConfig, mode: opt.mode })}
                className={`p-3 rounded-xl border text-left transition flex items-center gap-2 text-xs font-semibold ${
                  active
                    ? 'bg-[#164E48] border-[#164E48] text-white'
                    : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-[#DCE8E4] hover:border-[#247C70]'
                }`}
              >
                <IconComp
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#B8E36A]' : 'text-[#47716B]'}`}
                  aria-hidden="true"
                />
                <span className="truncate">{isHi ? opt.labelHi : opt.labelEn}</span>
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#64736F] dark:text-[#A9BCB7] pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={themeConfig.highContrast}
            onChange={(e) =>
              onUpdateThemeConfig({ ...themeConfig, highContrast: e.target.checked })
            }
            className="rounded border-[#E3EAE5] accent-[#164E48]"
          />
          <span>{isHi ? 'हाई-कंट्रास्ट एक्सेसिबिलिटी मोड सक्षम करें' : 'Enable High-Contrast Accessibility Boost'}</span>
        </label>
      </section>

      {/* Card 2B: Interactive Map Avatar & Pin Consent */}
      <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] text-[#164E48] dark:text-[#B8E36A]">
            <User className="w-4 h-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#172321] dark:text-white">
              {isHi ? 'मानचित्र उपयोगकर्ता अवतार वरीयता' : 'Interactive Map User Avatar Preference'}
            </h2>
            <p className="text-xs text-[#64736F] dark:text-[#A9BCB7]">
              {isHi
                ? 'मानचित्र पर किसी स्थान पर क्लिक करने पर दिखने वाला खड़ा अवतार चुनें। PRANVYRA कभी भी नाम से लिंग का अनुमान नहीं लगाता।'
                : 'Choose the standing human avatar shown when you click a location on Google Maps. PRANVYRA never infers gender from user names and defaults to Neutral.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {(
            [
              {
                value: 'neutral' as AvatarPreference,
                titleEn: 'Neutral (Default)',
                titleHi: 'तटस्थ (डिफ़ॉल्ट)',
                descEn: 'Used automatically when unspecified',
                descHi: 'निर्दिष्ट न होने पर डिफ़ॉल्ट',
              },
              {
                value: 'male' as AvatarPreference,
                titleEn: 'Male Avatar',
                titleHi: 'पुरुष अवतार',
                descEn: 'Standing full-body male vector figure',
                descHi: 'पूर्ण-शरीर पुरुष वेक्टर अवतार',
              },
              {
                value: 'female' as AvatarPreference,
                titleEn: 'Female Avatar',
                titleHi: 'महिला अवतार',
                descEn: 'Standing full-body female vector figure',
                descHi: 'पूर्ण-शरीर महिला वेक्टर अवतार',
              },
            ]
          ).map((opt) => {
            const active = avatarPreference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onAvatarPreferenceChange(opt.value)}
                className={`p-4 rounded-xl border text-left transition flex items-center gap-3 ${
                  active
                    ? 'bg-[#164E48]/10 dark:bg-[#182C29] border-[#164E48] dark:border-[#B8E36A] ring-1 ring-[#164E48]/20'
                    : 'bg-[#F7F9F6] dark:bg-[#182C29]/60 border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70]'
                }`}
              >
                <div className="w-11 h-14 rounded-lg bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] flex items-center justify-center shrink-0">
                  <StandingUserAvatar preference={opt.value} size={48} />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-[#172321] dark:text-white block">
                    {isHi ? opt.titleHi : opt.titleEn}
                  </span>
                  <span className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] block mt-0.5 leading-snug">
                    {isHi ? opt.descHi : opt.descEn}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#64736F] dark:text-[#A9BCB7] pt-2 border-t border-[#E3EAE5] dark:border-[#25403B] cursor-pointer">
          <input
            type="checkbox"
            checked={mapLocationConsent}
            onChange={(e) => onMapLocationConsentChange(e.target.checked)}
            className="rounded border-[#E3EAE5] accent-[#164E48]"
          />
          <span>
            {isHi
              ? 'ब्राउज़र में मेरे क्लिक किए गए मानचित्र पिन निर्देशांक सहेजें (बंद करने पर सहेजा गया पिन तुरंत हट जाएगा)'
              : 'Remember my clicked map pin coordinates locally in this browser (disabling clears stored coordinates immediately)'}
          </span>
        </label>
      </section>

      {/* Card 3: Language, Voice & Privacy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#172321] dark:text-white">
              {isHi ? 'भाषा एवं वॉइस अभिवादन' : 'Language & Voice Greetings'}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onLanguageChange('en')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition ${
                language === 'en'
                  ? 'bg-[#164E48] border-[#164E48] text-white'
                  : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onLanguageChange('hi')}
              className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition ${
                language === 'hi'
                  ? 'bg-[#164E48] border-[#164E48] text-white'
                  : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-white'
              }`}
            >
              हिंदी (Hindi)
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenGreetingSettings}
            className="w-full py-2 px-3 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs font-semibold text-[#164E48] dark:text-[#B8E36A] hover:border-[#247C70] transition flex items-center justify-center gap-1.5"
          >
            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isHi ? 'वॉइस अभिवादन सेटिंग्स खोलें' : 'Configure Voice Greetings'}</span>
          </button>
        </section>

        <section className="bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" aria-hidden="true" />
            <h2 className="text-sm font-bold text-[#172321] dark:text-white">
              {isHi ? 'फीडबैक एवं स्थानीय गोपनीयता' : 'Feedback & Local Data Control'}
            </h2>
          </div>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
            {isHi
              ? 'आपकी पारिवारिक प्रोफ़ाइल और इनडोर रीडिंग केवल इसी ब्राउज़र में सहेजी जाती हैं।'
              : 'Household profiles, city preferences, and indoor readings remain stored locally in this browser.'}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenContact}
              className="flex-1 py-2 px-3 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-xs font-semibold text-[#172321] dark:text-white hover:border-[#247C70] transition"
            >
              {isHi ? 'संपर्क / फीडबैक' : 'Send Feedback'}
            </button>
            <button
              type="button"
              onClick={onRequestResetData}
              className="flex-1 py-2 px-3 rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isHi ? 'डेटा रीसेट करें' : 'Reset Local Data'}</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
