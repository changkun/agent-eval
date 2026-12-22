"""第 14 章：在真值已知的模拟里，数各种区间覆盖真值的比例和它们的宽度。

区间说“95%”，意思是同样的做法重复很多次，大约 95% 的区间盖住真值。这件事在真实
评估里无法检验，在模拟里可以：真值是自己设的。本脚本重复成千上万次“抽一组任务、
每个任务做几次试验、按 intervals.py 的各种方法求区间”，数有多少个区间盖住了真值，
并求它们的平均宽度。

任务从哪里来，有两种设定：
  默认        从 data/<项目>/truth.json 记下的各任务真实成功概率中有放回地抽任务，
              这组概率就是“同类任务”的总体，真值是它们的平均（主设计、主条件）。
  --beta m,ρ  任务的成功概率来自均值为 m、任务内相关为 ρ 的 Beta 分布，用来看成功
              率接近 0 或 1 的情形。
--fixed 改为固定这组任务、只重做试验，回答“在这一组任务上”的问题（见第 15 章）。

方法与 intervals.py 的各行一一对应：
  wilson_n   按任务的 Wilson 区间，样本量取任务数
  exact_n    按任务的精确区间（Clopper-Pearson），样本量取任务数
  beta_n     按任务的 Beta 后验区间（均匀先验），样本量取任务数
  wilson_eff 按任务的 Wilson 区间，样本量取有效任务数（见 intervals.effective_n）
  t          任务成功率的均值 ± t 分位数 × 标准差 / √任务数
  boot       对任务的自助法百分位区间（每次 1000 次重抽）
  pooled     错误做法：全部试验当独立样本的 Wilson 区间

用法：
  python3 code/stats/coverage.py data/coding                       # 全部被测系统
  python3 code/stats/coverage.py data/coding --system M1-H1 --tasks 20 --trials 3
  python3 code/stats/coverage.py --beta 0.03,0.5 --tasks 20 --trials 3
  python3 code/stats/coverage.py data/coding --fixed
  加 --reps 改变模拟次数（默认 10000；覆盖率的蒙特卡洛误差约 ±0.4 个百分点）。
"""

from __future__ import annotations

import argparse
import json
import math
import os
import sys

import numpy as np

import dataset
import intervals
from dist import norm_ppf
from lang import by_lang

METHODS = ["wilson_n", "exact_n", "beta_n", "wilson_eff", "t", "boot", "pooled"]
LABELS = {
    "wilson_n": by_lang("按任务：Wilson 区间", "By task: Wilson interval"),
    "exact_n": by_lang("按任务：精确区间（Clopper-Pearson）", "By task: exact interval (Clopper-Pearson)"),
    "beta_n": by_lang("按任务：Beta 后验区间（均匀先验）", "By task: beta posterior interval (uniform prior)"),
    "wilson_eff": by_lang("按任务：Wilson 区间（有效任务数）", "By task: Wilson interval (effective number of tasks)"),
    "t": by_lang("按任务：t 区间（任务间标准差）", "By task: t interval (SD between tasks)"),
    "boot": by_lang("按任务：自助法（对任务重抽）", "By task: bootstrap (tasks resampled)"),
    "pooled": by_lang("错误做法：全部试验当独立样本（Wilson）", "Wrong: all trials as independent samples (Wilson)"),
}


def simulate(ps: np.ndarray | None, n: int, r: int, reps: int, seed: int = 0, fixed: bool = False,
             beta: tuple[float, float] | None = None, level: float = 0.95, boot_reps: int = 1000) -> dict:
    """返回 {方法: (覆盖率, 平均宽度)} 与真值。ps 是任务真实成功概率的总体；beta=(m, ρ) 时改从 Beta 分布抽。"""
    rng = np.random.default_rng(seed)
    if beta is not None:
        m, rho = beta
        k = 1 / rho - 1
        a, b = m * k, (1 - m) * k
        target = m
        tp = rng.beta(a, b, size=(reps, n))
    else:
        target = float(np.mean(ps))
        tp = np.broadcast_to(ps, (reps, len(ps))) if fixed else ps[rng.integers(0, len(ps), size=(reps, n))]
        n = tp.shape[1]
    xs = rng.binomial(r, tp) / r
    cover = {m: 0 for m in METHODS}
    width = {m: 0.0 for m in METHODS}
    cache: dict[tuple[str, int], tuple[float, float]] = {}
    for x in xs:
        p = float(x.mean())
        # 精确区间与 Beta 后验只依赖成功次数之和，先缓存。
        key = int(round(p * n * r))
        if ("e", key) not in cache:
            cache[("e", key)] = intervals.clopper_pearson(p * n, n, level)
            cache[("b", key)] = intervals.beta_posterior(p * n, n, level)
        rows = {
            "wilson_n": intervals.wilson(p, n, level),
            "exact_n": cache[("e", key)],
            "beta_n": cache[("b", key)],
            "wilson_eff": intervals.wilson(p, intervals.effective_n(x, n * r, level), level),
            "t": intervals.t_interval(x, level) if x.std() > 0 else (p, p),
            "boot": _boot(x, rng, level, boot_reps),
            "pooled": intervals.wilson(p, n * r, level),
        }
        for mth, (lo, hi) in rows.items():
            cover[mth] += lo <= target <= hi
            width[mth] += hi - lo
    return {"target": target, "n": n, "r": r, "reps": reps,
            "methods": {m: (cover[m] / reps, width[m] / reps) for m in METHODS}}


def _boot(x: np.ndarray, rng: np.random.Generator, level: float, reps: int) -> tuple[float, float]:
    n = len(x)
    means = x[rng.integers(0, n, size=(reps, n))].mean(axis=1)
    return float(np.quantile(means, (1 - level) / 2)), float(np.quantile(means, 0.5 + level / 2))


def truth_rates(project_dir: str) -> tuple[str, dict[str, np.ndarray]]:
    """truth.json 中主设计、主条件下每个被测系统各任务的真实成功概率（不含改进版本）。"""
    with open(os.path.join(project_dir, "truth.json"), encoding="utf-8") as f:
        tr = json.load(f)
    if "p" not in tr:
        sys.exit(by_lang(f"{project_dir}：truth.json 里没有各任务的真实成功概率（只有 coding、travel、robot 这三个成败项目有），"
                   "无法在它上面数覆盖率；可以改用 --beta 指定任务成功概率的分布",
                   f"{project_dir}: truth.json has no true success probability per task (only the three success-or-failure projects "
                   "coding, travel, and robot have it), so coverage cannot be counted on it; use --beta to give the distribution of the tasks' success probabilities"))
    level = next(iter(tr["p"]))  # 第一个水平是主条件：standard、U1、nominal
    return level, {s: np.array(v, float) for s, v in tr["p"][level].items() if not s.endswith("+")}


def print_result(title: str, res: dict) -> None:
    print(by_lang(f"{title}：{res['n']} 个任务 × 每个任务 {res['r']} 次试验，模拟 {res['reps']} 次，真值 {res['target']:.3f}",
            f"{title}: {res['n']} tasks × {res['r']} trials per task, {res['reps']} simulations, true value {res['target']:.3f}"))
    w0 = res["methods"]["t"][1]
    rows = [[LABELS[m], f"{c:.1%}", f"{w:.3f}", f"{w / w0:.2f}"] for m, (c, w) in res["methods"].items()]
    dataset.print_table(by_lang(["方法", "覆盖率", "平均宽度", "宽度 / t 区间"], ["Method", "Coverage", "Mean width", "Width / t interval"]), rows)
    print()


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("区间覆盖率的模拟（第 14 章）。", "Simulated coverage of intervals (Chapter 14)."))
    ap.add_argument("project", nargs="?", help=by_lang("项目目录，例如 data/coding（只用 coding、travel、robot 的 truth.json）",
                                                     "project directory, for example data/coding (only the truth.json of coding, travel, and robot is used)"))
    ap.add_argument("--system", help=by_lang("只看一个被测系统", "only this system under test"))
    ap.add_argument("--tasks", type=int, help=by_lang("每次抽多少个任务，默认与数据相同", "how many tasks to draw each time, by default as many as in the data"))
    ap.add_argument("--trials", type=int, default=5, help=by_lang("每个任务做几次试验，默认 5", "trials per task, 5 by default"))
    ap.add_argument("--beta", help=by_lang("m,ρ：任务成功概率改从 Beta 分布抽，例如 0.03,0.5", "m,ρ: draw the tasks' success probabilities from a beta distribution instead, for example 0.03,0.5"))
    ap.add_argument("--fixed", action="store_true", help=by_lang("固定这组任务，只重做试验", "keep this set of tasks fixed and redo only the trials"))
    ap.add_argument("--reps", type=int, default=10000, help=by_lang("模拟次数，默认 10000", "number of simulations, 10000 by default"))
    ap.add_argument("--level", type=float, default=0.95)
    ap.add_argument("--seed", type=int, default=0)
    a = ap.parse_args(argv)

    if a.beta:
        m, rho = (float(v) for v in a.beta.split(","))
        n = a.tasks or 20
        res = simulate(None, n, a.trials, a.reps, a.seed, beta=(m, rho), level=a.level)
        print_result(by_lang(f"模拟：任务成功概率 ~ Beta（均值 {m}，任务内相关 {rho}）", f"Simulation: tasks' success probability ~ Beta (mean {m}, within-task correlation {rho})"), res)
        return
    if not a.project:
        ap.error(by_lang("给出项目目录，或用 --beta", "give a project directory or use --beta"))
    level, rates = truth_rates(a.project)
    if a.system and a.system not in rates:
        sys.exit(by_lang(f"{a.project} 里没有被测系统 {a.system}；可选：{'、'.join(rates)}", f"{a.project} has no system {a.system}; choose from {', '.join(rates)}"))
    systems = [a.system] if a.system else list(rates)
    name = os.path.basename(os.path.normpath(a.project))
    for i, s in enumerate(systems):
        ps = rates[s]
        n = len(ps) if a.fixed else (a.tasks or len(ps))
        res = simulate(ps, n, a.trials, a.reps, a.seed + i, fixed=a.fixed, level=a.level)
        how = by_lang("固定这组任务", "this set of tasks fixed") if a.fixed else by_lang("从同类任务中重抽", "resampled from tasks of the same kind")
        print_result(by_lang(f"{name} {s}（{level}，{how}；模拟数据的真值）", f"{name} {s} ({level}, {how}; true values of the simulated data)"), res)


if __name__ == "__main__":
    main(sys.argv[1:])
