// Correcting a judge model's success rate for its two error rates: a constructed model,
// not a fit to any judge. A system truly succeeds with probability p; the judge passes a
// truly failed trial with probability FPR and fails a truly successful one with
// probability FNR, so it reports m = p(1 - FNR) + (1 - p)FPR. The test set has n = 300
// independent trials (one system, 60 tasks, 5 trials each, treated as independent here);
// the calibration sample has k trials drawn at random and labelled by a person, about
// (1 - p)k of them failures and pk successes. All quantities are expected values: the
// figure shows where the estimates centre and how wide their 95% intervals are, not one
// random draw.
//
// Rows: the true rate; the judge's rate with a Wilson interval on n trials; the corrected
// rate (m - FPR) / (1 - FPR - FNR) with the error rates known, whose delta-method
// variance is m(1 - m)/n / J^2 with J = 1 - FPR - FNR; and with the error rates estimated
// from k calibration trials, which adds (1 - p)FPR(1 - FPR)/k + p FNR(1 - FNR)/k inside
// the bracket (chapter 11's advanced section derives both). When FPR + FNR >= 1 the
// judge's verdicts no longer rise with the truth and the correction is undefined.
// The lower panel holds the ratio of FPR to FNR fixed and varies their sum, showing the
// half-width of both corrected intervals; the dot is the current setting.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { curve, frame, frameAxes, legend } from "bookkit/figures/lib/plot.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { rowGrid, textBox } from "./lib/charts.ts";

const N = 300;
const Z = 1.96;
const SMALL = 10;

type P = { p: number; fpr: number; fnr: number; k: number };

export function model(p: P) {
  const m = p.p * (1 - p.fnr) + (1 - p.p) * p.fpr;
  const J = 1 - p.fpr - p.fnr;
  const [mlo, mhi] = wilson(Math.round(m * N), N);
  const vTest = (m * (1 - m)) / N;
  const vCal = ((1 - p.p) * p.fpr * (1 - p.fpr) + p.p * p.fnr * (1 - p.fnr)) / p.k;
  const defined = J > 0;
  return {
    m, J, mlo: Math.min(mlo, m), mhi: Math.max(mhi, m), defined,
    disagree: (1 - p.p) * p.fpr + p.p * p.fnr,
    hKnown: defined ? (Z * Math.sqrt(vTest)) / J : Infinity,
    hCal: defined ? (Z * Math.sqrt(vTest + vCal)) / J : Infinity,
    k0: (1 - p.p) * p.k, k1: p.p * p.k,
  };
}

const labels = {
  zh: {
    truth: "真实成功率", judge: "评审模型给出的成功率", known: "校正后，错误率已知", cal: "校正后，错误率由标注估计",
    nTest: "n = 300", nCal: "k = {k}",
    x: "成功率（点为期望值，线为 95% 区间）",
    undefined: "无定义：假阳性率 + 假阴性率 ≥ 100%",
    sum: "假阳性率 + 假阴性率（保持两者之比）", half: "区间半宽",
    lineKnown: "错误率已知", lineCal: "标注 k 次",
    read: "真实成功率 {p}；评审模型的假阳性率 {fpr}、假阴性率 {fnr}，给出的成功率是 {m}，偏了 {bias} 个百分点；它与人的判定不一致的比例是 {dis}。300 次试验上它的 95% 区间是 {mlo} 到 {mhi}，{covers}。",
    covers: "包含真实值", misses: "不包含真实值",
    readOk: "校正后：错误率已知时半宽 {h0} 个百分点；人工标注 {k} 次（人判为失败约 {k0} 次、成功约 {k1} 次）时半宽 {hk} 个百分点。",
    readSmall: "其中一组不到 10 次，那一类错误率几乎估计不出来，近似也不可靠；这时按评审模型的判定分层抽取校准样本。",
    readUndef: "假阳性率与假阴性率之和不小于 100%：评审模型判为成功的比例不再随真实成功率上升，校正没有定义。",
    over: "超过 50",
    readWide: "区间覆盖 0 到 100% 的全部，校正后的成功率不提供任何信息。",
    describe: "构造的模型：真实成功率 {p}，评审模型的假阳性率 {fpr}、假阴性率 {fnr} 时，它给出的成功率是 {m}。{rest}",
    descOk: "按两个错误率校正后，错误率已知时 95% 区间的半宽是 {h0} 个百分点，由 {k} 次人工标注估计错误率时是 {hk} 个百分点；两者之和越接近 100%，区间越宽。",
    descUndef: "两个错误率之和不小于 100%，校正没有定义。",
  },
  en: {
    truth: "true success rate", judge: "success rate by the judge model", known: "corrected, error rates known", cal: "corrected, rates from k trials",
    nTest: "n = 300", nCal: "k = {k}",
    x: "Success rate (dot: expected value; line: 95% interval)",
    undefined: "undefined: FPR + FNR ≥ 100%",
    sum: "FPR + FNR (their ratio held fixed)", half: "Interval half-width",
    lineKnown: "error rates known", lineCal: "k trials annotated",
    read: "True success rate {p}; with a false positive rate of {fpr} and a false negative rate of {fnr} the judge model gives {m}, off by {bias} points, and disagrees with a person on {dis} of trials. Its 95% interval over 300 trials runs from {mlo} to {mhi} and {covers}.",
    covers: "contains the true value", misses: "misses the true value",
    readOk: " Corrected: the half-width is {h0} points with the error rates known, and {hk} points with {k} trials annotated by hand (about {k0} judged failed and {k1} successful by the person).",
    readSmall: " One group has fewer than 10 trials, so that error rate can hardly be estimated and the approximation fails; draw the calibration sample stratified by the judge model's verdict instead.",
    readUndef: " The two error rates sum to 100% or more: the proportion the judge model passes no longer rises with the true rate, and no correction exists.",
    over: "over 50",
    readWide: " The interval then covers all of 0 to 100%, and the corrected rate carries no information.",
    describe: "A constructed model: with a true success rate of {p}, a false positive rate of {fpr} and a false negative rate of {fnr}, the judge model gives {m}. {rest}",
    descOk: "Corrected for the two error rates, the 95% interval has a half-width of {h0} points with the rates known and {hk} points with the rates estimated from {k} trials annotated by hand; the closer their sum comes to 100%, the wider the interval.",
    descUndef: "The two error rates sum to 100% or more and no correction exists.",
  },
};

const params = {
  p: { kind: "range", label: { en: "True success rate", zh: "真实成功率" }, min: 0.02, max: 0.98, default: 0.45, step: 0.01, percent: true },
  fpr: { kind: "range", label: { en: "Judge model's false positive rate", zh: "评审模型的假阳性率" }, min: 0, max: 0.6, default: 0.1, step: 0.01, percent: true },
  fnr: { kind: "range", label: { en: "Judge model's false negative rate", zh: "评审模型的假阴性率" }, min: 0, max: 0.6, default: 0.07, step: 0.01, percent: true },
  k: { kind: "range", label: { en: "Trials annotated by hand, k", zh: "人工标注的试验数 k" }, min: 20, max: 1000, default: 50, step: 10 },
} as const;

// Half-widths past 50 points are printed as such: the interval then covers all of 0 to 100%.
const pp = (v: number, over: string) => (v >= 0.5 ? over : (v * 100).toFixed(1));

function vars(p: P, lang: Lang) {
  const L = labels[lang], o = model(p);
  const covers = o.mlo <= p.p && p.p <= o.mhi;
  return {
    p: pct(p.p), fpr: pct(p.fpr), fnr: pct(p.fnr), m: pct(o.m, 1), bias: ((o.m - p.p) * 100).toFixed(1).replace("-", "−"),
    dis: pct(o.disagree, 1), mlo: pct(o.mlo, 1), mhi: pct(o.mhi, 1), covers: covers ? L.covers : L.misses,
    h0: pp(o.hKnown, L.over), hk: pp(o.hCal, L.over), k: p.k, k0: p.k - Math.round(o.k1), k1: Math.round(o.k1),
  };
}

function readText(p: P, lang: Lang): string {
  const L = labels[lang], o = model(p), v = vars(p, lang);
  let s = tpl(L.read, v);
  if (!o.defined) return s + L.readUndef;
  s += tpl(L.readOk, v);
  if (o.hCal >= 0.5) s += L.readWide;
  if (p.k - Math.round(o.k1) < SMALL || Math.round(o.k1) < SMALL) s += L.readSmall;
  return s.replace(/半宽 超过/g, "半宽超过");
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, o = model(p);
  const out: string[] = [];
  const lay = rows({ w: W, top: 8, n: 4, gutter: 196, noteGutter: 64, rowH: 30, narrowRowH: 40 });
  const x = linear([0, 1], [lay.left, lay.right]);
  // The gridlines go per row on a phone, clear of the names above the marks, and stop
  // short of the words written across the rows when the correction is undefined.
  const count = lay.narrow ? 4 : 10;
  const undefinedBoxes = o.defined ? [] : [2, 3].map((i) => textBox(x(0.5), lay.cy(i) + 4, L.undefined, TYPE.small, "middle"));
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4, undefinedBoxes));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, count, format: (v) => pct(v) }));
  const names = [L.truth, L.judge, L.known, L.cal];
  const notes = ["", L.nTest, "", tpl(L.nCal, { k: p.k })];
  names.forEach((nm, i) => out.push(lay.label(i, nm, { note: notes[i] || undefined, strong: i === 3 })));
  const interval = (i: number, mid: number, half: number | [number, number], color: string) => {
    const cy = lay.cy(i);
    const [lo, hi] = Array.isArray(half) ? half : [mid - half, mid + half];
    const x1 = x(Math.max(0, lo)), x2 = x(Math.min(1, hi));
    const parts = [el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": 2.2, "stroke-linecap": "round" })];
    if (lo >= 0) parts.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    if (hi <= 1) parts.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    parts.push(el("circle", { cx: x(mid), cy, r: 4.6, fill: color, stroke: C.paper, "stroke-width": 1.5 }));
    return g({}, ...parts);
  };
  const tx = x(p.p);
  // The true rate as a short dashed mark on each row, so the line never crosses a row's
  // name (on a phone the names sit above the rows).
  for (let i = 0; i < (o.defined ? 4 : 2); i++) out.push(el("line", { x1: tx, x2: tx, y1: lay.cy(i) - 9, y2: lay.cy(i) + 9, stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "3 2" }));
  out.push(el("circle", { cx: tx, cy: lay.cy(0), r: 5, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
  out.push(interval(1, o.m, [o.mlo, o.mhi], R.grader));
  if (o.defined) {
    out.push(interval(2, p.p, o.hKnown, R.s3));
    out.push(interval(3, p.p, o.hCal, R.sut));
  } else {
    for (const i of [2, 3]) out.push(text(x(0.5), lay.cy(i) + 4, L.undefined, { "text-anchor": "middle", "font-size": TYPE.small, class: "fig-t-strong" }));
  }

  // Lower panel: half-width against FPR + FNR, ratio held fixed.
  const s0 = p.fpr + p.fnr, share = s0 > 0 ? p.fpr / s0 : 0.5;
  const lg = legend(8, lay.bottom + 58, W - 16, [
    { kind: "line", color: R.s3, label: L.lineKnown },
    { kind: "line", color: R.sut, label: L.lineCal },
  ]);
  out.push(lg.svg);
  const fo = { w: W, top: lay.bottom + 58 + lg.height + 4, height: W < 480 ? 140 : 160, xDomain: [0, 1] as [number, number], yDomain: [0, 0.5] as [number, number], xTitle: L.sum, yTitle: L.half, yFormat: (v: number) => pct(v) };
  // Room for the last x tick ("100%") on the right, and for the y title on a phone.
  const f = frame({ ...fo, left: frame(fo).left + (W < 480 ? 8 : 0), right: W - 24 });
  out.push(frameAxes(f, { xTitle: L.sum, yTitle: L.half, yFormat: (v) => pct(v), xFormat: (v) => pct(v) }));
  const xs: number[] = [];
  for (let s = 0; s <= 0.985; s += 0.005) xs.push(s);
  const at = (s: number) => model({ ...p, fpr: share * s, fnr: (1 - share) * s });
  const cap = (v: number) => Math.min(0.5, v);
  out.push(curve(f, xs, xs.map((s) => cap(at(s).hKnown)), { stroke: R.s3 }));
  out.push(curve(f, xs, xs.map((s) => cap(at(s).hCal)), { stroke: R.sut }));
  if (o.defined && o.hCal <= 0.5) {
    out.push(el("circle", { cx: f.x(Math.min(1, s0)), cy: f.y(o.hCal), r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  } else {
    out.push(el("line", { x1: f.x(Math.min(1, s0)), x2: f.x(Math.min(1, s0)), y1: f.top, y2: f.bottom, stroke: R.sut, "stroke-dasharray": "3 3" }));
  }
  const ro = readout(readText(p, lang), W - 16, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], v = vars(st.p, lang), o = model(st.p);
  return tpl(L.describe, { ...v, rest: o.defined ? tpl(L.descOk, v) : L.descUndef }).replace(/半宽 超过/g, "半宽超过");
}

export default defineFigure({
  name: "c11-correct",
  title: { en: "Correcting a success rate for the judge model's error rates", zh: "按评审模型的两个错误率校正成功率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    rare: (p) => ({ ...p, p: 0.05, k: 50 }),
    poor: (p) => ({ ...p, fpr: 0.35, fnr: 0.3, k: 200 }),
    undefined: (p) => ({ ...p, fpr: 0.55, fnr: 0.5 }),
  },
});
