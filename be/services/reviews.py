"""Rules for book ratings and reviews. Pure helpers: no database."""
from typing import Iterable, Optional

MAX_TEXT = 1000
# A listener may rate once they have actually started the book.
MIN_LISTENED_SECONDS = 60


class ReviewError(ValueError):
    pass


def clean_text(text: Optional[str]) -> Optional[str]:
    text = (text or "").strip()
    if not text:
        return None
    if len(text) > MAX_TEXT:
        raise ReviewError(f"Review is too long (max {MAX_TEXT} characters)")
    return text


def check_rating(rating: int) -> int:
    if isinstance(rating, bool) or not isinstance(rating, int) or not 1 <= rating <= 5:
        raise ReviewError("Rating must be a whole number from 1 to 5")
    return rating


def can_review(listened_seconds: int) -> bool:
    return listened_seconds >= MIN_LISTENED_SECONDS


def display_name(full_name: Optional[str]) -> str:
    """First name only: reviews are public, so no full names."""
    parts = (full_name or "").split()
    return parts[0] if parts else "Listener"


def summarise(ratings: Iterable[int]) -> dict:
    ratings = list(ratings)
    dist = {str(i): 0 for i in range(1, 6)}
    for r in ratings:
        dist[str(r)] += 1
    count = len(ratings)
    return {
        "average": round(sum(ratings) / count, 1) if count else None,
        "count": count,
        "distribution": dist,
    }
