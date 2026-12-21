from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Response, status

from app.core.security import AdminUser, require_admin


def _repository_error(exc: RuntimeError) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=str(exc),
    )


def build_crud_router(
    *,
    prefix: str,
    tag: str,
    singular: str,
    plural: str,
    create_schema,
    update_schema,
    read_schema,
    repository_dependency,
) -> APIRouter:
    """Build a router with public reads and admin-only writes for one resource."""
    router = APIRouter(prefix=prefix, tags=[tag])
    not_found = f"{singular.capitalize()} not found."

    @router.get("", response_model=list[read_schema], summary=f"List {plural}")
    def list_items(repo=Depends(repository_dependency)):
        try:
            return repo.list()
        except RuntimeError as exc:
            raise _repository_error(exc) from exc

    @router.get("/{item_id}", response_model=read_schema, summary=f"Get one {singular}")
    def get_item(item_id: UUID, repo=Depends(repository_dependency)):
        try:
            item = repo.get(str(item_id))
        except RuntimeError as exc:
            raise _repository_error(exc) from exc

        if item is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=not_found)
        return item

    @router.post(
        "",
        response_model=read_schema,
        status_code=status.HTTP_201_CREATED,
        summary=f"Create a {singular} (admin only)",
    )
    def create_item(
        payload: create_schema,
        _admin: AdminUser = Depends(require_admin),
        repo=Depends(repository_dependency),
    ):
        data = payload.model_dump(mode="json")
        try:
            return repo.create(data)
        except RuntimeError as exc:
            raise _repository_error(exc) from exc

    @router.put(
        "/{item_id}",
        response_model=read_schema,
        summary=f"Update a {singular} (admin only)",
    )
    def update_item(
        item_id: UUID,
        payload: update_schema,
        _admin: AdminUser = Depends(require_admin),
        repo=Depends(repository_dependency),
    ):
        data = payload.model_dump(exclude_unset=True, mode="json")
        if not data:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Provide at least one field to update.",
            )

        try:
            updated = repo.update(str(item_id), data)
        except RuntimeError as exc:
            raise _repository_error(exc) from exc

        if updated is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=not_found)
        return updated

    @router.delete(
        "/{item_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        summary=f"Delete a {singular} (admin only)",
    )
    def delete_item(
        item_id: UUID,
        _admin: AdminUser = Depends(require_admin),
        repo=Depends(repository_dependency),
    ):
        try:
            existing = repo.get(str(item_id))
        except RuntimeError as exc:
            raise _repository_error(exc) from exc

        if existing is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=not_found)

        try:
            repo.delete(str(item_id))
        except RuntimeError as exc:
            raise _repository_error(exc) from exc

        return Response(status_code=status.HTTP_204_NO_CONTENT)

    return router
