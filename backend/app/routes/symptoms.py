from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status

from app.core.security import require_permission
from app.database.queries import create_row, delete_row, get_row, list_rows, record_admin_audit, update_row
from app.schemas.symptom import SymptomCreate, SymptomRead, SymptomUpdate

router = APIRouter(prefix="/symptoms", tags=["Symptoms"])


@router.get("", response_model=list[SymptomRead])
def list_symptoms(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[dict[str, Any]]:
    return list_rows("symptoms", limit, order_by="name", offset=offset)


@router.get("/{symptom_id}", response_model=SymptomRead)
def get_symptom(symptom_id: UUID) -> dict[str, Any]:
    symptom = get_row("symptoms", "id", str(symptom_id))
    if symptom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Symptom not found.")
    return symptom


@router.post("", response_model=SymptomRead, status_code=status.HTTP_201_CREATED)
def create_symptom(
    payload: SymptomCreate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    symptom = create_row("symptoms", payload.model_dump(mode="json"))
    record_admin_audit(str(user["id"]), "symptom.created", "symptom", str(symptom["id"]))
    return symptom


@router.put("/{symptom_id}", response_model=SymptomRead)
def update_symptom(
    symptom_id: UUID,
    payload: SymptomUpdate,
    user=Depends(require_permission("content:write")),
) -> dict[str, Any]:
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
    symptom = update_row("symptoms", str(symptom_id), data)
    if symptom is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Symptom not found.")
    record_admin_audit(str(user["id"]), "symptom.updated", "symptom", str(symptom_id))
    return symptom


@router.delete("/{symptom_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_symptom(
    symptom_id: UUID,
    user=Depends(require_permission("content:write")),
) -> Response:
    if not delete_row("symptoms", str(symptom_id)):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Symptom not found.")
    record_admin_audit(str(user["id"]), "symptom.deleted", "symptom", str(symptom_id))
    return Response(status_code=status.HTTP_204_NO_CONTENT)