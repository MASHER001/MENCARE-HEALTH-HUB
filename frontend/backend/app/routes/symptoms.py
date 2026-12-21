from app.models.symptom import SymptomCreate, SymptomRead, SymptomUpdate
from app.repositories.symptoms import get_symptom_repository
from app.routes._crud import build_crud_router

router = build_crud_router(
    prefix="/symptoms",
    tag="Symptoms",
    singular="symptom",
    plural="symptoms",
    create_schema=SymptomCreate,
    update_schema=SymptomUpdate,
    read_schema=SymptomRead,
    repository_dependency=get_symptom_repository,
)
