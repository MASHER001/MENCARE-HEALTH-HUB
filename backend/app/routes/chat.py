from fastapi import APIRouter, HTTPException, Request, Response, status

from app.middleware.rate_limit import enforce_rate_limit
from app.schemas.chat import (
    ChatFeedbackRequest,
    ChatFeedbackResponse,
    ChatMessageRequest,
    ChatMessageResponse,
    ChatSource,
)
from app.services import chat_service

router = APIRouter(prefix="/chat", tags=["Health Education Assistant"])


@router.get("/suggestions", summary="Get suggested questions and the AI privacy notice")
def chat_suggestions():
    return {
        "suggestions": chat_service.SUGGESTIONS,
        "registration_required": False,
        "privacy_notice": chat_service.PRIVACY_NOTICE,
        "disclaimer": chat_service.DISCLAIMER,
    }


@router.post(
    "/message",
    response_model=ChatMessageResponse,
    summary="Answer a consented health-education question using approved sources",
)
async def chat_message(payload: ChatMessageRequest, request: Request):
    enforce_rate_limit(
        request,
        action="chat-message",
        limit=20,
        window_seconds=60 * 60,
    )
    return await chat_service.answer_message(payload)


@router.get(
    "/sources/{source_id}",
    response_model=ChatSource,
    summary="Get metadata for a cited, approved source",
)
def get_chat_source(source_id: str):
    if len(source_id) > 80:
        raise HTTPException(status_code=404, detail="Approved source not found.")
    return chat_service.source_metadata(source_id)


@router.post(
    "/feedback",
    status_code=status.HTTP_202_ACCEPTED,
    response_model=ChatFeedbackResponse,
    summary="Submit optional assistant feedback",
)
def chat_feedback(payload: ChatFeedbackRequest, request: Request):
    enforce_rate_limit(
        request,
        action="chat-feedback",
        limit=10,
        window_seconds=60 * 60,
    )
    if not payload.consent_to_store_feedback:
        return {"recorded": False, "message": "Feedback was not stored without your consent."}
    chat_service.save_feedback(payload.helpful, payload.reason)
    return {"recorded": True, "message": "Thank you for your feedback."}


@router.delete("/session", status_code=status.HTTP_204_NO_CONTENT, summary="Clear the stateless conversation")
def delete_chat_session():
    return Response(status_code=status.HTTP_204_NO_CONTENT)
