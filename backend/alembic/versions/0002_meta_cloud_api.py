"""Replace 360Dialog tenant credentials with Meta Cloud API credentials.

Revision ID: 0002_meta_cloud_api
Revises: 0001_initial
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_meta_cloud_api"
down_revision: Union[str, None] = "0001_initial"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("tenants", sa.Column("meta_access_token", sa.String(2048), nullable=True))
    op.add_column("tenants", sa.Column("meta_phone_number_id", sa.String(64), nullable=True))
    op.add_column("tenants", sa.Column("meta_waba_id", sa.String(64), nullable=True))
    op.create_index(
        "ix_tenants_meta_phone_number_id",
        "tenants",
        ["meta_phone_number_id"],
        unique=True,
    )
    op.drop_column("tenants", "dialog360_api_key")


def downgrade() -> None:
    op.add_column("tenants", sa.Column("dialog360_api_key", sa.String(255), nullable=True))
    op.drop_index("ix_tenants_meta_phone_number_id", table_name="tenants")
    op.drop_column("tenants", "meta_waba_id")
    op.drop_column("tenants", "meta_phone_number_id")
    op.drop_column("tenants", "meta_access_token")
