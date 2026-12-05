from typing import Any
from uuid import UUID, UUID as UUIDValue

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import require_permission
from app.database.queries import create_row, delete_row, get_row, list_rows, record_admin_audit, update_row
from app.schemas.condition import ConditionCreate, ConditionRead, ConditionUpdate

router = APIRouter(prefix="/conditions", tags=["Conditions"])


@router.get("", response_model=list[ConditionRead])
def list_conditions(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[dict[str, Any]]:
    return list_rows("conditions", limit, order_by="name", offset=offset)


@router.get("/{condition_key}", response_model=ConditionRead)
def get_condition(condition_key: str) -> dict[str, Any]:
    try:
        UUIDValue(condition_key)
    except ValueError:
        condition = get_row("conditions", "slug", condition_key)
    else:
        condition = get_row("conditions", "id", condition_key)
    if condition is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Condition not found.")
    return condition


@router.post("", response_model=ConditionRead, status_code=status.HTTP_201_CREATED)
def create_condition(
    payload: ConditionCreate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    condition = create_row("conditions", payload.model_dump(mode="json"))
    record_admin_audit(str(user["id"]), "condition.created", "condition", str(condition["id"]))
    return condition


@router.put("/{condition_id}", response_model=ConditionRead)
def update_condition(
    condition_id: UUID,
    payload: ConditionUpdate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
    condition = update_row("conditions", str(condition_id), data)
    if condition is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Condition not found.")
    record_admin_audit(str(user["id"]), "condition.updated", "condition", str(condition_id))
    return condition


@router.delete("/{condition_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_condition(
    condition_id: UUID,
    user=Depends(require_permission("content:write")),
) -> Response:
    if not delete_row("conditions", str(condition_id)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Condition not found.")
    record_admin_audit(str(user["id"]), "condition.deleted", "condition", str(condition_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)