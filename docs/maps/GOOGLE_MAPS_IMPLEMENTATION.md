# PRANVYRA — Google Maps Platform Implementation & Diagnosis

## 1. Root-Cause Diagnosis of Previous Broken/Limited Map

Prior to this migration, PRANVYRA rendered maps through a Leaflet wrapper (`frontend/src/components/common/AirQualityMap.tsx`). Investigation identified five structural defects:

1. **Fragile External CDN Dependencies**: `frontend/index.html` loaded Leaflet CSS from `unpkg.com/leaflet@1.9.4`, and `AirQualityMap.tsx` loaded PNG marker icons from `unpkg.com` and raster basemaps from `basemaps.cartocdn.com`. In restricted network/iframe environments, missing tiles or blocked icon URLs resulted in blank panels or broken markers.
2. **React Effect Teardown & Reference Instability Loop**: `AirQualityMap.tsx` computed `const verifiedStations = stations.filter(...)` on every render and passed that new array reference directly into the Leaflet `useEffect` dependency list (`[latitude, longitude, cityName, aqi, category, verifiedStations]`), tearing down and re-initializing overlays on every parent state update. Container size transitions across tabs also risked Leaflet viewport collapse.
3. **Missing Station Telemetry Contract & Non-Functional Map Filters**: `server/services/openaq.ts` exposed only static reference metadata without station-level `aqi`, `pollutants`, `measured_at`, or `data_status` fields. `LiveMapView.tsx` had pollutant tabs that inspected city-wide numbers without filtering map markers, and lacked free-text Indian city search.
4. **No Map-Click Coordinate Capture or Personalized User Avatar**: Clicking the map performed no action, and no user avatar preference or consent-gated location pin state existed.
5. **Architecture Note**: This workspace runs the unified Express TypeScript backend under `/server/` (with `server.ts`, `server/routes/airAndWeather.ts`, `server/services/openaq.ts`, and `server/services/openMeteo.ts`) paired with the React 18 + Vite + TypeScript + Tailwind CSS frontend under `/frontend/`. No `/backend/` Python folder exists in this workspace; all backend enhancements were implemented cleanly in `/server/` while preserving all existing API contracts.

---

## 2. New Google Maps Platform Architecture

### 2.1 Core Library & Singleton Lifecycle (`GoogleMapProvider.tsx`)
- **Packages**: `@googlemaps/js-api-loader` (v2 functional API: `setOptions` + `importLibrary`) + `@types/google.maps`.
- **Singleton Application-Lifecycle Loader**: `frontend/src/components/maps/GoogleMapProvider.tsx` wraps the root app in `App.tsx` and maintains module-level singleton promises/cache so `setOptions` and `importLibrary('maps')` + `importLibrary('marker')` run **strictly once** per browser session, regardless of tab navigation or component remounts.
- **API Key & Graceful Failure Handling**: Checks `import.meta.env.VITE_GOOGLE_MAPS_API_KEY` first, falls back to runtime `GET /api/maps/config`, and surfaces typed states (`loading`, `ready`, `missing_key`, `auth_error`, `error`) with a `retry()` callback.
- **Zero Legacy APIs**: Uses `mapsLibrary.Map`, `markerLibrary.AdvancedMarkerElement`, and `mapsLibrary.InfoWindow` with React `createPortal` content rendering (no `innerHTML`, no deprecated `google.maps.Marker`, `DirectionsService`, `PlacesService`, or `HeatmapLayer`).
- **Locale, Map ID & Attribution**:
  - `language` (`en`/`hi`) and `region: 'IN'` passed to `setOptions(...)`.
  - `mapId` (`VITE_GOOGLE_MAPS_MAP_ID` or `'DEMO_MAP_ID'`) passed to `mapsLibrary.Map` (mandatory for `AdvancedMarkerElement`).
  - `internalUsageAttributionIds: ['gmp_mcp_codeassist_v1_aistudio']` passed to `mapsLibrary.Map`.
- **Demo Key Quota Defense**:
  - `frontend/src/main.tsx` registers `window.gm_authFailure` and a safe `console.error` tap for `OverQuotaMapError`/`QuotaExceededError`, dispatching `gmp-quota-exceeded`.
  - `frontend/src/App.tsx` listens for `gmp-quota-exceeded` at the root and displays a compact sticky top amber banner linking to the Google Maps developer quota guide.

### 2.2 Frontend Map Modules
- **`frontend/src/components/maps/GoogleMapProvider.tsx`**:
  - React Context provider + `useGoogleMaps()` / `useOptionalGoogleMaps()` hooks wrapping `@googlemaps/js-api-loader`.
- **`frontend/src/components/maps/GoogleAirQualityMap.tsx`**:
  - Reusable map component backed by `GoogleMapProvider` (reusing the root provider or auto-mounting one if rendered standalone), used across `LiveMapView`, `OverviewDashboard`, and `AirIntelligence`.
  - Smooth camera panning (`map.panTo` / `map.setZoom`) when city coordinates change without reinitializing the map instance.
  - Validates every coordinate (`isValidCoord`) to reject `NaN`, out-of-range values, and `(0, 0)` Null Island.
  - Official CPCB NAQI marker visualization with color + readable numeric/category badge + accessible `aria-label`:
    - Good (`0–50`): `#16A34A`
    - Satisfactory (`51–100`): `#84CC16`
    - Moderate (`101–200`): `#EAB308`
    - Poor (`201–300`): `#F97316`
    - Very Poor (`301–400`): `#DC2626`
    - Severe (`401+`): `#7F1D1D`
    - Unavailable / Reference Directory: `#64736F`
  - Wrapped in `MapErrorBoundary` with dedicated states for loading, missing `VITE_GOOGLE_MAPS_API_KEY`, auth/quota/network failure, stale readings, and empty filter matches.
- **`frontend/src/components/maps/AvatarIllustrations.tsx`**:
  - Three original, modern, full-body standing vector SVG avatars (`neutral`, `male`, `female`) styled in PRANVYRA's palette (`#164E48`, `#247C70`, `#B8E36A`) with crisp white halo outlines and ground shadow for contrast on all map types.
- **`frontend/src/components/maps/UserLocationAvatarMarker.tsx`**:
  - Renders the standing full-body user avatar at exact clicked `{ lat, lng }` via `<AdvancedMarker>` + `useAdvancedMarkerRef()`.
  - Clicking the avatar opens an `<InfoWindow>` showing display name, selected avatar style, explicit `"User-Selected Pin (Not an officially verified address)"` badge, exact coordinates (`tabular-nums`), selection time, move instructions, and a `"Remove Marker"` button.
  - **Privacy & Fairness Guarantees**:
    - Defaults to `neutral`; avatar gender is **never** inferred from user names.
    - Clicked coordinates are persisted in `localStorage` **only** when the user explicitly opts in via the consent checkbox (`pranvyra_map_location_consent`). Disabling consent immediately deletes stored coordinates.

### 2.3 Functional Filters, Layers & City Search (`LiveMapView.tsx`)
- **Debounced Indian City Search**: Queries `/api/air-quality/stations?city=...`. Displays a clear error if a city cannot be resolved in India — **never** silently falls back to Bhubaneswar.
- **Working Layers**: `All Stations`, `AQI Category`, `PM2.5 Layer`, `PM10 Layer`, `Data Coverage`. Every layer updates marker badges and filters stations honestly (no synthetic heatmaps).
- **Working Filters**: `AQI Category`, `Data Source`, and `Data Availability` genuinely filter both map markers and the station list, with a live visible counter and one-click Reset.
