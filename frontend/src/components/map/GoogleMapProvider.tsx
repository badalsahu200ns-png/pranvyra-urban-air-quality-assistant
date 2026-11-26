import React, { createContext, useContext, useEffect, useState } from 'react';

export type GoogleMapsLoadStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'missing_key'
  | 'auth_error'
  | 'load_error';

interface GoogleMapContextValue {
  status: GoogleMapsLoadStatus;
  errorMessage: string | null;
  apiKeyConfigured: boolean;
  mapId: string | undefined;
}

const GoogleMapContext = createContext<GoogleMapContextValue>({
  status: 'idle',
  errorMessage: null,
  apiKeyConfigured: false,
  mapId: undefined,
});

export function useGoogleMaps(): GoogleMapContextValue {
  return useContext(GoogleMapContext);
}

interface GoogleMapProviderProps {
  children: React.ReactNode;
}

const GOOGLE_MAPS_SCRIPT_ID = 'pranvyra-google-maps-sdk';

export const GoogleMapProvider: React.FC<GoogleMapProviderProps> = ({ children }) => {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const rawMapId = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || '').trim();
  const mapId = rawMapId.length > 0 ? rawMapId : undefined;

  const [status, setStatus] = useState<GoogleMapsLoadStatus>(() => {
    if (!apiKey) return 'missing_key';
    if (typeof window !== 'undefined' && window.google?.maps?.Map) return 'ready';
    return 'loading';
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(() => {
    if (!apiKey) {
      return 'VITE_GOOGLE_MAPS_API_KEY is not configured in frontend/.env.';
    }
    return null;
  });

  useEffect(() => {
    if (!apiKey) {
      setStatus('missing_key');
      setErrorMessage('VITE_GOOGLE_MAPS_API_KEY is not configured in frontend/.env.');
      return;
    }

    if (typeof window === 'undefined') return;

    if (window.google?.maps?.Map) {
      setStatus('ready');
      setErrorMessage(null);
      return;
    }

    let cancelled = false;
    setStatus('loading');
    setErrorMessage(null);

    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (!cancelled) {
        setStatus('auth_error');
        setErrorMessage(
          'Google Maps rejected the API key or billing/quota check (gm_authFailure). Verify Cloud Billing, Maps JavaScript API enablement, and HTTP referrer restrictions.'
        );
      }
      if (typeof prevAuthFailure === 'function') {
        prevAuthFailure();
      }
    };

    window.__pranvyraInitGoogleMaps = () => {
      if (!cancelled) {
        if (window.google?.maps?.Map) {
          setStatus('ready');
          setErrorMessage(null);
        } else {
          setStatus('load_error');
          setErrorMessage('Google Maps script loaded but google.maps.Map is unavailable.');
        }
      }
    };

    const existingScript = document.getElementById(GOOGLE_MAPS_SCRIPT_ID) as HTMLScriptElement | null;
    if (!existingScript) {
      const script = document.createElement('script');
      script.id = GOOGLE_MAPS_SCRIPT_ID;
      script.async = true;
      script.defer = true;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
        apiKey
      )}&v=weekly&libraries=marker&callback=__pranvyraInitGoogleMaps`;
      script.onerror = () => {
        if (!cancelled) {
          setStatus('load_error');
          setErrorMessage(
            'Unable to load Google Maps JavaScript API from maps.googleapis.com. Check network connectivity and referrer restrictions.'
          );
        }
      };
      document.head.appendChild(script);
    }

    const timeoutId = window.setTimeout(() => {
      if (!cancelled && !window.google?.maps?.Map) {
        setStatus('load_error');
        setErrorMessage(
          'Timed out waiting for Google Maps JavaScript API initialization. Verify API key, billing, and network connectivity.'
        );
      }
    }, 10000);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      window.gm_authFailure = prevAuthFailure;
    };
  }, [apiKey]);

  return (
    <GoogleMapContext.Provider
      value={{
        status,
        errorMessage,
        apiKeyConfigured: Boolean(apiKey),
        mapId,
      }}
    >
      {children}
    </GoogleMapContext.Provider>
  );
};
