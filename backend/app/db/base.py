"""Tablo modellerinin ortak tabanı, adlandırma kuralı ve yinelenen sütun türleri."""

from datetime import datetime
from typing import Annotated, Any
from uuid import uuid4

from sqlalchemy import DateTime, MetaData, String, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import DeclarativeBase, mapped_column


class Base(DeclarativeBase):
    # Sabit adlar, kısıtların sonraki geçişlerde bulunup değiştirilebilmesini sağlar.
    metadata = MetaData(
        naming_convention={
            "ix": "ix_%(table_name)s_%(column_0_N_name)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "fk": "fk_%(table_name)s_%(column_0_N_name)s",
            "pk": "pk_%(table_name)s",
        }
    )
    type_annotation_map = {
        datetime: DateTime(timezone=True),
        # None, JSON null değil SQL NULL olarak yazılır; yoksa IS NOT NULL kısıtları atlatılır.
        dict[str, Any]: JSONB(none_as_null=True),
        list[str]: JSONB(none_as_null=True),
    }


def new_id() -> str:
    return str(uuid4())


# SRS, metin kimlik ister (MUL_DataSpec_01); SDD bunları VARCHAR(36) UUID olarak tanımlar.
IdPk = Annotated[str, mapped_column(String(36), primary_key=True, default=new_id)]
CreatedAt = Annotated[datetime, mapped_column(server_default=func.now())]
