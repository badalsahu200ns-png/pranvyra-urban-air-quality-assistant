# PRANVYRA — Google Maps Platform Configuration Guide

## 1. Required Google Cloud APIs

Enable the following API in your Google Cloud project:
- **Maps JavaScript API** (required for interactive map rendering, map controls, `AdvancedMarkerElement`, and `InfoWindow`).

## 2. Environment Variables

Configure environment variables without committing `.env` or secrets to version control (see `.env.example`):

```bash
# Preferred Vite browser variable (optional if server-injected GOOGLE_MAPS_API_KEY is used)
VITE_GOOGLE_MAPS_API_KEY=your_restricted_browser_api_key

# Optional Cloud-styled Map ID (defaults to DEMO_MAP_ID for Advanced Markers)
VITE_GOOGLE_MAPS_MAP_ID=DEMO_MAP_ID

# Server-side runtime fallback (exposed via GET /api/maps/config without logging secrets)
GOOGLE_MAPS_API_KEY=your_restricted_browser_api_key

# Optional: Live ground-station OpenAQ v3 API key (if omitted, physical CPCB/SPCB stations remain metadata_only)
OPENAQ_API_KEY=
```

### Key Resolution Order
1. `import.meta.env.VITE_GOOGLE_MAPS_API_KEY` (Vite build/dev environment)
2. Runtime `GET /api/maps/config` reading `process.env.VITE_GOOGLE_MAPS_API_KEY` or `process.env.GOOGLE_MAPS_API_KEY`
3. If neither is configured, `GoogleAirQualityMap` renders a transparent configuration guidance card and never displays a fake map.

## 3. Google Cloud Console Setup & API Key Restrictions

To prevent unauthorized quota usage, restrict your browser API key in Google Cloud Console:

1. Open **Google Cloud Console → APIs & Services → Credentials**.
2. Select your Google Maps Platform API key.
3. Under **Application restrictions**, choose **Websites (HTTP referrers)** and allow only your deployment and local development origins:
   - `http://localhost:3000/*`
   - `http://localhost:5173/*`
   - `https://<your-production-domain>/*`
4. Under **API restrictions**, select **Restrict key** and allow only:
   - **Maps JavaScript API**
5. Save changes (propagation can take up to 5 minutes).

Official restriction documentation:
- https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys

## 4. Map ID Configuration for Advanced Markers

`AdvancedMarkerElement` requires a valid `mapId`:
- Development/demo default: `DEMO_MAP_ID`
- Production custom styling: Create a Vector Map ID in **Google Cloud Console → Google Maps Platform → Map Management** and assign it to `VITE_GOOGLE_MAPS_MAP_ID`.

## 5. Quota & Billing Safeguards

- When running with an AI Studio auto-provisioned demo key, PRANVYRA monitors `window.gm_authFailure`, `OverQuotaMapError`, `QuotaExceededError`, and HTTP `429`/`RESOURCE_EXHAUSTED` responses, displaying a non-blocking sticky banner with update instructions:
  - https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors
- Backend station responses are cached in-memory for 120 seconds (`STATION_CACHE_TTL_MS`) to minimize repeated upstream queries.
