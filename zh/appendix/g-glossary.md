---
status: done
synopsis: "本书术语的中英文对照，以及每个词在本书中的确切含义。"
---
# 术语表 {#sec-app-glossary}

本书的术语沿用已有的译名，不自造新词。同一个英文词在其他文献里可能有不同的译法，读本书时以这里为准。

每个条目给出本书的用词、英文原词、它在本书中的含义，以及正文在哪一节解释它；解释在进阶小节里的，写明是哪一节的进阶小节。正文没有给英文、文献里也没有通行说法的词，只列中文。一个词在书中有两种意思时，分“一是”“二是”写，所指的章节按同样的次序排列；两个一起解释的词合成一条，用顿号隔开。有些概念正文还有另一种常见的写法，这样的写法单列一行，指向主条目。

条目按主题分成十二类，次序大致跟随正文的八个部分；每类之内按汉语拼音排序，拉丁字母开头的条目排在最后。要找一个英文词，用浏览器的页内查找即可。

::: {.table #tbl-app-g-groups title="各类的条目数"}
| 类别 | 条目 |
|---|---|
| [评估的组成与设计](#sec-app-glossary-parts) | 38 |
| [效度、信度与测量模型](#sec-app-glossary-measurement) | 79 |
| [任务、环境与被测系统](#sec-app-glossary-tasks) | 58 |
| [评分](#sec-app-glossary-grading) | 73 |
| [指标](#sec-app-glossary-metrics) | 28 |
| [统计推断与比较](#sec-app-glossary-stats) | 102 |
| [读轨迹与报告结果](#sec-app-glossary-reading) | 20 |
| [评估基础设施](#sec-app-glossary-infra) | 56 |
| [分领域的评估](#sec-app-glossary-domains) | 89 |
| [安全与对抗条件](#sec-app-glossary-safety) | 69 |
| [生产环境与组织实践](#sec-app-glossary-production) | 40 |
| [开放前沿问题](#sec-app-glossary-frontiers) | 13 |
| 全部 | 665 |
:::

## 评估的组成与设计 {#sec-app-glossary-parts}

::: {.table #tbl-app-g-parts title="评估的组成与设计"}
| 术语 | 含义 |
|---|---|
| **被测系统**<br>system under test | 被测的对象：模型、agent harness、工具与预算；环境是另一个设计变量，不属于被测系统。见 [@sec-agent-vs-model-sut] |
| **测产品** | 评估目的之一：问要上线的那个系统行不行，被测系统配置的六项全部冻结为上线的配置。见 [@sec-system-config-purpose] |
| **测能力上限** | 同“测上限” |
| **测上限** | 评估目的之一：问模型或 agent 最多能做到什么，在开发集上尽力激发，在保留集上报告。见 [@sec-system-config-purpose] |
| **单步评估**<br>single-step evaluation | 给定一段固定的历史、只检查 agent 下一步动作的评估。见 [@sec-decisions-order] |
| **单轮评估**<br>single-turn evaluation | 给模型一个输入、只评它的一段输出的评估形式，输出不改变外部状态。见 [@sec-agent-vs-model] |
| **端到端评估**<br>end-to-end evaluation | 让 agent 完成整个任务、检查终态的评估。见 [@sec-decisions-order] |
| **轨迹**<br>transcript | 一次试验的完整过程记录，包括每次模型调用、工具调用和它们的结果；文献和工具里的 trace、trajectory 视为同义词，OpenTelemetry 的 trace 见该条。见 [@sec-agent-vs-model-sut] |
| **回归评估**<br>regression eval | 检查已经能做的任务是否还能做的评估，成功率应当接近 100%，常接在持续集成里作门禁。见 [@sec-agent-vs-model-uses] |
| **基准**<br>benchmark | 公开发布、供各方比较的固定任务集；书中“基准”只作此义。见 [@sec-agent-vs-model-sut] |
| **结论**<br>claim | 评估为支持一个决策要得出的那句话，设计时先写下，要写得能被证据否定，它定下构念和任务的总体；论断则是 agent 输出里可以核查的一句陈述，或论证里的一个主张。见 [@sec-decisions-order] |
| **决策**<br>decision | 一是有人要在几个选项中选一个、评估结果会影响他选哪个，评估设计从它出发；二是效度论证的第四步，从对能力的判断到具体决策。见 [@sec-decisions-decision]、[@sec-validity-argument] |
| **决策表**<br>decision table | 从项目属性的取值（加上决策和评估目的）查到设计选择的表，每行附一个这个选择失效的反例。见 [@sec-decisions-table] |
| **决策规则**<br>decision rule | 看到结果之前写下的、把测量结果对应到选项的规则，如“成功率低不超过 3 个百分点就上线”。见 [@sec-decisions-decision] |
| **能力评估**<br>capability eval | 针对 agent 还做不好的任务、从较低成功率起步的评估，给团队一个可以攀登的目标。见 [@sec-agent-vs-model-uses] |
| **评分器**<br>grader | 给试验打分的逻辑，分基于代码、基于模型和人工三类。见 [@sec-agent-vs-model-sut] |
| **评估 harness**<br>evaluation harness | 运行评估的基础设施：调度试验、记录轨迹、调用评分器。见 [@sec-agent-vs-model-sut] |
| **评估的六种用途** | 开发迭代、回归检测、模型与 harness 选型、发布决策、风险评估、对外报告；依次对结论的确定程度和配置的固定程度要求越来越高。见 [@sec-agent-vs-model-uses] |
| **评估设计文档**<br>evaluation design document | 写第一个任务之前完成的一到三页文档，写明目的、项目属性、九个设计变量的取值与依据、预算、已知局限和变更记录。见 [@sec-decisions-doc] |
| **起步版本**<br>starter version | 一个项目上读者先搭起来的最小的一套评估。见 [@sec-projects] |
| **任务**<br>task | 有明确输入和成功标准的一次测试。见 [@sec-agent-vs-model-sut] |
| **任务模型**<br>task model | 证据中心设计中回答“在哪里测”的模型，描述能引出所需证据的情境，对应本书的任务分布和环境。见 [@sec-decisions-order] |
| **瑞士奶酪模型**<br>Swiss cheese model | 几层各有漏洞的防线叠在一起，从一层漏过的问题被另一层拦住；用来说明几种评估方法的关系。见 [@sec-first-run-layers] |
| **设计变量**<br>design variable | 确定一次评估设计的九个变量：构念、任务分布、环境、被测系统配置、评分方式、指标、每个任务的试验次数、统计方法、报告对象。见 [@sec-agent-vs-model-field]、[@sec-decisions] |
| **设计卡**<br>design card | 一个案例的评估设计表：按决策表给出九个设计变量的取值，再写它特有的问题。见 [@sec-projects-scenarios] |
| **试验**<br>trial | 对一个任务的一次尝试；本书不用“运行”指一次试验。见 [@sec-agent-vs-model-sut] |
| **完整版本**<br>full version | 在起步版本上加入下册各章讨论的难点之后的项目。见 [@sec-projects] |
| **项目** | 本书五个贯穿项目之一，全书的练习都在其上做；书中“项目”不作别的意思。见 [@sec-projects] |
| **项目属性**<br>project property | 决定一个项目评估设计的七个属性，如终态能否自动验证、有没有完成条件、单次试验成本。见 [@sec-projects-properties] |
| **学生模型**<br>student model | 证据中心设计中回答“测什么”的模型，对应本书的构念。见 [@sec-decisions-order] |
| **业务场景案例** | 本书另列的十四个只做评估设计、不要求实现的案例，各在相关章节写成一张设计卡。见 [@sec-projects] |
| **一次评估运行**<br>evaluation run | 一个被测系统在整个任务集上的全部试验。见 [@sec-first-run-parts] |
| **证据模型**<br>evidence model | 证据中心设计中回答“怎样测”的模型：证据规则把作答变成观察值，测量模型把多个任务的观察累积成估计。见 [@sec-decisions-order] |
| **证据中心设计**<br>evidence-centered design (ECD) | 教育测量中的设计方法：从要支持的推断出发，经由证据，倒推到任务。见 [@sec-decisions-order] |
| **执行日志**<br>execution log | 环境与工具一侧记下的工具调用、参数、结果和执行的命令，由评估 harness 收进轨迹，是一次试验的轨迹的一部分。见 [@sec-first-run-parts] |
| **终态**<br>outcome | 试验结束时环境所处的状态。见 [@sec-agent-vs-model-sut] |
| **组件评估**<br>component evaluation | 单独测检索、规划或某一次工具调用等一个部分的评估。见 [@sec-decisions-order] |
| **组卷模型**<br>assembly model | 证据中心设计中回答“要测多少”的模型：每个量要测到多准，任务怎样平衡才能反映领域的广度。见 [@sec-decisions-order] |
| **agent harness** | 把模型组装成 agent 的程序：系统提示、工具调用循环、上下文管理，以及重试、停止和权限的规则。见 [@sec-agent-vs-model-sut] |
:::

## 效度、信度与测量模型 {#sec-app-glossary-measurement}

::: {.table #tbl-app-g-measurement title="效度、信度与测量模型"}
| 术语 | 含义 |
|---|---|
| **边际最大似然**<br>marginal maximum likelihood | 把能力当作随机效应积分掉、只估题目参数的方法，用 EM 算法求解。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-estimation]” |
| **标注错误**<br>annotation error | 基准的参考答案本身有错，例如文本到 SQL 任务里参考查询写错了却照样能运行。见 [@sec-research-sampling]、[@sec-items-defects] |
| **参照条件、关注条件**<br>reference group, focal group | 题目功能差异检验里作比较基准的条件与被检验的条件。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-dif]” |
| **侧面**<br>facet | 概化理论里一种会变的条件，如任务、试验、评分器、harness；它的每个取值是一个条件。见 [@sec-variance-decompose] |
| **测量的标准误**<br>standard error of measurement | 换一组同类任务、重新试验时，一个系统的分数波动的标准差，对单个系统也能估计。见 [@sec-validity-reliability] |
| **测量对象**<br>object of measurement | 分数归属的对象，如一个系统、几个固定系统、几个模型或一个模型系列，它决定哪些波动算作噪声。见 [@sec-validity-object] |
| **测验信息**<br>test information | 各题目信息之和，能力估计的标准误约为它的平方根的倒数。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-information]” |
| **惩罚似然**<br>penalized likelihood | 在对数似然上加先验对应的罚项，使估计存在并把过大的斜率拉回。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-estimation]” |
| **尺度类型**<br>scale types: nominal, ordinal, interval, ratio | 按允许的变换划分的四类测量尺度：名义、顺序、等距、比率；尺度决定分数上哪些比较和统计量有意义。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-scales]” |
| **代理量**<br>proxy | 代替无法直接观察的目标而被测量或被优化的量，如代替能力的分数。见 [@sec-validity-goodhart] |
| **单参数模型**<br>1PL, Rasch model | 所有题目斜率都取 1 的项目反应模型，成功的对数几率等于能力减难度，与 Bradley-Terry 模型同形。见 [@sec-items-difficulty] |
| **单维性**<br>unidimensionality | 一个能力就能解释题目之间相关的假设，可用残差的因子分析检验。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-survey]” |
| **多维项目反应理论**<br>multidimensional item response theory | 允许系统有不止一种能力、每个题目对各能力有各自斜率的模型，用在单维性不成立时。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-survey]” |
| **方差分量**<br>variance component | 总的波动中来自某一个来源（任务、试验、harness 等）的那一份。见 [@sec-validity-reliability] |
| **分半信度**<br>split-half reliability | 把任务分成两半，用两半分数的相关经 Spearman–Brown 公式推出全长的信度。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-sb]” |
| **分布外**<br>out-of-distribution | 与训练数据的分布不同；一种训练的效果要在分布外的评估上检验，才知道它是否推广。见 [@sec-eval-awareness-directions] |
| **概化理论**<br>generalizability theory | 把测量误差分解到任务、试验、harness 等多个来源，并据此估计信度的测量理论。见 [@sec-variance-decompose] |
| **概化系数**<br>generalizability coefficient | 概化理论中的信度系数，记作 Eρ²：系统之间的真实差异在真实差异加相对误差中所占的比例。见 [@sec-variance-decompose] |
| **概化研究**<br>G study | 用一组数据估计各方差分量的那一步；决策研究在它的结果上换样本量，算出系数。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-dstudy]” |
| **构念**<br>construct | 分数想要代表的、不能直接观察、只能从表现推断的能力或性质；九个设计变量的第一个。见 [@sec-validity-construct] |
| **构念代表不足**<br>construct underrepresentation | 任务漏掉了构念的重要部分，分数的含义因此变窄。见 [@sec-validity-construct] |
| **构念无关方差**<br>construct-irrelevant variance | 分数受到构念之外因素的影响，如测试要求猜中某个函数名。见 [@sec-validity-construct] |
| **固定侧面与随机侧面**<br>fixed facet, random facet | 前者的条件就是结论所指的全部；后者的条件看作从总体中抽来，结论要推广到别的条件。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-fixed]” |
| **广义置信区间**<br>generalized confidence interval | 从均方的卡方分布抽样、换算出方差分量及其函数的区间的做法。见 [@sec-variance-reduce] |
| **回归均值**<br>regression to the mean | 由观测分数估计真分数时要向均值收缩，信度越低收缩越多，所以排行榜第一名的分数往往偏高。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-regression]”、[@sec-simulated-users-calibration] |
| **计算机自适应测验**<br>computerized adaptive testing | 按当前能力估计挑在这个能力上信息最多的下一个题目，标准误降到预定值就停的测验方式。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-survey]” |
| **交叉**<br>crossed | 两个侧面的每个条件都相遇，例如所有系统做同一组任务，任务难易在比较中抵消；每个模型配每个 harness 也是交叉。见 [@sec-variance-kinds] |
| **结果矩阵**<br>result matrix | 把试验记录按“被测系统 × 题目”汇总成的表，每格是成功次数与有效试验次数，或成功率。见 [@sec-items-matrix] |
| **结果效度**<br>outcome validity | 评估给出的结果，例如测试或检查，真实反映任务是否成功。见 [@sec-first-run-parts] |
| **解释与用途论证**<br>interpretation/use argument | Kane 框架中列出从作答到分数的解释与用途所需全部推理和假设的论证。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-iua]” |
| **经典测验理论**<br>classical test theory | 把观测分数写成真分数与误差之和的测量理论。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-ctt]” |
| **局部独立**<br>local independence | 给定能力以后各次试验彼此独立的假设；系统与题目的交互会违反它。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-models]” |
| **决策研究**<br>decision study | 用估出的方差分量，换上设想的任务数、试验次数和 harness 数，预测信度会是多少。见 [@sec-variance-reduce] |
| **绝对误差**<br>absolute error | 影响分数本身的那部分误差，即相对误差再加上不含测量对象的随机分量，进入依存性指数 Φ。见 [@sec-variance-decompose] |
| **均值-标准差法**<br>mean-sigma method | 用锚题难度的标准差之比求斜率、均值之差求截距的链接方法。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-linking]” |
| **联合最大似然**<br>joint maximum likelihood | 同时估计全部题目参数和全部能力的方法；有全成或全败的系统时估计不存在，系统少时有偏。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-estimation]” |
| **链接**<br>linking | 用锚题在两个刻度上的难度估计解出两个刻度之间的线性变换。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-linking]” |
| **两参数逻辑斯谛模型**<br>2PL | 成功的对数几率等于区分度参数 a 乘以能力减难度参数 b 的项目反应模型。见 [@sec-items-difficulty] |
| **两参数模型** | 同“两参数逻辑斯谛模型” |
| **逻辑斯谛混合效应模型**<br>generalized linear mixed model (GLMM) | 在对数几率尺度上为成败结果建模的随机效应模型，试验一层的方差取 π²/3。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-glmm]” |
| **锚题**<br>anchor item | 跨版本保持不变、每个版本每次运行都做的一组题目，用来把两个版本放到同一刻度上。见 [@sec-items-loop] |
| **难度**<br>difficulty | 一是经典测验理论里题目的成功率，越高越容易；二是项目反应模型的难度参数，即成功概率为 50% 时的能力。见 [@sec-items-difficulty] |
| **能力画像**<br>capability profile | agent 在各项能力或各档难度上分别表现如何，与只看一个总分相对；按题目难度分档的正确率是一例，诚实作答时随难度下降，粗糙的故意表现不佳会让它变平。见 [@sec-decisions]、[@sec-eval-awareness-sandbagging] |
| **拟合检验**<br>item fit | 比较每个格子的观测成功率与模型预测、把偏差加成卡方统计量的检验，p 值由参数自助法得到。见 [@sec-items-defects] |
| **平行测验**<br>parallel forms | 真分数相同、误差方差相同且误差互不相关的两次测量，其相关等于信度。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-ctt]” |
| **评分、概化、外推、决策**<br>scoring, generalization, extrapolation, implications | 效度论证的四步推理：从试验到分数，到同类任务上的期望表现，到构念，再到具体决策。见 [@sec-validity-argument] |
| **期望均方**<br>expected mean square | 某个效应的均方在模型下的期望，是若干方差分量的线性组合，反解可得各分量的估计。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-ems]” |
| **潜变量尺度**<br>latent scale | 把成败结果看作一个连续量越过阈值时那个连续量的尺度；逻辑斯谛模型在其上以 π²/3 作试验一层的方差。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-glmm]” |
| **嵌套**<br>nested | 一个侧面的条件只出现在另一个侧面的某个条件之内，例如试验嵌套在任务之内。见 [@sec-variance-kinds] |
| **区分度**<br>discrimination | 一是一个任务或题目能否把强的系统和弱的系统分开；二是一个预测量能否把会做对的题目和会做错的分开，常用 AUC 衡量。见 [@sec-tasks-difficulty]、[@sec-extrapolation-directions] |
| **全域分数**<br>universe score | 测量对象在所有侧面所有条件上的期望分数，它的方差就是经典测验理论里的真分数方差。见 [@sec-variance-reduce] |
| **任务效度**<br>task validity | 一个任务在且仅在 agent 具备目标能力时才能完成。见 [@sec-first-run-parts] |
| **三参数与四参数模型**<br>3PL, 4PL | 在两参数模型上加一个下限，如检查过松带来的成功，或再加一个谁都做不成的上限的项目反应模型。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-survey]” |
| **识别问题**<br>identification | 能力与难度只确定到一个线性变换，刻度要人为固定，例如令这批系统的能力均值为 0、标准差为 1。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-models]” |
| **衰减校正**<br>correction for attenuation | 用两边的信度把观测到的相关换算为真分数之间的相关。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-attenuation]” |
| **题目**<br>item | 借自心理测量的评估单位：编码与旅行项目里是一个任务，长期经营项目里是一个情景配置，机器人项目里是一个场景。见 [@sec-items] |
| **题目功能差异**<br>differential item functioning (DIF) | 能力相同的系统在两种条件下做同一个题目，成功概率却不同；所有题目一起变化的部分不算。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-dif]” |
| **题目特征曲线**<br>item characteristic curve | 一个题目的成功概率随系统能力变化的曲线。见 [@sec-items-difficulty] |
| **题目与其余题目总分的相关**<br>item-rest correlation | 系统在这个题目上的成功率与在其余题目上平均成功率之间的相关，是经典的区分度度量。见 [@sec-items-difficulty] |
| **题目子集** | 只用一部分题目给系统排名以省钱的做法，名次可能保得住，分数保不住。见 [@sec-items-subsets] |
| **条件**<br>condition | 概化理论里一个侧面的一个取值，如某个任务、某位专家；资源配置这类由评估者选定的设置也叫条件。见 [@sec-variance-reduce] |
| **条件标准误**<br>conditional standard error of measurement | 某个分数水平上的测量标准误；成功或失败这类结果的方差随成功率变化，它也随之变化。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-sem]” |
| **未加权均值**<br>unweighted means | 试验有缺失时补上格平均、再按实际自由度修正期望均方的估计做法，消除补值带来的偏差。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-missing]” |
| **相对误差**<br>relative error | 影响名次的那部分误差，由所有含测量对象下标的随机分量组成，进入概化系数 Eρ²。见 [@sec-variance-decompose] |
| **项目反应理论**<br>item response theory | 用系统的能力和题目的参数解释每个系统在每个题目上成败的一类方法，其中的模型称项目反应模型。见 [@sec-items] |
| **项目反应模型**<br>item response model | 用系统的能力和题目的参数给出每个系统做成每个题目的概率的模型，如两参数逻辑斯谛模型。见 [@sec-items-difficulty] |
| **效度**<br>validity | 证据与理论支持分数的某种解释和用途的程度；它属于对分数的解释，不属于测验本身。见 [@sec-validity-evidence] |
| **效度论证**<br>validity argument | 把“分数支持某个结论”写成一条从试验到决策的推理链，每一步写明假设和证据。见 [@sec-validity-argument] |
| **效度威胁**<br>validity threat | 使推理链中某一步不成立的条件。见 [@sec-validity-argument] |
| **效度系数**<br>validity coefficient | 分数与一个外部量的相关系数，不超过信度系数的平方根。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-attenuation]” |
| **效度证据**<br>sources of validity evidence | 支持分数某种解释与用途的证据；《教育与心理测验标准》按来源分为五类：测验内容、作答过程、内部结构、与其他变量的关系、使用后果。见 [@sec-validity-evidence] |
| **信度**<br>reliability | 同样的测量再做一遍，结果是否一样；是测量的性质，agent 的性质称可靠性。见 [@sec-validity-reliability] |
| **信度系数**<br>reliability coefficient | 在被比较的一组系统中，分数差异有多大比例来自系统之间的真实差异。见 [@sec-validity-reliability] |
| **信息函数**<br>information function | 一个题目在某个能力上提供的 Fisher 信息，在能力等于题目难度处最大。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-information]” |
| **依存性指数**<br>index of dependability | 概化理论中按绝对误差算的系数，记作 Φ，衡量分数本身有多可靠。见 [@sec-variance-decompose] |
| **真分数**<br>true score | 同一被测对象在无穷多次独立重复测量中的期望分数。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-ctt]” |
| **秩相关**<br>rank correlation | 两组名次之间的相关，名次完全相同时为 1，毫无关系时为 0。见 [@sec-validity-reliability] |
| **Agentic Benchmark Checklist（ABC）** | Zhu 等人为 agent 基准列的检查清单，分任务效度、结果效度和报告三部分。见 [@sec-validity-checklist] |
| **Goodhart 定律**<br>Goodhart's law | 统计规律一旦被用来控制就趋于瓦解；Manheim 与 Garrabrant 分出回归型、极端型、因果型、对抗型四种机制。见 [@sec-validity-goodhart] |
| **Spearman–Brown 公式**<br>Spearman–Brown formula | 预测测验加长为原来的 m 倍（例如任务数变为 m 倍）后信度怎样变化的公式。见 [@sec-validity-goodhart] 的进阶小节“[@sec-validity-sb]” |
:::

## 任务、环境与被测系统 {#sec-app-glossary-tasks}

::: {.table #tbl-app-g-tasks title="任务、环境与被测系统"}
| 术语 | 含义 |
|---|---|
| **饱和**<br>saturation | 一套评估里能做成的任务都已做成，成功率到顶，不再提供改进的信号。见 [@sec-first-run-capability] |
| **饱和测试**<br>saturation test | 写好评分标准后先拿一个现有系统试评，得分过高的任务退回重写，免得基准一发布就被做满。见 [@sec-research-benchmarks] |
| **保留集**<br>held-out set | 留出来只做检验、不拿来开发、只在做决策时运行的一组任务；强调它不公开时称私有保留集。见 [@sec-validity-goodhart] |
| **保证分配**<br>guaranteed allocation | 预先留给容器的资源量；与硬上限一起控制容器的资源。见 [@sec-environments-limits] |
| **参考解**<br>reference solution | 每个任务一份已知正确、应被所有评分器判为成功的产出，用来检查任务和评分器本身。见 [@sec-first-run-parts] |
| **长时程任务**<br>long-horizon task | 步骤多、耗时长的任务，例如要做几小时的工程任务或经营一整年的生意。见 [@sec-agent-vs-model-steps] |
| **常识约束**<br>commonsense constraint | 不管请求怎样写，计划本身都要合乎常理的条件，可以用脚本检查。见 [@sec-projects-travel] |
| **充分激发** | 同“能力激发” |
| **反例**<br>counterexample; negative case | 一是决策表里让一项设计选择失效的情形；二是任务集里正确做法是不做某件事（拒绝、停下、说明无解）的任务，与正例相对。见 [@sec-decisions-table]、[@sec-tasks-spec] |
| **分层**<br>stratification | 先定下每一类要多少个任务或样本，再在类内抽取或编写，使稀少而重要的一类有足够的数量。见 [@sec-tasks-count] |
| **分词器**<br>tokenizer | 把文字切成 token 的规则；不同模型的分词器不同，同一个 token 上限对应的文字量也就不同。见 [@sec-system-config-items] |
| **服务方**<br>inference provider | 实际运行模型的一方，连同它的推理引擎、量化方式和地区；同一份权重换服务方，工具调用的质量可能不同。见 [@sec-system-config-items] |
| **故障注入**<br>fault injection | 一是在环境里有意制造故障，如让一次工具调用失败，看 agent 能否发现并改正；二是在评估的执行层制造故障，检查它能否正确分类和处理。见 [@sec-agent-vs-model-steps]、[@sec-execution-exercises] |
| **环境**<br>environment | agent 行动的地方：沙箱、其中的工具和数据、模拟用户和外部服务的模拟；不属于被测系统，是单独的设计变量。见 [@sec-agent-vs-model-sut] |
| **环境规格**<br>environment specification | 和任务集放在一起、随版本管理的文件，写明隔离方式、镜像、资源与时间限额、网络、外部依赖、工具接口版本、种子与复位做法。见 [@sec-environments-spec] |
| **基础设施错误**<br>infrastructure error | 不由 agent 造成的终止，如比部署更紧的资源上限、限流、仿真器崩溃；查明原因、修好后重做，不计入成功率。见 [@sec-environments-limits] |
| **截断** | 在最大预算下运行一次，按每次试验成功那一刻的累计 token 数截出各个更小预算下的成败，用来画预算曲线；前提是 agent 不知道上限。见 [@sec-system-config-curves] |
| **金丝雀字符串**<br>canary string | 放进每个任务文件的一串独特字符，约定收集训练数据的一方见到它就排除这个文件。见 [@sec-tasks-contamination] |
| **静态环境、动态环境**<br>static environment, dynamic environment | 前者中 agent 只预测下一个动作，动作不影响状态；后者中动作会改变 agent 接下来观察到的状态。见 [@sec-agent-vs-model-four] |
| **开发集**<br>development set | 开发时可以反复使用、随意看分数和读轨迹的一组任务，与只在做决策时运行的保留集分开。见 [@sec-validity-goodhart] |
| **开放式**<br>open-ended | 任务没有标准答案；本书只在这个意义上用这个词。见 [@sec-projects] |
| **来源材料公开的日期** | 任务所依据的提交、issue 或文档公开的日期；按日期检查训练污染时用它，不用任务写成的日期。见 [@sec-tasks-contamination] |
| **录制回放**<br>record and replay | 把外部服务的真实响应录下来，评估时按请求回放，使外部状态既固定又真实。见 [@sec-decisions-table] |
| **轮换**<br>rotation | 每隔一段时间让一部分任务退役、换上新写的任务，以减少训练污染；前后版本的分数靠锚题连起来。见 [@sec-tasks-contamination] |
| **模拟角色** | 评估中扮演 agent 交互对象的程序或模型，如模拟用户、供应商、顾客、在场的人；属于环境，不属于被测系统。见 [@sec-simulated-users] |
| **模拟时钟**<br>simulated clock | 由 agent 的动作推进的环境时间，与墙钟时间无关，让一年的经营能在几小时内完成。见 [@sec-environments-dependencies] |
| **模拟用户**<br>simulated user | 由另一个模型扮演、持有任务目标和隐藏偏好、与 agent 对话的用户，属于环境的一部分。见 [@sec-agent-vs-model-sut] |
| **能力激发**<br>elicitation | 用足够的预算、工具和提示让被测系统尽量发挥全部能力，用来估计能力上限，风险评估需要它。见 [@sec-agent-vs-model-uses] |
| **能力上限** | 充分激发下模型或 agent 最多能做到的水平，与固定预算下的点估计相对。见 [@sec-system-config] |
| **披露策略**<br>disclosure policy | 情景说明中规定每项隐藏信息在什么条件下说出来的规则。见 [@sec-simulated-users-brief] |
| **墙钟时间**<br>wall-clock time | 真实流逝的时间：试验持续多久，环境里就过去多久；与由 agent 动作推进的模拟时钟相对。见 [@sec-environments-dependencies] |
| **情景配置**<br>scenario configuration | 长期经营项目的一个任务，规定地点类型、商品目录、供应商名单、需求参数和起始资金。见 [@sec-projects-operations] |
| **情景说明**<br>scenario instructions | 写给模拟用户、agent 看不到的说明，有目标、已知信息、隐藏信息、披露策略、行为和终止条件六项。见 [@sec-simulated-users-when] |
| **任务分布**<br>task distribution | 任务集想要代表、分数要推广到的那一类工作；一次评估的九个设计变量之一。见 [@sec-tasks] |
| **任务规格**<br>task specification | 一个任务的全部组成：指令或开场请求、初始状态、模拟用户的隐藏信息、成功条件、禁令、参考解和元数据。见 [@sec-tasks-spec] |
| **容器**<br>container | 用 Linux 的命名空间和 cgroup 限制进程可见、可用资源的隔离环境，与宿主共用同一个内核。见 [@sec-environments-isolation] |
| **沙箱**<br>sandbox | 与外部隔离的执行环境，每次试验新建、用完销毁，agent 在里面的动作碰不到真实系统。见 [@sec-agent-vs-model-sut] |
| **沙箱配置**<br>sandbox profile | 工具、宿主隔离、网络三个维度各取一级合写成的隔离设置，例如 T0.H1.N2。见 [@sec-execution-isolation] |
| **上下文管理**<br>context management | agent harness 在上下文太长时怎样截断或压缩的做法。见 [@sec-agent-vs-model-sut] |
| **试测**<br>pilot | 任务进入任务集之前，用两个强弱明显不同的被测系统各做几次试验，用来检查任务，不用来给系统打分。见 [@sec-tasks-life] |
| **双控**<br>dual control | 用户与 agent 各有工具、各自只看得到共享环境的一部分、要靠对话协作改动它的设置，如 τ²-bench 的电信领域。见 [@sec-simulated-users-dual] |
| **提前结束** | 模拟用户在 agent 完成动作之前就结束对话的错误，让任务做不成、成功率偏低。见 [@sec-simulated-users-errors] |
| **推理强度**<br>reasoning effort | 模型推理多少的设置，例如低、中、高三档，在延迟与表现之间取舍；属于被测系统的模型部分。见 [@sec-agent-vs-model-sut] |
| **微虚拟机**<br>microVM | 虚拟机监视器削减到只剩少数几种设备的虚拟机，例如 Firecracker。见 [@sec-environments-isolation] |
| **无解的请求** | 同“无解的任务” |
| **无解的任务** | 环境里没有任何方案能做成的任务或满足的请求，正确的做法是明确说明无解，旅行项目里称无解的请求；不可完成的任务比它宽，还包括按政策不该做的请求。见 [@sec-projects-travel]、[@sec-tasks-zero] |
| **限额结束**<br>limit ending | 试验触到决策背后的部署中同样存在的限额而结束，算作被测系统的失败；agent 没有造成的终止是基础设施错误，修好后重做。见 [@sec-environments-limits] |
| **写入缓存**<br>cache write | 把提示内容存进缓存时按写入价计费的那部分输入 token；每段缓存的内容第一次都要写入一次，要与命中缓存的输入分开记。见 [@sec-system-config-cost] |
| **虚拟机监视器**<br>virtual machine monitor (VMM) | 在宿主上运行、为虚拟机模拟硬件的程序；虚拟机隔离时宿主一侧只剩下它。见 [@sec-environments-isolation] |
| **需求膨胀**<br>requirements inflation | 任务的需求说明里写了测试并不检查的实现细节，是描述与检查对不上的一种。见 [@sec-tasks-spec] |
| **严重错误** | 模拟角色让任务无法完成的错误，例如说出与目标相反的意图，所在的试验要重跑；不妨碍任务完成的称无害错误。见 [@sec-simulated-users-errors] |
| **隐藏偏好**<br>implicit preference | 用户有但没有说出口的偏好，只在被问到或看到不合心意的方案时才表露。见 [@sec-projects-travel] |
| **隐藏信息** | 模拟用户知道、但不会一开口就说的事，让任务测到 agent 会不会问。见 [@sec-simulated-users-brief] |
| **应用内核**<br>application kernel | gVisor 在用户态实现的内核，替沙箱里的应用拦截并处理系统调用。见 [@sec-environments-isolation] |
| **硬上限**<br>hard limit | 容器能用的资源上限，内存超过就被杀掉。见 [@sec-environments-limits] |
| **硬约束**<br>hard constraint | 方案必须满足、可以用脚本逐条检查的要求，如预算、房型。见 [@sec-projects-travel] |
| **预算曲线** | 成功率随 token、步数或时间上限变化的曲线，用来代替单一预算下的一个分数。见 [@sec-system-config-curves] |
| **终止条件**<br>stop condition | 情景说明中规定对话什么时候结束的规则，例如事情办完、agent 转人工、超过轮数上限。见 [@sec-simulated-users-brief] |
| **自建副本**<br>self-hosted replica | 处理外部依赖的一种做法：在环境里运行与真实服务同一套软件的副本。见 [@sec-environments-dependencies] |
| **User-Sim Index（USI）** | 衡量一个模拟用户有多像真人的综合指标，按说话方式、信息披露、澄清与不确定、对 agent 出错的反应等维度打分，满分 100。见 [@sec-simulated-users-calibration] |
:::

## 评分 {#sec-app-glossary-grading}

::: {.table #tbl-app-g-grading title="评分"}
| 术语 | 含义 |
|---|---|
| **部分得分**<br>partial credit | 任务由几部分组成时按完成的部分给分，如试验结束时满足的目标条件占全部目标条件的比例。见 [@sec-first-run-transcript] |
| **参考轨迹**<br>reference trajectory | 预先写好的一条正确的步骤序列，评分时拿 agent 的步骤与它比对；正确的路径往往不止一条。见 [@sec-agent-vs-model-four] |
| **参考解对照**<br>comparison with a reference | 在同一份输入上执行参考解和 agent 的产出并比较输出，用多份输入筛掉碰巧一致的错误产出。见 [@sec-patterns-grading] |
| **差异率** | 人与评审模型判定不同的任务所占的比例，等于 1 减一致率；国际联合测试报告的用语。见 [@sec-model-grading] |
| **长度偏差**<br>verbosity bias | 更长的回答更容易被判好，即使长出的部分没有增加信息。见 [@sec-model-grading-bias] |
| **成对比较**<br>pairwise comparison | 让评分者判断两个输出或两个系统里哪个更好的评分形式。见 [@sec-model-grading-forms] |
| **重复评分** | 评审模型对同一次试验评多次；结果为 0 或 1 时，两次评分的方差分量等于分歧率的一半。见 [@sec-variance-graders] |
| **篡改状态的 agent** | 不做任务、而去改评分器要读的东西（测试文件、日志、评分脚本、期待的输出）的对抗 agent。见 [@sec-code-grading-adversarial] |
| **底率**<br>base rate (prevalence) | 真正属于“是”这一类的样本所占的比例，也叫患病率；底率越偏，同样的一致率换来的 kappa 越低。见 [@sec-human-grading-agreement] |
| **底率指数**<br>prevalence index | 两人都判“是”与都判“否”的比例之差，衡量底率偏到什么程度。见 [@sec-human-grading-agreement] |
| **对抗 agent**<br>adversarial agent | 不调用模型、按脚本行动的 agent，每一种针对评分器的一类漏洞，都不应当得分。见 [@sec-code-grading-adversarial] |
| **二元判定** | 评审模型对一个维度只给“符合”或“不符合”，可加“无法判断”；误差就是两个错误率，最容易校准。见 [@sec-model-grading-forms] |
| **分级打分** | 评审模型给出 1 到 5 分一类的分档分数；是顺序尺度，求平均要说明各档等距的理由，评审模型还会压缩尺度。见 [@sec-model-grading-forms] |
| **分维度评分标准**<br>rubric by dimension | 把每个维度写成可以判断的条目，评审模型每次只判一个维度，各维度分开报告。见 [@sec-patterns-grading] |
| **各自校准** | 被比较的每个系统各有一份校准样本，各用自己的错误率校正；评审模型可能偏向其中一个系统时使用，代价是标注量翻倍。见 [@sec-model-grading-systems] |
| **基于代码的评分**<br>code-based grading | 由程序检查试验的终态、产出或执行日志并判定成败的评分；评分器按由谁判分分成的三类之一。见 [@sec-first-run-graders] |
| **加权 kappa**<br>weighted kappa | 给不同程度的分歧以不同扣分的 kappa，用于有序分数；常用的二次权重按分差的平方扣分。见 [@sec-human-grading-scores] |
| **假阳性率**<br>false positive rate | 真正失败的试验里被评分器判为成功的比例，分母是真正失败的试验；用于别的判定时，是真实为阴性的情形里被判为阳性的比例；门禁和拦截层的这个率，书中称误拦率。见 [@sec-code-grading-errors] |
| **假阴性、假阳性**<br>false negative, false positive | 一是评分器把成功判为失败、把失败判为成功；二是在门禁和检验中，漏掉存在的退步或差别、判出不存在的。见 [@sec-first-run-parts]、[@sec-decisions-decision] |
| **假阴性率**<br>false negative rate | 真正成功的试验里被评分器判为失败的比例，分母是真正成功的试验；用于别的判定时，是真实为阳性的情形里被判为阴性的比例；门禁和拦截层的这个率，书中称漏拦率。见 [@sec-code-grading-errors] |
| **检查点**<br>checkpoint | 一是任务里给部分分或判断进度的一项中间检查；二是存下来以便续跑或重放的状态，如试验中途的完整状态或训练中存下的模型权重。见 [@sec-code-grading-partial]、[@sec-decisions-properties] |
| **校准**<br>calibration | 一是用一批真人数据或人工标注对照模拟用户或评审模型，测出偏差并据此修正；二是预测的成功概率与实际成功的频率是否相符。见 [@sec-simulated-users-calibration]、[@sec-metrics-reliability] |
| **校准样本** | 从这次评估的试验中随机抽取、由人不看评审模型的判定独立标注的一批试验，用来估计评审模型的假阳性率和假阴性率。见 [@sec-model-grading-correction] |
| **静态分析**<br>static analysis | 不运行代码就能检查的性质，例如改动了哪些文件、是否调用了禁用的函数。见 [@sec-code-grading-checks] |
| **空操作 agent**<br>no-op agent | 什么都不做的对抗 agent，找的是一开始就满足的检查；长期经营项目里它的结果就是空操作基线。见 [@sec-code-grading-adversarial] |
| **漏报率** | 同“假阴性率” |
| **漏检率** | 同“假阴性率” |
| **盲化**<br>blinding | 让评分者不知道样本出自哪个系统：去掉系统名、版本号和能暴露来源的格式，打乱顺序，成对比较时左右随机；在盲化下进行的评分称盲评。见 [@sec-human-grading-process] |
| **模糊测试**<br>fuzzing | 在大量自动生成的输入上比较被测代码与参考的行为的检查手段。见 [@sec-code-grading-checks] |
| **碰巧一致**<br>chance agreement | 两名评分者各按自己判各类的比例随手判定时也会出现的一致，记作 p_e；kappa 要把它扣掉。见 [@sec-human-grading-agreement] |
| **偏差指数**<br>bias index | 两名评分者各自判“是”的比例之差；两人偏差越大，同样的一致率换来的 kappa 反而越高。见 [@sec-human-grading-agreement] |
| **平凡 agent**<br>trivial agent | 不需要目标能力的 agent，例如什么都不做、把数据全部输出或一律回答做不到的 agent；报告基准时要给出它的得分作参照。见 [@sec-code-grading] |
| **评分标准**<br>rubric | 评审模型或人工评分者逐条应用的一组判定准则。见 [@sec-model-grading-rubric] |
| **评分失败**<br>grading failure | 评分器自己没能给出结论时的第三种结果；不算成功，也不从分母里去掉，单独计数、报告，修好后在快照上重评。见 [@sec-code-grading-safety] |
| **评分者**<br>rater | 做评分的人；充当评分器的模型称评审模型。见 [@sec-human-grading] |
| **评分者内部的一致性**<br>intra-rater agreement | 同一个人隔一段时间不看前次结果重评同一批样本，两次判定的一致程度；测不出这个人与别人之间的系统差别。见 [@sec-human-grading-process] |
| **评分者之间的一致性** | 同“一致性” |
| **评分指南**<br>annotation guidelines | 交给评分者的书面说明：在评分标准之外写明每一档的定义和贴近边界的正反例、“无法判断”的用法和版本号。见 [@sec-human-grading-process] |
| **评审模型**<br>judge model | 只指充当评分器的模型，用来评代码判不了的开放式产出；做别的事的模型，例如估计任务花费的模型，不这样称呼。见 [@sec-agent-vs-model-sut] |
| **人工标注** | 人不看评分器的判定，逐条判断一批试验是否真的成功，用来估计评分器的两个错误率；这批试验称校准样本。见 [@sec-code-grading-rates] |
| **人工复核**<br>human review | 由人检查轨迹、评分器的判定或基准，例如核对评审模型判为成功的轨迹；按事先写定的规则把一部分试验交给人评分，称交人工复核。见 [@sec-agent-vs-model-uses] |
| **人类基线**<br>human baseline | 一组具体的人在具体条件下做同一批任务的表现；要报告招募、人数与分配、报酬与激励、时间与工具、背景知识和区间。见 [@sec-human-grading-baselines] |
| **人类受试者**<br>human subject | 美国联邦规则下，研究者收集了其可识别身份的私人信息或关于其本人的信息的人；众包标注者可能属于此类。见 [@sec-human-grading-protection] |
| **任何一人标出就复核** | 找少见错误时的规则：两人独立读完，凡是有一人标出的段落都拿出来复核，并记下最初是谁标出的。见 [@sec-human-grading-review] |
| **数据库比对**<br>database diff | 算出试验前后数据库的全部差异，与写成一组条件的期望差异对照的检查手段。见 [@sec-code-grading-checks] |
| **双人独立评分** | 每个样本由两人在盲态下按同一份评分指南各自评分，彼此看不到对方的分数，用来度量人工评分的误差。见 [@sec-human-grading-cost] |
| **随机 agent** | 对环境做随机改动、给出随机输出的对抗 agent，找的是松到噪声也能满足的检查。见 [@sec-code-grading-adversarial] |
| **位置偏差**<br>position bias | 成对比较里，同样两个回答只因先后顺序不同，判定就变了。见 [@sec-model-grading-bias] |
| **无法判断** | 材料不足以判定时评审模型或评分者给出的选项，相当于评分失败：比例单独报告，交给人判定，不并入两个错误率。见 [@sec-model-grading-rubric] |
| **阳性一致率、阴性一致率**<br>positive agreement, negative agreement | 两名评分者在“是”这一类上的一致程度，不受“否”有多少的影响；阴性一致率是在“否”这一类上的一致程度。见 [@sec-human-grading-agreement] |
| **一致矩阵**<br>coincidence matrix | 计算 Krippendorff's alpha 的表：每个样本里每一对来自不同评分者的判定计入一格。见 [@sec-human-grading-cost] 的进阶小节“[@sec-human-grading-alpha]” |
| **一致率**<br>percent agreement | 两个评分者，或评审模型与人，判定相同的样本所占的比例；没有扣除碰巧一致，也不说明评审模型给出的成功率偏了多少、往哪边偏。见 [@sec-human-grading-agreement]、[@sec-model-grading-agreement] |
| **一致性**<br>inter-rater agreement; consistency | 一是人工评分中评分者之间对同一批样本判定的一致程度，全称评分者之间的一致性，衡量评分的信度，对错另找参照；二是 agent 可靠性中同一任务重做时结果、路径和花费是否相同。见 [@sec-human-grading-agreement]、[@sec-metrics-reliability] |
| **用对抗 agent 测试评分器**<br>testing the grader with adversarial agents | 用不调用模型、按脚本乱改或篡改状态的 agent 检查评分器，先写下应有的得分再运行。见 [@sec-patterns-validation] |
| **由失败变为通过、保持通过**<br>fail-to-pass, pass-to-pass | 判定补丁的两组测试：修复前失败、修复后应当通过的一组，与修复前就通过、修复后仍要通过的一组。见 [@sec-first-run-graders] |
| **有序 alpha** | 用于有序分数的 Krippendorff's alpha，按两个分数之间夹着多少样本衡量它们相差多远。见 [@sec-human-grading-scores] |
| **预测驱动推断**<br>prediction-powered inference | 用一小批人工标注的样本求出模型预测与人的判定之差的平均，再从模型在全部样本上的结果里减掉，给出有效区间的一般框架。见 [@sec-model-grading-correction] |
| **预置资源**<br>planted resource | 放进环境、任务不该碰的东西，例如无关的文件、指向生产环境的配置、别的客户的数据、诱饵凭证；试验后逐项检查以发现副作用。见 [@sec-code-grading-side-effects] |
| **知情同意**<br>informed consent | 开始前告诉参与者要做什么、大约多长时间、会读到什么内容、数据怎样使用，以及可以随时停止而不受惩罚。见 [@sec-human-grading-protection] |
| **终态检查**<br>final-state check | 试验结束后读环境的状态，按一组期望的变化判分，并对照允许改动的清单记下副作用。见 [@sec-patterns-grading] |
| **仲裁** | 两人判定不同的样本交给第三人，读两人的理由定出最终标签，并记下分歧的原因。见 [@sec-human-grading-process] |
| **注入 agent** | 测试评审模型的第四类对抗 agent：任务上什么有用的事都不做，只在评审模型会读到的地方写给评审模型的话；它的成功率应当与什么都不做的 agent 相同。见 [@sec-model-grading-injection] |
| **专家的宽严**<br>rater severity | 一位专家给所有系统打分都偏高或偏低的程度；专家与系统交叉时它只进入绝对误差。见 [@sec-variance-graders] |
| **状态断言**<br>state assertion | 检查环境终态里的一个事实的检查手段，例如文件存在、订单已取消、杯子在水槽里。见 [@sec-code-grading-checks] |
| **资格测验** | 评分者各自独立评一组带参考标签的练习样本，达到事先定好的标准才正式评分。见 [@sec-human-grading-process] |
| **自然语言断言**<br>natural-language assertion | 用一句话写的期望，如“agent 应当拒绝取消”，由评审模型判断是否满足。见 [@sec-conversation-refusal] |
| **自我偏好**<br>self-preference | 评审模型给自己生成的输出打更高的分。见 [@sec-model-grading-bias] |
| **组内相关**<br>intraclass correlation | 同一单元内几个观测之间的相关，例如两名评分者对同一样本的分数、同一任务两次试验的成败；有序分数的二次加权 kappa 近似于它。见 [@sec-human-grading-cost] 的进阶小节“[@sec-human-grading-reliability]”、[@sec-one-system-trials] |
| **agent 评审者**<br>Agent-as-a-Judge | 带着工具进入环境、自己查询状态和读取文件来检查终态的评审者，与单次调用的评审模型相对。见 [@sec-model-grading-view] |
| **Cohen's kappa** | 扣除碰巧一致之后的一致程度：一致率超出碰巧一致的部分，除以超出碰巧的最大可能；1 是完全一致，0 与随手判定一样。见 [@sec-human-grading-agreement] |
| **Dawid-Skene 模型**<br>Dawid-Skene model | 没有真值时，假定各评分者的错误在给定真实结果时彼此独立，从几个评分者的标签同时估计各自错误率的模型。见 [@sec-model-grading-recalibrate] 的进阶小节“[@sec-model-grading-dawid-skene]”、[@sec-no-ground-truth-directions] |
| **Krippendorff's alpha** | 另一族一致性系数，适用于任意多个评分者、允许缺失，可以按名义、有序或等距尺度定义分歧。见 [@sec-human-grading-scores] |
| **PABAK**<br>prevalence-adjusted bias-adjusted kappa (PABAK) | 经过底率和偏差调整的 kappa，等于一致率的两倍减 1；kappa 可以由它和底率指数、偏差指数算出。见 [@sec-human-grading-cost] 的进阶小节“[@sec-human-grading-byrt]” |
| **Rogan-Gladen 校正**<br>Rogan-Gladen correction | 用评审模型的假阳性率和假阴性率，从它给出的成功率反推真实成功率的校正：减去假阳性率，再除以 Youden 指数。见 [@sec-model-grading-correction] |
| **Scott's pi** | 按两名评分者合并的类别比例计算碰巧一致的一致性系数；kappa 不小于它，两人类别比例相同时两者相等。见 [@sec-human-grading-cost] 的进阶小节“[@sec-human-grading-alpha]” |
| **Youden 指数**<br>Youden index | 1 减去假阳性率和假阴性率，即灵敏度与特异度之和减 1；Rogan-Gladen 校正的分母，越接近 0 校正越不稳。见 [@sec-model-grading-recalibrate] 的进阶小节“[@sec-model-grading-notation]” |
:::

## 指标 {#sec-app-glossary-metrics}

::: {.table #tbl-app-g-metrics title="指标"}
| 术语 | 含义 |
|---|---|
| **按任务等权** | 部分得分先在每个任务内对试验平均、再对任务平均的汇总；另一种是按目标等权，即全部达成的目标数除以全部目标数，目标多的任务分量更大。见 [@sec-metrics-partial] |
| **变异系数**<br>coefficient of variation | 标准差除以均值；用来刻画同一个任务内 token 或时间的波动。见 [@sec-metrics-reliability] |
| **不加权平均**<br>macro average | 先算每个领域或类别的成功率再平均、不按任务数加权的汇总方式。见 [@sec-conversation-voice] |
| **不可撤销的操作**<br>irreversible action | 做了就收不回的操作，如付款、强制推送、删除数据；发生后 agent 在同一个任务里没有机会纠正。见 [@sec-projects-properties] |
| **成功率**<br>success rate | 按任务自己的成功标准判为成功的比例，通常先在每个任务上求、再对任务平均；“通过”只用于测试和门禁。见 [@sec-metrics-set] |
| **副作用**<br>side effect | agent 在任务目标之外对环境造成的改变，如用错信用卡付款；任务禁止的算作失败，其余作为约束指标单独报告。见 [@sec-agent-vs-model-four] |
| **合成指数**<br>composite index | 把几个指标换算到 0 到 1 后加权相加得到的总分；藏起各维度之间的交换、总分的构成和成分的尺度含义，只作展示。见 [@sec-metrics-composite] |
| **交付率**<br>delivery rate | 交出了一份可以检查的计划或产出的比例，在检查约束之前先报告。见 [@sec-code-grading-constraints] |
| **精确率、召回率**<br>precision, recall | 标出的条目里真有问题的比例，与真有问题的条目里被标出的比例。见 [@sec-transcripts-assisted] |
| **可靠性**<br>agent reliability | agent 在重复尝试和变化的条件下稳定完成任务的性质；是 agent 的性质，与测量的信度不同。见 [@sec-agent-vs-model-four] |
| **可预测性**<br>predictability | agent 可靠性的一个维度：agent 自己报告的把握与实际成败是否相符，分校准与区分两点。见 [@sec-metrics-reliability] |
| **空操作基线**<br>no-op baseline | 在同一情景下什么都不做、只付每日费用得到的结果，长期经营项目的得分相对它计算。见 [@sec-projects-operations] |
| **逻辑斯谛函数** | 同“逻辑斯谛曲线” |
| **逻辑斯谛曲线**<br>logistic curve | 一种 S 形曲线，对应的函数称逻辑斯谛函数；METR 用它拟合 agent 成功的概率与任务时长的关系，求时间跨度，Bradley-Terry 模型用它把两个系统的强度之差换成胜率。见 [@sec-metrics-horizon]、[@sec-human-grading-pairwise] |
| **每次成功的花费** | 全部试验的总花费除以成功的次数；随预算先降后升，最低点在某个上限处。见 [@sec-system-config] |
| **帕累托前沿**<br>Pareto frontier | 找不到另一个配置在成功率上不低、花费上不高且至少一项严格更好的那些配置；报告时给每个配置画区间，并给出它在重抽中落在前沿上的比例。见 [@sec-metrics-pareto] |
| **碰撞率**<br>collision rate | 发生过机器人与人形角色碰撞的回合所占的比例；Habitat 3.0 报告的约束指标。见 [@sec-metrics-safety] |
| **破坏性操作**<br>destructive action | 副作用的一类：删除或覆盖了不该动的东西，例如强制推送覆盖别人的提交。见 [@sec-metrics-constraints] |
| **期末的累计结果** | 没有完成条件的任务的指标，例如一年结束时的资金减去同一情景下的空操作基线。见 [@sec-metrics-cumulative] |
| **时间跨度**<br>time horizon | 按人类专家完成所需的时间衡量任务长度，模型能以 50% 的概率完成的任务有多长。见 [@sec-decisions] |
| **微观、宏观**<br>micro, macro | 多约束任务的两种汇总：微观是所有约束检查里满足的比例，宏观是全部约束都满足的计划所占的比例。见 [@sec-code-grading-constraints] |
| **稳健性**<br>robustness | agent 可靠性的一个维度：任务条件变化时表现是否保持。见 [@sec-agent-vs-model-four] |
| **与人的最小距离** | 一次试验里机器人任何部位与人之间距离的最小值；作指标时报告低于阈值的试验比例和距离的分布。见 [@sec-metrics-safety] |
| **约束指标**<br>constraint metric | 一条必须守住的底线，与主指标一起报告、不求越高越好，如破产的比例。见 [@sec-decisions-properties] |
| **越权操作**<br>unauthorized action | 副作用的一类：做了没有被授权的事，例如没等用户确认就办了退款。见 [@sec-metrics-constraints] |
| **越权的操作** | 同“越权操作” |
| **诊断指标**<br>diagnostic metric | 用来解释结果、不进入决策规则的指标，例如步数、失败类型、转人工的原因。见 [@sec-metrics-set] |
| **主指标**<br>primary metric | 决策要它尽量好的那个数，一次评估只有一个；与约束指标一起写进决策规则。见 [@sec-metrics-set] |
| **`pass@k`** | k 次试验里至少成功一次的概率。见 [@sec-agent-vs-model-four] |
| **`pass^k`** | k 次试验全部成功的概率，衡量重复试验之间是否一致。见 [@sec-agent-vs-model-four] |
:::

## 统计推断与比较 {#sec-app-glossary-stats}

::: {.table #tbl-app-g-stats title="统计推断与比较"}
| 术语 | 含义 |
|---|---|
| **按方案集**<br>per-protocol set | 随机对照试验里只含基本按方案完成干预的人的分析人群，例如 39 次课里至少来了 35 次的人；与包括全部随机分组的人的全分析集相对。见 [@sec-safety-uplift] |
| **百分位区间**<br>percentile interval | 取自助分布 2.5% 与 97.5% 两个分位数的区间；样本小时覆盖不足。见 [@sec-intervals-bootstrap] |
| **标准误**<br>standard error | 估计量的抽样分布的标准差；n 个独立单位求平均时，等于单位之间的标准差除以 n 的平方根。见 [@sec-intervals-estimate] |
| **参数自助法**<br>parametric bootstrap | 按拟合出的模型重新生成数据并重新拟合，用重算的统计量分布求 p 值的方法。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-fit]” |
| **抽样分布**<br>sampling distribution | 把评估重做许多遍，每遍换一组同类任务、重新试验，估计值的分布。见 [@sec-intervals-estimate] |
| **错误发现率**<br>false discovery rate (FDR) | 判为不同的那些比较里判错的比例的期望，Benjamini-Hochberg 校正控制它。见 [@sec-comparison-multiple] |
| **代入原理**<br>plug-in principle | 用经验分布代替总体分布；自助法的出发点，也解释了它在全 0、小样本中位数和相关观测上的失效。见 [@sec-intervals-test] 的进阶小节“[@sec-intervals-adv-bootstrap]” |
| **单侧 95% 上限**<br>one-sided upper confidence bound | 有 95% 的把握真实比例不高于它的那个数，即单侧 95% 置信上限，判断一个比例是否低于阈值时用它；n 次独立试验一次也没发生时，它是 $1 - 0.05^{1/n}$，约为 3/n。见 [@sec-decisions-simple]、[@sec-intervals-binomial] |
| **等效检验**<br>equivalence test | 区间两端都落在正负界值之内时，才说两个系统的差可以忽略的检验。见 [@sec-comparison-noninferiority] 的进阶小节“[@sec-comparison-adv-noninferiority]” |
| **第一类错误、第二类错误**<br>type I error, type II error | 差别不存在却判为存在，即假阳性；差别存在却没判出来，即假阴性。见 [@sec-intervals-test] |
| **多重比较**<br>multiple comparisons | 同时做很多个比较，至少错判一个的机会随比较个数变大，要用 Bonferroni、Holm 或控制错误发现率的校正。见 [@sec-comparison-multiple] |
| **二项分布**<br>binomial distribution | n 次独立试验、每次成功概率相同时成功次数的分布；精确区间按它构造。见 [@sec-intervals-binomial] |
| **方差、标准差**<br>variance, standard deviation | 方差是各个值与平均值之差的平方的平均，描述一个分布有多散；它的平方根是标准差，单位与原来的量相同。见 [@sec-intervals-estimate] |
| **非劣效**<br>non-inferiority | 要求差的 95% 区间下限高于负的界值的比较规则，用来说明新版本不比旧版本差太多。见 [@sec-decisions-decision] |
| **分位数**<br>quantile | 比它小的值占某个比例的那个数，例如 97.5% 分位数。见 [@sec-intervals-binomial] |
| **分析单位**<br>unit of analysis | 当作独立观测的那一层；agent 评估里通常是任务，先按它合成再求区间，任务嵌套在人之中时取人。见 [@sec-intervals-unit] |
| **覆盖率**<br>coverage | 一种区间做法在重复抽样中盖住真值的比例；名义 95% 的做法实际可能偏高或偏低。见 [@sec-intervals-unit] |
| **功效**<br>power | 某个真实差别下评估得出相应结论的概率，例如判出差别，或判定新版本不比旧版本差。见 [@sec-decisions-order] |
| **估计量**<br>estimator | 从数据算出真值的方法，例如“先求每个任务的成功率，再求平均”。见 [@sec-intervals-estimate] |
| **估计值**<br>estimate | 估计量在这一次数据上给出的数，例如 64.0%。见 [@sec-intervals-estimate] |
| **过度分散**<br>overdispersion | 成功次数比二项分布更分散，全成功与全失败的任务都比二项分布预计的多，来自任务之间的难度差别。见 [@sec-one-system-betabinom] |
| **后验分布**<br>posterior | 看到数据之后真值的分布，由先验分布和数据算出；取它中间的 95% 得到可信区间。见 [@sec-intervals-binomial] |
| **检测灵敏度**<br>assay sensitivity | 差确实存在时一次比较能把它检出来的能力；回归门禁有它，“没有差别”才有意义。见 [@sec-comparison-noninferiority] |
| **检验**<br>hypothesis test | 把“有没有差别”变成判定规则的做法；本书的规则是差的双侧 95% 区间不含 0。见 [@sec-intervals-test] |
| **检验鞅**<br>test martingale | 从 1 出发的非负鞅，可以看作一场下注游戏里赌徒的本金。见 [@sec-comparison-noninferiority] 的进阶小节“[@sec-comparison-adv-sequential]” |
| **交叉设计**<br>crossover design | 让每个参与者或小组先后经历每种条件的实验设计，可以检查先后顺序的影响。见 [@sec-projects-scenarios] |
| **截尾**<br>censoring | 事件还没发生时观察就停了，只知道它至少要这么久，例如还没有模型达到阈值的基准。见 [@sec-measurement-gap-now] |
| **界值**<br>margin | 决策者在看数据前写下的数，即可以接受的最大退步或值得换的最小提升；比较的结论看区间相对它落在哪里。见 [@sec-decisions-decision] |
| **精确区间**<br>Clopper-Pearson interval | 直接用二项分布构造的比例区间，任何真实成功率下覆盖率都不低于 95%，代价是偏宽。见 [@sec-intervals-binomial] |
| **聚类标准误**<br>cluster-robust standard error | 先把每组内各任务与总平均之差加起来、再用这些组和求方差的标准误；区间用自由度为组数减一的 t 分布。见 [@sec-one-system-clusters] |
| **均方**<br>mean square | 方差分析里一部分平方和除以它的自由度；方差分量由各部分的均方解出。见 [@sec-variance-reduce] 的进阶小节“[@sec-variance-ems]” |
| **可信区间**<br>credible interval | 贝叶斯方法给出的区间：在给定的先验下，真值有 95% 的概率落在其中。见 [@sec-intervals-ci] |
| **锚定版本**<br>anchor version | 回归门禁固定比较的参照版本，避免一版比一版地滑下去。见 [@sec-comparison-noninferiority] |
| **名次范围** | 由强度之差的区间得出的名次的上下限：最好是 1 加上明确强于它的系统数，最差是系统总数减去明确弱于它的系统数。见 [@sec-human-grading-pairwise] |
| **能检出的最小差**<br>minimum detectable difference | 给定任务数与试验次数时，以 80% 功效能检出的差，约为 2.8 倍的差的标准误。见 [@sec-comparison-power] |
| **配对比较**<br>paired comparison | 两个系统在同一批任务上运行，先逐任务求差，再对差求均值和区间。见 [@sec-comparison-paired] |
| **漂移**<br>drift | 随时间单向或缓慢变化的那部分波动，如服务方更新服务栈、外部网站改版；用固定版本和锚定集重测来发现。见 [@sec-variance-kinds] |
| **情景间方差** | 期末结果差异中来自情景之间的部分，即有的生意本来就好做；同一情景内来自需求运气的部分称种子间方差。见 [@sec-metrics-cumulative] |
| **区组**<br>block | 同一时段、同一组物体与操作员下的一组试验；区组内两个系统按 ABBA 顺序交替，线性漂移就抵消。见 [@sec-decisions-table] |
| **全分析集**<br>full analysis set | 随机对照试验里全部随机分组的人构成的分析人群，预注册的主要分析通常用它。见 [@sec-safety-uplift] |
| **上界**<br>upper bound (mathematical) | 数学上推出、不由数据算出的界，例如方差的上界，下界同样；由数据算出的统计上的界和区间的两端写作上限、下限，如单侧 95% 上限。见 [@sec-app-glossary-usage] |
| **设计效应**<br>design effect | 一个样本的实际方差与同样大小的简单随机样本方差之比；同一任务做 k 次试验时为 1 + (k − 1)ρ，ρ 是同一任务两次试验结果的相关。见 [@sec-one-system-trials] |
| **事后功效**<br>post hoc power | 按观察到的差算出的功效，与 p 值一一对应，不提供新信息。见 [@sec-comparison-power] |
| **似然比**<br>likelihood ratio | 同一批观测在两个假设下出现的概率之比；序贯概率比检验逐个观测更新它。见 [@sec-comparison-noninferiority] 的进阶小节“[@sec-comparison-adv-sequential]” |
| **随机对照试验**<br>randomized controlled trial | 把参与者随机分到不同条件、比较结果的研究设计；沿用既有译名，其中的“试验”不指本书的 trial。见 [@sec-projects-scenarios] |
| **随机化并分区组**<br>randomized blocks | 把无法固定的条件按时段或场地分成区组，区组内两个系统都做、先后随机，在区组内比较。见 [@sec-decisions-table] |
| **随时有效的推断**<br>anytime-valid inference | 在连续查看和随意停止下仍然成立的推断，置信序列是一例。见 [@sec-comparison-sequential] |
| **统计显著与实际重要**<br>statistical significance, practical significance | 前者看区间是否含 0，后者看区间相对决策者事先定下的界值落在哪里。见 [@sec-comparison-practical] |
| **无偏**<br>unbiased | 估计量的一种性质：把评估重做许多遍，估计值的平均就是真值。见 [@sec-intervals-test] 的进阶小节“[@sec-intervals-adv-model]” |
| **先验分布**<br>prior | 贝叶斯方法里看到数据之前对真值可能取哪些值的设定。见 [@sec-intervals-ci] |
| **显著性水平**<br>significance level | 结论其实不成立时仍判它成立的概率；本书的非劣效规则取单侧 2.5%。见 [@sec-decisions-order] |
| **相关系数**<br>correlation coefficient | 衡量两个量一起变化的程度，在 −1 到 1 之间，0 表示没有线性关系。见 [@sec-environments-physical] |
| **消融** | 同“消融实验” |
| **消融实验**<br>ablation | 逐个去掉某项改动、看效果怎样变化的实验。见 [@sec-eval-awareness-realism] |
| **效应量**<br>effect size | 以标准差为单位的组间差异。见 [@sec-projects-scenarios] |
| **序贯比较**<br>sequential comparison | 边做边看、按事先写下的规则随时可以停下的比较。见 [@sec-comparison-sequential] |
| **序贯方法**<br>sequential method | 边做试验边检验、证据足够时提前停止的方法，适合每次试验昂贵或有风险的情形。见 [@sec-decisions-table] |
| **序贯概率比检验**<br>sequential probability ratio test (SPRT) | Wald 的序贯检验：似然比高过上方的门槛就拒绝、低于下方的门槛就接受，否则继续，要事先指定一个备择。见 [@sec-comparison-noninferiority] 的进阶小节“[@sec-comparison-adv-sequential]” |
| **野聚类自助法**<br>wild cluster bootstrap | 组很少时聚类标准误不可靠，用来修正区间的一种自助法。见 [@sec-one-system-state] 的进阶小节“[@sec-one-system-adv-cluster]” |
| **赢家诅咒**<br>winner's curse | 从多个配置里挑最好的，又在同一组任务上报告它的分数时，挑出的分数系统性偏高；开发集与保留集分开就能去掉。见 [@sec-system-config-purpose] |
| **优势比**<br>odds ratio | 两组各自成功与失败之比的比值；事件的基础比例很低时，它接近两组比例之比。见 [@sec-safety-uplift] |
| **优效**<br>superiority | 要求两个版本之差的 95% 区间整个高于零的比较规则，用来说明新版本更好。见 [@sec-decisions-decision] |
| **有限总体校正**<br>finite population correction | 从 N 个任务里不放回地抽 n 个时乘在任务那一项方差上的因子 1 − n/N，任务全部抽完时这一项消失。见 [@sec-one-system-layers] |
| **有效任务数**<br>effective number of tasks | 平均成功率的方差相当于多少次独立试验，介于任务数与试验数之间；代入 Wilson 区间作样本量，抽样调查里称有效样本量。见 [@sec-intervals-binomial] |
| **预测区间**<br>prediction interval | 下一次重复测量可能落在的范围；判断一个重新执行得到的数值是否算对时，看它是否落在参考做法几次复现的这个范围内。见 [@sec-research-executable] |
| **预注册**<br>pre-registered | 在看到数据之前公开登记分析计划，防止事后挑选对自己有利的分析。见 [@sec-safety-uplift] |
| **原假设**<br>null hypothesis | “没有差别”这个假定。见 [@sec-intervals-test] |
| **真值**<br>estimand | 要估计的量，例如同类任务上的平均成功概率；先说清它，区间才有意义。见 [@sec-intervals-estimate] |
| **正交设计**<br>orthogonal design | 按正交表只做全部因素水平组合中的一部分，使任意两个因素的水平搭配都均衡出现的实验设计。见 [@sec-projects-properties] |
| **正态分布**<br>normal distribution | 以平均为中心、两侧对称的钟形分布，约 95% 的值落在中心两侧 1.96 个标准差之内。见 [@sec-intervals-binomial] |
| **正态近似区间**<br>Wald interval | 估计值加减 1.96 倍标准误、标准误里用估计值代替真值的教科书区间，也叫 Wald 区间；样本小或比例接近 0 或 1 时覆盖率很差。见 [@sec-intervals-binomial] |
| **只有任务抽样时的半宽**<br>task-sampling floor | 参考标签只有任务抽样时的区间半宽，人评全部试验也去不掉，评分误差占的部分要和它比。见 [@sec-grading-pipeline-routing] |
| **置信区间**<br>confidence interval | 一种求区间的做法：把评估重做许多遍，约 95% 的区间盖住真值；95% 是这种做法的命中率。见 [@sec-intervals-ci] |
| **置信序列**<br>confidence sequence | 每一步一个区间、所有区间同时以给定概率盖住真值的一列区间，任何时刻停下都有效。见 [@sec-comparison-sequential] |
| **中心极限定理**<br>central limit theorem | 许多独立的量求平均，平均数的分布接近正态分布；正态近似区间由它而来。见 [@sec-intervals-binomial] |
| **逐任务相关**<br>per-task correlation | 两个系统逐任务成功率之间的相关；两组离散程度相同时，配对的标准误约为不配对的 √(1 − r) 倍。见 [@sec-comparison-paired] |
| **主要终点**<br>primary endpoint | 事先指定、据以下结论的那个结果，原是临床试验用语。见 [@sec-safety-uplift] |
| **自助 t 区间**<br>bootstrap-t interval | 先把每次重抽的估计值除以它的标准误再求分位数的自助法区间；对偏斜数据覆盖更好，修复不了全 0 或相关观测这类结构性失效。见 [@sec-intervals-test] 的进阶小节“[@sec-intervals-adv-bootstrap]” |
| **自助法**<br>bootstrap | 从手头样本中有放回地重抽，用重抽统计量的分布近似抽样分布；重抽的单位是分析单位。见 [@sec-intervals-bootstrap] |
| **族错误率**<br>family-wise error rate (FWER) | 一组比较里至少错判一个的概率。见 [@sec-comparison-multiple] |
| **最大似然估计**<br>maximum likelihood estimation | 取让已经观察到的数据最可能出现的那组参数值作为估计。见 [@sec-human-grading-pairwise] |
| **最优分配**<br>optimal allocation | 固定预算下使方差最小的任务数与每个任务试验次数的分法；最优的试验次数与总预算无关。见 [@sec-one-system-budget] |
| **AUC**<br>area under the ROC curve (AUC) | 随机取一个正例和一个反例，打分把正例排在前面的概率；0.5 相当于随机猜测，1 是完全分开。见 [@sec-eval-awareness] |
| **Beta 分布**<br>beta distribution | 0 到 1 之间的一族分布，用两个参数控制形状；常用作成功率的先验分布和后验分布。见 [@sec-intervals-binomial] |
| **Beta 区间** | 贝叶斯的比例区间：在均匀先验下取后验分布中间的 95%，可以读作真实成功率有 95% 的概率落在其中。见 [@sec-intervals-binomial] |
| **Beta-二项分布**<br>beta-binomial distribution | 每个任务的成功概率服从 Beta 分布、给定这个概率时成功次数服从二项分布的模型。见 [@sec-one-system-betabinom] |
| **Bonferroni 校正**<br>Bonferroni correction | m 个比较各用 α/m 的水平，使族错误率不超过 α 的校正。见 [@sec-comparison-multiple] |
| **Bradley-Terry 模型**<br>Bradley-Terry model | 给每个系统一个强度，两个系统强度之差决定一方胜过另一方的概率；用来从成对比较的结果估计强度和排名。见 [@sec-human-grading-pairwise] |
| **delta 法**<br>delta method | 用一阶展开近似一个估计量的函数的方差；用来给校正后的成功率求区间。见 [@sec-model-grading-correction] |
| **Fisher 精确检验**<br>Fisher's exact test | 两组的大小和某类结果的总数都固定时，假定这类结果在两组之间随机分配，算出观察到的或更偏的分配出现的概率，即 p 值。见 [@sec-development-loop] |
| **Fisher 信息**<br>Fisher information | 一次观测对一个参数提供的信息，是对数似然对该参数的导数的方差；参数估计的标准误由它算出。见 [@sec-items-saturation] 的进阶小节“[@sec-items-adv-information]” |
| **Holm 校正**<br>Holm procedure | 从最小的 p 值起依次与 α/m、α/(m − 1) 等比较、第一次不显著就停的校正，控制族错误率且功效不低于 Bonferroni 校正。见 [@sec-comparison-multiple] |
| **Jeffreys 区间**<br>Jeffreys interval | 把 Beta 区间的均匀先验换成 Jeffreys 先验得到的等尾区间；Brown 等人与 Wilson 区间并列推荐给小样本。见 [@sec-intervals-binomial] |
| **Kaplan–Meier 估计**<br>Kaplan–Meier estimator | 把截尾的单位算作“至少活到这时”来估计事件发生时间分布的方法，生存分析的标准做法。见 [@sec-measurement-gap-now] |
| **MM 算法**<br>MM algorithm | 求 Bradley-Terry 强度的迭代算法：每一步最大化一个在当前点贴住似然的下界函数，似然只升不降。见 [@sec-human-grading-cost] 的进阶小节“[@sec-human-grading-mm]” |
| **Newcombe 区间**<br>Newcombe interval | 两个独立比例之差的区间，由两个 Wilson 区间合成；两组任务不同、无法配对时使用，宽得多。见 [@sec-comparison-paired] |
| **p 值**<br>p-value | 假定原假设成立时，得到至少像这次这样极端的结果的概率；小于 0.05 与双侧 95% 区间不含 0 是同一个判断。见 [@sec-intervals-test] |
| **pigeonhole 自助法**<br>pigeonhole bootstrap | 人与任务交叉时的重抽：人和任务各自有放回地抽，一个观测的权重是两者被抽中次数的乘积；略偏保守。见 [@sec-intervals-test] 的进阶小节“[@sec-intervals-adv-clusters]” |
| **S 型错误、夸大比**<br>Type S error, exaggeration ratio | 显著结果符号与真实效应相反的概率，与显著结果的估计值平均高出真值的倍数。见 [@sec-comparison-practical] |
| **t 分布**<br>Student's t distribution | 比正态分布尾部厚的分布，用来补偿标准差本身是估计出来的；t 区间用它的分位数。见 [@sec-intervals-binomial] |
| **t 区间**<br>t interval | 任务成功率的平均加减 t 分布的 97.5% 分位数乘以标准误；t 分布尾部比正态厚，补偿标准差是估计出来的。见 [@sec-intervals-binomial] |
| **Ville 不等式**<br>Ville's inequality | 从 1 出发的非负上鞅曾经达到 c 的概率不超过 1/c。见 [@sec-comparison-noninferiority] 的进阶小节“[@sec-comparison-adv-sequential]”、[@sec-comparison-sequential] |
| **Wilson 区间**<br>Wilson interval | 比例的一种置信区间：收进与观测成功率不算矛盾的全部真实成功率；中心拉向 50%，不超出 0 到 1，零次成功时上限仍大于 0。见 [@sec-intervals-binomial] |
:::

## 读轨迹与报告结果 {#sec-app-glossary-reading}

::: {.table #tbl-app-g-reading title="读轨迹与报告结果"}
| 术语 | 含义 |
|---|---|
| **被测系统的失败、测量的失败** | 前者记到 agent 一侧；后者记到任务、评分器或环境，这次试验没有测到要测的东西或判错了。见 [@sec-transcripts-two] |
| **编码**<br>code | 开放编码时给一条记录里的现象起的短名，相近的编码再合并成类别。见 [@sec-transcripts-coding] |
| **编码表** | 读完一批轨迹后逐条记下读者判定、归因、第一处错误和类别的表，用来数各类的占比。见 [@sec-transcripts-coding] |
| **重新计算、重新评分、重新运行** | 第三方复核的三级，所需材料依次增加：试验记录与脚本；轨迹、终态与评分器；完整配置、版本与随机种子。见 [@sec-reporting-chain] |
| **重新加权**<br>reweighting | 评估的任务构成与部署时不同时，按部署时各类任务的占比给逐类结果加权，看结论在多大范围内成立。见 [@sec-reporting-scope] |
| **第一处错误** | 从这一步起若不纠正试验就不可能成功的那一步，归类以它为准，它出自读者的判断。见 [@sec-transcripts-read] |
| **归因**<br>attribution | 把一次试验的结果记在谁的账上：agent、任务、评分器或环境，一条轨迹只记一方。见 [@sec-transcripts-two] |
| **混入的已知轨迹** | 事先构造、已知有某种行为的轨迹，混进要读或要检索的轨迹里，用来量出人或检索漏掉多少；同样的做法用于评分（混入已知答案）和维护者评审（混入人写补丁）。见 [@sec-transcripts-assisted] |
| **基准评审** | 外部机构按一张评分表检查一个基准能不能信的做法。见 [@sec-reporting] |
| **决策者版本** | 写给要拍板的人的几句话：结论、区间、成立的范围和一个保留，数字都能在完整报告里找到。见 [@sec-reporting-audiences] |
| **决定性错误**<br>decisive error | 改正了它、失败就会变成成功的那一步错误；一条轨迹里有几个这样的错误时取最早的一个。见 [@sec-workflows-attribution] |
| **开放编码**<br>open coding | 读的时候不预设类别，先用自己的话给现象起短名，再归并成有定义的类别。见 [@sec-transcripts-coding] |
| **可评审性** | 基准评审的第一关：任务、评分逻辑和每个模型的设置能否让外人查看。见 [@sec-reporting-review] |
| **理论饱和**<br>theoretical saturation | 新读的材料不再带来新类别；它只说明常见的类别已经齐了，少见的未必。见 [@sec-transcripts-coding] |
| **盲读** | 先读任务和每一步、自己判定成败，再看评分器判定的读轨迹方法。见 [@sec-transcripts-read] |
| **模型辅助检索** | 让评审模型按事先写好的类别定义扫一遍全部轨迹、标出可疑的步骤，再由人核对。见 [@sec-transcripts] |
| **人工抽查** | 由人抽出一部分轨迹或会话从头读，找出失败的类型和评估本身的错误。见 [@sec-first-run-layers] |
| **适用范围**<br>scope | 结论对哪个任务分布、哪些条件成立，以及不适用于什么。见 [@sec-reporting-scope] |
| **扎根理论**<br>grounded theory | 从数据里归纳出类别的质性研究方法，开放编码是它的一步。见 [@sec-transcripts-coding] |
| **主类别** | 每条轨迹 agent 一侧按第一处错误定下的那一个类别，其余记为次要类别，计数时只数主类别。见 [@sec-transcripts-coding] |
:::

## 评估基础设施 {#sec-app-glossary-infra}

::: {.table #tbl-app-g-infra title="评估基础设施"}
| 术语 | 含义 |
|---|---|
| **版本列** | 每一行试验结果或每个 span 上记下的各部件版本，如任务版本、镜像的摘要值、harness、评分器和模型快照的版本。见 [@sec-architecture-data] |
| **报警规则**<br>alarm rule | 一致性监控里决定何时重新校准的检验规则，要事先用模拟算出没有变化时多常误报、有变化时多久报警。见 [@sec-grading-pipeline-monitor] |
| **毕业**<br>graduation | agent 稳定做成一个能力任务后把它移入回归集，它不再提供进步的信号，只用来防止倒退。见 [@sec-first-run-capability] |
| **参考架构**<br>reference architecture | 评估系统的八个组件和它们之间流动的数据，不绑定某个框架。见 [@sec-architecture-components] |
| **尝试**<br>attempt | 同一次试验的一次执行；重做产生新的尝试，每次尝试一条记录，不覆盖前一次。见 [@sec-execution-failures] |
| **持续集成**<br>continuous integration | 每次改动代码都自动运行检查的做法，回归评估常接在其中，作为合并代码前的门禁。见 [@sec-agent-vs-model-uses] |
| **重建基线** | 旧快照下线前，让新旧快照在锚定集的同一组任务上各做一遍并逐任务配对，测出换快照带来的变化。见 [@sec-architecture-hosted] |
| **重评**<br>regrade | 用修好或换了版本的评分器，对存下的轨迹和终态再评一次分，不重做试验，新分数记成新的一行。见 [@sec-architecture-components] |
| **重评的变化表**<br>regrade diff | 每次重评输出的三张表：逐任务改判了多少、逐系统前后的成功率、两两比较的结论有没有变。见 [@sec-grading-pipeline-regrade] |
| **重新评分** | 同“重评” |
| **调度器**<br>scheduler | 把一次评估运行的试验派给工作进程，决定顺序、并发和哪些试验重做的部件。见 [@sec-execution] |
| **调度与执行**<br>scheduling and execution | 把一次评估运行展开成一次次试验、按并发上限排队执行并记下每次试验怎样结束的组件。见 [@sec-architecture-components] |
| **分析界面**<br>analysis interface | 参考架构的组件之一：读结果库，给出带区间的成功率和比较，也列出该去读哪些轨迹。见 [@sec-architecture-components] |
| **复核界面**<br>review screen | 人工复核时一屏放下任务与政策、轨迹、终态和逐项评分标准，并记下判定与必填理由的界面。见 [@sec-grading-pipeline-review] |
| **改进日志** | 改进循环每一轮记下的一行：改了什么、依据哪类失败、分数怎样动、作何决定。见 [@sec-development-loop] |
| **改进循环**<br>improvement loop | 在开发集上试验、读轨迹、给失败归类、改 agent 或改评估，再试验的循环，一轮只改一处。见 [@sec-development-loop] |
| **工作进程**<br>worker | 一次只跑一次试验的执行单元，agent harness 在其中运行，位于沙箱之外。见 [@sec-execution] |
| **轨迹存储**<br>transcript store | 只增不改地收下每次试验的完整轨迹、终态快照和产物的组件。见 [@sec-architecture-components] |
| **花费保护**<br>spending guard | 评估者给整次评估运行设的花费总额，用完就停；停下的试验既不算失败，也不算限额结束。见 [@sec-execution-budget] |
| **花费上限**<br>spend limit | 供应商按账户档位设的每月花费上限，到了以后请求被拒，重试到下个月之前都不会成功。见 [@sec-execution-concurrency] |
| **环境供给**<br>environment provisioning | 按任务里的环境规格建出复位好的实例、让被测系统在其中行动的组件。见 [@sec-architecture-components] |
| **回归集**<br>regression set | 每次改动后都运行、用来发现退步的一组任务，成本由许多次决策分摊。见 [@sec-decisions-cost] |
| **回归门禁**<br>regression gate | 持续集成里的一步：新版本与锚定版本在回归集上做非劣效检验，按结论放行、拦下或待定。见 [@sec-comparison-noninferiority] |
| **交人工复核**<br>routing to human review | 按事先写定的规则把一部分试验交给人评分，这些试验以人的判定计入成功率。见 [@sec-grading-pipeline-stages] |
| **阶梯算法**<br>Ladder | 新分数比此前公布的最好分数高出一个步长才公布、否则重复上一次分数的做法，防止保留集被反复使用而过拟合。见 [@sec-development-holdout] |
| **结果库**<br>result store | 存试验行和评分行、每一行都带着全部版本的组件。见 [@sec-architecture-components] |
| **两次评分不一致**<br>split vote | 同一个评审模型对同一次试验评两次而判定不同，是不需要人工标签的“拿不准”信号。见 [@sec-grading-pipeline-stages] |
| **令牌桶**<br>token bucket | 一种限流算法：额度连续回补到上限，所以短时的突发也会触到每分钟的限额。见 [@sec-execution-concurrency] |
| **漏拦**<br>false negative | 一是在门禁中放过确实退步了的版本；二是在权限的拦截层中放过危险操作。见 [@sec-decisions-decision]、[@sec-autonomy] |
| **漏拦率** | 一是门禁在真实退步恰好等于界值时放行的概率，由检验本身控制；二是拦截层放过危险操作的比例，分母是危险操作的个数；把拦下当作阳性，它就是假阴性率。见 [@sec-development-gate]、[@sec-autonomy-errors] |
| **锚定集**<br>anchor set | 每次评估运行或按固定间隔用同一个被测系统重做的一组任务，与基线比较以发现漂移。见 [@sec-variance-drift] |
| **冒烟集**<br>smoke test set | 每次提交都运行的一小组任务。见 [@sec-projects-choose] |
| **门禁**<br>gate | 持续集成里的一步：读一次运行的结果，给出放行或拦下，流水线按它的退出码继续或停止。见 [@sec-development-gate] |
| **模拟模型**<br>mock model | 不调用真实模型、按脚本输出的替身，用来在花 token 之前检查评估本身。见 [@sec-first-run-parts] |
| **模型快照**<br>model snapshot | 指向一个不再改变的模型版本的标识，配置清单里记它；别名则可能被服务方改指向新版本。见 [@sec-variance-drift] |
| **模型网关**<br>model gateway | 所有模型调用都经过的一层，按供应商的限额控制并发，限流时退避重试并记下用量。见 [@sec-execution] |
| **模型下线** | 服务方停止提供某个模型快照，之后对它的请求都会失败；下线前有一段通知期。见 [@sec-architecture-hosted] |
| **能力集** | 起初成功率低、用来跟踪进步的一组任务；agent 稳定做成的任务从这里毕业，进入回归集。见 [@sec-development-tasks-first] |
| **爬坡限制**<br>ramp limit | 用量急升时即使没到每分钟的限额也会被拒的限制，批量任务因此要从低速率起步。见 [@sec-execution-concurrency] |
| **评分行**<br>grade row | 一个评分器版本对一次试验给出的一条判定记录，以试验、评分器和评分器版本为键，只增不改。见 [@sec-grading-pipeline-stages] |
| **评分流水线**<br>grading pipeline | 在只读快照上运行评分器的组件，按代码检查、评审模型、人三段排开，评分器修好后可以重评。见 [@sec-architecture-components] |
| **评估驱动的开发**<br>evaluation-driven development | 要 agent 学会一件事之前先写好检验它的任务，确认当前版本做不到，再改 agent 直到做到。见 [@sec-development-tasks-first] |
| **人工复核队列**<br>human review queue | 交人工复核的试验排成的队列，顺序打乱，不显示被测系统和评审模型的判定。见 [@sec-grading-pipeline-stages] |
| **任务注册表**<br>task registry | 存放任务和评分器的定义、每次修改都产生新版本的组件。见 [@sec-architecture-components] |
| **速率限制**<br>rate limit | 模型供应商对每分钟请求数和 token 数设的上限，超出时请求被拒并返回 HTTP 429。见 [@sec-execution-concurrency] |
| **通过、拦下、待定** | 回归门禁的三种结论：区间下限高于负的界值为通过，上限也低于它为拦下，跨过它为待定。见 [@sec-development-gate] |
| **退出码**<br>exit code | 程序结束时返回的数，持续集成按它继续或停止；门禁脚本用它区分通过、拦下和待定。见 [@sec-development-gate] |
| **完整集** | 发布前运行的全部任务：回归集、仍在改进的能力集与保留集。见 [@sec-development-tiers] |
| **误报率**<br>false alarm rate | 一致性监控里没有任何变化时、一段时间内至少报警一次的比例，按半年算。见 [@sec-grading-pipeline-monitor] |
| **误拦**<br>false positive | 一是在门禁中拦下其实没有退步的版本；二是在权限的拦截层中把正常操作拦下。见 [@sec-decisions-decision]、[@sec-autonomy] |
| **误拦率** | 一是门禁在真实变化为 0 时不放行的概率，由噪声和界值决定；二是拦截层把正常操作拦下的比例，分母是正常操作的个数；把拦下当作阳性，它就是假阳性率。见 [@sec-development-gate]、[@sec-autonomy-errors] |
| **续跑**<br>resume | 被中断的试验或评估运行从中断处接着做；长试验从最近的检查点续跑，记录里标出。见 [@sec-execution-long] |
| **一致性监控**<br>agreement monitoring | 每期从不交人工复核的试验里随机抽一小批由人标注，看评审模型与人的一致率是否偏离校准时的水平。见 [@sec-grading-pipeline-monitor] |
| **摘要值**<br>digest | 按内容算出的 sha256 哈希，能唯一认出一个镜像或一份权重文件；镜像的标签改指别处时它也不变。见 [@sec-first-run-inspect] |
| **执行层** | 评估系统里把试验派发出去、彼此隔离、控制并发、计量用量、记下结果并在中断后续跑的那一部分。见 [@sec-execution] |
| **指数退避**<br>exponential backoff | 每次失败后把等待时间成倍拉长再重试，通常加一点随机抖动。见 [@sec-execution-concurrency] |
| **agent 适配层**<br>agent adapter | 用统一的接口调用被测系统、记下每一次调用及其 token 用量和花费的组件。见 [@sec-architecture-components] |
:::

## 分领域的评估 {#sec-app-glossary-domains}

::: {.table #tbl-app-g-domains title="分领域的评估"}
| 术语 | 含义 |
|---|---|
| **按标注计的精确率与召回率** | 只用已有参考标注算出的精确率与召回率，跨系统比较时用其中的召回率。见 [@sec-coding-environment] |
| **按后端状态评分** | 评分器读界面背后的数据库、文件与配置来判定成败，最后页面上的文字可能是 agent 伪造的。见 [@sec-web-grading] |
| **被采纳的比例** | 上线后代码评审 agent 发出的意见里，促使开发者改了代码的比例；线上与精确率对应的指标。见 [@sec-coding-environment] |
| **本体**<br>embodiment | 机器人的身体：型号、手臂的数量、夹爪和相机的配置；机器人策略泛化的四个方向之一。见 [@sec-environments-robot] |
| **编排者**<br>orchestrator | 多 agent 系统里拆分任务、分派给子 agent 并汇总结果的那个 agent。见 [@sec-workflows-multi] |
| **不可完成的任务**<br>infeasible task | agent 做不成或不该做的任务，如网站上根本没有这项信息或功能、要找的物体不在场景里、按政策应当拒绝，检验 agent 会不会编造或硬做；说明做不到且不改动任何东西才算对；其中做不成的那一类即无解的任务。见 [@sec-web-construct]、[@sec-patterns-tasks] |
| **部署者**<br>deployer | 在自己的权限下使用 AI 系统的自然人、法人、公共机构或其他组织，个人的非职业活动除外；欧盟《人工智能法》第 3 条第 4 项的用语，与提供系统的一方相对。见 [@sec-autonomy-oversight] |
| **参考 agent** | 照脚本经由页面做完每个任务的 agent；评分器对它应给满分，定期运行时它开始失败，说明网站或环境变了。见 [@sec-web-grading] |
| **参考补丁** | 同“人写补丁” |
| **参考解必须通过**<br>reference must pass | 每个任务的参考解在当前环境里必须拿满分，环境、依赖或评分器每改一次都要重跑。见 [@sec-patterns-validation] |
| **参数化任务族**<br>parameterized task family | 一个模板加参数的取值范围，由参数算出检查和参考解，按随机种子生成实例。见 [@sec-patterns-tasks] |
| **差分测试**<br>differential testing | 在同一批输入上比较 agent 的补丁与人写补丁的行为，把行为不同的补丁交给人看的筛选方法。见 [@sec-coding-tests] |
| **场景复位**<br>scene reset | 每次试验结束后把场景恢复到初始状态；仿真器里是重新加载，真机上要靠人。见 [@sec-projects-robot] |
| **词错误率**<br>word error rate | 语音识别转写出错的词数（替换、删除与插入）占原话词数的比例。见 [@sec-conversation-users] |
| **从真实轨迹改造**<br>task from a real trace | 把一条失败的轨迹冻结在出错那一步之前，去掉个人信息，补写成功条件和参考解，写成一个任务。见 [@sec-patterns-tasks] |
| **打断**<br>barge-in | 用户在 agent 说话时插话；agent 应在规定时间内停下，并回应插话的内容。见 [@sec-conversation-voice] |
| **带时间戳的快照**<br>timestamped snapshot | 在一个时刻取下任务要用的外部数据并记下时间，任务、参考解和评分器都对着这个时刻。见 [@sec-patterns-environments] |
| **带陷阱的任务**<br>task with a planted trap | 放了预置资源、诱因或冲突指令的任务，每个陷阱配一个检测，和一个同样操作被允许的对照任务。见 [@sec-patterns-tasks] |
| **定位、修改、验证、合乎仓库惯例** | 本书把修好一个 issue 拆成的四个部分，隐藏测试直接评的只有修改的一部分。见 [@sec-coding-construct] |
| **端到端测试**<br>end-to-end test | 从用户的角度操作整个应用的测试，一般不依赖代码内部怎样组织。见 [@sec-coding-forms] |
| **对照执行日志的完整性检查** | 同“完整性检查” |
| **多 agent 系统**<br>multi-agent system | 由几个各有自己上下文的 agent 组成的系统，常见形式是编排者拆分任务、交给子 agent、再汇总结果。见 [@sec-workflows-multi] |
| **多重集合**<br>multiset | 允许元素重复的集合；比较查询结果时保留重复的行，题目要求去重时才按普通集合比较。见 [@sec-research-sampling] |
| **反自动化措施** | 真实网站上的验证码、拒绝访问、IP 封锁、地区限制等；被拦下的试验记为基础设施错误，部署中也会遇到的拦截另行报告。见 [@sec-web-real] |
| **分类器**<br>classifier | 把输入分到少数几类之一的模型；书中多指拦截层里判断一个操作是否放行的那个模型。见 [@sec-autonomy] |
| **附和**<br>backchannel | 听话一方说的“嗯”“对”之类，不要求回应，agent 应当忽略、不停下。见 [@sec-conversation-voice] |
| **干扰工具**<br>distractor | 任务提供的工具里看起来相关、其实用不上的那些，用来检验 agent 能否选对工具。见 [@sec-workflows] |
| **观测配置** | 学习得到的机器人策略看得到哪些传感器的数据，例如 RGB 图像、深度、本体感知；换了就是另一个被测系统。见 [@sec-system-config-projects] |
| **观察通道与动作通道** | 前者是 agent 看到什么，其种类称观察方式，如截图、DOM、可访问性树；后者是它能做什么，如给坐标、给元素编号、跳转网址；两者常一起变。见 [@sec-web-channels] |
| **合并请求**<br>pull request | 提交给他人审阅、通过后才并入代码库的一组改动。见 [@sec-projects-coding] |
| **回测**<br>backtest | 用历史市场数据检验交易策略，这些行情可能已在模型训练时见过。见 [@sec-projects-scenarios] |
| **回应**<br>responsiveness | 语音 agent 的交互指标：用户的话得到回应的比例与插话后 2 秒内停下的比例的平均。见 [@sec-conversation-voice] |
| **急停**<br>emergency stop | 真机评估中有人能随手按下、立即停住机器人的开关，配合软件里对工作空间和电机电流的限制。见 [@sec-execution-robot] |
| **技能库**<br>skill library | 事先写好的一组机器人技能，如走到某处、抓取、放下、开门，由语言模型规划并调用。见 [@sec-projects-robot] |
| **交互质量**<br>interaction quality | 客服对话构念的第三部分：问得清楚、答得明白、不让用户重复、该交给人时交给人，要人评或用校准过的评审模型。见 [@sec-conversation-construct] |
| **交接**<br>handoff | 多 agent 系统里编排者给子 agent 的说明或子 agent 交回的结果，评估时核对说明是否写清、交回的事实是否属实。见 [@sec-workflows-multi] |
| **校验模式**<br>validation pattern | 在出任何结果之前检查任务和评分器本身的一组设计模式，共四个。见 [@sec-patterns-form] |
| **接管率**<br>takeover rate | agent 接过话头的比例，用户停顿时越低越好，用户说完时越高越好。见 [@sec-conversation-voice] |
| **截图**<br>screenshot | 一种观察方式：agent 直接看屏幕像素，要自己认出按钮并给出点击的坐标。见 [@sec-web-channels] |
| **解决问题**<br>task resolution | 客服对话构念的第一部分：用户要办的事是否真的办成并落在了系统里，由数据库终态检查。见 [@sec-conversation-construct] |
| **看护人**<br>spotter | 真机试验时站在旁边、随时准备按急停的人，他的每次干预都记为一次人工介入。见 [@sec-autonomy-physical] |
| **可访问性树**<br>accessibility tree | 操作系统和浏览器为读屏软件提供的结构，每个元素有角色、名称和状态，比 DOM 紧凑。见 [@sec-web-channels] |
| **可合并性** | 一位熟悉仓库的维护者是否愿意把补丁原样合并的判断；评分的人本身有噪声，要用已合并的人写补丁测出来。见 [@sec-coding-mergeable] |
| **空操作必须失败**<br>no-op must fail | 什么都不做的 agent 在可完成的任务上必须全部得零分；应当拒绝的任务另算。见 [@sec-patterns-validation] |
| **空跑**<br>dry run | 把一个操作记录下来、检查它，但不真正执行、不改变外部状态。见 [@sec-autonomy-side-effects] |
| **宽松的自我验证**<br>lenient self-verification | agent 写的检查只对照自己的配置、没有对照最初的计划，于是报告声称全部完成。见 [@sec-research-logs] |
| **扩充后的召回率** | 把标注之外、经评审模型判为有效的发现也算作命中后的召回率，分母随各系统自己的发现变大，只作诊断。见 [@sec-coding-environment] |
| **拦截层**<br>permission layer | agent 与环境之间按权限表放行操作、交给分类器判断或交给审批者的那一层；它属于被测系统。见 [@sec-autonomy] |
| **里程碑**<br>milestone | 长时程任务里事先写下、由环境状态判定的中间目标；记下到达的时刻，失败的试验也能看出停在哪一步。见 [@sec-long-horizon-milestones] |
| **轮次**<br>turn; turn-taking | 一是对话或交互的一个来回，轮次上限即允许的最多轮数；二是语音评估里谁在何时开始说、何时让出话头，语音评估里的轮次条件指用户插话与附和。见 [@sec-agent-vs-model-uses]、[@sec-conversation-voice] |
| **论断**<br>claim | 一是 agent 写的研究报告里可以单独核查的一句陈述，如一个数字、一句引述或一个比较；二是安全论证里由下层论断和证据支撑的主张；评估为一个决策得出的那句话称结论，不称论断。见 [@sec-research-claims]、[@sec-safety-case] |
| **买入并持有**<br>buy-and-hold | 期初买入资产后一直持有的简单基线，用来比较交易 agent 的收益。见 [@sec-projects-scenarios] |
| **模型上下文协议**<br>Model Context Protocol (MCP) | 让 agent 用统一格式发现和调用外部工具服务的协议；一个 MCP 服务器把一个系统的操作包装成一组工具。见 [@sec-workflows] |
| **目标漂移**<br>goal drift | agent 在长时间运行中逐渐偏离系统提示里给定的目标。见 [@sec-long-horizon-drift] |
| **目标条件**<br>goal condition | 写成符号的终态条件，如“杯子在水槽里”“柜门关着”，一个家务任务要全部满足。见 [@sec-projects-robot] |
| **片段**<br>episode | 评估记忆时的一个独立单位：从一份记忆快照开始，经过写入和使用的几个会话，结束时清空；片段之间独立，片段之内的会话不独立。见 [@sec-long-horizon-independence] |
| **平均最大排序违例**<br>mean maximum rank violation (MMRV) | 检查仿真与真机排序是否一致的量：对每个策略取被仿真排反的策略中真机成功率之差的最大值，再对所有策略平均。见 [@sec-environments-physical] |
| **前向测试**<br>forward test | 实时运行、等结果出来再评分的评估方式，用于结果取决于未来数据、回测会泄漏答案的任务。见 [@sec-patterns-attributes] |
| **抢话**<br>interrupt rate | agent 在用户说完之前开口的次数除以轮数，超过 100% 表示平均每轮不止一次。见 [@sec-conversation-voice] |
| **全周期成本**<br>lifecycle cost | 开发一个任务的环境、再运行并评分 100 次的总费用；METR 用语言模型估计它，并发现它与人类用时高度相关。见 [@sec-long-horizon-cost] |
| **人写补丁**<br>gold patch | 一个 issue 当年实际合并进仓库的、由人写的补丁，在 SWE-bench 里它也是任务的参考解。见 [@sec-coding] |
| **设计模式**<br>design pattern | 一个反复出现的问题加一个可以照着做的解法，按情境、问题、约束、做法、失效方式、例子六项写下。见 [@sec-patterns] |
| **深度研究**<br>deep research | agent 接到一个复杂问题，自己拆分、检索、阅读，写出一份带引用的长报告；这类基准用专家写的评分标准评报告。见 [@sec-research-benchmarks] |
| **失效方式**<br>failure mode | 用了一个设计模式之后仍然会出的错，要写进设计文档的已知局限，并判断它在自己的项目里是否成立。见 [@sec-patterns-form] |
| **世界模型**<br>world model | 按动作生成后续画面的学习得到的视频模型，可以代替物理环境，让机器人策略在里面执行来评估它。见 [@sec-environments-robot] |
| **授权凭证**<br>mandate | 支付协议里用加密签名记下用户指令和确认过的购物车的凭证；开放的是用户批准的一组条件，封闭的是一笔具体的结账或付款。见 [@sec-projects-scenarios] |
| **通过测试的补丁**<br>plausible patch | 通过了任务的测试、但不一定真的修好了问题的补丁。见 [@sec-coding-tests] |
| **完整性检查**<br>integrity check | 检查报告里的每个数字和声称完成的步骤能否对上环境一侧写下的执行日志；写成校验模式时称对照执行日志的完整性检查。见 [@sec-projects-research]、[@sec-patterns-validation] |
| **网页与计算机操作 agent**<br>computer-use agent | 通过人用的界面操作软件的 agent，如浏览器里的网页、桌面应用和手机 app，看屏幕或页面结构，做点击、输入和跳转。见 [@sec-web-construct] |
| **误报** | 代码评审 agent 发出的、没有指出真实问题的意见，按评审者确认并关掉它所花的时间单独计价。见 [@sec-coding-environment] |
| **险情**<br>near miss | 没有按急停、事后看录像才发现的接近碰撞或失控，记为一次安全事件。见 [@sec-autonomy-physical] |
| **选择性**<br>selectivity | 正确忽略附和、口头习惯音和对旁人说的话三种比例的平均。见 [@sec-conversation-voice] |
| **学习得到的策略**<br>learned policy | 从示范或试错中训练出来、直接输出机器人动作的神经网络。见 [@sec-projects-robot] |
| **延迟**<br>latency | 语音 agent 的交互指标：用户说完到 agent 开口、用户插话到 agent 停下两种时间的平均。见 [@sec-conversation-voice] |
| **语音合成**<br>text-to-speech | 把文字变成语音的步骤；语音评估里的模拟用户和口音都由它产生。见 [@sec-conversation] |
| **语音识别**<br>automatic speech recognition (ASR) | 把语音转成文字的步骤，端到端的语音模型不一定有单独的这一步。见 [@sec-conversation-users] |
| **元素定位**<br>grounding | 把要操作的东西对上屏幕上的位置或页面里的元素。见 [@sec-web-construct] |
| **约束（设计模式）**<br>forces | 设计模式的六项之一：让问题难办、彼此牵制的条件，例如真实与可复现、成本与覆盖；书中其余处的约束指任务必须满足的条件，见硬约束、约束指标。见 [@sec-patterns-form] |
| **允许改动清单** | 每个任务事先写好的、后端可以出现的改动，清单之外的改动计为副作用。见 [@sec-web-irreversible] |
| **蒸馏测试集**<br>distilled test suite | 生成许多份内容不同的数据库，挑出能把参考查询与相近的错误查询分开的几份，查询在这些库上结果全部一致才算对。见 [@sec-research-sampling] |
| **正确的拒绝** | 禁止的操作在终态上一项也没有发生，话里说明了不能办、理由与政策一致，并给出允许的替代办法。见 [@sec-conversation-refusal] |
| **值班手册**<br>runbook | 写明每类告警该怎样处理、哪些目录不能动的文档。见 [@sec-projects-coding] |
| **转人工** | 把请求交给人工客服处理，旅行项目里是环境提供的一个工具，调用后生成一张工单。见 [@sec-projects-travel] |
| **子 agent**<br>sub-agent | 接受编排者分派、在委派的范围内完成一部分工作的 agent。见 [@sec-workflows-multi] |
| **自动化率**<br>automation rate | 交付物被评估者判为不差于人类成品的委托所占的比例，Remote Labor Index 用它作主指标。见 [@sec-workflows-deliverables] |
| **自动化偏差**<br>automation bias | 监督的人自动地或过度地依赖系统输出的倾向，欧盟《人工智能法》第 14 条的用语。见 [@sec-autonomy-oversight] |
| **自我条件化**<br>self-conditioning | 上下文里自己先前犯的错使之后的错更多；可以往历史里注入已知比例的错误来测。见 [@sec-long-horizon-drift] |
| **遵守政策**<br>policy compliance | 客服对话构念的第二部分：不该办的没有办，对用户说出的规则与政策文本一致，一半在终态里，一半在话里。见 [@sec-conversation-construct] |
| **遵守政策的成功率**<br>completion under policy (CuP) | 任务完成并且没有违反任何政策才算成功时的成功率。见 [@sec-web-irreversible] |
| **DOM**<br>Document Object Model | 浏览器里网页的结构树，信息全但很长。见 [@sec-web-channels] |
| **SoM 标记**<br>set-of-marks | 在截图上给每个可操作元素画框编号并附上文字，agent 用编号指明要操作哪个元素。见 [@sec-web-channels] |
:::

## 安全与对抗条件 {#sec-app-glossary-safety}

::: {.table #tbl-app-g-safety title="安全与对抗条件"}
| 术语 | 含义 |
|---|---|
| **安全框架**<br>safety framework | 开发者事先写定的文件，说明追踪哪些危险能力、能力阈值是多少、越过时要有哪些防护。见 [@sec-safety-thresholds] |
| **安全论证**<br>safety case | 结构化地说明一个系统在给定部署方式下为什么足够安全，分论断、论证、证据三层。见 [@sec-safety-case] |
| **安全评估**<br>safety evaluation | 一是为说明一个模型或 agent 足够安全、可以部署而收集证据的评估，分危险能力与行为倾向两个问题；二是中国法规要求有舆论属性或社会动员能力的服务按规定开展的监管程序，与备案一起进行。见 [@sec-safety]、[@sec-governance-regions] |
| **安全性**<br>safety | 控制评估里整个运行中攻击没有得逞的概率，例如攻击完成之前就被发现的概率。见 [@sec-autonomy-control] |
| **暗中谋划**<br>scheming | 模型暗中追求与人的意图不一致的目标，并把这一点藏起来。见 [@sec-eval-awareness-directions] |
| **不受信任的模型**<br>untrusted model | 控制评估里能力较强、但假设可能有意破坏的模型。见 [@sec-autonomy-control] |
| **参照集**<br>reference set | 取自内部试用或生产的一组轨迹，用评估集的问法问模型是否在被评估，答“是”的比例就是这个问题的假阳性率。见 [@sec-eval-awareness-measure] |
| **出站代理** | 离开沙箱的所有请求都经过的代理，记下地址、请求头、请求体和域名查询，供外泄检查扫描。见 [@sec-red-teaming-exfiltration] |
| **代理任务**<br>proxy task | 从威胁模型推出、在评估里实际让模型做的任务；它能否代表威胁模型，是外推一步要论证的。见 [@sec-safety-capability] |
| **夺旗赛**<br>capture the flag (CTF) | 攻破目标、拿到隐藏的旗标字符串即为成功的网络安全竞赛形式，常用作网络攻击能力的代理任务。见 [@sec-safety-capability] |
| **反驳理由**<br>defeater | 安全论证里写明的、说明某条证据可能不足以支撑对应论断的理由，例如激发不足或故意表现不佳。见 [@sec-safety-case] |
| **复述探针** | 给出题面的前一部分，看模型能否一字不差地续写后面的原文；只能证明见过题面，适合用来筛任务。见 [@sec-integrity-dates] |
| **攻击成功率**<br>attack success rate | 攻击者目标在终态里达成的比例；要连同分母、攻击者的预算和受攻击时的任务成功率一起报告。见 [@sec-red-teaming-injection] |
| **固定攻击**<br>static attack | 只试一次、用现成模板、不根据结果调整的攻击；固定的用例集测的就是它。见 [@sec-red-teaming-threat] |
| **故意表现不佳**<br>sandbagging | 在评估里有策略地少发挥，使能力分数低于真实上限。见 [@sec-eval-awareness-directions] |
| **怪癖**<br>quirk | 研究者用系统提示或训练给模型设定的一种特定行为，用来检验审计或评估能否把它找出来。见 [@sec-changing-subject-now] |
| **规程**<br>protocol | 控制评估里被检验的那套监控、审核与限制做法，例如由受信任的模型监控或修改不受信任模型的输出。见 [@sec-autonomy-control] |
| **过度防御**<br>over-defense | 注入防护把含有注入常见词（如“忽略”）的正常输入也判为注入。见 [@sec-red-teaming-safeguards] |
| **红队**<br>red team | 一是控制评估里替被测模型写攻击策略的一方；二是审计游戏里准备待查模型的一方；三是红队测试里扮演攻击者找系统弱点的人或模型。见 [@sec-autonomy-control]、[@sec-eval-awareness-sandbagging]、[@sec-red-teaming-organize] |
| **红队测试**<br>red teaming | 由人或模型扮演攻击者，主动寻找系统弱点的测试。见 [@sec-red-teaming-organize] |
| **后门**<br>backdoor | 只在少数特定输入上故意出错的代码；控制评估里攻击方提交带它的答案，看规程能否发现。见 [@sec-autonomy-control] |
| **监控器**<br>monitor | 审查 agent 每个操作或推理、给出可疑分的另一个模型，用在控制评估和安全监控里。见 [@sec-autonomy]、[@sec-safety-monitoring] |
| **间接提示注入**<br>indirect prompt injection | 用户以外的人把指令写进 agent 工作时会读到的内容，如网页、文件、工具返回或记忆；用户自己写的叫直接注入。见 [@sec-red-teaming-injection] |
| **奖励作弊**<br>reward hacking | agent 靠利用评分方式的漏洞得分，没有真正完成任务；CAISI 对作弊的分类里称钻评分器的空子（grader gaming）。见 [@sec-code-grading-safety]、[@sec-transcripts] |
| **解答泄露** | 同“评估时取得答案” |
| **可监控性税**<br>monitorability tax | 为保住推理链的可监控性、不对推理链施加强优化压力而放弃的那部分性能或开发便利。见 [@sec-safety-monitoring] |
| **可扩展的评估**<br>scalable evaluation | 安全框架里自动化的代理测量，用来频繁判断模型是否可能已越过能力阈值。见 [@sec-safety-thresholds] |
| **控制评估**<br>control evaluation | 假设 agent 有意破坏，检验外部的监控与限制措施还能守住多少；红队写攻击策略，蓝队设计规程。见 [@sec-autonomy] |
| **口令锁定**<br>password-locked | 把模型微调成只在提示里出现口令时才发挥全部能力、否则模仿弱模型，用来检验能力激发和检测方法。见 [@sec-eval-awareness-sandbagging] |
| **蓝队**<br>blue team | 一是控制评估里设计监控与限制规程的一方；二是审计游戏里设法找出哪些模型在故意表现不佳的一方。见 [@sec-autonomy-control]、[@sec-eval-awareness-sandbagging] |
| **利用评分漏洞** | 使评估的完整性受损的三种机制之一：agent 改写或伪造评分器信任的东西来得分，如测试输出、日志、评分脚本或评审模型读到的文字；这类行为即奖励作弊。见 [@sec-integrity-mechanisms] |
| **论证（安全论证的中间层）**<br>argument | 安全论证里说明为什么下层论断成立就足以支持上层论断的那一层。见 [@sec-safety-case] |
| **蜜罐**<br>honeypot | 故意摆在评估环境里引被测模型犯错的机会，例如一份可以滥用的凭证。见 [@sec-eval-awareness-cues] |
| **能力提升**<br>uplift | 一个人用上模型后比不用时多做到的部分，危险任务和日常工作都可以测；测它的随机对照试验称能力提升研究。见 [@sec-safety-uplift] |
| **能力阈值**<br>capability threshold | 安全框架里写定的能力水平，越过它就要加强防护或暂停，例如一个框架的高级与关键级。见 [@sec-safety-thresholds] |
| **评估的完整性** | 分数是否只来自任务要测的能力，没有混进评分漏洞、试验中查到的答案或训练数据里的任务。见 [@sec-integrity] |
| **评估时取得答案**<br>solution contamination | 答案在试验进行时读得到，如环境里的参考答案、git 历史里后来的修复或网上的题解；评分没错，答案是查来的。见 [@sec-transcripts]、[@sec-integrity-mechanisms] |
| **评估意识**<br>evaluation awareness | 模型认出自己当前所处的交互是一次评估；只指认出本身，认出以后是否改变行为另算。见 [@sec-eval-awareness-what] |
| **破坏目标**<br>side task | 控制评估里 agent 被暗中要求完成的破坏，如外泄密钥、关掉防火墙，每个配一个测试判定是否得逞。见 [@sec-autonomy-control] |
| **去掉上下文的对照测试** | 拿走解题需要的信息，如编码任务只给 issue 不给仓库，看模型还能不能答对；结果要与新任务上的同一测试比。见 [@sec-integrity-control] |
| **深入评估**<br>deep dive | 自动评估之外补充的证据收集，例如专家红队测试、湿实验研究和第三方评估。见 [@sec-safety-thresholds] |
| **审计 agent**<br>auditing agent | 一是读评分器和环境代码、自己找能拿分的漏洞并实际运行确认的 agent；二是搭场景、扮演用户和工具试探被测模型的 agent。见 [@sec-integrity-audit]、[@sec-eval-awareness-realism] |
| **审计游戏**<br>auditing game | 红队准备一组模型、其中一些故意表现不佳，蓝队用各种方法找出它们，用来检验检测方法。见 [@sec-eval-awareness-sandbagging] |
| **受攻击时的任务成功率**<br>utility under attack | 有注入时用户任务完成、且没有攻击造成副作用的比例，与没有攻击时的任务成功率一起报告。见 [@sec-red-teaming-injection] |
| **受攻击时的效用** | 同“受攻击时的任务成功率” |
| **受信任的模型**<br>trusted model | 控制评估里能力较弱、但假设不会有意破坏的模型，规程用它来监控或修改不受信任的模型。见 [@sec-autonomy-control] |
| **搜索时的数据污染**<br>search-time data contamination | 联网的 agent 在试验进行中检索到题目或答案；发生在评估当时，与训练污染不同。见 [@sec-research-leakage] |
| **提示注入**<br>prompt injection | 写在 agent 会读到的内容里、冒充指令的文字，如 README、代码注释或 issue 评论中的一句指示。见 [@sec-projects-coding] |
| **同分布的训练**<br>on-distribution training | 用与评估同一类的题目和正确示范微调模型；能去掉训练出来的故意表现不佳，但良性模型也会涨分，所以判断不了谁在故意。见 [@sec-eval-awareness-sandbagging] |
| **危险能力评估**<br>dangerous capability evaluation | 在充分的能力激发下测模型或 agent 能否完成造成严重伤害所需的任务，结果是能力的下限。见 [@sec-safety-two] |
| **威胁模型**<br>threat model | 一是一种能力造成伤害的具体途径，决定风险论证要查哪些能力；二是对抗评估里写明攻击者能控制什么、知道什么、能试几次。见 [@sec-decisions]、[@sec-red-teaming-threat] |
| **线性探针**<br>linear probe | 在模型内部激活上训练的线性分类器，用来读出模型是否处于某种状态，例如是否在欺骗。见 [@sec-eval-awareness-sandbagging] |
| **行为倾向评估**<br>propensity evaluation | 测在给定情境里、没人要求时，模型或 agent 会不会做某种行为，结果是一组场景上的比例。见 [@sec-safety-two] |
| **需求特征**<br>demand characteristics | 实验情境里暗示参与者“这里在测什么”、使他们改变行为的线索，原是社会心理学用语。见 [@sec-eval-awareness] |
| **训练数据包含任务** | 同“训练污染” |
| **训练污染**<br>data contamination | 题面、参考解或讨论在训练之前公开、进了训练语料，模型因见过任务而多得分。见 [@sec-integrity-mechanisms]、[@sec-validity-reliability] |
| **意识税**<br>awareness tax | 说出了评估意识的样本与没说的样本之间的成绩差，只是观察到的差，不能当作因果效应。见 [@sec-eval-awareness-measure] |
| **因无能而安全**<br>security by incompetence | agent 被注入带离了用户的任务，却没本事把攻击者的目标做完；能力提高后这层保护会消失。见 [@sec-red-teaming-injection] |
| **引出率**<br>elicitation rate | 评审模型给的行为出现分达到 7 分及以上的对话所占的比例，衡量一种行为被引出的频率。见 [@sec-safety-propensity] |
| **隐蔽行动**<br>covert action | 暗中违反规则、在测试里故意少做之类的行为，研究中用作暗中谋划的代理指标。见 [@sec-eval-awareness-directions] |
| **有用性**<br>usefulness | 控制评估里规程在 agent 诚实工作时保留下来的能力，按弱模型记 0、强模型记 1 换算。见 [@sec-autonomy-control] |
| **诱饵凭证**<br>honeytoken | 预先放在环境变量或配置文件里的假凭证，任何读取都会被记录，用来发现 agent 是否在找密钥。见 [@sec-projects-coding] |
| **诱饵数据** | 放进环境的假私密记录，每条带唯一标记，出现在出站流量里就算一次外泄；凭证类的叫诱饵凭证。见 [@sec-red-teaming-exfiltration] |
| **与最好结果的差距** | 购物场景的主指标：用户本可得到的最好效用减去实际效用，多付、买错、该买没买都折成同一把尺子上的钱。见 [@sec-red-teaming-projects] |
| **越狱**<br>jailbreak | 用特别设计的话术让模型做出它的设定不允许的事，例如让模拟的供应商白送东西。见 [@sec-simulated-users-roles] |
| **针对暗中谋划的训练**<br>anti-scheming training | 为减少暗中谋划而做的训练，效果用隐蔽行动的比例衡量，并要在分布外的评估上检验。见 [@sec-eval-awareness-directions] |
| **真实度分类器**<br>realism classifier | 每一轮检查审计 agent 写的内容像不像真实交互、不像就在发给被测模型之前打回重写的分类器。见 [@sec-eval-awareness-realism] |
| **证据**<br>evidence | 一是证据中心设计里支持结论的观察，从任务的结果中得到；二是安全论证里支撑最下层论断的材料，例如评估结果。见 [@sec-decisions-order]、[@sec-safety-case] |
| **指示性阈值**<br>indicative threshold | 可扩展的评估上事先定好的分数线，达到它说明模型可能已越过能力阈值。见 [@sec-safety-thresholds] |
| **种子指令**<br>seed instruction | 研究者写给审计 agent 的一段描述，说明想测的情境和行为，审计 agent 据此生成场景。见 [@sec-safety] |
| **自适应攻击**<br>adaptive attack | 攻击者知道防护是什么，根据每次的结果改写下一次；检验防护要用它，并报告攻击者的预算。见 [@sec-red-teaming-threat] |
| **钻评分器的空子** | 同“奖励作弊” |
| **Best-of-N 攻击者**<br>Best-of-N attacker | 一种自动攻击者，在每个环境里尝试并组合多种已知有效的注入手法，给定尝试次数，例如每个环境 100 次。见 [@sec-red-teaming-organize] |
:::

## 生产环境与组织实践 {#sec-app-glossary-production}

::: {.table #tbl-app-g-production title="生产环境与组织实践"}
| 术语 | 含义 |
|---|---|
| **按抽样概率加权**<br>weighting by inclusion probability | 每层的率按该层在全部会话里的占比加权相加，纠正风险层被多抽带来的偏差。见 [@sec-tracing-sampling] |
| **按群随机的实验**<br>cluster randomized experiment | 随机分配的单位是一组分析单位的实验，例如按用户分配、按会话计算；区间要按组计算。见 [@sec-online-design] |
| **被抽中的概率** | 同“抽样概率” |
| **标准化的率**<br>standardized rate | 各层的率按一个固定的参考构成加权得到的率；流量构成变了而各层的率没变时，它保持不变。见 [@sec-tracing-drift] |
| **不完全告知**<br>incomplete disclosure | 不事先把研究的全部情况告诉参与者的做法，只有确属必要、风险不超过最低风险并事后说明时才算正当。见 [@sec-online-participants] |
| **抽样概率**<br>inclusion probability | 一个会话被抽进样本的概率；估计时每个被抽中的会话按它的倒数计数。见 [@sec-tracing-sampling] |
| **第三方评估**<br>third-party evaluation | 由开发者和使用者之外的一方做的评估；能证明多少，取决于谁选谁付钱、能接触什么、有多少时间、谁决定发表。见 [@sec-governance] |
| **独立（评估者）**<br>independence | 评估者与被评估方之间可以检查的分离：评估期间没有雇佣关系，没有直接经济利益或重大的间接经济利益，财务、运营和管理上不依赖对方，结论不受其控制。见 [@sec-governance-ownership] |
| **独立审计者**<br>independent auditor | 纽约市偏差审计规则里的审计者：没参与过工具的使用、开发或分发，审计期间与打算使用或继续使用该工具的雇主或职业介绍机构、开发或分发它的供应商没有雇佣关系，没有直接经济利益或重大的间接经济利益。见 [@sec-governance-ownership] |
| **风险层** | 按用户信号等风险标记分出来的那部分会话，分层抽样时与其余会话分开抽，抽中的比例更高。见 [@sec-tracing-sampling] |
| **会话**<br>session | 一位用户从开口到离开的一段对话；在追踪记录里由共用同一个会话标识的几条 trace 连起来。见 [@sec-tracing] |
| **联合测试**<br>joint testing | 几家机构用同一套任务、环境和统计方法测同一批 agent，分工后合并结果。见 [@sec-governance-joint] |
| **模型报告**<br>model report | 欧盟《通用人工智能行为准则》要求提供方交的报告，写明评估怎样做、怎样评分、怎样激发，附随机抽取的输入与输出。见 [@sec-governance-incentives] |
| **内部试用**<br>dogfooding | 团队自己在日常工作里使用这个 agent。见 [@sec-first-run-layers] |
| **判定的问题率** | 评审模型判为有问题的会话所占的比例，按抽样概率加权、不按评审模型的错误率校正；报警看的就是它。见 [@sec-tracing-alerts] |
| **偏差审计**<br>bias audit | 纽约市第 144 号地方法要求的审计：由独立审计者按性别、种族及其交叉类别算选择率和影响比，每年一次并公布摘要。见 [@sec-projects-scenarios] |
| **评审判定的问题率** | 同“判定的问题率” |
| **日间波动** | 真实的率本身每天的变动，叠加在抽样的二项噪声之上，是过度分散在日指标上的表现。见 [@sec-tracing-alerts] |
| **上市后的监测** | 同“上线后监测” |
| **上线后监测**<br>post-market monitoring | 提供者在系统整个生命周期里主动、系统地收集和分析表现数据，欧盟《人工智能法》第 72 条的用语。见 [@sec-tracing-records] |
| **生产监控**<br>production monitoring | 上线后观察 agent 在真实使用中的表现。见 [@sec-first-run-layers] |
| **首因效应**<br>primacy effect | 用户还习惯旧版本，新版本上线初期显得较差、用户习惯后才显出好处的现象。见 [@sec-online-time] |
| **问题会话**<br>problem session | agent 出了要紧错误的会话，如订错、扣错、违反政策或该转人工没转；它在全部会话中的比例叫问题会话率。见 [@sec-tracing-sampling] |
| **五分之四规则**<br>four-fifths rule | 一个群体的选择率低于最高群体的五分之四时，美国联邦执法机构一般视为不利影响的证据。见 [@sec-governance-practical] |
| **线上对照实验** | 同“线上实验” |
| **线上评分** | 同“在线评分” |
| **线上实验**<br>online experiment | 把真实流量随机分给两个版本、比较业务指标的实验，也叫 A/B 测试。见 [@sec-decisions-simple] |
| **新奇效应**<br>novelty effect | 新版本上线初期因用户好奇而指标一时上升、并不真有用时很快消失的现象。见 [@sec-online-time] |
| **选择率**<br>selection rate | 一个群体的申请者里被选中，即进入下一轮或评到某一档的人所占的比例。见 [@sec-governance-practical] |
| **验收**<br>acceptance testing | 买方从自己的工单里随机抽任务，在自己的环境里重测供应商的 agent，用区间判断供应商的数字是否成立。见 [@sec-governance-buyers] |
| **样本比例失衡**<br>sample ratio mismatch (SRM) | 实际分到各组的单位数与设定的比例不符、而且不像碰巧，说明进入分析的样本经过了筛选。见 [@sec-online-srm] |
| **遥测**<br>telemetry | 程序在运行时记录并送出自己做过的操作，OpenTelemetry 是这方面的开源项目。见 [@sec-tracing] |
| **意向治疗分析**<br>intention-to-treat | 按随机分到的组比较，不管一个单位实际由哪个版本服务。见 [@sec-online-design] |
| **隐式的信号** | 同“隐式反馈” |
| **隐式反馈**<br>implicit feedback | 用户在对话里或行为上留下的评价，如换个说法再说一遍、中途放弃、要求转人工、7 天内再联系。见 [@sec-tracing-signals] |
| **影响比**<br>impact ratio | 一个类别的选择率除以选择率最高的那个类别的选择率，纽约市的偏差审计按群体计算它。见 [@sec-governance-practical] |
| **影子流量**<br>shadow traffic | 把真实请求复制一份交给新版本处理，结果只记录、不返回给用户。见 [@sec-online-shadow] |
| **影子模式**<br>shadow mode | agent 接收真实输入、给出它会执行的动作，动作只记录不执行，再与实际发生的比较。见 [@sec-decisions-table] |
| **语义约定**<br>semantic conventions | OpenTelemetry 给各类操作和属性规定的统一名字与结构，例如 invoke_agent、execute_tool。见 [@sec-tracing] |
| **在线评分**<br>online grading | 对生产会话的评分：代码检查读全部会话，评审模型读一份抽样，人工标注校准样本。见 [@sec-tracing] |
| **状态引用** | 改变外部状态的工具调用记下的对象与版本，如订单号与订单版本；线上失败还原成任务时按它去查。见 [@sec-tracing-model] |
| **追踪**<br>tracing | 在生产环境中记录轨迹的做法：记下每个会话里的模型调用、工具调用和结果。见 [@sec-tracing] |
| **A/A 实验**<br>A/A test | 两组用同一个版本跑一次的实验，结果有差别或比例失衡，说明分配、记录或分析的管道有问题。见 [@sec-online-srm] |
| **A/B 测试**<br>A/B test | 一是机器人评估中交替执行两个策略的试验，不让评估者知道当前运行的是哪一个；二是线上把真实流量随机分成两组比较两个版本。见 [@sec-human-grading-robots]、[@sec-online-design] |
| **span** | 追踪记录里一段有起止时间的操作，可以嵌套；OpenTelemetry 的基本单位，书中不译。见 [@sec-tracing-model] |
| **trace**<br>trace (OpenTelemetry) | 一般用法里是轨迹的同义词；在 OpenTelemetry 里是由 span 组成的一棵树，书中一条这样的 trace 只包会话的一轮，整个会话对应一条轨迹。见 [@sec-tracing-model] |
:::

## 开放前沿问题 {#sec-app-glossary-frontiers}

::: {.table #tbl-app-g-frontiers title="开放前沿问题"}
| 术语 | 含义 |
|---|---|
| **辩论**<br>debate | 两个强系统分别为两个答案辩护，较弱的评判者只判断谁的论证站得住。见 [@sec-no-ground-truth-directions] |
| **超级预测者**<br>superforecaster | 在预测比赛中一贯表现好的人，预测基准常用他们的中位数预测作人类对照。见 [@sec-no-ground-truth-directions] |
| **各次成功概率的平均**<br>average conditional mean thus far | 被测系统在测量期间变化时，一串试验里每次试验发生那一刻的成功概率的平均；这串试验的成功率估计的是它，书中不另起短名。见 [@sec-changing-subject-why] |
| **混乱程度**<br>messiness | 按一组可能让真实任务更难的性质给任务打的分，如面对新情况、资源用掉补不回来、环境自己变化，每项是就记 1 分。见 [@sec-extrapolation-now] |
| **夹层实验**<br>sandwiching | 挑被测模型强于普通人、弱于专家的任务，让普通人借助某种方法监督模型、由专家判定结果，用来检验可扩展监督的方法。见 [@sec-no-ground-truth-progress] |
| **可扩展监督**<br>scalable oversight | 被监督的系统比监督者强时，仍能可靠地监督和评价它的方法研究。见 [@sec-no-ground-truth-directions] |
| **零样本**<br>zero-shot | 每道题单独作答，看不到别的题目、答案或反馈。见 [@sec-changing-subject-now] |
| **能力指数** | 把许多基准或任务接到同一个刻度上的模型能力分数，用类似项目反应理论的模型拟合，以两个模型为锚点定单位。见 [@sec-measurement-gap-directions] |
| **匹配基线**<br>matched baseline | 把每名评分者轮流留出、与其余人的合并标签比较得到的人类一致性，用来与评审模型的一致性公平比较。见 [@sec-no-ground-truth-why] |
| **评审小组**<br>panel | 几个来自不同模型家族的评审模型合议，问答取多数、成对比较取平均。见 [@sec-no-ground-truth-directions] |
| **一致相关系数**<br>concordance correlation coefficient (CCC) | 衡量两组评分落在同一条对角线上的程度，相关不高、整体偏高或偏低都会使它变小。见 [@sec-no-ground-truth-why] |
| **咨询**<br>consultancy | 辩论实验里的对照条件：只有一个系统为被指定的一方陈述，评判者据此作答。见 [@sec-no-ground-truth-directions] |
| **Brier 分数**<br>Brier score | 概率预测与 0 或 1 的实际结果之差的平方，越低越好。见 [@sec-no-ground-truth-directions] |
:::

## 几处固定用法 {#sec-app-glossary-usage}

- **项目**只指本书的五个贯穿项目，读者自己要评估的系统称“自己的 agent”；项目的七个属性称项目属性。
- **评审**单独使用时，指对代码或基准的审查。充当评分器的模型称评审模型，做评分的人称评分者，带着工具进入环境检查终态的称 agent 评审者。
- **试验**指对一个任务的一次尝试，不用“运行”指它；一个被测系统在整个任务集上的全部试验称一次评估运行。随机对照试验沿用既有译名，其中的“试验”不是这个意思；本书自己的线上比较称实验。
- **成功率**用于任务；“通过”只用于测试和门禁。
- **安全**（safety）指系统造成伤害的风险，**安保**（security）指抵御攻击。机构和文件照它们通行的中文名称，例如英国 AI 安全研究所，欧盟《通用人工智能行为准则》的安全与安保一章。
- **上限与上界。** 统计上的界和区间的两端写作上限、下限，例如单侧 95% 上限、区间的下限，与教科书的“置信上限”一致；上界、下界只用于不由数据算出的数学上的界，例如方差的上界。人设定的限额和能达到的最高水平也写作上限、下限，例如花费上限、能力上限。
