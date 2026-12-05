from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import require_permission
from app.database.queries import create_row, delete_row, get_row, list_rows, record_admin_audit, update_row
from app.schemas.health_fact import HealthFactCreate, HealthFactRead, HealthFactUpdate

router = APIRouter(prefix="/health-facts", tags=["Health Facts"])


@router.get("", response_model=list[HealthFactRead])
def list_health_facts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[dict[str, Any]]:
    return list_rows("health_facts", limit, offset=offset)


@router.get("/{fact_id}", response_model=HealthFactRead)
def get_health_fact(fact_id: UUID) -> dict[str, Any]:
    fact = get_row("health_facts", "id", str(fact_id))
    if fact is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Health fact not found.")
    return fact


@router.post("", response_model=HealthFactRead, status_code=status.HTTP_201_CREATED)
def create_health_fact(
    payload: HealthFactCreate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    fact = create_row("health_facts", payload.model_dump(mode="json"))
    record_admin_audit(str(user["id"]), "health_fact.created", "health_fact", str(fact["id"]))
    return fact


@router.put("/{fact_id}", response_model=HealthFactRead)
def update_health_fact(
    fact_id: UUID,
    payload: HealthFactUpdate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
    fact = update_row("health_facts", str(fact_id), data)
    if fact is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Health fact not found.")
    record_admin_audit(str(user["id"]), "health_fact.updated", "health_fact", str(fact_id))
    return fact


@router.delete("/{fact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_health_fact(
    fact_id: UUID,
    user=Depends(require_permission("content:write")),
) -> Response:
    if not delete_row("health_facts", str(fact_id)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Health fact not found.")
    record_admin_audit(str(user["id"]), "health_fact.deleted", "health_fact", str(fact_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)