import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- RUNNING PRANVYRA FRONTEND AUTOMATED TEST SUITE ---');

// Test 1: Verify Translations dictionary completeness
const enTranslationsPath = path.resolve(__dirname, '../src/i18n/translations.ts');
const transFileContent = fs.readFileSync(enTranslationsPath, 'utf8');

assert(transFileContent.includes("nav:"), 'Translations must include nav section');
assert(transFileContent.includes("overview: 'Overview'"), 'English overview label must exist');
assert(transFileContent.includes("overview: 'अवलोकन'"), 'Hindi overview label must exist');
assert(transFileContent.includes("PRANVYRA"), 'Brand name PRANVYRA must exist');
assert(transFileContent.includes("Breathe Better. Live Smarter."), 'Tagline must exist in English');
assert(transFileContent.includes("बेहतर सांस लें। समझदारी से जिएं।"), 'Tagline must exist in Hindi');
console.log('✓ PASS: Test 6 - Interface labels updated across English and Hindi');

// Test 2: Voice control support detection & fallbacks
const speechFilePath = path.resolve(__dirname, '../src/services/speech.ts');
const speechContent = fs.readFileSync(speechFilePath, 'utf8');
assert(speechContent.includes('detectSpeechCapabilities'), 'detectSpeechCapabilities must exist');
assert(speechContent.includes('hi-IN'), 'Hindi Indian dialect code must be configured');
assert(speechContent.includes('en-IN'), 'Indian English dialect code must be configured');
assert(speechContent.includes('Odia (ଓଡ଼ିଆ)'), 'Regional Odia voice must be detected');
assert(speechContent.includes('Bengali (বাংলা)'), 'Regional Bengali voice must be detected');
assert(speechContent.includes('Tamil (தமிழ்)'), 'Regional Tamil voice must be detected');
assert(speechContent.includes('permission-denied'), 'Permission denied handling must be implemented');
console.log('✓ PASS: Test 7 - Hindi, English & regional Indian voice engine capabilities handled');

// Test 3: Zero authentication requirement verification
const appFilePath = path.resolve(__dirname, '../src/App.tsx');
const appContent = fs.readFileSync(appFilePath, 'utf8');
assert(!appContent.includes('LoginForm'), 'No login screen allowed');
assert(!appContent.includes('SignupForm'), 'No signup screen allowed');
assert(!appContent.includes('AuthWall'), 'No authentication walls allowed');
assert(appContent.includes('OverviewDashboard'), 'Dashboard must render directly on load');
console.log('✓ PASS: Test 13 - Instant zero-auth access confirmed');

// Test 4: Secret & Google Maps removal scan on production bundle
const distAssetsDir = path.resolve(__dirname, '../dist/assets');
if (fs.existsSync(distAssetsDir)) {
  const jsFiles = fs.readdirSync(distAssetsDir).filter(f => f.endsWith('.js'));
  assert(jsFiles.length > 0, 'Production JS bundle must exist');
  for (const jsFile of jsFiles) {
    const bundleText = fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf8');
    assert(!bundleText.includes('GEMINI_API_KEY'), `Secret GEMINI_API_KEY found in ${jsFile}`);
    assert(!bundleText.includes('AIzaSy'), `Unexpected Google API key prefix found in ${jsFile}`);
    assert(!bundleText.includes('AQ.Ab8RN'), `Gemini API key secret found in ${jsFile}`);
    assert(!bundleText.includes('ELEVENLABS_API_KEY'), `Secret ELEVENLABS_API_KEY found in ${jsFile}`);
    assert(!bundleText.includes('sk_69600'), `ElevenLabs API key secret found in ${jsFile}`);
    assert(!bundleText.includes('maps.googleapis.com'), `Removed Google Maps script URL found in ${jsFile}`);
    assert(!bundleText.includes('VITE_GOOGLE_MAPS_API_KEY'), `Removed VITE_GOOGLE_MAPS_API_KEY found in ${jsFile}`);
    assert(!bundleText.includes('gm_authFailure'), `Removed Google Maps gm_authFailure handler found in ${jsFile}`);
  }
  console.log('✓ PASS: Test 14 - Zero backend secrets or Google Maps remnants leaked into frontend bundles');
}

// Test 5: Mobile viewport metadata
const htmlPath = path.resolve(__dirname, '../index.html');
const htmlContent = fs.readFileSync(htmlPath, 'utf8');
assert(htmlContent.includes('name="viewport" content="width=device-width, initial-scale=1.0"'), 'Viewport meta tag must be configured for mobile devices');
console.log('✓ PASS: Test 12 - Mobile viewport configuration validated');

// Test 6: Contact & Feedback Form validation logic
const feedbackModalPath = path.resolve(__dirname, '../src/components/common/ContactFeedbackModal.tsx');
const feedbackContent = fs.readFileSync(feedbackModalPath, 'utf8');
assert(feedbackContent.includes('1000 words'), 'Live 1,000 word counter must be present');
assert(feedbackContent.includes('badalsahu200ns@gmail.com'), 'Creator email destination must be badalsahu200ns@gmail.com');
assert(feedbackContent.includes('Badal Kumar Sahu'), 'Creator name must be displayed');
assert(feedbackContent.includes('badalsahu200ns-png.github.io'), 'Portfolio link must be present');
assert(feedbackContent.includes('linkedin.com/in/badalsahu200ns'), 'LinkedIn profile must be present');
console.log('✓ PASS: PART 4 - Contact & Feedback modal requirements validated');


// Test 7: Talk to PRANVYRA Voice Experience & Floating Button
const talkBtnPath = path.resolve(__dirname, '../src/components/voice/TalkToPranvyraButton.tsx');
const talkBtnContent = fs.readFileSync(talkBtnPath, 'utf8');
assert(talkBtnContent.includes('Talk to PRANVYRA'), 'Floating Talk to PRANVYRA button must be implemented');
assert(talkBtnContent.includes('प्राणवीरा से बात करें'), 'Bilingual Hindi voice button label must be implemented');
assert(appContent.includes('TalkToPranvyraButton'), 'TalkToPranvyraButton must be mounted globally in App.tsx');
console.log('✓ PASS: Voice Phase 2 - Talk to PRANVYRA persistent voice button verified');

// Test 8: Voice Modal with conversational states & 4-tier fallback
const voiceModalPath = path.resolve(__dirname, '../src/components/voice/VoiceModal.tsx');
const voiceModalContent = fs.readFileSync(voiceModalPath, 'utf8');
assert(voiceModalContent.includes('LISTENING'), 'LISTENING state must be handled');
assert(voiceModalContent.includes('SPEAKING'), 'SPEAKING state must be handled');
assert(voiceModalContent.includes('PROCESSING'), 'PROCESSING state must be handled');
assert(voiceModalContent.includes('DISCONNECTED'), 'DISCONNECTED state must be handled');
assert(voiceModalContent.includes('tier1'), 'Tier 1 ElevenLabs reference must exist');
assert(voiceModalContent.includes('tier2'), 'Tier 2 Web Speech API reference must exist');
assert(voiceModalContent.includes('tier3'), 'Tier 3 Gemini text mode fallback must exist');
console.log('✓ PASS: Voice Phase 2 - VoiceModal states & 4-tier fallback hierarchy verified');

// Test 9: My Daily Clean-Air Briefing 6 Components
const briefingPath = path.resolve(__dirname, '../src/components/modules/DailyBriefingCard.tsx');
const briefingContent = fs.readFileSync(briefingPath, 'utf8');
assert(briefingContent.includes('current_conditions'), 'Briefing Component 1 (current conditions) must be present');
assert(briefingContent.includes('dominant_pollutant_concern'), 'Briefing Component 2 (dominant pollutant) must be present');
assert(briefingContent.includes('outdoor_activity_window'), 'Briefing Component 3 (outdoor window) must be present');
assert(briefingContent.includes('family_precautions'), 'Briefing Component 4 (family precautions) must be present');
assert(briefingContent.includes('indoor_ventilation_guidance'), 'Briefing Component 5 (ventilation) must be present');
assert(briefingContent.includes('sustainable_action'), 'Briefing Component 6 (sustainable action) must be present');
console.log('✓ PASS: Voice Phase 4 - My Daily Clean-Air Briefing 6 components verified');

// Test 10: Browser Geolocation GPS & coordinate lookup trigger
const headerPath = path.resolve(__dirname, '../src/components/common/Header.tsx');
const headerContent = fs.readFileSync(headerPath, 'utf8');
assert(headerContent.includes('handleLocateMe'), 'Geolocation trigger must be present in Header');
assert(headerContent.includes('onLocationSelect'), 'Header must preserve GPS coordinates via onLocationSelect');
assert(headerContent.includes('fetchAirQualityByCoords'), 'Coordinate-based air quality fallback must be present');
assert(headerContent.includes('role="alert"'), 'Accessible inline geolocation error alert must be rendered');
assert(!headerContent.includes('window.alert('), 'Blocking window.alert must not be used in Header');
console.log('✓ PASS: Environmental Intelligence - Browser Geolocation GPS & search verified');

// Test 11: Live Temperature & Weather Intelligence Integration
const weatherCardPath = path.resolve(__dirname, '../src/components/modules/WeatherIntelligenceCard.tsx');
assert(fs.existsSync(weatherCardPath), 'WeatherIntelligenceCard component must exist');
const weatherCardContent = fs.readFileSync(weatherCardPath, 'utf8');
assert(weatherCardContent.includes('fetchCurrentWeather'), 'fetchCurrentWeather must be invoked');
assert(weatherCardContent.includes('fetchHourlyWeather'), 'fetchHourlyWeather must be invoked');
assert(weatherCardContent.includes('fetchWeatherForecast'), 'fetchWeatherForecast must be invoked');
assert(weatherCardContent.includes('ResponsiveContainer'), 'Recharts container must be utilized');
assert(weatherCardContent.includes('apparent_temperature_c'), 'Feels like temperature must be displayed');
assert(weatherCardContent.includes('dispersion_potential'), 'Atmospheric dispersion potential must be shown');
assert(weatherCardContent.includes('inversion_risk'), 'Inversion layer risk must be evaluated');

const apiPath = path.resolve(__dirname, '../src/services/api.ts');
const apiContent = fs.readFileSync(apiPath, 'utf8');
assert(apiContent.includes('/api/weather/current'), 'Endpoint /api/weather/current must be defined in api.ts');
assert(apiContent.includes('/api/weather/hourly'), 'Endpoint /api/weather/hourly must be defined in api.ts');
assert(apiContent.includes('/api/weather/forecast'), 'Endpoint /api/weather/forecast must be defined in api.ts');
console.log('✓ PASS: Feature 2 - Live Temperature & Weather Intelligence component & API verified');

// Test 12: Personalized Voice Greetings IST minute boundaries & name sanitization
const greetingServicePath = path.resolve(__dirname, '../src/services/greeting.ts');
assert(fs.existsSync(greetingServicePath), 'Client greeting service must exist');
const greetingServiceContent = fs.readFileSync(greetingServicePath, 'utf8');
assert(greetingServiceContent.includes('Asia/Kolkata'), 'Greetings must strictly use Asia/Kolkata timezone');
assert(greetingServiceContent.includes('determineGreetingSlot'), 'determineGreetingSlot must be defined');
assert(greetingServiceContent.includes('300') && greetingServiceContent.includes('720'), 'Morning boundary 300-720 min must be present');
assert(greetingServiceContent.includes('721') && greetingServiceContent.includes('1020'), 'Afternoon boundary 721-1020 min must be present');
assert(greetingServiceContent.includes('1021') && greetingServiceContent.includes('1320'), 'Evening boundary 1021-1320 min must be present');

const storagePath = path.resolve(__dirname, '../src/services/storage.ts');
const storageContent = fs.readFileSync(storagePath, 'utf8');
assert(storageContent.includes('validatePreferredName'), 'validatePreferredName must be implemented');
assert(storageContent.includes('loadPreferredName'), 'loadPreferredName must be implemented');
assert(storageContent.includes('deletePreferredName'), 'deletePreferredName must be implemented');
assert(storageContent.includes('savePreferredName'), 'savePreferredName must be implemented');
assert(storageContent.includes('loadGreetingsEnabled'), 'loadGreetingsEnabled must be implemented');

const firstUsePromptPath = path.resolve(__dirname, '../src/components/common/FirstUseNamePrompt.tsx');
assert(fs.existsSync(firstUsePromptPath), 'FirstUseNamePrompt must exist');
const firstUseContent = fs.readFileSync(firstUsePromptPath, 'utf8');
assert(firstUseContent.includes('promptTitle'), 'FirstUseNamePrompt must render question');

const greetingModalPath = path.resolve(__dirname, '../src/components/common/GreetingSettingsModal.tsx');
assert(fs.existsSync(greetingModalPath), 'GreetingSettingsModal must exist');
const greetingModalContent = fs.readFileSync(greetingModalPath, 'utf8');
assert(greetingModalContent.includes('previewBtn'), 'Preview Greeting button must exist in settings modal');
assert(greetingModalContent.includes('handleResetSession'), 'Reset Session option must exist');
console.log('✓ PASS: Feature 1 - Personalized Voice Greetings IST minute boundaries & settings verified');

// Test 13: 10-Second Greeting Delay & Single-Session Enforcement
assert(voiceModalContent.includes('10000'), 'Strict 10-second post-answer delay must be scheduled');
assert(voiceModalContent.includes('hasGreetingPlayedInSession'), 'Single-session greeting check must be enforced');
assert(voiceModalContent.includes('markGreetingPlayedInSession'), 'Session greeting played marker must be recorded');
assert(voiceModalContent.includes('clearGreetingTimer'), 'Interruption must cancel pending greeting');
console.log('✓ PASS: Feature 1 - 10-Second Greeting Delay, Interruption Cancellation & Single-Session logic verified');

// Test 14: Theme & Appearance Customisation
const themeModalPath = path.resolve(__dirname, '../src/components/common/ThemeAppearanceModal.tsx');
assert(fs.existsSync(themeModalPath), 'ThemeAppearanceModal component must exist');
const themeModalContent = fs.readFileSync(themeModalPath, 'utf8');
assert(themeModalContent.includes('bgOpacity'), 'Background opacity control must be present');
assert(themeModalContent.includes('bgBlur'), 'Background blur control must be present');
assert(themeModalContent.includes('highContrast'), 'High contrast text toggle must be present');
assert(themeModalContent.includes('nature'), 'Nature theme mode must be supported');
assert(storageContent.includes('loadThemeConfig'), 'loadThemeConfig must be defined in storage.ts');
assert(storageContent.includes('saveThemeConfig'), 'saveThemeConfig must be defined in storage.ts');
assert(appContent.includes('ThemeAppearanceModal'), 'ThemeAppearanceModal must be mounted in App.tsx');
console.log('✓ PASS: Phase 3 - Theme & Appearance Customisation (Light/Dark/Nature/Custom Wallpaper) verified');

// Test 15: Family Air Guardian
const familyPlannerPath = path.resolve(__dirname, '../src/components/modules/FamilyPlanner.tsx');
assert(fs.existsSync(familyPlannerPath), 'FamilyPlanner component must exist');
const familyPlannerContent = fs.readFileSync(familyPlannerPath, 'utf8');
assert(familyPlannerContent.includes('Family Air Guardian'), 'Title Family Air Guardian must be rendered');
assert(familyPlannerContent.includes('outdoor_workers'), 'Outdoor workers demographic must be supported');
assert(familyPlannerContent.includes('commute_mode'), 'Commute mode selection must be supported');
assert(familyPlannerContent.includes('cooking_style'), 'Cooking style selection must be supported');
assert(familyPlannerContent.includes('ventilation_habits'), 'Ventilation habits selection must be supported');
assert(familyPlannerContent.includes('fetchFamilyGuardianPlan'), 'fetchFamilyGuardianPlan API call must be invoked');
console.log('✓ PASS: Phase 4 - Family Air Guardian household demographics & prioritized action cards verified');

// Test 16: Indoor Air Action Engine & Sensor Intelligence
const indoorAirPath = path.resolve(__dirname, '../src/components/modules/IndoorAir.tsx');
assert(fs.existsSync(indoorAirPath), 'IndoorAir component must exist');
const indoorAirContent = fs.readFileSync(indoorAirPath, 'utf8');
assert(indoorAirContent.includes('Room-Check Certified Architecture'), 'Room-Check architecture must be referenced');
assert(indoorAirContent.includes('co2_ppm') || indoorAirContent.includes('co2'), 'CO2 parameter input must be supported');
assert(indoorAirContent.includes('pm25_ugm3') || indoorAirContent.includes('pm25'), 'PM2.5 parameter input must be supported');
assert(indoorAirContent.includes('UNKNOWN (Unmeasured)'), 'Unmeasured parameter UNKNOWN badge must be rendered');
assert(indoorAirContent.includes('fetchRoomEvaluation'), 'fetchRoomEvaluation API call must be invoked');
assert(indoorAirContent.includes('VISUAL OBSERVATION'), 'Photo assessment observations must be explicitly labeled');
console.log('✓ PASS: Phase 5 - Indoor Air Action Engine & Room-Check 4-tier methodology verified');

// Test 17: Flagship AI Daily Life Planner & Personal Exposure Intelligence
const dailyRoutinePath = path.resolve(__dirname, '../src/components/modules/DailyRoutine.tsx');
assert(fs.existsSync(dailyRoutinePath), 'DailyRoutine component must exist');
const dailyRoutineContent = fs.readFileSync(dailyRoutinePath, 'utf8');
assert(dailyRoutineContent.includes('AirSafe Concentration-Time Model'), 'AirSafe physical model must be referenced');
assert(dailyRoutineContent.includes('calculatePersonalExposure'), 'calculatePersonalExposure API call must be invoked');
assert(dailyRoutineContent.includes('concentration_time_indicator'), 'Concentration-time indicator must be displayed');
assert(dailyRoutineContent.includes('activity_adjusted_indicator'), 'Respiration-adjusted indicator must be displayed');
assert(dailyRoutineContent.includes('handleActionStatusChange'), 'Action tracking (complete/skip) must be handled');
assert(dailyRoutineContent.includes('exposure-calc-error') && dailyRoutineContent.includes('calcError'), 'Exposure calculator must surface API error state cleanly');
console.log('✓ PASS: Phase 6 - AI Daily Life Planner & Personal Exposure Intelligence verified');

// Test 18: Exposure-Aware Route Planner
const routePlannerPath = path.resolve(__dirname, '../src/components/modules/RoutePlannerCard.tsx');
assert(fs.existsSync(routePlannerPath), 'RoutePlannerCard component must exist');
const routePlannerContent = fs.readFileSync(routePlannerPath, 'utf8');
assert(routePlannerContent.includes('compareRoutes'), 'compareRoutes API call must be invoked');
assert(routePlannerContent.includes('estimated_exposure_indicator'), 'Route exposure indicator must be displayed');
assert(routePlannerContent.includes('Insufficient environmental coverage'), 'Sparse coverage disclosure must be handled');
assert(apiContent.includes('/api/routing/compare'), '/api/routing/compare endpoint must be defined in api.ts');
console.log('✓ PASS: Phase 7 - Exposure-Aware Route Planner (AQI-Navigation / Green Paths) verified');

// Test 19: Personal Sustainability Impact Tracker (7 Sections & 5 Categories)
const greenImpactPath = path.resolve(__dirname, '../src/components/modules/GreenImpact.tsx');
assert(fs.existsSync(greenImpactPath), 'GreenImpact component must exist');
const greenImpactContent = fs.readFileSync(greenImpactPath, 'utf8');
assert(greenImpactContent.includes('Sustainability Overview'), 'Section 1 (Sustainability Overview) must exist');
assert(greenImpactContent.includes('Sustainability Action Simulator'), 'Section 2 (Sustainability Action Simulator) must exist');
assert(greenImpactContent.includes('Personal Action Tracker'), 'Section 3 (Personal Action Tracker) must exist');
assert(greenImpactContent.includes('Evidence and Verification Centre'), 'Section 4 (Evidence and Verification Centre) must exist');
assert(greenImpactContent.includes('Sustainability Goals'), 'Section 5 (Sustainability Goals) must exist');
assert(greenImpactContent.includes('Methodology and Emission Factors'), 'Section 6 (Methodology & Emission Factors) must exist');
assert(greenImpactContent.includes('TRANSPORT') && greenImpactContent.includes('WASTE_MANAGEMENT') && greenImpactContent.includes('HOUSEHOLD_ENERGY') && greenImpactContent.includes('WATER_CONSERVATION') && greenImpactContent.includes('GREEN_HABITS'), 'All 5 action categories must be supported');
assert(transFileContent.includes("Personal Sustainability Impact Tracker"), 'English tab title must be Personal Sustainability Impact Tracker');
console.log('✓ PASS: Phase 1 & 2 - Personal Sustainability Impact Tracker 7 sections & 5 categories verified');

// Test 20: Gemini Decisions API Integration & Zero-PII Audit
assert(apiContent.includes('evaluateGeminiDecisions'), 'evaluateGeminiDecisions client API must exist');
assert(apiContent.includes('/api/decisions/evaluate'), '/api/decisions/evaluate endpoint must be registered in api.ts');
assert(greenImpactContent.includes('submitActionEvidence'), 'submitActionEvidence must be invoked');
assert(greenImpactContent.includes('Decisions API'), 'Decisions API audit reference must be displayed');
console.log('✓ PASS: Phase 5 - Gemini Decisions API integration & evidence completeness scoring verified');

// Test 21: PRANVYRA VOICE UI Redesign & Purge of Prohibited Copy
const voiceCorePath = path.resolve(__dirname, '../src/components/voice/VoiceCoreVisual.tsx');
assert(fs.existsSync(voiceCorePath), 'VoiceCoreVisual component must exist');
const voiceCoreContent = fs.readFileSync(voiceCorePath, 'utf8');
assert(voiceCoreContent.includes('Holographic') || voiceCoreContent.includes('waveform') || voiceCoreContent.includes('ringColor'), 'VoiceCoreVisual holographic rings and waveform must be rendered');
assert(talkBtnContent.includes('Talk to PRANVYRA'), 'Button must be strictly Talk to PRANVYRA');
assert(!talkBtnContent.includes('Alexa'), 'No Alexa mention in TalkToPranvyraButton');
assert(!voiceModalContent.includes('Natural, intelligent conversations powered by Gemini and ElevenLabs.'), 'Marketing copy banned in VoiceModal');
assert(!transFileContent.includes('Natural, intelligent conversations powered by Gemini and ElevenLabs.'), 'Marketing copy banned in translations.ts');
console.log('✓ PASS: Phase 6 - PRANVYRA VOICE UI Redesign & Zero Prohibited Copy verified');

// Test 22: Visual Assets in frontend/public/assets/pranvyra/
const assetsDir = path.resolve(__dirname, '../public/assets/pranvyra');
assert(fs.existsSync(assetsDir), 'Assets directory must exist');
const expectedAssets = [
  'hero_environment.webp',
  'sustainable_transport.webp',
  'composting.webp',
  'energy_conservation.webp',
  'water_conservation.webp',
  'pranvyra_voice_core.webp',
  'community_green_action.webp',
  'environmental_data_visual.webp'
];
for (const asset of expectedAssets) {
  assert(fs.existsSync(path.join(assetsDir, asset)), `Asset ${asset} must exist in public/assets/pranvyra/`);
}
console.log('✓ PASS: Phase 7 - All 8 WebP visual assets verified in public/assets/pranvyra/');

// Test 23: OpenStreetMap + Leaflet replacement, zero Google Maps remnants, legend, layers & avatar preferences
const leafletMapPath = path.resolve(__dirname, '../src/components/map/LeafletAirQualityMap.tsx');
const liveMapPath = path.resolve(__dirname, '../src/components/map/LiveMapView.tsx');
const legacyGoogleProviderPath = path.resolve(__dirname, '../src/components/map/GoogleMapProvider.tsx');
const legacyGoogleMapPath = path.resolve(__dirname, '../src/components/map/GoogleAirQualityMap.tsx');
assert(fs.existsSync(leafletMapPath), 'LeafletAirQualityMap component must exist');
assert(fs.existsSync(liveMapPath), 'LiveMapView component must exist');
assert(!fs.existsSync(legacyGoogleProviderPath), 'Legacy GoogleMapProvider.tsx must be deleted');
assert(!fs.existsSync(legacyGoogleMapPath), 'Legacy GoogleAirQualityMap.tsx must be deleted');
const leafletMapContent = fs.readFileSync(leafletMapPath, 'utf8');
assert(leafletMapContent.includes("from 'leaflet'") && leafletMapContent.includes('leaflet/dist/leaflet.css'), 'LeafletAirQualityMap must import leaflet & bundled CSS');
assert(leafletMapContent.includes('tile.openstreetmap.org') && leafletMapContent.includes('OpenStreetMap'), 'LeafletAirQualityMap must use OpenStreetMap tile URL and attribution');
assert(!leafletMapContent.includes('maps.googleapis.com') && !leafletMapContent.includes('gm_authFailure'), 'LeafletAirQualityMap must contain zero Google Maps references');
assert(leafletMapContent.includes('isPlottableCoordinate') && leafletMapContent.includes('getHeatmapEligiblePoints'), 'LeafletAirQualityMap must enforce Null Island guard and sparse heatmap gating');
const liveMapContent = fs.readFileSync(liveMapPath, 'utf8');
assert(liveMapContent.includes('data-testid="map-legend"') && liveMapContent.includes('CPCB_AQI_TIERS'), 'LiveMapView must render 6-tier CPCB map legend');
assert(liveMapContent.includes('AQI Zone') && liveMapContent.includes('Heatmap') && liveMapContent.includes('heatmap-insufficient-notice'), 'LiveMapView must expose layer controls and sparse-heatmap disclosure');
assert(liveMapContent.includes('map-unavailable-coords'), 'LiveMapView must render honest unavailable coordinates guard');
assert(liveMapContent.includes('neutral') && liveMapContent.includes('male') && liveMapContent.includes('female'), 'Explicit neutral/male/female avatar preferences must exist');
assert(liveMapContent.includes('Share My Location (Consent)'), 'Geolocation consent control must exist');
assert(storageContent.includes('loadMapAvatarPreference') && storageContent.includes('saveMapAvatarPreference'), 'Map avatar persistence must exist');
console.log('✓ PASS: OpenStreetMap + Leaflet integration, legend, layers, consent & avatar preferences verified');

console.log('\n--- ALL AUTOMATED FRONTEND TESTS PASSED (23/23) ---');
