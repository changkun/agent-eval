// How many pairs of offline score and deployment result it takes to detect a rank
// correlation between them, when both sides carry measurement error.
//
// The true correlation rho is between the systems' true offline scores and their true
// deployment results. Measurement error on each side lowers the correlation one sees:
// r = rho * sqrt(relOff * relDep) (chapter 4, sec-validity-attenuation), with relOff and
// relDep the reliabilities of the two measures across the systems compared. For Spearman
// the formula is approximate.
//
// Upper panel: x is the number of pairs n (log scale, 4 to 200). The band is the
// approximate 95% interval of the observed rank correlation around r, tanh(atanh r ±
// 1.96 * sqrt(1.06 / (n - 3))), the same Fisher approximation as online.ts spearman()
// and chapter 38 (at n = 7 and r = 4/7, chapter 38's 0.57, it gives −0.34 to 0.93; the
// slider's 0.57 rounds to −0.35). The solid line is r, the horizontal dashed one rho, and the
// vertical dashed one the chosen n. Power to find a nonzero correlation at the two-sided 5%
// level is Phi(atanh(r) / se - 1.96) + Phi(-atanh(r) / se - 1.96) with se = sqrt(1.06 / (n - 3));
// the second tail is negligible for r > 0. Power rises with n, so the planning size is the
// first n where it reaches 80%, found by searching every n. Over the slider grid this equals
// ceil(3 + 1.06 * ((z.975 + z.8) / atanh r)^2) with z.975 = 1.959964 and z.8 = 0.841621; the
// chapter's exercise prints the constants as 1.960 and 0.8416, which gives one pair more in a
// handful of settings. The 1.06 is the Spearman correction to the Fisher variance
// (Fieller, Hartley and Pearson, as restated by Ruscio 2008, eq. 5). Above a true
// correlation of about 0.8 the interval runs narrow (Bonett and Wright's simulation, per
// Ruscio), so the band and the pair counts there are optimistic; the caption says so.
// Lower panel: one simulated sample at the chosen n, seeded: true pairs from a bivariate
// normal with correlation rho, each side plus independent normal error with variance
// (1 - rel) / rel, so that its reliability is rel. The same 200 draws are reused for every
// setting, so moving a slider moves the same points. The readout gives this sample's
// Spearman correlation and interval from spearman().

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { frame, legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { normal, rng } from "bookkit/figures/lib/random.ts";
import { bandPath, el, labelWidth, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum, Z95 } from "./lib/intervals.ts";
import { spearman } from "./lib/online.ts";
import { R } from "./lib/roles.ts";

const NMIN = 4, NMAX = 200;

// Standard normal CDF (Abramowitz and Stegun 7.1.26, error below 1.5e-7).
function Phi(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x) / Math.SQRT2);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(x * x) / 2);
  return x >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
}
const se = (n: number) => Math.sqrt(1.06 / (n - 3));
const band = (r: number, n: number): [number, number] => {
  const z = Math.atanh(r);
  return [Math.tanh(z - Z95 * se(n)), Math.tanh(z + Z95 * se(n))];
};
const power = (r: number, n: number) => Phi(Math.atanh(r) / se(n) - Z95) + Phi(-Math.atanh(r) / se(n) - Z95);
// The first n from which power stays at or above 80% (power rises with n, so the first is stable).
function n80(r: number): number {
  if (r <= 0) return Infinity;
  for (let n = NMIN; n <= 100000; n++) if (power(r, n) >= 0.8) return n;
  return Infinity;
}

// 200 seeded draws of four standard normals: two for the true pair, one error per side.
let drawsCache: number[][] | null = null;
function draws(): number[][] {
  if (drawsCache) return drawsCache;
  const z = normal(rng(4207));
  return (drawsCache = Array.from({ length: NMAX }, () => [z(), z(), z(), z()]));
}
function sample(p: P) {
  const n = Math.round(p.n), rho = p.rho;
  const eo = Math.sqrt((1 - p.relOff) / p.relOff), ed = Math.sqrt((1 - p.relDep) / p.relDep);
  // Standardise each side by its total SD so the axes keep one scale.
  const so = Math.sqrt(1 + eo * eo), sd = Math.sqrt(1 + ed * ed);
  return draws().slice(0, n).map(([a, b, c, d]) => {
    const tOff = a, tDep = rho * a + Math.sqrt(1 - rho * rho) * b;
    return [(tOff + eo * c) / so, (tDep + ed * d) / sd] as [number, number];
  });
}

const labels = {
  zh: {
    rho: "真实的相关", relOff: "离线分数的信度", relDep: "部署结果的信度", n: "对数",
    x: "对数（对数刻度）", y: "秩相关",
    lObs: "看到的相关的期望", lTrue: "真实的相关", lBand: "近似 95% 区间", l80: "80% 功效所需的对数",
    at80: "80% 功效：{n80} 对", over: "80% 功效：超过 {max} 对",
    bottom: "{n} 对时的一次模拟抽样（模拟数据）", sx: "离线分数（标准化）", sy: "部署结果（标准化）",
    read: "真实的相关 {rho}，两边的信度 {ro} 与 {rd}：看到的相关期望约 {r}。{n} 对时，它的近似 95% 区间是 {lo} 到 {hi}，在双侧 5% 的水平上检出它大于 0 的功效约 {pow}；要 80% 的功效需要 {need}。下图这一次模拟抽样的秩相关是 {rs}（近似 95% 区间 {slo} 到 {shi}）。",
    need: "{k} 对", needInf: "超过 10 万对",
    describe: "真实的相关 {rho}，离线信度 {ro}，部署信度 {rd}，看到的相关期望约 {r}；{n} 对时近似 95% 区间 {lo} 到 {hi}，功效约 {pow}，80% 功效需要 {need}。",
  },
  en: {
    rho: "True correlation", relOff: "Reliability of the offline score", relDep: "Reliability of the deployment result", n: "Pairs",
    x: "Pairs (log scale)", y: "Rank correlation",
    lObs: "expected observed correlation", lTrue: "true correlation", lBand: "approximate 95% interval", l80: "pairs for 80% power",
    at80: "80% power: {n80} pairs", over: "80% power: over {max} pairs",
    bottom: "One simulated sample at {n} pairs (simulated data)", sx: "Offline score (standardized)", sy: "Deployment result (standardized)",
    read: "True correlation {rho}, reliabilities {ro} and {rd}: the correlation one expects to see is about {r}. At {n} pairs its approximate 95% interval is {lo} to {hi}, and the power to find it above 0 at the two-sided 5% level is about {pow}; 80% power takes {need}. The simulated sample below has a rank correlation of {rs} (approximate 95% interval {slo} to {shi}).",
    need: "{k} pairs", needInf: "more than 100,000 pairs",
    describe: "True correlation {rho}, offline reliability {ro}, deployment reliability {rd}, expected observed correlation about {r}; at {n} pairs approximate 95% interval {lo} to {hi}, power about {pow}, 80% power needs {need}.",
  },
};

const params = {
  rho: { kind: "range", label: { en: labels.en.rho, zh: labels.zh.rho }, min: 0.1, max: 0.95, default: 0.9, step: 0.01 },
  relOff: { kind: "range", label: { en: labels.en.relOff, zh: labels.zh.relOff }, min: 0.2, max: 1, default: 0.5, step: 0.05 },
  relDep: { kind: "range", label: { en: labels.en.relDep, zh: labels.zh.relDep }, min: 0.2, max: 1, default: 0.9, step: 0.05 },
  n: { kind: "range", label: { en: labels.en.n, zh: labels.zh.n }, min: NMIN, max: NMAX, default: 7, step: 1, scale: "log" },
} as const;

type P = { rho: number; relOff: number; relDep: number; n: number };

const round = (v: number, step: number) => Math.round(v / step) * step;
function norm(p: P): P {
  return { rho: round(p.rho, 0.01), relOff: round(p.relOff, 0.05), relDep: round(p.relDep, 0.05), n: Math.round(p.n) };
}
const robs = (p: P) => p.rho * Math.sqrt(p.relOff * p.relDep);

function vars(p0: P, lang: Lang) {
  const L = labels[lang], p = norm(p0), r = robs(p), n = p.n;
  const [lo, hi] = band(r, n), k = n80(r);
  const s = sample(p), sp = spearman(s.map((v) => v[0]), s.map((v) => v[1]));
  return {
    rho: fixed(p.rho), ro: fixed(p.relOff), rd: fixed(p.relDep), r: fixed(r), n,
    lo: fixed(lo), hi: fixed(hi), pow: `${Math.round(power(r, n) * 100)}%`,
    need: Number.isFinite(k) ? tpl(L.need, { k: k.toLocaleString("en-US") }) : L.needInf,
    rs: fixed(sp.r), slo: fixed(sp.lo), shi: fixed(sp.hi),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = norm(st.p), narrow = W < 480;
  const r = robs(p), n = p.n, k = n80(r);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: R.sut, label: L.lObs, width: 2.4 },
    { kind: "line", color: C.ink3, label: L.lTrue, width: 1.6, dash: "5 4" },
    { kind: "band", color: R.sutBand, label: L.lBand },
    { kind: "line", color: R.mark, label: L.l80, width: 1.6 },
  ]);
  out.push(lg.svg);
  const H = narrow ? 170 : 210;
  const yFmt = (v: number) => fixed(v, 1);
  const left = titledLeft({ scale: linear([-1, 1], [H, 0]), count: 5, format: yFmt }, narrow ? 44 : 56) + 2;
  // Room above the plot for the 80% label, clear of the gridlines.
  const f = frame({ w: W, top: 14 + lg.height + 28, height: H, yDomain: [-1, 1], left, right: W - 14 });
  const x = log([NMIN, NMAX], [f.left, f.right]);
  out.push(axis({ scale: f.y, orient: "left", at: f.left, span: [f.left, f.right], title: L.y, ticks: [-1, -0.5, 0, 0.5, 1], format: yFmt }));
  out.push(axis({ scale: x, orient: "bottom", at: f.bottom, span: [f.top, f.bottom], title: L.x, ticks: narrow ? [4, 10, 30, 100, 200] : [4, 7, 10, 20, 30, 50, 100, 200], format: (v) => String(v) }));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(0), y2: f.y(0), stroke: C.ink3, "stroke-width": 1 }));
  const grid = Array.from({ length: 80 }, (_, i) => NMIN * (NMAX / NMIN) ** (i / 79));
  const up = grid.map((g) => [x(g), f.y(band(r, g)[1])] as [number, number]);
  const dn = grid.map((g) => [x(g), f.y(band(r, g)[0])] as [number, number]);
  out.push(el("path", { d: bandPath(up, dn), fill: R.sutBand, stroke: "none" }));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(p.rho), y2: f.y(p.rho), stroke: C.ink3, "stroke-width": 1.6, "stroke-dasharray": "5 4" }));
  out.push(el("path", { d: linePath([[f.left, f.y(r)], [f.right, f.y(r)]]), stroke: R.sut, "stroke-width": 2.4, fill: "none" }));
  // The chosen n, with its interval as a whisker.
  const cx = x(n), [lo, hi] = band(r, n);
  out.push(el("line", { x1: cx, x2: cx, y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  out.push(el("line", { x1: cx, x2: cx, y1: f.y(lo), y2: f.y(hi), stroke: R.sut, "stroke-width": 2.4, "stroke-linecap": "round" }));
  out.push(el("circle", { cx, cy: f.y(r), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  // The 80% planning size, labelled above the plot.
  const lab = Number.isFinite(k) && k <= NMAX ? tpl(L.at80, { n80: k }) : tpl(L.over, { max: NMAX });
  const kx = Number.isFinite(k) && k <= NMAX ? x(k) : f.right;
  if (Number.isFinite(k) && k <= NMAX) out.push(el("line", { x1: kx, x2: kx, y1: f.top - 6, y2: f.bottom, stroke: R.mark, "stroke-width": 1.6 }));
  const lw = labelWidth(lab, 6.6, TYPE.small);
  const lx = Math.min(Math.max(kx - lw / 2, 8), W - 8 - lw);
  out.push(text(lx, f.top - 10, lab, { "font-size": TYPE.small, class: "fig-t-num fig-t-strong" }));

  // One simulated sample.
  const t2 = f.bottom + 62;
  out.push(text(8, t2, tpl(L.bottom, { n }), { "font-size": TYPE.small, class: "fig-t-strong" }));
  const S = sample(p);
  const H2 = narrow ? 170 : 190;
  const sFmt = (v: number) => fixed(v, 0);
  const left2 = titledLeft({ scale: linear([-3, 3], [H2, 0]), count: 3, format: sFmt }, narrow ? 44 : 56) + 2;
  const g2 = frame({ w: W, top: t2 + 14, height: H2, yDomain: [-3, 3], xDomain: [-3, 3], left: left2, right: W - 14 });
  out.push(axis({ scale: g2.y, orient: "left", at: g2.left, span: [g2.left, g2.right], title: L.sy, ticks: [-2, 0, 2], format: sFmt }));
  out.push(axis({ scale: g2.x, orient: "bottom", at: g2.bottom, span: [g2.top, g2.bottom], title: L.sx, ticks: [-2, 0, 2], format: sFmt }));
  const cl = (v: number) => Math.max(-3, Math.min(3, v));
  for (const [a, b] of S) out.push(el("circle", { cx: g2.x(cl(a)), cy: g2.y(cl(b)), r: n > 60 ? 2.6 : 3.6, fill: R.sut, "fill-opacity": 0.75, stroke: C.paper, "stroke-width": 1 }));
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W, g2.bottom + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c42-pairs",
  title: { en: "Pairs needed to detect a rank correlation", zh: "检出秩相关要多少对" },
  labels,
  params,
  snapshots: {
    exact: (p) => ({ ...p, relOff: 1, relDep: 1 }),
    many: (p) => ({ ...p, rho: 0.5, relOff: 1, relDep: 1, n: 31 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
