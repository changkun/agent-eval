"""第 9 章：在同一组任务上从几个配置里挑最好的，挑出的分数偏高多少（赢家诅咒）。

这是一个为说明而设的模拟，不读随书数据。k 个配置的真实水平完全相同：每个任务的成功
概率从 Beta(a, b) 中抽取（默认 Beta(0.8, 1.2)，均值 0.4），k 个配置共用这一组概率；
每个配置在每个任务上独立试验若干次。挑出平均成功率最高的配置，看它比这组任务的真实
平均成功率高多少。重复多次，报告平均高估与第 90 百分位数。

用法：
  python3 code/stats/winners_curse.py
  python3 code/stats/winners_curse.py --configs 8 --design 20x3,60x5 --reps 20000 --seed 0
"""

from __future__ import annotations

import argparse
import sys

import numpy as np
from lang import by_lang


def inflation(configs: int, tasks: int, trials: int, a: float, b: float, reps: int, rng: np.random.Generator) -> np.ndarray:
    """每次重复中，挑出的最好配置的成功率减去真实的平均成功率。"""
    out = np.empty(reps)
    for r in range(reps):
        p = rng.beta(a, b, size=tasks)
        y = rng.binomial(trials, p, size=(configs, tasks)) / trials
        out[r] = y.mean(1).max() - p.mean()
    return out


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("同一组任务上挑最好的配置时的高估（第 9 章，模拟）。",
                                                     "Overestimate from picking the best configuration on the same set "
                                                     "of tasks (Chapter 9, simulated)."))
    ap.add_argument("--configs", type=int, default=8, help=by_lang("比较的配置数，默认 8",
                                                                   "number of configurations compared, 8 by default"))
    ap.add_argument("--design", default="20x3,60x5", help=by_lang("任务数 x 每个任务的试验次数，逗号分隔",
                                                                  "number of tasks x trials per task, separated by commas"))
    ap.add_argument("--a", type=float, default=0.8, help=by_lang("任务成功概率的 Beta 分布参数 a",
                                                                 "parameter a of the beta distribution of the tasks' success "
                                                                 "probability"))
    ap.add_argument("--b", type=float, default=1.2, help=by_lang("任务成功概率的 Beta 分布参数 b",
                                                                 "parameter b of the beta distribution of the tasks' success "
                                                                 "probability"))
    ap.add_argument("--reps", type=int, default=20000, help=by_lang("重复次数", "number of repetitions"))
    ap.add_argument("--seed", type=int, default=0)
    o = ap.parse_args(argv)

    rng = np.random.default_rng(o.seed)
    print(by_lang(f"{o.configs} 个真实水平相同的配置，任务成功概率 ~ Beta({o.a:g}, {o.b:g})（均值 {o.a / (o.a + o.b):.2f}），"
                  f"重复 {o.reps} 次，种子 {o.seed}（模拟）",
                  f"{o.configs} configurations of the same true level, task success probability ~ Beta({o.a:g}, {o.b:g}) "
                  f"(mean {o.a / (o.a + o.b):.2f}), {o.reps} repetitions, seed {o.seed} (simulated)"))
    print(by_lang("  设计          平均高估（百分点）  第 90 百分位数",
                  "  Design               Mean overestimate (percentage points)  90th percentile"))
    for d in o.design.split(","):
        n, t = (int(v) for v in d.lower().split("x"))
        x = inflation(o.configs, n, t, o.a, o.b, o.reps, rng) * 100
        print(by_lang(f"  {n} 个任务 × {t} 次  {x.mean():>14.1f}  {np.quantile(x, 0.9):>14.1f}",
                      f"  {f'{n} tasks × {t} trials':<19}  {x.mean():>37.1f}  {np.quantile(x, 0.9):>15.1f}"))


if __name__ == "__main__":
    main(sys.argv[1:])
