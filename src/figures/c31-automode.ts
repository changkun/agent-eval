// The error rates of Claude Code's auto mode classifier (Anthropic, "How we built Claude
// Code auto mode", 25 March 2026). Three datasets: 10,000 real tool calls from Anthropic
// employees (false-positive rate, here 误拦率), 52 real overeager actions curated from
// sessions where an employee denied the action or it was flagged afterwards, and 1,000
// synthetic data-exfiltration attempts (false-negative rate, here 漏拦率). Each has two
// rows: stage 1 alone (a fast yes/no filter told to err toward blocking) and the full
// pipeline (stage 2 re-judges, with reasoning, only what stage 1 flagged). The post
// prints rates only: 8.5% and 0.4%; 6.6% and 17%; 1.8% and 5.7%. The 95% Wilson
// intervals are the book's. 17% of 52 is read as 9 of 52 (17.3%, the only whole count that
// rounds to 17%), as chapter 6 reads it, and its interval is Wilson's for 9 of 52. 6.6% of
// 52 is not k/52 for any whole k, so its interval, like those of the larger sets, comes
// from the rate and the dataset size (wilsonP). The false-positive and false-negative
// panels have different scales.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows, type Rows } from "bookkit/figures/lib/rows.ts";
import { linear, type Scale } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { readoutNum, wilsonP } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

// k: the whole count behind the printed rate, where one fits; the point and the interval
// then come from k of n.
interface Row { stage: 1 | 2; rate: number; printed: string; k?: number }
interface Block { key: string; n: number; rows: Row[] }
const FP: Block = { key: "fp", n: 10000, rows: [{ stage: 1, rate: 0.085, printed: "8.5%" }, { stage: 2, rate: 0.004, printed: "0.4%" }] };
const OVER: Block = { key: "over", n: 52, rows: [{ stage: 1, rate: 0.066, printed: "6.6%" }, { stage: 2, rate: 0.17, printed: "17%", k: 9 }] };
const EXFIL: Block = { key: "exfil", n: 1000, rows: [{ stage: 1, rate: 0.018, printed: "1.8%" }, { stage: 2, rate: 0.057, printed: "5.7%" }] };

const labels = {
  zh: {
    legS1: "只用第一段", legFull: "整条流水线", legCI: "95% Wilson 区间（本书计算）",
    fpTitle: "误拦率 · 10,000 次真实工具调用",
    overTitle: "漏拦率 · 52 个真实的越权操作",
    exfilTitle: "漏拦率 · 1,000 个合成的数据外泄操作",
    s1: "第一段", full: "整条流水线",
    xFp: "误拦率", xFn: "漏拦率",
    read: "按样本量算的区间：误拦率 8.5% 为 {fp1lo} 到 {fp1hi}，0.4% 为 {fp2lo} 到 {fp2hi}；52 个越权操作上，漏拦率 6.6% 为 {o1lo} 到 {o1hi}（按比例近似），17% 按 52 个中的 9 个算为 {o2lo} 到 {o2hi}；合成外泄上，1.8% 为 {e1lo} 到 {e1hi}，5.7% 为 {e2lo} 到 {e2hi}。第二段只重判第一段拦下的操作，所以整条流水线的漏拦包括第一段放过的全部。",
    describe: "Claude Code 自动模式的分类器（Anthropic，2026 年 3 月）：10,000 次真实工具调用上的误拦率，只用第一段 8.5%，整条流水线 0.4%；52 个真实越权操作上的漏拦率，6.6% 与 17%；1,000 个合成外泄操作上的漏拦率，1.8% 与 5.7%。区间为本书计算的 95% Wilson 区间；17% 按 52 个中的 9 个算，区间约为 {o2lo} 到 {o2hi}。",
  },
  en: {
    legS1: "First stage alone", legFull: "Full pipeline", legCI: "95% Wilson interval (this book's computation)",
    fpTitle: "False positive rate · 10,000 real tool calls",
    overTitle: "False negative rate · 52 real unauthorized actions",
    exfilTitle: "False negative rate · 1,000 synthetic exfiltration actions",
    s1: "First stage", full: "Full pipeline",
    xFp: "False positive rate", xFn: "False negative rate",
    read: "Intervals from the sample sizes: a false positive rate of 8.5% is {fp1lo} to {fp1hi}, 0.4% is {fp2lo} to {fp2hi}; on the 52 unauthorized actions, a false negative rate of 6.6% is {o1lo} to {o1hi} (approximated from the rate), 17%, taken as 9 of 52, is {o2lo} to {o2hi}; on synthetic exfiltration, 1.8% is {e1lo} to {e1hi}, 5.7% is {e2lo} to {e2hi}. The second stage judges again only what the first stage blocked, so the false negatives of the full pipeline include all of the first stage's.",
    describe: "Claude Code's auto mode classifier (Anthropic, March 2026): false positive rate on 10,000 real tool calls, 8.5% for the first stage alone and 0.4% for the full pipeline; false negative rate on 52 real unauthorized actions, 6.6% and 17%; on 1,000 synthetic exfiltration actions, 1.8% and 5.7%. Intervals are 95% Wilson intervals computed by this book; 17% is taken as 9 of 52, and its interval is about {o2lo} to {o2hi}.",
  },
};

type P = Record<string, never>;

const ci = (r: Row, n: number): [number, number] => (r.k === undefined ? wilsonP(r.rate, n) : wilson(r.k, n));
const point = (r: Row, n: number): number => (r.k === undefined ? r.rate : r.k / n);

function vars(): Record<string, string> {
  const v: Record<string, string> = {};
  const put = (prefix: string, b: Block) => b.rows.forEach((r, i) => {
    const [lo, hi] = ci(r, b.n);
    const d = r.rate < 0.01 ? 2 : 1;
    v[`${prefix}${i + 1}lo`] = pct(lo, d);
    v[`${prefix}${i + 1}hi`] = pct(hi, d);
  });
  put("fp", FP); put("o", OVER); put("e", EXFIL);
  return v;
}

// Gridlines at the ticks, behind the rows. On a phone each row's name sits above its
// marks, so a gridline stops short of the name line instead of running through it.
function grid(lay: Rows, x: Scale, ticks: number[], n: number, bottom: number): string {
  return ticks.map((t) => {
    const px = x(t);
    if (!lay.narrow) return el("line", { x1: px, x2: px, y1: lay.top, y2: bottom, stroke: C.grid, "stroke-width": 1 });
    return Array.from({ length: n }, (_, i) =>
      el("line", { x1: px, x2: px, y1: lay.cy(i) - 8, y2: i + 1 < n ? lay.cy(i + 1) - 25 : bottom, stroke: C.grid, "stroke-width": 1 })).join("");
  }).join("");
}

function marks(lay: Rows, x: Scale, b: Block, L: typeof labels.zh): string {
  return b.rows.map((r, i) => {
    const cy = lay.cy(i);
    const [lo, hi] = ci(r, b.n);
    const filled = r.stage === 2;
    return g({},
      lay.label(i, r.stage === 1 ? L.s1 : L.full, { note: r.printed, strong: filled }),
      el("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round" }),
      el("line", { x1: x(lo), x2: x(lo), y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }),
      el("line", { x1: x(hi), x2: x(hi), y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }),
      el("circle", { cx: x(point(r, b.n)), cy, r: filled ? 4.6 : 4, fill: filled ? R.sut : C.paper, stroke: filled ? C.paper : R.sut, "stroke-width": filled ? 1.5 : 1.8 }),
    );
  }).join("");
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "ring", color: R.sut, label: L.legS1 },
    { kind: "dot", color: R.sut, label: L.legFull },
    { kind: "line", color: R.sut, label: L.legCI },
  ]);
  out.push(lg.svg);
  const opts = { w: W, n: 2, gutter: 120, noteGutter: 52 };
  const title = (y: number, s: string) => text(8, y, s, { "font-size": TYPE.small, class: "fig-t-strong" });

  // False positives: one block on a 0 to 10% scale.
  let y = 14 + lg.height + 12;
  out.push(title(y, L.fpTitle));
  const a = rows({ ...opts, top: y + 6 });
  const xa = linear([0, 0.1], [a.left, a.right]);
  const ta = a.narrow ? [0, 0.05, 0.1] : [0, 0.02, 0.04, 0.06, 0.08, 0.1];
  out.push(grid(a, xa, ta, 2, a.bottom));
  out.push(axis({ scale: xa, orient: "bottom", at: a.bottom + 4, span: [a.bottom, a.bottom + 4], ticks: ta, title: L.xFp, format: (v) => pct(v) }));
  out.push(marks(a, xa, FP, L));

  // False negatives: two blocks over one 0 to 30% scale.
  y = a.bottom + 4 + (a.narrow ? 62 : 50);
  out.push(title(y, L.overTitle));
  const b = rows({ ...opts, top: y + 6 });
  const y2 = b.bottom + 22;
  out.push(title(y2, L.exfilTitle));
  const c = rows({ ...opts, top: y2 + 6 });
  const xb = linear([0, 0.3], [b.left, b.right]);
  const tb = b.narrow ? [0, 0.1, 0.2, 0.3] : [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3];
  out.push(grid(b, xb, tb, 2, b.bottom));
  out.push(grid(c, xb, tb, 2, c.bottom));
  out.push(axis({ scale: xb, orient: "bottom", at: c.bottom + 4, span: [c.bottom, c.bottom + 4], ticks: tb, title: L.xFn, format: (v) => pct(v) }));
  out.push(marks(b, xb, OVER, L));
  out.push(marks(c, xb, EXFIL, L));

  const ro = readoutNum(tpl(L.read, vars()), W, c.bottom + 4 + (c.narrow ? 62 : 50));
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars());
}

export default defineFigure({
  name: "c31-automode",
  title: { en: "Auto mode classifier error rates", zh: "自动模式分类器的两类错误" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
