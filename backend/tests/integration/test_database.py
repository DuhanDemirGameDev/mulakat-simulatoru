import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect

from app.db.models import Base
from app.main import app

pytestmark = pytest.mark.integration


def table_names(config: Config) -> set[str]:
    engine = create_engine(config.attributes["database_url"])
    names = set(inspect(engine).get_table_names()) - {"alembic_version"}
    engine.dispose()
    return names


def test_migrations_apply_revert_and_reapply(empty_database: Config) -> None:
    command.upgrade(empty_database, "head")
    command.check(empty_database)  # modeller ile geçişler arasında fark olmamalı
    assert table_names(empty_database) == set(Base.metadata.tables)

    command.downgrade(empty_database, "base")
    assert table_names(empty_database) == set()

    command.upgrade(empty_database, "head")


def test_health_is_ok_with_database() -> None:
    response = TestClient(app).get("/api/v1/health")
    assert response.json() == {"status": "ok", "database": "ok", "test_mode": True}
