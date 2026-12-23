// How to split a fixed budget between tasks and trials. The reader sets the variance
// between tasks, the variance of a single trial within a task, what one more task costs
// in units of one trial (writing, review, environment), and the budget. Upper panel:
// trials per task k across, tasks n up, both on log scales; each grey curve joins the
// designs that give the same half-width of the 95% interval, n = z^2 (s2b + s2w / k) / h^2;
// the accent curve is the budget, n = B / (c + k). Every integer k is tried with
// n = floor(B / (c + k)); the narrowest is marked. The magenta curve is half of that
// half-width: it flattens out at the number of tasks below which no number of trials
// reaches it, so a horizontal line from the optimum either meets it (adding trials alone
// halves the interval, at the k where they meet) or does not. Lower panel: the
// half-width along the budget for each integer k.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";
import { axisGrid, clearOf, gapPolyline, placeLabel, placeLabelSoft, textBox, type Box, type Spot } from "./lib/charts.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { Z95 } from "./lib/twolevel.ts";
import { R } from "./lib/roles.ts";

const KMAX = 60, NMIN = 2, NMAX = 5000;

const labels = {
  zh: {
    x: "每个任务的试验次数 k", y: "任务数 n", y2: "预算内的半宽（百分点）",
    iso: "半宽相同的方案（数字为百分点）", budget: "花完预算的方案", best: "最窄的整数方案", halfC: "半宽缩小一半",
    trialsOnly: "只加试验",
    readYes: "预算 {B} 个试验单位、一个任务另加 {c}：逐个查过每个整数 k，最窄的是每个任务 {k} 次、{n} 个任务{cap}，95% 区间约正负 {h} 个百分点（连续近似 k = {kc}，ρ = {rho}）。缩小一半到正负 {h2}：任务数不变、只加试验，每个任务要 {kh} 次，预算 {bkh}，是原来的 {rk} 倍；试验次数不变、只加任务，要 {n4} 个任务，预算 {b4}，是原来的 4 倍。{note}",
    readNo: "预算 {B} 个试验单位、一个任务另加 {c}：逐个查过每个整数 k，最窄的是每个任务 {k} 次、{n} 个任务{cap}，95% 区间约正负 {h} 个百分点（连续近似 k = {kc}，ρ = {rho}）。缩小一半到正负 {h2}：任务数不变、只加试验做不到，试验无穷多次也只到正负 {fl}；试验次数不变、只加任务，要 {n4} 个任务，预算 {b4}，是原来的 4 倍。{note}",
    big: "连续近似的 k 很大，因为任务间方差接近 0。",
    over: "两项方差之和超过 0.25，成败结果不会这样，可当作连续结果的方差来读。",
    describe: "任务间方差 {sb}、单次试验方差 {sw}、一个任务另加 {c}、预算 {B}：最窄的是每个任务 {k} 次、{n} 个任务，正负 {h} 个百分点；只加试验{yes}缩小一半。",
    can: "能", cannot: "不能",
    cap: "（只查到每个任务 {kmax} 次为止）",
    empty: "预算 {B} 个试验单位买不起两个任务：一个任务另加 {c}，再做 1 次试验就要 {per}，而至少要两个任务才看得出任务之间的差别。调高预算，或调低任务的成本。",
  },
  en: {
    x: "Trials per task k", y: "Tasks n", y2: "Half-width within budget (points)",
    iso: "designs of equal half-width (in points)", budget: "designs that spend the budget", best: "narrowest integer design", halfC: "half the half-width",
    trialsOnly: "trials only",
    readYes: "Budget {B} trials, each task costing {c} extra: trying every integer k, the narrowest is {k} trials on {n} tasks{cap}, a 95% interval of about plus or minus {h} percentage points (continuous approximation k = {kc}, rho = {rho}). To halve it to plus or minus {h2}: keeping the tasks and adding trials takes {kh} trials per task, a budget of {bkh}, {rk} times the present one; keeping the trials and adding tasks takes {n4} tasks, a budget of {b4}, four times the present one. {note}",
    readNo: "Budget {B} trials, each task costing {c} extra: trying every integer k, the narrowest is {k} trials on {n} tasks{cap}, a 95% interval of about plus or minus {h} percentage points (continuous approximation k = {kc}, rho = {rho}). To halve it to plus or minus {h2}: keeping the tasks, no number of trials does it; infinitely many reach only plus or minus {fl}. Keeping the trials and adding tasks takes {n4} tasks, a budget of {b4}, four times the present one. {note}",
    big: "The k of the continuous approximation is large because the between-task variance is close to 0.",
    over: "The two variances add up to more than 0.25, which does not happen with success-or-failure outcomes; they can be read as the variances of a continuous outcome.",
    describe: "Between-task variance {sb}, variance of a single trial {sw}, each task costing {c} extra, budget {B}: the narrowest is {k} trials on {n} tasks, plus or minus {h} percentage points; adding trials alone {yes} halve it.",
    can: "can", cannot: "cannot",
    cap: " (the search stops at {kmax} trials per task)",
    empty: "A budget of {B} trials cannot buy two tasks: each task costs {c} extra, so with a single trial it costs {per}, and at least two tasks are needed to see how tasks differ. Raise the budget or lower the cost of a task.",
  },
};

const params = {
  s2b: { kind: "range", label: { en: "Between-task variance", zh: "任务间方差" }, min: 0.001, max: 0.2, default: 0.079, step: 0.001 },
  s2w: { kind: "range", label: { en: "Variance of a single trial (within a task)", zh: "单次试验方差（任务内）" }, min: 0.01, max: 0.25, default: 0.153, step: 0.001 },
  cost: { kind: "range", label: { en: "Cost of one more task (in trials)", zh: "增加一个任务的成本（以试验计）" }, min: 0, max: 50, default: 10, step: 1 },
  budget: { kind: "range", label: { en: "Budget (in trials)", zh: "预算（以试验计）" }, min: 100, max: 3000, default: 900, step: 10 },
} as const;

type P = { s2b: number; s2w: number; cost: number; budget: number };

const half = (n: number, k: number, p: P) => Z95 * Math.sqrt(p.s2b / n + (Number.isFinite(k) ? p.s2w / (n * k) : 0));

function best(p: P) {
  const rows: Array<{ k: number; n: number; h: number }> = [];
  for (let k = 1; k <= KMAX; k++) {
    const n = Math.floor(p.budget / (p.cost + k) + 1e-9);
    if (n < NMIN) break;
    rows.push({ k, n, h: half(n, k, p) });
  }
  let b = rows[0];
  for (const r of rows) if (r.h < b.h - 1e-12) b = r;
  return { ...b, rows };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const b = best(p);
  if (b.rows.length === 0) return { b, kh: null, empty: true, v: { B: p.budget, c: p.cost, per: p.cost + 1 } as Record<string, string | number> };
  const h2 = b.h / 2;
  // Trials alone at n tasks: s2b / n + s2w / (n k) <= (h2 / z)^2.
  const gap = b.n * (h2 / Z95) ** 2 - p.s2b;
  const kh = gap > 0 ? Math.ceil(p.s2w / gap - 1e-9) : null;
  const kc = Math.sqrt((p.cost * p.s2w) / p.s2b);
  const pp = (v: number) => fixed(v * 100, 1);
  const notes = [kc > KMAX ? L.big : "", p.s2b + p.s2w > 0.25 ? L.over : ""].filter(Boolean).join("");
  return {
    b, kh, empty: false,
    v: {
      B: p.budget, c: p.cost, k: b.k, n: b.n, h: pp(b.h), h2: pp(h2), kc: fixed(kc, 2),
      kh: kh ?? "", bkh: kh ? b.n * (p.cost + kh) : "", rk: kh ? fixed((p.cost + kh) / (p.cost + b.k), 1) : "",
      n4: 4 * b.n, b4: 4 * b.n * (p.cost + b.k), fl: pp(half(b.n, Infinity, p)),
      rho: fixed(p.s2b / (p.s2b + p.s2w), 2), note: notes, cap: b.k === KMAX ? tpl(L.cap, { kmax: KMAX }) : "",
      sb: fixed(p.s2b, 3), sw: fixed(p.s2w, 3), yes: kh ? L.can : L.cannot,
    },
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const { b, kh, v, empty } = vars(p, lang);
  const out: string[] = [];
  if (empty) {
    // No integer k buys the two tasks the variance split needs: say so instead of a plot.
    const ro = readoutNum(tpl(L.empty, v), W, 20);
    return svg(W, ro.end + 8, describe(st, lang), g({}, ro.svg));
  }
  const lg = legend(4, 12, W - 8, [
    { kind: "line", color: C.ink3, label: L.iso, width: 1 },
    { kind: "line", color: R.sut, label: L.budget, width: 2.2 },
    { kind: "line", color: R.mark, label: L.halfC, width: 1.8 },
    { kind: "dot", color: R.sut, label: L.best },
  ]);
  out.push(lg.svg);
  const top = 12 + lg.height + 12, h = narrow ? 250 : 300;
  const yt = [2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  const y = log([NMIN, NMAX], [top + h, top]);
  const left = titledLeft({ scale: y, ticks: yt, format: (t: number) => String(t) }, narrow ? 46 : 58), right = W - 14;
  const x = log([1, KMAX], [left, right]);
  const xt = [1, 2, 3, 5, 10, 20, 50].filter((t) => t <= KMAX);
  // The axes go in once the labels have their places (below), so the gridlines stop short
  // of them.
  const axesAt = out.length;
  out.push("");
  const ks = Array.from({ length: 120 }, (_, i) => Math.exp((Math.log(KMAX) * i) / 119));
  const plot: string[] = [];
  // Contours of equal half-width, in points.
  const levels = [1, 2, 3, 5, 8, 12, 20, 30];
  const nOf = (k: number, hh: number) => (Z95 * Z95 * (p.s2b + p.s2w / k)) / (hh * hh);
  const contours = levels.map((lv) => ks.map((k) => [x(k), y(Math.min(NMAX * 4, Math.max(NMIN / 4, nOf(k, lv / 100))))] as [number, number]));
  // Drawn once the labels have their places: the line-only label may sit across a contour,
  // which then stops short of it.
  const contoursAt = plot.length;
  plot.push("");
  // Half of the best half-width, and its floor in tasks.
  const hh2 = b.h / 2;
  const half = ks.map((k) => [x(k), y(Math.min(NMAX * 4, nOf(k, hh2)))] as [number, number]);
  plot.push(el("path", { d: linePath(half), fill: "none", stroke: R.mark, "stroke-width": 1.8 }));
  // The budget.
  const budget = ks.map((k) => [x(k), y(Math.max(NMIN / 4, p.budget / (p.cost + k)))] as [number, number]);
  plot.push(el("path", { d: linePath(budget), fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  // Trials only, from the optimum: a horizontal line to where it meets the halving curve.
  const xEnd = kh ? x(Math.min(KMAX, kh)) : right;
  plot.push(el("line", { x1: x(b.k), x2: xEnd, y1: y(b.n), y2: y(b.n), stroke: R.mark, "stroke-width": 1.3, "stroke-dasharray": "4 3" }));
  if (kh && kh <= KMAX) plot.push(el("circle", { cx: x(kh), cy: y(b.n), r: 4, fill: C.paper, stroke: R.mark, "stroke-width": 1.8 }));

  // Labels keep clear of every curve, the dashed line, the two dots and each other.
  const within = { x0: left + 2, y0: top + 1, x1: right - 1, y1: top + h - 1 };
  const marks = {
    lines: [...contours, half, budget, [[x(b.k), y(b.n)], [xEnd, y(b.n)]] as Array<[number, number]>],
    dots: [[x(b.k), y(b.n), 5], ...(kh && kh <= KMAX ? [[x(kh), y(b.n), 4]] : [])] as Array<[number, number, number]>,
    boxes: [] as Box[],
  };
  const labelsSvg: string[] = [];
  // Name the dashed line only where there is one to name (the optimum can sit at the search
  // cap): above it, else below, sliding right from the optimum; clear of the contours if it
  // can be, else across one, which then stops short of it.
  let trials: string | null = null;
  if (xEnd - x(b.k) >= 50) {
    const spots: Spot[] = [];
    const tw = numWidth(L.trialsOnly);
    for (let tx = x(b.k) + 10; tx <= Math.max(x(b.k) + 10, xEnd - tw); tx += 6) spots.push([Math.min(right - 3 - tw, tx), y(b.n) - 7, "start"], [Math.min(right - 3 - tw, tx), y(b.n) + 15, "start"]);
    const hard = { ...marks, lines: marks.lines.slice(contours.length) };
    const sp = placeLabelSoft(L.trialsOnly, TYPE.small, spots, hard, { lines: contours }, within) ?? spots[0];
    marks.boxes.push(textBox(sp[0], sp[1], L.trialsOnly, TYPE.small, sp[2]));
    trials = text(sp[0], sp[1], L.trialsOnly, { "font-size": TYPE.small, "text-anchor": sp[2], class: "fig-t-muted fig-t-halo" });
  }
  // Each contour is labelled with its half-width next to its own line, nearest the right
  // end where a place is clear; a contour that leaves the plot before the right edge, or
  // has no clear place, goes unlabelled.
  const yAt = (pts: Array<[number, number]>, xx: number) => {
    for (let i = 1; i < pts.length; i++) if (pts[i][0] >= xx) return pts[i - 1][1] + ((xx - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])) * (pts[i][1] - pts[i - 1][1]);
    return pts[pts.length - 1][1];
  };
  const onLine: Array<Box | undefined> = [];
  levels.forEach((lv, i) => {
    const nAt = nOf(KMAX, lv / 100);
    if (!(nAt > NMIN * 1.1 && nAt < NMAX * 0.92)) return;
    const s = String(lv), spots: Spot[] = [];
    for (let xx = right - 3; xx > left + 30; xx -= 8) {
      const cy = yAt(contours[i], xx);
      spots.push([xx, cy - 5, "end"], [xx, cy + 13, "end"], [xx + 4, cy - 5, "start"]);
    }
    let sp = placeLabel(s, TYPE.small, spots, marks, within);
    if (!sp || !clearOf(textBox(sp[0], sp[1], s, TYPE.small, sp[2]), marks)) {
      // Where the contour runs too close to its neighbours for a place beside it, the number
      // sits on the contour, which stops short of it.
      const on: Spot[] = [];
      for (let xx = right - 3; xx > left + 30; xx -= 8) on.push([xx, yAt(contours[i], xx) + 4, "end"]);
      const others = { ...marks, lines: marks.lines.filter((_, j) => j !== i) };
      sp = placeLabel(s, TYPE.small, on, others, within);
      if (!sp || !clearOf(textBox(sp[0], sp[1], s, TYPE.small, sp[2]), others)) return;
      onLine[i] = textBox(sp[0], sp[1], s, TYPE.small, sp[2]);
    }
    marks.boxes.push(textBox(sp[0], sp[1], s, TYPE.small, sp[2]));
    labelsSvg.push(text(sp[0], sp[1], s, { "font-size": TYPE.small, "text-anchor": sp[2], class: "fig-t-muted fig-t-halo fig-t-num" }));
  });
  plot[contoursAt] = contours.flatMap((pts, i) => gapPolyline(pts, [...marks.boxes.slice(0, trials ? 1 : 0), ...(onLine[i] ? [onLine[i]] : [])]).map((pc) => el("path", { d: linePath(pc), fill: "none", stroke: C.ink3, "stroke-width": 0.9 }))).join("");
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, ticks: yt, format: (t) => String(t), title: L.y }),
    ...axisGrid(y, "left", [left, right], { ticks: yt }, marks.boxes),
    axis({ scale: x, orient: "bottom", at: top + h, span: [top, top + h], grid: false, ticks: xt, format: (t) => String(t), title: L.x }),
    ...axisGrid(x, "bottom", [top, top + h], { ticks: xt }, marks.boxes),
  ].join("");
  plot.push(...labelsSvg);
  out.push(el("clipPath", { id: `${st.uid}-c` }, el("rect", { x: left, y: top, width: right - left, height: h })));
  out.push(g({ "clip-path": `url(#${st.uid}-c)` }, ...plot));
  if (trials) out.push(trials);
  out.push(el("circle", { cx: x(b.k), cy: y(b.n), r: 5, fill: R.sut, stroke: C.paper, "stroke-width": 1.6 }));
  // Lower panel: half-width along the budget, one dot per integer k.
  const t2 = top + h + 62, h2 = narrow ? 110 : 130;
  const hs = b.rows.map((r) => r.h * 100);
  const yMax = Math.min(Math.max(...hs), b.h * 100 * 2.2);
  const yb = linear([Math.max(0, b.h * 100 * 0.85 - 0.5), yMax], [t2 + h2, t2]);
  out.push(text(4, t2 - 10, L.y2, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(axis({ scale: yb, orient: "left", at: left, span: [left, right], count: 4, format: (t) => fixed(t, 1) }));
  out.push(axis({ scale: x, orient: "bottom", at: t2 + h2, span: [t2, t2 + h2], ticks: xt, format: (t) => String(t), title: L.x }));
  const lower: string[] = [];
  for (const r of b.rows) {
    if (r.h * 100 > yMax) continue;
    lower.push(el("circle", { cx: x(r.k), cy: yb(r.h * 100), r: r.k === b.k ? 4.6 : 2.6, fill: r.k === b.k ? R.sut : C.ink3, stroke: C.paper, "stroke-width": 1 }));
  }
  out.push(el("clipPath", { id: `${st.uid}-c2` }, el("rect", { x: left - 6, y: t2 - 6, width: right - left + 12, height: h2 + 12 })));
  out.push(g({ "clip-path": `url(#${st.uid}-c2)` }, ...lower));
  const ro = readoutNum(single(tpl(kh ? L.readYes : L.readNo, v)), W, t2 + h2 + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

/** "1 trials" reads "1 trial"; the Chinese has no plural. */
const single = (s: string) => s.replace(/(?<a>^|[^\d.,])1 (?<b>trial|task)s\b/g, "$<a>1 $<b>");

function describe(st: State<P>, lang: Lang): string {
  const r = vars(st.p, lang);
  return single(tpl(r.empty ? labels[lang].empty : labels[lang].describe, r.v));
}

export default defineFigure({
  name: "c15-alloc",
  title: { en: "Dividing a fixed budget between tasks and trials", zh: "固定预算下任务数与试验次数的分配" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    cheapTasks: (p) => ({ ...p, cost: 0 }),
    dearTasks: (p) => ({ ...p, cost: 40, budget: 2500 }),
    alike: (p) => ({ ...p, s2b: 0.01, s2w: 0.2, cost: 1 }),
  },
});
