"""第 38 章：分析线上实验的会话数据（data/online）。

data/online 是模拟数据：模拟用户与旅行项目的 agent 生成的会话，不是真实用户。离线分数和
线上结果出自同一个生成程序，两者的关系是 src/figures/lib/online.ts 里设定的，所以这份数据
可以用来练习实验分析的计算，不能用来检验离线分数能否预测真实用户的反应。

几个子命令：

  srm          样本比例检查：按随机分配的单位（用户）数两组各有多少，与设定的 50/50 作卡方
               检验。会话数也列出来，但会话数不是这项检查的依据：新版本可以真实地改变用户
               来访的次数，用户数则只由分配决定。
  compare      按分配的组（arm）比较两组的会话成功率（意向治疗分析）。给出两种区间：把
               会话当作相互独立（Newcombe 区间），和按用户聚类（Deng 等的 delta 法：成功
               率是两组各自“每个用户的成功次数之和 / 会话数之和”，方差按用户求）。两者之比
               是设计效应的估计。--served 改按实际服务的版本分组作对照（这种分法不是随机的）。
               --new 只看实验前没有用过产品的用户，--returning 只看老用户。
  exposure     按“距这个用户第一次会话的天数”分段，分别给老用户与新用户求两组之差，
               看新奇效应：差在头几天大、以后变小，而且只出现在老用户身上。
  daily        逐个日历日求两组之差，以及截至当天的累计差。
  consistency  离线与线上的一致性：每个配置的离线成功率（data/travel 的主设计，按任务求
               区间）与筛选实验（screening.csv）的线上结果（按用户聚类的区间），离线分数
               按线上的类别构成重新加权后的值及其区间（各领域的方差按构成的平方加权求和），
               以及离线两种算法与线上两种指标两两之间的秩相关（并列取平均名次）。--exclude
               去掉一组任务再算离线分数，写法与 compare.py 相同；configs.csv 的离线成绩
               去掉了第 11 章找出的三个缺陷任务，用 --exclude T43,T60,T06 得到同样的数。
  plan         线上实验要多少会话、多少天：两组成功率 p 与 p + delta，按用户随机分配、每个
               用户平均 m 个会话、用户内相关为 rho 时，每组会话数乘以设计效应 1 + (m - 1) rho；
               按会话随机分配时设计效应取 1。m 默认取随书数据按会话数加权的 3.6（每个会话
               所在用户的会话数的平均），rho 默认取估出的 0.09；用户数按每个用户平均的会话数
               --mean 换算，默认 1.9；会话数与用户数都向上取整。

用法：
  python3 code/stats/online.py srm data/online
  python3 code/stats/online.py compare data/online
  python3 code/stats/online.py compare data/online --new
  python3 code/stats/online.py exposure data/online
  python3 code/stats/online.py daily data/online
  python3 code/stats/online.py consistency data/online data/travel --exclude T43,T60,T06
  python3 code/stats/online.py plan --p 0.5 --delta 0.02 --m 3.6 --rho 0.09 --per-day 2000
"""

from __future__ import annotations

import argparse
import math
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import dataset  # noqa: E402
from dist import norm_cdf, norm_ppf  # noqa: E402
from intervals import wilson  # noqa: E402
from lang import by_lang

Z = norm_ppf(0.975)
CATEGORIES = ["oneway", "roundtrip", "hotel", "bundle", "refund", "change"]


# ---- 分布与区间

def chi2_sf(x: float, df: int) -> float:
    """卡方分布的右尾概率 P(X > x)，用正则化的上不完全伽马函数 Q(df/2, x/2)。"""
    if x <= 0:
        return 1.0
    a, y = df / 2, x / 2
    if y < a + 1:  # 级数
        term = s = 1 / a
        n = a
        for _ in range(1000):
            n += 1
            term *= y / n
            s += term
            if abs(term) < abs(s) * 1e-15:
                break
        return max(0.0, 1 - s * math.exp(-y + a * math.log(y) - math.lgamma(a)))
    b = y + 1 - a  # 连分式（Lentz）
    c, d = 1e300, 1 / b
    h = d
    for i in range(1, 1000):
        an = -i * (i - a)
        b += 2
        d = an * d + b
        d = 1e-300 if abs(d) < 1e-300 else d
        c = b + an / c
        c = 1e-300 if abs(c) < 1e-300 else c
        d = 1 / d
        delta = d * c
        h *= delta
        if abs(delta - 1) < 1e-15:
            break
    return min(1.0, math.exp(-y + a * math.log(y) - math.lgamma(a)) * h)


def srm_test(counts: list[float], shares: list[float] | None = None) -> tuple[float, float]:
    """各组的单位数 counts 与设定比例 shares（默认均分）的卡方检验，返回 (卡方值, p 值)。"""
    n = sum(counts)
    shares = shares or [1 / len(counts)] * len(counts)
    chi = sum((c - n * s) ** 2 / (n * s) for c, s in zip(counts, shares))
    return chi, chi2_sf(chi, len(counts) - 1)


def newcombe(k1: float, n1: float, k2: float, n2: float) -> tuple[float, float, float]:
    """两个独立比例之差 p2 - p1 与它的 Newcombe 混合得分区间（两组各用 Wilson 区间）。"""
    p1, p2 = k1 / n1, k2 / n2
    l1, u1 = wilson(p1, n1)
    l2, u2 = wilson(p2, n2)
    d = p2 - p1
    lo = d - math.sqrt((p2 - l2) ** 2 + (u1 - p1) ** 2)
    hi = d + math.sqrt((u2 - p2) ** 2 + (p1 - l1) ** 2)
    return d, lo, hi


def ratio_by_cluster(y: np.ndarray, cluster: np.ndarray) -> tuple[float, float, int]:
    """比率 R = sum(y) / 会话数，按 cluster（用户）求 delta 法的标准误。
    每个用户的成功次数 S_i 与会话数 N_i 看作独立同分布的一对，R = mean(S)/mean(N)，
    Var(R) ≈ sum((S_i - R N_i)^2) / (K (K - 1) mean(N)^2)，K 是用户数。"""
    ids, inv = np.unique(cluster, return_inverse=True)
    S = np.bincount(inv, weights=y)
    N = np.bincount(inv).astype(float)
    K = len(ids)
    R = S.sum() / N.sum()
    e = S - R * N
    var = (e ** 2).sum() / (K * (K - 1)) / N.mean() ** 2
    return R, math.sqrt(var), K


def icc_anova(y: np.ndarray, cluster: np.ndarray) -> float:
    """用户内相关的单因素方差分析估计（组大小不等时用 n0 校正）。"""
    ids, inv = np.unique(cluster, return_inverse=True)
    N = np.bincount(inv).astype(float)
    S = np.bincount(inv, weights=y)
    K, n = len(ids), len(y)
    grand = y.mean()
    means = S / N
    ssb = (N * (means - grand) ** 2).sum()
    ssw = ((y - means[inv]) ** 2).sum()
    msb, msw = ssb / (K - 1), ssw / (n - K)
    n0 = (n - (N ** 2).sum() / n) / (K - 1)
    s2b = max(0.0, (msb - msw) / n0)
    return s2b / (s2b + msw)


def diff_by_cluster(y: np.ndarray, arm: np.ndarray, cluster: np.ndarray, a: str = "A", b: str = "B") -> dict:
    """两组之差 B - A：会话独立的 Newcombe 区间与按用户聚类的 delta 法区间。

    每组的成功率 R_g = 该组成功次数之和 / 会话数之和。差的线性化：每个用户 i 贡献
    phi_i = (S_iB - R_B N_iB) / T_B - (S_iA - R_A N_iA) / T_A，T_g 是该组的会话总数，
    Var(差) ≈ K/(K - 1) * sum(phi_i^2)，K 是用户数。按用户随机分配时每个用户只在一组，
    这就是两组方差之和；按会话随机分配时同一用户两组都有，他的两份贡献在 phi_i 里相减，
    用户之间的差别大部分抵消，区间就接近把会话当作独立时的区间。"""
    ma, mb = arm == a, arm == b
    ids, inv = np.unique(cluster, return_inverse=True)
    K = len(ids)
    SA = np.bincount(inv[ma], weights=y[ma], minlength=K)
    NA = np.bincount(inv[ma], minlength=K).astype(float)
    SB = np.bincount(inv[mb], weights=y[mb], minlength=K)
    NB = np.bincount(inv[mb], minlength=K).astype(float)
    TA, TB = NA.sum(), NB.sum()
    ra, rb = SA.sum() / TA, SB.sum() / TB
    phi = (SB - rb * NB) / TB - (SA - ra * NA) / TA
    se = math.sqrt(K / (K - 1) * (phi ** 2).sum())
    d = rb - ra
    nd, nlo, nhi = newcombe(y[ma].sum(), ma.sum(), y[mb].sum(), mb.sum())
    se_naive = math.sqrt(ra * (1 - ra) / ma.sum() + rb * (1 - rb) / mb.sum())
    return {
        "a": ra, "b": rb, "diff": d, "lo": d - Z * se, "hi": d + Z * se, "se": se,
        "naive_lo": nlo, "naive_hi": nhi, "se_naive": se_naive,
        "deff": (se / se_naive) ** 2, "users": (int((NA > 0).sum()), int((NB > 0).sum())),
        "sessions": (int(ma.sum()), int(mb.sum())),
    }


def avg_ranks(v: np.ndarray, tol: float = 1e-9) -> np.ndarray:
    """名次（从 0 起），相差不到 tol 的值算并列，取平均名次。"""
    v = np.asarray(v, dtype=float)
    order = np.argsort(v, kind="stable")
    r = np.empty(len(v))
    i = 0
    while i < len(v):
        j = i
        while j + 1 < len(v) and v[order[j + 1]] - v[order[i]] <= tol:
            j += 1
        r[order[i:j + 1]] = (i + j) / 2
        i = j + 1
    return r


def spearman(x: np.ndarray, y: np.ndarray) -> float:
    """Spearman 秩相关：两列名次的 Pearson 相关，并列取平均名次。"""
    return float(np.corrcoef(avg_ranks(x), avg_ranks(y))[0, 1])


def spearman_interval(r: float, n: int) -> tuple[float, float]:
    """Spearman 秩相关的近似 95% 区间：Fisher 变换，标准误 sqrt(1.06 / (n - 3))。

    1.06 是 Fieller、Hartley 与 Pearson（1957）的近似，转引自 Ruscio（2008），Journal of Modern
    Applied Statistical Methods 7(2) 第 418 页式 (5)，doi:10.22237/jmasm/1225512360（2026 年 12 月 16 日读取）。"""
    z = math.atanh(max(-0.999999, min(0.999999, r)))
    se = math.sqrt(1.06 / (n - 3))
    return math.tanh(z - Z * se), math.tanh(z + Z * se)


def sessions_needed(p: float, delta: float, m: float, rho: float, by_user: bool = True, power: float = 0.8,
                    mean: float | None = None) -> dict:
    """检出 p 与 p + delta 之差（双侧 5%、功效 power）每组要多少会话、多少用户，都向上取整。

    m 是设计效应里的会话数，按会话数加权（sum n_i^2 / sum n_i）；用户数按每个用户平均的
    会话数 mean 换算，不给时取 m（每个用户的会话数都相同时两者相等）。"""
    zb = norm_ppf(power)
    q = p + delta
    n = (Z + zb) ** 2 * (p * (1 - p) + q * (1 - q)) / delta ** 2
    deff = 1 + (m - 1) * rho if by_user else 1.0
    per_arm = math.ceil(n * deff - 1e-9)
    return {"per_arm": per_arm, "deff": deff, "users_per_arm": math.ceil(per_arm / (mean or m) - 1e-9)}


# ---- 读数据

def load_online(path: str) -> dict[str, dict[str, np.ndarray]]:
    out = {}
    for name in ("sessions", "screening", "configs"):
        f = os.path.join(path, f"{name}.csv")
        if not os.path.exists(f):
            dataset.fail(by_lang(f"找不到 {f}。先运行 node code/generate.ts 生成数据。",
                                 f"{f} not found. Run node code/generate.ts first to generate the data."))
        out[name] = dataset.read_csv(f)
    return out


def pct(x: float, d: int = 1) -> str:
    return f"{x * 100:.{d}f}%"


def pp(x: float, d: int = 1) -> str:
    return f"{x * 100:+.{d}f}"


def first_day(S: dict[str, np.ndarray]) -> np.ndarray:
    """每个会话的用户第一次会话的日子。"""
    user, day = S["user"], S["day"]
    ids, inv = np.unique(user, return_inverse=True)
    first = np.full(len(ids), np.inf)
    np.minimum.at(first, inv, day)
    return first[inv]


# ---- 子命令

def cmd_srm(args) -> None:
    S = load_online(args.dir)["sessions"]
    arm, user = S["arm"], S["user"]
    users = {g: len(np.unique(user[arm == g])) for g in ("A", "B")}
    sess = {g: int((arm == g).sum()) for g in ("A", "B")}
    chi, p = srm_test([users["A"], users["B"]])
    print(by_lang("样本比例检查（模拟数据）：设定 A、B 各 50%，按用户（随机分配的单位）计",
                  "Sample ratio check (simulated data): A and B are set to 50% each, counted by user (the unit of "
                  "random assignment)"))
    dataset.print_table(["", "A", "B", by_lang("B 的占比", "Share of B")], [
        [by_lang("用户", "Users"), users["A"], users["B"], pct(users["B"] / (users["A"] + users["B"]), 2)],
        [by_lang("会话（只作参考）", "Sessions (for reference only)"), sess["A"], sess["B"], pct(sess["B"] / (sess["A"] + sess["B"]), 2)],
    ])
    print(by_lang(f"  卡方 = {chi:.2f}，自由度 1，p = {p:.2g}", f"  chi-square = {chi:.2f}, 1 degree of freedom, p = {p:.2g}"))
    print(by_lang("  p 很小时先查原因，不要直接比较两组：分配、服务、记录、清洗哪一步丢了单位。",
                  "  When p is very small, find the cause first and do not compare the two groups directly: which step "
                  "lost units, assignment, serving, logging, or cleaning?"))
    # 逐日新进入的用户
    fd = first_day(S)
    rows = []
    for d in range(1, int(S["day"].max()) + 1):
        m = S["day"] == fd
        m &= S["day"] == d
        na = len(np.unique(user[m & (arm == "A")]))
        nb = len(np.unique(user[m & (arm == "B")]))
        rows.append([by_lang(f"第 {d} 天", f"Day {d}"), na, nb, pct(nb / (na + nb), 1)])
    print(by_lang("\n每天新进入实验的用户：", "\nUsers entering the experiment each day:"))
    dataset.print_table(["", "A", "B", by_lang("B 的占比", "Share of B")], rows)
    if "first_reply_s" in S:
        med = {g: float(np.median(S["first_reply_s"][arm == g])) for g in ("A", "B")}
        print(by_lang(f"\n首次回复的中位数：A {med['A']:.1f} 秒，B {med['B']:.1f} 秒",
                      f"\nMedian time to the first reply: A {med['A']:.1f} seconds, B {med['B']:.1f} seconds"))


def cmd_compare(args) -> None:
    S = load_online(args.dir)["sessions"]
    m = np.ones(len(S["user"]), dtype=bool)
    who = by_lang("全部用户", "all users")
    if args.new:
        m &= S["returning"] == 0
        who = by_lang("实验前没有用过的用户", "users who had not used it before the experiment")
    if args.returning:
        m &= S["returning"] == 1
        who = by_lang("老用户", "returning users")
    y = S[args.metric][m]
    keep = ~np.isnan(y)
    y = y[keep]
    if args.served:
        group = np.where(S["served"][m][keep] == "M2-H1+", "B", "A")
        how = by_lang("按实际服务的版本分组（不是随机分组，只作对照）",
                      "grouped by the version actually served (not a random grouping, for contrast only)")
    else:
        group = S["arm"][m][keep]
        how = by_lang("按分配的组（意向治疗）", "by assigned group (intention-to-treat)")
    user = S["user"][m][keep]
    r = diff_by_cluster(y, group, user)
    print(by_lang(f"{args.metric}：B - A，{how}，{who}（模拟数据）", f"{args.metric}: B - A, {how}, {who} (simulated data)"))
    dataset.print_table(["", "A", "B"], [
        [by_lang("用户", "Users"), r["users"][0], r["users"][1]],
        [by_lang("会话", "Sessions"), r["sessions"][0], r["sessions"][1]],
        [by_lang("比例", "Proportion"), pct(r["a"]), pct(r["b"])],
    ])
    print(by_lang(f"  差 {pp(r['diff'])} 个百分点", f"  Difference {pp(r['diff'])} percentage points"))
    print(by_lang(f"  会话当作独立（Newcombe）：95% 区间 {pp(r['naive_lo'])} 到 {pp(r['naive_hi'])}",
                  f"  Sessions taken as independent (Newcombe): 95% interval {pp(r['naive_lo'])} to {pp(r['naive_hi'])}"))
    print(by_lang(f"  按用户聚类（delta 法）：95% 区间 {pp(r['lo'])} 到 {pp(r['hi'])}",
                  f"  Clustered by user (delta method): 95% interval {pp(r['lo'])} to {pp(r['hi'])}"))
    print(by_lang(f"  方差之比（设计效应的估计）{r['deff']:.2f}；用户内相关的估计 {icc_anova(y, user):.3f}；"
                  f"每个用户平均 {len(y) / sum(r['users']):.2f} 个会话",
                  f"  Ratio of variances (estimate of the design effect) {r['deff']:.2f}; estimated correlation within "
                  f"users {icc_anova(y, user):.3f}; {len(y) / sum(r['users']):.2f} sessions per user on average"))
    if args.metric == "confirmed":
        print(by_lang("  注意：confirmed 只在用户回答了弹窗时才有，没回答的会话不计，回答与否又和结果有关。",
                      "  Note: confirmed exists only when the user answered the pop-up. Sessions without an answer are "
                      "not counted, and whether a user answers is related to the outcome."))


def cmd_exposure(args) -> None:
    S = load_online(args.dir)["sessions"]
    since = S["day"] - first_day(S)
    bins = [(0, 0), (1, 3), (4, 7), (8, 13)]
    print(by_lang("B - A 的成功率之差，按距用户第一次会话的天数分段（模拟数据，按用户聚类的 95% 区间）",
                  "Difference in success rate, B - A, by days since the user's first session (simulated data, 95% "
                  "interval clustered by user)"))
    rows = []
    for ret, label in ((1, by_lang("老用户", "Returning")), (0, by_lang("新用户", "New"))):
        for lo, hi in bins:
            m = (S["returning"] == ret) & (since >= lo) & (since <= hi)
            r = diff_by_cluster(S["success"][m], S["arm"][m], S["user"][m])
            span = by_lang(f"第 {lo} 天", f"day {lo}") if lo == hi else by_lang(f"第 {lo}–{hi} 天", f"days {lo}–{hi}")
            rows.append([label, span, sum(r["sessions"]), pp(r["diff"]), by_lang(f"{pp(r['lo'])} 到 {pp(r['hi'])}",
                                                                                 f"{pp(r['lo'])} to {pp(r['hi'])}")])
    dataset.print_table([by_lang("用户", "Users"), by_lang("距首次会话", "Since first session"), by_lang("会话", "Sessions"), by_lang("差", "Difference"), by_lang("95% 区间", "95% interval")], rows)


def cmd_daily(args) -> None:
    S = load_online(args.dir)["sessions"]
    rows = []
    for d in range(1, int(S["day"].max()) + 1):
        m = S["day"] == d
        r = diff_by_cluster(S["success"][m], S["arm"][m], S["user"][m])
        c = S["day"] <= d
        rc = diff_by_cluster(S["success"][c], S["arm"][c], S["user"][c])
        rows.append([by_lang(f"第 {d} 天", f"Day {d}"), sum(r["sessions"]), pp(r["diff"]), by_lang(f"{pp(r['lo'])} 到 {pp(r['hi'])}",
                                                                            f"{pp(r['lo'])} to {pp(r['hi'])}"),
                     pp(rc["diff"]), by_lang(f"{pp(rc['lo'])} 到 {pp(rc['hi'])}", f"{pp(rc['lo'])} to {pp(rc['hi'])}")])
    print(by_lang("B - A 的成功率之差，逐日与累计（模拟数据，按用户聚类的 95% 区间）",
                  "Difference in success rate, B - A, by day and cumulative (simulated data, 95% interval clustered by "
                  "user)"))
    dataset.print_table(["", by_lang("会话", "Sessions"), by_lang("当天", "Of the day"), by_lang("当天的区间", "Interval of the day"), by_lang("累计", "Cumulative"), by_lang("累计的区间", "Cumulative interval")], rows)


def offline_by_config(travel: str, configs: list[str], exclude: tuple[str, ...] = ()) -> dict[str, dict]:
    """离线成功率：主设计（模拟用户 U1），中断的试验不计，exclude 里的任务不计；按任务求
    均值，t 区间按任务。另给每个业务领域的成功率和它的方差 s_d² / n_d（按领域内的任务求），
    供按线上构成重新加权。"""
    from dist import t_ppf
    ds = dataset.load(travel)
    T = ds.trials
    dom = dict(zip(ds.tasks["task"], ds.tasks["domain"]))
    ok = (T["user"] == "U1") & (T["infra_error"] == "") & ~np.isin(T["task"], list(exclude))
    out = {}
    for c in configs:
        m = ok & (T["system"] == c)
        tasks = sorted(set(T["task"][m]))
        means = np.array([T["success"][m & (T["task"] == t)].mean() for t in tasks])
        n = len(means)
        half = t_ppf(0.975, n - 1) * means.std(ddof=1) / math.sqrt(n)
        by, byvar = {}, {}
        for d in CATEGORIES:
            x = means[np.array([dom[t] == d for t in tasks])]
            by[d] = x.mean()
            byvar[d] = x.var(ddof=1) / len(x)
        out[c] = {"rate": means.mean(), "lo": means.mean() - half, "hi": means.mean() + half, "by": by, "byvar": byvar,
                  "tasks": n, "k": int(T["success"][m].sum()), "n": int(m.sum())}
    return out


def reweight(o: dict, mix: np.ndarray) -> tuple[float, float, float]:
    """离线分数按线上的类别构成重新加权：w = Σ mix_d · 领域 d 的成功率，各领域独立，
    方差 Σ mix_d² · s_d² / n_d；返回 w 与正态近似的 95% 区间。"""
    w = float(sum(o["by"][d] * mix[i] for i, d in enumerate(CATEGORIES)))
    se = math.sqrt(sum(o["byvar"][d] * mix[i] ** 2 for i, d in enumerate(CATEGORIES)))
    return w, w - Z * se, w + Z * se


def consistency(D: dict, travel: str, exclude: tuple[str, ...] = ()) -> dict:
    """每个配置的离线两种分数与线上两种结果，以及两两之间的秩相关（c38-consistency 画的数）。"""
    E = D["screening"]
    configs = list(D["configs"]["config"])
    off = offline_by_config(travel, configs, exclude)
    mix = np.array([(E["category"] == d).mean() for d in CATEGORIES])
    rows = {}
    for c in configs:
        m = E["config"] == c
        rb, sb, k = ratio_by_cluster(E["booked"][m], E["user"][m])
        rs, ss, _ = ratio_by_cluster(E["success"][m], E["user"][m])
        w, wlo, whi = reweight(off[c], mix)
        rows[c] = {"off": off[c], "w": w, "wlo": wlo, "whi": whi, "users": k,
                   "booked": rb, "booked_lo": rb - Z * sb, "booked_hi": rb + Z * sb,
                   "success": rs, "success_lo": rs - Z * ss, "success_hi": rs + Z * ss}
    col = lambda f: np.array([f(rows[c]) for c in configs])  # noqa: E731
    xs, xw = col(lambda r: r["off"]["rate"]), col(lambda r: r["w"])
    ys, yb = col(lambda r: r["success"]), col(lambda r: r["booked"])
    rho = {}
    for key, x, y in (("raw_success", xs, ys), ("weighted_success", xw, ys), ("raw_booked", xs, yb), ("weighted_booked", xw, yb)):
        r = spearman(x, y)
        rho[key] = (r, *spearman_interval(r, len(configs)))
    same = all((off[c]["k"], off[c]["n"]) == (int(k), int(n))
               for c, k, n in zip(configs, D["configs"]["offline_k"], D["configs"]["offline_n"]))
    return {"configs": configs, "mix": mix, "rows": rows, "rho": rho, "matches_configs_csv": same}


def cmd_consistency(args) -> None:
    D = load_online(args.dir)
    exclude = tuple(t.strip() for t in args.exclude.split(",") if t.strip())
    R = consistency(D, args.travel, exclude)
    rows = []
    for c in R["configs"]:
        r = R["rows"][c]
        o = r["off"]
        rows.append([c, pct(o["rate"]), f"{pct(o['lo'])}–{pct(o['hi'])}", pct(r["w"]), f"{pct(r['wlo'])}–{pct(r['whi'])}", r["users"],
                     pct(r["booked"]), f"{pct(r['booked_lo'])}–{pct(r['booked_hi'])}", pct(r["success"]), f"{pct(r['success_lo'])}–{pct(r['success_hi'])}"])
    n_tasks = R["rows"][R["configs"][0]]["off"]["tasks"]
    dropped = by_lang(f"去掉 {len(exclude)} 个任务：{'、'.join(exclude)}",
                      f"{len(exclude)} tasks left out: {', '.join(exclude)}") if exclude else by_lang("没有去掉任务", "no task left out")
    print(by_lang(f"离线成功率与线上结果（模拟数据；离线 {n_tasks} 个任务，{dropped}，按任务求区间；线上按用户聚类）",
                  f"Offline success rate and results in production (simulated data; offline {n_tasks} tasks, {dropped}, "
                  "intervals by task; production clustered by user)"))
    if not R["matches_configs_csv"]:
        print(by_lang("  注意：这样算出的离线成功次数与 configs.csv 不同。configs.csv 去掉了第 11 章找出的"
                      "三个缺陷任务，加 --exclude T43,T60,T06 得到同样的数。",
                      "  Note: the offline success counts computed this way differ from configs.csv, which leaves out "
                      "the three defective tasks found in Chapter 11; add --exclude T43,T60,T06 to get the same "
                      "numbers."))
    print(by_lang("线上的类别构成：", "Categories in production: ") + by_lang("，", ", ").join(f"{d} {pct(x, 0)}" for d, x in zip(CATEGORIES, R["mix"])))
    dataset.print_table([by_lang("配置", "Configuration"), by_lang("离线", "Offline"), by_lang("离线 95% 区间", "Offline 95% interval"), by_lang("按线上构成加权", "Weighted by production mix"), by_lang("加权的 95% 区间", "Weighted 95% interval"), by_lang("线上用户", "Production users"),
                         by_lang("线上订成", "Production booked"), by_lang("订成 95% 区间", "Booked 95% interval"), by_lang("线上成功", "Production success"), by_lang("成功 95% 区间", "Success 95% interval")], rows)
    n = len(R["configs"])
    labels = {"raw_success": by_lang("离线 与 线上成功", "offline and production success"), "weighted_success": by_lang("加权离线 与 线上成功",
                                                                      "weighted offline and production success"),
              "raw_booked": by_lang("离线 与 线上订成", "offline and production booked"), "weighted_booked": by_lang("加权离线 与 线上订成",
                                                                    "weighted offline and production booked")}
    for key, label in labels.items():
        r, lo, hi = R["rho"][key]
        print(by_lang(f"  秩相关（{label}）：{r:.2f}，近似 95% 区间 {lo:.2f} 到 {hi:.2f}（只有 {n} 个配置）",
                      f"  Rank correlation ({label}): {r:.2f}, approximate 95% interval {lo:.2f} to {hi:.2f} (only {n} "
                      "configurations)"))
    print(by_lang("  这份数据的离线与线上关系是生成程序设定的，见 truth.json；它不能说明真实用户会怎样。",
                  "  The relation between offline and production in these data is set by the generating program, see "
                  "truth.json; it says nothing about how real users would behave."))


def cmd_plan(args) -> None:
    for by_user, label in ((True, by_lang("按用户随机分配", "Random assignment by user")), (False, by_lang("按会话随机分配", "Random assignment by session"))):
        r = sessions_needed(args.p, args.delta, args.m, args.rho, by_user, mean=args.mean)
        days = 2 * r["per_arm"] / args.per_day
        print(by_lang(f"{label}：设计效应 {r['deff']:.2f}，每组 {r['per_arm']:,.0f} 个会话"
                      f"（约 {r['users_per_arm']:,.0f} 个用户），每天 {args.per_day:,} 个会话时约 {days:.1f} 天",
                      f"{label}: design effect {r['deff']:.2f}, {r['per_arm']:,.0f} sessions per group (about "
                      f"{r['users_per_arm']:,.0f} users), about {days:.1f} days at {args.per_day:,} sessions a day"))
    print(by_lang("  至少跑满一周，让每个星期几都出现（Kohavi 等）。按会话分配省流量，但同一用户会在两个版本之间来回。",
                  "  Run for at least a full week, so that every day of the week occurs (Kohavi et al.). Assignment by "
                  "session saves traffic, but the same user moves back and forth between the two versions."))


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("分析 data/online 的线上实验（模拟数据）",
                                                     "Analyze the online experiments in data/online (simulated data)"))
    sub = ap.add_subparsers(dest="cmd", required=True)
    for name in ("srm", "compare", "exposure", "daily"):
        p = sub.add_parser(name)
        p.add_argument("dir")
        if name == "compare":
            p.add_argument("--metric", default="success", choices=["success", "booked", "confirmed", "complaint", "handoff"])
            p.add_argument("--served", action="store_true")
            p.add_argument("--new", action="store_true")
            p.add_argument("--returning", action="store_true")
    p = sub.add_parser("consistency")
    p.add_argument("dir")
    p.add_argument("travel")
    p.add_argument("--exclude", default="", help=by_lang("去掉这些任务再算离线分数，逗号分隔，例如 T43,T60,T06",
                                                         "leave these tasks out before computing the offline scores, "
                                                         "separated by commas, for example T43,T60,T06"))
    p = sub.add_parser("plan")
    p.add_argument("--p", type=float, default=0.5)
    p.add_argument("--delta", type=float, default=0.02)
    p.add_argument("--m", type=float, default=3.6, help=by_lang("每个用户的会话数，按会话数加权的平均",
                                                                "sessions per user, a mean weighted by the number of sessions"))
    p.add_argument("--rho", type=float, default=0.09)
    p.add_argument("--mean", type=float, default=1.9, help=by_lang("每个用户平均的会话数，用来把会话数换算成用户数",
                                                                   "mean sessions per user, used to convert sessions to users"))
    p.add_argument("--per-day", type=int, default=2000)
    args = ap.parse_args(argv)
    {"srm": cmd_srm, "compare": cmd_compare, "exposure": cmd_exposure, "daily": cmd_daily,
     "consistency": cmd_consistency, "plan": cmd_plan}[args.cmd](args)


if __name__ == "__main__":
    main(sys.argv[1:])
