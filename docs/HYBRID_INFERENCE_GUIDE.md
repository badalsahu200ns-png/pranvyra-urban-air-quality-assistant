# PRANVYRA — Hybrid Inference Operation & User Guide

This guide explains how to operate, test, and verify hybrid on-device and cloud inference in PRANVYRA.

---

## 1. How Hybrid Inference Works

PRANVYRA implements the **Firebase AI Logic** hybrid architecture:
1. When a user requests guidance, the engine attempts to run inference **on-device** using **Gemini Nano** via Chrome's Built-in AI Prompt API.
2. If on-device Gemini Nano is not available, downloading, or the device lacks hardware support, the engine automatically routes the request to **Google Cloud** via **Gemini 2.5 Flash**.
3. Every response explicitly tags the true execution origin:
   * **`ON-DEVICE AI`**: Processed locally with zero prompt transmission across the internet.
   * **`CLOUD AI`**: Processed via Firebase AI Logic with App Check security verification.

---

## 2. Enabling Chrome Built-in AI (Gemini Nano) for Testing

To verify actual on-device inference (`inferenceSource: 'ON_DEVICE'`):

1. **Browser Requirement:** Google Chrome version 128+ or Chrome Canary / Dev channel.
2. **Enable Flags:**
   * Open `chrome://flags/#prompt-api-for-gemini-nano` and set to **Enabled**.
   * Open `chrome://flags/#optimization-guide-on-device-model` and set to **Enabled BypassPerfRequirement**.
3. **Restart Chrome.**
4. **Download Gemini Nano Component:**
   * Open `chrome://components/`.
   * Find **Optimization Guide On Device Model**.
   * Click **Check for update** and wait for status to read **Up-to-date** (approx. 1.5 GB download).
5. **Verify Prompt API in DevTools Console:**
   ```javascript
   await window.ai.languageModel.capabilities();
   // Should return { available: "readily" }
   ```

---

## 3. Using the 5 Hybrid Experiences

Open PRANVYRA and click **Hybrid Intelligence** in the top navigation bar.

### Experience A: Hybrid AI Initialization Centre
1. Check the diagnostic cards for **Firebase Connection**, **App Check Security**, and **Browser Compatibility**.
2. Click **INITIALIZE ON-DEVICE AI**.
3. If downloading, observe the real-time progress bar. Once ready, the status will display **Ready**.

### Experience B: Private Clean-Air Briefing
1. Real telemetry for your active city (AQI, temperature, wind, humidity) is populated automatically.
2. Click **GENERATE BRIEFING**.
3. Inspect the executive summary, recommended N95 respirator guidance, outdoor workout windows, and CPCB NAQI standard disclaimer.
4. Verify the inference source tag (`ON-DEVICE AI` or `CLOUD AI`) and latency in milliseconds.

### Experience C: Family Air Guardian AI
1. Toggle household demographic checkboxes (infants, seniors, asthma patients, outdoor workers).
2. Click **GENERATE FAMILY PLAN**.
3. Review prioritized action cards with member tags, cost estimates (e.g. Free, Under ₹500), and timing.

### Experience D: Pollution Exposure Intelligence
1. Select an activity (e.g. Brisk Walking, Cycling, Running).
2. Adjust the duration slider (e.g. 45 mins).
3. Click **ANALYZE EXPOSURE**.
4. Review the cumulative dose interpretation ($C \times t$), respiratory burden badge, and practical harm reduction steps.

### Experience E: Community Report Intelligence
1. Enter an incident description and category (e.g. Garbage Burning).
2. Check odor or visible smoke indicators.
3. Click **TRIAGE REPORT**.
4. Observe the estimated severity, probable pollutant types, recommended municipal body (SAMEER App / SPCB), and prominent **UNVERIFIED CITIZEN REPORT** regulatory notice.
