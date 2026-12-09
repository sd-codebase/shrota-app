import unittest
import uuid

from utils import play_ids


class PlayIds(unittest.TestCase):
    def setUp(self):
        self.id = uuid.UUID("5e94d7cc-b41f-47cf-9c4f-435907afff99")

    def test_current_ids_carry_the_generation_suffix_and_fit_playes_limit(self):
        self.assertEqual(play_ids.book_product_id(self.id), "book_5e94d7ccb41f47cf9c4f435907afff99_2")
        self.assertEqual(play_ids.plan_product_id(self.id), "plan_5e94d7ccb41f47cf9c4f435907afff99_2")
        self.assertLessEqual(len(play_ids.book_product_id(self.id)), 40)

    def test_round_trip(self):
        self.assertEqual(play_ids.parse_product_id(play_ids.book_product_id(self.id)), ("book", self.id))
        self.assertEqual(play_ids.parse_product_id(play_ids.plan_product_id(self.id)), ("subscription", self.id))

    def test_old_generation_ids_still_parse(self):
        self.assertEqual(play_ids.parse_product_id("book_5e94d7ccb41f47cf9c4f435907afff99"), ("book", self.id))
        self.assertFalse(play_ids.is_current("book_5e94d7ccb41f47cf9c4f435907afff99"))
        self.assertTrue(play_ids.is_current(play_ids.book_product_id(self.id)))

    def test_garbage_is_unknown(self):
        for bad in (None, "", "book_", "book_zzz", "song_5e94d7ccb41f47cf9c4f435907afff99_2",
                    "book_5e94d7ccb41f47cf9c4f435907afff99_x"):
            self.assertEqual(play_ids.parse_product_id(bad), ("unknown", None), bad)


if __name__ == "__main__":
    unittest.main()
