import dotenv from 'dotenv';

dotenv.config();

export const settings = {
  APP_NAME: 'PRANVYRA',
  APP_TAGLINE: 'Breathe Better. Live Smarter.',
  ENVIRONMENT: process.env.ENVIRONMENT || 'development',
  PORT: Number(process.env.PORT || '3000'),
  HOST: process.env.HOST || '0.0.0.0',
  ALLOWED_ORIGINS: (
    process.env.ALLOWED_ORIGINS ||
    'http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://localhost:4173'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-4-hydrogen',
  ELEVENLABS_API_KEY: process.env.ELEVENLABS_API_KEY || '',
  ELEVENLABS_SPEECH_ENGINE_ID:
    process.env.ELEVENLABS_SPEECH_ENGINE_ID || 'f1abxvIEijusskcPWE5x',
  ELEVENLABS_API_BASE:
    process.env.ELEVENLABS_API_BASE || 'https://api.elevenlabs.io',
  FEEDBACK_RECIPIENT_EMAIL:
    process.env.FEEDBACK_RECIPIENT_EMAIL || 'badalsahu200ns@gmail.com',
  GOOGLE_MAPS_API_KEY: process.env.GOOGLE_MAPS_API_KEY || '',
  VITE_GOOGLE_MAPS_API_KEY: process.env.VITE_GOOGLE_MAPS_API_KEY || '',
  VITE_GOOGLE_MAPS_MAP_ID: process.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID',
  OPENAQ_API_KEY: process.env.OPENAQ_API_KEY || '',
};
