// What a hand check of n claims can tell (constructed numbers, for illustration). A
// reader samples one claim from each of n reports at random and checks it against its
// source and the execution log, so the n checks are independent and the count of
// unsupported claims k follows a binomial distribution with the true rate p the reader
// sets. Each row is one possible count k: its 95% interval for the rate (chapter 14's
// rule: the exact Clopper-Pearson interval when k or n - k is 0 to 2, dashed; Wilson
// otherwise) and, on the right, the chance of seeing exactly k. Counts with a chance
// under 0.5% are left out, except k = 0, which is always shown. The vertical line is the
// true rate; an interval that misses it is drawn in the failure color and marked with a
// cross. The readout gives the chance of seeing no unsupported claim at all, the bounds
// a reader would report after seeing none (two-sided exact and one-sided 95%), and the
// chance that the interval covers the true rate, summed over all counts.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, logGamma, wilson } from "bookkit/figures/lib/stats.ts";
import { measure } from "./lib/cards.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    head: "从 {n} 份报告里各随机抽一条论断，人工对照来源和执行日志（为说明而设）",
    k: "无依据的条数", prob: "出现的概率", axis: "无依据论断的比例：95% 区间",
    truth: "真实比例", wilson: "Wilson 区间", exact: "精确区间（0 到 2 条，或 n − 2 条以上）", miss: "区间没有盖住真实比例",
    read: "真实比例 {p}，抽 {n} 条：一条问题也看不到的概率是 {p0}。看到 0 条时，只能说比例很可能低于 {one}（单侧 95% 上限；双侧精确区间的上端是 {hi0}）。最常见的结果是 {mode} 条，95% 区间 {lo} 到 {hi}。所有可能的结果合起来，区间盖住真实比例的概率是 {cov}。",
    describe: "为说明而设：真实的无依据比例为 {p}，从 {n} 份报告里各抽一条论断检查。一条问题也看不到的概率是 {p0}；看到 0 条时精确区间上端 {hi0}，单侧 95% 上限 {one}。最常见的结果是 {mode} 条，95% 区间 {lo} 到 {hi}。",
  },
  en: {
    head: "One claim drawn at random from each of {n} reports, checked by hand against its source and the execution log (set for illustration)",
    k: "unsupported", prob: "probability", axis: "Proportion of unsupported claims: 95% interval",
    truth: "true proportion", wilson: "Wilson interval", exact: "exact interval (0 to 2 claims, or n − 2 or more)", miss: "interval does not cover the true proportion",
    read: "True proportion {p}, {n} claims checked: the probability of seeing no problem at all is {p0}. After seeing 0, one can only say that the proportion is very likely below {one} (one-sided 95% upper bound; the upper end of the two-sided exact interval is {hi0}). The most common result is {mode}, with a 95% interval of {lo} to {hi}. Over all possible results, the interval covers the true proportion with probability {cov}.",
    describe: "Set for illustration: with a true proportion of unsupported claims of {p}, one claim is checked from each of {n} reports. The probability of seeing no problem at all is {p0}; after seeing 0 the upper end of the exact interval is {hi0} and the one-sided 95% upper bound is {one}. The most common result is {mode}, with a 95% interval of {lo} to {hi}.",
  },
};

const params = {
  p: { kind: "range" as const, label: { en: "True proportion unsupported", zh: "真实的无依据比例" }, min: 0, max: 0.3, step: 0.01, default: 0.05, percent: true },
  n: {
    kind: "choice" as const, label: { en: "Claims checked", zh: "抽查条数" },
    options: [{ value: 20, label: { en: "20", zh: "20" } }, { value: 50, label: { en: "50", zh: "50" } }, { value: 100, label: { en: "100", zh: "100" } }],
    default: 20, control: "buttons" as const,
  },
};
type P = { p: number; n: number };

function binom(k: number, n: number, p: number): number {
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  return Math.exp(logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}
// Chapter 14: exact when k or n - k is 0 to 2, Wilson otherwise.
function interval(k: number, n: number): [number, number, boolean] {
  if (k <= 2 || n - k <= 2) return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k), true];
  const [lo, hi] = wilson(k, n);
  return [lo, hi, false];
}

function stats(p: number, n: number) {
  const probs = Array.from({ length: n + 1 }, (_, k) => binom(k, n, p));
  let mode = 0;
  probs.forEach((q, k) => { if (q > probs[mode]) mode = k; });
  let cov = 0;
  probs.forEach((q, k) => { const [lo, hi] = interval(k, n); if (lo <= p + 1e-12 && p <= hi + 1e-12) cov += q; });
  return { probs, mode, cov };
}

function vars(st: P) {
  const n = Number(st.n), p = st.p;
  const s = stats(p, n);
  const [, hi0] = interval(0, n);
  const [lo, hi] = interval(s.mode, n);
  const f = (v: number) => pct(v, 1);
  return { n, p: pct(p), p0: f(s.probs[0]), hi0: f(hi0), one: f(1 - Math.pow(0.05, 1 / n)), mode: s.mode, lo: f(lo), hi: f(hi), cov: f(s.cov) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p.p, n = Number(st.p.n);
  const narrow = W < 480;
  const out: string[] = [];
  const head = readoutNum(tpl(L.head, { n }), W, 12);
  out.push(head.svg);
  let y = head.end + 10;

  // Legend: the two kinds of interval, and a missed interval.
  const items: Array<[string, (x: number, yy: number) => string]> = [
    [L.wilson, (x, yy) => el("line", { x1: x, x2: x + 18, y1: yy, y2: yy, stroke: C.ink2, "stroke-width": 2 })],
    [L.exact, (x, yy) => el("line", { x1: x, x2: x + 18, y1: yy, y2: yy, stroke: C.ink2, "stroke-width": 2, "stroke-dasharray": "3 2" })],
    [L.miss, (x, yy) => el("line", { x1: x, x2: x + 18, y1: yy, y2: yy, stroke: R.fail, "stroke-width": 2 }) + text(x + 22, yy + 4, "×", { "font-size": TYPE.small, fill: R.fail })],
  ];
  let lx = 0;
  for (const [s, sw] of items) {
    const extra = s === L.miss ? 12 : 0;
    const w = 24 + extra + measure(s, TYPE.small) + 16;
    if (lx > 0 && lx + w > W) { lx = 0; y += 16; }
    out.push(sw(lx, y + 7), text(lx + 24 + extra, y + 11, s, { "font-size": TYPE.small, class: "fig-t-muted" }));
    lx += w;
  }
  y += 28;

  const s = stats(p, n);
  const shown = s.probs.map((q, k) => ({ k, q })).filter((r) => r.k === 0 || r.q >= 0.005);
  // Room for the widest count label ("100/100") and the cross after it.
  const labelW = Math.ceil(measure(`${n}/${n}`, TYPE.small) * 1.15) + 22, probW = narrow ? 86 : 110;
  const x0 = labelW, x1 = W - probW - 10;
  const xmaxRaw = Math.max(...shown.map((r) => interval(r.k, n)[1]), p);
  const xmax = Math.min(1, Math.max(0.2, Math.ceil(xmaxRaw * 10) / 10));
  const x = linear([0, xmax], [x0, x1]);
  const rowH = shown.length <= 10 ? 20 : 14;
  // Column heads.
  out.push(text(0, y + 4, L.k, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(text(W, y + 4, L.prob, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "end" }));
  // A line of its own for the true rate's label, under the column heads.
  const truthY = y + 20;
  y += 28;
  const top = y;
  const qmax = Math.max(...shown.map((r) => r.q));
  const rowsOut: string[] = [];
  shown.forEach((r, i) => {
    if (i > 0 && r.k > shown[i - 1].k + 1) {
      // A gap of its own between k = 0 and the next count shown.
      const gap = Math.max(14, rowH);
      rowsOut.push(text(labelW - 26, y + gap - 2, "⋮", { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "middle" }));
      y += gap;
    }
    const cy = y + rowH / 2;
    const [lo, hi, ex] = interval(r.k, n);
    const covers = lo <= p + 1e-12 && p <= hi + 1e-12;
    const col = covers ? C.ink2 : R.fail;
    rowsOut.push(text(labelW - 14, cy + 4, `${r.k}/${n}`, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num" }));
    if (!covers) rowsOut.push(text(labelW - 4, cy + 4, "×", { "font-size": TYPE.small, fill: R.fail, "text-anchor": "end" }));
    rowsOut.push(el("line", { x1: x(lo), x2: x(Math.min(hi, xmax)), y1: cy, y2: cy, stroke: col, "stroke-width": rowH < 20 ? 1.8 : 2.2, "stroke-dasharray": ex ? "3 2" : undefined }));
    rowsOut.push(el("circle", { cx: x(r.k / n), cy, r: rowH < 20 ? 2.6 : 3.4, fill: col }));
    // The chance of this count: a bar and its value.
    // The bar stops short of the widest label the column can show ("100.0%").
    const bw = Math.max(0.5, (probW - 4 - Math.ceil(measure("100.0%", TYPE.small) * 1.1) - 6) * (r.q / qmax));
    rowsOut.push(el("rect", { x: W - probW + 4, y: cy - (rowH < 20 ? 4 : 5), width: bw, height: rowH < 20 ? 8 : 10, fill: R.sut, "fill-opacity": r.k === 0 ? 0.9 : 0.55 }));
    rowsOut.push(text(W, cy + 4, pct(r.q, 1), { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num" }));
    y += rowH;
  });
  const bottom = y;
  const ticks = Array.from({ length: Math.round(xmax * 10) + 1 }, (_, i) => i / 10).filter((t, i, a) => !narrow || a.length <= 6 || i % 2 === 0);
  for (const t of ticks) out.push(el("line", { x1: x(t), x2: x(t), y1: top - 2, y2: bottom, stroke: C.grid, "stroke-width": 1 }));
  out.push(g({}, ...rowsOut));
  // The true rate.
  out.push(el("line", { x1: x(p), x2: x(p), y1: truthY + 4, y2: bottom + 2, stroke: R.mark, "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
  out.push(axis({ scale: x, orient: "bottom", at: bottom + 4, span: [top, bottom], grid: false, ticks, format: (v) => pct(v), title: L.axis }));
  const tl = `${L.truth} ${pct(p)}`;
  const tx = x(p), anchorEnd = tx + measure(tl, TYPE.small) + 8 > x1;
  out.push(text(tx + (anchorEnd ? -5 : 5), truthY, tl, { "font-size": TYPE.small, fill: R.mark, "text-anchor": anchorEnd ? "end" : "start", class: "fig-t-halo" }));
  const ro = readoutNum(tpl(L.read, vars(st.p)), W, bottom + 62);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c28-sample",
  title: { en: "What a manual spot check of n claims can show", zh: "人工抽查 n 条论断能说明什么" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
