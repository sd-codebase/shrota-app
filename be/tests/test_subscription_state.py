import unittest
import uuid
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace as NS

from services import subscription_state as ss

NOW = datetime(2026, 12, 9, 12, 0, tzinfo=timezone.utc)
DAY = timedelta(days=1)


def sub(status, expires_in_days=10, started_days_ago=20, auto=True, title="Monthly", kind="subscription"):
    return NS(id=uuid.uuid4(), status=status, expires_at=NOW + expires_in_days * DAY if expires_in_days is not None else None,
              purchased_at=NOW - started_days_ago * DAY, created_at=NOW - started_days_ago * DAY,
              auto_renewing=auto, item_title=title, product_id="plan_x_2", kind=kind,
              book_id=None, list_price=29, order_id="GPA.1", is_test=False)


class DeriveState(unittest.TestCase):
    def test_none_when_never_subscribed(self):
        self.assertEqual(ss.derive_state(None, NOW), "none")

    def test_each_play_status_maps_to_a_state(self):
        expected = {"active": "active", "grace_period": "grace_period", "canceled": "canceled",
                    "on_hold": "on_hold", "paused": "paused", "pending": "pending",
                    "expired": "expired", "revoked": "expired", "refunded": "expired"}
        for status, state in expected.items():
            self.assertEqual(ss.derive_state(sub(status), NOW), state, status)

    def test_entitled_status_with_a_finished_period_is_expired(self):
        for status in ("active", "grace_period", "canceled"):
            self.assertEqual(ss.derive_state(sub(status, expires_in_days=-1), NOW), "expired", status)
        self.assertEqual(ss.derive_state(sub("active", expires_in_days=None), NOW), "expired")

    def test_unknown_status_is_treated_as_no_access(self):
        self.assertEqual(ss.derive_state(sub("something_new"), NOW), "expired")


class Describe(unittest.TestCase):
    def test_active_has_access_until_expiry_and_cannot_resubscribe(self):
        d = ss.describe(sub("active"), NOW)
        self.assertTrue(d["has_access"])
        self.assertEqual(d["access_until"], NOW + 10 * DAY)
        self.assertFalse(d["can_resubscribe"])
        self.assertTrue(d["manage_in_play"])

    def test_grace_period_keeps_access(self):
        d = ss.describe(sub("grace_period", expires_in_days=3), NOW)
        self.assertEqual((d["state"], d["has_access"]), ("grace_period", True))

    def test_on_hold_has_no_access_and_is_fixed_in_play_not_by_buying_again(self):
        d = ss.describe(sub("on_hold"), NOW)
        self.assertEqual((d["has_access"], d["access_until"], d["can_resubscribe"], d["manage_in_play"]),
                         (False, None, False, True))

    def test_canceled_keeps_access_to_the_paid_date_and_is_not_renewing(self):
        d = ss.describe(sub("canceled", expires_in_days=5, auto=False), NOW)
        self.assertEqual((d["state"], d["has_access"], d["auto_renewing"]), ("canceled", True, False))
        self.assertEqual(d["access_until"], NOW + 5 * DAY)

    def test_expired_and_none_can_resubscribe(self):
        self.assertTrue(ss.describe(sub("expired"), NOW)["can_resubscribe"])
        none = ss.describe(None, NOW)
        self.assertEqual((none["state"], none["has_access"], none["can_resubscribe"], none["manage_in_play"]),
                         ("none", False, True, False))

    def test_is_active_style_access_matches_the_old_rule(self):
        # Same rule as payment_service.get_active_subscription: entitled status AND expires in the future.
        for status in ("active", "grace_period", "canceled"):
            self.assertTrue(ss.describe(sub(status), NOW)["has_access"])
            self.assertFalse(ss.describe(sub(status, expires_in_days=-1), NOW)["has_access"])
        for status in ("on_hold", "paused", "expired", "refunded", "revoked", "pending"):
            self.assertFalse(ss.describe(sub(status), NOW)["has_access"])


class PickCurrent(unittest.TestCase):
    def test_empty(self):
        self.assertIsNone(ss.pick_current([], NOW))

    def test_prefers_the_entitled_one_that_lasts_longest(self):
        old_expired = sub("expired", started_days_ago=200)
        short = sub("canceled", expires_in_days=2)
        long = sub("active", expires_in_days=25)
        self.assertIs(ss.pick_current([old_expired, short, long], NOW), long)

    def test_resubscribe_after_cancel_shows_the_new_active_one(self):
        cancelled_old = sub("canceled", expires_in_days=-5, started_days_ago=60)
        new_active = sub("active", expires_in_days=30, started_days_ago=1)
        self.assertEqual(ss.derive_state(ss.pick_current([cancelled_old, new_active], NOW), NOW), "active")

    def test_without_access_the_most_recent_one_describes_the_listener(self):
        older = sub("expired", started_days_ago=100)
        newer = sub("on_hold", started_days_ago=10)
        self.assertIs(ss.pick_current([older, newer], NOW), newer)

    def test_stale_entitled_row_does_not_beat_a_live_one(self):
        stale = sub("active", expires_in_days=-2, started_days_ago=40)
        live = sub("grace_period", expires_in_days=2, started_days_ago=5)
        self.assertIs(ss.pick_current([stale, live], NOW), live)


class History(unittest.TestCase):
    def test_subscription_line_shows_expiry_and_book_line_does_not(self):
        s = ss.history_item(sub("active"))
        self.assertEqual((s["kind"], s["title"], s["price"]), ("subscription", "Monthly", 29))
        self.assertEqual(s["expires_at"], NOW + 10 * DAY)
        book = sub("purchased", kind="book")
        book.book_id = uuid.uuid4()
        b = ss.history_item(book)
        self.assertIsNone(b["expires_at"])
        self.assertEqual(b["book_id"], str(book.book_id))

    def test_missing_purchase_date_falls_back_to_created_at(self):
        row = sub("purchased", kind="book")
        row.purchased_at = None
        self.assertEqual(ss.history_item(row)["purchased_at"], row.created_at)


if __name__ == "__main__":
    unittest.main()
