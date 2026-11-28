import os
import sys
from pathlib import Path

from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "frontend" / "dist"

if os.environ.get("VERCEL_ENV") in {"production", "preview"}:
    if not os.environ.get("DATABASE_URL", "").startswith(
        ("postgres://", "postgresql://", "postgresql+psycopg://")
    ):
        raise RuntimeError("Configure a hosted PostgreSQL DATABASE_URL in Vercel.")
    os.environ.setdefault("ENVIRONMENT", "production")
    os.environ.setdefault("SESSION_COOKIE_SECURE", "true")
    os.environ.setdefault("SESSION_COOKIE_SAMESITE", "lax")

sys.path.insert(0, str(ROOT / "backend"))
from app.main import app


@app.get("/", include_in_schema=False)
@app.get("/auth", include_in_schema=False)
@app.get("/app", include_in_schema=False)
@app.get("/app/{route:path}", include_in_schema=False)
def frontend() -> FileResponse:
    return FileResponse(DIST / "index.html")


app.mount("/assets", StaticFiles(directory=DIST / "assets", check_dir=False))
