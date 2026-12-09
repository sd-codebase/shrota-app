import unittest

from services import feature_flags as ff


class Registry(unittest.TestCase):
    def test_every_flag_has_a_name_and_description_for_the_admin_page(self):
        for key, meta in ff.FLAGS.items():
            self.assertTrue(meta["name"].strip(), key)
            self.assertTrue(meta["description"].strip(), key)

    def test_reviews_and_support_are_registered_next_to_payments(self):
        self.assertEqual(set(ff.FLAGS), {"payments", "reviews", "support"})
        self.assertEqual((ff.REVIEWS, ff.SUPPORT), ("reviews", "support"))


if __name__ == "__main__":
    unittest.main()
