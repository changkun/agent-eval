// Saturation seen item by item, on public data: SWE-bench Verified's 500 items, split by
// how many of the k best submissions up to each date resolve them (all k, some, none).
// Counted by `code/swebench/verified.py saturation` from the public SWE-bench/experiments
// repository (evaluation/verified, commit 40f164d, downloaded 2026-12-13): of the 173
// submissions with per-instance results, the 157 dated from Verified's release
// (2024-08-13); two folders whose files disagree with their own metadata are left out.
// Each submission reports one result per instance; 82 of the 173 are tagged in their
// metadata as making more than one attempt internally.
// Only these counts are written here; the per-instance results are not redistributed.
// The one entry after March 2026 (2026-09-01, 71.8%) enters none of the top lists.
// Right of each bar: the range of the k submissions' resolved shares.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, tickWidth } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, textBox } from "./lib/charts.ts";

// [date, submissions so far, lowest and highest resolved share among the k best (%), items all k resolve, some, none]
type Row = readonly [string, number, number, number, number, number, number];
const DATA: Record<string, readonly Row[]> = {
  "5": [["2024-12-31", 39, 55.4, 62.2, 206, 164, 130], ["2025-03-31", 55, 62.8, 65.4, 231, 170, 99], ["2025-06-30", 84, 71.0, 75.2, 301, 120, 79], ["2025-09-30", 122, 75.6, 78.8, 312, 125, 63], ["2025-12-31", 145, 77.4, 79.2, 334, 106, 60], ["2026-03-31", 156, 77.4, 79.2, 334, 106, 60]],
  "10": [["2024-12-31", 39, 51.8, 62.2, 142, 248, 110], ["2025-03-31", 55, 60.2, 65.4, 161, 254, 85], ["2025-06-30", 84, 70.4, 75.2, 252, 180, 68], ["2025-09-30", 122, 74.4, 78.8, 290, 156, 54], ["2025-12-31", 145, 75.2, 79.2, 285, 164, 51], ["2026-03-31", 156, 75.8, 79.2, 290, 162, 48]],
  "20": [["2024-12-31", 39, 45.4, 62.2, 82, 322, 96], ["2025-03-31", 55, 51.8, 65.4, 101, 319, 80], ["2025-06-30", 84, 64.6, 75.2, 192, 248, 60], ["2025-09-30", 122, 70.6, 78.8, 239, 217, 44], ["2025-12-31", 145, 73.2, 79.2, 257, 204, 39], ["2026-03-31", 156, 74.4, 79.2, 254, 210, 36]],
};

const labels = {
  zh: {
    x: "SWE-bench Verified 的 500 个题目", all: "前 {k} 名全都解决", some: "有的解决、有的没有", none: "前 {k} 名都没解决",
    read: "截至 {d0}，前 {k} 名的成功率在 {lo0}% 到 {hi0}% 之间，{s0} 个题目能把它们分开；截至 {d1}，前 {k} 名在 {lo1}% 到 {hi1}% 之间，{all1} 个题目它们全都解决，{none1} 个都没解决，只剩 {s1} 个题目还在区分它们。",
    describe: "SWE-bench Verified 的 500 个题目中，截至 {d1} 前 {k} 名全都解决的 {all1} 个、都没解决的 {none1} 个、有分歧的 {s1} 个；2024 年底有分歧的是 {s0} 个。公开数据，2026 年 12 月 13 日取自 SWE-bench/experiments。",
  },
  en: {
    x: "The 500 items of SWE-bench Verified", all: "all top {k} resolve", some: "some resolve, some do not", none: "none of the top {k} resolve",
    read: "By {d0} the top {k} resolved {lo0}% to {hi0}%, and {s0} items told them apart. By {d1} the top {k} resolved {lo1}% to {hi1}%; all of them resolve {all1} items, none resolves {none1}, and only {s1} items still separate them.",
    describe: "Of SWE-bench Verified's 500 items, by {d1} all top {k} resolve {all1}, none resolves {none1}, and {s1} split them; at the end of 2024, {s0} split them. Public data from SWE-bench/experiments, December 13, 2026.",
  },
};

const params = {
  k: {
    kind: "choice", label: { en: "Best submissions counted", zh: "取前几名" }, default: "10", control: "buttons",
    options: [
      { value: "5", label: { en: "Top 5", zh: "前 5 名" } },
      { value: "10", label: { en: "Top 10", zh: "前 10 名" } },
      { value: "20", label: { en: "Top 20", zh: "前 20 名" } },
    ],
  },
} as const;

type P = { k: string };

function vars(p: P) {
  const rows = DATA[p.k];
  const a = rows[0], b = rows[rows.length - 1];
  return {
    k: p.k, d0: a[0], lo0: fixed(a[2], 1), hi0: fixed(a[3], 1), s0: a[5],
    d1: b[0], lo1: fixed(b[2], 1), hi1: fixed(b[3], 1), all1: b[4], s1: b[5], none1: b[6],
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const narrow = W < 480;
  const rows = DATA[p.k];
  const out: string[] = [];
  const lg = legend(8, 12, W - 16, [
    { kind: "band", color: C.rule, label: tpl(L.all, { k: p.k }) },
    { kind: "band", color: R.sut, label: L.some },
    { kind: "band", color: C.ink2, label: tpl(L.none, { k: p.k }) },
  ]);
  out.push(lg.svg);
  const top = 12 + lg.height + 14;
  // On a phone the last tick label, 500, is centred on the axis end: leave half its width.
  const left = narrow ? 8 : 86, right = W - (narrow ? Math.max(8, tickWidth("500") / 2 + 3) : 92);
  const x = linear([0, 500], [left, right]);
  const barH = 16, gap = narrow ? 30 : 12;
  // Grid lines go under the bars.
  const bottom = top + rows.length * (barH + gap) + (narrow ? 10 : 2);
  // On a phone the labels sit above the bars, among the gridlines: the lines stop short
  // of them.
  const xTicks = [0, 100, 200, 300, 400, 500];
  const boxes = narrow ? rows.flatMap((r, i) => {
    const y = top + i * (barH + gap) + 16;
    return [textBox(left, y - 4, r[0].slice(0, 7)), textBox(right, y - 4, `${fixed(r[2], 1)}–${fixed(r[3], 1)}%`, TYPE.small, "end")];
  }) : [];
  out.push(...axisGrid(x, "bottom", [top, bottom], { ticks: xTicks }, boxes));
  out.push(axis({ scale: x, orient: "bottom", at: bottom, span: [top, bottom], grid: false, ticks: xTicks, format: (v) => String(v), title: L.x }));
  rows.forEach((r, i) => {
    const y = top + i * (barH + gap) + (narrow ? 16 : 0);
    const label = r[0].slice(0, 7);
    const range = `${fixed(r[2], 1)}–${fixed(r[3], 1)}%`;
    if (narrow) {
      // Above the bar the labels sit among the grid lines, which stop short of them.
      out.push(text(left, y - 4, label, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted fig-t-halo" }));
      out.push(text(right, y - 4, range, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num fig-t-muted fig-t-halo" }));
    } else {
      out.push(text(left - 8, y + barH - 4, label, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num fig-t-muted" }));
      out.push(text(right + 8, y + barH - 4, range, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
    }
    const segs: Array<[number, string]> = [[r[4], C.rule], [r[5], R.sut], [r[6], C.ink2]];
    let x0 = 0;
    for (const [n, color] of segs) {
      out.push(el("rect", { x: x(x0), y, width: x(x0 + n) - x(x0), height: barH, fill: color }));
      x0 += n;
    }
    // The middle count, written on the bar where it fits.
    const mid = String(r[5]), mx = x(r[4] + r[5] / 2);
    if (x(r[4] + r[5]) - x(r[4]) > numWidth(mid) + 6) out.push(text(mx, y + barH - 4, mid, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num", fill: C.paper }));
  });
  const ro = readoutNum(tpl(L.read, vars(p)), W, bottom + 56);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c18-saturation",
  title: { en: "Saturation item by item", zh: "逐个题目看饱和" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    k5: () => ({ k: "5" }),
    k20: () => ({ k: "20" }),
  },
});
