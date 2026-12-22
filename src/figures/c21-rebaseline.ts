// Re-baselining when a hosted model snapshot is retired, on the book's simulated
// companion data. The old snapshot M1 is replaced by M2; within the notice window both
// run on an anchor set (the first n tasks, k trials each) under each agent harness. A
// row is the paired shift M2 minus M1 for one harness, with its 95% t interval over the
// anchor tasks (a task's value is the mean of its first k trials, infrastructure
// failures left out, main design only, as code/stats/compare.py computes); the last row
// is the difference between the two shifts, task by task. Hollow circles are the same
// estimates on all 60 tasks with 5 trials. In the coding data the shift has opposite
// signs under the two harnesses, so one bridge measured on one system does not carry
// over to another. The data are simulated (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { PhiInv } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, gapLines, textBox } from "./lib/charts.ts";

type Proj = "coding" | "travel";
const NS = [20, 30, 60] as const;
const KS = [1, 3, 5] as const;

// Per-task mean of the first k trials of one system, main design, infrastructure
// failures left out.
function taskMeans(project: Proj, system: string, k: number): Map<string, number> {
  const d = dataset(project);
  const sum = new Map<string, [number, number]>();
  for (const r of d.trials.rows as Record<string, unknown>[]) {
    if (r.system !== system || r.infra_error || Number(r.trial) > k) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    const a = sum.get(r.task as string) ?? [0, 0];
    a[0] += Number(r.success); a[1] += 1; sum.set(r.task as string, a);
  }
  return new Map([...sum].map(([t, [s, n]]) => [t, s / n]));
}

// Student t quantile (Cornish-Fisher, as in c17-paired).
function tq(p: number, v: number): number {
  const z = PhiInv(p), z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * v) + (5 * z5 + 16 * z3 + 3 * z) / (96 * v * v) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * v ** 3);
}

interface Est { m: number; lo: number; hi: number; n: number }
function tInt(d: number[]): Est {
  const n = d.length, m = d.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1));
  const h = tq(0.975, n - 1) * sd / Math.sqrt(n);
  return { m, lo: m - h, hi: m + h, n };
}

interface Three { h1: Est; h2: Est; diff: Est }
const memo = new Map<string, Three>();
function estimates(project: Proj, n: number, k: number): Three {
  const key = `${project}-${n}-${k}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const a1 = taskMeans(project, "M1-H1", k), b1 = taskMeans(project, "M2-H1", k);
  const a2 = taskMeans(project, "M1-H2", k), b2 = taskMeans(project, "M2-H2", k);
  const tasks = [...new Set((dataset(project).tasks.rows as Record<string, unknown>[]).map((t) => t.task as string))].sort().slice(0, n);
  const d1: number[] = [], d2: number[] = [], dd: number[] = [];
  for (const t of tasks) {
    const x1 = a1.has(t) && b1.has(t) ? (b1.get(t) as number) - (a1.get(t) as number) : undefined;
    const x2 = a2.has(t) && b2.has(t) ? (b2.get(t) as number) - (a2.get(t) as number) : undefined;
    if (x1 !== undefined) d1.push(x1);
    if (x2 !== undefined) d2.push(x2);
    if (x1 !== undefined && x2 !== undefined) dd.push(x1 - x2);
  }
  const out = { h1: tInt(d1), h2: tInt(d2), diff: tInt(dd) };
  memo.set(key, out);
  return out;
}

// One axis per project, wide enough for every anchor design, so moving the controls
// shows intervals shrinking against a fixed scale.
function domain(project: Proj): [number, number] {
  let m = 0;
  for (const n of NS) for (const k of KS) {
    const e = estimates(project, n, k);
    for (const x of [e.h1, e.h2, e.diff]) m = Math.max(m, Math.abs(x.lo), Math.abs(x.hi));
  }
  const lim = Math.ceil(m * 10) / 10;
  return [-lim, lim];
}

const labels = {
  zh: {
    title: "旧快照下线前，用锚定集测出换快照的差",
    est: "锚定集上的差与 95% 区间", full: "全部 60 个任务 × 5 次试验的估计",
    rowH1: "配 H1：M1 换成 M2", rowH2: "配 H2：M1 换成 M2", rowDiff: "两个差之差（H1 减 H2）",
    axis: "差：新快照减旧快照（百分点）",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目",
    read: "{name}（模拟数据），锚定集 {n} 个任务 × 每个任务 {k} 次试验。{lost}旧快照 M1 换成 M2：配 H1 时成功率变化 {m1}，95% 区间 [{lo1}, {hi1}]；配 H2 时 {m2}，[{lo2}, {hi2}]；两个变化逐任务相减（H1 减 H2）平均 {md}，[{lod}, {hid}]。空心圆是全部 60 个任务、每个 5 次试验的估计：H1 {f1}，H2 {f2}。",
    lost: "基础设施错误的试验不计（真实评估里要重做），有效配对的任务：H1 {a} 个，H2 {b} 个，两差之差 {c} 个。",
    describe: "{name}的模拟数据中，旧模型快照 M1 换成 M2，在 {n} 个任务、每个任务 {k} 次试验的锚定集上配对比较。{lost}配 H1 的差 {m1}（95% 区间 {lo1} 到 {hi1} 个百分点），配 H2 的差 {m2}（{lo2} 到 {hi2}），两者之差 {md}（{lod} 到 {hid}）。",
  },
  en: {
    title: "Measuring the shift of a snapshot swap on an anchor set before the old snapshot retires",
    est: "Shift on the anchor set, 95% interval", full: "Estimate on all 60 tasks × 5 trials",
    rowH1: "With H1: M1 to M2", rowH2: "With H2: M1 to M2", rowDiff: "Difference of the shifts (H1 − H2)",
    axis: "Shift: new snapshot minus old (points)",
    name_coding: "coding project", name_travel: "travel project",
    read: "Simulated data of the {name}, anchor set of {n} tasks × {k} trials each. {lost}Old snapshot M1 replaced by M2: with H1 the success rate moves {m1}, 95% interval [{lo1}, {hi1}]; with H2 {m2}, [{lo2}, {hi2}]; the task-by-task difference of the shifts (H1 − H2) averages {md}, [{lod}, {hid}]. Hollow circles are the estimates on all 60 tasks with 5 trials each: H1 {f1}, H2 {f2}.",
    lost: "Infrastructure-error trials are left out (a real evaluation reruns them); tasks with a valid pair: H1 {a}, H2 {b}, difference {c}. ",
    describe: "In the {name}'s simulated data, replacing model snapshot M1 by M2 and comparing paired on an anchor set of {n} tasks with {k} trials each. {lost}Shift with H1 {m1} (95% interval {lo1} to {hi1} points), with H2 {m2} ({lo2} to {hi2}), difference {md} ({lod} to {hid}).",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
    ],
  },
  n: {
    kind: "choice", label: { en: "Anchor tasks", zh: "锚定集的任务数" }, default: 60, control: "buttons",
    options: NS.map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
  k: {
    kind: "choice", label: { en: "Trials per task", zh: "每个任务的试验次数" }, default: 5, control: "buttons",
    options: KS.map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
} as const;

type P = { project: Proj; n: number; k: number };

const pt = (v: number, sign = true) => `${sign ? (v >= 0 ? "+" : "−") : v < 0 ? "−" : ""}${Math.abs(v * 100).toFixed(1)}`;

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const e = estimates(p.project, p.n, p.k), f = estimates(p.project, 60, 5);
  return {
    name: L[`name_${p.project}`], n: p.n, k: p.k,
    m1: pt(e.h1.m), lo1: pt(e.h1.lo), hi1: pt(e.h1.hi),
    m2: pt(e.h2.m), lo2: pt(e.h2.lo), hi2: pt(e.h2.hi),
    md: pt(e.diff.m), lod: pt(e.diff.lo), hid: pt(e.diff.hi),
    f1: pt(f.h1.m), f2: pt(f.h2.m),
    // With one trial per task, a task whose only trial was an infrastructure error has
    // no value, so fewer tasks are paired than the anchor set holds; say how many.
    lost: Math.min(e.h1.n, e.h2.n, e.diff.n) < p.n ? tpl(L.lost, { a: e.h1.n, b: e.h2.n, c: e.diff.n }) : "",
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 560;
  const out: string[] = [];
  const lg = legend(4, 14, W - 8, [
    { kind: "line", color: R.sut, label: L.est, width: 2.6 },
    { kind: "ring", color: C.ink2, label: L.full },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 10;
  const e = estimates(p.project, p.n, p.k), f = estimates(p.project, 60, 5);
  const dom = domain(p.project);
  const labW = narrow ? 0 : 168;
  // On a phone the outer tick labels need room inside the SVG.
  const xl = narrow ? 18 : 8 + labW, xr = narrow ? W - 18 : W - 12;
  const xs = linear(dom, [xl, xr]);
  const rowGap = narrow ? 50 : 38;
  const rows: [string, Est, Est, string][] = [
    [L.rowH1, e.h1, f.h1, R.sut], [L.rowH2, e.h2, f.h2, R.sut], [L.rowDiff, e.diff, f.diff, C.ink2],
  ];
  const y0 = top + (narrow ? 26 : 16);
  const H = (rows.length - 1) * rowGap + (narrow ? 26 : 32);
  // On a phone the row names sit above their rows, inside the plot: the gridlines and the
  // zero line stop short of them.
  const nameBoxes = narrow ? rows.map(([name], i) => textBox(xl, y0 + i * rowGap - 12, name)) : [];
  out.push(...axisGrid(xs, "bottom", [top, y0 + H], { count: narrow ? 5 : 7 }, nameBoxes));
  out.push(axis({ scale: xs, orient: "bottom", at: y0 + H, span: [top, y0 + H], grid: false, title: L.axis, count: narrow ? 5 : 7, format: (v) => `${v < -1e-9 ? "−" : ""}${Math.abs(Math.round(v * 100))}` }));
  out.push(...gapLines([[xs(0), top, xs(0), y0 + H]], nameBoxes, { stroke: C.ink3, "stroke-width": 1 }));
  rows.forEach(([name, est, full, color], i) => {
    const y = y0 + i * rowGap;
    // On a phone the row names sit above their rows, inside the plot where the grid
    // and zero lines run (stopped short of them above).
    if (narrow) out.push(text(xl, y - 12, name, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
    else out.push(text(8, y + 4, name, { "font-size": TYPE.small, class: "fig-t-muted" }));
    out.push(el("line", { x1: xs(est.lo), x2: xs(est.hi), y1: y, y2: y, stroke: color, "stroke-width": 2.6 }));
    out.push(el("circle", { cx: xs(est.m), cy: y, r: 4.5, fill: color, stroke: C.paper, "stroke-width": 1.4 }));
    out.push(el("circle", { cx: xs(full.m), cy: y, r: 4, fill: "none", stroke: C.ink2, "stroke-width": 1.4 }));
  });
  const endY = y0 + H + 54;
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, endY);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 4), describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c21-rebaseline",
  title: { en: labels.en.title, zh: labels.zh.title },
  labels,
  params,
  snapshots: {
    small: (p) => ({ ...p, n: 20, k: 3 }),
    travel: (p) => ({ ...p, project: "travel" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
