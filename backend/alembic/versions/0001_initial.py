"""Initial schema — all tables

Revision ID: 0001_initial
Revises:
Create Date: 2026-01-01 00:00:00.000000
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

revision: str = "0001_initial"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # ── tenants ──────────────────────────────────────────────────────────────
    op.create_table(
        "tenants",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("owner_name", sa.String(255), nullable=False),
        sa.Column("subscription_status", sa.String(50), server_default="trial"),
        sa.Column("trial_ends_at", sa.DateTime, nullable=True),
        sa.Column("subscription_activated_at", sa.DateTime, nullable=True),
        sa.Column("razorpay_customer_id", sa.String(100), nullable=True),
        sa.Column("razorpay_subscription_id", sa.String(100), nullable=True),
        sa.Column("dialog360_api_key", sa.String(255), nullable=True),
        sa.Column("whatsapp_number", sa.String(20), nullable=True),
        sa.Column("is_active", sa.Boolean, server_default="true"),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
        sa.Column("updated_at", sa.DateTime, server_default=sa.text("NOW()")),
    )
    op.create_index("ix_tenants_email", "tenants", ["email"])

    # ── tenant_configs ───────────────────────────────────────────────────────
    op.create_table(
        "tenant_configs",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("tenant_id", UUID(as_uuid=False),
                  sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False, unique=True),
        sa.Column("centre_name", sa.String(255), server_default="Our Coaching Centre"),
        sa.Column("tagline", sa.String(500), server_default=""),
        sa.Column("address", sa.Text, server_default=""),
        sa.Column("phone_display", sa.String(20), server_default=""),
        sa.Column("website", sa.String(255), server_default=""),
        sa.Column("courses", sa.JSON, server_default="[]"),
        sa.Column("batch_timings", sa.JSON, server_default="[]"),
        sa.Column("custom_faqs", sa.JSON, server_default="[]"),
        sa.Column("greeting_message", sa.Text, nullable=True),
        sa.Column("demo_class_info", sa.Text, nullable=True),
        sa.Column("follow_up_day1", sa.Text, nullable=True),
        sa.Column("follow_up_day3", sa.Text, nullable=True),
        sa.Column("follow_up_day7", sa.Text, nullable=True),
        sa.Column("updated_at", sa.DateTime, server_default=sa.text("NOW()")),
    )

    # ── leads ────────────────────────────────────────────────────────────────
    op.create_table(
        "leads",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("tenant_id", UUID(as_uuid=False),
                  sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.String(255), nullable=True),
        sa.Column("phone", sa.String(20), nullable=False),
        sa.Column("course_interest", sa.String(255), nullable=True),
        sa.Column("status", sa.String(50), server_default="new"),
        sa.Column("notes", sa.Text, server_default=""),
        sa.Column("last_message_at", sa.DateTime, nullable=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
        sa.Column("updated_at", sa.DateTime, server_default=sa.text("NOW()")),
    )
    op.create_index("ix_leads_tenant_id", "leads", ["tenant_id"])
    op.create_index("ix_leads_phone_tenant", "leads", ["tenant_id", "phone"])

    # ── messages ─────────────────────────────────────────────────────────────
    op.create_table(
        "messages",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("tenant_id", UUID(as_uuid=False),
                  sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lead_id", UUID(as_uuid=False),
                  sa.ForeignKey("leads.id", ondelete="CASCADE"), nullable=True),
        sa.Column("direction", sa.String(10), nullable=False),
        sa.Column("content", sa.Text, nullable=False),
        sa.Column("wa_message_id", sa.String(255), nullable=True),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )
    op.create_index("ix_messages_lead_id", "messages", ["lead_id"])

    # ── follow_up_jobs ───────────────────────────────────────────────────────
    op.create_table(
        "follow_up_jobs",
        sa.Column("id", UUID(as_uuid=False), primary_key=True),
        sa.Column("tenant_id", UUID(as_uuid=False),
                  sa.ForeignKey("tenants.id", ondelete="CASCADE"), nullable=False),
        sa.Column("lead_id", UUID(as_uuid=False),
                  sa.ForeignKey("leads.id", ondelete="CASCADE"), nullable=False),
        sa.Column("day_number", sa.Integer, nullable=False),
        sa.Column("scheduled_at", sa.DateTime, nullable=False),
        sa.Column("sent_at", sa.DateTime, nullable=True),
        sa.Column("message_content", sa.Text, nullable=False),
        sa.Column("status", sa.String(20), server_default="pending"),
        sa.Column("created_at", sa.DateTime, server_default=sa.text("NOW()")),
    )
    op.create_index("ix_followup_status_scheduled", "follow_up_jobs", ["status", "scheduled_at"])


def downgrade() -> None:
    op.drop_table("follow_up_jobs")
    op.drop_table("messages")
    op.drop_table("leads")
    op.drop_table("tenant_configs")
    op.drop_table("tenants")
