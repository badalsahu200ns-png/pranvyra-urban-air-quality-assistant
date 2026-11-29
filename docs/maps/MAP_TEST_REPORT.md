# PRANVYRA — Google Maps Implementation Test Report

## 1. Automated Build, Lint & Unit Test Verification

| Check | Command / Tool | Outcome | Details |
| :--- | :--- | :--- | :--- |
| TypeScript & Vite Production Build | `compile_applet` | **PASS** | Frontend bundle and server TypeScript compiled cleanly with zero errors. |
| ESLint & Static Checks | `lint_applet` (`bun run --filter=pranvyra-frontend lint`) | **PASS** | Exit code `0`, zero warnings or missing imports. |
| Unit Tests | `npm test` (`node --test server/tests/pranvyra.test.ts`) | **PASS** | **15 / 15 tests passed across 5 suites** (`0` failures). |

### Map-Specific Unit Tests Executed (`Google Maps Station Telemetry & Coordinate Validation`)
1. `validates real coordinates and rejects invalid, NaN, out-of-range, and Null Island coordinates` — **PASS**
2. `rejects invalid station candidates and never fabricates live AQI for reference registry stations` — **PASS** (Verified `rejected_invalid_count === 2`, regional model station has `data_classification === 'MODELLED'`, and all 4 registry stations return `aqi: null`, `pollutants.pm25: null`, `measured_at: null`, `data_status: 'metadata_only'`).
3. `marks regional station unavailable cleanly when upstream telemetry fails` — **PASS** (Verified `status: 'unavailable'`, `aqi: null`, `data_classification: 'UNAVAILABLE'`).

---

## 2. Live HTTP Verification (Port 3000)

Executed against the restarted development server (`http://localhost:3000`):

| Request | HTTP Status | Verified Result |
| :--- | :--- | :--- |
| `GET /` | `200 OK` | Served PRANVYRA HTML entry (`1508` bytes, `#root` present, unpkg Leaflet CSS removed). |
| `GET /api/maps/config` | `200 OK` | `{"configured":true,"mapId":"DEMO_MAP_ID","keyLength":39}` (API key present without logging key material). |
| `GET /api/air-quality/stations?city=Bhubaneswar` | `200 OK` | `status: "partial"`, `5` validated stations (`1` Open-Meteo `MODELLED` grid + `4` CPCB/SPCB `REFERENCE_REGISTRY` stations with `aqi: null`), `rejected: 0`. |
| `GET /api/air-quality/stations?city=Delhi` | `200 OK` | `status: "partial"`, `5` validated stations (`1` `MODELLED` + `4` `REFERENCE_REGISTRY` with `aqi: null`), `rejected: 0`. |
| `GET /api/air-quality/stations?city=UnknownFakeCityXYZ` | `404 Not Found` | `{"detail":"Location 'UnknownFakeCityXYZ' was not found in India."}` — confirmed no silent fallback to Bhubaneswar. |
| `GET /api/air-quality/stations?lat=999&lon=999` | `422 Unprocessable Entity` | `{"detail":"Coordinates out of valid range: (999, 999)."}` — confirmed invalid coordinate rejection. |

---

## 3. Feature & Compliance Checklist

- **Google Maps JS SDK (`@vis.gl/react-google-maps`)**: Uses `APIProvider` (`language` + `region="IN"`), `Map as GoogleMap` (`mapId="DEMO_MAP_ID"`, `internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}`), `AdvancedMarker`, `InfoWindow`, `useAdvancedMarkerRef`, and `useMap`.
- **Demo Key Quota Defense**: `window.gm_authFailure`, `console.error` tap for `OverQuotaMapError`/`QuotaExceededError`, HTTP `429`/`RESOURCE_EXHAUSTED` dispatch, and root-level sticky amber banner in `App.tsx`.
- **Interactive Standing User Avatar Marker**: Full-body vector SVG avatars (`Neutral` default, `Male`, `Female`) selectable in `LiveMapView` and `SettingsView`, never inferred from user name; clicking the map drops/moves the standing avatar; clicking the avatar opens its `InfoWindow` with display name, coordinates, `"User-Selected Pin (Not an officially verified address)"` badge, timestamp, and Remove Marker button; local coordinate persistence is strictly opt-in via explicit consent checkbox.
- **Working Map Filters & Layers**: Layer tabs (`All Stations`, `AQI Category`, `PM2.5`, `PM10`, `Data Coverage`) and filter dropdowns (`AQI Category`, `Data Source`, `Data Availability`) dynamically filter both markers and the station sidebar.

---

## 4. Known Limitations & Unverified Items in Headless Environment

1. **Interactive Headless Browser Clicks / Tile Painting**: Because this sandbox does not run a Chromium/Playwright visual browser driver, live Google Maps vector tile painting and manual mouse-click interactions on the map canvas were verified via TypeScript/build/lint checks, live `/api/maps/config` key verification, and code review rather than automated browser screenshots.
2. **Live Physical CAAQMS Ground-Station Telemetry**: OpenAQ v3 live ground-station fetching is implemented in `server/services/openaq.ts`, but requires an `OPENAQ_API_KEY` environment variable to authenticate live ground-station measurements. When unconfigured, verified CPCB/SPCB ground stations are transparently marked `REFERENCE_REGISTRY` / `metadata_only` with `null` readings rather than fabricated values.
3. **Preserved Prior Features**: The top-of-header bilingual conditional AQI alert banner (`Header.tsx`) and Recharts 24-hour PM2.5 `AreaChart` (`OverviewDashboard.tsx`) remain intact and verified through compilation and linting.
