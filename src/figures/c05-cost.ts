// Is an evaluation worth building, and how big? A constructed release decision: a new
// version has regressed with probability 20%; an unregressed version succeeds on 80%
// of tasks, a regressed one d points less. The evaluation runs n tasks once each and
// ships if the measured success rate is at least the midpoint 80% - d/2. Its two error
// rates follow from the binomial distribution: blocking a good version (误拦) and
// passing a regressed one (漏拦). Passing a regressed version costs L (the stakes),
// blocking a good one costs a fixed 20,000 (L is set in units of 10,000); writing and checking a task costs 100 and
// running it 2 per decision; the evaluation serves U decisions. The top panel draws
// the two sampling distributions of the measured success rate at n, with the threshold:
// the shaded tails are the two error rates. The bottom panel draws the expected total
// cost over the U decisions against n, beside the two choices without an evaluation
// (ship every version, hold every version); the readout names the cheapest of the
// three and the best n. Treating tasks as independent single trials is the book's
// simplification; every number here is constructed for illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { fitRight } from "./lib/frame.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, gapLines, placeLabelSoft, textBox, type Spot } from "./lib/charts.ts";

const PRIOR = 0.2, PGOOD = 0.8, BLOCK = 20000, WRITE = 100, RUN = 2, WAN = 10000;
const NMIN = 10, NMAX = 2000;

const labels = {
  zh: {
    rate: "n 个任务上测得的成功率", dens: "概率",
    good: "没退步的版本（80%）", bad: "退步的版本", thr: "门槛",
    a: "误拦", b: "漏拦",
    n: "任务数 n（对数刻度）", cost: "{U} 次决策的期望总代价（美元，对数刻度）",
    eval: "建评估", ship: "不评估，照常发布", hold: "不评估，一律不发布", best: "最优",
    nameShip: "不评估、照常发布", nameHold: "不评估、一律不发布", nameEval: "建一套 {n} 个任务的评估",
    worth: "比两种不评估的做法都省", notWorth: "仍不如{cheapest}",
    read: "n = {n} 个任务：误拦率 {a}，漏拦率 {b}。{U} 次决策的期望总代价 {tot}（写任务 {build}，运行 {run}，判错 {err}）；不评估、照常发布 {ship}，一律不发布 {hold}。这个 n 下三者中最省的是{cheap}。漏拦一次的代价为 {L}时，最优任务数约 {nstar}，总代价 {totstar}，{verdict}。",
    describe: "漏拦一次的代价为 {L}、退步 {d} 时，{n} 个任务的评估误拦率 {a}、漏拦率 {b}，{U} 次决策的期望总代价 {tot}；照常发布 {ship}，一律不发布 {hold}。最优任务数约 {nstar}。",
  },
  en: {
    rate: "Success rate measured on n tasks", dens: "Probability",
    good: "Unregressed version (80%)", bad: "Regressed version", thr: "threshold",
    a: "blocked", b: "passed",
    n: "Tasks n (log scale)", cost: "Expected total cost over {U} decisions (USD, log scale)",
    eval: "Evaluate", ship: "No evaluation, ship", hold: "No evaluation, hold", best: "best",
    nameShip: "ship without evaluating", nameHold: "hold every version", nameEval: "build an evaluation of {n} tasks",
    worth: "cheaper than either choice without an evaluation", notWorth: "still dearer than to {cheapest}",
    read: "n = {n} tasks: a good version is blocked with probability {a}, a regressed one passed with {b}. Expected total cost over {U} decisions {tot} (writing tasks {build}, running {run}, wrong decisions {err}); shipping without evaluating {ship}, holding every version {hold}. At this n the cheapest of the three is to {cheap}. At stakes of {L} per regression passed, the best n is about {nstar}, costing {totstar}: {verdict}.",
    describe: "At stakes {L} and a regression of {d}, an evaluation of {n} tasks blocks a good version with probability {a} and passes a regressed one with {b}; expected total cost over {U} decisions {tot}; ship without evaluating {ship}, hold {hold}. Best n about {nstar}.",
  },
};

const params = {
  // L is set in units of 10,000 USD (万美元), so the control reads "10 万美元", not "1×10^5".
  L: { kind: "range", label: { en: "Cost of passing a regression L", zh: "漏拦一次的代价 L" }, min: 0.1, max: 1000, default: 10, scale: "log", unit: { en: "× $10k", zh: "万美元" } },
  d: { kind: "range", label: { en: "Size of the regression d", zh: "退步的幅度 d" }, min: 0.02, max: 0.3, default: 0.08, step: 0.01, percent: true },
  U: { kind: "range", label: { en: "Decisions the evaluation serves U", zh: "这套评估服务的决策次数 U" }, min: 1, max: 100, default: 20, step: 1 },
  n: { kind: "range", label: { en: "Tasks n", zh: "任务数 n" }, min: NMIN, max: NMAX, default: 100, scale: "log" },
} as const;

type P = { L: number; d: number; U: number; n: number };

// Binomial(n, p) probabilities in log space, so large n does not underflow.
function pmf(n: number, p: number): number[] {
  const out = new Array<number>(n + 1);
  let lp = n * Math.log(1 - p);
  const r = Math.log(p / (1 - p));
  for (let k = 0; k <= n; k++) {
    out[k] = Math.exp(lp);
    lp += Math.log((n - k) / (k + 1)) + r;
  }
  return out;
}
const cut = (n: number, d: number) => Math.ceil((PGOOD - d / 2) * n - 1e-9); // ship if k >= cut

function errorsAt(n: number, d: number): { a: number; b: number } {
  const c = cut(n, d);
  const g = pmf(n, PGOOD), bd = pmf(n, PGOOD - d);
  let a = 0, pass = 0;
  for (let k = 0; k < c && k <= n; k++) a += g[k];
  for (let k = Math.max(0, c); k <= n; k++) pass += bd[k];
  return { a: Math.min(1, a), b: Math.min(1, pass) };
}
// The error rates depend only on n and d, so they are computed once per d for every
// integer n in range; the best n is then an exhaustive search, not a grid search.
const errCache = new Map<number, { a: number; b: number }[]>();
function errors(n: number, d: number): { a: number; b: number } {
  let t = errCache.get(d);
  if (!t) {
    t = [];
    for (let m = NMIN; m <= NMAX; m++) t.push(errorsAt(m, d));
    errCache.set(d, t);
  }
  return n >= NMIN && n <= NMAX ? t[n - NMIN] : errorsAt(n, d);
}

interface Cost { tot: number; build: number; run: number; err: number; a: number; b: number }
function cost(n: number, p: P): Cost {
  const { a, b } = errors(n, p.d);
  const build = n * WRITE, run = p.U * n * RUN;
  const err = p.U * (PRIOR * b * p.L * WAN + (1 - PRIOR) * a * BLOCK);
  return { tot: build + run + err, build, run, err, a, b };
}
const ALL_N = Array.from({ length: NMAX - NMIN + 1 }, (_, i) => NMIN + i);
function best(p: P): { n: number; c: Cost } {
  let bn = NMIN, bc = cost(NMIN, p);
  for (const n of ALL_N) { const c = cost(n, p); if (c.tot < bc.tot) { bn = n; bc = c; } }
  return { n: bn, c: bc };
}

function money(v: number, lang: Lang): string {
  if (lang === "zh") {
    if (v >= 1e8) return `${(v / 1e8).toFixed(v >= 1e9 ? 0 : 1).replace(/\.0$/, "")} 亿美元`;
    if (v >= 1e4) return `${(v / 1e4).toFixed(v >= 1e5 ? 0 : 1).replace(/\.0$/, "")} 万美元`;
    return `${Math.round(v).toLocaleString("en-US")} 美元`;
  }
  if (v >= 1e6) return `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace(/\.0$/, "")}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(v >= 1e4 ? 0 : 1).replace(/\.0$/, "")}k`;
  return `$${Math.round(v)}`;
}
const rate = (v: number) => (v < 0.001 ? "<0.1%" : pct(v, v < 0.1 ? 1 : 0));

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const n = Math.round(p.n), c = cost(n, p), bst = best(p);
  const ship = p.U * PRIOR * p.L * WAN, hold = p.U * (1 - PRIOR) * BLOCK;
  const opts: [number, string][] = [[ship, L.nameShip], [hold, L.nameHold], [c.tot, tpl(L.nameEval, { n })]];
  opts.sort((x, y) => x[0] - y[0]);
  return {
    n, U: p.U, d: pct(p.d), L: money(p.L * WAN, lang), a: rate(c.a), b: rate(c.b),
    tot: money(c.tot, lang), build: money(c.build, lang), run: money(c.run, lang), err: money(c.err, lang),
    ship: money(ship, lang), hold: money(hold, lang), cheap: opts[0][1],
    nstar: bst.n, totstar: money(bst.c.tot, lang),
    verdict: bst.c.tot < Math.min(ship, hold) ? L.worth : tpl(L.notWorth, { cheapest: ship <= hold ? L.nameShip : L.nameHold }),
  };
}

const N_TICKS = [10, 20, 50, 100, 200, 500, 1000, 2000];

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const n = Math.round(p.n);
  // The lower axis ends on its last tick (2000), so its label sets the right edge, whatever the left.
  const right = fitRight(W, W - 10, (r) => log([NMIN, NMAX], [0, r]), { ticks: N_TICKS, format: (v) => String(v) });
  const out: string[] = [];

  // Top panel: the two sampling distributions of the measured rate, and the threshold.
  const lg1 = legend(10, 14, W - 20, [
    { kind: "band", color: R.s1, label: L.good },
    { kind: "band", color: R.s2, label: L.bad },
    { kind: "dash", color: C.ink2, label: L.thr },
  ]);
  out.push(lg1.svg);
  const t1 = 14 + lg1.height + 6, H1 = narrow ? 110 : 130;
  const pb = PGOOD - p.d, th = PGOOD - p.d / 2;
  const sdB = Math.sqrt(pb * (1 - pb) / n), sdG = Math.sqrt(PGOOD * (1 - PGOOD) / n);
  const x0 = Math.max(0, pb - 4 * sdB - 0.01), x1 = Math.min(1, PGOOD + 4 * sdG + 0.01);
  const g = pmf(n, PGOOD), bd = pmf(n, pb);
  const peak = Math.max(...g, ...bd);
  // Headroom over the taller peak keeps the threshold's label, at the top of the plot,
  // clear of the bars.
  const y1 = linear([0, peak * 1.2], [t1 + H1, t1]);
  const left1 = narrow ? 14 : 24;
  const xr = linear([x0, x1], [left1, right]);
  out.push(axis({ scale: xr, orient: "bottom", at: t1 + H1, span: [t1, t1 + H1], title: L.rate, count: narrow ? 4 : 6, format: (v) => pct(v), grid: false }));
  const c = cut(n, p.d);
  // Each distribution as a step outline over k/n, its error tail filled darker.
  const steps = (probs: number[], color: string, errLo: number, errHi: number) => {
    const parts: string[] = [];
    const w = 1 / n;
    let path = "", tail = "";
    for (let k = 0; k <= n; k++) {
      const v = k / n;
      if (v + w / 2 < x0 || v - w / 2 > x1) continue;
      const xa = xr(Math.max(x0, v - w / 2)), xb = xr(Math.min(x1, v + w / 2)), yy = y1(probs[k]);
      const seg = `M${xa.toFixed(1)},${(t1 + H1).toFixed(1)}V${yy.toFixed(1)}H${xb.toFixed(1)}V${(t1 + H1).toFixed(1)}Z`;
      path += seg;
      if (k >= errLo && k <= errHi) tail += seg;
    }
    parts.push(el("path", { d: path, fill: color, "fill-opacity": 0.18, stroke: color, "stroke-width": 0.8, "stroke-opacity": 0.6 }));
    if (tail) parts.push(el("path", { d: tail, fill: color, "fill-opacity": 0.65, stroke: "none" }));
    return parts.join("");
  };
  out.push(steps(g, R.s1, 0, c - 1));
  out.push(steps(bd, R.s2, c, n));
  const tx = xr(th);
  out.push(el("line", { x1: tx, x2: tx, y1: t1 - 2, y2: t1 + H1, stroke: C.ink2, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  out.push(text(tx + 4, t1 + 10, `${L.thr} ${pct(th)}`, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));

  // Bottom panel: expected total cost against n.
  const lg2y = t1 + H1 + 44;
  const lg2 = legend(10, lg2y, W - 20, [
    { kind: "line", color: R.sut, label: L.eval },
    { kind: "dash", color: R.s2, label: L.ship },
    { kind: "dash", color: C.ink3, label: L.hold },
  ]);
  out.push(lg2.svg);
  const t2 = lg2y + lg2.height + 4, H2 = narrow ? 170 : 200;
  // The cost axis spans the decades the three options actually occupy.
  const ship0 = p.U * PRIOR * p.L * WAN, hold0 = p.U * (1 - PRIOR) * BLOCK;
  const tots = ALL_N.map((m) => cost(m, p).tot);
  const lo = Math.pow(10, Math.floor(Math.log10(Math.min(ship0, hold0, Math.min(...tots))))), hi = Math.pow(10, Math.ceil(Math.log10(Math.max(ship0, hold0, Math.max(...tots)) * 1.05)));
  const yc = log([lo, Math.max(hi, lo * 100)], [t2 + H2, t2]);
  const fmtC = (v: number) => (v >= 1e6 ? `${v / 1e6}M` : v >= 1e3 ? `${v / 1e3}k` : String(v));
  const cTitle = tpl(L.cost, { U: p.U });
  const left2 = titledLeft({ scale: yc, count: 6, format: fmtC }, narrow ? 40 : 52);
  const xn = log([NMIN, NMAX], [left2, right]);
  // The axes go in once the best n's label has its place (below), so their gridlines
  // stop short of it.
  const axesAt = out.length;
  out.push("");
  if (narrow) out.push(text(left2 + 4, t2 - 4, cTitle, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const clampC = (v: number) => yc(v);
  const pts = ALL_N.map((m, i) => [xn(m), clampC(tots[i])] as [number, number]);
  out.push(el("path", { d: "M" + pts.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join("L"), fill: "none", stroke: R.sut, "stroke-width": 2, "stroke-linejoin": "round" }));
  const ship = p.U * PRIOR * p.L * WAN, hold = p.U * (1 - PRIOR) * BLOCK;
  const linesAt = out.length;
  out.push("");
  const bst = best(p);
  out.push(el("circle", { cx: xn(bst.n), cy: clampC(bst.c.tot), r: 5.5, fill: C.paper, stroke: R.sut, "stroke-width": 2 }));
  // Keep the label inside the plot when the best n sits at either end of the axis: under
  // the point, or over it where the curve, a line or the axis is in the way.
  const bx = xn(bst.n), bAnchor = bx < xn.range[0] + 40 ? "start" : bx > xn.range[1] - 40 ? "end" : "middle";
  const blx = bx + (bAnchor === "start" ? 6 : bAnchor === "end" ? -6 : 0), by = clampC(bst.c.tot);
  const bl = `${L.best} n≈${bst.n}`;
  const cur = cost(n, p);
  // The curve and the dots are never under the label; the two flat lines and the marker
  // line stop short of it where it has no other place.
  const marks = { lines: [pts] as Array<Array<[number, number]>>, dots: [[bx, by, 6.5], [xn(n), clampC(cur.tot), 5.2]] as Array<[number, number, number]> };
  const soft = { lines: [[[left2, clampC(ship)], [right, clampC(ship)]], [[left2, clampC(hold)], [right, clampC(hold)]], [[xn(n), t2], [xn(n), t2 + H2]]] as Array<Array<[number, number]>> };
  const bSpots: Spot[] = [18, -12, 30, -24, -36, -48, -60].flatMap((dy) => [0, -30, 30, -60, 60].map((dx): Spot => [blx + dx, by + dy, bAnchor]));
  const bAt = placeLabelSoft(bl, TYPE.small, bSpots, marks, soft, { x0: left2 + 1, y0: t2, x1: right, y1: t2 + H2 - 1 }) ?? bSpots[0];
  const bBox = [textBox(bAt[0], bAt[1], bl, TYPE.small, bAnchor)];
  out[linesAt] = [
    ...gapLines([[left2, clampC(ship), right, clampC(ship)]], bBox, { stroke: R.s2, "stroke-width": 1.5, "stroke-dasharray": "6 4" }),
    ...gapLines([[left2, clampC(hold), right, clampC(hold)]], bBox, { stroke: C.ink3, "stroke-width": 1.5, "stroke-dasharray": "6 4" }),
  ].join("");
  out[axesAt] = [
    axis({ scale: yc, orient: "left", at: left2, span: [left2, right], grid: false, title: narrow ? undefined : cTitle, format: fmtC }),
    ...axisGrid(yc, "left", [left2, right], {}, bBox),
    axis({ scale: xn, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], grid: false, title: L.n, ticks: N_TICKS, format: (v) => String(v) }),
    ...axisGrid(xn, "bottom", [t2, t2 + H2], { ticks: N_TICKS }, bBox),
  ].join("");
  out.push(...gapLines([[xn(n), t2, xn(n), t2 + H2]], bBox, { stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  out.push(el("circle", { cx: xn(n), cy: clampC(cur.tot), r: 4.5, fill: R.mark, stroke: C.paper, "stroke-width": 1.4 }));
  out.push(text(bAt[0], bAt[1], bl, { "font-size": TYPE.small, "text-anchor": bAnchor, class: "fig-t-muted fig-t-halo" }));

  const ro = readout(tpl(L.read, vars(p, lang)), W, t2 + H2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c05-cost",
  title: { en: "What an evaluation is worth", zh: "一套评估值多少" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
