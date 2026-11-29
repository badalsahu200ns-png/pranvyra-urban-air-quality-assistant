# PRANVYRA — Hybrid Inference Testing & Verification Report

**Date:** 2026-11-29  
**Workspace:** `D:\PRANVYR`  
**Test Suites:** Backend (`unittest`), Frontend Smoke (`smoke_test.mjs`), Hybrid AI (`hybrid_ai_test.mjs`), TypeScript (`tsc --noEmit`), Production Build (`vite build`)  
**Overall Status:** PASSED (All suites 100% clean)

---

## 1. Test Execution Summary

| Test Suite | Total Assertions / Tests | Passed | Failed | Status |
| :--- | :---: | :---: | :---: | :--- |
| **Backend Suite** (`unittest discover`) | 75 | 75 | 0 | **PASSED** (100%) |
| **Frontend Smoke Suite** (`smoke_test.mjs`) | 23 | 23 | 0 | **PASSED** (100%) |
| **Hybrid AI Suite** (`hybrid_ai_test.mjs`) | 12 | 12 | 0 | **PASSED** (100%) |
| **TypeScript Typecheck** (`tsc --noEmit`) | Full Project | 0 errors | 0 | **PASSED** |
| **Production Vite Build** (`npm run build`) | 2,140 modules | 0 errors | 0 | **PASSED** |

---

## 2. Hybrid AI Automated Test Details (`hybrid_ai_test.mjs`)

```text
--- RUNNING PRANVYRA HYBRID INFERENCE AUTOMATED TEST SUITE ---
✓ PASS: Test 1 - Firebase idempotent initialization & environment configuration safety verified
✓ PASS: Test 2 - App Check initialization ordering before AI Logic verified
✓ PASS: Test 3 - Hybrid model configuration & authoritative domain safety constraints verified
✓ PASS: Test 4 - User gesture requirement & duplicate initialization mutex verified
✓ PASS: Test 5 - On-device download progress callback handling verified
✓ PASS: Test 6 - Honest inference source extraction (ON_DEVICE vs IN_CLOUD) verified
✓ PASS: Test 7 - Browser AI capability inspection & unsupported browser handling verified
✓ PASS: Test 8 - Offline handling, request cancellation & cloud fallback error resilience verified
✓ PASS: Test 9 - Empty input & malformed structured output recovery verified
✓ PASS: Test 10 - Remote Config safe defaults & fallback activation verified
✓ PASS: Test 11 - All 5 working experiences, initialization centre & architecture UI verified
✓ PASS: Test 12 - Existing voice assistant, modals, and navigation regression integrity verified
--- ALL HYBRID INFERENCE AUTOMATED TESTS PASSED (12/12) ---
```

---

## 3. Security & Zero-Secret Leak Verification

The production bundle scan in `smoke_test.mjs` was executed against all generated output chunks:
* `GEMINI_API_KEY`: Not present in bundle (Verified).
* `AIzaSy`: Not present in bundle (Verified).
* `VITE_GOOGLE_MAPS_API_KEY`: Removed and absent from bundle (Verified).
* `ELEVENLABS_API_KEY`: Not present in bundle (Verified).
* `maps.googleapis.com`: Not present in bundle (Verified).

---

## 4. TypeScript & Build Logs

```bash
$ npx tsc --noEmit
# Exit code 0 (Zero errors)

$ npm run build
> pranvyra-frontend@1.0.0 build
> tsc && vite build

vite v5.4.21 building for production...
transforming...
✓ 2140 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                        1.04 kB │ gzip:   0.59 kB
dist/assets/index-C6m5w_mQ.css       141.31 kB │ gzip:  26.47 kB
dist/assets/index.esm-BIUHXvPN.js     58.64 kB │ gzip:  12.14 kB
dist/assets/index-CvQl9Fsq.js      2,311.90 kB │ gzip: 639.23 kB
✓ built in 30.42s
```
