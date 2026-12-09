"""Feature flags for ratings/reviews and support tickets (on for everyone)

Revision ID: 0031_review_support_flags
Revises: 0030_genre_short_name
Create Date: 2026-12-09

Both features ship on. The flags exist so either can be switched off from
admin Feature Flags without an emergency app release.
"""
from typing import Sequence, Union

from alembic import op

revision: str = '0031_review_support_flags'
down_revision: Union[str, None] = '0030_genre_short_name'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(
        "INSERT INTO feature_flags (key, enabled_for_all) VALUES ('reviews', true), ('support', true) "
        "ON CONFLICT (key) DO NOTHING"
    )


def downgrade() -> None:
    op.execute("DELETE FROM feature_flag_users WHERE flag_key IN ('reviews', 'support')")
    op.execute("DELETE FROM feature_flags WHERE key IN ('reviews', 'support')")
