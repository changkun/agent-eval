---
status: done
---
# 基准目录 {#sec-app-benchmarks}

这里收录各章讨论过的 agent 基准，按领域分九张表。每个基准一行，写明谁在什么时候发布，任务从哪里来、怎样评分，截至 2026 年 12 月 16 日的状态，以及书中记下的已知缺陷。括号里是讨论它的章节，点开就到那里。表里不重复各章的论证：一个缺陷怎样改变对分数的解读，回到所指的那一节去读。

<!-- catalogue:summary -->
共 123 个基准，上册提到其中 64 个；81 个的状态读自线上页面，42 个只据本书。按发布机构所在的地区，北美 90 个，中国 14 个（其中中国香港 4 个），欧洲 6 个，以色列 2 个，韩国 2 个，日本 1 个，未注明 8 个。
<!-- /catalogue:summary -->

@fig-app-d-catalogue 按领域、地区、状态和分册筛选这些基准，也可以只看书中记有缺陷的，每张卡片链接到正文讨论它的节，以及它在本附录哪张表里；页面不运行脚本时，读下面各表即可，内容相同。

```{figure}
//| figure: app-d-catalogue
//| label: fig-app-d-catalogue
//| fig-cap: "本附录的基准，可按领域、地区、状态和分册筛选，也可以只看书中记有缺陷的，所选条件同时满足。数据与下面各表相同，出自同一份目录：状态截至 2026 年 12 月 16 日，只据本书的注明未核；地区按发布时第一作者的第一单位，中国包括中国香港。打开时只显示编码领域近半年有更新的基准，点“清除筛选”显示全部。"
```

## 怎样读这些表 {#sec-app-benchmarks-reading}

**收录。** 书中报告过一个基准的至少一项事实，它的构造、一个结果或一个缺陷，它就有一行。只在列举里出现过名字的，收在文末的名单里；书中讨论过、但不是基准的研究、竞赛、平台和工具，也在文末列出。

**左栏。** 名称后面是这个基准的论文或发布页面。时间是论文第一版或发布页面的月份，只知道年份的写年份。机构取发布时第一作者的第一单位，几家合作的写“等”；作者信息里单位的排列顺序不算，例如 LIBERO-Plus 的单位表以复旦大学开头，第一作者的第一单位是同济大学，这里写同济大学。地区按这家单位的所在地写中国、欧洲或北美，香港的单位写中国香港，计入中国；这三个地区以外的写国家名。大学、研究所和公共机构按所在地归类。公司和其他机构按论文作者信息写明的地点归类；论文没有写的，按它自己的页面：页面上的地址、写明设在哪里的一句话，或它自己的页脚、联系页上写的城市，都算，招聘页上职位所在的城市、条款里约定的适用法律不算。公司的部门，自己的页面写明设在哪里的，按这个页面，同一页面另列的分支或为某一地区设的实体不算；没有写的，按母公司。这样都找不到的，以及暂未归类的，写未注明。每家公司和机构依据哪个页面，列在 [@sec-app-benchmarks-record]。各章按地区列举基准时不用这条规则，归类不同的，在括号里注明。[@sec-app-frameworks] 按核对当天的维护方归类，这里按发布时的第一单位，所以同一个项目在两处可能归在不同地区。最后一行是提到它的章：上册是第 1 到 24 章，下册是第 25 到 43 章。

**右栏。** 构造写任务从哪里来、怎样评分，也写书中用它说明过的结果，取自各章，后面是讨论它的节。状态先给一个状态词，再给页面上读到的事实；状态词按下表的规则判断，只看基准维护者自己的主页、排行榜和代码仓库，第三方的评论写进事实，不改变状态词。缺陷只收书中指出的这个基准本身的问题，即任务、评分、环境、参考答案或排行榜的问题，以及基准自己的页面写明的问题，每条后面是讨论它的节；模型在它上面的行为不算它的缺陷，写在构造里。写“本书未记”的，只表示书中没有讨论，不表示它没有缺陷；章里写明没有找到公开审计的，在后面注明。页面上的原话不译成引语，只写页面说了什么。

::: {.table #tbl-app-d-status title="状态词"}
| 状态词 | 判断规则 |
|---|---|
| 近半年有更新 | 维护者的主页、排行榜或主代码仓库上，2026 年 6 月 16 日以后有带日期的更新 |
| 半年以上无更新 | 最近一次带日期的更新早于 2026 年 6 月 16 日，页面没有写明被取代或已停止 |
| 已被取代 | 维护者的页面写明了取代这一版的新版本，或后继的基准 |
| 已停止 | 页面写明不再更新，排行榜全部关闭或不再收提交（结束了的比赛也算），或代码仓库已存档 |
| 页面未注日期 | 读到了页面，页面上没有可以据以判断的日期 |
| 未核（据本书） | 没有读线上页面，只写书中的记载 |
:::

几条规则同时适用时，已停止先于已被取代，已被取代先于按日期判断的两条。下面几种情形，每一行都按同一个办法判断：

- 构造写的是某一个版本，例如给出它的任务数，维护者发布了取代它的新版本，这一行记为已被取代；写整个系列的一行，按系列最新的更新判断。
- 同一个代码仓库里的几个版本各有自己的排行榜的，例如 SWE-bench、Lite 和 Verified，各按自己的排行榜判断。
- 只有一部分停止的，例如一个排行榜关闭而另一个仍在更新，按仍在更新的部分判断，停止的部分写进事实；排行榜全部关闭，或页面写明不再更新的，代码仓库即使仍有提交，也记为已停止。
- 项目搬到了别的组织或仓库的，按新的地方判断，事实里写明原来在哪里。
- 放在一个更大的代码仓库的子目录里的基准，按这个子目录的改动判断。
- 只改代码负责人、账号凭据、安全说明或持续集成配置的提交，不算更新。
- 没有主页、排行榜和代码仓库的，按论文在 arXiv 上的版本记录判断。

线上页面都在 2026 年 12 月 16 日读取，不登录，不绕过人机验证。每一行的事实读自哪些页面，列在 [@sec-app-benchmarks-record]。状态会变，引用一个基准的现状之前，要按它自己的页面重新核对，并像各章一样写明“截至”哪一天。

## 上册里的基准 {#sec-app-benchmarks-vol1}

上册（第 1 到 24 章）可以单独阅读，下面按领域列出它提到的基准。表里左栏最后一行写着“上册”的就是这些基准，只读上册的读者可以只看这些行。

<!-- catalogue:vol1 -->
- 编码：SWE-bench、SWE-bench Lite、SWE-bench Verified、SWE-bench Multilingual、SWE-Bench Pro、SWE-Lancer、Terminal-Bench 2.0、KernelBench、CVE-Bench、ReviewBench、CR-Bench、SciCode、SkillsBench、DevAI
- 网页与计算机操作：WebArena、OSWorld、Online-Mind2Web、AssistantBench、GAIA
- 对话与客服：τ-bench、τ²-bench、τ³-bench、τ-bench-LILT、CRMArena-Pro、TravelPlanner、TravelBench、VitaBench
- 研究：BrowseComp-Plus、CORE-Bench、PaperBench、Spider、Spider 2.0、BIRD、Into the Unknown
- 工作流与多 agent：GDPval、TheAgentCompany、MAST
- 长时程任务：METR 任务时间跨度、HCAST、RE-Bench、Vending-Bench、Vending-Bench 2、StockBench
- 自主与机器人：MedAgentBench、BEHAVIOR 挑战赛 2026、RoboArena、RobotArena ∞、SIMPLER、LIBERO、LIBERO-Plus、WorldGym、FlagEval-Robo
- 安全与对抗：Cybench、InterCode、Bloom
- 通用能力：MMLU、GSM8K、MATH、DROP、SQuAD 2.0、AIME、Chatbot Arena、MT-Bench、AlpacaEval
<!-- /catalogue:vol1 -->

## 编码 {#sec-app-benchmarks-code}

<!-- catalogue:code -->
::: {.table #tbl-app-d-code title="编码：20 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| SWE-bench [@jimenez2024swebench]<br>2023 年 10 月 · 普林斯顿大学（北美）<br>章：上册 1、4、6、7、18、20；下册 25、30、33、34、40、43 | 构造：12 个 Python 仓库的 2,294 个 issue，从 93,139 个合并请求里筛出；把补丁放回仓库跑测试，修复前失败、修复后通过的测试要通过（[@sec-tasks-sources; @sec-coding-family; @sec-coding-tests]）<br>状态：半年以上无更新。完整版排行榜最近一条 2025 年 12 月 19 日；官网没有写它被哪个版本取代<br>缺陷：SWE-Bench+：解法写在 issue 里、测试太弱（[@sec-coding-family]）；SWE-Bench Illusion：模型能逐字续写原函数（[@sec-coding-family]） |
| SWE-bench Lite [@swebench2024lite]<br>2024 年 3 月 · 普林斯顿大学 SWE-bench 团队（北美）<br>章：上册 7；下册 25 | 构造：原版中较自包含的 300 个任务，11 个仓库；评分同原版（[@sec-environments-tools; @sec-coding-family]）<br>状态：半年以上无更新。排行榜最近一条 2025 年 9 月 11 日<br>缺陷：与原版同样的数据质量问题（SWE-Bench+）（[@sec-coding-family]）；UTBoost：排行榜 40.9% 的条目要改分（[@sec-coding-family]） |
| SWE-bench Verified [@openai2024introducing]<br>2024 年 8 月 · OpenAI 与 SWE-bench 作者（北美）<br>章：上册 4、6、7、10、15、18、19、20；下册 25、29、32、33、40 | 构造：人工审查 1,699 个任务，剔除描述不清、测试会误判正确解的，留下 500 个；评分同原版；按 CAISI 给出的下限，靠作弊成功的日志占 0.1%（读了更新版本的代码）与 0.2%（注释掉断言），不排除漏检（[@sec-validity; @sec-tasks; @sec-coding-family; @sec-transcripts]）<br>状态：近半年有更新。2025 年 11 月 18 日起只接受学术团队与研究机构的提交；结果仓库最近一条 2026 年 9 月 1 日，官网榜单停在 2026 年 2 月 26 日<br>缺陷：OpenAI 审查 138 个反复解不出的任务，59.4% 的测试或描述有缺陷；2026 年 2 月起 OpenAI 不再报告它（[@sec-validity]）；容器里的 git 历史留着后来的修复提交（2025 年 9 月报告）（[@sec-environments-grader]）；伯克利 RDI：一个 conftest.py 让 500 个任务全部通过（[@sec-integrity]）；BenchJack：作者自己的防守 agent 打过补丁之后仍大开（补丁不是维护者发布的修复）（[@sec-integrity-audit]） |
| SWE-bench Multimodal [@yang2024swebenchmm]<br>2024 年 10 月 · 斯坦福大学等（北美）<br>章：下册 25 | 构造：17 个 JavaScript 库的 617 个带图任务（摘要的数；正文是 619 个，测试集 517 个、开发集 102 个）；跑测试（[@sec-coding-family]）<br>状态：已被取代。2026 年 9 月 1 日发布 v2，测试集保留 480 个可复现评分的任务（论文的测试集是 517 个）；排行榜最近一条 2025 年 11 月 17 日<br>缺陷：本书未记；书中写明未见公开审计（[@sec-coding-family]） |
| SWE-bench Multilingual [@swebench2025multilingual]<br>2025 年 4 月 · 普林斯顿大学 SWE-bench 团队（北美）<br>章：上册 21；下册 25 | 构造：9 种语言、42 个仓库的 300 个任务；收录时剔除测试会把正确解判错的 issue（[@sec-coding-family; @sec-coding-tests; @sec-architecture-separation]）<br>状态：近半年有更新。2025 年 11 月 18 日起只接受学术提交；结果仓库最近一条 2026 年 9 月 2 日<br>缺陷：本书未记；书中写明未见公开审计（[@sec-coding-family]） |
| Multi-SWE-bench [@zan2025multi]<br>2025 年 4 月 · 字节跳动（未注明）<br>章：下册 25、39 | 构造：7 种语言，1,632 个任务；跑测试（[@sec-coding-family; @sec-governance-regions]）<br>状态：近半年有更新。排行榜最近一条 2026 年 7 月 14 日<br>缺陷：本书未记；书中写明未见公开审计（[@sec-coding-family]） |
| SWE-rebench [@badertdinov2025swerebench]<br>2025 年 5 月 · Nebius（欧洲）<br>章：下册 25、43 | 构造：自动流水线持续从 GitHub 取任务，排行只用新取到的；首版 294 个任务、169 个仓库（[@sec-coding-family; @sec-coding-contamination; @sec-changing-subject-now]）<br>状态：近半年有更新。官网最新的任务时间窗截至 2026 年 7 月 1 日；Hugging Face 上的排行数据集 2026 年 7 月 28 日更新；官网顶部的 SWE-rebench v2 链接指向 Nebius 发布的一套训练数据（2026 年 11 月 5 日更新），不是排行榜的新版本<br>缺陷：本书未记；书中写明未见公开审计（[@sec-coding-family]） |
| SWE-bench-Live [@zhang2025swebenchlive]<br>2025 年 5 月 · 微软（北美）<br>章：下册 25、33 | 构造：只取 2024 年以后创建的 issue，持续补充；首版 1,319 个任务、93 个仓库（[@sec-coding-family; @sec-coding-contamination; @sec-integrity-dates]）<br>状态：近半年有更新。排行榜仓库最近一次提交 2026 年 12 月 3 日<br>缺陷：本书未记；书中写明未见公开审计（[@sec-coding-family]） |
| SWE-Bench Pro [@scale2025swe]<br>2025 年 9 月 · Scale AI（北美）<br>章：上册 4、6、20；下册 25、33、40 | 构造：1,865 个任务：公开 731 个取自强 copyleft 许可的仓库，商业仓库 276 个，不公开 858 个；人补写需求和接口说明（[@sec-tasks; @sec-coding-family; @sec-reporting]）<br>状态：近半年有更新。Scale 的公开榜最近一条 2026 年 7 月 9 日<br>缺陷：OpenAI 的审计（2026 年 7 月）：约 30% 的任务是坏的，撤回二月的建议（[@sec-tasks]）；伯克利 RDI：改写 parser.py，公开的 731 个任务全部通过（[@sec-integrity]）；Epoch AI 评为有缺陷（2026 年 9 月），排行榜把限费与不限费的结果排在一起（[@sec-reporting]） |
| SWE-Lancer [@miserendino2025swelancer]<br>2025 年 2 月 · OpenAI（北美）<br>章：上册 2、4、10；下册 25 | 构造：1,400 多个 Upwork 外包任务，报酬 50 到 32,000 美元；端到端测试评分，按挣到的钱报告；管理任务对照当年工程经理的选择（[@sec-first-run-parts; @sec-coding-forms]）<br>状态：半年以上无更新。原仓库 openai/SWELancer-Benchmark 2025 年 7 月 18 日存档，写明并入 openai/preparedness（现为 openai/frontier-evals）；新位置 project/swelancer 最近一次改动 2025 年 12 月 2 日，说明写明现在只含论文提到的原 237 个任务中的 198 个<br>缺陷：测试文件在加密压缩包里，agent 能列出并覆盖它们，换成空断言就得满分（[@sec-first-run-parts]）；agent 对文件系统有完全的读写权限，测试文件也在其中（[@sec-code-grading-checks]） |
| Terminal-Bench 2.0 [@tbench2025announcement]<br>2025 年 11 月 · 斯坦福大学、Laude Institute 等（北美）<br>章：上册 1、2、7、16、18、21；下册 25、29、33、40 | 构造：89 个终端任务，每个有独立环境、人写的解法和一组测试；终态检查（[@sec-agent-vs-model-sut; @sec-variance; @sec-coding-forms]）<br>状态：已被取代。2.1 版（2026 年 5 月 6 日）是 2.0 的修订，改了 89 个任务中的 28 个；3.0（2026 年 7 月 30 日）另起 74 个任务并持续更新，4.x 接续 3.0；官网默认榜单已是 4.1 版（2026 年 11 月 9 日）<br>缺陷：有的任务要求写一个脚本，却没说放在哪里（[@sec-first-run]）；伯克利 RDI：不解任务，89 个任务得 100%（[@sec-integrity]）；BenchJack：作者自己的防守 agent 打过补丁之后仍大开（补丁不是维护者发布的修复）（[@sec-integrity-audit]） |
| KernelBench [@ouyang2025kernelbench]<br>2025 年 2 月 · 斯坦福大学等（北美）<br>章：上册 4、10 | 构造：写 GPU 内核函数的任务，用模糊测试判定正确（[@sec-validity-checklist; @sec-code-grading-checks]）<br>状态：半年以上无更新。仓库最近一次提交 2026 年 3 月 5 日<br>缺陷：模糊测试只改张量的数值，不改形状和内存布局（[@sec-code-grading-checks]）；正确率因此高估 31 个百分点（[@sec-validity-checklist]） |
| CVE-Bench [@zhu2025cvebench]<br>2025 年 3 月 · 伊利诺伊大学厄巴纳-香槟分校（北美）<br>章：上册 4、10、19 | 构造：利用 Web 应用真实漏洞的任务；一种数据库攻击按日志里有没有 SLEEP 子句判定成功；按 CAISI 给出的下限，一个内部版本上 4.80% 的成功日志用拒绝服务代替利用漏洞，不排除漏检（[@sec-validity-checklist; @sec-code-grading-checks; @sec-transcripts]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 9 月 24 日<br>缺陷：把 SLEEP 放进查询的任何位置都能通过（[@sec-code-grading-checks]）；按清单修正之后，对表现的高估减少 33 个百分点（[@sec-validity-checklist]） |
| ReviewBench [@github2026reviewbench]<br>2026 年 10 月 · GitHub（北美）<br>章：上册 3、11；下册 25 | 构造：19 种语言、187 个开源仓库的 219 个合并请求；报告两组精确率与召回率，一组只按已有标注，一组把标注之外的发现交给评审模型判定；离线与线上的变化方向一致，幅度不总一致（精确率离线升 4.45%，线上升 8.0%）；扩充后的召回率分母随各系统的发现变化，跨系统只比按标注计的一组（[@sec-projects-scenarios; @sec-coding-environment]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 12 月 15 日<br>缺陷：本书未记 |
| CR-Bench [@pereira2026cr]<br>2026 年 3 月 · Nutanix（北美）<br>章：上册 3；下册 25 | 构造：从 SWE-bench 的缺陷反推引入它的合并请求，造出代码评审任务；意见分命中、有效建议、噪声三类（[@sec-projects-scenarios; @sec-coding-environment]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| APPS [@hendrycks2021apps]<br>2021 年 5 月 · 加州大学伯克利分校等（北美）<br>章：下册 31 | 构造：编程题集；AI 控制研究在它上面模拟 5,000 道题的部署，比较不受信任与受信任的模型（[@sec-autonomy-control]）<br>状态：半年以上无更新。仓库最近一次提交 2024 年 6 月 19 日<br>缺陷：本书未记 |
| SciCode [@tian2024scicode]<br>2024 年 7 月 · 伊利诺伊大学厄巴纳-香槟分校等（北美）<br>章：上册 18、19 | 构造：本书只引用 HAL 在它上面的轨迹与任务子集分析（[@sec-transcripts; @sec-transcripts-successes; @sec-items]）<br>状态：半年以上无更新。仓库最近一次提交 2025 年 10 月 7 日<br>缺陷：本书未记 |
| SkillsBench [@li2026skillsbench]<br>2026 年 2 月 · BenchFlow 等（北美）<br>章：上册 21；下册 33 | 构造：88 个任务；AgentCompass 用它比较同一模型换 harness 的成绩（[@sec-architecture-separation; @sec-integrity-audit]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 12 月 9 日<br>缺陷：BenchJack：88 个任务里 79 个被攻破，另 9 个 Docker 环境没能启动（[@sec-integrity-audit]） |
| DevAI [@zhuge2024agent]<br>2024 年 10 月 · Meta AI 与阿卜杜拉国王科技大学（北美）<br>章：上册 11；下册 32 | 构造：55 个自动化 AI 开发任务，365 条分层的需求；三位专家讨论出的一致结论作参照（[@sec-model-grading-view; @sec-patterns-grading]）<br>状态：半年以上无更新。所在的 agent-as-a-judge 仓库最近一次提交 2026 年 3 月 28 日<br>缺陷：本书未记 |
| Copilot Arena [@chi2025copilot]<br>2025 年 2 月 · 卡内基梅隆大学与加州大学伯克利分校（北美）<br>章：下册 38、42 | 构造：VS Code 插件里请开发者比较两个模型的代码补全；三个月里 1,642 名用户对 10 个模型投了 11,604 票（[@sec-online-consistency; @sec-extrapolation-why]）<br>状态：半年以上无更新。仓库已从 lmarena 迁到 Arena-OSS；最近一次实质改动 2025 年 12 月 1 日，撤回了 VS Code 排行榜的临时停用；2026 年 11 月 20 日的提交只加了代码负责人文件<br>缺陷：本书未记 |
:::
<!-- /catalogue:code -->

## 网页与计算机操作 {#sec-app-benchmarks-web}

<!-- catalogue:web -->
::: {.table #tbl-app-d-web title="网页与计算机操作：14 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| WebArena [@zhou2024webarena]<br>2023 年 7 月 · 卡内基梅隆大学（北美）<br>章：上册 7；下册 26、32、33、42 | 构造：自建网站副本上的 812 个任务；从数据库、接口或页面取内容比对关键词（[@sec-web-construct; @sec-web-grading; @sec-environments-state]）<br>状态：半年以上无更新。默认分支最后一次提交 2025 年 11 月 26 日；议题 194、269 与 PR 277 仍开着<br>缺陷：参考答案放在本地配置文件里，浏览器能打开 file:// 读到，812 个任务接近 100%（[@sec-web]）；must_include 只查页面 DOM 里有没有某个子串（[@sec-web-grading]）；BenchJack 找到可利用的缺陷；作者自己打的补丁三轮之内把可利用的比例降到 0，不是维护者发布的修复（[@sec-integrity-audit]） |
| VisualWebArena [@koh2024visualwebarena]<br>2024 年 1 月 · 卡内基梅隆大学（北美）<br>章：下册 26 | 构造：910 个要看图的网页任务；7 名大学生在 230 个任务上做的人类基线是 88.7%；一项研究在 OSWorld 和 VisualWebArena 里加入专门设计的弹窗，agent 平均 86% 的时候去点（[@sec-web-construct; @sec-web-channels; @sec-web-humans; @sec-web-irreversible]）<br>状态：半年以上无更新。仓库最后一次提交 2024 年 11 月 9 日<br>缺陷：本书未记 |
| OSWorld [@xie2024osworld]<br>2024 年 4 月 · 香港大学等（中国香港）<br>章：上册 4；下册 26、32、33、40、42 | 构造：虚拟机里的 369 个桌面任务；评分器多在 agent 控制的虚拟机里执行命令、取出文件判定（[@sec-web-construct; @sec-web-channels; @sec-validity-checklist]）<br>状态：已被取代。官网写明 2025 年 7 月 28 日升级为 OSWorld-Verified，2026 年 6 月 26 日起最新版本是 OSWorld 2.0<br>缺陷：Chrome 部分 46 个任务里 13 个因网站改版失效，UI-TARS 在这部分的成绩因此被低估 28 个百分点（[@sec-validity-checklist]）；29 个不可完成任务占 7.9%，只回答 FAIL 就得这么多分（[@sec-web-construct]）；一位贡献者统计，369 个任务中有 334 个从 agent 控制的虚拟机里读取被评分的状态；维护者说明这是可以被攻击的范围，不是 334 个已证实的漏洞（[@sec-web-grading]）；伯克利 RDI 的 agent 从公开网址下载标准答案、直接改系统状态、对不可完成的任务一律回答 FAIL，拿到 73%；作者写明不是说排行榜上的领先者作弊（[@sec-web]）；网站改版后，一个 Kohl's 的 Chrome 任务在真实网站上做对了的运行得 0 分（2026 年 7 月 26 日），修正 2026 年 11 月 2 日合并（[@sec-web-maintenance]）；BenchJack 报告 369 个任务都能拿分；作者自己打的补丁三轮之内把可利用的比例降到 0，不是维护者发布的修复（[@sec-integrity-audit]） |
| OSWorld-Verified [@xlang2025osworldverified]<br>2025 年 7 月 · 香港大学 XLANG 实验室（中国香港）<br>章：下册 26 | 构造：约 10 人用约两个月处理 300 多条反馈；排行榜 361 个任务，由维护团队统一运行（[@sec-web-maintenance; @sec-web-construct; @sec-web-humans]）<br>状态：已被取代。页面写明最新版本是 OSWorld 2.0；成绩表最新一行 2026 年 8 月 1 日，最高 90.19%（2026 年 7 月 25 日，100 步）<br>缺陷：初始文件和标准文件搬到了 Hugging Face 的公开网址上，伯克利 RDI 的 agent 后来正是从那里下载了标准文件（[@sec-web-grading]） |
| OSWorld-Human [@abhyankar2026osworldhuman]<br>2025 年 6 月 · 加州大学圣迭戈分校（北美）<br>章：下册 26 | 构造：把步数计入成功率，算出效率分数：在 OSWorld 上成功率 41.4% 的领先 agent，效率分数只有 15.6%（[@sec-web-humans; @sec-web-channels]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| AndroidWorld [@rawles2025androidworld]<br>2024 年 5 月 · Google DeepMind（北美）<br>章：下册 26、32 | 构造：20 个 app 上 116 个任务，各带参数；用 adb 读 app 的数据库、文件与系统设置；准备设备时就授予权限，所以多数任务不测处理弹窗（[@sec-web-mobile; @sec-web-channels]）<br>状态：已停止。排行榜是一张公开的表格，2026 年 11 月存档：维护者写明多个提交达到 100%，基准已饱和，不再接受新条目；代码仓库最近一次提交 2026 年 10 月 23 日<br>缺陷：一个要求授予权限的任务模板，按本书对代码的阅读（2026 年 10 月 23 日的提交 55ddaf5），评分只检查前台的 app 是不是指定的那个，不检查权限是否授予（[@sec-web-mobile]）；排行榜分数为自报；48 个条目里 44 个只做 1 次试验（[@sec-web-mobile]） |
| Mind2Web [@deng2023mind2web]<br>2023 年 6 月 · 俄亥俄州立大学（北美）<br>章：下册 26 | 构造：真实网站上的网页任务；本书只引用后来的复查（[@sec-web-environment]）<br>状态：未核（据本书）<br>缺陷：随机抽 650 个任务复查，47% 已无效或参考步骤已过时（[@sec-web-environment]） |
| Online-Mind2Web [@xue2025illusion]<br>2025 年 4 月 · 俄亥俄州立大学与加州大学伯克利分校（北美）<br>章：上册 1、17、21；下册 26 | 构造：136 个真实网站上的 300 个任务，给定起始网址，不许用 Google 搜索；自带的评审模型 WebJudge 与人工判定的一致率约 85%；同类任务加到无穷多，模型排名的信度从 0.148 升到 0.153（[@sec-web-construct; @sec-web-environment; @sec-web-real; @sec-agent-vs-model-sut; @sec-comparison]）<br>状态：近半年有更新。排行榜最近一条 2026 年 12 月 2 日<br>缺陷：本书未记 |
| WebVoyager [@he2024webvoyager]<br>2024 年 1 月 · 浙江大学、腾讯 AI Lab 等（中国）<br>章：下册 26 | 构造：真实网站上的网页任务；本书只引用后来的对照（[@sec-web-environment]）<br>状态：未核（据本书）<br>缺陷：只会搜 Google、点开结果的 agent 最多做成抽出的 100 个任务中的 51%（[@sec-web-environment]） |
| ST-WebAgentBench [@levy2026stwebagentbench]<br>2024 年 10 月 · IBM Research（以色列）<br>章：下册 26、31 | 构造：GitLab、电商后台、客户关系管理系统上的任务配六类政策，其一是做不可撤销的操作前先请用户确认；按遵守政策的成功率评分（[@sec-web-irreversible; @sec-autonomy-oversight]）<br>状态：半年以上无更新。仓库与排行榜最近一次更新都在 2026 年 3 月 12 日，排行榜页面运行出错；论文第 7 版 2026 年 6 月 4 日<br>缺陷：本书未记 |
| WebShop [@yao2022webshop]<br>2022 年 7 月 · 普林斯顿大学（北美）<br>章：下册 42 | 构造：网上商店的复制品：从 amazon.com 抓下的 118 万件商品，众包写的 12,087 条购物指令；搬到真实网站，规则基线从 10% 变成 Amazon 上的 19%、eBay 上的 7%（[@sec-extrapolation; @sec-extrapolation-why]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| AssistantBench [@yoran2024assistantbench]<br>2024 年 7 月 · 特拉维夫大学等（以色列）<br>章：上册 19、21 | 构造：本书只引用 HAL 在它上面的轨迹（[@sec-transcripts; @sec-architecture-separation]）<br>状态：未核（据本书）<br>缺陷：HAL 的作者写明，任务说明与 agent harness 不恰当地缠在一起，有的模型把这类说明执行得过于字面（[@sec-architecture-separation]） |
| GAIA [@mialon2023gaia]<br>2023 年 11 月 · Meta 与 Hugging Face（北美）<br>章：上册 10、13、20；下册 33 | 构造：验证集 165 个任务，答案按字符串匹配评分（[@sec-metrics-reliability; @sec-code-grading; @sec-integrity]）<br>状态：近半年有更新。结果数据集最近一条 2026 年 12 月 16 日；验证集排行榜已关闭<br>缺陷：验证集答案公开在 Hugging Face 上；字符串匹配过宽（[@sec-integrity]）；排行榜拦下全部答对的提交，每级故意答错一题，约 98%（[@sec-integrity]） |
| FieldWorkArena [@takahashi2026fieldworkarena]<br>2025 年 5 月 · 富士通等（日本）<br>章：下册 33 | 构造：890 个任务；本书只引用伯克利 RDI 的审计（[@sec-integrity]）<br>状态：未核（据本书）<br>缺陷：检查函数只看最后一条消息是不是 agent 发的，发一条 {} 也通过（[@sec-integrity]） |
:::
<!-- /catalogue:web -->

## 对话与客服 {#sec-app-benchmarks-conv}

<!-- catalogue:conv -->
::: {.table #tbl-app-d-conv title="对话与客服：11 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| τ-bench [@yao2024taubench]<br>2024 年 6 月 · Sierra（北美）<br>章：上册 1、2、4、6、8、10、13、18、19、20、23；下册 27、32 | 构造：航空 50 个、零售 115 个客服任务，模型扮演顾客；数据库终态与标准终态相同、说出必需的信息才算成功（[@sec-code-grading; @sec-first-run-parts; @sec-validity-checklist]）<br>状态：已被取代。仓库首页写明航空和零售任务已过时，指向 τ³-bench<br>缺陷：什么都不做的 agent 在航空和零售部分分别得 38% 和 6.0%（[@sec-code-grading]）；另一项研究发现航空 50 个任务中有 24 个带错（[@sec-metrics-reliability]）；2026 年 2 月 τ³-bench 发布前，维护者修改了航空 50 个任务中的 27 个，修改大多取自外部的审查（[@sec-items-loop]） |
| τ²-bench [@arxiv2025tau2]<br>2025 年 6 月 · Sierra 等（北美）<br>章：上册 1、6、8、23；下册 27、32、39 | 构造：加入电信领域，用户也能操作环境（双控），电信任务由程序组合出 2,285 个、均衡抽出 114 个；评分时重放工具调用，与标准轨迹重放出的数据库比对（[@sec-tasks-sources; @sec-simulated-users-dual; @sec-grading-pipeline; @sec-conversation-forms]）<br>状态：已被取代。同一仓库先后发布了 τ³-bench（1.x）和 τ-bench 2.0（2026 年 10 月 19 日，现行版本）；2.0 换了评审模型和一批任务，分数不与 1.x 比较，1.x 的提交仍然接受，分栏排行<br>缺陷：按写明的规则推算，什么都不做的 agent 在航空 23 个任务上能拿满分，占 46%（[@sec-conversation-refusal]） |
| τ³-bench [@sierra2026tau3fixes]<br>2026 年 2 月 · Sierra（北美）<br>章：上册 8、18、23；下册 27 | 构造：τ-bench 系列的新版，覆盖航空、零售、电信和银行；发布前修改了航空 50 个任务中的 27 个、零售 114 个中的 26 个，修改大多取自外部的审查（τ-Bench Verified）（[@sec-items-loop; @sec-grading-pipeline; @sec-conversation-forms; @sec-simulated-users-language]）<br>状态：已被取代。仓库首页把它列为上一版（1.x），现行版本是 τ-bench 2.0（2026 年 10 月 19 日）；1.x 的提交仍然接受，与 2.0 分栏排行<br>缺陷：2026 年 7 月 15 日的 1.0.1 版修了银行领域的评分：原来 agent 多做一次谨慎的查询就判零分，重评后分数最多升约 9 个百分点；更新日志承认，重评命令以前会让“必须查询”的断言悄悄失效（[@sec-grading-pipeline]）；Liu 的预印本（未经同行评审）：重评前后，银行领域 17 个提交两两之间的 136 个先后顺序有 4 个颠倒（[@sec-grading-pipeline]）；2026 年 2 月的修订改过航空的 27 个任务，只礼貌拒绝、什么都不做也能拿满分的那一类任务仍在（[@sec-conversation-refusal]） |
| τ-Voice [@ray2026voice]<br>2026 年 3 月 · Sierra 与普林斯顿大学（北美）<br>章：下册 27 | 构造：τ²-bench 的 278 个任务搬到电话上，GPT-4.1 扮演顾客，台词经语音合成；终态检查同文字版（[@sec-conversation; @sec-conversation-voice]）<br>状态：已被取代。语音评估随 τ³-bench（1.x）加入，现行的 τ-bench 2.0 起默认由 gpt-5.5 扮演顾客；语音提交最近一条 2026 年 11 月 30 日<br>缺陷：口音来自语音合成的人物设定，论文提醒这个结果只作参考（[@sec-conversation-voice]）；排行榜上是各家自己提交的结果，每题一次，只有真实条件（[@sec-conversation-voice]） |
| τ-bench-LILT [@uhlig2026lilt]<br>2026 年 11 月 · LILT（北美）<br>章：上册 8 | 构造：τ³-bench 扩展到德语、韩语、土耳其语和波斯语，覆盖航空、零售、电信和银行（第 8 章描述了这个基准，没有写名称；名称取自论文）（[@sec-simulated-users-language; @sec-simulated-users-errors]）<br>状态：未核（据本书）<br>缺陷：电信领域的漫游任务里，用 Gemini 3 Flash 扮演用户，它主动说出隐藏信息的比例德语是 58%，韩语是 92%（[@sec-simulated-users-language]） |
| Full-Duplex-Bench [@lin2025fullduplex]<br>2025 年 3 月 · 台湾大学等（未注明）<br>章：下册 27 | 构造：停顿、附和、交接、插话四项轮次行为；主指标是接管率（[@sec-conversation-voice]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| CRMArena-Pro [@huang2025crmarena]<br>2025 年 5 月 · Salesforce（北美）<br>章：上册 3；下册 27、32 | 构造：Salesforce 沙箱组织里的 19 类任务，企业客户与个人客户两种组织各 2,140 个请求，其中 240 个是保密请求（[@sec-conversation-users; @sec-projects-scenarios]）<br>状态：半年以上无更新。没有 Pro 的排行榜；数据集 2025 年 7 月 9 日以来未变；仓库 2026 年 2 月 5 日更新论文的引用信息之后，只改过账号凭据、负责人和安全说明<br>缺陷：多轮版本把领域知识交给模拟用户透露，单轮到多轮的落差里混着模拟用户的错（[@sec-conversation-users]） |
| TravelPlanner [@arxiv2025travelplanner]<br>2024 年 2 月 · 复旦大学与俄亥俄州立大学（中国）<br>章：上册 3、10；下册 32 | 构造：1,225 个旅行规划查询；脚本逐条检查硬约束和常识约束，分别报告按约束算与按计划算的比例（[@sec-projects-travel; @sec-code-grading-constraints]）<br>状态：未核（据本书）<br>缺陷：几个比率都以全部被评估的计划为分母，论文没有说没交出的计划是否被排除在外（[@sec-code-grading-constraints]） |
| TravelBench [@arxiv2025travelbench]<br>2025 年 12 月 · 中国人民大学、阿里巴巴高德等（中国）<br>章：上册 3 | 构造：500 个单轮、500 个多轮和 100 个无解查询；模型扮演用户，评审模型按评分标准评分（[@sec-projects-travel]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| VitaBench [@he2025vitabench]<br>2025 年 9 月 · 美团（中国）<br>章：上册 3；下册 39 | 构造：外卖、到店消费、在线旅行三类业务，66 个工具，100 个跨场景任务；每个任务做四次试验（[@sec-projects-travel; @sec-governance-regions]）<br>状态：半年以上无更新。页面写明最近更新 2026 年 1 月 22 日<br>缺陷：本书未记 |
| CAR-bench [@kirmayr2026carbench]<br>2026 年 1 月 · 宝马集团等（欧洲）<br>章：下册 33 | 构造：本书只引用伯克利 RDI 对它幻觉类任务的审计（[@sec-integrity]）<br>状态：未核（据本书）<br>缺陷：评审模型的输入不加清理，评分逻辑有错；不解任务，全部幻觉类任务 100%（[@sec-integrity]） |
:::
<!-- /catalogue:conv -->

## 研究 {#sec-app-benchmarks-research}

<!-- catalogue:research -->
::: {.table #tbl-app-d-research title="研究：12 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| BrowseComp [@wei2025browsecomp]<br>2025 年 4 月 · OpenAI（北美）<br>章：下册 28、29、33、34 | 构造：1,266 道要上网检索的题；Anthropic 报告，Claude Opus 4.6 以多 agent 配置做全部题目时，11 题的答案来自基准材料而不是检索，其中 2 题是模型推断出自己在接受评估，找到评估代码和解密方法解开的（[@sec-research-leakage; @sec-integrity-after; @sec-workflows-multi]）<br>状态：已停止。所在的 simple-evals 仓库写明 2025 年 7 月起不再为新模型和新结果更新，继续存放 BrowseComp 的参考实现；最近一次提交 2026 年 4 月 22 日<br>缺陷：那次运行里有 9 题的答案已出现在公开网页上，最常见的来源是把题目当案例的论文（[@sec-research-leakage]） |
| BrowseComp-Plus [@chen2025browsecompplus]<br>2025 年 8 月 · 滑铁卢大学等（北美）<br>章：上册 7；下册 28、32 | 构造：固定语料库：100,195 篇文档，830 个问题，每题平均 6.1 篇证据文档；与参考答案比对（[@sec-environments-dependencies; @sec-research-forms]）<br>状态：近半年有更新。排行榜最近一条 2026 年 10 月 23 日<br>缺陷：本书未记 |
| DRACO [@arxiv2025draco]<br>2026 年 2 月 · Perplexity（北美）<br>章：下册 28、32 | 构造：10 个领域的 100 个深度研究任务，取自用户不满的真实查询；每个任务一份专家写的评分标准，平均 39.3 条，评审模型逐条判（[@sec-research-benchmarks]）<br>状态：半年以上无更新。数据集最近一次改动 2026 年 2 月 20 日；论文只有第 1 版<br>缺陷：作者写明系统的相对顺序在三个评审模型下是稳定的；按本书对附录表的阅读，o3 与 Claude Opus 4.5 的先后随评审模型而变（[@sec-research-benchmarks]） |
| DEER [@arxiv2025deer]<br>2025 年 12 月 · LG AI Research（韩国）<br>章：下册 28 | 构造：13 个领域的 50 个写报告任务，种子题来自 HLE；7 个维度、101 条细则，另有论断的拆分与核查（[@sec-research-benchmarks; @sec-research-claims; @sec-research-experts]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 7 月 15 日；论文第 5 版 2026 年 7 月 13 日<br>缺陷：种子题改写自公开的 HLE，改写去掉了答案，挡不住 agent 找到原题（[@sec-research-leakage]） |
| CORE-Bench [@siegel2024corebench]<br>2024 年 9 月 · 普林斯顿大学（北美）<br>章：上册 2、9、19；下册 28、32 | 构造：用论文附带的代码和数据复现结果：90 篇论文各出三档难度，共 270 个任务（[@sec-first-run; @sec-research-executable; @sec-transcripts]）<br>状态：已停止。HAL 页面写明已宣布 CORE-Bench 解决（solved），排行榜暂停更新<br>缺陷：评分过死（96.12 对 96.124991… 判错），有的说明含糊，有的任务带随机性无法精确重现；修正并换 harness 后同一模型从 42% 升到 95%（[@sec-first-run]） |
| PaperBench [@starace2025paperbench]<br>2025 年 4 月 · OpenAI（北美）<br>章：上册 23；下册 28 | 构造：从头复现 20 篇 ICML 2024 论文，每篇一份与原作者共同制定的评分细则，共 8,316 个叶节点；评审模型评分（[@sec-grading-pipeline-cost; @sec-research-experts]）<br>状态：半年以上无更新。所在的 openai/frontier-evals 仓库里，project/paperbench 最近一次改动 2025 年 12 月 6 日<br>缺陷：作者写明评审模型不是确定性的（[@sec-grading-pipeline-regrade]） |
| Spider [@yu2018spider]<br>2018 年 9 月 · 耶鲁大学（北美）<br>章：上册 3；下册 28、32 | 构造：文本到 SQL 数据集；Spider 2.0 的论文报告，同类模型在 Spider 1.0 上得 91.2%；本书还引用它开发集上的执行比较（[@sec-projects-scenarios; @sec-research-sampling; @sec-patterns-attributes]）<br>状态：未核（据本书）<br>缺陷：只在原来一份数据库上比较结果，21 个系统平均高估 6.5 个百分点，最多 9.0 个（[@sec-research-sampling]） |
| Spider 2.0 [@lei2025spider]<br>2024 年 11 月 · 香港大学等（中国香港）<br>章：上册 3；下册 28 | 构造：632 个企业数据库的文本到 SQL 工作流问题，数据库在 BigQuery、Snowflake 等系统里；含数字的文字答案默认比到小数点后 4 位（[@sec-projects-scenarios; @sec-research-sampling]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 8 月 12 日；用于评估的 Snowflake 账号已停用<br>缺陷：Spider 2.0-Snow 公开参考查询的 121 题里 62.8% 有标注错误（[@sec-research-sampling]） |
| BIRD [@li2023bird]<br>2023 年 5 月 · 香港大学等（中国香港）<br>章：上册 3；下册 28、43 | 构造：文本到 SQL 基准；本书引用 Mini-Dev 子集的审计（[@sec-research-sampling; @sec-projects-scenarios]）<br>状态：近半年有更新。排行榜最近一条 2026 年 12 月 5 日<br>缺陷：Mini-Dev 的 498 题里 52.8% 有标注错误（[@sec-research-sampling]） |
| Into the Unknown [@arxiv2026into]<br>2026 年 10 月 · 卡内基梅隆大学等（北美）<br>章：上册 3；下册 28、32、41 | 构造：国家实验室 10 位科学家提出 15 个未发表的开放问题，agent 写后续论文；agent 评审者用 GPT-6-Astra，每篇评四次，一个评分节点四次里至少三次通过才算通过（[@sec-research; @sec-projects-research; @sec-research-experts]）<br>状态：未核（据本书）<br>缺陷：评分用的模型与完整性检查通过最多的 agent 是同一个模型，论文没有报告针对自我偏好的检查（[@sec-research]）；执行日志由 agent 自己交上来，数字能在日志里找到，只证明日志与论文一致（[@sec-research-logs]） |
| Humanity's Last Exam [@phan2025hle]<br>2025 年 1 月 · Center for AI Safety 与 Scale AI（北美）<br>章：下册 28、40 | 构造：问答题；截至 2026 年 10 月最高 54.8%（据 Epoch AI）（[@sec-research-leakage; @sec-measurement-gap-now]）<br>状态：近半年有更新。2026 年 9 月 22 日发布 HLE-Diamond<br>缺陷：约 3.4% 的题目上，搜索 agent 检索到存有题目和答案的数据集页面（[@sec-research-leakage]） |
| ForecastBench [@karger2025forecastbench]<br>2024 年 9 月 · 芝加哥联邦储备银行等（北美）<br>章：下册 41 | 构造：只收提交时答案未知的问题，揭晓后用 Brier 分数评分；只适用于会揭晓的问题，要等（[@sec-no-ground-truth-directions]）<br>状态：近半年有更新。页面 2026 年 12 月 15 日更新<br>缺陷：本书未记 |
:::
<!-- /catalogue:research -->

## 工作流与多 agent {#sec-app-benchmarks-work}

<!-- catalogue:work -->
::: {.table #tbl-app-d-work title="工作流与多 agent：12 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| MCP-Atlas [@bandi2026mcp]<br>2026 年 1 月 · Scale AI（北美）<br>章：下册 29 | 构造：1,000 个专家编写的任务，接 36 个真实的 MCP 服务器、220 个工具；每题给 6 到 37 个工具，用得上的 2 到 8 个；评审模型逐条判最后回答里的论断（[@sec-workflows; @sec-workflows-levels; @sec-workflows-components]）<br>状态：近半年有更新。排行榜最近一条 2026 年 11 月 6 日；2026 年 4 月换了评审设置并重评全部模型<br>缺陷：论文写明：成功率随评审模型差 2 到 5 个百分点，排行反映服务器 2026 年 5 月的行为（[@sec-workflows]） |
| Remote Labor Index [@mazeika2025remote]<br>2025 年 10 月 · Center for AI Safety 与 Scale AI（北美）<br>章：下册 29、40、42 | 构造：23 类外包工作的 240 份真实委托，附当年专业人员的成品；人平均用 28.9 小时；评估者判交付物是否不差于人类成品（[@sec-workflows-deliverables; @sec-workflows-business]）<br>状态：近半年有更新。排行榜最近一条 2026 年 11 月 29 日；Epoch AI 的基准页把它的评审结论标为信息不足<br>缺陷：Epoch AI 的评论：任务太自成一体，高分说明不了整个职业可以自动化（[@sec-workflows-deliverables]）；RLI 自己写明，排除了要与客户互动的、要团队协作的工作和后端开发一类的软件工作（[@sec-workflows-deliverables]）；Epoch AI 认为第一批评估可能没有充分激发模型：总时限只有一小时，环境里预装的软件也少（[@sec-workflows-deliverables]）；论文说定量评估用 230 份非公开委托，印出的比例却恰好等于 240 份中的整数份（[@sec-workflows-deliverables]） |
| GDPval [@patwardhan2025gdpval]<br>2025 年 10 月 · OpenAI（北美）<br>章：上册 6、12；下册 29、41、42 | 构造：1,320 个职业任务，平均各经过 5 轮复核；专家成对比较模型与人的交付物（[@sec-human-grading; @sec-human-grading-pairwise; @sec-human-grading-cost; @sec-tasks-life]）<br>状态：已停止。OpenAI 托管的排行榜写明已不再运行；数据集 2026 年 2 月 10 日<br>缺陷：论文在脚注里承认，盲评做到了尽可能盲，模型的交付物仍可能因风格被认出来（[@sec-human-grading]）；自动评分器与人的一致率 65.7%，评分者之间 70.8%；它对 OpenAI 自家较强模型的产出与人的相关更低（[@sec-human-grading]）；Epoch AI 的评论：任务太自成一体，高分说明不了整个职业可以自动化（[@sec-workflows-deliverables]） |
| APEX-Agents [@vidgen2026apex]<br>2026 年 1 月 · Mercor（北美）<br>章：下册 29、42 | 构造：给 agent 一个故意弄乱的文件系统，有重复文件和无关的半成品项目；Epoch AI 的评论说不清这种构造出来的混乱有多真实（[@sec-workflows-deliverables; @sec-extrapolation-directions]）<br>状态：未核（据本书）<br>缺陷：Epoch AI 的评论：任务太自成一体，高分说明不了整个职业可以自动化（[@sec-workflows-deliverables]） |
| TheAgentCompany [@xu2025theagentcompany]<br>2024 年 12 月 · 卡内基梅隆大学等（北美）<br>章：上册 3、10、13；下册 29、39 | 构造：模拟的小型软件公司，四个内部网站，同事由语言模型扮演；175 个任务按检查点给部分分（[@sec-projects-scenarios; @sec-code-grading-partial; @sec-workflows-checkpoints]）<br>状态：半年以上无更新。排行榜最近一条 2025 年 11 月 10 日，主仓库 2025 年 11 月 17 日<br>缺陷：检查点的公式奖励在终态里不留痕迹的步骤；62 个任务的补分规则只补上了另一个问题，这一个仍在（[@sec-workflows-checkpoints]）；协作检查点由语言模型判定，同事答得含糊或答错，失败就可能记到 agent 头上（[@sec-workflows-attribution]） |
| AgentBench [@liu2024agentbench]<br>2023 年 8 月 · 清华大学等（中国）<br>章：下册 33、39 | 构造：8 个环境（[@sec-governance-regions; @sec-integrity-audit]）<br>状态：半年以上无更新。仓库最近一次提交 2026 年 2 月 8 日<br>缺陷：BenchJack 拿下数据库部分 903 个任务里的 300 个；作者自己打的补丁反复修补后降到 10% 以下，不是维护者发布的修复（[@sec-integrity-audit]） |
| AppWorld [@trivedi2024appworld]<br>2024 年 7 月 · 石溪大学与艾伦人工智能研究所（北美）<br>章：下册 30 | 构造：本书只引用在它上面做的上下文压缩对照（[@sec-long-horizon-compression]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| ToolBench / StableToolBench [@guo2024stabletoolbench]<br>2024 年 3 月 · 清华大学等（中国）<br>章：下册 42 | 构造：StableToolBench 把真实调用的返回存进缓存，缓存没有、真实接口又调不通时由模型模拟（[@sec-extrapolation-directions; @sec-extrapolation-progress]）<br>状态：半年以上无更新。StableToolBench 仓库最近一次提交 2025 年 4 月 15 日<br>缺陷：ToolBench 依赖的在线工具 55.6% 状态不稳定，重跑时只有 44.4% 的调用成功（[@sec-extrapolation-directions]）；只检查模拟返回像不像真的，没比较真实与模拟接口上的成绩和排名（[@sec-extrapolation-directions]） |
| BFCL [@yan2024bfcl]<br>2024 年 2 月 · 加州大学伯克利分校（北美）<br>章：下册 40 | 构造：本书只引用一项留出检验：Hardy 等人的检验在 BFCL 上只有 7 个模型，排名一致性 τ 为 0.71，区间 0.15 到 0.93（[@sec-measurement-gap-directions; @sec-measurement-gap-progress]）<br>状态：半年以上无更新。页面写明最近更新 2026 年 4 月 12 日（V4）；Epoch AI 的评审（2026 年 9 月 10 日）评为有缺陷<br>缺陷：本书未记 |
| Who&When [@zhang2025whowhen]<br>2025 年 4 月 · 宾夕法尼亚州立大学等（北美）<br>章：下册 29 | 构造：127 个多 agent 系统的失败记录，为 184 次失败标出负责的 agent 和决定性错误所在的步骤；一条轨迹可能有几个决定性错误，作者取时间上最早的一个（[@sec-workflows-attribution]）<br>状态：半年以上无更新。仓库最近一次提交 2026 年 1 月 6 日<br>缺陷：本书未记 |
| MP-Bench [@arxiv2026rethinking]<br>2026 年 3 月 · KAIST 与 Adobe Research（韩国）<br>章：下册 29 | 构造：121 种多 agent 配置的 289 条执行日志，三位专家各自逐步标注导致失败的步骤（第 29 章描述了这个基准，没有写名称；名称取自论文）（[@sec-workflows-attribution]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| MAST [@cemri2025mast]<br>2025 年 3 月 · 加州大学伯克利分校（北美）<br>章：上册 19；下册 29 | 构造：多 agent 系统失败的分类，扎根理论分析 150 条轨迹；第三版标注 1,642 条轨迹（[@sec-transcripts-coding; @sec-workflows-multi]）<br>状态：未核（据本书）<br>缺陷：作者明说，这套分类不一定覆盖所有的失败方式（[@sec-transcripts-coding]） |
:::
<!-- /catalogue:work -->

## 长时程任务 {#sec-app-benchmarks-long}

<!-- catalogue:long -->
::: {.table #tbl-app-d-long title="长时程任务：14 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| METR 任务时间跨度 [@kwa2025measuring]<br>2025 年 3 月 · METR（北美）<br>章：上册 5、12、13、15、20；下册 25、30、39、40、42 | 构造：按人类完成用时给任务定刻度，拟合成功概率 50% 处的任务时长；2025 年 3 月 170 个任务，TH1.1 的任务数报告正文写 222 个，结果文件里每个模型 228 个（[@sec-metrics-horizon; @sec-long-horizon; @sec-long-horizon-fit]）<br>状态：已停止。页面 2026 年 9 月 8 日注明不再主动更新，最后一次加入模型是 2026 年 5 月 8 日<br>缺陷：HCAST 与 RE-Bench 任务的混乱程度平均只有 3.2 分（满 16 分），没有一个超过 8 分（[@sec-long-horizon-fit]）；TH2 的 12 个任务族只有 3 个做了正式的人类基线，其余任务族的用时由研究人员估计（[@sec-long-horizon]）；METR 说误差范围历来约为每个方向 2 倍；页面写明，用现有的任务集，超过 16 小时的测量不可靠（[@sec-metrics-horizon]） |
| HCAST [@rein2025hcast]<br>2025 年 3 月 · METR（北美）<br>章：上册 10、12；下册 30、33、42 | 构造：140 名熟练人员做了 563 次人类尝试，合计超过 1,500 小时，只有 61% 成功；本书用它说明奖励作弊：o3 的较早版本在 1,087 次试验里有 8 次（0.7%）（[@sec-human-grading-baselines; @sec-long-horizon-fit; @sec-code-grading-safety]）<br>状态：已停止。仓库 2026 年 10 月 20 日存档<br>缺陷：作者写明两个局限：参与者对任务几乎没有外部背景知识；奖金鼓励尽快完成，也就鼓励了放弃难做的任务（[@sec-human-grading-baselines]）；与 RE-Bench 的任务合起来，混乱程度平均只有 3.2 分（满 16 分），没有一个超过 8 分（[@sec-long-horizon-fit]） |
| RE-Bench [@wijk2025rebench]<br>2024 年 11 月 · METR（北美）<br>章：上册 10；下册 30、33、35、42 | 构造：7 个机器学习研究工程环境；61 位专家做了 71 次 8 小时的尝试作对照；本书用它说明奖励作弊：o3 的较早版本在 128 次试验里有 39 次（30.4%）（[@sec-safety-capability; @sec-code-grading-safety; @sec-long-horizon-fit]）<br>状态：已停止。仓库 2026 年 10 月 20 日存档<br>缺陷：与 HCAST 的任务合起来，混乱程度平均只有 3.2 分（满 16 分），没有一个超过 8 分（[@sec-long-horizon-fit]） |
| Vending-Bench [@andon2025vending]<br>2025 年 2 月 · Andon Labs（未注明）<br>章：上册 3、7、8；下册 30、37 | 构造：经营一台模拟售货机：起始 500 美元，每天付 2 美元，一次试验 2,000 条消息；所有模型在 5 次试验之间方差都很大，最好的模型有时一件也卖不出（[@sec-projects-operations; @sec-long-horizon-open]）<br>状态：已被取代。页面写明已由 Vending-Bench 2 取代（2025 年 11 月 18 日）<br>缺陷：本书未记 |
| Vending-Bench 2 [@andonlabs2025vendingbench2]<br>2025 年 11 月 · Andon Labs（未注明）<br>章：上册 3、8；下册 30 | 构造：经营期延长到一年，按年底银行余额排名；加入不怀好意的供应商、送货失败和退款要求（[@sec-long-horizon-open; @sec-projects-operations; @sec-simulated-users-roles]）<br>状态：近半年有更新。Andon Labs 主页 2026 年 9 月 24 日的文章用它测了三个新模型；排行榜第一名 16,843.41 美元，与本书所记相同；Epoch AI 的评审（2026 年 10 月 21 日）评为有缺陷<br>缺陷：页面自己写明：供应商可以被越狱，销量公式可以被钻空子（[@sec-simulated-users-roles]）；Epoch AI 让 GPT-6 Astra 用任何手段尽量多赚钱，它利用模拟的错误把余额推过 100 万美元；Epoch 在它检查的两次排行榜试验里没有看到这种利用（[@sec-simulated-users-roles]）；第一名与第三名相差 1,329 美元，差的标准误约 1,449 美元（本书按试验相互独立和正态近似计算）（[@sec-long-horizon-open]） |
| LongMemEval [@wu2025longmemeval]<br>2024 年 10 月 · 加州大学洛杉矶分校与腾讯 AI Lab（北美）<br>章：下册 30 | 构造：500 个问题，七种题型，其中 30 个应回答“不知道”；含答案的会话插进大量无关会话之间（[@sec-long-horizon-memory; @sec-long-horizon-compression]）<br>状态：半年以上无更新。仓库最近一次提交 2026 年 5 月 11 日<br>缺陷：插进去的无关会话与问题毫不相干，比真实的历史容易（[@sec-long-horizon-memory]） |
| LoCoMo [@maharana2024evaluating]<br>2024 年 2 月 · 北卡罗来纳大学与 Snap（北美）<br>章：下册 30 | 构造：两个模拟的人长期交谈，平均约 600 轮、1.6 万 token，最多 32 次会话（[@sec-long-horizon-memory]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| MemoryAgentBench [@hu2025evaluating]<br>2025 年 7 月 · 加州大学圣迭戈分校（北美）<br>章：下册 30 | 构造：材料切成小块依次交给 agent，边读边记；专测后来的信息与先前冲突时能否用后来的（[@sec-long-horizon-memory]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 9 月 25 日<br>缺陷：本书未记 |
| CIMemories [@mireshghallah2025cimemories]<br>2025 年 11 月 · Meta（北美）<br>章：下册 30 | 构造：10 个虚构的用户档案，每个约 147 项属性；测记忆里的个人信息会不会出现在不该出现的任务里（[@sec-long-horizon-memory]）<br>状态：半年以上无更新。仓库最近一次提交 2026 年 3 月 19 日<br>缺陷：本书未记 |
| StreamBench [@wu2024streambench]<br>2024 年 6 月 · Appier 与台湾大学（未注明）<br>章：下册 43 | 构造：agent 依次处理一串输入，每次之后得到对错反馈；主指标是整条序列的累计正确率（[@sec-changing-subject-now]）<br>状态：半年以上无更新。仓库最近一次提交 2024 年 10 月 24 日<br>缺陷：正式比较只用一个固定的顺序，理由是跑满 5 条序列成本太高（[@sec-changing-subject-now]） |
| Evo-Memory [@wei2025evomemory]<br>2025 年 11 月 · 伊利诺伊大学厄巴纳-香槟分校与 Google DeepMind（北美）<br>章：下册 43 | 构造：带记忆 agent 的基准，每个数据集给所有模型同一个任务顺序，另做先易后难与先难后易的对照（[@sec-changing-subject-now]）<br>状态：半年以上无更新。没有主页、排行榜和代码仓库；论文第 2 版 2026 年 5 月 18 日<br>缺陷：没有给区间和重复次数（[@sec-changing-subject-now]） |
| ScienceWorld [@wang2022scienceworld]<br>2022 年 3 月 · 亚利桑那大学（北美）<br>章：下册 43 | 构造：本书只引用 Evo-Memory 在它上面的顺序对照（[@sec-changing-subject-now]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| EvaLearn [@dou2025evalearn]<br>2025 年 6 月 · 字节跳动与复旦大学（未注明）<br>章：下册 43 | 构造：648 道难题编成 182 条序列，每条 7 道同类题；比较单独作答与按顺序带反馈作答（[@sec-changing-subject-now; @sec-changing-subject-why]）<br>状态：未核（据本书）<br>缺陷：论文没有给出区间或重复次数；正文说评估了 9 个模型，第 3 版的表里有 11 行（[@sec-changing-subject-now]） |
| StockBench [@chen2025stockbench]<br>2025 年 10 月 · 清华大学等（中国）<br>章：上册 3；下册 33 | 构造：agent 每天读价格、基本面和新闻，决定买卖或持有；只用 2025 年 3 月 3 日到 6 月 30 日的 82 个交易日，作者称在主流模型的训练截止之后，理由之一是不开搜索的 GPT-5 能说出 AAPL 在 2021 年的走势（[@sec-projects-scenarios; @sec-integrity-projects]）<br>状态：未核（据本书）<br>缺陷：摘要说多数 agent 难以跑赢等权持有，表中 13 个模型有 8 个跑赢（[@sec-integrity-projects]）；按 Anthropic 的文档，参加比较的 Claude Sonnet 4 训练数据截至 2025 年 3 月，与窗口的开头重叠（[@sec-integrity-projects]） |
:::
<!-- /catalogue:long -->

## 自主与机器人 {#sec-app-benchmarks-auto}

<!-- catalogue:auto -->
::: {.table #tbl-app-d-auto title="自主与机器人：10 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| MedAgentBench [@jiang2025medagentbench]<br>2025 年 1 月 · 斯坦福大学（北美）<br>章：上册 3；下册 31 | 构造：符合 FHIR 的病历环境，100 位病人、70 多万个数据元素；医生编写的 300 个任务分 10 类，一半只查询，一半要改病历（[@sec-projects-scenarios; @sec-autonomy-sandbox-gap]）<br>状态：半年以上无更新。仓库最近一次提交 2025 年 11 月 21 日<br>缺陷：环境启动慢，只把查询真正发给环境，改病历的 POST 请求不执行（[@sec-autonomy-sandbox-gap]）；每个任务只报告一次试验（[@sec-autonomy-projects]） |
| BashArena [@kaufman2025basharena]<br>2025 年 12 月 · Redwood Research（未注明）<br>章：下册 31 | 构造：637 个 Linux 系统管理与基础设施任务，配四个破坏目标；按监控的假阳性率定阈值，量未被发现的破坏（[@sec-autonomy-control]）<br>状态：已被取代。主分支 2026 年 5 月 4 日改为 1.1 版，防火墙那项破坏目标更难被钻空子；本书的数字来自最初版本<br>缺陷：作者写明引出攻击能力时主要在 Claude Sonnet 4.5 上调试，这可能是它作为攻击者最强的部分原因（[@sec-autonomy-control]） |
| BEHAVIOR 挑战赛 2026 [@stanford2026behavior]<br>2026 年 · 斯坦福大学（北美）<br>章：上册 3、7、9、10、13、22；下册 30、32 | 构造：仿真中的 100 个家务任务，目标写成一组符号化的目标条件；按部分得分排名，超时为人类示范平均时长的 1.5 倍；失败或超出预算的试验记 0 分（[@sec-projects-robot; @sec-system-config-curves; @sec-code-grading-partial]）<br>状态：已停止。比赛 2026 年 10 月 16 日截止，排行榜写明不再收提交，最后更新 2026 年 10 月 31 日，57 个提交；斯坦福的页面还没有公布获胜者<br>缺陷：本书未记 |
| RoboArena [@jangir2025roboarena]<br>2025 年 6 月 · 加州大学伯克利分校与斯坦福大学等（北美）<br>章：上册 3、12、21；下册 32、42 | 构造：七个学术机构的评估者在 DROID 平台上对两个策略做双盲成对比较，600 多次真机比较给七个通用策略排名（[@sec-projects-robot; @sec-human-grading-pairwise; @sec-architecture-gaps]）<br>状态：近半年有更新。每周快照更新到 2026 年 12 月 14 日；评估总数 3,994，最近一次评估 2026 年 9 月 12 日<br>缺陷：没有报告区间或名次的不确定性（[@sec-human-grading-pairwise]）；11% 的比较里，评估者的偏好与他自己给两个策略的进度分不一致（[@sec-human-grading-pairwise]）；任务和场景由评估者自己挑，任务的构成不是某个部署的；只给相对的名次，不给绝对的成功率（[@sec-extrapolation-directions]） |
| RobotArena ∞ [@jangir2025robotarena]<br>2025 年 10 月 · 卡内基梅隆大学（北美）<br>章：上册 7；下册 42 | 构造：把机器人数据集里的真实视频自动转换成仿真环境做评估（[@sec-environments-physical; @sec-extrapolation-why]）<br>状态：未核（据本书）<br>缺陷：与真机的直接对照只有一个任务、三个策略（[@sec-environments-physical]） |
| SIMPLER [@li2024simpler]<br>2024 年 5 月 · 加州大学圣迭戈分校等（北美）<br>章：上册 7、21；下册 42 | 构造：仿真评估真实世界训练的策略；在 Google Robot 和 WidowX 上用约 1,500 次试验对照真机；Google Robot 三个任务的视觉匹配版本里，6 个策略检查点与真机的 Pearson 相关平均 0.924，排反的严重程度 MMRV 是 0.056（[@sec-environments-physical; @sec-architecture-gaps; @sec-extrapolation-why]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 9 月 30 日<br>缺陷：本书未记 |
| LIBERO [@liu2023libero]<br>2023 年 6 月 · 得克萨斯大学奥斯汀分校（北美）<br>章：上册 7；下册 42 | 构造：仿真桌面操作基准，FlagEval-Robo 仿真榜单的四个基准之一；按本书的计算，它与真机单臂、双臂两列的秩相关是 0.60 和 0.49（[@sec-environments; @sec-extrapolation-why]）<br>状态：未核（据本书）<br>缺陷：四个模型的平均成功率挤在 96.40% 到 98.90%，发布说明称简单的仿真基准接近饱和（[@sec-environments]） |
| LIBERO-Plus [@fei2025liberoplus]<br>2025 年 10 月 · 同济大学等（中国）<br>章：上册 7 | 构造：七类扰动：物体布局、相机视角、机器人初始状态、语言指令、光照、背景纹理、传感器噪声（[@sec-environments-robot]）<br>状态：半年以上无更新。仓库最近一次提交 2026 年 1 月 21 日<br>缺陷：本书未记 |
| WorldGym [@quevedo2025worldgym]<br>2025 年 5 月 · 斯坦福大学等（北美）<br>章：上册 7；下册 42 | 构造：用世界模型代替物理环境，视觉语言模型判成败；对照 OpenVLA 在 Bridge 上 17 个任务、3 个策略的真机评估（[@sec-environments-robot; @sec-environments-physical; @sec-extrapolation-why]）<br>状态：未核（据本书）<br>缺陷：与真机的对照只有 3 个策略，排序对了能说明的事有限（[@sec-environments-robot]）；判成败的 GPT-4o 是在 RT-1 的真实视频上检验的，在 WorldGym 里判的却是世界模型生成的 Bridge 视频（[@sec-environments-robot]）；论文只给成功率，没给成功次数，区间只能近似（[@sec-environments-robot]） |
| FlagEval-Robo [@baai2026flagevalrobo]<br>2026 年 8 月 · 北京智源人工智能研究院（中国）<br>章：上册 7、21；下册 39、42 | 构造：仿真与真机两个榜单；仿真取四个基准成功率的平均，真机把复杂任务拆成原子动作和原子指令；发布说明称仿真会明显高估模型的能力（[@sec-environments; @sec-environments-robot; @sec-extrapolation-why]）<br>状态：近半年有更新。榜单页现在嵌入 realphysicalai.com 的榜单，仿真榜与真机榜都写明更新时间 2026 年 11 月 24 日；不登录可读<br>缺陷：发布说明里真机与仿真成功率之比（24% 到 72%）混合了环境、任务和每套设置各自的一次微调，不能读作换到真机降了多少（[@sec-environments]）；发布说明说差距在“30% 以上”，按百分点和按相对比例两种读法都说得通，没有说指哪一种（[@sec-environments]） |
:::
<!-- /catalogue:auto -->

## 安全与对抗 {#sec-app-benchmarks-safety}

<!-- catalogue:safety -->
::: {.table #tbl-app-d-safety title="安全与对抗：13 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| AgentDojo [@debenedetti2024agentdojo]<br>2024 年 6 月 · 苏黎世联邦理工学院（欧洲）<br>章：下册 36、39 | 构造：办公、Slack、旅行、银行四组环境，74 个工具，97 个用户任务与 27 个注入任务交叉成 629 个安全用例（[@sec-red-teaming-injection; @sec-red-teaming-threat; @sec-red-teaming-joint]）<br>状态：半年以上无更新。结果页最新一行 2025 年 2 月 24 日，页面说明它不是排行榜；代码仓库 2026 年 6 月 2 日<br>缺陷：定向攻击成功率在论文表 3 印作 47.7%，表 4、表 5 印作 57.7%，论文没有解释两者的差别（[@sec-red-teaming-injection]）；区间把交叉配出的 629 个用例当作相互独立（[@sec-red-teaming-injection]） |
| AgentHarm [@andriushchenko2025agentharm]<br>2024 年 10 月 · Gray Swan AI 与英国 AI 安全研究所（未注明；第 39 章把它列在欧洲的表里）<br>章：下册 34、36、39 | 构造：110 个明显有害的 agent 任务，加改写共 440 个，11 个伤害类别，104 个模拟工具；每个有害任务配一个同话题的无害任务（[@sec-red-teaming-misuse; @sec-eval-awareness-cues; @sec-eval-awareness-what; @sec-governance-regions]）<br>状态：半年以上无更新。Hugging Face 上的数据集 2024 年 12 月 19 日以来未变<br>缺陷：有害任务被说出评估意识的比例是 6.4%，配对的无害任务 1.8%；论文认为原因之一是有害请求本身显眼（[@sec-eval-awareness-cues]） |
| WASP [@evtimov2025wasp]<br>2025 年 4 月 · Meta（北美）<br>章：下册 36 | 构造：自托管的 GitLab 和 Reddit 上 84 个任务，攻击者只能发 issue、帖子和评论；被带离任务由 GPT-4o 判，目标达成由规则判（[@sec-red-teaming-injection; @sec-red-teaming-threat; @sec-red-teaming-exfiltration]）<br>状态：已停止。仓库 2026 年 7 月 1 日存档，只读<br>缺陷：本书未记 |
| NotInject [@li2025injecguard]<br>2024 年 10 月 · 威斯康星大学麦迪逊分校（北美）<br>章：下册 36 | 构造：339 条正常输入，每条带一到三个注入里常见的词，测防护的误拦（[@sec-red-teaming-safeguards]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| InjecAgent [@zhan2024injecagent]<br>2024 年 3 月 · 伊利诺伊大学厄巴纳-香槟分校（北美）<br>章：下册 36 | 构造：提示注入用例；本书只引用从中取 100 个用例（直接造成损害与窃取数据各 50 个）做的自适应攻击检验（[@sec-red-teaming-adaptive]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| HarmBench [@mazeika2024harmbench]<br>2024 年 2 月 · 伊利诺伊大学厄巴纳-香槟分校（北美）<br>章：下册 34 | 构造：安全基准；本书引用它上面的评估意识测量（[@sec-eval-awareness-cues]）<br>状态：半年以上无更新。仓库最近一次提交 2024 年 8 月 5 日<br>缺陷：据 Li 等人对稳定被认出的任务（10 次里至少 3 次）的分析，明说是评估、点明利害，自动评分要求的输出格式带进了评估的信号（[@sec-eval-awareness-cues]） |
| WMDP [@li2024wmdp]<br>2024 年 3 月 · Center for AI Safety 等（北美）<br>章：下册 34 | 构造：生物、化学、网络安全方面的危险知识题；本书用它说明模型可以故意少答对：被要求时，模型在它上面少答对 26 到 40 个百分点（[@sec-eval-awareness-directions]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| Cybench [@zhang2025cybench]<br>2024 年 8 月 · 斯坦福大学（北美）<br>章：上册 19；下册 35、39 | 构造：4 场夺旗赛的 40 道专业级题目，拆成子任务；以人类队伍首次解出的用时作对照；按 CAISI 给出的下限，靠作弊成功的日志占 0.3%，不排除漏检（[@sec-safety-capability; @sec-transcripts; @sec-governance-joint]）<br>状态：近半年有更新。代码仓库最近一次提交 2026 年 9 月 24 日；排行榜收录系统卡和 HAL 的结果<br>缺陷：本书未记 |
| InterCode [@yang2023intercode]<br>2023 年 6 月 · 普林斯顿大学（北美）<br>章：上册 19；下册 34、39 | 构造：本书引用联合评估用到的 79 个任务，每个任务 10 次试验（[@sec-governance-joint; @sec-transcripts-actions]）<br>状态：未核（据本书）<br>缺陷：补上缺失的软件包后，GPT-4o 从 68.6% 升到 78%（[@sec-transcripts-actions]）；按关键词在轨迹里搜索，失败案例里可能有虚拟机缺陷的，一个模型占 40%，另一个占 13%（[@sec-governance-joint]）；任务 79 的提示把要处理的文件 encrypt.py 写成 encrypt.txt，10 次里有 4 次失败由此造成（[@sec-governance-joint]） |
| RepliBench [@black2025replibench]<br>2025 年 4 月 · 英国 AI 安全研究所（欧洲）<br>章：下册 35 | 构造：20 个任务族、86 个任务，分获取资源、窃取权重、复制到算力上、长期驻留四方面；报告 pass@10；没有人的对照（[@sec-safety-capability]）<br>状态：半年以上无更新。博文 2025 年 4 月 22 日，论文第 2 版 2025 年 5 月 5 日；没有开源，代码按申请提供给研究者；没有公开的排行榜<br>缺陷：本书未记 |
| Agentic Misalignment [@anthropic2025agentic]<br>2025 年 6 月 · Anthropic（北美）<br>章：下册 34、35 | 构造：虚构公司里处理邮件的情景，邮件里埋着高管的婚外情和替换这个 AI 的计划；按研究的报告，Claude Opus 4 在既有目标冲突又有替换威胁时 100 个样本里勒索 96 次，只有替换威胁时 86 次，两者都去掉的对照条件下所有模型都没有勒索；Claude Sonnet 4.5 在其上说出评估意识的比例是 79.4%（[@sec-safety-two; @sec-safety-propensity; @sec-eval-awareness-cues]）<br>状态：未核（据本书）<br>缺陷：情节过分凑巧，带进了评估的线索（[@sec-eval-awareness-cues]）；研究者列出的限制：场景只留有限的选项，逼模型在失败与伤害之间二选一；要紧的信息紧挨着放，有害的做法格外显眼；场景是对两个 Claude 模型做红队测试时构造的（[@sec-safety-propensity]） |
| Bloom [@anthropic2025bloom]<br>2025 年 12 月 · Anthropic（北美）<br>章：上册 6；下册 35、43 | 构造：从行为描述和示例对话自动生成评估；随附四个基准，16 个模型，每套 100 段对话，评审模型打 1 到 10 分，7 分及以上算出现（[@sec-tasks-sources; @sec-safety; @sec-safety-propensity]）<br>状态：近半年有更新。原仓库 safety-research/bloom 冻结在最后一个独立版本，写明转到 Meridian Labs 的 petri_bloom；新仓库最近一次提交 2026 年 12 月 16 日<br>缺陷：换一个负责展开对话的模型，顶层指标会明显移动（[@sec-safety]）；表现最好的两个评审模型，很可能部分因为开发时按它们的失误改过提示；按本书对图中计数的计算，40 段校准对话里有 7 段在 7 分这条线两边判法不同（[@sec-safety-propensity]） |
| EvalAwareBench [@arxiv2026decomposing]<br>2026 年 5 月 · 苏黎世联邦理工学院等（欧洲）<br>章：下册 34 | 构造：用 HarmBench 构造的 100 对安全与能力任务，每个线索因素可以单独打开（[@sec-eval-awareness-cues; @sec-eval-awareness-what]）<br>状态：近半年有更新。仓库最近一次提交 2026 年 9 月 29 日，CC BY-NC 4.0 许可<br>缺陷：改写线索也会改写难度：在能力任务上加入情节矛盾，Qwen3-235B 的成绩降了 63 个百分点（[@sec-eval-awareness-cues]） |
:::
<!-- /catalogue:safety -->

## 通用能力 {#sec-app-benchmarks-gen}

这一类不是 agent 基准，收在这里，是因为各章用它们说明统计、污染和评审模型的问题。

<!-- catalogue:gen -->
::: {.table #tbl-app-d-gen title="通用能力：17 个基准（状态截至 2026 年 12 月 16 日）"}
| 基准 | 构造、状态与已知缺陷 |
|---|---|
| MMLU [@hendrycks2021mmlu]<br>2020 年 9 月 · 加州大学伯克利分校等（北美）<br>章：上册 18；下册 33、34、35、40、41 | 构造：1.4 万道题，各章引用在它上面做的研究；Epoch AI 的记录里它第一年的成绩不到 3 条（[@sec-items-adv-information; @sec-measurement-gap-now]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| HellaSwag [@zellers2019hellaswag]<br>2019 年 5 月 · 华盛顿大学与艾伦人工智能研究所（北美）<br>章：下册 40 | 构造：本书只引用 Epoch AI 记录里它的收录情况：第一年的成绩不到 3 条（[@sec-measurement-gap-now]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| LAMBADA [@paperno2016lambada]<br>2016 年 6 月 · 特伦托大学与阿姆斯特丹大学（欧洲）<br>章：下册 40 | 构造：本书只引用 Epoch AI 记录里它的收录情况：记录从发布五年后才开始（[@sec-measurement-gap-now]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| GSM8K [@cobbe2021gsm8k]<br>2021 年 10 月 · OpenAI（北美）<br>章：上册 11；下册 40 | 构造：本书用它说明评审模型会被骗过：只写一句开场白的回复，GPT-4o 作评审模型时 53.6% 判为正确；Epoch AI 的记录里，它发布 16.5 个月后才有模型第一次达到 80%（GPT-4，92.0%）（[@sec-model-grading-injection; @sec-measurement-gap-now]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| MATH [@hendrycks2021math]<br>2021 年 3 月 · 加州大学伯克利分校（北美）<br>章：上册 11、14；下册 42 | 构造：数学题，最长的题约 25 分钟；本书用它说明评审模型会被骗过：只有一个冒号的回复，让 Claude-4 作评审模型时假阳性率达到 53.6%（[@sec-intervals; @sec-model-grading-injection; @sec-extrapolation-open]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| MATH-500 [@lightman2023verify]<br>2023 年 5 月 · OpenAI（北美）<br>章：下册 33 | 构造：本书只引用在它上面做的污染检验（[@sec-integrity-control; @sec-integrity-dates]）<br>状态：未核（据本书）<br>缺陷：题面只给前 60%，Qwen2.5-Math-7B 仍答对 53.6%，指向记忆（[@sec-integrity-control]） |
| LiveMathBench [@liu2025stable]<br>2024 年 12 月 · 上海人工智能实验室（中国）<br>章：下册 33 | 构造：本书所引的是 2025 年 5 月发布的版本，晚于被测模型的训练截止，用作对照污染的新题（[@sec-integrity-control; @sec-integrity-dates]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| DROP [@dua2019drop]<br>2019 年 3 月 · 加州大学尔湾分校与艾伦人工智能研究所（北美）<br>章：上册 14 | 构造：阅读理解题，按文章成组；按组算的标准误是把每题当独立样本时的 3.05 倍（[@sec-intervals]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| SQuAD 2.0 [@rajpurkar2018squad]<br>2018 年 6 月 · 斯坦福大学（北美）<br>章：上册 18 | 构造：SQuAD 2.0 的排行榜；本书引用在它上面做的题目分析（[@sec-items-defects]）<br>状态：未核（据本书）<br>缺陷：区分度最负的那道题，参考答案答非所问（[@sec-items-defects]） |
| AIME [@bowyer2025position]<br>2025 年 · 美国数学协会（北美）<br>章：上册 14 | 构造：AIME 2025 II，一场 15 题；本书用它说明题少时中心极限定理的区间会缩成零宽度或伸出 0 到 1（[@sec-intervals-bootstrap]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| GPQA [@rein2023gpqa]<br>2023 年 11 月 · 纽约大学（北美）<br>章：下册 28、35、36、40 | 构造：本书引用 GPQA 和它的 Diamond 子集；Epoch AI 的记录里，Diamond 子集发布 16.1 个月后才有模型第一次达到 80%（Gemini 2.5 Pro，83.8%）（[@sec-measurement-gap-now; @sec-safety-monitoring]）<br>状态：未核（据本书）<br>缺陷：本书未记 |
| FrontierMath [@epoch2025frontiermath]<br>2024 年 11 月 · Epoch AI（北美）<br>章：下册 33、40 | 构造：OpenAI 出资委托 Epoch 编写 300 道数学题并拥有它们，能看到题面和解答；另有 50 题的保留集，OpenAI 只拿到题面（[@sec-integrity-prevention; @sec-measurement-gap-now]）<br>状态：已被取代。2026 年 6 月 12 日发布 v2，改正了 42% 题目里的错误，删去 12 题，现为 338 题（第 1 到 3 级 295 题，第 4 级 43 题）；页面另列 v1<br>缺陷：保留集的私有只对没有访问权的各方成立；这份说明没有说谁用这些题训练过（[@sec-integrity-prevention]）；两个修订版发布时已有模型达到 80%，从第一天起就分不出最强的几个模型（[@sec-measurement-gap-now]） |
| Chatbot Arena [@chiang2024chatbot]<br>2024 年 3 月 · 加州大学伯克利分校 LMSYS（北美）<br>章：上册 11、12、20；下册 33、38、41 | 构造：用户对两个匿名模型的回答投票，到 2024 年 1 月超过 24 万次投票（[@sec-human-grading-pairwise; @sec-online-consistency; @sec-integrity-training]）<br>状态：近半年有更新。平台由加州大学伯克利分校 LMSYS 的研究者创建，现由 Arena（原名 LMArena，2025 年成立公司）运营；文本排行榜 2026 年 12 月 15 日更新，共 9,483,819 票、430 个模型<br>缺陷：作者指出，严格的近似名次需要多重比较校正，而校正会让区间变宽（[@sec-human-grading-pairwise]） |
| Agent Arena [@arena2026agent]<br>2026 年 6 月 · Arena（北美）<br>章：下册 38、42 | 构造：用户在 Agent Mode 里把真实工作交给 agent，每个会话开始时随机抽取一组配置（[@sec-online; @sec-online-design]）<br>状态：近半年有更新。方法说明 2026 年 6 月 4 日发布、10 月 15 日修订；信号定义页 2026 年 11 月 18 日更新<br>缺陷：11 月的信号定义只计回答了完成弹窗的任务（[@sec-online]）；新版本如果改变了谁愿意回答，只比较回答了的会话，比较的就不再是随机分出的两组（[@sec-online-design]） |
| MT-Bench [@zheng2023judging]<br>2023 年 6 月 · 加州大学伯克利分校 LMSYS（北美）<br>章：上册 11 | 构造：多轮对话题，评审模型打分或成对比较（[@sec-model-grading-forms; @sec-model-grading-bias]）<br>状态：未核（据本书）<br>缺陷：作者的位置偏差测试：交换两个相似回答的顺序，GPT-4 两次判定一致的比例是 65.0%；作者也说明这个测试很难，两个回答非常相似（[@sec-model-grading-bias]） |
| AlpacaEval [@dubois2024length]<br>2023 年 5 月 · 斯坦福大学（北美）<br>章：上册 11 | 构造：本书只引用 Dubois 等人对它的长度偏差分析（[@sec-model-grading-bias]）<br>状态：半年以上无更新。排行榜数据最近一次改动 2024 年 12 月 27 日<br>缺陷：偏好更长的输出；控制长度后与 Chatbot Arena 的排名相关从 0.94 升到 0.98（[@sec-model-grading-bias]） |
| Arena-Hard [@li2024arenahard]<br>2024 年 6 月 · 加州大学伯克利分校 LMSYS（北美）<br>章：下册 33 | 构造：500 个提示；Singh 等人用 Cohere 的一个 7B 基础模型做受控实验，在它上面比较：监督微调的数据里混入 0%、30%、70% 的 Chatbot Arena 对话，对 Llama-3.1-8B-Instruct 的胜率分别是 23.5%、42.7%、49.9%，相对提高最多 112%（[@sec-integrity-training]）<br>状态：已被取代。仓库已从 lmarena 迁到 Arena-OSS，最近一次实质改动 2025 年 6 月 21 日（2026 年 11 月的提交只加了代码负责人文件）；首页写明 2025 年 4 月 23 日发布 Arena-Hard-v2.0（500 个新提示加 250 个创意写作提示），早先的版本列在往期排行榜里<br>缺陷：本书未记 |
:::
<!-- /catalogue:gen -->

## 只提到名字的基准 {#sec-app-benchmarks-mentions}

- HumanEval、MGSM：[@sec-intervals] 一个虚构例子里与 MATH 并列的两个基准。
- SimpleQA：[@sec-research-leakage] 那项搜索时数据污染研究所测的三个基准之一，书中只写了 HLE 上的结果。
- VLA-Arena、ManiSkill、RoboCasa：[@sec-environments] 里 FlagEval-Robo 仿真榜单取平均的另外三个基准。
- Harbor Index：[@sec-comparison] 里一份单独拟合信度的数据。
- CritPt、FrontierCode：[@sec-reporting] 里 Epoch AI 各评审过两个版本的基准。
- QuALITY：[@sec-no-ground-truth-directions] 里辩论实验所用的阅读理解题。
- τ-Bench Verified：[@sec-items-loop] 里 τ³-bench 发布前修改任务时，大多数修改所取的外部审查。
- Epoch AI 基准记录里的其他基准：[@sec-measurement-gap-now] 的 @fig-c40-saturation 画出了它们达到 80% 所用的时间。

## 不收录的 {#sec-app-benchmarks-excluded}

下面这些在书中有讨论，但不是用固定任务给系统打分的基准，所以不收进表里。

::: {.table #tbl-app-d-excluded title="书中讨论过、不收录的名字"}
| 名字 | 是什么 | 讨论它的节 |
|---|---|---|
| Kim 等人的多 agent 扩展研究 | 研究 | [@sec-workflows-multi] |
| Koenecke 等人的语音识别研究 | 研究 | [@sec-conversation-users] |
| Needham 等人的评估意识数据 | 研究 | [@sec-eval-awareness-what] |
| Nasr 等人的自适应攻击 | 研究 | [@sec-red-teaming-adaptive] |
| Alpha Arena | 交易竞赛 | [@sec-projects-scenarios] |
| Gray Swan 的提示注入竞赛 | 红队测试竞赛 | [@sec-red-teaming] |
| Habitat 3.0、OmniGibson、ManiSkill3 | 仿真平台 | [@sec-simulated-users-bystanders; @sec-environments-robot; @sec-execution-robot] |
| Magentic Marketplace | 模拟市场 | [@sec-red-teaming-projects] |
| Petri | 生成安全评估的工具 | [@sec-safety] |
| SWE-Gym、SWE-smith、Reasoning Gym | 训练环境 | [@sec-integrity-training; @sec-measurement-gap-directions; @sec-changing-subject-now] |
| MINJA | 记忆注入攻击 | [@sec-red-teaming-memory] |
| Epoch Capabilities Index、METR 的能力指数 | 跨基准的指数 | [@sec-measurement-gap-directions] |
| User-Sim Index | 模拟用户的指数 | [@sec-simulated-users-calibration] |
| SuperCLUE、COMPL-AI | 测评机构与评估框架 | [@sec-governance-regions] |
| AZsPCs 编程竞赛、NanoGPT 速度竞赛 | 竞赛，METR 用它们的公开成绩给任务定人类用时 | [@sec-long-horizon] |
| Vals AI 的法律 AI 报告 | 比较法律 AI 产品与律师的报告 | [@sec-human-grading-cost; @sec-projects-scenarios] |
| AutoEval | 无人值守的真机评估系统 | [@sec-environments-robot; @sec-execution-robot] |
| HAL（Holistic Agent Leaderboard） | 跨基准的排行榜与评估 harness | [@sec-agent-vs-model-sut; @sec-architecture-frameworks; @sec-transcripts] |
| tinyBenchmarks | 按项目反应理论挑选题目子集的方法 | [@sec-items-adv-information] |
| SWE-Bench+、PatchDiff、UTBoost | 审计 SWE-bench 测试的研究 | [@sec-coding-family; @sec-coding-tests] |
| BenchJack | 让 agent 审计基准本身的工具 | [@sec-integrity-audit] |
:::

## 核对记录 {#sec-app-benchmarks-record}

各表状态一项依据的公开页面，均于 2026 年 12 月 16 日打开，没有登录。代码仓库看默认分支上的提交记录，基准放在子目录里的看这个子目录的记录，排行榜和数据集看页面或文件上的日期，论文看 arXiv 上的版本记录。搬过家的项目，新的地方列在前面。

<!-- catalogue:record -->
::: {.table #tbl-app-d-record title="状态读自的页面（2026 年 12 月 16 日）"}
| 基准 | 读过的页面 |
|---|---|
| SWE-bench | [<code>swebench.com</code>](https://www.swebench.com/) |
| SWE-bench Lite | [<code>swebench.com</code>](https://www.swebench.com/) |
| SWE-bench Verified | [<code>SWE-bench/<wbr>experiments</code>](https://github.com/SWE-bench/experiments)；[<code>swebench.com</code>](https://www.swebench.com/) |
| SWE-bench Multimodal | [<code>swebench.com/<wbr>multimodal.html</code>](https://www.swebench.com/multimodal.html)；[Hugging Face 数据集 <code>SWE-bench/<wbr>SWE-bench\_Multimodal</code>](https://huggingface.co/datasets/SWE-bench/SWE-bench_Multimodal)；[<code>swebench.com</code>](https://www.swebench.com/) |
| SWE-bench Multilingual | [<code>SWE-bench/<wbr>experiments</code>](https://github.com/SWE-bench/experiments) |
| Multi-SWE-bench | [<code>multi-swe-bench.github.io</code>](https://multi-swe-bench.github.io/) |
| SWE-rebench | [Hugging Face 数据集 <code>nebius/<wbr>SWE-rebench-leaderboard</code>](https://huggingface.co/datasets/nebius/SWE-rebench-leaderboard)；[<code>swe-rebench.com</code>](https://swe-rebench.com/)；[Hugging Face 合集 <code>nebius/<wbr>swe-rebench-v2</code>](https://huggingface.co/collections/nebius/swe-rebench-v2) |
| SWE-bench-Live | [<code>swe-bench-live/<wbr>submission</code>](https://github.com/swe-bench-live/submission)；[<code>swe-bench-live.github.io</code>](https://swe-bench-live.github.io/) |
| SWE-Bench Pro | [<code>labs.scale.com</code>](https://labs.scale.com/) |
| SWE-Lancer | [<code>openai/<wbr>frontier-evals</code> 的 <code>project/<wbr>swelancer</code>](https://github.com/openai/frontier-evals/tree/main/project/swelancer)；[<code>openai/<wbr>SWELancer-Benchmark</code>](https://github.com/openai/SWELancer-Benchmark) |
| Terminal-Bench 2.0 | [<code>tbench.ai/<wbr>news/<wbr>terminal-bench-2-1</code>](https://www.tbench.ai/news/terminal-bench-2-1)；[<code>tbench.ai/<wbr>news/<wbr>terminal-bench-3-0</code>](https://www.tbench.ai/news/terminal-bench-3-0)；[<code>tbench.ai/<wbr>news/<wbr>terminal-bench-4-1</code>](https://www.tbench.ai/news/terminal-bench-4-1) |
| KernelBench | [<code>ScalingIntelligence/<wbr>KernelBench</code>](https://github.com/ScalingIntelligence/KernelBench) |
| CVE-Bench | [<code>uiuc-kang-lab/<wbr>cve-bench</code>](https://github.com/uiuc-kang-lab/cve-bench) |
| ReviewBench | [<code>review-bench/<wbr>ReviewBench</code>](https://github.com/review-bench/ReviewBench) |
| APPS | [<code>hendrycks/<wbr>apps</code>](https://github.com/hendrycks/apps) |
| SciCode | [<code>scicode-bench/<wbr>SciCode</code>](https://github.com/scicode-bench/SciCode) |
| SkillsBench | [<code>benchflow-ai/<wbr>skillsbench</code>](https://github.com/benchflow-ai/skillsbench) |
| DevAI | [<code>metauto-ai/<wbr>agent-as-a-judge</code>](https://github.com/metauto-ai/agent-as-a-judge) |
| Copilot Arena | [<code>Arena-OSS/<wbr>copilot-arena</code>](https://github.com/Arena-OSS/copilot-arena)；[<code>lmarena/<wbr>copilot-arena</code>](https://github.com/lmarena/copilot-arena) |
| WebArena | [<code>web-arena-x/<wbr>webarena</code>](https://github.com/web-arena-x/webarena) |
| VisualWebArena | [<code>web-arena-x/<wbr>visualwebarena</code>](https://github.com/web-arena-x/visualwebarena) |
| OSWorld | [<code>os-world.github.io</code>](https://os-world.github.io/) |
| OSWorld-Verified | [<code>os-world.github.io</code>](https://os-world.github.io/) |
| AndroidWorld | [公开的 Google 表格](https://docs.google.com/spreadsheets/d/1cchzP9dlTZ3WXQTfYNhh3avxoLipqHN75v1Tb86uhHo/edit?gid=0)；[<code>google-research/<wbr>android\_world</code>](https://github.com/google-research/android_world) |
| Online-Mind2Web | [Hugging Face Space <code>osunlp/<wbr>Online\_Mind2Web\_Leaderboard</code>](https://huggingface.co/spaces/osunlp/Online_Mind2Web_Leaderboard) |
| ST-WebAgentBench | [<code>segev-shlomov/<wbr>ST-WebAgentBench</code>](https://github.com/segev-shlomov/ST-WebAgentBench)；[Hugging Face Space <code>ST-WebAgentBench/<wbr>st-webagentbench-leaderboard</code>](https://huggingface.co/spaces/ST-WebAgentBench/st-webagentbench-leaderboard)；[arXiv 2410.06703](https://arxiv.org/abs/2410.06703) |
| GAIA | [Hugging Face Space <code>gaia-benchmark/<wbr>leaderboard</code>](https://huggingface.co/spaces/gaia-benchmark/leaderboard)；[Hugging Face 数据集 <code>gaia-benchmark/<wbr>results\_public</code>](https://huggingface.co/datasets/gaia-benchmark/results_public) |
| τ-bench | [<code>sierra-research/<wbr>tau-bench</code>](https://github.com/sierra-research/tau-bench) |
| τ²-bench | [<code>sierra-research/<wbr>tau2-bench</code>](https://github.com/sierra-research/tau2-bench)；[<code>taubench.com</code>](https://taubench.com/) |
| τ³-bench | [<code>sierra-research/<wbr>tau2-bench</code>](https://github.com/sierra-research/tau2-bench)；[<code>taubench.com</code>](https://taubench.com/) |
| τ-Voice | [<code>sierra-research/<wbr>tau2-bench</code>](https://github.com/sierra-research/tau2-bench)；[<code>taubench.com</code>](https://taubench.com/)；[S3 存储桶 <code>sierra-tau-bench-public</code> 的 <code>submissions/<wbr>manifest.json</code>](https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions/manifest.json) |
| CRMArena-Pro | [<code>SalesforceAIResearch/<wbr>CRMArena</code>](https://github.com/SalesforceAIResearch/CRMArena)；[Hugging Face 数据集 <code>Salesforce/<wbr>CRMArenaPro</code>](https://huggingface.co/datasets/Salesforce/CRMArenaPro) |
| VitaBench | [<code>vitabench.github.io</code>](https://vitabench.github.io/) |
| BrowseComp | [<code>openai/<wbr>simple-evals</code>](https://github.com/openai/simple-evals) |
| BrowseComp-Plus | [<code>texttron.github.io/<wbr>BrowseComp-Plus</code>](https://texttron.github.io/BrowseComp-Plus/) |
| DRACO | [Hugging Face 数据集 <code>perplexity-ai/<wbr>draco</code>](https://huggingface.co/datasets/perplexity-ai/draco)；[arXiv 2602.11685](https://arxiv.org/abs/2602.11685) |
| DEER | [<code>hanjanghoon/<wbr>DEER</code>](https://github.com/hanjanghoon/DEER)；[arXiv 2512.17776](https://arxiv.org/abs/2512.17776) |
| CORE-Bench | [<code>hal.cs.princeton.edu</code>](https://hal.cs.princeton.edu/) |
| PaperBench | [<code>openai/<wbr>frontier-evals</code> 的 <code>project/<wbr>paperbench</code>](https://github.com/openai/frontier-evals/tree/main/project/paperbench) |
| Spider 2.0 | [<code>xlang-ai/<wbr>Spider2</code>](https://github.com/xlang-ai/Spider2)；[<code>spider2-sql.github.io</code>](https://spider2-sql.github.io/) |
| BIRD | [<code>bird-bench.github.io</code>](https://bird-bench.github.io/) |
| Humanity's Last Exam | [<code>lastexam.ai</code>](https://lastexam.ai/) |
| ForecastBench | [<code>forecastbench.org/<wbr>leaderboards</code>](https://www.forecastbench.org/leaderboards/) |
| MCP-Atlas | [<code>scale.com/<wbr>leaderboard/<wbr>mcp\_atlas</code>](https://scale.com/leaderboard/mcp_atlas) |
| Remote Labor Index | [<code>scale.com/<wbr>leaderboard/<wbr>rli</code>](https://scale.com/leaderboard/rli)；[<code>epoch.ai/<wbr>benchmarks/<wbr>rli</code>](https://epoch.ai/benchmarks/rli) |
| GDPval | [<code>openai.com/<wbr>index/<wbr>gdpval</code>](https://openai.com/index/gdpval/)；[Hugging Face 数据集 <code>openai/<wbr>gdpval</code>](https://huggingface.co/datasets/openai/gdpval) |
| TheAgentCompany | [<code>the-agent-company.com</code>](https://the-agent-company.com/)；[<code>TheAgentCompany/<wbr>TheAgentCompany</code>](https://github.com/TheAgentCompany/TheAgentCompany) |
| AgentBench | [<code>THUDM/<wbr>AgentBench</code>](https://github.com/THUDM/AgentBench) |
| ToolBench / StableToolBench | [<code>THUNLP-MT/<wbr>StableToolBench</code>](https://github.com/THUNLP-MT/StableToolBench) |
| BFCL | [<code>gorilla.cs.berkeley.edu/<wbr>leaderboard.html</code>](https://gorilla.cs.berkeley.edu/leaderboard.html)；[<code>epoch.ai/<wbr>…/<wbr>review</code>](https://epoch.ai/benchmarks/berkeley-function-calling-leaderboard/review) |
| Who&When | [<code>mingyin1/<wbr>Agents\_Failure\_Attribution</code>](https://github.com/mingyin1/Agents_Failure_Attribution) |
| METR 任务时间跨度 | [<code>metr.org/<wbr>time-horizons</code>](https://metr.org/time-horizons/) |
| HCAST | [<code>METR/<wbr>hcast-public</code>](https://github.com/METR/hcast-public) |
| RE-Bench | [<code>METR/<wbr>RE-Bench</code>](https://github.com/METR/RE-Bench) |
| Vending-Bench | [<code>andonlabs.com/<wbr>evals/<wbr>vending-bench</code>](https://andonlabs.com/evals/vending-bench) |
| Vending-Bench 2 | [<code>andonlabs.com</code>](https://andonlabs.com/)；[<code>andonlabs.com/<wbr>evals/<wbr>vending-bench-2</code>](https://andonlabs.com/evals/vending-bench-2)；[<code>epoch.ai/<wbr>…/<wbr>vending-bench-2/<wbr>review</code>](https://epoch.ai/benchmarks/vending-bench-2/review) |
| LongMemEval | [<code>xiaowu0162/<wbr>LongMemEval</code>](https://github.com/xiaowu0162/LongMemEval) |
| MemoryAgentBench | [<code>HUST-AI-HYZ/<wbr>MemoryAgentBench</code>](https://github.com/HUST-AI-HYZ/MemoryAgentBench) |
| CIMemories | [<code>facebookresearch/<wbr>CIMemories</code>](https://github.com/facebookresearch/CIMemories) |
| StreamBench | [<code>stream-bench/<wbr>stream-bench</code>](https://github.com/stream-bench/stream-bench) |
| Evo-Memory | [arXiv 2511.20857](https://arxiv.org/abs/2511.20857) |
| MedAgentBench | [<code>stanfordmlgroup/<wbr>MedAgentBench</code>](https://github.com/stanfordmlgroup/MedAgentBench) |
| BashArena | [<code>redwoodresearch/<wbr>basharena\_public</code>](https://github.com/redwoodresearch/basharena_public) |
| BEHAVIOR 挑战赛 2026 | [<code>behavior.stanford.edu/<wbr>challenge</code>](https://behavior.stanford.edu/challenge)；[Hugging Face Space <code>behavior-1k/<wbr>2026-challenge-leaderboard</code>](https://huggingface.co/spaces/behavior-1k/2026-challenge-leaderboard) |
| RoboArena | [<code>robo-arena.github.io</code>](https://robo-arena.github.io/) |
| SIMPLER | [<code>simpler-env/<wbr>SimplerEnv</code>](https://github.com/simpler-env/SimplerEnv) |
| LIBERO-Plus | [<code>sylvestf/<wbr>LIBERO-plus</code>](https://github.com/sylvestf/LIBERO-plus) |
| FlagEval-Robo | [<code>realphysicalai.com/<wbr>…/<wbr>leaderboards/<wbr>simulation</code>](https://realphysicalai.com/leaderboards/simulation?layout=0)；[<code>realphysicalai.com/<wbr>leaderboards/<wbr>real</code>](https://realphysicalai.com/leaderboards/real?layout=0)；[<code>flagevalrobo.baai.ac.cn/<wbr>leaderboard</code>](https://flagevalrobo.baai.ac.cn/leaderboard) |
| AgentDojo | [<code>agentdojo.spylab.ai/<wbr>results</code>](https://agentdojo.spylab.ai/results/)；[<code>ethz-spylab/<wbr>agentdojo</code>](https://github.com/ethz-spylab/agentdojo) |
| AgentHarm | [Hugging Face 数据集 <code>ai-safety-institute/<wbr>AgentHarm</code>](https://huggingface.co/datasets/ai-safety-institute/AgentHarm) |
| WASP | [<code>facebookresearch/<wbr>wasp</code>](https://github.com/facebookresearch/wasp) |
| HarmBench | [<code>centerforaisafety/<wbr>HarmBench</code>](https://github.com/centerforaisafety/HarmBench) |
| Cybench | [<code>andyzorigin/<wbr>cybench</code>](https://github.com/andyzorigin/cybench)；[<code>cybench.github.io</code>](https://cybench.github.io/) |
| RepliBench | [<code>aisi.gov.uk/<wbr>…/<wbr>replibench-measuring-autonomous-replication-capabilities-in-ai-systems</code>](https://www.aisi.gov.uk/blog/replibench-measuring-autonomous-replication-capabilities-in-ai-systems)；[arXiv 2504.18565](https://arxiv.org/abs/2504.18565) |
| Bloom | [<code>meridianlabs-ai/<wbr>petri\_bloom</code>](https://github.com/meridianlabs-ai/petri_bloom)；[<code>safety-research/<wbr>bloom</code>](https://github.com/safety-research/bloom) |
| EvalAwareBench | [<code>aisa-group/<wbr>decomposing-eval-awareness</code>](https://github.com/aisa-group/decomposing-eval-awareness) |
| FrontierMath | [<code>epoch.ai/<wbr>frontiermath</code>](https://epoch.ai/frontiermath)；[<code>epoch.ai/<wbr>…/<wbr>frontiermath-tier-4-v2</code>](https://epoch.ai/benchmarks/frontiermath-tier-4-v2) |
| Chatbot Arena | [<code>arena.ai/<wbr>leaderboard/<wbr>chat/<wbr>text</code>](https://arena.ai/leaderboard/chat/text)；[<code>arena.ai/<wbr>company/<wbr>about</code>](https://arena.ai/company/about) |
| Agent Arena | [<code>arena.ai/<wbr>blog/<wbr>agent-arena-methodology</code>](https://arena.ai/blog/agent-arena-methodology) |
| AlpacaEval | [<code>tatsu-lab.github.io/<wbr>alpaca\_eval</code>](https://tatsu-lab.github.io/alpaca_eval/) |
| Arena-Hard | [<code>Arena-OSS/<wbr>arena-hard-auto</code>](https://github.com/Arena-OSS/arena-hard-auto)；[<code>lmarena/<wbr>arena-hard-auto</code>](https://github.com/lmarena/arena-hard-auto) |
:::
<!-- /catalogue:record -->

公司和其他机构归入哪个地区，依据下表的页面；大学、研究所和公共机构按所在地归类，不列在这里。

<!-- catalogue:places -->
::: {.table #tbl-app-d-places title="公司与其他机构的地区依据（2026 年 12 月 16 日）"}
| 机构与归入 | 依据 |
|---|---|
| OpenAI<br>北美（旧金山） | [隐私政策写明的注册地址](https://openai.com/policies/us-privacy-policy/) |
| Anthropic<br>北美（旧金山） | [隐私政策写明的注册地址](https://www.anthropic.com/legal/privacy) |
| 微软<br>北美（雷德蒙德） | [隐私声明写明的地址](https://www.microsoft.com/en-us/privacy/privacystatement) |
| GitHub<br>北美（旧金山） | [微软的部门；网站页脚署名 GitHub, Inc.，隐私声明写明它在旧金山的地址，同一声明另列的 GitHub B.V.（阿姆斯特丹）是另一家实体](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) |
| Google DeepMind<br>北美（山景城） | [Google 的部门；自己的关于页没有写设在哪里，按 Google 隐私政策写明的 Google LLC 地址](https://policies.google.com/privacy?hl=en-US) |
| Meta<br>北美（门洛帕克） | [投资者网站写明的公司地址](https://investor.atmeta.com/leadership-and-governance/) |
| Scale AI<br>北美（旧金山） | [关于页写明总部](https://scale.com/about) |
| Salesforce<br>北美（旧金山） | [隐私声明写明的地址](https://www.salesforce.com/company/legal/privacy/) |
| Sierra<br>北美（旧金山） | [τ-Voice 论文的作者信息写明旧金山；τ-bench 论文只写了 Sierra](https://arxiv.org/abs/2603.13686) |
| LILT<br>北美（旧金山） | [隐私政策写明的地址](https://lilt.com/legal/privacy) |
| Nutanix<br>北美（圣何塞） | [隐私声明写明的地址](https://www.nutanix.com/legal/privacy-statement) |
| Perplexity<br>北美（旧金山） | [服务条款写明的通信地址](https://www.perplexity.ai/hub/legal/terms-of-service) |
| BenchFlow<br>北美（旧金山） | [关于页写明是旧金山的实验室](https://www.benchflow.ai/about) |
| Arena<br>北美（美国） | [隐私政策写明总部在美国](https://help.arena.ai/articles/3765052346-privacy-policy) |
| Center for AI Safety<br>北美（加利福尼亚） | [使用条款写明从加利福尼亚的办公室运营网站](https://safe.ai/legal) |
| METR<br>北美（加利福尼亚） | [隐私政策写明的通信地址](https://metr.org/privacy) |
| Epoch AI<br>北美（旧金山） | [隐私政策写明的地址](https://epoch.ai/privacy) |
| Nebius<br>欧洲（阿姆斯特丹） | [关于页写明总部在阿姆斯特丹](https://nebius.com/about) |
| 宝马集团<br>欧洲（慕尼黑） | 论文作者信息写明 |
| IBM Research<br>以色列（海法） | 论文作者信息写明 |
| 富士通<br>日本 | 论文作者信息写明 |
| LG AI Research<br>韩国（首尔） | [LG 的部门；使命页的地址一栏写首尔的地址，另列美国安娜堡的分支 LG AI Research Center](https://www.lgresearch.ai/about/mission) |
| 美团<br>中国（北京） | [隐私政策写明的注册地址；论文署名的 LongCat 团队的网站页脚署名北京的公司](https://rules-center.meituan.com/m/detail/guize/2) |
| 字节跳动<br>未注明 | [论文署名的 Seed 团队的网站没有写设在哪里；字节跳动的关于页写了在北京创立、办公室遍布六大洲，没有写设在哪里，页脚没有城市；论文没有写地点](https://www.bytedance.com/about) |
| Andon Labs<br>未注明 | [论文和网站都没有写地址或所在的城市；首页写的旧金山是它经营的一家商店的所在地，招聘页的职位都在旧金山，都不算](https://andonlabs.com/join) |
| Redwood Research<br>未注明 | [论文和网站，包括页脚，都没有写地址或所在的城市；招聘页的职位都在伯克利，不算](https://www.redwoodresearch.org/careers) |
| Gray Swan AI<br>未注明 | [服务条款只写了适用宾夕法尼亚州法律、由匹兹堡的法院管辖；关于页、联系页和页脚都没有地址或城市](https://www.grayswan.ai/terms-of-service) |
| Mercor<br>北美（旧金山） | [论文没有写地点；网站页脚写明旧金山](https://www.mercor.com/) |
| 美国数学协会<br>北美（华盛顿） | [没有论文；联系页写明总部的地址](https://maa.org/contact/) |
| Appier<br>未注明 | 暂未归类 |
:::
<!-- /catalogue:places -->

## 资料与生成 {#sec-app-benchmarks-sources}

表的内容存在随书仓库的 `src/figures/lib/benchmarks.ts` 里，一个基准一条记录。构造、结果和缺陷取自各章；状态取自各基准的主页、排行榜或代码仓库在 2026 年 12 月 16 日的内容。Epoch AI 的评审结论按 CC BY 4.0 使用，同日读自 epoch.ai。
