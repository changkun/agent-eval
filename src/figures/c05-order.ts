// The design order of an evaluation: decision, conclusion, evidence, tasks, after
// evidence-centered design (mislevy2004brief). Each step fixes some of the nine design
// variables: the decision fixes who the report is for (and the purpose of the
// evaluation fixes the configuration of the system under test); the conclusion fixes
// the construct (ECD's student model); the evidence fixes grading, metric, trials and
// statistics (the evidence model and the assembly model's precision targets); the
// tasks fix the task distribution and the environment (the task model, the assembly
// model's balance, the presentation model). The validity argument of chapter 4 checks
// the chain from the bottom; its four inferences do not pair one to one with the four
// steps (scoring checks the evidence, generalization the tasks and counts,
// extrapolation the conclusion against the task population, decision the decision). On
// a phone the four steps stand in a column, the variables beside them, and the
// validity argument is a box under them.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { C } from "bookkit/figures/lib/theme.ts";

const labels = {
  zh: {
    decision: "决策", decisionNote: "谁在哪些选项之间选，选错的代价，决策规则",
    claim: "结论", claimNote: "决策需要的那句话，能被证据否定",
    evidence: "证据", evidenceNote: "观察什么，多少才够",
    tasks: "任务", tasksNote: "什么情境能引出这些观察",
    vDecision: "报告对象", vDecisionNote: "评估目的另定被测系统配置",
    vClaim: "构念", vClaimNote: "ECD：学生模型",
    vEvidence: "评分方式、指标、试验次数、统计方法", vEvidenceNote: "ECD：证据模型，组卷模型的精度要求",
    vTasks: "任务分布、环境", vTasksNote: "ECD：任务模型，组卷与呈现模型",
    order: "设计顺序", fixes: "定下",
    validity: "效度论证（第 4 章）从评分起检查：评分查证据，概化查任务与试验数，外推查结论与任务总体，决策查决策",
    vars: "九个设计变量",
    describe: "评估的设计顺序是决策、结论、证据、任务，每一步定下一部分设计变量：决策定下报告对象，结论定下构念，证据定下评分方式、指标、试验次数和统计方法，任务定下任务分布和环境；评估目的另外定下被测系统配置。效度论证从评分往上检查这条链：评分检查证据中的评分规则，概化检查任务的抽样和证据定下的数量，外推检查结论与任务总体是否相符，决策检查决策。",
  },
  en: {
    decision: "Decision", decisionNote: "who chooses among which options, the cost of each error, the decision rule",
    claim: "Conclusion", claimNote: "the sentence the decision needs, one evidence could refute",
    evidence: "Evidence", evidenceNote: "what to observe, and how much is enough",
    tasks: "Tasks", tasksNote: "which situations draw out those observations",
    vDecision: "Audience of the report", vDecisionNote: "the purpose sets the system configuration",
    vClaim: "Construct", vClaimNote: "ECD: student model",
    vEvidence: "Grading, metric, trials, statistics", vEvidenceNote: "ECD: evidence model, the assembly model's precision targets",
    vTasks: "Task distribution, environment", vTasksNote: "ECD: task model, assembly and presentation models",
    order: "design order", fixes: "fixes",
    validity: "The validity argument (chapter 4) checks it starting from scoring: scoring checks the evidence, generalization the tasks and counts, extrapolation the conclusion against the task population, decision the decision",
    vars: "Nine design variables",
    describe: "An evaluation is designed in the order decision, conclusion, evidence, tasks, and each step fixes some design variables: the decision fixes the audience of the report, the conclusion the construct, the evidence the grading, metric, trials and statistics, the tasks the task distribution and environment; the purpose of the evaluation fixes the configuration of the system under test. The validity argument checks the chain from the bottom: scoring checks the evidence's scoring rules, generalization the sampling of tasks and the counts the evidence sets, extrapolation whether the conclusion fits the task population, and decision the decision.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  const stages = [
    { id: "decision", lines: n(L.decision, L.decisionNote), role: "emph" as const },
    { id: "claim", lines: n(L.claim, L.claimNote), role: "emph" as const },
    { id: "evidence", lines: n(L.evidence, L.evidenceNote), role: "emph" as const },
    { id: "tasks", lines: n(L.tasks, L.tasksNote), role: "emph" as const },
  ];
  const vars = [
    { id: "vDecision", lines: n(L.vDecision, L.vDecisionNote), role: "data" as const },
    { id: "vClaim", lines: n(L.vClaim, L.vClaimNote), role: "data" as const },
    { id: "vEvidence", lines: n(L.vEvidence, L.vEvidenceNote), role: "data" as const },
    { id: "vTasks", lines: n(L.vTasks, L.vTasksNote), role: "data" as const },
  ];
  const down = [
    { from: "decision", to: "vDecision" },
    { from: "claim", to: "vClaim" },
    { from: "evidence", to: "vEvidence" },
    { from: "tasks", to: "vTasks" },
  ];
  const order = [
    { from: "decision", to: "claim" },
    { from: "claim", to: "evidence" },
    { from: "evidence", to: "tasks" },
  ];
  if (narrow) {
    return {
      nodes: [...stages, ...vars, { id: "validity", lines: [{ s: L.validity }], role: "ghost" }],
      edges: [...order, ...down],
      groups: [{ label: L.vars, ids: ["vDecision", "vClaim", "vEvidence", "vTasks"] }],
      wide: { cols: 2, place: {} },
      narrow: {
        cols: 2, colGap: 22, rowGap: 26,
        place: {
          decision: [0, 0], vDecision: [1, 0], claim: [0, 1], vClaim: [1, 1],
          evidence: [0, 2], vEvidence: [1, 2], tasks: [0, 3], vTasks: [1, 3], validity: [0, 4, 2],
        },
      },
      minWide: 100000,
    };
  }
  return {
    nodes: [...stages, ...vars],
    edges: [...order, ...down, { from: "tasks", to: "decision", label: L.validity, dashed: true, color: C.ink2, route: "above" }],
    groups: [{ label: L.vars, ids: ["vDecision", "vClaim", "vEvidence", "vTasks"] }],
    wide: {
      cols: 4, colGap: 34, rowGap: 40,
      place: { decision: [0, 0], claim: [1, 0], evidence: [2, 0], tasks: [3, 0], vDecision: [0, 1], vClaim: [1, 1], vEvidence: [2, 1], vTasks: [3, 1] },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c05-order",
  title: { en: "Designing back from the decision", zh: "从决策倒推的设计顺序" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, (st as State<P>).w < 600), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
