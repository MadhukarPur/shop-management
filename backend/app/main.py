import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import settings
from app.routers.auth import router as auth_router
from app.routers.staff import router as staff_router, sessions_router
from app.routers.inventory import router as inventory_router
from app.routers.procurement import router as procurement_router
from app.routers.customers import router as customers_router
from app.routers.billing import router as billing_router, udhaar_router
from app.routers.reports import router as reports_router
from app.routers.settings import router as settings_router
from app.routers.setup import router as setup_router

app = FastAPI(
    title="Shop Management API",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error_response(status_code: int, code: str, message: str, details=None):
    return JSONResponse(
        status_code=status_code,
        content={"status": "error", "code": code, "message": message, "details": details or {}},
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    detail = exc.detail
    if isinstance(detail, dict):
        return JSONResponse(status_code=exc.status_code, content=detail)
    return _error_response(exc.status_code, "http_error", str(detail))


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    return _error_response(422, "validation_error", "Request validation failed", exc.errors())


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    import traceback
    traceback.print_exc()
    return _error_response(500, "internal_error", "An unexpected error occurred")


# Mount media files
media_dir = settings.MEDIA_DIR
os.makedirs(os.path.join(media_dir, "items"), exist_ok=True)
os.makedirs(os.path.join(media_dir, "invoices"), exist_ok=True)
os.makedirs(os.path.join(media_dir, "logos"), exist_ok=True)
app.mount("/media", StaticFiles(directory=media_dir), name="media")

# Include routers
app.include_router(auth_router, prefix="/api")
app.include_router(staff_router, prefix="/api")
app.include_router(sessions_router, prefix="/api")
app.include_router(inventory_router, prefix="/api")
app.include_router(procurement_router, prefix="/api")
app.include_router(customers_router, prefix="/api")
app.include_router(billing_router, prefix="/api")
app.include_router(udhaar_router, prefix="/api")
app.include_router(reports_router, prefix="/api")
app.include_router(settings_router, prefix="/api")
app.include_router(setup_router, prefix="/api")


@app.get("/health")
async def health():
    return {"status": "ok"}
