"""检验 reruns.py 印出的平均试验时长：没有中断、完整跑完的试验平均每次多少小时。

第 22、28 章说随书数据里开放式研究完整跑完的试验平均约 4.7 小时；这个数来自主设计里没有
中断的 219 次试验的 seconds 列。被中断的 21 次不计入：它们停在中断的那一刻，不是一次完整的试验。

运行：
  python3 -m unittest discover -s code/stats -p 'test_reruns.py' -v
"""

from __future__ import annotations

import contextlib
import io
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import dataset  # noqa: E402
import reruns  # noqa: E402

DATA = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data")


class CompletedTrials(unittest.TestCase):
    def test_research_mean_hours(self):
        ds = dataset.load(os.path.join(DATA, "research"))
        main = dataset.main_block(ds)
        n, sec = reruns.completed_seconds(ds, main)
        self.assertEqual(n, int(main.sum()) - int((main & dataset.infra(ds)).sum()))
        self.assertEqual(n, 219)
        self.assertAlmostEqual(sec / 3600, 4.68, places=2)
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            reruns.main([os.path.join(DATA, "research")])
        self.assertIn("没有中断、完整跑完的 219 次试验平均每次 4.68 小时", out.getvalue())

    def test_interrupted_trials_left_out(self):
        ds = dataset.load(os.path.join(DATA, "coding"))
        main = dataset.main_block(ds)
        n, sec = reruns.completed_seconds(ds, main)
        done = main & ~dataset.infra(ds)
        self.assertEqual(n, int(done.sum()))
        self.assertAlmostEqual(sec, float(ds.trials["seconds"][done].astype(float).mean()))


if __name__ == "__main__":
    unittest.main()
