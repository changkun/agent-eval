// How many tasks a task set needs, for two different reasons, against the number of
// tasks on a log axis.
//
// Top: the 95% interval for one system's success rate, drawn as a band p ± half-width,
// by the normal approximation with the analysis done per task: each task's k trials are
// averaged first, and the variance of that average is p(1 - p)(rho + (1 - rho)/k), where
// rho is the share of the variance of a single trial that lies between tasks. rho = 0.4
// is about what the simulated companion data gives for one system in the coding project
// (0.34 to 0.43 across its six base systems, code/stats/allocation.py). The dots are the
// estimates that simulated task sets of 10, 30 and 100 tasks give: each task's
// chance is drawn from a beta distribution with mean p and the same rho, then k trials
// are drawn, so the dots scatter as the band says they should. The marked n is the
// smallest at which the band fits inside the reader's target p ± h.
//
// Bottom: drawing tasks at random from a source in which a kind of task (a request the
// agent should decline, say) has share q, the chance that a set of n tasks holds at
// least r of that kind: 1 - P(Binomial(n, q) < r). The marked n is the smallest at which
// that chance reaches 95%. Both panels mark the 30-task set of the chapter's exercise.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, clearOf, gapLines, placeLabelSoft, textBox, type Box, type Obstacles, type Spot } from "./lib/charts.ts";
import { beta, betaFromMean, binomial, rng } from "./lib/sim.ts";

const RHO = 0.4;
const Z = 1.96;
const NMIN = 5, NMAX = 2000, MARK = 30;
const SIM_N = [10, 30, 100], SIM_SETS = 20, SEED = 6;

const labels = {
  zh: {
    x: "任务数（对数刻度）",
    yTop: "成功率的估计", yBot: "至少抽到 r 个的概率", yBotShort: "概率",
    titleTop: "区间的宽度", titleBot: "稀少的一类能否抽到",
    target: "目标 ±{h}", p95: "95%", sim: "点：模拟的任务集",
    read: "预期成功率 {p}、每个任务 {k} 次试验时，95% 区间要缩到 ±{h}，{n1}；30 个任务只能做到 ±{h30}。从来源里按比例随机抽任务，占 {q} 的那类任务要以 95% 的把握至少抽到 {r} 个，{n2}；30 个任务里至少有 {r} 个的概率是 {p30}。",
    need: "约需 {n} 个任务", over: "2,000 个任务也不够",
    describe: "预期成功率 {p}、每个任务 {k} 次试验，95% 区间缩到 ±{h}，{n1}；占 {q} 的一类任务要以 95% 的把握至少抽到 {r} 个，{n2}。",
  },
  en: {
    x: "Number of tasks (log scale)",
    yTop: "Estimated success rate", yBot: "Chance of r or more", yBotShort: "Chance",
    titleTop: "Width of the interval", titleBot: "Whether a rare kind is drawn at all",
    target: "target ±{h}", p95: "95%", sim: "dots: simulated task sets",
    read: "With an expected success rate of {p} and {kt} per task, narrowing the 95% interval to ±{h} {n1}; 30 tasks reach only ±{h30}. When tasks are drawn from a source at random and in proportion, drawing at least {r} of the kind with share {q} with 95% confidence {n2}; in 30 tasks the chance of {r} or more is {p30}.",
    need: "takes about {n} tasks", over: "takes more than 2,000 tasks",
    describe: "With an expected success rate of {p} and {kt} per task, a ±{h} 95% interval {n1}; drawing at least {r} of a kind with share {q} with 95% confidence {n2}.",
  },
};

const params = {
  p: { kind: "range", label: { en: "Expected success rate", zh: "预期成功率" }, min: 0.1, max: 0.9, default: 0.5, step: 0.05, percent: true },
  k: { kind: "range", label: { en: "Trials per task k", zh: "每个任务的试验次数 k" }, min: 1, max: 10, default: 3, step: 1 },
  h: { kind: "range", label: { en: "Target half-width", zh: "目标半宽" }, min: 0.02, max: 0.2, default: 0.05, step: 0.01, percent: true },
  q: { kind: "range", label: { en: "Share of the rare kind q", zh: "稀少一类的占比 q" }, min: 0.005, max: 0.2, default: 0.05, step: 0.005, percent: true },
  r: { kind: "range", label: { en: "At least r of them", zh: "至少要有 r 个" }, min: 1, max: 10, default: 1, step: 1 },
} as const;

type P = { p: number; k: number; h: number; q: number; r: number };

const perTask = (p: P) => p.p * (1 - p.p) * (RHO + (1 - RHO) / p.k);
const half = (p: P, n: number) => Z * Math.sqrt(perTask(p) / n);
const needWidth = (p: P) => Math.ceil((Z * Z * perTask(p)) / (p.h * p.h));

// P(Binomial(n, q) >= r), summed directly; n stays below a few thousand.
function atLeast(n: number, q: number, r: number): number {
  let term = Math.pow(1 - q, n), below = 0;
  for (let i = 0; i < r; i++) {
    below += term;
    term = (term * (n - i) / (i + 1)) * (q / (1 - q));
  }
  return Math.max(0, 1 - below);
}
function needRare(p: P): number {
  for (let n = p.r; n <= NMAX; n++) if (atLeast(n, p.q, p.r) >= 0.95) return n;
  return Infinity;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const n1 = needWidth(p), n2 = needRare(p);
  const fmt = (n: number) => (Number.isFinite(n) && n <= NMAX ? tpl(L.need, { n: n.toLocaleString("en-US") }) : L.over);
  return {
    p: pct(p.p), k: p.k, kt: p.k === 1 ? "1 trial" : `${p.k} trials`, h: `${Math.round(p.h * 100)} ${lang === "zh" ? "个百分点" : "points"}`,
    n1: fmt(n1), h30: `${(half(p, MARK) * 100).toFixed(1)} ${lang === "zh" ? "个百分点" : "points"}`,
    q: pct(p.q, Math.round(p.q * 1000) % 10 === 0 ? 0 : 1), r: p.r, n2: fmt(n2), p30: pct(atLeast(MARK, p.q, p.r)),
  };
}

// Success-rate estimates of simulated task sets: SIM_SETS sets at each size in SIM_N.
// A fixed seed keeps the dots still while only h, q or r move.
function simulate(p: P): { n: number; est: number }[] {
  const r = rng(SEED + Math.round(p.p * 100) * 17 + p.k);
  const [a, b] = betaFromMean(p.p, RHO);
  const out: { n: number; est: number }[] = [];
  for (const n of SIM_N) {
    for (let s = 0; s < SIM_SETS; s++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += binomial(r, p.k, beta(r, a, b)) / p.k;
      out.push({ n, est: sum / n });
    }
  }
  return out;
}

function bandPanel(o: {
  top: number; height: number; left: number; right: number; title: string; yTitle: string; p: P;
  need: number; targetLabel: string; simLabel: string;
}): string {
  const p = o.p;
  const x = log([NMIN, NMAX], [o.left, o.right]);
  const y = linear([0, 1], [o.top + o.height, o.top]);
  const cl = (v: number) => Math.max(0, Math.min(1, v));
  const out: string[] = [];
  out.push(text(o.left, o.top - 8, o.title, { "font-size": TYPE.small, class: "fig-t-strong" }));
  const ticks = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
  // The axes, the flat lines and the line at the needed n go in once the labels have their
  // places (below): gridlines stop short of every label, and the flat lines and the line
  // at the needed n stop short of a label that has no other place.
  const axesAt = out.length;
  out.push("");
  const ns: number[] = [];
  for (let i = 0; i <= 200; i++) ns.push(NMIN * Math.pow(NMAX / NMIN, i / 200));
  const up = ns.map((n) => [x(n), y(cl(p.p + half(p, n)))] as [number, number]);
  const lo = ns.map((n) => [x(n), y(cl(p.p - half(p, n)))] as [number, number]);
  out.push(el("path", { d: linePath([...up, ...lo.slice().reverse()]) + "Z", fill: R.sut, "fill-opacity": 0.14, stroke: "none" }));
  for (const edge of [up, lo]) out.push(el("path", { d: linePath(edge), fill: "none", stroke: R.sut, "stroke-width": 1.8, "stroke-linejoin": "round" }));
  const flatAt = out.length;
  out.push("");
  const targets = [p.p + p.h, p.p - p.h].filter((v) => v >= 0 && v <= 1);
  const hard: Obstacles = { lines: [up, lo], areas: [[...up, ...lo.slice().reverse()]], dots: [], boxes: [] };
  const soft: Obstacles = { lines: [[[o.left, y(p.p)], [o.right, y(p.p)]], ...targets.map((v): Array<[number, number]> => [[o.left, y(v)], [o.right, y(v)]])] };
  // Simulated task sets, spread a little sideways so the dots stay apart.
  const sims = simulate(p);
  sims.forEach((d, i) => {
    const j = ((i % SIM_SETS) / (SIM_SETS - 1) - 0.5) * 12;
    out.push(el("circle", { cx: x(d.n) + j, cy: y(cl(d.est)), r: 2.3, fill: R.sut, "fill-opacity": 0.75 }));
    hard.dots!.push([x(d.n) + j, y(cl(d.est)), 2.3]);
  });
  out.push(text(o.right, o.top - 8, o.simLabel, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));
  // The 30-task set.
  const mx = x(MARK);
  for (const v of [p.p + half(p, MARK), p.p - half(p, MARK)]) {
    out.push(el("circle", { cx: mx, cy: y(cl(v)), r: 4.4, fill: C.paper, stroke: R.sut, "stroke-width": 2 }));
    hard.dots!.push([mx, y(cl(v)), 5.4]);
  }
  // The n that is needed, when it lies on the axis.
  const needShown = Number.isFinite(o.need) && o.need <= NMAX;
  const nx = x(Math.max(NMIN, needShown ? o.need : NMIN));
  const needAt = out.length;
  if (needShown) {
    out.push("");
    for (const v of targets) {
      out.push(el("circle", { cx: nx, cy: y(v), r: 4.4, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
      hard.dots!.push([nx, y(v), 5.2]);
    }
    soft.lines!.push([[nx, o.top], [nx, o.top + o.height]]);
  }
  const inPlot = { x0: o.left + 1, y0: o.top, x1: o.right, y1: o.top + o.height - 1 };
  const placed: Box[] = [];
  const put = (sx: string, spots: Spot[], attrs: Record<string, string | number>) => {
    const at = placeLabelSoft(sx, TYPE.small, spots, hard, soft, inPlot) ?? spots[0];
    const b = textBox(at[0], at[1], sx, TYPE.small, at[2]);
    hard.boxes!.push(b); placed.push(b);
    out.push(text(at[0], at[1], sx, { "font-size": TYPE.small, "text-anchor": at[2], ...attrs }));
  };
  // The target's label at the right end of its upper line, above it (under the lower line
  // when the upper is off the scale); else the nearest clear place along either line.
  const tSpots: Spot[] = [];
  for (const v of targets) {
    for (const dy of [-5, 13]) tSpots.push([o.right - 4, y(v) + dy, "end"]);
  }
  for (const v of targets) {
    for (const dy of [-5, 13]) tSpots.push([o.left + 4, y(v) + dy, "start"], [(o.left + o.right) / 2, y(v) + dy, "middle"]);
  }
  if (p.p + p.h > 1) tSpots.unshift([o.right - 4, y(p.p - p.h) + 13, "end"]);
  const tFirst = placeLabelSoft(o.targetLabel, TYPE.small, tSpots, hard, soft, inPlot);
  if (tFirst && clearOf(textBox(tFirst[0], tFirst[1], o.targetLabel, TYPE.small, tFirst[2]), hard)) put(o.targetLabel, tSpots, { class: "fig-t-muted fig-t-halo" });
  else {
    // Where simulated dots fill the rows along both lines, the label moves off the dots,
    // above the upper line or below the lower one, with a short leader down or up to it.
    const tw = textBox(0, 0, o.targetLabel, TYPE.small, "end").x1 - textBox(0, 0, o.targetLabel, TYPE.small, "end").x0;
    const all = { ...hard, lines: [...hard.lines!, ...soft.lines!] };
    let led: { sp: Spot; lead: [number, number, number, number] } | null = null;
    for (const [k, v] of targets.entries()) {
      for (let step = 1; step <= 8 && !led; step++) {
        for (let tx = o.right - 4; tx > o.left + tw + 4 && !led; tx -= 12) {
          const ty = k === 0 && p.p + p.h <= 1 ? y(v) - 5 - 12 * step : y(v) + 13 + 12 * step;
          const b = textBox(tx, ty, o.targetLabel, TYPE.small, "end");
          if (b.x0 < inPlot.x0 || b.y0 < inPlot.y0 || b.y1 > inPlot.y1 || !clearOf(b, all)) continue;
          const lx = tx - tw / 2, ly = ty < y(v) ? b.y1 + 1 : b.y0 - 1;
          const lead: [number, number, number, number] = [lx, ly, lx, y(v) + (ty < y(v) ? -1.5 : 1.5)];
          if (placed.some((o2) => !clearOf(o2, { lines: [[[lead[0], lead[1]], [lead[2], lead[3]]]] }, 0))) continue;
          led = { sp: [tx, ty, "end"], lead };
        }
      }
      if (led) break;
    }
    if (led) {
      out.push(el("line", { x1: led.lead[0], y1: led.lead[1], x2: led.lead[2], y2: led.lead[3], stroke: C.ink3, "stroke-width": 0.8 }));
      put(o.targetLabel, [led.sp], { class: "fig-t-muted fig-t-halo" });
    } else put(o.targetLabel, tSpots, { class: "fig-t-muted fig-t-halo" });
  }
  // "30" over the upper circle, left of the marker; else around either circle.
  const upper = y(cl(p.p + half(p, MARK))), lower = y(cl(p.p - half(p, MARK)));
  const mSpots: Spot[] = [upper > o.top + 14 ? [mx - 7, upper - 8, "end"] : [mx - 7, lower + 16, "end"]];
  for (const cy of [upper, lower]) for (const dy of [-8, 16, -20, 28]) mSpots.push([mx - 7, cy + dy, "end"], [mx + 7, cy + dy, "start"], [mx, cy + dy, "middle"]);
  put("30", mSpots, { class: "fig-t-num fig-t-muted fig-t-halo" });
  if (needShown) {
    const anchor = nx > o.right - 60 ? "end" : "start", lx = nx + (anchor === "end" ? -6 : 6), other = anchor === "end" ? "start" : "end";
    const nSpots: Spot[] = [];
    for (let yy = o.top + o.height - 6; yy >= o.top + 12; yy -= 6) nSpots.push([lx, yy, anchor], [nx + (anchor === "end" ? 6 : -6), yy, other]);
    // Where neither side of the line has room, the label crosses it and the line stops short.
    for (let yy = o.top + o.height - 6; yy >= o.top + 12; yy -= 6) nSpots.push([nx, yy, "middle"], [o.right - 2, yy, "end"]);
    // Last, further out from the line, clear of a curve that runs close beside it.
    for (const dx of [30, 60, 90]) for (let yy = o.top + o.height - 6; yy >= o.top + 12; yy -= 6) nSpots.push([nx - dx, yy, "end"], [nx + dx, yy, "start"]);
    put(`n = ${o.need.toLocaleString("en-US")}`, nSpots, { class: "fig-t-num fig-t-halo", fill: R.mark });
    out[needAt] = gapLines([[nx, o.top, nx, o.top + o.height]], placed, { stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "3 3" }).join("");
  }
  out[flatAt] = [
    ...gapLines([[o.left, y(p.p), o.right, y(p.p)]], placed, { stroke: R.sut, "stroke-width": 1, "stroke-opacity": 0.6 }),
    ...targets.flatMap((v) => gapLines([[o.left, y(v), o.right, y(v)]], placed, { stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" })),
  ].join("");
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: o.left, span: [o.left, o.right], grid: false, title: o.yTitle, count: 4, format: (v) => pct(v) }),
    ...axisGrid(y, "left", [o.left, o.right], { count: 4 }, placed),
    axis({ scale: x, orient: "bottom", at: o.top + o.height, span: [o.top, o.top + o.height], grid: false, ticks, format: (v) => String(v) }),
    ...axisGrid(x, "bottom", [o.top, o.top + o.height], { ticks }, placed),
  ].join("");
  return g({}, ...out);
}

function panel(o: {
  W: number; top: number; height: number; left: number; right: number; title: string; yTitle: string;
  yDomain: [number, number]; yFormat: (v: number) => string; ys: (n: number) => number; ref: number; refLabel: string;
  need: number; mark: number; color: string;
}): string {
  const x = log([NMIN, NMAX], [o.left, o.right]);
  const y = linear(o.yDomain, [o.top + o.height, o.top]);
  const out: string[] = [];
  out.push(text(o.left, o.top - 8, o.title, { "font-size": TYPE.small, class: "fig-t-strong" }));
  const ticks = [5, 10, 20, 50, 100, 200, 500, 1000, 2000];
  // The axes, the reference line and the line at the needed n go in once the labels have
  // their places (below), so they stop short of them (gridlines always, the other two
  // lines where a label has no other place).
  const axesAt = out.length;
  out.push("");
  const ns: number[] = [];
  for (let i = 0; i <= 200; i++) ns.push(NMIN * Math.pow(NMAX / NMIN, i / 200));
  const clampY = (v: number) => Math.max(o.yDomain[0], Math.min(o.yDomain[1], v));
  const curve = ns.map((n): [number, number] => [x(n), y(clampY(o.ys(n)))]);
  out.push(el("path", { d: linePath(curve), fill: "none", stroke: o.color, "stroke-width": 2.2, "stroke-linejoin": "round" }));
  const ry = y(o.ref);
  const refAt = out.length;
  out.push("");
  const hard: Obstacles = { lines: [curve], dots: [], boxes: [] };
  const soft: Obstacles = { lines: [[[o.left, ry], [o.right, ry]]] };
  // The 30-task set.
  const mx = x(o.mark), my = y(clampY(o.ys(o.mark)));
  out.push(el("circle", { cx: mx, cy: my, r: 4.4, fill: C.paper, stroke: o.color, "stroke-width": 2 }));
  hard.dots!.push([mx, my, 5.4]);
  // The n that is needed, when it lies on the axis.
  const needShown = Number.isFinite(o.need) && o.need <= NMAX;
  const nx = x(Math.max(NMIN, needShown ? o.need : NMIN));
  const needAt = out.length;
  if (needShown) {
    out.push("");
    out.push(el("circle", { cx: nx, cy: ry, r: 4.4, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
    hard.dots!.push([nx, ry, 5.2]);
    soft.lines!.push([[nx, o.top], [nx, o.top + o.height]]);
  }
  const inPlot = { x0: o.left + 1, y0: o.top, x1: o.right, y1: o.top + o.height - 1 };
  const placed: Box[] = [];
  const put = (sx: string, spots: Spot[], attrs: Record<string, string | number>) => {
    const at = placeLabelSoft(sx, TYPE.small, spots, hard, soft, inPlot) ?? spots[0];
    const b = textBox(at[0], at[1], sx, TYPE.small, at[2]);
    hard.boxes!.push(b); placed.push(b);
    out.push(text(at[0], at[1], sx, { "font-size": TYPE.small, "text-anchor": at[2], ...attrs }));
  };
  // Labels go to the side of the reference line away from the curve's flat end; each moves
  // to the nearest clear place when the curve or another label is in the way.
  const high = ry < o.top + o.height / 2;
  const rSpots: Spot[] = [[o.right - 4, high ? ry + 13 : ry - 5, "end"], [o.right - 4, high ? ry - 5 : ry + 13, "end"]];
  for (const dy of [high ? 13 : -5, high ? -5 : 13]) rSpots.push([(o.left + o.right) / 2, ry + dy, "middle"], [o.left + 4, ry + dy, "start"]);
  put(o.refLabel, rSpots, { class: "fig-t-muted fig-t-halo" });
  const mSpots: Spot[] = [[mx + 7, my + (o.ys(o.mark) > o.ref === (o.yDomain[1] > 1) ? -7 : 14), "start"]];
  for (const dy of [-7, 14, -19, 26, -31, 38]) mSpots.push([mx + 7, my + dy, "start"], [mx - 7, my + dy, "end"], [mx, my + dy, "middle"]);
  put("30", mSpots, { class: "fig-t-num fig-t-muted fig-t-halo" });
  if (needShown) {
    const anchor = nx > o.right - 60 ? "end" : "start", lx = nx + (anchor === "end" ? -6 : 6), other = anchor === "end" ? "start" : "end";
    const y0 = high ? o.top + o.height - 6 : o.top + 12, step = high ? -6 : 6;
    const nSpots: Spot[] = [];
    for (let yy = y0; yy >= o.top + 12 && yy <= o.top + o.height - 6; yy += step) nSpots.push([lx, yy, anchor], [nx + (anchor === "end" ? 6 : -6), yy, other]);
    // Where neither side of the line has room, the label crosses it and the line stops short.
    for (let yy = y0; yy >= o.top + 12 && yy <= o.top + o.height - 6; yy += step) nSpots.push([nx, yy, "middle"], [o.right - 2, yy, "end"]);
    // Last, further out from the line, clear of a curve that runs close beside it.
    for (const dx of [30, 60, 90]) for (let yy = y0; yy >= o.top + 12 && yy <= o.top + o.height - 6; yy += step) nSpots.push([nx - dx, yy, "end"], [nx + dx, yy, "start"]);
    put(`n = ${o.need.toLocaleString("en-US")}`, nSpots, { class: "fig-t-num fig-t-halo", fill: R.mark });
    out[needAt] = gapLines([[nx, o.top, nx, o.top + o.height]], placed, { stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "3 3" }).join("");
  }
  out[refAt] = gapLines([[o.left, ry, o.right, ry]], placed, { stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }).join("");
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: o.left, span: [o.left, o.right], grid: false, title: o.yTitle, count: 4, format: o.yFormat }),
    ...axisGrid(y, "left", [o.left, o.right], { count: 4 }, placed),
    axis({ scale: x, orient: "bottom", at: o.top + o.height, span: [o.top, o.top + o.height], grid: false, ticks, format: (v) => String(v) }),
    ...axisGrid(x, "bottom", [o.top, o.top + o.height], { ticks }, placed),
  ].join("");
  return g({}, ...out);
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const narrow = W < 480;
  const yBot = narrow ? L.yBotShort : L.yBot;
  const pctAxis = { scale: linear([0, 1], [150, 0]), count: 4, format: (v: number) => pct(v) };
  const left = titledLeft(pctAxis, narrow ? 46 : 56), right = W - 16;
  const height = narrow ? 130 : 150;
  const top1 = 22;
  const n1 = needWidth(p), n2 = needRare(p);
  const top2 = top1 + height + 64;
  const out: string[] = [];
  out.push(bandPanel({
    top: top1, height, left, right, title: L.titleTop, yTitle: L.yTop, p,
    need: n1, targetLabel: tpl(L.target, { h: `${Math.round(p.h * 100)}` }), simLabel: L.sim,
  }));
  out.push(panel({
    W, top: top2, height, left, right, title: L.titleBot, yTitle: yBot, yDomain: [0, 1],
    yFormat: (v) => pct(v), ys: (n) => atLeast(n, p.q, p.r), ref: 0.95, refLabel: L.p95, need: n2, mark: MARK, color: R.s2,
  }));
  const xt = top2 + height + 36;
  out.push(text((left + right) / 2, xt, L.x, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  const ro = readout(tpl(L.read, vars(p, lang)), W, xt + 22);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c06-count",
  title: { en: "How many tasks", zh: "要多少个任务" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    rare2: (p) => ({ ...p, q: 0.02 }),
    ten: (p) => ({ ...p, r: 10 }),
  },
});
