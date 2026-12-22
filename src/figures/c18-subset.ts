// Choosing a subset of items, and what it costs, in a simulation (simulated data).
// Sixty items follow the two-parameter model with the companion data's spread
// (log a ~ N(0, 0.25^2), b ~ N(0, 1.77^2)). Ten earlier systems (ability ~ N(0, 0.55^2))
// have run every item five times; their pooled success rate per item is what a rule may
// use to choose. Ten new systems, whose mean ability is higher by the shift the reader
// sets, are then run five times on every item, 200 times over (ten new systems). Each time the figure ranks
// the new systems on the chosen items and on all items and compares both rankings with
// the true order of their abilities (Spearman), and records how far the success rate on
// the subset is from the rate on all items. The random rule draws a new subset each time,
// the same draws as the random baseline row, so the two rows show one quantity once.
// With "defective items" on, three more items behave like the companion data's defects:
// two readings of the task (a system either reads it one way and mostly succeeds or the
// other way and mostly fails, regardless of ability), a reversed reference (stronger
// systems fail more), and a wrong reference (nobody succeeds). The first two sit near 50%
// for the earlier systems, so a mid-range rule picks them up.
//
// Rows show the 5%, 25%, 50%, 75% and 95% points of the 200 correlations (the readout gives their mean), for all items,
// the chosen subset, and random subsets of the same size; a second panel does the same
// for the absolute difference in success rate.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";
import { normal, rng, type Rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, textBox } from "./lib/charts.ts";

const I = 60, OLD = 10, NEW = 10, K = 5, REPS = 200, SD_TH = 0.55;

const labels = {
  zh: {
    top: "新系统的排名与真实能力的 Spearman 相关（200 次重抽）",
    bottom: "子集与全部题目的成功率之差的绝对值（百分点）",
    all: "全部题目", chosen: "所选子集", random: "同样大小的随机子集",
    r_mid: "最接近 50% 的", r_random: "随机", r_easy: "最容易的", r_hard: "最难的",
    read: "规则：{rule} {k} 个题目（共 {tot} 个）。新系统的平均能力比旧系统高 {shift}（能力的标准差 0.55）。所选题目在旧系统上的成功率 {lo} 到 {hi}，在新系统上平均 {newRate}。排名与真实能力的相关，平均：所选子集 {med}（5% 到 95%：{q5} 到 {q95}），全部题目 {amed}，同样大小的随机子集 {rmed}。成功率与全部题目上的差，平均 {mae} 个百分点。{defSay}",
    readRandom: "规则：随机 {k} 个题目（共 {tot} 个），每次重抽，与第三行是同一组抽样。新系统的平均能力比旧系统高 {shift}（能力的标准差 0.55）。所选题目在新系统上平均 {newRate}。排名与真实能力的相关，平均：随机子集 {med}（5% 到 95%：{q5} 到 {q95}），全部题目 {amed}。成功率与全部题目上的差，平均 {mae} 个百分点。{defSay}",
    defIn: "三个缺陷题目中，题意两读与区分度反向的两个在旧系统上的成功率 {d1} 与 {d2}；所选子集含其中 {nIn} 个。",
    defInRandom: "三个缺陷题目中，题意两读与区分度反向的两个在旧系统上的成功率 {d1} 与 {d2}，每次抽到几个不定。",
    defOff: "",
    describe: "按“{rule}”规则选 {k} 个题目，新系统能力高 {shift}：排名与真实能力的相关平均 {med}，全部题目 {amed}，随机子集 {rmed}。模拟数据。",
  },
  en: {
    top: "Spearman correlation of the new systems' ranking with their true abilities (200 redraws)",
    bottom: "Absolute difference in success rate, subset against all items (points)",
    all: "All items", chosen: "Chosen subset", random: "Random subset of the same size",
    r_mid: "closest to 50%:", r_random: "random:", r_easy: "easiest:", r_hard: "hardest:",
    read: "Rule: {rule} {k} items (of {tot}). The new systems' mean ability is higher by {shift} (standard deviation of ability 0.55). The chosen items' success rates on the earlier systems run from {lo} to {hi}; on the new systems they average {newRate}. Mean correlation of the ranking with the true abilities: chosen subset {med} (5% to 95%: {q5} to {q95}), all items {amed}, random subsets of the same size {rmed}. Success rate on the subset differs from all items by {mae} points on average. {defSay}",
    readRandom: "Rule: random {k} items (of {tot}), drawn anew each time, the same draws as the third row. The new systems' mean ability is higher by {shift} (standard deviation of ability 0.55). On the new systems the chosen items average {newRate}. Mean correlation of the ranking with the true abilities: random subset {med} (5% to 95%: {q5} to {q95}), all items {amed}. Success rate on the subset differs from all items by {mae} points on average. {defSay}",
    defIn: "Of the three defective items, the one with two readings and the one with reversed discrimination have success rates {d1} and {d2} on the earlier systems; the chosen subset holds {nIn} of them.",
    defInRandom: "Of the three defective items, the one with two readings and the one with reversed discrimination have success rates {d1} and {d2} on the earlier systems; how many a draw holds varies.",
    defOff: "",
    describe: "Rule {rule}, {k} items, new systems higher by {shift}: mean correlation of the ranking with the true abilities {med}; all items {amed}; random subsets {rmed}. Simulated data.",
  },
};

const params = {
  rule: {
    kind: "choice", label: { en: "Rule", zh: "规则" }, default: "mid", control: "buttons",
    options: [
      { value: "mid", label: { en: "Closest to 50%", zh: "最接近 50%" } },
      { value: "random", label: { en: "Random", zh: "随机" } },
      { value: "easy", label: { en: "Easiest", zh: "最容易" } },
      { value: "hard", label: { en: "Hardest", zh: "最难" } },
    ],
  },
  size: { kind: "range", label: { en: "Items in the subset", zh: "子集的题目数" }, min: 10, max: 50, default: 20, step: 5 },
  shift: { kind: "range", label: { en: "How much stronger the new systems are", zh: "新系统比旧系统强多少" }, min: 0, max: 1.5, default: 0, step: 0.25 },
  defects: { kind: "toggle", label: { en: "Defective items", zh: "有缺陷的题目" }, default: true },
} as const;

type P = { rule: string; size: number; shift: number; defects: boolean };

const sig = (x: number) => 1 / (1 + Math.exp(-x));

interface World { a: number[]; b: number[]; thOld: number[]; thNew: number[]; split: number[] }
const WORLD: World = (() => {
  const z = normal(rng(1818));
  const a = Array.from({ length: I }, () => Math.exp(0.25 * z()));
  const b = Array.from({ length: I }, () => 1.77 * z());
  const thOld = Array.from({ length: OLD }, () => SD_TH * z());
  const thNew = Array.from({ length: NEW }, () => SD_TH * z());
  // Which reading of the ambiguous item a system takes: by rank of ability in the pattern
  // ABBA ABBA ..., so the reading is unrelated to ability within each group.
  const abba = (th: number[]) => { const r = th.map((_, j) => j).sort((p, q) => th[p] - th[q]); const out = new Array<number>(th.length); r.forEach((j, k) => { out[j] = [1, 0, 0, 1][k % 4]; }); return out; };
  const split = [...abba(thOld), ...abba(thNew)];
  return { a, b, thOld, thNew, split };
})();

// Probability that system j (with ability th) succeeds on item i; items I, I+1, I+2 are the defects.
function prob(i: number, th: number, j: number): number {
  if (i < I) return sig(WORLD.a[i] * (th - WORLD.b[i]));
  if (i === I) return WORLD.split[j] ? 0.88 : 0.1; // two readings
  if (i === I + 1) return sig(-2 * (th - 0.1)); // reversed reference
  return 0; // wrong reference
}

function binom(r: Rng, n: number, p: number): number {
  let k = 0;
  for (let t = 0; t < n; t++) if (r() < p) k++;
  return k;
}

function ranks(xs: number[]): number[] {
  const idx = xs.map((v, i) => [v, i] as const).sort((p, q) => p[0] - q[0]);
  const out = new Array<number>(xs.length);
  for (let s = 0; s < idx.length;) {
    let e = s;
    while (e + 1 < idx.length && idx[e + 1][0] === idx[s][0]) e++;
    for (let t = s; t <= e; t++) out[idx[t][1]] = (s + e) / 2;
    s = e + 1;
  }
  return out;
}
function spearman(x: number[], y: number[]): number {
  const rx = ranks(x), ry = ranks(y), n = x.length;
  const mx = rx.reduce((s, v) => s + v, 0) / n, my = ry.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - my); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - my) ** 2; }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
}
const avg = (s: number[]) => s.reduce((a, b) => a + b, 0) / s.length;
const quant = (s: number[], q: number) => { const h = (s.length - 1) * q, i = Math.floor(h); return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (h - i); };

const oldCache = new Map<boolean, number[]>();
// Pooled success rate of every item over the earlier systems (one draw, fixed).
function oldRates(defects: boolean): number[] {
  const hit = oldCache.get(defects);
  if (hit) return hit;
  const r = rng(1819);
  const n = defects ? I + 3 : I;
  const out = Array.from({ length: n }, (_, i) => {
    let k = 0;
    for (let j = 0; j < OLD; j++) k += binom(r, K, prob(i, WORLD.thOld[j], j));
    return k / (OLD * K);
  });
  oldCache.set(defects, out);
  return out;
}

function choose(rule: string, size: number, old: number[], r: Rng): number[] {
  const idx = old.map((_, i) => i);
  if (rule === "random") {
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx.slice(0, size);
  }
  const key = rule === "mid" ? (i: number) => Math.abs(old[i] - 0.5) : rule === "easy" ? (i: number) => -old[i] : (i: number) => old[i];
  return idx.sort((p, q) => key(p) - key(q) || p - q).slice(0, size);
}

interface Result { chosen: number[]; corr: number[]; corrAll: number[]; corrRand: number[]; mae: number[]; maeRand: number[]; newRate: number }
const resCache = new Map<string, Result>();
function simulate(p: P): Result {
  const key = `${p.rule}|${p.size}|${p.shift}|${p.defects}`;
  const hit = resCache.get(key);
  if (hit) return hit;
  const old = oldRates(p.defects);
  const n = old.length;
  const chosen = choose(p.rule, p.size, old, rng(4000));
  const th = WORLD.thNew.map((t) => t + p.shift);
  const res: Result = { chosen, corr: [], corrAll: [], corrRand: [], mae: [], maeRand: [], newRate: 0 };
  let rateSum = 0;
  for (let rep = 0; rep < REPS; rep++) {
    const r = rng(9000 + rep);
    const k = Array.from({ length: n }, (_, i) => th.map((t, j) => binom(r, K, prob(i, t, OLD + j))));
    const rnd = choose("random", p.size, old, rng(5000 + rep));
    const sub = p.rule === "random" ? rnd : chosen;
    const rate = (items: number[]) => th.map((_, j) => items.reduce((s, i) => s + k[i][j], 0) / (items.length * K));
    const all = rate(old.map((_, i) => i)), rs = rate(sub), rr = rate(rnd);
    res.corrAll.push(spearman(all, th));
    res.corr.push(spearman(rs, th));
    res.corrRand.push(spearman(rr, th));
    res.mae.push(rs.reduce((s, v, j) => s + Math.abs(v - all[j]), 0) / NEW);
    res.maeRand.push(rr.reduce((s, v, j) => s + Math.abs(v - all[j]), 0) / NEW);
    rateSum += rs.reduce((s, v) => s + v, 0) / NEW;
  }
  for (const a of [res.corr, res.corrAll, res.corrRand, res.mae, res.maeRand]) a.sort((x, y) => x - y);
  res.newRate = rateSum / REPS;
  resCache.set(key, res);
  return res;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang] as Record<string, string>;
  const old = oldRates(p.defects);
  const S = simulate(p);
  const sel = p.rule === "random" ? null : S.chosen.map((i) => old[i]);
  const f2 = (v: number) => fixed(v, 2);
  const v: Record<string, string | number> = {
    rule: L["r_" + p.rule], k: p.size, tot: old.length, shift: String(p.shift),
    lo: sel ? pct(Math.min(...sel)) : "—", hi: sel ? pct(Math.max(...sel)) : "—", newRate: pct(S.newRate),
    med: f2(avg(S.corr)), q5: f2(quant(S.corr, 0.05)), q95: f2(quant(S.corr, 0.95)),
    amed: f2(avg(S.corrAll)), rmed: f2(avg(S.corrRand)),
    mae: fixed(S.mae.reduce((s, x) => s + x, 0) / S.mae.length * 100, 1),
    d1: pct(old[I] ?? 0), d2: pct(old[I + 1] ?? 0),
    nIn: p.rule === "random" ? "—" : S.chosen.filter((i) => i === I || i === I + 1).length,
    defSay: "",
  };
  v.defSay = p.defects ? tpl(p.rule === "random" ? L.defInRandom : L.defIn, v) : L.defOff;
  return v;
}

function boxRow(out: string[], x: (v: number) => number, cy: number, s: number[], color: string, strong: boolean) {
  const q = [0.05, 0.25, 0.5, 0.75, 0.95].map((u) => quant(s, u));
  out.push(el("line", { x1: x(q[0]), x2: x(q[4]), y1: cy, y2: cy, stroke: color, "stroke-width": 1.4 }));
  out.push(el("rect", { x: x(q[1]), y: cy - 6, width: Math.max(1.5, x(q[3]) - x(q[1])), height: 12, rx: 2, fill: strong ? color : C.paper, stroke: color, "stroke-width": 1.4, "fill-opacity": strong ? 0.35 : 1 }));
  out.push(el("line", { x1: x(q[2]), x2: x(q[2]), y1: cy - 8, y2: cy + 8, stroke: color, "stroke-width": 2.4 }));
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const narrow = W < 480;
  const S = simulate(p);
  const out: string[] = [];
  const names = [L.all, L.chosen, L.random];
  const colors = [C.ink2, R.sut, C.ink3];
  const gutter = narrow ? 0 : Math.max(...names.map((n) => numWidth(n))) + 16;
  const left = narrow ? 14 : gutter + 8, right = W - 14;
  const rowH = narrow ? 34 : 26;
  const panel = (y0: number, title: string, dom: [number, number], ticks: number[], fmt: (v: number) => string, series: number[][]) => {
    out.push(text(8, y0 + 10, title, { "font-size": TYPE.small, class: "fig-t-muted" }));
    const top = y0 + 22;
    const x = linear(dom, [left, right]);
    const bottom = top + series.length * rowH + (narrow ? 12 : 4);
    // The gridlines go first, under the boxes, and stop short of the row labels that sit
    // inside the plot on a phone.
    const nameBoxes = narrow ? series.map((_, i) => textBox(left, top + i * rowH + 22 - 12, names[i])) : [];
    out.push(...axisGrid(x, "bottom", [top, bottom], { ticks }, nameBoxes));
    series.forEach((s, i) => {
      const cy = top + i * rowH + (narrow ? 22 : 10);
      // On a phone the row label sits above its box, inside the plot.
      if (narrow) out.push(text(left, cy - 12, names[i], { "font-size": TYPE.small, class: (i === 1 ? "fig-t-strong" : "fig-t-muted") + " fig-t-halo" }));
      else out.push(text(left - 10, cy + 4, names[i], { "font-size": TYPE.small, "text-anchor": "end", class: i === 1 ? "fig-t-strong" : "fig-t-muted" }));
      boxRow(out, x, cy, s, colors[i], i === 1);
    });
    out.push(axis({ scale: x, orient: "bottom", at: bottom, span: [top, bottom], grid: false, ticks, format: fmt }));
    return bottom + 26;
  };
  let y = panel(4, L.top, [-1, 1], [-1, -0.5, 0, 0.5, 1], (v) => fixed(v, 1), [S.corrAll, S.corr, S.corrRand]);
  const maxMae = Math.max(0.1, quant(S.mae, 0.95), quant(S.maeRand, 0.95));
  const step = maxMae * 100 <= 20 ? 5 : 10;
  const top2 = Math.ceil(maxMae * 100 / step) * step / 100;
  const t2 = Array.from({ length: Math.round(top2 * 100 / step) + 1 }, (_, i) => (i * step) / 100);
  y = panel(y + 6, L.bottom, [0, top2], t2, (v) => fixed(v * 100, 0), [new Array(REPS).fill(0), S.mae, S.maeRand]);
  const ro = readoutNum(tpl(p.rule === "random" ? L.readRandom : L.read, vars(p, lang)), W, y + 18);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c18-subset",
  title: { en: "Choosing a subset of items", zh: "挑选题目子集" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    shift: (p) => ({ ...p, shift: 1.5 }),
    easy: (p) => ({ ...p, rule: "easy", shift: 1 }),
    random: (p) => ({ ...p, rule: "random" }),
  },
});
