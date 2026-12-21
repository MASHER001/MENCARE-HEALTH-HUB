from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.core.security import AdminUser, require_admin
from app.models.health_fact import HealthFactCreate, HealthFactRead, HealthFactUpdate
from app.repositories.health_facts import HealthFactRepository, get_health_fact_repository

router = APIRouter(prefix="/health-facts", tags=["Health Facts"])


def _repository_error(exc: RuntimeError) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=str(exc),
    )


@router.get("", response_model=list[HealthFactRead], summary="List health facts")
def list_health_facts(repo: HealthFactRepository = Depends(get_health_fact_repository)):
    try:
        return repo.list()
    except RuntimeError as exc:
        raise _repository_error(exc) from exc


@router.get("/{fact_id}", response_model=HealthFactRead, summary="Get one health fact")
def get_health_fact(
    fact_id: UUID,
    repo: HealthFactRepository = Depends(get_health_fact_repository),
):
    try:
        fact = repo.get(str(fact_id))
    except RuntimeError as exc:
        raise _repository_error(exc) from exc

    if fact is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Health fact not found.")
    return fact


@router.post(
    "",
    response_model=HealthFactRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a health fact (admin only)",
)
def create_health_fact(
    payload: HealthFactCreate,
    _admin: AdminUser = Depends(require_admin),
    repo: HealthFactRepository = Depends(get_health_fact_repository),
):
    data = payload.model_dump(mode="json")
    try:
        return repo.create(data)
    except RuntimeError as exc:
        raise _repository_error(exc) from exc


@router.put("/{fact_id}", response_model=HealthFactRead, summary="Update a health fact (admin only)")
def update_health_fact(
    fact_id: UUID,
    payload: HealthFactUpdate,
    _admin: AdminUser = Depends(require_admin),
    repo: HealthFactRepository = Depends(get_health_fact_repository),
):
    data = payload.model_dump(exclude_unset=True, mode="json")
    if not data:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide at least one field to update.",
        )

    try:
        updated = repo.update(str(fact_id), data)
    except RuntimeError as exc:
        raise _repository_error(exc) from exc

    if updated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Health fact not found.")
    return updated


@router.delete(
    "/{fact_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a health fact (admin only)",
)
def delete_health_fact(
    fact_id: UUID,
    _admin: AdminUser = Depends(require_admin),
    repo: HealthFactRepository = Depends(get_health_fact_repository),
):
    try:
        existing = repo.get(str(fact_id))
    except RuntimeError as exc:
        raise _repository_error(exc) from exc

    if existing is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Health fact not found.")

    try:
        repo.delete(str(fact_id))
    except RuntimeError as exc:
        raise _repository_error(exc) from exc

    return Response(status_code=status.HTTP_204_NO_CONTENT)
