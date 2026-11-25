from fastapi import APIRouter
from app.models.schemas import CopilotChatRequest, CopilotChatResponse
from app.services.gemini_service import ask_gemini_copilot

router = APIRouter(prefix="/api/copilot", tags=["PRANVYRA AI Copilot"])


@router.post("/chat", response_model=CopilotChatResponse)
def chat_with_copilot(payload: CopilotChatRequest):
    """
    Executes conversational intelligence query via Google Gemini Flash
    with ground-truth domain tool integration and structured output.
    """
    context_dict = {
        "location": payload.context_location or "Bhubaneswar",
        "aqi": payload.context_aqi,
        "profile": payload.context_profile.model_dump() if payload.context_profile else {}
    }

    result = ask_gemini_copilot(
        prompt=payload.prompt,
        language=payload.language,
        context=context_dict
    )
    result.pop("provider", None)

    return CopilotChatResponse(**result)
