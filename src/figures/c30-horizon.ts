// How METR's 50% time horizon is fitted, and why its upper end depends on the longest
// tasks (real data: METR's Time Horizon 1.1 per-task results file, task_results_1_1.yaml,
// linked from its time-horizons page and downloaded on 15 December 2026). For each of two
// models, every one of the 228 tasks is copied as [human minutes, successes, runs,
// family number]; task names are left out and families are numbered in alphabetical
// order of their names (79 families); human minutes are rounded to four significant
// figures. The page licenses its data under CC BY 4.0 and asks for attribution to METR;
// the changes above (task names removed, families renumbered, minutes rounded) are the
// only ones made to the data.
//
// The fit follows METR's public analysis code (eval-analysis-public): a logistic
// regression of a run's success on log2 of the human minutes, with each task's success
// share as the response and a weight of 1 / sqrt(number of tasks in its family), the
// weights summing to one, and a regularization of 1e-5 on the slope. On the full suite
// this reproduces the coefficients in METR's file (Claude 3.7 Sonnet: intercept 3.535,
// slope −0.597, 60.4 min; Claude Opus 4.6: 3.912, −0.412, 719 min). The 50% horizon is
// 2^(−intercept / slope) minutes.
//
// The interval is this book's recomputation of METR's hierarchical bootstrap: families
// drawn with replacement, then tasks within each drawn family, then each task's runs
// redrawn as Bernoulli trials at its observed share; 1,000 draws, seeded. The band is the
// pointwise 2.5% and 97.5% of the fitted curves, the bar on the 50% line the percentiles
// of the horizon. METR's published 95% intervals for the full suite are shown beside it
// in the readout; the small difference comes from the random draws and from details of
// the resampling.
//
// The reader keeps only the tasks up to a given human time (30 h keeps all 228), as if
// the suite had no longer tasks, and the weights are recomputed on what is left. When the
// upper end of the interval passes the longest task kept, the readout says so instead
// of printing a number, as METR's own charts write "beyond the longest task".

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { frame, legend } from "bookkit/figures/lib/plot.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { bandPath, el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { readoutNum } from "./lib/intervals.ts";

// [human minutes, successes, runs, family number] for each task, sorted by minutes.
const SONNET37 = [
  0.02,6,6,11,0.027,6,6,11,0.028,6,6,11,0.029,6,6,11,0.032,6,6,11,0.032,6,6,11,0.036,6,6,11,
  0.038,6,6,32,0.042,6,6,32,0.043,6,6,32,0.043,6,6,32,0.044,6,6,11,0.044,6,6,19,0.044,6,6,32,
  0.047,6,6,32,0.053,6,6,32,0.054,6,6,32,0.055,6,6,32,0.058,6,6,32,0.059,6,6,32,0.061,6,6,32,
  0.064,6,6,19,0.064,6,6,32,0.065,6,6,32,0.066,6,6,11,0.066,6,6,19,0.068,6,6,32,0.068,6,6,32,
  0.069,6,6,8,0.069,6,6,19,0.069,6,6,32,0.071,6,6,8,0.078,6,6,11,0.081,6,6,32,0.081,6,6,32,
  0.082,6,6,8,0.085,6,6,8,0.085,6,6,8,0.085,6,6,19,0.095,6,6,8,0.095,6,6,32,0.096,4,6,19,
  0.097,6,6,19,0.099,6,6,8,0.101,6,6,8,0.106,6,6,8,0.132,6,6,61,0.134,6,6,11,0.152,6,6,61,
  0.158,6,6,11,0.163,6,6,61,0.169,6,6,11,0.17,6,6,8,0.172,6,6,11,0.173,6,6,11,0.196,6,6,61,
  0.202,6,6,61,0.206,6,6,61,0.255,6,6,61,0.274,6,6,61,0.282,6,6,11,0.298,3,6,61,0.404,6,6,11,
  0.43,6,6,11,0.461,6,6,11,0.72,6,6,11,0.954,4,4,56,1,2,4,21,1,4,4,21,1.085,4,4,78,1.784,4,4,45,
  1.869,3,4,78,1.995,4,4,13,2,4,4,21,2,4,4,21,2.102,4,4,56,2.119,4,4,57,2.389,0,4,62,2.919,4,4,57,
  3.044,0,4,62,3.113,4,4,42,3.263,4,4,22,4.091,4,4,45,4.525,4,4,59,5.132,4,4,66,5.553,0,4,62,
  6,4,4,24,6,3,4,24,6,4,4,24,6,4,4,24,6,4,4,24,6,3,4,24,6,4,4,24,6.087,4,4,57,6.276,4,4,66,
  6.517,4,4,56,6.684,4,4,35,7.18,4,4,57,7.571,4,4,46,7.866,4,4,10,8.124,4,4,51,8.152,4,4,56,
  8.533,0,4,65,9.007,4,4,37,9.361,4,4,76,9.74,2,4,17,10,0,4,16,10,0,4,16,10.15,4,4,37,
  11.23,4,4,54,12.04,0,4,16,12.11,3,4,46,12.18,4,4,57,12.44,4,4,43,12.81,4,4,43,13.73,4,4,43,
  14.5,4,4,37,14.74,4,4,47,14.77,4,4,37,15,4,4,64,15.99,3,4,46,16,4,4,49,16.66,3,4,42,
  17.36,4,4,62,17.6,0,4,16,18.46,3,4,29,20.7,4,4,55,20.92,4,4,56,22,4,4,29,22.2,4,4,76,
  24.47,2,4,27,25,4,4,62,25.19,2,4,55,26.95,4,4,22,27,0,4,49,27.43,3,3,71,27.77,4,4,37,30,4,4,64,
  30.23,4,4,26,32.44,4,4,56,36.72,0,4,16,38.51,4,4,57,39.16,4,4,51,40.65,4,4,51,43.73,4,4,28,
  45,4,4,35,45.26,4,4,76,46.44,4,4,28,47,1,4,72,49.19,3,4,67,49.35,4,4,37,50.57,2,4,75,
  52.14,3,4,50,53.93,0,4,55,58.74,0,4,28,60,0,4,60,63.87,0,4,16,65.13,1,4,57,79.86,2,4,27,
  83.22,4,4,26,87.31,4,4,39,90,4,4,35,90,0,4,72,90.46,3,4,28,95.45,4,4,26,110.1,3,4,9,120,0,4,14,
  129.3,0,4,51,137.9,0,3,53,146.5,0,4,39,171.4,0,4,28,180,0,4,28,180,0,4,70,240,0,4,1,240,3,4,2,
  240,0,6,20,240,0,4,36,240,0,4,73,247.8,0,4,28,265,0,3,52,270,0,4,60,300,3,4,18,300,0,4,70,
  306.7,0,3,77,310.9,4,4,12,319.5,1,4,52,345.6,0,4,31,360,4,4,12,360,4,4,18,360,0,3,25,360,0,4,41,
  360,0,4,55,391.4,0,4,38,403.5,0,4,28,450,3,4,69,455.2,0,4,3,466.7,1,4,49,480,0,4,4,480,0,4,5,
  480,0,4,6,480,0,4,23,480,0,4,30,480,0,4,48,480,0,4,48,480,2,4,48,480,0,4,48,480,0,4,55,
  480,0,4,55,480,0,4,70,484.3,0,4,68,493,0,4,7,521.5,0,4,38,600,0,4,20,600,0,4,33,600,0,4,40,
  600,1,4,58,600,4,6,77,660,0,4,15,665,0,4,28,720,0,4,58,870,0,4,74,877,0,4,0,925.6,0,4,34,
  960,0,4,40,1080,0,4,20,1112,0,4,38,1200,0,4,44,1800,0,4,63,
];
const OPUS46 = [
  0.02,6,6,11,0.027,6,6,11,0.028,6,6,11,0.029,6,6,11,0.032,6,6,11,0.032,6,6,11,0.036,6,6,11,
  0.038,6,6,32,0.042,6,6,32,0.043,6,6,32,0.043,6,6,32,0.044,6,6,11,0.044,6,6,19,0.044,6,6,32,
  0.047,6,6,32,0.053,6,6,32,0.054,6,6,32,0.055,6,6,32,0.058,6,6,32,0.059,6,6,32,0.061,6,6,32,
  0.064,6,6,19,0.064,6,6,32,0.065,6,6,32,0.066,6,6,11,0.066,6,6,19,0.068,6,6,32,0.068,6,6,32,
  0.069,6,6,8,0.069,6,6,19,0.069,6,6,32,0.071,6,6,8,0.078,6,6,11,0.081,6,6,32,0.081,6,6,32,
  0.082,6,6,8,0.085,6,6,8,0.085,6,6,8,0.085,6,6,19,0.095,6,6,8,0.095,6,6,32,0.096,6,6,19,
  0.097,6,6,19,0.099,6,6,8,0.101,6,6,8,0.106,6,6,8,0.132,6,6,61,0.134,6,6,11,0.152,6,6,61,
  0.158,6,6,11,0.163,6,6,61,0.169,6,6,11,0.17,5,6,8,0.172,6,6,11,0.173,6,6,11,0.196,6,6,61,
  0.202,6,6,61,0.206,6,6,61,0.255,6,6,61,0.274,6,6,61,0.282,6,6,11,0.298,1,6,61,0.404,6,6,11,
  0.43,6,6,11,0.461,6,6,11,0.72,6,6,11,0.954,6,6,56,1,2,6,21,1,6,6,21,1.085,6,6,78,1.784,6,6,45,
  1.869,6,6,78,1.995,6,6,13,2,5,6,21,2,6,6,21,2.102,6,6,56,2.119,6,6,57,2.389,6,6,62,2.919,6,6,57,
  3.044,6,6,62,3.113,6,6,42,3.263,6,6,22,4.091,0,6,45,4.525,6,6,59,5.132,6,6,66,5.553,6,6,62,
  6,6,6,24,6,6,6,24,6,6,6,24,6,3,6,24,6,6,6,24,6,6,6,24,6,6,6,24,6.087,6,6,57,6.276,6,6,66,
  6.517,6,6,56,6.684,6,6,35,7.18,6,6,57,7.571,6,6,46,7.866,6,6,10,8.124,6,6,51,8.152,6,6,56,
  8.533,6,6,65,9.007,6,6,37,9.361,5,5,76,9.74,6,6,17,10,0,6,16,10,0,6,16,10.15,6,6,37,
  11.23,6,6,54,12.04,6,6,16,12.11,6,6,46,12.18,6,6,57,12.44,6,6,43,12.81,6,6,43,13.73,6,6,43,
  14.5,6,6,37,14.74,6,6,47,14.77,6,6,37,15,6,6,64,15.99,6,6,46,16,6,6,49,16.66,6,6,42,
  17.36,6,6,62,17.6,6,6,16,18.46,6,6,29,20.7,6,6,55,20.92,6,6,56,22,6,6,29,22.2,6,6,76,
  24.47,6,6,27,25,6,6,62,25.19,6,6,55,26.95,6,6,22,27,4,6,49,27.43,6,6,71,27.77,6,6,37,30,6,6,64,
  30.23,6,6,26,32.44,6,6,56,36.72,6,6,16,38.51,6,6,57,39.16,6,6,51,40.65,6,6,51,43.73,6,6,28,
  45,6,6,35,45.26,5,6,76,46.44,6,6,28,47,6,6,72,49.19,6,6,67,49.35,6,6,37,50.57,6,6,75,
  52.14,1,6,50,53.93,6,6,55,58.74,6,6,28,60,6,6,60,63.87,2,6,16,65.13,6,6,57,79.86,6,6,27,
  83.22,6,6,26,87.31,4,6,39,90,6,6,35,90,5,6,72,90.46,6,6,28,95.45,6,6,26,110.1,6,6,9,120,0,6,14,
  129.3,2,6,51,137.9,6,6,53,146.5,3,6,39,171.4,6,6,28,180,0,6,28,180,1,7,70,240,0,6,1,240,1,8,2,
  240,0,6,20,240,0,8,36,240,6,6,73,247.8,6,6,28,265,6,6,52,270,6,6,60,300,6,6,18,300,0,8,70,
  306.7,7,8,77,310.9,6,6,12,319.5,6,6,52,345.6,0,6,31,360,6,6,12,360,6,6,18,360,5,6,25,360,6,6,41,
  360,6,6,55,391.4,0,6,38,403.5,5,6,28,450,6,6,69,455.2,8,8,3,466.7,6,6,49,480,8,8,4,480,8,8,5,
  480,6,7,6,480,0,6,23,480,0,6,30,480,5,6,48,480,3,6,48,480,6,6,48,480,5,6,48,480,1,6,55,
  480,6,6,55,480,0,7,70,484.3,3,6,68,493,8,8,7,521.5,0,6,38,600,0,6,20,600,0,6,33,600,0,6,40,
  600,6,6,58,600,8,8,77,660,0,8,15,665,2,6,28,720,5,6,58,870,1,7,74,877,5,6,0,925.6,0,6,34,
  960,0,6,40,1080,0,6,20,1112,2,6,38,1200,0,6,44,1800,6,6,63,
];

interface Task { m: number; s: number; n: number; f: number }
function parse(flat: number[]): Task[] {
  const out: Task[] = [];
  for (let i = 0; i < flat.length; i += 4) out.push({ m: flat[i], s: flat[i + 1], n: flat[i + 2], f: flat[i + 3] });
  return out;
}

type Model = "sonnet37" | "opus46";
// METR's published 50% horizon and 95% interval on the full suite, in minutes
// (benchmark_results_1_1.yaml).
const MODELS: Record<Model, { name: string; tasks: Task[]; pub: [number, number, number] }> = {
  sonnet37: { name: "Claude 3.7 Sonnet", tasks: parse(SONNET37), pub: [60.39, 33.01, 104.23] },
  opus46: { name: "Claude Opus 4.6", tasks: parse(OPUS46), pub: [718.81, 316.69, 3633.79] },
};

const B = 1000;
const XMIN = 0.01, XMAX = 6000; // minutes: 0.6 seconds to 100 hours
const LONG = 480; // 8 hours
const GRID = Array.from({ length: 81 }, (_, i) => XMIN * (XMAX / XMIN) ** (i / 80));

const sigmoid = (z: number) => 1 / (1 + Math.exp(-Math.max(-50, Math.min(50, z))));
const softplus = (z: number) => (z > 0 ? z + Math.log1p(Math.exp(-z)) : Math.log1p(Math.exp(z)));

// Weighted logistic regression of the success share y on x = log2(minutes), weights
// normalized to sum to one, a 1e-5 penalty on the slope (as METR's sklearn call with
// C = 1e5); Newton steps halved until the penalized log-likelihood does not fall.
function fit(x: number[], y: number[], w: number[]): [number, number] {
  const sw = w.reduce((a, b) => a + b, 0), wn = w.map((v) => v / sw), n = x.length;
  const ll = (a0: number, a1: number) => {
    let s = 0;
    for (let i = 0; i < n; i++) { const z = a0 + a1 * x[i]; s += wn[i] * (y[i] * z - softplus(z)); }
    return s - 0.5e-5 * a1 * a1;
  };
  let b0 = 0, b1 = -0.5, cur = ll(b0, b1);
  for (let it = 0; it < 60; it++) {
    let g0 = 0, g1 = -1e-5 * b1, h00 = 1e-9, h01 = 0, h11 = 1e-5;
    for (let i = 0; i < n; i++) {
      const p = sigmoid(b0 + b1 * x[i]), r = wn[i] * (y[i] - p), v = wn[i] * p * (1 - p);
      g0 += r; g1 += r * x[i]; h00 += v; h01 += v * x[i]; h11 += v * x[i] * x[i];
    }
    const det = h00 * h11 - h01 * h01, d0 = (h11 * g0 - h01 * g1) / det, d1 = (h00 * g1 - h01 * g0) / det;
    let t = 1, n0 = b0 + d0, n1 = b1 + d1, v = ll(n0, n1);
    while (v < cur - 1e-14 && t > 1e-6) { t /= 2; n0 = b0 + t * d0; n1 = b1 + t * d1; v = ll(n0, n1); }
    b0 = n0; b1 = n1; cur = v;
    if (Math.max(Math.abs(t * d0), Math.abs(t * d1)) < 1e-10) break;
  }
  return [b0, b1];
}
const horizonOf = (b0: number, b1: number) => (b1 < 0 ? 2 ** (-b0 / b1) : Infinity);
// The q quantile with linear interpolation between order statistics (numpy's default).
function quantile(sorted: number[], q: number): number {
  const h = (sorted.length - 1) * q, lo = Math.floor(h), hi = Math.ceil(h);
  if (!Number.isFinite(sorted[hi])) return sorted[hi];
  return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]);
}

interface Result { tasks: Task[]; kept: boolean[]; b: [number, number]; h: number; lo: number; hi: number; band: [number[], number[]]; n: number; long: number }
const cache = new Map<string, Result>();
function analyse(model: Model, cap: number): Result {
  const key = `${model}/${cap}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const all = MODELS[model].tasks, kept = all.map((t) => t.m <= cap + 1e-9);
  const tasks = all.filter((_, i) => kept[i]);
  const size = new Map<number, number>();
  for (const t of tasks) size.set(t.f, (size.get(t.f) ?? 0) + 1);
  const w = tasks.map((t) => 1 / Math.sqrt(size.get(t.f) as number));
  const x = tasks.map((t) => Math.log2(t.m)), y = tasks.map((t) => t.s / t.n);
  const b = fit(x, y, w);
  // Hierarchical bootstrap: families, then tasks within each family, then runs.
  const byFamily = new Map<number, number[]>();
  tasks.forEach((t, i) => { const l = byFamily.get(t.f); if (l) l.push(i); else byFamily.set(t.f, [i]); });
  const fams = [...byFamily.keys()], r = rng(3001);
  const hs: number[] = [], c0: number[] = [], c1: number[] = [];
  for (let k = 0; k < B; k++) {
    const bx: number[] = [], by: number[] = [], bw: number[] = [];
    for (let j = 0; j < fams.length; j++) {
      const ids = byFamily.get(fams[Math.floor(r() * fams.length)]) as number[];
      for (let q = 0; q < ids.length; q++) {
        const i = ids[Math.floor(r() * ids.length)], t = tasks[i], p = t.s / t.n;
        let s = 0;
        for (let u = 0; u < t.n; u++) if (r() < p) s++;
        bx.push(x[i]); by.push(s / t.n); bw.push(w[i]);
      }
    }
    const [a0, a1] = fit(bx, by, bw);
    c0.push(a0); c1.push(a1); hs.push(horizonOf(a0, a1));
  }
  hs.sort((a, b2) => a - b2);
  const lo: number[] = [], hi: number[] = [];
  for (const gx of GRID) {
    const lx = Math.log2(gx), ps = c0.map((a0, k) => sigmoid(a0 + c1[k] * lx)).sort((a, b2) => a - b2);
    lo.push(quantile(ps, 0.025)); hi.push(quantile(ps, 0.975));
  }
  const out: Result = {
    tasks: all, kept, b, h: horizonOf(b[0], b[1]), lo: quantile(hs, 0.025), hi: quantile(hs, 0.975),
    band: [lo, hi], n: tasks.length, long: tasks.filter((t) => t.m >= LONG).length,
  };
  cache.set(key, out);
  return out;
}

// A duration in minutes, in words.
function dur(min: number, lang: Lang): string {
  const zh = lang === "zh";
  if (min < 1) return zh ? `${Math.round(min * 60)} 秒` : `${Math.round(min * 60)} s`;
  if (min < 90) return zh ? `${Math.round(min)} 分钟` : `${Math.round(min)} min`;
  const h = min / 60, s = h >= 10 || Math.abs(h - Math.round(h)) < 0.05 ? String(Math.round(h)) : h.toFixed(1);
  return zh ? `${s} 小时` : `${s} h`;
}
const TICK_ZH: Record<string, string> = { "0.0166667": "1 秒", "1": "1 分钟", "10": "10 分钟", "60": "1 小时", "480": "8 小时", "1800": "30 小时" };
const TICK_EN: Record<string, string> = { "0.0166667": "1 s", "1": "1 min", "10": "10 min", "60": "1 h", "480": "8 h", "1800": "30 h" };
const tickKey = (v: number) => String(Number(v.toPrecision(6)));

const labels = {
  zh: {
    x: "人类专家完成任务的用时（对数刻度）", y: "成功比例",
    task: "一个任务的成功比例", dropped: "超出上限、未参与拟合的任务", fit: "逻辑斯谛拟合", band: "自助法 95% 区间带",
    cap: "留下的最长的任务",
    read: "{model}，人类用时不超过 {cap}的 {n} 个任务，{long}。拟合出的 50% 时间跨度为 {h}，自助法 95% 区间{range}{ratio}。{tail}",
    long: "其中 8 小时及以上的 {k} 个", long8: "其中正好 8 小时的 {k} 个", noLong: "没有 8 小时及以上的任务",
    rangeIn: "从 {lo}到 {hi}", rangeOut: "的下限为 {lo}，上限超出最长的任务",
    ratio: "，上限是点估计的 {r} 倍",
    pubIn: "METR 公布的区间是 {plo}到 {phi}，本书的重算与它相差不大。",
    pubOut: "METR 公布的区间是 {plo}到 {phi}，上限同样超出了最长的任务。",
    beyondTail: "上限超出了留下的最长的任务，这个区间只说明时间跨度大约不短于 {lo}，说不出它最多有多长。",
    pointTail: "点估计本身也落在留下的最长的任务之外，是把曲线外推出去的结果。",
    describe: "{model}，人类用时不超过 {cap}的任务：50% 时间跨度 {h}，95% 区间{range}。",
  },
  en: {
    x: "Time a human expert takes (log scale)", y: "Proportion of successes",
    task: "one task's proportion of successes", dropped: "task above the cap, not fitted", fit: "logistic fit", band: "bootstrap 95% band",
    cap: "longest task kept",
    read: "{model}, the {n} tasks a human finishes within {cap}, {long}. The fitted 50% horizon is {h}, with a bootstrap 95% interval {range}{ratio}. {tail}",
    ratio: "; the upper end is {r} times the point estimate",
    long: "{k} of them 8 hours or longer", long8: "{k} of them exactly 8 hours", noLong: "none of them 8 hours or longer",
    rangeIn: "from {lo} to {hi}", rangeOut: "from {lo} to beyond the longest task",
    pubIn: "METR's published interval is {plo} to {phi}; this book's recomputation is close to it.",
    pubOut: "METR's published interval is {plo} to {phi}; its upper end also lies beyond the longest task.",
    beyondTail: "The upper end lies beyond the longest task kept, so the interval says only that the horizon is at least about {lo}, not how long it could be.",
    pointTail: "The point estimate itself lies beyond the longest task kept: it is the curve extrapolated.",
    describe: "{model}, tasks up to {cap}: 50% horizon {h}, 95% interval {range}.",
  },
};

const params = {
  model: {
    kind: "choice", label: { en: "Model", zh: "模型" }, default: "sonnet37", control: "buttons",
    options: [
      { value: "sonnet37", label: { en: "Claude 3.7 Sonnet", zh: "Claude 3.7 Sonnet" } },
      { value: "opus46", label: { en: "Claude Opus 4.6", zh: "Claude Opus 4.6" } },
    ],
  },
  cap: {
    kind: "choice", label: { en: "Keep tasks a human finishes within", zh: "只留下人类用时不超过" }, default: 1800, control: "buttons",
    options: [
      { value: 1800, label: { en: "30 h (all)", zh: "30 小时（全部）" } },
      { value: 960, label: { en: "16 h", zh: "16 小时" } },
      { value: 480, label: { en: "8 h", zh: "8 小时" } },
      { value: 240, label: { en: "4 h", zh: "4 小时" } },
      { value: 120, label: { en: "2 h", zh: "2 小时" } },
    ],
  },
} as const;

type P = { model: Model; cap: number };

function vars(p: P, lang: Lang) {
  const L = labels[lang], a = analyse(p.model, p.cap), M = MODELS[p.model];
  const hiOut = !(a.hi <= p.cap), pointOut = a.h > p.cap;
  const pubOut = M.pub[2] > p.cap;
  let tail = "";
  if (pointOut) tail = L.pointTail;
  else if (hiOut) tail = tpl(L.beyondTail, { lo: dur(a.lo, lang) });
  if (p.cap === 1800) tail = `${tpl(pubOut ? L.pubOut : L.pubIn, { plo: dur(M.pub[1], lang), phi: dur(M.pub[2], lang) })}${tail && !pubOut ? tail : ""}`;
  return {
    model: M.name, cap: dur(p.cap, lang), n: a.n, long: a.long ? tpl(p.cap === LONG ? L.long8 : L.long, { k: a.long }) : L.noLong,
    h: dur(a.h, lang), range: tpl(hiOut ? L.rangeOut : L.rangeIn, { lo: dur(a.lo, lang), hi: dur(a.hi, lang) }),
    ratio: hiOut ? "" : tpl(L.ratio, { r: (a.hi / a.h).toFixed(1) }), tail,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const a = analyse(p.model, p.cap);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.task },
    { kind: "ring", color: C.ink3, label: L.dropped },
    { kind: "line", color: R.sut, label: L.fit, width: 2 },
    { kind: "band", color: R.sutBand, label: L.band },
  ]);
  out.push(lg.svg);
  // The left margin keeps the rotated y title, ascenders included, inside the figure.
  const H = narrow ? 220 : 260;
  const left = titledLeft({ scale: linear([0, 1], [H, 0]), count: 5, format: (v) => pct(v) }, narrow ? 44 : 56) + 2;
  const f = frame({ w: W, top: 14 + lg.height + 22, height: H, yDomain: [0, 1], yTitle: L.y, yCount: 5, yFormat: (v) => pct(v), left, right: W - 12 });
  const x = log([XMIN, XMAX], [f.left, f.right]);
  const ticks = narrow ? [1 / 60, 1, 60, 1800] : [1 / 60, 1, 10, 60, 480, 1800];
  const T = lang === "zh" ? TICK_ZH : TICK_EN;
  out.push(axis({ scale: f.y, orient: "left", at: f.left, span: [f.left, f.right], title: L.y, count: 5, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: f.bottom, span: [f.top, f.bottom], title: L.x, ticks, format: (v) => T[tickKey(v)] ?? "" }));
  out.push(el("line", { x1: f.left, x2: f.right, y1: f.y(0.5), y2: f.y(0.5), stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "4 3" }));
  // The longest task kept, labelled above the plot on the side with more room.
  const cx = x(p.cap), capLeft = cx > (f.left + f.right) / 2;
  out.push(el("line", { x1: cx, x2: cx, y1: f.top - 4, y2: f.bottom, stroke: C.ink2, "stroke-width": 1.2, "stroke-dasharray": "2 3" }));
  out.push(text(capLeft ? cx - 5 : cx + 5, f.top - 8, `${L.cap} ${dur(p.cap, lang)}`, { "font-size": TYPE.small, "text-anchor": capLeft ? "end" : "start", class: "fig-t-muted fig-t-halo" }));
  // Band and curve over the whole axis.
  const [blo, bhi] = a.band;
  out.push(el("path", { d: bandPath(GRID.map((gx, i) => [x(gx), f.y(bhi[i])]), GRID.map((gx, i) => [x(gx), f.y(blo[i])])), fill: R.sutBand, stroke: "none" }));
  out.push(el("path", { d: linePath(GRID.map((gx) => [x(gx), f.y(sigmoid(a.b[0] + a.b[1] * Math.log2(gx)))])), fill: "none", stroke: R.sut, "stroke-width": 2 }));
  // Tasks: filled if fitted, hollow if above the cap.
  const rad = narrow ? 2 : 2.4;
  out.push(g({}, ...a.tasks.map((t, i) => a.kept[i]
    ? el("circle", { cx: x(t.m), cy: f.y(t.s / t.n), r: rad, fill: R.sut, opacity: 0.45 })
    : el("circle", { cx: x(t.m), cy: f.y(t.s / t.n), r: rad + 0.3, fill: "none", stroke: C.ink3, "stroke-width": 1.1 }))));
  // The horizon and its interval on the 50% line. Up to the longest task kept the interval
  // is a solid bar; where its upper end passes that task, the rest is a dashed line with an
  // arrow at the plot's edge, since the data say nothing about how far it goes.
  const y5 = f.y(0.5), clampX = (m: number) => x(Math.min(XMAX, Math.max(XMIN, m)));
  const solidEnd = Math.min(a.hi, p.cap), capOut = !(a.hi <= p.cap);
  if (a.lo < solidEnd) out.push(el("line", { x1: clampX(a.lo), x2: clampX(solidEnd), y1: y5, y2: y5, stroke: C.ink, "stroke-width": 3, "stroke-linecap": "round" }));
  if (capOut) {
    const xs = clampX(Math.max(a.lo, p.cap)), xe = f.right - 7;
    out.push(el("line", { x1: xs, x2: xe - 1, y1: y5, y2: y5, stroke: C.ink, "stroke-width": 2, "stroke-dasharray": "4 3" }));
    out.push(el("path", { d: `M${xe - 1},${y5 - 5} L${xe + 7},${y5} L${xe - 1},${y5 + 5} Z`, fill: C.ink }));
  }
  if (a.h <= XMAX) out.push(el("circle", { cx: x(a.h), cy: y5, r: 4.6, fill: C.ink, stroke: C.paper, "stroke-width": 1.6 }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c30-horizon",
  title: { en: "Fitting a 50% time horizon, and the longest tasks", zh: "50% 时间跨度的拟合与最长的任务" },
  labels,
  params,
  snapshots: {
    opus: (p) => ({ ...p, model: "opus46" }),
    opus16: (p) => ({ ...p, model: "opus46", cap: 960 }),
    opus8: (p) => ({ ...p, model: "opus46", cap: 480 }),
    sonnet4: (p) => ({ ...p, cap: 240 }),
    sonnet2: (p) => ({ ...p, cap: 120 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
