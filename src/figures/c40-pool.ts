// Why spreading a fixed number of tasks over several benchmarks ranks models more
// reliably than putting them all in one (Hardy et al. 2026, arXiv:2610.00651). The
// projected reliability of a model ranking is their pooled generalizability model, Eq. 9,
// with one agent harness (n_a = 1, as in their D-study, Figure 3a):
//
//   Eρ² = σ²_M / (σ²_M + σ²_BM/n_b + σ²_MA + σ²_BMA/n_b + σ²_IM[B]/N + (π²/3)/N)
//
// where N = n_b × n_i is the total number of tasks. Only the benchmark-by-model terms
// shrink with the number of benchmarks n_b; adding tasks inside one benchmark shrinks only
// the last two. The variance components are the posterior means of the standard
// deviations in their Table 8: σ_M 0.78, σ_BM 0.52, σ_MA 0.36, σ_BMA 0.55, σ_IM[B] 0.88
// (posterior SDs 0.14, 0.17, 0.14, 0.14, 0.07); π²/3 is the latent logistic residual.
//
// The bands are the book's approximation, not the paper's posterior: each standard
// deviation is drawn independently from a normal with the Table 8 mean and SD (absolute
// value), 2,000 draws, seeded, and the band is the 16% to 84% range of Eρ² over the draws
// (the paper shows 68% highest-density intervals). Correlations between the parameters
// are ignored. At 450 tasks the medians come to 0.45 and 0.75 against the paper's
// "approximately 0.44" and 0.75 (its Figure 3a ends at 0.438 and 0.736), and the bands lie
// within about 0.03 of those in its Figure 3a.
//
// The bar chart under the curves splits the error variance at the chosen N, with the
// posterior means, against the variance between models σ²_M: where the bar is as long as
// σ²_M, Eρ² is one half.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { frame, legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { normal, rng } from "bookkit/figures/lib/random.ts";
import { bandPath, el, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";

// [posterior mean, posterior SD] of each standard deviation, Table 8.
const SD = { m: [0.78, 0.14], bm: [0.52, 0.17], ma: [0.36, 0.14], bma: [0.55, 0.14], im: [0.88, 0.07] } as const;
const LOGIT = Math.PI ** 2 / 3;
const NMIN = 5, NMAX = 500;

interface V { m: number; bm: number; ma: number; bma: number; im: number } // variances
const MEAN: V = { m: SD.m[0] ** 2, bm: SD.bm[0] ** 2, ma: SD.ma[0] ** 2, bma: SD.bma[0] ** 2, im: SD.im[0] ** 2 };

let drawsCache: V[] | null = null;
function draws(): V[] {
  if (drawsCache) return drawsCache;
  const z = normal(rng(5101)), out: V[] = [];
  const d = (k: keyof typeof SD) => Math.abs(SD[k][0] + SD[k][1] * z()) ** 2;
  for (let i = 0; i < 2000; i++) out.push({ m: d("m"), bm: d("bm"), ma: d("ma"), bma: d("bma"), im: d("im") });
  return (drawsCache = out);
}

// Error terms at nb benchmarks and N tasks (N = Infinity for the limit).
function parts(v: V, nb: number, N: number) {
  return { bm: v.bm / nb, bma: v.bma / nb, ma: v.ma, task: Number.isFinite(N) ? (v.im + LOGIT) / N : 0 };
}
function rho(v: V, nb: number, N: number): number {
  const e = parts(v, nb, N);
  return v.m / (v.m + e.bm + e.bma + e.ma + e.task);
}
const q = (s: number[], p: number) => { const h = (s.length - 1) * p, lo = Math.floor(h); return s[lo] + (h - lo) * ((s[Math.ceil(h)] ?? s[lo]) - s[lo]); };
function summary(nb: number, N: number): [number, number, number] {
  const r = draws().map((v) => rho(v, nb, N)).sort((a, b) => a - b);
  return [q(r, 0.5), q(r, 0.16), q(r, 0.84)];
}

const GRID = Array.from({ length: 61 }, (_, i) => NMIN * (NMAX / NMIN) ** (i / 60));
const curveCache = new Map<number, Array<[number, number, number, number]>>();
function curve(nb: number): Array<[number, number, number, number]> {
  const c = curveCache.get(nb);
  if (c) return c;
  // A design needs at least one task per benchmark; the axis starts at NMIN.
  const start = Math.max(nb, NMIN);
  const pts = [start, ...GRID.filter((n) => n > start)].map((n) => [n, ...summary(nb, n)] as [number, number, number, number]);
  curveCache.set(nb, pts);
  return pts;
}

const labels = {
  zh: {
    x: "任务总数（对数刻度）", y: "模型排名的信度 Eρ²",
    one: "全部任务放在 1 个基准里", many: "平均分到 {nb} 个基准", band: "近似 68% 区间",
    split: "{N} 个任务时的误差方差（后验均值）",
    rowOne: "1 个基准", rowMany: "{nb} 个基准",
    bm: "模型×基准", bma: "模型×基准×harness", ma: "模型×harness", task: "任务内与单次试验",
    signal: "模型之间的方差",
    read: "共 {N} 个任务。全部放在 1 个基准里，Eρ² 的中位数为 {a}（近似 68% 区间 {alo} 到 {ahi}）；平均分到 {nb} 个基准、每个约 {per} 个任务，为 {b}（{blo} 到 {bhi}）。任务数不设上限时，1 个基准最多到 {la}，{nb} 个基准最多到 {lb}：模型×基准这两项只随基准数变小，任务再多也减不掉。",
    describe: "{N} 个任务：1 个基准 Eρ² {a}，{nb} 个基准 {b}；任务不限时分别最多 {la} 和 {lb}。",
  },
  en: {
    x: "Total tasks (log scale)", y: "Reliability of the model ranking Eρ²",
    one: "all tasks in 1 benchmark", many: "spread over {nb} benchmarks", band: "approximate 68% interval",
    split: "Error variance at {N} tasks (posterior means)",
    rowOne: "1 benchmark", rowMany: "{nb} benchmarks",
    bm: "model × benchmark", bma: "model × benchmark × harness", ma: "model × harness", task: "within-benchmark tasks and single trials",
    signal: "variance between models",
    read: "{N} tasks in all. In 1 benchmark the median Eρ² is {a} (approximate 68% interval {alo} to {ahi}); spread over {nb} benchmarks, about {per} tasks each, it is {b} ({blo} to {bhi}). With no limit on tasks, 1 benchmark reaches at most {la} and {nb} benchmarks {lb}: the model-by-benchmark terms shrink only with the number of benchmarks, and more tasks do not remove them.",
    describe: "{N} tasks: 1 benchmark Eρ² {a}, {nb} benchmarks {b}; with unlimited tasks at most {la} and {lb}.",
  },
};

const params = {
  nb: { kind: "range", label: { en: "Benchmarks n_b", zh: "基准数 n_b" }, min: 2, max: 9, default: 9, step: 1 },
  N: { kind: "range", label: { en: "Total tasks N", zh: "任务总数 N" }, min: 9, max: NMAX, default: 450, scale: "log" },
} as const;

type P = { nb: number; N: number };

function vars(p: P) {
  const nb = Math.round(p.nb), N = Math.round(p.N);
  const [a, alo, ahi] = summary(1, N), [b, blo, bhi] = summary(nb, N);
  const [la] = summary(1, Infinity), [lb] = summary(nb, Infinity);
  return { N, nb, per: (N / nb).toFixed(0), a: fixed(a), alo: fixed(alo), ahi: fixed(ahi), b: fixed(b), blo: fixed(blo), bhi: fixed(bhi), la: fixed(la), lb: fixed(lb) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const nb = Math.round(st.p.nb), N = Math.round(st.p.N);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: C.ink2, label: L.one, width: 2 },
    { kind: "line", color: R.sut, label: tpl(L.many, { nb }), width: 2.4 },
    { kind: "band", color: R.sutBand, label: L.band },
  ]);
  out.push(lg.svg);
  const H = narrow ? 200 : 230;
  const yFmt = (v: number) => fixed(v, 1);
  const left = titledLeft({ scale: linear([0, 1], [H, 0]), count: 5, format: yFmt }, narrow ? 44 : 56) + 2;
  const f = frame({ w: W, top: 14 + lg.height + 14, height: H, yDomain: [0, 1], left, right: W - 12 });
  const x = log([NMIN, NMAX], [f.left, f.right]);
  out.push(axis({ scale: f.y, orient: "left", at: f.left, span: [f.left, f.right], title: L.y, count: 5, format: yFmt }));
  out.push(axis({ scale: x, orient: "bottom", at: f.bottom, span: [f.top, f.bottom], title: L.x, ticks: narrow ? [5, 10, 50, 100, 500] : [5, 10, 20, 50, 100, 200, 500], format: (v) => String(v) }));
  // One benchmark in ink, the spread design in the accent; each with its band.
  for (const [k, color, band, w] of [[1, C.ink2, C.grid, 2], [nb, R.sut, R.sutBand, 2.4]] as const) {
    const c = curve(k);
    out.push(el("path", { d: bandPath(c.map((r) => [x(r[0]), f.y(r[3])]), c.map((r) => [x(r[0]), f.y(r[2])])), fill: band, stroke: "none", opacity: k === 1 ? 0.9 : 1 }));
    out.push(el("path", { d: linePath(c.map((r) => [x(r[0]), f.y(r[1])])), fill: "none", stroke: color, "stroke-width": w }));
  }
  // The chosen N.
  const cx = x(N);
  out.push(el("line", { x1: cx, x2: cx, y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  const [a] = summary(1, N), [b] = summary(nb, N);
  out.push(el("circle", { cx, cy: f.y(a), r: 4.2, fill: C.ink2, stroke: C.paper, "stroke-width": 1.6 }));
  out.push(el("circle", { cx, cy: f.y(b), r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.6 }));
  // Error variance at N, split by source, against the variance between models.
  const top2 = f.bottom + 56;
  out.push(text(8, top2, tpl(L.split, { N }), { "font-size": TYPE.body, class: "fig-t-strong" }));
  // The scale leaves room at the right for the total printed after the longest bar
  // (1.15, one benchmark at the fewest tasks).
  const bx0 = narrow ? 8 : left, bx1 = W - 12 - numWidth("0.00") - 8, sc = linear([0, 1.2], [bx0, bx1]);
  const segs = [
    { k: "bm", color: R.s2, label: L.bm },
    { k: "bma", color: C.c4, label: L.bma },
    { k: "ma", color: R.s3, label: L.ma },
    { k: "task", color: C.ink3, label: L.task },
  ] as const;
  const rowsAt: Array<[string, number]> = [[L.rowOne, 1], [tpl(L.rowMany, { nb }), nb]];
  const barH = 14, rowGap = narrow ? 40 : 38;
  let y = top2 + 16;
  for (const [name, k] of rowsAt) {
    const e = parts(MEAN, k, N);
    const total = e.bm + e.bma + e.ma + e.task;
    out.push(text(bx0, y + 4, `${name}`, { "font-size": TYPE.small, class: "fig-t-muted" }));
    const yb = y + 10;
    let acc = 0;
    for (const s of segs) {
      const v = e[s.k];
      out.push(el("rect", { x: sc(acc), y: yb, width: Math.max(0, sc(acc + v) - sc(acc)), height: barH, fill: s.color }));
      acc += v;
    }
    // The total at the bar's end, moved past the σ²_M mark when the two would meet.
    const lab = fixed(total), lw = numWidth(lab), m = sc(MEAN.m);
    let tx = sc(total) + 6;
    if (tx - 3 < m + 3 && tx + lw + 3 > m - 3) tx = Math.max(tx, m + 6);
    out.push(text(tx, yb + 11, lab, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
    y += rowGap;
  }
  // σ²_M as a dashed mark across each bar (not across the labels between them), and
  // once more below the last bar, where its label sits.
  const mx = sc(MEAN.m), yBot = y - rowGap + 10 + barH + 4;
  for (let i = 0; i < rowsAt.length; i++) {
    const yb = top2 + 16 + i * rowGap + 10;
    out.push(el("line", { x1: mx, x2: mx, y1: yb - 3, y2: yb + barH + (i === rowsAt.length - 1 ? 4 : 3), stroke: C.ink, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  }
  const sl = `${L.signal} ${fixed(MEAN.m)}`;
  out.push(text(mx + 5, yBot + 12, sl, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
  const lg2 = legend(8, yBot + 32, W - 16, segs.map((s) => ({ kind: "band" as const, color: s.color, label: s.label })));
  out.push(lg2.svg);
  const ro = readoutNum(tpl(L.read, vars(st.p)), W, yBot + 32 + lg2.height + 10);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c40-pool",
  title: { en: "Pooling benchmarks at a fixed number of tasks", zh: "任务总数不变时把任务分到几个基准里" },
  labels,
  params,
  snapshots: {
    n9: (p) => ({ ...p, N: 9 }),
    n100: (p) => ({ ...p, N: 100 }),
    nb3: (p) => ({ ...p, nb: 3 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
