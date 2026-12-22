// What three ways of choosing 200 sessions a day for the judge can tell (simulated data,
// the book's own model, not the companion dataset). The travel assistant serves 2,000
// agent sessions a day. A risk signal (a long session, a user who says the same thing
// twice, a request for a person) flags each session with probability 0.2; a flagged session
// has a problem with probability 0.25, any other session with probability 0.0375, so 8%
// of all sessions have a problem and 37.5% of the problems are in sessions the signal
// does not flag. Every simulated day draws the flagged count, the problems in each
// stratum, and then three samples without replacement:
//   random      200 of the day's 2,000 sessions;
//   risk only   200 of the flagged sessions;
//   stratified  100 of the flagged and 100 of the others; the weighted estimate gives
//               each stratum its share of the day's sessions (the inverse of each
//               session's chance of being drawn).
// The judge is taken as correct here; its errors are the next section's subject.
// Left: the day's estimated problem rate over 1,000 simulated days, as histograms, with
// the true rate as a dashed segment in each band; estimates of the overall rate are in
// the system color, rates that answer another question in grey. Right: problems read
// per day, the mean split by stratum, and a whisker over 95% of the days.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { binomial, quantile, rng, type Rng } from "./lib/sim.ts";
import { numWidth } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N = 2000, W_FLAG = 0.2, P_FLAG = 0.25, P_REST = 0.0375, DAYS = 1000, SEED = 37;
const TRUE_RATE = W_FLAG * P_FLAG + (1 - W_FLAG) * P_REST;

const labels = {
  zh: {
    left: "每天估计的问题会话率", right: "每天读到的问题会话",
    xLeft: "估计的问题会话率", xRight: "个",
    est: [
      "随机 200 个：直接算",
      "只抽风险层 200 个：直接算",
      "分层 100 + 100：不加权",
      "分层 100 + 100：按抽样概率加权",
    ],
    found: ["随机 200 个", "只抽风险层 200 个", "分层 100 + 100"],
    range: "{lo} 到 {hi}",
    mean: "平均 {all} 个，其余会话里 {rest} 个",
    truth: "真实的率 {p}", flagged: "风险层里的", rest: "其余会话里的", spread: "95% 的日子",
    describe: "三种每天抽 200 个会话交给评审模型的办法，在 1,000 个模拟日上的结果（模拟数据）。每天 2,000 个会话，真实的问题会话率 {p}。随机抽 200 个，直接算出的率落在 {r0}；只抽风险信号标出的会话，直接算出的率落在 {r1}，它只代表风险层；分层各抽 100 个，不加权落在 {r2}，按抽样概率加权落在 {r3}。每天读到的问题会话：随机平均 {f0} 个，其中风险信号没标出的 {m0} 个；只抽风险层平均 {f1} 个，没标出的 0 个；分层平均 {f2} 个，没标出的 {m2} 个。",
  },
  en: {
    left: "Problem session rate estimated each day", right: "Problem sessions read each day",
    xLeft: "estimated problem session rate", xRight: "sessions",
    est: [
      "random 200: plain rate",
      "risk stratum only, 200: plain rate",
      "stratified 100 + 100: unweighted",
      "stratified 100 + 100: weighted",
    ],
    found: ["random 200", "risk stratum only, 200", "stratified 100 + 100"],
    range: "{lo} to {hi}",
    mean: "mean {all}, {rest} from the rest",
    truth: "true rate {p}", flagged: "from the risk stratum", rest: "from the rest", spread: "95% of days",
    describe: "Three ways of sending 200 sessions a day to the judge model, over 1,000 simulated days (simulated data). 2,000 sessions a day, true problem session rate {p}. A random 200 gives a plain rate within {r0}; sampling only the sessions the risk signal flags gives a plain rate within {r1}, which describes the risk stratum only; stratified, 100 from each stratum, gives {r2} unweighted and {r3} weighted by inclusion probability. Problem sessions read per day: random, mean {f0}, {m0} of them unflagged; risk stratum only, mean {f1}, none unflagged; stratified, mean {f2}, {m2} unflagged.",
  },
};

type P = Record<string, never>;

// Draw m of a population (a, b, rest) without replacement; return how many a's and b's.
function draw(r: Rng, m: number, a: number, b: number, total: number): [number, number] {
  let ka = 0, kb = 0;
  for (let i = 0; i < m && total > 0; i++, total--) {
    const u = r() * total;
    if (u < a) { ka++; a--; } else if (u < a + b) { kb++; b--; }
  }
  return [ka, kb];
}

interface Sim { est: number[][]; found: number[][]; rest: number[][] }
let cache: Sim | null = null;
function simulate(): Sim {
  if (cache) return cache;
  const r = rng(SEED);
  const est: number[][] = [[], [], [], []], found: number[][] = [[], [], []], rest: number[][] = [[], [], []];
  for (let d = 0; d < DAYS; d++) {
    const n1 = binomial(r, N, W_FLAG), n2 = N - n1;
    const k1 = binomial(r, n1, P_FLAG), k2 = binomial(r, n2, P_REST);
    const [ra, rb] = draw(r, 200, k1, k2, N);
    est[0].push((ra + rb) / 200); found[0].push(ra + rb); rest[0].push(rb);
    const m = Math.min(200, n1);
    const [oa] = draw(r, m, k1, 0, n1);
    est[1].push(oa / m); found[1].push(oa); rest[1].push(0);
    const [sa] = draw(r, 100, k1, 0, n1), [, sb] = draw(r, 100, 0, k2, n2);
    est[2].push((sa + sb) / 200);
    est[3].push((n1 / N) * (sa / 100) + (n2 / N) * (sb / 100));
    found[2].push(sa + sb); rest[2].push(sb);
  }
  return (cache = { est, found, rest });
}

const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;
const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const VALID = [true, false, false, true];

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  const W = st.w;
  const sim = simulate();
  const wide = W >= 640;
  const pad = 8, gap = 32;
  const blockW = wide ? Math.floor((W - 2 * pad - gap) * 0.58) : W - 2 * pad;
  const block2W = wide ? W - 2 * pad - gap - blockW : W - 2 * pad;
  const out: string[] = [];

  // Block 1: one histogram band per estimate.
  const bx = pad;
  let y = 4;
  out.push(text(bx, y + 12, L.left, { "font-size": TYPE.body, class: "fig-t-strong" }));
  y += 22;
  const sx = linear([0, 0.35], [bx + 4, bx + blockW - 6]);
  const BAND = 28;
  const bin = 0.005;
  for (let i = 0; i < 4; i++) {
    const xs = sim.est[i];
    const lo = quantile(xs, 0.025), hi = quantile(xs, 0.975);
    const range = tpl(L.range, { lo: pct1(lo), hi: pct1(hi) });
    const label = L.est[i];
    const fitsOne = numWidth(label, TYPE.small) + numWidth(range, TYPE.small) + 16 <= blockW;
    out.push(text(bx, y + 11, label, { "font-size": TYPE.small }));
    if (fitsOne) out.push(text(bx + blockW, y + 11, range, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num fig-t-muted" }));
    else { y += 15; out.push(text(bx + blockW, y + 11, range, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num fig-t-muted" })); }
    y += 16;
    // Histogram with bins of half a point.
    const counts = new Map<number, number>();
    for (const v of xs) { const b = Math.round(v / bin); counts.set(b, (counts.get(b) ?? 0) + 1); }
    const maxC = Math.max(...counts.values());
    const base = y + BAND;
    const color = VALID[i] ? R.sut : C.ink3;
    const bw = Math.max(1, sx(bin) - sx(0) - 0.6);
    for (const [b, c] of counts) {
      const h = (c / maxC) * (BAND - 4);
      out.push(el("rect", { x: sx(b * bin) - bw / 2, y: base - h, width: bw, height: h, fill: color, opacity: VALID[i] ? 0.85 : 0.6 }));
    }
    out.push(el("line", { x1: sx(0), y1: base, x2: sx(0.35), y2: base, stroke: C.rule, "stroke-width": 1 }));
    out.push(el("line", { x1: sx(TRUE_RATE), y1: y, x2: sx(TRUE_RATE), y2: base, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    y = base + 10;
  }
  out.push(axis({ scale: sx, orient: "bottom", at: y, ticks: [0, 0.1, 0.2, 0.3], format: (v) => `${Math.round(v * 100)}%`, grid: false }));
  y += 22;
  // The key under the axis: the dashed true rate.
  out.push(el("line", { x1: bx, y1: y + 7, x2: bx + 18, y2: y + 7, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(text(bx + 24, y + 11, tpl(L.truth, { p: pct1(TRUE_RATE) }), { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 20;
  const end1 = y;

  // Block 2: problems read per day.
  const cx = wide ? pad + blockW + gap : pad;
  y = wide ? 4 : end1 + 18;
  out.push(text(cx, y + 12, L.right, { "font-size": TYPE.body, class: "fig-t-strong" }));
  y += 22;
  const fx = linear([0, 65], [cx + 4, cx + block2W - 6]);
  const BAR = 13;
  for (let i = 0; i < 3; i++) {
    const all = mean(sim.found[i]), rest = mean(sim.rest[i]);
    const lo = quantile(sim.found[i], 0.025), hi = quantile(sim.found[i], 0.975);
    out.push(text(cx, y + 11, L.found[i], { "font-size": TYPE.small }));
    y += 15;
    out.push(text(cx, y + 11, tpl(L.mean, { all: all.toFixed(1), rest: rest.toFixed(1) }), { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
    y += 18;
    out.push(el("rect", { x: fx(0), y, width: fx(all - rest) - fx(0), height: BAR, fill: R.s2 }));
    if (rest > 0) out.push(el("rect", { x: fx(all - rest), y, width: fx(all) - fx(all - rest), height: BAR, fill: R.s3 }));
    const wy = y + BAR + 5;
    out.push(el("line", { x1: fx(lo), y1: wy, x2: fx(hi), y2: wy, stroke: C.ink2, "stroke-width": 1.2 }));
    for (const v of [lo, hi]) out.push(el("line", { x1: fx(v), y1: wy - 3, x2: fx(v), y2: wy + 3, stroke: C.ink2, "stroke-width": 1.2 }));
    y = wy + 12;
  }
  out.push(axis({ scale: fx, orient: "bottom", at: y, ticks: [0, 20, 40, 60], format: (v) => String(v), grid: false }));
  y += 22;
  // Key: the two strata and the whisker.
  const keys: Array<[string, string]> = [[L.flagged, R.s2], [L.rest, R.s3], [L.spread, ""]];
  let kx = cx;
  for (const [s, col] of keys) {
    const w = 24 + numWidth(s, TYPE.small) + 14;
    if (kx > cx && kx + w > cx + block2W) { kx = cx; y += 18; }
    if (col) out.push(el("rect", { x: kx, y: y + 2, width: 16, height: 10, fill: col }));
    else {
      out.push(el("line", { x1: kx, y1: y + 7, x2: kx + 16, y2: y + 7, stroke: C.ink2, "stroke-width": 1.2 }));
      for (const v of [kx, kx + 16]) out.push(el("line", { x1: v, y1: y + 4, x2: v, y2: y + 10, stroke: C.ink2, "stroke-width": 1.2 }));
    }
    out.push(text(kx + 22, y + 11, s, { "font-size": TYPE.small, class: "fig-t-muted" }));
    kx += w;
  }
  y += 20;
  const H = Math.max(end1, y) + 4;
  return svg(W, Math.ceil(H), describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  const L = labels[lang];
  const sim = simulate();
  const rr = (i: number) => tpl(L.range, { lo: pct1(quantile(sim.est[i], 0.025)), hi: pct1(quantile(sim.est[i], 0.975)) });
  return tpl(L.describe, {
    p: pct1(TRUE_RATE), r0: rr(0), r1: rr(1), r2: rr(2), r3: rr(3),
    f0: mean(sim.found[0]).toFixed(1), m0: mean(sim.rest[0]).toFixed(1),
    f1: mean(sim.found[1]).toFixed(1), f2: mean(sim.found[2]).toFixed(1), m2: mean(sim.rest[2]).toFixed(1),
  });
}

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;

export default defineFigure({
  name: "c37-sampling",
  title: { en: "Random and risk-based samples", zh: "随机抽样与按风险抽样" },
  labels: { zh: flat(labels.zh), en: flat(labels.en) },
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
