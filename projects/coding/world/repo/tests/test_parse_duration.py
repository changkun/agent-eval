import unittest

from stockroom import dates


class ParseDuration(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(dates.parse_duration('2h'), 120)

    def test_other_inputs(self):
        self.assertEqual(dates.parse_duration('8h'), 480)

    def test_what_worked_before(self):
        self.assertEqual(dates.parse_duration('1h30m'), 90)
        with self.assertRaises(ValueError):
            dates.parse_duration('')
