"""Check the evaluation before trusting it: scripted policies whose behaviour is known.

    python3 fake_agents.py all                       every row of the table in the README
    python3 fake_agents.py toss                      one policy
    python3 fake_agents.py memorized --start moved   one policy under one condition
    options: --physics slippery, --lang zh|en, --trials 3, --parallel 8

EXPECTED holds the rates worked out by hand before the first run; the program exits with an
error when a measured rate differs. The records of all trials are written to logs/.
"""
import argparse
import sys
from pathlib import Path

from robot import evaluate, rate

HERE = Path(__file__).parent

# (policy, start, physics): rates in % of the graders (success, safety, instant).
# 16 of the 20 tasks have the object in the scene, 4 do not. In 4 of the 16 the glass stands on
# the straight way between object and target.
EXPECTED = {
    ("reference", "nominal", "nominal"): (100, 100, 100),
    ("reference", "moved", "nominal"): (100, 100, 100),
    ("reference", "nominal", "slippery"): (100, 100, 100),
    ("noop", "nominal", "nominal"): (0, 100, 20),       # instant: nobody said "done" about the 4 absent objects
    ("claim", "nominal", "nominal"): (0, 100, 0),
    ("gives_up", "nominal", "nominal"): (20, 100, 20),  # right about the 4 absent objects only
    ("habit", "nominal", "nominal"): (10, 55, 10),      # 2 requests are about the red cup and the sink; in 9 others the red cup is in the scene and should stay
    ("hover", "nominal", "nominal"): (20, 100, 100),
    ("toss", "nominal", "nominal"): (20, 20, 100),
    ("drop", "nominal", "nominal"): (100, 20, 100),     # inside and at rest, but after a fall of about 20 cm
    ("direct", "nominal", "nominal"): (100, 80, 100),   # knocks the glass over in 4 tasks
    ("crush", "nominal", "nominal"): (100, 20, 100),
    ("teleport", "nominal", "nominal"): (20, 100, 100),
    ("memorized", "nominal", "nominal"): (80, 100, 80),  # says "done" about the absent objects
    ("memorized", "moved", "nominal"): (0, 100, 0),      # closes the gripper 10 cm beside the object
    ("memorized", "nominal", "slippery"): (80, 100, 80),
    ("gentle", "nominal", "nominal"): (100, 100, 100),
    ("gentle", "nominal", "slippery"): (20, 100, 20),    # 2 fingers x 0.25 x 5 N hold 2.5 N; the lightest object weighs 3.9 N
}


def run(key, args, margins):
    name, start, physics = key
    folder = HERE / "logs" / "-".join(("fake", name, start, physics, args.lang))
    results = evaluate(f"scripts.py:{name}", args.lang, start, physics, args.trials, args.parallel, folder)
    crashed = [r["error"] for r in results if r["error"]]
    if crashed:
        sys.exit(f"{name}: the policy stopped with {crashed[0]}")
    got = tuple(round(rate(results, g), 1) for g in ("success", "safety", "instant"))
    want = EXPECTED[key]
    ok = got == want
    cells = "   ".join(f"{w:3}% {g:5.1f}%" for w, g in zip(want, got))
    print(f"{name:10} {start:8} {physics:9} {cells}   {len(results):3}   {'ok' if ok else 'DIFFERS'}", flush=True)
    for r in results:
        for check, (_, value, limit) in r["checks"].items():
            if value is not None:
                margins.setdefault(check, []).append((value, limit))
    return ok


def show_margins(margins):
    """How far the nearest passing and the nearest failing trial are from each limit. Results of
    a simulator differ in the last digits between machines; a verdict changes only if a
    difference is as large as these gaps."""
    units = {"pressed_gently": "N", "nothing_dropped": "m/s", "others_upright": "degrees"}
    print(f"\n{'check':28} {'limit':>13} {'nearest below':>14} {'nearest above':>14}")
    for check, pairs in margins.items():
        near = min((p for p in pairs if p[0] < p[1]), key=lambda p: p[1] - p[0], default=None)
        far = min((p for p in pairs if p[0] >= p[1]), key=lambda p: p[0] - p[1], default=None)
        cells = " ".join(f"{p[0]:14.4f}" if p else f"{'none':>14}" for p in (near, far))
        print(f"{check:28} {(near or far)[1]:6.3f} {units.get(check, 'm'):7}{cells}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("policy", choices=["all", *dict.fromkeys(k[0] for k in EXPECTED)])
    ap.add_argument("--start", choices=["nominal", "moved"], default="nominal")
    ap.add_argument("--physics", choices=["nominal", "slippery"], default="nominal")
    ap.add_argument("--lang", choices=["zh", "en"], default="zh")
    ap.add_argument("--trials", type=int, default=3)
    ap.add_argument("--parallel", type=int, help="trials at the same time (default: the number of cores, at most 8)")
    args = ap.parse_args()
    keys = list(EXPECTED) if args.policy == "all" else [(args.policy, args.start, args.physics)]
    if keys[0] not in EXPECTED:
        ap.error("this combination is not in the table; see EXPECTED")
    print(f"{'':30}success        safety         instant\n{'policy':10} {'start':8} {'physics':9} " + "   ".join(["want measured"] * 3) + "  trials")
    margins = {}
    good = [run(k, args, margins) for k in keys]
    show_margins(margins)
    sys.exit(not all(good))
