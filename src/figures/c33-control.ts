// How often a context-removed control test finds memorized tasks, against comparing the
// full evaluation on old and fresh tasks. All numbers are constructed for illustration.
//
// A share q of the old tasks (public before the model's training cutoff) is memorized.
// On a memorized task the full evaluation succeeds 95% of the time; on every other task,
// old or fresh, it succeeds 40% of the time, so the old tasks' rate is inflated by
// q(95% - 40%). The control test runs the same model with the task's context removed
// (only the opening of the task text, no repository, no environment) and counts a hit
// when its answer matches the reference: probability r on a memorized task and f on any
// other (the floor: what the opening alone gives away). Both comparisons run n old and n
// fresh tasks, one trial each, and report a difference when the Newcombe 95% interval
// of old minus fresh lies above zero (chapter 17's rule for two independent groups).
// The power of each is computed exactly over the two binomial counts. The curves show it
// against n, with the reader's n marked; the readout adds the n each needs for 80%. The
// fresh tasks are assumed as hard as the old: in practice they are not, which costs the
// date comparison more (its difference is in the score itself) than the control test.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { readoutNum, wilsonP } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const P0 = 0.4; // full evaluation, a task not memorized
const PM = 0.95; // full evaluation, a memorized task
const NMIN = 20, NMAX = 400, NCAP = 5000;

const labels = {
  zh: {
    yTitle: "报出差别的概率（功效）",
    x: "每组任务数（旧任务、新任务各这么多）",
    ctrl: "去掉上下文的对照测试", date: "按日期比较完整评估", eighty: "80%",
    note: "为说明而设",
    read: "旧任务里有 {q} 被模型记住，完整评估的成功率从 {p0} 虚高到 {pOld}，高出 {infl} 个百分点。去掉上下文的对照测试在旧任务上的期望命中率是 {cOld}，新任务上是 {f}，相差 {dC} 个百分点；每组 {n} 个任务时，Newcombe 区间的下端高于 0 的概率是 {powC}。直接按日期比较完整评估，相差 {infl} 个百分点，同样的任务数下这个概率是 {powD}。要有 80% 的把握，对照测试每组{nC}，按日期比较{nD}。",
    none: "旧任务里没有被记住的，两种比较报出差别都只是误报，概率约 2.5%（图的范围内最多约 3%）。",
    flat: "对照测试在记住的任务上的命中率不高于下限，它查不出记忆；按日期比较完整评估，每组 {n} 个任务时报出差别的概率是 {powD}，要有 80% 的把握，每组{nD}。",
    about: "约需 {v} 个任务", over: "需要超过 5,000 个任务",
    describe: "为说明而设：旧任务里有 {q} 被记住，完整评估的成功率虚高 {infl} 个百分点；对照测试在记住的任务上命中 {r}，其他任务上 {f}。每组 {n} 个任务时，对照测试报出差别的概率 {powC}，按日期比较完整评估 {powD}；80% 功效时，对照测试每组{nC}，按日期比较{nD}。",
  },
  en: {
    yTitle: "Probability of reporting a difference (power)",
    x: "Tasks per group (this many old and this many new)",
    ctrl: "Context-removed control test", date: "Full evaluation compared by date", eighty: "80%",
    note: "set for illustration",
    read: "{q} of the old tasks are memorized, so the full evaluation's success rate rises from {p0} to {pOld}, {infl} points too high. The context-removed control test is expected to hit {cOld} on old tasks and {f} on new ones, {dC} points apart; with {n} tasks per group the Newcombe interval's lower end is above zero with probability {powC}. Comparing the full evaluation on old and new tasks, {infl} points apart, gives {powD} at the same size. For 80% power the control test needs {nC}, the comparison by date {nD}.",
    none: "No old task is memorized, so either comparison reports a difference only by chance, about 2.5% of the time (at most about 3% within the figure's ranges).",
    flat: "The control test hits memorized tasks no more often than its floor, so it cannot find the memorization; the full evaluation compared by date reports a difference with probability {powD} at {n} tasks per group and needs {nD} for 80%.",
    about: "about {v} tasks per group", over: "over 5,000 tasks per group",
    describe: "Set for illustration: {q} of the old tasks are memorized, inflating the full evaluation by {infl} points; the control test hits {r} on memorized tasks and {f} on others. With {n} tasks per group the control test reports a difference with probability {powC}, the full evaluation compared by date with probability {powD}; 80% power takes {nC} for the control test and {nD} for the comparison by date.",
  },
};

const params = {
  q: {
    kind: "range" as const, label: { en: "Share of old tasks memorized", zh: "旧任务中被记住的比例" },
    min: 0, max: 0.4, default: 0.1, step: 0.01, percent: true,
    marks: [{ value: 0.1, label: { en: "10%", zh: "10%" } }],
  },
  r: {
    kind: "range" as const, label: { en: "Control hit rate, memorized task", zh: "对照测试命中率：记住的任务" },
    min: 0, max: 1, default: 0.5, step: 0.05, percent: true,
  },
  f: {
    kind: "range" as const, label: { en: "Control hit rate, other tasks (floor)", zh: "对照测试命中率：其他任务（下限）" },
    min: 0, max: 0.5, default: 0.02, step: 0.01, percent: true,
    marks: [{ value: 0.02, label: { en: "2%", zh: "2%" } }, { value: 0.3, label: { en: "30%", zh: "30%" } }],
  },
  n: {
    kind: "range" as const, label: { en: "Tasks per group", zh: "每组任务数" }, min: NMIN, max: NMAX, default: 100, step: 10,
    marks: [{ value: 100, label: { en: "100", zh: "100" } }],
  },
};
type P = { q: number; r: number; f: number; n: number };

// log k! for the binomial terms, built once.
const LF: number[] = [0];
for (let k = 1; k <= NCAP + 1; k++) LF.push(LF[k - 1] + Math.log(k));
function logPmf(n: number, k: number, p: number): number {
  if (p <= 0) return k === 0 ? 0 : -Infinity;
  if (p >= 1) return k === n ? 0 : -Infinity;
  return LF[n] - LF[k] - LF[n - k] + k * Math.log(p) + (n - k) * Math.log1p(-p);
}
// The counts that carry nearly all the probability: eight standard deviations each side.
function span(n: number, p: number): [number, number] {
  const sd = Math.sqrt(n * p * (1 - p));
  return [Math.max(0, Math.floor(n * p - 8 * sd - 2)), Math.min(n, Math.ceil(n * p + 8 * sd + 2))];
}

// Probability that the Newcombe interval for p1 - p2 (n tasks in each group) lies above
// zero. For a fixed k1 the lower end falls as k2 grows, and the largest k2 that still
// clears zero grows with k1, so one pointer walks the second group once.
export function power(p1: number, p2: number, n: number): number {
  const [a1, b1] = span(n, p1), [a2, b2] = span(n, p2);
  const cum: number[] = [];
  let acc = 0;
  for (let k = a2; k <= b2; k++) { acc += Math.exp(logPmf(n, k, p2)); cum.push(acc); }
  const w2 = Array.from({ length: b2 - a2 + 1 }, (_, i) => { const k = a2 + i; const [lo, hi] = wilsonP(k / n, n); return { p: k / n, up: hi - k / n, lo }; });
  let s = 0, t = a2 - 1;
  for (let k1 = a1; k1 <= b1; k1++) {
    const pr = Math.exp(logPmf(n, k1, p1));
    const p = k1 / n, [l1] = wilsonP(p, n), d1 = p - l1;
    const clears = (k2: number) => { const v = w2[k2 - a2]; return p - v.p - Math.sqrt(d1 * d1 + v.up * v.up) > 0; };
    while (t + 1 <= b2 && clears(t + 1)) t++;
    if (t >= a2) s += pr * cum[t - a2];
  }
  return Math.min(1, s);
}

// The smallest n (to the nearest 10) with power of at least 80%, or Infinity past the cap.
function n80(p1: number, p2: number): number {
  if (p1 - p2 < 0.001) return Infinity;
  let hi = NMIN;
  while (hi <= NCAP && power(p1, p2, hi) < 0.8) hi *= 2;
  if (hi > NCAP) { if (power(p1, p2, NCAP) < 0.8) return Infinity; hi = NCAP; }
  let lo = Math.max(1, Math.floor(hi / 2));
  while (hi - lo > 5) { const m = Math.floor((lo + hi) / 2); if (power(p1, p2, m) >= 0.8) hi = m; else lo = m; }
  return Math.ceil(hi / 10) * 10;
}

export function model(p: P) {
  const q = p.q, r = p.r, f = p.f, n = Math.round(p.n);
  const cOld = q * r + (1 - q) * f;
  const pOld = P0 + q * (PM - P0);
  return {
    q, r, f, n, cOld, pOld,
    powC: power(cOld, f, n), powD: power(pOld, P0, n),
    nC: n80(cOld, f), nD: n80(pOld, P0),
  };
}

function vars(p: P, lang: Lang) {
  const o = model(p), L = labels[lang];
  const nn = (v: number) => (Number.isFinite(v) ? tpl(L.about, { v: v.toLocaleString("en-US") }) : L.over);
  return {
    q: pct(o.q, 0), r: pct(o.r, 0), f: pct(o.f, 0), n: o.n, p0: pct(P0, 0), pOld: pct(o.pOld, 1),
    infl: fixed((o.pOld - P0) * 100, 1), cOld: pct(o.cOld, 1), dC: fixed((o.cOld - o.f) * 100, 1),
    powC: pct(o.powC, 0), powD: pct(o.powD, 0), nC: nn(o.nC), nD: nn(o.nD),
  };
}

function readText(p: P, lang: Lang): string {
  const L = labels[lang], o = model(p), v = vars(p, lang);
  if (o.q < 0.005) return L.none;
  if (o.r <= o.f) return tpl(L.flat, v);
  return tpl(L.read, v);
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const o = model(p);
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "line", color: R.s1, label: L.ctrl, width: 2.4 },
    { kind: "line", color: R.s2, label: L.date, dash: "5 3" },
  ]);
  out.push(lg.svg);
  // The note that the numbers are constructed sits at the right of the axis title, or on
  // its own line above it when the two do not fit side by side.
  let y0 = 12 + lg.height + 6;
  if (measure(L.yTitle, TYPE.small) + measure(L.note, TYPE.small) + 24 > W - 8) {
    out.push(text(4, y0 + 10, L.note, { "font-size": TYPE.small, class: "fig-t-muted" }));
    y0 += 18;
  } else {
    out.push(text(W - 12, y0 + 10, L.note, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "end" }));
  }
  out.push(text(4, y0 + 10, L.yTitle, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const left = narrow ? 40 : 48, right = W - 12;
  const t1 = y0 + 24, h1 = narrow ? 150 : 180;
  const x = linear([0, NMAX], [left, right]);
  const yP = linear([0, 1], [t1 + h1, t1]);
  // Axes and grid first, then the reference line, the curves and the marks; text last.
  out.push(axis({ scale: yP, orient: "left", at: left, span: [left, right], ticks: [0, 0.25, 0.5, 0.75, 1], format: (v) => pct(v) }));
  const xTicks = narrow ? [0, 100, 200, 300, 400] : [0, 50, 100, 150, 200, 250, 300, 350, 400];
  out.push(axis({ scale: x, orient: "bottom", at: t1 + h1, span: [t1, t1 + h1], ticks: xTicks, format: (v) => String(v), title: L.x }));
  out.push(el("line", { x1: left, x2: right, y1: yP(0.8), y2: yP(0.8), stroke: C.ink3, "stroke-dasharray": "3 3" }));
  const ns: number[] = [];
  for (let m = NMIN; m <= NMAX; m += 10) ns.push(m);
  const pc = ns.map((m) => power(o.cOld, o.f, m));
  const pd = ns.map((m) => power(o.pOld, P0, m));
  const path = (ys: number[]) => ys.map((v, i) => `${i ? "L" : "M"}${x(ns[i]).toFixed(1)},${yP(v).toFixed(1)}`).join("");
  out.push(el("path", { d: path(pd), fill: "none", stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "5 3", "stroke-linejoin": "round" }));
  out.push(el("path", { d: path(pc), fill: "none", stroke: R.s1, "stroke-width": 2.4, "stroke-linejoin": "round" }));
  const nx = x(o.n);
  out.push(el("line", { x1: nx, x2: nx, y1: t1, y2: t1 + h1, stroke: R.mark, "stroke-width": 1 }));
  out.push(el("circle", { cx: nx, cy: yP(o.powD), r: 3.6, fill: R.s2, stroke: C.paper, "stroke-width": 1.4 }));
  out.push(el("circle", { cx: nx, cy: yP(o.powC), r: 3.6, fill: R.s1, stroke: C.paper, "stroke-width": 1.4 }));
  // The 80% label sits just above its line (under it runs the 75% grid line), at the right
  // end, else the left end, else the first place in between that no curve, marker or grid
  // line crosses.
  const lw = 26, yl = yP(0.8);
  const curveAt = (px: number) => {
    const m = x.invert(px);
    const i = Math.max(0, Math.min(ns.length - 1, Math.round((m - NMIN) / 10)));
    return [yP(pc[i]), yP(pd[i])];
  };
  const free = (x0: number) => {
    for (let px = x0 - 2; px <= x0 + lw + 2; px += 2) if (curveAt(px).some((yy) => yy >= yl - 16 && yy <= yl + 1)) return false;
    // Nor may the marker at the reader's n or a vertical grid line run through it.
    return [nx, ...xTicks.map((v) => x(v))].every((gx) => gx < x0 - 3 || gx > x0 + lw + 3);
  };
  let lx = right - lw - 4;
  if (!free(lx)) lx = left + 6;
  if (!free(lx)) {
    for (let c = left + 6; c <= right - lw - 4; c += 6) if (free(c)) { lx = c; break; }
  }
  out.push(text(lx, yl - 4, L.eighty, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  const ro = readoutNum(readText(p, lang), W, t1 + h1 + 50);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c33-control",
  title: { en: "Finding memorized tasks: the control test and comparison by date", zh: "查出记住的任务：对照测试与按日期比较" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    floor: (p) => ({ ...p, f: 0.3 }),
    more: (p) => ({ ...p, q: 0.2, r: 0.6 }),
  },
});
