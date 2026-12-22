// How many transcripts must be read to meet a kind of failure at all. If a kind makes up
// a share p of the transcripts one reads, and they are drawn at random, the number K met
// among n read is binomial: P(K >= 1) = 1 - (1 - p)^n. Meeting it once is rarely enough
// to name it as a category, so P(K >= 2) is drawn too. The upper panel shows both against
// n, with the reader's n marked; the lower panel the whole distribution of K at that n.
// The reader sets p and n.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, pctSig, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const NMAX = 200;

const labels = {
  zh: {
    top: "至少见到的概率",
    x: "读了多少条",
    one: "至少见到 1 条", two: "至少见到 2 条", ninety: "95%",
    bottom: "读 {n} 条时，见到这一类的条数的分布",
    k: "见到的条数",
    read: "这一类占 {p}，随机读 {n} 条：一条也见不到的概率是 {none}，至少见到 1 条 {one}，至少 2 条 {two}，平均见到 {mean} 条。要有 95% 的把握至少见到 1 条，要读 {n95} 条；至少 2 条，要读 {n95b} 条。",
    describe: "某一类失败占所读轨迹的 {p}，随机读 {n} 条时，一条也见不到的概率 {none}，至少 1 条 {one}，至少 2 条 {two}；95% 把握至少见到 1 条要读 {n95} 条，至少 2 条要读 {n95b} 条。",
  },
  en: {
    top: "Probability of meeting it",
    x: "Transcripts read",
    one: "at least 1", two: "at least 2", ninety: "95%",
    bottom: "How many of this kind are met among {n} read",
    k: "Number met",
    read: "This kind makes up {p}; reading {n} at random, the chance of meeting none is {none}, at least one {one}, at least two {two}, {mean} on average. To be 95% sure of meeting at least one takes {n95}; at least two, {n95b}.",
    describe: "A kind of failure makes up {p} of the transcripts read; reading {n} at random, none is met with probability {none}, at least one {one}, at least two {two}; 95% sure of one takes {n95}, of two {n95b}.",
  },
};

const params = {
  p: {
    kind: "range" as const, label: { en: "Share of this kind", zh: "这一类所占的比例" },
    min: 0.003, max: 0.3, default: 0.05, scale: "log" as const, percent: true,
    marks: [{ value: 0.01, label: { en: "1%", zh: "1%" } }, { value: 0.05, label: { en: "5%", zh: "5%" } }, { value: 0.1, label: { en: "10%", zh: "10%" } }],
  },
  n: {
    kind: "range" as const, label: { en: "Transcripts read", zh: "读的条数" }, min: 5, max: NMAX, default: 20, step: 1,
    marks: [{ value: 20, label: { en: "20", zh: "20" } }, { value: 60, label: { en: "60", zh: "60" } }],
  },
};
type P = { p: number; n: number };

const atLeast1 = (p: number, n: number) => 1 - Math.pow(1 - p, n);
const atLeast2 = (p: number, n: number) => 1 - Math.pow(1 - p, n) - n * p * Math.pow(1 - p, n - 1);
function pmf(p: number, n: number, k: number): number {
  let lc = 0;
  for (let i = 1; i <= k; i++) lc += Math.log(n - k + i) - Math.log(i);
  return Math.exp(lc + k * Math.log(p) + (n - k) * Math.log1p(-p));
}
function needed(p: number, f: (p: number, n: number) => number): number {
  let n = 1;
  while (f(p, n) < 0.95 && n < 100000) n++;
  return n;
}

// The share as the slider shows it (three significant digits, the log slider's own step);
// probabilities to one decimal.
const P1 = (v: number) => pct(v, 1);

function vars(p: P) {
  const n = Math.round(p.n), q = p.p;
  return {
    p: pctSig(q), n,
    none: P1(Math.pow(1 - q, n)), one: P1(atLeast1(q, n)), two: P1(atLeast2(q, n)),
    mean: (n * q).toFixed(n * q < 10 ? 1 : 0), n95: needed(q, atLeast1), n95b: needed(q, atLeast2),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const n = Math.round(p.n), q = p.p;
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "line", color: R.sut, label: L.one, width: 2.4 },
    { kind: "line", color: R.s2, label: L.two, dash: "5 3" },
  ]);
  out.push(lg.svg);
  let y = 12 + lg.height + 6;
  const left = narrow ? 40 : 48, right = W - 12;
  const x = linear([0, NMAX], [left, right]);
  out.push(text(4, y + 10, L.top, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const t1 = y + 22, h1 = narrow ? 130 : 150;
  const yP = linear([0, 1], [t1 + h1, t1]);
  out.push(el("line", { x1: left, x2: right, y1: yP(0.95), y2: yP(0.95), stroke: C.ink3, "stroke-dasharray": "3 3" }));
  // The 95% label sits below its line, clear of the 100% grid line above it, where
  // neither curve passes: at the right end, else at the left end, else the first clear
  // place in between.
  const lw = 26;
  const clear = (x0: number, yTop: number, yBot: number) => {
    for (let m = Math.max(1, Math.floor(x.invert(x0))); m <= Math.ceil(x.invert(x0 + lw)); m++) {
      for (const f of [atLeast1, atLeast2]) { const yy = yP(f(q, m)); if (yy >= yTop - 2 && yy <= yBot + 2) return false; }
    }
    return true;
  };
  const yl = yP(0.95);
  // Nor may it sit on the marker line at the chosen n or on a grid line.
  const free = (x0: number) => clear(x0, yl + 2, yl + 14) && [n, 0, 50, 100, 150, 200].every((v) => x(v) < x0 - 3 || x(v) > x0 + lw + 3);
  let lx = right - lw - 6;
  if (!free(lx)) {
    lx = left + 6;
    while (lx <= right - lw - 6 && !free(lx)) lx += 4;
    if (lx > right - lw - 6) lx = left + 6;
  }
  out.push(text(lx, yl + 12, L.ninety, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(axis({ scale: yP, orient: "left", at: left, span: [left, right], ticks: [0, 0.25, 0.5, 0.75, 1], format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: t1 + h1, span: [t1, t1 + h1], ticks: [0, 50, 100, 150, 200], format: (v) => String(v), title: L.x }));
  const curve = (f: (p: number, n: number) => number, a: Record<string, string | number>) => {
    const pts: string[] = [];
    for (let m = 0; m <= NMAX; m++) pts.push(`${m ? "L" : "M"}${x(m).toFixed(1)},${yP(m === 0 ? 0 : f(q, m)).toFixed(1)}`);
    return el("path", { d: pts.join(""), fill: "none", "stroke-linejoin": "round", ...a });
  };
  out.push(curve(atLeast2, { stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "5 3" }));
  out.push(curve(atLeast1, { stroke: R.sut, "stroke-width": 2.4 }));
  const nx = x(n);
  out.push(el("line", { x1: nx, x2: nx, y1: t1, y2: t1 + h1, stroke: R.mark, "stroke-width": 1 }));
  out.push(el("circle", { cx: nx, cy: yP(atLeast2(q, n)), r: 3.6, fill: R.s2, stroke: C.paper, "stroke-width": 1.4 }));
  out.push(el("circle", { cx: nx, cy: yP(atLeast1(q, n)), r: 3.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));

  // The distribution of K at the reader's n.
  y = t1 + h1 + 46;
  out.push(text(4, y + 10, tpl(L.bottom, { n }), { "font-size": TYPE.small, class: "fig-t-muted" }));
  const t2 = y + 22, h2 = narrow ? 90 : 100;
  let kmax = 0;
  for (let k = 0; k <= n; k++) if (pmf(q, n, k) > 0.002) kmax = k;
  kmax = Math.max(kmax, 5);
  const xb = linear([-0.5, kmax + 0.5], [left, right]);
  const ps = Array.from({ length: kmax + 1 }, (_, k) => pmf(q, n, k));
  const top = Math.max(...ps);
  const yB = linear([0, Math.max(0.1, Math.ceil(top * 10) / 10)], [t2 + h2, t2]);
  out.push(axis({ scale: yB, orient: "left", at: left, span: [left, right], count: 3, format: (v) => pct(v) }));
  const step = Math.max(1, Math.ceil((kmax + 1) / (narrow ? 8 : 14)));
  const kt = Array.from({ length: kmax + 1 }, (_, k) => k).filter((k) => k % step === 0);
  out.push(axis({ scale: xb, orient: "bottom", at: t2 + h2, span: [t2, t2 + h2], ticks: kt, format: (v) => String(v), title: L.k }));
  const bw = Math.max(2, Math.min(28, (right - left) / (kmax + 1) - 3));
  ps.forEach((v, k) => {
    const col = k === 0 ? R.fail : k === 1 ? R.sut : R.s2;
    out.push(el("rect", { x: xb(k) - bw / 2, y: yB(v), width: bw, height: t2 + h2 - yB(v), fill: col, "fill-opacity": k === 0 ? 0.85 : 0.7 }));
  });
  const ro = readoutNum(tpl(L.read, vars(p)), W, t2 + h2 + 50);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c19-detect",
  title: { en: "How many transcripts to read to meet a kind of failure", zh: "读多少条才见得到一类失败" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    rare: (p) => ({ ...p, p: 0.01 }),
    sixty: (p) => ({ ...p, n: 60 }),
  },
});
