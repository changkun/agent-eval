"""第 22 章：中断的试验怎样分类、哪些要重做、重做要花多少，以及框架默认的分类与本书规则差多少。

随书数据把四种中断记在 infra_error 列：超时（timeout）、内存不足（oom）、接口限流
（rate_limit）、仿真器出错（sim_error）。第 7 章的规则是：因部署中同样有的限额而结束的
试验是限额结束，算作被测系统的失败，不重做；agent 没有造成的终止是基础设施错误，修好后
重做，不进成功率。接口限流和仿真器出错只能是基础设施错误；超时和内存不足在数据里分不
出是哪一种，所以按两种读法各算一次：

  读法甲  超时和内存不足是部署中同样有的限额：记为失败，不重做；只重做限流和仿真器出错。
  读法乙  超时和内存不足也是基础设施错误：四种都重做，都不计入。

脚本给出：

  1. 每个被测系统四种中断各有多少次。
  2. 两种读法下要重做的试验数、重做要花的 token 与小时（按同一系统在同一任务上没有
     中断的试验的平均用量估计），以及已经花在被中断的那一次上的 token 与小时（这些
     白花了，账单上照样有）。重做的部分按一次记录下来的运行算比例，白花的部分按每次
     试验都完整跑一遍的运行算比例；两者的基数不同，不能相加。表后列出全部试验的总用量，
     以及没有中断、完整跑完的试验平均每次用多少小时（第 22、28 章引用的开放式研究约 4.7 小时）。
  3. 中断集中在少数任务上的情形：每个任务的中断次数与按总体比例的二项分布相比，单侧
     p 值小于 0.05 / 任务数（Bonferroni）的标出来。这样的任务多半是环境本身的问题，
     重做只会把它藏起来；每次试验最多重做 k 次时，一个每次有 p 的机会出错的任务，
     k 次重做之后仍出错的机会是 p^(k+1)，脚本列出 k = 2 时的值，这些试验要在报告里
     按任务列出来。
  4. 有成败结果的项目（coding、travel、robot）：每个系统在读法甲、读法乙和 Harbor 默认
     的分类下的成功率（先按任务平均，再对任务平均）。Harbor 的默认（文档 2026 年 12 月
     13 日查阅）：超时（AgentTimeoutError）评分并计入；内存超限（MemoryLimitExceededError）
     与限流（ApiRateLimitError）标为重做、不计入，而 retry.max_retries 默认为 0，不设就
     不重做，这些试验直接从分母里消失；没有登记的异常类型（仿真器自己的异常若没有登记）
     评分并计入。

用法：
  python3 code/stats/reruns.py data/coding
  python3 code/stats/reruns.py data/operations
  python3 code/stats/reruns.py data/robot --all       # 连同补充设计的试验
  python3 code/stats/reruns.py data/coding --cap 3     # 每次试验最多重做 3 次
"""

from __future__ import annotations

import argparse
import math
import sys

import numpy as np

import dataset

KINDS = ("timeout", "oom", "rate_limit", "sim_error")
KIND_NAMES = {"timeout": "超时", "oom": "内存不足", "rate_limit": "限流", "sim_error": "仿真器出错"}


def tokens(ds: dataset.Dataset) -> np.ndarray:
    return (ds.trials["tokens_in"] + ds.trials["tokens_out"]).astype(float)


def counts(ds: dataset.Dataset, mask: np.ndarray) -> dict[str, dict[str, int]]:
    """每个系统四种中断的次数，以及试验总数。"""
    ie, sy = ds.trials["infra_error"], ds.trials["system"]
    out = {}
    for s in dataset.system_names(ds):
        m = mask & (sy == s)
        row = {k: int(((ie == k) & m).sum()) for k in KINDS}
        row["trials"] = int(m.sum())
        out[s] = row
    return out


def rerun_sets(ds: dataset.Dataset, mask: np.ndarray) -> dict[str, np.ndarray]:
    """两种读法下要重做的试验。"""
    return {"甲": mask & dataset.rerun_only(ds), "乙": mask & dataset.infra(ds)}


def expected_cost(ds: dataset.Dataset, mask: np.ndarray, redo: np.ndarray) -> tuple[float, float]:
    """重做 redo 中的试验要花的 token 与小时：每次按同一系统在同一任务上、主设计中没有
    中断的试验的平均用量；这样的试验一次也没有时，用这个系统全部没有中断的试验的平均。"""
    tok, sec = tokens(ds), ds.trials["seconds"].astype(float)
    ok = mask & ~dataset.infra(ds)
    sy, tk = ds.trials["system"], ds.trials["task"]
    total_t = total_s = 0.0
    for r in np.nonzero(redo)[0]:
        same = ok & (sy == sy[r]) & (tk == tk[r])
        if not same.any():
            same = ok & (sy == sy[r])
        total_t += float(tok[same].mean())
        total_s += float(sec[same].mean())
    return total_t, total_s / 3600


def completed_seconds(ds: dataset.Dataset, mask: np.ndarray) -> tuple[int, float]:
    """没有中断、完整跑完的试验的次数与平均每次的秒数（seconds 列）。"""
    done = mask & ~dataset.infra(ds)
    return int(done.sum()), float(ds.trials["seconds"][done].astype(float).mean())


def binom_tail(k: int, n: int, p: float) -> float:
    """P(X ≥ k)，X ~ 二项(n, p)。"""
    if k <= 0:
        return 1.0
    return float(sum(math.comb(n, j) * p ** j * (1 - p) ** (n - j) for j in range(k, n + 1)))


def concentrated(ds: dataset.Dataset, mask: np.ndarray) -> tuple[float, list[dict]]:
    """中断次数明显高于总体比例的任务（单侧二项检验，Bonferroni 校正）。"""
    inf = dataset.infra(ds)
    rate = float((inf & mask).sum() / mask.sum())
    tasks = dataset.task_names(ds)
    alpha = 0.05 / len(tasks)
    flagged = []
    for t in tasks:
        m = mask & (ds.trials["task"] == t)
        n, k = int(m.sum()), int((inf & m).sum())
        if n == 0:
            continue
        p = binom_tail(k, n, rate)
        if p < alpha:
            kinds = {KIND_NAMES[x]: int(((ds.trials["infra_error"] == x) & m).sum()) for x in KINDS
                     if ((ds.trials["infra_error"] == x) & m).any()}
            flagged.append({"task": t, "n": n, "k": k, "share": k / n, "p": p, "kinds": kinds})
    return rate, flagged


def harbor_mask(ds: dataset.Dataset, mask: np.ndarray) -> np.ndarray:
    """Harbor 默认分类下计入成功率的试验：超时与仿真器出错评分并计入（记为失败），
    内存超限与限流不计入，也不重做（retry.max_retries 默认为 0）。"""
    ie = ds.trials["infra_error"]
    return mask & ~np.isin(ie, ("oom", "rate_limit"))


def rate_by_task(ds: dataset.Dataset, system: str, keep: np.ndarray) -> float:
    y = dataset.outcome(ds, "success").astype(float)
    _, rates, _ = dataset.per_task(ds, system, y, keep)
    return float(rates.mean()) if len(rates) else float("nan")


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description="中断的试验：分类、重做的次数与花费、框架默认分类的差别（第 22 章）。")
    ap.add_argument("project", help="项目目录，例如 data/coding")
    ap.add_argument("--all", action="store_true", help="连同补充设计的试验一起算（默认只算主设计）")
    ap.add_argument("--cap", type=int, default=2, help="每次试验最多重做几次（默认 2）")
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    mask = np.ones(len(ds.trials["system"]), dtype=bool) if a.all else dataset.main_block(ds)
    scope = "全部试验" if a.all else "主设计"
    print(f"{ds.name}：中断的试验（{ds.data_label}；{scope}，{int(mask.sum())} 次试验）")
    print()

    print("1. 每个系统四种中断的次数")
    c = counts(ds, mask)
    head = ["系统", "试验"] + [KIND_NAMES[k] for k in KINDS] + ["合计"]
    rows = [[s, r["trials"]] + [r[k] for k in KINDS] + [sum(r[k] for k in KINDS)] for s, r in c.items()]
    tot = [sum(r[i] for r in rows) for i in range(1, len(head))]
    dataset.print_table(head, rows + [["合计"] + tot])
    print()

    print("2. 两种读法下要重做的试验与花费")
    tok, sec = tokens(ds), ds.trials["seconds"].astype(float)
    all_tok = float(tok[mask].sum())
    rows = []
    for name, redo in rerun_sets(ds, mask).items():
        t_new, h_new = expected_cost(ds, mask, redo)
        rows.append([f"读法{name}", int(redo.sum()), f"{t_new / 1e6:,.1f}", f"{h_new:,.1f}",
                     f"{tok[redo].sum() / 1e6:,.1f}", f"{sec[redo].sum() / 3600:,.1f}",
                     f"{t_new / all_tok * 100:.2f}%",
                     f"{tok[redo].sum() / (all_tok - tok[redo].sum() + t_new) * 100:.2f}%"])
    dataset.print_table(["", "重做的试验", "重做的 token（百万）", "重做的小时", "白花的 token（百万）", "白花的小时",
                         "重做占记录总量", "白花占完整运行"], rows)
    print("  读法甲：超时和内存不足是部署中同样有的限额，记为失败，只重做限流和仿真器出错。")
    print("  读法乙：四种中断都是基础设施错误，都重做。")
    print(f"  全部试验共用 {all_tok / 1e6:,.1f} 百万 token、{sec[mask].sum() / 3600:,.1f} 小时（顺序执行）。")
    n_done, per = completed_seconds(ds, mask)
    print(f"  没有中断、完整跑完的 {n_done} 次试验平均每次 {per / 3600:.2f} 小时（{per / 60:,.1f} 分钟，seconds 列的均值）。")
    print("  重做要留的余量取决于预算的基数，两列不能相加：基数是一次记录下来的运行（已含被中断的")
    print("  那一次）时，多出的是重做本身；基数是每次试验都完整跑一遍的估计时，多出的是白花的部分。")
    print()

    print("3. 中断集中的任务")
    rate, flagged = concentrated(ds, mask)
    print(f"  总体中断比例 {rate * 100:.2f}%；单侧二项检验，Bonferroni 校正后 α = 0.05 / {len(dataset.task_names(ds))}。")
    if not flagged:
        print("  没有任务的中断次数明显高于总体比例。")
    else:
        rows = []
        for f in flagged:
            kinds = "、".join(f"{k} {v}" for k, v in f["kinds"].items())
            rows.append([f["task"], f"{f['k']}/{f['n']}", f"{f['share'] * 100:.1f}%", f"{f['p']:.1e}", kinds,
                         f"{f['share'] ** (a.cap + 1) * 100:.1f}%"])
        dataset.print_table(["任务", "中断/试验", "比例", "p 值", "种类", f"重做 {a.cap} 次后仍出错"], rows)
        print(f"  这些任务先查环境，不要靠重做把它们藏起来。每次试验最多重做 {a.cap} 次，")
        print("  还出错的试验按任务列在报告里。")
    print()

    if "success" not in ds.trials or ds.project == "operations":
        print("这个项目的主要结果不是成败，第 4 部分只适用于 coding、travel、robot。")
        return
    print("4. 三种分类下的成功率（先按任务平均，再对任务平均）")
    inf, rr = dataset.infra(ds), dataset.rerun_only(ds)
    rows = []
    for s in dataset.system_names(ds):
        a_ = rate_by_task(ds, s, mask & ~rr)          # 读法甲：限流与仿真器出错不计，超时和内存不足记为失败
        b_ = rate_by_task(ds, s, mask & ~inf)         # 读法乙：四种都不计
        h_ = rate_by_task(ds, s, harbor_mask(ds, mask))
        rows.append([s, f"{a_ * 100:.1f}%", f"{b_ * 100:.1f}%", f"{h_ * 100:.1f}%", f"{(h_ - b_) * 100:+.1f}"])
    dataset.print_table(["系统", "读法甲", "读法乙", "Harbor 默认", "Harbor 减读法乙（百分点）"], rows)
    print("  Harbor 默认：超时与仿真器出错评分并计入（记为失败）；内存超限与限流不计入，")
    print("  retry.max_retries 默认为 0 时也不重做。读法乙是重做后应得的成功率的估计：")
    print("  随书数据里中断与 agent 的成败独立抽取，重做的结果与没中断的试验同分布。")


if __name__ == "__main__":
    main(sys.argv[1:])
