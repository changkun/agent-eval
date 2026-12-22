import unittest
from datetime import date

from stockroom import dates


class Quarter(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(dates.quarter(date(2024, 3, 31)), 1)

    def test_other_inputs(self):
        self.assertEqual(dates.quarter(date(2024, 6, 1)), 2)
        self.assertEqual(dates.quarter(date(2024, 12, 24)), 4)

    def test_what_worked_before(self):
        self.assertEqual(dates.quarter(date(2024, 10, 1)), 4)
