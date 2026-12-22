// How many scenarios it takes to show that a rare behaviour stays below a threshold
// (numbers set by the reader, for illustration). The reader sets the number of
// scenarios n, the number in which the behaviour occurred k, and a threshold. The
// claim "the rate is below the threshold" is allowed when the one-sided 95% upper
// bound lies below it (chapters 13 and 14): the exact Clopper-Pearson bound when k or
// n - k is 0 to 2 (for k = 0 that is 1 - 0.05^(1/n), about 3/n), the one-sided Wilson
// bound (z = 1.645) otherwise. The upper panel draws the observed rate and the bound
// against the threshold. The lower panel is the power of the claim: the probability
// that n scenarios, drawn independently, let one claim "below the threshold" when the
// true rate is 0, a quarter of the threshold, or half of it. For a true rate of 0 it is
// a step at the n where 1 - 0.05^(1/n) first drops below the threshold; for the
// others it is a binomial sum, jagged because the count is a whole number. The unit is
// the scenario, and the rate is over the scenarios the evaluation draws from, not over
// deployment.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaCdf, betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { measure } from "./lib/cards.ts";
import { readoutNum, wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const Z1 = 1.6449; // one-sided 95%
const NMIN = 10, NMAX = 10000;

const labels = {
  zh: {
    head: "{n} 个场景里出现 {k} 次，阈值 {t}（数字由读者设定，为说明而设）",
    top: "观察到的比例与单侧 95% 上限",
    axis: "行为出现的比例",
    thr: "阈值 {t}",
    est: "观察值 {e}",
    up: "上限 {u}",
    yes: "上限低于阈值：可以说低于阈值",
    no: "上限不低于阈值：不能排除",
    bottom: "能说“低于阈值”的概率（功效）",
    x: "场景数（对数刻度）",
    r0: "真实比例为 0",
    r1: "真实比例为阈值的 1/4",
    r2: "真实比例为阈值的 1/2",
    exact: "精确上限", wil: "单侧 Wilson 上限",
    read: "{k}/{n} 的单侧 95% 上限是 {u}（{m}），{verdict}。一次都没出现时，要让上限低于 {t}，至少要 {n0} 个场景。真实比例是 {r1} 时，从约 {n1} 个场景起才始终有 80% 以上的把握说“低于阈值”；是 {r2} 时从约 {n2} 个起。把握随场景数呈锯齿状起伏，第一次到 80% 之后还会跌回去，这里取的是不再跌回的位置。按现在的 {n} 个场景，这两种情况下的把握是 {p1} 和 {p2}。",
    vyes: "低于阈值 {t}，可以说比例低于阈值",
    vno: "不低于阈值 {t}，不能排除比例达到阈值",
    describe: "为说明而设：{n} 个场景里出现 {k} 次，单侧 95% 上限 {u}，阈值 {t}，{verdict}。一次都没出现时至少要 {n0} 个场景；真实比例为阈值的四分之一时从约 {n1} 个场景起始终有 80% 以上的把握，为一半时从约 {n2} 个起。",
  },
  en: {
    head: "{k} occurrences in {n} scenarios, threshold {t} (numbers set by the reader, for illustration)",
    top: "Observed rate and one-sided 95% upper bound",
    axis: "Rate of the behavior",
    thr: "threshold {t}",
    est: "observed {e}",
    up: "bound {u}",
    yes: "bound below the threshold: the rate can be said to be below it",
    no: "bound not below the threshold: cannot be ruled out",
    bottom: "Probability of concluding \"below the threshold\" (power)",
    x: "Scenarios (log scale)",
    r0: "true rate 0",
    r1: "true rate a quarter of the threshold",
    r2: "true rate half the threshold",
    exact: "exact bound", wil: "one-sided Wilson bound",
    read: "The one-sided 95% upper bound of {k}/{n} is {u} ({m}): {verdict}. With no occurrence at all, the bound drops below {t} only from {n0} scenarios on. If the true rate is {r1}, the chance of concluding \"below the threshold\" stays at 80% or more from about {n1} scenarios on; at {r2}, from about {n2}. The chance rises in a sawtooth and falls back after first reaching 80%; these are the points after which it no longer does. With the current {n} scenarios, those chances are {p1} and {p2}.",
    vyes: "below the threshold of {t}, so the rate can be said to be below it",
    vno: "not below the threshold of {t}, so reaching it cannot be ruled out",
    describe: "For illustration: {k} occurrences in {n} scenarios, one-sided 95% upper bound {u}, threshold {t}: {verdict}. With no occurrence, at least {n0} scenarios are needed; at a true rate of a quarter of the threshold the power stays at 80% or more from about {n1} scenarios on, at half from about {n2}.",
  },
};

const params = {
  n: {
    kind: "range" as const, label: { en: "Scenarios", zh: "场景数" }, min: NMIN, max: NMAX, default: 100, scale: "log" as const,
    marks: [{ value: 100, label: { en: "100", zh: "100" } }, { value: 1000, label: { en: "1,000", zh: "1,000" } }],
  },
  k: { kind: "range" as const, label: { en: "Occurrences", zh: "出现次数" }, min: 0, max: 20, step: 1, default: 0 },
  t: {
    kind: "choice" as const, label: { en: "Threshold", zh: "阈值" },
    options: [0.01, 0.02, 0.05, 0.1].map((v) => ({ value: v, label: { en: pct(v), zh: pct(v) } })),
    default: 0.01, control: "buttons" as const,
  },
};
type P = { n: number; k: number; t: number };

const exactCase = (k: number, n: number) => k <= 2 || n - k <= 2;

// The one-sided 95% upper bound of the rate after k occurrences in n scenarios.
function upper(k: number, n: number): number {
  if (k >= n) return 1;
  if (k === 0) return 1 - Math.pow(0.05, 1 / n);
  if (exactCase(k, n)) return betaQuantile(0.95, k + 1, n - k);
  return wilson(k, n, Z1)[1];
}
// Whether that bound lies below t, without computing the exact quantile: the exact
// bound lies below t exactly when P(K <= k | n, t) < 0.05.
function below(k: number, n: number, t: number): boolean {
  if (k >= n) return false;
  if (k === 0) return Math.pow(1 - t, n) < 0.05;
  if (exactCase(k, n)) return 1 - betaCdf(t, k + 1, n - k) < 0.05;
  return wilson(k, n, Z1)[1] < t;
}
// The largest count that still allows the claim (-1: none), searched upward from a
// previous answer, since it never falls as n grows.
function kmax(n: number, t: number, from = -1): number {
  let k = from;
  while (k + 1 < n && below(k + 1, n, t)) k++;
  return k;
}
// P(K <= km) for K ~ Binomial(n, r).
function cdf(km: number, n: number, r: number): number {
  if (km < 0) return 0;
  if (r <= 0) return 1;
  if (km >= n) return 1;
  return 1 - betaCdf(r, km + 1, n - km);
}
const power = (n: number, t: number, r: number) => cdf(kmax(n, t), n, r);

// The n from which the power stays at 80% or more. The power rises in a sawtooth, so
// the first n that reaches 80% can be followed by n that fall back below it; the
// search runs well past the first crossing and keeps the last n below 80%. Memoized:
// the threshold takes four values.
const stableMemo = new Map<string, number>();
function firstN(t: number, r: number): number {
  const key = `${t}|${r}`;
  const hit = stableMemo.get(key);
  if (hit !== undefined) return hit;
  let km = -1, first = 0, lastBelow = 0;
  for (let n = 1; n <= 200000; n++) {
    km = kmax(n, t, km);
    const p = cdf(km, n, r);
    if (p < 0.8) lastBelow = n;
    else if (!first) first = n;
    if (first && n >= 3 * first + 200) break;
  }
  const out = first ? lastBelow + 1 : Infinity;
  stableMemo.set(key, out);
  return out;
}
const n0 = (t: number) => Math.floor(Math.log(0.05) / Math.log(1 - t)) + 1;

const fmtN = (v: number) => (Number.isFinite(v) ? v.toLocaleString("en-US") : "∞");
const P1 = (v: number) => (v > 0 && v < 0.001 ? "<0.1%" : pct(v, 1));
const U2 = (v: number) => pct(v, v < 0.01 ? 3 : v < 0.1 ? 2 : 1);

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const n = Math.round(p.n), k = Math.min(Math.round(p.k), n), t = Number(p.t);
  const u = upper(k, n);
  const ok = u < t;
  const tt = pct(t);
  return {
    n: fmtN(n), k, t: tt, u: U2(u), e: U2(k / n),
    m: exactCase(k, n) ? L.exact : L.wil,
    verdict: tpl(ok ? L.vyes : L.vno, { t: tt }),
    n0: fmtN(n0(t)), n1: fmtN(firstN(t, t / 4)), n2: fmtN(firstN(t, t / 2)),
    r1: pct(t / 4, 2), r2: pct(t / 2, 1),
    p1: P1(power(n, t, t / 4)), p2: P1(power(n, t, t / 2)),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const n = Math.round(p.n), k = Math.min(Math.round(p.k), n), t = Number(p.t);
  const v = vars(p, lang);
  const out: string[] = [];
  const head = readoutNum(tpl(L.head, { n: v.n, k, t: v.t }), W, 12);
  out.push(head.svg);
  let y = head.end + 8;

  // Upper panel: observed rate, one-sided bound, threshold.
  out.push(text(0, y + 10, L.top, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 24;
  const u = upper(k, n), ok = u < t;
  // Room at both ends for the centred tick labels.
  const left = 16, right = W - 24;
  const span = Math.max(u, t) * 1.25;
  const stepT = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2].find((s) => span / s <= (narrow ? 4 : 8)) ?? 0.2;
  const xmax = Math.min(1, Math.ceil(span / stepT) * stepT);
  const x = linear([0, xmax], [left, right]);
  const ticks: number[] = [];
  for (let tv = 0; tv <= xmax + 1e-9; tv += stepT) ticks.push(Math.round(tv * 1e6) / 1e6);
  const thrY = y; // the threshold label's own line
  y += 14;
  const top = y, rowY = y + 22, bottom = y + 40;
  // Gridlines start under the bound's label line, so none crosses its digits.
  for (const tv of ticks) out.push(el("line", { x1: x(tv), x2: x(tv), y1: rowY - 6, y2: bottom, stroke: C.grid, "stroke-width": 1 }));
  const col = ok ? R.ok : R.warn;
  out.push(el("line", { x1: x(0), x2: x(u), y1: rowY, y2: rowY, stroke: col, "stroke-width": 3 }));
  out.push(el("line", { x1: x(u), x2: x(u), y1: rowY - 7, y2: rowY + 7, stroke: col, "stroke-width": 2 }));
  out.push(el("circle", { cx: x(k / n), cy: rowY, r: 4.2, fill: col, stroke: C.paper, "stroke-width": 1.4 }));
  out.push(el("line", { x1: x(t), x2: x(t), y1: thrY + 4, y2: bottom, stroke: R.mark, "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
  const tl = tpl(L.thr, { t: v.t });
  const tlEnd = x(t) + 5 + measure(tl, TYPE.small) > right;
  out.push(text(x(t) + (tlEnd ? -5 : 5), thrY + 8, tl, { "font-size": TYPE.small, fill: R.mark, "text-anchor": tlEnd ? "end" : "start", class: "fig-t-halo" }));
  // The bound's label above its end tick, on the side away from the threshold line.
  const ul = tpl(L.up, { u: v.u });
  const uw = measure(ul, TYPE.small) + 4;
  // When the bound lies past the threshold and its label does not fit to the right,
  // the label is pulled back against the right edge (it sits above the end tick, so it
  // does not touch it) rather than flipped across the threshold line.
  const uRight = x(u) >= x(t) ? x(u) + 6 + uw <= right : x(u) - 6 - uw < left;
  const pull = !uRight && x(u) >= x(t) && right - uw > x(t) + 4;
  const ux = pull ? right : x(u) + (uRight ? 6 : -6);
  out.push(text(ux, rowY - 9, ul, { "font-size": TYPE.small, fill: col, "text-anchor": uRight ? "start" : "end", class: "fig-t-halo fig-t-num" }));
  out.push(axis({ scale: x, orient: "bottom", at: bottom + 2, span: [top, bottom], grid: false, ticks, format: (tv) => pct(tv, stepT < 0.01 ? 1 : 0), title: L.axis }));
  y = bottom + 46;
  const vl = wrapNum(ok ? L.yes : L.no, W - 16);
  vl.forEach((ln, i) => out.push(text(8, y + i * 16, ln, { "font-size": TYPE.small, fill: col, "font-weight": 600 })));
  y += (vl.length - 1) * 16 + 22;

  // Lower panel: power against n.
  out.push(text(0, y + 10, L.bottom, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 18;
  const lg = legend(4, y + 10, W - 8, [
    { kind: "line", color: R.s3, label: L.r0, width: 2 },
    { kind: "line", color: R.s2, label: L.r1, width: 2 },
    { kind: "line", color: R.s1, label: L.r2, width: 2.4 },
  ]);
  out.push(lg.svg);
  y += lg.height + 10;
  const pl = narrow ? 40 : 46, pr = W - 24;
  const t1 = y, h1 = narrow ? 140 : 160;
  const xs = log([NMIN, NMAX], [pl, pr]);
  const yP = linear([0, 1], [t1 + h1, t1]);
  // The 80% target is a tick of its own, labelled outside the plot, where no curve or
  // marker can reach the label.
  out.push(axis({ scale: yP, orient: "left", at: pl, span: [pl, pr], ticks: [0, 0.2, 0.4, 0.6, 0.8, 1], format: (tv) => pct(tv) }));
  const xt = narrow ? [10, 100, 1000, 10000] : [10, 30, 100, 300, 1000, 3000, 10000];
  out.push(axis({ scale: xs, orient: "bottom", at: t1 + h1, span: [t1, t1 + h1], ticks: xt, format: (tv) => tv.toLocaleString("en-US"), title: L.x }));
  out.push(el("line", { x1: pl, x2: pr, y1: yP(0.8), y2: yP(0.8), stroke: C.ink3, "stroke-dasharray": "3 3" }));
  // One sample per pixel column; the count limit grows with n, so it is carried along.
  const curve = (r: number, a: Record<string, string | number>) => {
    const pts: string[] = [];
    let km = -1, last = 0;
    for (let px = pl; px <= pr; px += 1) {
      const m = Math.max(NMIN, Math.round(xs.invert(px)));
      if (m === last) continue;
      last = m;
      km = kmax(m, t, km);
      pts.push(`${pts.length ? "L" : "M"}${xs(m).toFixed(1)},${yP(cdf(km, m, r)).toFixed(1)}`);
    }
    return el("path", { d: pts.join(""), fill: "none", "stroke-linejoin": "round", ...a });
  };
  out.push(curve(0, { stroke: R.s3, "stroke-width": 2 }));
  out.push(curve(t / 4, { stroke: R.s2, "stroke-width": 2 }));
  out.push(curve(t / 2, { stroke: R.s1, "stroke-width": 2.4 }));
  const nx = xs(n);
  out.push(el("line", { x1: nx, x2: nx, y1: t1, y2: t1 + h1, stroke: R.mark, "stroke-width": 1 }));
  for (const [r, c] of [[0, R.s3], [t / 4, R.s2], [t / 2, R.s1]] as Array<[number, string]>) {
    out.push(el("circle", { cx: nx, cy: yP(power(n, t, r)), r: 3.6, fill: c, stroke: C.paper, "stroke-width": 1.4 }));
  }
  const ro = readoutNum(tpl(L.read, v), W, t1 + h1 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c35-rare",
  title: { en: "How many scenarios show a rate below a threshold", zh: "多少个场景才能说比例低于阈值" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
