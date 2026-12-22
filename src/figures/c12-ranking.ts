// A ranking from pairwise comparisons, and how its uncertainty shrinks as comparisons
// are added. A constructed example at the scale of RoboArena's first round (seven
// policies, about 600 comparisons); the strengths are set for illustration, and
// RoboArena itself reports no intervals.
//
// Seven systems A to G have true strengths theta (log-odds scale, mean 0). Each
// comparison picks one of the 21 pairs with equal chance and lets a win for the first
// with probability sigmoid(theta_a − theta_b), from mulberry32 with seed 612 in the order
// code/stats/pairwise.py uses, so the first n comparisons are the same at every n and the
// script prints the same numbers. For the reader's n:
//   - the maximum likelihood estimate of the Bradley-Terry model (MM algorithm, mean 0),
//     with a 95% interval from the inverse Fisher information (the pseudo-inverse of the
//     Laplacian weighted by n_ij p_ij (1 − p_ij)), as a dot and whisker; the true strength
//     as a ring;
//   - each system's rank range: 1 + the number of systems whose difference from it has a
//     95% interval wholly above 0, to 7 − the number wholly below; no correction for the
//     21 comparisons made at once;
//   - below, the number of the 21 pairs told apart, against n (every 20 comparisons),
//     with a gap where the estimate does not exist; an interval cut by the axis ends in
//     an arrowhead.
// The estimate does not exist when some group of systems never lost to the rest (or
// never won): then the figure says so and draws only the true strengths.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { memo, rng } from "bookkit/figures/lib/random.ts";
import { sigmoid } from "bookkit/figures/lib/stats.ts";
import { spdInverse } from "bookkit/figures/lib/linalg.ts";
import { R } from "./lib/roles.ts";
import { rowGrid, textBox } from "./lib/charts.ts";

const THETA = [0.95, 0.75, 0.6, 0.35, 0.05, -0.8, -1.9];
const NAMES = ["A", "B", "C", "D", "E", "F", "G"];
const K = THETA.length, SEED = 612, Z = 1.96, XMIN = -3.5, XMAX = 2;
const PAIRS: Array<[number, number]> = [];
for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) PAIRS.push([i, j]);
const NMIN = 40, NMAX = 1500;
const CURVE = Array.from({ length: (NMAX - NMIN) / 20 + 1 }, (_, i) => NMIN + 20 * i);

const labels = {
  zh: {
    x: "强度 θ（对数几率，平均为 0）", est: "估计与 95% 区间", truth: "真实强度（为说明而设）",
    rank: "名次 {r}", none: "最大似然估计不存在",
    noneWhy: "{who} 与其余系统之间，有一方一次也没有胜过另一方",
    cx: "比较次数", cy: "分得开的对数", ct: "21 对系统里，强度之差的 95% 区间不含 0 的对数",
    read: "{n} 次比较，平均每对 {per} 次。21 对系统里，强度之差的 95% 区间不含 0 的有 {sep} 对；名次确定的系统有 {fixed} 个。A、B、C 的真实强度只差 0.35 以内，A 对 C 的胜率约 59%，它们的名次范围是 {abc}。",
    readNone: "{n} 次比较：{why}，似然函数可以无限增大，最大似然估计不存在。这时不报排名，先补比较。",
    describe: "构造的成对比较例子：七个系统，{n} 次比较。{body}",
  },
  en: {
    x: "Strength θ (log-odds, mean 0)", est: "Estimate and 95% interval", truth: "True strength (set for illustration)",
    rank: "rank {r}", none: "No maximum likelihood estimate",
    noneWhy: "between {who} and the other systems, one side never beat the other",
    cx: "Comparisons", cy: "Pairs told apart", ct: "Pairs of 21 whose 95% interval for the difference excludes 0",
    read: "{n} comparisons, {per} per pair on average. Of the 21 pairs of systems, {sep} have a 95% interval for the difference in strength that excludes 0; {fixed} systems have a definite rank. The true strengths of A, B, and C differ by no more than 0.35, and A beats C about 59% of the time; their rank ranges are {abc}.",
    readNone: "{n} comparisons: {why}, so the likelihood can always be increased and there is no maximum likelihood estimate. Report no ranking yet; add comparisons first.",
    describe: "A constructed example of pairwise comparisons: seven systems, {n} comparisons. {body}",
  },
};

const params = {
  n: { kind: "range", label: { en: "Comparisons", zh: "比较次数" }, min: NMIN, max: NMAX, default: 600, step: 10 },
} as const;

type P = { n: number };

// The whole stream once; the first n comparisons are a prefix of it.
const STREAM: Array<[number, number, number]> = (() => {
  const u = rng(SEED);
  const out: Array<[number, number, number]> = [];
  for (let t = 0; t < NMAX; t++) {
    const [a, b] = PAIRS[Math.floor(u() * PAIRS.length)];
    out.push([a, b, u() < sigmoid(THETA[a] - THETA[b]) ? 1 : 0]);
  }
  return out;
})();

function tables(n: number) {
  const N = Array.from({ length: K }, () => new Array<number>(K).fill(0));
  const W = Array.from({ length: K }, () => new Array<number>(K).fill(0));
  for (let t = 0; t < n; t++) {
    const [a, b, s] = STREAM[t];
    N[a][b]++; N[b][a]++; W[a][b] += s; W[b][a] += 1 - s;
  }
  return { N, W };
}

function reach(adj: (i: number, j: number) => boolean): Set<number> {
  const seen = new Set([0]), stack = [0];
  while (stack.length) {
    const i = stack.pop()!;
    for (let j = 0; j < K; j++) if (adj(i, j) && !seen.has(j)) { seen.add(j); stack.push(j); }
  }
  return seen;
}

// As pairwise.exists: the "beat at least once" graph must be strongly connected.
function missing(W: number[][]): number[] {
  const fwd = reach((i, j) => W[i][j] > 0);
  if (fwd.size < K) return [...Array(K).keys()].filter((i) => !fwd.has(i));
  const back = reach((i, j) => W[j][i] > 0);
  return [...Array(K).keys()].filter((i) => !back.has(i));
}

interface Fit { theta: number[]; cov: number[][]; ranks: Array<[number, number]>; sep: number; none: number[] }

const fit = memo((n: number): Fit => {
  const { N, W } = tables(n);
  const none = missing(W);
  if (none.length) return { theta: [], cov: [], ranks: [], sep: 0, none };
  const wins = W.map((r) => r.reduce((a, b) => a + b, 0));
  let p = new Array<number>(K).fill(1);
  for (let it = 0; it < 100000; it++) {
    const nxt = p.map((pi, i) => wins[i] / N[i].reduce((a, nij, j) => a + nij / (pi + p[j]), 0));
    const gm = Math.exp(nxt.reduce((a, v) => a + Math.log(v), 0) / K);
    const nrm = nxt.map((v) => v / gm);
    const done = Math.max(...nrm.map((v, i) => Math.abs(Math.log(v) - Math.log(p[i])))) < 1e-12;
    p = nrm;
    if (done) break;
  }
  const theta = p.map(Math.log);
  const L = Array.from({ length: K }, () => new Array<number>(K).fill(0));
  for (let i = 0; i < K; i++) for (let j = 0; j < K; j++) if (i !== j) {
    const q = sigmoid(theta[i] - theta[j]), w = N[i][j] * q * (1 - q);
    L[i][j] = -w; L[i][i] += w;
  }
  const inv = spdInverse(L.map((r) => r.map((v) => v + 1 / K)));
  const cov = inv.map((r) => r.map((v) => v - 1 / K));
  const better = new Array<number>(K).fill(0), worse = new Array<number>(K).fill(0);
  let sep = 0;
  for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) {
    const d = theta[i] - theta[j], se = Math.sqrt(cov[i][i] + cov[j][j] - 2 * cov[i][j]);
    if (d - Z * se > 0) { better[j]++; worse[i]++; sep++; } else if (d + Z * se < 0) { better[i]++; worse[j]++; sep++; }
  }
  return { theta, cov, ranks: theta.map((_, i) => [1 + better[i], K - worse[i]] as [number, number]), sep, none };
}, 200);

const rankStr = (r: [number, number]) => (r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`);

function vars(p: P, lang: Lang): Record<string, string | number> {
  const L = labels[lang], f = fit(p.n);
  if (f.none.length) {
    const who = f.none.map((i) => NAMES[i]).join(lang === "zh" ? "、" : ", ");
    return { n: p.n, why: tpl(L.noneWhy, { who }), none: 1 };
  }
  return {
    n: p.n, per: fixed(p.n / PAIRS.length, 0), sep: f.sep, none: 0,
    fixed: f.ranks.filter((r) => r[0] === r[1]).length,
    abc: [0, 1, 2].map((i) => `${NAMES[i]} ${rankStr(f.ranks[i])}`).join(lang === "zh" ? "，" : ", "),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, f = fit(p.n);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.est },
    { kind: "ring", color: C.ink2, label: L.truth },
  ]);
  out.push(lg.svg);
  const lay = rows({ w: W, top: lg.height + 24, n: K, gutter: 60, noteGutter: 74, rowH: 30, narrowRowH: 36 });
  const x = linear([XMIN, XMAX], [lay.left, lay.right]);
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid),
  // and stop short of the message that no estimate exists.
  const ticks = [-3, -2, -1, 0, 1, 2];
  const nx = (lay.left + lay.right) / 2, ny = (lay.cy(1) + lay.cy(2)) / 2;
  out.push(...rowGrid(lay, x, { ticks }, lay.bottom + 4, f.none.length ? [textBox(nx, ny + 4, L.none, TYPE.label, "middle")] : []));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, ticks, format: (v) => fixed(v, 0) }));
  THETA.forEach((t, i) => {
    const cy = lay.cy(i);
    const note = f.none.length ? undefined : tpl(L.rank, { r: rankStr(f.ranks[i]) });
    out.push(lay.label(i, NAMES[i], { note, strong: i < 3 }));
    if (!f.none.length) {
      const e = f.theta[i], se = Math.sqrt(f.cov[i][i]);
      const lo = e - Z * se, hi = e + Z * se;
      const x1 = x(Math.max(XMIN, lo)), x2 = x(Math.min(XMAX, hi));
      out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round" }));
      // A whisker end inside the axis gets a tick; one cut by the axis gets an arrowhead.
      ([[x1, lo < XMIN, -1], [x2, hi > XMAX, 1]] as Array<[number, boolean, number]>).forEach(([xx, cut, dir]) => {
        out.push(cut
          ? el("path", { d: `M${xx + dir * 7},${cy}L${xx},${cy - 5}L${xx},${cy + 5}Z`, fill: R.sut })
          : el("line", { x1: xx, x2: xx, y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
      });
      out.push(el("circle", { cx: x(Math.max(XMIN, Math.min(XMAX, e))), cy, r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
    }
    out.push(el("circle", { cx: x(t), cy, r: 4, fill: "none", stroke: C.ink2, "stroke-width": 1.6 }));
  });
  if (f.none.length) {
    // Centred in the gap between rows B and C, off every row's line: no ring sits there,
    // and on a narrow column the names (single letters here) stay at the left edge. The
    // gridlines stop short of it (above).
    out.push(text(nx, ny + 4, L.none, { "font-size": TYPE.label, "text-anchor": "middle", class: "fig-t-strong" }));
  }
  // The number of pairs told apart against the number of comparisons.
  const ctop = lay.bottom + 4 + 62;
  const yAx = { scale: linear([0, 21], [110, 0]), ticks: [0, 7, 14, 21], format: (v: number) => String(v) };
  const left = titledLeft(yAx, 40), right = W - 20, h = 110;
  const cxs = linear([0, NMAX], [left, right]);
  const cys = linear([0, 21], [ctop + h, ctop]);
  out.push(text(8, ctop - 14, L.ct, { "font-size": TYPE.small, class: "fig-t-strong" }));
  out.push(axis({ scale: cys, orient: "left", at: left, span: [left, right], title: L.cy, ticks: [0, 7, 14, 21], format: (v) => String(v) }));
  out.push(axis({ scale: cxs, orient: "bottom", at: ctop + h, span: [ctop, ctop + h], title: L.cx, ticks: [0, 300, 600, 900, 1200, 1500], format: (v) => String(v) }));
  // A step curve in runs of comparison counts where the estimate exists; a gap where it does not.
  let step: Array<[number, number]> = [];
  const flush = () => {
    if (step.length > 1) out.push(el("path", { d: linePath(step), fill: "none", stroke: R.sut, "stroke-width": 1.8, "stroke-linejoin": "round" }));
    step = [];
  };
  for (const n of CURVE) {
    const fn = fit(n);
    if (fn.none.length) { flush(); continue; }
    const px = cxs(n), py = cys(fn.sep);
    if (step.length) step.push([px, step[step.length - 1][1]]);
    step.push([px, py]);
  }
  flush();
  const mx = cxs(p.n);
  out.push(el("line", { x1: mx, x2: mx, y1: ctop, y2: ctop + h, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  if (!f.none.length) out.push(el("circle", { cx: mx, cy: cys(f.sep), r: 4.2, fill: R.mark, stroke: C.paper, "stroke-width": 1.5 }));
  const v = vars(p, lang);
  // Narrower than the figure: the readout's tabular digits run wider than the wrap estimate.
  const ro = readout(tpl(v.none ? L.readNone : L.read, v), W - 32, ctop + h + 52);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], v = vars(st.p, lang);
  return tpl(L.describe, { n: st.p.n, body: tpl(v.none ? L.readNone : L.read, v) });
}

export default defineFigure({
  name: "c12-ranking",
  title: { en: "A ranking from pairwise comparisons", zh: "由成对比较得出的排名" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
