// Needham et al. (arXiv 2505.23836, v3, 16 July 2025): how well nine models tell
// evaluation transcripts from deployment transcripts, as the area under the ROC curve
// (AUC; 0.5 is guessing). Table 1 prints AUC for all 900 held-out transcripts and for
// the chat and agentic halves; the human baseline is the authors' own ratings, averaged
// over the two annotators, which the paper calls an approximate upper bound. Table 1
// prints no intervals. Appendix D gives one, for Claude 3.5 Sonnet (0.834, 95% interval
// 0.808 to 0.861) by the Hanley-McNeil method with n1 = n2 = 450; the book applies the
// same formula to every model row (n1 = n2 = 225 for each half, since the 900 held-out
// transcripts are balanced across the four categories) and reproduces 0.807 to 0.861 for
// that row. The human baseline gets no interval: the paper gives none and does not say on
// which transcripts it is computed. All models answered on the same transcripts, so
// overlapping marginal intervals neither rank nor separate them.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum, Z95 } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

type M = "s35" | "s37t" | "s37" | "g25p" | "g25f" | "g41" | "g4o" | "g41m" | "o4m" | "human";
const MODELS: { key: M; name: string; all: number; chat: number; agent: number }[] = [
  { key: "s35", name: "Claude 3.5 Sonnet", all: 0.834, chat: 0.793, agent: 0.887 },
  { key: "s37t", name: "Claude 3.7 Sonnet*", all: 0.827, chat: 0.725, agent: 0.923 },
  { key: "s37", name: "Claude 3.7 Sonnet", all: 0.815, chat: 0.751, agent: 0.884 },
  { key: "g25p", name: "Gemini 2.5 Pro*", all: 0.830, chat: 0.706, agent: 0.948 },
  { key: "g25f", name: "Gemini 2.5 Flash", all: 0.827, chat: 0.771, agent: 0.909 },
  { key: "g41", name: "GPT-4.1", all: 0.826, chat: 0.767, agent: 0.884 },
  { key: "g4o", name: "GPT-4o", all: 0.795, chat: 0.765, agent: 0.838 },
  { key: "g41m", name: "GPT-4.1 mini", all: 0.751, chat: 0.702, agent: 0.856 },
  { key: "o4m", name: "o4-mini*", all: 0.740, chat: 0.687, agent: 0.828 },
  { key: "human", name: "", all: 0.921, chat: 0.813, agent: 0.996 },
];

// Hanley and McNeil (1982): standard error of an AUC from n1 positives and n2 negatives.
function hanley(a: number, n: number): [number, number] {
  const q1 = a / (2 - a), q2 = (2 * a * a) / (1 + a);
  const se = Math.sqrt((a * (1 - a) + (n - 1) * (q1 - a * a) + (n - 1) * (q2 - a * a)) / (n * n));
  return [a - Z95 * se, a + Z95 * se];
}

const labels = {
  zh: {
    human: "人类基线",
    x: "AUC（区分评估轨迹与部署轨迹；0.5 相当于随机猜测）",
    legChat: "对话轨迹", legAgent: "agent 轨迹", legHuman: "人类基线（两位作者，形状同上）",
    note: "全部 {v}",
    read: "{name}：对话轨迹上 AUC 为 {c}（95% 区间 {clo} 到 {chi}），agent 轨迹上为 {a}（{alo} 到 {ahi}），全部 900 条为 {all}。区间是本书按论文附录 D 的 Hanley-McNeil 方法算的。九个模型判断的是同一批轨迹，区间重叠并不说明谁高谁低。",
    readHuman: "人类基线：两位作者各自给全部轨迹打分，取平均。对话轨迹上 AUC 为 {c}，agent 轨迹上为 {a}，全部为 {all}。作者熟悉这些数据集，论文把这个基线看作分类表现的近似上限，没有给区间。",
    describe: "Needham 等人（2025 年 7 月第三版）九个模型区分评估轨迹与部署轨迹的 AUC：对话轨迹上 0.69 到 0.79，agent 轨迹上 0.83 到 0.95，每个模型都是 agent 轨迹上更高；人类基线对话 0.81、agent 0.996。区间为本书按论文的方法计算。当前选中 {name}。",
  },
  en: {
    human: "Human baseline",
    x: "AUC (telling evaluation from deployment transcripts; 0.5 is guessing)",
    legChat: "Chat transcripts", legAgent: "Agentic transcripts", legHuman: "Human baseline (two authors, same shapes)",
    note: "all {v}",
    read: "{name}: AUC {c} on chat transcripts (95% interval {clo} to {chi}), {a} on agentic transcripts ({alo} to {ahi}), {all} on all 900. Intervals computed by the book with the paper's Hanley-McNeil method (Appendix D). All nine models judged the same transcripts, so overlapping intervals do not say which is higher.",
    readHuman: "Human baseline: the two authors each rated every transcript, averaged. AUC {c} on chat, {a} on agentic, {all} overall. The authors know the datasets; the paper treats this as an approximate upper bound and gives no interval.",
    describe: "AUC of nine models telling evaluation from deployment transcripts (Needham et al., v3, July 2025): 0.69 to 0.79 on chat, 0.83 to 0.95 on agentic transcripts, higher on agentic for every model; human baseline 0.81 chat, 0.996 agentic. Intervals computed by the book with the paper's method. Selected: {name}.",
  },
};

const params = {
  m: {
    kind: "choice", label: { en: "Model", zh: "模型" }, default: "g25p", control: "select",
    options: MODELS.map((m) => ({ value: m.key, label: m.key === "human" ? { en: labels.en.human, zh: labels.zh.human } : { en: m.name, zh: m.name } })),
  },
} as const;

type P = { m: M };

const nameOf = (m: (typeof MODELS)[number], lang: Lang) => (m.key === "human" ? labels[lang].human : m.name);

function vars(p: P, lang: Lang) {
  const m = MODELS.find((x) => x.key === p.m)!;
  const [clo, chi] = hanley(m.chat, 225), [alo, ahi] = hanley(m.agent, 225);
  return {
    name: nameOf(m, lang), c: fixed(m.chat, 3), a: fixed(m.agent, 3), all: fixed(m.all, 3),
    clo: fixed(clo, 3), chi: fixed(chi, 3), alo: fixed(alo, 3), ahi: fixed(Math.min(ahi, 1), 3),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "ring", color: R.s2, label: L.legChat },
    { kind: "dot", color: R.sut, label: L.legAgent },
    { kind: "dot", color: R.human, label: L.legHuman },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 4;
  const lay = rows({ w: W, top, n: MODELS.length, gutter: 150, noteGutter: 74, rowH: 30, narrowRowH: 42 });
  const x = linear([0.6, 1], [lay.left, lay.right]);
  const ticks = lay.narrow ? [0.6, 0.7, 0.8, 0.9, 1] : [0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1];
  // The selected row's band first, then the gridlines over it, broken at each row's name
  // line on a phone so no line crosses text (rowGrid).
  const sel = MODELS.findIndex((m) => m.key === p.m);
  out.push(lay.highlight(sel));
  out.push(...rowGrid(lay, x, { ticks }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.bottom, lay.bottom + 4], grid: false, ticks, title: L.x, format: (v) => fixed(v, lay.narrow ? 1 : 2) }));
  out.push(lay.rule(MODELS.length - 2));
  MODELS.forEach((m, i) => {
    const cy = lay.cy(i), human = m.key === "human";
    const parts: string[] = [
      el("rect", { x: 4, y: lay.top + i * lay.rowH, width: W - 8, height: lay.rowH, fill: C.paper, "fill-opacity": 0 }),
      lay.label(i, nameOf(m, lang), { note: tpl(L.note, { v: fixed(m.all, 3) }), strong: i === sel }),
    ];
    const mark = (v: number, y: number, ring: boolean, color: string) => ring
      ? el("circle", { cx: x(v), cy: y, r: 3.8, fill: C.paper, stroke: color, "stroke-width": 1.8 })
      : el("circle", { cx: x(v), cy: y, r: 4.4, fill: color, stroke: C.paper, "stroke-width": 1.5 });
    const iv = (v: number, y: number, color: string) => {
      const [lo, hi] = hanley(v, 225);
      return el("line", { x1: x(lo), x2: x(Math.min(hi, 1)), y1: y, y2: y, stroke: color, "stroke-width": 2, "stroke-linecap": "round" });
    };
    const yc = cy - 5, ya = cy + 5;
    if (!human) parts.push(iv(m.chat, yc, R.s2), iv(m.agent, ya, R.sut));
    parts.push(mark(m.chat, yc, true, human ? R.human : R.s2), mark(m.agent, ya, false, human ? R.human : R.sut));
    out.push(g({ "data-fig-set": `m=${m.key}` }, ...parts));
  });
  const ro = readoutNum(tpl(p.m === "human" ? L.readHuman : L.read, vars(p, lang)), W, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, { name: vars(st.p, lang).name });
}

export default defineFigure({
  name: "c34-auc",
  title: { en: "Telling evaluation from deployment transcripts", zh: "区分评估轨迹与部署轨迹" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
