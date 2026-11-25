import {
  FamilyProfile,
  ThemeConfig,
  FamilyGuardianProfile,
  IndoorSensorReading,
  ActivityExposureRecord,
  AqiAlertConfig,
  AvatarPreference,
  UserSelectedMapLocation,
} from '../types';

const STORAGE_KEYS = {
  CONSENT: 'pranvyra_user_consent',
  PROFILE: 'pranvyra_family_profile',
  GUARDIAN_PROFILE: 'pranvyra_guardian_profile',
  CITY: 'pranvyra_selected_city',
  LANGUAGE: 'pranvyra_language',
  PREFERRED_NAME: 'pranvyra_preferred_name',
  GREETINGS_ENABLED: 'pranvyra_greetings_enabled',
  GREETING_LANG: 'pranvyra_greeting_language',
  GREETING_VOLUME: 'pranvyra_greeting_volume',
  NAME_PROMPT_DISMISSED: 'pranvyra_name_prompt_dismissed',
  THEME_CONFIG: 'pranvyra_theme_config',
  INDOOR_READINGS: 'pranvyra_indoor_readings',
  EXPOSURE_HISTORY: 'pranvyra_exposure_history',
  TRACKED_ACTIONS: 'pranvyra_tracked_actions',
  TWIN_ACCEPTED_SLOTS: 'pranvyra_twin_accepted_slots',
  COMMUNITY_REPORTS_LOCAL: 'pranvyra_community_reports_local',
  AQI_ALERT_CONFIG: 'pranvyra_aqi_alert_config',
  AVATAR_PREFERENCE: 'pranvyra_map_avatar_preference',
  MAP_LOCATION_CONSENT: 'pranvyra_map_location_consent',
  SELECTED_MAP_LOCATION: 'pranvyra_selected_map_location',
};

const SESSION_KEYS = {
  GREETING_PLAYED: 'pranvyra_greeting_session_played',
};

export const defaultFamilyProfile: FamilyProfile = {
  infants: false,
  school_children: false,
  adults: true,
  senior_citizens: false,
  respiratory_sensitivities: false,
  pregnant_members: false,
  pets: false,
  two_wheeler_commute: false,
  car_commute: false,
  public_transit: false,
  walking_cycling: false,
  outdoor_exercise: false,
  school_travel: false,
  home_cooking_fire: false,
  incense_mosquito_coils: false,
};

export function hasUserConsented(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.CONSENT) === 'true';
  } catch {
    return false;
  }
}

export function setUserConsent(consented: boolean): void {
  try {
    if (consented) {
      localStorage.setItem(STORAGE_KEYS.CONSENT, 'true');
    } else {
      localStorage.removeItem(STORAGE_KEYS.CONSENT);
    }
  } catch (e) {
    console.error('Storage access error', e);
  }
}

export function loadStoredFamilyProfile(): FamilyProfile {
  try {
    if (!hasUserConsented()) return { ...defaultFamilyProfile };
    const saved = localStorage.getItem(STORAGE_KEYS.PROFILE);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error loading stored profile', e);
  }
  return { ...defaultFamilyProfile };
}

export function saveStoredFamilyProfile(profile: FamilyProfile): void {
  try {
    if (!hasUserConsented()) return;
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error('Error saving profile', e);
  }
}

export function loadStoredCity(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.CITY) || 'Bhubaneswar';
  } catch {
    return 'Bhubaneswar';
  }
}

export function saveStoredCity(city: string): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CITY, city);
  } catch (e) {
    console.error('Error saving city', e);
  }
}

export function loadStoredLanguage(): 'en' | 'hi' {
  try {
    const lang = localStorage.getItem(STORAGE_KEYS.LANGUAGE);
    return lang === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveStoredLanguage(lang: 'en' | 'hi'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.LANGUAGE, lang);
  } catch (e) {
    console.error('Error saving language', e);
  }
}

export function sanitizeNameInput(raw: string): string {
  if (!raw) return '';
  // Strip dangerous characters, tags, scripts, quotes
  const cleaned = raw.replace(/[<>{}"/\\=;`]/g, '').trim();
  return cleaned.slice(0, 30);
}

export function validatePreferredName(raw: string): { valid: boolean; sanitized: string; error?: string } {
  const sanitized = sanitizeNameInput(raw);
  if (!sanitized) {
    return { valid: false, sanitized: '', error: 'Name cannot be empty' };
  }
  if (sanitized.length < 1 || sanitized.length > 30) {
    return { valid: false, sanitized, error: 'Name must be between 1 and 30 characters' };
  }
  // Allow English alphabet, Devanagari Unicode (\u0900-\u097F), spaces, hyphens, and apostrophes
  const validPattern = /^[a-zA-Z\u0900-\u097F\s'\-]+$/;
  if (!validPattern.test(sanitized)) {
    return { valid: false, sanitized, error: 'Name contains invalid characters' };
  }
  return { valid: true, sanitized };
}

export function loadPreferredName(): string {
  try {
    return localStorage.getItem(STORAGE_KEYS.PREFERRED_NAME) || '';
  } catch {
    return '';
  }
}

export function savePreferredName(name: string): boolean {
  try {
    const { valid, sanitized } = validatePreferredName(name);
    if (!valid) return false;
    localStorage.setItem(STORAGE_KEYS.PREFERRED_NAME, sanitized);
    // Explicit name saving implies consent to store local personalization
    setUserConsent(true);
    return true;
  } catch (e) {
    console.error('Error saving preferred name', e);
    return false;
  }
}

export function deletePreferredName(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PREFERRED_NAME);
  } catch (e) {
    console.error('Error deleting preferred name', e);
  }
}

export function loadGreetingsEnabled(): boolean {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.GREETINGS_ENABLED);
    return val !== 'false'; // Default to true
  } catch {
    return true;
  }
}

export function saveGreetingsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GREETINGS_ENABLED, enabled ? 'true' : 'false');
  } catch (e) {
    console.error('Error saving greetings toggle', e);
  }
}

export function loadGreetingLanguage(): 'auto' | 'en' | 'hi' {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.GREETING_LANG);
    if (val === 'en' || val === 'hi') return val;
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveGreetingLanguage(lang: 'auto' | 'en' | 'hi'): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GREETING_LANG, lang);
  } catch (e) {
    console.error('Error saving greeting language', e);
  }
}

export function loadGreetingVolume(): number {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.GREETING_VOLUME);
    if (val !== null) {
      const parsed = parseFloat(val);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 1) return parsed;
    }
    return 1.0;
  } catch {
    return 1.0;
  }
}

export function saveGreetingVolume(vol: number): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GREETING_VOLUME, vol.toString());
  } catch (e) {
    console.error('Error saving greeting volume', e);
  }
}

export function hasNamePromptBeenDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.NAME_PROMPT_DISMISSED) === 'true';
  } catch {
    return false;
  }
}

export function setNamePromptDismissed(dismissed: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.NAME_PROMPT_DISMISSED, dismissed ? 'true' : 'false');
  } catch (e) {
    console.error('Error saving name prompt dismissed', e);
  }
}

// Session-based greeting rate limiting (plays strictly once per application session)
export function hasGreetingPlayedInSession(): boolean {
  try {
    return sessionStorage.getItem(SESSION_KEYS.GREETING_PLAYED) === 'true';
  } catch {
    return false;
  }
}

export function markGreetingPlayedInSession(): void {
  try {
    sessionStorage.setItem(SESSION_KEYS.GREETING_PLAYED, 'true');
  } catch (e) {
    console.error('Error marking greeting session', e);
  }
}

export function resetSessionGreeting(): void {
  try {
    sessionStorage.removeItem(SESSION_KEYS.GREETING_PLAYED);
  } catch (e) {
    console.error('Error resetting session greeting', e);
  }
}

export function clearAllLocalData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.CONSENT);
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
    localStorage.removeItem(STORAGE_KEYS.GUARDIAN_PROFILE);
    localStorage.removeItem(STORAGE_KEYS.CITY);
    localStorage.removeItem(STORAGE_KEYS.LANGUAGE);
    localStorage.removeItem(STORAGE_KEYS.PREFERRED_NAME);
    localStorage.removeItem(STORAGE_KEYS.GREETINGS_ENABLED);
    localStorage.removeItem(STORAGE_KEYS.GREETING_LANG);
    localStorage.removeItem(STORAGE_KEYS.GREETING_VOLUME);
    localStorage.removeItem(STORAGE_KEYS.NAME_PROMPT_DISMISSED);
    localStorage.removeItem(STORAGE_KEYS.THEME_CONFIG);
    localStorage.removeItem(STORAGE_KEYS.INDOOR_READINGS);
    localStorage.removeItem(STORAGE_KEYS.EXPOSURE_HISTORY);
    localStorage.removeItem(STORAGE_KEYS.TRACKED_ACTIONS);
    localStorage.removeItem(STORAGE_KEYS.TWIN_ACCEPTED_SLOTS);
    localStorage.removeItem(STORAGE_KEYS.COMMUNITY_REPORTS_LOCAL);
    localStorage.removeItem(STORAGE_KEYS.AQI_ALERT_CONFIG);
    localStorage.removeItem(STORAGE_KEYS.AVATAR_PREFERENCE);
    localStorage.removeItem(STORAGE_KEYS.MAP_LOCATION_CONSENT);
    localStorage.removeItem(STORAGE_KEYS.SELECTED_MAP_LOCATION);
    resetSessionGreeting();
  } catch (e) {
    console.error('Error clearing local data', e);
  }
}

// ----------------------------------------------------
// Theme & Appearance Customisation
// ----------------------------------------------------
export const defaultThemeConfig: ThemeConfig = {
  mode: 'light',
  accent: 'emerald',
  customBgDataUrl: null,
  bgOpacity: 0.25,
  bgBlur: 4,
  highContrast: false,
};

export function loadThemeConfig(): ThemeConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.THEME_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...defaultThemeConfig, ...parsed };
    }
  } catch (e) {
    console.error('Error loading theme config', e);
  }
  return { ...defaultThemeConfig };
}

export function saveThemeConfig(config: ThemeConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME_CONFIG, JSON.stringify(config));
  } catch (e) {
    console.error('Error saving theme config', e);
  }
}

export function resetThemeConfig(): ThemeConfig {
  try {
    localStorage.removeItem(STORAGE_KEYS.THEME_CONFIG);
  } catch (e) {
    console.error('Error resetting theme config', e);
  }
  return { ...defaultThemeConfig };
}

// ----------------------------------------------------
// Family Air Guardian Profile
// ----------------------------------------------------
export const defaultGuardianProfile: FamilyGuardianProfile = {
  infants: false,
  school_children: false,
  adults: true,
  senior_citizens: false,
  respiratory_sensitivities: false,
  pregnant_members: false,
  pets: false,
  outdoor_workers: false,
  household_size: 3,
  commute_mode: 'public_transit',
  commute_duration_mins: 45,
  outdoor_exercise_time: 'early_morning',
  exercise_duration_mins: 40,
  school_timings: '07:30 - 14:30',
  work_timings: '08:30 - 19:00',
  cooking_style: 'lpg_exhaust',
  cooking_duration_mins: 60,
  incense_or_coils: false,
  ventilation_habits: 'morning_ventilation',
  budget_preference: 'under_500',
};

export function loadGuardianProfile(): FamilyGuardianProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GUARDIAN_PROFILE);
    if (raw) {
      return { ...defaultGuardianProfile, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.error('Error loading guardian profile', e);
  }
  return { ...defaultGuardianProfile };
}

export function saveGuardianProfile(profile: FamilyGuardianProfile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GUARDIAN_PROFILE, JSON.stringify(profile));
  } catch (e) {
    console.error('Error saving guardian profile', e);
  }
}

// ----------------------------------------------------
// Indoor Sensor Readings
// ----------------------------------------------------
export function loadIndoorReadings(): IndoorSensorReading[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INDOOR_READINGS);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Error loading indoor readings', e);
  }
  return [];
}

export function saveIndoorReading(reading: IndoorSensorReading): void {
  try {
    const readings = loadIndoorReadings();
    readings.unshift(reading);
    // Keep max 20 readings locally
    const trimmed = readings.slice(0, 20);
    localStorage.setItem(STORAGE_KEYS.INDOOR_READINGS, JSON.stringify(trimmed));
  } catch (e) {
    console.error('Error saving indoor reading', e);
  }
}

export function clearIndoorReadings(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.INDOOR_READINGS);
  } catch (e) {
    console.error('Error clearing indoor readings', e);
  }
}

// ----------------------------------------------------
// Activity Exposure History
// ----------------------------------------------------
export function loadExposureHistory(): ActivityExposureRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.EXPOSURE_HISTORY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Error loading exposure history', e);
  }
  return [];
}

export function saveExposureRecord(record: ActivityExposureRecord): void {
  try {
    const history = loadExposureHistory();
    history.unshift(record);
    const trimmed = history.slice(0, 30);
    localStorage.setItem(STORAGE_KEYS.EXPOSURE_HISTORY, JSON.stringify(trimmed));
  } catch (e) {
    console.error('Error saving exposure record', e);
  }
}

export function clearExposureHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.EXPOSURE_HISTORY);
  } catch (e) {
    console.error('Error clearing exposure history', e);
  }
}

// ----------------------------------------------------
// Tracked Daily Routine Actions
// ----------------------------------------------------
export interface TrackedActionStatus {
  slot_id: string;
  action_id: string;
  status: 'completed' | 'skipped' | 'rescheduled';
  reason?: string;
  updated_at: string;
}

export function loadTrackedActions(): Record<string, TrackedActionStatus> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRACKED_ACTIONS);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Error loading tracked actions', e);
  }
  return {};
}

export function saveTrackedAction(item: TrackedActionStatus): void {
  try {
    const current = loadTrackedActions();
    current[`${item.slot_id}_${item.action_id}`] = item;
    localStorage.setItem(STORAGE_KEYS.TRACKED_ACTIONS, JSON.stringify(current));
  } catch (e) {
    console.error('Error saving tracked action', e);
  }
}

export function clearTrackedActions(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.TRACKED_ACTIONS);
  } catch (e) {
    console.error('Error clearing tracked actions', e);
  }
}

// ----------------------------------------------------
// Family Air Twin Accepted Routine Slots
// ----------------------------------------------------
export function loadTwinAcceptedSlots(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TWIN_ACCEPTED_SLOTS);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore storage errors
  }
  return {};
}

export function saveTwinAcceptedSlots(map: Record<string, boolean>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.TWIN_ACCEPTED_SLOTS, JSON.stringify(map));
  } catch (e) {
    console.error('Error saving accepted twin slots', e);
  }
}

// ----------------------------------------------------
// Community Reports Local Persistence (Offline-resilient)
// ----------------------------------------------------
export function loadCommunityReportsLocal<T = any>(city: string): T[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COMMUNITY_REPORTS_LOCAL);
    if (!raw) return [];
    const list = JSON.parse(raw) as Array<Record<string, any>>;
    return list.filter((item) => String(item.city || '').toLowerCase() === city.toLowerCase()) as T[];
  } catch {
    return [];
  }
}

export function saveCommunityReportLocal(entry: Record<string, any>): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COMMUNITY_REPORTS_LOCAL);
    const list = raw ? (JSON.parse(raw) as Array<Record<string, any>>) : [];
    const filtered = list.filter((r) => r.report_id !== entry.report_id);
    filtered.unshift(entry);
    localStorage.setItem(STORAGE_KEYS.COMMUNITY_REPORTS_LOCAL, JSON.stringify(filtered.slice(0, 50)));
  } catch (e) {
    console.error('Error saving local community report', e);
  }
}

// ----------------------------------------------------
// User-Defined AQI Threshold Alert Configuration
// ----------------------------------------------------
export const defaultAqiAlertConfig: AqiAlertConfig = {
  enabled: true,
  threshold: 150,
  showPushToast: true,
};

export function loadAqiAlertConfig(): AqiAlertConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AQI_ALERT_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      const threshold = Number(parsed.threshold);
      return {
        enabled: parsed.enabled !== false,
        threshold: Number.isFinite(threshold) ? Math.min(450, Math.max(50, Math.round(threshold))) : 150,
        showPushToast: parsed.showPushToast !== false,
      };
    }
  } catch (e) {
    console.error('Error loading AQI alert config', e);
  }
  return { ...defaultAqiAlertConfig };
}

export function saveAqiAlertConfig(config: AqiAlertConfig): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AQI_ALERT_CONFIG, JSON.stringify(config));
  } catch (e) {
    console.error('Error saving AQI alert config', e);
  }
}

// ----------------------------------------------------
// Map Avatar Preference (Explicit User Choice Only — Never Inferred from Name)
// ----------------------------------------------------
export function loadAvatarPreference(): AvatarPreference {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.AVATAR_PREFERENCE);
    if (val === 'male' || val === 'female' || val === 'neutral') {
      return val;
    }
  } catch {
    // ignore storage errors
  }
  return 'neutral';
}

export function saveAvatarPreference(pref: AvatarPreference): void {
  try {
    localStorage.setItem(STORAGE_KEYS.AVATAR_PREFERENCE, pref);
  } catch (e) {
    console.error('Error saving avatar preference', e);
  }
}

// ----------------------------------------------------
// Consent-Gated User-Selected Map Pin Coordinates
// ----------------------------------------------------
export function hasMapLocationConsent(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.MAP_LOCATION_CONSENT) === 'true';
  } catch {
    return false;
  }
}

export function setMapLocationConsent(consented: boolean): void {
  try {
    if (consented) {
      localStorage.setItem(STORAGE_KEYS.MAP_LOCATION_CONSENT, 'true');
    } else {
      localStorage.removeItem(STORAGE_KEYS.MAP_LOCATION_CONSENT);
      localStorage.removeItem(STORAGE_KEYS.SELECTED_MAP_LOCATION);
    }
  } catch (e) {
    console.error('Error updating map location consent', e);
  }
}

export function loadSelectedMapLocation(): UserSelectedMapLocation | null {
  try {
    if (!hasMapLocationConsent()) return null;
    const raw = localStorage.getItem(STORAGE_KEYS.SELECTED_MAP_LOCATION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSelectedMapLocation>;
    if (
      typeof parsed.latitude === 'number' &&
      typeof parsed.longitude === 'number' &&
      Number.isFinite(parsed.latitude) &&
      Number.isFinite(parsed.longitude) &&
      parsed.latitude >= -90 &&
      parsed.latitude <= 90 &&
      parsed.longitude >= -180 &&
      parsed.longitude <= 180
    ) {
      return {
        latitude: parsed.latitude,
        longitude: parsed.longitude,
        selectedAt: parsed.selectedAt || new Date().toISOString(),
        label: parsed.label || 'User-Selected Location',
        isVerifiedAddress: false,
      };
    }
  } catch {
    // ignore parse errors
  }
  return null;
}

export function saveSelectedMapLocation(loc: UserSelectedMapLocation | null): void {
  try {
    if (!loc || !hasMapLocationConsent()) {
      localStorage.removeItem(STORAGE_KEYS.SELECTED_MAP_LOCATION);
      return;
    }
    localStorage.setItem(STORAGE_KEYS.SELECTED_MAP_LOCATION, JSON.stringify(loc));
  } catch (e) {
    console.error('Error saving selected map location', e);
  }
}

export function clearSelectedMapLocation(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.SELECTED_MAP_LOCATION);
  } catch (e) {
    console.error('Error clearing selected map location', e);
  }
}


