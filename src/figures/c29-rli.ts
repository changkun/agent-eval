// The Remote Labor Index (Mazeika et al., arXiv v1, 30 October 2025): the automation
// rate of seven agent configurations, the share of projects whose deliverable expert
// evaluators judged at least as good as the human freelancer's. Table 3 prints the rates
// to one decimal: Manus 2.5%, Grok 4 2.1%, Claude Sonnet 4.5 2.1%, GPT-5 with the
// command-line scaffold 1.7%, ChatGPT agent 1.3%, GPT-5 with the computer-use scaffold
// 0.8%, Gemini 2.5 Pro 0.8%. The paper says quantitative results use the 230 private
// projects, but these rates are exactly k/240 for k = 6, 5, 5, 4, 3, 2, 2 and match no
// whole count over 230 (6/230 is 2.6%); the book reads them as counts over all 240
// projects. The 95% intervals, computed by the book, follow chapter 14's rule row by row
// (decisions 65 and 99): Wilson, and exact (Clopper-Pearson) for the two rows with only
// 2 successes, drawn dashed as in chapter 19's figures. All agents did
// the same 240 projects, so two of them are compared by a paired test on per-project
// results, which the paper does not publish; the marginal intervals here do not answer
// whether one agent beats another.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N = 240;
type A = "manus" | "grok" | "sonnet" | "gpt5cli" | "chatgpt" | "gpt5cua" | "gemini";
const AGENTS: { key: A; name: string; k: number; printed: string }[] = [
  { key: "manus", name: "Manus", k: 6, printed: "2.5%" },
  { key: "grok", name: "Grok 4", k: 5, printed: "2.1%" },
  { key: "sonnet", name: "Claude Sonnet 4.5", k: 5, printed: "2.1%" },
  { key: "gpt5cli", name: "GPT-5 (CLI)", k: 4, printed: "1.7%" },
  { key: "chatgpt", name: "ChatGPT agent", k: 3, printed: "1.3%" },
  { key: "gpt5cua", name: "GPT-5 (CUA)", k: 2, printed: "0.8%" },
  { key: "gemini", name: "Gemini 2.5 Pro", k: 2, printed: "0.8%" },
];

// Exact when there are 0 to 2 successes or failures, Wilson otherwise.
const isExact = (k: number, n: number) => k <= 2 || n - k <= 2;
function interval(k: number, n: number): [number, number] {
  if (!isExact(k, n)) return wilson(k, n, 1.959964);
  return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k)];
}

const labels = {
  zh: {
    x: "自动化率（交付物不差于人类的委托所占比例）", xShort: "自动化率（交付物不差于人类的委托所占比例）",
    legDot: "自动化率与 95% 区间（按 240 份委托计）",
    legW: "Wilson 区间", legE: "精确区间（成功只有 2 份）",
    mW: "Wilson ", mE: "精确",
    read: "{name}：论文印的自动化率是 {printed}，相当于 240 份委托中有 {k} 份，95% {method}区间是 {lo} 到 {hi}。七个配置的区间彼此重叠。它们做的是同一批委托，两两比较要逐份配对，而论文没有公开逐份的结果。",
    describe: "Remote Labor Index（2025 年 10 月）七个 agent 配置的自动化率，从 0.8% 到 2.5%，即 240 份委托中有 2 到 6 份交付物被判为不差于人类的；区间为本书计算的 95% 区间，只成功 2 份的两个配置用精确区间，其余用 Wilson 区间。当前选中 {name}，{k}/240。",
  },
  en: {
    x: "Automation rate (deliverable no worse than the human's)", xShort: "Automation rate (no worse than human work)",
    legDot: "Automation rate, 95% interval (240 commissions)",
    legW: "Wilson interval", legE: "Exact interval (only 2 successes)",
    mW: "Wilson", mE: "exact",
    read: "{name}: the paper prints an automation rate of {printed}, which is {k} of 240 commissions, 95% {method} interval {lo} to {hi}. The seven intervals overlap; all configurations did the same commissions, so comparing two of them needs paired per-commission results, which the paper does not publish.",
    describe: "Automation rates of seven agent configurations on the Remote Labor Index (October 2025), from 0.8% to 2.5%, that is 2 to 6 of 240 commissions judged no worse than the human deliverable; 95% intervals computed by the book, exact for the two configurations with 2 successes and Wilson for the rest. Selected: {name}, {k}/240.",
  },
};

const params = {
  a: {
    kind: "choice", label: { en: "Agent", zh: "agent" }, default: "manus", control: "select",
    options: AGENTS.map((a) => ({ value: a.key, label: { en: a.name, zh: a.name } })),
  },
} as const;

type P = { a: A };

function vars(p: P, lang: Lang) {
  const a = AGENTS.find((x) => x.key === p.a)!;
  const [lo, hi] = interval(a.k, N);
  const method = isExact(a.k, N) ? labels[lang].mE : labels[lang].mW;
  return { name: a.name, k: a.k, printed: a.printed, lo: pct(lo, 1), hi: pct(hi, 1), method };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.legDot },
    { kind: "line", color: R.sut, label: L.legW },
    { kind: "dash", color: R.sut, label: L.legE, dash: "3 2" },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 4;
  const lay = rows({ w: W, top, n: AGENTS.length, gutter: 150, noteGutter: 50 });
  const x = linear([0, 0.08], [lay.left, lay.right]);
  const ticks = lay.narrow ? [0, 0.02, 0.04, 0.06, 0.08] : [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08];
  const vline = (px: number) => !lay.narrow
    ? el("line", { x1: px, x2: px, y1: lay.top, y2: lay.bottom, stroke: C.grid, "stroke-width": 1 })
    : AGENTS.map((_, i) => el("line", { x1: px, x2: px, y1: lay.cy(i) - 8, y2: i + 1 < AGENTS.length ? lay.cy(i + 1) - 25 : lay.bottom, stroke: C.grid, "stroke-width": 1 })).join("");
  // The selected row's band first, so the gridlines show through it.
  const sel = AGENTS.findIndex((a) => a.key === p.a);
  out.push(lay.highlight(sel));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.bottom, lay.bottom + 4], ticks, title: W < 345 ? L.xShort : L.x, format: (v) => pct(v) }));
  for (const t of ticks) out.push(vline(x(t)));
  AGENTS.forEach((a, i) => {
    const cy = lay.cy(i);
    const [lo, hi] = interval(a.k, N);
    const dash = isExact(a.k, N) ? "3 2" : undefined;
    out.push(g({ "data-fig-set": `a=${a.key}` },
      el("rect", { x: 4, y: lay.top + i * lay.rowH, width: W - 8, height: lay.rowH, fill: C.paper, "fill-opacity": 0 }),
      lay.label(i, a.name, { note: `${a.k}/${N}`, strong: i === sel }),
      el("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": dash ? "butt" : "round", "stroke-dasharray": dash }),
      el("line", { x1: x(lo), x2: x(lo), y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }),
      el("line", { x1: x(hi), x2: x(hi), y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }),
      el("circle", { cx: x(a.k / N), cy, r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }),
    ));
  });
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, lay.bottom + 4 + (lay.narrow ? 66 : 52));
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c29-rli",
  title: { en: "Remote Labor Index automation rates", zh: "Remote Labor Index 的自动化率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
