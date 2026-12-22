// How wide one system's interval is for n tasks and k trials per task, in the companion
// data. The two variance components of the project's first system are estimated from
// its trials (one-way ANOVA, as code/stats/allocation.py does); the curves give the
// half-width of the 95% interval for k = 1, 3 and 5 trials per task, and the floor that
// no number of trials gets below. The band around the five-trial curve is the 95%
// range of that curve over a bootstrap of the tasks (the components are themselves
// estimates). The dots are what resampling the data gives: n tasks drawn with
// replacement from the project's tasks, the first k trials of each, and half the 95%
// range of the 400 success rates; they exist only up to the number of tasks the data
// hold, and beyond it the curves are extrapolation. A dotted line marks half of the
// current half-width; the five-trial curve reaches it at four times the tasks, and the
// floor shows that trials alone never do.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";
import { bandPath, el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { memo } from "bookkit/figures/lib/random.ts";
import { quantile, rng } from "./lib/sim.ts";
import { anova, bootstrapSplit, taskTrials, width, widthFixed, type Binary } from "./lib/twolevel.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, placeLabel, textBox, type Spot } from "./lib/charts.ts";

const SYSTEM: Record<Binary, string> = { coding: "M1-H1", travel: "M1-H1", robot: "P1" };
const KS = [1, 3, 5] as const;
const KCOL = { 1: R.s2, 3: R.s3, 5: R.sut } as const;
const RESAMPLES = 400;

const labels = {
  zh: {
    y: "95% 区间的半宽（百分点）", x: "任务数",
    k: "每个任务 {k} 次", floor: "试验无穷多次（下限）", band: "5 次，自助法 95% 范围", dots: "重抽手头数据的结果",
    half: "现在半宽的一半", now: "手头的数据", extra: "超出手头任务数，是外推", extraShort: "外推",
    read: "{name}被测系统 {sys}，{n} 个任务、每个任务 {k} 次试验：推广到同类任务，95% 区间约正负 {a} 个百分点；只对这 {n} 个任务下结论，约正负 {f}。任务间方差 {sb}（自助法 95% 范围 {sbl} 到 {sbh}），单次试验方差 {sw}，ρ = {rho}。每个任务的试验再多，半宽也只能降到 {fl}，到不了一半（{h}）；仍做 {k} 次，要约 {n4} 个任务才到一半。模拟数据。",
    describe: "{name}，{sys}，{n} 个任务×{k} 次：半宽约 {a} 个百分点，只对这批任务约 {f}，下限 {fl}，一半是 {h}，要约 {n4} 个任务。模拟数据。",
  },
  en: {
    y: "Half-width of the 95% interval (points)", x: "Tasks",
    k: "trials per task: {k}", floor: "infinitely many trials (floor)", band: "5 trials, bootstrap 95% range", dots: "resampling the data at hand",
    half: "half the current half-width", now: "data at hand", extra: "beyond the tasks at hand: extrapolation", extraShort: "extrapolation",
    read: "{name}, system {sys}, {n} tasks with {k} trials each: extended to tasks of the same kind, the 95% interval is about plus or minus {a} percentage points; for a conclusion about these {n} tasks only, about plus or minus {f}. Between-task variance {sb} (bootstrap 95% range {sbl} to {sbh}), variance of a single trial {sw}, rho = {rho}. However many trials per task, the half-width falls only to {fl} and never reaches half ({h}); staying at {k} trials, it takes about {n4} tasks to reach half. Simulated data.",
    describe: "{name}, {sys}, {n} tasks by {k}: half-width about {a} percentage points, about {f} for these tasks only, floor {fl}, half is {h}, needing about {n4} tasks. Simulated data.",
  },
};

const NAMES: Record<Binary, { zh: string; en: string }> = {
  coding: { zh: "编码与运维项目", en: "Coding and operations project" },
  travel: { zh: "旅行预订项目", en: "Travel booking project" },
  robot: { zh: "机器人项目", en: "Robot project" },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { project: string };

const compute = memo((project: Binary) => {
  const tt = taskTrials(project, SYSTEM[project]);
  const groups = tt.map((t) => t.y);
  const N = groups.length;
  const k0 = Math.round(groups.reduce((s, y) => s + y.length, 0) / N);
  const sp = anova(groups);
  const boot = bootstrapSplit(groups, 400, 1501);
  const nMax = 4 * N;
  const ns = Array.from({ length: nMax - 4 }, (_, i) => i + 5);
  const bandLo = ns.map((n) => quantile(boot.map((b) => width(n, 5, b.s2b, b.s2w) / 2), 0.025));
  const bandHi = ns.map((n) => quantile(boot.map((b) => width(n, 5, b.s2b, b.s2w) / 2), 0.975));
  // Resampling the data: n tasks with replacement, the first k trials of each.
  const step = N >= 60 ? 10 : 5;
  const r = rng(1502);
  const dots: Array<{ n: number; k: number; h: number }> = [];
  for (let n = step; n <= N; n += step) {
    for (const k of KS) {
      const est: number[] = [];
      for (let b = 0; b < RESAMPLES; b++) {
        let s = 0;
        for (let i = 0; i < n; i++) {
          const y = groups[Math.floor(r() * N)].slice(0, k);
          s += y.reduce((a, v) => a + v, 0) / y.length;
        }
        est.push(s / n);
      }
      dots.push({ n, k, h: (quantile(est, 0.975) - quantile(est, 0.025)) / 2 });
    }
  }
  return {
    N, k0, sp, ns, bandLo, bandHi, dots, nMax,
    sbl: quantile(boot.map((b) => b.s2b), 0.025), sbh: quantile(boot.map((b) => b.s2b), 0.975),
  };
});

function vars(p: P, lang: Lang) {
  const proj = p.project as Binary;
  const c = compute(proj);
  const { N, k0, sp } = c;
  const pp = (v: number) => fixed(v * 100, 1);
  const a = width(N, k0, sp.s2b, sp.s2w) / 2;
  return {
    name: NAMES[proj][lang], sys: SYSTEM[proj], n: N, k: k0, n4: 4 * N,
    a: pp(a), f: pp(widthFixed(N, k0, sp.s2w) / 2), fl: pp(width(N, Infinity, sp.s2b, sp.s2w) / 2), h: pp(a / 2),
    sb: fixed(sp.s2b, 3), sbl: fixed(c.sbl, 3), sbh: fixed(c.sbh, 3), sw: fixed(sp.s2w, 3), rho: fixed(sp.rho, 2),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const narrow = W < 480;
  const proj = st.p.project as Binary;
  const c = compute(proj);
  const { N, k0, sp, ns, nMax } = c;
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    ...KS.map((k) => ({ kind: "line" as const, color: KCOL[k], label: tpl(L.k, { k }), width: k === 5 ? 2.4 : 1.8 })),
    { kind: "dash", color: C.ink2, label: L.floor },
    { kind: "band", color: R.sutBand, label: L.band },
    { kind: "ring", color: C.ink2, label: L.dots },
  ]);
  out.push(lg.svg);
  const top = 12 + lg.height + 14;
  const h = narrow ? 230 : 280;
  const yMax = (width(5, 1, sp.s2b, sp.s2w) / 2) * 100;
  const cap = Math.min(yMax, (width(Math.max(5, N / 6), 1, sp.s2b, sp.s2w) / 2) * 100 * 1.05);
  const y = linear([0, cap], [top + h, top]);
  // Leave room for the rotated axis title beside the tick labels.
  const left = titledLeft({ scale: y, count: 5, format: (v: number) => fixed(v, 0) }, narrow ? 44 : 56), right = W - 12;
  const x = log([5, nMax], [left, right]);
  const yc = (v: number) => y(v * 100);
  out.push(el("clipPath", { id: `${st.uid}-clip` }, el("rect", { x: left, y: top - 2, width: right - left, height: h + 4 })));
  // The axes go in once the labels are placed, so the gridlines can stop short of them.
  const axesAt = out.length;
  out.push("");
  const xt = [5, 10, 20, 30, 60, 120, 240].filter((v) => v <= nMax);
  // Shade the region beyond the data: the curves there are extrapolation.
  out.push(el("rect", { x: x(N), y: top, width: right - x(N), height: h, fill: C.panel, opacity: 0.6 }));
  // The long label fits only where the shaded region is wide enough (measured, not guessed).
  const extra = numWidth(L.extra) + 12 <= right - x(N) ? L.extra : L.extraShort;
  out.push(text(x(N) + 6, top + 14, extra, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  const plot: string[] = [];
  plot.push(el("path", { d: bandPath(ns.map((n, i) => [x(n), yc(c.bandHi[i])]), ns.map((n, i) => [x(n), yc(c.bandLo[i])])), fill: R.sutBand, stroke: "none" }));
  plot.push(el("path", { d: linePath(ns.map((n) => [x(n), yc(width(n, Infinity, sp.s2b, sp.s2w) / 2)])), fill: "none", stroke: C.ink2, "stroke-width": 1.3, "stroke-dasharray": "4 3" }));
  for (const k of KS) {
    plot.push(el("path", { d: linePath(ns.map((n) => [x(n), yc(width(n, k, sp.s2b, sp.s2w) / 2)])), fill: "none", stroke: KCOL[k], "stroke-width": k === 5 ? 2.4 : 1.8, "stroke-linejoin": "round" }));
  }
  out.push(g({ "clip-path": `url(#${st.uid}-clip)` }, ...plot));
  for (const d of c.dots) {
    if (d.h * 100 > cap) continue;
    out.push(el("circle", { cx: x(d.n), cy: yc(d.h), r: 3.4, fill: C.paper, stroke: KCOL[d.k as 1 | 3 | 5], "stroke-width": 1.6 }));
  }
  // Half of the current half-width, and where the five-trial curve reaches it.
  const a = width(N, k0, sp.s2b, sp.s2w) / 2;
  out.push(el("line", { x1: left, x2: right, y1: yc(a / 2), y2: yc(a / 2), stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "1.5 3" }));
  out.push(text(left + 6, yc(a / 2) - 5, L.half, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  out.push(el("circle", { cx: x(4 * N), cy: yc(width(4 * N, k0, sp.s2b, sp.s2w) / 2), r: 4, fill: R.mark, stroke: C.paper, "stroke-width": 1.4 }));
  out.push(el("circle", { cx: x(N), cy: yc(a), r: 5, fill: R.sut, stroke: C.paper, "stroke-width": 1.6 }));
  // The data's own label sits by its dot, at the first place clear of the curves, the band,
  // the dots and the other labels: up and right first, as before.
  const curve = (k: number) => ns.map((n) => [x(n), yc(width(n, k, sp.s2b, sp.s2w) / 2)] as [number, number]);
  const marks = {
    lines: [...KS.map(curve), curve(Infinity), [[left, yc(a / 2)], [right, yc(a / 2)]] as Array<[number, number]>],
    areas: [[...ns.map((n, i) => [x(n), yc(c.bandHi[i])] as [number, number]), ...ns.map((n, i) => [x(n), yc(c.bandLo[i])] as [number, number]).reverse()]],
    dots: [...c.dots.filter((d) => d.h * 100 <= cap).map((d) => [x(d.n), yc(d.h), 3.4] as [number, number, number]), [x(4 * N), yc(width(4 * N, k0, sp.s2b, sp.s2w) / 2), 4] as [number, number, number], [x(N), yc(a), 5] as [number, number, number]],
    boxes: [textBox(x(N) + 6, top + 14, extra), textBox(left + 6, yc(a / 2) - 5, L.half)],
  };
  const spots: Spot[] = [];
  for (const dy of [-8, -20, -32, 16, 28, 40]) spots.push([x(N) + 8, yc(a) + dy, "start"], [x(N) - 8, yc(a) + dy, "end"]);
  const at = placeLabel(L.now, TYPE.small, spots, marks, { x0: left + 2, y0: top, x1: W - 2, y1: top + h }) ?? spots[0];
  out.push(text(at[0], at[1], L.now, { "font-size": TYPE.small, "text-anchor": at[2], class: "fig-t-strong fig-t-halo" }));
  const words = [...marks.boxes, textBox(at[0], at[1], L.now, TYPE.small, at[2])];
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, count: 5, format: (v) => fixed(v, 0), title: L.y }),
    ...axisGrid(y, "left", [left, right], { count: 5 }, words),
    axis({ scale: x, orient: "bottom", at: top + h, span: [top, top + h], grid: false, ticks: xt, format: (v) => String(v), title: L.x }),
    ...axisGrid(x, "bottom", [top, top + h], { ticks: xt }, words),
  ].join("");
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W, top + h + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c15-width",
  title: { en: "Interval width against tasks and trials (simulated data)", zh: "区间宽度与任务数、试验次数（模拟数据）" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    travel: (p) => ({ ...p, project: "travel" }),
    robot: (p) => ({ ...p, project: "robot" }),
  },
});
