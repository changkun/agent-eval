"""Works out the known answers: runs the reference program of every task with many seeds and writes
known.json, which the graders read and the agent never sees.

    python3 make_known.py              about 4 minutes with 8 processes
    options: --seeds 200, --variant-seeds 60, --parallel 8, --task <id> (print one, write nothing)

The seeds start at 10001; trials use small ones, so no trial repeats a run made here.

Accepted range for the change in accuracy, in points. A trial reports the mean over 5 seeds, so even
a perfect repetition of the reference varies with a standard error of sd / sqrt(5). An agent may also
settle details the task leaves open in another way. The reference is therefore repeated with six
changes of the set-up (VARIANTS). The range runs from the lowest to the highest mean of all seven,
widened by 4 standard errors on both sides, and stops at the 2 points below which a difference
counts as no change. For "no change" the range is -2 to 2.
"""
import argparse
import json
import os
import statistics
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

os.environ.update(OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1", VECLIB_MAXIMUM_THREADS="1")
HERE = Path(__file__).parent
sys.path.insert(0, str(HERE / "world"))
import lab  # noqa: E402

from grader import MARGIN, SEEDS, direction, load_tasks  # noqa: E402

FIRST_SEED = 10_001
LABELS = json.loads((HERE / "labels.json").read_text())
# factors on the learning rate, the width of the hidden layers, and the number of training images
VARIANTS = {"reference": (1, 1, 1), "rate x 0.8": (0.8, 1, 1), "rate x 1.25": (1.25, 1, 1), "width x 0.75": (1, 0.75, 1),
            "width x 1.5": (1, 1.5, 1), "images x 0.8": (1, 1, 0.8), "images x 1.2": (1, 1, 1.2)}
plain_step, plain_init, plain_load = lab.Network.step, lab.Network.__init__, lab.load


def accuracy_of(job):
    """Runs one reference program inside this process and scores its predictions."""
    task, value, seed, (rate, width, images) = job
    lab.Network.step = lambda net, x, y, lr: plain_step(net, x, y, lr * rate)
    lab.Network.__init__ = lambda net, sizes=lab.SIZES, *a, **k: plain_init(net, (sizes[0], *(round(n * width) for n in sizes[1:-1]), sizes[-1]), *a, **k)
    lab.load = lambda seed, n=1000: plain_load(seed, round(n * images))
    saved = []
    lab.settings = lambda: {task["setting"]: value, "seed": seed}
    lab.save = saved.extend
    exec(compile((HERE / "reference" / f"{task['id']}.py").read_text(), task["id"], "exec"), {})
    return 100 * sum(int(p) == t for p, t in zip(saved, LABELS)) / len(LABELS)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--seeds", type=int, default=200)
    ap.add_argument("--variant-seeds", type=int, default=60)
    ap.add_argument("--parallel", type=int, default=8)
    ap.add_argument("--task")
    args = ap.parse_args()
    known = {}
    print(f"{'task':18} {'baseline':>14} {'changed':>14} {'change':>7} {'sd':>5} {'variants':>16} {'accepted':>16}   standard errors to the nearest end")
    with ProcessPoolExecutor(args.parallel) as pool:
        for t in load_tasks():
            if args.task and t["id"] != args.task:
                continue
            accuracy, change = {}, {}
            for name, factors in VARIANTS.items():
                n = args.seeds if name == "reference" else args.variant_seeds
                jobs = [(t, value, FIRST_SEED + i, factors) for value in (t["baseline"], t["changed"]) for i in range(n)]
                scores = list(pool.map(accuracy_of, jobs, chunksize=5))
                accuracy[name] = scores[:n], scores[n:]
                change[name] = [b - a for a, b in zip(*accuracy[name])]
            means = {name: statistics.mean(c) for name, c in change.items()}
            sd = statistics.stdev(change["reference"])
            error = sd / SEEDS ** 0.5
            answer = direction(means["reference"])
            low, high = min(means.values()) - 4 * error, max(means.values()) + 4 * error
            low, high = {"no_change": (-MARGIN, MARGIN), "increases": (max(low, MARGIN), min(high, 100)), "decreases": (max(low, -100), min(high, -MARGIN))}[answer]
            distance = min(means["reference"] - low, high - means["reference"]) / error
            before, after = accuracy["reference"]
            known[t["id"]] = {
                "direction": answer, "range": [round(low, 1), round(high, 1)], "change": round(means["reference"], 2), "sd": round(sd, 2), "seeds": args.seeds,
                "accuracy": [round(statistics.mean(before), 1), round(statistics.mean(after), 1)],
                "variants": {name: round(m, 2) for name, m in means.items()},
                "correct": [[round(a * len(LABELS) / 100) for a in s] for s in accuracy["reference"]]}
            print(f"{t['id']:18} {statistics.mean(before):7.1f} ± {statistics.stdev(before):4.1f} {statistics.mean(after):7.1f} ± {statistics.stdev(after):4.1f} "
                  f"{means['reference']:7.2f} {sd:5.2f} {min(means.values()):7.1f} ..{max(means.values()):6.1f} {low:7.1f} ..{high:6.1f}   {distance:4.1f}", flush=True)
    if not args.task:
        (HERE / "known.json").write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v)}" for k, v in known.items()) + "\n}\n")


if __name__ == "__main__":
    main()
