"""Hedef pozisyon, mülakat oturumu, soru-yanıt ve ölçümler (SDD Tablo 7)."""

from datetime import datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, IdPk


class InterviewMode(StrEnum):
    CAMERA_AUDIO = "camera-audio"
    AUDIO_ONLY = "audio-only"


class SessionStatus(StrEnum):
    HAZIRLIK = "HAZIRLIK"
    AKTIF = "AKTIF"
    BEKLEME = "BEKLEME"
    TAMAMLANDI = "TAMAMLANDI"
    IPTAL = "IPTAL"


class QuestionType(StrEnum):
    TECHNICAL = "technical"
    BEHAVIORAL = "behavioral"


class RequestStatus(StrEnum):
    PROCESSING = "processing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


def one_of(column: str, values: type[StrEnum]) -> str:
    return f"{column} IN ({', '.join(f"'{value}'" for value in values)})"


def same_session_qa() -> ForeignKeyConstraint:
    """Ölçüm veya istek, başka bir oturumun sorusuna bağlanamaz."""
    return ForeignKeyConstraint(
        ["session_id", "qa_id"], ["qa.session_id", "qa.id"], ondelete="CASCADE"
    )


class Role(Base):
    __tablename__ = "roles"

    # Katalog kimliği, ör. "yazilim-gelistirici"
    id: Mapped[str] = mapped_column(String(36), primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    competencies: Mapped[list[str]] = mapped_column(server_default=text("'[]'::jsonb"))


class InterviewSession(Base):
    __tablename__ = "sessions"
    __table_args__ = (
        # Yalnız kullanıcının kendi özgeçmişi bağlanır. Özgeçmiş silinince bağlantı boşalır.
        ForeignKeyConstraint(
            ["user_id", "cv_id"], ["cvs.user_id", "cvs.id"], ondelete="SET NULL (cv_id)"
        ),
        CheckConstraint(one_of("mode", InterviewMode), name="mode"),
        CheckConstraint(one_of("status", SessionStatus), name="status"),
        CheckConstraint(
            "status NOT IN ('AKTIF', 'TAMAMLANDI') OR started_at IS NOT NULL", name="started"
        ),
        CheckConstraint(
            "(status IN ('TAMAMLANDI', 'IPTAL')) = (ended_at IS NOT NULL)", name="ended"
        ),
        CheckConstraint("ended_at >= started_at", name="time_order"),
        Index(None, "user_id", "started_at"),
    )

    id: Mapped[IdPk]
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    role_id: Mapped[str] = mapped_column(ForeignKey("roles.id", ondelete="RESTRICT"))
    cv_id: Mapped[str | None] = mapped_column(String(36))
    job_title: Mapped[str | None] = mapped_column(String(120))
    mode: Mapped[str] = mapped_column(String(12))
    status: Mapped[str] = mapped_column(
        String(16), default=SessionStatus.HAZIRLIK, server_default=SessionStatus.HAZIRLIK
    )
    # Bekleme veya bitiş nedeni, ör. "DEGERLENDIRME"
    phase: Mapped[str | None] = mapped_column(Text)
    started_at: Mapped[datetime | None]
    ended_at: Mapped[datetime | None]
    time_zone: Mapped[str] = mapped_column(Text, server_default="Europe/Istanbul")
    context: Mapped[dict[str, Any]] = mapped_column(server_default=text("'{}'::jsonb"))
    created_at: Mapped[CreatedAt]


class QuestionAnswer(Base):
    __tablename__ = "qa"
    __table_args__ = (
        UniqueConstraint("session_id", "seq"),
        UniqueConstraint("session_id", "id"),
        Index("uq_qa_active_session", "session_id", unique=True, postgresql_where=text("active")),
        CheckConstraint("seq > 0", name="seq_positive"),
        CheckConstraint(one_of("question_type", QuestionType), name="question_type"),
        CheckConstraint("NOT (active AND skipped)", name="active_not_skipped"),
        CheckConstraint(
            "NOT skipped OR (auto_transcript IS NULL AND edited_transcript IS NULL)",
            name="skipped_has_no_answer",
        ),
    )

    id: Mapped[IdPk]
    session_id: Mapped[str] = mapped_column(ForeignKey("sessions.id", ondelete="CASCADE"))
    seq: Mapped[int]
    question: Mapped[str] = mapped_column(Text)
    question_type: Mapped[str] = mapped_column(String(16))
    competency: Mapped[str | None] = mapped_column(Text)
    auto_transcript: Mapped[str | None] = mapped_column(Text)
    edited_transcript: Mapped[str | None] = mapped_column(Text)
    skipped: Mapped[bool] = mapped_column(server_default=text("false"))
    active: Mapped[bool] = mapped_column(server_default=text("false"))


class SpeechMetric(Base):
    __tablename__ = "speech_metrics"
    # Yanıt başına tek ölçüm; yeniden denemede var olan kayıt güncellenir.
    __table_args__ = (same_session_qa(), UniqueConstraint("session_id", "qa_id"))

    id: Mapped[IdPk]
    session_id: Mapped[str] = mapped_column(ForeignKey("sessions.id", ondelete="CASCADE"))
    qa_id: Mapped[str] = mapped_column(String(36))
    metrics: Mapped[dict[str, Any]]
    measured_at: Mapped[datetime]


class VisualMetric(Base):
    """Bir zaman penceresinin sayısal özeti; görüntü içermez."""

    __tablename__ = "visual_metrics"
    __table_args__ = (
        same_session_qa(),
        CheckConstraint("valid_count >= 0", name="valid_count"),
        Index(None, "session_id", "qa_id"),
    )

    id: Mapped[IdPk]
    session_id: Mapped[str] = mapped_column(ForeignKey("sessions.id", ondelete="CASCADE"))
    qa_id: Mapped[str | None] = mapped_column(String(36))
    metrics: Mapped[dict[str, Any]]
    valid_count: Mapped[int]
    measured_at: Mapped[datetime]


class RequestRecord(Base):
    """Yinelenen isteğin ikinci kez işlenmesini önler."""

    __tablename__ = "request_records"
    __table_args__ = (
        same_session_qa(),
        CheckConstraint(one_of("status", RequestStatus), name="status"),
    )

    session_id: Mapped[str] = mapped_column(
        ForeignKey("sessions.id", ondelete="CASCADE"), primary_key=True
    )
    request_id: Mapped[str] = mapped_column(String(36), primary_key=True)
    status: Mapped[str] = mapped_column(String(16))
    qa_id: Mapped[str | None] = mapped_column(String(36))
