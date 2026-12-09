import unittest
import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace as NS

from services import inbox

NOW = datetime(2026, 12, 9, tzinfo=timezone.utc)


class WindowStart(unittest.TestCase):
    def test_new_user_sees_nothing_from_before_they_joined(self):
        joined = NOW - timedelta(days=5)
        self.assertEqual(inbox.window_start(joined, NOW), joined)

    def test_old_user_is_limited_to_the_inbox_window(self):
        joined = NOW - timedelta(days=500)
        self.assertEqual(inbox.window_start(joined, NOW), NOW - timedelta(days=inbox.INBOX_DAYS))


    def test_naive_join_time_is_treated_as_utc(self):
        joined = (NOW - timedelta(days=5)).replace(tzinfo=None)
        self.assertEqual(inbox.window_start(joined, NOW), NOW - timedelta(days=5))


class Item(unittest.TestCase):
    def make(self, **kw):
        base = dict(id=uuid.uuid4(), title="T", body="B", image_url=None, book_id=None,
                    created_at=NOW, user_id=None)
        base.update(kw)
        return NS(**base)

    def test_broadcast_unread(self):
        d = inbox.inbox_item(self.make(), False)
        self.assertEqual((d["is_read"], d["personal"], d["book_id"]), (False, False, None))

    def test_personal_with_book_and_read(self):
        book = uuid.uuid4()
        d = inbox.inbox_item(self.make(user_id=uuid.uuid4(), book_id=book), True)
        self.assertEqual((d["is_read"], d["personal"], d["book_id"]), (True, True, str(book)))


if __name__ == "__main__":
    unittest.main()
