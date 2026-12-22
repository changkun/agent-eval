// How noisy an impact ratio is when the groups are small (numbers set by the reader,
// for illustration). There are k groups with n applicants each. One group, the one the
// figure follows, has a true selection rate of r·p; the other k − 1 have the true rate
// p. Each applicant is selected independently, so the counts are binomial. The
// observed impact ratio of the followed group is its observed rate divided by the
// highest observed rate among all k groups, as the audit rules define it (the
// reference is the most selected category); with X the followed group's count and M
// the highest count among the others, it is X / max(X, M). Taking the highest of
// several noisy rates as the reference pulls the observed ratio down even when every
// group has the same true rate, and more so with more groups.
//
// Everything is computed exactly from binomial probabilities, not simulated:
// P(observed ratio < 0.8) = Σx P(X = x)·(1 − F(⌊1.25x⌋)^(k−1)), with F the binomial
// CDF of one other group (X < 0.8M exactly when M > 1.25x). The upper panel is the
// distribution of the observed ratio at the chosen n, in bins of 0.025, with the mass
// at exactly 1 (the followed group is itself the most selected) as its own bar. When
// every group selects nobody the ratio is undefined; that chance is left out of the
// bars and reported. The lower panel is the probability that the observed ratio falls
// below 0.8, against n, for the chosen true ratio and for a true ratio of 1 (no
// difference). The readout's sample size searches every n from 1 to 5,000 for the
// point from which that probability stays on the right side of the target: at or
// above 80% when the true ratio is below 0.8, at or below 5% when it is 0.8 or more.
// The probabilities move in a sawtooth with n because counts are whole numbers.
//
// An audit under the NYC rules computes the ratio for every category, so the readout
// also gives the chance that at least one of the k groups shows a ratio below 0.8:
// with L(M) = ceil(0.8M), no group is flagged and the maximum is M with probability
// Π_j [F_j(M) − F_j(L(M) − 1)] − Π_j [F_j(M − 1) − F_j(L(M) − 1)], summed over M ≥ 1;
// the chance of a flag is the chance that the ratio is defined minus that sum. Its
// sample size searches every n up to 5,000, as above, for the point from which the
// chance with no difference stays at or below 5%.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { logGamma } from "bookkit/figures/lib/stats.ts";
import { measure } from "./lib/cards.ts";
import { readoutNum, wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const NMIN = 10, NMAX = 5000, BIN = 0.025, CUT = 0.8;

const labels = {
  zh: {
    head: "{k} 个群体，每个 {n} 人；被跟踪的群体真实影响比 {r}，其余群体的真实选择率 {p}；参照取观察到的最高选择率（数字由读者设定，为说明而设）",
    top: "被跟踪的群体观察到的影响比的分布（精确计算）；警示色部分即低于 0.8，合计 {pf}",
    x: "观察到的影响比",
    cut: "0.8",
    truth: "真实值 {r}",
    one: "=1",
    bottom: "被跟踪的群体观察到的影响比低于 0.8 的概率",
    xn: "每个群体的人数（对数刻度）",
    lr: "真实影响比 {r}",
    l1: "真实影响比 1（没有差别）",
    targetLow: "灰线：求人数时实线的目标 80%，虚线的目标 5%",
    targetHigh: "灰线：求人数时实线的目标 5%",
    read: "每个群体 {n} 人时，被跟踪的群体观察到的影响比中位数是 {med}，低于 0.8 的概率是 {pf}；真实比为 1、各群体完全没有差别时，这个概率是 {p0}。{size}{undef}",
    read1: "每个群体 {n} 人时，各群体完全没有差别，被跟踪的群体观察到的影响比中位数却是 {med}，低于 0.8 的概率是 {pf}。{size}{undef}",
    sizeLow: "真实比低于 0.8 时，要有 80% 的把握观察到低于 0.8，同时让没有差别时被标出的概率不超过 5%，每个群体从约 {N} 人起才一直做到。",
    sizeHigh: "真实比不低于 0.8 时，要让观察值低于 0.8 的概率一直不超过 5%，每个群体从约 {N} 人起才做到。",
    readAny: "审计对每个类别都算影响比：至少一个群体观察到的影响比低于 0.8 的概率是 {pa}；各群体没有差别时是 {pa0}。{sizeAny}",
    readAny1: "审计对每个类别都算影响比：各群体没有差别时，至少一个群体观察到的影响比低于 0.8 的概率是 {pa0}。{sizeAny}",
    sizeAny: "要让没有差别时这个概率一直不超过 5%，每个群体从约 {N} 人起才做到。",
    sizeAnyNone: "在每个群体 5,000 人以内，没有差别时这个概率降不到 5%。",
    sizeNone: "在每个群体 5,000 人以内达不到求人数时的目标（真实比低于 0.8 时，有 80% 的把握观察到低于 0.8，同时没有差别时被标出的概率不超过 5%；否则这个概率不超过 5%）。",
    undef: "所有群体都无人入选、比值无法计算的概率是 {u}，没有画进分布。",
    describe: "为说明而设：{k} 个群体各 {n} 人，真实影响比 {r}，其余群体选择率 {p}。被跟踪的群体观察到的影响比中位数 {med}，低于 0.8 的概率 {pf}{p0D}。{size}{anyD}{sizeAny}",
    p0D: "，没有差别时为 {p0}",
    anyD: "至少一个群体低于 0.8 的概率 {pa}，没有差别时为 {pa0}。",
    anyD1: "至少一个群体低于 0.8 的概率 {pa0}。",
  },
  en: {
    head: "{k} groups of {n} applicants; the followed group's true impact ratio {r}, the other groups' true selection rate {p}; the reference is the highest observed rate (numbers set by the reader, for illustration)",
    top: "Distribution of the followed group's observed impact ratio (computed exactly); the warning-coloured part, below 0.8, sums to {pf}",
    x: "Observed impact ratio",
    cut: "0.8",
    truth: "true {r}",
    one: "=1",
    bottom: "Probability that the followed group's observed ratio is below 0.8",
    xn: "Applicants per group (log scale)",
    lr: "true ratio {r}",
    l1: "true ratio 1 (no difference)",
    targetLow: "grey lines: size-search targets, 80% for the solid curve, 5% for the dashed",
    targetHigh: "grey line: size-search target, 5% for the solid curve",
    read: "With {n} applicants per group the followed group's median observed ratio is {med} and the chance it falls below 0.8 is {pf}; with a true ratio of 1, no difference at all between groups, that chance is {p0}. {size}{undef}",
    read1: "With {n} applicants per group and no difference at all between groups, the followed group's median observed ratio is still {med} and the chance it falls below 0.8 is {pf}. {size}{undef}",
    sizeLow: "With a true ratio below 0.8, an 80% chance of observing a ratio below 0.8, together with at most a 5% chance of flagging a group with no difference, holds from about {N} applicants per group on.",
    sizeHigh: "With a true ratio of 0.8 or more, the chance of observing a ratio below 0.8 stays at 5% or less from about {N} applicants per group on.",
    readAny: "The audit computes the ratio for every category: the chance that at least one group's observed ratio falls below 0.8 is {pa}; with no difference between groups it is {pa0}. {sizeAny}",
    readAny1: "The audit computes the ratio for every category: with no difference between groups, the chance that at least one group's observed ratio falls below 0.8 is {pa0}. {sizeAny}",
    sizeAny: "Keeping that chance at 5% or less with no difference takes about {N} applicants per group from there on.",
    sizeAnyNone: "Up to 5,000 applicants per group that chance does not fall to 5% with no difference.",
    sizeNone: "Up to 5,000 applicants per group the size search does not reach its target (below a true ratio of 0.8: an 80% chance of a ratio below 0.8 with at most a 5% chance of flagging no difference; otherwise at most 5%).",
    undef: " The chance that no group selects anyone, leaving the ratio undefined, is {u}; it is left out of the distribution.",
    describe: "For illustration: {k} groups of {n}, true impact ratio {r}, other groups' rate {p}. The followed group's median observed ratio {med}, chance below 0.8 {pf}{p0D}. {size} {anyD}{sizeAny}",
    p0D: ", with no difference {p0}",
    anyD: "Chance that at least one group is below 0.8 {pa}, with no difference {pa0}. ",
    anyD1: "Chance that at least one group is below 0.8 {pa0}. ",
  },
};

const params = {
  n: {
    kind: "range" as const, label: { en: "Applicants per group", zh: "每个群体的人数" }, min: NMIN, max: NMAX, default: 50, scale: "log" as const,
    marks: [{ value: 100, label: { en: "100", zh: "100" } }, { value: 1000, label: { en: "1,000", zh: "1,000" } }],
  },
  r: { kind: "range" as const, label: { en: "True impact ratio", zh: "真实影响比" }, min: 0.6, max: 1, step: 0.01, default: 0.9 },
  p: {
    kind: "choice" as const, label: { en: "Other groups' rate", zh: "其余群体的选择率" },
    options: [0.1, 0.3, 0.5, 0.8].map((v) => ({ value: v, label: { en: pct(v), zh: pct(v) } })),
    default: 0.3, control: "buttons" as const,
  },
  k: {
    kind: "choice" as const, label: { en: "Groups", zh: "群体数" },
    options: [2, 4, 8].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
    default: 4, control: "buttons" as const,
  },
};
type P = { n: number; r: number; p: number; k: number };

// Binomial probabilities of 0..n successes, truncated to the range that carries mass
// above 1e-15 (the rest is set to 0), with the CDF over the whole range.
interface Binom { pmf: Float64Array; cdf: Float64Array; lo: number; hi: number }
function binom(n: number, q: number): Binom {
  const pmf = new Float64Array(n + 1), cdf = new Float64Array(n + 1);
  if (q <= 0) { pmf[0] = 1; } else if (q >= 1) { pmf[n] = 1; } else {
    const lf = logGamma(n + 1), lq = Math.log(q), l1 = Math.log1p(-q);
    const mu = n * q, sd = Math.sqrt(n * q * (1 - q));
    const a = Math.max(0, Math.floor(mu - 9 * sd - 2)), b = Math.min(n, Math.ceil(mu + 9 * sd + 2));
    for (let x = a; x <= b; x++) pmf[x] = Math.exp(lf - logGamma(x + 1) - logGamma(n - x + 1) + x * lq + (n - x) * l1);
  }
  let s = 0, lo = n, hi = 0;
  for (let x = 0; x <= n; x++) {
    s += pmf[x];
    cdf[x] = Math.min(1, s);
    if (pmf[x] > 1e-15) { if (x < lo) lo = x; hi = x; }
  }
  return { pmf, cdf, lo, hi };
}

// P(observed ratio < 0.8) and P(undefined) for one n.
function flag(n: number, r: number, p: number, k: number): { pf: number; undef: number } {
  const X = binom(n, r * p), Y = binom(n, p);
  let pf = 0;
  for (let x = X.lo; x <= X.hi; x++) {
    const m = Math.min(n, Math.floor(1.25 * x));
    pf += X.pmf[x] * (1 - Math.pow(Y.cdf[m], k - 1));
  }
  return { pf, undef: X.pmf[0] * Math.pow(Y.cdf[0], k - 1) };
}

// P(at least one group's observed ratio < 0.8) for one n: the followed group at r·p,
// the other k − 1 at p.
function anyFlag(n: number, r: number, p: number, k: number): number {
  const X = binom(n, r * p), Y = binom(n, p);
  const cx = (m: number) => (m < 0 ? 0 : X.cdf[Math.min(n, m)]);
  const cy = (m: number) => (m < 0 ? 0 : Y.cdf[Math.min(n, m)]);
  let quiet = 0;
  const top = Math.max(X.hi, Y.hi);
  for (let M = 1; M <= top; M++) {
    const L = Math.ceil(0.8 * M - 1e-9);
    const a = (cx(M) - cx(L - 1)) * Math.pow(cy(M) - cy(L - 1), k - 1);
    const b = M - 1 >= L ? (cx(M - 1) - cx(L - 1)) * Math.pow(cy(M - 1) - cy(L - 1), k - 1) : 0;
    quiet += a - b;
  }
  const defined = 1 - X.pmf[0] * Math.pow(Y.pmf[0], k - 1);
  return Math.max(0, defined - quiet);
}

// The n from which the any-group chance with no difference stays at or below 5%.
const anyMemo = new Map<string, number>();
function anyN(p: number, k: number): number {
  const key = `${p}|${k}`;
  const hit = anyMemo.get(key);
  if (hit !== undefined) return hit;
  let lastBad = 0;
  for (let n = 1; n <= NMAX; n++) if (anyFlag(n, 1, p, k) > 0.05) lastBad = n;
  const out = lastBad >= NMAX ? Infinity : lastBad + 1;
  anyMemo.set(key, out);
  return out;
}

// The distribution of the observed ratio at one n: bins of BIN below 1, the mass at
// exactly 1 apart, and the median of the defined values.
function dist(n: number, r: number, p: number, k: number): { bins: number[]; atOne: number; med: number } {
  const X = binom(n, r * p), Y = binom(n, p);
  const nb = Math.round(1 / BIN);
  const bins = new Array<number>(nb).fill(0);
  const G = (m: number) => (m < 0 ? 0 : Math.pow(Y.cdf[Math.min(n, m)], k - 1)); // P(M <= m)
  let atOne = 0;
  for (let x = X.lo; x <= X.hi; x++) {
    const px = X.pmf[x];
    if (px <= 0) continue;
    // M <= x: the followed group is the most selected (undefined when both are 0).
    if (x > 0) atOne += px * G(x);
    for (let m = Math.max(x + 1, Y.lo); m <= Math.max(Y.hi, x); m++) {
      const w = px * (G(m) - G(m - 1));
      if (w > 0) bins[Math.min(nb - 1, Math.floor((x / m) / BIN + 1e-9))] += w;
    }
  }
  // P(ratio <= t) for t < 1: x <= tM, that is M >= ceil(x / t); x = 0 needs M >= 1.
  const below = (t: number) => {
    let s = 0;
    for (let x = X.lo; x <= X.hi; x++) {
      const m = x === 0 ? 1 : Math.ceil(x / t - 1e-9);
      if (m <= n) s += X.pmf[x] * (1 - G(m - 1));
    }
    return s;
  };
  const half = (1 - X.pmf[0] * G(0)) / 2;
  let med = 1;
  if (below(1 - 1e-9) >= half) {
    let lo = 0, hi = 1 - 1e-9;
    for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (below(mid) >= half) hi = mid; else lo = mid; }
    med = hi;
  }
  return { bins, atOne, med };
}

// The n from which P(observed < 0.8) stays at or above 80% (true ratio below 0.8) or at
// or below 5% (otherwise), searching every n up to NMAX. Memoized by the parameters.
const sizeMemo = new Map<string, number>();
function stableN(r: number, p: number, k: number): number {
  const key = `${r}|${p}|${k}`;
  const hit = sizeMemo.get(key);
  if (hit !== undefined) return hit;
  const low = r < CUT - 1e-9;
  let lastBad = 0;
  // A true ratio below the cut counts as found only when the rule also keeps quiet about
  // groups with no difference: at small n noise alone pushes most observed ratios under
  // 0.8, so an 80% chance of a flag means nothing there by itself.
  for (let n = 1; n <= NMAX; n++) {
    const { pf } = flag(n, r, p, k);
    const ok = low ? pf >= 0.8 && flag(n, 1, p, k).pf <= 0.05 : pf <= 0.05;
    if (!ok) lastBad = n;
  }
  const out = lastBad >= NMAX ? Infinity : lastBad + 1;
  sizeMemo.set(key, out);
  return out;
}

const fmtN = (v: number) => (Number.isFinite(v) ? v.toLocaleString("en-US") : "∞");
const P1 = (v: number) => (v > 0 && v < 0.001 ? "<0.1%" : v > 0.999 && v < 1 ? ">99.9%" : pct(v, 1));

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const n = Math.round(p.n), r = Math.round(p.r * 100) / 100, q = Number(p.p), k = Number(p.k);
  const f = flag(n, r, q, k), f0 = flag(n, 1, q, k), d = dist(n, r, q, k);
  const N = stableN(r, q, k);
  const size = Number.isFinite(N) ? tpl(r < CUT - 1e-9 ? L.sizeLow : L.sizeHigh, { N: fmtN(N) }) : L.sizeNone;
  const Na = anyN(q, k);
  const sizeAny = Number.isFinite(Na) ? tpl(L.sizeAny, { N: fmtN(Na) }) : L.sizeAnyNone;
  return {
    n: fmtN(n), k, r: r.toFixed(2), p: pct(q), med: d.med.toFixed(2),
    pf: P1(f.pf), p0: P1(f0.pf), size, sizeAny,
    pa: P1(anyFlag(n, r, q, k)), pa0: P1(anyFlag(n, 1, q, k)),
    undef: f.undef >= 0.001 ? tpl(L.undef, { u: P1(f.undef) }) : "",
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const n = Math.round(p.n), r = Math.round(p.r * 100) / 100, q = Number(p.p), k = Number(p.k);
  const v = vars(p, lang);
  const out: string[] = [];
  const head = readoutNum(tpl(L.head, v), W, 12);
  out.push(head.svg);
  let y = head.end + 10;

  // Upper panel: the distribution of the observed ratio.
  // The panel's title says how much of the distribution lies below the cut, so the bars,
  // which have no vertical axis, still carry the one probability that matters.
  const topLines = wrapNum(tpl(L.top, v), W - 4);
  topLines.forEach((ln, i) => out.push(text(0, y + 10 + i * 16, ln, { "font-size": TYPE.small, class: "fig-t-muted" })));
  y += 22 + (topLines.length - 1) * 16;
  const d = dist(n, r, q, k);
  const left = narrow ? 14 : 20, right = W - (narrow ? 46 : 58);
  const x = linear([0, 1], [left, right]);
  // Two label lines above the bars: the true ratio's on the upper one, the cut's on the
  // lower one, so the two never meet; each line stops under its own label.
  const labA = y + 8, labB = y + 22;
  const top = y + 32, h = narrow ? 110 : 130, base = top + h;
  const ymax = Math.max(...d.bins, d.atOne, 1e-9);
  const yv = linear([0, ymax], [base, top + 4]);
  const bw = x(BIN) - x(0);
  d.bins.forEach((w, i) => {
    if (w < 1e-6) return;
    const lo = i * BIN;
    const fill = lo + BIN <= CUT + 1e-9 ? R.warn : C.ink3;
    out.push(el("rect", { x: x(lo) + 0.5, y: yv(w), width: Math.max(0.5, bw - 1), height: base - yv(w), fill }));
  });
  // The mass at exactly 1, as a bar of its own right of the axis end. Bars that are not
  // flagged are grey, so the panel's one colour means "below the cut".
  const oneX = right + 18, oneW = Math.max(6, Math.min(14, bw - 1));
  if (d.atOne >= 1e-6) out.push(el("rect", { x: oneX, y: yv(d.atOne), width: oneW, height: base - yv(d.atOne), fill: C.ink3 }));
  out.push(text(oneX + oneW / 2, base + 14, L.one, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted fig-t-num" }));
  // The cut's label sits on the side of its line away from the true ratio's line.
  out.push(el("line", { x1: x(CUT), x2: x(CUT), y1: labB + 4, y2: base, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  const cutLeft = r >= CUT;
  out.push(text(cutLeft ? x(CUT) - 5 : x(CUT) + 5, labB, L.cut, { "font-size": TYPE.small, "text-anchor": cutLeft ? "end" : "start", class: "fig-t-muted fig-t-halo fig-t-num" }));
  const tr = tpl(L.truth, { r: v.r });
  const tw = measure(tr, TYPE.small);
  const trRight = x(r) + 5 + tw <= right + 4;
  out.push(el("line", { x1: x(r), x2: x(r), y1: labA + 4, y2: base, stroke: R.mark, "stroke-width": 1.6 }));
  out.push(text(x(r) + (trRight ? 5 : -5), labA, tr, { "font-size": TYPE.small, fill: R.mark, "text-anchor": trRight ? "start" : "end", class: "fig-t-halo" }));
  const ticks = narrow ? [0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  out.push(axis({ scale: x, orient: "bottom", at: base, span: [top, base], grid: false, ticks, format: (t) => t.toFixed(1), title: L.x }));
  y = base + 52;

  // Lower panel: P(observed < 0.8) against n.
  out.push(text(0, y + 10, L.bottom, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 18;
  const low = r < CUT - 1e-9;
  const targets = low ? [0.8, 0.05] : [0.05];
  const lg = legend(4, y + 10, W - 8, [
    { kind: "line", color: R.s1, label: tpl(L.lr, { r: v.r }), width: 2.4 },
    { kind: "dash", color: R.s3, label: L.l1, width: 2 },
    { kind: "dash", color: C.ink3, label: low ? L.targetLow : L.targetHigh, width: 1 },
  ]);
  out.push(lg.svg);
  y += lg.height + 10;
  const pl = narrow ? 40 : 46, pr = W - 24;
  const t1 = y, h1 = narrow ? 130 : 150;
  const xs = log([NMIN, NMAX], [pl, pr]);
  const yP = linear([0, 1], [t1 + h1, t1]);
  out.push(axis({ scale: yP, orient: "left", at: pl, span: [pl, pr], ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], format: (t) => pct(t) }));
  const xt = narrow ? [10, 100, 1000] : [10, 30, 100, 300, 1000, 3000];
  out.push(axis({ scale: xs, orient: "bottom", at: t1 + h1, span: [t1, t1 + h1], ticks: xt, format: (t) => t.toLocaleString("en-US"), title: L.xn }));
  for (const t of targets) out.push(el("line", { x1: pl, x2: pr, y1: yP(t), y2: yP(t), stroke: C.ink3, "stroke-dasharray": "3 3" }));
  const curve = (rr: number, a: Record<string, string | number>) => {
    const pts: string[] = [];
    let last = 0;
    for (let px = pl; px <= pr; px += 1) {
      const m = Math.max(NMIN, Math.round(xs.invert(px)));
      if (m === last) continue;
      last = m;
      pts.push(`${pts.length ? "L" : "M"}${xs(m).toFixed(1)},${yP(flag(m, rr, q, k).pf).toFixed(1)}`);
    }
    return el("path", { d: pts.join(""), fill: "none", "stroke-linejoin": "round", ...a });
  };
  out.push(curve(1, { stroke: R.s3, "stroke-width": 2, "stroke-dasharray": "5 3" }));
  out.push(curve(r, { stroke: R.s1, "stroke-width": 2.4 }));
  const nx = xs(n);
  out.push(el("line", { x1: nx, x2: nx, y1: t1, y2: t1 + h1, stroke: R.mark, "stroke-width": 1 }));
  out.push(el("circle", { cx: nx, cy: yP(flag(n, 1, q, k).pf), r: 3.6, fill: R.s3, stroke: C.paper, "stroke-width": 1.4 }));
  out.push(el("circle", { cx: nx, cy: yP(flag(n, r, q, k).pf), r: 3.8, fill: R.s1, stroke: C.paper, "stroke-width": 1.4 }));
  const ro = readoutNum(tpl(r >= 1 ? L.read1 : L.read, v), W, t1 + h1 + 52);
  out.push(ro.svg);
  // Second line: every category, as the audit computes it.
  const ra = readoutNum(tpl(r >= 1 ? L.readAny1 : L.readAny, v), W, ro.end + 18);
  out.push(ra.svg);
  return svg(W, ra.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  const v = vars(st.p, lang), L = labels[lang];
  const one = st.p.r >= 1;
  return tpl(L.describe, { ...v, p0D: one ? "" : tpl(L.p0D, v), anyD: tpl(one ? L.anyD1 : L.anyD, v) });
}

export default defineFigure({
  name: "c39-ratio",
  title: { en: "How noisy an impact ratio is in small groups", zh: "小群体里的影响比有多不稳" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
