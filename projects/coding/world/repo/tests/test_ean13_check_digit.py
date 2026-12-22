import unittest

from stockroom import codes


class Ean13CheckDigit(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(codes.ean13_check_digit('016613186091'), 0)

    def test_other_inputs(self):
        self.assertEqual(codes.ean13_check_digit('366712768426'), 0)
        self.assertEqual(codes.ean13_check_digit('079244026859'), 0)

    def test_what_worked_before(self):
        self.assertEqual(codes.ean13_check_digit('400638133393'), 1)
