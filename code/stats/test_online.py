"""检验第 38 章的线上实验分析（code/stats/online.py）。

两类检验：一类在随书的模拟会话数据 data/online 上，拿估计去对照 truth.json；另一类在
这里现造的数据上，检查按用户聚类的区间只在按用户随机分配时才明显变宽。分析脚本本身
从不读 truth.json；只有这个检验读它。

运行：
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

import dataset  # noqa: E402
import online  # noqa: E402

DATA = os.path.join(HERE, "..", "..", "data")


class Distributions(unittest.TestCase):
    def test_chi2_sf(self):
        self.assertAlmostEqual(online.chi2_sf(3.841459, 1), 0.05, places=5)
        self.assertAlmostEqual(online.chi2_sf(12.591587, 6), 0.05, places=5)
        self.assertAlmostEqual(online.chi2_sf(0.5, 2), math.exp(-0.25), places=10)

    def test_cluster_of_one_is_the_binomial_se(self):
        rng = np.random.default_rng(1)
        y = (rng.random(400) < 0.3).astype(float)
        r, se, k = online.ratio_by_cluster(y, np.arange(400))
        p = y.mean()
        self.assertEqual(k, 400)
        self.assertAlmostEqual(se, math.sqrt(p * (1 - p) / 399), places=12)

    def test_tied_values_share_the_average_rank(self):
        self.assertEqual(list(online.avg_ranks(np.array([1.0, 2.0, 2.0, 3.0]))), [0, 1.5, 1.5, 3])
        self.assertEqual(list(online.avg_ranks(np.array([0.4191, 0.4191 + 1e-12, 0.3]))), [1.5, 1.5, 0])
        # Ranks (0, 1.5, 1.5, 3) against (0, 1, 2, 3): 4.5 / sqrt(4.5 * 5).
        self.assertAlmostEqual(online.spearman(np.array([1.0, 2, 2, 4]), np.array([1.0, 2, 3, 4])), 4.5 / math.sqrt(22.5), places=12)
        self.assertAlmostEqual(online.spearman(np.array([3.0, 1, 2]), np.array([30.0, 10, 20])), 1.0, places=12)

    def test_reweight_is_the_stratified_mean_and_variance(self):
        o = {"by": {d: 0.1 * (i + 1) for i, d in enumerate(online.CATEGORIES)},
             "byvar": {d: 0.001 * (i + 1) for i, d in enumerate(online.CATEGORIES)}}
        mix = np.array([0.3, 0.22, 0.18, 0.08, 0.1, 0.12])
        w, lo, hi = online.reweight(o, mix)
        self.assertAlmostEqual(w, sum(m * 0.1 * (i + 1) for i, m in enumerate(mix)), places=12)
        se = math.sqrt(sum(m * m * 0.001 * (i + 1) for i, m in enumerate(mix)))
        self.assertAlmostEqual(hi - w, online.Z * se, places=12)
        self.assertAlmostEqual(w - lo, online.Z * se, places=12)

    def test_sessions_needed(self):
        # p = 0.5, delta = 0.02: (1.960 + 0.842)^2 (0.25 + 0.2499) / 0.0004
        r = online.sessions_needed(0.5, 0.02, 1.0, 0.0, by_user=False)
        self.assertAlmostEqual(r["per_arm"], 9806, delta=5)
        r = online.sessions_needed(0.5, 0.02, 3.0, 0.1)
        self.assertAlmostEqual(r["deff"], 1.2)

    def test_sessions_needed_rounds_up(self):
        # Unrounded 9,803.25 sessions a group, times 1 + 2.6 x 0.09 = 1.234 gives 12,097.2.
        # Users come from the plain mean of 1.9 sessions a user, not from the weighted m.
        r = online.sessions_needed(0.5, 0.02, 3.6, 0.09, by_user=False, mean=1.9)
        self.assertEqual(r["per_arm"], 9804)
        self.assertEqual(r["users_per_arm"], 5160)
        r = online.sessions_needed(0.5, 0.02, 3.6, 0.09, mean=1.9)
        self.assertEqual(r["per_arm"], 12098)
        self.assertEqual(r["users_per_arm"], 6368)

    def test_plan_defaults_match_chapter(self):
        # Chapter 38 plans with the session-weighted m = 3.6 and rho = 0.09 of the companion data.
        import contextlib, io
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            online.main(["plan"])
        text = out.getvalue()
        self.assertIn("设计效应 1.23，每组 12,098 个会话（约 6,368 个用户）", text)
        self.assertIn("每组 9,804 个会话", text)


def synthetic(by_user: bool, users: int = 3000, sd: float = 1.0, mean_sessions: float = 6.0, seed: int = 7):
    """现造一批会话：用户效应 u ~ N(0, sd)，每个用户的会话数 1 + Poisson，没有处理效应。"""
    rng = np.random.default_rng(seed)
    u = rng.normal(0, sd, users)
    n = 1 + rng.poisson(mean_sessions - 1, users)
    user = np.repeat(np.arange(users), n)
    p = 1 / (1 + np.exp(-u[user]))
    y = (rng.random(len(user)) < p).astype(float)
    if by_user:
        arm = np.where(rng.random(users) < 0.5, "A", "B")[user]
    else:
        arm = np.where(rng.random(len(user)) < 0.5, "A", "B")
    return y, arm, user


class Clustering(unittest.TestCase):
    def test_user_assignment_widens_the_interval(self):
        y, arm, user = synthetic(by_user=True)
        r = online.diff_by_cluster(y, arm, user)
        self.assertGreater(r["deff"], 1.5)

    def test_session_assignment_barely_does(self):
        ratios = []
        for seed in range(5):
            y, arm, user = synthetic(by_user=False, seed=seed)
            ratios.append(online.diff_by_cluster(y, arm, user)["deff"])
        self.assertLess(abs(np.mean(ratios) - 1), 0.12)


@unittest.skipUnless(os.path.exists(os.path.join(DATA, "online", "sessions.csv")), "data/online 未生成")
class CompanionSessions(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.D = online.load_online(os.path.join(DATA, "online"))
        with open(os.path.join(DATA, "online", "truth.json"), encoding="utf8") as f:
            cls.truth = json.load(f)
        with open(os.path.join(DATA, "travel", "truth.json"), encoding="utf8") as f:
            cls.travel_defects = json.load(f)["defects"]
        # The three defective tasks chapter 11 finds, the list the chapter and the README
        # print for --exclude.
        cls.defects = ("T43", "T60", "T06")

    def test_srm_is_detected(self):
        S = self.D["sessions"]
        counts = [len(np.unique(S["user"][S["arm"] == g])) for g in ("A", "B")]
        chi, p = online.srm_test(counts)
        self.assertLess(p, 0.001)
        lost = self.truth["ab"]["lost"]
        assigned = self.truth["ab"]["assigned"]
        self.assertEqual(counts[0], assigned["A"] - lost["A"])
        self.assertEqual(counts[1], assigned["B"] - lost["B"])

    def test_screening_assignment_is_balanced(self):
        E = self.D["screening"]
        configs = list(self.D["configs"]["config"])
        counts = [len(np.unique(E["user"][E["config"] == c])) for c in configs]
        chi, p = online.srm_test(counts)
        self.assertGreater(p, 0.01)

    def test_estimate_matches_what_the_logged_users_imply(self):
        S = self.D["sessions"]
        r = online.diff_by_cluster(S["success"], S["arm"], S["user"])
        self.assertLess(abs(r["diff"] - self.truth["ab"]["effect_logged"]), 3 * r["se"])
        self.assertGreater(r["deff"], 1.1)

    def test_new_users_carry_no_novelty(self):
        S = self.D["sessions"]
        m = S["returning"] == 0
        r = online.diff_by_cluster(S["success"][m], S["arm"][m], S["user"][m])
        self.assertLess(abs(r["diff"] - self.truth["ab"]["effect_new"]), 3.5 * r["se"])

    def test_novelty_first_day_of_returning_users(self):
        S = self.D["sessions"]
        since = S["day"] - online.first_day(S)
        m = (S["returning"] == 1) & (since == 0)
        r = online.diff_by_cluster(S["success"][m], S["arm"][m], S["user"][m])
        self.assertGreater(r["lo"], self.truth["ab"]["effect_new"])

    def test_configs_leave_out_the_defective_tasks(self):
        # They are planted defects, the kinds a team can find from the data it has.
        self.assertEqual({t: self.travel_defects[t] for t in self.defects},
                         {"T43": "wrong_reference", "T60": "negative_discrimination", "T06": "ambiguous"})
        off = online.offline_by_config(os.path.join(DATA, "travel"), list(self.D["configs"]["config"]), self.defects)
        C = self.D["configs"]
        for c, t, k, n in zip(C["config"], C["offline_tasks"], C["offline_k"], C["offline_n"]):
            self.assertEqual((off[c]["tasks"], off[c]["k"], off[c]["n"]), (int(t), int(k), int(n)))
        self.assertTrue(online.consistency(self.D, os.path.join(DATA, "travel"), self.defects)["matches_configs_csv"])
        self.assertFalse(online.consistency(self.D, os.path.join(DATA, "travel"))["matches_configs_csv"])

    def test_consistency_gives_every_value_the_figure_draws(self):
        R = online.consistency(self.D, os.path.join(DATA, "travel"), self.defects)
        self.assertEqual(set(R["rho"]), {"raw_success", "weighted_success", "raw_booked", "weighted_booked"})
        for r, lo, hi in R["rho"].values():
            self.assertTrue(-1 <= lo < r < hi <= 1)
        for row in R["rows"].values():
            self.assertLess(row["wlo"], row["w"])
            self.assertLess(row["w"], row["whi"])
            self.assertLess(row["booked_lo"], row["booked"])
            self.assertLess(row["success"], row["success_hi"])
        # Weighting by each domain's share of the offline tasks gives back the plain rate.
        off = online.offline_by_config(os.path.join(DATA, "travel"), R["configs"], self.defects)
        ds = dataset.load(os.path.join(DATA, "travel"))
        keep = [d for t, d in zip(ds.tasks["task"], ds.tasks["domain"]) if t not in self.defects]
        share = np.array([keep.count(d) / len(keep) for d in online.CATEGORIES])
        for c in R["configs"]:
            self.assertAlmostEqual(online.reweight(off[c], share)[0], off[c]["rate"], places=12)
        # The correlation does not depend on the row order, ties included.
        xs = np.array([R["rows"][c]["off"]["rate"] for c in R["configs"]])
        ys = np.array([R["rows"][c]["success"] for c in R["configs"]])
        perm = np.arange(len(xs))[::-1]
        self.assertAlmostEqual(online.spearman(xs, ys), online.spearman(xs[perm], ys[perm]), places=12)
        xt = xs.copy()
        xt[2] = xt[5]
        self.assertAlmostEqual(online.spearman(xt, ys), online.spearman(xt[perm], ys[perm]), places=12)

    def test_online_rates_cover_truth(self):
        E = self.D["screening"]
        hits = 0
        for c, t in self.truth["configs"].items():
            m = E["config"] == c
            r, se, _ = online.ratio_by_cluster(E["success"][m], E["user"][m])
            hits += abs(r - t["online_success_true"]) < online.Z * se
        self.assertGreaterEqual(hits, 5)


if __name__ == "__main__":
    unittest.main()
