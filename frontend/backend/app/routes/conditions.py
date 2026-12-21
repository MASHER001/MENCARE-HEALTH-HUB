from app.models.condition import ConditionCreate, ConditionRead, ConditionUpdate
from app.repositories.conditions import get_condition_repository
from app.routes._crud import build_crud_router

router = build_crud_router(
    prefix="/conditions",
    tag="Conditions",
    singular="condition",
    plural="conditions",
    create_schema=ConditionCreate,
    update_schema=ConditionUpdate,
    read_schema=ConditionRead,
    repository_dependency=get_condition_repository,
)
