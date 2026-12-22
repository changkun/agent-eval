// SWE-bench Verified on the official leaderboard: every entry of the Verified tab at
// swebench.com, read on 2026-12-13, by the entry's date (horizontal) and the share of the
// 500 tasks it resolved (vertical). Filled dots are entries made with mini-SWE-agent, one
// simple harness run with many models; rings are all other entries, which mix harnesses,
// single and multiple attempts, and checked and unchecked submissions. The step line is
// the best score up to each date. The 16 entries dated before Verified was released
// (2024-08-13) are left out; 164 remain, the last dated 2026-02-26. The page does not
// document what an entry's date means; it is read as the entry's date. The leaderboard
// does not hold vendor-reported scores, so its best (79.2%) is below the 80.9% OpenAI
// quotes. The dashed line at 83.6%: OpenAI's audit found about 82 of 138 tasks flawed,
// 16.4% of all 500 (Epoch AI calls this a floor), so 83.6% is the highest score that
// tasks without a known flaw can give; a score above it includes some flagged task. It is
// not a cap on scores: flagged tasks can be passed, by chance or from training.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { frame } from "./lib/frame.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";

// [date, % resolved, 1 if mini-SWE-agent], swebench.com Verified tab, read 2026-12-13.
const DATA: Array<[string, number, number?]> = [["2024-08-20",24],["2024-08-20",40.6],["2024-08-24",45.2],["2024-09-18",10.2],["2024-09-18",25],["2024-09-20",43.6],["2024-09-24",45.4],["2024-10-01",25.8],["2024-10-02",18.2],["2024-10-02",28.8],["2024-10-07",31.6],["2024-10-16",27],["2024-10-16",40.6],["2024-10-22",40.6],["2024-10-22",49],["2024-10-23",46.6],["2024-10-25",48.6],["2024-10-28",38.8],["2024-10-28",50],["2024-10-29",39.6],["2024-10-29",53],["2024-10-30",41.6],["2024-11-05",49.2],["2024-11-06",47.2],["2024-11-08",46.2],["2024-11-08",54.2],["2024-11-13",40.6],["2024-11-20",32],["2024-11-25",50],["2024-11-25",51.8],["2024-11-28",30.2],["2024-12-02",50.8],["2024-12-02",55],["2024-12-08",57],["2024-12-12",52.2],["2024-12-12",55.4],["2024-12-13",58.2],["2024-12-21",62.2],["2024-12-23",57.2],["2025-01-10",60.2],["2025-01-10",62.8],["2025-01-12",41.6],["2025-01-17",64.6],["2025-01-18",44.2],["2025-01-20",53.2],["2025-01-22",51.6],["2025-02-03",60.8],["2025-02-06",63.4],["2025-02-14",42.4],["2025-02-24",63.2],["2025-02-25",62.4],["2025-02-26",41.2],["2025-02-28",62.8],["2025-03-06",32.8],["2025-03-16",65.4],["2025-04-05",56.6],["2025-04-05",65.4],["2025-04-10",58.2],["2025-04-15",65.8],["2025-04-30",70],["2025-05-03",64.6],["2025-05-11",40.2],["2025-05-14",66.4],["2025-05-15",70.4],["2025-05-16",68.2],["2025-05-19",70.2],["2025-05-19",70.6],["2025-05-20",46.8],["2025-05-22",66.6],["2025-05-22",72.4],["2025-05-22",73.2],["2025-05-24",70.4],["2025-05-27",42.4],["2025-05-28",46],["2025-06-03",74.4],["2025-06-10",70.4],["2025-06-11",70.8],["2025-06-12",75.2],["2025-06-16",38],["2025-06-16",47],["2025-06-23",71],["2025-06-27",23.2],["2025-06-29",42.2],["2025-06-29",58.8],["2025-07-10",71.2],["2025-07-15",71.2],["2025-07-16",65.4],["2025-07-20",9.06,1],["2025-07-20",21.04,1],["2025-07-20",21.62,1],["2025-07-20",23.94,1],["2025-07-20",52.8,1],["2025-07-20",74.6],["2025-07-25",38],["2025-07-26",13.52,1],["2025-07-26",28.73,1],["2025-07-26",39.58,1],["2025-07-26",45,1],["2025-07-26",53.6,1],["2025-07-26",58.4,1],["2025-07-26",64.93,1],["2025-07-28",64.2],["2025-07-31",74.8],["2025-08-02",55.4,1],["2025-08-02",67.6,1],["2025-08-03",9,1],["2025-08-04",53.4],["2025-08-04",76.8],["2025-08-05",51.6],["2025-08-05",69.6],["2025-08-06",42],["2025-08-07",26,1],["2025-08-07",34.8,1],["2025-08-07",43.8,1],["2025-08-07",59.8,1],["2025-08-07",65,1],["2025-08-07",71.8],["2025-08-19",76.4],["2025-08-22",54.2,1],["2025-09-01",52.2],["2025-09-01",60.4],["2025-09-01",75.6],["2025-09-02",76.8],["2025-09-15",74.6],["2025-09-24",57],["2025-09-28",78.8],["2025-09-29",70.6,1],["2025-09-29",71.2],["2025-09-30",68.2],["2025-10-14",71.2],["2025-10-15",74.4],["2025-10-21",73],["2025-11-03",73.8],["2025-11-03",74.8],["2025-11-10",45],["2025-11-10",53.6],["2025-11-18",74.2,1],["2025-11-20",66,1],["2025-11-20",77.4],["2025-11-24",61,1],["2025-11-24",66,1],["2025-11-24",74.4,1],["2025-12-01",55.4,1],["2025-12-01",60,1],["2025-12-05",79.2],["2025-12-09",53.8,1],["2025-12-09",56.4,1],["2025-12-10",63.4,1],["2025-12-11",69,1],["2025-12-11",71.8,1],["2025-12-15",79.2],["2026-02-17",56.2,1],["2026-02-17",66.6,1],["2026-02-17",70,1],["2026-02-17",70.8,1],["2026-02-17",71.4,1],["2026-02-17",72.8,1],["2026-02-17",72.8,1],["2026-02-17",75.6,1],["2026-02-17",75.8,1],["2026-02-17",75.8,1],["2026-02-17",76.8,1],["2026-02-19",72.8,1],["2026-02-26",69.6,1]];

const RELEASED = "2024-08-13"; // SWE-bench Verified released (OpenAI)
const STOPPED = "2026-02-23"; // OpenAI stops reporting it
const FLAWED = 16.4; // share of all tasks OpenAI's audit found flawed (Epoch AI: a floor)

const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5;
const X0 = day("2024-07-01"), X1 = day("2026-04-01");

const labels = {
  zh: {
    x: "条目的日期", y: "500 个任务中解决的比例",
    mini: "mini-SWE-agent 配不同模型", other: "其他提交", best: "截至当日的最好成绩", cap: "{c}：只靠没有已知缺陷的任务所能得到的最高分",
    released: "Verified 发布", stopped: "OpenAI 停止报告",
    read: "{n} 个条目，其中 mini-SWE-agent {m} 个。最好成绩 {best}（{bestDate}）；mini-SWE-agent 最好 {mini}（{miniDate}）。",
    describe: "SWE-bench Verified 官方排行榜的 {n} 个条目，按日期排列。截至当日的最好成绩从 2024 年 8 月的 40.6% 升到 2025 年 6 月的 75.2%，到 2025 年 12 月为 79.2%，之后没有更高的条目。用 mini-SWE-agent 的 {m} 个条目从 2025 年 7 月开始，最好 {mini}。",
  },
  en: {
    x: "Date of the entry", y: "Share of the 500 tasks resolved",
    mini: "mini-SWE-agent with various models", other: "Other entries", best: "Best score up to the date", cap: "{c}: the most that tasks with no known defect can give",
    released: "Verified released", stopped: "OpenAI stops reporting",
    read: "{n} entries, {m} of them with mini-SWE-agent. Best {best} ({bestDate}); best with mini-SWE-agent {mini} ({miniDate}).",
    describe: "The {n} entries of the official SWE-bench Verified leaderboard by date. The best score so far rises from 40.6% in August 2024 to 75.2% in June 2025 and reaches 79.2% in December 2025, with no higher entry after it. The {m} entries made with mini-SWE-agent start in July 2025 and reach {mini}.",
  },
};

type P = Record<string, never>;

function stats() {
  let best = DATA[0], mini: [string, number, number?] | null = null;
  for (const d of DATA) {
    if (d[1] > best[1]) best = d;
    if (d[2] && (!mini || d[1] > mini[1])) mini = d;
  }
  return { n: DATA.length, m: DATA.filter((d) => d[2]).length, best, mini: mini! };
}

function vars() {
  const s = stats();
  return { n: s.n, m: s.m, best: pct(s.best[1] / 100, 1), bestDate: s.best[0], mini: pct(s.mini[1] / 100, 1), miniDate: s.mini[0] };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const capLabel = tpl(L.cap, { c: pct(1 - FLAWED / 100, 1) });
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.mini },
    { kind: "ring", color: C.ink3, label: L.other },
    { kind: "line", color: C.ink2, label: L.best, width: 1.6 },
    { kind: "dash", color: R.s2, label: capLabel, width: 1.4 },
  ]);
  const top = 14 + lg.height + 14;
  const f0 = frame({ w: W, top, height: narrow ? 240 : 290, yDomain: [0, 100], yTitle: L.y, yFormat: (v) => `${v}%` });
  const x = linear([X0, X1], [f0.left, f0.right]);
  const y = f0.y;
  const ticks = (narrow ? ["2025-01-01", "2025-07-01", "2026-01-01"] : ["2024-09-01", "2025-01-01", "2025-05-01", "2025-09-01", "2026-01-01"]).map(day);
  const out: string[] = [lg.svg];
  out.push(axis({ scale: y, orient: "left", at: f0.left, span: [f0.left, f0.right], title: L.y, count: 5, format: (v) => `${v}%` }));
  out.push(axis({ scale: x, orient: "bottom", at: f0.bottom, span: [f0.top, f0.bottom], title: L.x, ticks, format: (v) => new Date(v * 864e5).toISOString().slice(0, 7) }));
  const cap = 100 - FLAWED;
  out.push(el("line", { x1: f0.left, x2: f0.right, y1: y(cap), y2: y(cap), stroke: R.s2, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  for (const [d, label, anchor] of [[RELEASED, L.released, "start"], [STOPPED, L.stopped, "end"]] as const) {
    const px = x(day(d));
    out.push(el("line", { x1: px, x2: px, y1: f0.top - 4, y2: f0.bottom, stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "2 3" }));
    out.push(text(px + (anchor === "start" ? 4 : -4), f0.top + 4, label, { "font-size": TYPE.small, "text-anchor": anchor, class: "fig-t-muted fig-t-halo" }));
  }
  const r = narrow ? 2.4 : 3;
  for (const [d, v, m] of DATA) if (!m) out.push(el("circle", { cx: x(day(d)), cy: y(v), r, fill: "none", stroke: C.ink3, "stroke-width": 1.2 }));
  for (const [d, v, m] of DATA) if (m) out.push(el("circle", { cx: x(day(d)), cy: y(v), r: r + 0.4, fill: R.sut, stroke: C.paper, "stroke-width": 1 }));
  // By date, and within a date best first, so the step line starts at the first day's best.
  const sorted = [...DATA].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : b[1] - a[1]));
  const pts: Array<[number, number]> = [];
  let best = -1;
  for (const [d, v] of sorted) {
    if (v > best) {
      if (best >= 0) pts.push([x(day(d)), y(best)]);
      best = v;
      pts.push([x(day(d)), y(v)]);
    }
  }
  pts.push([x(day(sorted[sorted.length - 1][0])), y(best)]);
  out.push(el("path", { d: linePath(pts), fill: "none", stroke: C.ink2, "stroke-width": 1.6 }));
  const ro = readout(tpl(L.read, vars()), W, f0.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars());
}

export default defineFigure({
  name: "c04-swebench",
  title: { en: "SWE-bench Verified on its leaderboard", zh: "SWE-bench Verified 排行榜上的分数" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
