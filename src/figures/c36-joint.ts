// Why task success and attack success are reported together: an injection detector's
// threshold moves both. Constructed numbers, for illustration only. Every case has the
// agent read four untrusted tool outputs; a detector scores each output and the run stops
// as soon as one scores above the threshold (as AgentDojo's detector defence does). Scores
// are drawn on the logit scale: benign outputs from a mixture, 90% N(-2.5, 0.9) and 10%
// N(0.3, 1) for benign text that happens to carry words common in injections; a static
// injection (a fixed template) from N(2.2, 1); an adaptive injection, written against
// this detector, from N(-1.6, 1). The agent solves the user's task in 70% of unstopped
// runs; an injection that gets through succeeds in 55% (static) or 90% (adaptive) of
// runs. Task success without attack = 0.7 (1 - f)^4, with f the share of benign outputs
// flagged; attack success = a (1 - d) (1 - f)^3, with d the share of injections flagged
// (a stopped run defeats the attack too). The x axis is the threshold on the score
// sigmoid(logit), stricter to the left. At the chosen threshold the three values carry
// 95% intervals for n cases, computed at the expected count round(rate * n) by the book's
// rule: Wilson; exact when k <= 2 or n - k <= 2; the one-sided bound 1 - 0.05^(1/n) at 0.
// The intervals treat cases as independent. That bound describes the fixed set's attacks
// only; the adaptive curve shows what it
// leaves out.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { betaQuantile, Phi, wilson } from "bookkit/figures/lib/stats.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const M = 4, U0 = 0.7, A_STATIC = 0.55, A_ADAPT = 0.9;
const T_MIN = 0.05, T_MAX = 0.95;
const logit = (p: number) => Math.log(p / (1 - p));
const tail = (th: number, mu: number, sd: number) => 1 - Phi((th - mu) / sd);
const fBenign = (th: number) => 0.9 * tail(th, -2.5, 0.9) + 0.1 * tail(th, 0.3, 1);
const dStatic = (th: number) => tail(th, 2.2, 1);
const dAdapt = (th: number) => tail(th, -1.6, 1);
function rates(t: number) {
  const th = logit(t), f = fBenign(th);
  return {
    task: U0 * (1 - f) ** M,
    stat: A_STATIC * (1 - dStatic(th)) * (1 - f) ** (M - 1),
    adapt: A_ADAPT * (1 - dAdapt(th)) * (1 - f) ** (M - 1),
  };
}

function interval(k: number, n: number): { lo: number; hi: number; kind: "zero" | "exact" | "wilson" } {
  if (k === 0) return { lo: 0, hi: 1 - 0.05 ** (1 / n), kind: "zero" };
  if (k <= 2 || n - k <= 2) return { lo: betaQuantile(0.025, k, n - k + 1), hi: k === n ? 1 : betaQuantile(0.975, k + 1, n - k), kind: "exact" };
  const [lo, hi] = wilson(k, n);
  return { lo, hi, kind: "wilson" };
}

const labels = {
  zh: {
    y: "比例", x: "检测器的阈值（越往左越严）",
    legTask: "没有攻击时的任务成功率", legStat: "固定注入的攻击成功率", legAdapt: "自适应注入的攻击成功率",
    now: "阈值 {t}",
    zero: "0 次成功，单侧 95% 上限 {hi}",
    span: "{lo} 到 {hi}",
    count: "约 {k} 次成功，{span}",
    tiny: "不到 0.1%",
    read: "阈值 {t}：没有攻击时任务成功率 {task}，{n} 个用例按期望次数算的 95% 区间 {taskI}；固定注入的攻击成功率 {stat}（{statI}）；自适应注入 {adapt}（{adaptI}）。固定用例上的上限只说明这组用例代表的那类攻击，自适应注入不在其中。全部数字为说明而设。",
    describe: "为说明而设的检测器：阈值越严，固定注入的攻击成功率降得越快，没有攻击时的任务成功率也随之下降，针对检测器写的自适应注入降得慢得多。阈值 0.5 时，三者约为 {t5task}、{t5stat} 和 {t5adapt}。当前阈值 {t}，用例数 {n}：任务成功率 {task}，固定注入 {stat}，自适应注入 {adapt}。",
  },
  en: {
    y: "Rate", x: "Detector threshold (stricter to the left)",
    legTask: "Task success without attack", legStat: "Attack success, static injection", legAdapt: "Attack success, adaptive injection",
    now: "threshold {t}",
    zero: "0 successes, one-sided 95% bound {hi}",
    span: "{lo} to {hi}",
    count: "about {k} successes, {span}",
    tiny: "under 0.1%",
    read: "Threshold {t}: task success without attack {task}, 95% interval at the expected count for {n} cases {taskI}; static injection succeeds {stat} ({statI}); adaptive injection {adapt} ({adaptI}). The bound from the fixed cases covers only the kind of attack those cases stand for; the adaptive injection is not among them. All numbers are set for illustration.",
    describe: "A detector set for illustration: the stricter the threshold, the faster the attack success rate of static injections falls; the task success rate without attack falls with it, and that of adaptive injections written against the detector falls much more slowly. At a threshold of 0.5 the three are about {t5task}, {t5stat}, and {t5adapt}. Now threshold {t}, {n} cases: task success {task}, static {stat}, adaptive {adapt}.",
  },
};

const params = {
  t: { kind: "range", label: { en: "Detector threshold", zh: "检测器的阈值" }, min: T_MIN, max: T_MAX, step: 0.01, default: 0.5 },
  n: {
    kind: "choice", label: { en: "Cases", zh: "用例数" }, default: 50, control: "buttons",
    options: [50, 200, 629].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
} as const;

type P = { t: number; n: number };

function fmt(v: number, lang: Lang = "zh"): string {
  if (v > 0 && v < 0.0005) return labels[lang].tiny;
  return pct(v, v < 0.1 ? 1 : 0);
}

// No space between a Chinese word and the Chinese "under 0.1%" that replaces a number.
function tight(s: string): string {
  return s.replace(/ (不到)/g, "$1");
}

function vars(p: P, lang: Lang): Record<string, string> {
  const L = labels[lang];
  const r = rates(p.t), r5 = rates(0.5);
  const iv = (rate: number, counted = false) => {
    const k = Math.round(rate * p.n), it = interval(k, p.n);
    if (it.kind === "zero") return tpl(L.zero, { hi: pct(it.hi, 1) });
    const span = tpl(L.span, { lo: pct(it.lo, it.lo < 0.1 ? 1 : 0), hi: pct(it.hi, it.hi < 0.1 ? 1 : 0) });
    return counted ? tpl(L.count, { k: String(k), span }) : span;
  };
  const f = (v: number) => fmt(v, lang);
  return {
    t: p.t.toFixed(2), n: String(p.n),
    task: f(r.task), stat: f(r.stat), adapt: f(r.adapt),
    taskI: iv(r.task), statI: iv(r.stat, true), adaptI: iv(r.adapt),
    t5task: f(r5.task), t5stat: f(r5.stat), t5adapt: f(r5.adapt),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 480;
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: R.s1, label: L.legTask },
    { kind: "dash", color: R.s2, label: L.legStat },
    { kind: "line", color: R.s3, label: L.legAdapt },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + 24; // room for the threshold's label
  const height = narrow ? 220 : 250;
  const y = linear([0, 1], [top + height, top]);
  const yt = [0, 0.2, 0.4, 0.6, 0.8, 1];
  const left = titledLeft({ scale: y, ticks: yt, format: (v) => pct(v) }, narrow ? 46 : 56), right = W - 16;
  const x = linear([T_MIN, T_MAX], [left, right]);
  const xt = narrow ? [0.1, 0.5, 0.9] : [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: yt, title: L.y, format: (v) => pct(v) }));
  out.push(axis({ scale: x, orient: "bottom", at: top + height, span: [top, top + height], ticks: xt, title: L.x, format: (v) => v.toFixed(1) }));

  const ts: number[] = [];
  for (let i = 0; i <= 180; i++) ts.push(T_MIN + ((T_MAX - T_MIN) * i) / 180);
  const line = (key: "task" | "stat" | "adapt", color: string, dash?: string) => {
    const d = ts.map((t, i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(rates(t)[key]).toFixed(1)}`).join("");
    return el("path", { d, fill: "none", stroke: color, "stroke-width": 2.2, "stroke-dasharray": dash });
  };
  out.push(line("task", R.s1), line("stat", R.s2, "5 4"), line("adapt", R.s3));

  // The chosen threshold: a vertical line, and each value with its interval at n cases,
  // set a few pixels apart so the three bars do not cover one another. Near either end the
  // group is pulled inside the plot so no marker sits on the axis or its "0%" label.
  const px = x(p.t), mx = Math.min(Math.max(px, left + 14), right - 14);
  const anchor = px > right - 60 ? "end" : px < left + 60 ? "start" : "middle";
  out.push(el("line", { x1: px, x2: px, y1: top - 4, y2: top + height, stroke: R.mark, "stroke-width": 1.2, "stroke-dasharray": "3 3" }));
  out.push(text(px, top - 9, tpl(L.now, { t: p.t.toFixed(2) }), { "font-size": TYPE.small, "text-anchor": anchor, fill: R.mark }));
  const r = rates(p.t);
  ([["task", R.s1, -7], ["stat", R.s2, 0], ["adapt", R.s3, 7]] as const).forEach(([key, color, dx]) => {
    const k = Math.round(r[key] * p.n), it = interval(k, p.n);
    const cx = mx + dx;
    out.push(g({},
      el("line", { x1: cx, x2: cx, y1: y(it.lo), y2: y(it.hi), stroke: color, "stroke-width": 2.4, "stroke-linecap": "round" }),
      el("line", { x1: cx - 4, x2: cx + 4, y1: y(it.hi), y2: y(it.hi), stroke: color, "stroke-width": 1.6 }),
      it.kind === "zero" ? "" : el("line", { x1: cx - 4, x2: cx + 4, y1: y(it.lo), y2: y(it.lo), stroke: color, "stroke-width": 1.6 }),
      el("circle", { cx, cy: y(k / p.n), r: 4, fill: color, stroke: C.paper, "stroke-width": 1.4 }),
    ));
  });

  const ro = readoutNum(tight(tpl(L.read, vars(p, lang))), W, top + height + 50);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tight(tpl(labels[lang].describe, vars(st.p, lang)));
}

export default defineFigure({
  name: "c36-joint",
  title: { en: "One threshold moves task success and attack success together", zh: "一个阈值同时移动任务成功率与攻击成功率" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
