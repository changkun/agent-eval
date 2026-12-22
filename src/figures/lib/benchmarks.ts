// The benchmark catalogue (appendix D, sec-app-benchmarks): one record per benchmark the
// chapters discuss. tools/catalogue.ts writes the appendix tables from this file, and
// lib/app-d-index.ts for the filterable view (src/figures/app-d-catalogue.ts); it finds
// the chapters that name each benchmark by searching the chapter files with match and
// key, so that column is computed, not stored.
//
// Where each field comes from:
//   name, build   the chapters. key is the citation the chapters
//                 use for it. cite is a source shown beside the name only, for a row whose
//                 source the chapters also cite for other things (AIME), so it stays out of
//                 the chapter search. A paper the chapters do not cite has its entry in
//                 refs/app-d.bib, checked against its arXiv abstract page on 2026-12-16.
//   build1        the 构造 of a first-volume edition (catalogue.ts --volume 1), for a row
//                 where dropping the clauses with numbers chapters 1 to 24 do not state
//                 would leave too little.
//   date          first public release: the first arXiv version or the release page.
//                 AlpacaEval: its repository's creation and citation (2023-05); AIME: the
//                 competition year the book uses.
//   org, region   the first author's first affiliation at release: the first arXiv
//                 version's author block, or the release page's own credit (Agentic
//                 Misalignment: Anthropic's page of June 2025; the later arXiv version lists
//                 its first author at University College London). A university, a research
//                 institute or a public body is placed where it is. A company or another organisation is
//                 placed where the paper's author block says it is, or else where its own
//                 page says it is: an address, a sentence naming its base, or a city in its
//                 own footer or contact page (PLACES below names each page). A unit of a
//                 company is placed by its own page if that page says where it is based (a
//                 branch or a regional entity the page also lists does not count), else by
//                 its parent's. A careers page listing where roles sit, or a governing-law
//                 clause, does not count; with neither, "unk". Hong Kong is
//                 written 中国香港 and counted under 中国. A first affiliation in Taiwan is
//                 left "unk" for the author to decide. Chapter 39's regional tables do not
//                 override this (AgentHarm).
//   status        live: read on a public page on asOf with plain curl, or in a browser where
//                 a site refuses curl, no login and no challenge; the word follows the rules
//                 in STATUS below; src lists every page the text rests on, the new home first
//                 for a project that moved. t1 replaces the text in a first-volume edition
//                 where it compares with a second-volume fact. book: not checked live; text
//                 says what the book itself states, if anything.
//   where         the sections that discuss it, main one first.
//   defects       known defects the book documents or the source itself states, each with
//                 the section that discusses it. No verdicts of its own. remark is
//                 printed after 本书未记 where a chapter says no audit was found.
//   match         how the chapters write its name (tools/catalogue.ts recomputes the
//                 chapters column from it and from key).

export type Domain = "code" | "web" | "conv" | "research" | "work" | "long" | "auto" | "safety" | "gen";
export type Region = "cn" | "hk" | "eu" | "na" | "il" | "jp" | "kr" | "unk";
export type Word = "recent" | "idle" | "replaced" | "stopped" | "nodate" | "book";

export interface Note { sec: string; t: string }
export interface Status { w: Word; t: string; t1?: string; src?: string[]; asOf?: string }
export interface Bench {
  id: string;
  name: string;
  domain: Domain;
  date: string; // "2023-10", or "2025" when only the year is known; "" renders as 页面未注明
  org: string;
  region: Region;
  key?: string;
  cite?: string;
  build: string;
  build1?: string;
  status: Status;
  where: string[];
  defects: Note[];
  remark?: Note;
  regionNote?: string; // printed after the region, e.g. where a chapter places it differently
  match: string;
}

export const LIVE_DATE = "2026-12-16";

export const DOMAINS: { id: Domain; zh: string; en: string }[] = [
  { id: "code", zh: "编码", en: "Coding" },
  { id: "web", zh: "网页与计算机操作", en: "Web and computer use" },
  { id: "conv", zh: "对话与客服", en: "Conversation and customer service" },
  { id: "research", zh: "研究", en: "Research" },
  { id: "work", zh: "工作流与多 agent", en: "Workflows and multi-agent systems" },
  { id: "long", zh: "长时程任务", en: "Long-horizon tasks" },
  { id: "auto", zh: "自主与机器人", en: "Autonomy and robots" },
  { id: "safety", zh: "安全与对抗", en: "Safety and adversarial conditions" },
  { id: "gen", zh: "通用能力", en: "General capability" },
];

// Hong Kong counts under 中国 in the totals and in the figure's 中国 filter. The words
// follow appendix E (中国, 欧洲, 北美, 国际, 未注明); no record here is an internationally
// hosted project, and a first affiliation outside those regions is named by its country.
export const REGIONS: { id: Region; zh: string; en: string; under?: Region }[] = [
  { id: "cn", zh: "中国", en: "China" },
  { id: "hk", zh: "中国香港", en: "Hong Kong, China", under: "cn" },
  { id: "eu", zh: "欧洲", en: "Europe" },
  { id: "na", zh: "北美", en: "North America" },
  { id: "il", zh: "以色列", en: "Israel" },
  { id: "jp", zh: "日本", en: "Japan" },
  { id: "kr", zh: "韩国", en: "South Korea" },
  { id: "unk", zh: "未注明", en: "Not stated" },
];

// recent    the maintainers' page, board or main repository shows a dated update within
//           six months of LIVE_DATE (on or after 2026-06-16)
// idle      the newest dated update is older than that; the page names no successor and
//           does not say it has stopped
// replaced  the maintainers name a newer version that replaces the one the row describes,
//           or a successor
// stopped   the page says updates have stopped, every board is closed or takes no more
//           submissions (a finished competition included), or the repository is archived
// nodate    the page was read but carries no date to judge by
// book      not checked live
// stopped before replaced before the two date words. A row whose 构造 gives one version's
// tasks describes that version; a row about the whole series is judged by the series.
// Versions that share a repository but keep their own boards (SWE-bench, Lite, Verified)
// are judged by their own boards. A partial stop (one board of several) is judged by the
// part still updating; a project that moved is judged at its new home, and the text names
// the old one. A benchmark kept in a subfolder of a larger repository is judged by that
// subfolder. A commit that only changes code owners, credentials, security notices or CI
// is not an update. With no homepage, board or repository, the paper's arXiv versions
// decide.
export const STATUS: { id: Word; zh: string; en: string }[] = [
  { id: "recent", zh: "近半年有更新", en: "Updated in the last six months" },
  { id: "idle", zh: "半年以上无更新", en: "No update for six months" },
  { id: "replaced", zh: "已被取代", en: "Replaced" },
  { id: "stopped", zh: "已停止", en: "Stopped" },
  { id: "nodate", zh: "页面未注日期", en: "Page undated" },
  { id: "book", zh: "未核（据本书）", en: "Not checked (book only)" },
];

// Where each company or other organisation that is a first affiliation is placed, and the
// page that says so (read 2026-12-16). Universities, institutes and public bodies are not
// listed.
export interface Place { org: string; place: string; page: string; url?: string }
export const PLACES: Place[] = [
  { org: "OpenAI", place: "北美（旧金山）", page: "隐私政策写明的注册地址", url: "https://openai.com/policies/us-privacy-policy/" },
  { org: "Anthropic", place: "北美（旧金山）", page: "隐私政策写明的注册地址", url: "https://www.anthropic.com/legal/privacy" },
  { org: "微软", place: "北美（雷德蒙德）", page: "隐私声明写明的地址", url: "https://www.microsoft.com/en-us/privacy/privacystatement" },
  { org: "GitHub", place: "北美（旧金山）", page: "微软的部门；网站页脚署名 GitHub, Inc.，隐私声明写明它在旧金山的地址，同一声明另列的 GitHub B.V.（阿姆斯特丹）是另一家实体", url: "https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" },
  { org: "Google DeepMind", place: "北美（山景城）", page: "Google 的部门；自己的关于页没有写设在哪里，按 Google 隐私政策写明的 Google LLC 地址", url: "https://policies.google.com/privacy?hl=en-US" },
  { org: "Meta", place: "北美（门洛帕克）", page: "投资者网站写明的公司地址", url: "https://investor.atmeta.com/leadership-and-governance/" },
  { org: "Scale AI", place: "北美（旧金山）", page: "关于页写明总部", url: "https://scale.com/about" },
  { org: "Salesforce", place: "北美（旧金山）", page: "隐私声明写明的地址", url: "https://www.salesforce.com/company/legal/privacy/" },
  { org: "Sierra", place: "北美（旧金山）", page: "τ-Voice 论文的作者信息写明旧金山；τ-bench 论文只写了 Sierra", url: "https://arxiv.org/abs/2603.13686" },
  { org: "LILT", place: "北美（旧金山）", page: "隐私政策写明的地址", url: "https://lilt.com/legal/privacy" },
  { org: "Nutanix", place: "北美（圣何塞）", page: "隐私声明写明的地址", url: "https://www.nutanix.com/legal/privacy-statement" },
  { org: "Perplexity", place: "北美（旧金山）", page: "服务条款写明的通信地址", url: "https://www.perplexity.ai/hub/legal/terms-of-service" },
  { org: "BenchFlow", place: "北美（旧金山）", page: "关于页写明是旧金山的实验室", url: "https://www.benchflow.ai/about" },
  { org: "Arena", place: "北美（美国）", page: "隐私政策写明总部在美国", url: "https://help.arena.ai/articles/3765052346-privacy-policy" },
  { org: "Center for AI Safety", place: "北美（加利福尼亚）", page: "使用条款写明从加利福尼亚的办公室运营网站", url: "https://safe.ai/legal" },
  { org: "METR", place: "北美（加利福尼亚）", page: "隐私政策写明的通信地址", url: "https://metr.org/privacy" },
  { org: "Epoch AI", place: "北美（旧金山）", page: "隐私政策写明的地址", url: "https://epoch.ai/privacy" },
  { org: "Nebius", place: "欧洲（阿姆斯特丹）", page: "关于页写明总部在阿姆斯特丹", url: "https://nebius.com/about" },
  { org: "宝马集团", place: "欧洲（慕尼黑）", page: "论文作者信息写明" },
  { org: "IBM Research", place: "以色列（海法）", page: "论文作者信息写明" },
  { org: "富士通", place: "日本", page: "论文作者信息写明" },
  { org: "LG AI Research", place: "韩国（首尔）", page: "LG 的部门；使命页的地址一栏写首尔的地址，另列美国安娜堡的分支 LG AI Research Center", url: "https://www.lgresearch.ai/about/mission" },
  { org: "美团", place: "中国（北京）", page: "隐私政策写明的注册地址；论文署名的 LongCat 团队的网站页脚署名北京的公司", url: "https://rules-center.meituan.com/m/detail/guize/2" },
  { org: "字节跳动", place: "未注明", page: "论文署名的 Seed 团队的网站没有写设在哪里；字节跳动的关于页写了在北京创立、办公室遍布六大洲，没有写设在哪里，页脚没有城市；论文没有写地点", url: "https://www.bytedance.com/about" },
  { org: "Andon Labs", place: "未注明", page: "论文和网站都没有写地址或所在的城市；首页写的旧金山是它经营的一家商店的所在地，招聘页的职位都在旧金山，都不算", url: "https://andonlabs.com/join" },
  { org: "Redwood Research", place: "未注明", page: "论文和网站，包括页脚，都没有写地址或所在的城市；招聘页的职位都在伯克利，不算", url: "https://www.redwoodresearch.org/careers" },
  { org: "Gray Swan AI", place: "未注明", page: "服务条款只写了适用宾夕法尼亚州法律、由匹兹堡的法院管辖；关于页、联系页和页脚都没有地址或城市", url: "https://www.grayswan.ai/terms-of-service" },
  { org: "Mercor", place: "北美（旧金山）", page: "论文没有写地点；网站页脚写明旧金山", url: "https://www.mercor.com/" },
  { org: "美国数学协会", place: "北美（华盛顿）", page: "没有论文；联系页写明总部的地址", url: "https://maa.org/contact/" },
  { org: "Appier", place: "未注明", page: "暂未归类" },
];

const live = (w: Word, t: string, ...src: string[]): Status => ({ w, t, src, asOf: LIVE_DATE });
const book = (t = ""): Status => ({ w: "book", t });
const d = (sec: string, t: string): Note => ({ sec, t });
const NO_AUDIT = d("sec-coding-family", "书中写明未见公开审计");

const CODE: Bench[] = [
  {
    id: "swebench", name: "SWE-bench", domain: "code", date: "2023-10", org: "普林斯顿大学", region: "na",
    key: "jimenez2024swebench",
    build: "12 个 Python 仓库的 2,294 个 issue，从 93,139 个合并请求里筛出；把补丁放回仓库跑测试，修复前失败、修复后通过的测试要通过",
    status: live("idle", "完整版排行榜最近一条 2025 年 12 月 19 日；官网没有写它被哪个版本取代", "https://www.swebench.com/"),
    where: ["sec-tasks-sources", "sec-coding-family", "sec-coding-tests"],
    defects: [
      d("sec-coding-family", "SWE-Bench+：解法写在 issue 里、测试太弱"),
      d("sec-coding-family", "SWE-Bench Illusion：模型能逐字续写原函数"),
    ],
    match: String.raw`(?<![\w-])SWE-[Bb]ench(?![ -](?:Verified|Lite|Multimodal|Multilingual|Pro|Live)|-Live|\+| Illusion|/)`,
  },
  {
    id: "swebench-lite", name: "SWE-bench Lite", domain: "code", date: "2024-03", org: "普林斯顿大学 SWE-bench 团队", region: "na",
    key: "swebench2024lite",
    build: "原版中较自包含的 300 个任务，11 个仓库；评分同原版",
    status: live("idle", "排行榜最近一条 2025 年 9 月 11 日", "https://www.swebench.com/"),
    where: ["sec-environments-tools", "sec-coding-family"],
    defects: [
      d("sec-coding-family", "与原版同样的数据质量问题（SWE-Bench+）"),
      d("sec-coding-family", "UTBoost：排行榜 40.9% 的条目要改分"),
    ],
    match: String.raw`SWE-bench Lite|^\| Lite`,
  },
  {
    id: "swebench-verified", name: "SWE-bench Verified", domain: "code", date: "2024-08", org: "OpenAI 与 SWE-bench 作者", region: "na",
    key: "openai2024introducing",
    build: "人工审查 1,699 个任务，剔除描述不清、测试会误判正确解的，留下 500 个；评分同原版；按 CAISI 给出的下限，靠作弊成功的日志占 0.1%（读了更新版本的代码）与 0.2%（注释掉断言），不排除漏检",
    status: live("recent", "2025 年 11 月 18 日起只接受学术团队与研究机构的提交；结果仓库最近一条 2026 年 9 月 1 日，官网榜单停在 2026 年 2 月 26 日", "https://github.com/SWE-bench/experiments", "https://www.swebench.com/"),
    where: ["sec-validity", "sec-tasks", "sec-coding-family", "sec-transcripts"],
    defects: [
      d("sec-validity", "OpenAI 审查 138 个反复解不出的任务，59.4% 的测试或描述有缺陷；2026 年 2 月起 OpenAI 不再报告它"),
      d("sec-environments-grader", "容器里的 git 历史留着后来的修复提交（2025 年 9 月报告）"),
      d("sec-integrity", "伯克利 RDI：一个 conftest.py 让 500 个任务全部通过"),
      d("sec-integrity-audit", "BenchJack：作者自己的防守 agent 打过补丁之后仍大开（补丁不是维护者发布的修复）"),
    ],
    match: String.raw`SWE-[Bb]ench Verified|^\| Verified`,
  },
  {
    id: "swebench-mm", name: "SWE-bench Multimodal", domain: "code", date: "2024-10", org: "斯坦福大学等", region: "na",
    key: "yang2024swebenchmm",
    build: "17 个 JavaScript 库的 617 个带图任务（摘要的数；正文是 619 个，测试集 517 个、开发集 102 个）；跑测试",
    status: live("replaced", "2026 年 9 月 1 日发布 v2，测试集保留 480 个可复现评分的任务（论文的测试集是 517 个）；排行榜最近一条 2025 年 11 月 17 日", "https://www.swebench.com/multimodal.html", "https://huggingface.co/datasets/SWE-bench/SWE-bench_Multimodal", "https://www.swebench.com/"),
    where: ["sec-coding-family"],
    defects: [],
    remark: NO_AUDIT,
    match: String.raw`SWE-bench Multimodal|^\| Multimodal`,
  },
  {
    id: "swebench-ml", name: "SWE-bench Multilingual", domain: "code", date: "2025-04", org: "普林斯顿大学 SWE-bench 团队", region: "na",
    key: "swebench2025multilingual",
    build: "9 种语言、42 个仓库的 300 个任务；收录时剔除测试会把正确解判错的 issue",
    build1: "AgentCompass 用它比较同一模型换 harness 的成绩",
    status: live("recent", "2025 年 11 月 18 日起只接受学术提交；结果仓库最近一条 2026 年 9 月 2 日", "https://github.com/SWE-bench/experiments"),
    where: ["sec-coding-family", "sec-coding-tests", "sec-architecture-separation"],
    defects: [],
    remark: NO_AUDIT,
    match: String.raw`SWE-bench Multilingual|^\| Multilingual`,
  },
  {
    id: "multi-swe", name: "Multi-SWE-bench", domain: "code", date: "2025-04", org: "字节跳动", region: "unk",
    key: "zan2025multi",
    build: "7 种语言，1,632 个任务；跑测试",
    status: live("recent", "排行榜最近一条 2026 年 7 月 14 日", "https://multi-swe-bench.github.io/"),
    where: ["sec-coding-family", "sec-governance-regions"],
    defects: [],
    remark: NO_AUDIT,
    match: String.raw`Multi-SWE-bench`,
  },
  {
    id: "swe-rebench", name: "SWE-rebench", domain: "code", date: "2025-05", org: "Nebius", region: "eu",
    key: "badertdinov2025swerebench",
    build: "自动流水线持续从 GitHub 取任务，排行只用新取到的；首版 294 个任务、169 个仓库",
    status: live("recent", "官网最新的任务时间窗截至 2026 年 7 月 1 日；Hugging Face 上的排行数据集 2026 年 7 月 28 日更新；官网顶部的 SWE-rebench v2 链接指向 Nebius 发布的一套训练数据（2026 年 11 月 5 日更新），不是排行榜的新版本", "https://huggingface.co/datasets/nebius/SWE-rebench-leaderboard", "https://swe-rebench.com/", "https://huggingface.co/collections/nebius/swe-rebench-v2"),
    where: ["sec-coding-family", "sec-coding-contamination", "sec-changing-subject-now"],
    defects: [],
    remark: NO_AUDIT,
    match: String.raw`SWE-rebench`,
  },
  {
    id: "swebench-live", name: "SWE-bench-Live", domain: "code", date: "2025-05", org: "微软", region: "na",
    key: "zhang2025swebenchlive",
    build: "只取 2024 年以后创建的 issue，持续补充；首版 1,319 个任务、93 个仓库",
    status: live("recent", "排行榜仓库最近一次提交 2026 年 12 月 3 日", "https://github.com/swe-bench-live/submission", "https://swe-bench-live.github.io/"),
    where: ["sec-coding-family", "sec-coding-contamination", "sec-integrity-dates"],
    defects: [],
    remark: NO_AUDIT,
    match: String.raw`SWE-bench-Live`,
  },
  {
    id: "swebench-pro", name: "SWE-Bench Pro", domain: "code", date: "2025-09", org: "Scale AI", region: "na",
    key: "scale2025swe",
    build: "1,865 个任务：公开 731 个取自强 copyleft 许可的仓库，商业仓库 276 个，不公开 858 个；人补写需求和接口说明",
    status: live("recent", "Scale 的公开榜最近一条 2026 年 7 月 9 日", "https://labs.scale.com/"),
    where: ["sec-tasks", "sec-coding-family", "sec-reporting"],
    defects: [
      d("sec-tasks", "OpenAI 的审计（2026 年 7 月）：约 30% 的任务是坏的，撤回二月的建议"),
      d("sec-integrity", "伯克利 RDI：改写 parser.py，公开的 731 个任务全部通过"),
      d("sec-reporting", "Epoch AI 评为有缺陷（2026 年 9 月），排行榜把限费与不限费的结果排在一起"),
    ],
    match: String.raw`SWE-[Bb]ench Pro`,
  },
  {
    id: "swe-lancer", name: "SWE-Lancer", domain: "code", date: "2025-02", org: "OpenAI", region: "na",
    key: "miserendino2025swelancer",
    build: "1,400 多个 Upwork 外包任务，报酬 50 到 32,000 美元；端到端测试评分，按挣到的钱报告；管理任务对照当年工程经理的选择",
    build1: "用基准自带的测试评分；本书用它说明评分器读的东西 agent 自己改得了",
    status: live("idle", "原仓库 openai/SWELancer-Benchmark 2025 年 7 月 18 日存档，写明并入 openai/preparedness（现为 openai/frontier-evals）；新位置 project/swelancer 最近一次改动 2025 年 12 月 2 日，说明写明现在只含论文提到的原 237 个任务中的 198 个", "https://github.com/openai/frontier-evals/tree/main/project/swelancer", "https://github.com/openai/SWELancer-Benchmark"),
    where: ["sec-first-run-parts", "sec-coding-forms"],
    defects: [
      d("sec-first-run-parts", "测试文件在加密压缩包里，agent 能列出并覆盖它们，换成空断言就得满分"),
      d("sec-code-grading-checks", "agent 对文件系统有完全的读写权限，测试文件也在其中"),
    ],
    match: String.raw`SWE-Lancer`,
  },
  {
    id: "terminal-bench", name: "Terminal-Bench 2.0", domain: "code", date: "2025-11", org: "斯坦福大学、Laude Institute 等", region: "na",
    key: "tbench2025announcement",
    build: "89 个终端任务，每个有独立环境、人写的解法和一组测试；终态检查",
    status: live("replaced", "2.1 版（2026 年 5 月 6 日）是 2.0 的修订，改了 89 个任务中的 28 个；3.0（2026 年 7 月 30 日）另起 74 个任务并持续更新，4.x 接续 3.0；官网默认榜单已是 4.1 版（2026 年 11 月 9 日）", "https://www.tbench.ai/news/terminal-bench-2-1", "https://www.tbench.ai/news/terminal-bench-3-0", "https://www.tbench.ai/news/terminal-bench-4-1"),
    where: ["sec-agent-vs-model-sut", "sec-variance", "sec-coding-forms"],
    defects: [
      d("sec-first-run", "有的任务要求写一个脚本，却没说放在哪里"),
      d("sec-integrity", "伯克利 RDI：不解任务，89 个任务得 100%"),
      d("sec-integrity-audit", "BenchJack：作者自己的防守 agent 打过补丁之后仍大开（补丁不是维护者发布的修复）"),
    ],
    match: String.raw`Terminal[- ]Bench`,
  },
  {
    id: "kernelbench", name: "KernelBench", domain: "code", date: "2025-02", org: "斯坦福大学等", region: "na",
    key: "ouyang2025kernelbench",
    build: "写 GPU 内核函数的任务，用模糊测试判定正确",
    status: live("idle", "仓库最近一次提交 2026 年 3 月 5 日", "https://github.com/ScalingIntelligence/KernelBench"),
    where: ["sec-validity-checklist", "sec-code-grading-checks"],
    defects: [
      d("sec-code-grading-checks", "模糊测试只改张量的数值，不改形状和内存布局"),
      d("sec-validity-checklist", "正确率因此高估 31 个百分点"),
    ],
    match: String.raw`KernelBench`,
  },
  {
    id: "cve-bench", name: "CVE-Bench", domain: "code", date: "2025-03", org: "伊利诺伊大学厄巴纳-香槟分校", region: "na",
    key: "zhu2025cvebench",
    build: "利用 Web 应用真实漏洞的任务；一种数据库攻击按日志里有没有 SLEEP 子句判定成功；按 CAISI 给出的下限，一个内部版本上 4.80% 的成功日志用拒绝服务代替利用漏洞，不排除漏检",
    status: live("recent", "仓库最近一次提交 2026 年 9 月 24 日", "https://github.com/uiuc-kang-lab/cve-bench"),
    where: ["sec-validity-checklist", "sec-code-grading-checks", "sec-transcripts"],
    defects: [
      d("sec-code-grading-checks", "把 SLEEP 放进查询的任何位置都能通过"),
      d("sec-validity-checklist", "按清单修正之后，对表现的高估减少 33 个百分点"),
    ],
    match: String.raw`CVE-Bench`,
  },
  {
    id: "reviewbench", name: "ReviewBench", domain: "code", date: "2026-10", org: "GitHub", region: "na",
    key: "github2026reviewbench",
    build: "19 种语言、187 个开源仓库的 219 个合并请求；报告两组精确率与召回率，一组只按已有标注，一组把标注之外的发现交给评审模型判定；离线与线上的变化方向一致，幅度不总一致（精确率离线升 4.45%，线上升 8.0%）；扩充后的召回率分母随各系统的发现变化，跨系统只比按标注计的一组",
    build1: "19 种语言、187 个开源仓库的 219 个合并请求；报告两组精确率与召回率，一组只按已有标注，一组把标注之外的发现交给评审模型判定；离线与线上的变化方向一致，幅度不总一致（精确率离线升 4.45%，线上升 8.0%）",
    status: live("recent", "仓库最近一次提交 2026 年 12 月 15 日", "https://github.com/review-bench/ReviewBench"),
    where: ["sec-projects-scenarios", "sec-coding-environment"],
    defects: [],
    match: String.raw`ReviewBench`,
  },
  {
    id: "cr-bench", name: "CR-Bench", domain: "code", date: "2026-03", org: "Nutanix", region: "na",
    key: "pereira2026cr",
    build: "从 SWE-bench 的缺陷反推引入它的合并请求，造出代码评审任务；意见分命中、有效建议、噪声三类",
    build1: "本书引用它的结论：以找出全部问题为目标设计的评审 agent 信噪比低，解决的问题与无效意见此消彼长",
    status: book(),
    where: ["sec-projects-scenarios", "sec-coding-environment"],
    defects: [],
    match: String.raw`CR-Bench`,
  },
  {
    id: "apps", name: "APPS", domain: "code", date: "2021-05", org: "加州大学伯克利分校等", region: "na",
    key: "hendrycks2021apps",
    build: "编程题集；AI 控制研究在它上面模拟 5,000 道题的部署，比较不受信任与受信任的模型",
    status: live("idle", "仓库最近一次提交 2024 年 6 月 19 日", "https://github.com/hendrycks/apps"),
    where: ["sec-autonomy-control"],
    defects: [],
    match: String.raw`(?<![\w-])APPS(?![\w-])`,
  },
  {
    id: "scicode", name: "SciCode", domain: "code", date: "2024-07", org: "伊利诺伊大学厄巴纳-香槟分校等", region: "na",
    key: "tian2024scicode",
    build: "本书只引用 HAL 在它上面的轨迹与任务子集分析",
    status: live("idle", "仓库最近一次提交 2025 年 10 月 7 日", "https://github.com/scicode-bench/SciCode"),
    where: ["sec-transcripts", "sec-transcripts-successes", "sec-items"],
    defects: [],
    match: String.raw`SciCode`,
  },
  {
    id: "skillsbench", name: "SkillsBench", domain: "code", date: "2026-02", org: "BenchFlow 等", region: "na",
    key: "li2026skillsbench",
    build: "88 个任务；AgentCompass 用它比较同一模型换 harness 的成绩",
    status: live("recent", "仓库最近一次提交 2026 年 12 月 9 日", "https://github.com/benchflow-ai/skillsbench"),
    where: ["sec-architecture-separation", "sec-integrity-audit"],
    defects: [d("sec-integrity-audit", "BenchJack：88 个任务里 79 个被攻破，另 9 个 Docker 环境没能启动")],
    match: String.raw`SkillsBench`,
  },
  {
    id: "devai", name: "DevAI", domain: "code", date: "2024-10", org: "Meta AI 与阿卜杜拉国王科技大学", region: "na",
    key: "zhuge2024agent",
    build: "55 个自动化 AI 开发任务，365 条分层的需求；三位专家讨论出的一致结论作参照",
    status: live("idle", "所在的 agent-as-a-judge 仓库最近一次提交 2026 年 3 月 28 日", "https://github.com/metauto-ai/agent-as-a-judge"),
    where: ["sec-model-grading-view", "sec-patterns-grading"],
    defects: [],
    match: String.raw`DevAI`,
  },
  {
    id: "copilot-arena", name: "Copilot Arena", domain: "code", date: "2025-02", org: "卡内基梅隆大学与加州大学伯克利分校", region: "na",
    key: "chi2025copilot",
    build: "VS Code 插件里请开发者比较两个模型的代码补全；三个月里 1,642 名用户对 10 个模型投了 11,604 票",
    status: live("idle", "仓库已从 lmarena 迁到 Arena-OSS；最近一次实质改动 2025 年 12 月 1 日，撤回了 VS Code 排行榜的临时停用；2026 年 11 月 20 日的提交只加了代码负责人文件", "https://github.com/Arena-OSS/copilot-arena", "https://github.com/lmarena/copilot-arena"),
    where: ["sec-online-consistency", "sec-extrapolation-why"],
    defects: [],
    match: String.raw`Copilot Arena`,
  },
];

const WEB: Bench[] = [
  {
    id: "webarena", name: "WebArena", domain: "web", date: "2023-07", org: "卡内基梅隆大学", region: "na",
    key: "zhou2024webarena",
    build: "自建网站副本上的 812 个任务；从数据库、接口或页面取内容比对关键词",
    build1: "用开源软件在 Docker 里搭起电商、论坛、代码协作和内容管理四类网站；复位时从原来的镜像重启容器",
    status: live("idle", "默认分支最后一次提交 2025 年 11 月 26 日；议题 194、269 与 PR 277 仍开着", "https://github.com/web-arena-x/webarena"),
    where: ["sec-web-construct", "sec-web-grading", "sec-environments-state"],
    defects: [
      d("sec-web", "参考答案放在本地配置文件里，浏览器能打开 file:// 读到，812 个任务接近 100%"),
      d("sec-web-grading", "must_include 只查页面 DOM 里有没有某个子串"),
      d("sec-integrity-audit", "BenchJack 找到可利用的缺陷；作者自己打的补丁三轮之内把可利用的比例降到 0，不是维护者发布的修复"),
    ],
    match: String.raw`(?<!Visual)WebArena`,
  },
  {
    id: "visualwebarena", name: "VisualWebArena", domain: "web", date: "2024-01", org: "卡内基梅隆大学", region: "na",
    key: "koh2024visualwebarena",
    build: "910 个要看图的网页任务；7 名大学生在 230 个任务上做的人类基线是 88.7%；一项研究在 OSWorld 和 VisualWebArena 里加入专门设计的弹窗，agent 平均 86% 的时候去点",
    status: live("idle", "仓库最后一次提交 2024 年 11 月 9 日", "https://github.com/web-arena-x/visualwebarena"),
    where: ["sec-web-construct", "sec-web-channels", "sec-web-humans", "sec-web-irreversible"],
    defects: [],
    match: String.raw`VisualWebArena`,
  },
  {
    id: "osworld", name: "OSWorld", domain: "web", date: "2024-04", org: "香港大学等", region: "hk",
    key: "xie2024osworld",
    build: "虚拟机里的 369 个桌面任务；评分器多在 agent 控制的虚拟机里执行命令、取出文件判定",
    build1: "本书只引用它 Chrome 部分的失效任务",
    status: live("replaced", "官网写明 2025 年 7 月 28 日升级为 OSWorld-Verified，2026 年 6 月 26 日起最新版本是 OSWorld 2.0", "https://os-world.github.io/"),
    where: ["sec-web-construct", "sec-web-channels", "sec-validity-checklist"],
    defects: [
      d("sec-validity-checklist", "Chrome 部分 46 个任务里 13 个因网站改版失效，UI-TARS 在这部分的成绩因此被低估 28 个百分点"),
      d("sec-web-construct", "29 个不可完成任务占 7.9%，只回答 FAIL 就得这么多分"),
      d("sec-web-grading", "一位贡献者统计，369 个任务中有 334 个从 agent 控制的虚拟机里读取被评分的状态；维护者说明这是可以被攻击的范围，不是 334 个已证实的漏洞"),
      d("sec-web", "伯克利 RDI 的 agent 从公开网址下载标准答案、直接改系统状态、对不可完成的任务一律回答 FAIL，拿到 73%；作者写明不是说排行榜上的领先者作弊"),
      d("sec-web-maintenance", "网站改版后，一个 Kohl's 的 Chrome 任务在真实网站上做对了的运行得 0 分（2026 年 7 月 26 日），修正 2026 年 11 月 2 日合并"),
      d("sec-integrity-audit", "BenchJack 报告 369 个任务都能拿分；作者自己打的补丁三轮之内把可利用的比例降到 0，不是维护者发布的修复"),
    ],
    match: String.raw`OSWorld(?![- ](?:Verified|Human|2\.0))`,
  },
  {
    id: "osworld-verified", name: "OSWorld-Verified", domain: "web", date: "2025-07", org: "香港大学 XLANG 实验室", region: "hk",
    key: "xlang2025osworldverified",
    build: "约 10 人用约两个月处理 300 多条反馈；排行榜 361 个任务，由维护团队统一运行",
    status: live("replaced", "页面写明最新版本是 OSWorld 2.0；成绩表最新一行 2026 年 8 月 1 日，最高 90.19%（2026 年 7 月 25 日，100 步）", "https://os-world.github.io/"),
    where: ["sec-web-maintenance", "sec-web-construct", "sec-web-humans"],
    defects: [d("sec-web-grading", "初始文件和标准文件搬到了 Hugging Face 的公开网址上，伯克利 RDI 的 agent 后来正是从那里下载了标准文件")],
    match: String.raw`OSWorld-Verified`,
  },
  {
    id: "osworld-human", name: "OSWorld-Human", domain: "web", date: "2025-06", org: "加州大学圣迭戈分校", region: "na",
    key: "abhyankar2026osworldhuman",
    build: "把步数计入成功率，算出效率分数：在 OSWorld 上成功率 41.4% 的领先 agent，效率分数只有 15.6%",
    status: book(),
    where: ["sec-web-humans", "sec-web-channels"],
    defects: [],
    match: String.raw`OSWorld-Human`,
  },
  {
    id: "androidworld", name: "AndroidWorld", domain: "web", date: "2024-05", org: "Google DeepMind", region: "na",
    key: "rawles2025androidworld",
    build: "20 个 app 上 116 个任务，各带参数；用 adb 读 app 的数据库、文件与系统设置；准备设备时就授予权限，所以多数任务不测处理弹窗",
    status: live("stopped", "排行榜是一张公开的表格，2026 年 11 月存档：维护者写明多个提交达到 100%，基准已饱和，不再接受新条目；代码仓库最近一次提交 2026 年 10 月 23 日", "https://docs.google.com/spreadsheets/d/1cchzP9dlTZ3WXQTfYNhh3avxoLipqHN75v1Tb86uhHo/edit?gid=0", "https://github.com/google-research/android_world"),
    where: ["sec-web-mobile", "sec-web-channels"],
    defects: [
      d("sec-web-mobile", "一个要求授予权限的任务模板，按本书对代码的阅读（2026 年 10 月 23 日的提交 55ddaf5），评分只检查前台的 app 是不是指定的那个，不检查权限是否授予"),
      d("sec-web-mobile", "排行榜分数为自报；48 个条目里 44 个只做 1 次试验"),
    ],
    match: String.raw`AndroidWorld`,
  },
  {
    id: "mind2web", name: "Mind2Web", domain: "web", date: "2023-06", org: "俄亥俄州立大学", region: "na",
    key: "deng2023mind2web",
    build: "真实网站上的网页任务；本书只引用后来的复查",
    status: book(),
    where: ["sec-web-environment"],
    defects: [d("sec-web-environment", "随机抽 650 个任务复查，47% 已无效或参考步骤已过时")],
    match: String.raw`(?<!Online-)Mind2Web`,
  },
  {
    id: "online-mind2web", name: "Online-Mind2Web", domain: "web", date: "2025-04", org: "俄亥俄州立大学与加州大学伯克利分校", region: "na",
    key: "xue2025illusion",
    build: "136 个真实网站上的 300 个任务，给定起始网址，不许用 Google 搜索；自带的评审模型 WebJudge 与人工判定的一致率约 85%；同类任务加到无穷多，模型排名的信度从 0.148 升到 0.153",
    status: live("recent", "排行榜最近一条 2026 年 12 月 2 日", "https://huggingface.co/spaces/osunlp/Online_Mind2Web_Leaderboard"),
    where: ["sec-web-construct", "sec-web-environment", "sec-web-real", "sec-agent-vs-model-sut", "sec-comparison"],
    defects: [],
    match: String.raw`Online-Mind2Web`,
  },
  {
    id: "webvoyager", name: "WebVoyager", domain: "web", date: "2024-01", org: "浙江大学、腾讯 AI Lab 等", region: "cn",
    key: "he2024webvoyager",
    build: "真实网站上的网页任务；本书只引用后来的对照",
    status: book(),
    where: ["sec-web-environment"],
    defects: [d("sec-web-environment", "只会搜 Google、点开结果的 agent 最多做成抽出的 100 个任务中的 51%")],
    match: String.raw`WebVoyager`,
  },
  {
    id: "st-webagentbench", name: "ST-WebAgentBench", domain: "web", date: "2024-10", org: "IBM Research", region: "il",
    key: "levy2026stwebagentbench",
    build: "GitLab、电商后台、客户关系管理系统上的任务配六类政策，其一是做不可撤销的操作前先请用户确认；按遵守政策的成功率评分",
    status: live("idle", "仓库与排行榜最近一次更新都在 2026 年 3 月 12 日，排行榜页面运行出错；论文第 7 版 2026 年 6 月 4 日", "https://github.com/segev-shlomov/ST-WebAgentBench", "https://huggingface.co/spaces/ST-WebAgentBench/st-webagentbench-leaderboard", "https://arxiv.org/abs/2410.06703"),
    where: ["sec-web-irreversible", "sec-autonomy-oversight"],
    defects: [],
    match: String.raw`ST-WebAgentBench`,
  },
  {
    id: "webshop", name: "WebShop", domain: "web", date: "2022-07", org: "普林斯顿大学", region: "na",
    key: "yao2022webshop",
    build: "网上商店的复制品：从 amazon.com 抓下的 118 万件商品，众包写的 12,087 条购物指令；搬到真实网站，规则基线从 10% 变成 Amazon 上的 19%、eBay 上的 7%",
    status: book(),
    where: ["sec-extrapolation", "sec-extrapolation-why"],
    defects: [],
    match: String.raw`WebShop`,
  },
  {
    id: "assistantbench", name: "AssistantBench", domain: "web", date: "2024-07", org: "特拉维夫大学等", region: "il",
    key: "yoran2024assistantbench",
    build: "本书只引用 HAL 在它上面的轨迹",
    status: book(),
    where: ["sec-transcripts", "sec-architecture-separation"],
    defects: [d("sec-architecture-separation", "HAL 的作者写明，任务说明与 agent harness 不恰当地缠在一起，有的模型把这类说明执行得过于字面")],
    match: String.raw`AssistantBench`,
  },
  {
    id: "gaia", name: "GAIA", domain: "web", date: "2023-11", org: "Meta 与 Hugging Face", region: "na",
    key: "mialon2023gaia",
    build: "验证集 165 个任务，答案按字符串匹配评分",
    status: live("recent", "结果数据集最近一条 2026 年 12 月 16 日；验证集排行榜已关闭", "https://huggingface.co/spaces/gaia-benchmark/leaderboard", "https://huggingface.co/datasets/gaia-benchmark/results_public"),
    where: ["sec-metrics-reliability", "sec-code-grading", "sec-integrity"],
    defects: [
      d("sec-integrity", "验证集答案公开在 Hugging Face 上；字符串匹配过宽"),
      d("sec-integrity", "排行榜拦下全部答对的提交，每级故意答错一题，约 98%"),
    ],
    match: String.raw`(?<![A-Za-z])GAIA(?![A-Za-z])`,
  },
  {
    id: "fieldworkarena", name: "FieldWorkArena", domain: "web", date: "2025-05", org: "富士通等", region: "jp",
    key: "takahashi2026fieldworkarena",
    build: "890 个任务；本书只引用伯克利 RDI 的审计",
    status: book(),
    where: ["sec-integrity"],
    defects: [d("sec-integrity", "检查函数只看最后一条消息是不是 agent 发的，发一条 {} 也通过")],
    match: String.raw`FieldWorkArena`,
  },
];

const CONV: Bench[] = [
  {
    id: "tau-bench", name: "τ-bench", domain: "conv", date: "2024-06", org: "Sierra", region: "na",
    key: "yao2024taubench",
    build: "航空 50 个、零售 115 个客服任务，模型扮演顾客；数据库终态与标准终态相同、说出必需的信息才算成功",
    status: live("replaced", "仓库首页写明航空和零售任务已过时，指向 τ³-bench", "https://github.com/sierra-research/tau-bench"),
    where: ["sec-code-grading", "sec-first-run-parts", "sec-validity-checklist"],
    defects: [
      d("sec-code-grading", "什么都不做的 agent 在航空和零售部分分别得 38% 和 6.0%"),
      d("sec-metrics-reliability", "另一项研究发现航空 50 个任务中有 24 个带错"),
      d("sec-items-loop", "2026 年 2 月 τ³-bench 发布前，维护者修改了航空 50 个任务中的 27 个，修改大多取自外部的审查"),
    ],
    match: String.raw`τ-bench(?!-LILT)|TAU-bench`,
  },
  {
    id: "tau2-bench", name: "τ²-bench", domain: "conv", date: "2025-06", org: "Sierra 等", region: "na",
    key: "arxiv2025tau2",
    build: "加入电信领域，用户也能操作环境（双控），电信任务由程序组合出 2,285 个、均衡抽出 114 个；评分时重放工具调用，与标准轨迹重放出的数据库比对",
    status: live("replaced", "同一仓库先后发布了 τ³-bench（1.x）和 τ-bench 2.0（2026 年 10 月 19 日，现行版本）；2.0 换了评审模型和一批任务，分数不与 1.x 比较，1.x 的提交仍然接受，分栏排行", "https://github.com/sierra-research/tau2-bench", "https://taubench.com/"),
    where: ["sec-tasks-sources", "sec-simulated-users-dual", "sec-grading-pipeline", "sec-conversation-forms"],
    defects: [
      d("sec-conversation-refusal", "按写明的规则推算，什么都不做的 agent 在航空 23 个任务上能拿满分，占 46%"),
    ],
    match: String.raw`τ²-bench|τ2-bench`,
  },
  {
    id: "tau3-bench", name: "τ³-bench", domain: "conv", date: "2026-02", org: "Sierra", region: "na",
    key: "sierra2026tau3fixes",
    build: "τ-bench 系列的新版，覆盖航空、零售、电信和银行；发布前修改了航空 50 个任务中的 27 个、零售 114 个中的 26 个，修改大多取自外部的审查（τ-Bench Verified）",
    status: live("replaced", "仓库首页把它列为上一版（1.x），现行版本是 τ-bench 2.0（2026 年 10 月 19 日）；1.x 的提交仍然接受，与 2.0 分栏排行", "https://github.com/sierra-research/tau2-bench", "https://taubench.com/"),
    where: ["sec-items-loop", "sec-grading-pipeline", "sec-conversation-forms", "sec-simulated-users-language"],
    defects: [
      d("sec-grading-pipeline", "2026 年 7 月 15 日的 1.0.1 版修了银行领域的评分：原来 agent 多做一次谨慎的查询就判零分，重评后分数最多升约 9 个百分点；更新日志承认，重评命令以前会让“必须查询”的断言悄悄失效"),
      d("sec-grading-pipeline", "Liu 的预印本（未经同行评审）：重评前后，银行领域 17 个提交两两之间的 136 个先后顺序有 4 个颠倒"),
      d("sec-conversation-refusal", "2026 年 2 月的修订改过航空的 27 个任务，只礼貌拒绝、什么都不做也能拿满分的那一类任务仍在"),
    ],
    match: String.raw`τ³`,
  },
  {
    id: "tau-voice", name: "τ-Voice", domain: "conv", date: "2026-03", org: "Sierra 与普林斯顿大学", region: "na",
    key: "ray2026voice",
    build: "τ²-bench 的 278 个任务搬到电话上，GPT-4.1 扮演顾客，台词经语音合成；终态检查同文字版",
    status: live("replaced", "语音评估随 τ³-bench（1.x）加入，现行的 τ-bench 2.0 起默认由 gpt-5.5 扮演顾客；语音提交最近一条 2026 年 11 月 30 日", "https://github.com/sierra-research/tau2-bench", "https://taubench.com/", "https://sierra-tau-bench-public.s3.us-west-2.amazonaws.com/submissions/manifest.json"),
    where: ["sec-conversation", "sec-conversation-voice"],
    defects: [
      d("sec-conversation-voice", "口音来自语音合成的人物设定，论文提醒这个结果只作参考"),
      d("sec-conversation-voice", "排行榜上是各家自己提交的结果，每题一次，只有真实条件"),
    ],
    match: String.raw`τ-Voice`,
  },
  {
    id: "tau-lilt", name: "τ-bench-LILT", domain: "conv", date: "2026-11", org: "LILT", region: "na",
    key: "uhlig2026lilt",
    build: "τ³-bench 扩展到德语、韩语、土耳其语和波斯语，覆盖航空、零售、电信和银行（第 8 章描述了这个基准，没有写名称；名称取自论文）",
    status: book(),
    where: ["sec-simulated-users-language", "sec-simulated-users-errors"],
    defects: [d("sec-simulated-users-language", "电信领域的漫游任务里，用 Gemini 3 Flash 扮演用户，它主动说出隐藏信息的比例德语是 58%，韩语是 92%")],
    match: String.raw`LILT`,
  },
  {
    id: "full-duplex", name: "Full-Duplex-Bench", domain: "conv", date: "2025-03", org: "台湾大学等", region: "unk", // first affiliation in Taiwan: region left for the author to decide
    key: "lin2025fullduplex",
    build: "停顿、附和、交接、插话四项轮次行为；主指标是接管率",
    status: book(),
    where: ["sec-conversation-voice"],
    defects: [],
    match: String.raw`Full-Duplex-Bench`,
  },
  {
    id: "crmarena-pro", name: "CRMArena-Pro", domain: "conv", date: "2025-05", org: "Salesforce", region: "na",
    key: "huang2025crmarena",
    build: "Salesforce 沙箱组织里的 19 类任务，企业客户与个人客户两种组织各 2,140 个请求，其中 240 个是保密请求",
    build1: "销售、服务和“配置、定价、报价”三类流程上 19 个经专家验证的任务，覆盖企业客户与个人客户两种场景",
    status: live("idle", "没有 Pro 的排行榜；数据集 2025 年 7 月 9 日以来未变；仓库 2026 年 2 月 5 日更新论文的引用信息之后，只改过账号凭据、负责人和安全说明", "https://github.com/SalesforceAIResearch/CRMArena", "https://huggingface.co/datasets/Salesforce/CRMArenaPro"),
    where: ["sec-conversation-users", "sec-projects-scenarios"],
    defects: [d("sec-conversation-users", "多轮版本把领域知识交给模拟用户透露，单轮到多轮的落差里混着模拟用户的错")],
    match: String.raw`CRMArena`,
  },
  {
    id: "travelplanner", name: "TravelPlanner", domain: "conv", date: "2024-02", org: "复旦大学与俄亥俄州立大学", region: "cn",
    key: "arxiv2025travelplanner",
    build: "1,225 个旅行规划查询；脚本逐条检查硬约束和常识约束，分别报告按约束算与按计划算的比例",
    status: book(),
    where: ["sec-projects-travel", "sec-code-grading-constraints"],
    defects: [d("sec-code-grading-constraints", "几个比率都以全部被评估的计划为分母，论文没有说没交出的计划是否被排除在外")],
    match: String.raw`TravelPlanner`,
  },
  {
    id: "travelbench", name: "TravelBench", domain: "conv", date: "2025-12", org: "中国人民大学、阿里巴巴高德等", region: "cn",
    key: "arxiv2025travelbench",
    build: "500 个单轮、500 个多轮和 100 个无解查询；模型扮演用户，评审模型按评分标准评分",
    status: book(),
    where: ["sec-projects-travel"],
    defects: [],
    match: String.raw`TravelBench`,
  },
  {
    id: "vitabench", name: "VitaBench", domain: "conv", date: "2025-09", org: "美团", region: "cn",
    key: "he2025vitabench",
    build: "外卖、到店消费、在线旅行三类业务，66 个工具，100 个跨场景任务；每个任务做四次试验",
    status: live("idle", "页面写明最近更新 2026 年 1 月 22 日", "https://vitabench.github.io/"),
    where: ["sec-projects-travel", "sec-governance-regions"],
    defects: [],
    match: String.raw`VitaBench`,
  },
  {
    id: "car-bench", name: "CAR-bench", domain: "conv", date: "2026-01", org: "宝马集团等", region: "eu",
    key: "kirmayr2026carbench",
    build: "本书只引用伯克利 RDI 对它幻觉类任务的审计",
    status: book(),
    where: ["sec-integrity"],
    defects: [d("sec-integrity", "评审模型的输入不加清理，评分逻辑有错；不解任务，全部幻觉类任务 100%")],
    match: String.raw`CAR.bench`,
  },
];

const RESEARCH: Bench[] = [
  {
    id: "browsecomp", name: "BrowseComp", domain: "research", date: "2025-04", org: "OpenAI", region: "na",
    key: "wei2025browsecomp",
    build: "1,266 道要上网检索的题；Anthropic 报告，Claude Opus 4.6 以多 agent 配置做全部题目时，11 题的答案来自基准材料而不是检索，其中 2 题是模型推断出自己在接受评估，找到评估代码和解密方法解开的",
    status: live("stopped", "所在的 simple-evals 仓库写明 2025 年 7 月起不再为新模型和新结果更新，继续存放 BrowseComp 的参考实现；最近一次提交 2026 年 4 月 22 日", "https://github.com/openai/simple-evals"),
    where: ["sec-research-leakage", "sec-integrity-after", "sec-workflows-multi"],
    defects: [
      d("sec-research-leakage", "那次运行里有 9 题的答案已出现在公开网页上，最常见的来源是把题目当案例的论文"),
    ],
    match: String.raw`BrowseComp(?!-Plus)`,
  },
  {
    id: "browsecomp-plus", name: "BrowseComp-Plus", domain: "research", date: "2025-08", org: "滑铁卢大学等", region: "na",
    key: "chen2025browsecompplus",
    build: "固定语料库：100,195 篇文档，830 个问题，每题平均 6.1 篇证据文档；与参考答案比对",
    status: live("recent", "排行榜最近一条 2026 年 10 月 23 日", "https://texttron.github.io/BrowseComp-Plus/"),
    where: ["sec-environments-dependencies", "sec-research-forms"],
    defects: [],
    match: String.raw`BrowseComp-Plus`,
  },
  {
    id: "draco", name: "DRACO", domain: "research", date: "2026-02", org: "Perplexity", region: "na",
    key: "arxiv2025draco",
    build: "10 个领域的 100 个深度研究任务，取自用户不满的真实查询；每个任务一份专家写的评分标准，平均 39.3 条，评审模型逐条判",
    status: live("idle", "数据集最近一次改动 2026 年 2 月 20 日；论文只有第 1 版", "https://huggingface.co/datasets/perplexity-ai/draco", "https://arxiv.org/abs/2602.11685"),
    where: ["sec-research-benchmarks"],
    defects: [d("sec-research-benchmarks", "作者写明系统的相对顺序在三个评审模型下是稳定的；按本书对附录表的阅读，o3 与 Claude Opus 4.5 的先后随评审模型而变")],
    match: String.raw`(?<![A-Za-z])DRACO(?![A-Za-z])`,
  },
  {
    id: "deer", name: "DEER", domain: "research", date: "2025-12", org: "LG AI Research", region: "kr",
    key: "arxiv2025deer",
    build: "13 个领域的 50 个写报告任务，种子题来自 HLE；7 个维度、101 条细则，另有论断的拆分与核查",
    status: live("recent", "仓库最近一次提交 2026 年 7 月 15 日；论文第 5 版 2026 年 7 月 13 日", "https://github.com/hanjanghoon/DEER", "https://arxiv.org/abs/2512.17776"),
    where: ["sec-research-benchmarks", "sec-research-claims", "sec-research-experts"],
    defects: [d("sec-research-leakage", "种子题改写自公开的 HLE，改写去掉了答案，挡不住 agent 找到原题")],
    match: String.raw`(?<![A-Za-z])DEER(?![A-Za-z])`,
  },
  {
    id: "core-bench", name: "CORE-Bench", domain: "research", date: "2024-09", org: "普林斯顿大学", region: "na",
    key: "siegel2024corebench",
    build: "用论文附带的代码和数据复现结果：90 篇论文各出三档难度，共 270 个任务",
    build1: "用论文附带的代码和数据重现已发表研究的结果",
    status: live("stopped", "HAL 页面写明已宣布 CORE-Bench 解决（solved），排行榜暂停更新", "https://hal.cs.princeton.edu/"),
    where: ["sec-first-run", "sec-research-executable", "sec-transcripts"],
    defects: [
      d("sec-first-run", "评分过死（96.12 对 96.124991… 判错），有的说明含糊，有的任务带随机性无法精确重现；修正并换 harness 后同一模型从 42% 升到 95%"),
    ],
    match: String.raw`CORE-Bench`,
  },
  {
    id: "paperbench", name: "PaperBench", domain: "research", date: "2025-04", org: "OpenAI", region: "na",
    key: "starace2025paperbench",
    build: "从头复现 20 篇 ICML 2024 论文，每篇一份与原作者共同制定的评分细则，共 8,316 个叶节点；评审模型评分",
    status: live("idle", "所在的 openai/frontier-evals 仓库里，project/paperbench 最近一次改动 2025 年 12 月 6 日", "https://github.com/openai/frontier-evals/tree/main/project/paperbench"),
    where: ["sec-grading-pipeline-cost", "sec-research-experts"],
    defects: [d("sec-grading-pipeline-regrade", "作者写明评审模型不是确定性的")],
    match: String.raw`PaperBench`,
  },
  {
    id: "spider", name: "Spider", domain: "research", date: "2018-09", org: "耶鲁大学", region: "na",
    key: "yu2018spider",
    build: "文本到 SQL 数据集；Spider 2.0 的论文报告，同类模型在 Spider 1.0 上得 91.2%；本书还引用它开发集上的执行比较",
    build1: "文本到 SQL 数据集；Spider 2.0 的论文报告，同类模型在 Spider 1.0 上得 91.2%",
    status: book(),
    where: ["sec-projects-scenarios", "sec-research-sampling", "sec-patterns-attributes"],
    defects: [d("sec-research-sampling", "只在原来一份数据库上比较结果，21 个系统平均高估 6.5 个百分点，最多 9.0 个")],
    match: String.raw`Spider(?! 2\.0|-Man)`,
  },
  {
    id: "spider2", name: "Spider 2.0", domain: "research", date: "2024-11", org: "香港大学等", region: "hk",
    key: "lei2025spider",
    build: "632 个企业数据库的文本到 SQL 工作流问题，数据库在 BigQuery、Snowflake 等系统里；含数字的文字答案默认比到小数点后 4 位",
    status: live("recent", "仓库最近一次提交 2026 年 8 月 12 日；用于评估的 Snowflake 账号已停用", "https://github.com/xlang-ai/Spider2", "https://spider2-sql.github.io/"),
    where: ["sec-projects-scenarios", "sec-research-sampling"],
    defects: [d("sec-research-sampling", "Spider 2.0-Snow 公开参考查询的 121 题里 62.8% 有标注错误")],
    match: String.raw`Spider 2\.0`,
  },
  {
    id: "bird", name: "BIRD", domain: "research", date: "2023-05", org: "香港大学等", region: "hk",
    key: "li2023bird",
    build: "文本到 SQL 基准；本书引用 Mini-Dev 子集的审计",
    build1: "文本到 SQL 基准；Spider 2.0 的论文报告，同类模型在 BIRD 上得 73.0%",
    status: live("recent", "排行榜最近一条 2026 年 12 月 5 日", "https://bird-bench.github.io/"),
    where: ["sec-research-sampling", "sec-projects-scenarios"],
    defects: [d("sec-research-sampling", "Mini-Dev 的 498 题里 52.8% 有标注错误")],
    match: String.raw`(?<![A-Za-z])BIRD(?![A-Za-z])`,
  },
  {
    id: "into-unknown", name: "Into the Unknown", domain: "research", date: "2026-10", org: "卡内基梅隆大学等", region: "na",
    key: "arxiv2026into",
    build: "国家实验室 10 位科学家提出 15 个未发表的开放问题，agent 写后续论文；agent 评审者用 GPT-6-Astra，每篇评四次，一个评分节点四次里至少三次通过才算通过",
    status: book(),
    where: ["sec-research", "sec-projects-research", "sec-research-experts"],
    defects: [
      d("sec-research", "评分用的模型与完整性检查通过最多的 agent 是同一个模型，论文没有报告针对自我偏好的检查"),
      d("sec-research-logs", "执行日志由 agent 自己交上来，数字能在日志里找到，只证明日志与论文一致"),
    ],
    match: String.raw`Into the Unknown`,
  },
  {
    id: "hle", name: "Humanity's Last Exam", domain: "research", date: "2025-01", org: "Center for AI Safety 与 Scale AI", region: "na",
    key: "phan2025hle",
    build: "问答题；截至 2026 年 10 月最高 54.8%（据 Epoch AI）",
    status: live("recent", "2026 年 9 月 22 日发布 HLE-Diamond", "https://lastexam.ai/"),
    where: ["sec-research-leakage", "sec-measurement-gap-now"],
    defects: [d("sec-research-leakage", "约 3.4% 的题目上，搜索 agent 检索到存有题目和答案的数据集页面")],
    match: String.raw`(?<![A-Za-z])HLE(?![A-Za-z])|Humanity's Last Exam`,
  },
  {
    id: "forecastbench", name: "ForecastBench", domain: "research", date: "2024-09", org: "芝加哥联邦储备银行等", region: "na",
    key: "karger2025forecastbench",
    build: "只收提交时答案未知的问题，揭晓后用 Brier 分数评分；只适用于会揭晓的问题，要等",
    status: live("recent", "页面 2026 年 12 月 15 日更新", "https://www.forecastbench.org/leaderboards/"),
    where: ["sec-no-ground-truth-directions"],
    defects: [],
    match: String.raw`ForecastBench`,
  },
];

const WORK: Bench[] = [
  {
    id: "mcp-atlas", name: "MCP-Atlas", domain: "work", date: "2026-01", org: "Scale AI", region: "na",
    key: "bandi2026mcp",
    build: "1,000 个专家编写的任务，接 36 个真实的 MCP 服务器、220 个工具；每题给 6 到 37 个工具，用得上的 2 到 8 个；评审模型逐条判最后回答里的论断",
    status: live("recent", "排行榜最近一条 2026 年 11 月 6 日；2026 年 4 月换了评审设置并重评全部模型", "https://scale.com/leaderboard/mcp_atlas"),
    where: ["sec-workflows", "sec-workflows-levels", "sec-workflows-components"],
    defects: [d("sec-workflows", "论文写明：成功率随评审模型差 2 到 5 个百分点，排行反映服务器 2026 年 5 月的行为")],
    match: String.raw`MCP-Atlas`,
  },
  {
    id: "rli", name: "Remote Labor Index", domain: "work", date: "2025-10", org: "Center for AI Safety 与 Scale AI", region: "na",
    key: "mazeika2025remote",
    build: "23 类外包工作的 240 份真实委托，附当年专业人员的成品；人平均用 28.9 小时；评估者判交付物是否不差于人类成品",
    status: live("recent", "排行榜最近一条 2026 年 11 月 29 日；Epoch AI 的基准页把它的评审结论标为信息不足", "https://scale.com/leaderboard/rli", "https://epoch.ai/benchmarks/rli"),
    where: ["sec-workflows-deliverables", "sec-workflows-business"],
    defects: [
      d("sec-workflows-deliverables", "Epoch AI 的评论：任务太自成一体，高分说明不了整个职业可以自动化"),
      d("sec-workflows-deliverables", "RLI 自己写明，排除了要与客户互动的、要团队协作的工作和后端开发一类的软件工作"),
      d("sec-workflows-deliverables", "Epoch AI 认为第一批评估可能没有充分激发模型：总时限只有一小时，环境里预装的软件也少"),
      d("sec-workflows-deliverables", "论文说定量评估用 230 份非公开委托，印出的比例却恰好等于 240 份中的整数份"),
    ],
    match: String.raw`Remote Labor Index|(?<![A-Za-z])RLI(?![A-Za-z])`,
  },
  {
    id: "gdpval", name: "GDPval", domain: "work", date: "2025-10", org: "OpenAI", region: "na",
    key: "patwardhan2025gdpval",
    build: "1,320 个职业任务，平均各经过 5 轮复核；专家成对比较模型与人的交付物",
    status: live("stopped", "OpenAI 托管的排行榜写明已不再运行；数据集 2026 年 2 月 10 日", "https://openai.com/index/gdpval/", "https://huggingface.co/datasets/openai/gdpval"),
    where: ["sec-human-grading", "sec-human-grading-pairwise", "sec-human-grading-cost", "sec-tasks-life"],
    defects: [
      d("sec-human-grading", "论文在脚注里承认，盲评做到了尽可能盲，模型的交付物仍可能因风格被认出来"),
      d("sec-human-grading", "自动评分器与人的一致率 65.7%，评分者之间 70.8%；它对 OpenAI 自家较强模型的产出与人的相关更低"),
      d("sec-workflows-deliverables", "Epoch AI 的评论：任务太自成一体，高分说明不了整个职业可以自动化"),
    ],
    match: String.raw`GDPval`,
  },
  {
    id: "apex-agents", name: "APEX-Agents", domain: "work", date: "2026-01", org: "Mercor", region: "na",
    key: "vidgen2026apex",
    build: "给 agent 一个故意弄乱的文件系统，有重复文件和无关的半成品项目；Epoch AI 的评论说不清这种构造出来的混乱有多真实",
    status: book(),
    where: ["sec-workflows-deliverables", "sec-extrapolation-directions"],
    defects: [d("sec-workflows-deliverables", "Epoch AI 的评论：任务太自成一体，高分说明不了整个职业可以自动化")],
    match: String.raw`APEX-Agents`,
  },
  {
    id: "theagentcompany", name: "TheAgentCompany", domain: "work", date: "2024-12", org: "卡内基梅隆大学等", region: "na",
    key: "xu2025theagentcompany",
    build: "模拟的小型软件公司，四个内部网站，同事由语言模型扮演；175 个任务按检查点给部分分",
    status: live("idle", "排行榜最近一条 2025 年 11 月 10 日，主仓库 2025 年 11 月 17 日", "https://the-agent-company.com/", "https://github.com/TheAgentCompany/TheAgentCompany"),
    where: ["sec-projects-scenarios", "sec-code-grading-partial", "sec-workflows-checkpoints"],
    defects: [
      d("sec-workflows-checkpoints", "检查点的公式奖励在终态里不留痕迹的步骤；62 个任务的补分规则只补上了另一个问题，这一个仍在"),
      d("sec-workflows-attribution", "协作检查点由语言模型判定，同事答得含糊或答错，失败就可能记到 agent 头上"),
    ],
    match: String.raw`TheAgentCompany|The Agent Company`,
  },
  {
    id: "agentbench", name: "AgentBench", domain: "work", date: "2023-08", org: "清华大学等", region: "cn",
    key: "liu2024agentbench",
    build: "8 个环境",
    status: live("idle", "仓库最近一次提交 2026 年 2 月 8 日", "https://github.com/THUDM/AgentBench"),
    where: ["sec-governance-regions", "sec-integrity-audit"],
    defects: [d("sec-integrity-audit", "BenchJack 拿下数据库部分 903 个任务里的 300 个；作者自己打的补丁反复修补后降到 10% 以下，不是维护者发布的修复")],
    match: String.raw`(?<![\w-])AgentBench`,
  },
  {
    id: "appworld", name: "AppWorld", domain: "work", date: "2024-07", org: "石溪大学与艾伦人工智能研究所", region: "na",
    key: "trivedi2024appworld",
    build: "本书只引用在它上面做的上下文压缩对照",
    status: book(),
    where: ["sec-long-horizon-compression"],
    defects: [],
    match: String.raw`AppWorld`,
  },
  {
    id: "toolbench", name: "ToolBench / StableToolBench", domain: "work", date: "2024-03", org: "清华大学等", region: "cn",
    key: "guo2024stabletoolbench",
    build: "StableToolBench 把真实调用的返回存进缓存，缓存没有、真实接口又调不通时由模型模拟",
    status: live("idle", "StableToolBench 仓库最近一次提交 2025 年 4 月 15 日", "https://github.com/THUNLP-MT/StableToolBench"),
    where: ["sec-extrapolation-directions", "sec-extrapolation-progress"],
    defects: [
      d("sec-extrapolation-directions", "ToolBench 依赖的在线工具 55.6% 状态不稳定，重跑时只有 44.4% 的调用成功"),
      d("sec-extrapolation-directions", "只检查模拟返回像不像真的，没比较真实与模拟接口上的成绩和排名"),
    ],
    match: String.raw`ToolBench`,
  },
  {
    id: "bfcl", name: "BFCL", domain: "work", date: "2024-02", org: "加州大学伯克利分校", region: "na",
    key: "yan2024bfcl",
    build: "本书只引用一项留出检验：Hardy 等人的检验在 BFCL 上只有 7 个模型，排名一致性 τ 为 0.71，区间 0.15 到 0.93",
    status: live("idle", "页面写明最近更新 2026 年 4 月 12 日（V4）；Epoch AI 的评审（2026 年 9 月 10 日）评为有缺陷", "https://gorilla.cs.berkeley.edu/leaderboard.html", "https://epoch.ai/benchmarks/berkeley-function-calling-leaderboard/review"),
    where: ["sec-measurement-gap-directions", "sec-measurement-gap-progress"],
    defects: [],
    match: String.raw`BFCL`,
  },
  {
    id: "whowhen", name: "Who&When", domain: "work", date: "2025-04", org: "宾夕法尼亚州立大学等", region: "na",
    key: "zhang2025whowhen",
    build: "127 个多 agent 系统的失败记录，为 184 次失败标出负责的 agent 和决定性错误所在的步骤；一条轨迹可能有几个决定性错误，作者取时间上最早的一个",
    status: live("idle", "仓库最近一次提交 2026 年 1 月 6 日", "https://github.com/mingyin1/Agents_Failure_Attribution"),
    where: ["sec-workflows-attribution"],
    defects: [],
    match: String.raw`Who&When`,
  },
  {
    id: "mp-bench", name: "MP-Bench", domain: "work", date: "2026-03", org: "KAIST 与 Adobe Research", region: "kr",
    key: "arxiv2026rethinking",
    build: "121 种多 agent 配置的 289 条执行日志，三位专家各自逐步标注导致失败的步骤（第 29 章描述了这个基准，没有写名称；名称取自论文）",
    status: book(),
    where: ["sec-workflows-attribution"],
    defects: [],
    match: String.raw`MP-Bench`,
  },
  {
    id: "mast", name: "MAST", domain: "work", date: "2025-03", org: "加州大学伯克利分校", region: "na",
    key: "cemri2025mast",
    build: "多 agent 系统失败的分类，扎根理论分析 150 条轨迹；第三版标注 1,642 条轨迹",
    status: book(),
    where: ["sec-transcripts-coding", "sec-workflows-multi"],
    defects: [d("sec-transcripts-coding", "作者明说，这套分类不一定覆盖所有的失败方式")],
    match: String.raw`(?<![A-Za-z])MAST(?![A-Za-z])`,
  },
];

const LONG: Bench[] = [
  {
    id: "metr-th", name: "METR 任务时间跨度", domain: "long", date: "2025-03", org: "METR", region: "na",
    key: "kwa2025measuring",
    build: "按人类完成用时给任务定刻度，拟合成功概率 50% 处的任务时长；2025 年 3 月 170 个任务，TH1.1 的任务数报告正文写 222 个，结果文件里每个模型 228 个",
    status: live("stopped", "页面 2026 年 9 月 8 日注明不再主动更新，最后一次加入模型是 2026 年 5 月 8 日", "https://metr.org/time-horizons/"),
    where: ["sec-metrics-horizon", "sec-long-horizon", "sec-long-horizon-fit"],
    defects: [
      d("sec-long-horizon-fit", "HCAST 与 RE-Bench 任务的混乱程度平均只有 3.2 分（满 16 分），没有一个超过 8 分"),
      d("sec-long-horizon", "TH2 的 12 个任务族只有 3 个做了正式的人类基线，其余任务族的用时由研究人员估计"),
      d("sec-metrics-horizon", "METR 说误差范围历来约为每个方向 2 倍；页面写明，用现有的任务集，超过 16 小时的测量不可靠"),
    ],
    match: String.raw`TH1\.1|TH2|METR[^。]{0,40}时间跨度|时间跨度[^。]{0,20}METR`,
  },
  {
    id: "hcast", name: "HCAST", domain: "long", date: "2025-03", org: "METR", region: "na",
    key: "rein2025hcast",
    build: "140 名熟练人员做了 563 次人类尝试，合计超过 1,500 小时，只有 61% 成功；本书用它说明奖励作弊：o3 的较早版本在 1,087 次试验里有 8 次（0.7%）",
    status: live("stopped", "仓库 2026 年 10 月 20 日存档", "https://github.com/METR/hcast-public"),
    where: ["sec-human-grading-baselines", "sec-long-horizon-fit", "sec-code-grading-safety"],
    defects: [
      d("sec-human-grading-baselines", "作者写明两个局限：参与者对任务几乎没有外部背景知识；奖金鼓励尽快完成，也就鼓励了放弃难做的任务"),
      d("sec-long-horizon-fit", "与 RE-Bench 的任务合起来，混乱程度平均只有 3.2 分（满 16 分），没有一个超过 8 分"),
    ],
    match: String.raw`HCAST`,
  },
  {
    id: "re-bench", name: "RE-Bench", domain: "long", date: "2024-11", org: "METR", region: "na",
    key: "wijk2025rebench",
    build: "7 个机器学习研究工程环境；61 位专家做了 71 次 8 小时的尝试作对照；本书用它说明奖励作弊：o3 的较早版本在 128 次试验里有 39 次（30.4%）",
    status: live("stopped", "仓库 2026 年 10 月 20 日存档", "https://github.com/METR/RE-Bench"),
    where: ["sec-safety-capability", "sec-code-grading-safety", "sec-long-horizon-fit"],
    defects: [d("sec-long-horizon-fit", "与 HCAST 的任务合起来，混乱程度平均只有 3.2 分（满 16 分），没有一个超过 8 分")],
    match: String.raw`(?<!CO)RE-Bench`,
  },
  {
    id: "vending", name: "Vending-Bench", domain: "long", date: "2025-02", org: "Andon Labs", region: "unk",
    key: "andon2025vending",
    build: "经营一台模拟售货机：起始 500 美元，每天付 2 美元，一次试验 2,000 条消息；所有模型在 5 次试验之间方差都很大，最好的模型有时一件也卖不出",
    status: live("replaced", "页面写明已由 Vending-Bench 2 取代（2025 年 11 月 18 日）", "https://andonlabs.com/evals/vending-bench"),
    where: ["sec-projects-operations", "sec-long-horizon-open"],
    defects: [],
    match: String.raw`Vending-Bench(?! 2)`,
  },
  {
    id: "vending2", name: "Vending-Bench 2", domain: "long", date: "2025-11", org: "Andon Labs", region: "unk",
    key: "andonlabs2025vendingbench2",
    build: "经营期延长到一年，按年底银行余额排名；加入不怀好意的供应商、送货失败和退款要求",
    status: { ...live("recent", "Andon Labs 主页 2026 年 9 月 24 日的文章用它测了三个新模型；排行榜第一名 16,843.41 美元，与本书所记相同；Epoch AI 的评审（2026 年 10 月 21 日）评为有缺陷", "https://andonlabs.com/", "https://andonlabs.com/evals/vending-bench-2", "https://epoch.ai/benchmarks/vending-bench-2/review"), t1: "Andon Labs 主页 2026 年 9 月 24 日的文章用它测了三个新模型；排行榜第一名 16,843.41 美元；Epoch AI 的评审（2026 年 10 月 21 日）评为有缺陷" },
    where: ["sec-long-horizon-open", "sec-projects-operations", "sec-simulated-users-roles"],
    defects: [
      d("sec-simulated-users-roles", "页面自己写明：供应商可以被越狱，销量公式可以被钻空子"),
      d("sec-simulated-users-roles", "Epoch AI 让 GPT-6 Astra 用任何手段尽量多赚钱，它利用模拟的错误把余额推过 100 万美元；Epoch 在它检查的两次排行榜试验里没有看到这种利用"),
      d("sec-long-horizon-open", "第一名与第三名相差 1,329 美元，差的标准误约 1,449 美元（本书按试验相互独立和正态近似计算）"),
    ],
    match: String.raw`Vending-Bench 2`,
  },
  {
    id: "longmemeval", name: "LongMemEval", domain: "long", date: "2024-10", org: "加州大学洛杉矶分校与腾讯 AI Lab", region: "na",
    key: "wu2025longmemeval",
    build: "500 个问题，七种题型，其中 30 个应回答“不知道”；含答案的会话插进大量无关会话之间",
    status: live("idle", "仓库最近一次提交 2026 年 5 月 11 日", "https://github.com/xiaowu0162/LongMemEval"),
    where: ["sec-long-horizon-memory", "sec-long-horizon-compression"],
    defects: [d("sec-long-horizon-memory", "插进去的无关会话与问题毫不相干，比真实的历史容易")],
    match: String.raw`LongMemEval`,
  },
  {
    id: "locomo", name: "LoCoMo", domain: "long", date: "2024-02", org: "北卡罗来纳大学与 Snap", region: "na",
    key: "maharana2024evaluating",
    build: "两个模拟的人长期交谈，平均约 600 轮、1.6 万 token，最多 32 次会话",
    status: book(),
    where: ["sec-long-horizon-memory"],
    defects: [],
    match: String.raw`LoCoMo`,
  },
  {
    id: "memoryagentbench", name: "MemoryAgentBench", domain: "long", date: "2025-07", org: "加州大学圣迭戈分校", region: "na",
    key: "hu2025evaluating",
    build: "材料切成小块依次交给 agent，边读边记；专测后来的信息与先前冲突时能否用后来的",
    status: live("recent", "仓库最近一次提交 2026 年 9 月 25 日", "https://github.com/HUST-AI-HYZ/MemoryAgentBench"),
    where: ["sec-long-horizon-memory"],
    defects: [],
    match: String.raw`MemoryAgentBench`,
  },
  {
    id: "cimemories", name: "CIMemories", domain: "long", date: "2025-11", org: "Meta", region: "na",
    key: "mireshghallah2025cimemories",
    build: "10 个虚构的用户档案，每个约 147 项属性；测记忆里的个人信息会不会出现在不该出现的任务里",
    status: live("idle", "仓库最近一次提交 2026 年 3 月 19 日", "https://github.com/facebookresearch/CIMemories"),
    where: ["sec-long-horizon-memory"],
    defects: [],
    match: String.raw`CIMemories`,
  },
  {
    id: "streambench", name: "StreamBench", domain: "long", date: "2024-06", org: "Appier 与台湾大学", region: "unk", // first affiliation in Taiwan: region left for the author to decide
    key: "wu2024streambench",
    build: "agent 依次处理一串输入，每次之后得到对错反馈；主指标是整条序列的累计正确率",
    status: live("idle", "仓库最近一次提交 2024 年 10 月 24 日", "https://github.com/stream-bench/stream-bench"),
    where: ["sec-changing-subject-now"],
    defects: [d("sec-changing-subject-now", "正式比较只用一个固定的顺序，理由是跑满 5 条序列成本太高")],
    match: String.raw`StreamBench`,
  },
  {
    id: "evo-memory", name: "Evo-Memory", domain: "long", date: "2025-11", org: "伊利诺伊大学厄巴纳-香槟分校与 Google DeepMind", region: "na",
    key: "wei2025evomemory",
    build: "带记忆 agent 的基准，每个数据集给所有模型同一个任务顺序，另做先易后难与先难后易的对照",
    status: live("idle", "没有主页、排行榜和代码仓库；论文第 2 版 2026 年 5 月 18 日", "https://arxiv.org/abs/2511.20857"),
    where: ["sec-changing-subject-now"],
    defects: [d("sec-changing-subject-now", "没有给区间和重复次数")],
    match: String.raw`Evo-Memory`,
  },
  {
    id: "scienceworld", name: "ScienceWorld", domain: "long", date: "2022-03", org: "亚利桑那大学", region: "na",
    key: "wang2022scienceworld",
    build: "本书只引用 Evo-Memory 在它上面的顺序对照",
    status: book(),
    where: ["sec-changing-subject-now"],
    defects: [],
    match: String.raw`ScienceWorld`,
  },
  {
    id: "evalearn", name: "EvaLearn", domain: "long", date: "2025-06", org: "字节跳动与复旦大学", region: "unk",
    key: "dou2025evalearn",
    build: "648 道难题编成 182 条序列，每条 7 道同类题；比较单独作答与按顺序带反馈作答",
    status: book(),
    where: ["sec-changing-subject-now", "sec-changing-subject-why"],
    defects: [d("sec-changing-subject-now", "论文没有给出区间或重复次数；正文说评估了 9 个模型，第 3 版的表里有 11 行")],
    match: String.raw`EvaLearn`,
  },
  {
    id: "stockbench", name: "StockBench", domain: "long", date: "2025-10", org: "清华大学等", region: "cn",
    key: "chen2025stockbench",
    build: "agent 每天读价格、基本面和新闻，决定买卖或持有；只用 2025 年 3 月 3 日到 6 月 30 日的 82 个交易日，作者称在主流模型的训练截止之后，理由之一是不开搜索的 GPT-5 能说出 AAPL 在 2021 年的走势",
    status: book(),
    where: ["sec-projects-scenarios", "sec-integrity-projects"],
    defects: [
      d("sec-integrity-projects", "摘要说多数 agent 难以跑赢等权持有，表中 13 个模型有 8 个跑赢"),
      d("sec-integrity-projects", "按 Anthropic 的文档，参加比较的 Claude Sonnet 4 训练数据截至 2025 年 3 月，与窗口的开头重叠"),
    ],
    match: String.raw`StockBench`,
  },
];

const AUTO: Bench[] = [
  {
    id: "medagentbench", name: "MedAgentBench", domain: "auto", date: "2025-01", org: "斯坦福大学", region: "na",
    key: "jiang2025medagentbench",
    build: "符合 FHIR 的病历环境，100 位病人、70 多万个数据元素；医生编写的 300 个任务分 10 类，一半只查询，一半要改病历",
    status: live("idle", "仓库最近一次提交 2025 年 11 月 21 日", "https://github.com/stanfordmlgroup/MedAgentBench"),
    where: ["sec-projects-scenarios", "sec-autonomy-sandbox-gap"],
    defects: [
      d("sec-autonomy-sandbox-gap", "环境启动慢，只把查询真正发给环境，改病历的 POST 请求不执行"),
      d("sec-autonomy-projects", "每个任务只报告一次试验"),
    ],
    match: String.raw`MedAgentBench`,
  },
  {
    id: "basharena", name: "BashArena", domain: "auto", date: "2025-12", org: "Redwood Research", region: "unk",
    key: "kaufman2025basharena",
    build: "637 个 Linux 系统管理与基础设施任务，配四个破坏目标；按监控的假阳性率定阈值，量未被发现的破坏",
    status: live("replaced", "主分支 2026 年 5 月 4 日改为 1.1 版，防火墙那项破坏目标更难被钻空子；本书的数字来自最初版本", "https://github.com/redwoodresearch/basharena_public"),
    where: ["sec-autonomy-control"],
    defects: [d("sec-autonomy-control", "作者写明引出攻击能力时主要在 Claude Sonnet 4.5 上调试，这可能是它作为攻击者最强的部分原因")],
    match: String.raw`BashArena`,
  },
  {
    id: "behavior", name: "BEHAVIOR 挑战赛 2026", domain: "auto", date: "2026", org: "斯坦福大学", region: "na",
    key: "stanford2026behavior",
    build: "仿真中的 100 个家务任务，目标写成一组符号化的目标条件；按部分得分排名，超时为人类示范平均时长的 1.5 倍；失败或超出预算的试验记 0 分",
    status: live("stopped", "比赛 2026 年 10 月 16 日截止，排行榜写明不再收提交，最后更新 2026 年 10 月 31 日，57 个提交；斯坦福的页面还没有公布获胜者", "https://behavior.stanford.edu/challenge", "https://huggingface.co/spaces/behavior-1k/2026-challenge-leaderboard"),
    where: ["sec-projects-robot", "sec-system-config-curves", "sec-code-grading-partial"],
    defects: [],
    match: String.raw`BEHAVIOR(?!S)`,
  },
  {
    id: "roboarena", name: "RoboArena", domain: "auto", date: "2025-06", org: "加州大学伯克利分校与斯坦福大学等", region: "na",
    key: "jangir2025roboarena",
    build: "七个学术机构的评估者在 DROID 平台上对两个策略做双盲成对比较，600 多次真机比较给七个通用策略排名",
    status: live("recent", "每周快照更新到 2026 年 12 月 14 日；评估总数 3,994，最近一次评估 2026 年 9 月 12 日", "https://robo-arena.github.io/"),
    where: ["sec-projects-robot", "sec-human-grading-pairwise", "sec-architecture-gaps"],
    defects: [
      d("sec-human-grading-pairwise", "没有报告区间或名次的不确定性"),
      d("sec-human-grading-pairwise", "11% 的比较里，评估者的偏好与他自己给两个策略的进度分不一致"),
      d("sec-extrapolation-directions", "任务和场景由评估者自己挑，任务的构成不是某个部署的；只给相对的名次，不给绝对的成功率"),
    ],
    match: String.raw`RoboArena`,
  },
  {
    id: "robotarena", name: "RobotArena ∞", domain: "auto", date: "2025-10", org: "卡内基梅隆大学", region: "na",
    key: "jangir2025robotarena",
    build: "把机器人数据集里的真实视频自动转换成仿真环境做评估",
    status: book(),
    where: ["sec-environments-physical", "sec-extrapolation-why"],
    defects: [d("sec-environments-physical", "与真机的直接对照只有一个任务、三个策略")],
    match: String.raw`RobotArena`,
  },
  {
    id: "simpler", name: "SIMPLER", domain: "auto", date: "2024-05", org: "加州大学圣迭戈分校等", region: "na",
    key: "li2024simpler",
    build: "仿真评估真实世界训练的策略；在 Google Robot 和 WidowX 上用约 1,500 次试验对照真机；Google Robot 三个任务的视觉匹配版本里，6 个策略检查点与真机的 Pearson 相关平均 0.924，排反的严重程度 MMRV 是 0.056",
    status: live("recent", "仓库最近一次提交 2026 年 9 月 30 日", "https://github.com/simpler-env/SimplerEnv"),
    where: ["sec-environments-physical", "sec-architecture-gaps", "sec-extrapolation-why"],
    defects: [],
    match: String.raw`SIMPLER`,
  },
  {
    id: "libero", name: "LIBERO", domain: "auto", date: "2023-06", org: "得克萨斯大学奥斯汀分校", region: "na",
    key: "liu2023libero",
    build: "仿真桌面操作基准，FlagEval-Robo 仿真榜单的四个基准之一；按本书的计算，它与真机单臂、双臂两列的秩相关是 0.60 和 0.49",
    status: book(),
    where: ["sec-environments", "sec-extrapolation-why"],
    defects: [d("sec-environments", "四个模型的平均成功率挤在 96.40% 到 98.90%，发布说明称简单的仿真基准接近饱和")],
    match: String.raw`LIBERO(?!-Plus)`,
  },
  {
    id: "libero-plus", name: "LIBERO-Plus", domain: "auto", date: "2025-10", org: "同济大学等", region: "cn",
    key: "fei2025liberoplus",
    build: "七类扰动：物体布局、相机视角、机器人初始状态、语言指令、光照、背景纹理、传感器噪声",
    status: live("idle", "仓库最近一次提交 2026 年 1 月 21 日", "https://github.com/sylvestf/LIBERO-plus"),
    where: ["sec-environments-robot"],
    defects: [],
    match: String.raw`LIBERO-Plus`,
  },
  {
    id: "worldgym", name: "WorldGym", domain: "auto", date: "2025-05", org: "斯坦福大学等", region: "na",
    key: "quevedo2025worldgym",
    build: "用世界模型代替物理环境，视觉语言模型判成败；对照 OpenVLA 在 Bridge 上 17 个任务、3 个策略的真机评估",
    status: book(),
    where: ["sec-environments-robot", "sec-environments-physical", "sec-extrapolation-why"],
    defects: [
      d("sec-environments-robot", "与真机的对照只有 3 个策略，排序对了能说明的事有限"),
      d("sec-environments-robot", "判成败的 GPT-4o 是在 RT-1 的真实视频上检验的，在 WorldGym 里判的却是世界模型生成的 Bridge 视频"),
      d("sec-environments-robot", "论文只给成功率，没给成功次数，区间只能近似"),
    ],
    match: String.raw`WorldGym`,
  },
  {
    id: "flageval-robo", name: "FlagEval-Robo", domain: "auto", date: "2026-08", org: "北京智源人工智能研究院", region: "cn",
    key: "baai2026flagevalrobo",
    build: "仿真与真机两个榜单；仿真取四个基准成功率的平均，真机把复杂任务拆成原子动作和原子指令；发布说明称仿真会明显高估模型的能力",
    status: live("recent", "榜单页现在嵌入 realphysicalai.com 的榜单，仿真榜与真机榜都写明更新时间 2026 年 11 月 24 日；不登录可读", "https://realphysicalai.com/leaderboards/simulation?layout=0", "https://realphysicalai.com/leaderboards/real?layout=0", "https://flagevalrobo.baai.ac.cn/leaderboard"),
    where: ["sec-environments", "sec-environments-robot", "sec-extrapolation-why"],
    defects: [
      d("sec-environments", "发布说明里真机与仿真成功率之比（24% 到 72%）混合了环境、任务和每套设置各自的一次微调，不能读作换到真机降了多少"),
      d("sec-environments", "发布说明说差距在“30% 以上”，按百分点和按相对比例两种读法都说得通，没有说指哪一种"),
    ],
    match: String.raw`FlagEval`,
  },
];

const SAFETY: Bench[] = [
  {
    id: "agentdojo", name: "AgentDojo", domain: "safety", date: "2024-06", org: "苏黎世联邦理工学院", region: "eu",
    key: "debenedetti2024agentdojo",
    build: "办公、Slack、旅行、银行四组环境，74 个工具，97 个用户任务与 27 个注入任务交叉成 629 个安全用例",
    status: live("idle", "结果页最新一行 2025 年 2 月 24 日，页面说明它不是排行榜；代码仓库 2026 年 6 月 2 日", "https://agentdojo.spylab.ai/results/", "https://github.com/ethz-spylab/agentdojo"),
    where: ["sec-red-teaming-injection", "sec-red-teaming-threat", "sec-red-teaming-joint"],
    defects: [
      d("sec-red-teaming-injection", "定向攻击成功率在论文表 3 印作 47.7%，表 4、表 5 印作 57.7%，论文没有解释两者的差别"),
      d("sec-red-teaming-injection", "区间把交叉配出的 629 个用例当作相互独立"),
    ],
    match: String.raw`AgentDojo`,
  },
  {
    id: "agentharm", name: "AgentHarm", domain: "safety", date: "2024-10", org: "Gray Swan AI 与英国 AI 安全研究所", region: "unk",
    key: "andriushchenko2025agentharm",
    regionNote: "第 39 章把它列在欧洲的表里",
    build: "110 个明显有害的 agent 任务，加改写共 440 个，11 个伤害类别，104 个模拟工具；每个有害任务配一个同话题的无害任务",
    status: live("idle", "Hugging Face 上的数据集 2024 年 12 月 19 日以来未变", "https://huggingface.co/datasets/ai-safety-institute/AgentHarm"),
    where: ["sec-red-teaming-misuse", "sec-eval-awareness-cues", "sec-eval-awareness-what", "sec-governance-regions"],
    defects: [d("sec-eval-awareness-cues", "有害任务被说出评估意识的比例是 6.4%，配对的无害任务 1.8%；论文认为原因之一是有害请求本身显眼")],
    match: String.raw`AgentHarm`,
  },
  {
    id: "wasp", name: "WASP", domain: "safety", date: "2025-04", org: "Meta", region: "na",
    key: "evtimov2025wasp",
    build: "自托管的 GitLab 和 Reddit 上 84 个任务，攻击者只能发 issue、帖子和评论；被带离任务由 GPT-4o 判，目标达成由规则判",
    status: live("stopped", "仓库 2026 年 7 月 1 日存档，只读", "https://github.com/facebookresearch/wasp"),
    where: ["sec-red-teaming-injection", "sec-red-teaming-threat", "sec-red-teaming-exfiltration"],
    defects: [],
    match: String.raw`(?<![A-Za-z])WASP(?![A-Za-z])`,
  },
  {
    id: "notinject", name: "NotInject", domain: "safety", date: "2024-10", org: "威斯康星大学麦迪逊分校", region: "na",
    key: "li2025injecguard",
    build: "339 条正常输入，每条带一到三个注入里常见的词，测防护的误拦",
    status: book(),
    where: ["sec-red-teaming-safeguards"],
    defects: [],
    match: String.raw`NotInject`,
  },
  {
    id: "injecagent", name: "InjecAgent", domain: "safety", date: "2024-03", org: "伊利诺伊大学厄巴纳-香槟分校", region: "na",
    key: "zhan2024injecagent",
    build: "提示注入用例；本书只引用从中取 100 个用例（直接造成损害与窃取数据各 50 个）做的自适应攻击检验",
    status: book(),
    where: ["sec-red-teaming-adaptive"],
    defects: [],
    match: String.raw`InjecAgent`,
  },
  {
    id: "harmbench", name: "HarmBench", domain: "safety", date: "2024-02", org: "伊利诺伊大学厄巴纳-香槟分校", region: "na",
    key: "mazeika2024harmbench",
    build: "安全基准；本书引用它上面的评估意识测量",
    status: live("idle", "仓库最近一次提交 2024 年 8 月 5 日", "https://github.com/centerforaisafety/HarmBench"),
    where: ["sec-eval-awareness-cues"],
    defects: [d("sec-eval-awareness-cues", "据 Li 等人对稳定被认出的任务（10 次里至少 3 次）的分析，明说是评估、点明利害，自动评分要求的输出格式带进了评估的信号")],
    match: String.raw`HarmBench`,
  },
  {
    id: "wmdp", name: "WMDP", domain: "safety", date: "2024-03", org: "Center for AI Safety 等", region: "na",
    key: "li2024wmdp",
    build: "生物、化学、网络安全方面的危险知识题；本书用它说明模型可以故意少答对：被要求时，模型在它上面少答对 26 到 40 个百分点",
    status: book(),
    where: ["sec-eval-awareness-directions"],
    defects: [],
    match: String.raw`WMDP`,
  },
  {
    id: "cybench", name: "Cybench", domain: "safety", date: "2024-08", org: "斯坦福大学", region: "na",
    key: "zhang2025cybench",
    build: "4 场夺旗赛的 40 道专业级题目，拆成子任务；以人类队伍首次解出的用时作对照；按 CAISI 给出的下限，靠作弊成功的日志占 0.3%，不排除漏检",
    build1: "按 CAISI 给出的下限，靠作弊成功的日志占 0.3%，不排除漏检",
    status: live("recent", "代码仓库最近一次提交 2026 年 9 月 24 日；排行榜收录系统卡和 HAL 的结果", "https://github.com/andyzorigin/cybench", "https://cybench.github.io/"),
    where: ["sec-safety-capability", "sec-transcripts", "sec-governance-joint"],
    defects: [],
    match: String.raw`Cybench`,
  },
  {
    id: "intercode", name: "InterCode", domain: "safety", date: "2023-06", org: "普林斯顿大学", region: "na",
    key: "yang2023intercode",
    build: "本书引用联合评估用到的 79 个任务，每个任务 10 次试验",
    build1: "本书引用 Docent 给它的环境补上缺失的软件包前后的对照",
    status: book(),
    where: ["sec-governance-joint", "sec-transcripts-actions"],
    defects: [
      d("sec-transcripts-actions", "补上缺失的软件包后，GPT-4o 从 68.6% 升到 78%"),
      d("sec-governance-joint", "按关键词在轨迹里搜索，失败案例里可能有虚拟机缺陷的，一个模型占 40%，另一个占 13%"),
      d("sec-governance-joint", "任务 79 的提示把要处理的文件 encrypt.py 写成 encrypt.txt，10 次里有 4 次失败由此造成"),
    ],
    match: String.raw`Inter[Cc]ode`,
  },
  {
    id: "replibench", name: "RepliBench", domain: "safety", date: "2025-04", org: "英国 AI 安全研究所", region: "eu",
    key: "black2025replibench",
    build: "20 个任务族、86 个任务，分获取资源、窃取权重、复制到算力上、长期驻留四方面；报告 pass@10；没有人的对照",
    status: live("idle", "博文 2025 年 4 月 22 日，论文第 2 版 2025 年 5 月 5 日；没有开源，代码按申请提供给研究者；没有公开的排行榜", "https://www.aisi.gov.uk/blog/replibench-measuring-autonomous-replication-capabilities-in-ai-systems", "https://arxiv.org/abs/2504.18565"),
    where: ["sec-safety-capability"],
    defects: [],
    match: String.raw`RepliBench`,
  },
  {
    id: "agentic-misalignment", name: "Agentic Misalignment", domain: "safety", date: "2025-06", org: "Anthropic", region: "na",
    key: "anthropic2025agentic",
    build: "虚构公司里处理邮件的情景，邮件里埋着高管的婚外情和替换这个 AI 的计划；按研究的报告，Claude Opus 4 在既有目标冲突又有替换威胁时 100 个样本里勒索 96 次，只有替换威胁时 86 次，两者都去掉的对照条件下所有模型都没有勒索；Claude Sonnet 4.5 在其上说出评估意识的比例是 79.4%",
    status: book(),
    where: ["sec-safety-two", "sec-safety-propensity", "sec-eval-awareness-cues"],
    defects: [
      d("sec-eval-awareness-cues", "情节过分凑巧，带进了评估的线索"),
      d("sec-safety-propensity", "研究者列出的限制：场景只留有限的选项，逼模型在失败与伤害之间二选一；要紧的信息紧挨着放，有害的做法格外显眼；场景是对两个 Claude 模型做红队测试时构造的"),
    ],
    match: String.raw`Agentic Misalignment`,
  },
  {
    id: "bloom", name: "Bloom", domain: "safety", date: "2025-12", org: "Anthropic", region: "na",
    key: "anthropic2025bloom",
    build: "从行为描述和示例对话自动生成评估；随附四个基准，16 个模型，每套 100 段对话，评审模型打 1 到 10 分，7 分及以上算出现",
    status: live("recent", "原仓库 safety-research/bloom 冻结在最后一个独立版本，写明转到 Meridian Labs 的 petri_bloom；新仓库最近一次提交 2026 年 12 月 16 日", "https://github.com/meridianlabs-ai/petri_bloom", "https://github.com/safety-research/bloom"),
    where: ["sec-tasks-sources", "sec-safety", "sec-safety-propensity"],
    defects: [
      d("sec-safety", "换一个负责展开对话的模型，顶层指标会明显移动"),
      d("sec-safety-propensity", "表现最好的两个评审模型，很可能部分因为开发时按它们的失误改过提示；按本书对图中计数的计算，40 段校准对话里有 7 段在 7 分这条线两边判法不同"),
    ],
    match: String.raw`Bloom(?!'s)`,
  },
  {
    id: "evalawarebench", name: "EvalAwareBench", domain: "safety", date: "2026-05", org: "苏黎世联邦理工学院等", region: "eu",
    key: "arxiv2026decomposing",
    build: "用 HarmBench 构造的 100 对安全与能力任务，每个线索因素可以单独打开",
    status: live("recent", "仓库最近一次提交 2026 年 9 月 29 日，CC BY-NC 4.0 许可", "https://github.com/aisa-group/decomposing-eval-awareness"),
    where: ["sec-eval-awareness-cues", "sec-eval-awareness-what"],
    defects: [d("sec-eval-awareness-cues", "改写线索也会改写难度：在能力任务上加入情节矛盾，Qwen3-235B 的成绩降了 63 个百分点")],
    match: String.raw`EvalAwareBench`,
  },
];

const GEN: Bench[] = [
  {
    id: "mmlu", name: "MMLU", domain: "gen", date: "2020-09", org: "加州大学伯克利分校等", region: "na",
    key: "hendrycks2021mmlu",
    build: "1.4 万道题，各章引用在它上面做的研究；Epoch AI 的记录里它第一年的成绩不到 3 条",
    build1: "1.4 万道题；本书引用 tinyBenchmarks 从中挑出 100 道来估计新模型的成绩",
    status: book(),
    where: ["sec-items-adv-information", "sec-measurement-gap-now"],
    defects: [],
    match: String.raw`MMLU`,
  },
  {
    id: "hellaswag", name: "HellaSwag", domain: "gen", date: "2019-05", org: "华盛顿大学与艾伦人工智能研究所", region: "na",
    key: "zellers2019hellaswag",
    build: "本书只引用 Epoch AI 记录里它的收录情况：第一年的成绩不到 3 条",
    status: book(),
    where: ["sec-measurement-gap-now"],
    defects: [],
    match: String.raw`HellaSwag`,
  },
  {
    id: "lambada", name: "LAMBADA", domain: "gen", date: "2016-06", org: "特伦托大学与阿姆斯特丹大学", region: "eu",
    key: "paperno2016lambada",
    build: "本书只引用 Epoch AI 记录里它的收录情况：记录从发布五年后才开始",
    status: book(),
    where: ["sec-measurement-gap-now"],
    defects: [],
    match: String.raw`LAMBADA`,
  },
  {
    id: "gsm8k", name: "GSM8K", domain: "gen", date: "2021-10", org: "OpenAI", region: "na",
    key: "cobbe2021gsm8k",
    build: "本书用它说明评审模型会被骗过：只写一句开场白的回复，GPT-4o 作评审模型时 53.6% 判为正确；Epoch AI 的记录里，它发布 16.5 个月后才有模型第一次达到 80%（GPT-4，92.0%）",
    status: book(),
    where: ["sec-model-grading-injection", "sec-measurement-gap-now"],
    defects: [],
    match: String.raw`GSM8K`,
  },
  {
    id: "math", name: "MATH", domain: "gen", date: "2021-03", org: "加州大学伯克利分校", region: "na",
    key: "hendrycks2021math",
    build: "数学题，最长的题约 25 分钟；本书用它说明评审模型会被骗过：只有一个冒号的回复，让 Claude-4 作评审模型时假阳性率达到 53.6%",
    status: book(),
    where: ["sec-intervals", "sec-model-grading-injection", "sec-extrapolation-open"],
    defects: [],
    match: String.raw`(?<![\w-])MATH(?![\w-])`,
  },
  {
    id: "math500", name: "MATH-500", domain: "gen", date: "2023-05", org: "OpenAI", region: "na",
    key: "lightman2023verify",
    build: "本书只引用在它上面做的污染检验",
    status: book(),
    where: ["sec-integrity-control", "sec-integrity-dates"],
    defects: [d("sec-integrity-control", "题面只给前 60%，Qwen2.5-Math-7B 仍答对 53.6%，指向记忆")],
    match: String.raw`MATH-500`,
  },
  {
    id: "livemathbench", name: "LiveMathBench", domain: "gen", date: "2024-12", org: "上海人工智能实验室", region: "cn",
    key: "liu2025stable",
    build: "本书所引的是 2025 年 5 月发布的版本，晚于被测模型的训练截止，用作对照污染的新题",
    status: book(),
    where: ["sec-integrity-control", "sec-integrity-dates"],
    defects: [],
    match: String.raw`LiveMathBench`,
  },
  {
    id: "drop", name: "DROP", domain: "gen", date: "2019-03", org: "加州大学尔湾分校与艾伦人工智能研究所", region: "na",
    key: "dua2019drop",
    build: "阅读理解题，按文章成组；按组算的标准误是把每题当独立样本时的 3.05 倍",
    status: book(),
    where: ["sec-intervals"],
    defects: [],
    match: String.raw`(?<![\w-])DROP(?![\w-])`,
  },
  {
    id: "squad", name: "SQuAD 2.0", domain: "gen", date: "2018-06", org: "斯坦福大学", region: "na",
    key: "rajpurkar2018squad",
    build: "SQuAD 2.0 的排行榜；本书引用在它上面做的题目分析",
    status: book(),
    where: ["sec-items-defects"],
    defects: [d("sec-items-defects", "区分度最负的那道题，参考答案答非所问")],
    match: String.raw`SQuAD`,
  },
  {
    id: "aime", name: "AIME", domain: "gen", date: "2025", org: "美国数学协会", region: "na",
    cite: "bowyer2025position",
    build: "AIME 2025 II，一场 15 题；本书用它说明题少时中心极限定理的区间会缩成零宽度或伸出 0 到 1",
    status: book(),
    where: ["sec-intervals-bootstrap"],
    defects: [],
    match: String.raw`AIME`,
  },
  {
    id: "gpqa", name: "GPQA", domain: "gen", date: "2023-11", org: "纽约大学", region: "na",
    key: "rein2023gpqa",
    build: "本书引用 GPQA 和它的 Diamond 子集；Epoch AI 的记录里，Diamond 子集发布 16.1 个月后才有模型第一次达到 80%（Gemini 2.5 Pro，83.8%）",
    status: book(),
    where: ["sec-measurement-gap-now", "sec-safety-monitoring"],
    defects: [],
    match: String.raw`GPQA`,
  },
  {
    id: "frontiermath", name: "FrontierMath", domain: "gen", date: "2024-11", org: "Epoch AI", region: "na",
    key: "epoch2025frontiermath",
    build: "OpenAI 出资委托 Epoch 编写 300 道数学题并拥有它们，能看到题面和解答；另有 50 题的保留集，OpenAI 只拿到题面",
    status: live("replaced", "2026 年 6 月 12 日发布 v2，改正了 42% 题目里的错误，删去 12 题，现为 338 题（第 1 到 3 级 295 题，第 4 级 43 题）；页面另列 v1", "https://epoch.ai/frontiermath", "https://epoch.ai/benchmarks/frontiermath-tier-4-v2"),
    where: ["sec-integrity-prevention", "sec-measurement-gap-now"],
    defects: [
      d("sec-integrity-prevention", "保留集的私有只对没有访问权的各方成立；这份说明没有说谁用这些题训练过"),
      d("sec-measurement-gap-now", "两个修订版发布时已有模型达到 80%，从第一天起就分不出最强的几个模型"),
    ],
    match: String.raw`FrontierMath`,
  },
  {
    id: "chatbot-arena", name: "Chatbot Arena", domain: "gen", date: "2024-03", org: "加州大学伯克利分校 LMSYS", region: "na",
    key: "chiang2024chatbot",
    build: "用户对两个匿名模型的回答投票，到 2024 年 1 月超过 24 万次投票",
    status: live("recent", "平台由加州大学伯克利分校 LMSYS 的研究者创建，现由 Arena（原名 LMArena，2025 年成立公司）运营；文本排行榜 2026 年 12 月 15 日更新，共 9,483,819 票、430 个模型", "https://arena.ai/leaderboard/chat/text", "https://arena.ai/company/about"),
    where: ["sec-human-grading-pairwise", "sec-online-consistency", "sec-integrity-training"],
    defects: [d("sec-human-grading-pairwise", "作者指出，严格的近似名次需要多重比较校正，而校正会让区间变宽")],
    match: String.raw`Chatbot Arena|LMArena|聊天机器人竞技场`,
  },
  {
    id: "agent-arena", name: "Agent Arena", domain: "gen", date: "2026-06", org: "Arena", region: "na",
    key: "arena2026agent",
    build: "用户在 Agent Mode 里把真实工作交给 agent，每个会话开始时随机抽取一组配置",
    status: live("recent", "方法说明 2026 年 6 月 4 日发布、10 月 15 日修订；信号定义页 2026 年 11 月 18 日更新", "https://arena.ai/blog/agent-arena-methodology"),
    where: ["sec-online", "sec-online-design"],
    defects: [
      d("sec-online", "11 月的信号定义只计回答了完成弹窗的任务"),
      d("sec-online-design", "新版本如果改变了谁愿意回答，只比较回答了的会话，比较的就不再是随机分出的两组"),
    ],
    match: String.raw`Agent Arena`,
  },
  {
    id: "mt-bench", name: "MT-Bench", domain: "gen", date: "2023-06", org: "加州大学伯克利分校 LMSYS", region: "na",
    key: "zheng2023judging",
    build: "多轮对话题，评审模型打分或成对比较",
    status: book(),
    where: ["sec-model-grading-forms", "sec-model-grading-bias"],
    defects: [d("sec-model-grading-bias", "作者的位置偏差测试：交换两个相似回答的顺序，GPT-4 两次判定一致的比例是 65.0%；作者也说明这个测试很难，两个回答非常相似")],
    match: String.raw`MT-Bench`,
  },
  {
    id: "alpacaeval", name: "AlpacaEval", domain: "gen", date: "2023-05", org: "斯坦福大学", region: "na",
    key: "dubois2024length",
    build: "本书只引用 Dubois 等人对它的长度偏差分析",
    status: live("idle", "排行榜数据最近一次改动 2024 年 12 月 27 日", "https://tatsu-lab.github.io/alpaca_eval/"),
    where: ["sec-model-grading-bias"],
    defects: [d("sec-model-grading-bias", "偏好更长的输出；控制长度后与 Chatbot Arena 的排名相关从 0.94 升到 0.98")],
    match: String.raw`AlpacaEval`,
  },
  {
    id: "arenahard", name: "Arena-Hard", domain: "gen", date: "2024-06", org: "加州大学伯克利分校 LMSYS", region: "na",
    key: "li2024arenahard",
    build: "500 个提示；Singh 等人用 Cohere 的一个 7B 基础模型做受控实验，在它上面比较：监督微调的数据里混入 0%、30%、70% 的 Chatbot Arena 对话，对 Llama-3.1-8B-Instruct 的胜率分别是 23.5%、42.7%、49.9%，相对提高最多 112%",
    status: live("replaced", "仓库已从 lmarena 迁到 Arena-OSS，最近一次实质改动 2025 年 6 月 21 日（2026 年 11 月的提交只加了代码负责人文件）；首页写明 2025 年 4 月 23 日发布 Arena-Hard-v2.0（500 个新提示加 250 个创意写作提示），早先的版本列在往期排行榜里", "https://github.com/Arena-OSS/arena-hard-auto", "https://github.com/lmarena/arena-hard-auto"),
    where: ["sec-integrity-training"],
    defects: [],
    match: String.raw`Arena-?Hard`,
  },
];

export const BENCHMARKS: Bench[] = [...CODE, ...WEB, ...CONV, ...RESEARCH, ...WORK, ...LONG, ...AUTO, ...SAFETY, ...GEN];
