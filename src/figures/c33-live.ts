// The same agent and model on two benchmarks and on two groups of repositories: numbers
// reported by Zhang et al. for SWE-bench-Live (arXiv 2505.23419, version 2).
// OpenHands with Claude 3.7 Sonnet resolved 43.20% of the 500 SWE-bench Verified tasks
// when the authors reran it under their own setup, and 19.25% of the 1,319 SWE-bench-Live
// tasks (issues created from January 2024 to April 2025). Within SWE-bench-Live, the 216
// tasks from the eight repositories SWE-bench already used were resolved at 22.96%, the
// 1,103 tasks from other repositories at 18.89%; the authors note that the other
// repositories are smaller. Neither comparison is a split at the model's training cutoff:
// Anthropic's documentation of May 2025 gives public data through November 2024 for this
// model, so most Live issues predate it. The paper gives rates without intervals. The
// intervals here are computed from the reported rates and task counts: Wilson for each
// rate, Newcombe for each difference of two independent groups (chapter 17). The two
// subset rates times their counts are not whole numbers; the paper does not explain this.
// The top panel shows the four rates, the bottom the two differences. Each comparison
// holds the agent and the model fixed and nothing else: the first also changes the
// source, the selection and the difficulty of the tasks, the second the size of the
// repositories. At narrow width each row's name sits above its marks, and the gridlines
// and the zero line are drawn only in the marks' band, so no line crosses a name or a
// number.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { readout, rows } from "bookkit/figures/lib/rows.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { forest, type IntervalRow } from "./lib/charts.ts";
import { wilsonP, Z95 } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

// [reported rate, tasks]
const VER: [number, number] = [0.432, 500];
const LIVE: [number, number] = [0.1925, 1319];
const FAM: [number, number] = [0.2296, 216];
const OTHER: [number, number] = [0.1889, 1103];

export function newcombe(a: [number, number], b: [number, number]): [number, number, number] {
  const [l1, u1] = wilsonP(a[0], a[1], Z95), [l2, u2] = wilsonP(b[0], b[1], Z95);
  const d = a[0] - b[0];
  return [d, d - Math.hypot(a[0] - l1, u2 - b[0]), d + Math.hypot(u1 - a[0], b[0] - l2)];
}

const labels = {
  zh: {
    rates: "OpenHands 加 Claude 3.7 Sonnet 的成功率",
    diffs: "两组之差（百分点）",
    ver: "SWE-bench Verified", live: "SWE-bench-Live",
    fam: "Live：SWE-bench 用过的仓库", other: "Live：其他仓库",
    dBench: "Verified 减 Live", dRepo: "用过的仓库减其他仓库",
    x1: "成功率（点为报告值，线为 95% 区间）", x2: "差（百分点，线为 95% 区间）",
    read: "同一个 agent 与模型，在 Verified 上比在 SWE-bench-Live 上高 {d1} 个百分点（{d1lo} 到 {d1hi}），两个任务集的来源、筛选和难度也不同，Live 的任务也大多早于这个模型的训练截止，这个差不能都算作记忆。Live 内部，来自 SWE-bench 用过的 8 个仓库的任务高 {d2} 个百分点（{d2lo} 到 {d2hi}），这些仓库还更大；方向与记忆一致，但 216 个任务的区间含 0。区间由论文报告的百分比和任务数算出。",
    describe: "Zhang 等人报告，OpenHands 加 Claude 3.7 Sonnet 在 SWE-bench Verified 的 500 个任务上成功率 43.20%，在 SWE-bench-Live 的 1,319 个任务上 19.25%，差 {d1} 个百分点，95% 区间 {d1lo} 到 {d1hi}。Live 内部，来自 SWE-bench 用过的 8 个仓库的 216 个任务成功率 22.96%，其他仓库的 1,103 个任务 18.89%，差 {d2} 个百分点，95% 区间 {d2lo} 到 {d2hi}。区间由报告的百分比与任务数算出：各比例为 Wilson 区间，差为 Newcombe 区间。",
  },
  en: {
    rates: "Success rate, OpenHands with Claude 3.7 Sonnet",
    diffs: "Difference between groups (points)",
    ver: "SWE-bench Verified", live: "SWE-bench-Live",
    fam: "Live: repos SWE-bench used", other: "Live: other repos",
    dBench: "Verified minus Live", dRepo: "Used repos minus others",
    x1: "Success rate (dot: reported; line: 95% interval)", x2: "Difference (points; line: 95% interval)",
    read: "The same agent and model succeed {d1} points more often on Verified than on SWE-bench-Live ({d1lo} to {d1hi}); the two task sets also differ in source, selection, and difficulty, and most Live tasks are earlier than the model's training cutoff, so the difference cannot all be counted as memory. Within Live, tasks from the eight repositories SWE-bench used are {d2} points higher ({d2lo} to {d2hi}), and those repositories are also larger; the direction agrees with memory, but with 216 tasks the interval includes 0. Intervals are computed from the paper's reported rates and task counts.",
    describe: "Zhang et al. report that OpenHands with Claude 3.7 Sonnet resolved 43.20% of the 500 SWE-bench Verified tasks and 19.25% of the 1,319 SWE-bench-Live tasks, {d1} points apart, 95% interval {d1lo} to {d1hi}. Within Live, the 216 tasks from the eight repositories SWE-bench used were resolved at 22.96% and the 1,103 tasks from other repositories at 18.89%, {d2} points apart, 95% interval {d2lo} to {d2hi}. Intervals are computed from the reported rates and task counts: Wilson for each rate, Newcombe for each difference.",
  },
};

type P = Record<string, never>;

function vars() {
  const a = newcombe(VER, LIVE), b = newcombe(FAM, OTHER);
  const f = (v: number) => fixed(v * 100, 1);
  return { d1: f(a[0]), d1lo: f(a[1]), d1hi: f(a[2]), d2: f(b[0]), d2lo: f(b[1]), d2hi: f(b[2]) };
}

interface BandOpts { w: number; top: number; domain: [number, number]; xTitle: string; format(v: number): string; ref?: number }

// The narrow layout of lib/charts.ts forest, with one change: each row's name line
// sits above its marks, and the gridlines and the reference line are drawn only in
// the marks' band, so no line passes through a name or a number.
function bands(items: IntervalRow[], o: BandOpts): { svg: string; end: number } {
  const lay = rows({ w: o.w, top: o.top, n: items.length });
  const x = linear(o.domain, [lay.left, lay.right]);
  const ticks = x.ticks(4);
  const out: string[] = [];
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, title: o.xTitle, count: 4, format: o.format, grid: false }));
  items.forEach((it, i) => {
    const cy = lay.cy(i), color = it.color ?? R.sut;
    if (it.strong) out.push(lay.highlight(i));
    const y1 = cy - 9, y2 = i === items.length - 1 ? lay.bottom + 4 : o.top + (i + 1) * lay.rowH;
    for (const v of ticks) out.push(el("line", { x1: x(v), x2: x(v), y1, y2, stroke: C.grid, "stroke-width": 1 }));
    if (o.ref !== undefined) out.push(el("line", { x1: x(o.ref), x2: x(o.ref), y1, y2, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    out.push(lay.label(i, it.label, { note: it.note, strong: it.strong }));
    const x1 = x(Math.max(o.domain[0], it.lo)), x2 = x(Math.min(o.domain[1], it.hi));
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(it.est), cy, r: 4.6, fill: it.hollow ? C.paper : color, stroke: it.hollow ? color : C.paper, "stroke-width": it.hollow ? 2 : 1.5 }));
  });
  return { svg: g({}, ...out), end: lay.bottom + 4 + 40 };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const narrow = W < 480;
  const gutter = lang === "zh" ? 196 : 190;
  const out: string[] = [];
  const row = (label: string, [p, n]: [number, number], hollow: boolean): IntervalRow => {
    const [lo, hi] = wilsonP(p, n, Z95);
    return { label, est: p, lo, hi, hollow, color: R.sut, note: `n = ${n.toLocaleString("en-US")}` };
  };
  const chart = (items: IntervalRow[], top: number, domain: [number, number], xTitle: string, format: (v: number) => string, ref?: number) =>
    narrow ? bands(items, { w: W, top, domain, xTitle, format, ref })
      : forest(items, { w: W, top, domain, xTitle, format, gutter, noteGutter: 78, ref: ref === undefined ? undefined : { at: ref } });
  out.push(text(8, 14, L.rates, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const f1 = chart([
    row(L.ver, VER, false), row(L.live, LIVE, true),
    row(L.fam, FAM, false), row(L.other, OTHER, true),
  ], 24, [0, 0.6], L.x1, (v) => pct(v));
  out.push(f1.svg);
  const top2 = f1.end + 26;
  out.push(text(8, top2 - 10, L.diffs, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const a = newcombe(VER, LIVE), b = newcombe(FAM, OTHER);
  const f2 = chart([
    { label: L.dBench, est: a[0] * 100, lo: a[1] * 100, hi: a[2] * 100, color: R.sut, note: fixed(a[0] * 100, 1) },
    { label: L.dRepo, est: b[0] * 100, lo: b[1] * 100, hi: b[2] * 100, color: R.sut, note: fixed(b[0] * 100, 1), strong: true },
  ], top2, [-10, 35], L.x2, (v) => (v > 0 ? `+${v}` : v < 0 ? `\u2212${-v}` : "0"), 0);
  out.push(f2.svg);
  const ro = readout(tpl(L.read, vars()), W, f2.end + 8);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars());
}

export default defineFigure({
  name: "c33-live",
  title: { en: "One agent on two benchmarks and two groups of repositories: SWE-bench-Live", zh: "同一个 agent 在两个基准、两组仓库上：SWE-bench-Live" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
