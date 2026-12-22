// Reliability against the number of tasks, for two objects of measurement. The solid
// curve ranks fixed systems (a model with its harness): the error is
// (σ²_st + σ²_ε / k) / n and shrinks without limit as tasks are added. The dashed curve
// ranks models while the harness varies: the model × harness interaction adds
// σ²_mh / n_h, which only more harnesses shrink, so the curve stops at a plateau. The
// variance components are the companion dataset's estimates for the coding project
// (variance.py, agent failures only) or the values the data were generated with
// (data/coding/truth.json), switched by a choice. With three models and two harnesses the
// estimate cannot separate the model variance from the model × harness interaction, so
// the dashed curve sits far lower on the estimate (0.08 at 60 tasks) than on the truth
// (0.57); both show the plateau. A marker sits at the chapter's 60 tasks, and the
// limit's value is written on its line.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { fitRight, frame } from "./lib/frame.ts";
import { log } from "bookkit/figures/lib/scale.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, textBox } from "./lib/charts.ts";

// Coding project. "est": variance.py, agent failures only. "truth": truth.json, variance,
// system_task and model_harness_task components. Harness main effects and harness × task
// shift every model alike and do not enter the error of a model ranking.
type Src = "est" | "truth";
const V: Record<Src, { s: number; st: number; m: number; mh: number; mt: number; mht: number; e: number }> = {
  est: { s: 0.008798, st: 0.01281, m: 0.0005071, mh: 0.01063, mt: 0.007465, mht: 0.007088, e: 0.1533 },
  truth: { s: 0.006326, st: 0.013427, m: 0.003489, mh: 0.004433, mt: 0.008694, mht: 0.005598, e: 0.149436 },
};
const MARK = 60;

const sysRel = (v: Src, n: number, k: number) => { const c = V[v]; return c.s / (c.s + (c.st + c.e / k) / n); };
const modRel = (v: Src, n: number, k: number, h: number) => {
  const c = V[v];
  return c.m / (c.m + c.mh / h + c.mt / n + (c.mht + c.e / k) / (h * n));
};
const modLimit = (v: Src, h: number) => { const c = V[v]; return c.m / (c.m + c.mh / h); };

const labels = {
  zh: {
    x: "任务数（对数刻度）", y: "信度系数",
    sys: "对固定的被测系统排名", mod: "对模型排名，harness 会变", lim: "增加任务的极限",
    mark: "60 个任务",
    srcEst: "脚本的估计", srcTruth: "生成时的真值",
    read: "按{src}，60 个任务、每个任务 {k} 次试验：对系统排名的信度系数 {s60}，对模型排名 {m60}。任务增加到无穷多，对模型排名也只能到 {lim}；要更高，只能增加 harness。",
    describe: "信度系数随任务数的变化（{src}），每个任务 {k} 次试验，{h} 个 harness。对固定系统排名时 60 个任务的信度系数为 {s60}，并随任务数一直上升；对模型排名时为 {m60}，极限为 {lim}。",
  },
  en: {
    x: "Tasks (log scale)", y: "Reliability coefficient",
    sys: "Ranking fixed systems", mod: "Ranking models, harness varies", lim: "Limit with endless tasks",
    mark: "60 tasks",
    srcEst: "the script's estimate", srcTruth: "the generating values",
    read: "On {src}, at 60 tasks and {k} trials per task: reliability {s60} for ranking systems, {m60} for ranking models. Even with endless tasks, ranking models reaches only {lim}; going higher takes more harnesses.",
    describe: "Reliability against the number of tasks ({src}), {k} trials per task, {h} harnesses. Ranking fixed systems: {s60} at 60 tasks, rising with every task added. Ranking models: {m60}, with a limit of {lim}.",
  },
};

const params = {
  src: { kind: "choice", label: { zh: "方差分量", en: "Variance components" }, options: [
    { value: "est", label: { zh: "脚本的估计", en: "Script's estimate" } },
    { value: "truth", label: { zh: "生成时的真值", en: "Generating values" } },
  ], default: "est" },
  k: { kind: "range", label: { zh: "每个任务的试验次数", en: "Trials per task" }, min: 1, max: 10, default: 5, step: 1 },
  h: { kind: "range", label: { zh: "harness 的数量（对模型排名时）", en: "Harnesses (when ranking models)" }, min: 1, max: 8, default: 2, step: 1 },
} as const;

type P = { src: Src; k: number; h: number };

function vars(p: P, lang: Lang) {
  return { src: p.src === "truth" ? labels[lang].srcTruth : labels[lang].srcEst, k: p.k, h: p.h, s60: fixed(sysRel(p.src, MARK, p.k), 2), m60: fixed(modRel(p.src, MARK, p.k, p.h), 2), lim: fixed(modLimit(p.src, p.h), 2) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.sys },
    { kind: "dash", color: R.s2, label: L.mod, width: 2 },
    { kind: "dash", color: C.ink3, label: L.lim, width: 1.2, dash: "2 3" },
  ]);
  const top = 14 + lg.height + 10;
  const xTicks = [10, 30, 100, 300, 1000];
  const fy = frame({ w: W, top, height: W < 480 ? 220 : 260, yDomain: [0, 1], yTitle: L.y, xTicks: false });
  // The last tick label ("1000") stays inside the figure.
  const right = fitRight(W, fy.right, (r) => log([10, 1000], [fy.left, r]), { ticks: xTicks, format: (v) => String(v) });
  const f0 = { ...fy, right };
  const x = log([10, 1000], [f0.left, f0.right]);
  const f = { ...f0, x };
  const xs = Array.from({ length: 121 }, (_, i) => 10 * 100 ** (i / 120));
  const path = (ys: number[]) => linePath(xs.map((v, i) => [x(v), f.y(ys[i])]));
  const out: string[] = [lg.svg];
  const lim = modLimit(p.src, p.h);
  const mx = x(MARK);
  // The marker's label goes where it is furthest from both curves and the limit line,
  // over the stretch it covers (60 to about 120 tasks): at the top, at the bottom, or
  // between the curves.
  const near = [MARK, MARK * 1.5, MARK * 2].flatMap((n) => [f.y(sysRel(p.src, n, p.k)), f.y(modRel(p.src, n, p.k, p.h))]).concat(f.y(lim));
  const slots = [f.top + 11, f.bottom - 5, (f.y(sysRel(p.src, MARK, p.k)) + f.y(modRel(p.src, MARK, p.k, p.h))) / 2 + 4];
  const clear = (b: number) => Math.min(...near.map((v) => Math.abs(b - 4 - v)));
  const ly = slots.reduce((a, b) => (clear(b) > clear(a) ? b : a));
  // The gridlines stop short of the two labels.
  const boxes = [textBox(f.right - 2, f.y(lim) - 5, fixed(lim, 2), TYPE.small, "end"), textBox(mx + 6, ly, L.mark, TYPE.small)];
  out.push(axis({ scale: f.y, orient: "left", at: f.left, span: [f.left, f.right], grid: false, title: L.y, count: 5 }));
  out.push(...axisGrid(f.y, "left", [f.left, f.right], { count: 5 }, boxes));
  out.push(axis({ scale: x, orient: "bottom", at: f.bottom, span: [f.top, f.bottom], grid: false, title: L.x, ticks: xTicks, format: (v) => String(v) }));
  out.push(...axisGrid(x, "bottom", [f.top, f.bottom], { ticks: xTicks }, boxes));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(lim), y2: f.y(lim), stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "2 3" }));
  out.push(el("path", { d: path(xs.map((n) => sysRel(p.src, n, p.k))), fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  out.push(el("path", { d: path(xs.map((n) => modRel(p.src, n, p.k, p.h))), fill: "none", stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "6 4" }));
  // The limit's value at the right end of its line, above it: the dashed curve nears the
  // line from below.
  out.push(text(f.right - 2, f.y(lim) - 5, fixed(lim, 2), { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted fig-t-halo" }));
  out.push(el("line", { x1: mx, x2: mx, y1: f.top, y2: f.bottom, stroke: C.ink3, "stroke-dasharray": "3 3" }));
  out.push(text(mx + 6, ly, L.mark, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  out.push(el("circle", { cx: mx, cy: f.y(sysRel(p.src, MARK, p.k)), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
  out.push(el("circle", { cx: mx, cy: f.y(modRel(p.src, MARK, p.k, p.h)), r: 4, fill: C.paper, stroke: R.s2, "stroke-width": 2 }));
  const ro = readout(tpl(L.read, vars(p, lang)), W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c04-tasks",
  title: { en: "More tasks help only some objects", zh: "增加任务只对部分测量对象有用" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
