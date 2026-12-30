from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from starlette.middleware.base import BaseHTTPMiddleware
from app.database import SessionLocal, engine, run_migrations
from app.api.routes import advanced, auth, platform
from app.core.config import get_settings
from app.services.ai import AIUnavailable
from app.services.seed import seed_demo_data
from app.services.observability import RequestContextMiddleware, security_headers

settings = get_settings()

if settings.sentry_dsn:
    import sentry_sdk

    sentry_sdk.init(dsn=settings.sentry_dsn, environment=settings.environment, traces_sample_rate=0.15)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    run_migrations()
    if settings.seed_demo_data:
        db = SessionLocal()
        try:
            seed_demo_data(db)
        finally:
            db.close()
    yield


app = FastAPI(
    title="LinguaLeap AI",
    description="Intelligent Language Learning Platform API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url,
        settings.production_frontend_url,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestContextMiddleware)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        return security_headers(await call_next(request), request.url.path)


app.add_middleware(SecurityHeadersMiddleware)

app.include_router(auth.router)
app.include_router(platform.router)
app.include_router(advanced.router)

@app.get("/")
def root():
    return {"message": "LinguaLeap AI API", "version": "1.0.0", "status": "running"}


@app.exception_handler(AIUnavailable)
async def ai_unavailable(_request: Request, exc: AIUnavailable):
    # An honest 503. The client shows a retry button instead of invented tutoring.
    return JSONResponse(status_code=503, content={"detail": str(exc)})


@app.get("/health")
def health():
    """Checks the database too, so a green light means the app can really serve."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        return JSONResponse(status_code=503, content={"status": "degraded", "database": "unreachable"})
    return {"status": "ok", "database": "ok", "ai_configured": bool(settings.groq_api_key)}
