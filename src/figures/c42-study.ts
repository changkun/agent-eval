// A study that collects pairs of offline score and deployment result (chapter 42). Each
// unit (a system version, or a customer or deployment site) goes two ways: an offline
// evaluation run gives its offline score with an interval, and the deployment (a staged
// rollout or a field trial) gives its deployment result with an interval, with the task
// mix and dates recorded on both sides. Only versions that pass the offline gate are
// deployed, which narrows the range of offline scores among the pairs. Each unit is one
// row of the pair table; the analysis gives the rank correlation with its interval and
// how far the two sides' reliabilities lower it. Dashed: the other kind of pair, a
// predictor that gives each deployment task a predicted success rate before deployment,
// checked task by task against the results afterwards.
//
// On a phone the offline scores reach the pair table down a lane on the right and the
// per-task results reach the task check down a lane on the left.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    unit: "系统版本", unitNote: "一对的单位；​也可以是​一个客户​或一个部署点；​前后版本​共用代码，​不算独立",
    off: "离线评估运行", offNote: "固定的任务集；​离线分数​及其区间；​记下日期",
    gate: "上线门槛", gateNote: "过了才上线；​上线版本的​离线分数​挤在一段里",
    dep: "部署", depNote: "分阶段上线​或实地对照实验；​部署结果​及其区间；​记下任务构成​和日期",
    table: "成对表", tableNote: "每个单位一行：​两边的分数、​区间、​任务构成和日期",
    ana: "分析", anaNote: "秩相关​及其区间；​按两边的信度​看相关​被压低多少；​对数够不够",
    pred: "预测模型", predNote: "部署前​给每个部署任务​一个预测的成功率",
    check: "逐任务对照", checkNote: "按预测值分档，​比较预测与实际；​对照事先声明的​误差界限",
    score: "离线分数", pass: "过了门槛", offHalf: "离线一半", depHalf: "部署一半", perTask: "逐任务结果", predicted: "预测",
    describe: "一项收集成对数据的研究。每个单位（一个系统版本，也可以是一个客户或部署点）走两条路：离线评估运行给出离线分数及其区间；过了上线门槛的才进入部署，部署（分阶段上线或实地对照实验）给出部署结果及其区间，两边都记下任务构成和日期。每个单位在成对表里占一行，分析给出秩相关及其区间，并按两边的信度看相关被压低了多少。虚线是另一种对：预测模型在部署前给每个部署任务一个预测的成功率，部署后逐任务对照，看误差是否在事先声明的界限之内。",
  },
  en: {
    unit: "System version", unitNote: "the unit of a pair; also a customer or a deployment site; successive versions share code and are not independent",
    off: "Offline evaluation run", offNote: "a fixed task set; offline score with its interval; dates recorded",
    gate: "Release gate", gateNote: "only versions that pass are deployed; their offline scores crowd into a narrow range",
    dep: "Deployment", depNote: "staged rollout or controlled field trial; deployment result with its interval; task mix and dates recorded",
    table: "Pair table", tableNote: "one row per unit: both scores, intervals, task mix, and dates",
    ana: "Analysis", anaNote: "rank correlation with its interval; how far the two reliabilities lower it; whether there are enough pairs",
    pred: "Predictor", predNote: "before deployment, a predicted success rate for each deployment task",
    check: "Task-by-task check", checkNote: "bin by prediction and compare predicted with actual; against an error bound declared in advance",
    score: "offline score", pass: "passed", offHalf: "offline half", depHalf: "deployment half", perTask: "per-task results", predicted: "predictions",
    describe: "A study that collects paired data. Each unit (a system version, or a customer or deployment site) goes two ways: an offline evaluation run gives the offline score with its interval; units that pass the release gate are deployed, and the deployment (staged rollout or controlled field trial) gives the deployment result with its interval, with the task mix and dates recorded on both sides. Each unit is one row of the pair table; the analysis gives the rank correlation with its interval and how far the two sides' reliabilities lower it. Dashed: the other kind of pair, a predictor that gives each deployment task a predicted success rate before deployment, checked task by task afterwards against an error bound declared in advance.",
  },
};

type P = Record<string, never>;
const MIN_WIDE = 640;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note, kind: "note" as const }];
  const edges: Edge[] = [
    { from: "unit", to: "off" },
    { from: "off", to: "gate", label: narrow ? undefined : L.score },
    { from: "gate", to: "dep", label: narrow ? undefined : L.pass },
    { from: "off", to: "table", label: narrow ? undefined : L.offHalf, route: narrow ? "right" : "auto" },
    { from: "dep", to: "table", label: narrow ? undefined : L.depHalf },
    { from: "table", to: "ana" },
    { from: "pred", to: "check", label: L.predicted, dashed: true },
    { from: "dep", to: "check", label: narrow ? undefined : L.perTask, dashed: true, route: narrow ? "left" : "auto" },
  ];
  return {
    nodes: [
      { id: "unit", lines: n(L.unit, L.unitNote), role: "sut" },
      { id: "off", lines: n(L.off, L.offNote), role: "env" },
      { id: "gate", lines: n(L.gate, L.gateNote), role: "plain" },
      { id: "dep", lines: n(L.dep, L.depNote), role: "human" },
      { id: "table", lines: n(L.table, L.tableNote), role: "data" },
      { id: "ana", lines: n(L.ana, L.anaNote), role: "grader" },
      { id: "pred", lines: n(L.pred, L.predNote), role: "ghost" },
      { id: "check", lines: n(L.check, L.checkNote), role: "grader" },
    ],
    edges,
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 50, rowGap: 42,
      place: {
        unit: [0, 0], off: [1, 0], gate: [2, 0], dep: [3, 0],
        table: [1, 1, 2],
        ana: [0, 2, 2], pred: [2, 2], check: [3, 2],
      },
    },
    narrow: {
      cols: 2, colGap: 34, rowGap: 34,
      place: {
        unit: [0, 0], off: [1, 0],
        dep: [0, 1], gate: [1, 1],
        table: [0, 2, 2],
        ana: [0, 3, 2],
        check: [0, 4], pred: [1, 4],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c42-study",
  title: { en: "A study that collects paired data", zh: "一项收集成对数据的研究" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < MIN_WIDE), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
