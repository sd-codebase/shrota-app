"""
Google Play product ids for Prime books and subscription plans.

Play never lets an id be reused once its product exists, so ids carry a
generation suffix. Generation 2 started with the move to the new Play
organization account: the products carried over from the old account keep
their old ids and are no longer linked to any book or plan. If a product ever
has to be replaced again, bump GENERATION and re-sync.

Play limits ids to 40 characters: "book_" + 32 hex + "_2" is 39.
"""
import uuid
from typing import Optional

GENERATION = 2
_SUFFIX = f"_{GENERATION}"


def book_product_id(book_id: uuid.UUID) -> str:
    return f"book_{book_id.hex}{_SUFFIX}"


def plan_product_id(plan_id: uuid.UUID) -> str:
    return f"plan_{plan_id.hex}{_SUFFIX}"


def parse_product_id(product_id: Optional[str]) -> tuple[str, Optional[uuid.UUID]]:
    """
    book_<hex>[_<n>] -> ("book", id); plan_<hex>[_<n>] -> ("subscription", id).
    Ids without a suffix (the old generation) still parse, so a late
    notification for an old product is recognised instead of crashing.
    """
    prefix, _, rest = (product_id or "").partition("_")
    hex_id, _, generation = rest.partition("_")
    if generation and not generation.isdigit():
        return "unknown", None
    try:
        parsed = uuid.UUID(hex=hex_id)
    except ValueError:
        return "unknown", None
    if prefix == "book":
        return "book", parsed
    if prefix == "plan":
        return "subscription", parsed
    return "unknown", None


def is_current(product_id: Optional[str]) -> bool:
    """True for ids of the current generation (what we sell today)."""
    return bool(product_id) and product_id.endswith(_SUFFIX)
