# PRANVYRA Design System Specification

## 1. Design Philosophy & Visual Identity

**Product Positioning:** *"Understand the air. Protect your family. Make informed decisions."*

PRANVYRA follows a **light-first, calm, clinical-environmental design system** calibrated for Indian families, caregivers, and urban residents making everyday respiratory protection decisions. The visual grammar avoids neon dashboards and decorative clutter in favor of crisp elevation, high-legibility typography, tabular numeric alignment, and explicit provenance labels.

---

## 2. Official 60–30–10 Color System

### 60% Neutral Surfaces & Borders (Light-First Default)

| Token | Hex | CSS Variable | Usage |
|---|---|---|---|
| Main Canvas | `#F7F9F6` | `--pranvyra-canvas` | Application background canvas |
| Elevated Card | `#FFFFFF` | `--pranvyra-surface` | Primary cards, sidebar, top header, drawers |
| Secondary Surface | `#F0F4F0` | `--pranvyra-surface-secondary` | Nested stat tiles, inputs, quick-action buttons |
| Muted Surface | `#EAF0EC` | `--pranvyra-surface-muted` | Hover fills, active dropdown states, progress tracks |
| Structural Border | `#E3EAE5` | `--pranvyra-border` | 1px card, header, sidebar, and table hairlines |

### 30% Brand Environmental Palette

| Token | Hex | CSS Variable | Usage |
|---|---|---|---|
| Primary Forest Teal | `#164E48` | `--pranvyra-brand` | Primary buttons, active navigation rail, brand logo mark, chart primary stroke |
| Secondary Teal | `#247C70` | `--pranvyra-brand-secondary` | Interactive hover borders, gradient area fills, telemetry icons |
| Dark Teal | `#103B36` | `--pranvyra-brand-dark` | Primary button hover, high-contrast badge text on lime accent |
| Muted Sage Green | `#47716B` | `--pranvyra-brand-muted` | Secondary navigation icons, subtle metadata indicators |

### 10% Accent Palette

| Token | Hex | CSS Variable | Usage |
|---|---|---|---|
| Botanical Lime Accent | `#B8E36A` | `--pranvyra-accent` | Active icon accents on dark teal, voice CTA, simulate alert button |
| Botanical Lime Hover | `#A6D451` | `--pranvyra-accent-hover` | Accent button hover state |

### Text Hierarchy

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| Primary Text | `#172321` | `#F1F6F4` | Headings, numeric metrics, primary body copy |
| Secondary Text | `#64736F` | `#A9BCB7` | Subtitles, explanations, metadata descriptions |
| Muted Text | `#899691` | `#7C948E` | Units, group headers, timestamps |
| Inverse Text | `#FFFFFF` | `#FFFFFF` | Labels on `#164E48` brand surfaces |

### Dark Mode Companion Tokens (`.dark` class on `<html>`)

- Canvas: `#0D1A18` (Nature theme variant: `#081C18`)
- Card Surface: `#132220`
- Secondary Surface: `#182C29`
- Hover / Muted: `#1E3531`
- Border: `#25403B`

---

## 3. Official CPCB NAQI Semantic Status Colors

All AQI indicators pair **color + explicit Lucide icon + CPCB category text** so meaning never relies on color alone.

| CPCB Band | NAQI Range | Hex | Semantic Meaning |
|---|---|---|---|
| Good | `0 – 50` | `#16A34A` | Minimal impact |
| Satisfactory | `51 – 100` | `#84CC16` | Minor breathing discomfort to sensitive people |
| Moderate | `101 – 200` | `#EAB308` | Discomfort to people with lung/heart disease |
| Poor | `201 – 300` | `#F97316` | Breathing discomfort on prolonged exposure |
| Very Poor | `301 – 400` | `#DC2626` | Respiratory illness on prolonged exposure |
| Severe | `401 – 500` | `#7F1D1D` | Affects healthy people; serious impact on existing illness |
| Informational / Modelled | — | `#2563EB` | Atmospheric model provenance & info callouts |

---

## 4. Typography & Numeric Precision

- **Primary UI Sans:** `Manrope` (`400`, `500`, `600`, `700`, `800`) loaded via Google Fonts in `frontend/index.html` and configured as `fontFamily.sans` in `frontend/tailwind.config.js`.
- **Technical / Numeric Monospace:** `JetBrains Mono` (`400`, `500`, `600`, `700`) configured as `fontFamily.mono`.
- **Tabular Alignment:** Every AQI reading, PM2.5/PM10 concentration, timestamp, threshold counter, and sub-index uses `tabular-nums` to prevent horizontal jitter during city switches and live refreshes.

---

## 5. Layout, Spacing & Elevation Rules

- **Global App Shell:** Collapsible left navigation rail (`256px` expanded, `74px` icon-only collapsed) on `lg+` viewports + slide-over drawer below `lg`, paired with a sticky `64px` top header bar and a centered `max-w-7xl` content workspace.
- **Border Radius:** `16px` (`rounded-2xl`) for primary cards, `12px` (`rounded-xl`) for interactive buttons, inputs, and nested tiles, `8px` (`rounded-lg`) for compact segmented toggles and chips.
- **Elevation:** Crisp `1px` borders (`#E3EAE5`) paired with subtle `shadow-sm` resting elevation and `shadow-md` on interactive card hover.
- **Legacy Module Harmonization:** Existing dark-authored modules are scoped inside `.pranvyra-legacy-surface` (`frontend/src/index.css`) so they render cleanly in the light-first palette without modifying their business logic or API bindings.
