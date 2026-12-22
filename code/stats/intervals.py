"""第 14 章：成功率是一个估计，它要带区间。

分析单位是任务：先把每个任务的多次试验合成一个数（这个任务的成功率），再以任务
为单位求区间。同一任务的几次试验彼此相关，把全部试验混在一起当作独立样本，区间会
偏窄；本脚本把这种错误做法也算出来，放在最后一行作对照。

区间方法：
  Wilson 区间          默认的选择：以任务数为样本量，各任务成功率的均值为成功比例。成功或失败
                       （均值 × 任务数）只有 0 到 2 次时，按全书的规则改报精确区间，表后注明。
  精确区间             Clopper-Pearson，同样以任务数为样本量，由 Beta 分布的分位数得到，更保守。
  Beta 后验区间        均匀先验 Beta(1, 1) 下的等尾可信区间，同样以任务数为样本量。
  Wilson（有效任务数） 样本量换成有效任务数（effective_n）：均值的方差相当于多少次独立试验。
  t 区间               均值 ± t 分位数 × 任务间标准差 / √任务数；成功率的 t 区间超出 0 到 1 时另加提示，不截断。
  自助法               对任务有放回地重抽，取均值的 2.5% 与 97.5% 分位数。

前三种方法以任务数为样本量，相当于假定每个任务的成功率只能是 0 或 1。一个 0 到 1 之间
的任务成功率，方差最大也只有 p(1 − p)，所以它们不会因为试验相关而偏窄；但每个任务做了几次试验时，
它们偏宽，宽多少取决于同一任务内几次试验的相关 ρ 和每个任务的试验次数 k，约为实际
需要的 1/√(ρ + (1 − ρ)/k) 倍。coverage.py 在随书模拟数据上数过（各任务的真实成功概率
已知，每次重抽一组任务）：60 个任务 × 5 次试验时，它们盖住真值的比例约 99%，宽度是
t 区间的 1.3 到 1.4 倍；20 × 3 时约 99% 和 1.1 倍；每个任务只做 1 次试验时，它们就是
普通的二项区间，约 95%，但真实成功率只有 1/n 左右或更低（或同样靠近 1）时，Wilson 区间
会低到约 84%，所以成功只有 0 到 2 次时报告精确区间或单侧上限。它们的长处在任务少、成功率接近 0 或 1 的时候：成功率 3%、任务内
相关 0.5、20 个任务、每个任务 1 到 5 次试验时，t 区间与自助法只有约 45% 到 74%，Wilson
区间仍在 97% 以上。有效任务数版本、t 区间与自助法在 60 × 5 时都在 94% 到 96% 之间；
20 × 3 时自助法降到约 93%。成功率接近 0 或 1 时，有效任务数版本也会偏窄（成功率 3%、
60 × 5、任务内相关 0.2 到 0.8 时约 90% 到 92%）。

连续结果（长期经营的期末资金、开放式研究的专家评分）用 t 区间与自助法。

用法：
  python3 code/stats/intervals.py data/coding
  python3 code/stats/intervals.py data/coding --system M1-H1 --level 0.9
  python3 code/stats/intervals.py data/coding --infra fail     # 把超时和内存不足记为失败
  python3 code/stats/intervals.py data/operations              # 期末资金
"""

from __future__ import annotations

import argparse
import functools
import math
import sys

import numpy as np

import dataset
from dist import beta_ppf, norm_ppf, t_ppf
from lang import by_lang


def wilson(p: float, n: float, level: float = 0.95) -> tuple[float, float]:
    """Wilson 区间：成功比例 p，样本量 n。"""
    z = norm_ppf(0.5 + level / 2)
    den = 1 + z * z / n
    center = (p + z * z / (2 * n)) / den
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / den
    return max(0.0, center - half), min(1.0, center + half)


def clopper_pearson(k: float, n: float, level: float = 0.95) -> tuple[float, float]:
    """精确区间：k 次成功（可以不是整数），样本量 n。"""
    a = (1 - level) / 2
    lo = 0.0 if k <= 0 else beta_ppf(a, k, n - k + 1)
    hi = 1.0 if k >= n else beta_ppf(1 - a, k + 1, n - k)
    return lo, hi


def few_events(p: float, n: float) -> bool:
    """全书的规则（第 14 章）：成功或失败只有 0 到 2 次时，Wilson 区间的覆盖率不够，改用精确区间。
    p 是对任务平均的比例时，次数按 p × 任务数折算，可以不是整数（与精确区间那一行的算法相同）。"""
    return min(p, 1 - p) * n <= 2 + 1e-9


def rule_interval(p: float, n: float, level: float = 0.95) -> tuple[float, float, bool]:
    """按全书的规则报告的区间：默认 Wilson；成功或失败（p × n 次）只有 0 到 2 次时用精确区间。
    返回 (下限, 上限, 是否精确区间)。"""
    if few_events(p, n):
        lo, hi = clopper_pearson(p * n, n, level)
        return lo, hi, True
    lo, hi = wilson(p, n, level)
    return lo, hi, False


def beta_posterior(k: float, n: float, level: float = 0.95, prior: tuple[float, float] = (1.0, 1.0)) -> tuple[float, float]:
    """先验 Beta(a0, b0) 下成功率的等尾可信区间；默认均匀先验。"""
    a, b = prior[0] + k, prior[1] + n - k
    return beta_ppf((1 - level) / 2, a, b), beta_ppf(0.5 + level / 2, a, b)


def wald(p: float, n: float, level: float = 0.95) -> tuple[float, float]:
    """二项方差的正态近似（Wald 区间），只用于对照。"""
    z = norm_ppf(0.5 + level / 2)
    half = z * math.sqrt(p * (1 - p) / n)
    return p - half, p + half


@functools.lru_cache(maxsize=None)
def _z_over_t(n: int, level: float) -> float:
    return norm_ppf(0.5 + level / 2) / t_ppf(0.5 + level / 2, n - 1)


def effective_n(rates: np.ndarray, n_trials: float, level: float = 0.95) -> float:
    """有效任务数：任务成功率的均值 p̄ 的方差相当于多少次独立试验。

    n_eff = p̄(1 − p̄) / (s² / n) × (z / t_{n−1})²，s² 是任务成功率的样本方差，n 是任务数；
    后一个因子补偿“s² 本身是估计”（任务少时 t 分位数大于 z）。结果夹在任务数 n 与试验
    总数 n_trials 之间：不少于 n，因为一个 0 到 1 之间的任务成功率，方差最大也只有
    p̄(1 − p̄)；不多于 n_trials，因为几次试验至多相当于同样多次独立试验。p̄ 为 0 或 1、
    或各任务成功率完全相同时，取 n。每个任务只做一次试验时，结果就是 n。
    """
    n = len(rates)
    p = float(np.mean(rates))
    s2 = float(np.var(rates, ddof=1)) if n > 1 else 0.0
    if p <= 0 or p >= 1 or s2 <= 0:
        return float(n)
    ne = p * (1 - p) / (s2 / n) * _z_over_t(n, level) ** 2
    return float(min(max(ne, n), n_trials))


def t_interval(xs: np.ndarray, level: float = 0.95) -> tuple[float, float]:
    """均值的 t 区间：均值 ± t 分位数 × 标准差 / √n。"""
    n = len(xs)
    m, s = float(np.mean(xs)), float(np.std(xs, ddof=1))
    half = t_ppf(0.5 + level / 2, n - 1) * s / math.sqrt(n)
    return m - half, m + half


def bootstrap(xs: np.ndarray, level: float = 0.95, reps: int = 2000, seed: int = 0, stat=np.mean) -> tuple[float, float]:
    """自助法百分位区间：对 xs 的单位（这里是任务）有放回地重抽 reps 次。"""
    rng = np.random.default_rng(seed)
    n = len(xs)
    idx = rng.integers(0, n, size=(reps, n))
    vals = np.array([stat(xs[i]) for i in idx])
    return float(np.quantile(vals, (1 - level) / 2)), float(np.quantile(vals, 0.5 + level / 2))


T_LABEL = by_lang("按任务：t 区间（任务间标准差）", "By task: t interval (SD between tasks)")


def binary_rows(rates: np.ndarray, k_trials: float, n_trials: float, level: float, seed: int) -> list[tuple[str, float, float]]:
    """一个被测系统各任务成功率的全部区间，外加把试验当独立样本的错误做法。"""
    n = len(rates)
    p = float(np.mean(rates))
    ne = effective_n(rates, n_trials, level)
    return [
        (by_lang("按任务：Wilson 区间", "By task: Wilson interval"), *wilson(p, n, level)),
        (by_lang("按任务：精确区间（Clopper-Pearson）", "By task: exact interval (Clopper-Pearson)"), *clopper_pearson(p * n, n, level)),
        (by_lang("按任务：Beta 后验区间（均匀先验）", "By task: beta posterior interval (uniform prior)"), *beta_posterior(p * n, n, level)),
        (by_lang(f"按任务：Wilson 区间（有效任务数 {ne:.0f}）", f"By task: Wilson interval (effective number of tasks {ne:.0f})"), *wilson(p, ne, level)),
        (T_LABEL, *t_interval(rates, level)),
        (by_lang("按任务：自助法（对任务重抽）", "By task: bootstrap (tasks resampled)"), *bootstrap(rates, level, seed=seed)),
        (by_lang("错误做法：全部试验当独立样本（Wilson）", "Wrong: all trials as independent samples (Wilson)"), *wilson(k_trials / n_trials, n_trials, level)),
    ]


def continuous_rows(means: np.ndarray, level: float, seed: int) -> list[tuple[str, float, float]]:
    return [
        (T_LABEL, *t_interval(means, level)),
        (by_lang("按任务：自助法（对任务重抽）", "By task: bootstrap (tasks resampled)"), *bootstrap(means, level, seed=seed)),
    ]


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("成功率与连续结果的区间（第 14 章）。", "Intervals for success rates and continuous outcomes (Chapter 14)."))
    ap.add_argument("project", help=by_lang("项目目录，例如 data/coding", "project directory, for example data/coding"))
    ap.add_argument("--system", help=by_lang("只看一个被测系统", "only this system under test"))
    ap.add_argument("--outcome", help=by_lang("结果列，默认是项目的主要结果（例如 success、final_funds、beat_baseline）",
                                      "outcome column, by default the main outcome of the project (for example success, final_funds, beat_baseline)"))
    ap.add_argument("--level", type=float, default=0.95, help=by_lang("置信水平，默认 0.95", "confidence level, 0.95 by default"))
    ap.add_argument("--infra", choices=["exclude", "fail"], default="exclude",
                    help=by_lang("中断的试验：exclude 全部不计（默认）；fail 把超时和内存不足记为失败，"
                           "接口限流和仿真器出错仍不计",
                           "interrupted trials: exclude leaves all of them out (default); fail counts timeouts and "
                           "out-of-memory as failures and still leaves out rate limits and simulator errors"))
    ap.add_argument("--seed", type=int, default=0, help=by_lang("自助法的随机种子", "random seed of the bootstrap"))
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    name = a.outcome or ds.info["outcome"]
    y = dataset.outcome(ds, name).astype(float)
    binary = set(np.unique(y[~np.isnan(y)])) <= {0.0, 1.0}
    mask = dataset.main_block(ds)
    inf = dataset.infra(ds) & mask
    if a.infra == "exclude":
        mask = mask & ~dataset.infra(ds)
        note = by_lang(f"不计 {int(inf.sum())} 次基础设施失败的试验", f"{int(inf.sum())} trials with infrastructure failures left out")
    else:
        lim = dataset.limit_like(ds) & mask
        rer = dataset.rerun_only(ds) & mask
        mask = mask & ~dataset.rerun_only(ds)
        y = np.where(lim, 0.0, y)
        note = by_lang(f"{int(lim.sum())} 次超时或内存不足记为失败，不计 {int(rer.sum())} 次接口限流或仿真器出错",
                 f"{int(lim.sum())} timeouts or out-of-memory counted as failures, {int(rer.sum())} rate limits or simulator errors left out")
    pct = f"{a.level:.0%}"
    print(by_lang(f"{ds.name}：{dataset.OUTCOME_NAMES.get(name, name)}的 {pct} 区间（{ds.data_label}；主设计，{note}）",
            f"{ds.name}: {pct} intervals of the {dataset.OUTCOME_NAMES.get(name, name)} ({ds.data_label}; main design, {note})"))
    systems = [a.system] if a.system else dataset.system_names(ds)
    fmt = (lambda v: f"{v:7.3f}") if binary or name == "expert_mean" else (lambda v: f"{v:9.1f}")
    for s in systems:
        tasks, rates, counts = dataset.per_task(ds, s, y, mask)
        k_trials = float(np.sum(rates * counts))
        print()
        print(by_lang(f"被测系统 {s}：{len(tasks)} 个任务，每个任务平均 {counts.mean():.1f} 次有效试验，"
                f"{dataset.OUTCOME_NAMES.get(name, name)} {fmt(float(np.mean(rates))).strip()}",
                f"System under test {s}: {len(tasks)} tasks, {counts.mean():.1f} valid trials per task on average, "
                f"{dataset.OUTCOME_NAMES.get(name, name)} {fmt(float(np.mean(rates))).strip()}"))
        rows = binary_rows(rates, k_trials, float(counts.sum()), a.level, a.seed) if binary else continuous_rows(rates, a.level, a.seed)
        dataset.print_table(by_lang(["方法", "下限", "上限", "宽度"], ["Method", "Lower", "Upper", "Width"]), [[label, fmt(lo).strip(), fmt(hi).strip(), fmt(hi - lo).strip()] for label, lo, hi in rows])
        p, n = float(np.mean(rates)), len(rates)
        few = binary and few_events(p, n)
        if binary and any(label == T_LABEL and (lo < 0 or hi > 1) for label, lo, hi in rows):
            # 不截断：t 区间对 0/1 结果本来就可能越界，越界本身说明正态近似在这里不可靠。
            print(by_lang("注：t 区间超出了 0 到 1 的范围，成功率不可能取到那里；任务少或成功率接近 0、1 时正态近似不可靠，"
                    f"看{'精确区间' if few else ' Wilson 区间'}。",
                    "Note: the t interval extends beyond 0 to 1, where a success rate cannot be; with few tasks or a success rate "
                    f"close to 0 or 1 the normal approximation is unreliable, so read the {'exact' if few else 'Wilson'} interval."))
        if few:
            print(by_lang(f"注：结果为 {'1' if p <= 0.5 else '0'} 的次数按任务折算（均值 × 任务数）只有 {min(p, 1 - p) * n:.1f} 次，"
                    "不到 3 次：按全书的规则报告精确区间，Wilson 区间在这里覆盖率不够（第 14 章）。",
                    f"Note: results equal to {'1' if p <= 0.5 else '0'}, converted by task (mean × number of tasks), come to only {min(p, 1 - p) * n:.1f}, "
                    "fewer than 3: by the rule of this book report the exact interval; the coverage of the Wilson interval is too low here (Chapter 14)."))

if __name__ == "__main__":
    main(sys.argv[1:])
