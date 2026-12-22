// The execution layer of an evaluation system: what runs between "these trials are to be
// run" and "each trial has an ending, a transcript and a bill". A scheduler hands trials
// to a pool of workers, one trial per worker at a time; each trial gets a sandbox of its
// own, and the agent harness inside the worker sends tool calls into it. Model calls go
// out through a gateway that keeps the number of calls within the provider's rate limits
// and retries rate-limited calls with backoff, recording every retry. A budget meter adds
// up each trial's tokens, cost and wall-clock time; when a trial reaches its cap the scheduler
// stops it. Every attempt of every trial is written to the result store with its ending,
// so a rerun never overwrites the first attempt. A checkpoint store keeps the state of
// long trials. The project toggle swaps what the sandbox is: a container for the coding
// and travel projects, a simulated business advanced day by day for the operations project
// (where the checkpoint store matters most), a simulator cluster for the robot, whose
// policies that pass in simulation go on to a queue of real robots with an emergency stop,
// a person on watch, a scene reset and a log of hardware wear. For the research project
// the sandbox runs code and GPU experiments behind a network allowlist, the meter also
// counts GPU hours against each task's compute budget, and the checkpoint store keeps the
// experiments' intermediate results. The parts follow the chapter's text; the diagram
// carries no measured numbers.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Project = "coding" | "operations" | "research" | "robot";

// Names that depend on the project, kept apart from the label strings.
const words = {
  zh: {
    pname: { coding: "编码与旅行", operations: "长期经营", research: "开放式研究", robot: "机器人" } as Record<Project, string>,
    boxShort: { coding: "沙箱", operations: "模拟生意", research: "研究沙箱", robot: "仿真场景" } as Record<Project, string>,
  },
  en: {
    pname: { coding: "coding and travel", operations: "long-running business", research: "open-ended research", robot: "robot" } as Record<Project, string>,
    boxShort: { coding: "sandbox", operations: "simulated business", research: "research sandbox", robot: "simulated scene" } as Record<Project, string>,
  },
};

const labels = {
  zh: {
    sched: "调度器", schedNote: "按交错的顺序派发试验；分开基础设施错误与 agent 的失败，决定哪些重做",
    meter: "预算计量", meterNote: "每次试验的 token、花费与墙钟时间，到上限就停",
    meterResearch: "预算计量", meterResearchNote: "每次试验的 token 与墙钟时间，另记 GPU 小时；算力用完即停",
    store: "结果存储", storeNote: "终态、轨迹与执行日志；每次尝试一条记录，重做不覆盖",
    storeRobot: "结果存储", storeRobotNote: "终态、轨迹、执行日志与视频；每次尝试一条记录",
    workers: "工作进程池", workersNote: "W 个并发，每个一次只跑一次试验；agent harness 在这里，在沙箱之外",
    sandbox: "沙箱，每次试验一个", sandboxNote: "容器、gVisor、微虚拟机或完整虚拟机",
    sandboxOps: "模拟的生意，每次试验一个", sandboxOpsNote: "按模拟日推进，状态和随机数都能存下",
    sim: "仿真器集群", simNote: "GPU 渲染与物理，固定种子；每次试验一个场景",
    sandboxResearch: "研究沙箱，每次试验一个", sandboxResearchNote: "执行代码，在 GPU 上跑实验；网络只放行检索接口与数据源",
    gateway: "模型网关", gatewayNote: "把并发控制在供应商的限额之内，限流时退避重试，记下每次重试",
    model: "模型接口", modelNote: "供应商的 API，按每分钟的请求数和 token 数限流",
    ckpt: "检查点存储", ckptNote: "长时程试验的状态与沙箱快照，中断后从最近一个续跑",
    ckptResearch: "实验检查点", ckptResearchNote: "agent 的状态与实验的中间结果，中断后不必重跑几个小时的计算",
    real: "真机队列", realNote: "急停、人工值守、场景复位，记下硬件磨损",
    dispatch: "派发试验", usage: "用量与用时", stop: "到上限\n即停", record: "每次尝试\n一条记录",
    tool: "工具调用", call: "模型调用", limit: "限额内的请求", snap: "状态与快照", pass: "仿真中筛过的策略",
    describe: "执行层（{p}）：调度器把试验派给工作进程池，每次试验在自己的{box}里执行工具调用；模型调用经过模型网关，按供应商的限额控制并发、限流时退避重试；预算计量累计每次试验的 token、花费与墙钟时间，到上限时由调度器停止；每次尝试的结束方式和轨迹写进结果存储，重做不覆盖。{extra}",
    extraCoding: "长时程试验的状态存在检查点存储里。",
    extraOps: "长期经营的一次试验要几个小时，检查点存储保存模拟的生意和 agent 的状态，中断后从最近的检查点续跑。",
    extraRobot: "仿真中筛过的策略进入真机队列，真机试验有急停、人工值守和场景复位，并记下硬件磨损。",
    extraResearch: "开放式研究的沙箱要执行代码、在 GPU 上跑实验，网络只放行检索接口与数据源；预算计量另记 GPU 小时，算力用完即是限额结束；实验的中间结果存进检查点。",
  },
  en: {
    sched: "Scheduler", schedNote: "dispatches trials in interleaved order; separates infrastructure errors from the agent's failures and decides what is rerun",
    meter: "Budget meter", meterNote: "each trial's tokens, cost and wall-clock time; stops it at the cap",
    meterResearch: "Budget meter", meterResearchNote: "each trial's tokens, GPU hours and wall-clock time; stops it when the compute runs out",
    store: "Result store", storeNote: "outcomes, transcripts and execution logs; one record per attempt, a rerun overwrites nothing",
    storeRobot: "Result store", storeRobotNote: "outcomes, transcripts, execution logs and video; one record per attempt",
    workers: "Worker pool", workersNote: "W in parallel, each running one trial at a time; the agent harness runs here, outside the sandbox",
    sandbox: "Sandbox, one per trial", sandboxNote: "container, gVisor, microVM or full VM",
    sandboxOps: "Simulated business, one per trial", sandboxOpsNote: "advanced one simulated day at a time; its state and random numbers can be saved",
    sim: "Simulator cluster", simNote: "GPU rendering and physics, fixed seeds; one scene per trial",
    sandboxResearch: "Research sandbox, one per trial", sandboxResearchNote: "runs code and GPU experiments; the network admits only the search API and data sources",
    gateway: "Model gateway", gatewayNote: "keeps concurrency within the provider's limits, retries rate-limited calls with backoff and records every retry",
    model: "Model API", modelNote: "the provider's API, limited in requests and tokens per minute",
    ckpt: "Checkpoint store", ckptNote: "state and sandbox snapshots of long trials; an interrupted trial resumes from the latest",
    ckptResearch: "Experiment checkpoints", ckptResearchNote: "the agent's state and the experiments' intermediate results, so an interruption does not cost hours of compute",
    real: "Real-robot queue", realNote: "emergency stop, a person on watch, scene reset; hardware wear logged",
    dispatch: "dispatch", usage: "usage and time", stop: "stop at\nthe cap", record: "one record\nper attempt",
    tool: "tool calls", call: "model calls", limit: "requests within limits", snap: "state and snapshots", pass: "policies that passed in simulation",
    describe: "The execution layer ({p}): the scheduler hands trials to a worker pool, and each trial runs its tool calls in its own {box}; model calls go through a gateway that keeps concurrency within the provider's limits and retries rate-limited calls with backoff; a budget meter adds up each trial's tokens, cost and wall-clock time, and the scheduler stops a trial at its cap; each attempt's ending and transcript go to the result store, and a rerun overwrites nothing. {extra}",
    extraCoding: "The state of long trials is kept in a checkpoint store.",
    extraOps: "A trial of the long-running business project takes hours, so the checkpoint store keeps the simulated business and the agent's state, and an interrupted trial resumes from the latest checkpoint.",
    extraRobot: "Policies that pass in simulation go to a queue of real robots, with an emergency stop, a person on watch and a scene reset, and hardware wear is logged.",
    extraResearch: "The research sandbox runs code and GPU experiments behind a network that admits only the search API and data sources; the budget meter also counts GPU hours, and running out of compute is an ending at the limit; the experiments' intermediate results go to checkpoints.",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding and travel", zh: "编码与旅行" } },
      { value: "operations", label: { en: "Business", zh: "长期经营" } },
      { value: "research", label: { en: "Research", zh: "开放式研究" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { project: string };

const projectOf = (p: P): Project => (p.project === "operations" || p.project === "research" || p.project === "robot" ? p.project : "coding");

// Wide: three columns. The scheduler, the meter and the store sit above the worker pool;
// under it, the sandbox (with the checkpoint store or the real robots below it), the
// gateway and the model API. Narrow: two columns, the store last across both.
function spec(st: State<P>, lang: Lang): Spec {
  const L = labels[lang], pr = projectOf(st.p);
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  const robot = pr === "robot", research = pr === "research";
  const box = robot ? n(L.sim, L.simNote) : pr === "operations" ? n(L.sandboxOps, L.sandboxOpsNote) : research ? n(L.sandboxResearch, L.sandboxResearchNote) : n(L.sandbox, L.sandboxNote);
  const narrow = st.w < 560;
  const nodes: Spec["nodes"] = [
    { id: "sched", lines: n(L.sched, L.schedNote), role: "plain" },
    { id: "meter", lines: research ? n(L.meterResearch, L.meterResearchNote) : n(L.meter, L.meterNote), role: "sut" },
    { id: "store", lines: robot ? n(L.storeRobot, L.storeRobotNote) : n(L.store, L.storeNote), role: "data" },
    { id: "workers", lines: n(L.workers, L.workersNote), role: "plain" },
    { id: "box", lines: box, role: "env" },
    { id: "gateway", lines: n(L.gateway, L.gatewayNote), role: "plain" },
    { id: "model", lines: n(L.model, L.modelNote), role: "sut" },
    robot
      ? { id: "below", lines: n(L.real, L.realNote), role: "human" }
      : research
        ? { id: "below", lines: n(L.ckptResearch, L.ckptResearchNote), role: "data" }
        : { id: "below", lines: n(L.ckpt, L.ckptNote), role: pr === "operations" ? "emph" : "data" },
  ];
  const edges: Edge[] = [
    { from: "meter", to: "sched", label: narrow ? undefined : L.stop, color: R.sut },
    { from: "sched", to: "workers", label: L.dispatch },
    { from: "workers", to: "meter", label: L.usage, color: R.sut },
    { from: "workers", to: "box", label: L.tool, color: R.env, both: true },
    { from: "workers", to: "gateway", label: L.call, both: true },
    { from: "gateway", to: "model", label: narrow ? L.limit : undefined, both: true },
    { from: "box", to: "below", label: robot ? L.pass : L.snap, color: robot ? R.human : undefined },
  ];
  // The store's arrow runs straight up from the pool in the wide layout; on a phone the
  // store sits last, across both columns, and the arrow would run down the gutter between
  // the boxes, so it is left out there (the store's own text says what goes in). The
  // arrows between boxes side by side carry no label where the gap is too narrow for one:
  // the meter's and the gateway's own text say what they do.
  if (!narrow) edges.push({ from: "workers", to: "store", label: L.record });
  return {
    nodes,
    edges,
    minWide: 560,
    wide: {
      cols: 3, colGap: 56, rowGap: 50,
      place: { sched: [0, 0], meter: [1, 0], store: [2, 0], workers: [0, 1, 3], box: [0, 2], gateway: [1, 2], model: [2, 2], below: [0, 3] },
    },
    narrow: {
      cols: 2, colGap: 20, rowGap: 50,
      place: { sched: [0, 0], meter: [1, 0], workers: [0, 1, 2], box: [0, 2], gateway: [1, 2], below: [0, 3], model: [1, 3], store: [0, 4, 2] },
    },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], Wd = words[lang], pr = projectOf(st.p);
  const box = Wd.boxShort[pr];
  const extra = pr === "robot" ? L.extraRobot : pr === "operations" ? L.extraOps : pr === "research" ? L.extraResearch : L.extraCoding;
  return tpl(L.describe, { p: Wd.pname[pr], box, extra });
}

export default defineFigure({
  name: "c22-layer",
  title: { en: "The execution layer", zh: "执行层的部件" },
  labels,
  params,
  snapshots: {
    operations: (p) => ({ ...p, project: "operations" }),
    research: (p) => ({ ...p, project: "research" }),
    robot: (p) => ({ ...p, project: "robot" }),
  },
  render: (st, lang) => diagram(st as State<P>, spec(st as State<P>, lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
