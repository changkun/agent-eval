// Continuous outcomes, task by task, from the companion data (simulated). Top: one row
// per task, sorted by the task's mean; dots are the trials (final funds of the
// long-running business agent, or the two experts' mean score of the research agent),
// a tick is the task's mean. Bottom: the per-task means as dots, their mean, the t
// interval and the bootstrap interval over tasks, the median, and the generator's true
// value dashed. Bankruptcies pull single trials far down; the task mean absorbs part of
// that, and the interval is taken over the 20 task means. Infrastructure failures are
// left out, as in code/stats/intervals.py.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { dataset } from "./lib/dataset.ts";
import { bootMeans, percentile, readoutNum, tInterval, wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { rng } from "./lib/sim.ts";

const labels = {
  zh: {
    rowsOps: "每一行是一个情景配置，点是各次试验的期末资金，竖线是这个情景的平均",
    rowsRes: "每一行是一个课题，点是各次试验两名专家的平均分，竖线是这个课题的平均",
    xOps: "期末资金（模拟数据，起始资金 1,000）", xRes: "两名专家评分的平均（1 到 5 分，模拟数据）",
    means: "20 个任务的平均，每个点是一个任务",
    t: "t 区间", boot: "自助法区间", median: "中位数", truth: "生成模型的真值",
    read: "{sys}：{n} 个任务的平均 {mean}，t 区间 {tlo} 到 {thi}，对任务的自助法区间 {blo} 到 {bhi}；任务平均的中位数 {med}，生成模型的真值 {truth}。单次试验最低 {min}，{low} 次试验低于 {cut}。",
    lowOps: "1,000（起始资金）", lowRes: "2 分",
    describe: "随书模拟数据，{proj} {sys}：{n} 个任务的平均 {mean}，t 区间 {tlo} 到 {thi}，自助法区间 {blo} 到 {bhi}，中位数 {med}，真值 {truth}。",
  },
  en: {
    rowsOps: "One row per scenario; dots are the final funds of its trials, the tick is their mean",
    rowsRes: "One row per topic; dots are the mean expert scores of its trials, the tick is their mean",
    xOps: "Final funds (simulated; starting funds 1,000)", xRes: "Mean of two experts' scores (1 to 5, simulated)",
    means: "Means of the 20 tasks, one dot per task",
    t: "t interval", boot: "bootstrap interval", median: "median", truth: "generator's true value",
    read: "{sys}: mean over {n} tasks {mean}, t interval {tlo} to {thi}, bootstrap over tasks {blo} to {bhi}; median of the task means {med}, true value {truth}. Lowest single trial {min}; {low} trials below {cut}.",
    lowOps: "1,000 (the starting funds)", lowRes: "2 points",
    describe: "Companion data (simulated), {proj} {sys}: mean over {n} tasks {mean}, t interval {tlo} to {thi}, bootstrap {blo} to {bhi}, median {med}, truth {truth}.",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "operations", control: "buttons",
    options: [
      { value: "operations", label: { en: "Long-running business", zh: "长期经营" } },
      { value: "research", label: { en: "Open-ended research", zh: "开放式研究" } },
    ],
  },
  system: {
    kind: "choice", label: { en: "System", zh: "被测系统" }, default: "M3-H1", control: "buttons",
    options: ["M1-H1", "M2-H1", "M3-H1"].map((v) => ({ value: v, label: { en: v, zh: v } })),
  },
} as const;

type P = { project: "operations" | "research"; system: string };

type Row = Record<string, string | number | null>;

function data(p: P) {
  const d = dataset(p.project);
  const rows = (d.trials.rows as Row[]).filter((r) => r.system === p.system && r.infra_error === null);
  const val = (r: Row): number | null => {
    if (p.project === "operations") return r.final_funds as number;
    const a = r.expert_1 as number | null, b = r.expert_2 as number | null;
    return a === null || b === null ? null : (a + b) / 2;
  };
  const byTask = new Map<string, number[]>();
  for (const r of rows) {
    const v = val(r);
    if (v === null) continue;
    const t = r.task as string;
    if (!byTask.has(t)) byTask.set(t, []);
    byTask.get(t)!.push(v);
  }
  const tasks = [...byTask.entries()].map(([task, xs]) => ({ task, xs, m: xs.reduce((a, b) => a + b, 0) / xs.length }));
  tasks.sort((a, b) => a.m - b.m);
  const means = tasks.map((t) => t.m);
  const mean = means.reduce((a, b) => a + b, 0) / means.length;
  const sorted = means.slice().sort((a, b) => a - b);
  const med = (sorted[(sorted.length - 1) >> 1] + sorted[sorted.length >> 1]) / 2;
  const boot = percentile(bootMeans(rng(1414), means, 2000));
  const sys = (d.truth.systems as Record<string, Record<string, number>>)[p.system];
  const truth = p.project === "operations" ? sys.expected_final : sys.expert_mean;
  const all = tasks.flatMap((t) => t.xs);
  const cut = p.project === "operations" ? 1000 : 2;
  return { tasks, means, mean, med, t: tInterval(means), boot, truth, min: Math.min(...all), low: all.filter((v) => v < cut).length };
}

// One axis for the three systems of the business project, so they can be compared.
let OPS_MAX = 0;
function opsMax(): number {
  if (!OPS_MAX) {
    const v = (dataset("operations").trials.rows as Row[]).filter((r) => r.infra_error === null).map((r) => r.final_funds as number);
    OPS_MAX = Math.ceil(Math.max(...v) / 1000) * 1000;
  }
  return OPS_MAX;
}

function fmt(p: P, v: number): string {
  return p.project === "operations" ? Math.round(v).toLocaleString("en-US") : fixed(v, 2);
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const s = data(p);
  const f = (v: number) => fmt(p, v);
  return {
    proj: p.project === "operations" ? (lang === "zh" ? "长期经营" : "long-running business") : (lang === "zh" ? "开放式研究" : "open-ended research"),
    sys: p.system, n: s.tasks.length, mean: f(s.mean), tlo: f(s.t[0]), thi: f(s.t[1]), blo: f(s.boot[0]), bhi: f(s.boot[1]),
    med: f(s.med), truth: f(s.truth), min: f(s.min), low: s.low, cut: p.project === "operations" ? L.lowOps : L.lowRes,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const s = data(p);
  const ops = p.project === "operations";
  const dom: [number, number] = ops ? [0, opsMax()] : [1, 5];
  const left = 12, right = W - 12;
  const x = linear(dom, [left, right]);
  const out: string[] = [];
  let y = 4;
  for (const ln of wrapNum(ops ? L.rowsOps : L.rowsRes, W - 8, TYPE.small)) {
    out.push(text(4, y + 10, ln, { "font-size": TYPE.small, class: "fig-t-muted" }));
    y += 15;
  }
  y += 7;
  const rowH = narrow ? 10 : 12;
  s.tasks.forEach((t, i) => {
    const yy = y + i * rowH + rowH / 2;
    out.push(el("line", { x1: left, x2: right, y1: yy, y2: yy, stroke: C.grid, "stroke-width": 0.6 }));
    for (const v of t.xs) out.push(el("circle", { cx: x(v), cy: yy, r: 2.3, fill: R.sut, opacity: 0.7 }));
    out.push(el("line", { x1: x(t.m), x2: x(t.m), y1: yy - rowH / 2 + 1, y2: yy + rowH / 2 - 1, stroke: C.ink, "stroke-width": 1.6 }));
  });
  y += s.tasks.length * rowH + 4;
  // The expert scale has whole points only; finer ticks would print the same number twice.
  const ticksX = ops ? { count: narrow ? 4 : 6 } : { ticks: [1, 2, 3, 4, 5] };
  out.push(axis({ scale: x, orient: "bottom", at: y, span: [y, y], format: (v) => (ops ? (v / 1000).toFixed(0) + "k" : fixed(v, 0)), ...ticksX }));
  y += 34;
  out.push(text(4, y + 10, L.means, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 22;
  // Per-task means as a strip.
  for (const m of s.means) out.push(el("circle", { cx: x(m), cy: y + 6, r: 3.2, fill: R.sut, opacity: 0.8 }));
  y += 22;
  const rowsI: Array<[string, [number, number], string, string | undefined]> = [[L.t, s.t, R.s2, "5 3"], [L.boot, s.boot, R.sut, undefined]];
  for (const [name, [lo, hi], c, dash] of rowsI) {
    out.push(el("line", { x1: x(lo), x2: x(hi), y1: y, y2: y, stroke: c, "stroke-width": 2.4, "stroke-dasharray": dash }));
    for (const xx of [x(lo), x(hi)]) out.push(el("line", { x1: xx, x2: xx, y1: y - 4, y2: y + 4, stroke: c, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(s.mean), cy: y, r: 3, fill: c }));
    const lx = x(hi) + 8;
    const fits = lx + measure(name, TYPE.small) < right;
    out.push(text(fits ? lx : x(lo) - 8, y + 4, name, { "font-size": TYPE.small, "text-anchor": fits ? "start" : "end", class: "fig-t-muted fig-t-halo" }));
    y += 16;
  }
  const top = y - 16 * rowsI.length - 30;
  out.push(el("line", { x1: x(s.truth), x2: x(s.truth), y1: top, y2: y - 6, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(el("path", { d: `M${x(s.med)},${top + 14}l-4,-7h8z`, fill: R.s2 }));
  out.push(axis({ scale: x, orient: "bottom", at: y, span: [y, y], title: ops ? L.xOps : L.xRes, format: (v) => (ops ? (v / 1000).toFixed(0) + "k" : fixed(v, 0)), ...ticksX }));
  // Key: the dashed true value and the median's triangle.
  const ky = y + 52;
  out.push(el("line", { x1: 4, x2: 22, y1: ky - 4, y2: ky - 4, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(text(28, ky, L.truth, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const mx = 28 + measure(L.truth, TYPE.small) + 22;
  out.push(el("path", { d: `M${mx + 5},${ky - 1}l-5,-7h10z`, fill: R.s2 }));
  out.push(text(mx + 16, ky, L.median, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, ky + 26);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c14-skew",
  title: { en: "Continuous outcomes by task", zh: "按任务看连续结果" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    m1: (p) => ({ ...p, system: "M1-H1" }),
    research: (p) => ({ ...p, project: "research", system: "M1-H1" }),
  },
});
