from app.models.category import CategoryCreate, CategoryRead, CategoryUpdate
from app.repositories.categories import get_category_repository
from app.routes._crud import build_crud_router

router = build_crud_router(
    prefix="/categories",
    tag="Categories",
    singular="category",
    plural="categories",
    create_schema=CategoryCreate,
    update_schema=CategoryUpdate,
    read_schema=CategoryRead,
    repository_dependency=get_category_repository,
)
