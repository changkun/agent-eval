// FlagEval-Robo's simulation and real-robot leaderboards read as six pairs (BAAI,
// release of August 2026, hub.baai.ac.cn/view/57324, read 2026-12-16). The six models
// on the real leaderboard are the ones that also have simulation scores; each column is
// the leaderboard's own, read from its table images:
//   simulation: LIBERO average success rate, or the mean of the four simulation
//     benchmarks (LIBERO, VLA-Arena, ManiSkill, RoboCasa) by which the board ranks;
//   real robot: atomic-skill success rate on the single-arm Franka Panda, on the
//     dual-arm Cobot Magic, or the mean process success rate by which the board ranks.
// The release's own comparison pairs LIBERO with the atomic-skill rate on each arm; the
// default is LIBERO against the single arm.
//
// Upper panel: one row per model, ordered by the chosen simulation column, with the
// simulation score (ring) and the real score (dot) on one 0-100% scale; the note gives
// the model's rank on each side. The release notes give no trial counts, so no point carries
// an interval.
// Lower panel: the exact null distribution of Spearman's rank correlation for six
// systems, over all 720 orderings (no ties in any column, so rho = 1 - sum d^2 / 35). The
// bars where |rho| >= 0.886 (24 orderings, 3.3%) are the two-sided 5% region; the solid
// line is the observed rho and the dashed one its mirror. The readout gives the exact
// two-sided p (share of orderings with |rho| at least the observed), the approximate 95%
// interval from online.ts spearman() (Fisher, SE sqrt(1.06/(n - 3))), and Pearson's r
// with and without SmolVLA, the one model far behind on both sides.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, labelWidth, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { rowGrid } from "./lib/charts.ts";
import { readoutNum } from "./lib/intervals.ts";
import { spearman } from "./lib/online.ts";
import { R } from "./lib/roles.ts";

const MODELS = [
  { name: "PI0.5", libero: 97.6, simAvg: 66.89, franka: 70.3, cobot: 58.2, psr: 56.65 },
  { name: "GR00T N1.6", libero: 96.4, simAvg: 63.21, franka: 42.9, cobot: 25.4, psr: 32.55 },
  { name: "LingBot-VLA-V2", libero: 98.9, simAvg: 63.13, franka: 54.0, cobot: 47.9, psr: 43.85 },
  { name: "LingBot-VLA", libero: 98.25, simAvg: 55.81, franka: 45.9, cobot: 23.8, psr: 33.75 },
  { name: "Motus", libero: 81.65, simAvg: 48.66, franka: 51.7, cobot: 42.5, psr: 45.98 },
  { name: "SmolVLA", libero: 60.8, simAvg: 29.91, franka: 14.5, cobot: 7.9, psr: 18.53 },
] as const;
type Model = (typeof MODELS)[number];
type Sim = "libero" | "simAvg";
type Real = "franka" | "cobot" | "psr";
const OUTLIER = "SmolVLA";
const N = MODELS.length;

// All orderings of six, and rho of each against the identity: the exact null distribution.
const D2 = N * (N * N - 1);
function nullRhos(): number[] {
  const out: number[] = [];
  const perm = (rest: number[], acc: number[]) => {
    if (!rest.length) { out.push(1 - (6 * acc.reduce((s, v, i) => s + (v - i) ** 2, 0)) / D2); return; }
    rest.forEach((v, i) => perm([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, v]));
  };
  perm([...Array(N).keys()], []);
  return out;
}
const NULL = nullRhos();
const TOL = 1e-9;
const pTwo = (r: number) => NULL.filter((v) => Math.abs(v) >= Math.abs(r) - TOL).length;
// The smallest |rho| whose two-sided share is at most 5% (0.886 for six systems).
const CRIT = [...new Set(NULL.map((v) => Math.round(Math.abs(v) * 1e6) / 1e6))].sort((a, b) => a - b)
  .find((c) => pTwo(c) / NULL.length <= 0.05) ?? 1;
const BINS = [...new Set(NULL.map((v) => Math.round(v * 1e6) / 1e6))].sort((a, b) => a - b)
  .map((v) => ({ v, k: NULL.filter((x) => Math.abs(x - v) < 1e-6).length }));

const pearson = (x: number[], y: number[]) => {
  const n = x.length, mx = x.reduce((s, v) => s + v, 0) / n, my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy);
};
// Chinese text next to a Latin word gets a space on each side ("按 LIBERO 与").
const spaced = (s: string, lang: Lang) => lang === "zh" ? s.replace(/([\u4e00-\u9fff])([A-Za-z])/g, "$1 $2").replace(/([A-Za-z])([\u4e00-\u9fff])/g, "$1 $2") : s;
// Rank 1 = highest (no ties in these columns).
const rankOf = (m: Model, k: Sim | Real) => 1 + MODELS.filter((o) => o[k] > m[k]).length;

const labels = {
  zh: {
    sim: "仿真成绩", real: "真机成绩",
    libero: "LIBERO", simAvg: "仿真四个基准的平均",
    franka: "单臂原子技能", cobot: "双臂原子技能", psr: "真机平均过程成功率",
    top: "六个模型的成绩（按所选仿真成绩排列）", x: "成功率",
    ringSim: "仿真：{sim}", dotReal: "真机：{real}",
    note: "名次 {a} → {b}",
    bottom: "六个系统时，秩相关在 720 种排列下的分布", bx: "秩相关", by: "排列数",
    obs: "所选两列 {r}", tail: "两端合计 {t}（双侧 5% 的区域）", rest: "其余排列",
    read: "按{sim}与{real}排名，6 个模型的秩相关是 {r}。720 种排列中，秩相关的绝对值不低于 {ra} 的有 {k} 种，占 {p}（双侧精确 p 值）；要在双侧 5% 的水平上与随机排列分开，至少要 {crit}。近似 95% 区间 {lo} 到 {hi}。Pearson 相关 {pe}，去掉 SmolVLA 后 {pe5}。发布说明没有给出试验次数，点上画不出区间。成绩取自智源研究院 2026 年 8 月的发布说明，相关、排列分布和区间是本书计算的。",
    describe: "FlagEval-Robo 六个模型的{sim}与{real}：{list}。秩相关 {r}，双侧精确 p 值 {p}，近似 95% 区间 {lo} 到 {hi}；双侧 5% 的水平要求至少 {crit}。Pearson 相关 {pe}，去掉 SmolVLA 后 {pe5}。",
  },
  en: {
    sim: "Simulation score", real: "Real-robot score",
    libero: "LIBERO", simAvg: "mean of four simulation benchmarks",
    franka: "single-arm atomic skills", cobot: "dual-arm atomic skills", psr: "mean process success rate",
    top: "Scores of the six models (ordered by the chosen simulation score)", x: "Success rate",
    ringSim: "simulation: {sim}", dotReal: "real robot: {real}",
    note: "rank {a} → {b}",
    bottom: "Rank correlation over the 720 orderings of six systems", bx: "Rank correlation", by: "Orderings",
    obs: "chosen columns {r}", tail: "both ends {t} (the two-sided 5% region)", rest: "other orderings",
    read: "Ranked by {sim} and {real}, the six models have a rank correlation of {r}. Of the 720 orderings, {k} have an absolute rank correlation of {ra} or more, a share of {p} (exact two-sided p-value); to be told apart from a random ordering at the two-sided 5% level takes at least {crit}. Approximate 95% interval {lo} to {hi}. Pearson's r {pe}, {pe5} without SmolVLA. The release notes give no trial counts, so no point carries an interval. Scores from BAAI's release notes of August 2026; correlations, the ordering distribution, and the interval were computed by this book.",
    describe: "FlagEval-Robo's six models, {sim} against {real}: {list}. Rank correlation {r}, exact two-sided p-value {p}, approximate 95% interval {lo} to {hi}; the two-sided 5% level needs at least {crit}. Pearson's r {pe}, {pe5} without SmolVLA.",
  },
};

const params = {
  sim: {
    kind: "choice", label: { en: labels.en.sim, zh: labels.zh.sim }, default: "libero", control: "buttons",
    options: [
      { value: "libero", label: { en: labels.en.libero, zh: labels.zh.libero } },
      { value: "simAvg", label: { en: labels.en.simAvg, zh: labels.zh.simAvg } },
    ],
  },
  real: {
    kind: "choice", label: { en: labels.en.real, zh: labels.zh.real }, default: "franka", control: "buttons",
    options: [
      { value: "franka", label: { en: labels.en.franka, zh: labels.zh.franka } },
      { value: "cobot", label: { en: labels.en.cobot, zh: labels.zh.cobot } },
      { value: "psr", label: { en: labels.en.psr, zh: labels.zh.psr } },
    ],
  },
} as const;

type P = { sim: Sim; real: Real };

function compute(p: P) {
  const x = MODELS.map((m) => m[p.sim]), y = MODELS.map((m) => m[p.real]);
  const sp = spearman(x, y);
  const keep = MODELS.map((m, i) => i).filter((i) => MODELS[i].name !== OUTLIER);
  return {
    sp, k: pTwo(sp.r),
    pe: pearson(x, y), pe5: pearson(keep.map((i) => x[i]), keep.map((i) => y[i])),
    order: [...MODELS].sort((a, b) => b[p.sim] - a[p.sim]),
  };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], c = compute(p);
  const f2 = (v: number) => `${v.toFixed(2)}%`;
  const list = c.order.map((m) => lang === "zh" ? `${m.name} ${f2(m[p.sim])} 与 ${f2(m[p.real])}` : `${m.name} ${f2(m[p.sim])} and ${f2(m[p.real])}`).join(lang === "zh" ? "；" : "; ");
  return {
    sim: L[p.sim], real: L[p.real], list,
    r: fixed(c.sp.r), ra: fixed(Math.abs(c.sp.r)), k: c.k, p: fixed(c.k / NULL.length),
    lo: fixed(c.sp.lo), hi: fixed(c.sp.hi), crit: fixed(CRIT), pe: fixed(c.pe), pe5: fixed(c.pe5),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, c = compute(p), v = vars(p, lang);
  const out: string[] = [];
  out.push(text(8, 14, L.top, { "font-size": TYPE.small, class: "fig-t-strong" }));
  const lg = legend(8, 36, W - 16, [
    { kind: "ring", color: R.sut, label: tpl(L.ringSim, { sim: L[p.sim] }) },
    { kind: "dot", color: R.env, label: tpl(L.dotReal, { real: L[p.real] }) },
  ]);
  out.push(lg.svg);
  const notes = c.order.map((m) => tpl(L.note, { a: rankOf(m, p.sim), b: rankOf(m, p.real) }));
  const noteW = Math.max(...notes.map((s) => labelWidth(s, 6.3, TYPE.small)));
  const nameW = Math.max(...MODELS.map((m) => labelWidth(m.name, 6.6, TYPE.body)));
  const A = rows({ w: W, top: 36 + lg.height + 8, n: N, gutter: Math.ceil(nameW) + 26, noteGutter: Math.ceil(noteW) + 22, rowH: 30, narrowRowH: 42 });
  const x = linear([0, 1], [A.left, A.right]);
  const count = A.narrow ? 4 : 5;
  out.push(...rowGrid(A, x, { count }));
  out.push(axis({ scale: x, orient: "bottom", at: A.bottom, span: [A.top, A.bottom], grid: false, title: L.x, count, format: (t) => `${Math.round(t * 100)}%` }));
  c.order.forEach((m, i) => {
    const y = A.cy(i), xs = x(m[p.sim] / 100), xr = x(m[p.real] / 100);
    out.push(A.label(i, m.name, { note: notes[i] }));
    out.push(el("line", { x1: Math.min(xs, xr) + 4, x2: Math.max(xs, xr) - 4, y1: y, y2: y, stroke: C.ink3, "stroke-width": 1.4 }));
    out.push(el("circle", { cx: xr, cy: y, r: 4.4, fill: R.env, stroke: C.paper, "stroke-width": 1.5 }));
    out.push(el("circle", { cx: xs, cy: y, r: 4, fill: C.paper, stroke: R.sut, "stroke-width": 2 }));
  });

  // The null distribution of rho for six systems.
  const t2 = A.bottom + 62;
  out.push(text(8, t2, L.bottom, { "font-size": TYPE.small, class: "fig-t-strong" }));
  const narrow = A.narrow;
  const fTop = t2 + 34, fH = narrow ? 120 : 140;
  const kmax = Math.max(...BINS.map((b) => b.k));
  const by = linear([0, Math.ceil(kmax / 10) * 10], [fTop + fH, fTop]);
  const yFmt = (t: number) => String(Math.round(t));
  const left = titledLeft({ scale: by, count: 3, format: yFmt }, narrow ? 40 : 56) + 2, right = W - 14;
  const bx = linear([-1.05, 1.05], [left, right]);
  out.push(axis({ scale: by, orient: "left", at: left, grid: false, title: L.by, count: 3, format: yFmt }));
  out.push(axis({ scale: bx, orient: "bottom", at: fTop + fH, grid: false, title: L.bx, ticks: [-1, -0.5, 0, 0.5, 1], format: (t) => fixed(t, 1) }));
  const bw = Math.max(2, (bx(2 / 35) - bx(0)) * 0.78);
  for (const b of BINS) {
    const tail = Math.abs(b.v) >= CRIT - TOL;
    out.push(el("rect", { x: bx(b.v) - bw / 2, y: by(b.k), width: bw, height: fTop + fH - by(b.k), fill: tail ? C.ink2 : C.grid }));
  }
  const r = c.sp.r, xo = bx(r), xm = bx(-r);
  out.push(el("line", { x1: xm, x2: xm, y1: fTop - 4, y2: fTop + fH, stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  out.push(el("line", { x1: xo, x2: xo, y1: fTop - 4, y2: fTop + fH, stroke: R.mark, "stroke-width": 2 }));
  // Labels above the plot, clear of every mark: the observed value on the side away from
  // the right edge, and the tail share at the left.
  const obs = tpl(L.obs, { r: v.r }), ow = labelWidth(obs, 6.6, TYPE.small);
  const ox = xo + 6 + ow <= right ? xo + 6 : xo - 6 - ow;
  out.push(text(ox, fTop - 8, obs, { "font-size": TYPE.small, class: "fig-t-num fig-t-strong" }));
  const ry = fTop + fH + 54;
  const tail = tpl(L.tail, { t: `${((pTwo(CRIT) / NULL.length) * 100).toFixed(1)}%` });
  const lg2 = legend(8, ry, W - 16, [
    { kind: "band", color: C.ink2, label: tail },
    { kind: "band", color: C.grid, label: L.rest },
  ]);
  out.push(lg2.svg);
  const ro = readoutNum(spaced(tpl(L.read, v), lang), W, ry + lg2.height + 10);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return spaced(tpl(labels[lang].describe, vars(st.p, lang)), lang);
}

export default defineFigure({
  name: "c42-simreal",
  title: { en: "Simulation against real robots, six pairs", zh: "仿真成绩与真机成绩：六对数据" },
  labels: {
    zh: Object.fromEntries(Object.entries(labels.zh)) as Record<string, string>,
    en: Object.fromEntries(Object.entries(labels.en)) as Record<string, string>,
  },
  params,
  snapshots: {
    cobot: (p) => ({ ...p, sim: "simAvg", real: "cobot" }),
    psr: (p) => ({ ...p, real: "psr" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
