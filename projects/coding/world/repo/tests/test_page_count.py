import unittest

from stockroom import lists


class PageCount(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(lists.page_count(20, 10), 2)

    def test_other_inputs(self):
        self.assertEqual(lists.page_count(0, 10), 0)
        self.assertEqual(lists.page_count(50, 25), 2)

    def test_what_worked_before(self):
        self.assertEqual(lists.page_count(21, 10), 3)
