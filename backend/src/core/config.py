from functools import lru_cache
from pathlib import Path
from typing import Annotated

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str
    app_version: str
    debug: bool

    postgres_host: str
    postgres_port: int
    postgres_user: str
    postgres_password: str
    postgres_db: str

    data_dir: Path

    access_secret: SecretStr = Field(min_length=32)
    refresh_secret: SecretStr = Field(min_length=32)
    access_ttl_minutes: Annotated[int, Field(gt=0)] = 15
    refresh_ttl_days: Annotated[int, Field(gt=0)] = 30
    cookie_secure: bool = False
    cors_origins: list[str]

    @property
    def database_url(self) -> URL:
        return URL.create(
            drivername="postgresql+asyncpg",
            username=self.postgres_user,
            password=self.postgres_password,
            host=self.postgres_host,
            port=self.postgres_port,
            database=self.postgres_db,
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
