# PRANVYRA — Google Maps Platform Setup Guide

**Scope:** Browser map integration in **Air Intelligence** (`LiveMapView`, `GoogleMapProvider`, `GoogleAirQualityMap`)  
**Non-Secret Diagnostic Endpoint:** `GET /api/air-quality/map-config`

---

## 1. Architecture & Privacy Guarantees

PRANVYRA uses the Google Maps JavaScript API (`v=weekly`, `libraries=marker`) exclusively in the browser through client-side environment variables:

- **Dynamic Script Loader (`frontend/src/components/map/GoogleMapProvider.tsx`):**
  - Checks `VITE_GOOGLE_MAPS_API_KEY` and optional `VITE_GOOGLE_MAPS_MAP_ID` at runtime.
  - Manages explicit lifecycle states: `missing_key`, `loading`, `ready`, `auth_error` (`window.gm_authFailure`), and `load_error` (network/script failure or 10-second timeout).
- **Safe Pin Rendering (`frontend/src/components/map/GoogleAirQualityMap.tsx`):**
  - Validates finite geographic bounds (`[-90, 90]`, `[-180, 180]`) before creating overlays.
  - Renders city AQI zone rings, coordinate-validated monitoring station pins, and XSS-safe DOM `InfoWindow` popups disclosing provenance (`MEASURED` vs `REFERENCE_REGISTRY`), source, observation timestamp, and freshness.
  - Supports **Google Cloud Map ID** (`VITE_GOOGLE_MAPS_MAP_ID`) for `AdvancedMarkerElement` (`LIVE` / `REF` pill pins), and falls back cleanly to standard `google.maps.Marker` pins when no Map ID is set.
- **Zero-Tracking Consent (`frontend/src/components/map/LiveMapView.tsx`):**
  - Never triggers browser geolocation automatically on page load.
  - Requests `navigator.geolocation.getCurrentPosition` only when the user clicks **"Share My Location (Consent)"**.
  - Stores explicit user avatar preference (`neutral`, `male`, `female`) in `localStorage` (`pranvyra_map_avatar_preference`).

---

## 2. Google Cloud Project Setup Steps

1. **Create or Select a Google Cloud Project** in [Google Cloud Console](https://console.cloud.google.com/).
2. **Enable Cloud Billing** on that project (required by Google Maps Platform for Maps JavaScript API quota activation, including within the monthly free credit tier).
3. **Enable Required API:**
   - Navigate to **APIs & Services -> Library**.
   - Search for and enable **Maps JavaScript API**.
4. **Create a Restricted Browser API Key:**
   - Navigate to **APIs & Services -> Credentials -> Create Credentials -> API Key**.
   - Click **Edit API Key** and apply **both** restrictions:
     - **Application restrictions -> Websites (HTTP referrers):**
       - Local development:
         - `http://localhost:5173/*`
         - `http://127.0.0.1:5173/*`
       - Production deployment:
         - `https://your-production-domain/*`
     - **API restrictions -> Restrict key:**
       - Select **Maps JavaScript API** only.
5. **Optional — Create a Cloud Map ID (for `AdvancedMarkerElement`):**
   - Navigate to **Google Maps Platform -> Map Management -> Create Map ID**.
   - Give it a descriptive name (e.g., `pranvyra-india-air-map`), choose **JavaScript** + **Vector** (or Raster), and save the generated Map ID.

---

## 3. Frontend Environment Configuration

1. Copy the example template:
   ```bash
   cp frontend/.env.example frontend/.env
   ```
2. Populate `frontend/.env`:
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   VITE_GOOGLE_MAPS_API_KEY=your_restricted_browser_maps_key
   VITE_GOOGLE_MAPS_MAP_ID=optional_cloud_map_id
   ```
3. **Security Rule:**
   - Never place `GEMINI_API_KEY`, `ELEVENLABS_API_KEY`, or private backend tokens in `frontend/.env` (`VITE_*` variables are compiled into static client JS assets).
   - Never commit `frontend/.env` to Git (verify `.gitignore` excludes `.env*`).
4. Rebuild or restart Vite (`npm --prefix frontend run dev` or `npm --prefix frontend run build`) so `import.meta.env` picks up the new values.

---

## 4. Runtime States & Troubleshooting

| UI / Provider Status | Trigger Condition | Expected User Behaviour / Action |
| --- | --- | --- |
| `missing_key` | `VITE_GOOGLE_MAPS_API_KEY` is empty or unset | Renders `"Google Maps API Key Not Configured"` diagnostic banner with city coordinates & ready station count; **never fabricates fake tiles or markers**. |
| `loading` | Valid key present; waiting on `maps.googleapis.com` script | Renders `"Loading Google Maps JavaScript API..."` spinner container (`360px` height). |
| `auth_error` | Google Maps triggers `window.gm_authFailure` | Renders `"Google Maps Unavailable / Configuration Error"` explaining billing, API enablement, and HTTP referrer checks. |
| `load_error` | Network block, offline sandbox, or 10s script timeout | Renders explicit load-error diagnostic banner cleanly without throwing uncaught page exceptions. |
| `ready` | `window.google.maps.Map` initialized | Renders interactive Google Map centered on active city, AQI zone circle, station pins (`AdvancedMarkerElement` if `Map ID` set; `Marker` otherwise), and provenance `InfoWindow` popups. |
