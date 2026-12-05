from uuid import uuid4

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
import httpx
from storage3.utils import StorageException

from app.core.config import settings
from app.core.security import require_permission
from app.database.queries import record_admin_audit
from app.database.supabase_client import get_admin_client
from app.middleware.rate_limit import enforce_rate_limit

router = APIRouter(prefix="/admin/media", tags=["Media"])

ALLOWED_MEDIA = {
    "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
    "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
    "image/webp": (
        ".webp",
        lambda data: len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP",
    ),
    "image/avif": (
        ".avif",
        lambda data: len(data) >= 12 and data[4:8] == b"ftyp" and b"avif" in data[8:16],
    ),
}


@router.post("")
async def upload_public_media(
    request: Request,
    file: UploadFile = File(...),
    user=Depends(require_permission("content:write")),
):
    enforce_rate_limit(
        request, action="media-upload", limit=30, window_seconds=3600
    )
    content_type = (file.content_type or "").lower()
    media_type = ALLOWED_MEDIA.get(content_type)
    if media_type is None:
        raise HTTPException(status_code=415, detail="Only JPEG, PNG, WebP, or AVIF images are accepted.")
    content = await file.read(settings.MAX_MEDIA_UPLOAD_BYTES + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    if len(content) > settings.MAX_MEDIA_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The image exceeds the configured upload size limit.")
    if not media_type[1](content):
        raise HTTPException(status_code=415, detail="The uploaded file content does not match its image type.")

    extension = media_type[0]
    object_path = f"{user['id']}/{uuid4().hex}{extension}"
    try:
        storage = get_admin_client().storage.from_(settings.SUPABASE_PUBLIC_MEDIA_BUCKET)
        storage.upload(
            object_path,
            content,
            {"content-type": content_type, "upsert": "false"},
        )
        public_url = storage.get_public_url(object_path)
    except (StorageException, RuntimeError, httpx.HTTPError) as exc:
        raise HTTPException(
            status_code=502,
            detail="The media could not be uploaded to storage.",
        ) from exc

    record_admin_audit(str(user["id"]), "media.uploaded", "public_media")
    return {
        "url": public_url,
        "content_type": content_type,
        "size_bytes": len(content),
    }
