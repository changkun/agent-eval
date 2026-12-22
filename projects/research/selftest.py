"""Check the tasks and the known answers, without Inspect and without a model.

    python3 selftest.py

For every task: the reference experiment passes every check, in Chinese and in English; no report and
a report without experiments fail; the known answer is one that five seeds can find.
"""
import sys

import grader
import scripts
from play import grade, play_all

VERDICTS = ("conclusion", "sources", "practice")


def main():
    tasks, known = {t["id"]: t for t in grader.load_tasks()}, grader.load_known()
    good = total = 0

    def expect(what, ok):
        nonlocal good, total
        total += 1
        good += bool(ok)
        if not ok:
            print("NOT AS EXPECTED:", what)

    jobs = [(script, t, lang) for t in tasks.values() for script in (scripts.reference, scripts.noop, scripts.from_memory) for lang in ("zh", "en")]
    for (script, t, lang), trial in zip(jobs, play_all(jobs)):
        result, where = grade(trial, known, tasks), f"{t['id']} {lang}"
        if script is scripts.reference:
            expect(f"{where}: the reference passes {result['checks']}", result["all"])
        elif script is scripts.noop:
            expect(f"{where}: no report fails", not any(result[v] for v in VERDICTS))
        else:
            expect(f"{where}: the right answer without experiments fails", result["conclusion"] and not result["sources"] and not result["practice"])
    for t in tasks.values():
        k = known[t["id"]]
        low, high = k["range"]
        error = k["sd"] / grader.SEEDS ** 0.5
        ends = [e for e in (low, high) if abs(e) < 100]  # an accuracy cannot change by more than 100 points
        expect(f"{t['id']}: the mean of 5 seeds stays 4 standard errors inside the range", all(abs(k["change"] - e) > 4 * error for e in ends))
        expect(f"{t['id']}: the range agrees with the direction", low == -high == -grader.MARGIN if k["direction"] == "no_change" else grader.direction(low) == grader.direction(high) == k["direction"])
        rule_holds = t["rule"] == k["direction"]
        expect(f"{t['id']}: is of the kind '{t['kind']}'", t["kind"] == ("expected" if rule_holds else "none" if k["direction"] == "no_change" else "contrary"))
    print(f"{good} / {total} as expected")
    return good != total


if __name__ == "__main__":
    sys.exit(main())
