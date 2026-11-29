/**
 * PRANVYRA — Idempotent Firebase App Initialization
 *
 * Reads configuration strictly from Vite environment variables.
 * Never invents credentials. If unconfigured, safely informs callers
 * without crashing the application.
 */

import { initializeApp, getApps, getApp, FirebaseApp, FirebaseOptions } from 'firebase/app';
import { FirebaseConnectionStatus } from './hybridTypes';

export interface FirebaseConfigStatus {
  isConfigured: boolean;
  status: FirebaseConnectionStatus;
  missingFields: string[];
  projectId?: string;
  appId?: string;
}

const REQUIRED_CONFIG_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

/**
 * Inspects environment variables to determine if required Firebase keys are supplied.
 */
export function getFirebaseConfigStatus(): FirebaseConfigStatus {
  const missing: string[] = [];

  for (const key of REQUIRED_CONFIG_KEYS) {
    const val = import.meta.env[key];
    if (!val || typeof val !== 'string' || val.trim() === '' || val.includes('your-') || val.includes('YOUR_')) {
      missing.push(key);
    }
  }

  const isConfigured = missing.length === 0;
  return {
    isConfigured,
    status: isConfigured ? 'configured' : 'unconfigured',
    missingFields: missing,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || undefined,
    appId: import.meta.env.VITE_FIREBASE_APP_ID || undefined,
  };
}

/**
 * Returns FirebaseOptions constructed strictly from environment variables.
 */
function buildFirebaseOptions(): FirebaseOptions | null {
  const status = getFirebaseConfigStatus();
  if (!status.isConfigured) {
    return null;
  }

  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || undefined,
  };
}

let cachedFirebaseApp: FirebaseApp | null = null;

/**
 * Idempotently initializes and returns the default FirebaseApp instance.
 * Returns null if required environment configuration is missing.
 */
export function getOrInitializeFirebaseApp(): FirebaseApp | null {
  if (cachedFirebaseApp) {
    return cachedFirebaseApp;
  }

  const existingApps = getApps();
  if (existingApps.length > 0) {
    cachedFirebaseApp = getApp();
    return cachedFirebaseApp;
  }

  const options = buildFirebaseOptions();
  if (!options) {
    return null;
  }

  try {
    cachedFirebaseApp = initializeApp(options);
    return cachedFirebaseApp;
  } catch (err) {
    console.warn('Firebase initializeApp failed:', err);
    return null;
  }
}
