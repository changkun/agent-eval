"""第 9 章：成功率随预算变化的曲线，以及每次成功要花多少 token。

数据里每个任务只按最大的预算运行一次，成功的试验记下到达成功那一刻为止累计的 token
（tokens_to_success）。给每次试验设一个上限 B，用完就停：

    在预算 B 下成功  ⇔  tokens_to_success 不为空，且 tokens_to_success ≤ B

于是一次运行就能截出整条曲线。这个做法有三个前提：

  1. agent 不知道上限，也不因上限改变做法。harness 若把剩余预算告诉模型，或按上限
     决定何时压缩上下文，就要在每一档预算上分别运行。
  2. 成功的那一刻观察得到：评分器能在中间状态上运行（例如每一步的快照）。评分器只在
     最后运行时，只知道提交时的累计数，它不小于成功那一刻的累计数，截出的曲线偏低。
  3. 成功之后不会再变成失败（例如补丁通过测试后又被改坏）。随书数据按这一条生成：目标
     在最后一步或之前达成，之后的步骤只做检查和汇报。

每一档预算给出：

  - 成功率与 95% 区间：先把每个任务的几次试验合成一个比例，再以任务为单位求 t 区间。成功或
    失败（成功率 × 任务数）只有 0 到 2 次时，t 区间会缩成一点或偏窄，按全书的规则改用以任务数为
    样本量的精确区间，标 *（第 14 章）。
  - 每次试验的 token：一次试验在预算 B 下用掉 min(总 token, B)。
  - 每次成功的 token：这些 token 之和除以成功的次数。它通常先降后升；最低点在哪个
    预算，脚本在每一个可能的取值（每个 tokens_to_success）上逐一计算后找出。
  - 两个系统的配对差（--a、--b）：在同一组任务上逐任务求差，再求 t 区间。区间是逐点
    的，每一档预算各自成立；观察到的差改变符号的地方是一个估计，不是检验的结论。
    同时给出每一档的双侧 p 值，以及把各档当作一族比较时 Holm 校正后的 p 值（第 17 章）；
    要同时成立的区间，用 --level 0.9875 这样按档数放宽的水平（Bonferroni）。

--unit steps 改用步数作预算（机器人项目中学习得到的策略不消耗 token）。数据只记了
总步数，没有记到达成功的那一步，所以“成功且总步数 ≤ S”只是“在 S 步之内成功”的下限：
曲线偏保守，与按提交时的累计数截断是同一个道理。
长期经营与开放式研究要到试验结束才知道成败，tokens_to_success 等于整次试验的 token，
曲线只有一级台阶。

中断的试验默认都不计（只看 agent 自身的失败），它们用掉的 token 也不计入每次成功的
token；--infra fail 只把超时和内存不足（可能是限额结束的试验）记为失败、token 照计，
接口限流和仿真器出错只能是基础设施错误，两种算法里都不计。随书数据把超时和内存不足
记在 infra_error 里，所以默认的曲线不含被时间上限截断的试验，右端由步数上限决定。

--boot N 用任务自助法（有放回地重抽任务，N 次）给出每次成功的用量最低点的 95% 范围：
最低点在哪个预算、最低值是多少。重抽用的随机数与第 9 章的图（src/figures/lib/budget.ts）
相同，同样的种子给出同样的范围。

用法：
  python3 code/stats/budget.py data/coding
  python3 code/stats/budget.py data/coding --a M1-H1 --b M1-H2
  python3 code/stats/budget.py data/travel --budgets 1e5,3e5,1e6,3e6
  python3 code/stats/budget.py data/robot --unit steps --systems P1,P2
  python3 code/stats/budget.py data/coding --a M1-H1 --b M1-H2 --tasks 20 --trials 3   # 练习的规模
  python3 code/stats/budget.py data/coding --systems M1-H1,M1-H2 --boot 1000
"""

from __future__ import annotations

import argparse
import math
import sys

import numpy as np

import dataset
from dist import t_cdf, t_ppf
from intervals import clopper_pearson, few_events


def trial_columns(ds: dataset.Dataset, unit: str) -> tuple[np.ndarray, np.ndarray]:
    """每次试验到达成功时用掉的量（没有成功为 nan）与整次试验用掉的量。"""
    t = ds.trials
    if unit == "steps":
        success = dataset.outcome(ds, "success") if "success" in t else ~np.isnan(t["tokens_to_success"])
        at = np.where(np.asarray(success) == 1, t["steps"], np.nan)
        return at.astype(float), t["steps"].astype(float)
    return t["tokens_to_success"].astype(float), (t["tokens_in"] + t["tokens_out"]).astype(float)


def mask_of(ds: dataset.Dataset, infra_as_fail: bool) -> np.ndarray:
    """计入的试验。默认不计全部中断的试验；记为失败时只留下超时和内存不足（它们没有
    tokens_to_success，所以在任何预算下都算失败），接口限流和仿真器出错仍不计。"""
    m = dataset.main_block(ds)
    return m & ~dataset.rerun_only(ds) if infra_as_fail else m & ~dataset.infra(ds)


def subsample(ds: dataset.Dataset, mask: np.ndarray, tasks: int | None, trials: int | None, seed: int) -> np.ndarray:
    """只留随机抽出的 tasks 个任务、每个任务的前 trials 次试验：看一个小练习的区间有多宽。"""
    m = mask.copy()
    if tasks:
        names = dataset.task_names(ds)
        keep = np.random.default_rng(seed).choice(names, size=min(tasks, len(names)), replace=False)
        m &= np.isin(ds.trials["task"], keep)
    if trials:
        m &= ds.trials["trial"] <= trials
    return m


def curve(ds: dataset.Dataset, system: str, at: np.ndarray, total: np.ndarray, mask: np.ndarray,
          budgets: list[float], level: float = 0.95) -> list[dict]:
    """一个系统在各档预算下的成功率（按任务的 t 区间）、每次试验与每次成功的用量。成功或失败
    （成功率 × 任务数）只有 0 到 2 次时，区间改用以任务数为样本量的精确区间（exact 为真）。"""
    m = mask & (ds.trials["system"] == system)
    out = []
    for b in budgets:
        ok = (~np.isnan(at)) & (at <= b)
        _, rates, _ = dataset.per_task(ds, system, ok.astype(float), m)
        n = len(rates)
        mean = float(rates.mean())
        exact = few_events(mean, n)
        if exact:
            lo, hi = clopper_pearson(mean * n, n, level)
        else:
            half = t_ppf(0.5 + level / 2, n - 1) * float(rates.std(ddof=1)) / math.sqrt(n) if n > 1 else float("nan")
            lo, hi = max(0.0, mean - half), min(1.0, mean + half)
        spent = float(np.minimum(total[m], b).sum())
        wins = int(ok[m].sum())
        out.append({"budget": b, "rate": mean, "lo": lo, "hi": hi, "exact": exact, "tasks": n,
                    "per_trial": spent / m.sum(), "per_success": spent / wins if wins else float("nan"), "wins": wins})
    return out


def cheapest(ds: dataset.Dataset, system: str, at: np.ndarray, total: np.ndarray, mask: np.ndarray) -> dict | None:
    """每次成功的用量最低的预算。它只可能落在某次成功到达的用量上（两次成功之间，
    成功次数不变而花费只增不减），所以逐一计算每一个这样的取值，再加上不设上限。"""
    m = mask & (ds.trials["system"] == system)
    a, tot = at[m], total[m]
    cands = np.unique(a[~np.isnan(a)])
    if len(cands) == 0:
        return None
    cands = np.append(cands, np.inf)
    spent = np.minimum(tot[None, :], cands[:, None]).sum(1)
    wins = ((~np.isnan(a))[None, :] & (a[None, :] <= cands[:, None])).sum(1)
    ratio = spent / wins
    i = int(np.argmin(ratio))
    at_best, at_full = curve(ds, system, at, total, mask, [float(cands[i]), math.inf])
    return {"budget": float(cands[i]), "per_success": float(ratio[i]), "rate": at_best["rate"],
            "rate_full": at_full["rate"], "per_success_full": float(ratio[-1])}


def paired(ds: dataset.Dataset, a: str, b: str, at: np.ndarray, mask: np.ndarray, budget: float,
           level: float = 0.95) -> dict:
    """在预算 budget 下 a 减 b 的逐任务差：均值与 t 区间，只用两个系统都有有效试验的任务。"""
    ok = ((~np.isnan(at)) & (at <= budget)).astype(float)
    ta, ra, _ = dataset.per_task(ds, a, ok, mask)
    tb, rb, _ = dataset.per_task(ds, b, ok, mask)
    xa, xb = dict(zip(ta, ra)), dict(zip(tb, rb))
    common = [t for t in ta if t in xb]
    d = np.array([xa[t] - xb[t] for t in common])
    n = len(d)
    if n < 2:
        dataset.fail(f"{a} 与 {b} 都有有效试验的任务不足 2 个，求不出配对区间。")
    mean = float(d.mean())
    se = float(d.std(ddof=1)) / math.sqrt(n)
    half = t_ppf(0.5 + level / 2, n - 1) * se
    # Two-sided p-value of the paired t test; all differences equal means no spread:
    # identical results are no evidence, a constant nonzero difference is.
    p = 2 * (1 - t_cdf(abs(mean) / se, n - 1)) if se > 0 else (1.0 if mean == 0 else 0.0)
    return {"n": n, "mean": mean, "lo": mean - half, "hi": mean + half, "p": p}


def holm(p: list[float]) -> list[float]:
    """Holm 校正后的 p 值：按从小到大排好，第 i 小的乘以 m - i + 1，再取累积最大，截在 1。"""
    m = len(p)
    order = sorted(range(m), key=lambda i: p[i])
    out, run = [0.0] * m, 0.0
    for rank, i in enumerate(order):
        run = max(run, min(1.0, (m - rank) * p[i]))
        out[i] = run
    return out


def mulberry32(seed: int):
    """32 位的小随机数发生器，与 src/figures/lib/budget.ts 中的相同：同一个种子在脚本与
    图里给出同一串 [0, 1) 之间的数。"""
    state = seed & 0xFFFFFFFF

    def nxt() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & 0xFFFFFFFF
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return nxt


def cheapest_boot(ds: dataset.Dataset, system: str, at: np.ndarray, total: np.ndarray, mask: np.ndarray,
                  reps: int = 1000, seed: int = 9, level: float = 0.95) -> dict | None:
    """任务自助法：有放回地重抽同样多个任务，每次重新找每次成功的用量最低点。返回最低点
    所在预算与最低值的百分位范围，以及每次重抽的结果。"""
    m = mask & (ds.trials["system"] == system)
    names = sorted(set(ds.trials["task"][m]))
    if not names:
        return None
    rows = {t: np.nonzero(m & (ds.trials["task"] == t))[0] for t in names}
    u = mulberry32(seed)
    budgets, values = [], []
    for _ in range(reps):
        pick = np.concatenate([rows[names[int(u() * len(names))]] for _ in names])
        a, tot = at[pick], total[pick]
        cands = np.unique(a[~np.isnan(a)])
        if len(cands) == 0:
            continue
        spent = np.minimum(tot[None, :], cands[:, None]).sum(1)
        wins = ((~np.isnan(a))[None, :] & (a[None, :] <= cands[:, None])).sum(1)
        ratio = spent / wins
        i = int(np.argmin(ratio))
        budgets.append(float(cands[i]))
        values.append(float(ratio[i]))
    q = [(1 - level) / 2, (1 + level) / 2]
    return {"budget": np.quantile(budgets, q), "per_success": np.quantile(values, q), "reps": len(budgets),
            "budgets": budgets, "values": values}


def sign_changes(ds: dataset.Dataset, a: str, b: str, at: np.ndarray, mask: np.ndarray) -> list[float]:
    """观察到的逐任务差的均值改变符号的预算：在两个系统全部的成功用量上逐一计算。"""
    sel = mask & np.isin(ds.trials["system"], [a, b])
    cands = np.unique(at[sel & ~np.isnan(at)])
    out, prev = [], 0
    for c in cands:
        d = paired(ds, a, b, at, mask, float(c))["mean"]
        s = (d > 0) - (d < 0)
        if s != 0 and prev != 0 and s != prev:
            out.append(float(c))
        if s != 0:
            prev = s
    return out


def default_budgets(at: np.ndarray, total: np.ndarray, mask: np.ndarray) -> list[float]:
    """1、2、3、5 乘以 10 的整数次幂：从不超过成功用量 5% 分位数的最大的那一个，到最长
    一次试验的用量为止，最后加上不设上限。"""
    pos = at[mask & ~np.isnan(at) & (at > 0)]
    if len(pos) == 0:
        return [math.inf]
    q, hi = float(np.quantile(pos, 0.05)), float(total[mask].max())
    k = 10 ** math.floor(math.log10(q))
    grid = [f * k * 10 ** j for j in range(12) for f in (1, 2, 3, 5)]
    lo = max(v for v in grid if v <= q)
    return [float(v) for v in grid if lo <= v <= hi] + [math.inf]


def fmt_amount(v: float, unit: str) -> str:
    if math.isinf(v):
        return "不设上限"
    if unit == "steps":
        return f"{v:.0f} 步"
    if v >= 1e8:
        return f"{v / 1e8:.3g} 亿"
    if v >= 1e4:
        return f"{v / 1e4:.4g} 万"
    return f"{v:.0f}"


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description="成功率随预算变化的曲线与每次成功的用量（第 9 章）。")
    ap.add_argument("project", help="项目目录，例如 data/coding")
    ap.add_argument("--systems", help="只看这些系统，逗号分隔，例如 M1-H1,M1-H2")
    ap.add_argument("--budgets", help="预算的取值，逗号分隔，例如 1e5,3e5,1e6；inf 表示不设上限")
    ap.add_argument("--unit", choices=["tokens", "steps"], default="tokens", help="预算的单位，默认 token")
    ap.add_argument("--a", help="配对比较的第一个系统")
    ap.add_argument("--b", help="配对比较的第二个系统")
    ap.add_argument("--level", type=float, default=0.95)
    ap.add_argument("--infra", choices=["exclude", "fail"], default="exclude",
                    help="中断的试验：exclude 全部不计（默认）；fail 把超时和内存不足记为失败、"
                         "token 照计，接口限流和仿真器出错仍不计")
    ap.add_argument("--tasks", type=int, help="只用随机抽出的这么多个任务（例如 20）")
    ap.add_argument("--trials", type=int, help="每个任务只用前这么多次试验（例如 3）")
    ap.add_argument("--seed", type=int, default=0, help="抽任务的随机种子")
    ap.add_argument("--boot", type=int, help="用任务自助法重抽这么多次，给出最低点的 95%% 范围（例如 1000）")
    ap.add_argument("--boot-seed", type=int, default=9, help="自助法的随机种子（默认与第 9 章的图相同）")
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    if a.unit == "steps" and "success" not in ds.trials:
        dataset.fail("按步数作预算只适用于有 success 列的项目（coding、travel、robot）。")
    at, total = trial_columns(ds, a.unit)
    mask = subsample(ds, mask_of(ds, a.infra == "fail"), a.tasks, a.trials, a.seed)
    systems = a.systems.split(",") if a.systems else dataset.system_names(ds)
    for s in systems + [x for x in (a.a, a.b) if x]:
        if s not in dataset.system_names(ds):
            dataset.fail(f"项目 {ds.project} 没有被测系统 {s}；可选：{', '.join(dataset.system_names(ds))}。")
    budgets = [float(x) for x in a.budgets.split(",")] if a.budgets else default_budgets(at, total, mask)
    word = "步数" if a.unit == "steps" else "token"
    sp = "" if a.unit == "steps" else " "
    note = "不计基础设施失败的试验" if a.infra == "exclude" else "超时和内存不足记为失败、token 照计，不计接口限流和仿真器出错"
    if a.tasks or a.trials:
        note += f"；抽样：{a.tasks or '全部'} 个任务，每个前 {a.trials or '全部'} 次试验，种子 {a.seed}"
    pct = f"{a.level * 100:g}%"
    print(f"{ds.name}：成功率随{sp}{word}{sp}预算的变化（{ds.data_label}；主设计，{note}）")
    if a.unit == "steps":
        print("数据只记了总步数：“成功且总步数 ≤ S”是在 S 步之内成功的下限。")
    if ds.project in ("operations", "research"):
        print("这个项目要到试验结束才知道成败，曲线只有一级台阶，在整次试验的 token 数上。")

    curves = {s: curve(ds, s, at, total, mask, budgets, a.level) for s in systems}
    starred = any(c["exact"] for s in systems for c in curves[s])
    mark = lambda c: "*" if c["exact"] else ""
    print()
    print(f"成功率与 {pct} 区间（以任务为单位）")
    dataset.print_table(["预算"] + systems, [
        [fmt_amount(b, a.unit)] + [f"{c[i]['rate']:.3f} [{c[i]['lo']:.3f}, {c[i]['hi']:.3f}]{mark(c[i])}" for c in (curves[s] for s in systems)]
        for i, b in enumerate(budgets)])
    if starred:
        print("  其余是 t 区间；标 * 的是精确区间：成功或失败（成功率 × 任务数）只有 0 到 2 次，t 区间在这里会缩成一点或偏窄，"
              "按全书的规则改用精确区间（第 14 章）。")
    print()
    print(f"每次成功的{sp}{word}（全部试验在这一预算下用掉的{sp}{word}{sp}之和 ÷ 成功次数；括号里是每次试验的{sp}{word}）")
    dataset.print_table(["预算"] + systems, [
        [fmt_amount(b, a.unit)] + [
            ("无成功" if math.isnan(c[i]["per_success"]) else fmt_amount(c[i]["per_success"], a.unit)) + f"（{fmt_amount(c[i]['per_trial'], a.unit)}）"
            for c in (curves[s] for s in systems)]
        for i, b in enumerate(budgets)])
    print()
    print(f"每次成功的{sp}{word}{sp}最低的预算（逐一查过每个可能的取值）")
    rows = []
    for s in systems:
        c = cheapest(ds, s, at, total, mask)
        if c is None:
            rows.append([s, "无成功", "", "", ""])
            continue
        rows.append([s, fmt_amount(c["budget"], a.unit), fmt_amount(c["per_success"], a.unit), f"{c['rate']:.3f}",
                     f"{c['rate_full']:.3f}（{fmt_amount(c['per_success_full'], a.unit)}）"])
    dataset.print_table(["被测系统", "预算", f"每次成功的{sp}{word}", "这时的成功率", "不设上限时的成功率（每次成功的用量）"], rows)
    if a.boot:
        print()
        print(f"最低点的 {pct} 范围（任务自助法，{a.boot} 次，种子 {a.boot_seed}）")
        rows = []
        for s in systems:
            bt = cheapest_boot(ds, s, at, total, mask, a.boot, a.boot_seed, a.level)
            if bt is None:
                rows.append([s, "无成功", ""])
                continue
            rows.append([s, " 到 ".join(fmt_amount(v, a.unit) for v in bt["budget"]),
                         " 到 ".join(fmt_amount(v, a.unit) for v in bt["per_success"])])
        dataset.print_table(["被测系统", "最低点所在的预算", f"最低的每次成功的{sp}{word}"], rows)

    if a.a and a.b:
        print()
        print(f"{a.a} 减 {a.b} 的逐任务差与 {pct} 区间（配对；区间逐点成立）")
        rows = []
        ps = [paired(ds, a.a, a.b, at, mask, b, a.level) for b in budgets]
        adj = holm([p["p"] for p in ps])
        for b, p, h in zip(budgets, ps, adj):
            rows.append([fmt_amount(b, a.unit), p["n"], f"{p['mean'] * 100:+.1f}", f"[{p['lo'] * 100:+.1f}, {p['hi'] * 100:+.1f}]",
                         "区间不含 0" if p["lo"] > 0 or p["hi"] < 0 else "区间含 0", f"{p['p']:.3f}", f"{h:.3f}"])
        dataset.print_table(["预算", "任务数", "差（百分点）", "区间", "", "双侧 p 值", "Holm 校正后"], rows)
        if len(budgets) > 1:
            print(f"Holm 校正把 {len(budgets)} 档预算当作一族比较；校正后的 p 值小于 0.05 的档，族错误率控制在 5% 以内。")
        ch = sign_changes(ds, a.a, a.b, at, mask)
        if ch:
            print(f"观察到的差改变符号的预算（估计，不是检验）：{', '.join(fmt_amount(c, a.unit) for c in ch)}")
        else:
            print("观察到的差在全部预算上符号不变。")


if __name__ == "__main__":
    main(sys.argv[1:])
