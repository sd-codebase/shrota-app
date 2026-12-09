"""Rules for the app menu. Pure helpers: no database."""
import re
from typing import Any, Optional
from urllib.parse import urlparse

TYPES = ("page", "screen", "external")
# Built-in app screens a menu row may open.
SCREENS = ("subscription", "purchase_history", "notifications", "support", "settings")
# Hidden while the `payments` feature flag is off.
PAYMENT_SCREENS = ("subscription",)
LANGUAGES = ("en", "mr")
_SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class MenuError(ValueError):
    pass


def check_target(type_: str, target: Optional[str]) -> str:
    target = (target or "").strip()
    if type_ not in TYPES:
        raise MenuError("Type must be page, screen or external")
    if type_ == "page":
        if not _SLUG.match(target) or len(target) > 100:
            raise MenuError("A page needs a slug: a-z, 0-9 and single hyphens")
    elif type_ == "screen":
        if target not in SCREENS:
            raise MenuError("Unknown screen")
    else:
        # https only, a real host, no embedded credentials, no whitespace.
        parsed = urlparse(target)
        if (parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password
                or re.search(r"\s", target) or len(target) > 300):
            raise MenuError("An external link must be a full https:// address")
    return target


def title_for(item: Any, lang: str) -> str:
    """Marathi title when asked for and present, otherwise English."""
    if lang == "mr" and (item.title_mr or "").strip():
        return item.title_mr.strip()
    return item.title_en


def visible_items(items, payments_enabled: bool) -> list:
    """Items the listener sees, in menu order."""
    out = [
        i for i in items
        if i.is_visible and (payments_enabled or not (i.type == "screen" and i.target in PAYMENT_SCREENS))
    ]
    return sorted(out, key=lambda i: (i.sort_order, i.title_en))


def menu_entry(item: Any, lang: str) -> dict:
    return {
        "id": str(item.id),
        "group": item.group,
        "title": title_for(item, lang),
        "icon": item.icon,
        "type": item.type,
        "target": item.target,
        "order": item.sort_order,
    }
