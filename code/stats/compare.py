"""第 17 章：比较两个被测系统，以及同时比较很多对。

两个系统在同一组任务上运行时，比较应当配对：先在每个任务上求两个系统的差
d_t = 新系统的结果 - 旧系统的结果，再对 d_t 求均值和区间。任务难度同时作用于两个
系统，配对把它从差中消掉；两个系统的逐任务相关为 r、方差相近时，差的方差约为
不配对时的 (1 - r) 倍。本脚本把不配对的做法也算出来作对照。

其余几件事：

  - 差的方差拆成两部分：任务之间真实差的方差 σ²_Δ，与每次试验的噪声 σ²_e（按试验
    序号配对，同一任务内 d_tk 的方差）。每个任务做 k 次试验时，逐任务差的方差约为
    σ²_Δ + σ²_e/k。旅行、机器人、长期经营的第 k 次试验在各系统之间共用环境种子，
    σ²_e 里已经扣掉了这部分共同的波动。
  - 功效：差的标准差为 s_d 时，以双侧显著性水平 alpha、功效 1 - beta 检出差 delta
    需要约 n = ((z_{1-alpha/2} + z_{1-beta}) s_d / delta)² 个任务；反过来，手头的任务数
    下 80% 功效能检出的最小差是 (z_{1-alpha/2} + z_{0.8}) s_d / √n。把 s_d 换成
    √(σ²_Δ + σ²_e/k)，就得到每个任务做 k 次试验时的任务数。任务少时把 z 换成 t
    分布的分位数、逐个检查 n，结果多一两个任务。s_d 本身是从手头的任务估计的，
    60 个任务时它的相对误差约 ±9%，算出的任务数相应有约 ±18% 的出入（一个标准误）。
  - 非劣效：给定可以接受的最大退步 margin，差的双侧 95% 区间的下端（单侧 2.5%）
    高于 -margin 时，才能说新系统“不比旧系统差”。区间跨过 0 不等于“没有差别”。
    真实差为 0 时，以 80% 功效通过这一检验约需 ((z_{0.975} + z_{0.8}) s_d / margin)²
    个任务；脚本在非劣效结果下面给出这个数。
  - 多重比较：同时比较 m 对系统时，至少一对出现假阳性的概率远大于 alpha。脚本给出
    Bonferroni、Holm（控制族错误率）与 Benjamini-Hochberg（控制错误发现率）校正后的
    p 值，以及按 Bonferroni 放宽的区间（每个区间的水平是 1 - alpha/m）。
  - 序贯：把任务一个一个加进来，每加一个就看一次。直接用普通区间这样看，错判的
    概率会越看越大；--sequential 改用下注式的置信序列（Waudby-Smith 与 Ramdas 的
    hedged capital，下注比例按此前的结果调整），它对任何时刻停下都成立，序列不含 0
    就可以停。--reps 从手头逐任务的差中有放回地抽任务、重复很多次，给出停下所需
    任务数的分布；那时的“真实差”就是手头的平均差。结果须有上下界（成功率之差在
    -1 到 1 之间；连续结果用 --bounds=下界,上界 给出，等号不能省，因为下界是负数）。
    界给得越宽，置信序列越宽、停得越晚。
  - 回归门禁（第 24 章，--gate 与 --margin 同用）：回归集是固定的一批任务，结论只对
    这批任务成立，所以标准误里只有试验这一层（第 17 章）：√(σ²_e/(n k))，σ²_e 同上，
    n 是任务数，k 是每个任务的试验次数；分位数与第 17 章一样用自由度 n - 1 的 t 分布。
    差的双侧 95% 区间的下端高于 -margin 时“通过”，上端也低于 -margin 时“拦下”，
    区间跨过 -margin 时“待定”：数据还分不出来，要么按事先定好的查看加试验，要么交给
    人决定，不能重跑一遍取好的那次。退出码 0 通过、1 拦下、3 待定（2 留给出错），
    持续集成的任务按退出码决定是否放行。每个任务只做 1 次试验时任务内的噪声估不出，
    改用逐任务差的标准差（包含任务之间的部分，偏保守）。
  - 门禁的误拦与漏拦（--simulate-gate k，与 --margin 同用）：以旧系统手头的逐任务
    成功率（向 0.5 稍作收缩）为回归集的真实成功概率，新版本在对数几率上整体平移，使
    回归集上的平均变化恰为给定的值；每个任务两个版本各做 k 次试验，按 --gate 的算法
    判定，重复 --reps 次（默认 4000），数通过、待定、拦下的比例，并与正态近似
    P(通过) ≈ Φ((变化 + margin)/se - t) 对照。变化不小于 0 而没有通过，是误拦；变化
    比 -margin 还差而通过了，是漏拦。

默认比较项目中的基础版本与改进版本（例如 M2-H1 与 M2-H1+），中断的试验都不计；
--infra fail 只把超时和内存不足（可能是限额结束的试验）记为失败，接口限流和仿真器
出错只能是基础设施错误，两种算法里都不计。标题下面按系统和原因列出中断的试验。

--exclude 去掉一组任务（逗号分隔的任务编号）之后再比较，例如读过轨迹、认定参考答案
有误的任务。去掉哪些要在看比较结果之前定下，写进命令，而不是改动数据文件；报告里
不去掉与去掉的两个结果都给（第 20 章）。

用法：
  python3 code/stats/compare.py data/coding
  python3 code/stats/compare.py data/coding --a M1-H1 --b M2-H2 --delta 0.05
  python3 code/stats/compare.py data/coding --margin 0.03
  python3 code/stats/compare.py data/travel --margin 0.03 --exclude T43,T60,T06
  python3 code/stats/compare.py data/coding --pairs
  python3 code/stats/compare.py data/robot --sequential
  python3 code/stats/compare.py data/robot --sequential --reps 1000
  python3 code/stats/compare.py data/operations --sequential --bounds=-5000,5000
  python3 code/stats/compare.py data/coding --margin 0.10 --gate
  python3 code/stats/compare.py data/coding --margin 0.05 --simulate-gate 5
"""

from __future__ import annotations

import argparse
import dataclasses
import math
import sys

import numpy as np

import dataset
from dist import norm_cdf, norm_ppf, t_cdf, t_ppf
from lang import by_lang


INFRA_NAMES = {"rate_limit": by_lang("接口限流", "rate limit"), "sim_error": by_lang("仿真器出错", "simulator error"), "timeout": by_lang("超时", "timeout"), "oom": by_lang("内存不足", "out of memory")}


def drop_tasks(ds: dataset.Dataset, ids: list[str]) -> dataset.Dataset:
    """去掉这些任务的全部试验和任务行，返回新的数据集；任务编号不存在时报错。"""
    known = set(dataset.task_names(ds))
    bad = [t for t in ids if t not in known]
    if bad:
        dataset.fail(by_lang(f"没有任务 {'、'.join(bad)}；任务编号见 tasks.csv。",
                             f"no task {', '.join(bad)}; the task ids are in tasks.csv."))
    keep_tr = ~np.isin(ds.trials["task"], ids)
    keep_ta = ~np.isin(ds.tasks["task"], ids)
    return dataclasses.replace(ds, trials={k: v[keep_tr] for k, v in ds.trials.items()},
                               tasks={k: v[keep_ta] for k, v in ds.tasks.items()})


def interruptions(ds: dataset.Dataset, systems: list[str]) -> str:
    """主设计中各系统中断的试验，按原因计数，例如“M2-H1 接口限流 5、超时 3”。"""
    block = dataset.main_block(ds)
    parts = []
    for s in systems:
        kinds = ds.trials["infra_error"][block & (ds.trials["system"] == s) & dataset.infra(ds)]
        if len(kinds) == 0:
            parts.append(by_lang(f"{s} 没有", f"{s} none"))
            continue
        names, counts = np.unique(kinds, return_counts=True)
        parts.append(f"{s} " + by_lang("、", ", ").join(f"{INFRA_NAMES.get(k, k)} {c}" for k, c in zip(names, counts)))
    return by_lang("；", "; ").join(parts)


def task_means(ds: dataset.Dataset, systems: list[str], infra_as_fail: bool = False) -> tuple[list[str], np.ndarray]:
    """各系统逐任务的平均结果，只保留所有系统都有有效试验的任务。返回任务名与
    （任务 × 系统）矩阵。"""
    y = dataset.outcome(ds).astype(float)
    mask = dataset.main_block(ds)
    if infra_as_fail:
        if ds.info["kind"] != "binary":
            dataset.fail(by_lang("连续结果没有“失败”可记；基础设施失败的试验只能不计。",
                                 'a continuous outcome has no "failure" to record; trials with infrastructure failures '
                                 "can only be left out."))
        y = np.where(dataset.limit_like(ds), 0.0, y)
        mask = mask & ~dataset.rerun_only(ds)
    else:
        mask = mask & ~dataset.infra(ds)
    per = {}
    for s in systems:
        t, m, _ = dataset.per_task(ds, s, y, mask)
        per[s] = dict(zip(t, m))
    common = [t for t in dataset.task_names(ds) if all(t in per[s] for s in systems)]
    return common, np.array([[per[s][t] for s in systems] for t in common])


def paired(x: np.ndarray, z: np.ndarray, level: float = 0.95, reps: int = 4000, seed: int = 0) -> dict:
    """配对比较 z - x：均值、标准差、t 区间、自助法区间与双侧 p 值；同时给出不配对的
    标准误与区间。"""
    d = z - x
    n = len(d)
    mean = float(d.mean())
    sd = float(d.std(ddof=1))
    se = sd / math.sqrt(n)
    q = t_ppf(0.5 + level / 2, n - 1)
    # All per-task differences equal: no spread to test against. Identical results
    # (every difference 0) are no evidence of a difference; a constant nonzero one is.
    t = mean / se if se > 0 else (0.0 if mean == 0 else math.copysign(float("inf"), mean))
    p = 2 * (1 - t_cdf(abs(t), n - 1)) if se > 0 else (1.0 if mean == 0 else 0.0)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, n, size=(reps, n))
    boot = d[idx].mean(1)
    lo, hi = np.quantile(boot, [(1 - level) / 2, (1 + level) / 2])
    # Unpaired: two independent groups of n, so 2n - 2 degrees of freedom for both the
    # interval and the p-value.
    se_u = math.sqrt(x.var(ddof=1) / n + z.var(ddof=1) / n)
    q_u = t_ppf(0.5 + level / 2, 2 * n - 2)
    r = float(np.corrcoef(x, z)[0, 1]) if x.std() > 0 and z.std() > 0 else float("nan")
    return {"n": n, "mean": mean, "sd": sd, "se": se, "t": t, "p": p, "ci": (mean - q * se, mean + q * se),
            "boot": (float(lo), float(hi)), "se_unpaired": se_u, "ci_unpaired": (mean - q_u * se_u, mean + q_u * se_u),
            "p_unpaired": 2 * (1 - t_cdf(abs(mean / se_u), 2 * n - 2)) if se_u > 0 else 0.0, "r": r, "d": d}


def components(ds: dataset.Dataset, a: str, b: str, infra_as_fail: bool = False) -> dict:
    """把逐任务差的方差拆成任务之间真实差的方差 s2_delta 与单次试验的噪声 s2_e。

    同一任务上两个系统的试验按试验序号配对（共用环境种子的项目里，第 k 次试验面对
    同样的环境），e_tk = y_B,tk - y_A,tk，只有两个系统都有有效试验的序号才配对；
    s2_e 是各任务内 e_tk 的样本方差的平均。设计是每个任务 k 次试验（取各任务试验数
    的众数）时，逐任务差（paired 用的那个，各自对全部有效试验求均值再相减）的方差
    的期望是 s2_delta + s2_e/k，所以 s2_delta = s_d² - s2_e/k，小于 0 时记为 0。
    因基础设施失败而少掉的试验（随书数据里约 4%）在这里忽略不计；这样拆出的两部分
    在 k 次时正好还原手头的 s_d，功效表里“手头的 s_d”一列与“每个任务 k 次”一列一致。"""
    y = dataset.outcome(ds).astype(float)
    ok = dataset.main_block(ds) & ~np.isnan(y)
    design = ok.copy()
    if infra_as_fail:
        y = np.where(dataset.limit_like(ds), 0.0, y)
        ok = ok & ~dataset.rerun_only(ds)
    else:
        ok = ok & ~dataset.infra(ds)
    sys_, task, trial = ds.trials["system"], ds.trials["task"], ds.trials["trial"]
    val: dict[tuple[str, str], dict[int, float]] = {}
    for i in np.nonzero(ok & ((sys_ == a) | (sys_ == b)))[0]:
        val.setdefault((sys_[i], task[i]), {})[int(trial[i])] = y[i]
    count: dict[tuple[str, str], int] = {}
    for i in np.nonzero(design & ((sys_ == a) | (sys_ == b)))[0]:
        count[(sys_[i], task[i])] = count.get((sys_[i], task[i]), 0) + 1
    vals, freq = np.unique(list(count.values()), return_counts=True)
    k = int(vals[np.argmax(freq)])
    within = []
    for t in dataset.task_names(ds):
        va, vb = val.get((a, t), {}), val.get((b, t), {})
        ks = sorted(set(va) & set(vb))
        if len(ks) >= 2:
            within.append(np.var([vb[j] - va[j] for j in ks], ddof=1))
    if not within:
        dataset.fail(by_lang("配对的试验太少，拆不开任务之间与试验之间的方差（至少要有任务做了两对以上的试验）。",
                             "too few paired trials to separate the variance between tasks from the variance between "
                             "trials (at least some tasks need two or more pairs of trials)."))
    _, M = task_means(ds, [a, b], infra_as_fail)
    d = M[:, 1] - M[:, 0]
    s2_d = float(np.var(d, ddof=1))
    s2_e = float(np.mean(within))
    s2_delta = max(0.0, s2_d - s2_e / k)
    # Rough standard error of s2_delta, from that of a sample variance under normality;
    # with few tasks and noisy trials it is of the same order as s2_delta itself.
    se_delta = s2_d * math.sqrt(2 / (len(d) - 1))
    return {"n": len(d), "s2_delta": s2_delta, "se_delta": se_delta, "s2_e": s2_e, "k": k}


def sd_at(comp: dict, k: float) -> float:
    """每个任务做 k 次试验时，逐任务差的标准差。k 取 inf 时只剩任务之间的部分。"""
    return math.sqrt(comp["s2_delta"] + (0.0 if math.isinf(k) else comp["s2_e"] / k))


def tasks_needed(sd: float, delta: float, alpha: float = 0.05, power: float = 0.8) -> float:
    """以双侧显著性水平 alpha 和给定功效检出平均差 delta 需要的任务数（正态近似）。"""
    return ((norm_ppf(1 - alpha / 2) + norm_ppf(power)) * sd / delta) ** 2


def tasks_needed_t(sd: float, delta: float, alpha: float = 0.05, power: float = 0.8, top: int = 100000) -> int:
    """同上，但用 t 分布的分位数逐个检查 n：功效约为 Φ(δ√n/s_d − t_{n−1, 1−α/2})，
    返回第一个达到所需功效的 n（任务少时比正态近似多一两个）。"""
    start = max(2, int(tasks_needed(sd, delta, alpha, power)) - 2)
    for n in range(start, top):
        if norm_cdf(delta * math.sqrt(n) / sd - t_ppf(1 - alpha / 2, n - 1)) >= power:
            return n
    return top


def betting_cs(d: np.ndarray, lo: float = -1.0, hi: float = 1.0, alpha: float = 0.05, step: float = 0.001,
               c: float = 0.5) -> dict:
    """下注式置信序列（hedged capital）：d_1, d_2, … 依次到来，取值在 [lo, hi] 内。

    先把 d 缩放到 x ∈ [0, 1]。对每个候选的均值 m，两个“赌徒”从本金 1 开始，一个押
    均值高于 m，一个押低于 m：K⁺ ← K⁺ (1 + λ⁺ (x − m))，K⁻ ← K⁻ (1 − λ⁻ (x − m))。
    下注比例只用此前的结果：λ = (μ̂ − m)/(σ̂² + (μ̂ − m)²)，λ⁺ 取它的正部、不超过
    c/m，λ⁻ 取它的负部的绝对值、不超过 c/(1 − m)；μ̂、σ̂² 带 1/2 与 1/4 的先验。
    均值真的是 m 时，K⁺ 与 K⁻ 都是从 1 出发的非负鞅，由 Ville 不等式，任何一个曾经
    达到 2/alpha 的概率不超过 alpha/2。任一个达到 2/alpha 的 m 就被排除，且之后
    一直排除（取历次的交集）。没被排除的 m 构成 1 − alpha 置信序列。

    返回每一步的下端与上端（缩放回 d 的单位），以及序列第一次不含 0 的步数（从 1
    数起；一直含 0 时为 None）。"""
    x = (np.asarray(d, float) - lo) / (hi - lo)
    ms = np.arange(step, 1, step)
    kp = np.ones_like(ms)
    km = np.ones_like(ms)
    alive = np.ones(len(ms), dtype=bool)
    m0 = (0 - lo) / (hi - lo)
    i0 = int(np.argmin(np.abs(ms - m0)))
    mu, s2, total, ss = 0.5, 0.25, 0.0, 0.0
    lower, upper, stop = [], [], None
    thr = 2 / alpha
    for t, xt in enumerate(x, start=1):
        lam = (mu - ms) / (s2 + (mu - ms) ** 2)
        lp = np.minimum(np.maximum(lam, 0), c / ms)
        lm = np.minimum(np.maximum(-lam, 0), c / (1 - ms))
        kp *= 1 + lp * (xt - ms)
        km *= 1 - lm * (xt - ms)
        alive &= (kp < thr) & (km < thr)
        total += xt
        mu_t = (0.5 + total) / (t + 1)
        ss += (xt - mu_t) ** 2
        s2 = (0.25 + ss) / (t + 1)
        mu = mu_t
        if alive.any():
            lower.append(lo + ms[alive][0] * (hi - lo))
            upper.append(lo + ms[alive][-1] * (hi - lo))
        else:  # every candidate excluded: the sample mean is the only point left
            lower.append(lo + mu * (hi - lo))
            upper.append(lo + mu * (hi - lo))
        if stop is None and not alive[i0]:
            stop = t
    return {"lower": np.array(lower), "upper": np.array(upper), "stop": stop}


def betting_stop(d: np.ndarray, lo: float = -1.0, hi: float = 1.0, alpha: float = 0.05, c: float = 0.5,
                 m0_value: float = 0.0) -> int | None:
    """只检验均值是否等于 m0_value（默认 0）：返回 betting_cs 在 m0_value 处第一次排除它的
    步数，一直没排除时为 None。与 betting_cs 同一套下注，只算一个 m，快得多。"""
    x = (np.asarray(d, float) - lo) / (hi - lo)
    m = (m0_value - lo) / (hi - lo)
    kp = km = 1.0
    mu, s2, total, ss = 0.5, 0.25, 0.0, 0.0
    thr = 2 / alpha
    for t, xt in enumerate(x, start=1):
        lam = (mu - m) / (s2 + (mu - m) ** 2)
        kp *= 1 + min(max(lam, 0.0), c / m) * (xt - m)
        km *= 1 - min(max(-lam, 0.0), c / (1 - m)) * (xt - m)
        if kp >= thr or km >= thr:
            return t
        total += xt
        mu_t = (0.5 + total) / (t + 1)
        ss += (xt - mu_t) ** 2
        s2 = (0.25 + ss) / (t + 1)
        mu = mu_t
    return None


def detectable(sd: float, n: int, alpha: float = 0.05, power: float = 0.8) -> float:
    """n 个任务时以给定功效能检出的最小平均差。"""
    return (norm_ppf(1 - alpha / 2) + norm_ppf(power)) * sd / math.sqrt(n)


def adjust(p: np.ndarray) -> dict[str, np.ndarray]:
    """多重比较校正后的 p 值：Bonferroni、Holm 与 Benjamini-Hochberg。"""
    m = len(p)
    order = np.argsort(p)
    bonf = np.minimum(1, p * m)
    holm = np.empty(m)
    run = 0.0
    for i, j in enumerate(order):
        run = max(run, min(1.0, (m - i) * p[j]))
        holm[j] = run
    bh = np.empty(m)
    run = 1.0
    for i in range(m - 1, -1, -1):
        j = order[i]
        run = min(run, m * p[j] / (i + 1))
        bh[j] = min(1.0, run)
    return {"bonferroni": bonf, "holm": holm, "bh": bh}


VERDICTS = {"pass": by_lang("通过", "pass"), "block": by_lang("拦下", "block"), "undecided": by_lang("待定", "inconclusive")}
EXIT_CODES = {"pass": 0, "block": 1, "undecided": 3}


def verdict(lo: float, hi: float, margin: float) -> str:
    """门禁的三种结论：区间下端高于 -margin 通过，上端低于 -margin 拦下，否则待定。"""
    if lo > -margin:
        return "pass"
    if hi < -margin:
        return "block"
    return "undecided"


def trials_per_task(ds: dataset.Dataset, systems: list[str]) -> int:
    """主设计中这几个系统每个任务的试验次数（取众数，中断的试验也算，是设计的次数）。"""
    mask = dataset.main_block(ds) & np.isin(ds.trials["system"], systems)
    count: dict[tuple[str, str], int] = {}
    for s, t in zip(ds.trials["system"][mask], ds.trials["task"][mask]):
        count[(s, t)] = count.get((s, t), 0) + 1
    if not count:
        dataset.fail(by_lang(f"没有 {'、'.join(systems)} 的试验。", f"no trials of {', '.join(systems)}."))
    vals, freq = np.unique(list(count.values()), return_counts=True)
    return int(vals[np.argmax(freq)])


def gate(ds: dataset.Dataset, a: str, b: str, margin: float, level: float = 0.95,
         infra_as_fail: bool = False) -> dict:
    """回归门禁：新版本 b 相对锚定版本 a，在这批任务上有没有差过 margin。

    逐任务差的均值 d̄ 与它的标准误 √(σ²_e/(n k))（只有试验这一层，结论只对这批任务成立），
    区间用自由度 n - 1 的 t 分位数。每个任务只有 1 次试验时，改用逐任务差的标准差
    s_d/√n（含任务之间的部分，偏保守），并在结果里注明。"""
    tasks, M = task_means(ds, [a, b], infra_as_fail)
    d = M[:, 1] - M[:, 0]
    n = len(d)
    if n < 2:
        dataset.fail(by_lang("两个系统共同的任务不到 2 个，无法判定。",
                             "the two systems have fewer than 2 tasks in common, so there is no verdict."))
    k = trials_per_task(ds, [a, b])
    if k >= 2:
        comp = components(ds, a, b, infra_as_fail)
        se, s2_e, how = math.sqrt(comp["s2_e"] / (n * comp["k"])), comp["s2_e"], "trials"
        k = comp["k"]
    else:
        se, s2_e, how = float(d.std(ddof=1)) / math.sqrt(n), float("nan"), "tasks"
    q = t_ppf(0.5 + level / 2, n - 1)
    mean = float(d.mean())
    lo, hi = mean - q * se, mean + q * se
    v = verdict(lo, hi, margin)
    return {"n": n, "k": k, "mean": mean, "se": se, "s2_e": s2_e, "q": q, "ci": (lo, hi), "verdict": v,
            "how": how, "tasks": tasks, "d": d}


def logit_shift(p: np.ndarray, delta: float) -> np.ndarray:
    """在对数几率上把 p 整体平移，使平均值恰好变化 delta（二分法）。"""
    lp = np.log(p) - np.log1p(-p)
    target = float(p.mean()) + delta
    if not 0 < target < 1:
        dataset.fail(by_lang(f"平均成功率 {p.mean():.3f} 加上 {delta:+.3f} 落在 0 到 1 之外。",
                             f"the mean success rate {p.mean():.3f} plus {delta:+.3f} falls outside 0 to 1."))
    lo, hi = -20.0, 20.0
    for _ in range(100):
        mid = (lo + hi) / 2
        if (1 / (1 + np.exp(-(lp + mid)))).mean() < target:
            lo = mid
        else:
            hi = mid
    return 1 / (1 + np.exp(-(lp + (lo + hi) / 2)))


def gate_rates(p_a: np.ndarray, delta: float, k: int, margin: float, reps: int = 4000,
               level: float = 0.95, seed: int = 0) -> dict:
    """已知每个任务真实成功概率时，门禁通过、待定、拦下的比例（模拟），以及正态近似。

    p_a 是锚定版本在回归集各任务上的成功概率；新版本按 logit_shift 平移，回归集上的
    平均变化恰为 delta。两个版本每个任务各做 k 次试验，彼此独立，按试验序号配对，
    判定的算法与 gate 相同（k = 1 时用逐任务差的标准差）。"""
    rng = np.random.default_rng(seed)
    n = len(p_a)
    p_b = logit_shift(p_a, delta)
    true = float(p_b.mean() - p_a.mean())
    q = t_ppf(0.5 + level / 2, n - 1)
    counts = {"pass": 0, "undecided": 0, "block": 0}
    done = 0
    while done < reps:
        r = min(1000, reps - done)
        ya = (rng.random((r, n, k)) < p_a[None, :, None]).astype(float)
        yb = (rng.random((r, n, k)) < p_b[None, :, None]).astype(float)
        d = yb.mean(2) - ya.mean(2)
        mean = d.mean(1)
        if k >= 2:
            s2_e = (yb - ya).var(axis=2, ddof=1).mean(1)
            se = np.sqrt(s2_e / (n * k))
        else:
            se = d.std(axis=1, ddof=1) / math.sqrt(n)
        lo, hi = mean - q * se, mean + q * se
        counts["pass"] += int((lo > -margin).sum())
        counts["block"] += int(((lo <= -margin) & (hi < -margin)).sum())
        done += r
    counts["undecided"] = reps - counts["pass"] - counts["block"]
    # Normal approximation with the true trial noise of the regression set.
    s2_true = float((p_a * (1 - p_a) + p_b * (1 - p_b)).mean())
    se_true = math.sqrt(s2_true / (n * k))
    approx_pass = norm_cdf((true + margin) / se_true - q)
    approx_block = norm_cdf((-margin - true) / se_true - q)
    return {"delta": true, "pass": counts["pass"] / reps, "undecided": counts["undecided"] / reps,
            "block": counts["block"] / reps, "approx_pass": approx_pass, "approx_block": approx_block,
            "s2_e": s2_true, "se": se_true, "reps": reps}


def fmt(v: float, ds: dataset.Dataset) -> str:
    return f"{v:+.0f}" if ds.project == "operations" else f"{v:+.3f}"


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("配对比较、功效、非劣效、多重比较与序贯比较（第 17 章）。",
                                                     "Paired comparison, power, non-inferiority, multiple comparisons, "
                                                     "and sequential comparison (Chapter 17)."))
    ap.add_argument("project", help=by_lang("项目目录，例如 data/coding", "project directory, for example data/coding"))
    ap.add_argument("--a", help=by_lang("旧系统，默认项目的基础版本", "old system, by default the project's base version"))
    ap.add_argument("--b", help=by_lang("新系统，默认项目的改进版本", "new system, by default the project's improved version"))
    ap.add_argument("--level", type=float, default=0.95)
    ap.add_argument("--delta", type=float, help=by_lang("功效分析中想检出的差，默认成功率取 0.02、0.05、0.10",
                                                        "the difference to detect in the power analysis; 0.02, 0.05, "
                                                        "and 0.10 by default for a success rate"))
    ap.add_argument("--trials", default="1,3,5,10", help=by_lang("功效分析中每个任务的试验次数，逗号分隔（默认 1,3,5,10）",
                                                                 "trials per task in the power analysis, separated by commas "
                                                                 "(1,3,5,10 by default)"))
    ap.add_argument("--margin", type=float, help=by_lang("非劣效检验中可以接受的最大退步，与结果同一单位",
                                                         "largest acceptable regression in the non-inferiority test, "
                                                         "in the unit of the outcome"))
    ap.add_argument("--pairs", action="store_true", help=by_lang("比较所有基础系统两两之间的差，并做多重比较校正",
                                                                 "compare all pairs of base systems, with corrections for "
                                                                 "multiple comparisons"))
    ap.add_argument("--sequential", action="store_true", help=by_lang("把任务按随机顺序一个一个加进来，给出置信序列与停下的位置",
                                                                      "add the tasks one by one in random order, and give the "
                                                                      "confidence sequence and the stopping point"))
    ap.add_argument("--reps", type=int, default=0, help=by_lang("与 --sequential 同用：有放回地重抽任务、重复这么多次，看停下所需任务数的分布",
                                                                "with --sequential: resample the tasks with replacement this "
                                                                "many times and show the distribution of the number of tasks "
                                                                "needed to stop"))
    ap.add_argument("--max", type=int, default=0, help=by_lang("与 --reps 同用：每次最多加多少个任务（默认手头任务数的 10 倍）",
                                                               "with --reps: the most tasks to add each time (by default 10 "
                                                               "times the number at hand)"))
    ap.add_argument("--bounds", help=by_lang("连续结果的序贯比较：逐任务差的下界与上界，写成 --bounds=-5000,5000",
                                             "sequential comparison of a continuous outcome: lower and upper bound of "
                                             "the per-task difference, written --bounds=-5000,5000"))
    ap.add_argument("--gate", action="store_true",
                    help=by_lang("与 --margin 同用：回归门禁，只计试验噪声，给出通过、拦下或待定，退出码 0、1、3（第 24 章）",
                                 "with --margin: regression gate; counts trial noise only and gives pass, block, or "
                                 "inconclusive, exit codes 0, 1, 3 (Chapter 24)"))
    ap.add_argument("--simulate-gate", type=int, metavar="K",
                    help=by_lang("与 --margin 同用：每个任务 K 次试验时，模拟门禁在不同真实变化下通过、待定、拦下的比例",
                                 "with --margin: with K trials per task, simulate how often the gate gives pass, "
                                 "inconclusive, and block under different true changes"))
    ap.add_argument("--changes", default="",
                    help=by_lang("与 --simulate-gate 同用：要模拟的真实变化，逗号分隔，写成 --changes=-0.1,-0.05,0（默认一组）",
                                 "with --simulate-gate: the true changes to simulate, separated by commas, written "
                                 "--changes=-0.1,-0.05,0 (a default set if omitted)"))
    ap.add_argument("--seed", type=int, default=0, help=by_lang("--sequential 的任务顺序与重抽用的随机种子",
                                                                "random seed for the task order and the resampling of "
                                                                "--sequential"))
    ap.add_argument("--infra", choices=["exclude", "fail"], default="exclude",
                    help=by_lang("中断的试验：exclude 全部不计（默认）；fail 把超时和内存不足记为失败，"
                                 "接口限流和仿真器出错仍不计",
                                 "interrupted trials: exclude leaves all of them out (default); fail counts timeouts "
                                 "and out-of-memory as failures and still leaves out rate limits and simulator errors"))
    ap.add_argument("--exclude", default="", help=by_lang("去掉这些任务再比较，逗号分隔，例如 T43,T60,T06",
                                                          "leave these tasks out of the comparison, separated by "
                                                          "commas, for example T43,T60,T06"))
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    dropped = [t.strip() for t in a.exclude.split(",") if t.strip()]
    if dropped:
        ds = drop_tasks(ds, dropped)
    names = dataset.system_names(ds)
    A = a.a or ds.info["base"]
    B = a.b or ds.info["improved"]
    for s in (A, B):
        if s not in names:
            dataset.fail(by_lang(f"没有被测系统 {s}；可选的有 {'、'.join(names)}。",
                                 f"no system {s}; choose from {', '.join(names)}."))
    fail_ = a.infra == "fail"
    what = dataset.OUTCOME_NAMES.get(ds.info["outcome"], ds.info["outcome"])
    tasks, M = task_means(ds, [A, B], fail_)
    r = paired(M[:, 0], M[:, 1], a.level)
    lv = f"{a.level * 100:g}%"
    pair = dataset.main_block(ds) & np.isin(ds.trials["system"], [A, B])
    if fail_:
        lim, rer = int((dataset.limit_like(ds) & pair).sum()), int((dataset.rerun_only(ds) & pair).sum())
        note = by_lang(f"{lim} 次超时或内存不足记为失败，不计 {rer} 次接口限流或仿真器出错",
                       f"{lim} timeouts or out-of-memory counted as failures, {rer} rate limits or simulator errors "
                       "left out")
    else:
        note = by_lang(f"不计 {int((dataset.infra(ds) & pair).sum())} 次基础设施失败的试验",
                       f"{int((dataset.infra(ds) & pair).sum())} trials with infrastructure failures left out")
    if dropped:
        note += by_lang(f"；去掉 {len(dropped)} 个任务：{'、'.join(dropped)}",
                        f"; {len(dropped)} tasks left out: {', '.join(dropped)}")
    print(by_lang(f"{ds.name}：比较 {A} 与 {B}（{ds.data_label}；主设计；结果是{what}；{note}）",
                  f"{ds.name}: comparing {A} and {B} ({ds.data_label}; main design; the outcome is {what}; {note})"))
    print(by_lang(f"中断的试验（主设计，按原因）：{interruptions(ds, [A, B])}。",
                  f"Interrupted trials (main design, by cause): {interruptions(ds, [A, B])}."))
    print(by_lang(f"{r['n']} 个任务，两个系统都在上面运行过。{A} 的均值 {M[:, 0].mean():.4g}，{B} 的均值 {M[:, 1].mean():.4g}。",
                  f"{r['n']} tasks, on which both systems were run. Mean of {A} {M[:, 0].mean():.4g}, mean of {B} "
                  f"{M[:, 1].mean():.4g}."))
    print()
    rows = [
        [by_lang("配对（逐任务求差）", "Paired (difference per task)"), fmt(r["mean"], ds), f"{r['se']:.3g}", f"[{fmt(r['ci'][0], ds)}, {fmt(r['ci'][1], ds)}]", f"{r['p']:.3g}"],
        [by_lang("配对，自助法", "Paired, bootstrap"), fmt(r["mean"], ds), "", f"[{fmt(r['boot'][0], ds)}, {fmt(r['boot'][1], ds)}]", ""],
        [by_lang("不配对（错误的对照）", "Unpaired (the wrong way, for contrast)"), fmt(r["mean"], ds), f"{r['se_unpaired']:.3g}", f"[{fmt(r['ci_unpaired'][0], ds)}, {fmt(r['ci_unpaired'][1], ds)}]", f"{r['p_unpaired']:.3g}"],
    ]
    dataset.print_table([by_lang("做法", "Method"), by_lang(f"差 {B} - {A}", f"Difference {B} - {A}"), by_lang("标准误", "Standard error"), by_lang(f"{lv} 区间", f"{lv} interval"), by_lang("双侧 p 值", "Two-sided p-value")], rows)
    print(by_lang(f"  两个系统的逐任务相关 r = {r['r']:.2f}；配对的标准误是不配对的 {r['se'] / r['se_unpaired']:.2f} 倍。",
                  f"  The per-task correlation of the two systems is r = {r['r']:.2f}; the paired standard error is "
                  f"{r['se'] / r['se_unpaired']:.2f} times the unpaired one."))
    d = r["d"]
    tol = 1e-9
    print(by_lang(f"  逐任务：{int((d > tol).sum())} 个任务变好，{int((d < -tol).sum())} 个变差，{int((abs(d) <= tol).sum())} 个不变。",
                  f"  By task: {int((d > tol).sum())} tasks improve, {int((d < -tol).sum())} get worse, "
                  f"{int((abs(d) <= tol).sum())} do not change."))
    order = np.argsort(d)
    up = [i for i in order[::-1][:5] if d[i] > tol]
    down = [i for i in order[:5] if d[i] < -tol]
    if up:
        print(by_lang(f"  变好最多的任务：{'、'.join(f'{tasks[i]}（{fmt(d[i], ds)}）' for i in up)}",
                      f"  Tasks that improve most: {', '.join(f'{tasks[i]} ({fmt(d[i], ds)})' for i in up)}"))
    if down:
        print(by_lang(f"  变差最多的任务：{'、'.join(f'{tasks[i]}（{fmt(d[i], ds)}）' for i in down)}",
                      f"  Tasks that get worse most: {', '.join(f'{tasks[i]} ({fmt(d[i], ds)})' for i in down)}"))

    comp = components(ds, A, B, fail_)
    print()
    print(by_lang(f"逐任务差的方差拆分（{comp['n']} 个任务，设计是每个任务 {comp['k']} 次试验；单次试验的噪声按试验序号配对估计）：",
                  f"Variance of the per-task difference, split ({comp['n']} tasks, a design of {comp['k']} trials per "
                  "task; the noise of a single trial is estimated by pairing trials by their number):"))
    print(by_lang(f"  任务之间真实差的方差 σ²_Δ ≈ {comp['s2_delta']:.4g}（粗略的标准误 {comp['se_delta']:.2g}），"
                  f"单次试验的噪声 σ²_e ≈ {comp['s2_e']:.4g}。",
                  f"  Variance of the true difference between tasks σ²_Δ ≈ {comp['s2_delta']:.4g} (rough standard error "
                  f"{comp['se_delta']:.2g}), noise of a single trial σ²_e ≈ {comp['s2_e']:.4g}."))
    print(by_lang("  每个任务 k 次试验时，逐任务差的标准差约为 √(σ²_Δ + σ²_e/k)。σ²_Δ 比它的标准误小时，"
                  "手头的任务分不清增益在任务之间差多少，下表“试验无穷多”一列只能当作下限的粗估。",
                  "  With k trials per task, the standard deviation of the per-task difference is about √(σ²_Δ + "
                  "σ²_e/k). When σ²_Δ is smaller than its standard error, the tasks at hand cannot tell how much the "
                  'gain differs between tasks, and the column "Unlimited trials" below is only a rough estimate of the '
                  "floor."))

    print()
    print(by_lang(f"功效（双侧 alpha = 0.05，80% 功效；手头逐任务差的标准差 s_d = {r['sd']:.3g}）：",
                  "Power (two-sided alpha = 0.05, 80% power; standard deviation of the per-task difference at hand s_d "
                  f"= {r['sd']:.3g}):"))
    if a.delta:
        deltas = [a.delta]
    elif ds.info["kind"] == "binary":
        deltas = [0.02, 0.05, 0.10]
    else:
        base = abs(float(M[:, 0].mean()))
        deltas = [round(base * f, 3 - len(str(int(base * f)))) for f in (0.05, 0.1, 0.2)]
    ks = [float(v) for v in a.trials.split(",") if v.strip()]
    head = [by_lang("想检出的差", "Difference to detect"), by_lang("手头的 s_d", "s_d at hand")] + [by_lang(f"每个任务 {k:g} 次", f"{k:g} per task") for k in ks] + [by_lang("试验无穷多", "Unlimited trials")]
    rows = []
    for dl in deltas:
        row = [f"{dl:g}", f"{math.ceil(tasks_needed(r['sd'], dl))}"]
        for k in ks:
            n = math.ceil(tasks_needed(sd_at(comp, k), dl))
            row.append(by_lang(f"{n}（{int(2 * n * k)} 次）", f"{n} ({int(2 * n * k)} trials)"))
        row.append(f"{math.ceil(tasks_needed(sd_at(comp, math.inf), dl))}" if comp["s2_delta"] > 0 else "—")
        rows.append(row)
    dataset.print_table(head, rows)
    print(by_lang(f"  表中是需要的任务数，括号里是两个系统合计的试验次数。“手头的 s_d”一列用手头的设计（每个任务 {comp['k']} 次）；",
                  "  The table gives the number of tasks needed, with the trials of the two systems together in "
                  f"parentheses. The column \"s_d at hand\" uses the design at hand ({comp['k']} trials per task);"))
    print(by_lang(f"  其余各列用上面的方差拆分。{r['n']} 个任务时，80% 功效能检出的最小差约为 {detectable(r['sd'], r['n']):.3g}。",
                  f"  the other columns use the variance split above. With {r['n']} tasks, the minimum detectable "
                  f"difference at 80% power is about {detectable(r['sd'], r['n']):.3g}."))
    nt = tasks_needed_t(r["sd"], deltas[-1])
    nz = math.ceil(tasks_needed(r["sd"], deltas[-1]))
    if nt != nz:
        print(by_lang(f"  任务少时按 t 分布逐个检查：检出 {deltas[-1]:g} 约需 {nt} 个任务（正态近似 {nz} 个）。",
                      f"  With few tasks, checked one by one with the t distribution: detecting {deltas[-1]:g} takes "
                      f"about {nt} tasks (normal approximation {nz})."))
    print(by_lang(f"  s_d 是从 {r['n']} 个任务估计的，本身约有 ±{100 / math.sqrt(2 * (r['n'] - 1)):.0f}% 的误差，任务数相应约有 ±{200 / math.sqrt(2 * (r['n'] - 1)):.0f}% 的出入。",
                  f"  s_d is estimated from {r['n']} tasks and itself has an error of about ±{100 / math.sqrt(2 * (r['n'] - 1)):.0f}%, "
                  f"so the number of tasks may be off by about ±{200 / math.sqrt(2 * (r['n'] - 1)):.0f}%."))

    if a.margin is not None:
        # The lower end of the two-sided interval, i.e. a one-sided test at (1 - level) / 2.
        alpha = 1 - a.level
        lo1 = r["mean"] - t_ppf(1 - alpha / 2, r["n"] - 1) * r["se"]
        print()
        print(by_lang(f"非劣效（可接受的最大退步 {a.margin:g}；看双侧 {lv} 区间的下端，即单侧 {alpha / 2 * 100:g}%）：下端 {fmt(lo1, ds)}，",
                      f"Non-inferiority (largest acceptable regression {a.margin:g}; look at the lower end of the "
                      f"two-sided {lv} interval, that is, one-sided {alpha / 2 * 100:g}%): the lower end is "
                      f"{fmt(lo1, ds)}, "),
              by_lang(f"{'高于' if lo1 > -a.margin else '不高于'} -{a.margin:g}，",
                      f"{'above' if lo1 > -a.margin else 'not above'} -{a.margin:g}, so "),
              by_lang(f"{'可以' if lo1 > -a.margin else '不能'}说 {B} 不比 {A} 差。",
                      f"it {'can' if lo1 > -a.margin else 'cannot'} be said that {B} is not worse than {A}."), sep="")
        nz = math.ceil(tasks_needed(r['sd'], a.margin, alpha, 0.8))
        nt = tasks_needed_t(r["sd"], a.margin, alpha, 0.8)
        extra = by_lang(f"；按 t 分布逐个检查约 {nt} 个", f"; checked one by one with the t distribution, about {nt}") if nt != nz else ""
        print(by_lang(f"  真实差为 0 时，以 80% 功效通过这一检验约需 {nz} 个任务{extra}"
                      "（上面的功效表是检出一个差用的，不是这个数）。",
                      f"  If the true difference is 0, passing this test with 80% power takes about {nz} tasks{extra} "
                      "(the power table above is for detecting a difference and does not give this number)."))

    if a.pairs:
        base = [s for s in names if s != ds.info.get("improved")]
        tasks, M = task_means(ds, base, fail_)
        pairs = [(i, j) for i in range(len(base)) for j in range(i + 1, len(base))]
        res = [paired(M[:, i], M[:, j], a.level) for i, j in pairs]
        m = len(pairs)
        wide = [paired(M[:, i], M[:, j], 1 - (1 - a.level) / m) for i, j in pairs]
        p = np.array([x["p"] for x in res])
        adj = adjust(p)
        print()
        print(by_lang(f"所有 {len(base)} 个基础系统两两比较，共 {m} 对（{len(tasks)} 个共同任务）：",
                      f"All {len(base)} base systems compared in pairs, {m} pairs ({len(tasks)} tasks in common):"))
        rows = []
        for k, ((i, j), x) in enumerate(zip(pairs, res)):
            mark = lambda v: f"{v:.3g}" + (" *" if v < 0.05 else "")
            w = wide[k]["ci"]
            rows.append([f"{base[j]} - {base[i]}", fmt(x["mean"], ds), f"[{fmt(x['ci'][0], ds)}, {fmt(x['ci'][1], ds)}]",
                         f"[{fmt(w[0], ds)}, {fmt(w[1], ds)}]",
                         mark(p[k]), mark(adj["bonferroni"][k]), mark(adj["holm"][k]), mark(adj["bh"][k])])
        dataset.print_table([by_lang("比较", "Comparison"), by_lang("差", "Difference"), by_lang(f"{lv} 区间", f"{lv} interval"), by_lang("Bonferroni 区间", "Bonferroni interval"), by_lang("p 值", "p-value"), "Bonferroni", "Holm", "BH"], rows)
        print(by_lang(f"  * 表示低于 0.05。Bonferroni 区间的水平是 1 - {1 - a.level:g}/{m}。未校正时 {int((p < 0.05).sum())} 对显著；"
                      f"Holm 校正后 {int((adj['holm'] < 0.05).sum())} 对，BH 校正后 {int((adj['bh'] < 0.05).sum())} 对。",
                      f"  * means below 0.05. The level of the Bonferroni interval is 1 - {1 - a.level:g}/{m}. "
                      f"Significant pairs: {int((p < 0.05).sum())} uncorrected, {int((adj['holm'] < 0.05).sum())} after "
                      f"the Holm procedure, {int((adj['bh'] < 0.05).sum())} after the BH procedure."))

    if a.sequential:
        if ds.info["kind"] == "binary":
            lo, hi = -1.0, 1.0
        elif a.bounds:
            lo, hi = (float(v) for v in a.bounds.split(","))
        else:
            dataset.fail(by_lang("连续结果没有天然的上下界；用 --bounds 给出逐任务差可能取到的最小值与最大值。",
                                 "a continuous outcome has no natural bounds; give the smallest and largest possible "
                                 "per-task difference with --bounds."))
        if d.min() < lo or d.max() > hi:
            dataset.fail(by_lang(f"有逐任务差落在 [{lo:g}, {hi:g}] 之外，放宽 --bounds。",
                                 f"some per-task differences fall outside [{lo:g}, {hi:g}]; widen --bounds."))
        alpha = 1 - a.level
        rng = np.random.default_rng(a.seed)
        order = rng.permutation(len(d))
        cs = betting_cs(d[order], lo, hi, alpha)
        print()
        print(by_lang(f"序贯比较（任务按随机顺序加入，种子 {a.seed}；{lv} 置信序列，下注式，任何时刻停下都成立）：",
                      f"Sequential comparison (tasks added in random order, seed {a.seed}; {lv} confidence sequence by "
                      "betting, valid whenever you stop):"))
        marks = sorted(set([5, 10, 20, 30, 40, 60, 80, 100, 150, 200, len(d)]) & set(range(1, len(d) + 1)))
        rows = []
        for t in marks:
            dd = d[order][:t]
            ci = dd.mean() - t_ppf(0.5 + a.level / 2, t - 1) * dd.std(ddof=1) / math.sqrt(t) if t > 1 else float("nan")
            hw = t_ppf(0.5 + a.level / 2, t - 1) * dd.std(ddof=1) / math.sqrt(t) if t > 1 else float("nan")
            rows.append([str(t), fmt(dd.mean(), ds), f"[{fmt(cs['lower'][t - 1], ds)}, {fmt(cs['upper'][t - 1], ds)}]",
                         f"[{fmt(dd.mean() - hw, ds)}, {fmt(dd.mean() + hw, ds)}]" if t > 1 else ""])
        dataset.print_table([by_lang("已加入的任务", "Tasks added"), by_lang("平均差", "Mean difference"), by_lang("置信序列", "Confidence sequence"), by_lang("普通 t 区间（只在事先定好的这一刻成立）",
                                                              "Ordinary t interval (valid only at this one point if fixed "
                                                              "in advance)")], rows)
        if cs["stop"]:
            print(by_lang(f"  第 {cs['stop']} 个任务时置信序列第一次不含 0，可以停下。",
                          f"  At task {cs['stop']} the confidence sequence excludes 0 for the first time, and you can "
                          "stop."))
        else:
            print(by_lang(f"  {len(d)} 个任务用完，置信序列仍含 0。",
                          f"  All {len(d)} tasks are used, and the confidence sequence still contains 0."))
        if a.reps:
            top = a.max or 10 * len(d)
            stops = []
            for _ in range(a.reps):
                st = betting_stop(d[rng.integers(0, len(d), top)], lo, hi, alpha)
                stops.append(st if st else math.inf)
            stops = np.array(stops, float)
            fixed = math.ceil(tasks_needed(r["sd"], abs(r["mean"]))) if r["mean"] != 0 else None
            print()
            print(by_lang(f"有放回地从这 {len(d)} 个逐任务差中抽任务，重复 {a.reps} 次，每次最多 {top} 个（这时的真实差就是手头的平均差 {fmt(r['mean'], ds)}）：",
                          f"Tasks drawn with replacement from these {len(d)} per-task differences, {a.reps} "
                          f"repetitions, at most {top} tasks each (the true difference is then the mean difference at "
                          f"hand, {fmt(r['mean'], ds)}):"))
            q = [f"{np.mean(stops <= v) * 100:.0f}%" for v in (len(d), 2 * len(d), 5 * len(d), top)]
            print(by_lang(f"  到 {len(d)}、{2 * len(d)}、{5 * len(d)}、{top} 个任务时停下的比例：{'、'.join(q)}；停下所需任务数的中位数："
                          f"{'超过 ' + str(top) if np.median(stops) > top else int(np.median(stops))}。",
                          f"  Share stopped by {len(d)}, {2 * len(d)}, {5 * len(d)}, and {top} tasks: {', '.join(q)}; "
                          "median number of tasks needed to stop: "
                          f"{'more than ' + str(top) if np.median(stops) > top else int(np.median(stops))}."))
            if fixed:
                print(by_lang(f"  对照：固定样本量、以 80% 功效检出这个差，约需 {fixed} 个任务；到那时停下的比例是 {np.mean(stops <= fixed) * 100:.0f}%。",
                              "  For comparison: with a fixed sample size, detecting this difference with 80% power "
                              f"takes about {fixed} tasks; the share stopped by then is "
                              f"{np.mean(stops <= fixed) * 100:.0f}%."))
            print(by_lang("  序贯比较省下的，是真实差比设计时假定的大的那些情形；真实差恰好等于假定值时，它往往比固定样本量用得多。",
                          "  A sequential comparison saves tasks when the true difference is larger than the design "
                          "assumed; when the true difference equals the assumed value exactly, it often takes more "
                          "than a fixed sample size."))

    if a.simulate_gate is not None:
        if a.margin is None:
            dataset.fail(by_lang("--simulate-gate 要和 --margin 一起用，例如 --margin 0.05 --simulate-gate 5。",
                                 "--simulate-gate goes together with --margin, for example --margin 0.05 "
                                 "--simulate-gate 5."))
        if ds.info["kind"] != "binary":
            dataset.fail(by_lang("--simulate-gate 只用于成败结果（coding、travel、robot）。",
                                 "--simulate-gate works only for success-or-failure outcomes (coding, travel, robot)."))
        if a.simulate_gate < 1:
            dataset.fail(by_lang("--simulate-gate 的试验次数至少是 1。", "--simulate-gate needs at least 1 trial."))
        y = dataset.outcome(ds).astype(float)
        mask = dataset.main_block(ds) & ~dataset.infra(ds)
        _, mean_a, count_a = dataset.per_task(ds, A, y, mask)
        p_a = (mean_a * count_a + 0.5) / (count_a + 1)
        reps = a.reps or 4000
        if a.changes:
            changes = [float(v) for v in a.changes.split(",") if v.strip()]
        else:
            changes = sorted({-0.15, -0.10, -a.margin, -a.margin / 2, 0.0, 0.025, 0.05})
        k = a.simulate_gate
        print()
        print(by_lang(f"门禁的误拦与漏拦（模拟；回归集是 {A} 的 {len(p_a)} 个任务，各任务的真实成功概率取手头的逐任务成功率、"
                      f"向 0.5 稍作收缩；每个任务两个版本各 {k} 次试验；界值 {a.margin:g}；重复 {reps} 次，种子 {a.seed}）：",
                      f"False blocks and false passes of the gate (simulated; the regression set is the {len(p_a)} "
                      f"tasks of {A}, and each task's true success probability is its success rate at hand, shrunk "
                      f"slightly toward 0.5; {k} trials per task for each of the two versions; margin {a.margin:g}; "
                      f"{reps} repetitions, seed {a.seed}):"))
        rows = []
        for ch in changes:
            g = gate_rates(p_a, ch, k, a.margin, reps, a.level, a.seed)
            kind = by_lang("误拦率", "false block rate") if ch >= 0 else (by_lang("漏拦率", "false pass rate") if ch <= -a.margin + 1e-12 else "")
            rate = 1 - g["pass"] if ch >= 0 else (g["pass"] if kind else float("nan"))
            rows.append([f"{ch:+.3f}", f"{g['pass'] * 100:.1f}%", f"{g['undecided'] * 100:.1f}%", f"{g['block'] * 100:.1f}%",
                         f"{g['approx_pass'] * 100:.1f}%", f"{kind} {rate * 100:.1f}%" if kind else by_lang("容许范围内",
                                                                                                            "within tolerance")])
        dataset.print_table([by_lang("真实变化", "True change"), by_lang("通过", "Pass"), by_lang("待定", "Inconclusive"), by_lang("拦下", "Block"), by_lang("正态近似：通过", "Normal approximation: pass"), by_lang("这一行的错误", "Error in this row")], rows)
        g0 = gate_rates(p_a, 0.0, k, a.margin, 1, a.level, a.seed)
        print(by_lang(f"  两个版本相同时，这组任务上单次试验之差的方差约 {g0['s2_e']:.3f}，标准误约 {g0['se'] * 100:.2f} 个百分点。"
                      "变化不小于 0 而没有通过是误拦；退步达到界值或更多而通过了是漏拦；两者之间是容许的范围，哪种结论都不算错。",
                      "  When the two versions are the same, the variance of the difference between single trials on "
                      f"these tasks is about {g0['s2_e']:.3f} and the standard error about {g0['se'] * 100:.2f} "
                      "percentage points. A change of at least 0 that does not pass is a false block; a regression of "
                      "the margin or more that passes is a false pass; between the two lies the tolerated range, where "
                      "no verdict counts as wrong."))
        print(by_lang(f"  模拟的比例本身有误差：{reps} 次重复时，50% 附近约 ±{100 * 1.96 * math.sqrt(0.25 / reps):.1f} 个百分点，"
                      f"2.5% 附近约 ±{100 * 1.96 * math.sqrt(0.025 * 0.975 / reps):.1f}。",
                      f"  The simulated shares have errors of their own: with {reps} repetitions, about ±{100 * 1.96 * math.sqrt(0.25 / reps):.1f} "
                      f"percentage points near 50% and about ±{100 * 1.96 * math.sqrt(0.025 * 0.975 / reps):.1f} near "
                      "2.5%."))

    if a.gate:
        if a.margin is None:
            dataset.fail(by_lang("--gate 要和 --margin 一起用，例如 --margin 0.10 --gate。",
                                 "--gate goes together with --margin, for example --margin 0.10 --gate."))
        g = gate(ds, A, B, a.margin, a.level, fail_)
        lo, hi = g["ci"]
        print()
        print(by_lang(f"回归门禁（{A} 是锚定版本，{B} 是新版本；界值 {a.margin:g}；结论只对这 {g['n']} 个任务成立）：",
                      f"Regression gate ({A} is the anchor version, {B} the new version; margin {a.margin:g}; the "
                      f"verdict holds only for these {g['n']} tasks):"))
        if g["how"] == "trials":
            print(by_lang(f"  每个任务 {g['k']} 次试验，单次试验之差的方差 σ²_e ≈ {g['s2_e']:.3g}，标准误 √(σ²_e/(n k)) = {g['se']:.3g}。",
                          f"  {g['k']} trials per task, variance of the difference between single trials σ²_e ≈ "
                          f"{g['s2_e']:.3g}, standard error √(σ²_e/(n k)) = {g['se']:.3g}."))
        else:
            print(by_lang(f"  每个任务只有 1 次试验，任务内的噪声估不出，改用逐任务差的标准差：标准误 {g['se']:.3g}（偏保守）。",
                          "  With only 1 trial per task, the noise within tasks cannot be estimated, so the standard "
                          f"deviation of the per-task difference is used instead: standard error {g['se']:.3g} "
                          "(somewhat conservative)."))
        print(by_lang(f"  差 {fmt(g['mean'], ds)}，{lv} 区间 [{fmt(lo, ds)}, {fmt(hi, ds)}]，-界值 = {-a.margin:+g}。",
                      f"  Difference {fmt(g['mean'], ds)}, {lv} interval [{fmt(lo, ds)}, {fmt(hi, ds)}], -margin = "
                      f"{-a.margin:+g}."))
        why = {
            "pass": by_lang("区间的下端高于 -界值：在这批任务上，新版本的退步不超过界值。",
                            "The lower end of the interval is above -margin: on these tasks, the new version's "
                            "regression does not exceed the margin."),
            "block": by_lang("区间的上端也低于 -界值：新版本的退步超过了界值。",
                             "The upper end of the interval is also below -margin: the new version's regression "
                             "exceeds the margin."),
            "undecided": by_lang("区间跨过 -界值：数据还分不出来。按事先定好的查看加试验，或交给人决定；不要重跑一遍取好的那次。",
                                 "The interval spans -margin: the data cannot tell yet. Add trials at the looks fixed "
                                 "in advance, or hand the decision to a person; do not rerun and keep the better "
                                 "result."),
        }[g["verdict"]]
        print(by_lang(f"  结论：{VERDICTS[g['verdict']]}。{why}", f"  Verdict: {VERDICTS[g['verdict']]}. {why}"))
        sys.exit(EXIT_CODES[g["verdict"]])


if __name__ == "__main__":
    main(sys.argv[1:])
