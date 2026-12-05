from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import require_permission
from app.database.queries import record_admin_audit
from app.database.supabase_client import get_admin_client, get_public_client
from app.schemas.myth_fact import MythFactCreate, MythFactRead, MythFactUpdate

router = APIRouter(tags=["Myth vs Fact"])


@router.get("/myth-facts", response_model=list[MythFactRead], summary="List myth vs fact entries")
def list_myth_facts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[dict[str, Any]]:
    response = (
        get_public_client()
        .table("myth_facts")
        .select("*")
        .order("created_at", desc=True)
        .range(offset, offset + limit - 1)
        .execute()
    )
    return response.data or []


@router.get("/myth-facts/{myth_fact_id}", response_model=MythFactRead, summary="Fetch one myth vs fact entry")
def get_myth_fact(myth_fact_id: UUID) -> dict[str, Any]:
    response = (
        get_public_client()
        .table("myth_facts")
        .select("*")
        .eq("id", str(myth_fact_id))
        .limit(1)
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Myth vs fact not found.")
    return response.data[0]


@router.post(
    "/myth-facts",
    response_model=MythFactRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a myth vs fact entry",
)
def create_myth_fact(
    myth_fact: MythFactCreate,
    user: dict[str, Any] = Depends(require_permission("content:write")),
) -> dict[str, Any]:
    response = (
        get_admin_client()
        .table("myth_facts")
        .insert(myth_fact.model_dump(mode="json"))
        .select("*")
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Unable to create myth vs fact entry.")
    record_admin_audit(str(user["id"]), "myth_fact.created", "myth_fact", str(response.data[0]["id"]))
    return response.data[0]


@router.put("/myth-facts/{myth_fact_id}", response_model=MythFactRead, summary="Update a myth vs fact entry")
def update_myth_fact(
    myth_fact_id: UUID,
    myth_fact: MythFactUpdate,
    user: dict[str, Any] = Depends(require_permission("content:write")),
) -> dict[str, Any]:
    update_data = myth_fact.model_dump(exclude_unset=True, mode="json")
    if not update_data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")

    response = (
        get_admin_client()
        .table("myth_facts")
        .update(update_data)
        .eq("id", str(myth_fact_id))
        .select("*")
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Myth vs fact not found.")
    record_admin_audit(str(user["id"]), "myth_fact.updated", "myth_fact", str(myth_fact_id))
    return response.data[0]


@router.delete("/myth-facts/{myth_fact_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a myth vs fact entry")
def delete_myth_fact(
    myth_fact_id: UUID,
    user: dict[str, Any] = Depends(require_permission("content:write")),
) -> Response:
    response = (
        get_admin_client()
        .table("myth_facts")
        .delete()
        .eq("id", str(myth_fact_id))
        .select("id")
        .execute()
    )
    if not response.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Myth vs fact not found.")
    record_admin_audit(str(user["id"]), "myth_fact.deleted", "myth_fact", str(myth_fact_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)
