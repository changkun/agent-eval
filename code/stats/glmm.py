"""第 16 章进阶：二元结果上的混合效应模型（对数几率尺度上的方差分量）。

variance.py 直接分解 0 和 1，读数是成功率尺度上的方差。另一种做法把每次试验看成
一个潜在的连续量是否越过阈值：

    logit P(成功) = β0 + u_系统 + u_任务 + u_系统×任务 + …,   u_* ~ N(0, σ²_*)

各个 u 相互独立。这是交叉随机效应的逻辑斯谛混合效应模型（generalized linear mixed
model）。σ²_* 在对数几率尺度上，不随成功率靠近 0 或 1 而被压扁；代价是试验一层没有
“方差分量”可估：在阈值的说法里，逻辑斯谛分布的潜变量误差方差固定为 π²/3 ≈ 3.29，
比较各分量的占比时用它作试验一层。

估计用 Laplace 近似的最大似然：

  1. 把随机效应写成 u = θ v，v ~ N(0, I)，θ 是各项的标准差；
  2. 给定 θ，用带惩罚的 Newton 迭代（PIRLS）求 (β0, v) 的众数；
  3. 在众数处把边际似然近似为
       −2 log L(θ) ≈ −2 Σ [s η − m log(1 + e^η)] + |v|² + log det(I + Θ Zᵀ W Z Θ)，
     W 是 m μ (1 − μ) 构成的对角阵；
  4. 用 Nelder–Mead 在 θ ≥ 0 上最小化它。

只依赖 numpy。观测按格（各分组因子的组合）合并成成功次数 s 与试验次数 m，所以
二元数据与按格汇总的计数用同一个函数。Laplace 近似在每格试验很少时会低估方差分量；
需要更精确的结果时用自适应 Gauss–Hermite 积分或贝叶斯拟合（R 的 lme4、brms）。

用法（通过 variance.py）：
  python3 code/stats/variance.py data/coding --design system --logit
  python3 code/stats/variance.py data/coding --design model --logit
"""

from __future__ import annotations

import math

import numpy as np

import dataset
from lang import by_lang

RESIDUAL = math.pi ** 2 / 3  # 逻辑斯谛分布的方差：潜变量尺度上试验一层的“方差”


def _encode(cols: list[np.ndarray]) -> np.ndarray:
    """把几列分组标签合成一个整数编码（每个组合一个值）。"""
    key = np.zeros(len(cols[0]), dtype=np.int64)
    for c in cols:
        _, inv = np.unique(c, return_inverse=True)
        key = key * (int(inv.max()) + 1) + inv
    _, out = np.unique(key, return_inverse=True)
    return out


def aggregate(y: np.ndarray, factors: dict[str, np.ndarray], terms: list[str]) -> tuple[np.ndarray, np.ndarray, list[np.ndarray]]:
    """按所有分组因子的组合合并：返回每格的成功次数、试验次数，以及每一项在每格的水平编号。
    terms 里的一项是用冒号连起来的因子名，例如 "system:task"。"""
    ok = ~np.isnan(y)
    y = y[ok]
    cols = {k: v[ok] for k, v in factors.items()}
    cell = _encode(list(cols.values()))
    ncell = int(cell.max()) + 1
    s = np.bincount(cell, weights=y, minlength=ncell)
    m = np.bincount(cell, minlength=ncell).astype(float)
    first = np.zeros(ncell, dtype=np.int64)
    first[cell[::-1]] = np.arange(len(cell))[::-1]
    levels = []
    for t in terms:
        code = _encode([cols[f] for f in t.split(":")])
        levels.append(code[first])
    return s, m, levels


def _pirls(theta, s, m, levels, sizes, x0=None, iters=60):
    """给定 θ，求 (β0, v) 的众数。返回众数、线性预测、权重与 v 一块的 Hessian。"""
    off = np.concatenate([[0], np.cumsum(sizes)])
    q = int(off[-1])
    ncell = len(s)
    A = np.zeros((ncell, q))
    rows = np.arange(ncell)
    for r, lv in enumerate(levels):
        A[rows, off[r] + lv] = theta[r]
    x = np.zeros(q + 1) if x0 is None else x0.copy()
    if x0 is None:
        pbar = (s.sum() + 0.5) / (m.sum() + 1.0)
        x[0] = math.log(pbar / (1 - pbar))

    def pen_loglik(x):
        eta = x[0] + A @ x[1:]
        return float(np.sum(s * eta - m * np.logaddexp(0, eta)) - 0.5 * x[1:] @ x[1:]), eta

    f, eta = pen_loglik(x)
    for _ in range(iters):
        mu = 1 / (1 + np.exp(-eta))
        w = m * mu * (1 - mu)
        r = s - m * mu
        grad = np.concatenate([[r.sum()], A.T @ r - x[1:]])
        H = np.empty((q + 1, q + 1))
        H[0, 0] = w.sum()
        H[0, 1:] = H[1:, 0] = A.T @ w
        H[1:, 1:] = (A.T * w) @ A + np.eye(q)
        step = np.linalg.solve(H, grad)
        t = 1.0
        while True:
            fn, en = pen_loglik(x + t * step)
            if fn >= f - 1e-10 or t < 1e-6:
                break
            t /= 2
        x, f_old, f, eta = x + t * step, f, fn, en
        if abs(f - f_old) < 1e-9:
            break
    mu = 1 / (1 + np.exp(-eta))
    w = m * mu * (1 - mu)
    Hv = (A.T * w) @ A + np.eye(q)
    return x, eta, Hv


def deviance(theta, s, m, levels, sizes, x0=None):
    """Laplace 近似的 −2 log L(θ)（略去与 θ 无关的常数），以及众数。"""
    theta = np.abs(np.asarray(theta, dtype=float))
    x, eta, Hv = _pirls(theta, s, m, levels, sizes, x0)
    ll = float(np.sum(s * eta - m * np.logaddexp(0, eta)))
    with np.errstate(all="ignore"):
        sign, logdet = np.linalg.slogdet(Hv)
    dev = -2 * ll + float(x[1:] @ x[1:]) + logdet
    return (dev if np.isfinite(dev) and sign > 0 else 1e300), x


def _nelder_mead(f, x0, step=0.3, tol=1e-6, maxit=600):
    n = len(x0)
    pts = [np.array(x0, dtype=float)]
    for i in range(n):
        p = np.array(x0, dtype=float)
        p[i] += step
        pts.append(p)
    vals = [f(p) for p in pts]
    for _ in range(maxit):
        order = np.argsort(vals)
        pts = [pts[i] for i in order]
        vals = [vals[i] for i in order]
        if abs(vals[-1] - vals[0]) < tol * (1 + abs(vals[0])):
            break
        c = np.mean(pts[:-1], axis=0)
        xr = c + (c - pts[-1])
        fr = f(xr)
        if fr < vals[0]:
            xe = c + 2 * (c - pts[-1])
            fe = f(xe)
            pts[-1], vals[-1] = (xe, fe) if fe < fr else (xr, fr)
        elif fr < vals[-2]:
            pts[-1], vals[-1] = xr, fr
        else:
            xc = c + 0.5 * (pts[-1] - c)
            fc = f(xc)
            if fc < vals[-1]:
                pts[-1], vals[-1] = xc, fc
            else:
                pts = [pts[0]] + [pts[0] + 0.5 * (p - pts[0]) for p in pts[1:]]
                vals = [vals[0]] + [f(p) for p in pts[1:]]
    i = int(np.argmin(vals))
    return pts[i], vals[i]


def fit(y: np.ndarray, factors: dict[str, np.ndarray], terms: list[str], start: list[float] | None = None) -> dict:
    """拟合 logit P(成功) = β0 + Σ_项 u_项。y 为 0/1（nan 不计）；factors 是每次试验的
    分组标签；terms 是随机效应的项。返回每一项的方差（对数几率尺度）、近似标准误、
    截距与 −2 log L。"""
    s, m, levels = aggregate(np.asarray(y, dtype=float), factors, terms)
    sizes = [int(lv.max()) + 1 for lv in levels]
    cache = {}

    def f(th):
        dev, x = deviance(th, s, m, levels, sizes, cache.get("x"))
        cache["x"] = x
        return dev

    th0 = np.array(start if start is not None else [0.5] * len(terms))
    th, dev = _nelder_mead(f, th0)
    th, dev = _nelder_mead(f, np.abs(th), step=0.1)  # 从找到的点重新起步一次，避免过早停下
    th = np.abs(th)
    # 标准误：−2 log L 对 θ 的数值二阶导数，Var(θ) ≈ 2 H⁻¹；只对离边界足够远的分量给出。
    se = [float("nan")] * len(terms)
    h = 1e-3
    try:
        k = len(th)
        H = np.zeros((k, k))
        for i in range(k):
            for j in range(i, k):
                e_i = np.eye(k)[i] * h
                e_j = np.eye(k)[j] * h
                H[i, j] = H[j, i] = (f(th + e_i + e_j) - f(th + e_i - e_j) - f(th - e_i + e_j) + f(th - e_i - e_j)) / (4 * h * h)
        V = 2 * np.linalg.inv(H)
        for i in range(k):
            if th[i] > 5 * h and V[i, i] > 0:
                se[i] = 2 * th[i] * math.sqrt(V[i, i])  # σ² = θ² 的标准误
    except np.linalg.LinAlgError:
        pass
    _, x = deviance(th, s, m, levels, sizes)
    return {"terms": terms, "var": {t: float(v * v) for t, v in zip(terms, th)}, "se": dict(zip(terms, se)),
            "intercept": float(x[0]), "deviance": float(dev), "cells": len(s)}


TERMS = {
    "system": ["system", "task", "system:task"],
    "seed": ["system", "task", "system:task", "task:trial"],
    "model": ["model", "harness", "model:harness", "task", "model:task", "harness:task", "model:harness:task"],
}


def latent_coefficient(var: dict[str, float], obj: str, n: dict[str, float], fixed: tuple[str, ...] = ()) -> float:
    """潜变量尺度上的概化系数：试验一层的误差是 π²/3 除以试验总数。只是近似：
    二元结果的误差并不是加在潜变量上的正态误差。"""
    tau = rel = 0.0
    for key, v in var.items():
        parts = key.split(":")
        if obj not in parts:
            continue
        div = float(np.prod([n[p] for p in parts if p != obj]))
        if all(p == obj or p in fixed for p in parts):
            tau += v / div
        else:
            rel += v / div
    others = [p for p in n if p != obj and p not in ("seed",)]
    rel += RESIDUAL / float(np.prod([n[p] for p in others]))
    return tau / (tau + rel) if tau + rel > 0 else float("nan")


def report(ds: dataset.Dataset, d, infra_as_fail: bool = False) -> dict:
    """在 variance.py 的设计上拟合逻辑斯谛混合效应模型并打印。d 是 variance.Design。
    infra_as_fail 时超时与内存不足记为失败，接口限流与仿真器出错不计；否则中断的试验
    全部不计（只看 agent）。与 variance.py 的两种读法相同。"""
    t = ds.trials
    which = "model" if "model" in d.names else ("seed" if "seed" in d.names else "system")
    systems = [s for s in dataset.system_names(ds) if s != ds.info.get("improved")]
    drop = dataset.rerun_only(ds) if infra_as_fail else dataset.infra(ds)
    keep = dataset.main_block(ds) & np.isin(t["system"], systems) & ~drop
    y = np.where(dataset.limit_like(ds), 0.0, dataset.outcome(ds).astype(float))[keep] if infra_as_fail \
        else dataset.outcome(ds).astype(float)[keep]
    fac = {"system": t["system"][keep], "task": t["task"][keep], "trial": t["trial"][keep].astype(int).astype(str)}
    if which == "model":
        fac = {"model": t["model"][keep], "harness": t["harness"][keep], "task": t["task"][keep]}
    terms = TERMS[which]
    r = fit(y, fac, terms)
    how = by_lang("超时与内存不足记为失败", "timeouts and out-of-memory counted as failures") if infra_as_fail else by_lang("中断的试验全部不计", "all interrupted trials left out")
    print(by_lang(f"  对数几率尺度上的逻辑斯谛混合效应模型（Laplace 近似，{how}）：",
                  f"  Logistic mixed effects model on the log-odds scale (Laplace approximation, {how}):"))
    total = sum(r["var"].values()) + RESIDUAL
    rows = []
    names = {"system": by_lang("被测系统", "system"), "task": by_lang("任务", "task"), "model": by_lang("模型", "model"), "harness": "harness", "trial": by_lang("种子", "seed")}
    for k, v in sorted(r["var"].items(), key=lambda kv: -kv[1]):
        lab = "×".join(names.get(p, p) for p in k.split(":"))
        se = r["se"][k]
        rows.append([lab, f"{v:.3g}", "" if math.isnan(se) else f"{se:.2g}", f"{v / total:.1%}"])
    rows.append([by_lang("试验（逻辑斯谛误差，固定为 π²/3）", "trial (logistic error, fixed at π²/3)"), f"{RESIDUAL:.3g}", "", f"{RESIDUAL / total:.1%}"])
    dataset.print_table([by_lang("方差分量", "Variance component"), by_lang("估计", "Estimate"), by_lang("标准误", "Standard error"), by_lang("占比", "Share")], rows, indent="    ")
    obj = "model" if which == "model" else "system"
    n = {"task": d.Y.shape[d.names.index("task")], "trial": d.Y.shape[-1]}
    if which == "model":
        n["harness"] = d.Y.shape[d.names.index("harness")]
    G = latent_coefficient(r["var"], obj, n)
    print(by_lang(f"    潜变量尺度上的概化系数约 {G:.3f}。它把潜在的连续倾向当作观测到的量，是倾向平均值的信度，"
                  "不是观测成功率的信度；后者看成功率尺度上的 Eρ²。",
                  f"    The generalizability coefficient on the latent scale is about {G:.3f}. It treats the latent "
                  "continuous propensity as an observed quantity and is the reliability of the mean propensity, not of "
                  "the observed success rate; for the latter, see Eρ² on the success rate scale."))
    return r
