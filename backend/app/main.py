import logging
import traceback
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from postgrest.exceptions import APIError

from app.core.config import settings
from app.database.supabase_client import get_admin_client
from app.routes import (
    admin,
    articles,
    auth,
    assessments,
    campaigns,
    categories,
    chat,
    conditions,
    contact,
    facilities,
    health_facts,
    knowledge,
    media,
    myth_facts,
    search,
    symptoms,
)

logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
logger = logging.getLogger(__name__)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Educational men's health API for reviewed articles, healthcare navigation, "
        "awareness campaigns, general enquiries, non-diagnostic check-in guidance, "
        "and consent-based health education grounded in approved sources. "
        "Public education does not replace professional medical advice."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)

for router in (
    auth.router,
    media.router,
    articles.router,
    campaigns.router,
    contact.router,
    chat.router,
    knowledge.router,
    assessments.router,
    categories.router,
    conditions.router,
    facilities.router,
    health_facts.router,
    myth_facts.router,
    search.router,
    admin.router,
    symptoms.router,
):
    app.include_router(router, prefix=settings.API_V1_PREFIX)

app.include_router(chat.router, prefix="/api", include_in_schema=False)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request, exc: RequestValidationError):
    del request
    errors = [
        {
            "field": ".".join(str(part) for part in error.get("loc", ())[1:]),
            "message": error.get("msg", "Invalid value."),
        }
        for error in exc.errors()
    ]
    return JSONResponse(
        status_code=422,
        content={"detail": "Request validation failed.", "errors": errors},
    )


@app.exception_handler(APIError)
async def database_error_handler(request, exc: APIError):
    code = getattr(exc, "code", None)
    if code == "PGRST116":
        error_status, message = 404, "The requested record was not found."
    elif code == "23505":
        error_status, message = 409, "A record with the same unique value already exists."
    elif code == "23503":
        error_status, message = 409, "This change conflicts with related records."
    elif code in {"23514", "22P02"}:
        error_status, message = 422, "The submitted data does not meet database constraints."
    else:
        error_status, message = 503, "The database service is temporarily unavailable."
    # The client only sees the generic message above; the server log gets the detail.
    logger.warning(
        "Database API failure for %s (code=%s | message=%s | details=%s | hint=%s)",
        request.url.path,
        code or "unknown",
        getattr(exc, "message", None),
        getattr(exc, "details", None),
        getattr(exc, "hint", None),
    )
    return JSONResponse(status_code=error_status, content={"detail": message})


@app.exception_handler(Exception)
async def unexpected_error_handler(request, exc: Exception):
    traceback_locations = " -> ".join(
        f"{Path(frame.filename).name}:{frame.lineno} in {frame.name}"
        for frame in traceback.extract_tb(exc.__traceback__)
    )
    logger.error(
        "Unhandled request failure on %s %s (%s: %s); traceback: %s",
        request.method,
        request.url.path,
        type(exc).__name__,
        exc,
        traceback_locations,
    )
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred."},
    )


@app.get("/", tags=["Health"], summary="Service info")
def root():
    return {"service": settings.PROJECT_NAME, "version": "1.0.0", "docs": "/docs"}


@app.get("/health", tags=["Health"], summary="Health check")
def health():
    return {"status": "ok"}


@app.get("/ready", tags=["Health"], summary="Dependency readiness check")
def readiness():
    if not settings.SUPABASE_URL or not settings.SUPABASE_SERVICE_ROLE_KEY:
        return JSONResponse(
            status_code=503,
            content={"status": "not_ready", "dependency": "database_configuration"},
        )
    try:
        get_admin_client().table("admin_roles").select("id").limit(1).execute()
    except Exception as exc:
        logger.error("Readiness database check failed: %s: %s", type(exc).__name__, exc)
        return JSONResponse(
            status_code=503,
            content={"status": "not_ready", "dependency": "database"},
        )
    return {"status": "ready"}