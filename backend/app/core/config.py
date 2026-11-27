from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    app_name: str = "CASEBREAK AI"
    app_env: str = "development"
    database_url: str = f"sqlite:///{(ROOT_DIR / 'casebreak.db').as_posix()}"
    upload_dir: str = str(ROOT_DIR / "uploads")
    cors_origins: str = "http://localhost:5173"

    # Auth & synthetic demo seed (read from env; dev fallback only)
    secret_key: str = "dev-only-insecure-secret-change-via-env"
    access_token_expire_minutes: int = 480
    demo_user_email: str = "demo@casebreak.local"
    demo_user_password: str = "DemoCasebreak2026!"

    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    mediamtx_rtsp_url: str = "rtsp://localhost:8554/live"

    model_config = SettingsConfigDict(
        env_file=str(ROOT_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
