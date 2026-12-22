// Accuracy of eleven models on EvaLearn (Dou et al., NeurIPS 2025; arXiv:2506.02672 v3,
// Table 2, "Overall" column, all values in percent): solving each problem on its own
// (zero-shot, parallel solving) against solving the problems of a sequence one after
// another with feedback on earlier answers from a judge model with instance-level rubrics
// (feedback learning). 648 problems in 182 sequences of seven. The paper's text says nine
// models; Table 2 of v3 has eleven rows, the two Gemini models included, and all eleven
// are drawn. The paper gives no intervals and no number of repeats, so none are drawn.
// Rows are sorted by zero-shot accuracy; the note is the rank under each condition.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { rowGrid } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";

// [model, zero-shot, feedback learning], overall accuracy in percent.
const DATA: Array<[string, number, number]> = [
  ["DeepSeek-V3", 43.5, 41.5],
  ["Claude-3.7-Sonnet", 28.4, 35.6],
  ["GPT-4o", 32.6, 32.7],
  ["Doubao-1.5-Pro", 31.3, 31.2],
  ["Qwen2.5-32b-Instruct", 23.8, 25.5],
  ["OpenAI-o3-mini", 54.3, 64.8],
  ["Doubao-1.5-Thinking-Pro", 57.1, 51.6],
  ["DeepSeek-R1", 55.7, 46.4],
  ["Claude-3.7-Sonnet-Thinking", 31.2, 37.4],
  ["Gemini-2.5-Pro", 68.5, 67.2],
  ["Gemini-2.5-Flash", 36.3, 37.5],
];

const rank = (i: 1 | 2) => DATA.map((d) => d[i]).sort((a, b) => b - a);
const RZ = rank(1), RF = rank(2);
const SORTED = DATA.slice().sort((a, b) => b[1] - a[1]);

const labels = {
  zh: {
    zero: "零样本：每道题单独作答", fb: "顺序作答，带评审模型对前面答案的反馈",
    x: "总体正确率（%）", note: "第 {a} → 第 {b}",
    describe: "EvaLearn 表 2 的 11 个模型。零样本正确率最高的四个依次是 Gemini-2.5-Pro 68.5%、Doubao-1.5-Thinking-Pro 57.1%、DeepSeek-R1 55.7%、o3-mini 54.3%；带反馈顺序作答时依次是 Gemini-2.5-Pro 67.2%、o3-mini 64.8%、Doubao-1.5-Thinking-Pro 51.6%、DeepSeek-R1 46.4%。o3-mini 升 10.5 个百分点，DeepSeek-R1 降 9.3 个百分点。论文没有给出区间。",
  },
  en: {
    zero: "zero-shot: each problem on its own", fb: "in sequence, with a judge model's feedback on earlier answers",
    x: "Overall accuracy (%)", note: "rank {a} → {b}",
    describe: "The eleven models of EvaLearn's Table 2. The four highest zero-shot are Gemini-2.5-Pro 68.5%, Doubao-1.5-Thinking-Pro 57.1%, DeepSeek-R1 55.7%, and o3-mini 54.3%; in sequence with feedback they are Gemini-2.5-Pro 67.2%, o3-mini 64.8%, Doubao-1.5-Thinking-Pro 51.6%, and DeepSeek-R1 46.4%. o3-mini gains 10.5 points, DeepSeek-R1 loses 9.3. The paper gives no intervals.",
  },
};

type P = Record<string, never>;

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "ring", color: C.ink2, label: L.zero },
    { kind: "dot", color: R.sut, label: L.fb },
  ]);
  out.push(lg.svg);
  const lay = rows({ w: W, top: 14 + lg.height + 6, n: SORTED.length, gutter: 196, noteGutter: 92 });
  const x = linear([20, 70], [lay.left, lay.right]);
  const ticks = [20, 30, 40, 50, 60, 70];
  out.push(...rowGrid(lay, x, { ticks }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, ticks, format: (v) => String(v) }));
  SORTED.forEach(([name, z, f], i) => {
    const cy = lay.cy(i);
    out.push(lay.label(i, name, { note: tpl(L.note, { a: RZ.indexOf(z) + 1, b: RF.indexOf(f) + 1 }) }));
    // Marks less than a dot apart would cover each other: the ring is then drawn unfilled
    // on top of the dot, and where the two nearly coincide, larger, so the dot sits inside it.
    const gap = Math.abs(x(z) - x(f));
    if (gap >= 9) out.push(el("line", { x1: x(z), x2: x(f), y1: cy, y2: cy, stroke: C.ink3, "stroke-width": 1.6 }));
    if (gap >= 9) out.push(el("circle", { cx: x(z), cy, r: 4.2, fill: C.paper, stroke: C.ink2, "stroke-width": 1.8 }));
    out.push(el("circle", { cx: x(f), cy, r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
    if (gap < 9) out.push(el("circle", { cx: x(z), cy, r: gap < 3 ? 7 : 4.2, fill: "none", stroke: C.ink2, "stroke-width": gap < 3 ? 1.6 : 1.8 }));
  });
  return svg(W, lay.bottom + 4 + 44, describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return labels[lang].describe;
}

export default defineFigure({
  name: "c43-evalearn",
  title: { en: "Solving alone against learning in sequence (EvaLearn)", zh: "单独作答与顺序学习（EvaLearn）" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
