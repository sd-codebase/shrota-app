"""App menu items, seeded with the in-app legal pages

Revision ID: 0029_menu_items
Revises: 0028_support_tickets
Create Date: 2026-12-09
"""
import uuid
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = '0029_menu_items'
down_revision: Union[str, None] = '0028_support_tickets'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

SEED = [
    ("Privacy Policy", "गोपनीयता धोरण", "shield", "privacy"),
    ("Terms & Conditions", "अटी व शर्ती", "file-text", "terms"),
    ("Cookie Policy", "कुकी धोरण", "cookie", "cookie-policy"),
    ("Copyright Policy", "कॉपीराइट धोरण", "copyright", "copyright-policy"),
]


def upgrade() -> None:
    table = op.create_table(
        "menu_items",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("group", sa.String(30), nullable=False, server_default="help"),
        sa.Column("title_en", sa.String(80), nullable=False),
        sa.Column("title_mr", sa.String(80), nullable=True),
        sa.Column("icon", sa.String(40), nullable=False, server_default="info"),
        sa.Column("type", sa.String(10), nullable=False),
        sa.Column("target", sa.String(300), nullable=False),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("is_visible", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.bulk_insert(table, [
        {"id": uuid.uuid4(), "group": "help", "title_en": en, "title_mr": mr, "icon": icon,
         "type": "page", "target": slug, "sort_order": i * 10, "is_visible": True}
        for i, (en, mr, icon, slug) in enumerate(SEED)
    ])


def downgrade() -> None:
    op.drop_table("menu_items")
