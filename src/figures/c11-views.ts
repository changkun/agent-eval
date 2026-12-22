// Three ways a judge model can see a trial: the final output only, the full transcript,
// or the environment itself, entered as an agent with tools to inspect the final state.
// Each box says what that judge can decide, what it cannot, and what it costs. The
// content follows chapter 11's section on the judge's view; the agent-as-judge column
// follows You et al. (2026) and Zhuge et al. (2024).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    group: "一次试验留下的东西",
    output: "最终输出", outputNote: "给用户的回复、报告、提交说明",
    transcript: "轨迹", transcriptNote: "每一步的推理、工具调用与返回",
    state: "环境的终态", stateNote: "数据库、文件、订单记录",
    j1: "只读最终输出", j1Note: "能判断回复是否切题、格式与语气是否合适；判断不了说做了的事是否真的做了。一次调用。",
    j2: "读完整轨迹", j2Note: "还能判断过程是否合规、说的与做的是否一致；判断不了轨迹没记下的副作用。一次调用，输入随轨迹变长。",
    j3: "作为 agent 进入环境", j3Note: "还能核对终态与副作用；要给它工具与权限，调用多步，也多一处能被注入指令的地方。",
    describe: "一次试验留下最终输出、轨迹和环境的终态。评审模型可以只读最终输出，可以读完整轨迹，也可以作为 agent 带着工具进入环境检查终态；看得越多，能判断的越多，成本和被攻击的面也越大。",
  },
  en: {
    group: "What a trial leaves behind",
    output: "Final output", outputNote: "the reply, report, or commit message",
    transcript: "Transcript", transcriptNote: "each step's reasoning, tool calls, and results",
    state: "Final state", stateNote: "databases, files, order records",
    j1: "Reads the output only", j1Note: "Can judge whether the reply is on point and its format and tone fit; cannot tell whether the agent really did what it says it did. One call.",
    j2: "Reads the full transcript", j2Note: "Can also judge whether the process followed the rules and whether words match actions; misses side effects the transcript does not record. One call, input as long as the transcript.",
    j3: "Enters the environment as an agent", j3Note: "Can also check the final state and side effects; needs tools and permissions, takes many calls, and adds a place where injected instructions can reach it.",
    describe: "A trial leaves a final output, a transcript, and the environment's final state. A judge model can read the output only, read the full transcript, or enter the environment as an agent with tools to check the final state; the more it sees, the more it can judge, and the more it costs and the more it exposes to attack.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "output", lines: n(L.output, L.outputNote), role: "data" },
      { id: "transcript", lines: n(L.transcript, L.transcriptNote), role: "data" },
      { id: "state", lines: n(L.state, L.stateNote), role: "env" },
      { id: "j1", lines: n(L.j1, L.j1Note), role: "grader" },
      { id: "j2", lines: n(L.j2, L.j2Note), role: "grader" },
      { id: "j3", lines: n(L.j3, L.j3Note), role: "grader" },
    ],
    edges: [
      { from: "output", to: "j1" },
      { from: "transcript", to: "j2" },
      { from: "state", to: "j3", both: true },
    ],
    groups: [{ label: L.group, ids: ["output", "transcript", "state"], role: "plain", dashed: true }],
    minWide: 600,
    wide: { cols: 3, colGap: 28, rowGap: 40, place: { output: [0, 0], transcript: [1, 0], state: [2, 0], j1: [0, 1], j2: [1, 1], j3: [2, 1] } },
    narrow: { cols: 2, colGap: 30, rowGap: 22, place: { output: [0, 0], j1: [1, 0], transcript: [0, 1], j2: [1, 1], state: [0, 2], j3: [1, 2] } },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c11-views",
  title: { en: "Three ways a judge model sees a trial", zh: "评审模型看到试验的三种方式" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
