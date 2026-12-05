from datetime import date
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Response, UploadFile, status
from pydantic import ValidationError

from app.core.config import settings
from app.core.security import require_permission
from app.schemas.chat import KnowledgeDocumentCreate, KnowledgeDocumentRead, KnowledgeDocumentUpdate
from app.services import knowledge_service

router = APIRouter(prefix="/admin/knowledge", tags=["Admin Knowledge Management"])
ALLOWED_TEXT_TYPES = {
    ".md": {"text/markdown", "text/plain", "application/octet-stream"},
    ".txt": {"text/plain", "application/octet-stream"},
}


@router.get("", response_model=list[KnowledgeDocumentRead], summary="List knowledge documents for review")
def list_knowledge_documents(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    q: str | None = Query(default=None, max_length=120),
    status: Literal["draft", "in_review", "approved", "rejected", "archived"] | None = None,
    user=Depends(require_permission("knowledge:read")),
):
    del user
    return knowledge_service.list_documents(limit, offset, q, status)


@router.post(
    "",
    response_model=KnowledgeDocumentRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a draft knowledge document",
)
def create_knowledge_document(
    payload: KnowledgeDocumentCreate,
    user=Depends(require_permission("knowledge:write")),
):
    return knowledge_service.create_document(
        payload.model_dump(mode="json"),
        str(user["id"]),
    )


@router.post(
    "/upload",
    response_model=KnowledgeDocumentRead,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a UTF-8 text or Markdown source as a draft",
)
async def upload_knowledge_document(
    file: UploadFile = File(...),
    title: str = Form(..., min_length=3, max_length=250),
    source_url: str = Form(..., min_length=12, max_length=2048),
    publisher: str = Form(..., min_length=2, max_length=200),
    topic: str = Form(..., min_length=2, max_length=120),
    version: str = Form(..., min_length=1, max_length=60),
    publication_date: date | None = Form(default=None),
    user=Depends(require_permission("knowledge:write")),
):
    filename = (file.filename or "").lower()
    extension = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""
    allowed_types = ALLOWED_TEXT_TYPES.get(extension)
    if allowed_types is None or file.content_type not in allowed_types:
        raise HTTPException(
            status_code=415,
            detail="Upload a UTF-8 .txt or .md knowledge document.",
        )
    raw_content = await file.read(settings.MAX_KNOWLEDGE_UPLOAD_BYTES + 1)
    if len(raw_content) > settings.MAX_KNOWLEDGE_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The knowledge document exceeds the upload size limit.")
    try:
        content = raw_content.decode("utf-8-sig").strip()
    except UnicodeDecodeError as exc:
        raise HTTPException(status_code=422, detail="Knowledge documents must use UTF-8 text encoding.") from exc
    if not content:
        raise HTTPException(status_code=422, detail="The uploaded knowledge document is empty.")
    try:
        payload = KnowledgeDocumentCreate.model_validate(
            {
                "title": title,
                "source_url": source_url,
                "publisher": publisher,
                "publication_date": publication_date,
                "topic": topic,
                "version": version,
                "content": content,
            }
        )
    except ValidationError as exc:
        details = [
            {"field": ".".join(str(item) for item in error["loc"]), "message": error["msg"]}
            for error in exc.errors()
        ]
        raise HTTPException(status_code=422, detail=details) from exc
    return knowledge_service.create_document(
        payload.model_dump(mode="json"),
        str(user["id"]),
    )


@router.put(
    "/{document_id}",
    response_model=KnowledgeDocumentRead,
    summary="Update a knowledge document and require re-review for changed content",
)
def update_knowledge_document(
    document_id: UUID,
    payload: KnowledgeDocumentUpdate,
    user=Depends(require_permission("knowledge:write")),
):
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=400, detail="No fields were provided for update.")
    return knowledge_service.update_document(str(document_id), data, str(user["id"]))


@router.post(
    "/{document_id}/submit-review",
    response_model=KnowledgeDocumentRead,
    summary="Submit a draft knowledge document for review",
)
def submit_knowledge_review(
    document_id: UUID,
    user=Depends(require_permission("knowledge:write")),
):
    return knowledge_service.submit_for_review(str(document_id), str(user["id"]))


@router.post(
    "/{document_id}/approve",
    response_model=KnowledgeDocumentRead,
    summary="Approve an in-review document from an allowed clinical source domain",
)
def approve_knowledge_document(
    document_id: UUID,
    user=Depends(require_permission("knowledge:review")),
):
    return knowledge_service.approve_document(str(document_id), str(user["id"]))


@router.post(
    "/{document_id}/reject",
    response_model=KnowledgeDocumentRead,
    summary="Reject a knowledge document under review",
)
def reject_knowledge_document(
    document_id: UUID,
    user=Depends(require_permission("knowledge:review")),
):
    return knowledge_service.reject_document(str(document_id), str(user["id"]))


@router.delete(
    "/{document_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Remove a knowledge document and its chunks",
)
def delete_knowledge_document(
    document_id: UUID,
    user=Depends(require_permission("knowledge:manage")),
):
    knowledge_service.delete_document(str(document_id), str(user["id"]))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
