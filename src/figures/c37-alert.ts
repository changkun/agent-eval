// Where to put the limit on a daily online metric (the book's own model; numbers are
// constructed for the illustration). The metric is the judged problem rate: the share of
// graded sessions the judge calls a problem, not corrected for the judge's errors. Its
// baseline is taken as 8%. The judge grades n sampled sessions a day. On live traffic the
// rate itself moves from day to day with the mix of users and requests: each day's rate
// is drawn from a beta distribution with mean 8% and standard deviation 1 point, and the
// day's count of sessions judged a problem is binomial given that rate (so the count is
// beta-binomial). From day 57, the first day of week 9, the mean rises by delta. A true
// rise shows in the judged rate scaled by 1 - FNR - FPR (0.845 at the chapter's error
// rates), so the default rise of 1.7 points stands for a true rise of 2.
// Two alarm rules:
//   one day   the day's rate is above the limit;
//   per week  the rate of the week's 7n graded sessions, checked once a week, is above
//             the limit.
// The limit is the baseline plus z standard deviations of the rule's rate, the standard
// deviation taken from history: binomial noise plus the day-to-day spread (divided by 7
// for a week). For contrast the chart marks the limit at 3 binomial standard deviations
// alone, the formula that ignores the day-to-day spread.
// False alarms per month and the median number of days from the rise to the first alarm
// are computed exactly from the beta-binomial distribution (a week: the sum of seven
// independent days), not simulated: a day's alarm is a fresh draw, so the first alarm
// comes after a geometric number of days (or weeks). The upper chart is one simulated
// stretch of 84 days, chosen to be typical of both rules (see run()); the lower chart is
// the trade-off as z moves.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { logGamma } from "bookkit/figures/lib/stats.ts";
import { beta, betaFromMean, binomial, rng } from "./lib/sim.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const P0 = 0.08, TAU = 0.01, DAYS = 84, CHANGE = 57, CAP = 365;

const labels = {
  zh: {
    n: "每天评分的会话数", rule: "报警规则", z: "界限：几倍标准差（按历史的日间波动算）", delta: "判定的问题率上升（个百分点）",
    day: "单日", week: "按周汇总", all: "全部 2,000",
    yTop: "判定的问题率", xTop: "天", xLow: "每月误报次数", yLow: "上升后第几天报警（中位数）",
    daily: "每天的率（一次模拟）", weekly: "每周的率", limit: "界限", binom: "只按二项分布的 3 倍标准差", alarm: "报警",
    rise: "第 57 天起上升", curveDay: "单日规则", curveWeek: "按周汇总规则", here: "当前界限", binomPt: "二项分布的 3 倍",
    never: "一年内多半不报警",
    offLeft: "圆圈画在左端：每月误报不到 0.001 次", offRight: "圆圈画在右端：每月误报超过 30 次",
    read: "界限 {thr}，即 {z}\u00a0倍按历史算的标准差：每月误报{fa}次，上升 {d}\u00a0个百分点后{det}。同一规则若只按二项分布算 3\u00a0倍标准差，界限是 {thrb}，每月误报{fab}次。",
    detIn: "中位数第 {k}\u00a0天报警", detNever: "一年内报警的机会不到一半",
    describe: "日指标的报警界限（为说明而设）。评审模型判定的问题率平均 8%，每天的值随用户构成上下波动，标准差 1 个百分点；每天评分 {n} 个会话，规则是{rule}，界限 {thr}。每月误报{fa}次；判定的问题率上升 {d} 个百分点后{det}。只按二项分布算 3 倍标准差时界限是 {thrb}，每月误报{fab}次。下图是界限从 1.5 倍到 4 倍标准差移动时，误报与报警快慢的交换。",
  },
  en: {
    n: "Sessions graded per day", rule: "Alarm rule", z: "Limit: standard deviations (from the day-to-day history)", delta: "Rise in judged problem rate (points)",
    day: "One day", week: "Per week", all: "all 2,000",
    yTop: "judged problem rate", xTop: "day", xLow: "false alarms per month", yLow: "day of first alarm after the rise (median)",
    daily: "daily rate (one simulation)", weekly: "weekly rate", limit: "limit", binom: "3 binomial standard deviations only", alarm: "alarm",
    rise: "rise from day 57", curveDay: "one-day rule", curveWeek: "per-week rule", here: "current limit", binomPt: "3 binomial SDs",
    never: "no alarm in a year, more often than not",
    offLeft: "ring at the left edge: under 0.001 false alarms a month", offRight: "ring at the right edge: over 30 false alarms a month",
    read: "Limit {thr}, {z}\u00a0standard deviations from history: {fa} false alarms a month; after a rise of {d} points, {det}. The same rule with 3 binomial standard deviations alone puts the limit at {thrb}, with {fab} false alarms a month.",
    detIn: "the median first alarm comes on day {k}", detNever: "less than an even chance of an alarm within a year",
    describe: "An alarm limit on a daily metric (constructed for the illustration). The judged problem rate, the share of sessions the judge calls a problem, averages 8% and moves from day to day with the mix of users, standard deviation 1 point; {n} sessions are graded a day, the rule is {rule}, the limit {thr}. {fa} false alarms a month; after a rise of {d} points, {det}. With 3 binomial standard deviations alone the limit is {thrb}, with {fab} false alarms a month. The lower chart shows how false alarms trade against speed as the limit moves from 1.5 to 4 standard deviations.",
  },
};

const params = {
  n: {
    kind: "choice", label: { en: labels.en.n, zh: labels.zh.n }, default: 200, control: "buttons",
    options: [
      { value: 50, label: { en: "50", zh: "50" } },
      { value: 200, label: { en: "200", zh: "200" } },
      { value: 1000, label: { en: "1,000", zh: "1,000" } },
      { value: 2000, label: { en: labels.en.all, zh: labels.zh.all } },
    ],
  },
  rule: {
    kind: "choice", label: { en: labels.en.rule, zh: labels.zh.rule }, default: "day", control: "buttons",
    options: [
      { value: "day", label: { en: labels.en.day, zh: labels.zh.day } },
      { value: "week", label: { en: labels.en.week, zh: labels.zh.week } },
    ],
  },
  z: { kind: "range", label: { en: labels.en.z, zh: labels.zh.z }, min: 1.5, max: 4, default: 3, step: 0.1 },
  delta: { kind: "range", label: { en: labels.en.delta, zh: labels.zh.delta }, min: 1, max: 6, default: 1.7, step: 0.1 },
} as const;

type Rule = "day" | "week";
type P = { n: number; rule: Rule; z: number; delta: number };

// The beta-binomial distribution of a day's count, trimmed to where it has mass.
interface Dist { lo: number; pmf: number[] }
const dayCache = new Map<string, Dist>();
function dayDist(n: number, p: number): Dist {
  const key = `${n}:${p}`;
  const hit = dayCache.get(key);
  if (hit) return hit;
  const [a, b] = betaFromMean(p, TAU * TAU / (p * (1 - p)));
  const lB = logGamma(a) + logGamma(b) - logGamma(a + b);
  const lnC = (k: number) => logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
  const all: number[] = [];
  for (let k = 0; k <= n; k++) all.push(Math.exp(lnC(k) + logGamma(k + a) + logGamma(n - k + b) - logGamma(n + a + b) - lB));
  const d = trim(0, all);
  dayCache.set(key, d);
  return d;
}
function trim(lo: number, pmf: number[]): Dist {
  let a = 0, b = pmf.length - 1;
  while (a < b && pmf[a] < 1e-14) a++;
  while (b > a && pmf[b] < 1e-14) b--;
  return { lo: lo + a, pmf: pmf.slice(a, b + 1) };
}
const weekCache = new Map<string, Dist>();
function weekDist(n: number, p: number): Dist {
  const key = `${n}:${p}`;
  const hit = weekCache.get(key);
  if (hit) return hit;
  const d = dayDist(n, p);
  let acc: Dist = { lo: 0, pmf: [1] };
  for (let i = 0; i < 7; i++) {
    const out = new Array<number>(acc.pmf.length + d.pmf.length - 1).fill(0);
    acc.pmf.forEach((x, i2) => { if (x > 1e-16) d.pmf.forEach((y, j) => { out[i2 + j] += x * y; }); });
    acc = trim(acc.lo + d.lo, out);
  }
  weekCache.set(key, acc);
  return acc;
}
// P(count > c).
function above(d: Dist, c: number): number {
  let s = 0;
  d.pmf.forEach((x, i) => { if (d.lo + i > c + 1e-9) s += x; });
  return s;
}

const m = (rule: Rule) => (rule === "week" ? 7 : 1);
const sdHist = (n: number, rule: Rule) => Math.sqrt(P0 * (1 - P0) / (n * m(rule)) + TAU * TAU / m(rule));
const sdBinom = (n: number, rule: Rule) => Math.sqrt(P0 * (1 - P0) / (n * m(rule)));

interface Op { thr: number; fa: number; det: number | null }
// False alarms a month and the median day of the first alarm after the rise, at limit thr.
function operate(n: number, rule: Rule, thr: number, delta: number): Op {
  const p1 = Math.round((P0 + delta) * 1e4) / 1e4;
  const dist = rule === "week" ? weekDist : dayDist;
  const c = thr * n * m(rule);
  const q0 = above(dist(n, P0), c), q1 = above(dist(n, p1), c);
  const fa = (30 / m(rule)) * q0;
  let det: number | null = null;
  if (q1 >= 1 - 1e-12) det = m(rule);
  else if (q1 > 0) {
    const k = Math.ceil(Math.log(0.5) / Math.log(1 - q1));
    det = k * m(rule) <= CAP ? k * m(rule) : null;
  }
  return { thr, fa, det };
}

// One simulated stretch of 84 days at the chosen n and rise. The stretch shown is chosen,
// not the first draw, so that it does not contradict the text: the first seed offset k
// (of 40) whose stretch is typical of both rules at the default limit of 3 standard
// deviations. Typical means no alarm before day 57 under either rule, and for each rule:
// if the exact median day of the first alarm falls within the 28 days shown, the first
// alarm comes between half and twice that median; if not, no alarm in the stretch.
function draw(n: number, delta: number, k: number): number[] {
  const r = rng(3700 + n + Math.round(delta * 10) + 1000 * k);
  const out: number[] = [];
  for (let d = 1; d <= DAYS; d++) {
    const p = d >= CHANGE ? P0 + delta / 100 : P0;
    const [a, b] = betaFromMean(p, TAU * TAU / (p * (1 - p)));
    out.push(binomial(r, n, beta(r, a, b)) / n);
  }
  return out;
}
const weekRates = (data: number[]) => Array.from({ length: DAYS / 7 }, (_, w) => data.slice(w * 7, w * 7 + 7).reduce((s, v) => s + v, 0) / 7);
function typical(n: number, delta: number, data: number[]): boolean {
  const shown = DAYS - CHANGE + 1;
  const thrD = P0 + 3 * sdHist(n, "day"), thrW = P0 + 3 * sdHist(n, "week");
  const weeks = weekRates(data), w0 = (CHANGE - 1) / 7;
  if (data.slice(0, CHANGE - 1).some((v) => v > thrD) || weeks.slice(0, w0).some((v) => v > thrW)) return false;
  const fd = data.findIndex((v, d) => d >= CHANGE - 1 && v > thrD), fw = weeks.findIndex((v, w) => w >= w0 && v > thrW);
  const firstD = fd < 0 ? null : fd - (CHANGE - 2), firstW = fw < 0 ? null : (fw - w0 + 1) * 7;
  const ok = (first: number | null, med: number | null) =>
    med === null || med > shown ? first === null : first !== null && first >= med / 2 && first <= Math.max(2 * med, med + 1);
  return ok(firstD, operate(n, "day", thrD, delta / 100).det) && ok(firstW, operate(n, "week", thrW, delta / 100).det);
}
const runCache = new Map<string, number[]>();
function run(n: number, delta: number): number[] {
  const key = `${n}:${delta}`;
  const hit = runCache.get(key);
  if (hit) return hit;
  let out = draw(n, delta, 0);
  for (let k = 0; k < 40; k++) {
    const d = k === 0 ? out : draw(n, delta, k);
    if (typical(n, delta, d)) { out = d; break; }
  }
  runCache.set(key, out);
  return out;
}

const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
// A count of false alarms a month; in Chinese with its own spaces, so "不到" sits
// against the character before it.
function faText(v: number, lang: Lang): string {
  const s = v < 0.1 ? v.toFixed(2) : v.toFixed(1);
  if (lang === "zh") return v < 0.01 ? "不到 0.01\u00a0" : ` ${s}\u00a0`;
  return v < 0.01 ? "under 0.01" : s;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const here = operate(p.n, p.rule, P0 + p.z * sdHist(p.n, p.rule), p.delta / 100);
  const b = operate(p.n, p.rule, P0 + 3 * sdBinom(p.n, p.rule), p.delta / 100);
  return {
    n: p.n.toLocaleString("en-US"), rule: p.rule === "week" ? L.week : L.day,
    thr: pct1(here.thr), z: p.z.toFixed(1), fa: faText(here.fa, lang), d: String(Math.round(p.delta * 10) / 10),
    det: here.det === null ? L.detNever : tpl(L.detIn, { k: here.det }),
    thrb: pct1(b.thr), fab: faText(b.fa, lang),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480, p = st.p;
  const out: string[] = [];
  const data = run(p.n, p.delta);
  const thr = P0 + p.z * sdHist(p.n, p.rule), thrB = P0 + 3 * sdBinom(p.n, p.rule);
  const weekly = p.rule === "week";
  const weeks = weekRates(data);
  const alarms = weekly ? weeks.map((v, w) => (v > thr ? w : -1)).filter((w) => w >= 0) : data.map((v, d) => (v > thr ? d : -1)).filter((d) => d >= 0);

  // Legend for the upper chart.
  const items = [
    { kind: "dot" as const, color: C.ink3, label: L.daily },
    ...(weekly ? [{ kind: "line" as const, color: R.sut, label: L.weekly, width: 2.4 }] : []),
    { kind: "dash" as const, color: R.mark, label: L.limit, width: 1.8 },
    { kind: "dash" as const, color: C.ink3, label: L.binom, width: 1.2, dash: "2 3" },
    { kind: "line" as const, color: R.fail, label: L.alarm, width: 3 },
  ];
  const lg = legend(8, 14, W - 16, items);
  out.push(lg.svg);

  // Upper chart: the 84 days.
  const top = 14 + lg.height + 18, H = narrow ? 170 : 190;
  const vmax = Math.max(thr, thrB, ...data);
  const ymax = Math.ceil((vmax + 0.005) * 20) / 20;
  const y = linear([0, ymax], [top + H, top]);
  const step = ymax > 0.3 ? 0.1 : 0.05;
  const yticks: number[] = [];
  for (let v = 0; v <= ymax + 1e-9; v += step) yticks.push(Math.round(v * 100) / 100);
  const fmtP = (v: number) => `${Math.round(v * 100)}%`;
  const left = titledLeft({ scale: y, ticks: yticks, format: fmtP }, narrow ? 46 : 52), right = W - 12;
  const x = linear([0.5, DAYS + 0.5], [left + 4, right - 4]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: yticks, format: fmtP, title: L.yTop }));
  out.push(axis({ scale: x, orient: "bottom", at: top + H, ticks: [1, 15, 29, 43, 57, 71, 84], format: (v) => String(v), title: L.xTop, grid: false }));
  // The rise: a rule at day 56.5 and its label in the band above the plot.
  const xr = x(CHANGE - 0.5);
  out.push(el("line", { x1: xr, x2: xr, y1: top, y2: top + H, stroke: C.ink3, "stroke-width": 1.2 }));
  out.push(text(xr - 4, top - 6, L.rise, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));
  // Alarms: short red ticks along the top edge of the plot.
  for (const a of alarms) {
    const [x0, x1] = weekly ? [x(a * 7 + 0.5), x(a * 7 + 7.5)] : [x(a + 0.6), x(a + 1.4)];
    out.push(el("line", { x1: x0, x2: x1, y1: top + 2, y2: top + 2, stroke: R.fail, "stroke-width": 3 }));
  }
  data.forEach((v, d) => out.push(el("circle", { cx: x(d + 1), cy: y(v), r: narrow ? 1.8 : 2.2, fill: C.ink3, opacity: weekly ? 0.55 : 0.9 })));
  if (weekly) weeks.forEach((v, w) => out.push(el("line", { x1: x(w * 7 + 0.5), x2: x(w * 7 + 7.5), y1: y(v), y2: y(v), stroke: R.sut, "stroke-width": 2.4 })));
  out.push(el("line", { x1: left, x2: right, y1: y(thrB), y2: y(thrB), stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "2 3" }));
  out.push(el("line", { x1: left, x2: right, y1: y(thr), y2: y(thr), stroke: R.mark, "stroke-width": 1.8, "stroke-dasharray": "6 4" }));

  // Lower chart: the trade-off as z moves, both rules, at this n and rise.
  const top2 = top + H + 56;
  const H2 = narrow ? 150 : 170;
  const lg2 = legend(8, top2, W - 16, [
    { kind: "line" as const, color: R.s1, label: L.curveDay, width: 2 },
    { kind: "line" as const, color: R.s2, label: L.curveWeek, width: 2 },
    { kind: "ring" as const, color: R.mark, label: L.here },
    { kind: "dot" as const, color: C.ink2, label: L.binomPt },
  ]);
  out.push(lg2.svg);
  const t2 = top2 + lg2.height + 10;
  // The domain starts below 1 so that a first alarm on day 1 sits above the axis line.
  const yl = log([0.7, CAP], [t2 + H2, t2]);
  const lticks = [1, 7, 30, 90, 365];
  const left2 = titledLeft({ scale: yl, ticks: lticks, format: (v) => String(v) }, narrow ? 46 : 52);
  const xl = log([0.001, 30], [left2 + 4, right - 4]);
  const xticks = [0.001, 0.01, 0.1, 1, 10];
  out.push(axis({ scale: yl, orient: "left", at: left2, span: [left2, right], ticks: lticks, format: (v) => String(v), title: L.yLow }));
  out.push(axis({ scale: xl, orient: "bottom", at: t2 + H2, ticks: xticks, format: (v) => (v < 0.01 ? "0.001" : v < 0.1 ? "0.01" : String(v)), title: L.xLow, grid: false }));
  const FA_MIN = 0.001, FA_MAX = 30;
  const inside = (o: Op) => o.det !== null && o.fa >= FA_MIN && o.fa <= FA_MAX;
  for (const rule of ["day", "week"] as Rule[]) {
    const pts: [number, number][] = [];
    for (let z = 1.5; z <= 4.0001; z += 0.05) {
      const o = operate(p.n, rule, P0 + z * sdHist(p.n, rule), p.delta / 100);
      if (inside(o)) pts.push([xl(o.fa), yl(o.det as number)]);
    }
    if (pts.length > 1) out.push(el("path", { d: linePath(pts), fill: "none", stroke: rule === "day" ? R.s1 : R.s2, "stroke-width": p.rule === rule ? 2.4 : 1.4, opacity: p.rule === rule ? 1 : 0.7 }));
  }
  const ob = operate(p.n, p.rule, thrB, p.delta / 100);
  if (inside(ob)) out.push(el("circle", { cx: xl(ob.fa), cy: yl(ob.det as number), r: 3.6, fill: C.ink2, stroke: C.paper, "stroke-width": 1.5 }));
  const oh = operate(p.n, p.rule, thr, p.delta / 100);
  // The current limit: "never" only when the median first alarm is beyond a year; a false
  // alarm rate off the x scale puts the ring at that edge with a note. The note sits in the
  // top-right corner, which the curves never reach (slow detection goes with few false
  // alarms).
  if (oh.det === null) out.push(text(right, t2 + 12, L.never, { "font-size": TYPE.small, "text-anchor": "end", fill: R.mark }));
  else {
    const off = oh.fa < FA_MIN ? -1 : oh.fa > FA_MAX ? 1 : 0;
    const cx = off < 0 ? xl(FA_MIN) + 6 : off > 0 ? xl(FA_MAX) - 6 : xl(oh.fa);
    out.push(el("circle", { cx, cy: yl(oh.det), r: 5.5, fill: "none", stroke: R.mark, "stroke-width": 2.2 }));
    if (off !== 0) out.push(text(right, t2 + 12, off < 0 ? L.offLeft : L.offRight, { "font-size": TYPE.small, "text-anchor": "end", fill: R.mark }));
  }

  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 16, t2 + H2 + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;

export default defineFigure({
  name: "c37-alert",
  title: { en: "Where to put the limit on a daily metric", zh: "日指标的报警界限放在哪里" },
  labels: { zh: flat(labels.zh), en: flat(labels.en) },
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    binomial: (p) => ({ ...p, n: 2000 }),
    week: (p) => ({ ...p, rule: "week" }),
  },
});
