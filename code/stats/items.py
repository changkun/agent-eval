"""第 18 章：题目层面的分析。

本章把任务称为题目。结果矩阵的一行是一个题目，一列是一个被测系统，格中是这个系统
在这个题目上的成功率（不计基础设施失败的试验）。改进版本（M2-H1+、P3+）也占一列；
它和自己的基础版本行为相近，两列并不独立。从矩阵读出每个题目的：

  难度    各系统成功率的均值；越低越难。
  区分度  这个题目的成功率与系统在其余题目上的平均成功率之间的相关（校正后的题目与
          总分相关）。强系统做对、弱系统做错的题目区分度高；接近零的题目不区分系统；
          为负的题目奖励了强系统不走的捷径，或者测的是另一种能力。只有几个系统时，
          这个相关本身很不稳定：4 个系统时，一个与能力毫无关系的题目，相关落在 -0.5
          以下的机会是 25%。

再标出值得人工复查的题目：所有系统都失败、几乎所有试验都成功、区分度为负、与项目
反应模型拟合差（结果跟着某个系统走，不跟着能力走）、基础设施失败占多数、评分者分歧
大。标记只是复查的线索：一个被标记的题目可能有缺陷，也可能只是很难或已经饱和，结论
要靠读这些题目的轨迹与评分器得出；反过来，有的缺陷在结果矩阵上看不出来。

进阶小节用两参数逻辑斯谛模型（2PL）同时估计题目难度 b、区分度 a 与系统能力 theta：

  P(成功) = sigmoid(a_i (theta_s - b_i))

本脚本用 numpy 拟合：对每格的成功次数用二项似然，给参数加上弱的正态先验（系统与
题目都少时，没有先验的估计不稳定；全部失败的题目没有先验时 b 是无穷大），在题目参数
与系统能力之间交替做牛顿迭代。拟合时区分度写成 a_i theta_s + c_i；拟合完把能力的
刻度定为这几个系统的均值 0、标准差 1，再换算出 a 与 b = -c / a（a 接近零时 b 没有
意义，不给出）。所以 b 的单位是“这批系统能力的一个标准差”，换一批系统，刻度就变；
不同批次之间要靠共同的题目（锚题）链接，见 --link。锚题最多取题目数减 2 个：两个版本除了
锚题还要各有自己的题目，才算一次轮换。

拟合差的检验用每个题目的 Pearson 卡方，参照分布由参数自助法得到：按拟合出的概率
重抽每一格的成功次数、重新拟合，重复 5000 次（FIT_BOOT），数重抽的卡方有多少次不小于观测值。
每格只有几次试验，卡方远离它的渐近分布，所以不用卡方表。

长期经营的期末资金是连续结果：难度用平均期末资金表示，区分度用同样的相关，不拟合
项目反应模型，另外标出所有系统都没有超过基线的情景。开放式研究以两名专家评分的均值
不低于 3 为合格。

用法：
  python3 code/stats/items.py data/coding
  python3 code/stats/items.py data/travel --all            # 列出全部题目
  python3 code/stats/items.py data/coding --subset 20      # 信息量最大的 20 个题目
  python3 code/stats/items.py data/coding --band 0.3,0.7   # 只留成功率（各系统成功率的平均）在 30%–70% 的题目
  python3 code/stats/items.py data/coding --link 20        # 两个版本共用 20 个锚题时的链接
  python3 code/stats/items.py data/coding --dif            # 宽松与标准资源配置之间的题目功能差异
  python3 code/stats/items.py --simulate 60,6,5            # 在已知真值的 2PL 模拟里看估计稳不稳
  python3 code/stats/items.py data/coding --redraw 200     # 按 truth.json 重抽试验，数标记规则的命中与误报

--redraw 读 truth.json：它检验的是标记规则本身，不分析数据，与 coverage.py 相同。
"""

from __future__ import annotations

import argparse
import json
import os
import sys

import numpy as np

import dataset

FIT_BOOT = 5000  # 参数自助法的重抽次数：p 值的最小单位 1/5001 要远小于 0.05 / 题目数
SD_A, SD_C, SD_THETA = 1.0, 2.0, 1.0  # 先验：a ~ N(1, 1)，c ~ N(0, 2²)，theta ~ N(0, 1)
FEW_SYSTEMS = 4  # 系统不多于这个数时，两参数模型的列只为列全，输出里提醒不要读


def expit(x: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-np.clip(x, -30, 30)))


def result_matrix(ds: dataset.Dataset, block: np.ndarray | None = None,
                  infra: str = "exclude") -> tuple[list[str], list[str], np.ndarray, np.ndarray]:
    """题目 × 被测系统的结果之和与有效试验数（默认主设计）。二元结果的“和”就是成功
    次数；长期经营是期末资金之和。中断的试验按第 7 章的规则：infra="exclude" 全部不计；
    "fail" 把超时和内存不足记为失败（结果记 0），接口限流和仿真器出错仍不计。"""
    if ds.project == "research":
        m = dataset.outcome(ds, "expert_mean")
        y = np.where(np.isnan(m), np.nan, (m >= 3).astype(float))
    else:
        y = dataset.outcome(ds)
    base = dataset.main_block(ds) if block is None else block
    if infra == "fail":
        y = np.where(dataset.limit_like(ds), 0.0, y)
        mask = base & ~dataset.rerun_only(ds)
    else:
        mask = base & ~dataset.infra(ds)
    systems, tasks, total, count = dataset.cells(ds, y, mask)
    return tasks, systems, total.T, count.T


def classical(k: np.ndarray, n: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """每个题目的难度（各系统成功率的均值）与校正后的题目与总分相关。"""
    rate = np.divide(k, n, out=np.full(k.shape, np.nan), where=n > 0)
    filled = np.where(np.isnan(rate), np.nanmean(rate, axis=1, keepdims=True), rate)
    difficulty = filled.mean(axis=1)
    total = filled.sum(axis=0)
    disc = np.empty(len(filled))
    for i in range(len(filled)):
        rest = (total - filled[i]) / (len(filled) - 1)
        x = filled[i]
        disc[i] = 0.0 if x.std() < 1e-12 or rest.std() < 1e-12 else float(np.corrcoef(x, rest)[0, 1])
    return filled, difficulty, disc


def null_r_below(r: float, systems: int) -> float:
    """S 个系统时，一个与能力无关的题目，题目与总分的相关不大于 r 的概率：独立正态
    假定下，r 的密度正比于 (1 - r²)^((S - 4) / 2)。用数值积分。"""
    x = np.linspace(-1, 1, 200001)[1:-1]
    f = (1 - x**2) ** ((systems - 4) / 2)
    cdf = np.cumsum(f) / f.sum()
    return float(np.interp(r, x, cdf))


def infra_share(ds: dataset.Dataset, tasks: list[str]) -> np.ndarray:
    """每个题目的试验中基础设施失败的比例（主设计）。"""
    mask = dataset.main_block(ds)
    inf = dataset.infra(ds)
    col = ds.trials["task"]
    return np.array([float(inf[mask & (col == t)].mean()) for t in tasks])


def disagreement(ds: dataset.Dataset, tasks: list[str]) -> np.ndarray | None:
    """每个题目上两个评分结果不一致的比例：旅行预订看评审模型的两次评分，开放式研究
    看两名专家的评分相差 2 分及以上。没有重复评分的项目返回 None。"""
    t = ds.trials
    mask = dataset.main_block(ds) & ~dataset.infra(ds)
    if ds.project == "travel":
        d = (t["judge_1"] != t["judge_2"]).astype(float)
    elif ds.project == "research":
        d = (np.abs(t["expert_1"] - t["expert_2"]) >= 2).astype(float)
    else:
        return None
    return np.array([float(d[mask & (t["task"] == x)].mean()) for x in tasks])


# ---------------------------------------------------------------------------------------
# 两参数逻辑斯谛模型


def _newton(k, n, a, c, theta, iters, tol=1e-7):
    """惩罚似然的交替牛顿迭代。k、n 的形状是 (..., 题目, 系统)，前面可以有批次维
    （参数自助法一次拟合许多份重抽的数据）。对数后验在 (a_i, c_i) 上是凹的，在
    theta_s 上也是凹的，每一块各走一个牛顿步。"""
    it = 0
    for it in range(1, iters + 1):
        th = theta[..., None, :]
        p = expit(a[..., :, None] * th + c[..., :, None])
        r, w = k - n * p, n * p * (1 - p)
        ga = (r * th).sum(-1) - (a - 1) / SD_A**2
        gc = r.sum(-1) - c / SD_C**2
        haa = -(w * th**2).sum(-1) - 1 / SD_A**2
        hac = -(w * th).sum(-1)
        hcc = -w.sum(-1) - 1 / SD_C**2
        det = haa * hcc - hac**2
        da = (hcc * ga - hac * gc) / det
        dc = (-hac * ga + haa * gc) / det
        a, c = a - da, c - dc
        p = expit(a[..., :, None] * th + c[..., :, None])
        g = (a[..., :, None] * (k - n * p)).sum(-2) - theta / SD_THETA**2
        h = -(a[..., :, None] ** 2 * n * p * (1 - p)).sum(-2) - 1 / SD_THETA**2
        dt = g / h
        theta = theta - dt
        if max(np.abs(da).max(), np.abs(dc).max(), np.abs(dt).max()) < tol:
            break
    return a, c, theta, it


def fit_2pl(k: np.ndarray, n: np.ndarray, iters: int = 2000) -> dict:
    """两参数逻辑斯谛模型的惩罚似然拟合。k、n：题目 × 系统的成功次数与试验数。

    先验：a ~ N(1, 1)（允许为负，才能发现区分度为负的题目），c ~ N(0, 2²)，
    theta ~ N(0, 1)。系统能力的初值取各系统总成功率的 logit 并标准化。拟合完把能力
    标准化为均值 0、标准差 1，a、c 随之换算。返回 a、b、它们的标准误（把能力当作
    已知，由题目参数一块的 Fisher 信息得到）、theta 与它的标准误（把题目参数当作已知），
    以及内部尺度上的参数（重抽时作初值）。"""
    I, S = k.shape
    rate = (k.sum(0) + 0.5) / (n.sum(0) + 1)
    lg = np.log(rate / (1 - rate))
    theta0 = (lg - lg.mean()) / (lg.std() + 1e-9)
    a, c, theta, it = _newton(k, n, np.ones(I), np.zeros(I), theta0, iters)
    p = expit(a[:, None] * theta[None, :] + c[:, None])
    w = n * p * (1 - p)
    haa = (w * theta**2).sum(1) + 1 / SD_A**2
    hac = (w * theta).sum(1)
    hcc = w.sum(1) + 1 / SD_C**2
    det = haa * hcc - hac**2
    va, vc, vac = hcc / det, haa / det, -hac / det
    m, s = theta.mean(), theta.std()
    a_s, c_s = a * s, c + a * m
    ok = np.abs(a_s) > 0.2
    b = np.where(ok, -c_s / np.where(ok, a_s, 1), np.nan)
    # b = -c_s / a_s；delta 法：Var(b) ≈ (Var(c_s) + b² Var(a_s) + 2 b Cov(a_s, c_s)) / a_s²
    va_s, vc_s, vac_s = va * s**2, vc + m**2 * va + 2 * m * vac, s * (vac + m * va)
    bb = np.where(ok, b, 0)
    se_b = np.where(ok, np.sqrt(np.maximum(vc_s + bb**2 * va_s + 2 * bb * vac_s, 0)) / np.where(ok, np.abs(a_s), 1), np.nan)
    # 能力的标准误：能力一块的 Fisher 信息 sum_i a_i² w_si 加上先验的曲率，把题目参数当作已知
    se_t = 1 / np.sqrt((a[:, None] ** 2 * w).sum(0) + 1 / SD_THETA**2) / s
    return {"a": a_s, "c": c_s, "b": b, "se_a": np.sqrt(va_s), "se_b": se_b, "theta": (theta - m) / s, "se_theta": se_t,
            "raw": (a, c, theta), "iters": it, "converged": it < iters}


def prob(fit: dict) -> np.ndarray:
    """拟合出的每格成功概率（题目 × 系统）。"""
    a, c, theta = fit["raw"]
    return expit(a[:, None] * theta[None, :] + c[:, None])


def information(fit: dict, theta: np.ndarray) -> np.ndarray:
    """每个题目在给定能力（标准化的刻度）上的 Fisher 信息 a² p (1 - p)：题目 × 能力。"""
    p = expit(fit["a"][:, None] * theta[None, :] + fit["c"][:, None])
    return fit["a"][:, None] ** 2 * p * (1 - p)


def midrank(x: np.ndarray) -> np.ndarray:
    """秩，从 0 开始；相等的值取它们所占位置的平均秩。"""
    _, inv, cnt = np.unique(np.asarray(x, float), return_inverse=True, return_counts=True)
    start = np.cumsum(cnt) - cnt
    return (start + (cnt - 1) / 2)[inv.ravel()]


def spearman(x: np.ndarray, y: np.ndarray) -> float:
    """Spearman 秩相关，相等的值取平均秩；一边的值全都相等时没有定义，返回 nan。"""
    rx, ry = midrank(x), midrank(y)
    if rx.std() == 0 or ry.std() == 0:
        return float("nan")
    return float(np.corrcoef(rx, ry)[0, 1])


def _chi2(k: np.ndarray, n: np.ndarray, p: np.ndarray) -> np.ndarray:
    p = np.clip(p, 1e-4, 1 - 1e-4)
    return np.where(n > 0, (k - n * p) ** 2 / (n * p * (1 - p)), 0).sum(-1)


def item_fit(k: np.ndarray, n: np.ndarray, fit: dict, boot: int = FIT_BOOT, seed: int = 18) -> tuple[np.ndarray, np.ndarray]:
    """每个题目与 2PL 模型的拟合：Pearson 卡方 sum (k - n p)² / (n p (1 - p))，p 值由
    参数自助法得到：按拟合出的 p 重抽每一格、从拟合值出发重新拟合，数重抽的卡方不小于
    观测值的比例，(1 + 次数) / (1 + 重抽次数)。p 值很小的题目，结果不按系统能力的顺序
    排列，例如只有某几个系统做对。"""
    p = prob(fit)
    chi2 = _chi2(k, n, p)
    rng = np.random.default_rng(seed)
    kb = rng.binomial(n.astype(int), p, size=(boot,) + k.shape).astype(float)
    a0, c0, t0 = (np.broadcast_to(v, (boot,) + v.shape).copy() for v in fit["raw"])
    a, c, t, _ = _newton(kb, n, a0, c0, t0, 60, tol=1e-7)
    pb = expit(a[..., :, None] * t[..., None, :] + c[..., :, None])
    chi2b = _chi2(kb, n, pb)
    pval = (1 + (chi2b >= chi2[None, :]).sum(0)) / (1 + boot)
    return chi2, pval


# ---------------------------------------------------------------------------------------
# 标记


def flag_arrays(tasks: list[str], k: np.ndarray, n: np.ndarray, inf: np.ndarray, dis: np.ndarray | None,
                continuous: bool = False, beat: np.ndarray | None = None, boot: int = FIT_BOOT) -> dict:
    """由结果矩阵与两列旁证（基础设施失败的比例、评分不一致的比例）给出每个题目的
    统计量与被标记的原因。阈值：

      所有系统都失败        合计成功率不超过 5%（几十次试验里至多一次碰巧成功）
      几乎所有试验都成功    难度（各系统成功率的均值）不低于 95%
      区分度为负            题目与总分相关不大于 -0.5，2PL 的 a 也为负，难度在 10%–90%
      拟合差                卡方的自助法 p 值小于 0.05 / 题目数（未被前两条标出的题目）
      基础设施失败占多数    不少于 30% 的试验
      评分者分歧大          不一致的比例不低于 30%，也不低于全部题目中位数的 2.5 倍
    """
    rate, difficulty, disc = classical(k, n)
    pooled = k.sum(1) / np.maximum(n.sum(1), 1)
    fit = None if continuous else fit_2pl(k, n)
    chi2, pval = (None, None) if continuous else item_fit(k, n, fit, boot=boot)
    reasons: dict[str, list[str]] = {}
    cut = 0.05 / len(tasks)
    for i, t in enumerate(tasks):
        why = []
        if continuous:
            if beat[i].max() <= 0.05:
                why.append("所有系统都没有超过基线")
            if disc[i] <= -0.5:
                why.append(f"区分度为负（相关 {disc[i]:.2f}）")
        else:
            if pooled[i] <= 0.05:
                why.append("所有系统都失败")
            if difficulty[i] >= 0.95:
                why.append("几乎所有试验都成功")
            if disc[i] <= -0.5 and fit["a"][i] < 0 and 0.1 <= difficulty[i] <= 0.9:
                why.append(f"区分度为负（相关 {disc[i]:.2f}，a = {fit['a'][i]:.2f}）")
            if pval[i] < cut and pooled[i] > 0.05 and difficulty[i] < 0.95:
                why.append(f"与项目反应模型拟合差（卡方 {chi2[i]:.1f}，自助法 p = {pval[i]:.4f}）")
        if inf[i] >= 0.3:
            why.append(f"基础设施失败占 {inf[i]:.0%}")
        if dis is not None and dis[i] >= max(0.3, 2.5 * float(np.median(dis))):
            why.append(f"评分者分歧大（{dis[i]:.0%} 的试验不一致，中位数 {np.median(dis):.0%}）")
        if why:
            reasons[t] = why
    return {"rate": rate, "difficulty": difficulty, "discrimination": disc, "fit": fit, "chi2": chi2,
            "pval": pval, "flags": reasons}


def flag(ds: dataset.Dataset, boot: int = FIT_BOOT, infra: str = "exclude") -> dict:
    """完整的题目分析：结果矩阵、难度、区分度、2PL 参数，以及每个题目被标记的原因。
    基础设施失败的比例一栏总是算全部中断的试验，与 infra 的算法无关。"""
    tasks, systems, k, n = result_matrix(ds, infra=infra)
    inf = infra_share(ds, tasks)
    dis = disagreement(ds, tasks)
    continuous = ds.info["kind"] == "continuous" and ds.project == "operations"
    beat = None
    if continuous:
        yb = dataset.outcome(ds, "beat_baseline")
        if infra == "fail":
            yb = np.where(dataset.limit_like(ds), 0.0, yb)
            mb = dataset.main_block(ds) & ~dataset.rerun_only(ds)
        else:
            mb = dataset.main_block(ds) & ~dataset.infra(ds)
        _, _, bk, bn = dataset.cells(ds, yb, mb)
        beat = (bk / np.maximum(bn, 1)).T
    r = flag_arrays(tasks, k, n, inf, dis, continuous, beat, boot)
    r.update({"tasks": tasks, "systems": systems, "k": k, "n": n, "infra": inf, "disagreement": dis, "beat": beat})
    return r


# ---------------------------------------------------------------------------------------
# 题目子集


def band_subset(difficulty: np.ndarray, lo: float, hi: float) -> np.ndarray:
    """成功率（各系统成功率的平均，即难度）落在 [lo, hi] 之间的题目（Ndzomga 2026 的中段规则）。"""
    return np.nonzero((difficulty >= lo) & (difficulty <= hi))[0]


def info_subset(fit: dict, size: int) -> np.ndarray:
    """在这批系统能力的范围内（9 个等距点）信息量之和最大的 size 个题目。"""
    grid = np.linspace(fit["theta"].min(), fit["theta"].max(), 9)
    return np.argsort(-information(fit, grid).sum(1))[:size]


# ---------------------------------------------------------------------------------------
# 锚题链接


def link_mean_sigma(b_ref: np.ndarray, b_new: np.ndarray) -> tuple[float, float]:
    """均值-标准差法：锚题在新刻度上的难度 b_new 换到参照刻度上是 A b_new + B，
    A = sd(b_ref) / sd(b_new)，B = mean(b_ref) - A mean(b_new)。能力同样换算：
    theta_ref = A theta_new + B，区分度 a_ref = a_new / A。"""
    A = float(np.std(b_ref) / np.std(b_new))
    return A, float(np.mean(b_ref) - A * np.mean(b_new))


def link_shift(b_ref: np.ndarray, b_new: np.ndarray) -> tuple[float, float]:
    """单参数模型下的链接：两次各自拟合的刻度只差一个平移，锚题在参照刻度上的难度是
    b_new + B。B 取锚题难度之差的平均，标准误取这些差的标准差除以锚题数的平方根。
    没有锚题时 B 没有定义，只有 1 个时没有标准误，都记 nan。"""
    d = np.asarray(b_ref, dtype=float) - np.asarray(b_new, dtype=float)
    if len(d) == 0:
        return float("nan"), float("nan")
    if len(d) == 1:
        return float(d[0]), float("nan")
    return float(d.mean()), float(d.std(ddof=1) / np.sqrt(len(d)))


def max_anchors(items: int) -> int:
    """--link 最多能取几个锚题：两个版本除了共用的锚题，还要各留至少 1 个自己的题目。
    锚题占满全部题目或只剩 1 个时，两个版本是同一组题目，没有轮换，也就没有要链接的两个刻度。"""
    return items - 2


def link_demo(k: np.ndarray, n: np.ndarray, systems: list[str], anchors: int, seed: int = 18) -> dict:
    """模拟一次任务轮换：随机取 anchors 个题目作锚题，两个版本都有；其余题目按合计
    成功率排序，容易的一半只留在第 1 版（饱和后退役），难的一半只放进第 2 版（新写的
    难题）。总成功率较低的一半系统只做第 1 版，较高的一半只做第 2 版（新系统只在新版本
    上评估）。两组分别拟合单参数模型，用锚题难度之差的平均把第 2 组换到第 1 组的刻度
    上。对照是全部系统在全部题目上的联合拟合（平移到第 1 组的位置）。只有几个系统时
    两参数模型的 a 估不准，所以这里用单参数模型；两参数模型的链接见 link_mean_sigma。
    anchors 要在 1 到 max_anchors(题目数) 之间。"""
    I = k.shape[0]
    if not 1 <= anchors <= max_anchors(I):
        raise ValueError(f"锚题数要在 1 到 {max_anchors(I)} 之间（{I} 个题目），给的是 {anchors}")
    pooled = k.sum(1) / np.maximum(n.sum(1), 1)
    order = np.random.default_rng(seed).permutation(I)
    anc = order[:anchors]
    rest = np.array(sorted(order[anchors:], key=lambda i: -pooled[i]), dtype=int)
    h = (I - anchors) // 2
    form1, form2 = np.concatenate([anc, rest[:h]]), np.concatenate([anc, rest[h:2 * h]])
    tot = k.sum(0) / n.sum(0)
    by = np.argsort(tot)
    g1, g2 = np.sort(by[: len(by) // 2]), np.sort(by[len(by) // 2:])
    b1, t1 = _rasch(k[np.ix_(form1, g1)], n[np.ix_(form1, g1)])
    b2, t2 = _rasch(k[np.ix_(form2, g2)], n[np.ix_(form2, g2)])
    # 只用在两组里都有成有败的锚题：全部成功或全部失败时难度只由先验决定。
    mixed = lambda g, it: 0 < k[it][g].sum() < n[it][g].sum()
    used = [int(it) for it in anc if mixed(g1, it) and mixed(g2, it)]
    p1, p2 = {int(x): j for j, x in enumerate(form1)}, {int(x): j for j, x in enumerate(form2)}
    B, se = link_shift([b1[p1[it]] for it in used], [b2[p2[it]] for it in used])
    _, tj = _rasch(k, n)
    sep, lin = np.empty(len(systems)), np.empty(len(systems))
    sep[g1], sep[g2] = t1, t2
    lin[g1], lin[g2] = t1, t2 + B
    rate = np.empty(len(systems))
    rate[g1] = k[np.ix_(form1, g1)].sum(0) / n[np.ix_(form1, g1)].sum(0)
    rate[g2] = k[np.ix_(form2, g2)].sum(0) / n[np.ix_(form2, g2)].sum(0)
    return {"anchors": [int(i) for i in anc], "used": used, "form1": form1, "form2": form2, "g1": g1, "g2": g2,
            "B": B, "se": se, "separate": sep, "linked": lin, "joint": tj - tj[g1].mean() + t1.mean(), "rate": rate}


# ---------------------------------------------------------------------------------------
# 题目功能差异（DIF）：同一批系统在两种条件下


def _rasch(k: np.ndarray, n: np.ndarray, iters: int = 300) -> tuple[np.ndarray, np.ndarray]:
    """单参数（Rasch）模型 logit p = theta_s - b_i 的惩罚似然拟合（theta ~ N(0, 1)，
    b ~ N(0, 2²)），返回 b 与 theta。"""
    I, S = k.shape
    b, th = np.zeros(I), np.zeros(S)
    for _ in range(iters):
        p = expit(th[None, :] - b[:, None])
        w = n * p * (1 - p)
        db = (-(k - n * p).sum(1) - b / SD_C**2) / (-w.sum(1) - 1 / SD_C**2)
        b = b - db
        p = expit(th[None, :] - b[:, None])
        w = n * p * (1 - p)
        dt = ((k - n * p).sum(0) - th) / (-w.sum(0) - 1)
        th = th - dt
        if max(np.abs(db).max(), np.abs(dt).max()) < 1e-10:
            break
    return b, th


def dif_items(k: np.ndarray, n: np.ndarray, focal: np.ndarray) -> dict:
    """一致性 DIF 的 Wald 检验。列是“系统 × 条件”，focal 标出属于关注条件的列。先在
    全部题目上拟合 Rasch 模型，每一列一个能力（它吸收了条件对所有题目的共同影响）；
    再把能力固定，对每个题目单独估计 logit p = theta_sc - b_i - gamma_i [关注条件]
    里的 b_i 与 gamma_i。gamma_i 为正，表示这个题目在关注条件下比共同的变化更难；
    标准误由这两个参数的 Fisher 信息得到，约为 sqrt(1/I_关注 + 1/I_参照)。"""
    _, th = _rasch(k, n)
    I = k.shape[0]
    gam, se = np.zeros(I), np.zeros(I)
    x = focal.astype(float)
    for i in range(I):
        b, g = 0.0, 0.0
        for _ in range(500):
            p = expit(th - b - g * x)
            r, w = k[i] - n[i] * p, n[i] * p * (1 - p) + 1e-12
            gb, gg = -r.sum() - b / SD_C**2, -(r * x).sum() - g / SD_C**2
            hbb, hbg, hgg = w.sum() + 1 / SD_C**2, (w * x).sum(), (w * x).sum() + 1 / SD_C**2
            det = hbb * hgg - hbg**2
            db, dg = (hgg * gb - hbg * gg) / det, (-hbg * gb + hbb * gg) / det
            step = max(1.0, abs(db), abs(dg))  # 全部成功或全部失败时只靠先验，步长限制在 1 以内
            db, dg = db / step, dg / step
            b, g = b + db, g + dg  # 牛顿步：(b, g) 加上负 Hessian 的逆乘梯度
            if max(abs(db), abs(dg)) < 1e-10:
                break
        p = expit(th - b - g * x)
        w = n[i] * p * (1 - p)
        hbb, hbg, hgg = w.sum() + 1 / SD_C**2, (w * x).sum(), (w * x).sum() + 1 / SD_C**2
        gam[i], se[i] = g, np.sqrt(hbb / (hbb * hgg - hbg**2))
    return {"gamma": gam, "se": se, "z": gam / se, "theta": th}


def dif(ds: dataset.Dataset) -> dict | None:
    """补充设计里的两种条件（资源配置、模拟用户、物理参数）：只取补充设计用到的系统与
    题目，主设计的条件作参照，另一种条件作关注条件。"""
    f = ds.info.get("factor")
    if not f:
        return None
    t = ds.trials
    alt = t[f] == ds.info["other"]
    systems = sorted(set(t["system"][alt]))
    tasks = [x for x in dataset.task_names(ds) if x in set(t["task"][alt])]
    y = dataset.outcome(ds)
    keep = ~dataset.infra(ds)
    cols, k, n = [], [], []
    for s in systems:
        for lev in (ds.info["main"], ds.info["other"]):
            m = keep & (t["system"] == s) & (t[f] == lev)
            cols.append((s, lev))
            k.append([y[m & (t["task"] == x)].sum() for x in tasks])
            n.append([float((m & (t["task"] == x)).sum()) for x in tasks])
    k, n = np.array(k).T, np.array(n).T
    focal = np.array([lev == ds.info["other"] for _, lev in cols])
    r = dif_items(k, n, focal)
    r.update({"tasks": tasks, "columns": cols, "k": k, "n": n, "factor": f})
    return r


# ---------------------------------------------------------------------------------------
# 在已知真值的模拟中检验：2PL 的估计稳不稳，标记规则命中多少、误报多少


def simulate(items: int, systems: int, trials: int, sd_theta: float = 0.55, inter: float = 0.0,
             reps: int = 50, seed: int = 18) -> dict:
    """按 2PL 生成数据再拟合，重复 reps 次。真值的离散程度默认与随书数据相同：
    log a ~ N(0, 0.25²)，b ~ N(0, 1.77²)，theta ~ N(0, sd_theta²)；inter 是系统与题目
    交互的标准差（随书编码项目约 0.61）。返回估计与真值的相关（a 用 Pearson，b 与
    theta 用 Spearman）的平均，以及 a 的实际误差与报告的标准误（都换到真值的刻度上）。"""
    rng = np.random.default_rng(seed)
    out = {"a": [], "b": [], "theta": [], "err_a": [], "se_a": []}
    for _ in range(reps):
        a = np.exp(0.25 * rng.standard_normal(items))
        b = 1.77 * rng.standard_normal(items)
        th = sd_theta * rng.standard_normal(systems)
        eta = a[:, None] * (th[None, :] - b[:, None]) + inter * rng.standard_normal((items, systems))
        n = np.full((items, systems), float(trials))
        k = rng.binomial(trials, expit(eta)).astype(float)
        f = fit_2pl(k, n)
        A = np.polyfit(th, f["theta"], 1)[0]  # 拟合刻度上一个单位等于真值刻度上的 1/A
        m = ~np.isnan(f["b"])
        out["a"].append(np.corrcoef(a, f["a"])[0, 1])
        out["b"].append(spearman(b[m], f["b"][m]))
        out["theta"].append(spearman(th, f["theta"]))
        out["err_a"].append(np.sqrt(np.mean((f["a"] * A - a) ** 2)))
        out["se_a"].append(np.mean(f["se_a"] * A))
    return {key: float(np.mean(v)) for key, v in out.items()}


def redraw(ds: dataset.Dataset, truth: dict, reps: int = 200, seed: int = 18, boot: int = FIT_BOOT) -> dict:
    """按 truth.json 记下的每格真实成功概率重抽成功次数（每格的有效试验数、基础设施
    失败与评分不一致保持不变），每次重抽都跑一遍标记规则，数每个题目被标出的次数，
    以及每条规则各标出几次。只适用于成败结果的项目。"""
    tasks, systems, _, n = result_matrix(ds)
    level = ds.info["main"]
    P = np.array([truth["p"][level][s] for s in systems]).T  # 题目 × 系统
    inf = infra_share(ds, tasks)
    dis = disagreement(ds, tasks)
    rng = np.random.default_rng(seed)
    hit = {t: 0 for t in tasks}
    rule: dict[str, dict[str, int]] = {t: {} for t in tasks}
    for _ in range(reps):
        k = rng.binomial(n.astype(int), P).astype(float)
        fl = flag_arrays(tasks, k, n, inf, dis, boot=boot)["flags"]
        for t, why in fl.items():
            hit[t] += 1
            for w in why:
                key = w.split("（")[0]
                rule[t][key] = rule[t].get(key, 0) + 1
    return {"hit": {t: hit[t] / reps for t in tasks}, "rule": {t: {k: v / reps for k, v in r.items()} for t, r in rule.items()}}


# ---------------------------------------------------------------------------------------


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description="题目层面的分析（第 18 章）。")
    ap.add_argument("project", nargs="?", help="项目目录，例如 data/coding")
    ap.add_argument("--all", action="store_true", help="列出全部题目，不只是被标记的")
    ap.add_argument("--subset", type=int, default=0, help="用信息量最大的这么多个题目重新给系统排名")
    ap.add_argument("--band", default="", help="只用成功率（各系统成功率的平均）在这个范围内的题目重新排名，例如 0.3,0.7")
    ap.add_argument("--link", type=int, default=0, help="模拟一次任务轮换：两个版本共用这么多个锚题，演示链接；"
                    "1 到题目数减 2 个，两个版本还要各有自己的题目")
    ap.add_argument("--dif", action="store_true", help="补充设计的两种条件之间的题目功能差异")
    ap.add_argument("--simulate", default="", help="题目数,系统数,试验次数[,能力标准差]：在已知真值的 2PL 模拟里检验估计")
    ap.add_argument("--redraw", type=int, default=0, help="按 truth.json 重抽试验这么多次，数标记规则的命中与误报")
    ap.add_argument("--infra", choices=["exclude", "fail"], default="exclude",
                    help="中断的试验：exclude 全部不计（默认）；fail 把超时和内存不足记为失败，"
                         "接口限流和仿真器出错仍不计。--redraw 与 --dif 总是不计")
    a = ap.parse_args(argv)

    if a.simulate:
        v = [float(x) for x in a.simulate.split(",")]
        I, S, K = int(v[0]), int(v[1]), int(v[2])
        sd = v[3] if len(v) > 3 else 0.55
        print(f"2PL 模拟：{I} 个题目 × {S} 个系统 × 每格 {K} 次试验，能力标准差 {sd}，每种设定 50 次（模拟数据）")
        rows = []
        for inter in (0.0, 0.61):
            r = simulate(I, S, K, sd, inter)
            rows.append([f"{inter:.2f}", f"{r['a']:.2f}", f"{r['b']:.2f}", f"{r['theta']:.2f}", f"{r['err_a']:.2f}", f"{r['se_a']:.2f}"])
        dataset.print_table(["交互标准差", "a 的相关", "b 的秩相关", "能力的秩相关", "a 的实际误差", "报告的标准误"], rows)
        print("真实的 a 的标准差约 0.25：a 的误差比它大得多时，估计出的 a 排不出题目之间的区分度高低。")
        return
    if not a.project:
        ap.error("需要项目目录，或用 --simulate")
    ds = dataset.load(a.project)
    if ds.project == "operations":
        given = [f for f, v in (("--subset", a.subset), ("--band", a.band), ("--link", a.link)) if v]
        if given:
            dataset.fail(f"长期经营的题目分析以平均期末资金为难度，不拟合项目反应模型：{'、'.join(given)} 不适用。"
                         "第 18 章的练习用编码项目做这几步。")
    if a.link:
        n_items = len(dataset.task_names(ds))
        if not 1 <= a.link <= max_anchors(n_items):
            dataset.fail(f"--link 的锚题数要在 1 到 {max_anchors(n_items)} 之间。这个项目有 {n_items} 个题目，"
                         "两个版本除了共用的锚题，还要各留至少 1 个自己的题目；锚题占满全部题目或只剩 1 个题目时，"
                         "两个版本是同一组题目，没有轮换，也没有要链接的两个刻度。")

    if a.redraw:
        if ds.info["kind"] != "binary" or not ds.companion:
            dataset.fail("--redraw 只用于随书数据中成败结果的项目（coding、travel、robot）。")
        with open(os.path.join(ds.path, "truth.json"), encoding="utf-8") as f:
            truth = json.load(f)
        rd = redraw(ds, truth, a.redraw)
        hit, rule = rd["hit"], rd["rule"]
        defects = truth["defects"]
        print(f"{ds.name}：按 truth.json 的真实概率重抽成功次数 {a.redraw} 次（模拟数据；基础设施失败与评分不一致不重抽）")
        fmt = lambda t: "；".join(f"{k} {v:.0%}" for k, v in sorted(rule[t].items(), key=lambda x: -x[1]))
        dataset.print_table(["缺陷题目", "种类", "被标出的比例", "由哪条规则标出"], [[t, defects[t], f"{hit[t]:.0%}", fmt(t)] for t in defects])
        clean = [t for t in hit if t not in defects]
        often = sorted(clean, key=lambda t: -hit[t])
        print(f"没有缺陷的 {len(clean)} 个题目平均每次被误标 {sum(hit[t] for t in clean):.1f} 个；最常被误标的：")
        dataset.print_table(["题目", "被误标的比例", "由哪条规则标出"], [[t, f"{hit[t]:.0%}", fmt(t)] for t in often[:8] if hit[t] > 0])
        tot: dict[str, float] = {}
        for t in clean:
            for k_, v in rule[t].items():
                tot[k_] = tot.get(k_, 0) + v
        print("误标按规则分（每次重抽平均几个）：" + "；".join(f"{k_} {v:.1f}" for k_, v in sorted(tot.items(), key=lambda x: -x[1])))
        return

    r = flag(ds, infra=a.infra)
    tasks, systems, fit = r["tasks"], r["systems"], r["fit"]
    cont = fit is None
    what = {"operations": "平均期末资金", "research": "专家评分均值不低于 3 的比例"}.get(ds.project, "成功率")
    how = "不计基础设施失败" if a.infra == "exclude" else "超时和内存不足记为失败，接口限流和仿真器出错不计"
    print(f"{ds.name}：题目分析（{ds.data_label}；主设计，{how}；难度是各系统的{what}）")
    print(f"{len(tasks)} 个题目 × {len(systems)} 个被测系统")
    S = len(systems)
    if S >= 4:
        also = "轨迹" if cont or S <= FEW_SYSTEMS else " a 与轨迹"  # 长期经营没有 a；系统太少时 a 不读
        print(f"{S} 个系统时，一个与能力无关的题目，题目与总分的相关不大于 -0.5 的机会约 {null_r_below(-0.5, S):.0%}；区分度为负要连同{also}一起判断。")
    if not cont and S <= FEW_SYSTEMS:
        print(f"只有 {S} 个系统：两参数模型的几列（能力 theta、a、b、拟合卡方与 p 值）只为列全，不要读；"
              "看成功率、区分度的符号、基础设施失败和评分不一致几栏（第 18 章）。")
    print()
    tot = r["k"].sum(0) / r["n"].sum(0)
    if cont:
        print("被测系统的平均期末资金：")
        dataset.print_table(["被测系统", "期末资金"], [[s, f"{tot[j]:.0f}"] for j, s in enumerate(systems)])
    else:
        print("被测系统的总成功率与 2PL 能力估计（能力的刻度：这几个系统的均值为 0、标准差为 1；系统少时只读先后，")
        print("数值本身随先验和这批系统而变；标准误把题目参数当作已知，偏小）：")
        dataset.print_table(["被测系统", "成功率", "能力 theta（±标准误）"],
                            [[s, f"{tot[j]:.3f}", f"{fit['theta'][j]:+.2f}±{fit['se_theta'][j]:.2f}"] for j, s in enumerate(systems)])
        if not fit["converged"]:
            print(f"注意：2PL 拟合在 {fit['iters']} 次迭代内没有收敛。")
    print()
    rows = []
    for i, t in enumerate(tasks):
        if not a.all and t not in r["flags"]:
            continue
        row = [t, f"{r['difficulty'][i]:.0f}" if cont else f"{r['difficulty'][i]:.2f}", f"{r['discrimination'][i]:+.2f}"]
        if cont:
            row.append(f"{r['beat'][i].mean():.2f}")
        else:
            row += [f"{fit['a'][i]:+.2f}±{fit['se_a'][i]:.2f}", "" if np.isnan(fit["b"][i]) else f"{fit['b'][i]:+.2f}",
                    f"{r['chi2'][i]:.1f}", f"{r['pval'][i]:.4f}"]
        row.append(f"{r['infra'][i]:.0%}")
        if r["disagreement"] is not None:
            row.append(f"{r['disagreement'][i]:.0%}")
        row.append("；".join(r["flags"].get(t, [])))
        rows.append(row)
    head = ["题目", "难度", "区分度"] + (["超过基线"] if cont else ["a（±标准误）", "b", "拟合卡方", "p 值"]) + ["基础设施失败"]
    if r["disagreement"] is not None:
        head.append("评分不一致")
    head.append("标记")
    print("全部题目：" if a.all else f"被标记的题目（{len(r['flags'])} 个），值得读它们的轨迹与评分器：")
    dataset.print_table(head, rows)
    order = np.argsort(r["difficulty"])
    print()
    print("最难的 5 个题目：", "、".join(tasks[i] for i in order[:5]))
    print("最容易的 5 个题目：", "、".join(tasks[i] for i in order[-5:][::-1]))

    def show_subset(keep: np.ndarray, title: str) -> None:
        sub = r["k"][keep].sum(0) / r["n"][keep].sum(0)
        print()
        print(f"{title}：{len(keep)} 个题目（全部 {len(tasks)} 个的 {len(keep) / len(tasks):.0%}）")
        print("  " + "、".join(sorted(tasks[i] for i in keep)))
        flagged = sorted(tasks[i] for i in keep if tasks[i] in r["flags"])
        if flagged:
            print(f"  其中被标记的题目：{'、'.join(flagged)}（全部题目中占 {sum(1 for t in tasks if t in r['flags']) / len(tasks):.0%}，子集中占 {len(flagged) / len(keep):.0%}）")
        print(f"  用这些题目给系统排名，与用全部题目的排名的 Spearman 相关为 {spearman(sub, tot):.2f}；"
              f"成功率与全部题目上的差，绝对值平均 {np.mean(np.abs(sub - tot)) * 100:.1f} 个百分点，最大 {np.max(np.abs(sub - tot)) * 100:.1f}")
        print("  （题目是用这几个系统自己的结果挑的，再用同样的系统检验，相关偏高；系统少时差一两个名次就差很多）")
        dataset.print_table(["被测系统", "全部题目", "题目子集"], [[s, f"{tot[j]:.3f}", f"{sub[j]:.3f}"] for j, s in enumerate(systems)])

    if a.subset and not cont:
        if S <= FEW_SYSTEMS:
            print(f"\n--subset 按 a 挑题目，只有 {S} 个系统时 a 读不出东西，不挑；可以用 --band。")
        else:
            show_subset(info_subset(fit, a.subset), "信息量最大的题目")
    if a.band and not cont:
        lo, hi = (float(x) for x in a.band.split(","))
        show_subset(band_subset(r["difficulty"], lo, hi), f"成功率（各系统的平均）在 {lo:.0%} 到 {hi:.0%} 之间的题目")
    if a.link and not cont:
        L = link_demo(r["k"], r["n"], systems, a.link)
        g = lambda j: "1" if j in L["g1"] else "2"
        gap = lambda v: v[L["g2"]].mean() - v[L["g1"]].mean()
        print()
        print(f"模拟一次任务轮换（单参数模型）：两个版本各 {len(L['form1'])} 个题目，共用 {a.link} 个锚题，其中两组都有成有败、能用来链接的 {len(L['used'])} 个；")
        print("第 1 版另有较容易的题目，第 2 版另有较难的题目")
        print(f"  第 1 版只由 {'、'.join(systems[j] for j in L['g1'])} 做；第 2 版只由 {'、'.join(systems[j] for j in L['g2'])} 做")
        if not L["used"]:
            print("  两组都有成有败的锚题一个也没有，平移量 B 无从估计，不做链接；锚题多取一些再试。")
        else:
            se = "只有 1 个能用的锚题，没有标准误" if len(L["used"]) == 1 else f"标准误 {L['se']:.2f}"
            print(f"  平移量 B = {L['B']:+.2f}（{se}）：第 2 组的能力加上 B，换到第 1 组的刻度上")
            dataset.print_table(["被测系统", "版本", "本版成功率", "各自拟合", "链接之后", "联合拟合"],
                                [[s, g(j), f"{L['rate'][j]:.3f}", f"{L['separate'][j]:+.2f}", f"{L['linked'][j]:+.2f}", f"{L['joint'][j]:+.2f}"]
                                 for j, s in enumerate(systems)])
            print(f"  第 2 组比第 1 组高多少（能力的组均值之差）：各自拟合 {gap(L['separate']):+.2f}，链接之后 {gap(L['linked']):+.2f}，联合拟合 {gap(L['joint']):+.2f}")
    if a.dif:
        d = dif(ds)
        if d is None:
            print("\n这个项目没有补充设计，没有可比较的两种条件。")
        else:
            cut = 0.05 / len(d["tasks"])
            from dist import norm_ppf
            zc = norm_ppf(1 - cut / 2)
            print()
            print(f"题目功能差异：{d['factor']} 的两种条件，{len(d['tasks'])} 个题目，列为 " +
                  "、".join(f"{s}/{lev}" for s, lev in d["columns"]))
            print(f"gamma 为正：这个题目在 {ds.info['other']} 下比各题目共同的变化更难；为负则更容易。|z| 超过 {zc:.2f}（0.05 / 题目数，双侧）才算检出。")
            o = np.argsort(-np.abs(d["z"]))
            dataset.print_table(["题目", "gamma", "标准误", "z", "试验数（参照/关注）"],
                                [[d["tasks"][i], f"{d['gamma'][i]:+.2f}", f"{d['se'][i]:.2f}", f"{d['z'][i]:+.2f}",
                                  f"{int(d['n'][i][~np.array([lev == ds.info['other'] for _, lev in d['columns']])].sum())}/"
                                  f"{int(d['n'][i][np.array([lev == ds.info['other'] for _, lev in d['columns']])].sum())}"] for i in o[:8]])


if __name__ == "__main__":
    main(sys.argv[1:])
