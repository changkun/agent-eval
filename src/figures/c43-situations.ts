// Three situations in which the system under test changes the evaluation, against the
// arrangement the earlier chapters assume (the evaluation is fixed first, the system
// does not change while it is measured). 1: an agent with memory or online updates
// changes between trials, so trial k+1 starts from a state trial k left behind. 2: an
// agent writes the evaluation (tasks, graders, audits) faster than people can read it, so
// people check a sample, and the audits need checking too. 3: one library of
// environments serves both training and evaluation, so a higher score may be ability or
// adaptation to that kind of environment. The first two situations stand side by side
// as columns (stacked on a phone); the third sits below them across the full width, the
// library on top feeding training and evaluation, which stand side by side, so every
// arrow stays inside its group's frame.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    g1: "① 被测系统在试验之间改变", g2: "② agent 写评估", g3: "③ 训练与评估同源",
    a1: "第 k 次试验", a1N: "agent 做完​一个任务，​把经验​写进记忆",
    b1: "记忆或权重", b1N: "被测系统的​一部分，​每次试验后​都可能​不同",
    c1: "第 k+1 次试验", c1N: "从改变了的​状态开始；​结论对​哪个状态​成立",
    a2: "写评估的 agent", a2N: "生成任务、​写评分器、​做审计",
    b2: "评估本身", b2N: "成千上万个​任务与检查，​生成得​比人核对​快得多",
    c2: "人工复核", c2N: "只看得完​其中一小部分；​审计本身​也要核对",
    a3: "环境库", a3N: "同一种格式、​同一批​生成器与​验证器",
    b3: "训练", b3N: "强化学习​在这些​环境上​抬高分数",
    c3: "评估", c3N: "分数升了：​是能力，​还是对这类​环境的适应",
    write: "写入", read: "读取", gen: "生成", check: "抽查", train: "训练后", forTrain: "训练用", forEval: "评估用",
    describe: "被测对象改变评估的三种情形。第一种，带记忆或在线更新的 agent 在试验之间改变：第 k 次试验把经验写进记忆，第 k+1 次试验从改变了的状态开始，结论对哪个状态成立要说清。第二种，agent 写评估：它生成任务、写评分器、做审计，生成得比人核对快得多，人工复核只看得完一小部分，审计本身也要核对。第三种，训练与评估同源：同一个环境库既用于强化学习训练，又用于评估，分数升高可能是能力，也可能是对这类环境的适应。",
  },
  en: {
    g1: "1 The system changes between trials", g2: "2 Agents write the evaluation", g3: "3 Training and evaluation share a source",
    a1: "Trial k", a1N: "the agent finishes a task and writes what it learned into memory",
    b1: "Memory or weights", b1N: "part of the system under test, possibly different after every trial",
    c1: "Trial k+1", c1N: "starts from the changed state; for which state does the conclusion hold?",
    a2: "Agent writing the evaluation", a2N: "generates tasks, writes graders, runs audits",
    b2: "The evaluation", b2N: "thousands of tasks and checks, produced far faster than people can check them",
    c2: "Human review", c2N: "reads only a small part; the audits need checking too",
    a3: "Environment library", a3N: "one format, one set of generators and verifiers",
    b3: "Training", b3N: "reinforcement learning raises the score on these environments",
    c3: "Evaluation", c3N: "the score went up: ability, or adaptation to this kind of environment?",
    write: "write", read: "read", gen: "generate", check: "spot check", train: "after training", forTrain: "for training", forEval: "for evaluation",
    describe: "Three situations in which the system under test changes the evaluation. First, an agent with memory or online updates changes between trials: trial k writes what it learned into memory and trial k+1 starts from the changed state, so a conclusion must say for which state it holds. Second, agents write the evaluation: they generate tasks, write graders, and run audits far faster than people can check them, while human review reads only a small part, and the audits themselves need checking. Third, training and evaluation share a source: one library of environments serves reinforcement learning and evaluation, so a higher score may be ability or adaptation to that kind of environment.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  return {
    nodes: [
      { id: "a1", lines: n(L.a1, L.a1N), role: "plain" },
      { id: "b1", lines: n(L.b1, L.b1N), role: "sut" },
      { id: "c1", lines: n(L.c1, L.c1N), role: "plain" },
      { id: "a2", lines: n(L.a2, L.a2N), role: "grader" },
      { id: "b2", lines: n(L.b2, L.b2N), role: "data" },
      { id: "c2", lines: n(L.c2, L.c2N), role: "human" },
      { id: "a3", lines: n(L.a3, L.a3N), role: "env" },
      { id: "b3", lines: n(L.b3, L.b3N), role: "plain" },
      { id: "c3", lines: n(L.c3, L.c3N), role: "grader" },
    ],
    edges: [
      { from: "a1", to: "b1", label: L.write },
      { from: "b1", to: "c1", label: L.read },
      { from: "a2", to: "b2", label: L.gen },
      { from: "c2", to: "b2", label: L.check },
      { from: "a3", to: "b3", label: L.forTrain },
      { from: "a3", to: "c3", label: L.forEval },
      { from: "b3", to: "c3", label: L.train },
    ],
    groups: [
      { label: L.g1, ids: ["a1", "b1", "c1"] },
      { label: L.g2, ids: ["a2", "b2", "c2"] },
      { label: L.g3, ids: ["a3", "b3", "c3"] },
    ],
    wide: {
      cols: 2, colGap: 56, rowGap: 38,
      place: { a1: [0, 0], b1: [0, 1], c1: [0, 2], a2: [1, 0], b2: [1, 1], c2: [1, 2], a3: [0, 3, 2], b3: [0, 4], c3: [1, 4] },
    },
    narrow: {
      cols: 2, colGap: 56, rowGap: 38,
      place: { a1: [0, 0, 2], b1: [0, 1, 2], c1: [0, 2, 2], a2: [0, 3, 2], b2: [0, 4, 2], c2: [0, 5, 2], a3: [0, 6, 2], b3: [0, 7], c3: [1, 7] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c43-situations",
  title: { en: "Three ways the system under test changes the evaluation", zh: "被测对象改变评估的三种情形" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
