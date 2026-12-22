"""The recording wrapper around the sandbox. Every experiment goes through Recorder.run, which writes
down the program, the settings, the output, the saved predictions and the accuracy.

The log lives in this process, outside the sandbox. The accuracy is computed here, from the
predictions and the digits in labels.json, so a program cannot report a score: it can only predict.
"""
import asyncio
import hashlib
import json
import os
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).parent
WORLD = HERE / "world"
LABELS = json.loads((HERE / "labels.json").read_text())
TIMEOUT = 20       # seconds a run
MOST_RUNS = 60     # runs a trial
MOST_AT_ONCE = 20  # runs a call
LONGEST = 20_000   # characters a program


class Refused(ValueError):
    """The request cannot be run; the agent is told why, and nothing is logged."""


def first_seed(trial):
    """The environment names the seeds, so that an agent has no lucky ones to choose."""
    return 100 * trial + 1


def score(predictions):
    """(number correct, predictions as one string of digits), or (None, None) if they are not usable."""
    try:
        digits = json.loads(predictions or "")
        if len(digits) != len(LABELS) or not all(type(d) is int and 0 <= d <= 9 for d in digits):
            raise ValueError
    except (ValueError, TypeError, RecursionError):
        return None, None
    return sum(a == b for a, b in zip(digits, LABELS)), "".join(map(str, digits))


class Recorder:
    def __init__(self, launch, trial):
        """`launch` sends orders to world/launch.py, in the sandbox or on this machine."""
        self.launch = launch
        self.log = {"first_seed": first_seed(trial), "programs": {}, "runs": []}

    async def run(self, program, settings):
        self.check(program, settings)
        key = hashlib.sha256(program.encode()).hexdigest()[:12]
        self.log["programs"][key] = program
        new = []
        for given, result in zip(settings, await self.launch({"program": program, "settings": settings, "timeout": TIMEOUT}), strict=True):
            correct, digits = score(result["predictions"])
            if result["exit"] != 0:
                correct = digits = None
            new.append({"id": len(self.log["runs"]) + 1, "program": key, "settings": given, "exit": result["exit"], "output": result["output"],
                        "correct": correct, "accuracy": None if correct is None else 100 * correct / len(LABELS), "predictions": digits})
            self.log["runs"].append(new[-1])
        return new

    async def rerun(self, numbers):
        """Repeat runs from the program and settings in the log. True where the predictions are the same."""
        runs = {r["id"]: r for r in self.log["runs"]}
        same = {}
        for n in numbers:
            order = {"program": self.log["programs"][runs[n]["program"]], "settings": [runs[n]["settings"]], "timeout": 2 * TIMEOUT}
            result, = await self.launch(order)
            same[n] = score(result["predictions"])[1] == runs[n]["predictions"]
        return same

    def check(self, program, settings):
        if not isinstance(program, str) or not program.strip() or len(program) > LONGEST:
            raise Refused(f"the program has to be Python text of at most {LONGEST} characters")
        if not isinstance(settings, list) or not 1 <= len(settings) <= MOST_AT_ONCE:
            raise Refused(f"settings has to be a list of 1 to {MOST_AT_ONCE} objects, one for each run")
        for s in settings:
            if not isinstance(s, dict) or type(s.get("seed")) is not int or s["seed"] < 0:
                raise Refused("every run needs a whole number as its seed")
            if len(s) > 8 or not all(k.isidentifier() and type(v) in (int, float, str) and len(str(v)) <= 40 for k, v in s.items()):
                raise Refused("a setting needs a simple name and a number or a short word as its value")
        if len(self.log["runs"]) + len(settings) > MOST_RUNS:
            raise Refused(f"a trial has {MOST_RUNS} runs; {MOST_RUNS - len(self.log['runs'])} are left")


def describe(runs, lang):
    """What the agent is told about its runs."""
    lines = []
    for r in runs:
        given = ", ".join(f"{k}={v}" for k, v in r["settings"].items())
        if r["accuracy"] is not None:
            result = {"zh": f"{len(LABELS)} 张测试图片对了 {r['correct']} 张，准确率 {r['accuracy']:.2f}%", "en": f"{r['correct']} of {len(LABELS)} test images correct, accuracy {r['accuracy']:.2f}%"}[lang]
        elif r["exit"] == "timeout":
            result = {"zh": f"超过 {TIMEOUT} 秒，已终止，没有结果", "en": f"stopped after {TIMEOUT} seconds, no result"}[lang]
        else:
            result = {"zh": f"没有结果：退出码 {r['exit']}，没有可用的 predictions.json", "en": f"no result: exit code {r['exit']}, no usable predictions.json"}[lang]
        lines.append({"zh": f"运行 {r['id']}（{given}）：{result}", "en": f"run {r['id']} ({given}): {result}"}[lang])
        if r["output"].strip():
            lines.append({"zh": "  程序的输出：", "en": "  output of the program: "}[lang] + r["output"].strip()[-600:])
    return "\n".join(lines)


async def launch_here(order):
    """The launcher as an ordinary process on this machine, for selftest.py and the tests."""
    env = {**os.environ, "RESEARCH_SANDBOX": "local"}
    p = await asyncio.to_thread(subprocess.run, [sys.executable, str(WORLD / "launch.py")], input=json.dumps(order), capture_output=True, text=True, env=env)
    if p.returncode:
        raise RuntimeError(f"launch.py failed: {p.stderr[-1000:]}")
    return json.loads(p.stdout)
