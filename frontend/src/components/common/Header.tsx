import React, { useState } from 'react';
import { MapPin, Globe, Mic, Mail, RotateCcw, Menu, X, ChevronDown, Crosshair, Settings, Palette } from 'lucide-react';
import { Logo } from './Logo';
import { AqiBadge } from './AqiBadge';
import { translations } from '../../i18n/translations';
import { Language, NavTab } from '../../types';
import { fetchAirQualityByCoords } from '../../services/api';

interface HeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  currentCity: string;
  onCityChange: (city: string) => void;
  aqi: number | null;
  category: string;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenContact: () => void;
  onClearProfile: () => void;
  onOpenVoice: () => void;
  onOpenSettings?: () => void;
  onOpenTheme?: () => void;
}

const QUICK_CITIES = [
  'Bhubaneswar',
  'Delhi',
  'Mumbai',
  'Bengaluru',
  'Kolkata',
  'Chennai',
  'Hyderabad',
  'Lucknow',
  'Patna',
  'Pune',
];

export const Header: React.FC<HeaderProps> = ({
  language,
  onLanguageChange,
  currentCity,
  onCityChange,
  aqi,
  category,
  activeTab,
  onTabChange,
  onOpenContact,
  onClearProfile,
  onOpenVoice,
  onOpenSettings,
  onOpenTheme,
}) => {
  const t = translations[language];
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  const handleLocateMe = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            const data = await fetchAirQualityByCoords(pos.coords.latitude, pos.coords.longitude);
            if (data?.location?.name) {
              onCityChange(data.location.name);
            }
          } catch (e) {
            console.warn('Geolocation air quality error', e);
          } finally {
            setIsLocating(false);
          }
        },
        () => {
          setIsLocating(false);
          alert(language === 'hi' ? 'स्थान (GPS) अनुमति आवश्यक है।' : 'Please allow location permission in browser to detect nearest CAAQMS station.');
        },
        { timeout: 8000 }
      );
    }
  };

  const navItems: { key: NavTab; label: string }[] = [
    { key: 'overview', label: t.nav.overview },
    { key: 'air-intelligence', label: t.nav.airIntelligence },
    { key: 'family-planner', label: t.nav.familyPlanner },
    { key: 'indoor-air', label: t.nav.indoorAir },
    { key: 'daily-routine', label: t.nav.dailyRoutine },
    { key: 'green-impact', label: t.nav.greenImpact },
    { key: 'ai-copilot', label: t.nav.aiCopilot },
    { key: 'community', label: t.nav.community },
  ];

  return (
    <header className="sticky top-0 z-40 w-full bg-surface border-b border-token shadow-sm">
      {/* Top Banner Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 min-h-[4rem] py-2">
          {/* Logo */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              className="text-left rounded-lg"
              aria-label="PRANVYRA Home"
            >
              <Logo size="md" showTagline={false} />
            </button>
          </div>

          {/* Center Info: City Selector + Live AQI Severity */}
          <div className="hidden md:flex items-center gap-2.5 min-w-0">
            {/* City Selector Dropdown */}
            <div className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsCityDropdownOpen(!isCityDropdownOpen)}
                aria-expanded={isCityDropdownOpen}
                aria-haspopup="listbox"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-secondary hover:bg-surface-hover border border-token text-xs font-semibold text-ink transition whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
                <span>{currentCity}</span>
                <ChevronDown className="w-3 h-3 text-ink-secondary shrink-0" />
              </button>

              {/* GPS Geolocation Trigger */}
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                title={language === 'hi' ? 'निकटतम CAAQMS स्टेशन खोजें (GPS)' : 'Find nearest CAAQMS station (GPS)'}
                className="p-2 rounded-full bg-surface-secondary hover:bg-surface-hover border border-token text-ink-secondary hover:text-brand transition"
                aria-label="Find nearest CAAQMS station by GPS"
              >
                <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-brand' : ''}`} />
              </button>

              {isCityDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Quick select city"
                  className="absolute left-0 top-full mt-2 w-52 bg-surface border border-token rounded-xl shadow-2xl py-2 z-50 animate-fadeIn"
                  onMouseLeave={() => setIsCityDropdownOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted border-b border-token">
                    {t.common.quickCities}
                  </div>
                  {QUICK_CITIES.map((city) => {
                    const isSelected = currentCity.toLowerCase() === city.toLowerCase();
                    return (
                      <button
                        key={city}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onCityChange(city);
                          setIsCityDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs transition flex items-center justify-between ${
                          isSelected
                            ? 'bg-brand text-brand-fg font-bold'
                            : 'text-ink hover:bg-surface-hover'
                        }`}
                      >
                        <span>{city}</span>
                        {city === 'Bhubaneswar' && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${isSelected ? 'bg-black/20 text-brand-fg' : 'bg-surface-secondary text-ink-secondary'}`}>
                            Default
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live AQI Severity Pill */}
            <AqiBadge aqi={aqi} category={category} size="sm" />
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Voice Assistant Shortcut */}
            <button
              type="button"
              onClick={onOpenVoice}
              title="Voice Assistant (Hindi / English)"
              className="p-2 rounded-full ui-badge-good hover:opacity-90 transition shadow-sm"
              aria-label="Voice Assistant Shortcut"
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Language Toggle */}
            <button
              type="button"
              onClick={() => onLanguageChange(language === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-secondary hover:bg-surface-hover border border-token text-xs font-semibold text-ink transition whitespace-nowrap"
              aria-label="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-brand-secondary shrink-0" />
              <span>{language === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {/* Contact & Feedback Modal Trigger */}
            <button
              type="button"
              onClick={onOpenContact}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg ui-badge-good hover:opacity-90 text-xs font-bold transition whitespace-nowrap"
              aria-label="Contact and Feedback"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.common.contact}</span>
            </button>

            {/* Theme & Appearance Customisation */}
            {onOpenTheme && (
              <button
                type="button"
                onClick={onOpenTheme}
                title={language === 'hi' ? 'थीम एवं रूप-रंग' : 'Theme & Appearance'}
                className="p-2 rounded-lg text-ink-secondary hover:text-brand hover:bg-surface-hover transition"
                aria-label="Theme & Appearance"
              >
                <Palette className="w-4 h-4" />
              </button>
            )}

            {/* Settings (Greetings & Personalization) */}
            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                title={language === 'hi' ? 'वॉइस अभिवादन एवं सेटिंग्स' : 'Voice Greetings & Settings'}
                className="p-2 rounded-lg text-ink-secondary hover:text-brand hover:bg-surface-hover transition"
                aria-label="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Clear Profile Button */}
            <button
              type="button"
              onClick={onClearProfile}
              title={t.common.resetData}
              className="p-2 rounded-lg text-ink-secondary hover:text-red-600 dark:hover:text-rose-400 hover:bg-surface-hover transition"
              aria-label={t.common.resetData}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Mobile Hamburger Toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface-hover transition"
              aria-label="Toggle Mobile Menu"
              aria-expanded={isMobileMenuOpen}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Main Tab Navigation Bar (Desktop) */}
        <nav aria-label="Primary modules" className="hidden md:flex items-center flex-wrap gap-1 py-2 border-t border-token">
          {navItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onTabChange(item.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-brand text-brand-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink hover:bg-surface-hover'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-token px-4 py-3 space-y-3 shadow-lg">
          {/* Mobile City Selector & AQI */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-token">
            <div className="flex items-center gap-1.5 text-xs text-ink font-semibold">
              <MapPin className="w-3.5 h-3.5 text-brand" />
              <span>{currentCity}</span>
            </div>
            <AqiBadge aqi={aqi} category={category} size="sm" />
          </div>

          {/* City quick options */}
          <div className="flex flex-wrap gap-1.5 pb-2">
            {QUICK_CITIES.slice(0, 6).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => {
                  onCityChange(c);
                  setIsMobileMenuOpen(false);
                }}
                className={`text-[11px] px-2.5 py-1 rounded-md font-semibold transition ${
                  currentCity.toLowerCase() === c.toLowerCase()
                    ? 'bg-brand text-brand-fg'
                    : 'bg-surface-secondary text-ink-secondary hover:bg-surface-hover hover:text-ink'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Navigation Links */}
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-current={activeTab === item.key ? 'page' : undefined}
                onClick={() => {
                  onTabChange(item.key);
                  setIsMobileMenuOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-semibold text-left transition ${
                  activeTab === item.key
                    ? 'bg-brand text-brand-fg'
                    : 'bg-surface-secondary text-ink hover:bg-surface-hover'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
