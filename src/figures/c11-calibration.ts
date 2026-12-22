// Correcting a judge's success rate with a calibration sample of growing size, on the
// companion dataset's travel project (simulated data). The trials are the main design's
// (user U1), without infrastructure failures and without the three defective tasks found
// by the per-task disagreement listing (chapter 6's defects): T60 and T43 have a wrong
// reference, and T06's instruction has two readings, on which the judge itself becomes
// unreliable. On the remaining tasks the programmatic verdict equals what the agent did,
// so it stands in for a careful person's label. The target is one system, M3-H1: its success rate by the
// programmatic verdict, and by the judge's first score, each the mean of 57 task means.
//
// For each calibration size k, 400 calibration samples are drawn at random from all
// systems' trials (one fixed seed per judge setting). Each gives estimates of the judge's
// false positive and false negative rates, a corrected rate (m - FPR) / (1 - FPR - FNR),
// and a delta method 95% interval whose variance adds the test part (the variance of the
// task means over the number of tasks) and the calibration part, with one added correct
// and one added wrong verdict in each calibration group as Lee et al. do. Sixty of the
// 400 corrected rates are drawn as dots (clipped to 0 and 1); the bracket beside them is
// the median corrected rate plus and minus the median half-width. The last column uses
// the error rates measured on all trials, so only the test part remains.
//
// Judge quality: the companion judge as it is, or with a share of its verdicts replaced
// by a fair coin (a constructed degradation: each trial has its own fixed uniform draw,
// so a larger share replaces a superset of the trials). Replacing a share f moves
// FPR + FNR from s to (1 - f)s + f, towards 1.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { quantile, rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";

const EXCLUDE = new Set(["T43", "T60", "T06"]);
const TARGET = "M3-H1";
const KS = [25, 50, 100, 200, 400, 800];
const DRAWS = 400;
const SHOWN = 60;
const Z = 1.96;
const NOISE = [0, 0.3, 0.5, 0.75];

interface Base { ref: Int8Array; judge: Int8Array; u: Float64Array; coin: Float64Array; target: number[][] }
let base: Base | null = null;

function load(): Base {
  if (base) return base;
  const d = dataset("travel");
  const rows = d.trials.rows.filter((r) => r.user === "U1" && !r.infra_error && !EXCLUDE.has(r.task as string));
  const r = rng(20261111);
  const u = new Float64Array(rows.length), coin = new Float64Array(rows.length);
  for (let i = 0; i < rows.length; i++) { u[i] = r(); coin[i] = r(); }
  const byTask = new Map<string, number[]>();
  rows.forEach((row, i) => {
    if (row.system !== TARGET) return;
    const l = byTask.get(row.task as string) ?? [];
    l.push(i);
    byTask.set(row.task as string, l);
  });
  base = {
    ref: Int8Array.from(rows, (x) => x.success as number),
    judge: Int8Array.from(rows, (x) => x.judge_1 as number),
    u, coin, target: [...byTask.values()],
  };
  return base;
}

const verdicts = (b: Base, f: number) => Int8Array.from(b.judge, (j, i) => (b.u[i] < f ? (b.coin[i] < 0.5 ? 1 : 0) : j));
const mean = (xs: number[]) => xs.reduce((a, v) => a + v, 0) / xs.length;

// The corrected rate and its delta method half-width (null when FPR + FNR >= 1).
export function corrected(m: number, varM: number, fp: number, n0: number, fn: number, n1: number): { est: number; half: number } | null {
  if (n0 === 0 || n1 === 0) return null;
  const fpr = fp / n0, fnr = fn / n1;
  const J = 1 - fpr - fnr;
  if (J <= 0) return null;
  const est = (m - fpr) / J;
  // Lee et al.'s adjustment: one added correct and one added wrong verdict per group.
  const a0 = (fp + 1) / (n0 + 2), a1 = (fn + 1) / (n1 + 2), Ja = 1 - a0 - a1;
  if (Ja <= 0) return { est, half: Infinity };
  const ea = (m - a0) / Ja;
  const v = (varM + (1 - ea) ** 2 * a0 * (1 - a0) / (n0 + 2) + ea ** 2 * a1 * (1 - a1) / (n1 + 2)) / Ja ** 2;
  return { est, half: Z * Math.sqrt(v) };
}

interface Col { k: number; est: number[]; lo: number; hi: number; med: number; half: number; undefinedN: number }
interface Result { f: number; fpr: number; fnr: number; m: number; varM: number; ref: number; known: { est: number; half: number }; cols: Col[]; n: number; T: number }
const cache = new Map<number, Result>();

export function compute(f: number): Result {
  const hit = cache.get(f);
  if (hit) return hit;
  const b = load();
  const j = verdicts(b, f);
  const N = j.length;
  let fpAll = 0, n0All = 0, fnAll = 0, n1All = 0;
  for (let i = 0; i < N; i++) {
    if (b.ref[i]) { n1All++; if (!j[i]) fnAll++; } else { n0All++; if (j[i]) fpAll++; }
  }
  const tm = b.target.map((ix) => mean(ix.map((i) => j[i])));
  const tr = b.target.map((ix) => mean(ix.map((i) => b.ref[i])));
  const T = tm.length, m = mean(tm), ref = mean(tr);
  const varM = tm.reduce((a, v) => a + (v - m) ** 2, 0) / (T - 1) / T;
  const fpr = fpAll / n0All, fnr = fnAll / n1All;
  const known = { est: (m - fpr) / (1 - fpr - fnr), half: (Z * Math.sqrt(varM)) / (1 - fpr - fnr) };
  const perm = Int32Array.from({ length: N }, (_, i) => i);
  const cols = KS.map((k, ki) => {
    const r = rng(1100 + 97 * ki + Math.round(f * 1000));
    const est: number[] = [], halves: number[] = [];
    let undefinedN = 0;
    for (let d = 0; d < DRAWS; d++) {
      for (let i = 0; i < k; i++) {
        const s = i + Math.floor(r() * (N - i));
        const t = perm[i]; perm[i] = perm[s]; perm[s] = t;
      }
      let fp = 0, n0 = 0, fn = 0, n1 = 0;
      for (let i = 0; i < k; i++) {
        const x = perm[i];
        if (b.ref[x]) { n1++; if (!j[x]) fn++; } else { n0++; if (j[x]) fp++; }
      }
      const c = corrected(m, varM, fp, n0, fn, n1);
      if (!c) { undefinedN++; continue; }
      est.push(c.est); halves.push(c.half);
    }
    return { k, est, lo: quantile(est, 0.025), hi: quantile(est, 0.975), med: quantile(est, 0.5), half: quantile(halves, 0.5), undefinedN };
  });
  const out = { f, fpr, fnr, m, varM, ref, known, cols, n: N, T };
  cache.set(f, out);
  return out;
}

const labels = {
  zh: {
    y: "M3-H1 校正后的成功率", x: "校准样本的大小 k（人工标注的试验数）",
    known: "错误率已知", ref: "程序判定的成功率", judge: "评审模型给出的成功率",
    dots: "一份随机校准样本的校正结果", bracket: "delta 法区间（中位数）",
    noise0: "原样", noise: "{f} 换成掷硬币",
    read: "评审模型（{noise}）在 {n} 次试验上的假阳性率 {fpr}、假阴性率 {fnr}，两者之和 {sum}。M3-H1 按程序判定成功 {ref}，评审模型给出 {m}。标注 50 次：400 份随机校准样本的校正结果中间 95% 落在 {lo50} 到 {hi50}，delta 法区间半宽的中位数 {h50}{u50}；标注 200 次：{lo200} 到 {hi200}，半宽 {h200}{u200}。错误率已知时半宽 {hk}，这一部分来自任务抽样，标注再多也去不掉。",
    pp: "{v} 个百分点",
    undef: "，另有 {u} 份样本估计出的两个错误率之和不小于 100%，无法校正",
    describe: "随书模拟数据，旅行项目的系统 M3-H1：按程序判定成功 {ref}，评审模型（{noise}）给出 {m}；评审模型的假阳性率与假阴性率之和为 {sum}。校准样本从 25 次增加到 800 次，校正结果的分散程度与区间的半宽随之缩小：标注 50 次时半宽中位数 {h50}，200 次时 {h200}，错误率已知时 {hk}。",
  },
  en: {
    y: "M3-H1, corrected success rate", x: "Calibration sample size k (annotated trials)",
    known: "rates known", ref: "success rate by the programmatic verdict", judge: "success rate by the judge model",
    dots: "corrected rate from one random calibration sample", bracket: "delta method interval (median)",
    noise0: "as it is", noise: "{f} replaced by coin flips",
    read: "The judge model ({noise}) has a false positive rate of {fpr} and a false negative rate of {fnr} over {n} trials, {sum} together. M3-H1 succeeds in {ref} by the programmatic verdict; the judge model gives {m}. With 50 annotated trials: the middle 95% of 400 random draws of the corrected rate falls between {lo50} and {hi50}, and the median half-width of the delta method interval is {h50}{u50}; with 200: {lo200} to {hi200}, half-width {h200}{u200}. With the error rates known the half-width is {hk}: that part comes from sampling tasks and stays, however many trials are annotated.",
    pp: "{v} points",
    undef: "; in {u} more draws the two estimated error rates sum to 100% or more and no correction exists",
    describe: "Simulated companion data, travel project, system M3-H1: {ref} succeed by the programmatic verdict and the judge model ({noise}) gives {m}; the judge model's false positive and false negative rates sum to {sum}. As the calibration sample grows from 25 to 800 trials, the corrected rates spread less and the intervals narrow: a median half-width of {h50} at 50 trials, {h200} at 200, and {hk} with the error rates known.",
  },
};

const params = {
  f: {
    kind: "choice", label: { en: "Share of verdicts replaced by coin flips", zh: "评审模型的评分换成掷硬币的比例" },
    options: NOISE.map((v) => ({ value: v, label: { en: v ? pct(v) : "none", zh: v ? pct(v) : "无" } })), default: 0, control: "buttons",
  },
} as const;

type P = { f: number };

function vars(p: P, lang: Lang) {
  const L = labels[lang], r = compute(p.f);
  const at = (k: number) => r.cols.find((c) => c.k === k)!;
  const p1 = (v: number) => pct(v, 1).replace(/^-/, "−");
  const pp = (v: number) => tpl(L.pp, { v: (v * 100).toFixed(1) });
  const und = (k: number) => (at(k).undefinedN ? tpl(L.undef, { u: at(k).undefinedN }) : "");
  return {
    noise: p.f ? tpl(L.noise, { f: pct(p.f) }) : L.noise0, n: r.n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","),
    fpr: p1(r.fpr), fnr: p1(r.fnr), sum: p1(r.fpr + r.fnr), ref: p1(r.ref), m: p1(r.m),
    lo50: p1(at(50).lo), hi50: p1(at(50).hi), h50: pp(at(50).half), u50: und(50),
    lo200: p1(at(200).lo), hi200: p1(at(200).hi), h200: pp(at(200).half), u200: und(200),
    hk: pp(r.known.half),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const r = compute(st.p.f);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.dots, opacity: 0.5 },
    { kind: "line", color: C.ink, label: L.bracket, width: 2.2 },
    { kind: "line", color: R.mark, label: L.ref, width: 2.4 },
    { kind: "dash", color: R.grader, label: L.judge },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 10, H = narrow ? 230 : 260;
  const left = narrow ? 60 : 58, right = W - 10;
  const y = linear([0, 1], [top + H, top]);
  const x = linear([-0.6, KS.length + 0.6], [left, right]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.y, count: 5, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: top + H, ticks: [...KS.map((_, i) => i), KS.length], format: (v) => (v === KS.length ? (narrow ? "∞" : L.known) : String(KS[v])), title: L.x, grid: false }));
  const hl = (v: number, color: string, dash?: string) =>
    el("line", { x1: left, x2: right, y1: y(v), y2: y(v), stroke: color, "stroke-width": dash ? 1.6 : 2, "stroke-dasharray": dash });
  out.push(hl(r.m, R.grader, "6 4"), hl(r.ref, R.mark));
  const jr = rng(4242);
  const off = narrow ? 7 : 12;
  const bracket = (cx: number, mid: number, half: number) => {
    const y1 = y(Math.min(1, mid + half)), y2 = y(Math.max(0, mid - half));
    return g({},
      el("line", { x1: cx, x2: cx, y1, y2, stroke: C.ink, "stroke-width": 2.2, "stroke-linecap": "round" }),
      el("line", { x1: cx - 4, x2: cx + 4, y1, y2: y1, stroke: C.ink, "stroke-width": 1.6 }),
      el("line", { x1: cx - 4, x2: cx + 4, y1: y2, y2, stroke: C.ink, "stroke-width": 1.6 }),
      el("circle", { cx, cy: y(Math.min(1, Math.max(0, mid))), r: 3.6, fill: C.ink, stroke: C.paper, "stroke-width": 1.2 }),
    );
  };
  r.cols.forEach((c, i) => {
    const cx = x(i);
    for (const v of c.est.slice(0, SHOWN)) {
      const clipped = v < 0 || v > 1;
      out.push(el("circle", {
        cx: cx - off + (jr() - 0.5) * (narrow ? 8 : 14), cy: y(Math.min(1, Math.max(0, v))), r: 2.4,
        fill: clipped ? "none" : R.sut, stroke: clipped ? R.sut : "none", "stroke-width": 1, opacity: 0.5,
      }));
    }
    out.push(bracket(cx + off, c.med, c.half));
  });
  out.push(bracket(x(KS.length), r.known.est, r.known.half));
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W - 16, top + H + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c11-calibration",
  title: { en: "The corrected success rate as the calibration sample grows", zh: "校准样本增大时校正后的成功率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    noisy: (p) => ({ ...p, f: 0.5 }),
    worst: (p) => ({ ...p, f: 0.75 }),
  },
});
