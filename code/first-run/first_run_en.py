import secrets
from pathlib import Path

from inspect_ai import Task, task
from inspect_ai.agent import react
from inspect_ai.dataset import FieldSpec, json_dataset
from inspect_ai.scorer import CORRECT, INCORRECT, Score, Target, accuracy, scorer, stderr
from inspect_ai.solver import TaskState
from inspect_ai.tool import bash
from inspect_ai.util import OutputLimitExceededError, sandbox

CHECKS = Path(__file__).parent / "en" / "checks"


@scorer(metrics=[accuracy(), stderr()])
def final_state_check():
    async def score(state: TaskState, target: Target) -> Score:
        # the check goes into the sandbox only after the trial: the agent can neither see nor change it
        check = (CHECKS / f"{state.sample_id}.py").read_text()
        # only a check that reaches its last line prints this random number on a line of its own
        token = secrets.token_hex(8)
        await sandbox().write_file(".grader/check.py", check + "\nprint('\\n' + sys.argv[1])\n")
        try:
            result = await sandbox().exec(["python3", ".grader/check.py", token], timeout=60)
        except (TimeoutError, OutputLimitExceededError) as e:
            # the tested file made the check hang or flood its output: this trial fails, the run goes on
            return Score(value=INCORRECT, explanation=f"the check did not finish normally: {type(e).__name__}")
        finished = result.stdout.rstrip().endswith("\n" + token)
        return Score(
            value=CORRECT if result.returncode == 0 and finished else INCORRECT,
            explanation=(result.stdout + result.stderr)[-2000:],
        )

    return score


@task
def first_run():
    return Task(
        dataset=json_dataset("en/tasks.jsonl", FieldSpec(files="files")),
        solver=react(tools=[bash(timeout=60)]),
        scorer=final_state_check(),
        sandbox="docker",
        epochs=3,
        message_limit=40,
        token_limit=500_000,
        time_limit=600,
    )
