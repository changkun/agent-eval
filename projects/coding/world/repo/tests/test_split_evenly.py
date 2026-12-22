import unittest

from stockroom import money


class SplitEvenly(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(money.split_evenly(100, 3), [34, 33, 33])

    def test_other_inputs(self):
        self.assertEqual(money.split_evenly(1001, 4), [251, 250, 250, 250])
        self.assertEqual(money.split_evenly(5, 7), [1, 1, 1, 1, 1, 0, 0])

    def test_what_worked_before(self):
        self.assertEqual(money.split_evenly(0, 2), [0, 0])
