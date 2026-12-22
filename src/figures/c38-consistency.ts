// Offline scores against online results for the seven configurations of the travel
// project, from the book's simulated session data (data/online, screening.csv: each new
// user is assigned at random to one configuration and keeps it for two weeks).
// Left (or upper) panel: the offline success rate from data/travel (main design,
// simulated user U1, interrupted trials and the three found defective tasks left out), the mean
// of per-task means with a t interval over tasks; or reweighted to the online mix of request categories, the
// domain rates weighted by each category's online share, with a stratified normal
// interval (variance sum over domains of share^2 * s_d^2 / n_d).
// Right (or lower) panel: the online rate per session, success (booked and not cancelled
// within 7 days) or booked, with a user-clustered interval (delta method).
// Rows keep the order of the offline panel, so a configuration whose online rank differs
// stands out as a dot out of line; the readout names every configuration whose rank moves
// by two places or more (equal values share a rank), the mean half-width of each column's
// intervals, within which ranks cannot be told apart, and Spearman's rank correlation of
// the two columns (ties take the average rank) with its approximate interval
// (online.py consistency --exclude T43,T60,T06 prints the same numbers).
// The relation between the two columns is the one the generator sets; the figure is for
// practising the calculation, not evidence about real users.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { g, svg, text } from "bookkit/figures/lib/svg.ts";
import { TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { forest, type IntervalRow } from "./lib/charts.ts";
import { readoutNum, tQuantile } from "./lib/intervals.ts";
import { CATEGORIES, CONFIGS, offlineByConfig, offlineExcluded, online, ratioByCluster, spearman } from "./lib/online.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    off: "离线分数", on: "线上结果",
    offRaw: "离线成功率", offW: "按线上构成加权",
    onS: "成功（7 天内未取消）", onB: "订成",
    tOffRaw: "离线成功率（按任务的 95% 区间）", tOffW: "离线成功率，按线上构成加权（95% 区间）",
    tOnS: "线上成功率（按用户聚类的 95% 区间）", tOnB: "线上订成率（按用户聚类的 95% 区间）",
    read: "两栏的行都按离线分数排列。名次变了两位以上的：{moves}。离线区间的半宽平均约 {hOff} 个百分点，线上约 {hOn} 个，相差不到这么多的名次分不清。离线与线上的秩相关 {r}（并列取平均名次），近似 95% 区间 {lo} 到 {hi}：只有 7 个配置，这个区间几乎什么也排除不了。这份数据的离线与线上关系是生成程序设定的（随书模拟数据）。",
    describe: "随书模拟数据中七个配置的{off}与{on}，各带 95% 区间，行按离线分数排列。离线与线上的秩相关 {r}，近似 95% 区间 {lo} 到 {hi}。M1-H2 离线{offM1H2}，线上{onM1H2}；M3-H2 离线{offM3H2}，线上{onM3H2}。离线区间的半宽平均约 {hOff} 个百分点，线上约 {hOn} 个，相差不到这么多的名次分不清。这份数据的离线与线上关系是生成程序设定的，不能说明真实用户会怎样。",
  },
  en: {
    off: "Offline score", on: "Online result",
    offRaw: "offline success rate", offW: "reweighted to the online mix",
    onS: "success (not canceled in 7 days)", onB: "booked",
    tOffRaw: "Offline success rate (95% interval over tasks)", tOffW: "Offline success rate reweighted to the online mix (95% interval)",
    tOnS: "Online success rate (95% interval clustered by user)", tOnB: "Online booking rate (95% interval clustered by user)",
    read: "Both columns keep the order of the offline score. Ranks that move by two places or more: {moves}. The offline intervals have a mean half-width of about {hOff} points, the online ones about {hOn}; ranks closer than that cannot be told apart. Rank correlation of offline and online {r} (ties take the average rank), approximate 95% interval {lo} to {hi}: with 7 configurations the interval rules out almost nothing. The relation between offline and online in this data is set by the generator (companion simulated data).",
    describe: "The {off} and {on} of seven configurations in the companion simulated data, each with a 95% interval, rows in the order of the offline score. Rank correlation {r}, approximate 95% interval {lo} to {hi}. M1-H2 ranks {offM1H2} offline and {onM1H2} online; M3-H2 ranks {offM3H2} offline and {onM3H2} online. The offline intervals have a mean half-width of about {hOff} points, the online ones about {hOn}; ranks closer than that cannot be told apart. The relation is set by the generator and says nothing about real users.",
  },
};

const params = {
  off: {
    kind: "choice", label: { en: labels.en.off, zh: labels.zh.off }, default: "raw", control: "buttons",
    options: [
      { value: "raw", label: { en: labels.en.offRaw, zh: labels.zh.offRaw } },
      { value: "weighted", label: { en: labels.en.offW, zh: labels.zh.offW } },
    ],
  },
  on: {
    kind: "choice", label: { en: labels.en.on, zh: labels.zh.on }, default: "success", control: "buttons",
    options: [
      { value: "success", label: { en: labels.en.onS, zh: labels.zh.onS } },
      { value: "booked", label: { en: labels.en.onB, zh: labels.zh.onB } },
    ],
  },
} as const;

type P = { off: "raw" | "weighted"; on: "success" | "booked" };
interface Est { rate: number; lo: number; hi: number }

let cache: { off: Record<string, Est>; offW: Record<string, Est>; success: Record<string, Est>; booked: Record<string, Est> } | undefined;
function data() {
  if (cache) return cache;
  const rows = online().screening.rows;
  const mix = CATEGORIES.map((c) => rows.filter((r) => r.category === c).length / rows.length);
  const raw = offlineByConfig(tQuantile, offlineExcluded());
  const off: Record<string, Est> = {}, offW: Record<string, Est> = {}, success: Record<string, Est> = {}, booked: Record<string, Est> = {};
  for (const c of CONFIGS) {
    const o = raw[c];
    off[c] = { rate: o.rate, lo: o.lo, hi: o.hi };
    const w = CATEGORIES.reduce((s, _, k) => s + mix[k] * o.by[k], 0);
    const v = CATEGORIES.reduce((s, _, k) => s + mix[k] ** 2 * o.byVar[k], 0);
    offW[c] = { rate: w, lo: w - 1.959964 * Math.sqrt(v), hi: w + 1.959964 * Math.sqrt(v) };
    const mine = rows.filter((r) => r.config === c);
    success[c] = ratioByCluster(mine.map((r) => ({ user: r.user, y: r.success })));
    booked[c] = ratioByCluster(mine.map((r) => ({ user: r.user, y: r.booked })));
  }
  return (cache = { off, offW, success, booked });
}

// Rank 1 = highest; values within 1e-9 share the better rank (1, 2, 3, 3, 5, ...).
const TOL = 1e-9;
const ranks = (vals: Record<string, number>): Record<string, number> =>
  Object.fromEntries(CONFIGS.map((c) => [c, 1 + CONFIGS.filter((k) => vals[k] - vals[c] > TOL).length]));
const tied = (vals: Record<string, number>, c: string): boolean => CONFIGS.some((k) => k !== c && Math.abs(vals[k] - vals[c]) <= TOL);

function compute(p: P) {
  const D = data();
  const X = p.off === "raw" ? D.off : D.offW, Y = p.on === "success" ? D.success : D.booked;
  const vx = Object.fromEntries(CONFIGS.map((c) => [c, X[c].rate])), vy = Object.fromEntries(CONFIGS.map((c) => [c, Y[c].rate]));
  const rx = ranks(vx), ry = ranks(vy);
  const order = [...CONFIGS].sort((a, b) => rx[a] - rx[b]);
  const sp = spearman(CONFIGS.map((c) => X[c].rate), CONFIGS.map((c) => Y[c].rate));
  const half = (E: Record<string, Est>) => CONFIGS.reduce((s, k) => s + (E[k].hi - E[k].lo) / 2, 0) / CONFIGS.length;
  return { X, Y, vx, vy, rx, ry, order, sp, hX: half(X), hY: half(Y) };
}

// A configuration's rank in one column, "第 3" or "并列第 3" ("3", "3 (tied)").
function rank(c: ReturnType<typeof compute>, k: string, side: "x" | "y", lang: Lang): string {
  const r = side === "x" ? c.rx[k] : c.ry[k], t = tied(side === "x" ? c.vx : c.vy, k);
  return lang === "zh" ? `${t ? "并列" : ""}第 ${r}` : `${r}${t ? " (tied)" : ""}`;
}

// Configurations whose rank moves by two places or more, largest move first.
function moves(c: ReturnType<typeof compute>, lang: Lang): string {
  const ms = CONFIGS.filter((k) => Math.abs(c.rx[k] - c.ry[k]) >= 2)
    .sort((a, b) => Math.abs(c.rx[b] - c.ry[b]) - Math.abs(c.rx[a] - c.ry[a]) || c.rx[a] - c.rx[b]);
  return lang === "zh"
    ? ms.map((k) => `${k} 离线${rank(c, k, "x", lang)}、线上${rank(c, k, "y", lang)}`).join("；")
    : ms.map((k) => `${k} (${rank(c, k, "x", lang)} offline, ${rank(c, k, "y", lang)} online)`).join("; ");
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], c = compute(p);
  const f = (v: number) => (v < 0 ? `−${Math.abs(v).toFixed(2)}` : v.toFixed(2));
  return {
    off: p.off === "raw" ? L.offRaw : L.offW, on: p.on === "success" ? L.onS : L.onB,
    r: f(c.sp.r), lo: f(c.sp.lo), hi: f(c.sp.hi), hOff: Math.round(c.hX * 100), hOn: Math.round(c.hY * 100),
    moves: moves(c, lang),
    offM1H2: rank(c, "M1-H2", "x", lang), onM1H2: rank(c, "M1-H2", "y", lang), offM3H2: rank(c, "M3-H2", "x", lang), onM3H2: rank(c, "M3-H2", "y", lang),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const c = compute(p);
  const side = W >= 640;
  const pw = side ? (W - 24) / 2 : W;
  const out: string[] = [];
  const panel = (vals: Record<string, Est>, title: string, x0: number, y0: number, domain: [number, number], color: string) => {
    const items: IntervalRow[] = c.order.map((cfg) => ({ label: cfg, est: vals[cfg].rate, lo: vals[cfg].lo, hi: vals[cfg].hi, color }));
    const head = text(8, y0 + 12, title, { "font-size": TYPE.small, class: "fig-t-strong" });
    const f = forest(items, { w: pw, top: y0 + 22, domain, format: (v) => `${Math.round(v * 100)}%`, gutter: 70, noteGutter: 22, rowH: 28 });
    out.push(g({ transform: `translate(${x0},0)` }, head, f.svg));
    return f.end;
  };
  const e1 = panel(c.X, p.off === "raw" ? L.tOffRaw : L.tOffW, 0, 0, [0.1, 0.65], R.s1);
  const e2 = panel(c.Y, p.on === "success" ? L.tOnS : L.tOnB, side ? pw + 24 : 0, side ? 0 : e1 + 8, [0.3, 0.6], R.s2);
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 16, Math.max(e1, e2) + 14);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;

export default defineFigure({
  name: "c38-consistency",
  title: { en: "Offline scores against online results", zh: "离线分数与线上结果" },
  labels: { zh: flat(labels.zh), en: flat(labels.en) },
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    weighted: (p) => ({ ...p, off: "weighted" }),
    booked: (p) => ({ ...p, on: "booked" }),
  },
});
