import unittest

from stockroom import lists


class MergeRanges(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(lists.merge_ranges([(1, 10), (2, 3)]), [(1, 10)])

    def test_other_inputs(self):
        self.assertEqual(lists.merge_ranges([(5, 6), (4, 20), (30, 31)]), [(4, 20), (30, 31)])
        self.assertEqual(lists.merge_ranges([(1, 9), (2, 4), (3, 5)]), [(1, 9)])

    def test_what_worked_before(self):
        self.assertEqual(lists.merge_ranges([(1, 4), (3, 9)]), [(1, 9)])
