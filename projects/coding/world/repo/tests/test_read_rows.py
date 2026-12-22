import unittest

from stockroom import tables


class ReadRows(unittest.TestCase):
    def test_example_from_the_issue(self):
        self.assertEqual(tables.read_rows('AB-12,"screw, 4 mm"\n'), [['AB-12', 'screw, 4 mm']])

    def test_other_inputs(self):
        self.assertEqual(tables.read_rows('a,"b, c","d, e"\n'), [['a', 'b, c', 'd, e']])
        self.assertEqual(tables.read_rows('"5"" pipe",1\n'), [['5" pipe', '1']])

    def test_what_worked_before(self):
        self.assertEqual(tables.read_rows('a,,b\n'), [['a', '', 'b']])
