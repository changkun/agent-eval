// How often four intervals for a binomial proportion cover the true rate, computed
// exactly rather than by simulation: for n independent trials and a true rate p, the
// coverage is the sum of the binomial probabilities of every success count k whose
// interval contains p. One panel per method (the normal approximation, Wilson, the
// exact Clopper-Pearson interval, the equal-tailed interval of the Beta posterior under
// a uniform prior), the true rate on the x axis, the coverage on the y axis, a dashed
// line at the nominal 95%. The reader sets n. The curves are sawtooth because k is a
// whole number (Brown, Cai and DasGupta 2001 call the normal one's behaviour chaotic).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const Z = 1.959964;
const FLOOR = 0.7;
const METHODS = ["wald", "wilson", "exact", "beta"] as const;
type Method = typeof METHODS[number];

const labels = {
  zh: {
    wald: "正态近似（Wald）", wilson: "Wilson 区间", exact: "精确区间（Clopper-Pearson）", beta: "Beta 后验区间（均匀先验）",
    x: "真实成功率", y: "覆盖率",
    note: "10%–90% 间平均 {avg}，最低 {min}",
    floor: "低于 70% 的部分画在下沿",
    read: "{n} 次独立试验。真实成功率在 10% 到 90% 之间时，四种区间的平均覆盖率依次是 {wald}、{wilson}、{exact}、{beta}，最低处依次是 {waldMin}、{wilsonMin}、{exactMin}、{betaMin}。真实成功率为 50% 时，正态近似区间覆盖 {wald50}。",
    describe: "{n} 次独立试验时，四种 95% 区间的覆盖率随真实成功率的变化（精确计算）。真实成功率在 10% 到 90% 之间，平均覆盖率：正态近似 {wald}，Wilson {wilson}，精确区间 {exact}，Beta 后验区间 {beta}；最低：{waldMin}、{wilsonMin}、{exactMin}、{betaMin}。真实成功率 50% 时正态近似覆盖 {wald50}。",
  },
  en: {
    wald: "Normal approximation (Wald)", wilson: "Wilson", exact: "Exact (Clopper-Pearson)", beta: "Beta posterior (uniform prior)",
    x: "True success rate", y: "Coverage",
    note: "mean {avg} over 10%–90%, lowest {min}",
    floor: "values below 70% are drawn on the bottom edge",
    read: "{n} independent trials. For true rates between 10% and 90% the four intervals cover on average {wald}, {wilson}, {exact} and {beta}; at their lowest {waldMin}, {wilsonMin}, {exactMin} and {betaMin}. At a true rate of 50% the normal approximation covers {wald50}.",
    describe: "Exact coverage of four 95% intervals against the true success rate for {n} independent trials. For true rates between 10% and 90%, mean coverage: normal {wald}, Wilson {wilson}, exact {exact}, Beta posterior {beta}; lowest {waldMin}, {wilsonMin}, {exactMin}, {betaMin}. At 50% the normal approximation covers {wald50}.",
  },
};

const params = {
  n: { kind: "range", label: { en: "Trials", zh: "试验次数" }, min: 5, max: 100, default: 20, step: 1 },
} as const;

type P = { n: number };

function intervalsFor(m: Method, n: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let k = 0; k <= n; k++) {
    const ph = k / n;
    if (m === "wald") {
      const h = Z * Math.sqrt((ph * (1 - ph)) / n);
      out.push([ph - h, ph + h]);
    } else if (m === "wilson") {
      out.push(wilson(k, n, Z));
    } else if (m === "exact") {
      out.push([k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k)]);
    } else {
      out.push([betaQuantile(0.025, k + 1, n - k + 1), betaQuantile(0.975, k + 1, n - k + 1)]);
    }
  }
  return out;
}

// Coverage at p: the binomial probability of the counts whose interval holds p.
function coverageAt(iv: Array<[number, number]>, n: number, p: number): number {
  let pmf = Math.pow(1 - p, n);
  const ratio = p / (1 - p);
  let c = 0;
  for (let k = 0; k <= n; k++) {
    if (iv[k][0] <= p && p <= iv[k][1]) c += pmf;
    pmf *= ((n - k) / (k + 1)) * ratio;
  }
  return c;
}

const GRID = Array.from({ length: 495 }, (_, i) => 0.005 + i * 0.002);

const cache = new Map<number, Record<Method, number[]>>();
function curves(n: number): Record<Method, number[]> {
  const hit = cache.get(n);
  if (hit) return hit;
  const out = {} as Record<Method, number[]>;
  for (const m of METHODS) {
    const iv = intervalsFor(m, n);
    out[m] = GRID.map((p) => coverageAt(iv, n, p));
  }
  cache.set(n, out);
  return out;
}

function stats(n: number) {
  const cv = curves(n);
  const res = {} as Record<Method, { avg: number; min: number }>;
  for (const m of METHODS) {
    const ys = cv[m].filter((_, i) => GRID[i] >= 0.1 - 1e-9 && GRID[i] <= 0.9 + 1e-9);
    res[m] = { avg: ys.reduce((a, b) => a + b, 0) / ys.length, min: Math.min(...ys) };
  }
  return res;
}

function vars(p: P) {
  const s = stats(p.n);
  const w50 = coverageAt(intervalsFor("wald", p.n), p.n, 0.5);
  const f = (v: number) => pct(v, 1);
  return {
    n: p.n, wald50: f(w50),
    wald: f(s.wald.avg), wilson: f(s.wilson.avg), exact: f(s.exact.avg), beta: f(s.beta.avg),
    waldMin: f(s.wald.min), wilsonMin: f(s.wilson.min), exactMin: f(s.exact.min), betaMin: f(s.beta.min),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 560;
  const cols = narrow ? 1 : 2;
  const gapX = 28, panelH = narrow ? 104 : 118, headH = 40, axisH = 30;
  const left0 = 44;
  // Room on the right for half of the last x tick label ("100%").
  const panelW = (W - cols * left0 - (cols - 1) * gapX - 20) / cols;
  const cv = curves(p.n);
  const s = stats(p.n);
  const out: string[] = [];
  const legendY = 12;
  out.push(el("line", { x1: 4, x2: 22, y1: legendY - 4, y2: legendY - 4, stroke: C.ink2, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(text(28, legendY, lang === "zh" ? "名义水平 95%" : "nominal 95%", { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(text(narrow ? 4 : W - 4, narrow ? legendY + 16 : legendY, L.floor, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": narrow ? "start" : "end" }));
  let top = narrow ? 40 : 26;
  METHODS.forEach((m, i) => {
    const col = i % cols, row = Math.floor(i / cols);
    const x0 = left0 + col * (panelW + gapX + left0);
    const y0 = top + row * (headH + panelH + axisH + 8);
    const x = linear([0, 1], [x0, x0 + panelW]);
    const y = linear([FLOOR, 1], [y0 + headH + panelH, y0 + headH]);
    out.push(text(x0 - left0 + 4, y0 + 13, L[m], { "font-size": TYPE.label, class: "fig-t-strong" }));
    out.push(text(x0 - left0 + 4, y0 + 28, tpl(L.note, { avg: pct(s[m].avg, 1), min: pct(s[m].min, 1) }), { "font-size": TYPE.small, class: "fig-t-muted fig-t-num" }));
    const pb = y0 + headH + panelH;
    out.push(axis({ scale: y, orient: "left", at: x0, span: [x0, x0 + panelW], ticks: [0.7, 0.8, 0.9, 1], format: (v) => pct(v) }));
    out.push(axis({ scale: x, orient: "bottom", at: pb, span: [y0 + headH, pb], count: narrow ? 4 : 5, format: (v) => pct(v), title: row === Math.ceil(METHODS.length / cols) - 1 || narrow ? L.x : undefined }));
    out.push(el("line", { x1: x0, x2: x0 + panelW, y1: y(0.95), y2: y(0.95), stroke: C.ink2, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    const d = GRID.map((gp, j) => `${j ? "L" : "M"}${x(gp).toFixed(1)},${y(Math.max(FLOOR, cv[m][j])).toFixed(1)}`).join("");
    out.push(el("path", { d, fill: "none", stroke: R.sut, "stroke-width": 1.3, "stroke-linejoin": "round" }));
  });
  const rowsN = Math.ceil(METHODS.length / cols);
  const end = top + rowsN * (headH + panelH + axisH + 8) + (narrow ? 0 : 6);
  const ro = readoutNum(tpl(L.read, vars(p)), W, end + 14);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c14-coverage",
  title: { en: "Coverage of four binomial intervals", zh: "四种二项区间的覆盖率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    n18: (p) => ({ ...p, n: 18 }),
    n40: (p) => ({ ...p, n: 40 }),
  },
});
