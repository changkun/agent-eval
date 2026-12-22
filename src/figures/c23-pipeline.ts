// The grading pipeline of chapter 23 as an architecture diagram. The dashed frame holds
// what runs once for every trial: the read-only snapshot written when the trial ends,
// the code checks (cheapest, first), the judge model (two calls), the review queue for
// the items the judge cannot settle, and the grade rows keyed by trial, grader and grader
// version; each of the three stages writes rows, and the code checks send their own
// failures to the queue. Outside the frame is what runs per grader version and per
// period: the agreement monitor fed by a few fresh random labels each period, the
// calibration sample drawn at random from the trials that were not routed to human
// review, and the regrade that reads the stored snapshots with a new grader version
// and writes new rows next to the old ones. Every box says what it keeps or decides.
//
// On a phone the four stages and the rows cannot all be joined by straight arrows, so
// two arrows run down lanes beside the grid: snapshot to regrade on the left, code
// checks to grade rows on the right.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    snap: "只读快照", snapNote: "轨迹、终态、工具输出、任务与环境的版本；试验结束时写入，之后不改",
    code: "代码检查", codeNote: "终态与规则，最便宜，先跑；判得了的直接写评分行，自己出错记为评分失败、交人工复核",
    judge: "评审模型", judgeNote: "读轨迹、终态与评分标准，评两次，两次要能不同（温度不为 0 或两种提示）；固定模型快照与提示版本",
    queue: "人工复核队列", queueNote: "两次评分不一致、无法判断、评分失败、代码与评审模型相左的试验；一屏看完任务、轨迹、终态与评分标准，记下判定、理由与评分标准版本；不进校准样本",
    rows: "评分行", rowsNote: "键：试验、评分器、评分器版本；只增不改；报告写明用的是哪个版本的行",
    monitor: "一致性监控", monitorNote: "每期一次：从不交人工复核的试验中随机抽少量，例如 20 次，双人标注，与评审模型比，看一致率和区间；越过事先定的线就重新校准",
    cal: "校准样本", calNote: "每个评分器版本一次：从不交人工复核的试验中随机抽，需要时按系统分；双人标注加仲裁，记下评分标准版本；换评审模型后按新模型的交人工复核重新分组",
    regrade: "重评", regradeNote: "每个评分器版本一次：新版本读已存的快照，不重做试验，写入新版本的评分行；旧行保留，打印逐任务的变化",
    perTrial: "每次试验",
    undecided: "判不了的", failed: "评分失败", split: "交人工\n复核", human: "人的判定", drift: "越线",
    describe: "评分流水线的结构。框里是每次试验都走的部分：试验结束时写入只读快照；先跑代码检查，代码判不了的交给评审模型评两次；两次不一致、无法判断、代码与评审模型相左的，以及代码检查自己出错（评分失败）的，进入人工复核队列；三段的判定都写成评分行，以试验、评分器和评分器版本为键，只增不改。框外是按评分器版本和按期运行的部分：一致性监控每期用少量随机标注检查评审模型，越线就重新校准；校准样本每个评分器版本抽一次，从不交人工复核的试验中随机抽取；评分器换版本后，重评读已存的快照，写入新版本的评分行，不重做试验。",
  },
  en: {
    snap: "Read-only snapshot", snapNote: "transcript, final state, tool outputs, task and environment versions; written when the trial ends, never changed",
    code: "Code checks", codeNote: "final state and rules; cheapest, run first; what they decide is written as a grade row; their own errors are grading failures, routed to human review",
    judge: "Judge model", judgeNote: "reads transcript, final state and rubric, twice, and the two calls must be able to differ (temperature above 0 or two prompts); model snapshot and prompt version fixed",
    queue: "Human review queue", queueNote: "split votes, cannot-tell verdicts, grading failures, and code checks and judge at odds; task, transcript, final state and rubric on one screen; verdict, reason and rubric version recorded; not part of the calibration sample",
    rows: "Grade rows", rowsNote: "key: trial, grader, grader version; rows are added, never changed; a report names the version it uses",
    monitor: "Agreement monitor", monitorNote: "each period: a small random sample, for example 20, of the trials not routed to human review, annotated twice, compared with the judge: agreement and its interval; past a line set in advance, recalibrate",
    cal: "Calibration sample", calNote: "once per grader version: drawn at random from trials not routed to human review, per system where needed; annotated twice with adjudication, rubric version recorded; regrouped by the new judge's routing when the judge changes",
    regrade: "Regrade", regradeNote: "once per grader version: the new version reads the stored snapshots, no new trials, and writes its own rows; old rows kept; per-task changes printed",
    perTrial: "Every trial",
    undecided: "undecided", failed: "grading failure", split: "to human\nreview", human: "human\nverdict", drift: "past the line",
    describe: "The structure of the grading pipeline. Inside the frame, for every trial: a read-only snapshot is written when the trial ends; code checks run first, and what they cannot decide goes to the judge model, which grades it twice; split votes, cannot-tell verdicts, code checks and judge at odds, and the code checks' own errors (grading failures) go to the human review queue; all three stages write grade rows keyed by trial, grader and grader version, added and never changed. Outside the frame, per grader version and per period: the agreement monitor checks the judge each period on a few random annotations and triggers recalibration when it crosses its line; the calibration sample is drawn once per grader version, at random from the trials not routed to human review; after a grader changes, the regrade reads the stored snapshots and writes rows of the new version without rerunning any trial.",
  },
};

type P = Record<string, never>;
const MIN_WIDE = 640;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  // On the wide grid the code checks sit straight above the rows and reach the queue over
  // the judge; on a phone they reach the queue past the judge's corner and the rows down
  // a lane on the right, and the snapshot reaches the regrade down a lane on the left.
  const edges: Edge[] = [
    { from: "snap", to: "code" },
    { from: "code", to: "judge", label: L.undecided },
    { from: "code", to: "queue", label: L.failed, color: R.human, route: narrow ? "auto" : "above" },
    { from: "judge", to: "queue", label: L.split, color: R.human },
    { from: "code", to: "rows", route: narrow ? "right" : "auto" },
    { from: "judge", to: "rows" },
    { from: "queue", to: "rows", label: L.human },
    { from: "snap", to: "regrade", route: narrow ? "left" : "auto" },
    { from: "regrade", to: "rows" },
    { from: "cal", to: "regrade" },
    { from: "monitor", to: "cal", label: L.drift },
  ];
  return {
    nodes: [
      { id: "snap", lines: n(L.snap, L.snapNote), role: "env" },
      { id: "code", lines: n(L.code, L.codeNote), role: "grader" },
      { id: "judge", lines: n(L.judge, L.judgeNote), role: "grader" },
      { id: "queue", lines: n(L.queue, L.queueNote), role: "human" },
      { id: "rows", lines: n(L.rows, L.rowsNote), role: "data" },
      { id: "monitor", lines: n(L.monitor, L.monitorNote), role: "human" },
      { id: "cal", lines: n(L.cal, L.calNote), role: "human" },
      { id: "regrade", lines: n(L.regrade, L.regradeNote), role: "grader" },
    ],
    edges,
    groups: [{ label: L.perTrial, ids: ["snap", "code", "judge", "queue", "rows"], role: "plain" }],
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 56, rowGap: 40,
      place: {
        snap: [0, 0], code: [1, 0], judge: [2, 0], queue: [3, 0],
        rows: [1, 1, 3],
        regrade: [0, 2, 2], cal: [2, 2], monitor: [3, 2],
      },
    },
    narrow: {
      cols: 2, colGap: 40, rowGap: 34,
      place: {
        snap: [0, 0], code: [1, 0],
        queue: [0, 1], judge: [1, 1],
        rows: [0, 2, 2],
        regrade: [0, 3], cal: [1, 3],
        monitor: [0, 4, 2],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c23-pipeline",
  title: { en: "The grading pipeline", zh: "评分流水线" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < MIN_WIDE), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
