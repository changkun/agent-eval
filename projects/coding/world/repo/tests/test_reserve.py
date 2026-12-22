import unittest

from stockroom import stock


class Reserve(unittest.TestCase):
    def test_example_from_the_issue(self):
        with self.assertRaises(ValueError):
            stock.reserve({'AB-12': 5}, 'AB-12', -2)

    def test_other_inputs(self):
        with self.assertRaises(ValueError):
            stock.reserve({'AB-12': 5}, 'AB-12', 0)
        with self.assertRaises(ValueError):
            stock.reserve({'CD-7': 0}, 'CD-7', -1)

    def test_what_worked_before(self):
        self.assertEqual(stock.reserve({'AB-12': 5, 'CD-7': 1}, 'AB-12', 5), {'AB-12': 0, 'CD-7': 1})
