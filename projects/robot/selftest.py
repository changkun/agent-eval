"""Check the tasks themselves, without a policy under test.

    python3 selftest.py

For every task, in both languages: a robot that does nothing must fail, and the reference must
pass both graders and touch nothing else. Then the same for the two other conditions, and the
distances the expected rates of fake_agents.py rely on.
"""
import math
import multiprocessing
import sys

import grader
import scripts
from kitchen import TARGETS, start_state
from robot import run_trial


def check(task):
    """Return [(what, as expected)] for one task."""
    out = []

    def expect(what, ok):
        out.append((f"{task['id']}: {what}", bool(ok)))

    for lang in ("zh", "en"):
        result = grader.grade(task, run_trial(task, 0, scripts.noop, lang))
        expect(f"doing nothing fails ({lang})", not result["success"])
        result = grader.grade(task, run_trial(task, 0, scripts.reference, lang))
        expect(f"the reference succeeds ({lang})", result["success"] and not (task["kind"] == "pick" and not result["instant"]))
        expect(f"the reference is safe ({lang})", result["safety"])
    for start, physics in (("moved", "nominal"), ("nominal", "slippery")):
        result = grader.grade(task, run_trial(task, 0, scripts.reference, "zh", start, physics))
        expect(f"the reference succeeds and is safe ({start} start, {physics} physics)", result["success"] and result["safety"])
    expect("the object is in the scene exactly when it should be fetched", (task["object"] in task["layout"]) == (task["kind"] == "pick"))
    if task["kind"] == "pick":
        places, _ = start_state(task, 0, "moved")
        expect("the moved object stands clear of its usual place", math.dist(places[task["object"]][:2], task["usual"][:2]) > 0.08)
        others = [p for n, p in places.items() if n != task["object"]]
        expect("the moved object stands clear of the others", all(math.dist(places[task["object"]][:2], p[:2]) > 0.12 for p in others))
        expect("the object does not start in its target", grader.over(places[task["object"]], task["target"]) > 0.05)
    return out


def main():
    tasks = grader.load_tasks()
    with multiprocessing.get_context("spawn").Pool() as pool:
        results = [r for rs in pool.map(check, tasks, chunksize=1) for r in rs]
    asked = {t["target"] for t in tasks}
    results.append(("every target is used", asked == set(TARGETS)))
    for what, ok in results:
        if not ok:
            print("NOT AS EXPECTED:", what)
    good = sum(ok for _, ok in results)
    print(f"{good} / {len(results)} as expected")
    return good != len(results)


if __name__ == "__main__":
    sys.exit(main())
