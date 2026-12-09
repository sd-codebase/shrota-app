"""
The Profile menu the app reads (/v1/app-menu), and the admin API that
manages it (/menu-items), so a new help page needs no app release.
"""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.admin import Admin
from models.menu import MenuItem
from models.user import User
from routes.user_auth import get_current_user
from services import app_menu, feature_flags
from utils.auth import require_full_admin

app_router = APIRouter(prefix="/v1/app-menu", tags=["App menu"])
admin_router = APIRouter(prefix="/menu-items", tags=["App menu (admin)"])


class MenuEntry(BaseModel):
    id: str
    group: str
    title: str
    icon: str
    type: str
    target: str
    order: int


class MenuResponse(BaseModel):
    items: list[MenuEntry]


@app_router.get("", response_model=MenuResponse)
async def get_menu(
    lang: str = Query("en", pattern="^(en|mr)$"),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (await db.execute(select(MenuItem))).scalars().all()
    payments = await feature_flags.is_enabled(db, feature_flags.PAYMENTS, user.id)
    return MenuResponse(items=[app_menu.menu_entry(i, lang) for i in app_menu.visible_items(rows, payments)])


# ---------- admin ----------

class MenuItemIn(BaseModel):
    group: str = Field("help", min_length=1, max_length=30)
    title_en: str = Field(..., min_length=1, max_length=80)
    title_mr: Optional[str] = Field(None, max_length=80)
    icon: str = Field("info", min_length=1, max_length=40)
    type: str
    target: str
    sort_order: int = 0
    is_visible: bool = True


class MenuItemAdmin(MenuItemIn):
    id: str


def _admin(i: MenuItem) -> MenuItemAdmin:
    return MenuItemAdmin(id=str(i.id), group=i.group, title_en=i.title_en, title_mr=i.title_mr, icon=i.icon,
                         type=i.type, target=i.target, sort_order=i.sort_order, is_visible=i.is_visible)


def _fill(item: MenuItem, p: MenuItemIn) -> None:
    try:
        target = app_menu.check_target(p.type, p.target)
    except app_menu.MenuError as e:
        raise HTTPException(status_code=422, detail=str(e))
    item.group, item.title_en = p.group.strip(), p.title_en.strip()
    item.title_mr = (p.title_mr or "").strip() or None
    item.icon, item.type, item.target = p.icon.strip(), p.type, target
    item.sort_order, item.is_visible = p.sort_order, p.is_visible


async def _get(db: AsyncSession, item_id: str) -> MenuItem:
    try:
        item = await db.get(MenuItem, UUID(item_id))
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid menu item ID")
    if not item:
        raise HTTPException(status_code=404, detail="Menu item not found")
    return item


@admin_router.get("", response_model=list[MenuItemAdmin])
async def admin_list(admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    rows = (await db.execute(select(MenuItem).order_by(MenuItem.sort_order, MenuItem.title_en))).scalars().all()
    return [_admin(i) for i in rows]


@admin_router.post("", response_model=MenuItemAdmin, status_code=201)
async def admin_create(payload: MenuItemIn, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    item = MenuItem()
    _fill(item, payload)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return _admin(item)


@admin_router.put("/{item_id}", response_model=MenuItemAdmin)
async def admin_update(item_id: str, payload: MenuItemIn, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    item = await _get(db, item_id)
    _fill(item, payload)
    await db.commit()
    await db.refresh(item)
    return _admin(item)


@admin_router.delete("/{item_id}", status_code=204)
async def admin_delete(item_id: str, admin: Admin = Depends(require_full_admin), db: AsyncSession = Depends(get_db)):
    await db.delete(await _get(db, item_id))
    await db.commit()
