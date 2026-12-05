from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request, Response, status

from app.core.security import require_permission
from app.middleware.rate_limit import enforce_rate_limit
from app.schemas.content import ContactRead, ContactStatusUpdate, ContactSubmission
from app.services import content_service

router = APIRouter(prefix="/contact", tags=["Contact"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
def submit_contact_message(payload: ContactSubmission, request: Request):
    enforce_rate_limit(
        request, action="contact-submit", limit=5, window_seconds=3600
    )
    content_service.submit_contact(payload.model_dump(mode="json"))
    return {"message": "Your enquiry has been received."}


@router.get(
    "/submissions",
    response_model=list[ContactRead],
    dependencies=[Depends(require_permission("enquiries:read"))],
)
def list_contact_messages(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    return content_service.list_contact_submissions(limit, offset)


@router.put(
    "/submissions/{message_id}",
    response_model=ContactRead,
    dependencies=[Depends(require_permission("enquiries:manage"))],
)
def update_contact_message(
    message_id: UUID,
    payload: ContactStatusUpdate,
    user=Depends(require_permission("enquiries:manage")),
):
    return content_service.update_contact_submission(
        str(message_id),
        payload.model_dump(exclude_unset=True, mode="json"),
        str(user["id"]),
    )


@router.delete(
    "/submissions/{message_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_permission("enquiries:manage"))],
)
def delete_contact_message(
    message_id: UUID,
    user=Depends(require_permission("enquiries:manage")),
):
    content_service.delete_contact_submission(str(message_id), str(user["id"]))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
