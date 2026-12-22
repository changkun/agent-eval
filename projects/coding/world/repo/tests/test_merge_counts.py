import unittest

from stockroom import stock


class MergeCounts(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(stock.merge_counts({'AB-12': 1}, {'CD-7': 4}), {'AB-12': 1, 'CD-7': 4})

    def test_other_inputs(self):
        self.assertEqual(stock.merge_counts({}, {'EF-300': 2}), {'EF-300': 2})
        self.assertEqual(stock.merge_counts({'A': 1, 'B': 2}, {'B': 3, 'C': 4}), {'A': 1, 'B': 5, 'C': 4})

    def test_what_worked_before(self):
        self.assertEqual(stock.merge_counts({'A': 1}, {'A': 1}), {'A': 2})
