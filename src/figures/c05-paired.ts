// From a decision rule to a number of tasks, on the book's simulated companion data.
// Each dot is one task's paired difference between the improved version M2-H1+ and the
// base version M2-H1 (the mean over its trials of the new version minus that of the old,
// main design, infrastructure failures left out), as compare.py computes it: 60 tasks for
// the travel project, 20 scenario configurations for the business project. Below the dots
// sit the mean difference with its two-sided 95% t interval; the book's non-inferiority
// rule compares the lower end of that interval (a one-sided test at 2.5%) with the margin
// (the dashed line). The lower panel is the power of that rule when the two versions are
// truly equal, against the number of tasks, from the normal approximation
// n = ((z_.975 + z_.80) s_d / m)^2 used in
// the chapter: the dot is the data at hand, the ring the number of tasks needed for 80%
// power. The data are simulated (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { Phi, PhiInv } from "bookkit/figures/lib/stats.ts";
import { dataset } from "./lib/dataset.ts";
import { fitRight } from "./lib/frame.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, gapLines, placeLabelSoft, textBox, type Box, type Spot } from "./lib/charts.ts";

const N_TICKS = [10, 20, 50, 100, 200, 500, 1000, 3000];

type Proj = "travel" | "operations";
const OLD = "M2-H1", NEW = "M2-H1+";
const Z975 = PhiInv(0.975), Z80 = PhiInv(0.8);

// Per-task mean outcome of one system: main design only, infrastructure failures left out.
function taskMeans(project: Proj, system: string): Map<string, number> {
  const d = dataset(project);
  const sum = new Map<string, [number, number]>();
  for (const r of d.trials.rows as Record<string, unknown>[]) {
    if (r.system !== system || r.infra_error) continue;
    if (project === "travel" && r.user !== "U1") continue;
    const y = Number(project === "travel" ? r.success : r.final_funds);
    const a = sum.get(r.task as string) ?? [0, 0];
    a[0] += y; a[1] += 1; sum.set(r.task as string, a);
  }
  return new Map([...sum].map(([t, [s, n]]) => [t, s / n]));
}

interface Diffs { d: number[]; mean: number; sd: number; se: number; n: number; trials: number }
const memo = new Map<Proj, Diffs>();
function diffs(project: Proj): Diffs {
  const hit = memo.get(project);
  if (hit) return hit;
  const a = taskMeans(project, OLD), b = taskMeans(project, NEW);
  const d = [...a.keys()].filter((t) => b.has(t)).sort().map((t) => (b.get(t) as number) - (a.get(t) as number));
  const n = d.length, mean = d.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(d.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
  const out = { d, mean, sd, se: sd / Math.sqrt(n), n, trials: project === "travel" ? 5 : 3 };
  memo.set(project, out);
  return out;
}

// Student t quantile by the Cornish-Fisher expansion around the normal quantile;
// within 0.001 of the exact value for the 19 and 59 degrees of freedom used here.
function tq(p: number, v: number): number {
  const z = PhiInv(p), z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * v) + (5 * z5 + 16 * z3 + 3 * z) / (96 * v * v) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * v ** 3);
}

const labels = {
  zh: {
    dx_travel: "逐任务差：M2-H1+ 减 M2-H1 的成功率（百分点）", dx_operations: "逐任务差：M2-H1+ 减 M2-H1 的期末资金（一个任务是一个情景配置）",
    dxShort_operations: "逐任务差：M2-H1+ 减 M2-H1 的期末资金",
    dots: "一个任务的差", mean: "均值与 95% 区间", lower: "95% 区间下端", margin: "界值",
    power: "功效（两个版本真实相同时）", tasks: "任务数（对数刻度）", here: "手头", need: "80% 功效",
    yes: "下端高于界值，可以说不比旧版本差", no: "下端不高于界值，不能说不比旧版本差",
    unitT: "{v} 个百分点", unitO: "{v}",
    read: "{name}（模拟数据）：{n} 个任务，每个 {k} 次试验。逐任务差的均值 {mean}，标准差 {sd}；95% 区间的下端 {lb}，界值 −{m}：{verdict}。两个版本真实相同时，{n} 个任务的功效约 {pw}；要达到 80%，约需 {need} 个任务，两个版本共 {trials} 次试验。",
    describe: "{name}的模拟数据中，{n} 个任务的逐任务差均值 {mean}、95% 区间的下端 {lb}，界值 −{m}：{verdict}。真实相同时手头的功效约 {pw}，80% 功效约需 {need} 个任务。",
    name_travel: "旅行预订与客服项目", name_operations: "长期经营项目",
  },
  en: {
    dx_travel: "Per-task difference: success rate of M2-H1+ minus M2-H1 (points)", dx_operations: "Per-task difference: final funds of M2-H1+ minus M2-H1 (a task is a scenario configuration)",
    dxShort_operations: "Per-task difference: final funds of M2-H1+ minus M2-H1",
    dots: "One task's difference", mean: "Mean and 95% interval", lower: "Lower end of 95% interval", margin: "margin",
    power: "Power (versions truly equal)", tasks: "Tasks (log scale)", here: "at hand", need: "80% power",
    yes: "the lower end is above the margin, so the new version is not worse", no: "the lower end is not above the margin, so non-inferiority is not shown",
    unitT: "{v} points", unitO: "{v}",
    read: "{name} (simulated data): {n} tasks, {k} trials each. Mean per-task difference {mean}, SD {sd}; lower end of the 95% interval {lb} against a margin of −{m}: {verdict}. With the versions truly equal, {n} tasks give power of about {pw}; 80% needs about {need} tasks, {trials} trials for the two versions.",
    describe: "In the {name}'s simulated data, the mean per-task difference over {n} tasks is {mean}, the lower end of the 95% interval {lb}, the margin −{m}: {verdict}. Power at hand about {pw}; 80% needs about {need} tasks.",
    name_travel: "travel booking project", name_operations: "business project",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "travel", control: "buttons",
    options: [
      { value: "travel", label: { en: "Travel booking", zh: "旅行预订与客服" } },
      { value: "operations", label: { en: "Long-running business", zh: "长期经营" } },
    ],
  },
  mRate: { kind: "range", label: { en: "Margin (success rate)", zh: "界值（成功率）" }, min: 0.01, max: 0.15, default: 0.03, step: 0.005, percent: true, requires: { key: "project", value: "travel" } },
  mFunds: { kind: "range", label: { en: "Margin (final funds)", zh: "界值（期末资金）" }, min: 50, max: 1500, default: 500, step: 50, requires: { key: "project", value: "operations" } },
} as const;

type P = { project: Proj; mRate: number; mFunds: number };

function stats(p: P) {
  const D = diffs(p.project);
  const m = p.project === "travel" ? p.mRate : p.mFunds;
  const lb = D.mean - tq(0.975, D.n - 1) * D.se;
  const half = tq(0.975, D.n - 1) * D.se;
  const pw = Phi((m * Math.sqrt(D.n)) / D.sd - Z975);
  const need = Math.ceil((((Z975 + Z80) * D.sd) / m) ** 2);
  return { D, m, lb, half, pw, need };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = stats(p), T = p.project === "travel";
  const f = (v: number) => (T ? `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}` : `${v >= 0 ? "+" : "−"}${Math.round(Math.abs(v)).toLocaleString("en-US")}`);
  const unit = (v: string) => tpl(T ? L.unitT : L.unitO, { v });
  return {
    name: L[`name_${p.project}`], n: s.D.n, k: s.D.trials,
    mean: unit(f(s.D.mean)), sd: T ? (s.D.sd).toFixed(3) : Math.round(s.D.sd).toLocaleString("en-US"), lb: unit(f(s.lb)),
    m: T ? unit((s.m * 100).toFixed(1).replace(/\.0$/, "")) : Math.round(s.m).toLocaleString("en-US"),
    verdict: s.lb > -s.m ? L.yes : L.no, pw: pct(s.pw), need: s.need.toLocaleString("en-US"),
    trials: (s.need * s.D.trials * 2).toLocaleString("en-US"),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480, T = p.project === "travel";
  const s = stats(p), D = s.D;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.dots },
    { kind: "line", color: R.sut, label: L.mean, width: 2.4 },
    { kind: "dash", color: R.mark, label: L.margin },
  ]);
  out.push(lg.svg);
  // Top panel: the per-task differences as a dot strip.
  const t1 = 14 + lg.height + 10, H1 = narrow ? 120 : 130;
  // The lower axis ends on its last tick (3000), so its label sets the right edge, whatever the left.
  const left = narrow ? 14 : 24, right = fitRight(W, W - (narrow ? 10 : 16), (r) => log([10, 3000], [0, r]), { ticks: N_TICKS, format: (v) => String(v) });
  const lo = Math.min(...D.d, -s.m), hi = Math.max(...D.d);
  const pad = (hi - lo) * 0.06;
  const x = linear([lo - pad, hi + pad], [left, right]);
  const fmt = (v: number) => (T ? `${Math.round(v * 100)}` : `${Math.round(v)}`);
  out.push(el("rect", { x: left, y: t1, width: Math.max(0, x(-s.m) - left), height: H1, fill: R.mark, opacity: 0.08 }));
  // Below 480 px the operations title drops its parenthesis, which the caption carries, so it fits the width.
  const dxTitle = narrow && p.project === "operations" ? L.dxShort_operations : L[`dx_${p.project}`];
  out.push(axis({ scale: x, orient: "bottom", at: t1 + H1, span: [t1, t1 + H1], title: dxTitle, count: narrow ? 5 : 8, format: fmt, grid: false }));
  const zeroAt = out.length;
  out.push("");
  out.push(el("line", { x1: x(-s.m), x2: x(-s.m), y1: t1, y2: t1 + H1, stroke: R.mark, "stroke-width": 1.6, "stroke-dasharray": "5 3" }));
  const mLabelAt = out.length;
  out.push("");
  // Dots spread over the upper part of the panel by a fixed low-discrepancy offset, so
  // equal differences (common for 5-trial success rates) stay visible.
  const band = H1 * 0.62;
  const dots1: Array<[number, number, number]> = [];
  D.d.forEach((v, i) => {
    const off = ((i * 0.618034) % 1) * band;
    out.push(el("circle", { cx: x(v), cy: t1 + 8 + off, r: narrow ? 3 : 3.5, fill: R.sut, opacity: 0.45 }));
    dots1.push([x(v), t1 + 8 + off, narrow ? 3 : 3.5]);
  });
  const my = t1 + H1 - 18;
  // The margin's value beside its line, at the top on the shaded side; else the nearest
  // place down the line, on either side, clear of the dots, the zero line and the mean.
  const ml = `${L.margin} −${T ? (s.m * 100).toFixed(1).replace(/\.0$/, "") : Math.round(s.m)}`, mx = x(-s.m);
  const mSpots: Spot[] = [];
  for (let y = t1 + 11; y <= t1 + H1 - 4; y += 6) mSpots.push([mx - 4, y, "end"], [mx + 4, y, "start"]);
  // Where no such place exists, the zero line stops short of the label.
  const mAt = placeLabelSoft(ml, TYPE.small, mSpots, {
    dots: [...dots1, [x(D.mean), my, 6.5]],
    boxes: [textBox(x(s.lb) + 8, my - 9, L.lower, TYPE.small), { x0: x(s.lb) - 5, y0: my - 16, x1: x(s.lb) + 5, y1: my - 9 }],
    lines: [[[x(D.mean - s.half), my], [x(D.mean + s.half), my]]],
  }, { lines: [[[x(0), t1], [x(0), t1 + H1]]] }, { x0: left + 1, y0: t1, x1: right, y1: t1 + H1 }) ?? mSpots[0];
  out[mLabelAt] = text(mAt[0], mAt[1], ml, { "font-size": TYPE.small, "text-anchor": mAt[2], class: "fig-t-halo", fill: R.mark });
  out[zeroAt] = gapLines([[x(0), t1, x(0), t1 + H1]], [textBox(mAt[0], mAt[1], ml, TYPE.small, mAt[2])], { stroke: C.ink3, "stroke-width": 1 }).join("");
  out.push(el("line", { x1: x(D.mean - s.half), x2: x(D.mean + s.half), y1: my, y2: my, stroke: R.sut, "stroke-width": 2.4 }));
  out.push(el("circle", { cx: x(D.mean), cy: my, r: 5, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  out.push(el("path", { d: `M${x(s.lb)},${my - 9}L${x(s.lb) - 5},${my - 16}L${x(s.lb) + 5},${my - 16}Z`, fill: s.lb > -s.m ? R.ok : R.fail }));
  out.push(text(x(s.lb) + 8, my - 9, L.lower, { "font-size": TYPE.small, class: "fig-t-halo fig-t-muted" }));

  // Lower panel: power against the number of tasks, for the margin set above.
  const t2 = t1 + H1 + (narrow ? 66 : 52), H2 = narrow ? 120 : 130;
  const yP = linear([0, 1], [t2 + H2, t2]);
  const left2 = titledLeft({ scale: yP, count: 5, format: (v) => pct(v) }, narrow ? 40 : 52);
  const xN = log([10, 3000], [left2, right]);
  // The axes go in once the two labels have their places (below), so their gridlines
  // stop short of them.
  const axesAt = out.length;
  out.push("");
  if (narrow) out.push(text(left2 + 4, t2 - 6, L.power, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const pw = (n: number) => Phi((s.m * Math.sqrt(n)) / D.sd - Z975);
  const pts: string[] = [];
  const curve: Array<[number, number]> = [];
  for (let i = 0; i <= 120; i++) { const n = 10 * Math.pow(300, i / 120); pts.push(`${xN(n).toFixed(1)},${yP(pw(n)).toFixed(1)}`); curve.push([xN(n), yP(pw(n))]); }
  out.push(el("path", { d: "M" + pts.join("L"), fill: "none", stroke: R.sut, "stroke-width": 2 }));
  const lineAt = out.length;
  out.push("");
  const hx = xN(D.n), hy = yP(pw(D.n));
  out.push(el("circle", { cx: hx, cy: hy, r: 4.5, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));
  // The two labels go where the curve, the 80% line and the markers leave room: the
  // tasks needed over its marker, the tasks at hand right of its dot, else the nearest
  // clear place around it.
  const inPlot = { x0: left2 + 1, y0: t2, x1: right, y1: t2 + H2 - 1 };
  // The 80% line stops short of a label that has no other place.
  const marks = { lines: [curve], dots: [[hx, hy, 5.2]] as Array<[number, number, number]>, boxes: [] as Box[] };
  const soft = { lines: [[[left2, yP(0.8)], [right, yP(0.8)]]] as Array<Array<[number, number]>> };
  const labs: string[] = [];
  if (s.need <= 3000) {
    // Under 10 tasks the point is left of the plotted range: no marker, the label at the axis.
    const nx = xN(s.need), shown = s.need >= 10, nl = `${L.need} ${s.need}`;
    if (shown) {
      out.push(el("circle", { cx: nx, cy: yP(0.8), r: 5, fill: C.paper, stroke: R.sut, "stroke-width": 2 }));
      marks.dots.push([nx, yP(0.8), 6]);
    }
    const ax = shown ? nx : left2 + 4, an = !shown ? "start" : s.need > 1200 ? "end" : "middle";
    const spots: Spot[] = [[ax, yP(0.8) - 9, an], [ax, yP(0.8) + 17, an], [ax, yP(0.8) - 21, an], [ax, yP(0.8) + 29, an]];
    if (shown) spots.push([nx - 8, yP(0.8) - 9, "end"], [nx + 8, yP(0.8) - 9, "start"], [nx - 8, yP(0.8) + 17, "end"], [nx + 8, yP(0.8) + 17, "start"]);
    const at = placeLabelSoft(nl, TYPE.small, spots, marks, soft, inPlot) ?? spots[0];
    labs.push(text(at[0], at[1], nl, { "font-size": TYPE.small, "text-anchor": at[2], class: "fig-t-halo fig-t-muted" }));
    marks.boxes.push(textBox(at[0], at[1], nl, TYPE.small, at[2]));
  }
  const hl = `${L.here} ${D.n}`;
  const hSpots: Spot[] = [[hx + 7, hy + 4, "start"], [hx - 7, hy + 4, "end"]];
  for (const dy of [-9, 17, -21, 29, -33, 41, -45, 53]) hSpots.push([hx, hy + dy, "middle"], [hx + 7, hy + dy, "start"], [hx - 7, hy + dy, "end"], [hx + 30, hy + dy, "start"], [hx - 30, hy + dy, "end"]);
  const hAt = placeLabelSoft(hl, TYPE.small, hSpots, marks, soft, inPlot) ?? hSpots[0];
  labs.push(text(hAt[0], hAt[1], hl, { "font-size": TYPE.small, "text-anchor": hAt[2], class: "fig-t-halo fig-t-muted" }));
  marks.boxes.push(textBox(hAt[0], hAt[1], hl, TYPE.small, hAt[2]));
  out.push(...labs);
  out[lineAt] = gapLines([[left2, yP(0.8), right, yP(0.8)]], marks.boxes, { stroke: C.ink3, "stroke-dasharray": "4 3" }).join("");
  out[axesAt] = [
    axis({ scale: yP, orient: "left", at: left2, span: [left2, right], grid: false, title: narrow ? undefined : L.power, count: 5, format: (v) => pct(v) }),
    ...axisGrid(yP, "left", [left2, right], { count: 5 }, marks.boxes),
    axis({ scale: xN, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], grid: false, title: L.tasks, ticks: N_TICKS, format: (v) => String(v) }),
    ...axisGrid(xN, "bottom", [t2, t2 + H2], { ticks: N_TICKS }, marks.boxes),
  ].join("");
  const ro = readout(tpl(L.read, vars(p, lang)), W, t2 + H2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c05-paired",
  title: { en: "From a decision rule to a number of tasks", zh: "从决策规则到任务数" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
