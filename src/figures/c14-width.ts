// How wide the interval of a success rate has to be, and how wide two shortcuts make
// it, as the number of trials per task grows. Three intervals for n tasks with k trials
// each at a success rate of 50%: by task (the width the data support), every trial as
// an independent sample (too narrow), and the number of tasks as the sample size (too wide
// once k > 1; the normal approximation of the Wilson interval on tasks, which is a little
// narrower when there are few tasks). The by-task width levels off at a floor set by how much
// tasks differ (rho, the correlation of two trials of the same task); the pooled width
// keeps shrinking. Below, the share of intervals that would cover the truth when each
// shortcut is used, from the normal approximation. The reader sets n, k and rho.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { Phi } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const Z = 1.959964, P0 = 0.5, KMAX = 20;

const labels = {
  zh: {
    top: "95% 区间的半宽（百分点），成功率 50%",
    bottom: "这样算出的区间盖住真值的比例",
    x: "每个任务的试验次数",
    task: "按任务（实际需要）", pooled: "全部试验当独立样本", wilson: "样本量取任务数（正态近似）",
    floor: "试验再多也到不了的下限",
    read: "{n} 个任务、每个任务 {k} 次试验、同一任务两次试验的相关 ρ = {rho}：按任务求出的区间是正负 {a} 个百分点。{pooledSay}以任务数为样本量是正负 {c}，约 {cc} 盖住真值。{floorSay}",
    pooledLoss: "把 {N} 次试验当独立样本，算出正负 {b}，只有约 {cb} 的区间盖住真值；",
    pooledOne: "每个任务只做 1 次试验，试验就是任务，把试验当独立样本算出的也是正负 {b}；",
    pooledIndep: "ρ = 0 时同一任务的几次试验互不相关，把 {N} 次试验当独立样本也对，同样是正负 {b}；",
    floorSome: "每个任务的试验再多，按任务的区间也窄不过正负 {f}。",
    floorNone: "ρ = 0 时没有这个下限，试验越多，区间越窄。",
    describe: "{n} 个任务、每个任务 {k} 次试验、ρ = {rho}、成功率 50% 时，按任务的 95% 区间半宽 {a} 个百分点，下限 {f}；全部试验当独立样本 {b}，覆盖约 {cb}；以任务数为样本量（正态近似）{c}，覆盖约 {cc}。",
  },
  en: {
    top: "Half-width of the 95% interval (points), success rate 50%",
    bottom: "Share of such intervals that cover the truth",
    x: "Trials per task",
    task: "By task (what the data support)", pooled: "Every trial independent", wilson: "Number of tasks as sample size (normal approximation)",
    floor: "floor no number of trials gets below",
    read: "{n} tasks, {k} trials each, correlation of two trials of a task rho = {rho}: the by-task interval is plus or minus {a} points. {pooledSay}the number of tasks as the sample size gives plus or minus {c} and covers about {cc}. {floorSay}",
    pooledLoss: "Treating the {N} trials as independent gives plus or minus {b}, and only about {cb} of such intervals cover the truth; ",
    pooledOne: "With one trial per task a trial is a task, and treating trials as independent also gives plus or minus {b}; ",
    pooledIndep: "At rho = 0 the trials of a task are uncorrelated, so treating the {N} trials as independent is right and also gives plus or minus {b}; ",
    floorSome: "However many trials per task, the by-task interval stays wider than plus or minus {f}.",
    floorNone: "At rho = 0 there is no such floor: more trials keep narrowing the interval.",
    describe: "{n} tasks, {k} trials each, rho = {rho}, success rate 50%: by-task half-width {a} points, floor {f}; trials as independent {b}, covering about {cb}; number of tasks as sample size (normal approximation) {c}, covering about {cc}.",
  },
};

const params = {
  tasks: { kind: "range", label: { en: "Tasks", zh: "任务数" }, min: 10, max: 200, default: 60, step: 10 },
  trials: { kind: "range", label: { en: "Trials per task", zh: "每个任务的试验次数" }, min: 1, max: KMAX, default: 5, step: 1 },
  rho: { kind: "range", label: { en: "Correlation of two trials of a task (rho)", zh: "同一任务两次试验的相关 ρ" }, min: 0, max: 0.8, default: 0.4, step: 0.05 },
} as const;

type P = { tasks: number; trials: number; rho: number };

const half = {
  task: (n: number, k: number, rho: number) => Z * Math.sqrt((P0 * (1 - P0) * (rho + (1 - rho) / k)) / n),
  pooled: (n: number, k: number) => Z * Math.sqrt((P0 * (1 - P0)) / (n * k)),
  wilson: (n: number) => Z * Math.sqrt((P0 * (1 - P0)) / n),
};
// Coverage of an interval of half-width h when the estimate's sd is s: 2 Phi(h / s) - 1.
const cover = (h: number, s: number) => (s <= 0 ? 1 : 2 * Phi(h / s) - 1);

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const { tasks: n, trials: k, rho } = p;
  const a = half.task(n, k, rho), b = half.pooled(n, k), c = half.wilson(n);
  const s = a / Z;
  const pp = (v: number) => fixed(v * 100, 1);
  const v = {
    n, k, N: n * k, rho: String(Number(rho.toFixed(2))),
    a: pp(a), b: pp(b), c: pp(c), f: pp(half.task(n, 1e9, rho)),
    cb: pct(cover(b, s)), cc: pct(cover(c, s)), pooledSay: "", floorSay: "",
  };
  const indep = rho < 1e-9;
  v.pooledSay = tpl(k === 1 ? L.pooledOne : indep ? L.pooledIndep : L.pooledLoss, v);
  v.floorSay = indep ? L.floorNone : tpl(L.floorSome, v);
  return v;
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "line", color: R.sut, label: L.task, width: 2.4 },
    { kind: "line", color: R.fail, label: L.pooled, dash: "5 3" },
    { kind: "line", color: R.s2, label: L.wilson, dash: "1.5 2.5" },
    { kind: "dash", color: C.ink2, label: L.floor },
  ]);
  out.push(lg.svg);
  let y = 12 + lg.height + 6;
  const left = narrow ? 40 : 52, right = W - 12;
  const x = linear([1, KMAX], [left, right]);
  const ks = Array.from({ length: KMAX }, (_, i) => i + 1);
  const { tasks: n, rho } = p;
  // Upper panel: half-widths in percentage points.
  out.push(text(4, y + 10, L.top, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const t1 = y + 22, h1 = narrow ? 140 : 160;
  const yMax = Math.max(half.wilson(n), half.task(n, 1, rho)) * 100 * 1.08;
  const yH = linear([0, yMax], [t1 + h1, t1]);
  out.push(axis({ scale: yH, orient: "left", at: left, span: [left, right], count: 4, format: (v) => fixed(v, 0) }));
  out.push(axis({ scale: x, orient: "bottom", at: t1 + h1, span: [t1, t1 + h1], ticks: [1, 5, 10, 15, 20], format: (v) => String(v) }));
  const line = (fn: (k: number) => number, sc: (v: number) => number, a: Record<string, string | number>) =>
    el("path", { d: ks.map((k, i) => `${i ? "L" : "M"}${x(k).toFixed(1)},${sc(fn(k)).toFixed(1)}`).join(""), fill: "none", "stroke-linejoin": "round", ...a });
  const fl = half.task(n, 1e9, rho) * 100;
  out.push(el("line", { x1: left, x2: right, y1: yH(fl), y2: yH(fl), stroke: C.ink2, "stroke-width": 1.1, "stroke-dasharray": "4 3" }));
  out.push(line((k) => half.wilson(n) * 100, yH, { stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "1.5 2.5" }));
  out.push(line((k) => half.pooled(n, k) * 100, yH, { stroke: R.fail, "stroke-width": 1.8, "stroke-dasharray": "5 3" }));
  out.push(line((k) => half.task(n, k, rho) * 100, yH, { stroke: R.sut, "stroke-width": 2.4 }));
  const kx = x(p.trials);
  out.push(el("line", { x1: kx, x2: kx, y1: t1, y2: t1 + h1, stroke: R.mark, "stroke-width": 1 }));
  for (const [v, c] of [[half.task(n, p.trials, rho), R.sut], [half.pooled(n, p.trials), R.fail], [half.wilson(n), R.s2]] as const) {
    out.push(el("circle", { cx: kx, cy: yH(v * 100), r: 3.6, fill: c, stroke: C.paper, "stroke-width": 1.4 }));
  }
  // Lower panel: coverage of the two shortcuts (the by-task interval covers 95%).
  y = t1 + h1 + 40;
  out.push(text(4, y + 10, L.bottom, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const t2 = y + 22, h2 = narrow ? 100 : 110;
  const yC = linear([0.4, 1], [t2 + h2, t2]);
  out.push(axis({ scale: yC, orient: "left", at: left, span: [left, right], ticks: [0.4, 0.6, 0.8, 0.95], format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: t2 + h2, span: [t2, t2 + h2], ticks: [1, 5, 10, 15, 20], format: (v) => String(v), title: L.x }));
  const sd = (k: number) => half.task(n, k, rho) / Z;
  out.push(el("line", { x1: left, x2: right, y1: yC(0.95), y2: yC(0.95), stroke: R.sut, "stroke-width": 2.4 }));
  out.push(line((k) => Math.max(0.4, cover(half.wilson(n), sd(k))), yC, { stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "1.5 2.5" }));
  out.push(line((k) => Math.max(0.4, cover(half.pooled(n, k), sd(k))), yC, { stroke: R.fail, "stroke-width": 1.8, "stroke-dasharray": "5 3" }));
  out.push(el("line", { x1: kx, x2: kx, y1: t2, y2: t2 + h2, stroke: R.mark, "stroke-width": 1 }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, t2 + h2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c14-width",
  title: { en: "Interval width against trials per task", zh: "区间宽度与每个任务的试验次数" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    k1: (p) => ({ ...p, trials: 1 }),
    k20: (p) => ({ ...p, trials: 20 }),
  },
});
