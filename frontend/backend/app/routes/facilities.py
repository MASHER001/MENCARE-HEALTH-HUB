from app.models.facility import FacilityCreate, FacilityRead, FacilityUpdate
from app.repositories.facilities import get_facility_repository
from app.routes._crud import build_crud_router

router = build_crud_router(
    prefix="/facilities",
    tag="Facilities",
    singular="facility",
    plural="facilities",
    create_schema=FacilityCreate,
    update_schema=FacilityUpdate,
    read_schema=FacilityRead,
    repository_dependency=get_facility_repository,
)
