// How transcripts get read after an evaluation run. The run leaves every trial's
// transcript, final state and verdict; a model-assisted search scans all of them by the
// codebook. Four kinds of transcripts are read: failures at random, at most one per
// task, a few random successes, those where the grader and a person disagreed, and those the
// search flagged (each checked by a person). People code them openly, merge the codes
// into categories with definitions (back and forth, a second reader re-reads a batch by
// the definitions), count each category's share by task with intervals from the two
// random strata only (disagreements and flags find problems, not shares), and route each
// category to the side it is to be fixed on: agent, task, grader or environment. On a
// phone the four kinds of transcripts and the four fixes each become one box.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    run: "一次评估运行", runNote: "每次试验的轨迹、终态与评分器的判定",
    search: "模型辅助检索", searchNote: "按编码表扫全部轨迹，标出可疑的步骤",
    fails: "失败的", failsNote: "随机抽，每个任务至多一条",
    succ: "成功的", succNote: "随机抽几条，看成功是否名副其实",
    disagree: "意见不一的", disagreeNote: "评分器与人工复核判得不同的",
    flagged: "被标出的", flaggedNote: "人逐条核对，误报也记下",
    sample: "要读的轨迹", sample1: "失败的，每个任务至多一条", sample2: "随机几条成功的", sample3: "评分器与人意见不一的", sample4: "检索标出的，人逐条核对",
    code: "开放编码", codeNote: "人读每一条，不预设类别：发生了什么，第一处错误在哪一步，错在 agent 还是在测量",
    merge: "归并类别", mergeNote: "合并相近的现象，写下定义和例子；第二个人按定义复读一批",
    count: "数占比", countNote: "只数随机抽的两层：按任务计，失败与成功分开，附区间",
    fixA: "修 agent", fixANote: "提示、工具、harness；或记为发现",
    fixT: "修任务", fixTNote: "改题面或参考答案，换编号",
    fixG: "修评分器", fixGNote: "补上检查，重评已有试验",
    fixE: "修环境", fixENote: "作废，修好后重做",
    route: "按归因去修", route1: "agent：提示、工具、harness，或记为发现", route2: "任务：改题面或参考答案，换编号", route3: "评分器：补上检查，重评", route4: "环境：作废，修好后重做",
    flags: "标出的", back: "来回几轮",
    describe: "读轨迹的流程。一次评估运行留下每次试验的轨迹、终态和评分器的判定；模型辅助检索按编码表扫全部轨迹。要读的有四种：随机抽的失败轨迹（每个任务至多一条），随机几条成功的，评分器与人工复核意见不一的，以及检索标出的（人逐条核对）。人做开放编码，再归并成有定义的类别，两步来回几轮，第二个人按定义复读一批；然后只拿随机抽的两层，按任务数各类的占比，附区间，意见不一的和检索标出的只用来找问题、不进占比；最后按归因去修：agent、任务、评分器或环境。",
  },
  en: {
    run: "One evaluation run", runNote: "each trial's transcript, final state, and grader verdict",
    search: "Model-assisted search", searchNote: "scans every transcript by the coding sheet and flags suspect steps",
    fails: "Failures", failsNote: "at random, at most one per task",
    succ: "Successes", succNote: "a few at random: was the success real",
    disagree: "Disagreements", disagreeNote: "where the grader and a person differed",
    flagged: "Flagged", flaggedNote: "a person checks each; false alarms are noted too",
    sample: "Transcripts to read", sample1: "failures, at most one per task", sample2: "a few random successes", sample3: "grader and person disagree", sample4: "flagged by the search, each checked",
    code: "Open coding", codeNote: "a person reads each, with no categories set in advance: what happened, at which step the first error is, agent or measurement",
    merge: "Merge into categories", mergeNote: "merge similar observations, write definitions and examples; a second reader re-reads a batch",
    count: "Count shares", countNote: "the two random strata only: by task, failures and successes apart, with intervals",
    fixA: "Fix the agent", fixANote: "prompt, tools, harness; or record a finding",
    fixT: "Fix the task", fixTNote: "change its text or reference answer, new id",
    fixG: "Fix the grader", fixGNote: "add the check, regrade existing trials",
    fixE: "Fix the environment", fixENote: "void, repair, redo",
    route: "Route by attribution", route1: "agent: prompt, tools, harness, or a finding", route2: "task: change its text or reference answer, new id", route3: "grader: add the check, regrade", route4: "environment: void, repair, redo",
    flags: "flagged", back: "a few rounds",
    describe: "How transcripts are read. An evaluation run leaves each trial's transcript, final state, and grader verdict; a model-assisted search scans all of them by the coding sheet. Four kinds are read: random failures, at most one per task, a few random successes, those where the grader and a person disagreed, and those the search flagged, each checked by a person. People code them openly and merge the codes into defined categories, back and forth for a few rounds, with a second reader re-reading a batch; then each category's share is counted by task, with intervals, from the two random strata only, since disagreements and flagged transcripts find problems but do not enter the shares; finally each is routed to be fixed: agent, task, grader, or environment.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, ...notes: string[]) => [{ s: name, kind: "name" as const }, ...notes.map((s) => ({ s }))];
  return {
    nodes: [
      { id: "run", lines: n(L.run, L.runNote), role: "data" },
      { id: "search", lines: n(L.search, L.searchNote), role: "ghost" },
      { id: "fails", lines: n(L.fails, L.failsNote) },
      { id: "succ", lines: n(L.succ, L.succNote) },
      { id: "disagree", lines: n(L.disagree, L.disagreeNote) },
      { id: "flagged", lines: n(L.flagged, L.flaggedNote), role: "human" },
      { id: "sample", lines: [{ s: L.sample, kind: "name" }, { s: L.sample1, kind: "note" }, { s: L.sample2, kind: "note" }, { s: L.sample3, kind: "note" }, { s: L.sample4, kind: "note" }] },
      { id: "code", lines: n(L.code, L.codeNote), role: "human" },
      { id: "merge", lines: n(L.merge, L.mergeNote), role: "human" },
      { id: "count", lines: n(L.count, L.countNote), role: "data" },
      { id: "fixA", lines: n(L.fixA, L.fixANote), role: "sut" },
      { id: "fixT", lines: n(L.fixT, L.fixTNote) },
      { id: "fixG", lines: n(L.fixG, L.fixGNote), role: "grader" },
      { id: "fixE", lines: n(L.fixE, L.fixENote), role: "env" },
      { id: "route", lines: [{ s: L.route, kind: "name" }, { s: L.route1, kind: "note" }, { s: L.route2, kind: "note" }, { s: L.route3, kind: "note" }, { s: L.route4, kind: "note" }] },
    ],
    edges: [
      { from: "run", to: "search", dashed: true },
      { from: "run", to: "fails" },
      { from: "run", to: "succ" },
      { from: "run", to: "disagree" },
      { from: "search", to: "flagged", label: L.flags, dashed: true },
      { from: "run", to: "sample" },
      { from: "search", to: "sample", label: L.flags, dashed: true },
      { from: "fails", to: "code" },
      { from: "succ", to: "code" },
      { from: "disagree", to: "code" },
      { from: "flagged", to: "code", color: R.human },
      { from: "sample", to: "code" },
      { from: "code", to: "merge", both: true, label: L.back, color: R.human },
      { from: "merge", to: "count" },
      { from: "count", to: "fixA" },
      { from: "count", to: "fixT" },
      { from: "count", to: "fixG" },
      { from: "count", to: "fixE" },
      { from: "count", to: "route" },
    ],
    minWide: 600,
    wide: {
      cols: 4, colGap: 22, rowGap: 38,
      place: {
        run: [0, 0, 3], search: [3, 0],
        fails: [0, 1], succ: [1, 1], disagree: [2, 1], flagged: [3, 1],
        code: [0, 2, 4],
        merge: [0, 3, 2], count: [2, 3, 2],
        fixA: [0, 4], fixT: [1, 4], fixG: [2, 4], fixE: [3, 4],
      },
    },
    narrow: {
      cols: 2, colGap: 30, rowGap: 36,
      place: { run: [0, 0], search: [1, 0], sample: [0, 1, 2], code: [0, 2, 2], merge: [0, 3], count: [1, 3], route: [0, 4, 2] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c19-workflow",
  title: { en: "How transcripts are read and failures attributed", zh: "读轨迹与归因的流程" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
