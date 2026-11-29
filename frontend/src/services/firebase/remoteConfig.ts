/**
 * PRANVYRA — Firebase Remote Config Management
 *
 * Provides feature flags and operational parameters with resilient safe defaults
 * when offline, unconfigured, or when Remote Config fetch fails.
 */

import { RemoteConfigValues } from './hybridTypes';

export const SAFE_REMOTE_CONFIG_DEFAULTS: RemoteConfigValues = {
  hybrid_ai_enabled: true,
  hybrid_prefer_on_device: true,
  hybrid_briefing_enabled: true,
  hybrid_family_guardian_enabled: true,
  hybrid_community_classification_enabled: true,
  hybrid_max_output_tokens: 1024,
};

let cachedValues: RemoteConfigValues = { ...SAFE_REMOTE_CONFIG_DEFAULTS };
let isRemoteConfigFetched = false;

/**
 * Synchronous accessor for currently active Remote Config values (or safe defaults).
 */
export function getActiveRemoteConfig(): RemoteConfigValues {
  return { ...cachedValues };
}

/**
 * Initializes and fetches Firebase Remote Config with safe fallbacks.
 * Never throws; returns active configuration values.
 */
export async function initializeRemoteConfig(firebaseApp: any | null): Promise<RemoteConfigValues> {
  if (!firebaseApp) {
    return { ...SAFE_REMOTE_CONFIG_DEFAULTS };
  }

  try {
    const { getRemoteConfig, fetchAndActivate, getValue } = await import('firebase/remote-config');
    const remoteConfig = getRemoteConfig(firebaseApp);

    // Apply client-side safe defaults before fetching
    remoteConfig.defaultConfig = {
      hybrid_ai_enabled: SAFE_REMOTE_CONFIG_DEFAULTS.hybrid_ai_enabled,
      hybrid_prefer_on_device: SAFE_REMOTE_CONFIG_DEFAULTS.hybrid_prefer_on_device,
      hybrid_briefing_enabled: SAFE_REMOTE_CONFIG_DEFAULTS.hybrid_briefing_enabled,
      hybrid_family_guardian_enabled: SAFE_REMOTE_CONFIG_DEFAULTS.hybrid_family_guardian_enabled,
      hybrid_community_classification_enabled: SAFE_REMOTE_CONFIG_DEFAULTS.hybrid_community_classification_enabled,
      hybrid_max_output_tokens: SAFE_REMOTE_CONFIG_DEFAULTS.hybrid_max_output_tokens,
    };

    // Set reasonable fetch interval (15 minutes in prod, minimal in dev)
    remoteConfig.settings = {
      minimumFetchIntervalMillis: import.meta.env.DEV ? 10000 : 900000,
      fetchTimeoutMillis: 5000,
    };

    const activated = await fetchAndActivate(remoteConfig);
    if (activated) {
      isRemoteConfigFetched = true;
    }

    cachedValues = {
      hybrid_ai_enabled: getValue(remoteConfig, 'hybrid_ai_enabled').asBoolean(),
      hybrid_prefer_on_device: getValue(remoteConfig, 'hybrid_prefer_on_device').asBoolean(),
      hybrid_briefing_enabled: getValue(remoteConfig, 'hybrid_briefing_enabled').asBoolean(),
      hybrid_family_guardian_enabled: getValue(remoteConfig, 'hybrid_family_guardian_enabled').asBoolean(),
      hybrid_community_classification_enabled: getValue(remoteConfig, 'hybrid_community_classification_enabled').asBoolean(),
      hybrid_max_output_tokens: getValue(remoteConfig, 'hybrid_max_output_tokens').asNumber() || 1024,
    };

    return { ...cachedValues };
  } catch (err) {
    // If remote config fails (e.g., offline, blocked network, unconfigured), continue with safe defaults
    console.info('Firebase Remote Config using safe defaults:', err instanceof Error ? err.message : String(err));
    cachedValues = { ...SAFE_REMOTE_CONFIG_DEFAULTS };
    return { ...SAFE_REMOTE_CONFIG_DEFAULTS };
  }
}
