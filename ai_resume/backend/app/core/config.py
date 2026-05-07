from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "AI Resume Analyzer API"
    APP_ENV: str = "development"
    SECRET_KEY: str = "change-me"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # PostgreSQL (psycopg2). Create DB locally before first run (see .env.example).
    DATABASE_URL: str = "postgresql://postgres:postgres@localhost:5432/resume_analyzer"
    SQLALCHEMY_ECHO: bool = False
    DB_POOL_SIZE: int = 5
    DB_MAX_OVERFLOW: int = 10

    UPLOAD_DIR: str = "uploads"

    # Optional: semantic resume-vs-JD analysis (JSON-style chat). If neither key nor compat URL is set, stub is used.
    # Cloud: https://api.openai.com — set OPENAI_API_KEY only.
    # Local (Ollama, LM Studio, etc.): set OPENAI_COMPAT_BASE_URL (e.g. http://127.0.0.1:11434/v1); API key optional.
    OPENAI_API_KEY: str | None = None
    OPENAI_COMPAT_BASE_URL: str | None = None
    OPENAI_MODEL: str = "gpt-4o-mini"

    # Comma-separated browser origins (required when allow_credentials=True; "*" is invalid then).
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("DATABASE_URL")
    @classmethod
    def database_url_must_be_postgres(cls, v: str) -> str:
        if not v.startswith(("postgresql://", "postgresql+psycopg2://")):
            raise ValueError("DATABASE_URL must use postgresql:// or postgresql+psycopg2://")
        return v


settings = Settings()
