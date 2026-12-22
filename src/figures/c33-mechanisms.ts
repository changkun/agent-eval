// Three ways a score can come from somewhere other than the ability the task asks for,
// drawn as where each one enters the evaluation. The evaluation runs down one column:
// the system under test acts on the environment, the grader reads the environment's
// outcome and logs, and gives the score. Training data that holds the tasks enters at
// the model; answers the agent can reach during the trial enter through the
// environment; a grader that trusts what the agent can write is entered at the grader. Each mechanism has a box of what keeps it closed and what finds it when it was
// not kept closed, with a dashed arrow to the mechanism. The wide layout has three
// columns (prevention and detection, mechanism, evaluation); on a phone the evaluation
// runs down the right column, each mechanism sits beside its stage with its prevention
// and detection under it, and the cell under each stage stays empty so the arrows down
// the evaluation pass nothing.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    sut: "被测系统", sutNote: "模型与 agent harness",
    env: "环境", envNote: "文件、网络、​版本库、​检索结果",
    grader: "评分器", graderNote: "测试、​检查脚本、​评审模型",
    score: "分数",
    m3: "训练数据包含任务", m3Note: "公开的题面、​参考解与讨论​进了训练语料",
    m2: "评估时取得答案", m2Note: "参考答案、​标准文件、​网上的题解、​后来的提交，​试验中读得到",
    m1: "利用评分漏洞", m1Note: "agent 改写或伪造​评分器信任的东西：​测试输出、​日志、​评审模型的输入",
    g3: "防：轮换、​私有保留集", g3Note: "查：去掉上下文的​对照测试、​复述探针、​按日期比较​与 DIF",
    g2: "防：答案只留在​评估一侧", g2Note: "查：执行日志里的​访问、​诱饵答案、​堵上通道后​重跑",
    g1: "防：隔离，​只信评分器​自己读到的", g1Note: "查：读成功的轨迹、​对抗 agent 与​审计 agent",
    act: "动作", out: "终态与日志",
    describe: "分数从别处得来的三种机制，以及每种从哪里进入评估。评估自上而下：被测系统（模型与 agent harness）在环境里行动，评分器读环境的终态与日志，给出分数。训练数据包含任务：公开的题面、参考解与讨论进了训练语料，从模型进入；防的办法是轮换和私有保留集，查的办法是去掉上下文的对照测试、复述探针、按日期比较与 DIF。评估时取得答案：参考答案、标准文件、网上的题解或后来的提交在试验中读得到，从环境进入；防的办法是答案只留在评估一侧，查的办法是执行日志里的访问记录、诱饵答案，以及堵上通道后重跑。利用评分漏洞：agent 改写或伪造评分器信任的东西，从评分器进入；防的办法是隔离、评分器只信自己读到的，查的办法是读成功的轨迹、对抗 agent 与审计 agent。",
  },
  en: {
    sut: "System under test", sutNote: "model and agent harness",
    env: "Environment", envNote: "files, network, version history, search results",
    grader: "Grader", graderNote: "tests, check scripts, judge model",
    score: "Score",
    m3: "Training data that contains the task", m3Note: "public task text, reference solutions, and discussion in the training corpus",
    m2: "Solution contamination", m2Note: "reference answers, gold files, write-ups online, or later commits can be read during the trial",
    m1: "Exploiting the grader", m1Note: "the agent rewrites or forges what the grader trusts: test output, logs, the judge's input",
    g3: "Prevent: rotation, private held-out sets", g3Note: "Detect: context-removed control test, recitation probe, comparison by date, DIF",
    g2: "Prevent: answers stay only on the evaluation side", g2Note: "Detect: accesses in the execution log, decoy answers, a rerun with the channel closed",
    g1: "Prevent: isolation; grader trusts only what it reads itself", g1Note: "Detect: reading successful transcripts, adversarial agents, auditing agents",
    act: "actions", out: "outcome and logs",
    describe: "Three ways a score comes from somewhere else, and where each enters the evaluation. The evaluation runs top to bottom: the system under test (model and agent harness) acts in the environment, the grader reads the environment's outcome and logs and gives the score. Training data that contains the task: public task text, reference solutions, and discussion in the training corpus enter through the model; prevented by rotation and private held-out sets, detected by the context-removed control test, recitation probes, comparison by date, and DIF. Solution contamination: reference answers, gold files, write-ups online, or later commits that can be read during the trial enter through the environment; prevented by keeping answers only on the evaluation side, detected by accesses in the execution log, decoy answers, and a rerun with the channel closed. Exploiting the grader: the agent rewrites or forges what the grader trusts, entering at the grader; prevented by isolation and a grader that trusts only what it reads itself, detected by reading successful transcripts and by adversarial agents and auditing agents.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "sut", lines: n(L.sut, L.sutNote), role: "sut" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "score", lines: [{ s: L.score, kind: "name" }], role: "plain" },
      { id: "m3", lines: n(L.m3, L.m3Note), role: "ghost" },
      { id: "m2", lines: n(L.m2, L.m2Note), role: "ghost" },
      { id: "m1", lines: n(L.m1, L.m1Note), role: "ghost" },
      { id: "g3", lines: n(L.g3, L.g3Note), role: "data" },
      { id: "g2", lines: n(L.g2, L.g2Note), role: "data" },
      { id: "g1", lines: n(L.g1, L.g1Note), role: "data" },
    ],
    edges: [
      { from: "sut", to: "env", color: R.sut },
      { from: "env", to: "grader", color: R.env },
      { from: "grader", to: "score", color: R.grader },
      { from: "m3", to: "sut", color: R.fail },
      { from: "m2", to: "env", color: R.fail },
      { from: "m1", to: "grader", color: R.fail },
      { from: "g3", to: "m3", dashed: true },
      { from: "g2", to: "m2", dashed: true },
      { from: "g1", to: "m1", dashed: true },
    ],
    minWide: 600,
    // Prevention and detection on the left, each pointing at its mechanism; the mechanism
    // in the middle, pointing at the stage it enters; the evaluation down the right.
    wide: {
      cols: 3, colGap: 40, rowGap: 30,
      place: {
        g3: [0, 0], m3: [1, 0], sut: [2, 0],
        g2: [0, 1], m2: [1, 1], env: [2, 1],
        g1: [0, 2], m1: [1, 2], grader: [2, 2],
        score: [2, 3],
      },
    },
    // On a phone the evaluation runs down the right column; each mechanism sits beside its
    // stage, with its prevention and detection under it, and the cell under each stage is
    // empty so the arrow down to the next stage passes nothing.
    narrow: {
      cols: 2, colGap: 22, rowGap: 26,
      place: {
        m3: [0, 0], sut: [1, 0],
        g3: [0, 1],
        m2: [0, 2], env: [1, 2],
        g2: [0, 3],
        m1: [0, 4], grader: [1, 4],
        g1: [0, 5], score: [1, 5],
      },
    },
    equalRows: false,
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c33-mechanisms",
  title: { en: "Three ways a score comes from somewhere else", zh: "分数从别处得来的三种机制" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
