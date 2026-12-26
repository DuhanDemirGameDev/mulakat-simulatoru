import pytest
from pydantic import ValidationError

from app.core.config import Settings

URL = "postgresql+psycopg://kullanici:cok-gizli@localhost/x"


@pytest.mark.mul("MUL_Log_02")
def test_test_mode_is_rejected_in_production() -> None:
    with pytest.raises(ValidationError, match="TEST_MODE"):
        Settings(_env_file=None, app_env="production", test_mode=True, database_url=URL)


@pytest.mark.mul("MUL_Sec_05")
def test_secrets_are_masked_when_printed() -> None:
    settings = Settings(_env_file=None, database_url=URL, azure_speech_key="anahtar-123")
    assert "cok-gizli" not in repr(settings)
    assert "anahtar-123" not in repr(settings)
