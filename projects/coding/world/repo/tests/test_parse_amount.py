import unittest
from decimal import Decimal

from stockroom import money


class ParseAmount(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(money.parse_amount('1,234,567.00'), Decimal('1234567.00'))

    def test_other_inputs(self):
        self.assertEqual(money.parse_amount('9,000,000'), Decimal('9000000'))
        self.assertEqual(money.parse_amount('1,000,000,000.5'), Decimal('1000000000.5'))

    def test_what_worked_before(self):
        self.assertEqual(money.parse_amount('1,234.50'), Decimal('1234.50'))
