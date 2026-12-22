// Two simulated users in the companion dataset's travel project (simulated data). Two
// systems, M1-H1 and M2-H2, ran 30 of the 60 tasks a second time with another simulated
// user, U2, three trials each; the main design gives five trials per task with U1. For
// each task the figure plots the difference in success rate, U2 minus U1, counting only
// the agent's own failures (a trial lost to the infrastructure is left out of its cell),
// as a filled dot, and the true difference from the generator's truth (truth.json) as a
// ring. Tasks are sorted by the true difference. The line and band are the mean of the
// per-task differences over the 30 tasks with a 95% t interval (paired by task); the
// dashed line is the true mean. A choice shows either system or the two pooled (the
// mean of their per-task differences). Everything is read from
// src/figures/lib/dataset.ts, the module that writes data/travel/*.csv.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { titledLeft } from "bookkit/figures/lib/axis.ts";
import { band, dots, frame, frameAxes, legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";

const T29 = 2.045; // the 97.5% quantile of t with 29 degrees of freedom

const labels = {
  zh: {
    y: "U2 减 U1 的成功率（百分点）", x: "30 个任务，按真值从小到大排列",
    obs: "测到的差（每个任务）", truth: "真值（只有模拟数据才知道）", mean: "平均差与 95% 区间", tmean: "平均差的真值",
    both: "两个系统合起来", sys: "{s}",
    read: "{who}：30 个任务上 U2 比 U1 的成功率平均低 {m} 个百分点（95% 区间 {lo} 到 {hi}），真值是低 {tm} 个百分点。单个任务上测到的差从 {omin} 到 {omax}，真值只在 {tmin} 到 {tmax} 之间：每个任务只有几次试验，单个任务上的差几乎全是随机波动，能估计的是平均差。",
    describe: "随书模拟数据旅行项目中两种模拟用户的比较，{who}，30 个任务。U2 比 U1 的成功率平均低 {m} 个百分点，95% 区间 {lo} 到 {hi}；真值低 {tm} 个百分点。单个任务上测到的差从 {omin} 到 {omax}，真值从 {tmin} 到 {tmax}。",
  },
  en: {
    y: "U2 minus U1 success rate (points)", x: "30 tasks, sorted by the true difference",
    obs: "Measured difference (per task)", truth: "True difference (known only in simulated data)", mean: "Mean difference and 95% interval", tmean: "True mean difference",
    both: "Both systems pooled", sys: "{s}",
    read: "{who}: over 30 tasks the success rate with U2 is lower than with U1 by {m} points on average (95% interval {lo} to {hi}); the true value is {tm} points lower. The measured difference on a single task runs from {omin} to {omax}, while the true one lies between {tmin} and {tmax}: with a few trials per task, a single task's difference is almost all noise; what can be estimated is the mean.",
    describe: "Two simulated users compared in the companion dataset's travel project (simulated data), {who}, 30 tasks. With U2 the success rate is lower than with U1 by {m} points on average, 95% interval {lo} to {hi}; the true value is {tm} points lower. The measured difference per task runs from {omin} to {omax}, the true one from {tmin} to {tmax}.",
  },
};

const params = {
  sys: {
    kind: "choice", label: { en: "System", zh: "被测系统" }, default: "both", control: "buttons",
    options: [
      { value: "both", label: { en: "Both pooled", zh: "两个合起来" } },
      { value: "M1-H1", label: { en: "M1-H1", zh: "M1-H1" } },
      { value: "M2-H2", label: { en: "M2-H2", zh: "M2-H2" } },
    ],
  },
} as const;

type P = { sys: string };

interface Row { task: string; obs: number; truth: number }
interface Result { rows: Row[]; m: number; lo: number; hi: number; tm: number }

const cache = new Map<string, Result>();

function compute(sys: string): Result {
  const hit = cache.get(sys);
  if (hit) return hit;
  const d = dataset("travel");
  const truth = d.truth as unknown as { user: { systems: string[]; tasks: string[] }; p: Record<"U1" | "U2", Record<string, number[]>> };
  const systems = sys === "both" ? truth.user.systems : [sys];
  const index = new Map(d.tasks.rows.map((t, i) => [t.task as string, i]));
  // Success counts per system, task and user, the agent's own failures only.
  const cell = new Map<string, [number, number]>();
  for (const r of d.trials.rows) {
    if (r.infra_error) continue;
    const key = `${r.system}/${r.task}/${r.user}`;
    const c = cell.get(key) ?? [0, 0];
    c[0] += r.success as number; c[1] += 1;
    cell.set(key, c);
  }
  const rate = (s: string, t: string, u: string) => { const c = cell.get(`${s}/${t}/${u}`); return c && c[1] ? c[0] / c[1] : NaN; };
  const rows: Row[] = truth.user.tasks.map((t) => {
    const i = index.get(t)!;
    const obs = systems.map((s) => rate(s, t, "U2") - rate(s, t, "U1")).filter((v) => !Number.isNaN(v));
    const tru = systems.map((s) => truth.p.U2[s][i] - truth.p.U1[s][i]);
    return { task: t, obs: obs.reduce((a, v) => a + v, 0) / obs.length, truth: tru.reduce((a, v) => a + v, 0) / tru.length };
  });
  rows.sort((a, b) => a.truth - b.truth);
  const n = rows.length;
  const m = rows.reduce((a, r) => a + r.obs, 0) / n;
  const sd = Math.sqrt(rows.reduce((a, r) => a + (r.obs - m) ** 2, 0) / (n - 1));
  const half = T29 * sd / Math.sqrt(n);
  const res = { rows, m, lo: m - half, hi: m + half, tm: rows.reduce((a, r) => a + r.truth, 0) / n };
  cache.set(sys, res);
  return res;
}

const pts = (v: number) => (v < -0.0005 ? "−" : v > 0.0005 ? "+" : "") + fixed(Math.abs(v) * 100, 1);

function vars(p: P, lang: Lang) {
  const r = compute(p.sys);
  const obs = r.rows.map((x) => x.obs), tru = r.rows.map((x) => x.truth);
  return {
    who: p.sys === "both" ? labels[lang].both : p.sys,
    m: fixed(-r.m * 100, 1), lo: pts(r.lo), hi: pts(r.hi), tm: fixed(-r.tm * 100, 1),
    omin: pts(Math.min(...obs)), omax: pts(Math.max(...obs)), tmin: pts(Math.min(...tru)), tmax: pts(Math.max(...tru)),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const r = compute(st.p.sys);
  const n = r.rows.length;
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.obs },
    { kind: "ring", color: C.ink, label: L.truth },
    { kind: "band", color: R.sutBand, label: L.mean },
    { kind: "dash", color: C.ink, label: L.tmean },
  ]);
  const top = lg.height + 26;
  const yFormat = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + fixed(Math.abs(v) * 100, 0);
  // titledLeft keeps the rotated title's ascenders inside the SVG at phone width too.
  const left = titledLeft({ scale: linear([-0.8, 0.6], [300, 0]), count: 7, format: yFormat }, narrow ? 40 : 52);
  const f = frame({ w: W, top, height: narrow ? 260 : 300, yDomain: [-0.8, 0.6], xDomain: [-0.5, n - 0.5], yTitle: L.y, yCount: 7, yFormat, left });
  const out: string[] = [lg.svg];
  out.push(band(f, [-0.5, n - 0.5], [r.lo, r.lo], [r.hi, r.hi], R.sutBand));
  out.push(frameAxes(f, { yTitle: L.y, xTicks: false, yCount: 7, yFormat }));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(0), y2: f.y(0), stroke: C.ink3, "stroke-width": 1 }));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(r.m), y2: f.y(r.m), stroke: R.sut, "stroke-width": 1.8 }));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(r.tm), y2: f.y(r.tm), stroke: C.ink, "stroke-width": 1.3, "stroke-dasharray": "5 4" }));
  // A thin stem from the true value to the measured one: how far trial noise moved it.
  r.rows.forEach((row, i) => {
    out.push(el("line", { x1: f.x(i), x2: f.x(i), y1: f.y(row.truth), y2: f.y(row.obs), stroke: C.ink3, "stroke-width": 0.8 }));
  });
  out.push(dots(f, r.rows.map((row, i) => [i, row.obs] as [number, number]), { r: narrow ? 3.2 : 3.8, fill: R.sut }));
  r.rows.forEach((row, i) => {
    out.push(el("circle", { cx: f.x(i), cy: f.y(row.truth), r: narrow ? 3 : 3.6, fill: C.paper, stroke: C.ink, "stroke-width": 1.4 }));
  });
  out.push(text((f.left + f.right) / 2, f.bottom + 22, L.x, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  const ro = readout(tpl(L.read, vars(st.p, lang)), W, f.bottom + 46);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, ...out), ro.svg);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c08-users",
  title: { en: "Two simulated users, task by task", zh: "两种模拟用户，逐个任务比较" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
