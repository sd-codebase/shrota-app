import unittest
import uuid
from datetime import datetime
from types import SimpleNamespace as NS

from services import home_feed


def book(title="B", published=True, deleted=False, adult=False, access="prime_only", price=99):
    return NS(id=uuid.uuid4(), title=title, thumbnail="t.jpg", total_duration=3600,
              is_published=published, is_deleted=deleted, is_adult=adult,
              access_type=access, prime_price=price,
              authors=[NS(name="Author")], genres=[NS(name="Fiction")], language=NS(name="Marathi"))


def genre(name, adult=False):
    return NS(id=uuid.uuid4(), name=name, is_adult=adult)


class Visibility(unittest.TestCase):
    def test_unpublished_and_deleted_are_hidden(self):
        self.assertFalse(home_feed.is_visible(book(published=False), True))
        self.assertFalse(home_feed.is_visible(book(deleted=True), True))
        self.assertFalse(home_feed.is_visible(None, True))

    def test_adult_books_only_for_adults(self):
        adult_book = book(adult=True)
        self.assertFalse(home_feed.is_visible(adult_book, False))
        self.assertTrue(home_feed.is_visible(adult_book, True))

    def test_unique_visible_dedupes_filters_and_limits(self):
        a, b, c = book("a"), book("b", published=False), book("c")
        out = home_feed.unique_visible([a, a, b, None, c], False, 10)
        self.assertEqual([x.title for x in out], ["a", "c"])
        self.assertEqual(len(home_feed.unique_visible([book(), book(), book()], False, 2)), 2)


class Cards(unittest.TestCase):
    def test_payments_off_reports_free_with_no_price(self):
        card = home_feed.book_card(book(access="prime_only", price=99), payments_enabled=False)
        self.assertEqual(card["access_type"], "free")
        self.assertIsNone(card["prime_price"])

    def test_payments_on_keeps_access_and_price(self):
        card = home_feed.book_card(book(access="prime_only", price=99), payments_enabled=True)
        self.assertEqual((card["access_type"], card["prime_price"]), ("prime_only", 99))

    def test_card_has_no_chapters_and_carries_names(self):
        card = home_feed.book_card(book(), True)
        self.assertNotIn("chapters", card)
        self.assertEqual(card["author_names"], ["Author"])
        self.assertEqual(card["language_name"], "Marathi")

    def test_continue_card_carries_progress(self):
        p = NS(current_chapter_index=2, current_position=41.5, progress_percentage=33.0,
               last_played_at=datetime(2026, 12, 9))
        c = home_feed.continue_card(p, book(), False)
        self.assertEqual((c["current_chapter_index"], c["progress_percentage"]), (2, 33.0))
        self.assertEqual(c["book"]["access_type"], "free")


class GenreOrder(unittest.TestCase):
    def test_preferred_first_then_by_popularity(self):
        a, b, c, d = genre("A"), genre("B"), genre("C"), genre("D")
        counts = {a.id: 1, b.id: 9, c.id: 5, d.id: 7}
        out = home_feed.order_genres([c.id], [a, b, c, d], counts, True, 10)
        self.assertEqual([g.name for g in out], ["C", "B", "D", "A"])

    def test_empty_adult_and_limit(self):
        a, b, adult = genre("A"), genre("Empty"), genre("Adult", adult=True)
        counts = {a.id: 3, adult.id: 8}
        self.assertEqual([g.name for g in home_feed.order_genres([], [a, b, adult], counts, False, 10)], ["A"])
        self.assertEqual([g.name for g in home_feed.order_genres([], [a, b, adult], counts, True, 10)], ["Adult", "A"])
        self.assertEqual(len(home_feed.order_genres([], [a, adult], counts, True, 1)), 1)

    def test_preferred_genre_without_books_is_skipped(self):
        a, empty = genre("A"), genre("Empty")
        out = home_feed.order_genres([empty.id], [a, empty], {a.id: 2}, True, 10)
        self.assertEqual([g.name for g in out], ["A"])


if __name__ == "__main__":
    unittest.main()
