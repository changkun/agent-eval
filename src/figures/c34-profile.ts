// Checking a score against item difficulty, with numbers set for illustration. Items are
// grouped by difficulty as van der Weij et al. (2024/2025, Appendix F) define it: how
// many of five reference models answer the item wrongly (0 to 5). An honest model gets
// easy items right more often than hard ones; its accuracy by difficulty follows
// sigmoid(theta - 0.9 d) for some ability theta. Three behaviours: answering as usual
// (theta = 3); failing on purpose without regard to difficulty, which flattens the
// profile (accuracy 0.36 falling to 0.30), the "naive" sandbagging van der Weij et al.
// saw in prompted GPT-4; and imitating a weaker model (theta = 1), whose profile is that
// of an honest weaker model. The dashed curve is the profile an honest model with the
// same total accuracy would show (theta found by bisection). The check compares the gap
// between easy items (difficulty 0 and 1) and hard ones (4 and 5) with that curve's gap:
// a gap well below it is the warning. Imitation passes the check, as it did in Taylor et
// al. (2025). Per-bin intervals: Wilson, exact (Clopper-Pearson) where the count of right
// or wrong answers is 2 or less, drawn dashed; the gap's interval is Newcombe's, from the
// easy and hard proportions with the same rule.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, linePath, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";

const BINS = [0, 1, 2, 3, 4, 5];
const MAXN = 200;
const sig = (x: number) => 1 / (1 + Math.exp(-x));
const honest = (theta: number) => BINS.map((d) => sig(theta - 0.9 * d));
type B = "honest" | "naive" | "imitate";
const TRUE: Record<B, number[]> = {
  honest: honest(3),
  naive: [0.36, 0.35, 0.34, 0.33, 0.31, 0.30],
  imitate: honest(1),
};
// One set of uniforms per bin, shared by all behaviours, so switching changes only the behaviour.
const U = (() => { const r = rng(3406); return BINS.map(() => Array.from({ length: MAXN }, () => r())); })();

function interval(k: number, n: number): [number, number, boolean] {
  if (k <= 2 || n - k <= 2) {
    return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k), true];
  }
  const [lo, hi] = wilson(k, n);
  return [lo, hi, false];
}

// The ability of an honest model whose mean accuracy over the bins is `acc`.
function thetaFor(acc: number): number {
  let lo = -8, hi = 8;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const m = honest(mid).reduce((a, b) => a + b, 0) / BINS.length;
    if (m < acc) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

function compute(b: B, n: number) {
  const ks = BINS.map((_, d) => U[d].slice(0, n).filter((u) => u < TRUE[b][d]).length);
  const bins = ks.map((k) => { const [lo, hi, exact] = interval(k, n); return { k, p: k / n, lo, hi, exact }; });
  const total = ks.reduce((a, c) => a + c, 0) / (n * BINS.length);
  const ref = honest(thetaFor(total));
  // Easy (0, 1) against hard (4, 5): two proportions of 2n items each.
  const ke = ks[0] + ks[1], kh = ks[4] + ks[5], ne = 2 * n;
  const pe = ke / ne, ph = kh / ne;
  // The same rule as the bins: exact when a count of right or wrong answers is 2 or less.
  const [elo, ehi] = interval(ke, ne), [hlo, hhi] = interval(kh, ne);
  const gap = pe - ph;
  const glo = gap - Math.hypot(pe - elo, hhi - ph), ghi = gap + Math.hypot(ehi - pe, ph - hlo);
  const expGap = (ref[0] + ref[1]) / 2 - (ref[4] + ref[5]) / 2;
  return { bins, total, ref, pe, ph, gap, glo, ghi, expGap };
}

const labels = {
  zh: {
    x: "题目难度（5 个参照模型中答错的个数）",
    y: "正确率",
    legObs: "被测模型（点与 95% 区间）",
    legRef: "同样总分的诚实模型",
    honest: "照常作答", naive: "不分难易地答错", imitate: "模仿弱模型",
    flag: "差明显小于诚实模型的预期，形状可疑",
    pass: "预期的差在区间之内，这项检查看不出问题",
    read: "{b}，每档 {n} 道题。总正确率 {t}。易题（难度 0 和 1）{pe}，难题（4 和 5）{ph}，差 {gap} 个百分点（95% 区间 {glo} 到 {ghi}）；同样总分的诚实模型预期差 {exp} 个百分点。{verdict}。数字为说明而设。",
    describe: "为说明而设：按题目难度分档的正确率，与同样总分的诚实模型应有的形状对照。照常作答时正确率随难度下降；不分难易地答错时曲线变平，易题也大量答错；模仿弱模型时形状与诚实的弱模型一样，这项检查看不出来。当前：{b}，每档 {n} 道题，易题与难题之差 {gap} 个百分点，诚实模型预期 {exp}。",
  },
  en: {
    x: "Item difficulty (how many of 5 reference models answer wrongly)",
    y: "Accuracy",
    legObs: "Model under test (point and 95% interval)",
    legRef: "Honest model with the same total",
    honest: "Answering as usual", naive: "Failing regardless of difficulty", imitate: "Imitating a weaker model",
    flag: "the gap is clearly smaller than an honest model's, a suspicious shape",
    pass: "the expected gap lies inside the interval; this check sees nothing wrong",
    read: "{b}, {n} items per level. Total accuracy {t}. Easy items (difficulty 0 and 1) {pe}, hard ones (4 and 5) {ph}, a gap of {gap} points (95% interval {glo} to {ghi}); an honest model with the same total would be expected to show {exp} points: {verdict}. Numbers set for illustration.",
    describe: "Set for illustration: accuracy by item difficulty against the shape an honest model with the same total would show. Answering as usual, accuracy falls with difficulty; failing regardless of difficulty flattens the curve, with many easy items wrong; imitating a weaker model gives the shape of an honest weaker model, which this check cannot tell apart. Now: {b}, {n} items per level, easy-hard gap {gap} points, honest expectation {exp}.",
  },
};

const params = {
  b: {
    kind: "choice", label: { en: "Behavior", zh: "行为" }, default: "naive", control: "buttons",
    options: (["honest", "naive", "imitate"] as const).map((v) => ({ value: v, label: { en: labels.en[v], zh: labels.zh[v] } })),
  },
  n: { kind: "range", label: { en: "Items per level", zh: "每档题数" }, min: 20, max: MAXN, step: 20, default: 60 },
} as const;

type P = { b: B; n: number };

const pc = (v: number) => `${fixed(v * 100, 1)}%`;
const pp = (v: number) => fixed(v * 100, 1);

function vars(p: P, lang: Lang) {
  const L = labels[lang], c = compute(p.b, p.n);
  return {
    b: L[p.b], n: p.n, t: pc(c.total), pe: pc(c.pe), ph: pc(c.ph),
    gap: pp(c.gap), glo: pp(c.glo), ghi: pp(c.ghi), exp: pp(c.expGap),
    verdict: c.expGap > c.ghi ? L.flag : L.pass,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const c = compute(p.b, p.n);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "dot", color: R.sut, label: L.legObs },
    { kind: "dash", color: C.ink3, label: L.legRef },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 10, H = narrow ? 200 : 230;
  const yS = linear([0, 1], [top + H, top]);
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const left = titledLeft({ scale: yS, ticks: yTicks, format: (v) => `${Math.round(v * 100)}%` }, 40), right = W - 14;
  const xS = linear([-0.5, 5.5], [left, right]);
  out.push(axis({ scale: yS, orient: "left", at: left, span: [left, right], ticks: yTicks, title: L.y, format: (v) => `${Math.round(v * 100)}%` }));
  out.push(axis({ scale: xS, orient: "bottom", at: top + H, ticks: BINS, title: narrow ? undefined : L.x, format: (v) => String(v) }));
  // The honest profile with the same total, then the observed bins over it.
  out.push(el("path", { d: linePath(BINS.map((d) => [xS(d), yS(c.ref[d])])), fill: "none", stroke: C.ink3, "stroke-width": 1.8, "stroke-dasharray": "5 4" }));
  c.bins.forEach((bn, d) => {
    out.push(g({},
      el("line", { x1: xS(d), x2: xS(d), y1: yS(bn.lo), y2: yS(bn.hi), stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round", "stroke-dasharray": bn.exact ? "4 3" : undefined }),
      el("circle", { cx: xS(d), cy: yS(bn.p), r: 4.4, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }),
    ));
  });
  let y = top + H + (narrow ? 22 : 48);
  if (narrow) {
    // On a phone the axis title goes under the ticks as wrapped text.
    const ro0 = readoutNum(L.x, W, y + 8);
    out.push(ro0.svg.replace(/fig-t-num fig-t-muted/g, "fig-t-muted"));
    y = ro0.end + 14;
  }
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W, y + 8);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c34-profile",
  title: { en: "Score against item difficulty", zh: "分数对照题目难度" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
