# PRANVYRA — Production Deployment Guide
## Full-Stack Deployment on Modern Cloud Infrastructure
**Tagline:** Breathe Better. Live Smarter.  
**Developer:** Badal Kumar Sahu (`badalsahu200ns@gmail.com`)

---

## 1. Environment Variables Configuration

### 1.1 Backend Configuration (`backend/.env`)
```bash
# Server Port & Host
PORT=8000
HOST=0.0.0.0
ENVIRONMENT=production

# CORS Origins (comma-separated list of allowed frontend origins)
ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000,https://pranvyra.vercel.app

# Google Gemini API
# Tested with gemini-2.5-flash and gemini-1.5-flash
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# ElevenLabs Speech Engine & Conversational AI
# Private API key used exclusively by FastAPI gateway to generate signed URLs
ELEVENLABS_API_KEY=your_elevenlabs_api_key_here
ELEVENLABS_SPEECH_ENGINE_ID=f1abxvIEijusskcPWE5x
ELEVENLABS_API_BASE=https://api.elevenlabs.io

# Voice Session Controls
VOICE_SESSION_MAX_DURATION_SECONDS=600
VOICE_SESSION_RATE_LIMIT_PER_MINUTE=20

# Contact & Feedback Delivery Target
FEEDBACK_RECIPIENT_EMAIL=badalsahu200ns@gmail.com
```

### 1.2 Frontend Configuration (`frontend/.env`)
See the dedicated [Google Maps Platform Setup Guide](file:///D:/PRANVYR/docs/GOOGLE_MAPS_SETUP.md) for Google Cloud Console setup, Cloud Billing, HTTP-referrer API key restrictions, and optional Map ID instructions.
```bash
# Backend Gateway URL
VITE_API_BASE_URL=http://localhost:8000

# Google Maps JavaScript API (Browser Key Only — Restricted by HTTP Referrer & Maps JS API)
VITE_GOOGLE_MAPS_API_KEY=
# Optional Google Cloud Map ID (enables AdvancedMarkerElement; falls back to standard Marker when omitted)
VITE_GOOGLE_MAPS_MAP_ID=

# SECURITY NOTICE:
# NEVER place GEMINI_API_KEY, ELEVENLABS_API_KEY, or any private credentials in this file.
# All speech tokens, signed URLs, and LLM requests must strictly terminate at the FastAPI gateway.
```

---

## 2. Deployment Targets

### 2.1 Backend: Render / Railway / Fly.io / AWS ECS
- **Runtime:** Python 3.11+
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Endpoint:** `GET /health` (returns `{"status": "healthy", "service": "pranvyra-backend"}`)

### 2.2 Frontend: Vercel / Netlify / Cloudflare Pages
- **Framework Preset:** Vite
- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **SPA Rewrites:** Configure rewrite rule mapping `/*` to `/index.html`

---

## 3. Local Development Quickstart

### Backend Launch
```bash
cd backend
python -m venv venv
# On Windows: .\venv\Scripts\activate
# On Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend Launch
```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

---

## 4. Production Security & Audit Checklist
- [x] Zero API credentials bundled into client Vite build.
- [x] Ephemeral signed URLs for ElevenLabs voice sessions with 15-minute expiration.
- [x] Rate limits and session duration caps on voice endpoints.
- [x] 100% zero-auth access (no login barriers or password walls).
- [x] Deterministic 4-tier fallback handling offline environments and quotas.
