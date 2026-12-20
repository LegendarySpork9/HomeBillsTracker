"""Initial schema with seed data

Revision ID: 001
Revises:
Create Date: 2026-12-17

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from datetime import datetime, timezone

revision: str = "001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "properties",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("type", sa.String(100), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("username", sa.String(150), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="resident"),
        sa.Column("property_id", sa.Integer(), sa.ForeignKey("properties.id"), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("property_id", sa.Integer(), sa.ForeignKey("properties.id"), nullable=False),
        sa.Column("key", sa.String(100), nullable=False),
        sa.Column("value", sa.String(500), nullable=False, server_default=""),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("property_id", "key", name="uq_settings_property_key"),
    )

    op.create_table(
        "stores",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False, unique=True),
        sa.Column("is_preseeded", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "bill_types",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False),
        sa.Column("slug", sa.String(100), nullable=False, unique=True),
        sa.Column("is_enabled", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "refresh_tokens",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("token_hash", sa.String(255), nullable=False, unique=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column("is_revoked", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_refresh_tokens_token_hash", "refresh_tokens", ["token_hash"])

    stores_table = sa.table(
        "stores",
        sa.column("name", sa.String),
        sa.column("is_preseeded", sa.Boolean),
        sa.column("is_active", sa.Boolean),
    )
    op.bulk_insert(stores_table, [
        {"name": "ASDA", "is_preseeded": True, "is_active": True},
        {"name": "Aldi", "is_preseeded": True, "is_active": True},
        {"name": "Tesco", "is_preseeded": True, "is_active": True},
        {"name": "Lidl", "is_preseeded": True, "is_active": True},
        {"name": "Sainsbury's", "is_preseeded": True, "is_active": True},
        {"name": "Morrisons", "is_preseeded": True, "is_active": True},
        {"name": "Waitrose", "is_preseeded": True, "is_active": True},
        {"name": "Co-op", "is_preseeded": True, "is_active": True},
        {"name": "M&S Food", "is_preseeded": True, "is_active": True},
        {"name": "Iceland", "is_preseeded": True, "is_active": True},
    ])

    bill_types_table = sa.table(
        "bill_types",
        sa.column("name", sa.String),
        sa.column("slug", sa.String),
        sa.column("is_enabled", sa.Boolean),
    )
    op.bulk_insert(bill_types_table, [
        {"name": "Electricity", "slug": "electricity", "is_enabled": False},
        {"name": "Gas", "slug": "gas", "is_enabled": False},
        {"name": "Water", "slug": "water", "is_enabled": False},
        {"name": "Council Tax", "slug": "council_tax", "is_enabled": False},
        {"name": "Broadband", "slug": "broadband", "is_enabled": False},
        {"name": "Rent/Mortgage", "slug": "rent", "is_enabled": False},
        {"name": "Insurance", "slug": "insurance", "is_enabled": False},
    ])


def downgrade() -> None:
    op.drop_index("ix_refresh_tokens_token_hash", table_name="refresh_tokens")
    op.drop_table("refresh_tokens")
    op.drop_table("bill_types")
    op.drop_table("stores")
    op.drop_table("settings")
    op.drop_table("users")
    op.drop_table("properties")
