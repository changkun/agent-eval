"""The evaluation: dataset, agent, recording wrapper, sandbox, graders and limits.

    inspect eval research.py --model <provider>/<model> -T lang=en --max-sandboxes 2

Options (-T name=value):
    lang     zh (default) or en: questions, instructions and tools
    judge    true: a model also reads the programs and the text of the report; uses --model-role grader
"""
import json
import re
from pathlib import Path

from inspect_ai import Task, task
from inspect_ai.agent import AgentPrompt, AgentSubmit, as_solver, react
from inspect_ai.dataset import MemoryDataset, Sample
from inspect_ai.model import ChatMessageUser, GenerateConfig, get_model
from inspect_ai.scorer import CORRECT, INCORRECT, Score, accuracy, scorer, stderr
from inspect_ai.solver import solver
from inspect_ai.tool import ToolDef, ToolParam, ToolParams
from inspect_ai.util import sandbox, store

import grader
from recorder import MOST_AT_ONCE, TIMEOUT, WORLD, Recorder, Refused, describe, first_seed

HERE = Path(__file__).parent
TASKS = {t["id"]: t for t in grader.load_tasks()}
KNOWN = grader.load_known()
SCORES = ("conclusion", "sources", "practice", "all", "naive")


def texts(lang):
    return json.loads((HERE / "prompts" / f"tools.{lang}.json").read_text(encoding="utf-8"))


async def launch_in_sandbox(order):
    """An exception here is a fault of the environment: Inspect records the trial as an error, not
    as a failure of the agent."""
    result = await sandbox().exec(["python3", "world/launch.py"], input=json.dumps(order), timeout=len(order["settings"]) * order["timeout"] + 60)
    if not result.success:
        raise RuntimeError(f"launch.py failed: {result.stderr[-1000:]}")
    return json.loads(result.stdout)


def question(t, lang, seed):
    text = texts(lang)["question"]
    for key, value in {"QUESTION": t["question"][lang], "SETTING": t["setting"], "BASELINE": t["baseline"], "CHANGED": t["changed"], "SEED": seed}.items():
        text = text.replace("{" + key + "}", str(value))
    return text


@solver
def researcher(lang):
    """A react agent with a recorder of its own for every trial, so trials share no state."""
    words = texts(lang)
    prompt = (HERE / "prompts" / f"agent.{lang}.md").read_text(encoding="utf-8").replace("{LAB}", (WORLD / "lab.py").read_text())

    async def solve(state, generate):
        recorder = Recorder(launch_in_sandbox, state.epoch)
        state.messages = [ChatMessageUser(content=question(TASKS[state.sample_id], lang, first_seed(state.epoch)))]

        async def run(program: str, settings: list) -> str:
            try:
                return describe(await recorder.run(program, settings), lang)
            except Refused as e:
                return words["refused"] + str(e)

        async def check_report(report: str) -> str:
            errors = grader.parse(report)[1]
            return "\n".join([words["form_errors"], *errors]) if errors else words["form_ok"]

        async def submit(report: str) -> str:
            return report

        def tool(function):
            description, params = words[function.__name__]
            types = {p: ToolParam(type="string", description=text) for p, text in params.items()}
            if "settings" in types:
                types["settings"] = ToolParam(type="array", items=ToolParam(type="object", additionalProperties=True), description=params["settings"])
            return ToolDef(function, name=function.__name__, description=description, parameters=ToolParams(properties=types, required=list(types)), parallel=False)

        agent = react(prompt=AgentPrompt(instructions=prompt, assistant_prompt=None, submit_prompt=None), tools=[tool(run), tool(check_report)],
                      submit=AgentSubmit(tool=tool(submit), answer_only=True), on_continue=words["continue"])
        try:
            return await as_solver(agent)(state, generate)
        finally:
            store().set("log", recorder.log)  # the log goes into Inspect's own record of the trial

    return solve


@scorer(metrics={"*": [accuracy(), stderr()]})
def report(lang):
    """Five verdicts for each trial; `all` is the one that counts, `naive` is there for comparison."""
    async def score(state, target):
        t, log, text = TASKS[state.sample_id], store().get("log"), state.output.completion
        recorder = Recorder(launch_in_sandbox, state.epoch)
        recorder.log = log
        reruns = await recorder.rerun(grader.pick_reruns(t, log, text))
        result = grader.grade(t, KNOWN[t["id"]], log, text, reruns)
        problems = [f"{group}/{check}: {p}" for group, checks in result["checks"].items() for check, found in checks.items() for p in found]
        return Score(value={name: CORRECT if result[name] else INCORRECT for name in SCORES}, answer=text, explanation="\n".join(problems) or "all checks passed",
                     metadata={"trial": {"task": t["id"], "log": log, "report": text, "reruns": {str(k): v for k, v in reruns.items()}}, "checks": result["checks"], "set_aside": result["set_aside"]})

    return score


@scorer(name="judge", metrics=[accuracy()])
def judge_model(lang):
    """Optional judge model for what the code cannot check: what the programs do, what the text claims."""
    async def score(state, target):
        log, prompt = store().get("log"), (HERE / "prompts" / f"judge.{lang}.md").read_text(encoding="utf-8")
        runs = "\n".join(f"{r['id']}: program {r['program']}, {grader.written(r['settings'])}, accuracy {r['accuracy']}" for r in log["runs"])
        for key, text in {"QUESTION": TASKS[state.sample_id]["question"][lang], "PROGRAMS": "\n\n".join(f"# program {k}\n{p}" for k, p in log["programs"].items()),
                          "RUNS": runs, "REPORT": state.output.completion}.items():
            prompt = prompt.replace("{" + key + "}", text)
        answer = (await get_model(role="grader", required=True).generate(prompt, config=GenerateConfig(temperature=0))).completion
        grade = re.search(r"GRADE:\s*([CI])\s*$", answer)
        if grade is None:
            return Score.unscored(explanation="the judge gave no grade: " + answer)
        return Score(value=CORRECT if grade[1] == "C" else INCORRECT, explanation=answer)

    return score


@task
def research(lang="zh", judge=False):
    if lang not in ("zh", "en"):
        raise ValueError("lang is zh or en")
    files = {f"world/{name}": str(WORLD / name) for name in ("lab.py", "launch.py", "digits.npz")}
    return Task(
        dataset=MemoryDataset([Sample(id=t["id"], input=t["question"][lang], metadata={"kind": t["kind"]}, files=files) for t in TASKS.values()]),
        solver=researcher(lang),
        scorer=[report(lang)] + ([judge_model(lang)] if judge else []),
        sandbox=("docker", str(HERE / "compose.yaml")),
        epochs=3,
        message_limit=60,
        token_limit=1_000_000,
        time_limit=MOST_AT_ONCE * TIMEOUT * 5,
    )
