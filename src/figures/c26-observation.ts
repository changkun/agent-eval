// How the observation channel moves success and cost, from three published comparisons
// that each hold the model and the agent harness fixed and change only what the agent is
// shown. Upper panel: the success rate by observation mode, one group per benchmark and
// model: OSWorld (Xie et al. 2024, Table 5; 369 tasks; temperature 1.0, number of runs
// not reported) with
// GPT-4o and Gemini-Pro-1.5; VisualWebArena (Koh et al. 2024, Table 3; 910 tasks) with
// GPT-4V, both rows with captions added; AndroidWorld (Rawles et al. 2025, Table 3; 116
// tasks; one seed, temperature 0) with the M3A agent on GPT-4 Turbo and Gemini 1.5 Pro.
// The 95% intervals are the book's own: Wilson intervals from the reported rate and the
// task count, one run each; OSWorld gives partial credit on some tasks, so they are
// approximate. For AndroidWorld with GPT-4 Turbo and the accessibility tree the paper
// also reports three seeds (27.6, 26.3 and 33.2%), drawn as rings. Only in GPT-4o's OSWorld
// group do intervals separate (tree and both against shot and som); the rest overlap. The AndroidWorld modes
// ran on the same seed and tasks, so the seed spread is not the noise of their paired
// difference, which needs per-task results the paper does not publish. Groups are not
// comparable with one another (each changes the benchmark or the model).
// Lower panel: steps per task by mode for Agent S2 on OSWorld (Abhyankar et al. 2026,
// Table 2): one task per application, number of runs not reported, 50-step cap (the
// table does not say which capped runs failed). Per-step cost is not shown because no source reports it per mode with
// the model and harness fixed; the readout gives the two time figures the sources do
// report.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Mode = "tree" | "shot" | "both" | "som";
const MODES: Mode[] = ["tree", "shot", "both", "som"];
const COLOR: Record<Mode, string> = { tree: R.s1, shot: R.s2, both: R.s3, som: R.s4 };

interface Group { key: string; n: number; rows: Array<[Mode, string]>; seeds?: number[] }
// Reported success rates in percent, as printed in the sources.
const GROUPS: Group[] = [
  { key: "osGpt", n: 369, rows: [["tree", "11.36"], ["shot", "5.03"], ["both", "11.21"], ["som", "4.59"]] },
  { key: "osGem", n: 369, rows: [["tree", "4.81"], ["shot", "5.40"], ["both", "5.10"], ["som", "7.79"]] },
  { key: "vwa", n: 910, rows: [["both", "15.05"], ["som", "16.37"]] },
  { key: "awGpt", n: 116, rows: [["tree", "30.6"], ["som", "25.4"]], seeds: [27.6, 26.3, 33.2] },
  { key: "awGem", n: 116, rows: [["tree", "19.4"], ["som", "22.8"]] },
];

// OSWorld-Human Table 2: steps for one task per application; [app, screenshot,
// screenshot + tree, screenshot + tree + SoM].
const STEPS: Array<[string, number, number, number]> = [
  ["OS", 8, 5, 5], ["Thunderbird", 14, 20, 8], ["VS Code", 9, 13, 16], ["Writer", 21, 50, 16], ["VLC", 3, 3, 2],
  ["GIMP", 49, 17, 12], ["Impress", 32, 50, 50], ["Chrome", 11, 8, 17], ["Calc", 14, 50, 10],
];
const CAP = 50;

const labels = {
  zh: {
    m_tree: "可访问性树", m_shot: "截图", m_both: "截图＋树", m_som: "SoM 标记",
    g_osGpt: "OSWorld · GPT-4o", g_osGem: "OSWorld · Gemini-Pro-1.5", g_vwa: "VisualWebArena · GPT-4V（另加图片说明）", g_awGpt: "AndroidWorld · M3A + GPT-4 Turbo", g_awGem: "AndroidWorld · M3A + Gemini 1.5 Pro",
    seeds: "三个种子",
    titleA: "成功率：每组内模型与 harness 不变，只换观察方式；组与组之间不可比",
    xA: "成功率（95% 区间由本书按报告的成功率与任务数算出）",
    titleB: "步数：OSWorld 上的 Agent S2，每个应用 1 个任务",
    xB: "步数（50 为上限）",
    cap: "上限",
    read: "只有一组里的差别可以相信：OSWorld 上的 GPT-4o 用可访问性树（11.36%）或截图加树（11.21%），比只用截图（5.03%）或用 SoM 标记（4.59%）高，前两个的区间与后两个不重叠。其余几组的高下都在区间之内，与“效果因模型而异”相符，但证明不了。AndroidWorld 上同一配置换三个种子，成功率在 26.3% 到 33.2% 之间；两种观察方式相差的 5.2 个百分点，没有逐个任务的配对结果，判断不了。加上可访问性树后，9 个任务里 5 个用的步数变多、3 个变少，3 个撞到 50 步的上限；生成一次可访问性树要 3 到 26 秒。AndroidWorld 上 M3A 只看可访问性树平均每个任务 2.5 分钟，加上截图是 3.9 分钟。",
    describe: "观察方式对成功率和步数的影响。上图是三个基准上的已发表结果，每组固定模型与 harness、只换观察方式：OSWorld 的 GPT-4o（可访问性树 11.36%、截图 5.03%、截图加树 11.21%、SoM 4.59%）与 Gemini-Pro-1.5（4.81%、5.40%、5.10%、7.79%），VisualWebArena 的 GPT-4V（截图加树 15.05%、SoM 16.37%），AndroidWorld 的 M3A 配 GPT-4 Turbo（可访问性树 30.6%、SoM 25.4%，三个种子 27.6%、26.3%、33.2%）与配 Gemini 1.5 Pro（19.4%、22.8%）；区间是本书按报告的成功率与任务数算的近似 95% 区间。下图是 OSWorld 上 Agent S2 在 9 个任务上分别只用截图、截图加可访问性树、再加 SoM 时用的步数，上限 50 步。",
  },
  en: {
    m_tree: "Accessibility tree", m_shot: "Screenshot", m_both: "Screenshot + tree", m_som: "Set-of-marks",
    g_osGpt: "OSWorld · GPT-4o", g_osGem: "OSWorld · Gemini-Pro-1.5", g_vwa: "VisualWebArena · GPT-4V (image captions)", g_awGpt: "AndroidWorld · M3A + GPT-4 Turbo", g_awGem: "AndroidWorld · M3A + Gemini 1.5 Pro",
    seeds: "3 seeds",
    titleA: "Success rate: model and harness fixed within a group, only the observation mode changes; groups cannot be compared with one another",
    xA: "Success rate (95% intervals computed by this book from the reported rate and number of tasks)",
    titleB: "Number of steps: Agent S2 on OSWorld, one task per application",
    xB: "Number of steps (limit 50)",
    cap: "limit",
    read: "The differences hold up in only one group: on OSWorld, GPT-4o does better with the accessibility tree (11.36%) or a screenshot plus the tree (11.21%) than with a screenshot alone (5.03%) or set-of-marks (4.59%), and the intervals of the first two do not overlap those of the last two. In the other groups the differences are within the intervals: they are consistent with the effect depending on the model, but they do not prove it. On AndroidWorld, the same configuration with three seeds has success rates between 26.3% and 33.2%; the difference of 5.2 percentage points between the two observation modes cannot be judged without paired results task by task. Adding the accessibility tree raises the step count on 5 of the 9 tasks, lowers it on 3, and makes 3 hit the limit of 50 steps; generating the tree once takes 3 to 26 seconds. On AndroidWorld, M3A takes 2.5 minutes per task on average with the tree alone and 3.9 minutes with screenshots added.",
    describe: "How the observation mode affects the success rate and the number of steps. Upper panel: published results on three benchmarks, each group holding the model and harness fixed and changing only the observation mode: OSWorld with GPT-4o (accessibility tree 11.36%, screenshot 5.03%, screenshot plus tree 11.21%, set-of-marks 4.59%) and Gemini-Pro-1.5 (4.81%, 5.40%, 5.10%, 7.79%); VisualWebArena with GPT-4V (screenshot plus tree 15.05%, set-of-marks 16.37%); AndroidWorld with M3A on GPT-4 Turbo (tree 30.6%, set-of-marks 25.4%; three seeds 27.6%, 26.3%, 33.2%) and on Gemini 1.5 Pro (19.4%, 22.8%); approximate 95% intervals computed by this book from the reported rates and numbers of tasks. Lower panel: steps used by Agent S2 on OSWorld on 9 tasks with a screenshot, a screenshot plus accessibility tree, and set-of-marks added, with a limit of 50 steps.",
  },
};

type P = Record<string, never>;

function render(st: State<P>, lang: Lang): string {
  const L: Record<string, string> = labels[lang], W = st.w;
  const narrow = W < 480;
  const out: string[] = [];
  const pad = 8;
  // Upper panel.
  const titleA = wrapText(L.titleA, W - 2 * pad, TYPE.small);
  titleA.forEach((ln, i) => out.push(text(pad, 14 + i * 15, ln, { "font-size": TYPE.small, class: "fig-t-strong" })));
  let y = 14 + titleA.length * 15 + 2;
  const lg = legend(pad, y + 8, W - 2 * pad, MODES.map((m) => ({ kind: "dot" as const, color: COLOR[m], label: L[`m_${m}`] })));
  out.push(lg.svg);
  y += lg.height + 10;
  const gutter = narrow ? 0 : (lang === "zh" ? 96 : 130);
  const left = narrow ? 14 : gutter, right = W - (narrow ? 18 : 46);
  const x = linear([0, 0.4], [left, right]);
  const rowH = 20, headH = 22;
  const top = y;
  // Everything is laid out first so the gridlines can be drawn under it: one segment per
  // row, none across the group headers, and none where a row's text sits, so no line
  // runs through a digit.
  const marks: string[] = [];
  const bands: Array<{ y0: number; y1: number; boxes: Array<[number, number]> }> = [];
  const label = (tx: number, ty: number, s: string, cls: string, end = false): [number, number] => {
    // Tabular digits (fig-t-num) set wider than measure() assumes.
    const w = measure(s, TYPE.small) * (cls.includes("fig-t-num") ? 1.15 : 1.05);
    marks.push(text(tx, ty, s, { "font-size": TYPE.small, class: cls, ...(end ? { "text-anchor": "end" } : {}) }));
    return end ? [tx - w, tx] : [tx, tx + w];
  };
  for (const gr of GROUPS) {
    marks.push(text(pad, y + 15, `${L[`g_${gr.key}`]} · n = ${gr.n}`, { "font-size": TYPE.small, class: "fig-t-strong" }));
    y += headH;
    const rowsHere: Array<{ label: string; color: string; est?: number; lo?: number; hi?: number; note?: string; seeds?: number[] }> = gr.rows.map(([m, v]) => {
      const [lo, hi] = wilson((+v / 100) * gr.n, gr.n);
      return { label: L[`m_${m}`], color: COLOR[m], est: +v / 100, lo, hi, note: `${v}%` };
    });
    if (gr.seeds) rowsHere.splice(1, 0, { label: L.seeds, color: COLOR.tree, seeds: gr.seeds });
    for (const r of rowsHere) {
      const cy = y + rowH / 2;
      const boxes: Array<[number, number]> = [];
      if (!narrow) marks.push(text(left - 10, cy + 4, r.label, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));
      if (r.seeds) {
        for (const sd of r.seeds) marks.push(el("circle", { cx: x(sd / 100), cy, r: 3.6, fill: C.paper, stroke: r.color, "stroke-width": 1.6 }));
        const tx = x(Math.max(...r.seeds) / 100) + 8;
        boxes.push(narrow ? label(tx, cy + 4, r.label, "fig-t-muted") : label(tx, cy + 4, "27.6% · 26.3% · 33.2%", "fig-t-num fig-t-muted"));
      } else {
        const x1 = x(r.lo!), x2 = x(r.hi!);
        marks.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: r.color, "stroke-width": 2, "stroke-linecap": "round" }));
        marks.push(el("circle", { cx: x(r.est!), cy, r: 4.2, fill: r.color, stroke: C.paper, "stroke-width": 1.4 }));
        const note = r.note!;
        // On a phone the name goes beside the whisker, on whichever side has room.
        // The full English name of the tree fits on neither side in every row; the legend has it.
        const nl = `${lang === "en" && r.label === L.m_tree ? "Tree" : r.label} ${note}`;
        if (narrow) boxes.push(x2 + 8 + measure(nl, TYPE.small) <= W - 4 ? label(x2 + 8, cy + 4, nl, "fig-t-muted") : label(x1 - 8, cy + 4, nl, "fig-t-muted", true));
        else boxes.push(label(x2 + 8, cy + 4, note, "fig-t-num fig-t-muted"));
      }
      bands.push({ y0: y, y1: y + rowH, boxes });
      y += rowH;
    }
    y += 4;
  }
  const ticks = [0, 0.1, 0.2, 0.3, 0.4];
  for (const b of bands) for (const t of ticks) {
    const gx = x(t);
    if (b.boxes.some(([a, z]) => gx >= a - 4 && gx <= z + 4)) continue;
    out.push(el("line", { x1: gx, x2: gx, y1: b.y0, y2: b.y1, stroke: C.grid, "stroke-width": 1 }));
  }
  out.push(axis({ scale: x, orient: "bottom", at: y + 2, title: narrow && lang === "en" ? "Success rate (95% intervals computed by this book)" : L.xA, ticks, format: (v) => pct(v) }));
  out.push(...marks);
  y += 2 + 44;

  // Lower panel.
  const titleB = wrapText(L.titleB, W - 2 * pad, TYPE.small);
  titleB.forEach((ln, i) => out.push(text(pad, y + 14 + i * 15, ln, { "font-size": TYPE.small, class: "fig-t-strong" })));
  y += 14 + titleB.length * 15 + 4;
  const lg2 = legend(pad, y + 8, W - 2 * pad, (["shot", "both", "som"] as Mode[]).map((m) => ({ kind: "dot" as const, color: COLOR[m], label: L[`m_${m}`] })));
  out.push(lg2.svg);
  y += lg2.height + 14;
  const gB = narrow ? 84 : (lang === "zh" ? 96 : 130);
  const xb = linear([0, CAP], [gB, W - (narrow ? 18 : 46)]);
  const topB = y, rH = 22;
  out.push(el("line", { x1: xb(CAP), x2: xb(CAP), y1: topB, y2: topB + STEPS.length * rH, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(text(xb(CAP) - 4, topB - 3, L.cap, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));
  for (const t of [10, 20, 30, 40]) out.push(el("line", { x1: xb(t), x2: xb(t), y1: topB, y2: topB + STEPS.length * rH, stroke: C.grid, "stroke-width": 1 }));
  STEPS.forEach(([app, a, b, c], i) => {
    const cy = topB + i * rH + rH / 2;
    out.push(text(gB - 10, cy + 4, app, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
    out.push(el("line", { x1: xb(lo), x2: xb(hi), y1: cy, y2: cy, stroke: C.ink3, "stroke-width": 1.2 }));
    ([["shot", a, -4], ["both", b, 0], ["som", c, 4]] as Array<[Mode, number, number]>).forEach(([m, v, dy]) => {
      out.push(el("circle", { cx: xb(v), cy: cy + dy, r: 3.8, fill: COLOR[m], stroke: C.paper, "stroke-width": 1.2 }));
    });
  });
  const endB = topB + STEPS.length * rH;
  out.push(axis({ scale: xb, orient: "bottom", at: endB + 2, title: L.xB, count: 5, format: (v) => String(Math.round(v)) }));
  // The readout sets digits in tabular figures, wider than its wrapping measures; a
  // narrower measure keeps every line inside the figure.
  const ro = readout(tpl(L.read, {}), W - 14, endB + 2 + 52);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return labels[lang].describe;
}

export default defineFigure({
  name: "c26-observation",
  title: { en: "Observation mode, success rate, and number of steps", zh: "观察方式、成功率与步数" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
