"""Interrupt a run for real and continue it, with a script instead of a model.

    python3 check_resume.py

A second process starts two trials of the reference. When both have passed day 12 it is killed,
as by a power cut. `inspect_ai.eval_retry` (the command `inspect eval-retry`) then finishes them
from the saved files, and the ledgers are compared with those of trials that were never
interrupted.
"""
import json
import multiprocessing
import sys
import tempfile
import time
from pathlib import Path

from inspect_ai import eval, eval_retry

import fake_agents  # noqa: F401  (registers the models script/...)
from operations import TASKS, operations
from scripts import play
from shop import Shop

SCENARIOS = ["shop-02", "shop-07"]


def start(folder):
    import inspect_ai.model._call_tools as tools  # slow the script down to the pace of a very fast model
    usual = tools.execute_tools

    async def slowly(*args, **kwargs):
        time.sleep(0.05)
        return await usual(*args, **kwargs)

    import inspect_ai.agent._react as react
    react.execute_tools = slowly
    eval(operations(save=f"{folder}/saves"), model="script/reference", sample_id=SCENARIOS, epochs=1, log_dir=f"{folder}/logs", display="none")


def day(file):
    return json.loads(file.read_text(encoding="utf-8"))["shop"]["day"] if file.exists() else 0


def main():
    with tempfile.TemporaryDirectory() as folder:
        saves = [Path(folder) / "saves" / f"{s}-1.json" for s in SCENARIOS]
        child = multiprocessing.get_context("spawn").Process(target=start, args=(folder,))
        child.start()
        while child.is_alive() and min(map(day, saves)) < 12:
            time.sleep(0.02)
        child.kill()
        child.join()
        reached = [day(f) for f in saves]
        print("killed on day", " and ".join(map(str, reached)))
        if not all(12 <= d <= 30 for d in reached):
            sys.exit("the process ended before it could be killed")
        log = eval_retry(str(next(Path(folder, "logs").glob("*.eval"))), log_dir=f"{folder}/logs", display="none")[0]
        good = log.status == "success"
        for s in log.samples or []:
            whole = play(Shop(TASKS[s.id], 1), "reference").s
            same = s.store["shop"] == whole
            good = good and same
            print(f"{s.id}: continued from day {s.store.get('resumed_on_day')}, funds {s.scores['money'].metadata['funds']}; "
                  + ("the same state and ledger as without the interruption" if same else "DIFFERS from the trial without interruption"))
        print("files left over:", len(list(Path(folder, "saves").glob("*"))))
    return not good


if __name__ == "__main__":
    sys.exit(main())
