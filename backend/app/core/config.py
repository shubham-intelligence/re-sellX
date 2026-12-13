import os
from pathlib import Path
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent.parent
IS_VERCEL = bool(os.getenv("VERCEL") or os.getenv("VERCEL_ENV")) or not os.access(BASE_DIR, os.W_OK)


def _default_database_url() -> str:
    if IS_VERCEL:
        return "sqlite:////tmp/resellx_dev.db"
    return f"sqlite:///{(BASE_DIR / 'resellx_dev.db').as_posix()}"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "ReSellX API"
    APP_ENV: str = "development"
    DEBUG: bool = True
    API_PREFIX: str = "/api"

    # Primary PostgreSQL connection URL; falls back to SQLite (/tmp on Vercel) if not configured
    DATABASE_URL: str = _default_database_url()

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def _normalize_database_url(cls, value: str) -> str:
        raw = str(value or "").strip()
        if not raw:
            return _default_database_url()
        # Normalize Render/Neon/Heroku URLs to use psycopg v3 driver
        if raw.startswith("postgres://"):
            return "postgresql+psycopg://" + raw[len("postgres://") :]
        if raw.startswith("postgresql://"):
            return "postgresql+psycopg://" + raw[len("postgresql://") :]
        return raw

    JWT_SECRET_KEY: str = "resellx-dev-secret-change-in-production-min-32-chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    CORS_ORIGINS: str = (
        "http://localhost:3000,http://127.0.0.1:3000,"
        "http://localhost:5173,http://127.0.0.1:5173"
    )

    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_SIZE_MB: int = 5

    SEED_ADMIN_EMAIL: str = "admin@resellx.in"
    SEED_ADMIN_PASSWORD: str = "Admin@ReSellX2026"
    SEED_ADMIN_NAME: str = "Ranchi Marketplace Admin"

    FSSAI_COMPLIANCE_NOTICE: str = (
        "Verify applicable FSSAI food safety registration and shelf-life compliance before commercial launch."
    )
    ORDER_CANCELLATION_WINDOW_HOURS: int = 4

    PASSWORD_RESET_MODE: str = "development"
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "noreply@resellx.in"

    @property
    def is_vercel(self) -> bool:
        return IS_VERCEL

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        if not p.is_absolute():
            p = Path("/tmp/resellx_uploads") if IS_VERCEL else (BASE_DIR / p)
        p.mkdir(parents=True, exist_ok=True)
        return p


settings = Settings()

