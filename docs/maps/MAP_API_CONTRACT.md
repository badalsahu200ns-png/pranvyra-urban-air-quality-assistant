# PRANVYRA — Map API Contract

All map endpoints are served by the existing Express TypeScript backend (`server/routes/airAndWeather.ts` and `server/services/openaq.ts`).

---

## 1. `GET /api/air-quality/stations`

Returns coordinate-validated monitoring stations and regional atmospheric coverage for a resolved Indian city or coordinate pair.

### Query Parameters
| Parameter | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `city` | `string` | Optional* | Indian city name (e.g., `Bhubaneswar`, `Delhi`, `Mumbai`, `Bengaluru`, `Pune`). *Defaults to `Bhubaneswar` only if `city`, `lat`, and `lon` are all omitted. Never falls back when an explicit `city` cannot be resolved. |
| `lat` | `number` | Optional | Latitude in `[-90, 90]`. Must be paired with `lon`. |
| `lon` | `number` | Optional | Longitude in `[-180, 180]`. Must be paired with `lat`. |

### Error Responses
- **`404 Not Found`**: Explicit city cannot be resolved in India (`{ "detail": "Location '...' could not be resolved in India..." }`).
- **`422 Unprocessable Entity`**: Empty city string or invalid/out-of-range coordinates (`{ "detail": "..." }`).

### Success Response (`200 OK`)
```json
{
  "status": "partial",
  "location": {
    "name": "Bhubaneswar",
    "state": "Odisha",
    "country": "India",
    "latitude": 20.2961,
    "longitude": 85.8245
  },
  "stations": [
    {
      "station_id": "MODEL_GRID_BHUBANESWAR",
      "station_name": "Bhubaneswar Regional Atmospheric Grid",
      "city": "Bhubaneswar",
      "state": "Odisha",
      "latitude": 20.2961,
      "longitude": 85.8245,
      "distance_km": 0,
      "aqi": 118,
      "aqi_category": "Moderate",
      "aqi_category_hi": "मध्यम",
      "pollutants": {
        "pm25": 48.2,
        "pm10": 76.5,
        "no2": 18.1,
        "so2": 7.4,
        "co": 0.6,
        "o3": 41.0
      },
      "source": "Open-Meteo Atmospheric Chemistry (CAMS/Global)",
      "measured_at": "2026-11-25T08:00:00Z",
      "data_classification": "MODELLED",
      "data_status": "available",
      "is_regional_model": true
    },
    {
      "station_id": "OD_BBSR_01",
      "station_name": "IRC Village, Nayapalli CAAQMS",
      "city": "Bhubaneswar",
      "state": "Odisha",
      "latitude": 20.301,
      "longitude": 85.819,
      "distance_km": 0.79,
      "aqi": null,
      "aqi_category": "Unavailable",
      "aqi_category_hi": "डेटा अनुपलब्ध",
      "pollutants": {
        "pm25": null,
        "pm10": null,
        "no2": null,
        "so2": null,
        "co": null,
        "o3": null
      },
      "source": "CPCB / SPCB Station Reference Directory",
      "measured_at": null,
      "data_classification": "REFERENCE_REGISTRY",
      "data_status": "metadata_only",
      "is_regional_model": false
    }
  ],
  "station_counts": {
    "total": 5,
    "measured": 0,
    "modelled": 1,
    "metadata_only": 4,
    "unavailable": 0
  },
  "rejected_invalid_count": 0,
  "source_summary": "Open-Meteo Regional Atmospheric Grid (Modelled) + CPCB/SPCB Reference Station Registry",
  "retrieved_at": "2026-11-25T11:45:00.000Z",
  "warnings": [
    "Physical CPCB/SPCB station pins show verified registry coordinates; live station-level CAAQMS sensor feeds require an authenticated OpenAQ/CPCB feed and are marked Unavailable (never fabricated)."
  ]
}
```

### Data Integrity & Validation Rules
1. **Strict Coordinate Validation**: Every station record passes `isValidStationCoordinate(lat, lon)` — rejecting `NaN`, non-finite numbers, values outside `[-90, 90]` / `[-180, 180]`, and `(0, 0)` Null Island. Dropped records are counted in `rejected_invalid_count`.
2. **No Fabricated Readings**: When live station-level feeds (OpenAQ v3 / CPCB CAAQMS) are not connected, verified directory stations return `aqi: null`, all pollutant fields `null`, `measured_at: null`, `data_classification: "REFERENCE_REGISTRY"`, and `data_status: "metadata_only"`. Unknown values are never replaced with `0`.
3. **Clear Model vs. Ground Distinction**: Regional Open-Meteo CAMS data is explicitly labelled `data_classification: "MODELLED"` and `is_regional_model: true`, never disguised as a physical CPCB sensor.
4. **Caching**: Responses are cached in memory for 120 seconds per resolved `(city, lat, lon)`.

---

## 2. `GET /api/maps/config`

Returns browser-safe Google Maps JavaScript API configuration resolved from runtime environment variables (`Cache-Control: no-store`). API key values are never written to server logs.

### Response (`200 OK`)
```json
{
  "apiKey": "<runtime-configured-browser-key-or-empty>",
  "mapId": "DEMO_MAP_ID",
  "configured": true
}
```
