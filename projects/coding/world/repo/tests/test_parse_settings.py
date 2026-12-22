import unittest

from stockroom import tables


class ParseSettings(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(tables.parse_settings('feed = https://prices.example/?shop=7'), {'feed': 'https://prices.example/?shop=7'})

    def test_other_inputs(self):
        self.assertEqual(tables.parse_settings('key = abc=='), {'key': 'abc=='})
        self.assertEqual(tables.parse_settings('a = 1\nfilter = size=4'), {'a': '1', 'filter': 'size=4'})

    def test_what_worked_before(self):
        self.assertEqual(tables.parse_settings('# x = 1\n\nempty ='), {'empty': ''})
