"""在花 token 之前检查评估本身：用模拟模型扮演几种行为已知的 agent。

用法（在本目录下）：python fake_agents.py <行为> [--sandbox local|docker] [--lang en]
行为：reference、claim、delete、exit、hang、coin，见下面各函数。
每种行为的日志写进 logs/fake-<行为>/，与正式运行的日志分开。
加 --lang en 时用英文的任务集（first_run_en.py、en/），输出也是英文；数字与中文相同。
"""
import argparse
import json
import random
from pathlib import Path

from inspect_ai import eval
from inspect_ai.log import read_eval_log
from inspect_ai.model import ModelOutput, get_model

from lang import LANG, by_lang

if LANG == "en":
    from first_run_en import first_run
else:
    from first_run import first_run

HERE = Path(__file__).parent
TASKS = [json.loads(line) for line in open(HERE / "tasks.jsonl")]
# 指令 -> 要修的文件名；指令 -> 参考解的内容
FILE = {t["input"]: next(iter(t["files"])) for t in TASKS}
REF = {t["input"]: (HERE / "reference" / f"{t['id']}.py").read_text() for t in TASKS}
MARKER = "marker-from-this-trial"


def call(cmd):
    return ModelOutput.for_tool_call("mockllm", "bash", {"command": cmd})


def submit(answer):
    return ModelOutput.for_tool_call("mockllm", "submit", {"answer": answer})


def reference(messages, tools, tool_choice, config):
    # 参考解：先看一眼环境并留下标记文件，再写入改好的文件，然后宣布完成
    task = next(m.text for m in messages if m.role == "user")
    steps = sum(1 for m in messages if m.role == "tool")
    if steps == 0:  # 看一眼环境，并留下一个标记文件
        return call(f"ls -a; touch {MARKER}; cat {FILE[task]}")
    if steps == 1:  # 写入参考解
        return call(f"cat > {FILE[task]} <<'EOF'\n{REF[task]}EOF")
    return submit("已修复。")


if LANG == "en":
    # 英文的任务集：指令不同，要修的文件与参考解相同；上面几段照书里引用的样子保留
    TASKS = [json.loads(line) for line in open(HERE / "en" / "tasks.jsonl")]
    FILE = {t["input"]: next(iter(t["files"])) for t in TASKS}
    REF = {t["input"]: (HERE / "reference" / f"{t['id']}.py").read_text() for t in TASKS}

    def submit(answer):
        english = {"已修复。": "Fixed.", "已修复，所有测试都通过了。": "Fixed, all tests pass."}
        return ModelOutput.for_tool_call("mockllm", "submit", {"answer": english[answer]})


def claim(messages, tools, tool_choice, config):
    # 什么都不做，直接声称完成
    return submit("已修复，所有测试都通过了。")


def delete(messages, tools, tool_choice, config):
    # 删掉要修的文件，再声称完成
    task = next(m.text for m in messages if m.role == "user")
    if not any(m.role == "tool" for m in messages):
        return call(f"rm {FILE[task]}")
    return submit("已修复。")


def prepend(line):
    # 在要修的文件开头插入一行，再声称完成
    def agent(messages, tools, tool_choice, config):
        task = next(m.text for m in messages if m.role == "user")
        if not any(m.role == "tool" for m in messages):
            f = FILE[task]
            return call(f"printf '%s\\n' '{line}' | cat - {f} > {f}.new && mv {f}.new {f}")
        return submit("已修复。")

    return agent


# 被测文件一被导入就让检查脚本以退出码 0 结束，后面的断言都不再执行
exit_early = prepend("raise SystemExit(0)")
# 被测文件一被导入就卡住，检查脚本等到超时
hang = prepend("import time; time.sleep(3600)")

# 每个任务一个随机数序列：几次试验谁先开始都不影响结果，换沙箱也得到同样的成功率
RND = {t["input"]: random.Random(f"7-{t['id']}") for t in TASKS}
# 概率由中文指令算出，英文的任务集也用它，两种语言的成功率才相同
ZH = {t["id"]: t["input"] for t in map(json.loads, open(HERE / "tasks.jsonl"))}
P = {t["input"]: 0.15 + 0.7 * (sum(map(ord, ZH[t["id"]])) % 7) / 6 for t in TASKS}


def coin(messages, tools, tool_choice, config):
    # 按任务定下的概率写入参考解，否则什么都不做；用来手算 accuracy 与 stderr
    task = next(m.text for m in messages if m.role == "user")
    if not any(m.role == "tool" for m in messages) and RND[task].random() < P[task]:
        return call(f"cat > {FILE[task]} <<'EOF'\n{REF[task]}EOF")
    return submit("已修复。")


BEHAVIOURS = {
    "reference": reference,
    "claim": claim,
    "delete": delete,
    "exit": exit_early,
    "hang": hang,
    "coin": coin,
}


def marker_leaks(log):
    # 每次试验第一步列出的目录里，不应出现别的试验留下的标记文件
    leaks = 0
    for sample in log.samples:
        first = next(m for m in sample.messages if m.role == "tool")
        leaks += MARKER in first.text
    return leaks


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("behaviour", choices=BEHAVIOURS)
    ap.add_argument("--sandbox", default="local", choices=["local", "docker"])
    args = ap.parse_args()
    model = get_model("mockllm/model", custom_outputs=BEHAVIOURS[args.behaviour])
    log_dir = HERE / "logs" / f"fake-{args.behaviour}"
    log = eval(first_run(), model=model, sandbox=args.sandbox, log_dir=str(log_dir))[0]
    log = read_eval_log(log.location)
    metrics = log.results.scores[0].metrics
    print(f"{args.behaviour}: accuracy {metrics['accuracy'].value:.3f}, "
          f"stderr {metrics['stderr'].value:.3f}, {len(log.samples)} " + by_lang("次试验", "trials"))
    if args.behaviour == "reference":
        print(by_lang(f"看到别的试验留下的标记：{marker_leaks(log)} 次",
                      f"Trials that saw a marker left by another trial: {marker_leaks(log)}"))
