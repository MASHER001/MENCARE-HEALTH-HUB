from fastapi import APIRouter, HTTPException, Query, status

from app.services.search_service import global_search

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("", summary="Search all public content")
def search(
    q: str = Query(min_length=1, max_length=200),
    limit: int = Query(default=10, ge=1, le=50),
):
    try:
        return global_search(q, limit=limit)
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
