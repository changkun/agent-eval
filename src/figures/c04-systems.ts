// The six systems of the companion dataset's coding project (simulated data), each a
// model with a harness: the success rate over the 60 tasks at standard resources, five
// trials per task, counting only the agent's own failures (a trial lost to the
// infrastructure is replaced by the mean of the same cell's other trials, as variance.py
// does). The whisker is a 95% interval over tasks: 1.96 times the standard deviation of
// the 60 per-task rates over √60. That is the absolute error of one system's rate (task
// sampling and trials), about 4.5 points, not the error of a comparison on shared tasks,
// so two overlapping whiskers do not mean the two systems do not differ. Rows are grouped
// by model, the color tells the harness, and a short dashed tick on each of a model's two
// rows marks the model's mean. The numbers are computed from data/coding/trials.csv.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { forest, type IntervalRow } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";

// [model, harness, success rate, standard error over tasks], data/coding/trials.csv,
// resource standard, agent failures only.
const SYS: Array<[string, string, number, number]> = [
  ["M1", "H1", 0.64, 0.0432],
  ["M1", "H2", 0.4622, 0.0453],
  ["M2", "H1", 0.4933, 0.0458],
  ["M2", "H2", 0.5414, 0.047],
  ["M3", "H1", 0.3467, 0.0456],
  ["M3", "H2", 0.4536, 0.0454],
];
const Z = 1.96;
const MODELS = ["M1", "M2", "M3"];
const meanOf = (m: string) => { const r = SYS.filter((s) => s[0] === m); return r.reduce((a, s) => a + s[2], 0) / r.length; };

const labels = {
  zh: {
    row: "模型 {m} · {h}", x: "成功率（只看 agent 自身的失败）",
    h1: "harness H1", h2: "harness H2", mean: "模型的平均",
    read: "模型 {gm} 换一个 harness，成功率相差 {gap} 个百分点；三个模型的平均成绩分别是 {m1}、{m2}、{m3}，最大相差 {spread} 个百分点。",
    describe: "随书模拟数据编码项目的 6 个被测系统（3 个模型各配 2 个 harness）的成功率与 95% 区间，60 个任务、每个任务 5 次试验，只看 agent 自身的失败。模型 {gm} 配两个 harness 相差 {gap} 个百分点，大于三个模型平均成绩之间的最大差距 {spread} 个百分点。",
  },
  en: {
    row: "Model {m} · {h}", x: "Success rate (the agent's own failures only)",
    h1: "harness H1", h2: "harness H2", mean: "The model's mean",
    read: "Model {gm} with the other harness differs by {gap} points; the three models' means are {m1}, {m2} and {m3}, at most {spread} points apart.",
    describe: "Success rates with 95% intervals of the six systems (three models with two harnesses each) in the coding project of the companion simulated data, 60 tasks, five trials per task, the agent's own failures only. Model {gm} differs by {gap} points between its two harnesses, more than the largest gap between the three models' means, {spread} points.",
  },
};

type P = Record<string, never>;

function vars() {
  const means = MODELS.map(meanOf);
  const gaps = MODELS.map((m) => { const r = SYS.filter((s) => s[0] === m); return Math.abs(r[0][2] - r[1][2]); });
  const gi = gaps.indexOf(Math.max(...gaps));
  return {
    gm: MODELS[gi], gap: fixed(gaps[gi] * 100, 1),
    m1: pct(means[0], 1), m2: pct(means[1], 1), m3: pct(means[2], 1),
    spread: fixed((Math.max(...means) - Math.min(...means)) * 100, 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.s1, label: L.h1 },
    { kind: "dot", color: R.s2, label: L.h2 },
    { kind: "dash", color: C.ink3, label: L.mean, width: 1.4 },
  ]);
  const top = 14 + lg.height + 6;
  const items: IntervalRow[] = SYS.map(([m, h, p, se]) => ({
    label: tpl(L.row, { m, h }), est: p, lo: p - Z * se, hi: p + Z * se,
    color: h === "H1" ? R.s1 : R.s2, note: pct(p, 1),
  }));
  const domain: [number, number] = [0.2, 0.8];
  const fo = forest(items, { w: W, top, domain, xTitle: L.x, format: (v) => pct(v), gutter: 150, noteGutter: 58 });
  const out: string[] = [lg.svg, fo.svg];
  // The same layout the chart used, to place the dashed rules and the model means.
  const narrow = W < 480;
  const left = narrow ? 14 : 150, right = W - (narrow ? 18 : 58);
  const rowH = narrow ? 40 : 30;
  const cy = (i: number) => top + i * rowH + (narrow ? rowH - 12 : rowH / 2);
  const x = linear(domain, [left, right]);
  MODELS.forEach((m, gi) => {
    const mx = x(meanOf(m));
    // One short tick on each of the model's two rows, clear of the names a phone sets
    // above the marks.
    for (const i of [2 * gi, 2 * gi + 1]) {
      out.push(el("line", { x1: mx, x2: mx, y1: cy(i) - 8, y2: cy(i) + 8, stroke: C.ink3, "stroke-width": 1.4, "stroke-dasharray": "3 2" }));
    }
    if (gi < MODELS.length - 1) {
      const y = top + (2 * gi + 2) * rowH;
      out.push(el("line", { x1: 6, x2: W - 6, y1: y, y2: y, stroke: C.rule, "stroke-width": 1, "stroke-dasharray": "2 3" }));
    }
  });
  const ro = readout(tpl(L.read, vars()), W, fo.end + 14);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars());
}

export default defineFigure({
  name: "c04-systems",
  title: { en: "Six systems, three models", zh: "六个被测系统，三个模型" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
