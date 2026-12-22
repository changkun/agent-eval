"""检验全书的区间规则（第 14 章）在 intervals.py、metrics.py passk 与 budget.py 里一致。

规则：默认 Wilson 区间（budget.py 默认 t 区间）；成功或失败只有 0 到 2 次时用精确区间。比例是
对任务的平均时，次数按“比例 × 任务数”折算，可以不是整数。这里检查：规则的界线在 2 与 3 次之间，
整数次数时与 sizes.py interval 选的区间相同；随书数据上，机器人 P2 的 pass^5（0.040，25 个任务，
折算 1 次）报告精确区间；编码项目 5 万 token 这一档没有成功的系统，区间是 0 到 1 − 0.025^(1/60)，
不再是 0 到 0；长期经营的破产（M1-H1 一次也没有）在 intervals.py 的表后注明报告精确区间。

运行：
  python3 -m unittest discover -s code/stats -p 'test_intervals.py' -v
"""

from __future__ import annotations

import contextlib
import io
import os
import sys
import unittest

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import budget  # noqa: E402
import dataset  # noqa: E402
import intervals  # noqa: E402
import metrics  # noqa: E402
import sizes  # noqa: E402

DATA = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data")


def output(main, argv: list[str]) -> str:
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        main(argv)
    return out.getvalue()


class Rule(unittest.TestCase):
    def test_boundary(self):
        self.assertTrue(intervals.few_events(2 / 60, 60))
        self.assertFalse(intervals.few_events(3 / 60, 60))
        self.assertTrue(intervals.few_events(58 / 60, 60))
        self.assertFalse(intervals.few_events(57 / 60, 60))
        self.assertTrue(intervals.few_events(0.04, 25))  # 折算 1 次
        self.assertTrue(intervals.few_events(0.5, 4))  # 4 个任务一半成功：成功与失败各 2 次

    def test_same_choice_as_sizes(self):
        for n in (5, 10, 25, 60):
            for k in range(n + 1):
                lo, hi, exact = intervals.rule_interval(k / n, n)
                slo, shi, name = sizes.interval(k, n)
                self.assertEqual(exact, name == "精确", (k, n))
                self.assertAlmostEqual(lo, slo, places=9)
                self.assertAlmostEqual(hi, shi, places=9)

    def test_zero_events(self):
        lo, hi, exact = intervals.rule_interval(0.0, 20)
        self.assertTrue(exact)
        self.assertEqual(lo, 0.0)
        self.assertAlmostEqual(hi, 1 - 0.025 ** (1 / 20))


class Outputs(unittest.TestCase):
    def test_passk_exact_on_robot(self):
        text = output(metrics.main, [os.path.join(DATA, "robot"), "passk"])
        self.assertIn("0.040 [0.001, 0.204]*", text)  # P2 的 pass^5，原先是 Wilson 的 [0.007, 0.195]
        self.assertNotIn("[0.007, 0.195]", text)
        self.assertIn("0.474 [0.301, 0.654]", text)  # P1 的 pass^1：折算 12.8 次，仍是 Wilson
        self.assertIn("* 精确区间", text)

    def test_task_interval_matches_wilson_away_from_ends(self):
        x = np.array([1.0] * 12 + [0.0] * 12)
        m, lo, hi, exact = metrics.task_interval(x)
        self.assertFalse(exact)
        self.assertEqual((m, lo, hi), metrics.task_wilson(x))
        m, lo, hi, exact = metrics.task_interval(np.array([1.0] * 23 + [0.0]))
        self.assertTrue(exact)
        self.assertAlmostEqual(lo, intervals.clopper_pearson(23, 24)[0])

    def test_budget_tier_without_success(self):
        ds = dataset.load(os.path.join(DATA, "coding"))
        at, total = budget.trial_columns(ds, "tokens")
        mask = budget.mask_of(ds, False)
        c = budget.curve(ds, "M1-H1", at, total, mask, [5e4, 1e5, 3e5])
        self.assertEqual(c[0]["rate"], 0.0)
        self.assertTrue(c[0]["exact"])
        self.assertEqual(c[0]["lo"], 0.0)
        self.assertAlmostEqual(c[0]["hi"], 1 - 0.025 ** (1 / c[0]["tasks"]))
        self.assertFalse(c[2]["exact"])  # 30 万：成功率 0.32，t 区间
        text = output(budget.main, [os.path.join(DATA, "coding"), "--systems", "M1-H1", "--budgets", "5e4,3e5"])
        self.assertIn("0.000 [0.000, 0.060]*", text)
        self.assertNotIn("0.000 [0.000, 0.000]", text)

    def test_intervals_notes_exact_for_zero_bankruptcies(self):
        text = output(intervals.main, [os.path.join(DATA, "operations"), "--outcome", "bankrupt", "--system", "M1-H1"])
        self.assertIn("按全书的规则报告精确区间", text)
        text = output(intervals.main, [os.path.join(DATA, "coding"), "--system", "M1-H1"])
        self.assertNotIn("精确区间，Wilson", text)


if __name__ == "__main__":
    unittest.main()
