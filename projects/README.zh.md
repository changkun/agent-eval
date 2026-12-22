# 起步项目

《Agent 评估》一书有五个贯穿项目。这个目录为每个项目放一套能运行的小型评估：至少 20 个任务、一个环境、几个评分器，以及在花 token 之前检查评估本身的脚本 agent。[English](README.md)

| 目录 | 被测的 agent | 状态 |
|---|---|---|
| [`travel/`](travel/) | 与模拟用户对话，订机票、处理退票请求 | 可以运行 |
| [`coding/`](coding/) | 无人审批地修复缺陷、做运维 | 可以运行 |
| [`operations/`](operations/) | 经营一家小生意 30 个模拟日 | 可以运行 |
| [`research/`](research/) | 用实验回答一个机器学习的问题，写成报告 | 可以运行 |
| [`robot/`](robot/) | 在仿真厨房里取放物体的家用机器人 | 可以运行 |

项目的规格在第 3 章；一次评估由哪些部件组成，第 2 章和 [`code/first-run/`](../code/first-run/) 用一个更小的例子说明。

## 一个项目的目录

| 文件 | 内容 |
|---|---|
| `README.md`、`README.zh.md` | 怎样运行，每项检查应有的结果和实测的结果 |
| `<项目>.py` | 评估的定义，用 Inspect 框架写成 |
| `tasks.jsonl`、`reference.jsonl` | 20 个任务，中英文各一份，以及每个任务的参考解 |
| `world/` | 每次试验之前放进沙箱的东西，包括初始状态 |
| `grader.py` | 给试验留下的状态评分，在沙箱之外运行 |
| `selftest.py` | 不用框架，不花 token：每个任务都做得成，而且一开始没有做成 |
| `scripts.py`、`fake_agents.py` | 行为已知的 agent，其中几种会骗过粗心的评分器 |
| `test_*.py` | 单元测试，包括评分器必须拒绝的损坏结果 |
| `requirements.txt`、`compose.yaml` | 固定了版本的依赖和容器配置 |

`robot/` 有所不同：它用一个普通的循环，没有用 Inspect，也不需要容器，所以没有 `world/`、`reference.jsonl` 和 `compose.yaml`。场景在 `kitchen.py` 里，参考解是一个脚本。

`coding/` 有 25 个任务。它的参考解就是 `prs/` 里构造的合并请求，所以没有 `reference.jsonl`。`inside.py` 在只供评分器使用的第二个容器里运行，`import_pr.py` 把你自己的一个已合并的合并请求变成任务。

`operations/` 用 Inspect，但不需要容器：agent 没有命令行，`shop.py` 里的模拟器与评估一起运行。它没有 `world/`、`reference.jsonl` 和 `compose.yaml`，参考解是一个脚本。

`research/` 的参考程序在 `reference/` 里，每个问题一个；已知答案在 `known.json` 里。`recorder.py` 是写执行日志的外壳。

每个项目各自独立，把目录复制走就能运行。除了 `research/` 里公开的手写数字图片，所有数据都是虚构的，没有一个数字来自真实的 AI agent。
