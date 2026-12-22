"""检验 milestones.py 的检查点：记法与第 30 章的图相同，随书数据上印出第 30 章引用的数。

记法：第 d 天的资金高于第 d − 30 天（第 30 天与起始资金比）为通过；第 d 天之前破产记为没通过；
被基础设施错误中断的试验从中断那天起不计入；比例先在情景内求，再对情景平均，区间以情景为单位。
第 30 章引用的数：M3-H1 第 30 天 92%、第 90 天 79%、第 365 天 45%（按情景数的 Wilson 区间 26% 到
66%，作对照的 t 区间 30% 到 60%），55 次有效试验中 30 次在某个检查点没通过、1 次之后又通过；M2-H1+
与 M2-H1 第 30 天都是 97%，第 90 天 97% 与 88%，年底 89% 与 76%；按情景配对，差的区间只在第 180 天
和第 365 天不含 0，第 365 天的下限约 0.3 个百分点。

运行：
  python3 -m unittest discover -s code/stats -p 'test_milestones.py' -v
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

import dataset  # noqa: E402
import milestones  # noqa: E402

DATA = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data")
DAYS = list(milestones.CHECKS)


def run(argv: list[str]) -> tuple[int, str, str]:
    out, err = io.StringIO(), io.StringIO()
    code = 0
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        try:
            milestones.main(argv)
        except SystemExit as e:
            code = int(e.code or 0)
    return code, out.getvalue(), err.getvalue()


class Rule(unittest.TestCase):
    def test_pass_rule(self):
        funds = np.array([1000.0 + d for d in range(1, 61)])  # 每天多 1
        # 起始资金 1000，列出的期末基线 1000 − 365 × 0.5 = 817.5
        args = (1000, 817.5, 365)
        self.assertTrue(milestones.passes(funds, False, 30, *args, "earn", 30))
        self.assertTrue(milestones.passes(funds, False, 60, *args, "earn", 30))
        flat = np.full(60, 1000.0)
        self.assertFalse(milestones.passes(flat, False, 30, *args, "earn", 30))  # 不多不少不算赚钱
        self.assertTrue(milestones.passes(flat, False, 30, *args, "baseline", 30))  # 高于 1000 − 30 × 0.5
        self.assertAlmostEqual(milestones.baseline_on(30, *args), 985.0)
        self.assertEqual(milestones.baseline_on(365, *args), 817.5)  # 第 365 天就是列出的数
        self.assertFalse(milestones.passes(flat, False, 30, 1000, 1200, 365, "baseline", 30))  # 列出的基线高于起始资金
        short = funds[:40]
        self.assertFalse(milestones.passes(short, False, 60, *args, "earn", 30))  # 破产：没通过
        self.assertIsNone(milestones.passes(short, True, 60, *args, "earn", 30))  # 中断：不计入
        self.assertTrue(milestones.passes(short, True, 30, *args, "earn", 30))  # 中断之前照常判定

    def test_recoveries(self):
        trials = [{"task": "A", "infra": False, "pass": [True, False, True]},
                  {"task": "A", "infra": False, "pass": [True, False, False]},
                  {"task": "B", "infra": True, "pass": [False, None, None]},
                  {"task": "B", "infra": False, "pass": [True, True, True]}]
        self.assertEqual(milestones.recoveries(trials), (3, 2, 1))
        self.assertEqual(milestones.scenario_shares(trials, 1), {"A": 0.0, "B": 1.0})

    def test_all_pass_uses_exact_lower_end(self):
        lo, hi, exact = milestones.t_or_exact(np.ones(20), 0.95)
        self.assertTrue(exact)
        self.assertAlmostEqual(lo, 0.025 ** (1 / 20))
        self.assertEqual(hi, 1.0)


class Chapter30(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.ds = dataset.load(os.path.join(DATA, "operations"))
        cls.series = milestones.daily_series(cls.ds)

    def shares(self, system):
        trials = milestones.trials_of(self.ds, system, DAYS, "earn", 30, self.series)
        return trials, [np.array(list(milestones.scenario_shares(trials, j).values())) for j in range(len(DAYS))]

    def test_m3(self):
        trials, x = self.shares("M3-H1")
        self.assertEqual([round(float(v.mean()) * 100) for v in x], [92, 79, 58, 52, 45])
        lo, hi, exact = milestones.rule_interval(float(x[4].mean()), len(x[4]), 0.95)  # 第 30 章的图用的
        self.assertFalse(exact)
        self.assertEqual((round(lo * 100), round(hi * 100)), (26, 66))
        lo, hi, exact = milestones.t_or_exact(x[4], 0.95)  # 作对照的 t 区间
        self.assertFalse(exact)
        self.assertEqual((round(lo * 100), round(hi * 100)), (30, 60))
        self.assertEqual(milestones.recoveries(trials), (55, 30, 1))

    def test_m2_pair(self):
        _, a = self.shares("M2-H1")
        _, b = self.shares("M2-H1+")
        self.assertEqual([round(float(v.mean()) * 100) for v in a], [97, 88, 82, 81, 76])
        self.assertEqual([round(float(v.mean()) * 100) for v in b], [97, 97, 93, 92, 89])
        code, out, _ = run([os.path.join(DATA, "operations"), "--a", "M2-H1", "--b", "M2-H1+"])
        self.assertEqual(code, 0)
        rows = [line for line in out.splitlines() if line.startswith("  第 ")]
        self.assertEqual(["不含 0" in r for r in rows], [False, False, True, False, True])
        self.assertIn("+0.133 [+0.003, +0.264]", rows[4])

    def test_printed_table(self):
        code, out, _ = run([os.path.join(DATA, "operations"), "--systems", "M3-H1"])
        self.assertEqual(code, 0)
        self.assertIn("第 365 天       0.450   [0.258, 0.658]  [0.298, 0.602]", out)  # Wilson 在前，t 在后
        self.assertIn("55 次有效试验中，30 次在某个检查点没有通过，其中 1 次在之后的检查点又通过了。", out)

    def test_baseline_check_matches_beat_baseline(self):
        # 第 365 天的基线检查读 tasks.csv 列出的 baseline_final，与 trials.csv 的 beat_baseline 用同一个数：
        # 每个系统、每次有效试验（没被基础设施错误中断）的结果都与 beat_baseline 相同，列出的基线
        # 算错的那个情景也一样。被中断的试验在 beat_baseline 里记为 0，这里不计入。
        t = self.ds.trials
        compared = 0
        for s in dataset.system_names(self.ds):
            trials = milestones.trials_of(self.ds, s, [365], "baseline", 30, self.series)
            keep = (t["system"] == s) & dataset.main_block(self.ds)
            self.assertEqual(len(trials), int(keep.sum()))
            for tr, beat in zip(trials, t["beat_baseline"][keep]):
                if tr["infra"]:
                    self.assertIsNone(tr["pass"][0])
                    continue
                self.assertEqual(tr["pass"][0], bool(beat), (s, tr["task"]))
                compared += 1
        self.assertEqual(compared, int((dataset.main_block(self.ds) & (t["infra_error"] == "")).sum()))

    def test_baseline_check_runs(self):
        code, out, _ = run([os.path.join(DATA, "operations"), "--check", "baseline", "--systems", "M1-H1"])
        self.assertEqual(code, 0)
        self.assertIn("baseline_final", out)

    def test_refusals(self):
        for argv in ([os.path.join(DATA, "coding")],
                     [os.path.join(DATA, "operations"), "--a", "M1-H1"],
                     [os.path.join(DATA, "operations"), "--systems", "X9"],
                     [os.path.join(DATA, "operations"), "--days", "0,30"],
                     [os.path.join(DATA, "operations"), "--days", "30,400"]):
            with self.subTest(argv=argv):
                code, out, err = run(argv)
                self.assertEqual(code, 2)
                self.assertTrue(err.startswith("错误："))
                self.assertNotIn("Traceback", err)

    def test_last_day(self):
        code, out, err = run([os.path.join(DATA, "operations"), "--days", "366"])
        self.assertEqual(code, 2)
        self.assertEqual(out, "")
        self.assertIn("第 365 天", err)
        code, _, _ = run([os.path.join(DATA, "operations"), "--days", "365"])
        self.assertEqual(code, 0)


if __name__ == "__main__":
    unittest.main()
