// How errors accumulate over steps. If every step succeeds with probability p, and the
// steps are independent and a failed step cannot be undone, a task of n steps succeeds
// with probability p^n. The second curve lets a failed step be noticed and retried once:
// with probability r the agent notices, and the retry succeeds with probability p again,
// so a step succeeds with p + (1 - p)·r·p. A share q of the steps cannot be undone (a
// deleted table, a payment sent): there a failure ends the task whatever the agent
// notices, so the second curve is (p'^(1-q) · p^q)^n. The marked point is the reader's n.
// A spread s lets tasks differ: each task's p is drawn from a Beta distribution with mean
// p and standard deviation s. Forty such tasks are dots at the reader's n (each at its
// own p_i^n, no recovery), and a third curve is the mean over tasks of p_i^n, computed
// exactly for the Beta distribution. Steps within a task share its p, so failures cluster
// and that mean lies above p^n. The tasks are seeded draws: the same settings give the
// same dots. The model is the book's own illustration, not a fit to any agent.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { curve, legend } from "bookkit/figures/lib/plot.ts";
import { frame } from "./lib/frame.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { R } from "./lib/roles.ts";
import { beta, rng } from "./lib/sim.ts";
import { frameAxesGap, placeLabel, textBox, type Spot } from "./lib/charts.ts";

const labels = {
  zh: {
    x: "步数 n", y: "整个任务成功的概率",
    plain: "出错不能挽回：pⁿ", recover: "可撤销的步骤出错后，以概率 r 发现并重试一次",
    tasks: "任务之间 p 不同时，各任务整体成功率的平均", dots: "每个点是一个任务（出错不能挽回）",
    read: "单步成功率 {p}，{n} 步：出错不能挽回时整体成功率 {a}；能发现并重试时 {b}（其中 {q} 的步骤不可撤销）。",
    readSpread: "各任务的 p 以 {s} 的标准差散布在 {p} 周围时，{n} 步的整体成功率从 {lo} 到 {hi} 不等，平均 {c}，高于 pⁿ 的 {a}。",
    describe: "单步成功率为 {p} 时，整体成功率随步数下降。{n} 步时，出错不能挽回为 {a}；可撤销的步骤出错后以概率 {r} 发现并重试一次、{q} 的步骤不可撤销时为 {b}。",
    describeSpread: "各任务的单步成功率以 {s} 的标准差散布时，40 个模拟任务在 {n} 步的整体成功率从 {lo} 到 {hi}，平均 {c}，高于 pⁿ。",
  },
  en: {
    x: "Steps n", y: "Probability the whole task succeeds",
    plain: "No recovery: pⁿ", recover: "Reversible error noticed (prob. r), retried once",
    tasks: "Mean over tasks when p differs between tasks", dots: "Each dot is a task (no recovery)",
    read: "Per-step success {p}, {n} steps: {a} without recovery; {b} with noticing and one retry ({q} of the steps irreversible).",
    readSpread: "With each task's p spread around {p} with standard deviation {s}, whole-task success at {n} steps ranges from {lo} to {hi}, with mean {c}, above the {a} of pⁿ.",
    describe: "With per-step success {p}, the chance that the whole task succeeds falls with the number of steps. At {n} steps it is {a} without recovery, and {b} when a failed reversible step is noticed with probability {r} and retried once and {q} of the steps cannot be undone.",
    describeSpread: "With per-step success spread across tasks with standard deviation {s}, 40 simulated tasks succeed at {n} steps with probabilities from {lo} to {hi}, mean {c}, above pⁿ.",
  },
};

const params = {
  p: { kind: "range", label: { en: "Per-step success p", zh: "单步成功率 p" }, min: 0.8, max: 0.999, default: 0.95, step: 0.001, percent: true },
  n: { kind: "range", label: { en: "Steps n", zh: "步数 n" }, min: 1, max: 60, default: 20, step: 1 },
  r: { kind: "range", label: { en: "Chance a failure is noticed r", zh: "发现出错的概率 r" }, min: 0, max: 1, default: 0.5, step: 0.05, percent: true },
  q: { kind: "range", label: { en: "Share of irreversible steps q", zh: "不可撤销步骤的比例 q" }, min: 0, max: 1, default: 0, step: 0.05, percent: true },
  s: { kind: "range", label: { en: "Spread of p across tasks (SD) s", zh: "任务之间 p 的标准差 s" }, min: 0, max: 0.05, default: 0.03, step: 0.005, percent: true },
} as const;

type P = { p: number; n: number; r: number; q: number; s: number };
const NMAX = 60;
const plainAt = (p: P, n: number) => Math.pow(p.p, n);
const stepRecover = (p: P) => p.p + (1 - p.p) * p.r * p.p;
const recoverAt = (p: P, n: number) => Math.pow(Math.pow(stepRecover(p), 1 - p.q) * Math.pow(p.p, p.q), n);

// Beta parameters with mean m and standard deviation s; the variance is capped below
// m(1 - m), the most a distribution on [0, 1] with that mean can have.
function betaMS(m: number, s: number): [number, number] {
  const v = Math.min(s * s, 0.5 * m * (1 - m));
  const k = (m * (1 - m)) / v - 1;
  return [m * k, (1 - m) * k];
}
// The mean of p_i^n when p_i ~ Beta(a, b): the product of (a + j) / (a + b + j), j < n.
function spreadAt(p: P, n: number): number {
  if (p.s <= 0) return plainAt(p, n);
  const [a, b] = betaMS(p.p, p.s);
  let m = 1;
  for (let j = 0; j < n; j++) m *= (a + j) / (a + b + j);
  return m;
}
const NTASK = 40;
function tasks(p: P): number[] {
  if (p.s <= 0) return [];
  const [a, b] = betaMS(p.p, p.s);
  const r = rng(Math.round(p.p * 1e4) * 7919 + Math.round(p.s * 1e4));
  return Array.from({ length: NTASK }, () => {
    const x = beta(r, a, b);
    return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : p.p;
  });
}

function vars(p: P) {
  const at = tasks(p).map((pi) => Math.pow(pi, p.n));
  return {
    p: pct(p.p, 1), n: p.n, r: pct(p.r), q: pct(p.q), s: pct(p.s, 1),
    a: pct(plainAt(p, p.n), 1), b: pct(recoverAt(p, p.n), 1), c: pct(spreadAt(p, p.n), 1),
    lo: pct(at.length ? Math.min(...at) : 0), hi: pct(at.length ? Math.max(...at) : 0),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const spread = p.s > 0;
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.plain },
    { kind: "dash", color: R.s2, label: L.recover },
    ...(spread ? [
      { kind: "line" as const, color: R.s3, label: L.tasks, dash: "1.5 3", width: 2.4 },
      { kind: "dot" as const, color: R.s3, label: L.dots, opacity: 0.6 },
    ] : []),
  ]);
  const top = 14 + lg.height + 6;
  const f = frame({ w: W, top, height: W < 480 ? 190 : 230, xDomain: [0, NMAX], yDomain: [0, 1], xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v) });
  const xs = Array.from({ length: NMAX }, (_, i) => i + 1);
  // The axes go in once the label's place is known (below), so their gridlines stop
  // short of it.
  const out = [
    lg.svg,
    "",
    curve(f, xs, xs.map((n) => recoverAt(p, n)), { stroke: R.s2, "stroke-dasharray": "6 4" }),
    curve(f, xs, xs.map((n) => plainAt(p, n)), { stroke: R.sut }),
  ];
  const pts = (at: (n: number) => number) => xs.map((n): [number, number] => [f.x(n), f.y(at(n))]);
  const lines = [pts((n) => recoverAt(p, n)), pts((n) => plainAt(p, n))];
  const dots: Array<[number, number, number]> = [];
  const x = f.x(p.n);
  out.push(el("line", { x1: x, x2: x, y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-dasharray": "3 3" }));
  if (spread) {
    out.push(curve(f, xs, xs.map((n) => spreadAt(p, n)), { stroke: R.s3, "stroke-dasharray": "1.5 3", "stroke-width": 2.4, "stroke-linecap": "round" }));
    lines.push(pts((n) => spreadAt(p, n)));
    // Each task a dot at its own p_i^n, spread sideways by a fixed offset so dots at the
    // same height stay apart.
    const jr = rng(97);
    for (const pi of tasks(p)) {
      const dx = (jr() - 0.5) * 16;
      out.push(el("circle", { cx: x + dx, cy: f.y(Math.pow(pi, p.n)), r: 2.6, fill: R.s3, opacity: 0.55 }));
      dots.push([x + dx, f.y(Math.pow(pi, p.n)), 2.6]);
    }
  }
  out.push(el("circle", { cx: x, cy: f.y(plainAt(p, p.n)), r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  out.push(el("circle", { cx: x, cy: f.y(recoverAt(p, p.n)), r: 4.2, fill: C.paper, stroke: R.s2, "stroke-width": 2 }));
  dots.push([x, f.y(plainAt(p, p.n)), 4.6 + 0.75], [x, f.y(recoverAt(p, p.n)), 4.2 + 1]);
  // The step count beside the marker line: at the top on the side with room, else the
  // first place down the line, on either side, that no curve or dot passes through.
  const nl = `n = ${p.n}`, left = x > W - 60;
  const spots: Spot[] = [];
  const reach = left ? x - 8 - f.left : f.right - x - 8;
  for (let y = f.top + 10; y <= f.bottom - 4; y += 6) {
    spots.push(left ? [x - 6, y, "end"] : [x + 6, y, "start"]);
    if (reach < 60) continue;
    spots.push(left ? [x + 6, y, "start"] : [x - 6, y, "end"]);
  }
  const at = placeLabel(nl, TYPE.small, spots, { lines, dots }, { x0: f.left, y0: f.top, x1: W - 2, y1: f.bottom }) ?? spots[0];
  out.push(text(at[0], at[1], nl, { "font-size": TYPE.small, "text-anchor": at[2], class: "fig-t-muted fig-t-halo" }));
  out[1] = frameAxesGap(f, { xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v) }, [textBox(at[0], at[1], nl, TYPE.small, at[2])]);
  const ro = readout(tpl(L.read, vars(p)) + (spread ? (lang === "en" ? " " : "") + tpl(L.readSpread, vars(p)) : ""), W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  return tpl(L.describe, vars(st.p)) + (st.p.s > 0 ? " " + tpl(L.describeSpread, vars(st.p)) : "");
}

export default defineFigure({
  name: "c01-steps",
  title: { en: "Errors accumulate over steps", zh: "误差随步数累积" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
