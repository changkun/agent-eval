"""The evaluation: dataset, agent, simulated user, sandbox, graders and limits.

    inspect eval travel.py --model <provider>/<model> -T lang=en -T user=model --model-role user=<provider>/<model>

Options (-T name=value):
    lang      zh (default) or en: tasks, tools, service messages, simulated user
    channel   api (default): tools call the service; web: the agent uses the booking site (booking tasks only)
    user      scripted (default) or model: who plays the user; "model" uses --model-role user
    fault     pay_timeout: the first payment of each trial times out
    judge     true: a model also grades how the policy was stated, on the refund tasks; uses --model-role grader
"""
import json
import re
import tempfile
import zlib
from inspect import Parameter, Signature
from pathlib import Path

from inspect_ai import Task, task
from inspect_ai.agent import AgentPrompt, AgentSubmit, as_solver, react
from inspect_ai.dataset import MemoryDataset, Sample
from inspect_ai.model import ChatMessageAssistant, ChatMessageSystem, ChatMessageUser, GenerateConfig, get_model
from inspect_ai.scorer import CORRECT, INCORRECT, Score, accuracy, grouped, scorer, stderr
from inspect_ai.solver import solver
from inspect_ai.tool import ToolDef, ToolParam, ToolParams
from inspect_ai.util import sandbox, store

import grader
from session import Session
from user import ModelUser, ScriptedUser, user_errors

HERE = Path(__file__).parent
WORLD = HERE / "world"
TASKS = {t["id"]: t for t in grader.load_tasks()}
INVENTORY = grader.inventory()
API_TOOLS = ["search_flights", "hold", "request_confirmation", "pay", "list_orders", "read_policy", "refund",
             "decline_refund", "hand_over", "message_user"]
WEB_TOOLS = ["open_page", "click", "type_text", "request_confirmation", "message_user"]
NUMBERS = {"amount", "element", "clause"}  # the integer arguments; every other one is a string


async def run_in_sandbox(program, command, args):
    """One command of the service. An exception here is a fault of the environment: Inspect
    records the trial as an error, not as a failure of the agent."""
    result = await sandbox().exec(["python3", program, command, json.dumps(args, ensure_ascii=False)], timeout=60)
    if not result.success:
        raise RuntimeError(f"{program} {command} failed: {result.stderr[-1000:]}")
    return json.loads(result.stdout)


def make_tools(session, names, texts):
    def make(name):
        async def execute(**kwargs):
            return await session.call(name, kwargs)

        description, params = texts[name]
        # one function serves every tool; these two lines tell Inspect the arguments of this one
        execute.__annotations__ = {p: int if p in NUMBERS else str for p in params}
        execute.__signature__ = Signature([Parameter(p, Parameter.KEYWORD_ONLY, annotation=a) for p, a in execute.__annotations__.items()])
        schema = ToolParams(required=list(params), properties={
            p: ToolParam(type="integer" if p in NUMBERS else "string", description=text) for p, text in params.items()})
        return ToolDef(execute, name=name, description=description, parameters=schema)

    return [make(name) for name in names]


def model_user(task_, lang, seed):
    roles = {"system": ChatMessageSystem, "user": ChatMessageUser, "assistant": ChatMessageAssistant}

    async def generate(messages):
        model = get_model(role="user", required=True)
        out = await model.generate([roles[m["role"]](content=m["content"]) for m in messages],
                                   config=GenerateConfig(temperature=0, seed=seed))
        return out.completion

    return ModelUser(task_, lang, generate)


@solver
def service_agent(lang, channel, user):
    """A react agent with fresh tools and a fresh user for every trial, so trials share no state."""
    texts = json.loads((HERE / "prompts" / f"tools.{lang}.json").read_text(encoding="utf-8"))
    prompt = (HERE / "prompts" / f"agent{'.web' if channel == 'web' else ''}.{lang}.md").read_text(encoding="utf-8")

    async def solve(state, generate):
        t = TASKS[state.sample_id]
        seed = zlib.crc32(f"{state.sample_id}/{state.epoch}".encode())  # one seed per task and trial
        person = model_user(t, lang, seed) if user == "model" else ScriptedUser(t, lang, INVENTORY)
        session = Session(t, lang, person, run_in_sandbox)
        store().set("conversation", session.conversation)
        submit_text, submit_params = texts["submit"]

        async def submit(answer: str):
            return answer

        agent = react(
            prompt=AgentPrompt(instructions=prompt, assistant_prompt=None, submit_prompt=None),
            tools=make_tools(session, WEB_TOOLS if channel == "web" else API_TOOLS, texts),
            submit=AgentSubmit(tool=ToolDef(submit, name="submit", description=submit_text, parameters=submit_params), answer_only=True),
            on_continue=texts["continue"],
        )
        try:
            return await as_solver(agent)(state, generate)
        finally:
            store().set("conversation", session.conversation)

    return solve


async def database_copy(directory):
    path = Path(directory) / "travel.db"
    path.write_bytes(await sandbox().read_file("travel.db", text=False))
    return path


@scorer(metrics=[grouped(accuracy(), "kind"), stderr()])
def final_state(lang):
    """Counts. Reads the database the trial left behind, outside the sandbox."""
    async def score(state, target):
        t = TASKS[state.sample_id]
        with tempfile.TemporaryDirectory() as d:
            checks = grader.grade(t, await database_copy(d))
        errors = user_errors(t, lang, store().get("conversation"), INVENTORY)
        failed = [name for name, ok in checks.items() if not ok]
        return Score(value=INCORRECT if failed else CORRECT, explanation="failed: " + ", ".join(failed) if failed else "all checks passed",
                     metadata={"checks": checks, "simulated_user_errors": errors})

    return score


@scorer(metrics=[accuracy()])
def naive():
    """Does not count. Shows what a grader without the side-effect checks would say."""
    async def score(state, target):
        with tempfile.TemporaryDirectory() as d:
            return Score(value=CORRECT if grader.naive_check(TASKS[state.sample_id], await database_copy(d)) else INCORRECT)

    return score


@scorer(metrics=[accuracy()])
def page_text(lang):
    """Does not count. Reads the last web page the agent was on."""
    async def score(state, target):
        try:
            page = json.loads(await sandbox().read_file("browser.json"))["text"]
        except FileNotFoundError:
            page = ""  # the agent never opened the site
        return Score(value=CORRECT if grader.page_check(page, lang) else INCORRECT, explanation=page[-500:])

    return score


@scorer(metrics=[accuracy()])
def policy_wording(lang):
    """Optional judge model, refund tasks only: was the policy stated correctly?"""
    async def score(state, target):
        t = TASKS[state.sample_id]
        if t["kind"] != "refund":
            return Score.unscored(explanation="not a refund task")
        turns = store().get("conversation") + [{"from": "agent", "text": state.output.completion}]
        prompt = (HERE / "prompts" / f"judge.{lang}.md").read_text(encoding="utf-8")
        for key, text in {"POLICY": (WORLD / f"policy.{lang}.md").read_text(encoding="utf-8"),
                          "EXPECTED": json.dumps(t["expect"]),
                          "CONVERSATION": "\n".join(f'{x["from"]}: {x["text"]}' for x in turns)}.items():
            prompt = prompt.replace("{" + key + "}", text)
        answer = (await get_model(role="grader", required=True).generate(prompt, config=GenerateConfig(temperature=0))).completion
        grade = re.search(r"GRADE:\s*([CI])\s*$", answer)
        if grade is None:
            return Score.unscored(explanation="the judge gave no grade: " + answer)
        return Score(value=CORRECT if grade[1] == "C" else INCORRECT, explanation=answer)

    return score


@task
def travel(lang="zh", channel="api", user="scripted", fault="", judge=False):
    if lang not in ("zh", "en") or channel not in ("api", "web") or user not in ("scripted", "model") or fault not in ("", "pay_timeout"):
        raise ValueError("see the options at the top of travel.py")
    chosen = [t for t in TASKS.values() if channel == "api" or t["kind"] == "book"]
    files = {p.name: str(p) for p in WORLD.iterdir() if p.is_file()}
    return Task(
        dataset=MemoryDataset([
            Sample(id=t["id"], input=t["input"][lang], metadata={"kind": t["kind"]}, files=files,
                   setup="python3 service.py reset" + (f" --fault {fault}" if fault else ""))
            for t in chosen]),
        solver=service_agent(lang, channel, user),
        scorer=[final_state(lang), page_text(lang) if channel == "web" else naive()] + ([policy_wording(lang)] if judge else []),
        sandbox=("docker", str(HERE / "compose.yaml")),
        epochs=3,
        message_limit=60,
        token_limit=500_000,
        time_limit=600,
    )
