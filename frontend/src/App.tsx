import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Sidebar } from './components/common/Sidebar';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { ContactFeedbackModal } from './components/common/ContactFeedbackModal';
import { GreetingSettingsModal } from './components/common/GreetingSettingsModal';
import { ThemeAppearanceModal } from './components/common/ThemeAppearanceModal';
import { EvidenceLedgerDrawer } from './components/common/EvidenceLedgerDrawer';
import { TalkToPranvyraButton } from './components/voice/TalkToPranvyraButton';
import { VoiceModal } from './components/voice/VoiceModal';
import { OverviewDashboard } from './components/modules/OverviewDashboard';
import { AirIntelligence } from './components/modules/AirIntelligence';
import { LiveMapView } from './components/modules/LiveMapView';
import { FamilyPlanner } from './components/modules/FamilyPlanner';
import { AirToActionView } from './components/modules/AirToActionView';
import { IndoorAir } from './components/modules/IndoorAir';
import { DailyRoutine } from './components/modules/DailyRoutine';
import { GreenImpact } from './components/modules/GreenImpact';
import { AICopilot } from './components/modules/AICopilot';
import { CommunityAction } from './components/modules/CommunityAction';
import { EvidenceLedgerView } from './components/modules/EvidenceLedgerView';
import { SettingsView } from './components/modules/SettingsView';
import { GoogleMapProvider } from './components/maps/GoogleMapProvider';
import {
  AirQualityCurrentResponse,
  AirQualityForecastResponse,
  AqiAlertConfig,
  AvatarPreference,
  EvidenceRecord,
  FamilyGuardianProfile,
  FamilyTwinResponse,
  Language,
  NavTab,
  ThemeConfig,
  UserSelectedMapLocation,
} from './types';
import { fetchAirQualityForecast, fetchCurrentAirQuality } from './services/api';
import {
  loadStoredCity,
  saveStoredCity,
  loadStoredLanguage,
  saveStoredLanguage,
  clearAllLocalData,
  loadThemeConfig,
  saveThemeConfig,
  loadGuardianProfile,
  saveGuardianProfile,
  loadAqiAlertConfig,
  saveAqiAlertConfig,
  loadAvatarPreference,
  saveAvatarPreference,
  loadPreferredName,
  hasMapLocationConsent,
  setMapLocationConsent,
  loadSelectedMapLocation,
  saveSelectedMapLocation,
  clearSelectedMapLocation,
} from './services/storage';
import { AlertTriangle } from 'lucide-react';

export const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>(loadStoredLanguage);
  const [currentCity, setCurrentCity] = useState<string>(loadStoredCity);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');

  const [currentData, setCurrentData] = useState<AirQualityCurrentResponse | null>(null);
  const [currentForecast, setCurrentForecast] = useState<AirQualityForecastResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isForecastLoading, setIsForecastLoading] = useState<boolean>(true);
  const [alertConfig, setAlertConfig] = useState<AqiAlertConfig>(loadAqiAlertConfig);

  // Navigation Shell State
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  // Shared Family Air Twin & Evidence Ledger State
  const [guardianProfile, setGuardianProfile] = useState<FamilyGuardianProfile>(loadGuardianProfile);
  const [activeTwinPlan, setActiveTwinPlan] = useState<FamilyTwinResponse | null>(null);
  const [activeEvidence, setActiveEvidence] = useState<{
    record: EvidenceRecord;
    title?: string;
  } | null>(null);

  // Modals & Panels
  const [isContactModalOpen, setIsContactModalOpen] = useState<boolean>(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isGreetingSettingsOpen, setIsGreetingSettingsOpen] = useState<boolean>(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState<boolean>(false);
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(loadThemeConfig);
  const [copilotPromptReq, setCopilotPromptReq] = useState<{ prompt: string; seq: number } | undefined>(undefined);

  // Google Maps Platform Quota Defense (Case A: Auto-Provisioned Demo Key)
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);

  // Interactive Map Avatar & Consent-Gated Selected Location State
  const [avatarPreference, setAvatarPreference] = useState<AvatarPreference>(loadAvatarPreference);
  const [mapLocationConsent, setMapLocationConsentState] = useState<boolean>(hasMapLocationConsent);
  const [userSelectedLocation, setUserSelectedLocation] = useState<UserSelectedMapLocation | null>(
    loadSelectedMapLocation
  );
  const [userDisplayName, setUserDisplayName] = useState<string>(loadPreferredName);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Sync Tailwind `dark` class on <html> with selected ThemeConfig
  useEffect(() => {
    const applyThemeClass = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldUseDark =
        themeConfig.mode === 'dark' ||
        themeConfig.mode === 'nature' ||
        (themeConfig.mode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', shouldUseDark);
    };

    applyThemeClass();

    if (themeConfig.mode === 'system' && typeof window !== 'undefined' && window.matchMedia) {
      const mql = window.matchMedia('(prefers-color-scheme: dark)');
      mql.addEventListener('change', applyThemeClass);
      return () => mql.removeEventListener('change', applyThemeClass);
    }
    return undefined;
  }, [themeConfig.mode]);

  const airQualityReqSeqRef = useRef<number>(0);

  const loadCityAirQuality = useCallback(async (city: string) => {
    const seq = ++airQualityReqSeqRef.current;
    setIsLoading(true);
    setIsForecastLoading(true);
    try {
      const data = await fetchCurrentAirQuality(city);
      if (seq !== airQualityReqSeqRef.current) return;
      setCurrentData(data);
      if (data?.location?.latitude && data?.location?.longitude) {
        fetchAirQualityForecast(data.location.latitude, data.location.longitude, data.location.name || city)
          .then((fc) => {
            if (seq === airQualityReqSeqRef.current) {
              setCurrentForecast(fc);
            }
          })
          .catch(() => {
            if (seq === airQualityReqSeqRef.current) {
              setCurrentForecast(null);
            }
          })
          .finally(() => {
            if (seq === airQualityReqSeqRef.current) {
              setIsForecastLoading(false);
            }
          });
      } else {
        setCurrentForecast(null);
        setIsForecastLoading(false);
      }
    } catch (err) {
      if (seq !== airQualityReqSeqRef.current) return;
      console.warn('Failed to load air quality', err);
      setCurrentForecast(null);
      setIsForecastLoading(false);
    } finally {
      if (seq === airQualityReqSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadCityAirQuality(currentCity);
  }, [currentCity, loadCityAirQuality]);

  const handleCityChange = (city: string) => {
    setCurrentCity(city);
    saveStoredCity(city);
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    saveStoredLanguage(lang);
  };

  const handleProfileChange = (next: FamilyGuardianProfile) => {
    setGuardianProfile(next);
    saveGuardianProfile(next);
  };

  const handleAlertConfigChange = (next: AqiAlertConfig) => {
    setAlertConfig(next);
    saveAqiAlertConfig(next);
  };

  const handleThemeConfigChange = (next: ThemeConfig) => {
    setThemeConfig(next);
    saveThemeConfig(next);
  };

  const handleToggleThemeMode = () => {
    const isCurrentlyDark = themeConfig.mode === 'dark' || themeConfig.mode === 'nature';
    handleThemeConfigChange({
      ...themeConfig,
      mode: isCurrentlyDark ? 'light' : 'dark',
    });
  };

  const handleAvatarPreferenceChange = (pref: AvatarPreference) => {
    setAvatarPreference(pref);
    saveAvatarPreference(pref);
  };

  const handleMapLocationConsentChange = (consented: boolean) => {
    setMapLocationConsentState(consented);
    setMapLocationConsent(consented);
    if (consented && userSelectedLocation) {
      saveSelectedMapLocation(userSelectedLocation);
    }
  };

  const handleUserLocationSelect = (loc: UserSelectedMapLocation) => {
    setUserSelectedLocation(loc);
    if (mapLocationConsent) {
      saveSelectedMapLocation(loc);
    }
  };

  const handleUserLocationRemove = () => {
    setUserSelectedLocation(null);
    clearSelectedMapLocation();
  };

  const handleInspectEvidence = (record: EvidenceRecord, title?: string) => {
    setActiveEvidence({ record, title });
  };

  const handleAskCopilot = (prompt: string) => {
    setCopilotPromptReq((prev) => ({ prompt, seq: (prev?.seq ?? 0) + 1 }));
    setActiveTab('ai-copilot');
  };

  const handleConfirmReset = () => {
    clearAllLocalData();
    setIsResetConfirmOpen(false);
    window.location.reload();
  };

  const getThemeBaseClasses = (): string => {
    switch (themeConfig.mode) {
      case 'nature':
        return 'bg-[#081C18] text-[#F1F6F4]';
      case 'dark':
        return 'bg-[#0D1A18] text-[#F1F6F4]';
      case 'system':
        return 'bg-[#F7F9F6] dark:bg-[#0D1A18] text-[#172321] dark:text-[#F1F6F4]';
      case 'light':
      default:
        return 'bg-[#F7F9F6] text-[#172321]';
    }
  };

  return (
    <GoogleMapProvider language={language}>
      <div
        className={`min-h-screen relative flex ${getThemeBaseClasses()} ${
          themeConfig.highContrast ? 'contrast-125' : ''
        } selection:bg-[#164E48] selection:text-white transition-colors duration-200`}
      >
      {/* Optional User Custom Wallpaper Overlay */}
      {themeConfig.customBgDataUrl && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-0 bg-cover bg-center transition-all duration-300"
          style={{
            backgroundImage: `url(${themeConfig.customBgDataUrl})`,
            opacity: themeConfig.bgOpacity,
            filter: `blur(${themeConfig.bgBlur}px)`,
          }}
        />
      )}

      {/* Global Collapsible Sidebar + Mobile Drawer */}
      <Sidebar
        language={language}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      {/* Primary Application Column */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Top Bar with Conditional Alert Banner at Top */}
        <Header
          language={language}
          onLanguageChange={handleLanguageChange}
          currentCity={currentCity}
          onCityChange={handleCityChange}
          aqi={currentData?.aqi ?? null}
          category={currentData?.category || 'Unavailable'}
          dominantPollutant={currentData?.dominant_pollutant}
          freshnessStatus={currentData?.freshness_status}
          observationTimestamp={currentData?.observation_timestamp || currentData?.timestamp}
          alertConfig={alertConfig}
          onUpdateAlertConfig={handleAlertConfigChange}
          themeMode={themeConfig.mode}
          onToggleThemeMode={handleToggleThemeMode}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenContact={() => setIsContactModalOpen(true)}
          onClearProfile={() => setIsResetConfirmOpen(true)}
          onOpenVoice={() => setIsVoiceModalOpen(true)}
          onOpenSettings={() => setIsGreetingSettingsOpen(true)}
          onOpenTheme={() => setIsThemeModalOpen(true)}
        />

        {/* Main Workspace Canvas */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab === 'overview' && (
            <OverviewDashboard
              currentData={currentData}
              currentForecast={currentForecast}
              isForecastLoading={isForecastLoading}
              language={language}
              onNavigateTab={setActiveTab}
              onOpenVoice={() => setIsVoiceModalOpen(true)}
              onInspectEvidence={handleInspectEvidence}
              onAskCopilot={handleAskCopilot}
              avatarPreference={avatarPreference}
              userDisplayName={userDisplayName}
              userSelectedLocation={userSelectedLocation}
              onUserLocationSelect={handleUserLocationSelect}
              onUserLocationRemove={handleUserLocationRemove}
            />
          )}

          {activeTab === 'air-intelligence' && (
            <div className="pranvyra-legacy-surface">
              <AirIntelligence
                currentData={currentData}
                language={language}
                onCitySearch={handleCityChange}
                isLoading={isLoading}
                onInspectEvidence={handleInspectEvidence}
                onAskCopilot={handleAskCopilot}
                avatarPreference={avatarPreference}
                userDisplayName={userDisplayName}
                userSelectedLocation={userSelectedLocation}
                onUserLocationSelect={handleUserLocationSelect}
                onUserLocationRemove={handleUserLocationRemove}
              />
            </div>
          )}

          {activeTab === 'live-map' && (
            <LiveMapView
              currentData={currentData}
              currentCity={currentCity}
              language={language}
              onCityChange={handleCityChange}
              onInspectEvidence={handleInspectEvidence}
              onAskCopilot={handleAskCopilot}
              avatarPreference={avatarPreference}
              onAvatarPreferenceChange={handleAvatarPreferenceChange}
              userDisplayName={userDisplayName}
              userSelectedLocation={userSelectedLocation}
              onUserLocationSelect={handleUserLocationSelect}
              onUserLocationRemove={handleUserLocationRemove}
              mapLocationConsent={mapLocationConsent}
              onMapLocationConsentChange={handleMapLocationConsentChange}
            />
          )}

          {activeTab === 'family-planner' && (
            <div className="pranvyra-legacy-surface">
              <FamilyPlanner
                language={language}
                currentAqi={currentData?.aqi ?? null}
                currentCity={currentCity}
                currentData={currentData}
                currentForecast={currentForecast}
                profile={guardianProfile}
                onProfileChange={handleProfileChange}
                onTwinPlanChange={setActiveTwinPlan}
                onInspectEvidence={handleInspectEvidence}
                onAskCopilot={handleAskCopilot}
              />
            </div>
          )}

          {activeTab === 'air-to-action' && (
            <AirToActionView
              currentData={currentData}
              language={language}
              onNavigateTab={setActiveTab}
              onInspectEvidence={handleInspectEvidence}
            />
          )}

          {activeTab === 'indoor-air' && (
            <div className="pranvyra-legacy-surface">
              <IndoorAir
                language={language}
                onInspectEvidence={handleInspectEvidence}
                onAskCopilot={handleAskCopilot}
              />
            </div>
          )}

          {activeTab === 'daily-routine' && (
            <div className="pranvyra-legacy-surface">
              <DailyRoutine
                city={currentCity}
                aqi={currentData?.aqi ?? null}
                pm25={currentData?.pollutants?.pm25 ?? null}
                weather={currentData?.weather ?? null}
                language={language}
                onInspectEvidence={handleInspectEvidence}
              />
            </div>
          )}

          {activeTab === 'community' && (
            <div className="pranvyra-legacy-surface">
              <CommunityAction
                language={language}
                currentCity={currentCity}
                currentAqi={currentData?.aqi ?? null}
                currentCategory={currentData?.category}
              />
            </div>
          )}

          {activeTab === 'green-impact' && (
            <div className="pranvyra-legacy-surface">
              <GreenImpact language={language} />
            </div>
          )}

          {activeTab === 'evidence-ledger' && (
            <EvidenceLedgerView
              currentData={currentData}
              currentForecast={currentForecast}
              activeTwinPlan={activeTwinPlan}
              language={language}
              onInspectEvidence={handleInspectEvidence}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === 'ai-copilot' && (
            <div className="pranvyra-legacy-surface">
              <AICopilot
                language={language}
                currentCity={currentCity}
                currentAqi={currentData?.aqi ?? null}
                currentData={currentData}
                guardianProfile={guardianProfile}
                activeTwinPlan={activeTwinPlan}
                initialPrompt={copilotPromptReq?.prompt}
                promptSequence={copilotPromptReq?.seq}
                onInspectEvidence={handleInspectEvidence}
              />
            </div>
          )}

          {activeTab === 'settings' && (
            <SettingsView
              language={language}
              onLanguageChange={handleLanguageChange}
              alertConfig={alertConfig}
              onUpdateAlertConfig={handleAlertConfigChange}
              themeConfig={themeConfig}
              onUpdateThemeConfig={handleThemeConfigChange}
              avatarPreference={avatarPreference}
              onAvatarPreferenceChange={handleAvatarPreferenceChange}
              mapLocationConsent={mapLocationConsent}
              onMapLocationConsentChange={handleMapLocationConsentChange}
              onOpenThemeModal={() => setIsThemeModalOpen(true)}
              onOpenGreetingSettings={() => setIsGreetingSettingsOpen(true)}
              onOpenContact={() => setIsContactModalOpen(true)}
              onRequestResetData={() => setIsResetConfirmOpen(true)}
            />
          )}
        </main>

        {/* Footer */}
        <Footer language={language} onOpenContact={() => setIsContactModalOpen(true)} />
      </div>

      {/* Persistent Floating "Talk to PRANVYRA" Voice Assistant Button */}
      <TalkToPranvyraButton language={language} onClick={() => setIsVoiceModalOpen(true)} />

      {/* PRANVYRA VOICE Modal */}
      <VoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        language={language}
        currentCity={currentCity}
        currentAqi={currentData?.aqi ?? null}
        currentCategory={currentData?.category || 'Unavailable'}
        currentDominantPollutant={currentData?.dominant_pollutant || '--'}
        onPromptSubmit={handleAskCopilot}
      />

      {/* Global Air Evidence Ledger Drawer */}
      <EvidenceLedgerDrawer
        record={activeEvidence?.record ?? null}
        title={activeEvidence?.title}
        language={language}
        onClose={() => setActiveEvidence(null)}
        onAskCopilot={handleAskCopilot}
      />

      {/* Accessible Inline Reset Confirmation Modal */}
      {isResetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#103B36]/45 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-confirm-title"
          onClick={() => setIsResetConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#132220] border border-[#E3EAE5] dark:border-[#25403B] rounded-2xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-[#FEE2E2] text-[#DC2626]">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 id="reset-confirm-title" className="text-base font-bold text-[#172321] dark:text-white">
                  {language === 'hi' ? 'स्थानीय डेटा रीसेट करें?' : 'Clear All Local Preferences?'}
                </h2>
                <p className="text-xs text-[#64736F] dark:text-[#A9BCB7] mt-1 leading-relaxed">
                  {language === 'hi'
                    ? 'यह आपकी सहेजी गई पारिवारिक प्रोफ़ाइल, शहर की पसंद, इनडोर रीडिंग और थीम सेटिंग्स को इस ब्राउज़र से हटा देगा।'
                    : 'This will remove your saved household profile, city preference, indoor readings, and theme settings from this browser.'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#F0F4F0] dark:bg-[#182C29] hover:bg-[#EAF0EC] dark:hover:bg-[#1E3531] text-[#172321] dark:text-white text-xs font-semibold transition border border-[#E3EAE5] dark:border-[#25403B]"
              >
                {language === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold transition"
              >
                {language === 'hi' ? 'हां, रीसेट करें' : 'Yes, Reset Local Data'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact & Feedback Modal */}
      <ContactFeedbackModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        language={language}
      />

      {/* Greeting & Personalization Settings Modal */}
      <GreetingSettingsModal
        isOpen={isGreetingSettingsOpen}
        onClose={() => {
          setIsGreetingSettingsOpen(false);
          setUserDisplayName(loadPreferredName());
        }}
        language={language}
      />

      {/* Theme & Appearance Customisation Modal */}
      <ThemeAppearanceModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
        language={language}
        onThemeUpdated={handleThemeConfigChange}
      />
      </div>
    </GoogleMapProvider>
  );
};

export default App;
