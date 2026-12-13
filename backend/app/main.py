from contextlib import asynccontextmanager
import asyncio
from datetime import datetime, timezone
import threading
from sqlalchemy import text
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.database.session import Base, SessionLocal, engine
import app.models  # noqa: F401
from app.routes import admin, ai, auth, cart_orders, products, reviews_uploads, seller
from app.services.seed import seed_database


_init_lock = threading.Lock()
_initialized = False


def _expire_perishables_once() -> None:
    from app.models.models import Product

    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        rows = db.query(Product).filter(Product.status == "active").all()
        changed = False
        for product in rows:
            cat_lower = product.category.lower()
            if "fruit" in cat_lower or "vegetable" in cat_lower:
                if product.expires_at is not None:
                    expires = product.expires_at
                    if expires.tzinfo is None:
                        expires = expires.replace(tzinfo=timezone.utc)
                    if expires <= now:
                        product.status = "expired"
                        changed = True
        if changed:
            db.commit()
    finally:
        db.close()


def ensure_initialized() -> None:
    """Idempotently initialize schema, SQLite compatibility columns, and seed data."""
    global _initialized
    if _initialized:
        return
    with _init_lock:
        if _initialized:
            return
        Base.metadata.create_all(bind=engine)
        # Lightweight in-place compatibility migration for existing SQLite installations.
        # Alembic remains the source of truth for PostgreSQL deployments.
        if settings.DATABASE_URL.startswith("sqlite"):
            with engine.begin() as conn:
                product_columns = {
                    row[1] for row in conn.execute(text("PRAGMA table_info(products)")).fetchall()
                }
                if "published_at" not in product_columns:
                    conn.execute(text("ALTER TABLE products ADD COLUMN published_at DATETIME"))
                if "expires_at" not in product_columns:
                    conn.execute(text("ALTER TABLE products ADD COLUMN expires_at DATETIME"))
                order_columns = {
                    row[1] for row in conn.execute(text("PRAGMA table_info(orders)")).fetchall()
                }
                if "payment_status" not in order_columns:
                    conn.execute(
                        text(
                            "ALTER TABLE orders ADD COLUMN payment_status VARCHAR(30) NOT NULL DEFAULT 'Pending'"
                        )
                    )
        db = SessionLocal()
        try:
            seed_database(db, compute_matches=True)
        finally:
            db.close()
        _expire_perishables_once()
        _initialized = True


@asynccontextmanager
async def lifespan(_app: FastAPI):
    ensure_initialized()

    async def expire_listings():
        while True:
            await asyncio.sleep(60)
            _expire_perishables_once()

    scheduler = None if settings.is_vercel else asyncio.create_task(expire_listings())
    try:
        yield
    finally:
        if scheduler is not None:
            scheduler.cancel()


app = FastAPI(
    title="ReSellX — Surplus & Resale Marketplace API",
    description=(
        "AI-Powered B2B + B2C Surplus Inventory Marketplace backend (FastAPI + PostgreSQL/SQLAlchemy). "
        "Note: Verify applicable FSSAI food safety compliance before commercial launch."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def _lazy_init_middleware(request: Request, call_next):
    # Serverless runtimes may skip ASGI lifespan; ensure DB/seed are ready on first request
    ensure_initialized()
    return await call_next(request)

# Mount secure local uploads directory
app.mount("/uploads", StaticFiles(directory=str(settings.upload_path)), name="uploads")

# Register API routes under /api
app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(products.router, prefix=settings.API_PREFIX)
app.include_router(seller.router, prefix=settings.API_PREFIX)
app.include_router(cart_orders.router, prefix=settings.API_PREFIX)
app.include_router(ai.router, prefix=settings.API_PREFIX)
app.include_router(ai.chat_router, prefix=f"{settings.API_PREFIX}/chat")
app.include_router(admin.router, prefix=settings.API_PREFIX)
app.include_router(reviews_uploads.router, prefix=settings.API_PREFIX)


@app.get("/api/health", tags=["System"])
def health_check():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "databaseBackend": "sqlite" if settings.DATABASE_URL.startswith("sqlite") else "postgresql",
        "fssaiNotice": settings.FSSAI_COMPLIANCE_NOTICE,
    }

