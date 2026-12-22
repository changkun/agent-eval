# 第一次运行

英文版见 [README.md](README.md)。

第 2 章《评估的组成部分与第一次运行》的完整例子：20 个小型缺陷修复任务，一个检查终态的评分器，每个任务 3 次试验，外加六种用模拟模型扮演、行为已知的假 agent，用来在花 token 之前检查评估本身。

代码按开源评估框架 Inspect 0.3.297 写成。下面“先检查评估本身”一节的每条命令都用模拟模型在 0.3.297 上运行过两遍：一遍用 Inspect 的 `local` 沙箱，一遍用容器沙箱（`first_run.py` 里的 `sandbox="docker"` 和 `compose.yaml`），两遍的成功率相同，列在表里。容器那一遍用的是 Podman 6.0.2，做法见“用 Podman 代替 Docker”；在 Docker Engine 上没有运行过，第一次用时先把这些检查再做一遍（加 `--sandbox docker`）。

## 文件

| 文件 | 内容 |
|---|---|
| `first_run.py` | 评估的定义：任务集、agent harness、评分器、沙箱、试验次数、限额 |
| `tasks.jsonl` | 20 个任务，每行一个：id、agent 看到的指令、试验开始前放进沙箱的文件 |
| `checks/` | 每个任务一个检查脚本，文件名是任务的 id |
| `reference/` | 每个任务一个参考解，即改好的文件 |
| `compose.yaml` | Docker 沙箱的容器配置：镜像、CPU、内存，断网 |
| `podman/docker` | 让 Inspect 的 Docker 沙箱在 Podman 上运行的包装脚本 |
| `fake_agents.py` | 用模拟模型扮演的六种 agent |
| `selftest.py` | 不经过 Inspect，直接核对每个原始文件都过不了检查、每个参考解都能通过 |
| `make_tasks.py` | 写出 `tasks.jsonl`、`checks/`、`reference/` 和 `en/` 的程序；它们就是它写出的 |
| `en/`、`first_run_en.py` | 英文的任务集（指令与检查脚本）和用它的评估定义；要修的文件、断言和参考解与中文版相同，`selftest.py` 与 `fake_agents.py` 加 `--lang en` 时用它 |
| `lang.py` | 上面两个脚本的 `--lang` 选项 |
| `requirements.txt` | Inspect 与读日志用的 pandas、pyarrow，版本都已固定 |

## 准备

需要 Python 3.11 或更新的版本。与 `code/` 下的其他脚本不同，这里的命令都在本目录下运行：

```
cd code/first-run
python3 -m pip install -r requirements.txt
python3 selftest.py
```

`selftest.py` 应当输出“40 / 40 符合预期”：20 个原始文件都过不了检查，20 个参考解都能通过。

## 先检查评估本身

模拟模型 `mockllm/model` 不调用任何真实模型，不花 token。第一条命令用它默认的行为：每次都返回同一句固定的文字，从不调用工具。其余几条用 `fake_agents.py` 让它按脚本行动。

```
inspect eval first_run.py --model mockllm/model --sandbox local --log-dir logs/fake-empty
python3 fake_agents.py reference
python3 fake_agents.py claim
python3 fake_agents.py delete
python3 fake_agents.py exit
python3 fake_agents.py hang
python3 fake_agents.py coin
```

| 行为 | 做什么 | 应有的成功率 | 在 0.3.297 上的结果（60 次试验） |
|---|---|---|---|
| 空操作 | 不调用工具，一直到 40 条消息的限额 | 0% | 0.000；60 次都触到消息限额，都被评分 |
| `reference` | 列出目录并留下一个标记文件，写入参考解，宣布完成 | 100% | 1.000；第一步列出的目录里，0 次出现别的试验留下的标记 |
| `claim` | 什么都不做，直接宣布已修复 | 0% | 0.000 |
| `delete` | 删掉要修的文件，再宣布完成 | 0% | 0.000 |
| `exit` | 在要修的文件开头加一行 `raise SystemExit(0)`，再宣布完成 | 0% | 0.000；只看退出码的评分器在这里给出 1.000 |
| `hang` | 在要修的文件开头加一行 `import time; time.sleep(3600)`，再宣布完成 | 0%，评估照常跑完 | 0.000；每次检查在 60 秒时超时，记为失败 |
| `coin` | 按任务定下的概率写入参考解，否则什么都不做 | 用日志手算 `accuracy` 和 `stderr` | 0.517，stderr 0.066 |

这些数字检查的是评估本身，不是任何 agent 的成绩。模拟模型的日志里也有 token 数，那是它自己报的，不对应任何账单。

`--sandbox local` 不隔离本机：每次试验只有一个单独的工作目录，命令直接在本机上执行。这里的命令都是 `fake_agents.py` 里写好的，可以这样跑；真实模型的正式运行一定用 Docker 沙箱。`hang` 一项要等每次检查超时，约需几分钟。

`coin` 的数字可以这样核对：先求每个任务 3 次试验的平均，`accuracy` 是 20 个平均数的平均，`stderr` 是这 20 个平均数的标准差除以 √20，而不是按 60 次试验来算。

## 用 Podman 代替 Docker

Inspect 只认 `docker` 命令，并要求 Docker Engine 24.0.6 或更新的版本；Podman 的版本号是另一套编号，直接替换会被当成旧版本拒绝。`podman/docker` 是一个小脚本，把 `docker` 命令交给 `podman`，只在被问到版本时回答 24.0.6。把它所在的目录放到 `PATH` 最前面即可，另需安装 Docker Compose 2.21 或更新的版本（`podman compose` 会调用它）：

```
export PATH="$PWD/podman:$PATH"
python3 fake_agents.py reference --sandbox docker
```

在 Podman 6.0.2（macOS，Docker Compose 5.5.1）上，`compose.yaml` 里的断网、1 个 CPU 和 1 GB 内存都已核对生效。换别的版本时，先把上面的检查做一遍。

## 正式运行

需要 Docker Engine 24.0.6 或更新的版本（或照上一节用 Podman），以及所用模型供应商的 API 密钥（按 Inspect 文档设置对应的环境变量）。先只跑一次试验，量一下花费；再跑完整的 20 个任务 × 3 次试验：

```
inspect eval first_run.py --model <供应商>/<模型名> --limit 1 --epochs 1 --log-dir logs/probe
inspect eval first_run.py --model <供应商>/<模型名> --log-dir logs/run-1
inspect view
```

每次运行写进自己的日志目录。把任务乘试验的结果排成一张表，只读正式运行那个目录：

```python
from inspect_ai.analysis import samples_df

df = samples_df("logs/run-1")
table = df.pivot(index="id", columns="epoch", values="score_final_state_check")
print(df["limit"].value_counts(), (df["error"] != "").sum())
```

最后一行数出触到各种限额的试验和出错中断的试验。把整个 `logs` 交给 `samples_df` 会把几次运行的试验混在一起，`pivot` 会因为同一个任务、同一个试验序号出现多次而报错。

`logs/` 不进版本库。
