"""Bütün tablolar. Alembic şemayı buradan okur; yeni model burada içe aktarılmalıdır."""

from app.db.base import Base
from app.db.models.accounts import AuthSession, Cv, Profile, ResetToken, User
from app.db.models.interviews import (
    InterviewMode,
    InterviewSession,
    QuestionAnswer,
    QuestionType,
    RequestRecord,
    RequestStatus,
    Role,
    SessionStatus,
    SpeechMetric,
    VisualMetric,
)
from app.db.models.reports import Report, ReportCategory, ReportItem

__all__ = [
    "AuthSession",
    "Base",
    "Cv",
    "InterviewMode",
    "InterviewSession",
    "Profile",
    "QuestionAnswer",
    "QuestionType",
    "Report",
    "ReportCategory",
    "ReportItem",
    "RequestRecord",
    "RequestStatus",
    "ResetToken",
    "Role",
    "SessionStatus",
    "SpeechMetric",
    "User",
    "VisualMetric",
]
