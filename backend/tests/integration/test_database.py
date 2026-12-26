"""Gerçek PostgreSQL ile çalışır; geliştirme verisine dokunmamak için geçici veritabanı açar."""

from collections.abc import Iterator
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url, text

from app.core.config import get_settings
from app.main import app

pytestmark = pytest.mark.integration
ALEMBIC_INI = Path(__file__).parents[2] / "alembic.ini"


@pytest.fixture
def empty_database() -> Iterator[str]:
    base = make_url(get_settings().database_url.get_secret_value())
    name = f"test_{uuid4().hex}"
    admin = create_engine(base, isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        connection.execute(text(f'CREATE DATABASE "{name}"'))
    yield base.set(database=name).render_as_string(hide_password=False)
    with admin.connect() as connection:
        connection.execute(text(f'DROP DATABASE "{name}" WITH (FORCE)'))
    admin.dispose()


def test_migrations_apply_to_empty_database(empty_database: str) -> None:
    config = Config(ALEMBIC_INI)
    config.attributes["database_url"] = empty_database

    command.upgrade(config, "head")
    command.check(config)  # modeller ile geçişler arasında fark olmamalı

    engine = create_engine(empty_database)
    with engine.connect() as connection:
        assert connection.scalar(text("SELECT version_num FROM alembic_version")) == "0001"
    engine.dispose()

    command.downgrade(config, "base")


def test_health_is_ok_with_database() -> None:
    response = TestClient(app).get("/api/v1/health")
    assert response.json() == {"status": "ok", "database": "ok", "test_mode": True}
