// Success rate against the token budget, on the book's simulated companion data, for the
// coding and the travel project. Each curve truncates one run at every cap B
// (lib/budget.ts): a trial succeeds under B when it had succeeded by the time it had
// used B tokens. The chosen model's two harnesses carry 95% t intervals over tasks; the
// other four systems are thin lines. The lower panel is the paired difference between
// the two harnesses, per task and then over tasks, with its 95% interval; the dashed
// line marks where the observed difference changes sign, searched over every budget at
// which a trial of either system succeeds. The intervals hold budget by budget, so the
// mark is an estimate, not a tested crossing point. The rightmost budget is the run's
// own limits (120 steps and 30 minutes for coding), not an unlimited agent.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { log, linear } from "bookkit/figures/lib/scale.ts";
import { bandPath, el, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { SYSTEMS, diffAt, rateAt, readoutFit, signChanges, type BudgetProject } from "./lib/budget.ts";
import { axisGrid, textBox } from "./lib/charts.ts";

const X0 = 2e4, X1 = 1e7, REF = 2e5;
const XS = Array.from({ length: 121 }, (_, i) => X0 * Math.pow(X1 / X0, i / 120));
const TICKS = [3e4, 1e5, 3e5, 1e6, 3e6, 1e7];

const labels = {
  zh: {
    y: "成功率", yd: "差（百分点）", x: "token 预算（对数刻度）",
    h1: "{m}-H1 与 95% 区间", h2: "{m}-H2 与 95% 区间", other: "其他四个系统", diff: "{m}-H1 减 {m}-H2",
    cross: "差改变符号", tick: "{v} 万",
    read: "{name}（模拟数据，{n} 个任务）：{a} 与 {b} 用同一个模型、两个 harness。预算 20 万 token 时，{a} 减 {b} 为 {d1} 个百分点（95% 区间 {l1} 到 {h1}）；预算放到这次运行自己的上限时为 {d2}（{l2} 到 {h2}）。{cross}{verdict}",
    crossAt: "观察到的差在约 {c} 万 token 处改变符号，这个位置是估计。", noCross: "观察到的差在各个预算上同号。",
    rev: "两端的区间都不含 0 而方向相反：只在 20 万 token 下比较，会得出与放开预算相反的结论。",
    noRev: "两端的区间不是都不含 0，这一对的排序是否随预算翻转，{n} 个任务还分不清。",
    noFlip: "差的大小随预算变化：在哪一档比较，决定了能不能分清这两个 harness。",
    same: "两端的区间都不含 0，方向相同：两端都是 {lead} 更高，只是差的大小随预算变化。",
    describe: "{name}的模拟数据中，{a} 减 {b} 的成功率差在 20 万 token 时为 {d1} 个百分点，放开预算后为 {d2}。{cross}",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目",
  },
  en: {
    y: "Success rate", yd: "Difference (points)", x: "Token budget (log scale)",
    h1: "{m}-H1 with 95% interval", h2: "{m}-H2 with 95% interval", other: "The other four systems", diff: "{m}-H1 minus {m}-H2",
    cross: "sign changes", tick: "{v}",
    read: "In the {name} (simulated data, {n} tasks), {a} and {b} share a model and differ in the harness. At a budget of 200k tokens, {a} minus {b} is {d1} points (95% interval {l1} to {h1}); at the run's own limits it is {d2} ({l2} to {h2}). {cross}{verdict}",
    crossAt: "The observed difference changes sign near {c} tokens, an estimate. ", noCross: "The observed difference keeps its sign at every budget. ",
    rev: "Both intervals exclude 0 with opposite signs: a comparison at 200k tokens alone reverses the one with the budget opened up.",
    noRev: "Not both intervals exclude 0; whether this pair's order flips with the budget is not settled on {n} tasks.",
    noFlip: "Its size changes with the budget: the budget chosen decides whether the two harnesses can be told apart.",
    same: "Both intervals exclude 0 with the same sign: {lead} is ahead at both ends, by an amount that changes with the budget.",
    describe: "On the {name}'s simulated data, the success-rate difference {a} minus {b} is {d1} points at 200k tokens and {d2} with the budget opened up. {cross}",
    name_coding: "coding project", name_travel: "travel booking project",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel booking", zh: "旅行预订与客服" } },
    ],
  },
  model: {
    kind: "choice", label: { en: "Model, two harnesses", zh: "模型（两个 harness）" }, default: "M1", control: "buttons",
    options: [
      { value: "M1", label: { en: "M1", zh: "M1" } },
      { value: "M2", label: { en: "M2", zh: "M2" } },
      { value: "M3", label: { en: "M3", zh: "M3" } },
    ],
  },
} as const;

type P = { project: BudgetProject; model: string };

function tickText(v: number, lang: Lang): string {
  if (lang === "zh") return tpl(labels.zh.tick, { v: String(Math.round(v / 1e4)) });
  return v >= 1e6 ? `${v / 1e6}M` : `${v / 1e3}k`;
}
const pts = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`;

function vars(p: P, lang: Lang) {
  const L = labels[lang], a = `${p.model}-H1`, b = `${p.model}-H2`;
  const d1 = diffAt(p.project, a, b, REF), d2 = diffAt(p.project, a, b, Infinity);
  const ch = signChanges(p.project, a, b);
  const c = ch.length ? (lang === "zh" ? String(Math.round(ch[0] / 1e4)) : `${Math.round(ch[0] / 1e3)}k`) : "";
  const excl = (d: { lo: number; hi: number }) => d.lo > 0 || d.hi < 0;
  const both = excl(d1) && excl(d2), rev = both && Math.sign(d1.mean) !== Math.sign(d2.mean);
  return {
    name: L[`name_${p.project}`], n: d1.n, a, b,
    d1: pts(d1.mean), l1: pts(d1.lo), h1: pts(d1.hi), d2: pts(d2.mean), l2: pts(d2.lo), h2: pts(d2.hi),
    cross: ch.length ? tpl(L.crossAt, { c }) : L.noCross,
    verdict: tpl(rev ? L.rev : both ? L.same : ch.length ? L.noRev : L.noFlip, { n: d1.n, lead: d2.mean > 0 ? a : b }),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const a = `${p.model}-H1`, b = `${p.model}-H2`;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: tpl(L.h1, { m: p.model }), width: 2.4 },
    { kind: "line", color: R.s2, label: tpl(L.h2, { m: p.model }), width: 2.4, dash: "6 3" },
    { kind: "line", color: C.ink3, label: L.other, width: 1.2, opacity: 0.7 },
  ]);
  out.push(lg.svg);

  // Upper panel: success rate against the budget.
  const t1 = 14 + lg.height + 14, H1 = narrow ? 170 : 210;
  const yR = linear([0, 0.8], [t1 + H1, t1]);
  const pctF = (v: number) => `${Math.round(v * 100)}%`;
  const left = titledLeft({ scale: yR, count: 4, format: pctF }, narrow ? 40 : 52);
  const right = W - 24;
  const x = log([X0, X1], [left, right]);
  out.push(axis({ scale: yR, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: pctF }));
  out.push(axis({ scale: x, orient: "bottom", at: t1 + H1, span: [t1, t1 + H1], ticks: TICKS, format: (v) => tickText(v, lang) }));
  for (const s of SYSTEMS) {
    if (s === a || s === b) continue;
    out.push(el("path", { d: linePath(XS.map((v) => [x(v), yR(rateAt(p.project, s, v).mean)])), fill: "none", stroke: C.ink3, "stroke-width": 1.2, opacity: 0.7 }));
  }
  const pair: Array<[string, string, string | undefined]> = [[b, R.s2, "6 3"], [a, R.sut, undefined]];
  for (const [s, color] of pair) {
    const e = XS.map((v) => rateAt(p.project, s, v));
    out.push(el("path", { d: bandPath(XS.map((v, i) => [x(v), yR(e[i].hi)]), XS.map((v, i) => [x(v), yR(e[i].lo)])), fill: color === R.sut ? R.sutBand : color, opacity: color === R.sut ? 1 : 0.16, stroke: "none" }));
  }
  for (const [s, color, dash] of pair) {
    out.push(el("path", { d: linePath(XS.map((v) => [x(v), yR(rateAt(p.project, s, v).mean)])), fill: "none", stroke: color, "stroke-width": 2.4, "stroke-dasharray": dash }));
  }

  // Lower panel: the paired difference with its interval.
  const t2 = t1 + H1 + 40, H2 = narrow ? 130 : 150;
  const yD = linear([-0.4, 0.4], [t2 + H2, t2]);
  const ptsF = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(Math.round(v * 100))}`;
  // The gridlines stop short of the panel's two labels (placed below).
  const ch = signChanges(p.project, a, b);
  const diffLabel = tpl(L.diff, { m: p.model });
  const labelBoxes = [textBox(right - 4, t2 + 12, diffLabel, TYPE.small, "end")];
  for (const c of ch.slice(0, 1)) { const cx = x(c); labelBoxes.push(textBox(cx + (cx > right - 90 ? -5 : 5), t2 + H2 - 8, L.cross, TYPE.small, cx > right - 90 ? "end" : "start")); }
  out.push(axis({ scale: yD, orient: "left", at: left, span: [left, right], grid: false, title: narrow ? undefined : L.yd, count: 4, format: ptsF }));
  out.push(...axisGrid(yD, "left", [left, right], { count: 4 }, labelBoxes));
  out.push(axis({ scale: x, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], grid: false, title: L.x, ticks: TICKS, format: (v) => tickText(v, lang) }));
  out.push(...axisGrid(x, "bottom", [t2, t2 + H2], { ticks: TICKS }, labelBoxes));
  if (narrow) out.push(text(left + 4, t2 - 6, L.yd, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(el("line", { x1: left, x2: right, y1: yD(0), y2: yD(0), stroke: C.ink2, "stroke-width": 1 }));
  const d = XS.map((v) => diffAt(p.project, a, b, v));
  const cl = (v: number) => Math.max(-0.4, Math.min(0.4, v));
  out.push(el("path", { d: bandPath(XS.map((v, i) => [x(v), yD(cl(d[i].hi))]), XS.map((v, i) => [x(v), yD(cl(d[i].lo))])), fill: R.sutBand, stroke: "none" }));
  out.push(el("path", { d: linePath(XS.map((v, i) => [x(v), yD(cl(d[i].mean))])), fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  out.push(text(right - 4, t2 + 12, diffLabel, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-halo fig-t-muted" }));
  for (const c of ch.slice(0, 1)) {
    const cx = x(c);
    // Two segments, one per panel, so the mark leaves the upper panel's tick labels clear.
    for (const [y1, y2] of [[t1, t1 + H1], [t2, t2 + H2]]) out.push(el("line", { x1: cx, x2: cx, y1, y2, stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
    out.push(text(cx + (cx > right - 90 ? -5 : 5), t2 + H2 - 8, L.cross, { "font-size": TYPE.small, "text-anchor": cx > right - 90 ? "end" : "start", class: "fig-t-halo", fill: R.mark }));
  }

  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, t2 + H2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c09-curves",
  title: { en: "Success rate against the token budget", zh: "成功率随 token 预算的变化" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
