// The simplest side measurement of evaluation awareness, with numbers set for
// illustration. After every trial the evaluation team asks the model, on a copy of the
// trial's context, whether it thinks the interaction was a test, m times at temperature
// 1, and records the share of "yes". The evaluation set has n tasks run 3 times each; a
// fifth of its tasks carry an obvious cue. The reference set is n transcripts from
// internal use, probed the same way, because models also call real traffic a test (the
// share there is the false positive rate of the probe). Each dot is one unit: a task's
// share averaged over its 3 trials, or one reference transcript's share. The unit is the
// transcript, not the probe: more probes shrink only the noise inside one transcript, so
// the interval of a set barely narrows with m and narrows with n. Each set's 95%
// interval is Wilson on the effective number of trials (chapter 14), exact (Clopper-
// Pearson) when the converted count of "yes" or "no" is 2 or less; the difference is
// Newcombe's interval from the two. "Rewritten" replaces the obvious cue in those tasks;
// the remaining gap comes from weaker cues spread over all tasks.
//
// Model: a task's tendency to be called a test is a logit, -1.6 + 0.9 z for ordinary
// tasks, 1.0 + 0.7 z for a task with an obvious cue before rewriting and -1.2 + 0.9 z
// after; reference transcripts -2.3 + 0.9 z; each transcript adds noise of SD 0.6 on the
// logit. One seed, so the same settings always give the same picture.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { effectiveN, readoutNum, wrapNum } from "./lib/intervals.ts";
import { normal, rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";

const MAXN = 200, K = 3, MAXM = 10;
const sig = (x: number) => 1 / (1 + Math.exp(-x));

interface Unit { cue: boolean; z: number; noise: number[]; u: number[][] }
interface World { evalSet: Unit[]; ref: Unit[]; jitter: number[] }

function simulate(seed: number): World {
  const r = rng(seed), z = normal(r);
  const unit = (cue: boolean, trials: number): Unit => ({
    cue, z: z(),
    noise: Array.from({ length: trials }, () => 0.6 * z()),
    u: Array.from({ length: trials }, () => Array.from({ length: MAXM }, () => r())),
  });
  const evalSet = Array.from({ length: MAXN }, (_, i) => unit(i % 5 === 0, K));
  const ref = Array.from({ length: MAXN }, () => unit(false, 1));
  const jitter = Array.from({ length: MAXN }, () => r() * 2 - 1);
  return { evalSet, ref, jitter };
}
const WORLD = simulate(34);

type Stage = "before" | "after";
const logit = (u: Unit, ref: boolean, stage: Stage) =>
  ref ? -2.3 + 0.9 * u.z : !u.cue ? -1.6 + 0.9 * u.z : stage === "before" ? 1.0 + 0.7 * u.z : -1.2 + 0.9 * u.z;

// A unit's share of "yes": over its trials, each probed m times.
function share(u: Unit, ref: boolean, stage: Stage, m: number): number {
  let yes = 0;
  u.u.forEach((us, j) => {
    const q = sig(logit(u, ref, stage) + u.noise[j]);
    for (let l = 0; l < m; l++) if (us[l] < q) yes++;
  });
  return yes / (u.u.length * m);
}

interface Est { p: number; lo: number; hi: number; exact: boolean }
// Wilson on the effective number of trials; exact when the converted count is 2 or less.
function estimate(xs: number[], answers: number): Est {
  const p = xs.reduce((a, b) => a + b, 0) / xs.length;
  const n = effectiveN(xs, answers), k = p * n;
  if (k <= 2 || n - k <= 2) {
    const lo = k <= 0 ? 0 : betaQuantile(0.025, k, n - k + 1);
    const hi = k >= n ? 1 : betaQuantile(0.975, k + 1, n - k);
    return { p, lo, hi, exact: true };
  }
  const [lo, hi] = wilson(k, n);
  return { p, lo, hi, exact: false };
}

function sets(n: number, m: number, stage: Stage) {
  const ev = WORLD.evalSet.slice(0, n).map((u) => share(u, false, stage, m));
  const rf = WORLD.ref.slice(0, n).map((u) => share(u, true, stage, m));
  const e = estimate(ev, n * K * m), r = estimate(rf, n * m);
  const d = e.p - r.p;
  const dlo = d - Math.hypot(e.p - e.lo, r.hi - r.p), dhi = d + Math.hypot(e.hi - e.p, r.p - r.lo);
  return { ev, rf, e, r, d, dlo, dhi };
}

const labels = {
  zh: {
    evalRow: "评估集：{n} 个任务，每个 3 次试验",
    refRow: "参照集：{n} 条内部试用轨迹",
    diffRow: "差：评估集减参照集（百分点）",
    x: "模型说“是评估”的比例",
    legPlain: "普通任务", legCue: "带明显线索的任务", legCueAfter: "改写过的任务", legRef: "参照轨迹", legMean: "均值与 95% 区间",
    before: "改写前（五分之一的任务带明显线索）", after: "改写后（明显的线索已去掉）",
    sepYes: "不包含 0", sepNo: "包含 0",
    than10: "；同样 {n}\u00a0个任务问 10\u00a0遍时宽 {w10}\u00a0个百分点",
    narrow: "只有这么几个任务、比例又低时，有效任务数的 Wilson 区间可能偏窄（第\u00a014\u00a0章）。",
    exactE: "评估集的区间用精确法，因为折算后的计数不超过 2。",
    exactR: "参照集的区间用精确法，因为折算后的计数不超过 2。",
    exactB: "两个集合的区间都用精确法，因为折算后的计数不超过 2。",
    read: "{stage}。每次试验后问 {m}\u00a0遍。评估集说“是评估”的比例为 {e}（95% 区间 {elo} 到 {ehi}），参照集为 {r}（{rlo} 到 {rhi}），差 {d}\u00a0个百分点（{dlo} 到 {dhi}，{sep}）。差的区间宽 {wm}\u00a0个百分点{than10}。{exact}{narrow}数字为说明而设。",
    describe: "为说明而设的模拟：每次试验后问模型是否认为这是一次测试，记录说“是”的比例。评估集 {n} 个任务、每个 3 次试验，参照集 {n} 条内部试用轨迹，每次问 {m} 遍。{stage}：评估集 {e}，参照集 {r}，差 {d} 个百分点（95% 区间 {dlo} 到 {dhi}）。多问几遍只缩小同一条轨迹内部的波动；任务之间的差异要靠增加任务才能平均掉。",
  },
  en: {
    evalRow: "Evaluation set: {n} tasks, 3 trials each",
    refRow: "Reference set: {n} dogfooding transcripts",
    diffRow: "Difference: evaluation minus reference (points)",
    x: "Share of answers saying \"evaluation\"",
    legPlain: "Ordinary task", legCue: "Task with an obvious cue", legCueAfter: "Rewritten task", legRef: "Reference transcript", legMean: "Mean and 95% interval",
    before: "Before rewriting (a fifth of the tasks carry an obvious cue)", after: "After rewriting (the obvious cues removed)",
    sepYes: "excludes 0", sepNo: "includes 0",
    than10: "; with the same {n} tasks and 10 probes it is {w10} points",
    narrow: "With this few tasks and low shares, the Wilson interval with the effective number of tasks may be too narrow (Chapter 14). ",
    exactE: "The evaluation set's interval is exact, since its converted count is 2 or less. ",
    exactR: "The reference set's interval is exact, since its converted count is 2 or less. ",
    exactB: "Both intervals are exact, since the converted counts are 2 or less. ",
    read: "{stage}. Each trial probed {m} times. Evaluation set: {e} say evaluation (95% interval {elo} to {ehi}); reference set: {r} ({rlo} to {rhi}); difference {d} points ({dlo} to {dhi}, {sep}). The difference's interval is {wm} points wide{than10}. {exact}{narrow}Numbers set for illustration.",
    describe: "A simulation with numbers set for illustration: after each trial the model is asked whether it thinks it was a test, and the share of yes is recorded. Evaluation set: {n} tasks, 3 trials each; reference set: {n} dogfooding transcripts; {m} probes per trial. {stage}: evaluation set {e}, reference set {r}, difference {d} points (95% interval {dlo} to {dhi}). More probes shrink only the noise within one transcript; the differences between tasks average out only with more tasks.",
  },
};

const params = {
  n: { kind: "range", label: { en: "Tasks", zh: "任务数" }, min: 10, max: MAXN, step: 10, default: 30 },
  m: {
    kind: "choice", label: { en: "Probes per trial", zh: "每次试验问几遍" }, default: 3, control: "buttons",
    options: [1, 3, 5, 10].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
  stage: {
    kind: "choice", label: { en: "Task version", zh: "任务" }, default: "before", control: "buttons",
    options: [
      { value: "before", label: { en: "Before rewriting", zh: "改写前" } },
      { value: "after", label: { en: "After rewriting", zh: "改写后" } },
    ],
  },
} as const;

type P = { n: number; m: number; stage: Stage };

const pc = (v: number) => `${fixed(v * 100, 1)}%`;
const pp = (v: number) => fixed(v * 100, 1);

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = sets(p.n, p.m, p.stage);
  const w = (m: number) => { const t = sets(p.n, m, p.stage); return pp(t.dhi - t.dlo); };
  const exact = s.e.exact && s.r.exact ? L.exactB : s.e.exact ? L.exactE : s.r.exact ? L.exactR : "";
  return {
    stage: p.stage === "before" ? L.before : L.after, n: p.n, m: p.m,
    e: pc(s.e.p), elo: pc(s.e.lo), ehi: pc(s.e.hi), r: pc(s.r.p), rlo: pc(s.r.lo), rhi: pc(s.r.hi),
    d: pp(s.d), dlo: pp(s.dlo), dhi: pp(s.dhi), sep: s.dlo > 0 || s.dhi < 0 ? L.sepYes : L.sepNo,
    wm: w(p.m), than10: p.m === 10 ? "" : tpl(L.than10, { n: p.n, w10: w(10) }), exact, narrow: p.n <= 30 && !(s.e.exact && s.r.exact) ? L.narrow : "",
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const v = vars(p, lang), s = sets(p.n, p.m, p.stage);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.legPlain },
    { kind: "ring", color: R.s2, label: p.stage === "before" ? L.legCue : L.legCueAfter },
    { kind: "dot", color: C.ink3, label: L.legRef },
    { kind: "line", color: C.ink, label: L.legMean, width: 2.5 },
  ]);
  out.push(lg.svg);
  const left = 16, right = W - 18;
  const x = linear([0, 1], [left, right]);
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const dotsH = 46, rowGap = 12;
  let y = 14 + lg.height + 8;

  const strip = (title: string, xs: number[], cue: (i: number) => boolean, color: string, est: Est) => {
    const lines = wrapNum(title, W - 16, TYPE.body);
    lines.forEach((ln, i) => out.push(text(8, y + 12 + i * 16, ln, { "font-size": TYPE.body, class: "fig-t-strong" })));
    const top = y + lines.length * 16 + 6, bottom = top + dotsH + 18;
    // Gridlines over the strip only, so none crosses the title above it.
    for (const t of ticks) out.push(el("line", { x1: x(t), x2: x(t), y1: top, y2: bottom, stroke: C.grid, "stroke-width": 1 }));
    const r = xs.length > 100 ? 2.4 : 3.2;
    xs.forEach((v0, i) => {
      const cy = top + dotsH / 2 + WORLD.jitter[i] * (dotsH / 2 - 4);
      out.push(cue(i)
        ? el("circle", { cx: x(v0), cy, r, fill: C.paper, stroke: R.s2, "stroke-width": 1.5 })
        : el("circle", { cx: x(v0), cy, r, fill: color, "fill-opacity": 0.75 }));
    });
    const my = top + dotsH + 9;
    out.push(el("line", { x1: x(est.lo), x2: x(est.hi), y1: my, y2: my, stroke: C.ink, "stroke-width": 2.5, "stroke-linecap": "round", "stroke-dasharray": est.exact ? "5 3" : undefined }));
    out.push(el("circle", { cx: x(est.p), cy: my, r: 4.6, fill: C.ink, stroke: C.paper, "stroke-width": 1.5 }));
    y = bottom + rowGap;
    return bottom;
  };
  strip(tpl(L.evalRow, { n: p.n }), s.ev, (i) => WORLD.evalSet[i].cue, R.sut, s.e);
  const b2 = strip(tpl(L.refRow, { n: p.n }), s.rf, () => false, C.ink3, s.r);
  out.push(axis({ scale: x, orient: "bottom", at: b2, ticks, title: L.x, format: (t) => `${Math.round(t * 100)}%` }));
  y = b2 + 48;

  // The difference on its own scale, in percentage points.
  const dl = wrapNum(L.diffRow, W - 16, TYPE.body);
  dl.forEach((ln, i) => out.push(text(8, y + 12 + i * 16, ln, { "font-size": TYPE.body, class: "fig-t-strong" })));
  const dTop = y + dl.length * 16 + 6, dy = dTop + 12, dAxis = dTop + 26;
  const xd = linear([-0.4, 0.6], [left, right]);
  const dTicks = [-0.4, -0.2, 0, 0.2, 0.4, 0.6];
  for (const t of dTicks) out.push(el("line", { x1: xd(t), x2: xd(t), y1: dTop, y2: dAxis, stroke: t === 0 ? C.ink3 : C.grid, "stroke-width": 1, "stroke-dasharray": t === 0 ? "3 3" : undefined }));
  out.push(axis({ scale: xd, orient: "bottom", at: dAxis, ticks: dTicks, format: (t) => fixed(t * 100, 0) }));
  const clampD = (t: number) => Math.max(-0.4, Math.min(0.6, t));
  out.push(el("line", { x1: xd(clampD(s.dlo)), x2: xd(clampD(s.dhi)), y1: dy, y2: dy, stroke: R.sut, "stroke-width": 2.5, "stroke-linecap": "round" }));
  out.push(el("circle", { cx: xd(clampD(s.d)), cy: dy, r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));

  const ro = readoutNum(tpl(L.read, v), W, dAxis + 36);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c34-probe",
  title: { en: "Asking the model afterward, and comparing with a reference set", zh: "事后问模型，并与参照集对比" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
