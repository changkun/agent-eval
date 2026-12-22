// How the resource limit of the evaluation container changes measured success, and the
// ranking of two agents, in a constructed model (the book's own numbers, not data). The
// model follows the pattern Anthropic described for Terminal-Bench 2.0: some agents
// first install large dependencies, which a tight memory limit kills before any solution
// code is written, while a lean approach fits under any limit.
//
// 60 tasks; each has a difficulty d_t ~ N(0, 1.2) and, with probability 0.5, is a task
// where a heavy approach exists. Agent A always takes the lean approach: success with
// probability σ(0.3 − d_t), peak memory 0.55 × exp(0.3 z) of the task's specified limit.
// Agent B on a heavy-approach task takes the heavy approach with probability 0.9 (0.1
// elsewhere): success with probability σ(0.7 − d_t) when it is allowed to run, peak
// memory 2.0 × exp(0.35 z); otherwise B behaves like A. A trial whose peak exceeds the
// limit (1×, 1.5×, 2×, 3×, 5× the specification, or none) is killed and does not
// succeed. All draws (difficulties, approach, memory, success) are made once with a fixed
// seed for up to 10 trials per task (the two agents' trials independently), and every
// limit uses the same draws, so the curves differ only by the limit. The figure is one
// draw of the model. Integrated over the model's own distributions, B − A (kills counted
// as failures) is about −26.5 points at 1×, −0.1 at 3× and +3.8 with no limit. Seed 2851
// is the closest of seeds 1 to 3,000 to these expectations (squared distance over every
// limit at 3, 5 and 10 trials, plus the left-out count at 3 trials). With no limit, the
// 95% interval of B − A excludes 0 in about 31% of the 3,000 draws at 10 trials per task
// and 12% at 3.
//
// Two counts of the killed trials: as failures (the deployment imposes the same limit,
// so a kill is a limit ending) or left out (the kill came from an evaluation limit the
// deployment does not have: an infrastructure error to fix and rerun). Upper panel: each
// agent's success rate per limit, 95% t interval over tasks (tasks with no counted trial
// drop out). Lower panel: B − A, paired by task, 95% t interval. The reader picks the
// number of trials per task, the count, and the limit the readout reports on.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutFit, tq } from "./lib/budget.ts";
import { R } from "./lib/roles.ts";
import { normal, rng } from "./lib/sim.ts";

const N = 60, KMAX = 10;
const LIMITS = [1, 1.5, 2, 3, 5, Infinity];
const sig = (x: number) => 1 / (1 + Math.exp(-x));

interface Trial { okA: boolean; okB: boolean; memA: number; memB: number }
const TASKS: Trial[][] = (() => {
  const r = rng(2851), z = normal(r);
  const out: Trial[][] = [];
  for (let t = 0; t < N; t++) {
    const d = 1.2 * z();
    const heavyTask = r() < 0.5;
    const list: Trial[] = [];
    for (let i = 0; i < KMAX; i++) {
      const uA = r(), uB = r(), heavy = r() < (heavyTask ? 0.9 : 0.1);
      const memA = 0.55 * Math.exp(0.3 * z());
      const memB = heavy ? 2.0 * Math.exp(0.35 * z()) : 0.55 * Math.exp(0.3 * z());
      list.push({ okA: uA < sig(0.3 - d), okB: uB < sig(heavy ? 0.7 - d : 0.3 - d), memA, memB });
    }
    out.push(list);
  }
  return out;
})();

interface Est { mean: number; lo: number; hi: number; n: number }
function tInt(xs: number[]): Est {
  const n = xs.length, mean = xs.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(xs.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, n - 1));
  const half = n > 1 ? tq(0.975, n - 1) * sd / Math.sqrt(n) : 0;
  return { mean, lo: mean - half, hi: mean + half, n };
}

type Count = "fail" | "out";
// Per task: success rate of each agent under the limit, by the chosen count; null when
// no trial of the task is counted.
function taskRates(lim: number, k: number, count: Count): Array<[number | null, number | null]> {
  return TASKS.map((list) => {
    const use = list.slice(0, k);
    const rate = (ok: (x: Trial) => boolean, mem: (x: Trial) => number) => {
      const kept = count === "fail" ? use : use.filter((x) => mem(x) <= lim);
      if (!kept.length) return null;
      return kept.filter((x) => ok(x) && mem(x) <= lim).length / kept.length;
    };
    return [rate((x) => x.okA, (x) => x.memA), rate((x) => x.okB, (x) => x.memB)];
  });
}

function stats(lim: number, k: number, count: Count) {
  const tr = taskRates(lim, k, count);
  const a = tInt(tr.flatMap(([x]) => (x === null ? [] : [x])));
  const b = tInt(tr.flatMap(([, y]) => (y === null ? [] : [y])));
  const d = tInt(tr.flatMap(([x, y]) => (x === null || y === null ? [] : [y - x])));
  const use = TASKS.flatMap((l) => l.slice(0, k));
  const killA = use.filter((x) => x.memA > lim).length / use.length;
  const killB = use.filter((x) => x.memB > lim).length / use.length;
  return { a, b, d, killA, killB };
}

// Short names (ticks, buttons) and the phrase the readout uses.
const LIM = {
  zh: { short: ["1 倍", "1.5 倍", "2 倍", "3 倍", "5 倍", "不设上限"], long: ["上限 1 倍", "上限 1.5 倍", "上限 2 倍", "上限 3 倍", "上限 5 倍", "不设上限"] },
  en: { short: ["1×", "1.5×", "2×", "3×", "5×", "no limit"], long: ["at 1×", "at 1.5×", "at 2×", "at 3×", "at 5×", "with no limit"] },
};

const labels = {
  zh: {
    A: "甲：精简的默认做法", B: "乙：先装大依赖",
    x: "内存上限（任务规定值的倍数）", y: "成功率", yd: "乙 − 甲（百分点）",
    read: "{count}，每个任务 {k} 次试验，{lim}：甲 {a}（{alo} 到 {ahi}），乙 {b}（{blo} 到 {bhi}）；乙 − 甲 {d} 个百分点（95% 区间 {dlo} 到 {dhi}），{verdict}。被上限杀掉的试验：甲 {ka}，乙 {kb}。",
    fail: "被杀掉的试验记为失败", out: "被杀掉的试验不计",
    up: "区间不含 0，乙更高", down: "区间不含 0，甲更高", none: "区间含 0，分不出高下",
    describe: "构造的例子：两个 agent 在六种内存上限下的成功率与差（{count}，每个任务 {k} 次试验）。{lim}时，乙 − 甲为 {d} 个百分点（{dlo} 到 {dhi}）。",
  },
  en: {
    A: "A: lean approach by default", B: "B: installs large dependencies first",
    x: "Memory limit (multiple of the task's specification)", y: "Success rate", yd: "B − A (percentage points)",
    read: "{count}, {k} trials per task, {lim}: A {a} ({alo} to {ahi}), B {b} ({blo} to {bhi}); B − A {d} percentage points (95% interval {dlo} to {dhi}), {verdict}. Trials killed by the limit: A {ka}, B {kb}.",
    fail: "Killed trials counted as failures", out: "Killed trials left out",
    up: "the interval excludes 0, B higher", down: "the interval excludes 0, A higher", none: "the interval contains 0, no telling which is better",
    describe: "Constructed example: two agents' success rates and their difference under six memory limits ({count}, {k} trials per task). {limCap}, B − A is {d} percentage points ({dlo} to {dhi}).",
  },
};

const params = {
  count: {
    kind: "choice", label: { zh: "被上限杀掉的试验", en: "Trials killed by the limit" }, default: "fail", control: "buttons",
    options: [
      { value: "fail", label: { zh: "记为失败（部署也有这个上限）", en: "Failures (the deployment has this limit)" } },
      { value: "out", label: { zh: "不计（部署没有这个上限）", en: "Left out (the deployment has no such limit)" } },
    ],
  },
  k: { kind: "range", label: { zh: "每个任务的试验次数", en: "Trials per task" }, min: 1, max: 10, default: 3, step: 1 },
  at: {
    kind: "choice", label: { zh: "读数所在的上限", en: "Limit for the readout" }, default: 0, control: "buttons",
    options: LIMITS.map((_, i) => ({ value: i, label: { zh: LIM.zh.short[i], en: LIM.en.short[i] } })),
  },
} as const;

type P = { count: Count; k: number; at: number };

const pts = (v: number) => (v >= 0 ? "+" : "−") + Math.abs(Math.round(v * 1000) / 10).toFixed(1);

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const s = stats(LIMITS[p.at], p.k, p.count);
  const verdict = s.d.lo > 0 ? L.up : s.d.hi < 0 ? L.down : L.none;
  return {
    count: L[p.count], k: p.k, lim: LIM[lang].long[p.at], limCap: LIM.en.long[p.at].replace(/^./, (c) => c.toUpperCase()),
    a: pct(s.a.mean), alo: pct(Math.max(0, s.a.lo)), ahi: pct(Math.min(1, s.a.hi)),
    b: pct(s.b.mean), blo: pct(Math.max(0, s.b.lo)), bhi: pct(Math.min(1, s.b.hi)),
    d: pts(s.d.mean), dlo: pts(s.d.lo), dhi: pts(s.d.hi), verdict,
    ka: pct(s.killA), kb: pct(s.killB),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const lg = legend(10, 14, W - 20, [
    { kind: "dot", color: R.s1, label: L.A },
    { kind: "dot", color: R.s2, label: L.B },
  ]);
  const top1 = 14 + lg.height + 12, h1 = narrow ? 170 : 200;
  const gap = 36, top2 = top1 + h1 + gap, h2 = narrow ? 110 : 130;
  const y1 = linear([0, 1], [top1 + h1, top1]);
  const y2 = linear([-0.4, 0.4], [top2 + h2, top2]);
  const fmt1 = (v: number) => pct(v);
  const fmt2 = (v: number) => (v === 0 ? "0" : (v > 0 ? "+" : "−") + Math.round(Math.abs(v) * 100));
  const left = Math.max(titledLeft({ scale: y1, count: 5, format: fmt1 }, narrow ? 48 : 58), titledLeft({ scale: y2, count: 4, format: fmt2 }, 0));
  const right = W - 12;
  const x = linear([-0.5, LIMITS.length - 0.5], [left, right]);
  const out: string[] = [lg.svg];
  const colW = (right - left) / LIMITS.length;
  out.push(el("rect", { x: x(p.at) - colW / 2 + 2, y: top1 - 4, width: colW - 4, height: top2 + h2 - top1 + 8, rx: 4, fill: C.panel }));
  out.push(axis({ scale: y1, orient: "left", at: left, span: [left, right], title: L.y, count: 5, format: fmt1 }));
  out.push(axis({ scale: y2, orient: "left", at: left, span: [left, right], title: L.yd, count: 4, format: fmt2 }));
  out.push(el("line", { x1: left, x2: right, y1: y2(0), y2: y2(0), stroke: C.ink3, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  const off = narrow ? 5 : 8;
  const whisker = (cx: number, lo: number, hi: number, yS: (v: number) => number, color: string) =>
    el("line", { x1: cx, x2: cx, y1: yS(lo), y2: yS(hi), stroke: color, "stroke-width": 2, "stroke-linecap": "round" });
  LIMITS.forEach((lim, i) => {
    const s = stats(lim, p.k, p.count), cx = x(i);
    const clamp1 = (v: number) => Math.max(0, Math.min(1, v));
    out.push(whisker(cx - off, clamp1(s.a.lo), clamp1(s.a.hi), y1, R.s1));
    out.push(el("circle", { cx: cx - off, cy: y1(s.a.mean), r: 4, fill: R.s1, stroke: C.paper, "stroke-width": 1.4 }));
    out.push(whisker(cx + off, clamp1(s.b.lo), clamp1(s.b.hi), y1, R.s2));
    out.push(el("circle", { cx: cx + off, cy: y1(s.b.mean), r: 4, fill: R.s2, stroke: C.paper, "stroke-width": 1.4 }));
    const cl = (v: number) => Math.max(-0.4, Math.min(0.4, v));
    const clear = s.d.lo > 0 || s.d.hi < 0;
    out.push(whisker(cx, cl(s.d.lo), cl(s.d.hi), y2, C.ink2));
    out.push(el("circle", { cx, cy: y2(cl(s.d.mean)), r: 4.2, fill: clear ? C.ink : C.paper, stroke: C.ink, "stroke-width": 1.6 }));
    out.push(text(cx, top2 + h2 + 16, LIM[lang].short[i], { "font-size": TYPE.small, "text-anchor": "middle", class: i === p.at ? "fig-t-strong" : "fig-t-muted" }));
  });
  out.push(text((left + right) / 2, top2 + h2 + 36, L.x, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, top2 + h2 + 60);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c16-resource",
  title: { en: "Effect of the resource configuration on the success rate", zh: "资源配置对成功率的影响" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
