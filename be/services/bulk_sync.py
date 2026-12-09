"""
One-time "sync everything to Google Play" run for the admin Billing page.

Saving a plan or Prime book already syncs it, but only for items someone
edits. After moving to a new Play account everything has to be pushed once.
Items go one at a time (Play rate-limits catalogue writes) in the background;
progress is read from `state`.
"""
import asyncio
from datetime import datetime, timezone
from typing import Awaitable, Callable, Optional

state: dict = {
    "running": False, "started_at": None, "finished_at": None,
    "total": 0, "done": 0, "failed": 0, "last_error": None,
}
_lock = asyncio.Lock()


def is_running() -> bool:
    return _lock.locked()


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def run(
    plan_ids: list,
    book_ids: list,
    sync_plan: Callable[[object], Awaitable[None]],
    sync_book: Callable[[object], Awaitable[None]],
    check_failed: Callable[[str, object], Awaitable[Optional[str]]],
) -> None:
    """
    sync_plan / sync_book push one item and record the outcome on its row.
    check_failed(kind, id) returns the stored error text if that item ended
    in an error, else None. One failing item never stops the rest.
    """
    if _lock.locked():
        return
    async with _lock:
        state.update(running=True, started_at=_now(), finished_at=None,
                     total=len(plan_ids) + len(book_ids), done=0, failed=0, last_error=None)
        try:
            for kind, ids, push in (("plan", plan_ids, sync_plan), ("book", book_ids, sync_book)):
                for item_id in ids:
                    try:
                        await push(item_id)
                        error = await check_failed(kind, item_id)
                    except Exception as exc:  # defensive: the sync functions already catch
                        error = f"{type(exc).__name__}: {exc}"
                    state["done"] += 1
                    if error:
                        state["failed"] += 1
                        state["last_error"] = error
        finally:
            state.update(running=False, finished_at=_now())
