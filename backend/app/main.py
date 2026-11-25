from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api import (
    air_quality,
    family_planner,
    indoor_air,
    daily_routine,
    green_impact,
    ai_copilot,
    community,
    feedback,
    voice,
    weather,
    routing,
    decisions
)

app = FastAPI(
    title=settings.APP_NAME,
    description="India's Personal & Community Clean-Air Intelligence Platform — CPCB NAQI, Gemini Flash Copilot & Household Defense.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(air_quality.router)
app.include_router(family_planner.router)
app.include_router(indoor_air.router)
app.include_router(daily_routine.router)
app.include_router(green_impact.router)
app.include_router(ai_copilot.router)
app.include_router(community.router)
app.include_router(feedback.router)
app.include_router(voice.router)
app.include_router(weather.router)
app.include_router(routing.router)
app.include_router(decisions.router)


@app.get("/health")
def health_check():
    """Health check endpoint for deployment monitoring."""
    return {
        "status": "healthy",
        "service": "pranvyra-backend",
        "app_name": settings.APP_NAME,
        "tagline": settings.APP_TAGLINE,
        "environment": settings.ENVIRONMENT
    }


@app.get("/")
def root():
    return {
        "platform": settings.APP_NAME,
        "tagline": settings.APP_TAGLINE,
        "status": "online",
        "docs": "/docs",
        "health": "/health"
    }
