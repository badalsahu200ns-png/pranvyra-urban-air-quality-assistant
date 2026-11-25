import React, { useState, useEffect, useRef } from 'react';
import {
  MapPin,
  Globe,
  Mic,
  Menu,
  X,
  ChevronDown,
  Crosshair,
  Bell,
  BellRing,
  AlertTriangle,
  Shield,
  SlidersHorizontal,
  Sun,
  Moon,
  Clock,
  UserCircle2,
} from 'lucide-react';
import { Logo } from './Logo';
import { AqiBadge } from './AqiBadge';
import { translations } from '../../i18n/translations';
import { AqiAlertConfig, Language, NavTab, ThemeMode } from '../../types';
import { fetchAirQualityByCoords } from '../../services/api';

interface HeaderProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  currentCity: string;
  onCityChange: (city: string) => void;
  aqi: number | null;
  category: string;
  dominantPollutant?: string;
  freshnessStatus?: string;
  observationTimestamp?: string | null;
  alertConfig: AqiAlertConfig;
  onUpdateAlertConfig: (next: AqiAlertConfig) => void;
  themeMode: ThemeMode;
  onToggleThemeMode: () => void;
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenMobileNav: () => void;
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

const THRESHOLD_PRESETS = [
  { value: 100, labelEn: '100 · Moderate', labelHi: '100 · मध्यम' },
  { value: 150, labelEn: '150 · Sensitive', labelHi: '150 · संवेदनशील' },
  { value: 200, labelEn: '200 · Poor', labelHi: '200 · खराब' },
  { value: 300, labelEn: '300 · Very Poor', labelHi: '300 · बहुत खराब' },
];

interface SimulatedPushPayload {
  id: string;
  title: string;
  body: string;
  aqiValue: number;
  thresholdValue: number;
  isSimulated: boolean;
  timestamp: string;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  onLanguageChange,
  currentCity,
  onCityChange,
  aqi,
  category,
  dominantPollutant,
  freshnessStatus,
  observationTimestamp,
  alertConfig,
  onUpdateAlertConfig,
  themeMode,
  onToggleThemeMode,
  onTabChange,
  onOpenMobileNav,
  onOpenVoice,
}) => {
  const t = translations[language];
  const isHi = language === 'hi';
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [isAlertPanelOpen, setIsAlertPanelOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);

  // Conditional alert banner & push-notification simulation state
  const [dismissedBreachKey, setDismissedBreachKey] = useState<string | null>(null);
  const [simulatedBreach, setSimulatedBreach] = useState<{
    aqi: number;
    triggeredAt: string;
  } | null>(null);
  const [pushToast, setPushToast] = useState<SimulatedPushPayload | null>(null);
  const lastPushKeyRef = useRef<string | null>(null);

  const isLiveThresholdExceeded =
    alertConfig.enabled && aqi !== null && aqi > alertConfig.threshold;
  const currentBreachKey = isLiveThresholdExceeded
    ? `${currentCity}|${aqi}|${alertConfig.threshold}`
    : null;

  const showLiveAlertBanner =
    isLiveThresholdExceeded && dismissedBreachKey !== currentBreachKey;
  const showSimulatedBanner = Boolean(simulatedBreach);
  const isAnyAlertActive = showLiveAlertBanner || showSimulatedBanner;

  const effectiveAlertAqi = showSimulatedBanner
    ? simulatedBreach!.aqi
    : aqi ?? alertConfig.threshold + 25;
  const isSevereLevel = effectiveAlertAqi > 250;

  // Trigger simulated push notification when live AQI exceeds user-defined threshold
  useEffect(() => {
    if (!isLiveThresholdExceeded || !currentBreachKey || aqi === null) {
      lastPushKeyRef.current = null;
      return;
    }
    if (lastPushKeyRef.current === currentBreachKey) return;
    lastPushKeyRef.current = currentBreachKey;

    const nowLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const title = isHi
      ? `AQI चेतावनी: ${currentCity} (${aqi})`
      : `AQI Threshold Alert: ${currentCity} (AQI ${aqi})`;
    const body = isHi
      ? `वर्तमान AQI (${aqi}, ${category}) आपकी निर्धारित सीमा (${alertConfig.threshold}) से अधिक है। बाहरी व्यायाम कम करें और N95 मास्क रखें।`
      : `Live AQI (${aqi} · ${category}) exceeded your alert threshold of ${alertConfig.threshold}. Shift vigorous outdoor activity indoors or wear an N95 respirator.`;

    if (alertConfig.showPushToast) {
      setPushToast({
        id: currentBreachKey,
        title,
        body,
        aqiValue: aqi,
        thresholdValue: alertConfig.threshold,
        isSimulated: false,
        timestamp: nowLabel,
      });
    }
  }, [
    isLiveThresholdExceeded,
    currentBreachKey,
    aqi,
    category,
    currentCity,
    alertConfig.threshold,
    alertConfig.showPushToast,
    isHi,
  ]);

  useEffect(() => {
    if (!pushToast) return;
    const timer = window.setTimeout(() => {
      setPushToast((prev) => (prev?.id === pushToast.id ? null : prev));
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [pushToast]);

  const handleSimulatePushAlert = () => {
    const simAqi = Math.max(alertConfig.threshold + 35, aqi !== null ? aqi + 40 : 225);
    const nowLabel = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    setSimulatedBreach({ aqi: simAqi, triggeredAt: nowLabel });
    setPushToast({
      id: `sim-${Date.now()}`,
      title: isHi
        ? `सिम्युलेटेड पुश अलर्ट: ${currentCity} (AQI ${simAqi})`
        : `Simulated Push Alert: ${currentCity} (Test AQI ${simAqi})`,
      body: isHi
        ? `यह परीक्षण अलर्ट दिखाता है कि AQI आपकी सीमा (${alertConfig.threshold}) से ऊपर जाने पर हेडर बैनर कैसे सक्रिय होता है।`
        : `Simulation preview confirming alert delivery when AQI exceeds your threshold of ${alertConfig.threshold}. Live telemetry remains unchanged.`,
      aqiValue: simAqi,
      thresholdValue: alertConfig.threshold,
      isSimulated: true,
      timestamp: nowLabel,
    });
    setIsAlertPanelOpen(false);
  };

  const handleDismissBanner = () => {
    if (showSimulatedBanner) {
      setSimulatedBreach(null);
    } else if (currentBreachKey) {
      setDismissedBreachKey(currentBreachKey);
    }
  };

  const handleLocateMe = () => {
    setGeoNotice(null);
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
            setGeoNotice(
              isHi
                ? 'आपके निर्देशांक से वायु गुणवत्ता प्राप्त नहीं हो सकी।'
                : 'Could not retrieve air quality for your coordinates.'
            );
          } finally {
            setIsLocating(false);
          }
        },
        () => {
          setIsLocating(false);
          setGeoNotice(
            isHi
              ? 'स्थान (GPS) अनुमति आवश्यक है — या ऊपर से कोई भारतीय शहर चुनें।'
              : 'Location permission was declined. You can select any Indian city above.'
          );
        },
        { timeout: 8000 }
      );
    } else {
      setGeoNotice(
        isHi
          ? 'इस ब्राउज़र में GPS उपलब्ध नहीं है।'
          : 'Browser geolocation is unavailable in this environment.'
      );
    }
  };

  const formattedObsTime = observationTimestamp
    ? new Date(observationTimestamp).toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : null;

  const isDark = themeMode === 'dark' || themeMode === 'nature';

  return (
    <>
      <header className="sticky top-0 z-30 w-full bg-white/95 dark:bg-[#132220]/95 backdrop-blur-md border-b border-[#E3EAE5] dark:border-[#25403B]">
        {/* Conditional Visual Alert Banner at the TOP of Header */}
        {isAnyAlertActive && (
          <div
            role="alert"
            aria-live="assertive"
            className={`border-b px-4 py-2.5 transition-colors ${
              showSimulatedBanner
                ? 'bg-[#FEF3C7] dark:bg-[#451A03] border-[#F59E0B]/40 text-[#78350F] dark:text-[#FEF3C7]'
                : isSevereLevel
                ? 'bg-[#FEE2E2] dark:bg-[#450A0A] border-[#DC2626]/40 text-[#7F1D1D] dark:text-[#FEE2E2]'
                : 'bg-[#FFEDD5] dark:bg-[#431407] border-[#F97316]/40 text-[#7C2D12] dark:text-[#FFEDD5]'
            }`}
          >
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-start sm:items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
                <div className="leading-snug">
                  <span className="font-bold">
                    {showSimulatedBanner
                      ? isHi
                        ? 'सिम्युलेटेड पुश अलर्ट'
                        : 'Simulated Push Alert'
                      : isHi
                      ? 'AQI सीमा चेतावनी'
                      : 'AQI Threshold Exceeded'}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums font-bold">
                    {currentCity} AQI {effectiveAlertAqi} &gt; {alertConfig.threshold}
                  </span>
                  {!showSimulatedBanner && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="font-semibold">
                        {category}
                        {dominantPollutant && dominantPollutant !== 'None'
                          ? ` (${dominantPollutant})`
                          : ''}
                      </span>
                    </>
                  )}
                  <span className="hidden lg:inline opacity-90">
                    {' — '}
                    {showSimulatedBanner
                      ? isHi
                        ? 'यह एक परीक्षण पुश सूचना है; लाइव रीडिंग अपरिवर्तित है।'
                        : 'Test preview only; live air-quality telemetry is unchanged.'
                      : isHi
                      ? 'बाहरी व्यायाम घर के अंदर करें और बाहर जाते समय N95 मास्क पहनें।'
                      : 'Limit strenuous outdoor activity and wear a well-fitted N95 respirator in traffic.'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => onTabChange('family-planner')}
                  className="px-2.5 py-1 rounded-lg bg-[#164E48] hover:bg-[#103B36] text-white font-semibold transition flex items-center gap-1 whitespace-nowrap"
                >
                  <Shield className="w-3.5 h-3.5 text-[#B8E36A]" />
                  <span>{isHi ? 'सुरक्षा योजना' : 'Protection Plan'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAlertPanelOpen(true)}
                  className="px-2.5 py-1 rounded-lg border border-current/25 hover:bg-black/5 dark:hover:bg-white/10 font-semibold transition whitespace-nowrap"
                >
                  {isHi ? 'सीमा बदलें' : 'Adjust'}
                </button>
                <button
                  type="button"
                  onClick={handleDismissBanner}
                  className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition"
                  aria-label="Dismiss AQI alert banner"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Top Bar Main Row */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Left: Mobile Drawer Button + Mobile Brand + City Selector */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileNav}
              className="lg:hidden p-2 rounded-xl border border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-[#F1F6F4] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] transition"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="lg:hidden">
              <button
                type="button"
                onClick={() => onTabChange('overview')}
                className="text-left focus:outline-none"
                aria-label="PRANVYRA Home"
              >
                <Logo size="sm" showTagline={false} />
              </button>
            </div>

            {/* City Selector Dropdown */}
            <div className="relative flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsCityDropdownOpen((prev) => !prev);
                  setIsAlertPanelOpen(false);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70] text-xs font-semibold text-[#172321] dark:text-[#F1F6F4] transition whitespace-nowrap shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 text-[#164E48] dark:text-[#B8E36A]" />
                <span>{currentCity}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#64736F]" />
              </button>

              <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                title={isHi ? 'निकटतम स्टेशन खोजें (GPS)' : 'Use GPS location'}
                aria-label="Find nearest station by GPS"
                className="hidden sm:inline-flex p-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70] text-[#47716B] dark:text-[#A9BCB7] hover:text-[#164E48] transition"
              >
                <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-[#164E48]' : ''}`} />
              </button>

              {isCityDropdownOpen && (
                <div
                  className="absolute left-0 top-full mt-2 w-52 bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-xl shadow-xl py-1.5 z-50 animate-fadeIn"
                  onMouseLeave={() => setIsCityDropdownOpen(false)}
                >
                  <div className="px-3 py-1.5 text-[11px] font-semibold text-[#64736F] dark:text-[#A9BCB7] border-b border-[#E3EAE5] dark:border-[#25403B]">
                    {t.common.quickCities}
                  </div>
                  {QUICK_CITIES.map((city) => {
                    const isSelected = currentCity.toLowerCase() === city.toLowerCase();
                    return (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          onCityChange(city);
                          setIsCityDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 text-xs transition flex items-center justify-between ${
                          isSelected
                            ? 'bg-[#EAF0EC] dark:bg-[#1E3531] text-[#164E48] dark:text-[#B8E36A] font-bold'
                            : 'text-[#172321] dark:text-[#DCE8E4] hover:bg-[#F7F9F6] dark:hover:bg-[#182C29]'
                        }`}
                      >
                        <span>{city}</span>
                        {city === 'Bhubaneswar' && (
                          <span className="text-[10px] text-[#899691]">Default</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live AQI & Freshness Context (Desktop/Tablet) */}
            <div className="hidden md:flex items-center gap-2.5 pl-1">
              <AqiBadge aqi={aqi} category={category} size="sm" />
              <div className="hidden xl:flex items-center gap-1.5 text-xs text-[#64736F] dark:text-[#A9BCB7] whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 text-[#47716B]" aria-hidden="true" />
                <span className="capitalize">{freshnessStatus || 'unavailable'}</span>
                {formattedObsTime && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formattedObsTime}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right Controls: Threshold Alert Bell, Voice, Language, Theme, Settings/Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* AQI Alert Threshold & Push-Notification Simulator */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setIsAlertPanelOpen((prev) => !prev);
                  setIsCityDropdownOpen(false);
                }}
                title={
                  isHi
                    ? `AQI अलर्ट सीमा (${alertConfig.threshold})`
                    : `AQI Alert Threshold (${alertConfig.threshold})`
                }
                aria-label="AQI Alert Threshold Settings"
                aria-expanded={isAlertPanelOpen}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  isAnyAlertActive
                    ? 'bg-[#FEE2E2] dark:bg-[#450A0A] border-[#DC2626]/40 text-[#991B1B] dark:text-[#FCA5A5]'
                    : 'bg-[#F0F4F0] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-[#F1F6F4] hover:border-[#247C70]'
                }`}
              >
                {isAnyAlertActive ? (
                  <BellRing className="w-4 h-4 text-[#DC2626] dark:text-[#FCA5A5]" />
                ) : (
                  <Bell className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" />
                )}
                <span className="hidden sm:inline font-mono tabular-nums">
                  {alertConfig.enabled ? `>${alertConfig.threshold}` : isHi ? 'बंद' : 'Off'}
                </span>
              </button>

              {isAlertPanelOpen && (
                <div
                  role="dialog"
                  aria-label={isHi ? 'AQI अलर्ट सेटिंग्स' : 'AQI Alert Threshold Settings'}
                  className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl shadow-2xl p-4 z-50 space-y-4 animate-fadeIn"
                >
                  <div className="flex items-center justify-between border-b border-[#E3EAE5] dark:border-[#25403B] pb-3">
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-[#164E48] dark:text-[#B8E36A]" />
                      <h3 className="text-sm font-bold text-[#172321] dark:text-white">
                        {isHi ? 'AQI अलर्ट एवं पुश सिमुलेशन' : 'AQI Alert Threshold & Push'}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAlertPanelOpen(false)}
                      className="p-1 rounded-lg text-[#64736F] hover:text-[#172321] hover:bg-[#F0F4F0] dark:hover:bg-[#1E3531]"
                      aria-label="Close alert settings"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Enable / Disable Toggle */}
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#172321] dark:text-white">
                        {isHi ? 'स्वचालित AQI सीमा अलर्ट' : 'Automatic Threshold Monitoring'}
                      </p>
                      <p className="text-[11px] text-[#64736F] dark:text-[#A9BCB7]">
                        {isHi
                          ? 'लाइव AQI सीमा पार करने पर शीर्ष बैनर दिखाएं'
                          : 'Shows top header banner when live AQI exceeds threshold'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={alertConfig.enabled}
                      onClick={() => {
                        const nextEnabled = !alertConfig.enabled;
                        onUpdateAlertConfig({ ...alertConfig, enabled: nextEnabled });
                        if (nextEnabled) setDismissedBreachKey(null);
                      }}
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

                  {/* Threshold Slider & Numeric Input */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="header-aqi-threshold" className="font-semibold text-[#172321] dark:text-white">
                        {isHi ? 'चेतावनी सीमा (CPCB NAQI)' : 'Alert Threshold (CPCB NAQI)'}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#64736F]">&gt;</span>
                        <input
                          type="number"
                          min={50}
                          max={450}
                          step={5}
                          value={alertConfig.threshold}
                          onChange={(e) => {
                            const parsed = Number(e.target.value);
                            if (Number.isFinite(parsed)) {
                              const clamped = Math.min(450, Math.max(50, Math.round(parsed)));
                              onUpdateAlertConfig({ ...alertConfig, threshold: clamped });
                              setDismissedBreachKey(null);
                            }
                          }}
                          aria-label="AQI threshold value"
                          className="w-16 px-2 py-1 rounded-lg bg-[#F7F9F6] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-right font-mono font-bold text-[#172321] dark:text-white tabular-nums text-xs"
                        />
                      </div>
                    </div>

                    <input
                      id="header-aqi-threshold"
                      type="range"
                      min={50}
                      max={400}
                      step={10}
                      value={alertConfig.threshold}
                      onChange={(e) => {
                        onUpdateAlertConfig({
                          ...alertConfig,
                          threshold: Number(e.target.value),
                        });
                        setDismissedBreachKey(null);
                      }}
                      className="w-full accent-[#164E48] cursor-pointer"
                    />

                    <div className="grid grid-cols-2 gap-1.5">
                      {THRESHOLD_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          onClick={() => {
                            onUpdateAlertConfig({
                              ...alertConfig,
                              enabled: true,
                              threshold: preset.value,
                            });
                            setDismissedBreachKey(null);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition text-left whitespace-nowrap ${
                            alertConfig.threshold === preset.value
                              ? 'bg-[#164E48] border-[#164E48] text-white'
                              : 'bg-[#F7F9F6] dark:bg-[#182C29] border-[#E3EAE5] dark:border-[#25403B] text-[#172321] dark:text-[#DCE8E4] hover:border-[#247C70]'
                          }`}
                        >
                          {isHi ? preset.labelHi : preset.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Current Live Evaluation */}
                  <div className="rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] px-3 py-2.5 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[#64736F] dark:text-[#A9BCB7]">
                        {currentCity} {isHi ? 'वर्तमान AQI' : 'Live AQI'}
                      </span>
                      <span className="font-mono font-bold text-[#172321] dark:text-white tabular-nums">
                        {aqi !== null ? `${aqi} (${category})` : isHi ? 'अनुपलब्ध' : 'Unavailable'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-[#64736F] dark:text-[#A9BCB7]">{isHi ? 'स्थिति' : 'Status'}</span>
                      <span
                        className={`font-semibold ${
                          isLiveThresholdExceeded
                            ? 'text-[#DC2626]'
                            : aqi === null
                            ? 'text-[#64736F]'
                            : 'text-[#16A34A]'
                        }`}
                      >
                        {isLiveThresholdExceeded
                          ? isHi
                            ? `सीमा पार (+${aqi! - alertConfig.threshold})`
                            : `Exceeded (+${aqi! - alertConfig.threshold} above limit)`
                          : aqi === null
                          ? isHi
                            ? 'डेटा अनुपलब्ध'
                            : 'Awaiting live data'
                          : isHi
                          ? 'निर्धारित सीमा के भीतर'
                          : 'Within threshold'}
                      </span>
                    </div>
                  </div>

                  {/* Simulate Push Action */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSimulatePushAlert}
                      className="flex-1 px-3 py-2 rounded-xl bg-[#B8E36A] hover:bg-[#A6D451] text-[#103B36] text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>{isHi ? 'पुश अलर्ट टेस्ट करें' : 'Simulate Push Alert'}</span>
                    </button>
                    {showSimulatedBanner && (
                      <button
                        type="button"
                        onClick={() => setSimulatedBreach(null)}
                        className="px-3 py-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] text-[#172321] dark:text-white text-xs font-semibold border border-[#E3EAE5] dark:border-[#25403B]"
                      >
                        {isHi ? 'हटाएं' : 'Clear'}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Voice Shortcut */}
            <button
              type="button"
              onClick={onOpenVoice}
              title={isHi ? 'प्राणवीरा वॉइस सहायक' : 'PRANVYRA Voice Assistant'}
              aria-label="Open Voice Assistant"
              className="p-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-[#164E48] dark:text-[#B8E36A] hover:border-[#247C70] transition"
            >
              <Mic className="w-4 h-4" />
            </button>

            {/* Language Selector */}
            <button
              type="button"
              onClick={() => onLanguageChange(language === 'en' ? 'hi' : 'en')}
              aria-label="Switch Language"
              className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] hover:border-[#247C70] text-xs font-semibold text-[#172321] dark:text-[#F1F6F4] transition whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#247C70] dark:text-[#B8E36A]" />
              <span>{language === 'en' ? 'हिंदी' : 'EN'}</span>
            </button>

            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={onToggleThemeMode}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] border border-[#E3EAE5] dark:border-[#25403B] text-[#47716B] dark:text-[#B8E36A] hover:border-[#247C70] transition"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Profile / Settings Shortcut */}
            <button
              type="button"
              onClick={() => onTabChange('settings')}
              title={isHi ? 'प्रोफ़ाइल एवं सेटिंग्स' : 'Household Profile & Settings'}
              aria-label="Household Profile and Settings"
              className="p-2 rounded-xl bg-[#164E48] hover:bg-[#103B36] text-white transition"
            >
              <UserCircle2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Geolocation Inline Notice */}
        {geoNotice && (
          <div className="bg-[#FEF3C7] dark:bg-[#451A03] border-t border-[#F59E0B]/35 px-4 py-2 text-xs text-[#78350F] dark:text-[#FEF3C7] flex items-center justify-between">
            <span className="max-w-7xl mx-auto w-full flex items-center justify-between">
              <span>{geoNotice}</span>
              <button
                type="button"
                onClick={() => setGeoNotice(null)}
                className="ml-3 font-semibold hover:underline"
                aria-label="Dismiss location notice"
              >
                Dismiss
              </button>
            </span>
          </div>
        )}
      </header>

      {/* Simulated Push Notification Toast */}
      {pushToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 w-[calc(100vw-2rem)] max-w-sm bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-4 shadow-2xl space-y-2 animate-fadeIn"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`p-2 rounded-xl ${
                  pushToast.isSimulated
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#FEE2E2] text-[#DC2626]'
                }`}
              >
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[11px] text-[#64736F] dark:text-[#A9BCB7] font-medium">
                  PRANVYRA Alert · {pushToast.timestamp}
                </div>
                <p className="text-xs font-bold text-[#172321] dark:text-white leading-snug">
                  {pushToast.title}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPushToast(null)}
              className="p-1 rounded-lg text-[#64736F] hover:text-[#172321] hover:bg-[#F0F4F0] dark:hover:bg-[#1E3531]"
              aria-label="Close push notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] leading-relaxed">
            {pushToast.body}
          </p>
          <div className="flex items-center justify-between pt-2 text-xs border-t border-[#E3EAE5] dark:border-[#25403B]">
            <span className="font-mono text-[#64736F] tabular-nums">
              AQI {pushToast.aqiValue} / Limit {pushToast.thresholdValue}
            </span>
            <button
              type="button"
              onClick={() => {
                onTabChange('family-planner');
                setPushToast(null);
              }}
              className="text-[#164E48] dark:text-[#B8E36A] hover:underline font-semibold"
            >
              {isHi ? 'सुरक्षा योजना देखें →' : 'Open Protection Plan →'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};


