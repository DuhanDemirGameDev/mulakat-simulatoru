"""Kullanıcı, profil, özgeçmiş ve oturum açma kayıtları (SDD Tablo 7)."""

from datetime import datetime
from typing import Any

from sqlalchemy import CheckConstraint, ForeignKey, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, IdPk

MAX_CV_BYTES = 5 * 1024 * 1024


class User(Base):
    __tablename__ = "users"
    # Büyük/küçük harf farkıyla ikinci hesap açılamasın; uygulama adresi küçük harfe çevirir.
    __table_args__ = (CheckConstraint("email = lower(email)", name="email_lowercase"),)

    id: Mapped[IdPk]
    email: Mapped[str] = mapped_column(String(254), unique=True)
    password_hash: Mapped[str] = mapped_column(Text)
    created_at: Mapped[CreatedAt]


class Profile(Base):
    __tablename__ = "profiles"

    user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    first_name: Mapped[str | None] = mapped_column(String(100))
    last_name: Mapped[str | None] = mapped_column(String(100))
    # Hedef rol ve varsayılan mülakat modu gibi isteğe bağlı tercihler
    preferences: Mapped[dict[str, Any]] = mapped_column(server_default=text("'{}'::jsonb"))


class Cv(Base):
    """Dosyanın kendisi saklanmaz; yalnız bilgisi ve çıkarılan alanlar tutulur."""

    __tablename__ = "cvs"
    __table_args__ = (
        # Oturumdaki bileşik yabancı anahtarın hedefi: başkasının özgeçmişi bağlanamaz.
        UniqueConstraint("user_id", "id"),
        CheckConstraint("file_format IN ('PDF', 'DOCX')", name="file_format"),
        CheckConstraint(f"file_size BETWEEN 1 AND {MAX_CV_BYTES}", name="file_size"),
        CheckConstraint("approved = (approved_at IS NOT NULL)", name="approval_time"),
        CheckConstraint("NOT approved OR confirmed IS NOT NULL", name="approved_has_fields"),
    )

    id: Mapped[IdPk]
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    file_name: Mapped[str] = mapped_column(String(255))
    file_format: Mapped[str] = mapped_column(String(4))
    file_size: Mapped[int]
    extracted: Mapped[dict[str, Any] | None]
    confirmed: Mapped[dict[str, Any] | None]
    approved: Mapped[bool] = mapped_column(server_default=text("false"))
    approved_at: Mapped[datetime | None]
    created_at: Mapped[CreatedAt]


class ResetToken(Base):
    """Parola sıfırlama bağlantısı; bağlantının kendisi değil özeti saklanır."""

    __tablename__ = "reset_tokens"

    token_hash: Mapped[str] = mapped_column(Text, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime]
    used: Mapped[bool] = mapped_column(server_default=text("false"))


class AuthSession(Base):
    """Verilen JWT'ler; çıkışta veya parola değişince iptal edilir."""

    __tablename__ = "auth_sessions"

    jti: Mapped[IdPk]
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    expires_at: Mapped[datetime]
    revoked_at: Mapped[datetime | None]
