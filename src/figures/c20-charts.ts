// Six ways to draw one result, on the book's simulated companion data: the seven systems
// of the coding project (standard resources, 60 tasks, infrastructure errors left out),
// with the question of a release decision named before the run: should M2-H2 be replaced
// by M1-H1, that is, is M1-H1 better than M2-H2? The pair is fixed by the scenario, not
// picked from the results, so it needs no multiple-comparison correction.
// Truncated axis: bars from 30%. No intervals: bars from 0 with their values. Error bars:
// the same with Wilson 95% intervals on the number of tasks. Ranked table: rank, system,
// rate. Per-task dots: each system's 60 per-task success rates. Honest: each system's
// estimate with its Wilson interval and no rank numbers (the named pair first, the rest by
// name, not by estimate), and below it the comparison the question asks for: the 60
// per-task differences M1-H1 minus M2-H2 as dots, with the mean
// difference and its paired 95% t interval. Each state's readout says what the drawing
// invites a reader to conclude and what the numbers support. The data are simulated
// (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { readoutNum, tQuantile, wilsonP } from "./lib/intervals.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

type View = "trunc" | "bare" | "err" | "table" | "dots" | "honest";
const SYS = ["M1-H1", "M1-H2", "M2-H1", "M2-H2", "M3-H1", "M3-H2", "M2-H1+"];
const K = SYS.length;
// The pair the release decision is about, named before the run.
const PAIR = ["M1-H1", "M2-H2"];

function taskMatrix(): number[][] {
  const sum = new Map<string, number[]>(), cnt = new Map<string, number[]>();
  for (const r of dataset("coding").trials.rows as Record<string, unknown>[]) {
    const j = SYS.indexOf(r.system as string);
    if (j < 0 || r.infra_error || r.resource !== "standard") continue;
    const t = r.task as string;
    if (!sum.has(t)) { sum.set(t, new Array(K).fill(0)); cnt.set(t, new Array(K).fill(0)); }
    (sum.get(t) as number[])[j] += Number(r.success);
    (cnt.get(t) as number[])[j] += 1;
  }
  return [...sum.keys()].sort()
    .filter((t) => (cnt.get(t) as number[]).every((c) => c > 0))
    .map((t) => (sum.get(t) as number[]).map((s, j) => s / (cnt.get(t) as number[])[j]));
}

interface Data {
  M: number[][]; n: number; est: number[]; lo: number[]; hi: number[]; order: number[];
  a: number; b: number; d: number[]; dm: number; dlo: number; dhi: number;
  better: number; worse: number; same: number; r: number; settled: string[];
  rankLo: number[]; rankHi: number[]; named: number[];
}

let memo: Data | null = null;
function data(): Data {
  if (memo) return memo;
  const M = taskMatrix(), n = M.length;
  const est = SYS.map((_, j) => M.reduce((s, r) => s + r[j], 0) / n);
  const w = est.map((p) => wilsonP(p, n));
  const order = SYS.map((_, j) => j).sort((x, y) => est[y] - est[x]);
  const a = SYS.indexOf(PAIR[0]), b = SYS.indexOf(PAIR[1]);
  // The honest view: the named pair first, the others by name.
  const named = [a, b, ...SYS.map((_, j) => j).filter((j) => j !== a && j !== b).sort((x, y) => SYS[x].localeCompare(SYS[y]))];
  const d = M.map((r) => r[a] - r[b]);
  const dm = d.reduce((s, x) => s + x, 0) / n;
  const se = Math.sqrt(d.reduce((s, x) => s + (x - dm) ** 2, 0) / (n - 1) / n);
  const tq = tQuantile(0.975, n - 1);
  const xa = M.map((r) => r[a]), xb = M.map((r) => r[b]);
  const ma = est[a], mb = est[b];
  const cov = xa.reduce((s, x, i) => s + (x - ma) * (xb[i] - mb), 0);
  const va = xa.reduce((s, x) => s + (x - ma) ** 2, 0), vb = xb.reduce((s, x) => s + (x - mb) ** 2, 0);
  // Ranks settled by chapter 12's rule: every paired 95% interval with the others excludes 0.
  const settled: string[] = [];
  const rankLo: number[] = [], rankHi: number[] = [];
  SYS.forEach((_, i) => {
    let above = 0, below = 0;
    for (let j = 0; j < K; j++) {
      if (j === i) continue;
      const e = M.map((row) => row[j] - row[i]);
      const me = e.reduce((s, x) => s + x, 0) / n;
      const s2 = Math.sqrt(e.reduce((s, x) => s + (x - me) ** 2, 0) / (n - 1) / n);
      if (me - tq * s2 > 0) above++;
      if (me + tq * s2 < 0) below++;
    }
    rankLo.push(1 + above); rankHi.push(K - below);
    if (1 + above === K - below) settled.push(SYS[i]);
  });
  memo = {
    M, n, est, lo: w.map((x) => x[0]), hi: w.map((x) => x[1]), order, a, b, d, dm, dlo: dm - tq * se, dhi: dm + tq * se,
    better: d.filter((x) => x > 0).length, worse: d.filter((x) => x < 0).length, same: d.filter((x) => x === 0).length,
    r: cov / Math.sqrt(va * vb), settled, rankLo, rankHi, named,
  };
  return memo;
}

const pts = (v: number) => (v * 100).toFixed(1);
// At narrow widths a row's name sits above its bar, inside the plot, where gridlines run;
// a paper halo keeps it legible. The gridlines there run per row (rowGrid) and stop
// short of the name lines.
const halo = (narrow: boolean, s: string) => (narrow ? s.replace(/class="([^"]*)"/, 'class="$1 fig-t-halo"') : s);

const labels = {
  zh: {
    x: "成功率", xd: "逐任务的差（百分点）", rank: "名次", sys: "被测系统", rate: "成功率",
    diffTitle: "{a} 减 {b}，每个点是一个任务",
    read_trunc: "（模拟数据）横轴从 30% 开始。{top} 的柱子是 {z} 的 {bar} 倍长，成功率之比只有 {ratio} 倍；读者会把差距读大好几倍。柱子的长度代表数值时，坐标轴必须从 0 开始。",
    read_bare: "（模拟数据）没有区间，每一个差距看起来都是真的。{p} 比 {q} 高 {gap} 个百分点，排在前面；而每个系统的区间半宽都在 {hw} 个百分点以上，这个差什么也说明不了。",
    read_err: "（模拟数据）{a} 与 {b} 的区间大段重叠，读者会以为两者分不出高下。可它们在同一批任务上运行，逐任务求差，差的 95% 区间是 {dlo} 到 {dhi} 个百分点，{incl}。两个系统各自的区间是否重叠，不是比较的检验。",
    read_table: "（模拟数据）名次写成 1 到 7 的整数，读者会以为每一名都已确定。按逐任务的配对差，名次能确定的只有 {settled}；其余 {rest} 个系统的名次范围都落在第 {rlo} 到第 {rhi} 名之间，没有一个能确定（见名次范围的图）。",
    read_dots: "（模拟数据）每个点是一个任务上的成功率，从 0 到 1 都有，点云几乎完全重叠；读者会以为系统之间分不出高下。这里的散开主要是任务难易的差别，不是平均成功率的不确定：同一个任务上，{a} 与 {b} 的成功率一起高、一起低，相关 {r}。",
    read_honest: "（模拟数据）上半部分只给估计和区间，不写名次，先列决策要比的两个系统，其余按名称排。下半部分回答决策的问题：{n} 个任务上 {a} 减 {b}，{better} 个任务更好，{worse} 个更差，{same} 个相同；平均差 {dm} 个百分点，95% 区间 {dlo} 到 {dhi}。这一对是运行之前就定下要比的，不需要多重比较校正；看过 21 对的结果再挑出来的一对就需要。",
    describe: "编码项目 7 个被测系统的同一份结果（模拟数据）的六种画法；当前是“{view}”。",
    v_trunc: "截断坐标轴", v_bare: "没有区间", v_err: "柱加误差线", v_table: "排行榜", v_dots: "逐任务的点", v_honest: "诚实画法",
  },
  en: {
    x: "Success rate", xd: "Per-task difference (points)", rank: "Rank", sys: "System", rate: "Success rate",
    diffTitle: "{a} minus {b}, one dot per task",
    read_trunc: "(Simulated data) The axis starts at 30%. {top}'s bar is {bar} times as long as {z}'s, though its success rate is only {ratio} times as high; a reader reads the gap several times too large. When a bar's length stands for a value, the axis must start at 0.",
    read_bare: "(Simulated data) Without intervals, every gap looks real. {p} is {gap} points above {q} and ranks ahead of it; yet every system's interval has a half-width of more than {hw} points, so this gap can say nothing.",
    read_err: "(Simulated data) The intervals of {a} and {b} overlap a lot, and a reader concludes the two cannot be told apart. But they ran on the same tasks; the per-task differences give a 95% interval of {dlo} to {dhi} points, which {incl}. Whether two systems' own intervals overlap is not a test of their difference.",
    read_table: "(Simulated data) Ranks written as whole numbers 1 to 7 suggest that each place is settled. By the paired per-task differences, only {settled} have a settled rank; the other {rest} all have ranges within ranks {rlo} to {rhi}, none settled (see the rank-range figure).",
    read_dots: "(Simulated data) Each dot is one task's success rate; they run from 0 to 1 and the clouds overlap almost completely, so a reader concludes the systems cannot be told apart. The spread here is mostly differences in task difficulty, not uncertainty about the average success rate: on the same task {a} and {b} succeed or fail together, correlation {r}.",
    read_honest: "(Simulated data) The top gives estimates and intervals, no ranks: the two systems the decision is about first, the rest by name. The bottom answers the decision's question: on {n} tasks, {a} minus {b} is better on {better}, worse on {worse}, equal on {same}; the mean difference is {dm} points, 95% interval {dlo} to {dhi}. The pair was fixed before the run, so it needs no multiple-comparison correction; a pair picked after seeing all 21 would.",
    describe: "Six ways to draw the same result for the coding project's 7 systems (simulated data); this is \"{view}\".",
    v_trunc: "truncated axis", v_bare: "no intervals", v_err: "error bars", v_table: "ranked table", v_dots: "per-task dots", v_honest: "honest version",
  },
};

const params = {
  view: {
    kind: "choice", label: { en: "Drawing", zh: "画法" }, default: "trunc", control: "buttons",
    options: [
      { value: "trunc", label: { en: "Truncated axis", zh: "截断坐标轴" } },
      { value: "bare", label: { en: "No intervals", zh: "没有区间" } },
      { value: "err", label: { en: "Error bars", zh: "柱加误差线" } },
      { value: "table", label: { en: "Ranked table", zh: "排行榜" } },
      { value: "dots", label: { en: "Per-task dots", zh: "逐任务的点" } },
      { value: "honest", label: { en: "Honest", zh: "诚实画法" } },
    ],
  },
} as const;

type P = { view: View };

function vars(lang: Lang) {
  const D = data(), o = D.order;
  const sep = lang === "zh" ? "、" : " and ";
  const hw = Math.min(...SYS.map((_, j) => (D.hi[j] - D.lo[j]) / 2));
  const open = SYS.map((_, j) => j).filter((j) => !D.settled.includes(SYS[j]));
  const excl = D.dlo > 0 || D.dhi < 0;
  return {
    a: SYS[D.a], b: SYS[D.b], top: SYS[o[0]], z: SYS[o[K - 1]],
    bar: ((D.est[o[0]] - 0.3) / (D.est[o[K - 1]] - 0.3)).toFixed(1),
    ratio: (D.est[o[0]] / D.est[o[K - 1]]).toFixed(1),
    incl: lang === "zh" ? (excl ? "不含 0" : "含 0") : (excl ? "excludes 0" : "includes 0"),
    rest: open.length, rlo: Math.min(...open.map((j) => D.rankLo[j])), rhi: Math.max(...open.map((j) => D.rankHi[j])),
    p: SYS[o[2]], q: SYS[o[3]], gap: pts(D.est[o[2]] - D.est[o[3]]), hw: Math.floor(hw * 100),
    dlo: pts(D.dlo), dhi: pts(D.dhi), dm: pts(D.dm), n: D.n, better: D.better, worse: D.worse, same: D.same,
    r: D.r.toFixed(2), settled: D.settled.join(sep),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], v = st.p.view, W = st.w, D = data();
  const V = vars(lang);
  const out: string[] = [];
  const top = 12;
  let bottom = top;

  if (v === "trunc" || v === "bare" || v === "err") {
    const rw = rows({ w: W, top, n: K, gutter: 66, noteGutter: 58, rowH: 28, narrowRowH: 38 });
    const x0 = v === "trunc" ? 0.3 : 0;
    const x = linear([x0, v === "trunc" ? 0.7 : 0.8], [rw.left, rw.right]);
    const ticks = v === "trunc" ? [0.3, 0.4, 0.5, 0.6, 0.7] : [0, 0.2, 0.4, 0.6, 0.8];
    out.push(...rowGrid(rw, x, { ticks }, rw.bottom + 4));
    out.push(axis({ scale: x, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: false, title: L.x, ticks, format: (t) => pct(t) }));
    D.order.forEach((j, i) => {
      const y = rw.cy(i);
      out.push(halo(rw.narrow, rw.label(i, SYS[j], { note: pct(D.est[j], 1), strong: j === D.a || j === D.b })));
      out.push(el("rect", { x: x(x0), y: y - 8, width: Math.max(1, x(D.est[j]) - x(x0)), height: 16, rx: 2, fill: j === D.a || j === D.b ? R.sut : R.sutBand }));
      if (v === "err") {
        out.push(el("line", { x1: x(D.lo[j]), x2: x(D.hi[j]), y1: y, y2: y, stroke: C.ink, "stroke-width": 1.4 }));
        for (const e of [D.lo[j], D.hi[j]]) out.push(el("line", { x1: x(e), x2: x(e), y1: y - 5, y2: y + 5, stroke: C.ink, "stroke-width": 1.4 }));
      }
    });
    bottom = rw.bottom + 40;
  } else if (v === "table") {
    const tw = Math.min(W - 16, 360), x0 = (W - tw) / 2, rh = 26;
    const cols = [x0 + 12, x0 + tw * 0.32, x0 + tw - 12];
    out.push(text(cols[0], top + 16, L.rank, { "font-size": TYPE.body, class: "fig-t-strong" }));
    out.push(text(cols[1], top + 16, L.sys, { "font-size": TYPE.body, class: "fig-t-strong" }));
    out.push(text(cols[2], top + 16, L.rate, { "font-size": TYPE.body, class: "fig-t-strong", "text-anchor": "end" }));
    out.push(el("line", { x1: x0, x2: x0 + tw, y1: top + 24, y2: top + 24, stroke: C.ink3 }));
    D.order.forEach((j, i) => {
      const y = top + 24 + (i + 1) * rh - 8;
      out.push(text(cols[0], y, `${i + 1}`, { "font-size": TYPE.body, class: "fig-t-num" }));
      out.push(text(cols[1], y, SYS[j], { "font-size": TYPE.body }));
      out.push(text(cols[2], y, pct(D.est[j], 1), { "font-size": TYPE.body, class: "fig-t-num", "text-anchor": "end" }));
      out.push(el("line", { x1: x0, x2: x0 + tw, y1: y + 9, y2: y + 9, stroke: C.rule }));
    });
    bottom = top + 24 + K * rh + 22;
  } else if (v === "dots") {
    const rw = rows({ w: W, top, n: K, gutter: 66, noteGutter: 22, rowH: 34, narrowRowH: 44 });
    const x = linear([0, 1], [rw.left, rw.right]);
    out.push(...rowGrid(rw, x, { ticks: [0, 0.25, 0.5, 0.75, 1] }, rw.bottom + 4));
    out.push(axis({ scale: x, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: false, title: L.x, ticks: [0, 0.25, 0.5, 0.75, 1], format: (t) => pct(t) }));
    const r = rng(2026);
    D.order.forEach((j, i) => {
      const y = rw.cy(i);
      out.push(halo(rw.narrow, rw.label(i, SYS[j], { strong: j === D.a || j === D.b })));
      D.M.forEach((row) => out.push(el("circle", { cx: x(row[j]), cy: y + (r() - 0.5) * 18, r: 2.4, fill: R.sut, "fill-opacity": 0.45 })));
    });
    bottom = rw.bottom + 40;
  } else {
    const rw = rows({ w: W, top, n: K, gutter: 66, noteGutter: 22, rowH: 24, narrowRowH: 34 });
    const x = linear([0, 1], [rw.left, rw.right]);
    out.push(...rowGrid(rw, x, { ticks: [0, 0.25, 0.5, 0.75, 1] }, rw.bottom + 4));
    out.push(axis({ scale: x, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: false, title: L.x, ticks: [0, 0.25, 0.5, 0.75, 1], format: (t) => pct(t) }));
    D.named.forEach((j, i) => {
      const y = rw.cy(i);
      out.push(halo(rw.narrow, rw.label(i, SYS[j], { strong: j === D.a || j === D.b })));
      out.push(el("line", { x1: x(D.lo[j]), x2: x(D.hi[j]), y1: y, y2: y, stroke: R.sut, "stroke-width": 2 }));
      out.push(el("circle", { cx: x(D.est[j]), cy: y, r: 4.5, fill: R.sut, stroke: C.paper, "stroke-width": 1.2 }));
    });
    // The comparison: per-task differences, their mean and its interval.
    const t2 = rw.bottom + 62;
    const left = rw.narrow ? 14 : rw.left, right = rw.right;
    out.push(text(left, t2, tpl(L.diffTitle, { a: SYS[D.a], b: SYS[D.b] }), { "font-size": TYPE.small, class: "fig-t-muted" }));
    const xd = linear([-1, 1], [left, right]);
    const yc = t2 + 34, r = rng(2027);
    out.push(el("line", { x1: xd(0), x2: xd(0), y1: t2 + 10, y2: yc + 40, stroke: C.ink3, "stroke-width": 1 }));
    D.d.forEach((dv) => out.push(el("circle", { cx: xd(dv), cy: yc + (r() - 0.5) * 30, r: 2.6, fill: R.sut, "fill-opacity": 0.45 })));
    const yi = yc + 28;
    out.push(el("line", { x1: xd(D.dlo), x2: xd(D.dhi), y1: yi, y2: yi, stroke: R.sut, "stroke-width": 3 }));
    out.push(el("circle", { cx: xd(D.dm), cy: yi, r: 4.5, fill: R.sut, stroke: C.paper, "stroke-width": 1.2 }));
    out.push(axis({ scale: xd, orient: "bottom", at: yc + 42, grid: false, title: L.xd, ticks: [-1, -0.5, 0, 0.5, 1], format: (t) => `${Math.round(t * 100)}` }));
    bottom = yc + 42 + 36;
  }
  const ro = readoutNum(tpl(L[`read_${v}`], V), W - 8, bottom + 18);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  return tpl(L.describe, { view: L[`v_${st.p.view}`] });
}

export default defineFigure({
  name: "c20-charts",
  title: { en: "Six ways to draw one result", zh: "同一个结果的六种画法" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    bare: (p) => ({ ...p, view: "bare" }),
    err: (p) => ({ ...p, view: "err" }),
    table: (p) => ({ ...p, view: "table" }),
    dots: (p) => ({ ...p, view: "dots" }),
    honest: (p) => ({ ...p, view: "honest" }),
  },
});

export { data as chartsData, vars as chartsVars };
