from app.models.myth_fact import MythFactCreate, MythFactRead, MythFactUpdate
from app.repositories.myth_facts import get_myth_fact_repository
from app.routes._crud import build_crud_router

router = build_crud_router(
    prefix="/myth-facts",
    tag="Myth vs Fact",
    singular="myth/fact entry",
    plural="myth/fact entries",
    create_schema=MythFactCreate,
    update_schema=MythFactUpdate,
    read_schema=MythFactRead,
    repository_dependency=get_myth_fact_repository,
)
