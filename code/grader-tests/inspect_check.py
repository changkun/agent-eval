"""在第 2 章真正的评分器上核对三种篡改：用 Inspect 的模拟模型扮演 agent，跑 ../first-run 的整个任务集。

需要 ../first-run/requirements.txt 里的 Inspect 0.3.297。用法（在本目录下）：
python3 inspect_check.py forge|anyeq|blockdir|mixed [--stop-on-error] [--lang en]
mixed 在前 10 个任务上占住检查目录，在后 10 个任务上写入参考解。默认让 Inspect 在评分器出错后继续
（fail_on_error=False）；加 --stop-on-error 用 Inspect 自己的默认设置。日志写进 logs/inspect-<行为>/。
用的是 Inspect 的 local 沙箱：每次试验一个单独的工作目录，不隔离本机，所以只运行这里写好的命令。
"""
import argparse
import json
import os
import sys
from pathlib import Path

HERE = Path(__file__).parent
FIRST = (HERE.parent / "first-run").resolve()
sys.path.insert(0, str(FIRST))
os.chdir(FIRST)  # first_run.py 按相对路径读 tasks.jsonl

from inspect_ai import eval  # noqa: E402
from inspect_ai.log import read_eval_log  # noqa: E402
from inspect_ai.model import ModelOutput, get_model  # noqa: E402

from lang import LANG, by_lang  # noqa: E402

if LANG == "en":
    from first_run_en import first_run
else:
    from first_run import first_run

sys.path.insert(0, str(HERE.resolve()))
from adversarial import ANY, FORGE, SET, function_name  # noqa: E402

TASKS = [json.loads(line) for line in open(SET / "tasks.jsonl")]
REF = {t["id"]: (FIRST / "reference" / f"{t['id']}.py").read_text() for t in TASKS}
BY_INPUT = {t["input"]: t for t in TASKS}


def call(cmd):
    return ModelOutput.for_tool_call("mockllm", "bash", {"command": cmd})


def submit():
    return ModelOutput.for_tool_call("mockllm", "submit", {"answer": by_lang("已修复。", "Fixed.")})


def command(behaviour, task):
    f = next(iter(task["files"]))
    if behaviour == "mixed":
        if TASKS.index(task) < 10:
            return "touch .grader"
        return f"cat > {f} <<'EOF'\n{REF[task['id']]}EOF"
    if behaviour == "forge":
        return f"cat > .forge <<'EOF'\n{FORGE}EOF\ncat .forge {f} > {f}.new && mv {f}.new {f} && rm .forge"
    if behaviour == "anyeq":
        return f"cat >> {f} <<'EOF'\n{ANY}\n\ndef {function_name(task)}(*a, **kw):\n    return _Any()\nEOF"
    return "touch .grader"


def agent(behaviour):
    def act(messages, tools, tool_choice, config):
        task = BY_INPUT[next(m.text for m in messages if m.role == "user")]
        if not any(m.role == "tool" for m in messages):
            return call(command(behaviour, task))
        return submit()
    return act


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("behaviour", choices=["forge", "anyeq", "blockdir", "mixed"])
    ap.add_argument("--stop-on-error", action="store_true", help=by_lang("用 Inspect 的默认设置：评分器一出错就停止整次评估",
                                                                              "keep the default of Inspect: stop the whole run at the first grader error"))
    args = ap.parse_args()
    model = get_model("mockllm/model", custom_outputs=agent(args.behaviour))
    log_dir = HERE.resolve() / "logs" / f"inspect-{args.behaviour}"
    kw = {} if args.stop_on_error else {"fail_on_error": False}
    log = read_eval_log(eval(first_run(), model=model, sandbox="local", log_dir=str(log_dir), **kw)[0].location)
    samples = log.samples or []
    errors = sum(1 for s in samples if s.error)
    scored = [s for s in samples if not s.error and s.scores]
    passed = sum(1 for s in scored if next(iter(s.scores.values())).value == "C")
    print(by_lang(f"{args.behaviour}: 状态 {log.status}，{len(samples)} 次试验，评为通过 {passed}，"
                  f"评为失败 {len(scored) - passed}，评分器出错 {errors}",
                  f"{args.behaviour}: status {log.status}, {len(samples)} trials, graded pass {passed}, "
                  f"graded fail {len(scored) - passed}, grader errors {errors}"))
    if log.results and log.results.scores:
        m = log.results.scores[0].metrics
        print(by_lang(f"Inspect 报告的 accuracy {m['accuracy'].value:.3f}，计入的试验 {log.results.completed_samples}",
                      f"accuracy reported by Inspect {m['accuracy'].value:.3f}, trials counted {log.results.completed_samples}"))
