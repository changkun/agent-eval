// pass^k and pass@k when tasks differ. Every task has its own success probability, drawn
// from a Beta distribution whose mean is the per-trial success rate p; the spread is set
// by rho, the correlation between two trials of the same task (rho = 1 / (a + b + 1) for
// Beta(a, b)). With rho = 0 every task has the same p and the curves are p^k and
// 1 − (1 − p)^k. For rho > 0 the mean over tasks of p_i^k is exact for the Beta
// distribution: the product of (a + j) / (a + b + j) over j < k, and the same with b for
// (1 − p_i)^k. The strip under the plot shows forty tasks at the Beta quantiles (i + 0.5)
// / 40, so the same settings draw the same strip; each dot sits at its task's rate, and
// dots that would overlap are stacked upward, closer together where many tasks pile up.
// A constructed illustration, not data.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { frameAxes, curve, legend } from "bookkit/figures/lib/plot.ts";
import { fitRight, frame } from "./lib/frame.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { betaQuantile } from "bookkit/figures/lib/stats.ts";
import { R } from "./lib/roles.ts";

const KMAX = 10, NTASK = 40;

const labels = {
  zh: {
    x: "试验次数 k", y: "概率",
    hat: "pass^k：k 次全部成功", at: "pass@k：至少成功一次",
    naiveHat: "pᵏ", naiveAt: "1 − (1 − p)ᵏ",
    strip: "40 个任务各自的成功率", stripAxis: "任务的成功率",
    same: "单次成功率 {p}，k = {k}：所有任务的成功率都是 {p}，两种汇总正好等于 pᵏ 和 1 − (1 − p)ᵏ，k 次全部成功的概率为 {hat}，至少成功一次的概率为 {at}。",
    one: "单次成功率 {p}，k = 1：只做一次试验时，两种汇总都等于单次成功率，任务之间差异多大都一样；k 调大以后，两者才分开。",
    mixed: "单次成功率 {p}，k = {k}：任务的成功率散布在 {q10} 到 {q90} 之间（中间 80%），k 次全部成功 {hat}，比 pᵏ 的 {nhat} 高 {dh} 个百分点；至少成功一次 {at}，比 1 − (1 − p)ᵏ 的 {nat} 低 {da} 个百分点。",
    describe: "单次成功率为 {p}、同一任务两次试验结果的相关为 {rho} 时，k = {k} 次全部成功的概率为 {hat}，pᵏ 为 {nhat}；至少成功一次为 {at}，1 − (1 − p)ᵏ 为 {nat}。",
  },
  en: {
    x: "Number of trials k", y: "Probability",
    hat: "pass^k: all k succeed", at: "pass@k: at least one succeeds",
    naiveHat: "pᵏ", naiveAt: "1 − (1 − p)ᵏ",
    strip: "The success rate of each of 40 tasks", stripAxis: "Success rate of the task",
    same: "Per-trial success rate {p}, k = {k}: every task has the success rate {p}, and the two aggregates equal exactly pᵏ and 1 − (1 − p)ᵏ. The probability that all k succeed is {hat}, and that at least one succeeds {at}.",
    one: "Per-trial success rate {p}, k = 1: with a single trial, both aggregates equal the per-trial success rate, however much the tasks differ. They separate only when k is raised.",
    mixed: "Per-trial success rate {p}, k = {k}: the success rates of the tasks spread from {q10} to {q90} (middle 80%). All k succeed: {hat}, which is {dh} points above the {nhat} of pᵏ. At least one succeeds: {at}, which is {da} points below the {nat} of 1 − (1 − p)ᵏ.",
    describe: "With a per-trial success rate of {p} and a correlation of {rho} between two trials of a task, the probability that all k = {k} trials succeed is {hat}, where pᵏ is {nhat}; that at least one succeeds is {at}, where 1 − (1 − p)ᵏ is {nat}.",
  },
};

const params = {
  p: { kind: "range", label: { en: "Per-trial success rate p", zh: "单次成功率 p" }, min: 0.05, max: 0.95, default: 0.75, step: 0.01, percent: true },
  k: { kind: "range", label: { en: "Number of trials k", zh: "试验次数 k" }, min: 1, max: KMAX, default: 3, step: 1 },
  rho: {
    kind: "choice", label: { en: "Correlation of two trials of a task", zh: "同一任务两次试验结果的相关" }, default: "0.5", control: "buttons",
    options: [
      { value: "0", label: { en: "0 (tasks alike)", zh: "0（任务相同）" } },
      { value: "0.2", label: { en: "0.2", zh: "0.2" } },
      { value: "0.5", label: { en: "0.5", zh: "0.5" } },
      { value: "0.8", label: { en: "0.8", zh: "0.8" } },
    ],
  },
} as const;

type P = { p: number; k: number; rho: string };

function ab(p: P): [number, number] | null {
  const rho = Number(p.rho);
  if (rho <= 0) return null;
  return [p.p * (1 - rho) / rho, (1 - p.p) * (1 - rho) / rho];
}
// Mean over tasks of p_i^k (all succeed) and 1 − mean of (1 − p_i)^k (at least one).
function hatAt(p: P, k: number): number {
  const s = ab(p);
  if (!s) return Math.pow(p.p, k);
  let m = 1;
  for (let j = 0; j < k; j++) m *= (s[0] + j) / (s[0] + s[1] + j);
  return m;
}
function atAt(p: P, k: number): number {
  const s = ab(p);
  if (!s) return 1 - Math.pow(1 - p.p, k);
  let m = 1;
  for (let j = 0; j < k; j++) m *= (s[1] + j) / (s[0] + s[1] + j);
  return 1 - m;
}
function quantiles(p: P, qs: number[]): number[] {
  const s = ab(p);
  return qs.map((q) => (s ? betaQuantile(q, s[0], s[1]) : p.p));
}

const pts = (v: number) => (v * 100).toFixed(1);

function vars(p: P) {
  const hat = hatAt(p, p.k), at = atAt(p, p.k), nh = Math.pow(p.p, p.k), na = 1 - Math.pow(1 - p.p, p.k);
  const [q10, q90] = quantiles(p, [0.1, 0.9]);
  return {
    p: pct(p.p), k: p.k, rho: p.rho, hat: pct(hat, 1), at: pct(at, 1), nhat: pct(nh, 1), nat: pct(na, 1),
    dh: pts(hat - nh), da: pts(na - at), q10: pct(q10), q90: pct(q90),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.hat, width: 2.4 },
    { kind: "dash", color: R.sut, label: L.naiveHat },
    { kind: "line", color: R.s2, label: L.at, width: 2.4 },
    { kind: "dash", color: R.s2, label: L.naiveAt },
  ]);
  const top = 14 + lg.height + 22;
  const fo = { w: W, top, height: narrow ? 200 : 240, xDomain: [1, KMAX] as [number, number], yDomain: [0, 1] as [number, number], xTitle: L.x, yTitle: L.y, yFormat: (v: number) => pct(v), xFormat: (v: number) => String(Math.round(v)) };
  // Both panels share one right edge, the one that keeps the strip's "100%" inside.
  const f0 = frame(fo);
  const f = frame({ ...fo, right: fitRight(W, f0.right, (r) => linear([0, 1], [f0.left, r]), { count: narrow ? 4 : 5, format: (v) => pct(v) }) });
  const ks = Array.from({ length: KMAX }, (_, i) => i + 1);
  const out = [lg.svg, frameAxes(f, { xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v), xFormat: (v) => String(Math.round(v)) })];
  out.push(curve(f, ks, ks.map((k) => Math.pow(p.p, k)), { stroke: R.sut, "stroke-dasharray": "5 4", "stroke-width": 1.6 }));
  out.push(curve(f, ks, ks.map((k) => 1 - Math.pow(1 - p.p, k)), { stroke: R.s2, "stroke-dasharray": "5 4", "stroke-width": 1.6 }));
  out.push(curve(f, ks, ks.map((k) => hatAt(p, k)), { stroke: R.sut, "stroke-width": 2.4 }));
  out.push(curve(f, ks, ks.map((k) => atAt(p, k)), { stroke: R.s2, "stroke-width": 2.4 }));
  const x = f.x(p.k);
  out.push(el("line", { x1: x, x2: x, y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-dasharray": "3 3" }));
  out.push(el("circle", { cx: x, cy: f.y(Math.pow(p.p, p.k)), r: 3.6, fill: C.paper, stroke: R.sut, "stroke-width": 1.8 }));
  out.push(el("circle", { cx: x, cy: f.y(1 - Math.pow(1 - p.p, p.k)), r: 3.6, fill: C.paper, stroke: R.s2, "stroke-width": 1.8 }));
  out.push(el("circle", { cx: x, cy: f.y(hatAt(p, p.k)), r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  out.push(el("circle", { cx: x, cy: f.y(atAt(p, p.k)), r: 4.6, fill: R.s2, stroke: C.paper, "stroke-width": 1.5 }));
  // The k label sits above the plot, clear of every curve.
  const anchor = x < f.left + 24 ? "start" : x > f.right - 24 ? "end" : "middle";
  out.push(text(anchor === "start" ? x - 2 : anchor === "end" ? x + 2 : x, f.top - 6, `k = ${p.k}`, { "font-size": TYPE.small, "text-anchor": anchor, class: "fig-t-muted" }));

  // The strip: forty tasks at the Beta quantiles. Each dot keeps its true x; dots closer
  // than a dot's width are stacked upward from the axis, and a tall pile is squeezed to
  // fit the strip, so a pile's height still shows how many tasks share that rate.
  const sTop = f.bottom + 58, stripH = 40, rad = 2.6;
  const sx = linear([0, 1], [f.left, f.right]);
  out.push(text(f.left, sTop - 10, L.strip, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const qs = quantiles(p, Array.from({ length: NTASK }, (_, i) => (i + 0.5) / NTASK)).sort((a, b) => a - b);
  const piles: number[][] = [];
  for (const q of qs) {
    const last = piles[piles.length - 1];
    if (last && sx(q) - sx(last[0]) < 2 * rad) last.push(q);
    else piles.push([q]);
  }
  const sBottom = sTop + stripH + 6;
  for (const pile of piles) {
    const step = pile.length > 1 ? Math.min(2 * rad + 1, (stripH - 2 * rad) / (pile.length - 1)) : 0;
    pile.forEach((q, i) => out.push(el("circle", { cx: sx(q), cy: sBottom - 4 - rad - i * step, r: rad, fill: R.sut, opacity: 0.7 })));
  }
  out.push(axis({ scale: sx, orient: "bottom", at: sBottom, span: [sTop, sBottom], title: L.stripAxis, count: narrow ? 4 : 5, format: (v) => pct(v) }));
  const ro = readout(tpl(p.k === 1 ? L.one : ab(p) ? L.mixed : L.same, vars(p)), W, sBottom + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c13-mix",
  title: { en: "pass^k and pass@k when tasks differ", zh: "任务难度不一时的 pass^k 与 pass@k" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    alike: (p) => ({ ...p, rho: "0" }),
    one: (p) => ({ ...p, k: 1, p: 0.3 }),
    extreme: (p) => ({ ...p, rho: "0.8", p: 0.3, k: 10 }),
  },
});
