from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles


PROJECT_ROOT = Path(__file__).resolve().parent
FRONTEND_ROOT = PROJECT_ROOT / "frontend"
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.get("/", include_in_schema=False)
def frontend_root():
    return FileResponse(FRONTEND_ROOT / "index.html", media_type="text/html")


app.mount(
    "/",
    StaticFiles(directory=FRONTEND_ROOT, html=True),
    name="frontend",
)
