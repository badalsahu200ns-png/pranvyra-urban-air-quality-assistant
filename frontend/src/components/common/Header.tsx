import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Globe, Mic, Mail, RotateCcw, Menu, X, ChevronDown, Crosshair, Settings, Palette, Search, AlertCircle } from 'lucide-react';
import { Logo } from './Logo';
import { AqiBadge } from './AqiBadge';
import { translations } from '../../i18n/translations';
import { ActiveLocationQuery, Language, NavTab } from '../../types';
import { fetchAirQualityByCoords, isValidCoordinatePair } from '../../services/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

interface CitySearchCandidate {
  name: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface HeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  currentCity: string;
  onCityChange: (city: string) => void;
  onLocationSelect?: (query: ActiveLocationQuery) => void;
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
  onLocationSelect,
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
  const [locationError, setLocationError] = useState<string | null>(null);
  const [citySearchQuery, setCitySearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CitySearchCandidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCityDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCityDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const q = citySearchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(
          `${API_BASE}/api/air-quality/search?q=${encodeURIComponent(q)}&limit=5`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          setSearchResults([]);
          return;
        }
        const data = await res.json();
        setSearchResults(Array.isArray(data?.results) ? data.results : []);
      } catch (err: any) {
        if (err?.name !== 'AbortError') {
          setSearchResults([]);
        }
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [citySearchQuery]);

  const handleSelectCity = (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;
    setLocationError(null);
    onCityChange(trimmed);
    setCitySearchQuery('');
    setSearchResults([]);
    setIsCityDropdownOpen(false);
    setIsMobileMenuOpen(false);
  };

  const handleCitySearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      handleSelectCity(searchResults[0].name);
      return;
    }
    if (citySearchQuery.trim()) {
      handleSelectCity(citySearchQuery);
    }
  };

  const handleLocateMe = () => {
    setLocationError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationError(
        language === 'hi'
          ? 'इस ब्राउज़र में GPS स्थान सुविधा उपलब्ध नहीं है। कृपया शहर चुनें।'
          : 'Browser geolocation is unavailable on this device. Please select or search a city.'
      );
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          if (!isValidCoordinatePair(latitude, longitude)) {
            setLocationError(
              language === 'hi'
                ? 'अमान्य GPS निर्देशांक प्राप्त हुए। कृपया शहर चुनें।'
                : 'Received invalid GPS coordinates. Please select or search a city.'
            );
            return;
          }

          if (onLocationSelect) {
            onLocationSelect({ latitude, longitude });
            setIsCityDropdownOpen(false);
            setIsMobileMenuOpen(false);
            return;
          }

          const data = await fetchAirQualityByCoords(latitude, longitude);
          if (data.status === 'unavailable') {
            setLocationError(
              data.error_detail ||
                (language === 'hi'
                  ? 'आपके GPS स्थान के लिए वायु गुणवत्ता डेटा उपलब्ध नहीं है।'
                  : 'Air-quality telemetry is currently unavailable for your GPS coordinates.')
            );
            return;
          }
          if (data.location?.name) {
            onCityChange(data.location.name);
            setIsCityDropdownOpen(false);
            setIsMobileMenuOpen(false);
          }
        } catch (e) {
          console.warn('Geolocation air quality error', e);
          setLocationError(
            language === 'hi'
              ? 'स्थान-आधारित वायु गुणवत्ता प्राप्त करने में त्रुटि हुई।'
              : 'Unable to resolve air quality for your current GPS location.'
          );
        } finally {
          setIsLocating(false);
        }
      },
      (err) => {
        setIsLocating(false);
        if (err?.code === 1) {
          setLocationError(
            language === 'hi'
              ? 'स्थान (GPS) अनुमति अस्वीकृत है। कृपया ब्राउज़र में अनुमति दें या ऊपर शहर खोजें।'
              : 'Location permission denied. Allow GPS access in browser settings or search a city.'
          );
        } else if (err?.code === 3) {
          setLocationError(
            language === 'hi'
              ? 'GPS स्थान प्राप्त करने का समय समाप्त हो गया। कृपया पुनः प्रयास करें या शहर खोजें।'
              : 'GPS location lookup timed out. Please retry or search for your city.'
          );
        } else {
          setLocationError(
            language === 'hi'
              ? 'वर्तमान GPS निर्देशांक उपलब्ध नहीं हैं। कृपया शहर चुनें।'
              : 'Unable to determine your GPS coordinates right now. Please select or search a city.'
          );
        }
      },
      { timeout: 8000, enableHighAccuracy: false, maximumAge: 60000 }
    );
  };

  const isHi = language === 'hi';

  const navGroups: {
    category: string;
    items: { key: NavTab; label: string }[];
  }[] = [
    {
      category: isHi ? 'वायु एवं वायुमंडल' : 'Air & Atmosphere',
      items: [
        { key: 'overview', label: t.nav.overview },
        { key: 'air-intelligence', label: t.nav.airIntelligence },
      ],
    },
    {
      category: isHi ? 'परिवार एवं स्वास्थ्य' : 'Health & Defense',
      items: [
        { key: 'family-planner', label: t.nav.familyPlanner },
        { key: 'indoor-air', label: t.nav.indoorAir },
        { key: 'daily-routine', label: t.nav.dailyRoutine },
      ],
    },
    {
      category: isHi ? 'आर्टिफिशियल इंटेलिजेंस' : 'AI Intelligence',
      items: [
        { key: 'ai-copilot', label: t.nav.aiCopilot },
        { key: 'hybrid-ai', label: (t.nav as any).hybridAi || 'Hybrid Intelligence' },
      ],
    },
    {
      category: isHi ? 'समुदाय एवं पर्यावरण' : 'Community & Planet',
      items: [
        { key: 'community', label: t.nav.community },
        { key: 'green-impact', label: t.nav.greenImpact },
      ],
    },
  ];

  const navItems = navGroups.flatMap((g) => g.items);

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
            <div ref={dropdownRef} className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIsCityDropdownOpen(!isCityDropdownOpen)}
                aria-expanded={isCityDropdownOpen}
                aria-haspopup="listbox"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-secondary hover:bg-surface-hover border border-token text-xs font-semibold text-ink transition whitespace-nowrap max-w-[200px]"
              >
                <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
                <span className="truncate">{currentCity}</span>
                <ChevronDown className="w-3 h-3 text-ink-secondary shrink-0" />
              </button>

              {/* GPS Geolocation Trigger */}
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                title={language === 'hi' ? 'निकटतम स्टेशन खोजें (GPS)' : 'Use my GPS coordinates'}
                className="p-2 rounded-full bg-surface-secondary hover:bg-surface-hover border border-token text-ink-secondary hover:text-brand transition"
                aria-label="Use current GPS location"
              >
                <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-brand' : ''}`} />
              </button>

              {isCityDropdownOpen && (
                <div
                  role="listbox"
                  aria-label="Select or search city"
                  className="absolute left-0 top-full mt-2 w-72 bg-surface border border-token rounded-xl shadow-2xl py-2 z-50 animate-fadeIn max-h-[75vh] overflow-y-auto"
                >
                  {/* City Search Form inside Desktop Dropdown */}
                  <form onSubmit={handleCitySearchSubmit} className="px-3 pb-2 border-b border-token space-y-1.5">
                    <div className="relative flex items-center gap-1.5">
                      <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={citySearchQuery}
                        onChange={(e) => setCitySearchQuery(e.target.value)}
                        placeholder={t.common.searchPlaceholder}
                        aria-label={t.common.searchPlaceholder}
                        className="ui-input pl-8 pr-2 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="ui-btn-primary px-2.5 py-1.5 text-[11px] shrink-0"
                      >
                        {language === 'hi' ? 'खोजें' : 'Go'}
                      </button>
                    </div>

                    {isSearching && (
                      <div className="text-[11px] text-ink-secondary px-1">
                        {language === 'hi' ? 'शहर खोजे जा रहे हैं...' : 'Searching Indian cities...'}
                      </div>
                    )}

                    {!isSearching && searchResults.length > 0 && (
                      <div className="space-y-0.5 pt-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-ink-muted px-1">
                          {language === 'hi' ? 'खोज परिणाम' : 'Search Results'}
                        </div>
                        {searchResults.map((candidate, idx) => (
                          <button
                            key={`${candidate.name}-${candidate.latitude}-${candidate.longitude}-${idx}`}
                            type="button"
                            role="option"
                            aria-selected={currentCity.toLowerCase() === candidate.name.toLowerCase()}
                            onClick={() => handleSelectCity(candidate.name)}
                            className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-ink hover:bg-surface-hover transition flex items-center justify-between gap-2"
                          >
                            <span className="font-semibold truncate">{candidate.name}</span>
                            <span className="text-[10px] text-ink-secondary shrink-0 truncate max-w-[110px]">
                              {candidate.state}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </form>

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
                        onClick={() => handleSelectCity(city)}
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

        {/* Main Categorized Tab Navigation Bar (Desktop) */}
        <nav aria-label="Primary modules" className="hidden md:flex items-center flex-wrap gap-1.5 py-2 border-t border-token">
          {navGroups.map((group, gIdx) => (
            <div key={group.category} className="flex items-center gap-1">
              {gIdx > 0 && <span className="h-4 w-px bg-token mx-1.5 opacity-60" aria-hidden="true" />}
              {group.items.map((item) => {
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
            </div>
          ))}
        </nav>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-token px-4 py-3 space-y-3 shadow-lg">
          {/* Mobile City Selector, GPS & AQI */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-token">
            <div className="flex items-center gap-1.5 text-xs text-ink font-semibold min-w-0">
              <MapPin className="w-3.5 h-3.5 text-brand shrink-0" />
              <span className="truncate">{currentCity}</span>
              <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                title={language === 'hi' ? 'निकटतम स्टेशन खोजें (GPS)' : 'Use my GPS coordinates'}
                aria-label="Use current GPS location"
                className="ml-1 p-1.5 rounded-full bg-surface-secondary hover:bg-surface-hover border border-token text-ink-secondary hover:text-brand transition"
              >
                <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-brand' : ''}`} />
              </button>
            </div>
            <AqiBadge aqi={aqi} category={category} size="sm" />
          </div>

          {/* Mobile City Search */}
          <form onSubmit={handleCitySearchSubmit} className="space-y-1.5">
            <div className="relative flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={citySearchQuery}
                onChange={(e) => setCitySearchQuery(e.target.value)}
                placeholder={t.common.searchPlaceholder}
                aria-label={t.common.searchPlaceholder}
                className="ui-input pl-8 pr-2 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="ui-btn-primary px-3 py-1.5 text-xs shrink-0"
              >
                {language === 'hi' ? 'खोजें' : 'Go'}
              </button>
            </div>

            {!isSearching && searchResults.length > 0 && (
              <div className="bg-surface-secondary border border-token rounded-xl p-1.5 space-y-1">
                {searchResults.map((candidate, idx) => (
                  <button
                    key={`mob-${candidate.name}-${candidate.latitude}-${candidate.longitude}-${idx}`}
                    type="button"
                    onClick={() => handleSelectCity(candidate.name)}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-ink hover:bg-surface-hover transition flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold truncate">{candidate.name}</span>
                    <span className="text-[10px] text-ink-secondary shrink-0">{candidate.state}</span>
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* City quick options */}
          <div className="flex flex-wrap gap-1.5 pb-2">
            {QUICK_CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => handleSelectCity(c)}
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

          {/* Categorized Navigation Links (Mobile) */}
          <div className="space-y-2 pt-1 border-t border-token">
            {navGroups.map((group) => (
              <div key={`mob-group-${group.category}`} className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted px-1">
                  {group.category}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {group.items.map((item) => (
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
            ))}
          </div>
        </div>
      )}

      {/* Accessible Inline Geolocation / Location Lookup Error Banner */}
      {locationError && (
        <div
          role="alert"
          className="bg-surface-secondary border-t border-[var(--status-warn-border)] px-4 py-2 text-xs text-[var(--status-warn-fg)]"
        >
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{locationError}</span>
            </div>
            <button
              type="button"
              onClick={() => setLocationError(null)}
              aria-label={language === 'hi' ? 'चेतावनी बंद करें' : 'Dismiss location alert'}
              className="p-1 rounded hover:bg-surface-hover shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
