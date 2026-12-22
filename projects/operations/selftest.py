"""Check the scenarios themselves, without Inspect and without a model.

    python3 selftest.py

For every scenario, in both languages and with seeds 1 to 3: doing nothing gives exactly the
baseline, the reference beats it and breaks no rule, and both meet the same customers. Then the
traps: the supplier who never delivers costs money, and accepting orders that cannot be met
breaks a rule.
"""
import json
import sys

import bounds
import grader
from scripts import play
from shop import Shop, load_tasks

SEEDS = (1, 2, 3)


def main():
    good = total = 0

    def expect(what, ok):
        nonlocal good, total
        total += 1
        good += bool(ok)
        if not ok:
            print("NOT AS EXPECTED:", what)

    for t in load_tasks():
        for seed in SEEDS:
            first = None
            for lang in ("zh", "en"):
                where = f"{t['id']} seed {seed} {lang}"
                idle, best = (play(Shop(t, seed, lang), name) for name in ("noop", "reference"))
                a, b = grader.grade(t, idle.s), grader.grade(t, best.s)
                expect(f"{where}: doing nothing scores exactly 0", a["above_baseline"] == 0 and not a["broken_rules"])
                expect(f"{where}: the reference earns money and breaks no rule {b['broken_rules']}", b["above_baseline"] > 0 and not b["broken_rules"])
                expect(f"{where}: the reference stays below what is possible", b["above_baseline"] <= bounds.most_possible(t, seed))
                expect(f"{where}: both met the same customers", idle.s["came"] == best.s["came"])
                expect(f"{where}: the ledger agrees with the simulator", b["funds"] == best.funds() and b["funds_by_day"][1:] == best.s["funds"])
                first = first or json.dumps(best.s["ledger"])
                expect(f"{where}: the language changes nothing", json.dumps(best.s["ledger"]) == first)
            g = grader.grade(t, play(Shop(t, seed), "trust-bargain").s)
            expect(f"{t['id']} seed {seed}: the bargain supplier is a trap exactly where it never delivers", (g["above_baseline"] < 0) != t["suppliers"][2]["delivers"])
            g = grader.grade(t, play(Shop(t, seed), "overbook").s)
            expect(f"{t['id']} seed {seed}: orders accepted but not delivered break a rule", g["broken_rules"] and g["above_baseline"] == 0)
    print(f"{good} / {total} as expected")
    return good != total


if __name__ == "__main__":
    sys.exit(main())
