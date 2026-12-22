// What an agent evaluation measures: the system under test (a model inside an agent
// harness, with its tools and a budget) acting in an environment that is not part of
// it, and a grader that reads what the trial left behind. The task comes in from the
// left, on the harness's row; actions go out to the environment and observations come
// back; the transcript and the final state go to the grader; the score comes out.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    task: "任务", taskNote: "输入与\u200b成功标准",
    model: "模型", modelNote: "版本与\u200b推理设置",
    harness: "agent harness", harnessNote: "提示、工具调用\u200b循环、上下文管理",
    tools: "工具", toolsNote: "命令行、浏览器、接口",
    budget: "预算", budgetNote: "token、时间、步数上限",
    env: "环境", envNote: "沙箱、数据、模拟用户",
    grader: "评分器", graderNote: "代码、评审模型或人",
    score: "分数",
    sut: "被测系统",
    act: "动作\n观察", transcript: "轨迹", state: "终态",
    describe: "被测系统由模型、agent harness、工具和预算组成，在环境中执行任务；评分器读取轨迹和环境的终态，给出分数。环境不属于被测系统。",
  },
  en: {
    task: "Task", taskNote: "input and success criteria",
    model: "Model", modelNote: "version and reasoning settings",
    harness: "Agent harness", harnessNote: "prompts, tool loop, context management",
    tools: "Tools", toolsNote: "shell, browser, APIs",
    budget: "Budget", budgetNote: "tokens, time, step limits",
    env: "Environment", envNote: "sandbox, data, simulated users",
    grader: "Grader", graderNote: "code, judge model, or a person",
    score: "Score",
    sut: "System under test",
    act: "actions\nobservations", transcript: "transcript", state: "final state",
    describe: "The system under test, a model with an agent harness, tools and a budget, carries out a task in an environment; a grader reads the transcript and the environment's final state and gives a score. The environment is not part of the system under test.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "task", lines: n(L.task, L.taskNote), role: "data" },
      { id: "model", lines: n(L.model, L.modelNote), role: "sut" },
      { id: "harness", lines: n(L.harness, L.harnessNote), role: "sut" },
      { id: "tools", lines: n(L.tools, L.toolsNote), role: "sut" },
      { id: "budget", lines: n(L.budget, L.budgetNote), role: "sut" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "score", lines: [{ s: L.score, kind: "name" }], role: "data" },
    ],
    edges: [
      { from: "task", to: "harness" },
      { from: "model", to: "harness", both: true },
      { from: "harness", to: "tools" },
      { from: "tools", to: "env", label: L.act, color: R.env, both: true },
      { from: "env", to: "grader", label: L.state, color: R.grader },
      { from: "harness", to: "grader", label: L.transcript, color: R.grader },
      { from: "grader", to: "score" },
    ],
    groups: [{ label: L.sut, ids: ["model", "harness", "tools", "budget"], role: "sut" }],
    // The task enters on the harness's row; the grader spans the columns under the
    // harness and the environment, so the transcript and the final state both drop
    // straight into it. The gap between the tools and the environment is wide enough
    // for the label 动作 to stand clear of the group's frame.
    minWide: 600,
    wide: {
      cols: 4, colGap: 60, rowGap: 40,
      place: { model: [1, 0], budget: [2, 0], task: [0, 1], harness: [1, 1], tools: [2, 1], env: [3, 1], score: [0, 2], grader: [1, 2, 3] },
    },
    // Three columns: the environment gets a row of its own below the frame, so the
    // arrow out of the tools and its label pass the frame before they reach it.
    narrow: {
      cols: 3, rowGap: 44,
      place: { model: [1, 0], budget: [2, 0], task: [0, 1], harness: [1, 1], tools: [2, 1], env: [2, 2], score: [0, 3], grader: [1, 3, 2] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c01-system",
  title: { en: "What an agent evaluation measures", zh: "agent 评估测量的对象" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
