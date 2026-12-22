// Of the patches that passed SWE-bench Verified's tests, how many would maintainers merge?
// METR's March 2026 note (appendix A1) shows, for five agents, the share of their
// test-passing patches that the maintainers of scikit-learn, Sphinx and pytest would merge
// as they stand, with the share of the original human patches (the ones actually merged
// years ago) that the same maintainers would merge. The A1 chart is inline SVG; the bar
// heights resolve exactly to whole counts over the printed sample sizes: 9/30, 26/51,
// 25/60, 17/61, 29/63, and 32/47 for the human patches (the book's reading of the figure,
// recorded in the source notes). The intervals here are Wilson 95% intervals on those
// counts, computed by the book; METR's own intervals are a bootstrap at the patch level
// and come out close.
//
// The second view divides each agent's share by the human patches' share: how much of
// the human patches' merge rate an agent reaches. METR's adjusted results divide by the
// same 68% but, as the note says, leave out the uncertainty of that 68%. Here the interval
// of the ratio is Katz's log interval, which counts both counts' uncertainty and treats
// the two samples as independent (the human patches are 47 of the 95 issues; the agents'
// patches are on the issues each agent passed, so the samples overlap in issues and the
// interval is approximate). Rows are not pooled: the same issues recur across agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum, Z95 } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

type M = "s35" | "s37" | "o4" | "g5" | "s45";
const MODELS: { key: M; name: string; k: number; n: number }[] = [
  { key: "s35", name: "Claude 3.5 Sonnet (Old)", k: 9, n: 30 },
  { key: "s37", name: "Claude 3.7 Sonnet", k: 26, n: 51 },
  { key: "o4", name: "Claude Opus 4", k: 25, n: 60 },
  { key: "g5", name: "GPT-5", k: 17, n: 61 },
  { key: "s45", name: "Claude Sonnet 4.5", k: 29, n: 63 },
];
const GOLD = { k: 32, n: 47 };

const labels = {
  zh: {
    gold: "人写的原补丁", x: "通过测试的补丁中维护者会合并的比例", xr: "合并率与人写补丁之比",
    same: "与人写补丁相同（比值为 1）", legDot: "合并率与 Wilson 95% 区间", legGold: "人写补丁的合并率及其区间", legRatio: "比值与 95% 区间（Katz 对数法）",
    read: "{name}：通过测试的 {n} 个补丁中，维护者会原样合并 {k} 个，{p}（95% 区间 {lo} 至 {hi}）。人写的原补丁 {gn} 个中合并 {gk} 个，{gp}（{glo} 至 {ghi}）：维护者的判断本身有噪声。",
    readRatio: "{name} 的合并率是人写补丁的 {r}（95% 区间 {lo} 至 {hi}）。区间计入了人写补丁那 {gn} 个样本的不确定性，METR 的校正没有计入。要谨慎读：METR 提醒两类补丁产生的条件不同，不宜直接比较；区间还假定两组样本独立，而它们共用 issue 和维护者。",
    describe: "METR 2026 年 3 月的说明，附录 A1：五个 agent 通过 SWE-bench Verified 测试的补丁中，维护者会原样合并的比例在 28% 到 51% 之间，人写的原补丁是 68%（32/47）。计数由本书从附录图中读出，区间为本书计算的 Wilson 95% 区间。当前选中 {name}，{k}/{n}。",
    describeRatio: "同一组数据换成与人写补丁合并率之比：五个 agent 在 0.41 到 0.75 之间，区间计入了人写补丁合并率的不确定性。当前选中 {name}，比值 {r}，95% 区间 {lo} 至 {hi}。",
  },
  en: {
    gold: "Human-written patches", x: "Share that maintainers would merge", xr: "Ratio to the merge rate of human-written patches",
    same: "same as human-written patches (ratio 1)", legDot: "Merge rate with Wilson 95% interval", legGold: "Merge rate of the human-written patches and its interval", legRatio: "Ratio with 95% interval (Katz log method)",
    read: "{name}: of {n} patches that pass the tests, maintainers would merge {k} as is, {p} (95% interval {lo} to {hi}). Of {gn} original human-written patches they would merge {gk}, {gp} ({glo} to {ghi}): the maintainers' judgment is itself noisy.",
    readRatio: "The merge rate of {name} is {r} times that of the human-written patches (95% interval {lo} to {hi}). The interval includes the uncertainty of the {gn} human-written patches, which METR's correction leaves out. Read it with care: METR cautions that the two kinds of patch were produced under different conditions and should not be compared directly; the interval also assumes that the two samples are independent, while they share issues and maintainers.",
    describe: "METR's March 2026 note, Appendix A1: of the patches of five agents that pass the tests of SWE-bench Verified, maintainers would merge 28% to 51% as is; of the original human-written patches, 68% (32/47). Counts read from the appendix figure by this book; Wilson 95% intervals computed by this book. Selected: {name}, {k}/{n}.",
    describeRatio: "The same data as a ratio to the merge rate of the human-written patches: the five agents lie between 0.41 and 0.75, with intervals that include the uncertainty of the merge rate of the human-written patches. Selected: {name}, ratio {r}, 95% interval {lo} to {hi}.",
  },
};

const params = {
  view: {
    kind: "choice", label: { en: "Show", zh: "显示" }, default: "rate", control: "buttons",
    options: [
      { value: "rate", label: { en: "Merge rate", zh: "合并率" } },
      { value: "ratio", label: { en: "Ratio to human-written patches", zh: "与人写补丁之比" } },
    ],
  },
  m: {
    kind: "choice", label: { en: "Agent", zh: "agent" }, default: "s45", control: "select",
    options: MODELS.map((m) => ({ value: m.key, label: { en: m.name, zh: m.name } })),
  },
} as const;

type P = { view: "rate" | "ratio"; m: M };

// The ratio of two proportions and its Katz log interval.
export function ratio(k1: number, n1: number, k0: number, n0: number): { r: number; lo: number; hi: number } {
  const r = (k1 / n1) / (k0 / n0);
  const se = Math.sqrt(1 / k1 - 1 / n1 + 1 / k0 - 1 / n0);
  return { r, lo: r * Math.exp(-Z95 * se), hi: r * Math.exp(Z95 * se) };
}

const f2 = (v: number) => v.toFixed(2);

function vars(p: P) {
  const m = MODELS.find((x) => x.key === p.m)!;
  const [lo, hi] = wilson(m.k, m.n, Z95), [glo, ghi] = wilson(GOLD.k, GOLD.n, Z95);
  const q = ratio(m.k, m.n, GOLD.k, GOLD.n);
  return {
    name: m.name, k: m.k, n: m.n, p: pct(m.k / m.n, 1), lo: pct(lo, 1), hi: pct(hi, 1),
    gk: GOLD.k, gn: GOLD.n, gp: pct(GOLD.k / GOLD.n, 1), glo: pct(glo, 1), ghi: pct(ghi, 1),
    r: f2(q.r), rlo: f2(q.lo), rhi: f2(q.hi),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, ratioView = p.view === "ratio";
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, ratioView
    ? [{ kind: "dot", color: R.sut, label: L.legRatio }, { kind: "dash", color: R.human, label: L.same }]
    : [{ kind: "dot", color: R.sut, label: L.legDot }, { kind: "band", color: R.human, label: L.legGold }]);
  // The band swatch as light as the band itself.
  out.push(lg.svg.replace(/(<rect[^>]*fill:var\(--fig-c5\);")/, '$1 fill-opacity="0.25"'));
  const top = 14 + lg.height + 4;
  const items = ratioView ? MODELS : [...MODELS, null];
  const lay = rows({ w: W, top, n: items.length, gutter: 176, noteGutter: 56 });
  const dom: [number, number] = ratioView ? [0, 1.4] : [0, 1];
  const x = linear(dom, [lay.left, lay.right]);
  const fmt = ratioView ? (v: number) => v.toFixed(1) : (v: number) => pct(v);
  const ticks = ratioView ? (lay.narrow ? [0, 0.4, 0.8, 1.2] : [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4]) : (lay.narrow ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1]);
  // A vertical line over the rows. In the narrow layout each row's name sits above its
  // marks, so the line leaves out that band.
  const vline = (px: number, a: Record<string, string | number>) => {
    if (!lay.narrow) return el("line", { x1: px, x2: px, y1: lay.top, y2: lay.bottom, ...a });
    return items.map((_, i) => el("line", { x1: px, x2: px, y1: lay.cy(i) - 8, y2: i + 1 < items.length ? lay.cy(i + 1) - 25 : lay.bottom, ...a })).join("");
  };
  // The row highlight first, then the gridlines, the human patches' band and line, then
  // the marks: the gridlines show through the highlighted row.
  const sel = items.findIndex((m) => m !== null && m.key === p.m);
  if (sel >= 0) out.push(lay.highlight(sel));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.bottom, lay.bottom + 4], ticks, title: ratioView ? L.xr : L.x, format: fmt }));
  for (const t of ticks) out.push(vline(x(t), { stroke: C.grid, "stroke-width": 1 }));
  if (ratioView) {
    out.push(vline(x(1), { stroke: R.human, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  } else {
    const [glo, ghi] = wilson(GOLD.k, GOLD.n, Z95);
    out.push(el("rect", { x: x(glo), y: lay.top, width: x(ghi) - x(glo), height: lay.bottom - lay.top, fill: R.human, "fill-opacity": 0.12 }));
    out.push(vline(x(GOLD.k / GOLD.n), { stroke: R.human, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  }
  items.forEach((m, i) => {
    const cy = lay.cy(i);
    if (m === null) {
      const [lo, hi] = wilson(GOLD.k, GOLD.n, Z95);
      out.push(g({}, lay.label(i, L.gold, { note: `${GOLD.k}/${GOLD.n}` }), whisker(x(lo), x(hi), x(GOLD.k / GOLD.n), cy, R.human)));
      return;
    }
    const on = i === sel;
    const parts: string[] = [];
    // An invisible band over the whole row, so a click anywhere on it picks the agent.
    parts.push(el("rect", { x: 4, y: lay.top + i * lay.rowH, width: W - 8, height: lay.rowH, fill: C.paper, "fill-opacity": 0 }));
    parts.push(lay.label(i, m.name, { note: `${m.k}/${m.n}`, strong: on }));
    if (ratioView) {
      const q = ratio(m.k, m.n, GOLD.k, GOLD.n);
      parts.push(whisker(x(q.lo), x(Math.min(dom[1], q.hi)), x(q.r), cy, R.sut));
    } else {
      const [lo, hi] = wilson(m.k, m.n, Z95);
      parts.push(whisker(x(lo), x(hi), x(m.k / m.n), cy, R.sut));
    }
    out.push(g({ "data-fig-set": `m=${m.key}` }, ...parts));
  });
  const V = vars(p);
  const ro = readoutNum(ratioView ? tpl(L.readRatio, { ...V, lo: V.rlo, hi: V.rhi }) : tpl(L.read, V), W, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function whisker(x1: number, x2: number, xe: number, cy: number, color: string): string {
  return g({},
    el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": 2.2, "stroke-linecap": "round" }),
    el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }),
    el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: color, "stroke-width": 1.6 }),
    el("circle", { cx: xe, cy, r: 4.6, fill: color, stroke: C.paper, "stroke-width": 1.5 }),
  );
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang], V = vars(st.p);
  return st.p.view === "ratio" ? tpl(L.describeRatio, { ...V, lo: V.rlo, hi: V.rhi }) : tpl(L.describe, V);
}

export default defineFigure({
  name: "c25-merge",
  title: { en: "How many of the patches that pass the tests maintainers would merge", zh: "通过测试的补丁里，维护者会合并多少" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
