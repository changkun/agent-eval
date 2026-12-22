"""检验附录三的速查与样本量表（code/stats/sizes.py）。

拿正文各章印出的数作对照：零事件上限（第 10、13、36 章），少数试验的单侧精确下限（第 15 章），
配对比较的任务数（第 17 章），两组独立比例的会话数（第 38 章），阈值判断从此不低于 80%
把握的样本量（第 35 章）。再检查两条算法的内部一致：单侧上限与“是否低于阈值”的判断
给出同样的答案；从此不低于 80% 的那一点之后，把握在很长一段里都不再跌回 80% 以下。

运行：
  python3 -m unittest discover -s code/stats -p 'test_*.py' -v
"""

from __future__ import annotations

import math
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import sizes  # noqa: E402
from intervals import wilson  # noqa: E402


class OneProportion(unittest.TestCase):
    def test_zero_event_counts(self):
        # 第 13 章：阈值 5%、2%、1%、0.5%、0.1% 时，0 次发生要 59、149、299、598、2,995 次。
        for t, n in ((0.05, 59), (0.02, 149), (0.01, 299), (0.005, 598), (0.001, 2995)):
            self.assertEqual(sizes.zero_n(t), n)

    def test_zero_event_bounds(self):
        # 第 10 章 0/81 约 3.6%；第 36 章 20 个用例 13.9%、50 个 5.8%、629 个 0.48%、5 个 45.1%。
        for n, b in ((81, 0.0363), (20, 0.139), (50, 0.058), (629, 0.0048), (5, 0.451)):
            self.assertAlmostEqual(sizes.upper(0, n), b, delta=0.0006 if b > 0.01 else 0.00006)

    def test_exact_lower_bounds_of_chapter_15(self):
        # 第 15 章的表：单侧 95% 精确下限。
        for k, n, lo in ((10, 10, 0.741), (14, 14, 0.807), (28, 30, 0.805), (28, 28, 0.899),
                         (29, 29, 0.902), (45, 46, 0.901)):
            self.assertAlmostEqual(sizes.lower(k, n), lo, places=3)

    def test_fewest_trials_of_chapter_15(self):
        # 至少 80%：14 次全成功、30 次里至多 2 次失败；至少 90%：29 次全成功、有 1 次失败时 46 次。
        # 每一个都是最少的：少一次就到不了门槛。
        for fails, n, bar in ((0, 14, 0.8), (2, 30, 0.8), (0, 29, 0.9), (1, 46, 0.9)):
            self.assertGreater(sizes.lower(n - fails, n), bar)
            self.assertLessEqual(sizes.lower(n - 1 - fails, n - 1), bar)

    def test_rule_switches_at_two(self):
        self.assertEqual(sizes.interval(2, 40)[2], "精确")
        self.assertEqual(sizes.interval(3, 40)[2], "Wilson")
        self.assertEqual(sizes.interval(38, 40)[2], "精确")
        self.assertEqual(sizes.interval(37, 40)[2], "Wilson")

    def test_wilson_of_chapter_14(self):
        # 第 14 章：15 个任务成功 9 个，Wilson 区间 36% 到 80%。
        lo, hi = wilson(9 / 15, 15)
        self.assertEqual((round(100 * lo), round(100 * hi)), (36, 80))

    def test_upper_and_below_agree(self):
        # 两条代码路径：求出上限再比，与不求分位数直接比概率，结论应当相同。
        for n in (5, 20, 59, 100, 300, 1000):
            for k in range(0, min(n, 12)):
                u = sizes.upper(k, n)
                for t in (0.005, 0.01, 0.02, 0.05, 0.1, 0.2):
                    if abs(u - t) > 1e-7:
                        self.assertEqual(sizes.below(k, n, t), u < t, (k, n, t))

    def test_lower_mirrors_upper(self):
        self.assertAlmostEqual(sizes.lower(20, 20), 0.05 ** (1 / 20))
        self.assertAlmostEqual(sizes.lower(30, 52) + sizes.upper(22, 52), 1.0)

    def test_half_width(self):
        # 成功率 50%、半宽 5 个百分点：Wilson 要 381 次，正态近似 385 次。
        self.assertEqual(sizes.n_for_half(0.5, 0.05), 381)
        self.assertEqual(sizes.n_for_half_normal(0.5, 0.05), 385)
        n = sizes.n_for_half(0.1, 0.03)
        self.assertLessEqual(sizes.wilson_half(0.1, n), 0.03)
        self.assertGreater(sizes.wilson_half(0.1, n - 1), 0.03)

    def test_width_switches_to_exact_at_expected_two(self):
        # p = 10%：n = 10 预期 1 次成功，n = 20 预期 2 次，按规则报告精确区间，比 Wilson 宽。
        self.assertAlmostEqual(sizes.rule_half(0.1, 10), (0.4450 - 0.0025) / 2, places=3)
        self.assertAlmostEqual(sizes.rule_half(0.1, 20), (0.3170 - 0.0123) / 2, places=3)
        self.assertGreater(sizes.rule_half(0.1, 20), sizes.wilson_half(0.1, 20))
        self.assertEqual(sizes.rule_half(0.1, 30), sizes.wilson_half(0.1, 30))
        # 所需的 n：半宽 ±20 时 13（精确区间），±15 时 21（精确区间到 n = 20 都超过 15）。
        self.assertEqual(sizes.n_for_half(0.1, 0.20), 13)
        self.assertEqual(sizes.n_for_half(0.1, 0.15), 21)
        for h in (0.2, 0.15, 0.1):
            n = sizes.n_for_half(0.1, h)
            self.assertTrue(all(sizes.rule_half(0.1, m) <= h for m in range(n, n + 60)))

    def test_one_event_needs_more(self):
        for t in (0.1, 0.05, 0.01):
            n = sizes.zero_n(t, 1)
            self.assertTrue(sizes.below(1, n, t))
            self.assertFalse(sizes.below(1, n - 1, t))
            self.assertGreater(n, sizes.zero_n(t))


class Power(unittest.TestCase):
    def ceil(self, v: float) -> int:
        return math.ceil(v - 1e-9)

    def test_paired_counts_of_chapter_17(self):
        from compare import detectable, tasks_needed
        self.assertEqual(self.ceil(tasks_needed(0.269, 0.05)), 228)
        self.assertEqual(self.ceil(tasks_needed(0.306, 0.05)), 294)
        self.assertEqual(self.ceil(tasks_needed(0.306, 0.03)), 817)
        self.assertEqual(self.ceil(tasks_needed(0.253, 0.10)), 51)
        self.assertAlmostEqual(detectable(0.269, 60), 0.097, places=3)

    def test_two_proportions_of_chapter_38(self):
        from online import sessions_needed
        n = sessions_needed(0.5, 0.02, 1.0, 0.0, by_user=False)["per_arm"]
        self.assertEqual(self.ceil(n), 9804)  # 第 38 章写 9,804
        n = sessions_needed(0.5, 0.01, 1.0, 0.0, by_user=False)["per_arm"]
        self.assertEqual(self.ceil(n), 39237)

    def test_stable_points_of_chapter_35(self):
        self.assertEqual(sizes.stable_n(0.01, 0.0025), (748, 748))
        self.assertEqual(sizes.stable_n(0.01, 0.005), (2161, 1794))

    def test_stable_point_holds(self):
        # 从此不低于 80%：在它之后的一长段里逐个检查，前一个点则低于 80%。
        for t, r in ((0.01, 0.005), (0.05, 0.025), (0.1, 0.025)):
            s, first = sizes.stable_n(t, r)
            self.assertLessEqual(first, s)
            self.assertLess(sizes.threshold_power(s - 1, t, r), 0.8)
            for n in range(s, 3 * s + 1):
                self.assertGreaterEqual(sizes.threshold_power(n, t, r), 0.8, (t, r, n))

    def test_rank_correlation_pairs(self):
        self.assertEqual([sizes.pairs_needed(r) for r in (0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3)],
                         [7, 10, 15, 21, 31, 50, 90])

    def test_spearman_critical_values(self):
        for n, c in ((5, 1.0), (6, 0.886), (7, 0.786), (8, 0.738), (9, 0.700)):
            self.assertAlmostEqual(sizes.spearman_critical(n)[0], c, places=3)
        self.assertLessEqual(sizes.spearman_critical(8)[1], 0.05)


if __name__ == "__main__":
    unittest.main()
