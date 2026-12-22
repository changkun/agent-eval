// How the simulated user's own errors move the measured success rate. A system with a
// true success rate p (set by the reader) runs a task set, three trials per task. The
// tasks' chances are the Beta quantiles at (i + 0.5)/n of a Beta distribution with mean p
// (a share 0.4 of the variance of single trials between tasks, as elsewhere in the book),
// so the set's mean chance equals p. Two kinds of error by the simulated user act on each
// trial:
//
//   - an error that makes the task impossible (ending the conversation right after
//     confirming, dropping a constraint the task depends on): the trial fails whatever
//     the agent does;
//   - a leak (volunteering hidden information, agreeing to whatever the agent proposes):
//     it turns half of the trials that would have failed into successes.
//
// Five rows: no error, each error alone, both (what an evaluation measures), and both with
// the trials that ended in an impossible state flagged and rerun. Each row's point is the
// expected success rate on this task set, so the rows differ exactly by what the errors
// do and the readout's shifts are read off the rows. The 95% interval is what an
// evaluation of this size would get: 1.96 times the square root of (the variance of the
// per-task expected rates plus the mean single-trial variance over three trials) over the
// task count. Computed from formulas for a constructed example, not simulated draws; the
// default error rates are not measurements.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { ROWS_NARROW } from "bookkit/figures/lib/rows.ts";
import { g, svg, text } from "bookkit/figures/lib/svg.ts";
import { TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { forest, type IntervalRow } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";
import { betaFromMean } from "./lib/sim.ts";
import { betaQuantile } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";

const TRIALS = 3;
const RESCUE = 0.5; // the share of would-be failures a leak turns into successes
const RHO = 0.4;
const Z = 1.96;

const labels = {
  zh: {
    clean: "模拟用户不出错", early: "只有让任务做不成的错误", leak: "只有泄露", both: "两种错误都有（实际测到的）", rerun: "标出做不成的试验并重跑",
    x: "成功率", ref: "这组任务的真实成功率 {p}",
    netSmall: "两者几乎相互抵消（合计 {net} 个百分点），总的成功率看上去没有问题",
    net: "两者合计偏 {net} 个百分点",
    netNone: "模拟用户不出错时，五行相同",
    readNone: "模拟用户不出错时，五行相同。{n} 个任务时区间的半宽约 {hw} 个百分点。",
    read: "让任务做不成的错误使成功率低 {a} 个百分点，泄露使它高 {b} 个百分点；{netText}。{rerunText}{n} 个任务时区间的半宽约 {hw} 个百分点；任务加多，区间变窄，偏差不变。",
    rerunLeft: "标出做不成的试验并重跑之后，还偏高 {c} 个百分点：泄露只有读轨迹才看得出。",
    rerunClean: "没有泄露时，标出做不成的试验并重跑就消除了偏差。",
    describe: "模拟一个真实成功率为 {p} 的被测系统，{n} 个任务、每个任务 3 次试验。模拟用户以 {e} 的比例犯下让任务做不成的错误，以 {l} 的比例泄露隐藏信息（每次泄露让一半本会失败的试验变成成功）。五行分别是不出错、只有前一种错误、只有泄露、两者都有、两者都有但把做不成的试验重跑后的成功率与 95% 区间：{rows}。各行的点是这组任务上的期望成功率；前一种错误使成功率低 {a} 个百分点，泄露使它高 {b} 个百分点，重跑之后还偏高 {c} 个百分点。",
  },
  en: {
    clean: "Simulated user makes no error", early: "Only errors that make the task impossible", leak: "Only leaks", both: "Both (what is measured)", rerun: "Impossible trials flagged and rerun",
    x: "Success rate", ref: "true rate of these tasks {p}",
    netSmall: "the two nearly cancel ({net} points in all), so the overall rate looks fine",
    net: "together they shift it by {net} points",
    netNone: "with no errors the rows coincide",
    readNone: "With no errors the five rows coincide. With {n} tasks the interval's half-width is about {hw} points.",
    read: "The errors that make a task impossible lower the success rate by {a} points and leaks raise it by {b} points; {netText}. {rerunText}With {n} tasks the interval's half-width is about {hw} points; more tasks narrow the interval, not the bias.",
    rerunLeft: "After the impossible trials are flagged and rerun it is still {c} points too high: a leak shows only when someone reads the transcript. ",
    rerunClean: "Without leaks, flagging and rerunning the impossible trials removes the bias. ",
    describe: "A simulated system with a true success rate of {p}, {n} tasks, three trials per task. The simulated user makes an error that makes the task impossible in {e} of trials and leaks hidden information in {l} (each leak turns half of the would-be failures into successes). The five rows are the success rate with a 95% interval with no error, with the first kind only, with leaks only, with both, and with both after the impossible trials are rerun: {rows}. Each row's point is the expected success rate on this task set; the first kind lowers the rate by {a} points, leaks raise it by {b} points, and after the rerun it is still off by {c} points.",
  },
};

const params = {
  p: { kind: "range", label: { en: "True success rate", zh: "被测系统的真实成功率" }, min: 0.2, max: 0.9, default: 0.55, step: 0.05, percent: true },
  early: { kind: "range", label: { en: "Errors that make the task impossible", zh: "让任务做不成的错误" }, min: 0, max: 0.2, default: 0.08, step: 0.01, percent: true },
  leak: { kind: "range", label: { en: "Leaks of hidden information", zh: "泄露隐藏信息" }, min: 0, max: 0.3, default: 0.1, step: 0.01, percent: true },
  tasks: {
    kind: "choice", label: { en: "Tasks", zh: "任务数" }, default: 60, control: "buttons",
    options: [{ value: 30, label: { en: "30", zh: "30" } }, { value: 60, label: { en: "60", zh: "60" } }, { value: 120, label: { en: "120", zh: "120" } }, { value: 240, label: { en: "240", zh: "240" } }],
  },
} as const;

type P = { p: number; early: number; leak: number; tasks: number };
type Key = "clean" | "early" | "leak" | "both" | "rerun";
const KEYS: Key[] = ["clean", "early", "leak", "both", "rerun"];

interface Est { est: number; lo: number; hi: number }

const mean = (xs: number[]) => xs.reduce((s, v) => s + v, 0) / xs.length;

// Deterministic: the same task set for a given task count, and each row is the expected
// outcome under its errors, so moving a slider moves the rows by exactly the stated shift.
function simulate(p: P): Record<Key, Est> & { truth: number } {
  const [a, b] = betaFromMean(p.p, RHO);
  const n = p.tasks;
  const pts = Array.from({ length: n }, (_, i) => betaQuantile((i + 0.5) / n, a, b));
  const e = p.early, l = p.leak * RESCUE;
  // A flagged trial is run again until it ends properly, so the rerun row carries leaks only.
  const f: Record<Key, (x: number) => number> = {
    clean: (x) => x, early: (x) => (1 - e) * x, leak: (x) => x + (1 - x) * l,
    both: (x) => (1 - e) * (x + (1 - x) * l), rerun: (x) => x + (1 - x) * l,
  };
  const out = { truth: mean(pts) } as Record<Key, Est> & { truth: number };
  for (const key of KEYS) {
    const xs = pts.map(f[key]);
    const m = mean(xs);
    const between = xs.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1);
    const within = mean(xs.map((v) => v * (1 - v))) / TRIALS;
    const half = Z * Math.sqrt((between + within) / n);
    out[key] = { est: m, lo: m - half, hi: m + half };
  }
  return out;
}

// Shifts in points, read off the rows.
function shifts(sim: Record<Key, Est>) {
  const d = (k: Key) => (sim[k].est - sim.clean.est) * 100;
  return { a: -d("early"), b: d("leak"), net: d("both"), c: d("rerun") };
}

const signed = (v: number) => (v > 0.05 ? "+" : v < -0.05 ? "−" : "") + fixed(Math.abs(v), 1);

function vars(p: P, lang: Lang, sim: Record<Key, Est> & { truth: number }) {
  const L = labels[lang];
  const s = shifts(sim);
  const hw = (sim.clean.hi - sim.clean.lo) / 2 * 100;
  return {
    p: pct(p.p), n: p.tasks, e: pct(p.early), l: pct(p.leak),
    a: fixed(s.a, 1), b: fixed(s.b, 1), c: fixed(s.c, 1), hw: fixed(hw, 1),
    netText: s.a < 0.05 && s.b < 0.05 ? L.netNone
      : tpl(s.a >= 0.5 && s.b >= 0.5 && Math.abs(s.net) < 0.5 ? L.netSmall : L.net, { net: signed(s.net) }),
    rerunText: s.a < 0.05 && s.b < 0.05 ? "" : s.c >= 0.05 ? tpl(L.rerunLeft, { c: fixed(s.c, 1) }) : L.rerunClean,
    rows: KEYS.map((k) => `${L[k]} ${pct(sim[k].est, 1)} [${pct(sim[k].lo, 1)}, ${pct(sim[k].hi, 1)}]`).join(lang === "zh" ? "；" : "; "),
  };
}

function render(st: State<P>, lang: Lang): string {
  const p = st.p, L = labels[lang], W = st.w;
  const sim = simulate(p);
  const color: Record<Key, string> = { clean: R.env, early: R.fail, leak: R.warn, both: R.sut, rerun: R.sut };
  const items: IntervalRow[] = KEYS.map((k) => ({
    label: L[k], est: sim[k].est, lo: sim[k].lo, hi: sim[k].hi, color: color[k],
    note: pct(sim[k].est, 1), strong: k === "both", hollow: k === "rerun",
  }));
  // The reference line's label goes on a line of its own above the rows, so it never
  // runs into the first row's name (which sits above its marks on a phone).
  const narrow = W < ROWS_NARROW, gutter = lang === "zh" ? 196 : 250, noteGutter = 60;
  const left = narrow ? 14 : gutter, right = W - (narrow ? 18 : noteGutter);
  const f = forest(items, { w: W, top: 26, domain: [0, 1], xTitle: L.x, format: (v) => pct(v), gutter, noteGutter, ref: { at: sim.truth } });
  const px = left + sim.truth * (right - left);
  const refLabel = tpl(L.ref, { p: pct(sim.truth, 1) });
  const anchorEnd = px + 4 + measure(refLabel, TYPE.small) > W - 4;
  const lbl = text(anchorEnd ? px - 4 : px + 4, 16, refLabel, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": anchorEnd ? "end" : "start" });
  const sh = shifts(sim), none = sh.a < 0.05 && sh.b < 0.05;
  // Wrapped by wrapNum, which never leaves one character on the last line.
  const ro = readoutNum(tpl(none ? L.readNone : L.read, vars(p, lang, sim)), W, f.end + 6);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, f.svg, lbl, ro.svg));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang, simulate(st.p)));
}

export default defineFigure({
  name: "c08-errors",
  title: { en: "How the simulated user's errors move the measured success rate", zh: "模拟用户的错误怎样改变测到的成功率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
