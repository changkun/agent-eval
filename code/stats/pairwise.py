"""第 12 章：由成对比较得出排名（Bradley-Terry 模型），带区间与名次范围。

评分者每次看两个系统在同一个任务上的产出，判断哪个更好（例如 RoboArena 让评估者
盲比两个机器人策略）。Bradley-Terry 模型假定系统 i 胜过系统 j 的概率是
σ(θ_i − θ_j)，σ 是逻辑斯谛函数，θ 是每个系统的强度（对数几率尺度，只有差值有意义，
本脚本让它们的平均为 0）。本脚本：

  1. 用 MM 算法（Hunter 2004）求 θ 的最大似然估计；
  2. 用 Fisher 信息（加权图的 Laplace 矩阵）的伪逆给出 θ 与每两个系统之差的 95% 区间；
  3. 给出名次范围：差值区间明确在它之上的系统有几个、明确在它之下的有几个，
     名次最好是 1 + 前者，最差是系统数减后者；
  4. 逐对列出直接比较的次数与胜率、强度之差及其区间。

最大似然估计并不总是存在：如果能把系统分成两组，其中一组从没输给另一组（例如某个
系统全胜或全负），似然函数可以无限增大；如果比较图不连通（有一组系统与其余系统之间
没有任何比较），两组之间的高下无从确定，估计不唯一。个别两个系统之间没有直接比较
并不要紧，只要它们能通过别的系统连起来。脚本先检查这一点，不满足时说明是哪一组，
不给出估计。

用法：
  python3 code/stats/pairwise.py --simulate 600          # 书中构造的例子
  python3 code/stats/pairwise.py --simulate 200 --seed 3
  python3 code/stats/pairwise.py --csv mine/comparisons.csv

读者自己的比较表（--csv）每行一次比较，列为 a、b、winner；winner 写 a 或 b 那一列里
的系统名，平局写 tie（平局给双方各记半场胜）。

构造的例子不是随书的模拟数据集：七个策略的真实强度是为说明而设的，比较的对象和
结果用与 src/figures/c12-ranking.ts 相同的 mulberry32 发生器抽出，所以同样的比较次数
在脚本与图里给出同样的估计。
"""

from __future__ import annotations

import argparse
import csv
import math
import sys

import numpy as np

import dataset
from lang import by_lang
from budget import mulberry32

# 构造的例子：七个策略的真实强度（对数几率尺度，平均为 0），与图中的一致。
TRUE_THETA = [0.95, 0.75, 0.6, 0.35, 0.05, -0.8, -1.9]
NAMES = ["A", "B", "C", "D", "E", "F", "G"]
SEED = 612


def sigmoid(x: float) -> float:
    return 1 / (1 + math.exp(-x))


def simulate(n: int, seed: int = SEED, theta: list[float] = TRUE_THETA) -> list[tuple[int, int, float]]:
    """n 次比较：每次从 21 对里等概率抽一对，按 σ(θ_a − θ_b) 抽出谁胜。返回 (a, b, a 的得分)。"""
    u = mulberry32(seed)
    k = len(theta)
    pairs = [(i, j) for i in range(k) for j in range(i + 1, k)]
    out = []
    for _ in range(n):
        a, b = pairs[int(u() * len(pairs))]
        win = 1.0 if u() < sigmoid(theta[a] - theta[b]) else 0.0
        out.append((a, b, win))
    return out


def tables(comps: list[tuple[int, int, float]], k: int) -> tuple[np.ndarray, np.ndarray]:
    """N[i, j] 是 i 与 j 比较的次数，W[i, j] 是 i 胜 j 的场数（平局各记 0.5）。"""
    N = np.zeros((k, k))
    W = np.zeros((k, k))
    for a, b, s in comps:
        N[a, b] += 1
        N[b, a] += 1
        W[a, b] += s
        W[b, a] += 1 - s
    return N, W


def reach(adj: np.ndarray, start: int) -> set[int]:
    seen, stack = {start}, [start]
    while stack:
        i = stack.pop()
        for j in np.nonzero(adj[i])[0]:
            if int(j) not in seen:
                seen.add(int(j))
                stack.append(int(j))
    return seen


def exists(W: np.ndarray) -> tuple[bool, list[int]]:
    """最大似然估计存在，当且仅当“i 至少胜过 j 一次”构成的有向图强连通：从任何一个系统
    出发，沿着“胜过”能走到所有系统，反过来也一样。不存在时返回一组从没输给其余系统、
    或者从没胜过其余系统的系统。"""
    k = len(W)
    beat = W > 0
    fwd = reach(beat, 0)
    if len(fwd) < k:
        # 0 能胜到的这一组从没输给组外：组外的系统一次也没胜过组内的
        return False, sorted(set(range(k)) - fwd)
    back = reach(beat.T, 0)
    if len(back) < k:
        return False, sorted(set(range(k)) - back)
    return True, []


def fit(N: np.ndarray, W: np.ndarray, tol: float = 1e-12, iters: int = 100000) -> np.ndarray:
    """MM 算法：π_i ← W_i / Σ_j N_ij / (π_i + π_j)，每步把 log π 的平均拉回 0。"""
    k = len(N)
    wins = W.sum(1)
    p = np.ones(k)
    for _ in range(iters):
        den = (N / (p[:, None] + p[None, :])).sum(1)
        new = wins / den
        new = new / math.exp(np.log(new).mean())
        if np.max(np.abs(np.log(new) - np.log(p))) < tol:
            p = new
            break
        p = new
    return np.log(p)


def covariance(N: np.ndarray, theta: np.ndarray) -> np.ndarray:
    """θ（平均为 0）的渐近协方差：Fisher 信息是以 N_ij p_ij (1 − p_ij) 为权的 Laplace
    矩阵 L，它不满秩（θ 整体加一个常数似然不变）；在平均为 0 的约束下协方差是 L 的伪逆，
    对连通的图等于 (L + J/k)⁻¹ − J/k，J 是全 1 矩阵。"""
    k = len(N)
    P = 1 / (1 + np.exp(-(theta[:, None] - theta[None, :])))
    Wt = N * P * (1 - P)
    L = np.diag(Wt.sum(1)) - Wt
    J = np.ones((k, k)) / k
    return np.linalg.inv(L + J) - J


def rank_ranges(theta: np.ndarray, cov: np.ndarray, z: float = 1.96) -> tuple[list[tuple[int, int]], int]:
    """每个系统的名次范围，以及差值区间不含 0 的系统对数。"""
    k = len(theta)
    better = np.zeros(k, int)
    worse = np.zeros(k, int)
    sep = 0
    for i in range(k):
        for j in range(i + 1, k):
            d = theta[i] - theta[j]
            se = math.sqrt(cov[i, i] + cov[j, j] - 2 * cov[i, j])
            if d - z * se > 0:
                better[j] += 1
                worse[i] += 1
                sep += 1
            elif d + z * se < 0:
                better[i] += 1
                worse[j] += 1
                sep += 1
    return [(1 + int(better[i]), k - int(worse[i])) for i in range(k)], sep


def analyse(comps: list[tuple[int, int, float]], names: list[str], truth: list[float] | None = None) -> dict | None:
    k = len(names)
    N, W = tables(comps, k)
    ok, group = exists(W)
    print(by_lang(f"{len(comps)} 次比较，{k} 个系统，{int((N > 0).sum() // 2)} 对之间有比较。",
                  f"{len(comps)} comparisons, {k} systems, {int((N > 0).sum() // 2)} pairs with comparisons between "
                  "them."))
    if not ok:
        rest = [i for i in range(k) if i not in group]
        if N[np.ix_(list(group), rest)].sum() == 0:
            why = by_lang("没有任何比较，两组之间的高下无从确定，估计不唯一",
                          " there is no comparison at all, so the order of the two groups cannot be determined and the "
                          "estimate is not unique")
        else:
            why = by_lang("有一方从没胜过另一方，似然函数可以无限增大，估计不存在",
                          " one side has never beaten the other, so the likelihood can grow without limit and the "
                          "estimate does not exist")
        print(by_lang(f"无法给出最大似然估计：{'、'.join(names[i] for i in group)} 这一组与其余系统之间{why}。"
                      "再做一些比较，或者先合并、去掉这样的系统。",
                      "No maximum likelihood estimate is possible: between the group "
                      f"{', '.join(names[i] for i in group)} and the other systems{why}. Make some more comparisons, or "
                      "merge or drop such systems first."))
        return None
    theta = fit(N, W)
    cov = covariance(N, theta)
    ranks, sep = rank_ranges(theta, cov)
    order = np.argsort(-theta)
    rows = []
    for i in order:
        se = math.sqrt(cov[i, i])
        row = [names[i], f"{int(N[i].sum())}", f"{W[i].sum():g}", f"{theta[i]:+.2f}",
               by_lang(f"{theta[i] - 1.96 * se:+.2f} 到 {theta[i] + 1.96 * se:+.2f}",
                       f"{theta[i] - 1.96 * se:+.2f} to {theta[i] + 1.96 * se:+.2f}"),
               f"{ranks[i][0]}" if ranks[i][0] == ranks[i][1] else f"{ranks[i][0]}–{ranks[i][1]}"]
        if truth is not None:
            t = np.array(truth) - np.mean(truth)
            row.append(f"{t[i]:+.2f}")
        rows.append(row)
    head = [by_lang("系统", "System"), by_lang("比较次数", "Comparisons"), by_lang("胜场", "Wins"), by_lang("强度 θ（平均为 0）", "Strength θ (mean 0)"), by_lang("95% 区间", "95% interval"), by_lang("名次范围", "Rank range")]
    if truth is not None:
        head.append(by_lang("真实强度", "True strength"))
    dataset.print_table(head, rows)
    pairs = k * (k - 1) // 2
    print(by_lang(f"  {pairs} 对系统里，差值的 95% 区间不含 0 的有 {sep} 对。名次范围按这些差值算，没有做多重比较的校正。",
                  f"  Of {pairs} pairs of systems, {sep} have a 95% interval of the difference without 0. The rank "
                  "ranges are computed from these differences, without a correction for multiple comparisons."))
    print(by_lang("  强度差 0.41 相当于 60% 对 40% 的胜率；两个系统直接比较、胜率在一半左右时，",
                  "  A difference in strength of 0.41 corresponds to win rates of 60% to 40%. When two systems are "
                  "compared directly and the win rate is about one half,"))
    print(by_lang("  每多 4 倍的比较，差值的区间才缩窄一半。",
                  "  the interval of the difference narrows to half only with 4 times as many comparisons."))
    print()
    print(by_lang("每两个系统（按估计的强度排序）：直接比较的次数与胜率，以及由全部比较估计的强度之差：",
                  "Each pair of systems (ordered by estimated strength): number of direct comparisons and win rate, "
                  "and the difference in strength estimated from all comparisons:"))
    prow = []
    for x_, i in enumerate(order):
        for j in order[x_ + 1:]:
            d = theta[i] - theta[j]
            se = math.sqrt(cov[i, i] + cov[j, j] - 2 * cov[i, j])
            n_ij = int(N[i, j])
            share = f"{W[i, j] / n_ij:.0%}" if n_ij else "—"
            prow.append([f"{names[i]} − {names[j]}", f"{n_ij}", share, f"{d:+.2f}",
                         by_lang(f"{d - 1.96 * se:+.2f} 到 {d + 1.96 * se:+.2f}",
                                 f"{d - 1.96 * se:+.2f} to {d + 1.96 * se:+.2f}"), by_lang("是", "yes") if abs(d) > 1.96 * se else by_lang("否", "no")])
    dataset.print_table([by_lang("两个系统", "Two systems"), by_lang("直接比较", "Direct comparisons"), by_lang("前者胜率", "Win rate of the first"), by_lang("强度之差", "Difference in strength"), by_lang("95% 区间", "95% interval"), by_lang("分得开", "Separated")], prow)
    print(by_lang("  差值的区间同时用到直接与间接的比较，所以比只看直接比较窄。",
                  "  The interval of the difference uses direct and indirect comparisons together, so it is narrower "
                  "than from direct comparisons alone."))
    return {"theta": theta, "cov": cov, "ranks": ranks, "separated": sep}


def read_csv(path: str) -> tuple[list[tuple[int, int, float]], list[str]]:
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    if not rows or not {"a", "b", "winner"} <= set(rows[0]):
        dataset.fail(by_lang(f"{path} 要有 a、b、winner 三列。", f"{path} needs the three columns a, b, and winner."))
    names = sorted({r["a"] for r in rows} | {r["b"] for r in rows})
    ix = {n: i for i, n in enumerate(names)}
    comps = []
    for r in rows:
        w = r["winner"].strip()
        if w == "tie":
            s = 0.5
        elif w == r["a"]:
            s = 1.0
        elif w == r["b"]:
            s = 0.0
        else:
            dataset.fail(by_lang(f"winner 写的是 {w!r}，既不是 {r['a']}、{r['b']}，也不是 tie。",
                                 f"winner says {w!r}, which is neither {r['a']} nor {r['b']} nor tie."))
        comps.append((ix[r["a"]], ix[r["b"]], s))
    return comps, names


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("成对比较的 Bradley-Terry 排名，带区间与名次范围（第 12 章）。",
                                                     "Bradley-Terry ranking from pairwise comparisons, with intervals "
                                                     "and rank ranges (Chapter 12)."))
    ap.add_argument("--simulate", type=int, default=0, help=by_lang("书中构造的例子：抽这么多次比较（例如 600）",
                                                                    "the constructed example of the book: draw this many "
                                                                    "comparisons (for example 600)"))
    ap.add_argument("--seed", type=int, default=SEED, help=by_lang(f"构造例子的种子（默认 {SEED}，与书中的图相同）",
                                                                   f"seed of the constructed example ({SEED} by default, as in "
                                                                   "the figure of the book)"))
    ap.add_argument("--csv", help=by_lang("读者自己的比较表：a、b、winner 三列",
                                          "the reader's own table of comparisons: columns a, b, winner"))
    a = ap.parse_args(argv)
    if a.csv:
        comps, names = read_csv(a.csv)
        print(by_lang(f"{a.csv}（读者数据）", f"{a.csv} (reader's data)"))
        analyse(comps, names)
    elif a.simulate:
        print(by_lang(f"构造的例子（为说明而设，不是随书的模拟数据集；种子 {a.seed}）",
                      f"Constructed example (set for illustration, not the simulated companion dataset; seed {a.seed})"))
        analyse(simulate(a.simulate, a.seed), NAMES, TRUE_THETA)
    else:
        ap.print_help()


if __name__ == "__main__":
    main(sys.argv[1:])
