// Routing the trials a judge cannot settle to human review, and correcting the rest with a
// calibration sample, on the companion dataset's travel project (simulated data). The
// trials are chapter 11's: the main design (user U1), no infrastructure failures, and
// the three defective tasks left out (T43, T60, T06), 1,938 trials on 57 tasks for seven
// systems. The programmatic verdict stands in for a careful person's label.
//
// Two rules. "No routing": the judge grades every trial once, and its first verdict is
// corrected with error rates estimated on k labelled trials drawn at random from all
// trials. "Split votes to human review": the judge grades every trial twice; the trials
// where the two verdicts differ are routed to human review, whose verdict is the
// programmatic one; the rest are graded by the first verdict and corrected with error
// rates from k labelled trials drawn at random from those not routed. The two parts combine per task
// as chapter 11 combines "cannot tell" verdicts with the rest:
//   c_t = [sum over routed trials of the label + sum over the others of (j - FPR)/J] / n_t,
// the success rate is the mean of c_t over tasks, and the 95% interval is the delta-method
// interval of judges.py's routed_rates: the variance of c_t over the number of tasks, plus
// the calibration part (b/J)^2 [(1 - pi)^2 FPR(1 - FPR)/n0 + pi^2 FNR(1 - FNR)/n1], with
// one added correct and one added wrong verdict per calibration group (Lee et al.), b the
// share not routed and pi the corrected rate among them. k = 0 means no correction: the
// interval then holds task sampling only. The band behind each interval is the half-width
// that task sampling alone gives (the interval of the programmatic verdict).
//
// For each rule and each k, 400 calibration samples are drawn (one fixed seed per
// setting). The top panel shows one of them, the first, as a chosen draw; the lower panel
// shows, for every setting, the middle 95% of the differences between the corrected rate
// and the reference over all seven systems and 400 draws, against human hours: 6 minutes
// for each routed trial, reviewed once, and 13.8 minutes for each calibration label,
// labelled by two people with adjudication (chapter 12's figures for the travel project).
// At k = 0 nothing is drawn, so the bar is the full range of the seven differences.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { quantile, rng } from "./lib/sim.ts";
import { readoutNum } from "./lib/intervals.ts";
import { textBox } from "./lib/charts.ts";
import { wrap } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

const EXCLUDE = new Set(["T43", "T60", "T06"]);
const KS = [0, 25, 50, 100, 200, 400];
const RULES = ["none", "split"] as const;
type Rule = (typeof RULES)[number];
const DRAWS = 400;
const SHOWN = 60;
// Chapter 12's times: a routed trial is reviewed once, 6 minutes; a calibration label is
// labelled by two people with adjudication for about three in ten, 6 x 2.3 = 13.8 minutes.
const REVIEW_H = 0.1;
const LABEL_H = 0.23;
const TOKENS_PER_CALL = 30000; // constructed for illustration
const Z = 1.96;

interface Cell { s: number; idx: number[] }
interface Base { N: number; ref: Int8Array; j1: Int8Array; j2: Int8Array; systems: string[]; cells: Cell[]; refRate: number[]; floor: number[]; T: number[] }
let base: Base | null = null;

const mean = (xs: number[]) => xs.reduce((a, v) => a + v, 0) / xs.length;
const varS = (xs: number[]) => { const m = mean(xs); return xs.reduce((a, v) => a + (v - m) ** 2, 0) / (xs.length - 1); };

function load(): Base {
  if (base) return base;
  const d = dataset("travel");
  const rows = d.trials.rows.filter((r) => r.user === "U1" && !r.infra_error && !EXCLUDE.has(r.task as string));
  const systems = [...new Set(rows.map((r) => r.system as string))];
  const map = new Map<string, Cell>();
  rows.forEach((r, i) => {
    const key = `${r.system}|${r.task}`;
    const c = map.get(key) ?? { s: systems.indexOf(r.system as string), idx: [] };
    c.idx.push(i);
    map.set(key, c);
  });
  const ref = Int8Array.from(rows, (x) => x.success as number);
  const cells = [...map.values()];
  const refRate: number[] = [], floor: number[] = [], T: number[] = [];
  systems.forEach((_, s) => {
    const tm = cells.filter((c) => c.s === s).map((c) => mean(c.idx.map((i) => ref[i])));
    refRate.push(mean(tm));
    floor.push(Z * Math.sqrt(varS(tm) / tm.length));
    T.push(tm.length);
  });
  base = {
    N: rows.length, ref, j1: Int8Array.from(rows, (x) => x.judge_1 as number), j2: Int8Array.from(rows, (x) => x.judge_2 as number),
    systems, cells, refRate, floor, T,
  };
  return base;
}

interface Est { est: number; half: number }
interface Setting {
  rule: Rule; k: number; routed: number; labels: number; hours: number; calls: number;
  ests: number[][]; medEst: number[]; medHalf: number[]; lo: number; hi: number; medAbs: number; half: number; undefinedN: number; draws: number;
}
const cache = new Map<string, Setting>();

export function compute(rule: Rule, k: number): Setting {
  const key = `${rule}|${k}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const b = load();
  const routed = Uint8Array.from({ length: b.N }, (_, i) => (rule === "split" && b.j1[i] !== b.j2[i] ? 1 : 0));
  // Per cell: trials, the human labels' sum on routed trials, unrouted trials and the judge's sum on them.
  const cs = b.cells.map((c) => {
    let R0 = 0, nA = 0, SA = 0;
    for (const i of c.idx) { if (routed[i]) R0 += b.ref[i]; else { nA++; SA += b.j1[i]; } }
    return { s: c.s, n: c.idx.length, R0, nA, SA };
  });
  const pool = Int32Array.from({ length: b.N }, (_, i) => i).filter((i) => !routed[i]);
  const nRouted = b.N - pool.length;
  const S = b.systems.length;
  const one = (fp: number, n0: number, fn: number, n1: number): Est[] | null => {
    const out: Est[] = [];
    if (k === 0) {
      for (let s = 0; s < S; s++) {
        const c = cs.filter((x) => x.s === s).map((x) => (x.R0 + x.SA) / x.n);
        out.push({ est: mean(c), half: Z * Math.sqrt(varS(c) / c.length) });
      }
      return out;
    }
    if (n0 === 0 || n1 === 0) return null;
    const F = fp / n0, Nn = fn / n1, J = 1 - F - Nn;
    const a0 = (fp + 1) / (n0 + 2), a1 = (fn + 1) / (n1 + 2), Ja = 1 - a0 - a1;
    if (J <= 0 || Ja <= 0) return null;
    for (let s = 0; s < S; s++) {
      const mine = cs.filter((x) => x.s === s);
      const c = mine.map((x) => (x.R0 + (x.SA - x.nA * F) / J) / x.n);
      const ca = mine.map((x) => (x.R0 + (x.SA - x.nA * a0) / Ja) / x.n);
      const bb = mean(mine.map((x) => x.nA / x.n));
      const pi = mean(mine.map((x) => (x.SA - x.nA * a0) / Ja / x.n)) / bb;
      const v = varS(ca) / ca.length + (bb / Ja) ** 2 * ((1 - pi) ** 2 * a0 * (1 - a0) / (n0 + 2) + pi ** 2 * a1 * (1 - a1) / (n1 + 2));
      out.push({ est: mean(c), half: Z * Math.sqrt(v) });
    }
    return out;
  };
  const errs: number[] = [], halves: number[] = [];
  const ests: number[][] = b.systems.map(() => []), hs: number[][] = b.systems.map(() => []);
  let undefinedN = 0, draws = 0;
  const r = rng(2311 + 31 * KS.indexOf(k) + (rule === "split" ? 7 : 0));
  const perm = Int32Array.from(pool);
  const D = k === 0 ? 1 : DRAWS;
  for (let d = 0; d < D; d++) {
    let fp = 0, n0 = 0, fn = 0, n1 = 0;
    for (let i = 0; i < k; i++) {
      const j = i + Math.floor(r() * (perm.length - i));
      const t = perm[i]; perm[i] = perm[j]; perm[j] = t;
      const x = perm[i];
      if (b.ref[x]) { n1++; if (!b.j1[x]) fn++; } else { n0++; if (b.j1[x]) fp++; }
    }
    const e = one(fp, n0, fn, n1);
    if (!e) { undefinedN++; continue; }
    draws++;
    e.forEach((x, s) => { errs.push(x.est - b.refRate[s]); halves.push(x.half); ests[s].push(x.est); hs[s].push(x.half); });
  }
  const labels = nRouted + k;
  const out: Setting = {
    rule, k, routed: nRouted, labels, hours: nRouted * REVIEW_H + k * LABEL_H, calls: b.N * (rule === "split" ? 2 : 1),
    ests, medEst: ests.map((v) => quantile(v, 0.5)), medHalf: hs.map((v) => quantile(v, 0.5)), 
    // With k = 0 nothing is drawn: the seven systems' differences, end to end.
    lo: k === 0 ? Math.min(...errs) : quantile(errs, 0.025), hi: k === 0 ? Math.max(...errs) : quantile(errs, 0.975),
     medAbs: quantile(errs.map(Math.abs), 0.5),
    half: quantile(halves, 0.5), undefinedN, draws,
  };
  cache.set(key, out);
  return out;
}

const labels = {
  zh: {
    ref: "参考（程序判定，充当人的标签）", judge: "评审模型，一次评分、不校正", est: "一份随机校准样本的校正结果",
    bracket: "95% 区间（中位数）", floor: "参考标签只有任务抽样时的半宽", none: "不交人工复核", split: "两次不一致交人工复核",
    xTop: "成功率", xLow: "人工小时", yLow: "与参考之差（百分点）",
    lowTitle: "每种设置下 400 份校准样本、七个系统的差：中间 95%（数字是 k；k = 0 时不抽样，画全距）",
    read: "{rule}：评审调用 {calls} 次，按每次 3 万 token 计约 {tok} token（为说明而设）。{people}{body}",
    peopleSplit: "交人工复核 {routed} 次（{share}，每次 6 分钟），校准样本 {k} 次（双人标注加仲裁，每次约 13.8 分钟），合计约 {hours} 人工小时。",
    peopleNone: "校准样本 {k} 次（双人标注加仲裁，每次约 13.8 分钟），约 {hours} 人工小时。",
    peopleSplit0: "交人工复核 {routed} 次（{share}，每次 6 分钟），不抽校准样本，约 {hours} 人工小时。",
    peopleNone0: "不抽校准样本，不花人工小时。",
    corrected: "400 份随机校准样本里，七个系统校正后的成功率与参考之差，中间 95% 落在 {lo} 到 {hi}，绝对值的中位数 {med}；95% 区间半宽的中位数 {half}，参考标签只有任务抽样时就有 {floor}。{undef}",
    raw: "不校正：七个系统与参考之差在 {lo} 到 {hi} 之间。区间半宽的中位数 {half}，以评审模型给出的成功率为中心，只含任务抽样，不含评分误差；它比参考标签只有任务抽样时的 {floor}窄，是因为这份数据里评审模型的逐任务成功率不如参考分散，窄不说明准。",
    undef: "另有 {u} 份样本估计出的两个错误率无法校正。",
    pp: "{v} 个百分点", calibK: "校准样本 k",
    describe: "随书模拟数据，旅行项目的七个系统（1,938 次试验，57 个任务）。{rule}，校准样本 {k} 次：交人工复核 {routed} 次，约 {hours} 人工小时；校正后与参考之差的中间 95% 为 {lo} 到 {hi}。两次评分不一致的试验交人工复核，评审模型的大部分错误随之离开，用同样的人工小时，误差比只加校准样本小。",
  },
  en: {
    ref: "reference (programmatic verdict, standing in for a person)", judge: "judge, one verdict, uncorrected", est: "corrected rate from one random calibration sample",
    bracket: "95% interval (median)", floor: "half-width of the reference labels from task sampling alone", none: "no routing", split: "split votes to human review",
    xTop: "success rate", xLow: "human hours", yLow: "difference from reference (points)",
    lowTitle: "Middle 95% of the differences over 400 calibration samples and seven systems (numbers are k; at k = 0 nothing is drawn, so the bar is the full range)",
    read: "{rule}: {calls} judge calls, about {tok} tokens at 30,000 a call (set for illustration). {people}{body}",
    peopleSplit: "Routed to human review: {routed} ({share}, 6 minutes each); calibration sample: {k} (two labels with adjudication, about 13.8 minutes each); about {hours} human hours in all. ",
    peopleNone: "Calibration sample: {k} (two labels with adjudication, about 13.8 minutes each), about {hours} human hours. ",
    peopleSplit0: "Routed to human review: {routed} ({share}, 6 minutes each); no calibration sample; about {hours} human hours. ",
    peopleNone0: "No calibration sample and no human hours. ",
    corrected: "Over 400 random calibration samples, the corrected rates of the seven systems differ from the reference by {lo} to {hi} in the middle 95%, with a median absolute difference of {med}; the median half-width of the 95% interval is {half}, while task sampling alone gives the reference labels {floor}. {undef}",
    raw: "Uncorrected: the seven systems differ from the reference by {lo} to {hi}. The median half-width of {half} is centered on the judge's own rate and holds task sampling only, not grading error; it is narrower than the reference labels' {floor} because in this data the judge's per-task rates spread less than the reference's, and narrower does not mean more accurate.",
    undef: "In {u} more samples the estimated error rates allow no correction.",
    pp: "{v} points", calibK: "calibration sample k",
    describe: "Companion simulated data, travel project, seven systems (1,938 trials, 57 tasks). {rule}, calibration sample of {k}: {routed} trials routed to human review, about {hours} human hours; the middle 95% of the differences from the reference runs from {lo} to {hi}. Routing the split votes to human review takes most of the judge's errors with them, and for the same human hours it leaves less error than a larger calibration sample alone.",
  },
};

const params = {
  rule: {
    kind: "choice", label: { en: "Rule", zh: "规则" },
    options: RULES.map((v) => ({ value: v, label: { en: labels.en[v], zh: labels.zh[v] } })), default: "split", control: "buttons",
  },
  k: {
    kind: "choice", label: { en: "Calibration sample k", zh: "校准样本 k" },
    options: KS.map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })), default: 50, control: "buttons",
  },
} as const;

type P = { rule: Rule; k: number };

const big = (n: number, lang: Lang) => {
  if (lang === "zh") return n >= 1e8 ? `${(n / 1e8).toFixed(2)} 亿` : `${Math.round(n / 1e4).toLocaleString("en-US")} 万`;
  return n >= 1e6 ? `${(n / 1e6).toFixed(0)} million` : n.toLocaleString("en-US");
};
const pts = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(v * 100).toFixed(1);

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = compute(p.rule, p.k), b = load();
  const pp = (v: number) => tpl(L.pp, { v: (v * 100).toFixed(1) });
  const floor = quantile(b.floor, 0.5);
  const body = p.k === 0
    ? tpl(L.raw, { lo: pts(s.lo), hi: pts(s.hi), half: pp(s.half), floor: pp(floor) })
    : tpl(L.corrected, { lo: pts(s.lo), hi: pts(s.hi), med: pp(s.medAbs), half: pp(s.half), floor: pp(floor), undef: s.undefinedN ? tpl(L.undef, { u: s.undefinedN }) : "" }).trim();
  const pv = { routed: s.routed.toLocaleString("en-US"), share: pct(s.routed / b.N, 1), k: p.k, labels: s.labels.toLocaleString("en-US"), hours: s.hours.toFixed(1) };
  return {
    people: tpl(p.rule === "split" ? (p.k === 0 ? L.peopleSplit0 : L.peopleSplit) : (p.k === 0 ? L.peopleNone0 : L.peopleNone), pv),
    rule: L[p.rule], calls: s.calls.toLocaleString("en-US"), tok: big(s.calls * TOKENS_PER_CALL, lang), routed: s.routed.toLocaleString("en-US"),
    share: pct(s.routed / b.N, 1), k: p.k, labels: s.labels.toLocaleString("en-US"), hours: s.hours.toFixed(1), body,
    lo: pts(s.lo), hi: pts(s.hi),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const b = load(), s = compute(st.p.rule, st.p.k);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "ring", color: R.mark, label: L.ref },
    { kind: "line", color: R.grader, label: L.judge, width: 2 },
    { kind: "dot", color: R.sut, label: L.est, opacity: 0.45 },
    { kind: "line", color: C.ink, label: L.bracket, width: 2 },
    { kind: "band", color: R.sutBand, label: L.floor },
  ]);
  out.push(lg.svg);
  // Top panel: one row per system.
  const left = narrow ? 60 : 70, right = W - 12;
  const top = 14 + lg.height + 8, rowH = narrow ? 24 : 26;
  const x = linear([0.15, 0.75], [left, right]);
  const H = rowH * b.systems.length;
  out.push(axis({ scale: x, orient: "bottom", at: top + H, span: [top, top + H], ticks: [0.2, 0.3, 0.4, 0.5, 0.6, 0.7], format: (v) => pct(v), title: L.xTop }));
  const jr = rng(4242);
  b.systems.forEach((name, i) => {
    const cy = top + rowH * i + rowH / 2;
    out.push(text(left - 8, cy + 4, name, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num" }));
    const m = s.medEst[i], h = s.medHalf[i], fl = b.floor[i];
    out.push(el("rect", { x: x(m - fl), y: cy - 8, width: x(m + fl) - x(m - fl), height: 16, fill: R.sutBand, rx: 2 }));
    for (const v of s.ests[i].slice(0, SHOWN)) {
      out.push(el("circle", { cx: x(Math.min(0.75, Math.max(0.15, v))), cy: cy + (jr() - 0.5) * (rowH - 10), r: 2.1, fill: R.sut, opacity: 0.45 }));
    }
    const x1 = x(Math.max(0.15, m - h)), x2b = x(Math.min(0.75, m + h));
    out.push(el("line", { x1, x2: x2b, y1: cy, y2: cy, stroke: C.ink, "stroke-width": 2 }));
    out.push(el("line", { x1, x2: x1, y1: cy - 4, y2: cy + 4, stroke: C.ink, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2b, x2: x2b, y1: cy - 4, y2: cy + 4, stroke: C.ink, "stroke-width": 1.6 }));
    // The judge alone, first verdict, uncorrected: a short vertical tick.
    const jv = mean(b.cells.filter((c) => c.s === i).map((c) => mean(c.idx.map((t) => b.j1[t]))));
    out.push(el("line", { x1: x(jv), x2: x(jv), y1: cy - 8, y2: cy + 8, stroke: R.grader, "stroke-width": 2 }));
    out.push(el("circle", { cx: x(b.refRate[i]), cy, r: 4.4, fill: "none", stroke: R.mark, "stroke-width": 1.8 }));
  });
  // Lower panel: every setting's middle 95% against hours.
  const all = RULES.flatMap((rl) => KS.map((k) => compute(rl, k)));
  const ext = Math.max(...all.map((a) => Math.max(Math.abs(a.lo), Math.abs(a.hi))));
  const lim = Math.ceil(ext * 100 / 4) * 4 / 100;
  const titleLines = wrap(L.lowTitle, W - 16, TYPE.small, true);
  const top2 = top + H + 48 + 16 * titleLines.length;
  titleLines.forEach((ln, i) => out.push(text(8, top2 - 14 - 16 * (titleLines.length - 1 - i), ln, { "font-size": TYPE.small, class: "fig-t-strong" })));
  const H2 = narrow ? 170 : 190;
  const y2 = linear([-lim, lim], [top2 + H2, top2]);
  const step = lim > 0.12 ? 0.05 : 0.04;
  const yt: number[] = [];
  for (let v = -Math.floor(lim / step) * step; v <= lim + 1e-9; v += step) yt.push(Math.round(v * 100) / 100);
  const yfmt = (v: number) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(Math.round(v * 100));
  const left2 = titledLeft({ scale: y2, ticks: yt, format: yfmt }, narrow ? 44 : 52);
  const maxH = Math.ceil(Math.max(...all.map((a) => a.hours)) / 10) * 10;
  const x2 = linear([0, maxH], [left2 + 10, right - 6]);
  out.push(axis({ scale: y2, orient: "left", at: left2, span: [left2, right], ticks: yt, format: yfmt, title: L.yLow, grid: false }));
  out.push(axis({ scale: x2, orient: "bottom", at: top2 + H2, title: L.xLow, count: 6, grid: false }));
  out.push(el("line", { x1: left2, x2: right, y1: y2(0), y2: y2(0), stroke: C.ink3, "stroke-width": 1 }));
  // Bars at nearly the same hours (routing with k = 0 against no routing with k = 100, say)
  // are spread to at least MIN_GAP px apart, the cheaper one on the left.
  const MIN_GAP = 8;
  const order = all.map((_, i) => i).sort((i, j) => all[i].hours - all[j].hours || (all[i].rule === "split" ? 1 : -1));
  const xs = all.map((a) => x2(a.hours));
  for (let it = 0; it < 30; it++) {
    for (let n = 1; n < order.length; n++) {
      const i = order[n - 1], j = order[n], gap = xs[j] - xs[i];
      if (gap < MIN_GAP) { xs[i] -= (MIN_GAP - gap) / 2; xs[j] += (MIN_GAP - gap) / 2; }
    }
  }
  // The selected bar's ring sits 5 px beyond its ends. A neighbour's number that would
  // touch the ring moves past its end, the same way the number goes from its own bar.
  const si = all.findIndex((a) => a.rule === st.p.rule && a.k === st.p.k);
  const ring = si >= 0 ? { x0: xs[si] - 5.7, y0: y2(all[si].hi) - 5.7, x1: xs[si] + 5.7, y1: y2(all[si].lo) + 5.7 } : null;
  for (const [ai, a] of all.entries()) {
    const color = a.rule === "split" ? R.human : R.grader;
    const cx = xs[ai];
    out.push(el("line", { x1: cx, x2: cx, y1: y2(a.lo), y2: y2(a.hi), stroke: color, "stroke-width": 3, "stroke-linecap": "round", opacity: 0.85 }));
    // Which k each bar is: above the bar for no routing, below it for routing.
    const above = a.rule === "none";
    const cur = a.rule === st.p.rule && a.k === st.p.k;
    // The selected bar's ring sits 5 px beyond its ends; its number moves out past the ring.
    const out2 = cur ? 4 : 0;
    // On a phone the bars for k = 25 and 50 of one rule stand about 14 px apart: pull their numbers apart.
    const nudge = narrow && a.k === 25 ? -3 : narrow && a.k === 50 ? 3 : 0;
    let ly = above ? y2(a.hi) - 7 - out2 : y2(a.lo) + 16 + out2;
    const lb = textBox(cx + nudge, ly, String(a.k), 10, "middle");
    if (ring && !cur && lb.x0 < ring.x1 && lb.x1 > ring.x0 && lb.y0 < ring.y1 && lb.y1 > ring.y0) ly = above ? ring.y0 - 4 : ring.y1 + 10;
    out.push(text(cx + nudge, ly, String(a.k), { "font-size": 10, "text-anchor": "middle", fill: color, class: "fig-t-num" }));
    if (cur) out.push(el("rect", { x: cx - 5, y: y2(a.hi) - 5, width: 10, height: y2(a.lo) - y2(a.hi) + 10, rx: 5, fill: "none", stroke: C.ink, "stroke-width": 1.4 }));
  }
  const lg2 = legend(left2 + 8, top2 + H2 + 52, right - left2 - 8, [
    { kind: "line", color: R.grader, label: L.none, width: 3 },
    { kind: "line", color: R.human, label: L.split, width: 3 },
  ]);
  out.push(lg2.svg);
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W - 16, top2 + H2 + 52 + lg2.height + 10);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c23-routing",
  title: { en: "Routing to human review and correcting the rest", zh: "交人工复核与校正" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    plain50: (p) => ({ ...p, rule: "none", k: 50 }),
    plain200: (p) => ({ ...p, rule: "none", k: 200 }),
    split0: (p) => ({ ...p, rule: "split", k: 0 }),
  },
});
