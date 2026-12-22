// Where the variation of one trial's score comes from, drawn along the path of a trial:
// a task drawn from a domain, the system under test, the environment it acts in, the
// grader, the score. Each box says which of the three kinds of source it holds: random
// error that changes when the measurement is repeated (task sampling, the trial's own
// randomness, seeds, simulated roles, physical initial conditions, the grader's repeat
// scores and severity), drift over time (updates of the model's serving stack under the
// same model name, external services and data), and conditions that are fixed and
// reported (the system's configuration; the container's CPU, memory and time limits,
// written in the environment's box).
// Infrastructure errors are kept apart: fixed and rerun, not counted as the agent's
// failures. The dashed group is one trial, repeated k times in each system × task cell:
// tasks are crossed with systems, trials nested within the cells. A choice shows the five projects'
// instances of each source.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

type Proj = "coding" | "travel" | "operations" | "research" | "robot";

const labels = {
  zh: {
    task: "任务", taskKind: "随机：抽样而来，与系统交叉",
    sut: "被测系统", sutKind: "固定并报告：快照、harness、工具、预算", sutRand: "随机：每次试验的走法不同",
    env: "环境", envKind: "随机：种子、模拟角色、初始条件", envLimits: "固定并报告：CPU、内存与时间限额", envInfra: "基础设施错误：修好重做",
    grader: "评分器", graderKind: "随机：重复评分、专家的宽严",
    score: "一次试验的分数",
    service: "模型服务方", serviceKind: "漂移：同一个模型名，服务栈在变",
    external: "外部服务与数据", externalKind: "漂移：网页、接口、价格在变",
    trial: "一次试验，每格重复 k 次", trialShort: "一次试验",
    coding_task: "这里：60 个仓库问题", coding_env: "这里：容器，4.6% 的试验记在 infra_error 下", coding_grader: "这里：单元测试，重跑结果相同",
    travel_task: "这里：60 个客服任务", travel_env: "这里：模拟用户 U1 与 U2；种子在系统之间共用", travel_grader: "这里：评审模型评两次，11.4% 的试验两次不一致",
    operations_task: "这里：20 个经营情景", operations_env: "这里：一年的需求冲击，种子在系统之间共用", operations_grader: "这里：期末资金，程序计算",
    research_task: "这里：20 个研究任务", research_env: "这里：每个任务的计算预算", research_grader: "这里：评审模型评两次；两位专家，与系统交叉",
    robot_task: "这里：30 个操作任务", robot_env: "这里：仿真种子共用，物理参数两种；真机上是初始位置、光照、电机温度", robot_grader: "这里：成功判定",
    describe: "一次试验从任务出发，经过被测系统、环境和评分器得到分数。任务抽样、试验、环境的种子与模拟角色、评分器是随机误差的来源；模型服务方和外部服务随时间漂移；被测系统的配置与资源限额是固定并报告的条件；基础设施错误单独记录，修好重做。{proj}",
  },
  en: {
    task: "Task", taskKind: "random: sampled, crossed with the systems",
    sut: "System under test", sutKind: "fixed and reported: snapshot, harness, tools, budget", sutRand: "random: each trial takes its own path",
    env: "Environment", envKind: "random: seeds, simulated roles, initial conditions", envLimits: "fixed and reported: CPU, memory, and time limits", envInfra: "infrastructure errors: redone after the fix",
    grader: "Grader", graderKind: "random: repeated grading, rater severity",
    score: "One trial's score",
    service: "Model provider", serviceKind: "drift: the serving stack changes under one model name",
    external: "External services and data", externalKind: "drift: web pages, APIs, and prices change",
    trial: "One trial, repeated k times per cell", trialShort: "One trial",
    coding_task: "here: 60 repository issues", coding_env: "here: containers; 4.6% of trials are recorded under infra_error", coding_grader: "here: unit tests, same result on a rerun",
    travel_task: "here: 60 customer-service tasks", travel_env: "here: simulated users U1 and U2; seeds shared by the systems", travel_grader: "here: a judge model grades twice; the two disagree on 11.4% of trials",
    operations_task: "here: 20 scenarios of the business", operations_env: "here: a year of demand shocks; seeds shared by the systems", operations_grader: "here: final funds, computed by code",
    research_task: "here: 20 research tasks", research_env: "here: each task's compute budget", research_grader: "here: a judge model grades twice; two experts, crossed with the systems",
    robot_task: "here: 30 manipulation tasks", robot_env: "here: shared simulator seeds, two sets of physical parameters; on a real robot, the initial positions, lighting, and motor temperature", robot_grader: "here: a success check",
    describe: "A trial starts from a task and passes through the system under test, the environment, and the grader to a score. Task sampling, the trial, the environment's seeds and simulated roles, and the grader are sources of random error; the model provider and external services drift over time; the system's configuration and the resource limits are fixed and reported; infrastructure errors are recorded separately and redone after the fix. {proj}",
  },
};

const params = {
  proj: {
    kind: "choice", label: { zh: "项目", en: "Project" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { zh: "编码", en: "Coding" } },
      { value: "travel", label: { zh: "旅行客服", en: "Travel" } },
      { value: "operations", label: { zh: "长期经营", en: "Long-running business" } },
      { value: "research", label: { zh: "科研", en: "Research" } },
      { value: "robot", label: { zh: "机器人", en: "Robot" } },
    ],
  },
} as const;

type P = { proj: Proj };

// On a phone the task arrow runs down through the middle of the group's top edge, so
// the group carries the short label there; the caption says the trial repeats k times.
function spec(p: P, lang: Lang, w: number): Spec {
  const L = labels[lang] as Record<string, string>;
  const here = (k: string) => ({ s: L[`${p.proj}_${k}`], kind: "note" as const });
  return {
    nodes: [
      { id: "task", lines: [{ s: L.task, kind: "name" }, { s: L.taskKind }, here("task")] },
      { id: "sut", lines: [{ s: L.sut, kind: "name" }, { s: L.sutKind }, { s: L.sutRand }], role: "sut" },
      { id: "env", lines: [{ s: L.env, kind: "name" }, { s: L.envKind }, { s: L.envLimits }, { s: L.envInfra }, here("env")], role: "env" },
      { id: "grader", lines: [{ s: L.grader, kind: "name" }, { s: L.graderKind }, here("grader")], role: "grader" },
      { id: "score", lines: [{ s: L.score, kind: "name" }], role: "emph" },
      { id: "service", lines: [{ s: L.service, kind: "name" }, { s: L.serviceKind }], role: "ghost" },
      { id: "external", lines: [{ s: L.external, kind: "name" }, { s: L.externalKind }], role: "ghost" },
    ],
    edges: [
      { from: "task", to: "sut" },
      { from: "sut", to: "env", both: true },
      { from: "env", to: "grader" },
      { from: "grader", to: "score" },
      { from: "service", to: "sut", dashed: true },
      { from: "external", to: "env", dashed: true },
    ],
    groups: [{ label: w < 700 ? L.trialShort : L.trial, ids: ["sut", "env", "grader"], dashed: true }],
    equalRows: false,
    minWide: 700,
    wide: {
      cols: 5, colGap: 30, rowGap: 46,
      place: { task: [0, 0], sut: [1, 0], env: [2, 0], grader: [3, 0], score: [4, 0], service: [1, 1], external: [2, 1] },
    },
    narrow: {
      cols: 2, rowGap: 34,
      place: { task: [0, 0, 2], sut: [0, 1], service: [1, 1], env: [0, 2], external: [1, 2], grader: [0, 3], score: [0, 4, 2] },
    },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<string, string>;
  const proj = [L[`${st.p.proj}_task`], L[`${st.p.proj}_env`], L[`${st.p.proj}_grader`]].join(lang === "zh" ? "；" : "; ");
  return tpl(L.describe, { proj: proj + (lang === "zh" ? "。" : ".") });
}

export default defineFigure({
  name: "c16-facets",
  title: { en: "Three kinds of source along one trial", zh: "一次试验上的三类来源" },
  labels,
  params,
  render: (st, lang) => diagram(st as State<P>, spec((st as State<P>).p, lang, st.w), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
