"""检验 items.py --link 的锚题数（第 18 章练习 18.2 第 3 步）。

一次轮换要两个版本各有自己的题目：锚题最多取题目数减 2 个。机器人项目 30 个题目、开放式研究
20 个题目时，--link 30 与 --link 20 占满全部题目，脚本以中文说明退出（退出码 2），说出最多
能取几个；最多的那个数能算，两个版本各有 1 个自己的题目。能用来链接的锚题少于 2 个时，
平移量的标准误没有定义，脚本不印 nan。

运行：
  python3 -m unittest discover -s code/stats -p 'test_items.py' -v
"""

from __future__ import annotations

import contextlib
import io
import math
import os
import sys
import unittest
import warnings

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import dataset  # noqa: E402
import items  # noqa: E402

DATA = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data")


def run(argv: list[str]) -> tuple[int, str, str]:
    out, err = io.StringIO(), io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            items.main(argv)
        except SystemExit as e:
            code = int(e.code or 0)
    return code, out.getvalue(), err.getvalue()


class LinkAnchors(unittest.TestCase):
    def test_all_items_as_anchors_is_refused(self):
        # 练习 18.2 的 --link 10、20、30：机器人 30 个题目，开放式研究 20 个。
        for project, n, largest in (("robot", 30, 28), ("robot", 29, 28), ("research", 20, 18),
                                    ("research", 30, 18), ("research", 19, 18), ("coding", 60, 58)):
            code, out, err = run([os.path.join(DATA, project), "--link", str(n)])
            self.assertEqual(code, 2, (project, n))
            self.assertIn(f"1 到 {largest} 之间", err)
            self.assertNotIn("Traceback", err)
            self.assertEqual(out, "")

    def test_negative_count_is_refused(self):
        code, _, err = run([os.path.join(DATA, "robot"), "--link=-3"])
        self.assertEqual(code, 2)
        self.assertIn("1 到 28 之间", err)

    def test_operations_has_no_link(self):
        code, out, err = run([os.path.join(DATA, "operations"), "--link", "10"])
        self.assertEqual(code, 2)
        self.assertIn("--link 不适用", err)

    def test_largest_count_leaves_one_item_per_form(self):
        for project in ("robot", "research"):
            ds = dataset.load(os.path.join(DATA, project))
            tasks, systems, k, n = items.result_matrix(ds)
            m = items.max_anchors(len(tasks))
            L = items.link_demo(k, n, systems, m)
            self.assertEqual(len(L["form1"]), m + 1)
            self.assertEqual(len(L["form2"]), m + 1)
            self.assertEqual(len(set(L["form1"]) - set(L["form2"])), 1)
            self.assertEqual(len(set(L["form2"]) - set(L["form1"])), 1)
            for bad in (m + 1, m + 2, 0):
                with self.assertRaises(ValueError):
                    items.link_demo(k, n, systems, bad)

    def test_shift_with_few_anchors(self):
        with warnings.catch_warnings():
            warnings.simplefilter("error")
            B, se = items.link_shift([0.5], [0.2])
            self.assertAlmostEqual(B, 0.3)
            self.assertTrue(math.isnan(se))
            B, se = items.link_shift([], [])
            self.assertTrue(math.isnan(B) and math.isnan(se))

    def test_no_usable_anchor_prints_no_nan(self):
        # 机器人 1 个锚题时（种子 18），它在两组里不是都有成有败，平移量无从估计。
        code, out, err = run([os.path.join(DATA, "robot"), "--link", "1"])
        self.assertEqual(code, 0)
        self.assertIn("无从估计", out)
        self.assertNotIn("nan", out)
        self.assertNotIn("Warning", err)


if __name__ == "__main__":
    unittest.main()
