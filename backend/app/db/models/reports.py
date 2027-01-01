"""Nihai rapor ve ölçüt açıklamaları (SDD Tablo 7)."""

from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, CreatedAt, IdPk
from app.db.models.interviews import one_of


class ReportCategory(StrEnum):
    CONTENT = "content"
    SPEECH = "speech"
    VISUAL = "visual"


class Report(Base):
    __tablename__ = "reports"
    __table_args__ = (
        UniqueConstraint("session_id"),  # oturum başına tek rapor (MUL_DBExt_09)
        UniqueConstraint("id", "session_id"),
        CheckConstraint(
            "CASE WHEN jsonb_typeof(suggestions) = 'array' "
            "THEN jsonb_array_length(suggestions) >= 2 ELSE false END",
            name="min_suggestions",
        ),
    )

    id: Mapped[IdPk]
    session_id: Mapped[str] = mapped_column(ForeignKey("sessions.id", ondelete="CASCADE"))
    strengths: Mapped[list[str]] = mapped_column(server_default=text("'[]'::jsonb"))
    suggestions: Mapped[list[str]]
    created_at: Mapped[CreatedAt]


class ReportItem(Base):
    """Bir ölçütün sonucu. qa_id doluysa tek bir yanıta, boşsa bütün görüşmeye aittir."""

    __tablename__ = "report_items"
    __table_args__ = (
        ForeignKeyConstraint(
            ["report_id", "session_id"], ["reports.id", "reports.session_id"], ondelete="CASCADE"
        ),
        ForeignKeyConstraint(
            ["session_id", "qa_id"], ["qa.session_id", "qa.id"], ondelete="CASCADE"
        ),
        UniqueConstraint("report_id", "criterion_id", "qa_id", postgresql_nulls_not_distinct=True),
        CheckConstraint(one_of("category", ReportCategory), name="category"),
        CheckConstraint("score BETWEEN 0 AND 100", name="score_range"),
        # Puan yalnız içerik ölçütlerinde vardır; ses ve görüntü puanlanmaz.
        CheckConstraint("score IS NULL OR category = 'content'", name="score_only_content"),
        CheckConstraint("NOT unavailable OR score IS NULL", name="unavailable_has_no_score"),
    )

    id: Mapped[IdPk]
    report_id: Mapped[str] = mapped_column(String(36))
    session_id: Mapped[str] = mapped_column(String(36))
    qa_id: Mapped[str | None] = mapped_column(String(36))
    criterion_id: Mapped[str] = mapped_column(Text)
    category: Mapped[str] = mapped_column(String(16))
    explanation: Mapped[str] = mapped_column(Text)
    suggestion: Mapped[str | None] = mapped_column(Text)
    score: Mapped[int | None]
    unavailable: Mapped[bool] = mapped_column(server_default=text("false"))
