// The difference B - A in success rate over time, from the book's simulated A/B test
// (data/online, sessions.csv: M2-H1 against M2-H1+, randomised by user, two weeks).
// The generator gives returning users a novelty effect: on their first day with B the
// log-odds of success are 0.5 higher, decaying with a time constant of 2.5 days; new
// users have none.
// View "exposure": sessions binned by days since the user's first session in the
// experiment (0, 1-3, 4-7, 8-13), returning and new users apart. View "calendar": each
// calendar day's difference, and the cumulative difference up to that day.
// Estimates: arms as assigned, intervals clustered by user (online.py's exposure and
// daily commands print the same numbers). Hollow rings: the true difference over all
// assigned users (truth.json; for a bin, the per-day truths weighted by the bin's
// sessions per day). The estimates sit above the truth partly because of the sample
// ratio mismatch built into the data: the users lost from B are the less successful ones.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { bandPath, el, g, linePath, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { diffByCluster, online, type Diff } from "./lib/online.ts";
import { R } from "./lib/roles.ts";

const BINS: [number, number][] = [[0, 0], [1, 3], [4, 7], [8, 13]];

const labels = {
  zh: {
    view: "怎样分段", exposure: "按距首次会话的天数", calendar: "按日历日",
    bin0: "第 0 天", bin1: "第 1–3 天", bin2: "第 4–7 天", bin3: "第 8–13 天",
    returning: "老用户", fresh: "新用户", truth: "真实差（全部被分配的用户）",
    daily: "当天的差", cumulative: "累计的差",
    y: "B − A 的成功率之差（个百分点）", xExp: "距用户第一次会话的天数", xCal: "实验的第几天",
    readExp: "老用户在第一次会话的当天，B 比 A 高 {r0} 个百分点（{r0lo} 到 {r0hi}），第 8–13 天高 {r3}（{r3lo} 到 {r3hi}）；新用户各段的区间都包含真实值 {tn}，但都很宽。随书模拟数据，新奇效应是生成程序设定的。",
    readCal: "第 1 天的差是 {d1}（{d1lo} 到 {d1hi}），第 14 天是 {d14}（{d14lo} 到 {d14hi}）。累计的差几乎每天都在降，从 {c1} 降到 {c14}：这是生成程序给老用户设定的新奇效应在消退。逐日的区间宽约 ±5 个百分点，单看头几天的点不能外推。随书模拟数据。",
    describe: "随书模拟数据中 B 与 A 的成功率之差，{view}。{read}",
  },
  en: {
    view: "Split by", exposure: "days since first session", calendar: "calendar day",
    bin0: "day 0", bin1: "days 1–3", bin2: "days 4–7", bin3: "days 8–13",
    returning: "returning users", fresh: "new users", truth: "true difference (all assigned users)",
    daily: "that day's difference", cumulative: "cumulative difference",
    y: "B − A success rate (points)", xExp: "days since the user's first session", xCal: "day of the experiment",
    readExp: "On the day of their first session, returning users do {r0} points better with B ({r0lo} to {r0hi}); in days 8–13, {r3} ({r3lo} to {r3hi}). Every new-user interval contains the true {tn}, and all are wide. Companion simulated data; the novelty effect is set by the generator.",
    readCal: "Day 1's difference is {d1} ({d1lo} to {d1hi}), day 14's {d14} ({d14lo} to {d14hi}). The cumulative difference falls almost every day, from {c1} to {c14}: the novelty effect the generator gives returning users wearing off. Each day's interval spans about ±5 points, so the first days' points alone cannot be extrapolated. Companion simulated data.",
    describe: "The difference B − A in success rate in the companion simulated data, split by {view}. {read}",
  },
};

const params = {
  view: {
    kind: "choice", label: { en: labels.en.view, zh: labels.zh.view }, default: "exposure", control: "buttons",
    options: [
      { value: "exposure", label: { en: labels.en.exposure, zh: labels.zh.exposure } },
      { value: "calendar", label: { en: labels.en.calendar, zh: labels.zh.calendar } },
    ],
  },
} as const;

type P = { view: "exposure" | "calendar" };

interface Series { est: Diff[]; truth: number[] }
let cache: { ret: Series; fresh: Series; daily: Diff[]; cum: Diff[]; byDay: number[]; tNew: number } | undefined;
function data() {
  if (cache) return cache;
  const D = online(), S = D.sessions.rows, T = D.truth.ab;
  const first = new Map<number, number>();
  for (const r of S) first.set(r.user, Math.min(first.get(r.user) ?? 99, r.day));
  const rows = S.map((r) => ({ user: r.user, arm: r.arm, y: r.success, since: r.day - first.get(r.user)!, ret: r.returning, day: r.day }));
  const series = (ret: number, truthDays: number[]): Series => {
    const est: Diff[] = [], truth: number[] = [];
    for (const [lo, hi] of BINS) {
      const m = rows.filter((r) => r.ret === ret && r.since >= lo && r.since <= hi);
      est.push(diffByCluster(m));
      let w = 0, s = 0;
      for (let d = lo; d <= hi; d++) { const n = m.filter((r) => r.since === d).length; w += n; s += n * truthDays[d]; }
      truth.push(s / w);
    }
    return { est, truth };
  };
  const daily: Diff[] = [], cum: Diff[] = [];
  for (let d = 1; d <= 14; d++) {
    daily.push(diffByCluster(rows.filter((r) => r.day === d)));
    cum.push(diffByCluster(rows.filter((r) => r.day <= d)));
  }
  return (cache = { ret: series(1, T.by_exposure_day_returning), fresh: series(0, T.by_exposure_day_new), daily, cum, byDay: T.by_day, tNew: T.effect_new });
}

const pp = (v: number) => { const x = v * 100; const s = Math.abs(x).toFixed(1); return x < -0.05 ? `−${s}` : `+${s}`; };

function vars(p: P, lang: Lang) {
  const L = labels[lang], D = data();
  const r0 = D.ret.est[0], r3 = D.ret.est[3], d1 = D.daily[0], d14 = D.daily[13];
  const read = p.view === "exposure"
    ? tpl(L.readExp, { r0: pp(r0.diff), r0lo: pp(r0.lo), r0hi: pp(r0.hi), r3: pp(r3.diff), r3lo: pp(r3.lo), r3hi: pp(r3.hi), tn: pp(D.tNew) })
    : tpl(L.readCal, { d1: pp(d1.diff), d1lo: pp(d1.lo), d1hi: pp(d1.hi), d14: pp(d14.diff), d14lo: pp(d14.lo), d14hi: pp(d14.hi), c1: pp(D.cum[0].diff), c14: pp(D.cum[13].diff) });
  return { view: p.view === "exposure" ? L.exposure : L.calendar, read };
}

function ring(cx: number, cy: number, color: string): string {
  return el("circle", { cx, cy, r: 4.4, fill: C.paper, stroke: color, "stroke-width": 1.8 });
}
function whisker(x: number, y1: number, y2: number, cy: number, color: string, filled = true): string {
  return el("line", { x1: x, x2: x, y1, y2, stroke: color, "stroke-width": 2, "stroke-linecap": "round" })
    + el("circle", { cx: x, cy, r: 4.2, fill: filled ? color : C.paper, stroke: filled ? C.paper : color, "stroke-width": 1.5 });
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480, p = st.p, D = data();
  const out: string[] = [];
  const exp = p.view === "exposure";
  const items = exp
    ? [
      { kind: "dot" as const, color: R.s1, label: L.returning },
      { kind: "dot" as const, color: R.s2, label: L.fresh },
      { kind: "ring" as const, color: R.mark, label: L.truth },
    ]
    : [
      { kind: "dot" as const, color: R.s1, label: L.daily },
      { kind: "line" as const, color: R.sut, label: L.cumulative, width: 2.4 },
      { kind: "ring" as const, color: R.mark, label: L.truth },
    ];
  const lg = legend(8, 14, W - 16, items);
  out.push(lg.svg);
  const top = 14 + lg.height + 12, H = narrow ? 220 : 250;
  const dom: [number, number] = exp ? [-0.08, 0.16] : [-0.08, 0.2];
  const y = linear(dom, [top + H, top]);
  const yticks: number[] = [];
  for (let v = dom[0]; v <= dom[1] + 1e-9; v += 0.04) yticks.push(Math.round(v * 100) / 100);
  const fmt = (v: number) => (Math.abs(v) < 1e-9 ? "0" : v > 0 ? `+${Math.round(v * 100)}` : `−${Math.round(-v * 100)}`);
  const left = titledLeft({ scale: y, ticks: yticks, format: fmt }, narrow ? 46 : 52), right = W - 12;
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: yticks, format: fmt, title: L.y }));
  if (exp) {
    const x = linear([-0.5, 3.5], [left + 4, right - 4]);
    const names = [L.bin0, L.bin1, L.bin2, L.bin3];
    out.push(axis({ scale: x, orient: "bottom", at: top + H, ticks: [0, 1, 2, 3], format: (v) => names[Math.round(v)], title: L.xExp, grid: false }));
    out.push(el("line", { x1: left, x2: right, y1: y(0), y2: y(0), stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    const off = narrow ? 11 : 16;
    for (const [s, color, dx] of [[D.ret, R.s1, -off], [D.fresh, R.s2, off]] as [Series, string, number][]) {
      s.est.forEach((e, i) => {
        const cx = x(i) + dx;
        out.push(whisker(cx, y(Math.min(dom[1], e.hi)), y(Math.max(dom[0], e.lo)), y(e.diff), color));
        out.push(ring(cx + (dx < 0 ? -10 : 10), y(s.truth[i]), R.mark));
      });
    }
  } else {
    const x = linear([0.5, 14.5], [left + 4, right - 4]);
    const xt = narrow ? [1, 4, 7, 10, 14] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
    out.push(axis({ scale: x, orient: "bottom", at: top + H, ticks: xt, format: (v) => String(v), title: L.xCal, grid: false }));
    out.push(el("line", { x1: left, x2: right, y1: y(0), y2: y(0), stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    const up: [number, number][] = D.cum.map((c, i) => [x(i + 1), y(c.hi)]), lo: [number, number][] = D.cum.map((c, i) => [x(i + 1), y(c.lo)]);
    out.push(el("path", { d: bandPath(up, lo), fill: R.sut, "fill-opacity": 0.14, stroke: "none" }));
    out.push(el("path", { d: linePath(D.cum.map((c, i) => [x(i + 1), y(c.diff)])), fill: "none", stroke: R.sut, "stroke-width": 2.4 }));
    D.daily.forEach((e, i) => {
      const cx = x(i + 1) - (narrow ? 3 : 5);
      out.push(whisker(cx, y(Math.min(dom[1], e.hi)), y(Math.max(dom[0], e.lo)), y(e.diff), R.s1));
      out.push(ring(x(i + 1) + (narrow ? 5 : 8), y(D.byDay[i]), R.mark));
    });
  }
  const ro = readoutNum(vars(p, lang).read, W - 16, top + H + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;

export default defineFigure({
  name: "c38-novelty",
  title: { en: "The difference over time", zh: "两组之差随时间的变化" },
  labels: { zh: flat(labels.zh), en: flat(labels.en) },
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    calendar: (p) => ({ ...p, view: "calendar" }),
  },
});
