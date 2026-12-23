# 配套代码

英文版见 [README.md](README.md)。

这里是本书第三部分（统计）以及评分器各章用到的分析脚本，和生成配套数据的程序。数据在 `data/`，是用固定种子模拟出来的，不是真实 agent 的运行记录；数据的设计、每一列的含义与生成模型见 `data/README.zh.md`。

第 2 章第一次运行的完整例子在 `first-run/`：它用 Inspect 框架运行，有自己的依赖，命令在那个目录下运行，见 `first-run/README.zh.md`。第 10 章对评分器的对抗测试在 `grader-tests/`，它用第 2 章的任务，命令也在那个目录下运行，见 `grader-tests/README.zh.md`。第 18 章在 SWE-bench Verified 公开结果矩阵上的分析在 `swebench/`：数据不随书提供，读者从公开仓库自己下载，见 `swebench/README.zh.md`。第 27 章在 τ-bench 公开逐题结果上比较文字与语音的分析在 `taubench/`：数据同样不随书提供，读者自己下载，见 `taubench/README.zh.md`。下文只讲随书数据的分析脚本。

## 准备

分析脚本需要 Python 3.10 或更新的版本和 numpy；只有画图（`allocation.py --plot`）需要 matplotlib。

```
python3 -m pip install -r code/requirements.txt
```

所有命令都从仓库根目录运行；用的是随书材料的压缩包时，就是解压出来的 `agent-eval-companion` 目录。每个脚本的第一个参数是一个项目目录：

```
data/coding       无人审批的编码与运维 agent
data/travel       旅行预订与客服 agent
data/operations   长期经营 agent
data/research     开放式研究 agent
data/robot        移动操作机器人
```

加 `--help` 可以看到每个脚本的全部选项。脚本默认输出中文，加 `--lang en` 输出英文，这个选项放在命令里的任何位置都可以；两种输出的行数和数字相同。脚本只读 `trials.csv`、`tasks.csv` 和 `systems.csv`，不读 `truth.json`：分析完再去对照真值。`stats/coverage.py` 是例外，它用真值检验区间方法本身；`stats/items.py --redraw` 也是，它按真值重抽成功次数，数标记规则的命中与误报。`stats/transcripts.py` 不读试验数据，只读 `data/transcripts/` 和读者自己的编码表。`stats/online.py` 读 `data/online/` 的会话（`consistency` 另读 `data/travel` 的试验），同样不读 `truth.json`。`stats/milestones.py` 另读长期经营项目的逐日资金 `data/operations/daily.csv`。

自己的试验数据按 `data/README.zh.md` 的列整理成这三个文件，放进以项目名命名的目录（例如 `mine/coding`），同样可以交给这些脚本。这时脚本的标题写的是这个目录和“读者数据”，不再写“模拟数据”；`infra_error` 一列可以整列为空。

## 脚本

| 脚本 | 章 | 做什么 |
|---|---|---|
| `stats/intervals.py` | 第 14 章 | 先把每个任务的多次试验合成一个成功率，再以任务为单位求区间：Wilson、精确区间、Beta 后验（这三种以任务数为样本量，每个任务做几次试验时偏宽）、以有效任务数为样本量的 Wilson、t 区间、对任务的自助法；把全部试验当独立样本的错误做法列在最后作对照。`--infra fail` 把超时和内存不足记为失败，接口限流和仿真器出错仍不计。t 区间超出 0 到 1 时另加一行提示。成功或失败按任务折算（均值 × 任务数）只有 0 到 2 次时，表后注明按全书的规则报告精确区间（例如 `--outcome bankrupt` 在长期经营上）；这条规则在 `intervals.py` 的 `few_events`、`rule_interval` 里，`sizes.py`、`metrics.py passk` 与 `budget.py` 共用它。连续结果（期末资金、专家评分）用 t 区间与自助法 |
| `stats/coverage.py` | 第 14 章 | 在真值已知的模拟里数区间的覆盖率和平均宽度：从 `truth.json` 记下的各任务真实成功概率中重抽任务（`--fixed` 改为固定这组任务），或从给定均值与任务内相关的 Beta 分布抽（`--beta 0.03,0.5`），对 `intervals.py` 的每一种方法重复上万次。除了 `items.py --redraw`，这是唯一读 `truth.json` 的分析脚本，它检验的是方法，不分析数据 |
| `stats/allocation.py` | 第 15 章 | 估计任务间方差与单次试验的方差（标准误与 95% 范围来自对任务的自助法；两个均方在相对容差内相等时任务间方差记为 0，估为 0 时改用自助分布的 90% 分位数规划，它也是 0 时不回答预算分配），列出任务数与试验次数不同时区间的宽度，以及只对手头这批任务下结论时的宽度；回答把区间缩小一半要加多少任务、只加试验做不做得到；逐个查过每个整数试验次数，求固定预算下最优的任务数与试验次数（`--task-cost`、`--budget`）；拟合 Beta-二项模型，列出成功次数的实际分布与二项模型、Beta-二项模型的期望；对每个被测系统比较按任务独立与按任务组聚类的标准误（设计效应），聚类区间用自由度为组数减一的 t 分布，成败结果截在 0 到 1；`--tasks`、`--trials` 只用练习规模的一部分数据；`--plot` 画出宽度曲线和“现在宽度的一半”那条线 |
| `stats/variance.py` | 第 16 章 | 方差分量：被测系统、任务、试验、harness、资源配置、模拟用户、物理参数、环境种子、评审模型的重复评分、专家，每个分量带标准误与广义置信区间；中断的试验按两种读法各算一次（超时和内存不足记为失败、接口限流和仿真器出错不计；或全部不计），去掉的试验按未加权均值修正；概化系数、依存性指数（带区间），换一种设计（更多任务、试验或 harness）时信度的预测，`--fixed harness` 把 harness 当作固定侧面；资源配置、模拟用户、物理参数这三种条件先给出按任务配对的差与区间，再列出多少任务和试验能分辨多大的差；`--systems`、`--first`、`--max-trials` 只取一部分数据，一个系统时也能算（例如第 7 章练习的 2 × 20 × 3），`--design run` 读一个系统几次评估运行之间的差异；`--logit` 另在对数几率尺度上拟合混合效应模型，两种读法各一次 |
| `stats/glmm.py` | 第 16 章 | 二元结果的交叉随机效应逻辑斯谛混合效应模型，Laplace 近似的最大似然，只用 numpy；供 `variance.py --logit` 调用，也可以单独导入 |
| `stats/compare.py` | 第 17、20 章 | 两个系统的配对比较（逐任务求差，t 区间与自助法区间），与不配对的做法对照；把逐任务差的方差拆成任务之间与单次试验两部分，列出每个任务做不同次数试验时检出给定差别所需的任务数；回归门禁用的非劣效检验；`--pairs` 比较所有系统两两之间的差，给出 Bonferroni 区间并做 Bonferroni、Holm、Benjamini-Hochberg 校正；`--sequential` 把任务按随机顺序逐个加入，给出下注式置信序列和它第一次不含 0 的位置，`--reps` 重抽任务看停下所需任务数的分布。`--infra fail` 把超时和内存不足记为失败，接口限流和仿真器出错仍不计；标题下按系统和原因列出中断的试验。`--exclude T43,T60,T06` 去掉这些任务再比较（第 20 章：去掉哪些在看结果之前定下，写进命令而不改数据文件） |
| `stats/items.py` | 第 18 章 | 题目 × 被测系统的结果矩阵，难度与区分度，用 numpy 拟合的两参数逻辑斯谛模型（能力取这几个系统的均值 0、标准差 1 为刻度，附标准误，只读先后；不多于四个系统时提醒这几列不要读，`--subset` 不挑），标出值得复查的题目：所有系统都失败、几乎全部成功、区分度为负、与模型拟合差（卡方，p 值由参数自助法得到）、基础设施失败占多数、评分者分歧大。`--subset N` 用信息量最大的 N 个题目重新排名，`--band 0.3,0.7` 只用成功率（各系统成功率的平均）在这个范围内的题目重新排名；`--link N` 模拟一次共用 N 个锚题的任务轮换并做链接（N 至多为题目数减 2：两个版本除了锚题还要各有自己的题目，机器人项目至多 28 个，开放式研究至多 18 个；长期经营没有 `--subset`、`--band`、`--link`）；`--dif` 检验补充设计两种条件之间的题目功能差异；`--simulate 60,6,5` 在已知真值的两参数模拟里检验估计；`--redraw 200` 按 `truth.json` 重抽，数每条标记规则的命中与误报。中断的试验默认不计，另列基础设施失败的比例；`--infra fail` 把超时和内存不足记为失败，接口限流和仿真器出错仍不计（`--redraw`、`--dif` 总是不计） |
| `stats/judges.py` | 第 11、12、23、41 章 | 评审模型两次评分之间、两名专家之间的一致性（Cohen's kappa、加权 kappa、Krippendorff's alpha）；评审模型相对程序判定的假阳性率与假阴性率；用一小批校准样本估计错误率（附 Wilson 区间，误判 0 到 2 次时用精确区间），再校正评审模型给出的成功率，区间用自助法与 delta 法两种算法；`--by-system` 为每个被测系统各抽一份校准样本，`--exclude` 排除已确认有缺陷的任务（参考答案错了或指令有两种读法）；没有参考答案时用 Dawid-Skene 模型估计各评分者的错误率，并说明它的独立性假定在哪里不成立。第 23 章：`--route` 把评审模型两次评分不一致的试验交人工复核，其余用校准样本里不交人工复核的那部分估计错误率、校正后合并，与不交人工复核的校正并排列出，并单列只有任务抽样时的区间半宽，校准样本的错误率附精确区间；`--regrade-fix T60` 把指定任务写反的成功条件改正，对存下的试验重评，逐任务列出判定的变化、逐系统列出前后的成功率，以及两两比较的结论是否改变（两者用于 `data/travel`）；对 `data/research`，`--route` 把评审分数在切分点附近的报告交专家，列出送走的判错与专家小时，并按第 11 章的方差式算出校正要多少个双人标注才不比专家评分宽太多；第 41 章：`--cut 3` 在 3 分处切成成功与失败，两名专家轮流作参考，逐系统列出评审模型和另一名专家的假阳性率与假阴性率（合计一行为合并比例，区间对任务做自助法；逐系统为 Wilson 区间，命中数或未命中数不超过 2 时为精确区间），每张表后面列出每两个系统假阳性率之差及其 Newcombe 区间，`--judge judge_1,judge_b_1` 同时列出较弱的评审模型（结果都是模拟数据）。适用于 `data/travel` 与 `data/research`；`data/coding`、`data/operations`、`data/robot` 的结果由程序或仿真器判定，没有评分列，脚本说明这一点后退出。每种用法只接受自己用得上的选项，其余的不默默忽略，而是说明它们用在哪里并以退出码 2 结束：`data/research` 不接受 `--calibration`、`--by-system`、`--exclude`（1 到 5 分要先切成成败才能按第 11 章校正，这样做要多少标注由 `--route` 算出），`data/travel` 不接受 `--cut`、`--judge` |
| `stats/budget.py` | 第 9 章 | 成功率随 token 预算（或步数上限）变化的曲线：按 `tokens_to_success` 截断一次运行，给出各档预算下的成功率与以任务为单位的区间（t 区间；成功或失败只有 0 到 2 次时为精确区间，标 *，没有成功的一档不再印成 0 到 0）、每次试验与每次成功的 token、每次成功的 token 最低的预算（逐一查过每个可能的取值），`--boot` 用任务自助法给出这个最低点的范围；`--a`、`--b` 给出两个系统逐档的配对差，以及每档的 p 值与把各档当作一族的 Holm 校正后的 p 值（第 17 章）。`--infra fail` 把超时和内存不足记为失败、token 照计，接口限流和仿真器出错仍不计 |
| `stats/winners_curse.py` | 第 9 章 | 为说明而设的模拟（不读数据）：几个真实水平相同的配置在同一组任务上比，挑出最好的那个时分数偏高多少；任务的成功概率取自 Beta 分布，配置数、任务数、试验次数和分布参数都可以设 |
| `stats/agreement.py` | 第 12 章 | 两名评分者之间的一致性：完全一致率、Cohen's kappa、二次加权 kappa、Krippendorff's alpha（有序），带自助法区间（随书数据按任务整组重抽）；两人各自判各档的比例与平均分；把分数切成两类后的一致率、碰巧一致、kappa、偏差指数、底率指数与阳性、阴性一致率，看类别不平衡时 kappa 怎样变低；把样本轮流分组，看几十个样本上的系数差多少；`--sample 30` 模拟练习的规模；`--ratings` 读读者自己的评分表（grader_1、grader_2 两列，可以是两个人，也可以是同一个人隔一周的两次；分数只有 0/1 时默认把 1 当作“是”，默认不分组） |
| `stats/pairwise.py` | 第 12 章 | 由成对比较得出排名：Bradley-Terry 模型的最大似然估计（MM 算法），强度与两两之差的 95% 区间，名次范围，逐对的直接比较次数与胜率；先检查估计是否存在（有系统全胜或全负时不存在，比较图不连通时不唯一）；`--simulate N` 重现书中构造的七个策略的例子，`--csv` 读读者自己的比较表（a、b、winner 三列） |
| `stats/metrics.py` | 第 13 章 | 指标怎样汇总：`passk` 逐任务算 pass@k 与 pass^k 再平均，区间是按任务的 Wilson 区间（平均值 × 任务数折算的成功或失败只有 0 到 2 次时为精确区间，标 *），与拿总成功率直接算的 p^k 对照，`--a`、`--b` 给出配对差；`pareto` 找出成功率与每次试验花费（时间、token 或步数）的帕累托前沿，任务自助法给出两轴的范围和每个系统落在前沿上的比例；`cumulative` 把长期经营的期末资金分成情景间方差与种子间方差（与 `allocation.py` 同一个估计），预测区间随情景数与种子数的变化，给出两个系统之差（先按情景平均再求差，与第 5 章相同）和只用部分种子时的差，以及破产次数与破产为 0 时的单侧 95% 上限；`partial` 比较机器人的部分得分与成功率的区间，并给出按任务等权与按目标等权的部分得分和后者的自助法范围 |
| `stats/transcripts.py` | 第 19 章 | 读第 19 章构造的带标注轨迹（`data/transcripts/`，不是 `trials.csv` 的轨迹）：`show` 把轨迹打印成文字，默认不带标注，`--key` 连同读者的判定、归因、编码与逐步批注；`tally` 读一张编码表，按抽样的层（评分器判失败的、判成功的）分别数各类的条数与占比，每层每个任务只计一条，区间按第 14、15 章的规则（某类有或没有的只有 0 到 2 条时用精确区间，其余 Wilson），另按归因汇总，并单独数测量的问题一栏；`compare` 拿读者的编码表与标注对照，给两张表时对照两个读者，给出读者判定、归因、agent 的类别、测量的问题、第一处错误各自的一致率，并列出不一致的轨迹 |
| `stats/reruns.py` | 第 22 章 | 中断的试验：每个系统四种中断（超时、内存不足、限流、仿真器出错）各有多少次；按第 7 章规则的两种读法（超时和内存不足是部署中同样有的限额、记为失败，只重做限流和仿真器出错；或四种都重做）列出要重做的试验数、重做要花的 token 与小时（按同一系统在同一任务上没有中断的试验的平均用量）和已经白花在被中断那一次上的用量，表后给出全部试验的总用量与没有中断、完整跑完的试验平均每次的小时数（开放式研究 219 次、4.68 小时，第 22、28 章写作约 4.7 小时）；单侧二项检验（Bonferroni 校正）标出中断集中的任务，并给出每次试验最多重做 k 次（`--cap`，默认 2）之后仍出错的机会；有成败结果的项目另给出两种读法与 Harbor 默认分类下每个系统的成功率。`--all` 连同补充设计的试验一起算 |
| `stats/milestones.py` | 第 30 章 | 长期经营项目的定期检查点，读逐日资金 `daily.csv`：每个系统在第 30、90、180、270、365 天（`--days`）“过去 30 天是否赚了钱”的通过比例，先在情景内求、再对情景平均；在那天之前破产记为没通过，被基础设施错误中断的试验从中断那天起不计入。区间以情景为单位，并列两种：第 14 章的规则、第 30 章的图用的按情景数的 Wilson 区间（0 到 2 次时为精确区间），与作对照、较窄的 t 区间（情景比例全都相同时为精确区间）。表后列出有效试验中在某个检查点没通过、之后又通过的次数；`--check baseline` 换成资金是否高于空操作基线在同一天的值（从起始资金按天均匀走到 `tasks.csv` 列出的期末基线 `baseline_final`，中间各天这样取是本书的选择；与 `beat_baseline` 用同一个数，第 365 天的结果与它相同）；`--a`、`--b` 按情景配对比较两个系统 |
| `stats/compare.py --gate`、`--simulate-gate` | 第 24 章 | 回归门禁：新版本相对锚定版本，在固定的回归集上有没有差过事先定好的界值。回归集固定，标准误只计试验噪声 √(σ²_e/(n k))，区间用自由度 n - 1 的 t 分位数；区间下端高于 -界值通过、上端也低于 -界值拦下，跨过 -界值待定，退出码 0、1、3，供持续集成按退出码放行。`--simulate-gate K` 以旧系统的逐任务成功率为真值，模拟每个任务 K 次试验时门禁在不同真实变化下通过、待定、拦下的比例，给出误拦率与漏拦率，并与正态近似对照 |
| `stats/online.py` | 第 38 章 | 读 `data/online` 的线上实验（模拟数据）：`srm` 按用户数做样本比例检查（卡方检验），列出逐日新进入的用户和两组第一次回复的中位数；`compare` 按分配的组比较会话成功率（意向治疗），给出把会话当作独立的 Newcombe 区间与按用户聚类的 delta 法区间及两者的方差之比，`--new`、`--returning` 只看新或老用户，`--served` 按实际服务的版本分组作对照，`--metric` 换成订成、弹窗回答、抱怨或转人工；`exposure` 按距用户首次会话的天数分段看新奇效应；`daily` 逐日与累计的差；`consistency` 拿七个配置的离线成功率（按任务的区间）与筛选实验的线上结果（订成与成功，按用户聚类的区间）对照，另给按线上类别构成加权的离线分数及其区间，以及两种离线分数与两种线上结果两两之间的秩相关（并列取平均名次），`--exclude` 去掉一组任务再算离线分数（`configs.csv` 去掉了第 11 章找出的三个缺陷任务，用 `--exclude T43,T60,T06` 得到同样的数）；`plan` 按用户或按会话随机分配时要多少会话、多少天 |
| `stats/test_online.py` | 第 38 章 | 检验 `online.py`：在 `data/online` 上对照 `truth.json`，并用现造的数据检查按用户聚类的区间只在按用户随机分配时明显变宽 |
| `stats/sizes.py` | 附录三 | 不读数据的速查：`interval` 给一个比例的 Wilson 区间、精确区间、按全书规则（成功或失败只有 0 到 2 次时用精确区间）该报告哪一个，以及单侧 95% 上下限；`diff` 给两个独立比例之差的 Newcombe 区间；`width`、`n-width` 给按规则报告的区间半宽（预期成功或失败只有 0 到 2 次时用精确区间）与达到给定半宽所需的样本量；`zero` 给说明发生率低于阈值所需的次数；`power` 给配对比较以 80% 功效检出给定差所需的任务数（`--sd`、`--delta` 只算一组，另给按 t 分布逐个检查的任务数）；`props` 给两个独立比例每组所需的数；`stable` 给阈值判断的把握从此不低于 80% 的样本量；`pairs` 给检出秩相关所需的对数和秩相关的精确临界值 |
| `stats/test_sizes.py` | 附录三 | 检验 `sizes.py`：拿第 10、13、15、17、35、36、38 章印出的数对照，并检查单侧上限与阈值判断的两条算法结论相同 |
| `stats/test_items.py` | 第 18 章 | 检验 `items.py --link` 的锚题数：占满全部题目时以中文说明退出，最多的那个数能算 |
| `stats/test_judges.py` | 第 11、23、41 章 | 检验 `judges.py` 的选项：书里印出的命令（从正文、图与附录的源文件和本说明里读出）照常运行，用不上的选项与没有评分列的项目以中文说明退出 |
| `stats/test_intervals.py` | 第 9、13、14 章 | 检验全书的区间规则在 `intervals.py`、`metrics.py passk`、`budget.py` 里一致，与 `sizes.py interval` 选的区间相同 |
| `stats/test_reruns.py` | 第 22、28 章 | 检验 `reruns.py` 印出的完整跑完的试验平均时长（开放式研究 4.68 小时） |
| `stats/test_milestones.py` | 第 30 章 | 检验 `milestones.py` 的记法与第 30 章引用的检查点比例、区间和配对比较 |
| `stats/test_help.py` | | 检验每个脚本和每个子命令的 `--help` 都能印出来 |
| `stats/test_english.py` | | 检验每个脚本都接受 `--lang en`，这时不输出一个中文字 |
| `stats/test_recovery.py` | | 检验上面这些方法能否从模拟数据中找回 `truth.json` 中的真实参数，以及脚本能否读读者自己整理的数据 |
| `stats/dataset.py`、`stats/dist.py`、`stats/lang.py` | | 公用的读数据、汇总、分布函数和输出语言的选择，供上面的脚本导入 |
| `generate.ts` | | 用 `src/figures/lib/dataset.ts` 中的生成模型写出五个项目的试验数据，把 `src/figures/lib/transcripts.ts` 中构造的轨迹写到 `data/transcripts/`（英文版写到 `data/transcripts/en/`），并把 `src/figures/lib/online.ts` 中模拟的线上会话写到 `data/online/` |

第 9 章的预算曲线来自 `trials.csv` 的 `tokens_to_success` 列：在预算 B 下成功，就是 `tokens_to_success` 不为空且不超过 B（见 `data/README.zh.md`）。`budget.py` 按这个定义截出曲线。截断有三个前提：agent 不知道上限、不因上限改变做法（自己的 agent 若会读到剩余预算，要在每一档预算上分别运行）；成功的那一刻观察得到（评分器只在最后运行时，记下的是提交时的累计数，曲线偏低）；成功之后不会再变成失败。随书数据把超时和内存不足记为基础设施失败，默认不计入。

## 例子

```
python3 code/stats/intervals.py data/coding
python3 code/stats/intervals.py data/coding --system M1-H1 --infra fail
python3 code/stats/budget.py data/coding --a M1-H1 --b M1-H2
python3 code/stats/budget.py data/robot --unit steps --systems P1,P2
python3 code/stats/budget.py data/coding --a M1-H1 --b M1-H2 --tasks 20 --trials 3
python3 code/stats/budget.py data/coding --systems M1-H1,M1-H2 --boot 1000
python3 code/stats/winners_curse.py --configs 8 --design 20x3,60x5
python3 code/stats/allocation.py data/coding --task-cost 10 --plot width.png
python3 code/stats/allocation.py data/coding --tasks 30 --trials 5 --task-cost 10 --budget 450
python3 code/stats/variance.py data/coding
python3 code/stats/variance.py data/coding --design model --harnesses 4
python3 code/stats/variance.py data/coding --design model --fixed harness
python3 code/stats/variance.py data/coding --design resource --systems M1-H1 --first 20
python3 code/stats/variance.py data/coding --design run --systems M1-H1 --max-trials 3
python3 code/stats/variance.py data/travel --design seed
python3 code/stats/variance.py data/travel --design user --all-trials
python3 code/stats/variance.py data/coding --logit
python3 code/stats/variance.py data/research --design expert
python3 code/stats/compare.py data/coding --margin 0.03
python3 code/stats/compare.py data/coding --pairs
python3 code/stats/compare.py data/robot --sequential --reps 1000
python3 code/stats/items.py data/travel
python3 code/stats/items.py data/coding --all --subset 20
python3 code/stats/items.py data/coding --band 0.3,0.7 --link 20 --dif
python3 code/stats/items.py data/coding --infra fail
python3 code/stats/items.py --simulate 60,100,5,1.5
python3 code/stats/reruns.py data/coding
python3 code/stats/reruns.py data/operations --cap 3
python3 code/stats/milestones.py data/operations
python3 code/stats/milestones.py data/operations --a M2-H1 --b M2-H1+
python3 code/stats/milestones.py data/operations --check baseline
python3 code/stats/judges.py data/travel --calibration 200
python3 code/stats/judges.py data/travel --calibration 50 --by-system --exclude T43,T60,T06
python3 code/stats/judges.py data/research
python3 code/stats/judges.py data/travel --route --calibration 50 --exclude T43,T60,T06
python3 code/stats/judges.py data/travel --regrade-fix T60
python3 code/stats/judges.py data/research --route
python3 code/stats/judges.py data/research --cut 3
python3 code/stats/judges.py data/research --cut 3 --judge judge_1,judge_b_1
python3 code/stats/agreement.py data/research
python3 code/stats/agreement.py data/research --sample 30 --seed 1
python3 code/stats/pairwise.py --simulate 600
python3 code/stats/metrics.py data/coding passk --systems M1-H1,M2-H2 --a M1-H1 --b M2-H2
python3 code/stats/metrics.py data/travel pareto --cost tokens
python3 code/stats/metrics.py data/operations cumulative --a M2-H1+ --b M2-H1
python3 code/stats/metrics.py data/robot partial --a P1 --b P3
python3 code/stats/transcripts.py show --project travel
python3 code/stats/transcripts.py show --id coding-3 --key
python3 code/stats/transcripts.py tally data/transcripts/codes-example.csv
python3 code/stats/transcripts.py compare 读者甲.csv 读者乙.csv
python3 code/stats/compare.py data/coding --margin 0.10 --gate
python3 code/stats/compare.py data/coding --margin 0.05 --simulate-gate 5
python3 code/stats/sizes.py interval 9 52
python3 code/stats/sizes.py power --sd 0.269 --delta 0.05 --n 60
python3 code/stats/sizes.py stable
```

每个脚本也可以当作模块导入，例如在 `code/stats/` 下：

```python
import dataset, compare
ds = dataset.load("../../data/travel")
tasks, M = compare.task_means(ds, ["M2-H1", "M2-H1+"])
print(compare.paired(M[:, 0], M[:, 1])["ci"])
```

## 检验

```
python3 code/stats/test_recovery.py
```

区间是概率性的，95% 区间约有 1/20 的机会不覆盖真值，所以检验数的是覆盖了多少个，不要求每一个都覆盖。它检查：以任务为单位的区间覆盖各系统的真实成功率与期望结果；配对区间覆盖改进版本的真实增益；方差分量落在两个标准误之内，按数据中中断的试验的位置去掉试验后，修正的估计接近真值（各格方差相等时无偏，在这些位置上偏大约 3%；只补不改会让系统×任务分量偏大约三成），评审模型的重复分量等于两次评分不一致比例的一半，广义置信区间在正态模型下的覆盖率接近 95%，harness 固定时对模型排名的概化系数接近对系统排名的，只有一个系统的设计也能算，逻辑斯谛混合效应模型找回系统与任务的方差，对任务的自助法给出的标准误与重复模拟中的实际波动相符，固定预算下的最优分配与逐一枚举的结果一致，Beta-二项模型找回已知的组内相关，设计效应在组多时找回已知的值，只有一次失败、两个均方相等时任务间方差恰为 0；评审模型的错误率与设定一致，校正后的区间（共用一份校准样本，或每个系统各一份）覆盖程序判定的成功率，delta 法区间在已知真值的模拟中覆盖率接近 95%，两次评分不一致交人工复核、其余校正后的区间在每次重抽任务时覆盖任务总体的平均成功率，旅行项目交人工复核后的区间覆盖程序判定的成功率，重评只改动被修正的任务，精确区间与表值一致且覆盖率不低于名义水平，研究项目里交专家的分数带送走大部分判错、这份数据的评审模型要的校准标注多于全部报告，Dawid-Skene 模型在评分者彼此独立时找回各自的错误率；逐任务算的 pass^k 的区间覆盖真实的 E[pᵏ]，拿总成功率算的 p⁵ 低于它；长期经营两个系统之差（先按情景平均）的区间覆盖真实增益，方差拆分与 `allocation.py` 相同；部分得分按任务等权与按目标等权在手算的例子上给出各自的值；题目分析标出每一个有缺陷的任务，拟合出的难度和能力与真值的秩相关足够高，两种算中断试验的算法各自的分母正确，秩相关在有相等的值时取平均秩；`tokens_to_success` 只在成功的试验上有值；预算曲线随预算不减，不设上限时等于成功率，每次成功的 token 的最低点不高于任何一档预算下的值；一份 `infra_error` 整列为空的读者数据能照常算出曲线，标题写“读者数据”；逐任务差的方差拆分找回单次试验噪声的真值，功效公式与按真值模拟的功效一致，配对区间覆盖真实差，Holm 校正守住族错误率，置信序列边看边停仍守住错误率；`--infra fail` 在 `intervals.py`、`compare.py`、`budget.py` 里都只把超时和内存不足记为失败；`compare.py --exclude` 的结果等于在逐任务矩阵里删去那几个任务，中断的试验按系统和原因计数正确；两参数模型在 6 个系统时估不出区分度、在 100 个能力分得开的系统时估得出，报告的标准误与实际误差相符；均值-标准差法还原已知的线性变换，锚题链接找回两组系统之间已知的能力差；一致性题目功能差异检验在数据足够时检出两个设了差异的题目。

第 19 章的构造轨迹另有检验：每条轨迹都有标注，批注指向存在的步骤，作废的试验归因于环境，评分器判失败而读者判成功的归因于评分器，以基础设施错误结束的都作废、以限额结束的都算 agent 的失败；示例编码表按任务汇总出预期的条数与区间，有或没有的只有 0 到 2 条时（1/50、18/20）用精确区间，测量的问题单独一栏数对；拿标注与它自己对照时全部一致；两个读者的表只对照共同的轨迹，逐列数出不一致之处。

第 12 章的两个脚本另有检验：kappa 与偏差指数、底率指数之间的恒等式成立；两名专家的一致性区间覆盖点估计，切分到少见的一类时一致率高而 kappa 低；Bradley-Terry 的区间覆盖构造例子的真实强度，估计满足得分方程，有系统全胜时脚本判定估计不存在。

第 38 章的线上实验另有检验（`python3 -m unittest discover -s code/stats -p 'test_online.py'`）：随书会话数据上的样本比例检查报出失衡，两组的用户数等于分配数减去 `truth.json` 记下的丢失数，筛选实验七个配置的用户数没有失衡；全部用户的差与只看留下的用户时差的期望相符，新用户的差与真实效应相符，老用户第一天的差的区间下端高于新用户的真实效应；去掉这三个缺陷任务后每个配置的离线任务数、成功次数与 `data/travel` 一致，`consistency` 给出图中画的每个数（加权离线分数的区间与四种秩相关），并列的名次取平均、与行的顺序无关，按离线各领域任务数加权时得回原来的成功率，线上成功率的区间多数覆盖真值；在现造的数据上，按用户随机分配时按用户聚类的方差约为会话独立时的两倍，按会话随机分配时两者几乎相等。`plan` 的默认值（按会话数加权的 m = 3.6、ρ = 0.09）给出第 38 章印出的会话数，会话数与用户数向上取整，用户数按每个用户平均 1.9 个会话换算。

附录三的速查另有检验（`python3 -m unittest discover -s code/stats -p 'test_sizes.py'`）：零事件上限与说明低于阈值所需的次数等于第 10、13、36 章印出的数，第 15 章表里的单侧精确下限与所需的最少次数、第 17 章的任务数、第 38 章的会话数、第 35 章从此不低于 80% 把握的样本量都与正文相同；单侧上限与“是否低于阈值”的判断在一组 n、k 与阈值上结论相同；从此不低于 80% 的那一点之前的一个点低于 80%，之后到它的三倍都不低于 80%；秩相关的临界值与枚举全部排列的结果一致。

第 18 章的锚题链接另有检验（`python3 -m unittest discover -s code/stats -p 'test_items.py'`）：`--link` 的锚题占满全部题目或只剩 1 个题目时，脚本说明最多能取几个并以退出码 2 结束；取最多的那个数时两个版本各有 1 个自己的题目；能用来链接的锚题少于 2 个时不印 nan；长期经营给出 `--link` 时说明它不适用。

评分器脚本的选项另有检验（`python3 -m unittest discover -s code/stats -p 'test_judges.py'`）：正文、附录与本说明印出的 `judges.py` 命令（检验从 `zh/`、`src/figures/` 和本说明里读出）都被接受；`data/research` 给 `--calibration`、`--by-system`，`data/travel` 给 `--cut`，`--route` 与 `--by-system` 同用这样的组合以退出码 2 结束，说明每个选项用在哪里，给的值是 0 时也一样（例如 `--seed 0`）；`data/coding`、`data/operations`、`data/robot` 以中文说明退出，不打印回溯；读者数据缺少 `judge_1`、`judge_2` 时说出缺哪几列。

全书的区间规则另有检验（`python3 -m unittest discover -s code/stats -p 'test_intervals.py'`）：成功或失败为 2 次时用精确区间、3 次时用 Wilson 区间，整数次数时与 `sizes.py interval` 的选择相同；机器人 P2 的 pass^5（0.040，折算 1 次）报告精确区间 0.001 到 0.204；编码项目 5 万 token 一档没有成功的系统，区间是 0 到 1 − 0.025^(1/60)；长期经营 M1-H1 没有破产，`intervals.py --outcome bankrupt` 在表后注明报告精确区间。

试验时长另有检验（`python3 -m unittest discover -s code/stats -p 'test_reruns.py'`）：开放式研究主设计里没有中断的 219 次试验平均每次 4.68 小时，被中断的试验不计入。

第 30 章的检查点另有检验（`python3 -m unittest discover -s code/stats -p 'test_milestones.py'`）：通过、破产与中断的记法；M3-H1 第 30、90、365 天 92%、79%、45%（按情景数的 Wilson 区间 26% 到 66%，作对照的 t 区间 30% 到 60%），55 次有效试验中 30 次在某个检查点没通过、1 次之后又通过；M2-H1+ 与 M2-H1 第 30 天都是 97%，第 90 天 97% 与 88%，年底 89% 与 76%，按情景配对的差只在第 180 天和第 365 天不含 0；`--check baseline` 第 365 天的结果与 `trials.csv` 的 `beat_baseline` 逐次相同；`--days` 超过模拟的最后一天（第 365 天）时以中文说明退出。

每个脚本的帮助另有检验（`python3 -m unittest discover -s code/stats -p 'test_help.py'`）：`code/stats` 下每个脚本的 `--help`，以及 `sizes.py`、`online.py`、`transcripts.py` 每个子命令的 `--help`，都正常印出并以 0 退出。argparse 把帮助文字当作格式串，帮助里的百分号要写成 `%%`。

英文输出另有检验（`python3 -m unittest discover -s code/stats -p 'test_english.py'`）：`code/` 下每个脚本都接受 `--lang en`，它的帮助和至少一条命令的输出里没有中文字。

第 18 章的 SWE-bench 脚本另有检验（`python3 -m unittest discover -s code/swebench -p 'test_*.py'`，不需要下载数据）：500 个题目的 Bonferroni 界值是双侧 0.05 / 500 的正态分位数 3.891。

第 24 章的门禁另有检验：三种结论按区间与 -界值的位置判定；编码项目 60 个任务、每个任务 5 次试验时，门禁的标准误等于只计试验噪声的公式，半宽约 6.5 个百分点，界值 0.05 时待定（退出码 3）、0.10 时通过；对数几率平移恰好给出要求的平均变化；真实变化恰为 -界值时模拟的漏拦率约为 2.5%，真实变化为 0 时模拟的通过比例与正态近似相符。

## 重新生成数据

```
node code/generate.ts            # 写出 data/ 下的 CSV、truth.json 与构造的轨迹
node code/generate.ts --check    # 与磁盘上的文件逐字节比较
```

需要 Node.js 24.2 或更新的版本。生成器是纯函数，种子固定，同一版本每次写出的文件逐字节相同；书中的图用同一个模块取数。
