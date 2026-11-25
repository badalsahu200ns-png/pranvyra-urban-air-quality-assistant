# PRANVYRA Responsive Audit

## 1. Breakpoint Architecture

PRANVYRA uses Tailwind CSS responsive breakpoints (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`) designed for seamless use across Indian mobile devices, tablets, laptops, and widescreen monitors.

---

## 2. Layout Behavior by Viewport Tier

### Mobile (`320px – 639px`)
- **Navigation:** Desktop sidebar hidden (`hidden lg:flex`); accessible hamburger button in the top-left of `Header` opens a slide-over drawer (`w-72 max-w-[85vw]`) with backdrop click dismissal and close icon.
- **Conditional Alert Banner:** Stacks cleanly into two rows (`flex-col sm:flex-row`) so the AQI breach summary stays legible above the `Protection Plan`, `Adjust`, and `Dismiss` controls without horizontal overflow.
- **Header Controls:** Displays mobile hamburger, compact `Logo`, city selector dropdown, alert threshold bell icon, voice trigger, language toggle, theme toggle, and profile shortcut; secondary metadata (`AqiBadge`, freshness text, GPS button) progressively hides below `sm`/`md` to prevent crowding.
- **Overview Dashboard:** Hero AQI card stacks underneath the narrative summary; 6-Pollutant Grid renders as a 2-column grid (`grid-cols-2`); Recharts `AreaChart` adapts automatically via `<ResponsiveContainer width="100%" height="100%">` with `minTickGap={24}` to keep X-axis hour labels legible.
- **Push Notification Toast:** Uses `w-[calc(100vw-2rem)] max-w-sm` anchored bottom-right (`bottom-20 right-4`) above floating controls.

### Tablet (`640px – 1023px`)
- **Navigation:** Mobile drawer remains active up to `1023px` so tablet viewports maximize horizontal canvas for charts and maps.
- **Overview Dashboard:** Provenance strip expands to 3 columns (`sm:grid-cols-3`), 6-Pollutant Grid switches to `md:grid-cols-3`, and Core Modules grid renders 2 columns (`sm:grid-cols-2`).
- **Live Map & Rules Engine:** Map renders full-width above pollutant inspection and station coverage cards until `lg`.

### Desktop (`1024px – 1279px` & `1280px+`)
- **Navigation:** Sticky collapsible desktop `Sidebar` (`256px` expanded, `74px` collapsed) sits beside the `flex-1 min-w-0` main column so charts and tables never trigger horizontal page scroll.
- **Header:** Shows live `AqiBadge` at `md+` and data freshness + IST observation timestamp at `xl+`.
- **Overview Dashboard:**
  - Hero switches to side-by-side layout (`lg:flex-row`) with fixed `250px` CPCB NAQI metric card.
  - 6-Pollutant Grid expands to all 6 cards in a single row (`xl:grid-cols-6`).
  - Geographic Overview (`xl:col-span-5`) pairs side-by-side with `DailyBriefingCard` (`xl:col-span-7`).
  - Core Modules grid expands to 3 columns (`lg:grid-cols-3`).
- **Live Map (`live-map`):** Uses a `lg:grid-cols-12` split (`8` columns map + `4` columns pollutant & station inspector).

---

## 3. Overflow & Chart Sizing Safeguards

- Root content column uses `min-w-0` inside the flex shell to guarantee Recharts `ResponsiveContainer` and Leaflet containers recalculate width accurately when collapsing or expanding the sidebar.
- Numeric badges, preset buttons, and segmented toggles use `whitespace-nowrap` and `tabular-nums` to avoid erratic line wrapping.
- Alert configuration popover scales smoothly (`w-80 sm:w-96`) anchored right-aligned inside the viewport.
