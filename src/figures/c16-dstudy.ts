// The decision study: how the reliability of a ranking would change with more tasks, more
// trials per task or more harnesses, predicted from the companion data's variance
// components, with a 95% band. Chapter 4 drew the same prediction for the coding
// project's point estimates; this figure adds the uncertainty of the components, the
// other projects, the index of dependability, and the harness as a fixed facet.
//
// The mean squares, degrees of freedom and the linear combinations that turn them into
// components were written out by code/stats/variance.py (agent failures only, lost trials
// corrected; the coefficients of the combinations carry that correction). The band is the
// 2.5th and 97.5th percentiles over 5,000 draws of the mean squares (each mean square
// times df / chi-square with df degrees of freedom, components truncated at zero), the
// generalized interval of variance.py computed again here; its ends can differ from the
// script's by a unit in the second decimal.
//
// For a ranking of systems the relative error is (σ²_st + σ²_e / k) / n; for models with
// the harness random it gains σ²_mh / n_h, which more tasks cannot shrink, so the curve
// levels off (dotted line: its limit); with the harness fixed σ²_mh joins the universe
// score. The index of dependability adds the components without the object's name
// (task, harness, harness × task). A marker sits at the data's number of tasks.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { frame, legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { readoutFit } from "./lib/budget.ts";
import { R } from "./lib/roles.ts";
import { gamma, rng } from "./lib/sim.ts";
import { axisGrid, placeLabelSoft, textBox, type Box, type Spot } from "./lib/charts.ts";

interface G { n: Record<string, number>; ms: Record<string, number>; df: Record<string, number>; lin: Record<string, Record<string, number>> }

// variance.py, agent failures only, 2026-12-13.
const DATA: Record<string, G> = {
  "coding.system": {n: {"system": 6, "task": 60, "trial": 5}, ms: {"system:task:trial": 0.153328, "system:task": 0.228074, "system": 2.86745, "task": 2.56931}, df: {"system:task:trial": 1357.0, "system:task": 295.0, "system": 5.0, "task": 59.0}, lin: {"system:task:trial": {"system:task:trial": 1.0}, "system:task": {"system:task": 0.2, "system:task:trial": -0.213935}, "system": {"system": 0.00333333, "system:task": -0.00333333}, "task": {"task": 0.0333333, "system:task": -0.0333333}}},
  "coding.model": {n: {"model": 3, "harness": 2, "task": 60, "trial": 5}, ms: {"model:harness:task:trial": 0.153328, "model:harness:task": 0.199451, "model:harness": 3.38838, "model:task": 0.274103, "harness:task": 0.193259, "model": 3.76727, "harness": 0.0259414, "task": 2.56931}, df: {"model:harness:task:trial": 1357.0, "model:harness:task": 118.0, "model:harness": 2.0, "model:task": 118.0, "harness:task": 59.0, "model": 2.0, "harness": 1.0, "task": 59.0}, lin: {"model:harness:task:trial": {"model:harness:task:trial": 1.0}, "model:harness:task": {"model:harness:task": 0.2, "model:harness:task:trial": -0.213935}, "model:harness": {"model:harness": 0.00333333, "model:harness:task": -0.00333333}, "model:task": {"model:task": 0.1, "model:harness:task": -0.1}, "harness:task": {"harness:task": 0.0666667, "model:harness:task": -0.0666667}, "model": {"model": 0.00166667, "model:harness:task": 0.00166667, "model:harness": -0.00166667, "model:task": -0.00166667}, "harness": {"harness": 0.00111111, "model:harness:task": 0.00111111, "model:harness": -0.00111111, "harness:task": -0.00111111}, "task": {"task": 0.0333333, "model:harness:task": 0.0333333, "model:task": -0.0333333, "harness:task": -0.0333333}}},
  "travel.system": {n: {"system": 6, "task": 60, "trial": 5}, ms: {"system:task:trial": 0.158303, "system:task": 0.209996, "system": 0.636917, "task": 2.51554}, df: {"system:task:trial": 1391.0, "system:task": 295.0, "system": 5.0, "task": 59.0}, lin: {"system:task:trial": {"system:task:trial": 1.0}, "system:task": {"system:task": 0.2, "system:task:trial": -0.210648}, "system": {"system": 0.00333333, "system:task": -0.00333333}, "task": {"task": 0.0333333, "system:task": -0.0333333}}},
  "travel.model": {n: {"model": 3, "harness": 2, "task": 60, "trial": 5}, ms: {"model:harness:task:trial": 0.158303, "model:harness:task": 0.193974, "model:harness": 0.626354, "model:task": 0.213826, "harness:task": 0.234379, "model": 0.763437, "harness": 0.405, "task": 2.51554}, df: {"model:harness:task:trial": 1391.0, "model:harness:task": 118.0, "model:harness": 2.0, "model:task": 118.0, "harness:task": 59.0, "model": 2.0, "harness": 1.0, "task": 59.0}, lin: {"model:harness:task:trial": {"model:harness:task:trial": 1.0}, "model:harness:task": {"model:harness:task": 0.2, "model:harness:task:trial": -0.210648}, "model:harness": {"model:harness": 0.00333333, "model:harness:task": -0.00333333}, "model:task": {"model:task": 0.1, "model:harness:task": -0.1}, "harness:task": {"harness:task": 0.0666667, "model:harness:task": -0.0666667}, "model": {"model": 0.00166667, "model:harness:task": 0.00166667, "model:harness": -0.00166667, "model:task": -0.00166667}, "harness": {"harness": 0.00111111, "model:harness:task": 0.00111111, "model:harness": -0.00111111, "harness:task": -0.00111111}, "task": {"task": 0.0333333, "model:harness:task": 0.0333333, "model:task": -0.0333333, "harness:task": -0.0333333}}},
  "robot.system": {n: {"system": 3, "task": 30, "trial": 5}, ms: {"system:task:trial": 0.158795, "system:task": 0.287238, "system": 1.91085, "task": 1.13237}, df: {"system:task:trial": 343.0, "system:task": 58.0, "system": 2.0, "task": 29.0}, lin: {"system:task:trial": {"system:task:trial": 1.0}, "system:task": {"system:task": 0.2, "system:task:trial": -0.210556}, "system": {"system": 0.00666667, "system:task": -0.00666667}, "task": {"task": 0.0666667, "system:task": -0.0666667}}},
  "research.system": {n: {"system": 3, "task": 20, "trial": 3}, ms: {"system:task:trial": 0.347087, "system:task": 0.445376, "system": 5.28785, "task": 3.42208}, df: {"system:task:trial": 103.0, "system:task": 38.0, "system": 2.0, "task": 19.0}, lin: {"system:task:trial": {"system:task:trial": 1.0}, "system:task": {"system:task": 0.333333, "system:task:trial": -0.380556}, "system": {"system": 0.0166667, "system:task": -0.0166667}, "task": {"task": 0.111111, "system:task": -0.111111}}},
};

type Design = "coding.system" | "coding.model" | "coding.fixed" | "travel.system" | "travel.model" | "robot.system" | "research.system";
const DESIGNS: Design[] = ["coding.system", "coding.model", "coding.fixed", "travel.system", "travel.model", "robot.system", "research.system"];
const SOURCE: Record<Design, string> = {
  "coding.system": "coding.system", "coding.model": "coding.model", "coding.fixed": "coding.model",
  "travel.system": "travel.system", "travel.model": "travel.model", "robot.system": "robot.system", "research.system": "research.system",
};
const isModel = (d: Design) => SOURCE[d].endsWith(".model");
const DRAWS = 5000;
const TARGET = 0.9;

const comps = (gs: G, ms: Record<string, number>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [V, lin] of Object.entries(gs.lin)) {
    let v = 0;
    for (const [X, c] of Object.entries(lin)) v += c * ms[X];
    out[V] = Math.max(0, v);
  }
  return out;
};

// Each draw's components are stored as an array in the order of KEYS[src], so the
// band's coefficients are two dot products with weights computed once per state.
const cache = new Map<string, Float64Array[]>();
const KEYS = new Map<string, string[]>();
function keys(src: string): string[] {
  let k = KEYS.get(src);
  if (!k) { k = Object.keys(comps(DATA[src], DATA[src].ms)); KEYS.set(src, k); }
  return k;
}
function draws(src: string): Float64Array[] {
  const hit = cache.get(src);
  if (hit) return hit;
  const gs = DATA[src], r = rng(1600 + src.length), ks = keys(src);
  const out: Float64Array[] = [];
  for (let i = 0; i < DRAWS; i++) {
    const ms: Record<string, number> = {};
    for (const [X, m] of Object.entries(gs.ms)) ms[X] = (gs.df[X] * m) / (2 * gamma(r, gs.df[X] / 2));
    const c = comps(gs, ms);
    out.push(Float64Array.from(ks, (k) => c[k]));
  }
  cache.set(src, out);
  return out;
}

// Brennan's rules, as in variance.coefficients: each component's weight in the
// universe-score variance and in the error, after division by its sample sizes.
function weights(ks: string[], obj: string, n: Record<string, number>, fixedF: string[], phi: boolean): { t: Float64Array; e: Float64Array } {
  const t = new Float64Array(ks.length), e = new Float64Array(ks.length);
  ks.forEach((key, i) => {
    const parts = key.split(":");
    let div = 1;
    for (const q of parts) if (q !== obj) div *= n[q];
    const rand = parts.filter((q) => q !== obj && !fixedF.includes(q));
    if (parts.includes(obj) && rand.length === 0) t[i] = 1 / div;
    else if (parts.includes(obj)) e[i] = 1 / div;
    else if (rand.length && phi) e[i] = 1 / div;
  });
  return { t, e };
}

function coef(c: ArrayLike<number>, w: { t: Float64Array; e: Float64Array }): number {
  let tau = 0, err = 0;
  for (let i = 0; i < w.t.length; i++) { tau += c[i] * w.t[i]; err += c[i] * w.e[i]; }
  return tau + err > 0 ? tau / (tau + err) : 0;
}

const labels = {
  zh: {
    "coding.system": "编码：系统", "coding.model": "编码：模型，harness 随机", "coding.fixed": "编码：模型，harness 固定",
    "travel.system": "旅行：系统", "travel.model": "旅行：模型，harness 随机", "robot.system": "机器人：系统", "research.system": "研究：系统",
    x: "任务数（对数刻度）", G: "概化系数 Eρ²", P: "依存性指数 Φ",
    est: "按估计的分量", band: "95% 区间", lim: "任务无穷多时的极限", here: "数据中的任务数",
    read: "{design}，{nh}每个任务 {k} 次试验：数据中的 {n0} 个任务给出 {coef} {v}（95% 区间 {lo} 到 {hi}）。{need}",
    nh: "{h} 个 harness，",
    need: "按点估计，要到 {t} 约需 {N} 个任务；区间的下端到 {t} 要 {Nlo}。",
    needLo: "按点估计，要到 {t} 约需 {N} 个任务；区间的下端在 1,000 个任务内到不了 {t}。",
    never: "任务再多，点估计也只能到 {lim}；要更高，只能增加 harness，或把结论收窄到这几个 harness。",
    zero: "对象之间的方差估计为 0，系数为 0；区间说明数据也容得下相当大的值。",
    already: "数据中的任务数已经够到 {t}。",
    describe: "{design}的决策研究：{coef}随任务数的变化，每个任务 {k} 次试验，带 95% 区间。数据中的 {n0} 个任务处为 {v}（{lo} 到 {hi}）。",
  },
  en: {
    "coding.system": "Coding: systems", "coding.model": "Coding: models, harness random", "coding.fixed": "Coding: models, harness fixed",
    "travel.system": "Travel: systems", "travel.model": "Travel: models, harness random", "robot.system": "Robot: systems", "research.system": "Research: systems",
    x: "Tasks (log scale)", G: "Generalizability coefficient Eρ²", P: "Index of dependability Φ",
    est: "From the estimated components", band: "95% interval", lim: "Limit with infinitely many tasks", here: "Tasks in the data",
    read: "{design}, {nh}{k} trials per task: the {n0} tasks in the data give {coef} {v} (95% interval {lo} to {hi}). {need}",
    nh: "{h} harnesses, ",
    need: "By the point estimate, reaching {t} takes about {N} tasks; for the lower end of the interval to reach {t} takes {Nlo}.",
    needLo: "By the point estimate, reaching {t} takes about {N} tasks; the lower end of the interval does not reach {t} within 1,000 tasks.",
    never: "However many tasks there are, the point estimate only reaches {lim}; going higher takes more harnesses, or a conclusion narrowed to these harnesses.",
    zero: "The variance between the objects is estimated as 0, so the coefficient is 0; the interval shows that the data also allow fairly large values.",
    already: "The number of tasks in the data already reaches {t}.",
    describe: "Decision study for {design}: {coef} against the number of tasks, {k} trials per task, with the 95% interval. At the {n0} tasks in the data: {v} ({lo} to {hi}).",
  },
};

const params = {
  design: {
    kind: "choice", label: { zh: "设计", en: "Design" }, default: "coding.system", control: "buttons",
    options: DESIGNS.map((d) => ({ value: d, label: { zh: labels.zh[d], en: labels.en[d] } })),
  },
  coef: {
    kind: "choice", label: { zh: "系数", en: "Coefficient" }, default: "G", control: "buttons",
    options: [
      { value: "G", label: { zh: "概化系数 Eρ²（名次）", en: "Generalizability coefficient Eρ² (ranking)" } },
      { value: "P", label: { zh: "依存性指数 Φ（分数本身）", en: "Index of dependability Φ (the score itself)" } },
    ],
  },
  k: { kind: "range", label: { zh: "每个任务的试验次数", en: "Trials per task" }, min: 1, max: 10, default: 5, step: 1 },
  h: { kind: "range", label: { zh: "harness 的数量（对模型排名时）", en: "Harnesses (when ranking models)" }, min: 1, max: 8, default: 2, step: 1 },
} as const;

type P = { design: Design; coef: "G" | "P"; k: number; h: number };

function sizes(p: P, nTasks: number): Record<string, number> {
  const gs = DATA[SOURCE[p.design]];
  const n: Record<string, number> = { ...gs.n, task: nTasks, trial: p.k };
  if (isModel(p.design)) n.harness = p.h;
  return n;
}

function curveAt(p: P, nTasks: number): { est: number; lo: number; hi: number } {
  const src = SOURCE[p.design], gs = DATA[src];
  const obj = isModel(p.design) ? "model" : "system";
  const fx = p.design === "coding.fixed" ? ["harness"] : [];
  const n = sizes(p, nTasks), phi = p.coef === "P";
  const ks = keys(src), w = weights(ks, obj, n, fx, phi);
  const c0 = comps(gs, gs.ms);
  const est = coef(ks.map((k) => c0[k]), w);
  const ds = draws(src), vals = new Float64Array(ds.length);
  ds.forEach((c, i) => { vals[i] = coef(c, w); });
  vals.sort();
  return { est, lo: vals[Math.floor(0.025 * (DRAWS - 1))], hi: vals[Math.ceil(0.975 * (DRAWS - 1))] };
}

function limit(p: P): number | null {
  if (p.design !== "coding.model" && p.design !== "travel.model") return null;
  return curveAt(p, 1e9).est;
}

// The fewest tasks at which the curve (or the band's lower end) reaches the target, by
// bisection: both rise with the number of tasks.
function tasksFor(p: P, which: "est" | "lo"): number | null {
  if (curveAt(p, 1000)[which] < TARGET) return null;
  let a = 1, b = 1000;
  while (b - a > 1) {
    const m = Math.floor((a + b) / 2);
    if (curveAt(p, m)[which] >= TARGET) b = m; else a = m;
  }
  return b;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang] as Record<string, string>;
  const n0 = DATA[SOURCE[p.design]].n.task;
  const at = curveAt(p, n0);
  const lim = limit(p);
  let need: string;
  if (at.est === 0) need = L.zero;
  else if (at.est >= TARGET) need = tpl(L.already, { t: fixed(TARGET, 1) });
  else if (lim !== null && lim < TARGET) need = tpl(L.never, { lim: fixed(lim, 2) });
  else {
    const N = tasksFor(p, "est"), Nlo = tasksFor(p, "lo");
    need = N === null ? tpl(L.never, { lim: fixed(curveAt(p, 1e9).est, 2) })
      : Nlo === null ? tpl(L.needLo, { t: fixed(TARGET, 1), N: String(N) })
      : tpl(L.need, { t: fixed(TARGET, 1), N: String(N), Nlo: String(Nlo) });
  }
  return {
    design: L[p.design], nh: isModel(p.design) ? tpl(L.nh, { h: p.h }) : "", k: p.k, n0, coef: p.coef === "P" ? "Φ" : "Eρ²",
    v: fixed(at.est, 2), lo: fixed(at.lo, 2), hi: fixed(at.hi, 2), need,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<string, string>, p = st.p, W = st.w;
  const lim = limit(p);
  const items: Parameters<typeof legend>[3] = [
    { kind: "line", color: R.sut, label: L.est },
    { kind: "band", color: R.sutBand, label: L.band },
  ];
  if (lim !== null) items.push({ kind: "dash", color: C.ink3, label: L.lim, width: 1.2, dash: "2 3" });
  const lg = legend(10, 14, W - 20, items);
  const top = 14 + lg.height + 10;
  const yT = p.coef === "P" ? L.P : L.G;
  // The left margin holds the rotated title beside five tick labels; the right margin
  // holds half of the last tick label, "1000".
  const height = W < 480 ? 220 : 260;
  const left = titledLeft({ scale: linear([0, 1], [top + height, top]), count: 5 }, W < 480 ? 40 : 52);
  const f0 = frame({ w: W, top, height, yDomain: [0, 1], yTitle: yT, yCount: 5, left, right: W - 18 });
  const x = log([10, 1000], [f0.left, f0.right]);
  const xs = Array.from({ length: 61 }, (_, i) => 10 * 100 ** (i / 60));
  const pts = xs.map((n) => curveAt(p, n));
  const out: string[] = [lg.svg];
  const up = xs.map((v, i) => [x(v), f0.y(pts[i].hi)] as [number, number]);
  const dn = xs.map((v, i) => [x(v), f0.y(pts[i].lo)] as [number, number]).reverse();
  const est = xs.map((v, i) => [x(v), f0.y(pts[i].est)] as [number, number]);
  const n0 = DATA[SOURCE[p.design]].n.task, at = curveAt(p, n0), mx = x(n0);
  const yT0 = f0.y(TARGET), yL = lim !== null ? f0.y(lim) : NaN;
  const tLine: Array<[number, number]> = [[f0.left, yT0], [f0.right, yT0]], lLine: Array<[number, number]> = [[f0.left, yL], [f0.right, yL]], mLine: Array<[number, number]> = [[mx, f0.top], [mx, f0.bottom]];
  // The three labels keep clear of the band's edge, the curve, the marker dot, the other
  // lines and each other, and off the band itself where there is room (a wide band can
  // leave none); the gridlines stop short of them.
  const within = { x0: f0.left + 2, y0: f0.top, x1: f0.right, y1: f0.bottom };
  const boxes: Box[] = [];
  const band = [...up, ...dn];
  const obst = (own: Array<[number, number]>) => ({
    lines: [[...band, band[0]], est, tLine, mLine, ...(lim !== null ? [lLine] : [])].filter((l) => l !== own),
    dots: [[mx, f0.y(at.est), 4.4]] as Array<[number, number, number]>,
    boxes,
  });
  const put = (s: string, spots: Spot[], own: Array<[number, number]>): Spot => {
    const sp = placeLabelSoft(s, TYPE.small, spots, obst(own), { areas: [band] }, within) ?? spots[0];
    boxes.push(textBox(sp[0], sp[1], s, TYPE.small, sp[2]));
    return sp;
  };
  // The marker's label at the bottom of the plot unless the curve's band reaches down there,
  // else the nearest clear place along the marker line, on either side.
  const hereSpots: Spot[] = [[mx + 6, at.lo > 0.18 ? f0.bottom - 6 : f0.top + 12, "start"]];
  for (let yy = f0.bottom - 6; yy >= f0.top + 12; yy -= 12) hereSpots.push([mx + 6, yy, "start"], [mx - 6, yy, "end"]);
  const hereAt = put(L.here, hereSpots, mLine);
  const tStr = fixed(TARGET, 1), tSpots: Spot[] = [];
  for (let xx = f0.left + 4; xx < f0.right - 20; xx += 12) tSpots.push([xx, yT0 - 4, "start"], [xx, yT0 + 13, "start"]);
  const tAt = put(tStr, tSpots, tLine);
  let lAt: Spot | null = null;
  const lStr = lim !== null ? fixed(lim, 2) : "";
  if (lim !== null) {
    const lSpots: Spot[] = [];
    for (let xx = f0.right - 2; xx > f0.left + 30; xx -= 12) lSpots.push([xx, yL - 5, "end"], [xx, yL + 13, "end"]);
    lAt = put(lStr, lSpots, lLine);
  }
  out.push(axis({ scale: f0.y, orient: "left", at: f0.left, span: [f0.left, f0.right], grid: false, title: yT, count: 5 }));
  out.push(...axisGrid(f0.y, "left", [f0.left, f0.right], { count: 5 }, boxes));
  out.push(axis({ scale: x, orient: "bottom", at: f0.bottom, span: [f0.top, f0.bottom], grid: false, title: L.x, ticks: [10, 30, 100, 300, 1000], format: (v) => String(v) }));
  out.push(...axisGrid(x, "bottom", [f0.top, f0.bottom], { ticks: [10, 30, 100, 300, 1000] }, boxes));
  out.push(el("path", { d: linePath(up) + " L" + dn.map(([a, b]) => `${a},${b}`).join(" L") + " Z", fill: R.sutBand, stroke: "none" }));
  out.push(el("line", { x1: f0.left, x2: f0.right, y1: yT0, y2: yT0, stroke: C.rule, "stroke-width": 1 }));
  out.push(text(tAt[0], tAt[1], tStr, { "font-size": TYPE.small, "text-anchor": tAt[2], class: "fig-t-muted fig-t-halo" }));
  if (lim !== null && lAt) {
    out.push(el("line", { x1: f0.left, x2: f0.right, y1: yL, y2: yL, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "2 3" }));
    out.push(text(lAt[0], lAt[1], lStr, { "font-size": TYPE.small, "text-anchor": lAt[2], class: "fig-t-muted fig-t-halo" }));
  }
  out.push(el("path", { d: linePath(est), fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  out.push(el("line", { x1: mx, x2: mx, y1: f0.top, y2: f0.bottom, stroke: C.ink3, "stroke-dasharray": "3 3" }));
  out.push(text(hereAt[0], hereAt[1], L.here, { "font-size": TYPE.small, "text-anchor": hereAt[2], class: "fig-t-muted fig-t-halo" }));
  out.push(el("circle", { cx: mx, cy: f0.y(at.est), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, f0.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c16-dstudy",
  title: { en: "How much reliability more tasks, trials, or harnesses bring", zh: "多加任务、试验或 harness 各能换来多少信度" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
