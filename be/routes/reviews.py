"""Ratings and reviews of books, by listeners."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.book import Book
from models.review import BookReview
from models.user import User
from models.user_activity import UserBookProgress
from routes.mobile import is_user_adult
from routes.user_auth import get_current_user
from routes.feature_guard import require_feature
from services import feature_flags, reviews
from services.home_feed import is_visible

router = APIRouter(
    prefix="/v1/books", tags=["Reviews"],
    dependencies=[Depends(require_feature(feature_flags.REVIEWS, "Reviews"))],
)


class ReviewIn(BaseModel):
    rating: int
    text: Optional[str] = Field(None)


class ReviewOut(BaseModel):
    id: str
    rating: int
    text: Optional[str] = None
    reviewer: str
    created_at: datetime
    updated_at: datetime
    is_mine: bool


class ReviewsResponse(BaseModel):
    average: Optional[float] = None
    count: int
    distribution: dict
    # Whether this listener may rate now (has listened enough), and their own review.
    can_review: bool
    my_review: Optional[ReviewOut] = None
    items: list[ReviewOut]
    page: int
    per_page: int
    total_with_text: int


async def _book_for(db: AsyncSession, user: User, book_id: str) -> Book:
    try:
        bid = UUID(book_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid book ID")
    book = await db.get(Book, bid)
    if not book or not is_visible(book, is_user_adult(user)):
        raise HTTPException(status_code=404, detail="Book not found")
    return book


async def _listened(db: AsyncSession, user: User, book: Book) -> int:
    return await db.scalar(
        select(UserBookProgress.total_listened_seconds).where(
            UserBookProgress.user_id == user.id, UserBookProgress.book_id == book.id
        )
    ) or 0


def _out(r: BookReview, name: str, me: User) -> ReviewOut:
    return ReviewOut(
        id=str(r.id), rating=r.rating, text=r.text, reviewer=reviews.display_name(name),
        created_at=r.created_at, updated_at=r.updated_at, is_mine=r.user_id == me.id,
    )


@router.get("/{book_id}/reviews", response_model=ReviewsResponse)
async def list_reviews(
    book_id: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    book = await _book_for(db, user, book_id)
    shown = (BookReview.book_id == book.id, BookReview.is_hidden == False)
    stars = (await db.execute(select(BookReview.rating).where(*shown))).scalars().all()
    with_text = (*shown, BookReview.text.is_not(None))
    total_text = await db.scalar(select(func.count(BookReview.id)).where(*with_text)) or 0
    rows = (await db.execute(
        select(BookReview, User.name).join(User, User.id == BookReview.user_id)
        .where(*with_text).order_by(BookReview.created_at.desc())
        .offset((page - 1) * per_page).limit(per_page)
    )).all()
    mine = (await db.execute(
        select(BookReview).where(BookReview.book_id == book.id, BookReview.user_id == user.id)
    )).scalar_one_or_none()
    return ReviewsResponse(
        **reviews.summarise(stars),
        can_review=reviews.can_review(await _listened(db, user, book)),
        my_review=_out(mine, user.name, user) if mine else None,
        items=[_out(r, n, user) for r, n in rows],
        page=page, per_page=per_page, total_with_text=total_text,
    )


@router.put("/{book_id}/review", response_model=ReviewOut)
async def save_review(
    book_id: str, payload: ReviewIn,
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    """Rate a book, or change your rating. One review per listener per book."""
    book = await _book_for(db, user, book_id)
    try:
        rating = reviews.check_rating(payload.rating)
        text = reviews.clean_text(payload.text)
    except reviews.ReviewError as e:
        raise HTTPException(status_code=422, detail=str(e))
    row = (await db.execute(
        select(BookReview).where(BookReview.book_id == book.id, BookReview.user_id == user.id)
    )).scalar_one_or_none()
    if row is None and not reviews.can_review(await _listened(db, user, book)):
        raise HTTPException(status_code=403, detail="Listen to the book a little before rating it")
    if row is None:
        row = BookReview(user_id=user.id, book_id=book.id, rating=rating, text=text)
        db.add(row)
    else:
        row.rating, row.text = rating, text
    await db.commit()
    await db.refresh(row)
    return _out(row, user.name, user)


@router.delete("/{book_id}/review", status_code=204)
async def delete_review(
    book_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db),
):
    book = await _book_for(db, user, book_id)
    row = (await db.execute(
        select(BookReview).where(BookReview.book_id == book.id, BookReview.user_id == user.id)
    )).scalar_one_or_none()
    if row:
        await db.delete(row)
        await db.commit()
