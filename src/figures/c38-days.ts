// How many days of traffic an online experiment needs to detect a difference (the book's
// own model; numbers constructed for the illustration). Traffic is split evenly between
// two arms; the baseline success rate is 50%. Sessions per arm to detect p against
// p + delta, two-sided 5% and 80% power, by the normal approximation for two independent
// proportions:
//   n = (1.960 + 0.842)^2 * (p(1 - p) + (p + delta)(1 - p - delta)) / delta^2.
// Randomised by session, sessions are close to independent and n is the answer.
// Randomised by user, n is multiplied by the design effect 1 + (m - 1) rho, with m the
// sessions per user weighted by sessions (sum n_i^2 / sum n_i) and rho the correlation of
// two sessions of one user (chapter 15). Days = 2 n / sessions per day. The grey line is
// the seven-day floor: every weekday once. With m = 1 or rho = 0 the design effect is 1
// and the two curves coincide: the by-session curve is then drawn dashed on top, its ring
// inside the by-user ring, and the readout says so.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const P0 = 0.5, ZSUM = 1.959964 + 0.841621, FLOOR = 7, DMIN = 0.5, DMAX = 5, YMIN = 0.1, YMAX = 1000;

const labels = {
  zh: {
    perDay: "每天的会话数（两组合计）", rho: "同一用户两个会话结果的相关 ρ", m: "每个用户的会话数 m（按会话数加权）", delta: "要检出的差（个百分点）",
    x: "要检出的差（个百分点）", y: "需要的天数",
    bySession: "按会话分配", byUser: "按用户分配", floor: "至少 7 天",
    read: "检出 {d} 个百分点：每组需要 {n} 个会话。按会话分配{t1}；按用户分配时设计效应 1 + ({m} − 1) × {rho} = {de}，{t2}。{same}{floor}",
    floorNote: "不足 7 天的按 7 天计。", noFloor: "",
    sameNote: "设计效应是 1，两条线重合（虚线是按会话分配）。", notSame: "",
    describe: "检出一个差需要多少天的流量（为说明而设：成功率 50% 左右，每天 {perDay} 个会话，两组各一半，双侧 5%，80% 功效）。检出 {d} 个百分点，每组需要 {n} 个会话；按会话分配{t1}，按用户分配时设计效应 {de}，{t2}。差越小，天数按差的平方增长；不足 7 天的也要跑满 7 天。",
  },
  en: {
    perDay: "Sessions per day (both arms)", rho: "Correlation ρ of two sessions of one user", m: "Sessions per user m (weighted by sessions)", delta: "Difference to detect (points)",
    x: "difference to detect (points)", y: "days needed",
    bySession: "by session", byUser: "by user", floor: "at least 7 days",
    read: "To detect {d} points: {n} sessions per arm. By session, {t1}; by user the design effect is 1 + ({m} − 1) × {rho} = {de}, {t2}. {same}{floor}",
    floorNote: "Fewer than 7 days count as 7.", noFloor: "",
    sameNote: "The design effect is 1, so the two curves coincide (dashed: by session). ", notSame: "",
    describe: "How many days of traffic it takes to detect a difference (set for illustration: success rate near 50%, {perDay} sessions a day split evenly, two-sided 5%, 80% power). To detect {d} points takes {n} sessions per arm; by session {t1}, by user, with design effect {de}, {t2}. The days grow with the inverse square of the difference; under 7 days still means 7.",
  },
};

const params = {
  perDay: {
    kind: "choice", label: { en: labels.en.perDay, zh: labels.zh.perDay }, default: 2000, control: "buttons",
    options: [
      { value: 500, label: { en: "500", zh: "500" } },
      { value: 2000, label: { en: "2,000", zh: "2,000" } },
      { value: 10000, label: { en: "10,000", zh: "10,000" } },
    ],
  },
  delta: { kind: "range", label: { en: labels.en.delta, zh: labels.zh.delta }, min: 0.5, max: 5, default: 2, step: 0.5 },
  rho: { kind: "range", label: { en: labels.en.rho, zh: labels.zh.rho }, min: 0, max: 0.3, default: 0.09, step: 0.01 },
  m: { kind: "range", label: { en: labels.en.m, zh: labels.zh.m }, min: 1, max: 30, default: 3.6, step: 0.2 },
} as const;

type P = { perDay: number; delta: number; rho: number; m: number };

const perArm = (d: number) => { const q = P0 + d; return (ZSUM ** 2 * (P0 * (1 - P0) + q * (1 - q))) / (d * d); };
const deff = (p: P) => 1 + (p.m - 1) * p.rho;
const same = (de: number) => Math.abs(de - 1) < 1e-9;
const days = (d: number, de: number, perDay: number) => (2 * perArm(d) * de) / perDay;

const num = (t: number) => (t < 10 ? t.toFixed(1) : Math.round(t).toLocaleString("en-US"));
const fmtDays = (t: number) => (t < 1 ? "不到 1 天" : `约 ${num(t)} 天`);
const fmtDaysEn = (t: number) => (t < 1 ? "under 1 day" : `about ${num(t)} days`);

function vars(p: P, lang: Lang) {
  const L = labels[lang], d = p.delta / 100, de = deff(p);
  const t1 = days(d, 1, p.perDay), t2 = days(d, de, p.perDay);
  const f = lang === "zh" ? fmtDays : fmtDaysEn;
  return {
    perDay: p.perDay.toLocaleString("en-US"), d: String(p.delta), n: Math.ceil(perArm(d) - 1e-9).toLocaleString("en-US"),
    t1: f(t1), t2: f(t2), m: p.m.toFixed(1), rho: p.rho.toFixed(2), de: de.toFixed(2),
    floor: Math.min(t1, t2) < FLOOR ? L.floorNote : L.noFloor,
    same: same(de) ? L.sameNote : L.notSame,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480, p = st.p;
  const out: string[] = [];
  const de = deff(p);
  const lg = legend(8, 14, W - 16, [
    { kind: "line" as const, color: R.s1, label: L.bySession, width: 2.2 },
    { kind: "line" as const, color: R.s2, label: L.byUser, width: 2.2 },
    { kind: "line" as const, color: C.ink3, label: L.floor, width: 1.4 },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 12, H = narrow ? 220 : 250;
  const y = log([YMIN, YMAX], [top + H, top]);
  const yticks = [0.1, 1, 7, 30, 100, 365, 1000];
  const left = titledLeft({ scale: y, ticks: yticks, format: (v) => v.toLocaleString("en-US") }, narrow ? 46 : 52), right = W - 14;
  const x = linear([DMIN, DMAX], [left + 4, right - 4]);
  const xticks = narrow ? [1, 2, 3, 4, 5] : [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: yticks, format: (v) => v.toLocaleString("en-US"), title: L.y }));
  out.push(axis({ scale: x, orient: "bottom", at: top + H, ticks: xticks, format: (v) => String(v), title: L.x, grid: false }));
  const clampY = (t: number) => y(Math.min(YMAX, Math.max(YMIN, t)));
  out.push(el("line", { x1: left, x2: right, y1: y(FLOOR), y2: y(FLOOR), stroke: C.ink3, "stroke-width": 1.4 }));
  // By user first, by session on top (dashed when the two coincide).
  const one = same(de);
  for (const [dEff, color, dash] of [[de, R.s2, false], [1, R.s1, one]] as [number, string, boolean][]) {
    const pts: [number, number][] = [];
    for (let v = DMIN; v <= DMAX + 1e-9; v += 0.05) {
      const t = days(v / 100, dEff, p.perDay);
      if (t <= YMAX) pts.push([x(v), clampY(t)]);
    }
    if (pts.length > 1) out.push(el("path", { d: linePath(pts), fill: "none", stroke: color, "stroke-width": 2.2, ...(dash ? { "stroke-dasharray": "6 5" } : {}) }));
  }
  // The chosen difference: a rule and a ring on each curve.
  const xd = x(p.delta);
  out.push(el("line", { x1: xd, x2: xd, y1: top, y2: top + H, stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "3 3" }));
  for (const [dEff, color, r] of [[de, R.s2, one ? 8 : 5], [1, R.s1, 5]] as [number, string, number][]) {
    const t = days(p.delta / 100, dEff, p.perDay);
    if (t <= YMAX && t >= YMIN) out.push(el("circle", { cx: xd, cy: y(t), r, fill: C.paper, stroke: color, "stroke-width": 2.2 }));
  }
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 16, top + H + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;

export default defineFigure({
  name: "c38-days",
  title: { en: "Days of traffic to detect a difference", zh: "检出一个差要多少天的流量" },
  labels: { zh: flat(labels.zh), en: flat(labels.en) },
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    coding: (p) => ({ ...p, m: 30 }),
    one: (p) => ({ ...p, delta: 1 }),
  },
});
