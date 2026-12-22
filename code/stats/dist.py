"""区间与检验要用的几个分布函数，只依赖 Python 标准库。

正态分布来自 statistics.NormalDist；Beta 分布与 t 分布由正则化不完全 Beta 函数
I_x(a, b) 得到。I_x 用连分式计算（Lentz 算法），分位数用二分法求根，精度约 1e-10，
足够计算区间。
"""

from __future__ import annotations

import math
from statistics import NormalDist
from lang import by_lang

_N = NormalDist()


def norm_cdf(x: float) -> float:
    return _N.cdf(x)


def norm_ppf(p: float) -> float:
    return _N.inv_cdf(p)


def _betacf(a: float, b: float, x: float) -> float:
    tiny, eps = 1e-300, 1e-15
    qab, qap, qam = a + b, a + 1.0, a - 1.0
    c, d = 1.0, 1.0 - qab * x / qap
    d = 1.0 / (d if abs(d) > tiny else tiny)
    h = d
    for m in range(1, 1000):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1.0 + aa * d
        d = 1.0 / (d if abs(d) > tiny else tiny)
        c = 1.0 + aa / c
        c = c if abs(c) > tiny else tiny
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1.0 + aa * d
        d = 1.0 / (d if abs(d) > tiny else tiny)
        c = 1.0 + aa / c
        c = c if abs(c) > tiny else tiny
        delta = d * c
        h *= delta
        if abs(delta - 1.0) < eps:
            break
    return h


def betainc(a: float, b: float, x: float) -> float:
    """正则化不完全 Beta 函数 I_x(a, b)，即 Beta(a, b) 分布的累积分布函数。"""
    if x <= 0.0:
        return 0.0
    if x >= 1.0:
        return 1.0
    lbt = math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b) + a * math.log(x) + b * math.log1p(-x)
    if x < (a + 1.0) / (a + b + 2.0):
        return math.exp(lbt) * _betacf(a, b, x) / a
    return 1.0 - math.exp(lbt) * _betacf(b, a, 1.0 - x) / b


def _bisect(f, lo: float, hi: float, target: float, iters: int = 200) -> float:
    for _ in range(iters):
        mid = (lo + hi) / 2
        if f(mid) < target:
            lo = mid
        else:
            hi = mid
        if hi - lo < 1e-12:
            break
    return (lo + hi) / 2


def beta_ppf(q: float, a: float, b: float) -> float:
    """Beta(a, b) 分布的 q 分位数。"""
    return _bisect(lambda x: betainc(a, b, x), 0.0, 1.0, q)


def t_cdf(t: float, df: float) -> float:
    x = df / (df + t * t)
    tail = 0.5 * betainc(df / 2, 0.5, x)
    return 1 - tail if t > 0 else tail


def t_ppf(q: float, df: float) -> float:
    """自由度为 df 的 t 分布的 q 分位数。"""
    if q == 0.5:
        return 0.0
    return _bisect(lambda t: t_cdf(t, df), -1e4, 1e4, q)


if __name__ == "__main__":
    # 与常见表值对照。
    print("Φ⁻¹(0.975) =", round(norm_ppf(0.975), 6), by_lang("（1.959964）", "(1.959964)"))
    print("t₀.₉₇₅(19) =", round(t_ppf(0.975, 19), 6), by_lang("（2.093024）", "(2.093024)"))
    print(by_lang("Beta(3, 7) 的 0.025 分位数 =", "0.025 quantile of Beta(3, 7) ="), round(beta_ppf(0.025, 3, 7), 6), by_lang("（0.074855）", "(0.074855)"))
    print("I₀.₃(2, 5) =", round(betainc(2, 5, 0.3), 6), by_lang("（0.579825）", "(0.579825)"))
