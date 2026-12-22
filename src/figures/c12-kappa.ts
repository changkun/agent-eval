// Why kappa falls when one class is rare. Two graders label items yes or no. A share
// pi of the items are truly yes (the base rate, set by the reader); grader A labels an
// item correctly with probability a1, grader B with a2, whichever class it is in, and
// independently of each other given the truth. Then
//   P(both yes) = pi·a1·a2 + (1 − pi)(1 − a1)(1 − a2), and so on for the other cells;
//   observed agreement p_o = a1·a2 + (1 − a1)(1 − a2), the same at every base rate;
//   chance agreement p_e = pA·pB + (1 − pA)(1 − pB), pA and pB each grader's yes rate;
//   kappa = (p_o − p_e)/(1 − p_e) = 2·pi(1 − pi)(2a1 − 1)(2a2 − 1)/(pA(1 − pB) + (1 − pA)pB),
// which goes to 0 as pi goes to 0 or 1 although p_o does not move.
//
// The expected two-by-two table at the reader's base rate (shares of all items), the
// agreement cells shaded, and the coefficients under it; beside it on a wide column and
// below it on a narrow one, a chart of p_o, p_e and kappa
// against the base rate, and a band: where 95% of the kappas computed from only 30
// items fall, from 300 seeded simulations of 30 items at each of 49 base rates (common
// random numbers, seed 12, so the band is smooth). A sample in which both graders put
// every item in the same class has p_e = 1 and no kappa; such samples are left out of
// the band and counted in the readout, from 1000 simulations at the reader's base rate.
// The model is the book's own illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { memo, rng } from "bookkit/figures/lib/random.ts";
import { quantile } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";

// The axis reaches -0.5: at accuracies near 50% the band's lower edge comes to about
// -0.4 at some base rates, and it should never be cut.
const N = 30, YMIN = -0.5;
const GRID = Array.from({ length: 49 }, (_, i) => 0.02 + i * 0.02);
const REPS_BAND = 300, REPS_POINT = 1000, SEED = 12;

const labels = {
  zh: {
    yes: "是", no: "否", a: "甲", b: "乙", cell: "{who}：{v}",
    tableTitle: "期望的两人判定表（占全部样本）",
    po: "一致率", pe: "碰巧一致", kappa: "kappa", ppos: "“是”上的一致", pneg: "“否”上的一致",
    x: "底率：真正为“是”的样本占比", y: "数值",
    lk: "kappa（按期望的判定表）", lband: "只评 30 个样本时 kappa 的 95% 范围（模拟）", lpo: "一致率", lpe: "碰巧一致",
    undef: "（另有 {u} 的模拟里两人把 30 个样本全判成同一类，kappa 无定义）",
    read: "底率 {p}，甲、乙的准确率 {a1}、{a2}：两人的一致率 {po}，其中按两人各自判“是”的比例算，碰巧就会有 {pe}，kappa 是 {k}。“是”上的一致 {ppos}，“否”上的一致 {pneg}。只评 30 个样本时，kappa 的 95% 范围约 {lo} 到 {hi}{undef}。",
    describe: "两名评分者判定“是”或“否”。真正为“是”的样本占 {p}，甲、乙的准确率分别为 {a1}、{a2}。两人的一致率是 {po}，不随底率变化；碰巧一致 {pe}，kappa {k}。{trend}只评 30 个样本时，kappa 的 95% 范围约 {lo} 到 {hi}。",
    trendMid: "在这样的准确率下，底率越接近 0 或 1，碰巧一致越高，kappa 越接近 0。",
    trendOne: "两人都完全准确，kappa 在任何底率下都是 1。",
    trendZero: "有一人的判定与真实类别无关，kappa 在任何底率下都是 0。",
  },
  en: {
    yes: "yes", no: "no", a: "A", b: "B", cell: "{who}: {v}",
    tableTitle: "Expected verdicts (share of all samples)",
    po: "Percent agreement", pe: "Chance agreement", kappa: "kappa", ppos: "Agreement on 'yes'", pneg: "Agreement on 'no'",
    x: "Base rate: share of samples truly 'yes'", y: "Value",
    lk: "kappa (from the expected table)", lband: "95% range of kappa from only 30 samples (simulated)", lpo: "Percent agreement", lpe: "Chance agreement",
    undef: " (in a further {u} of the simulations both raters put all 30 samples in one class, and kappa is undefined)",
    read: "Base rate {p}, accuracies of A and B {a1} and {a2}: percent agreement is {po}, of which {pe} would come by chance, given how often each rater says 'yes'; kappa is {k}. Agreement on 'yes' is {ppos}, on 'no' {pneg}. With only 30 samples, the 95% range of kappa is about {lo} to {hi}{undef}.",
    describe: "Two raters give the verdict 'yes' or 'no'. {p} of the samples are truly 'yes'; the accuracies of raters A and B are {a1} and {a2}. Percent agreement is {po} and does not change with the base rate; chance agreement is {pe} and kappa {k}. {trend}With only 30 samples, the 95% range of kappa is about {lo} to {hi}.",
    trendMid: "At these accuracies, the closer the base rate is to 0 or 1, the higher chance agreement is and the closer kappa is to 0. ",
    trendOne: "Both raters are always right, so kappa is 1 at every base rate. ",
    trendZero: "One rater's verdicts have nothing to do with the true class, so kappa is 0 at every base rate. ",
  },
};

const params = {
  p: { kind: "range", label: { en: "Base rate", zh: "底率" }, min: 0.02, max: 0.98, default: 0.1, step: 0.01, percent: true },
  a1: { kind: "range", label: { en: "Accuracy of rater A", zh: "甲的准确率" }, min: 0.5, max: 1, default: 0.9, step: 0.01, percent: true },
  a2: { kind: "range", label: { en: "Accuracy of rater B", zh: "乙的准确率" }, min: 0.5, max: 1, default: 0.9, step: 0.01, percent: true },
} as const;

type P = { p: number; a1: number; a2: number };

interface Cells { yy: number; yn: number; ny: number; nn: number }

function cells(p: number, a1: number, a2: number): Cells {
  return {
    yy: p * a1 * a2 + (1 - p) * (1 - a1) * (1 - a2),
    yn: p * a1 * (1 - a2) + (1 - p) * (1 - a1) * a2,
    ny: p * (1 - a1) * a2 + (1 - p) * a1 * (1 - a2),
    nn: p * (1 - a1) * (1 - a2) + (1 - p) * a1 * a2,
  };
}

function coef(c: Cells) {
  const pa = c.yy + c.yn, pb = c.yy + c.ny;
  const po = c.yy + c.nn, pe = pa * pb + (1 - pa) * (1 - pb);
  return {
    po, pe, kappa: pe < 1 ? (po - pe) / (1 - pe) : NaN,
    ppos: 2 * c.yy / (2 * c.yy + c.yn + c.ny), pneg: 2 * c.nn / (2 * c.nn + c.yn + c.ny),
  };
}

// Kappas from `reps` samples of N items; undefined ones counted, not kept.
function simulate(p: number, a1: number, a2: number, reps: number): { ks: number[]; undef: number } {
  const u = rng(SEED);
  const ks: number[] = [];
  let undef = 0;
  for (let r = 0; r < reps; r++) {
    let yy = 0, yn = 0, ny = 0;
    for (let i = 0; i < N; i++) {
      const t = u() < p;
      const ya = (u() < a1) === t, yb = (u() < a2) === t;
      if (ya && yb) yy++; else if (ya) yn++; else if (yb) ny++;
    }
    const k = coef({ yy: yy / N, yn: yn / N, ny: ny / N, nn: (N - yy - yn - ny) / N }).kappa;
    if (Number.isNaN(k)) undef++; else ks.push(k);
  }
  return { ks, undef };
}

const band = memo((a1: number, a2: number) => GRID.map((p) => {
  const { ks } = simulate(p, a1, a2, REPS_BAND);
  return ks.length >= 20 ? [quantile(ks, 0.025), quantile(ks, 0.975)] as [number, number] : null;
}));

const point = memo((p: number, a1: number, a2: number) => {
  const { ks, undef } = simulate(p, a1, a2, REPS_POINT);
  return { lo: quantile(ks, 0.025), hi: quantile(ks, 0.975), undef: undef / REPS_POINT };
});

const num = (v: number) => fixed(Math.abs(v) < 0.005 ? 0 : v, 2);

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const c = coef(cells(p.p, p.a1, p.a2));
  const s = point(p.p, p.a1, p.a2);
  return {
    p: pct(p.p), a1: pct(p.a1), a2: pct(p.a2), po: pct(c.po), pe: pct(c.pe), k: num(c.kappa),
    ppos: pct(c.ppos), pneg: pct(c.pneg), lo: num(s.lo), hi: num(s.hi),
    undef: s.undef >= 0.001 ? tpl(L.undef, { u: pct(s.undef, s.undef < 0.01 ? 1 : 0) }) : "",
    trend: p.a1 >= 1 && p.a2 >= 1 ? L.trendOne : p.a1 <= 0.5 || p.a2 <= 0.5 ? L.trendZero : L.trendMid,
  };
}

function table(p: P, L: typeof labels.zh, x0: number, y0: number, w: number): { svg: string; h: number } {
  const c = cells(p.p, p.a1, p.a2), k = coef(c);
  const out: string[] = [];
  const head = 54, cw = Math.min(78, (w - head - 8) / 2), ch = 34;
  const tx = x0 + head, ty = y0 + 40;
  out.push(text(x0, y0 + 10, L.tableTitle, { "font-size": TYPE.small, class: "fig-t-strong" }));
  [L.yes, L.no].forEach((s, j) => out.push(text(tx + cw * j + cw / 2, ty - 8, tpl(L.cell, { who: L.b, v: s }), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" })));
  [L.yes, L.no].forEach((s, i) => out.push(text(tx - 8, ty + ch * i + ch / 2 + 4, tpl(L.cell, { who: L.a, v: s }), { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" })));
  const vals = [[c.yy, c.yn], [c.ny, c.nn]];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const x = tx + cw * j, y = ty + ch * i;
    out.push(el("rect", { x: x + 1, y: y + 1, width: cw - 2, height: ch - 2, rx: 3, fill: i === j ? R.sutSoft : "none", stroke: C.rule, "stroke-width": 1 }));
    out.push(text(x + cw / 2, y + ch / 2 + 4, pct(vals[i][j], vals[i][j] < 0.1 ? 1 : 0), { "font-size": TYPE.body, "text-anchor": "middle", class: "fig-t-num" }));
  }
  const rows: Array<[string, string]> = [[L.po, pct(k.po)], [L.pe, pct(k.pe)], [L.kappa, num(k.kappa)], [L.ppos, pct(k.ppos)], [L.pneg, pct(k.pneg)]];
  const sy = ty + 2 * ch + 22;
  rows.forEach(([name, v], i) => {
    const strong = i === 2;
    out.push(text(x0, sy + i * 18, name, { "font-size": TYPE.small, class: strong ? "fig-t-strong" : "fig-t-muted" }));
    out.push(text(tx + 2 * cw, sy + i * 18, v, { "font-size": TYPE.small, "text-anchor": "end", class: `fig-t-num ${strong ? "fig-t-strong" : "fig-t-muted"}` }));
  });
  return { svg: g({}, ...out), h: sy + 4 * 18 + 6 - y0 };
}

function chart(p: P, L: typeof labels.zh, o: { left: number; right: number; top: number; height: number }): string {
  const x = linear([0, 1], [o.left, o.right]);
  const y = linear([YMIN, 1], [o.top + o.height, o.top]);
  const out: string[] = [];
  out.push(axis({ scale: y, orient: "left", at: o.left, span: [o.left, o.right], title: L.y, ticks: [-0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1], format: (v) => fixed(v, 1) }));
  out.push(axis({ scale: x, orient: "bottom", at: o.top + o.height, span: [o.top, o.top + o.height], ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], format: (v) => pct(v), title: L.x }));
  out.push(el("line", { x1: o.left, x2: o.right, y1: y(0), y2: y(0), stroke: C.ink3, "stroke-width": 1 }));
  const b = band(p.a1, p.a2);
  // The band in runs of base rates where enough samples gave a kappa.
  let run: Array<[number, [number, number]]> = [];
  const flush = () => {
    if (run.length > 1) {
      const up = run.map(([q, v]) => [x(q), y(Math.min(1, v[1]))] as [number, number]);
      const lo = run.map(([q, v]) => [x(q), y(Math.max(YMIN, v[0]))] as [number, number]);
      out.push(el("path", { d: linePath([...up, ...lo.reverse()]) + "Z", fill: R.sutBand, stroke: "none" }));
      // A guard: should the band ever reach below the axis, a small mark at the floor says so.
      for (const [q, v] of run) if (v[0] < YMIN) {
        const ax = x(q), ay = y(YMIN);
        out.push(el("path", { d: `M${ax - 3},${ay - 6}L${ax + 3},${ay - 6}L${ax},${ay - 1}Z`, fill: C.ink3 }));
      }
    }
    run = [];
  };
  GRID.forEach((q, i) => { const v = b[i]; if (v) run.push([q, v]); else flush(); });
  flush();
  const xs = Array.from({ length: 193 }, (_, i) => 0.02 + i * 0.005);
  const curve = (f: (q: number) => number) => linePath(xs.map((q) => [x(q), y(f(q))]));
  out.push(el("path", { d: curve((q) => coef(cells(q, p.a1, p.a2)).pe), fill: "none", stroke: C.ink3, "stroke-width": 1.5, "stroke-dasharray": "2 3" }));
  out.push(el("path", { d: curve((q) => coef(cells(q, p.a1, p.a2)).po), fill: "none", stroke: C.ink2, "stroke-width": 1.6, "stroke-dasharray": "6 4" }));
  out.push(el("path", { d: curve((q) => coef(cells(q, p.a1, p.a2)).kappa), fill: "none", stroke: R.sut, "stroke-width": 2.2, "stroke-linejoin": "round" }));
  const px = x(p.p), k = coef(cells(p.p, p.a1, p.a2));
  out.push(el("line", { x1: px, x2: px, y1: o.top, y2: o.top + o.height, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  for (const v of [k.po, k.kappa]) out.push(el("circle", { cx: px, cy: y(v), r: 4.2, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
  return g({}, ...out);
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const wide = W >= 600;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: R.sut, label: L.lk, width: 2.2 },
    { kind: "band", color: R.sutBand, label: L.lband },
    { kind: "line", color: C.ink2, label: L.lpo, dash: "6 4" },
    { kind: "line", color: C.ink3, label: L.lpe, dash: "2 3" },
  ]);
  out.push(lg.svg);
  const top = lg.height + 30;
  const yAx = { scale: linear([YMIN, 1], [200, 0]), ticks: [-0.4, 0, 1], format: (v: number) => fixed(v, 1) };
  let end: number;
  if (wide) {
    const tw = 230;
    const t = table(p, L, 8, top, tw);
    out.push(t.svg);
    const left = tw + 24 + titledLeft(yAx, 40), height = Math.max(200, t.h - 8);
    out.push(chart(p, L, { left, right: W - 20, top: top + 8, height }));
    end = Math.max(top + t.h, top + 8 + height + 44);
  } else {
    const t = table(p, L, 8, top, Math.min(W - 16, 260));
    out.push(t.svg);
    const ctop = top + t.h + 22, height = 180;
    out.push(chart(p, L, { left: titledLeft(yAx, 40), right: W - 20, top: ctop, height }));
    end = ctop + height + 44;
  }
  // A narrower width than the figure's: the readout's tabular digits run wider than
  // the wrap estimate, and the first line would otherwise pass the right edge.
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 32, end + 10);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c12-kappa",
  title: { en: "High agreement, low kappa", zh: "一致率高，kappa 低" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
