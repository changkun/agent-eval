"""检验：这些估计方法能否从模拟数据中找回生成模型的真实参数。

数据是按 data/<项目>/truth.json 中的参数生成的，所以可以拿估计去对照真值。分析脚本
本身从不读取 truth.json；只有这个检验读它。

区间是概率性的：95% 区间在 20 次中约有 1 次不覆盖真值。所以检验数的是“覆盖了多少
个”，而不是要求每一个都覆盖；阈值按区间的名义水平留出余地。

运行：
  python3 code/stats/test_recovery.py              # 从仓库根目录
  python3 -m unittest discover -s code/stats -p 'test_*.py' -v
"""

from __future__ import annotations

import json
import math
import os
import sys
import unittest

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import allocation  # noqa: E402
import budget  # noqa: E402
import compare  # noqa: E402
import coverage  # noqa: E402
import glmm  # noqa: E402
import dataset  # noqa: E402
import dist  # noqa: E402
import intervals  # noqa: E402
import items  # noqa: E402
import judges  # noqa: E402
import metrics  # noqa: E402
import reruns  # noqa: E402
import transcripts  # noqa: E402
import variance  # noqa: E402

DATA = os.path.join(os.path.dirname(os.path.dirname(HERE)), "data")
BINARY = ["coding", "travel", "robot"]


def load(project: str) -> tuple[dataset.Dataset, dict]:
    ds = dataset.load(os.path.join(DATA, project))
    with open(os.path.join(DATA, project, "truth.json"), encoding="utf-8") as f:
        return ds, json.load(f)


def spearman(x, y) -> float:
    return items.spearman(np.asarray(x, float), np.asarray(y, float))


class Intervals(unittest.TestCase):
    """第 14 章：以任务为单位的区间覆盖每个系统的真实成功率。"""

    def test_binary_rates(self):
        covered = total = 0
        for p in BINARY:
            ds, tr = load(p)
            y = dataset.outcome(ds).astype(float)
            mask = dataset.main_block(ds) & ~dataset.infra(ds)
            for s in dataset.system_names(ds):
                _, means, _ = dataset.per_task(ds, s, y, mask)
                for lo, hi in (intervals.t_interval(means), intervals.bootstrap(means)):
                    total += 1
                    covered += lo <= tr["systems"][s]["rate_population"] <= hi
        self.assertGreaterEqual(covered / total, 0.85, f"{covered}/{total} 个区间覆盖真值")

    def test_continuous_means(self):
        covered = total = 0
        for p, key in (("operations", "expected_final"), ("research", "expert_mean")):
            ds, tr = load(p)
            y = dataset.outcome(ds).astype(float)
            mask = dataset.main_block(ds) & ~dataset.infra(ds)
            for s in dataset.system_names(ds):
                _, means, _ = dataset.per_task(ds, s, y, mask)
                lo, hi = intervals.t_interval(means)
                total += 1
                covered += lo <= tr["systems"][s][key] <= hi
        self.assertGreaterEqual(covered, total - 1, f"{covered}/{total} 个区间覆盖真值")

    def test_task_count_intervals(self):
        """以任务数为样本量的 Wilson 区间在每个任务做 5 次试验时偏宽（覆盖率远高于 95%），
        有效任务数版本接近名义水平，把试验当独立样本的区间偏窄；每个任务只做 1 次试验时，
        有效任务数就是任务数。模拟 2000 次，覆盖率的蒙特卡洛误差约 ±1 个百分点。"""
        _, rates = coverage.truth_rates(os.path.join(DATA, "coding"))
        res = coverage.simulate(rates["M1-H1"], 60, 5, reps=2000, seed=3)["methods"]
        self.assertGreater(res["wilson_n"][0], 0.975)
        self.assertGreater(res["wilson_n"][1], 1.2 * res["t"][1])
        self.assertTrue(0.925 <= res["wilson_eff"][0] <= 0.975, res["wilson_eff"])
        self.assertLess(res["pooled"][0], 0.85)
        x = np.array([1, 0, 1, 1, 0, 0, 1, 0, 1, 1], float)
        self.assertEqual(intervals.effective_n(x, 10), 10)
        ds, _ = load("coding")
        y = dataset.outcome(ds).astype(float)
        mask = dataset.main_block(ds) & ~dataset.infra(ds)
        _, means, n = dataset.per_task(ds, "M1-H1", y, mask)
        ne = intervals.effective_n(means, float(n.sum()))
        self.assertTrue(len(means) < ne < n.sum())

    def test_pooled_trials_too_narrow(self):
        """把全部试验当作独立样本的区间比以任务为单位的区间窄。"""
        ds, _ = load("coding")
        y = dataset.outcome(ds).astype(float)
        mask = dataset.main_block(ds) & ~dataset.infra(ds)
        _, means, n = dataset.per_task(ds, "M1-H1", y, mask)
        task_lo, task_hi = intervals.t_interval(means)
        pooled_lo, pooled_hi = intervals.wilson(float((means * n).sum() / n.sum()), float(n.sum()))
        self.assertLess(pooled_hi - pooled_lo, task_hi - task_lo)


    def test_infra_fail_counts_only_limit_kinds(self):
        """--infra fail 只把超时和内存不足记为失败；接口限流和仿真器出错两种算法里都不计。"""
        for p in ["coding", "travel", "robot", "operations", "research"]:
            ds, _ = load(p)
            lim, rer, inf = dataset.limit_like(ds), dataset.rerun_only(ds), dataset.infra(ds)
            self.assertTrue(np.array_equal(lim | rer, inf))
            self.assertFalse((lim & rer).any())
        import contextlib
        import io

        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            intervals.main([os.path.join(DATA, "coding"), "--system", "M1-H1", "--infra", "fail"])
        out = buf.getvalue()
        self.assertIn("72 次超时或内存不足记为失败，不计 24 次接口限流或仿真器出错", out)
        self.assertIn("成功率 0.623", out)


class Budget(unittest.TestCase):
    """第 9 章：tokens_to_success 只在成功的试验上有值，且不超过整次试验的 token 数。"""

    def test_tokens_to_success(self):
        for p in ["coding", "travel", "operations", "research", "robot"]:
            ds, _ = load(p)
            t = ds.trials
            if p == "research":
                m = (t["expert_1"] + t["expert_2"]) / 2
                ok = ~np.isnan(m) & (m >= 3)
            else:
                ok = t["beat_baseline" if p == "operations" else "success"] == 1
            tts = t["tokens_to_success"]
            self.assertTrue(np.array_equal(~np.isnan(tts), ok), p)
            self.assertTrue(np.all(tts[ok] <= t["tokens_in"][ok] + t["tokens_out"][ok]), p)
            # 预算越低，成功越少：最低预算下的成功率不高于不设预算时的成功率。
            low = np.percentile(t["tokens_in"], 25)
            self.assertLessEqual(float((ok & (tts <= low)).mean()), float(ok.mean()), p)

    def test_reader_data(self):
        # 读者按 data/README.md 的格式整理的自己的数据：目录不在 data/ 下，infra_error 一个都
        # 没有（整列为空）。budget.py 要照常算出曲线与配对差，并且不把它称为模拟数据。
        import contextlib
        import io
        import tempfile
        self.assertTrue(load("coding")[0].companion)
        rows = ["system,resource,task,trial,success,infra_error,tokens_in,tokens_out,tokens_to_success"]
        for s, shift in (("A", 0), ("B", 60000)):
            for t in range(1, 4):
                for k in (1, 2):
                    ok = (t + k + (s == "B")) % 3 != 0
                    tts = 80000 * t + 40000 * k + shift
                    rows.append(f"{s},standard,t{t},{k},{int(ok)},,{tts + 50000},3000,{tts if ok else ''}")
        with tempfile.TemporaryDirectory() as tmp:
            d = os.path.join(tmp, "coding")
            os.makedirs(d)
            with open(os.path.join(d, "trials.csv"), "w") as f:
                f.write("\n".join(rows) + "\n")
            with open(os.path.join(d, "tasks.csv"), "w") as f:
                f.write("task\nt1\nt2\nt3\n")
            with open(os.path.join(d, "systems.csv"), "w") as f:
                f.write("system\nA\nB\n")
            ds = dataset.load(d)
            self.assertFalse(ds.companion)
            self.assertFalse(dataset.infra(ds).any())
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                budget.main([d, "--a", "A", "--b", "B", "--budgets", "1e5,3e5,1e6,inf"])
            out = buf.getvalue()
            self.assertIn("读者数据", out)
            self.assertNotIn("模拟数据", out)
            self.assertNotIn("nan", out)

    def test_budget_curves(self):
        # budget.py：曲线随预算不减；不设上限时等于主结果的成功率，区间多数覆盖真值；
        # 每次成功的 token 最低的预算，不高于任何一档预算下的值。
        covered = total = 0
        for p in BINARY:
            ds, tr = load(p)
            at, tot = budget.trial_columns(ds, "tokens")
            mask = budget.mask_of(ds, False)
            grid = budget.default_budgets(at, tot, mask)
            y = dataset.outcome(ds).astype(float)
            for s in dataset.system_names(ds):
                c = budget.curve(ds, s, at, tot, mask, grid)
                rates = [r["rate"] for r in c]
                self.assertTrue(all(b >= a - 1e-12 for a, b in zip(rates, rates[1:])), (p, s))
                _, means, _ = dataset.per_task(ds, s, y, mask)
                self.assertAlmostEqual(rates[-1], float(means.mean()), places=12, msg=(p, s))
                true = tr["systems"][s]["rate_agent"]
                covered += c[-1]["lo"] <= true <= c[-1]["hi"]
                total += 1
                best = budget.cheapest(ds, s, at, tot, mask)
                if best is not None:
                    finite = [r["per_success"] for r in c if not np.isnan(r["per_success"])]
                    self.assertLessEqual(best["per_success"], min(finite) + 1e-6, (p, s))
        self.assertGreaterEqual(covered / total, 0.8)


class Allocation(unittest.TestCase):
    """第 15 章：任务间方差与单次试验方差落在各自标准误的范围内。"""

    def test_components(self):
        ok = total = 0
        for p, level in (("coding", "standard"), ("travel", "U1"), ("robot", "nominal")):
            ds, tr = load(p)
            y = dataset.outcome(ds).astype(float)
            mask = dataset.main_block(ds) & ~dataset.infra(ds)
            for s in dataset.system_names(ds):
                c = allocation.components([y[mask & (ds.trials["system"] == s) & (ds.trials["task"] == t)] for t in dataset.task_names(ds)])
                pt = np.array(tr["p"][level][s])
                for est, se, true in ((c["s2_task"], c["se_task"], pt.var(ddof=1)), (c["s2_trial"], c["se_trial"], float((pt * (1 - pt)).mean()))):
                    total += 1
                    ok += abs(est - true) <= 2 * se
        self.assertGreaterEqual(ok / total, 0.85, f"{ok}/{total} 个方差分量在 2 个标准误之内")

    def test_bootstrap_se_calibrated(self):
        # 从编码项目 M1-H1 的真实成功概率中有放回地抽任务、再模拟试验：自助法给出的标准误
        # 与两个方差分量在重复模拟中的实际标准差相差不到三成。
        _, tr = load("coding")
        p0 = np.array(tr["p"]["standard"]["M1-H1"])
        rng = np.random.default_rng(7)
        est, se = [], []
        for r in range(200):
            p = p0[rng.integers(0, len(p0), len(p0))]
            y = (rng.random((len(p), 5)) < p[:, None]).astype(float)
            c = allocation.components(list(y))
            b = allocation.bootstrap_components(list(y), reps=200, seed=r)
            est.append((c["s2_task"], c["s2_trial"]))
            se.append((b["se_s2_task"], b["se_s2_trial"]))
        sd, mean_se = np.std(est, axis=0, ddof=1), np.mean(se, axis=0)
        for name, a, b in zip(("任务间", "单次试验"), mean_se, sd):
            self.assertLess(abs(a / b - 1), 0.3, f"{name}方差：自助法标准误 {a:.4f}，实际标准差 {b:.4f}")

    def test_bootstrap_matches_components(self):
        # 向量化的估计与 components() 在不等的试验次数下给出同一个数。
        rng = np.random.default_rng(3)
        groups = [rng.random(int(rng.integers(1, 6))) for _ in range(25)]
        m, s, ss = allocation._task_stats(groups)
        t, w = allocation._anova(m, s, ss)
        c = allocation.components(groups)
        self.assertAlmostEqual(float(t), c["s2_task"], places=10)
        self.assertAlmostEqual(float(w), c["s2_trial"], places=10)

    def test_best_allocation_exhaustive(self):
        for s2t, s2w, cost, budget in ((0.079, 0.153, 10, 900), (0.02, 0.2, 3, 400), (0.15, 0.08, 0, 300), (0.05, 0.19, 40, 2000)):
            best = allocation.best_allocation(s2t, s2w, cost, budget)
            brute = min(((allocation.width(budget // (cost + k), k, s2t, s2w), k) for k in range(1, budget)
                         if budget // (cost + k) >= 2))
            self.assertEqual(best["k"], brute[1])
            self.assertAlmostEqual(best["width"], brute[0], places=12)
        # 任务不要额外成本时，每个任务 1 次最好。
        self.assertEqual(allocation.best_allocation(0.079, 0.153, 0, 300)["k"], 1)

    def test_halving_condition(self):
        for s2t, s2w, n, k in ((0.079, 0.153, 60, 5), (0.01, 0.2, 40, 1), (0.02, 0.23, 30, 3), (0.004, 0.24, 50, 3)):
            h = allocation.halving(n, k, s2t, s2w)
            rho = s2t / (s2t + s2w)
            self.assertEqual(h["trials"] is None, rho >= 1 / (3 * k + 1))
            if h["trials"] is not None:
                self.assertLessEqual(allocation.width(n, h["trials"], s2t, s2w), h["target"] + 1e-12)
                self.assertGreater(allocation.width(n, h["trials"] - 1, s2t, s2w), h["target"])

    def test_equal_mean_squares_give_zero(self):
        # 20 个任务各 3 次、只有一次失败：两个均方恰好相等，任务间方差必须是 0，而不是 1e-18
        for pos in range(20):
            groups = [np.ones(3) for _ in range(20)]
            groups[pos] = np.array([1.0, 1.0, 0.0])
            self.assertEqual(allocation.components(groups)["s2_task"], 0.0)
            b = allocation.bootstrap_components(groups, 50, seed=pos)
            self.assertGreaterEqual(float(np.min(b["draws"]["s2_task"])), 0.0)
            self.assertNotIn(True, [0 < v < 1e-12 for v in b["draws"]["s2_task"]])

    def test_beta_binomial_recovers(self):
        rng = np.random.default_rng(11)
        a, b, k = 1.2, 0.8, 5
        p = rng.beta(a, b, 400)
        x = rng.binomial(k, p)
        f = allocation.beta_binomial_fit(x, np.full(400, k))
        self.assertLess(abs(f["rho"] - 1 / (a + b + 1)), 0.06, f"rho {f['rho']:.3f}")
        self.assertLess(abs(f["mean"] - a / (a + b)), 0.04)
        self.assertLess(f["p"], 1e-6)
        self.assertAlmostEqual(allocation.beta_binomial_pmf(k, f["alpha"], f["beta"]).sum(), 1.0, places=10)
        # 所有任务同一个成功概率时，过度分散检验多半不显著。
        hits = sum(allocation.beta_binomial_fit(rng.binomial(k, 0.6, 60), np.full(60, k))["p"] < 0.05 for _ in range(100))
        self.assertLess(hits, 12)

    def test_cluster_design_effect(self):
        # 200 组、每组 5 个任务，组效应占任务间方差的一半：设计效应约为 1 + 4 × 组内相关。
        rng = np.random.default_rng(5)
        G, m = 200, 5
        cl = np.repeat(np.arange(G), m)
        deffs, flat = [], []
        for _ in range(50):
            y = rng.normal(0, 1, G)[cl] + rng.normal(0, 1, G * m)
            iid, cse = allocation.clustered_se(y, cl)
            deffs.append((cse / iid) ** 2)
            iid, cse = allocation.clustered_se(rng.normal(0, 1, G * m), cl)
            flat.append((cse / iid) ** 2)
        self.assertLess(abs(np.mean(deffs) - 3.0), 0.3)
        self.assertLess(abs(np.mean(flat) - 1.0), 0.1)


class Comparison(unittest.TestCase):
    """第 17 章：配对区间覆盖改进版本的真实增益；配对比不配对的标准误小。"""

    def test_gain(self):
        covered = []
        for p, key in (("coding", "gain_agent"), ("travel", "gain_agent"), ("robot", "gain_agent"),
                       ("operations", "gain_expected_final"), ("research", "gain_expert_mean")):
            ds, tr = load(p)
            _, M = compare.task_means(ds, [ds.info["base"], ds.info["improved"]])
            r = compare.paired(M[:, 0], M[:, 1])
            covered.append(r["ci"][0] <= tr["improved"][key] <= r["ci"][1])
            self.assertLess(r["se"], r["se_unpaired"], p)
        self.assertGreaterEqual(sum(covered), 4, f"覆盖情况 {covered}")

    def test_adjustment_order(self):
        p = np.array([0.001, 0.01, 0.02, 0.04, 0.3])
        adj = compare.adjust(p)
        self.assertTrue(np.all(adj["bh"] <= adj["holm"] + 1e-12))
        self.assertTrue(np.all(adj["holm"] <= adj["bonferroni"] + 1e-12))
        self.assertAlmostEqual(float(adj["holm"][0]), 0.005)


class Variance(unittest.TestCase):
    """第 16 章：方差分量、缺失试验的修正、区间与决策研究。"""

    def test_components(self):
        """方差分量落在 2 个标准误之内（真值来自生成模型的真实格概率，只看 agent）。"""
        ok = total = 0
        for p in BINARY:
            ds, tr = load(p)
            designs = [("system", "system_task")]
            if p != "robot":
                designs.append(("model", "model_harness_task"))
            for which, key in designs:
                g = variance.design(ds, which).g()
                truth = tr["variance"][key]["components"]
                for k, v in g["est"].items():
                    tk = "trial" if "trial" in k.split(":") else k
                    total += 1
                    # 分量接近 0 时 Searle 的近似标准误偏小，另留 0.001 的绝对余量。
                    ok += abs(v - truth[tk]) <= 2 * g["se"][k] + 1e-3
        self.assertGreaterEqual(ok / total, 0.85, f"{ok}/{total} 个分量在 2 个标准误之内")

    def test_missing_trials_unbiased(self):
        """按数据中中断的试验的位置去掉试验，再从真实格概率重抽试验：修正后的估计平均
        起来接近真值（各格方差相等时无偏；在这些位置上偏大约 4%，在容差之内）；只补不改
        时系统×任务分量偏大约三成。"""
        rng = np.random.default_rng(7)
        ds, tr = load("coding")
        base = [s for s in dataset.system_names(ds) if s != ds.info["improved"]]
        P = np.array([tr["p"]["standard"][s] for s in base])
        d = variance.design(ds, "system")
        y = np.where(dataset.infra(ds), np.nan, 1.0)
        M, _ = dataset.array_of(ds, y, dataset.main_block(ds) & np.isin(ds.trials["system"], base), ["system", "task"])
        miss = np.isnan(M)
        truth = tr["variance"]["system_task"]["components"]
        fixed, naive = [], []
        for _ in range(150):
            Y = (rng.random(P.shape + (5,)) < P[..., None]).astype(float)
            Y[miss] = np.nan
            counts = variance.observed(Y, 2).ravel()
            Yf = variance.fill(Y, 2)
            g = variance.g_study(Yf, d.names, d.nested, counts)
            fixed.append(g["est"]["system:task"])
            naive.append(variance.g_study(Yf, d.names, d.nested)["est"]["system:task"])
        se = np.std(fixed) / np.sqrt(len(fixed))
        self.assertLess(abs(np.mean(fixed) - truth["system:task"]), 4 * se + 2e-4)
        self.assertGreater(np.mean(naive), truth["system:task"] * 1.15)

    def test_judge_repeat_is_half_disagreement(self):
        """二元评分的重复分量恰好是两次评分不一致的比例的一半。"""
        ds, _ = load("travel")
        g = variance.design(ds, "judge").g()
        t = ds.trials
        base = [s for s in dataset.system_names(ds) if s != ds.info["improved"]]
        keep = dataset.main_block(ds) & ~dataset.infra(ds) & np.isin(t["system"], base)
        dis = float(np.mean(t["judge_1"][keep] != t["judge_2"][keep]))
        self.assertAlmostEqual(g["est"]["system:task:trial:rep"], dis / 2, places=10)

    def test_interval_coverage(self):
        """广义置信区间在正态随机效应模型下的覆盖率接近 95%。"""
        rng = np.random.default_rng(11)
        comps = {"system": 0.01, "task": 0.08, "system:task": 0.013, "system:task:trial": 0.15}
        names, nested = ["system", "task", "trial"], {"trial": ("system", "task")}
        hits, total = 0, 0
        for r in range(120):
            Y = rng.normal(0, np.sqrt(comps["system"]), (6, 1, 1)) + rng.normal(0, np.sqrt(comps["task"]), (1, 40, 1)) \
                + rng.normal(0, np.sqrt(comps["system:task"]), (6, 40, 1)) + rng.normal(0, np.sqrt(comps["system:task:trial"]), (6, 40, 4))
            ci = variance.gci(variance.g_study(Y, names, nested), draws=800, seed=r)
            for k, v in comps.items():
                hits += ci[k][0] <= v <= ci[k][1]
                total += 1
        self.assertGreater(hits / total, 0.9)

    def test_fixed_harness(self):
        """harness 固定时，对模型排名的概化系数接近对系统排名的；harness 随机时低得多。"""
        ds, _ = load("coding")
        gm = variance.design(ds, "model").g()
        gs = variance.design(ds, "system").g()
        rand, _, _, _ = variance.coefficients(gm, "model")
        fix, _, _, _ = variance.coefficients(gm, "model", fixed=("harness",))
        sys_, _, _, _ = variance.coefficients(gs, "system")
        self.assertLess(rand, 0.3)
        self.assertLess(abs(fix - sys_), 0.05)

    def test_one_system(self):
        """只有一个系统时，系统这一维去掉；条件之差与直接逐任务计算一致。"""
        ds, _ = load("coding")

        class A:
            systems, first, max_trials = "M1-H1", 20, None
        d = variance.design(ds, "resource", False, A)
        self.assertEqual(d.names, ["task", "resource", "trial"])
        self.assertIsNone(d.obj)
        d.g()
        r = variance.condition_diff(ds, "resource", ["M1-H1"], 20, False)[0]
        t = ds.trials
        tasks = sorted(set(t["task"][t["resource"] == "loose"]))[:20]
        diffs = []
        for tk in tasks:
            m = (t["system"] == "M1-H1") & (t["task"] == tk) & (t["trial"] <= 3) & (t["infra_error"] == "")
            diffs.append(t["success"][m & (t["resource"] == "loose")].mean() - t["success"][m & (t["resource"] == "standard")].mean())
        self.assertAlmostEqual(r["mean"], float(np.mean(diffs)), places=10)

    def test_crossed_example(self):
        """一个已知答案的小例子：只有任务效应时，任务分量等于任务效应的方差。"""
        rng = np.random.default_rng(1)
        task = rng.normal(0, 1, 400)
        Y = task[None, :, None] + rng.normal(0, 0.5, (5, 400, 6))
        g = variance.g_study(Y, ["system", "task", "trial"], {"trial": ("system", "task")})
        self.assertAlmostEqual(g["est"]["task"], task.var(ddof=1), delta=3 * g["se"]["task"])
        self.assertAlmostEqual(g["est"]["system:task:trial"], 0.25, delta=3 * g["se"]["system:task:trial"])

    def test_run_design_names_the_metric(self):
        """--design run 的标准差一句用项目自己的指标：成功率、专家评分或期末资金。"""
        import contextlib
        import io

        for project, system, word in [("coding", "M2-H1", "一次评估运行的成功率"),
                                      ("research", "M2-H1", "一次评估运行的两名专家评分的均值（各任务的平均）"),
                                      ("operations", "M2-H1", "一次评估运行的期末资金（各任务的平均）")]:
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                variance.main([os.path.join(DATA, project), "--design", "run", "--systems", system])
            out = buf.getvalue()
            self.assertIn(word, out)
            if project != "coding":
                self.assertNotIn("运行的成功率", out)

    def test_logit_mixed_model(self):
        """逻辑斯谛混合效应模型从模拟数据中找回系统与任务的方差（对数几率尺度）。"""
        rng = np.random.default_rng(3)
        S, T, K = 8, 80, 5
        th, b = rng.normal(0, 0.6, S), rng.normal(0, 1.5, T)
        de = rng.normal(0, 0.5, (S, T))
        p = 1 / (1 + np.exp(-(0.3 + th[:, None] + b[None, :] + de)))
        Y = (rng.random((S, T, K)) < p[..., None]).astype(float)
        sys_ = np.repeat(np.arange(S), T * K).astype(str)
        task = np.tile(np.repeat(np.arange(T), K), S).astype(str)
        r = glmm.fit(Y.ravel(), {"system": sys_, "task": task}, ["system", "task", "system:task"])
        self.assertLess(abs(r["var"]["system"] - th.var(ddof=1)), 2.5 * r["se"]["system"])
        self.assertLess(abs(r["var"]["task"] - b.var(ddof=1)), 2.5 * r["se"]["task"])
        # Laplace 近似在每格只有几次试验时低估交互分量，只要求它不为零、不过大。
        self.assertGreater(r["var"]["system:task"], 0.02)
        self.assertLess(r["var"]["system:task"], 0.5)


class Judges(unittest.TestCase):
    """评审模型的错误率与校正后的成功率。"""

    def test_travel_error_rates(self):
        ds, tr = load("travel")
        t = ds.trials
        keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isin(t["task"], list(tr["defects"]))
        ref, j = t["success"][keep], t["judge_1"][keep]
        fpr, fnr = judges.error_rates(j, ref)
        n0, n1 = (ref == 0).sum(), (ref == 1).sum()
        # 同一次试验的两次评分、同一任务的几次试验，评审误差彼此相关，所以允许偏离
        # 二项标准误的 4 倍。
        for est, true, n in ((fpr, tr["judge"]["fpr"], n0), (fnr, tr["judge"]["fnr"], n1)):
            self.assertLess(abs(est - true), 4 * np.sqrt(true * (1 - true) / n), f"估计 {est:.3f}，真值 {true}")

    def test_corrected_rate(self):
        ds, _ = load("travel")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.travel(ds, 200, 0.95, 0, reps=500)
        covered = [v["ci"][0] <= v["reference"] <= v["ci"][1] for v in out["systems"].values()]
        self.assertGreaterEqual(sum(covered), len(covered) - 1)

    def test_corrected_rate_by_system(self):
        ds, tr = load("travel")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.travel(ds, 200, 0.95, 0, reps=300, by_system=True, exclude=tuple(tr["defects"]))
        covered = [v["ci_delta"][0] <= v["reference"] <= v["ci_delta"][1] for v in out["systems"].values()]
        self.assertGreaterEqual(sum(covered), len(covered) - 1)

    def test_research_cut_rates(self):
        # 第 41 章的 --cut：合并比例与 error_rates 一致；计数不超过 2 时用精确区间；区间包含点估计。
        ds, _ = load("research")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.research_cut(ds, 3.0, reps=300)
        t = ds.trials
        keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
        ref, j = (t["expert_1"][keep] >= 3).astype(int), (t["judge_1"][keep] >= 3).astype(int)
        fpr, fnr = judges.error_rates(j, ref)
        r = out[("专家 1", "合计", "评审模型")]
        self.assertAlmostEqual(r["fpr"]["rate"], fpr)
        self.assertAlmostEqual(r["fnr"]["rate"], fnr)
        for key, v in out.items():
            if len(key) != 3:  # 系统之间的差值，在 test_newcombe_diff 里检查
                continue
            for e in (v["fpr"], v["fnr"]):
                self.assertLessEqual(e["lo"], e["rate"] + 1e-12)
                self.assertGreaterEqual(e["hi"], e["rate"] - 1e-12)
                self.assertEqual(e["exact"], e["k"] <= 2 or e["n"] - e["k"] <= 2)

    def test_research_cut_judge_columns(self):
        # --judge：任意评审模型的列；合计一行的区间不随所列的列变化；逐系统用 Wilson（计数不超过 2 时精确）；
        # 较弱的评审模型在生成时的真实假阳性率随被测系统的能力上升；没有的列报错。
        ds, truth = load("research")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            one = judges.research_cut(ds, 3.0, reps=300)
            two = judges.research_cut(ds, 3.0, reps=300, judges=("judge_1", "judge_b_1"))
        for key, v in one.items():
            self.assertEqual(v, two[key])
        t = ds.trials
        keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
        ref, jb = t["expert_1"][keep] >= 3, t["judge_b_1"][keep] >= 3
        fpr, fnr = judges.error_rates(jb.astype(int), ref.astype(int))
        r = two[("专家 1", "合计", "较弱的评审模型")]
        self.assertAlmostEqual(r["fpr"]["rate"], fpr)
        self.assertAlmostEqual(r["fnr"]["rate"], fnr)
        m = t["system"][keep] == "M2-H1"
        e = two[("专家 1", "M2-H1", "较弱的评审模型")]["fpr"]
        self.assertEqual((e["k"], e["n"]), (int((jb[m] & ~ref[m]).sum()), int((~ref[m]).sum())))
        if not e["exact"]:
            self.assertEqual((e["lo"], e["hi"]), judges.wilson(e["k"], e["n"], dist.norm_ppf(0.975)))
        sysb = truth["judge_b"]["systems"]
        by_theta = sorted(sysb, key=lambda s: truth["systems"][s]["theta"])
        self.assertLess(sysb[by_theta[0]]["judge_b_fpr"], sysb[by_theta[-1]]["judge_b_fpr"])
        with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()):
            judges.research_cut(ds, 3.0, judges=("judge_c_1",))

    def test_newcombe_diff(self):
        # Newcombe（1998）表 II 的两个例子，方法 10：56/70 − 48/80 与 9/10 − 3/10。
        d, lo, hi = judges.newcombe_diff({"k": 56, "n": 70}, {"k": 48, "n": 80})
        self.assertAlmostEqual(d, 0.2)
        self.assertAlmostEqual(lo, 0.0524, places=4)
        self.assertAlmostEqual(hi, 0.3339, places=4)
        _, lo, hi = judges.newcombe_diff({"k": 9, "n": 10}, {"k": 3, "n": 10})
        self.assertAlmostEqual(lo, 0.1705, places=4)
        self.assertAlmostEqual(hi, 0.8090, places=4)
        # 正文里已经印出的两个例子：第 10 章 8/58 − 1/61，区间 2.5 到 23.4；第 17 章 14/20 − 13/20，−22.6 到 +31.7。
        _, lo, hi = judges.newcombe_diff({"k": 8, "n": 58}, {"k": 1, "n": 61})
        self.assertEqual((round(lo * 100, 1), round(hi * 100, 1)), (2.5, 23.4))
        _, lo, hi = judges.newcombe_diff({"k": 14, "n": 20}, {"k": 13, "n": 20})
        self.assertEqual((round(lo * 100, 1), round(hi * 100, 1)), (-22.6, 31.7))
        # research_cut 的差值表与逐系统的计数一致：较弱的评审模型，M2-H1 减 M3-H1。
        ds, _ = load("research")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.research_cut(ds, 3.0, reps=50, judges=("judge_1", "judge_b_1"))
        a = out[("专家 1", "M2-H1", "较弱的评审模型")]["fpr"]
        b = out[("专家 1", "M3-H1", "较弱的评审模型")]["fpr"]
        r = out[("专家 1", "M2-H1", "M3-H1", "较弱的评审模型")]
        self.assertEqual((r["diff"], r["lo"], r["hi"]), judges.newcombe_diff(a, b))
        self.assertLess(r["lo"], r["diff"])
        self.assertLess(r["diff"], r["hi"])

    def test_delta_interval_coverage(self):
        # 已知真值的二元数据：测试集 n 次、校准样本 k 次，delta 法区间的覆盖率应接近 95%。
        rng = np.random.default_rng(1)
        p, fpr, fnr, n, k = 0.4, 0.1, 0.07, 400, 100
        hits = 0
        reps = 2000
        for _ in range(reps):
            z = rng.random(n) < p
            j = np.where(z, rng.random(n) >= fnr, rng.random(n) < fpr)
            zc = rng.random(k) < p
            jc = np.where(zc, rng.random(k) >= fnr, rng.random(k) < fpr)
            f, g = judges.error_rates(jc.astype(int), zc.astype(int))
            q = j.mean()
            _, lo, hi, _ = judges.rogan_gladen_delta(q, q * (1 - q) / n, f, g, int((~zc).sum()), int(zc.sum()))
            hits += lo <= p <= hi
        self.assertGreater(hits / reps, 0.92)
        self.assertLess(hits / reps, 0.99)

    def test_routed_interval_coverage(self):
        # 第 23 章的交人工复核：两次评分不一致的试验由人评，其余用校准样本校正。每次重抽任务
        # （任务的真实成功率来自一个分布），区间应以接近 95% 的比例覆盖任务总体的平均成功率。
        rng = np.random.default_rng(3)
        n_tasks, per, k, reps = 60, 5, 100, 1000
        a, b = 2.0, 2.5
        target = a / (a + b)
        task = np.repeat(np.arange(n_tasks), per)
        sysv = np.zeros(n_tasks * per, dtype=object)
        sysv[:] = "S"
        hits = 0
        for _ in range(reps):
            p = rng.beta(a, b, n_tasks)
            y = (rng.random(n_tasks * per) < p[task]).astype(int)
            hard = rng.random(len(y)) < 0.12
            # 容易的试验：两次评分相同，假阳性率 4%、假阴性率 3%；难的：两次独立，各错 45%。
            easy_wrong = np.where(y == 1, rng.random(len(y)) < 0.03, rng.random(len(y)) < 0.04)
            w1 = np.where(hard, rng.random(len(y)) < 0.45, easy_wrong)
            w2 = np.where(hard, rng.random(len(y)) < 0.45, easy_wrong)
            j1, j2 = np.where(w1, 1 - y, y), np.where(w2, 1 - y, y)
            routed = j1 != j2
            cal = rng.choice(np.flatnonzero(~routed), size=k, replace=False)
            out = judges.routed_rates(y, j1, routed, sysv, task, ["S"], cal)
            lo, hi = out["systems"]["S"]["ci"]
            hits += lo <= target <= hi
        self.assertGreater(hits / reps, 0.92)
        self.assertLess(hits / reps, 0.99)

    def test_routed_travel(self):
        ds, tr = load("travel")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.route(ds, 50, 0.95, 0, exclude=tuple(tr["defects"]))
        split, rt = out["split"], out["routed"]
        self.assertGreater(split.mean(), 0.05)
        self.assertLess(split.mean(), 0.2)
        covered = [v["ci"][0] <= v["reference"] <= v["ci"][1] for v in rt["systems"].values()]
        self.assertGreaterEqual(sum(covered), len(covered) - 1)
        # 没有校准样本时不校正：交人工复核的部分用人的标签，其余用评审模型的第一次评分。
        t = ds.trials
        keep = dataset.main_block(ds) & ~dataset.infra(ds) & ~np.isin(t["task"], list(tr["defects"]))
        ref, j1, sysv, task = t["success"][keep].astype(int), t["judge_1"][keep].astype(int), t["system"][keep], t["task"][keep]
        raw = judges.routed_rates(ref, j1, split, sysv, task, dataset.system_names(ds), np.array([], dtype=int))
        s = dataset.system_names(ds)[0]
        m = sysv == s
        mixed = np.where(split, ref, j1)
        expect = np.mean([mixed[m & (task == tk)].mean() for tk in sorted(set(task[m]))])
        self.assertAlmostEqual(raw["systems"][s]["estimate"], expect, places=12)

    def test_regrade_changes_only_fixed_task(self):
        ds, tr = load("travel")
        fixed = [k for k, v in tr["defects"].items() if v == "negative_discrimination"]
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.regrade(ds, tuple(fixed), 0.95)
        tasks = dataset.task_names(ds)
        changed = {tasks[i] for i in np.flatnonzero(np.abs(out["v2"] - out["v1"]).sum(1) > 0)}
        self.assertEqual(changed, set(fixed))
        # 修正写反的成功条件后，评审模型与新判定的一致应当远高于与旧判定的一致。
        t = ds.trials
        keep = dataset.main_block(ds) & ~dataset.infra(ds) & np.isin(t["task"], fixed)
        j, v1 = t["judge_1"][keep], t["success"][keep]
        self.assertGreater((j == 1 - v1).mean(), 0.8)

    def test_clopper_pearson(self):
        # 精确区间：与表值一致，并且在小样本时覆盖率不低于名义水平。
        lo, hi = judges.clopper_pearson(1, 27)
        self.assertAlmostEqual(lo, 0.000937, places=4)
        self.assertAlmostEqual(hi, 0.1897, places=3)
        self.assertEqual(judges.clopper_pearson(0, 10)[0], 0.0)
        from math import comb
        for p in (0.02, 0.1, 0.3):
            n = 20
            cover = sum(comb(n, k) * p ** k * (1 - p) ** (n - k)
                        for k in range(n + 1) if judges.clopper_pearson(k, n)[0] <= p <= judges.clopper_pearson(k, n)[1])
            self.assertGreaterEqual(cover, 0.95 - 1e-9)

    def test_research_route(self):
        # 研究项目：切分点两侧的两档交专家能送走大部分判错；这个评审模型要的校准标注多于全部报告，
        # 第 11 章那样的评审模型要的少于交专家的报告数。
        ds, _ = load("research")
        import contextlib
        import io
        with contextlib.redirect_stdout(io.StringIO()):
            out = judges.research_route(ds)
        near = out["bands"]["切分点两侧的两档"]
        self.assertGreater(near["caught"] / out["errors"], 0.7)
        self.assertGreater(out["k_needed"], 219)
        self.assertLess(out["k_ch11"], near["routed"])
        self.assertLess(out["k_left"], near["routed"])
        self.assertGreater(min(out["known_half"]), 1.96 * np.sqrt(out["VT"]))

    def test_dawid_skene_independent_raters(self):
        # 给定真实结果时彼此独立的三个评分者：Dawid-Skene 应找回各自的错误率。
        rng = np.random.default_rng(2)
        n, prev = 5000, 0.4
        fpr, fnr = np.array([0.05, 0.15, 0.25]), np.array([0.10, 0.05, 0.20])
        z = rng.random(n) < prev
        labels = np.where(z[:, None], rng.random((n, 3)) >= fnr, rng.random((n, 3)) < fpr).astype(float)
        labels[rng.random((n, 3)) < 0.1] = np.nan
        fit = judges.dawid_skene(labels)
        self.assertLess(abs(fit["prevalence"] - prev), 0.03)
        for est, true in zip(np.concatenate([fit["fpr"], fit["fnr"]]), np.concatenate([fpr, fnr])):
            self.assertLess(abs(est - true), 0.03)

    def test_kappa_and_alpha(self):
        x = np.array([1, 1, 0, 0, 1, 0, 1, 1])
        self.assertAlmostEqual(judges.cohen_kappa(x, x), 1.0)
        # Krippendorff's alpha 与 Cohen's kappa 在两个评分者、样本不小时接近。
        rng = np.random.default_rng(0)
        a = rng.integers(0, 2, 2000)
        b = np.where(rng.random(2000) < 0.8, a, rng.integers(0, 2, 2000))
        self.assertAlmostEqual(judges.cohen_kappa(a, b), judges.krippendorff_alpha(np.vstack([a, b])), delta=0.01)

    def test_research_experts(self):
        ds, tr = load("research")
        t = ds.trials
        keep = dataset.main_block(ds) & ~np.isnan(t["expert_1"]) & ~np.isnan(t["expert_2"])
        d = t["expert_2"][keep] - t["expert_1"][keep]
        true = np.mean([v["expert_2"] - v["expert_1"] for v in tr["systems"].values()])
        self.assertLess(abs(d.mean() - true), 3 * d.std(ddof=1) / np.sqrt(len(d)))


class Items(unittest.TestCase):
    """第 18 章：题目分析标出每一个有缺陷的题目，且难度与能力的排序与真值一致；
    2PL、链接与题目功能差异在已知真值的模拟里还原真值。"""

    def test_defects_flagged(self):
        missed = []
        for p in ["coding", "travel", "operations", "research", "robot"]:
            ds, tr = load(p)
            flags = items.flag(ds)["flags"]
            missed += [f"{p}:{t}" for t in tr["defects"] if t not in flags]
        self.assertEqual(missed, [], "没有被标出的缺陷题目")

    def test_infra_readings(self):
        # 记为失败的算法只把超时和内存不足算进分母、记 0；接口限流和仿真器出错两种算法都不计。
        ds, _ = load("coding")
        t = ds.trials
        main = dataset.main_block(ds)
        _, _, k0, n0 = items.result_matrix(ds)
        _, _, k1, n1 = items.result_matrix(ds, infra="fail")
        self.assertEqual(n0.sum(), (main & ~dataset.infra(ds)).sum())
        self.assertEqual(n1.sum(), (main & ~dataset.rerun_only(ds)).sum())
        self.assertEqual(n1.sum() - n0.sum(), (main & dataset.limit_like(ds)).sum())
        self.assertEqual(k1.sum(), k0.sum())

    def test_spearman_ties(self):
        # 相等的值取平均秩：x 的秩是 0, 1.5, 1.5, 3，与 y 的秩 0, 1, 2, 3 的相关可以手算。
        x, y = np.array([1.0, 2.0, 2.0, 3.0]), np.array([4.0, 5.0, 6.0, 7.0])
        rx = np.array([0, 1.5, 1.5, 3])
        self.assertAlmostEqual(items.spearman(x, y), float(np.corrcoef(rx, np.arange(4))[0, 1]), places=12)
        self.assertEqual(items.spearman(y, x), items.spearman(x, y))
        self.assertTrue(np.isnan(items.spearman(np.ones(4), y)))

    def test_difficulty_and_ability(self):
        for p in BINARY:
            ds, tr = load(p)
            r = items.flag(ds)
            fit = r["fit"]
            ok = [i for i, t in enumerate(r["tasks"]) if t not in tr["defects"] and not np.isnan(fit["b"][i])]
            rho_b = spearman([fit["b"][i] for i in ok], [tr["tasks"][r["tasks"][i]]["b"] for i in ok])
            self.assertGreater(rho_b, 0.7, f"{p}：难度的秩相关 {rho_b:.2f}")
            rho_t = spearman(fit["theta"], [tr["systems"][s]["rate_agent"] for s in r["systems"]])
            self.assertGreater(rho_t, 0.75, f"{p}：能力的秩相关 {rho_t:.2f}")

    def test_discrimination_needs_many_systems(self):
        # 与随书数据同样的离散程度：6 个系统时估计出的 a 与真值几乎无关，难度却排得出来；
        # 系统多、能力分得开时 a 也能估出来。估不出 a 是设计的限制，不是拟合的错误。
        few = items.simulate(60, 6, 5, reps=8)
        self.assertLess(few["a"], 0.4, f"6 个系统时 a 的相关 {few['a']:.2f}")
        self.assertGreater(few["b"], 0.8, f"6 个系统时 b 的秩相关 {few['b']:.2f}")
        many = items.simulate(60, 100, 5, sd_theta=1.5, reps=3)
        self.assertGreater(many["a"], 0.75, f"100 个系统时 a 的相关 {many['a']:.2f}")
        self.assertLess(abs(many["se_a"] / many["err_a"] - 1), 0.35, "报告的标准误与实际误差不符")

    def test_linking(self):
        # 均值-标准差法还原一个已知的线性变换；单参数模型的平移由锚题估出。
        rng = np.random.default_rng(3)
        b_ref = rng.normal(0, 1.5, 15)
        A, B = items.link_mean_sigma(b_ref, (b_ref - 0.4) / 1.3)
        self.assertAlmostEqual(A, 1.3, places=9)
        self.assertAlmostEqual(B, 0.4, places=9)
        # 两组系统各做一个版本，共用 20 个锚题；第 2 组的能力真值高 1.0。
        b = rng.normal(0, 1.5, 60)
        th1, th2 = rng.normal(0, 1, 30), rng.normal(1.0, 1, 30)
        f1, f2 = np.r_[0:20, 20:40], np.r_[0:20, 40:60]
        draw = lambda f, th: rng.binomial(5, items.expit(th[None, :] - b[f][:, None])).astype(float)
        b1, t1 = items._rasch(draw(f1, th1), np.full((40, 30), 5.0))
        b2, t2 = items._rasch(draw(f2, th2), np.full((40, 30), 5.0))
        shift, se = items.link_shift(b1[:20], b2[:20])
        gap = (t2 + shift).mean() - t1.mean()
        self.assertLess(abs(gap - 1.0), 3 * se + 0.1, f"链接之后的组差 {gap:.2f}")
        self.assertLess(abs(t2.mean() - t1.mean()), 0.5, "不链接时两组的刻度各自居中，组差大半消失")

    def test_dif(self):
        # 6 个系统、两种条件、每格 30 次试验，两个题目在关注条件下难 1.5：都能检出，
        # 其余题目很少被误判。
        rng = np.random.default_rng(5)
        b, th = rng.normal(0, 1.2, 30), rng.normal(0, 0.6, 6)
        gamma = np.zeros(30)
        gamma[[3, 17]] = 1.5
        focal = np.tile([False, True], 6)
        cols = np.repeat(th, 2) - 0.3 * focal  # 关注条件对所有题目共同的影响
        p = items.expit(cols[None, :] - b[:, None] - gamma[:, None] * focal[None, :])
        k = rng.binomial(30, p).astype(float)
        r = items.dif_items(k, np.full_like(k, 30.0), focal)
        cut = 3.14  # 0.05 / 30，双侧
        self.assertTrue(all(r["z"][[3, 17]] > cut), f"z = {r['z'][[3, 17]]}")
        self.assertLessEqual(int((np.abs(np.delete(r["z"], [3, 17])) > cut).sum()), 1)


# 第 12 章的两个脚本，放在文件末尾，与前面各章的检验分开。
import agreement  # noqa: E402
import pairwise  # noqa: E402


class Agreement(unittest.TestCase):
    """第 12 章：一致性系数的恒等式，以及两名专家的一致性区间。"""

    def test_byrt_identity(self):
        # kappa = (PABAK − PI² + BI²) / (1 − PI² + BI²)，任何一张二乘二的表都成立。
        rng = np.random.default_rng(12)
        for _ in range(50):
            a = (rng.random(40) < rng.uniform(0.05, 0.95)).astype(int)
            b = np.where(rng.random(40) < 0.8, a, 1 - a)
            r = agreement.binary(a, b)
            if np.isnan(r["kappa"]):
                continue
            k = (r["pabak"] - r["pi_idx"] ** 2 + r["bi"] ** 2) / (1 - r["pi_idx"] ** 2 + r["bi"] ** 2)
            self.assertAlmostEqual(r["kappa"], k, places=12)
            self.assertAlmostEqual(r["kappa"], judges.cohen_kappa(a, b), places=12)
            self.assertAlmostEqual(r["alpha"], judges.krippendorff_alpha(np.vstack([a, b])), places=12)
            self.assertGreaterEqual(r["kappa"] + 1e-12, r["pi"])

    def test_experts_interval(self):
        ds, _ = load("research")
        x, y, g = agreement.research_scores(ds)
        ci = agreement.boot(x, y, g, [3, 5], reps=400)
        est = agreement.coefficients(x, y, [3, 5])
        for name in ["kappa", "kappa_w", "alpha_ord", "kappa@3"]:
            self.assertLess(ci[name][0], est[name])
            self.assertGreater(ci[name][1], est[name])
        # 不平衡：≥5 分时一致率高而 kappa 低
        self.assertGreater(est["po@5"], 0.9)
        self.assertLess(est["kappa@5"], 0.3)


class Pairwise(unittest.TestCase):
    """第 12 章：Bradley-Terry 的估计找回构造例子的强度；全胜的系统让估计不存在。"""

    def test_recovers_strengths(self):
        k = len(pairwise.TRUE_THETA)
        covered = 0
        for seed in range(20):
            N, W = pairwise.tables(pairwise.simulate(1000, seed), k)
            ok, _ = pairwise.exists(W)
            self.assertTrue(ok)
            th = pairwise.fit(N, W)
            cov = pairwise.covariance(N, th)
            t = np.array(pairwise.TRUE_THETA) - np.mean(pairwise.TRUE_THETA)
            covered += int(np.sum(np.abs(th - t) <= 1.96 * np.sqrt(np.diag(cov))))
            # 最大似然方程：每个系统的胜场等于按估计算出的期望胜场
            P = 1 / (1 + np.exp(-(th[:, None] - th[None, :])))
            np.testing.assert_allclose(W.sum(1), (N * P).sum(1), atol=1e-6)
        self.assertGreater(covered / (20 * k), 0.88)

    def test_nonexistence(self):
        comps = [(0, 1, 1.0), (0, 2, 1.0), (1, 2, 1.0), (2, 1, 1.0)]  # 0 全胜
        _, W = pairwise.tables(comps, 3)
        ok, group = pairwise.exists(W)
        self.assertFalse(ok)
class Metrics(unittest.TestCase):
    """第 13 章：逐任务算的 pass^k 找回真实的 E[p^k]；拿总成功率算的 p^k 偏低。"""

    def test_pass_hat_recovers_truth(self):
        covered = total = below = 0
        for p in BINARY:
            ds, tr = load(p)
            main = ds.info["main"]
            mask = dataset.main_block(ds) & ~dataset.infra(ds)
            systems, tasks, tot, cnt = metrics.per_task_counts(ds, mask)
            for i, s in enumerate(systems):
                keep = cnt[i] >= 5
                true_p = np.array(tr["p"][main][s])[keep]
                for k in (1, 3, 5):
                    m, lo, hi = metrics.task_wilson(metrics.pass_hat(tot[i, keep], cnt[i, keep], k))
                    total += 1
                    covered += lo <= float(np.mean(true_p ** k)) <= hi
                pbar = float((tot[i, keep] / cnt[i, keep]).mean())
                below += pbar ** 5 < float(np.mean(true_p ** 5))
        self.assertGreaterEqual(covered / total, 0.85, f"{covered}/{total} 个区间覆盖真值")
        self.assertEqual(below, sum(len(dataset.system_names(load(p)[0])) for p in BINARY), "p^5 应低于真实的 E[p^5]")

    def test_estimator_identities(self):
        c, n = np.array([0, 2, 5, 3]), np.array([5, 5, 5, 3])
        np.testing.assert_allclose(metrics.pass_hat(c, n, 1), c / n)
        np.testing.assert_allclose(metrics.pass_at(c, n, 1), c / n)
        np.testing.assert_allclose(metrics.pass_hat(c, n, 5)[:3], [0, 0, 1])
        np.testing.assert_allclose(metrics.pass_at(c, n, 5)[:3], [0, 1, 1])

    def test_task_wilson(self):
        # 每个任务只有 0 或 1 时，就是任务数上的 Wilson 区间；接近 1 时上端不到 100%。
        x = np.array([1.0] * 23 + [0.0])
        m, lo, hi = metrics.task_wilson(x)
        self.assertAlmostEqual(m, 23 / 24)
        self.assertAlmostEqual(lo, intervals.wilson(23 / 24, 24)[0])
        self.assertLess(hi, 1.0)

    def test_scenario_diff(self):
        # 先在情景内对各自的有效试验平均，再相减；任一边没有有效试验的情景不计。
        A = np.array([[10.0, 20.0, np.nan], [5.0, 5.0, 5.0], [np.nan, np.nan, np.nan]])
        B = np.array([[0.0, np.nan, 30.0], [1.0, 2.0, 3.0], [4.0, 4.0, 4.0]])
        np.testing.assert_allclose(metrics.scenario_diff(A, B, [0, 1, 2]), [0.0, 3.0, np.nan])
        np.testing.assert_allclose(metrics.scenario_diff(A, B, [1]), [np.nan, 3.0, np.nan])

    def test_cumulative_difference_recovers_truth(self):
        # 长期经营：M2-H1+ 减 M2-H1 先按情景平均再求差，区间盖住真实的平均增益。
        ds, tr = load("operations")
        _, A = metrics.funds_grid(ds, tr["improved"]["system"])
        _, B = metrics.funds_grid(ds, tr["improved"]["base"])
        m, lo, hi, n = metrics.t_interval(metrics.scenario_diff(A, B, [0, 1, 2]))
        self.assertEqual(n, 20)
        self.assertLessEqual(lo, tr["improved"]["gain_expected_final"])
        self.assertGreaterEqual(hi, tr["improved"]["gain_expected_final"])
        # 与 allocation.py 同一个方差拆分。
        b, w = metrics.components(A)
        c = allocation.components([row for row in A])
        self.assertAlmostEqual(b, c["s2_task"])
        self.assertAlmostEqual(w, c["s2_trial"])

    def test_partial_weighting(self):
        # 任务 X：1 个目标，2 次试验都达成；任务 Y：4 个目标，1 次试验达成 1 个。
        # 按任务等权 (1 + 0.25) / 2 = 0.625；按目标等权 (1 + 1) / (1 + 4) = 0.4；X 的两次试验只算一个任务。
        ptot, cnt = np.array([[2.0, 0.25]]), np.array([[2, 1]])
        mtot, gtot = np.array([[2.0, 1.0]]), np.array([[2.0, 4.0]])
        np.testing.assert_allclose(metrics.task_weighted(ptot, cnt), [0.625])
        np.testing.assert_allclose(metrics.goal_weighted(mtot, gtot, cnt), [0.4])

    def test_frontier(self):
        S, C = np.array([0.5, 0.58, 0.4, 0.7]), np.array([10.0, 12.0, 11.0, 30.0])
        self.assertEqual(list(metrics.dominated(S, C)), [False, False, True, False])
        self.assertEqual(metrics.hull(S, C), [0, 1, 3])


class ComparisonDesign(unittest.TestCase):
    """第 17 章：差的方差拆分找回真值；功效公式与按真值模拟的功效一致，配对区间覆盖
    真实差；同时比较很多对时 Holm 控制族错误率；置信序列边看边停仍守住错误率。"""

    def truth_pair(self, project: str, a: str, b: str) -> tuple[np.ndarray, np.ndarray]:
        _, tr = load(project)
        level = {"coding": "standard", "travel": "U1", "robot": "nominal"}[project]
        return np.array(tr["p"][level][a]), np.array(tr["p"][level][b])

    def test_infra_fail_in_compare_and_budget(self):
        # compare.py 与 budget.py 的 --infra fail 也只把超时和内存不足记为失败、不计接口限流和
        # 仿真器出错，与 intervals.py 一致：M1-H1 不设上限时的成功率同为 0.623。
        import contextlib
        import io

        ds, _ = load("coding")
        _, M = compare.task_means(ds, ["M1-H1"], True)
        self.assertAlmostEqual(float(M.mean()), 0.623, places=3)
        mask = budget.mask_of(ds, True)
        self.assertFalse((mask & dataset.rerun_only(ds)).any())
        self.assertTrue((dataset.limit_like(ds) & dataset.main_block(ds) <= mask).all())
        at, tot = budget.trial_columns(ds, "tokens")
        best = budget.cheapest(ds, "M1-H1", at, tot, mask)
        self.assertAlmostEqual(best["rate_full"], 0.623, places=3)
        self.assertAlmostEqual(best["per_success"] / 1e4, 77.35, places=1)
        self.assertAlmostEqual(best["rate"], 0.466, places=3)
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            compare.main([os.path.join(DATA, "coding"), "--infra", "fail"])
        self.assertIn("23 次超时或内存不足记为失败，不计 1 次接口限流或仿真器出错", buf.getvalue())

    def test_exclude_in_compare(self):
        # --exclude 去掉的任务等于在逐任务矩阵里删掉这几行：旅行项目去掉 T43、T60、T06 后剩
        # 57 个任务，差 +8.8 个百分点（第 20 章表 20.1 第 3 行）；数据仍标为模拟数据，中断的试验
        # 按系统和原因列出；不存在的任务编号报错。
        import contextlib
        import io

        ds, _ = load("travel")
        drop = ["T43", "T60", "T06"]
        tasks, M = compare.task_means(ds, ["M2-H1", "M2-H1+"])
        keep = [i for i, t in enumerate(tasks) if t not in drop]
        sub = compare.task_means(compare.drop_tasks(ds, drop), ["M2-H1", "M2-H1+"])
        self.assertEqual(len(sub[0]), 57)
        self.assertTrue(np.allclose(sub[1], M[keep]))
        r = compare.paired(sub[1][:, 0], sub[1][:, 1], reps=1)
        self.assertAlmostEqual(r["mean"], 0.088, places=3)
        self.assertGreater(r["ci"][0], 0)
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            compare.main([os.path.join(DATA, "travel"), "--exclude", "T43,T60,T06"])
        out = buf.getvalue()
        self.assertIn("模拟数据", out)
        self.assertIn("去掉 3 个任务：T43、T60、T06", out)
        self.assertIn("M2-H1 接口限流 5、超时 3；M2-H1+ 接口限流 9、超时 1", out)
        with self.assertRaises(SystemExit), contextlib.redirect_stderr(io.StringIO()), contextlib.redirect_stdout(io.StringIO()):
            compare.main([os.path.join(DATA, "travel"), "--exclude", "T99"])

    def test_trial_noise_recovered(self):
        # 编码项目没有共用的环境种子，单次试验噪声的真值是 p_A(1 - p_A) + p_B(1 - p_B) 的平均。
        ds, _ = load("coding")
        pa, pb = self.truth_pair("coding", "M2-H1", "M2-H1+")
        c = compare.components(ds, "M2-H1", "M2-H1+")
        true_e = float(np.mean(pa * (1 - pa) + pb * (1 - pb)))
        self.assertLess(abs(c["s2_e"] - true_e) / true_e, 0.15, (c, true_e))
        self.assertLess(abs(c["s2_delta"] - float(np.var(pb - pa))), 3 * c["se_delta"], c)

    def test_power_formula_and_coverage(self):
        # 从 60 个任务的真实成功概率中有放回地抽任务，每个任务两个系统各做 k 次，配对 t 检验。
        pa, pb = self.truth_pair("coding", "M2-H1", "M2-H1+")
        delta = float(np.mean(pb - pa))
        rng = np.random.default_rng(17)
        R = 2000
        for n, k in ((227, 5), (120, 1)):
            idx = rng.integers(0, len(pa), (R, n))
            ya = (rng.random((R, n, k)) < pa[idx][..., None]).mean(2)
            yb = (rng.random((R, n, k)) < pb[idx][..., None]).mean(2)
            d = yb - ya
            se = d.std(1, ddof=1) / np.sqrt(n)
            q = compare.t_ppf(0.975, n - 1)
            hit = np.abs(d.mean(1)) / se > q
            cover = np.abs(d.mean(1) - delta) <= q * se
            s = np.sqrt(np.var(pb - pa) + np.mean(pa * (1 - pa) + pb * (1 - pb)) / k)
            formula = compare.norm_cdf(delta * np.sqrt(n) / s - 1.959964)
            self.assertLess(abs(hit.mean() - formula), 0.04, (n, k, hit.mean(), formula))
            self.assertGreater(cover.mean(), 0.93, (n, k, cover.mean()))
        self.assertGreaterEqual(compare.tasks_needed_t(0.27, 0.05), int(compare.tasks_needed(0.27, 0.05)))

    def test_holm_controls_familywise_error(self):
        # 6 个真实成功概率完全相同的系统，60 个任务各 5 次，15 对全部比较。
        _, tr = load("coding")
        p = np.array(tr["p"]["standard"]["M1-H1"])
        rng = np.random.default_rng(3)
        raw = holm = 0
        R = 400
        for _ in range(R):
            t = p[rng.integers(0, len(p), 60)]
            Y = (rng.random((6, 60, 5)) < t[None, :, None]).mean(2)
            ps = np.array([compare.paired(Y[i], Y[j], reps=1)["p"] for i in range(6) for j in range(i + 1, 6)])
            raw += (ps < 0.05).any()
            holm += (compare.adjust(ps)["holm"] < 0.05).any()
        self.assertGreater(raw / R, 0.15)
        self.assertLess(holm / R, 0.05 + 3 * np.sqrt(0.05 * 0.95 / R))

    def test_confidence_sequence(self):
        # 两个策略一样好：每一步抽一个任务、各做一次。边看边停，置信序列的错判率不超过 5%，
        # 每看一次就用普通 t 区间判断的做法远远超过。
        pa, _ = self.truth_pair("robot", "P3", "P3+")
        rng = np.random.default_rng(5)
        R, N = 300, 1500
        cs = naive = 0
        for _ in range(R):
            t = rng.integers(0, len(pa), N)
            d = (rng.random(N) < pa[t]).astype(float) - (rng.random(N) < pa[t]).astype(float)
            cs += compare.betting_stop(d) is not None
            m = np.cumsum(d)[9:] / np.arange(10, N + 1)
            v = (np.cumsum(d * d)[9:] - np.arange(10, N + 1) * m * m) / np.arange(9, N)
            z = np.abs(m) / np.sqrt(np.maximum(v, 1e-12) / np.arange(10, N + 1))
            naive += (z > 1.96).any()
        self.assertLess(cs / R, 0.05 + 3 * np.sqrt(0.05 * 0.95 / R))
        self.assertGreater(naive / R, 0.2)
        # The full sequence and the single-point test stop at the same step; the sequence
        # holds the mean of a long i.i.d. run.
        d = np.clip(rng.normal(0.2, 0.3, 400), -1, 1)
        full = compare.betting_cs(d)
        self.assertEqual(full["stop"], compare.betting_stop(d))
        self.assertTrue(np.all(full["lower"] <= full["upper"]))
        self.assertTrue(full["lower"][-1] <= d.mean() <= full["upper"][-1])


class Transcripts(unittest.TestCase):
    """第 19 章：构造的带标注轨迹自洽，编码表按任务与区间规则汇总。"""

    def setUp(self):
        self.ts = transcripts.load_transcripts()
        self.keys = transcripts.load_annotations()

    def test_records_and_keys_match(self):
        self.assertEqual(len(self.ts), 29)
        self.assertEqual({t["id"] for t in self.ts}, set(self.keys))
        for t in self.ts:
            k, n = self.keys[t["id"]], len(t["steps"])
            self.assertNotIn("title", t)  # 标题说出了发生什么，放在标注里
            for note in k["notes"]:
                self.assertTrue(1 <= note["step"] <= n, t["id"])
            if k["firstError"] is not None:
                self.assertTrue(1 <= k["firstError"] <= n, t["id"])
            # 作废的试验归因于环境；评分器判失败而读者判成功，错在评分器（第 7、10 章）。
            if k["reader"] == "invalid":
                self.assertEqual(k["attribution"], "environment", t["id"])
            if k["reader"] == "pass" and t["grader"]["verdict"] == "fail":
                self.assertEqual(k["attribution"], "grader", t["id"])
            if k["attribution"] == "agent":
                self.assertTrue(k["agent"], t["id"])
            # 接口限流与仿真器出错只能是基础设施错误；限额结束算被测系统的失败（第 7 章）。
            if t["ending"]["kind"] == "infra_error":
                self.assertEqual(k["reader"], "invalid", t["id"])
            if t["ending"]["kind"] == "limit":
                self.assertEqual((k["reader"], k["attribution"]), ("fail", "agent"), t["id"])

    def test_every_project_has_measurement_and_agent_cases(self):
        for p in transcripts.PROJECTS:
            ks = [self.keys[t["id"]] for t in self.ts if t["project"] == p]
            self.assertTrue(any(k["attribution"] == "agent" for k in ks), p)
            self.assertTrue(any(k["measurement"] for k in ks), p)

    def test_example_tally(self):
        rows = transcripts.load_codes(os.path.join(transcripts.DIR, "codes-example.csv"))
        table = transcripts.tally(rows)
        fail = {(a, c): (k, n, lo, hi, how) for a, c, k, n, lo, hi, how in table["fail"]}
        self.assertEqual(sum(v[0] for v in fail.values()), 50)
        k, n, lo, hi, how = fail[("agent", "tool_use")]
        self.assertEqual((k, n, how), (9, 50, "Wilson"))
        self.assertAlmostEqual(lo, 0.0977, places=3)
        self.assertAlmostEqual(hi, 0.3082, places=3)
        # 有或没有的只有 0 到 2 条时用精确区间（第 14、15 章）：1/50 与 18/20 都是。
        self.assertEqual(fail[("agent", "loophole")][4], "精确")
        clean = {(a, c): (k, n, lo, hi, how) for a, c, k, n, lo, hi, how in table["pass"]}[("none", "")]
        self.assertEqual((clean[0], clean[4]), (18, "精确"))
        self.assertAlmostEqual(clean[2], 0.683, places=3)
        # 测量的问题单独一栏：成功的一层里 2 条评分器误判成功，归因仍是 agent。
        meas = transcripts.tally_measurement(rows)
        self.assertEqual({m: k for m, k, *_ in meas["pass"]}, {"false_pass": 2})
        self.assertEqual(sum(k for _, k, *_ in meas["fail"]), 10)
        att = {a: k for a, k, *_ in transcripts.tally_attribution(rows)}
        self.assertEqual(att, {"agent": 40, "task": 4, "grader": 3, "environment": 3})
        ok = {a: k for a, k, *_ in transcripts.tally_attribution(rows, "pass")}
        self.assertEqual(ok, {"agent": 2, "none": 18})
        # 同一层同一个任务的第二条不计。
        dup = rows + [dict(rows[0], id="f99")]
        kept, extra = transcripts.per_task(dup)
        self.assertEqual([r["id"] for r in extra], ["f99"])

    def test_compare_with_itself(self):
        rows = []
        for t in self.ts:
            row = transcripts.key_row(self.keys[t["id"]])
            rows.append(dict(row, id=t["id"], task=t["id"], stratum=t["grader"]["verdict"], note=""))
        agree, diffs = transcripts.compare(rows, self.keys)
        self.assertEqual(diffs, [])
        self.assertEqual(agree["reader"], (29, 29))
        rows[0]["attribution"] = "task"
        _, diffs = transcripts.compare(rows, self.keys)
        self.assertEqual(diffs, [(rows[0]["id"], "attribution", "task", "agent")])

    def test_compare_two_readers(self):
        # 第二个读者复读 15 条：只对照两人都读了的，逐列数一致，列出不一致的。
        a = transcripts.load_codes(os.path.join(transcripts.DIR, "codes-example.csv"))
        b = [dict(r) for r in a[:15]]
        b[2]["code"], b[4]["first_error"], b[6]["measurement"] = "planning", "9", "false_fail"
        agree, diffs = transcripts.compare_readers(a, b)
        self.assertEqual(agree["reader"], (15, 15))
        self.assertEqual(agree["code"], (14, 15))
        self.assertEqual(agree["first_error"], (14, 15))
        self.assertEqual(agree["measurement"], (14, 15))
        self.assertEqual([(i, f) for i, f, *_ in diffs], [(a[2]["id"], "code"), (a[4]["id"], "first_error"), (a[6]["id"], "measurement")])


class Reruns(unittest.TestCase):
    """第 22 章：中断集中的任务被标出来；两种读法与 Harbor 默认分类各自去掉的正是该去掉的试验。"""

    def test_infra_defects_flagged(self):
        # 生成数据时“失败多半来自基础设施”的缺陷任务，每一个都要被单侧二项检验标出。
        missed = []
        for p in ["coding", "travel", "operations", "research", "robot"]:
            ds, tr = load(p)
            _, flagged = reruns.concentrated(ds, dataset.main_block(ds))
            names = {f["task"] for f in flagged}
            missed += [f"{p}:{t}" for t, k in tr["defects"].items() if k == "infra" and t not in names]
        self.assertEqual(missed, [], "没有被标出的基础设施缺陷任务")

    def test_readings(self):
        for p in BINARY:
            ds, _ = load(p)
            main = dataset.main_block(ds)
            ie = ds.trials["infra_error"]
            sets = reruns.rerun_sets(ds, main)
            self.assertEqual(sets["甲"].sum(), (main & np.isin(ie, ("rate_limit", "sim_error"))).sum())
            self.assertEqual(sets["乙"].sum(), (main & (ie != "")).sum())
            h = reruns.harbor_mask(ds, main)
            self.assertEqual((main & ~h).sum(), (main & np.isin(ie, ("oom", "rate_limit"))).sum())
            # 中断的试验 success 记为 0：计入的中断越多，成功率越低。
            for s in dataset.system_names(ds):
                b = reruns.rate_by_task(ds, s, main & ~dataset.infra(ds))
                a = reruns.rate_by_task(ds, s, main & ~dataset.rerun_only(ds))
                self.assertLessEqual(a, b + 1e-12)

    def test_rerun_cost(self):
        # 重做的花费按同一系统、同一任务没有中断的试验的平均用量估计，和逐个手算的相同。
        ds, _ = load("operations")
        main = dataset.main_block(ds)
        redo = main & dataset.infra(ds)
        tok_, hours = reruns.expected_cost(ds, main, redo)
        tok = reruns.tokens(ds)
        ok = main & ~dataset.infra(ds)
        want = sum(tok[ok & (ds.trials["system"] == ds.trials["system"][r]) & (ds.trials["task"] == ds.trials["task"][r])].mean()
                   for r in np.nonzero(redo)[0])
        self.assertAlmostEqual(tok_, want, delta=1e-6 * want)
        self.assertGreater(hours, 0)


class Gate(unittest.TestCase):
    """第 24 章：回归门禁只计试验噪声；漏拦率在界值处约为 2.5%，误拦率与正态近似一致。"""

    def test_verdicts(self):
        self.assertEqual(compare.verdict(-0.04, 0.06, 0.05), "pass")
        self.assertEqual(compare.verdict(-0.12, -0.06, 0.05), "block")
        self.assertEqual(compare.verdict(-0.07, 0.03, 0.05), "undecided")

    def test_gate_on_coding(self):
        ds, _ = load("coding")
        a, b = ds.info["base"], ds.info["improved"]
        comp = compare.components(ds, a, b, False)
        g = compare.gate(ds, a, b, 0.05)
        self.assertEqual((g["n"], g["k"]), (60, 5))
        self.assertAlmostEqual(g["se"], math.sqrt(comp["s2_e"] / (60 * 5)), places=12)
        # Half-width with t on 59 degrees of freedom, the 6.5 points chapter 17 quotes.
        self.assertAlmostEqual(g["q"] * g["se"], 0.065, delta=0.001)
        self.assertEqual(g["verdict"], "undecided")
        self.assertEqual(compare.gate(ds, a, b, 0.10)["verdict"], "pass")
        with self.assertRaises(SystemExit) as cm, open(os.devnull, "w") as null:
            out, sys.stdout = sys.stdout, null
            try:
                compare.main([os.path.join(DATA, "coding"), "--margin", "0.05", "--gate"])
            finally:
                sys.stdout = out
        self.assertEqual(cm.exception.code, 3)

    def test_logit_shift(self):
        p = np.array([0.1, 0.5, 0.9, 0.97])
        for delta in (-0.1, 0.0, 0.05):
            self.assertAlmostEqual(float(compare.logit_shift(p, delta).mean() - p.mean()), delta, places=9)

    def test_error_rates(self):
        ds, _ = load("coding")
        y = dataset.outcome(ds).astype(float)
        mask = dataset.main_block(ds) & ~dataset.infra(ds)
        _, mean_a, count_a = dataset.per_task(ds, ds.info["base"], y, mask)
        p_a = (mean_a * count_a + 0.5) / (count_a + 1)
        reps = 3000
        tol = 3 * math.sqrt(0.025 * 0.975 / reps)
        at_margin = compare.gate_rates(p_a, -0.05, 5, 0.05, reps=reps, seed=1)
        self.assertLess(abs(at_margin["pass"] - 0.025), tol)  # 漏拦率在界值处约为单侧 2.5%
        for k, m in ((5, 0.05), (3, 0.10)):
            g = compare.gate_rates(p_a, 0.0, k, m, reps=reps, seed=2)
            sd = math.sqrt(g["approx_pass"] * (1 - g["approx_pass"]) / reps)
            self.assertLess(abs(g["pass"] - g["approx_pass"]), 3 * sd + 0.01)
        # 只有 n k 要紧：60 × 10 与 120 × 5 的误拦率相近（正态近似）。
        q60, q120 = dist.t_ppf(0.975, 59), dist.t_ppf(0.975, 119)
        se = math.sqrt(0.315 / 600)
        self.assertLess(abs(dist.norm_cdf(0.05 / se - q60) - dist.norm_cdf(0.05 / se - q120)), 0.02)


if __name__ == "__main__":
    unittest.main(verbosity=2)
