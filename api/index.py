"""Vercel Serverless Function entrypoint for the ReSellX FastAPI backend."""
import sys
import traceback
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"

for path_str in (str(BACKEND_DIR), str(ROOT_DIR)):
    if path_str not in sys.path:
        sys.path.insert(0, path_str)

try:
    from app.main import app  # noqa: E402
except Exception as exc:  # pragma: no cover
    from fastapi import FastAPI
    from fastapi.responses import JSONResponse

    _startup_error = f"{type(exc).__name__}: {exc}"
    _startup_trace = traceback.format_exc()
    app = FastAPI(title="ReSellX API (Startup Error)")

    @app.api_route("/{full_path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
    async def _startup_failed(full_path: str):
        return JSONResponse(
            status_code=500,
            content={
                "ok": False,
                "error": "Backend startup failed",
                "detail": _startup_error,
                "trace": _startup_trace,
                "path": full_path,
            },
        )
