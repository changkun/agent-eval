// Variance components of the companion data, one design at a time, with 95% generalized
// confidence intervals. Each row is one component drawn on the standard-deviation scale
// (the square root of the variance, in percentage points of success for binary outcomes,
// in points of the 1-to-5 scale for the research experts), so a row reads "this source
// alone moves one trial's score by about so much". The numbers were produced by
// code/stats/variance.py on the companion data and are written here as they came out:
//
//   variance.py data/<project> --design <system|model|seed|judge|expert>
//
// once with every interrupted trial left out (corrected for the lost trials) and once
// with timeouts and OOM counted as failures, rate limits and simulator crashes still left
// out (chapter 7's two readings; dataset.limit_like and rerun_only). The interval comes from 4,000 draws of the mean
// squares (Weerahandi's generalized pivot); an interval wider than the axis ends in an
// arrow. A ring marks the value the data were generated with, where truth.json has it
// (coding and travel system and model designs, robot system design; agent failures only).
//
// Rows are coloured by what the component does to a ranking of the design's object (the
// systems, or the models): the object's own variance (universe score), components that
// carry the object's name and enter the relative error, and components without it, which
// enter only the absolute error. The readout gives the generalizability coefficient and
// the index of dependability at the data's numbers of tasks and trials, with intervals;
// for the model design also the coefficient with the harness held fixed.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { readoutFit } from "./lib/budget.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

type Row = [string, number, number, number, number | null];
interface Entry { rows: Row[]; G: number[]; P: number[]; Gf?: number[] }

// variance.py output, 2026-12-13, after the split of interrupted trials (est, 95% interval, truth).
const DATA: Record<string, Entry> = {
  "coding.system.agent": { rows: [["system:task:trial",0.1533,0.1425,0.1658,0.1494],["system:task",0.01281,0.005777,0.0212,0.01343],["system",0.008798,0.002954,0.05646,0.006326],["task",0.07804,0.0544,0.1204,0.08294]], G: [0.924, 0.8, 0.99], P: [0.813, 0.58, 0.96] },
  "coding.system.fail": { rows: [["system:task:trial",0.1577,0.1468,0.1703,null],["system:task",0.0108,0.004169,0.01868,null],["system",0.008294,0.002786,0.05322,null],["task",0.07488,0.05223,0.1154,null]], G: [0.922, 0.79, 0.99], P: [0.809, 0.58, 0.96] },
  "coding.model.agent": { rows: [["model:harness:task:trial",0.1533,0.1425,0.1658,0.1494],["model:harness:task",0.007088,0.0,0.01944,0.005598],["model:harness",0.01063,0.00239,0.4311,0.004433],["model:task",0.007465,0.0,0.0169,0.008694],["harness:task",0.0,0.0,0.006338,0.001456],["model",0.0005071,0.0,0.2278,0.003489],["harness",0.0,0.0,0.02619,0.0],["task",0.07671,0.0522,0.1191,0.08062]], G: [0.081, 0.0, 0.98], P: [0.067, 0.0, 0.96], Gf: [0.93, 0.86, 1.0] },
  "coding.model.fail": { rows: [["model:harness:task:trial",0.1577,0.1468,0.1703,null],["model:harness:task",0.004428,0.0,0.01574,null],["model:harness",0.01102,0.002544,0.4441,null],["model:task",0.007545,0.0,0.0164,null],["harness:task",0.000557,0.0,0.007148,null],["model",0.0,0.0,0.1879,null],["harness",0.0,0.0,0.004982,null],["task",0.07315,0.0496,0.1137,null]], G: [0.0, 0.0, 0.97], P: [0.0, 0.0, 0.96], Gf: [0.928, 0.86, 1.0] },
  "travel.system.agent": { rows: [["system:task:trial",0.1583,0.1473,0.171,0.1599],["system:task",0.008653,0.0021,0.01639,0.01087],["system",0.001423,0.0001125,0.01195,0.004147],["task",0.07685,0.05367,0.1183,0.07013]], G: [0.679, 0.14, 0.95], P: [0.422, 0.06, 0.86] },
  "travel.system.fail": { rows: [["system:task:trial",0.158,0.147,0.1706,null],["system:task",0.008887,0.002367,0.01657,null],["system",0.001506,0.0001467,0.01243,null],["task",0.07613,0.05316,0.1172,null]], G: [0.691, 0.18, 0.95], P: [0.437, 0.08, 0.86] },
  "travel.seed.agent": { rows: [["system:task:seed",0.1537,0.142,0.1672,null],["system:task",0.009631,0.002976,0.0174,null],["task:seed",0.004644,0.0,0.01136,null],["system",0.001423,0.0001349,0.01214,null],["task",0.07587,0.05252,0.1157,null]], G: [0.679, 0.16, 0.95], P: [0.422, 0.06, 0.86] },
  "travel.seed.fail": { rows: [["system:task:seed",0.1529,0.1414,0.1664,null],["system:task",0.009935,0.003337,0.01767,null],["task:seed",0.005032,0.0,0.01175,null],["system",0.001506,0.0001703,0.01263,null],["task",0.07508,0.05194,0.1146,null]], G: [0.69, 0.2, 0.95], P: [0.437, 0.08, 0.86] },
  "travel.judge.agent": { rows: [["system:task:trial:rep",0.05711,0.05355,0.06117,null],["system:task:trial",0.134,0.1223,0.1465,null],["system:task",0.009022,0.002454,0.01736,null],["system",0.001306,7.365e-05,0.01152,null],["task",0.04807,0.03252,0.07429,null]], G: [0.654, 0.1, 0.94], P: [0.467, 0.04, 0.88] },
  "travel.judge.fail": { rows: [["system:task:trial:rep",0.05711,0.05355,0.06117,null],["system:task:trial",0.134,0.1223,0.1465,null],["system:task",0.009022,0.002454,0.01736,null],["system",0.001306,7.365e-05,0.01152,null],["task",0.04807,0.03252,0.07429,null]], G: [0.654, 0.1, 0.94], P: [0.467, 0.04, 0.88] },
  "research.expert.agent": { rows: [["system:task:expert:trial",0.4741,0.3682,0.6388,null],["system:task:expert",0.0,0.0,0.04647,null],["system:task:trial",0.11,0.0,0.2386,null],["system:task",0.03885,0.0,0.145,null],["system:expert",0.001572,0.0,0.3083,null],["task:expert",0.0,0.0,0.02559,null],["system",0.07992,0.0,3.242,null],["task",0.3369,0.1739,0.7884,null],["expert",0.04974,0.0,47.95,null]], G: [0.904, 0.0, 1.0], P: [0.614, 0.0, 0.98] },
  "robot.system.agent": { rows: [["system:task:trial",0.1588,0.1377,0.1861,0.1673],["system:task",0.02401,0.006242,0.05188,0.0175],["system",0.01082,0.001432,0.4898,0.004421],["task",0.05634,0.02721,0.1182,0.06022]], G: [0.853, 0.42, 1.0], P: [0.743, 0.27, 0.99] },
  "robot.system.fail": { rows: [["system:task:trial",0.1592,0.1382,0.1864,null],["system:task",0.02279,0.005453,0.04989,null],["system",0.00996,0.001245,0.4545,null],["task",0.05801,0.02866,0.1209,null]], G: [0.845, 0.39, 1.0], P: [0.726, 0.23, 0.99] },
};

type Design = "coding.system" | "coding.model" | "travel.system" | "travel.seed" | "travel.judge" | "research.expert" | "robot.system";
const DESIGNS: Design[] = ["coding.system", "coding.model", "travel.system", "travel.seed", "travel.judge", "research.expert", "robot.system"];
const OBJ: Record<Design, string> = {
  "coding.system": "system", "coding.model": "model", "travel.system": "system", "travel.seed": "system",
  "travel.judge": "system", "research.expert": "system", "robot.system": "system",
};
// Order of the rows: the object, its interactions, the components without it, and the
// within-cell components last.
const ORDER = [
  "system", "model", "system:task", "model:harness", "model:task", "model:harness:task", "system:expert", "system:task:expert",
  "task", "harness", "harness:task", "expert", "task:expert", "task:seed",
  "system:task:trial", "system:task:seed", "model:harness:task:trial", "system:task:trial:rep", "system:task:expert:trial",
];

const labels = {
  zh: {
    "coding.system": "编码：6 个系统", "coding.model": "编码：模型 × harness", "travel.system": "旅行：6 个系统",
    "travel.seed": "旅行：共用种子", "travel.judge": "旅行：评审模型评两次", "research.expert": "研究：两位专家", "robot.system": "机器人：3 个系统",
    system: "被测系统", model: "模型", harness: "harness", task: "任务", expert: "专家的宽严",
    "system:task": "系统 × 任务", "model:harness": "模型 × harness", "model:task": "模型 × 任务", "harness:task": "harness × 任务",
    "model:harness:task": "模型 × harness × 任务", "system:expert": "系统 × 专家", "task:expert": "任务 × 专家", "system:task:expert": "系统 × 任务 × 专家",
    "task:seed": "种子（各系统共用）", "system:task:seed": "试验（同一种子上）", "system:task:trial": "试验", "model:harness:task:trial": "试验",
    "system:task:trial:rep": "评审模型的重复评分", "system:task:expert:trial": "专家 × 试验（残差）",
    xBin: "标准差（成功率的百分点）", xScore: "标准差（1 到 5 分量表上的分）",
    obj: "被测对象之间的差异", rel: "带对象名的交互：进入相对误差", abs: "不带对象名：只进入绝对误差", truth: "生成数据时的真值",
    read: "{design}，{infra}：概化系数 Eρ² {G}（95% 区间 {Glo} 到 {Ghi}），依存性指数 Φ {P}（{Plo} 到 {Phi}）。{extra}",
    agent: "中断的试验全部不计", fail: "超时与内存不足记为失败", same: "这组数据只有评过分的试验，两种记法相同",
    fixedH: "把 harness 当作固定侧面，结论只属于这两个 harness，Eρ² 升到 {Gf}（{Gflo} 到 {Gfhi}）。",
    describe: "{design}的方差分量（{infra}），按标准差画出，带 95% 区间。最大的三项依次是：{top}。Eρ² {G}，Φ {P}。",
  },
  en: {
    "coding.system": "Coding: 6 systems", "coding.model": "Coding: model × harness", "travel.system": "Travel: 6 systems",
    "travel.seed": "Travel: shared seeds", "travel.judge": "Travel: judge grades twice", "research.expert": "Research: two experts", "robot.system": "Robot: 3 systems",
    system: "System", model: "Model", harness: "Harness", task: "Task", expert: "Rater severity",
    "system:task": "System × task", "model:harness": "Model × harness", "model:task": "Model × task", "harness:task": "Harness × task",
    "model:harness:task": "Model × harness × task", "system:expert": "System × expert", "task:expert": "Task × expert", "system:task:expert": "System × task × expert",
    "task:seed": "Seed (shared by systems)", "system:task:seed": "Trial (on the same seed)", "system:task:trial": "Trial", "model:harness:task:trial": "Trial",
    "system:task:trial:rep": "Judge model regrading", "system:task:expert:trial": "Expert × trial (residual)",
    xBin: "Standard deviation (percentage points of success rate)", xScore: "Standard deviation (points on the 1-to-5 scale)",
    obj: "Differences between the objects", rel: "Interactions with the object: relative error", abs: "Without the object: absolute error only", truth: "Value the data were generated with",
    read: "{design}, {infra}: generalizability coefficient Eρ² {G} (95% interval {Glo} to {Ghi}), index of dependability Φ {P} ({Plo} to {Phi}). {extra}",
    agent: "all interrupted trials left out", fail: "timeouts and out-of-memory counted as failures", same: "These data hold only graded trials, so both ways of counting give the same result.",
    fixedH: "With the harness as a fixed facet, the conclusion covers only these two harnesses, and Eρ² rises to {Gf} ({Gflo} to {Gfhi}).",
    describe: "Variance components of {design} ({infra}), drawn as standard deviations with 95% intervals. The three largest, in order: {top}. Eρ² {G}, Φ {P}.",
  },
};

const params = {
  design: {
    kind: "choice", label: { zh: "设计", en: "Design" }, default: "coding.system", control: "buttons",
    options: DESIGNS.map((d) => ({ value: d, label: { zh: labels.zh[d], en: labels.en[d] } })),
  },
  infra: {
    kind: "choice", label: { zh: "中断的试验", en: "Interrupted trials" }, default: "agent", control: "buttons",
    options: [
      { value: "agent", label: { zh: "全部不计", en: "All left out" } },
      { value: "fail", label: { zh: "超时与内存不足记为失败", en: "Timeouts and out-of-memory as failures" } },
    ],
  },
} as const;

type P = { design: Design; infra: "agent" | "fail" };

function entry(p: P): { e: Entry; infra: "agent" | "fail"; same: boolean } {
  const want = `${p.design}.${p.infra}`;
  if (DATA[want]) {
    const same = p.infra === "fail" && p.design === "travel.judge";
    return { e: DATA[want], infra: p.infra, same };
  }
  return { e: DATA[`${p.design}.agent`], infra: "agent", same: p.infra === "fail" };
}

const role = (key: string, obj: string): "obj" | "rel" | "abs" => {
  const parts = key.split(":");
  if (!parts.includes(obj)) return "abs";
  return parts.length === 1 ? "obj" : "rel";
};
const COLOR = { obj: R.sut, rel: R.s2, abs: C.ink3 };

function vars(p: P, lang: Lang) {
  const L = labels[lang] as Record<string, string>;
  const { e, infra, same } = entry(p);
  const f2 = (v: number) => fixed(v, 2);
  let extra = "";
  if (e.Gf) extra = tpl(L.fixedH, { Gf: f2(e.Gf[0]), Gflo: f2(e.Gf[1]), Gfhi: f2(e.Gf[2]) });
  if (same) extra = (extra ? extra + " " : "") + L.same + (lang === "zh" ? "。" : "");
  const top = [...e.rows].sort((a, b) => b[1] - a[1]).slice(0, 3).map((r) => L[r[0]]).join(lang === "zh" ? "、" : ", ");
  return {
    design: L[p.design], infra: L[infra], G: f2(e.G[0]), Glo: f2(e.G[1]), Ghi: f2(e.G[2]),
    P: f2(e.P[0]), Plo: f2(e.P[1]), Phi: f2(e.P[2]), extra, top,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<string, string>, p = st.p, W = st.w;
  const { e } = entry(p);
  const obj = OBJ[p.design];
  const score = p.design === "research.expert";
  const unit = score ? 1 : 100;
  const dom: [number, number] = score ? [0, 1] : [0, 45];
  const items = [...e.rows].sort((a, b) => ORDER.indexOf(a[0]) - ORDER.indexOf(b[0]));
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: COLOR.obj, label: L.obj },
    { kind: "dot", color: COLOR.rel, label: L.rel },
    { kind: "dot", color: COLOR.abs, label: L.abs },
    { kind: "ring", color: C.ink, label: L.truth },
  ]);
  const top = 14 + lg.height + 8;
  const lay = rows({ w: W, top, n: items.length, gutter: 186, noteGutter: 26 });
  const x = linear(dom, [lay.left, lay.right]);
  const out: string[] = [lg.svg];
  // On a phone the row names sit above their bars: the gridlines go per row, clear of
  // the names (rowGrid).
  const count = lay.narrow ? 4 : 6;
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: score ? L.xScore : L.xBin, count, format: (v) => (score ? fixed(v, 1) : String(Math.round(v))) }));
  items.forEach(([key, est, lo, hi, truth], i) => {
    const cy = lay.cy(i), color = COLOR[role(key, obj)];
    out.push(lay.label(i, L[key] ?? key, { strong: role(key, obj) === "obj" }));
    const sd = (v: number) => Math.sqrt(Math.max(0, v)) * unit;
    const x1 = x(Math.min(dom[1], sd(lo))), x2 = x(Math.min(dom[1], sd(hi)));
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    if (sd(hi) > dom[1]) {
      // Wider than the axis: an arrowhead at the edge instead of the end tick.
      out.push(el("path", { d: `M${x2 - 7},${cy - 5} L${x2},${cy} L${x2 - 7},${cy + 5}`, fill: "none", stroke: color, "stroke-width": 1.6 }));
    } else {
      out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    }
    out.push(el("circle", { cx: x(Math.min(dom[1], sd(est))), cy, r: 4.6, fill: color, stroke: C.paper, "stroke-width": 1.5 }));
    if (truth !== null && entry(p).infra === "agent") {
      out.push(el("circle", { cx: x(Math.min(dom[1], sd(truth))), cy, r: 6.5, fill: "none", stroke: C.ink, "stroke-width": 1.4 }));
    }
  });
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c16-components",
  title: { en: "Where the variance of the companion data comes from", zh: "随书数据的方差来自哪里" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
