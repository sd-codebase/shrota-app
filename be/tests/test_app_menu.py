import unittest
import uuid
from types import SimpleNamespace as NS

from services import app_menu as m


def item(**kw):
    base = dict(id=uuid.uuid4(), group="help", title_en="Privacy", title_mr="गोपनीयता", icon="shield",
                type="page", target="privacy", sort_order=0, is_visible=True)
    base.update(kw)
    return NS(**base)


class Targets(unittest.TestCase):
    def test_page_needs_a_clean_slug(self):
        self.assertEqual(m.check_target("page", " cookie-policy "), "cookie-policy")
        for bad in ("", "Privacy", "a--b", "-a", "a b", "a/b", "../etc", "x" * 101):
            with self.assertRaises(m.MenuError, msg=bad):
                m.check_target("page", bad)

    def test_screen_must_be_a_known_one(self):
        self.assertEqual(m.check_target("screen", "support"), "support")
        with self.assertRaises(m.MenuError):
            m.check_target("screen", "admin")

    def test_external_must_be_plain_https(self):
        self.assertEqual(m.check_target("external", "https://shrota.in/help?x=1"), "https://shrota.in/help?x=1")
        for bad in ("http://shrota.in", "mailto:a@b.com", "tel:123", "javascript:alert(1)", "https://",
                    "https://user:pw@shrota.in", "https://a@evil.com/x", "https://shrota.in/a b",
                    "intent://x", "", "shrota.in"):
            with self.assertRaises(m.MenuError, msg=bad):
                m.check_target("external", bad)

    def test_unknown_type(self):
        with self.assertRaises(m.MenuError):
            m.check_target("html", "x")


class Listing(unittest.TestCase):
    def test_title_language_with_fallback(self):
        i = item()
        self.assertEqual(m.title_for(i, "mr"), "गोपनीयता")
        self.assertEqual(m.title_for(i, "en"), "Privacy")
        self.assertEqual(m.title_for(item(title_mr=None), "mr"), "Privacy")
        self.assertEqual(m.title_for(item(title_mr="  "), "mr"), "Privacy")

    def test_hidden_items_are_dropped_and_order_is_respected(self):
        a, b, c = item(title_en="B", sort_order=20), item(title_en="A", sort_order=10), item(title_en="C", is_visible=False)
        self.assertEqual([i.title_en for i in m.visible_items([a, b, c], True)], ["A", "B"])

    def test_subscription_screen_hidden_while_payments_are_off(self):
        sub = item(type="screen", target="subscription")
        hist = item(type="screen", target="purchase_history")
        self.assertEqual(m.visible_items([sub, hist], False), [hist])
        self.assertEqual(len(m.visible_items([sub, hist], True)), 2)

    def test_entry_shape(self):
        e = m.menu_entry(item(sort_order=30), "en")
        self.assertEqual((e["title"], e["type"], e["target"], e["order"]), ("Privacy", "page", "privacy", 30))


if __name__ == "__main__":
    unittest.main()
