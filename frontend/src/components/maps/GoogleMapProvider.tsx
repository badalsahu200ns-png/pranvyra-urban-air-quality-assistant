import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { Language } from '../../types';
import { fetchMapsClientConfig } from '../../services/api';

export type GoogleMapsLoadStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'missing_key'
  | 'invalid_key'
  | 'auth_error'
  | 'error';

export interface GoogleMapsLoadedLibraries {
  maps: google.maps.MapsLibrary;
  marker: google.maps.MarkerLibrary;
}

export interface GoogleMapContextValue {
  status: GoogleMapsLoadStatus;
  isLoaded: boolean;
  isLoading: boolean;
  isKeyPresent: boolean;
  error: string | null;
  mapId: string;
  mapsLibrary: google.maps.MapsLibrary | null;
  markerLibrary: google.maps.MarkerLibrary | null;
  retry: () => void;
}

// ============================================================================
// Application-Lifecycle Singleton Loader State
// Guarantees `@googlemaps/js-api-loader` configures options and loads the
// Google Maps JavaScript API strictly ONCE for the lifetime of the browser tab.
// ============================================================================
let singletonOptionsApplied = false;
let singletonAuthFailed = false;
let singletonResolvedMapId = 'DEMO_MAP_ID';
let singletonLibraries: GoogleMapsLoadedLibraries | null = null;
let singletonLoadPromise: Promise<GoogleMapsLoadedLibraries> | null = null;

function sanitizeMapId(rawMapId: string | undefined, apiKey: string): string {
  const candidate = (rawMapId || '').trim();
  if (!candidate) return 'DEMO_MAP_ID';
  const lower = candidate.toLowerCase();
  if (
    candidate === apiKey ||
    candidate.startsWith('AIza') ||
    /\s/.test(candidate) ||
    lower.includes('your_map_id') ||
    lower.includes('your_google_maps') ||
    lower.includes('placeholder') ||
    lower === 'undefined' ||
    lower === 'null'
  ) {
    return 'DEMO_MAP_ID';
  }
  return candidate;
}

function isPlaceholderOrMalformedKey(rawKey: string): boolean {
  const k = rawKey.trim();
  if (!k) return false;
  const lower = k.toLowerCase();
  if (
    lower.includes('your_google_maps') ||
    lower.includes('your_api_key') ||
    lower.includes('placeholder') ||
    lower === 'changeme' ||
    lower === 'undefined' ||
    lower === 'null'
  ) {
    return true;
  }
  // Google Maps browser API keys are non-whitespace tokens of at least 20 characters
  return /\s/.test(k) || k.length < 20;
}

async function resolveGoogleMapsCredentials(): Promise<{
  apiKey: string;
  mapId: string;
}> {
  const viteEnvKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const viteMapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || '').trim();

  if (viteEnvKey) {
    return {
      apiKey: viteEnvKey,
      mapId: sanitizeMapId(viteMapId, viteEnvKey),
    };
  }

  const runtimeCfg = await fetchMapsClientConfig();
  const apiKey = (runtimeCfg.apiKey || '').trim();
  return {
    apiKey,
    mapId: sanitizeMapId(runtimeCfg.mapId || viteMapId, apiKey),
  };
}

async function loadGoogleMapsOnce(
  language: Language
): Promise<{
  status: GoogleMapsLoadStatus;
  libraries: GoogleMapsLoadedLibraries | null;
  mapId: string;
  isKeyPresent: boolean;
  error: string | null;
}> {
  if (singletonLibraries && !singletonAuthFailed) {
    return {
      status: 'ready',
      libraries: singletonLibraries,
      mapId: singletonResolvedMapId,
      isKeyPresent: true,
      error: null,
    };
  }

  const { apiKey, mapId } = await resolveGoogleMapsCredentials();
  singletonResolvedMapId = mapId;

  if (!apiKey) {
    return {
      status: 'missing_key',
      libraries: null,
      mapId,
      isKeyPresent: false,
      error:
        'VITE_GOOGLE_MAPS_API_KEY is not configured. Add a valid Maps JavaScript API key to enable interactive Google Maps.',
    };
  }

  if (isPlaceholderOrMalformedKey(apiKey)) {
    return {
      status: 'invalid_key',
      libraries: null,
      mapId,
      isKeyPresent: true,
      error:
        'VITE_GOOGLE_MAPS_API_KEY appears to be a placeholder or malformed key. Replace it with a valid Google Maps JavaScript API key.',
    };
  }

  if (!singletonLoadPromise) {
    if (!singletonOptionsApplied) {
      setOptions({
        key: apiKey,
        v: 'weekly',
        language: language === 'hi' ? 'hi' : 'en',
        region: 'IN',
        mapIds: [mapId],
      });
      singletonOptionsApplied = true;
    }

    singletonLoadPromise = Promise.all([
      importLibrary('maps'),
      importLibrary('marker'),
    ])
      .then(([maps, marker]) => {
        const loaded: GoogleMapsLoadedLibraries = { maps, marker };
        singletonLibraries = loaded;
        singletonAuthFailed = false;
        return loaded;
      })
      .catch((err) => {
        // Clear failed promise so user-triggered retry can attempt reloading cleanly
        singletonLoadPromise = null;
        throw err;
      });
  }

  try {
    const libraries = await singletonLoadPromise;
    return {
      status: 'ready',
      libraries,
      mapId: singletonResolvedMapId,
      isKeyPresent: true,
      error: null,
    };
  } catch (err: unknown) {
    const rawMessage =
      err instanceof Error
        ? err.message
        : 'Failed to load Google Maps JavaScript API.';
    const looksLikeInvalidKey =
      /InvalidKeyMapError|ApiNotActivatedMapError|RefererNotAllowedMapError|auth/i.test(
        rawMessage
      );
    return {
      status: looksLikeInvalidKey ? 'invalid_key' : 'error',
      libraries: null,
      mapId: singletonResolvedMapId,
      isKeyPresent: true,
      error: looksLikeInvalidKey
        ? 'Google Maps JavaScript API rejected VITE_GOOGLE_MAPS_API_KEY. Verify the key value, enabled APIs, and referrer restrictions.'
        : rawMessage,
    };
  }
}

const GoogleMapContext = createContext<GoogleMapContextValue | null>(null);

interface GoogleMapProviderProps {
  language?: Language;
  children: React.ReactNode;
}

export const GoogleMapProvider: React.FC<GoogleMapProviderProps> = ({
  language = 'en',
  children,
}) => {
  const [status, setStatus] = useState<GoogleMapsLoadStatus>(
    singletonLibraries ? 'ready' : 'loading'
  );
  const [libraries, setLibraries] = useState<GoogleMapsLoadedLibraries | null>(
    singletonLibraries
  );
  const [mapId, setMapId] = useState<string>(singletonResolvedMapId);
  const [isKeyPresent, setIsKeyPresent] = useState<boolean>(
    Boolean(singletonLibraries || import.meta.env.VITE_GOOGLE_MAPS_API_KEY)
  );
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<number>(0);

  // Freeze initial language so changing app UI language never triggers a duplicate script load
  const initialLangRef = useRef<Language>(language);

  useEffect(() => {
    let active = true;

    if (singletonLibraries && !singletonAuthFailed) {
      setLibraries(singletonLibraries);
      setMapId(singletonResolvedMapId);
      setIsKeyPresent(true);
      setStatus('ready');
      setError(null);
      return;
    }

    setStatus('loading');
    setError(null);

    loadGoogleMapsOnce(initialLangRef.current).then((result) => {
      if (!active) return;
      setStatus(result.status);
      setLibraries(result.libraries);
      setMapId(result.mapId);
      setIsKeyPresent(result.isKeyPresent);
      setError(result.error);
    });

    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    const handleQuotaFailure = () => {
      setStatus((prev) =>
        prev === 'invalid_key' || prev === 'missing_key'
          ? prev
          : 'auth_error'
      );
      setError((prev) =>
        prev ||
        'Google Maps Platform authentication or quota check failed. Verify VITE_GOOGLE_MAPS_API_KEY restrictions and quota limits.'
      );
    };

    const handleAuthError = (ev: Event) => {
      singletonAuthFailed = true;
      singletonLibraries = null;
      singletonLoadPromise = null;
      const detail = (ev as CustomEvent<{ reason?: string; message?: string }>).detail;
      const nextStatus: GoogleMapsLoadStatus =
        detail?.reason === 'missing_key' ? 'missing_key' : 'invalid_key';
      setStatus(nextStatus);
      setLibraries(null);
      setError(
        detail?.message ||
          'VITE_GOOGLE_MAPS_API_KEY is invalid or not authorized for the Maps JavaScript API.'
      );
    };

    window.addEventListener('gmp-quota-exceeded', handleQuotaFailure);
    window.addEventListener('gmp-auth-error', handleAuthError);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaFailure);
      window.removeEventListener('gmp-auth-error', handleAuthError);
    };
  }, []);

  const retry = useCallback(() => {
    if (!singletonLibraries || singletonAuthFailed) {
      singletonAuthFailed = false;
      singletonLibraries = null;
      singletonLoadPromise = null;
    }
    setAttempt((n) => n + 1);
  }, []);

  const value = useMemo<GoogleMapContextValue>(
    () => ({
      status,
      isLoaded: status === 'ready' && libraries !== null,
      isLoading: status === 'loading' || status === 'idle',
      isKeyPresent,
      error,
      mapId,
      mapsLibrary: libraries?.maps ?? null,
      markerLibrary: libraries?.marker ?? null,
      retry,
    }),
    [status, libraries, isKeyPresent, error, mapId, retry]
  );

  return (
    <GoogleMapContext.Provider value={value}>
      {children}
    </GoogleMapContext.Provider>
  );
};

export function useGoogleMaps(): GoogleMapContextValue {
  const ctx = useContext(GoogleMapContext);
  if (!ctx) {
    throw new Error('useGoogleMaps must be used inside a <GoogleMapProvider>.');
  }
  return ctx;
}

export function useOptionalGoogleMaps(): GoogleMapContextValue | null {
  return useContext(GoogleMapContext);
}
