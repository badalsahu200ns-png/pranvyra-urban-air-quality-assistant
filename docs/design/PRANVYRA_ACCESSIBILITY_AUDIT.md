# PRANVYRA Accessibility Audit (WCAG 2.1 AA Alignment)

## 1. Color Contrast & Non-Color-Only Status Communication

- **Text Contrast (Light-First Default):**
  - Primary ink `#172321` on `#FFFFFF` achieves **16.2:1** contrast (exceeds AAA `7:1`).
  - Primary ink `#172321` on `#F7F9F6` canvas achieves **15.3:1** contrast.
  - Primary brand `#164E48` with `#FFFFFF` button text achieves **9.5:1** contrast.
  - Accent button `#103B36` text on `#B8E36A` botanical lime achieves **8.4:1** contrast.
  - Secondary text `#64736F` on `#FFFFFF` achieves **4.9:1** contrast (meets WCAG AA `4.5:1`).
- **Non-Color-Only Semantics:**
  - `AqiBadge` combines official CPCB semantic hex colors with explicit Lucide status icons (`CheckCircle2`, `ShieldCheck`, `AlertCircle`, `AlertTriangle`, `ShieldAlert`, `HelpCircle`) and explicit category text.
  - No pulsing or decorative animated dots are used to communicate status.
  - High-contrast accessibility toggle is preserved in `SettingsView` and `ThemeAppearanceModal` (`contrast-125`).

---

## 2. Keyboard Navigation & Focus Visibility

- **Global Focus Ring (`frontend/src/index.css`):** Explicit `:focus-visible` rule applies a `2px solid #247C70` outline with `2px` offset across buttons, inputs, range sliders, and links.
- **Reduced Motion (`frontend/src/index.css`):** `@media (prefers-reduced-motion: reduce)` collapses transitions and animations to `0.01ms` for vestibular-sensitive users.
- **Interactive Controls:** All navigation items, toggles, modal triggers, alert dismissals, and filter chips use native `<button type="button">` elements (avoiding clickable `<div>` anti-patterns).
- **No Blocking Browser Dialogs:** Native `window.alert` and `window.confirm` are not used; local data reset uses an accessible inline dialog (`role="dialog"`, `aria-modal="true"`, `aria-labelledby="reset-confirm-title"`).

---

## 3. ARIA Landmarks, Live Regions & Screen Reader Support

| Element | Implementation |
|---|---|
| Conditional AQI Alert Banner (`Header.tsx`) | `role="alert"` and `aria-live="assertive"` for immediate announcement when AQI breaches threshold or simulation triggers |
| Push Notification Toast (`Header.tsx`) | `role="status"` and `aria-live="polite"` |
| Sidebar Navigation (`Sidebar.tsx`) | `<nav aria-label="Primary Sidebar Navigation">` with `aria-current="page"` on the active route |
| Mobile Drawer (`Sidebar.tsx`) | `role="dialog"`, `aria-modal="true"`, `aria-label="Mobile Navigation"` |
| Alert Threshold Toggle (`Header.tsx` & `SettingsView.tsx`) | `role="switch"` with `aria-checked={alertConfig.enabled}` and `<label htmlFor="...">` bound to range inputs |
| Decorative Icons | Marked with `aria-hidden="true"` when adjacent to visible text labels; icon-only buttons carry explicit `aria-label` attributes |
| Dashboard Sections (`OverviewDashboard.tsx`) | Landmark `<section aria-label="...">` groupings for Overview, 6-Pollutant Grid, 24-Hour PM2.5 Trend AreaChart, Geographic Overview, and Core Modules |

---

## 4. Bilingual Accessibility (English / हिंदी)

- Language switching (`en` ↔ `hi`) updates headings, alert banners, chart tooltips, CPCB rules, settings labels, and ARIA labels across the shell and all redesigned views without reloading the page.
