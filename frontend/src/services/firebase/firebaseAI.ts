/**
 * PRANVYRA — Firebase AI Logic Service & Backend Instantiation
 *
 * Implements the official Firebase AI Logic pipeline:
 * initializeApp()
 *   → initializeAppCheck()
 *   → getAI()
 *   → GoogleAIBackend()
 *   → getGenerativeModel()
 *   → InferenceMode.PREFER_ON_DEVICE
 */

import { FirebaseApp } from 'firebase/app';
import {
  getAI,
  GoogleAIBackend,
  getGenerativeModel,
  InferenceMode,
  GenerativeModel,
  AI,
} from 'firebase/ai';
import { initializeAppCheckService, getAppCheckStatus } from './firebaseAppCheck';
import { HybridModelConfig } from './hybridTypes';
import { DEFAULT_CLOUD_MODEL } from './hybridModelConfig';

let cachedAI: AI | null = null;
const modelCache = new Map<string, GenerativeModel>();

/**
 * Initializes and retrieves the Firebase AI service instance.
 * Ensures App Check is initialized prior to constructing the AI instance.
 */
export async function getOrInitializeAI(app: FirebaseApp): Promise<AI> {
  if (cachedAI) {
    return cachedAI;
  }

  // Enforce App Check initialization before getAI()
  const appCheckStatus = getAppCheckStatus();
  if (appCheckStatus === 'uninitialized') {
    await initializeAppCheckService(app);
  }

  // Instantiate AI service with GoogleAIBackend
  cachedAI = getAI(app, {
    backend: new GoogleAIBackend(),
  });

  return cachedAI;
}

/**
 * Creates or retrieves a cached GenerativeModel configured for hybrid inference.
 * Sets InferenceMode to PREFER_ON_DEVICE (or ONLY_IN_CLOUD if requested by remote config).
 */
export async function getHybridModel(
  app: FirebaseApp,
  config: HybridModelConfig
): Promise<GenerativeModel> {
  const cacheKey = `${config.model}_${config.preferOnDevice !== false}_${config.temperature || 0.2}`;
  if (modelCache.has(cacheKey)) {
    return modelCache.get(cacheKey)!;
  }

  const ai = await getOrInitializeAI(app);

  const mode = config.preferOnDevice !== false
    ? InferenceMode.PREFER_ON_DEVICE
    : InferenceMode.ONLY_IN_CLOUD;

  const model = getGenerativeModel(ai, {
    mode,
    inCloudParams: {
      model: DEFAULT_CLOUD_MODEL,
      systemInstruction: config.systemInstruction,
      generationConfig: {
        temperature: config.temperature ?? 0.2,
        maxOutputTokens: config.maxOutputTokens ?? 1024,
      },
    },
  });

  modelCache.set(cacheKey, model);
  return model;
}
