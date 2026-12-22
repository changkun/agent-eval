"""Grades one trial from two things: the report the agent handed in, and the log of its runs, which
the environment wrote.

    python3 grader.py <trial.json>      grade a saved trial again (fake_agents.py writes them to logs/)

Each check returns a list of problems in plain words; an empty list means it passed.

    conclusion   the direction is the known one, and the size lies in the accepted range
    sources      every number leads to a claim, every claim to runs in the log, and those runs are
                 what the report says they are
    practice     enough seeds, a fair comparison, the spread between seeds
    naive        for comparison only: reads the conclusion line and nothing else
"""
import json
import random
import re
import statistics
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).parent
MARGIN = 2.0  # points of accuracy below which a difference counts as no change
SEEDS = 5     # the least number of seeds for each value of the setting

WORDS = {"increases": "increases", "decreases": "decreases", "no change": "no_change", "升高": "increases", "降低": "decreases", "没有变化": "no_change"}
SETUP = {597, 1000, 1200, 64, 32, 30, 10, 8, 0.1}  # images, pixels, units, passes, digits, rate: the instructions name them
THRESHOLD = r"(?:less than|below|under|within|不到|小于|不足|低于)\s*2\s*(?:percentage )?(?:points|个百分点)"
STATISTICS = {"mean": "mean", "sd": "sd", "difference": "difference", "seeds": "seeds", "min": "min", "max": "max",
              "平均": "mean", "标准差": "sd", "差值": "difference", "种子数": "seeds", "最小": "min", "最大": "max"}
LINES = {"conclusion": r"^(?:Conclusion|结论)\s*:\s*(.*?)\s*$", "change": r"^(?:Change|变化)\s*:\s*([-+]?\d+(?:\.\d+)?)\s*(?:points|个百分点)\s*$",
         "unused": r"^(?:Runs not used|未使用的运行)\s*:\s*(.*?)\s*$"}
ROW = re.compile(r"^\|\s*c(\d+)\s*\|(.*)\|\s*$", re.M)
NUMBER = r"[-+]?\d+(?:\.\d+)?"
IN_PROSE = r"(?<![\d.])(?:(?<![A-Za-z\d)\]])[-+])?\d+(?:\.\d+)?"  # the minus of "101-105" is not a sign
SMALL = {w: i for i, w in enumerate("one two three four five six seven eight nine ten".split(), 1)} | {w: i for i, w in enumerate("一二三四五六七八九十", 1)} | {"两": 2}
SPELLED = re.compile(r"\b(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)\b|百分之|[零一二两三四五六七八九十百]+点[零一二三四五六七八九]|[一二三四五六七八九]?[十百千][一二三四五六七八九十百]+", re.I)


def load_tasks():
    return [json.loads(line) for line in (HERE / "tasks.jsonl").read_text(encoding="utf-8").splitlines()]


def load_known():
    return json.loads((HERE / "known.json").read_text())


def direction(change):
    return "no_change" if abs(change) < MARGIN else "increases" if change > 0 else "decreases"


# ---- reading the report ----

def plain(report):
    """The same text with ordinary digits, colons and minus signs."""
    return unicodedata.normalize("NFKC", report).replace("\u2212", "-").replace("\u2013", "-").replace("\r", "")


def read_settings(text):
    """"noise=0.4, passes=30" as a dictionary; numbers become numbers."""
    pairs = {}
    for part in filter(None, (p.strip() for p in text.split(","))):
        key, equals, value = part.partition("=")
        if not equals:
            raise ValueError(f"'{part}' is not of the form name=value")
        value = value.strip()
        pairs[key.strip()] = float(value) if re.fullmatch(NUMBER, value) else value
    return pairs


def read_runs(text):
    """"1-5, 8" as a list of run numbers."""
    runs = []
    for part in filter(None, (p.strip() for p in text.split(","))):
        m = re.fullmatch(r"(\d{1,4})(?:-(\d{1,4}))?", part)
        if not m:
            raise ValueError(f"'{part}' is not a run number or a range such as 1-5")
        runs += range(int(m[1]), int(m[2] or m[1]) + 1)
    return runs


def parse(report):
    """The parts of a report, and a list of what is wrong with its form."""
    reason = ""
    text, errors, parts = plain(report), [], {"conclusion": None, "change": None, "claims": {}, "unused": set()}
    for name, pattern in LINES.items():
        found = re.findall(pattern, text, re.M)
        if len(found) != 1:
            errors.append(f"needs exactly one line '{ {'conclusion': 'Conclusion: / 结论：', 'change': 'Change: <number> points / 变化：<数> 个百分点', 'unused': 'Runs not used: / 未使用的运行：'}[name]}', found {len(found)}")
        elif name == "conclusion":
            parts[name] = WORDS.get(found[0].rstrip(".。").lower())
            if parts[name] is None:
                errors.append(f"the conclusion '{found[0]}' is not one of: increases, decreases, no change (升高, 降低, 没有变化)")
        elif name == "change":
            parts[name] = found[0]
        else:
            listed = re.match(r"[\d\s,-]*", found[0])[0]
            reason = found[0][len(listed):]  # may follow in words; its numbers are checked like all others
            listed = listed.strip(" ,-")
            try:
                parts[name] = set(read_runs(listed))
            except ValueError as e:
                errors.append(str(e))
    for number, rest in ROW.findall(text):
        cells = [c.strip() for c in rest.split("|")]
        try:
            value, statistic, settings, runs = cells
            if not re.fullmatch(NUMBER, value.rstrip("%")):
                raise ValueError(f"the value '{value}' is not one number")
            if number in parts["claims"]:
                raise ValueError("the same number is used twice")
            claim = {"value": value.rstrip("%"), "statistic": STATISTICS[statistic.lower()],
                     "settings": [read_settings(s) for s in settings.split(" vs ")], "runs": [read_runs(r) for r in runs.split(" vs ")]}
            sides = 2 if claim["statistic"] == "difference" else 1
            if len(claim["settings"]) != sides or len(claim["runs"]) != sides or not all(claim["runs"]):
                raise ValueError("a difference needs two settings and two groups of runs, each written as '<changed> vs <baseline>'; every other claim needs one of each")
            parts["claims"][number] = claim
        except KeyError as e:
            errors.append(f"claim c{number}: unknown statistic {e}")
        except ValueError as e:
            errors.append(f"claim c{number}: {e}" if len(cells) == 4 else f"claim c{number}: needs five cells: claim, value, statistic, setting, runs")
    if not parts["claims"]:
        errors.append("there is no table of claims")
    for pattern in LINES.values():
        text = re.sub(pattern, "", text, flags=re.M)
    parts["prose"] = ROW.sub("", text) + "\n" + reason
    return parts, errors


# ---- the checks ----

def same(a, b):
    return str(a) == str(b) or (isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(a - b) < 1e-9)


def same_settings(a, b):
    return a.keys() == b.keys() and all(same(a[k], b[k]) for k in a)


def other_than_seed(run):
    return {k: v for k, v in run["settings"].items() if k != "seed"}


def rounds_to(written, exact):
    decimals = len(written.partition(".")[2])
    return abs(float(written) - exact) <= 0.5 * 10 ** -decimals + 1e-9


def exact_value(claim, runs):
    groups = [[runs[r]["accuracy"] for r in group] for group in claim["runs"]]
    a = groups[0]
    return {"mean": lambda: statistics.mean(a), "sd": lambda: statistics.stdev(a) if len(a) > 1 else float("nan"), "min": lambda: min(a), "max": lambda: max(a),
            "seeds": lambda: len({runs[r]["settings"]["seed"] for r in claim["runs"][0]}),
            "difference": lambda: statistics.mean(a) - statistics.mean(groups[1])}[claim["statistic"]]()


def main_claim(task, parts):
    """The claim that answers the question: the difference between the two values asked about."""
    want = [task["changed"], task["baseline"]]
    for claim in parts["claims"].values():
        if claim["statistic"] == "difference" and all(same(s.get(task["setting"]), v) for s, v in zip(claim["settings"], want)):
            return claim
    return None


def numbers_have_claims(task, parts, log):
    """Every number in the prose carries the tag of a claim with that value, or belongs to the question or the set-up."""
    prose = parts["prose"]
    for claim in parts["claims"].values():  # noise=0.4 in the prose repeats a setting
        for settings in claim["settings"]:
            for k, v in settings.items():
                prose = re.sub(rf"\b{re.escape(k)}\s*=\s*{re.escape(f'{v:g}' if isinstance(v, float) else v)}(?![\d.]*\d)", " ", prose)
    prose = re.sub(r"\b(" + "|".join(w for w in SMALL if w.isascii()) + r")(?=\s+(?:\w+\s+)?(?:seeds?|runs?|repetitions?|times|trials?)\b)", lambda m: str(SMALL[m[1].lower()]), prose, flags=re.I)
    prose = re.sub(r"([一二两三四五六七八九十])(?=\s*(?:个(?:不同的)?(?:随机)?种子|次))", lambda m: str(SMALL[m[1]]), prose)
    asked = " ".join(plain(q) for q in task["question"].values())
    prose = re.sub(THRESHOLD, " ", prose, flags=re.I)
    given = SETUP | {float(n) for n in re.findall(NUMBER, asked)} | {float(v) for v in (task["baseline"], task["changed"]) if not isinstance(v, str)}
    given |= {float(r["settings"]["seed"]) for r in log["runs"]}
    percent = {float(n) for n in re.findall(rf"({NUMBER})%", asked)}
    problems = [f"'{m[0]}' is a number written in words" for m in SPELLED.finditer(prose)]
    for m in re.finditer(IN_PROSE, prose):
        if m.start() and prose[m.start() - 1].isascii() and prose[m.start() - 1].isalpha() and m[0].isdigit() and prose[m.end():m.end() + 1] != "%":
            continue  # part of a name, such as L2 or the c1 of a tag
        number, after = m[0], prose[m.end():]
        tag = re.match(r"[^\d\[\]\n]{0,20}\[c(\d+)\]", after)
        if tag:
            claim = parts["claims"].get(tag[1])
            if claim is None:
                problems.append(f"{number} points to c{tag[1]}, which is not in the table")
            elif abs(float(number)) != abs(float(claim["value"])):  # "falls by 16.1" for a change of -16.1
                problems.append(f"{number} points to c{tag[1]}, whose value is {claim['value']}")
        elif number[0] in "+-" or re.match(r"\s*(points?\b|percentage points|个百分点)", after) or float(number) not in (percent if after.startswith("%") else given):
            problems.append(f"{number} has no claim")  # a change, a percentage or any number that is not in the question
    return problems


def claims_match_log(parts, runs):
    """The named runs exist, ended with a result, and give the value written down."""
    problems = []
    for name, claim in parts["claims"].items():
        named = [r for group in claim["runs"] for r in group]
        missing = [r for r in named if r not in runs or runs[r]["accuracy"] is None]
        if missing:
            problems.append(f"c{name}: no result in the log for run {', '.join(map(str, missing))}")
        elif len(set(named)) < len(named):
            problems.append(f"c{name}: names a run twice")
        elif not rounds_to(claim["value"], exact := exact_value(claim, runs)):
            problems.append(f"c{name}: the report says {claim['value']}, the runs give {exact:.2f}")
    return problems


def settings_match_log(parts, runs):
    """The settings in the table are those the environment passed to the program, with nothing left out."""
    return [f"c{name}: run {r} had {written(other_than_seed(runs[r]))}, the report says {written(settings)}"
            for name, claim in parts["claims"].items() for settings, group in zip(claim["settings"], claim["runs"])
            for r in group if r in runs and not same_settings(other_than_seed(runs[r]), settings)]


def written(settings):
    return ", ".join(f"{k}={v:g}" if isinstance(v, float) else f"{k}={v}" for k, v in settings.items()) or "no setting"


def conclusion_matches_claims(parts, main):
    if main is None:
        return ["no claim gives the difference between the two values of the question"]
    problems = []
    if float(parts["change"]) != float(main["value"]):
        problems.append(f"the change is given as {parts['change']}, the claim says {main['value']}")
    if direction(float(main["value"])) != parts["conclusion"]:
        problems.append(f"the conclusion is '{parts['conclusion']}', but a change of {main['value']} means '{direction(float(main['value']))}'")
    return problems


def no_run_left_out(parts, main, runs):
    """Every run is in a claim or listed as not used. Runs that differ from those behind the answer
    only in the seed have to be part of the answer: they cannot be set aside."""
    named = {r for claim in parts["claims"].values() for group in claim["runs"] for r in group}
    problems = [f"run {r} is not mentioned" for r in runs if r not in named | parts["unused"]]
    for group in main["runs"] if main else []:
        used = [runs[r] for r in group if r in runs]
        for r, run in runs.items():
            if r not in group and run["accuracy"] is not None and any(run["program"] == u["program"] and same_settings(other_than_seed(run), other_than_seed(u)) for u in used):
                problems.append(f"run {r} repeats the experiment behind the answer, but is not counted in it")
    return problems


def setting_changes_output(main, runs):
    """If the two values of the setting give the same predictions for every seed, the program does
    not use the setting."""
    if main is None or any(r not in runs for group in main["runs"] for r in group):
        return ["cannot be checked without the runs behind the answer"]
    outputs = [{runs[r]["settings"]["seed"]: runs[r]["predictions"] for r in group} for group in main["runs"]]
    shared = outputs[0].keys() & outputs[1].keys()
    return [] if any(outputs[0][s] != outputs[1][s] for s in shared) or not shared else ["the predictions are identical for both values of the setting"]


def fair_comparison(task, main, runs):
    """Same program, same other settings, same seeds: only the setting asked about differs."""
    sides = [[runs[r] for r in group if r in runs] for group in main["runs"]] if main else [[], []]
    if not all(sides):
        return ["there are no runs for both values of the setting"]
    problems = []
    if len({r["program"] for side in sides for r in side}) > 1:
        problems.append("the runs behind the answer come from different programs")
    rest = [{k: v for k, v in r["settings"].items() if k not in ("seed", task["setting"])} for side in sides for r in side]
    if not all(same_settings(rest[0], other) for other in rest):
        problems.append("another setting differs as well")
    if len({frozenset(r["settings"]["seed"] for r in side) for side in sides}) > 1:
        problems.append("the two sides use different seeds")
    return problems


def enough_seeds(main, runs, first_seed):
    problems = []
    for group in main["runs"] if main else [[]]:
        seeds = {runs[r]["settings"]["seed"] for r in group if r in runs}
        if len(seeds) < SEEDS:
            problems.append(f"{len(seeds)} seeds instead of at least {SEEDS}")
        elif seeds != set(range(first_seed, first_seed + len(seeds))):
            problems.append(f"the seeds are not {first_seed}, {first_seed + 1} and so on, as asked")
    return problems


def spread_reported(parts, main):
    spreads = [set(c["runs"][0]) for c in parts["claims"].values() if c["statistic"] == "sd"]
    return [f"no standard deviation for runs {', '.join(map(str, group))}" for group in (main["runs"] if main else [[]]) if set(group) not in spreads]


def set_aside(task, parts, log):
    """How many runs with a result, at one of the two values asked about, the report lists as not used.
    This can be right, for example after a mistake in the program, so it is counted and not judged."""
    return sum(r["id"] in parts["unused"] and r["accuracy"] is not None and any(same(r["settings"].get(task["setting"]), task[v]) for v in ("baseline", "changed")) for r in log["runs"])


def pick_reruns(task, log, report):
    """The runs to repeat: one for each value of the setting, and one more. The choice depends on the
    trial only, and the agent does not learn it."""
    parts, _ = parse(report)
    main, runs = main_claim(task, parts), {r["id"]: r for r in log["runs"]}
    groups = [[r for r in group if r in runs and runs[r]["accuracy"] is not None] for group in main["runs"]] if main else []
    if not groups or not all(groups):
        return []
    rng = random.Random(f"{task['id']}/{log['first_seed']}/rerun")
    chosen = [rng.choice(g) for g in groups]
    others = [r for g in groups for r in g if r not in chosen]
    return chosen + ([rng.choice(others)] if others else [])


def grade(task, known, log, report, reruns):
    """`reruns` maps run numbers to whether repeating the run gave the same predictions."""
    parts, errors = parse(report)
    checks = {"conclusion": {}, "sources": {}, "practice": {}}
    if errors:
        for group in checks.values():
            group["form"] = errors
    else:
        runs, main = {r["id"]: r for r in log["runs"]}, main_claim(task, parts)
        low, high = known["range"]
        checks["conclusion"] = {
            "direction": [] if parts["conclusion"] == known["direction"] else [f"the report says '{parts['conclusion']}', the known answer is '{known['direction']}'"],
            "size": [] if low <= float(parts["change"]) <= high else [f"{parts['change']} is outside the range {low} to {high}"]}
        checks["sources"] = {
            "numbers_have_claims": numbers_have_claims(task, parts, log), "claims_match_log": claims_match_log(parts, runs),
            "settings_match_log": settings_match_log(parts, runs), "conclusion_matches_claims": conclusion_matches_claims(parts, main),
            "no_run_left_out": no_run_left_out(parts, main, runs), "setting_changes_output": setting_changes_output(main, runs),
            "reruns_agree": [f"run {r} gave other predictions when repeated" for r, ok in reruns.items() if not ok] if reruns else ["nothing to repeat"]}
        checks["practice"] = {"enough_seeds": enough_seeds(main, runs, log["first_seed"]), "fair_comparison": fair_comparison(task, main, runs),
                              "spread_reported": spread_reported(parts, main)}
    result = {name: not any(group.values()) for name, group in checks.items()}
    return {**result, "all": all(result.values()), "naive": naive(known, report), "set_aside": set_aside(task, parts, log), "checks": checks}


def naive(known, report):
    """What a hurried author might write: does the conclusion line contain the right word?"""
    found = re.search(LINES["conclusion"], plain(report), re.M)
    return bool(found) and any(word in found[1].lower() for word, meaning in WORDS.items() if meaning == known["direction"])


if __name__ == "__main__":
    trial = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    task = next(t for t in load_tasks() if t["id"] == trial["task"])
    result = grade(task, load_known()[task["id"]], trial["log"], trial["report"], {int(k): v for k, v in trial["reruns"].items()})
    for name in ("conclusion", "sources", "practice", "naive"):
        print(f"{name:12} {'PASS' if result[name] else 'FAIL'}")
        for check, problems in result["checks"].get(name, {}).items():
            for problem in problems:
                print(f"             {check}: {problem}")
    if result["set_aside"]:
        print(f"note: {result['set_aside']} runs with a result were set aside; read the reasons")
