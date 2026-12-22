import unittest

from stockroom import codes


class NormalizeSku(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(codes.normalize_sku(' ab_12'), 'AB-12')

    def test_other_inputs(self):
        self.assertEqual(codes.normalize_sku('cd - 7'), 'CD-7')
        self.assertEqual(codes.normalize_sku('EF_300 '), 'EF-300')

    def test_what_worked_before(self):
        self.assertEqual(codes.normalize_sku('gh-1'), 'GH-1')
