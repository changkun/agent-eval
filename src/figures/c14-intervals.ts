// What "95%" means: the same evaluation repeated up to 100 times, each time on a new
// draw of tasks from the same population, each draw's 95% interval stacked as a
// horizontal line, the true mean of the population as a dashed vertical line. Lines
// that cover it are solid; lines that miss it are dashed in the failure color. The
// population is the 60 true task chances of system M1-H1 in the companion coding data
// (simulated), so the truth is known. The reader picks how the interval is computed:
// by task (a t interval over the per-task rates), by task with Wilson on the number of
// tasks (conservative when tasks have several trials), or the wrong way, every trial
// as an independent sample. Buttons add one evaluation at a time or fill all 100.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutNum, tInterval, wilsonP, wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { rng } from "./lib/sim.ts";

const MAX = 100;

const labels = {
  zh: {
    task: "按任务（t 区间）", wilson: "按任务（Wilson，任务数）", pooled: "全部试验当独立样本",
    truth: "真值 {v}",
    x: "成功率",
    covers: "盖住真值", misses: "没有盖住", latest: "最近一次",
    rowsNote: "每一行是一次评估的 95% 区间，最近一次在最上面；伸出 20% 以下或 100% 以上的一端画成箭头",
    read: "已做 {k} 次评估，每次从同类任务中新抽 {n} 个任务、每个任务 {r} 次试验。{c} 个区间盖住了真值 {truth}，{m} 个没有盖住，命中 {share}。最近一次的区间是 {lo} 到 {hi}，它{hit}。",
    hitYes: "盖住了真值", hitNo: "没有盖住真值",
    describe: "随书模拟数据中编码项目 M1-H1 的 60 个任务真实成功概率当作总体，真值 {truth}。重复 {k} 次评估，每次 {n} 个任务 × {r} 次试验，用“{method}”求 95% 区间：{c} 个盖住真值，{m} 个没有盖住，命中 {share}。最近一次是 {lo} 到 {hi}，{hit}。",
  },
  en: {
    task: "By task (t)", wilson: "By task (Wilson on tasks)", pooled: "Every trial independent",
    truth: "truth {v}",
    x: "Success rate",
    covers: "covers the truth", misses: "misses it", latest: "latest",
    rowsNote: "Each row is one evaluation's 95% interval, the latest on top; an end beyond 20% or 100% is drawn as an arrowhead",
    read: "{k} evaluations so far, each on {n} newly drawn tasks with {r} trials each. {c} intervals cover the true {truth} and {m} miss it: {share}. The latest runs from {lo} to {hi} and {hit}.",
    hitYes: "covers the truth", hitNo: "misses the truth",
    describe: "The 60 true task chances of M1-H1 in the simulated coding data as the population, truth {truth}. {k} evaluations, {n} tasks × {r} trials each, 95% intervals computed as \"{method}\": {c} cover the truth and {m} miss it ({share}). The latest runs from {lo} to {hi} and {hit}.",
  },
};

const params = {
  method: {
    kind: "choice", label: { en: "Interval", zh: "区间的算法" }, default: "task", control: "buttons",
    options: [
      { value: "task", label: { en: "By task (t)", zh: "按任务（t 区间）" } },
      { value: "wilson", label: { en: "Wilson on tasks", zh: "按任务（Wilson，任务数）" } },
      { value: "pooled", label: { en: "Trials as independent", zh: "全部试验当独立样本" } },
    ],
  },
  tasks: { kind: "range", label: { en: "Tasks per evaluation", zh: "每次评估的任务数" }, min: 10, max: 60, default: 20, step: 10 },
  trials: { kind: "range", label: { en: "Trials per task", zh: "每个任务的试验次数" }, min: 1, max: 5, default: 3, step: 1 },
  count: { kind: "range", label: { en: "Evaluations", zh: "评估次数" }, min: 1, max: MAX, default: MAX, step: 1, control: false },
  batch: { kind: "range", label: { en: "Batch", zh: "批次" }, min: 0, max: 1000, default: 0, step: 1, control: false },
} as const;

type Method = "task" | "wilson" | "pooled";
type P = { method: Method; tasks: number; trials: number; count: number; batch: number };

let POP: number[] | null = null;
function population(): number[] {
  if (!POP) POP = ((dataset("coding").truth.p as Record<string, Record<string, number[]>>).standard["M1-H1"]).slice();
  return POP;
}

interface Eval { est: number; lo: number; hi: number; covers: boolean }

// Evaluation i of a batch: its own seed, so adding one evaluation leaves the earlier
// ones where they were, and the three methods see the same draws.
function evaluate(p: P, i: number, truth: number): Eval {
  const pop = population();
  const r = rng(9_000_000 + p.batch * 1009 + i * 7 + p.tasks * 131 + p.trials * 17);
  const rates: number[] = [];
  for (let t = 0; t < p.tasks; t++) {
    const th = pop[Math.floor(r() * pop.length)];
    let k = 0;
    for (let j = 0; j < p.trials; j++) if (r() < th) k++;
    rates.push(k / p.trials);
  }
  const est = rates.reduce((a, b) => a + b, 0) / rates.length;
  let lo: number, hi: number;
  if (p.method === "task") {
    [lo, hi] = rates.every((v) => v === rates[0]) ? [est, est] : tInterval(rates);
  } else if (p.method === "wilson") {
    [lo, hi] = wilsonP(est, p.tasks);
  } else {
    [lo, hi] = wilsonP(est, p.tasks * p.trials);
  }
  return { est, lo, hi, covers: lo <= truth && truth <= hi };
}

function simulate(p: P) {
  const pop = population();
  const truth = pop.reduce((a, b) => a + b, 0) / pop.length;
  const evals = Array.from({ length: p.count }, (_, i) => evaluate(p, i, truth));
  const c = evals.filter((e) => e.covers).length;
  return { truth, evals, c };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const s = simulate(p);
  const last = s.evals[s.evals.length - 1];
  return {
    k: p.count, n: p.tasks, r: p.trials, c: s.c, m: p.count - s.c, share: pct(s.c / p.count),
    truth: pct(s.truth, 1), lo: pct(last.lo, 1), hi: pct(last.hi, 1),
    hit: last.covers ? L.hitYes : L.hitNo, method: L[p.method],
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const s = simulate(p);
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "line", color: R.sut, label: L.covers },
    { kind: "dash", color: R.fail, label: L.misses, dash: "3 2" },
    { kind: "line", color: R.mark, label: L.latest, width: 3 },
  ]);
  out.push(lg.svg);
  let y = 12 + lg.height + 4;
  for (const ln of wrapNum(L.rowsNote, W - 8, TYPE.small)) { out.push(text(4, y + 8, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); y += 15; }
  // The truth label sits 16 px under the last line of the note.
  y += 21;
  // Room on both sides for half of the end tick labels ("20%", "100%").
  const left = 22, right = W - 22;
  const x = linear([0.2, 1], [left, right]);
  const step = narrow ? 2.6 : 3;
  const top = y, bottom = y + MAX * step;
  const tx = x(s.truth);
  // Rows fill from the top: the latest evaluation is the first row.
  const lines: string[] = [];
  s.evals.forEach((e, i) => {
    const row = s.evals.length - 1 - i;
    const yy = top + row * step + step / 2;
    const isLast = i === s.evals.length - 1;
    const x1 = x(Math.max(0.2, e.lo)), x2 = x(Math.min(1, e.hi));
    const stroke = isLast ? R.mark : e.covers ? R.sut : R.fail;
    lines.push(el("line", {
      x1, x2: Math.max(x2, x1 + 1.5), y1: yy, y2: yy, stroke,
      "stroke-width": isLast ? 2.6 : 1.4,
      "stroke-dasharray": !isLast && !e.covers ? "3 2" : undefined,
      opacity: isLast ? 1 : 0.85,
    }));
    // An end cut off by the axis is drawn as an arrowhead pointing outward.
    const head = isLast ? 2.4 : 1.5, len = 5;
    if (e.lo < 0.2) lines.push(el("path", { d: `M${(x1 - len).toFixed(1)},${yy}L${(x1 + 0.5).toFixed(1)},${(yy - head).toFixed(1)}L${(x1 + 0.5).toFixed(1)},${(yy + head).toFixed(1)}Z`, fill: stroke }));
    if (e.hi > 1) lines.push(el("path", { d: `M${(x2 + len).toFixed(1)},${yy}L${(x2 - 0.5).toFixed(1)},${(yy - head).toFixed(1)}L${(x2 - 0.5).toFixed(1)},${(yy + head).toFixed(1)}Z`, fill: stroke }));
  });
  out.push(g({}, ...lines));
  out.push(el("line", { x1: tx, x2: tx, y1: top - 8, y2: bottom, stroke: C.ink, "stroke-width": 1.3, "stroke-dasharray": "4 3" }));
  out.push(text(tx, top - 12, tpl(L.truth, { v: pct(s.truth, 1) }), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-halo fig-t-num" }));
  out.push(axis({ scale: x, orient: "bottom", at: bottom + 4, span: [bottom + 4, bottom + 4], title: L.x, format: (v) => pct(v), count: narrow ? 4 : 8 }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, bottom + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c14-intervals",
  title: { en: "A hundred intervals", zh: "一百个区间" },
  labels,
  params,
  actions: [
    { label: { en: "Start over", zh: "重新开始" }, run: (p) => ({ ...p, count: 1, batch: (p.batch + 1) % 1000 }) },
    { label: { en: "One more evaluation", zh: "再评估一次" }, primary: true, run: (p) => ({ ...p, count: Math.min(MAX, p.count + 1) }), enabled: (p) => p.count < MAX },
    { label: { en: "Fill to 100", zh: "做满 100 次" }, run: (p) => ({ ...p, count: MAX }), enabled: (p) => p.count < MAX },
  ],
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    wilson: (p) => ({ ...p, method: "wilson" }),
    pooled: (p) => ({ ...p, method: "pooled" }),
    pooled60: (p) => ({ ...p, method: "pooled", tasks: 60, trials: 5 }),
  },
});
