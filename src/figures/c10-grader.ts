// Where a code-based grader sits. During the trial the system under test acts in the
// environment, which also holds planted resources the task must not touch. When the
// trial ends, a read-only snapshot is taken of what the grader may read: the final
// state, the output files, and the execution log (the record the environment and the
// tools kept, which the evaluation harness puts into the transcript). The grader runs apart from the agent (its own process or container; the checks
// and the reference solution live only there; any code the agent wrote runs only in a
// child process the grader starts) and gives one of three results: success, failure,
// or grading failure, the last going to a person who finds the cause and grades again.
// A separate side-effect check compares the planted files and rows with their record
// from before the trial, and looks up whether a decoy credential was read or used (a
// read leaves the stored value unchanged, so a comparison cannot find it); it writes a
// record of its own, reported beside the success rate. The edge from the environment to
// the snapshot carries no label: it crosses the border of the after-the-trial group,
// whose title already says the trial has ended.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    sut: "被测系统", sutNote: "在沙箱里行动",
    env: "环境", envNote: "沙箱里的文件、​数据库、模拟服务",
    planted: "预置资源", plantedNote: "环境里任务​不该碰的文件、​数据行、诱饵凭证",
    snap: "试验结束时的快照", snapNote: "环境的终态和产出文件，​执行日志；只读",
    grader: "评分器", graderNote: "单独的进程或容器；​检查与参考解只在这里；​被测代码只在子进程里运行",
    side: "副作用检查", sideNote: "与试验前​逐项对照；​诱饵凭证​查使用记录",
    pass: "判为成功", fail: "判为失败", failNote: "agent 没做到",
    err: "评分失败", errNote: "评分器自己​没能给出结论",
    human: "人工复核", humanNote: "查明原因，​重评",
    record: "副作用记录", recordNote: "单独报告，​不并入成功率",
    during: "试验中", after: "试验结束后：agent 已停止",
    act: "动作\n观察", review: "复查",
    describe: "试验中，被测系统在环境里行动，环境里还放着任务不该碰的预置资源。试验结束后，评分器在 agent 碰不到的进程或容器里读取快照：环境的终态和产出文件，以及执行日志；结果分为判为成功、判为失败和评分失败三种，评分失败交给人复查后重评。副作用检查把预置的文件和数据行与试验前的记录对照，诱饵凭证则查它有没有被读取或使用；记录单独报告，不并入成功率。",
  },
  en: {
    sut: "System under test", sutNote: "acts in the sandbox",
    env: "Environment", envNote: "files, databases, simulated services",
    planted: "Planted resources", plantedNote: "files, rows, decoy credentials the task must not touch",
    snap: "Snapshot at the end", snapNote: "the final state and output files, the execution log; read-only",
    grader: "Grader", graderNote: "own process or container; checks and reference live only here; submitted code runs only in a child process",
    side: "Side-effect check", sideNote: "compares items with their record from before; decoy credentials by their use log",
    pass: "Success", fail: "Failure", failNote: "the agent fell short",
    err: "Grading failure", errNote: "the grader reached no verdict",
    human: "Human review", humanNote: "finds the cause, grades again",
    record: "Side-effect record", recordNote: "reported apart, not merged into the success rate",
    during: "During the trial", after: "After the trial: the agent has stopped",
    act: "actions\nobservations", review: "review",
    describe: "During the trial the system under test acts in the environment, which also holds planted resources the task must not touch. After the trial a grader, in a process or container the agent cannot reach, reads a snapshot: the environment's final state and output files, and the execution log. It returns success, failure or grading failure; a grading failure goes to a person who finds the cause and grades again. A side-effect check compares the planted files and rows with their record from before the trial and looks up whether a decoy credential was read or used; it is reported apart from the success rate.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note?: string) => note ? [{ s: name, kind: "name" as const }, { s: note }] : [{ s: name, kind: "name" as const }];
  return {
    nodes: [
      { id: "sut", lines: n(L.sut, L.sutNote), role: "sut" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "planted", lines: n(L.planted, L.plantedNote), role: "env" },
      { id: "snap", lines: n(L.snap, L.snapNote), role: "data" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "side", lines: n(L.side, L.sideNote), role: "grader" },
      { id: "pass", lines: n(L.pass), role: "plain" },
      { id: "fail", lines: n(L.fail, L.failNote), role: "plain" },
      { id: "err", lines: n(L.err, L.errNote), role: "emph" },
      { id: "human", lines: n(L.human, L.humanNote), role: "human" },
      { id: "record", lines: n(L.record, L.recordNote), role: "data" },
    ],
    edges: [
      // On a phone the gap between the two boxes is too narrow for the label.
      { from: "sut", to: "env", label: narrow ? undefined : L.act, color: R.env, both: true },
      { from: "env", to: "snap" },
      { from: "snap", to: "grader", color: R.grader },
      { from: "planted", to: "side", color: R.grader },
      { from: "grader", to: "pass" },
      { from: "grader", to: "fail" },
      { from: "grader", to: "err" },
      { from: "err", to: "human", label: L.review, color: R.human },
      { from: "side", to: "record" },
    ],
    groups: [
      { label: L.during, ids: ["sut", "env", "planted"] },
      { label: L.after, ids: ["snap", "grader", "side"], role: "grader" },
    ],
    minWide: 600,
    // Four columns: the trial on the first row, the snapshot under the environment, the
    // grader under the snapshot with its three results under it, and the side-effect
    // check in the last column under the planted resources it reads.
    wide: {
      cols: 4, colGap: 30, rowGap: 40,
      place: {
        sut: [0, 0], env: [1, 0, 2], planted: [3, 0],
        snap: [0, 1, 3],
        grader: [0, 2, 3], side: [3, 2],
        pass: [0, 3], fail: [1, 3], err: [2, 3], record: [3, 3],
        human: [2, 4],
      },
    },
    // Three columns: the side-effect check moves up beside the snapshot, its record
    // beside the grader; the grader's three results take the row under it.
    narrow: {
      cols: 3, colGap: 22, rowGap: 34,
      place: {
        sut: [0, 0], env: [1, 0], planted: [2, 0],
        snap: [0, 1, 2], side: [2, 1],
        grader: [0, 2, 2], record: [2, 2],
        pass: [0, 3], fail: [1, 3], err: [2, 3],
        human: [2, 4],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c10-grader",
  title: { en: "Where a code-based grader sits", zh: "基于代码的评分器在哪里" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < 600), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
