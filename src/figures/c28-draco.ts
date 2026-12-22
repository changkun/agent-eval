// What a deep-research score depends on, from DRACO's published tables (real data:
// Zhong et al., "DRACO: a Cross-Domain Benchmark for Deep Research Accuracy,
// Completeness, and Objectivity", arXiv:2602.11685v1, 12 February 2026). Seven systems
// each wrote one report for each of 100 tasks; a judge model marked every rubric
// criterion as met or unmet, and the normalized score is the weighted share met.
//
// View "judges" (Table 15): the same reports scored by three judges, Gemini-3-Pro (the
// paper's main judge), GPT-5.2 and Sonnet-4.5. Only the judge changes, so this is the
// one comparison in the paper where everything else is held fixed. The whisker on the
// Gemini-3-Pro mark is ±1 SD over five reruns of that judge on the same reports (Table 8);
// the paper gives no rerun SD for the other two judges, and no interval for task sampling.
//
// View "domains" (Table 11 with the domain sizes counted in the published dataset): the
// main judge fixed, each dot one domain's mean score, its area growing with the number
// of tasks in the domain (6 to 20); the bar is the system's overall score with its ±1 SD
// over judge reruns. Across rows the systems differ in model, harness or tools, which the
// benchmark does not hold fixed; within a row the domains differ in their tasks.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

interface Sys { zh: string; en: string; judges: [number, number, number]; sd: number; domains: number[] }
// Judges: Gemini-3-Pro, GPT-5.2, Sonnet-4.5 (Table 15). sd: Table 8. domains: Table 11 in
// the order of DOMAINS.
const SYSTEMS: Sys[] = [
  { zh: "Perplexity（Opus 4.6）", en: "Perplexity (Opus 4.6)", judges: [70.5, 50.4, 75.5], sd: 0.3, domains: [71.0, 64.7, 82.8, 63.1, 66.3, 62.4, 90.2, 80.5, 58.1, 63.8] },
  { zh: "Perplexity（Opus 4.5）", en: "Perplexity (Opus 4.5)", judges: [67.2, 43.3, 70.3], sd: 0.3, domains: [56.3, 63.1, 80.2, 66.6, 70.8, 60.3, 86.0, 73.6, 68.4, 68.5] },
  { zh: "Gemini Deep Research", en: "Gemini Deep Research", judges: [59.0, 37.8, 61.4], sd: 0.4, domains: [49.4, 53.8, 72.7, 56.8, 59.6, 50.8, 83.5, 58.8, 62.8, 61.9] },
  { zh: "OpenAI（o3）", en: "OpenAI (o3)", judges: [52.1, 31.7, 49.4], sd: 0.2, domains: [42.1, 44.7, 73.5, 46.3, 51.5, 51.9, 66.7, 65.0, 54.5, 49.4] },
  { zh: "OpenAI（o4-mini）", en: "OpenAI (o4-mini)", judges: [41.9, 25.3, 41.7], sd: 0.4, domains: [41.1, 36.3, 54.1, 40.8, 44.1, 36.5, 62.3, 44.2, 35.1, 31.6] },
  { zh: "Claude Opus 4.6（搜索与代码工具）", en: "Claude Opus 4.6 (search, code tools)", judges: [59.8, 42.7, 70.1], sd: 0.3, domains: [48.5, 51.9, 72.0, 53.2, 67.0, 54.3, 88.6, 72.5, 66.2, 55.2] },
  { zh: "Claude Opus 4.5（搜索与代码工具）", en: "Claude Opus 4.5 (search, code tools)", judges: [46.7, 31.9, 58.7], sd: 0.3, domains: [37.1, 38.1, 56.3, 41.1, 52.2, 35.0, 75.0, 65.9, 57.4, 45.0] },
];
// Domains and their task counts in the published dataset (perplexity-ai/draco, test.jsonl).
const DOMAINS: Array<{ zh: string; en: string; n: number }> = [
  { zh: "金融", en: "Finance", n: 20 }, { zh: "购物", en: "Shopping", n: 16 }, { zh: "学术", en: "Academic", n: 12 },
  { zh: "技术", en: "Technology", n: 10 }, { zh: "常识", en: "General Knowledge", n: 9 }, { zh: "用户体验设计", en: "UX Design", n: 9 },
  { zh: "法律", en: "Law", n: 6 }, { zh: "医学", en: "Medicine", n: 6 }, { zh: "大海捞针", en: "Needle in a Haystack", n: 6 },
  { zh: "个人助理", en: "Personalized Assistant", n: 6 },
];
const JUDGE_COLOR = [R.s1, R.s2, R.s3];

const labels = {
  zh: {
    headJudges: "DRACO（2026 年 2 月）：同一批报告，换三个评审模型打分。每个系统 100 个任务各写一份报告",
    headDomains: "DRACO（2026 年 2 月）：评审模型固定为 Gemini-3-Pro，每个点是一个领域的平均分",
    j0: "Gemini-3-Pro（论文的主评审模型）", j1: "GPT-5.2", j2: "Sonnet-4.5",
    sd: "Gemini-3-Pro 重评 5 次的 ±1 标准差",
    dom: "一个领域，面积随任务数（6 到 20 个）增大", overall: "全部 100 个任务，±1 标准差（重评 5 次）",
    axis: "归一化得分",
    readJudges: "报告不变，只换评审模型：GPT-5.2 给每个系统的分都最低；Sonnet-4.5 给两个 Claude Opus 系统的分高出最多；o3 与 Claude Opus 4.5 的先后，Gemini-3-Pro 与 Sonnet-4.5 判得相反。误差线只来自同一个评审模型的重评，不含任务抽样的误差。",
    readDomains: "评审模型不变，一个系统在各领域的平均分相差 {spreadLo} 到 {spreadHi} 分；法律、学术领域对多数系统得分高。有 4 个领域 Perplexity（Opus 4.5）高过 Perplexity（Opus 4.6），这 4 个领域各只有 6 到 10 个任务。行与行在模型、harness 或工具上有别；论文没有给各领域的区间。",
    describeJudges: "DRACO 的数据（2026 年 2 月）：七个系统的同一批报告由三个评审模型打分。GPT-5.2 的分数普遍最低，比 Gemini-3-Pro 低 {lo} 到 {hi} 分；Sonnet-4.5 给两份 Claude Opus 报告的分比 Gemini-3-Pro 高 10 到 12 分；o3 与 Claude Opus 4.5 的先后，Gemini-3-Pro 与 Sonnet-4.5 判得相反，GPT-5.2 给两者的分几乎相同。",
    describeDomains: "DRACO 的数据（2026 年 2 月）：评审模型固定为 Gemini-3-Pro 时，七个系统在 10 个领域各自的平均分。一个系统在各领域之间相差 {spreadLo} 到 {spreadHi} 分；领域只有 6 到 20 个任务，论文没有给各领域的区间。",
  },
  en: {
    headJudges: "DRACO (February 2026): the same reports graded by three judge models. Each system wrote one report for each of 100 tasks",
    headDomains: "DRACO (February 2026): judge model fixed to Gemini-3-Pro; each dot is one domain's mean score",
    j0: "Gemini-3-Pro (the paper's main judge model)", j1: "GPT-5.2", j2: "Sonnet-4.5",
    sd: "±1 standard deviation over 5 regrades by Gemini-3-Pro",
    dom: "one domain; area grows with its number of tasks (6 to 20)", overall: "all 100 tasks, ±1 standard deviation (5 regrades)",
    axis: "Normalized score",
    readJudges: "The reports are the same and only the judge model changes: GPT-5.2 gives every system its lowest score; Sonnet-4.5 scores the two Claude Opus systems higher by the most; Gemini-3-Pro and Sonnet-4.5 put o3 and Claude Opus 4.5 in opposite orders. The error bars come only from regrades by one judge model and do not include the error of task sampling.",
    readDomains: "With the judge model fixed, the mean scores of one system differ between domains by {spreadLo} to {spreadHi} points; most systems score high in Law and Academic. In 4 domains Perplexity (Opus 4.5) is above Perplexity (Opus 4.6); each of these 4 has only 6 to 10 tasks. The rows differ in model, harness, or tools; the paper gives no intervals for the domains.",
    describeJudges: "DRACO's data (February 2026): the same reports of seven systems graded by three judge models. GPT-5.2 gives the lowest scores, {lo} to {hi} points below Gemini-3-Pro; Sonnet-4.5 scores the two Claude Opus systems 10 to 12 points above Gemini-3-Pro; Gemini-3-Pro and Sonnet-4.5 put o3 and Claude Opus 4.5 in opposite orders, and GPT-5.2 scores them almost the same.",
    describeDomains: "DRACO's data (February 2026): with the judge model fixed to Gemini-3-Pro, the mean score of each of seven systems in each of 10 domains. The mean scores of one system differ between domains by {spreadLo} to {spreadHi} points; a domain has only 6 to 20 tasks, and the paper gives no per-domain intervals.",
  },
};

const params = {
  view: {
    kind: "choice" as const, label: { en: "Show", zh: "看什么" },
    options: [{ value: "judges", label: { en: "three judge models", zh: "换评审模型" } }, { value: "domains", label: { en: "by domain", zh: "按领域" } }],
    default: "judges", control: "buttons" as const,
  },
};
type P = { view: string };

function vars() {
  const gaps = SYSTEMS.map((s) => s.judges[0] - s.judges[1]);
  const spreads = SYSTEMS.map((s) => Math.max(...s.domains) - Math.min(...s.domains));
  return {
    lo: Math.min(...gaps).toFixed(1), hi: Math.max(...gaps).toFixed(1),
    spreadLo: Math.min(...spreads).toFixed(1), spreadHi: Math.max(...spreads).toFixed(1),
  };
}

// A marker for judge j at (x, y): circle, square, diamond.
function marker(j: number, x: number, y: number, r = 4.6): string {
  const a = { fill: JUDGE_COLOR[j], stroke: C.paper, "stroke-width": 1.3 };
  if (j === 0) return el("circle", { cx: x, cy: y, r, ...a });
  if (j === 1) return el("rect", { x: x - r * 0.88, y: y - r * 0.88, width: r * 1.76, height: r * 1.76, ...a });
  const d = r * 1.25;
  return el("path", { d: `M${x},${y - d}L${x + d},${y}L${x},${y + d}L${x - d},${y}Z`, ...a });
}

// A legend of free-form swatches, wrapped to the width.
function keyRow(items: Array<{ sw: (x: number, y: number) => string; label: string }>, W: number, y0: number): { svg: string; end: number } {
  const out: string[] = [];
  let x = 0, y = y0;
  for (const it of items) {
    const w = 22 + measure(it.label, TYPE.small) + 18;
    if (x > 0 && x + w > W) { x = 0; y += 18; }
    out.push(it.sw(x + 8, y - 4), text(x + 22, y, it.label, { "font-size": TYPE.small, class: "fig-t-muted" }));
    x += w;
  }
  return { svg: g({}, ...out), end: y + 6 };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, view = st.p.view;
  const out: string[] = [];
  const head = readoutNum(view === "judges" ? L.headJudges : L.headDomains, W, 12);
  out.push(head.svg);
  const key = view === "judges"
    ? keyRow([
      { sw: (x, y) => marker(0, x, y), label: L.j0 },
      { sw: (x, y) => marker(1, x, y), label: L.j1 },
      { sw: (x, y) => marker(2, x, y), label: L.j2 },
      { sw: (x, y) => el("line", { x1: x - 7, x2: x + 7, y1: y, y2: y, stroke: R.s1, "stroke-width": 2 }) + el("line", { x1: x - 7, x2: x - 7, y1: y - 4, y2: y + 4, stroke: R.s1, "stroke-width": 1.5 }) + el("line", { x1: x + 7, x2: x + 7, y1: y - 4, y2: y + 4, stroke: R.s1, "stroke-width": 1.5 }), label: L.sd },
    ], W, head.end + 12)
    : keyRow([
      { sw: (x, y) => el("circle", { cx: x, cy: y, r: 4.5, fill: C.ink3, "fill-opacity": 0.45 }), label: L.dom },
      { sw: (x, y) => el("line", { x1: x, x2: x, y1: y - 7, y2: y + 7, stroke: R.s1, "stroke-width": 3 }), label: L.overall },
    ], W, head.end + 12);
  out.push(key.svg);

  const lay = rows({ w: W, top: key.end + 10, n: SYSTEMS.length, gutter: 236, noteGutter: 16, rowH: 32, narrowRowH: 44 });
  const x = linear([20, 95], [lay.left, lay.right]);
  const ticks = [20, 30, 40, 50, 60, 70, 80, 90];
  if (!lay.narrow) for (const t of ticks) out.push(el("line", { x1: x(t), x2: x(t), y1: lay.top, y2: lay.bottom, stroke: C.grid, "stroke-width": 1 }));
  SYSTEMS.forEach((s, i) => {
    const cy = lay.cy(i);
    // On a phone the row's name stands above its marks, so the grid runs only beside the marks.
    if (lay.narrow) for (const t of [20, 40, 60, 80]) out.push(el("line", { x1: x(t), x2: x(t), y1: cy - 9, y2: cy + 9, stroke: C.grid, "stroke-width": 1 }));
    out.push(lay.label(i, lang === "zh" ? s.zh : s.en, { strong: true }));
    if (view === "judges") {
      const lo = Math.min(...s.judges), hi = Math.max(...s.judges);
      out.push(el("line", { x1: x(lo), x2: x(hi), y1: cy, y2: cy, stroke: C.ink3, "stroke-width": 1.4 }));
      const m = s.judges[0];
      // A marker that would sit under another (o4-mini: 41.9 and 41.7) moves just below the
      // line; the SD whisker then goes above, clear of the row name on a phone (baseline cy - 13).
      const hidden = [1, 2].filter((j) => Math.abs(x(s.judges[j]) - x(m)) < 9);
      const wy = lay.narrow && !hidden.length ? cy + 8 : cy - 8;
      out.push(el("line", { x1: x(m - s.sd), x2: x(m + s.sd), y1: wy, y2: wy, stroke: R.s1, "stroke-width": 1.6 }));
      [1, 2, 0].forEach((j) => out.push(marker(j, x(s.judges[j]), hidden.includes(j) ? cy + 11 : cy)));
    } else {
      // Biggest domains first, so the small ones stay visible on top.
      const order = DOMAINS.map((d, k) => k).sort((a, b) => DOMAINS[b].n - DOMAINS[a].n);
      for (const k of order) out.push(el("circle", { cx: x(s.domains[k]), cy, r: 1.6 * Math.sqrt(DOMAINS[k].n), fill: C.ink3, "fill-opacity": 0.38, stroke: C.ink3, "stroke-opacity": 0.7, "stroke-width": 0.8 }));
      const m = s.judges[0];
      // On a phone the row's name sits just above (baseline cy - 13), so the bar keeps clear of it
      // and its SD whisker goes to the bottom end.
      const [b0, b1, wy] = lay.narrow ? [cy - 7, cy + 10, cy + 10] : [cy - 10, cy + 10, cy - 12];
      out.push(el("line", { x1: x(m), x2: x(m), y1: b0, y2: b1, stroke: R.s1, "stroke-width": 3 }));
      out.push(el("line", { x1: x(m - s.sd), x2: x(m + s.sd), y1: wy, y2: wy, stroke: R.s1, "stroke-width": 1.6 }));
    }
  });
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom], grid: false, ticks: lay.narrow ? [20, 40, 60, 80] : ticks, format: (v) => `${v}%`, title: L.axis }));
  const ro = readoutNum(tpl(view === "judges" ? L.readJudges : L.readDomains, vars()), W, lay.bottom + 60);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  return tpl(st.p.view === "judges" ? L.describeJudges : L.describeDomains, vars());
}

export default defineFigure({
  name: "c28-draco",
  title: { en: "A deep research score depends on the judge model", zh: "深度研究的得分取决于评审模型" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
