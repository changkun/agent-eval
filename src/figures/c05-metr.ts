// The same measurement supports different conclusions for different decisions. Each
// point is one model's 50% time horizon on METR's combined TH1.1 and TH2 tasks, by the
// model's release date, with METR's 80% (thick) and 95% (thin) intervals; a hollow
// point is a model METR did not count as frontier. The data are METR's own (the JSON
// behind Figure 10 of its November 2026 report, metr2026ai). The reader sets a
// threshold in hours, which is hypothetical (METR gives none), and picks a decision:
// to argue that the 50% horizon lies below the threshold (tasks of that length succeed
// less than half the time), the interval's upper end must lie below it; to establish
// that the horizon lies above it, the lower end must lie above it.
// Points whose interval supports the chosen conclusion are drawn in the accent color.
// Two dotted lines mark the longest task in TH1.1 (30 h) and in the combined suite
// (200 h); estimates near them have upper ends far beyond any task in the suite.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { log, linear } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, gapLines, placeLabelSoft, textBox, type Box, type Obstacles, type Spot } from "./lib/charts.ts";
import { readoutNum } from "./lib/intervals.ts";

// model, release date, frontier, horizon, 95% low, 95% high, 80% low, 80% high (hours)
type Row = [string, string, boolean, number, number, number, number, number];
const DATA: Row[] = [
  ["GPT-4o", "2024-05-13", true, 0.1185, 0.0636, 0.2255, 0.0770, 0.1787],
  ["o1", "2024-12-05", true, 0.5875, 0.2611, 1.1012, 0.3514, 0.8976],
  ["GPT-5", "2025-08-07", true, 3.0093, 1.6313, 5.5743, 1.9994, 4.4391],
  ["Claude Opus 4.5", "2025-11-24", true, 4.59, 2.41, 8.52, 2.99, 6.88],
  ["Claude Opus 4.6", "2026-02-05", true, 6.40, 3.22, 12.16, 4.09, 9.66],
  ["GPT-5.4", "2026-03-05", false, 5.94, 3.32, 9.87, 4.11, 8.37],
  ["Claude Opus 4.7", "2026-04-16", true, 8.38, 4.30, 15.63, 5.47, 12.51],
  ["GPT-5.5", "2026-04-23", true, 11.07, 6.10, 18.61, 7.74, 15.60],
  ["Claude Opus 4.8", "2026-05-28", true, 11.84, 6.12, 21.14, 7.79, 17.13],
  ["Claude Fable 5", "2026-06-09", true, 15.58, 8.91, 32.32, 10.95, 23.23],
  ["GPT-5.6 Sol", "2026-07-09", false, 11.94, 6.56, 20.65, 8.10, 16.93],
  ["Claude Opus 5", "2026-07-24", true, 19.91, 9.45, 86.25, 11.64, 39.77],
  ["Claude Fable 5.1", "2026-09-01", true, 30.21, 11.98, 307.73, 14.54, 87.11],
  ["GPT-6 Astra", "2026-09-03", true, 40.27, 13.19, 2645.02, 16.67, 188.65],
  ["Claude Opus 5.5", "2026-09-22", false, 38.96, 11.91, 1252.94, 15.54, 173.80],
];
// METR's fitted frontier trend: 8.08965 min on 2024-05-13 to 1643.2 min on 2026-09-03.
const TREND: [string, number][] = [["2024-05-13", 8.08965 / 60], ["2026-09-03", 1643.2 / 60]];
const LIMITS = [30, 200]; // longest task, hours: TH1.1; TH1.1 and TH2

function year(d: string): number {
  const [y, m, day] = d.split("-").map(Number);
  const t = Date.UTC(y, m - 1, day), t0 = Date.UTC(y, 0, 1), t1 = Date.UTC(y + 1, 0, 1);
  return y + (t - t0) / (t1 - t0);
}

const labels = {
  zh: {
    y: "50% 时间跨度（小时，对数刻度）", x: "模型发布日期",
    frontier: "前沿模型", other: "非前沿模型", i80: "80% 区间", i95: "95% 区间",
    trend: "METR 拟合的趋势", thr: "阈值 {t} 小时（假设）", thrShort: "阈值 {t} 小时",
    lim30: "TH1.1 最长任务 30 小时", lim200: "合并任务集最长 200 小时",
    sep: "、", none: "没有",
    readLow: "决策：论证 50% 时间跨度低于阈值，即 {t} 小时的任务做成的机会不到一半，要求 95% 区间的上端低于阈值。阈值是为说明而设的，METR 没有给出以小时计的危险线。能支持这一结论的有 {k} 个模型：{yes}。区间跨过阈值、两种结论都支持不了的有 {m} 个。",
    readHigh: "决策：确认 50% 时间跨度高于阈值，即 {t} 小时的任务做成的机会超过一半，要求 95% 区间的下端高于阈值。阈值是为说明而设的，METR 没有给出以小时计的危险线。能支持这一结论的有 {k} 个模型：{yes}。区间跨过阈值、两种结论都支持不了的有 {m} 个。",
    describe: "METR 测得的 15 个模型的 50% 时间跨度及其区间，按发布日期排列。阈值设为 {t} 小时（假设）时，{k} 个模型的区间支持所选的结论，{m} 个模型的区间跨过阈值。最新几个模型的区间上端远远超出任务集里最长的任务。",
  },
  en: {
    y: "50% time horizon (hours, log scale)", x: "Model release date",
    frontier: "Frontier model", other: "Not frontier", i80: "80% interval", i95: "95% interval",
    trend: "METR's fitted trend", thr: "Threshold {t} h (hypothetical)", thrShort: "Threshold {t} h",
    lim30: "Longest TH1.1 task, 30 h", lim200: "Longest task in combined set, 200 h",
    sep: ", ", none: "none",
    readLow: "Decision: argue that the 50% horizon is below the threshold, i.e. {t}-hour tasks succeed less than half the time, which needs the upper end of the 95% interval below the threshold. The threshold is set for illustration; METR gives no danger line in hours. {k} models support this: {yes}. {m} intervals straddle the threshold and support neither conclusion.",
    readHigh: "Decision: establish that the 50% horizon is above the threshold, i.e. {t}-hour tasks succeed more than half the time, which needs the lower end of the 95% interval above it. The threshold is set for illustration; METR gives no danger line in hours. {k} models support this: {yes}. {m} intervals straddle the threshold and support neither conclusion.",
    describe: "METR's 50% time horizons of 15 models with their intervals, by release date. With a hypothetical threshold of {t} h, {k} models' intervals support the chosen conclusion and {m} straddle the threshold. The newest models' upper ends lie far beyond the longest task in the set.",
  },
};

const params = {
  decision: {
    kind: "choice", label: { en: "Decision", zh: "要支持的决策" }, default: "below", control: "buttons",
    options: [
      { value: "below", label: { en: "Argue below the threshold", zh: "论证低于阈值" } },
      { value: "above", label: { en: "Establish above it", zh: "确认高于阈值" } },
    ],
  },
  thr: { kind: "range", label: { en: "Threshold (hypothetical)", zh: "阈值（假设）" }, min: 1, max: 300, default: 8, scale: "log", unit: { en: "h", zh: "小时" } },
} as const;

type P = { decision: string; thr: number };

const fmtH = (v: number) => (v >= 10 ? String(Math.round(v)) : v >= 1 ? v.toFixed(1).replace(/\.0$/, "") : v.toFixed(2));

function verdict(p: P): { yes: Row[]; mid: Row[] } {
  const yes: Row[] = [], mid: Row[] = [];
  for (const r of DATA) {
    const ok = p.decision === "below" ? r[5] < p.thr : r[4] > p.thr;
    const no = p.decision === "below" ? r[4] > p.thr : r[5] < p.thr;
    if (ok) yes.push(r); else if (!no) mid.push(r);
  }
  return { yes, mid };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], v = verdict(p);
  return { t: fmtH(p.thr), k: v.yes.length, m: v.mid.length, yes: v.yes.length ? v.yes.map((r) => r[0]).join(L.sep) : L.none };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.frontier },
    { kind: "ring", color: R.sut, label: L.other },
    { kind: "line", color: R.sut, label: L.i80, width: 3.2, opacity: 0.75 },
    { kind: "line", color: R.sut, label: L.i95, width: 1.2, opacity: 0.6 },
    { kind: "dash", color: C.ink3, label: L.trend },
  ]);
  const top = 14 + lg.height + 8;
  const H = narrow ? 250 : 300;
  const y = log([0.05, 3000], [top + H, top]);
  const fmtTick = (v: number) => String(v);
  const left = titledLeft({ scale: y, count: 5, format: fmtTick }, narrow ? 40 : 52);
  const right = W - (narrow ? 8 : 14);
  const x = linear([2024.25, 2026.9], [left + 6, right - 6]);
  const yCap = (v: number) => y(Math.min(3000, Math.max(0.05, v)));
  const out: string[] = [lg.svg];
  const ticks = narrow ? [2024.5, 2025.5, 2026.5] : [2024.5, 2025, 2025.5, 2026, 2026.5];
  const fmtX = (v: number) => `${Math.floor(v)}-${v % 1 > 0.25 ? "07" : "01"}`;
  // The axes and the flat lines go in once the labels have their places (below): the
  // gridlines stop short of every label, the flat lines of a label with no other place.
  const axesAt = out.length;
  out.push("");
  const linesAt = out.length;
  out.push("");
  const trend: Array<[number, number]> = [[x(year(TREND[0][0])), y(TREND[0][1])], [x(year(TREND[1][0])), y(TREND[1][1])]];
  out.push(el("line", { x1: trend[0][0], y1: trend[0][1], x2: trend[1][0], y2: trend[1][1], stroke: C.ink3, "stroke-width": 1.3, "stroke-dasharray": "5 4" }));
  const thrAt = out.length;
  out.push("");
  const ty = y(p.thr);
  const v = verdict(p);
  const yes = new Set(v.yes.map((r) => r[0]));
  const hard: Obstacles = { lines: [trend], dots: [], boxes: [] };
  for (const r of DATA) {
    const px = x(year(r[1]));
    const col = yes.has(r[0]) ? R.sut : C.ink3;
    out.push(el("line", { x1: px, x2: px, y1: yCap(r[4]), y2: yCap(r[5]), stroke: col, "stroke-width": 1.2, opacity: 0.6 }));
    out.push(el("line", { x1: px, x2: px, y1: yCap(r[6]), y2: yCap(r[7]), stroke: col, "stroke-width": 3.2, opacity: 0.75, "stroke-linecap": "round" }));
    out.push(r[2]
      ? el("circle", { cx: px, cy: y(r[3]), r: 4, fill: col, stroke: C.paper, "stroke-width": 1.4 })
      : el("circle", { cx: px, cy: y(r[3]), r: 3.6, fill: C.paper, stroke: col, "stroke-width": 1.8 }));
    hard.lines!.push([[px, yCap(r[4])], [px, yCap(r[5])]]);
    hard.boxes!.push({ x0: px - 1.6, y0: Math.min(yCap(r[6]), yCap(r[7])) - 1.6, x1: px + 1.6, y1: Math.max(yCap(r[6]), yCap(r[7])) + 1.6 });
    hard.dots!.push([px, y(r[3]), 4.7]);
  }
  // The longest tasks in the suites and the threshold: flat lines, each label above its
  // line at the left (under it when another line or a mark is in the way).
  const flats: Array<[number, string, string, number]> = [[y(LIMITS[0]), C.ink3, "1.5 3", 1.2], [y(LIMITS[1]), C.ink3, "1.5 3", 1.2], [ty, R.mark, "6 3", 1.6]];
  const placed: Box[] = [];
  const labs: string[] = [];
  const put = (s: string, spots: Spot[], soft: Obstacles, attrs: Record<string, string | number>) => {
    const at = placeLabelSoft(s, TYPE.small, spots, hard, soft, { x0: left + 1, y0: top, x1: right, y1: top + H - 1 }) ?? spots[0];
    const b = textBox(at[0], at[1], s, TYPE.small, at[2]);
    hard.boxes!.push(b); placed.push(b);
    labs.push(text(at[0], at[1], s, { "font-size": TYPE.small, "text-anchor": at[2], ...attrs }));
  };
  const others = (i: number): Obstacles => ({ lines: flats.filter((_, j) => j !== i).map(([fy]): Array<[number, number]> => [[left, fy], [right, fy]]) });
  [L.lim30, L.lim200].forEach((s, i) => {
    const fy = flats[i][0];
    put(s, [[left + 6, fy - 4, "start"], [left + 6, fy + 13, "start"]], others(i), { class: "fig-t-halo", fill: C.ink2 });
  });
  // The threshold's label starts between o1 and GPT-5, where no model sits at any height; it
  // goes under the line when the line is near one of the task-limit lines, whose labels sit
  // above them at the left; else it moves along the line to a clear place.
  const nearLimit = LIMITS.some((v) => Math.abs(Math.log(p.thr / v)) < 0.5);
  const thrLabel = narrow ? tpl(L.thrShort, { t: fmtH(p.thr) }) : tpl(L.thr, { t: fmtH(p.thr) });
  const tSpots: Spot[] = [];
  for (const yr of [2025.0, 2024.75, 2025.25, 2025.5, 2025.75, 2026.0]) {
    for (const dy of nearLimit ? [13, -5] : [-5, 13]) tSpots.push([x(yr), ty + dy, "start"]);
  }
  put(thrLabel, tSpots, others(2), { class: "fig-t-halo", fill: R.mark });
  // Name the first model and the widest interval, where there is room.
  if (!narrow) {
    const first = DATA[0], astra = DATA[13];
    const fx = x(year(first[1])), fy = y(first[3]), ax = x(year(astra[1])), ay = yCap(astra[5]);
    const soft = others(-1);
    put(first[0], [[fx + 8, fy + 4, "start"], [fx + 8, fy - 8, "start"], [fx + 8, fy + 16, "start"], [fx, fy - 10, "middle"], [fx, fy + 18, "middle"]], soft, { class: "fig-t-muted fig-t-halo" });
    put(astra[0], [[ax - 8, ay + 12, "end"], [ax - 8, ay + 24, "end"], [ax - 8, ay, "end"], [ax, ay + 14, "middle"]], soft, { class: "fig-t-muted fig-t-halo" });
  }
  out.push(...labs);
  const flat = ([fy, color, dash, sw]: [number, string, string, number]) => gapLines([[left, fy, right, fy]], placed, { stroke: color, "stroke-width": sw, "stroke-dasharray": dash }).join("");
  out[linesAt] = flat(flats[0]) + flat(flats[1]);
  out[thrAt] = flat(flats[2]);
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, title: L.y, format: fmtTick }),
    ...axisGrid(y, "left", [left, right], {}, placed),
    axis({ scale: x, orient: "bottom", at: top + H, span: [top, top + H], grid: false, title: L.x, ticks, format: fmtX }),
    ...axisGrid(x, "bottom", [top, top + H], { ticks }, placed),
  ].join("");
  const ro = readoutNum(tpl(p.decision === "below" ? L.readLow : L.readHigh, vars(p, lang)), W, top + H + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c05-metr",
  title: { en: "One measurement, two decisions", zh: "同一组测量，两种决策" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
