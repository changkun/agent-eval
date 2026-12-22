import unittest

from stockroom import codes


class CompareVersions(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(codes.compare_versions('1.10', '1.9'), 1)

    def test_other_inputs(self):
        self.assertEqual(codes.compare_versions('2.0', '10.0'), -1)
        self.assertEqual(codes.compare_versions('1.2.12', '1.2.3'), 1)

    def test_what_worked_before(self):
        self.assertEqual(codes.compare_versions('3.1', '3.1'), 0)
