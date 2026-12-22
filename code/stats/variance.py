"""第 16 章：方差的来源，概化研究（G study）与决策研究（D study）。

把一次次试验的结果看成由几个侧面（facet）共同决定：被测系统、任务、试验、harness、
评分器、模拟用户、资源配置、物理参数、环境种子。概化理论把总方差分解到每个侧面及其
交互上，各部分叫作方差分量。本脚本对平衡的交叉与嵌套设计用方差分析的期望均方估计
方差分量：

  1. 对每一组侧面，用边际均值的容斥求出效应，得到平方和、自由度和均方；
  2. 嵌套的侧面与它的容器合并：试验嵌套在（系统, 任务）之内时，试验的效应和它与
     系统、任务的交互混在一起，合并成一个分量“trial:system:task”（写作 trial）；
  3. 随机效应模型下，均方的期望是若干方差分量的线性组合，从最高阶交互往下解出
     每个分量；估计为负时记为 0。标准误用 Searle 的近似 √(Σ 2 c² MS² / (df + 2))。
     区间用广义置信区间（generalized confidence interval）：每个均方换成
     df × MS / χ²_df 的随机抽样，按同样的线性组合算出分量，取 2.5% 与 97.5% 分位数
     （截在 0）。它把系统、模型或 harness 只有两三个水平时的不确定性也算进去，
     前提是各效应近似正态。二元结果的试验分量是这些格的 p(1 − p) 的平均，随抽到的
     任务而变；它的区间只反映同一组格上的重测，换一组任务时偏窄。

中断的试验有两种读法（第 7 章）：超时和内存不足可能是部署中同样存在的限额（限额结束，
算作失败），也可能是基础设施错误；接口限流和仿真器出错只能是基础设施错误。二元结果各算
一次：“超时与内存不足记为失败”只把前两种记为 0，后两种不计；“不计”把四种都去掉
（只看 agent）。两个结果把真值夹在中间。

去掉的试验没有 agent 自己的结果。它们先用同一格其余试验的
均值补上，再把试验一层的自由度减去补上的个数，并把上层均方里试验方差的系数从 1 换成
k × mean(1/n_格)（未加权均值的方差分析）。只补不改会让系统×任务分量偏大约三成、
试验分量偏小，test_recovery.py 检验了这一点。

二元结果直接用 0 和 1 分解（与线性概率模型相同），读数是“成功率的方差”。--logit
另在对数几率尺度上拟合混合效应模型（glmm.py），给出潜变量尺度上的分量。

决策研究用估出的分量预测换一种设计（更多任务、试验或 harness）时的信度：

  概化系数   Eρ² = σ²_对象 / (σ²_对象 + 相对误差)，用于给对象排序；
  依存性指数 Φ   = σ²_对象 / (σ²_对象 + 绝对误差)，用于判断对象的分数本身。

相对误差是所有含“对象”且含随机侧面的交互分量各自除以相应侧面的样本量后相加；绝对
误差再加上不含对象、含随机侧面的分量（例如任务难度）。--fixed harness 把 harness
当作固定侧面：对象与 harness 的交互除以 harness 数后并入对象的方差（结论属于“配这几个
harness 的模型”），harness 的主效应不再算误差。

可用的设计（--design）：
  system    被测系统 × 任务，试验嵌套其中；对象是“模型加 harness”的组合（主设计的
            基础系统，不含改进版本）。二元结果按中断的试验的两种读法各算一次（见上）。
  seed      被测系统 × 任务 × 种子：同一任务的第 k 次试验在各系统之间共用环境种子
            （旅行预订、长期经营、机器人），种子嵌套在任务之内、与系统交叉。
  run       一个系统的几次评估运行：任务 × 运行，第 k 次试验算作第 k 次运行。
  model     模型 × harness × 任务；对象是模型。
  resource  编码与运维：两档资源配置的补充试验（2 个系统 × 30 个任务 × 2 档 × 3 次）。
  user      旅行预订：两种模拟用户的补充试验。
  physics   机器人：两档物理参数的补充试验。
            这三种条件是固定的、要报告的测量条件，不是随机侧面：脚本先给出两种条件
            之差（按任务配对，双侧 95% 区间），再给出分量，并列出 n 个任务、k 次试验
            能分辨多大的差。
  judge     评审模型对同一次试验的两次评分：评分重复嵌套在试验之内。
  expert    开放式研究：两名专家对每份报告独立评分，专家与系统、任务交叉。

--systems 只用列出的系统（只剩一个系统时，系统这一维去掉）；--first N 只用前 N 个任务
（按编号）；--max-trials K 只用每格的前 K 次试验。这三项让脚本也能分析读者自己的
小规模重复实验，例如第 7 章练习的 2 种条件 × 20 个任务 × 3 次试验。

用法：
  python3 code/stats/variance.py data/coding
  python3 code/stats/variance.py data/coding --design model --harnesses 4
  python3 code/stats/variance.py data/coding --design model --fixed harness
  python3 code/stats/variance.py data/coding --design resource --systems M1-H1 --first 20
  python3 code/stats/variance.py data/coding --design run --systems M1-H1 --max-trials 3
  python3 code/stats/variance.py data/travel --design seed
  python3 code/stats/variance.py data/travel --design judge
  python3 code/stats/variance.py data/coding --logit
"""

from __future__ import annotations

import argparse
import itertools
import math
import sys
import warnings

import numpy as np

import dataset
from dist import t_ppf
from lang import by_lang

NAMES = {
    "system": by_lang("被测系统", "system"), "model": by_lang("模型", "model"), "harness": "harness", "task": by_lang("任务", "task"), "trial": by_lang("试验", "trial"), "rep": by_lang("评分重复",
                                                                                                       "regrading"),
    "expert": by_lang("专家", "expert"), "resource": by_lang("资源配置", "resources"), "user": by_lang("模拟用户", "simulated user"), "physics": by_lang("物理参数", "physics"), "seed": by_lang("种子", "seed"), "run": by_lang("运行", "run"),
}
CONDITIONS = ("resource", "user", "physics")


# ---------------------------------------------------------------------------------------
# 补缺与概化研究


def fill(Y: np.ndarray, inner: int | None = None, within: tuple[int, ...] = ()) -> np.ndarray:
    """缺失格（基础设施失败或没有评分的试验）的补法。

    inner 是试验所在的维，within 是嵌套在试验之内的维（例如评审模型的两次评分）。一次
    缺失的试验用同一格其余试验的均值补上：嵌套在试验之内的维一起求平均，与试验交叉的
    维（例如专家）各自求平均。这样补上的值对试验一层的平方和没有贡献，自由度在
    g_study 里扣除。整格缺失时退回逐维求平均，再不行用总均值。"""
    Y = Y.copy()
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", RuntimeWarning)  # 整格缺失时 nanmean 会警告，下一步再补
        if inner is not None and np.isnan(Y).any():
            m = np.nanmean(Y, axis=(inner,) + tuple(within), keepdims=True)
            Y = np.where(np.isnan(Y), m, Y)
        for ax in range(Y.ndim - 1, -1, -1):
            if not np.isnan(Y).any():
                break
            Y = np.where(np.isnan(Y), np.nanmean(Y, axis=ax, keepdims=True), Y)
    return np.where(np.isnan(Y), np.nanmean(Y), Y)


def observed(Y: np.ndarray, inner: int, crossed: tuple[int, ...] = (), within: tuple[int, ...] = ()) -> np.ndarray:
    """每格（试验的容器）中有结果的试验数：试验在与它交叉、嵌套在它之内的每一维上都有值才算。"""
    ok = ~np.isnan(Y)
    axes = tuple(crossed) + tuple(within)
    if axes:
        ok = ok.all(axis=axes, keepdims=True)
    return ok.sum(axis=inner)


def g_study(Y: np.ndarray, names: list[str], nested: dict[str, tuple[str, ...]],
            counts: np.ndarray | None = None, inner: str = "trial") -> dict:
    """平衡设计的方差分量。Y 的每一维是一个侧面，names 给出维的名字；nested 说明哪些
    侧面嵌套在哪些侧面之内，例如 {"trial": ("system", "task")}。

    counts 是每格实际有结果的 inner（试验）个数，缺失的试验已由 fill 补上时传入；
    不传表示数据完整。返回每个分量的估计、标准误、均方、自由度，以及每个估计是哪些
    均方的线性组合（用来算区间）。"""
    k = len(names)
    n = dict(zip(names, Y.shape))
    N = Y.size
    means = {}
    for r in range(k + 1):
        for A in itertools.combinations(range(k), r):
            other = tuple(i for i in range(k) if i not in A)
            means[A] = Y.mean(axis=other, keepdims=True) if other else Y

    def closure(A: tuple[int, ...]) -> tuple[int, ...]:
        s = set(A)
        changed = True
        while changed:
            changed = False
            for i in list(s):
                for p in nested.get(names[i], ()):
                    j = names.index(p)
                    if j not in s:
                        s.add(j)
                        changed = True
        return tuple(sorted(s))

    ss: dict[tuple[int, ...], float] = {}
    df: dict[tuple[int, ...], float] = {}
    for r in range(1, k + 1):
        for A in itertools.combinations(range(k), r):
            eff = 0
            for q in range(len(A) + 1):
                for B in itertools.combinations(A, q):
                    eff = eff + (-1) ** (len(A) - len(B)) * means[B]
            s_ = float(np.sum(np.broadcast_to(eff, Y.shape) ** 2))
            d_ = int(np.prod([n[names[i]] - 1 for i in A]))
            V = closure(A)
            ss[V] = ss.get(V, 0.0) + s_
            df[V] = df.get(V, 0) + d_
    effects = [V for V in sorted(ss, key=lambda V: (-len(V), V)) if df[V] > 0]

    # 缺失试验的修正。iv：试验所在的维；inside：嵌套在试验之内的维。
    kh = 1.0
    if counts is not None and inner in names:
        iv = names.index(inner)
        kk = n[inner]
        inside = {names.index(f) for f, ps in nested.items() if inner in ps and f in names}
        c = np.asarray(counts, dtype=float)
        cells = c.size
        has = c[c > 0]
        kh = kk * float(np.mean(1.0 / has)) if len(has) else 1.0
        for V in effects:
            if iv not in V:
                continue
            if inside & set(V):  # 试验只是容器（例如评分重复嵌套在试验之内）
                ratio = float(c.sum()) / (cells * kk)
            else:
                ratio = float(np.clip(c - 1, 0, None).sum()) / (cells * (kk - 1))
            df[V] = df[V] * ratio

    ms = {V: ss[V] / df[V] for V in effects}
    coef = {V: N / int(np.prod([n[names[i]] for i in V])) for V in effects}
    iv = names.index(inner) if (counts is not None and inner in names) else None

    def c_of(W, V):
        """σ²_W 在 E[MS_V] 中的系数。"""
        c = coef[W]
        if iv is not None and iv in W and iv not in V:
            c *= kh
        return c

    lin: dict[tuple[int, ...], dict[tuple[int, ...], float]] = {}
    for V in effects:
        vec = {V: 1.0}
        for W in effects:
            if W != V and set(V) < set(W):
                for X, cc in lin[W].items():
                    vec[X] = vec.get(X, 0.0) - c_of(W, V) * cc
        lin[V] = {X: cc / coef[V] for X, cc in vec.items()}
    key = lambda V: ":".join(names[i] for i in V)  # noqa: E731
    est, raw, se = {}, {}, {}
    for V in effects:
        val = sum(cc * ms[X] for X, cc in lin[V].items())
        raw[key(V)] = val
        est[key(V)] = max(0.0, val)
        se[key(V)] = math.sqrt(sum(2 * (cc * ms[X]) ** 2 / (df[X] + 2) for X, cc in lin[V].items()))
    return {"names": names, "n": n, "nested": nested, "est": est, "raw": raw, "se": se,
            "ms": {key(V): ms[V] for V in effects}, "df": {key(V): df[V] for V in effects},
            "lin": {key(V): {key(X): cc for X, cc in lin[V].items()} for V in effects}}


def gci_draws(g: dict, draws: int = 4000, seed: int = 16) -> dict[str, np.ndarray]:
    """广义置信区间的抽样：每个均方 MS 换成 df·MS/χ²_df，按 g["lin"] 的线性组合得到每个
    分量的一组抽样（截在 0）。返回 {分量: 抽样数组}。"""
    rng = np.random.default_rng(seed)
    W = {X: g["df"][X] * g["ms"][X] / rng.chisquare(g["df"][X], draws) for X in g["ms"]}
    out = {}
    for V, comb in g["lin"].items():
        out[V] = np.maximum(0.0, sum(c * W[X] for X, c in comb.items()))
    return out


def gci(g: dict, draws: int = 4000, seed: int = 16, level: float = 0.95) -> dict[str, tuple[float, float]]:
    """每个分量的广义置信区间。"""
    d = gci_draws(g, draws, seed)
    a = (1 - level) / 2
    return {V: (float(np.quantile(x, a)), float(np.quantile(x, 1 - a))) for V, x in d.items()}


def label(key: str, names: list[str], nested: dict) -> str:
    """方差分量的中文名。嵌套的侧面写在前面，括号里说明它嵌套在哪些侧面之内。"""
    parts = key.split(":")
    inner = [p for p in parts if p in nested]
    if inner:
        inner = [i for i in inner if not any(i in nested[j] for j in inner if j != i)]
        within = {q for i in inner for q in nested[i]}
        outer = [p for p in parts if p not in inner and p not in within]
        base = "×".join(NAMES.get(p, p) for p in inner + outer)
        return by_lang(f"{base}（嵌套在{'、'.join(NAMES.get(p, p) for p in names if p in within)}之内）",
                       f"{base} (nested in {', '.join(NAMES.get(p, p) for p in names if p in within)})")
    return "×".join(NAMES.get(p, p) for p in parts)


def coefficients(g: dict, obj: str, sizes: dict[str, float] | None = None, fixed: tuple[str, ...] = (),
                 est: dict[str, float] | None = None) -> tuple[float, float, float, float]:
    """决策研究：给定各侧面的样本量（默认用数据中的），返回概化系数、依存性指数、相对
    误差方差与绝对误差方差。fixed 中的侧面当作固定侧面；est 可换成另一组分量（例如
    区间的一次抽样）。"""
    n = dict(g["n"])
    if sizes:
        n.update(sizes)
    comps = est if est is not None else g["est"]
    tau = rel = absl = 0.0
    for key, v in comps.items():
        parts = key.split(":")
        # 除数是分量中除对象以外各侧面的样本量之积（嵌套侧面的容器也在其中）。
        div = float(np.prod([n[p] for p in parts if p != obj]))
        rand = [p for p in parts if p != obj and p not in fixed]
        if obj in parts and not rand:
            tau += v / div
        elif obj in parts:
            rel += v / div
            absl += v / div
        elif rand:
            absl += v / div
    G = tau / (tau + rel) if tau + rel > 0 else float("nan")
    Phi = tau / (tau + absl) if tau + absl > 0 else float("nan")
    return G, Phi, rel, absl


# ---------------------------------------------------------------------------------------
# 设计


class Design:
    """一个平衡数组和它的结构。"""

    def __init__(self, Y, names, nested, obj, counts=None, inner="trial", note=""):
        self.Y, self.names, self.nested, self.obj = Y, names, nested, obj
        self.counts, self.inner, self.note = counts, inner, note

    def g(self) -> dict:
        return g_study(self.Y, self.names, self.nested, self.counts, self.inner)


def _select(ds: dataset.Dataset, a) -> tuple[list[str] | None, list[str] | None, int | None]:
    systems = a.systems.split(",") if a and getattr(a, "systems", None) else None
    if systems:
        for s in systems:
            if s not in dataset.system_names(ds):
                dataset.fail(by_lang(f"项目 {ds.project} 没有被测系统 {s}；可选：{', '.join(dataset.system_names(ds))}。",
                                     f"project {ds.project} has no system {s}; choose from "
                                     f"{', '.join(dataset.system_names(ds))}."))
    first = getattr(a, "first", None) if a else None
    kmax = getattr(a, "max_trials", None) if a else None
    return systems, first, kmax


def _outcome(ds: dataset.Dataset, infra_as_fail: bool, col: str | None = None) -> np.ndarray:
    """infra_as_fail 时超时与内存不足记为 0（可能是限额结束），接口限流与仿真器出错仍是
    缺失；否则所有中断的试验都是缺失（第 7 章的规则，dataset.limit_like 与 rerun_only）。"""
    y = (dataset.outcome(ds) if col is None else ds.trials[col]).astype(float)
    if infra_as_fail:
        y = np.where(dataset.limit_like(ds), 0.0, y)
        return np.where(dataset.rerun_only(ds), np.nan, y)
    return np.where(dataset.infra(ds), np.nan, y)


def _drop_single(Y: np.ndarray, names: list[str], nested: dict, counts):
    """去掉只有一个水平的侧面（例如只选了一个系统），并从嵌套关系里删掉它。"""
    keep = [i for i, s in enumerate(Y.shape) if s > 1 or names[i] in ("trial", "rep")]
    drop = [i for i in range(len(names)) if i not in keep]
    if not drop:
        return Y, names, nested, counts
    gone = {names[i] for i in drop}
    Y2 = Y.reshape([Y.shape[i] for i in keep])
    names2 = [names[i] for i in keep]
    nested2 = {f: tuple(p for p in ps if p not in gone) for f, ps in nested.items() if f not in gone}
    nested2 = {f: ps for f, ps in nested2.items() if ps}
    return Y2, names2, nested2, counts


def design(ds: dataset.Dataset, which: str, infra_as_fail: bool = False, a=None) -> Design:
    """按设计名取出平衡数组。"""
    t = ds.trials
    info = ds.info
    systems, first, kmax = _select(ds, a)
    base = [s for s in dataset.system_names(ds) if s != info.get("improved")]
    if systems:
        base = systems
    main = dataset.main_block(ds)
    y = _outcome(ds, infra_as_fail)
    in_base = np.isin(t["system"], base)
    tasks_all = dataset.task_names(ds)
    keep_tasks = np.ones(len(t["system"]), dtype=bool)
    if first:
        keep_tasks = np.isin(t["task"], tasks_all[:first])
    if kmax:
        keep_tasks &= t["trial"] <= kmax

    def finish(Y, names, nested, obj, crossed=(), within=(), note=""):
        """补缺、数每格的试验数、去掉只有一个水平的侧面。"""
        iv = names.index("trial") if "trial" in names else None
        counts = None
        if iv is not None and np.isnan(Y).any():
            counts = observed(Y, iv, crossed, within).ravel()
        Yf = fill(Y, iv, within)
        Yf, names, nested, counts = _drop_single(Yf, names, nested, counts)
        if obj not in names:
            obj = None
        return Design(Yf, names, nested, obj, counts, "trial", note)

    if which == "system":
        lv = [base, _levels(t["task"], main & in_base & keep_tasks)]
        Y, _ = dataset.array_of(ds, y, main & in_base & keep_tasks, ["system", "task"], levels=lv)
        return finish(Y, ["system", "task", "trial"], {"trial": ("system", "task")}, "system")
    if which == "seed":
        if ds.project not in ("travel", "operations", "robot") and not systems:
            dataset.fail(by_lang(f"项目 {ds.project} 的试验在系统之间不共用环境种子，用设计 system。",
                                 f"in project {ds.project} the trials do not share environment seeds across systems; "
                                 "use the design system."))
        lv = [base, _levels(t["task"], main & in_base & keep_tasks)]
        Y, _ = dataset.array_of(ds, y, main & in_base & keep_tasks, ["system", "task"], levels=lv)
        d = finish(Y, ["system", "task", "trial"], {"trial": ("system", "task")}, "system")
        # 同一个数组，换一种结构：第 k 次试验是种子 k，嵌套在任务之内、与系统交叉。
        names = ["seed" if x == "trial" else x for x in d.names]
        nested = {"seed": tuple(p for p in ("task",) if p in names)}
        return Design(d.Y, names, nested, d.obj, d.counts, "seed", "")
    if which == "run":
        if not systems or len(systems) != 1:
            dataset.fail(by_lang("设计 run 分析一个系统的几次评估运行，用 --systems 指定一个系统。",
                                 "the design run analyzes several evaluation runs of one system; name the system with "
                                 "--systems."))
        lv = [base, _levels(t["task"], main & in_base & keep_tasks)]
        Y, _ = dataset.array_of(ds, y, main & in_base & keep_tasks, ["system", "task"], levels=lv)
        Y = Y[0]  # 任务 × 运行
        counts = None
        if np.isnan(Y).any():
            counts = (~np.isnan(Y)).sum(axis=1)
        Yf = fill(Y, 1)  # 缺失的一次运行用这个任务其余运行的均值补上
        return Design(Yf, ["task", "run"], {}, None, counts, "run", "")
    if which == "model":
        if "harness" not in t or len(set(t["harness"])) < 2:
            dataset.fail(by_lang(f"项目 {ds.project} 只有一个 harness，不能把 harness 当作侧面。",
                                 f"project {ds.project} has only one harness, so harness cannot be a facet."))
        Y, _ = dataset.array_of(ds, y, main & in_base & keep_tasks, ["model", "harness", "task"])
        return finish(Y, ["model", "harness", "task", "trial"], {"trial": ("model", "harness", "task")}, "model")
    if which in CONDITIONS:
        f = info.get("factor")
        if f != which:
            dataset.fail(by_lang(f"项目 {ds.project} 没有 {which} 这组补充试验；它的补充因素是 {f or '无'}。",
                                 f"project {ds.project} has no supplementary trials {which}; its supplementary factor "
                                 f"is {f or 'none'}."))
        other = t[f] == info["other"]
        sys_ = systems or sorted(set(t["system"][other]), key=dataset.system_names(ds).index)
        tasks = sorted(set(t["task"][other]))
        if first:
            tasks = tasks[:first]
        k = 3 if not kmax else min(3, kmax)
        keep = np.isin(t["system"], sys_) & np.isin(t["task"], tasks) & (t["trial"] <= k)
        Y, _ = dataset.array_of(ds, y, keep, ["system", "task", f], levels=[sys_, tasks, [info["main"], info["other"]]])
        return finish(Y, ["system", "task", f, "trial"], {"trial": ("system", "task", f)}, "system")
    if which == "judge":
        if "judge_1" not in t:
            dataset.fail(by_lang(f"项目 {ds.project} 没有评审模型的重复评分。",
                                 f"project {ds.project} has no repeated grading by a judge model."))
        inf = dataset.infra(ds)
        lv = [base, _levels(t["task"], main & in_base & keep_tasks)]
        j1, _ = dataset.array_of(ds, np.where(inf, np.nan, t["judge_1"]), main & in_base & keep_tasks, ["system", "task"], levels=lv)
        j2, _ = dataset.array_of(ds, np.where(inf, np.nan, t["judge_2"]), main & in_base & keep_tasks, ["system", "task"], levels=lv)
        Y = np.stack([j1, j2], axis=-1)
        return finish(Y, ["system", "task", "trial", "rep"], {"trial": ("system", "task"), "rep": ("system", "task", "trial")},
                      "system", within=(3,))
    if which == "expert":
        if "expert_1" not in t:
            dataset.fail(by_lang(f"项目 {ds.project} 没有专家评分。", f"project {ds.project} has no expert scores."))
        lv = [base, _levels(t["task"], main & in_base & keep_tasks)]
        e1, _ = dataset.array_of(ds, t["expert_1"], main & in_base & keep_tasks, ["system", "task"], levels=lv)
        e2, _ = dataset.array_of(ds, t["expert_2"], main & in_base & keep_tasks, ["system", "task"], levels=lv)
        Y = np.stack([e1, e2], axis=-2)  # 系统 × 任务 × 专家 × 试验
        return finish(Y, ["system", "task", "expert", "trial"], {"trial": ("system", "task")}, "system", crossed=(2,))
    dataset.fail(by_lang(f"没有名为 {which} 的设计。", f"there is no design named {which}."))
    raise SystemExit


def _levels(col: np.ndarray, mask: np.ndarray) -> list:
    return sorted(set(col[mask]))


AVAILABLE = {
    "coding": ["system", "model", "resource"],
    "travel": ["system", "seed", "model", "user", "judge"],
    "operations": ["system", "seed"],
    "research": ["system", "expert", "judge"],
    "robot": ["system", "seed", "physics"],
}


# ---------------------------------------------------------------------------------------
# 两种条件之差（固定的测量条件）


def condition_diff(ds: dataset.Dataset, which: str, systems: list[str] | None, first: int | None,
                   infra_as_fail: bool, level: float = 0.95, all_trials: bool = False) -> list[dict]:
    """补充设计中两种条件之差：每个系统、以及所有系统合起来，逐任务求条件二减条件一的
    成功率之差（默认各用前 3 次试验；all_trials 时第一种条件用主设计的全部 5 次），
    中断的试验按 infra_as_fail 处理（见 _outcome），以任务为单位求 t 区间。两种条件的环境
    种子不同，只在任务上配对。"""
    t = ds.trials
    f = ds.info["factor"]
    other = t[f] == ds.info["other"]
    sys_ = systems or sorted(set(t["system"][other]), key=dataset.system_names(ds).index)
    tasks = sorted(set(t["task"][other]))
    if first:
        tasks = tasks[:first]
    y = _outcome(ds, infra_as_fail)
    keep = np.isin(t["task"], tasks) & ((t["trial"] <= 3) | all_trials)
    out = []
    per_sys = []
    for s in sys_:
        d = []
        for tk in tasks:
            m = keep & (t["system"] == s) & (t["task"] == tk)
            a = y[m & (t[f] == ds.info["main"])]
            b = y[m & (t[f] == ds.info["other"])]
            a, b = a[~np.isnan(a)], b[~np.isnan(b)]
            d.append(b.mean() - a.mean() if len(a) and len(b) else np.nan)
        per_sys.append(np.array(d))
    rows = [(s, d) for s, d in zip(sys_, per_sys)]
    if len(sys_) > 1:
        rows.append((by_lang("合起来", "combined"), np.nanmean(np.vstack(per_sys), axis=0)))
    for name, d in rows:
        d = d[~np.isnan(d)]
        n = len(d)
        m, sd = float(d.mean()), float(d.std(ddof=1))
        q = t_ppf(0.5 + level / 2, n - 1)
        out.append({"system": name, "n": n, "mean": m, "lo": m - q * sd / math.sqrt(n), "hi": m + q * sd / math.sqrt(n), "sd": sd})
    return out


def resolvable(g: dict, n_tasks: float, k: float, one_system: bool, level: float = 0.95) -> float:
    """一个系统在 n 个任务、每种条件 k 次试验时，条件之差的 95% 区间半宽（按估出的分量）。
    逐任务之差的方差是 2(σ²_任务×条件 + σ²_系统×任务×条件) + 2σ²_试验 / k。"""
    e = g["est"]
    names = g["names"]
    f = [x for x in names if x in CONDITIONS][0]
    tc = e.get(f"task:{f}", 0.0)
    stc = e.get(f"system:task:{f}", 0.0)
    trial = [v for kk, v in e.items() if "trial" in kk.split(":")][0]
    var = 2 * (tc + stc) + 2 * trial / k
    q = t_ppf(0.5 + level / 2, max(1, n_tasks - 1))
    return q * math.sqrt(var / n_tasks)


# ---------------------------------------------------------------------------------------
# 输出


def report(ds: dataset.Dataset, d: Design, fixed: tuple[str, ...] = (), show_ci: bool = True) -> dict:
    g = d.g()
    total = sum(g["est"].values())
    ci = gci(g) if show_ci else {}
    rows = []
    cond = [x for x in d.names if x in CONDITIONS]
    for key, v in sorted(g["est"].items(), key=lambda kv: -kv[1]):
        lo, hi = ci.get(key, (float("nan"), float("nan")))
        rows.append([label(key, d.names, d.nested), f"{v:.4g}", f"{g['se'][key]:.2g}",
                     f"{lo:.3g} – {hi:.3g}" if show_ci else "", f"{v / total:.1%}" if total > 0 else ""])
    dataset.print_table([by_lang("方差分量", "Variance component"), by_lang("估计", "Estimate"), by_lang("标准误", "Standard error"), by_lang("95% 区间", "95% interval"), by_lang("占比", "Share")], rows)
    if cond:
        nm = NAMES.get(cond[0], cond[0])
        print(by_lang(f"  “{nm}”一行把两种条件之差折算成方差：只有两个水平，它的区间几乎没有信息，判断条件的影响看上面的配对差。",
                      f'  The row "{nm}" expresses the difference between the two conditions as a variance. With only '
                      "two levels its interval carries almost no information; to judge the effect of the condition, "
                      "look at the paired difference above."))
    shape = by_lang("，", ", ").join(f"{NAMES.get(k, k)}{by_lang(' ', ': ')}{v}" for k, v in g["n"].items())
    if d.counts is not None:
        miss = 1 - float(np.sum(d.counts)) / (np.size(d.counts) * g["n"][d.inner])
        shape += by_lang(f"；{miss:.1%} 的试验没有结果，按未加权均值修正",
                         f"; {miss:.1%} of the trials have no result, corrected by unweighted means")
    if d.obj is None:
        print(by_lang(f"  （{shape}）只有一个系统：没有可以排序的对象，读各分量的大小即可。",
                      f"  ({shape}) Only one system: there is no object to rank, so just read the sizes of the "
                      "components."))
        return g
    if g["est"].get(d.obj, 0.0) <= 0:
        print(by_lang(f"  （{shape}）对象：{NAMES[d.obj]}。{NAMES[d.obj]}之间的方差估计为 0：这组数据分不出它们的高下，"
                      "概化系数与依存性指数无从谈起。",
                      f"  ({shape}) Object of measurement: {NAMES[d.obj]}. The estimated variance between levels of "
                      f"{NAMES[d.obj]} is 0: these data cannot tell which is better, so there is no generalizability "
                      "coefficient and no index of dependability."))
        return g
    G, Phi, _, _ = coefficients(g, d.obj, fixed=fixed)
    fx = by_lang(f"，{'、'.join(NAMES.get(f, f) for f in fixed)} 为固定侧面",
                 f", with {', '.join(NAMES.get(f, f) for f in fixed)} as a fixed facet") if fixed else ""
    print(by_lang(f"  （{shape}）对象：{NAMES[d.obj]}{fx}。按这个设计，概化系数 Eρ² = {G:.3f}，依存性指数 Φ = {Phi:.3f}",
                  f"  ({shape}) Object of measurement: {NAMES[d.obj]}{fx}. With this design, the generalizability "
                  f"coefficient is Eρ² = {G:.3f} and the index of dependability Φ = {Phi:.3f}"))
    if show_ci:
        lo, hi = coef_interval(g, d.obj, {}, fixed)
        print(by_lang(f"  Eρ² 的 95% 区间 {lo[0]:.2f} – {hi[0]:.2f}，Φ 的 {lo[1]:.2f} – {hi[1]:.2f}（广义置信区间）",
                      f"  95% interval of Eρ² {lo[0]:.2f} – {hi[0]:.2f}, of Φ {lo[1]:.2f} – {hi[1]:.2f} (generalized "
                      "confidence interval)"))
    return g


def coef_interval(g: dict, obj: str, sizes: dict, fixed: tuple[str, ...] = (), draws: int = 4000, seed: int = 16):
    """概化系数与依存性指数的广义置信区间：对分量的每一次抽样算一次系数。"""
    dr = gci_draws(g, draws, seed)
    keys = list(dr)
    Gs, Ps = [], []
    for i in range(draws):
        e = {k_: float(dr[k_][i]) for k_ in keys}
        G, P, _, _ = coefficients(g, obj, sizes, fixed, est=e)
        Gs.append(0.0 if math.isnan(G) else G)
        Ps.append(0.0 if math.isnan(P) else P)
    q = lambda xs, p: float(np.quantile(xs, p))  # noqa: E731
    return (q(Gs, 0.025), q(Ps, 0.025)), (q(Gs, 0.975), q(Ps, 0.975))


def d_study(g: dict, obj: str, which: str, fixed: tuple[str, ...]) -> None:
    nt = g["n"]["task"]
    ks = [1, 3, 5, 10]
    hs = [1, 2, 4, 8] if which == "model" and "harness" not in fixed else [None]
    print(by_lang("  决策研究：", "  Decision study:"))
    rows = []
    for h in hs:
        for m in [max(5, nt // 2), nt, 2 * nt, 4 * nt]:
            row = ([by_lang(f"{h} 个 harness", f"{h} harness{'es' * (h > 1)}")] if h else []) + [by_lang(f"{m} 个任务", f"{m} tasks")]
            for kk in ks:
                sz = {"task": m, "trial": kk}
                if h:
                    sz["harness"] = h
                if "seed" in g["n"]:
                    sz = {"task": m, "seed": kk}
                G, Phi, _, _ = coefficients(g, obj, sz, fixed)
                row.append(f"{G:.2f}/{Phi:.2f}")
            rows.append(row)
    head = (["harness"] if hs != [None] else []) + [by_lang("任务数", "Tasks")] + [by_lang(f"{kk} 次试验", f"{kk} trial{'s' * (kk > 1)}") for kk in ks]
    dataset.print_table(head, rows, indent="    ")
    print(by_lang("    格中是 Eρ²/Φ。", "    Each cell gives Eρ²/Φ."))


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("方差分量、概化系数与决策研究（第 16 章）。",
                                                     "Variance components, generalizability coefficients, and decision "
                                                     "studies (Chapter 16)."))
    ap.add_argument("project", help=by_lang("项目目录，例如 data/coding", "project directory, for example data/coding"))
    ap.add_argument("--design", help=by_lang("只看一个设计：", "only this design: ") + by_lang("、", ", ").join(sorted({d for v in AVAILABLE.values() for d in v} | {"run"})))
    ap.add_argument("--systems", help=by_lang("只用这些系统，逗号分隔，例如 M1-H1",
                                              "use only these systems, separated by commas, for example M1-H1"))
    ap.add_argument("--first", type=int, help=by_lang("只用前 N 个任务（按编号）", "use only the first N tasks (by id)"))
    ap.add_argument("--max-trials", type=int, help=by_lang("每格只用前 K 次试验", "use only the first K trials of each cell"))
    ap.add_argument("--all-trials", action="store_true", help=by_lang("条件之差用第一种条件的全部试验（默认两种条件都用前 3 次）",
                                                                      "for the difference between conditions, use all trials of "
                                                                      "the first condition (by default the first 3 of both)"))
    ap.add_argument("--fixed", default="", help=by_lang("当作固定侧面的侧面，例如 harness（设计 model）",
                                                        "facets to treat as fixed, for example harness (design model)"))
    ap.add_argument("--tasks", type=float, help=by_lang("决策研究中的任务数", "number of tasks in the decision study"))
    ap.add_argument("--trials", type=float, help=by_lang("决策研究中每个任务的试验数",
                                                         "trials per task in the decision study"))
    ap.add_argument("--harnesses", type=float, help=by_lang("决策研究中的 harness 数（设计 model）",
                                                            "number of harnesses in the decision study (design model)"))
    ap.add_argument("--logit", action="store_true", help=by_lang("另在对数几率尺度上拟合混合效应模型（二元结果）",
                                                                 "also fit a mixed effects model on the log-odds scale "
                                                                 "(binary outcomes)"))
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    designs = [a.design] if a.design else AVAILABLE[ds.project]
    fixed = tuple(x for x in a.fixed.split(",") if x)
    binary = ds.info["kind"] == "binary"
    print(by_lang(f"{ds.name}：方差分量（{ds.data_label}）", f"{ds.name}: variance components ({ds.data_label})"))
    for which in designs:
        print()
        fx = fixed if which == "model" else ()
        if which in CONDITIONS:
            systems, first, _ = _select(ds, a)
            print(by_lang(f"设计 {which}：两种条件之差（{ds.info['other']} 减 {ds.info['main']}，按任务配对，双侧 95% 区间）",
                          f"Design {which}: difference between the two conditions ({ds.info['other']} minus "
                          f"{ds.info['main']}, paired by task, two-sided 95% interval)"))
            rows = []
            for inf_fail in ([True, False] if binary else [False]):
                for r in condition_diff(ds, which, systems, first, inf_fail, all_trials=a.all_trials):
                    rows.append([(by_lang("超时与内存不足记为失败", "timeouts and out-of-memory as failures") if inf_fail else by_lang("全部不计", "all left out")) if binary else "", r["system"], str(r["n"]),
                                 f"{r['mean']:+.3f}", f"{r['lo']:+.3f} – {r['hi']:+.3f}"])
            dataset.print_table([by_lang("中断的试验", "Interrupted trials"), by_lang("被测系统", "System"), by_lang("任务数", "Tasks"), by_lang("差", "Difference"), by_lang("95% 区间", "95% interval")], rows)
            print(by_lang("  两种条件的环境种子不同，只在任务上配对。",
                          "  The two conditions have different environment seeds, so only the tasks are paired."))
        if binary and which in ("system", "seed", "model", "run") + CONDITIONS:
            print(by_lang(f"设计 {which}，超时与内存不足记为失败（接口限流与仿真器出错不计）：",
                          f"Design {which}, timeouts and out-of-memory counted as failures (rate limits and simulator "
                          "errors left out):"))
            report(ds, design(ds, which, True, a), fx)
            print(by_lang(f"设计 {which}，中断的试验全部不计（只看 agent）：",
                          f"Design {which}, all interrupted trials left out (the agent alone):"))
        else:
            print(by_lang(f"设计 {which}：", f"Design {which}:"))
        d = design(ds, which, False, a)
        g = report(ds, d, fx)
        if which in CONDITIONS:
            one = "system" not in d.names
            nt = g["n"]["task"]
            print(by_lang("  条件之差能分辨多大（一个系统，按估出的分量，95% 区间的半宽）：",
                          "  How small a difference between conditions can be resolved (one system, from the estimated "
                          "components, half-width of the 95% interval):"))
            rows = [[by_lang(f"{m} 个任务", f"{m} tasks")] + [f"±{resolvable(g, m, kk, one):.3f}" for kk in (3, 5, 10)] for m in sorted({nt, 20, 30, 60, 120})]
            dataset.print_table([by_lang("任务数", "Tasks"), by_lang("每种条件 3 次", "3 per condition"), by_lang("5 次", "5 trials"), by_lang("10 次", "10 trials")], rows, indent="    ")
            continue
        if which == "run":
            e = g["est"]
            nt = g["n"]["task"]
            sd = math.sqrt(e.get("run", 0.0) + e.get("task:run", 0.0) / nt)
            # The run-level quantity in the project's own metric: a success rate, or the
            # mean over tasks of a score or of year-end funds.
            name = dataset.OUTCOME_NAMES[ds.info["outcome"]]
            what = name if binary else by_lang(f"{name}（各任务的平均）", f"{name} (mean over tasks)")
            print(by_lang(f"  一次评估运行的{what}在重测之间的标准差约 {sd:.3f}，两次运行之差的标准差约 {math.sqrt(2) * sd:.3f}；这只反映同一组任务上的重测，"
                          "不含换一组任务带来的波动。",
                          f"  The {what} of one evaluation run has a retest standard deviation of about {sd:.3f}, and "
                          f"the difference between two runs one of about {math.sqrt(2) * sd:.3f}. This covers only "
                          "retests on the same set of tasks and leaves out the fluctuation from another set of tasks."))
            continue
        if d.obj is None or g["est"].get(d.obj, 0.0) <= 0:
            continue
        d_study(g, d.obj, which, fx)
        if a.tasks or a.trials or a.harnesses:
            sz = {k: v for k, v in {"task": a.tasks, "trial": a.trials, "harness": a.harnesses}.items() if v}
            if "seed" in g["n"] and "trial" in sz:
                sz["seed"] = sz.pop("trial")
            G, Phi, _, _ = coefficients(g, d.obj, sz, fx)
            print(by_lang(f"  指定的设计 {sz}：Eρ² = {G:.3f}，Φ = {Phi:.3f}",
                          f"  Design asked for {sz}: Eρ² = {G:.3f}, Φ = {Phi:.3f}"))
        if a.logit and binary and which in ("system", "model", "seed"):
            import glmm
            glmm.report(ds, design(ds, which, False, a))
            glmm.report(ds, design(ds, which, True, a), infra_as_fail=True)


if __name__ == "__main__":
    main(sys.argv[1:])
