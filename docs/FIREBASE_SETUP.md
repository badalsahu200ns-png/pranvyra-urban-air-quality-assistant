# PRANVYRA — Firebase Setup & Configuration Guide

This guide details how to configure Firebase AI Logic, App Check, and Remote Config for PRANVYRA.

---

## 1. Create and Configure Firebase Project

1. Navigate to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** and name it (e.g., `pranvyra-clean-air`).
3. (Optional) Enable Google Analytics if desired.
4. Once created, click the **Web icon** (`</>`) to add a Web App.
5. Register the app name (e.g. `PRANVYRA Web`).
6. Copy the Firebase configuration object.

---

## 2. Enable Firebase AI Logic (Gen AI on Firebase)

1. In the Firebase Console left navigation, locate **Build** ➔ **AI Logic** (or Generative AI).
2. Enable the service. Ensure your Firebase project is on the **Blaze (Pay-as-you-go)** plan to allow Gemini API cloud fallback.
3. In the Google Cloud Console for the same project, verify that the **Generative Language API** is enabled.

---

## 3. Configure Firebase App Check

Firebase AI Logic requires App Check to verify that requests originate from your authentic application.

### For Local Development:
1. In Firebase Console, go to **App Check** ➔ **Apps**.
2. Select your Web App, click **Manage debug tokens**.
3. Generate a debug token (or copy one from console output).
4. Add the token to `frontend/.env`:
   ```bash
   VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=your-debug-token-guid
   ```

### For Production:
1. Set up **reCAPTCHA v3** in the [Google reCAPTCHA Admin Console](https://www.google.com/recaptcha/admin).
2. Register your production domain (e.g. `pranvyra.in`).
3. In Firebase Console ➔ **App Check** ➔ **Apps** ➔ select your Web App.
4. Choose **reCAPTCHA v3** as provider and paste your secret key.
5. Copy the **Site Key** and add it to your production environment:
   ```bash
   VITE_FIREBASE_APPCHECK_SITE_KEY=your-recaptcha-site-key
   ```

---

## 4. Configure Firebase Remote Config

In Firebase Console, go to **Remote Config** and add the following 6 parameters with safe defaults:

| Parameter Key | Type | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `hybrid_ai_enabled` | Boolean | `true` | Master kill switch for hybrid AI inference |
| `hybrid_prefer_on_device` | Boolean | `true` | Prefer on-device Gemini Nano when supported |
| `hybrid_briefing_enabled` | Boolean | `true` | Enable Private Clean-Air Briefing experience |
| `hybrid_family_guardian_enabled` | Boolean | `true` | Enable Family Air Guardian AI experience |
| `hybrid_community_classification_enabled` | Boolean | `true` | Enable Community Report Intelligence |
| `hybrid_max_output_tokens` | Number | `1024` | Token generation ceiling for hybrid models |

Click **Publish changes**.

---

## 5. Local Environment Configuration (`frontend/.env`)

Copy `frontend/.env.example` to `frontend/.env` and supply your project keys:

```bash
# FastAPI backend gateway
VITE_API_BASE_URL=http://localhost:8000

# Firebase AI Logic Project Configuration
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=pranvyra-clean-air.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=pranvyra-clean-air
VITE_FIREBASE_STORAGE_BUCKET=pranvyra-clean-air.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abcdef123456
VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Firebase App Check Keys
VITE_FIREBASE_APPCHECK_SITE_KEY=your-recaptcha-site-key
VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=your-debug-token-guid
```

> **Security Note:** Vite inlines `VITE_*` variables into client bundles. Never place server API keys (such as `GEMINI_API_KEY` or `ELEVENLABS_API_KEY`) in `frontend/.env`.
