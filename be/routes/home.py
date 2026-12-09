"""
GET /v1/home: everything the app's Home screen needs in one call.

Rows: continue listening, featured, new releases and genre rows (the
listener's genres first). Honours the listener's language and genre
preferences, hides adult content from under-18s, and reports every book as
free while the `payments` feature flag is off. The older /v1/mobile/home is
unchanged for app versions already installed.
"""
from typing import Optional

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload, selectinload

from database import get_db
from models.book import Book, book_genres
from models.content_promotion import FeaturedBook, NewRelease
from models.genre import Genre
from utils import genre_names
from models.user import User
from models.user_activity import UserBookProgress
from routes.mobile import get_user_preferences, is_user_adult
from routes.user_auth import get_current_user
from services import feature_flags, home_feed

router = APIRouter(prefix="/v1/home", tags=["Home"])

ROW_SIZE = 10
GENRE_ROWS = 6


def _card_options():
    return [
        selectinload(Book.authors),
        selectinload(Book.genres),
        joinedload(Book.language),
    ]


@router.get("")
async def get_home(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    adult = is_user_adult(current_user)
    payments = await feature_flags.is_enabled(db, "payments", current_user.id)
    prefs = await get_user_preferences(current_user, db)
    language_ids = [l.id for l in prefs.languages] if prefs else []
    preferred_genre_ids = [g.id for g in prefs.genres] if prefs else []

    # Continue listening: unfinished books, most recently played first.
    progress_rows = (await db.execute(
        select(UserBookProgress)
        .options(joinedload(UserBookProgress.book).options(*_card_options()))
        .where(UserBookProgress.user_id == current_user.id, UserBookProgress.is_completed == False)
        .order_by(UserBookProgress.last_played_at.desc())
        .limit(ROW_SIZE * 2)
    )).unique().scalars().all()
    continue_listening = []
    for p in progress_rows:
        if home_feed.is_visible(p.book, adult):
            continue_listening.append(home_feed.continue_card(p, p.book, payments))
        if len(continue_listening) >= ROW_SIZE:
            break

    # Featured and new releases, limited to the listener's languages if set.
    async def promoted(model):
        query = (
            select(model)
            .options(joinedload(model.book).options(*_card_options()))
            .where(model.is_active == True)
            .order_by(model.display_order)
            .limit(ROW_SIZE * 3)
        )
        if language_ids:
            query = query.where(model.language_id.in_(language_ids))
        rows = (await db.execute(query)).unique().scalars().all()
        return [home_feed.book_card(b, payments)
                for b in home_feed.unique_visible((r.book for r in rows), adult, ROW_SIZE)]

    featured = await promoted(FeaturedBook)
    new_releases = await promoted(NewRelease)

    # Genre rows: published books per genre decide which genres are worth a row.
    count_query = (
        select(book_genres.c.genre_id, func.count(Book.id))
        .join(Book, Book.id == book_genres.c.book_id)
        .where(Book.is_published == True, Book.is_deleted == False)
        .group_by(book_genres.c.genre_id)
    )
    if not adult:
        count_query = count_query.where(Book.is_adult == False)
    if language_ids:
        count_query = count_query.where(Book.language_id.in_(language_ids))
    counts = {gid: n for gid, n in (await db.execute(count_query)).all()}

    genres = (await db.execute(select(Genre).where(Genre.is_deleted == False))).scalars().all()
    genre_sections = []
    for genre in home_feed.order_genres(preferred_genre_ids, genres, counts, adult, GENRE_ROWS):
        query = (
            select(Book)
            .options(*_card_options())
            .join(book_genres, Book.id == book_genres.c.book_id)
            .where(book_genres.c.genre_id == genre.id, Book.is_published == True, Book.is_deleted == False)
            .order_by(Book.created_at.desc())
            .limit(ROW_SIZE)
        )
        if not adult:
            query = query.where(Book.is_adult == False)
        if language_ids:
            query = query.where(Book.language_id.in_(language_ids))
        books = (await db.execute(query)).unique().scalars().all()
        genre_sections.append({
            "genre": {
                "id": str(genre.id),
                "name": genre.name,
                # Compact title for the row: the short name when set, else the full name.
                "short_name": genre_names.display_name(genre),
                "thumbnail": genre.thumbnail,
            },
            "books": [home_feed.book_card(b, payments) for b in books],
        })

    return {
        "payments_enabled": payments,
        "has_preferences": bool(language_ids or preferred_genre_ids),
        "continue_listening": continue_listening,
        "featured": featured,
        "new_releases": new_releases,
        "genre_sections": genre_sections,
    }
