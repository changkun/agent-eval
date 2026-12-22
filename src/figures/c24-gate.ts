// A nightly regression gate and how often it is wrong. The gate compares a new version
// with a fixed anchor version on a fixed regression set of n tasks, K trials each, and
// asks whether the new version is worse by more than a margin m stated in advance. The
// set is fixed, so its standard error holds trial noise only (chapter 17):
// se = sigma_e / sqrt(n K), where sigma_e^2 is the variance of the difference of one
// trial of each version on the same task (0.315 in the coding project's simulated data,
// sigma_e = 0.56; code/stats/compare.py --gate prints it). The interval is the mean
// difference +- t(n-1) se. Pass: its lower end lies above -m. Block: its upper end lies
// below -m. Otherwise undecided. With a true change D in success rate, the figure takes
// P(pass) = T((D + m)/se - t) and P(block) = T((-m - D)/se - t), T the t distribution's
// CDF on n - 1 degrees of freedom, so that the pass rate at D = -m is the test's 2.5%
// exactly; the normal CDF in its place gives 2.3% there (compare.py --simulate-gate
// prints that normal version beside the simulated rates, which give 2.5%). The top panel
// stacks the three verdicts over the true change. The bottom panel draws thirty nights at
// the chosen true change: each night's estimate is D + se z1, and its estimated se is
// se sqrt(chi2_df / df), df = n (K - 1), with chi2_df / df taken as 1 + z2 sqrt(2 / df)
// (the normal approximation of the chi-square); z1 and z2 are fixed draws, so moving a
// slider moves the same thirty nights. The cost line takes chapter 3's estimate of 100k to
// 1M tokens a trial and the coding project's base system's mean of 627 seconds a trial;
// the readout names the coding project only while sigma_e is at its 0.56.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaCdf } from "bookkit/figures/lib/stats.ts";
import { normals, rng } from "bookkit/figures/lib/random.ts";
import { numWidth, readoutNum, tQuantile } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, clearOf } from "./lib/charts.ts";

// Student's t CDF with df degrees of freedom, from the regularized incomplete beta.
function tCdf(x: number, df: number): number {
  const tail = 0.5 * betaCdf(df / (df + x * x), df / 2, 0.5);
  return x >= 0 ? 1 - tail : tail;
}

const NIGHTS = 30;
const Z1 = normals(rng(2424), NIGHTS);
const Z2 = normals(rng(2425), NIGHTS);
const SEC = 627; // coding, base system, mean seconds a trial (simulated data)
const D_MIN = -20, D_MAX = 10; // points

type V = "pass" | "undecided" | "block";
const COL: Record<V, string> = { pass: R.ok, undecided: C.ink3, block: R.fail };

const labels = {
  zh: {
    pass: "通过", undecided: "待定", block: "拦下",
    prob: "每晚的结论的概率", x: "真实变化：新版本减锚定版本（百分点）", margin: "−界值", here: "真实变化",
    nights: "在这个真实变化下的 30 个夜晚（模拟）", y2: "差的 95% 区间（百分点）", night: "第几晚",
    read: "{who}（{n} 个任务、每个 {k} 次，σ_ε = {s}）：标准误 {se} 个百分点，区间半宽 {hw}。真实变化 {d} 个百分点时，通过 {pp}，待定 {pu}，拦下 {pb}；{err}。下图 30 晚里通过 {np} 晚、待定 {nu} 晚、拦下 {nb} 晚。锚定版本每晚重跑时，两个版本共 {trials} 次试验：按一次十万到一百万 token，约 {tlo}到 {thi} token；按编码项目模拟数据平均每次 10.5 分钟，约 {hrs} 个机器小时。",
    coding: "编码项目的情形", other: "设定的情形",
    errFb: "误拦率 {v}", errFp: "漏拦率 {v}", errNone: "退步在界值以内，哪种结论都不算错",
    describe: "回归门禁的三种结论随真实变化的概率：{n} 个任务、每个 {k} 次试验、界值 {m} 个百分点、σ_ε = {s} 时，真实变化为 {d} 个百分点，通过 {pp}，待定 {pu}，拦下 {pb}。",
  },
  en: {
    pass: "Pass", undecided: "Inconclusive", block: "Block",
    prob: "Probability of each verdict", x: "True change: new minus anchor version (points)", margin: "−margin", here: "true change",
    nights: "Thirty nights at this true change (simulated)", y2: "95% interval of the difference (points)", night: "Night",
    read: "{who} ({n} tasks, {k} trials each, σ_ε = {s}): standard error {se} points, half-width {hw}. At a true change of {d} points: pass {pp}, inconclusive {pu}, block {pb}; {err}. Of the thirty nights below, {np} pass, {nu} are inconclusive and {nb} block. With the anchor version rerun each night, the two versions run {trials} trials: at 100k to 1M tokens a trial, about {tlo} to {thi} tokens; at an average of 10.5 minutes a trial in the simulated data of the coding project, about {hrs} machine-hours.",
    coding: "The coding project", other: "The chosen setting",
    errFb: "false block rate {v}", errFp: "false pass rate {v}", errNone: "the drop is within the margin, so neither verdict is an error",
    describe: "Probability of the gate's three verdicts against the true change: with {n} tasks, {k} trials each, a margin of {m} points and σ_ε = {s}, at a true change of {d} points the gate passes {pp}, is inconclusive {pu} and blocks {pb}.",
  },
};

const params = {
  n: { kind: "range", label: { en: "Tasks in the regression set", zh: "回归集的任务数" }, min: 10, max: 300, default: 60, step: 10 },
  k: { kind: "range", label: { en: "Trials per task", zh: "每个任务的试验次数" }, min: 2, max: 10, default: 5, step: 1 },
  m: { kind: "range", label: { en: "Margin (points)", zh: "界值（百分点）" }, min: 1, max: 15, default: 5, step: 0.5 },
  d: { kind: "range", label: { en: "True change (points)", zh: "真实变化（百分点）" }, min: D_MIN, max: D_MAX, default: 0, step: 0.5 },
  s: {
    kind: "range", label: { en: "SD of a trial-pair difference σ_ε", zh: "一对试验之差的标准差 σ_ε" }, min: 0.1, max: 0.7, default: 0.56, step: 0.01,
    marks: [{ value: 0.56, label: { en: "coding", zh: "编码" } }],
  },
} as const;

type P = { n: number; k: number; m: number; d: number; s: number };

function model(p: P) {
  const se = p.s / Math.sqrt(p.n * p.k) * 100; // points
  const t = tQuantile(0.975, p.n - 1);
  const rates = (d: number) => {
    const pass = tCdf((d + p.m) / se - t, p.n - 1), block = tCdf((-p.m - d) / se - t, p.n - 1);
    return { pass, block, undecided: Math.max(0, 1 - pass - block) };
  };
  const df = p.n * (p.k - 1);
  const nights = Z1.map((z1, i) => {
    const est = p.d + se * z1;
    const seHat = se * Math.sqrt(Math.max(0.05, 1 + Z2[i] * Math.sqrt(2 / df)));
    const lo = est - t * seHat, hi = est + t * seHat;
    const v: V = lo > -p.m ? "pass" : hi < -p.m ? "block" : "undecided";
    return { est, lo, hi, v };
  });
  return { se, t, hw: t * se, rates, here: rates(p.d), nights };
}

function big(v: number, lang: Lang): string {
  if (lang === "zh") return v >= 1e8 ? `${(v / 1e8).toFixed(1).replace(/\.0$/, "")} 亿` : `${Math.round(v / 1e4).toLocaleString("en-US")} 万`;
  return v >= 1e9 ? `${(v / 1e9).toFixed(1).replace(/\.0$/, "")} billion` : `${Math.round(v / 1e6).toLocaleString("en-US")} million`;
}

// A rate as the readout writes it: one decimal under 10%, so the 2.5% at minus the
// margin does not round to 3%; "0%" below 0.05%.
const rate = (v: number) => (v < 0.0005 ? "0%" : pct(v, v < 0.1 ? 1 : 0));

const f1 = (v: number) => (Math.abs(v) < 0.05 ? "0" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1).replace(/\.0$/, "")}`);

function vars(p: P, lang: Lang) {
  const L = labels[lang], M = model(p), h = M.here;
  const err = p.d >= 0 ? tpl(L.errFb, { v: rate(1 - h.pass) }) : p.d <= -p.m ? tpl(L.errFp, { v: rate(h.pass) }) : L.errNone;
  const trials = 2 * p.n * p.k;
  const count = (v: V) => M.nights.filter((x) => x.v === v).length;
  return {
    who: Math.abs(p.s - 0.56) < 0.005 ? L.coding : L.other,
    n: p.n, k: p.k, m: String(p.m), s: p.s.toFixed(2), se: M.se.toFixed(2), hw: M.hw.toFixed(1), d: f1(p.d),
    pp: rate(h.pass), pu: rate(h.undecided), pb: rate(h.block), err,
    np: count("pass"), nu: count("undecided"), nb: count("block"),
    trials: trials.toLocaleString("en-US"), tlo: big(trials * 1e5, lang), thi: big(trials * 1e6, lang), hrs: Math.round((trials * SEC) / 3600).toLocaleString("en-US"),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const M = model(p);
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "band", color: COL.pass, label: L.pass },
    { kind: "band", color: COL.undecided, label: L.undecided },
    { kind: "band", color: COL.block, label: L.block },
  ]);
  out.push(lg.svg);
  const right = W - (narrow ? 12 : 18);
  // Top panel: the three verdicts stacked over the true change.
  const top = 14 + lg.height + (narrow ? 22 : 12), H = narrow ? 190 : 220;
  const yP = linear([0, 1], [top + H, top]);
  const left = titledLeft({ scale: yP, count: 5, format: (v) => pct(v) }, narrow ? 40 : 54);
  const xD = linear([D_MIN, D_MAX], [left, right]);
  // The y axis goes in once the words have their places (below), so its gridlines stop
  // short of them.
  const yAxisAt = out.length;
  out.push("");
  if (narrow) out.push(text(left + 4, top - 8, L.prob, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const grid: number[] = [];
  for (let i = 0; i <= 240; i++) grid.push(D_MIN + ((D_MAX - D_MIN) * i) / 240);
  const R0 = grid.map((d) => M.rates(d));
  const band = (lo: (i: number) => number, hi: (i: number) => number, color: string) => {
    const up = grid.map((d, i) => `${xD(d).toFixed(1)},${yP(hi(i)).toFixed(1)}`);
    const dn = grid.map((d, i) => `${xD(d).toFixed(1)},${yP(lo(i)).toFixed(1)}`).reverse();
    out.push(el("path", { d: "M" + up.join("L") + "L" + dn.join("L") + "Z", fill: color, "fill-opacity": 0.32, stroke: "none" }));
  };
  band(() => 0, (i) => R0[i].pass, COL.pass);
  band((i) => R0[i].pass, (i) => 1 - R0[i].block, COL.undecided);
  band((i) => 1 - R0[i].block, () => 1, COL.block);
  const passCurve = grid.map((d, i) => [xD(d), yP(R0[i].pass)] as [number, number]);
  const blockCurve = grid.map((d, i) => [xD(d), yP(1 - R0[i].block)] as [number, number]);
  out.push(el("path", { d: "M" + passCurve.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join("L"), fill: "none", stroke: COL.pass, "stroke-width": 2 }));
  out.push(el("path", { d: "M" + blockCurve.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join("L"), fill: "none", stroke: COL.block, "stroke-width": 2 }));
  // A word never sits across the two curves where one band meets the next. `gap` is the
  // room kept between the word and the curves; only the curve pieces under the word count.
  const stepX = (right - left) / 240;
  const curvesClear = (b: number[], gap: number) => {
    const i0 = Math.max(0, Math.floor((b[0] - gap - left) / stepX) - 1), i1 = Math.min(240, Math.ceil((b[2] + gap - left) / stepX) + 1);
    return clearOf({ x0: b[0] + 2, y0: b[1] + 1, x1: b[2] - 2, y1: b[3] - 1.25 }, { lines: [passCurve.slice(i0, i1 + 1), blockCurve.slice(i0, i1 + 1)] }, gap);
  };
  const offCurves = (b: number[]) => curvesClear(b, 1.5);
  out.push(axis({ scale: xD, orient: "bottom", at: top + H, span: [top, top + H], title: L.x, ticks: [-20, -15, -10, -5, 0, 5, 10], grid: false, format: (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0") }));
  // Marks: minus the margin, and the true change set by the slider.
  const xm = xD(-p.m), xh = xD(p.d);
  out.push(el("line", { x1: xm, x2: xm, y1: top, y2: top + H, stroke: C.ink2, "stroke-width": 1.3, "stroke-dasharray": "5 3" }));
  out.push(el("line", { x1: xh, x2: xh, y1: top, y2: top + H, stroke: R.mark, "stroke-width": 1.6 }));
  // Words in the bands where they are thick enough, placed clear of the two marks.
  const boxes: Array<[number, number, number, number]> = [];
  const lbl = (s: string, x: number, y: number, anchor: "start" | "end" | "middle", cls: string) => {
    const w = numWidth(s), x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
    boxes.push([x0 - 2, y - 11, x0 + w + 2, y + 4]);
    out.push(text(x, y, s, { "font-size": TYPE.small, "text-anchor": anchor, class: cls }));
  };
  // The two marks' labels above the plot's top edge would collide with the legend on a
  // phone, so they sit inside, near the top, on a halo, beside their own line, clear of the
  // other one and of the curves (moving down the line until they are).
  const free = (b: number[]) => boxes.every((o) => b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]);
  const clearX = (b: number[], xs: number[]) => xs.every((x) => x < b[0] || x > b[2]);
  const hLines = [0.2, 0.4, 0.6, 0.8].map((v) => yP(v));
  const clearY = (b: number[]) => hLines.every((y) => y < b[1] || y > b[3]);
  const markLabel = (s: string, x: number, other: number) => {
    const w = numWidth(s);
    const pref: Array<"start" | "end"> = x > right - w - 8 ? ["end", "start"] : ["start", "end"];
    const ys: number[] = [];
    for (let y = top + 13; y < top + H - 4; y += 9) ys.push(y);
    const cands = ys.flatMap((y) => pref.map((a) => ({ a, y })));
    const box = (a: "start" | "end", y: number) => {
      const x0 = a === "start" ? x + 4 : x - 4 - w;
      return [x0 - 2, y - 11, x0 + w + 2, y + 4];
    };
    // Clear of the curves by the glyphs' own height (the box also holds the halo): a curve
    // may run past the halo's edge, as it does at the top of the plot where it flattens.
    const offInk = (b: number[]) => curvesClear([b[0], b[1] + 1, b[2], b[3] - 1.75], 0.5);
    const ok = cands.find(({ a, y }) => { const b = box(a, y); return b[0] > left && b[2] < right && free(b) && clearX(b, [other]) && offInk(b); });
    if (ok) { lbl(s, x + (ok.a === "start" ? 4 : -4), ok.y, ok.a, "fig-t-halo fig-t-strong"); return; }
    // Where the curves cross the line's whole height on both sides, the word goes just above
    // the plot, over its line, clear of the axis title there on a phone. Where that has no
    // room either (the two lines a few points apart), it is left out; the caption names
    // both lines.
    const ya = top - (narrow ? 8 : 6);
    const title = narrow ? [left + 2, ya - 11, left + 6 + numWidth(L.prob), ya + 4] : null;
    // Centred over the line, else starting at it or ending at it, else starting just past
    // the axis title when the line runs under the title's end.
    const starts: Array<["middle" | "start" | "end", number]> = [["middle", x], ["start", x - 2], ["end", x + 2]];
    if (title && title[2] + 12 > x - 2 && title[2] + 12 - x <= 24) starts.push(["start", title[2] + 12]);
    const above = starts.map(([a, tx]) => {
      const x0 = a === "middle" ? tx - w / 2 : a === "start" ? tx : tx - w;
      return { a, tx, b: [x0 - 2, ya - 11, x0 + w + 2, ya + 4] };
    });
    const up = above.find(({ b }) => b[0] > left - 6 && b[2] < W - 4 && free(b) && (!title || b[0] >= title[2] + 8));
    if (up) lbl(s, up.tx, ya, up.a, "fig-t-halo fig-t-strong");
  };
  markLabel(L.margin, xm, xh);
  markLabel(L.here, xh, xm);
  for (const v of ["pass", "undecided", "block"] as V[]) {
    let best = -1, bi = 0;
    grid.forEach((_, i) => {
      const lo = v === "pass" ? 0 : v === "undecided" ? R0[i].pass : 1 - R0[i].block;
      const hi = v === "pass" ? R0[i].pass : v === "undecided" ? 1 - R0[i].block : 1;
      const px = yP(lo) - yP(hi);
      const x = xD(grid[i]), w = numWidth(L[v]);
      const y = (yP(lo) + yP(hi)) / 2 + 4;
      const b = [x - w / 2 - 2, y - 11, x + w / 2 + 2, y + 4];
      if (px > 20 && b[0] > left + 2 && b[2] < right - 2 && free(b) && clearX(b, [xm, xh]) && clearY(b) && offCurves(b) && px > best) { best = px; bi = i; }
    });
    if (best >= 0) {
      const lo = v === "pass" ? 0 : v === "undecided" ? R0[bi].pass : 1 - R0[bi].block;
      const hi = v === "pass" ? R0[bi].pass : v === "undecided" ? 1 - R0[bi].block : 1;
      lbl(L[v], xD(grid[bi]), (yP(lo) + yP(hi)) / 2 + 4, "middle", "fig-t-halo fig-t-strong");
      continue;
    }
    // Where the band is steep, no place at its middle height clears both curves: any place
    // inside the band, the one with the most room to the curves (the thicker band on a tie).
    // The gridlines stop short of the word, so it may sit on one.
    const w = numWidth(L[v]);
    let pick: { x: number; y: number; score: number } | null = null;
    for (let i = 0; i <= 240; i += 2) {
      const lo = v === "pass" ? 0 : v === "undecided" ? R0[i].pass : 1 - R0[i].block;
      const hi = v === "pass" ? R0[i].pass : v === "undecided" ? 1 - R0[i].block : 1;
      const yT = yP(hi), yB = yP(lo), x = xD(grid[i]);
      if (yB - yT < 16) continue;
      for (let y = yT + 13; y <= yB - 3; y += 4) {
        const b = [x - w / 2 - 2, y - 11, x + w / 2 + 2, y + 4];
        if (b[0] <= left + 2 || b[2] >= right - 2 || b[1] < top + 1 || b[3] > top + H - 1 || !free(b) || !clearX(b, [xm, xh]) || !offCurves(b)) continue;
        const room = [12, 8, 5, 3].find((g) => curvesClear(b, g)) ?? 1.5;
        const score = room * 1000 + (yB - yT);
        if (!pick || score > pick.score) pick = { x, y, score };
      }
    }
    if (pick) lbl(L[v], pick.x, pick.y, "middle", "fig-t-halo fig-t-strong");
  }
  out[yAxisAt] = [
    axis({ scale: yP, orient: "left", at: left, span: [left, right], grid: false, title: narrow ? undefined : L.prob, count: 5, format: (v) => pct(v) }),
    ...axisGrid(yP, "left", [left, right], { count: 5 }, boxes.map(([x0, y0, x1, y1]) => ({ x0: x0 + 2, y0: y0 + 1, x1: x1 - 2, y1: y1 - 1.25 }))),
  ].join("");
  // Bottom panel: thirty nights at the chosen true change.
  const top2 = top + H + 62, H2 = narrow ? 150 : 170;
  out.push(text(8, top2 - 14, L.nights, { "font-size": TYPE.small, class: "fig-t-strong" }));
  const lo2 = Math.min(-p.m - 1, ...M.nights.map((x) => x.lo)), hi2 = Math.max(1, ...M.nights.map((x) => x.hi));
  const pad = (hi2 - lo2) * 0.06;
  const yN = linear([lo2 - pad, hi2 + pad], [top2 + H2, top2]);
  const fmtPt = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
  const left2 = titledLeft({ scale: yN, count: 4, format: fmtPt }, narrow ? 40 : 54);
  const xN = linear([0.5, NIGHTS + 0.5], [left2, right]);
  out.push(axis({ scale: yN, orient: "left", at: left2, span: [left2, right], title: narrow ? undefined : L.y2, count: 4, format: fmtPt }));
  out.push(axis({ scale: xN, orient: "bottom", at: top2 + H2, span: [top2, top2 + H2], title: L.night, ticks: [1, 5, 10, 15, 20, 25, 30], grid: false, format: (v) => String(v) }));
  out.push(el("line", { x1: left2, x2: right, y1: yN(0), y2: yN(0), stroke: C.ink3, "stroke-width": 1 }));
  out.push(el("line", { x1: left2, x2: right, y1: yN(-p.m), y2: yN(-p.m), stroke: C.ink2, "stroke-width": 1.3, "stroke-dasharray": "5 3" }));
  M.nights.forEach((x, i) => {
    const cx = xN(i + 1), col = COL[x.v];
    out.push(el("line", { x1: cx, x2: cx, y1: yN(x.lo), y2: yN(x.hi), stroke: col, "stroke-width": narrow ? 2 : 2.6, "stroke-linecap": "round" }));
    const cy = yN(x.est);
    if (x.v === "pass") out.push(el("circle", { cx, cy, r: 3.4, fill: col, stroke: C.paper, "stroke-width": 1.2 }));
    else if (x.v === "undecided") out.push(el("circle", { cx, cy, r: 3.2, fill: C.paper, stroke: col, "stroke-width": 1.6 }));
    else out.push(el("path", { d: `M${cx - 3.5},${cy - 3.5}L${cx + 3.5},${cy + 3.5}M${cx - 3.5},${cy + 3.5}L${cx + 3.5},${cy - 3.5}`, stroke: col, "stroke-width": 1.8, fill: "none" }));
  });
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 24, top2 + H2 + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const v = vars(st.p, lang);
  return tpl(labels[lang].describe, { ...v, m: String(st.p.m) });
}

export default defineFigure({
  name: "c24-gate",
  title: { en: "How often a regression gate is wrong", zh: "回归门禁多常判错" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    margin10: (p) => ({ ...p, m: 10 }),
    worse: (p) => ({ ...p, d: -5 }),
    big: (p) => ({ ...p, n: 120, k: 10 }),
  },
});
