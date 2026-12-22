"""第 12 章：两名评分者之间的一致性，带区间；以及类别不平衡时 kappa 的表现。

两个人按同一份评分标准，各自独立地给同一批样本打分。本脚本回答三个问题：

  1. 两人的分数有多一致？给出完全一致率、Cohen's kappa、二次加权 kappa、
     Krippendorff's alpha（有序），每个都带 95% 区间。
  2. 把分数切成两类（例如“合格”与“不合格”）之后，一致率与 kappa 怎样随这一类的
     多少（底率）变化？同时列出 Byrt 等人建议一起报告的偏差指数与底率指数，以及
     Cicchetti 与 Feinstein 建议的阳性一致率与阴性一致率。
  3. 只有 30 个左右的样本时，这些数会差多少？把样本按顺序轮流分成几组，逐组计算。

另外列出两人各自判各档的比例与平均分：一致性系数看不出一人比另一人严，这张表看得出。

区间用自助法：随书数据的报告按任务成簇（同一个研究课题的几份报告难易相近），所以
整个任务一起重抽；读者自己的评分表若有 task 一列也按它重抽，否则逐个样本重抽。随机
数用与书中的图（src/figures/c12-experts.ts）相同的 mulberry32 发生器，同一个种子在脚本与书中
的图里给出同样的区间。

用法：
  python3 code/stats/agreement.py data/research
  python3 code/stats/agreement.py data/research --cuts 3,4,5 --groups 7
  python3 code/stats/agreement.py data/research --sample 30 --seed 1
  python3 code/stats/agreement.py --ratings mine/grades.csv

读者的评分表（--ratings）是一个 CSV 文件，每行一个样本，至少有 grader_1、grader_2
两列（两人的分数，或同一个人隔一周的两次分数）；可选 task 一列（按任务成簇时用）。
分数是整数等级（例如 0/1，或 1–5）。分数只有 0 和 1 时，默认把 1 当作“是”（切分点 1）；
否则默认切分点是 3 和 5。读者数据默认不分组，要看分组的波动时加 --groups。
"""

from __future__ import annotations

import argparse
import csv
import sys

import numpy as np

import dataset
from budget import mulberry32
from judges import cohen_kappa, krippendorff_alpha
from lang import by_lang

ROWS = [
    ("exact", by_lang("完全一致率", "percent agreement")),
    ("kappa", "Cohen's kappa"),
    ("kappa_w", by_lang("二次加权 kappa", "quadratic weighted kappa")),
    ("alpha_ord", by_lang("alpha（有序）", "alpha (ordinal)")),
]


def binary(a: np.ndarray, b: np.ndarray) -> dict:
    """两人对一个二分类的一致性。a、b 是 0/1 数组。

    p_o 一致率，p_e 按各自的边际算出的碰巧一致率，kappa = (p_o − p_e)/(1 − p_e)；
    pi 是 Scott 的 pi（碰巧一致按两人合并的边际），alpha 是 Krippendorff 的 alpha；
    pabak = 2 p_o − 1；bi = 偏差指数（两人判为 1 的比例之差），pi_idx = 底率指数
    （两人都判 1 与都判 0 的比例之差）；p_pos、p_neg 是阳性、阴性一致率。
    两人全部判为同一类时 p_e = 1，kappa 无定义，记为 nan。"""
    a = np.asarray(a, int)
    b = np.asarray(b, int)
    n = len(a)
    both1 = float(np.mean((a == 1) & (b == 1)))
    both0 = float(np.mean((a == 0) & (b == 0)))
    a1b0 = float(np.mean((a == 1) & (b == 0)))
    a0b1 = float(np.mean((a == 0) & (b == 1)))
    pa, pb = both1 + a1b0, both1 + a0b1
    po = both1 + both0
    pe = pa * pb + (1 - pa) * (1 - pb)
    pool = (pa + pb) / 2
    pe_pi = pool ** 2 + (1 - pool) ** 2
    kappa = (po - pe) / (1 - pe) if pe < 1 else float("nan")
    scott = (po - pe_pi) / (1 - pe_pi) if pe_pi < 1 else float("nan")
    alpha = 1 - (2 * n - 1) / (2 * n) * (1 - scott) if not np.isnan(scott) else float("nan")
    pos = 2 * both1 + a1b0 + a0b1
    neg = 2 * both0 + a1b0 + a0b1
    return {
        "n": n, "prev_1": pa, "prev_2": pb, "po": po, "pe": pe, "kappa": kappa, "pi": scott, "alpha": alpha,
        "pabak": 2 * po - 1, "bi": a1b0 - a0b1, "pi_idx": both1 - both0,
        "p_pos": 2 * both1 / pos if pos > 0 else float("nan"),
        "p_neg": 2 * both0 / neg if neg > 0 else float("nan"),
        "counts": (round(both1 * n), round(a1b0 * n), round(a0b1 * n), round(both0 * n)),
    }


def coefficients(x: np.ndarray, y: np.ndarray, cuts: list[int]) -> dict[str, float]:
    """整套系数：有序分数上的四个，加上每个切分点上的一致率、kappa 与阳性一致率。"""
    x = np.asarray(x, float)
    y = np.asarray(y, float)
    out = {
        "exact": float(np.mean(x == y)),
        "kappa": cohen_kappa(x, y),
        "kappa_w": cohen_kappa(x, y, "quadratic"),
        "alpha_ord": krippendorff_alpha(np.vstack([x, y]), "ordinal"),
    }
    for c in cuts:
        r = binary((x >= c).astype(int), (y >= c).astype(int))
        out[f"po@{c}"] = r["po"]
        out[f"kappa@{c}"] = r["kappa"]
        out[f"ppos@{c}"] = r["p_pos"]
    return out


def row_names(cuts: list[int]) -> list[tuple[str, str]]:
    names = list(ROWS)
    for c in cuts:
        names += [(f"po@{c}", by_lang(f"≥{c} 分：一致率", f"≥{c} points: percent agreement")), (f"kappa@{c}", by_lang(f"≥{c} 分：kappa", f"≥{c} points: kappa")), (f"ppos@{c}", by_lang(f"≥{c} 分：阳性一致率",
                                                                                                     f"≥{c} points: positive agreement"))]
    return names


def quantile(v: list[float], q: float) -> float:
    """线性插值的分位数，与 numpy.quantile 的默认算法相同，也与书中的图相同。"""
    s = sorted(v)
    if not s:
        return float("nan")
    h = (len(s) - 1) * q
    lo = int(np.floor(h))
    hi = min(lo + 1, len(s) - 1)
    return s[lo] + (h - lo) * (s[hi] - s[lo])


def boot(x: np.ndarray, y: np.ndarray, groups: np.ndarray | None, cuts: list[int],
         reps: int = 2000, seed: int = 12, level: float = 0.95) -> dict[str, tuple[float, float, int]]:
    """自助法区间。groups 不为空时整组重抽（随书数据按任务），否则逐个样本重抽。
    返回每个系数的 (下限, 上限, 有定义的重抽次数)。"""
    u = mulberry32(seed)
    if groups is None:
        units = [np.array([i]) for i in range(len(x))]
    else:
        names = sorted(set(groups.tolist()))
        units = [np.nonzero(groups == g)[0] for g in names]
    k = len(units)
    draws: dict[str, list[float]] = {}
    for _ in range(reps):
        pick = np.concatenate([units[int(u() * k)] for _ in range(k)])
        for name, v in coefficients(x[pick], y[pick], cuts).items():
            if not np.isnan(v):
                draws.setdefault(name, []).append(v)
    lo_q, hi_q = (1 - level) / 2, (1 + level) / 2
    return {n: (quantile(v, lo_q), quantile(v, hi_q), len(v)) for n, v in draws.items()}


def split(n: int, k: int) -> list[np.ndarray]:
    """把 n 个样本按顺序轮流分成 k 组：第 i 个样本进第 i mod k 组。"""
    idx = np.arange(n)
    return [idx[idx % k == r] for r in range(k)]


def fmt(name: str, v: float) -> str:
    if np.isnan(v):
        return by_lang("无定义", "undefined")
    if abs(v) < 5e-3 and not (name == "exact" or name.startswith("po@") or name.startswith("ppos@")):
        v = 0.0
    if name == "exact" or name.startswith("po@") or name.startswith("ppos@"):
        return f"{v:.1%}"
    return f"{v:.2f}"


def research_scores(ds: dataset.Dataset) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    t = ds.trials
    keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
    return t["expert_1"][keep], t["expert_2"][keep], t["task"][keep]


def read_ratings(path: str) -> tuple[np.ndarray, np.ndarray, np.ndarray | None]:
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    if not rows or "grader_1" not in rows[0] or "grader_2" not in rows[0]:
        dataset.fail(by_lang(f"{path} 至少要有 grader_1、grader_2 两列。",
                             f"{path} needs at least the two columns grader_1 and grader_2."))
    x = np.array([float(r["grader_1"]) for r in rows])
    y = np.array([float(r["grader_2"]) for r in rows])
    g = np.array([r["task"] for r in rows]) if "task" in rows[0] else None
    return x, y, g


def report(x: np.ndarray, y: np.ndarray, groups: np.ndarray | None, cuts: list[int], k: int,
           reps: int, seed: int, title: str) -> dict:
    print(title)
    print()
    est = coefficients(x, y, cuts)
    ci = boot(x, y, groups, cuts, reps, seed)
    unit = by_lang("按任务整组重抽", "resampled by whole tasks") if groups is not None else by_lang("逐个样本重抽", "resampled by sample")
    rows = []
    for name, label in row_names(cuts):
        lo, hi, m = ci.get(name, (float("nan"), float("nan"), 0))
        note = "" if m == reps else by_lang(f"（{reps - m} 次无定义）", f" (undefined in {reps - m})")
        rows.append([label, fmt(name, est[name]), by_lang(f"{fmt(name, lo)} 到 {fmt(name, hi)}{note}",
                                                          f"{fmt(name, lo)} to {fmt(name, hi)}{note}")])
    dataset.print_table([by_lang("系数", "Coefficient"), by_lang("估计", "Estimate"), by_lang(f"95% 区间（自助法 {reps} 次，{unit}，种子 {seed}）",
                                             f"95% interval (bootstrap, {reps} resamples, {unit}, seed {seed})")], rows)
    print()
    print(by_lang(f"两人各自判各档的比例（平均分：甲 {x.mean():.2f}，乙 {y.mean():.2f}）：",
                  f"Share of each score given by the two raters (mean score: A {x.mean():.2f}, B {y.mean():.2f}):"))
    lrow = []
    for v in sorted(set(x.tolist()) | set(y.tolist())):
        n1, n2 = int((x == v).sum()), int((y == v).sum())
        lrow.append([f"{v:g}", by_lang(f"{n1}（{n1 / len(x):.1%}）", f"{n1} ({n1 / len(x):.1%})"), by_lang(f"{n2}（{n2 / len(y):.1%}）", f"{n2} ({n2 / len(y):.1%})")])
    dataset.print_table([by_lang("分数", "Score"), by_lang("甲", "A"), by_lang("乙", "B")], lrow)
    print()
    print(by_lang("切分之后的二分类（Byrt 等人的偏差指数与底率指数；Cicchetti 与 Feinstein 的阳性、阴性一致率）：",
                  "Binary classification after a cut (bias index and prevalence index of Byrt et al.; positive and "
                  "negative agreement of Cicchetti and Feinstein):"))
    brow = []
    for c in cuts:
        r = binary((x >= c).astype(int), (y >= c).astype(int))
        b1, b10, b01, b0 = r["counts"]
        brow.append([by_lang(f"≥{c} 分", f"≥{c} points"), f"{r['prev_1']:.1%} / {r['prev_2']:.1%}", f"{b1}/{b10}/{b01}/{b0}",
                     f"{r['po']:.1%}", f"{r['pe']:.1%}", fmt("kappa", r["kappa"]), fmt("kappa", r["alpha"]),
                     f"{r['pabak']:.2f}", f"{r['bi']:+.3f}", f"{r['pi_idx']:+.3f}",
                     fmt("ppos@", r["p_pos"]), fmt("ppos@", r["p_neg"])])
    dataset.print_table([by_lang("切分", "Cut"), by_lang("判为该类：甲/乙", "In the class: A/B"), by_lang("都判/仅甲/仅乙/都不判", "Both/A only/B only/neither"), by_lang("一致率", "Percent agreement"), by_lang("碰巧一致", "Chance agreement"), "kappa", "alpha",
                         "PABAK", by_lang("偏差指数", "Bias index"), by_lang("底率指数", "Prevalence index"), by_lang("阳性一致", "Positive agreement"), by_lang("阴性一致", "Negative agreement")], brow)
    print(by_lang("  底率越偏（只有很少的样本落在一类里），碰巧一致越高，同样的一致率换来的 kappa 越低；",
                  "  The more extreme the base rate (only a few samples fall in one of the classes), the higher the "
                  "chance agreement, and the lower the kappa for the same percent agreement;"))
    print(by_lang("  这时把阳性一致率与阴性一致率分开报告，比只报一个 kappa 更能看出两人在哪一类上不一致。",
                  "  reporting positive agreement and negative agreement separately then shows better than a single "
                  "kappa on which class the two raters disagree."))
    subsets = []
    if k > 1 and len(x) >= 2 * k:
        print()
        parts = split(len(x), k)
        print(by_lang(f"把 {len(x)} 个样本按顺序轮流分成 {k} 组（第 i 个进第 i mod {k} 组），逐组计算：",
                      f"The {len(x)} samples dealt in order into {k} groups (sample i goes into group i mod {k}), each "
                      "group computed on its own:"))
        srow = []
        for r_, idx in enumerate(parts):
            e = coefficients(x[idx], y[idx], cuts)
            subsets.append(e)
            srow.append([str(r_ + 1), str(len(idx))] + [fmt(n, e[n]) for n, _ in row_names(cuts)])
        dataset.print_table([by_lang("组", "Group"), by_lang("样本数", "Samples")] + [lab for _, lab in row_names(cuts)], srow)
        print(by_lang("  同一对评分者、同一份评分标准，只因为样本不同，几十个样本上的系数就会相差这么多。",
                      "  The same pair of raters and the same rubric: coefficients on a few dozen samples differ this "
                      "much only because the samples differ."))
    return {"est": est, "ci": ci, "subsets": subsets}


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("两名评分者之间的一致性与区间（第 12 章）。",
                                                     "Agreement between two raters, with intervals (Chapter 12)."))
    ap.add_argument("project", nargs="?", help=by_lang("项目目录：data/research（两名专家的 1–5 分）",
                                                       "project directory: data/research (scores 1–5 from two experts)"))
    ap.add_argument("--ratings", help=by_lang("读者自己的评分表（CSV，grader_1、grader_2 两列，可选 task）",
                                              "the reader's own table of scores (CSV, columns grader_1 and grader_2, "
                                              "task optional)"))
    ap.add_argument("--cuts", help=by_lang("切成两类的分数线，逗号分隔（默认 3,5：≥3 合格，≥5 优秀；分数只有 0/1 时默认 1）",
                                           "cut scores for two classes, separated by commas (3,5 by default: ≥3 "
                                           "acceptable, ≥5 excellent; 1 by default when the scores are only 0/1)"))
    ap.add_argument("--groups", type=int, help=by_lang("轮流分成几组看样本少时的波动（随书数据默认 7，读者数据默认不分；0 表示不分）",
                                                       "number of groups dealt in turn, to see the fluctuation with "
                                                       "few samples (7 by default for the companion data, none for the "
                                                       "reader's data; 0 means no groups)"))
    ap.add_argument("--sample", type=int, default=0, help=by_lang("只随机抽这么多个样本，模拟练习的规模（例如 30）",
                                                                  "draw only this many samples at random, to imitate the size "
                                                                  "of the exercise (for example 30)"))
    ap.add_argument("--seed", type=int, default=12, help=by_lang("自助法与抽样的种子（默认 12）",
                                                                 "seed of the bootstrap and of the sampling (12 by default)"))
    ap.add_argument("--reps", type=int, default=2000, help=by_lang("自助法的重抽次数（默认 2000）",
                                                                   "number of bootstrap resamples (2000 by default)"))
    a = ap.parse_args(argv)
    if a.ratings:
        x, y, g = read_ratings(a.ratings)
        title = by_lang(f"{a.ratings}：两名评分者的一致性（读者数据；{len(x)} 个样本）",
                        f"{a.ratings}: agreement between two raters (reader's data; {len(x)} samples)")
        if a.groups is None:
            a.groups = 0
    else:
        if not a.project:
            dataset.fail(by_lang("给出项目目录 data/research，或用 --ratings 给出自己的评分表。",
                                 "give the project directory data/research, or your own table of scores with --ratings."))
        ds = dataset.load(a.project)
        if ds.project != "research":
            dataset.fail(by_lang("随书数据里只有 data/research 有两名评分者的分数；评审模型的两次评分见 judges.py。",
                                 "in the companion data only data/research has scores from two raters; for the two "
                                 "gradings of the judge model, see judges.py."))
        x, y, g = research_scores(ds)
        title = by_lang(f"{ds.name}：两名专家的一致性（{ds.data_label}；主设计，不计基础设施失败；{len(x)} 份报告）",
                        f"{ds.name}: agreement between two experts ({ds.data_label}; main design, infrastructure "
                        f"failures left out; {len(x)} reports)")
        if a.groups is None:
            a.groups = 7
    if a.cuts:
        cuts = [int(c) for c in a.cuts.split(",") if c.strip()]
    elif set(x.tolist()) | set(y.tolist()) <= {0.0, 1.0}:
        cuts = [1]
    else:
        cuts = [3, 5]
    if a.sample:
        u = mulberry32(a.seed)
        order = list(range(len(x)))
        for i in range(len(order) - 1, 0, -1):  # Fisher-Yates，用同一个发生器
            j = int(u() * (i + 1))
            order[i], order[j] = order[j], order[i]
        pick = np.array(sorted(order[: min(a.sample, len(x))]))
        x, y = x[pick], y[pick]
        g = None  # 抽到的样本大多来自不同的任务，逐个重抽
        title += by_lang(f"，随机抽 {len(pick)} 个（种子 {a.seed}）", f", {len(pick)} drawn at random (seed {a.seed})")
        a.groups = 0
    report(x, y, g, cuts, a.groups, a.reps, a.seed, title)


if __name__ == "__main__":
    main(sys.argv[1:])
