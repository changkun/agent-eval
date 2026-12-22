// A leaderboard with intervals and rank ranges, on the book's simulated companion data.
// For the coding project (standard resources) or the travel project (simulated user U1),
// the seven systems' success rates over 60 tasks, infrastructure errors left out: the
// per-task means averaged, with Wilson's 95% interval on the number of tasks (left), and a
// range of ranks for each system (right). Three ways to get the range: a percentile
// bootstrap over tasks (2,000 resamples; a system's range is the 2.5th to 97.5th
// percentile of its rank, ties sharing the better rank); chapter 12's rule from pairwise
// intervals (best rank 1 plus the number of systems clearly above, worst rank 7 minus the
// number clearly below, "clearly" meaning a paired 95% t interval of the per-task
// differences that excludes 0); and the same rule with Bonferroni intervals over all 21
// pairs. The magenta tick and ring are each system's true mean over these tasks and its
// true rank in the generative model. Tasks are treated as independent draws; the data are
// simulated (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { readoutNum, tQuantile, wilsonP } from "./lib/intervals.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

type Proj = "coding" | "travel";
type Method = "boot" | "pair" | "simul";
const SYS = ["M1-H1", "M1-H2", "M2-H1", "M2-H2", "M3-H1", "M3-H2", "M2-H1+"];
const LEVEL: Record<Proj, string> = { coding: "standard", travel: "U1" };
const K = SYS.length, PAIRS = (K * (K - 1)) / 2, B = 2000;

// Per-task mean outcome of each system, over the tasks every system has.
function taskMatrix(project: Proj): number[][] {
  const sum = new Map<string, number[]>(), cnt = new Map<string, number[]>();
  for (const r of dataset(project).trials.rows as Record<string, unknown>[]) {
    const j = SYS.indexOf(r.system as string);
    if (j < 0 || r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    const t = r.task as string;
    if (!sum.has(t)) { sum.set(t, new Array(K).fill(0)); cnt.set(t, new Array(K).fill(0)); }
    (sum.get(t) as number[])[j] += Number(r.success);
    (cnt.get(t) as number[])[j] += 1;
  }
  return [...sum.keys()].sort()
    .filter((t) => (cnt.get(t) as number[]).every((c) => c > 0))
    .map((t) => (sum.get(t) as number[]).map((s, j) => s / (cnt.get(t) as number[])[j]));
}

// Rank 1 is the highest; ties share the better rank.
function ranks(m: number[]): number[] {
  return m.map((v) => 1 + m.filter((u) => u > v).length);
}

interface Board {
  n: number;
  est: number[]; lo: number[]; hi: number[];
  truth: number[]; trueRank: number[];
  range: Record<Method, Array<[number, number]>>;
  first: number[]; // share of bootstrap resamples in which each system ranks first
}

const memo = new Map<Proj, Board>();
function board(project: Proj): Board {
  const hit = memo.get(project);
  if (hit) return hit;
  const M = taskMatrix(project), n = M.length;
  const est = SYS.map((_, j) => M.reduce((s, r) => s + r[j], 0) / n);
  const wl = est.map((p) => wilsonP(p, n));
  const tp = dataset(project).truth.p as Record<string, Record<string, number[]>>;
  const truth = SYS.map((s) => { const v = tp[LEVEL[project]][s]; return v.reduce((x, y) => x + y, 0) / v.length; });

  // Bootstrap over tasks.
  const r = rng(2020);
  const R0: number[][] = SYS.map(() => []);
  const first = new Array(K).fill(0);
  for (let b = 0; b < B; b++) {
    const m = new Array(K).fill(0);
    for (let i = 0; i < n; i++) { const row = M[Math.floor(r() * n)]; for (let j = 0; j < K; j++) m[j] += row[j]; }
    ranks(m).forEach((rk, j) => { R0[j].push(rk); if (rk === 1) first[j]++; });
  }
  const q = (xs: number[], p: number) => [...xs].sort((a, b) => a - b)[Math.ceil(p * xs.length) - 1];
  const boot = R0.map((xs) => [q(xs, 0.025), q(xs, 0.975)] as [number, number]);

  // Chapter 12's rule from paired intervals.
  const fromPairs = (alpha: number) => {
    const tq = tQuantile(1 - alpha / 2, n - 1);
    return SYS.map((_, i) => {
      let above = 0, below = 0;
      for (let j = 0; j < K; j++) {
        if (j === i) continue;
        const d = M.map((row) => row[j] - row[i]);
        const md = d.reduce((s, x) => s + x, 0) / n;
        const se = Math.sqrt(d.reduce((s, x) => s + (x - md) ** 2, 0) / (n - 1) / n);
        if (md - tq * se > 0) above++;
        if (md + tq * se < 0) below++;
      }
      return [1 + above, K - below] as [number, number];
    });
  };
  const out: Board = {
    n, est, lo: wl.map((w) => w[0]), hi: wl.map((w) => w[1]), truth, trueRank: ranks(truth),
    range: { boot, pair: fromPairs(0.05), simul: fromPairs(0.05 / PAIRS) },
    first: first.map((f) => f / B),
  };
  memo.set(project, out);
  return out;
}

const labels = {
  zh: {
    ci: "Wilson 95% 区间", est: "估计", truth: "真实值", range: "名次范围", trueRank: "真实名次",
    x: "成功率", xr: "名次（1 为最好）", note: "第 {a}–{b} 名", noteOne: "第 {a} 名",
    m_boot: "自助法", m_pair: "两两区间", m_simul: "两两区间，同时校正",
    read: "{name}（模拟数据）：{n} 个任务、7 个被测系统，名次范围按“{method}”。{fixedS}{firstS}{cover}",
    firstS: "{top} 在 {p1} 的自助样本里排第一。",
    fixedSome: "名次能确定的系统有 {fixed}。", fixedNone: "没有一个系统的名次能确定。",
    coverAll: "7 个系统的真实名次都落在各自的范围里。",
    coverSome: "{miss} 的真实名次落在范围之外。",
    describe: "{name}的模拟数据中 7 个被测系统的成功率与名次范围（{method}）。{fixedS}",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目",
  },
  en: {
    ci: "Wilson 95% interval", est: "Estimate", truth: "True value", range: "Rank range", trueRank: "True rank",
    x: "Success rate", xr: "Rank (1 is best)", note: "rank {a}–{b}", noteOne: "rank {a}",
    m_boot: "bootstrap", m_pair: "pairwise intervals", m_simul: "pairwise intervals, simultaneous",
    read: "{name} (simulated data): {n} tasks, 7 systems, rank ranges by \"{method}\". {fixedS}{firstS}{cover}",
    firstS: "{top} ranks first in {p1} of the bootstrap resamples. ",
    fixedSome: "Systems whose rank is settled: {fixed}. ", fixedNone: "No system's rank is settled. ",
    coverAll: "All 7 true ranks lie inside their ranges.",
    coverSome: "The true rank of {miss} lies outside its range.",
    describe: "Success rates and rank ranges ({method}) of the 7 systems under test, simulated data. {name}. {fixedS}",
    name_coding: "Coding and operations project", name_travel: "Travel booking and customer service project",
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
    kind: "choice", label: { en: "Rank range", zh: "名次范围" }, default: "boot", control: "buttons",
    options: [
      { value: "boot", label: { en: "Bootstrap", zh: "自助法" } },
      { value: "pair", label: { en: "Pairwise", zh: "两两区间" } },
      { value: "simul", label: { en: "Pairwise, simultaneous", zh: "两两区间，同时校正" } },
    ],
  },
} as const;

type P = { project: Proj; method: Method };

function vars(p: P, lang: Lang) {
  const L = labels[lang], b = board(p.project), rg = b.range[p.method];
  const sep = lang === "zh" ? "、" : ", ";
  const fixedIdx = SYS.map((_, j) => j).filter((j) => rg[j][0] === rg[j][1]).sort((x, y) => rg[x][0] - rg[y][0]);
  const fixed = fixedIdx.map((j) => `${SYS[j]}（${tpl(L.noteOne, { a: rg[j][0] })}）`).join(sep);
  const miss = SYS.map((_, j) => j).filter((j) => b.trueRank[j] < rg[j][0] || b.trueRank[j] > rg[j][1]);
  const top = SYS.map((_, j) => j).sort((x, y) => b.est[y] - b.est[x])[0];
  return {
    name: L[`name_${p.project}`], n: b.n, method: L[`m_${p.method}`],
    fixedS: fixedIdx.length ? tpl(L.fixedSome, { fixed: lang === "zh" ? fixed : fixed.replace(/（/g, " (").replace(/）/g, ")") }) : L.fixedNone,
    firstS: p.method === "boot" ? tpl(L.firstS, { top: SYS[top], p1: pct(b.first[top], 1) }) : "",
    cover: miss.length ? tpl(L.coverSome, { miss: miss.map((j) => SYS[j]).join(sep) }) : L.coverAll,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const b = board(p.project), rg = b.range[p.method];
  const order = SYS.map((_, j) => j).sort((x, y) => b.est[y] - b.est[x]);
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.ci, width: 2 },
    { kind: "dot", color: R.sut, label: L.est },
    { kind: "line", color: R.mark, label: L.truth, width: 2 },
    { kind: "band", color: R.sutBand, label: L.range },
    { kind: "ring", color: R.mark, label: L.trueRank },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 8;
  const rw = rows({ w: W, top, n: K, gutter: 66, noteGutter: 82, rowH: 28, narrowRowH: 38 });
  const span = rw.right - rw.left, gap = rw.narrow ? 22 : 30;
  const xA = linear([0.1, 0.9], [rw.left, rw.left + span * 0.58 - gap / 2]);
  const xR = linear([0.5, K + 0.5], [rw.left + span * 0.58 + gap / 2, rw.right]);
  // Gridlines per row on a phone, so none crosses a name line (rowGrid).
  out.push(...rowGrid(rw, xA, { ticks: [0.2, 0.4, 0.6, 0.8] }, rw.bottom + 4));
  out.push(axis({ scale: xA, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: false, title: L.x, ticks: [0.2, 0.4, 0.6, 0.8], format: (v) => pct(v) }));
  out.push(...rowGrid(rw, xR, { ticks: [1, 2, 3, 4, 5, 6, 7] }, rw.bottom + 4));
  out.push(axis({ scale: xR, orient: "bottom", at: rw.bottom + 4, span: [top, rw.bottom + 4], grid: false, title: L.xr, ticks: [1, 2, 3, 4, 5, 6, 7], format: (v) => `${v}` }));
  order.forEach((j, i) => {
    const y = rw.cy(i), [a, z] = rg[j];
    const lab = rw.label(i, SYS[j], { note: a === z ? tpl(L.noteOne, { a }) : tpl(L.note, { a, b: z }), strong: a === z });
    // At narrow widths the name sits above its row, where gridlines run; a paper halo keeps it legible.
    out.push(rw.narrow ? lab.replace(/class="([^"]*)"/, 'class="$1 fig-t-halo"') : lab);
    out.push(el("line", { x1: xA(b.lo[j]), x2: xA(b.hi[j]), y1: y, y2: y, stroke: R.sut, "stroke-width": 2 }));
    out.push(el("line", { x1: xA(b.truth[j]), x2: xA(b.truth[j]), y1: y - 7, y2: y + 7, stroke: R.mark, "stroke-width": 2 }));
    out.push(el("circle", { cx: xA(b.est[j]), cy: y, r: 4.5, fill: R.sut, stroke: C.paper, "stroke-width": 1.2 }));
    out.push(el("rect", { x: xR(a - 0.4), y: y - 7, width: xR(z + 0.4) - xR(a - 0.4), height: 14, rx: 4, fill: R.sutBand, stroke: R.sut, "stroke-width": 1 }));
    out.push(el("circle", { cx: xR(b.trueRank[j]), cy: y, r: 5, fill: "none", stroke: R.mark, "stroke-width": 2 }));
  });
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 8, rw.bottom + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c20-ranks",
  title: { en: "A leaderboard with rank ranges", zh: "带名次范围的排行榜" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    pair: (p) => ({ ...p, method: "pair" }),
    simul: (p) => ({ ...p, method: "simul" }),
    travel: (p) => ({ ...p, project: "travel" }),
  },
});

// Exposed for the chapter's numbers.
export { board, SYS };
