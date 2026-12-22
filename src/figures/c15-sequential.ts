// Checking one system against a bar with few, expensive trials, and what looking at the
// results along the way does to the error. The claim is "the success rate is at least
// the bar", made when the one-sided 95% exact (Clopper-Pearson) lower bound clears it,
// the book's rule for a claim about one side. Three plans
// with the same largest number of trials: look once at the end; look after every trial
// and stop as soon as the claim can be made; look at three planned points (a third, two
// thirds, all) with O'Brien and Fleming's boundaries, strict at the first two looks. Every plan
// also stops once the claim can no longer be reached at the last look, which saves
// trials and changes no error rate. Exact, by stepping through the distribution of the
// number of successes; trials are taken as independent, one task repeated (a robot's
// single pick-and-place, say). Upper panel: probability of making the claim against the
// true success rate; at the bar itself, that probability is the error. Lower panel:
// expected trials used by the chosen plan.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, Phi } from "bookkit/figures/lib/stats.ts";
import { memo } from "bookkit/figures/lib/random.ts";
import { R } from "./lib/roles.ts";

const Z = 1.644854;
// O'Brien and Fleming's boundaries for three equally spaced looks at one-sided 5%:
// 1.7096 / sqrt(t) for t = 1/3, 2/3, 1 (numerical integration of the partial sums), to
// three decimals. Chapter 17 uses the same shape at 2.5% a side: 3.471, 2.454, 2.004.
const OBF = [2.961, 2.094, 1.710];

const labels = {
  zh: {
    y: "说出“至少达到门槛”的概率", y2: "平均用掉的试验次数", x: "真实成功率",
    once: "只在最后看一次", peek: "每次试验后都看", looks: "三次预定检查，前严后松",
    bar: "门槛",
    read: "门槛 {thr}，最多 {n} 次试验。只在最后看一次，要 {need}；真实成功率正好等于门槛时，误说的概率是 {e1}。每次试验后都看、一够就停，误说的概率{peekzh}。三次预定检查（三分之一、三分之二和最后），用 O'Brien-Fleming 型界值，前两次的标准严得多（按正态分位数是 2.961 与 2.094，只看一次时是 1.645），最后一次用 1.710，误说的概率是 {e3}。{lookNote}真实成功率 {pa} 时，三种做法说出这句话的概率分别是 {w1}、{w2}、{w3}；所选做法注定说不出时就停，平均用 {en} 次试验，真实成功率等于门槛时平均用 {e0} 次。",
    describe: "门槛 {thr}、最多 {n} 次：只看一次误说 {e1}，每次都看 {e2}，三次预定检查 {e3}；真实成功率 {pa} 时说出的概率 {w1}、{w2}、{w3}。",
    none: "门槛 {thr}，最多 {n} 次试验：即使 {n} 次全部成功，单侧 95% 精确下限也只有 {lo}，达不到门槛，三种做法都说不出“至少达到门槛”，也就不必开始。要说出这句话，至少要连续 {nmin} 次全部成功。",
    noneDescribe: "门槛 {thr}、最多 {n} 次：全部成功时下限 {lo}，达不到门槛；至少要 {nmin} 次全部成功。",
    over: "升到 {e2}，超过名义的单侧 5%",
    same3: "这里前两次检查的标准太严，怎样都停不下来，第三种做法与只看一次相同。",
    last3: "这里前两次检查的标准太严，怎样都停不下来；只剩最后一次，它的标准比只看一次略严，要成功 {k} 次。",
    under: "升到 {e2}，比只看一次高，但仍在名义的 5% 以内：试验少，能看的次数也少",
    same: "仍是 {e2}：试验太少，中途还没有机会说出",
  },
  en: {
    y: "Probability of claiming 'at least the threshold'", y2: "Average trials used", x: "True success rate",
    once: "look once at the end", peek: "look after every trial", looks: "three planned looks, strict early",
    bar: "threshold",
    read: "Threshold {thr}, at most {n} trials. Looking once at the end takes {need}; when the true success rate is exactly the threshold, the probability of a wrong claim is {e1}. Looking after every trial and stopping as soon as the claim can be made {peeken}. Three planned looks (a third, two thirds, the end), with O'Brien-Fleming-type boundaries, much stricter in the first two (normal quantiles 2.961 and 2.094, against 1.645 for a single look) and 1.710 at the end, give {e3}.{lookNote} At a true success rate of {pa} the three plans make the claim with probability {w1}, {w2}, and {w3}; stopping once the chosen plan can no longer make it uses {en} trials on average, and {e0} when the true success rate equals the threshold.",
    describe: "Threshold {thr}, at most {n} trials: wrong claim {e1} looking once, {e2} looking every trial, {e3} with three planned looks; at a true success rate of {pa} the claim is made with probability {w1}, {w2}, {w3}.",
    none: "Threshold {thr}, at most {n} trials: even with all {n} trials succeeding, the one-sided 95% exact lower bound is only {lo}, short of the threshold, so none of the three plans can make the claim and there is no point starting. The claim needs at least {nmin} successes in a row.",
    noneDescribe: "Threshold {thr}, at most {n} trials: all successes give a lower bound of {lo}, short of the threshold; at least {nmin} successes in a row are needed.",
    over: "raises that to {e2}, above the nominal one-sided 5%",
    same3: " Here the two early looks are too strict to ever stop the run, so the third plan is the same as looking once.",
    last3: " Here the two early looks are too strict to ever stop the run; only the last look is left, slightly stricter than looking once, at {k} successes.",
    under: "raises that to {e2}, above looking once but still within the nominal 5%: few trials leave few chances to look",
    same: "leaves it at {e2}: with so few trials there is no earlier chance to claim",
  },
};

const params = {
  bar: { kind: "range", label: { en: "Threshold", zh: "门槛" }, min: 0.5, max: 0.95, default: 0.8, step: 0.05, percent: true },
  trials: { kind: "range", label: { en: "Limit on trials", zh: "最多试验次数" }, min: 10, max: 60, default: 30, step: 5 },
  plan: {
    kind: "choice", label: { en: "Plan", zh: "做法" }, default: "once", control: "buttons",
    options: [
      { value: "once", label: { en: "Look once", zh: "只看一次" } },
      { value: "peek", label: { en: "Every trial", zh: "每次都看" } },
      { value: "looks", label: { en: "Three looks", zh: "三次检查" } },
    ],
  },
} as const;

type P = { bar: number; trials: number; plan: string };
type Plan = "once" | "peek" | "looks";

// Exact (Clopper-Pearson) lower bound at one-sided level a: near 100% the Wilson
// interval can undercover, so the claim uses the exact bound.
function exactLo(x: number, n: number, a: number): number {
  return x === 0 ? 0 : betaQuantile(a, x, n - x + 1);
}

// The fewest successes out of j that make the claim at a look after trial j, the look
// using the normal quantile z for its one-sided level (Infinity when none do).
function needAt(j: number, z: number, bar: number): number {
  const a = 1 - Phi(z);
  for (let x = 0; x <= j; x++) if (exactLo(x, j, a) > bar + 1e-12) return x;
  return Infinity;
}

const rule = memo((plan: Plan, n: number, bar: number) => {
  const looks = plan === "once" ? [n] : plan === "peek" ? Array.from({ length: n }, (_, i) => i + 1) : [Math.round(n / 3), Math.round((2 * n) / 3), n];
  // Three looks: O'Brien and Fleming's boundaries for three equally spaced looks at a
  // one-sided 5% level, strict early and close to 1.645 at the end.
  const zs = plan === "looks" ? OBF : looks.map(() => Z);
  const need = new Map<number, number>();
  looks.forEach((j, i) => need.set(j, needAt(j, zs[i], bar)));
  return { zs, need, final: need.get(n)! };
});

// Exact probability of the claim and expected trials used, for true success rate p.
function run(p: number, plan: Plan, n: number, bar: number) {
  const { need, final } = rule(plan, n, bar);
  if (!Number.isFinite(final)) return { claim: 0, used: 0 }; // unreachable: never start
  let dist = new Map<number, number>([[0, 1]]);
  let claim = 0, used = 0;
  for (let j = 1; j <= n; j++) {
    const nd = new Map<number, number>();
    for (const [x, pr] of dist) {
      nd.set(x + 1, (nd.get(x + 1) ?? 0) + pr * p);
      nd.set(x, (nd.get(x) ?? 0) + pr * (1 - p));
    }
    dist = new Map();
    const nj = need.get(j);
    for (const [x, pr] of nd) {
      if (j - x > n - final) { used += pr * j; continue; } // the last look is out of reach
      if (nj !== undefined && x >= nj) { claim += pr; used += pr * j; continue; }
      dist.set(x, pr);
    }
  }
  for (const pr of dist.values()) used += pr * n;
  return { claim, used };
}

// Exact lower bound with all n trials succeeding, and the fewest straight successes
// that clear the bar.
function allSuccess(n: number, bar: number) {
  const a = 1 - Phi(Z);
  let nmin = 1;
  while (exactLo(nmin, nmin, a) <= bar + 1e-12) nmin++;
  return { lo: exactLo(n, n, a), nmin };
}

function vars(p: P, lang: Lang = "zh") {
  const n = p.trials, bar = p.bar, plan = p.plan as Plan;
  const L = labels[lang];
  const pa = Math.min(0.99, Math.round((bar + (1 - bar) * 0.75) * 100) / 100);
  const f = rule("once", n, bar);
  const out = {
    thr: pct(bar), n,
    need: !Number.isFinite(f.final) ? "—"
      : lang === "zh" ? (f.final < n ? `${n} 次里成功 ${f.final} 次以上` : `${n} 次全部成功`)
      : f.final < n ? `${f.final} or more successes out of ${n}` : `all ${n} trials to succeed`,
    e1: pct(run(bar, "once", n, bar).claim, 2), e2: pct(run(bar, "peek", n, bar).claim, 2), e3: pct(run(bar, "looks", n, bar).claim, 2),
    pa: pct(pa), w1: pct(run(pa, "once", n, bar).claim), w2: pct(run(pa, "peek", n, bar).claim), w3: pct(run(pa, "looks", n, bar).claim),
    en: fixed(run(pa, plan, n, bar).used, 1), e0: fixed(run(bar, plan, n, bar).used, 1),
  };
  const c1 = run(bar, "once", n, bar).claim, c2 = run(bar, "peek", n, bar).claim;
  const peek = tpl(c2 > 0.05 ? L.over : c2 > c1 + 1e-9 ? L.under : L.same, { e2: out.e2 });
  const all = allSuccess(n, bar);
  const lk = rule("looks", n, bar);
  const early = [Math.round(n / 3), Math.round((2 * n) / 3)];
  const dead = early.every((j) => !((lk.need.get(j) ?? Infinity) <= j));
  // With the early looks dead, the plans agree only if 1.710 and 1.645 need the same count at n.
  const lookNote = !dead ? "" : lk.final === f.final ? L.same3 : tpl(L.last3, { k: lk.final });
  return { vals: { ...out, lookNote, peekzh: peek, peeken: peek, lo: pct(all.lo, 1), nmin: all.nmin }, reachable: Number.isFinite(f.final) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const plan = p.plan as Plan;
  const out: string[] = [];
  const COL: Record<Plan, string> = { once: R.sut, peek: R.fail, looks: R.s3 };
  const DASH: Record<Plan, string | undefined> = { once: undefined, peek: "5 3", looks: "1.5 2.5" };
  const lg = legend(4, 12, W - 8, (["once", "peek", "looks"] as Plan[]).map((k) => ({ kind: "line" as const, color: COL[k], label: L[k], width: k === plan ? 2.6 : 1.6, dash: DASH[k] })));
  out.push(lg.svg);
  const left = narrow ? 44 : 56, right = W - 22;
  const top = 12 + lg.height + 22, h = narrow ? 190 : 220;
  const x0 = Math.max(0.5, Math.round((p.bar - 0.25) * 20) / 20);
  const x = linear([x0, 1], [left, right]);
  const xt = [0.5, 0.6, 0.7, 0.8, 0.9, 1].filter((v) => v >= x0 - 1e-9);
  const y = linear([0, 1], [top + h, top]);
  out.push(text(4, top - 10, L.y, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: [0, 0.25, 0.5, 0.75, 1], format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: top + h, span: [top, top + h], ticks: xt, format: (v) => pct(v) }));
  const ps = Array.from({ length: 101 }, (_, i) => x0 + (i * (1 - x0)) / 100);
  const curves = new Map<Plan, Array<{ claim: number; used: number }>>();
  for (const k of ["once", "peek", "looks"] as Plan[]) curves.set(k, ps.map((q) => run(q, k, p.trials, p.bar)));
  out.push(el("line", { x1: x(p.bar), x2: x(p.bar), y1: top, y2: top + h, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  // At the left end of the axis the label goes right of the line, clear of the y ticks.
  const atLeft = x(p.bar) - left < 40;
  out.push(text(x(p.bar) + (atLeft ? 4 : -4), top + 12, L.bar, { "font-size": TYPE.small, "text-anchor": atLeft ? "start" : "end", class: "fig-t-muted fig-t-halo" }));
  for (const k of (["peek", "looks", "once"] as Plan[]).sort((a) => (a === plan ? 1 : -1))) {
    out.push(el("path", { d: linePath(ps.map((q, i) => [x(q), y(curves.get(k)![i].claim)])), fill: "none", stroke: COL[k], "stroke-width": k === plan ? 2.6 : 1.5, "stroke-dasharray": DASH[k], opacity: k === plan ? 1 : 0.8 }));
  }
  // Lower panel: expected trials of the chosen plan.
  const t2 = top + h + 56, h2 = narrow ? 90 : 100;
  const y2 = linear([0, p.trials], [t2 + h2, t2]);
  out.push(text(4, t2 - 10, L.y2, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(axis({ scale: y2, orient: "left", at: left, span: [left, right], count: 3, format: (v) => fixed(v, 0) }));
  out.push(axis({ scale: x, orient: "bottom", at: t2 + h2, span: [t2, t2 + h2], ticks: xt, format: (v) => pct(v), title: L.x }));
  out.push(el("line", { x1: x(p.bar), x2: x(p.bar), y1: t2, y2: t2 + h2, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "4 3" }));
  out.push(el("path", { d: linePath(ps.map((q, i) => [x(q), y2(curves.get(plan)![i].used)])), fill: "none", stroke: COL[plan], "stroke-width": 2.2, "stroke-dasharray": DASH[plan] }));
  const v = vars(p, lang);
  const ro = readoutNum(tpl(v.reachable ? L.read : L.none, v.vals), W, t2 + h2 + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  const v = vars(st.p, lang);
  return tpl(v.reachable ? labels[lang].describe : labels[lang].noneDescribe, v.vals);
}

export default defineFigure({
  name: "c15-sequential",
  title: { en: "One system against a threshold: looking along the way", zh: "一个系统对照门槛：中途查看结果" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    peek: (p) => ({ ...p, plan: "peek" }),
    looks: (p) => ({ ...p, plan: "looks", trials: 60 }),
    twenty: (p) => ({ ...p, trials: 20 }),
  },
});
