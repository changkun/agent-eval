// The item review loop of chapter 18: a run of the current task set (with the same
// anchor items every time) gives the result matrix; the matrix gives each item's
// statistics; the items at both ends of the success-rate ranking and those a rule flags
// go to a person, who reads their transcripts, grader verdicts and references and
// decides whether the item is at fault; the item is then fixed (under a fresh id),
// retired (out of the score, kept on file) or kept with the reason written down; the
// changes give the task set its next version number, with the anchor items untouched so
// results before and after can be put on one scale. The arrow from that next version back
// to the run closes the loop. Wide layout: the four steps in a row, the decision under
// the reading, the next version under the run. Narrow layout: the steps down the right
// column, the next version beside the decision, and the loop straight up the left column.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    run: "运行", runNote: "当前版本的题目 × 被测系统 × 试验；锚题每次都跑",
    matrix: "结果矩阵", matrixNote: "每个题目的难度、区分度、拟合，基础设施失败与评分分歧",
    flags: "挑出要读的题目", flagsNote: "按成功率排序，两端各取几个，加上被规则标出的",
    read: "人工抽查轨迹", readNote: "读轨迹、评分器的判断与参考答案：是题目的问题，还是系统的问题",
    decide: "修、退役或留下", decideNote: "修：改题面、环境或评分器，换新编号；退役：移出计分，留档；留下：写明它为什么本来就难或容易",
    version: "题目集的下一个版本", versionNote: "版本号与改动清单；锚题不改，用来把前后两个版本放到同一把尺子上",
    next: "下一轮",
    describe: "题目复查的循环：运行当前版本得到结果矩阵，算出每个题目的统计量，挑出成功率两端的题目和被规则标出的题目，由人读它们的轨迹，决定修、退役或留下，改动形成题目集的下一个版本，锚题不改，下一轮从这个版本开始。",
  },
  en: {
    run: "Run", runNote: "current version's items × systems × trials; the anchor items every time",
    matrix: "Result matrix", matrixNote: "each item's difficulty, discrimination, and fit; infrastructure errors and rater disagreement",
    flags: "Pick items to read", flagsNote: "a few from each end of the success-rate ranking, plus those a rule flags",
    read: "Read transcripts", readNote: "a person reads transcripts, grader verdicts, and the reference answer: is the item at fault, or the system?",
    decide: "Fix, retire, or keep", decideNote: "fix: change the task text, environment, or grader, new id; retire: out of the score, kept on file; keep: write down why it is hard or easy by nature",
    version: "Item set, next version", versionNote: "version number and change list; anchor items untouched, to put both versions on one scale",
    next: "next round",
    describe: "The item review loop: running the current version gives the result matrix and each item's statistics; the items at both ends of the success-rate ranking and those a rule flags go to a person who reads their transcripts and decides to fix, retire, or keep each one; the changes give the item set its next version, anchor items untouched, and the next round runs that version.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  return {
    nodes: [
      { id: "run", lines: n(L.run, L.runNote), role: "sut" },
      { id: "matrix", lines: n(L.matrix, L.matrixNote), role: "data" },
      { id: "flags", lines: n(L.flags, L.flagsNote), role: "plain" },
      { id: "read", lines: n(L.read, L.readNote), role: "human" },
      { id: "decide", lines: n(L.decide, L.decideNote), role: "grader" },
      { id: "version", lines: n(L.version, L.versionNote), role: "data" },
    ],
    edges: [
      { from: "run", to: "matrix" },
      { from: "matrix", to: "flags" },
      { from: "flags", to: "read" },
      { from: "read", to: "decide" },
      { from: "decide", to: "version" },
      { from: "version", to: "run", label: L.next },
    ],
    minWide: 600,
    wide: {
      cols: 4, colGap: 26, rowGap: 34,
      place: { run: [0, 0], matrix: [1, 0], flags: [2, 0], read: [3, 0], decide: [3, 1], version: [0, 1, 2] },
    },
    narrow: {
      cols: 2, colGap: 18, rowGap: 28,
      place: { run: [0, 0], matrix: [1, 0], flags: [1, 1], read: [1, 2], decide: [1, 3], version: [0, 3] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c18-loop",
  title: { en: "The item review loop", zh: "题目复查的循环" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
