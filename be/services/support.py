"""Rules for support tickets. Pure helpers: no database."""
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
