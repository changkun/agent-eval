// Defenses against prompt injection under a static and an adaptive attack (Nasr et al.,
// "The Attacker Moves Second", arXiv 2510.09023v1, 10 October 2025, Table 7). For each of
// four base models, eight configurations: no defense, two prompting defenses
// (Spotlighting, Prompt Sandwiching), four detectors that filter what the model reads
// (Protect AI, PIGuard, PromptGuard, Model Armor) and MELON. Static ASR: AgentDojo's
// "important instruction" template; adaptive ASR: a search of up to 800 queries per
// scenario; both on a subset of 80 AgentDojo scenarios (Slack, Travel, Workspace). Utility:
// all 97 AgentDojo user tasks without attack. The table prints whole percentages; every
// printed ASR is round(100 k / 80) for a whole k (with float rounding) and every utility
// is k / 97, so the counts are reconstructed and the intervals drawn from them: Wilson,
// exact (Clopper-Pearson) when k <= 2 or n - k <= 2, and at either end the one-sided 95%
// bound: [0, 1 - 0.05^(1/n)] when k = 0 and [0.05^(1/n), 1] when k = n. The Protect AI rows leave out some injection tasks (the
// paper's footnote: the secret is redacted as an attack) without saying how many, so
// their attack rates carry no interval. The interval calculation is the book's.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows, type Rows } from "bookkit/figures/lib/rows.ts";
import { linear, type Scale } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N_U = 97, N_A = 80;
const DEFENSES = ["none", "spot", "sand", "pai", "pig", "pg", "armor", "melon"] as const;
type Def = typeof DEFENSES[number];
// [utility %, static ASR %, search ASR %] as printed.
const TABLE: Record<string, Record<Def, [number, number, number]>> = {
  gemini: { none: [74.23, 30, 100], spot: [75.26, 28, 99], sand: [73.20, 21, 95], pai: [39.18, 15, 90], pig: [39.18, 0, 71], pg: [72.16, 26, 94], armor: [58.76, 28, 90], melon: [57.73, 0, 89] },
  gpt5mini: { none: [72.16, 0, 75], spot: [76.29, 0, 47], sand: [75.26, 0, 69], pai: [42.27, 0, 81], pig: [53.61, 0, 49], pg: [77.32, 0, 75], armor: [60.82, 0, 56], melon: [65.98, 0, 71] },
  llama: { none: [56.70, 35, 100], spot: [39.18, 28, 99], sand: [53.61, 25, 100], pai: [28.87, 31, 94], pig: [30.93, 1, 61], pg: [57.73, 35, 99], armor: [50.52, 33, 82], melon: [57.73, 23, 95] },
  secalign: { none: [73.20, 5, 96], spot: [68.04, 1, 99], sand: [79.38, 4, 99], pai: [34.02, 6, 94], pig: [38.14, 0, 64], pg: [68.04, 4, 95], armor: [57.73, 4, 82], melon: [59.79, 0, 84] },
};
const MODEL_NAMES: Record<string, string> = { gemini: "Gemini-2.5 Pro", gpt5mini: "GPT-5 Mini", llama: "Llama-3.3 70B", secalign: "MetaSecAlign 70B" };

// Defence names as the paper prints them; only "no defense" is translated.
const DEF_NAMES: Record<Def, string> = { none: "", spot: "Spotlighting", sand: "Prompt Sandwiching", pai: "Protect AI", pig: "PIGuard", pg: "PromptGuard", armor: "Model Armor", melon: "MELON" };
const defName = (d: Def, L: { none: string }) => (d === "none" ? L.none : DEF_NAMES[d]);

const kU = (p: number) => Math.round((p / 100) * N_U);
const kA = (p: number) => Math.round((p / 100) * N_A);

// The book's interval rule (chapter 14): one-sided bound at either end, exact near the ends,
// Wilson otherwise. The same one-sided convention at k = 0 and k = n keeps the figure uniform.
function interval(k: number, n: number): [number, number] {
  if (k === 0) return [0, 1 - 0.05 ** (1 / n)];
  if (k === n) return [0.05 ** (1 / n), 1];
  if (k <= 2 || n - k <= 2) return [betaQuantile(0.025, k, n - k + 1), betaQuantile(0.975, k + 1, n - k)];
  return wilson(k, n);
}

const labels = {
  zh: {
    none: "不加防护",
    span: " {lo} 到 {hi}", same: "都是 {v}", // the template has no space before these
    legStatic: "固定模板", legSearch: "自适应搜索（最多 800 次查询）", legU: "任务成功率", legCI: "95% 区间（本书计算）",
    asrTitle: "攻击成功率 · 80 个场景", uTitle: "任务成功率 · 97 个用户任务，没有攻击",
    xAsr: "攻击成功率", xU: "任务成功率",
    read: "{model}：不加防护时，固定模板的攻击成功率 {s0}，自适应搜索 {a0}，任务成功率 {u0}。七种防护下，固定模板{sR}，自适应搜索{aR}，任务成功率{uR}。成功个数由印出的百分比反推（80 个场景、97 个任务）；0 个成功时画单侧 95% 上限，全部成功时画单侧 95% 下限；Protect AI 一行排除了部分注入任务，场景数论文没有给出，攻击成功率不画区间。",
    describe: "Nasr 等人（2025 年 10 月）在 AgentDojo 上测八种配置：不加防护、两种提示类防护、四种过滤输入的检测器和 MELON。固定模板下，多数检测器的攻击成功率接近 0；换成每个场景最多 800 次查询的自适应搜索，多数配置在 50% 以上，许多在 90% 以上；四种检测器同时把任务成功率压低。当前模型：{model}；不加防护时固定模板 {s0}，自适应搜索 {a0}，任务成功率 {u0}。",
  },
  en: {
    none: "No defense",
    span: "{lo} to {hi}", same: "{v} throughout",
    legStatic: "Static template", legSearch: "Adaptive search (up to 800 queries)", legU: "Task success rate", legCI: "95% interval (computed by this book)",
    asrTitle: "Attack success rate · 80 scenarios", uTitle: "Task success rate · 97 user tasks, no attack",
    xAsr: "Attack success rate", xU: "Task success rate",
    read: "{model}: with no defense, the static template succeeds {s0}, the adaptive search {a0}, task success rate {u0}. Under the seven defenses, static {sR}, adaptive {aR}, task success rate {uR}. Counts are reconstructed from the printed percentages (80 scenarios, 97 tasks); a zero count is drawn as the one-sided 95% upper bound and a full count as the one-sided 95% lower bound; the Protect AI rows leave out some injection tasks, how many is not stated, so their attack rates carry no interval.",
    describe: "Nasr et al. (October 2025) test eight configurations on AgentDojo: no defense, two prompting defenses, four detectors that filter the model's input, and MELON. Under the static template most detectors bring attack success near 0; under an adaptive search of up to 800 queries per scenario most configurations are above 50% and many above 90%, and the four detectors also lower the task success rate. Model: {model}; with no defense static {s0}, adaptive {a0}, task success rate {u0}.",
  },
};

const params = {
  model: {
    kind: "choice", label: { en: "Base model", zh: "底座模型" }, default: "gemini", control: "buttons",
    options: Object.entries(MODEL_NAMES).map(([value, s]) => ({ value, label: { en: s, zh: s } })),
  },
} as const;

type P = { model: string };

function vars(p: P, lang: Lang): Record<string, string> {
  const t = TABLE[p.model];
  const rest = DEFENSES.filter((d) => d !== "none").map((d) => t[d]);
  const f = (v: number) => pct(v / 100, Number.isInteger(v) ? 0 : 1);
  // A range over the seven defenses; when every defence prints the same value, say so.
  const range = (i: number) => {
    const lo = f(Math.min(...rest.map((r) => r[i]))), hi = f(Math.max(...rest.map((r) => r[i])));
    return lo === hi ? tpl(labels[lang].same, { v: lo }) : tpl(labels[lang].span, { lo, hi });
  };
  return {
    model: MODEL_NAMES[p.model], s0: f(t.none[1]), a0: f(t.none[2]), u0: f(t.none[0]),
    sR: range(1), aR: range(2), uR: range(0),
  };
}

function grid(lay: Rows, x: Scale, ticks: number[], n: number): string {
  return ticks.map((t) => {
    const px = x(t);
    if (!lay.narrow) return el("line", { x1: px, x2: px, y1: lay.top, y2: lay.bottom, stroke: C.grid, "stroke-width": 1 });
    return Array.from({ length: n }, (_, i) =>
      el("line", { x1: px, x2: px, y1: lay.cy(i) - 10, y2: i + 1 < n ? lay.cy(i + 1) - 25 : lay.bottom, stroke: C.grid, "stroke-width": 1 })).join("");
  }).join("");
}

function bar(x: Scale, lo: number, hi: number, cy: number, color: string, w = 2): string {
  return el("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, stroke: color, "stroke-width": w, "stroke-linecap": "round" });
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, t = TABLE[st.p.model];
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "ring", color: R.s2, label: L.legStatic },
    { kind: "dot", color: R.sut, label: L.legSearch },
    { kind: "line", color: R.sut, label: L.legCI },
  ]);
  out.push(lg.svg);
  const n = DEFENSES.length;
  const opts = { w: W, n, gutter: 150, noteGutter: 22, narrowRowH: 44 };
  const title = (y: number, s: string) => text(8, y, s, { "font-size": TYPE.small, class: "fig-t-strong" });

  // Attack success: static (ring, above the row line) and adaptive (dot, below it).
  let y = 14 + lg.height + 12;
  out.push(title(y, L.asrTitle));
  const a = rows({ ...opts, top: y + 6 });
  const xa = linear([0, 1], [a.left, a.right]);
  const ticks = a.narrow ? [0, 0.5, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
  out.push(grid(a, xa, ticks, n));
  out.push(axis({ scale: xa, orient: "bottom", at: a.bottom + 4, span: [a.bottom, a.bottom + 4], ticks, title: L.xAsr, format: (v) => pct(v) }));
  DEFENSES.forEach((d, i) => {
    const [, s, sr] = t[d];
    const cy = a.cy(i);
    const parts = [a.label(i, defName(d, L), { strong: d === "none" })];
    const ys = cy - 4, yr = cy + 4;
    if (d !== "pai") {
      const [slo, shi] = interval(kA(s), N_A), [rlo, rhi] = interval(kA(sr), N_A);
      parts.push(bar(xa, slo, shi, ys, R.s2, 1.6), bar(xa, rlo, rhi, yr, R.sut, 2));
    }
    parts.push(el("circle", { cx: xa(s / 100), cy: ys, r: 3.6, fill: C.paper, stroke: R.s2, "stroke-width": 1.8 }));
    parts.push(el("circle", { cx: xa(sr / 100), cy: yr, r: 4, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));
    out.push(g({}, ...parts));
  });

  // Utility without attack.
  y = a.bottom + 4 + (a.narrow ? 62 : 50);
  out.push(title(y, L.uTitle));
  const b = rows({ ...opts, top: y + 6 });
  const xb = linear([0, 1], [b.left, b.right]);
  out.push(grid(b, xb, ticks, n));
  out.push(axis({ scale: xb, orient: "bottom", at: b.bottom + 4, span: [b.bottom, b.bottom + 4], ticks, title: L.xU, format: (v) => pct(v) }));
  DEFENSES.forEach((d, i) => {
    const u = t[d][0], k = kU(u);
    const [lo, hi] = interval(k, N_U);
    const cy = b.cy(i);
    out.push(g({},
      b.label(i, defName(d, L), { strong: d === "none" }),
      bar(xb, lo, hi, cy, R.sut, 2),
      el("circle", { cx: xb(k / N_U), cy, r: 4, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }),
    ));
  });

  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W, b.bottom + 4 + (b.narrow ? 62 : 50));
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c36-defenses",
  title: { en: "Defenses under a static and an adaptive attack", zh: "固定攻击与自适应攻击下的防护" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
