# PRANVYRA Component Inventory

## 1. Global Layout & Navigation Components (`frontend/src/components/common/`)

| Component | File | Role & State | Theme Support |
|---|---|---|---|
| `Sidebar` | `Sidebar.tsx` | Collapsible desktop sidebar (`256px` / `74px`) + mobile slide-over drawer covering all 12 `NavTab` routes in 4 groups | Native Light + Dark |
| `Header` | `Header.tsx` | Top-of-header conditional AQI threshold alert banner, push-notification simulator popover & toast, city selector, GPS trigger, freshness badge, voice, language, theme toggle, settings shortcut | Native Light + Dark |
| `Logo` | `Logo.tsx` | Leaf-shield brand mark + `PRANVYRA` wordmark + `"Understand the air. Protect your family."` tagline; supports `iconOnly` collapsed mode | Native Light + Dark |
| `AqiBadge` | `AqiBadge.tsx` | Official CPCB NAQI badge (`#16A34A`..`#7F1D1D`) with semantic Lucide icon (`CheckCircle2`, `ShieldCheck`, `AlertCircle`, `AlertTriangle`, `ShieldAlert`, `HelpCircle`) + `tabular-nums` | Native Light + Dark |
| `AirQualityMap` | `AirQualityMap.tsx` | Leaflet map using CARTO Positron (light) / Dark Matter (dark) tiles, semantic CPCB zone circle, and verified-coordinates-only station markers | Native Light + Dark |
| `EvidenceLedgerDrawer` | `EvidenceLedgerDrawer.tsx` | Slide-over provenance inspector displaying source, timestamp, pollutant value, classification badge, rule ID, assumptions, confidence, limitations, and Ask Copilot bridge | Native Light + Dark |
| `Footer` | `Footer.tsx` | Clean light-first footer with data provenance summary (CPCB, Open-Meteo, OpenAQ), medical disclaimer, and feedback trigger | Native Light + Dark |
| `FirstUseNamePrompt` | `FirstUseNamePrompt.tsx` | Optional one-time local preferred-name prompt | Harmonized via `.pranvyra-legacy-surface` |
| `ContactFeedbackModal` | `ContactFeedbackModal.tsx` | User feedback submission dialog | Preserved |
| `GreetingSettingsModal` | `GreetingSettingsModal.tsx` | Personalized voice greeting settings dialog | Preserved |
| `ThemeAppearanceModal` | `ThemeAppearanceModal.tsx` | Advanced wallpaper opacity/blur & contrast settings | Preserved |

---

## 2. Feature Modules (`frontend/src/components/modules/`)

| Route (`NavTab`) | Component | Status | Key Data / Visualization |
|---|---|---|---|
| `overview` | `OverviewDashboard.tsx` | **Redesigned (Light-First Native)** | Hero AQI card, 6-Pollutant Grid, **Recharts `AreaChart`** 24h PM2.5 trend from `currentForecast.hourly_trends`, Leaflet `AirQualityMap`, `DailyBriefingCard`, `WeatherIntelligenceCard` |
| `air-intelligence` | `AirIntelligence.tsx` | **Preserved + Light Harmonized** | City search, 6-pollutant details, CPCB sub-indices, hourly/5-day forecast, scenario simulator |
| `live-map` | `LiveMapView.tsx` | **New (Light-First Native)** | Full-height `AirQualityMap` (`h-[440px]`), quick city switcher, 6-pollutant focus panel, verified station coverage list |
| `family-planner` | `FamilyPlanner.tsx` | **Preserved + Light Harmonized** | Family Air Twin household configurator, current vs. recommended routine comparison, exposure delta impact simulator |
| `air-to-action` | `AirToActionView.tsx` | **New (Light-First Native)** | Deterministic CPCB NAQI & meteorological rules engine inspector + official 6-band decision matrix |
| `indoor-air` | `IndoorAir.tsx` | **Preserved + Light Harmonized** | Room-by-room indoor audit, sensor reading entry vs. qualitative estimate distinction, budget interventions |
| `daily-routine` | `DailyRoutine.tsx` | **Preserved + Light Harmonized** | Diurnal safe activity & ventilation slot optimizer |
| `community` | `CommunityAction.tsx` | **Preserved + Light Harmonized** | Neighborhood air-quality hazard reporting & RWA WhatsApp advisory generator |
| `green-impact` | `GreenImpact.tsx` | **Preserved + Light Harmonized** | Personal sustainability action simulator, emission factor methodology, local tracking |
| `evidence-ledger` | `EvidenceLedgerView.tsx` | **New (Light-First Native)** | Searchable, classification-filterable index of active telemetry, forecast, and Family Twin `EvidenceRecord` items |
| `ai-copilot` | `AICopilot.tsx` | **Preserved + Light Harmonized** | Grounded Gemini AI Copilot with deterministic fallback and rule citations |
| `settings` | `SettingsView.tsx` | **New (Light-First Native)** | Unified AQI alert thresholds, theme selector, language toggle, voice greeting & local data reset controls |

---

## 3. Voice Components (`frontend/src/components/voice/`)

| Component | Role |
|---|---|
| `TalkToPranvyraButton.tsx` | Persistent floating voice trigger synced with `VoiceModal` |
| `VoiceModal.tsx` | Bilingual voice Q&A interface connected to `handleAskCopilot` |
