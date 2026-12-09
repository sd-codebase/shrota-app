"""
Rules for the in-app notification inbox. Pure helpers: no database.

A listener's inbox is the notifications that were sent successfully, either
to everyone or to them personally, from the last INBOX_DAYS days and never
from before they joined.
"""
from datetime import datetime, timedelta, timezone
from typing import Any

INBOX_DAYS = 60


def window_start(user_created_at: datetime, now: datetime) -> datetime:
    """Oldest notification time the listener may see."""
    if user_created_at.tzinfo is None:
        # Some rows come back without a timezone; they are stored as UTC.
        user_created_at = user_created_at.replace(tzinfo=timezone.utc)
    return max(user_created_at, now - timedelta(days=INBOX_DAYS))


def inbox_item(n: Any, is_read: bool) -> dict:
    return {
        "id": str(n.id),
        "title": n.title,
        "body": n.body,
        "image_url": n.image_url,
        "book_id": str(n.book_id) if n.book_id else None,
        "created_at": n.created_at,
        "is_read": is_read,
        "personal": n.user_id is not None,
    }
