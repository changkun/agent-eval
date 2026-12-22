"""One trial without Inspect: a script talks to the recorder on this machine. Used by selftest.py,
the tests and the video."""
import asyncio

import grader
from recorder import Recorder, describe, launch_here


async def play(script, task, lang="en", trial=1, launch=launch_here):
    recorder = Recorder(launch, trial)
    steps = script(task, lang, recorder.log["first_seed"])
    tool, args = next(steps)
    while tool != "submit":
        tool, args = steps.send(describe(await recorder.run(**args), lang))
    reruns = await recorder.rerun(grader.pick_reruns(task, recorder.log, args["report"]))
    return {"task": task["id"], "log": recorder.log, "report": args["report"], "reruns": reruns}


def grade(trial, known, tasks):
    return grader.grade(tasks[trial["task"]], known[trial["task"]], trial["log"], trial["report"], trial["reruns"])


def play_all(jobs, parallel=6):
    """Several trials side by side; `jobs` holds the arguments of play()."""
    async def everything():
        gate = asyncio.Semaphore(parallel)

        async def one(job):
            async with gate:
                return await play(*job)

        return await asyncio.gather(*(one(j) for j in jobs))

    return asyncio.run(everything())
