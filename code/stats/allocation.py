"""第 15 章：一个系统的结果有多确定，预算该加在任务上还是试验上。

结果有两层随机性：任务之间的差异，和同一任务多次试验之间的差异。把它们的方差记作
s²_任务 与 s²_试验（单次试验的方差，即同一任务内的方差）。n 个任务、每个任务 k 次试验时，
要把结论推广到同类任务，成功率估计的方差近似为

    Var = s²_任务 / n + s²_试验 / (n k)

区间宽度约为 2 × 1.96 × √Var（正态近似，规划用；手头数据的区间用 intervals.py 的 t 区间）。
增加试验次数只能压低第二项；任务之间的差异占主导时，试验再多，区间也窄不过
2 × 1.96 × √(s²_任务 / n)。只对手头这 n 个任务下结论时，任务不再是随机的，方差只剩
s²_试验 / (n k)。

本脚本从数据估计这两个分量（单因素随机效应方差分析，允许各任务的有效试验数不同），
它们的标准误由对任务的自助法给出（有放回地抽任务，一个任务的几次试验整组带走），
然后：

  - 列出不同任务数与试验数下的区间宽度，以及只对这批任务下结论时的宽度；
  - 回答“把区间缩小一半要怎样做”：只加试验做不做得到，只加任务要多少个；
  - 在固定预算下逐个查过每个整数试验次数，求最优的分配：增加一个任务（编写、审核、
    环境）的成本是一次试验的 c 倍时，预算 B 能买 n = ⌊B / (c + k)⌋ 个任务；连续近似是
    k = √(c × s²_试验 / s²_任务)；
  - 拟合 Beta-二项模型：每个任务的成功概率服从 Beta 分布，成功次数比二项分布更分散，
    同一任务两次试验的相关是 rho = 1 / (α + β + 1)，k 次试验的成功次数的方差是二项分布
    的 1 + (k - 1) rho 倍；
  - 任务成组时（同一仓库、同一领域、同一场景），对每个被测系统比较按任务独立计算的
    标准误与聚类标准误，二者平方之比就是设计效应（design effect）；组少时区间用自由度
    为组数减一的 t 分布；
  - 用 --plot 画出区间宽度随任务数与试验数变化的图（需要 matplotlib）。

用法：
  python3 code/stats/allocation.py data/coding
  python3 code/stats/allocation.py data/coding --system M1-H1 --task-cost 10 --budget 900
  python3 code/stats/allocation.py data/coding --tasks 30 --trials 5      # 练习的规模
  python3 code/stats/allocation.py data/coding --plot width.png
"""

from __future__ import annotations

import argparse
import math
import sys

import numpy as np

import dataset
from dist import norm_ppf, t_ppf
from lang import by_lang


# 相对容差：任务间均方与组内均方之差小于它时，任务间方差记为 0
TOL = 1e-9

def components(values: list[np.ndarray]) -> dict:
    """单因素随机效应方差分析。values：每个任务一组试验结果。返回任务间方差、单次试验
    方差（任务内）、组内相关与平均每任务试验数。

    se_task 与 se_trial 是正态理论的近似（Searle：均方的方差约为 2 MS² / (df + 2)），
    它假定任务效应服从正态分布、各任务的试验内方差相同；成败结果不满足这两条，所以
    脚本打印的标准误改用 bootstrap_components() 的自助法，这两个键留给导入本函数的脚本。"""
    groups = [v[~np.isnan(v)] for v in values]
    groups = [g for g in groups if len(g) > 0]
    T = len(groups)
    m = np.array([len(g) for g in groups], dtype=float)
    N = m.sum()
    means = np.array([g.mean() for g in groups])
    grand = sum(g.sum() for g in groups) / N
    ssw = sum(((g - g.mean()) ** 2).sum() for g in groups)
    ssb = float((m * (means - grand) ** 2).sum())
    msw = ssw / (N - T)
    msb = ssb / (T - 1)
    m0 = (N - (m**2).sum() / N) / (T - 1)
    # 两个均方相等（例如只有一次失败）时，浮点误差会留下 1e-18 这样的数；在相对容差内当作 0
    s2_task = 0.0 if msb - msw <= TOL * max(msb, msw) else (msb - msw) / m0
    se_task = math.sqrt(2 * msb**2 / (T + 1) + 2 * msw**2 / (N - T + 2)) / m0
    se_trial = math.sqrt(2 * msw**2 / (N - T + 2))
    return {"tasks": T, "trials": float(m.mean()), "mean": float(means.mean()), "s2_task": s2_task, "s2_trial": float(msw),
            "se_task": se_task, "se_trial": se_trial,
            "rho": s2_task / (s2_task + msw) if s2_task + msw > 0 else 0.0, "task_means": means}


def _task_stats(values: list[np.ndarray]) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """每个任务的有效试验数、结果之和与平方和（去掉 nan 与没有试验的任务）。"""
    groups = [v[~np.isnan(v)] for v in values]
    groups = [g for g in groups if len(g) > 0]
    return (np.array([len(g) for g in groups], float), np.array([g.sum() for g in groups], float),
            np.array([(g**2).sum() for g in groups], float))


def _anova(m: np.ndarray, s: np.ndarray, ss: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """与 components() 相同的估计，按最后一维（任务）向量化：m、s、ss 的形状为 (..., T)。"""
    T = m.shape[-1]
    N = m.sum(-1)
    grand = s.sum(-1) / N
    ssw = (ss - s**2 / m).sum(-1)
    ssb = (s**2 / m).sum(-1) - N * grand**2
    msw = ssw / (N - T)
    msb = ssb / (T - 1)
    m0 = (N - (m**2).sum(-1) / N) / (T - 1)
    d = msb - msw
    return np.where(d <= TOL * np.maximum(msb, msw), 0.0, d / m0), msw


def bootstrap_components(values: list[np.ndarray], reps: int = 1000, seed: int = 15) -> dict:
    """对任务的自助法：有放回地抽任务（一个任务的几次试验整组带走），每次重算两个方差
    分量与 rho。返回标准误、2.5% 与 97.5% 分位数，以及全部重抽值（键 draws）。"""
    m, s, ss = _task_stats(values)
    T = len(m)
    idx = np.random.default_rng(seed).integers(0, T, size=(reps, T))
    s2t, s2w = _anova(m[idx], s[idx], ss[idx])
    tot = s2t + s2w
    rho = np.divide(s2t, tot, out=np.zeros_like(tot), where=tot > 0)
    out: dict = {"draws": {"s2_task": s2t, "s2_trial": s2w, "rho": rho}}
    for name, d in out["draws"].items():
        out[f"se_{name}"] = float(np.std(d, ddof=1))
        out[f"lo_{name}"], out[f"hi_{name}"] = (float(q) for q in np.quantile(d, [0.025, 0.975]))
    return out


def width(n: float, k: float, s2_task: float, s2_trial: float, level: float = 0.95) -> float:
    """n 个任务、每个任务 k 次试验时区间的近似宽度（推广到同类任务）；k 为 inf 表示试验次数无穷多。"""
    z = norm_ppf(0.5 + level / 2)
    var = s2_task / n + (0 if math.isinf(k) else s2_trial / (n * k))
    return 2 * z * math.sqrt(var)


def width_fixed(n: float, k: float, s2_trial: float, level: float = 0.95) -> float:
    """只对这 n 个任务下结论时区间的近似宽度：任务固定，只剩试验之间的波动。"""
    return 2 * norm_ppf(0.5 + level / 2) * math.sqrt(s2_trial / (n * k))


def best_trials(s2_task: float, s2_trial: float, task_cost: float) -> float:
    """固定预算下最优每任务试验数的连续近似：增加一个任务（编写、审核、环境）的成本是一次
    试验的 task_cost 倍；预算 B 能买 n = B / (task_cost + k) 个任务。"""
    if s2_task <= 0:
        return math.inf
    return math.sqrt(s2_trial / s2_task * task_cost)


def best_allocation(s2_task: float, s2_trial: float, task_cost: float, budget: float,
                    level: float = 0.95, kmax: int | None = None) -> dict:
    """逐个查过每个整数试验次数 k = 1, 2, ...：预算 budget（以一次试验的成本为单位）买得起
    n = ⌊budget / (task_cost + k)⌋ 个任务（至少 2 个），取区间最窄的 (n, k)；宽度相同时取
    较小的 k。返回最优的 n、k、宽度，以及每个 k 的 (k, n, 宽度)。"""
    rows = []
    k = 1
    while kmax is None or k <= kmax:
        n = math.floor(budget / (task_cost + k) + 1e-9)
        if n < 2:
            break
        rows.append((k, n, width(n, k, s2_task, s2_trial, level)))
        k += 1
    if not rows:
        dataset.fail(by_lang(f"预算 {budget:g} 连 2 个任务也买不起（每个任务至少 {task_cost + 1:g} 个单位）。",
                             f"a budget of {budget:g} does not pay for even 2 tasks (each takes at least {task_cost + 1:g} units)."))
    k, n, w = min(rows, key=lambda r: (r[2], r[0]))
    return {"k": k, "n": n, "width": w, "rows": rows}


def halving(n: int, k: int, s2_task: float, s2_trial: float, level: float = 0.95) -> dict:
    """把宽度缩小一半：只加试验时需要的每任务试验次数（做不到时为 None）与下限；
    只加任务时（试验次数不变）需要 4n 个任务。只加试验做得到，当且仅当
    3 s²_任务 < s²_试验 / k，即 rho < 1 / (3k + 1)。"""
    cur = width(n, k, s2_task, s2_trial, level)
    floor = width(n, math.inf, s2_task, s2_trial, level)
    need = None
    gap = s2_trial / k - 3 * s2_task
    if gap > 0:
        need = math.ceil(4 * s2_trial / gap - 1e-9)
    return {"current": cur, "target": cur / 2, "floor": floor, "trials": need, "tasks": 4 * n}


def clustered_se(task_means: np.ndarray, clusters: np.ndarray) -> tuple[float, float]:
    """均值的标准误：按任务独立计算，以及按任务组聚类计算（带 G / (G - 1) 的小样本校正）。"""
    n = len(task_means)
    iid = float(np.std(task_means, ddof=1) / math.sqrt(n))
    dev = task_means - task_means.mean()
    labels = sorted(set(clusters))
    G = len(labels)
    sums = np.array([dev[clusters == g].sum() for g in labels])
    cl = math.sqrt(G / (G - 1) * float((sums**2).sum())) / n
    return iid, cl


def _bb_loglik(x: np.ndarray, m: np.ndarray, a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """Beta-二项分布的对数似然（不含与参数无关的组合数），a、b 可以是网格：形状 (...,)。
    log B(x + a, m - x + b) - log B(a, b) 写成三段对数之和，x、m 都是小整数。"""
    a = a[..., None]
    b = b[..., None]
    out = np.zeros(a.shape[:-1] + (len(x),))
    for j in range(int(m.max())):
        out += np.where(j < x, np.log(a + j), 0.0)
        out += np.where(j < m - x, np.log(b + j), 0.0)
        out -= np.where(j < m, np.log(a + b + j), 0.0)
    return out.sum(-1)


def beta_binomial_fit(x: np.ndarray, m: np.ndarray) -> dict:
    """用最大似然拟合 Beta-二项模型：任务 t 做 m_t 次试验、成功 x_t 次，成功概率服从
    Beta(α, β)。参数化为均值 μ 与 rho = 1 / (α + β + 1)，在网格上找最大值后逐步加密。
    同时给出二项模型（所有任务同一个成功概率）的对数似然，以及过度分散的似然比检验：
    rho = 0 在参数空间的边界上，统计量的分布是 0 与自由度 1 的卡方分布各占一半的混合。"""
    x = np.asarray(x, float)
    m = np.asarray(m, float)
    mu0 = x.sum() / m.sum()
    comb = float(sum(math.lgamma(mi + 1) - math.lgamma(xi + 1) - math.lgamma(mi - xi + 1) for xi, mi in zip(x, m)))
    ll_bin = comb + float((x * math.log(max(mu0, 1e-12)) + (m - x) * math.log(max(1 - mu0, 1e-12))).sum())
    lo_mu, hi_mu, lo_r, hi_r = 1e-4, 1 - 1e-4, 1e-6, 0.999
    best = (mu0, 1e-6)
    for _ in range(6):
        mus = np.linspace(lo_mu, hi_mu, 81)
        rhos = np.linspace(lo_r, hi_r, 81)
        MU, RH = np.meshgrid(mus, rhos, indexing="ij")
        nu = 1 / RH - 1
        ll = _bb_loglik(x, m, MU * nu, (1 - MU) * nu)
        i, j = np.unravel_index(np.argmax(ll), ll.shape)
        best = (float(mus[i]), float(rhos[j]))
        dm, dr = (hi_mu - lo_mu) / 20, (hi_r - lo_r) / 20
        lo_mu, hi_mu = max(1e-6, best[0] - dm), min(1 - 1e-6, best[0] + dm)
        lo_r, hi_r = max(1e-7, best[1] - dr), min(0.9999, best[1] + dr)
    mu, rho = best
    nu = 1 / rho - 1
    ll_bb = comb + float(_bb_loglik(x, m, np.array(mu * nu), np.array((1 - mu) * nu)))
    lr = max(0.0, 2 * (ll_bb - ll_bin))
    p = 0.5 * math.erfc(math.sqrt(lr / 2)) if lr > 0 else 0.5
    return {"mean": mu, "rho": rho, "alpha": mu * nu, "beta": (1 - mu) * nu, "loglik": ll_bb,
            "mean_binom": mu0, "loglik_binom": ll_bin, "lr": lr, "p": p}


def beta_binomial_pmf(k: int, alpha: float, beta: float) -> np.ndarray:
    """k 次试验成功 0, 1, ..., k 次的概率。"""
    out = np.empty(k + 1)
    for x in range(k + 1):
        lg = (math.lgamma(k + 1) - math.lgamma(x + 1) - math.lgamma(k - x + 1)
              + math.lgamma(x + alpha) + math.lgamma(k - x + beta) - math.lgamma(k + alpha + beta)
              + math.lgamma(alpha + beta) - math.lgamma(alpha) - math.lgamma(beta))
        out[x] = math.exp(lg)
    return out


def binomial_pmf(k: int, p: float) -> np.ndarray:
    return np.array([math.comb(k, x) * p**x * (1 - p) ** (k - x) for x in range(k + 1)])


def subsample(ds: dataset.Dataset, mask: np.ndarray, tasks: int | None, trials: int | None, seed: int) -> np.ndarray:
    """只留随机抽出的 tasks 个任务、每个任务的前 trials 次试验：一个练习规模的数据。"""
    m = mask.copy()
    if tasks:
        names = dataset.task_names(ds)
        keep = np.random.default_rng(seed).choice(names, size=min(tasks, len(names)), replace=False)
        m &= np.isin(ds.trials["task"], keep)
    if trials:
        m &= ds.trials["trial"] <= trials
    return m


def plot(path: str, c: dict, level: float, title: str) -> None:
    try:
        import matplotlib
    except ImportError:
        dataset.fail(by_lang("--plot 需要 matplotlib（pip install matplotlib）；不画图时去掉 --plot。",
                             "--plot needs matplotlib (pip install matplotlib); leave out --plot to skip the chart."))
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams["font.sans-serif"] = ["Hiragino Sans GB", "Heiti SC", "Arial Unicode MS", "Noto Sans CJK SC", "Source Han Sans SC", "Microsoft YaHei", "SimHei", "DejaVu Sans"]
    plt.rcParams["axes.unicode_minus"] = False
    n0, k0 = c["tasks"], round(c["trials"])
    cur = width(n0, k0, c["s2_task"], c["s2_trial"], level)
    ns = np.arange(5, 4 * n0 + 1)
    fig, ax = plt.subplots(figsize=(7, 4.2), dpi=150)
    for k in [1, 3, 5, 10, math.inf]:
        ax.plot(ns, [width(n, k, c["s2_task"], c["s2_trial"], level) for n in ns],
                label=by_lang("试验次数无穷多（下限）", "infinitely many trials (floor)") if math.isinf(k) else by_lang(f"每个任务 {k} 次试验", f"{k} trials per task"),
                linestyle="--" if math.isinf(k) else "-", color="black" if math.isinf(k) else None)
    ax.axhline(cur / 2, color="grey", linewidth=0.8, linestyle=":")
    ax.annotate(by_lang(f"现在宽度的一半：{cur / 2:.3g}", f"half the current width: {cur / 2:.3g}"), (ns[0], cur / 2), xytext=(2, -4), textcoords="offset points",
                ha="left", va="top", fontsize=8, color="dimgrey")
    ax.scatter([n0], [cur], color="black", zorder=3, label=by_lang(f"手头的数据：{n0} 个任务 × {k0} 次", f"data at hand: {n0} tasks × {k0} trials"))
    ax.set_xlabel(by_lang("任务数", "Number of tasks"))
    ax.set_ylabel(by_lang(f"{level:.0%} 区间的宽度", f"Width of the {level:.0%} interval"))
    ax.set_title(title, fontsize=10)
    ax.grid(alpha=0.3)
    ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(path)
    print(by_lang(f"图已写入 {path}", f"chart written to {path}"))


def fmt(v: float) -> str:
    return f"{v:.3g}"


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("任务数与试验数的取舍（第 15 章）。", "The trade-off between the number of tasks and the number of trials (Chapter 15)."))
    ap.add_argument("project", help=by_lang("项目目录，例如 data/coding", "project directory, for example data/coding"))
    ap.add_argument("--system", help=by_lang("详细分析的被测系统，默认第一个", "the system under test to analyze in detail, the first by default"))
    ap.add_argument("--level", type=float, default=0.95)
    ap.add_argument("--task-cost", type=float, default=10.0, help=by_lang("增加一个任务的成本，以一次试验的成本为单位（默认 10）", "cost of adding a task, in units of the cost of one trial (10 by default)"))
    ap.add_argument("--budget", type=float, help=by_lang("总预算，以一次试验的成本为单位（默认是手头这批数据的成本）", "total budget, in units of the cost of one trial (by default the cost of the data at hand)"))
    ap.add_argument("--tasks", type=int, help=by_lang("只用随机抽出的这么多个任务（例如 30）", "use only this many randomly drawn tasks (for example 30)"))
    ap.add_argument("--trials", type=int, help=by_lang("每个任务只用前这么多次试验（例如 5）", "use only this many first trials of each task (for example 5)"))
    ap.add_argument("--seed", type=int, default=0, help=by_lang("抽任务的随机种子", "random seed for drawing the tasks"))
    ap.add_argument("--boot", type=int, default=1000, help=by_lang("对任务自助法的重抽次数（默认 1000）", "number of resamples of the bootstrap over tasks (1000 by default)"))
    ap.add_argument("--plot", help=by_lang("把区间宽度图写入这个文件（png 或 pdf）", "write the interval-width chart to this file (png or pdf)"))
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    y = dataset.outcome(ds).astype(float)
    mask = subsample(ds, dataset.main_block(ds) & ~dataset.infra(ds), a.tasks, a.trials, a.seed)
    binary = ds.info.get("kind") == "binary"
    note = by_lang(f"{ds.data_label}；主设计，不计基础设施失败", f"{ds.data_label}; main design, infrastructure errors left out")
    if a.tasks or a.trials:
        note += by_lang(f"；抽样：{a.tasks or '全部'} 个任务，每个前 {a.trials or '全部'} 次试验，种子 {a.seed}",
                        f"; subsample: {a.tasks or 'all'} tasks, the first {a.trials or 'all'} trials of each, seed {a.seed}")
    print(by_lang(f"{ds.name}：任务间与试验间的方差（{note}）", f"{ds.name}: variance between tasks and between trials ({note})"))
    print(by_lang("标准误来自对任务的自助法（有放回地抽任务，一个任务的几次试验整组带走）。",
                  "Standard errors come from a bootstrap over tasks (tasks drawn with replacement, each with all its trials)."))
    print()
    tasks_of = dataset.task_names(ds)
    rows, comps, boots, groups_of = [], {}, {}, {}
    for s in dataset.system_names(ds):
        groups = [y[mask & (ds.trials["system"] == s) & (ds.trials["task"] == t)] for t in tasks_of]
        if sum(len(g) for g in groups) == 0:
            continue
        c = components(groups)
        b = bootstrap_components(groups, a.boot)
        comps[s], boots[s], groups_of[s] = c, b, groups
        rows.append([s, f"{c['mean']:.3f}" if c["mean"] < 10 else f"{c['mean']:.0f}",
                     f"{fmt(c['s2_task'])} ± {b['se_s2_task']:.2g}", f"{fmt(c['s2_trial'])} ± {b['se_s2_trial']:.2g}",
                     f"{c['rho']:.2f} ± {b['se_rho']:.2f}", f"{1 + (round(c['trials']) - 1) * c['rho']:.2f}"])
    dataset.print_table(by_lang(
        ["被测系统", "均值", "任务间方差 ± 标准误", "单次试验方差 ± 标准误", "组内相关 rho ± 标准误", "试验内的方差膨胀"],
        ["System", "Mean", "Variance between tasks ± SE", "Variance of one trial ± SE", "Within-task correlation rho ± SE", "Variance inflation within trials"]), rows)

    s = a.system or next(iter(comps))
    if s not in comps:
        dataset.fail(by_lang(f"没有被测系统 {s}。", f"no system {s}."))
    c, b = comps[s], boots[s]
    n, k = c["tasks"], round(c["trials"])
    s2t, s2w = c["s2_task"], c["s2_trial"]
    print(by_lang(f"  {s} 的自助法 95% 范围：任务间方差 {fmt(b['lo_s2_task'])} 到 {fmt(b['hi_s2_task'])}，"
                  f"单次试验方差 {fmt(b['lo_s2_trial'])} 到 {fmt(b['hi_s2_trial'])}，rho {b['lo_rho']:.2f} 到 {b['hi_rho']:.2f}",
                  f"  Bootstrap 95% ranges for {s}: variance between tasks {fmt(b['lo_s2_task'])} to {fmt(b['hi_s2_task'])}, "
                  f"variance of one trial {fmt(b['lo_s2_trial'])} to {fmt(b['hi_s2_trial'])}, rho {b['lo_rho']:.2f} to {b['hi_rho']:.2f}"))
    if s2t <= 0:
        plan = float(np.quantile(b["draws"]["s2_task"], 0.9))
        print()
        if plan > 0:
            print(by_lang(f"注意：{s} 的任务间方差估计为 0（任务太少，或成功率接近 0 或 1）。按 0 规划会建议每个任务做很多次试验、"
                          f"任务越少越好，这多半是错的；下面改用它自助分布的 90% 分位数 {fmt(plan)} 规划。",
                          f"Note: the variance between tasks of {s} is estimated as 0 (too few tasks, or a success rate close to 0 or 1). Planning with 0 would suggest many trials "
                          f"per task and as few tasks as possible, which is most likely wrong; what follows plans with the 90% quantile of its bootstrap distribution, {fmt(plan)}."))
        else:
            print(by_lang(f"注意：{s} 的任务间方差估计为 0，自助分布的 90% 分位数也是 0：数据里几乎没有失败（或几乎没有成功），"
                          f"估不出任务之间的差别。下面只给只对这 {n} 个任务下结论时的宽度，不回答怎样分配预算；"
                          f"借用一个没那么接近 0 或 1 的同类系统的 rho 再规划。",
                          f"Note: the variance between tasks of {s} is estimated as 0, and the 90% quantile of its bootstrap distribution is also 0: the data have almost no failures (or almost no successes), "
                          f"so the differences between tasks cannot be estimated. What follows gives only the width for a conclusion about these {n} tasks and does not say how to divide a budget; "
                          f"borrow the rho of a similar system that is less close to 0 or 1 and plan again."))
        s2t = plan
    blind = s2t <= 0
    if blind:
        print()
        print(by_lang(f"被测系统 {s}：{n} 个任务，每个任务约 {k} 次试验。只对这 {n} 个任务下结论时，{a.level:.0%} 区间的宽度约 "
                      f"{fmt(width_fixed(n, k, s2w, a.level))}（正态近似；接近 0 或 1 时改用以任务数为样本量的 Wilson 区间，见 intervals.py）。",
                      f"System under test {s}: {n} tasks, about {k} trials per task. For a conclusion about these {n} tasks only, the width of the {a.level:.0%} interval is about "
                      f"{fmt(width_fixed(n, k, s2w, a.level))} (normal approximation; close to 0 or 1, use the Wilson interval with the number of tasks as the sample size, see intervals.py)."))
    cur = width(n, k, s2t, s2w, a.level)
    if not blind:
        print()
        print(by_lang(f"被测系统 {s}：{n} 个任务，每个任务约 {k} 次试验。{a.level:.0%} 区间的宽度（正态近似）：",
                      f"System under test {s}: {n} tasks, about {k} trials per task. Width of the {a.level:.0%} interval (normal approximation):"))
        print(by_lang(f"  推广到同类任务：约 {fmt(cur)}；只对这 {n} 个任务下结论：约 {fmt(width_fixed(n, k, s2w, a.level))}",
                      f"  extended to tasks of the same kind: about {fmt(cur)}; for a conclusion about these {n} tasks only: about {fmt(width_fixed(n, k, s2w, a.level))}"))
        ns = [max(5, n // 2), n, 2 * n, 4 * n]
        ks = [1, 3, 5, 10, math.inf]
        table = [[by_lang(f"{m} 个任务", f"{m} tasks")] + [fmt(width(m, kk, s2t, s2w, a.level)) for kk in ks] for m in ns]
        dataset.print_table(by_lang(
            ["区间宽度", "1 次", "3 次", "5 次", "10 次", "无穷多次"],
            ["Interval width", "1 trial", "3 trials", "5 trials", "10 trials", "infinitely many"]), table)

        h = halving(n, k, s2t, s2w, a.level)
        print()
        print(by_lang(f"把宽度缩小一半（到 {fmt(h['target'])}）：", f"Halving the width (to {fmt(h['target'])}):"))
        if h["trials"] is None:
            print(by_lang(f"  只加试验做不到：{n} 个任务时，试验次数无穷多，宽度也只能降到 {fmt(h['floor'])}"
                          f"（只加试验做得到的条件是 rho < 1/(3k + 1) = {1 / (3 * k + 1):.3f}，这里 rho = {s2t / (s2t + s2w):.2f}）。",
                          f"  more trials alone cannot do it: with {n} tasks, even infinitely many trials only bring the width down to {fmt(h['floor'])}"
                          f" (more trials alone are enough only if rho < 1/(3k + 1) = {1 / (3 * k + 1):.3f}; here rho = {s2t / (s2t + s2w):.2f})."))
        else:
            print(by_lang(f"  只加试验：每个任务约 {h['trials']} 次。", f"  more trials alone: about {h['trials']} per task."))
        print(by_lang(f"  只加任务：每个任务仍做 {k} 次试验，需要约 {h['tasks']} 个任务（任务数乘以 4）。",
                      f"  more tasks alone: still {k} trials per task, about {h['tasks']} tasks are needed (the number of tasks times 4)."))

        budget = a.budget if a.budget else n * (a.task_cost + k)
        best = best_allocation(s2t, s2w, a.task_cost, budget, a.level)
        kc = best_trials(s2t, s2w, a.task_cost)
        print()
        print(by_lang(f"固定预算的分配：预算 {budget:g} 个试验成本单位，增加一个任务的成本是一次试验的 {a.task_cost:g} 倍。",
                      f"Dividing a fixed budget: {budget:g} units of the cost of one trial; adding a task costs {a.task_cost:g} times as much as one trial."))
        print(by_lang(f"  逐个查过每个整数试验次数，最窄的是每个任务 {best['k']} 次、{best['n']} 个任务，宽度 {fmt(best['width'])}"
                      f"（连续近似 k = √(c × 单次试验方差 / 任务间方差) = {'很大' if math.isinf(kc) else f'{kc:.2f}'}）。",
                      f"  over every integer number of trials, the narrowest is {best['k']} per task with {best['n']} tasks, width {fmt(best['width'])}"
                      f" (continuous approximation k = √(c × variance of one trial / variance between tasks) = {'very large' if math.isinf(kc) else f'{kc:.2f}'})."))
        show = sorted({1, 2, 3, 5, 10, best["k"]})
        for kk, nn, w in best["rows"]:
            if kk in show:
                print(by_lang(f"  每任务 {kk:>2} 次：{nn:4d} 个任务，宽度 {fmt(w)}{'  ← 最窄' if kk == best['k'] else ''}",
                              f"  {kk:>2} per task: {nn:4d} tasks, width {fmt(w)}{'  ← narrowest' if kk == best['k'] else ''}"))
        if best["k"] == 1:
            print(by_lang("  最优是每个任务 1 次时，仍要在一部分任务上做 2 次以上，否则估计不了两个方差分量，也看不出一致性。",
                          "  when the best is 1 trial per task, still run 2 or more on some of the tasks, or neither variance component can be estimated and consistency cannot be seen."))

    if binary:
        print()
        x = np.array([np.nansum(g) for g in groups_of[s] if len(g)])
        m = np.array([len(g) for g in groups_of[s] if len(g)])
        f = beta_binomial_fit(x, m)
        print(by_lang(f"Beta-二项模型（{s}）：成功概率 Beta({f['alpha']:.2f}, {f['beta']:.2f})，均值 {f['mean']:.3f}，"
                      f"同一任务两次试验的相关 rho = {f['rho']:.2f}；对数似然 {f['loglik']:.1f}，二项模型 {f['loglik_binom']:.1f}，"
                      f"似然比 {f['lr']:.1f}（过度分散检验 p = {f['p']:.2g}）。",
                      f"Beta-binomial model ({s}): success probability Beta({f['alpha']:.2f}, {f['beta']:.2f}), mean {f['mean']:.3f}, "
                      f"correlation of two trials of the same task rho = {f['rho']:.2f}; log-likelihood {f['loglik']:.1f}, binomial model {f['loglik_binom']:.1f}, "
                      f"likelihood ratio {f['lr']:.1f} (test for overdispersion p = {f['p']:.2g})."))
        kk = int(np.bincount(m.astype(int)).argmax())
        sel = m == kk
        obs = np.bincount(x[sel].astype(int), minlength=kk + 1)
        eb = binomial_pmf(kk, f["mean_binom"]) * sel.sum()
        ebb = beta_binomial_pmf(kk, f["alpha"], f["beta"]) * sel.sum()
        print(by_lang(f"  做满 {kk} 次的 {sel.sum()} 个任务里，成功次数的分布：",
                      f"  distribution of the number of successes among the tasks with all {kk} trials done, {sel.sum()} tasks:"))
        dataset.print_table([by_lang("成功次数", "Successes")] + [str(i) for i in range(kk + 1)],
                            [[by_lang("实际任务数", "Observed tasks")] + [str(v) for v in obs],
                             [by_lang("二项模型的期望", "Expected, binomial model")] + [f"{v:.1f}" for v in eb],
                             [by_lang("Beta-二项模型的期望", "Expected, beta-binomial model")] + [f"{v:.1f}" for v in ebb]])

    cl = ds.info.get("cluster")
    if cl:
        print()
        print(by_lang(f"任务按 {cl} 成组。均值的标准误：按任务独立计算，与按组聚类计算；设计效应是两者平方之比。",
                      f"Tasks are grouped by {cl}. Standard error of the mean, computed with tasks as independent and clustered by group; the design effect is the ratio of their squares."))
        crow = []
        for sname in comps:
            tasks, means, _ = dataset.per_task(ds, sname, y, mask)
            grp = dataset.task_attr(ds, cl, tasks)
            G = len(set(grp))
            if G < 2:
                continue
            iid, cse = clustered_se(means, grp)
            mu = float(means.mean())
            tq = t_ppf(0.5 + a.level / 2, G - 1)
            digits = 3 if mu < 10 else 0
            lo, hi = mu - tq * cse, mu + tq * cse
            cut = ""
            if binary and (lo < 0 or hi > 1):
                lo, hi, cut = max(lo, 0.0), min(hi, 1.0), by_lang("（截在 0 到 1）", " (cut to 0 to 1)")
            crow.append([sname, str(G), fmt(iid), fmt(cse), f"{(cse / iid) ** 2:.2f}",
                         f"{lo:.{digits}f} – {hi:.{digits}f}{cut}"])
        dataset.print_table(by_lang(
            ["被测系统", "组数", "按任务独立", "按组聚类", "设计效应", f"{a.level:.0%} 区间（聚类，t 分布）"],
            ["System", "Groups", "Tasks independent", "Clustered by group", "Design effect", f"{a.level:.0%} interval (clustered, t distribution)"]), crow)
        print(by_lang("  设计效应大于 1 说明同组任务的结果相关，按任务独立计算的区间偏窄。组少（不到二三十组）时，聚类标准误本身很不稳定，"
                      "常常偏小；区间用自由度为组数减一的 t 分布，仍可能偏窄。",
                      "  A design effect above 1 means that the results of tasks in one group are correlated and the interval with tasks as independent is too narrow. With few groups (fewer than twenty or thirty), "
                      "the cluster-robust standard error is itself very unstable and often too small; the interval uses a t distribution with one degree of freedom fewer than the groups, and may still be too narrow."))

    if a.plot:
        plot(a.plot, {**c, "s2_task": s2t}, a.level, by_lang(f"{ds.name}，{s}（{ds.data_label}）", f"{ds.name}, {s} ({ds.data_label})"))


if __name__ == "__main__":
    main(sys.argv[1:])
