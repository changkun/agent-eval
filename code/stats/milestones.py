"""第 30 章：没有完成条件的任务，按定期的检查点评分。

长期经营项目（data/operations）没有完成条件。检查点问的是只用逐日资金（daily.csv）就能回答的
问题，默认的检查是“过去 30 天是否赚了钱”：第 d 天的资金高于第 d − 30 天的资金（第 30 天与起始
资金比）。--check baseline 换一种检查：第 d 天的资金高于基线在同一天的值。基线与 trials.csv 的
beat_baseline 用的是同一个数：tasks.csv 列出的期末基线 baseline_final（什么都不做、只付固定成本
时的期末资金）；第 d 天的值从起始资金 start_funds 按天均匀走到它，即起始资金 + (baseline_final −
起始资金) × d / days；中间各天这样取是本书的选择。列出的基线没有算错时，这就是起始资金 − d ×
每日固定成本；第 days 天（365）的结果与 beat_baseline 逐次相同。列出的基线算错的情景，这个检查与
beat_baseline 一起错，第 10 章的练习核对的就是这一列。

两种检查共用的记法，与第 30 章的图相同：
  - 在第 d 天之前破产的试验，这个检查点没通过；
  - 被基础设施错误中断的试验，从中断那天起不计入，既不算通过，也不算没通过；
  - 通过的比例先在每个情景内求，再对情景平均（第 5 章的估计对象），区间以情景为单位（第 15 章）。

每个检查点给出两种 95% 区间：
  Wilson   第 14 章的规则，第 30 章的图用的：把均值当作比例，样本量取情景数；通过或没通过按情景
           数折算只有 0 到 2 次时改用精确区间，20 个情景全部通过时下限是 0.025 的 1/20 次方（约 83%）。
  t 区间   作对照：情景比例的均值 ± t 分位数（自由度为情景数减 1）× 标准差 / √情景数，截在 0 和 1；
           情景比例全都相同时（例如全部通过）没有 t 区间，改用精确区间。它比 Wilson 窄，第 14 章
           只在任务多时用它。
标 * 的是精确区间。

每个系统的表后列出有效试验（跑完一年或破产的试验）中在某个检查点没通过的次数，以及其中在
之后的检查点又通过了的次数。--a 与 --b 比较两个系统：每个情景内两者通过比例之差，对情景求
配对的 t 区间。

用法：
  python3 code/stats/milestones.py data/operations
  python3 code/stats/milestones.py data/operations --a M2-H1 --b M2-H1+
  python3 code/stats/milestones.py data/operations --check baseline
  python3 code/stats/milestones.py data/operations --days 30,60,90,120 --systems M3-H1
"""

from __future__ import annotations

import argparse
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dataset
from intervals import clopper_pearson, rule_interval, t_interval
from lang import by_lang

CHECKS = (30, 90, 180, 270, 365)
WINDOW = 30


def daily_series(ds: dataset.Dataset) -> dict[tuple[str, str, int], np.ndarray]:
    """每次试验按天排好的资金：键是（系统, 情景, 种子）。破产或中断之后没有行。"""
    d = ds.daily
    rows: dict[tuple[str, str, int], list[tuple[int, float]]] = {}
    for s, task, trial, day, funds in zip(d["system"], d["task"], d["trial"], d["day"], d["funds"]):
        rows.setdefault((str(s), str(task), int(trial)), []).append((int(day), float(funds)))
    return {k: np.array([f for _, f in sorted(v)]) for k, v in rows.items()}


def baseline_on(d: int, start: float, listed: float, days: int) -> float:
    """第 d 天的基线：从起始资金按天均匀走到列出的期末基线；第 days 天就是列出的数本身。"""
    return listed if d == days else start + (listed - start) * d / days


def passes(funds: np.ndarray, infra: bool, d: int, start: float, listed: float, days: int, check: str,
           window: int) -> bool | None:
    """第 d 天的检查点：通过为 True，没通过为 False，被基础设施错误中断、没有答案为 None。"""
    if len(funds) < d:
        return None if infra else False
    if check == "baseline":
        return bool(funds[d - 1] > baseline_on(d, start, listed, days))
    before = start if d <= window else funds[d - window - 1]
    return bool(funds[d - 1] > before)


def trials_of(ds: dataset.Dataset, system: str, days: list[int], check: str, window: int,
              series: dict[tuple[str, str, int], np.ndarray]) -> list[dict]:
    """一个系统的每次试验：情景、是否被基础设施错误中断、每个检查点的结果。"""
    t = ds.trials
    start = dict(zip(ds.tasks["task"], ds.tasks["start_funds"].astype(float)))
    listed = dict(zip(ds.tasks["task"], ds.tasks["baseline_final"].astype(float)))
    length = dict(zip(ds.tasks["task"], ds.tasks["days"].astype(int)))
    keep = dataset.main_block(ds) & (t["system"] == system)
    out = []
    for task, trial, err in zip(t["task"][keep], t["trial"][keep], t["infra_error"][keep]):
        funds = series.get((system, str(task), int(trial)), np.array([]))
        infra = err != ""
        out.append({"task": str(task), "infra": infra,
                    "pass": [passes(funds, infra, d, start[task], listed[task], length[task], check, window)
                             for d in days]})
    return out


def scenario_shares(trials: list[dict], j: int) -> dict[str, float]:
    """第 j 个检查点上每个情景内通过的比例，只算有答案的试验；一个也没有的情景不列。"""
    known: dict[str, list[bool]] = {}
    for tr in trials:
        if tr["pass"][j] is not None:
            known.setdefault(tr["task"], []).append(tr["pass"][j])
    return {task: sum(v) / len(v) for task, v in known.items()}


def t_or_exact(x: np.ndarray, level: float) -> tuple[float, float, bool]:
    """作对照的区间：情景比例的 t 区间，截在 0 和 1；比例全都相同时用精确区间（标 *）。"""
    g, m = len(x), float(np.mean(x))
    if g > 1 and float(np.std(x, ddof=1)) > 0:
        lo, hi = t_interval(x, level)
        return max(0.0, lo), min(1.0, hi), False
    lo, hi = clopper_pearson(m * g, g, level)
    return lo, hi, True


def recoveries(trials: list[dict]) -> tuple[int, int, int]:
    """有效试验数、在某个检查点没通过的次数、其中在之后的检查点又通过的次数。"""
    valid = [tr for tr in trials if not tr["infra"]]
    failed = recovered = 0
    for tr in valid:
        if False not in tr["pass"]:
            continue
        failed += 1
        i = tr["pass"].index(False)
        recovered += any(v is True for v in tr["pass"][i + 1:])
    return len(valid), failed, recovered


def ci(lo: float, hi: float, exact: bool) -> str:
    return f"[{lo:.3f}, {hi:.3f}]" + ("*" if exact else "")


def table(trials: list[dict], days: list[int], level: float) -> tuple[list[list], bool]:
    rows, cells = [], []
    for j, d in enumerate(days):
        x = np.array(list(scenario_shares(trials, j).values()))
        if len(x) == 0:
            cells.append((d, None))
            continue
        m, g = float(x.mean()), len(x)
        cells.append((d, (m, g, t_or_exact(x, level), rule_interval(m, g, level),
                          sum(tr["pass"][j] is not None for tr in trials))))
    mark = any(c and (c[2][2] or c[3][2]) for _, c in cells)
    for d, c in cells:
        if c is None:
            rows.append([by_lang(f"第 {d} 天", f"Day {d}"), "—", "", "", 0, 0])
            continue
        m, g, (tlo, thi, tex), (wlo, whi, wex), n = c
        rows.append([by_lang(f"第 {d} 天", f"Day {d}"), f"{m:.3f}", ci(wlo, whi, wex), ci(tlo, thi, tex), g, n])
    return rows, mark


def compare(ds: dataset.Dataset, a: str, b: str, days: list[int], check: str, window: int, level: float,
            series: dict[tuple[str, str, int], np.ndarray]) -> None:
    ta = trials_of(ds, a, days, check, window, series)
    tb = trials_of(ds, b, days, check, window, series)
    pct = f"{level * 100:g}%"
    print(by_lang(f"{b} 与 {a}：每个情景内通过比例之差（{b} − {a}），对情景求配对的 {pct} t 区间",
                  f"{b} and {a}: difference in the share passed within each scenario ({b} − {a}), with a paired {pct} t "
                  "interval over scenarios"))
    rows = []
    for j, d in enumerate(days):
        sa, sb = scenario_shares(ta, j), scenario_shares(tb, j)
        both = [task for task in sa if task in sb]
        if not both:
            rows.append([by_lang(f"第 {d} 天", f"Day {d}"), "—", "—", "—", "", 0])
            continue
        diff = np.array([sb[task] - sa[task] for task in both])
        m = float(diff.mean())
        if len(diff) > 1 and float(np.std(diff, ddof=1)) > 0:
            lo, hi = t_interval(diff, level)
            span, zero = f"{m:+.3f} [{lo:+.3f}, {hi:+.3f}]", by_lang("含 0", "contains 0") if lo <= 0 <= hi else by_lang("不含 0", "without 0")
        else:
            span, zero = by_lang(f"{m:+.3f}（每个情景的差都相同，没有 t 区间）",
                                 f"{m:+.3f} (the same difference in every scenario, no t interval)"), ""
        rows.append([by_lang(f"第 {d} 天", f"Day {d}"), f"{np.mean([sa[task] for task in both]):.3f}",
                     f"{np.mean([sb[task] for task in both]):.3f}", span, zero, len(both)])
    dataset.print_table([by_lang("检查点", "Checkpoint"), a, b, by_lang(f"差 [{pct} 区间]", f"Difference [{pct} interval]"), "", by_lang("情景", "Scenarios")], rows)
    print(by_lang("  两个系统都有答案的情景才配对；被基础设施错误中断、没有答案的试验不计入情景内的比例。",
                  "  Only scenarios with an answer from both systems are paired; trials interrupted by an "
                  "infrastructure error and without an answer are not counted in the share within the scenario."))


def main(argv: list[str]) -> None:
    ap = argparse.ArgumentParser(description=by_lang("长期经营项目的定期检查点：每个检查点通过的比例与区间（第 30 章）。",
                                                     "Regular checkpoints of the long-running business project: share "
                                                     "passed and interval at each checkpoint (Chapter 30)."))
    ap.add_argument("project", help=by_lang("项目目录：data/operations（要有逐日资金 daily.csv）",
                                            "project directory: data/operations (needs the daily funds, daily.csv)"))
    ap.add_argument("--check", choices=("earn", "baseline"), default="earn",
                    help=by_lang("earn：过去 30 天是否赚了钱（默认）；baseline：资金是否高于空操作基线在同一天的值，"
                                 "这一天的基线从起始资金按天均匀走到 tasks.csv 列出的 baseline_final（本书的取法）",
                                 "earn: whether the last 30 days made money (default); baseline: whether the funds are "
                                 "above the no-op baseline on the same day, with the baseline moving evenly day by day "
                                 "from the starting funds to the baseline_final in tasks.csv (this book's convention)"))
    ap.add_argument("--days", default=",".join(str(d) for d in CHECKS), help=by_lang("检查点所在的天，逗号分隔（默认 30,90,180,270,365）",
                                                                                     "days of the checkpoints, separated by commas "
                                                                                     "(30,90,180,270,365 by default)"))
    ap.add_argument("--window", type=int, default=WINDOW, help=by_lang("earn 检查回看的天数（默认 30）",
                                                                       "number of days the earn check looks back (30 by default)"))
    ap.add_argument("--systems", help=by_lang("只看这些系统，逗号分隔，例如 M3-H1",
                                              "only these systems, separated by commas, for example M3-H1"))
    ap.add_argument("--a", help=by_lang("配对比较的第一个系统", "first system of the paired comparison"))
    ap.add_argument("--b", help=by_lang("配对比较的第二个系统", "second system of the paired comparison"))
    ap.add_argument("--level", type=float, default=0.95, help=by_lang("区间的置信水平（默认 0.95）",
                                                                      "confidence level of the interval (0.95 by default)"))
    a = ap.parse_args(argv)

    ds = dataset.load(a.project)
    if ds.project != "operations":
        dataset.fail(by_lang(f"milestones.py 只读长期经营项目（data/operations）的逐日资金 daily.csv；{ds.project} 项目没有逐日记录。",
                             "milestones.py reads only the daily funds, daily.csv, of the long-running business "
                             f"project (data/operations); project {ds.project} has no daily records."))
    if ds.daily is None:
        dataset.fail(by_lang(f"{ds.path} 下没有 daily.csv（逐日资金：system、task、trial、day、funds），检查点无从计算。",
                             f"{ds.path} has no daily.csv (daily funds: system, task, trial, day, funds), so the "
                             "checkpoints cannot be computed."))
    try:
        days = sorted({int(x) for x in a.days.split(",") if x.strip()})
    except ValueError:
        dataset.fail(by_lang(f"--days 要写成逗号分隔的天数，例如 30,90,180；收到的是 {a.days}。",
                             f"--days takes days separated by commas, for example 30,90,180; got {a.days}."))
    if not days or days[0] < 1:
        dataset.fail(by_lang("--days 的天数要从 1 起。", "the days in --days start at 1."))
    last = int(ds.tasks["days"].astype(int).min())
    if days[-1] > last:
        dataset.fail(by_lang(f"--days 的天数不能超过模拟的最后一天，第 {last} 天（tasks.csv 的 days）；收到的是 {days[-1]}。"
                             "那以后没有逐日资金，检查点无从计算。",
                             f"the days in --days cannot go beyond the last day of the simulation, day {last} (days in "
                             f"tasks.csv); got {days[-1]}. There are no daily funds after that, so the checkpoints "
                             "cannot be computed."))
    if a.window < 1:
        dataset.fail(by_lang("--window 至少是 1 天。", "--window is at least 1 day."))
    if bool(a.a) != bool(a.b):
        dataset.fail(by_lang("配对比较要同时给出 --a 与 --b。", "a paired comparison needs both --a and --b."))
    names = dataset.system_names(ds)
    systems = [s.strip() for s in a.systems.split(",")] if a.systems else names
    for s in systems + [x for x in (a.a, a.b) if x]:
        if s not in names:
            dataset.fail(by_lang(f"没有被测系统 {s}；这个项目的系统是 {'、'.join(names)}。",
                                 f"no system {s}; the systems of this project are {', '.join(names)}."))

    series = daily_series(ds)
    pct = f"{a.level * 100:g}%"
    head = by_lang("资金是否高于空操作基线", "are the funds above the no-op baseline") if a.check == "baseline" else by_lang(f"过去 {a.window} 天是否赚了钱",
                                                               f"did the last {a.window} days make money")
    print(by_lang(f"{ds.name}：定期检查点“{head}”（{ds.data_label}；主设计）",
                  f'{ds.name}: regular checkpoint "{head}" ({ds.data_label}; main design)'))
    if a.check == "baseline":
        print(by_lang("第 d 天通过：第 d 天的资金高于基线在同一天的值。基线从起始资金按天均匀走到 tasks.csv 列出的期末基线",
                      "Pass on day d: the funds on day d are above the baseline on the same day. The baseline moves "
                      "evenly day by day from the starting funds to the final baseline in tasks.csv,"))
        print(by_lang("baseline_final，这是本书的取法；列出的基线没有算错时，它就是起始资金 − d × 每日固定成本。第 365 天与",
                      "baseline_final; this is the book's convention. When the listed baseline is not miscalculated, "
                      "it equals starting funds − d × daily fixed cost. Day 365 is"))
        print(by_lang("beat_baseline 相同。", "the same as beat_baseline."))
    else:
        print(by_lang(f"第 d 天通过：第 d 天的资金高于第 d − {a.window} 天的资金（第 {a.window} 天及以前与起始资金比）。",
                      f"Pass on day d: the funds on day d are above those on day d − {a.window} (up to day {a.window}, "
                      "compared with the starting funds)."))
    print(by_lang("在第 d 天之前破产的试验记为没通过；被基础设施错误中断的试验从中断那天起不计入。",
                  "A trial that went bankrupt before day d counts as not passed; a trial interrupted by an "
                  "infrastructure error is not counted from that day on."))
    print(by_lang("通过的比例先在每个情景内求，再对情景平均；区间以情景为单位。Wilson 是第 14 章的规则、第 30 章",
                  "The share passed is computed within each scenario first and then averaged over scenarios; the "
                  "interval takes the scenario as the unit. Wilson is the rule of Chapter 14; the figure of Chapter 30"))
    print(by_lang("的图用的（均值当作比例，样本量取情景数）；t 区间对情景比例求，较窄，作对照。",
                  "uses it too (the mean taken as a proportion, with the number of scenarios as the sample size); the "
                  "t interval over the scenario shares is narrower and serves for comparison."))

    if a.a:
        print()
        compare(ds, a.a, a.b, days, a.check, a.window, a.level, series)
        return

    for s in systems:
        trials = trials_of(ds, s, days, a.check, a.window, series)
        valid, failed, recovered = recoveries(trials)
        print()
        print(by_lang(f"{s}：{len(trials)} 次试验，{len(trials) - valid} 次被基础设施错误中断，{valid} 次有效（跑完一年或破产）",
                      f"{s}: {len(trials)} trials, {len(trials) - valid} interrupted by infrastructure errors, {valid} "
                      "valid (ran the whole year or went bankrupt)"))
        rows, mark = table(trials, days, a.level)
        dataset.print_table([by_lang("检查点", "Checkpoint"), by_lang("通过的比例", "Share passed"), by_lang(f"Wilson（{pct}）", f"Wilson ({pct})"), by_lang(f"t 区间（{pct}）", f"t interval ({pct})"), by_lang("情景", "Scenarios"), by_lang("计入的试验", "Trials counted")], rows)
        if mark:
            print(by_lang("  * 精确区间：Wilson 一列在通过或没通过按情景数折算只有 0 到 2 次时改用（第 14 章）；t 一列在情景比例全都相同时改用。",
                          "  * exact interval: in the Wilson column when passes or non-passes, converted to scenarios, "
                          "number only 0 to 2 (Chapter 14); in the t column when all scenario shares are the same."))
        print(by_lang(f"  {valid} 次有效试验中，{failed} 次在某个检查点没有通过，其中 {recovered} 次在之后的检查点又通过了。",
                      f"  Of {valid} valid trials, {failed} failed some checkpoint, and {recovered} of these passed "
                      "again at a later one."))


if __name__ == "__main__":
    main(sys.argv[1:])
