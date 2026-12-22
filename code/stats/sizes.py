"""附录三：区间、阈值与功效的速查和样本量表。

不读随书数据，只按公式计算。每个子命令对应附录三的一张表或一种算法；表里的数都由
这里的函数算出，附录照抄输出。

一个比例的区间按全书的规则：默认 Wilson 区间；成功或失败只有 0 到 2 次时用精确区间
（Clopper-Pearson）。说“发生率低于阈值”或“成功率至少达到门槛”时用单侧 95% 上限（或下限）：
0 到 2 次时用精确的单侧上限，其余用单侧 Wilson 上限（z = 1.645）。两个独立比例之差用
Newcombe 区间。配对比较的任务数用第 17 章的正态近似，向上取整；任务少时 --sd/--delta
另给出按 t 分布逐个检查的任务数。功效要按二项分布精确计算时（阈值判断），它随样本
量呈锯齿状起伏，计划的样本量取“从此不再低于 80%”的那一点（第 35 章）。

子命令：
  interval K N        一个比例：Wilson、精确区间，规则选哪一个，单侧 95% 上下限
  diff K1 N1 K2 N2    两个独立比例之差 p2 - p1 的 Newcombe 区间
  width               按规则报告的区间半宽随样本量与成功率的变化
  n-width             要把半宽压到给定值所需的样本量（按规则；括号里是正态近似）
  zero                要说明发生率低于阈值所需的次数：0 次、至多 1 次发生时
  power               配对比较以 80% 功效检出给定差所需的任务数
  props               两个独立比例（每组各自的单位）以 80% 功效检出给定差，每组所需的数
  stable              说明发生率低于阈值：真实比例为阈值的 1/4 或 1/2 时，把握从此
                      不低于 80% 的样本量（括号里是第一次达到 80% 的样本量）
  pairs               检出秩相关大于 0 所需的对数，以及秩相关的精确临界值

用法：
  python3 code/stats/sizes.py interval 9 52
  python3 code/stats/sizes.py diff 13 20 14 20
  python3 code/stats/sizes.py width
  python3 code/stats/sizes.py n-width
  python3 code/stats/sizes.py zero
  python3 code/stats/sizes.py power
  python3 code/stats/sizes.py power --sd 0.269 --delta 0.05 --n 60
  python3 code/stats/sizes.py props
  python3 code/stats/sizes.py stable
  python3 code/stats/sizes.py pairs
"""

from __future__ import annotations

import argparse
import itertools
import math
import sys

import dataset
from compare import detectable, tasks_needed, tasks_needed_t
from dist import beta_ppf, betainc, norm_cdf, norm_ppf
from intervals import clopper_pearson, few_events, rule_interval, wilson
from online import newcombe, sessions_needed

Z1 = norm_ppf(0.95)  # 单侧 95%
Z2 = norm_ppf(0.975)  # 双侧 95%
ZP = norm_ppf(0.8)  # 80% 功效


# ---- 一个比例

def exact_case(k: int, n: int) -> bool:
    """全书的规则：成功或失败只有 0 到 2 次时改用精确区间。"""
    return k <= 2 or n - k <= 2


def interval(k: int, n: int) -> tuple[float, float, str]:
    """按规则选出的双侧 95% 区间与它的名字。"""
    if exact_case(k, n):
        lo, hi = clopper_pearson(k, n)
        return lo, hi, "精确"
    lo, hi = wilson(k / n, n)
    return lo, hi, "Wilson"


def upper(k: int, n: int) -> float:
    """单侧 95% 上限：0 次时 1 - 0.05^(1/n)，0 到 2 次时精确，其余单侧 Wilson。"""
    if k >= n:
        return 1.0
    if k == 0:
        return 1 - 0.05 ** (1 / n)
    if exact_case(k, n):
        return beta_ppf(0.95, k + 1, n - k)
    return wilson(k / n, n, level=0.90)[1]


def lower(k: int, n: int) -> float:
    """单侧 95% 下限，与 upper 对称：全成功时 0.05^(1/n)。"""
    return 1 - upper(n - k, n)


def binom_cdf(k: int, n: int, p: float) -> float:
    """P(K ≤ k)，K ~ 二项(n, p)。"""
    if k < 0:
        return 0.0
    if k >= n or p <= 0:
        return 1.0
    if p >= 1:
        return 0.0
    return betainc(n - k, k + 1, 1 - p)


def below(k: int, n: int, t: float) -> bool:
    """n 次里发生 k 次时，单侧 95% 上限是否低于 t（不求分位数，直接比概率）。"""
    if k >= n:
        return False
    if k == 0:
        return (1 - t) ** n < 0.05
    if exact_case(k, n):
        return binom_cdf(k, n, t) < 0.05
    return wilson(k / n, n, level=0.90)[1] < t


def zero_n(t: float, allowed: int = 0) -> int:
    """发生不超过 allowed 次时，单侧 95% 上限低于 t 所需的最少次数。"""
    if allowed == 0:
        return math.floor(math.log(0.05) / math.log(1 - t)) + 1
    n = allowed + 1
    while not below(allowed, n, t):
        n += 1
    return n


def wilson_half(p: float, n: float) -> float:
    lo, hi = wilson(p, n)
    return (hi - lo) / 2


def expect_exact(p: float, n: float) -> bool:
    """预期的成功或失败次数 p·n、(1 - p)·n 只有 0 到 2 次：按规则报告精确区间（intervals.few_events）。"""
    return few_events(p, n)


def rule_half(p: float, n: float) -> float:
    """按规则报告的 95% 区间的半宽：预期次数 0 到 2 时用精确区间（k = p·n，可以不是整数），其余 Wilson
    （intervals.rule_interval）。"""
    lo, hi, _ = rule_interval(p, n)
    return (hi - lo) / 2


def n_for_half(p: float, h: float) -> int:
    """按规则报告的区间半宽不超过 h 的最小 n（成功比例固定为 p）。

    精确区间只在 n 小的一端，比同一 n 的 Wilson 区间宽；两段各自随 n 变窄，换到 Wilson
    时半宽只会变小，所以第一个达到的 n 之后一直达到。"""
    n = 1
    while rule_half(p, n) > h:
        n += 1
    return n


def n_for_half_normal(p: float, h: float) -> int:
    """正态近似：n = z² p(1 - p) / h²，向上取整。"""
    return math.ceil(Z2 ** 2 * p * (1 - p) / h ** 2 - 1e-9)


# ---- 阈值判断的精确功效（第 35 章）

def stable_n(t: float, r: float, horizon: int = 200000) -> tuple[int, int]:
    """真实比例为 r 时，“上限低于阈值 t”的把握从此不低于 80% 的样本量，与第一次达到 80% 的样本量。

    把握 = P(K ≤ k_max(n))，k_max(n) 是仍能说“低于 t”的最大发生次数。它随 n 呈锯齿状，
    所以在第一次达到之后继续查到 3 倍再多 200，取最后一个低于 80% 的 n 加一。
    """
    km, first, last_below = -1, 0, 0
    for n in range(1, horizon + 1):
        while km + 1 < n and below(km + 1, n, t):
            km += 1
        p = binom_cdf(km, n, r)
        if p < 0.8:
            last_below = n
        elif not first:
            first = n
        if first and n >= 3 * first + 200:
            break
    if not first:
        return horizon + 1, horizon + 1
    return last_below + 1, first


def threshold_power(n: int, t: float, r: float) -> float:
    """n 次、真实比例 r 时，能说“低于 t”的概率。"""
    km = -1
    while km + 1 < n and below(km + 1, n, t):
        km += 1
    return binom_cdf(km, n, r)


# ---- 秩相关

def pairs_needed(r: float, factor: float = 1.06) -> int:
    """双侧 5%、80% 功效检出秩相关大于 0 的对数：3 + factor ((z_0.975 + z_0.8) / artanh r)²。

    factor 1.06 是 Fieller、Hartley 与 Pearson（1957）对秩相关 Fisher 变换方差的修正，转引自
    Ruscio（2008），Journal of Modern Applied Statistical Methods 7(2) 第 418 页式 (5)。"""
    return math.ceil(3 + factor * ((Z2 + ZP) / math.atanh(r)) ** 2 - 1e-9)


def spearman_critical(n: int) -> tuple[float, float]:
    """n 个系统、无并列时，双侧 P(|ρ| ≥ c) ≤ 0.05 的最小 c 与它的 p 值（枚举 n! 种排列）。"""
    den = n * (n * n - 1)
    counts: dict[int, int] = {}
    for perm in itertools.permutations(range(n)):
        d2 = sum((i - j) ** 2 for i, j in enumerate(perm))
        counts[d2] = counts.get(d2, 0) + 1
    total = math.factorial(n)
    # |ρ| ≥ c 等价于 Σd² 落在两端；按 |ρ| 从大到小累加。
    by_abs: dict[int, int] = {}
    for d2, c in counts.items():
        key = abs(den - 6 * d2)  # |ρ| × den，整数，避免浮点比较
        by_abs[key] = by_abs.get(key, 0) + c
    acc, best = 0, None
    for key in sorted(by_abs, reverse=True):
        acc += by_abs[key]
        if acc / total <= 0.05:
            best = (key / den, acc / total)
        else:
            break
    return best if best else (1.0, 0.0)


# ---- 输出

def pct(v: float, d: int = 1) -> str:
    """百分数；0 与 1% 之间的值多给一位，免得精确区间的下端印成 0.0%。"""
    if 0 < v < 0.01 and d == 1:
        d = 2
    return f"{100 * v:.{d}f}%"


def pts(v: float) -> str:
    return f"{100 * v:.1f}"


def gpts(v: float) -> str:
    """百分点，去掉多余的零：0.05 → 5，0.025 → 2.5。"""
    return f"{round(100 * v, 6):g}"


def num(v: int) -> str:
    return f"{v:,}"


def parse_list(s: str) -> list[float]:
    return [float(x) for x in s.split(",") if x.strip()]


def cmd_interval(o) -> None:
    k, n = o.k, o.n
    if not 0 <= k <= n or n < 1:
        dataset.fail("要求 0 ≤ K ≤ N，N ≥ 1。")
    wl, wh = wilson(k / n, n)
    el, eh = clopper_pearson(k, n)
    lo, hi, name = interval(k, n)
    print(f"{k}/{n} = {pct(k / n)}")
    rows = [
        ["Wilson 区间（双侧 95%）", f"{pct(wl)} 到 {pct(wh)}"],
        ["精确区间（双侧 95%）", f"{pct(el)} 到 {pct(eh)}"],
        [f"按规则报告：{name}", f"{pct(lo)} 到 {pct(hi)}"],
        ["单侧 95% 上限", pct(upper(k, n))],
        ["单侧 95% 下限", pct(lower(k, n))],
    ]
    dataset.print_table(["", "值"], rows)
    print("规则：成功或失败只有 0 到 2 次时用精确区间，其余用 Wilson 区间；单侧上限、下限同样，其余用单侧 Wilson（z = 1.645）。")


def cmd_diff(o) -> None:
    for k, n in ((o.k1, o.n1), (o.k2, o.n2)):
        if not 0 <= k <= n or n < 1:
            dataset.fail("要求 0 ≤ K ≤ N，N ≥ 1。")
    d, lo, hi = newcombe(o.k1, o.n1, o.k2, o.n2)
    l1, h1 = wilson(o.k1 / o.n1, o.n1)
    l2, h2 = wilson(o.k2 / o.n2, o.n2)
    rows = [
        ["第一组", f"{o.k1}/{o.n1} = {pct(o.k1 / o.n1)}", f"{pct(l1)} 到 {pct(h1)}"],
        ["第二组", f"{o.k2}/{o.n2} = {pct(o.k2 / o.n2)}", f"{pct(l2)} 到 {pct(h2)}"],
        ["差（第二组 - 第一组）", f"{100 * d:+.1f} 个百分点", f"{100 * lo:+.1f} 到 {100 * hi:+.1f}"],
    ]
    dataset.print_table(["", "估计", "95% 区间"], rows)
    print("两组的区间是 Wilson 区间，差的区间是由它们合成的 Newcombe 区间；两组须相互独立（不同的单位）。")


def cmd_width(o) -> None:
    ps = parse_list(o.p)
    ns = [int(x) for x in parse_list(o.ns)]
    head = ["n"] + [f"p = {pct(p, 0)}" for p in ps]
    rows = [[num(n)] + [pts(rule_half(p, n)) + ("*" if expect_exact(p, n) else "") for p in ps] for n in ns]
    print("按规则报告的 95% 区间（双侧）的半宽，单位：百分点。半宽 = (上端 - 下端) / 2；p 与 1 - p 相同。")
    print("Wilson 区间；预期成功或失败只有 0 到 2 次的格子用精确区间，标 *。")
    dataset.print_table(head, rows)


def cmd_n_width(o) -> None:
    ps = parse_list(o.p)
    hs = parse_list(o.h)
    head = ["半宽（百分点）"] + [f"p = {pct(p, 0)}" for p in ps]
    def cell(p: float, h: float) -> str:
        n = n_for_half(p, h)
        return f"{num(n)}{'*' if expect_exact(p, n) else ''}（{num(n_for_half_normal(p, h))}）"
    rows = [[f"±{gpts(h)}"] + [cell(p, h) for p in ps] for h in hs]
    print("要让按规则报告的 95% 区间（双侧）的半宽不超过给定值，所需的最小 n：Wilson 区间，")
    print("预期成功或失败只有 0 到 2 次时用精确区间，它更宽，所需的 n 更大，标 *；")
    print("括号里是正态近似 z² p(1 - p) / 半宽²，向上取整。")
    dataset.print_table(head, rows)


def cmd_zero(o) -> None:
    ts = parse_list(o.t)
    rows = [[f"{gpts(t)}%", num(zero_n(t, 0)), num(zero_n(t, 1))] for t in ts]
    print("要让单侧 95% 上限低于阈值，所需的最少次数（0 到 2 次发生时用精确上限）。")
    print("同一张表也给出全部成功、至多 1 次失败时，说明成功率至少为 1 - 阈值所需的次数。")
    dataset.print_table(["阈值", "0 次", "至多 1 次"], rows)


def cmd_power(o) -> None:
    if o.sd is not None and o.delta is not None:
        sd, delta = o.sd, o.delta
        print(f"逐任务差的标准差 s_d = {sd:g}，要检出的差 δ = {gpts(delta)} 个百分点，双侧 5%、功效 80%：")
        rows = [
            ["正态近似的任务数", num(math.ceil(tasks_needed(sd, delta) - 1e-9))],
            ["按 t 分布逐个检查", num(tasks_needed_t(sd, delta))],
        ]
        if o.n:
            rows.append([f"{o.n} 个任务能检出的最小差", f"{pts(detectable(sd, o.n))} 个百分点"])
            rows.append([f"{o.n} 个任务检出 δ 的功效", pct(norm_cdf(delta * math.sqrt(o.n) / sd - Z2))])
        dataset.print_table(["", "值"], rows)
        return
    sds = parse_list(o.sds)
    ds = parse_list(o.deltas)
    head = ["δ（百分点）"] + [f"s_d = {s:g}" for s in sds]
    rows = [[gpts(d)] + [num(math.ceil(tasks_needed(s, d) - 1e-9)) for s in sds] for d in ds]
    print("配对比较以双侧 5%、80% 功效检出平均差 δ 所需的任务数，s_d 是逐任务差的标准差：")
    print("n = ((z_0.975 + z_0.8) s_d / δ)²，z 取未取整的 1.95996 与 0.84162，向上取整；")
    print("非劣效检验把 δ 换成界值，两个版本真实相同时的任务数。")
    dataset.print_table(head, rows)


def cmd_props(o) -> None:
    if o.p1 is not None and o.delta is not None:
        n = sessions_needed(o.p1, o.delta, 1.0, 0.0, by_user=False)["per_arm"]
        print(f"p = {pct(o.p1)}，检出 p 与 p + {gpts(o.delta)} 个百分点之差，双侧 5%、功效 80%：每组 {num(math.ceil(n - 1e-9))}")
        return
    ps = parse_list(o.p)
    ds = parse_list(o.deltas)
    head = ["δ（百分点）"] + [f"p = {pct(p, 0)}" for p in ps]
    rows = [[gpts(d)] + [num(math.ceil(sessions_needed(p, d, 1.0, 0.0, by_user=False)["per_arm"] - 1e-9)) for p in ps] for d in ds]
    print("两个独立比例 p 与 p + δ，双侧 5%、80% 功效，每组所需的单位数：")
    print("n = (z_0.975 + z_0.8)² [p(1 - p) + (p + δ)(1 - p - δ)] / δ²，z 取未取整的值，向上取整；")
    print("单位成组时再乘设计效应。")
    dataset.print_table(head, rows)


def cmd_stable(o) -> None:
    ts = parse_list(o.t)
    rows = []
    for t in ts:
        cells = [f"{gpts(t)}%"]
        for f in (0.25, 0.5):
            s, first = stable_n(t, f * t)
            cells.append(f"{num(s)}（{num(first)}）")
        rows.append(cells)
    print("要说明发生率低于阈值（单侧 95% 上限低于阈值），真实比例为阈值的 1/4 或 1/2 时，")
    print("把握从此不低于 80% 的样本量；括号里是第一次达到 80% 的样本量。真实比例为 0 时见 zero。")
    dataset.print_table(["阈值", "真实比例 = 阈值/4", "= 阈值/2"], rows)


def cmd_pairs(o) -> None:
    rs = parse_list(o.r)
    rows = [[f"{r:g}", num(pairs_needed(r)), num(pairs_needed(r, 1.0))] for r in rs]
    print("双侧 5%、80% 功效检出相关大于 0 所需的对数：n = 3 + c ((z_0.975 + z_0.8) / artanh r)²，向上取整；")
    print("秩相关 c = 1.06（Fieller、Hartley 与 Pearson 的近似，见 Ruscio 2008 式 5），Pearson 相关 c = 1。")
    dataset.print_table(["r", "秩相关", "Pearson"], rows)
    print()
    print("n 个系统、没有并列时，秩相关的双侧 5% 临界值（P(|ρ| ≥ c) ≤ 0.05 的最小 c，枚举全部排列）：")
    crit = []
    for n in range(5, o.max_n + 1):
        c, p = spearman_critical(n)
        crit.append([str(n), f"{c:.3f}", f"{p:.3f}"])
    dataset.print_table(["n", "临界值", "p"], crit)


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description="区间、阈值与功效的速查和样本量表（附录三）。")
    sub = ap.add_subparsers(dest="cmd", required=True)

    s = sub.add_parser("interval", help="一个比例的区间与单侧上限、下限")
    s.add_argument("k", type=int)
    s.add_argument("n", type=int)
    s.set_defaults(fn=cmd_interval)

    s = sub.add_parser("diff", help="两个独立比例之差的 Newcombe 区间")
    for name in ("k1", "n1", "k2", "n2"):
        s.add_argument(name, type=int)
    s.set_defaults(fn=cmd_diff)

    s = sub.add_parser("width", help="按规则报告的区间的半宽")
    s.add_argument("--ns", default="10,20,30,50,100,200,500,1000", help="样本量，逗号分隔")
    s.add_argument("--p", default="0.5,0.1", help="成功比例，逗号分隔")
    s.set_defaults(fn=cmd_width)

    s = sub.add_parser("n-width", help="达到给定半宽所需的样本量")
    s.add_argument("--h", default="0.2,0.15,0.1,0.05,0.03,0.02", help="半宽，逗号分隔")
    s.add_argument("--p", default="0.5,0.1", help="成功比例，逗号分隔")
    s.set_defaults(fn=cmd_n_width)

    s = sub.add_parser("zero", help="说明低于阈值所需的次数")
    s.add_argument("--t", default="0.1,0.05,0.02,0.01,0.005,0.001", help="阈值，逗号分隔")
    s.set_defaults(fn=cmd_zero)

    s = sub.add_parser("power", help="配对比较所需的任务数")
    s.add_argument("--sds", default="0.25,0.3", help="表：逐任务差的标准差，逗号分隔")
    s.add_argument("--deltas", default="0.03,0.05,0.08,0.1,0.15,0.2", help="表：要检出的差，逗号分隔")
    s.add_argument("--sd", type=float, help="只算一组：逐任务差的标准差")
    s.add_argument("--delta", type=float, help="只算一组：要检出的差")
    s.add_argument("--n", type=int, help="只算一组时，再给出这么多任务的最小可检出差与功效")
    s.set_defaults(fn=cmd_power)

    s = sub.add_parser("props", help="两个独立比例，每组所需的数")
    s.add_argument("--p", default="0.5,0.1", help="表：基准比例，逗号分隔")
    s.add_argument("--deltas", default="0.01,0.02,0.05,0.1", help="表：要检出的差，逗号分隔")
    s.add_argument("--p1", type=float, help="只算一组：基准比例")
    s.add_argument("--delta", type=float, help="只算一组：要检出的差")
    s.set_defaults(fn=cmd_props)

    s = sub.add_parser("stable", help="阈值判断的精确功效：从此不低于 80%% 的样本量")
    s.add_argument("--t", default="0.1,0.05,0.02,0.01,0.005", help="阈值，逗号分隔")
    s.set_defaults(fn=cmd_stable)

    s = sub.add_parser("pairs", help="秩相关所需的对数与临界值")
    s.add_argument("--r", default="0.9,0.8,0.7,0.6,0.5,0.4,0.3", help="要检出的相关，逗号分隔")
    s.add_argument("--max-n", type=int, default=9, help="临界值表列到几个系统（枚举 n! 种排列），默认 9")
    s.set_defaults(fn=cmd_pairs)

    o = ap.parse_args(argv)
    o.fn(o)


if __name__ == "__main__":
    main(sys.argv[1:])
