import unittest

from stockroom import text


class Truncate(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(text.truncate('hexagon bolt', 10), 'hexagon...')

    def test_other_inputs(self):
        self.assertEqual(text.truncate('stainless steel', 8), 'stain...')
        self.assertEqual(text.truncate('abcdef', 5), 'ab...')

    def test_what_worked_before(self):
        self.assertEqual(text.truncate('abcde', 5), 'abcde')
