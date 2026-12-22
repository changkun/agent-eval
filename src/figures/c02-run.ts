// One evaluation run, as the infrastructure that carries it out: a task set read by an
// evaluation harness, which for every task and every trial starts a fresh environment
// and hands the task to the system under test; the system acts in the environment;
// when the trial ends a grader reads the final state and the transcript, which the
// harness records; the log store keeps the transcript, the score and the usage of
// every trial; a person reads the transcripts from there. Chapter 1's figure (c01-system) shows the inside of the system
// under test; this one shows what surrounds it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    tasks: "任务集", tasksNote: "每个任务：输入、​初始文件、检查脚本",
    harness: "评估 harness", harnessNote: "20 × 3 次试验；​限额、并发、重试",
    sut: "被测系统", sutNote: "模型、agent harness、​工具、预算",
    env: "环境", envNote: "每次试验一个​新的沙箱",
    grader: "评分器", graderNote: "试验结束后​运行检查脚本",
    log: "日志存储", logNote: "每次试验的轨迹、​分数、用量",
    human: "人工抽查", humanNote: "读轨迹，​核对分数",
    input: "任务输入", fresh: "新建沙箱", act: "动作 观察",
    state: "终态", transcript: "轨迹", score: "分数", read: "抽查",
    describe: "评估 harness 读取任务集，对 20 个任务各做 3 次试验。每次试验新建一个沙箱作为环境，把任务输入交给被测系统；被测系统在环境中行动。试验结束后，评分器读取环境的终态和评估 harness 记下的轨迹，给出分数。日志存储保存每次试验的轨迹、分数和用量，人从那里抽查轨迹、核对分数。",
  },
  en: {
    tasks: "Task set", tasksNote: "each task: input, initial files, check script",
    harness: "Evaluation harness", harnessNote: "20 tasks × 3 trials; limits, concurrency, retries",
    sut: "System under test", sutNote: "model, agent harness, tools, budget",
    env: "Environment", envNote: "a fresh sandbox for every trial",
    grader: "Grader", graderNote: "runs the check script after the trial",
    log: "Log store", logNote: "transcript, score, and usage of every trial",
    human: "Manual spot checks", humanNote: "reads transcripts, checks scores",
    input: "task input", fresh: "fresh sandbox", act: "act, observe",
    state: "final state", transcript: "transcript", score: "score", read: "samples",
    describe: "The evaluation harness reads the task set and runs 3 trials of each of 20 tasks. For every trial it starts a fresh sandbox as the environment and gives the task's input to the system under test, which acts in the environment. When the trial ends, a grader reads the environment's final state and the transcript the evaluation harness recorded, and gives a score. The log store keeps every trial's transcript, score, and usage, and a person reads a sample of transcripts there and checks the scores.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "tasks", lines: n(L.tasks, L.tasksNote), role: "data" },
      { id: "harness", lines: n(L.harness, L.harnessNote), role: "plain" },
      { id: "sut", lines: n(L.sut, L.sutNote), role: "sut" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "log", lines: n(L.log, L.logNote), role: "data" },
      { id: "human", lines: n(L.human, L.humanNote), role: "human" },
    ],
    edges: [
      { from: "tasks", to: "harness" },
      { from: "harness", to: "sut", label: L.input },
      // Over the top on the wide layout, so the arrow does not cross the system under
      // test; on a phone the environment sits below the harness and the arrow turns once.
      { from: "harness", to: "env", label: L.fresh, color: R.env, route: narrow ? "auto" : "above" },
      { from: "sut", to: "env", label: L.act, color: R.env, both: true },
      { from: "env", to: "grader", label: L.state, color: R.grader },
      // The transcript comes from the harness, which records every call and every
      // command, not from the system under test reporting on itself. On a phone the
      // line would cross the system under test; the caption says it there.
      ...(narrow ? [] : [{ from: "harness", to: "grader", label: L.transcript, color: R.grader }]),
      { from: "grader", to: "log", label: L.score },
      // On a phone the log store sits under the grader and a line from the harness
      // would cross two boxes; the log box itself says it keeps the transcripts. On the
      // wide layout the line carries no label: it shares its start with the transcript's
      // arrow to the grader, whose label would collide with it.
      ...(narrow ? [] : [{ from: "harness", to: "log" }]),
      { from: "log", to: "human", label: L.read, color: R.human },
    ],
    minWide: 640,
    // Two rows: what runs a trial above, what happens after it below. The harness
    // sits over the log store it writes to; the grader spans the columns of the system
    // under test and the environment, so the transcript and the final state drop
    // straight into it.
    wide: {
      cols: 4, colGap: 74, rowGap: 56,
      place: { tasks: [0, 0], harness: [1, 0], sut: [2, 0], env: [3, 0], human: [0, 1], log: [1, 1], grader: [2, 1, 2] },
    },
    narrow: {
      cols: 2, colGap: 66, rowGap: 40,
      place: { tasks: [0, 0], harness: [1, 0], env: [0, 1], sut: [1, 1], grader: [0, 2, 2], human: [0, 3], log: [1, 3] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c02-run",
  title: { en: "One evaluation run", zh: "一次评估运行" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < 640), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
