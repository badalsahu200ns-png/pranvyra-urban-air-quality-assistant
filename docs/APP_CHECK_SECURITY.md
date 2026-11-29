# PRANVYRA — Firebase App Check Security Architecture

## 1. Overview & Threat Model

Firebase App Check protects PRANVYRA's backend and cloud AI resources by verifying that all incoming requests originate from the authentic PRANVYRA web client and uncompromised devices.

Without App Check:
* Malicious third parties could scrape Firebase project credentials from client JavaScript and invoke cloud LLMs on the project's quota.
* Adversaries could replay requests or generate fraudulent automated calls.

With App Check:
* Every request to Firebase AI Logic must present an attestation token signed by a trusted provider (reCAPTCHA v3 / Enterprise).
* Unverified origins are rejected before LLM inference occurs.

---

## 2. Initialization Ordering Constraint

**Critical Architectural Rule:**
App Check **must** be initialized on the `FirebaseApp` instance **prior** to the instantiation of Firebase AI Logic (`getAI()`).

In `frontend/src/services/firebase/firebaseAI.ts`:
```typescript
// Enforce App Check initialization before getAI()
const appCheckStatus = getAppCheckStatus();
if (appCheckStatus === 'uninitialized') {
  await initializeAppCheckService(app);
}

cachedAI = getAI(app, {
  backend: new GoogleAIBackend(),
});
```

If an application attempts to call `getAI()` before App Check is registered, Firebase AI Logic will communicate with cloud backends without origin attestation tokens, causing authorization failures (`PermissionDenied` / HTTP 403).

---

## 3. Environment Provider Strategies

### 3.1 Development Mode (`import.meta.env.DEV`)
* In local development, developers test on `localhost` where public domain reCAPTCHA cannot verify DNS origins.
* PRANVYRA configures a dedicated `CustomProvider` using `FIREBASE_APPCHECK_DEBUG_TOKEN`:
  ```typescript
  if (isDev) {
    (window as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken || true;
    cachedAppCheck = initializeAppCheck(app, {
      provider: new CustomProvider({
        getToken: async () => ({
          token: debugToken || 'DEV_DEBUG_APPCHECK_TOKEN',
          expireTimeMillis: Date.now() + 3600000,
        }),
      }),
      isTokenAutoRefreshEnabled: true,
    });
  }
  ```

### 3.2 Production Mode
* Enforces `ReCaptchaV3Provider` or `ReCaptchaEnterpriseProvider` with strict site key validation.
* No fallback to mock or debug tokens in production.

---

## 4. Automatic Token Refresh

App Check tokens have limited lifetimes (typically 1 hour).
PRANVYRA explicitly sets:
```typescript
isTokenAutoRefreshEnabled: true
```
This enables the Firebase SDK internal background refresh daemon, ensuring long user sessions never experience unexpected token expiration errors mid-session.
