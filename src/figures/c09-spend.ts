// What one system's trials spend, and how well the cheapest cap is known, on the book's
// simulated companion data (coding project, main design, infrastructure failures left
// out). Upper panel: every trial's total tokens with the budget opened up, one dot per
// trial (filled if it succeeded, hollow if not), with the median, the mean and the 90th
// percentile, and the cap at which tokens per success are lowest (lib/budget.ts). Lower
// panel: a task bootstrap of that minimum, as budget.py --boot computes it with the same
// generator and seed: each small dot is the cap and the value of the minimum in one
// resample of the tasks, the ring is the estimate on the data, and the two lines span the
// 95% ranges. The systems are simulated, not real models.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { log } from "bookkit/figures/lib/scale.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { SYSTEMS, cheapest, cheapestBoot, quantile, readoutFit, taskCount, trialsOf } from "./lib/budget.ts";

const X0 = 3e4, X1 = 1e7, Y0 = 2e5, Y1 = 4e6, REPS = 1000, SEED = 9;
const XT = [1e5, 3e5, 1e6, 3e6, 1e7], YT = [3e5, 1e6, 3e6];

const labels = {
  zh: {
    ok: "成功的试验", fail: "失败的试验", med: "中位数", mean: "平均数", p90: "第 90 百分位数", cap: "最低点的上限",
    boot: "重抽一次的最低点", est: "数据上的最低点与 95% 范围",
    x1: "每次试验用掉的 token（放开预算，对数刻度）", x2: "最低点所在的上限（对数刻度）", y2: "最低的每次成功的 token",
    w: "{v} 万",
    read: "编码与运维项目的 {s}（模拟数据，{nt} 个任务、{n} 次试验，不计基础设施错误）：放开预算时每次试验平均用 {mean} 万 token，中位数 {med} 万，第 90 百分位数 {p90} 万；最长的 10% 的试验用掉全部 token 的 {top}%，{fs}% 花在失败的试验上。每次成功的 token 在上限 {cap} 万处最低，为 {val} 万。任务自助法重抽 {reps} 次，最低点所在的上限 95% 范围是 {blo} 万到 {bhi} 万，最低值 {vlo} 万到 {vhi} 万。",
    describe: "编码与运维项目 {s} 的模拟数据：每次试验的 token 平均 {mean} 万、中位数 {med} 万；每次成功的 token 最低点在上限 {cap} 万处，自助法 95% 范围 {blo} 万到 {bhi} 万。",
  },
  en: {
    ok: "succeeded", fail: "failed", med: "median", mean: "mean", p90: "90th percentile", cap: "cap at the minimum",
    boot: "minimum in one resample", est: "minimum on the data, 95% ranges",
    x1: "Tokens per trial (budget opened up, log scale)", x2: "Cap at the minimum (log scale)", y2: "Lowest tokens per success",
    w: "{v}",
    read: "Coding project, {s} (simulated data, {nt} tasks, {n} trials, infrastructure errors left out): with the budget opened up a trial uses {mean} tokens on average, median {med}, 90th percentile {p90}; the longest 10% of trials use {top}% of all tokens and {fs}% goes to failed trials. Tokens per success are lowest at a cap of {cap}, at {val}. Over {reps} bootstrap resamples by task, the cap at the minimum has a 95% range of {blo} to {bhi}, and the lowest value {vlo} to {vhi} tokens.",
    describe: "Coding project, {s}, simulated data: {mean} tokens per trial on average, median {med}; tokens per success are lowest at a cap of {cap}, bootstrap 95% range {blo} to {bhi}.",
  },
};

const params = {
  system: {
    kind: "choice", label: { en: "System", zh: "被测系统" }, default: "M1-H1", control: "buttons",
    options: SYSTEMS.map((s) => ({ value: s, label: { en: s, zh: s } })),
  },
} as const;

type P = { system: string };

const wan = (v: number, lang: Lang) => lang === "zh" ? (v / 1e4).toFixed(1) : v < 1e6 ? `${Math.round(v / 1e3)}k` : `${+(v / 1e6).toFixed(3)}M`;

function stats(system: string) {
  const trials = trialsOf("coding", system), totals = trials.map((x) => x.total);
  const sum = totals.reduce((a, b) => a + b, 0), n = totals.length;
  const desc = [...totals].sort((a, b) => b - a);
  const top = desc.slice(0, Math.floor(n * 0.1)).reduce((a, b) => a + b, 0) / sum;
  const failed = trials.filter((x) => !Number.isFinite(x.at)).reduce((a, x) => a + x.total, 0) / sum;
  return { trials, n, mean: sum / n, med: quantile(totals, 0.5), p90: quantile(totals, 0.9), top, failed };
}

function vars(p: P, lang: Lang) {
  const st = stats(p.system), m = cheapest("coding", p.system), b = cheapestBoot("coding", p.system, REPS, SEED);
  return {
    s: p.system, n: st.n, nt: taskCount("coding", p.system),
    mean: wan(st.mean, lang), med: wan(st.med, lang), p90: wan(st.p90, lang), top: Math.round(st.top * 100), fs: (st.failed * 100).toFixed(1),
    cap: wan(m.budget, lang), val: wan(m.perSuccess, lang), reps: REPS,
    blo: wan(b.budget[0], lang), bhi: wan(b.budget[1], lang), vlo: wan(b.perSuccess[0], lang), vhi: wan(b.perSuccess[1], lang),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.sut, label: L.ok },
    { kind: "ring", color: C.ink3, label: L.fail },
    { kind: "line", color: C.ink2, label: L.med },
    { kind: "line", color: C.ink2, label: L.mean, dash: "6 3" },
    { kind: "line", color: C.ink2, label: L.p90, dash: "2 3" },
    { kind: "line", color: R.mark, label: L.cap, width: 2 },
  ]);
  out.push(lg.svg);

  const s = stats(p.system), m = cheapest("coding", p.system), b = cheapestBoot("coding", p.system, REPS, SEED);
  const fmtW = (v: number) => tpl(L.w, { v: lang === "zh" ? String(Math.round(v / 1e4)) : wan(v, lang) });

  // Upper panel: one dot per trial, spread over the height in a fixed pattern.
  const t1 = 14 + lg.height + 14, H1 = narrow ? 120 : 140;
  const yProbe = log([Y0, Y1], [0, 100]);
  const left = titledLeft({ scale: yProbe, count: 3, format: fmtW, ticks: YT }, narrow ? 40 : 52);
  const right = W - 24;
  const x = log([X0, X1], [left, right]);
  const cx = x(m.budget);
  out.push(el("rect", { x: cx, y: t1, width: right - cx, height: H1, fill: C.panel }));
  out.push(axis({ scale: x, orient: "bottom", at: t1 + H1, span: [t1, t1 + H1], title: L.x1, ticks: XT, format: fmtW }));
  const r = narrow ? 2.6 : 3;
  s.trials.forEach((tr, i) => {
    const yy = t1 + 8 + ((i * 0.6180339887) % 1) * (H1 - 16), xx = x(Math.max(X0, Math.min(X1, tr.total)));
    out.push(Number.isFinite(tr.at)
      ? el("circle", { cx: xx, cy: yy, r, fill: R.sut, opacity: 0.85 })
      : el("circle", { cx: xx, cy: yy, r, fill: "none", stroke: C.ink3, "stroke-width": 1.1 }));
  });
  for (const [v, dash] of [[s.med, undefined], [s.mean, "6 3"], [s.p90, "2 3"]] as Array<[number, string | undefined]>) {
    out.push(el("line", { x1: x(v), x2: x(v), y1: t1, y2: t1 + H1, stroke: C.ink2, "stroke-width": 1.6, "stroke-dasharray": dash }));
  }
  out.push(el("line", { x1: cx, x2: cx, y1: t1, y2: t1 + H1, stroke: R.mark, "stroke-width": 2 }));

  // Lower panel: the bootstrap of the minimum.
  const t2 = t1 + H1 + (narrow ? 66 : 52), H2 = narrow ? 150 : 170;
  const y = log([Y0, Y1], [t2 + H2, t2]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: narrow ? undefined : L.y2, ticks: YT, format: fmtW }));
  out.push(axis({ scale: x, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], title: L.x2, ticks: XT, format: fmtW }));
  if (narrow) out.push(text(left + 4, t2 - 6, L.y2, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const cl = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  b.budgets.forEach((bv, i) => {
    out.push(el("circle", { cx: x(cl(bv, X0, X1)), cy: y(cl(b.values[i], Y0, Y1)), r: 1.7, fill: R.sut, opacity: 0.22 }));
  });
  const ex = x(m.budget), ey = y(m.perSuccess);
  out.push(el("line", { x1: x(b.budget[0]), x2: x(b.budget[1]), y1: ey, y2: ey, stroke: R.mark, "stroke-width": 2 }));
  out.push(el("line", { x1: ex, x2: ex, y1: y(b.perSuccess[0]), y2: y(b.perSuccess[1]), stroke: R.mark, "stroke-width": 2 }));
  out.push(el("circle", { cx: ex, cy: ey, r: 5, fill: C.paper, stroke: R.mark, "stroke-width": 2 }));
  const lg2 = legend(10, t2 + H2 + 52, W - 20, [
    { kind: "dot", color: R.sut, label: L.boot },
    { kind: "ring", color: R.mark, label: L.est },
  ]);
  out.push(lg2.svg);

  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, t2 + H2 + 52 + lg2.height + 18);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c09-spend",
  title: { en: "What the trials spend, and how well the cheapest cap is known", zh: "试验的花费，以及最低点估得有多准" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
