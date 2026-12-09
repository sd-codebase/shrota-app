"""Genre short display name

Revision ID: 0030_genre_short_name
Revises: 0029_menu_items
Create Date: 2026-12-09
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = '0030_genre_short_name'
down_revision: Union[str, None] = '0029_menu_items'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("genres", sa.Column("short_name", sa.String(30), nullable=True))


def downgrade() -> None:
    op.drop_column("genres", "short_name")
