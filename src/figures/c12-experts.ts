// How well the two experts of the companion dataset's research project agree (simulated
// data). Each report the research agent wrote is scored 1 to 5 by two experts; the
// figure uses every report of the main design that was not lost to the infrastructure
// (219 reports) and computes, as code/stats/agreement.py does:
//   exact agreement, Cohen's kappa, kappa with quadratic weights, ordinal Krippendorff's
//   alpha on the 1–5 scores; agreement and kappa with 3 or more as a pass; agreement,
//   kappa and agreement on the rare class with 5 as excellent.
// The dot and whisker are the estimate on all reports with a 95% bootstrap interval
// that resamples whole tasks (20 tasks, 2000 resamples, mulberry32 with seed 12, linear
// interpolation between order statistics): the same numbers agreement.py prints. A
// resample in which a coefficient is undefined (both experts put every report in one
// class) is left out. The rings are the same coefficient on each of seven groups of
// about 31 reports (report i goes to group i mod 7): what a single exercise of about 30
// items might have found. A group with no kappa (no report reaches 5) has no ring.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { dataset } from "./lib/dataset.ts";
import { quantile } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { rowGrid, rowLines } from "./lib/charts.ts";

const REPS = 2000, SEED = 12, GROUPS = 7;
const KEYS = ["exact", "kappa", "kappa_w", "alpha_ord", "po@3", "kappa@3", "po@5", "kappa@5", "ppos@5"] as const;
type Key = typeof KEYS[number];
const RATE = new Set<Key>(["exact", "po@3", "po@5", "ppos@5"]);

const labels = {
  zh: {
    "r_exact": "1–5 分：完全一致率",
    "r_kappa": "1–5 分：kappa",
    "r_kappa_w": "1–5 分：二次加权 kappa",
    "r_alpha_ord": "1–5 分：alpha（有序）",
    "r_po@3": "≥3 分算合格：一致率",
    "r_kappa@3": "≥3 分算合格：kappa",
    "r_po@5": "5 分算优秀：一致率",
    "r_kappa@5": "5 分算优秀：kappa",
    "r_ppos@5": "5 分算优秀：“优秀”上的一致",
    x: "比例或系数",
    est: "219 份报告上的值与 95% 区间（按任务整组重抽）", ring: "每 31 份左右一组，7 组各自的值",
    read: "模拟数据。两名专家在 1–5 分上完全一致的只有 {exact}，kappa {kappa}（95% 区间 {kappa_lo} 到 {kappa_hi}）；二次加权 kappa {kw}、有序 alpha {ao}，因为差一分的分歧占了大半。以 5 分为优秀时，一致率高达 {po5}，kappa 却只有 {k5}：甲给了 {e5a} 份 5 分，乙给了 {e5b} 份，两人都给 5 分的只有 {both5} 份。7 组各约 31 份报告，二次加权 kappa 从 {kwmin} 到 {kwmax}。",
    describe: "随书模拟数据中研究项目两名专家对 219 份报告的评分一致性。1–5 分上完全一致率 {exact}，kappa {kappa}，二次加权 kappa {kw}，有序 alpha {ao}。以 5 分为优秀时，一致率 {po5}，kappa {k5}。每个值带按任务重抽的 95% 区间，另画出 7 组各约 31 份报告上的值。",
  },
  en: {
    "r_exact": "1 to 5: exact agreement",
    "r_kappa": "1 to 5: kappa",
    "r_kappa_w": "1 to 5: quadratic weighted kappa",
    "r_alpha_ord": "1 to 5: alpha (ordinal)",
    "r_po@3": "pass (3 or more): agreement",
    "r_kappa@3": "pass (3 or more): kappa",
    "r_po@5": "excellent (5): agreement",
    "r_kappa@5": "excellent (5): kappa",
    "r_ppos@5": "excellent (5): positive agreement",
    x: "Proportion or coefficient",
    est: "Value on 219 reports, 95% interval (by whole tasks)", ring: "Value on each of 7 groups of about 31 reports",
    read: "Simulated data. On the 1 to 5 scores the two experts agree exactly on only {exact} of the reports, with kappa {kappa} (95% interval {kappa_lo} to {kappa_hi}); quadratic weighted kappa is {kw} and ordinal alpha {ao}, because more than half of the disagreements are by one point. With 5 as excellent, percent agreement is as high as {po5} but kappa only {k5}: A gave 5 to {e5a} reports, B to {e5b}, and both to only {both5}. Across the 7 groups of about 31 reports each, quadratic weighted kappa runs from {kwmin} to {kwmax}.",
    describe: "Agreement of the two experts of the research project in the companion simulated data on 219 reports. On the 1 to 5 scores exact agreement is {exact}, kappa {kappa}, quadratic weighted kappa {kw}, ordinal alpha {ao}. With 5 as excellent, percent agreement is {po5} and kappa {k5}. Each value has a 95% interval from resampling tasks, and the values on 7 groups of about 31 reports are drawn too.",
  },
};

type P = Record<string, never>;

// --- the coefficients, as code/stats/judges.py and agreement.py compute them ---------

function uniq(v: number[]): number[] { return [...new Set(v)].sort((a, b) => a - b); }

function cohen(x: number[], y: number[], quadratic: boolean): number {
  const cats = uniq([...x, ...y]), k = cats.length;
  if (k < 2) return NaN;
  const ix = new Map(cats.map((c, i) => [c, i]));
  const O = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let t = 0; t < x.length; t++) O[ix.get(x[t])!][ix.get(y[t])!] += 1;
  const n = x.length;
  const row = O.map((r) => r.reduce((a, b) => a + b, 0) / n);
  const col = cats.map((_, j) => O.reduce((a, r) => a + r[j], 0) / n);
  let wo = 0, we = 0;
  const span = cats[k - 1] - cats[0];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const w = quadratic ? ((cats[i] - cats[j]) / span) ** 2 : (i !== j ? 1 : 0);
    wo += w * O[i][j] / n;
    we += w * row[i] * col[j];
  }
  return 1 - wo / we;
}

function alphaOrdinal(x: number[], y: number[]): number {
  const vals = uniq([...x, ...y]), k = vals.length;
  if (k < 2) return NaN;
  const ix = new Map(vals.map((c, i) => [c, i]));
  const O = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let t = 0; t < x.length; t++) { const a = ix.get(x[t])!, b = ix.get(y[t])!; O[a][b] += 1; O[b][a] += 1; }
  const nc = O.map((r) => r.reduce((a, b) => a + b, 0));
  const n = nc.reduce((a, b) => a + b, 0);
  const cum: number[] = [];
  nc.reduce((a, v, i) => (cum[i] = a + v), 0);
  let dO = 0, dE = 0;
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const lo = Math.min(i, j), hi = Math.max(i, j);
    const d = (cum[hi] - (cum[lo] - nc[lo]) - (nc[lo] + nc[hi]) / 2) ** 2;
    dO += O[i][j] * d;
    dE += nc[i] * nc[j] * d;
  }
  return 1 - dO / (dE / (n - 1));
}

function binary(a: number[], b: number[]) {
  const n = a.length;
  let yy = 0, nn = 0, yn = 0, ny = 0;
  for (let i = 0; i < n; i++) {
    if (a[i] && b[i]) yy++; else if (!a[i] && !b[i]) nn++; else if (a[i]) yn++; else ny++;
  }
  const both1 = yy / n, both0 = nn / n, a1b0 = yn / n, a0b1 = ny / n;
  const pa = both1 + a1b0, pb = both1 + a0b1, po = both1 + both0;
  const pe = pa * pb + (1 - pa) * (1 - pb);
  const pos = 2 * both1 + a1b0 + a0b1;
  return { po, kappa: pe < 1 ? (po - pe) / (1 - pe) : NaN, ppos: pos > 0 ? 2 * both1 / pos : NaN, yy, yn, ny };
}

function coefficients(x: number[], y: number[]): Record<Key, number> {
  const b3 = binary(x.map((v) => +(v >= 3)), y.map((v) => +(v >= 3)));
  const b5 = binary(x.map((v) => +(v >= 5)), y.map((v) => +(v >= 5)));
  let same = 0;
  for (let i = 0; i < x.length; i++) if (x[i] === y[i]) same++;
  return {
    exact: same / x.length, kappa: cohen(x, y, false), kappa_w: cohen(x, y, true), alpha_ord: alphaOrdinal(x, y),
    "po@3": b3.po, "kappa@3": b3.kappa, "po@5": b5.po, "kappa@5": b5.kappa, "ppos@5": b5.ppos,
  };
}

interface Result {
  n: number;
  est: Record<Key, number>;
  ci: Record<Key, [number, number]>;
  groups: Array<Record<Key, number>>;
  five: { a: number; b: number; both: number };
}

let cached: Result | null = null;

function compute(): Result {
  if (cached) return cached;
  const d = dataset("research");
  const x: number[] = [], y: number[] = [], task: string[] = [];
  for (const r of d.trials.rows) {
    if (r.infra_error || r.expert_1 === null || r.expert_2 === null) continue;
    x.push(r.expert_1); y.push(r.expert_2); task.push(r.task as string);
  }
  const est = coefficients(x, y);
  // Bootstrap over whole tasks, the same stream and order as agreement.boot.
  const names = [...new Set(task)].sort();
  const units = names.map((t) => task.flatMap((s, i) => (s === t ? [i] : [])));
  const u = rng(SEED), k = units.length;
  const draws = Object.fromEntries(KEYS.map((key) => [key, [] as number[]])) as Record<Key, number[]>;
  for (let r = 0; r < REPS; r++) {
    const pick: number[] = [];
    for (let j = 0; j < k; j++) pick.push(...units[Math.floor(u() * k)]);
    const c = coefficients(pick.map((i) => x[i]), pick.map((i) => y[i]));
    for (const key of KEYS) if (!Number.isNaN(c[key])) draws[key].push(c[key]);
  }
  const ci = Object.fromEntries(KEYS.map((key) => [key, [quantile(draws[key], 0.025), quantile(draws[key], 0.975)]])) as Record<Key, [number, number]>;
  const groups = Array.from({ length: GROUPS }, (_, gi) => {
    const idx = x.map((_, i) => i).filter((i) => i % GROUPS === gi);
    return coefficients(idx.map((i) => x[i]), idx.map((i) => y[i]));
  });
  const b5 = binary(x.map((v) => +(v >= 5)), y.map((v) => +(v >= 5)));
  cached = { n: x.length, est, ci, groups, five: { a: b5.yy + b5.yn, b: b5.yy + b5.ny, both: b5.yy } };
  return cached;
}

const fmt = (key: Key, v: number) => (RATE.has(key) ? pct(v, 1) : fixed(Math.abs(v) < 0.005 ? 0 : v, 2));

function vars(lang: Lang) {
  const r = compute();
  const kw = r.groups.map((g) => g.kappa_w);
  void lang;
  return {
    exact: fmt("exact", r.est.exact), kappa: fmt("kappa", r.est.kappa),
    kappa_lo: fmt("kappa", r.ci.kappa[0]), kappa_hi: fmt("kappa", r.ci.kappa[1]),
    kw: fmt("kappa_w", r.est.kappa_w), ao: fmt("alpha_ord", r.est.alpha_ord),
    po5: fmt("po@5", r.est["po@5"]), k5: fmt("kappa@5", r.est["kappa@5"]),
    e5a: r.five.a, e5b: r.five.b, both5: r.five.both,
    kwmin: fixed(Math.min(...kw), 2), kwmax: fixed(Math.max(...kw), 2),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const r = compute();
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.human, label: L.est },
    { kind: "ring", color: C.ink2, label: L.ring },
  ]);
  out.push(lg.svg);
  const lay = rows({ w: W, top: lg.height + 24, n: KEYS.length, gutter: 236, noteGutter: 58, rowH: 28 });
  const x = linear([-0.2, 1], [lay.left, lay.right]);
  // The gridlines and the zero line go per row on a phone, clear of the names above the
  // marks (rowGrid, rowLines).
  const ticks = lay.narrow ? [0, 0.5, 1] : [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1];
  out.push(...rowGrid(lay, x, { ticks }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, ticks, format: (v) => fixed(v, 1) }));
  out.push(...rowLines(lay, [x(0)], { stroke: C.ink3, "stroke-width": 1.1, "stroke-dasharray": "4 3" }, lay.bottom + 4));
  out.push(lay.rule(3), lay.rule(5));
  KEYS.forEach((key, i) => {
    const cy = lay.cy(i), [lo, hi] = r.ci[key], e = r.est[key];
    const name = (L as Record<string, string>)[`r_${key}`], note = fmt(key, e);
    out.push(lay.label(i, name, { note, strong: key === "kappa@5" }));
    for (const gr of r.groups) {
      const v = gr[key];
      if (!Number.isNaN(v)) out.push(el("circle", { cx: x(v), cy, r: 3.4, fill: "none", stroke: C.ink2, "stroke-width": 1.2, "stroke-opacity": 0.8 }));
    }
    const x1 = x(Math.max(-0.2, lo)), x2 = x(Math.min(1, hi));
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: R.human, "stroke-width": 2.2, "stroke-linecap": "round" }));
    for (const xx of [x1, x2]) out.push(el("line", { x1: xx, x2: xx, y1: cy - 5, y2: cy + 5, stroke: R.human, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(e), cy, r: 4.6, fill: R.human, stroke: C.paper, "stroke-width": 1.5 }));
  });
  // Narrower than the figure: the readout's tabular digits run wider than the wrap estimate.
  const ro = readout(tpl(L.read, vars(lang)), W - 32, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(lang));
}

export default defineFigure({
  name: "c12-experts",
  title: { en: "How well two experts agree", zh: "两名专家的一致性" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
