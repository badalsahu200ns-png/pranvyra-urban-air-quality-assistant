# PRANVYRA — Firebase Integration Discovery & Readiness Audit

**Document:** `docs/FIREBASE_INTEGRATION_DISCOVERY.md`  
**Audit Date:** 2026-11-29  
**Repository:** `D:\PRANVYR`  
**Execution Mode:** Implementation Mode — Phase 1A Complete  
**Status:** Phase 1A Verified (See `docs/FIREBASE_PHASE_1A_REPORT.md` for full implementation status)  

---

## 1. Executive Summary

This discovery audit evaluates the readiness of the **PRANVYRA** platform for full Firebase services integration (Firebase AI Logic, App Check, Remote Config, and Firebase MCP server tooling).

PRANVYRA is designed as an open-access, zero-authentication public clean-air intelligence platform. **Per user directive, no user login or logout features will be introduced.** All cloud intelligence, on-device Gemini Nano inference, and telemetry features function with zero friction for Indian households.

Existing uncommitted changes in git have been inspected and will be 100% preserved.

---

## 2. Dependency Audit

### 2.1 Existing Dependencies (`frontend/package.json`)
The frontend already contains key dependencies:
- **`firebase`**: `^13.4.0` (Installed in `node_modules/firebase`; includes `firebase/app`, `firebase/ai`, `firebase/app-check`, `firebase/remote-config`, `firebase/firestore`, etc.)
- **`leaflet`**: `^1.9.4` & `@types/leaflet`: `^1.9.8`
- **`maplibre-gl`**: `^6.20.0`
- **`lucide-react`**: `^0.359.0`
- **`recharts`**: `^2.12.3`
- **`@elevenlabs/react`**: `^1.22.1`
- **`react`** & **`react-dom`**: `^18.2.0`
- **`vite`**: `^5.1.6`

### 2.2 Missing or Recommended Dependencies
- **Firebase CLI & MCP Server**: No extra project dependencies required. `npx firebase-tools@latest mcp` is executed on demand or configured in the Antigravity MCP settings.
- **Chrome Built-in AI (Gemini Nano)**: Web-native `window.ai` / `window.model` Prompt API supported directly by Chromium browsers (Chrome 128+ Canary / Dev / Stable flags). Ambient TypeScript interfaces are already typed in `frontend/src/services/firebase/hybridTypes.ts`.

---

## 3. Entry Points & Environment Configuration

### 3.1 React Entry Point
- **`frontend/index.html`**: Points to `<script type="module" src="/src/main.tsx"></script>`.
- **`frontend/src/main.tsx`**: Renders `<App />` inside `React.StrictMode` into `#root`.

### 3.2 Vite Configuration (`frontend/vite.config.ts`)
- Configured with `@vitejs/plugin-react`.
- Dev server runs on port `5173` with `host: true`.
- Exposes all variables prefixed with `VITE_` via `import.meta.env.*`.

### 3.3 Required Environment Variables (`frontend/.env.example`)
Client-side variables needed in `frontend/.env` (no private API keys exposed to browser):
```bash
# FastAPI backend gateway
VITE_API_BASE_URL=http://localhost:8000

# Firebase AI Logic & Cloud Fallback Configuration
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=pranvyra-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=pranvyra-project
VITE_FIREBASE_STORAGE_BUCKET=pranvyra-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Firebase App Check Security
VITE_FIREBASE_APPCHECK_SITE_KEY=           # reCAPTCHA v3 site key for production
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=        # Debug token GUID for local development

# Map Provider Selection
VITE_MAP_PROVIDER=openfreemap              # 'openfreemap' or 'leaflet_osm'
```

> **Security Rule (P0 Preservation):** Server-side LLM keys (`GEMINI_API_KEY`, `ELEVENLABS_API_KEY`) stay strictly in `backend/.env` and are never exposed through `VITE_` variables.

---

## 4. Existing Firebase & Hybrid AI Architecture

The repository already has foundational Firebase architecture prepared under `frontend/src/services/firebase/`:
1. **`firebaseApp.ts`**: Idempotent Firebase app initialization (`getOrInitializeFirebaseApp`). Verifies required keys without throwing runtime errors if unconfigured.
2. **`firebaseAI.ts`**: Implements official Firebase AI Logic:
   `initializeApp() ➔ initializeAppCheck() ➔ getAI(app, { backend: new GoogleAIBackend() }) ➔ getGenerativeModel({ mode: InferenceMode.PREFER_ON_DEVICE })`.
3. **`firebaseAppCheck.ts`**: Enforces App Check before AI initialization. Uses `CustomProvider` / debug token in local dev, and `ReCaptchaV3Provider` in production. Supports automatic token refresh.
4. **`remoteConfig.ts`**: Fetches dynamic parameters with offline fallback:
   - `hybrid_ai_enabled` (default: `true`)
   - `hybrid_prefer_on_device` (default: `true`)
   - `hybrid_briefing_enabled` (default: `true`)
   - `hybrid_family_guardian_enabled` (default: `true`)
   - `hybrid_community_classification_enabled` (default: `true`)
   - `hybrid_max_output_tokens` (default: `1024`)
5. **`hybridInference.ts`**: Dual-pipeline orchestrator:
   - On-device Gemini Nano (via Chrome Prompt API) ➔ zero latency, 100% private, zero network.
   - Cloud Gemini 2.5 Flash (via Firebase AI Logic) ➔ verified by App Check when on-device is unavailable.
   - Transparent metadata tracking: `inferenceSource` (`ON_DEVICE` vs `IN_CLOUD`), latency in ms, and download progress.
6. **`HybridIntelligence.tsx`**: Interactive UI module displaying engine state, active inference source, latency, App Check badge, and 4 clean-air experiences.

---

## 5. Navigation & Tab Architecture Plan

The user requested:
> *"don't remove anything features and tab just arrange the tab according to related field and we implemented Component Purpose: Firebase AI Logic, Gemini Nano, Cloud Gemini, Firebase App Check, Remote Config, Hybrid Intelligence UI. Add a digital with analog clock in main page. Please don't add login and logout features."*

### 5.1 Tab Reorganization (Categorized without removing any tab)
All 9 existing tabs will be preserved and grouped semantically in the navigation:

| Category | Tabs | Description |
| :--- | :--- | :--- |
| **Air & Atmospheric Intelligence** | `overview`<br>`air-intelligence` | Live NAQI, CPCB sub-indices, Diurnal curves, Interactive Map, and Weather/Inversion |
| **Family & Health Protection** | `family-planner`<br>`indoor-air`<br>`daily-routine` | Vulnerable group defense, ₹1,000 indoor audit, Commute & ventilation timing |
| **Artificial Intelligence** | `ai-copilot`<br>`hybrid-ai` | Conversational Gemini Copilot & Firebase AI Logic (Nano + Cloud Fallback) |
| **Community & Action** | `community`<br>`green-impact` | Citizen pollution reports & Carbon/fuel avoided-cost calculator |

### 5.2 Main Page (Overview) Enhancements
- **Dual Clock (Digital + Analog Clock)**:
  - Embed in the Overview hero banner or quick status bar.
  - Displays real-time Indian Standard Time (IST) with live seconds hand, hour/minute markers, and digital 24h/12h readout.
  - Connects to diurnal atmospheric patterns (e.g., highlighting morning inversion peak 6:00 AM - 8:30 AM and afternoon ventilation window 12:30 PM - 3:30 PM).

### 5.3 Map & Exact User Location Capture + Fog/Visibility Intelligence
- **Exact Location Capture**:
  - Leverages browser Geolocation (`navigator.geolocation.getCurrentPosition`) with high accuracy enabled upon user consent.
  - Maps user coordinates to nearest CPCB CAAQMS monitoring station with distance calculation.
- **Fog & Inversion Visibility Alerts**:
  - Uses existing Open-Meteo weather telemetry (`relative_humidity`, `temperature_c`, `dew_point_c`, `weather_code`, `visibility_m`).
  - Automatically identifies **Radiation Fog**, **Smog (Smoke + Fog)**, and **Low Visibility (< 1000m)**.
  - Displays prominent visual badges and notifications when high humidity (> 80%) + low temperature (< 18°C) + calm wind (< 5 km/h) trap toxic particulate matter at breathing level.

---

## 6. Firebase Authentication & Credentials Guidance

The user asked:
> *"where you need my login credential show me i'll login in take you inside my login firebase."*

### Clarification on Credentials:
1. **Never Share Google / Firebase Account Passwords:**
   - Under no circumstances should you paste your Google account password or personal login credentials in chat or into the codebase.
2. **Where You Log In (Firebase CLI / MCP Server):**
   - You log in locally on your own machine by running:
     ```bash
     npx firebase login
     ```
   - This opens a secure Google OAuth consent window in your personal browser. Once authenticated, Google securely stores your CLI OAuth token in your machine's user directory (`~/.config/configstore/firebase-tools.json`). Antigravity / Firebase MCP server can then access your Firebase projects securely without knowing your password.
3. **Where Web App Configuration is Placed:**
   - In the [Firebase Console](https://console.firebase.google.com/), open your project ➔ Project Settings ➔ Your apps ➔ Web app (`</>`).
   - Copy the public web configuration keys into `frontend/.env`:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_APP_ID`
   - These are public Firebase client identifiers, NOT administrative master keys.
4. **App Check Token:**
   - In Firebase Console ➔ App Check ➔ Apps ➔ Manage Debug Tokens, generate a token and put it in `VITE_FIREBASE_APPCHECK_DEBUG_TOKEN` in `frontend/.env`.

---

## 7. Existing Code Preservation & Safety Checklist

- [x] **CPCB Indian NAQI Standard**: Exact breakpoint calculations (0-500) and pollutant dominance are preserved.
- [x] **ElevenLabs Voice Integration**: Real-time voice agent and conversational flows remain untouched.
- [x] **Zero-Auth Requirement**: No login, sign-in, sign-up, or logout screens/buttons will be added to the UI.
- [x] **Uncommitted Git Changes**: All 13 modified files and untracked files are intact.

---

## 8. Conclusion & Next Steps

The discovery audit confirms that the PRANVYRA frontend is fully compatible with Firebase AI Logic and the requested features.

Once approved to proceed:
1. Configure Firebase MCP server in Antigravity settings (`npx -y firebase-tools@latest mcp`).
2. Add the Digital + Analog Clock to `OverviewDashboard.tsx`.
3. Group and style the navigation tabs in `Header.tsx` without deleting any tab.
4. Enhance the Map & exact location module with fog, smog, and low-visibility atmospheric detection.
