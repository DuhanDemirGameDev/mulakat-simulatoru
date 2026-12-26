"""Alembic ortamı. Bağlantı adresi uygulama ayarlarından alınır."""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine

from app.core.config import get_settings
from app.db.session import Base

config = context.config
if config.config_file_name is not None:
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata


def run_migrations() -> None:
    # Testler kendi geçici veritabanını attributes ile verir.
    url = config.attributes.get("database_url") or get_settings().database_url.get_secret_value()
    engine = create_engine(url)
    with engine.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()
    engine.dispose()


if context.is_offline_mode():
    raise RuntimeError("Çevrimdışı geçiş desteklenmiyor; çalışan bir veritabanı kullanın.")
run_migrations()
