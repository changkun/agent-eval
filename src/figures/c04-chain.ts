// The validity argument as a chain of four inferences: scoring, generalization,
// extrapolation, decision. Each column is one step: what it infers from what (top),
// the checklist condition and the main kind of validity evidence that back it (middle,
// the same entries as the chapter's mapping table), and the threats that most often
// break it (bottom). The arrows run along the top row, because each step's conclusion is
// the next step's premise.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";

const labels = {
  zh: {
    score: "评分", scoreFrom: "轨迹与终态 → 试验的分数",
    gen: "概化", genFrom: "这些任务上的平均分 → 同类任务上的期望分数",
    ext: "外推", extFrom: "同类任务上的表现 → 构念",
    dec: "决策", decFrom: "对能力的判断 → 一个决策",
    checklist: "清单", evidence: "证据",
    scoreChk: "结果效度", scoreEv: "作答过程",
    genChk: "报告项：防污染措施、置信区间", genEv: "内部结构（含信度系数）",
    extChk: "任务效度", extEv: "测验内容；与其他变量的关系",
    decChk: "无", decEv: "使用后果",
    threats: "常见威胁",
    scoreTh: "测试过宽或过窄；评分漏洞；基础设施故障",
    genTh: "任务太少；训练污染；harness 覆盖不足",
    extTh: "构念代表不足；构念无关方差",
    decTh: "差异小于误差；用途错配；分数成为目标",
    describe: "效度论证的四步推理：评分、概化、外推、决策。每一步下方列出支持它的清单条件与效度证据，以及常见的效度威胁；前一步的结论是后一步的前提。",
  },
  en: {
    score: "Scoring", scoreFrom: "transcript and final state → trial score",
    gen: "Generalization", genFrom: "mean over these tasks → expected score on such tasks",
    ext: "Extrapolation", extFrom: "performance on such tasks → the construct",
    dec: "Decision", decFrom: "judgment of capability → a decision",
    checklist: "Checklist", evidence: "Evidence",
    scoreChk: "outcome validity", scoreEv: "response processes",
    genChk: "reporting: contamination measures, confidence intervals", genEv: "internal structure (including reliability coefficients)",
    extChk: "task validity", extEv: "test content; relations to other variables",
    decChk: "none", decEv: "consequences of testing",
    threats: "Common threats",
    scoreTh: "tests too loose or too strict; grader exploits; infrastructure failures",
    genTh: "too few tasks; training contamination; too few harnesses covered",
    extTh: "construct covered only in part; variance irrelevant to the construct",
    decTh: "differences below the error; use for another purpose; the score as a target",
    describe: "The four inferences of a validity argument: scoring, generalization, extrapolation, decision. Under each step are the checklist condition and the validity evidence that back it, and the threats that most often break it; each step's conclusion is the next step's premise.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const step = (name: string, from: string) => [{ s: name, kind: "name" as const }, { s: from, kind: "note" as const }];
  const ev = (chk: string, s: string) => [
    { s: L.checklist, kind: "note" as const }, { s: chk, kind: "plain" as const, size: 12 },
    { s: L.evidence, kind: "note" as const }, { s, kind: "plain" as const, size: 12 },
  ];
  const th = (s: string) => [{ s: L.threats, kind: "note" as const }, { s, kind: "plain" as const, size: 12 }];
  const ids = ["score", "gen", "ext", "dec"] as const;
  const from = { score: L.scoreFrom, gen: L.genFrom, ext: L.extFrom, dec: L.decFrom };
  const chks = { score: L.scoreChk, gen: L.genChk, ext: L.extChk, dec: L.decChk };
  const evs = { score: L.scoreEv, gen: L.genEv, ext: L.extEv, dec: L.decEv };
  const ths = { score: L.scoreTh, gen: L.genTh, ext: L.extTh, dec: L.decTh };
  const wide: Record<string, [number, number]> = {};
  const narrow: Record<string, [number, number]> = {};
  ids.forEach((id, i) => {
    wide[id] = [i, 0]; wide[`${id}-ev`] = [i, 1]; wide[`${id}-th`] = [i, 2];
    narrow[id] = [0, i]; narrow[`${id}-ev`] = [1, i]; narrow[`${id}-th`] = [2, i];
  });
  return {
    nodes: ids.flatMap((id) => [
      { id, lines: step(L[id], from[id]), role: "emph" as const },
      { id: `${id}-ev`, lines: ev(chks[id], evs[id]), role: "data" as const },
      { id: `${id}-th`, lines: th(ths[id]), role: "ghost" as const },
    ]),
    edges: [
      { from: "score", to: "gen" },
      { from: "gen", to: "ext" },
      { from: "ext", to: "dec" },
    ],
    wide: { cols: 4, place: wide, rowGap: 16 },
    narrow: { cols: 3, place: narrow, colGap: 10, rowGap: 26 },
    minWide: 600,
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c04-chain",
  title: { en: "The validity argument as a chain of inferences", zh: "效度论证的推理链" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
