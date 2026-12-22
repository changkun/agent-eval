// How a research report is checked claim by claim, as an architecture diagram. The
// report the system under test hands in is split into single claims by a judge model,
// which also marks each claim's kind. Each kind goes to its own check: a number from the
// agent's own experiment to the execution-log check (code: find the number in the log the
// environment wrote and the run that computed it); a result that can be computed again,
// such as a query result, to the executable check (code: rerun it in the sandbox and
// compare result sets); a claim that cites a source to the source check (judge model:
// open the cited page and decide whether it supports the claim); a judgement or
// interpretation to the rubric (judge model: the necessary conditions a domain expert
// wrote). The two code checks and the two judge-model checks are framed apart. Domain
// experts sit under the judge-model checks: they write the conditions, label a random
// calibration sample twice, review what the judge cannot settle, and spot-check every
// kind of check at random. Each kind of claim
// is counted and reported apart; nothing is merged into one score.
//
// On a phone the four checks stand in two rows; the arrows to the second row run down
// lanes beside the grid.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { diagram, type Edge, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    report: "报告", reportNote: "被测系统交出的结论、数字和引用",
    extract: "拆成论断", extractNote: "评审模型把报告拆成单条论断，标出每条的种类；拆分本身要对照人工拆分，测出漏掉了多少",
    log: "报告实验数字的论断", logNote: "代码在环境一侧写下的执行日志里找这个数字，再查它由哪一次执行算出",
    exec: "能重新计算的论断", execNote: "代码在沙箱里重跑那段程序或查询，与参考结果逐个结果集比较",
    src: "引用来源的论断", srcNote: "评审模型打开被引用的文献或网页，判断它是否支持这条论断；没有出处的单独计数",
    rubric: "判断与解释", rubricNote: "评审模型按领域专家写下的必要条件逐条评分",
    expert: "领域专家", expertNote: "写下必要条件；对随机抽取的校准样本做双人标注，给出评审模型在每类论断上的错误率；复核评审模型判不了的论断；随机抽查每一类论断的核查结果",
    code: "代码检查", judge: "评审模型", cal: "校准、复核",
    describe: "论断核查的结构。被测系统交出报告，评审模型把它拆成单条论断并标出种类。报告实验数字的论断由代码对照环境一侧写下的执行日志，查出这个数字由哪一次执行算出；能重新计算的论断由代码在沙箱里重跑，与参考结果比较；引用来源的论断由评审模型打开来源判断是否支持；判断与解释由评审模型按领域专家写下的必要条件评分。领域专家写必要条件，用双人标注的校准样本给出评审模型的错误率，并复核评审模型判不了的论断。每类论断分开计数、分开报告。",
  },
  en: {
    report: "Report", reportNote: "the conclusions, numbers, and citations the system under test hands in",
    extract: "Split into claims", extractNote: "a judge model splits the report into single claims and marks the kind of each; the splitting itself is compared with a split by people to measure how much it misses",
    log: "Claims of experimental numbers", logNote: "code looks for the number in the execution log written on the environment side, then for the execution that computed it",
    exec: "Claims that can be recomputed", execNote: "code reruns the program or query in the sandbox and compares it with the reference result, result set by result set",
    src: "Claims that cite a source", srcNote: "a judge model opens the cited paper or page and decides whether it supports the claim; claims without a source are counted separately",
    rubric: "Judgments and interpretation", rubricNote: "a judge model scores them one by one against the necessary conditions a domain expert wrote",
    expert: "Domain experts", expertNote: "write the necessary conditions; annotate a random calibration sample, two people each, which gives the judge model's error rate on each kind of claim; review the claims the judge model cannot decide; spot-check at random the results for every kind of claim",
    code: "Code checks", judge: "Judge model", cal: "calibrate,\nreview",
    describe: "The structure of claim checking. The system under test hands in a report; a judge model splits it into single claims and marks their kinds. Code checks claims of experimental numbers against the execution log written on the environment side, down to the execution that computed each number, and reruns claims that can be recomputed in the sandbox against a reference; a judge model checks claims that cite a source by opening the source, and scores judgments against the necessary conditions a domain expert wrote. Domain experts write those conditions, give the judge model's error rates from a calibration sample with double annotation, and review the claims the judge model cannot decide. Each kind of claim is counted and reported separately.",
  },
};

type P = Record<string, never>;
const MIN_WIDE = 600;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  const edges: Edge[] = [
    { from: "report", to: "extract" },
    { from: "extract", to: "log" },
    { from: "extract", to: "exec" },
    { from: "extract", to: "src", route: narrow ? "left" : "auto" },
    { from: "extract", to: "rubric", route: narrow ? "right" : "auto" },
    { from: "src", to: "expert", both: true, color: R.human, label: L.cal },
    { from: "rubric", to: "expert", both: true, color: R.human, label: L.cal },
  ];
  return {
    nodes: [
      { id: "report", lines: n(L.report, L.reportNote), role: "sut" },
      { id: "extract", lines: n(L.extract, L.extractNote), role: "grader" },
      { id: "log", lines: n(L.log, L.logNote), role: "grader" },
      { id: "exec", lines: n(L.exec, L.execNote), role: "grader" },
      { id: "src", lines: n(L.src, L.srcNote), role: "grader" },
      { id: "rubric", lines: n(L.rubric, L.rubricNote), role: "grader" },
      { id: "expert", lines: n(L.expert, L.expertNote), role: "human" },
    ],
    edges,
    groups: [
      { label: L.code, ids: ["log", "exec"], role: "grader" },
      { label: L.judge, ids: ["src", "rubric"], role: "grader" },
    ],
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 30, rowGap: 46,
      place: {
        report: [0, 0, 4],
        extract: [0, 1, 4],
        log: [0, 2], exec: [1, 2], src: [2, 2], rubric: [3, 2],
        expert: [0, 3, 4],
      },
    },
    narrow: {
      cols: 2, colGap: 24, rowGap: 44,
      place: {
        report: [0, 0, 2],
        extract: [0, 1, 2],
        log: [0, 2], exec: [1, 2],
        src: [0, 3], rubric: [1, 3],
        expert: [0, 4, 2],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return labels[lang].describe;
}

export default defineFigure({
  name: "c28-claims",
  title: { en: "Checking a report claim by claim", zh: "逐条核查报告里的论断" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < MIN_WIDE), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
