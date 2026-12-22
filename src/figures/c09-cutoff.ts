// Choosing a budget cut-off, on the book's simulated companion data. The reader sets a
// token cap B; each trial of the six systems is truncated at B as in lib/budget.ts.
// Upper panel: the systems ranked by success rate under B, each with its 95% t interval
// over tasks and, on the right, the tokens spent per success under B (all tokens the
// trials used up to the cap, divided by the successes). Lower panel: tokens per success
// against the budget for every system, with the reader's cap as a vertical line and a
// small triangle under each system's lowest value, found by evaluating every budget at which one of
// its trials succeeds. Color is the model, a hollow dot or a dashed line the second
// harness. Infrastructure failures are left out of both the successes and the tokens.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { log } from "bookkit/figures/lib/scale.ts";
import { el, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { sig, tpl } from "bookkit/figures/lib/format.ts";
import { axisGrid, forest, textBox, type Box } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";
import { SYSTEMS, cheapest, costAt, diffAt, rateAt, readoutFit, type BudgetProject } from "./lib/budget.ts";

const COLOR: Record<string, string> = { M1: R.s1, M2: R.s2, M3: R.s3 };
const X0 = 5e4, X1 = 1e7, Y0 = 3e5, Y1 = 2e7;
const XS = Array.from({ length: 121 }, (_, i) => X0 * Math.pow(X1 / X0, i / 120));

const labels = {
  zh: {
    rate: "预算 {b} 万 token 下的成功率", cost: "每次成功的 token（对数刻度）", x: "token 预算（对数刻度）",
    note: "{c} 万", none: "无成功", h1: "H1：实心点、实线", h2: "H2：空心点、虚线", low: "最低点", cap: "预算",
    w: "{v} 万",
    read: "{name}，预算 {b} 万 token（模拟数据，每个系统 {n} 个任务）：按成功率排序为 {order}（“>”表示相邻两个的逐任务配对差的 95% 区间不含 0，“≈”表示含 0、分不清）。排第一的 {top} 每次成功用 {topc}；{cheapNote}放开预算时排第一的是 {inf}。M1 的两个 harness 之差为 {d} 个百分点（95% 区间 {lo} 到 {hi}）。",
    describe: "{name}的模拟数据，预算 {b} 万 token：成功率排序 {order}；每次成功用 token 最少的是 {cheap}。",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目", sep: "、",
    cheapOther: "每次成功用 token 最少的是 {cheap}（{cheapc}）。", cheapSame: "它也是每次成功用 token 最少的。", cheapNone: "没有系统成功。",
  },
  en: {
    rate: "Success rate under a budget of {b} tokens", cost: "Tokens per success (log scale)", x: "Token budget (log scale)",
    note: "{c}", none: "no success", h1: "H1: filled dot, solid line", h2: "H2: hollow dot, dashed line", low: "lowest", cap: "budget",
    w: "{v}",
    read: "{name}, budget {b} tokens (simulated data, {n} tasks per system): ranked by success rate, {order} (\">\" where the paired difference of two neighboring systems, matched by task, has a 95% interval that excludes 0, \"≈\" where it does not). The top system, {top}, uses {topc} tokens per success; {cheapNote} With the budget opened up, {inf} ranks first. The two harnesses of M1 differ by {d} points (95% interval {lo} to {hi}).",
    describe: "{name}, simulated data, budget {b} tokens: ranked {order}; the fewest tokens per success is {cheap}.",
    name_coding: "Coding project", name_travel: "Travel booking project", sep: ", ",
    cheapOther: "the fewest per success is {cheap} ({cheapc}).", cheapSame: "it is also the one with the fewest per success.", cheapNone: "no system succeeds.",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel booking", zh: "旅行预订与客服" } },
    ],
  },
  budget: { kind: "range", label: { en: "Token budget", zh: "token 预算" }, min: 5, max: 1000, default: 20, scale: "log", unit: { en: "× 10⁴ tokens", zh: "万 token" } },
} as const;

type P = { project: BudgetProject; budget: number };

// Tokens to the slider's three significant figures: in units of 10^4 in Chinese, in k and M in English.
const wan = (v: number, lang: Lang) => lang === "zh" ? sig(v / 1e4, 3) : v < 999500 ? `${+(v / 1e3).toPrecision(3)}k` : `${+(v / 1e6).toPrecision(3)}M`;
const pts = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`;

function ranked(project: BudgetProject, B: number): string[] {
  return [...SYSTEMS].sort((a, b) => rateAt(project, b, B).mean - rateAt(project, a, B).mean || a.localeCompare(b));
}

// Two neighbours in the ranking are printed with ">" when their paired difference under
// B has a 95% interval that excludes 0, and with "≈" otherwise (equal rates included).
function separable(project: BudgetProject, a: string, b: string, B: number): boolean {
  const d = diffAt(project, a, b, B);
  return d.lo > 0 || d.hi < 0;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], B = p.budget * 1e4;
  const order = ranked(p.project, B);
  const fmtCost = (s: string) => { const c = costAt(p.project, s, B).perSuccess; return Number.isNaN(c) ? L.none : tpl(L.w, { v: wan(c, lang) }); };
  const cheap = [...SYSTEMS].filter((s) => !Number.isNaN(costAt(p.project, s, B).perSuccess))
    .sort((a, b) => costAt(p.project, a, B).perSuccess - costAt(p.project, b, B).perSuccess)[0];
  const d = diffAt(p.project, "M1-H1", "M1-H2", B);
  return {
    name: L[`name_${p.project}`], b: wan(B, lang), n: d.n,
    order: order.map((s, i) => (i === 0 ? s : `${separable(p.project, order[i - 1], s, B) ? " > " : " ≈ "}${s}`)).join(""),
    top: order[0], topc: fmtCost(order[0]),
    cheap: cheap ?? L.none, cheapc: cheap ? fmtCost(cheap) : "",
    cheapNote: !cheap ? L.cheapNone : cheap === order[0] ? L.cheapSame : tpl(L.cheapOther, { cheap, cheapc: fmtCost(cheap) }),
    inf: ranked(p.project, Infinity)[0],
    d: pts(d.mean), lo: pts(d.lo), hi: pts(d.hi),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480, B = p.budget * 1e4;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.s1, label: "M1" },
    { kind: "line", color: R.s2, label: "M2" },
    { kind: "line", color: R.s3, label: "M3" },
    { kind: "line", color: C.ink2, label: L.h1 },
    { kind: "line", color: C.ink2, label: L.h2, dash: "6 3" },
  ]);
  out.push(lg.svg);

  // Upper panel: the ranking under B.
  const order = ranked(p.project, B);
  const fr = forest(order.map((s) => {
    const e = rateAt(p.project, s, B), c = costAt(p.project, s, B).perSuccess;
    return {
      label: s, est: e.mean, lo: e.lo, hi: e.hi, color: COLOR[s.slice(0, 2)], hollow: s.endsWith("H2"),
      note: Number.isNaN(c) ? L.none : tpl(L.note, { c: wan(c, lang) }), strong: s === order[0],
    };
  }), { w: W, top: 14 + lg.height + 8, domain: [0, 0.8], xTitle: tpl(L.rate, { b: wan(B, lang) }), format: (v) => `${Math.round(v * 100)}%`, gutter: 70, noteGutter: 70, rowH: 26 });
  out.push(fr.svg);

  // Lower panel: tokens per success against the budget.
  const t2 = fr.end + 22, H2 = narrow ? 170 : 190;
  const y = log([Y0, Y1], [t2 + H2, t2]);
  const yTicks = [3e5, 1e6, 3e6, 1e7];
  const fmtW = (v: number) => tpl(L.w, { v: lang === "zh" ? String(Math.round(v / 1e4)) : wan(v, lang) });
  const left = titledLeft({ scale: y, count: 4, format: fmtW, ticks: yTicks }, narrow ? 40 : 52);
  const right = W - 24;
  const x = log([X0, X1], [left, right]);
  // The axes go in once the two words are placed, so the gridlines can stop short of them.
  const axesAt = out.length;
  out.push("");
  const xTicks = [1e5, 3e5, 1e6, 3e6, 1e7];
  if (narrow) out.push(text(left + 4, t2 - 6, L.cost, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const cy = (v: number) => y(Math.max(Y0, Math.min(Y1, v)));
  const bx = x(B);
  // Curves and triangles first, the budget line over them, the two words last: each
  // word goes to the first place where no curve, triangle or line runs through it.
  const polys: Array<Array<[number, number]>> = [];
  const tris: Box[] = [];
  let low: { mx: number; my: number } | null = null;
  for (const s of SYSTEMS) {
    const color = COLOR[s.slice(0, 2)], dash = s.endsWith("H2") ? "6 3" : undefined;
    const ptsXY: Array<[number, number]> = [];
    for (const v of XS) { const c = costAt(p.project, s, v).perSuccess; if (!Number.isNaN(c) && c <= Y1) ptsXY.push([x(v), cy(c)]); }
    if (ptsXY.length > 1) out.push(el("path", { d: linePath(ptsXY), fill: "none", stroke: color, "stroke-width": s === order[0] ? 2.4 : 1.6, "stroke-dasharray": dash, opacity: s === order[0] ? 1 : 0.8 }));
    polys.push(ptsXY);
    const m = cheapest(p.project, s);
    if (Number.isFinite(m.budget) && m.budget >= X0) {
      const mx = x(m.budget), my = cy(m.perSuccess);
      out.push(el("path", { d: `M${mx},${my + 1}L${mx - 4.5},${my + 8}L${mx + 4.5},${my + 8}Z`, fill: color }));
      tris.push({ x0: mx - 4.5, y0: my + 1, x1: mx + 4.5, y1: my + 8 });
      if (s === order[0]) low = { mx, my };
    }
  }
  out.push(el("line", { x1: bx, x2: bx, y1: t2, y2: t2 + H2, stroke: R.mark, "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
  const budgetLine: Box = { x0: bx - 1, y0: t2, x1: bx + 1, y1: t2 + H2 };
  const hits = (b: Box, a: Box) => b.x0 < a.x1 && b.x1 > a.x0 && b.y0 < a.y1 && b.y1 > a.y0;
  // A word's box is clear when it stays inside the panel and no curve segment, triangle,
  // line or word placed before it enters it (with a margin for the halo).
  const clear = (b0: Box, taken: Box[]) => {
    const b = { x0: b0.x0 - 1.5, y0: b0.y0 - 1, x1: b0.x1 + 1.5, y1: b0.y1 + 1 };
    if (b.x0 < left + 2 || b.x1 > right + 20 || b.y0 < t2 || b.y1 > t2 + H2) return false;
    if ([...tris, budgetLine, ...taken].some((a) => hits(b, a))) return false;
    return polys.every((pl) => pl.every((q, i) => {
      if (i === 0) return true;
      const [x1, y1] = pl[i - 1], [x2, y2] = q;
      if (Math.max(x1, x2) < b.x0 || Math.min(x1, x2) > b.x1 || Math.max(y1, y2) < b.y0 || Math.min(y1, y2) > b.y1) return true;
      for (let k = 0; k <= 8; k++) { const px = x1 + (x2 - x1) * k / 8, py = y1 + (y2 - y1) * k / 8; if (px > b.x0 && px < b.x1 && py > b.y0 && py < b.y1) return false; }
      return true;
    }));
  };
  const taken: Box[] = [];
  if (low) {
    const { mx, my } = low;
    // Right of the triangle, else left of it, else the nearest clear place around it:
    // a line lower or higher, or a little further out.
    const spots: Array<[number, number, "start" | "end"]> = [];
    for (let dy = -52; dy <= 57; dy += 6) for (let dx = 7; dx <= 67; dx += 6) spots.push([mx + dx, my + dy, "start"], [mx - dx, my + dy, "end"]);
    spots.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my - 9) - Math.hypot(b[0] - mx, b[1] - my - 9));
    const spot = spots.find(([tx, ty, a]) => clear(textBox(tx, ty, L.low, TYPE.small, a), taken)) ?? spots[0];
    taken.push(textBox(spot[0], spot[1], L.low, TYPE.small, spot[2]));
    out.push(text(spot[0], spot[1], L.low, { "font-size": TYPE.small, "text-anchor": spot[2], class: "fig-t-halo fig-t-muted" }));
  }
  // Beside the budget line, from the top of the panel down: right of it, or left of it
  // when the line is near the right edge or the right side is taken; where curves crowd
  // both sides, a little further out.
  const capEnd = bx > right - 60;
  const capSpots: Array<[number, number, "start" | "end"]> = [];
  for (const dx of [5, 17, 29, 41]) {
    for (let ty = t2 + 11; ty <= t2 + H2 - 4; ty += 12) {
      capSpots.push(capEnd ? [bx - dx, ty, "end"] : [bx + dx, ty, "start"]);
      capSpots.push(capEnd ? [bx + dx, ty, "start"] : [bx - dx, ty, "end"]);
    }
  }
  const cap = capSpots.find(([tx, ty, a]) => clear(textBox(tx, ty, L.cap, TYPE.small, a), taken)) ?? capSpots[0];
  out.push(text(cap[0], cap[1], L.cap, { "font-size": TYPE.small, "text-anchor": cap[2], class: "fig-t-halo", fill: R.mark }));
  const words = [...taken, textBox(cap[0], cap[1], L.cap, TYPE.small, cap[2])];
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, title: narrow ? undefined : L.cost, ticks: yTicks, format: fmtW }),
    ...axisGrid(y, "left", [left, right], { ticks: yTicks }, words),
    axis({ scale: x, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], grid: false, title: L.x, ticks: xTicks, format: fmtW }),
    ...axisGrid(x, "bottom", [t2, t2 + H2], { ticks: xTicks }, words),
  ].join("");

  // Wide, a little inside readoutFit's margin: the system names and numerals of this
  // readout run wider than the wrap estimate.
  const ro = readoutFit(tpl(L.read, vars(p, lang)), narrow ? W : W - 8, t2 + H2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c09-cutoff",
  title: { en: "Choosing a budget cut-off", zh: "选一个预算上限" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
