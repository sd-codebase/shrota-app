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


class Images(unittest.TestCase):
    USER = "a" * 32
    OTHER = "b" * 32
    TOKEN = "c" * 32

    def test_sniff_by_content_not_name(self):
        self.assertEqual(s.sniff_image(b"\xff\xd8\xff\xe0rest"), "jpg")
        self.assertEqual(s.sniff_image(b"\x89PNG\r\n\x1a\nrest"), "png")
        self.assertEqual(s.sniff_image(b"RIFF\x00\x00\x00\x00WEBPVP8 "), "webp")

    def test_other_content_is_refused(self):
        for data in (b"", b"GIF89a....", b"<html><script>", b"%PDF-1.4", b"RIFF\x00\x00\x00\x00WAVEfmt ", b"MZ\x90\x00"):
            self.assertIsNone(s.sniff_image(data), data)

    def test_name_carries_the_owner(self):
        name = s.new_image_name(self.USER, self.TOKEN, "png")
        self.assertTrue(s.is_image_name(name))
        self.assertEqual(s.image_owner(name), self.USER)
        self.assertTrue(s.owns_image(name, self.USER))
        self.assertFalse(s.owns_image(name, self.OTHER))

    def test_bad_names_are_rejected(self):
        for bad in ("", "x.png", "../etc/passwd", f"{self.USER}_{self.TOKEN}.gif", f"{self.USER}_{self.TOKEN}.png/../x",
                    f"{self.USER}_{self.TOKEN}.PNG", f"{self.USER}-{self.TOKEN}.png", f"{self.USER}_{self.TOKEN}.png\n"):
            self.assertFalse(s.is_image_name(bad), bad)
            self.assertIsNone(s.image_owner(bad), bad)
            self.assertFalse(s.owns_image(bad, self.USER), bad)

    def test_media_types(self):
        self.assertEqual(s.image_media_type(s.new_image_name(self.USER, self.TOKEN, "jpg")), "image/jpeg")
        self.assertEqual(s.image_media_type(s.new_image_name(self.USER, self.TOKEN, "webp")), "image/webp")
