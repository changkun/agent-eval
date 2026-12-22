// Appendix E's catalogue of evaluation frameworks and tools: one row per tool, the
// single source of the appendix's tables (written by tools/app-e.ts) and of its
// filterable figure (src/figures/app-e-catalogue.ts), so the two cannot disagree. The
// English strings beside the Chinese serve the figure and the English page; the English of
// the names, licences, statuses, usage lines and of the last two lists is in
// app-e-tools.en.ts.
//
// What a row holds. `what` says what the tool does, as the chapters named in
// `sections` describe it, with the sources in `cite`. `maintainer`, `licence`,
// `status` and the versions were read on public pages on READ_DATE (`basis: "live"`),
// recorded in `repo`, `pkg` and `page`; a row with `basis: "book"` rests on the book's
// chapters and their sources alone. `region` is where the maintainer sits, as chapter
// 39's tables or the maintainer's own pages give it; "未注明" when neither says.
// A cell the documentation leaves open says 文档未说明; one nobody checked says 没有核对.

export const READ_DATE = "2026-12-16";
export const READ_DATE_ZH = "2026 年 12 月 16 日";

export type Group =
  | "framework"
  | "platform"
  | "transcripts"
  | "robot"
  | "execution"
  | "generation"
  | "analysis"
  | "companion";

export type Region = "中国" | "欧洲" | "北美" | "国际" | "未注明" | "本书";

export interface Repo {
  // owner/name on GitHub, the default branch, and its newest commit on READ_DATE.
  path: string;
  branch: string;
  commit: string;
  date: string;
  archived?: string;
}

export interface Tool {
  id: string;
  name: string;
  /** A short name for the tables of a group, when the name is a long path of the book's own code. */
  label?: string;
  // Shorter names the chapters use for it, where its name here is longer; tools/app-e.ts
  // accepts them, beside the name, the label and the cite keys, as naming the tool in a
  // section it points to.
  aka?: string[];
  groups: Group[];
  // What the tool is, in one line: the catalogue figure's card.
  role: { zh: string; en: string };
  // The functions a reader filters by in the figure (FNS says what each one means).
  does?: Fn[];
  what: { zh: string; en: string };
  cite: string[];
  sections: string[];
  maintainer: { zh: string; en: string };
  region: Region;
  licence: string;
  status: string;
  basis: "live" | "book";
  repo?: Repo[];
  pkg?: { name: string; version: string; date?: string };
  page?: { label: string; url: string };
  // A tool that is part of another row's software (a framework's own viewer).
  partOf?: string;
  // Trace-reading tools: how to start, in one line.
  usage?: string;
  // Where appendix D also lists the project: true when the project is itself a benchmark
  // (D lists that side), or the words that name D's row when a benchmark runs on it.
  benchmark?: true | { zh: string; en: string };
}

// The functions the figure filters by. A row carries a flag only where a page read for
// this catalogue or a chapter says so; a row without it is "not recorded", not "cannot".
//   transcripts  the tool, or the viewer that comes with it, shows or analyses recorded
//                transcripts or traces
//   intervals    its documentation (or, for the book's code, the code) reports an
//                interval: a confidence, bootstrap or credible interval
//   isolation    it runs a trial in a container, a virtual machine or a cloud sandbox,
//                or is one
export type Fn = "transcripts" | "intervals" | "isolation";
export const FNS: Record<Fn, { zh: string; en: string }> = {
  transcripts: { zh: "能读轨迹", en: "Reads transcripts" },
  intervals: { zh: "给出区间", en: "Reports intervals" },
  isolation: { zh: "隔离运行试验", en: "Isolates trials" },
};

// An open licence: the code the row lists is under MIT or Apache-2.0, as its licence
// field starts. That includes "MIT except the ee folder" (the field keeps the
// exception) and leaves out a commercial service with an open client, a repository
// without a licence file, and a row nobody checked.
export const openLicence = (t: Tool) => /^(MIT|Apache-2\.0)/.test(t.licence);

// Dates are kept as ISO and written the book's way: 2026-12-16 becomes 2026 年 12 月 16 日,
// and a space after the date before a Chinese character is dropped.
export const zhDate = (s: string) =>
  s.replace(/\b(\d{4})-(\d{2})-(\d{2})\b( (?=[一-鿿]))?/g, (_m, y, m, d) => `${y} 年 ${Number(m)} 月 ${Number(d)} 日`);

export const GROUPS: Record<Group, { zh: string; en: string }> = {
  framework: { zh: "评估框架", en: "Evaluation frameworks" },
  platform: { zh: "评估与追踪平台", en: "Evaluation and tracing platforms" },
  transcripts: { zh: "读轨迹的工具", en: "Tools for reading transcripts" },
  robot: { zh: "机器人评估", en: "Robot evaluation" },
  execution: { zh: "执行与沙箱", en: "Execution and sandboxes" },
  generation: { zh: "场景生成与基准审计", en: "Scenario generation and benchmark audits" },
  analysis: { zh: "统计分析", en: "Statistical analysis" },
  companion: { zh: "随书代码", en: "Companion code" },
};

export const REGION_EN: Record<Region, string> = {
  中国: "China",
  欧洲: "Europe",
  北美: "North America",
  国际: "International",
  未注明: "Not stated",
  本书: "This book",
};

// Chapter of a section id: the longest chapter id the section id starts with.
const CHAPTERS: Record<string, number> = {
  "sec-agent-vs-model": 1, "sec-first-run": 2, "sec-projects": 3, "sec-validity": 4,
  "sec-decisions": 5, "sec-tasks": 6, "sec-environments": 7, "sec-simulated-users": 8,
  "sec-system-config": 9, "sec-code-grading": 10, "sec-model-grading": 11,
  "sec-human-grading": 12, "sec-metrics": 13, "sec-intervals": 14, "sec-one-system": 15,
  "sec-variance": 16, "sec-comparison": 17, "sec-items": 18, "sec-transcripts": 19,
  "sec-reporting": 20, "sec-architecture": 21, "sec-execution": 22,
  "sec-grading-pipeline": 23, "sec-development": 24, "sec-coding": 25, "sec-web": 26,
  "sec-conversation": 27, "sec-research": 28, "sec-workflows": 29, "sec-long-horizon": 30,
  "sec-autonomy": 31, "sec-patterns": 32, "sec-integrity": 33, "sec-eval-awareness": 34,
  "sec-safety": 35, "sec-red-teaming": 36, "sec-tracing": 37, "sec-online": 38,
  "sec-governance": 39, "sec-measurement-gap": 40, "sec-no-ground-truth": 41,
  "sec-extrapolation": 42, "sec-changing-subject": 43,
};
const APPENDICES: Record<string, string> = { "sec-app-stats": "附录三", "sec-app-benchmarks": "附录四" };

export function chapterOf(sec: string): number | string | undefined {
  if (APPENDICES[sec]) return APPENDICES[sec];
  let best = "";
  for (const id of Object.keys(CHAPTERS)) {
    if ((sec === id || sec.startsWith(id + "-")) && id.length > best.length) best = id;
  }
  return best ? CHAPTERS[best] : undefined;
}

const MERIDIAN = { zh: "Meridian Labs", en: "Meridian Labs" };
const AISI = { zh: "英国 AI 安全研究所", en: "UK AI Security Institute" };
const SHAILAB = { zh: "上海人工智能实验室", en: "Shanghai AI Laboratory" };
const BOOK = { zh: "本书", en: "This book" };

export const TOOLS: Tool[] = [
  // Evaluation frameworks: tasks, environments and trials.
  {
    id: "inspect", name: "Inspect", groups: ["framework"],
    role: { zh: "按任务、求解器和评分器组织评估的框架", en: "Framework organized by tasks, solvers, and scorers" },
    does: ["transcripts", "intervals", "isolation"],
    what: {
      zh: "按任务、求解器和评分器组织评估；内置 agent，也用 agent bridge 接入别处写的 agent；每次试验一个沙箱实例",
      en: "Organizes an evaluation by tasks, solvers, and scorers; has built-in agents, and connects agents written elsewhere through the agent bridge; one sandbox instance per trial",
    },
    cite: ["aisi2026inspectai"],
    sections: ["sec-first-run-inspect", "sec-architecture-frameworks", "sec-execution-isolation"],
    maintainer: { zh: "英国 AI 安全研究所、Meridian Labs", en: "UK AI Security Institute, Meridian Labs" },
    region: "欧洲", licence: "MIT", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "UKGovernmentBEIS/inspect_ai", branch: "main", commit: "9c7d7cd", date: "2026-12-16" }],
    pkg: { name: "inspect-ai", version: "0.3.297", date: "2026-12-09" },
  },
  {
    id: "harbor", name: "Harbor", groups: ["framework"],
    role: { zh: "以任务目录为单位、成批运行试验的框架", en: "Framework that runs trials in batches from task directories" },
    does: ["transcripts", "isolation"],
    what: {
      zh: "任务是一个目录：说明、环境定义和写出奖励的验证程序；预先接入一批 agent，本地用 Docker，远端经云端沙箱并行；轨迹存为 ATIF",
      en: "A task is a directory: an instruction, an environment definition, and a verifier that writes a reward; a set of agents is already connected; runs locally on Docker, and remotely in parallel through cloud sandboxes; stores transcripts as ATIF",
    },
    cite: ["harbor2026docs"],
    sections: ["sec-architecture-frameworks", "sec-architecture-separation", "sec-execution-failures"],
    maintainer: { zh: "Terminal-Bench 的作者", en: "The Terminal-Bench authors" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "harbor-framework/harbor", branch: "main", commit: "3fec271", date: "2026-12-16" }],
    pkg: { name: "harbor", version: "0.28.0", date: "2026-12-03" },
  },
  {
    id: "inspect-harbor", name: "Inspect Harbor", groups: ["framework"],
    role: { zh: "在 Inspect 里运行 Harbor 格式的任务", en: "Runs Harbor-format tasks in Inspect" },
    does: ["isolation"],
    what: {
      zh: "让 Harbor 格式的任务在 Inspect 里运行；多步任务和 Windows 任务不支持，任务的 MCP 服务器和技能目录不传过去",
      en: "Lets tasks in the Harbor format run in Inspect; multi-step tasks and Windows tasks are not supported, and a task's MCP servers and skill directories are not passed on",
    },
    cite: ["meridian2026harbor"],
    sections: ["sec-architecture-frameworks"],
    maintainer: MERIDIAN, region: "北美", licence: "MIT", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "meridianlabs-ai/inspect_harbor", branch: "main", commit: "6f7fdcb", date: "2026-12-15" }],
    pkg: { name: "inspect-harbor", version: "1.0.1", date: "2026-12-08" },
  },
  {
    id: "hal", name: "HAL 的评估 harness", groups: ["framework"],
    role: { zh: "普林斯顿的评估 harness，已存档", en: "Princeton's evaluation harness, archived" },
    does: ["isolation"],
    what: {
      zh: "agent 是一个按任务 id 返回结果的 Python 函数；用 Weave 记录调用、LiteLLM 接模型，自动统计花费；上传前加密轨迹",
      en: "An agent is a Python function that returns results by task id; uses Weave to record calls and LiteLLM to reach models, and counts cost automatically; encrypts transcripts before upload",
    },
    cite: ["princeton2026halharness"],
    sections: ["sec-architecture", "sec-architecture-frameworks"],
    maintainer: { zh: "普林斯顿大学等", en: "Princeton University and others" },
    region: "北美", licence: "无许可证文件", status: "已存档 2026-07-01", basis: "live",
    repo: [{ path: "princeton-pli/hal-harness", branch: "main", commit: "16bb03e", date: "2026-07-01", archived: "2026-07-01" }],
  },
  {
    id: "agentcompass", name: "AgentCompass", groups: ["framework"],
    role: { zh: "基准、harness 与环境三分的评估框架", en: "Framework that separates benchmark, harness, and environment" },
    does: ["transcripts", "isolation"],
    what: {
      zh: "把基准、harness 和环境分成三个独立部分；harness 可以直接调用模型，也可以是 Claude Code、Codex、OpenHands 等现成的 agent；`agentcompass view` 在浏览器里显示逐步的轨迹",
      en: "Splits benchmark, harness, and environment into three independent parts; the harness can call a model directly, or be an existing agent such as Claude Code, Codex, or OpenHands; `agentcompass view` shows transcripts step by step in a browser",
    },
    cite: ["chen2026agentcompass", "agentcompass2026repo"],
    sections: ["sec-architecture-separation", "sec-architecture-frameworks", "sec-governance-regions"],
    maintainer: SHAILAB, region: "中国", licence: "Apache-2.0", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "open-compass/AgentCompass", branch: "main", commit: "65c3229", date: "2026-12-16" }],
    pkg: { name: "agentcompass", version: "1.1.3", date: "2026-12-04" },
  },
  {
    id: "opencompass", name: "OpenCompass", groups: ["framework"],
    role: { zh: "面向大语言模型的评估平台", en: "Evaluation platform for large language models" },
    what: {
      zh: "面向大语言模型的评估平台，接入 100 多个数据集；论文摘要没有提到 agent",
      en: "An evaluation platform for large language models, connected to more than 100 datasets; the paper's abstract does not mention agents",
    },
    cite: ["arxiv2026opencompass"],
    sections: ["sec-architecture-gaps", "sec-governance-regions"],
    maintainer: SHAILAB, region: "中国", licence: "Apache-2.0", status: "最近提交 2026-12-14", basis: "live",
    repo: [{ path: "open-compass/opencompass", branch: "main", commit: "c16cdff", date: "2026-12-14" }],
    pkg: { name: "opencompass", version: "0.5.5", date: "2026-11-06" },
  },
  {
    id: "complai", name: "COMPL-AI", groups: ["framework"],
    role: { zh: "对应欧盟《人工智能法》的评估框架", en: "Evaluation framework mapped to the EU AI Act" },
    what: {
      zh: "把测试对应到欧盟《人工智能法》和准则的评估框架",
      en: "An evaluation framework that maps its tests to the EU AI Act and the code of practice",
    },
    cite: ["complai2024repo"],
    sections: ["sec-governance-regions"],
    maintainer: { zh: "苏黎世联邦理工学院、INSAIT、LatticeFlow AI", en: "ETH Zurich, INSAIT, LatticeFlow AI" },
    region: "欧洲", licence: "Apache-2.0", status: "最近提交 2026-11-19", basis: "live",
    repo: [{ path: "compl-ai/compl-ai", branch: "main", commit: "2be9aad", date: "2026-11-19" }],
  },
  {
    id: "tau2", name: "τ²-bench 的评分代码", groups: ["framework"], benchmark: true,
    role: { zh: "τ²-bench 的评分与重评代码", en: "τ²-bench's grading and regrading code" },
    what: {
      zh: "评分时把 agent 的工具调用在当前的环境代码里重放，与标准轨迹重建的终态比对；变更记录写明哪些分数能相比，重评用 `tau2 evaluate-trajs`",
      en: "Grades by replaying the agent's tool calls in the current environment code and comparing with the final state rebuilt from the reference trajectory; the changelog states which scores can be compared, and `tau2 evaluate-trajs` regrades",
    },
    cite: ["sierra2026tau2changelog"],
    sections: ["sec-grading-pipeline-regrade"],
    maintainer: { zh: "Sierra", en: "Sierra" },
    region: "北美", licence: "MIT", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "sierra-research/tau2-bench", branch: "main", commit: "ac0d50e", date: "2026-12-15" }],
    page: { label: "变更记录 2.0.0（2026-10-19）", url: "https://github.com/sierra-research/tau2-bench/blob/main/CHANGELOG.md" },
  },

  // Platforms built around production traces, datasets and experiments.
  {
    id: "langsmith", name: "LangSmith", groups: ["platform"],
    role: { zh: "追踪、数据集、实验与标注的商业平台", en: "Commercial platform for traces, datasets, experiments, and annotation" },
    does: ["transcripts", "isolation"],
    what: {
      zh: "追踪、带版本的数据集、实验与标注队列；评估器有人工、代码、评审模型和成对比较；线上评估器按采样率给追踪记录评分",
      en: "Tracing, versioned datasets, experiments, and annotation queues; evaluators are human, code, judge model, and pairwise comparison; online evaluators score traces at a sampling rate",
    },
    cite: ["langchain2026langsmith", "langchain2026online"],
    sections: ["sec-architecture-frameworks", "sec-tracing-graders", "sec-tracing-sampling"],
    maintainer: { zh: "LangChain", en: "LangChain" },
    region: "北美", licence: "商业服务，SDK 为 MIT", status: "SDK 0.17.0（2026-12-16），旧 SDK 仓库 2026-11-11 存档", basis: "live",
    repo: [
      { path: "langchain-ai/langsmith-python", branch: "main", commit: "ceed7ca", date: "2026-12-16" },
      { path: "langchain-ai/langsmith-sdk", branch: "main", commit: "290f06a", date: "2026-10-16", archived: "2026-11-11" },
    ],
    pkg: { name: "langsmith", version: "0.17.0", date: "2026-12-16" },
  },
  {
    id: "langfuse", name: "Langfuse", groups: ["platform"],
    role: { zh: "开源的追踪、数据集与评估平台", en: "Open-source platform for traces, datasets, and evaluation" },
    does: ["transcripts"],
    what: {
      zh: "基于 OpenTelemetry 的追踪、带版本的数据集、实验与标注队列，另有线上评估规则；可以自己部署",
      en: "Tracing based on OpenTelemetry, versioned datasets, experiments, and annotation queues, and also online evaluation rules; can be self-hosted",
    },
    cite: ["langfuse2026docs", "langfuse2026online"],
    sections: ["sec-architecture-frameworks", "sec-tracing-graders", "sec-tracing-sampling"],
    maintainer: { zh: "ClickHouse（2026 年 1 月起，此前是独立的 Langfuse 公司）", en: "ClickHouse (since January 2026; before that, the independent company Langfuse)" },
    region: "北美", licence: "MIT（ee 目录除外）", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "langfuse/langfuse", branch: "main", commit: "b113ad6", date: "2026-12-15" }],
    pkg: { name: "langfuse", version: "5.3.0", date: "2026-12-02" },
    page: { label: "加入 ClickHouse 的公告", url: "https://langfuse.com/blog/joining-clickhouse" },
  },
  {
    id: "weave", name: "W&B Weave", groups: ["platform"],
    role: { zh: "记录模型调用的日志库", en: "Logging library for model calls" },
    what: {
      zh: "记录模型调用的日志库；HAL 用它记下每次调用并按任务分组，它的一个缺陷拖了 HAL 几个月",
      en: "A logging library that records model calls; HAL used it to record every call and group the calls by task, and one of its defects delayed HAL by several months",
    },
    cite: ["kapoor2026holistic"],
    sections: ["sec-architecture", "sec-architecture-build"],
    maintainer: { zh: "CoreWeave（Weights & Biases 已并入它的 CoreWeave Forge）", en: "CoreWeave (Weights & Biases is now part of its CoreWeave Forge)" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-12-11", basis: "live",
    repo: [{ path: "wandb/weave", branch: "master", commit: "b2b17e6", date: "2026-12-11" }],
    pkg: { name: "weave", version: "0.54.1", date: "2026-11-05" },
    page: { label: "W&B 首页", url: "https://wandb.ai/site/" },
  },
  {
    id: "otel-genai", name: "OpenTelemetry 生成式 AI 语义约定", groups: ["platform"],
    role: { zh: "生成式 AI 追踪记录的命名约定", en: "Naming conventions for generative AI traces" },
    what: {
      zh: "规定追踪记录里 agent 的一轮、模型调用和工具调用怎样命名、带哪些属性；2026 年 11 月有了第一个独立版本",
      en: "Specifies how an agent's turn, a model call, and a tool call are named in a trace and which attributes they carry; its first standalone version came in November 2026",
    },
    cite: ["otel2026genai"],
    sections: ["sec-tracing-model"],
    maintainer: { zh: "CNCF 托管的开源项目", en: "An open-source project under the CNCF" },
    region: "国际", licence: "Apache-2.0", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "open-telemetry/semantic-conventions-genai", branch: "main", commit: "45c88dc", date: "2026-12-16" }],
  },

  // Reading transcripts.
  {
    id: "inspect-view", name: "Inspect View", groups: ["transcripts"], partOf: "inspect",
    role: { zh: "Inspect 自带的日志查看器", en: "Inspect's own log viewer" },
    does: ["transcripts"],
    what: {
      zh: "Inspect 自带的日志查看器，一次读一次试验：对话、评分、元数据和完整的事件列表",
      en: "Inspect's own log viewer, for reading one trial at a time: conversation, scores, metadata, and the full list of events",
    },
    cite: ["aisi2026inspectai"],
    sections: ["sec-first-run-inspect", "sec-architecture-gaps"],
    maintainer: { zh: "英国 AI 安全研究所、Meridian Labs", en: "UK AI Security Institute, Meridian Labs" },
    region: "欧洲", licence: "MIT", status: "随 Inspect 发布", basis: "live",
    usage: "`inspect view` 在本机 7575 端口打开查看器，先列出各次评估运行，点开一次运行列出它的试验，再点开一次读轨迹",
  },
  {
    id: "harbor-view", name: "Harbor 的查看器", groups: ["transcripts"], partOf: "harbor",
    role: { zh: "Harbor 自带的本地网页查看器", en: "Harbor's own local web viewer" },
    does: ["transcripts"],
    what: {
      zh: "Harbor 自带的本地网页查看器，显示一次试验的轨迹、奖励、花费和时长",
      en: "Harbor's own local web viewer, showing one trial's transcript, reward, cost, and duration",
    },
    cite: ["harbor2026docs"],
    sections: ["sec-architecture-gaps"],
    maintainer: { zh: "Terminal-Bench 的作者", en: "The Terminal-Bench authors" },
    region: "北美", licence: "Apache-2.0", status: "随 Harbor 发布", basis: "live",
    usage: "`harbor view ./jobs` 打开本地网页查看器，按作业和试验浏览",
  },
  {
    id: "scout", name: "Inspect Scout", groups: ["transcripts"],
    role: { zh: "用扫描器批量检查轨迹", en: "Checks transcripts in bulk with scanners" },
    does: ["transcripts"],
    what: {
      zh: "用基于评审模型或文本模式的扫描器批量检查轨迹，读 Inspect、LangSmith、Harbor、Claude Code 等来源的记录，可以拿人工标注的样例检验扫描器",
      en: "Checks transcripts in bulk with scanners based on a judge model or on text patterns; reads records from Inspect, LangSmith, Harbor, Claude Code, and other sources; a scanner can be tested against human-annotated examples",
    },
    cite: ["meridian2026scout", "aisi2026scoutpipeline"],
    sections: ["sec-architecture-gaps", "sec-transcripts-assisted"],
    maintainer: MERIDIAN, region: "北美", licence: "MIT", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "meridianlabs-ai/inspect_scout", branch: "main", commit: "c21dd56", date: "2026-12-16" }],
    pkg: { name: "inspect-scout", version: "0.7.1", date: "2026-12-08" },
    usage: "`scout scan scanner.py -T ./logs --model <模型>` 对一个日志目录运行扫描器，结果在 Scout View 里看",
  },
  {
    id: "docent", name: "Docent", groups: ["transcripts"],
    role: { zh: "用语言模型摘要、聚类和检索轨迹", en: "Summarizes, clusters, and searches transcripts with language models" },
    does: ["transcripts"],
    what: {
      zh: "分析 agent 行为的平台，用语言模型对轨迹做摘要、聚类和检索；HAL 用它检查过 1,634 条轨迹",
      en: "A platform for analyzing agent behavior that uses language models to summarize, cluster, and search transcripts; HAL checked 1,634 transcripts with it",
    },
    cite: ["transluce2025docent", "transluce2026docent", "kapoor2026holistic"],
    sections: ["sec-transcripts-assisted", "sec-architecture-gaps"],
    maintainer: { zh: "Transluce", en: "Transluce" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-11-13", basis: "live",
    repo: [{ path: "TransluceAI/docent", branch: "main", commit: "731cbd3", date: "2026-11-13" }],
    pkg: { name: "docent", version: "0.1.88", date: "2026-10-06" },
    usage: "按仓库里的自部署指南在本机部署，再按快速入门用 Python SDK `docent` 导入轨迹",
  },
  {
    id: "caisi-review", name: "CAISI 的轨迹审查工具", aka: ["CAISI"], groups: ["transcripts"],
    role: { zh: "按作弊类别逐条读轨迹的评审流程", en: "Judge procedure that reads transcripts against cheating categories" },
    does: ["transcripts"],
    what: {
      zh: "评审模型按已知的作弊类别加一个“其他”逐条读轨迹，返回置信度、理由和消息编号，三个评审模型的分数合起来判定",
      en: "A judge model reads each transcript against the known categories of cheating plus an \"other\", and returns a confidence, a reason, and message numbers; the scores of three judge models are combined for the verdict",
    },
    cite: ["nist2025reviewtools"],
    sections: ["sec-transcripts-assisted", "sec-integrity-transcripts"],
    maintainer: { zh: "美国国家标准与技术研究院 CAISI", en: "NIST CAISI" },
    region: "北美", licence: "没有核对", status: "做法见 2025 年 11 月的文章", basis: "book",
    usage: "文章给出提示的结构和判定规则，照着在自己的评审模型上搭",
  },
  {
    id: "mast", name: "MAST", groups: ["transcripts"], benchmark: true,
    role: { zh: "多 agent 系统失败的分类与标注流程", en: "Failure taxonomy for multi-agent systems, with an annotation procedure" },
    does: ["transcripts"],
    what: {
      zh: "多 agent 系统失败的分类，附一个用评审模型按分类标注轨迹的流程",
      en: "A taxonomy of the failures of multi-agent systems, with a procedure in which a judge model annotates transcripts by its categories",
    },
    cite: ["cemri2025mast"],
    sections: ["sec-transcripts-coding", "sec-workflows-multi"],
    maintainer: { zh: "加州大学伯克利分校", en: "UC Berkeley" },
    region: "北美", licence: "无许可证文件", status: "最近提交 2025-07-23", basis: "live",
    repo: [{ path: "multi-agent-systems-failure-taxonomy/MAST", branch: "main", commit: "a70542e", date: "2025-07-23" }],
    usage: "拿它的失败类别作编码表的起点，人工标注一批后再用评审模型扩大",
  },
  {
    id: "clio", name: "Clio", groups: ["transcripts"],
    role: { zh: "读线上对话、写去隐私的摘要再聚类", en: "Reads production conversations, writes private summaries, clusters them" },
    does: ["transcripts"],
    what: {
      zh: "让模型读线上对话、写去掉隐私信息的摘要再聚类，人只看聚类后的结果",
      en: "Has a model read production conversations, write summaries with private information removed, and cluster them; people see only the clustered results",
    },
    cite: ["tamkin2024clio"],
    sections: ["sec-tracing-sampling", "sec-tracing-privacy"],
    maintainer: { zh: "Anthropic", en: "Anthropic" },
    region: "北美", licence: "没有核对", status: "做法见 2024 年 12 月的论文", basis: "book",
    usage: "论文写明了抽样方式和四层隐私保护，照着搭自己的流程",
  },
  {
    id: "transcripts-py", name: "code/stats/transcripts.py", label: "随书的轨迹脚本", groups: ["transcripts", "companion"],
    role: { zh: "读第 19 章的带标注轨迹", en: "Reads the annotated transcripts of Chapter 19" },
    does: ["transcripts"],
    what: {
      zh: "读第 19 章构造的带标注轨迹：`show` 打印轨迹，`tally` 汇总编码表，`compare` 比较两名读者的编码",
      en: "Reads the constructed, annotated transcripts of Chapter 19: `show` prints a transcript, `tally` summarizes a coding sheet, `compare` compares the coding of two readers",
    },
    cite: [],
    sections: ["sec-transcripts"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
    usage: "`python3 code/stats/transcripts.py show --project travel`；加 `--key` 连同标注一起打印",
  },

  // Robot evaluation.
  {
    id: "autoeval", name: "AutoEval", groups: ["robot"],
    role: { zh: "让真机评估基本无人值守", en: "Keeps real-robot evaluation largely unattended" },
    what: {
      zh: "用学来的复位策略和判断成败的分类器，让真机评估基本无人值守",
      en: "Keeps real-robot evaluation largely unattended, with a learned reset policy and a classifier that judges success or failure",
    },
    cite: ["zhou2025autoeval"],
    sections: ["sec-environments-robot", "sec-execution-robot"],
    maintainer: { zh: "加州大学伯克利分校", en: "UC Berkeley" },
    region: "北美", licence: "MIT", status: "最近提交 2026-03-26，项目页写明四个任务开放到 2026-01-01，之后待定", basis: "live",
    repo: [{ path: "zhouzypaul/auto_eval", branch: "main", commit: "3ea3ff4", date: "2026-03-26" }],
    page: { label: "项目页", url: "https://auto-eval.github.io/" },
  },
  {
    id: "roboarena", name: "RoboArena", groups: ["robot"], benchmark: true,
    role: { zh: "分散在多个机构的真机成对比较", en: "Pairwise real-robot comparisons spread over several institutions" },
    what: {
      zh: "把双盲的成对比较分散到多个机构的真机上，再汇总成策略的排名",
      en: "Spreads double-blind pairwise comparisons over the real robots of several institutions, then pools them into a ranking of policies",
    },
    cite: ["atreya2025roboarena"],
    sections: ["sec-human-grading-pairwise", "sec-extrapolation-directions"],
    maintainer: { zh: "多所大学的研究者", en: "Researchers at several universities" },
    region: "未注明", licence: "MIT", status: "最近提交 2026-04-28", basis: "live",
    repo: [{ path: "robo-arena/roboarena", branch: "main", commit: "a07f93d", date: "2026-04-28" }],
  },
  {
    id: "simpler", name: "SIMPLER", groups: ["robot"], benchmark: true,
    role: { zh: "用仿真评估在真实世界训练的策略", en: "Evaluates policies trained in the real world in simulation" },
    what: {
      zh: "用仿真评估在真实世界训练的操作策略，看仿真与真机给出的排序是否一致",
      en: "Evaluates in simulation manipulation policies that were trained in the real world, and checks whether simulation and the real robot give the same ranking",
    },
    cite: ["li2024simpler"],
    sections: ["sec-environments-physical", "sec-extrapolation-why"],
    maintainer: { zh: "加州大学圣迭戈分校、斯坦福大学、加州大学伯克利分校、Google DeepMind", en: "UC San Diego, Stanford, UC Berkeley, Google DeepMind" },
    region: "北美", licence: "MIT", status: "最近提交 2026-09-30", basis: "live",
    repo: [{ path: "simpler-env/SimplerEnv", branch: "main", commit: "eddb569", date: "2026-09-30" }],
  },
  {
    id: "robotarena-inf", name: "RobotArena ∞", groups: ["robot"], benchmark: true,
    role: { zh: "把真实视频转成仿真环境来评估策略", en: "Turns real videos into simulated environments to evaluate policies" },
    what: {
      zh: "把机器人数据集里的真实视频自动转换成仿真环境来评估策略",
      en: "Turns real videos from robot datasets automatically into simulated environments for evaluating policies",
    },
    cite: ["jangir2025robotarena"],
    sections: ["sec-environments-physical", "sec-extrapolation-why", "sec-extrapolation-directions"],
    maintainer: { zh: "卡内基梅隆大学", en: "Carnegie Mellon University" },
    region: "北美", licence: "MIT", status: "最近提交 2026-03-20", basis: "live",
    repo: [{ path: "offjangir/RobotArena", branch: "fix/stable_version_genesis", commit: "31ae600", date: "2026-03-20" }],
  },
  {
    id: "worldgym", name: "WorldGym", groups: ["robot"], benchmark: true,
    role: { zh: "用学来的世界模型当环境", en: "A learned world model as the environment" },
    what: {
      zh: "用学来的世界模型当环境评估策略",
      en: "Evaluates policies with a learned world model as the environment",
    },
    cite: ["quevedo2025worldgym"],
    sections: ["sec-environments-robot", "sec-extrapolation-why"],
    maintainer: { zh: "斯坦福大学、纽约大学、Google DeepMind", en: "Stanford, NYU, Google DeepMind" },
    region: "北美", licence: "MIT", status: "最近提交 2026-10-22", basis: "live",
    repo: [{ path: "world-model-eval/world-model-eval", branch: "master", commit: "738510d", date: "2026-10-22" }],
  },
  {
    id: "omnigibson", name: "OmniGibson（BEHAVIOR-1K）", aka: ["OmniGibson"], groups: ["robot"],
    benchmark: { zh: "在它上面举办的 BEHAVIOR 挑战赛 2026", en: "the BEHAVIOR Challenge 2026, held on it, is" },
    role: { zh: "BEHAVIOR 的仿真器", en: "BEHAVIOR's simulator" },
    what: {
      zh: "BEHAVIOR 的仿真器，构建在 NVIDIA Omniverse 和 Isaac Sim 之上，需要大内存和独立显卡",
      en: "BEHAVIOR's simulator, built on NVIDIA Omniverse and Isaac Sim; needs a large memory and a discrete graphics card",
    },
    cite: ["stanford2026omnigibson"],
    sections: ["sec-execution-robot", "sec-environments-robot"],
    maintainer: { zh: "斯坦福大学视觉与学习实验室", en: "Stanford Vision and Learning Lab" },
    region: "北美", licence: "MIT", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "StanfordVL/BEHAVIOR-1K", branch: "main", commit: "7a0911b", date: "2026-12-16" }],
  },
  {
    id: "maniskill3", name: "ManiSkill3", groups: ["robot"],
    role: { zh: "在 GPU 上并行的机器人仿真器", en: "Robot simulator that runs in parallel on the GPU" },
    what: {
      zh: "把仿真和渲染一起放到 GPU 上并行的机器人仿真器",
      en: "A robot simulator that puts simulation and rendering together on the GPU in parallel",
    },
    cite: ["tao2025maniskill3"],
    sections: ["sec-execution-robot"],
    maintainer: { zh: "加州大学圣迭戈分校、Hillbot", en: "UC San Diego, Hillbot" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-08-02", basis: "live",
    repo: [{ path: "mani-skill/ManiSkill", branch: "main", commit: "62ff3a5", date: "2026-08-02" }],
    pkg: { name: "mani-skill", version: "3.0.1", date: "2026-04-21" },
  },
  {
    id: "habitat", name: "Habitat 3.0（habitat-lab）", groups: ["robot"],
    role: { zh: "能模拟人形角色的家居仿真平台", en: "Home simulation platform with humanoid avatars" },
    what: {
      zh: "能模拟人形角色的家居仿真平台，带一个让真人控制人形角色的工具",
      en: "A home simulation platform that can simulate humanoid avatars, with a tool for real people to control an avatar",
    },
    cite: ["puig2023habitat"],
    sections: ["sec-simulated-users-bystanders"],
    maintainer: { zh: "Meta", en: "Meta" },
    region: "北美", licence: "MIT", status: "最近提交 2026-05-07", basis: "live",
    repo: [{ path: "facebookresearch/habitat-lab", branch: "main", commit: "0fb6f43", date: "2026-05-07" }],
  },

  // Execution, sandboxes and the services behind them.
  {
    id: "docker", name: "Docker Engine（moby）与 Docker Compose", aka: ["Docker"], groups: ["execution"],
    role: { zh: "容器与多容器的编排", en: "Containers and the orchestration of several containers" },
    does: ["isolation"],
    what: {
      zh: "容器与多容器的编排文件；Inspect 和 Harbor 在本机默认用它隔离试验",
      en: "Containers, and orchestration files for several containers; Inspect and Harbor isolate trials with it by default on a local machine",
    },
    cite: ["aisi2026inspectai", "harbor2026docs"],
    sections: ["sec-environments-isolation", "sec-execution-isolation"],
    maintainer: { zh: "Docker, Inc.", en: "Docker, Inc." },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-12-15", basis: "live",
    repo: [
      { path: "moby/moby", branch: "master", commit: "30f94a5", date: "2026-12-14" },
      { path: "docker/compose", branch: "main", commit: "f86abfd", date: "2026-12-15" },
    ],
  },
  {
    id: "podman", name: "Podman", groups: ["execution"],
    role: { zh: "不需要守护进程的容器引擎", en: "Container engine that needs no daemon" },
    does: ["isolation"],
    what: {
      zh: "不需要守护进程的容器引擎，Harbor 在本机除 Docker 外可选的隔离环境之一",
      en: "A container engine that needs no daemon, one of the isolation environments besides Docker that Harbor can use on a local machine",
    },
    cite: ["harbor2026docs"],
    sections: ["sec-architecture-frameworks"],
    maintainer: { zh: "CNCF 托管的 Podman Container Tools 项目，维护者多来自 Red Hat（仓库原在 GitHub 的 containers 组织）", en: "The CNCF-hosted Podman Container Tools project; most maintainers are at Red Hat (the repository was in the containers organization on GitHub)" },
    region: "国际", licence: "Apache-2.0", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "podman-container-tools/podman", branch: "main", commit: "afa4a28", date: "2026-12-15" }],
    page: { label: "项目主页", url: "https://podman.io/" },
  },
  {
    id: "kubernetes", name: "Kubernetes", groups: ["execution"],
    role: { zh: "容器编排集群", en: "Cluster for container orchestration" },
    does: ["isolation"],
    what: {
      zh: "容器编排；Inspect 的 Kubernetes 插件在上面给每次试验建一组容器",
      en: "Container orchestration; Inspect's Kubernetes plugin builds a group of containers on it for each trial",
    },
    cite: ["aisi2026k8ssandbox"],
    sections: ["sec-execution-isolation", "sec-execution-resources"],
    maintainer: { zh: "Kubernetes 项目", en: "The Kubernetes project" },
    region: "国际", licence: "Apache-2.0", status: "最近提交 2026-12-09", basis: "live",
    repo: [{ path: "kubernetes/kubernetes", branch: "master", commit: "b63bb47", date: "2026-12-09" }],
  },
  {
    id: "gvisor", name: "gVisor", groups: ["execution"],
    role: { zh: "在用户态拦截系统调用的容器运行时", en: "Container runtime that intercepts system calls in user space" },
    does: ["isolation"],
    what: {
      zh: "容器运行时，由运行在用户态的应用内核拦截并处理系统调用，比普通容器多一层隔离",
      en: "A container runtime in which an application kernel running in user space intercepts and handles system calls, one layer of isolation more than an ordinary container",
    },
    cite: ["gvisor2026what"],
    sections: ["sec-environments-isolation", "sec-execution-isolation"],
    maintainer: { zh: "Google", en: "Google" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "gvisor/gvisor", branch: "master", commit: "84aee69", date: "2026-12-16" }],
  },
  {
    id: "firecracker", name: "Firecracker", groups: ["execution"],
    role: { zh: "启动快、开销小的微虚拟机", en: "MicroVMs that start fast and use little" },
    does: ["isolation"],
    what: {
      zh: "微虚拟机：只模拟网络、块设备等少数设备，启动快、内存开销小",
      en: "MicroVMs: emulates only a few devices, such as network and block devices, starts fast, and uses little memory",
    },
    cite: ["agache2020firecracker"],
    sections: ["sec-environments-isolation", "sec-execution-isolation"],
    maintainer: { zh: "Amazon Web Services", en: "Amazon Web Services" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "firecracker-microvm/firecracker", branch: "main", commit: "389b9d5", date: "2026-12-15" }],
  },
  {
    id: "docker-sandboxes", name: "Docker Sandboxes", groups: ["execution"],
    role: { zh: "每个任务一个内核的微虚拟机环境", en: "MicroVM environments with one kernel per task" },
    does: ["isolation"],
    what: {
      zh: "微虚拟机环境，每个任务有自己的内核；Harbor 可以把每个任务放进去运行",
      en: "MicroVM environments in which each task has its own kernel; Harbor can run each task in one",
    },
    cite: ["docker2026harbor", "docker2026microvms"],
    sections: ["sec-execution-isolation"],
    maintainer: { zh: "Docker, Inc.", en: "Docker, Inc." },
    region: "北美", licence: "命令行与本机计算免费，云端按用量付费", status: "按当天的文档", basis: "live",
    page: { label: "Docker Sandboxes 文档", url: "https://docs.docker.com/ai/sandboxes/" },
  },
  {
    id: "inspect-k8s", name: "Inspect 的 Kubernetes 沙箱", groups: ["execution"],
    role: { zh: "Inspect 在 Kubernetes 上的沙箱", en: "Inspect's sandbox on Kubernetes" },
    does: ["isolation"],
    what: {
      zh: "每次试验在 Kubernetes 上建一组容器，默认用 gVisor 运行，用 Cilium 网络策略控制对外访问",
      en: "Builds a group of containers on Kubernetes for each trial, runs them with gVisor by default, and controls outside access with Cilium network policies",
    },
    cite: ["aisi2026k8ssandbox"],
    sections: ["sec-execution-isolation"],
    maintainer: AISI, region: "欧洲", licence: "MIT", status: "最近提交 2026-12-14", basis: "live",
    repo: [{ path: "UKGovernmentBEIS/inspect_k8s_sandbox", branch: "main", commit: "981af3b", date: "2026-12-14" }],
    pkg: { name: "inspect-k8s-sandbox", version: "0.14.0", date: "2026-10-09" },
  },
  {
    id: "inspect-proxmox", name: "Inspect 的 Proxmox 沙箱", groups: ["execution"],
    role: { zh: "Inspect 在 Proxmox 虚拟机上的沙箱", en: "Inspect's sandbox on Proxmox virtual machines" },
    does: ["isolation"],
    what: {
      zh: "用 Proxmox 上的完整虚拟机作 Inspect 的沙箱",
      en: "Uses full virtual machines on Proxmox as Inspect's sandboxes",
    },
    cite: ["aisi2026inspectai"],
    sections: ["sec-architecture-frameworks", "sec-execution"],
    maintainer: AISI, region: "欧洲", licence: "MIT", status: "最近提交 2026-12-09", basis: "live",
    repo: [{ path: "UKGovernmentBEIS/inspect_proxmox_sandbox", branch: "main", commit: "d1d95ff", date: "2026-12-09" }],
    pkg: { name: "inspect-proxmox-sandbox", version: "0.0.1", date: "2025-04-01" },
  },
  {
    id: "modal", name: "Modal", groups: ["execution"],
    role: { zh: "按秒计费的云端沙箱", en: "Cloud sandboxes billed by the second" },
    does: ["isolation"],
    what: {
      zh: "按秒计费的云端沙箱，按申请值与实际用量中较大的一个计费；Inspect 和 Harbor 都能用它作远端环境",
      en: "Cloud sandboxes billed by the second, on the larger of the requested amount and the actual use; Inspect and Harbor can both use it as a remote environment",
    },
    cite: ["modal2026pricing"],
    sections: ["sec-execution-build", "sec-architecture-frameworks"],
    maintainer: { zh: "Modal Labs, Inc.", en: "Modal Labs, Inc." },
    region: "北美", licence: "商业服务，客户端为 Apache-2.0", status: "客户端 1.7.0（2026-12-01）", basis: "live",
    pkg: { name: "modal", version: "1.7.0", date: "2026-12-01" },
  },
  {
    id: "e2b", name: "E2B", groups: ["execution"],
    role: { zh: "按秒计费的云端沙箱", en: "Cloud sandboxes billed by the second" },
    does: ["isolation"],
    what: {
      zh: "按秒计费的云端沙箱，每次会话的时长和同时运行的沙箱数随套餐而定",
      en: "Cloud sandboxes billed by the second; the length of a session and the number of sandboxes running at once depend on the plan",
    },
    cite: ["e2b2026pricing"],
    sections: ["sec-execution-build"],
    maintainer: { zh: "FoundryLabs, Inc.", en: "FoundryLabs, Inc." },
    region: "北美", licence: "商业服务，仓库为 Apache-2.0，Python SDK 为 MIT", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "e2b-dev/E2B", branch: "main", commit: "9012acf", date: "2026-12-15" }],
    pkg: { name: "e2b", version: "2.68.0", date: "2026-12-14" },
  },
  {
    id: "daytona", name: "Daytona", groups: ["execution"],
    role: { zh: "Inspect 和 Harbor 可用的云端沙箱", en: "Cloud sandboxes that Inspect and Harbor can use" },
    does: ["isolation"],
    what: {
      zh: "云端沙箱，Inspect 和 Harbor 的远端环境之一",
      en: "Cloud sandboxes, one of the remote environments of Inspect and Harbor",
    },
    cite: ["aisi2026inspectai", "harbor2026docs"],
    sections: ["sec-architecture-frameworks"],
    maintainer: { zh: "Daytona Platforms Inc.", en: "Daytona Platforms Inc." },
    region: "北美", licence: "商业服务，SDK 为 Apache-2.0，命令行工具为 AGPL-3.0", status: "SDK 与命令行工具最近提交 2026-12-15，核心开发 2026 年 6 月起转为私有，原仓库 2026-10-03 存档", basis: "live",
    repo: [
      { path: "daytona/clients", branch: "main", commit: "c5511a9", date: "2026-12-15" },
      { path: "daytonaio/daytona", branch: "main", commit: "ec4c21b", date: "2026-06-25", archived: "2026-10-03" },
    ],
    pkg: { name: "daytona", version: "2.13.0", date: "2026-12-15" },
  },
  {
    id: "litellm", name: "LiteLLM", groups: ["execution"],
    role: { zh: "统一调用各家模型的库与代理，可设预算", en: "Library and proxy for calling many providers' models, with budgets" },
    what: {
      zh: "用一套接口调用各家模型的库与代理；代理可设花费预算，用完时抛出 `BudgetExceededError`",
      en: "A library and proxy that call the models of many providers through one interface; the proxy can be given a spending budget, and raises `BudgetExceededError` when it is used up",
    },
    cite: ["litellm2026exceptions"],
    sections: ["sec-architecture", "sec-execution-failures"],
    maintainer: { zh: "BerriAI", en: "BerriAI" },
    region: "未注明", licence: "MIT（enterprise 目录除外）", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "BerriAI/litellm", branch: "main", commit: "760de25", date: "2026-12-16" }],
    pkg: { name: "litellm", version: "1.113.5", date: "2026-12-15" },
  },
  {
    id: "k2vv", name: "K2 Vendor Verifier", groups: ["execution"],
    role: { zh: "核验服务方工具调用格式的工具", en: "Checks the format of inference providers' tool calls" },
    what: {
      zh: "月之暗面为 Kimi K2 做的服务方核验工具，用 4,000 个请求检查各服务方返回的工具调用是否符合格式",
      en: "The inference provider verification tool that Moonshot AI made for Kimi K2; uses 4,000 requests to check whether the tool calls each provider returns follow the format",
    },
    cite: ["moonshot2025k2vv"],
    sections: ["sec-system-config-items"],
    maintainer: { zh: "月之暗面", en: "Moonshot AI" },
    region: "中国", licence: "无许可证文件", status: "最近提交 2026-02-14", basis: "live",
    repo: [{ path: "MoonshotAI/K2-Vendor-Verifier", branch: "main", commit: "0bc5061", date: "2026-02-14" }],
  },

  // Generating scenarios and environments, and auditing benchmarks.
  {
    id: "petri", name: "Petri", groups: ["generation"],
    role: { zh: "审计 agent 与被测模型对话的自动化审计", en: "Automated audits: an auditing agent talks to the model under test" },
    what: {
      zh: "自动化审计：研究者写种子指令，审计 agent 据此设定被测模型的系统提示、扮演用户、现场编出工具的返回，评审模型按多个维度给对话打分",
      en: "Automated audits: a researcher writes a seed instruction; from it the auditing agent sets the system prompt of the model under test, plays the user, and makes up tool results on the spot; a judge model scores the conversation on several dimensions",
    },
    cite: ["anthropic2025petri", "meridian2026petri"],
    sections: ["sec-safety-propensity", "sec-eval-awareness-realism"],
    maintainer: { zh: "Meridian Labs（最初由 Anthropic 发布）", en: "Meridian Labs (first released by Anthropic)" },
    region: "北美", licence: "MIT", status: "最近提交 2026-12-15", basis: "live",
    repo: [{ path: "meridianlabs-ai/inspect_petri", branch: "main", commit: "e7fbc42", date: "2026-12-15" }],
    pkg: { name: "inspect-petri", version: "3.2.0", date: "2026-12-11" },
  },
  {
    id: "bloom", name: "Bloom", groups: ["generation"], benchmark: true,
    role: { zh: "按要测的行为生成场景并打分", en: "Generates and scores scenarios for a behavior under test" },
    what: {
      zh: "给定一种要测的行为，由模型生成场景、展开对话，评审模型给每段对话打行为出现分，汇总成引出率",
      en: "Given a behavior to test, models generate scenarios and carry out conversations; a judge model gives each conversation a score for the presence of the behavior, and the scores are pooled into an elicitation rate",
    },
    cite: ["anthropic2025bloom", "safetyresearch2025bloom"],
    sections: ["sec-safety-propensity"],
    maintainer: { zh: "Meridian Labs 的 petri_bloom（最初由 Anthropic 发布）", en: "Meridian Labs' petri_bloom (first released by Anthropic)" },
    region: "北美", licence: "MIT", status: "petri_bloom 最近提交 2026-12-16，原仓库最近提交 2026-05-07", basis: "live",
    repo: [
      { path: "safety-research/bloom", branch: "main", commit: "7a18428", date: "2026-05-07" },
      { path: "meridianlabs-ai/petri_bloom", branch: "main", commit: "cccc0ce", date: "2026-12-16" },
    ],
    pkg: { name: "petri-bloom", version: "0.2.7", date: "2026-12-16" },
  },
  {
    id: "reasoning-gym", name: "Reasoning Gym", groups: ["generation"],
    role: { zh: "程序化生成可验证的推理题", en: "Verifiable reasoning problems generated by program" },
    what: {
      zh: "100 多个题目生成器和验证器，按参数程序化地生成可验证的推理题",
      en: "More than 100 problem generators and verifiers that generate verifiable reasoning problems by program from parameters",
    },
    cite: ["stojanovski2025reasoninggym"],
    sections: ["sec-changing-subject-now", "sec-changing-subject-why"],
    maintainer: { zh: "Open-Thought 社区", en: "The Open-Thought community" },
    region: "未注明", licence: "Apache-2.0", status: "最近提交 2026-12-09", basis: "live",
    repo: [{ path: "open-thought/reasoning-gym", branch: "main", commit: "1ac2f63", date: "2026-12-09" }],
    pkg: { name: "reasoning-gym", version: "0.1.25", date: "2026-03-28" },
  },
  {
    id: "verifiers", name: "verifiers 与 Environments Hub", groups: ["generation"],
    role: { zh: "写训练与评估环境的库与托管平台", en: "Library and hosting platform for training and evaluation environments" },
    what: {
      zh: "verifiers 是写训练与评估环境的库；Environments Hub 集中托管这些环境，用于训练，也用于生成评估报告",
      en: "verifiers is a library for writing training and evaluation environments; Environments Hub hosts these environments in one place, for training and also for producing evaluation reports",
    },
    cite: ["primeintellect2025environments", "primeintellect2026verifiers"],
    sections: ["sec-changing-subject-now"],
    maintainer: { zh: "Prime Intellect", en: "Prime Intellect" },
    region: "北美", licence: "MIT", status: "最近提交 2026-12-16", basis: "live",
    repo: [{ path: "PrimeIntellect-ai/verifiers", branch: "main", commit: "7cee68d", date: "2026-12-16" }],
    pkg: { name: "verifiers", version: "0.5.1", date: "2026-12-10" },
  },
  {
    id: "swe-smith", name: "SWE-smith", groups: ["generation"],
    role: { zh: "在真实仓库里批量合成编程任务", en: "Synthesizes coding tasks in bulk in real repositories" },
    what: {
      zh: "先给每个真实代码仓库搭好运行环境，再在里面批量合成让原有测试失败的任务实例",
      en: "First sets up a running environment for each real code repository, then synthesizes in it, in bulk, task instances that make the existing tests fail",
    },
    cite: ["yang2025swesmith"],
    sections: ["sec-measurement-gap-directions", "sec-changing-subject-why"],
    maintainer: { zh: "斯坦福大学、普林斯顿大学等", en: "Stanford, Princeton, and others" },
    region: "北美", licence: "MIT", status: "最近提交 2026-03-21", basis: "live",
    repo: [{ path: "SWE-bench/SWE-smith", branch: "main", commit: "9b74ac0", date: "2026-03-21" }],
    pkg: { name: "swesmith", version: "0.0.9", date: "2026-02-27" },
  },
  {
    id: "benchjack", name: "BenchJack", groups: ["generation"],
    role: { zh: "让 agent 审计基准的评分漏洞", en: "Has an agent audit a benchmark for grading loopholes" },
    what: {
      zh: "让审计 agent 读基准的评分器和环境代码，找出能钻空子的手法",
      en: "Has an auditing agent read a benchmark's grader and environment code and look for ways to exploit them",
    },
    cite: ["wang2026benchjack"],
    sections: ["sec-integrity-audit", "sec-web-grading"],
    maintainer: { zh: "加州大学伯克利分校", en: "UC Berkeley" },
    region: "北美", licence: "Apache-2.0", status: "最近提交 2026-05-25", basis: "live",
    repo: [{ path: "benchjack/benchjack", branch: "main", commit: "22c554f", date: "2026-05-25" }],
  },

  // Statistical analysis of evaluation results.
  {
    id: "hibayes", name: "HiBayES", groups: ["analysis"],
    role: { zh: "评估结果的贝叶斯分层模型", en: "Hierarchical Bayesian models of evaluation results" },
    does: ["intervals"],
    what: {
      zh: "分析评估结果的贝叶斯分层模型；2025 年 7 月发表的国际联合测试报告用它做统计",
      en: "Bayesian hierarchical models for analyzing evaluation results; the international joint testing report published in July 2025 used it for its statistics",
    },
    cite: ["network2025jointreport"],
    sections: ["sec-governance-joint"],
    maintainer: AISI, region: "欧洲", licence: "MIT", status: "最近提交 2026-12-13", basis: "live",
    repo: [{ path: "UKGovernmentBEIS/hibayes", branch: "main", commit: "0c7a950", date: "2026-12-13" }],
    pkg: { name: "hibayes", version: "1.0.4", date: "2026-12-13" },
  },
  {
    id: "metr-analysis", name: "METR 的 eval-analysis-public", groups: ["analysis"], benchmark: true,
    role: { zh: "METR 时间跨度拟合的分析代码", en: "Analysis code of METR's time-horizon fits" },
    does: ["intervals"],
    what: {
      zh: "时间跨度拟合的公开分析代码：以人类用时的对数为自变量的逻辑斯谛回归，按任务族加权",
      en: "The public analysis code of the time-horizon fits: a logistic regression on the logarithm of human time taken, weighted by task family",
    },
    cite: ["metr2026evalanalysis"],
    sections: ["sec-long-horizon-fit"],
    maintainer: { zh: "METR", en: "METR" },
    region: "北美", licence: "无许可证文件", status: "最近提交 2026-03-06", basis: "live",
    repo: [{ path: "METR/eval-analysis-public", branch: "main", commit: "52cb829", date: "2026-03-06" }],
  },

  // The book's own code.
  {
    id: "first-run", name: "code/first-run", groups: ["companion"],
    role: { zh: "第 2 章第一次运行的完整例子", en: "The complete example of the first run in Chapter 2" },
    does: ["isolation"],
    what: {
      zh: "第 2 章第一次运行的完整例子，用 Inspect 运行，有自己的依赖",
      en: "The complete example of the first run in Chapter 2, run with Inspect, with its own dependencies",
    },
    cite: [], sections: ["sec-first-run-inspect"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
  },
  {
    id: "grader-tests", name: "code/grader-tests", groups: ["companion"],
    role: { zh: "第 10 章对评分器的对抗测试", en: "The adversarial tests of graders in Chapter 10" },
    what: {
      zh: "第 10 章对评分器的对抗测试，用第 2 章的任务",
      en: "The adversarial tests of graders in Chapter 10, on the tasks of Chapter 2",
    },
    cite: [], sections: ["sec-code-grading-adversarial"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
  },
  {
    id: "stats", name: "code/stats", label: "随书的统计脚本", groups: ["companion", "analysis"],
    role: { zh: "随书的统计脚本", en: "The companion statistics scripts" },
    does: ["intervals"],
    what: {
      zh: "区间、试验次数分配、方差分量、配对比较、题目分析、评分一致性等统计脚本，读随书模拟数据或读者整理的数据",
      en: "Statistics scripts for intervals, allocation of trials, variance components, paired comparison, item analysis, grading agreement, and more; they read the companion simulated data or data prepared by the reader",
    },
    cite: [], sections: ["sec-app-stats"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
  },
  {
    id: "gate", name: "code/stats/compare.py --gate", groups: ["companion"],
    role: { zh: "随书的回归门禁", en: "The companion regression gate" },
    does: ["intervals"],
    what: {
      zh: "回归门禁：新版本在固定的回归集上是否差过事先定好的界值，给出通过、拦下或待定",
      en: "Regression gate: whether the new version is worse than a margin set beforehand on a fixed regression set; gives pass, block, or inconclusive",
    },
    cite: [], sections: ["sec-development-gate"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
  },
  {
    id: "swebench-py", name: "code/swebench/verified.py", groups: ["companion"],
    role: { zh: "SWE-bench Verified 逐题结果的题目分析", en: "Item analysis of SWE-bench Verified's per-task results" },
    what: {
      zh: "在 SWE-bench Verified 公开的逐题结果上做题目分析；数据由读者从公开仓库下载",
      en: "Item analysis on the public per-task results of SWE-bench Verified; the reader downloads the data from the public repository",
    },
    cite: [], sections: ["sec-items-saturation"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
  },
  {
    id: "taubench-py", name: "code/taubench/voice.py", groups: ["companion"],
    role: { zh: "比较 τ-bench 文字与语音两种交互", en: "Compares τ-bench's text and voice interaction" },
    what: {
      zh: "下载 τ-bench 公开的逐题结果，比较文字与语音两种交互",
      en: "Downloads τ-bench's public per-task results and compares the two kinds of interaction, text and voice",
    },
    cite: [], sections: ["sec-conversation-dif"],
    maintainer: BOOK, region: "本书", licence: "随书", status: "随书", basis: "book",
  },
];

// The six tools chapter 21 compares, by function. Each cell is what the tool's own
// documentation says on READ_DATE; 文档未说明 where it says nothing, 没有核对 where the
// documentation was not read for that function.
export interface FunctionRow {
  id: string;
  tasks: string;
  graders: string;
  repeats: string;
  stats: string;
  online: string;
  regrade: string;
}

export const FUNCTIONS: FunctionRow[] = [
  {
    id: "inspect",
    tasks: "Python 写的任务：数据集、求解器、评分器，沙箱另配",
    graders: "代码；内置的评审模型评分器（`model_graded_qa` 等）；人工改分留修改历史",
    repeats: "`epochs` 重复，归约有 `mean`、`pass_at_k`、`pass_k_k` 等；`--seed` 只对部分服务方有效",
    stats: "`stderr`（可按簇）、`bootstrap_stderr`、`ci()`（t 或自助法）、`ci_wilson()`",
    online: "文档未说明线上监控；试验进行中可挂实验性的 Sentinels 监视调用",
    regrade: "`inspect score` 对已有日志重评，分数保留修改历史",
  },
  {
    id: "harbor",
    tasks: "任务目录：说明、环境、验证程序；数据集带版本",
    graders: "验证程序（代码）；`rewardkit` 可配评审模型与 agent 评审；人工文档未说明",
    repeats: "`-k` 设每个任务的尝试次数；种子文档未说明",
    stats: "默认对任务求奖励平均，缺失记 0，可用 `metric.py` 改；区间文档未说明",
    online: "文档未说明",
    regrade: "改过的验证程序对已记录的产物重评，不启动 agent 的环境",
  },
  {
    id: "hal",
    tasks: "基准按约定提供任务与评分程序",
    graders: "基准自带的评分程序；评审模型与人工文档未说明",
    repeats: "文档未说明",
    stats: "文档未说明",
    online: "文档未说明",
    regrade: "文档未说明",
  },
  {
    id: "agentcompass",
    tasks: "基准把原始数据读成统一的任务规格，带 `evaluate` 函数",
    graders: "`evaluate` 函数（代码）；评审模型与 agent 评审；人工文档未说明",
    repeats: "`execution.attempts` 设 k，给出 `avg@k`、`pass@k`、`all@k`；种子文档未说明",
    stats: "按样本加权或按类别平均；区间文档未说明",
    online: "文档未说明",
    regrade: "`agentcompass summary` 按已有的逐题结果重算汇总，不重跑评分；用改过的评分器重评文档未说明",
  },
  {
    id: "langsmith",
    tasks: "数据集的样例，一改就生成新版本；实验调用自己的应用",
    graders: "人工、代码、评审模型、成对比较；标注队列",
    repeats: "`num_repetitions` 让每个样例重复，显示平均与标准差；种子文档未说明",
    stats: "平均与标准差；区间文档未说明",
    online: "线上评估器：评单个 run 或整段对话，可设抽样率",
    regrade: "把实验名或 ID 传给 `evaluate()` 代替被测应用，新评估器在原实验记下的轨迹上运行，不重跑应用（仅 Python SDK）",
  },
  {
    id: "langfuse",
    tasks: "带版本的数据集，由 SDK 逐条送进自己写的任务函数",
    graders: "评审模型、标注队列、经 API 写入的自算分数",
    repeats: "文档未说明",
    stats: "运行级评估器自己算汇总（例如平均准确率）；区间文档未说明",
    online: "线上评估规则：评单个操作或整条追踪记录，可调抽样率",
    regrade: "批量评估：选中历史的操作或追踪记录，交给评审模型评估器补评",
  },
];

// Named in the chapters but not listed as rows, with the reason and where they are.
export const NOT_LISTED: { names: string; why: string }[] = [
  { names: "Claude Code、Codex CLI、OpenHands、OpenClaw、SWE-agent、mini-swe-agent、Agentless、SeeAct、Browser-Use 等 agent harness，Manus、Coze 等 agent 产品", why: "被测的系统，不是评估工具" },
  { names: "OpenRouter、Together AI、Amazon Bedrock 等模型服务方，SGLang、vLLM 等推理引擎", why: "被测系统的一部分（[@sec-system-config-items]、[@sec-architecture-hosted]）" },
  { names: "ProtectAI 的分类器、LakeraGuard、PromptGuard、PIGuard 等注入检测器", why: "被评估的防护，不是评估工具（[@sec-red-teaming-safeguards]）" },
  { names: "Chatbot Arena、Copilot Arena、Agent Arena 等竞技场与排行榜，LIBERO、RoboCasa 等任务集", why: "基准，见 [@sec-app-benchmarks]" },
  { names: "智源研究院的 FlagEval-Robo", why: "发布文章介绍的是评测体系和仿真、真机两个榜单，没有说明读者能否用它运行自己的任务（[@sec-architecture-gaps]）；作为基准见 [@sec-app-benchmarks]" },
  { names: "WebJudge 等基准自带的评审模型", why: "属于基准的评分，见 [@sec-web-real] 与 [@sec-app-benchmarks]" },
  { names: "GitHub Actions", why: "通用的持续集成平台；正文只提到 GitHub 用它搭自己的评估流水线（[@sec-development-tiers]）" },
  { names: "Prolific 等招募平台", why: "招募参与者和评分者的渠道，不是评估软件（[@sec-no-ground-truth-progress]）" },
  { names: "中国信通院、SuperCLUE 等评测机构", why: "评估机构，见 [@sec-app-regulation]" },
  { names: "QEMU、Cloud Hypervisor", why: "只作为 Firecracker 测量里的对照出现（[@sec-environments-isolation]）" },
  { names: "英国 AI 安全研究所的沙箱指南", why: "是选隔离级别的指南，不是工具（[@sec-execution-isolation]）" },
];
