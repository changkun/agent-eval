import unittest
from datetime import date

from stockroom import dates


class BusinessDays(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(dates.business_days(date(2024, 5, 6), date(2024, 5, 10)), 5)

    def test_other_inputs(self):
        self.assertEqual(dates.business_days(date(2024, 5, 8), date(2024, 5, 8)), 1)
        self.assertEqual(dates.business_days(date(2024, 5, 3), date(2024, 5, 14)), 8)

    def test_what_worked_before(self):
        self.assertEqual(dates.business_days(date(2024, 5, 4), date(2024, 5, 5)), 0)
