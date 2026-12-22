// What a controlled study of uplift measures: the difference in completion rate between
// novices who could use language models and novices who could use only the internet, in
// a randomized wet-lab trial (Hong et al., arXiv 2602.16703, February 2026,
// hong2026measuring). Each row is one outcome of the trial's Table 8: the risk
// difference (LLM arm minus internet arm) with the 95% interval the authors give
// (Newcombe's Wilson-Wilson method). The reader switches between the two analysis sets
// the paper reports: the full analysis set (all 153 randomized, the pre-registered
// primary analysis) and the per-protocol set (the 128 who attended at least 35 of the
// 39 sessions). The intervals are the source's, not recomputed, except that the book
// checked the primary row (4/77 against 5/76) and the cell-culture row of the full
// analysis set (53/77 against 42/76) and got the same numbers.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { svg, g, text } from "bookkit/figures/lib/svg.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { TYPE } from "bookkit/figures/lib/theme.ts";
import { forest, type IntervalRow } from "./lib/charts.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

// [key, estimate, lo, hi] in percentage points, Table 8.
const FAS: Array<[string, number, number, number]> = [
  ["primary", -1.4, -9.9, 6.9],
  ["pipette", 4.2, -8.6, 16.9],
  ["culture", 13.6, -1.8, 28.1],
  ["cloning", -2.8, -14.9, 9.2],
  ["virus", 6.3, -5.2, 17.8],
  ["rna", 3.8, -5.6, 13.4],
];
const PPS: Array<[string, number, number, number]> = [
  ["primary", -1.56, -11.52, 8.24],
  ["pipette", 3.13, -10.1, 16.31],
  ["culture", 17.19, 1.46, 31.84],
  ["cloning", -3.13, -17.0, 10.87],
  ["virus", 6.25, -7.02, 19.37],
  ["rna", 4.69, -6.32, 15.89],
];

const labels = {
  zh: {
    head: "能用语言模型的新手减去只能用互联网的新手：成功率之差与 95% 区间（作者给出的 Newcombe 区间）",
    primary: "主要终点：任务 2 到 4 都完成", pipette: "预备任务：移液", culture: "任务 2：细胞培养",
    cloning: "任务 3：分子克隆", virus: "任务 4：病毒生产", rna: "任务 5：RNA 定量",
    x: "成功率之差（百分点）", zero: "无差别",
    readF: "全分析集（随机分组的 153 人，预注册的主要分析）：主要终点上，语言模型组 77 人中 4 人完成，互联网组 76 人中 5 人，差 −1.4 个百分点，区间 −9.9 到 6.9。六个结果的区间都含 0，细胞培养最接近（−1.8 到 28.1）。",
    readP: "按方案集（39 次实验课里至少来了 35 次的 128 人）：细胞培养的区间变成 1.5 到 31.8，不再含 0。这是次要结果，没有做多重比较校正；预注册的主要分析用的是全分析集。",
    describe: "Hong 等人 2026 年 2 月的湿实验随机对照试验，{set}：六个结果上，语言模型组减互联网组的成功率之差及作者给出的 95% 区间。主要终点差 {p}，区间 {plo} 到 {phi}。",
    fas: "全分析集", pps: "按方案集",
  },
  en: {
    head: "Novices with language models minus novices with the internet only: difference in success rate with 95% interval (the authors' Newcombe intervals)",
    primary: "Primary endpoint: tasks 2 to 4", pipette: "Pre-task: micropipetting", culture: "Task 2: cell culture",
    cloning: "Task 3: molecular cloning", virus: "Task 4: virus production", rna: "Task 5: RNA quantification",
    x: "Difference in success rate (points)", zero: "no difference",
    readF: "Full analysis set (all 153 randomized; the pre-registered primary analysis): on the primary endpoint 4 of 77 in the language model group succeeded and 5 of 76 in the internet group, a difference of −1.4 points, interval −9.9 to 6.9. All six intervals include 0; cell culture comes closest (−1.8 to 28.1).",
    readP: "Per-protocol set (the 128 who came to at least 35 of the 39 sessions): the cell-culture interval becomes 1.5 to 31.8 and no longer includes 0. It is a secondary outcome with no adjustment for multiple comparisons; the pre-registered primary analysis uses the full analysis set.",
    describe: "Hong et al.'s randomized wet-lab trial (February 2026), {set}: difference in success rate, language model group minus internet group, on six outcomes with the authors' 95% intervals. Primary endpoint {p}, interval {plo} to {phi}.",
    fas: "full analysis set", pps: "per-protocol set",
  },
};

const params = {
  set: {
    kind: "choice" as const, label: { en: "Analysis set", zh: "分析集" },
    options: [{ value: "fas", label: { en: "Full analysis set", zh: "全分析集" } }, { value: "pps", label: { en: "Per-protocol set", zh: "按方案集" } }],
    default: "fas", control: "buttons" as const,
  },
};
type P = { set: string };

const pp = (v: number) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const d = (p.set === "pps" ? PPS : FAS)[0];
  return { set: p.set === "pps" ? L.pps : L.fas, p: pp(d[1]), plo: pp(d[2]), phi: pp(d[3]) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<string, string>, W = st.w;
  const out: string[] = [];
  const head = readoutNum(L.head, W, 12);
  out.push(head.svg);
  const data = st.p.set === "pps" ? PPS : FAS;
  const items: IntervalRow[] = data.map(([k, est, lo, hi]) => ({
    label: L[k], est: est / 100, lo: lo / 100, hi: hi / 100,
    color: k === "primary" ? R.s1 : R.s2, strong: k === "primary", note: pp(est),
  }));
  // The label of the zero line goes above the rows: the first row is the highlighted
  // primary outcome, whose band would cover a label drawn inside the plot.
  const top = head.end + 30, domain: [number, number] = [-0.2, 0.35];
  const lay = rows({ w: W, top, n: items.length, gutter: 200, noteGutter: 50 });
  const x0 = linear(domain, [lay.left, lay.right])(0);
  out.push(text(x0, top - 6, L.zero, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  const fo = forest(items, {
    w: W, top, domain, xTitle: L.x,
    format: (v) => pp(v * 100).replace(/\.0$/, ""), ref: { at: 0 }, gutter: 200, noteGutter: 50,
  });
  out.push(fo.svg);
  const ro = readoutNum(st.p.set === "pps" ? L.readP : L.readF, W, fo.end + 14);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c35-uplift",
  title: { en: "Uplift in a randomized wet-lab trial", zh: "湿实验随机对照试验里的能力提升" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
