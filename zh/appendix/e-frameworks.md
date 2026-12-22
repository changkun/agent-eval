---
status: done
synopsis: "本书提到的评估框架与工具：评估框架与追踪平台、读轨迹的工具、机器人评估、执行与沙箱、场景生成与基准审计、统计分析和随书代码。每个条目写明做什么、维护方与地区、许可证和状态，按 2026 年 12 月 16 日的公开页面核对，并指向讨论它的章节。"
---
# 框架与工具目录 {#sec-app-frameworks}

选一个评估框架之前，通常要先回答几个问题：它管不管沙箱，评分器能不能换，能不能重复试验、给不给区间，许可证是什么，现在谁在维护。这里把本书正文提到的工具集中列出，每条写明做什么、维护方与所在地区、许可证与状态，以及正文在哪一节讲到它。条目只做查阅之用，道理在所指的章节里。

收录的是读者可以拿来搭建、运行、评分、阅读或监控一次评估的软件和服务。被测的 agent harness、模型服务方和推理引擎不收；一个项目既是基准又有评估代码的，这里只列代码一面，基准一面见 [@sec-app-benchmarks]。正文还提到一些不在收录范围内的名字，例如被测的 harness、模型服务方和基准自带的评审模型，最后一节列出其中常见的几类和不收的原因。

维护方、许可证、版本和状态都按 2026 年 12 月 16 日读到的公开页面核对：代码仓库默认分支上的最近一次提交，PyPI 上的最新版本，以及项目自己的文档；用到的仓库、分支和提交列在 [@sec-app-frameworks-record]。CAISI 的轨迹审查工具和 Clio 只有文章或论文，没有给出代码仓库，许可证一栏写“没有核对”，其余内容依据正文引用的来源。“文档未说明”指文档里没有写，不等于做不到；“无许可证文件”指仓库里找不到许可证文件。

地区指核对当天的维护方所在的地区，依据 [@sec-governance-regions] 的三张表或维护方自己的页面；两者都没有写明的写“未注明”，由开源基金会托管、多国参与的项目写“国际”。项目换过维护方的，维护方一栏用括号写明原来的归属。[@sec-app-benchmarks] 的地区按另一条规则，取基准发布时第一作者的第一单位，所以同一个项目在两处可能不同。例如 RoboArena，附录四按第一作者的第一单位写北美；这里的维护方是多所大学的研究者，没有写明地区，写“未注明”。表里不排名次，也不评哪个更好。框架更新很快，用之前按核对记录里的仓库再打开一次。

::: {.table #tbl-app-e-counts title="各类条目的数目与地区（截至 2026 年 12 月 16 日）"}
| 类别 | 条目 | 按地区 |
|---|---|---|
| 评估框架 | 8 | 中国 2，欧洲 2，北美 4 |
| 评估与追踪平台 | 4 | 北美 3，国际 1 |
| 读轨迹的工具 | 8 | 欧洲 1，北美 6，本书 1 |
| 机器人评估 | 8 | 北美 7，未注明 1 |
| 执行与沙箱 | 13 | 中国 1，欧洲 2，北美 7，国际 2，未注明 1 |
| 场景生成与基准审计 | 6 | 北美 5，未注明 1 |
| 统计分析 | 3 | 欧洲 1，北美 1，本书 1 |
| 随书代码 | 7 | 本书 7 |
| 全部（不重复计） | 55 | 中国 3，欧洲 6，北美 33，国际 3，未注明 3，本书 7 |
:::

@fig-app-e-catalogue 按类别、地区、功能和许可证筛选这些条目，每张卡片链接到正文讨论它的章节；页面不运行脚本时，读下面各表即可，内容相同。

```{figure}
//| figure: app-e-catalogue
//| label: fig-app-e-catalogue
//| fig-cap: "本附录的条目，可按类别、地区、三项功能和开源许可证筛选，所选条件同时满足。数据与下面各表相同，出自同一份目录：许可证、维护方与地区截至 2026 年 12 月 16 日，依据正文的条目注明没有核对。功能只在读到的文档或正文写明时记下，没有记下不等于做不到；开源许可证指所列代码以 MIT 或 Apache-2.0 发布，只开源客户端的商业服务不算。"
```

筛选用的三项功能和开源许可证各记在哪些条目上，见 @tbl-app-e-functions。

::: {.table #tbl-app-e-functions title="筛选项记下的条目（截至 2026 年 12 月 16 日）"}
| 筛选项 | 条目 |
|---|---|
| 能读轨迹 | Inspect、Harbor、AgentCompass、LangSmith、Langfuse、Inspect View、Harbor 的查看器、Inspect Scout、Docent、CAISI 的轨迹审查工具、MAST、Clio、随书的轨迹脚本 |
| 给出区间 | Inspect、HiBayES、METR 的 eval-analysis-public、随书的统计脚本、<code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">compare.py</span> <span class="nb">--gate</span></code> |
| 隔离运行试验 | Inspect、Harbor、Inspect Harbor、HAL 的评估 harness、AgentCompass、LangSmith、Docker Engine（moby）与 Docker Compose、Podman、Kubernetes、gVisor、Firecracker、Docker Sandboxes、Inspect 的 Kubernetes 沙箱、Inspect 的 Proxmox 沙箱、Modal、E2B、Daytona、<code><span class="nb">code</span>/<span class="nb">first-run</span></code> |
| 开源许可证 | Inspect、Harbor、Inspect Harbor、AgentCompass、OpenCompass、COMPL-AI、τ²-bench 的评分代码、Langfuse、W&B Weave、OpenTelemetry 生成式 AI 语义约定、Inspect View、Harbor 的查看器、Inspect Scout、Docent、AutoEval、RoboArena、SIMPLER、RobotArena ∞、WorldGym、OmniGibson（BEHAVIOR-1K）、ManiSkill3、Habitat 3.0（habitat-lab）、Docker Engine（moby）与 Docker Compose、Podman、Kubernetes、gVisor、Firecracker、Inspect 的 Kubernetes 沙箱、Inspect 的 Proxmox 沙箱、LiteLLM、Petri、Bloom、Reasoning Gym、verifiers 与 Environments Hub、SWE-smith、BenchJack、HiBayES |
:::

## 评估框架 {#sec-app-frameworks-general}

围绕任务、环境和试验组织的开源框架，擅长在隔离的环境里成批运行试验（[@sec-architecture-frameworks]）。

::: {.table #tbl-app-e-framework title="评估框架（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| Inspect | 按任务、求解器和评分器组织评估；内置 agent，也用 agent bridge 接入别处写的 agent；每次试验一个沙箱实例 [@aisi2026inspectai]。见 [@sec-first-run-inspect]、[@sec-architecture-frameworks]、[@sec-execution-isolation] | 欧洲：英国 AI 安全研究所、Meridian Labs；MIT；最近提交 2026 年 12 月 16 日 |
| Harbor | 任务是一个目录：说明、环境定义和写出奖励的验证程序；预先接入一批 agent，本地用 Docker，远端经云端沙箱并行；轨迹存为 ATIF [@harbor2026docs]。见 [@sec-architecture-frameworks]、[@sec-architecture-separation]、[@sec-execution-failures] | 北美：Terminal-Bench 的作者；Apache-2.0；最近提交 2026 年 12 月 16 日 |
| Inspect Harbor | 让 Harbor 格式的任务在 Inspect 里运行；多步任务和 Windows 任务不支持，任务的 MCP 服务器和技能目录不传过去 [@meridian2026harbor]。见 [@sec-architecture-frameworks] | 北美：Meridian Labs；MIT；最近提交 2026 年 12 月 15 日 |
| HAL 的评估 harness | agent 是一个按任务 id 返回结果的 Python 函数；用 Weave 记录调用、LiteLLM 接模型，自动统计花费；上传前加密轨迹 [@princeton2026halharness]。见 [@sec-architecture]、[@sec-architecture-frameworks] | 北美：普林斯顿大学等；无许可证文件；已存档 2026 年 7 月 1 日 |
| AgentCompass | 把基准、harness 和环境分成三个独立部分；harness 可以直接调用模型，也可以是 Claude Code、Codex、OpenHands 等现成的 agent；<code><span class="nb">agentcompass</span> <span class="nb">view</span></code> 在浏览器里显示逐步的轨迹 [@chen2026agentcompass; @agentcompass2026repo]。见 [@sec-architecture-separation]、[@sec-architecture-frameworks]、[@sec-governance-regions] | 中国：上海人工智能实验室；Apache-2.0；最近提交 2026 年 12 月 16 日 |
| OpenCompass | 面向大语言模型的评估平台，接入 100 多个数据集；论文摘要没有提到 agent [@arxiv2026opencompass]。见 [@sec-architecture-gaps]、[@sec-governance-regions] | 中国：上海人工智能实验室；Apache-2.0；最近提交 2026 年 12 月 14 日 |
| COMPL-AI | 把测试对应到欧盟《人工智能法》和准则的评估框架 [@complai2024repo]。见 [@sec-governance-regions] | 欧洲：苏黎世联邦理工学院、INSAIT、LatticeFlow AI；Apache-2.0；最近提交 2026 年 11 月 19 日 |
| τ²-bench 的评分代码 | 评分时把 agent 的工具调用在当前的环境代码里重放，与标准轨迹重建的终态比对；变更记录写明哪些分数能相比，重评用 <code><span class="nb">tau2</span> <span class="nb">evaluate-trajs</span></code> [@sierra2026tau2changelog]。基准一面见 [@sec-app-benchmarks]。见 [@sec-grading-pipeline-regrade] | 北美：Sierra；MIT；最近提交 2026 年 12 月 15 日 |
:::

## 评估与追踪平台 {#sec-app-frameworks-platforms}

围绕线上的追踪记录、数据集和实验组织的平台与约定，擅长把线上的调用变成数据集、组织人工复核、比较应用的两个版本（[@sec-architecture-frameworks]、[@sec-tracing]）。

::: {.table #tbl-app-e-platform title="评估与追踪平台（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| LangSmith | 追踪、带版本的数据集、实验与标注队列；评估器有人工、代码、评审模型和成对比较；线上评估器按采样率给追踪记录评分 [@langchain2026langsmith; @langchain2026online]。见 [@sec-architecture-frameworks]、[@sec-tracing-graders]、[@sec-tracing-sampling] | 北美：LangChain；商业服务，SDK 为 MIT；SDK 0.17.0（2026 年 12 月 16 日），旧 SDK 仓库 2026 年 11 月 11 日存档 |
| Langfuse | 基于 OpenTelemetry 的追踪、带版本的数据集、实验与标注队列，另有线上评估规则；可以自己部署 [@langfuse2026docs; @langfuse2026online]。见 [@sec-architecture-frameworks]、[@sec-tracing-graders]、[@sec-tracing-sampling] | 北美：ClickHouse（2026 年 1 月起，此前是独立的 Langfuse 公司）；MIT（ee 目录除外）；最近提交 2026 年 12 月 15 日 |
| W&B Weave | 记录模型调用的日志库；HAL 用它记下每次调用并按任务分组，它的一个缺陷拖了 HAL 几个月 [@kapoor2026holistic]。见 [@sec-architecture]、[@sec-architecture-build] | 北美：CoreWeave（Weights & Biases 已并入它的 CoreWeave Forge）；Apache-2.0；最近提交 2026 年 12 月 11 日 |
| OpenTelemetry 生成式 AI 语义约定 | 规定追踪记录里 agent 的一轮、模型调用和工具调用怎样命名、带哪些属性；2026 年 11 月有了第一个独立版本 [@otel2026genai]。见 [@sec-tracing-model] | 国际：CNCF 托管的开源项目；Apache-2.0；最近提交 2026 年 12 月 16 日 |
:::

## 六个工具的功能对照 {#sec-app-frameworks-functions}

第 21 章按 agent 接入、隔离、评分器扩展、轨迹格式、成本统计和团队协作比较了 Inspect、Harbor、HAL 的评估 harness、AgentCompass、LangSmith 和 Langfuse（@tbl-c21-fw-agent、@tbl-c21-fw-grade、@tbl-c21-fw-cost）。下面三张表按另外六项对照同样六个工具：任务怎样定义，评分器有哪几种，每个任务能否重复试验、能否固定种子，给不给区间，能否做在线评分，能否对存下的轨迹重评。内容按各家 2026 年 12 月 16 日的文档。

::: {.table #tbl-app-e-fn-tasks title="任务定义与评分器（截至 2026 年 12 月 16 日，按各家文档）"}
| 框架 | 任务定义 | 评分器 |
|---|---|---|
| Inspect | Python 写的任务：数据集、求解器、评分器，沙箱另配 | 代码；内置的评审模型评分器（`model_graded_qa` 等）；人工改分留修改历史 |
| Harbor | 任务目录：说明、环境、验证程序；数据集带版本 | 验证程序（代码）；`rewardkit` 可配评审模型与 agent 评审；人工文档未说明 |
| HAL（已存档） | 基准按约定提供任务与评分程序 | 基准自带的评分程序；评审模型与人工文档未说明 |
| AgentCompass | 基准把原始数据读成统一的任务规格，带 `evaluate` 函数 | `evaluate` 函数（代码）；评审模型与 agent 评审；人工文档未说明 |
| LangSmith | 数据集的样例，一改就生成新版本；实验调用自己的应用 | 人工、代码、评审模型、成对比较；标注队列 |
| Langfuse | 带版本的数据集，由 SDK 逐条送进自己写的任务函数 | 评审模型、标注队列、经 API 写入的自算分数 |
:::

::: {.table #tbl-app-e-fn-stats title="重复试验与统计（截至 2026 年 12 月 16 日，按各家文档）"}
| 框架 | 重复试验与种子 | 统计与区间 |
|---|---|---|
| Inspect | `epochs` 重复，归约有 `mean`、`pass_at_k`、`pass_k_k` 等；<code><span class="nb">--seed</span></code> 只对部分服务方有效 | `stderr`（可按簇）、`bootstrap_stderr`、`ci()`（t 或自助法）、`ci_wilson()` |
| Harbor | <code><span class="nb">-k</span></code> 设每个任务的尝试次数；种子文档未说明 | 默认对任务求奖励平均，缺失记 0，可用 `metric.py` 改；区间文档未说明 |
| HAL（已存档） | 文档未说明 | 文档未说明 |
| AgentCompass | `execution.attempts` 设 k，给出 `avg@k`、`pass@k`、`all@k`；种子文档未说明 | 按样本加权或按类别平均；区间文档未说明 |
| LangSmith | `num_repetitions` 让每个样例重复，显示平均与标准差；种子文档未说明 | 平均与标准差；区间文档未说明 |
| Langfuse | 文档未说明 | 运行级评估器自己算汇总（例如平均准确率）；区间文档未说明 |
:::

::: {.table #tbl-app-e-fn-online title="线上监控与重评（截至 2026 年 12 月 16 日，按各家文档）"}
| 框架 | 线上监控 | 重评已有轨迹 |
|---|---|---|
| Inspect | 文档未说明线上监控；试验进行中可挂实验性的 Sentinels 监视调用 | <code><span class="nb">inspect</span> <span class="nb">score</span></code> 对已有日志重评，分数保留修改历史 |
| Harbor | 文档未说明 | 改过的验证程序对已记录的产物重评，不启动 agent 的环境 |
| HAL（已存档） | 文档未说明 | 文档未说明 |
| AgentCompass | 文档未说明 | <code><span class="nb">agentcompass</span> <span class="nb">summary</span></code> 按已有的逐题结果重算汇总，不重跑评分；用改过的评分器重评文档未说明 |
| LangSmith | 线上评估器：评单个 run 或整段对话，可设抽样率 | 把实验名或 ID 传给 `evaluate()` 代替被测应用，新评估器在原实验记下的轨迹上运行，不重跑应用（仅 Python SDK） |
| Langfuse | 线上评估规则：评单个操作或整条追踪记录，可调抽样率 | 批量评估：选中历史的操作或追踪记录，交给评审模型评估器补评 |
:::

## 读轨迹的工具 {#sec-app-frameworks-transcripts}

怎样抽样、编码和归因见 [@sec-transcripts]。框架自带的查看器一次读一条，适合人工抽查；扫描器和分析平台在全部轨迹里检索一类行为，它们本身也是评审模型，标出的结果要对照人工标注检验（[@sec-transcripts-assisted]）。

::: {.table #tbl-app-e-transcripts title="读轨迹的工具（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| Inspect View | Inspect 自带的日志查看器，一次读一次试验：对话、评分、元数据和完整的事件列表 [@aisi2026inspectai]。见 [@sec-first-run-inspect]、[@sec-architecture-gaps] | 欧洲：英国 AI 安全研究所、Meridian Labs；MIT；随 Inspect 发布 |
| Harbor 的查看器 | Harbor 自带的本地网页查看器，显示一次试验的轨迹、奖励、花费和时长 [@harbor2026docs]。见 [@sec-architecture-gaps] | 北美：Terminal-Bench 的作者；Apache-2.0；随 Harbor 发布 |
| Inspect Scout | 用基于评审模型或文本模式的扫描器批量检查轨迹，读 Inspect、LangSmith、Harbor、Claude Code 等来源的记录，可以拿人工标注的样例检验扫描器 [@meridian2026scout; @aisi2026scoutpipeline]。见 [@sec-architecture-gaps]、[@sec-transcripts-assisted] | 北美：Meridian Labs；MIT；最近提交 2026 年 12 月 16 日 |
| Docent | 分析 agent 行为的平台，用语言模型对轨迹做摘要、聚类和检索；HAL 用它检查过 1,634 条轨迹 [@transluce2025docent; @transluce2026docent; @kapoor2026holistic]。见 [@sec-transcripts-assisted]、[@sec-architecture-gaps] | 北美：Transluce；Apache-2.0；最近提交 2026 年 11 月 13 日 |
| CAISI 的轨迹审查工具 | 评审模型按已知的作弊类别加一个“其他”逐条读轨迹，返回置信度、理由和消息编号，三个评审模型的分数合起来判定 [@nist2025reviewtools]。见 [@sec-transcripts-assisted]、[@sec-integrity-transcripts] | 北美：美国国家标准与技术研究院 CAISI；没有核对；做法见 2025 年 11 月的文章 |
| MAST | 多 agent 系统失败的分类，附一个用评审模型按分类标注轨迹的流程 [@cemri2025mast]。基准一面见 [@sec-app-benchmarks]。见 [@sec-transcripts-coding]、[@sec-workflows-multi] | 北美：加州大学伯克利分校；无许可证文件；最近提交 2025 年 7 月 23 日 |
| Clio | 让模型读线上对话、写去掉隐私信息的摘要再聚类，人只看聚类后的结果 [@tamkin2024clio]。见 [@sec-tracing-sampling]、[@sec-tracing-privacy] | 北美：Anthropic；没有核对；做法见 2024 年 12 月的论文 |
| 随书的轨迹脚本 | 读第 19 章构造的带标注轨迹：`show` 打印轨迹，`tally` 汇总编码表，`compare` 比较两名读者的编码（<code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">transcripts.py</span></code>）。见 [@sec-transcripts] | 本书：随书代码 |
:::

::: {.table #tbl-app-e-transcripts-usage title="读轨迹的工具怎样开始用"}
| 工具 | 怎样开始 |
|---|---|
| Inspect View | <code><span class="nb">inspect</span> <span class="nb">view</span></code> 在本机 7575 端口打开查看器，先列出各次评估运行，点开一次运行列出它的试验，再点开一次读轨迹 |
| Harbor 的查看器 | <code><span class="nb">harbor</span> <span class="nb">view</span> ./<span class="nb">jobs</span></code> 打开本地网页查看器，按作业和试验浏览 |
| Inspect Scout | <code><span class="nb">scout</span> <span class="nb">scan</span> <span class="nb">scanner.py</span> <span class="nb">-T</span> ./<span class="nb">logs</span> <span class="nb">--model</span> <span class="nb">&lt;模型&gt;</span></code> 对一个日志目录运行扫描器，结果在 Scout View 里看 |
| Docent | 按仓库里的自部署指南在本机部署，再按快速入门用 Python SDK `docent` 导入轨迹 |
| CAISI 的轨迹审查工具 | 文章给出提示的结构和判定规则，照着在自己的评审模型上搭 |
| MAST | 拿它的失败类别作编码表的起点，人工标注一批后再用评审模型扩大 |
| Clio | 论文写明了抽样方式和四层隐私保护，照着搭自己的流程 |
| 随书的轨迹脚本 | <code><span class="nb">python3</span> <span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">transcripts.py</span> <span class="nb">show</span> <span class="nb">--project</span> <span class="nb">travel</span></code>；加 <code><span class="nb">--key</span></code> 连同标注一起打印 |
:::

## 机器人评估 {#sec-app-frameworks-robot}

通用框架里还没有一个同时管仿真器集群、视频和真机排程（[@sec-architecture-gaps]），机器人评估用的是各自解决一个环节的系统。下表先列真机与仿真上的评估系统，再列仿真器。

::: {.table #tbl-app-e-robot title="机器人评估（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| AutoEval | 用学来的复位策略和判断成败的分类器，让真机评估基本无人值守 [@zhou2025autoeval]。见 [@sec-environments-robot]、[@sec-execution-robot] | 北美：加州大学伯克利分校；MIT；最近提交 2026 年 3 月 26 日，项目页写明四个任务开放到 2026 年 1 月 1 日，之后待定 |
| RoboArena | 把双盲的成对比较分散到多个机构的真机上，再汇总成策略的排名 [@atreya2025roboarena]。基准一面见 [@sec-app-benchmarks]。见 [@sec-human-grading-pairwise]、[@sec-extrapolation-directions] | 未注明：多所大学的研究者；MIT；最近提交 2026 年 4 月 28 日 |
| SIMPLER | 用仿真评估在真实世界训练的操作策略，看仿真与真机给出的排序是否一致 [@li2024simpler]。基准一面见 [@sec-app-benchmarks]。见 [@sec-environments-physical]、[@sec-extrapolation-why] | 北美：加州大学圣迭戈分校、斯坦福大学、加州大学伯克利分校、Google DeepMind；MIT；最近提交 2026 年 9 月 30 日 |
| RobotArena ∞ | 把机器人数据集里的真实视频自动转换成仿真环境来评估策略 [@jangir2025robotarena]。基准一面见 [@sec-app-benchmarks]。见 [@sec-environments-physical]、[@sec-extrapolation-why]、[@sec-extrapolation-directions] | 北美：卡内基梅隆大学；MIT；最近提交 2026 年 3 月 20 日 |
| WorldGym | 用学来的世界模型当环境评估策略 [@quevedo2025worldgym]。基准一面见 [@sec-app-benchmarks]。见 [@sec-environments-robot]、[@sec-extrapolation-why] | 北美：斯坦福大学、纽约大学、Google DeepMind；MIT；最近提交 2026 年 10 月 22 日 |
| OmniGibson（BEHAVIOR-1K） | BEHAVIOR 的仿真器，构建在 NVIDIA Omniverse 和 Isaac Sim 之上，需要大内存和独立显卡 [@stanford2026omnigibson]。在它上面举办的 BEHAVIOR 挑战赛 2026 见 [@sec-app-benchmarks]。见 [@sec-execution-robot]、[@sec-environments-robot] | 北美：斯坦福大学视觉与学习实验室；MIT；最近提交 2026 年 12 月 16 日 |
| ManiSkill3 | 把仿真和渲染一起放到 GPU 上并行的机器人仿真器 [@tao2025maniskill3]。见 [@sec-execution-robot] | 北美：加州大学圣迭戈分校、Hillbot；Apache-2.0；最近提交 2026 年 8 月 2 日 |
| Habitat 3.0（habitat-lab） | 能模拟人形角色的家居仿真平台，带一个让真人控制人形角色的工具 [@puig2023habitat]。见 [@sec-simulated-users-bystanders] | 北美：Meta；MIT；最近提交 2026 年 5 月 7 日 |
:::

## 中国机构发布的框架 {#sec-app-frameworks-china}

发布机构在中国的条目集中在下表，内容见各自所属类别的表。[@sec-governance-regions] 的中国一表还列了评测机构和基准，分别见 [@sec-app-regulation] 和 [@sec-app-benchmarks]。

::: {.table #tbl-app-e-china title="中国机构发布的框架与工具（截至 2026 年 12 月 16 日）"}
| 工具 | 发布机构 | 类别与章节 |
|---|---|---|
| AgentCompass | 上海人工智能实验室 | 评估框架；见 [@sec-architecture-separation]、[@sec-architecture-frameworks]、[@sec-governance-regions] |
| OpenCompass | 上海人工智能实验室 | 评估框架；见 [@sec-architecture-gaps]、[@sec-governance-regions] |
| K2 Vendor Verifier | 月之暗面 | 执行与沙箱；见 [@sec-system-config-items] |
:::

## 执行与沙箱 {#sec-app-frameworks-execution}

隔离级别怎样选见 [@sec-environments-isolation] 与 [@sec-execution-isolation]。云端沙箱的价格常变，第 22 章给的是 2026 年 12 月 13 日的价格（[@sec-execution-build]）。

::: {.table #tbl-app-e-execution title="执行与沙箱（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| Docker Engine（moby）与 Docker Compose | 容器与多容器的编排文件；Inspect 和 Harbor 在本机默认用它隔离试验 [@aisi2026inspectai; @harbor2026docs]。见 [@sec-environments-isolation]、[@sec-execution-isolation] | 北美：Docker, Inc.；Apache-2.0；最近提交 2026 年 12 月 15 日 |
| Podman | 不需要守护进程的容器引擎，Harbor 在本机除 Docker 外可选的隔离环境之一 [@harbor2026docs]。见 [@sec-architecture-frameworks] | 国际：CNCF 托管的 Podman Container Tools 项目，维护者多来自 Red Hat（仓库原在 GitHub 的 containers 组织）；Apache-2.0；最近提交 2026 年 12 月 15 日 |
| Kubernetes | 容器编排；Inspect 的 Kubernetes 插件在上面给每次试验建一组容器 [@aisi2026k8ssandbox]。见 [@sec-execution-isolation]、[@sec-execution-resources] | 国际：Kubernetes 项目；Apache-2.0；最近提交 2026 年 12 月 9 日 |
| gVisor | 容器运行时，由运行在用户态的应用内核拦截并处理系统调用，比普通容器多一层隔离 [@gvisor2026what]。见 [@sec-environments-isolation]、[@sec-execution-isolation] | 北美：Google；Apache-2.0；最近提交 2026 年 12 月 16 日 |
| Firecracker | 微虚拟机：只模拟网络、块设备等少数设备，启动快、内存开销小 [@agache2020firecracker]。见 [@sec-environments-isolation]、[@sec-execution-isolation] | 北美：Amazon Web Services；Apache-2.0；最近提交 2026 年 12 月 15 日 |
| Docker Sandboxes | 微虚拟机环境，每个任务有自己的内核；Harbor 可以把每个任务放进去运行 [@docker2026harbor; @docker2026microvms]。见 [@sec-execution-isolation] | 北美：Docker, Inc.；命令行与本机计算免费，云端按用量付费；按当天的文档 |
| Inspect 的 Kubernetes 沙箱 | 每次试验在 Kubernetes 上建一组容器，默认用 gVisor 运行，用 Cilium 网络策略控制对外访问 [@aisi2026k8ssandbox]。见 [@sec-execution-isolation] | 欧洲：英国 AI 安全研究所；MIT；最近提交 2026 年 12 月 14 日 |
| Inspect 的 Proxmox 沙箱 | 用 Proxmox 上的完整虚拟机作 Inspect 的沙箱 [@aisi2026inspectai]。见 [@sec-architecture-frameworks]、[@sec-execution] | 欧洲：英国 AI 安全研究所；MIT；最近提交 2026 年 12 月 9 日 |
| Modal | 按秒计费的云端沙箱，按申请值与实际用量中较大的一个计费；Inspect 和 Harbor 都能用它作远端环境 [@modal2026pricing]。见 [@sec-execution-build]、[@sec-architecture-frameworks] | 北美：Modal Labs, Inc.；商业服务，客户端为 Apache-2.0；客户端 1.7.0（2026 年 12 月 1 日） |
| E2B | 按秒计费的云端沙箱，每次会话的时长和同时运行的沙箱数随套餐而定 [@e2b2026pricing]。见 [@sec-execution-build] | 北美：FoundryLabs, Inc.；商业服务，仓库为 Apache-2.0，Python SDK 为 MIT；最近提交 2026 年 12 月 15 日 |
| Daytona | 云端沙箱，Inspect 和 Harbor 的远端环境之一 [@aisi2026inspectai; @harbor2026docs]。见 [@sec-architecture-frameworks] | 北美：Daytona Platforms Inc.；商业服务，SDK 为 Apache-2.0，命令行工具为 AGPL-3.0；SDK 与命令行工具最近提交 2026 年 12 月 15 日，核心开发 2026 年 6 月起转为私有，原仓库 2026 年 10 月 3 日存档 |
| LiteLLM | 用一套接口调用各家模型的库与代理；代理可设花费预算，用完时抛出 `BudgetExceededError` [@litellm2026exceptions]。见 [@sec-architecture]、[@sec-execution-failures] | 未注明：BerriAI；MIT（enterprise 目录除外）；最近提交 2026 年 12 月 16 日 |
| K2 Vendor Verifier | 月之暗面为 Kimi K2 做的服务方核验工具，用 4,000 个请求检查各服务方返回的工具调用是否符合格式 [@moonshot2025k2vv]。见 [@sec-system-config-items] | 中国：月之暗面；无许可证文件；最近提交 2026 年 2 月 14 日 |
:::

## 场景生成与基准审计 {#sec-app-frameworks-generation}

这些工具用模型或程序批量生成场景、环境和任务，或者反过来审计一个基准。生成的场景怎样检验见 [@sec-safety-propensity]，生成的任务带来的问题见 [@sec-changing-subject-why]。

::: {.table #tbl-app-e-generation title="场景生成与基准审计（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| Petri | 自动化审计：研究者写种子指令，审计 agent 据此设定被测模型的系统提示、扮演用户、现场编出工具的返回，评审模型按多个维度给对话打分 [@anthropic2025petri; @meridian2026petri]。见 [@sec-safety-propensity]、[@sec-eval-awareness-realism] | 北美：Meridian Labs（最初由 Anthropic 发布）；MIT；最近提交 2026 年 12 月 15 日 |
| Bloom | 给定一种要测的行为，由模型生成场景、展开对话，评审模型给每段对话打行为出现分，汇总成引出率 [@anthropic2025bloom; @safetyresearch2025bloom]。基准一面见 [@sec-app-benchmarks]。见 [@sec-safety-propensity] | 北美：Meridian Labs 的 petri_bloom（最初由 Anthropic 发布）；MIT；petri_bloom 最近提交 2026 年 12 月 16 日，原仓库最近提交 2026 年 5 月 7 日 |
| Reasoning Gym | 100 多个题目生成器和验证器，按参数程序化地生成可验证的推理题 [@stojanovski2025reasoninggym]。见 [@sec-changing-subject-now]、[@sec-changing-subject-why] | 未注明：Open-Thought 社区；Apache-2.0；最近提交 2026 年 12 月 9 日 |
| verifiers 与 Environments Hub | verifiers 是写训练与评估环境的库；Environments Hub 集中托管这些环境，用于训练，也用于生成评估报告 [@primeintellect2025environments; @primeintellect2026verifiers]。见 [@sec-changing-subject-now] | 北美：Prime Intellect；MIT；最近提交 2026 年 12 月 16 日 |
| SWE-smith | 先给每个真实代码仓库搭好运行环境，再在里面批量合成让原有测试失败的任务实例 [@yang2025swesmith]。见 [@sec-measurement-gap-directions]、[@sec-changing-subject-why] | 北美：斯坦福大学、普林斯顿大学等；MIT；最近提交 2026 年 3 月 21 日 |
| BenchJack | 让审计 agent 读基准的评分器和环境代码，找出能钻空子的手法 [@wang2026benchjack]。见 [@sec-integrity-audit]、[@sec-web-grading] | 北美：加州大学伯克利分校；Apache-2.0；最近提交 2026 年 5 月 25 日 |
:::

## 统计分析 {#sec-app-frameworks-analysis}

公式、阈值和命令见 [@sec-app-stats]，下表是正文用到的分析代码。

::: {.table #tbl-app-e-analysis title="统计分析（截至 2026 年 12 月 16 日）"}
| 工具 | 做什么 | 地区：维护方；许可证；状态 |
|---|---|---|
| HiBayES | 分析评估结果的贝叶斯分层模型；2025 年 7 月发表的国际联合测试报告用它做统计 [@network2025jointreport]。见 [@sec-governance-joint] | 欧洲：英国 AI 安全研究所；MIT；最近提交 2026 年 12 月 13 日 |
| METR 的 eval-analysis-public | 时间跨度拟合的公开分析代码：以人类用时的对数为自变量的逻辑斯谛回归，按任务族加权 [@metr2026evalanalysis]。基准一面见 [@sec-app-benchmarks]。见 [@sec-long-horizon-fit] | 北美：METR；无许可证文件；最近提交 2026 年 3 月 6 日 |
| 随书的统计脚本 | 区间、试验次数分配、方差分量、配对比较、题目分析、评分一致性等统计脚本，读随书模拟数据或读者整理的数据（<code><span class="nb">code</span>/<span class="nb">stats</span></code>）。见 [@sec-app-stats] | 本书：随书代码 |
:::

## 随书代码 {#sec-app-frameworks-companion}

随书代码在本书仓库的 `code/` 下，每个脚本的选项见 `code/README.zh.md`。统计脚本读的是随书模拟数据，也可以读读者按同样的列整理的数据。

::: {.table #tbl-app-e-companion title="随书代码"}
| 代码 | 做什么 | 章节 |
|---|---|---|
| <code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">transcripts.py</span></code> | 读第 19 章构造的带标注轨迹：`show` 打印轨迹，`tally` 汇总编码表，`compare` 比较两名读者的编码 | [@sec-transcripts] |
| <code><span class="nb">code</span>/<span class="nb">first-run</span></code> | 第 2 章第一次运行的完整例子，用 Inspect 运行，有自己的依赖 | [@sec-first-run-inspect] |
| <code><span class="nb">code</span>/<span class="nb">grader-tests</span></code> | 第 10 章对评分器的对抗测试，用第 2 章的任务 | [@sec-code-grading-adversarial] |
| <code><span class="nb">code</span>/<span class="nb">stats</span></code> | 区间、试验次数分配、方差分量、配对比较、题目分析、评分一致性等统计脚本，读随书模拟数据或读者整理的数据 | [@sec-app-stats] |
| <code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">compare.py</span> <span class="nb">--gate</span></code> | 回归门禁：新版本在固定的回归集上是否差过事先定好的界值，给出通过、拦下或待定 | [@sec-development-gate] |
| <code><span class="nb">code</span>/<span class="nb">swebench</span>/<span class="nb">verified.py</span></code> | 在 SWE-bench Verified 公开的逐题结果上做题目分析；数据由读者从公开仓库下载 | [@sec-items-saturation] |
| <code><span class="nb">code</span>/<span class="nb">taubench</span>/<span class="nb">voice.py</span></code> | 下载 τ-bench 公开的逐题结果，比较文字与语音两种交互 | [@sec-conversation-dif] |
:::

## 核对记录 {#sec-app-frameworks-record}

上面各表的维护方、许可证和状态依据的公开页面，均于 2026 年 12 月 16 日打开，没有登录。每行列出读过的代码仓库（默认分支和它当天的最近一次提交）、PyPI 上的最新版本和发布日期，或者项目的文档页面。框架自带的查看器随框架一起核对，不另列。

::: {.table #tbl-app-e-record title="核对用的仓库与版本（2026 年 12 月 16 日）"}
| 工具 | 仓库、分支与最近提交；发布版本或页面 |
|---|---|
| Inspect | [`UKGovernmentBEIS/inspect_ai`](https://github.com/UKGovernmentBEIS/inspect_ai)，`main`，提交 `9c7d7cd`（2026 年 12 月 16 日）；PyPI [`inspect-ai`](https://pypi.org/project/inspect-ai/) 0.3.297（2026 年 12 月 9 日） |
| Harbor | [`harbor-framework/harbor`](https://github.com/harbor-framework/harbor)，`main`，提交 `3fec271`（2026 年 12 月 16 日）；PyPI [`harbor`](https://pypi.org/project/harbor/) 0.28.0（2026 年 12 月 3 日） |
| Inspect Harbor | [`meridianlabs-ai/inspect_harbor`](https://github.com/meridianlabs-ai/inspect_harbor)，`main`，提交 `6f7fdcb`（2026 年 12 月 15 日）；PyPI [`inspect-harbor`](https://pypi.org/project/inspect-harbor/) 1.0.1（2026 年 12 月 8 日） |
| HAL 的评估 harness | [`princeton-pli/hal-harness`](https://github.com/princeton-pli/hal-harness)，`main`，提交 `16bb03e`（2026 年 7 月 1 日，2026 年 7 月 1 日存档） |
| AgentCompass | [`open-compass/AgentCompass`](https://github.com/open-compass/AgentCompass)，`main`，提交 `65c3229`（2026 年 12 月 16 日）；PyPI [`agentcompass`](https://pypi.org/project/agentcompass/) 1.1.3（2026 年 12 月 4 日） |
| OpenCompass | [`open-compass/opencompass`](https://github.com/open-compass/opencompass)，`main`，提交 `c16cdff`（2026 年 12 月 14 日）；PyPI [`opencompass`](https://pypi.org/project/opencompass/) 0.5.5（2026 年 11 月 6 日） |
| COMPL-AI | [`compl-ai/compl-ai`](https://github.com/compl-ai/compl-ai)，`main`，提交 `2be9aad`（2026 年 11 月 19 日） |
| τ²-bench 的评分代码 | [`sierra-research/tau2-bench`](https://github.com/sierra-research/tau2-bench)，`main`，提交 `ac0d50e`（2026 年 12 月 15 日）；[变更记录 2.0.0（2026 年 10 月 19 日）](https://github.com/sierra-research/tau2-bench/blob/main/CHANGELOG.md) |
| LangSmith | [`langchain-ai/langsmith-python`](https://github.com/langchain-ai/langsmith-python)，`main`，提交 `ceed7ca`（2026 年 12 月 16 日）；[`langchain-ai/langsmith-sdk`](https://github.com/langchain-ai/langsmith-sdk)，`main`，提交 `290f06a`（2026 年 10 月 16 日，2026 年 11 月 11 日存档）；PyPI [`langsmith`](https://pypi.org/project/langsmith/) 0.17.0（2026 年 12 月 16 日） |
| Langfuse | [`langfuse/langfuse`](https://github.com/langfuse/langfuse)，`main`，提交 `b113ad6`（2026 年 12 月 15 日）；PyPI [`langfuse`](https://pypi.org/project/langfuse/) 5.3.0（2026 年 12 月 2 日）；[加入 ClickHouse 的公告](https://langfuse.com/blog/joining-clickhouse) |
| W&B Weave | [`wandb/weave`](https://github.com/wandb/weave)，`master`，提交 `b2b17e6`（2026 年 12 月 11 日）；PyPI [`weave`](https://pypi.org/project/weave/) 0.54.1（2026 年 11 月 5 日）；[W&B 首页](https://wandb.ai/site/) |
| OpenTelemetry 生成式 AI 语义约定 | [`open-telemetry/semantic-conventions-genai`](https://github.com/open-telemetry/semantic-conventions-genai)，`main`，提交 `45c88dc`（2026 年 12 月 16 日） |
| Inspect Scout | [`meridianlabs-ai/inspect_scout`](https://github.com/meridianlabs-ai/inspect_scout)，`main`，提交 `c21dd56`（2026 年 12 月 16 日）；PyPI [`inspect-scout`](https://pypi.org/project/inspect-scout/) 0.7.1（2026 年 12 月 8 日） |
| Docent | [`TransluceAI/docent`](https://github.com/TransluceAI/docent)，`main`，提交 `731cbd3`（2026 年 11 月 13 日）；PyPI [`docent`](https://pypi.org/project/docent/) 0.1.88（2026 年 10 月 6 日） |
| MAST | [`multi-agent-systems-failure-taxonomy/MAST`](https://github.com/multi-agent-systems-failure-taxonomy/MAST)，`main`，提交 `a70542e`（2025 年 7 月 23 日） |
| AutoEval | [`zhouzypaul/auto_eval`](https://github.com/zhouzypaul/auto_eval)，`main`，提交 `3ea3ff4`（2026 年 3 月 26 日）；[项目页](https://auto-eval.github.io/) |
| RoboArena | [`robo-arena/roboarena`](https://github.com/robo-arena/roboarena)，`main`，提交 `a07f93d`（2026 年 4 月 28 日） |
| SIMPLER | [`simpler-env/SimplerEnv`](https://github.com/simpler-env/SimplerEnv)，`main`，提交 `eddb569`（2026 年 9 月 30 日） |
| RobotArena ∞ | [`offjangir/RobotArena`](https://github.com/offjangir/RobotArena)，`fix/stable_version_genesis`，提交 `31ae600`（2026 年 3 月 20 日） |
| WorldGym | [`world-model-eval/world-model-eval`](https://github.com/world-model-eval/world-model-eval)，`master`，提交 `738510d`（2026 年 10 月 22 日） |
| OmniGibson（BEHAVIOR-1K） | [`StanfordVL/BEHAVIOR-1K`](https://github.com/StanfordVL/BEHAVIOR-1K)，`main`，提交 `7a0911b`（2026 年 12 月 16 日） |
| ManiSkill3 | [`mani-skill/ManiSkill`](https://github.com/mani-skill/ManiSkill)，`main`，提交 `62ff3a5`（2026 年 8 月 2 日）；PyPI [`mani-skill`](https://pypi.org/project/mani-skill/) 3.0.1（2026 年 4 月 21 日） |
| Habitat 3.0（habitat-lab） | [`facebookresearch/habitat-lab`](https://github.com/facebookresearch/habitat-lab)，`main`，提交 `0fb6f43`（2026 年 5 月 7 日） |
| Docker Engine（moby）与 Docker Compose | [`moby/moby`](https://github.com/moby/moby)，`master`，提交 `30f94a5`（2026 年 12 月 14 日）；[`docker/compose`](https://github.com/docker/compose)，`main`，提交 `f86abfd`（2026 年 12 月 15 日） |
| Podman | [`podman-container-tools/podman`](https://github.com/podman-container-tools/podman)，`main`，提交 `afa4a28`（2026 年 12 月 15 日）；[项目主页](https://podman.io/) |
| Kubernetes | [`kubernetes/kubernetes`](https://github.com/kubernetes/kubernetes)，`master`，提交 `b63bb47`（2026 年 12 月 9 日） |
| gVisor | [`gvisor/gvisor`](https://github.com/gvisor/gvisor)，`master`，提交 `84aee69`（2026 年 12 月 16 日） |
| Firecracker | [`firecracker-microvm/firecracker`](https://github.com/firecracker-microvm/firecracker)，`main`，提交 `389b9d5`（2026 年 12 月 15 日） |
| Docker Sandboxes | [Docker Sandboxes 文档](https://docs.docker.com/ai/sandboxes/) |
| Inspect 的 Kubernetes 沙箱 | [`UKGovernmentBEIS/inspect_k8s_sandbox`](https://github.com/UKGovernmentBEIS/inspect_k8s_sandbox)，`main`，提交 `981af3b`（2026 年 12 月 14 日）；PyPI [`inspect-k8s-sandbox`](https://pypi.org/project/inspect-k8s-sandbox/) 0.14.0（2026 年 10 月 9 日） |
| Inspect 的 Proxmox 沙箱 | [`UKGovernmentBEIS/inspect_proxmox_sandbox`](https://github.com/UKGovernmentBEIS/inspect_proxmox_sandbox)，`main`，提交 `d1d95ff`（2026 年 12 月 9 日）；PyPI [`inspect-proxmox-sandbox`](https://pypi.org/project/inspect-proxmox-sandbox/) 0.0.1（2025 年 4 月 1 日） |
| Modal | PyPI [`modal`](https://pypi.org/project/modal/) 1.7.0（2026 年 12 月 1 日） |
| E2B | [`e2b-dev/E2B`](https://github.com/e2b-dev/E2B)，`main`，提交 `9012acf`（2026 年 12 月 15 日）；PyPI [`e2b`](https://pypi.org/project/e2b/) 2.68.0（2026 年 12 月 14 日） |
| Daytona | [`daytona/clients`](https://github.com/daytona/clients)，`main`，提交 `c5511a9`（2026 年 12 月 15 日）；[`daytonaio/daytona`](https://github.com/daytonaio/daytona)，`main`，提交 `ec4c21b`（2026 年 6 月 25 日，2026 年 10 月 3 日存档）；PyPI [`daytona`](https://pypi.org/project/daytona/) 2.13.0（2026 年 12 月 15 日） |
| LiteLLM | [`BerriAI/litellm`](https://github.com/BerriAI/litellm)，`main`，提交 `760de25`（2026 年 12 月 16 日）；PyPI [`litellm`](https://pypi.org/project/litellm/) 1.113.5（2026 年 12 月 15 日） |
| K2 Vendor Verifier | [`MoonshotAI/K2-Vendor-Verifier`](https://github.com/MoonshotAI/K2-Vendor-Verifier)，`main`，提交 `0bc5061`（2026 年 2 月 14 日） |
| Petri | [`meridianlabs-ai/inspect_petri`](https://github.com/meridianlabs-ai/inspect_petri)，`main`，提交 `e7fbc42`（2026 年 12 月 15 日）；PyPI [`inspect-petri`](https://pypi.org/project/inspect-petri/) 3.2.0（2026 年 12 月 11 日） |
| Bloom | [`safety-research/bloom`](https://github.com/safety-research/bloom)，`main`，提交 `7a18428`（2026 年 5 月 7 日）；[`meridianlabs-ai/petri_bloom`](https://github.com/meridianlabs-ai/petri_bloom)，`main`，提交 `cccc0ce`（2026 年 12 月 16 日）；PyPI [`petri-bloom`](https://pypi.org/project/petri-bloom/) 0.2.7（2026 年 12 月 16 日） |
| Reasoning Gym | [`open-thought/reasoning-gym`](https://github.com/open-thought/reasoning-gym)，`main`，提交 `1ac2f63`（2026 年 12 月 9 日）；PyPI [`reasoning-gym`](https://pypi.org/project/reasoning-gym/) 0.1.25（2026 年 3 月 28 日） |
| verifiers 与 Environments Hub | [`PrimeIntellect-ai/verifiers`](https://github.com/PrimeIntellect-ai/verifiers)，`main`，提交 `7cee68d`（2026 年 12 月 16 日）；PyPI [`verifiers`](https://pypi.org/project/verifiers/) 0.5.1（2026 年 12 月 10 日） |
| SWE-smith | [`SWE-bench/SWE-smith`](https://github.com/SWE-bench/SWE-smith)，`main`，提交 `9b74ac0`（2026 年 3 月 21 日）；PyPI [`swesmith`](https://pypi.org/project/swesmith/) 0.0.9（2026 年 2 月 27 日） |
| BenchJack | [`benchjack/benchjack`](https://github.com/benchjack/benchjack)，`main`，提交 `22c554f`（2026 年 5 月 25 日） |
| HiBayES | [`UKGovernmentBEIS/hibayes`](https://github.com/UKGovernmentBEIS/hibayes)，`main`，提交 `0c7a950`（2026 年 12 月 13 日）；PyPI [`hibayes`](https://pypi.org/project/hibayes/) 1.0.4（2026 年 12 月 13 日） |
| METR 的 eval-analysis-public | [`METR/eval-analysis-public`](https://github.com/METR/eval-analysis-public)，`main`，提交 `52cb829`（2026 年 3 月 6 日） |
:::

## 没有单列的 {#sec-app-frameworks-unlisted}

正文提到、但不属于这里收录范围的几类名字，每类举出正文里出现的例子。

::: {.table #tbl-app-e-unlisted title="正文提到而没有单列的名字"}
| 名称 | 为什么不单列 |
|---|---|
| Claude Code、Codex CLI、OpenHands、OpenClaw、SWE-agent、mini-swe-agent、Agentless、SeeAct、Browser-Use 等 agent harness，Manus、Coze 等 agent 产品 | 被测的系统，不是评估工具 |
| OpenRouter、Together AI、Amazon Bedrock 等模型服务方，SGLang、vLLM 等推理引擎 | 被测系统的一部分（[@sec-system-config-items]、[@sec-architecture-hosted]） |
| ProtectAI 的分类器、LakeraGuard、PromptGuard、PIGuard 等注入检测器 | 被评估的防护，不是评估工具（[@sec-red-teaming-safeguards]） |
| Chatbot Arena、Copilot Arena、Agent Arena 等竞技场与排行榜，LIBERO、RoboCasa 等任务集 | 基准，见 [@sec-app-benchmarks] |
| 智源研究院的 FlagEval-Robo | 发布文章介绍的是评测体系和仿真、真机两个榜单，没有说明读者能否用它运行自己的任务（[@sec-architecture-gaps]）；作为基准见 [@sec-app-benchmarks] |
| WebJudge 等基准自带的评审模型 | 属于基准的评分，见 [@sec-web-real] 与 [@sec-app-benchmarks] |
| GitHub Actions | 通用的持续集成平台；正文只提到 GitHub 用它搭自己的评估流水线（[@sec-development-tiers]） |
| Prolific 等招募平台 | 招募参与者和评分者的渠道，不是评估软件（[@sec-no-ground-truth-progress]） |
| 中国信通院、SuperCLUE 等评测机构 | 评估机构，见 [@sec-app-regulation] |
| QEMU、Cloud Hypervisor | 只作为 Firecracker 测量里的对照出现（[@sec-environments-isolation]） |
| 英国 AI 安全研究所的沙箱指南 | 是选隔离级别的指南，不是工具（[@sec-execution-isolation]） |
:::
