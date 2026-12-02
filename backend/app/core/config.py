from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

# .env en la raíz del repositorio (dos niveles sobre app/core)
ENV_FILE = Path(__file__).resolve().parents[3] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    PROJECT_NAME: str = "EmpleoIA Migrante"
    API_V1_PREFIX: str = "/api/v1"

    DATABASE_URL: str
    SECRET_KEY: str
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    CORS_ORIGINS: str = "http://localhost:5173"
    MOSTRAR_PROBABILIDADES: bool = False
    PUBLIC_BASE_URL: str = "http://127.0.0.1:8000"

    FRONTEND_URL: str = "http://localhost:5173"
    HORAS_INVITACION: int = 72
    HORAS_RESTABLECIMIENTO: int = 24
    VERIFICACION_KEY: str | None = None

    @property
    def cors_origins_list(self) -> list[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]


settings = Settings()