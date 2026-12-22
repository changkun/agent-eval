// Checking constraints one by one: the share of constraint checks that pass against the
// share of tasks that pass every one. If a task has k constraints and each is met with
// probability p, independently of the others, all k are met with probability p^k: the
// curve. The sliders set k and p; the marked point is (p, p^k). The diagonal is a single
// constraint, where the two shares agree. Two published pairs are marked from
// TravelPlanner's test set (GPT-4-Turbo, two-stage mode; Xie et al., arXiv v4): its
// eight commonsense constraints, 63.3% of checks met against 2.0% of plans meeting all,
// and its hard constraints, 10.5% against 5.5%. The paper's micro rate is the share of
// all constraint checks over all evaluated plans, not one rate per constraint, and its
// constraints are neither alike nor independent, so the marks need not lie on a curve:
// they show how far apart the two ways of counting fall. The number of hard constraints
// varies by query, so that mark has no curve to compare with. The names of the marks are
// in the legend, so no label sits on the plot.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { frameAxes, legend } from "bookkit/figures/lib/plot.ts";
import { frame } from "./lib/frame.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, linePath, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

const COMMON = { micro: 0.633, macro: 0.02, k: 8 };
const HARD = { micro: 0.105, macro: 0.055 };

const labels = {
  zh: {
    x: "每项约束满足的比例（按约束算）", y: "全部约束都满足的比例（按任务算）",
    curve: "k 项约束彼此独立时", diag: "只有 1 项约束：两种算法相同",
    common: "TravelPlanner 的 8 项常识约束", hard: "TravelPlanner 的硬约束",
    read: "{k} 项约束，每项满足的概率是 {p}，彼此独立时全部满足的概率是 {q}：按约束算是 {p}，按任务算只有 {q}。TravelPlanner（2024 年，GPT-4-Turbo，两阶段）的 8 项常识约束按约束算满足了 63.3%，全部满足的计划只有 2.0%；按独立计算，63.3% 的 8 次方约 {c8}。",
    describe: "{k} 项约束、每项满足的概率为 {p} 时，彼此独立的约束全部满足的概率是 {q}。TravelPlanner 的常识约束按约束算 63.3%，按计划算 2.0%；硬约束分别是 10.5% 和 5.5%。",
  },
  en: {
    x: "Share of constraint checks met (by constraint)", y: "Share meeting every constraint (by task)",
    curve: "k independent constraints", diag: "a single constraint: both counts agree",
    common: "TravelPlanner's 8 commonsense constraints", hard: "TravelPlanner's hard constraints",
    read: "With {k} constraints each met with probability {p}, all are met, if independent, with probability {q}: {p} by constraint, only {q} by task. On TravelPlanner (2024, GPT-4-Turbo, two-stage), 63.3% of the checks of the 8 commonsense constraints were met, and 2.0% of plans met all of them; 63.3% to the 8th power, as if independent, is about {c8}.",
    describe: "With {k} constraints each met with probability {p}, independent constraints are all met with probability {q}. TravelPlanner's commonsense constraints: 63.3% by constraint, 2.0% by plan; hard constraints: 10.5% and 5.5%.",
  },
};

const params = {
  k: { kind: "range", label: { en: "Constraints per task, k", zh: "每个任务的约束数 k" }, min: 1, max: 12, default: 5, step: 1 },
  p: { kind: "range", label: { en: "Chance each constraint is met", zh: "每项约束满足的概率" }, min: 0.5, max: 0.99, default: 0.9, step: 0.01, percent: true },
} as const;

type P = { k: number; p: number };

function vars(p: P) {
  const q = p.p ** p.k;
  return { k: p.k, p: pct(p.p), q: pct(q, q < 0.01 ? 2 : q < 0.1 ? 1 : 0), c8: pct(COMMON.micro ** COMMON.k, 1) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: R.s1, label: L.curve, width: 2.4 },
    { kind: "dash", color: C.ink3, label: L.diag },
    { kind: "dot", color: R.s2, label: L.common },
    { kind: "ring", color: R.s3, label: L.hard },
  ]);
  const top = 14 + lg.height + 10;
  const f = frame({ w: W, top, height: W < 480 ? 220 : 260, xDomain: [0, 1], yDomain: [0, 1], xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v), xFormat: (v) => pct(v) });
  const out: string[] = [lg.svg, frameAxes(f, { xTitle: L.x, yTitle: L.y, xFormat: (v) => pct(v), yFormat: (v) => pct(v) })];
  const xs = Array.from({ length: 201 }, (_, i) => i / 200);
  out.push(el("path", { d: linePath(xs.map((x) => [f.x(x), f.y(x)])), fill: "none", stroke: C.ink3, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  out.push(el("path", { d: linePath(xs.map((x) => [f.x(x), f.y(x ** p.k)])), fill: "none", stroke: R.s1, "stroke-width": 2.4 }));
  // The chosen point, with guides to both axes. It is drawn larger and before the two
  // published marks, so a mark it lands on still shows inside it.
  const cx = f.x(p.p), cy = f.y(p.p ** p.k);
  out.push(el("line", { x1: cx, x2: cx, y1: cy, y2: f.bottom, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  out.push(el("line", { x1: f.left, x2: cx, y1: cy, y2: cy, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  out.push(el("circle", { cx, cy, r: 7, fill: R.s1, stroke: C.paper, "stroke-width": 1.5 }));
  // TravelPlanner's two pairs.
  out.push(el("circle", { cx: f.x(COMMON.micro), cy: f.y(COMMON.macro), r: 4.4, fill: R.s2, stroke: C.paper, "stroke-width": 1.5 }));
  out.push(el("circle", { cx: f.x(HARD.micro), cy: f.y(HARD.macro), r: 4.6, fill: C.paper, stroke: R.s3, "stroke-width": 2.2 }));
  const ro = readout(tpl(L.read, vars(p)), W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c10-constraints",
  title: { en: "Checks met against tasks that meet every check", zh: "按约束算与按任务算" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    eight: (p) => ({ ...p, k: 8, p: 0.63 }),
    one: (p) => ({ ...p, k: 1 }),
  },
});
