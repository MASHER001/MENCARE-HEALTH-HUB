from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.security import (
    assert_permission,
    get_optional_admin_user,
    require_admin,
    require_permission,
)
from app.schemas.content import ArticleCreate, ArticleRead, ArticleUpdate
from app.services import content_service

router = APIRouter(prefix="/articles", tags=["Health Articles"])


@router.get("", response_model=list[ArticleRead])
def list_articles(
    q: str | None = Query(default=None, min_length=1, max_length=120),
    category: str | None = Query(default=None, max_length=120),
    featured: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    admin=Depends(get_optional_admin_user),
):
    if admin is not None:
        assert_permission(admin, "content:read")
    return content_service.list_articles(
        limit=limit,
        offset=offset,
        public_only=admin is None,
        category=category,
        query=q,
        featured_only=featured,
    )


@router.get("/featured", response_model=list[ArticleRead])
def list_featured_articles(
    limit: int = Query(default=6, ge=1, le=20),
    admin=Depends(get_optional_admin_user),
):
    if admin is not None:
        assert_permission(admin, "content:read")
    return content_service.list_articles(
        limit=limit,
        offset=0,
        public_only=admin is None,
        featured_only=True,
    )


@router.get("/{identifier}/related", response_model=list[ArticleRead])
def list_related_articles(
    identifier: str,
    limit: int = Query(default=4, ge=1, le=12),
    admin=Depends(get_optional_admin_user),
):
    if admin is not None:
        assert_permission(admin, "content:read")
    article = content_service.get_article(identifier, public_only=admin is None)
    if article is None:
        raise HTTPException(status_code=404, detail="Article not found.")
    records = content_service.list_articles(
        limit=limit + 1,
        offset=0,
        public_only=admin is None,
        category=article.get("category_id"),
    )
    return [record for record in records if record["id"] != article["id"]][:limit]


@router.get("/{identifier}", response_model=ArticleRead)
def get_article(identifier: str, admin=Depends(get_optional_admin_user)):
    if admin is not None:
        assert_permission(admin, "content:read")
    article = content_service.get_article(identifier, public_only=admin is None)
    if article is None:
        raise HTTPException(status_code=404, detail="Article not found.")
    return article


@router.post(
    "",
    response_model=ArticleRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_permission("content:write"))],
)
def create_article(payload: ArticleCreate, user=Depends(require_admin)):
    data = payload.model_dump(mode="json")
    if data["status"] == "published":
        assert_permission(user, "content:publish")
    if data["review_status"] == "approved":
        assert_permission(user, "content:review")
    return content_service.save_article(data, str(user["id"]))


@router.put("/{article_id}", response_model=ArticleRead)
def update_article(
    article_id: UUID,
    payload: ArticleUpdate,
    user=Depends(require_admin),
):
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=400, detail="No fields were provided for update.")
    if "review_status" in data or "reviewed_at" in data:
        assert_permission(user, "content:review")
    if data.get("status") == "published":
        assert_permission(user, "content:publish")
    if set(data).difference({"review_status", "reviewed_at"}):
        assert_permission(user, "content:write")
    return content_service.save_article(data, str(user["id"]), str(article_id))


@router.delete("/{article_id}", status_code=status.HTTP_204_NO_CONTENT)
def archive_article(
    article_id: UUID,
    user=Depends(require_permission("content:write")),
):
    content_service.delete_article(str(article_id), str(user["id"]))
