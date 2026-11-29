/**
 * PRANVYRA — Firebase App Check Security Layer
 *
 * Enforces verified origins before Firebase AI Logic calls.
 * - Must initialize BEFORE Firebase AI Logic is instantiated.
 * - Supports explicit development debug token / provider.
 * - Enforces reCAPTCHA v3 / Enterprise in production.
 * - Configures automatic token refresh.
 * - No silent App Check bypass: returns clear status indicating security state.
 */

import { FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  CustomProvider,
  AppCheck,
} from 'firebase/app-check';
import { AppCheckStatus } from './hybridTypes';

export interface AppCheckInitializationResult {
  status: AppCheckStatus;
  instance: AppCheck | null;
  message: string;
}

let cachedAppCheck: AppCheck | null = null;
let appCheckStatus: AppCheckStatus = 'uninitialized';

export function getAppCheckStatus(): AppCheckStatus {
  return appCheckStatus;
}

export function getAppCheckInstance(): AppCheck | null {
  return cachedAppCheck;
}

/**
 * Initializes App Check on the given FirebaseApp.
 * Must be executed prior to any Firebase AI Logic service creation.
 */
export async function initializeAppCheckService(app: FirebaseApp): Promise<AppCheckInitializationResult> {
  if (cachedAppCheck) {
    return {
      status: appCheckStatus,
      instance: cachedAppCheck,
      message: 'App Check already initialized.',
    };
  }

  const isDev = import.meta.env.DEV;
  const siteKey = import.meta.env.VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY || import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
  const debugToken = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;

  // Development Environment: Explicit Debug Provider / Token
  if (isDev) {
    try {
      if (typeof window !== 'undefined') {
        // Configure global debug token if provided, or allow automatic debug token generation
        (window as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken || true;
      }

      // If a reCAPTCHA key is also provided in dev, use ReCaptchaV3Provider, otherwise CustomProvider with debug token
      if (siteKey && siteKey.trim() !== '') {
        cachedAppCheck = initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(siteKey),
          isTokenAutoRefreshEnabled: true,
        });
        appCheckStatus = 'active';
      } else {
        cachedAppCheck = initializeAppCheck(app, {
          provider: new CustomProvider({
            getToken: async () => {
              const tokenValue = typeof debugToken === 'string' && debugToken.trim() !== ''
                ? debugToken
                : 'DEV_DEBUG_APPCHECK_TOKEN';
              return {
                token: tokenValue,
                expireTimeMillis: Date.now() + 60 * 60 * 1000,
              };
            },
          }),
          isTokenAutoRefreshEnabled: true,
        });
        appCheckStatus = 'debug';
      }

      return {
        status: appCheckStatus,
        instance: cachedAppCheck,
        message: appCheckStatus === 'debug'
          ? 'App Check initialized with development debug provider.'
          : 'App Check initialized with reCAPTCHA v3 in development mode.',
      };
    } catch (err) {
      console.warn('App Check initialization failed in dev mode:', err);
      appCheckStatus = 'failed';
      return {
        status: 'failed',
        instance: null,
        message: err instanceof Error ? err.message : 'Unknown App Check initialization error',
      };
    }
  }

  // Production Environment: Enforce reCAPTCHA Site Key
  if (!siteKey || siteKey.trim() === '' || siteKey.includes('your-')) {
    appCheckStatus = 'unconfigured';
    return {
      status: 'unconfigured',
      instance: null,
      message: 'Production App Check requires VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY.',
    };
  }

  try {
    cachedAppCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
    appCheckStatus = 'active';

    return {
      status: 'active',
      instance: cachedAppCheck,
      message: 'App Check active with production reCAPTCHA v3 provider.',
    };
  } catch (err) {
    console.error('App Check initialization failed in production:', err);
    appCheckStatus = 'failed';
    return {
      status: 'failed',
      instance: null,
      message: err instanceof Error ? err.message : 'App Check production initialization failed',
    };
  }
}
