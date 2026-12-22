"""第 27 章：τ-bench 公开逐题结果上的文字与语音比较。

数据不随书提供。τ-bench 排行榜（taubench.com）把每个提交在每个领域的逐题结果
（results.json）放在一个公开的存储桶里；τ²-bench 仓库保存了 2025 年发布时几个文字
系统的完整运行结果。读者用 `fetch` 子命令或 README.md 里的命令下载到本地一个空目录，
再把这个目录作为参数传给其余子命令。本脚本只把下载的文件当作 JSON 数据读，不执行
其中任何东西。

五个子命令：

  fetch      下载本章用到的提交（名单写在下面的常量里）与三个 2025 年的文字运行。
  gap        τ-Voice 论文三个语音系统（Realistic 条件）与文字 GPT-5.2 提交的逐领域
             成功率与 Wilson 区间，以及三个领域的平均（论文的 All 列是三个领域的
             不加权平均）。
  dif        文字与语音之间的题目功能差异，两种安排：A. 278 个任务，文字一侧是 8 个
             用 GPT-5.2 作模拟用户的提交（每题 4 次），语音一侧是 17 个用 GPT-4.1
             作模拟用户的提交（每题 1 次）；B. 只取电信领域的 114 个任务，文字一侧换成
             2025 年用 GPT-4.1 作模拟用户的 3 个系统（每题 4 次），两侧的模拟用户是同一个
             模型。另给成功率相近的子集、事先定下的任务特征、按机制分组的探索性比较
             （带标准误与区间）与功效。
  simulator  同一个语音系统换模拟用户（GPT-4.1 与 GPT-5.5）时逐任务的配对差。
  grading    三个领域怎样给不该办或要转人工的任务评分：reward_basis 的组合、参考动作里
             没有改动数据的操作（只有查询或转人工）的任务、按写明的评分方式什么都不做
             也能满分的任务、期望调用 transfer_to_human_agents 的任务，以及航空这些
             任务上几个提交的成败。

用法（从本书仓库根目录运行，参数是下载目录）：
  python3 code/taubench/voice.py fetch ../taubench-data
  python3 code/taubench/voice.py gap ../taubench-data
  python3 code/taubench/voice.py dif ../taubench-data
  python3 code/taubench/voice.py simulator ../taubench-data
  python3 code/taubench/voice.py grading ../taubench-data

一次试验记为成功，当且仅当 reward 不小于 0.999；reward 为空（基础设施出错）的试验不计。
任务是否相同，按 evaluation_criteria 与 user_scenario 的内容比较，不同的那几格不计。
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import os
import sys
import urllib.request
from math import sqrt

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "stats"))
from lang import by_lang  # noqa: E402


def _load_analysis() -> None:
    """分析命令要 numpy 与 code/stats 里的函数；fetch 只用标准库，不导入它们。"""
    global np, dataset, items, norm_ppf, t_ppf, wilson
    import numpy as np
    import dataset
    import items
    from dist import norm_ppf, t_ppf
    from intervals import wilson

BUCKET = "https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions"
INDEX = "https://taubench.com/visualizer-index.json"
TAU2 = "https://raw.githubusercontent.com/sierra-research/tau2-bench/d92229001ad574251e4696545abcae1e74c3edaf/data/tau2/results/final"
DOMAINS = ["airline", "retail", "telecom"]

# τ-Voice 论文的三个语音系统（2026 年 3 月 3 日的提交）与文字 GPT-5.2。
PAPER_VOICE = {
    "Google": "gemini-live-2.5-flash_sierra_2026-03-03",
    "OpenAI": "gpt-realtime-1.5_sierra_2026-03-03",
    "xAI": "xai-realtime_sierra_2026-03-03",
}
TEXT_REF = "gpt-5-2_sierra_2026-02-26"
TEXT = [
    "claude-opus-4-5_sierra_2026-02-26", "claude-sonnet-4-5_sierra_2026-02-26", "gpt-5-2_sierra_2026-02-26",
    "gpt-5-2-none_sierra_2026-02-26", "glm-5-think_sierra_2026-03-02", "qwen3.5-397b-a17b-think_sierra_2026-03-02",
    "gemini-3-flash_sierra_2026-03-02", "gemini-3-pro_sierra_2026-03-02",
]
# 用 GPT-4.1（排行榜记作 v1.0）作模拟用户、提交类型为 standard 的语音提交，截至 2026 年 12 月 13 日；
# pine-voice-1-0 的结果文件返回 404，salesforce-launa-v1 的类型是 custom，都不在内。
VOICE_41 = [
    "gemini-live-2.5-flash_sierra_2026-03-03", "gpt-realtime-1.5_sierra_2026-03-03", "xai-realtime_sierra_2026-03-03",
    "grok-voice-think-fast-1-0_xai_2026-04-21", "gemini-3-1-flash-live-preview-thinking-high_google_2026-04-02",
    "gemini-3-1-flash-live-preview-thinking-minimal_google_2026-04-13", "gpt-realtime-1-0_openai_2026-04-13",
    "livekit-cascaded_livekit_2026-05-19", "gpt-realtime-2_openai_2026-06-29", "gpt-realtime-2-minimal_openai_2026-07-01",
    "qwen3-5-omni-plus-realtime_qwen_2026-08-06", "grok-voice-think-fast-2-0_xai_2026-08-06",
    "pine-voice-preview-user-sim-v1-0_pineai_2026-08-17", "gpt-live-1-diamond-alpha_openai_2026-09-09",
    "ava-zero_avartha_2026-10-22", "phonic-1_phonic_2026-10-22", "fullplex-1_resia_2026-11-18",
]
# 同一个语音系统的两次提交：GPT-4.1 与 GPT-5.5 作模拟用户。
SIM_PAIRS = [
    ("pine-voice-preview-user-sim-v1-0_pineai_2026-08-17", "pine-voice-preview-user-sim-gpt-5-5_pineai_2026-08-17"),
    ("gpt-live-1-diamond-alpha_openai_2026-09-09", "gpt-live-1-diamond-alpha-user-sim-gpt-5-5_openai_2026-09-09"),
    ("phonic-1_phonic_2026-10-22", "phonic-1-user-sim-gpt-5-5_phonic_2026-10-22"),
]
# 2025 年 τ²-bench 发布时用 GPT-4.1 作模拟用户的文字运行（电信领域的任务与 2026 年相同）。
TAU2_TEXT = ["gpt-4.1-2025-04-14", "claude-3-7-sonnet-20250219", "o4-mini-2025-04-16"]
TAU2_FILE = "{m}_telecom_default_gpt-4.1-2025-04-14_4trials.json"


def _read(path: str) -> dict:
    with open(path, "rb") as f:
        raw = f.read()
    if raw[:2] == b"\x1f\x8b":
        raw = gzip.decompress(raw)
    return json.loads(raw.decode("utf-8"))


def _get(url: str, out: str) -> None:
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        return
    req = urllib.request.Request(url, headers={"Accept-Encoding": "gzip", "User-Agent": "agent-eval-companion"})
    with urllib.request.urlopen(req, timeout=120) as r:
        data = r.read()
    with open(out, "wb") as f:
        f.write(data)


def fetch(root: str) -> None:
    os.makedirs(os.path.join(root, "submissions"), exist_ok=True)
    os.makedirs(os.path.join(root, "tau2"), exist_ok=True)
    _get(INDEX, os.path.join(root, "visualizer-index.json"))
    index = {e["id"]: e for e in _read(os.path.join(root, "visualizer-index.json"))["entries"]}
    want = sorted(set(TEXT + VOICE_41 + [b for _, b in SIM_PAIRS]))
    for sid in want:
        if sid not in index:
            print(by_lang(f"  索引里没有 {sid}，跳过", f"  {sid} is not in the index, skipped"))
            continue
        for c in index[sid]["cells"]:
            if c["domain"] in DOMAINS:
                out = os.path.join(root, "submissions", f"{sid}__{c['domain']}.json")
                _get(f"{BUCKET}/{c['path']}/results.json", out)
        print(f"  {sid}")
    for m in TAU2_TEXT:
        name = TAU2_FILE.format(m=m)
        _get(f"{TAU2}/{name}", os.path.join(root, "tau2", name))
        print(f"  tau2/{name}")


def _task_hash(t: dict) -> str:
    return hashlib.sha1(json.dumps({"e": t["evaluation_criteria"], "u": t["user_scenario"]}, sort_keys=True).encode()).hexdigest()


class Data:
    """下载目录里的提交：每个提交每个领域一个 results.json。"""

    def __init__(self, root: str):
        self.root = root
        sub = os.path.join(root, "submissions")
        if not os.path.isdir(sub):
            dataset.fail(by_lang(f"{sub} 不存在：先运行 fetch，或按 README.md 下载",
                                 f"{sub} does not exist: run fetch first, or download as in README.md"))
        ref = {d: self.cell(TEXT_REF, d) for d in DOMAINS}
        self.tasks = [(d, t["id"]) for d in DOMAINS for t in ref[d]["tasks"]]
        self.idx = {t: i for i, t in enumerate(self.tasks)}
        self.defs = {(d, t["id"]): t for d in DOMAINS for t in ref[d]["tasks"]}
        self.hash = {k: _task_hash(t) for k, t in self.defs.items()}
        self.skipped: list[str] = []

    def cell(self, sid: str, dom: str) -> dict:
        p = os.path.join(self.root, "submissions", f"{sid}__{dom}.json")
        if not os.path.exists(p):
            dataset.fail(by_lang(f"缺少 {p}：先运行 fetch", f"{p} is missing: run fetch first"))
        return _read(p)

    def counts(self, sid: str, domains=DOMAINS) -> tuple[np.ndarray, np.ndarray]:
        """每个任务的成功次数与有效试验次数；任务定义与参照不同的格整格不计。"""
        k = np.zeros(len(self.tasks))
        n = np.zeros(len(self.tasks))
        for dom in domains:
            d = self.cell(sid, dom)
            changed = {t["id"] for t in d["tasks"] if self.hash.get((dom, t["id"])) != _task_hash(t)}
            if changed:
                self.skipped.append(by_lang(f"{sid} / {dom}：{len(changed)} 个任务的定义不同，这一格不计",
                                            f"{sid} / {dom}: tasks with a different definition: {len(changed)}; this cell "
                                            "is left out"))
                continue
            for s in d["simulation_index"]:
                if s.get("reward") is None:
                    continue
                i = self.idx[(dom, s["task_id"])]
                n[i] += 1
                k[i] += float(s["reward"] >= 0.999)
        return k, n

    def tau2_counts(self, model: str) -> tuple[np.ndarray, np.ndarray]:
        d = _read(os.path.join(self.root, "tau2", TAU2_FILE.format(m=model)))
        k = np.zeros(len(self.tasks))
        n = np.zeros(len(self.tasks))
        for t in d["tasks"]:
            if self.hash[("telecom", t["id"])] != _task_hash(t):
                dataset.fail(by_lang(f"{model} 的电信任务 {t['id']} 与 2026 年的定义不同",
                                     f"the definition of telecom task {t['id']} of {model} differs from the 2026 one"))
        for s in d["simulations"]:
            ri = s.get("reward_info")
            if not ri or s.get("termination_reason") == "infrastructure_error":
                continue
            i = self.idx[("telecom", s["task_id"])]
            n[i] += 1
            k[i] += float(ri["reward"] >= 0.999)
        return k, n


def _rate_by_domain(data: Data, k: np.ndarray, n: np.ndarray) -> dict:
    out = {}
    for dom in DOMAINS:
        m = np.array([t[0] == dom for t in data.tasks]) & (n > 0)
        r = k[m] / n[m]
        out[dom] = (float(r.mean()), int(m.sum()))
    return out


def gap(root: str) -> None:
    data = Data(root)
    z = norm_ppf(0.975)
    rows = []
    text = by_lang("文字 GPT-5.2（GPT-5.2 作模拟用户，每题 4 次）", "Text GPT-5.2 (GPT-5.2 as simulated user, 4 trials per task)")
    voice = [(by_lang(f"语音 {p}（Realistic，每题 1 次）", f"Voice {p} (Realistic, 1 trial per task)"), s) for p, s in PAPER_VOICE.items()]
    for label, sid in [(text, TEXT_REF)] + voice:
        k, n = data.counts(sid)
        by = _rate_by_domain(data, k, n)
        cells = []
        var = 0.0
        for dom in DOMAINS:
            p, m = by[dom]
            lo, hi = wilson(p, m)
            cells.append(f"{100 * p:.1f} [{100 * lo:.1f}, {100 * hi:.1f}]")
            var += p * (1 - p) / m / 9
        avg = np.mean([by[d][0] for d in DOMAINS])
        cells.append(f"{100 * avg:.1f} [{100 * (avg - z * sqrt(var)):.1f}, {100 * (avg + z * sqrt(var)):.1f}]")
        pooled = k[n > 0].sum() / n[n > 0].sum() if sid != TEXT_REF else float(np.mean(k[n > 0] / n[n > 0]))
        cells.append(f"{100 * pooled:.1f}")
        rows.append([label] + cells)
    print(by_lang("逐领域成功率（%）与 95% 区间。领域内按任务数求 Wilson 区间（文字每题 4 次，先求每个任务的成功率再平均，",
                  "Success rate (%) and 95% interval by domain. Within a domain, a Wilson interval on the number of "
                  "tasks (text has 4 trials per task: the success rate of each task first, then the mean;"))
    print(by_lang("区间仍以任务数为样本量，偏宽）；三域平均是三个领域的不加权平均，区间由三个领域的方差合成（正态近似）。",
                  "the interval still takes the number of tasks as the sample size and is too wide); the three-domain "
                  "mean is the macro average of the three domains, with an interval from their three variances "
                  "combined (normal approximation)."))
    dataset.print_table(["", by_lang("航空 n=50", "Airline n=50"), by_lang("零售 n=114", "Retail n=114"), by_lang("电信 n=114", "Telecom n=114"), by_lang("三域平均", "Three-domain mean"), by_lang("278 个任务合并", "278 tasks pooled")], rows)
    for s in data.skipped:
        print("  " + s)


def _dif_report(data: Data, K: np.ndarray, N: np.ndarray, focal: np.ndarray, sel: np.ndarray, title: str, label_rows: int = 8):
    K, N = K[sel], N[sel]
    tasks = [t for t, s in zip(data.tasks, sel) if s]
    r = items.dif_items(K, N, focal)
    g, se, zz = r["gamma"], r["se"], r["z"]
    m = len(tasks)
    cut = norm_ppf(1 - 0.025 / m)
    pt = K[:, ~focal].sum(1) / np.maximum(N[:, ~focal].sum(1), 1)
    pv = K[:, focal].sum(1) / np.maximum(N[:, focal].sum(1), 1)
    print(f"\n{title}")
    print(by_lang(f"  {m} 个任务；文字 {int((~focal).sum())} 列，语音 {int(focal.sum())} 列。Bonferroni 阈值 |z| > {cut:.2f}",
                  f"  {m} tasks; {int((~focal).sum())} text columns, {int(focal.sum())} voice columns. Bonferroni "
                  f"threshold |z| > {cut:.2f}"))
    print(by_lang(f"  校正后显著：语音里更难 {int((zz > cut).sum())} 个，更容易 {int((zz < -cut).sum())} 个；|z| > 3：更难 {int((zz > 3).sum())}，更容易 {int((zz < -3).sum())}",
                  f"  Significant after correction: {int((zz > cut).sum())} harder in voice, {int((zz < -cut).sum())} "
                  f"easier; |z| > 3: {int((zz > 3).sum())} harder, {int((zz < -3).sum())} easier"))
    med = float(np.median(se[np.isfinite(se)]))
    need = (cut + norm_ppf(0.8)) * med
    print(by_lang(f"  标准误的中位数 {med:.2f}；照这个标准误，校正后要有 80% 的功效，真实的 gamma 要达到 {need:.1f} 个 logit",
                  f"  Median standard error {med:.2f}; with this standard error, 80% power after correction needs a "
                  f"true gamma of {need:.1f} logits"))
    o = np.argsort(-zz)
    head = [by_lang("任务", "Task"), "gamma", "SE", "z", by_lang("文字成功率", "Success rate, text"), by_lang("语音成功率", "Success rate, voice")]
    rows = [[f"{tasks[i][0]} {tasks[i][1][:60]}", f"{g[i]:+.2f}", f"{se[i]:.2f}", f"{zz[i]:+.2f}", f"{pt[i]:.2f}", f"{pv[i]:.2f}"]
            for i in list(o[:label_rows]) + list(o[-label_rows:])]
    dataset.print_table(head, rows)
    return g, se, zz, tasks, cut, med


def _diff(g: np.ndarray, a: np.ndarray, b: np.ndarray) -> str:
    """两组任务 gamma 平均之差，Welch 标准误与正态 95% 区间（逐任务的 gamma 当作独立观测，探索性）。"""
    d = float(g[a].mean() - g[b].mean())
    se = sqrt(float(g[a].var(ddof=1)) / a.sum() + float(g[b].var(ddof=1)) / b.sum())
    z = norm_ppf(0.975)
    return by_lang(f"{d:+.2f}（标准误 {se:.2f}，95% 区间 {d - z * se:+.2f} 到 {d + z * se:+.2f}；{int(a.sum())} 对 {int(b.sum())} 个任务）",
                   f"{d:+.2f} (standard error {se:.2f}, 95% interval {d - z * se:+.2f} to {d + z * se:+.2f}; "
                   f"{int(a.sum())} vs {int(b.sum())} tasks)")


def _groups(g: np.ndarray, tasks: list, email: np.ndarray) -> None:
    """事先按机制分组的探索性比较：各领域的平均、电信对零售与航空、邮箱查用户的任务对其余零售与航空任务。"""
    for dom in DOMAINS:
        m = np.array([t[0] == dom for t in tasks])
        print(by_lang(f"  {dom}：gamma 的平均 {g[m].mean():+.2f}（标准误 {g[m].std(ddof=1) / sqrt(m.sum()):.2f}，{int(m.sum())} 个任务）",
                      f"  {dom}: mean gamma {g[m].mean():+.2f} (standard error {g[m].std(ddof=1) / sqrt(m.sum()):.2f}, "
                      f"{int(m.sum())} tasks)"))
    tel = np.array([t[0] == "telecom" for t in tasks])
    print(by_lang(f"  电信减零售与航空：{_diff(g, tel, ~tel)}", f"  Telecom minus retail and airline: {_diff(g, tel, ~tel)}"))
    print(by_lang(f"  参考动作里用邮箱查用户的任务减其余零售与航空任务：{_diff(g, email & ~tel, ~email & ~tel)}",
                  "  Tasks whose reference actions look the user up by email, minus the other retail and airline "
                  f"tasks: {_diff(g, email & ~tel, ~email & ~tel)}"))


def _figure_line(key: str, tasks: list, zz: np.ndarray, cut: float, med: float, nt: int, nv: int) -> str:
    """c27-dif 图里一种比较的常量：阈值、标准误中位数、两侧列数，以及逐任务的 z（航空、零售带任务号，电信按任务顺序）。"""
    def ids(dom: str) -> str:
        return " ".join(f"{t[1]}:{round(float(z), 2)}" for t, z in zip(tasks, zz) if t[0] == dom)
    tel = " ".join(f"{round(float(z), 2)}" for t, z in zip(tasks, zz) if t[0] == "telecom")
    return f'  {key}: {{ cut: {cut:.2f}, se: {med:.2f}, nt: {nt}, nv: {nv}, a: "{ids("airline")}", r: "{ids("retail")}", t: "{tel}" }},'


def dif(root: str, figure: bool = False) -> None:
    data = Data(root)
    cols = [(s, False) + data.counts(s) for s in TEXT] + [(s, True) + data.counts(s) for s in VOICE_41]
    K = np.array([c[2] for c in cols]).T
    N = np.array([c[3] for c in cols]).T
    focal = np.array([c[1] for c in cols])
    rate = {c[0]: c[2].sum() / c[3].sum() for c in cols}
    print(by_lang("各列的成功率（全部有效试验合并）：", "Success rate of each column (all valid trials pooled):"))
    dataset.print_table([by_lang("提交", "Submission"), by_lang("条件", "Condition"), by_lang("成功率", "Success rate")], [[c[0], by_lang("语音", "voice") if c[1] else by_lang("文字", "text"), f"{100 * rate[c[0]]:.1f}"] for c in cols])
    for s in data.skipped:
        print("  " + s)
    allsel = np.ones(len(data.tasks), bool)
    g, se, zz, tasks, cut_a, med_a = _dif_report(data, K, N, focal, allsel, by_lang("A. 278 个任务：文字一侧 GPT-5.2 作模拟用户，语音一侧 GPT-4.1",
                                                                                    "A. 278 tasks: GPT-5.2 as simulated user on the text side, "
                                                                                    "GPT-4.1 on the voice side"))
    # 事先定下的特征：零售与航空要在通话里拼读身份信息（邮箱）才能验证身份的任务。
    email = np.array([data.defs[t]["evaluation_criteria"]["actions"] is not None and any(
        a["name"] == "find_user_id_by_email" for a in (data.defs[t]["evaluation_criteria"]["actions"] or [])) for t in tasks])
    _groups(g, tasks, email)
    near = [c for c in cols if not c[1] or rate[c[0]] >= 0.6]
    Kn = np.array([c[2] for c in near]).T
    Nn = np.array([c[3] for c in near]).T
    fn = np.array([c[1] for c in near])
    gn, _, zn, _, cut_n, med_n = _dif_report(data, Kn, Nn, fn, allsel, by_lang("A'. 同上，只留成功率不低于 60% 的语音提交（与文字提交能力相近）",
                                                                               "A'. As above, keeping only voice submissions with a success "
                                                                               "rate of at least 60% (close in ability to the text "
                                                                               "submissions)"), 4)
    _groups(gn, tasks, email)

    tel = np.array([t[0] == "telecom" for t in data.tasks])
    cols_b = [(m, False) + data.tau2_counts(m) for m in TAU2_TEXT] + [(s, True) + data.counts(s, ["telecom"]) for s in VOICE_41]
    Kb = np.array([c[2] for c in cols_b]).T
    Nb = np.array([c[3] for c in cols_b]).T
    fb = np.array([c[1] for c in cols_b])
    print(by_lang("\n电信领域各列的成功率：", "\nSuccess rate of each column in the telecom domain:"))
    dataset.print_table([by_lang("提交", "Submission"), by_lang("条件", "Condition"), by_lang("成功率", "Success rate")], [[c[0], by_lang("语音", "voice") if c[1] else by_lang("文字", "text"), f"{100 * c[2][tel].sum() / c[3][tel].sum():.1f}"] for c in cols_b])
    gb, seb, zb, tb, cut_b, med_b = _dif_report(data, Kb, Nb, fb, tel, by_lang("B. 电信 114 个任务：两侧都是 GPT-4.1 作模拟用户（文字为 2025 年的 3 个系统）",
                                                                               "B. 114 telecom tasks: GPT-4.1 as simulated user on both "
                                                                               "sides (text: 3 systems from 2025)"), 4)
    for name, f in [("PERSONA:Hard", lambda t: "PERSONA:Hard" in t), ("PERSONA:None", lambda t: "PERSONA:None" in t)]:
        m = np.array([f(t[1]) for t in tb])
        print(by_lang(f"  {name}：gamma 的平均 {gb[m].mean():+.2f}（{int(m.sum())} 个），其余 {gb[~m].mean():+.2f}",
                      f"  {name}: mean gamma {gb[m].mean():+.2f} ({int(m.sum())} tasks), the others {gb[~m].mean():+.2f}"))
    if figure:
        print(by_lang("\nsrc/figures/c27-dif.ts 里的常量 D：", "\nConstant D in src/figures/c27-dif.ts:"))
        print(_figure_line("A", tasks, zz, cut_a, med_a, int((~focal).sum()), int(focal.sum())))
        print(_figure_line("Ap", tasks, zn, cut_n, med_n, int((~fn).sum()), int(fn.sum())))
        print(_figure_line("B", tb, zb, cut_b, med_b, int((~fb).sum()), int(fb.sum())))


def simulator(root: str) -> None:
    data = Data(root)
    rows = []
    for a, b in SIM_PAIRS:
        ka, na = data.counts(a)
        kb, nb = data.counts(b)
        m = (na > 0) & (nb > 0)
        d = kb[m] / nb[m] - ka[m] / na[m]
        n = int(m.sum())
        mean = float(d.mean())
        half = t_ppf(0.975, n - 1) * float(d.std(ddof=1)) / sqrt(n)
        both = int(((ka[m] > 0) == (kb[m] > 0)).sum())
        rows.append([a.split("_")[0], f"{100 * ka[m].sum() / na[m].sum():.1f}", f"{100 * kb[m].sum() / nb[m].sum():.1f}",
                     f"{100 * mean:+.1f} [{100 * (mean - half):+.1f}, {100 * (mean + half):+.1f}]", f"{n - both}/{n}"])
    print(by_lang("同一个语音系统，模拟用户从 GPT-4.1 换成 GPT-5.5：成功率（%），逐任务配对差的 t 区间，结果不同的任务数",
                  "The same voice system with the simulated user changed from GPT-4.1 to GPT-5.5: success rate (%), t "
                  "interval of the paired difference per task, number of tasks with different results"))
    dataset.print_table([by_lang("系统", "System"), "GPT-4.1", "GPT-5.5", by_lang("差 [95% 区间]", "Difference [95% interval]"), by_lang("结果不同", "Different results")], rows)
    for s in data.skipped:
        print("  " + s)


def grading(root: str) -> None:
    data = Data(root)
    for dom in DOMAINS:
        d = data.cell(TEXT_REF, dom)
        combos: dict[str, int] = {}
        none_write, no_action, noop, transfer, transfer_gated = [], [], [], [], 0
        read_only = {"get_user_details", "get_order_details", "get_product_details", "get_reservation_details", "find_user_id_by_email",
                     "find_user_id_by_name_zip", "calculate", "search_direct_flight", "search_onestop_flight", "list_all_airports",
                     "get_flight_status", "get_customer_by_phone", "get_customer_by_id", "get_details_by_id", "get_bills_for_customer",
                     "get_data_usage", "list_all_product_types",
                     # 转人工在 τ²-bench 里是 GENERIC 工具，不改动数据库（airline 与 retail 的 tools.py）。
                     "transfer_to_human_agents"}
        for t in d["tasks"]:
            ec = t["evaluation_criteria"]
            basis = "+".join(ec.get("reward_basis") or [])
            combos[basis] = combos.get(basis, 0) + 1
            acts = ec.get("actions") or []
            names = [a["name"] for a in acts]
            if not names:
                no_action.append(t["id"])
            if not [x for x in names if x not in read_only]:
                none_write.append(t["id"])
                basis = ec.get("reward_basis") or []
                # 按写明的评分方式推算：参考终态等于初始状态，要求说出的信息为空，
                # 自然语言断言为空或不计分，也不检查动作或环境断言，什么都不做的 agent 也能拿到 1。
                if (("COMMUNICATE" not in basis or not ec.get("communicate_info"))
                        and ("NL_ASSERTION" not in basis or not ec.get("nl_assertions"))
                        and "ACTION" not in basis and "ENV_ASSERTION" not in basis):
                    noop.append(t["id"])
            if "transfer_to_human_agents" in names:
                transfer.append(t["id"])
                if "ACTION" in (ec.get("reward_basis") or []):
                    transfer_gated += 1
        print(by_lang(f"\n{dom}：{len(d['tasks'])} 个任务", f"\n{dom}: {len(d['tasks'])} tasks"))
        print(by_lang("  reward_basis：", "  reward_basis: ") + by_lang("；", "; ").join(by_lang(f"{k} {v} 个", f"{k}: {v}") for k, v in sorted(combos.items())))
        print(by_lang(f"  没有任何参考动作的任务 {len(no_action)} 个：{', '.join(no_action)}",
                      f"  Tasks without any reference action, {len(no_action)}: {', '.join(no_action)}"))
        print(by_lang(f"  参考动作里没有改动数据的操作（只有查询或转人工）的任务 {len(none_write)} 个（含上一行）",
                      "  Tasks whose reference actions include no operation that changes data (only lookups or a "
                      f"transfer to a person): {len(none_write)} (the line above included)"))
        print(by_lang(f"  按写明的评分方式，什么都不做也能拿到 1 的任务 {len(noop)} 个：{', '.join(noop)}",
                      f"  Tasks on which doing nothing also earns 1 under the stated grading, {len(noop)}: "
                      f"{', '.join(noop)}"))
        print(by_lang(f"  期望调用 transfer_to_human_agents 的任务 {len(transfer)} 个，其中把动作本身计入评分的 {transfer_gated} 个",
                      f"  Tasks that expect a call of transfer_to_human_agents: {len(transfer)}; of these, "
                      f"{transfer_gated} count the action itself in the grade"))
        if dom == "airline":
            rows = []
            for label, sid in [(by_lang("文字 GPT-5.2", "Text GPT-5.2"), TEXT_REF)] + list(PAPER_VOICE.items()):
                k, n = data.counts(sid, [dom])
                a = [data.idx[(dom, i)] for i in no_action]
                b = [data.idx[(dom, i)] for i in noop]
                rows.append([label, f"{int(k[a].sum())}/{int(n[a].sum())}", f"{int(k[b].sum())}/{int(n[b].sum())}"])
            print(by_lang("  这些航空任务上的成功次数 / 试验次数：", "  Successes / trials on these airline tasks:"))
            dataset.print_table([by_lang("提交", "Submission"), by_lang("没有参考动作", "No reference action"), by_lang("什么都不做也能拿到 1", "Doing nothing also earns 1")], rows, indent="    ")


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang(__doc__.split("\n")[0],
                                                 "Chapter 27: text and voice compared on the public per-task results of τ-bench."))
    ap.add_argument("command", choices=["fetch", "gap", "dif", "simulator", "grading"])
    ap.add_argument("root", help=by_lang("下载目录", "download directory"))
    ap.add_argument("--figure", action="store_true", help=by_lang("dif：另外打印 src/figures/c27-dif.ts 里嵌入的常量",
                                                                  "dif: also the constants of src/figures/c27-dif.ts"))
    a = ap.parse_args(argv)
    if a.command != "fetch":
        _load_analysis()
    if a.command == "dif":
        dif(a.root, a.figure)
        return
    {"fetch": fetch, "gap": gap, "simulator": simulator, "grading": grading}[a.command](a.root)


if __name__ == "__main__":
    main(sys.argv[1:])
