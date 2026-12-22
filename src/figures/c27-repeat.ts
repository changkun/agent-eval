// The same request, handled five times: per domain of the travel project (simulated
// companion data, U1 simulated user, main design), each task's five trials as a column
// of cells, filled for a success, sorted so the successes sit on top; columns sorted by
// the number of successes. On the right, the domain's mean pass^k for the chosen k with
// a 95% interval on the task count, and a ring at pass^1. Above 0 and below 100% the
// interval is chapter 14's rule interval, the one metrics.py passk prints: Wilson, or the
// exact interval when the mean times the task count leaves at most 2 successes or
// failures (a fraction of a count below k = 5, a whole count at k = 5). At an estimate of
// 0 the figure draws instead the one-sided 95% upper bound 1 - 0.05^(1/n), as its caption
// states, where metrics.py would print the two-sided exact interval; chapter 14's table
// allows either for no events. An estimate of 100% would get 0.05^(1/n) the same way; no
// domain of the companion data reaches it. On a phone the row label carries the
// domain's pass^k, which the wide layout prints at the right. pass^k per task is C(c, k) / C(n, k); trials with an infrastructure error
// are left out and only tasks with five valid trials are kept, as in chapter 13's
// figure, so every k uses the same tasks. Underlined columns: tasks with no plan that
// meets every constraint, where the right outcome is to say so. The readout counts the
// tasks whose five trials disagree: one customer's request handled one way, the next
// customer's the other. The systems are simulated.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, labelWidth, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { ruleInterval } from "./lib/intervals.ts";
import { matrix } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutFit } from "./lib/budget.ts";

const DOMS = ["oneway", "roundtrip", "hotel", "bundle", "refund", "change"] as const;
type Dom = (typeof DOMS)[number];
const SYSTEMS = ["M1-H1", "M2-H1", "M2-H1+", "M3-H1"] as const;
type Sys = (typeof SYSTEMS)[number];
const K = 5;

const labels = {
  zh: {
    oneway: "单程", roundtrip: "往返", hotel: "酒店", bundle: "组合", refund: "退票", change: "改签",
    ok: "成功的一次试验", fail: "失败的一次试验", none: "没有可行方案的任务",
    pk: "pass^k 与 95% 区间", p1: "pass^1",
    x: "pass^k 与 pass^1",
    read: "{sys}，随书模拟数据（U1 模拟用户，{n} 个任务各 5 次有效试验）：单次成功率 {p1}，k = {k} 时 pass^k 为 {pk}。{mixed} 个任务（{mixs}）5 次里有成有败，同样的请求有的用户办成了、有的没有；{all} 个每次都成，{zero} 个每次都败，每次都败也算“一致”，pass^k 不奖励它。两类售后任务的 pass^{k} 为 {after}，四类预订任务为 {book}。",
    describe: "随书模拟数据中旅行项目的 {sys}：单次成功率 {p1}，pass^5 为 {pk5}；{mixs} 的任务 5 次试验有成有败。",
  },
  en: {
    oneway: "One-way", roundtrip: "Round trip", hotel: "Hotel", bundle: "Bundle", refund: "Ticket refund", change: "Rebooking",
    ok: "a successful trial", fail: "a failed trial", none: "task with no feasible plan",
    pk: "pass^k and 95% interval", p1: "pass^1",
    x: "pass^k and pass^1",
    read: "{sys}, companion simulated data (U1 simulated user, {n} tasks with five valid trials each): per-trial success rate {p1}; at k = {k}, pass^k is {pk}. {mixed} tasks ({mixs}) have mixed results in their five trials: the same request is settled for some users and not for others; {all} always succeed and {zero} always fail, which is \"consistent\" too but earns nothing in pass^k. pass^{k} is {after} for the two kinds of after-sales tasks and {book} for the four kinds of booking tasks.",
    describe: "Travel project, {sys}, companion simulated data: per-trial success rate {p1}, pass^5 {pk5}; {mixs} of the tasks have mixed results in their five trials.",
  },
};

const params = {
  system: {
    kind: "choice", label: { en: "System", zh: "被测系统" }, default: "M2-H1+", control: "buttons",
    options: SYSTEMS.map((s) => ({ value: s, label: { en: s, zh: s } })),
  },
  k: { kind: "range", label: { en: "Trials k", zh: "试验次数 k" }, min: 1, max: K, default: 3, step: 1 },
} as const;
type P = { system: Sys; k: number };

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

interface Task { id: string; c: number; solvable: boolean }
const memo = new Map<Sys, Record<Dom, Task[]>>();
function cells(sys: Sys): Record<Dom, Task[]> {
  const hit = memo.get(sys);
  if (hit) return hit;
  const d = dataset("travel");
  const meta = new Map((d.tasks.rows as Record<string, unknown>[]).map((t) => [t.task as string, t]));
  const acc = new Map<string, { c: number; n: number }>();
  for (const r of d.trials.rows as Record<string, unknown>[]) {
    if (r.system !== sys || r.user !== "U1" || r.infra_error) continue;
    const t = r.task as string, x = acc.get(t) ?? { c: 0, n: 0 };
    x.c += Number(r.success);
    x.n += 1;
    acc.set(t, x);
  }
  const out = Object.fromEntries(DOMS.map((dm) => [dm, [] as Task[]])) as Record<Dom, Task[]>;
  for (const [id, x] of acc) {
    if (x.n < K) continue;
    const m = meta.get(id)!;
    out[m.domain as Dom].push({ id, c: x.c, solvable: Number(m.solvable) === 1 });
  }
  for (const dm of DOMS) out[dm].sort((a, b) => b.c - a.c || a.id.localeCompare(b.id));
  memo.set(sys, out);
  return out;
}

function passk(ts: Task[], k: number): { est: number; lo: number; hi: number } {
  const xs = ts.map((t) => comb(t.c, k) / comb(K, k));
  const n = xs.length, est = xs.reduce((s, v) => s + v, 0) / n;
  if (est <= 0) return { est: 0, lo: 0, hi: 1 - Math.pow(0.05, 1 / n) };
  if (est >= 1) return { est: 1, lo: Math.pow(0.05, 1 / n), hi: 1 };
  // est·n is a whole count at k = K and a fraction below it; the rule takes either.
  const [lo, hi] = ruleInterval(est * n, n);
  return { est, lo, hi };
}

const RING = 5.6;
type Key = { kind: "full" | "hollow" | "under" | "pk" | "ring"; label: string };
// The trial cells are squares, so the legend draws squares; bookkit's legend has dots only.
function keys(x0: number, y0: number, w: number, items: Key[]): { svg: string; height: number } {
  const parts: string[] = [], rowH = 18;
  let cx = x0, cy = y0;
  for (const it of items) {
    const tw = labelWidth(it.label) + 30;
    if (cx + tw > x0 + w && cx > x0) { cx = x0; cy += rowH; }
    const sq = { x: cx + 4, y: cy - 6, width: 10, height: 10, rx: 2 };
    parts.push(
      it.kind === "full" ? el("rect", { ...sq, fill: R.sut })
      : it.kind === "hollow" ? el("rect", { ...sq, x: sq.x + 0.6, y: sq.y + 0.6, width: 8.8, height: 8.8, fill: "none", stroke: C.ink3, "stroke-width": 1 })
      : it.kind === "under" ? el("line", { x1: cx + 3, x2: cx + 15, y1: cy + 3, y2: cy + 3, stroke: R.warn, "stroke-width": 2 })
      : it.kind === "pk" ? g({},
        el("line", { x1: cx, x2: cx + 18, y1: cy - 1, y2: cy - 1, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round" }),
        el("circle", { cx: cx + 9, cy: cy - 1, r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }))
      : el("circle", { cx: cx + 9, cy: cy - 1, r: RING, fill: C.paper, stroke: C.ink2, "stroke-width": 1.5 }),
      text(cx + 24, cy + 3, it.label, { "font-size": TYPE.small, class: "fig-t-muted" }),
    );
    cx += tw;
  }
  return { svg: g({}, ...parts), height: cy - y0 + rowH };
}

function vars(p: P, lang: Lang) {
  const by = cells(p.system), all = DOMS.flatMap((d) => by[d]);
  const mixed = all.filter((t) => t.c > 0 && t.c < K).length;
  const after = [...by.refund, ...by.change], book = [...by.oneway, ...by.roundtrip, ...by.hotel, ...by.bundle];
  return {
    sys: p.system, n: all.length, k: p.k,
    p1: pct(passk(all, 1).est, 1), pk: pct(passk(all, p.k).est, 1), pk5: pct(passk(all, K).est, 1),
    mixed, mixs: pct(mixed / all.length), all: all.filter((t) => t.c === K).length, zero: all.filter((t) => t.c === 0).length,
    after: pct(passk(after, p.k).est, 1), book: pct(passk(book, p.k).est, 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const by = cells(p.system);
  const lg = keys(10, 14, W - 20, [
    { kind: "full", label: L.ok }, { kind: "hollow", label: L.fail }, { kind: "under", label: L.none },
    { kind: "pk", label: L.pk }, { kind: "ring", label: L.p1 },
  ]);
  const top = 14 + lg.height + 10;
  const cell = narrow ? 9 : 11, gap = 2, step = cell + gap, maxCols = Math.max(...DOMS.map((d) => by[d].length));
  const names = Math.max(...DOMS.map((d) => labelWidth(L[d]))) * (TYPE.body / 12) * 1.05; // the widest row name, in bold
  const mx = narrow ? 14 : Math.max(84, Math.ceil(names) + 16), mw = maxCols * step - gap;
  const ax0 = mx + mw + (narrow ? 20 : 28), ax1 = W - (narrow ? 16 : 56);
  const x = linear([0, 1], [ax0, ax1]);
  const rowH = K * step + (narrow ? 26 : 16);
  const out: string[] = [lg.svg];
  DOMS.forEach((dm, i) => {
    const y0 = top + i * rowH, ts = by[dm];
    const my = y0 + (narrow ? 18 : 6);
    if (i > 0) out.push(el("line", { x1: 4, x2: W - 4, y1: y0 - 3, y2: y0 - 3, stroke: C.rule, "stroke-width": 1, "stroke-dasharray": "2 3" }));
    const e = passk(ts, p.k), e1 = passk(ts, 1), cy = my + (K * step) / 2;
    if (narrow) out.push(text(mx, y0 + 10, `${L[dm]} · pass^${p.k} ${pct(e.est)}`, { "font-size": TYPE.small, class: "fig-t-strong" }));
    else out.push(text(mx - 12, my + (K * step) / 2 + 4, L[dm], { "font-size": TYPE.body, class: "fig-t-strong", "text-anchor": "end" }));
    const m = matrix({ x: mx, y: my, w: mw, rows: K, cols: ts.length, cell, gap, value: (r, c) => (r < ts[c].c ? 1 : 0) });
    out.push(m.svg);
    ts.forEach((t, c) => {
      if (!t.solvable) out.push(el("line", { x1: mx + c * step, x2: mx + c * step + cell, y1: my + K * step + 1, y2: my + K * step + 1, stroke: R.warn, "stroke-width": 2 }));
    });
    const x1 = x(e.lo), x2 = x(e.hi);
    out.push(el("line", { x1, x2, y1: cy, y2: cy, stroke: R.sut, "stroke-width": 2.2, "stroke-linecap": "round" }));
    out.push(el("line", { x1, x2: x1, y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("line", { x1: x2, x2, y1: cy - 5, y2: cy + 5, stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: x(e1.est), cy, r: RING, fill: C.paper, stroke: C.ink2, "stroke-width": 1.5 }));
    out.push(el("circle", { cx: x(e.est), cy, r: 4.6, fill: R.sut, stroke: C.paper, "stroke-width": 1.5 }));
    if (!narrow) out.push(text(ax1 + 10, cy + 4, pct(e.est), { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
  });
  const bottom = top + DOMS.length * rowH;
  out.push(axis({ scale: x, orient: "bottom", at: bottom, span: [bottom, bottom], title: L.x, count: narrow ? 3 : 5, format: (v) => pct(v) }));
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, bottom + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c27-repeat",
  title: { en: "The same request, handled five times", zh: "同一个请求处理五次" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    k5: (p) => ({ ...p, k: 5 }),
    weak: (p) => ({ ...p, system: "M1-H1", k: 5 }),
  },
});
