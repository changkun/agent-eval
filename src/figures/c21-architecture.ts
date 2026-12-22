// A reference architecture for an agent evaluation system: the task registry, the
// environment provisioning, the scheduler, the agent adapter, the transcript store, the
// grading pipeline, the result store and the analysis interface, with the system under
// test that the adapter calls and the arrows of data between them. The reader picks a
// component (from the menu, or by clicking its box): its box and the arrows into and out
// of it turn magenta, and the panel under the diagram lists what it takes in, what it
// hands on, and the versions it must write down. The project buttons add, to the boxes
// that a project's system builds differently, one line saying how (the robot's
// simulator cluster and video, the long-running business simulation's checkpoints, the
// travel assistant's simulated users), and the panel adds the project's own items.
// One table (COMP, PROJ) drives the boxes, the panel and the description, so they cannot
// disagree. The layout is drawn here, not by lib/diagram.ts, because the boxes are
// clickable and some arrows run around the outside on a phone.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { arrowMarker, el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { box, boxHeight, measure, setLines, wrap, type Line, type Wrapped } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Comp = "registry" | "sched" | "provision" | "adapter" | "sut" | "transcripts" | "grading" | "results" | "ui";
const COMPS: Comp[] = ["registry", "sched", "provision", "adapter", "sut", "transcripts", "grading", "results", "ui"];
type Proj = "general" | "coding" | "travel" | "operations" | "research" | "robot";
const PROJS: Proj[] = ["general", "coding", "travel", "operations", "research", "robot"];

interface CompText { name: string; role: string; ins: string[]; outs: string[]; vers: string[] }
interface Texts {
  comp: Record<Comp, CompText>;
  proj: Record<Exclude<Proj, "general">, { short: string; name: string; diff: Partial<Record<Comp, string>> }>;
  edge: Record<string, string>;
  ins: string; outs: string; vers: string; hint: string; same: string; sutNote: string;
  describe: string; describeProj: string; describeSame: string;
}

const zh: Texts = {
  comp: {
    registry: {
      name: "任务注册表", role: "存任务与评分器定义，每次修改\u200b升版本",
      ins: ["编写或导入的任务：输入、初始状态的规格、成功标准", "评分器定义（测试、评分细则、评审提示）", "保留集与内部试用集的划分"],
      outs: ["给调度：本次评估运行要用的任务及其版本", "给评分流水线：每个任务对应的评分器定义"],
      vers: ["任务版本（按内容算的哈希）", "评分器定义的版本", "任务集的版本，哪些任务属于保留集"],
    },
    sched: {
      name: "调度与执行", role: "把一次评估运行\u200b展开成一次次试验，管并发、限额与重试",
      ins: ["一次评估运行的配置：任务集、被测系统、每个任务的试验次数", "并发上限、限额、重试规则"],
      outs: ["给适配层：任务输入与限额", "给环境供给：要建的环境规格与种子", "按终止方式记下每次试验；基础设施错误查明后重做"],
      vers: ["评估 harness 的版本", "第几次尝试、终止方式（宣布完成、超时、内存上限、基础设施错误）", "开始与结束时间，在哪台机器上运行"],
    },
    provision: {
      name: "环境供给", role: "按规格\u200b建出并复位\u200b环境实例，被测系统\u200b在其中行动",
      ins: ["任务里的环境规格（第 7 章的 environment.yaml）", "调度给的随机种子"],
      outs: ["一个复位好的环境实例，回应被测系统的动作", "试验结束时的终态快照与产物，交给轨迹存储"],
      vers: ["镜像的摘要值（sha256）", "数据快照的时间", "随机种子", "工具接口的版本；模拟用户的模型快照与提示版本"],
    },
    adapter: {
      name: "agent 适配层", role: "用统一的接口\u200b调用被测系统，记下\u200b每一次调用",
      ins: ["调度给的任务输入与限额", "被测系统的配置清单（第 9 章）"],
      outs: ["对被测系统的调用与它的返回", "给轨迹存储：完整轨迹、token 用量、花费、终止方式"],
      vers: ["agent harness 的版本", "请求的模型标识与接口返回的模型标识", "服务方、地区、推理设置", "价格表的日期（花费由 token 乘价格算出）"],
    },
    sut: {
      name: "被测系统", role: "不属于评估系统；模型、harness、工具、预算",
      ins: ["适配层转来的任务输入", "环境对动作的回应"],
      outs: ["在环境中的动作", "最终的回答或声明完成"],
      vers: ["第 9 章的六个配置项：模型、推理设置、服务方、agent harness、工具、预算"],
    },
    transcripts: {
      name: "轨迹存储", role: "只增不改：轨迹、终态快照、产物，一次试验一份",
      ins: ["适配层的轨迹与用量", "环境的终态快照与产物（代码、文件、视频）"],
      outs: ["给评分流水线：只读的快照", "给结果库：试验记录", "给分析界面：轨迹原文，供人工抽查"],
      vers: ["轨迹格式的版本", "每份轨迹与快照的内容哈希", "产物清单"],
    },
    grading: {
      name: "评分流水线", role: "在只读快照上\u200b运行评分器；评分器修好后\u200b可以重评",
      ins: ["轨迹与终态的只读快照", "注册表里的评分器定义"],
      outs: ["评分行：一次试验、一个评分器版本一行，旧行保留", "成功、失败、评分失败三种结果分开记"],
      vers: ["评分器版本", "评审模型的快照、提示与评分细则的版本", "校准样本的版本"],
    },
    results: {
      name: "结果库", role: "试验行与评分行，每行带全部版本",
      ins: ["轨迹存储的试验记录", "评分流水线的评分行"],
      outs: ["给分析界面：按版本筛选后的结果表"],
      vers: ["每行带上：任务版本、镜像的摘要值、两个 harness 的版本、评分器版本、模型快照", "派生表注明生成它的脚本版本"],
    },
    ui: {
      name: "分析界面", role: "带区间的结果、比较，以及\u200b去读哪些轨迹",
      ins: ["结果库的结果表", "轨迹存储的原文"],
      outs: ["成功率与区间、配对比较（第三部分）", "要人工抽查的轨迹清单（第 19 章）"],
      vers: ["分析脚本的版本", "所用数据的筛选条件：哪些版本、哪些试验算进来"],
    },
  },
  proj: {
    coding: { short: "编码", name: "编码与运维项目", diff: {
      provision: "编码：代码仓库快照、依赖镜像、写明保证分配与硬上限的资源配置",
      grading: "编码：隐藏测试在独立的容器里运行",
    } },
    travel: { short: "旅行", name: "旅行预订与客服项目", diff: {
      provision: "旅行：模拟用户与可复位的预订后端",
      transcripts: "旅行：多轮对话，含模拟用户一侧",
      grading: "旅行：评审模型与校准样本",
    } },
    operations: { short: "经营", name: "长期经营项目", diff: {
      sched: "经营：一次试验几小时，要检查点与续跑",
      provision: "经营：模拟器能存取自己的状态",
      transcripts: "经营：逐日状态与检查点",
    } },
    research: { short: "研究", name: "开放式研究项目", diff: {
      sched: "研究：每个课题的算力预算",
      transcripts: "研究：报告、代码与实验产物",
      grading: "研究：专家评分队列，加评审模型",
    } },
    robot: { short: "机器人", name: "机器人项目", diff: {
      sched: "机器人：仿真并行，真机排队，有操作员",
      provision: "机器人：仿真器集群\u200b（GPU）\u200b与真机复位",
      adapter: "机器人：策略或语言模型加技能库",
      transcripts: "机器人：视频与传感器记录",
    } },
  },
  edge: {
    task: "任务", input: "任务输入", spec: "环境规格", call: "调用", act: "行动",
    log: "轨迹", final: "终态快照", ro: "只读快照", rec: "试验记录", raw: "原文", grade: "评分行", table: "结果表",
  },
  ins: "输入", outs: "输出", vers: "要记录的版本", hint: "（点上图的方框也能选）",
  same: "这个组件在{proj}与通用的设计相同。",
  sutNote: "被测系统不属于评估系统，它的配置由第 9 章的清单固定，适配层把它们记进每一次试验。",
  describe: "评估系统的参考架构：任务注册表、调度与执行、环境供给、agent 适配层、轨迹存储、评分流水线、结果库和分析界面，以及适配层调用的被测系统。选中的是{name}。它的输入：{ins}。输出：{outs}。要记录：{vers}。",
  describeProj: "{proj}与通用设计不同的组件：{list}。",
  describeSame: "",
};

const en: Texts = {
  comp: {
    registry: {
      name: "Task registry", role: "Stores tasks and grader definitions; every edit is a new version",
      ins: ["Tasks written or imported: input, initial-state spec, success criterion", "Grader definitions (tests, rubrics, judge prompts)", "Which tasks are held out and which are for dogfooding"],
      outs: ["To the scheduler: the tasks of this evaluation run with their versions", "To the grading pipeline: each task's grader definition"],
      vers: ["Task version (a hash of its content)", "Grader definition version", "Task set version and which tasks are held out"],
    },
    sched: {
      name: "Scheduling and execution", role: "Expands an evaluation run into trials; concurrency, limits, retries",
      ins: ["The run's configuration: task set, system under test, trials per task", "Concurrency cap, limits, retry rules"],
      outs: ["To the adapter: task input and limits", "To provisioning: environment spec and seed", "Each trial's ending kind; infrastructure errors redone once the cause is found"],
      vers: ["Evaluation harness version", "Attempt number, ending kind (declared done, time limit, memory limit, infrastructure error)", "Start and end times, which machine"],
    },
    provision: {
      name: "Environment provisioning", role: "Builds and resets environment instances; the system acts in them",
      ins: ["The task's environment spec (environment.yaml in Chapter 7)", "The seed from the scheduler"],
      outs: ["A reset environment instance answering the system's actions", "The final-state snapshot and artifacts, to the transcript store"],
      vers: ["Image digest (sha256)", "Data snapshot time", "Random seed", "Tool interface version; the simulated user's model snapshot and prompt version"],
    },
    adapter: {
      name: "Agent adapter", role: "Calls the system under test through one interface and records every call",
      ins: ["Task input and limits from the scheduler", "The system's configuration list (Chapter 9)"],
      outs: ["Calls to the system under test and its answers", "To the transcript store: the full transcript, token use, cost, ending kind"],
      vers: ["Agent harness version", "Requested model id and the id the API returned", "Provider, region, reasoning settings", "Date of the price table (cost is tokens times prices)"],
    },
    sut: {
      name: "System under test", role: "Not part of the evaluation system: model, harness, tools, budget",
      ins: ["Task input passed on by the adapter", "The environment's answers to its actions"],
      outs: ["Actions in the environment", "A final answer or a declaration that it is done"],
      vers: ["The six configuration items of Chapter 9: model, reasoning settings, provider, agent harness, tools, budget"],
    },
    transcripts: {
      name: "Transcript store", role: "Append-only: transcript, final-state snapshot, artifacts, one per trial",
      ins: ["The adapter's transcript and usage", "The environment's final state and artifacts (code, files, video)"],
      outs: ["To grading: read-only snapshots", "To the result store: trial records", "To the analysis interface: the raw transcripts, for spot checks"],
      vers: ["Transcript format version", "Content hash of every transcript and snapshot", "Artifact manifest"],
    },
    grading: {
      name: "Grading pipeline", role: "Runs graders on read-only snapshots; regrades after a grader is fixed",
      ins: ["Read-only snapshots of transcript and final state", "Grader definitions from the registry"],
      outs: ["Grade rows: one per trial and grader version, old rows kept", "Success, failure and grading failure recorded apart"],
      vers: ["Grader version", "Judge model snapshot, prompt and rubric versions", "Calibration sample version"],
    },
    results: {
      name: "Result store", role: "Trial rows and grade rows, each carrying every version",
      ins: ["Trial records from the transcript store", "Grade rows from the grading pipeline"],
      outs: ["To the analysis interface: result tables filtered by version"],
      vers: ["On every row: task version, image digest, both harness versions, grader version, model snapshot", "Derived tables name the script version that made them"],
    },
    ui: {
      name: "Analysis interface", role: "Results with intervals, comparisons, and which transcripts to read",
      ins: ["Result tables from the store", "Raw transcripts"],
      outs: ["Success rates with intervals, paired comparisons (Part III)", "A list of transcripts to spot-check (Chapter 19)"],
      vers: ["Analysis script version", "The filter: which versions and which trials count"],
    },
  },
  proj: {
    coding: { short: "coding", name: "coding project", diff: {
      provision: "Coding: repository snapshot, dependency image, guaranteed and hard resource limits",
      grading: "Coding: hidden tests run in their own container",
    } },
    travel: { short: "travel", name: "travel project", diff: {
      provision: "Travel: simulated users and a resettable booking backend",
      transcripts: "Travel: multi-turn dialogue, the simulated user's side included",
      grading: "Travel: judge model and calibration sample",
    } },
    operations: { short: "business", name: "business project", diff: {
      sched: "Business: a trial runs for hours; checkpoints and resume",
      provision: "Business: the simulator saves and restores its own state",
      transcripts: "Business: daily state and checkpoints",
    } },
    research: { short: "research", name: "research project", diff: {
      sched: "Research: a compute budget per topic",
      transcripts: "Research: report, code and experiment artifacts",
      grading: "Research: an expert grading queue, plus a judge model",
    } },
    robot: { short: "robot", name: "robot project", diff: {
      sched: "Robot: simulation in parallel, real robots queued, with an operator",
      provision: "Robot: simulator cluster (GPU) and real-robot resets",
      adapter: "Robot: a policy, or a language model with a skill library",
      transcripts: "Robot: video and sensor logs",
    } },
  },
  edge: {
    task: "tasks", input: "input", spec: "spec", call: "calls", act: "acts",
    log: "transcript", final: "final state", ro: "read-only", rec: "trial records", raw: "raw", grade: "grades", table: "tables",
  },
  ins: "Input", outs: "Output", vers: "Versions to record", hint: "(clicking a box above selects it too)",
  same: "In the {proj} this component is the same as the general design.",
  sutNote: "The system under test is not part of the evaluation system; the list in Chapter 9 fixes its configuration, and the adapter records it in every trial.",
  describe: "A reference architecture of an evaluation system: task registry, scheduling and execution, environment provisioning, agent adapter, transcript store, grading pipeline, result store and analysis interface, with the system under test the adapter calls. Selected: {name}. Input: {ins}. Output: {outs}. Record: {vers}.",
  describeProj: "Components the {proj} builds differently from the general design: {list}.",
  describeSame: "",
};

const TEXTS: Record<Lang, Texts> = { zh, en };

// The edges: from, to, label key, both ends, dashed.
interface E { from: Comp; to: Comp; k: string; both?: boolean; dashed?: boolean }
const EDGES: E[] = [
  { from: "registry", to: "sched", k: "task" },
  { from: "sched", to: "adapter", k: "input" },
  { from: "sched", to: "provision", k: "spec" },
  { from: "adapter", to: "sut", k: "call", both: true },
  { from: "sut", to: "provision", k: "act", both: true },
  { from: "adapter", to: "transcripts", k: "log" },
  { from: "provision", to: "transcripts", k: "final" },
  { from: "transcripts", to: "grading", k: "ro" },
  { from: "transcripts", to: "results", k: "rec" },
  { from: "transcripts", to: "ui", k: "raw", dashed: true },
  { from: "grading", to: "results", k: "grade" },
  { from: "results", to: "ui", k: "table" },
];

const ROLE: Record<Comp, { stroke: string; fill?: string; sw?: number }> = {
  registry: { stroke: C.ink3, fill: C.panel },
  sched: { stroke: C.ink3 },
  provision: { stroke: R.env, sw: 1.4 },
  adapter: { stroke: C.ink3 },
  sut: { stroke: R.sut, fill: R.sutSoft, sw: 1.6 },
  transcripts: { stroke: C.ink3, fill: C.panel },
  grading: { stroke: R.grader, sw: 1.4 },
  results: { stroke: C.ink3, fill: C.panel },
  // Neutral, so that only the selected box is drawn in the highlight colour.
  ui: { stroke: C.ink3, sw: 1.4 },
};

const labels = {
  zh: { title: "评估系统的参考架构" },
  en: { title: "A reference architecture of an evaluation system" },
};

const params = {
  comp: {
    kind: "choice", label: { en: "Component", zh: "组件" }, default: "transcripts", control: "select",
    options: COMPS.map((c) => ({ value: c, label: { en: en.comp[c].name, zh: zh.comp[c].name } })),
  },
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "general", control: "buttons",
    options: [
      { value: "general", label: { en: "General", zh: "通用" } },
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "operations", label: { en: "Business", zh: "长期经营" } },
      { value: "research", label: { en: "Research", zh: "开放式研究" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { comp: Comp; project: Proj };

interface Rect { x: number; y: number; w: number; h: number }
type Pt = [number, number];

function boxLines(T: Texts, c: Comp, proj: Proj): Line[] {
  const lines: Line[] = [{ s: T.comp[c].name, kind: "name" }, { s: T.comp[c].role, kind: "note" }];
  const d = proj === "general" ? undefined : T.proj[proj].diff[c];
  if (d) lines.push({ s: d, kind: "plain", size: TYPE.body });
  return lines;
}

// Places for a wide column (three columns, four rows) and a phone (two columns, six rows,
// with a margin on each side for the arrows that go around).
interface Layout { cols: number; side: number; gap: number; rowGap: number; place: Record<Comp, [number, number, number]> }
const WIDE: Layout = {
  cols: 3, side: 1, gap: 56, rowGap: 38,
  place: { registry: [0, 0, 1], sched: [1, 0, 2], adapter: [0, 1, 1], sut: [1, 1, 1], provision: [2, 1, 1], transcripts: [0, 2, 3], grading: [0, 3, 1], results: [1, 3, 1], ui: [2, 3, 1] },
};
const NARROW: Layout = {
  cols: 2, side: 16, gap: 42, rowGap: 36,
  place: { registry: [0, 0, 1], sched: [1, 0, 1], adapter: [0, 1, 1], provision: [1, 1, 1], sut: [0, 2, 2], transcripts: [0, 3, 2], grading: [0, 4, 1], results: [1, 4, 1], ui: [0, 5, 2] },
};

function layout(W: number, T: Texts, proj: Proj, narrow: boolean) {
  const L = narrow ? NARROW : WIDE;
  const colW = (W - 2 * L.side - (L.cols - 1) * L.gap) / L.cols;
  const sets = new Map<Comp, { set: Wrapped[]; w: number; col: number; row: number }>();
  for (const c of COMPS) {
    const [col, row, span] = L.place[c];
    const w = span * colW + (span - 1) * L.gap;
    sets.set(c, { set: setLines(boxLines(T, c, proj), w - 16), w, col, row });
  }
  const rows = Math.max(...COMPS.map((c) => L.place[c][1])) + 1;
  const rowH = Array.from({ length: rows }, (_, r) => Math.max(30, ...[...sets.values()].filter((s) => s.row === r).map((s) => boxHeight(s.set))));
  const rowY: number[] = [];
  let y = 4;
  for (let r = 0; r < rows; r++) { rowY.push(y); y += rowH[r] + L.rowGap; }
  const rect = new Map<Comp, Rect & { set: Wrapped[] }>();
  for (const c of COMPS) {
    const s = sets.get(c)!;
    rect.set(c, { x: L.side + s.col * (colW + L.gap), y: rowY[s.row], w: s.w, h: rowH[s.row], set: s.set });
  }
  return { rect, height: y - L.rowGap + 4, L };
}

// The polyline of each edge, by layout. Most arrows go straight across a gap; the
// scheduler's arrow to the adapter turns once; on a phone three arrows run down a margin.
function route(e: E, r: Map<Comp, Rect>, W: number, narrow: boolean): Pt[] {
  const R_ = (c: Comp) => r.get(c)!;
  const a = R_(e.from), b = R_(e.to);
  const cx = (q: Rect, f = 0.5) => q.x + q.w * f;
  const cy = (q: Rect) => q.y + q.h / 2;
  const across = (): Pt[] => {
    const yy = (Math.max(a.y, b.y) + Math.min(a.y + a.h, b.y + b.h)) / 2;
    return b.x > a.x ? [[a.x + a.w, yy], [b.x - 2, yy]] : [[a.x, yy], [b.x + b.w + 2, yy]];
  };
  const down = (x: number): Pt[] => (b.y > a.y ? [[x, a.y + a.h], [x, b.y - 2]] : [[x, a.y], [x, b.y + b.h + 2]]);
  const key = `${e.from}>${e.to}`;
  if (!narrow) {
    switch (key) {
      case "registry>sched": case "adapter>sut": case "sut>provision": case "grading>results": case "results>ui": return across();
      case "sched>adapter": {
        const x0 = a.x + 26, mid = (a.y + a.h + b.y) / 2;
        return [[x0, a.y + a.h], [x0, mid], [cx(b), mid], [cx(b), b.y - 2]];
      }
      case "sched>provision": return down(cx(b));
      case "adapter>transcripts": return down(cx(a));
      case "provision>transcripts": return down(cx(a));
      case "transcripts>grading": return down(cx(b));
      case "transcripts>results": return down(cx(b));
      case "transcripts>ui": return down(cx(b));
    }
  } else {
    // The gutter lines sit where a turned label centred on them stays inside the SVG.
    const left = 7.5, right = W - 7.5;
    switch (key) {
      case "registry>sched": case "grading>results": return across();
      case "sched>adapter": {
        const x0 = a.x + 18, mid = (a.y + a.h + b.y) / 2;
        return [[x0, a.y + a.h], [x0, mid], [cx(b), mid], [cx(b), b.y - 2]];
      }
      case "sched>provision": return down(cx(b, 0.62));
      case "adapter>sut": return down(cx(a));
      case "sut>provision": return [[cx(b, 0.62), a.y - 2], [cx(b, 0.62), b.y + b.h + 2]];
      case "adapter>transcripts": return [[a.x, cy(a) + 10], [left, cy(a) + 10], [left, cy(b) - 6], [b.x - 2, cy(b) - 6]];
      case "provision>transcripts": return [[a.x + a.w, cy(a) + 10], [right, cy(a) + 10], [right, cy(b) - 6], [b.x + b.w + 2, cy(b) - 6]];
      case "transcripts>grading": return down(cx(b));
      case "transcripts>results": return down(cx(b));
      case "results>ui": return down(cx(a, 0.7));
      case "transcripts>ui": return [[a.x, cy(a) + 8], [left, cy(a) + 8], [left, cy(b)], [b.x - 2, cy(b)]];
    }
  }
  return across();
}

// The label, and for a label turned onto its line the stretch of the line it covers
// (segment index and the y range), where the line is broken.
function edgeLabel(pts: Pt[], s: string, color: string | undefined, narrow: boolean, W: number): { svg: string; cut?: [number, number, number] } {
  // The longest segment carries the label.
  let best = 0, len = -1;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    if (l > len) { len = l; best = i; }
  }
  const [p, q] = [pts[best], pts[best + 1]];
  const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
  const a: Record<string, string | number> = { "font-size": TYPE.small, class: color ? "fig-t-halo" : "fig-t-muted fig-t-halo" };
  if (color) a.fill = color;
  // On a phone three arrows run down the side gutters, too narrow for a level label: the
  // label is turned along the line and set in it, the line broken where the label is.
  // Turned -90° on the left, the glyphs lie left of the baseline; turned 90° on the right,
  // they lie right of it; the baseline is set so the glyphs centre on the line.
  if (narrow && (p[0] < 10 || p[0] > W - 10)) {
    const h = measure(s, TYPE.small);
    if (len < h + 16) return { svg: "" };
    const leftSide = p[0] < W / 2;
    const bx = leftSide ? p[0] + 4 : p[0] - 4;
    return {
      svg: text(bx, my, s, { ...a, "text-anchor": "middle", transform: `rotate(${leftSide ? -90 : 90} ${bx} ${my})` }),
      cut: [best, my - h / 2 - 4, my + h / 2 + 4],
    };
  }
  if (Math.abs(q[1] - p[1]) < 1) return { svg: text(mx, my - 5, s, { ...a, "text-anchor": "middle" }) };
  return { svg: text(mx + 5, my + 4, s, { ...a, "text-anchor": "start" }) };
}

// A framed list, left-aligned: a title, then items with a hanging bullet.
function listBox(x: number, y: number, w: number, title: string, items: string[], measureOnly = false): { svg: string; h: number } {
  const out: string[] = [];
  let yy = y + 20;
  if (!measureOnly) out.push(text(x + 10, yy - 4, title, { "font-size": TYPE.label, class: "fig-t-strong" }));
  yy += 4;
  for (const it of items) {
    const lines = wrap(it, w - 30, TYPE.body);
    lines.forEach((ln, i) => {
      yy += 16;
      if (measureOnly) return;
      if (i === 0) out.push(text(x + 12, yy - 4, "·", { "font-size": TYPE.body, class: "fig-t-muted" }));
      out.push(text(x + 20, yy - 4, ln, { "font-size": TYPE.body, class: "fig-t-muted" }));
    });
  }
  const h = yy - y + 10;
  return { svg: out.join(""), h };
}

function panel(T: Texts, p: P, W: number, narrow: boolean, y0: number): { svg: string; h: number } {
  const c = T.comp[p.comp];
  const out: string[] = [];
  out.push(text(1, y0 + 14, c.name, { "font-size": TYPE.title, class: "fig-t-strong" }));
  const extra: string[] = [];
  if (p.comp === "sut") extra.push(T.sutNote);
  if (p.project !== "general") {
    const d = T.proj[p.project].diff[p.comp];
    extra.push(d ?? tpl(T.same, { proj: T.proj[p.project].name }));
  }
  let y = y0 + 22;
  y += 15;
  out.push(text(1, y - 4, T.hint, { "font-size": TYPE.small, class: "fig-t-muted" }));
  for (const e of extra) {
    for (const ln of wrap(e, W - 4, TYPE.body)) {
      y += 17;
      out.push(text(1, y - 4, ln, { "font-size": TYPE.body, fill: R.mark }));
    }
  }
  y += 8;
  const cols: [string, string[]][] = [[T.ins, c.ins], [T.outs, c.outs], [T.vers, c.vers]];
  const gap = 10;
  const n = narrow ? 1 : 3;
  const bw = (W - 2 - (n - 1) * gap) / n;
  if (narrow) {
    for (const [title, items] of cols) {
      const lb = listBox(1, y, bw, title, items);
      out.push(el("rect", { x: 1, y, width: bw, height: lb.h, rx: 7, fill: "none", stroke: R.mark, "stroke-width": 1.1 }), lb.svg);
      y += lb.h + 8;
    }
    y -= 8;
  } else {
    const h = Math.max(...cols.map(([t, it]) => listBox(0, 0, bw, t, it, true).h));
    cols.forEach(([title, items], i) => {
      const x = 1 + i * (bw + gap);
      out.push(el("rect", { x, y, width: bw, height: h, rx: 7, fill: "none", stroke: R.mark, "stroke-width": 1.1 }), listBox(x, y, bw, title, items).svg);
    });
    y += h;
  }
  return { svg: out.join(""), h: y - y0 + 2 };
}

function describe(st: State<P>, lang: Lang): string {
  const T = TEXTS[lang];
  const c = T.comp[st.p.comp];
  const join = (xs: string[]) => xs.join(lang === "zh" ? "；" : "; ");
  let s = tpl(T.describe, { name: c.name, ins: join(c.ins), outs: join(c.outs), vers: join(c.vers) });
  if (st.p.project !== "general") {
    const d = T.proj[st.p.project].diff;
    s += " " + tpl(T.describeProj, { proj: T.proj[st.p.project].name, list: join(Object.values(d) as string[]) });
  }
  return s;
}

function render(st: State<P>, lang: Lang): string {
  const T = TEXTS[lang];
  const W = st.w;
  const narrow = W < 560;
  const { rect, height } = layout(W, T, st.p.project, narrow);
  const sel = st.p.comp;
  const mk = `${st.uid}-a`, mkSel = `${st.uid}-am`;
  const defs = el("defs", {}, arrowMarker(mk, C.ink3), arrowMarker(mkSel, R.mark));
  const edges: string[] = [], elabels: string[] = [];
  // Edges not touching the selection first, then the selected ones on top.
  const ordered = [...EDGES].sort((a, b) => Number(a.from === sel || a.to === sel) - Number(b.from === sel || b.to === sel));
  for (const e of ordered) {
    const on = e.from === sel || e.to === sel;
    const pts = route(e, rect, W, narrow);
    const color = on ? R.mark : C.ink3;
    const lab = edgeLabel(pts, T.edge[e.k], on ? R.mark : undefined, narrow, W);
    if (lab.svg) elabels.push(lab.svg);
    const path = (ps: Pt[], start: boolean, end: boolean) => el("path", {
      d: "M" + ps.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L"), fill: "none", stroke: color,
      "stroke-width": on ? 1.8 : 1.2, "stroke-dasharray": e.dashed ? "5 4" : undefined, "stroke-linejoin": "round",
      "marker-end": end ? `url(#${on ? mkSel : mk})` : undefined, "marker-start": start && e.both ? `url(#${on ? mkSel : mk})` : undefined,
    });
    if (!lab.cut) edges.push(path(pts, true, true));
    else {
      // The line in two pieces, around the label set in it.
      const [i, ya, yb] = lab.cut, x = pts[i][0], down = pts[i + 1][1] > pts[i][1];
      edges.push(path([...pts.slice(0, i + 1), [x, down ? ya : yb]], true, false), path([[x, down ? yb : ya], ...pts.slice(i + 1)], false, true));
    }
  }
  const boxes: string[] = [];
  for (const c of COMPS) {
    const q = rect.get(c)!;
    const r = ROLE[c];
    const on = c === sel;
    boxes.push(g({ "data-fig-set": `comp=${c}` },
      box(q.x, q.y, q.w, q.h, q.set, { stroke: on ? R.mark : r.stroke, fill: r.fill ?? C.paper, sw: on ? 2.4 : r.sw, valign: "middle" })));
  }
  const pan = panel(T, st.p, W, narrow, height + 12);
  return svg(W, Math.ceil(height + 12 + pan.h), describe(st, lang), defs, g({}, ...edges), g({}, ...boxes), g({}, ...elabels), pan.svg);
}

export default defineFigure({
  name: "c21-architecture",
  title: { en: labels.en.title, zh: labels.zh.title },
  labels,
  params,
  snapshots: {
    sched: (p) => ({ ...p, comp: "sched" }),
    robot: (p) => ({ ...p, comp: "provision", project: "robot" }),
    operations: (p) => ({ ...p, comp: "sched", project: "operations" }),
    grading: (p) => ({ ...p, comp: "grading", project: "research" }),
    coding: (p) => ({ ...p, comp: "provision", project: "coding" }),
    travel: (p) => ({ ...p, comp: "transcripts", project: "travel" }),
    robotSched: (p) => ({ ...p, comp: "sched", project: "robot" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
