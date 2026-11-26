import os
from pathlib import Path
from pydantic import BaseModel
from dotenv import load_dotenv

_ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH)

class Settings(BaseModel):
    APP_NAME: str = "PRANVYRA"
    APP_TAGLINE: str = "Breathe Better. Live Smarter."
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    PORT: int = int(os.getenv("PORT", "8000"))
    HOST: str = os.getenv("HOST", "0.0.0.0")
    
    ALLOWED_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://localhost:4173"
        ).split(",")
        if origin.strip()
    ]
    
    # Gemini API settings
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3-flash-preview")
    
    # ElevenLabs Speech Engine & Conversational AI settings
    ELEVENLABS_API_KEY: str = os.getenv("ELEVENLABS_API_KEY", "")
    ELEVENLABS_SPEECH_ENGINE_ID: str = os.getenv("ELEVENLABS_SPEECH_ENGINE_ID", "f1abxvIEijusskcPWE5x")
    ELEVENLABS_API_BASE: str = os.getenv("ELEVENLABS_API_BASE", "https://api.elevenlabs.io")
    VOICE_SESSION_MAX_DURATION_SECONDS: int = int(os.getenv("VOICE_SESSION_MAX_DURATION_SECONDS", "600"))
    VOICE_SESSION_RATE_LIMIT_PER_MINUTE: int = int(os.getenv("VOICE_SESSION_RATE_LIMIT_PER_MINUTE", "20"))
    
    # Feedback recipient
    FEEDBACK_RECIPIENT_EMAIL: str = os.getenv("FEEDBACK_RECIPIENT_EMAIL", "badalsahu200ns@gmail.com")

settings = Settings()
