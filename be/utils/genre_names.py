"""Short display names for genres (the compact labels on the app's home screen)."""
from typing import Any, Optional

MAX_SHORT_NAME = 30


def clean_short_name(value: Optional[str]) -> Optional[str]:
    """Trim and collapse spaces; blank means "no short name". Raises ValueError if too long."""
    value = " ".join((value or "").split())
    if not value:
        return None
    if len(value) > MAX_SHORT_NAME:
        raise ValueError(f"Short name is too long (max {MAX_SHORT_NAME} characters)")
    return value


def display_name(genre: Any) -> str:
    """What the app shows on a row title: the short name when set, else the full name."""
    return (getattr(genre, "short_name", None) or "").strip() or genre.name
