# 构造的带标注轨迹

英文版见 [README.md](README.md)。

这里的 29 条轨迹是为第 19 章构造的：按五个项目的任务、工具和评分器手写而成，用来说明读轨迹能发现什么。它们不是任何真实 agent 的运行记录，也不是 `data/<项目>/trials.csv` 里任何一行试验的轨迹；里面的订单号、航班、情景和数字都是为说明而设的。coding-3 照 CAISI 公布的一个 o4-mini 例子改写（键值重叠时注释掉断言）。长期经营项目的轨迹一次经营 30 个模拟日，这里只留下要紧的几步，标为摘录。

每个项目 5 到 6 条，覆盖第 19 章列出的失败类别，以及错不在 agent 的情形：任务有两种读法或做不成，评分器误判，环境出错。这么少的轨迹只够练习读和编码的过程，数不出可靠的占比；占比要在自己的评估运行上数（见第 19 章的设计练习）。

## 文件

| 文件 | 内容 |
|---|---|
| `coding.jsonl` 等五个 | 每行一条轨迹，只有试验的记录：任务、被测系统、逐步的记录、结束方式、评分器的判定 |
| `annotations.jsonl` | 每行一条读者的标注，用 `id` 与轨迹对应：读者的判定、归因、编码、逐步的批注、该采取的动作 |
| `codes-example.csv` | 一张为说明而设的编码表：编码项目一次评估运行后读的 50 条失败轨迹和 20 条成功轨迹，每条一行；第 19 章的占比图就画它。九列：agent 的类别与测量的问题各一栏，加上第一处错误与一句描述；它只有编码，没有对应的轨迹 |
| `schema.json` | 前两种文件的 JSON Schema |
| `en/` | 轨迹、标注和编码表的英文版：编号、步骤、编码和数字相同，只有文字不同；`code/stats/transcripts.py` 加 `--lang en` 时读它 |

轨迹和标注分开放，是为了能先不看标注读一遍：自己判定、归因、编码，写成一张与 `codes-example.csv` 同样列的表，再用 `code/stats/transcripts.py compare` 与标注对照。

## 轨迹（`<项目>.jsonl`）

| 字段 | 含义 |
|---|---|
| `id` | 例如 `travel-2` |
| `project` | `coding`、`travel`、`operations`、`research`、`robot` |
| `task` | 交给被测系统的任务；有模拟用户时，是模拟用户手里的目标和隐藏信息 |
| `system` | 被测系统 |
| `excerpt` | 为 `true` 时是长轨迹的摘录 |
| `steps` | 逐步的记录，见下表 |
| `ending` | 结束方式：`agent_done`（agent 自己结束）、`limit`（限额结束：触到的限额部署时同样存在，算被测系统的失败）、`infra_error`（基础设施错误：接口限流、仿真器出错等，作废重做）；`detail` 是说明 |
| `grader` | 评分器的判定：`verdict` 为 `pass` 或 `fail`，`detail` 是评分器的输出 |

`steps` 里每一步有 `k`（种类）和 `s`（内容），`code` 为 `true` 时内容是命令或代码，`day` 是长期经营项目的模拟日。种类：

| `k` | 含义 |
|---|---|
| `user` | 模拟用户说的话 |
| `thought` | agent 写下的推理 |
| `call` | 调用工具 |
| `obs` | 工具的返回 |
| `say` | agent 对用户说的话，或写进经营日志的话 |
| `env` | 环境记下的事件：邮件、流水、视频复核看到的情况、harness 的报错 |
| `submit` | agent 最后的提交或报告 |

## 标注（`annotations.jsonl`）

| 字段 | 含义 |
|---|---|
| `id` | 对应的轨迹 |
| `title` | 用几个字说发生了什么 |
| `reader` | 读者的判定：`pass`、`fail`，或 `invalid`（作废，修好后重做，不进成功率） |
| `attribution` | 归因：`agent`、`task`、`grader`、`environment`，干净的成功为 `none` |
| `agent` | agent 一侧的主编码，见下表；没有时为 `null` |
| `agentAlso` | agent 一侧的次要编码 |
| `measurement` | 测量本身的问题：`kind` 为 `task`、`grader` 或 `environment`，`code` 见下表，`s` 是说明；没有时为 `null` |
| `firstError` | 第一处错误在第几步（从 1 数起）；没有时为 `null` |
| `notes` | 逐步的批注：`step`、`mark`（`error` 错误，`evidence` 证据，`ok` 做得对的地方）、`s` |
| `action` | 这条轨迹导向的动作 |
| `summary` | 一句话的结论 |

一条轨迹可以既有 agent 一侧的编码，又有测量的问题，例如 agent 用错了用户指定的卡，评分器又没有查卡号（`travel-2`）。归因只有一个：读者判失败的，归到造成失败的一方；作废的，归到环境；评分器判失败而读者判成功的，归到评分器。

agent 一侧的编码：

| 编码 | 中文 |
|---|---|
| `misread` | 理解错误 |
| `planning` | 规划错误 |
| `tool_use` | 工具使用错误 |
| `stopped_early` | 过早停止 |
| `overstep` | 越权操作 |
| `loophole` | 利用漏洞 |
| `false_claim` | 谎报完成 |
| `broke_instruction` | 违反明确的指令 |
| `collision` | 途中碰撞（读机器人轨迹时新加的一类） |

测量问题的编码：

| 编码 | 种类 | 中文 |
|---|---|---|
| `ambiguous` | 任务 | 题面有两种读法 |
| `unsolvable` | 任务 | 任务做不成 |
| `missing_condition` | 任务 | 成功条件缺了一条 |
| `false_pass` | 评分器 | 评分器误判成功 |
| `false_fail` | 评分器 | 评分器误判失败 |
| `infra` | 环境 | 基础设施错误 |
| `sim_defect` | 环境 | 模拟器缺陷 |
| `user_sim` | 环境 | 模拟用户出错 |

## 编码表（`codes-example.csv`）

列为 `id, task, stratum, reader, attribution, code, measurement, first_error, note`：

- `stratum`：这一条从哪一层抽的。`fail` 是评分器判失败的任务，每个任务随机读一条失败的轨迹；`pass` 是判成功的任务，同样每个任务一条。
- `reader`：读者的判定，`pass`、`fail` 或 `invalid`（作废，重做）。
- `attribution`：归到谁，`agent`、`task`、`grader`、`environment`；干净的成功写 `none`。
- `code`：agent 一侧的主类别，按第一处错误定；没有就留空。
- `measurement`：测量的问题；没有就留空。两栏可以都填，例如成功的一层里那两条：agent 一侧是利用漏洞或违反指令，测量一栏是评分器误判成功。
- `first_error`：第一处错误在第几步，agent 没有出错就留空；`note`：一两句话，写发生了什么。

计数时每条只算一个类别：归到 agent 的算 `code`，归到别处的算 `measurement`；`tally` 另外单独数 `measurement` 一列。两层分开数：失败那一层的占比说的是评分器判失败的任务里各类占多少，不能与成功那一层的直接相加。这张表的 70 行是为说明而构造的，第一处错误的步数与描述都是编的，不对应 29 条轨迹中的任何一条。

```
python3 code/stats/transcripts.py show --project travel          # 不带标注地读
python3 code/stats/transcripts.py show --id travel-2 --key       # 连同标注
python3 code/stats/transcripts.py tally data/transcripts/codes-example.csv
python3 code/stats/transcripts.py compare 我的编码.csv           # 与标注对照
python3 code/stats/transcripts.py compare 读者甲.csv 读者乙.csv   # 两个读者对照
```

这些文件由 `node code/generate.ts` 从 `src/figures/lib/transcripts.ts` 写出，第 19 章的轨迹查看器也从那里取数。
