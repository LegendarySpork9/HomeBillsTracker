"""Shopping core tables and seed data

Revision ID: 002
Revises: 001
Create Date: 2026-12-20

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "002"
down_revision: Union[str, None] = "001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(100), nullable=False, unique=True),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("is_preseeded", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "products",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("store_id", sa.Integer(), sa.ForeignKey("stores.id"), nullable=False),
        sa.Column("category_id", sa.Integer(), sa.ForeignKey("categories.id"), nullable=True),
        sa.Column("current_price", sa.Numeric(10, 2), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("name", "store_id", name="uq_product_name_store"),
    )

    op.create_table(
        "price_history",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("price", sa.Numeric(10, 2), nullable=False),
        sa.Column("date_logged", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "shopping_lists",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("store_id", sa.Integer(), sa.ForeignKey("stores.id"), nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="draft"),
        sa.Column("list_organisation", sa.String(30), nullable=False, server_default="grouped_by_category"),
        sa.Column("created_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("last_modified_by", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "shopping_list_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column(
            "shopping_list_id", sa.Integer(),
            sa.ForeignKey("shopping_lists.id", ondelete="CASCADE"), nullable=False,
        ),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("estimated_price", sa.Numeric(10, 2), nullable=True),
        sa.Column("checked_off", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
    )

    op.create_table(
        "favourite_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("user_id", sa.Integer(), sa.ForeignKey("users.id"), nullable=False),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("products.id"), nullable=False),
        sa.Column("typical_quantity", sa.Integer(), nullable=False, server_default=sa.text("1")),
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "product_id", name="uq_favourite_user_product"),
    )

    categories_table = sa.table(
        "categories",
        sa.column("name", sa.String),
        sa.column("display_order", sa.Integer),
        sa.column("is_preseeded", sa.Boolean),
    )
    op.bulk_insert(categories_table, [
        {"name": "Dairy", "display_order": 1, "is_preseeded": True},
        {"name": "Meat & Poultry", "display_order": 2, "is_preseeded": True},
        {"name": "Bakery", "display_order": 3, "is_preseeded": True},
        {"name": "Frozen", "display_order": 4, "is_preseeded": True},
        {"name": "Fruit & Veg", "display_order": 5, "is_preseeded": True},
        {"name": "Drinks", "display_order": 6, "is_preseeded": True},
        {"name": "Household", "display_order": 7, "is_preseeded": True},
        {"name": "Snacks & Confectionery", "display_order": 8, "is_preseeded": True},
        {"name": "Tinned & Dried", "display_order": 9, "is_preseeded": True},
        {"name": "Condiments & Sauces", "display_order": 10, "is_preseeded": True},
        {"name": "Chilled", "display_order": 11, "is_preseeded": True},
        {"name": "Health & Beauty", "display_order": 12, "is_preseeded": True},
        {"name": "Baby", "display_order": 13, "is_preseeded": True},
        {"name": "Pet", "display_order": 14, "is_preseeded": True},
        {"name": "Alcohol", "display_order": 15, "is_preseeded": True},
    ])


def downgrade() -> None:
    op.drop_table("favourite_items")
    op.drop_table("shopping_list_items")
    op.drop_table("shopping_lists")
    op.drop_table("price_history")
    op.drop_table("products")
    op.drop_table("categories")
