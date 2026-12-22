// What the clustered standard error is worth when there are few groups. A constructed
// population in the spirit of the coding project: 60 tasks split evenly into G groups,
// each task's chance of success on the logit scale the sum of a group effect (sd 1.2)
// and a task effect (sd 1.3) around a mean near 64%, five trials per task. Each of 2000
// simulated evaluations draws new groups, tasks and trials and computes the standard
// error of the success rate twice: tasks treated as independent, and clustered by group
// (G / (G - 1) factor). The histograms show each standard error divided by the true one
// (the spread of the estimates over the simulations); 1 is right. The readout gives how
// often each 95% interval covered the population's success rate (t on n - 1 and on
// G - 1 degrees of freedom), and the true design effect. With 60 groups every task is
// its own group and the two coincide.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { memo } from "bookkit/figures/lib/random.ts";
import { normal, quantile, rng } from "./lib/sim.ts";
import { clusterSE, tQuantile } from "./lib/twolevel.ts";
import { R } from "./lib/roles.ts";

const N_TASKS = 60, K = 5, SIMS = 2000, SD_G = 1.2, SD_T = 1.3, MU = 0.85;

const labels = {
  zh: {
    x: "估计的标准误 ÷ 真实的标准误", iid: "按任务独立", cl: "按组聚类", truth: "估得正好",
    read: "{G} 组、每组 {m} 个任务：{deffs}按任务独立的标准误，中位数{only}真值的 {mi}，95% 区间盖住总体成功率的比例是 {ci}；聚类标准误的中位数是真值的 {mc}，但十次里有一次低于 {qc}，用自由度 {df} 的 t 分布，覆盖率 {cc}。构造的例子，{sims} 次模拟。",
    describe: "{G} 组：{deffd}；按任务独立的覆盖率 {ci}，聚类的覆盖率 {cc}，聚类标准误十次里有一次低于真值的 {qc}。",
  },
  en: {
    x: "Estimated standard error ÷ true standard error", iid: "tasks independent", cl: "clustered by group", truth: "exactly right",
    read: "{G} groups of {m} tasks: {deffs}The standard error with tasks as independent has a median of {only}{mi} of the true value, and its 95% interval covers the population success rate {ci} of the time; the cluster-robust one has a median of {mc} of the true value but falls below {qc} one time in ten, and with the t distribution on {df} degrees of freedom its coverage is {cc}. Constructed example, {sims} simulations.",
    describe: "{G} groups: {deffd}; independent coverage {ci}, clustered coverage {cc}; the cluster-robust standard error falls below {qc} of the true value one time in ten.",
  },
};

const params = {
  groups: {
    kind: "choice", label: { en: "Groups", zh: "组数" }, default: 12, control: "buttons",
    options: [6, 12, 20, 30, 60].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
} as const;

type P = { groups: number };

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

// The population's success rate: E[sigmoid(MU + N(0, SD_G^2 + SD_T^2))], by a fine grid.
const POP = (() => {
  const s = Math.sqrt(SD_G * SD_G + SD_T * SD_T);
  let num = 0, den = 0;
  for (let z = -8; z <= 8; z += 0.001) { const w = Math.exp(-z * z / 2); num += w * sigmoid(MU + s * z); den += w; }
  return num / den;
})();

const simulate = memo((G: number) => {
  const r = rng(1504 + G), z = normal(r);
  const m = N_TASKS / G;
  const cl = Array.from({ length: N_TASKS }, (_, i) => String(Math.floor(i / m)));
  const est: number[] = [], seI: number[] = [], seC: number[] = [];
  for (let s = 0; s < SIMS; s++) {
    const ge = Array.from({ length: G }, () => SD_G * z());
    const means: number[] = [];
    for (let i = 0; i < N_TASKS; i++) {
      const p = sigmoid(MU + ge[Math.floor(i / m)] + SD_T * z());
      let x = 0;
      for (let k = 0; k < K; k++) if (r() < p) x++;
      means.push(x / K);
    }
    const c = clusterSE(means, cl);
    est.push(means.reduce((a, b) => a + b, 0) / N_TASKS);
    seI.push(c.iid); seC.push(c.cl);
  }
  const mu = est.reduce((a, b) => a + b, 0) / SIMS;
  const sd = Math.sqrt(est.reduce((a, b) => a + (b - mu) ** 2, 0) / (SIMS - 1));
  const ti = tQuantile(0.975, N_TASKS - 1), tc = tQuantile(0.975, G - 1);
  let covI = 0, covC = 0;
  for (let s = 0; s < SIMS; s++) {
    if (Math.abs(est[s] - POP) <= ti * seI[s]) covI++;
    if (Math.abs(est[s] - POP) <= tc * seC[s]) covC++;
  }
  const rI = seI.map((v) => v / sd), rC = seC.map((v) => v / sd);
  return { sd, rI, rC, covI: covI / SIMS, covC: covC / SIMS, deff: (sd / quantile(seI, 0.5)) ** 2 };
});

function vars(p: P, lang: Lang = "zh") {
  const G = Number(p.groups);
  const s = simulate(G);
  const zh = lang === "zh";
  // One task per group: the design effect is 1 by construction, whatever the simulation gives.
  const one = N_TASKS / G === 1;
  const deffs = one ? (zh ? "每组只有一个任务，设计效应按定义是 1。" : "with one task per group the design effect is 1 by construction. ")
    : (zh ? `真实的设计效应约 ${fixed(s.deff, 2)}。` : `the true design effect is about ${fixed(s.deff, 2)}. `);
  const deffd = one ? (zh ? "设计效应为 1" : "design effect 1") : (zh ? `真实设计效应约 ${fixed(s.deff, 2)}` : `true design effect about ${fixed(s.deff, 2)}`);
  const only = quantile(s.rI, 0.5) < 0.95 ? (zh ? "只有" : "only ") : (zh ? "是" : "");
  return {
    G, m: N_TASKS / G, deffs, deffd, only, sims: SIMS, df: G - 1,
    mi: pct(quantile(s.rI, 0.5)), mc: pct(quantile(s.rC, 0.5)), qc: pct(quantile(s.rC, 0.1)),
    ci: pct(s.covI, 1), cc: pct(s.covC, 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const narrow = W < 480;
  const G = Number(st.p.groups);
  const s = simulate(G);
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "band", color: C.ink3, label: L.iid, opacity: 0.6 },
    { kind: "band", color: R.sut, label: L.cl },
    { kind: "dash", color: R.mark, label: L.truth },
  ]);
  out.push(lg.svg);
  const left = narrow ? 14 : 24, right = W - 14;
  const x = linear([0, 2], [left, right]);
  const bins = 40, bw = 2 / bins;
  const hist = (rs: number[]) => {
    const h = new Array(bins).fill(0);
    for (const v of rs) h[Math.min(bins - 1, Math.max(0, Math.floor(v / bw)))]++;
    return h.map((c) => c / rs.length);
  };
  const hi = hist(s.rI), hc = hist(s.rC);
  const yMax = Math.max(...hi, ...hc, 0.08);
  const panels: Array<[string, number[], string, number]> = [[L.iid, hi, C.ink3, 0.6], [L.cl, hc, R.sut, 0.85]];
  let top = 12 + lg.height + 10;
  const ph = narrow ? 90 : 100;
  for (const [name, h, color, op] of panels) {
    out.push(text(left, top + 10, name, { "font-size": TYPE.small, class: "fig-t-muted" }));
    const y = linear([0, yMax], [top + 16 + ph, top + 16]);
    h.forEach((v, i) => {
      if (v <= 0) return;
      out.push(el("rect", { x: x(i * bw) + 0.5, y: y(v), width: Math.max(0.5, x(bw) - x(0) - 1), height: top + 16 + ph - y(v), fill: color, opacity: op }));
    });
    out.push(el("line", { x1: x(1), x2: x(1), y1: top + 12, y2: top + 16 + ph, stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
    out.push(el("line", { x1: left, x2: right, y1: top + 16 + ph, y2: top + 16 + ph, stroke: C.rule }));
    top += ph + 30;
  }
  out.push(axis({ scale: x, orient: "bottom", at: top - 14, ticks: [0, 0.5, 1, 1.5, 2], format: (v) => fixed(v, 1), title: L.x }));
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W, top + 40);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c15-groups",
  title: { en: "Cluster-robust standard errors with few groups", zh: "组少时的聚类标准误" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    six: (p) => ({ ...p, groups: 6 }),
    thirty: (p) => ({ ...p, groups: 30 }),
  },
});
