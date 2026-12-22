// pass^k and pass@k on the book's simulated companion data, as code/stats/metrics.py
// computes them (the passk mode): main design only, trials with an infrastructure error
// left out, and only tasks with five valid trials, so every k uses the same tasks. On a
// task with n trials and c successes, pass^k is estimated by C(c, k) / C(n, k) and pass@k
// by 1 − C(n − c, k) / C(n, k), the unbiased estimators of the τ-bench paper; the curve
// is their mean over tasks with a 95% interval on the task count (the mean taken as the
// proportion, the number of tasks as n) by chapter 14's rule: Wilson, or the exact interval
// when the mean times the task count leaves 0 to 2 successes or failures, as the script
// prints it (marked * there). The
// dashed lines raise the overall per-trial rate p to the k-th power, which assumes every
// task has the same rate. One system per project: the strongest of the coding project,
// the improved travel agent, the improved robot policy. The systems are simulated.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { frameAxes, curve, band, legend } from "bookkit/figures/lib/plot.ts";
import { frame } from "./lib/frame.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { readoutFit } from "./lib/budget.ts";
import { ruleInterval } from "./lib/intervals.ts";

type Proj = "coding" | "travel" | "robot";
const SYSTEM: Record<Proj, string> = { coding: "M1-H1", travel: "M2-H1+", robot: "P3+" };
const K = 5;

const labels = {
  zh: {
    x: "试验次数 k", y: "概率",
    hat: "pass^k 与 95% 区间", at: "pass@k 与 95% 区间", nhat: "pᵏ", nat: "1 − (1 − p)ᵏ",
    read: "{name}，{sys}（模拟数据，{n} 个任务，每个任务 5 次有效试验）：单次成功率 {p}。k = 5 时，逐任务估计的 pass^5 为 {h}（95% 区间 {hl} 到 {hh}），用 p⁵ 推算为 {nh}；pass@5 为 {a}（{al} 到 {ah}），推算为 {na}。",
    describe: "{name}的模拟数据中，{sys} 的单次成功率为 {p}；逐任务估计的 pass^5 为 {h}，p⁵ 只有 {nh}；pass@5 为 {a}，1 − (1 − p)⁵ 为 {na}。",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目", name_robot: "机器人项目",
  },
  en: {
    x: "Number of trials k", y: "Probability",
    hat: "pass^k with 95% interval", at: "pass@k with 95% interval", nhat: "pᵏ", nat: "1 − (1 − p)ᵏ",
    read: "{name}, {sys} (simulated data, {n} tasks with 5 valid trials each): the per-trial success rate is {p}. At k = 5, pass^5 estimated per task is {h} (95% interval {hl} to {hh}), and p⁵ would give {nh}; pass@5 is {a} ({al} to {ah}), and 1 − (1 − p)⁵ would give {na}.",
    describe: "In the simulated data of the {name}, the per-trial success rate of {sys} is {p}; pass^5 estimated per task is {h}, while p⁵ is only {nh}; pass@5 is {a}, while 1 − (1 − p)⁵ is {na}.",
    name_coding: "Coding and operations project", name_travel: "Travel booking and customer service project", name_robot: "Robot project",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding and operations", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel booking and customer service", zh: "旅行预订与客服" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { project: Proj };

function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

interface Est { mean: number; lo: number; hi: number }
function taskRule(xs: number[]): Est {
  const n = xs.length, mean = xs.reduce((s, v) => s + v, 0) / n;
  const [lo, hi] = ruleInterval(mean * n, n);
  return { mean, lo, hi };
}

interface Result { n: number; p: number; hat: Est[]; at: Est[] }
const memo = new Map<Proj, Result>();
function compute(project: Proj): Result {
  const hit = memo.get(project);
  if (hit) return hit;
  const sys = SYSTEM[project];
  const cells = new Map<string, { c: number; n: number }>();
  for (const r of dataset(project).trials.rows as Record<string, unknown>[]) {
    if (r.system !== sys || r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    if (project === "robot" && r.physics !== "nominal") continue;
    const t = r.task as string, cell = cells.get(t) ?? { c: 0, n: 0 };
    cell.c += Number(r.success);
    cell.n += 1;
    cells.set(t, cell);
  }
  const keep = [...cells.values()].filter((x) => x.n >= K);
  const p = keep.reduce((s, x) => s + x.c / x.n, 0) / keep.length;
  const hat: Est[] = [], at: Est[] = [];
  for (let k = 1; k <= K; k++) {
    hat.push(taskRule(keep.map((x) => comb(x.c, k) / comb(x.n, k))));
    at.push(taskRule(keep.map((x) => 1 - comb(x.n - x.c, k) / comb(x.n, k))));
  }
  const out = { n: keep.length, p, hat, at };
  memo.set(project, out);
  return out;
}

function vars(p: P, lang: Lang) {
  const r = compute(p.project), h = r.hat[K - 1], a = r.at[K - 1];
  return {
    name: labels[lang][`name_${p.project}`], sys: SYSTEM[p.project], n: r.n, p: pct(r.p, 1),
    h: pct(h.mean, 1), hl: pct(h.lo, 1), hh: pct(h.hi, 1), nh: pct(Math.pow(r.p, K), 1),
    a: pct(a.mean, 1), al: pct(a.lo, 1), ah: pct(a.hi, 1), na: pct(1 - Math.pow(1 - r.p, K), 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const r = compute(p.project);
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.hat, width: 2.4 },
    { kind: "dash", color: R.sut, label: L.nhat },
    { kind: "line", color: R.s2, label: L.at, width: 2.4 },
    { kind: "dash", color: R.s2, label: L.nat },
  ]);
  const top = 14 + lg.height + 6;
  const f = frame({ w: W, top, height: narrow ? 200 : 240, xDomain: [1, K], yDomain: [0, 1], xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v), xFormat: (v) => String(Math.round(v)) });
  const ks = Array.from({ length: K }, (_, i) => i + 1);
  const out = [lg.svg, frameAxes(f, { xTitle: L.x, yTitle: L.y, yFormat: (v) => pct(v), xFormat: (v) => String(Math.round(v)) })];
  out.push(band(f, ks, r.hat.map((e) => e.lo), r.hat.map((e) => e.hi), R.sutBand));
  out.push(el("path", {
    d: `M${ks.map((k, i) => `${f.x(k)},${f.y(r.at[i].hi)}`).join("L")}L${ks.slice().reverse().map((k) => `${f.x(k)},${f.y(r.at[k - 1].lo)}`).join("L")}Z`,
    fill: R.s2, opacity: 0.16, stroke: "none",
  }));
  out.push(curve(f, ks, ks.map((k) => Math.pow(r.p, k)), { stroke: R.sut, "stroke-dasharray": "5 4", "stroke-width": 1.6 }));
  out.push(curve(f, ks, ks.map((k) => 1 - Math.pow(1 - r.p, k)), { stroke: R.s2, "stroke-dasharray": "5 4", "stroke-width": 1.6 }));
  out.push(curve(f, ks, r.hat.map((e) => e.mean), { stroke: R.sut, "stroke-width": 2.4 }));
  out.push(curve(f, ks, r.at.map((e) => e.mean), { stroke: R.s2, "stroke-width": 2.4 }));
  for (const k of ks) {
    out.push(el("circle", { cx: f.x(k), cy: f.y(r.hat[k - 1].mean), r: 3.8, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));
    out.push(el("circle", { cx: f.x(k), cy: f.y(r.at[k - 1].mean), r: 3.8, fill: R.s2, stroke: C.paper, "stroke-width": 1.4 }));
  }
  out.push(text(f.left + 8, f.top + 12, SYSTEM[p.project], { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, f.bottom + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c13-passk",
  title: { en: "pass^k and pass@k in the companion simulated data", zh: "随书模拟数据中的 pass^k 与 pass@k" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    travel: (p) => ({ ...p, project: "travel" }),
    robot: (p) => ({ ...p, project: "robot" }),
  },
});
