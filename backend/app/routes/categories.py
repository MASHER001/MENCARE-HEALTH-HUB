from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import require_permission
from app.database.queries import create_row, delete_row, get_row, list_rows, record_admin_audit, update_row
from app.database.supabase_client import get_admin_client
from app.schemas.category import CategoryCreate, CategoryRead, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["Categories"])


@router.get("", response_model=list[CategoryRead])
def list_categories(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[dict[str, Any]]:
    return list_rows("categories", limit, order_by="name", offset=offset)


@router.get("/{category_id}", response_model=CategoryRead)
def get_category(category_id: UUID) -> dict[str, Any]:
    category = get_row("categories", "id", str(category_id))
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    return category


@router.post("", response_model=CategoryRead, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    category = create_row("categories", payload.model_dump(mode="json"))
    record_admin_audit(str(user["id"]), "category.created", "category", str(category["id"]))
    return category


@router.put("/{category_id}", response_model=CategoryRead)
def update_category(
    category_id: UUID,
    payload: CategoryUpdate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
    category = update_row("categories", str(category_id), data)
    if category is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    record_admin_audit(str(user["id"]), "category.updated", "category", str(category_id))
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_category(
    category_id: UUID,
    user=Depends(require_permission("content:write")),
) -> Response:
    for table in ("conditions", "health_facts", "myth_facts", "articles"):
        count = (
            get_admin_client()
            .table(table)
            .select("id", count="exact", head=True)
            .eq("category_id", str(category_id))
            .execute()
            .count
            or 0
        )
        if count:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This category is in use and cannot be deleted.",
            )
    if not delete_row("categories", str(category_id)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Category not found.")
    record_admin_audit(str(user["id"]), "category.deleted", "category", str(category_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)