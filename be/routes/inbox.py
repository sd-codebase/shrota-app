"""In-app notification inbox for listeners: list, unread count, mark read."""
from datetime import datetime, timezone
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.notification import Notification, NotificationRead
from models.user import User
from routes.user_auth import get_current_user
from services import inbox

router = APIRouter(prefix="/v1/inbox", tags=["Inbox"])


class InboxItem(BaseModel):
    id: str
    title: str
    body: str
    image_url: Optional[str] = None
    book_id: Optional[str] = None
    created_at: datetime
    is_read: bool
    personal: bool


class InboxResponse(BaseModel):
    items: list[InboxItem]
    unread_count: int
    total: int
    page: int
    per_page: int


def _visible(user: User):
    start = inbox.window_start(user.created_at, datetime.now(timezone.utc))
    return (
        Notification.status == "sent",
        Notification.created_at >= start,
        or_(Notification.user_id.is_(None), Notification.user_id == user.id),
    )


def _read_ids(user: User):
    return select(NotificationRead.notification_id).where(NotificationRead.user_id == user.id)


@router.get("", response_model=InboxResponse)
async def list_inbox(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=50),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    where = _visible(user)
    total = await db.scalar(select(func.count(Notification.id)).where(*where)) or 0
    unread = await db.scalar(
        select(func.count(Notification.id)).where(*where, Notification.id.not_in(_read_ids(user)))
    ) or 0
    rows = (
        await db.execute(
            select(Notification).where(*where)
            .order_by(Notification.created_at.desc())
            .offset((page - 1) * per_page).limit(per_page)
        )
    ).scalars().all()
    read = set((await db.execute(
        select(NotificationRead.notification_id).where(
            NotificationRead.user_id == user.id,
            NotificationRead.notification_id.in_([n.id for n in rows]),
        )
    )).scalars().all()) if rows else set()
    return InboxResponse(
        items=[InboxItem(**inbox.inbox_item(n, n.id in read)) for n in rows],
        unread_count=unread, total=total, page=page, per_page=per_page,
    )


@router.get("/unread-count")
async def unread_count(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    n = await db.scalar(
        select(func.count(Notification.id)).where(*_visible(user), Notification.id.not_in(_read_ids(user)))
    ) or 0
    return {"unread_count": n}


async def _mark(db: AsyncSession, user: User, ids: list) -> None:
    if ids:
        await db.execute(
            pg_insert(NotificationRead)
            .values([{"user_id": user.id, "notification_id": i} for i in ids])
            .on_conflict_do_nothing()
        )
    await db.commit()


@router.post("/read-all")
async def mark_all_read(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    ids = (await db.execute(
        select(Notification.id).where(*_visible(user), Notification.id.not_in(_read_ids(user)))
    )).scalars().all()
    await _mark(db, user, list(ids))
    return {"marked": len(ids)}


@router.post("/{notification_id}/read")
async def mark_read(notification_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    try:
        nid = UUID(notification_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid notification ID")
    found = await db.scalar(select(Notification.id).where(Notification.id == nid, *_visible(user)))
    if not found:
        raise HTTPException(status_code=404, detail="Notification not found")
    await _mark(db, user, [nid])
    return {"marked": 1}
