"""
Pure helpers behind GET /v1/home: what a listener may see, how a book is
shown in a row, and which genre rows come first. No database access here, so
the rules can be tested on their own.
"""
from typing import Any, Iterable, Optional

CARD_FREE = "free"


def is_visible(book: Any, user_is_adult: bool) -> bool:
    """Published, not deleted, and (for under-18s) not adult."""
    if not book or not book.is_published or book.is_deleted:
        return False
    return user_is_adult or not book.is_adult


def unique_visible(books: Iterable[Any], user_is_adult: bool, limit: int) -> list:
    """First `limit` visible books in order, each book once."""
    seen: set = set()
    out: list = []
    for book in books:
        if book is None or book.id in seen or not is_visible(book, user_is_adult):
            continue
        seen.add(book.id)
        out.append(book)
        if len(out) >= limit:
            break
    return out


def book_card(book: Any, payments_enabled: bool) -> dict:
    """
    A book as shown in a home row. Light on purpose: no chapters (the book
    page loads those). With payments off every book is free to play, so it is
    reported as free and carries no price.
    """
    return {
        "id": str(book.id),
        "title": book.title,
        "thumbnail": book.thumbnail,
        "total_duration": book.total_duration,
        "author_names": [a.name for a in book.authors],
        "genre_names": [g.name for g in book.genres],
        "language_name": book.language.name if book.language else None,
        "access_type": book.access_type if payments_enabled else CARD_FREE,
        "prime_price": book.prime_price if payments_enabled else None,
    }


def continue_card(progress: Any, book: Any, payments_enabled: bool) -> dict:
    return {
        "book": book_card(book, payments_enabled),
        "current_chapter_index": progress.current_chapter_index,
        "current_position": progress.current_position,
        "progress_percentage": progress.progress_percentage,
        "last_played_at": progress.last_played_at,
    }


def order_genres(
    preferred_ids: list, all_genres: list, counts: dict, user_is_adult: bool, limit: int
) -> list:
    """
    Genre rows: the listener's preferred genres first (in their order), then
    the rest by how many published books they hold, most first. Adult genres
    are left out for under-18s. Genres with no books are dropped.
    """
    by_id = {g.id: g for g in all_genres if user_is_adult or not g.is_adult}
    chosen = [by_id[i] for i in preferred_ids if i in by_id and counts.get(i, 0) > 0]
    rest = sorted(
        (g for g in by_id.values() if g not in chosen and counts.get(g.id, 0) > 0),
        key=lambda g: (-counts[g.id], g.name),
    )
    return (chosen + rest)[:limit]
