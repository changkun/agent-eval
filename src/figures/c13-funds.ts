// Final funds of the operations project on the book's simulated companion data, as
// code/stats/metrics.py computes them (the cumulative mode). Twenty scenarios, three seeds
// each; seed k shares its demand shocks across systems. A trial cut short by an
// infrastructure error has no year-end result and is left out. The upper panel shows each
// scenario's three seeds and their mean, for one system's level (M1-H1) or for the paired
// difference of two systems on the same scenario and seed (M2-H1+ minus M2-H1); in the
// difference view the tick is the difference of the two scenario means, the estimand of
// chapter 5 (scenario means first, then the paired difference). The variance is split
// into a between-scenario and a between-seed part by the one-way random-effects ANOVA of
// code/stats/allocation.py (which metrics.py imports), and the lower panel draws the
// predicted half-width
// of a 95% interval, t(0.975, S − 1) · sqrt(between / S + within / (S·K)), against the
// number of seeds K per scenario for S = 20 and 40 scenarios. The t quantile is the
// Cornish-Fisher one of lib/budget.ts, so a half-width can differ from the script's by one.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { fitRight } from "./lib/frame.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutFit, tq } from "./lib/budget.ts";

type View = "level" | "diff";
const KS = Array.from({ length: 10 }, (_, i) => i + 1);
const SEED_COLORS = [R.s1, R.s2, R.s3];

const labels = {
  zh: {
    xLevel: "M1-H1 的期末资金", xDiff: "M2-H1+ 减 M2-H1 的期末资金",
    seed: "种子 {k}", mean: "情景内的均值", meanDiff: "两个系统情景均值之差",
    yHalf: "95% 区间半宽", xK: "每个情景的种子数 K", s20: "20 个情景", s40: "40 个情景",
    readLevel: "M1-H1（模拟数据）：情景间标准差约 {b}，种子间约 {w}，情景占总方差的 {share}。20 个情景时，每个情景 1、3、10 个种子的半宽约 {h1}、{h3}、{h10}；40 个情景、每个 1 个种子时约 {h40}。估计一个系统的水平，要加情景。",
    readDiff: "M2-H1+ 减 M2-H1（模拟数据）：先在每个情景内各自平均，再逐情景求差，差为 {d}（95% 区间 {dlo} 到 {dhi}）。只用第 1、2、3 个种子时（两边都有效的情景 {n1}、{n2}、{n3} 个），差分别为 {d1}、{d2}、{d3}，区间不含 0 的有 {excl} 个。同一情景、同一种子上的配对差，情景间标准差约 {b}，种子间约 {w}，半宽只取决于试验总数：20 个情景、每个情景 1、2、3 个种子约 {h1}、{h2}、{h3}，40 个情景、每个 1 个种子约 {h40}。比较两个系统，加种子与加情景差不多一样有效。",
    describe: "长期经营项目的模拟数据中，一个系统的期末资金主要随情景变化，种子之间的差别较小；两个系统在同一情景、同一种子上的差则主要随种子变化。",
  },
  en: {
    xLevel: "Final funds of M1-H1", xDiff: "Final funds of M2-H1+ minus M2-H1",
    seed: "Seed {k}", mean: "Mean within the scenario", meanDiff: "Difference of the two systems' scenario means",
    yHalf: "Half-width, 95%", xK: "Number of seeds per scenario, K", s20: "20 scenarios", s40: "40 scenarios",
    readLevel: "M1-H1 (simulated data): the standard deviation is about {b} between scenarios and about {w} between seeds; scenarios account for {share} of the total variance. With 20 scenarios, the half-width is about {h1}, {h3}, and {h10} for 1, 3, and 10 seeds per scenario; with 40 scenarios of 1 seed each, about {h40}. To estimate the level of one system, it is scenarios that have to be added.",
    readDiff: "M2-H1+ minus M2-H1 (simulated data): averaged within each scenario first and then subtracted scenario by scenario, the difference is {d} (95% interval {dlo} to {dhi}). With only seed 1, 2, or 3 ({n1}, {n2}, and {n3} scenarios valid on both sides), it is {d1}, {d2}, and {d3}, and the number of these intervals that exclude 0 is {excl}. The paired difference on the same scenario and seed has a standard deviation of about {b} between scenarios and about {w} between seeds, and the half-width depends only on the total number of trials: about {h1}, {h2}, and {h3} for 20 scenarios with 1, 2, and 3 seeds each, and about {h40} for 40 scenarios with 1 seed each. To compare two systems, adding seeds is about as effective as adding scenarios.",
    describe: "In the simulated data of the long-running business project, the final funds of one system vary mainly by scenario, with smaller differences between seeds; the difference between two systems on the same scenario and seed varies mainly by seed.",
  },
};

const params = {
  view: {
    kind: "choice", label: { en: "What to estimate", zh: "估计什么" }, default: "level", control: "buttons",
    options: [
      { value: "level", label: { en: "Level of one system", zh: "一个系统的水平" } },
      { value: "diff", label: { en: "Difference of two systems", zh: "两个系统之差" } },
    ],
  },
} as const;

type P = { view: View };

// Scenario × seed grid of final funds for one system; NaN where the trial had an
// infrastructure error.
function grid(system: string): { tasks: string[]; M: number[][] } {
  const ds = dataset("operations");
  const tasks = (ds.tasks.rows as Record<string, unknown>[]).map((r) => r.task as string);
  const ti = new Map(tasks.map((t, i) => [t, i]));
  const M = tasks.map(() => [NaN, NaN, NaN]);
  for (const r of ds.trials.rows as Record<string, unknown>[]) {
    if (r.system !== system || r.infra_error) continue;
    M[ti.get(r.task as string) as number][Number(r.trial) - 1] = Number(r.final_funds);
  }
  return { tasks, M };
}

const finite = (xs: number[]) => xs.filter((v) => Number.isFinite(v));
const meanOf = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;
const varOf = (xs: number[]) => { const m = meanOf(xs); return xs.reduce((s, v) => s + (v - m) ** 2, 0) / (xs.length - 1); };

// allocation.py's components(): one-way random-effects ANOVA for unequal group sizes.
// within = MSW pooled over all scenarios by degrees of freedom; between = (MSB − MSW) / m0,
// with m0 = (N − Σm² / N) / (T − 1), floored at zero.
function components(M: number[][]): { between: number; within: number } {
  const rows = M.map(finite).filter((r) => r.length > 0);
  const T = rows.length, m = rows.map((r) => r.length), N = m.reduce((s, v) => s + v, 0);
  const means = rows.map(meanOf), grand = rows.flat().reduce((s, v) => s + v, 0) / N;
  const ssw = rows.reduce((s, r, i) => s + r.reduce((t, v) => t + (v - means[i]) ** 2, 0), 0);
  const ssb = means.reduce((s, v, i) => s + m[i] * (v - grand) ** 2, 0);
  const msw = ssw / (N - T), msb = ssb / (T - 1);
  const m0 = (N - m.reduce((s, v) => s + v * v, 0) / N) / (T - 1);
  return { between: Math.max(0, (msb - msw) / m0), within: msw };
}
const half = (c: { between: number; within: number }, S: number, K: number) => tq(0.975, S - 1) * Math.sqrt(c.between / S + c.within / (S * K));

function tInt(xs: number[]): { mean: number; lo: number; hi: number } {
  const n = xs.length, m = meanOf(xs), h = tq(0.975, n - 1) * Math.sqrt(varOf(xs)) / Math.sqrt(n);
  return { mean: m, lo: m - h, hi: m + h };
}

// ticks: per scenario, the mean of the level, or the difference of the two scenario means.
interface Result { tasks: string[]; M: number[][]; ticks: number[]; c: { between: number; within: number } }
const memo = new Map<View, Result>();
function compute(view: View): Result {
  const hit = memo.get(view);
  if (hit) return hit;
  let out: Result;
  if (view === "level") {
    const g = grid("M1-H1");
    out = { ...g, ticks: g.M.map((row) => (finite(row).length ? meanOf(finite(row)) : NaN)), c: components(g.M) };
  } else {
    const a = grid("M2-H1+"), b = grid("M2-H1");
    const M = a.M.map((row, i) => row.map((v, k) => v - b.M[i][k]));
    const ticks = a.M.map((row, i) => {
      const ra = finite(row), rb = finite(b.M[i]);
      return ra.length && rb.length ? meanOf(ra) - meanOf(rb) : NaN;
    });
    out = { tasks: a.tasks, M, ticks, c: components(M) };
  }
  memo.set(view, out);
  return out;
}

const num = (v: number) => Math.round(v).toLocaleString("en-US");
const signed = (v: number) => `${v >= 0 ? "+" : "−"}${num(Math.abs(v))}`;

function vars(p: P) {
  const r = compute(p.view), c = r.c;
  const base = { b: num(Math.sqrt(c.between)), w: num(Math.sqrt(c.within)), share: `${Math.round((100 * c.between) / (c.between + c.within))}%` };
  if (p.view === "level") {
    return { ...base, h1: num(half(c, 20, 1)), h3: num(half(c, 20, 3)), h10: num(half(c, 20, 10)), h40: num(half(c, 40, 1)) };
  }
  // One seed: the scenarios where both systems have a valid trial on that seed.
  const cols = [0, 1, 2].map((k) => finite(r.M.map((row) => row[k])));
  const one = cols.map(tInt);
  const all = tInt(finite(r.ticks));
  return {
    ...base, d1: signed(one[0].mean), d2: signed(one[1].mean), d3: signed(one[2].mean),
    n1: cols[0].length, n2: cols[1].length, n3: cols[2].length,
    excl: one.filter((e) => e.lo > 0 || e.hi < 0).length,
    d: signed(all.mean), dlo: signed(all.lo), dhi: signed(all.hi),
    h1: num(half(c, 20, 1)), h2: num(half(c, 20, 2)), h3: num(half(c, 20, 3)), h40: num(half(c, 40, 1)),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const r = compute(p.view);
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    ...[0, 1, 2].map((k) => ({ kind: "dot" as const, color: SEED_COLORS[k], label: tpl(L.seed, { k: k + 1 }) })),
    { kind: "line", color: C.ink, label: p.view === "level" ? L.mean : L.meanDiff, width: 2 },
  ]);
  out.push(lg.svg);

  // Upper panel: one row per scenario.
  const t1 = 14 + lg.height + 8, rowH = narrow ? 11 : 12, H1 = r.tasks.length * rowH;
  const vals = finite(r.M.flat());
  const lo = Math.min(0, ...vals), hi = Math.max(...vals);
  const step = 1000, x0 = Math.floor(lo / step) * step, x1 = Math.ceil(hi / step) * step;
  const xFmt = (v: number) => (v < 0 ? `−${num(-v)}` : num(v)), xCount = narrow ? 4 : 6;
  const gutter = narrow ? 30 : 38, right = fitRight(W, W - 12, (r) => linear([x0, x1], [gutter, r]), { count: xCount, format: xFmt });
  const x = linear([x0, x1], [gutter, right]);
  out.push(axis({ scale: x, orient: "bottom", at: t1 + H1 + 4, span: [t1, t1 + H1 + 4], title: p.view === "level" ? L.xLevel : L.xDiff, count: xCount, format: xFmt }));
  if (p.view === "diff") out.push(el("line", { x1: x(0), x2: x(0), y1: t1, y2: t1 + H1 + 4, stroke: C.ink2, "stroke-width": 1 }));
  r.tasks.forEach((t, i) => {
    const cy = t1 + i * rowH + rowH / 2;
    out.push(text(gutter - 6, cy + 3.5, t, { "font-size": 9.5, "text-anchor": "end", class: "fig-t-muted" }));
    const row = r.M[i], m = r.ticks[i];
    if (Number.isFinite(m)) {
      out.push(el("line", { x1: x(m), x2: x(m), y1: cy - rowH / 2 + 1, y2: cy + rowH / 2 - 1, stroke: C.ink, "stroke-width": 2 }));
    }
    row.forEach((v, k) => {
      if (Number.isFinite(v)) out.push(el("circle", { cx: x(v), cy: cy + (k - 1) * 2, r: 3, fill: SEED_COLORS[k], stroke: C.paper, "stroke-width": 0.8, opacity: 0.9 }));
    });
  });

  // Lower panel: predicted half-width against seeds per scenario.
  const t2 = t1 + H1 + 4 + 60, H2 = narrow ? 120 : 140;
  const hs20 = KS.map((k) => half(r.c, 20, k)), hs40 = KS.map((k) => half(r.c, 40, k));
  const yMax = Math.ceil(Math.max(...hs20) / 250) * 250;
  const y = linear([0, yMax], [t2 + H2, t2]);
  const left = titledLeft({ scale: y, count: 4, format: num }, narrow ? 40 : 52);
  const xk = linear([1, 10], [left, W - 70]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, W - 70], title: L.yHalf, count: 4, format: num }));
  out.push(axis({ scale: xk, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], title: L.xK, ticks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], format: (v) => String(v) }));
  out.push(el("path", { d: linePath(KS.map((k, i) => [xk(k), y(hs20[i])])), fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  out.push(el("path", { d: linePath(KS.map((k, i) => [xk(k), y(hs40[i])])), fill: "none", stroke: R.sut, "stroke-width": 1.6, "stroke-dasharray": "5 4" }));
  // The two end labels keep at least a line's height between them.
  let l20 = y(hs20[9]) + 4, l40 = y(hs40[9]) + 4;
  if (l40 - l20 < 14) { const mid = (l20 + l40) / 2; l20 = mid - 7; l40 = mid + 7; }
  out.push(text(W - 66, l20, L.s20, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(text(W - 66, l40, L.s40, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(el("circle", { cx: xk(3), cy: y(hs20[2]), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));

  const ro = readoutFit(tpl(p.view === "level" ? L.readLevel : L.readDiff, vars(p)), W, t2 + H2 + 56);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return labels[lang].describe;
}

export default defineFigure({
  name: "c13-funds",
  title: { en: "Final funds: scenarios, seeds, and the number of trials", zh: "期末资金：情景、种子与试验次数" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    diff: (p) => ({ ...p, view: "diff" }),
  },
});
