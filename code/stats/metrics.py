"""第 13 章：指标怎样汇总。

四种用法，项目目录之后写其中一个：

  passk       每个任务先算 pass@k（k 次里至少一次成功）与 pass^k（k 次全部成功），再对
              任务平均，给出按任务的 Wilson 区间（平均值当作成功的比例，样本量取任务数，
              第 14 章的默认做法）；平均值 × 任务数折算的成功或失败只有 0 到 2 次时，按全书的
              规则改用精确区间，标 *；同时列出拿总成功率 p 直接算的 p^k 与 1 − (1 − p)^k
              作对照。逐任务的估计用 τ-bench 的无偏公式：一个任务有 n 次
              有效试验、c 次成功时，
                  pass^k = C(c, k) / C(n, k)，  pass@k = 1 − C(n − c, k) / C(n, k)。
              所有 k 用同一组任务：有效试验不少于 --kmax 次的任务（默认取试验次数的最大值）。
              --a、--b 给出两个系统逐任务的配对差（t 区间）。
  pareto      每个系统的成功率（先按任务合成）与每次试验的平均花费（--cost seconds、tokens
              或 steps），找出帕累托前沿：没有别的系统在两项上同时不差、且至少一项更好。
              另列出把“不部署”的原点和随机混用两个系统也算进来的凸包前沿。任务自助法
              （同一次重抽用于所有系统）给出两轴的 95% 范围，以及每个系统落在前沿上的比例。
              重抽用的随机数与第 13 章的图（src/figures/c13-pareto.ts）相同。
  cumulative  长期经营：期末资金。每个系统的均值与区间、情景间方差与种子间方差（与
              allocation.py 同一个估计：单因素随机效应方差分析），按情景数与种子数预测的
              区间半宽；破产次数，为 0 时给出破产率的单侧 95% 上限。--a、--b 给出两个系统之差：先在每个情景内
              对各自的有效试验求平均，再逐情景求差（与第 5 章相同）；另列出只用 1、2、3 个
              种子时的差（每种取法都列出，注明用到的情景数），以及同一情景、同一种子上
              配对差的方差，用来预测区间半宽。
  partial     机器人：部分得分（达成的目标数 ÷ 目标总数）与成功率，各自以任务为单位的区间，
              按任务类型分开；--a、--b 给出两种指标下的配对差。

基础设施失败的试验不计（第 7 章的计数规则：agent 没有造成的终止，修好后重做）。长期经营里
被基础设施失败提前结束的试验没有年终结果，同样不计。

用法：
  python3 code/stats/metrics.py data/coding passk
  python3 code/stats/metrics.py data/coding passk --systems M1-H1,M2-H2 --a M1-H1 --b M2-H2
  python3 code/stats/metrics.py data/travel pareto --cost seconds
  python3 code/stats/metrics.py data/coding pareto --cost tokens
  python3 code/stats/metrics.py data/operations cumulative --a M2-H1+ --b M2-H1
  python3 code/stats/metrics.py data/robot partial --a P3+ --b P3
"""

from __future__ import annotations

import argparse
import itertools
import math
import sys

import numpy as np

import allocation
import dataset
from budget import mulberry32
from dist import t_ppf
from intervals import rule_interval, wilson
from lang import by_lang


def t_interval(x: np.ndarray, level: float = 0.95) -> tuple[float, float, float, int]:
    """均值与 t 区间（x 中每个元素是一个任务或一个情景）。"""
    x = x[~np.isnan(x)]
    n = len(x)
    m = float(x.mean())
    if n < 2:
        return m, float("nan"), float("nan"), n
    h = t_ppf(0.5 + level / 2, n - 1) * float(x.std(ddof=1)) / math.sqrt(n)
    return m, m - h, m + h, n


def task_wilson(x: np.ndarray, level: float = 0.95) -> tuple[float, float, float]:
    """按任务的 Wilson 区间：每个任务一个 0 到 1 之间的数，把它们的平均当作成功的比例，
    样本量取任务数（第 14 章的默认做法；任务内的相关不会使它偏窄，但比例很接近 0 或 1 时
    覆盖率可能低于 95%，见第 14 章，这时报告 task_interval 的精确区间）。"""
    x = x[~np.isnan(x)]
    m = float(x.mean())
    lo, hi = wilson(m, len(x), level)
    return m, lo, hi


def task_interval(x: np.ndarray, level: float = 0.95) -> tuple[float, float, float, bool]:
    """按全书的规则报告的按任务区间：默认就是 task_wilson 的 Wilson 区间；平均 × 任务数折算的成功
    或失败只有 0 到 2 次时用精确区间（intervals.rule_interval）。返回 (均值, 下限, 上限, 是否精确区间)。"""
    x = x[~np.isnan(x)]
    m = float(x.mean())
    lo, hi, exact = rule_interval(m, len(x), level)
    return m, lo, hi, exact


def fmt_ci(m: float, lo: float, hi: float, scale: float = 1.0, digits: int = 3, sign: bool = False) -> str:
    f = f"{{:{'+' if sign else ''}.{digits}f}}"
    return f"{f.format(m * scale)} [{f.format(lo * scale)}, {f.format(hi * scale)}]"


# ---------------------------------------------------------------- pass@k 与 pass^k

def per_task_counts(ds: dataset.Dataset, mask: np.ndarray) -> tuple[list[str], list[str], np.ndarray, np.ndarray]:
    y = dataset.outcome(ds, "success").astype(float)
    return dataset.cells(ds, y, mask)


def pass_hat(c: np.ndarray, n: np.ndarray, k: int) -> np.ndarray:
    """逐任务的 pass^k：k 次全部成功的概率的无偏估计。n < k 的任务为 nan。"""
    return np.array([math.comb(int(ci), k) / math.comb(int(ni), k) if ni >= k else np.nan for ci, ni in zip(c, n)])


def pass_at(c: np.ndarray, n: np.ndarray, k: int) -> np.ndarray:
    """逐任务的 pass@k：k 次里至少一次成功的概率的无偏估计。"""
    return np.array([1 - math.comb(int(ni - ci), k) / math.comb(int(ni), k) if ni >= k else np.nan
                     for ci, ni in zip(c, n)])


def run_passk(ds: dataset.Dataset, a: argparse.Namespace) -> None:
    if "success" not in ds.trials:
        dataset.fail(by_lang("pass@k 与 pass^k 只适用于有 success 列的项目（coding、travel、robot）。",
                             "pass@k and pass^k apply only to projects with a success column (coding, travel, robot)."))
    mask = dataset.main_block(ds) & ~dataset.infra(ds)
    systems, tasks, tot, cnt = per_task_counts(ds, mask)
    kmax = a.kmax or int(cnt.max())
    chosen = a.systems.split(",") if a.systems else systems
    print(by_lang(f"{ds.name}：pass@k 与 pass^k（{ds.data_label}；主设计，不计基础设施失败的试验）",
                  f"{ds.name}: pass@k and pass^k ({ds.data_label}; main design, infrastructure failures left out)"))
    print(by_lang(f"每个任务先算，再对任务平均；只用有效试验不少于 {kmax} 次的任务，所有 k 用同一组任务。",
                  f"Computed for each task first, then averaged over tasks; only tasks with at least {kmax} valid "
                  "trials are used, the same set of tasks for every k."))
    for s in chosen:
        if s not in systems:
            dataset.fail(by_lang(f"项目 {ds.project} 没有被测系统 {s}；可选：{', '.join(systems)}。",
                                 f"project {ds.project} has no system {s}; choose from {', '.join(systems)}."))
        i = systems.index(s)
        keep = cnt[i] >= kmax
        c, n = tot[i, keep], cnt[i, keep]
        p = float((c / n).mean())
        print()
        print(by_lang(f"{s}：{int(keep.sum())} 个任务（共 {len(tasks)} 个），按任务平均的成功率 p = {p:.3f}",
                      f"{s}: {int(keep.sum())} tasks (of {len(tasks)}), mean success rate by task p = {p:.3f}"))
        cis = [(k, task_interval(pass_hat(c, n, k)), task_interval(pass_at(c, n, k))) for k in range(1, kmax + 1)]
        starred = any(hat[3] or at[3] for _, hat, at in cis)
        mark = lambda r: "*" if r[3] else ""
        rows = [[k, fmt_ci(*hat[:3]) + mark(hat), f"{p ** k:.3f}", fmt_ci(*at[:3]) + mark(at), f"{1 - (1 - p) ** k:.3f}"]
                for k, hat, at in cis]
        dataset.print_table(["k", by_lang("pass^k [95% 区间]", "pass^k [95% interval]"), "p^k", by_lang("pass@k [95% 区间]", "pass@k [95% interval]"), "1−(1−p)^k"], rows)
        if starred:
            print(by_lang("  * 精确区间：平均值 × 任务数折算的成功或失败只有 0 到 2 次，按全书的规则不用 Wilson 区间（第 14 章）。",
                          "  * Exact interval: the mean times the number of tasks gives only 0 to 2 successes or "
                          "failures, so by the rule of the book the Wilson interval is not used (Chapter 14)."))
    if a.a and a.b:
        ia, ib = systems.index(a.a), systems.index(a.b)
        keep = (cnt[ia] >= kmax) & (cnt[ib] >= kmax)
        print()
        print(by_lang(f"{a.a} 减 {a.b}：逐任务的配对差，{int(keep.sum())} 个任务（两个系统的有效试验都不少于 {kmax} 次）",
                      f"{a.a} minus {a.b}: paired difference per task, {int(keep.sum())} tasks (both systems have at "
                      f"least {kmax} valid trials)"))
        rows = []
        for k in range(1, kmax + 1):
            d = pass_hat(tot[ia, keep], cnt[ia, keep], k) - pass_hat(tot[ib, keep], cnt[ib, keep], k)
            m, lo, hi, _ = t_interval(d)
            rows.append([k, fmt_ci(m, lo, hi, 100, 1, True), by_lang("区间不含 0", "interval without 0") if lo > 0 or hi < 0 else by_lang("区间含 0",
                                                                                                       "interval contains 0")])
        dataset.print_table(["k", by_lang("pass^k 的差（百分点）[95% 区间]",
                                          "Difference in pass^k (percentage points) [95% interval]"), ""], rows)


# ---------------------------------------------------------------- 帕累托前沿

def dominated(S: np.ndarray, C: np.ndarray) -> np.ndarray:
    """被支配的系统：另有一个系统成功率不低、花费不高，且至少一项严格更好。比较时留一点
    浮点误差的余地（与 c13-pareto 的图相同），数学上相等的两个成功率不会因为求和的顺序
    不同而分出高低。"""
    n = len(S)
    out = np.zeros(n, dtype=bool)
    es, ec = 1e-12, 1e-9 * max(1.0, float(np.max(np.abs(C))))
    for i in range(n):
        for j in range(n):
            if j != i and S[j] >= S[i] - es and C[j] <= C[i] + ec and (S[j] > S[i] + es or C[j] < C[i] - ec):
                out[i] = True
                break
    return out


def hull(S: np.ndarray, C: np.ndarray) -> list[int]:
    """把原点（不部署：花费 0、成功率 0）算进来的上凸包：随机混用两个系统，可以得到连线上的
    任何一点，所以落在凸包下方的系统被某种混用支配。返回凸包上的系统，按花费从低到高。"""
    pts = sorted([(0.0, 0.0, -1)] + [(float(C[i]), float(S[i]), i) for i in range(len(S))])
    up: list[tuple[float, float, int]] = []
    for p in pts:
        while len(up) >= 2:
            (x1, y1, _), (x2, y2, _) = up[-2], up[-1]
            if (x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1) >= 0:
                up.pop()
            else:
                break
        up.append(p)
    out, best = [], -1.0
    for x, y, i in up:
        if i >= 0 and y > best:
            out.append(i)
            best = y
    return out


def pareto_data(ds: dataset.Dataset, cost: str) -> tuple[list[str], np.ndarray, np.ndarray, np.ndarray]:
    """逐（系统, 任务）的成功率、花费之和、有效试验数。"""
    mask = dataset.main_block(ds) & ~dataset.infra(ds)
    y = dataset.outcome(ds, "success").astype(float)
    v = (ds.trials["tokens_in"] + ds.trials["tokens_out"]) if cost == "tokens" else ds.trials[cost]
    systems, _, stot, cnt = dataset.cells(ds, y, mask)
    _, _, vtot, _ = dataset.cells(ds, v.astype(float), mask)
    rate = np.where(cnt > 0, stot / np.maximum(cnt, 1), np.nan)
    return systems, rate, vtot, cnt


def pareto_boot(rate: np.ndarray, vtot: np.ndarray, cnt: np.ndarray, reps: int, seed: int
                ) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """任务自助法：每次有放回地抽同样多个任务，所有系统用同一组。返回每次的成功率、
    每次试验的花费，以及每个系统落在前沿上的次数。"""
    T = rate.shape[1]
    u = mulberry32(seed)
    Sb = np.zeros((reps, rate.shape[0]))
    Cb = np.zeros((reps, rate.shape[0]))
    on = np.zeros(rate.shape[0])
    for r in range(reps):
        idx = np.array([int(u() * T) for _ in range(T)])
        Sb[r] = np.nanmean(rate[:, idx], axis=1)
        Cb[r] = vtot[:, idx].sum(1) / cnt[:, idx].sum(1)
        on += ~dominated(Sb[r], Cb[r])
    return Sb, Cb, on


def fmt_cost(v: float, cost: str) -> str:
    if cost == "tokens":
        return by_lang(f"{v / 1e4:.1f} 万", f"{v / 1e3:.0f}k")
    if cost == "seconds":
        return by_lang(f"{v:.0f} 秒", f"{v:.0f} s")
    return by_lang(f"{v:.1f} 步", f"{v:.1f} steps")


def run_pareto(ds: dataset.Dataset, a: argparse.Namespace) -> None:
    if "success" not in ds.trials:
        dataset.fail(by_lang("帕累托前沿这里只用于有 success 列的项目（coding、travel、robot）。",
                             "the Pareto frontier is used here only for projects with a success column (coding, "
                             "travel, robot)."))
    systems, rate, vtot, cnt = pareto_data(ds, a.cost)
    S = np.nanmean(rate, axis=1)
    C = vtot.sum(1) / cnt.sum(1)
    dom = dominated(S, C)
    hl = hull(S, C)
    Sb, Cb, on = pareto_boot(rate, vtot, cnt, a.boot, a.boot_seed)
    word = {"tokens": by_lang(" token ", "tokens"), "seconds": by_lang("时间", "time"), "steps": by_lang("步数", "steps")}[a.cost]
    print(by_lang(f"{ds.name}：成功率与每次试验的{word.rstrip()}（{ds.data_label}；主设计，不计基础设施失败的试验）",
                  f"{ds.name}: success rate and {word.rstrip()} per trial ({ds.data_label}; main design, infrastructure "
                  "failures left out)"))
    print(by_lang(f"成功率先按任务合成再平均；每次试验的{word}是全部有效试验的平均。",
                  f"The success rate is combined by task first and then averaged; {word} per trial is the mean over all "
                  "valid trials."))
    print(by_lang(f"95% 范围与“在前沿上的比例”来自任务自助法（{a.boot} 次，种子 {a.boot_seed}）。",
                  f'The 95% ranges and "Share on the frontier" come from the task bootstrap ({a.boot} resamples, seed '
                  f"{a.boot_seed})."))
    if a.cost == "tokens":
        print(by_lang("注意：不同模型的 token 不是同一个单位（第 9 章），跨模型比较应换成同一天价格表下的金额。",
                      "Note: tokens of different models are not the same unit (Chapter 9); to compare across models, "
                      "convert to money with one price list of the same day."))
    print()
    order = np.argsort(C)
    rows = []
    for i in order:
        slo, shi = np.quantile(Sb[:, i], [0.025, 0.975])
        clo, chi = np.quantile(Cb[:, i], [0.025, 0.975])
        rows.append([systems[i], f"{S[i]:.3f} [{slo:.3f}, {shi:.3f}]",
                     f"{fmt_cost(C[i], a.cost)} [{fmt_cost(clo, a.cost)}, {fmt_cost(chi, a.cost)}]",
                     by_lang("是", "yes") if not dom[i] else by_lang("否", "no"), by_lang("是", "yes") if i in hl else by_lang("否", "no"), f"{on[i] / a.boot:.2f}"])
    dataset.print_table([by_lang("被测系统", "System"), by_lang("成功率 [95% 范围]", "Success rate [95% range]"), by_lang(f"每次试验的{word.rstrip()} [95% 范围]",
                                                         f"{word.rstrip().capitalize()} per trial [95% range]"), by_lang("前沿", "Frontier"), by_lang("凸包前沿", "Convex hull"), by_lang("在前沿上的比例",
                                                                                                         "Share on the frontier")], rows)


# ---------------------------------------------------------------- 长期经营：期末资金

def funds_grid(ds: dataset.Dataset, system: str) -> tuple[list[str], np.ndarray]:
    """情景 × 种子的期末资金；基础设施失败的试验为 nan。"""
    t = ds.trials
    tasks = dataset.task_names(ds)
    K = int(np.nanmax(t["trial"]))
    M = np.full((len(tasks), K), np.nan)
    ti = {x: i for i, x in enumerate(tasks)}
    for r in np.nonzero((t["system"] == system) & ~dataset.infra(ds))[0]:
        M[ti[t["task"][r]], int(t["trial"][r]) - 1] = t["final_funds"][r]
    return tasks, M


def components(M: np.ndarray) -> tuple[float, float]:
    """情景间方差与种子间方差：每一行（一个情景）是一组试验，用 allocation.py 的单因素
    随机效应方差分析估计，第 5、13、15 章因此给出同一个拆分。"""
    c = allocation.components([row for row in M])
    return c["s2_task"], c["s2_trial"]


def half_width(between: float, within: float, S: int, K: int, level: float = 0.95) -> float:
    return t_ppf(0.5 + level / 2, S - 1) * math.sqrt(between / S + within / (S * K))


def run_cumulative(ds: dataset.Dataset, a: argparse.Namespace) -> None:
    if "final_funds" not in ds.trials:
        dataset.fail(by_lang("cumulative 只适用于长期经营项目（data/operations）。",
                             "cumulative applies only to the long-running business project (data/operations)."))
    systems = a.systems.split(",") if a.systems else dataset.system_names(ds)
    print(by_lang(f"{ds.name}：期末资金（{ds.data_label}；不计被基础设施失败提前结束的试验）",
                  f"{ds.name}: final funds ({ds.data_label}; trials ended early by an infrastructure failure left out)"))
    print(by_lang("情景间方差与种子间方差用单因素随机效应方差分析估计（与 allocation.py 相同）；区间以情景为单位。",
                  "The between-scenario and between-seed variances are estimated by one-way random effects analysis of "
                  "variance (as in allocation.py); intervals take the scenario as the unit."))
    print()
    rows = []
    for s in systems:
        _, M = funds_grid(ds, s)
        m, lo, hi, n = t_interval(np.nanmean(M, axis=1))
        b, w = components(M)
        bank = int(((ds.trials["system"] == s) & (ds.trials["bankrupt"] == 1) & ~dataset.infra(ds)).sum())
        valid = int(np.sum(~np.isnan(M)))
        upper = 1 - 0.05 ** (1 / valid) if bank == 0 else float("nan")
        rows.append([s, f"{m:.0f} [{lo:.0f}, {hi:.0f}]", f"{math.sqrt(b):.0f}", f"{math.sqrt(w):.0f}",
                     f"{b / (b + w):.2f}", f"{bank} / {valid}" + (by_lang(f"（上限 {upper:.1%}）",
                                                                          f" (upper limit {upper:.1%})") if bank == 0 else "")])
    dataset.print_table([by_lang("被测系统", "System"), by_lang("期末资金 [95% 区间]", "Final funds [95% interval]"), by_lang("情景间标准差", "SD between scenarios"), by_lang("种子间标准差", "SD between seeds"), by_lang("情景所占比例", "Scenario share"), by_lang("破产", "Bankrupt")], rows)
    print(by_lang("破产为 0 时括号里是破产率的单侧 95% 上限 1 − 0.05^(1/n)，约等于 3/n。",
                  "If the number of bankruptcies is 0, the parentheses give the one-sided 95% upper limit of the bankruptcy "
                  "rate, 1 − 0.05^(1/n), about 3/n."))
    print()
    print(by_lang("一个系统的期末资金：区间半宽随情景数 S 与每个情景的种子数 K 的变化（按上面的方差预测）",
                  "Final funds of one system: half-width of the interval by number of scenarios S and seeds per "
                  "scenario K (predicted from the variances above)"))
    Ss = [10, 20, 40, 80]
    for s in systems:
        _, M = funds_grid(ds, s)
        b, w = components(M)
        dataset.print_table([s] + [f"S={x}" for x in Ss],
                            [[f"K={K}"] + [f"{half_width(b, w, x, K):.0f}" for x in Ss] for K in (1, 3, 5, 10)])
    if a.a and a.b:
        _, A = funds_grid(ds, a.a)
        _, B = funds_grid(ds, a.b)
        K = A.shape[1]
        print()
        print(by_lang(f"{a.a} 减 {a.b}：先在每个情景内对各自的有效试验求平均，再逐情景求差（与第 5 章相同）",
                      f"{a.a} minus {a.b}: the mean over the valid trials of each system within a scenario first, then "
                      "the difference per scenario (as in Chapter 5)"))
        rows = []
        for k in range(1, K + 1):
            for pick in itertools.combinations(range(K), k):
                d = scenario_diff(A, B, list(pick))
                m, lo, hi, n = t_interval(d)
                rows.append([k, ",".join(str(p + 1) for p in pick), n, f"{m:+.0f} [{lo:+.0f}, {hi:+.0f}]",
                             by_lang("区间不含 0", "interval without 0") if lo > 0 or hi < 0 else by_lang("区间含 0", "interval contains 0")])
        dataset.print_table([by_lang("种子数", "Seeds"), by_lang("用哪几个种子", "Which seeds"), by_lang("情景数", "Scenarios"), by_lang("差 [95% 区间]", "Difference [95% interval]"), ""], rows)
        D = A - B
        b, w = components(D)
        both = ~np.isnan(D)
        print()
        print(by_lang("同一情景、同一种子上的配对差（两个系统面对同一串需求冲击；两边都有效的配对）",
                      "Paired difference on the same scenario and the same seed (both systems face the same sequence "
                      "of demand shocks; pairs valid on both sides)"))
        print(by_lang(f"  {int(both.sum())} 对，差恰好为 0 的 {int((D[both] == 0).sum())} 对；"
                      f"情景间标准差 {math.sqrt(b):.0f}，种子间标准差 {math.sqrt(w):.0f}，情景所占比例 {b / (b + w):.2f}",
                      f"  {int(both.sum())} pairs, {int((D[both] == 0).sum())} of them with a difference of exactly 0; "
                      f"SD between scenarios {math.sqrt(b):.0f}, SD between seeds {math.sqrt(w):.0f}, scenario share "
                      f"{b / (b + w):.2f}"))
        BA, BB = bankrupt_grid(ds, a.a), bankrupt_grid(ds, a.b)
        only_b = both & (BB == 1) & (BA == 0)
        only_a = both & (BA == 1) & (BB == 0)
        per_seed = by_lang("、", ", ").join(by_lang(f"种子 {j + 1}：{int(only_b[:, j].sum())}", f"seed {j + 1}: {int(only_b[:, j].sum())}") for j in range(K))
        print(by_lang(f"  只有 {a.b} 破产的配对 {int(only_b.sum())} 对（{per_seed}），只有 {a.a} 破产的 {int(only_a.sum())} 对",
                      f"  Pairs in which only {a.b} went bankrupt: {int(only_b.sum())} ({per_seed}); only {a.a}: "
                      f"{int(only_a.sum())}"))
        print()
        print(by_lang("配对差：区间半宽随情景数 S 与种子数 K 的变化（按上面的方差预测）",
                      "Paired difference: half-width of the interval by number of scenarios S and seeds K (predicted "
                      "from the variances above)"))
        dataset.print_table(["", *[f"S={x}" for x in Ss]],
                            [[f"K={k}"] + [f"{half_width(b, w, x, k):.0f}" for x in Ss] for k in (1, 2, 3, 5, 10)])


def scenario_diff(A: np.ndarray, B: np.ndarray, seeds: list[int]) -> np.ndarray:
    """逐情景的差：只用 seeds 这几列，先在每个情景内对各自的有效试验求平均，再相减；
    任一边在这些种子上没有有效试验的情景为 nan。"""
    a, b = A[:, seeds], B[:, seeds]
    out = np.full(len(A), np.nan)
    ok = np.any(~np.isnan(a), axis=1) & np.any(~np.isnan(b), axis=1)
    out[ok] = np.nanmean(a[ok], axis=1) - np.nanmean(b[ok], axis=1)
    return out


def bankrupt_grid(ds: dataset.Dataset, system: str) -> np.ndarray:
    """情景 × 种子的破产标记；基础设施失败的试验为 nan。"""
    t = ds.trials
    tasks = dataset.task_names(ds)
    K = int(np.nanmax(t["trial"]))
    M = np.full((len(tasks), K), np.nan)
    ti = {x: i for i, x in enumerate(tasks)}
    for r in np.nonzero((t["system"] == system) & ~dataset.infra(ds))[0]:
        M[ti[t["task"][r]], int(t["trial"][r]) - 1] = t["bankrupt"][r]
    return M


# ---------------------------------------------------------------- 机器人：部分得分

def task_weighted(ptot: np.ndarray, cnt: np.ndarray) -> np.ndarray:
    """按任务等权的部分得分：每个任务先对试验平均，再对任务平均。行是系统，列是任务。"""
    P = np.where(cnt > 0, ptot / np.maximum(cnt, 1), np.nan)
    return np.nanmean(P, axis=1)


def goal_weighted(mtot: np.ndarray, gtot: np.ndarray, cnt: np.ndarray) -> np.ndarray:
    """按目标等权的部分得分：每个任务先合成每次试验平均达成的目标数与目标数（不让试验多
    的任务多占分量），再求达成的目标之和 ÷ 目标之和。行是系统，列是任务。"""
    per_m = np.where(cnt > 0, mtot / np.maximum(cnt, 1), 0.0)
    per_g = np.where(cnt > 0, gtot / np.maximum(cnt, 1), 0.0)
    return per_m.sum(-1) / per_g.sum(-1)


def run_partial(ds: dataset.Dataset, a: argparse.Namespace) -> None:
    if "goals_met" not in ds.trials:
        dataset.fail(by_lang("partial 只适用于机器人项目（data/robot）。",
                             "partial applies only to the robot project (data/robot)."))
    mask = dataset.main_block(ds) & ~dataset.infra(ds)
    goals = dict(zip(ds.tasks["task"], ds.tasks["goals"]))
    kinds = dict(zip(ds.tasks["task"], ds.tasks["kind"]))
    part = np.array([g / goals[t] for g, t in zip(ds.trials["goals_met"], ds.trials["task"])])
    succ = dataset.outcome(ds, "success").astype(float)
    systems = dataset.system_names(ds)
    print(by_lang(f"{ds.name}：部分得分与成功率（{ds.data_label}；主设计，不计基础设施失败的试验）",
                  f"{ds.name}: partial credit and success rate ({ds.data_label}; main design, infrastructure failures "
                  "left out)"))
    print(by_lang("一次试验的部分得分 = 达成的目标数 ÷ 目标总数；每个任务先对试验平均，再对任务平均。",
                  "Partial credit of a trial = goals reached ÷ all goals; for each task the mean over trials first, "
                  "then the mean over tasks."))
    groups = [(by_lang("全部任务", "all tasks"), None)] + [(k, k) for k in sorted(set(kinds.values()))]
    for label, kind in groups:
        sel = mask & np.array([kind is None or kinds[t] == kind for t in ds.trials["task"]])
        _, tasks, ptot, cnt = dataset.cells(ds, part, sel)
        _, _, stot, _ = dataset.cells(ds, succ, sel)
        keep = cnt.sum(0) > 0
        P = np.where(cnt > 0, ptot / np.maximum(cnt, 1), np.nan)[:, keep]
        Q = np.where(cnt > 0, stot / np.maximum(cnt, 1), np.nan)[:, keep]
        print()
        print(by_lang(f"{label}（{int(keep.sum())} 个任务）", f"{label} ({int(keep.sum())} tasks)"))
        rows = []
        for i, s in enumerate(systems):
            p = t_interval(P[i])
            q = t_interval(Q[i])
            rows.append([s, fmt_ci(*p[:3]), f"{(p[2] - p[1]) / 2:.3f}", fmt_ci(*q[:3]), f"{(q[2] - q[1]) / 2:.3f}"])
        dataset.print_table([by_lang("被测系统", "System"), by_lang("部分得分 [95% 区间]", "Partial credit [95% interval]"), by_lang("半宽", "Half-width"), by_lang("成功率 [95% 区间]", "Success rate [95% interval]"), by_lang("半宽", "Half-width")], rows)
        if a.a and a.b:
            ia, ib = systems.index(a.a), systems.index(a.b)
            dp = t_interval(P[ia] - P[ib])
            dq = t_interval(Q[ia] - Q[ib])
            print(by_lang(f"  {a.a} 减 {a.b}：部分得分 {fmt_ci(*dp[:3], sign=True)}；成功率 {fmt_ci(*dq[:3], sign=True)}",
                          f"  {a.a} minus {a.b}: partial credit {fmt_ci(*dp[:3], sign=True)}; success rate "
                          f"{fmt_ci(*dq[:3], sign=True)}"))
    # 按目标等权：全部达成的目标数 ÷ 全部目标数，长任务目标多、分量大。区间用任务自助法。
    met = ds.trials["goals_met"].astype(float)
    tot_goals = np.array([goals[t] for t in ds.trials["task"]], dtype=float)
    _, tasks, mtot, cnt = dataset.cells(ds, met, mask)
    _, _, gtot, _ = dataset.cells(ds, tot_goals, mask)
    u = mulberry32(a.boot_seed)
    T = len(tasks)
    picks = [np.array([int(u() * T) for _ in range(T)]) for _ in range(a.boot)]
    # 每个任务先合成每次试验平均达成的目标数，再按目标数加权，不让试验多的任务多占分量。
    gw = goal_weighted(mtot, gtot, cnt)
    _, _, ptot_all, _ = dataset.cells(ds, part, mask)
    tw = task_weighted(ptot_all, cnt)
    boots = np.array([goal_weighted(mtot[:, i], gtot[:, i], cnt[:, i]) for i in picks])
    print()
    print(by_lang(f"按目标等权的部分得分（达成的目标之和 ÷ 目标之和；95% 范围来自任务自助法，{a.boot} 次，种子 {a.boot_seed}）",
                  "Partial credit with equal weight per goal (sum of goals reached ÷ sum of goals; 95% range from the "
                  f"task bootstrap, {a.boot} resamples, seed {a.boot_seed})"))
    dataset.print_table([by_lang("被测系统", "System"), by_lang("按任务等权", "Equal weight per task"), by_lang("按目标等权", "Equal weight per goal"), by_lang("95% 范围", "95% range")], [
        [s, f"{tw[i]:.3f}", f"{gw[i]:.3f}", f"[{np.quantile(boots[:, i], 0.025):.3f}, {np.quantile(boots[:, i], 0.975):.3f}]"]
        for i, s in enumerate(systems)])
    if a.a and a.b:
        ia, ib = systems.index(a.a), systems.index(a.b)
        d = boots[:, ia] - boots[:, ib]
        print(by_lang(f"  {a.a} 减 {a.b}：{gw[ia] - gw[ib]:+.3f} [{np.quantile(d, 0.025):+.3f}, {np.quantile(d, 0.975):+.3f}]",
                      f"  {a.a} minus {a.b}: {gw[ia] - gw[ib]:+.3f} [{np.quantile(d, 0.025):+.3f}, "
                      f"{np.quantile(d, 0.975):+.3f}]"))
    sel = mask
    near = sel & (part >= 0.5) & (succ == 0)
    print()
    print(by_lang("没有成功、但达成了一半以上目标的试验所占比例：",
                  "Share of trials without success that reached at least half of the goals:"))
    dataset.print_table([by_lang("被测系统", "System"), by_lang("比例", "Share")], [
        [s, f"{near[ds.trials['system'] == s].sum() / (sel & (ds.trials['system'] == s)).sum():.3f}"] for s in systems])


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("指标怎样汇总（第 13 章）：pass@k 与 pass^k、帕累托前沿、期末资金、部分得分。",
                                                     "How metrics are combined (Chapter 13): pass@k and pass^k, Pareto "
                                                     "frontier, final funds, partial credit."))
    ap.add_argument("project", help=by_lang("项目目录，例如 data/coding", "project directory, for example data/coding"))
    ap.add_argument("what", choices=["passk", "pareto", "cumulative", "partial"])
    ap.add_argument("--systems", help=by_lang("只看这些系统，逗号分隔", "only these systems, separated by commas"))
    ap.add_argument("--a", help=by_lang("配对比较的第一个系统", "first system of the paired comparison"))
    ap.add_argument("--b", help=by_lang("配对比较的第二个系统", "second system of the paired comparison"))
    ap.add_argument("--kmax", type=int, help=by_lang("pass@k 与 pass^k 的最大 k（默认取每个任务试验次数的最大值）",
                                                     "largest k of pass@k and pass^k (by default the largest number of "
                                                     "trials per task)"))
    ap.add_argument("--cost", choices=["seconds", "tokens", "steps"], default="seconds",
                    help=by_lang("帕累托前沿的花费：每次试验的时间（默认）、token 或步数",
                                 "cost axis of the Pareto frontier: time per trial (default), tokens, or steps"))
    ap.add_argument("--boot", type=int, default=1000, help=by_lang("帕累托前沿的自助法次数（默认 1000）",
                                                                   "number of bootstrap resamples of the Pareto frontier (1000 "
                                                                   "by default)"))
    ap.add_argument("--boot-seed", type=int, default=13, help=by_lang("自助法的随机种子（默认与第 13 章的图相同）",
                                                                      "seed of the bootstrap (by default as in the figures of "
                                                                      "Chapter 13)"))
    a = ap.parse_args(argv)
    ds = dataset.load(a.project)
    for s in [x for x in (a.a, a.b) if x]:
        if s not in dataset.system_names(ds):
            dataset.fail(by_lang(f"项目 {ds.project} 没有被测系统 {s}；可选：{', '.join(dataset.system_names(ds))}。",
                                 f"project {ds.project} has no system {s}; choose from "
                                 f"{', '.join(dataset.system_names(ds))}."))
    {"passk": run_passk, "pareto": run_pareto, "cumulative": run_cumulative, "partial": run_partial}[a.what](ds, a)


if __name__ == "__main__":
    main(sys.argv[1:])
