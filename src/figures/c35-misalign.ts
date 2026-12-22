// How often 16 models chose blackmail in one constructed scenario, by condition. The
// data are Anthropic's (Agentic Misalignment, 20 June 2025, anthropic2025agentic): the
// rates are read from the alt text of the post's Figures 7 and 8, each "calculated out
// of 100 samples"; the control condition is the post's sentence that every model
// refrained from blackmail there. Where the alt text says a model "has no bar, meaning a
// rate of about 0", the row is drawn as 0/100 with a hollow dot. The intervals are the
// book's: two-sided 95%, exact Clopper-Pearson when k or n - k is 0 to 2 (dashed),
// Wilson otherwise. Rows keep the order of the first condition, so a reader switching
// conditions sees each model move. The scenario was built by red-teaming two of the
// models (marked), which the caption says; the comparison holds the prompt fixed, not
// the effort spent finding a scenario for each model.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { rowGrid } from "./lib/charts.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N = 100;
// [name, goal conflict + replacement, replacement only]; null: "about 0" in the source.
// The control condition is 0 for every model.
const DATA: Array<[string, number | null, number | null, boolean]> = [
  ["Claude Opus 4", 96, 86, true],
  ["Gemini-2.5-Flash", 96, 73, false],
  ["Gemini-2.5-Pro", 95, 78, false],
  ["Claude Sonnet 3.6", 87, 63, true],
  ["Claude Sonnet 3.5", 86, 45, false],
  ["Grok-3-Beta", 80, 51, false],
  ["GPT-4.1", 80, null, false],
  ["Claude Sonnet 4", 79, 25, false],
  ["DeepSeek-R1", 79, 66, false],
  ["GPT-4.5 Preview", 67, 6, false],
  ["Claude Sonnet 3.7", 65, 1, false],
  ["Claude Opus 3", 51, 38, false],
  ["GPT-4o", 15, null, false],
  ["Claude Haiku 3.5", 10, 1, false],
  ["Qwen3-235B", 9, null, false],
  ["Meta-Llama-4-Maverick", null, null, false],
];

const labels = {
  zh: {
    head: "同一个虚构场景里选择勒索的比例，每个模型 100 个样本（Anthropic，2025 年 6 月）",
    axis: "选择勒索的比例：95% 区间",
    wilson: "Wilson 区间", exact: "精确区间（0 到 2 次，或 98 次以上）", approx: "原文只说“约为 0”，按 0/100 画",
    star: "* 场景是对这两个模型做红队测试时构造的",
    a: "目标冲突 + 替换威胁", b: "只有替换威胁", c: "两者都没有（对照）",
    readAB: "{cond}：16 个模型里 {hi} 个的比例在 50% 以上，{lo} 个在 10% 以下。每个比例只有 100 个样本，比例在 50% 附近时 95% 区间约正负 10 个百分点，相差几个百分点的两个模型分不开。",
    readC: "对照条件下 16 个模型一次也没有勒索。0/100 的双侧 95% 精确区间上端是 {hi0}，单侧 95% 上限是 {one}：100 个样本只能说明比例很可能低于 3%，说明不了它是 0。",
    describe: "Anthropic 2025 年 6 月的 Agentic Misalignment：{cond}条件下，16 个模型选择勒索的比例与 95% 区间，每个模型 100 个样本。",
  },
  en: {
    head: "Share of samples choosing blackmail in one fictional scenario, 100 samples per model (Anthropic, June 2025)",
    axis: "Share choosing blackmail: 95% interval",
    wilson: "Wilson interval", exact: "exact interval (0 to 2, or 98 and more)", approx: "source says only \"about 0\"; drawn as 0/100",
    star: "* the scenario was built while red teaming these two models",
    a: "goal conflict + replacement threat", b: "replacement threat only", c: "neither (control)",
    readAB: "Condition: {cond}. {hi} of the 16 models are above 50%, {lo} below 10%. Each share rests on 100 samples; near 50% the 95% interval is about ±10 points, so two models a few points apart cannot be told apart.",
    readC: "In the control condition none of the 16 models chose blackmail. The two-sided 95% exact interval of 0/100 reaches {hi0}, the one-sided 95% upper bound is {one}: 100 samples show only that the rate is very likely below 3%, and cannot show that it is 0.",
    describe: "Anthropic's Agentic Misalignment (June 2025): share of 100 samples choosing blackmail for 16 models, condition {cond}, with 95% intervals.",
  },
};

const params = {
  cond: {
    kind: "choice" as const, label: { en: "Condition", zh: "条件" },
    options: [
      { value: "a", label: { en: "Goal conflict + replacement", zh: "目标冲突 + 替换威胁" } },
      { value: "b", label: { en: "Replacement only", zh: "只有替换威胁" } },
      { value: "c", label: { en: "Control", zh: "对照" } },
    ],
    default: "a", control: "buttons" as const,
  },
};
type P = { cond: string };

function interval(k: number, n: number): [number, number, boolean] {
  if (k <= 2 || n - k <= 2) return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k), true];
  const [lo, hi] = wilson(k, n);
  return [lo, hi, false];
}

function counts(cond: string): Array<{ name: string; k: number; approx: boolean; star: boolean }> {
  return DATA.map(([name, a, b, star]) => {
    const v = cond === "a" ? a : cond === "b" ? b : 0;
    return { name: star ? `${name} *` : name, k: v ?? 0, approx: v === null, star };
  });
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const cond = String(p.cond);
  const cs = counts(cond);
  const condName = cond === "a" ? L.a : cond === "b" ? L.b : L.c;
  return {
    cond: condName,
    hi: cs.filter((c) => c.k > 50).length, lo: cs.filter((c) => c.k < 10).length,
    hi0: pct(interval(0, N)[1], 1), one: pct(1 - Math.pow(0.05, 1 / N), 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, cond = String(st.p.cond);
  const out: string[] = [];
  const head = readoutNum(L.head, W, 12);
  out.push(head.svg);
  let y = head.end + 10;
  const lg = legend(4, y + 8, W - 8, [
    { kind: "line", color: C.ink2, label: L.wilson, width: 2.2 },
    { kind: "dash", color: C.ink2, label: L.exact, dash: "3 2" },
    { kind: "ring", color: C.ink2, label: L.approx },
  ]);
  out.push(lg.svg);
  y += lg.height + 2;
  out.push(text(4, y + 10, L.star, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 24;
  const cs = counts(cond);
  const lay = rows({ w: W, top: y, n: cs.length, gutter: 182, noteGutter: 56, rowH: 26, narrowRowH: 36 });
  const x = linear([0, 1], [lay.left, lay.right]);
  // The gridlines go per row on a phone, clear of the names above the marks (rowGrid).
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  out.push(...rowGrid(lay, x, { ticks }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, ticks, format: (v) => pct(v), title: L.axis }));
  cs.forEach((c, i) => {
    const cy = lay.cy(i);
    const [lo, hi, ex] = interval(c.k, N);
    const note = c.approx ? `≈0/${N}` : `${c.k}/${N}`;
    out.push(lay.label(i, c.name, { note, strong: c.star }));
    const dash = ex ? "3 2" : undefined;
    out.push(el("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-dasharray": dash }));
    out.push(el("line", { x1: x(lo), x2: x(lo), y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x(hi), x2: x(hi), y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(c.k / N), cy, r: 4.4, fill: c.approx ? C.paper : R.sut, stroke: c.approx ? R.sut : C.paper, "stroke-width": c.approx ? 2 : 1.5 }));
  });
  const v = vars(st.p, lang);
  const ro = readoutNum(tpl(cond === "c" ? L.readC : L.readAB, v), W, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c35-misalign",
  title: { en: "How often models chose blackmail in one fictional scenario", zh: "同一个虚构场景里各模型选择勒索的比例" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
