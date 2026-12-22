"""检验 verified.py 里不依赖下载数据的部分。

运行：
  python3 -m unittest discover -s code/swebench -p 'test_*.py'
"""

from __future__ import annotations

import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verified  # noqa: E402


class TestCut(unittest.TestCase):
    def test_bonferroni_cut_for_500_items(self):
        # 第 18 章：双侧 0.05 / 500，|z| > 3.891。
        self.assertAlmostEqual(verified.Z_CUT, 3.8906, places=4)


if __name__ == "__main__":
    unittest.main()
