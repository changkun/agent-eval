import unittest
from decimal import Decimal

from stockroom import money


class WithTax(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(money.with_tax(Decimal('2.50'), 5), Decimal('2.63'))

    def test_other_inputs(self):
        self.assertEqual(money.with_tax(Decimal('0.30'), 15), Decimal('0.35'))
        self.assertEqual(money.with_tax(Decimal('4.10'), 5), Decimal('4.31'))

    def test_what_worked_before(self):
        self.assertEqual(money.with_tax(Decimal('1.00'), 19), Decimal('1.19'))
