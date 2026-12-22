// What a reliability coefficient means when several systems are compared. Eight systems
// have true success rates spread around 50% with a standard deviation the reader sets.
// Each is measured twice, in two independent evaluation runs on two samples of tasks of
// the same kind; a run's score is the true rate plus a relative error whose variance is
// (σ²_st + σ²_ε / k) / n for n tasks and k trials per task (the task difficulty shared by
// all systems shifts every score alike and is left out). The two variance components are
// the companion dataset's estimates for the coding project (variance.py, agent failures
// only): system × task 0.01281, trial 0.1533. The reliability coefficient is
// τ² / (τ² + σ²_δ). The readout repeats the pair of runs 400 times with a fixed seed and
// reports how often the rankings agree; the button draws a new pair for the picture.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { PhiInv } from "bookkit/figures/lib/stats.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { memo } from "bookkit/figures/lib/random.ts";
import { normal, rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

const VAR_ST = 0.01281; // system × task, coding project, agent failures only
const VAR_E = 0.1533; // one trial
const NSYS = 8;
const REPS = 400;
const NAMES = ["A", "B", "C", "D", "E", "F", "G", "H"];

const labels = {
  zh: {
    x: "成功率", truth: "真实成功率", run1: "第 1 次评估运行", run2: "第 2 次评估运行", band: "噪声 ±2 个标准差",
    sys: "系统 {n}", ranks: "{a} / {b} 名",
    read: "信度系数 {rho}：分数差异中 {share} 来自系统之间的真实差异。把两次运行重复 {reps} 次：两次的名次秩相关平均为 {rs}，两次第一名是同一个系统的比例为 {same}，第 1 次的第一名正是真实最好的系统的比例为 {best}。",
    describe: "8 个被测系统的真实成功率标准差为 {tau} 个百分点，{n} 个任务、每个任务 {k} 次试验。信度系数为 {rho}；两次独立评估运行的名次秩相关平均为 {rs}，第一名相同的比例为 {same}。",
    again: "换一组任务再测",
  },
  en: {
    x: "Success rate", truth: "True success rate", run1: "Evaluation run 1", run2: "Evaluation run 2", band: "Noise ±2 SD",
    sys: "System {n}", ranks: "rank {a} / {b}",
    read: "Reliability coefficient {rho}: {share} of the differences in scores come from true differences between systems. Over {reps} pairs of runs, the rank correlation between the two runs averages {rs}, the same system is first in both runs {same} of the time, and run 1's first is the truly best system {best} of the time.",
    describe: "Eight systems whose true success rates have a standard deviation of {tau} percentage points, {n} tasks, {k} trials per task. The reliability coefficient is {rho}; the rank correlation between two independent evaluation runs averages {rs}, and the same system comes first in both {same} of the time.",
    again: "Re-measure on new tasks",
  },
};

const params = {
  tau: { kind: "range", label: { zh: "系统之间真实成功率的标准差（百分点）", en: "SD of true success rates across systems (points)" }, min: 1, max: 15, default: 4, step: 0.5 },
  n: { kind: "range", label: { zh: "任务数", en: "Tasks" }, min: 10, max: 300, default: 60, step: 10 },
  k: { kind: "range", label: { zh: "每个任务的试验次数", en: "Trials per task" }, min: 1, max: 10, default: 1, step: 1 },
  seed: { kind: "range", label: { zh: "第几次重测", en: "Re-measurement" }, min: 1, max: 999, default: 1, step: 1, control: false },
} as const;

type P = { tau: number; n: number; k: number; seed: number };

// True rates, best first: evenly spaced normal quantiles scaled to unit standard
// deviation, so the eight rates have exactly the slider's spread.
const PATTERN = (() => {
  const q = Array.from({ length: NSYS }, (_, i) => PhiInv((NSYS - i - 0.5) / NSYS));
  const sd = Math.sqrt(q.reduce((a, v) => a + v * v, 0) / NSYS);
  return q.map((v) => v / sd);
})();
function truth(tau: number): number[] {
  return PATTERN.map((z) => 0.5 + (tau / 100) * z);
}
const noiseSd = (n: number, k: number) => Math.sqrt((VAR_ST + VAR_E / k) / n);
const reliability = (tau: number, n: number, k: number) => {
  const t2 = (tau / 100) ** 2;
  return t2 / (t2 + noiseSd(n, k) ** 2);
};

// Rank of each score, 1 for the highest.
function ranks(xs: number[]): number[] {
  const order = xs.map((x, i) => [x, i] as const).sort((a, b) => b[0] - a[0]);
  const r = new Array(xs.length);
  order.forEach(([, i], j) => { r[i] = j + 1; });
  return r;
}
function spearman(a: number[], b: number[]): number {
  const n = a.length;
  let d2 = 0;
  for (let i = 0; i < n; i++) d2 += (a[i] - b[i]) ** 2;
  return 1 - (6 * d2) / (n * (n * n - 1));
}

const stability = memo((tau: number, n: number, k: number) => {
  const mu = truth(tau), sd = noiseSd(n, k), z = normal(rng(20261213));
  let rs = 0, same = 0, best = 0;
  for (let r = 0; r < REPS; r++) {
    const a = ranks(mu.map((m) => m + sd * z())), b = ranks(mu.map((m) => m + sd * z()));
    rs += spearman(a, b);
    const ta = a.indexOf(1), tb = b.indexOf(1);
    if (ta === tb) same++;
    if (ta === 0) best++;
  }
  return { rs: rs / REPS, same: same / REPS, best: best / REPS };
});

function vars(p: P) {
  const rho = reliability(p.tau, p.n, p.k), s = stability(p.tau, p.n, p.k);
  return { tau: p.tau, n: p.n, k: p.k, rho: fixed(rho, 2), share: pct(rho), reps: REPS, rs: fixed(s.rs, 2), same: pct(s.same), best: pct(s.best) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const mu = truth(p.tau), sd = noiseSd(p.n, p.k);
  const z = normal(rng(1000 + p.seed));
  const o1 = mu.map((m) => m + sd * z()), o2 = mu.map((m) => m + sd * z());
  const r1 = ranks(o1), r2 = ranks(o2);

  const lg = legend(10, 14, W - 20, [
    { kind: "ring", color: C.ink2, label: L.truth },
    { kind: "dot", color: R.s1, label: L.run1 },
    { kind: "dot", color: R.s2, label: L.run2 },
    { kind: "band", color: R.sutBand, label: L.band },
  ]);
  const top = 14 + lg.height + 4;
  const lay = rows({ w: W, top, n: NSYS, gutter: 70, noteGutter: 74, rowH: 28 });
  const x = linear([0.15, 0.85], [lay.left, lay.right]);
  const cx = (v: number) => x(Math.max(0.15, Math.min(0.85, v)));
  const out: string[] = [lg.svg];
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid).
  const count = lay.narrow ? 4 : 8;
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, count, format: (v) => pct(v) }));
  mu.forEach((m, i) => {
    const cy = lay.cy(i);
    out.push(lay.label(i, tpl(L.sys, { n: NAMES[i] }), { note: tpl(L.ranks, { a: r1[i], b: r2[i] }), strong: r1[i] !== r2[i] }));
    out.push(el("rect", { x: cx(m - 2 * sd), y: cy - 7, width: Math.max(1, cx(m + 2 * sd) - cx(m - 2 * sd)), height: 14, rx: 3, fill: R.sutBand }));
    out.push(el("circle", { cx: cx(m), cy, r: 5.2, fill: C.paper, stroke: C.ink2, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: cx(o1[i]), cy: cy - 3, r: 3.8, fill: R.s1, stroke: C.paper, "stroke-width": 1.2 }));
    out.push(el("circle", { cx: cx(o2[i]), cy: cy + 3, r: 3.8, fill: R.s2, stroke: C.paper, "stroke-width": 1.2 }));
  });
  const ro = readout(tpl(L.read, vars(p)), W, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c04-reliability",
  title: { en: "Reliability when several systems are compared", zh: "比较多个系统时的信度" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  actions: [{ label: { zh: "换一组任务再测", en: "Re-measure on new tasks" }, primary: true, run: (p) => ({ ...p, seed: (p.seed % 999) + 1 }) }],
});
