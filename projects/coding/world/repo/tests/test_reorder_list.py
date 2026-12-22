import unittest

from stockroom import stock


class ReorderList(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(stock.reorder_list({'AB-12': 0, 'CD-7': 9}, 5), ['AB-12'])

    def test_other_inputs(self):
        self.assertEqual(stock.reorder_list({'X': 0, 'W': 0}, 1), ['W', 'X'])
        self.assertEqual(stock.reorder_list({'X': 3, 'W': 0, 'V': 8}, 4), ['W', 'X'])

    def test_what_worked_before(self):
        self.assertEqual(stock.reorder_list({'X': 4}, 4), [])
