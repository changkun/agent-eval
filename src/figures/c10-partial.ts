// Partial credit, and what it rewards. The robot project's task “clear the table” has
// six goal conditions; two of them (the cloth is in its place, the dishwasher door is
// closed) already hold when the trial starts, because the task only moves the cloth
// and opens the door for a while. Three constructed policies, 60 independent trials
// each:
//   A  finishes the whole task in 24 of 60 trials; in the others it gets stuck at the
//      plate, the hardest grasp, and the trial runs out of time partway.
//   B  never manages the plate and skips it; everything else it does in every trial
//      (forgetting to wipe the table in 12), so it never finishes the task.
//   no-op  does nothing.
// A trial's score is w × (finished the whole task) + (1 − w) × (share of goal
// conditions that hold at the end). w = 0 is a ranking by partial credit alone, as
// BEHAVIOR's challenge ranks; w = 0.5 is TheAgentCompany's mix. The toggle counts only
// the four conditions that do not hold at the start. The upper panel is each policy's
// mean score at every w; the lower panel the 60 trials at the chosen w, one needle per
// score as tall as the share of trials that got it, with the mean
// and a 95% bootstrap interval (20,000 resamples of the 60 trials). The readout gives
// B's mean minus A's with a bootstrap interval in whole points: the trial scores take
// few distinct values, so the bootstrap distribution of the difference moves in jumps,
// and at w = 0 its 97.5% point sits at one (18.6 or 18.9 points even at 200,000
// resamples, depending on the seed; the seed here gives the value most seeds give). The
// readout also gives the crossing, found by checking
// every value the slider can take; the exact crossing is w = 0.1083 / 0.5083 = 0.213.
// The names of the two published scores sit above the plot, where no line runs. All
// trials are the book's constructed example.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { bootstrapMean, quantile, rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, textBox } from "./lib/charts.ts";

// Goal conditions: plate in the dishwasher, cup in the dishwasher, leftovers in the
// bin, table clean, cloth in its place, dishwasher door closed. The last two hold at
// the start.
const AT_START = [false, false, false, false, true, true];
type Mask = [number, number, number, number, number, number];
const rep = (m: Mask, k: number): Mask[] => Array.from({ length: k }, () => m);
const POLICIES: Mask[][] = [
  [
    ...rep([1, 1, 1, 1, 1, 1], 24), // the whole task
    ...rep([0, 1, 0, 0, 1, 0], 18), // stuck at the plate with the door open
    ...rep([0, 1, 1, 0, 1, 1], 9), // dropped the plate, went on, out of time before wiping
    ...rep([1, 1, 1, 1, 0, 1], 6), // all but putting the cloth back
    ...rep([0, 0, 0, 0, 1, 0], 3), // stuck at the cup with the door open
  ],
  [
    ...rep([0, 1, 1, 1, 1, 1], 48), // everything but the plate
    ...rep([0, 1, 1, 0, 1, 1], 12), // and forgot to wipe
  ],
  rep([0, 0, 0, 0, 1, 1], 60), // nothing
];
const STEP = 0.05;
const B = 20_000;

function scores(w: number, fresh: boolean): number[][] {
  return POLICIES.map((ts) => ts.map((m) => {
    const idx = m.map((_, i) => i).filter((i) => !fresh || !AT_START[i]);
    const share = idx.reduce((a, i) => a + m[i], 0) / idx.length;
    const full = m.every((v) => v === 1) ? 1 : 0;
    return w * full + (1 - w) * share;
  }));
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

// The largest slider value at which B's mean is above A's, or -1 if there is none.
function crossing(fresh: boolean): number {
  let last = -1;
  for (let k = 0; k <= Math.round(1 / STEP); k++) {
    const w = Number((k * STEP).toFixed(2));
    const [a, b] = scores(w, fresh).map(mean);
    if (b > a + 1e-12) last = w;
  }
  return last;
}

const labels = {
  zh: {
    names: "A：做得完|B：从不碰盘子|空操作",
    x: "试验得分", y: "平均得分", wAxis: "完整完成的权重 w",
    behavior: "BEHAVIOR", tac: "TheAgentCompany",
    lgA: "A：60 次里 24 次完整完成", lgB: "B：从不完成", lgN: "空操作",
    readBase: "w = {w}，{basis}：A 平均 {a}（区间 {alo} 到 {ahi}），B 平均 {b}（{blo} 到 {bhi}），空操作 {n}；B 减 A 为 {d} 个百分点（区间 {dlo} 到 {dhi}）。",
    cross: "w 不超过 {x} 时，从不完成任务的 B 平均得分高于 A。",
    noCross: "w 取任何值，A 的平均得分都高于 B。",
    basis6: "按全部 6 个目标条件", basis4: "只按开始时不成立的 4 个目标条件",
    describe: "构造的例子：收拾餐桌有 6 个目标条件，其中 2 个开始时就成立。完整完成的权重 w = {w} 时，A 平均 {a}，B 平均 {b}，空操作 {n}。{tail}",
  },
  en: {
    names: "A: finishes|B: never the plate|No-op",
    x: "Trial score", y: "Mean score", wAxis: "Weight on finishing, w",
    behavior: "BEHAVIOR", tac: "TheAgentCompany",
    lgA: "A: finishes 24 of 60", lgB: "B: never finishes", lgN: "No-op",
    readBase: "w = {w}, {basis}: A averages {a} (interval {alo} to {ahi}), B {b} ({blo} to {bhi}), the no-op {n}; B minus A is {d} points (interval {dlo} to {dhi}).",
    cross: "With w at or below {x}, B, which never finishes the task, has a higher mean score than A.",
    noCross: "For every w, A has a higher mean score than B.",
    basis6: "all 6 goal conditions", basis4: "only the 4 goal conditions that do not hold at the start",
    describe: "A constructed example: clearing the table has 6 goal conditions, 2 of which hold at the start. With weight w = {w} on finishing, A averages {a}, B {b}, the no-op {n}. {tail}",
  },
};

const params = {
  w: {
    kind: "range", label: { en: "Weight on finishing the whole task, w", zh: "完整完成的权重 w" }, min: 0, max: 1, default: 0, step: STEP,
    marks: [
      { value: 0, label: { en: "BEHAVIOR", zh: "BEHAVIOR" } },
      { value: 0.5, label: { en: "TheAgentCompany", zh: "TheAgentCompany" } },
    ],
  },
  fresh: { kind: "toggle", label: { en: "Count only conditions that do not hold at the start", zh: "只计开始时不成立的目标条件" }, default: false },
} as const;

type P = { w: number; fresh: boolean };

const p0 = (v: number) => pct(v);

// 95% bootstrap intervals of each mean, and of B's mean minus A's (the two resampled
// independently), from seeded generators; kept per state, since 20,000 resamples are
// too many to redo on every render.
const memo = new Map<string, { ci: [number, number][]; dd: [number, number] }>();
function boot(p: P) {
  const key = `${p.w.toFixed(2)}|${p.fresh}`;
  if (!memo.has(key)) {
    const r = rng(1007);
    const ci = scores(p.w, p.fresh).map((xs) => bootstrapMean(r, xs, B));
    const r2 = rng(1014);
    const [a, b] = scores(p.w, p.fresh);
    const ds: number[] = [];
    const draw = (xs: number[]) => { let t = 0; for (let i = 0; i < xs.length; i++) t += xs[Math.floor(r2() * xs.length)]; return t / xs.length; };
    for (let k = 0; k < B; k++) ds.push(draw(b) - draw(a));
    memo.set(key, { ci, dd: [quantile(ds, 0.025), quantile(ds, 0.975)] });
  }
  return memo.get(key)!;
}
const intervals = (p: P) => boot(p).ci;
const diff = (p: P) => boot(p).dd;

function vars(p: P, lang: Lang): Record<string, string> {
  const L = labels[lang];
  const sc = scores(p.w, p.fresh);
  const ci = intervals(p);
  const dd = diff(p);
  const x = crossing(p.fresh);
  const pts = (v: number) => (v * 100).toFixed(1).replace("-", "−");
  const whole = (v: number) => (v * 100).toFixed(0).replace("-", "−");
  return {
    d: pts(mean(sc[1]) - mean(sc[0])), dlo: whole(dd[0]), dhi: whole(dd[1]),
    w: p.w.toFixed(2), basis: p.fresh ? L.basis4 : L.basis6,
    a: p0(mean(sc[0])), alo: p0(ci[0][0]), ahi: p0(ci[0][1]),
    b: p0(mean(sc[1])), blo: p0(ci[1][0]), bhi: p0(ci[1][1]),
    n: p0(mean(sc[2])),
    tail: x < 0 ? L.noCross : tpl(L.cross, { x: x.toFixed(2) }),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const names = L.names.split("|");
  const colors = [R.s1, R.s2, C.ink3];
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: R.s1, label: L.lgA, width: 2.4 },
    { kind: "line", color: R.s2, label: L.lgB, width: 2.4 },
    { kind: "dash", color: C.ink3, label: L.lgN },
  ]);
  out.push(lg.svg);
  // Upper panel: mean score against w. A line of room above it holds the names of the
  // two published scores.
  const top = 14 + lg.height + 8 + 18, H = narrow ? 130 : 150;
  const ys = linear([0, 1], [top + H, top]);
  const left = titledLeft({ scale: ys, count: 4, format: (v) => pct(v) }, narrow ? 40 : 52);
  const right = W - 12;
  const xs = linear([0, 1], [left, right]);
  out.push(axis({ scale: ys, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: (v) => pct(v) }));
  out.push(axis({ scale: xs, orient: "bottom", at: top + H, span: [top, top + H], title: L.wAxis, count: narrow ? 4 : 5, format: (v) => v.toFixed(1) }));
  const ws = Array.from({ length: Math.round(1 / STEP) + 1 }, (_, k) => Number((k * STEP).toFixed(2)));
  const means = ws.map((w) => scores(w, p.fresh).map(mean));
  for (const [i, c] of colors.entries()) {
    out.push(el("path", { d: linePath(ws.map((w, k) => [xs(w), ys(means[k][i])])), fill: "none", stroke: c, "stroke-width": 2.2, "stroke-dasharray": i === 2 ? "5 3" : undefined }));
  }
  const x = crossing(p.fresh);
  if (x >= 0) {
    out.push(el("rect", { x: xs(0), y: top, width: xs(x) - xs(0), height: H, fill: R.s2, opacity: 0.08 }));
  }
  // Where two published scores sit on this axis: a tick on the plot's top edge, the name
  // above it, clear of every line.
  for (const [v, lab] of [[0, L.behavior], [0.5, L.tac]] as const) {
    out.push(el("line", { x1: xs(v), x2: xs(v), y1: top - 4, y2: top + 6, stroke: C.ink3, "stroke-width": 1.4 }));
    out.push(text(xs(v) + (v === 0 ? 0 : -4), top - 8, lab, { "font-size": TYPE.small, "text-anchor": v === 0 ? "start" : "middle", class: "fig-t-muted" }));
  }
  out.push(el("line", { x1: xs(p.w), x2: xs(p.w), y1: top, y2: top + H, stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "3 3" }));
  const cur = scores(p.w, p.fresh).map(mean);
  cur.forEach((m, i) => out.push(el("circle", { cx: xs(p.w), cy: ys(m), r: 4.4, fill: colors[i], stroke: C.paper, "stroke-width": 1.4 })));
  // Lower panel: the 60 trials of each policy at the chosen w, as needles by score.
  const v = vars(p, lang);
  const ci = intervals(p);
  const sc = scores(p.w, p.fresh);
  // Own row layout: on a phone the name takes a line of its own above the needles, so
  // a tall needle never runs into it; on a wide column it sits in a left gutter.
  const rowH = narrow ? 76 : 62, top0 = top + H + 58;
  const left2 = narrow ? 14 : 150, right2 = W - 18;
  const xb = linear([0, 1], [left2, right2]);
  const bottom0 = top0 + 3 * rowH;
  // On a phone the names stand above the needles, where the gridlines run: the lines
  // stop short of them.
  const nameBoxes = narrow ? names.map((nm, i) => textBox(left2, top0 + i * rowH + 13, nm)) : [];
  out.push(...axisGrid(xb, "bottom", [top0, bottom0 + 4], { count: narrow ? 4 : 5 }, nameBoxes));
  out.push(axis({ scale: xb, orient: "bottom", at: bottom0 + 4, span: [top0, bottom0 + 4], grid: false, title: L.x, count: narrow ? 4 : 5, format: (t) => pct(t) }));
  sc.forEach((xsr, i) => {
    const rowTop = top0 + i * rowH, base = rowTop + rowH - 18;
    const cls = i < 2 ? "fig-t-strong" : "fig-t-muted";
    out.push(narrow
      ? text(left2, rowTop + 13, names[i], { "font-size": TYPE.small, class: cls })
      : text(left2 - 12, base + 4, names[i], { "font-size": TYPE.body, "text-anchor": "end", class: cls }));
    const groups = new Map<string, number>();
    for (const s of xsr) groups.set(s.toFixed(6), (groups.get(s.toFixed(6)) ?? 0) + 1);
    // One needle per distinct score, as tall as the share of trials that got it.
    const hMax = base - rowTop - (narrow ? 24 : 8);
    for (const [key, cnt] of groups) {
      const cx = xb(Number(key)), top2 = base - Math.max(3, (cnt / xsr.length) * hMax);
      out.push(el("line", { x1: cx, x2: cx, y1: base, y2: top2, stroke: colors[i], "stroke-width": 2.4, opacity: 0.85 }));
      out.push(el("circle", { cx, cy: top2, r: 2.6, fill: colors[i] }));
    }
    out.push(el("line", { x1: left2, x2: right2, y1: base, y2: base, stroke: C.rule, "stroke-width": 1 }));
    if (i < 2) {
      const [lo, hi] = ci[i];
      out.push(el("line", { x1: xb(lo), x2: xb(hi), y1: base + 8, y2: base + 8, stroke: colors[i], "stroke-width": 2, "stroke-linecap": "round" }));
    }
    const m = mean(xsr);
    out.push(el("line", { x1: xb(m), x2: xb(m), y1: base + 2, y2: base + 14, stroke: colors[i], "stroke-width": 2.6 }));
  });
  const ro = readout(tpl(L.readBase, v) + " " + v.tail, W, bottom0 + 4 + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c10-partial",
  title: { en: "What partial credit rewards", zh: "部分得分奖励了什么" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    tac: (p) => ({ ...p, w: 0.5 }),
    fresh: (p) => ({ ...p, fresh: true }),
    full: (p) => ({ ...p, w: 1 }),
  },
});

export { crossing, scores };
