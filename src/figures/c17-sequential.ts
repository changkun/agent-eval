// Watching a comparison as it runs, on the book's simulated robot project. One step is
// one pair: a task drawn at random from the 30, run once by each of the two policies,
// each trial a Bernoulli draw at the policy's true success probability on that task
// (the generative model's, nominal physics). After every pair the comparison is looked
// at. The confidence sequence is the betting one of code/stats/compare.py: the pair's
// difference d in {-1, 0, 1} scaled to [0, 1], two wealth processes betting that the
// mean is above or below no difference, each with bets from the past pairs only
// (truncated at half the reachable stake), stopped when either reaches 2/alpha = 40;
// by Ville's inequality that happens with probability at most 5% when the policies are
// equal, however long one watches. The naive rule looks at an ordinary 95% interval
// after every pair from the 10th on and stops when it excludes 0. The fixed design runs
// the number of pairs that gives 80% power for the assumed difference (two-sided 5%,
// with the true per-pair SD) and looks once. Curves: the share of 1,000 simulated
// evaluations that have stopped by each number of pairs. The light band is 10 to 60
// pairs, the scale of many real-robot comparisons (Snyder et al. 2026). The data are
// simulated (src/figures/lib/dataset.ts), not real robots.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend, type Swatch } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { Phi, PhiInv } from "bookkit/figures/lib/stats.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, placeLabel, textBox, type Obstacles, type Spot } from "./lib/charts.ts";

type Case = "null" | "small" | "mid" | "large";
const CASES: Record<Case, [string, string]> = { null: ["P3", "P3"], small: ["P3", "P3+"], mid: ["P2", "P1"], large: ["P2", "P3+"] };
const REPS = 1000, N_MAX = 1500, N_MIN_NAIVE = 10;
const ALPHA = 0.05, Z975 = PhiInv(0.975), Z80 = PhiInv(0.8);

interface Sim { delta: number; sd: number; cs: number[]; naive: number[] }
const memo = new Map<Case, Sim>();

function simulate(c: Case): Sim {
  const hit = memo.get(c);
  if (hit) return hit;
  const tp = (dataset("robot").truth.p as Record<string, Record<string, number[]>>).nominal;
  const [A, B] = CASES[c];
  const pa = tp[A], pb = tp[B], T = pa.length;
  const delta = pb.reduce((s, v, i) => s + v - pa[i], 0) / T;
  // Variance of one pair's difference: trial noise of both plus the spread of the true
  // per-task differences.
  const ex2 = pa.reduce((s, v, i) => s + v * (1 - v) + pb[i] * (1 - pb[i]) + (pb[i] - v) ** 2, 0) / T;
  const sd = Math.sqrt(ex2 - delta * delta);
  const r = rng(c === "null" ? 4101 : c === "small" ? 4102 : c === "mid" ? 4103 : 4104);
  const cs: number[] = [], naive: number[] = [];
  const thr = 2 / ALPHA, m = 0.5;
  for (let rep = 0; rep < REPS; rep++) {
    let kp = 1, km = 1, mu = 0.5, s2 = 0.25, tot = 0, ss = 0;
    let sum = 0, sumsq = 0, csStop = Infinity, nvStop = Infinity;
    for (let t = 1; t <= N_MAX; t++) {
      const i = Math.floor(r() * T);
      const d = (r() < pb[i] ? 1 : 0) - (r() < pa[i] ? 1 : 0);
      if (csStop === Infinity) {
        const x = (d + 1) / 2;
        const lam = (mu - m) / (s2 + (mu - m) ** 2);
        kp *= 1 + Math.min(Math.max(lam, 0), 0.5 / m) * (x - m);
        km *= 1 - Math.min(Math.max(-lam, 0), 0.5 / (1 - m)) * (x - m);
        if (kp >= thr || km >= thr) csStop = t;
        tot += x;
        const muT = (0.5 + tot) / (t + 1);
        ss += (x - muT) ** 2;
        s2 = (0.25 + ss) / (t + 1);
        mu = muT;
      }
      sum += d; sumsq += d * d;
      if (nvStop === Infinity && t >= N_MIN_NAIVE) {
        const mean = sum / t, v = (sumsq - t * mean * mean) / (t - 1);
        if (v > 0 && Math.abs(mean) / Math.sqrt(v / t) > Z975) nvStop = t;
      }
      if (csStop < Infinity && nvStop < Infinity) break;
    }
    cs.push(csStop); naive.push(nvStop);
  }
  const out = { delta, sd, cs: cs.sort((a, b) => a - b), naive: naive.sort((a, b) => a - b) };
  memo.set(c, out);
  return out;
}

const share = (sorted: number[], n: number) => { let k = 0; while (k < sorted.length && sorted[k] <= n) k++; return k / sorted.length; };
const median = (sorted: number[]) => sorted[Math.floor(sorted.length / 2)];

const labels = {
  zh: {
    cs: "置信序列：到此已停下的比例", naive: "从第 10 对起每对都用普通区间看：到此已错停的比例", fixed: "固定样本：做满 n 对、只看一次", band: "10 到 60 对",
    y: "已停下的模拟评估", x: "已做的对数（对数刻度）", nFixed: "n = {n}",
    readNull: "两个策略真实相同（模拟数据，P3 对 P3）：置信序列在 {N} 对之内错停的比例是 {cs}，不超过 5%。从第 10 对起，每做一对就用普通 95% 区间看一次、一不含 0 就停，到 30 对时已有 {n30} 的模拟错停，100 对时 {n100}，{N} 对时 {nN}。固定样本按假定的 {plan} 个百分点做 {nf} 对、只看一次，错判的概率是 5%。",
    read: "{pair}，真实差 {d} 个百分点（模拟数据）。固定样本按假定的 {plan} 个百分点、80% 功效做 {nf} 对，在真实差下的功效是 {pf}。置信序列：到第 {nf} 对时已停下 {csf}；{N} 对之内停下 {csN}，停下时所用对数的中位数 {med}；比固定样本少用对数的模拟占 {less}。",
    readLong: "{pair}，真实差 {d} 个百分点（模拟数据）。固定样本按假定的 {plan} 个百分点、80% 功效要做 {nf} 对，超出了图的范围，在真实差下的功效是 {pf}。置信序列：模拟做到 {N} 对为止，到那时已停下 {csN}，停下时所用对数的中位数 {med}；停下的这些都比固定样本用的对数少{rest}。",
    rest_more: "，其余的停在哪里，模拟没有做到",
    medMore: "超过 {N}",
    describe: "{pair}，真实差 {d} 个百分点：固定样本按假定的 {plan} 个百分点做 {nf} 对，功效 {pf}；置信序列停下所用对数的中位数 {med}。",
    pair_null: "P3 对 P3", pair_small: "P3+ 对 P3", pair_mid: "P1 对 P2", pair_large: "P3+ 对 P2",
  },
  en: {
    cs: "Confidence sequence: share stopped so far", naive: "Ordinary interval from pair 10 on: share wrongly stopped", fixed: "Fixed sample: run n pairs, look once", band: "10 to 60 pairs",
    y: "Share of simulated evaluations stopped", x: "Pairs done (log scale)", nFixed: "n = {n}",
    readNull: "The two policies are truly equal (simulated data, P3 against P3): the confidence sequence wrongly stops within {N} pairs in {cs} of the simulations, no more than 5%. Looking at an ordinary 95% interval after every pair from pair 10 on and stopping when it excludes 0 has wrongly stopped {n30} of the simulations by 30 pairs, {n100} by 100, {nN} by {N}. A fixed sample of {nf} pairs, planned for an assumed {plan} percentage points and looked at only once, makes a wrong call with probability 5%.",
    read: "{pair}, true difference {d} percentage points (simulated data). A fixed sample planned for an assumed {plan} points at 80% power takes {nf} pairs; its power at the true difference is {pf}. Confidence sequence: {csf} have stopped by pair {nf}; {csN} stop within {N} pairs, with a median of {med} pairs when they stop; {less} of the simulations use fewer pairs than the fixed sample.",
    readLong: "{pair}, true difference {d} percentage points (simulated data). A fixed sample planned for an assumed {plan} points at 80% power takes {nf} pairs, beyond the range of the figure; its power at the true difference is {pf}. Confidence sequence: the simulation runs to {N} pairs, by which {csN} have stopped, with a median of {med} pairs when they stop; all that stopped use fewer pairs than the fixed sample{rest}.",
    rest_more: "; where the rest would stop, the simulation did not reach",
    medMore: "over {N}",
    describe: "{pair}, true difference {d} percentage points: a fixed sample planned for an assumed {plan} points takes {nf} pairs with power {pf}; the confidence sequence stops at a median of {med} pairs.",
    pair_null: "P3 against P3", pair_small: "P3+ against P3", pair_mid: "P1 against P2", pair_large: "P3+ against P2",
  },
};

const params = {
  pair: {
    kind: "choice", label: { en: "Policies compared", zh: "比较的两个策略" }, default: "mid", control: "buttons",
    options: [
      { value: "null", label: { en: "P3 vs P3 (equal)", zh: "P3 对 P3（相同）" } },
      { value: "small", label: { en: "P3+ vs P3", zh: "P3+ 对 P3" } },
      { value: "mid", label: { en: "P1 vs P2", zh: "P1 对 P2" } },
      { value: "large", label: { en: "P3+ vs P2", zh: "P3+ 对 P2" } },
    ],
  },
  plan: { kind: "range", label: { en: "Difference assumed in planning", zh: "设计时假定的差" }, min: 0.03, max: 0.2, default: 0.1, step: 0.01, percent: true },
} as const;

type P = { pair: Case; plan: number };

function stats(p: P) {
  const S = simulate(p.pair);
  const nf = Math.ceil((((Z975 + Z80) * S.sd) / p.plan) ** 2);
  const pf = p.pair === "null" ? ALPHA : Phi((Math.abs(S.delta) * Math.sqrt(nf)) / S.sd - Z975);
  const stopped = S.cs.filter((v) => v < Infinity);
  return { S, nf, pf, csf: share(S.cs, nf), csN: share(S.cs, N_MAX), med: stopped.length ? median(S.cs) : Infinity, less: share(S.cs, nf - 1) };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = stats(p);
  return {
    pair: L[`pair_${p.pair}`], d: (s.S.delta * 100).toFixed(1), plan: Math.round(p.plan * 100), nf: s.nf.toLocaleString("en-US"),
    pf: pct(s.pf), csf: pct(s.csf), csN: pct(s.csN, p.pair === "null" ? 1 : 0), cs: pct(s.csN, 1), less: pct(s.less),
    med: s.med === Infinity ? tpl(L.medMore, { N: N_MAX.toLocaleString("en-US") }) : s.med.toLocaleString("en-US"),
    rest: s.csN < 1 ? L.rest_more : "",
    n30: pct(share(s.S.naive, 30)), n100: pct(share(s.S.naive, 100)), nN: pct(share(s.S.naive, N_MAX)), N: N_MAX.toLocaleString("en-US"),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const s = stats(p), S = s.S, isNull = p.pair === "null";
  const out: string[] = [];
  const items: Swatch[] = [{ kind: "line", color: R.sut, label: L.cs, width: 2.6 }];
  if (isNull) items.push({ kind: "dash", color: R.fail, label: L.naive, width: 2 });
  items.push({ kind: "line", color: R.s2, label: L.fixed, width: 2 });
  const lg = legend(10, 14, W - 20, items);
  out.push(lg.svg);
  const top = 14 + lg.height + (narrow ? 22 : 12), H = narrow ? 220 : 260;
  const right = W - (narrow ? 12 : 18);
  const yP = linear([0, 1], [top + H, top]);
  const left = titledLeft({ scale: yP, count: 5, format: (v) => pct(v) }, narrow ? 40 : 54);
  const N_LO = 5;
  const xN = log([N_LO, N_MAX], [left, right]);
  out.push(el("rect", { x: xN(10), y: top, width: xN(60) - xN(10), height: H, fill: C.panel }));
  out.push(text(xN(10) + 5, top + 13, L.band, { "font-size": TYPE.small, class: "fig-t-muted" }));
  // The y axis goes in once the labels have their places (below), so its gridlines stop
  // short of them.
  const yAxisAt = out.length;
  out.push("");
  if (narrow) out.push(text(left + 4, top - 8, L.y, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(axis({ scale: xN, orient: "bottom", at: top + H, span: [top, top + H], grid: false, title: L.x, ticks: narrow ? [5, 10, 30, 100, 300, 1000] : [5, 10, 20, 30, 60, 100, 200, 300, 600, 1000, 1500], format: (v) => v.toLocaleString("en-US") }));
  // Step curves of the share stopped by n pairs.
  const stepPts = (sorted: number[]) => {
    const pts: Array<[number, number]> = [];
    let k = 0;
    for (let i = 0; i <= 200; i++) {
      const n = N_LO * Math.pow(N_MAX / N_LO, i / 200);
      while (k < sorted.length && sorted[k] <= n) k++;
      pts.push([xN(n), yP(k / sorted.length)]);
    }
    return pts;
  };
  const step = (sorted: number[]) => "M" + stepPts(sorted).map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join("L");
  // Labels keep clear of the curves, the fixed design's line and dot, the 5% line and
  // each other.
  const xf = xN(s.nf), fixedIn = s.nf <= N_MAX, y5 = yP(ALPHA);
  const marks: Obstacles = {
    lines: [stepPts(S.cs), ...(isNull ? [stepPts(S.naive), [[left, y5], [right, y5]] as Array<[number, number]>] : []), ...(fixedIn ? [[[xf, top], [xf, top + H]] as Array<[number, number]>] : [])],
    dots: fixedIn ? [[xf, yP(s.pf), 5]] : [],
    boxes: [textBox(xN(10) + 5, top + 13, L.band), ...(narrow ? [textBox(left + 4, top - 8, L.y)] : [])],
  };
  // The shaded region's two edges too.
  for (const ex of [xN(10), xN(60)]) marks.lines!.push([[ex, top], [ex, top + H]]);
  const within = { x0: left + 2, y0: top, x1: right, y1: top + H - 1 };
  let nAt: Spot | null = null, nStr = "";
  if (fixedIn) {
    // The fixed design's label beside its line, near the top, on the side with room.
    nStr = tpl(L.nFixed, { n: s.nf.toLocaleString("en-US") });
    const side: Array<[number, "start" | "end"]> = xf > right - 60 ? [[xf - 6, "end"], [xf + 6, "start"]] : [[xf + 6, "start"], [xf - 6, "end"]];
    const spots: Spot[] = [];
    for (let yy = top + 28; yy < top + H - 4; yy += 12) for (const [sx, an] of side) spots.push([sx, yy, an]);
    nAt = placeLabel(nStr, TYPE.small, spots, marks, within) ?? spots[0];
    marks.boxes!.push(textBox(nAt[0], nAt[1], nStr, TYPE.small, nAt[2]));
  }
  let fAt: Spot | null = null;
  if (isNull) {
    // The 5% line's label at its right end, else sliding left, above or below the line.
    const spots: Spot[] = [];
    for (let xx = right - 4; xx > left + 30; xx -= 12) spots.push([xx, y5 - 5, "end"], [xx, y5 + 13, "end"]);
    const own = { ...marks, lines: marks.lines!.filter((l) => !(l.length === 2 && l[0][1] === y5 && l[1][1] === y5)) };
    fAt = placeLabel("5%", TYPE.small, spots, own, within) ?? spots[0];
    marks.boxes!.push(textBox(fAt[0], fAt[1], "5%", TYPE.small, fAt[2]));
  }
  out[yAxisAt] = [
    axis({ scale: yP, orient: "left", at: left, span: [left, right], grid: false, title: narrow ? undefined : L.y, count: 5, format: (v) => pct(v) }),
    ...axisGrid(yP, "left", [left, right], { count: 5 }, marks.boxes!),
  ].join("");
  if (isNull) {
    out.push(el("path", { d: step(S.naive), fill: "none", stroke: R.fail, "stroke-width": 2, "stroke-dasharray": "6 4" }));
    out.push(el("line", { x1: left, x2: right, y1: y5, y2: y5, stroke: C.ink3, "stroke-dasharray": "2 3" }));
    out.push(text(fAt![0], fAt![1], "5%", { "font-size": TYPE.small, "text-anchor": fAt![2], class: "fig-t-halo fig-t-muted" }));
  }
  out.push(el("path", { d: step(S.cs), fill: "none", stroke: R.sut, "stroke-width": 2.6 }));
  // The fixed design: a vertical line at n and its power (or error) as a dot.
  if (fixedIn && nAt) {
    out.push(el("line", { x1: xf, x2: xf, y1: top, y2: top + H, stroke: R.s2, "stroke-width": 2 }));
    out.push(el("circle", { cx: xf, cy: yP(s.pf), r: 5, fill: R.s2, stroke: C.paper, "stroke-width": 1.5 }));
    out.push(text(nAt[0], nAt[1], nStr, { "font-size": TYPE.small, "text-anchor": nAt[2], class: "fig-t-halo fig-t-strong" }));
  }
  // csf and less are counted at the fixed size, which the simulation reaches only up to N_MAX.
  const tmpl = isNull ? L.readNull : s.nf > N_MAX ? L.readLong : L.read;
  const ro = readoutNum(tpl(tmpl, vars(p, lang)), W - 24, top + H + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c17-sequential",
  title: { en: "Looking as you go", zh: "边做边看的比较" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    null: (p) => ({ ...p, pair: "null" }),
    small: (p) => ({ ...p, pair: "small", plan: 0.05 }),
    large: (p) => ({ ...p, pair: "large" }),
  },
});
