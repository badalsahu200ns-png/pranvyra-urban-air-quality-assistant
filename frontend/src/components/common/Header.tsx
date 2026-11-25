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
    <header className="sticky top-0 z-40 w-full bg-[#0B132B]/95 backdrop-blur-md border-b border-slate-800/80 shadow-lg">
      {/* Top Banner Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => onTabChange('overview')}
              className="text-left focus:outline-none"
              aria-label="PRANVYRA Home"
            >
              <Logo size="md" showTagline={false} />
            </button>
          </div>

          {/* Center Info: City Selector + Live AQI Severity */}
          <div className="hidden md:flex items-center gap-3">
            {/* City Selector Dropdown */}
            <div className="relative flex items-center gap-1.5">
              <button
                onClick={() => setIsCityDropdownOpen(!isCityDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 hover:border-emerald-500/50 text-xs font-semibold text-slate-200 transition"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{currentCity}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {/* GPS Geolocation Trigger */}
              <button
                onClick={handleLocateMe}
                disabled={isLocating}
                title={language === 'hi' ? 'निकटतम CAAQMS स्टेशन खोजें (GPS)' : 'Find nearest CAAQMS station (GPS)'}
                className="p-1.5 rounded-full bg-slate-800/80 border border-slate-700 hover:border-emerald-500/50 text-slate-300 hover:text-emerald-400 transition"
                aria-label="Find nearest CAAQMS station by GPS"
              >
                <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-emerald-400' : ''}`} />
              </button>

              {isCityDropdownOpen && (
                <div
                  className="absolute left-0 mt-2 w-48 bg-[#0F1E36] border border-slate-700 rounded-xl shadow-2xl py-2 z-50 animate-fadeIn"
                  onMouseLeave={() => setIsCityDropdownOpen(false)}
                >
                  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-800">
                    {t.common.quickCities}
                  </div>
                  {QUICK_CITIES.map((city) => (
                    <button
                      key={city}
                      onClick={() => {
                        onCityChange(city);
                        setIsCityDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-emerald-500/15 transition flex items-center justify-between ${
                        currentCity.toLowerCase() === city.toLowerCase()
                          ? 'text-emerald-400 font-bold bg-emerald-500/10'
                          : 'text-slate-300'
                      }`}
                    >
                      <span>{city}</span>
                      {city === 'Bhubaneswar' && (
                        <span className="text-[9px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded">
                          Default
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Live AQI Severity Pill */}
            <AqiBadge aqi={aqi} category={category} size="sm" />
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Voice Assistant Shortcut */}
            <button
              onClick={onOpenVoice}
              title="Voice Assistant (Hindi / English)"
              className="p-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/25 transition shadow-sm"
              aria-label="Voice Assistant Shortcut"
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Language Toggle */}
            <button
              onClick={() => onLanguageChange(language === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition"
              aria-label="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>{language === 'en' ? 'हिंदी' : 'English'}</span>
            </button>

            {/* Contact & Feedback Modal Trigger */}
            <button
              onClick={onOpenContact}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 transition"
              aria-label="Contact and Feedback"
            >
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">{t.common.contact}</span>
            </button>

            {/* Theme & Appearance Customisation */}
            {onOpenTheme && (
              <button
                onClick={onOpenTheme}
                title={language === 'hi' ? 'थीम एवं रूप-रंग' : 'Theme & Appearance'}
                className="p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition"
                aria-label="Theme & Appearance"
              >
                <Palette className="w-4 h-4" />
              </button>
            )}

            {/* Settings (Greetings & Personalization) */}
            {onOpenSettings && (
              <button
                onClick={onOpenSettings}
                title={language === 'hi' ? 'वॉइस अभिवादन एवं सेटिंग्स' : 'Voice Greetings & Settings'}
                className="p-2 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition"
                aria-label="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}

            {/* Clear Profile Button */}
            <button
              onClick={onClearProfile}
              title={t.common.resetData}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition"
              aria-label={t.common.resetData}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              aria-label="Toggle Mobile Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Main Tab Navigation Bar (Desktop) */}
        <nav className="hidden md:flex items-center space-x-1 overflow-x-auto py-2 border-t border-slate-800/60 no-scrollbar">
          {navItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onTabChange(item.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
                  isActive
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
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
        <div className="md:hidden bg-[#0B132B] border-b border-slate-800 px-4 py-3 space-y-3">
          {/* Mobile City Selector & AQI */}
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-300 font-medium">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>{currentCity}</span>
            </div>
            <AqiBadge aqi={aqi} category={category} size="sm" />
          </div>

          {/* City quick options */}
          <div className="flex flex-wrap gap-1.5 pb-2">
            {QUICK_CITIES.slice(0, 5).map((c) => (
              <button
                key={c}
                onClick={() => {
                  onCityChange(c);
                  setIsMobileMenuOpen(false);
                }}
                className={`text-[11px] px-2 py-0.5 rounded ${
                  currentCity.toLowerCase() === c.toLowerCase()
                    ? 'bg-emerald-500 text-white font-bold'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Navigation Links */}
          <div className="grid grid-cols-2 gap-1.5">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={() => {
                  onTabChange(item.key);
                  setIsMobileMenuOpen(false);
                }}
                className={`px-3 py-2 rounded-lg text-xs font-semibold text-left transition ${
                  activeTab === item.key
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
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
