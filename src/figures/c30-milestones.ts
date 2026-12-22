// Milestones in a task with no completion condition: the operations project's simulated
// companion data, 20 scenarios × 3 seeds of one simulated year for each system. The
// upper panel draws every trial's daily funds (daily.csv). A checkpoint on day d asks a
// question anyone can compute from the funds: did the business earn money over the last
// 30 days, funds on day d above funds on day d − 30 (day 30 compares with the start)?
// A trial that went bankrupt before day d fails it; a trial cut short by an
// infrastructure error before day d has no answer from then on and is left out.
// The lower panel gives, for each checkpoint, the share of trials that pass, computed as
// chapter 5's estimand asks: the share within each scenario first, then the mean over the
// scenarios. The interval follows chapter 14's rule with the scenario as the unit (chapter
// 15): the mean taken as a proportion of the 20 scenarios, Wilson, or the exact interval
// when passes or failures converted to scenarios number 0 to 2, as milestones.py prints
// it in its first interval column. When every scenario passes, the lower end is that of the
// two-sided 95% exact interval for 20 out of 20, 0.025^(1/20) = 83% (the one-sided 95%
// bound would be 0.05^(1/20) = 86.1%; the panel draws two-sided intervals throughout). The
// t interval over the 20 scenario shares is narrower; the chapter gives it as what a
// narrower interval would say.
// A trial is drawn in the failure color if it failed at least one checkpoint; the readout
// counts such failures, and later passes, among the trials that ran the whole year or went
// bankrupt (the valid trials).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutNum, ruleInterval } from "./lib/intervals.ts";

const DAYS = 365, START = 1000, WINDOW = 30;
const CHECKS = [30, 90, 180, 270, 365];
type Sys = "M1-H1" | "M2-H1" | "M3-H1" | "M2-H1+";

interface Trial { task: string; seed: number; funds: number[]; infra: boolean; pass: Array<boolean | null> }
interface Share { mean: number; lo: number; hi: number; scenarios: number }
interface Result { trials: Trial[]; shares: Share[]; failed: number; recovered: number; maxFunds: number }

function passAt(funds: number[], infra: boolean, d: number): boolean | null {
  if (funds.length < d) return infra ? null : false;
  const before = d === WINDOW ? START : funds[d - WINDOW - 1];
  return funds[d - 1] > before;
}

const cache = new Map<Sys, Result>();
function compute(system: Sys): Result {
  const hit = cache.get(system);
  if (hit) return hit;
  const ds = dataset("operations");
  const series = new Map<string, number[]>();
  for (const r of ds.daily?.rows ?? []) {
    if (r.system !== system) continue;
    const k = `${r.task}/${r.trial}`;
    const l = series.get(k);
    if (l) l.push(r.funds); else series.set(k, [r.funds]);
  }
  const trials: Trial[] = [];
  for (const r of ds.trials.rows) {
    if (r.system !== system) continue;
    const funds = series.get(`${r.task}/${r.trial}`) ?? [];
    const infra = Boolean(r.infra_error);
    trials.push({ task: r.task, seed: Number(r.trial), funds, infra, pass: CHECKS.map((d) => passAt(funds, infra, d)) });
  }
  const tasks = [...new Set(trials.map((t) => t.task))];
  const shares = CHECKS.map((_, j) => {
    const per: number[] = [];
    for (const task of tasks) {
      const known = trials.filter((t) => t.task === task && t.pass[j] !== null);
      if (known.length) per.push(known.filter((t) => t.pass[j]).length / known.length);
    }
    const G = per.length, m = per.reduce((s, v) => s + v, 0) / G;
    const [lo, hi] = ruleInterval(m * G, G);
    return { mean: m, lo, hi, scenarios: G };
  });
  let failed = 0, recovered = 0;
  for (const t of trials) {
    if (t.infra) continue;
    const i = t.pass.indexOf(false);
    if (i < 0) continue;
    failed++;
    if (t.pass.slice(i + 1).some((v) => v === true)) recovered++;
  }
  const maxFunds = Math.max(...trials.flatMap((t) => t.funds));
  const out = { trials, shares, failed, recovered, maxFunds };
  cache.set(system, out);
  return out;
}

const labels = {
  zh: {
    x: "模拟日", yFunds: "资金", yShare: "通过的比例",
    ok: "每个检查点都通过", bad: "至少一个检查点没通过", cut: "被基础设施错误中断", check: "检查点",
    checkLabel: "第 {d} 天",
    read: "{sys}（模拟数据）：检查点问的是过去 30 天是否赚了钱。通过的比例在第 30 天是 {p0}，第 90 天 {p1}，第 180 天 {p2}，第 365 天 {p4}（95% 区间 {lo4} 到 {hi4}，样本量取 20 个情景）。只跑 90 天的评估会报告 {p1}。{n} 次有效试验中，{failed} 次在某个检查点没有通过，其中 {rec} 次在之后的检查点又通过了。",
    describe: "长期经营项目的模拟数据，{sys}：过去 30 天赚了钱的试验，在第 30 天占 {p0}，第 365 天占 {p4}。",
  },
  en: {
    x: "Simulated day", yFunds: "Funds", yShare: "Share passed",
    ok: "passed every checkpoint", bad: "failed at least one checkpoint", cut: "cut short by an infrastructure error", check: "checkpoint",
    checkLabel: "day {d}",
    read: "{sys} (simulated data): each checkpoint asks whether the business earned money over the last 30 days. The share passed is {p0} on day 30, {p1} on day 90, {p2} on day 180, and {p4} on day 365 (95% interval {lo4} to {hi4}, with the 20 scenarios as the sample size). An evaluation of only 90 days would report {p1}. Of {n} valid trials, {failed} failed some checkpoint, and {rec} of these passed a later one again.",
    describe: "Long-running business project, simulated data, {sys}: trials that earned money over the last 30 days are {p0} on day 30 and {p4} on day 365.",
  },
};

const params = {
  system: {
    kind: "choice", label: { en: "System", zh: "被测系统" }, default: "M3-H1", control: "buttons",
    options: [
      { value: "M1-H1", label: { en: "M1-H1", zh: "M1-H1" } },
      { value: "M2-H1", label: { en: "M2-H1", zh: "M2-H1" } },
      { value: "M3-H1", label: { en: "M3-H1", zh: "M3-H1" } },
      { value: "M2-H1+", label: { en: "M2-H1+", zh: "M2-H1+" } },
    ],
  },
} as const;

type P = { system: Sys };

function vars(p: P) {
  const r = compute(p.system), s = r.shares;
  const f = (v: number) => pct(v);
  return {
    sys: p.system, p0: f(s[0].mean), p1: f(s[1].mean), p2: f(s[2].mean), p4: f(s[4].mean),
    lo4: f(s[4].lo), hi4: f(s[4].hi), n: r.trials.filter((t) => !t.infra).length, failed: r.failed, rec: r.recovered,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p, narrow = W < 480;
  const r = compute(p.system);
  const out: string[] = [];
  const lg = legend(8, 14, W - 16, [
    { kind: "line", color: C.ink3, label: L.ok, width: 1.2 },
    { kind: "line", color: R.fail, label: L.bad, width: 1.4 },
    { kind: "ring", color: C.ink2, label: L.cut },
    { kind: "dash", color: C.ink2, label: L.check, width: 1 },
  ]);
  out.push(lg.svg);

  // Upper panel: daily funds.
  const yMax = Math.ceil(r.maxFunds / 1000) * 1000;
  const t1 = 14 + lg.height + 22, H1 = narrow ? 200 : 230;
  const fmt = (v: number) => Math.round(v).toLocaleString("en-US");
  const y1 = linear([0, yMax], [t1 + H1, t1]);
  const left = titledLeft({ scale: y1, count: 4, format: fmt }, narrow ? 44 : 56), right = W - 14;
  const x = linear([0, DAYS], [left, right]);
  out.push(axis({ scale: y1, orient: "left", at: left, span: [left, right], title: L.yFunds, count: 4, format: fmt }));
  out.push(axis({ scale: x, orient: "bottom", at: t1 + H1, span: [t1, t1 + H1], ticks: CHECKS.concat([0]), format: (v) => String(v) }));
  for (const d of CHECKS) out.push(el("line", { x1: x(d), x2: x(d), y1: t1 - 6, y2: t1 + H1, stroke: C.ink2, "stroke-width": 1, "stroke-dasharray": "4 3" }));
  // Passing trials first, failing ones on top.
  const order = [...r.trials].sort((a, b) => Number(a.pass.includes(false)) - Number(b.pass.includes(false)));
  const lines = order.map((t) => {
    const bad = t.pass.includes(false);
    const pts: Array<[number, number]> = [[x(0), y1(START)]];
    t.funds.forEach((v, i) => { if ((i + 1) % 3 === 0 || i === t.funds.length - 1) pts.push([x(i + 1), y1(v)]); });
    const line = el("path", { d: linePath(pts), fill: "none", stroke: bad ? R.fail : C.ink3, "stroke-width": bad ? 1.3 : 1, opacity: bad ? 0.8 : 0.45 });
    const end = t.infra ? el("circle", { cx: pts[pts.length - 1][0], cy: pts[pts.length - 1][1], r: 3, fill: C.paper, stroke: C.ink2, "stroke-width": 1.4 }) : "";
    return line + end;
  });
  out.push(g({}, ...lines));

  // Lower panel: share passing at each checkpoint, on the same day axis.
  const t2 = t1 + H1 + 40, H2 = narrow ? 120 : 140;
  const y2 = linear([0, 1], [t2 + H2, t2]);
  // No gridlines here: each mark carries its share as a label, which a gridline would cross.
  out.push(axis({ scale: y2, orient: "left", at: left, span: [left, right], title: L.yShare, count: 4, format: (v) => pct(v), grid: false }));
  out.push(axis({ scale: x, orient: "bottom", at: t2 + H2, span: [t2, t2 + H2], title: L.x, ticks: CHECKS.concat([0]), format: (v) => String(v) }));
  r.shares.forEach((s, j) => {
    const cx = x(CHECKS[j]);
    out.push(el("line", { x1: cx, x2: cx, y1: y2(s.hi), y2: y2(s.lo), stroke: R.sut, "stroke-width": 2.4, "stroke-linecap": "round" }));
    out.push(el("circle", { cx, cy: y2(s.mean), r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
    // The share beside its mark, on the side away from the right edge. Where the next
    // mark sits close by at about the same height (checkpoints are tight on a phone),
    // the share goes below the interval's lower end, right of the checkpoint's gridline. Digits are wider than the average
    // letter, so the width allows 0.65 em a character.
    const label = pct(s.mean), last = j === CHECKS.length - 1;
    const wLabel = label.length * TYPE.small * 0.65;
    const next = r.shares[j + 1];
    // The last share stands left of its mark, in the same gap as this one's.
    const taken = next !== undefined && j + 1 === CHECKS.length - 1 ? 8 + pct(next.mean).length * TYPE.small * 0.65 : 5;
    const crowded = !last && next !== undefined && cx + 8 + wLabel + 6 > x(CHECKS[j + 1]) - taken && Math.abs(y2(next.mean) - y2(s.mean)) < 16;
    if (crowded) {
      out.push(text(cx + 6, y2(s.lo) + 13, label, { "font-size": TYPE.small, "text-anchor": "start", class: "fig-t-num fig-t-halo" }));
    } else {
      out.push(text(last ? cx - 8 : cx + 8, y2(s.mean) + 4, label, { "font-size": TYPE.small, "text-anchor": last ? "end" : "start", class: "fig-t-num fig-t-halo" }));
    }
  });

  const ro = readoutNum(tpl(L.read, vars(p)), W, t2 + H2 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p));
}

export default defineFigure({
  name: "c30-milestones",
  title: { en: "Checkpoints in a simulated year of business", zh: "模拟经营一年里的检查点" },
  labels,
  params,
  snapshots: {
    m1: (p) => ({ ...p, system: "M1-H1" }),
    m2: (p) => ({ ...p, system: "M2-H1" }),
    m2plus: (p) => ({ ...p, system: "M2-H1+" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
