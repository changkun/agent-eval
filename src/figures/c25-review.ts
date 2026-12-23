// Two ways to count a code-review agent's precision and recall, and what its false alarms
// cost. The numbers are the book's illustration, not a measurement: 100 pull requests
// whose reference labels hold 120 issues, and two agents. Agent A is cautious: 60 comments,
// 30 of which match a labelled issue. Agent B is talkative: 150 comments, 42 of which
// match. The rest of each agent's comments (30 and 108) match no label; a share v of them
// is in fact valid (a real issue the labels missed), the rest are false alarms.
//
// Counting only against the labels (ReviewBench's "grounded" metrics), precision is
// matched / comments and recall is matched / 120. Counting the valid unlabelled findings
// too ("augmented"), precision is (matched + v·unlabelled) / comments and recall is
// (matched + v·unlabelled) / (120 + v·unlabelled): the denominator of recall grows by what
// each agent itself found, so two agents' augmented recalls have different denominators.
// The plot shows the chosen metric for both agents as v runs from 0 to 1, the grounded
// value as a dashed line, and the reader's v as a vertical line. Under it, each agent's
// comments as a bar: matched, unlabelled but valid, false alarm; and the reviewer minutes
// the false alarms take at c minutes each. In practice v is itself estimated, usually by a
// judge model reading the unlabelled findings, with its own error rates.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { frame, frameAxes, curve, legend } from "bookkit/figures/lib/plot.ts";
import { TITLE_MIN, yTitleOffset } from "bookkit/figures/lib/axis.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { measure } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

const GOLD = 120;
const AGENTS = [
  { key: "A", comments: 60, matched: 30, color: R.sut },
  { key: "B", comments: 150, matched: 42, color: R.s2 },
] as const;

const labels = {
  zh: {
    x: "标注之外的发现中有效的比例 v", yP: "精确率", yR: "召回率",
    nameA: "A（谨慎）", nameB: "B（话多）", aug: "计入标注外的有效发现", grd: "只按已有标注（虚线）",
    matched: "命中标注", valid: "标注外但有效", fa: "误报",
    bars: "每 100 个合并请求的意见（条）", note: "误报 {f} 条，{m} 分钟",
    illus: "为说明而设的数字：100 个合并请求，标注里有 120 个问题",
    readP: "v = {v} 时，A 的精确率只按标注算是 {ga}，计入有效发现是 {aa}；B 是 {gb} 与 {ab}。",
    readR: "v = {v} 时，A 的召回率只按标注算是 {ga}，计入有效发现是 {aa}（分母 {da}）；B 是 {gb} 与 {ab}（分母 {db}）。两个分母不同，计入有效发现的召回率不能在 A 与 B 之间直接比。",
    readR0: "v = {v} 时，标注之外没有有效发现，两种算法相同：A 的召回率是 {ga}，B 是 {gb}，分母都是 {da}。v 大于 0 时，各自的分母随自己的有效发现变大。",
    readCost: "每条误报按 {c} 分钟算，评审者每 100 个合并请求在误报上花去：A {ma} 分钟，B {mb} 分钟。",
    describe: "为说明而设的代码评审例子：A 发 60 条评论，30 条命中标注；B 发 150 条，42 条命中。v = {v} 时，A 的{metric}只按标注算是 {ga}，计入标注外的有效发现是 {aa}；B 是 {gb} 与 {ab}。每条误报 {c} 分钟，A 的误报花去 {ma} 分钟，B 花去 {mb} 分钟。",
    p: "精确率", r: "召回率", min: "{n}",
  },
  en: {
    x: "Share v of outside findings that are valid", yP: "Precision", yR: "Recall",
    nameA: "A (cautious)", nameB: "B (talkative)", aug: "valid findings outside the annotations counted", grd: "against the annotations only (dashed)",
    matched: "hits an annotation", valid: "outside but valid", fa: "false alarm",
    bars: "Comments per 100 pull requests", note: "{f} false alarms, {m} min",
    illus: "Illustration: 100 pull requests, 120 annotations",
    readP: "At v = {v}, A's precision is {ga} against the annotations and {aa} with the valid findings counted; B's is {gb} and {ab}.",
    readR: "At v = {v}, A's recall is {ga} against the annotations and {aa} with the valid findings counted (denominator {da}); B's is {gb} and {ab} (denominator {db}). The denominators differ, so the expanded recalls of A and B cannot be compared directly.",
    readR0: "At v = {v} there are no valid findings outside the annotations, so the two ways of counting agree: A's recall is {ga}, B's is {gb}, both over {da}. Above 0 each denominator grows with that agent's own valid findings.",
    readCost: "At {c} minutes per false alarm, the reviewers spend per 100 pull requests: A {ma} minutes, B {mb} minutes.",
    describe: "A code review example set for illustration: A makes 60 comments, 30 of which hit an annotation; B makes 150, 42 of which are hits. At v = {v}, A's {metric} is {ga} against the annotations and {aa} with the valid findings outside them counted; B's is {gb} and {ab}. At {c} minutes per false alarm, A's false alarms take {ma} minutes and B's {mb}.",
    p: "precision", r: "recall", min: "{n}",
  },
};

const params = {
  metric: {
    kind: "choice", label: { en: "Metric", zh: "指标" }, default: "precision", control: "buttons",
    options: [
      { value: "precision", label: { en: "Precision", zh: "精确率" } },
      { value: "recall", label: { en: "Recall", zh: "召回率" } },
    ],
  },
  v: { kind: "range", label: { en: "Share v of the findings outside the annotations that are valid", zh: "标注之外的发现中有效的比例 v" }, min: 0, max: 1, default: 0.4, step: 0.05, percent: true },
  c: { kind: "range", label: { en: "Reviewer minutes per false alarm c", zh: "每条误报耗费评审者的分钟数 c" }, min: 0, max: 10, default: 3, step: 0.5 },
} as const;

type P = { metric: "precision" | "recall"; v: number; c: number };
type A = (typeof AGENTS)[number];

export function counts(a: A, v: number) {
  const un = a.comments - a.matched, valid = v * un, fa = un - valid;
  return {
    un, valid, fa,
    gP: a.matched / a.comments, aP: (a.matched + valid) / a.comments,
    gR: a.matched / GOLD, aR: (a.matched + valid) / (GOLD + valid), den: GOLD + valid,
  };
}

const num = (x: number) => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(1));

function vars(p: P, lang: Lang) {
  const [a, b] = AGENTS.map((x) => counts(x, p.v));
  const rec = p.metric === "recall";
  return {
    v: pct(p.v), c: num(p.c), metric: rec ? labels[lang].r : labels[lang].p,
    ga: pct(rec ? a.gR : a.gP, 1), aa: pct(rec ? a.aR : a.aP, 1), gb: pct(rec ? b.gR : b.gP, 1), ab: pct(rec ? b.aR : b.aP, 1),
    da: num(a.den), db: num(b.den), ma: num(a.fa * p.c), mb: num(b.fa * p.c),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, rec = p.metric === "recall";
  const narrow = W < 480;
  const out: string[] = [];
  out.push(text(8, 12, L.illus, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const lg = legend(8, 32, W - 16, [
    { kind: "line", color: R.sut, label: `${L.nameA}` },
    { kind: "line", color: R.s2, label: `${L.nameB}` },
    { kind: "line", color: C.ink2, label: L.aug },
    { kind: "dash", color: C.ink2, label: L.grd },
  ]);
  out.push(lg.svg);
  const top = 32 + lg.height + 6;
  const yT = rec ? L.yR : L.yP;
  // The y title clears the tick labels at every width (the engine's narrow default sits a
  // few pixels short of that), and the last x tick label stays inside the figure.
  const yfmt = (v: number) => pct(v);
  const height = narrow ? 170 : 200;
  const left = 52 + yTitleOffset({ scale: linear([0, 1], [top + height, top]), count: 4, format: yfmt }) - TITLE_MIN;
  const f = frame({ w: W, top, height, xDomain: [0, 1], yDomain: [0, 1], xTitle: L.x, yTitle: yT, yFormat: yfmt, left, right: W - 22 });
  out.push(frameAxes(f, { xTitle: L.x, yTitle: yT, xFormat: (v) => pct(v), yFormat: (v) => pct(v) }));
  const xs = Array.from({ length: 101 }, (_, i) => i / 100);
  for (const a of AGENTS) {
    const c0 = counts(a, 0);
    const g0 = rec ? c0.gR : c0.gP;
    out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(g0), y2: f.y(g0), stroke: a.color, "stroke-width": 1.6, "stroke-dasharray": "5 4" }));
    out.push(curve(f, xs, xs.map((v) => { const c = counts(a, v); return rec ? c.aR : c.aP; }), { stroke: a.color, "stroke-width": 2.2 }));
  }
  const vx = f.x(p.v);
  out.push(el("line", { x1: vx, x2: vx, y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-dasharray": "3 3" }));
  for (const a of AGENTS) {
    const c = counts(a, p.v);
    out.push(el("circle", { cx: vx, cy: f.y(rec ? c.aR : c.aP), r: 4.6, fill: a.color, stroke: C.paper, "stroke-width": 1.5 }));
  }

  // The comment bars.
  let y = f.bottom + 56;
  out.push(text(8, y, L.bars, { "font-size": TYPE.small, class: "fig-t-strong" }));
  y += 10;
  const lg2 = legend(8, y + 12, W - 16, [
    { kind: "band", color: R.ok, label: L.matched },
    { kind: "band", color: C.c7, label: L.valid },
    { kind: "band", color: R.fail, label: L.fa },
  ]);
  out.push(lg2.svg);
  y += lg2.height + 8;
  const nameW = narrow ? 0 : Math.max(measure(L.nameA, TYPE.body), measure(L.nameB, TYPE.body)) + 16;
  // Wide enough for the longest note, 108 false alarms at 10 minutes each.
  const noteW = narrow ? 0 : Math.max(150, lang === "en" ? measure(tpl(L.note, { f: "102.6", m: "1026" }), TYPE.small) + 16 : 0);
  const bx0 = 8 + nameW, bx1 = W - 8 - noteW;
  const bx = linear([0, 150], [bx0, bx1]);
  for (const a of AGENTS) {
    const c = counts(a, p.v);
    const nm = a.key === "A" ? L.nameA : L.nameB;
    const note = tpl(L.note, { f: num(c.fa), m: num(c.fa * p.c) });
    if (narrow) {
      out.push(text(8, y + 10, `${nm} · ${note}`, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
      y += 16;
    } else {
      out.push(text(8, y + 12, nm, { "font-size": TYPE.body, class: "fig-t-muted" }));
      out.push(text(bx1 + 10, y + 12, note, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
    }
    const segs: [number, string][] = [[a.matched, R.ok], [c.valid, C.c7], [c.fa, R.fail]];
    let acc = 0;
    for (const [n, col] of segs) {
      if (n > 1e-9) out.push(el("rect", { x: bx(acc), y: y + 2, width: bx(acc + n) - bx(acc), height: 14, fill: col, "fill-opacity": 0.75 }));
      acc += n;
    }
    y += 26;
  }
  const V = vars(p, lang);
  const ro = readoutNum(tpl(rec ? (p.v > 1e-9 ? L.readR : L.readR0) : L.readP, V) + (lang === "zh" ? "" : " ") + tpl(L.readCost, V), W, y + 14);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c25-review",
  title: { en: "Two ways of counting for a code review agent, and the cost of false alarms", zh: "代码评审 agent 的两种算法与误报的代价" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
