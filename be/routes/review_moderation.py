"""Admin moderation of book reviews: find, hide or unhide, delete."""
from datetime import datetime
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.admin import Admin
from models.book import Book
from models.review import BookReview
from models.user import User
from utils.auth import require_full_admin

router = APIRouter(prefix="/book-reviews", tags=["Review moderation"])


class ReviewAdmin(BaseModel):
    id: str
    book_id: str
    book_title: Optional[str] = None
    user_id: str
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    rating: int
    text: Optional[str] = None
    is_hidden: bool
    created_at: datetime
    updated_at: datetime


class ReviewAdminList(BaseModel):
    reviews: list[ReviewAdmin]
    total: int
    page: int
    per_page: int
    total_pages: int


class HiddenIn(BaseModel):
    is_hidden: bool


def _out(r: BookReview, title, name, email) -> ReviewAdmin:
    return ReviewAdmin(
        id=str(r.id), book_id=str(r.book_id), book_title=title, user_id=str(r.user_id),
        user_name=name, user_email=email, rating=r.rating, text=r.text, is_hidden=r.is_hidden,
        created_at=r.created_at, updated_at=r.updated_at,
    )


def _id(value: str) -> UUID:
    try:
        return UUID(value)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid review ID")


@router.get("", response_model=ReviewAdminList)
async def list_reviews(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    hidden: Optional[bool] = None,
    has_text: Optional[bool] = None,
    rating: Optional[int] = Query(None, ge=1, le=5),
    search: Optional[str] = Query(None, max_length=100),
    admin: Admin = Depends(require_full_admin),
    db: AsyncSession = Depends(get_db),
):
    base = select(BookReview, Book.title, User.name, User.email).join(Book, Book.id == BookReview.book_id).join(User, User.id == BookReview.user_id)
    if hidden is not None:
        base = base.where(BookReview.is_hidden == hidden)
    if has_text is True:
        base = base.where(BookReview.text.is_not(None))
    if has_text is False:
        base = base.where(BookReview.text.is_(None))
    if rating is not None:
        base = base.where(BookReview.rating == rating)
    if search and search.strip():
        like = f"%{search.strip()}%"
        base = base.where(or_(BookReview.text.ilike(like), Book.title.ilike(like), User.name.ilike(like), User.email.ilike(like)))
    total = await db.scalar(select(func.count()).select_from(base.subquery())) or 0
    rows = (await db.execute(
        base.order_by(BookReview.created_at.desc()).offset((page - 1) * per_page).limit(per_page)
    )).all()
    return ReviewAdminList(
        reviews=[_out(r, t, n, e) for r, t, n, e in rows],
        total=total, page=page, per_page=per_page, total_pages=max(1, -(-total // per_page)),
    )


async def _one(db: AsyncSession, review_id: str):
    row = (await db.execute(
        select(BookReview, Book.title, User.name, User.email)
        .join(Book, Book.id == BookReview.book_id).join(User, User.id == BookReview.user_id)
        .where(BookReview.id == _id(review_id))
    )).first()
    if not row:
        raise HTTPException(status_code=404, detail="Review not found")
    return row


@router.put("/{review_id}/hidden", response_model=ReviewAdmin)
async def set_hidden(review_id: str, payload: HiddenIn, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    """Hidden reviews are not shown in the app and not counted in the average."""
    r, t, n, e = await _one(db, review_id)
    r.is_hidden = payload.is_hidden
    await db.commit()
    await db.refresh(r)
    return _out(r, t, n, e)


@router.delete("/{review_id}", status_code=204)
async def delete_review(review_id: str, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    r, *_ = await _one(db, review_id)
    await db.delete(r)
    await db.commit()
