"""What has always worked."""
import unittest
from datetime import date
from decimal import Decimal

from stockroom import codes, dates, lists, money, stock, tables, text


class Basics(unittest.TestCase):
    def test_dates(self):
        self.assertEqual(dates.parse_date("2024-02-29"), date(2024, 2, 29))
        self.assertEqual(dates.quarter(date(2024, 1, 15)), 1)
        self.assertEqual(dates.parse_duration("45m"), 45)

    def test_money(self):
        self.assertEqual(money.parse_amount("12.50"), Decimal("12.50"))
        self.assertEqual(money.split_evenly(900, 3), [300, 300, 300])
        self.assertEqual(money.with_tax(Decimal("100.00"), 19), Decimal("119.00"))

    def test_stock(self):
        self.assertEqual(stock.reserve({"AB-12": 5}, "AB-12", 2), {"AB-12": 3})
        with self.assertRaises(ValueError):
            stock.reserve({"AB-12": 5}, "AB-12", 6)

    def test_codes(self):
        self.assertEqual(codes.normalize_sku("ab-12"), "AB-12")
        self.assertEqual(codes.compare_versions("1.2", "1.3"), -1)

    def test_tables(self):
        self.assertEqual(tables.read_rows("a,b\n1,2\n"), [["a", "b"], ["1", "2"]])
        self.assertEqual(tables.parse_settings("# comment\nname = main\n"), {"name": "main"})

    def test_text(self):
        self.assertEqual(text.truncate("bolt", 10), "bolt")
        self.assertEqual(text.slug("Red Paint"), "red-paint")

    def test_a_page_after_the_last_one_is_empty(self):
        self.assertEqual(lists.paginate([1, 2, 3], 1, 2), [1, 2])
        self.assertEqual(lists.paginate([1, 2, 3], 9, 2), [])
