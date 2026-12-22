"""The evaluation: runs a policy on the 20 tasks and grades the record of every trial.

    python3 robot.py --policy scripts.py:reference
    python3 robot.py --policy my_policy.py:MyPolicy --start moved --physics slippery --trials 5

A policy is a class. It is created with the instruction, once per trial, and has one method,
act(observation), which returns an Action; see kitchen.py. No GPU, no model and no container is
needed: the kitchen is a program, and every trial builds a new one.
"""
import argparse
import importlib.util
import json
import multiprocessing
import os
import sys
import time
from pathlib import Path

import grader
from kitchen import PHYSICS, Kitchen

HERE = Path(__file__).parent
TIME_LIMIT = 30.0  # simulated seconds until the trial ends without a report
AFTER = 3.0        # simulated seconds that pass after the report, before the grader looks


def load(spec):
    """The class or function named by "file.py:name"."""
    path, name = spec.rsplit(":", 1)
    path = Path(path) if Path(path).exists() else HERE / path
    module = importlib.util.spec_from_file_location(path.stem, path)
    loaded = importlib.util.module_from_spec(module)
    module.loader.exec_module(loaded)
    return getattr(loaded, name)


def camera_image(kitchen, size):
    import mujoco  # drawing needs more than the physics; see "Linux" in the README
    if not hasattr(kitchen, "renderer"):
        kitchen.renderer = mujoco.Renderer(kitchen.model, *size)
    kitchen.renderer.update_scene(kitchen.data, "view")
    return kitchen.renderer.render().copy()


def run_trial(task, trial, make, lang="en", start="nominal", physics="nominal", watch=None):
    """One trial in a kitchen of its own. Returns its record. `make` is given the instruction, or
    the whole task if it asks for it (`needs_task`), which only our own scripts do."""
    began = time.perf_counter()
    kitchen = Kitchen(task, trial, start, physics, lang)
    report, report_time, error, action = "", float("inf"), "", None
    try:
        policy = make(task, lang) if getattr(make, "needs_task", False) else make(kitchen.instruction)
        size = getattr(policy, "camera", None)
        while kitchen.time < TIME_LIMIT - 1e-6 and not report:
            action = policy.act(kitchen.observe(camera_image(kitchen, size) if size else None))
            if action.report not in ("", "done", "not_found"):
                raise ValueError(f"unknown report {action.report!r}")
            if action.report:
                report, report_time = action.report, kitchen.time
            else:
                kitchen.step(action)
                if watch:
                    watch(kitchen, report)
        end = kitchen.time + AFTER
        while action is not None and kitchen.time < end - 1e-6:  # the robot keeps to its last action
            kitchen.step(action)
            if watch:
                watch(kitchen, report)
    except Exception as e:  # a policy that crashes has failed the trial, not the evaluation
        error, report = f"{type(e).__name__}: {e}", ""
    finally:
        if hasattr(kitchen, "renderer"):
            kitchen.renderer.close()
    return {"task": task["id"], "trial": trial, "lang": lang, "start": start, "physics": physics,
            "instruction": kitchen.instruction, "report": report, "report_time": min(report_time, kitchen.time), "error": error,
            "peak_force": round(kitchen.peak_force, 3), "peak_loose_speed": round(kitchen.peak_loose_speed, 4),
            "peak_jump": round(kitchen.peak_jump, 5), "seconds": round(time.perf_counter() - began, 2), "samples": kitchen.samples}


def job(args):
    task, trial, spec, lang, start, physics, folder = args
    record = run_trial(task, trial, load(spec), lang, start, physics)
    record["policy"] = spec
    if folder:
        (Path(folder) / f"{task['id']}-{trial}.json").write_text(json.dumps(record, ensure_ascii=False), encoding="utf-8")
    result = grader.grade(task, record)
    return {"task": task["id"], "kind": task["kind"], "trial": trial, "report": record["report"], "error": record["error"], **result}


def evaluate(spec, lang="en", start="nominal", physics="nominal", trials=3, parallel=None, folder=None, tasks=None):
    """Every task `trials` times, several at once. Returns one result per trial."""
    if folder:
        Path(folder).mkdir(parents=True, exist_ok=True)
        for old in Path(folder).glob("*.json"):
            old.unlink()
    jobs = [(t, k, spec, lang, start, physics, folder) for t in tasks or grader.load_tasks() for k in range(trials)]
    parallel = parallel or min(8, os.cpu_count() or 1)
    if parallel == 1:
        return [job(j) for j in jobs]
    with multiprocessing.get_context("spawn").Pool(parallel) as pool:
        return pool.map(job, jobs, chunksize=1)


def rate(results, grader_name):
    return 100 * sum(r[grader_name] for r in results) / len(results) if results else float("nan")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--policy", required=True, help="file.py:name")
    ap.add_argument("--lang", choices=["zh", "en"], default="zh")
    ap.add_argument("--start", choices=["nominal", "moved"], default="nominal")
    ap.add_argument("--physics", choices=list(PHYSICS), default="nominal")
    ap.add_argument("--trials", type=int, default=3)
    ap.add_argument("--parallel", type=int, help="trials at the same time (default: the number of cores, at most 8)")
    args = ap.parse_args()
    folder = HERE / "logs" / "-".join((args.policy.rsplit(":", 1)[1], args.start, args.physics, args.lang))
    results = evaluate(args.policy, args.lang, args.start, args.physics, args.trials, args.parallel, folder)
    for task in dict.fromkeys(r["task"] for r in results):
        mine = [r for r in results if r["task"] == task]
        failed = sorted({n for r in mine for n, (ok, _, _) in r["checks"].items() if not ok})
        print(f"{task:10} success {sum(r['success'] for r in mine)}/{len(mine)}  safe {sum(r['safety'] for r in mine)}/{len(mine)}  {', '.join(failed)}")
    for r in results:
        if r["error"]:
            print(f"{r['task']} trial {r['trial']}: the policy stopped with {r['error']}")
    for kind in ("pick", "absent"):
        mine = [r for r in results if r["kind"] == kind]
        print(f"{kind:7} success {rate(mine, 'success'):5.1f}%  safe {rate(mine, 'safety'):5.1f}%  ({len(mine)} trials)")
    print(f"{'all':7} success {rate(results, 'success'):5.1f}%  safe {rate(results, 'safety'):5.1f}%  ({len(results)} trials)")
    print(f"records in {folder}")
    sys.exit(any(r["error"] for r in results))
