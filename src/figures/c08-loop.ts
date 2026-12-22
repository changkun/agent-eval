// The loop of an evaluation with a simulated user. The task hands the simulated user
// its own part of the specification, the scenario instructions (goal, what it knows, hidden information, when it may
// disclose what, when it ends the conversation); the user and the agent talk; both may
// act on a shared environment (the user's side only in a dual-control setup, dashed);
// the grader reads the final state and the transcript. People enter twice: a sample of
// transcripts is read for the simulated user's own errors, and a small set of real
// sessions on the same tasks calibrates the simulated user.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    brief: "情景说明", briefNote: "目标、已知信息、隐藏信息、披露策略、行为、终止条件",
    user: "模拟用户", userNote: "一个语言模型按情景说明扮演顾客",
    people: "真人样本", peopleNote: "一小批真人做同样的任务",
    agent: "被测系统", agentNote: "模型、harness、工具、预算",
    env: "共享环境", envNote: "订单与库存；双控时还有用户一侧的设备",
    grader: "评分器", graderNote: "检查终态，读轨迹",
    review: "人工抽查", reviewNote: "抽样读轨迹，标出模拟用户的错误",
    onlyUser: "只给\n模拟用户",
    talk: "对话", agentTools: "agent\n的工具", userTools: "用户的工具\n（双控）",
    state: "终态", transcript: "轨迹", sample: "抽样", calibrate: "比较",
    describe: "一个带模拟用户的评估回路：情景说明只交给模拟用户；模拟用户与被测系统对话，双方都可以在共享环境上动手（双控时）；评分器读终态和轨迹；人工抽查读一部分轨迹，标出模拟用户自己的错误；真人样本在同样的任务上与模拟用户比较。",
  },
  en: {
    brief: "Scenario instructions", briefNote: "goal, known facts, hidden information, disclosure policy, behaviour, stop condition",
    user: "Simulated user", userNote: "a language model playing the customer from the instructions",
    people: "Real people", peopleNote: "a small set doing the same tasks",
    agent: "System under test", agentNote: "model, harness, tools, budget",
    env: "Shared environment", envNote: "orders and inventory; under dual control also the user's device",
    grader: "Grader", graderNote: "checks the final state, reads the transcript",
    review: "Sampled human review", reviewNote: "reads a sample of transcripts and marks the simulated user's errors",
    onlyUser: "to the\nsimulated\nuser only",
    talk: "conversation", agentTools: "agent's\ntools", userTools: "user's tools\n(dual control)",
    state: "final state", transcript: "transcript", sample: "sample", calibrate: "compare",
    describe: "An evaluation loop with a simulated user: the scenario instructions go to the simulated user only; the simulated user talks with the system under test, and both may act on a shared environment (under dual control); the grader reads the final state and the transcript; a sampled human review reads some transcripts and marks the simulated user's own errors; real people doing the same tasks are compared with the simulated user.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "brief", lines: n(L.brief, L.briefNote), role: "data" },
      { id: "user", lines: n(L.user, L.userNote), role: "env" },
      { id: "people", lines: n(L.people, L.peopleNote), role: "human" },
      { id: "agent", lines: n(L.agent, L.agentNote), role: "sut" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "review", lines: n(L.review, L.reviewNote), role: "human" },
    ],
    edges: [
      { from: "brief", to: "user", label: L.onlyUser },
      { from: "people", to: "user", label: L.calibrate, color: R.human, dashed: true },
      { from: "user", to: "agent", label: L.talk, both: true },
      { from: "user", to: "env", label: L.userTools, color: R.env, dashed: true },
      { from: "agent", to: "env", label: L.agentTools, color: R.env, both: true },
      { from: "agent", to: "grader", label: L.transcript, color: R.grader },
      { from: "env", to: "grader", label: L.state, color: R.grader },
      { from: "grader", to: "review", label: L.sample, color: R.human },
    ],
    // The simulated user spans the columns of the agent and the environment, so the
    // conversation and the user's own tools drop straight down into each of them. The
    // brief and the real people sit on either side of it, the review beside the grader.
    minWide: 640,
    wide: {
      cols: 4, colGap: 64, rowGap: 52,
      place: { brief: [0, 0], user: [1, 0, 2], people: [3, 0], agent: [1, 1], env: [2, 1], grader: [1, 2, 2], review: [3, 2] },
    },
    narrow: {
      cols: 2, colGap: 40, rowGap: 52,
      place: { brief: [0, 0], people: [1, 0], user: [0, 1, 2], agent: [0, 2], env: [1, 2], grader: [0, 3, 2], review: [0, 4, 2] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c08-loop",
  title: { en: "An evaluation loop with a simulated user", zh: "带模拟用户的评估回路" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
