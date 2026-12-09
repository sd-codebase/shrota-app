import unittest

from services import support as s


class Cleaning(unittest.TestCase):
    def test_subject(self):
        self.assertEqual(s.clean_subject("  Cannot   play \n book "), "Cannot play book")
        for bad in ("", "   ", None, "a" * (s.MAX_SUBJECT + 1)):
            with self.assertRaises(s.SupportError):
                s.clean_subject(bad)

    def test_body(self):
        self.assertEqual(s.clean_body("  hi "), "hi")
        for bad in ("", " \n ", None, "a" * (s.MAX_BODY + 1)):
            with self.assertRaises(s.SupportError):
                s.clean_body(bad)
        self.assertEqual(len(s.clean_body("a" * s.MAX_BODY)), s.MAX_BODY)

    def test_category(self):
        self.assertEqual(s.clean_category(None), "general")
        self.assertEqual(s.clean_category(" Payment "), "payment")
        with self.assertRaises(s.SupportError):
            s.clean_category("sales")


class Lifecycle(unittest.TestCase):
    def test_open_ticket_limit(self):
        self.assertTrue(s.can_open_ticket(s.MAX_OPEN_TICKETS - 1))
        self.assertFalse(s.can_open_ticket(s.MAX_OPEN_TICKETS))

    def test_closed_tickets_take_no_more_messages(self):
        self.assertTrue(s.can_add_message("open"))
        self.assertTrue(s.can_add_message("answered"))
        self.assertFalse(s.can_add_message("closed"))

    def test_listener_message_waits_for_support_and_reply_waits_for_listener(self):
        self.assertEqual(s.status_after_user_message("answered"), "open")
        self.assertEqual(s.status_after_admin_reply("open"), "answered")
        self.assertEqual(s.status_after_admin_reply("answered"), "answered")
        with self.assertRaises(s.SupportError):
            s.status_after_admin_reply("closed")

    def test_reply_notification_is_short_and_titled(self):
        n = s.reply_notification("Billing", "x" * 500)
        self.assertEqual(n["title"], "Support: Billing")
        self.assertLessEqual(len(n["body"]), 140)
        self.assertTrue(n["body"].endswith("..."))
        self.assertEqual(s.reply_notification("A", "short")["body"], "short")


if __name__ == "__main__":
    unittest.main()
