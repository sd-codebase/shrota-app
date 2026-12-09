"""Run with: python -m unittest discover -s tests  (from the be/ folder). No Play credentials needed."""
import unittest
from unittest.mock import AsyncMock, patch

from services import google_play, play_status
from services.google_play import GooglePlayError, GooglePlayNotConfigured

PLANS = [{"name": "12 months", "play_product_id": "plan_aaa", "sell": True},
         {"name": "Old plan", "play_product_id": "plan_old", "sell": False}]
BOOKS = [{"name": "Udyoginama", "play_product_id": "book_111", "sell": True},
         {"name": "Draft book", "play_product_id": "book_222", "sell": False}]
ACCOUNT = {"email": "svc@proj.iam.gserviceaccount.com", "project_id": "proj"}


def statuses(result):
    return {c["key"]: c["status"] for c in result["checks"]}


def patch_play(**overrides):
    base = dict(
        service_account_info=lambda: ACCOUNT,
        verify_access_token=AsyncMock(return_value=None),
        list_subscription_ids=AsyncMock(return_value=["plan_aaa"]),
        list_book_product_ids=AsyncMock(return_value=["book_111"]),
        probe_orders_permission=AsyncMock(return_value=None),
    )
    base.update(overrides)
    return [patch.object(google_play, name, value) for name, value in base.items()]


async def run(**overrides):
    patches = patch_play(**overrides)
    for p in patches:
        p.start()
    try:
        return await play_status.run_checks(PLANS, BOOKS, {"plans": {}, "books": {}}, None)
    finally:
        for p in patches:
            p.stop()


class CompareCatalogue(unittest.TestCase):
    def test_only_items_on_sale_must_exist_in_play(self):
        diff = play_status.compare_catalogue(PLANS, BOOKS, ["plan_aaa"], ["book_111"])
        self.assertEqual(diff["missing_in_play"], [])

    def test_reports_missing_and_unknown(self):
        diff = play_status.compare_catalogue(PLANS, BOOKS, [], ["book_999"])
        self.assertEqual({m["product_id"] for m in diff["missing_in_play"]}, {"plan_aaa", "book_111"})
        self.assertEqual(diff["in_play_not_in_admin"], ["book_999"])


class RunChecks(unittest.IsolatedAsyncioTestCase):
    async def test_everything_ok_apart_from_notifications_not_yet_received(self):
        result = await run()
        s = statuses(result)
        for key in ("service_account", "token", "app_access", "orders", "catalogue"):
            self.assertEqual(s[key], "ok", key)
        self.assertNotIn("fail", s.values())
        self.assertTrue(result["ready"])
        self.assertEqual(result["service_account_email"], ACCOUNT["email"])

    async def test_missing_file_fails_and_skips_the_rest(self):
        def missing():
            raise GooglePlayNotConfigured("not found")
        result = await run(service_account_info=missing)
        s = statuses(result)
        self.assertEqual(s["service_account"], "fail")
        for key in ("token", "app_access", "orders", "catalogue"):
            self.assertEqual(s[key], "skipped", key)
        self.assertFalse(result["ready"])

    async def test_no_permission_gives_a_hint(self):
        result = await run(list_subscription_ids=AsyncMock(side_effect=GooglePlayError(403, "forbidden")))
        check = next(c for c in result["checks"] if c["key"] == "app_access")
        self.assertEqual(check["status"], "fail")
        self.assertIn("Users and permissions", check["hint"])
        self.assertEqual(statuses(result)["orders"], "skipped")

    async def test_unknown_package_gives_a_hint(self):
        result = await run(list_subscription_ids=AsyncMock(side_effect=GooglePlayError(404, "not found")))
        check = next(c for c in result["checks"] if c["key"] == "app_access")
        self.assertIn("package", check["hint"])

    async def test_missing_products_is_a_warning_not_a_failure(self):
        result = await run(list_subscription_ids=AsyncMock(return_value=[]), list_book_product_ids=AsyncMock(return_value=[]))
        self.assertEqual(statuses(result)["catalogue"], "warn")
        self.assertTrue(result["ready"])
        self.assertEqual(len(result["catalogue"]["missing_in_play"]), 2)

    async def test_orders_permission_missing_fails(self):
        result = await run(probe_orders_permission=AsyncMock(side_effect=GooglePlayError(403, "no")))
        self.assertEqual(statuses(result)["orders"], "fail")
        self.assertFalse(result["ready"])


class Probe(unittest.IsolatedAsyncioTestCase):
    async def test_unknown_token_means_permission_ok(self):
        for code in (400, 404):
            with patch.object(google_play, "_request", AsyncMock(side_effect=GooglePlayError(code, "x"))):
                await google_play.probe_orders_permission()

    async def test_forbidden_is_raised(self):
        with patch.object(google_play, "_request", AsyncMock(side_effect=GooglePlayError(403, "x"))):
            with self.assertRaises(GooglePlayError):
                await google_play.probe_orders_permission()


if __name__ == "__main__":
    unittest.main()
