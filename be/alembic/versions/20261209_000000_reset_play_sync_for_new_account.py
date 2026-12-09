"""Reset Google Play sync state for the new Play organization account

Revision ID: 0025_reset_play_sync
Revises: 0024_genre_slug_redirects
Create Date: 2026-12-09

The app moved to a new Play account (same package name). The products and
subscriptions created on the old account do not exist there, so everything
that was marked synced must be pushed again. Rows go back to 'pending'; the
admin Billing "Sync all to Play" action (or any edit) then creates them.

Entitlements (book_purchases, store_purchases) are untouched.
"""
from typing import Sequence, Union

from alembic import op

revision: str = '0025_reset_play_sync'
down_revision: Union[str, None] = '0024_genre_slug_redirects'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        UPDATE subscription_plans
        SET play_sync_status = 'pending', play_sync_error = NULL, play_synced_at = NULL
        WHERE is_deleted = false
    """)
    # Prime books still for sale: push again.
    op.execute("""
        UPDATE books
        SET play_sync_status = 'pending', play_sync_error = NULL, play_synced_at = NULL
        WHERE play_sync_status IS NOT NULL AND is_deleted = false AND access_type = 'prime_only'
    """)
    # Books that left Prime or were deleted were never needed on the new account.
    op.execute("""
        UPDATE books
        SET play_sync_status = NULL, play_sync_error = NULL, play_synced_at = NULL
        WHERE play_sync_status IS NOT NULL AND (is_deleted = true OR access_type <> 'prime_only')
    """)


def downgrade() -> None:
    # The old account's state cannot be reconstructed; nothing to undo.
    pass
