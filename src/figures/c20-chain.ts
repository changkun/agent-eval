// The chain from an evaluation run to a report, as what a third party needs to redo each
// step. Configuration and the versions of tasks and environment produce transcripts and
// final states when the system is run; graders turn them into one record per trial; the
// analysis scripts turn the records into the report's tables. The arrows run along the
// top row; the box under each top box is the other input of the same step, and the two
// share a dashed group. Each column is one step a
// reader can redo: rerun (needs the configuration, the versions and a model that can still
// be called), regrade (needs the transcripts and final states and the graders, no new
// trials), recompute (needs only the trial records and the scripts). The bottom row says
// what each check needs. On a phone the chain runs down the right column, clear of the
// group labels on the left, and each group holds its note under its second box.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    config: "被测系统配置", configN: "模型与\u200b完整版本、推理强度、harness 的\u200b提交号、系统提示、工具与\u200b权限、预算上限",
    ver: "任务与环境的版本", verN: "任务集\u200b版本、镜像、数据快照的\u200b日期、模拟用户的\u200b模型与\u200b提示、随机种子",
    trace: "轨迹与终态", traceN: "每次试验的\u200b完整记录，含\u200b中断的试验",
    grader: "评分器", graderN: "测试代码、评审模型的\u200b版本与\u200b提示、人工复核的\u200b说明与\u200b校准样本",
    rec: "试验记录", recN: "一行\u200b一次试验：任务、试验号、分数、token、时间、中断原因",
    script: "分析脚本", scriptN: "排除规则、区间与\u200b比较的\u200b算法、预先\u200b写下的\u200b决策规则",
    report: "报告", reportN: "结论、区间、配置清单与\u200b已知缺陷",
    rerun: "重新运行：能否复现", regrade: "重新评分：分数对不对", recompute: "重新计算：表格对不对",
    rerunN: "需要模型\u200b仍可调用；模型\u200b下线或\u200b改版后\u200b无法做到",
    regradeN: "不必\u200b再做试验；用评审模型\u200b评分的，评审模型\u200b也要\u200b仍可调用",
    recomputeN: "只要\u200b试验记录与\u200b脚本，代价\u200b最小，任何读者\u200b都能做",
    run: "运行", grade: "评分", analyze: "分析",
    describe: "从一次评估运行到报告的链条：被测系统配置与任务、环境的版本经过运行得到轨迹与终态，评分器把它们变成逐次试验的记录，分析脚本把记录变成报告。第三方重新运行需要配置、版本和仍可调用的模型；重新评分需要轨迹、终态与评分器；重新计算只需要试验记录与分析脚本。",
  },
  en: {
    config: "System configuration", configN: "model and full version, reasoning effort, harness commit, system prompt, tools and permissions, budget caps",
    ver: "Versions of tasks and environment", verN: "task set version, images, data snapshot date, simulated user's model and prompt, seeds",
    trace: "Transcripts and final states", traceN: "the full record of every trial, interrupted ones included",
    grader: "Graders", graderN: "test code, judge model version and prompt, human review instructions and calibration samples",
    rec: "Trial records", recN: "one row per trial: task, trial number, score, tokens, time, reason for interruption",
    script: "Analysis scripts", scriptN: "exclusion rules, interval and comparison methods, the decision rule written in advance",
    report: "Report", reportN: "conclusions, intervals, configuration list, known defects",
    rerun: "Rerun: does it reproduce", regrade: "Regrade: are the scores right", recompute: "Recompute: are the tables right",
    rerunN: "needs a model that can still be called; impossible once it is retired or changed",
    regradeN: "no new trials; a judge model used for grading must still be callable",
    recomputeN: "only the trial records and scripts; the cheapest, any reader can do it",
    run: "run", grade: "grade", analyze: "analyze",
    describe: "The chain from an evaluation run to a report: the system configuration and the versions of tasks and environment are run to give transcripts and final states, graders turn them into one record per trial, and analysis scripts turn the records into the report. A third party needs the configuration, the versions, and a model that can still be called to rerun; the transcripts, final states, and graders to regrade; only the trial records and scripts to recompute.",
  },
};

type P = Record<string, never>;

const MIN_WIDE = 640;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const box = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  const ghost = (s: string) => [{ s, kind: "plain" as const, size: 12 }];
  return {
    nodes: [
      { id: "config", lines: box(L.config, L.configN), role: "sut" },
      { id: "ver", lines: box(L.ver, L.verN), role: "env" },
      { id: "trace", lines: box(L.trace, L.traceN), role: "data" },
      { id: "grader", lines: box(L.grader, L.graderN), role: "grader" },
      { id: "rec", lines: box(L.rec, L.recN), role: "data" },
      { id: "script", lines: box(L.script, L.scriptN), role: "plain" },
      { id: "report", lines: box(L.report, L.reportN), role: "emph" },
      { id: "n1", lines: ghost(L.rerunN), role: "ghost" },
      { id: "n2", lines: ghost(L.regradeN), role: "ghost" },
      { id: "n3", lines: ghost(L.recomputeN), role: "ghost" },
    ],
    edges: [
      { from: "config", to: "trace", label: L.run },
      { from: "trace", to: "rec", label: L.grade },
      { from: "rec", to: "report", label: L.analyze },
    ],
    // On a phone each note sits inside its group, under the group's second box.
    groups: [
      { label: L.rerun, ids: narrow ? ["config", "ver", "n1"] : ["config", "ver"] },
      { label: L.regrade, ids: narrow ? ["trace", "grader", "n2"] : ["trace", "grader"] },
      { label: L.recompute, ids: narrow ? ["rec", "script", "n3"] : ["rec", "script"] },
    ],
    // The column gap leaves room for an arrow's label between two dashed groups.
    wide: {
      cols: 4, colGap: 54, rowGap: 26,
      place: {
        config: [0, 0], trace: [1, 0], rec: [2, 0], report: [3, 0],
        ver: [0, 1], grader: [1, 1], script: [2, 1],
        n1: [0, 2], n2: [1, 2], n3: [2, 2],
      },
    },
    // The chain runs down the right column; a group's label sits at its left, so no arrow
    // crosses one.
    narrow: {
      cols: 2, colGap: 14, rowGap: 40,
      place: {
        ver: [0, 0], config: [1, 0], n1: [0, 1],
        grader: [0, 2], trace: [1, 2], n2: [0, 3],
        script: [0, 4], rec: [1, 4], n3: [0, 5],
        report: [0, 6, 2],
      },
    },
    minWide: MIN_WIDE,
    equalRows: true,
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c20-chain",
  title: { en: "From an evaluation run to a report", zh: "从一次评估运行到报告" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < MIN_WIDE), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
