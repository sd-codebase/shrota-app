"""Book ratings and reviews

Revision ID: 0027_book_reviews
Revises: 0026_notification_inbox
Create Date: 2026-12-09
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = '0027_book_reviews'
down_revision: Union[str, None] = '0026_notification_inbox'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "book_reviews",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("book_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("books.id", ondelete="CASCADE"), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("text", sa.Text(), nullable=True),
        sa.Column("is_hidden", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.UniqueConstraint("user_id", "book_id", name="unique_book_review_user_book"),
        sa.CheckConstraint("rating >= 1 AND rating <= 5", name="ck_book_reviews_rating"),
    )
    op.create_index("ix_book_reviews_book", "book_reviews", ["book_id", "is_hidden"])


def downgrade() -> None:
    op.drop_index("ix_book_reviews_book", table_name="book_reviews")
    op.drop_table("book_reviews")
