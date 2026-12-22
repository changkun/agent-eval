// The logic of a test, by simulation. Two versions of an agent are run on the same n
// tasks, three trials each; the rule says "different" when the 95% interval of the
// per-task paired difference leaves out 0. The same evaluation is simulated 200 times
// in two worlds: one where the versions are equally good, one where the new version is
// better by d points. Each dot is one evaluation's estimated difference; filled dots
// were called different, rings were not. In the first world every filled dot is a
// false positive; in the second every ring is a false negative. The task chances are
// constructed (uniform between 20% and 80%); the reader sets d and n.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum, tInterval } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { rng } from "./lib/sim.ts";

const EVALS = 200, TRIALS = 3;

const labels = {
  zh: {
    same: "两个版本其实一样好（真实差别 0）",
    better: "新版本其实好 {d} 个百分点",
    worse: "新版本其实差 {d} 个百分点",
    zero: "真实差别也是 0（与上一行是同一个世界）",
    x: "一次评估测得的差别（新版本减旧版本，百分点）",
    called: "判为有差别", notCalled: "判为看不出差别",
    read: "每次评估 {n} 个任务，两个版本在每个任务上各做 {r} 次试验，按任务求差的 95% 区间，区间不含 0 就判为有差别。两个版本其实一样时，{e} 次评估里有 {fp} 次判为有差别，这是假阳性，占 {fpr}，与 5% 的显著性水平相近。{second}",
    secondPos: "真实差别是 {d} 个百分点时，有 {fn} 次判为看不出差别，这是假阴性，占 {fnr}；判出差别的 {pw} 就是这条规则在这个差别上的功效。",
    secondZero: "真实差别为 0 时没有假阴性可言，下一行也只会出现假阳性，这次是 {fp2} 次。",
    describe: "模拟的检验：{n} 个任务、每个版本每个任务 {r} 次试验，各模拟 {e} 次评估。真实差别为 0 时，{fp} 次（{fpr}）判为有差别；{tail}",
    tailPos: "真实差别为 {d} 个百分点时，{called2} 次判为有差别（功效 {pw}），{fn} 次没有（{fnr}）。",
    tailZero: "第二组模拟的真实差别也是 0，{fp2} 次判为有差别。",
  },
  en: {
    same: "The versions are equally good (true difference 0)",
    better: "The new version is better by {d} points",
    worse: "The new version is worse by {d} points",
    zero: "The true difference is 0 here too (the same world as above)",
    x: "Difference measured by one evaluation (new minus old, points)",
    called: "called different", notCalled: "no difference called",
    read: "Each evaluation runs {n} tasks with {r} trials per version per task and calls a difference when the 95% interval of the per-task difference leaves out 0. When the versions are equally good, {fp} of {e} evaluations call a difference: false positives, {fpr}, close to the 5% significance level. {second}",
    secondPos: "When the true difference is {d} points, {fn} evaluations call none: false negatives, {fnr}; the {pw} that call it is the rule's power at this difference.",
    secondZero: "With a true difference of 0 there is no false negative to make; the lower row can only show false positives, {fp2} this time.",
    describe: "A simulated test: {n} tasks, {r} trials per version per task, {e} evaluations each. With a true difference of 0, {fp} ({fpr}) call a difference; {tail}",
    tailPos: "with {d} points, {called2} call it (power {pw}) and {fn} do not ({fnr}).",
    tailZero: "the second set also has a true difference of 0, and {fp2} call a difference.",
  },
};

const params = {
  diff: { kind: "range", label: { en: "True difference (points)", zh: "真实差别（百分点）" }, min: -10, max: 15, default: 8, step: 1 },
  tasks: { kind: "range", label: { en: "Tasks", zh: "任务数" }, min: 10, max: 300, default: 60, step: 10 },
} as const;

type P = { diff: number; tasks: number };

interface Ev { est: number; called: boolean }

function world(n: number, d: number, seed: number): Ev[] {
  const out: Ev[] = [];
  for (let e = 0; e < EVALS; e++) {
    const r = rng(seed + e * 7919 + n * 13);
    const ds: number[] = [];
    for (let t = 0; t < n; t++) {
      const p = 0.2 + 0.6 * r();
      let a = 0, b = 0;
      for (let j = 0; j < TRIALS; j++) { if (r() < p) a++; if (r() < p + d) b++; }
      ds.push((b - a) / TRIALS);
    }
    const [lo, hi] = ds.every((v) => v === ds[0]) ? [ds[0], ds[0]] : tInterval(ds);
    out.push({ est: ds.reduce((s, v) => s + v, 0) / n, called: lo > 0 || hi < 0 });
  }
  return out;
}

function simulate(p: P) {
  const d = p.diff / 100;
  const same = world(p.tasks, 0, 11);
  const other = world(p.tasks, d, 50_011);
  return { same, other, d };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const s = simulate(p);
  const fp = s.same.filter((e) => e.called).length;
  const called2 = s.other.filter((e) => e.called).length;
  const v = {
    n: p.tasks, r: TRIALS, e: EVALS, d: p.diff > 0 ? `+${p.diff}` : String(p.diff).replace("-", "−"),
    fp, fpr: pct(fp / EVALS, 1), called2, pw: pct(called2 / EVALS, 1), fn: EVALS - called2, fnr: pct((EVALS - called2) / EVALS, 1),
    fp2: called2, second: "", tail: "",
  };
  v.second = tpl(p.diff === 0 ? L.secondZero : L.secondPos, v);
  v.tail = tpl(p.diff === 0 ? L.tailZero : L.tailPos, v);
  return v;
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const s = simulate(p);
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "dot", color: R.sut, label: L.called },
    { kind: "ring", color: C.ink2, label: L.notCalled },
  ]);
  out.push(lg.svg);
  let y = 12 + lg.height + 8;
  const left = 12, right = W - 12;
  // The axis runs to at least 30 points each way and widens, in steps of 10 points, until
  // every estimate of both rows fits: with few tasks the estimates spread far.
  const ext = Math.max(...[...s.same, ...s.other].map((e) => Math.abs(e.est)));
  const H = Math.max(0.3, Math.ceil(ext * 10 - 1e-9) / 10);
  const x = linear([-H, H], [left, right]);
  const tstep = H <= (narrow ? 0.3 : 0.5) ? 0.1 : 0.2;
  const ticks = Array.from({ length: 2 * Math.floor(H / tstep + 1e-9) + 1 }, (_, i) => Math.round((i - Math.floor(H / tstep + 1e-9)) * tstep * 10) / 10);
  // Bins are whole multiples of the lattice the estimate lives on (steps of
  // 1 / (trials * tasks)), at least a dot wide, so stacks do not alias into a comb.
  const lattice = 1 / (TRIALS * p.tasks);
  const px = (x(lattice) - x(0));
  const step = px * Math.max(1, Math.ceil((narrow ? 4.6 : 5.6) / px));
  const rad = Math.min(narrow ? 2.1 : 2.5, step / 2 - 0.35);
  const strip = (evs: Ev[], title: string, truth: number) => {
    out.push(text(4, y + 10, title, { "font-size": TYPE.small, class: "fig-t-strong" }));
    const bins = new Map<number, Ev[]>();
    for (const e of evs) {
      const b = Math.round((x(e.est) - x(0)) / step);
      if (!bins.has(b)) bins.set(b, []);
      bins.get(b)!.push(e);
    }
    // Called evaluations at the bottom of each stack, so the two kinds separate.
    for (const v of bins.values()) v.sort((a, b) => Number(b.called) - Number(a.called));
    const tallest = Math.max(...[...bins.values()].map((v) => v.length));
    const rowStep = Math.min(2 * rad + 0.7, 90 / tallest);
    const base = y + 22 + tallest * rowStep + 4;
    const tx = x(truth);
    out.push(el("line", { x1: tx, x2: tx, y1: y + 18, y2: base + 2, stroke: C.ink, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
    const dots: string[] = [];
    for (const [b, v] of bins) v.forEach((e, k) => {
      const cx = x(0) + b * step, cy = base - rad - k * rowStep;
      dots.push(e.called
        ? el("circle", { cx, cy, r: rad, fill: R.sut })
        : el("circle", { cx, cy, r: rad - 0.5, fill: C.paper, stroke: C.ink2, "stroke-width": 1 }));
    });
    out.push(g({}, ...dots));
    out.push(el("line", { x1: left, x2: right, y1: base + 2, y2: base + 2, stroke: C.rule }));
    y = base + 20;
  };
  strip(s.same, L.same, 0);
  const second = p.diff === 0 ? L.zero : tpl(p.diff > 0 ? L.better : L.worse, { d: Math.abs(p.diff) });
  strip(s.other, second, s.d);
  out.push(axis({ scale: x, orient: "bottom", at: y - 18, span: [y - 18, y - 18], ticks, format: (v) => (v > 0 ? "+" : "") + (v * 100).toFixed(0).replace("-", "−"), title: L.x }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, y + 32);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c14-test",
  title: { en: "Two kinds of error in a test", zh: "检验的两种错误" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    n200: (p) => ({ ...p, tasks: 200 }),
    zero: (p) => ({ ...p, diff: 0 }),
  },
});
