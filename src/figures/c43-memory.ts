// What the success rate of one sequence estimates when an agent keeps memory between
// trials. Constructed for illustration; no source behind the numbers.
//
// Sixty tasks in six families of ten. Each task has a fixed base logit (family offset
// plus task noise, seeded). The agent's memory holds its last K = 8 successful trials,
// by family; a task of family f gets the logit boost L * (1 - exp(-m_f / 1.5)), where
// m_f is how many of those entries are of family f. Only successes are written, so the
// memory depends on earlier outcomes.
//
// Three ways to handle the memory between trials:
//   reset   every trial starts from an empty memory: the mean estimates the empty-state rate
//   keep    the memory runs through the whole sequence of 60 trials
//   freeze  30 warm-up trials (5 more tasks per family, not scored) fill the memory, then
//           it is frozen and each of the 60 tasks is done from that snapshot
// and two orders: random, or the families one after another (shuffled within).
//
// The top panel follows one sequence: the step line is the rate the memory of that
// moment would have on all 60 tasks, the dashed line the empty-memory rate, the band the
// reported mean of the sequence with the Wilson interval that treats the 60 trials as
// independent; the marks above the plot are the outcomes. The bottom panel is the
// distribution of the reported mean over 400 seeded sequences, with the empty-memory rate
// and the average rate of the memory the sequences end with (or the frozen snapshot).
// The readout counts how often the naive Wilson interval contains the empty-memory rate,
// the rate of that sequence's own final memory (or snapshot), and the mean of the success
// probabilities of that sequence's 60 trials at the time they ran.
// The same seeds are used for every setting, so moving L changes the picture smoothly.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { normal, rng, type Rng } from "bookkit/figures/lib/random.ts";
import { wilson } from "bookkit/figures/lib/stats.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { readoutNum } from "./lib/intervals.ts";

const F = 6, PER = 10, WARM = 5, K = 8, KAP = 1.5, RUNS = 400;
const N = F * PER;

interface Task { f: number; b: number }
const TASKS: Task[] = [];
const WARMUP: Task[] = [];
{
  const z = normal(rng(4301));
  const off = Array.from({ length: F }, () => 0.6 * z());
  for (let f = 0; f < F; f++) for (let i = 0; i < PER; i++) TASKS.push({ f, b: -0.5 + off[f] + 0.9 * z() });
  for (let f = 0; f < F; f++) for (let i = 0; i < WARM; i++) WARMUP.push({ f, b: -0.5 + off[f] + 0.9 * z() });
}

const sig = (x: number) => 1 / (1 + Math.exp(-x));
const boost = (L: number, mem: number[], f: number) => {
  let m = 0;
  for (const x of mem) if (x === f) m++;
  return L * (1 - Math.exp(-m / KAP));
};
// The rate a memory would have on all 60 tasks.
const rateOf = (L: number, mem: number[]) => TASKS.reduce((s, t) => s + sig(t.b + boost(L, mem, t.f)), 0) / N;

function shuffle<T>(r: Rng, xs: T[]): T[] {
  const s = xs.slice();
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return s;
}
function arrange(r: Rng, xs: Task[], order: string): Task[] {
  const s = shuffle(r, xs);
  if (order !== "block") return s;
  const fams = shuffle(r, Array.from({ length: F }, (_, f) => f));
  return fams.flatMap((f) => s.filter((t) => t.f === f));
}

interface Run { k: number; ps: number[]; xs: number[]; curve: number[]; target: number }
function run(L: number, state: string, order: string, j: number, withCurve: boolean): Run {
  const r = rng(43000 + 7919 * j);
  let mem: number[] = [];
  const add = (f: number) => { mem = mem.concat(f).slice(-K); };
  if (state === "freeze") {
    for (const t of arrange(r, WARMUP, order)) if (r() < sig(t.b + boost(L, mem, t.f))) add(t.f);
  }
  const live = state === "keep";
  const base = state === "reset" ? [] : mem;
  const fixedRate = live || !withCurve ? 0 : rateOf(L, base);
  const ps: number[] = [], xs: number[] = [], curve: number[] = [];
  let k = 0;
  for (const t of arrange(r, TASKS, order)) {
    const m = live ? mem : base;
    if (withCurve) curve.push(live ? rateOf(L, m) : fixedRate);
    const p = sig(t.b + boost(L, m, t.f));
    const x = r() < p ? 1 : 0;
    ps.push(p); xs.push(x); k += x;
    if (live && x) add(t.f);
  }
  return { k, ps, xs, curve, target: rateOf(L, live ? mem : base) };
}

const cache = new Map<string, ReturnType<typeof compute>>();
function compute(L: number, state: string, order: string) {
  const p0 = rateOf(L, []);
  const shown = run(L, state, order, 0, true);
  let c0 = 0, ce = 0, cp = 0, sum = 0, sum2 = 0, tsum = 0;
  const targets: number[] = [];
  const counts = new Array<number>(N + 1).fill(0);
  for (let j = 0; j < RUNS; j++) {
    const ru = j === 0 ? shown : run(L, state, order, j, false);
    const [lo, hi] = wilson(ru.k, N);
    const pa = ru.ps.reduce((a, b) => a + b, 0) / N;
    if (lo <= p0 && p0 <= hi) c0++;
    if (lo <= ru.target && ru.target <= hi) ce++;
    if (lo <= pa && pa <= hi) cp++;
    const m = ru.k / N;
    sum += m; sum2 += m * m; tsum += ru.target; counts[ru.k]++;
    targets.push(ru.target);
  }
  targets.sort((a, b) => a - b);
  const tq = (q: number) => targets[Math.round(q * (RUNS - 1))];
  const mean = sum / RUNS, sd = Math.sqrt((sum2 - RUNS * mean * mean) / (RUNS - 1));
  return { p0, shown, c0: c0 / RUNS, ce: ce / RUNS, cp: cp / RUNS, mean, sd, bsd: Math.sqrt(mean * (1 - mean) / N), target: tsum / RUNS, tlo: tq(0.025), thi: tq(0.975), counts };
}
function get(p: P) {
  const L = Math.round(p.L * 10) / 10, key = `${L}|${p.state}|${p.order}`;
  let v = cache.get(key);
  if (!v) { v = compute(L, p.state, p.order); cache.set(key, v); }
  return v;
}

const labels = {
  zh: {
    state: "记忆在试验之间", reset: "每次清空", keep: "一直保留", freeze: "预热后冻结",
    order: "任务顺序", random: "随机", block: "同类相邻",
    L: "记忆的作用 L",
    lineState: "当时的记忆在全部任务上的成功率", lineEmpty: "空记忆的成功率", lineRep: "报告值与 Wilson 区间",
    rug: "第 1 条序列 60 次试验的结果（高为成功）",
    xTop: "序列中的位置", yTop: "成功率",
    xBottom: "400 条序列各自报告的成功率",
    mEmpty: "空记忆 {p0}", mEnd: "结束时的记忆（平均）{e}", mSnap: "冻结的快照（平均）{e}", mReset: "评估所用的状态 {e}",
    read: "第 1 条序列成功 {k} 次，报告 {m}，Wilson 区间 {lo} 到 {hi}。400 条序列平均报告 {mean}；这样的区间含空记忆成功率的占 {c0}，含各自{own}的占 {ce}，含各自 60 次试验当时成功概率的平均的占 {cp}。报告值的标准差 {sd}，按 60 次独立试验算是 {bsd}。",
    ownEnd: "结束时记忆的成功率", ownSnap: "快照的成功率", ownReset: "所用状态的成功率",
    spread: "各条序列{own}的中间 95% 从 {tlo} 到 {thi}。", spreadSame: "各条序列{own}都是 {tlo}。",
    describe: "记忆{state}、顺序{order}、L = {L}：400 条序列平均报告 {mean}，空记忆 {p0}，{ownShort} {e}；朴素 Wilson 区间含空记忆成功率 {c0}，含{own} {ce}，含各自 60 次试验当时成功概率的平均 {cp}。",
  },
  en: {
    state: "Memory between trials", reset: "reset each time", keep: "kept throughout", freeze: "frozen after warm-up",
    order: "Task order", random: "random", block: "categories together",
    L: "Effect of memory L",
    lineState: "success rate of the memory at that moment on all tasks", lineEmpty: "success rate with empty memory", lineRep: "reported success rate and Wilson interval",
    rug: "outcomes of the 60 trials of sequence 1 (tall: success)",
    xTop: "Position in the sequence", yTop: "Success rate",
    xBottom: "Success rate reported by each of 400 sequences",
    mEmpty: "empty memory {p0}", mEnd: "memory at the end (average) {e}", mSnap: "frozen snapshot (average) {e}", mReset: "state evaluated {e}",
    read: "Sequence 1 succeeds {k} times, reports {m}, Wilson interval {lo} to {hi}. The 400 sequences report {mean} on average; such an interval contains the success rate with empty memory in {c0}, the {own} in {ce}, and the average success probability at the time over its own 60 trials in {cp}. The reported success rates have a standard deviation of {sd}; for 60 independent trials it would be {bsd}.",
    ownEnd: "success rate of its own final memory", ownSnap: "success rate of its own snapshot", ownReset: "success rate of the state used",
    spread: "The middle 95% of the {own} over the sequences runs from {tlo} to {thi}.", spreadSame: "The {own} is {tlo} in every sequence.",
    describe: "Memory {state}, order {order}, L = {L}: 400 sequences report {mean} on average, empty memory {p0}, {ownShort} {e}; the naive Wilson interval contains the success rate with empty memory {c0}, the {own} {ce}, the average success probability at the time over its own 60 trials {cp}.",
  },
};

const params = {
  state: {
    kind: "choice", label: { en: labels.en.state, zh: labels.zh.state }, default: "keep", control: "buttons",
    options: (["reset", "keep", "freeze"] as const).map((v) => ({ value: v, label: { en: labels.en[v], zh: labels.zh[v] } })),
  },
  order: {
    kind: "choice", label: { en: labels.en.order, zh: labels.zh.order }, default: "random", control: "buttons",
    options: (["random", "block"] as const).map((v) => ({ value: v, label: { en: labels.en[v], zh: labels.zh[v] } })),
  },
  L: { kind: "range", label: { en: labels.en.L, zh: labels.zh.L }, min: 0, max: 3, default: 1.5, step: 0.1 },
} as const;

type P = { state: string; order: string; L: number };

const pc = (v: number) => pct(v, 0);
function vars(p: P, lang: Lang) {
  const L = labels[lang], v = get(p), s = v.shown;
  const [lo, hi] = wilson(s.k, N);
  const own = p.state === "freeze" ? L.ownSnap : p.state === "reset" ? L.ownReset : L.ownEnd;
  return {
    k: s.k, m: pc(s.k / N), lo: pc(lo), hi: pc(hi), c0: pc(v.c0), ce: pc(v.ce), cp: pc(v.cp),
    sd: (v.sd * 100).toFixed(1) + (lang === "zh" ? " 个百分点" : " points"), bsd: (v.bsd * 100).toFixed(1) + (lang === "zh" ? " 个百分点" : " points"),
    own, ownShort: own, p0: pc(v.p0), e: pc(v.target), mean: pc(v.mean), tlo: pc(v.tlo), thi: pc(v.thi),
    state: L[p.state as "reset" | "keep" | "freeze"], order: L[p.order as "random" | "block"], L: (Math.round(p.L * 10) / 10).toFixed(1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const v = get(st.p), s = v.shown;
  const out: string[] = [];
  const pfmt = (x: number) => pct(x, 0);

  // Top panel: one sequence.
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: C.ink2, label: L.lineState, width: 2 },
    { kind: "dash", color: C.ink3, label: L.lineEmpty, width: 1.5 },
    { kind: "band", color: R.sutBand, label: L.lineRep },
  ]);
  out.push(lg.svg);
  const yTicks = [0.2, 0.4, 0.6, 0.8, 1];
  const H = narrow ? 150 : 170;
  const left = titledLeft({ scale: linear([0.2, 1], [H, 0]), ticks: yTicks, format: pfmt }, narrow ? 44 : 56) + 2;
  const right = W - 12;
  const rugTitleY = 14 + lg.height + 10;
  out.push(text(left, rugTitleY, L.rug, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const rugY = rugTitleY + 18; // bottom of the outcome marks
  const top = rugY + 10;
  const x = linear([0.5, N + 0.5], [left, right]);
  const y = linear([0.2, 1], [top + H, top]);
  const bw = Math.max(1.6, Math.min(5, (right - left) / N - 1.6));
  s.xs.forEach((o, i) => {
    const cx = x(i + 1);
    out.push(el("rect", { x: cx - bw / 2, y: o ? rugY - 11 : rugY - 3, width: bw, height: o ? 11 : 3, fill: o ? R.sut : C.ink3, rx: 0.8 }));
  });
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.yTop, ticks: yTicks, format: pfmt }));
  out.push(axis({ scale: x, orient: "bottom", at: top + H, span: [top, top + H], title: L.xTop, ticks: [1, 10, 20, 30, 40, 50, 60], format: (t) => String(t), grid: false }));
  const [lo, hi] = wilson(s.k, N), m = s.k / N;
  const yc0 = (v: number) => y(Math.max(0.2, v)); // the plot starts at 20%
  out.push(el("rect", { x: left, y: yc0(hi), width: right - left, height: yc0(lo) - yc0(hi), fill: R.sutBand }));
  out.push(el("line", { x1: left, x2: right, y1: y(m), y2: y(m), stroke: R.sut, "stroke-width": 2 }));
  out.push(el("line", { x1: left, x2: right, y1: y(v.p0), y2: y(v.p0), stroke: C.ink3, "stroke-width": 1.5, "stroke-dasharray": "5 4" }));
  // The state rate as a step line: constant over each trial.
  let d = "";
  s.curve.forEach((c, i) => {
    const x0 = x(i + 0.5), x1 = x(i + 1.5), yy = y(c).toFixed(1);
    d += (i === 0 ? `M${x0.toFixed(1)},${yy}` : `L${x0.toFixed(1)},${yy}`) + `L${x1.toFixed(1)},${yy}`;
  });
  out.push(el("path", { d, fill: "none", stroke: C.ink2, "stroke-width": 2, "stroke-linejoin": "round" }));

  // Bottom panel: the reported rate over 400 sequences.
  const top2 = top + H + 52;
  const mEnd = st.p.state === "freeze" ? L.mSnap : st.p.state === "reset" ? L.mReset : L.mEnd;
  const lg2 = legend(8, top2, W - 16, [
    { kind: "dash", color: C.ink3, label: tpl(L.mEmpty, { p0: pc(v.p0) }), width: 1.5 },
    { kind: "line", color: C.ink, label: tpl(mEnd, { e: pc(v.target) }), width: 2 },
  ]);
  out.push(lg2.svg);
  const hTop = top2 + lg2.height + 6, H2 = narrow ? 90 : 100;
  const xd = linear([0.15, 1], [left, right - 14]); // room for the last tick label
  const maxC = Math.max(...v.counts);
  const yc = linear([0, maxC], [hTop + H2, hTop]);
  const step = xd(1 / N) - xd(0);
  v.counts.forEach((c, k) => {
    if (!c) return;
    const cx = xd(k / N);
    out.push(el("rect", { x: cx - step / 2 + 0.5, y: yc(c), width: Math.max(1, step - 1), height: hTop + H2 - yc(c), fill: R.sut, opacity: 0.55 }));
  });
  out.push(axis({ scale: xd, orient: "bottom", at: hTop + H2, span: [hTop, hTop + H2], title: L.xBottom, ticks: [0.2, 0.4, 0.6, 0.8, 1], format: pfmt, grid: false }));
  for (const [val, color, dash, w] of [[v.p0, C.ink3, "5 4", 1.5], [v.target, C.ink, undefined, 2]] as const) {
    const px = xd(val);
    out.push(el("line", { x1: px, x2: px, y1: hTop - 2, y2: hTop + H2, stroke: color, "stroke-width": w, "stroke-dasharray": dash }));
  }
  const vv = vars(st.p, lang);
  const ro = readoutNum(tpl(L.read, vv) + (st.p.state === "reset" ? "" : (lang === "zh" ? "" : " ") + tpl(vv.tlo === vv.thi ? L.spreadSame : L.spread, vv)), W, hTop + H2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c43-memory",
  title: { en: "What one sequence of a memory agent estimates", zh: "带记忆的 agent 一条序列估计的是什么" },
  labels,
  params,
  snapshots: {
    reset: (p) => ({ ...p, state: "reset" }),
    block: (p) => ({ ...p, order: "block" }),
    blockStrong: (p) => ({ ...p, order: "block", L: 3 }),
    freeze: (p) => ({ ...p, state: "freeze" }),
    freezeBlock: (p) => ({ ...p, state: "freeze", order: "block", L: 3 }),
    none: (p) => ({ ...p, L: 0 }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
