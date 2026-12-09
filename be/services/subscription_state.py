"""
What a listener's subscription means right now, in the six states the app
shows, derived from the stored Play purchase. Pure functions: no database.

state          access?  meaning
none           no       never subscribed
active         yes      paid and renewing (or paid up to access_until)
grace_period   yes      renewal payment failed; Google keeps access while it retries
on_hold        no       payment still failing after grace; fix the payment method
paused         no       the listener paused it in Play
canceled       yes      cancelled, but paid until access_until
expired        no       ended, refunded or revoked
pending        no       purchase started but not completed (e.g. cash payment)
"""
from datetime import datetime
from typing import Any, Iterable, Optional

ENTITLED = ("active", "grace_period", "canceled")

# Stored Play status -> state shown to the app (when not overridden by time).
_STATE_FOR_STATUS = {
    "active": "active",
    "grace_period": "grace_period",
    "canceled": "canceled",
    "on_hold": "on_hold",
    "paused": "paused",
    "pending": "pending",
    "expired": "expired",
    "revoked": "expired",
    "refunded": "expired",
}


def derive_state(row: Optional[Any], now: datetime) -> str:
    if row is None:
        return "none"
    state = _STATE_FOR_STATUS.get(row.status, "expired")
    if state in ENTITLED and not (row.expires_at and row.expires_at > now):
        # Stored as entitled but the paid period is over (the Play notification
        # that says so has not arrived yet): no access.
        return "expired"
    return state


def pick_current(rows: Iterable[Any], now: datetime) -> Optional[Any]:
    """
    The subscription that describes the listener today: the entitled one that
    lasts longest, else the most recently started one.
    """
    rows = list(rows)
    if not rows:
        return None
    entitled = [r for r in rows if derive_state(r, now) in ENTITLED]
    if entitled:
        return max(entitled, key=lambda r: r.expires_at)
    return max(rows, key=lambda r: (r.purchased_at or r.created_at))


def describe(row: Optional[Any], now: datetime) -> dict:
    """The subscription block the app needs for its state screens."""
    state = derive_state(row, now)
    has_access = state in ENTITLED
    return {
        "state": state,
        "has_access": has_access,
        "plan_name": row.item_title if row else None,
        "status": row.status if row else None,
        # The end of what has been paid for, while there is access.
        "access_until": row.expires_at if has_access else None,
        "expires_at": row.expires_at if row else None,
        "auto_renewing": row.auto_renewing if row else None,
        "play_product_id": row.product_id if row else None,
        # Offer a fresh purchase only when nothing is running or recoverable:
        # on_hold / paused are fixed in Play, not by buying again.
        "can_resubscribe": state in ("none", "expired"),
        "manage_in_play": state in ("active", "grace_period", "canceled", "on_hold", "paused"),
    }


def history_item(row: Any) -> dict:
    """One line of purchase history for the listener."""
    return {
        "id": str(row.id),
        "kind": row.kind,
        "title": row.item_title,
        "book_id": str(row.book_id) if row.book_id else None,
        "product_id": row.product_id,
        "status": row.status,
        "price": row.list_price,
        "order_id": row.order_id,
        "purchased_at": row.purchased_at or row.created_at,
        "expires_at": row.expires_at if row.kind == "subscription" else None,
        "is_test": row.is_test,
    }
