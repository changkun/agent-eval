import unittest

from stockroom import tables


class WriteRows(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(tables.write_rows([['AB-12', 'screw, 4 mm']]), 'AB-12,"screw, 4 mm"\n')

    def test_other_inputs(self):
        self.assertEqual(tables.write_rows([['5" pipe', 1]]), '"5"" pipe",1\n')
        self.assertEqual(tables.write_rows([['a, b'], ['c']]), '"a, b"\nc\n')

    def test_what_worked_before(self):
        self.assertEqual(tables.write_rows([['a', 2]]), 'a,2\n')
