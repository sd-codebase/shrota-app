"""
Support tickets. Listeners write from the app (/v1/support); full admins read
and reply from the dashboard (/support). An admin reply appears in the
listener's in-app inbox as a personal entry. It does NOT send a push.
"""
import os
import secrets
from datetime import datetime
from pathlib import Path
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from config import UPLOAD_DIR
from database import get_db
from models.admin import Admin
from models.notification import Notification
from models.support import SupportMessage, SupportTicket
from models.user import User
from routes.user_auth import get_current_user
from routes.feature_guard import require_feature
from services import feature_flags, support
from utils.auth import require_full_admin
from models.base import utc_now

user_router = APIRouter(
    prefix="/v1/support", tags=["Support"],
    dependencies=[Depends(require_feature(feature_flags.SUPPORT, "Support tickets"))],
)
admin_router = APIRouter(prefix="/support", tags=["Support (admin)"])


# Screenshots are private: stored outside any static or public path and only
# served through the owner-or-admin routes below.
SUPPORT_IMAGES_DIR = os.path.join(UPLOAD_DIR, "support-images")
Path(SUPPORT_IMAGES_DIR).mkdir(parents=True, exist_ok=True)


class TicketCreate(BaseModel):
    subject: str
    category: Optional[str] = "general"
    message: str
    # File name returned by POST /v1/support/images.
    image: Optional[str] = None


class MessageIn(BaseModel):
    message: str


class UserMessageIn(MessageIn):
    image: Optional[str] = None


class MessageOut(BaseModel):
    id: str
    sender: str
    body: str
    # Fetch with GET /v1/support/images/{image} (listener) or /support/images/{image} (admin).
    image: Optional[str] = None
    created_at: datetime


class TicketOut(BaseModel):
    id: str
    subject: str
    category: str
    status: str
    created_at: datetime
    last_message_at: datetime


class TicketDetail(TicketOut):
    messages: list[MessageOut]
    user_name: Optional[str] = None
    user_email: Optional[str] = None


def _ticket(t: SupportTicket) -> dict:
    return dict(id=str(t.id), subject=t.subject, category=t.category, status=t.status,
                created_at=t.created_at, last_message_at=t.last_message_at)


def _msgs(rows) -> list[MessageOut]:
    return [MessageOut(id=str(m.id), sender=m.sender, body=m.body, image=m.image, created_at=m.created_at) for m in rows]


async def _messages(db: AsyncSession, ticket_id) -> list[SupportMessage]:
    return (await db.execute(
        select(SupportMessage).where(SupportMessage.ticket_id == ticket_id).order_by(SupportMessage.created_at)
    )).scalars().all()


def _uuid(value: str) -> UUID:
    try:
        return UUID(value)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid ticket ID")


# ---------- listener ----------

async def _mine(db: AsyncSession, user: User, ticket_id: str) -> SupportTicket:
    t = await db.get(SupportTicket, _uuid(ticket_id))
    if not t or t.user_id != user.id:
        raise HTTPException(status_code=404, detail="Ticket not found")
    return t


def _image_path(name: str) -> str:
    return os.path.join(SUPPORT_IMAGES_DIR, name)


def _check_attachment(user: User, name: Optional[str]) -> Optional[str]:
    """The listener's own uploaded file, or None. Anything else is a 422."""
    if not name:
        return None
    if not support.owns_image(name, user.id.hex) or not os.path.isfile(_image_path(name)):
        raise HTTPException(status_code=422, detail="That image could not be found. Please upload it again.")
    return name


def _send_image(name: str) -> FileResponse:
    if not support.is_image_name(name) or not os.path.isfile(_image_path(name)):
        raise HTTPException(status_code=404, detail="Image not found")
    return FileResponse(
        _image_path(name), media_type=support.image_media_type(name),
        headers={"Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff"},
    )


@user_router.post("/images", status_code=201)
async def upload_image(file: UploadFile = File(...), user: User = Depends(get_current_user)):
    """Upload one screenshot (jpg, png or webp, up to 5 MB); attach it by name when sending a message."""
    data = await file.read(support.MAX_IMAGE_BYTES + 1)
    if len(data) > support.MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail=f"Image is too large (max {support.MAX_IMAGE_BYTES // (1024 * 1024)} MB)")
    ext = support.sniff_image(data)
    if not ext:
        raise HTTPException(status_code=422, detail="Only JPG, PNG or WebP images are allowed")
    mine = sum(1 for n in os.listdir(SUPPORT_IMAGES_DIR) if n.startswith(user.id.hex + "_"))
    if mine >= support.MAX_IMAGES_PER_USER:
        raise HTTPException(status_code=429, detail="Too many images uploaded")
    name = support.new_image_name(user.id.hex, secrets.token_hex(16), ext)
    with open(_image_path(name), "wb") as f:
        f.write(data)
    return {"image": name}


@user_router.get("/images/{filename}")
async def my_image(filename: str, user: User = Depends(get_current_user)):
    if not support.owns_image(filename, user.id.hex):
        raise HTTPException(status_code=404, detail="Image not found")
    return _send_image(filename)


@user_router.post("/tickets", response_model=TicketDetail, status_code=201)
async def create_ticket(payload: TicketCreate, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    try:
        subject = support.clean_subject(payload.subject)
        category = support.clean_category(payload.category)
        body = support.clean_body(payload.message)
    except support.SupportError as e:
        raise HTTPException(status_code=422, detail=str(e))
    image = _check_attachment(user, payload.image)
    open_count = await db.scalar(
        select(func.count(SupportTicket.id)).where(SupportTicket.user_id == user.id, SupportTicket.status != "closed")
    ) or 0
    if not support.can_open_ticket(open_count):
        raise HTTPException(status_code=429, detail="You have several open tickets already. Please wait for a reply or close one.")
    t = SupportTicket(user_id=user.id, subject=subject, category=category, status="open", last_message_at=utc_now())
    db.add(t)
    await db.flush()
    db.add(SupportMessage(ticket_id=t.id, sender="user", body=body, image=image))
    await db.commit()
    await db.refresh(t)
    return TicketDetail(**_ticket(t), messages=_msgs(await _messages(db, t.id)))


@user_router.get("/tickets", response_model=list[TicketOut])
async def my_tickets(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(
        select(SupportTicket).where(SupportTicket.user_id == user.id).order_by(SupportTicket.last_message_at.desc()).limit(100)
    )).scalars().all()
    return [TicketOut(**_ticket(t)) for t in rows]


@user_router.get("/tickets/{ticket_id}", response_model=TicketDetail)
async def my_ticket(ticket_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    t = await _mine(db, user, ticket_id)
    return TicketDetail(**_ticket(t), messages=_msgs(await _messages(db, t.id)))


@user_router.post("/tickets/{ticket_id}/messages", response_model=TicketDetail)
async def add_message(ticket_id: str, payload: UserMessageIn, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    t = await _mine(db, user, ticket_id)
    if not support.can_add_message(t.status):
        raise HTTPException(status_code=409, detail="This ticket is closed. Please open a new one.")
    try:
        body = support.clean_body(payload.message)
    except support.SupportError as e:
        raise HTTPException(status_code=422, detail=str(e))
    image = _check_attachment(user, payload.image)
    db.add(SupportMessage(ticket_id=t.id, sender="user", body=body, image=image))
    t.status = support.status_after_user_message(t.status)
    t.last_message_at = utc_now()
    await db.commit()
    await db.refresh(t)
    return TicketDetail(**_ticket(t), messages=_msgs(await _messages(db, t.id)))


@user_router.post("/tickets/{ticket_id}/close", response_model=TicketOut)
async def close_my_ticket(ticket_id: str, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    t = await _mine(db, user, ticket_id)
    t.status = "closed"
    await db.commit()
    await db.refresh(t)
    return TicketOut(**_ticket(t))


# ---------- admin (full admins only: tickets hold personal details) ----------

@admin_router.get("/tickets", response_model=list[TicketDetail])
async def admin_list(
    status: Optional[str] = Query(None, pattern="^(open|answered|closed)$"),
    skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=100),
    admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db),
):
    q = select(SupportTicket, User.name, User.email).join(User, User.id == SupportTicket.user_id)
    if status:
        q = q.where(SupportTicket.status == status)
    rows = (await db.execute(q.order_by(SupportTicket.last_message_at.desc()).offset(skip).limit(limit))).all()
    return [TicketDetail(**_ticket(t), messages=[], user_name=n, user_email=e) for t, n, e in rows]


@admin_router.get("/images/{filename}")
async def admin_image(filename: str, admin: Admin = Depends(require_full_admin)):
    return _send_image(filename)


@admin_router.get("/tickets/{ticket_id}", response_model=TicketDetail)
async def admin_get(ticket_id: str, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    t = await db.get(SupportTicket, _uuid(ticket_id))
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    u = await db.get(User, t.user_id)
    return TicketDetail(**_ticket(t), messages=_msgs(await _messages(db, t.id)),
                        user_name=u.name if u else None, user_email=u.email if u else None)


@admin_router.post("/tickets/{ticket_id}/reply", response_model=TicketDetail)
async def admin_reply(ticket_id: str, payload: MessageIn, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    t = await db.get(SupportTicket, _uuid(ticket_id))
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    try:
        body = support.clean_body(payload.message)
        new_status = support.status_after_admin_reply(t.status)
    except support.SupportError as e:
        raise HTTPException(status_code=422, detail=str(e))
    db.add(SupportMessage(ticket_id=t.id, sender="admin", admin_id=admin.id, body=body))
    t.status = new_status
    t.last_message_at = utc_now()
    # A personal entry in the listener's in-app inbox. Deliberately no push (FCM).
    n = support.reply_notification(t.subject, body)
    db.add(Notification(title=n["title"], body=n["body"], topic="support", status="sent", user_id=t.user_id))
    await db.commit()
    await db.refresh(t)
    u = await db.get(User, t.user_id)
    return TicketDetail(**_ticket(t), messages=_msgs(await _messages(db, t.id)),
                        user_name=u.name if u else None, user_email=u.email if u else None)


@admin_router.post("/tickets/{ticket_id}/close", response_model=TicketOut)
async def admin_close(ticket_id: str, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    t = await db.get(SupportTicket, _uuid(ticket_id))
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    t.status = "closed"
    await db.commit()
    await db.refresh(t)
    return TicketOut(**_ticket(t))
