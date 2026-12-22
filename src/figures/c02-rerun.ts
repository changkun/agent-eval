// Rerunning the same evaluation changes the number. A fixed set of tasks, each with
// its own chance of success drawn from a Beta distribution (mean and spread set by the
// reader), is run 200 times, every run with k trials per task. Above, the result matrix
// of the current run, trials by tasks, with the cells that changed since the previous
// run ringed when the tasks stay the same; below, the success rate of every run as a
// dot, stacked where runs agree, with the current run marked and the middle 95% of
// runs bracketed. A toggle draws a
// new set of tasks for every run as well, which widens the spread. Simulated data,
// seeded, so the build and the browser show the same runs.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { gapLines, matrix, textBox } from "./lib/charts.ts";
import { readoutNum } from "./lib/intervals.ts";
import { fitRight } from "./lib/frame.ts";
import { R } from "./lib/roles.ts";
import { beta, betaFromMean, quantile, rng } from "./lib/sim.ts";

const RUNS = 200;

const labels = {
  zh: {
    top: "第 {r} 遍：每一列是一个任务，每一行是一次试验；实心格为成功，圈出的格子与上一遍不同",
    topFresh: "第 {r} 遍：每一列是一个任务，每一行是一次试验；实心格为成功。每一遍的任务都是新抽的，各列与上一遍不是同一个任务",
    trial: "试验 {j}",
    bottom: "{R} 遍各自的成功率，每个点是一遍",
    x: "一遍评估的成功率",
    cur: "第 {r} 遍 {v}",
    mid: "中间 95%",
    truthSet: "这组任务的平均成功概率 {v}", truthAll: "所有任务的平均成功概率 {v}",
    read: "第 {r} 遍的成功率是 {cur}。{R} 遍里最低 {min}，最高 {max}，中间 95% 的遍落在 {lo} 到 {hi} 之间。{mode}",
    same: "每一遍都是同一组 {n} 个任务，只有试验的结果不同。",
    fresh: "每一遍都另抽 {n} 个新任务。",
    describe: "模拟 {R} 遍同一次评估，{n} 个任务、每个任务 {k} 次试验、平均成功率 {m}。第 {r} 遍的成功率是 {cur}；各遍的成功率最低 {min}，最高 {max}，中间 95% 在 {lo} 到 {hi} 之间。{mode}",
  },
  en: {
    top: "Run {r}: a column per task, a row per trial; filled cells succeeded, ringed cells changed since the previous run",
    topFresh: "Run {r}: a column per task, a row per trial; filled cells succeeded. Every run draws new tasks, so a column is not the same task as in the previous run",
    trial: "Trial {j}",
    bottom: "The success rate of each of {R} runs, one dot per run",
    x: "Success rate of one run",
    cur: "run {r}: {v}",
    mid: "middle 95%",
    truthSet: "mean success probability of these tasks: {v}", truthAll: "mean success probability of all tasks: {v}",
    read: "Run {r} has a success rate of {cur}. Across {R} runs the lowest is {min} and the highest {max}; the middle 95% of runs fall between {lo} and {hi}. {mode}",
    same: "Every run uses the same {n} tasks; only the trials differ.",
    fresh: "Every run draws a new set of {n} tasks.",
    describe: "{R} simulated runs of the same evaluation, {n} tasks, {k} trials each, mean success rate {m}. Run {r} has a success rate of {cur}; across runs the lowest is {min}, the highest {max}, and the middle 95% lie between {lo} and {hi}. {mode}",
  },
};

const params = {
  mean: { kind: "range", label: { en: "Mean success rate of the tasks", zh: "任务的平均成功率" }, min: 0.1, max: 0.9, default: 0.5, step: 0.05, percent: true },
  spread: { kind: "range", label: { en: "Spread of task difficulty", zh: "任务之间的难度差异" }, min: 0, max: 0.8, default: 0.4, step: 0.05 },
  tasks: { kind: "range", label: { en: "Tasks", zh: "任务数" }, min: 10, max: 40, default: 20, step: 5 },
  trials: { kind: "range", label: { en: "Trials per task", zh: "每个任务的试验次数" }, min: 1, max: 10, default: 3, step: 1 },
  fresh: { kind: "toggle", label: { en: "New tasks every run", zh: "每遍换一组任务" }, default: false },
  run: { kind: "range", label: { en: "Run", zh: "第几遍" }, min: 0, max: RUNS - 1, default: 0, step: 1, control: false },
} as const;

type P = { mean: number; spread: number; tasks: number; trials: number; fresh: boolean; run: number };

// The chance of success of every task: one set for the whole figure, or a new set
// for every run when `fresh` is on.
function taskSet(p: P, seed: number): number[] {
  const r = rng(seed);
  if (p.spread <= 0) return Array.from({ length: p.tasks }, () => p.mean);
  const [a, b] = betaFromMean(p.mean, p.spread);
  return Array.from({ length: p.tasks }, () => beta(r, a, b));
}

interface Sim { rates: number[]; grid(run: number): number[][]; truth: number }

function simulate(p: P): Sim {
  const fixed = taskSet(p, 2);
  const thetas = (run: number) => (p.fresh ? taskSet(p, 1000 + run) : fixed);
  const grid = (run: number) => {
    const r = rng(50_000 + run * 97 + p.trials);
    const th = thetas(run);
    return Array.from({ length: p.trials }, () => th.map((t) => (r() < t ? 1 : 0)));
  };
  const rates: number[] = [];
  for (let run = 0; run < RUNS; run++) {
    const gd = grid(run);
    let s = 0;
    for (const row of gd) for (const v of row) s += v;
    rates.push(s / (p.tasks * p.trials));
  }
  // Where the runs scatter around: the mean chance of the one fixed set of tasks, or
  // of all tasks when every run draws its own.
  const truth = p.fresh ? p.mean : fixed.reduce((a, b) => a + b, 0) / fixed.length;
  return { rates, grid, truth };
}

function summary(p: P, sim: Sim) {
  const xs = sim.rates;
  return {
    cur: xs[p.run], min: Math.min(...xs), max: Math.max(...xs),
    lo: quantile(xs, 0.025), hi: quantile(xs, 0.975),
  };
}

function vars(p: P, lang: Lang, sim: Sim) {
  const s = summary(p, sim);
  const L = labels[lang];
  return {
    R: RUNS, r: p.run + 1, n: p.tasks, k: p.trials, m: pct(p.mean),
    cur: pct(s.cur), min: pct(s.min), max: pct(s.max), lo: pct(s.lo), hi: pct(s.hi),
    mode: tpl(p.fresh ? L.fresh : L.same, { n: p.tasks }),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 560;
  const sim = simulate(p);
  const v = vars(p, lang, sim);
  const out: string[] = [];
  let y = 2;

  // The current run's matrix: trials as rows, tasks as columns.
  const headLines = wrapSmall(tpl(p.fresh ? L.topFresh : L.top, { r: p.run + 1 }), W - 4);
  headLines.forEach((ln, i) => out.push(text(0, y + 11 + i * 15, ln, { "font-size": TYPE.small, class: "fig-t-muted" })));
  y += headLines.length * 15 + 6;
  // The gutter fits the widest trial label.
  const gut = Math.ceil(Math.max(...[1, p.trials].map((j) => measure(tpl(L.trial, { j }), TYPE.small))) + 10);
  const cur = sim.grid(p.run);
  // Rings compare a cell with the same task in the previous run; with new tasks every
  // run there is no such cell, so there are no rings.
  const prev = p.run > 0 && !p.fresh ? sim.grid(p.run - 1) : null;
  const gap = p.tasks > 25 ? 2 : 3;
  const m = matrix({
    x: gut, y, w: W - gut - 2, rows: p.trials, cols: p.tasks, gap, cell: 30,
    value: (r, c) => cur[r][c],
    mark: prev ? (r, c) => prev[r][c] !== cur[r][c] : undefined,
  });
  out.push(m.svg);
  // Label every row while rows are tall enough, every other row when they are tighter,
  // and only the first and last when they are packed; never a label right above the last.
  const last = p.trials - 1;
  const every = m.step >= 15 ? 1 : m.step >= 9 ? 2 : last || 1;
  for (let j = 0; j < p.trials; j++) {
    if (j !== last && (j % every !== 0 || last - j < every)) continue;
    out.push(text(gut - 8, y + j * m.step + m.cell / 2 + 4, tpl(L.trial, { j: j + 1 }), { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));
  }
  y += m.height + 26;

  // The success rate of every run, stacked where runs land in the same place.
  out.push(text(0, y, tpl(L.bottom, { R: RUNS }), { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 14;
  const left = 14, xCount = narrow ? 4 : 5;
  const right = fitRight(W, W - 14, (r) => linear([0, 1], [left, r]), { count: xCount, format: (t) => pct(t) });
  const x = linear([0, 1], [left, right]);
  const rad = narrow ? 2.1 : 2.6;
  const step = 2 * rad + 0.8;
  const bins = new Map<number, number[]>();
  sim.rates.forEach((r, i) => {
    const b = Math.round(x(r) / step);
    if (!bins.has(b)) bins.set(b, []);
    bins.get(b)!.push(i);
  });
  // The current run goes on top of its stack, so its marker and label sit clear of
  // the other dots.
  for (const idx of bins.values()) {
    const k = idx.indexOf(p.run);
    if (k >= 0) { idx.splice(k, 1); idx.push(p.run); }
  }
  const tallest = Math.max(...[...bins.values()].map((a) => a.length));
  const rowStep = Math.min(step, 120 / tallest);
  const stripH = tallest * rowStep + 46;
  const base = y + stripH;
  const pos = new Map<number, [number, number]>();
  for (const [b, idx] of bins) idx.forEach((i, k) => pos.set(i, [b * step, base - rad - 2 - k * rowStep]));
  // The middle 95% of runs, a bracket under the dots.
  const s = summary(p, sim);
  const bx1 = x(s.lo), bx2 = x(s.hi), by = base + 2;
  // The mean chance the runs scatter around, a dashed line with its label on a row of
  // its own at the top of the strip.
  // The line stops short of the current run's label (placed below) where it passes it.
  const tx = x(sim.truth);
  const [cx, cy] = pos.get(p.run)!;
  const lab = tpl(L.cur, { r: p.run + 1, v: pct(s.cur) });
  const anchor = cx > W - 90 ? "end" : cx < 90 ? "start" : "middle";
  const ly = base - tallest * rowStep - 10;
  out.push(...gapLines([[tx, y + 14, tx, base]], [textBox(cx, ly, lab, TYPE.small, anchor)], { stroke: C.ink2, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  const tAnchor = tx > W - 120 ? "end" : tx < 120 ? "start" : "middle";
  out.push(text(tx, y + 9, tpl(p.fresh ? L.truthAll : L.truthSet, { v: pct(sim.truth) }), { "font-size": TYPE.small, "text-anchor": tAnchor, class: "fig-t-muted fig-t-halo fig-t-num" }));
  const dots: string[] = [];
  for (let i = 0; i < RUNS; i++) {
    if (i === p.run) continue;
    const [px, py] = pos.get(i)!;
    dots.push(el("circle", { cx: px, cy: py, r: rad, fill: p.fresh ? R.s2 : R.sut, opacity: 0.75 }));
  }
  out.push(g({}, ...dots));
  out.push(el("circle", { cx, cy, r: rad + 2.4, fill: C.paper, stroke: R.mark, "stroke-width": 2 }));
  out.push(el("circle", { cx, cy, r: rad, fill: R.mark }));
  // The current run's label, above the tallest stack so it clears every column, on a
  // leader from its dot; flipped near the edges to stay inside the figure.
  out.push(el("line", { x1: cx, x2: cx, y1: ly + 4, y2: cy - rad - 3, stroke: R.mark, "stroke-width": 1 }));
  out.push(text(cx, ly, lab, { "font-size": TYPE.small, "text-anchor": anchor, fill: R.mark, class: "fig-t-halo fig-t-num" }));
  const axY = by + 14;
  out.push(el("path", { d: `M${bx1},${by}L${bx1},${by + 5}L${bx2},${by + 5}L${bx2},${by}`, fill: "none", stroke: C.ink2, "stroke-width": 1.2 }));
  out.push(axis({ scale: x, orient: "bottom", at: axY, span: [axY, axY], title: L.x, format: (t) => pct(t), count: xCount }));
  // The bracket's label beside it, on whichever side has room.
  const onRight = bx2 < W - 70;
  out.push(text(onRight ? bx2 + 6 : bx1 - 6, by + 9, L.mid, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo", "text-anchor": onRight ? "start" : "end" }));
  const ro = readoutNum(tpl(L.read, v), W, axY + 56);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function wrapSmall(s: string, w: number): string[] {
  // A plain wrap for a caption line: Chinese breaks anywhere, Latin at spaces.
  const out: string[] = [];
  let cur = "";
  const width = (t: string) => [...t].reduce((a, ch) => a + (/[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? 11 : 6), 0);
  for (const tok of s.split(/(?<=[，；：、 ])/)) {
    if (cur && width(cur + tok) > w) { out.push(cur.trimEnd()); cur = tok; } else cur += tok;
  }
  if (cur) out.push(cur.trimEnd());
  return out;
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang, simulate(st.p)));
}

export default defineFigure({
  name: "c02-rerun",
  title: { en: "Rerunning the same evaluation", zh: "把同一次评估重跑" },
  labels,
  params,
  actions: [
    { label: { en: "Run again", zh: "重跑一遍" }, primary: true, run: (p) => ({ ...p, run: (p.run + 1) % RUNS }) },
    { label: { en: "Back to run 1", zh: "回到第 1 遍" }, run: (p) => ({ ...p, run: 0 }), enabled: (p) => p.run > 0 },
  ],
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
