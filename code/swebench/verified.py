"""第 18 章：SWE-bench Verified 公开结果矩阵上的题目分析。

数据不随书提供。SWE-bench 的维护者在公开仓库 SWE-bench/experiments 里保存每个提交在
500 个题目上的逐题结果；读者按 README.md 下载到本地，把仓库目录作为参数传给本脚本。
本脚本只读 evaluation/verified/ 下每个提交文件夹里的 per_instance_details.json、
results/results.json 与 metadata.yaml，当作数据解析，不执行其中任何东西。

三个子命令，对应正文与进阶小节的几组数：

  saturation  文件夹与提交的计数、多次尝试的标注；各时间点成功率最高的 k 个提交把
              500 个题目分成全都解决、有的解决、都没解决三类（图 18.5 的数）；前几名
              之间的逐题配对差；把题目随机分成两半时前几名名次的一致程度。
  subsets     在全部提交上拟合 2PL；以 2025 年 7 月 1 日为界，在之前的提交上挑题目
              （中间一段、随机、按信息量），在之后的提交上检验；只用几个提交时估出的
              区分度与全部提交上的估计相差多少。
  rebuild     以 2025 年 9 月 11 日环境镜像重建为界，检验题目功能差异：用 1PL 匹配
              能力、用 2PL 匹配能力、只比较成功率相近的提交。

用法（从仓库根目录运行，参数是下载下来的 experiments 目录）：
  python3 code/swebench/verified.py saturation ../experiments
  python3 code/swebench/verified.py subsets ../experiments
  python3 code/swebench/verified.py rebuild ../experiments

名次：成功率相同时，日期早的排在前面（文件夹名以日期开头，按名字排序后稳定排序）。
秩相关用 Spearman 相关，相等的值取平均秩（items.spearman）。随机部分都用固定种子。
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from math import erfc, sqrt
from statistics import NormalDist

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "stats"))
import dataset  # noqa: E402
import items  # noqa: E402
from lang import by_lang  # noqa: E402

RELEASE = 20240813  # SWE-bench Verified 发布的日期
CUTS = [20241231, 20250331, 20250630, 20250930, 20251231, 20260331]  # 图 18.5 的时间点
SPLIT = 20250701  # subsets：之前的提交挑题目，之后的检验
REBUILD = 20250911  # rebuild：环境镜像重建的日期
# 500 个题目的 Bonferroni 校正：双侧 0.05 / 500，即 |z| 超过标准正态的 1 − 0.00005 分位数，
# 3.8906（不取整，输出时显示三位小数 3.891）。
Z_CUT = NormalDist().inv_cdf(1 - 0.05 / 500 / 2)


def load(repo: str) -> dict:
    """读 experiments 仓库，返回题目 × 提交的 0/1 矩阵与每个提交的信息。

    有 per_instance_details.json 的，取其中 resolved 为真的题目；否则取
    results/results.json 的 resolved 列表；两者都没有的文件夹不计。元数据里写了成功率、
    又与逐题结果差 0.5 个百分点以上的提交，逐题结果与它自己的记录对不上，也不计。"""
    root = os.path.join(repo, "evaluation", "verified")
    if not os.path.isdir(root):
        dataset.fail(by_lang(f"{root} 不存在：参数应当是下载下来的 SWE-bench/experiments 仓库目录",
                             f"{root} does not exist: the argument is the downloaded directory of the "
                             "SWE-bench/experiments repository"))
    names, solved, meta_rate, attempts, universe, folders, empty = [], [], [], [], set(), 0, []
    for name in sorted(os.listdir(root)):
        d = os.path.join(root, name)
        if not os.path.isdir(d):
            continue
        folders += 1
        res = None
        p_inst, p_res = os.path.join(d, "per_instance_details.json"), os.path.join(d, "results", "results.json")
        if os.path.exists(p_inst):
            with open(p_inst, encoding="utf-8") as f:
                j = json.load(f)
            res = {k for k, v in j.items() if isinstance(v, dict) and v.get("resolved")}
            universe |= set(j)
        elif os.path.exists(p_res):
            with open(p_res, encoding="utf-8") as f:
                j = json.load(f)
            if isinstance(j, dict) and isinstance(j.get("resolved"), list):
                res = set(j["resolved"])
        if res is None:
            empty.append(name)
            continue
        txt = ""
        p_meta = os.path.join(d, "metadata.yaml")
        if os.path.exists(p_meta):
            with open(p_meta, encoding="utf-8") as f:
                txt = f.read()
        r = re.search(r"\n\s*resolved:\s*([0-9.]+)", txt)
        t = re.search(r"\n\s*attempts:\s*'?([^'\n]+?)'?\s*\n", txt)
        names.append(name)
        solved.append(res)
        meta_rate.append(float(r.group(1)) if r else None)
        attempts.append(t.group(1).strip() if t else None)
    ids = sorted(universe)
    if len(ids) != 500:
        dataset.fail(by_lang(f"逐题结果里有 {len(ids)} 个题目，不是 500 个：仓库的版本可能不同",
                             f"the per-instance results have {len(ids)} items instead of 500: the version of the "
                             "repository may be a different one"))
    pos = {t: i for i, t in enumerate(ids)}
    Y = np.zeros((len(ids), len(names)))
    for j, res in enumerate(solved):
        for t in res:
            if t in pos:
                Y[pos[t], j] = 1.0
    rate = Y.mean(0)
    bad = [j for j, m in enumerate(meta_rate) if m is not None and abs(rate[j] * 100 - m) > 0.5]
    keep = [j for j in range(len(names)) if j not in set(bad)]
    return {
        "Y": Y[:, keep], "names": [names[j] for j in keep], "ids": ids,
        "dates": np.array([int(names[j][:8]) for j in keep]), "rate": rate[keep],
        "attempts": [attempts[j] for j in keep], "folders": folders, "empty": empty,
        "with_results": len(names), "dropped": [(names[j], rate[j] * 100, meta_rate[j]) for j in bad],
    }


def best(rate: np.ndarray, cols: np.ndarray, k: int) -> np.ndarray:
    """cols 中成功率最高的 k 个；成功率相同时日期早的在前（cols 按名字、即按日期排好）。"""
    cols = np.sort(cols)
    return cols[np.argsort(-rate[cols], kind="stable")][:k]


def split_half(Y: np.ndarray, cols: np.ndarray, reps: int, seed: int) -> float:
    """把题目随机分成两半，各给 cols 排一次名，两个名次的 Spearman 相关的平均。"""
    rng = np.random.default_rng(seed)
    I = Y.shape[0]
    out = []
    for _ in range(reps):
        perm = rng.permutation(I)
        h1, h2 = perm[: I // 2], perm[I // 2:]
        out.append(items.spearman(Y[np.ix_(h1, cols)].mean(0), Y[np.ix_(h2, cols)].mean(0)))
    return float(np.nanmean(out))


def tags(att: list) -> str:
    c: dict[str, int] = {}
    for x in att:
        key = by_lang("未标注", "not labeled") if x is None else (by_lang("1 次", "1 attempt") if x == "1" else by_lang(f"{x} 次", f"{x} attempts"))
        c[key] = c.get(key, 0) + 1
    return by_lang("，", ", ").join(by_lang(f"{k} {v} 个", f"{k}: {v}") for k, v in sorted(c.items()))


def saturation(d: dict) -> None:
    Y, rate, dates, names = d["Y"], d["rate"], d["dates"], d["names"]
    S = len(names)
    print(by_lang(f"evaluation/verified 下 {d['folders']} 个文件夹；{d['with_results']} 个有逐题结果"
                  f"（{len(d['empty'])} 个没有）；逐题结果与元数据对不上、不计的 {len(d['dropped'])} 个：",
                  f"{d['folders']} folders under evaluation/verified; {d['with_results']} have per-instance results ({len(d['empty'])} "
                  f"have none); {len(d['dropped'])} left out because the per-instance results and the metadata do "
                  "not match:"))
    for name, r, m in d["dropped"]:
        print(by_lang(f"  {name}：逐题结果 {r:.1f}%，元数据 {m}%", f"  {name}: per-instance results {r:.1f}%, metadata {m}%"))
    post = dates >= RELEASE
    print(by_lang(f"计入 {S} 个提交，其中 Verified 发布（{RELEASE}）之后的 {post.sum()} 个，之前的 {(~post).sum()} 个"
                  f"（之前的最高 {rate[~post].max() * 100:.1f}%）",
                  f"{S} submissions counted, {post.sum()} of them after the release of Verified ({RELEASE}) and "
                  f"{(~post).sum()} before it (the highest of those before: {rate[~post].max() * 100:.1f}%)"))
    print(by_lang(f"元数据里的尝试次数：全部 {S} 个提交中 {tags(d['attempts'])}",
                  f"Number of attempts in the metadata: of all {S} submissions, {tags(d['attempts'])}"))
    print(by_lang("（每个提交每个题目只报一个结果；标注为多次尝试的提交在内部做了不止一次，报的是最后选定的那次）",
                  "(each submission reports one result per item; submissions labeled with several attempts worked on "
                  "an item more than once internally and report the one finally chosen)"))
    print(by_lang(f"{S} 个提交里一个都没解决的题目：{int((Y.sum(1) == 0).sum())} 个；全都解决的：{int((Y.sum(1) == S).sum())} 个",
                  f"Items that none of the {S} submissions resolved: {int((Y.sum(1) == 0).sum())}; items that all of "
                  f"them resolved: {int((Y.sum(1) == S).sum())}"))

    print()
    print(by_lang("截至各时间点、Verified 发布之后的提交里成功率最高的 k 个，把 500 个题目分成三类：",
                  "The k submissions with the highest success rate up to each date, among those after the release of "
                  "Verified, divide the 500 items into three classes:"))
    for k in [5, 10, 20]:
        rows = []
        for cut in CUTS:
            cols = np.where(post & (dates <= cut))[0]
            top = best(rate, cols, k)
            s = Y[:, top].sum(1)
            rows.append([str(cut), len(cols), f"{rate[top].min() * 100:.1f}–{rate[top].max() * 100:.1f}%",
                         int((s == k).sum()), int(((s > 0) & (s < k)).sum()), int((s == 0).sum())])
        print(by_lang(f"前 {k} 名：", f"Top {k}:"))
        dataset.print_table([by_lang("截至", "Up to"), by_lang("提交数", "Submissions"), by_lang("成功率范围", "Range of success rates"), by_lang("全都解决", "All resolve"), by_lang("有的解决", "Some resolve"), by_lang("都没解决", "None resolve")], rows)
    late = np.where(dates > CUTS[-1])[0]
    if len(late):
        print(by_lang("最后一个时间点之后的提交：", "Submissions after the last date: ") + by_lang("；", "; ").join(f"{names[j]} {rate[j] * 100:.1f}%" for j in late))

    cols = np.where(post & (dates <= CUTS[-1]))[0]
    top = best(rate, cols, 20)
    print()
    print(by_lang(f"截至 {CUTS[-1]} 的前 20 名：", f"Top 20 up to {CUTS[-1]}: ") + by_lang("，", ", ").join(f"{rate[j] * 100:.1f}" for j in top))
    print(by_lang("第 1 名与第 k 名的逐题配对差（百分点，95% 区间按正态近似；结果不同的题目数）：",
                  "Paired difference per item between number 1 and number k (percentage points, 95% interval by normal "
                  "approximation; number of items with different results):"))
    rows = []
    for j in [1, 4, 9, 19]:
        x = Y[:, top[0]] - Y[:, top[j]]
        m, se = x.mean(), x.std(ddof=1) / sqrt(len(x))
        rows.append([by_lang(f"#1 对 #{j + 1}", f"#1 vs #{j + 1}"), f"{m * 100:+.1f}", by_lang(f"{(m - 1.96 * se) * 100:+.1f} 到 {(m + 1.96 * se) * 100:+.1f}",
                                                                  f"{(m - 1.96 * se) * 100:+.1f} to {(m + 1.96 * se) * 100:+.1f}"), int((x != 0).sum())])
    dataset.print_table([by_lang("比较", "Comparison"), by_lang("差", "Difference"), by_lang("95% 区间", "95% interval"), by_lang("结果不同", "Different results")], rows)
    print(by_lang("把 500 个题目随机分成两半（各 250 个），各给前 k 名排一次名，两个名次的秩相关（1000 次的平均），",
                  "The 500 items split at random into two halves (250 each), the top k ranked on each half, and the "
                  "rank correlation of the two rankings (mean of 1000 splits),"))
    print(by_lang("以及按 Spearman-Brown 推到 500 个题目：", "and its extension to 500 items by Spearman-Brown:"))
    rows = []
    for k in [10, 20]:
        h = split_half(Y, top[:k], 1000, seed=0)
        rows.append([by_lang(f"前 {k} 名（{rate[top[:k]].min() * 100:.1f}–{rate[top[:k]].max() * 100:.1f}%）",
                             f"top {k} ({rate[top[:k]].min() * 100:.1f}–{rate[top[:k]].max() * 100:.1f}%)"), f"{h:.2f}", f"{2 * h / (1 + h):.2f}"])
    dataset.print_table(["", by_lang("两半之间", "Between halves"), by_lang("推到 500 个题目", "For 500 items")], rows)
    att = [d["attempts"][j] for j in top[:10]]
    print(by_lang("前 10 名的尝试次数标注：", "Labeled number of attempts of the top 10: ") + tags(att))


def subsets(d: dict) -> None:
    Y, rate, dates = d["Y"], d["rate"], d["dates"]
    I, S = Y.shape
    one = np.ones_like(Y)
    f = items.fit_2pl(Y, one)
    print(by_lang(f"在全部 {S} 个提交上拟合 2PL（能力标准化后）：a 的中位数 {np.median(f['a']):.2f}，"
                  f"10% 到 90% 分位 {np.quantile(f['a'], .1):.2f} 到 {np.quantile(f['a'], .9):.2f}，a 为负的 {(f['a'] < 0).sum()} 个",
                  f"2PL fitted on all {S} submissions (ability standardized): median of a {np.median(f['a']):.2f}, 10% "
                  f"to 90% quantiles {np.quantile(f['a'], .1):.2f} to {np.quantile(f['a'], .9):.2f}, a negative for "
                  f"{(f['a'] < 0).sum()} items"))

    old, new = np.where(dates < SPLIT)[0], np.where(dates >= SPLIT)[0]
    p_old = Y[:, old].mean(1)
    band = np.where((p_old >= .3) & (p_old <= .7))[0]
    k = len(band)
    fo = items.fit_2pl(Y[:, old], one[:, old])
    newtop = best(rate, new, 20)
    print()
    print(by_lang(f"{SPLIT} 之前的 {len(old)} 个提交挑题目，之后的 {len(new)} 个检验"
                  f"（成功率 {rate[new].min() * 100:.1f}% 到 {rate[new].max() * 100:.1f}%）；"
                  f"新提交里的前 20 名 {rate[newtop].min() * 100:.1f}% 到 {rate[newtop].max() * 100:.1f}%",
                  f"The {len(old)} submissions before {SPLIT} choose the items, and the {len(new)} after it are the "
                  f"test (success rates {rate[new].min() * 100:.1f}% to {rate[new].max() * 100:.1f}%); the top 20 of "
                  f"the new submissions {rate[newtop].min() * 100:.1f}% to {rate[newtop].max() * 100:.1f}%"))
    print(by_lang(f"按旧提交的成功率留在 30% 到 70% 之间的题目：{k} 个",
                  f"Items with a success rate between 30% and 70% on the old submissions: {k}"))
    fid = lambda sel, grp: items.spearman(Y[np.ix_(sel, grp)].mean(0), rate[grp])
    rows = [[by_lang("中间一段（30% 到 70%）", "Middle band (30% to 70%)"), f"{fid(band, new):.3f}", f"{fid(band, newtop):.3f}", f"{p_old[band].mean():.2f}"]]
    th_top = float(np.sort(fo["theta"])[-5:].mean())
    for label, th in [(by_lang("信息量最大（旧提交的平均能力处）",
                               "Most informative (at the mean ability of the old submissions)"), 0.0), (by_lang(f"信息量最大（旧提交里最强 5 个的能力 {th_top:+.2f} 处）",
                                                          "Most informative (at the ability of the 5 strongest old "
                                                          f"submissions, {th_top:+.2f})"), th_top)]:
        info = items.information(fo, np.array([th]))[:, 0]
        sel = np.argsort(-np.nan_to_num(info), kind="stable")[:k]
        rows.append([label, f"{fid(sel, new):.3f}", f"{fid(sel, newtop):.3f}", f"{p_old[sel].mean():.2f}"])
    rng = np.random.default_rng(0)
    rs = np.array([(fid(s, new), fid(s, newtop)) for s in (rng.choice(I, k, replace=False) for _ in range(500))])
    rows.append([by_lang(f"同样大小的随机子集（500 次的平均；5% 分位）",
                         "Random subsets of the same size (mean of 500; 5% quantile)"), by_lang(f"{rs[:, 0].mean():.3f}（{np.quantile(rs[:, 0], .05):.3f}）",
                                                       f"{rs[:, 0].mean():.3f} ({np.quantile(rs[:, 0], .05):.3f})"),
                 by_lang(f"{rs[:, 1].mean():.3f}（{np.quantile(rs[:, 1], .05):.3f}）",
                         f"{rs[:, 1].mean():.3f} ({np.quantile(rs[:, 1], .05):.3f})"), ""])
    print(by_lang(f"用 {k} 个题目给新提交排名，与用全部 {I} 个题目的排名的秩相关：",
                  f"Ranking the new submissions on {k} items, rank correlation with the ranking on all {I} items:"))
    dataset.print_table([by_lang("挑法", "Choice"), by_lang("全部新提交", "All new submissions"), by_lang("新提交的前 20 名", "Top 20 of the new ones"), by_lang("旧提交上的平均成功率", "Mean success rate on the old ones")], rows)
    print(by_lang(f"新提交的前 20 名，两半各 {I // 2} 个题目分别排名，两半之间的秩相关（500 次的平均）：{split_half(Y, newtop, 500, seed=1):.3f}",
                  f"Top 20 of the new submissions, ranked separately on two halves of {I // 2} items each, rank "
                  f"correlation between the halves (mean of 500 splits): {split_half(Y, newtop, 500, seed=1):.3f}"))

    print()
    print(by_lang("只用几个提交估 2PL，a 与全部提交上的估计的相关（100 次的平均；只算在这几个提交上有成有败的题目）：",
                  "2PL estimated from only a few submissions, correlation of a with the estimate from all submissions "
                  "(mean of 100 draws; only items with both successes and failures on these few submissions):"))
    rows = []
    rng = np.random.default_rng(1)
    order = np.argsort(dates, kind="stable")
    for label, S_, window in [(by_lang("随机 6 个", "6 at random"), 6, None), (by_lang("随机 20 个", "20 at random"), 20, None), (by_lang("随机 50 个", "50 at random"), 50, None),
                              (by_lang("日期相邻的 30 个里取 6 个", "6 out of 30 with adjacent dates"), 6, 30), (by_lang("日期相邻的 30 个里取 20 个",
                                                                    "20 out of 30 with adjacent dates"), 20, 30)]:
        ca, nmix = [], []
        for _ in range(100):
            if window:
                start = rng.integers(0, S - window)
                cols = rng.choice(order[start:start + window], S_, replace=False)
            else:
                cols = rng.choice(S, S_, replace=False)
            fs = items.fit_2pl(Y[:, cols], one[:, cols])
            s = Y[:, cols].sum(1)
            mix = (s > 0) & (s < S_)
            ca.append(np.corrcoef(f["a"][mix], fs["a"][mix])[0, 1])
            nmix.append(mix.sum())
        rows.append([label, f"{np.mean(ca):.2f}", by_lang(f"{np.quantile(ca, .1):.2f} 到 {np.quantile(ca, .9):.2f}",
                                                          f"{np.quantile(ca, .1):.2f} to {np.quantile(ca, .9):.2f}"), f"{np.mean(nmix):.0f}"])
    dataset.print_table([by_lang("提交", "Submissions"), by_lang("a 的相关", "Correlation of a"), by_lang("10% 到 90%", "10% to 90%"), by_lang("有成有败的题目", "Items with both")], rows)
    print(by_lang("（许多提交共用模型或 harness，列与列之间并不独立，全部提交上的标准误偏小）",
                  "(many submissions share a model or a harness, so the columns are not independent and the standard "
                  "errors from all submissions are too small)"))


def rebuild(d: dict) -> None:
    Y, rate, dates, ids = d["Y"], d["rate"], d["dates"], d["ids"]
    after = dates >= REBUILD
    print(by_lang(f"以 {REBUILD} 为界：之前 {(~after).sum()} 个提交（平均成功率 {rate[~after].mean():.3f}），"
                  f"之后 {after.sum()} 个（{rate[after].mean():.3f}）",
                  f"Split at {REBUILD}: {(~after).sum()} submissions before (mean success rate {rate[~after].mean():.3f}), "
                  f"{after.sum()} after ({rate[after].mean():.3f})"))
    print(by_lang(f"gamma 与 z 为正，表示这个题目在重建之后比各题目共同的变化更难；|z| > {Z_CUT:.3f}（0.05 / 500，双侧）才算检出。",
                  "A positive gamma and z mean that this item became harder after the rebuild than the change common "
                  f"to all items would make it; it counts as detected only if |z| > {Z_CUT:.3f} (0.05 / 500, two-sided)."))

    r = items.dif_items(Y, np.ones_like(Y), after)
    hit = np.where(np.abs(r["z"]) > Z_CUT)[0]
    hit = hit[np.argsort(-np.abs(r["z"][hit]))]
    f = items.fit_2pl(Y, np.ones_like(Y))
    med = np.median(f["a"])
    print()
    print(by_lang(f"用 1PL 匹配能力（items.dif_items）：检出 {len(hit)} 个，其中在重建之后更难的 {(r['gamma'][hit] > 0).sum()} 个；"
                  f"它们的 2PL a 低于中位数 {med:.2f} 的 {(f['a'][hit] < med).sum()} 个",
                  f"Ability matched with 1PL (items.dif_items): {len(hit)} detected, {(r['gamma'][hit] > 0).sum()} of "
                  f"them harder after the rebuild; {(f['a'][hit] < med).sum()} of them have a 2PL a below the median of "
                  f"{med:.2f}"))

    # 2PL 匹配：a、c、theta 取全部提交上的 2PL 估计，每个题目只多一个参数 gamma
    eta = f["a"][:, None] * f["theta"][None, :] + f["c"][:, None]
    g = np.zeros(Y.shape[0])
    x = after.astype(float)
    for _ in range(200):
        p = items.expit(eta - g[:, None] * x[None, :])
        grad = -((Y - p) * x).sum(1)
        h = (p * (1 - p) * x).sum(1) + 1e-9
        step = np.clip(grad / h, -1, 1)
        g += step
        if np.abs(step).max() < 1e-9:
            break
    p = items.expit(eta - g[:, None] * x[None, :])
    z2 = g / (1 / np.sqrt((p * (1 - p) * x).sum(1) + 1e-9))
    print(by_lang(f"用 2PL 匹配能力：检出 {(np.abs(z2) > Z_CUT).sum()} 个；|z| 最大的是 {ids[int(np.argmax(np.abs(z2)))]}（z {z2[np.argmax(np.abs(z2))]:+.2f}）",
                  f"Ability matched with 2PL: {(np.abs(z2) > Z_CUT).sum()} detected; the largest |z| is "
                  f"{ids[int(np.argmax(np.abs(z2)))]} (z {z2[np.argmax(np.abs(z2))]:+.2f})"))

    band = (rate >= .6) & (rate <= .8)
    A, B = band & ~after, band & after
    pa, pb = Y[:, A].mean(1), Y[:, B].mean(1)
    pp = (Y[:, A].sum(1) + Y[:, B].sum(1)) / (A.sum() + B.sum())
    z3 = (pa - pb) / (np.sqrt(pp * (1 - pp) * (1 / A.sum() + 1 / B.sum())) + 1e-12)
    chance = 500 * erfc(3 / sqrt(2))
    print()
    print(by_lang(f"只比较成功率在 60% 到 80% 之间的提交：之前 {A.sum()} 个（平均 {rate[A].mean():.3f}），之后 {B.sum()} 个（{rate[B].mean():.3f}）；"
                  "两个成功率的 z 检验，正数表示之后更难",
                  f"Only submissions with a success rate between 60% and 80%: {A.sum()} before (mean "
                  f"{rate[A].mean():.3f}), {B.sum()} after ({rate[B].mean():.3f}); z test of two success rates, "
                  "positive means harder after"))
    print(by_lang(f"  检出 {(np.abs(z3) > Z_CUT).sum()} 个（之后更难 {(z3 > Z_CUT).sum()}，更容易 {(z3 < -Z_CUT).sum()}）；"
                  f"|z| > 3 的 {(np.abs(z3) > 3).sum()} 个（之后更难 {(z3 > 3).sum()}，更容易 {(z3 < -3).sum()}）；"
                  f"如果提交彼此独立，纯属偶然只应有约 {chance:.1f} 个",
                  f"  {(np.abs(z3) > Z_CUT).sum()} detected ({(z3 > Z_CUT).sum()} harder after, {(z3 < -Z_CUT).sum()} "
                  f"easier); {(np.abs(z3) > 3).sum()} with |z| > 3 ({(z3 > 3).sum()} harder after, {(z3 < -3).sum()} "
                  f"easier); if the submissions were independent of each other, only about {chance:.1f} would be "
                  "expected by chance alone"))
    o = np.argsort(-np.abs(z3), kind="stable")
    dataset.print_table([by_lang("题目", "Item"), by_lang("之前", "Before"), by_lang("之后", "After"), "z"], [[ids[i], f"{pa[i]:.2f}", f"{pb[i]:.2f}", f"{z3[i]:+.2f}"] for i in o[:8]])
    print(by_lang(f"1PL 检出的 {len(hit)} 个题目，在这些成功率相近的提交里：之后更低的 {(pb[hit] < pa[hit]).sum()} 个",
                  f"The {len(hit)} items detected with 1PL, on these submissions of similar success rate: "
                  f"{(pb[hit] < pa[hit]).sum()} are lower after"))
    dataset.print_table([by_lang("题目", "Item"), "1PL gamma", "1PL z", "2PL a", by_lang("全部：之前", "All: before"), by_lang("之后", "After"), by_lang("相近的提交：之前",
                                                                                     "Similar submissions: before"), by_lang("之后", "After")],
                        [[ids[i], f"{r['gamma'][i]:+.2f}", f"{r['z'][i]:+.2f}", f"{f['a'][i]:.2f}",
                          f"{Y[i, ~after].mean():.2f}", f"{Y[i, after].mean():.2f}", f"{pa[i]:.2f}", f"{pb[i]:.2f}"] for i in hit])


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("第 18 章：SWE-bench Verified 公开结果矩阵上的题目分析（数据由读者自己下载）",
                                                     "Chapter 18: item analysis on the public result matrix of "
                                                     "SWE-bench Verified (the reader downloads the data)"))
    ap.add_argument("command", choices=["saturation", "subsets", "rebuild"])
    ap.add_argument("repo", help=by_lang("下载下来的 SWE-bench/experiments 仓库目录",
                                         "downloaded SWE-bench/experiments repository"))
    a = ap.parse_args(argv)
    d = load(a.repo)
    print(by_lang(f"SWE-bench Verified 公开结果（{a.repo}；只读逐题结果与元数据）",
                  f"Public results of SWE-bench Verified ({a.repo}; only per-instance results and metadata are read)"))
    print()
    {"saturation": saturation, "subsets": subsets, "rebuild": rebuild}[a.command](d)


if __name__ == "__main__":
    main(sys.argv[1:])
