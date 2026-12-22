// The bootstrap over tasks, and where it fails. A simulated set of n tasks (each task's
// chance of success drawn from a Beta distribution with mean m and within-task
// correlation 0.4) is run with k trials per task. Top: the per-task rates, one dot per
// task. Middle: the means of 2,000 resamples of those tasks drawn with replacement, as a
// histogram, with the percentile interval bracketed, the t interval and the Wilson
// interval on the number of tasks drawn under it, and the true mean dashed. Bottom: how
// often each of the three covers the true mean as the number of tasks grows, 1,000
// simulated evaluations per point. At a mean near 0 most small sets have no success at
// all; the resamples are then all 0 and the bootstrap interval shrinks to a point.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { bootMeans, numWidth, percentile, readoutNum, tInterval, wilsonP, wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { beta, betaFromMean, rng, type Rng } from "./lib/sim.ts";

const RHO = 0.4, B = 2000, NS = [5, 10, 20, 30, 60], REPS = 1000, BCOV = 300;

const labels = {
  zh: {
    tasks: "这一组 {n} 个任务各自的成功率，每个点是一个任务",
    hist: "对任务有放回地重抽 {B} 次，每次的平均成功率",
    cov: "三种区间盖住真值的比例，随任务数变化（每个点模拟 {R} 次）",
    x: "成功率", xn: "任务数",
    boot: "自助法", t: "t 区间", wilson: "Wilson（任务数）", truth: "真值 {v}",
    read: "这组 {n} 个任务的成功率是 {est}。自助法区间 {blo} 到 {bhi}，t 区间 {tlo} 到 {thi}，以任务数为样本量的 Wilson 区间 {wlo} 到 {whi}。{zero}{n} 个任务时，三种区间盖住真值的比例依次约为 {cb}、{ct}、{cw}。",
    zeroNote: "这组任务一次成功也没有：{B} 次重抽的均值全是 0%，自助法区间和 t 区间都缩成一点，只有 Wilson 区间还给出上限。",
    oneNote: "这组任务全部成功：重抽的均值全是 100%，自助法区间和 t 区间都缩成一点，只有 Wilson 区间还给出下限。",
    describe: "模拟的 {n} 个任务，每个任务 {k} 次试验，任务的平均成功率 {m}。这一组的成功率是 {est}；自助法区间 {blo} 到 {bhi}，t 区间 {tlo} 到 {thi}，Wilson 区间 {wlo} 到 {whi}。{n} 个任务时三种区间的覆盖率约为 {cb}、{ct}、{cw}。",
  },
  en: {
    tasks: "The success rate of each of these {n} tasks, one dot per task",
    hist: "Mean success rate of each of {B} resamples of the tasks, drawn with replacement",
    cov: "Share of each interval covering the truth against the number of tasks ({R} simulations per point)",
    x: "Success rate", xn: "Tasks",
    boot: "Bootstrap", t: "t interval", wilson: "Wilson (tasks)", truth: "truth {v}",
    read: "These {n} tasks have a success rate of {est}. Bootstrap interval {blo} to {bhi}, t interval {tlo} to {thi}, Wilson on the number of tasks {wlo} to {whi}. {zero}With {n} tasks the three cover the truth about {cb}, {ct} and {cw} of the time.",
    zeroNote: "Not one success in this set: all {B} resample means are 0%, the bootstrap and t intervals shrink to a point, and only Wilson still gives an upper limit. ",
    oneNote: "Every trial of this set succeeded: all resample means are 100%, the bootstrap and t intervals shrink to a point, and only Wilson still gives a lower limit. ",
    describe: "{n} simulated tasks, {k} trials each, mean task success {m}. This set's rate is {est}; bootstrap {blo} to {bhi}, t {tlo} to {thi}, Wilson {wlo} to {whi}. With {n} tasks the three cover about {cb}, {ct} and {cw}.",
  },
};

const params = {
  mean: {
    kind: "choice", label: { en: "Mean success rate of the tasks", zh: "任务的平均成功率" }, default: "0.5", control: "buttons",
    options: ["0.03", "0.1", "0.3", "0.5", "0.9"].map((v) => ({ value: v, label: { en: pct(Number(v)), zh: pct(Number(v)) } })),
  },
  tasks: {
    kind: "choice", label: { en: "Tasks", zh: "任务数" }, default: "20", control: "buttons",
    options: NS.map((n) => ({ value: String(n), label: { en: String(n), zh: String(n) } })),
  },
  trials: { kind: "range", label: { en: "Trials per task", zh: "每个任务的试验次数" }, min: 1, max: 5, default: 3, step: 1 },
  seed: { kind: "range", label: { en: "Set", zh: "第几组" }, min: 0, max: 999, default: 0, step: 1, control: false },
} as const;

type P = { mean: string; tasks: string; trials: number; seed: number };

const num = (p: P) => ({ m: Number(p.mean), n: Number(p.tasks) });

function drawSet(r: Rng, n: number, k: number, m: number): number[] {
  const [a, b] = betaFromMean(m, RHO);
  const xs: number[] = [];
  for (let i = 0; i < n; i++) {
    const th = beta(r, a, b);
    let s = 0;
    for (let j = 0; j < k; j++) if (r() < th) s++;
    xs.push(s / k);
  }
  return xs;
}

function intervals(r: Rng, xs: number[], Bn: number) {
  const n = xs.length, est = xs.reduce((a, b) => a + b, 0) / n;
  const flat = xs.every((v) => v === xs[0]);
  const means = bootMeans(r, xs, Bn);
  return {
    est, means,
    boot: percentile(means),
    t: flat ? [est, est] as [number, number] : tInterval(xs),
    wilson: wilsonP(est, n),
  };
}

const covCache = new Map<string, Record<"boot" | "t" | "wilson", number[]>>();
function coverage(m: number, k: number) {
  const key = `${m}|${k}`;
  const hit = covCache.get(key);
  if (hit) return hit;
  const out = { boot: [] as number[], t: [] as number[], wilson: [] as number[] };
  for (const n of NS) {
    const r = rng(777 + n * 31 + k * 7 + Math.round(m * 1000));
    const c = { boot: 0, t: 0, wilson: 0 };
    for (let i = 0; i < REPS; i++) {
      const iv = intervals(r, drawSet(r, n, k, m), BCOV);
      for (const key of ["boot", "t", "wilson"] as const) if (iv[key][0] <= m && m <= iv[key][1]) c[key]++;
    }
    out.boot.push(c.boot / REPS); out.t.push(c.t / REPS); out.wilson.push(c.wilson / REPS);
  }
  covCache.set(key, out);
  return out;
}

function current(p: P) {
  const { m, n } = num(p);
  const r = rng(4242 + p.seed * 101 + n * 7 + p.trials * 3 + Math.round(m * 1000) * 11);
  const xs = drawSet(r, n, p.trials, m);
  return { xs, ...intervals(r, xs, B) };
}

const covAt = (cv: number[], n: number): number => cv[NS.indexOf(n)];

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const s = current(p);
  const { m, n } = num(p);
  const cv = coverage(m, p.trials);
  const f = (v: number) => pct(v, 1).replace("-", "−");
  const zero = s.xs.every((v) => v === 0) ? tpl(L.zeroNote, { B }) : s.xs.every((v) => v === 1) ? tpl(L.oneNote, { B }) : "";
  return {
    n, k: p.trials, m: pct(m), B, est: f(s.est),
    blo: f(s.boot[0]), bhi: f(s.boot[1]), tlo: f(s.t[0]), thi: f(s.t[1]), wlo: f(s.wilson[0]), whi: f(s.wilson[1]),
    cb: pct(covAt(cv.boot, n)), ct: pct(covAt(cv.t, n)), cw: pct(covAt(cv.wilson, n)), zero,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const s = current(p);
  const { m, n } = num(p);
  const out: string[] = [];
  // Room on both sides for half of the end tick labels ("0%", "100%").
  const left = 20, right = W - 20;
  const x = linear([0, 1], [left, right]);
  let y = 4;
  // Top: the tasks of this set.
  for (const ln of wrapNum(tpl(L.tasks, { n }), W - 8, TYPE.small)) { out.push(text(4, y + 10, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 15; }
  y -= 15;
  y += 20;
  const rad = 3.2, step = 2 * rad + 1;
  const stacks = new Map<number, number>();
  const dots: string[] = [];
  for (const v of s.xs) {
    const k = stacks.get(v) ?? 0;
    stacks.set(v, k + 1);
    dots.push(el("circle", { cx: x(v), cy: 0, r: rad, fill: R.sut, "data-k": k }));
  }
  const tallest = Math.max(...stacks.values());
  const rowStep = Math.min(step, 60 / tallest);
  const base1 = y + tallest * rowStep + 2;
  const seen = new Map<number, number>();
  for (const v of s.xs) {
    const k = seen.get(v) ?? 0;
    seen.set(v, k + 1);
    out.push(el("circle", { cx: x(v), cy: base1 - rad - k * rowStep, r: rad, fill: R.sut, opacity: 0.85 }));
  }
  out.push(el("line", { x1: left, x2: right, y1: base1 + 1, y2: base1 + 1, stroke: C.rule }));
  y = base1 + 14;
  // Middle: the bootstrap distribution.
  for (const ln of wrapNum(tpl(L.hist, { B }), W - 8, TYPE.small)) { out.push(text(4, y + 10, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 15; }
  y -= 15;
  y += 40;
  const nb = narrow ? 50 : 80;
  const counts = new Array<number>(nb).fill(0);
  for (const v of s.means) counts[Math.min(nb - 1, Math.floor(v * nb))]++;
  const hH = 90, cmax = Math.max(...counts);
  const hy = (c: number) => y + hH - (c / cmax) * hH;
  const bw = (right - left) / nb;
  const bars: string[] = [];
  counts.forEach((c, i) => { if (c) bars.push(el("rect", { x: left + i * bw + 0.5, y: hy(c), width: Math.max(1, bw - 1), height: y + hH - hy(c), fill: R.sut, opacity: 0.55 })); });
  out.push(g({}, ...bars));
  const tx = x(m);
  const base2 = y + hH;
  out.push(el("line", { x1: left, x2: right, y1: base2, y2: base2, stroke: C.rule }));
  // Intervals under the histogram, one row each.
  const lg: Array<[string, [number, number], string, string | undefined]> = [
    [L.boot, s.boot, R.sut, undefined], [L.t, s.t, R.s2, "5 3"], [L.wilson, s.wilson, R.s3, "1.5 2.5"],
  ];
  // Each interval's name goes beside it, on the first side where it fits inside the SVG
  // without touching the dashed truth line: right of the interval, left of it, right or
  // left of the truth line; failing all of these, on a line of its own above it.
  let ry = base2 + 14;
  for (const [name, [lo, hi], c, dash] of lg) {
    const x1 = x(Math.max(0, lo)), x2 = x(Math.min(1, hi));
    const lw = numWidth(name), gap = 8;
    const clear = (a: number) => a >= 2 && a + lw <= W - 2 && (a > tx + 4 || a + lw < tx - 4);
    const starts = [x2 + gap, x1 - gap - lw, Math.max(x2, tx) + gap, Math.min(x1, tx) - gap - lw];
    const at = starts.find(clear);
    let ly = ry + 4;
    let lx = at;
    if (lx === undefined) {
      lx = [x1, x2 - lw, tx + 6, tx - 6 - lw].find(clear) ?? Math.max(2, Math.min(x1, W - 2 - lw));
      ly = ry + 4;
      ry += 13;
    }
    out.push(el("line", { x1, x2: Math.max(x2, x1 + 0.1), y1: ry, y2: ry, stroke: c, "stroke-width": 2.4, "stroke-dasharray": dash }));
    for (const xx of [x1, x2]) out.push(el("line", { x1: xx, x2: xx, y1: ry - 4, y2: ry + 4, stroke: c, "stroke-width": 1.6 }));
    out.push(text(lx, ly, name, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
    ry += 15;
  }
  out.push(el("line", { x1: tx, x2: tx, y1: y - 10, y2: ry - 6, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(text(tx < 80 ? tx + 4 : tx > W - 80 ? tx - 4 : tx, y - 13, tpl(L.truth, { v: pct(m) }), { "font-size": TYPE.small, "text-anchor": tx > W - 80 ? "end" : tx < 80 ? "start" : "middle", class: "fig-t-halo fig-t-num" }));
  out.push(axis({ scale: x, orient: "bottom", at: ry, span: [ry, ry], title: L.x, format: (v) => pct(v), count: narrow ? 4 : 5 }));
  y = ry + 50;
  // Bottom: coverage against the number of tasks.
  for (const ln of wrapNum(tpl(L.cov, { R: REPS }), W - 8, TYPE.small)) { out.push(text(4, y + 10, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 15; }
  y -= 15;
  y += 18;
  const leg = legend(4, y + 8, W - 8, [
    { kind: "line", color: R.sut, label: L.boot },
    { kind: "line", color: R.s2, label: L.t, dash: "5 3" },
    { kind: "line", color: R.s3, label: L.wilson, dash: "1.5 2.5" },
  ]);
  out.push(leg.svg);
  y += leg.height + 8;
  const cl = narrow ? 40 : 46;
  const xn = linear([5, 60], [cl, right]);
  const cH = 130;
  const yc = linear([0, 1], [y + cH, y]);
  out.push(axis({ scale: yc, orient: "left", at: cl, span: [cl, right], ticks: [0, 0.25, 0.5, 0.75, 0.95], format: (v) => pct(v) }));
  out.push(axis({ scale: xn, orient: "bottom", at: y + cH, span: [y, y + cH], ticks: [5, 10, 20, 30, 40, 60], format: (v) => String(v), title: L.xn }));
  const cv = coverage(m, p.trials);
  out.push(el("line", { x1: cl, x2: right, y1: yc(0.95), y2: yc(0.95), stroke: C.ink2, "stroke-width": 1, "stroke-dasharray": "4 3" }));
  for (const [key, c, dash] of [["boot", R.sut, undefined], ["t", R.s2, "5 3"], ["wilson", R.s3, "1.5 2.5"]] as const) {
    const pts = NS.map((n, i) => [xn(n), yc(cv[key][i])] as const);
    out.push(el("path", { d: pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join(""), fill: "none", stroke: c, "stroke-width": 2, "stroke-dasharray": dash }));
    for (const [a, b] of pts) out.push(el("circle", { cx: a, cy: b, r: 2.6, fill: c }));
  }
  const nx = xn(n);
  out.push(el("line", { x1: nx, x2: nx, y1: y, y2: y + cH, stroke: R.mark, "stroke-width": 1 }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, y + cH + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c14-bootstrap",
  title: { en: "The bootstrap over tasks", zh: "对任务的自助法" },
  labels,
  params,
  actions: [
    { label: { en: "Draw another set of tasks", zh: "换一组任务" }, primary: true, run: (p) => ({ ...p, seed: (p.seed + 1) % 1000 }) },
  ],
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    rare: (p) => ({ ...p, mean: "0.03", seed: 5 }),
    many: (p) => ({ ...p, tasks: "60", trials: 5 }),
  },
});
