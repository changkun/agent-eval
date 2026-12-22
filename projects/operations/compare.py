"""Compare two systems on the same scenarios and seeds.

    python3 compare.py logs/<run A> logs/<run B>

Each folder holds the log of one run. The difference B - A is taken trial by trial, averaged
within each scenario, and the interval is a t interval over the scenarios: two trials of one
scenario are not two independent pieces of evidence (chapters 14 and 17 of the book).
"""
import math
import sys
from pathlib import Path
from statistics import mean, median, stdev

from inspect_ai.log import read_eval_log


def t_quantile(p, df):
    """The t distribution's quantile for p > 0.5, by adding up its density."""
    density = lambda x: math.exp(math.lgamma((df + 1) / 2) - math.lgamma(df / 2)) / math.sqrt(df * math.pi) * (1 + x * x / df) ** (-(df + 1) / 2)
    x, total, step = 0.0, 0.5, 0.0005
    while total < p:
        total += step * density(x + step / 2)
        x += step
    return x


def newest(folder):
    """The last log of a folder that ran to its end; `inspect eval-retry` leaves the interrupted one beside it."""
    for file in sorted(Path(folder).glob("*.eval"), reverse=True):
        log = read_eval_log(str(file))
        if log.status == "success":
            return log
    sys.exit(f"no finished run in {folder}")


def by_trial(log):
    return {(s.id, s.epoch): s.scores["money"].metadata for s in log.samples if "money" in (s.scores or {})}


def paired(a, b):
    """Differences per scenario over the trials both systems have."""
    found = {}
    for key in sorted(a.keys() & b.keys()):
        found.setdefault(key[0], []).append(b[key]["above_baseline"] - a[key]["above_baseline"])
    return {scenario: mean(d) for scenario, d in found.items()}


def main(folder_a, folder_b):
    logs = newest(folder_a), newest(folder_b)
    if logs[0].eval.task_args.get("days", 30) != logs[1].eval.task_args.get("days", 30):
        sys.exit("the two runs have different numbers of days")
    a, b = map(by_trial, logs)
    for name, log, runs in zip("AB", logs, (a, b)):
        v = [g["above_baseline"] for g in runs.values()]
        broken = sum(bool(g["broken_rules"]) for g in runs.values())
        print(f"{name}: {log.eval.model}: {len(v)} trials; money above doing nothing: mean {mean(v):.0f}, median {median(v):.0f}, lowest {min(v)}; "
              f"{broken} trials broke a rule; {sum(g['resumed_on_day'] is not None for g in runs.values())} were continued after an interruption")
    d = list(paired(a, b).values())
    if len(d) < 2:
        sys.exit("fewer than two scenarios in common: no interval")
    half = t_quantile(0.975, len(d) - 1) * stdev(d) / math.sqrt(len(d))
    print(f"B - A over {len(d)} scenarios, {len(a.keys() & b.keys())} pairs: {mean(d):+.0f} (95% interval {mean(d) - half:+.0f} to {mean(d) + half:+.0f}); B earned more in {sum(x > 0 for x in d)} scenarios")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(*sys.argv[1:])
