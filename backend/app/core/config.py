"""Ortam değişkenlerinden okunan ayarlar. Gizli değerler yalnız sunucuda kalır."""

from functools import lru_cache
from pathlib import Path
from typing import Literal, Self

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

REPO_ROOT = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=REPO_ROOT / ".env", env_file_encoding="utf-8", extra="ignore"
    )

    app_env: Literal["local", "test", "production"] = "local"
    test_mode: bool = True
    database_url: SecretStr

    azure_speech_key: SecretStr | None = None
    azure_speech_region: str | None = None
    llm_provider: str | None = None
    llm_api_key: SecretStr | None = None
    llm_model: str | None = None

    @model_validator(mode="after")
    def forbid_test_mode_in_production(self) -> Self:
        if self.app_env == "production" and self.test_mode:
            raise ValueError("TEST_MODE=true yalnız local ve test ortamında kullanılabilir.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()  # type: ignore[call-arg]
