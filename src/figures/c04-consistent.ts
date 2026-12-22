// High reliability does not mean high validity. Six systems have a true capability C
// (the construct, horizontal). A system's true score on the benchmark is C plus a
// systematic, construct-irrelevant part B: a skill the tasks demand besides the one they
// are meant to measure (for instance, getting an unusual build tool to work), which
// stays with the system on every new set of such tasks; each evaluation run adds
// independent noise E. (A bonus from having seen the tasks in training would look the
// same only while every run reuses the same tasks; the chapter files it under
// generalization.) With
// little noise the five runs of a system sit together (reliability near 1) while B pulls
// them off the diagonal and reorders the systems (validity below 1). The readout gives
// the reliability coefficient var(T) / (var(T) + var(E)), the validity coefficient
// Corr(X, C) = Corr(T, C)·√reliability, and the rank correlation between the true
// scores and C. All numbers are constructed for the illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { frame } from "./lib/frame.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { normal, rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { frameAxesGap, placeLabel, textBox, type Box, type Spot } from "./lib/charts.ts";

const CAP = [0.3, 0.38, 0.46, 0.54, 0.62, 0.7];
const NAMES = ["A", "B", "C", "D", "E", "F"];
const RUNS = 5;

// The systematic part's pattern across systems: centred, uncorrelated with C, unit SD,
// so the slider sets its standard deviation exactly and Corr(T, C) depends on it alone.
const PATTERN = (() => {
  const raw = [1.2, -0.8, 0.9, -1.3, 0.6, -0.6];
  const m = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const c = CAP.map((v) => v - m(CAP));
  let z = raw.map((v) => v - m(raw));
  const proj = z.reduce((a, v, i) => a + v * c[i], 0) / c.reduce((a, v) => a + v * v, 0);
  z = z.map((v, i) => v - proj * c[i]);
  const sd = Math.sqrt(z.reduce((a, v) => a + v * v, 0) / z.length);
  return z.map((v) => v / sd);
})();

const labels = {
  zh: {
    x: "真实能力（构念）", y: "测得的分数",
    run: "一次评估运行的分数", target: "分数恰好等于能力", gap: "构念无关的系统性成分",
    read: "信度系数 {rho}；效度系数（一次运行的分数与真实能力的相关）{val}；按真实分数排出的名次与按能力排出的名次，秩相关为 {rs}。",
    describe: "6 个被测系统各做 5 次评估运行。噪声的标准差为 {noise} 个百分点，构念无关的系统性成分的标准差为 {bias} 个百分点。信度系数 {rho}，效度系数 {val}，名次与能力名次的秩相关 {rs}。",
  },
  en: {
    x: "True capability (the construct)", y: "Measured score",
    run: "Score of one evaluation run", target: "Score equal to capability", gap: "Systematic construct-irrelevant part",
    read: "Reliability coefficient {rho}; validity coefficient (correlation of one run's score with true capability) {val}; rank correlation between the ranking by true score and the ranking by capability {rs}.",
    describe: "Six systems, five evaluation runs each. Noise SD {noise} percentage points; SD of the systematic construct-irrelevant part {bias} points. Reliability {rho}, validity {val}, rank correlation with capability {rs}.",
  },
};

const params = {
  noise: { kind: "range", label: { zh: "每次运行的噪声（标准差，百分点）", en: "Noise per run (SD, points)" }, min: 0.5, max: 12, default: 1.5, step: 0.5 },
  bias: { kind: "range", label: { zh: "构念无关的系统性成分（标准差，百分点）", en: "Systematic construct-irrelevant part (SD, points)" }, min: 0, max: 20, default: 12, step: 0.5 },
} as const;

type P = { noise: number; bias: number };

const varOf = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return xs.reduce((a, v) => a + (v - m) ** 2, 0) / xs.length; };
function corr(a: number[], b: number[]): number {
  const ma = a.reduce((s, v) => s + v, 0) / a.length, mb = b.reduce((s, v) => s + v, 0) / b.length;
  let sab = 0, saa = 0, sbb = 0;
  a.forEach((v, i) => { sab += (v - ma) * (b[i] - mb); saa += (v - ma) ** 2; sbb += (b[i] - mb) ** 2; });
  return saa && sbb ? sab / Math.sqrt(saa * sbb) : 0;
}
function rankOf(xs: number[]): number[] {
  const o = xs.map((x, i) => [x, i] as const).sort((p, q) => q[0] - p[0]);
  const r = new Array(xs.length);
  o.forEach(([, i], j) => { r[i] = j + 1; });
  return r;
}

function model(p: P) {
  const T = CAP.map((c, i) => c + (p.bias / 100) * PATTERN[i]);
  const vt = varOf(T), ve = (p.noise / 100) ** 2;
  const rho = vt / (vt + ve);
  const val = corr(T, CAP) * Math.sqrt(rho);
  const rs = corr(rankOf(T), rankOf(CAP));
  return { T, rho, val, rs };
}

function vars(p: P) {
  const m = model(p);
  return { noise: p.noise, bias: p.bias, rho: fixed(m.rho, 2), val: fixed(m.val, 2), rs: fixed(m.rs, 2) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const m = model(p);
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.s1, label: L.run },
    { kind: "dash", color: C.ink3, label: L.target },
    { kind: "line", color: R.s2, label: L.gap, width: 1.5 },
  ]);
  const top = 14 + lg.height + 8;
  const f = frame({ w: W, top, height: W < 480 ? 230 : 280, xDomain: [0.2, 0.8], yDomain: [0.05, 0.95], xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v), xFormat: (v) => pct(v) });
  // The axes go in once the column names are placed, so the gridlines can stop short of them.
  const out: string[] = [lg.svg, ""];
  const names: Box[] = [];
  out.push(el("line", { x1: f.x(0.2), y1: f.y(0.2), x2: f.x(0.8), y2: f.y(0.8), stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "5 4" }));
  const z = normal(rng(4));
  const yc = (v: number) => f.y(Math.max(0.05, Math.min(0.95, v)));
  CAP.forEach((c, i) => {
    const px = f.x(c);
    out.push(el("line", { x1: px, x2: px, y1: yc(c), y2: yc(m.T[i]), stroke: R.s2, "stroke-width": 1.5 }));
    const dots: Array<[number, number, number]> = [[px, yc(c), 3.65]];
    for (let r = 0; r < RUNS; r++) {
      const v = m.T[i] + (p.noise / 100) * z();
      out.push(el("circle", { cx: px + (r - (RUNS - 1) / 2) * 3.2, cy: yc(v), r: 3.4, fill: R.s1, stroke: C.paper, "stroke-width": 1, "fill-opacity": 0.9 }));
      dots.push([px + (r - (RUNS - 1) / 2) * 3.2, yc(v), 3.9]);
    }
    out.push(el("circle", { cx: px, cy: yc(c), r: 3, fill: C.paper, stroke: C.ink3, "stroke-width": 1.3 }));
    // The column's name at the bottom of the plot; where runs reach down there, at the
    // top, else the nearest place up the column clear of the runs and both lines.
    const spots: Spot[] = [[px, f.bottom - 6, "middle"], [px, f.top + 12, "middle"]];
    for (let y = f.bottom - 12; y > f.top + 12; y -= 6) spots.push([px, y, "middle"]);
    const lines: Array<Array<[number, number]>> = [[[px, yc(c)], [px, yc(m.T[i])]], [[f.x(0.2), f.y(0.2)], [f.x(0.8), f.y(0.8)]]];
    const at = placeLabel(NAMES[i], TYPE.small, spots, { dots, lines }) ?? spots[0];
    out.push(text(at[0], at[1], NAMES[i], { "text-anchor": "middle", "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
    names.push(textBox(at[0], at[1], NAMES[i], TYPE.small, "middle"));
  });
  out[1] = frameAxesGap(f, { xTitle: L.x, yTitle: L.y, xFormat: (v) => pct(v), yFormat: (v) => pct(v) }, names);
  const ro = readout(tpl(L.read, vars(p)), W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c04-consistent",
  title: { en: "Consistent but off target", zh: "一致，但没有对准" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
