# PRANVYRA — Firebase AI Logic Hybrid Inference Architecture

## 1. Executive Summary

PRANVYRA ("प्राणवीरा") integrates **Firebase AI Logic** to deliver privacy-first, on-device generative environmental intelligence paired with a resilient, App Check-verified cloud fallback.

By orchestrating Chrome's Built-in AI (**Gemini Nano**) on supported devices and falling back seamlessly to Google's **Gemini 2.5 Flash** through Firebase AI Logic, PRANVYRA provides instantaneous, private clean-air guidance for Indian citizens without leaking sensitive personal daily routine prompts to external servers.

---

## 2. End-to-End Pipeline Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                          USER REQUEST & TELEMETRY                      │
│   • CPCB Indian NAQI standard (0-500) • Open-Meteo Weather             │
│   • GPS Coordinates / Indian City Registry • Household Demographics   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        FIREBASE APP CHECK GATEWAY                      │
│   • Development: Explicit Debug Token / CustomProvider                │
│   • Production: reCAPTCHA v3 / Enterprise Verified Origin              │
│   • Automatic Token Refresh Enabled (Token Refresh Daemon)             │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                     FIREBASE AI LOGIC ORCHESTRATOR                     │
│   • initializeApp() ➔ initializeAppCheck() ➔ getAI()                  │
│   • Backend: GoogleAIBackend()                                         │
│   • Model: getGenerativeModel({ mode: InferenceMode.PREFER_ON_DEVICE }) │
│   • Remote Config Parameter Controls (Token limits & feature flags)    │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                     ┌──────────────┴──────────────┐
                     ▼                             ▼
      ┌─────────────────────────────┐┌─────────────────────────────┐
      │   ON-DEVICE GEMINI NANO     ││   CLOUD FALLBACK (GEMINI)   │
      │   • Chrome Built-in AI      ││   • Gemini 2.5 Flash        │
      │   • Prompt API              ││   • Zero API key exposure   │
      │   • Zero network transfer   ││   • App Check verified      │
      │   • Gesture-triggered init  ││   • Resilient timeout       │
      │   • inferenceSource:        ││   • inferenceSource:        │
      │     'ON_DEVICE'             ││     'IN_CLOUD'              │
      └──────────────┬──────────────┘└──────────────┬──────────────┘
                     │                             │
                     └──────────────┬──────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                 DOMAIN SAFETY & VERIFICATION POST-PROCESSOR            │
│   • CPCB NAQI sub-index calculations NEVER modified                    │
│   • AirSafe physical exposure dose (C × t) strictly preserved          │
│   • Community pollution complaints remain strictly UNVERIFIED          │
│   • Non-diagnostic medical disclaimer enforced                         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      HYBRID INTELLIGENCE UI DISPLAY                    │
│   • Verified Result Card                                               │
│   • Explicit Origin Tag: [ON-DEVICE AI] vs [CLOUD AI]                  │
│   • Precise Inference Latency (ms)                                     │
│   • Full Telemetry & Download Progress in Initialization Centre       │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Core Modules & Component Architecture

### 3.1 Services (`frontend/src/services/firebase/`)
* **`firebaseApp.ts`**: Idempotent Firebase initialization reading strictly from Vite environment variables (`VITE_FIREBASE_*`). Never invents credentials.
* **`firebaseAppCheck.ts`**: Strict origin verification layer initializing prior to any AI service. Uses `CustomProvider` with debug token in development and `ReCaptchaV3Provider` in production.
* **`firebaseAI.ts`**: Instantiates `getAI()` using `GoogleAIBackend()` and produces `GenerativeModel` instances with `InferenceMode.PREFER_ON_DEVICE`.
* **`hybridInference.ts`**: Central orchestration engine managing `initializeDeviceModel()`, progress tracking, query execution, `inferenceSource` extraction, request cancellation, offline handling, and structured JSON parsing.
* **`hybridModelConfig.ts`**: Centralizes domain system prompts, temperature controls (0.2 for deterministic environmental fidelity), and hard safety constraints.
* **`remoteConfig.ts`**: Dynamic operational parameters with client-side safe defaults.
* **`hybridTypes.ts`**: Strongly typed domain models for all 5 hybrid experiences.

---

## 4. The Five Working Experiences

1. **A. Hybrid AI Initialization Centre**:
   * Inspects and surfaces Firebase connection state, App Check security, browser AI support (`window.ai`), on-device download progress, and last inference telemetry.
   * Features the user-gesture action: **INITIALIZE ON-DEVICE AI**.
2. **B. Private Clean-Air Briefing**:
   * Uses real CPCB NAQI and weather telemetry to generate actionable daily briefings, mask advisories, outdoor exercise windows, and ventilation plans.
3. **C. Family Air Guardian AI**:
   * Evaluates vulnerabilities across 7 demographic groups (infants, children, seniors, asthma patients, pregnant women, pets, outdoor workers) and living conditions (commute, cooking, ventilation).
4. **D. Pollution Exposure Intelligence**:
   * Evaluates cumulative particulate intake ($C \times t$) based on physical activity respiration rates (Rest 6 L/min to Running 55 L/min) and recommends optimal rescheduling windows.
5. **E. Community Report Intelligence**:
   * Citizen pollution complaint triage while strictly enforcing `UNVERIFIED` regulatory status, suggesting appropriate Indian grievance bodies (SAMEER / CPCB / SPCB), and recommending safety precautions downwind.

---

## 5. Security & Privacy Guarantees

* **Zero Client-Side Secrets**: All Firebase configuration is public-safe metadata; all backend LLM and voice secrets remain strictly hosted within the FastAPI environment.
* **No Silent App Check Bypasses**: App Check is strictly evaluated before Firebase AI Logic calls.
* **Honest Provenance**: Responses are tagged with their true origin (`ON_DEVICE` vs `IN_CLOUD`), never simulating local execution when cloud fallback was used.
