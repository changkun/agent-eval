"""第 11、12 章：评分器的一致性与误差（评审模型与人工专家），也是第 16 章评分器侧面的补充；
第 23 章的交人工复核与重评也在这里。

评审模型和人工专家都是测量工具，本身有误差。本脚本回答三个问题：

  1. 同一个评分器对同一次试验评两次，结果一致吗？两个专家之间一致吗？
     一致率会被碰巧一致抬高，所以同时给出扣除了碰巧一致的系数：
       Cohen's kappa       两个评分者、类别结果；有序评分用二次加权的 kappa。
       Krippendorff's alpha  任意多个评分者、允许缺失，可选名义、有序、等距三种距离。
  2. 评审模型与参考答案（程序判定的结果）相比，假阳性率和假阴性率是多少？
  3. 已知（估计出的）评审误差时，怎样把评审模型给出的成功率校正回去？
     评审模型判为成功的比例 q 与真实成功率 p 的关系是 q = p (1 - FNR) + (1 - p) FPR，
     解出 p = (q - FPR) / (1 - FPR - FNR)（Rogan-Gladen 校正）。错误率来自一小批
     人工标注过的试验（这里从数据中按固定种子抽取，并用程序判定的结果充当人工
     标签），区间用自助法同时重抽校准样本和任务，另给出 delta 法的近似区间（第 11 章
     进阶小节推导它的方差）。--by-system 为每个被测系统各抽一份校准样本、各自校正。
  4. 没有参考答案时，能否只从几个评分者的标签估计各自的错误率？Dawid-Skene 潜在类别
     模型用 EM 算法同时估计成功率和每个评分者的假阳性率、假阴性率；它假定评分者的
     错误在给定真实结果时彼此独立。travel 的两次评审评分共享同一次试验的出错概率，
     不满足这个假定，脚本把它的结果与有参考答案时的估计并排列出。
  5. （第 23 章）--route：评审模型对每次试验评两次，两次不一致的试验交人工复核，其余由
     评审模型的第一次评分决定，再用这部分里的校准样本校正。校准样本取自 --calibration
     抽出的那批人工标注里落在“不交人工复核”一侧的试验；落在“交人工复核”一侧的本来就由人评。
     两部分按第 11 章“无法判断”的方式合并：p = (1 − u) p_J + u p_人，u 是交人工复核的份额。
     区间同时计入任务抽样与校准样本，并单列只有任务抽样时的半宽，作为下限。
  6. （第 23 章）--regrade-fix：把指定任务的成功条件当作写反了，修正后对存下的全部
     试验重评，不重做试验；逐任务列出判定的变化，逐系统列出前后的成功率，以及
     两两比较的结论是否改变。
  7. （第 23 章）research 的 --route：评审分数在切分点附近的报告交专家，与全部按第 11 章校正
     比较：校正要多少个双人标注，才能让区间不比专家评分宽太多（式子见 research_route）。
  8. （第 41 章）research 的 --cut 3：以一名专家为参考，评审模型与另一名专家各自的假阳性率和
     假阴性率，逐系统与合计；另一名专家是“一个同等合格的人会错多少”的参照。--judge 指定评审
     模型的列，可以列几个，例如 judge_1,judge_b_1（judge_b 是较弱的第二个评审模型）。

适用的项目：
  travel    评审模型的两次评分（judge_1、judge_2）对照程序判定的 success。
  research  两名专家的 1–5 分（expert_1、expert_2）与评审模型的两次评分（judge_1、judge_2），
            另有一个较弱的评审模型的两次评分（judge_b_1、judge_b_2）。
coding、operations、robot 的结果由程序或仿真器判定，没有评分列，脚本说明这一点后退出。

每种用法只用自己的选项。给了这种用法用不上的选项（例如 research 的 --calibration、--by-system，
travel 的 --cut），脚本说明它们用在哪里并以退出码 2 结束，不默默忽略。research 不做第 11 章那样
的校正：评分是 1 到 5 分，要先把评审模型的分数切成成败，这样做要多少标注由 --route 算出（第 23 章）。

用法：
  python3 code/stats/judges.py data/travel
  python3 code/stats/judges.py data/travel --calibration 200
  python3 code/stats/judges.py data/travel --calibration 50 --by-system
  python3 code/stats/judges.py data/research
  python3 code/stats/judges.py data/travel --route --calibration 50 --exclude T43,T60,T06
  python3 code/stats/judges.py data/travel --regrade-fix T60
  python3 code/stats/judges.py data/research --route
  python3 code/stats/judges.py data/research --cut 3
  python3 code/stats/judges.py data/research --cut 3 --judge judge_1,judge_b_1
"""

from __future__ import annotations

import argparse
import sys
import zlib

import numpy as np

import compare
import dataset
from dist import norm_ppf


def cohen_kappa(x: np.ndarray, y: np.ndarray, weights: str | None = None) -> float:
    """两个评分者的 Cohen's kappa。weights 为 None 时是名义 kappa；为 "quadratic" 时
    是二次加权的 kappa，适合有序评分。"""
    cats = np.unique(np.concatenate([x, y]))
    k = len(cats)
    if k < 2:
        return float("nan")
    ix = np.searchsorted(cats, x)
    iy = np.searchsorted(cats, y)
    O = np.zeros((k, k))
    np.add.at(O, (ix, iy), 1)
    O /= O.sum()
    E = np.outer(O.sum(1), O.sum(0))
    i, j = np.meshgrid(np.arange(k), np.arange(k), indexing="ij")
    if weights == "quadratic":
        W = ((cats[i] - cats[j]) / (cats[-1] - cats[0])) ** 2
    else:
        W = (i != j).astype(float)
    return float(1 - (W * O).sum() / (W * E).sum())


def krippendorff_alpha(ratings: np.ndarray, level: str = "nominal") -> float:
    """Krippendorff's alpha。ratings：评分者 × 单元的矩阵，nan 表示缺失。level 为
    nominal、ordinal 或 interval。只用至少有两个评分的单元。"""
    R = np.asarray(ratings, dtype=float)
    vals = np.unique(R[~np.isnan(R)])
    k = len(vals)
    if k < 2:
        return float("nan")
    O = np.zeros((k, k))  # 一致矩阵（coincidence matrix）
    for u in range(R.shape[1]):
        col = R[:, u]
        col = col[~np.isnan(col)]
        m = len(col)
        if m < 2:
            continue
        idx = np.searchsorted(vals, col)
        for a in range(m):
            for b in range(m):
                if a != b:
                    O[idx[a], idx[b]] += 1 / (m - 1)
    nc = O.sum(1)
    n = nc.sum()
    i, j = np.meshgrid(np.arange(k), np.arange(k), indexing="ij")
    if level == "interval":
        D = (vals[i] - vals[j]) ** 2
    elif level == "ordinal":
        cum = np.cumsum(nc)
        lo, hi = np.minimum(i, j), np.maximum(i, j)
        D = (cum[hi] - (cum[lo] - nc[lo]) - (nc[lo] + nc[hi]) / 2) ** 2
    else:
        D = (i != j).astype(float)
    do = (O * D).sum()
    de = (np.outer(nc, nc) * D).sum() / (n - 1)
    return float(1 - do / de)


def error_rates(judge: np.ndarray, ref: np.ndarray) -> tuple[float, float]:
    """评审模型相对参考答案的假阳性率与假阴性率。"""
    fpr = float(judge[ref == 0].mean()) if (ref == 0).any() else float("nan")
    fnr = float(1 - judge[ref == 1].mean()) if (ref == 1).any() else float("nan")
    return fpr, fnr


def rogan_gladen(q: float, fpr: float, fnr: float) -> float:
    """由评审模型判为成功的比例 q 与错误率求真实成功率，截在 [0, 1] 内。"""
    den = 1 - fpr - fnr
    if den <= 0:
        return float("nan")
    return float(np.clip((q - fpr) / den, 0, 1))


def wilson(k: int, n: int, z: float = 1.96) -> tuple[float, float]:
    """比例 k/n 的 Wilson 区间；n 为 0 时返回 (0, 1)。"""
    if n == 0:
        return 0.0, 1.0
    p = k / n
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return float(max(0.0, c - h)), float(min(1.0, c + h))


def clopper_pearson(k: int, n: int, level: float = 0.95) -> tuple[float, float]:
    """比例的精确（Clopper-Pearson）区间：计数很小时用它，不用正态近似（第 14 章）。"""
    from math import comb

    def cdf(x: int, p: float) -> float:
        return sum(comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(x + 1))

    def solve(f, target: float) -> float:
        lo, hi = 0.0, 1.0
        for _ in range(80):
            mid = (lo + hi) / 2
            if f(mid) > target:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    a = (1 - level) / 2
    # The lower end: P(X >= k) = a, which rises with p; the upper end: P(X <= k) = a, which falls.
    lower = 0.0 if k == 0 else solve(lambda q: -(1 - cdf(k - 1, q)), -a)
    upper = 1.0 if k == n else solve(lambda q: cdf(k, q), a)
    return lower, upper


def rogan_gladen_delta(q: float, var_q: float, fpr: float, fnr: float, n_neg: int, n_pos: int,
                       z: float = 1.96, adjust: bool = True) -> tuple[float, float, float, float]:
    """校正后的成功率与 delta 法区间（第 11 章进阶小节）。

    q      评审模型判为成功的比例；var_q 是它的方差（以任务为单位估计，见第 14 章）；
    fpr    在 n_neg 次人判为失败的校准试验上估计出的假阳性率；
    fnr    在 n_pos 次人判为成功的校准试验上估计出的假阴性率。
    方差 = [var_q + (1 − p)² FPR(1 − FPR)/n_neg + p² FNR(1 − FNR)/n_pos] / (1 − FPR − FNR)²。
    adjust 时照 Lee 等人的做法，给两组校准样本各加一次判对、一次判错再计算，校准样本小、
    错误率估计接近 0 时区间不至于过窄。
    返回 (估计, 下限, 上限, 标准误)，截在 [0, 1] 内；FPR + FNR ≥ 1 时校正没有定义，返回 nan。"""
    if adjust:
        fpr, n_neg = (fpr * n_neg + 1) / (n_neg + 2), n_neg + 2
        fnr, n_pos = (fnr * n_pos + 1) / (n_pos + 2), n_pos + 2
    den = 1 - fpr - fnr
    if den <= 0 or n_neg == 0 or n_pos == 0:
        return (float("nan"),) * 4
    p = (q - fpr) / den
    var = (var_q + (1 - p) ** 2 * fpr * (1 - fpr) / n_neg + p ** 2 * fnr * (1 - fnr) / n_pos) / den ** 2
    se = float(np.sqrt(var))
    return float(np.clip(p, 0, 1)), float(np.clip(p - z * se, 0, 1)), float(np.clip(p + z * se, 0, 1)), se


def dawid_skene(labels: np.ndarray, iters: int = 2000, tol: float = 1e-10) -> dict:
    """二元结果的 Dawid-Skene 模型：labels 是 试验 × 评分者 的 0/1 矩阵（nan 表示缺失）。

    假定每次试验有一个看不见的真实结果 z（成功的先验概率 π），评分者 j 在 z = 1 时给出 1
    的概率是 1 − FNR_j，在 z = 0 时是 FPR_j，且给定 z 时各评分者彼此独立。EM 算法交替
    计算每次试验 z = 1 的后验概率与这些参数。至少要三个评分者才能识别；初值取多数票，
    所以估计出的“成功”是与多数评分者同向的那一类。"""
    L = np.asarray(labels, dtype=float)
    seen = ~np.isnan(L)
    X = np.where(seen, L, 0.0)
    count = seen.sum(1)
    post = np.where(count > 0, X.sum(1) / np.maximum(count, 1), 0.5)
    eps = 1e-6
    loglik = -np.inf
    for _ in range(iters):
        pi = float(np.clip(post.mean(), eps, 1 - eps))
        w1, w0 = post[:, None] * seen, (1 - post)[:, None] * seen
        sens = np.clip((w1 * X).sum(0) / np.maximum(w1.sum(0), eps), eps, 1 - eps)
        fpr = np.clip((w0 * X).sum(0) / np.maximum(w0.sum(0), eps), eps, 1 - eps)
        l1 = np.log(pi) + (seen * (X * np.log(sens) + (1 - X) * np.log(1 - sens))).sum(1)
        l0 = np.log(1 - pi) + (seen * (X * np.log(fpr) + (1 - X) * np.log(1 - fpr))).sum(1)
        mx = np.maximum(l1, l0)
        new = float((mx + np.log(np.exp(l1 - mx) + np.exp(l0 - mx))).sum())
        post = 1 / (1 + np.exp(l0 - l1))
        if abs(new - loglik) < tol:
            break
        loglik = new
    return {"prevalence": float(post.mean()), "fpr": fpr, "fnr": 1 - sens, "posterior": post, "loglik": loglik}


def agreement_rows(pairs: list[tuple[str, np.ndarray, np.ndarray]], ordinal: bool) -> list[list[str]]:
    rows = []
    for name, x, y in pairs:
        row = [name, f"{len(x)}", f"{(x == y).mean():.1%}"]
        if ordinal:
            row.append(f"{(abs(x - y) <= 1).mean():.1%}")
        row.append(f"{cohen_kappa(x, y):.3f}")
        if ordinal:
            row.append(f"{cohen_kappa(x, y, 'quadratic'):.3f}")
            row.append(f"{krippendorff_alpha(np.vstack([x, y]), 'ordinal'):.3f}")
            row.append(f"{krippendorff_alpha(np.vstack([x, y]), 'interval'):.3f}")
        else:
            row.append(f"{krippendorff_alpha(np.vstack([x, y]), 'nominal'):.3f}")
        rows.append(row)
    return rows


def travel(ds: dataset.Dataset, n_cal: int, level: float, seed: int, reps: int = 2000,
           by_system: bool = False, exclude: tuple[str, ...] = ()) -> dict:
    t = ds.trials
    keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isin(t["task"], list(exclude))
    ref = t["success"][keep].astype(int)
    j1 = t["judge_1"][keep].astype(int)
    j2 = t["judge_2"][keep].astype(int)
    sysv = t["system"][keep]
    task = t["task"][keep]
    left_out = f"；不计任务 {'、'.join(exclude)}" if exclude else ""
    print(f"{ds.name}：评审模型的一致性与误差（{ds.data_label}；主设计，不计基础设施失败{left_out}；{len(ref)} 次试验）")
    print()
    print("一致性：")
    dataset.print_table(["比较", "试验数", "一致率", "Cohen's kappa", "Krippendorff's alpha"],
                        agreement_rows([("评审模型两次评分", j1, j2), ("评审模型第一次 vs 程序判定", j1, ref)], False))
    fpr, fnr = error_rates(j1, ref)
    print()
    print(f"评审模型（第一次评分）相对程序判定：假阳性率 {fpr:.1%}，假阴性率 {fnr:.1%}（用全部试验算出）。")
    dis = {}
    for tk in dataset.task_names(ds):
        m = task == tk
        if m.any():
            dis[tk] = float((j1[m] != ref[m]).mean())
    top = sorted(dis, key=lambda k: -dis[k])[:5]
    print(f"  评审模型与程序判定最不一致的任务：{'、'.join(f'{k}（{dis[k]:.0%}）' for k in top)}；"
          f"中位数 {np.median(list(dis.values())):.0%}。")
    print("  不一致集中在少数任务上时，先读这些任务的轨迹：可能是评审模型错了，也可能是任务本身有缺陷"
          "（参考答案错了，或指令有两种读法）；确认是任务的缺陷，修好之前用 --exclude 把它们排除在外。")

    rng = np.random.default_rng(seed)
    systems = dataset.system_names(ds)
    if by_system:
        cals = {s: rng.choice(np.flatnonzero(sysv == s), size=min(n_cal, int((sysv == s).sum())), replace=False)
                for s in systems}
        print()
        print(f"校正：每个被测系统各按种子 {seed} 抽 {n_cal} 次试验作为校准样本，由人标注（这里用程序判定充当人工标签），"
              "各自估计错误率、各自校正。")
    else:
        cal = rng.choice(len(ref), size=min(n_cal, len(ref)), replace=False)
        cals = {s: cal for s in systems}
        cfpr, cfnr = error_rates(j1[cal], ref[cal])
        n0, n1 = int((ref[cal] == 0).sum()), int((ref[cal] == 1).sum())
        # 第 14 章的规则：误判 0 到 2 次（或只差 0 到 2 次就全错）时用精确区间，其余 Wilson。
        fp = simple_rate(j1[cal] == 1, ref[cal] == 0, level)
        fn = simple_rate(j1[cal] == 0, ref[cal] == 1, level)
        kind = lambda r: "精确区间" if r["exact"] else "Wilson 区间"
        pc = lambda v: f"{v:.2%}" if 0 < v < 0.01 else f"{v:.1%}"
        print()
        print(f"校正：从中按种子 {seed} 抽 {len(cal)} 次试验作为校准样本，由人标注（这里用程序判定充当人工标签），"
              f"其中人判为失败 {n0} 次、成功 {n1} 次；估计出假阳性率 {cfpr:.1%}（95% {kind(fp)} {pc(fp['lo'])} 到 {pc(fp['hi'])}）、"
              f"假阴性率 {cfnr:.1%}（{kind(fn)} {pc(fn['lo'])} 到 {pc(fn['hi'])}）。")
    rows = []
    out = {"fpr": fpr, "fnr": fnr, "systems": {}}
    if not by_system:
        out.update(cal_fpr=cfpr, cal_fnr=cfnr)
    lo_q, hi_q = (1 - level) / 2, (1 + level) / 2
    z = float(norm_ppf(hi_q))
    for s in systems:
        m = sysv == s
        cal = cals[s]
        sf, sn = error_rates(j1[cal], ref[cal])
        n0, n1 = int((ref[cal] == 0).sum()), int((ref[cal] == 1).sum())
        tasks_s = sorted(set(task[m]))
        per_q = np.array([j1[m & (task == tk)].mean() for tk in tasks_s])
        per_r = np.array([ref[m & (task == tk)].mean() for tk in tasks_s])
        q = float(per_q.mean())
        p = rogan_gladen(q, sf, sn)
        _, d_lo, d_hi, _ = rogan_gladen_delta(q, float(per_q.var(ddof=1) / len(per_q)), sf, sn, n0, n1, z)
        boots = []
        for _ in range(reps):
            c = rng.choice(cal, size=len(cal), replace=True)
            bf, bn = error_rates(j1[c], ref[c])
            bq = float(per_q[rng.integers(0, len(per_q), len(per_q))].mean())
            boots.append(rogan_gladen(bq, bf, bn))
        lo, hi = np.nanquantile(boots, [lo_q, hi_q])
        row = [s, f"{per_r.mean():.3f}", f"{q:.3f}"]
        if by_system:
            row += [f"{sf:.1%}", f"{sn:.1%}"]
        row += [f"{p:.3f}", f"[{lo:.3f}, {hi:.3f}]", f"[{d_lo:.3f}, {d_hi:.3f}]"]
        rows.append(row)
        out["systems"][s] = {"reference": float(per_r.mean()), "judge": q, "corrected": p, "ci": (float(lo), float(hi)),
                             "ci_delta": (d_lo, d_hi), "cal_fpr": sf, "cal_fnr": sn}
    head = ["被测系统", "程序判定的成功率", "评审模型的成功率"]
    if by_system:
        head += ["本系统校准样本上的假阳性率", "假阴性率"]
    head += ["校正后", f"{level:.0%} 区间（自助法）", f"{level:.0%} 区间（delta 法）"]
    dataset.print_table(head, rows)
    print("  评审模型的假阳性把低成功率抬高、假阴性把高成功率压低，系统之间的差距被压缩；校正把它拉回来，代价是区间变宽。")
    print("  两种区间都同时计入任务抽样与校准样本的不确定；delta 法的方差公式见第 11 章进阶小节。")

    labels = np.vstack([ref, j1, j2]).T
    fit = dawid_skene(labels)
    print()
    print("没有参考答案时：Dawid-Skene 模型只用三列标签（程序判定、评审模型两次评分）估计各自的错误率：")
    dataset.print_table(["评分者", "估计的假阳性率", "估计的假阴性率"],
                        [[name, f"{fit['fpr'][i]:.1%}", f"{fit['fnr'][i]:.1%}"]
                         for i, name in enumerate(["程序判定", "评审模型第一次", "评审模型第二次"])])
    print(f"  估计的成功率 {fit['prevalence']:.3f}；有参考答案时评审模型的假阳性率 {fpr:.1%}、假阴性率 {fnr:.1%}。")
    print("  模型假定给定真实结果时各评分者的错误彼此独立。评审模型的两次评分在同一次试验上容易一起错，"
          "违反这个假定：模型把两次评分的一致当成证据，低估评审模型的误差，把分歧算到程序判定头上。")
    out["dawid_skene"] = {"prevalence": fit["prevalence"], "fpr": fit["fpr"].tolist(), "fnr": fit["fnr"].tolist()}
    return out


def routed_rates(ref: np.ndarray, j1: np.ndarray, routed: np.ndarray, sysv: np.ndarray, task: np.ndarray,
                 systems: list[str], cal: np.ndarray, z: float = 1.96, adjust: bool = True) -> dict:
    """交人工复核之后的校正（第 23 章）。

    routed 为真的试验由人评，人给的标签就是 ref；其余试验用评审模型的第一次评分 j1，
    按校准样本（cal 里不交人工复核的那部分）估计的错误率校正。逐任务合并：
      c_t = [Σ_交人工复核 ref + Σ_不交人工复核 (j1 − FPR)/(1 − FPR − FNR)] / n_t，成功率 = c_t 对任务的平均。
    方差 = var(c_t)/T（任务抽样，含评审模型逐次的误差）+ 校准部分
      (b/J)² [(1 − π)² FPR(1 − FPR)/n_neg + π² FNR(1 − FNR)/n_pos]，
    b 是不交人工复核的份额（逐任务平均），π 是不交人工复核那部分校正后的成功率，J = 1 − FPR − FNR。
    adjust 时照 Lee 等人的做法，给两组校准样本各加一次判对、一次判错，用调整后的错误率算
    方差和区间的中心（与 rogan_gladen_delta 相同）；给出的估计用原样的错误率。routed 全为假时，
    就是第 11 章逐任务的 delta 法区间。
    cal 为空时不校正，区间只含任务抽样。
    返回每个系统的估计、区间、交人工复核份额、只有任务抽样时的半宽（用 ref 算），以及所用的错误率。"""
    a_cal = cal[~routed[cal]]
    r, j = ref[a_cal], j1[a_cal]
    n0, n1 = int((r == 0).sum()), int((r == 1).sum())
    fp, fn = int(j[r == 0].sum()), int((1 - j[r == 1]).sum())
    fpr = fp / n0 if n0 else float("nan")
    fnr = fn / n1 if n1 else float("nan")
    correct = len(a_cal) > 0
    if adjust:
        a0, m0, a1, m1 = (fp + 1) / (n0 + 2), n0 + 2, (fn + 1) / (n1 + 2), n1 + 2
    else:
        a0, m0, a1, m1 = fpr, n0, fnr, n1
    den, den_a = 1 - fpr - fnr, 1 - a0 - a1
    ok = not correct or (n0 > 0 and n1 > 0 and den > 0 and den_a > 0)
    out = {"fpr": fpr, "fnr": fnr, "n_neg": n0, "n_pos": n1, "labels": int(routed.sum()) + len(a_cal), "systems": {}}
    for s in systems:
        m = sysv == s
        c, ca, pa, b, rr, jj = [], [], [], [], [], []
        for tk in sorted(set(task[m])):
            ix = np.flatnonzero(m & (task == tk))
            rt = routed[ix]
            ja = j1[ix][~rt]
            hum = ref[ix][rt].sum()
            if correct and ok:
                c.append((hum + ((ja - fpr) / den).sum()) / len(ix))
                ya = ((ja - a0) / den_a).sum()
                ca.append((hum + ya) / len(ix))
                pa.append(ya / len(ix))
            else:
                c.append((hum + ja.sum()) / len(ix))
                ca.append(c[-1])
            b.append((~rt).mean())
            rr.append(ref[ix].mean())
            jj.append(j1[ix].mean())
        c, rr = np.array(c), np.array(rr)
        n_t = len(c)
        if not ok:
            p = pc = se = float("nan")
        else:
            p, pc = float(c.mean()), float(np.mean(ca))
            var = float(np.var(ca, ddof=1) / n_t)
            bb = float(np.mean(b))
            if correct and bb > 0:
                pi = float(np.mean(pa)) / bb
                var += (bb / den_a) ** 2 * ((1 - pi) ** 2 * a0 * (1 - a0) / m0 + pi ** 2 * a1 * (1 - a1) / m1)
            se = float(np.sqrt(var))
        ci = (float(np.clip(pc - z * se, 0, 1)), float(np.clip(pc + z * se, 0, 1)))
        out["systems"][s] = {"estimate": p, "ci": ci, "half": z * se, "se": se,
                             "routed": float(routed[m].mean()), "reference": float(rr.mean()), "judge": float(np.mean(jj)),
                             "floor": float(z * rr.std(ddof=1) / np.sqrt(n_t))}
    return out


def route(ds: dataset.Dataset, n_cal: int, level: float, seed: int, exclude: tuple[str, ...] = ()) -> dict:
    t = ds.trials
    keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isin(t["task"], list(exclude))
    ref = t["success"][keep].astype(int)
    j1 = t["judge_1"][keep].astype(int)
    j2 = t["judge_2"][keep].astype(int)
    sysv, task = t["system"][keep], t["task"][keep]
    systems = dataset.system_names(ds)
    z = float(norm_ppf((1 + level) / 2))
    left_out = f"；不计任务 {'、'.join(exclude)}" if exclude else ""
    split = j1 != j2
    err = j1 != ref
    print(f"{ds.name}：交人工复核与校正（{ds.data_label}；主设计，不计基础设施失败{left_out}；{len(ref)} 次试验）")
    print()
    print(f"规则：评审模型对每次试验评两次，两次不一致的交人工复核。评审调用 {2 * len(ref)} 次（不交人工复核时 {len(ref)} 次）。")
    print(f"  交人工复核的试验 {int(split.sum())} 次（{split.mean():.1%}）；评审模型第一次评分判错的 {int(err.sum())} 次里，"
          f"{int((err & split).sum())} 次落在交人工复核的一侧（{(err & split).sum() / err.sum():.0%}）。")
    fa, na = error_rates(j1[~split], ref[~split])
    fr, nr = error_rates(j1[split], ref[split])
    print(f"  不交人工复核的一侧，评审模型的假阳性率 {fa:.1%}、假阴性率 {na:.1%}；交人工复核的一侧是 {fr:.0%} 和 {nr:.0%}"
          "（用全部试验算出，这里只为说明）。")
    rng = np.random.default_rng(seed)
    cal = rng.choice(len(ref), size=min(n_cal, len(ref)), replace=False)
    in_r = int(split[cal].sum())
    plain = routed_rates(ref, j1, np.zeros(len(ref), bool), sysv, task, systems, cal, z)
    rt = routed_rates(ref, j1, split, sysv, task, systems, cal, z)
    print()
    print(f"校准样本：按种子 {seed} 从全部试验中抽 {len(cal)} 次由人标注（这里用程序判定充当人工标签）。")
    print(f"  其中 {in_r} 次落在交人工复核的一侧，本来就由人评；其余 {len(cal) - in_r} 次是不交人工复核一侧的校准样本，"
          f"人判失败 {rt['n_neg']} 次、成功 {rt['n_pos']} 次，假阳性率 {rt['fpr']:.1%}、假阴性率 {rt['fnr']:.1%}。")
    fp, fn = round(rt["fpr"] * rt["n_neg"]), round(rt["fnr"] * rt["n_pos"])
    lo_f, hi_f = clopper_pearson(fp, rt["n_neg"], level)
    lo_n, hi_n = clopper_pearson(fn, rt["n_pos"], level)
    print(f"  错判只有 {fp} 次和 {fn} 次，用精确区间：假阳性率 {level:.0%} 区间 {lo_f:.1%} 到 {hi_f:.1%}，"
          f"假阴性率 {lo_n:.1%} 到 {hi_n:.1%}。这是一次抽取的结果，换种子会变。")
    n_lab = len(cal) - in_r
    print(f"  人工判定合计：不交人工复核时 {len(cal)} 次（全部是校准标注）；交人工复核时 {rt['labels']} 次"
          f"（交人工复核的 {int(split.sum())} 次，加上 {n_lab} 次校准标注）。")
    print(f"  人工小时：交人工复核每次 {REVIEW_MIN:g} 分钟，{int(split.sum()) * REVIEW_MIN / 60:.1f} 小时；校准标注按第 12 章"
          f"双人独立评分加仲裁，每次 {REVIEW_MIN:g} × {DOUBLE:g} 分钟，{n_lab * REVIEW_MIN * DOUBLE / 60:.1f} 小时。")
    print()
    rows = []
    for s in systems:
        a, b = plain["systems"][s], rt["systems"][s]
        rows.append([s, f"{b['routed']:.1%}", f"{a['reference']:.3f}", f"{a['judge']:.3f}",
                     f"{a['estimate']:.3f} [{a['ci'][0]:.3f}, {a['ci'][1]:.3f}]",
                     f"{b['estimate']:.3f} [{b['ci'][0]:.3f}, {b['ci'][1]:.3f}]", f"{a['floor']:.3f}"])
    dataset.print_table(["被测系统", "交人工复核的份额", "程序判定", "评审模型", f"不交人工复核，校正后 [{level:.0%} 区间]",
                         f"交人工复核后，校正后 [{level:.0%} 区间]", "只有任务抽样时的半宽"], rows)
    hp = np.median([v["half"] for v in plain["systems"].values()])
    hr = np.median([v["half"] for v in rt["systems"].values()])
    fl = np.median([v["floor"] for v in rt["systems"].values()])
    print(f"  区间半宽的中位数：不交人工复核 {hp:.3f}，交人工复核 {hr:.3f}；只有任务抽样时（参考标签的逐任务均值）{fl:.3f}，"
          "这是人评全部试验也去不掉的部分。")
    print("  两者的区间都同时计入任务抽样与校准样本。这里的参考就是程序判定，所以“与参考差多少”只反映评分，"
          "不反映任务抽样；评分带来的误差看估计与参考之差，或看区间超出下限的部分。")
    return {"plain": plain, "routed": rt, "split": split, "cal": cal}


def regrade(ds: dataset.Dataset, fix: tuple[str, ...], level: float) -> dict:
    t = ds.trials
    keep = dataset.main_block(ds) & ~dataset.infra(ds)
    task, sysv = t["task"][keep], t["system"][keep]
    v1 = t["success"][keep].astype(int)
    v2 = np.where(np.isin(task, list(fix)), 1 - v1, v1)
    systems = dataset.system_names(ds)
    print(f"{ds.name}：评分器修正后重评（{ds.data_label}；主设计，不计基础设施失败；{len(v1)} 次试验）")
    print(f"  修正：任务 {'、'.join(fix)} 的成功条件写反了，第 2 版把它改正。对存下的全部试验用第 2 版重评，不重做试验；"
          "第 1 版的评分行保留。")
    print()
    rows = []
    for tk in dataset.task_names(ds):
        m = task == tk
        up, down = int(((v1 == 0) & (v2 == 1) & m).sum()), int(((v1 == 1) & (v2 == 0) & m).sum())
        if up or down:
            rows.append([tk, int(m.sum()), up, down])
    print("逐任务的变化（只列有变化的任务）：")
    dataset.print_table(["任务", "试验数", "失败变成功", "成功变失败"], rows)
    print()
    tasks = dataset.task_names(ds)
    mat = {}
    for name, v in (("v1", v1), ("v2", v2)):
        mat[name] = np.array([[v[(sysv == s) & (task == tk)].mean() for s in systems] for tk in tasks])
    rows = []
    for i, s in enumerate(systems):
        a, b = mat["v1"][:, i].mean(), mat["v2"][:, i].mean()
        rows.append([s, f"{a:.3f}", f"{b:.3f}", f"{100 * (b - a):+.1f}"])
    print("逐系统的成功率（任务平均）：")
    dataset.print_table(["被测系统", "第 1 版", "第 2 版", "变化（百分点）"], rows)
    print()
    flips, verdicts, pairs = [], [], []
    for i in range(len(systems)):
        for k in range(i + 1, len(systems)):
            r1 = compare.paired(mat["v1"][:, i], mat["v1"][:, k], level)
            r2 = compare.paired(mat["v2"][:, i], mat["v2"][:, k], level)
            sig1 = r1["ci"][0] > 0 or r1["ci"][1] < 0
            sig2 = r2["ci"][0] > 0 or r2["ci"][1] < 0
            pair = f"{systems[k]} − {systems[i]}"
            pairs.append((pair, r1, r2))
            if np.sign(r1["mean"]) != np.sign(r2["mean"]):
                flips.append([pair, f"{100 * r1['mean']:+.1f} [{100 * r1['ci'][0]:+.1f}, {100 * r1['ci'][1]:+.1f}]",
                              f"{100 * r2['mean']:+.1f} [{100 * r2['ci'][0]:+.1f}, {100 * r2['ci'][1]:+.1f}]"])
            if sig1 != sig2:
                verdicts.append(pair)
    n_pairs = len(pairs)
    print(f"两两比较（配对，{level:.0%} t 区间，百分点）：{n_pairs} 对里，差的符号变了的 {len(flips)} 对：")
    if flips:
        dataset.print_table(["比较", "第 1 版", "第 2 版"], flips)
    print(f"  区间是否含 0 的结论变了的：{len(verdicts)} 对" + (f"（{'、'.join(verdicts)}）" if verdicts else "") + "。")
    return {"v1": mat["v1"], "v2": mat["v2"], "systems": systems, "flips": flips, "verdicts": verdicts, "pairs": pairs}


# Chapter 12's times: a travel item takes 6 minutes to review; a research report 20 minutes.
# A double-labelled item with arbitration costs (2 + 0.3) times one reading.
REVIEW_MIN = 6.0
REPORT_MIN = 20.0
DOUBLE = 2.3


def research_route(ds: dataset.Dataset, cut: float = 3.5, share: float = 0.25) -> dict:
    """第 23 章：开放式研究项目的评审模型交人工复核与校正，哪个更省。

    以两名专家均分 3 分及以上为成功（专家双人评分加仲裁就是这里的参考），评审模型两次评分的均值
    以 cut 为切分点。评审模型的均值以 0.5 为一档：把切分点两侧的档交专家，或者不交、全部按第 11 章
    校正。校正时校准样本带来的方差（第 11 章进阶小节的 delta 法，k 个标注按成功率分到两组）是
        V_cal = c / (k J²)，c = (1 − p) FPR (1 − FPR) + p FNR (1 − FNR)，J = 1 − FPR − FNR。
    要让它不超过任务抽样方差 V_T 的 share 倍（share = 1/4 时区间半宽至多变宽约 12%），需要
        k ≥ c / (share · J² · V_T)
    个标注。一个双人评分加仲裁的校准标注与专家评一份报告花的时间相同，所以 k 超过要交专家的报告数时，
    校正既更费人工，区间也更宽。"""
    t = ds.trials
    keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
    em = (t["expert_1"][keep] + t["expert_2"][keep]) / 2
    jm = (t["judge_1"][keep] + t["judge_2"][keep]) / 2
    sysv, task = t["system"][keep], t["task"][keep]
    y = (em >= 3).astype(int)
    jp = (jm >= cut).astype(int)
    err = jp != y
    p = float(y.mean())
    fpr, fnr = error_rates(jp, y)
    J = 1 - fpr - fnr
    c = (1 - p) * fpr * (1 - fpr) + p * fnr * (1 - fnr)
    mins = REPORT_MIN * DOUBLE
    print(f"{ds.name}：评审模型交人工复核还是校正（{ds.data_label}；主设计，不计基础设施失败；{len(y)} 份报告）")
    print()
    print(f"参考：两名专家均分 3 分及以上为成功，成功率 {p:.1%}。评审模型两次评分的均值以 {cut:g} 为切分点：")
    print(f"  假阳性率 {fpr:.1%}，假阴性率 {fnr:.1%}，两者之和 {fpr + fnr:.1%}；判错 {int(err.sum())} 份。"
          "这个切分点是对着专家标签挑出来的，实际会更差。")
    print()
    rows = []
    bands = {"切分点两侧的两档": [cut - 0.5, cut], "切分点两侧各两档": [cut - 1.0, cut - 0.5, cut, cut + 0.5]}
    out = {"p": p, "fpr": fpr, "fnr": fnr, "errors": int(err.sum()), "bands": {}}
    for name, vals in bands.items():
        r = np.isin(jm, vals)
        u = ~r
        fu, nu = error_rates(jp[u], y[u])
        rows.append([f"{name}（{'、'.join(f'{v:g}' for v in vals)}）", f"{int(r.sum())}（{r.mean():.0%}）",
                     f"{int((err & r).sum())} / {int(err.sum())}", f"{fu:.1%} / {nu:.1%}", f"{r.sum() * mins / 60:.0f}"])
        out["bands"][name] = {"routed": int(r.sum()), "caught": int((err & r).sum()), "fpr_left": fu, "fnr_left": nu,
                              "hours": float(r.sum() * mins / 60)}
    rows.append(["全部交专家", f"{len(y)}（100%）", f"{int(err.sum())} / {int(err.sum())}", "—", f"{len(y) * mins / 60:.0f}"])
    print(f"交专家评（每份 {REPORT_MIN:g} 分钟，两人各评一次、约三成要仲裁，合 {mins:g} 分钟）：")
    dataset.print_table(["交专家的档", "报告数", "送走的判错", "其余部分的假阳性率 / 假阴性率", "专家小时"], rows)
    vt = []
    for s in dataset.system_names(ds):
        m = sysv == s
        tm = np.array([y[m & (task == k)].mean() for k in np.unique(task[m])])
        vt.append(tm.var(ddof=1) / len(tm))
    VT = float(np.median(vt))
    k_need = c / (share * J ** 2 * VT)
    # Chapter 11's constructed judge: FPR 10%, FNR 7%, success rate 45%.
    p11, f11, n11 = 0.45, 0.10, 0.07
    c11 = (1 - p11) * f11 * (1 - f11) + p11 * n11 * (1 - n11)
    k11 = c11 / (share * (1 - f11 - n11) ** 2 * VT)
    print()
    print(f"校正要多少标注：任务抽样的半宽（专家标签，各系统的中位数）{1.96 * np.sqrt(VT):.3f}。"
          f"要让校准样本加进来的方差不超过它的 {share:.0%}，")
    print(f"  这个评审模型 c/J² = {c / J ** 2:.3f}，要 {k_need:.0f} 个双人标注，多于交专家的 "
          f"{out['bands']['切分点两侧的两档']['routed']} 份，也多于全部 {len(y)} 份：交专家评更省，区间也更窄。")
    print(f"  第 11 章那样的评审模型（假阳性率 10%、假阴性率 7%）c/J² = {c11 / (1 - f11 - n11) ** 2:.3f}，"
          f"只要 {k11:.0f} 个：评审模型加校准样本更省，这是第 12 章给研究项目的方案。")
    near = np.isin(jm, bands["切分点两侧的两档"])
    u, b_share = ~near, float((~near).mean())
    pu = float(y[u].mean())
    fu, nu = error_rates(jp[u], y[u])
    cu = (1 - pu) * fu * (1 - fu) + pu * nu * (1 - nu)
    k_left = b_share ** 2 * cu / (share * (1 - fu - nu) ** 2 * VT)
    print(f"  切分点两侧的两档交专家以后，其余 {int(u.sum())} 份上评审模型的假阳性率 {fu:.1%}、假阴性率 {nu:.1%}，"
          f"校正这部分只要约 {k_left:.0f} 个双人标注；两项合计约 {(int(near.sum()) + k_left) * mins / 60:.0f} 专家小时。")
    known = []
    for s in dataset.system_names(ds):
        m = sysv == s
        cm = np.array([(jp[m & (task == k)].mean() - fpr) / J for k in np.unique(task[m])])
        known.append(1.96 * cm.std(ddof=1) / np.sqrt(len(cm)))
    print(f"  即使两个错误率已知，校正也把评审模型自身的噪声放大 1/J 倍：各系统校正后只含任务抽样的半宽 "
          f"{min(known):.3f} 到 {max(known):.3f}，专家标签是 {1.96 * np.sqrt(min(vt)):.3f} 到 {1.96 * np.sqrt(max(vt)):.3f}。")
    out.update({"c_over_J2": c / J ** 2, "k_needed": k_need, "k_ch11": k11, "k_left": k_left, "VT": VT, "known_half": known})
    return out


def research(ds: dataset.Dataset) -> dict:
    t = ds.trials
    keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
    e1, e2 = t["expert_1"][keep], t["expert_2"][keep]
    j1, j2 = t["judge_1"][keep], t["judge_2"][keep]
    em = (e1 + e2) / 2
    sysv, task = t["system"][keep], t["task"][keep]
    print(f"{ds.name}：专家与评审模型的一致性（{ds.data_label}；主设计，不计基础设施失败；{len(e1)} 份报告）")
    print()
    print("一致性（1–5 分）：")
    dataset.print_table(["比较", "报告数", "完全一致", "相差不超过 1", "kappa", "加权 kappa", "alpha（有序）", "alpha（等距）"],
                        agreement_rows([("专家 1 vs 专家 2", e1, e2), ("评审模型两次评分", j1, j2),
                                        ("评审模型第一次 vs 专家 1", j1, e1)], True))
    print(f"  专家 2 比专家 1 平均{'低' if (e2 - e1).mean() < 0 else '高'} {abs((e2 - e1).mean()):.2f} 分。"
          "加权 kappa 和 alpha 把相差 1 分与相差 3 分区别对待。")
    jm = (j1 + j2) / 2
    slope = float(np.polyfit(em, jm, 1)[0])
    print()
    print(f"评审模型（两次评分的均值）对照专家均值：平均高 {(jm - em).mean():.2f} 分，相关 {np.corrcoef(em, jm)[0, 1]:.2f}，"
          f"回归斜率 {slope:.2f}。")
    print("  斜率小于 1 说明评审模型把好报告与差报告之间的差距压缩了：它给差报告的分数偏高。")
    rows = []
    for s in dataset.system_names(ds):
        m = sysv == s
        rows.append([s, f"{em[m].mean():.2f}", f"{jm[m].mean():.2f}"])
    dataset.print_table(["被测系统", "专家均值", "评审模型均值"], rows)
    dis = {}
    for tk in dataset.task_names(ds):
        m = task == tk
        if m.any():
            dis[tk] = float((abs(e1[m] - e2[m]) >= 2).mean())
    top = sorted(dis, key=lambda k: -dis[k])[:5]
    print()
    print(f"两名专家相差 2 分及以上的比例最高的任务：{'、'.join(f'{k}（{dis[k]:.0%}）' for k in top)}；"
          f"中位数 {np.median(list(dis.values())):.0%}。")
    print("  分歧集中在一个任务上时，常见的原因是题目或评分标准有两种读法。")
    return {"expert_kappa_w": cohen_kappa(e1, e2, "quadratic"), "slope": slope, "disagreement": dis}


def pooled_rate(hit: np.ndarray, base: np.ndarray, task: np.ndarray, reps: int, rng: np.random.Generator,
                level: float = 0.95) -> dict:
    """一个错误率：base 为真的报告里 hit 为真的比例，按全部报告合并计算（第 11 章：不是逐任务求比例再平均）。
    区间对任务做自助法：整组重抽任务、重算合并比例。命中数或未命中数不超过 2 时改用精确区间
    （Clopper-Pearson），这时自助法区间会退化成一个点（第 14 章）。"""
    k, n = int((hit & base).sum()), int(base.sum())
    if n == 0:
        return {"k": 0, "n": 0, "rate": float("nan"), "lo": float("nan"), "hi": float("nan"), "exact": False}
    if k <= 2 or n - k <= 2:
        lo, hi = clopper_pearson(k, n, level)
        return {"k": k, "n": n, "rate": k / n, "lo": lo, "hi": hi, "exact": True}
    tasks = np.unique(task)
    idx = {tk: np.flatnonzero(task == tk) for tk in tasks}
    kk = np.array([int((hit[idx[tk]] & base[idx[tk]]).sum()) for tk in tasks])
    nn = np.array([int(base[idx[tk]].sum()) for tk in tasks])
    draws = rng.integers(0, len(tasks), size=(reps, len(tasks)))
    num, den = kk[draws].sum(1), nn[draws].sum(1)
    ok = den > 0
    boot = num[ok] / den[ok]
    a = (1 - level) / 2
    return {"k": k, "n": n, "rate": k / n, "lo": float(np.quantile(boot, a)), "hi": float(np.quantile(boot, 1 - a)), "exact": False}


def simple_rate(hit: np.ndarray, base: np.ndarray, level: float = 0.95) -> dict:
    """一个错误率的 Wilson 区间，命中数或未命中数不超过 2 时为精确区间（第 14 章的规则）。它把每份报告当作
    彼此独立；同一任务有几份报告时偏窄，所以只用在一个系统的几十份报告上，合计一行用 pooled_rate。"""
    k, n = int((hit & base).sum()), int(base.sum())
    if n == 0:
        return {"k": 0, "n": 0, "rate": float("nan"), "lo": float("nan"), "hi": float("nan"), "exact": False}
    exact = k <= 2 or n - k <= 2
    lo, hi = clopper_pearson(k, n, level) if exact else wilson(k, n, norm_ppf(1 - (1 - level) / 2))
    return {"k": k, "n": n, "rate": k / n, "lo": lo, "hi": hi, "exact": exact}


def newcombe_diff(a: dict, b: dict, level: float = 0.95) -> tuple[float, float, float]:
    """两个独立比例之差 a − b 与它的 Newcombe 混合得分区间（两端各用 Wilson 区间，第 17 章）。"""
    z = norm_ppf(1 - (1 - level) / 2)
    pa, pb = a["k"] / a["n"], b["k"] / b["n"]
    la, ua = wilson(a["k"], a["n"], z)
    lb, ub = wilson(b["k"], b["n"], z)
    d = pa - pb
    return d, d - float(np.sqrt((pa - la) ** 2 + (ub - pb) ** 2)), d + float(np.sqrt((ua - pa) ** 2 + (pb - lb) ** 2))


# 评审模型的列在输出里的名字；其他列照原名列出。
JUDGE_LABELS = {"judge_1": "评审模型", "judge_2": "评审模型第二次", "judge_b_1": "较弱的评审模型", "judge_b_2": "较弱的第二次"}


def research_cut(ds: dataset.Dataset, cut: float = 3.0, level: float = 0.95, seed: int = 0, reps: int = 2000,
                 judges: tuple[str, ...] = ("judge_1",)) -> dict:
    """第 41 章：把 1–5 分在 cut 处切成成功与失败，以一名专家为参考，比较评审模型（judges 里的每一列）与另一名
    专家的假阳性率和假阴性率，逐系统与合计。另一名专家是与参考同等的评分者，给出“一个合格的人会错多少”的参照
    （He 等人的做法：同一个参考下，把评审模型与留出的人比较）。两名专家轮流作参考。每张表后面列出每两个系统
    假阳性率之差及其 Newcombe 区间。返回值：(参考, 系统, 评分者) 对应两个错误率；(参考, 系统, 系统, 评分者)
    对应前一个系统减后一个系统的假阳性率之差。"""
    t = ds.trials
    if not judges:
        dataset.fail("--judge 至少要给一列。")
    for c in judges:
        if c not in t or c in ("expert_1", "expert_2"):
            dataset.fail(f"{ds.path} 的 trials.csv 里没有评审模型的列 {c}；可用的有 "
                         f"{'、'.join(k for k in t if k.startswith('judge'))}。")
    keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
    for c in judges:
        keep &= ~np.isnan(t[c])
    e1, e2 = t["expert_1"][keep] >= cut, t["expert_2"][keep] >= cut
    js = [(JUDGE_LABELS.get(c, c), t[c][keep] >= cut) for c in judges]
    sysv, task = t["system"][keep], t["task"][keep]
    # 每个格子用自己的随机数流，增减 --judge 的列不改变其他行的区间。
    cell_rng = lambda *key: np.random.default_rng([seed, zlib.crc32("|".join(key).encode())])
    print(f"{ds.name}：以一名专家为参考的错误率（{ds.data_label}；主设计，不计基础设施失败；{len(e1)} 份报告；"
          f"{cut:g} 分及以上为成功；评审模型的列：{'、'.join(judges)}）")
    print(f"  合计一行：比例按全部报告合并计算，区间对任务做自助法（{reps} 次）。逐系统：Wilson 区间，它把同一任务的")
    print("  几份报告当作彼此独立，偏窄。命中数或未命中数不超过 2 时都改用精确区间，标 *。")
    fmt = lambda r: (f"{r['rate']:.1%}（{r['k']}/{r['n']}）  {r['lo']:.1%} 到 {r['hi']:.1%}{' *' if r['exact'] else ''}"
                     if r["n"] else "—")
    out: dict = {}
    for ref_name, ref, peer_name, peer in [("专家 1", e1, "专家 2", e2), ("专家 2", e2, "专家 1", e1)]:
        print()
        print(f"参考：{ref_name}。")
        rows = []
        for s in ["合计"] + dataset.system_names(ds):
            m = np.ones(len(ref), bool) if s == "合计" else sysv == s
            for gname, gv in js + [(peer_name, peer)]:
                if s == "合计":
                    fp = pooled_rate(gv, ~ref, task, reps, cell_rng(ref_name, gname, "fp"), level)
                    fn = pooled_rate(~gv, ref, task, reps, cell_rng(ref_name, gname, "fn"), level)
                else:
                    fp, fn = simple_rate(gv[m], ~ref[m], level), simple_rate(~gv[m], ref[m], level)
                rows.append([s, gname, f"{int(m.sum())}", f"{int(ref[m].sum())}", fmt(fp), fmt(fn)])
                out[(ref_name, s, gname)] = {"fpr": fp, "fnr": fn}
        dataset.print_table(["被测系统", "评分者", "报告数", "参考判为成功", "假阳性率", "假阴性率"], rows)
        # 系统之间假阳性率之差：系统按参考判为成功的比例从低到高排，差为后者减前者。
        names = sorted(dataset.system_names(ds), key=lambda x: ref[sysv == x].mean())
        graders = [g for g, _ in js] + [peer_name]
        drows = []
        for i in range(len(names)):
            for j in range(i + 1, len(names)):
                hi_s, lo_s = names[j], names[i]
                cells = []
                for g in graders:
                    a, b = out[(ref_name, hi_s, g)]["fpr"], out[(ref_name, lo_s, g)]["fpr"]
                    if a["n"] and b["n"]:
                        d, lo, hi = newcombe_diff(a, b, level)
                        cells.append(f"{d * 100:+.1f}（{lo * 100:+.1f} 到 {hi * 100:+.1f}）")
                        out[(ref_name, hi_s, lo_s, g)] = {"diff": d, "lo": lo, "hi": hi}
                    else:
                        cells.append("—")
                drows.append([f"{hi_s} − {lo_s}"] + cells)
        print("  假阳性率之差（百分点）：系统按参考判为成功的比例从低到高排列，差为后者减前者；Newcombe 区间，两端各用")
        print("  Wilson 区间（第 10、17 章），同样把同一任务的几份报告当作彼此独立。")
        dataset.print_table(["两个系统"] + graders, drows)
    print()
    print("  另一名专家的错误随两人的宽严差别而定。每个系统只有几十份报告，逐系统的区间宽几十个百分点：")
    print("  错误率随被测系统强弱的变化，只有相差几十个百分点时才看得出来。差值表一次比较很多对系统，即使每个区间")
    print("  都准，也会有个别区间碰巧不含真实的差。")
    if ds.companion and any(c.startswith("judge_b") for c in judges):
        print("  较弱的评审模型（judge_b）在被测系统的能力超过它的水平以后变得宽松；评审模型（judge_1）对每个系统")
        print("  宽松的程度相同（生成方式见 data/README.md）。")
    return out


# 每种用法用到哪些选项（argparse 的 dest）。给了用不上的选项时，脚本说明它们用在哪里并退出，不默默忽略。
MODES = {
    ("travel", "regrade"): ("travel 的 --regrade-fix（修正评分器后重评）", {"regrade_fix", "level"}),
    ("travel", "route"): ("travel 的 --route（两次评分不一致的交人工复核）", {"route", "calibration", "level", "seed", "exclude"}),
    ("travel", "calibrate"): ("travel 的校正（用校准样本估计错误率，再校正成功率）",
                              {"calibration", "level", "seed", "by_system", "exclude"}),
    ("research", "cut"): ("research 的 --cut（以一名专家为参考的错误率）", {"cut", "level", "seed", "judge"}),
    ("research", "route"): ("research 的 --route（交专家还是校正）", {"route"}),
    ("research", "agreement"): ("research 的一致性（不带选项）", set()),
}
OPTIONS = {  # dest: (选项, 用在哪里)
    "calibration": ("--calibration", "travel 的校正与 --route"),
    "by_system": ("--by-system", "travel 的校正（不带 --route）"),
    "exclude": ("--exclude", "travel 的校正与 --route"),
    "route": ("--route", "travel 与 research，不与 --regrade-fix、--cut 同用"),
    "regrade_fix": ("--regrade-fix", "travel"),
    "cut": ("--cut", "research"),
    "judge": ("--judge", "research 的 --cut"),
    "level": ("--level", "travel 的校正、--route、--regrade-fix 与 research 的 --cut"),
    "seed": ("--seed", "travel 的校正、--route 与 research 的 --cut"),
}
COLUMNS = {
    ("travel", "regrade"): ("success",),
    ("travel", "route"): ("success", "judge_1", "judge_2"),
    ("travel", "calibrate"): ("success", "judge_1", "judge_2"),
    ("research", "cut"): ("expert_1", "expert_2"),
    ("research", "route"): ("expert_1", "expert_2", "judge_1", "judge_2"),
    ("research", "agreement"): ("expert_1", "expert_2", "judge_1", "judge_2"),
}


def mode_of(ds: dataset.Dataset, a: argparse.Namespace) -> tuple[str, str]:
    """这次运行是哪一种用法；没有评分列的项目以中文说明退出。"""
    if ds.project == "travel":
        return ("travel", "regrade" if a.regrade_fix is not None else "route" if a.route else "calibrate")
    if ds.project == "research":
        return ("research", "cut" if a.cut is not None else "route" if a.route else "agreement")
    dataset.fail(f"这个项目（{ds.name}）的结果由程序或仿真器判定，数据里没有评审模型或专家的评分列"
                 "（judge_1、expert_1 这样的列），judges.py 没有可以比较的评分。它适用于 data/travel"
                 "（评审模型对照程序判定）与 data/research（两名专家与评审模型的 1 到 5 分）。")
    raise AssertionError  # dataset.fail 已经退出


def check_options(ds: dataset.Dataset, a: argparse.Namespace, mode: tuple[str, str]) -> None:
    """给了这种用法用不上的选项，或数据缺少要用的列时，以中文说明退出（退出码 2）。"""
    desc, used = MODES[mode]
    # An option counts as given unless it is None or an unset flag; 0 is a value (--seed 0).
    extra = [d for d in OPTIONS if d not in used and getattr(a, d) is not None and getattr(a, d) is not False]
    if extra:
        msg = (f"{'、'.join(OPTIONS[d][0] for d in extra)} 在这次运行里用不上：这次是 {desc}。"
               + "；".join(f"{OPTIONS[d][0]} 只用于 {OPTIONS[d][1]}" for d in extra) + "。")
        if mode[0] == "research" and {"calibration", "by_system", "exclude"} & set(extra):
            msg += ("开放式研究的评分是 1 到 5 分：按第 11 章用校准样本估计两个错误率、再校正成功率，先要把评审模型的分数"
                    "切成成败；这样做要花多少标注，--route 已经算出（第 23 章）。以一名专家为参考的错误率见 --cut 3"
                    "（第 41 章），一致性看不带选项的输出。")
        dataset.fail(msg)
    missing = [c for c in COLUMNS[mode] if c not in ds.trials]
    if missing:
        dataset.fail(f"{ds.path} 的 trials.csv 缺少 {'、'.join(missing)} 这几列，{desc}要用到。")


def parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description="评分器的一致性、误差与校正（第 11、12 章）；交人工复核与重评（第 23 章）。")
    ap.add_argument("project", help="项目目录：data/travel 或 data/research")
    ap.add_argument("--calibration", type=int, default=None, help="校准样本的试验数，由人标注（travel，默认 100）")
    ap.add_argument("--level", type=float, default=None, help="区间的置信水平（默认 0.95）")
    ap.add_argument("--seed", type=int, default=None, help="抽校准样本与自助法的随机种子（默认 0）")
    ap.add_argument("--by-system", action="store_true", help="每个被测系统各抽一份校准样本、各自校正（travel）")
    ap.add_argument("--exclude", default=None, help="不计入的任务，逗号分隔，例如已确认有缺陷的任务（travel）")
    ap.add_argument("--route", action="store_true", help="travel：两次评分不一致的试验交人工复核，其余校正后合并；"
                    "research：评审分数在切分点附近的报告交专家，与校正比较要多少标注（第 23 章）")
    ap.add_argument("--regrade-fix", default=None, help="这些任务的成功条件写反了：修正后重评并比较前后（travel，第 23 章）")
    ap.add_argument("--cut", type=float, default=None, help="research：在这个分数切成成功与失败，以一名专家为参考，"
                    "列出评审模型与另一名专家的假阳性率、假阴性率（第 41 章）")
    ap.add_argument("--judge", default=None, help="research 的 --cut：评审模型的列，逗号分隔，"
                    "例如 judge_1,judge_b_1（默认 judge_1）")
    return ap


def main(argv: list[str]) -> None:
    a = parser().parse_args(argv)
    ds = dataset.load(a.project)
    mode = mode_of(ds, a)
    check_options(ds, a, mode)
    n_cal = 100 if a.calibration is None else a.calibration
    level = 0.95 if a.level is None else a.level
    seed = 0 if a.seed is None else a.seed
    exclude = tuple(x.strip() for x in (a.exclude or "").split(",") if x.strip())
    if mode == ("travel", "regrade"):
        fix = tuple(x.strip() for x in a.regrade_fix.split(",") if x.strip())
        if not fix:
            dataset.fail("--regrade-fix 要给至少一个任务，例如 T60。")
        regrade(ds, fix, level)
    elif mode == ("travel", "route"):
        route(ds, n_cal, level, seed, exclude=exclude)
    elif mode == ("travel", "calibrate"):
        travel(ds, n_cal, level, seed, by_system=a.by_system, exclude=exclude)
    elif mode == ("research", "cut"):
        research_cut(ds, a.cut, level, seed, judges=tuple(x.strip() for x in (a.judge or "judge_1").split(",") if x.strip()))
    elif mode == ("research", "route"):
        research_route(ds)
    else:
        research(ds)


if __name__ == "__main__":
    main(sys.argv[1:])
