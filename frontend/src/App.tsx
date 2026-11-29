import React, { useState, useEffect } from 'react';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { ContactFeedbackModal } from './components/common/ContactFeedbackModal';
import { GreetingSettingsModal } from './components/common/GreetingSettingsModal';
import { ThemeAppearanceModal } from './components/common/ThemeAppearanceModal';
import { TalkToPranvyraButton } from './components/voice/TalkToPranvyraButton';
import { VoiceModal } from './components/voice/VoiceModal';
import { OverviewDashboard } from './components/modules/OverviewDashboard';
import { AirIntelligence } from './components/modules/AirIntelligence';
import { FamilyPlanner } from './components/modules/FamilyPlanner';
import { IndoorAir } from './components/modules/IndoorAir';
import { DailyRoutine } from './components/modules/DailyRoutine';
import { GreenImpact } from './components/modules/GreenImpact';
import { AICopilot } from './components/modules/AICopilot';
import { CommunityAction } from './components/modules/CommunityAction';
import { HybridIntelligence } from './components/modules/HybridIntelligence';
import { getOrInitializeFirebaseApp, initializeRemoteConfig, checkBrowserAiCapabilities } from './services/firebase';
import {
  ActiveLocationQuery,
  AirQualityCurrentResponse,
  Language,
  NavTab,
  ThemeConfig
} from './types';
import { fetchAirQualityByQuery, isValidCoordinatePair } from './services/api';
import {
  loadStoredCity,
  saveStoredCity,
  loadStoredLanguage,
  saveStoredLanguage,
  clearAllLocalData,
  loadThemeConfig
} from './services/storage';

export const App: React.FC = () => {
  const [language, setLanguage] = useState<Language>(loadStoredLanguage);
  const [currentCity, setCurrentCity] = useState<string>(loadStoredCity);
  const [activeLocation, setActiveLocation] = useState<ActiveLocationQuery>(() => {
    const initialCity = loadStoredCity();
    return { city: initialCity, label: initialCity };
  });
  const [activeTab, setActiveTab] = useState<NavTab>('overview');

  const [currentData, setCurrentData] = useState<AirQualityCurrentResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals & Panels
  const [isContactModalOpen, setIsContactModalOpen] = useState<boolean>(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [isGreetingSettingsOpen, setIsGreetingSettingsOpen] = useState<boolean>(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState<boolean>(false);
  const [themeConfig, setThemeConfig] = useState<ThemeConfig>(loadThemeConfig);
  const [voiceQuery, setVoiceQuery] = useState<string | undefined>(undefined);

  // Load air quality on mount and when active location changes (preserving GPS coords)
  useEffect(() => {
    loadLocationAirQuality(activeLocation);
  }, [activeLocation]);

  // Non-blocking browser AI capability check & remote config init on mount
  useEffect(() => {
    checkBrowserAiCapabilities().catch(() => {});
    const app = getOrInitializeFirebaseApp();
    if (app) {
      initializeRemoteConfig(app).catch(() => {});
    }
  }, []);

  // Apply semantic theme tokens to document root
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let resolved: 'light' | 'dark' | 'nature' = 'dark';
    if (themeConfig.mode === 'light') {
      resolved = 'light';
    } else if (themeConfig.mode === 'nature') {
      resolved = 'nature';
    } else if (themeConfig.mode === 'system') {
      resolved = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
        ? 'light'
        : 'dark';
    } else {
      resolved = 'dark';
    }
    document.documentElement.dataset.theme = resolved;
    document.documentElement.dataset.highContrast = themeConfig.highContrast ? 'true' : 'false';
  }, [themeConfig.mode, themeConfig.highContrast]);

  const loadLocationAirQuality = async (query: ActiveLocationQuery) => {
    setIsLoading(true);
    try {
      const data = await fetchAirQualityByQuery(query);
      setCurrentData(data);
      const resolvedName = data?.location?.name || query.label || query.city;
      if (resolvedName) {
        setCurrentCity(resolvedName);
        if (data.status !== 'unavailable' && !isValidCoordinatePair(query.latitude, query.longitude)) {
          saveStoredCity(resolvedName);
        }
      }
    } catch (err) {
      console.warn('Failed to load air quality', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCityChange = (city: string) => {
    const trimmed = city.trim();
    if (!trimmed) return;
    setCurrentCity(trimmed);
    setActiveLocation({ city: trimmed, label: trimmed });
    saveStoredCity(trimmed);
  };

  const handleLocationSelect = (query: ActiveLocationQuery) => {
    if (isValidCoordinatePair(query.latitude, query.longitude)) {
      const displayLabel =
        query.label ||
        query.city ||
        `Coordinates (${(query.latitude as number).toFixed(3)}, ${(query.longitude as number).toFixed(3)})`;
      setCurrentCity(displayLabel);
      setActiveLocation({
        latitude: query.latitude,
        longitude: query.longitude,
        label: displayLabel,
      });
      return;
    }
    if (query.city) {
      handleCityChange(query.city);
    }
  };

  const handleLanguageChange = (lang: Language) => {
    setLanguage(lang);
    saveStoredLanguage(lang);
  };

  const handleClearProfile = () => {
    if (window.confirm(language === 'hi' ? 'क्या आप अपनी सहेजी गई स्थानीय प्रोफ़ाइल हटाना चाहते हैं?' : 'Clear all local data and reset preferences?')) {
      clearAllLocalData();
      window.location.reload();
    }
  };

  const handleVoicePromptSubmit = (prompt: string) => {
    setVoiceQuery(prompt);
  };

  const getThemeBaseClasses = (): string => {
    return 'bg-app text-ink';
  };

  return (
    <div className={`min-h-screen relative flex flex-col ${getThemeBaseClasses()} ${themeConfig.highContrast ? 'contrast-125' : ''} selection:bg-accent selection:text-accent-fg transition-colors duration-300`}>
      {/* User Custom Wallpaper Overlay */}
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

      {/* Navigation Header */}
      <Header
        language={language}
        onLanguageChange={handleLanguageChange}
        currentCity={currentCity}
        onCityChange={handleCityChange}
        onLocationSelect={handleLocationSelect}
        aqi={currentData?.aqi ?? null}
        category={currentData?.category || 'Unavailable'}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenContact={() => setIsContactModalOpen(true)}
        onClearProfile={handleClearProfile}
        onOpenVoice={() => setIsVoiceModalOpen(true)}
        onOpenSettings={() => setIsGreetingSettingsOpen(true)}
        onOpenTheme={() => setIsThemeModalOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Active Module View */}
        {activeTab === 'overview' && (
          <OverviewDashboard
            currentData={currentData}
            language={language}
            onNavigateTab={setActiveTab}
            onOpenVoice={() => setIsVoiceModalOpen(true)}
          />
        )}

        {activeTab === 'air-intelligence' && (
          <AirIntelligence
            currentData={currentData}
            language={language}
            onCitySearch={handleCityChange}
            isLoading={isLoading}
          />
        )}

        {activeTab === 'family-planner' && (
          <FamilyPlanner
            language={language}
            currentAqi={currentData?.aqi ?? null}
            currentCity={currentCity}
          />
        )}

        {activeTab === 'indoor-air' && (
          <IndoorAir language={language} />
        )}

        {activeTab === 'daily-routine' && (
          <DailyRoutine
            city={currentCity}
            aqi={currentData?.aqi ?? null}
            pm25={currentData?.pollutants?.pm25 ?? null}
            language={language}
          />
        )}

        {activeTab === 'green-impact' && (
          <GreenImpact language={language} />
        )}

        {activeTab === 'ai-copilot' && (
          <AICopilot
            language={language}
            currentCity={currentCity}
            currentAqi={currentData?.aqi ?? null}
            initialPrompt={voiceQuery}
          />
        )}

        {activeTab === 'community' && (
          <CommunityAction
            language={language}
            currentCity={currentCity}
            currentAqi={currentData?.aqi ?? null}
          />
        )}

        {activeTab === 'hybrid-ai' && (
          <HybridIntelligence
            language={language}
            currentCity={currentCity}
            currentAqi={currentData?.aqi ?? null}
            currentData={currentData}
          />
        )}
      </main>

      {/* Persistent Floating "Talk to PRANVYRA" Voice Assistant Button */}
      <TalkToPranvyraButton
        language={language}
        onClick={() => setIsVoiceModalOpen(true)}
      />

      {/* PRANVYRA VOICE Modal (Holographic AI Intelligence Core, Waveform, 4-Tier Fallback) */}
      <VoiceModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        language={language}
        currentCity={currentCity}
        currentAqi={currentData?.aqi ?? null}
        currentCategory={currentData?.category || 'Unavailable'}
        currentDominantPollutant={currentData?.dominant_pollutant || '--'}
        onPromptSubmit={handleVoicePromptSubmit}
      />

      {/* Footer */}
      <Footer
        language={language}
        onOpenContact={() => setIsContactModalOpen(true)}
      />

      {/* Contact & Feedback Modal (Accessible Dialog, PART 4 Requirements) */}
      <ContactFeedbackModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        language={language}
      />

      {/* Greeting & Personalization Settings Modal */}
      <GreetingSettingsModal
        isOpen={isGreetingSettingsOpen}
        onClose={() => setIsGreetingSettingsOpen(false)}
        language={language}
      />

      {/* Theme & Appearance Customisation Modal */}
      <ThemeAppearanceModal
        isOpen={isThemeModalOpen}
        onClose={() => setIsThemeModalOpen(false)}
        language={language}
        onThemeUpdated={setThemeConfig}
      />
    </div>
  );
};

export default App;
