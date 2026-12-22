// Whether a judge model "agrees with humans as well as humans agree with each other"
// depends on which human baseline it is compared with (real data: He et al., "When
// Agreement Hides Disagreement: Are We Evaluating LLM Judges Fairly?", arXiv:2611.40719,
// Table VI for the pairwise and matched gaps; the raw gaps come from the "All" rows of
// Tables III to V). Three software-engineering benchmarks with several human raters per
// item: code summarization in Java (594 items) and Python (569), each on three criteria,
// judged by GPT-4-turbo; commit messages (400), two criteria, by GPT-4; code readability
// (124 snippets) by Mistral Large. Agreement is ordinal Krippendorff's alpha.
//
// Each row is one benchmark and criterion; every gap is human agreement minus judge
// agreement, so a positive gap means humans lead.
//   raw      the conventional comparison: agreement among the human raters, minus the
//            judge's agreement with the pooled (median) human label. The two sides are
//            scored against targets of different quality, so the judge is favoured.
//   matched  each human rater held out in turn and scored against the pooled label of
//            the others, minus the judge's agreement with the pooled label.
//   pairwise the judge treated as one more rater: mean agreement between two humans
//            minus mean agreement between the judge and one human, with the paper's
//            bootstrap 95% interval.
// The paper reports intervals only for the pairwise gap; the other two are points.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, labelWidth, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { rowGrid, rowLines } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";

type Row = { zh: string; en: string; n: number; raw: number; matched: number; pair: number; lo: number; hi: number };

const DATA: Row[] = [
  { zh: "代码摘要 Java · 内容充分", en: "Summaries, Java · adequacy", n: 594, raw: 0.23, matched: 0.26, pair: 0.25, lo: 0.20, hi: 0.30 },
  { zh: "代码摘要 Java · 简洁", en: "Summaries, Java · conciseness", n: 594, raw: 0.09, matched: 0.11, pair: 0.13, lo: 0.07, hi: 0.21 },
  { zh: "代码摘要 Java · 流畅", en: "Summaries, Java · fluency", n: 594, raw: 0.27, matched: 0.30, pair: 0.31, lo: 0.23, hi: 0.39 },
  { zh: "代码摘要 Python · 内容充分", en: "Summaries, Python · adequacy", n: 569, raw: 0.06, matched: 0.12, pair: 0.12, lo: 0.07, hi: 0.17 },
  { zh: "代码摘要 Python · 简洁", en: "Summaries, Python · conciseness", n: 569, raw: 0.18, matched: 0.22, pair: 0.20, lo: 0.14, hi: 0.27 },
  { zh: "代码摘要 Python · 流畅", en: "Summaries, Python · fluency", n: 569, raw: 0.09, matched: 0.15, pair: 0.16, lo: 0.09, hi: 0.22 },
  { zh: "提交说明 · 改了什么", en: "Commit messages · what", n: 400, raw: 0.16, matched: 0.24, pair: 0.17, lo: 0.12, hi: 0.23 },
  { zh: "提交说明 · 为什么改", en: "Commit messages · why", n: 400, raw: -0.05, matched: 0.03, pair: 0.04, lo: 0.01, hi: 0.07 },
  { zh: "代码可读性", en: "Code readability", n: 124, raw: -0.05, matched: 0.12, pair: 0.07, lo: -0.01, hi: 0.16 },
];

const labels = {
  zh: {
    pair: "逐人两两比较之差与 95% 区间", matched: "匹配基线之差", raw: "通常做法之差",
    x: "人与人的一致性 − 评审模型与人的一致性（序数 alpha）",
    zero: "与人相当", humans: "人领先 →", judge: "← 评审模型领先",
    read: "He 等人，arXiv:2611.40719，表 VI 与表 III 到 V。通常做法拿评审模型与合并标签的一致性对比人与人的一致性，有两项看起来评审模型不输于人（差为 −0.05）；换成匹配基线或逐人两两比较，九项都是人领先，但“为什么改”只领先 0.03 和 0.04，代码可读性的匹配基线之差论文说不显著；两两比较的区间只有代码可读性（124 段代码）含 0。",
    describe: "He 等人的数据：三个软件工程基准、九项评分标准上，人与人的一致性减去评审模型与人的一致性。按通常做法，提交说明“为什么改”和代码可读性两项的差为 −0.05，看起来评审模型不输于人；按匹配基线和逐人两两比较，九项的差都为正，其中“为什么改”只有 0.03 和 0.04，代码可读性的匹配基线之差论文说不显著；两两比较的 95% 区间只有代码可读性一项含 0。",
  },
  en: {
    pair: "pairwise gap and 95% interval", matched: "matched gap", raw: "conventional (raw) gap",
    x: "Human − judge model agreement (ordinal alpha)",
    zero: "on a par", humans: "humans lead →", judge: "← judge model leads",
    read: "He et al., arXiv:2611.40719, Table VI and Tables III to V. The conventional comparison, the judge model's agreement with the pooled label against agreement among humans, makes the judge model look no worse than humans on two criteria (a gap of −0.05); against the matched baseline or rater by rater, humans lead on all nine, though the lead on 'why' is only 0.03 and 0.04 and the paper calls readability's matched lead not significant; only the readability interval (124 snippets) contains 0.",
    describe: "He et al.'s data: human–human agreement minus judge model–human agreement on nine criteria of three software-engineering benchmarks. The conventional comparison gives −0.05 for commit-message 'why' and for readability, so the judge model looks no worse than humans; with the matched baseline and the pairwise comparison all nine gaps are positive, 'why' by only 0.03 and 0.04, and the paper calls readability's matched gap not significant; only the readability pairwise interval contains 0.",
  },
};

// The legend draws each mark as it appears in the rows: an interval with its dot, a
// vertical tick, a ring. Items wrap to a new line like the engine's legend.
function marks(x0: number, y0: number, w: number, items: Array<{ kind: "interval" | "tick" | "ring"; label: string }>): { svg: string; height: number } {
  const parts: string[] = [];
  let cx = x0, cy = y0;
  for (const it of items) {
    const tw = labelWidth(it.label) + 36;
    if (cx + tw > x0 + w && cx > x0) { cx = x0; cy += 18; }
    if (it.kind === "interval") {
      parts.push(el("line", { x1: cx, x2: cx + 22, y1: cy - 1, y2: cy - 1, stroke: R.sut, "stroke-width": 2.2 }));
      parts.push(el("circle", { cx: cx + 11, cy: cy - 1, r: 4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
    } else if (it.kind === "tick") {
      parts.push(el("line", { x1: cx + 11, x2: cx + 11, y1: cy - 7, y2: cy + 5, stroke: C.ink, "stroke-width": 2.4 }));
    } else {
      parts.push(el("circle", { cx: cx + 11, cy: cy - 1, r: 3.8, fill: "none", stroke: C.ink2, "stroke-width": 1.8 }));
    }
    parts.push(text(cx + 28, cy + 3, it.label, { "font-size": TYPE.small, class: "fig-t-muted" }));
    cx += tw;
  }
  return { svg: g({}, ...parts), height: cy - y0 + 18 };
}

const signed = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v).toFixed(1);

function render(st: State<Record<string, never>>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const out: string[] = [];
  const lg = marks(8, 14, W - 16, [
    { kind: "interval", label: L.pair },
    { kind: "tick", label: L.matched },
    { kind: "ring", label: L.raw },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 22;
  const lay = rows({ w: W, top, n: DATA.length, gutter: lang === "en" ? 214 : 196, noteGutter: 44, rowH: 28, narrowRowH: 38 });
  const x = linear([-0.15, 0.45], [lay.left, lay.right]);
  const ticks = [-0.1, 0, 0.1, 0.2, 0.3, 0.4];
  out.push(...rowGrid(lay, x, { ticks }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, title: L.x, ticks, format: signed }));
  out.push(...rowLines(lay, [x(0)], { stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }, lay.bottom + 4));
  // Direction words above the rows, on either side of the zero line.
  out.push(text(x(0) - 6, top - 8, lang === "en" && W < 480 ? "← judge model" : L.judge, { "text-anchor": "end", "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(text(x(0) + 6, top - 8, L.humans, { "text-anchor": "start", "font-size": TYPE.small, class: "fig-t-muted" }));
  DATA.forEach((d, i) => {
    const cy = lay.cy(i);
    out.push(lay.label(i, lang === "zh" ? d.zh : d.en, { note: String(d.n) }));
    const x1 = x(d.lo), x2 = x(d.hi);
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(d.pair), cy, r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
    out.push(el("line", { x1: x(d.matched), x2: x(d.matched), y1: cy - 7, y2: cy + 7, stroke: C.ink, "stroke-width": 2.4 }));
    out.push(el("circle", { cx: x(d.raw), cy, r: 4.4, fill: "none", stroke: C.ink2, "stroke-width": 1.8 }));
  });
  const ro = readout(L.read, W - 16, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, L.describe, g({}, ...out));
}

export default defineFigure({
  name: "c41-baseline",
  title: { en: "The human baseline decides whether a judge model matches humans", zh: "评审模型是否“与人相当”，取决于和谁比" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<Record<string, never>>, lang),
  describe: (_st, lang) => labels[lang].describe,
});
