import unittest

from services import reviews as r


class Rules(unittest.TestCase):
    def test_rating_must_be_whole_1_to_5(self):
        for ok in (1, 3, 5):
            self.assertEqual(r.check_rating(ok), ok)
        for bad in (0, 6, -1, 2.5, "4", True, None):
            with self.assertRaises(r.ReviewError):
                r.check_rating(bad)

    def test_text_is_trimmed_blank_means_none_and_long_is_rejected(self):
        self.assertEqual(r.clean_text("  great  "), "great")
        self.assertIsNone(r.clean_text("   "))
        self.assertIsNone(r.clean_text(None))
        self.assertEqual(len(r.clean_text("a" * r.MAX_TEXT)), r.MAX_TEXT)
        with self.assertRaises(r.ReviewError):
            r.clean_text("a" * (r.MAX_TEXT + 1))

    def test_must_have_listened_before_rating(self):
        self.assertFalse(r.can_review(0))
        self.assertFalse(r.can_review(r.MIN_LISTENED_SECONDS - 1))
        self.assertTrue(r.can_review(r.MIN_LISTENED_SECONDS))

    def test_only_first_name_is_shown(self):
        self.assertEqual(r.display_name("Asha Patil"), "Asha")
        self.assertEqual(r.display_name("  Ravi "), "Ravi")
        self.assertEqual(r.display_name(""), "Listener")
        self.assertEqual(r.display_name(None), "Listener")


class Summary(unittest.TestCase):
    def test_empty(self):
        s = r.summarise([])
        self.assertEqual((s["average"], s["count"]), (None, 0))
        self.assertEqual(set(s["distribution"].values()), {0})

    def test_average_rounds_to_one_decimal_and_counts_each_star(self):
        s = r.summarise([5, 4, 4, 1])
        self.assertEqual((s["average"], s["count"]), (3.5, 4))
        self.assertEqual(s["distribution"], {"1": 1, "2": 0, "3": 0, "4": 2, "5": 1})


if __name__ == "__main__":
    unittest.main()
