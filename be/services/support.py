"""Rules for support tickets. Pure helpers: no database."""
import re
from typing import Optional

CATEGORIES = ("general", "payment", "playback", "account", "other")
MAX_SUBJECT = 150
MAX_BODY = 2000
# Stops one listener flooding support with tickets nobody has answered yet.
MAX_OPEN_TICKETS = 5


class SupportError(ValueError):
    pass


def clean_subject(subject: Optional[str]) -> str:
    subject = " ".join((subject or "").split())
    if not subject:
        raise SupportError("Please add a subject")
    if len(subject) > MAX_SUBJECT:
        raise SupportError(f"Subject is too long (max {MAX_SUBJECT} characters)")
    return subject


def clean_body(body: Optional[str]) -> str:
    body = (body or "").strip()
    if not body:
        raise SupportError("Please write a message")
    if len(body) > MAX_BODY:
        raise SupportError(f"Message is too long (max {MAX_BODY} characters)")
    return body


def clean_category(category: Optional[str]) -> str:
    category = (category or "general").strip().lower()
    if category not in CATEGORIES:
        raise SupportError("Unknown category")
    return category


def can_open_ticket(open_count: int) -> bool:
    return open_count < MAX_OPEN_TICKETS


def can_add_message(status: str) -> bool:
    """A closed ticket is finished: the listener opens a new one."""
    return status != "closed"


def status_after_user_message(status: str) -> str:
    return "open"


def status_after_admin_reply(status: str) -> str:
    if status == "closed":
        raise SupportError("This ticket is closed")
    return "answered"


def reply_notification(subject: str, body: str) -> dict:
    """The personal inbox entry a listener gets for a support reply (no push)."""
    snippet = body if len(body) <= 140 else body[:137].rstrip() + "..."
    return {"title": f"Support: {subject}"[:200], "body": snippet}


# --- Optional screenshot on a message ---

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_IMAGES_PER_USER = 20
# <user id hex>_<random hex>.<ext>: unguessable, and says who owns it.
# \Z, not $: $ would also accept a trailing newline.
IMAGE_NAME = re.compile(r"^([0-9a-f]{32})_[0-9a-f]{32}\.(jpg|png|webp)\Z")
IMAGE_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


def sniff_image(data: bytes) -> Optional[str]:
    """File type from the content itself (not the name or the claimed type): jpg, png, webp or None."""
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def new_image_name(user_hex: str, token_hex: str, ext: str) -> str:
    return f"{user_hex}_{token_hex}.{ext}"


def is_image_name(name: str) -> bool:
    return bool(IMAGE_NAME.match(name or ""))


def image_owner(name: str) -> Optional[str]:
    m = IMAGE_NAME.match(name or "")
    return m.group(1) if m else None


def owns_image(name: str, user_hex: str) -> bool:
    return image_owner(name) == user_hex


def image_media_type(name: str) -> str:
    return IMAGE_TYPES[name.rsplit(".", 1)[1]]
