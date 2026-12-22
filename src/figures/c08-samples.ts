// How many transcripts to read, and how many sessions with real people to run. Two
// panels on log axes, both driven by formulas, no simulation.
//
// Top: reading transcripts of a simulated user whose serious error rate is r (set by the
// reader). The band is the 95% interval at the expected count r·n by the book's rule:
// Wilson, or the exact (Clopper-Pearson) interval where the expected count of errors or
// non-errors is 0 to 2 (its edges dotted; the count need not be whole, the beta quantiles
// take any positive parameters). The line is r; the dashed curve is the one-sided 95%
// upper bound when none of the n transcripts shows the error, 1 - 0.05^(1/n). Marks at
// 20 and 100 transcripts.
//
// Bottom: the half-width of the 95% interval of the gap between the success rate with
// real people and with the simulated user, paired by task. With T tasks, m people per task
// and s simulated trials per task, the per-task gap d_t has variance
//   tau² + w/m + w/s,
// where w = 0.15 is the variance of one trial within a task (success rates near 50%, a
// share 0.4 of the single-trial variance 0.25 lying between tasks, which cancels in the
// paired gap) and tau is the standard deviation of the true gap across tasks (set by the
// reader). Half-width = 1.96·sqrt(var/T); the gap detectable with 80% power is
// (1.96 + 0.84)·sqrt(var/T). People are treated as no noisier than trials and
// independent of each other: a person doing several tasks widens the interval further.
// Curves for m = 1, 2 and 4 people per task against the total number of sessions T·m;
// dots mark 20 sessions (20 × 1) and 60, 120 and 240 sessions (30, 60, 120 tasks × 2).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { isExactCount as isExact, readoutNum, ruleInterval as ci } from "./lib/intervals.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

const W_TRIAL = 0.15;
const Z = 1.96, Z80 = 0.84;
const READ = [5, 300] as const;
const SESS = [10, 500] as const;
const DESIGNS: Array<[number, number]> = [[20, 1], [30, 2], [60, 2], [120, 2]]; // tasks × people
const PEOPLE = [1, 2, 4];

const labels = {
  zh: {
    t1: "读多少段轨迹：模拟用户的严重错误率", t2: "要多少段真人对话：真人与模拟用户的成功率之差",
    x1: "读的轨迹段数", x2: "真人对话总数",
    y1: "错误率", y2: "区间半宽（百分点）", y2s: "半宽（百分点）",
    band: "按期望次数的 95% 区间", zero: "一次也没看到时的单侧上限",
    m: "每个任务 {m} 人",
    read: "错误率为 {r} 时，读 20 段至少看到一次的概率是 {c20}，读 50 段是 {c50}；按期望的次数，20 段给出的区间是 {lo20} 到 {hi20}，100 段是 {lo100} 到 {hi100}；20 段里一次也没看到，单侧 95% 上限约 {u20}，50 段约 {u50}。真人对话（差距在任务间的标准差 {tau} 个百分点，模拟用户下每个任务 {s} 次）：20 段（20 个任务 × 1 人）的半宽约 ±{h0}，60 段（30 × 2）约 ±{h1}，120 段（60 × 2）约 ±{h2}，240 段（120 × 2）约 ±{h3} 个百分点；八成把握能看出的差距分别约 {d0}、{d1}、{d2}、{d3} 个百分点。",
    describe: "两个样本量问题。上：模拟用户的严重错误率为 {r} 时，读 n 段轨迹得到的 95% 区间（期望次数 0 到 2 时为精确区间，其余为 Wilson 区间）与一次也没看到时的单侧 95% 上限；读 20 段至少看到一次的概率 {c20}，50 段 {c50}；20 段按期望次数的区间 {lo20} 到 {hi20}，100 段 {lo100} 到 {hi100}；0/20 的上限 {u20}，0/50 的上限 {u50}。下：真人与模拟用户的成功率之差的 95% 区间半宽，随真人对话总数变化，分每个任务 1、2、4 人；差距在任务间的标准差 {tau} 个百分点，模拟用户下每个任务 {s} 次试验。20 段（20 × 1）±{h0}，60 段（30 × 2）±{h1}，120 段（60 × 2）±{h2}，240 段（120 × 2）±{h3}；八成把握能看出的差距 {d0}、{d1}、{d2}、{d3} 个百分点。",
  },
  en: {
    t1: "How many transcripts: the simulated user's serious error rate", t2: "How many sessions: gap between real people and the simulated user",
    x1: "Transcripts read", x2: "Sessions with real people",
    y1: "Error rate", y2: "Half-width (points)", y2s: "Half-width (pts)",
    band: "95% interval at the expected count", zero: "One-sided bound when none is seen",
    m: "{m} per task",
    read: "At an error rate of {r}, the chance of seeing it at least once is {c20} in 20 transcripts and {c50} in 50; at the expected count, 20 transcripts give an interval of {lo20} to {hi20} and 100 give {lo100} to {hi100}; none seen in 20 gives a one-sided 95% bound of about {u20}, none in 50 about {u50}. Sessions with real people (task-to-task SD of the gap {tau} points, {s} simulated trials per task): 20 sessions (20 tasks × 1 person) give a half-width of about ±{h0}, 60 (30 × 2) ±{h1}, 120 (60 × 2) ±{h2}, 240 (120 × 2) ±{h3} points; the gaps detectable with 80% power are about {d0}, {d1}, {d2} and {d3} points.",
    describe: "Two sample-size questions. Top: with a serious error rate of {r}, the 95% interval from reading n transcripts (exact where the expected count is 0 to 2, Wilson otherwise) and the one-sided 95% bound when none shows the error; the chance of seeing it at least once is {c20} in 20 transcripts and {c50} in 50; at the expected count the interval is {lo20} to {hi20} for 20 and {lo100} to {hi100} for 100; the bound is {u20} for 0/20 and {u50} for 0/50. Bottom: the half-width of the 95% interval of the gap in success rate between real people and the simulated user against the number of sessions, for 1, 2 and 4 people per task; task-to-task SD of the gap {tau} points, {s} simulated trials per task. 20 sessions (20 × 1) ±{h0}, 60 (30 × 2) ±{h1}, 120 (60 × 2) ±{h2}, 240 (120 × 2) ±{h3}; detectable gaps {d0}, {d1}, {d2} and {d3} points.",
  },
};

const params = {
  r: { kind: "range", label: { en: "Serious error rate", zh: "严重错误率" }, min: 0.01, max: 0.3, default: 0.05, step: 0.01, percent: true },
  tau: { kind: "range", label: { en: "Task-to-task SD of the gap", zh: "差距在任务间的标准差" }, min: 0, max: 0.2, default: 0.1, step: 0.01, percent: true },
  s: {
    kind: "choice", label: { en: "Simulated trials per task", zh: "模拟用户下每个任务的试验次数" }, default: 5, control: "buttons",
    options: [{ value: 5, label: { en: "5", zh: "5" } }, { value: 10, label: { en: "10", zh: "10" } }],
  },
} as const;

type P = { r: number; tau: number; s: number };

const chance = (r: number, n: number) => 1 - Math.pow(1 - r, n);
// One-sided 95% upper bound when none of n shows the error.
const zeroUp = (n: number) => 1 - Math.pow(0.05, 1 / n);
// Whole percent; one decimal below 1% so an exact lower end does not print as 0%.
const pc = (v: number) => pct(v, v > 0 && v < 0.01 ? 1 : 0);
const se = (p: P, tasks: number, m: number) => Math.sqrt((p.tau * p.tau + W_TRIAL / m + W_TRIAL / p.s) / tasks);

function vars(p: P) {
  const w20 = ci(p.r * 20, 20), w100 = ci(p.r * 100, 100);
  const out: Record<string, string | number> = {
    r: pct(p.r), tau: fixed(p.tau * 100, 0), s: p.s,
    c20: pct(chance(p.r, 20)), c50: pct(chance(p.r, 50)),
    lo20: pc(w20[0]), hi20: pc(w20[1]), lo100: pc(w100[0]), hi100: pc(w100[1]),
    u20: pct(zeroUp(20), 1), u50: pct(zeroUp(50), 1),
  };
  DESIGNS.forEach(([t, m], i) => {
    const e = se(p, t, m) * 100;
    out[`h${i}`] = fixed(Z * e, 1);
    out[`d${i}`] = fixed((Z + Z80) * e, 0);
  });
  return out;
}

const ticks = (lo: number, hi: number) => [5, 10, 20, 50, 100, 200, 500].filter((v) => v >= lo && v <= hi);

function readPanel(p: P, L: typeof labels.zh, o: { top: number; height: number; left: number; right: number; W: number }): string {
  const x = log([READ[0], READ[1]], [o.left, o.right]);
  const y = linear([0, 0.5], [o.top + o.height, o.top]);
  const out: string[] = [];
  out.push(text(o.left, o.top - 8, L.t1, { "font-size": TYPE.small, class: "fig-t-strong" }));
  out.push(axis({ scale: y, orient: "left", at: o.left, span: [o.left, o.right], title: L.y1, count: 5, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: o.top + o.height, span: [o.top, o.top + o.height], ticks: ticks(READ[0], READ[1]), format: (v) => String(v), title: L.x1 }));
  const ns: number[] = [];
  for (let i = 0; i <= 160; i++) ns.push(READ[0] * Math.pow(READ[1] / READ[0], i / 160));
  const cl = (v: number) => Math.min(0.5, v);
  const up = ns.map((n) => [x(n), y(cl(ci(p.r * n, n)[1]))] as [number, number]);
  const lo = ns.map((n) => [x(n), y(cl(ci(p.r * n, n)[0]))] as [number, number]);
  out.push(el("path", { d: linePath([...up, ...lo.slice().reverse()]) + "Z", fill: R.env, "fill-opacity": 0.16, stroke: "none" }));
  // Edges: dotted where the rule reports the exact interval, solid where Wilson.
  const exact = ns.map((n) => isExact(p.r * n, n));
  for (const edge of [up, lo]) {
    for (const want of [true, false]) {
      const runs: Array<Array<[number, number]>> = [];
      edge.forEach((pt, i) => {
        if (exact[i] !== want) return;
        if (i === 0 || exact[i - 1] !== want) runs.push([]);
        runs[runs.length - 1].push(pt);
      });
      for (const run of runs) if (run.length > 1) out.push(el("path", { d: linePath(run), fill: "none", stroke: R.env, "stroke-width": 1.6, "stroke-linejoin": "round", "stroke-dasharray": want ? "1.5 2.5" : undefined }));
    }
  }
  out.push(el("line", { x1: o.left, x2: o.right, y1: y(p.r), y2: y(p.r), stroke: R.env, "stroke-width": 1, "stroke-opacity": 0.7 }));
  out.push(el("path", { d: linePath(ns.map((n) => [x(n), y(cl(zeroUp(n)))])), fill: "none", stroke: C.ink2, "stroke-width": 1.4, "stroke-dasharray": "5 4" }));
  for (const n of [20, 100]) {
    const [a, b] = ci(p.r * n, n);
    const px = x(n);
    out.push(el("line", { x1: px, x2: px, y1: y(cl(b)), y2: y(a), stroke: R.mark, "stroke-width": 2 }));
    for (const v of [a, b]) out.push(el("circle", { cx: px, cy: y(cl(v)), r: 3.6, fill: R.mark, stroke: C.paper, "stroke-width": 1.4 }));
  }
  return g({}, ...out);
}

function sessPanel(p: P, L: typeof labels.zh, o: { top: number; height: number; left: number; right: number; W: number; yTitle: string }): string {
  const x = log([SESS[0], SESS[1]], [o.left, o.right]);
  const y = linear([0, 0.4], [o.top + o.height, o.top]);
  const out: string[] = [];
  out.push(text(o.left, o.top - 8, L.t2, { "font-size": TYPE.small, class: "fig-t-strong" }));
  out.push(axis({ scale: y, orient: "left", at: o.left, span: [o.left, o.right], title: o.yTitle, count: 4, format: (v) => fixed(v * 100, 0) }));
  out.push(axis({ scale: x, orient: "bottom", at: o.top + o.height, span: [o.top, o.top + o.height], ticks: ticks(SESS[0], SESS[1]), format: (v) => String(v), title: L.x2 }));
  const colors = [R.human, R.s2, R.s3];
  PEOPLE.forEach((m, i) => {
    const ns: number[] = [];
    for (let k = 0; k <= 160; k++) {
      const n = SESS[0] * Math.pow(SESS[1] / SESS[0], k / 160);
      if (n / m >= 5) ns.push(n);
    }
    out.push(el("path", { d: linePath(ns.map((n) => [x(n), y(Math.min(0.4, Z * se(p, n / m, m)))])), fill: "none", stroke: colors[i], "stroke-width": 2, "stroke-linejoin": "round", "stroke-dasharray": i === 2 ? "6 3" : undefined }));
  });
  DESIGNS.forEach(([t, m]) => {
    const n = t * m, h = Z * se(p, t, m);
    const px = x(n), py = y(Math.min(0.4, h));
    out.push(el("circle", { cx: px, cy: py, r: 4.2, fill: C.paper, stroke: colors[PEOPLE.indexOf(m)], "stroke-width": 2 }));
    // The count goes under the lowest curve (one person per task), clear of the others.
    const ly = y(Math.min(0.4, Z * se(p, n, 1))) + 15;
    out.push(text(px, Math.max(py + 15, ly), String(n), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num fig-t-muted fig-t-halo" }));
  });
  return g({}, ...out);
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const narrow = W < 480;
  const pctAxis = { scale: linear([0, 1], [150, 0]), count: 4, format: (v: number) => pct(v) };
  const left = titledLeft(pctAxis, narrow ? 46 : 56), right = W - 16;
  const height = narrow ? 130 : 150;
  const out: string[] = [];
  const lg1 = legend(8, 14, W - 16, [
    { kind: "band", color: R.env, label: L.band },
    { kind: "dash", color: C.ink2, label: L.zero },
  ]);
  out.push(lg1.svg);
  const top1 = lg1.height + 36;
  out.push(readPanel(p, L, { top: top1, height, left, right, W }));
  const lgTop = top1 + height + 52;
  const lg2 = legend(8, lgTop, W - 16, PEOPLE.map((m, i) => ({ kind: i === 2 ? "dash" : "line", color: [R.human, R.s2, R.s3][i], label: tpl(L.m, { m }) } as const)));
  out.push(lg2.svg);
  const top2 = lgTop + lg2.height + 22;
  out.push(sessPanel(p, L, { top: top2, height, left, right, W, yTitle: narrow ? L.y2s : L.y2 }));
  // Digits run wider than the engine's estimate; readoutNum wraps with the wider one.
  const ro = readoutNum(tpl(L.read, vars(p)), W, top2 + height + 44);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c08-samples",
  title: { en: "How many transcripts, how many sessions", zh: "读多少段轨迹，要多少段真人对话" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
