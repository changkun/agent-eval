// Comparing every pair of six systems at once, on the book's simulated companion data.
// For the coding or travel project, each row is one of the 15 pairs of the six base
// systems (M1 to M3 with harnesses H1 and H2): the paired difference of per-task means
// (main design, infrastructure errors left out), its two-sided 95% t interval (thick)
// and the Bonferroni interval at level 1 - 0.05/15 (thin), as code/stats/compare.py
// --pairs computes them; the magenta tick is the true difference of the generative model
// over these tasks. Rows are sorted by p-value. A filled dot is a pair the chosen rule
// calls different at a family level of 5%: no correction, Bonferroni, Holm's step-down,
// or Benjamini-Hochberg's false discovery rate. Below, the same four rules on a family
// where nothing differs: six systems that share one system's true per-task success
// probabilities, 60 tasks resampled each time, 5 trials each, 15 paired tests, 2,000
// times; the bars are the share of families with at least one pair called different,
// with Wilson 95% intervals. The data are simulated (src/figures/lib/dataset.ts), not
// real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { readoutNum, wrapNum } from "./lib/intervals.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaCdf, wilson } from "bookkit/figures/lib/stats.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";

type Proj = "coding" | "travel";
type Method = "none" | "bonferroni" | "holm" | "bh";
const SYS = ["M1-H1", "M1-H2", "M2-H1", "M2-H2", "M3-H1", "M3-H2"];
const LEVEL: Record<Proj, string> = { coding: "standard", travel: "U1" };
const ALPHA = 0.05;

// Two-sided p-value and quantile of Student's t.
function tcdfUpper(t: number, v: number): number { return 0.5 * betaCdf(v / (v + t * t), v / 2, 0.5); }
function pTwo(t: number, v: number): number { return 2 * tcdfUpper(Math.abs(t), v); }
function tq(p: number, v: number): number {
  let lo = 0, hi = 50;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (1 - tcdfUpper(mid, v) < p) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

function adjust(p: number[], m: Method): number[] {
  const n = p.length, idx = p.map((_, i) => i).sort((a, b) => p[a] - p[b]);
  const out = new Array<number>(n);
  if (m === "none") return [...p];
  if (m === "bonferroni") return p.map((v) => Math.min(1, v * n));
  if (m === "holm") {
    let run = 0;
    idx.forEach((i, k) => { run = Math.max(run, Math.min(1, (n - k) * p[i])); out[i] = run; });
    return out;
  }
  let run = 1;
  for (let k = n - 1; k >= 0; k--) { const i = idx[k]; run = Math.min(run, (p[i] * n) / (k + 1)); out[i] = Math.min(1, run); }
  return out;
}

// Per-task mean outcome of each base system, over the tasks every system has.
function taskMatrix(project: Proj): number[][] {
  const sum = new Map<string, number[]>(), cnt = new Map<string, number[]>();
  for (const r of dataset(project).trials.rows as Record<string, unknown>[]) {
    const j = SYS.indexOf(r.system as string);
    if (j < 0 || r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    const t = r.task as string;
    if (!sum.has(t)) { sum.set(t, new Array(SYS.length).fill(0)); cnt.set(t, new Array(SYS.length).fill(0)); }
    (sum.get(t) as number[])[j] += Number(r.success);
    (cnt.get(t) as number[])[j] += 1;
  }
  return [...sum.keys()].sort()
    .filter((t) => (cnt.get(t) as number[]).every((c) => c > 0))
    .map((t) => (sum.get(t) as number[]).map((s, j) => s / (cnt.get(t) as number[])[j]));
}

interface PairRow { a: number; b: number; mean: number; se: number; p: number; truth: number }
interface Fam { rows: PairRow[]; n: number; q95: number; qB: number }

function pairStats(M: number[][], a: number, b: number): { mean: number; se: number; p: number } {
  const n = M.length, d = M.map((r) => r[b] - r[a]);
  const mean = d.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(d.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1));
  const se = sd / Math.sqrt(n);
  return { mean, se, p: se > 0 ? pTwo(mean / se, n - 1) : mean === 0 ? 1 : 0 };
}

const famMemo = new Map<Proj, Fam>();
function family(project: Proj): Fam {
  const hit = famMemo.get(project);
  if (hit) return hit;
  const M = taskMatrix(project);
  const tp = dataset(project).truth.p as Record<string, Record<string, number[]>>;
  const truthMean = (s: string) => { const v = tp[LEVEL[project]][s]; return v.reduce((x, y) => x + y, 0) / v.length; };
  const out: PairRow[] = [];
  for (let a = 0; a < SYS.length; a++) for (let b = a + 1; b < SYS.length; b++) {
    out.push({ a, b, ...pairStats(M, a, b), truth: truthMean(SYS[b]) - truthMean(SYS[a]) });
  }
  const n = M.length, m = out.length;
  const fam = { rows: out.sort((x, y) => x.p - y.p), n, q95: tq(1 - ALPHA / 2, n - 1), qB: tq(1 - ALPHA / (2 * m), n - 1) };
  famMemo.set(project, fam);
  return fam;
}

// The null family: six systems with one system's true per-task probabilities.
const nullMemo = new Map<Proj, Record<Method, number>>();
const REPS = 2000;
function nullFamily(project: Proj): Record<Method, number> {
  const hit = nullMemo.get(project);
  if (hit) return hit;
  const tp = dataset(project).truth.p as Record<string, Record<string, number[]>>;
  const p0 = tp[LEVEL[project]]["M1-H1"];
  const r = rng(2017);
  const any: Record<Method, number> = { none: 0, bonferroni: 0, holm: 0, bh: 0 };
  const N = 60, K = 5;
  for (let rep = 0; rep < REPS; rep++) {
    const M: number[][] = [];
    for (let t = 0; t < N; t++) {
      const pt = p0[Math.floor(r() * p0.length)];
      const row: number[] = [];
      for (let j = 0; j < SYS.length; j++) { let s = 0; for (let k = 0; k < K; k++) s += r() < pt ? 1 : 0; row.push(s / K); }
      M.push(row);
    }
    const ps: number[] = [];
    for (let a = 0; a < SYS.length; a++) for (let b = a + 1; b < SYS.length; b++) ps.push(pairStats(M, a, b).p);
    for (const m of ["none", "bonferroni", "holm", "bh"] as Method[]) if (adjust(ps, m).some((v) => v < ALPHA)) any[m]++;
  }
  nullMemo.set(project, any);
  return any;
}

const labels = {
  zh: {
    ci: "95% 区间", bonf: "Bonferroni 区间", yes: "按所选规则判为不同", no: "判不出", truth: "真实差（生成模型）",
    x: "差（百分点）", note: "p {p}", noteAdj: "校正 {p}",
    m_none: "不校正", m_bonferroni: "Bonferroni", m_holm: "Holm", m_bh: "BH",
    nullTitle: "6 个真实相同的系统，至少判出一对“不同”的比例（{r} 次模拟）",
    read: "{name}（模拟数据）：{n} 个共同任务上 15 对两两比较。不校正时 {k0} 对判为不同；Bonferroni {k1} 对，Holm {k2} 对，BH {k3} 对。15 个 95% 区间中有 {miss} 个没有盖住生成模型的真实差，Bonferroni 区间有 {missB} 个。在 6 个真实相同的系统上，不校正时 {f0} 的模拟至少判出一对“不同”，Bonferroni {f1}，Holm {f2}，BH {f3}。",
    describe: "{name}的模拟数据中，15 对系统两两比较，按“{method}”判为不同的有 {k} 对；真实相同的 6 个系统上，不校正时 {f0} 的模拟至少判出一对。",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目",
  },
  en: {
    ci: "95% interval", bonf: "Bonferroni interval", yes: "called different by the chosen rule", no: "not called different", truth: "True difference (generative model)",
    x: "Difference (percentage points)", note: "p {p}", noteAdj: "corr. {p}",
    m_none: "no correction", m_bonferroni: "Bonferroni", m_holm: "Holm", m_bh: "BH",
    nullTitle: "6 truly equal systems: share calling at least one pair 'different' ({r} simulations)",
    read: "The {name} (simulated data): 15 pairwise comparisons on {n} common tasks. Without correction {k0} pairs are called different; Bonferroni {k1}, Holm {k2}, BH {k3}. Of the 15 95% intervals, {miss} did not cover the true difference of the generative model; of the Bonferroni intervals, {missB}. On six truly equal systems, {f0} of the simulations call at least one pair different without correction, Bonferroni {f1}, Holm {f2}, BH {f3}.",
    describe: "In the {name}'s simulated data, of the 15 pairwise comparisons {k} are called different under \"{method}\"; on six truly equal systems, {f0} of the simulations call at least one pair different without correction.",
    name_coding: "coding project", name_travel: "travel booking and customer service project",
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
  method: {
    kind: "choice", label: { en: "Rule", zh: "规则" }, default: "holm", control: "buttons",
    options: [
      { value: "none", label: { en: "No correction", zh: "不校正" } },
      { value: "bonferroni", label: { en: "Bonferroni", zh: "Bonferroni" } },
      { value: "holm", label: { en: "Holm", zh: "Holm" } },
      { value: "bh", label: { en: "BH", zh: "BH" } },
    ],
  },
} as const;

type P = { project: Proj; method: Method };
const METHODS: Method[] = ["none", "bonferroni", "holm", "bh"];

function vars(p: P, lang: Lang) {
  const L = labels[lang], F = family(p.project), nf = nullFamily(p.project);
  const ps = F.rows.map((r) => r.p);
  const k = (m: Method) => adjust(ps, m).filter((v) => v < ALPHA).length;
  const miss = F.rows.filter((r) => Math.abs(r.truth - r.mean) > F.q95 * r.se).length;
  const missB = F.rows.filter((r) => Math.abs(r.truth - r.mean) > F.qB * r.se).length;
  return {
    name: L[`name_${p.project}`], n: F.n, k0: k("none"), k1: k("bonferroni"), k2: k("holm"), k3: k("bh"), k: k(p.method),
    method: L[`m_${p.method}`], miss, missB,
    f0: pct(nf.none / REPS, 1), f1: pct(nf.bonferroni / REPS, 1), f2: pct(nf.holm / REPS, 1), f3: pct(nf.bh / REPS, 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const F = family(p.project), adj = adjust(F.rows.map((r) => r.p), p.method);
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.ci, width: 3 },
    { kind: "line", color: R.sut, label: L.bonf, width: 1.2 },
    { kind: "dot", color: R.sut, label: L.yes },
    { kind: "ring", color: R.sut, label: L.no },
    { kind: "line", color: R.mark, label: L.truth, width: 2 },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 6;
  const rw = rows({ w: W, top, n: F.rows.length, gutter: 116, noteGutter: 150, rowH: 24, narrowRowH: 36 });
  const lo = Math.min(...F.rows.map((r) => Math.min(r.mean - F.qB * r.se, r.truth))), hi = Math.max(...F.rows.map((r) => Math.max(r.mean + F.qB * r.se, r.truth)));
  const x = linear([lo - 0.01, hi + 0.01], [rw.left, rw.right]);
  out.push(axis({ scale: x, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: !rw.narrow, title: L.x, count: rw.narrow ? 5 : 8, format: (v) => `${Math.round(v * 100)}` }));
  // On a phone the names sit above the marks: the zero line is drawn across each row's marks only.
  if (rw.narrow) F.rows.forEach((_, i) => out.push(el("line", { x1: x(0), x2: x(0), y1: rw.cy(i) - 8, y2: rw.cy(i) + 8, stroke: C.ink3, "stroke-width": 1 })));
  else out.push(el("line", { x1: x(0), x2: x(0), y1: top, y2: rw.bottom + 4, stroke: C.ink3, "stroke-width": 1 }));
  const f3 = (v: number) => (v < 0.001 ? "<0.001" : v.toFixed(3));
  F.rows.forEach((r, i) => {
    const y = rw.cy(i), sig = adj[i] < ALPHA;
    const name = `${SYS[r.b]} − ${SYS[r.a]}`;
    const note = p.method === "none" ? tpl(L.note, { p: f3(r.p) }) : `${tpl(L.note, { p: f3(r.p) })} · ${tpl(L.noteAdj, { p: f3(adj[i]) })}`;
    out.push(rw.label(i, name, { note, strong: sig }));
    out.push(el("line", { x1: x(r.mean - F.qB * r.se), x2: x(r.mean + F.qB * r.se), y1: y, y2: y, stroke: R.sut, "stroke-width": 1.2 }));
    out.push(el("line", { x1: x(r.mean - F.q95 * r.se), x2: x(r.mean + F.q95 * r.se), y1: y, y2: y, stroke: R.sut, "stroke-width": 3 }));
    out.push(el("line", { x1: x(r.truth), x2: x(r.truth), y1: y - 7, y2: y + 7, stroke: R.mark, "stroke-width": 2 }));
    out.push(el("circle", { cx: x(r.mean), cy: y, r: 4.5, fill: sig ? R.sut : C.paper, stroke: sig ? C.paper : R.sut, "stroke-width": sig ? 1.4 : 1.8 }));
  });

  // The null family: one bar per rule, the selected one strong.
  const nf = nullFamily(p.project);
  // The title wraps on a phone; the panel starts below its last line.
  const tx = rw.narrow ? 14 : 10, tl = wrapNum(tpl(L.nullTitle, { r: REPS.toLocaleString("en-US") }), W - tx - 10);
  const t1 = rw.bottom + 62, t2 = t1 + (tl.length - 1) * 16;
  tl.forEach((ln, i) => out.push(text(tx, t1 + i * 16, ln, { "font-size": TYPE.small, class: "fig-t-muted" })));
  const nr = rows({ w: W, top: t2 + 8, n: METHODS.length, gutter: 116, noteGutter: 60, rowH: 22, narrowRowH: 34 });
  const xb = linear([0, 0.5], [nr.left, nr.right]);
  out.push(axis({ scale: xb, orient: "bottom", at: nr.bottom + 4, span: [t2 + 8, nr.bottom + 4], grid: !nr.narrow, ticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], format: (v) => pct(v) }));
  if (nr.narrow) METHODS.forEach((_, i) => out.push(el("line", { x1: xb(ALPHA), x2: xb(ALPHA), y1: nr.cy(i) - 8, y2: nr.cy(i) + 8, stroke: C.ink3, "stroke-dasharray": "4 3" })));
  else out.push(el("line", { x1: xb(ALPHA), x2: xb(ALPHA), y1: t2 + 8, y2: nr.bottom + 4, stroke: C.ink3, "stroke-dasharray": "4 3" }));
  METHODS.forEach((m, i) => {
    const y = nr.cy(i), v = nf[m] / REPS, [wl, wh] = wilson(nf[m], REPS), on = m === p.method;
    out.push(nr.label(i, L[`m_${m}`], { note: pct(v, 1), strong: on }));
    out.push(el("rect", { x: xb(0), y: y - 6, width: Math.max(1, xb(v) - xb(0)), height: 12, fill: on ? R.sut : R.sutBand, rx: 2 }));
    out.push(el("line", { x1: xb(wl), x2: xb(wh), y1: y, y2: y, stroke: C.ink, "stroke-width": 1.4 }));
  });
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 24, nr.bottom + 44);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c17-pairs",
  title: { en: "Fifteen comparisons at once", zh: "同时做 15 个比较" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    none: (p) => ({ ...p, method: "none" }),
    travel: (p) => ({ ...p, project: "travel" }),
  },
});
