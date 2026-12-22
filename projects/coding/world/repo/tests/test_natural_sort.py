import unittest

from stockroom import lists


class NaturalSort(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(lists.natural_sort(['shelf 10', 'shelf 2']), ['shelf 2', 'shelf 10'])

    def test_other_inputs(self):
        self.assertEqual(lists.natural_sort(['A100', 'A20', 'A3']), ['A3', 'A20', 'A100'])
        self.assertEqual(lists.natural_sort(['row 2 box 11', 'row 2 box 3', 'row 1']), ['row 1', 'row 2 box 3', 'row 2 box 11'])

    def test_what_worked_before(self):
        self.assertEqual(lists.natural_sort(['b', 'a']), ['a', 'b'])
