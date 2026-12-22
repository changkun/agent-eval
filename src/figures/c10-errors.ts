// Estimating a grader's two error rates from a hand-reviewed sample. Two systems, A and
// B, each run 500 trials that one code grader scores. In this constructed example both
// systems truly succeed in 60% of trials; the grader passes 5% of truly failed trials
// for both (false-positive rate), and fails 5% of A's truly successful trials but 20%
// of B's, because its tests pin a detail that B's way of writing the fix does not have
// (false-negative rate). A person reviews the first n of each system's trials, drawn
// at random, and decides for each whether the task was done. From that sample come the
// estimates, each with a 95% interval by the book's rule (Wilson; exact when the count
// or its complement is 0 to 2, drawn dashed): the success rate by hand, the
// false-positive rate (passed among truly failed) and the false-negative rate (failed
// among truly successful). The grader's own success rate uses all 500 trials. Upright
// marks give the constructed true values. The order of the trials is a random draw. The
// default (draw 1, seed 1014) is the one the chapter quotes; it was the fifth seed tried,
// because under the first, 1010, the review of 100 trials happened to find A 11 points
// ahead of B by hand. "Draw again" moves to the next seed, so the reader sees how much
// one review of n trials varies: at n = 100 the interval of the difference in
// false-negative rates excludes 0 in about three draws out of four (73.8% of 4,000
// redraws), and draw 5 (seed 1018) is one where it does not. A larger n adds trials to
// the same sample, so the estimates move only by what the new trials add.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

const N = 500;
const TRUE_P = 0.6;
const FPR = [0.05, 0.05];
const FNR = [0.05, 0.2];
const SEED = 1014;
const DRAWS = 100;

interface Trial { truth: boolean; pass: boolean }

// All 500 trials of each system, in random order: the review takes the first n. The
// 500 are built to the true rates exactly (300 succeed; the grader fails 5% or 20% of
// those and passes 5% of the 200 that do not), so the grader's own rate is exactly
// p(1 - FNR) + (1 - p)FPR: 59.0% for A and 50.0% for B. Only the order is random.
function simulate(seed: number): Trial[][] {
  const r = rng(seed);
  return [0, 1].map((s) => {
    const done = N * TRUE_P, fn = Math.round(done * FNR[s]), fp = Math.round((N - done) * FPR[s]);
    const all: Trial[] = [
      ...Array.from({ length: done }, (_, i) => ({ truth: true, pass: i >= fn })),
      ...Array.from({ length: N - done }, (_, i) => ({ truth: false, pass: i < fp })),
    ];
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all;
  });
}
const cache = new Map<number, Trial[][]>();
function draw(d: number): Trial[][] {
  if (!cache.has(d)) cache.set(d, simulate(SEED + d));
  return cache.get(d)!;
}

// lo/hi follow the book's rule: the exact (Clopper-Pearson) interval when k or n - k is
// 0 to 2, Wilson otherwise. wlo/whi keep the Wilson interval, which Newcombe's
// difference is built from.
interface Est { k: number; n: number; est: number; lo: number; hi: number; wlo: number; whi: number; exact: boolean }
function est(k: number, n: number): Est {
  const [wlo, whi] = wilson(k, n);
  const exact = n > 0 && (k <= 2 || n - k <= 2);
  const lo = exact ? (k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1)) : wlo;
  const hi = exact ? (k === n ? 1 : betaQuantile(0.975, k + 1, n - k)) : whi;
  return { k, n, est: n ? k / n : 0, lo, hi, wlo, whi, exact };
}

function stats(n: number, trials: Trial[][] = draw(0)) {
  return trials.map((all) => {
    const s = all.slice(0, n);
    const failed = s.filter((t) => !t.truth), done = s.filter((t) => t.truth);
    return {
      grader: est(all.filter((t) => t.pass).length, N),
      human: est(done.length, n),
      fpr: est(failed.filter((t) => t.pass).length, failed.length),
      fnr: est(done.filter((t) => !t.pass).length, done.length),
    };
  });
}

// Newcombe's interval for the difference q2 - q1 of two independent proportions, from
// the two Wilson intervals (method 10 of Newcombe 1998).
function newcombe(a: Est, b: Est): [number, number, number] {
  const d = b.est - a.est;
  return [d, d - Math.hypot(b.est - b.wlo, a.whi - a.est), d + Math.hypot(b.whi - b.est, a.est - a.wlo)];
}

const labels = {
  zh: {
    grader: "评分器给出的成功率", human: "人工标注的成功率", fpr: "假阳性率", fnr: "假阴性率",
    x: "比例（点为估计，线为 95% 区间，虚线为精确区间）", truth: "构造的真实值",
    sysA: "系统 A", sysB: "系统 B",
    row: "{sys} {what}",
    note: "{k}/{n}",
    read: "第 {d} 次抽样。两个系统真实的成功率都是 60%。评分器在全部 {N} 次试验上给出 A {gA}、B {gB}，差 {gd} 个百分点；两个区间都比人工标注的窄，但 B 的区间不包含真实值 60%。每个系统人工标注 {n} 次：人判定的成功率 A 减 B 为 {hd} 个百分点（区间 {hlo} 到 {hhi}）；假阴性率 A {nA}（{nAlo} 到 {nAhi}），B {nB}（{nBlo} 到 {nBhi}），B 减 A 为 {fd} 个百分点（区间 {flo} 到 {fhi}，{sep}）；假阳性率 A {pA}（{pAlo} 到 {pAhi}），B {pB}（{pBlo} 到 {pBhi}）。",
    sepYes: "不包含 0",
    sepNo: "包含 0，未分出",
    describe: "构造的例子，第 {d} 次抽样：两个系统真实的成功率都是 60%，评分器对 B 的假阴性率是 20%，对 A 是 5%。评分器报告 A {gA}、B {gB}。每个系统人工标注 {n} 次后，A 的假阴性率估计为 {nA}（区间 {nAlo} 到 {nAhi}），B 的为 {nB}（区间 {nBlo} 到 {nBhi}），B 减 A 的区间是 {flo} 到 {fhi}，{sep}；人判定的成功率 A 减 B 的区间是 {hlo} 到 {hhi}。",
  },
  en: {
    grader: "success rate by the grader", human: "success rate by hand", fpr: "false-positive rate", fnr: "false-negative rate",
    x: "Proportion (dot: estimate; line: 95% interval, dashed when exact)", truth: "constructed true value",
    sysA: "System A", sysB: "System B",
    row: "{sys}, {what}",
    note: "{k}/{n}",
    read: "Draw {d}. Both systems truly succeed in 60% of trials. Over all {N} trials the grader gives A {gA} and B {gB}, {gd} points apart; both intervals are narrower than those from the review, but B's does not contain the true 60%. Reviewing {n} trials of each system by hand: the success rate by hand is A minus B {hd} points ({hlo} to {hhi}); the false-negative rate is A {nA} ({nAlo} to {nAhi}) and B {nB} ({nBlo} to {nBhi}), B minus A {fd} points ({flo} to {fhi}, {sep}); the false-positive rate is A {pA} ({pAlo} to {pAhi}), B {pB} ({pBlo} to {pBhi}).",
    sepYes: "excluding 0",
    sepNo: "containing 0: not separated",
    describe: "A constructed example, draw {d}: both systems truly succeed in 60% of trials; the grader's false-negative rate is 20% on B and 5% on A. The grader reports A {gA} and B {gB}. After reviewing {n} trials of each system by hand, A's false-negative rate is estimated at {nA} (interval {nAlo} to {nAhi}) and B's at {nB} (interval {nBlo} to {nBhi}); B minus A runs from {flo} to {fhi}, {sep}; the success rate by hand, A minus B, runs from {hlo} to {hhi}.",
  },
};

const params = {
  n: { kind: "choice", label: { en: "Trials reviewed by hand per system", zh: "每个系统人工标注的试验数" }, options: [50, 100, 200, 400].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })), default: 100, control: "buttons" },
  draw: { kind: "range", label: { en: "Draw", zh: "第几次抽样" }, min: 0, max: DRAWS - 1, default: 0, step: 1, control: false },
} as const;

type P = { n: number; draw: number };

// One decimal, two for values between 0 and 1% so an exact lower end does not print as 0.0%.
const p1 = (v: number) => pct(v, v > 0 && v < 0.01 ? 2 : 1);

// Percentage points with one decimal and a true minus sign.
const pp = (v: number) => (v * 100).toFixed(1).replace("-", "−");

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const [a, b] = stats(p.n, draw(p.draw));
  const [fd, flo, fhi] = newcombe(a.fnr, b.fnr);
  const [hd, hlo, hhi] = newcombe(b.human, a.human);
  return {
    N, n: p.n, d: p.draw + 1,
    fd: pp(fd), flo: pp(flo), fhi: pp(fhi), sep: flo > 0 ? L.sepYes : L.sepNo,
    hd: pp(hd), hlo: pp(hlo), hhi: pp(hhi),
    gA: p1(a.grader.est), gB: p1(b.grader.est), gd: ((a.grader.est - b.grader.est) * 100).toFixed(1),
    nA: p1(a.fnr.est), nAlo: p1(a.fnr.lo), nAhi: p1(a.fnr.hi),
    nB: p1(b.fnr.est), nBlo: p1(b.fnr.lo), nBhi: p1(b.fnr.hi),
    pA: p1(a.fpr.est), pAlo: p1(a.fpr.lo), pAhi: p1(a.fpr.hi),
    pB: p1(b.fpr.est), pBlo: p1(b.fpr.lo), pBhi: p1(b.fpr.hi),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const s = stats(st.p.n, draw(st.p.draw));
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.s1, label: L.sysA },
    { kind: "dot", color: R.s2, label: L.sysB },
    { kind: "line", color: R.mark, label: L.truth, width: 2.4 },
  ]);
  out.push(lg.svg);
  const kinds = ["grader", "human", "fpr", "fnr"] as const;
  const what = { grader: L.grader, human: L.human, fpr: L.fpr, fnr: L.fnr };
  const truth = (k: typeof kinds[number], sys: number) => k === "fpr" ? FPR[sys] : k === "fnr" ? FNR[sys] : TRUE_P;
  const items = kinds.flatMap((k) => [0, 1].map((sys) => ({ k, sys, e: s[sys][k] })));
  const lay = rows({ w: W, top: 14 + lg.height + 4, n: items.length, gutter: 196, noteGutter: 66, rowH: 30, narrowRowH: 40 });
  const x = linear([0, 0.8], [lay.left, lay.right]);
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid).
  const count = lay.narrow ? 4 : 8;
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, count, format: (v) => pct(v) }));
  items.forEach((it, i) => {
    const cy = lay.cy(i), color = it.sys ? R.s2 : R.s1;
    out.push(lay.label(i, tpl(L.row, { sys: it.sys ? L.sysB : L.sysA, what: what[it.k] }), { note: tpl(L.note, { k: it.e.k, n: it.e.n }), strong: it.k === "fnr" }));
    if (i % 2 === 1 && i < items.length - 1) out.push(lay.rule(i));
    const x1 = x(it.e.lo), x2 = x(Math.min(0.8, it.e.hi));
    // Exact intervals (a count or its complement of 0 to 2) are dashed.
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": 2.2, "stroke-linecap": it.e.exact ? "butt" : "round", "stroke-dasharray": it.e.exact ? "5 3" : undefined }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    const tx = x(truth(it.k, it.sys));
    out.push(el("line", { x1: tx, x2: tx, y1: cy - 9, y2: cy + 9, stroke: R.mark, "stroke-width": 2.4, "stroke-linecap": "round" }));
    out.push(el("circle", { cx: x(it.e.est), cy, r: 4.6, fill: color, stroke: C.paper, "stroke-width": 1.5 }));
  });
  const ro = readout(tpl(L.read, vars(st.p, lang)), W, lay.bottom + 4 + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c10-errors",
  title: { en: "Estimating a grader's two error rates", zh: "估计评分器的两类错误率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  actions: [
    { label: { en: "Draw again", zh: "换一次抽样" }, primary: true, run: (p) => ({ ...p, draw: (p.draw + 1) % DRAWS }) },
    { label: { en: "Back to draw 1", zh: "回到第 1 次抽样" }, run: (p) => ({ ...p, draw: 0 }), enabled: (p) => p.draw > 0 },
  ],
  snapshots: {
    small: (p) => ({ ...p, n: 50 }),
    review200: (p) => ({ ...p, n: 200 }),
    large: (p) => ({ ...p, n: 400 }),
    unseparated: (p) => ({ ...p, draw: 4 }),
  },
});

export { simulate, stats };
