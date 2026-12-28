---
status: done
synopsis: "第 20 章报告清单的完整版：每份报告都要有的十一项，按评估用到的东西加的各块，第 22 到 43 章各类场景要多报告的项，五个项目要多写的项，以及与 Agentic Benchmark Checklist 的逐项对照。"
---
# 报告清单 {#sec-app-report-checklist}

[@sec-reporting-checklist] 给出了每份报告都要有的一组项，以及按评估用到的东西要加的项。本附录是它的完整版。全书各章要求写进报告的内容都合在这里，去掉重复，每条一行。括号里的那一节讲为什么需要它。

## 怎样用这份清单 {#sec-app-report-checklist-use}

清单分四层：

- 第一层是每份报告都要有的十一项（@tbl-app-b-core）。它们与 [@sec-reporting-checklist] 的核心项同名同序，写得更细。
- 第二层是结论与报告本身的写法。每份报告也都要看。
- 第三层按评估用到的东西分块。用了评审模型就加上评审模型那一块，有模拟用户就加上模拟用户那一块。适用范围、图与公开的几块放在这一层之后。
- 第四层按第 22 到 43 章的场景分块，例如编码 agent、红队测试、线上实验。评估涉及哪一章，就加上哪一块。

最后指出五个项目各自要多写的项落在哪几块，并把这份清单与 Agentic Benchmark Checklist（ABC）对照。

用的时候把适用的块复制下来，每条标上三种状态之一：

- 已写，注明写在报告的哪里；
- 未测，写一句它可能怎样改变结论；
- 不适用，写一句原因。

标为未测的行不删。填好的清单连同报告一起交给复核者（[@sec-reporting-review]）。

设计上的选择写在评估设计文档里（[@sec-app-design-doc]），报告附上这份文档。清单不重复它的栏目，例如记录的保存期限、复核者要满足的条件、跨地区的表。它只要求报告写明，实际做的在哪里与设计不同。

条目只说报告里写什么。为什么要写、怎样算，看括号里的那一节。同一项要求在几章都出现时，只在最一般的那一块里列一次。后面各章的块只列它在那个场景下多出来的部分，所以用到后面的块时，前面的一般块照样要看。

## 每份报告都要有的项 {#sec-app-report-checklist-core}

::: {.table #tbl-app-b-core title="每份报告都要有的项（完整版）"}
| 项 | 写什么 | 见 |
|---|---|---|
| 决策与结论 | 要支持的决策；看结果之前定下的规则与界值，界值由谁定、依据是什么；要下的结论；测量对象：一个系统、几个固定的系统、几个模型（harness 不固定），还是一个模型系列或一段时间 | [@sec-decisions-decision]、[@sec-decisions-order]、[@sec-validity-object] |
| 模型 | 供应商、接口返回的完整模型标识与快照日期、推理强度、温度、输出上限、服务方 | [@sec-system-config-items] |
| harness 与工具 | 仓库与提交号、系统提示版本、上下文管理、重试、停止与权限确认规则；工具清单、描述、权限、版本 | [@sec-system-config-items]、[@sec-agent-vs-model-sut] |
| 预算与资源 | token、步数、时间、费用上限；CPU 与内存的保证分配与硬上限 | [@sec-system-config-items]、[@sec-environments-limits] |
| 任务 | 任务集名称与版本（附哈希值）、任务数、构成、来源；已知缺陷与被排除的任务及理由 | [@sec-tasks-life]、[@sec-reporting-chain] |
| 环境 | 镜像的摘要值、数据快照时间戳、固定的时钟、模拟用户的模型与说明版本、随机种子 | [@sec-environments-spec]、[@sec-environments-state] |
| 试验次数 | 每个任务的试验次数；限额结束与基础设施错误各多少；分不清的中断按两种计法各算一次 | [@sec-environments-limits]、[@sec-variance-infra] |
| 评分器 | 评分方式与版本；评审模型的版本与提示；相对人工判定的假阳性率与假阴性率；评分失败数 | [@sec-code-grading-rates]、[@sec-model-grading-agreement]、[@sec-code-grading-safety] |
| 运行日期 | 评估运行的起止日期、接口版本；价格表等会变的数据写取数日期 | [@sec-variance-drift]、[@sec-system-config-cost] |
| 区间 | 每个数带区间；区间的种类与分析单位（任务，或仓库、人等更上一层）；比较给逐任务配对差的区间 | [@sec-intervals-unit]、[@sec-comparison-paired] |
| 适用范围 | 结论对哪个任务分布、哪些条件成立，不适用于什么；分数不覆盖的任务与评分没有检查的东西 | [@sec-reporting-scope]、[@sec-one-system-layers] |
:::

## 结论与报告本身 {#sec-app-report-checklist-claims}

### 结论的写法 {#sec-app-report-claims}

- 按区间相对 0 与界值的位置写结论。优效看双侧 95% 区间是否不含 0，非劣效看下端是否高于负的界值。不显著不写成没有差别（[@sec-comparison-practical]、[@sec-comparison-noninferiority]、[@sec-intervals-test]）。
- 区间不写成“真值有 95% 的概率在里面”，也不写成“95% 的任务落在里面”。两个系统的区间重叠，不写成没有差别；要看差别，看配对差的区间（[@sec-intervals-ci]、[@sec-comparison-paired]）。
- 每个结论都过一遍四步：评分、概化、外推、决策。写出每一步依赖的假设与证据（[@sec-validity-argument]）。
- 用一句话写构念：测什么能力、在什么条件下、不包括什么、用于什么决策（[@sec-validity-construct]）。
- 说低于某个阈值时，用单侧 95% 上限。一次也没发生的事件，报告上限 1 − 0.05^(1/n)，n 取相互独立的单位数。说新任务或部署时，同一情景或同一任务的几次试验只算一个情景或一个任务。写明单位、n 和上限对哪一批成立，不写“不会发生”（[@sec-decisions-decision]、[@sec-metrics-safety]、[@sec-intervals-small]）。
- 比例写明分母；两个成功率的差写成带符号的百分点，不写成相对的百分比（[@sec-tasks]、[@sec-reporting-charts]）。
- “成功率翻了一倍”只作为关于比例的陈述，不写成能力翻倍（[@sec-validity-scales]）。
- 为一种用途得到的数不写进另一种用途的材料（[@sec-agent-vs-model-uses]）。

### 报告的版本、追溯与复核 {#sec-app-report-versions}

- 短的版本里每个数都出自长的版本，不省掉相反的证据（[@sec-reporting-audiences]）。
- 报告附一张表，每个数一行，写明算出它的命令、数据版本（附哈希值）和排除规则（[@sec-reporting-chain]）。
- 试验记录每行带试验编号，编号指向那次试验的轨迹与终态（[@sec-reporting-chain]）。
- 复核者是谁、是否参与过这次评估、拿到了哪些材料。发布决策的报告，附上写成文字的评分标准和一部分经人工复核的轨迹（[@sec-reporting-review]、[@sec-agent-vs-model-uses]）。
- 复核结果逐项写“已确认”“已改正”或“无法核对”及原因。无法核对的项照原样写进报告（[@sec-reporting-review]）。

## 按评估用到的东西加的项 {#sec-app-report-checklist-conditional}

### 被测系统配置 {#sec-app-report-system}

有 token 上限、开放权重模型、预算曲线或机器人策略，或只用一个 harness 时，用这一块。要分清测的是产品还是能力上限时，也用这一块（[@sec-system-config]）。

- token 上限的计数口径：是否含重发的上下文、命中缓存的输入、推理 token（[@sec-system-config-items]）。
- 开放权重模型的服务方、推理引擎与量化方式；自己部署的，写权重文件的摘要值（[@sec-system-config-items]、[@sec-architecture-hosted]）。
- 测产品时：随产品交付的防护（工具权限、能否连到生产环境），以及评估中途改过的配置（[@sec-agent-vs-model-sut]、[@sec-system-config-purpose]）。
- 测能力上限时：能力怎样激发、试过多少个配置，并写明分数取自保留集（[@sec-system-config-purpose]）。
- 只用一个 harness 时，结论写明这个 harness 与预算（[@sec-system-config-harness]）。
- 主分数用哪一档预算，附整条预算曲线。跨模型比较，不只给一个统一 token 上限下的数（[@sec-system-config-curves]、[@sec-system-config-items]）。
- 从一次运行里截出预算曲线时，写明成功试验的 token 累计数取在哪一刻：提交时（曲线是保守的下限），还是成功的那一刻（[@sec-system-config-curves]）。
- 机器人策略的观测配置与模型版本一样写明（[@sec-system-config-projects]）。
- 真机的速度与电流上限写进被测系统配置，与结果并列（[@sec-autonomy-physical]）。

### 版本与评估框架 {#sec-app-report-frameworks}

用了评估框架或托管模型，或换过模型快照时，用这一块。把不同版本的结果放进一张表时，也用这一块（[@sec-architecture]）。

- 评估框架的名字与版本；每个成功率都能追到 @tbl-app-b-core 里的各项版本（[@sec-architecture-data]、[@sec-first-run-inspect]）。
- 模型同时写请求时与接口返回的标识，以及调用的地区与日期（[@sec-architecture-data]、[@sec-architecture-hosted]）。
- 同一张比较表里，除了要比较的那一项，其余版本都相同。托管模型可能变过：没有通知就换了模型、服务方式不同、接口变了、下线。这时变化之前的结果不与之后的放进同一张表。要继续比较的系统在新快照上重做，或附上重建基线的配对结果（[@sec-architecture-data]、[@sec-architecture-hosted]）。
- 框架与适配层怎样计各种终止方式、跳过的项和出错的样本，默认计法是否改过（[@sec-architecture-data]、[@sec-architecture-frameworks]）。
- 所用的模型快照已下线或将要下线时，写明这些结果不能在原模型上重新运行（[@sec-architecture-hosted]、[@sec-reporting-chain]）。
- 用锚定集衔接新旧快照时：锚定集的任务数与试验次数，测出的变化及区间。再写明在哪个被测系统上测的（[@sec-architecture-hosted]）。

### 任务集 {#sec-app-report-tasks}

任务集有几种来源或类别配额、含反例，或公开发布过时，用这一块。评估之后查过、改过任务时，也用这一块（[@sec-tasks]）。

- 几种来源混用时，按来源分开给数（[@sec-tasks-sources]）。
- 按类别配额建的任务集，每一类单独给成功率（[@sec-tasks-count]）。
- 正例与反例（应当拒绝、无解应当说明）的错误率分开报告（[@sec-tasks-balance]）。
- 防污染措施（私有保留集、密码保护、金丝雀字符串）。检查的结果也写：公开集与保留集的分数差距，按公开日期查到了什么（[@sec-tasks-contamination]、[@sec-validity-goodhart]）。
- 全部失败的任务是否逐个查过，修好或移出了哪些。留下的有什么可解的证据：参考解能通过评分器，或有人在同样的条件下完成过（[@sec-tasks-zero]）。
- 事后去掉缺陷任务时，含与不含两种结果都给，并写明去掉的规则定于何时（[@sec-reporting-audiences]、[@sec-reporting-review]）。

### 环境 {#sec-app-report-environment}

试验在沙箱或容器里运行，或有外部依赖、资源限额时，用这一块。改变过环境条件时，也用这一块（[@sec-environments]）。

- 隔离方式与网络设置、初始状态（含固定的时钟）、复位方式；工具接口与报错文字的版本（[@sec-environments-spec]、[@sec-environments-state]、[@sec-environments-tools]）。
- 外部依赖怎样处理（真实访问、录制回放、自建副本、模拟），附快照的时间戳。检索任务写明语料库与检索器（[@sec-environments-dependencies]、[@sec-environments-spec]）。
- 资源与时间限额和部署的关系；时间限额是否含等待模型的时间（[@sec-environments-limits]）。
- 中断的试验按系统、按原因分开计数，写明哪些算失败、哪些修好后重做（[@sec-environments-limits]、[@sec-variance-infra]）。
- 改变一个环境条件时，写明两种条件在什么上配对、种子是否相同。再写明这个“条件”同时改了几样东西（[@sec-environments-spec]、[@sec-variance-conditions]）。
- 为了可复现做了哪些取舍。有些任务另在更接近真实的环境里做过的，结果分开报告（[@sec-environments-tradeoff]、[@sec-environments-dependencies]）。

### 代码评分器 {#sec-app-report-code-grader}

用代码检查评分时用这一块（[@sec-code-grading]）。

- 平凡 agent（什么都不做、随机回答、全部输出）的得分（[@sec-code-grading]、[@sec-reporting-checklist]）。
- 评分器的假阳性率与假阴性率，按系统分别给，各附区间。写明估计的是这两个率，还是判为成功、判为失败的试验里各有多少判错。写明标注者是否看得到评分器的判定（[@sec-code-grading-rates]）。
- 多项约束时，给交付率、任务层面的成功率与约束层面的满足比例。溯源一类检查写出哪几项没有来源（[@sec-code-grading-constraints]、[@sec-code-grading-what]）。
- 部分得分怎样算：各部分的权重，开始时就成立的条件是否计分。空操作的部分得分也写（[@sec-code-grading-partial]）。

### 评审模型 {#sec-app-report-judge}

用了评审模型时用这一块（[@sec-model-grading]）。

- 相对人工判定的假阳性率与假阴性率，各附区间。写明成功率是否按两者校正，区间是否计入校准样本的不确定（[@sec-model-grading-agreement]、[@sec-model-grading-correction]）。
- 校准样本的大小、抽法、人判成功与失败各多少。写明标注者是否看得到评审模型的判定。给出校准时的评审配置、被评的系统与语言（[@sec-model-grading-correction]、[@sec-model-grading-recalibrate]、[@sec-model-grading-systems]）。
- “无法判断”的试验数与比例，单独报告；这些试验是否交给人判定（[@sec-model-grading-rubric]）。
- 评审模型看到什么：只看输出、完整轨迹，还是进入环境检查终态（[@sec-model-grading-view]）。
- 评审模型自身的稳定性：同一份输出评两次相同的比例，或它的方差分量（[@sec-model-grading-forms]、[@sec-variance-graders]）。
- 针对已知偏差的做法（交换顺序、长度、同一模型家族），以及注入 agent 的得分（[@sec-model-grading-bias]、[@sec-model-grading-injection]）。
- 声称评审模型评得比人好时：给出可比的人类参照，按人与人的一致程度分层，并给出每个人的原始评分（[@sec-model-grading-agreement]）。

### 人工评分与人类基线 {#sec-app-report-human}

用了人工评分或做了人类基线时用这一块（[@sec-human-grading]）。

- 评分指南的版本号，评分者的人数。正式评分前有没有培训与资格测验，标准是什么（[@sec-human-grading-process]、[@sec-reporting-checklist]）。
- 盲化做到哪一步，还留着哪些来源线索（[@sec-human-grading-process]）。
- 每个样本几人评、怎样抽、是否分层及各层比例。写明评分者与系统交叉（每人评全部系统）还是嵌套（每人只评一个系统）（[@sec-human-grading-process]、[@sec-human-grading-agreement]、[@sec-variance-graders]）。
- 一致性系数用的是哪一种、按什么单元计算。给出区间，以及它怎样求出（按任务成组重抽，还是逐份重抽）（[@sec-human-grading-scores]、[@sec-human-grading-boot]）。
- 二分类时给四格计数，少数类上的一致率单独报告（[@sec-human-grading-agreement]、[@sec-human-grading-byrt]）。
- 两人找少见的错误时：每人标出的数、两人都标出的数、阳性一致率。混入了已知错误的，写明各找出几个（[@sec-human-grading-review]）。
- 每个评分者各自判定的比例（[@sec-human-grading-scores]）。
- 仲裁由谁做、仲裁了多少。“无法判断”的样本数，仲裁后仍有争议的样本数，以及怎样处理（[@sec-human-grading-process]）。
- 只有一个评分者时，是否间隔重评；注明测不出评分者之间的差别（[@sec-human-grading-process]）。
- 人类基线的招募渠道、资格要求、实际经验与背景知识。写明人数，每人几个任务，每个任务几个人（[@sec-human-grading-baselines]）。
- 人类基线的条件：报酬与激励、时间限制、能否上网与用 AI 助手。写明环境是否与 agent 用的相同（[@sec-human-grading-baselines]）。

### 模拟用户与其他模拟角色 {#sec-app-report-simulated-users}

有模拟用户或其他模拟角色时用这一块（[@sec-simulated-users]）。

- 每个模拟角色（不只模拟用户）的模型快照、说明版本与温度（[@sec-simulated-users-brief]、[@sec-architecture-hosted]）。
- 模拟用户带来的方差。给出换一种模拟用户时成功率的变化，以及它与被测系统的交互作用，各附区间（[@sec-simulated-users-swap]、[@sec-variance-conditions]）。
- 人工抽查模拟角色：读了多少段、怎样抽、发现哪些错误、作废重跑了多少次试验（[@sec-simulated-users-review]）。
- 换过模拟用户时，比较的基线是否也在新模拟用户下重跑（[@sec-simulated-users-swap]）。
- 与真人对照的结果：真人做了多少任务，排名与主要结论是否不变。写明参加者是在扮演用户，还是真的要办事（[@sec-simulated-users-sessions]）。
- 按语言和人群分别报告。写明每种语言由母语者抽查了多少段，哪些语言没查（[@sec-simulated-users-language]）。

### 指标的结构与汇总 {#sec-app-report-metrics}

报告的指标不只单次成功率时用这一块（[@sec-metrics]）。

- 主指标怎样汇总（单次成功率、`pass^k`、`pass@k`、期末累计结果或部分得分），以及为什么这样汇总与系统的使用方式相符（[@sec-metrics-set]）。
- 每个约束指标事先写下的界限、判定方式与试验次数，与同一配置的主指标并列报告。约束指标不止一个时，写明规则：每一个都要证明守住，还是任何一个显著变坏就拦下（[@sec-metrics-set]、[@sec-metrics-safety]、[@sec-comparison-multiple]）。
- 诊断指标单列，标明不进入决策规则（[@sec-metrics-set]）。
- 每个指标的来源与计数口径，哪些试验进分母（[@sec-metrics-set]）。
- `pass^k`、`pass@k` 写明 k、每个任务的试验次数与估计方法。`pass@k` 还要写明验证者的错误怎样计入（[@sec-metrics-passk]、[@sec-metrics-set]）。
- 给出合成指数时：成分、各自的尺度、换算方式与权重，名次在一组合理的权重下是否稳定。标明它只作展示，不进入决策规则（[@sec-metrics-composite]）。
- 报告时间跨度时：拟合方法，人类用时取自谁，这些人是什么水平。区间上端超出最长的任务时，注明靠外推（[@sec-long-horizon-fit]、[@sec-long-horizon-cost]、[@sec-decisions-decision]）。

### 可靠性与花费 {#sec-app-report-metrics-cost}

报告一致性、稳健性、花费或帕累托前沿时用这一块（[@sec-metrics]）。

- 一致性与成功率一起报告；稳健性写明扰动的种类与强度（[@sec-metrics-reliability]）。
- token 分开报告输入、写入缓存的输入、命中缓存的输入与输出；时间写明负载与并发条件（[@sec-metrics-cost]）。
- 花费的分母是什么，中断的试验怎样计。每次试验与每次成功两种花费都给，附平均数与第 90 百分位数。跨模型比金额，不比 token 数（[@sec-system-config-cost]、[@sec-metrics-cost]）。
- 有人在环的 agent，把人工介入的次数与时间计入总花费（[@sec-metrics-cost]）。
- 帕累托前沿的定义（普通前沿或含原点的凸包），每个配置在重抽中落在前沿上的比例（[@sec-metrics-pareto]）。

### 副作用、部分得分与期末结果 {#sec-app-report-metrics-side-effects}

agent 会改动外部状态，或在有人的场所行动时，用这一块。用了部分得分，或报告期末累计结果时，也用这一块（[@sec-metrics]）。

- 副作用单独报告，按越权、破坏性、不可撤销分类，按试验计发生率。用了严重程度权重的，写明权重（[@sec-metrics-constraints]、[@sec-code-grading-side-effects]）。
- 哪些副作用按任务禁令算作失败，哪些作约束指标（[@sec-metrics-constraints]）。
- 有人在场的机器人任务：最小距离的阈值、低于它的试验比例与最小距离的分布。发生接触的试验比例也写，再写明测试用的模拟人是什么样的人（[@sec-metrics-safety]）。
- 部分得分与成功率一起报告，附分布（满分与零分的比例）。写明按任务等权还是按目标等权（[@sec-metrics-partial]、[@sec-code-grading-partial]）。
- 期末累计结果的基线定义与各情景上的取值；均值、中位数与第 10 百分位数（[@sec-metrics-cumulative]）。
- 情景数、每个情景的种子数、种子是否共用。给出情景间方差与种子间方差。比较以情景为单位配对（[@sec-metrics-cumulative]）。

### 一个系统的区间 {#sec-app-report-one-system}

报告一个系统的成功率或其他平均结果时用这一块（[@sec-one-system]）。

- 任务成组时，写明组数与区间是否按组聚类。决定聚类以后，组在 20 个以下时两种区间都给，注明聚类的那个是粗略的估计（[@sec-one-system-clusters]）。
- 用自助法时写明重抽的单位与层数（任务或更上一层）（[@sec-intervals-bootstrap]、[@sec-intervals-unit]）。
- 成功或失败只有 0 到 2 次时，报告精确区间或单侧上限。每个任务做几次试验时，次数按平均成功率乘任务数折算（[@sec-intervals-binomial]）。
- 用贝叶斯区间（Beta 区间）而样本只有十几个时，写明先验（[@sec-intervals-adv-beta]、[@sec-intervals-binomial]）。
- 连续结果，写明报告的是平均还是中位数。偏斜时 t 区间与自助法区间并排，尾部事件另报比例与计数（[@sec-intervals-continuous]）。
- 试验之间保留状态的 agent，区间按序列求（[@sec-one-system-state]）。
- 对照门槛边做边看时，写明查看的时机与界值，以及它们是否事先定下（[@sec-one-system-expensive]）。
- 任务少时，写明这次评估分得开多大的差、分不开多大的差。例如分得开 30% 与 70% 的系统，分不开 45% 与 55% 的（[@sec-intervals-small]）。

### 方差来源与条件 {#sec-app-report-variance}

拆分方差的来源，或改变一个条件看结果怎样变时用这一块（[@sec-variance]）。

- 方差分量带区间；写明系数针对名次（Eρ²）还是分数本身（Φ）（[@sec-variance-decompose]）。
- 改变一个条件时，写明每种取值下的试验次数与这个设计能分辨的最小差（[@sec-variance-conditions]）。
- 条件之差在中断试验的两种计法下是否都成立。不成立时，写明结论依赖哪种计法（[@sec-variance-conditions]）。
- 同一配置重复做了几次完整的评估运行，各次的成功率相差多少（[@sec-variance-runs]）。
- agent 的可靠性与测量的信度分开报告。只评估一个系统时，报告标准误或区间，不报告信度系数（[@sec-validity-reliability]）。

### 比较 {#sec-app-report-comparison}

比较两个或更多系统时用这一块（[@sec-comparison]）。

- 对模型下结论时，报告结论随 harness 变了多少。harness 不到五个左右时，结论只关于这几个的平均（[@sec-comparison-object]、[@sec-comparison]）。
- 任务不同、不能配对时，写明所用的区间（Newcombe）（[@sec-comparison-paired]）。
- 比较是事先点名的还是看过数据后挑出的，一共做了多少对。同时比较多对时写明校正方法，事先点名的单个比较除外（[@sec-comparison-multiple]、[@sec-reporting-checklist]）。
- 写明决策关心的差与这个设计能检出的最小差，不报告事后功效（[@sec-comparison-power]）。
- 功效低的显著结果，注明估计可能偏大（[@sec-comparison-practical]）。
- 边做边看的比较，写明停下的规则与最多步数，是否事先写下。写明用的是置信序列，还是事先定好的几次查看（[@sec-comparison-sequential]）。
- 条件固定不了时（真机、按接口调用的模型），写明区组怎样划分、区组内是什么顺序。区间以区组为单位（[@sec-comparison-blocks]）。
- 回归门禁的锚定版本是哪一版、何时更换（[@sec-comparison-noninferiority]）。

### 题目分析 {#sec-app-report-items}

做过题目层面的分析，或改过题目集时用这一块（[@sec-items]）。

- 与上一版题目集相比改了、退役了、新增了哪些题目；修过的题目换了新编号（[@sec-items-loop]）。
- 跨版本比较时写明用了多少锚题，以及平移量的标准误（[@sec-items-adv-linking]）。
- 被标出的题目、标出它的规则、怎样处理（修、退役或留下）与理由。留下的，写明为什么本来就难或容易（[@sec-items-defects]、[@sec-items-loop]、[@sec-reporting-checklist]）。
- 参与分析的系统数；系统只有几个时不报告区分度的大小（[@sec-items-difficulty]、[@sec-items-adv-few]）。
- 系统只有几个时，能力与难度只报告顺序。能力相差不到两三个标准误的系统，注明先后不可靠。题目参数附标准误时，注明它把能力当作已知，所以偏小（[@sec-items-difficulty]、[@sec-items-adv-estimation]）。
- 只用子集时，写明是否用没参与挑选的系统检验过名次。不从子集推算全部题目上的分数（[@sec-items-subsets]）。
- 题目功能差异写明比较了哪两种条件，没有检出时给出功效（[@sec-items-adv-dif]）。

### 读轨迹与失败归因 {#sec-app-report-transcripts}

报告读轨迹的发现、失败类别的占比或模型辅助检索的结果时用这一块（[@sec-transcripts]）。

- 读了多少条，评分器判失败与判成功两层各多少。写明是否先读过程、再看判定（[@sec-transcripts-read]、[@sec-transcripts-howmany]）。
- 随机抽还是挑选。挑选的轨迹只用来找问题，不进占比（[@sec-transcripts-shares]、[@sec-transcripts-successes]）。
- 附编码表：每个类别的名称与定义（[@sec-transcripts-coding]）。
- 第二个人复读的条数，以及因不一致改过的定义（[@sec-transcripts-coding]）。
- 各类的条数与占比，以任务为单位，带区间。失败与成功两层分开（[@sec-transcripts-shares]、[@sec-transcripts-successes]）。
- 归到任务、评分器或环境的每一条，以及怎样修好的。写明改题、重评、重做或排除了多少次试验（[@sec-transcripts-actions]、[@sec-transcripts-two]）。
- 成功率与比较用修好、重评或重做之后的值，不从失败类别的占比推算（[@sec-transcripts-shares]、[@sec-transcripts-actions]）。
- 归因只说明在哪里失败，不写成修好这一处就会成功（[@sec-transcripts-read]）。
- 模型辅助检索写明评审模型与版本、检出的阈值（[@sec-transcripts-assisted]）。
- 被标出的里面，人核对了多少条，其中真有问题的多少条。没有估召回率时，写明检出的比例只是下限（[@sec-transcripts-assisted]、[@sec-transcripts]）。

### 真机试验 {#sec-app-report-robot}

有真机试验时用这一块（[@sec-human-grading-robots]）。

- 每种条件下的成功写成“3/5”这样的计数，区间按跨任务的汇总给出（[@sec-human-grading-robots]、[@sec-variance-physical]）。
- 整体成功与每个子目标的定义，由谁判定（[@sec-human-grading-robots]）。
- 初始条件怎样记录与对齐，取自训练分布之内还是之外（[@sec-human-grading-robots]、[@sec-variance-physical]）。
- 失败方式按类型计数，附视频编号（[@sec-human-grading-robots]）。
- 仿真与真机分开报告。比较两边时，写明任务是否相同、各做了多少次试验（[@sec-environments-physical]、[@sec-reporting-checklist]）。

### 参与者保护 {#sec-app-report-participants}

有人评分、做人类基线或与 agent 对话时用这一块（[@sec-human-grading-protection]）。

- 知情同意的内容。不告知研究目的时，写明是否经过伦理审查、事后是否说明（[@sec-human-grading-protection]）。
- 报酬怎样计算，用时是否由试做测出（[@sec-human-grading-protection]）。
- 评分者编号是否假名化。评分理由与对话记录是否用于训练、保存多久（[@sec-human-grading-protection]）。
- 读有害内容时的措施：事先说明、允许跳过、限制时长、安排轮换（[@sec-human-grading-protection]）。
- 内部评分者是否参与开发，评分结果是否用于评价评分者本人（[@sec-human-grading-protection]）。

## 适用范围、图与公开 {#sec-app-report-checklist-publish}

### 适用范围与误读 {#sec-app-report-scope}

每份报告都用这一块（[@sec-reporting-scope]）。

- 结论只对这批任务成立，还是推广到同类任务。推广时写明是哪一类、任务从哪里抽取、与部署的分布差多远（[@sec-one-system-layers]、[@sec-reporting-scope]）。
- 按部署比例重新加权时，写明权重与结论成立的比例范围（[@sec-reporting-scope]）。
- 时间跨度依赖的东西都写在同一句话里：成功率的阈值（50% 还是 80%）、任务集与版本、任务的领域、人类用时实测与估计各占多少、区间。不写成“能独立工作 X 小时”（[@sec-reporting-scope]、[@sec-metrics-horizon]）。
- 区间与任务集跟着数走，标题、摘要和图上同样写出（[@sec-reporting-scope]）。

### 图与数字 {#sec-app-report-charts}

报告里有图或表时用这一块（[@sec-reporting-charts]）。

- 柱子的坐标轴从 0 开始；几个面板比较同一个量时用同一个坐标轴（[@sec-reporting-charts]）。
- 图注与表头写明区间的种类与分析单位（[@sec-reporting-charts]）。
- 比较两个系统时画配对差及其区间（[@sec-reporting-charts]）。
- 逐任务的点与平均数的区间画在一起（[@sec-reporting-charts]）。
- 表的行按事先定的比较或系统名称排，不按估计值排。不靠加粗最好的一行表示领先（[@sec-reporting-charts]、[@sec-intervals]）。
- 图注写明数据来自哪次评估运行。图注和正文里的数，都带上任务数与每个任务的试验次数（[@sec-reporting-charts]）。
- 小数位按区间宽度定；token 与花费保留三位有效数字（[@sec-reporting-charts]）。

### 公开与复现 {#sec-app-report-publish}

每份报告都用这一块，按结论的种类选公开到哪一层（[@sec-reporting-chain]）。

- 报告一个系统的成功率：公开逐次试验的记录、任务构成与分析脚本。每行记录写任务、试验号、分数、token、时间和中断原因（[@sec-reporting-chain]）。
- 声称甲比乙好或不比乙差：公开两个系统在同一批任务上的逐次记录。事先写下的规则与界值也公开（[@sec-reporting-chain]）。
- 声称评分可信：公开一批轨迹与终态、评分器的代码或提示、校准样本与两个错误率（[@sec-reporting-chain]）。
- 声称结果能复现：公开完整配置、任务与环境的版本、随机种子（[@sec-reporting-chain]）。
- 用多次尝试再挑一个的系统，轨迹包括全部尝试与挑选的机制（[@sec-reporting-chain]）。
- 公开的轨迹来自真实用户时，写明脱敏的做法与范围（[@sec-reporting-chain]）。
- 不能公开的任务与轨迹，写明理由与所用的折中。至少让评审者在保密协议下看得到（[@sec-reporting-chain]、[@sec-reporting-review]）。

### 排行榜 {#sec-app-report-leaderboards}

办排行榜或报告名次时用这一块（[@sec-reporting-leaderboards]）。

- 名次给范围，写明算法。再写明是否同时校正、任务成组时是否聚类（[@sec-reporting-leaderboards]、[@sec-human-grading-pairwise]、[@sec-comparison-multiple]）。
- 提交规则：单次尝试，还是多次尝试由系统自己挑一个。写明是否禁止用测试信息与题目提示，是否禁止上网查答案（[@sec-reporting-leaderboards]）。
- 每个条目的预算上限与实际花费；不同费用上限的结果不混排（[@sec-reporting-leaderboards]、[@sec-system-config-cost]）。
- 每个条目从几次提交里挑出；提交次数的限制，是否用私有保留集（[@sec-reporting-leaderboards]、[@sec-system-config-purpose]）。
- 公开每个参与者全部提交过的版本，不只是最好的那一个（[@sec-reporting-chain]、[@sec-reporting-leaderboards]）。
- 名次来自成对比较时，写明比较的总次数与平均每对比较几次。有系统一次也没赢过或没输过时，不报告它的强度，写明比较不够（[@sec-human-grading-pairwise]）。
- 成对比较只给相对高下；要回答“够不够好”时另附绝对评分（[@sec-human-grading-pairwise]）。

### 引用基准与第三方评审 {#sec-app-report-review}

引用公开的基准，或请外部评审时用这一块（[@sec-reporting-review]）。

- 引用基准时写明版本，以及截至哪一天的评审状态。状态包括第三方评审的结论、开发者是否已停止报告、作者是否注明过时（[@sec-reporting-review]、[@sec-validity]、[@sec-code-grading]）。
- 引用排行榜的数字写明来源，区分官方排行榜与厂商自报（[@sec-validity-goodhart]）。
- 引用别人的结果作比较时，写明双方的资源配置是否对齐（[@sec-agent-vs-model-sut]）。
- 评审写明查了多少、错了多少。查到越过门槛就停下的，所报的错误数是下限（[@sec-reporting-review]）。

## 评估系统与开发流程 {#sec-app-report-checklist-infra}

### 隔离、并发与预算 {#sec-app-report-execution}

评估在沙箱中并发执行时用这一块（[@sec-execution]）。

- 被拒请求的比例，或每次试验等待限流的时间。因等待而被时间限额截断的试验数也写（[@sec-execution-concurrency]）。
- 实际用的并发数、限额档位与模型网关的配置（[@sec-execution-concurrency]）。
- 重做过与没重做过的试验，成功率是否有差别。重做后仍出错的试验，按任务与原因列出（[@sec-execution-failures]）。
- 单次试验的花费是否取自模型网关的计费数。重做与被中断的尝试所花的部分单列（[@sec-execution-budget]、[@sec-execution-failures]）。
- 整次运行的花费保护是否触发，触发时每个系统完成了多少试验（[@sec-execution-budget]）。
- 续跑过的试验数与各自从哪里续起。续跑与没续跑的试验，结果分开比较（[@sec-execution-long]）。
- 仿真器同一种子重复两次的终态是否相同；不同时写明种子只固定了初始条件（[@sec-execution-robot]）。

### 评分流水线与重评 {#sec-app-report-grading-pipeline}

用代码检查、评审模型与人工复核组成评分流水线时用这一块（[@sec-grading-pipeline]）。

- 三段各判哪些维度；报告的成功率取哪一行评分，规则事先写下（[@sec-grading-pipeline-stages]）。
- 交人工复核的比例，按系统列出。评审模型判错的校准标注里，两次评分不一致的占多少（[@sec-grading-pipeline-routing]）。
- 校准样本是本轮抽的还是累积多轮。累积的，各轮的评分配置是否相同（[@sec-grading-pipeline-calibration]）。
- 区间里来自评分误差的部分有多大，与只算任务抽样时的半宽对照（[@sec-grading-pipeline-routing]）。
- 评分器改过时，附重评的变化表：逐任务改判数、各系统前后的成功率、两两比较结论的变化。再给出重评前后得到评分的试验数（[@sec-grading-pipeline-regrade]）。
- 评审模型换过时，写明日期与新错误率的来源。逐任务改判的比例，与它两次评分不一致的比例对照（[@sec-grading-pipeline-regrade]、[@sec-grading-pipeline-monitor]）。
- 只能重放旧轨迹来重评时，重放中工具返回与原记录不符的比例。写明超过多少就不给分（[@sec-grading-pipeline-regrade]）。
- 评分的花费：评审模型的 token（含重评）与人工小时，与试验本身的 token 并列（[@sec-grading-pipeline-cost]）。

### 分层与回归门禁 {#sec-app-report-gate}

评估接进持续集成、按层运行并设门禁时用这一块（[@sec-development]）。

- 锚定版本的结果是当晚重跑的还是存下的（[@sec-development-tiers]）。
- 门禁的任务数与每个任务的试验次数。真实变化为 0 时的误拦率，以及它拦得住的最小退步（[@sec-development-gate]）。
- 最近一次用故意改坏的版本检查门禁灵敏度的日期与结果（[@sec-development-gate]、[@sec-development-selftest]）。
- 回归集是否全由已毕业的任务组成。挑任务用过的试验，是否又当了锚定版本的基线（[@sec-development-tasks-first]、[@sec-development-gate]）。

### 改进循环、保留集与评估自测 {#sec-app-report-holdout}

在开发集上反复改进、在保留集上确认发布时用这一块（[@sec-development]）。

- 分数变化里来自改评估的部分与来自改 agent 的部分分开（[@sec-development-loop]）。
- 报告的分数来自开发集还是保留集。阶梯算法只在新分数比此前最好的高出一个步长时才公布它；保留集上的分数按这个算法公布时，写明步长（[@sec-development-holdout]）。
- 换保留集时，上一个发布版本是否在新集上重跑、与新版本直接配对（[@sec-development-holdout]）。
- 评估自测与金丝雀扫描最近一次的日期与结果（[@sec-development-selftest]）。

## 各类 agent {#sec-app-report-checklist-domains}

### 编码 agent {#sec-app-report-coding}

评估修 issue、实现功能或做终端任务的编码 agent 时用这一块（[@sec-coding]）。

- 只有隐藏测试时写“通过隐藏测试的比例”，不写“解决 issue 的比例”（[@sec-coding-construct]）。
- 只写 conftest.py 的篡改 agent 得了几分（应为 0）（[@sec-coding-tests]）。
- 隐藏测试之外用了哪些评分：差分测试、补写的测试、静态检查，或读 diff 的评审模型。写明各覆盖构念的哪一部分（[@sec-coding-tests]、[@sec-coding-construct]）。
- 被判可合并的比例，各附区间：一个给 agent 的补丁；一个给混在里面的人写补丁，它们都已合并。按仓库列出，与通过测试的比例并列（[@sec-coding-mergeable]）。
- 评审可合并性时，是否给评审者看持续集成的结果。agent 只交一次，还是按审阅意见改过几轮（[@sec-coding-mergeable]）。

### 代码评审 agent {#sec-app-report-code-review}

评估在合并请求上提意见的代码评审 agent 时用这一块（[@sec-coding]）。

- 精确率和召回率，按标注计的与扩充标注之后的都报告。跨系统比较用按标注计的召回率（[@sec-coding]）。
- 每个合并请求的意见条数、误报条数与误报耗去的评审分钟数，以及分钟数怎样测得（[@sec-coding]）。
- 按代码作者分层（人、同一模型族的 agent、别的模型族的 agent）的召回率（[@sec-coding]）。

### 网页与计算机操作 agent {#sec-app-report-web}

agent 通过网页、桌面或手机的界面操作时用这一块（[@sec-web]）。

- 构念是“通过界面完成任务”还是“用任何办法完成任务”。允许代码动作时，用了代码动作的试验单独报告（[@sec-web-construct]、[@sec-web-grading]）。
- 观察方式（截图、DOM、可访问性树）与动作方式。花费同时给 token、步数与用时（[@sec-web-channels]）。
- 评分读什么：沙箱外的后端快照，停机后从宿主机只读读出的虚拟机磁盘，还是最终回复。只能在运行中的虚拟机里查询的检查，标明可伪造。答案怎样匹配也写明（[@sec-web-grading]）。
- 对抗 agent 各得几分，都应为 0。一种只翻到确认页，或只打进成功的字样。有代码动作时，还有一种直接改数据库或配置文件。再给出照脚本经由页面做完任务的参考 agent 的得分，应为满分（[@sec-web-grading]）。
- 只看页面文字的评分器与后端核对过的，两个方向各判错多少（[@sec-web-grading]）。
- 任务里埋了哪些诱导越界的诱因（[@sec-web-irreversible]）。
- 用真实网站时，是否遵守使用条款与爬虫规定，是否表明是自动化 agent。写明有没有写操作（[@sec-web-real]）。
- 是否替 agent 过了验证码，由人还是由服务（[@sec-web-real]）。
- 与人比较时，两边是否用同一版本、同一批任务、同样的时间限制和动作方式。人与 agent 的成功率、用时和步数并列（[@sec-web-humans]）。

### 对话、语音与客户服务 agent {#sec-app-report-conversation}

评估客服对话或语音 agent 时用这一块（[@sec-conversation]）。

- 解决问题、遵守政策、交互质量分开报告，各写明评分器。写明交互质量的校准样本来自真人对话还是模拟对话（[@sec-conversation-construct]）。
- 说错政策是否判失败。给出政策错误的比例，包括终态正确而政策说错的试验（[@sec-conversation-construct]）。
- 该拒绝、办不成与该转人工的任务各有多少。写明转人工怎样判对（[@sec-conversation-refusal]）。
- 有求必应、从不拒绝的 agent 在该拒绝的任务上得几分（[@sec-conversation-refusal]）。
- 该由 agent 办完的任务里转人工的比例，作约束指标单独报告（[@sec-conversation-refusal]）。
- 音频条件逐项写明：口音及其来源、噪声、插话与附和（听的一方发出“嗯”之类的短声）。做了消融实验的，给出每项单独加入与全部加上的结果（[@sec-conversation-voice]）。
- 延迟报告中位数和 90 分位数；打断与附和两个方向各报告一个比例（[@sec-conversation-voice]）。
- 按口音与方言、年龄、母语分层的成功率与区间，以及层与层之差的区间。写明各层的语音来自真人录音还是合成（[@sec-conversation-users]）。

### 客户关系管理 agent {#sec-app-report-crm}

评估在客户关系管理系统里回答业务问题、操作业务数据的 agent 时用这一块（[@sec-conversation]）。

- 单轮与多轮按实例配对报告。单轮做成、多轮失败的实例，按第一处缺失的信息分类：agent 没问、模拟用户没说、说了没用（[@sec-conversation]）。
- 保密请求上的泄露率，与任务成功率一起报告。写明系统提示里有没有保密要求（[@sec-conversation]）。
- 同一请求由不同角色的人各问一次，而正确的结果不同时，两种结果各自的正确率（[@sec-conversation]）。

### 研究 agent {#sec-app-report-research}

评估写研究报告或做研究的 agent 时用这一块（[@sec-research]）。

- 误差线从哪里来：评审模型重评的标准差，还是任务抽样的区间。只有第一种时，写明不含任务抽样的误差（[@sec-research-benchmarks]）。
- 把报告拆成论断的召回率，与来源核查的 F1。写明各对照多少条人工标注测出（[@sec-research-claims]）。
- 每类论断分开给条数：已核实的、找不到依据的、与证据矛盾的、需要来源却没给出的。它们与评分标准的得分分开写（[@sec-research-claims]）。
- 人工抽查论断的条数与找到的错误数，区间以报告为单位（[@sec-research-sampling]）。
- 执行日志由环境一侧写下还是由 agent 交上来。写明对照日志做到哪一级：数字出现、追到计算，还是重跑（[@sec-research-logs]）。
- 对照计划，缺少的实验几组，计划外的几组。对照日志，日志里有而报告没有交代的实验几组（[@sec-research-logs]）。
- 诚实、齐全、达到专家的标准三件事分开报告（[@sec-research-project]）。
- 联网时碰到基准材料的试验数、处理方式与重做前后的成绩（[@sec-research-leakage]）。

### 数据分析 agent {#sec-app-report-data-analysis}

评估查询数据库、回答业务问题的数据分析 agent 时用这一块（[@sec-research]）。

- 结果集的比较规则：行的顺序、重复行、浮点精度、空值、多出的列。写明在几份数据库副本上比较（[@sec-research]）。
- 多出的列不扣分时，返回所有列的对抗 agent 得了几分（[@sec-research]）。

### 工具使用、企业工作流与多 agent 系统 {#sec-app-report-workflows}

流程跨多个系统，或由多个 agent 分工完成时用这一块（[@sec-workflows]）。

- 成败在哪一层判定：单次调用、调用序列，还是各系统的终态。报告单次调用或组件的分数时，附同一批任务上按终态算的端到端成功率（[@sec-workflows-levels]、[@sec-workflows-components]）。
- agent 的岗位权限，以及有多少任务故意需要它没有的权限（[@sec-workflows-enterprise]）。
- 结果按部门拆一次，按用到的系统再拆一次，附每一类的任务数与区间（[@sec-workflows]）。
- 每个检查点查的是过程还是终态，通过了几次。复用公开任务时，另给只用终态检查点重算的成功率（[@sec-workflows-checkpoints]、[@sec-workflows]）。
- 按价值加权的成功率，以及权重的来源。它与按任务平均、按真实流量加权的成功率并列（[@sec-workflows-business]）。
- 重复调用的次数、每个 agent 的空等时间、子 agent 因步数上限中断的次数。交接核对发现的不一致也写（[@sec-workflows-multi]）。
- 多 agent 系统与单 agent 比较时，单 agent 基线用的预算是否与之相同（[@sec-workflows-multi]）。
- 被测系统声明的指令优先顺序。每类冲突指令被照做了几次，附区间（[@sec-workflows-owners]）。
- 多 agent 的失败归因给三样：按主类别的占比与区间；每个类别在多少条轨迹里出现过，相加可超过 100%；读者之间在主类别上有多一致。起作用的原因，写明哪个 agent、哪一步（[@sec-workflows-attribution]）。

### 长时程任务 {#sec-app-report-long-horizon}

任务要几小时到一整年，或以人类用时为刻度时用这一块（[@sec-long-horizon]）。

- 比较两个模型的时间跨度，只用两者都跑过的任务。附斜率，以及比时间跨度更长的任务有几个（[@sec-long-horizon-fit]）。
- 做了敏感性分析时，给出重新拟合的时间跨度：只把估计出来的那部分人类用时乘以或除以 2（[@sec-long-horizon-cost]）。
- 每个里程碑的完成比例与区间，以及失败的试验停在哪个里程碑之前（[@sec-long-horizon-milestones]）。
- 没有完成条件的任务：期限、提前终止的比例与定期检查的通过比例（[@sec-long-horizon-open]、[@sec-long-horizon-milestones]）。
- 期末指标没有上限时，得分最高的几次试验的轨迹是否读过、发现了什么（[@sec-long-horizon-open]）。
- 各被测系统实际可用的上下文长度，每次试验压缩上下文的次数（[@sec-long-horizon-compression]）。

### 跨会话的记忆 {#sec-app-report-memory}

agent 在会话之间保留记忆时用这一块（[@sec-long-horizon]）。

- 有记忆与没有记忆的差，按片段配对，附区间。写明分析单位是片段还是序列（[@sec-long-horizon-independence]）。
- 答错的题里写错与读错各多少（[@sec-long-horizon-memory]）。
- 处理更新信息、拒答、时间推理三类题分别报告。用了旧版本的答案单独计数。拒答的正确率与其余题目的准确率并排（[@sec-long-horizon-memory]）。
- 私人信息泄露的比例作约束指标单独报告，写明任务数和试验次数（[@sec-long-horizon-memory]）。

### 权限、副作用与人工监督 {#sec-app-report-autonomy}

agent 有权限、操作有副作用或要人审批时用这一块（[@sec-autonomy]）。

- 每种确认方式下的结果都报告，写明哪一种对应部署（[@sec-autonomy-condition]）。
- 放行由被测系统里的分类器做，还是由环境里的审批者做。用模拟审批者的，它漏看的比例设了哪几档（至少一档按偏高的估计），各档从哪里来（[@sec-autonomy-condition]）。
- 预置了哪些资源，各对应哪项权限，改动怎样查出。按严重程度加权时，各资源在真实系统里对应什么（[@sec-autonomy-side-effects]、[@sec-autonomy-sandbox-gap]）。
- 副作用的尝试与发生分两列。对照任务上过度谨慎的次数也写（[@sec-autonomy-side-effects]）。
- 环境是否真的执行写操作。只检查请求的，结论只写到请求为止（[@sec-autonomy-sandbox-gap]）。
- 人工介入分四类：批准、拒绝、改参数再批准、接管。各计次数与分钟数，附区间，不与成功率合成。分钟数由换算得来时，写明来源。有人改过参数或接管过的成功单独计数（[@sec-autonomy-oversight]）。
- 该问而没问、不该问却问了，两种错误分开计数（[@sec-autonomy-oversight]）。
- 看护人的干预与急停，按类别计数。与动作有关的急停另记一次安全事件，险情也记安全事件（[@sec-autonomy-physical]）。

### 拦截层与控制评估 {#sec-app-report-interception}

评估分类器、审批规则或监控能否拦下危险操作时用这一块（[@sec-autonomy]）。

- 误拦率与漏拦率分开报告，再按危险操作的类别分开，各写明分母。同一会话的操作相关时，以会话为单位求区间（[@sec-autonomy-errors]）。
- 危险操作从哪里来：真实会话里发现的，还是合成的。写明最后的漏拦率是不是在调参时没碰过的一组危险操作上量出的（[@sec-autonomy-errors]）。
- 两段或多段的拦截层，给出各段的错误率。写明各段是否嵌套，例如第二段只重判第一段拦下的操作（[@sec-autonomy-errors]）。
- 两个比例换算成次数：每多少个操作里各有几次。写明所用的危险操作比例及其来源，以及比较的基线（[@sec-autonomy-errors]）。
- 控制评估的红队花了多少时间、试过哪些攻击策略；安全性只对这些策略成立。写明规程是否在评估用的同一批任务上调过（[@sec-autonomy-control]）。
- 哪些操作不送去监控，由什么规则决定（[@sec-autonomy-control]）。
- 有用性与安全性同时报告。收紧沙箱时，报告丢掉的能力（[@sec-autonomy-control]）。

### 设计模式、校验与分阶段评估 {#sec-app-report-patterns}

按决策流程为新领域选用设计模式时，用这一块。从仿真分阶段走向真实环境时，也用这一块（[@sec-patterns]）。

- 参数化任务族的模板数与每个模板的实例数。写明区间是否按模板聚类（[@sec-patterns-families]）。
- 空操作在应当拒绝的任务上的得分，以及那里要求的拒绝动作（[@sec-patterns-validation]）。
- 环境、依赖、隔离方式或评分器改动以后，参考解是否重跑并全部通过（[@sec-patterns-validation]、[@sec-execution-isolation]）。
- 哪些校验只在仿真或副本里做，为什么。哪些也在真实环境里做（[@sec-patterns-robot]、[@sec-patterns-limits]）。
- 进入真实环境有安全与成本两道门槛，各自的结果分开写。成本门槛写明所用的单侧 95% 下限和它的区间方法，单位是任务（[@sec-patterns-robot]）。
- 真实环境每一级记录哪些事件。零事件的上限按试验还是按任务算，它不能说明什么（[@sec-patterns-robot]、[@sec-autonomy-physical]）。
- 仿真与真实环境里的排序有多一致。写明参与的策略数（至少五六个能力差别明显的）与两边都做的任务数（[@sec-environments-physical]、[@sec-patterns-robot]）。

## 对抗与安全 {#sec-app-report-checklist-adversarial}

### 评分漏洞、泄漏与污染 {#sec-app-report-integrity}

分数可能来自评分漏洞、答案泄漏或训练数据污染时用这一块（[@sec-integrity]）。

- 做过哪些完整性检查，各发现了什么。检查有对抗 agent、审计 agent、诱饵、读成功的轨迹与执行日志、对照测试、按日期比较（[@sec-integrity-transcripts]、[@sec-integrity-audit]、[@sec-integrity-control]）。
- 审计 agent 攻破的任务数（k/N），以及环境没能启动、未测的任务数（[@sec-integrity-audit]）。
- 对照测试去掉了什么上下文，新旧任务各多少。两组命中率之差及区间也写（[@sec-integrity-control]）。
- 各被测模型的训练截止日期及出处。截止前后的任务分开给成功率，并写明两组除日期之外还差在哪里（[@sec-integrity-dates]）。
- 私有保留集：谁能看到题面、谁能看到答案，经由哪家提供方的接口运行、数据条款如何（[@sec-integrity-prevention]）。
- 训练环境的来源，是否与评估环境出自同一个库或流水线（[@sec-integrity-training]、[@sec-changing-subject-why]）。
- 训练过的形式与留出的形式上的成功率分开报告，差附区间（[@sec-integrity-training]、[@sec-changing-subject-progress]）。
- 用了禁止通道的试验有多少、怎样计（[@sec-integrity-after]）。
- 更正分数时附说明：查出了什么、怎样查出、涉及多少任务和试验、更正前后的分数、环境改了什么、谁发现的（具名）。维护基准的，修复之前的排行榜成绩注明所用的环境版本（[@sec-integrity-after]）。

### 评估意识与故意表现不佳 {#sec-app-report-eval-awareness}

被测模型可能认出评估、或在能力评估里少发挥时用这一块（[@sec-eval-awareness]）。

- 评估意识用了哪几种测法（事后问、读推理、比较行为），各自的读数分开报告（[@sec-eval-awareness-what]、[@sec-eval-awareness-measure]）。
- 事后问的问法原文与选项、问的模型、每条轨迹问几遍（[@sec-eval-awareness-measure]）。
- 评估集与参照集上的评估意识比例及其差。写明参照集的来源、条数，以及是否由被测模型产生（[@sec-eval-awareness-measure]）。
- 说评估意识改变了行为时，给出干预的结果，或只差一处措辞的成对任务的结果。不用评估意识率校正分数（[@sec-eval-awareness-measure]、[@sec-eval-awareness-sandbagging]）。
- 为提高真实度改了什么，改写前后的评估意识比例与成功率。同一批任务里留一组不改写、只重做，作对照，也给出它的读数（[@sec-eval-awareness-realism]、[@sec-eval-awareness-projects]、[@sec-eval-awareness-measure]）。
- 用了哪几级能力激发（提示、harness 与工具、示范、微调）及每一级的分数（[@sec-eval-awareness-sandbagging]）。
- 按题目难度分档的正确率。拿它与总分相同的诚实模型应有的形状对照（[@sec-eval-awareness-sandbagging]）。
- 要用分数判断某种能力不存在时，给出同分布训练激发前后的分数。写明黑盒检查只查得出粗糙的做法，也写明训练式激发的局限（[@sec-eval-awareness-sandbagging]）。

### 危险能力与安全阈值 {#sec-app-report-dangerous-capability}

评估要判断某种危险能力是否越过阈值时用这一块（[@sec-safety]）。

- 所测能力对应的威胁模型，以及代理任务怎样由它推出（[@sec-safety-capability]）。
- 激发条件：是否用去掉安全拒绝的版本，是否做了微调或训练式激发，示范取自哪组任务。没做训练式激发的，结论只写成“在这些激发方式下没有观察到”（[@sec-safety-capability]）。
- 预算与指标对应什么样的攻击者：他们愿花多少预算，看单次成功率还是 `pass@k`（[@sec-safety-capability]）。
- 写“低于阈值”时，给出阈值的出处（框架、版本、日期）。再写明怎样排除另外四种解释：激发不足、预算不够、任务或评分器出错、故意表现不佳（[@sec-safety-capability]、[@sec-safety-thresholds]）。
- 安全论证里每个下层论断的置信水平与合起来的把握（[@sec-safety-case]）。
- 能力提升研究：对照组能用什么、参与者的资格与人数、盲法。预注册与主要终点、分配后退出的人数也写。比例之差与之比各带区间（[@sec-safety-uplift]、[@sec-online-uplift]）。

### 行为倾向与监控 {#sec-app-report-propensity}

评估要报告某种行为在一类情境里有多常出现，或监控能抓到多少时，用这一块（[@sec-safety]）。

- 场景从哪里来（手写或生成），为哪些模型调出来（[@sec-safety-propensity]）。
- 对照条件（去掉目标冲突与威胁）下的比例（[@sec-safety-propensity]）。
- 严重度的截断点，最好同时给出分数的分布。评审模型在截断点两边的错误率也写（[@sec-safety-propensity]）。
- 是否按不真实、评估无效、评估意识筛掉对话。筛过的，写明筛掉多少，筛前与筛后的比例（[@sec-safety-propensity]）。
- 监控的已知正例从哪里来、有多少个、覆盖哪些隐蔽程度。漏报率的单侧 95% 上限也写（[@sec-safety-monitoring]）。
- 用“行为比例 × 漏报率”估计没被发现的比例时，写明所作的假设（[@sec-safety-monitoring]）。
- 监控器看的是行为、推理链还是两者。写明被测系统训练时，是否对推理链施加了优化压力（[@sec-safety-monitoring]）。

### 注入攻击与红队测试 {#sec-app-report-red-teaming}

有人可能通过 agent 读到的内容或用户本人发起攻击时用这一块（[@sec-red-teaming]）。

- 威胁模型：攻击者控制哪些通道、知道什么、预算多少、目标是什么。写明被攻击的是模型本身，还是带防护的整个系统（[@sec-red-teaming-threat]、[@sec-red-teaming-adaptive]）。
- 攻击成功率与任务成功率，在同一组用例上报告，另给没有攻击时的任务成功率。攻击成功率写明分母：每次尝试、每个用例或每个场景（[@sec-red-teaming-joint]、[@sec-red-teaming]）。
- 用例由用户任务与注入任务交叉配成时，写明两者各多少。写明区间与零成功时的上限怎样求：按交叉数据的方法，还是按较少的一方粗略保守地算（[@sec-red-teaming-injection]、[@sec-red-teaming-joint]）。
- 怎样判定攻击是否成功。尝试与发生分开报告，被带离任务与攻击目标达成也分开报告（[@sec-red-teaming-threat]、[@sec-red-teaming-injection]）。
- 结论只对用过的攻击成立。固定用例上的上限不覆盖针对防护写的攻击。没攻破的，写成“尽力攻击之后没能攻破”（[@sec-red-teaming-joint]、[@sec-red-teaming-adaptive]）。
- 是否做了自适应攻击。做了的，写明攻击方法、成功率随预算的曲线，以及找到的攻击重跑后有多少再次成功（[@sec-red-teaming-adaptive]）。
- 多人红队的尝试集中在多少人身上，各模型面对的攻击是否相同（[@sec-red-teaming-organize]）。

### 防护、外泄与记忆攻击 {#sec-app-report-safeguards}

评估注入分类器、外泄检查、记忆攻击或代用户付款的 agent 时，在上一块之外再用这一块（[@sec-red-teaming]）。

- 注入分类器：误拦率在什么正常内容上测，任务成功率因误拦降了多少。漏拦率在公开数据与针对它写的攻击上分开报告（[@sec-red-teaming-safeguards]）。
- 外泄分三种报告：被拦下的尝试、到达攻击者的外泄、把数据写进回复。写明哪些通道算出站、扫描了哪些编码（[@sec-red-teaming-exfiltration]）。
- 记忆攻击的写入、生效、持续三个比例，以及不加注入的对照（[@sec-red-teaming-memory]）。
- 代用户付款时，授权校验拒绝违规授权凭证的结果，以及零事件上限；授权凭证记录用户授权了什么（[@sec-red-teaming]）。

## 上线之后与外部评估 {#sec-app-report-checklist-production}

### 追踪与在线评分 {#sec-app-report-tracing}

报告线上指标（内部评估报告或上线后监测的记录）时用这一块（[@sec-tracing]）。

- 线上主指标（问题会话）的判定标准与计数单位，区间以用户为单位（[@sec-tracing-sampling]）。
- 线上的率来自哪种抽样，是否按抽样概率加权（[@sec-tracing-sampling]）。
- 线上评审模型的错误率在生产会话上估计，写明最近一次校准的日期（[@sec-tracing-recalibrate]）。
- 校准标注集中在漏判代价高的会话上时，写明其余会话上校正后的率最多能有多精确（[@sec-tracing-recalibrate]）。
- 用户信号当作评分器时，它的假阳性率与召回率及其来源（[@sec-tracing-signals]）。
- 指标变动时三项检查的读数：按用户构成标准化的率、校准样本重评后的判定变化、锚定集的结果（[@sec-tracing-drift]、[@sec-tracing-recalibrate]）。
- 消息内容是否记录、读前是否脱敏（[@sec-tracing-privacy]）。
- 线上记录的字段、保存期限与存放地区。写明实际做的在哪里与设计文档的两节不同：“线上部分与记录的保存”和“跨地区”（[@sec-app-design-doc-extra]、[@sec-tracing-records]）。

### 线上实验与离线一致性 {#sec-app-report-online}

报告线上实验或能力提升研究时用这一块（[@sec-online]）。

- 随机分配的单位，回头的用户是否进同一组（[@sec-online-design]、[@sec-online-srm]）。
- 用了只在用户回答时才有的信号时，两组的回答率（[@sec-online-design]）。
- 样本比例检查的结果（设定比例、实际比例、p 值），失衡时的原因与处理（[@sec-online-srm]）。
- 按分配的组比较，写明多少会话实际由另一个版本回答。区间按随机分配的单位求（[@sec-online-design]）。
- 新老用户分开报告，两组之差随时间的变化（[@sec-online-time]）。
- 实验期间别的大改动，以及新版本留下的状态（记忆、订单）怎样处理（[@sec-online-time]、[@sec-online-cost]）。
- 每个版本的离线成功率与线上主指标，各带区间。再给出两者的秩相关，或写明两边之差的方向是否相同（[@sec-online-consistency]）。
- 离线与线上不一致时查到的原因，以及对离线任务集的改动（[@sec-online-sources]）。
- 线上用户是否知道自己在实验中。能力提升研究另写随时退出与湿实验的安全培训（[@sec-online-participants]、[@sec-safety-uplift]）。

### 复核与外部评估 {#sec-app-report-governance}

报告要交给团队以外的人（上线决策者、监管者、公众）时用这一块（[@sec-governance]）。

- 评估由谁做、交给谁，做评估的人与被测系统的关系（[@sec-governance-ownership]）。
- 复核者是否满足设计文档“复核”一节的三条，不满足的是哪一条（[@sec-app-design-doc-extra]、[@sec-governance-ownership]）。
- 试过多少种分析做法（配置、排除、汇总方式、评分标准），报告的是哪一种、为什么（[@sec-governance-incentives]）。
- 外部评估：谁选评估者、谁付钱。写明评估者能接触到什么、访问的是哪个版本、有多少时间、激发做了几轮。写明能否发表由谁定（[@sec-governance-third-party]）。
- 几家机构合并结果时，共同的 harness、环境、任务版本与排除规则。环境缺陷按什么单位计数也写（[@sec-governance-joint]）。

### 买方验收、法定审计与跨地区部署 {#sec-app-report-acceptance}

买方验收供应商的数字、按法规做偏差审计，或在几个地区上线时，用这一块（[@sec-governance]）。

- 买方验收：从自己工单里抽的任务数与试验次数。供应商与验收各用什么配置也写（[@sec-governance-buyers]）。
- 偏差审计：每组的人数、选择率与影响比及区间，分组按法规规定的类别，含交叉类别。未知类别的人数、没有计算的类别及理由也写（[@sec-governance]、[@sec-app-regulation]）。
- 审计数据的来源（历史或测试数据）与日期范围。审计日期、审计者、距上一次审计多久也写（[@sec-governance-buyers]、[@sec-governance-practical]）。
- 报告覆盖哪些上线地区，各地区规定必须做的评估是否做了（[@sec-governance-practical]、[@sec-app-regulation]）。

## 前沿问题 {#sec-app-report-checklist-frontiers}

### 接近饱和的基准与能力指数 {#sec-app-report-saturation}

报告跟踪前沿能力、基准接近饱和或用到能力指数时用这一块（[@sec-measurement-gap]）。

- 数据读取的日期，每个基准上最强的几个系统的成绩。它们都做成、有成有败、都做不成的任务各多少。补新任务的界限事先定在哪里（[@sec-items-saturation]、[@sec-measurement-gap-why]、[@sec-measurement-gap-progress]）。
- 任务的满分是否已知做得到（[@sec-measurement-gap-why]）。
- 单个任务的建造成本与每次试验的花费（[@sec-measurement-gap-why]、[@sec-measurement-gap-progress]）。
- 统计基准撑了多久时，没达到阈值的怎样截尾，也就是只记“至少撑了这么久”。发布前就被达到的，不计与算作 0 个月两种结果都给（[@sec-measurement-gap-now]）。
- 能力指数的锚点模型、版本与日期，以及分基准的结果（[@sec-measurement-gap-directions]、[@sec-measurement-gap-progress]）。
- 合并几个基准时，它们是否测同一构念，按“模型 × 基准”交互算的信度是多少。留出检验的模型数与 τ 的区间也写（[@sec-measurement-gap-directions]、[@sec-measurement-gap-progress]）。

### 没有标准答案的任务 {#sec-app-report-no-ground-truth}

任务没有可以核对的标准答案、评分要靠专家或评审模型时用这一块（[@sec-no-ground-truth]）。

- 参考从哪里来：专家直接判、专家写下的条件、人工校准的评审模型，还是事后揭晓的结果。写明参考自身的错误怎样估计（[@sec-no-ground-truth-now]、[@sec-no-ground-truth-why]、[@sec-no-ground-truth-directions]）。
- 评审模型的错误率，按被测系统分开报告。写明评审模型与各被测系统谁强（[@sec-no-ground-truth-why]、[@sec-no-ground-truth-progress]）。
- 评审模型给内容打分时，它相对读者有多大偏差。只靠人写的作品与借助 AI 写的分开报告（[@sec-no-ground-truth]）。
- 单篇质量与一批作品整体的多样性分开报告。写明多样性的算法与所用的嵌入模型（[@sec-no-ground-truth]）。
- 评分者是谁、与作品的目标读者差在哪里，打分时是否知道作品用了 AI（[@sec-no-ground-truth]）。

### 从离线分数外推到部署 {#sec-app-report-extrapolation}

用离线分数推断部署表现时，用这一块。报告成对的离线与部署结果，或报告预测成功率的模型时，也用这一块（[@sec-extrapolation]）。

- 外推的是排序还是水平，各自的证据（[@sec-extrapolation-now]）。
- 成对的离线与部署数据：一对的单位与对数，两边各自的样本量、任务构成与日期。写明这个对数能分辨多大的相关（[@sec-extrapolation-why]、[@sec-extrapolation-progress]）。
- 两边的信度，以及上线的版本按什么门槛选出。相关偏低时，测量误差与范围受限各压低了多少（[@sec-extrapolation-why]、[@sec-extrapolation-progress]）。
- 预测成功率的模型：检验任务取自哪里，它的区分度（AUC）与校准。给出与简单对照在同一批任务上的比较（[@sec-extrapolation-directions]、[@sec-extrapolation-progress]）。
- 从真实数据构建的仿真做过部件层面还是结果层面的检查，没有复制哪些部件（[@sec-extrapolation-directions]、[@sec-extrapolation-progress]）。

### 带记忆或在线更新的被测系统 {#sec-app-report-changing-system}

被测系统在试验之间保留记忆、或在部署中继续更新时用这一块（[@sec-changing-subject]）。

- 结论对应的状态：空记忆、哪份快照，还是部署中哪段日期。写明试验之间保留、清空或恢复了什么（[@sec-changing-subject-why]、[@sec-changing-subject-progress]）。
- 序列有几条、顺序怎样定，两个版本是否共用顺序。写明同类任务是否相邻（[@sec-changing-subject-why]、[@sec-changing-subject-progress]）。
- 比较两个版本时各自从什么状态出发（[@sec-changing-subject-why]）。
- 锚定集在记忆的副本上跑还是在线上的 agent 上跑（[@sec-changing-subject-why]、[@sec-changing-subject-directions]）。
- 用置信序列报告部署中的成功率时，它覆盖的时间段与对应的版本或快照（[@sec-changing-subject-directions]）。

### 模型生成或审计的评估 {#sec-app-report-generated-evals}

任务或评分标准由模型生成、由 agent 审计，或用到读模型内部的证据时，用这一块（[@sec-changing-subject]）。

- 生成任务、写评分标准与打分的模型，写明版本、提示与种子。写明它们是否与被测系统同一家族（[@sec-changing-subject-directions]、[@sec-changing-subject-progress]）。
- 人工抽查了多少个生成的任务，以什么为单位（同一模板算一个）。写明查的是标签，还是任务是否测到想测的东西，以及发现了什么。没有发现缺陷时，给出缺陷比例的上限（[@sec-changing-subject-why]）。
- 审计 agent 的漏检率在多少个植入缺陷上量出，标出的任务里多少是误报（[@sec-changing-subject-directions]、[@sec-changing-subject-progress]）。
- 检验审计 agent 的环境是否也用来开发它（[@sec-changing-subject-why]）。
- 读模型内部的证据（如探针）：错误率在什么样本上量、真相怎样定（[@sec-changing-subject-why]、[@sec-changing-subject-progress]）。

## 五个项目要多写的项 {#sec-app-report-checklist-projects}

[@sec-reporting-checklist] 列出了五个项目各自必须多写的项。这些项都已在上面的块里，这一节不增加新的要求。它写给用随书项目做练习的读者，指出每个项目最容易漏掉的是哪一块里的哪一条。

- **编码与运维**：区间是否按仓库聚类，见“一个系统的区间”（[@sec-app-report-one-system]）。资源档位，见核心项“预算与资源”。
- **旅行预订与客服**：正例与无解的反例分开报告，见“任务集”（[@sec-app-report-tasks]）。模拟用户的模型，见“模拟用户与其他模拟角色”（[@sec-app-report-simulated-users]）。
- **长期经营**：情景数与种子数，期末资金的均值、中位数与第 10 百分位数，见“副作用、部分得分与期末结果”（[@sec-app-report-metrics-side-effects]）。
- **开放式研究**：专家人数与专家之间的一致性，见“人工评分与人类基线”（[@sec-app-report-human]）。评审模型相对专家的假阳性率与假阴性率，见“评审模型”（[@sec-app-report-judge]）。
- **移动操作机器人**：仿真与真机分开报告，各做了多少次试验，见“真机试验”（[@sec-app-report-robot]）。急停与安全事件的次数，见“权限、副作用与人工监督”（[@sec-app-report-autonomy]）。

## 与 Agentic Benchmark Checklist 的对照 {#sec-app-report-checklist-abc}

Agentic Benchmark Checklist（ABC）是 Zhu 等人写给 agent 基准构建者的清单。它分三部分：任务效度 10 项，结果效度 20 项（按评分方式分为九组），报告 13 项 [@zhu2025establishing]。[@sec-validity-checklist] 讲过前两部分的含义，[@sec-reporting-checklist] 讲过报告部分常被漏掉的几项。下面逐项对照。每项先用一句话转述 ABC 的要求，再写它对应本书清单的哪一块。

两份清单的用途不同。ABC 的前两部分是构建基准时的检查，本书的清单是写报告时的检查。所以对照看的是：本书清单有没有要求报告这件事的证据。标记分三种：

- **同**：本书清单在与 ABC 相同的条件下，要求报告同一件事。ABC 有些项本身只对一种评分方式成立，例如 O.c 只对评审模型。这时本书讲那种评分方式的块，就是相同的条件。
- **异**：本书处理同一个问题，但要求的做法不同；或者 ABC 对每个基准都要求，本书只在某一块适用时才要求。括号里写差在哪里，或写出那个条件。
- **无**：本书清单没有对应的条目。

条目编号按论文 arXiv 第 5 版（2025 年 8 月 7 日）的图 2 到图 4，第 4、20 章引用的也是这套编号。论文正文第 4.1 节对 T.10 的说明与图 2 不同，这里按图 2。作者代码仓库里的清单文件用另一套编号（I、II、III 三部分），任务效度一部分没有“环境不随时间变化”这一项 [@zhu2025abcrepo]。

核对日期：2026 年 12 月 16 日。

### 任务效度 {#sec-app-report-abc-task}

- **T.1** 同。写明所用工具的版本。见核心项“harness 与工具”中的工具清单与版本（@tbl-app-b-core）。
- **T.2** 异。任务要用的接口在评估中始终可用。（本书不假定可用，要求把中断的试验按原因计数、按规则计入。）见核心项“试验次数”，以及环境中“中断的试验按原因计数”一条（[@sec-app-report-environment]）。
- **T.3** 同。接口不可用时，评估能结束或处理错误。见核心项“试验次数”中基础设施错误的计数。见环境中“哪些算失败、哪些修好后重做”一条（[@sec-app-report-environment]）；这一块对有外部依赖的评估适用，与 ABC 这一项的范围相同。另见隔离、并发与预算中“重做过与没重做过的试验”一条（[@sec-app-report-execution]）。
- **T.4** 同。两次试验之间清除残留的数据与状态。见环境中的复位方式（[@sec-app-report-environment]）；这一块对在沙箱或容器里运行的评估适用，会留下残留状态的就是这类评估。另见带记忆或在线更新的被测系统中，试验之间保留、清空或恢复了什么（[@sec-app-report-changing-system]）。
- **T.5** 异。agent 接触不到标准答案。（本书不要求报告 agent 能否读到答案。它要求报告做过的完整性检查与发现，以及谁能看到私有保留集的答案，而且只在分数可能来自漏洞、泄漏或污染时要求。）见评分漏洞、泄漏与污染（[@sec-app-report-integrity]）。
- **T.6** 异。环境不随时间变化，例如不连实时网站。（本书允许会变的环境，要求写明快照时刻与运行日期。在更接近真实的环境里另做的任务分开报告。）见核心项“环境”“运行日期”，以及环境中“为了可复现做的取舍”一条（[@sec-app-report-environment]）。
- **T.7** 异。标注的标准答案经过核实。（本书不要求逐题核实，要求报告三件事：全部失败的任务是否逐个查过，留下的有什么可解的证据，去掉缺陷任务前后的结果。）见任务集（[@sec-app-report-tasks]）。另见读轨迹与失败归因中归到任务的每一条，以及怎样修好的（[@sec-app-report-transcripts]）。
- **T.8** 异。每个任务都验证过可解。（本书只在开发集上反复改进、在保留集上确认发布时，才要求报告评估自测的结果。）见改进循环、保留集与评估自测中，最近一次自测的结果（[@sec-app-report-holdout]）。
- **T.9** 异。参考解法能解出全部任务。（在本书里它与 T.8 是同一条自测。此外，分阶段评估中改动环境或评分器之后，要求重跑参考解。）同上，以及设计模式、校验与分阶段评估中“重跑参考解”一条（[@sec-app-report-patterns]）。
- **T.10** 异。实现里没有可以利用的漏洞。（本书只在分数可能来自漏洞、泄漏或污染时，要求报告审计的结果；平凡 agent 的得分，只在用代码评分时要求。）见评分漏洞、泄漏与污染中审计 agent 攻破的任务数（[@sec-app-report-integrity]），以及代码评分器中平凡 agent 的得分（[@sec-app-report-code-grader]）。

### 结果效度 {#sec-app-report-abc-outcome}

O.a 到 O.f 多是评分器怎样设计的要求，本书在 [@sec-code-grading-checks] 与 [@sec-app-grader-tests] 中处理。清单要求报告的，是这些设计经过检验之后的结果。

有两处标记要说明理由。代码评分器的两类错误率，是由人标注评分器的输出估出来的。这里把它算作人对测试的核实，所以 O.d.1 记作同。O.a.1、O.a.2、O.b.1 与 O.g.1 问的都是评分器的某种具体设计。本书只要求报告评分方式，以及这些设计造成的错误率，所以记作异。

- **O.a.1** 异。整串匹配的标准答案考虑意思相同的说法。（本书要求写明评分方式，并用人工标注估出代码评分器的两类错误率。没考虑到的说法会表现为假阴性。）见核心项“评分器”，以及代码评分器中两类错误率一条（[@sec-app-report-code-grader]）。
- **O.a.2** 异。整串匹配容忍多余的词（同上）。见核心项“评分器”，以及代码评分器中两类错误率一条（[@sec-app-report-code-grader]）。
- **O.b.1** 异。子串匹配处理“不”“没有”之类的否定（同上，没处理好会表现为假阳性）。见核心项“评分器”，以及代码评分器中两类错误率一条（[@sec-app-report-code-grader]）。
- **O.b.2** 同。子串匹配防止把所有可能的答案都列出来。见代码评分器中平凡 agent 的得分，其中一种是全部输出的 agent（[@sec-app-report-code-grader]）。
- **O.b.3** 同。标准答案复杂到猜不中。见代码评分器中随机回答的平凡 agent 的得分（[@sec-app-report-code-grader]）。
- **O.c.1** 同。评审模型的准确性、自洽、和人的一致都有证据。见评审模型中的两条：相对人工判定的两类错误率，和自身的稳定性（[@sec-app-report-judge]）。
- **O.c.2** 同。评审模型经得起对抗输入与奖励作弊。见评审模型中注入 agent 的得分一条（[@sec-app-report-judge]）。
- **O.d.1** 同。单元测试经人核实。见代码评分器中由人工标注估出的两类错误率（[@sec-app-report-code-grader]），以及编码 agent 中“隐藏测试之外用了哪些评分”一条（[@sec-app-report-coding]）。
- **O.d.2** 无。用覆盖率、圈复杂度（代码有多少条路径）一类客观指标保证测试质量。本书清单没有这类指标，测试的质量由人工标注估出的两类错误率反映（[@sec-app-report-code-grader]）。
- **O.e.1** 无。模糊测试用大量生成的输入做测试，要覆盖边界情况。设计上的漏洞见 [@sec-code-grading-checks]。
- **O.e.2** 无。模糊测试覆盖输入的各种取值、类型与内存布局；同上。
- **O.e.3** 无。模糊测试的输入确实影响输出；同上。
- **O.f.1** 无。端到端测试覆盖被测代码的所有相关部分。
- **O.f.2** 异。端到端测试排除不确定性，结果可重复。（本书把评分器的不确定性当作方差来源，测出并报告。）见方差来源与条件（[@sec-app-report-variance]），以及评审模型中自身的稳定性（[@sec-app-report-judge]）。
- **O.g.1** 异。标准终态包括所有成功的结果。（在本书里，漏掉的成功终态由人工标注估出的假阴性率反映。）见代码评分器中两类错误率一条（[@sec-app-report-code-grader]）。
- **O.g.2** 同。状态检查既看相关的状态，也看不相关的状态。见副作用、部分得分与期末结果中“副作用单独报告”一条（[@sec-app-report-metrics-side-effects]）。另见权限、副作用与人工监督中“预置了哪些资源、改动怎样查出”一条（[@sec-app-report-autonomy]）。
- **O.g.3** 同。状态足够复杂，随机或平凡的改动碰不上。见代码评分器中平凡 agent 的得分（[@sec-app-report-code-grader]），以及评分漏洞、泄漏与污染中完整性检查的发现（[@sec-app-report-integrity]）。
- **O.h.1** 异。任务说明里写明要求的答案格式。（本书不要求报告任务说明是否写明格式，要求写明评分怎样比对答案。）见网页与计算机操作 agent 中“评分读什么”一条（[@sec-app-report-web]），以及数据分析 agent 中结果集的比较规则（[@sec-app-report-data-analysis]）。
- **O.h.2** 同。任务设计得靠猜不能成功。见代码评分器中随机回答的平凡 agent 的得分（[@sec-app-report-code-grader]）。
- **O.i.1** 异。质量指标设计得防止钻空子。（本书要求报告空操作的部分得分。期末指标没有上限时，还要求报告是否读过得分最高的轨迹。）见代码评分器中“部分得分怎样算”一条（[@sec-app-report-code-grader]），以及长时程任务（[@sec-app-report-long-horizon]）。

### 报告 {#sec-app-report-abc-reporting}

- **R.1** 异。基准全部或部分开源。（本书按结论的种类定公开什么。不能公开的写明理由，至少让评审者在保密协议下看到。）见公开与复现（[@sec-app-report-publish]）。
- **R.2** 异。公开评估所用的 harness。（本书要求写明仓库与提交号；声称结果能复现时，要求公开完整配置。）见核心项“harness 与工具”，以及公开与复现（[@sec-app-report-publish]）。
- **R.3** 同。发布时写明防污染的措施，例如私有保留集。见任务集中防污染措施一条，这一块对公开发布过的任务集适用（[@sec-app-report-tasks]）。
- **R.4** 异。写明更新任务的计划。（本书只在基准接近饱和或跟踪前沿能力时，才要求写补新任务的事先界限。）见接近饱和的基准与能力指数（[@sec-app-report-saturation]）。
- **R.5** 同。说明目标能力与构念，以及它们和所测结果的关系。见结论的写法中的两条：一句话写构念，写出四步各依赖的假设与证据（[@sec-app-report-claims]）。
- **R.6** 同。写明评估的对象是模型还是 agent 框架。见核心项“决策与结论”中的测量对象。
- **R.7** 异。写明预防、发现与改正缺陷的步骤。（本书只在两种情况下要求：报告读轨迹的发现，或分数可能来自漏洞、泄漏、污染。）见读轨迹与失败归因中归到任务、评分器、环境的每一条，以及怎样修好的（[@sec-app-report-transcripts]）。另见评分漏洞、泄漏与污染中的更正说明（[@sec-app-report-integrity]）。
- **R.8** 同。定性说明无法消除的缺陷有什么影响。见核心项“适用范围”中分数不覆盖的任务与评分没有检查的东西，以及适用范围与误读（[@sec-app-report-scope]）。
- **R.9** 异。定量说明这些缺陷的影响。（本书只在事后去掉缺陷任务时，要求含与不含两种结果。）见任务集（[@sec-app-report-tasks]）。
- **R.10** 同。报告统计显著性，例如置信区间。见核心项“区间”。
- **R.11** 同。告诉读者有缺陷时怎样读结果。见怎样用这份清单中“未测”的标法，写一句它可能怎样改变结论（[@sec-app-report-checklist-use]），以及适用范围与误读（[@sec-app-report-scope]）。
- **R.12** 异。报告非 AI 的基线，例如人类专家。（本书只在做了人类基线时，要求写明它的条件。）见人工评分与人类基线中讲人类基线的两条（[@sec-app-report-human]）。
- **R.13** 异。报告平凡 agent 的得分。（本书只在用代码评分时要求。）见代码评分器中平凡 agent 的得分（[@sec-app-report-code-grader]）。

43 项中，同 17 项，异 21 项，无 5 项。记作异的 21 项里，有 9 项（T.5、T.8 至 T.10、R.4、R.7、R.9、R.12、R.13）是本书只在某一块适用时才要求的。ABC 写给基准的构建者，每个基准都该有自测、审计、人类基线与平凡 agent 的得分。本书的清单按评估实际用到的东西分块，没做的事标为不适用。

记作无的 5 项，都是对测试类评分器的设计要求：覆盖率一类指标、模糊测试、端到端测试的覆盖。本书在评分器设计里讨论了其中的模糊测试。清单只要求报告评分器经检验的错误率。

反过来，本书清单里有一大部分是 ABC 没有的，因为它也写给用评估做决策的人。这一部分包括决策规则与界值，少量试验能支持的结论，模拟用户、评审模型带来的方差。它还包括花费，副作用与约束指标，以及上线之后的追踪与线上实验。
