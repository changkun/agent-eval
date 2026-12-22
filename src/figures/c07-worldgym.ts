// A world model as an evaluator, checked against real trials (WorldGym, Quevedo et al.,
// 2025, Fig. 4b). Three policies of the OpenVLA Bridge evaluation, 17 tasks × 10 real
// trials each (170 per policy); every real trial is replayed in the world model from its
// first frame, so each side has 170 trials per policy. Each row shows a policy's mean
// success rate on real hardware (filled) and in the world model (hollow), with a 95%
// Wilson interval on 170 trials around each. The rates are the paper's; the intervals
// are the book's, computed from those rates and 170 trials (the paper gives rates, not
// counts, and the rates are not whole multiples of 1/170, so the intervals are
// approximate). The point the figure makes:
// the ranking the world model preserves includes an order that the real trials
// themselves do not settle, RT-1-X against Octo.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, labelWidth, svg } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

const N = 170;
const POLICIES = [
  { name: "RT-1-X", real: 0.185, world: 0.155 },
  { name: "Octo", real: 0.2, world: 0.2382 },
  { name: "OpenVLA", real: 0.706, world: 0.674 },
];

const ci = (p: number) => wilson(Math.round(p * N * 2) / 2, N);
const gap = (p: { real: number; world: number }, lang: Lang) =>
  `${(Math.abs(p.real - p.world) * 100).toFixed(1)}${lang === "zh" ? " 个百分点" : " points"}`;

const labels = {
  zh: {
    x: "平均成功率（17 个任务 × 10 次，每个策略 170 次）",
    real: "真机", world: "世界模型",
    note: "相差 {d}",
    read: "两边的成功率来自 WorldGym 论文；区间是本书按 170 次试验算的 95% Wilson 区间。RT-1-X 与 Octo 的真机成功率只差 1.5 个百分点，区间大部分重叠，两者在真机上谁先谁后本身没有定下来；世界模型保留的“排序”里包括这一对。",
    describe: "WorldGym 中三个策略在真机与世界模型里的平均成功率及 95% 区间：RT-1-X 真机 {r0}、世界模型 {w0}；Octo {r1}、{w1}；OpenVLA {r2}、{w2}。RT-1-X 与 Octo 的真机区间大部分重叠。",
  },
  en: {
    x: "Mean success rate (17 tasks × 10 trials, 170 per policy)",
    real: "real robot", world: "world model",
    note: "gap {d}",
    read: "The success rates are WorldGym's; the intervals are the book's 95% Wilson intervals on 170 trials. RT-1-X and Octo are only 1.5 points apart on real hardware and their intervals largely overlap, so their real order is itself unsettled; the world model's preserved \"ranking\" includes this pair.",
    describe: "Mean success of three policies in WorldGym, real robot against world model, with 95% intervals: RT-1-X real {r0}, world model {w0}; Octo {r1}, {w1}; OpenVLA {r2}, {w2}. The real intervals of RT-1-X and Octo largely overlap.",
  },
};

type P = Record<string, never>;

function vars() {
  const v: Record<string, string> = {};
  POLICIES.forEach((p, i) => { v[`r${i}`] = pct(p.real, 1); v[`w${i}`] = pct(p.world, 1); });
  return v;
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.env, label: L.real },
    { kind: "ring", color: R.sut, label: L.world },
  ]);
  out.push(lg.svg);
  const notes = POLICIES.map((p) => tpl(L.note, { d: gap(p, lang) }));
  const noteW = Math.max(...notes.map((s) => labelWidth(s, 6.3, TYPE.small)));
  const A = rows({ w: W, top: 14 + lg.height + 6, n: POLICIES.length, gutter: 96, noteGutter: Math.ceil(noteW) + 24, rowH: 40, narrowRowH: 52 });
  const x = linear([0, 1], [A.left, A.right]);
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid).
  out.push(...rowGrid(A, x, { count: A.narrow ? 4 : 5 }));
  out.push(axis({ scale: x, orient: "bottom", at: A.bottom, span: [A.top, A.bottom], grid: false, title: L.x, count: A.narrow ? 4 : 5, format: (v) => pct(v) }));
  POLICIES.forEach((p, i) => {
    const y = A.cy(i), yr = y - 6, yw = y + 6;
    out.push(A.label(i, p.name, { note: notes[i] }));
    const [r0, r1] = ci(p.real), [w0, w1] = ci(p.world);
    out.push(el("line", { x1: x(r0), x2: x(r1), y1: yr, y2: yr, stroke: R.env, "stroke-width": 2, "stroke-linecap": "round" }));
    out.push(el("circle", { cx: x(p.real), cy: yr, r: 4.4, fill: R.env, stroke: C.paper, "stroke-width": 1.5 }));
    out.push(el("line", { x1: x(w0), x2: x(w1), y1: yw, y2: yw, stroke: R.sut, "stroke-width": 2, "stroke-linecap": "round", "stroke-dasharray": "5 3" }));
    out.push(el("circle", { cx: x(p.world), cy: yw, r: 4, fill: C.paper, stroke: R.sut, "stroke-width": 2 }));
  });
  const ro = readout(L.read, W, A.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars());
}

export default defineFigure({
  name: "c07-worldgym",
  title: { en: "A world model against real trials, with intervals", zh: "世界模型与真机的成功率及其区间" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
