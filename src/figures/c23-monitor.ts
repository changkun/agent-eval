// Watching a judge's agreement with human annotations over half a year (simulated data, the
// book's own model, not the companion dataset). At week 0 a calibration sample of 200
// trials is labelled by people; it gives the baseline agreement. Every week after that,
// 20 trials drawn at random are labelled by people and compared with the judge. Trials
// succeed with probability 0.45; the judge's false positive rate is 8% and its
// false-negative rate 6% unless the scenario changes them:
//   no change  the rates stay where they are;
//   drift      from week 9 the false positive rate rises 2.5 points a week, to 25%
//              (the agent starts writing confident summaries of bookings it never made);
//   new judge  the judge model is retired after week 13; from week 14 a new model grades,
//              with a false positive rate of 12% and a false-negative rate of 4%. The 200
//              calibration trials are graded again by the new model (their human annotations
//              still hold) and give a new baseline; the old series ends there. Nothing
//              is routed to human review in this model; with routing, the new judge's
//              split votes on unlabelled trials would need people too (chapter 23).
// Two alarm rules:
//   one week   the week's 95% Wilson interval lies wholly below the baseline (the rule
//              as set; the drawn weekly intervals follow the book's interval rule and
//              are exact at 0 to 2 disagreements, so a drawn interval and the rule's can
//              differ in those weeks);
//   four weeks the last four weeks' 80 labels (within one judge series) against the 200
//              calibration labels: the 99% interval of the difference (Newcombe's hybrid
//              of two Wilson intervals) lies wholly below zero.
// The chart shows one simulated half-year (a chosen seed). The readout adds what 2,000
// simulated half-years give: how often a rule raises at least one alarm when nothing
// changed, and, under the drift, how often and how many weeks after the drift began it
// first raises one.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { quantile, rng, type Rng } from "./lib/sim.ts";
import { readoutNum, ruleInterval } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const WEEKS = 26, PER_WEEK = 20, CAL = 200, P_SUCCESS = 0.45;
const OLD = { fpr: 0.08, fnr: 0.06 }, NEW = { fpr: 0.12, fnr: 0.04 };
const DRIFT_START = 9, SWITCH = 14, WINDOW = 4;
const REPS = 2000;
const SCENARIOS = ["none", "drift", "switch"] as const;
const RULES = ["week", "pool"] as const;
type Scenario = (typeof SCENARIOS)[number];
type Rule = (typeof RULES)[number];

function rates(sc: Scenario, w: number) {
  if (sc === "drift" && w >= DRIFT_START) return { fpr: Math.min(0.25, OLD.fpr + 0.025 * (w - DRIFT_START + 1)), fnr: OLD.fnr };
  if (sc === "switch" && w >= SWITCH) return NEW;
  return OLD;
}
const agreeP = (r: { fpr: number; fnr: number }) => 1 - ((1 - P_SUCCESS) * r.fpr + P_SUCCESS * r.fnr);
function batch(r: Rng, n: number, e: { fpr: number; fnr: number }): number {
  let k = 0;
  for (let i = 0; i < n; i++) {
    const y = r() < P_SUCCESS;
    const wrong = y ? r() < e.fnr : r() < e.fpr;
    if (!wrong) k++;
  }
  return k;
}
function wilson(k: number, n: number, z: number): [number, number] {
  const p = k / n, d = 1 + z * z / n;
  const c = (p + z * z / (2 * n)) / d, h = (z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}
// Upper end of the interval of (window rate - baseline rate), Newcombe's hybrid method.
function diffHi(k1: number, n1: number, k2: number, n2: number, z: number): number {
  const p1 = k1 / n1, p2 = k2 / n2;
  const [, u1] = wilson(k1, n1, z), [l2] = wilson(k2, n2, z);
  return p1 - p2 + Math.sqrt((u1 - p1) ** 2 + (p2 - l2) ** 2);
}

interface Run { weeks: number[]; base: number[]; pooled: (null | { v: number; lo: number; hi: number })[]; alarm: number | null; newBase: number | null }
function simulate(r: Rng, sc: Scenario, rule: Rule): Run {
  let kb = batch(r, CAL, OLD);
  const calSeed = r(); // the new judge re-grades the same 200 trials: a fresh draw of its errors
  const weeks: number[] = [], base: number[] = [], pooled: Run["pooled"] = [];
  let alarm: number | null = null, newBase: number | null = null, start = 1;
  for (let w = 1; w <= WEEKS; w++) {
    if (sc === "switch" && w === SWITCH) {
      kb = batch(rng(Math.floor(calSeed * 1e9)), CAL, NEW);
      newBase = kb / CAL;
      start = w;
    }
    const k = batch(r, PER_WEEK, rates(sc, w));
    weeks.push(k);
    base.push(kb / CAL);
    if (w - start + 1 >= WINDOW) {
      const kk = weeks.slice(w - WINDOW).reduce((a, v) => a + v, 0), nn = WINDOW * PER_WEEK;
      const [lo, hi] = ruleInterval(kk, nn, 0.99);
      pooled.push({ v: kk / nn, lo, hi });
      if (rule === "pool" && alarm === null && diffHi(kk, nn, kb, CAL, 2.576) < 0) alarm = w;
    } else pooled.push(null);
    if (rule === "week" && alarm === null && wilson(k, PER_WEEK, 1.96)[1] < kb / CAL) alarm = w;
  }
  return { weeks, base, pooled, alarm, newBase };
}

interface Stats { falseAlarm: number; detected: number; early: number; delay: number; q1: number; q3: number }
const statCache = new Map<Rule, Stats>();
export function stats(rule: Rule): Stats {
  const hit = statCache.get(rule);
  if (hit) return hit;
  const r0 = rng(5100 + (rule === "pool" ? 1 : 0));
  let fa = 0;
  for (let i = 0; i < REPS; i++) if (simulate(r0, "none", rule).alarm !== null) fa++;
  const r1 = rng(5200 + (rule === "pool" ? 1 : 0));
  const delays: number[] = [];
  let early = 0;
  for (let i = 0; i < REPS; i++) {
    const a = simulate(r1, "drift", rule).alarm;
    if (a === null) continue;
    if (a < DRIFT_START) early++;
    else delays.push(a - DRIFT_START + 1);
  }
  const out = { falseAlarm: fa / REPS, detected: delays.length / REPS, early: early / REPS, delay: quantile(delays, 0.5), q1: quantile(delays, 0.25), q3: quantile(delays, 0.75) };
  statCache.set(rule, out);
  return out;
}

const SEEDS: Record<Scenario, number> = { none: 61, drift: 62, switch: 63 };
const runCache = new Map<string, Run>();
function shown(sc: Scenario, rule: Rule): Run {
  const key = `${sc}|${rule}`;
  const hit = runCache.get(key);
  if (hit) return hit;
  const out = simulate(rng(SEEDS[sc]), sc, rule);
  runCache.set(key, out);
  return out;
}

const labels = {
  zh: {
    none: "无变化", drift: "缓慢漂移", switch: "换评审模型", week: "单周", pool: "四周合并",
    sc: "情形", rule: "报警规则",
    y: "评审模型与人的一致率", x: "周（每周 20 个人工标注）",
    weekly: "每周的一致率与 95% 区间", pooledL: "最近四周合并与 99% 区间", baseL: "校准时的一致率（200 个标注）", trueL: "真实一致率（模拟中已知）",
    alarm: "报警", newJudge: "换模型，重新校准",
    read: "一次模拟的半年（{sc}，{rule}）：{alarmText}在 2,000 次模拟的半年里，没有任何变化时，这条规则至少误报一次的比例是 {fa}；假阳性率从第 9 周起每周升 2.5 个百分点时，{det} 的半年在漂移开始后报警，中位数是开始后第 {delay} 周（四分位 {q1} 到 {q3}），另有 {early} 在漂移开始前就误报。{extra}",
    alarmAt: "第 {w} 周第一次报警。", noAlarm: "半年里没有报警。",
    switchNote: "第 14 周换模型：用新模型重评那 200 个已标注的校准试验，旧的人工标注照用，得到新的基准 {nb}，此后的周数与新基准比较。这个模拟里没有交人工复核；交人工复核时，新模型的两次不一致里有许多没人看过，还要人复核。{restart}",
    restart: "新序列从头累计，满四周才做第一次合并检查。",
    describe: "模拟数据。评审模型与人工标注的一致率，按周画出，每周 20 个标注；{sc}，报警规则为{rule}。{alarmText}2,000 次模拟中，没有变化时至少误报一次的比例为 {fa}；漂移时报警的中位数在开始后第 {delay} 周。",
  },
  en: {
    none: "no change", drift: "slow drift", switch: "new judge model", week: "one week", pool: "four weeks pooled",
    sc: "Scenario", rule: "Alarm rule",
    y: "agreement of judge and people", x: "week (20 human annotations a week)",
    weekly: "weekly agreement and 95% interval", pooledL: "last four weeks pooled, 99% interval", baseL: "agreement at calibration (200 labels)", trueL: "true agreement (known in the simulation)",
    alarm: "alarm", newJudge: "new model, recalibrated",
    read: "One simulated half-year ({sc}, {rule}): {alarmText}Over 2,000 simulated half-years, with nothing changed, this rule raises at least one false alarm in {fa} of them; with the false positive rate rising 2.5 points a week from week 9, it raises an alarm after the drift begins in {det} of them, at a median of week {delay} of the drift (quartiles {q1} to {q3}), and a false one before the drift in {early}. {extra}",
    alarmAt: "first alarm in week {w}. ", noAlarm: "no alarm in the half-year. ",
    switchNote: "In week 14 the model changes: the new model grades the 200 annotated calibration trials again, their human annotations still hold, and this gives a new baseline of {nb}, against which the following weeks are compared. Nothing is routed to human review in this simulation; with routing, many of the new model's split votes fall on trials nobody has reviewed, and they need people. {restart}",
    restart: "The new series counts afresh: the first pooled check comes after four weeks.",
    describe: "Simulated data. Agreement of a judge with human annotations by week, 20 labels a week; {sc}, alarm rule: {rule}. {alarmText}Over 2,000 simulations, with nothing changed, at least one false alarm occurs in {fa}; under the drift the median alarm comes in week {delay} of the drift.",
  },
};

const params = {
  sc: {
    kind: "choice", label: { en: labels.en.sc, zh: labels.zh.sc },
    options: SCENARIOS.map((v) => ({ value: v, label: { en: labels.en[v], zh: labels.zh[v] } })), default: "drift", control: "buttons",
  },
  rule: {
    kind: "choice", label: { en: labels.en.rule, zh: labels.zh.rule },
    options: RULES.map((v) => ({ value: v, label: { en: labels.en[v], zh: labels.zh[v] } })), default: "pool", control: "buttons",
  },
} as const;

type P = { sc: Scenario; rule: Rule };

function vars(p: P, lang: Lang) {
  const L = labels[lang], run = shown(p.sc, p.rule), s = stats(p.rule);
  const p0 = (v: number) => pct(v, 0);
  return {
    sc: L[p.sc], rule: L[p.rule],
    alarmText: run.alarm !== null ? tpl(L.alarmAt, { w: run.alarm }) : L.noAlarm,
    fa: p0(s.falseAlarm), det: p0(s.detected), early: p0(s.early), delay: s.delay, q1: s.q1, q3: s.q3,
    extra: p.sc === "switch" && run.newBase !== null ? tpl(L.switchNote, { nb: pct(run.newBase, 1), restart: p.rule === "pool" ? L.restart : "" }).trim() : "",
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 480;
  const run = shown(st.p.sc, st.p.rule);
  const out: string[] = [];
  const pool = st.p.rule === "pool";
  const items = [
    { kind: "dot" as const, color: R.human, label: L.weekly },
    ...(pool ? [{ kind: "line" as const, color: R.sut, label: L.pooledL, width: 2.2 }] : []),
    { kind: "dash" as const, color: C.ink2, label: L.baseL },
    { kind: "line" as const, color: C.ink3, label: L.trueL, width: 1.2 },
  ];
  const lg = legend(8, 14, W - 16, items);
  out.push(lg.svg);
  const top = 14 + lg.height + 14, H = narrow ? 220 : 250;
  const y = linear([0.5, 1], [top + H, top]);
  const yticks = [0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const left = titledLeft({ scale: y, ticks: yticks, format: (v) => pct(v) }, narrow ? 50 : 56), right = W - 12;
  const x = linear([0.5, WEEKS + 0.5], [left + 4, right - 4]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], ticks: yticks, format: (v) => pct(v), title: L.y }));
  const xt = narrow ? [1, 5, 9, 13, 17, 21, 25] : Array.from({ length: WEEKS }, (_, i) => i + 1).filter((w) => w % 2 === 1);
  out.push(axis({ scale: x, orient: "bottom", at: top + H, ticks: xt, format: (v) => String(v), title: L.x, grid: false }));
  // True agreement, as a step line per judge series.
  const series = st.p.sc === "switch" ? [[1, SWITCH - 1], [SWITCH, WEEKS]] : [[1, WEEKS]];
  for (const [a, b] of series) {
    const pts: [number, number][] = [];
    for (let w = a; w <= b; w++) { const v = agreeP(rates(st.p.sc, w)); pts.push([x(w - 0.5), y(v)], [x(w + 0.5), y(v)]); }
    out.push(el("path", { d: linePath(pts), fill: "none", stroke: C.ink3, "stroke-width": 1.2 }));
    const bv = run.base[a - 1];
    out.push(el("line", { x1: x(a - 0.5), x2: x(b + 0.5), y1: y(bv), y2: y(bv), stroke: C.ink2, "stroke-width": 1.5, "stroke-dasharray": "6 4" }));
  }
  if (st.p.sc === "switch") {
    const xs = x(SWITCH - 0.5);
    out.push(el("line", { x1: xs, x2: xs, y1: top, y2: top + H, stroke: R.grader, "stroke-width": 1.4 }));
    const lw = (lang === "zh" ? 12 : 6.6) * L.newJudge.length + 6;
    out.push(el("rect", { x: xs + 2, y: top + H - 22, width: lw, height: 17, rx: 3, fill: C.paper, opacity: 0.92 }));
    out.push(text(xs + 5, top + H - 9, L.newJudge, { "font-size": TYPE.small, fill: R.grader }));
  }
  // Pooled four weeks with its 99% band (only under the four-week rule, which uses it).
  const segs: [number, number][][] = [];
  let cur: [number, number][] = [];
  const band: string[] = [];
  if (pool) run.pooled.forEach((pv, i) => {
    const w = i + 1;
    if (!pv || (st.p.sc === "switch" && w === SWITCH)) { if (cur.length) segs.push(cur); cur = []; }
    if (!pv) return;
    cur.push([x(w), y(pv.v)]);
    band.push(el("line", { x1: x(w), x2: x(w), y1: y(pv.lo), y2: y(pv.hi), stroke: R.sut, "stroke-width": 7, opacity: 0.16, "stroke-linecap": "round" }));
  });
  if (cur.length) segs.push(cur);
  out.push(...band);
  for (const s of segs) out.push(el("path", { d: linePath(s), fill: "none", stroke: R.sut, "stroke-width": 2.2 }));
  // Weekly points with 95% intervals by the book's rule (exact at 0 to 2 disagreements).
  run.weeks.forEach((k, i) => {
    const w = i + 1, [lo, hi] = ruleInterval(k, PER_WEEK), cx = x(w);
    out.push(el("line", { x1: cx, x2: cx, y1: y(Math.max(0.5, lo)), y2: y(hi), stroke: R.human, "stroke-width": 1.2, opacity: pool ? 0.5 : 0.9 }));
    out.push(el("circle", { cx, cy: y(Math.max(0.5, k / PER_WEEK)), r: 3, fill: R.human, opacity: pool ? 0.7 : 1 }));
  });
  if (run.alarm !== null) {
    const xa = x(run.alarm);
    // The label sits in the gap above the plot, where no weekly interval reaches.
    out.push(el("line", { x1: xa, x2: xa, y1: top - 2, y2: top + H, stroke: R.fail, "stroke-width": 1.6, "stroke-dasharray": "3 3" }));
    const lw = lang === "zh" ? 26 : 32;
    const tx = xa + lw + 6 > right ? xa - 4 : xa + 4;
    out.push(text(tx, top - 3, L.alarm, { "font-size": TYPE.small, "text-anchor": tx < xa ? "end" : "start", fill: R.fail, class: "fig-t-strong" }));
  }
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W - 16, top + H + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c23-monitor",
  title: { en: "Watching a judge's agreement with people over time", zh: "评审模型与人的一致率随时间的监控" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    none: (p) => ({ ...p, sc: "none" }),
    week: (p) => ({ ...p, rule: "week" }),
    switch: (p) => ({ ...p, sc: "switch" }),
  },
});
