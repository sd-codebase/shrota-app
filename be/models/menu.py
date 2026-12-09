import uuid
from typing import Optional

from sqlalchemy import Boolean, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from models.base import Base, TimestampMixin


class MenuItem(Base, TimestampMixin):
    """A row in the app's Profile menu. Managed from admin, read by the app."""
    __tablename__ = "menu_items"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    # Section of the menu the row sits in, e.g. "help".
    group: Mapped[str] = mapped_column(String(30), nullable=False, default="help")
    title_en: Mapped[str] = mapped_column(String(80), nullable=False)
    title_mr: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    icon: Mapped[str] = mapped_column(String(40), nullable=False, default="info")
    # page (website /in-app/<slug> in a WebView) | screen (built-in app screen) | external (https link, opens outside)
    type: Mapped[str] = mapped_column(String(10), nullable=False)
    # page: slug, screen: screen name, external: https URL
    target: Mapped[str] = mapped_column(String(300), nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_visible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
