"""Gerçek PostgreSQL ile çalışır; geliştirme verisine dokunmamak için geçici veritabanı açar."""

from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, create_engine, make_url, text
from sqlalchemy.orm import Session

from app.core.config import get_settings

ALEMBIC_INI = Path(__file__).parents[2] / "alembic.ini"


@contextmanager
def temporary_database() -> Iterator[Config]:
    base = make_url(get_settings().database_url.get_secret_value())
    name = f"test_{uuid4().hex}"
    admin = create_engine(base, isolation_level="AUTOCOMMIT")
    with admin.connect() as connection:
        connection.execute(text(f'CREATE DATABASE "{name}"'))
    config = Config(ALEMBIC_INI)
    config.attributes["database_url"] = base.set(database=name).render_as_string(
        hide_password=False
    )
    try:
        yield config
    finally:
        with admin.connect() as connection:
            connection.execute(text(f'DROP DATABASE "{name}" WITH (FORCE)'))
        admin.dispose()


@pytest.fixture
def empty_database() -> Iterator[Config]:
    with temporary_database() as config:
        yield config


@pytest.fixture(scope="session")
def migrated_engine() -> Iterator[Engine]:
    with temporary_database() as config:
        command.upgrade(config, "head")
        engine = create_engine(config.attributes["database_url"])
        yield engine
        engine.dispose()


@pytest.fixture
def db(migrated_engine: Engine) -> Iterator[Session]:
    """Her test kendi işleminde çalışır ve sonunda geri alınır."""
    with migrated_engine.connect() as connection, connection.begin() as transaction:
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            yield session
        transaction.rollback()
