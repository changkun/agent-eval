// A time limit and a memory limit are part of what is measured. Sixty trials (20 tasks
// × 3, the scale of the chapter's exercise) are drawn once from a constructed model and
// stay fixed while the reader moves the limits. Each trial has the minutes it would
// need, the peak memory it would reach, and whether it would succeed with no limits.
// Each trial takes a heavy approach (installing large dependencies, running memory-hungry
// test suites) with probability 0.2, which with this seed gives 10 of the 60: their
// memory is higher, they take longer, and they succeed somewhat more often. Failing trials run longer than successful ones, because
// an agent that is stuck keeps trying. Under the limits, a trial whose peak memory
// exceeds the memory limit is killed (the peak comes early, while installing), and a
// trial that needs more minutes than the time limit is cut off; either way it does not
// succeed. All numbers of the model are the book's own illustration.
//
// Upper panel: each trial at (minutes, peak memory); the shaded region is beyond a
// limit. Lower panel, on the same horizontal axis: the measured success rate as the
// time limit moves over every whole minute, at the current memory limit, counted two
// ways (trials ended by a limit as failures, or the success rate among the trials the
// limits did not cut), with the no-limit rate as a dotted line and the reader's time
// limit marked. The second count is drawn, marked and read out only while at least
// MIN_KEPT trials remain uncut.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, labelWidth, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readoutNum } from "./lib/intervals.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { normal, rng } from "./lib/sim.ts";
import { axisGrid, clearOf, textBox, type Obstacles, type Spot } from "./lib/charts.ts";

const N = 60;
const TMAX = 90; // minutes on the axis
const MMAX = 8; // GB on the axis
const MIN_KEPT = 10; // fewest uncut trials for which the second count is shown

interface Trial { min: number; gb: number; ok: boolean; heavy: boolean }

// Drawn once: the trials do not change with the limits.
const TRIALS: Trial[] = (() => {
  const r = rng(11), z = normal(r);
  const out: Trial[] = [];
  for (let i = 0; i < N; i++) {
    const heavy = r() < 0.2;
    const ok = r() < (heavy ? 0.65 : 0.5);
    let min = Math.exp(Math.log(ok ? 11 : 16) + (ok ? 0.5 : 0.55) * z()) * (heavy ? 1.3 : 1);
    let gb = Math.exp(Math.log(heavy ? 2.6 : 0.8) + (heavy ? 0.3 : 0.4) * z());
    min = Math.min(TMAX - 1, Math.max(1.5, min));
    gb = Math.min(MMAX - 0.1, Math.max(0.15, gb));
    out.push({ min, gb, ok, heavy });
  }
  return out;
})();

type End = "ok" | "fail" | "oom" | "timeout";
function end(t: Trial, T: number, M: number): End {
  if (t.gb > M) return "oom";
  if (t.min > T) return "timeout";
  return t.ok ? "ok" : "fail";
}

function count(T: number, M: number) {
  let ok = 0, fail = 0, oom = 0, to = 0, oomOk = 0, toOk = 0;
  for (const t of TRIALS) {
    const e = end(t, T, M);
    if (e === "ok") ok++;
    else if (e === "fail") fail++;
    else if (e === "oom") { oom++; if (t.ok) oomOk++; }
    else { to++; if (t.ok) toOk++; }
  }
  const free = TRIALS.filter((t) => t.ok).length;
  return { ok, fail, oom, to, oomOk, toOk, free, asFail: ok / N, excl: ok + fail >= MIN_KEPT ? ok / (ok + fail) : null, unlimited: free / N };
}

const labels = {
  zh: {
    y: "峰值内存（GB）", x: "试验需要的时间（分钟）", x2: "时间限额（分钟）", y2: "测得的成功率",
    tl: "时间限额 {t} 分钟", ml: "内存上限 {m} GB",
    okL: "限额内成功", failL: "限额内失败", cutL: "被限额截断（实心：本来会成功）",
    asFail: "截断记为失败", excl: "未被截断的试验中的成功率", free: "没有限额", kept: "未被截断的试验中 {r}", few: "未被截断的试验只剩 {k} 次，不计算",
    read: "时间限额 {t} 分钟、内存上限 {m} GB：60 次试验中成功 {ok} 次，失败 {fail} 次；超时 {to} 次，其中 {toOk} 次本来会成功；内存超限被杀 {oom} 次，其中 {oomOk} 次本来会成功。成功率：截断记为失败时 {a}；{b}；没有限额时 {u}。这些试验是为说明而构造的。",
    describe: "60 次构造的试验，时间限额 {t} 分钟、内存上限 {m} GB。超时 {to} 次，内存超限 {oom} 次；截断记为失败时成功率 {a}，{b}，没有限额时 {u}。",
  },
  en: {
    y: "Peak memory (GB)", x: "Minutes the trial needs", x2: "Time limit (min)", y2: "Measured success rate",
    tl: "time limit {t} min", ml: "memory limit {m} GB",
    okL: "succeeded within limits", failL: "failed within limits", cutL: "cut off by a limit (filled: would have succeeded)",
    asFail: "cut-off trials as failures", excl: "success among uncut trials", free: "no limits", kept: "{r} among the uncut trials", few: "only {k} uncut trials, not computed",
    read: "Time limit {t} min, memory limit {m} GB: of 60 trials {ok} succeed and {fail} fail; {to} time out, {toOk} of which would have succeeded; {oom} are killed for memory, {oomOk} of which would have succeeded. Success rate: {a} with cut-off trials as failures; {b}; {u} with no limits. The trials are constructed for illustration.",
    describe: "60 constructed trials under a time limit of {t} min and a memory limit of {m} GB. {to} time out and {oom} exceed memory; the success rate is {a} with cut-off trials as failures, {b}, {u} with no limits.",
  },
};

const params = {
  t: { kind: "range", label: { en: "Time limit (minutes)", zh: "时间限额（分钟）" }, min: 5, max: 90, default: 30, step: 1 },
  m: { kind: "range", label: { en: "Memory limit (GB)", zh: "内存上限（GB）" }, min: 0.5, max: 8, default: 3, step: 0.25 },
} as const;

type P = { t: number; m: number };

function vars(p: P, lang: Lang) {
  const c = count(p.t, p.m);
  return { t: p.t, m: p.m, ok: c.ok, fail: c.fail, to: c.to, toOk: c.toOk, oom: c.oom, oomOk: c.oomOk, a: pct(c.asFail), b: c.excl === null ? tpl(labels[lang].few, { k: c.ok + c.fail }) : tpl(labels[lang].kept, { r: pct(c.excl) }), u: pct(c.unlimited) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.okL },
    { kind: "ring", color: C.ink3, label: L.failL },
    { kind: "dot", color: R.warn, label: L.cutL },
  ]);
  out.push(lg.svg);
  // One left margin for both panels, wide enough for the lower panel's percent ticks.
  const left = titledLeft({ scale: linear([0, 1], [narrow ? 120 : 140, 0]), count: 4, format: (v) => pct(v) }, narrow ? 44 : 56), right = W - 12;
  const top = 14 + lg.height + 8, h1 = narrow ? 180 : 210;
  const x = linear([0, TMAX], [left, right]);
  const y = linear([0, MMAX], [top + h1, top]);
  // Beyond the limits: shaded.
  out.push(el("rect", { x: x(p.t), y: top, width: right - x(p.t), height: h1, fill: C.panel }));
  out.push(el("rect", { x: left, y: top, width: x(p.t) - left, height: y(p.m) - top, fill: C.panel }));
  // The axes go in once the two labels have their places (below), so their gridlines stop
  // short of them.
  const axesAt = out.length;
  out.push("");
  out.push(el("line", { x1: x(p.t), x2: x(p.t), y1: top, y2: top + h1, stroke: R.mark, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
  out.push(el("line", { x1: left, x2: right, y1: y(p.m), y2: y(p.m), stroke: R.mark, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
  // The memory label sits at the right end of its line, above it unless the line is near
  // the top, and ends just left of the time line where that would cut through it; where
  // trials' dots are in the way it moves left along its line, or to its other side. The
  // time label starts at the top of its line and moves down, a line at a time, while it
  // would cross the memory line, overlap the memory label or sit on a dot.
  const dots = TRIALS.map((t): [number, number, number] => [x(t.min), y(t.gb), 5]);
  const onDot = (x0: number, y0: number, x1: number, y1: number) => dots.some(([cx, cy, r]) => Math.hypot(Math.max(x0, Math.min(cx, x1)) - cx, Math.max(y0, Math.min(cy, y1)) - cy) < r);
  const ml = tpl(L.ml, { m: p.m });
  const memY = y(p.m), mlW = labelWidth(ml, 6.3, TYPE.small);
  const below = memY < top + 16;
  const crossed = x(p.t) > right - 8 - mlW && x(p.t) < right - 2;
  const mSpots: Spot[] = [];
  for (const dy of below ? [13, -5] : [-5, 13]) {
    if (memY + dy - 10 < top || memY + dy + 2 > top + h1) continue;
    mSpots.push([crossed ? x(p.t) - 5 : right - 4, memY + dy, "end"]);
    for (let xe = right - 4 - 24; xe - mlW > left + 4; xe -= 24) mSpots.push([xe, memY + dy, "end"]);
  }
  // Last, the right end even where the time line crosses it (on a plate, below).
  for (const dy of below ? [13, -5, 25, -17, 37, -29] : [-5, 13, -17, 25, -29, 37]) if (memY + dy - 10 >= top && memY + dy + 2 <= top + h1) mSpots.push([right - 4, memY + dy, "end"]);
  // The label's box at its own measured width. A place clear of the dots and the time line
  // comes first; else one clear of the dots, where a paper plate under the label stops
  // the time line and the shading's edge short of it.
  const mBox = (sp: Spot) => ({ x0: sp[0] - mlW, y0: sp[1] - 10, x1: sp[0], y1: sp[1] + 2.75 });
  const tLine: Obstacles = { lines: [[[x(p.t), top], [x(p.t), top + h1]]] };
  const mAt = mSpots.find((sp) => clearOf(mBox(sp), { dots }) && clearOf(mBox(sp), tLine))
    ?? mSpots.find((sp) => clearOf(mBox(sp), { dots })) ?? mSpots[0];
  const mlX = mAt[0], mlY = mAt[1];
  const plate = !clearOf(mBox(mAt), tLine);
  const mlBox = [mlX - mlW, mlY - 10, mlX, mlY + 2];
  const tl = tpl(L.tl, { t: p.t }), tlW = labelWidth(tl, 6.3, TYPE.small);
  const rightSide = x(p.t) + 5 + tlW > right - 2;
  const tlX0 = rightSide ? x(p.t) - 5 - tlW : x(p.t) + 5;
  let tlY = top + 12;
  const clash = (yy: number) =>
    (memY > yy - 12 && memY < yy + 4) ||
    (tlX0 < mlBox[2] && tlX0 + tlW > mlBox[0] && yy - 10 < mlBox[3] && yy + 2 > mlBox[1]) ||
    onDot(tlX0, yy - 10, tlX0 + tlW, yy + 2);
  while (clash(tlY) && tlY < top + h1 - 8) tlY += 14;
  out.push(text(x(p.t) + (rightSide ? -5 : 5), tlY, tl, { "font-size": TYPE.small, "text-anchor": rightSide ? "end" : "start", class: "fig-t-halo", fill: R.mark }));
  if (plate) { const b = mBox(mAt); out.push(el("rect", { x: b.x0 - 2, y: mlY - 11, width: b.x1 - b.x0 + 4, height: 15, rx: 2, fill: C.paper })); }
  out.push(text(mlX, mlY, ml, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-halo", fill: R.mark }));
  const labelBoxes = [textBox(mlX, mlY, ml, TYPE.small, "end"), textBox(x(p.t) + (rightSide ? -5 : 5), tlY, tl, TYPE.small, rightSide ? "end" : "start")];
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, title: L.y, count: 4 }),
    ...axisGrid(y, "left", [left, right], { count: 4 }, labelBoxes),
    axis({ scale: x, orient: "bottom", at: top + h1, span: [top, top + h1], grid: false, title: L.x, count: narrow ? 4 : 6 }),
    ...axisGrid(x, "bottom", [top, top + h1], { count: narrow ? 4 : 6 }, labelBoxes),
  ].join("");
  for (const t of TRIALS) {
    const e = end(t, p.t, p.m), cx = x(t.min), cy = y(t.gb);
    if (e === "ok") out.push(el("circle", { cx, cy, r: 4, fill: R.sut, stroke: C.paper, "stroke-width": 1.2 }));
    else if (e === "fail") out.push(el("circle", { cx, cy, r: 3.6, fill: C.paper, stroke: C.ink3, "stroke-width": 1.5 }));
    else out.push(el("circle", { cx, cy, r: 4, fill: t.ok ? R.warn : C.paper, stroke: R.warn, "stroke-width": 1.6 }));
  }

  // Lower panel: success rate against the time limit, every whole minute.
  const top2 = top + h1 + 52, h2 = narrow ? 120 : 140;
  const y2 = linear([0, 1], [top2 + h2, top2]);
  out.push(axis({ scale: y2, orient: "left", at: left, span: [left, right], title: L.y2, count: 4, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: top2 + h2, span: [top2, top2 + h2], title: L.x2, count: narrow ? 4 : 6 }));
  const ts = Array.from({ length: TMAX }, (_, i) => i + 1);
  const cs = ts.map((T) => count(T, p.m));
  const c0 = count(p.t, p.m);
  out.push(el("line", { x1: left, x2: right, y1: y2(c0.unlimited), y2: y2(c0.unlimited), stroke: C.ink3, "stroke-dasharray": "2 3" }));
  // Left out: drawn only where at least 10 trials remain, so the first minutes do not swing.
  const kept = ts.map((T, i) => [T, i] as const).filter(([, i]) => cs[i].excl !== null);
  out.push(el("path", { d: linePath(kept.map(([T, i]) => [x(T), y2(cs[i].excl as number)])), fill: "none", stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "6 4" }));
  out.push(el("path", { d: linePath(ts.map((T, i) => [x(T), y2(cs[i].asFail)])), fill: "none", stroke: R.sut, "stroke-width": 2 }));
  out.push(el("line", { x1: x(p.t), x2: x(p.t), y1: top2, y2: top2 + h2, stroke: R.mark, "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
  out.push(el("circle", { cx: x(p.t), cy: y2(c0.asFail), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  if (c0.excl !== null) out.push(el("circle", { cx: x(p.t), cy: y2(c0.excl), r: 4, fill: C.paper, stroke: R.s2, "stroke-width": 2 }));
  const lg2 = legend(10, top2 + h2 + 44, W - 20, [
    { kind: "line", color: R.sut, label: L.asFail },
    { kind: "dash", color: R.s2, label: L.excl },
    { kind: "line", color: C.ink3, label: L.free, dash: "2 3", width: 1 },
  ]);
  out.push(lg2.svg);
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, top2 + h2 + 44 + lg2.height + 6);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c07-limits",
  title: { en: "Time and memory limits change the measured success rate", zh: "时间与内存限额改变测得的成功率" },
  labels,
  params,
  actions: [
    { label: { en: "Standard: 30 min, 3 GB", zh: "标准：30 分钟、3 GB" }, run: (p) => ({ ...p, t: 30, m: 3 }) },
    { label: { en: "Loose: 60 min, 6 GB", zh: "宽松：60 分钟、6 GB" }, run: (p) => ({ ...p, t: 60, m: 6 }) },
  ],
  snapshots: {
    loose: (p) => ({ ...p, t: 60, m: 6 }),
    corner: (p) => ({ ...p, t: 90, m: 8 }),
    near: (p) => ({ ...p, t: 80, m: 7.5 }),
    short: (p) => ({ ...p, t: 5, m: 8 }),
    tiny: (p) => ({ ...p, t: 90, m: 0.5 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
