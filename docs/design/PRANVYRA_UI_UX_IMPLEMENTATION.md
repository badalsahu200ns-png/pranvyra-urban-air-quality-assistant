# PRANVYRA UI/UX Implementation Guide

## 1. Architecture Preservation Summary

This redesign strictly preserves the existing repository architecture:
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS v3.4 (`darkMode: 'class'`), Recharts, Leaflet, Lucide icons.
- **Backend:** Original FastAPI/Python backend in `/backend` preserved untouched; contract-compatible Express runtime mirror in `/server.ts` preserved for live AI Studio execution on port 3000.
- **Zero Data Fabrication:** Live AQI, pollutant concentrations, station coordinates, and 24-hour forecast series come strictly from upstream API responses. Missing measurements render explicit unavailable states (`--` / `Unavailable`) and modelled feeds are explicitly labelled as regional models rather than measured CPCB station readings.

---

## 2. Core UI/UX Changes Implemented

### 2.1 Global Application Shell (`App.tsx`, `Sidebar.tsx`, `Header.tsx`, `Footer.tsx`)
- Replaced the legacy horizontal top-tab strip with a structured **AppShell**:
  - **Collapsible Desktop Sidebar (`Sidebar.tsx`):** Organizes all 12 platform destinations into 4 semantic groups (*Intelligence*, *Household Protection*, *Action & Transparency*, *Assistant & System*). Supports `256px` expanded and `74px` icon-only collapsed modes with accessible tooltips.
  - **Mobile Slide-Over Drawer (`Sidebar.tsx`):** Triggered from the top-left menu button on viewports `< 1024px`.
  - **Theme Synchronization (`App.tsx`):** Synchronizes `document.documentElement.classList.toggle('dark', ...)` with `ThemeConfig.mode` (`light` default, `dark`, `nature`, `system` with `matchMedia` listener).

### 2.2 Conditional Visual Alert Banner & Push-Notification Simulation (`Header.tsx`)
- Positioned at the **very top of `<header>`** (above the navigation controls) with `role="alert"` and `aria-live="assertive"`.
- **Automatic Trigger:** Evaluates live air-quality state (`alertConfig.enabled && aqi !== null && aqi > alertConfig.threshold`).
- **Banner Elements:** Warning icon (`AlertTriangle`), live city & threshold comparison (`AQI > threshold`), dominant pollutant, protective action guidance, direct `Protection Plan` CTA (`family-planner`), `Adjust` settings shortcut, and `Dismiss` button (`X`).
- **Threshold Configuration & Simulation Popover:** Accessible via the header bell button (`>150` default, persisted in `localStorage` under `pranvyra_aqi_alert_config`). Includes enable/disable switch, slider (`50–400`), numeric input (`50–450`), quick CPCB presets (`100`, `150`, `200`, `300`), live breach evaluation, and a **Simulate Push Alert** preview trigger that also renders an auto-dismissing bottom-right push toast without mutating live telemetry.

### 2.3 Redesigned Overview Dashboard & Recharts `AreaChart` (`OverviewDashboard.tsx`)
- **Section A — Air Quality Overview Hero:** Bilingual tagline, CPCB NAQI Standard & Measured/Modelled provenance chips, 3-tile Source Attribution / Observation Time / Data Freshness strip, primary action buttons, and high-contrast CPCB NAQI metric highlight card.
- **Section B — 6-Pollutant Intelligence Grid:** Displays `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO`, and `O₃` with CPCB NAAQS 24h/8h benchmarks, ratio bars, dominant pollutant indicator, and CPCB sub-index (`SI`).
- **Section C — 24-Hour PM2.5 Trend (`Recharts AreaChart`):** Maps `currentForecast.hourly_trends` (`hour_label`, `pm25`, `aqi`, `category`, `period`) into a responsive Recharts `<AreaChart>` with:
  - Deep teal `#164E48` stroke and `#247C70` gradient area fill (`pranvyraPm25Gradient`).
  - Optional `PM2.5` vs `PM2.5 + NAQI` dual-axis overlay toggle.
  - IST current-hour `"Now"` vertical `ReferenceLine` plus `CPCB Good (30 µg/m³)` and `CPCB 24h Limit (60 µg/m³)` horizontal reference lines.
  - Custom light/dark tooltip showing elapsed-vs-upcoming period, PM2.5, and CPCB NAQI.
  - Tabular summary bar (`Lowest`, `24h Avg`, `Peak`, `Change`), `Inspect Evidence` trigger, loading skeleton, and honest unavailable state.
- **Section D — Geographic Overview & Daily Clean-Air Briefing:** Embeds light-tile Leaflet `AirQualityMap` (with verified coordinates only) alongside `DailyBriefingCard`.
- **Section E–G — Weather Interaction, Core Modules & 3 Clean-Air Household Rules.**

### 2.4 Dedicated Modules Added for Complete 12-Route Coverage
1. **`LiveMapView.tsx` (`live-map`):** Full-width interactive Leaflet map (`h-[440px]`), Indian city quick-switch pills, 6-pollutant focus selector, CPCB color legend, and verified monitoring station coverage panel with transparent notice when ground-station coordinates are absent.
2. **`AirToActionView.tsx` (`air-to-action`):** Deterministic CPCB NAQI rules engine evaluating live `aqi`, `pm25`, `pm10`, `no2`, and `wind_speed_kmh` into prioritized action cards with rule IDs, cost tiers, CPCB decision matrix reference, and one-click `Inspect Evidence`.
3. **`EvidenceLedgerView.tsx` (`evidence-ledger`):** Filterable and searchable index of active `EvidenceRecord` entries across live telemetry, pollutant observations, 24h forecast series, and active `FamilyTwinResponse` slots. Clicking any record opens the global `EvidenceLedgerDrawer`.
4. **`SettingsView.tsx` (`settings`):** Unified configuration hub for AQI threshold monitoring, theme mode (`Light`, `Dark Teal`, `Deep Forest`, `System`), high-contrast toggle, bilingual language selection, voice greeting configuration, feedback modal, and local data reset.
