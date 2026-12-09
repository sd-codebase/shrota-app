"""Optional screenshot on a support message

Revision ID: 0032_support_message_image
Revises: 0031_review_support_flags
Create Date: 2026-12-09
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = '0032_support_message_image'
down_revision: Union[str, None] = '0031_review_support_flags'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("support_messages", sa.Column("image", sa.String(100), nullable=True))


def downgrade() -> None:
    op.drop_column("support_messages", "image")
