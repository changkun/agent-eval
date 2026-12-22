// Why a comparison of two systems on the same tasks should be paired, on the book's
// simulated companion data. For each project the base version and its improved version
// (M2-H1 and M2-H1+, the robot's P3 and P3+) ran on the same tasks; a task's value is
// the mean of its trials (main design, infrastructure errors left out), as
// code/stats/compare.py computes it. The scatter puts each task at (old, new): the
// harder a task, the lower both coordinates, which is the per-task correlation r. The
// interval panel sets the paired interval (a t interval on the per-task differences)
// against the unpaired one (two independent means, 2n - 2 degrees of freedom); the
// magenta tick is the true gain of the generative model over these tasks. The last panel
// is the ratio of the paired to the unpaired standard error against r: with equal
// spreads it is sqrt(1 - r), the curve; the dots are the five projects at hand. The data
// are simulated (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { PhiInv } from "bookkit/figures/lib/stats.ts";
import { dataset, type Project } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, placeLabel, textBox, type Box, type Spot } from "./lib/charts.ts";

const BASE: Record<Project, [string, string]> = {
  coding: ["M2-H1", "M2-H1+"], travel: ["M2-H1", "M2-H1+"], operations: ["M2-H1", "M2-H1+"],
  research: ["M2-H1", "M2-H1+"], robot: ["P3", "P3+"],
};
const ORDER: Project[] = ["coding", "travel", "robot", "operations", "research"];

// Per-task mean outcome of one system: main design only, infrastructure errors left out.
function taskMeans(project: Project, system: string): Map<string, number> {
  const d = dataset(project);
  const sum = new Map<string, [number, number]>();
  for (const r of d.trials.rows as Record<string, unknown>[]) {
    if (r.system !== system || r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    if (project === "robot" && r.physics !== "nominal") continue;
    let y: number;
    if (project === "operations") y = Number(r.final_funds);
    else if (project === "research") {
      if (r.expert_1 == null || r.expert_2 == null) continue;
      y = (Number(r.expert_1) + Number(r.expert_2)) / 2;
    } else y = Number(r.success);
    const a = sum.get(r.task as string) ?? [0, 0];
    a[0] += y; a[1] += 1; sum.set(r.task as string, a);
  }
  return new Map([...sum].map(([t, [s, n]]) => [t, s / n]));
}

// Student t quantile by the Cornish-Fisher expansion around the normal quantile;
// within 0.002 of the exact value from 19 degrees of freedom up.
function tq(p: number, v: number): number {
  const z = PhiInv(p), z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * v) + (5 * z5 + 16 * z3 + 3 * z) / (96 * v * v) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * v ** 3);
}

interface Pair {
  a: number[]; b: number[]; n: number; mean: number; r: number;
  se: number; seU: number; half: number; halfU: number; truth: number; ratio: number;
}
const memo = new Map<Project, Pair>();
function pair(project: Project): Pair {
  const hit = memo.get(project);
  if (hit) return hit;
  const [A, B] = BASE[project];
  const ma = taskMeans(project, A), mb = taskMeans(project, B);
  const ts = [...ma.keys()].filter((t) => mb.has(t)).sort();
  const a = ts.map((t) => ma.get(t) as number), b = ts.map((t) => mb.get(t) as number);
  const n = ts.length;
  const avg = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma_ = avg(a), mb_ = avg(b);
  const va = a.reduce((s, x) => s + (x - ma_) ** 2, 0) / (n - 1);
  const vb = b.reduce((s, x) => s + (x - mb_) ** 2, 0) / (n - 1);
  const cov = a.reduce((s, x, i) => s + (x - ma_) * (b[i] - mb_), 0) / (n - 1);
  const d = b.map((x, i) => x - a[i]);
  const mean = avg(d);
  const vd = d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1);
  const se = Math.sqrt(vd / n), seU = Math.sqrt(va / n + vb / n);
  const imp = dataset(project).truth.improved as Record<string, number>;
  const truth = Number(imp.gain_agent ?? imp.gain_expected_final ?? imp.gain_expert_mean);
  const out: Pair = {
    a, b, n, mean, r: cov / Math.sqrt(va * vb), se, seU,
    half: tq(0.975, n - 1) * se, halfU: tq(0.975, 2 * n - 2) * seU, truth, ratio: se / seU,
  };
  memo.set(project, out);
  return out;
}

const labels = {
  zh: {
    old: "旧版本 {a} 的逐任务均值", new: "新版本 {b}",
    task: "一个任务", paired: "配对区间", unpaired: "不配对区间", rowPaired: "配对", rowUnpaired: "不配对", truth: "真实增益（生成模型）",
    above: "新版本更好", below: "旧版本更好",
    diff: "差：新版本减旧版本（{u}）", ratioY: "配对与不配对的标准误之比", ratioX: "两个版本的逐任务相关 r",
    curve: "曲线：两组离散程度相同时为 √(1 − r)",
    u_rate: "百分点", u_funds: "期末资金", u_score: "专家评分",
    short_coding: "编码", short_travel: "旅行", short_robot: "机器人", short_operations: "经营", short_research: "研究",
    read: "{name}（模拟数据）：{n} 个任务，{a} 与 {b} 的逐任务相关 r = {r}。配对的差 {mean}，95% 区间 [{lo}, {hi}]；不配对的区间 [{loU}, {hiU}]，宽 {wU}。配对的标准误是不配对的 {ratio} 倍。生成模型在这些任务上的真实增益是 {truth}。",
    describe: "{name}的模拟数据中，{n} 个任务上配对的差 {mean}，95% 区间 [{lo}, {hi}]，不配对的区间 [{loU}, {hiU}]；逐任务相关 r = {r}，配对的标准误是不配对的 {ratio} 倍。",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目", name_robot: "机器人项目", name_operations: "长期经营项目", name_research: "开放式研究项目",
  },
  en: {
    old: "Per-task mean of the old version {a}", new: "New version {b}",
    task: "One task", paired: "Paired interval", unpaired: "Unpaired interval", rowPaired: "Paired", rowUnpaired: "Unpaired", truth: "True gain (generative model)",
    above: "new version better", below: "old version better",
    diff: "Difference: new minus old ({u})", ratioY: "Paired / unpaired standard error", ratioX: "Per-task correlation r of the two versions",
    curve: "Curve: √(1 − r) when the spreads are equal",
    u_rate: "percentage points", u_funds: "final funds", u_score: "expert score",
    short_coding: "coding", short_travel: "travel", short_robot: "robot", short_operations: "business", short_research: "research",
    read: "The {name} (simulated data): {n} tasks; per-task correlation of {a} and {b} r = {r}. Paired difference {mean}, 95% interval [{lo}, {hi}]; unpaired interval [{loU}, {hiU}], width {wU}. The paired standard error is {ratio} times the unpaired one. The true gain of the generative model on these tasks is {truth}.",
    describe: "In the {name}'s simulated data, the paired difference over {n} tasks is {mean}, 95% interval [{lo}, {hi}], against an unpaired interval of [{loU}, {hiU}]; per-task correlation r = {r}, and the paired standard error is {ratio} times the unpaired one.",
    name_coding: "coding project", name_travel: "travel booking and customer service project", name_robot: "robot project", name_operations: "long-running business project", name_research: "open-ended research project",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
      { value: "operations", label: { en: "Long-running business", zh: "长期经营" } },
      { value: "research", label: { en: "Research", zh: "开放式研究" } },
    ],
  },
} as const;

type P = { project: Project };

function unitOf(project: Project): "rate" | "funds" | "score" {
  return project === "operations" ? "funds" : project === "research" ? "score" : "rate";
}

// A value in the project's unit: points for rates, whole funds, two decimals for scores.
function fmt(project: Project, v: number, sign = true): string {
  const u = unitOf(project);
  const s = sign ? (v >= 0 ? "+" : "−") : v < 0 ? "−" : "";
  const a = Math.abs(v);
  if (u === "rate") return `${s}${(a * 100).toFixed(1)}`;
  if (u === "funds") return `${s}${Math.round(a).toLocaleString("en-US")}`;
  return `${s}${a.toFixed(2)}`;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = pair(p.project), [A, B] = BASE[p.project];
  const f = (v: number) => fmt(p.project, v);
  return {
    name: L[`name_${p.project}`], n: s.n, a: A, b: B, r: s.r.toFixed(2),
    mean: f(s.mean), lo: f(s.mean - s.half), hi: f(s.mean + s.half),
    loU: f(s.mean - s.halfU), hiU: f(s.mean + s.halfU), wU: fmt(p.project, 2 * s.halfU, false),
    ratio: s.ratio.toFixed(2), truth: f(s.truth),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 560;
  const s = pair(p.project), [A, B] = BASE[p.project];
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.task },
    { kind: "line", color: R.sut, label: L.paired, width: 2.6 },
    { kind: "line", color: R.s2, label: L.unpaired, width: 2.6 },
    { kind: "dash", color: R.mark, label: L.truth },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 8;

  // Panel 1: each task at (old, new). Square, the same scale on both axes.
  const sq = narrow ? Math.min(W - 24, 300) : Math.min(Math.round(W * 0.42), 330);
  const all = [...s.a, ...s.b];
  const lo0 = Math.min(...all), hi0 = Math.max(...all), pad = (hi0 - lo0) * 0.05 || 0.05;
  const dom: [number, number] = unitOf(p.project) === "rate" ? [0, 1] : [lo0 - pad, hi0 + pad];
  const tickF = (v: number) => (unitOf(p.project) === "rate" ? `${Math.round(v * 100)}%` : unitOf(p.project) === "funds" ? `${Math.round(v / 1000)}k` : v.toFixed(1));
  const left1 = titledLeft({ scale: linear(dom, [top + sq - 40, top]), count: 5, format: tickF }, 46);
  const side = Math.min(sq - left1 + 6, W - left1 - 12);
  const xS = linear(dom, [left1, left1 + side]);
  const yS = linear(dom, [top + side, top]);
  // The gridlines stop short of the two corner words.
  const corners = [textBox(xS(dom[0]) + 8, yS(dom[1]) + 14, L.above), textBox(xS(dom[1]) - 8, yS(dom[0]) - 8, L.below, TYPE.small, "end")];
  out.push(axis({ scale: yS, orient: "left", at: left1, span: [left1, left1 + side], grid: false, title: tpl(L.new, { b: B }), count: 5, format: tickF }));
  out.push(...axisGrid(yS, "left", [left1, left1 + side], { count: 5 }, corners));
  out.push(axis({ scale: xS, orient: "bottom", at: top + side, span: [top, top + side], grid: false, title: tpl(L.old, { a: A }), count: 5, format: tickF }));
  out.push(...axisGrid(xS, "bottom", [top, top + side], { count: 5 }, corners));
  out.push(el("line", { x1: xS(dom[0]), y1: yS(dom[0]), x2: xS(dom[1]), y2: yS(dom[1]), stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "4 3" }));
  out.push(text(xS(dom[0]) + 8, yS(dom[1]) + 14, L.above, { "font-size": TYPE.small, class: "fig-t-halo fig-t-muted" }));
  out.push(text(xS(dom[1]) - 8, yS(dom[0]) - 8, L.below, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-halo fig-t-muted" }));
  // Rates take few distinct values (multiples of 1/5 for 5 trials): a small fixed
  // spread around each point keeps coincident tasks visible.
  const jit = unitOf(p.project) === "rate" ? 5 : 0;
  s.a.forEach((v, i) => {
    const jx = jit * (((i * 0.618034) % 1) - 0.5), jy = jit * (((i * 0.414214) % 1) - 0.5);
    out.push(el("circle", { cx: xS(v) + jx, cy: yS(s.b[i]) + jy, r: narrow ? 3 : 3.5, fill: R.sut, opacity: 0.5 }));
  });
  const p1Bottom = top + side + 40;

  // Panel 2 (intervals) and panel 3 (ratio against r): to the right, or below on a phone.
  const x2l = narrow ? 14 : left1 + side + 40;
  const x2r = W - (narrow ? 12 : 16);
  const t2 = narrow ? p1Bottom + 14 : top;
  const lo = Math.min(s.mean - s.halfU, s.truth, 0), hi = Math.max(s.mean + s.halfU, s.truth, 0);
  const padI = (hi - lo) * 0.08;
  const xd = linear([lo - padI, hi + padI], [x2l + (narrow ? 64 : 70), x2r]);
  const rowY = [t2 + 20, t2 + 48];
  const H2 = 64;
  const uName = L[`u_${unitOf(p.project)}`];
  const dF = (v: number) => (unitOf(p.project) === "rate" ? `${Math.round(v * 100)}` : unitOf(p.project) === "funds" ? `${Math.round(v)}` : v.toFixed(2));
  out.push(axis({ scale: xd, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], title: tpl(L.diff, { u: uName }), count: narrow ? 4 : 5, format: dF }));
  out.push(el("line", { x1: xd(0), x2: xd(0), y1: t2, y2: t2 + H2, stroke: C.ink3, "stroke-width": 1 }));
  out.push(el("line", { x1: xd(s.truth), x2: xd(s.truth), y1: t2, y2: t2 + H2, stroke: R.mark, "stroke-width": 1.6, "stroke-dasharray": "5 3" }));
  const row = (y: number, half: number, color: string, name: string) => {
    out.push(text(x2l, y + 4, name, { "font-size": TYPE.small, class: "fig-t-muted" }));
    out.push(el("line", { x1: xd(s.mean - half), x2: xd(s.mean + half), y1: y, y2: y, stroke: color, "stroke-width": 2.6 }));
    out.push(el("circle", { cx: xd(s.mean), cy: y, r: 4.5, fill: color, stroke: C.paper, "stroke-width": 1.4 }));
  };
  row(rowY[0], s.half, R.sut, L.rowPaired);
  row(rowY[1], s.halfU, R.s2, L.rowUnpaired);

  const t3 = t2 + H2 + 52;
  const bottom3 = narrow ? t3 + 150 : Math.max(top + side, t3 + 120);
  const yR = linear([0, 1.1], [bottom3, t3]);
  const l3x = narrow ? 40 : x2l + titledLeft({ scale: yR, count: 4, format: (v) => v.toFixed(1) }, 44);
  const xR = linear([0, 1], [l3x, x2r]);
  // The axes go in once the labels have their places (below), so the gridlines stop short
  // of them.
  const axes3At = out.length;
  out.push("");
  if (narrow) out.push(text(l3x + 4, t3 - 6, L.ratioY, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const curve: Array<[number, number]> = [];
  for (let i = 0; i <= 100; i++) { const r = i / 100; curve.push([xR(r), yR(Math.sqrt(1 - r))]); }
  out.push(el("path", { d: "M" + curve.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join("L"), fill: "none", stroke: C.ink3, "stroke-width": 1.4 }));
  out.push(text(xR(0.03), yR(0.12), L.curve, { "font-size": TYPE.small, class: "fig-t-halo fig-t-muted" }));
  // The five projects. Each label goes above its dot, or below it, or beside it, at the
  // first place clear of the labels already placed, the dots and the curve.
  const others = ORDER.map((q) => ({ q, v: pair(q) })).sort((x, y) => x.v.r - y.v.r);
  const marks = {
    boxes: [textBox(xR(0.03), yR(0.12), L.curve)] as Box[],
    dots: others.map(({ q, v }) => [xR(v.r), yR(v.ratio), q === p.project ? 5.5 : 3.8] as [number, number, number]),
    lines: [curve],
  };
  others.forEach(({ q, v }) => {
    const on = q === p.project;
    const cx = xR(v.r), cy = yR(v.ratio);
    out.push(el("circle", { cx, cy, r: on ? 5.5 : 3.8, fill: on ? R.sut : C.paper, stroke: on ? C.paper : R.sut, "stroke-width": on ? 1.5 : 1.6 }));
    const name = L[`short_${q}`];
    const spots: Spot[] = [[cx, cy - 9, "middle"], [cx, cy + 19, "middle"], [cx, cy - 21, "middle"], [cx, cy + 31, "middle"], [cx + 9, cy + 4, "start"], [cx - 9, cy + 4, "end"], [cx + 9, cy - 8, "start"], [cx - 9, cy - 8, "end"], [cx + 9, cy + 16, "start"], [cx - 9, cy + 16, "end"]];
    const at = placeLabel(name, TYPE.small, spots, marks, { x0: l3x + 2, y0: t3 - 4, x1: W - 2, y1: bottom3 - 1 }) ?? spots[0];
    marks.boxes.push(textBox(at[0], at[1], name, TYPE.small, at[2]));
    out.push(text(at[0], at[1], name, { "font-size": TYPE.small, "text-anchor": at[2], class: on ? "fig-t-halo fig-t-strong" : "fig-t-halo fig-t-muted" }));
  });
  out[axes3At] = [
    axis({ scale: yR, orient: "left", at: l3x, span: [l3x, x2r], grid: false, title: narrow ? undefined : L.ratioY, count: 4, format: (v) => v.toFixed(1) }),
    ...axisGrid(yR, "left", [l3x, x2r], { count: 4 }, marks.boxes),
    axis({ scale: xR, orient: "bottom", at: bottom3, span: [t3, bottom3], grid: false, title: L.ratioX, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], format: (v) => v.toFixed(1) }),
    ...axisGrid(xR, "bottom", [t3, bottom3], { ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] }, marks.boxes),
  ].join("");

  const endY = Math.max(p1Bottom, bottom3 + 40);
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 24, endY + 10);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c17-paired",
  title: { en: "Paired and unpaired intervals for the same difference", zh: "同一个差的配对与不配对区间" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
