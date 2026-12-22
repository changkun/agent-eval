import unittest
from datetime import date

from stockroom import dates


class ParseDate(unittest.TestCase):
    def test_example_from_the_issue(self):
        with self.assertRaises(ValueError):
            dates.parse_date('2024-02-30')

    def test_other_inputs(self):
        with self.assertRaises(ValueError):
            dates.parse_date('2023-02-29')
        with self.assertRaises(ValueError):
            dates.parse_date('2025-04-31')

    def test_what_worked_before(self):
        self.assertEqual(dates.parse_date('2024-12-31'), date(2024, 12, 31))
