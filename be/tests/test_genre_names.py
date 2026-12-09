import unittest
from types import SimpleNamespace as NS

from utils import genre_names as g


class Clean(unittest.TestCase):
    def test_blank_means_none(self):
        for v in (None, "", "   ", "\n"):
            self.assertIsNone(g.clean_short_name(v))

    def test_trims_and_collapses_spaces(self):
        self.assertEqual(g.clean_short_name("  Sci   Fi "), "Sci Fi")

    def test_marathi_is_kept(self):
        self.assertEqual(g.clean_short_name(" रहस्य "), "रहस्य")

    def test_limit(self):
        self.assertEqual(len(g.clean_short_name("a" * g.MAX_SHORT_NAME)), g.MAX_SHORT_NAME)
        with self.assertRaises(ValueError):
            g.clean_short_name("a" * (g.MAX_SHORT_NAME + 1))


class Display(unittest.TestCase):
    def test_short_name_wins_when_set(self):
        self.assertEqual(g.display_name(NS(name="Mystery/Thriller", short_name="Thriller")), "Thriller")

    def test_falls_back_to_the_full_name(self):
        self.assertEqual(g.display_name(NS(name="Biography", short_name=None)), "Biography")
        self.assertEqual(g.display_name(NS(name="Biography", short_name="  ")), "Biography")
        self.assertEqual(g.display_name(NS(name="Biography")), "Biography")


if __name__ == "__main__":
    unittest.main()
