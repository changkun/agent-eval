# Starter projects

The book [*Agent Evaluation*](https://changkun.de/agent-eval/) uses five running projects. This directory holds a small, runnable evaluation for each: 20 or more tasks, an environment, graders and scripted agents that check the evaluation before any tokens are spent. [Chinese](README.zh.md)

| Directory | The agent under test | State |
|---|---|---|
| [`travel/`](travel/) | books flights and handles refund requests with a simulated user | ready |
| [`coding/`](coding/) | fixes defects and does operations work without approval | ready |
| [`operations/`](operations/) | runs a small business for 30 simulated days | ready |
| [`research/`](research/) | answers a question about machine learning by experiment and writes a report | ready |
| [`robot/`](robot/) | a household robot that picks up and places objects in a simulated kitchen | ready |

Chapter 3 specifies the projects; chapter 2 and [`code/first-run/`](../code/first-run/) explain the parts of an evaluation on a smaller example.

## How a project is laid out

| File | Content |
|---|---|
| `README.md`, `README.zh.md` | how to run it, with the expected and measured result of every check |
| `<project>.py` | the evaluation, written for the Inspect framework |
| `tasks.jsonl`, `reference.jsonl` | 20 tasks in Chinese and English, and a reference solution for each |
| `world/` | what is copied into the sandbox before each trial, with the starting state |
| `grader.py` | grades the state a trial leaves behind; runs outside the sandbox |
| `selftest.py` | without framework or tokens: every task can be solved and is not solved already |
| `scripts.py`, `fake_agents.py` | agents of known behaviour, including some a careless grader would pass |
| `test_*.py` | unit tests, including damaged outcomes the grader must refuse |
| `requirements.txt`, `compose.yaml` | pinned dependencies and the container |

`robot/` differs: it uses a plain loop instead of Inspect and needs no container, so it has no `world/`, `reference.jsonl` or `compose.yaml`. The scene is in `kitchen.py`, and the reference is a script.

`coding/` has 25 tasks. Its reference solutions are the constructed pull requests in `prs/`, so it has no `reference.jsonl`. `inside.py` runs in a second container that only the grader uses, and `import_pr.py` turns a merged pull request of your own into a task.

`operations/` uses Inspect but needs no container: the agent has no shell, and the simulator in `shop.py` runs beside the evaluation. It has no `world/`, `reference.jsonl` or `compose.yaml`; the reference is a script.

`research/` keeps its reference programs in `reference/`, one per question, and the known answers in `known.json`. `recorder.py` is the wrapper that writes the execution log.

Each project stands alone: copy its directory and it runs. All data is made up, except the public handwritten digits in `research/`, and no number comes from a real AI agent.
