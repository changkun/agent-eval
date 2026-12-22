// A parameterized task family against independent tasks: the 95% interval for one
// system's success rate as the number of task instances grows, on a log axis.
//
// Both bands use chapter 6's setting (sec-tasks-count): expected success rate p = 0.5,
// k = 3 trials per instance, and a share rho = 0.4 of the variance of a single trial
// between instances, so one instance's success rate has variance
// V = p(1 - p)(rho + (1 - rho)/k) = 0.15, and N independent instances give the
// half-width 1.96 sqrt(V / N) (58 instances for ±10 points, 231 for ±5, as in chapter 6).
// G templates with m = N / G instances each form clusters: by the design effect of
// chapter 15 (eq-c15-deff), the variance is V [1 + (m - 1) rho_g] / N, where rho_g is
// the correlation between the success rates of two instances of one template. As m
// grows the half-width falls only to 1.96 sqrt(V rho_g / G), drawn dashed.
//
// The dots are simulated evaluations, 20 at each of N = 2G, 10G and 50G: independent
// instances draw their chance from a beta distribution with mean p and variance
// rho p(1 - p) = 0.1; a family draws each template's mean with variance V rho_g, then
// each instance's chance around it so that the two together keep the variance 0.1;
// then k trials. So the dots scatter as the bands say. G and rho_g are illustrative.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { beta, binomial, rng } from "./lib/sim.ts";
import { wrapNum } from "./lib/intervals.ts";
import { measure } from "./lib/cards.ts";

const P0 = 0.5, K = 3, RHO_T = 0.4, Z = 1.96;
const V = P0 * (1 - P0) * (RHO_T + (1 - RHO_T) / K); // 0.15
const VPI = RHO_T * P0 * (1 - P0); // variance of an instance's chance, 0.1
const NMIN = 5, NMAX = 2000, SIMS = 20, M_READ = 20;

const labels = {
  zh: {
    x: "实例数（对数刻度）",
    y: "成功率的估计",
    ind: "相互独立的任务",
    fam: "{g} 个模板生成的实例",
    floor: "实例再多，半宽也不低于 ±{f}",
    read: "{g} 个模板、ρ组 = {rho}：每个模板 {m} 个实例、共 {n} 个时，设计效应 {deff}，相当于约 {neff} 个相互独立的任务，半宽约 ±{hw} 个百分点；实例再多，半宽也不低于 ±{floor} 个百分点。要到 ±10，至少要 {gmin} 个模板。相互独立的任务 58 个到 ±10，231 个到 ±5。",
    describe: "{g} 个模板、ρ组 = {rho}：每个模板 {m} 个实例时设计效应 {deff}，相当于约 {neff} 个独立任务，半宽 ±{hw} 个百分点，下限 ±{floor}；至少 {gmin} 个模板才能到 ±10。",
  },
  en: {
    x: "Number of instances (log scale)",
    y: "Estimated success rate",
    ind: "independent tasks",
    fam: "instances of {g} templates",
    floor: "half-width limit as instances grow: ±{f}",
    read: "{g} templates, ρ_group = {rho}: with {m} instances per template, {n} in all, the design effect is {deff}, worth about {neff} independent tasks, a half-width of about ±{hw} points; however many instances, the half-width is never below ±{floor} points. Reaching ±10 takes at least {gmin} templates. Independent tasks: 58 for ±10, 231 for ±5.",
    describe: "{g} templates, ρ_group = {rho}: {m} instances per template give a design effect of {deff}, about {neff} independent tasks, ±{hw} points, limit ±{floor}; at least {gmin} templates reach ±10.",
  },
};

const params = {
  g: {
    kind: "choice", label: { en: "Templates G", zh: "模板数 G" }, default: 10, control: "buttons",
    options: [5, 10, 20, 40].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
  rho: {
    kind: "choice", label: { en: "Correlation within a template, ρ", zh: "同一模板内的相关 ρ组" }, default: 0.3, control: "buttons",
    options: [0.1, 0.3, 0.5].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
} as const;

type P = { g: number; rho: number };

const halfInd = (n: number) => Z * Math.sqrt(V / n);
const deff = (p: P, n: number) => 1 + (n / p.g - 1) * p.rho;
const halfFam = (p: P, n: number) => Z * Math.sqrt((V * deff(p, n)) / n);
const floorFam = (p: P) => Z * Math.sqrt((V * p.rho) / p.g);
const gMin = (p: P, h = 0.1) => Math.ceil((Z * Z * V * p.rho) / (h * h));

function vars(p: P) {
  const n = M_READ * p.g, d = deff(p, n);
  return {
    g: p.g, rho: p.rho, m: M_READ, n: n.toLocaleString("en-US"), deff: d.toFixed(1),
    neff: Math.round(n / d), hw: (halfFam(p, n) * 100).toFixed(1), floor: (floorFam(p) * 100).toFixed(1), gmin: gMin(p),
  };
}

// Estimates of simulated evaluations at N = 2G, 10G, 50G (those on the axis).
function simulate(p: P): { n: number; ind: number[]; fam: number[] }[] {
  const r = rng(32 + p.g * 7 + Math.round(p.rho * 10) * 131);
  const vf = V * p.rho, vi = VPI - vf;
  const kf = (P0 * (1 - P0)) / vf - 1; // template means: Beta(P0 kf, (1 - P0) kf)
  const c = (P0 * (1 - P0) - vf) / vi - 1; // an instance's chance around its template mean
  const kInd = (P0 * (1 - P0)) / VPI - 1;
  const out: { n: number; ind: number[]; fam: number[] }[] = [];
  for (const mult of [2, 10, 50]) {
    const n = p.g * mult;
    if (n > NMAX) continue;
    const ind: number[] = [], fam: number[] = [];
    for (let s = 0; s < SIMS; s++) {
      let a = 0;
      for (let i = 0; i < n; i++) a += binomial(r, K, beta(r, P0 * kInd, (1 - P0) * kInd)) / K;
      ind.push(a / n);
      let b = 0;
      for (let t = 0; t < p.g; t++) {
        const mu = beta(r, P0 * kf, (1 - P0) * kf);
        for (let i = 0; i < mult; i++) b += binomial(r, K, beta(r, mu * c, (1 - mu) * c)) / K;
      }
      fam.push(b / n);
    }
    out.push({ n, ind, fam });
  }
  return out;
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const yAxis = { scale: linear([0, 1], [200, 0]), count: 4, format: (v: number) => pct(v) };
  const left = titledLeft(yAxis, narrow ? 46 : 56), right = W - 22;
  const f = floorFam(p);
  const out: string[] = [];

  // Legend above the plot: the two bands and the limit of the family band.
  const items: [string, string, "band" | "dash"][] = [
    [C.ink3, L.ind, "band"], [R.sut, tpl(L.fam, { g: p.g }), "band"], [R.sut, tpl(L.floor, { f: (f * 100).toFixed(1) }), "dash"],
  ];
  let lx = left, ly = 14;
  for (const [color, label, kind] of items) {
    const lw = 22 + 6 + measure(label, TYPE.small) + 16;
    if (lx > left && lx + lw > right) { lx = left; ly += 16; }
    if (kind === "band") out.push(el("rect", { x: lx, y: ly - 9, width: 22, height: 11, rx: 2, fill: color, "fill-opacity": 0.16, stroke: color, "stroke-width": 1.4 }));
    else out.push(el("line", { x1: lx, x2: lx + 22, y1: ly - 4, y2: ly - 4, stroke: color, "stroke-width": 1.4, "stroke-dasharray": "5 4" }));
    out.push(text(lx + 28, ly, label, { "font-size": TYPE.small, class: "fig-t-muted" }));
    lx += lw;
  }
  const top = ly + 20, height = narrow ? 210 : 240, bottom = top + height;
  const x = log([NMIN, NMAX], [left, right]);
  const y = linear([0, 1], [bottom, top]);
  const cl = (v: number) => Math.max(0, Math.min(1, v));

  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: bottom, span: [top, bottom], ticks: narrow ? [5, 20, 100, 500, 2000] : [5, 10, 20, 50, 100, 200, 500, 1000, 2000], format: (v) => v.toLocaleString("en-US") }));

  const band = (ns: number[], half: (n: number) => number, color: string, op: number, sw: number) => {
    const up = ns.map((n) => [x(n), y(cl(P0 + half(n)))] as [number, number]);
    const lo = ns.map((n) => [x(n), y(cl(P0 - half(n)))] as [number, number]);
    out.push(el("path", { d: linePath([...up, ...lo.slice().reverse()]) + "Z", fill: color, "fill-opacity": op, stroke: "none" }));
    for (const edge of [up, lo]) out.push(el("path", { d: linePath(edge), fill: "none", stroke: color, "stroke-width": sw, "stroke-linejoin": "round" }));
  };
  const grid = (a: number, b: number) => { const o: number[] = []; for (let i = 0; i <= 160; i++) o.push(a * Math.pow(b / a, i / 160)); return o; };
  band(grid(NMIN, NMAX), halfInd, C.ink3, 0.14, 1.4);
  band(grid(p.g, NMAX), (n) => halfFam(p, n), R.sut, 0.16, 1.9);
  // The limit of the family band as the instances per template grow.
  for (const v of [P0 + f, P0 - f]) out.push(el("line", { x1: x(p.g), x2: right, y1: y(v), y2: y(v), stroke: R.sut, "stroke-width": 1.2, "stroke-dasharray": "5 4" }));
  out.push(el("line", { x1: left, x2: right, y1: y(P0), y2: y(P0), stroke: C.ink3, "stroke-width": 1, "stroke-opacity": 0.6 }));

  // Simulated evaluations: grey to the left, petrol to the right of each N.
  for (const s of simulate(p)) {
    // Both groups stay inside the axis: at the last tick they move left together.
    const cx = Math.min(x(s.n), right - 11);
    s.ind.forEach((v, i) => out.push(el("circle", { cx: cx - 5 - (i % 2) * 3, cy: y(cl(v)), r: 2.2, fill: C.ink3, "fill-opacity": 0.8 })));
    s.fam.forEach((v, i) => out.push(el("circle", { cx: cx + 5 + (i % 2) * 3, cy: y(cl(v)), r: 2.2, fill: R.sut, "fill-opacity": 0.85 })));
  }

  const xt = bottom + 36;
  out.push(text((left + right) / 2, xt, L.x, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  const ro = wrapNum(tpl(L.read, vars(p)), W - 16, TYPE.small);
  const ry = xt + 24;
  ro.forEach((ln, i) => out.push(text(8, ry + i * 16, ln, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" })));
  return svg(W, ry + (ro.length - 1) * 16 + 12, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c32-family",
  title: { en: "A task family against independent tasks", zh: "参数化任务族与相互独立的任务" },
  labels,
  params,
  render: (st, lang) => render(st as unknown as State<P>, lang),
  describe: (st, lang) => describe(st as unknown as State<P>, lang),
});
