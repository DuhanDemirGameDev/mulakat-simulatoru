"""Bütünlük kuralları uygulama kodu hatalı olsa bile veritabanında korunmalıdır."""

from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.models import (
    AuthSession,
    Base,
    Cv,
    InterviewSession,
    Profile,
    QuestionAnswer,
    Report,
    ReportItem,
    RequestRecord,
    ResetToken,
    Role,
    SpeechMetric,
    User,
    VisualMetric,
)

pytestmark = pytest.mark.integration
NOW = datetime(2027, 1, 1, 12, tzinfo=UTC)
TWO_SUGGESTIONS = ["Somut örnek ekleyin.", "Sonucu belirtin."]


def save[T: Base](db: Session, row: T) -> T:
    db.add(row)
    db.flush()
    return row


def rejected(db: Session, constraint: str, *rows: Base) -> None:
    """Kayıt, beklenen kısıt yüzünden reddedilmeli; başka bir hata testi geçirmemeli."""
    with pytest.raises(IntegrityError) as caught, db.begin_nested():
        db.add_all(rows)
        db.flush()
    assert caught.value.orig.diag.constraint_name == constraint  # type: ignore[union-attr]


def make_user(db: Session, email: str = "aday@example.com") -> User:
    return save(db, User(email=email, password_hash="ozet"))  # noqa: S106


def make_cv(db: Session, user: User) -> Cv:
    return save(db, Cv(user_id=user.id, file_name="cv.pdf", file_format="PDF", file_size=1000))


def make_session(db: Session, user: User, cv: Cv | None = None) -> InterviewSession:
    if db.get(Role, "veri-analisti") is None:
        save(db, Role(id="veri-analisti", title="Veri Analisti", competencies=["SQL"]))
    return save(
        db,
        InterviewSession(
            user_id=user.id,
            role_id="veri-analisti",
            cv_id=cv.id if cv else None,
            mode="camera-audio",
        ),
    )


def question(session: InterviewSession, seq: int = 1, **values: object) -> QuestionAnswer:
    return QuestionAnswer(
        session_id=session.id, seq=seq, question="Soru?", question_type="technical", **values
    )


def item(report: Report, **values: object) -> ReportItem:
    defaults = {"criterion_id": "aciklik", "category": "content", "explanation": "Açıklama"}
    return ReportItem(report_id=report.id, session_id=report.session_id, **(defaults | values))


@pytest.mark.mul("MUL_DataUser_01")
def test_email_is_unique_regardless_of_case(db: Session) -> None:
    make_user(db)
    rejected(db, "uq_users_email", User(email="aday@example.com", password_hash="x"))  # noqa: S106
    rejected(
        db,
        "ck_users_email_lowercase",
        User(email="Aday@example.com", password_hash="x"),  # noqa: S106
    )


@pytest.mark.mul("MUL_DataSpec_03")
def test_cv_format_and_size_are_limited(db: Session) -> None:
    user = make_user(db)
    limit = 5 * 1024 * 1024
    save(db, Cv(user_id=user.id, file_name="a.docx", file_format="DOCX", file_size=limit))
    rejected(
        db,
        "ck_cvs_file_size",
        Cv(user_id=user.id, file_name="a.pdf", file_format="PDF", file_size=limit + 1),
    )
    rejected(
        db,
        "ck_cvs_file_format",
        Cv(user_id=user.id, file_name="a.txt", file_format="TXT", file_size=1),
    )


@pytest.mark.mul("MUL_DataCV_01")
def test_cv_approval_needs_time_and_confirmed_fields(db: Session) -> None:
    cv = {"user_id": make_user(db).id, "file_name": "a.pdf", "file_format": "PDF", "file_size": 1}
    rejected(db, "ck_cvs_approval_time", Cv(**cv, approved=True, confirmed={"beceri": []}))
    rejected(
        db, "ck_cvs_approved_has_fields", Cv(**cv, approved=True, approved_at=NOW, confirmed=None)
    )
    save(db, Cv(**cv, approved=True, approved_at=NOW, confirmed={"beceri": ["SQL"]}))


@pytest.mark.mul("MUL_DataCV_02")
def test_session_cannot_use_another_users_cv(db: Session) -> None:
    owner, other = make_user(db), make_user(db, "diger@example.com")
    cv = make_cv(db, owner)
    make_session(db, owner, cv)
    rejected(
        db,
        "fk_sessions_user_id_cv_id",
        InterviewSession(user_id=other.id, role_id="veri-analisti", cv_id=cv.id, mode="audio-only"),
    )


@pytest.mark.mul("MUL_DataCV_04")
def test_deleting_cv_keeps_the_session(db: Session) -> None:
    user = make_user(db)
    cv = make_cv(db, user)
    session = make_session(db, user, cv)
    db.delete(cv)
    db.flush()
    db.refresh(session)
    assert session.cv_id is None
    assert session.user_id == user.id


@pytest.mark.mul("MUL_DataSpec_06")
def test_session_status_and_times_are_consistent(db: Session) -> None:
    user = make_user(db)
    assert make_session(db, user).status == "HAZIRLIK"
    base = {"user_id": user.id, "role_id": "veri-analisti", "mode": "audio-only"}

    rejected(db, "ck_sessions_status", InterviewSession(**base, status="BITTI"))
    rejected(db, "ck_sessions_mode", InterviewSession(**(base | {"mode": "video"})))
    rejected(db, "ck_sessions_started", InterviewSession(**base, status="AKTIF"))
    rejected(db, "ck_sessions_ended", InterviewSession(**base, status="TAMAMLANDI", started_at=NOW))
    rejected(
        db,
        "ck_sessions_time_order",
        InterviewSession(
            **base, status="TAMAMLANDI", started_at=NOW, ended_at=NOW - timedelta(seconds=1)
        ),
    )
    save(db, InterviewSession(**base, status="IPTAL", ended_at=NOW))


@pytest.mark.mul("MUL_DataSpec_05")
def test_question_order_is_positive_and_unique_per_session(db: Session) -> None:
    user = make_user(db)
    first, second = make_session(db, user), make_session(db, user)
    save(db, question(first))
    save(db, question(second))
    rejected(db, "uq_qa_session_id_seq", question(first))
    rejected(db, "ck_qa_seq_positive", question(first, seq=0))


def test_session_has_at_most_one_active_question(db: Session) -> None:
    session = make_session(db, make_user(db))
    first = save(db, question(session, active=True))
    rejected(db, "uq_qa_active_session", question(session, seq=2, active=True))
    first.active = False
    db.flush()
    save(db, question(session, seq=2, active=True))


@pytest.mark.mul("MUL_DataTalk_04")
def test_transcripts_are_separate_and_skipped_answer_is_empty(db: Session) -> None:
    session = make_session(db, make_user(db))
    answer = save(db, question(session, auto_transcript="es ku el", edited_transcript="SQL"))
    assert (answer.auto_transcript, answer.edited_transcript) == ("es ku el", "SQL")
    rejected(
        db,
        "ck_qa_skipped_has_no_answer",
        question(session, seq=2, skipped=True, auto_transcript="metin"),
    )


@pytest.mark.mul("MUL_DataTalk_06")
def test_metrics_must_belong_to_the_same_session(db: Session) -> None:
    user = make_user(db)
    session, other = make_session(db, user), make_session(db, user)
    answer = save(db, question(session))
    values = {"qa_id": answer.id, "metrics": {"wpm": 120}, "measured_at": NOW}

    rejected(db, "fk_speech_metrics_session_id_qa_id", SpeechMetric(session_id=other.id, **values))
    rejected(
        db,
        "fk_visual_metrics_session_id_qa_id",
        VisualMetric(session_id=other.id, valid_count=5, **values),
    )
    save(db, SpeechMetric(session_id=session.id, **values))
    rejected(
        db, "uq_speech_metrics_session_id_qa_id", SpeechMetric(session_id=session.id, **values)
    )
    # Görsel özet bütün oturuma ait olabilir.
    save(db, VisualMetric(session_id=session.id, valid_count=0, metrics={}, measured_at=NOW))


def test_same_request_is_recorded_once(db: Session) -> None:
    session = make_session(db, make_user(db))
    save(db, RequestRecord(session_id=session.id, request_id="istek-1", status="processing"))
    db.expunge_all()
    rejected(
        db,
        "pk_request_records",
        RequestRecord(session_id=session.id, request_id="istek-1", status="processing"),
    )


@pytest.mark.mul("MUL_DBExt_09")
def test_session_has_one_report_with_two_suggestions(db: Session) -> None:
    session = make_session(db, make_user(db))
    rejected(
        db, "ck_reports_min_suggestions", Report(session_id=session.id, suggestions=["Tek öneri"])
    )
    save(db, Report(session_id=session.id, suggestions=TWO_SUGGESTIONS))
    rejected(
        db, "uq_reports_session_id", Report(session_id=session.id, suggestions=TWO_SUGGESTIONS)
    )


@pytest.mark.mul("MUL_DataReport_03")
def test_report_items_separate_scores_and_unavailable_results(db: Session) -> None:
    user = make_user(db)
    session = make_session(db, user)
    answer = save(db, question(session))
    foreign = save(db, question(make_session(db, user)))
    report = save(db, Report(session_id=session.id, suggestions=TWO_SUGGESTIONS))

    save(db, item(report, score=80))
    save(db, item(report, qa_id=answer.id, score=70, suggestion="Örnek verin."))
    save(db, item(report, criterion_id="yapi", unavailable=True))
    rejected(db, "uq_report_items_report_id_criterion_id_qa_id", item(report, score=50))
    rejected(db, "fk_report_items_session_id_qa_id", item(report, qa_id=foreign.id))
    rejected(db, "ck_report_items_score_range", item(report, criterion_id="x", score=101))
    rejected(
        db,
        "ck_report_items_unavailable_has_no_score",
        item(report, criterion_id="x", score=10, unavailable=True),
    )
    rejected(
        db,
        "ck_report_items_score_only_content",
        item(report, criterion_id="x", category="visual", score=10),
    )


def test_role_in_use_cannot_be_deleted(db: Session) -> None:
    make_session(db, make_user(db))
    role = db.get_one(Role, "veri-analisti")
    with pytest.raises(IntegrityError, match="fk_sessions_role_id"), db.begin_nested():
        db.delete(role)
        db.flush()


@pytest.mark.mul("MUL_DataIntegrity_03")
def test_deleting_user_removes_all_their_data(db: Session) -> None:
    user = make_user(db)
    session = make_session(db, user, make_cv(db, user))
    answer = save(db, question(session, active=True))
    report = save(db, Report(session_id=session.id, suggestions=TWO_SUGGESTIONS))
    link = {"session_id": session.id, "qa_id": answer.id}
    for row in (
        Profile(user_id=user.id, first_name="Örnek"),
        AuthSession(user_id=user.id, expires_at=NOW),
        ResetToken(token_hash="ozet", user_id=user.id, expires_at=NOW),  # noqa: S106
        SpeechMetric(**link, metrics={}, measured_at=NOW),
        VisualMetric(**link, metrics={}, valid_count=1, measured_at=NOW),
        RequestRecord(**link, request_id="istek-1", status="succeeded"),
        item(report, qa_id=answer.id),
    ):
        save(db, row)
    tables = [table for table in Base.metadata.sorted_tables if table.name != "roles"]

    def counts() -> dict[str, int]:
        return {t.name: db.scalar(select(func.count()).select_from(t)) or 0 for t in tables}

    assert all(count == 1 for count in counts().values())
    db.delete(user)
    db.flush()
    assert not any(counts().values())
