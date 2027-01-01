"""SDD 5.13 çekirdek tabloları, kısıtları ve indeksleri.

Revision ID: 0002
Revises: 0001
"""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | None = None
depends_on: str | None = None


def upgrade() -> None:
    op.create_table(
        "roles",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("title", sa.String(length=120), nullable=False),
        sa.Column(
            "competencies",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_roles")),
    )
    op.create_table(
        "users",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("password_hash", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("email = lower(email)", name=op.f("ck_users_email_lowercase")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("email", name=op.f("uq_users_email")),
    )
    op.create_table(
        "auth_sessions",
        sa.Column("jti", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_auth_sessions_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("jti", name=op.f("pk_auth_sessions")),
    )
    op.create_index(op.f("ix_auth_sessions_user_id"), "auth_sessions", ["user_id"], unique=False)
    op.create_table(
        "cvs",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column("file_format", sa.String(length=4), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("extracted", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("confirmed", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("approved", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("approved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("file_format IN ('PDF', 'DOCX')", name=op.f("ck_cvs_file_format")),
        sa.CheckConstraint(
            "NOT approved OR confirmed IS NOT NULL", name=op.f("ck_cvs_approved_has_fields")
        ),
        sa.CheckConstraint(
            "approved = (approved_at IS NOT NULL)", name=op.f("ck_cvs_approval_time")
        ),
        sa.CheckConstraint("file_size BETWEEN 1 AND 5242880", name=op.f("ck_cvs_file_size")),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_cvs_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_cvs")),
        sa.UniqueConstraint("user_id", "id", name=op.f("uq_cvs_user_id_id")),
    )
    op.create_table(
        "profiles",
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("first_name", sa.String(length=100), nullable=True),
        sa.Column("last_name", sa.String(length=100), nullable=True),
        sa.Column(
            "preferences",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_profiles_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("user_id", name=op.f("pk_profiles")),
    )
    op.create_table(
        "reset_tokens",
        sa.Column("token_hash", sa.Text(), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_reset_tokens_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("token_hash", name=op.f("pk_reset_tokens")),
    )
    op.create_index(op.f("ix_reset_tokens_user_id"), "reset_tokens", ["user_id"], unique=False)
    op.create_table(
        "sessions",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("user_id", sa.String(length=36), nullable=False),
        sa.Column("role_id", sa.String(length=36), nullable=False),
        sa.Column("cv_id", sa.String(length=36), nullable=True),
        sa.Column("job_title", sa.String(length=120), nullable=True),
        sa.Column("mode", sa.String(length=12), nullable=False),
        sa.Column("status", sa.String(length=16), server_default="HAZIRLIK", nullable=False),
        sa.Column("phase", sa.Text(), nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("ended_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("time_zone", sa.Text(), server_default="Europe/Istanbul", nullable=False),
        sa.Column(
            "context",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "(status IN ('TAMAMLANDI', 'IPTAL')) = (ended_at IS NOT NULL)",
            name=op.f("ck_sessions_ended"),
        ),
        sa.CheckConstraint("mode IN ('camera-audio', 'audio-only')", name=op.f("ck_sessions_mode")),
        sa.CheckConstraint(
            "status IN ('HAZIRLIK', 'AKTIF', 'BEKLEME', 'TAMAMLANDI', 'IPTAL')",
            name=op.f("ck_sessions_status"),
        ),
        sa.CheckConstraint(
            "status NOT IN ('AKTIF', 'TAMAMLANDI') OR started_at IS NOT NULL",
            name=op.f("ck_sessions_started"),
        ),
        sa.CheckConstraint("ended_at >= started_at", name=op.f("ck_sessions_time_order")),
        sa.ForeignKeyConstraint(
            ["role_id"], ["roles.id"], name=op.f("fk_sessions_role_id"), ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(
            ["user_id", "cv_id"],
            ["cvs.user_id", "cvs.id"],
            name=op.f("fk_sessions_user_id_cv_id"),
            ondelete="SET NULL (cv_id)",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_sessions_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_sessions")),
    )
    op.create_index(
        op.f("ix_sessions_user_id_started_at"), "sessions", ["user_id", "started_at"], unique=False
    )
    op.create_table(
        "qa",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column("seq", sa.Integer(), nullable=False),
        sa.Column("question", sa.Text(), nullable=False),
        sa.Column("question_type", sa.String(length=16), nullable=False),
        sa.Column("competency", sa.Text(), nullable=True),
        sa.Column("auto_transcript", sa.Text(), nullable=True),
        sa.Column("edited_transcript", sa.Text(), nullable=True),
        sa.Column("skipped", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("active", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.CheckConstraint(
            "question_type IN ('technical', 'behavioral')", name=op.f("ck_qa_question_type")
        ),
        sa.CheckConstraint("NOT (active AND skipped)", name=op.f("ck_qa_active_not_skipped")),
        sa.CheckConstraint(
            "NOT skipped OR (auto_transcript IS NULL AND edited_transcript IS NULL)",
            name=op.f("ck_qa_skipped_has_no_answer"),
        ),
        sa.CheckConstraint("seq > 0", name=op.f("ck_qa_seq_positive")),
        sa.ForeignKeyConstraint(
            ["session_id"], ["sessions.id"], name=op.f("fk_qa_session_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_qa")),
        sa.UniqueConstraint("session_id", "id", name=op.f("uq_qa_session_id_id")),
        sa.UniqueConstraint("session_id", "seq", name=op.f("uq_qa_session_id_seq")),
    )
    op.create_index(
        "uq_qa_active_session",
        "qa",
        ["session_id"],
        unique=True,
        postgresql_where=sa.text("active"),
    )
    op.create_table(
        "reports",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column(
            "strengths",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'[]'::jsonb"),
            nullable=False,
        ),
        sa.Column("suggestions", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "CASE WHEN jsonb_typeof(suggestions) = 'array' THEN jsonb_array_length(suggestions) >= 2 ELSE false END",
            name=op.f("ck_reports_min_suggestions"),
        ),
        sa.ForeignKeyConstraint(
            ["session_id"], ["sessions.id"], name=op.f("fk_reports_session_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_reports")),
        sa.UniqueConstraint("id", "session_id", name=op.f("uq_reports_id_session_id")),
        sa.UniqueConstraint("session_id", name=op.f("uq_reports_session_id")),
    )
    op.create_table(
        "report_items",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("report_id", sa.String(length=36), nullable=False),
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column("qa_id", sa.String(length=36), nullable=True),
        sa.Column("criterion_id", sa.Text(), nullable=False),
        sa.Column("category", sa.String(length=16), nullable=False),
        sa.Column("explanation", sa.Text(), nullable=False),
        sa.Column("suggestion", sa.Text(), nullable=True),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("unavailable", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.CheckConstraint(
            "category IN ('content', 'speech', 'visual')", name=op.f("ck_report_items_category")
        ),
        sa.CheckConstraint(
            "score IS NULL OR category = 'content'", name=op.f("ck_report_items_score_only_content")
        ),
        sa.CheckConstraint(
            "NOT unavailable OR score IS NULL",
            name=op.f("ck_report_items_unavailable_has_no_score"),
        ),
        sa.CheckConstraint("score BETWEEN 0 AND 100", name=op.f("ck_report_items_score_range")),
        sa.ForeignKeyConstraint(
            ["report_id", "session_id"],
            ["reports.id", "reports.session_id"],
            name=op.f("fk_report_items_report_id_session_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["session_id", "qa_id"],
            ["qa.session_id", "qa.id"],
            name=op.f("fk_report_items_session_id_qa_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_report_items")),
        sa.UniqueConstraint(
            "report_id",
            "criterion_id",
            "qa_id",
            name=op.f("uq_report_items_report_id_criterion_id_qa_id"),
            postgresql_nulls_not_distinct=True,
        ),
    )
    op.create_table(
        "request_records",
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column("request_id", sa.String(length=36), nullable=False),
        sa.Column("status", sa.String(length=16), nullable=False),
        sa.Column("qa_id", sa.String(length=36), nullable=True),
        sa.CheckConstraint(
            "status IN ('processing', 'succeeded', 'failed')",
            name=op.f("ck_request_records_status"),
        ),
        sa.ForeignKeyConstraint(
            ["session_id", "qa_id"],
            ["qa.session_id", "qa.id"],
            name=op.f("fk_request_records_session_id_qa_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["session_id"],
            ["sessions.id"],
            name=op.f("fk_request_records_session_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("session_id", "request_id", name=op.f("pk_request_records")),
    )
    op.create_table(
        "speech_metrics",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column("qa_id", sa.String(length=36), nullable=False),
        sa.Column("metrics", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("measured_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["session_id", "qa_id"],
            ["qa.session_id", "qa.id"],
            name=op.f("fk_speech_metrics_session_id_qa_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["session_id"],
            ["sessions.id"],
            name=op.f("fk_speech_metrics_session_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_speech_metrics")),
        sa.UniqueConstraint("session_id", "qa_id", name=op.f("uq_speech_metrics_session_id_qa_id")),
    )
    op.create_table(
        "visual_metrics",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("session_id", sa.String(length=36), nullable=False),
        sa.Column("qa_id", sa.String(length=36), nullable=True),
        sa.Column("metrics", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("valid_count", sa.Integer(), nullable=False),
        sa.Column("measured_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("valid_count >= 0", name=op.f("ck_visual_metrics_valid_count")),
        sa.ForeignKeyConstraint(
            ["session_id", "qa_id"],
            ["qa.session_id", "qa.id"],
            name=op.f("fk_visual_metrics_session_id_qa_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["session_id"],
            ["sessions.id"],
            name=op.f("fk_visual_metrics_session_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_visual_metrics")),
    )
    op.create_index(
        op.f("ix_visual_metrics_session_id_qa_id"),
        "visual_metrics",
        ["session_id", "qa_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_visual_metrics_session_id_qa_id"), table_name="visual_metrics")
    op.drop_table("visual_metrics")
    op.drop_table("speech_metrics")
    op.drop_table("request_records")
    op.drop_table("report_items")
    op.drop_table("reports")
    op.drop_index("uq_qa_active_session", table_name="qa", postgresql_where=sa.text("active"))
    op.drop_table("qa")
    op.drop_index(op.f("ix_sessions_user_id_started_at"), table_name="sessions")
    op.drop_table("sessions")
    op.drop_index(op.f("ix_reset_tokens_user_id"), table_name="reset_tokens")
    op.drop_table("reset_tokens")
    op.drop_table("profiles")
    op.drop_table("cvs")
    op.drop_index(op.f("ix_auth_sessions_user_id"), table_name="auth_sessions")
    op.drop_table("auth_sessions")
    op.drop_table("users")
    op.drop_table("roles")
