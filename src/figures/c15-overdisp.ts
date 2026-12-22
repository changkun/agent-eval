// Success counts are more spread out than a binomial says, in the companion data. For
// the first system of a project, the tasks that ran all five trials are counted by how
// many of the five succeeded (bars). Two models predict those counts: a binomial, every
// task with the same chance of success (hollow markers), and a beta-binomial, each task
// with its own chance drawn from a beta distribution fitted by maximum likelihood
// (filled markers). The whiskers are the 95% range of each count when data sets of the
// same size are drawn from the fitted model. The binomial expects most tasks in the
// middle; the data pile up at 0 and 5, as the beta-binomial does. The readout gives the
// fitted correlation of two trials of a task, the variance ratio 1 + (k - 1) rho, and
// what each model says about all five trials succeeding (pass^5).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { memo } from "bookkit/figures/lib/random.ts";
import { beta as betaDraw, quantile, rng } from "./lib/sim.ts";
import { anova, betaBinomialPmf, binomialPmf, fitBetaBinomial, taskTrials, type Binary } from "./lib/twolevel.ts";
import { R } from "./lib/roles.ts";

const SYSTEM: Record<Binary, string> = { coding: "M1-H1", travel: "M1-H1", robot: "P1" };
const K = 5, DRAWS = 1000;

const labels = {
  zh: {
    x: "5 次试验里成功的次数", y: "任务数",
    obs: "实际", bin: "二项模型", bb: "Beta-二项模型", wh: "竖线：模型下 95% 的范围",
    read: "{name}被测系统 {sys}，做满 5 次的 {n} 个任务：5 次全成功的 {o5} 个，二项模型预计 {b5}，Beta-二项模型预计 {bb5}；全失败的 {o0} 个，两个模型预计 {b0} 与 {bb0}。Beta-二项模型估出同一任务两次试验的相关 {rho}（方差分析给出 {rhoA}），成功次数的方差是二项分布的约 {vr} 倍。5 次全成功的比例（pass^5），实际 {p5}，二项模型说 {pb}，Beta-二项模型说 {pbb}。模拟数据。",
    describe: "{name}，{sys}：5 次全成功的任务实际 {o5} 个，二项模型预计 {b5}，Beta-二项模型 {bb5}；相关 {rho}，方差约是二项分布的 {vr} 倍。模拟数据。",
  },
  en: {
    x: "Successes in 5 trials", y: "Tasks",
    obs: "observed", bin: "binomial model", bb: "beta-binomial model", wh: "whiskers: 95% range under the model",
    read: "{name}, system {sys}, the {n} tasks that ran all five trials: {o5} succeeded five times out of five, where the binomial model expects {b5} and the beta-binomial model {bb5}; {o0} never succeeded, where the two models expect {b0} and {bb0}. The beta-binomial model puts the correlation of two trials of a task at {rho} (analysis of variance: {rhoA}), and the variance of the number of successes is about {vr} times that of the binomial distribution. The proportion of tasks that succeed all five times (pass^5) is {p5}; the binomial model says {pb}, the beta-binomial model {pbb}. Simulated data.",
    describe: "{name}, {sys}: tasks with five successes {o5}, expected {b5} by the binomial model and {bb5} by the beta-binomial model; correlation {rho}, variance about {vr} times that of the binomial distribution. Simulated data.",
  },
};

const NAMES: Record<Binary, { zh: string; en: string }> = {
  coding: { zh: "编码与运维项目", en: "Coding and operations project" },
  travel: { zh: "旅行预订项目", en: "Travel booking project" },
  robot: { zh: "机器人项目", en: "Robot project" },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { project: string };

const compute = memo((project: Binary) => {
  const tt = taskTrials(project, SYSTEM[project]);
  const x = tt.map((t) => t.y.reduce((a, b) => a + b, 0)), m = tt.map((t) => t.y.length);
  const fit = fitBetaBinomial(x, m);
  const pBin = x.reduce((a, b) => a + b, 0) / m.reduce((a, b) => a + b, 0);
  const full = x.filter((_, i) => m[i] === K);
  const n = full.length;
  const obs = Array.from({ length: K + 1 }, (_, c) => full.filter((v) => v === c).length);
  const eBin = binomialPmf(K, pBin).map((v) => v * n), eBB = betaBinomialPmf(K, fit.a, fit.b).map((v) => v * n);
  // Predictive ranges: data sets of n tasks drawn from each fitted model.
  const r = rng(1505);
  const cBin: number[][] = Array.from({ length: K + 1 }, () => []), cBB: number[][] = Array.from({ length: K + 1 }, () => []);
  for (let d = 0; d < DRAWS; d++) {
    const hb = new Array(K + 1).fill(0), hbb = new Array(K + 1).fill(0);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < K; k++) if (r() < pBin) s++;
      hb[s]++;
      const p = betaDraw(r, fit.a, fit.b);
      s = 0;
      for (let k = 0; k < K; k++) if (r() < p) s++;
      hbb[s]++;
    }
    for (let c = 0; c <= K; c++) { cBin[c].push(hb[c]); cBB[c].push(hbb[c]); }
  }
  const range = (cs: number[][]) => cs.map((v) => [quantile(v, 0.025), quantile(v, 0.975)] as [number, number]);
  // pass^5 under the beta model: E[p^5] = prod (a + j) / (a + b + j).
  let pass = 1;
  for (let j = 0; j < K; j++) pass *= (fit.a + j) / (fit.a + fit.b + j);
  return { n, obs, eBin, eBB, rBin: range(cBin), rBB: range(cBB), fit, pBin, pass, rhoA: anova(tt.map((t) => t.y)).rho };
});

function vars(p: P, lang: Lang) {
  const proj = p.project as Binary;
  const c = compute(proj);
  return {
    name: NAMES[proj][lang], sys: SYSTEM[proj], n: c.n,
    o5: c.obs[K], b5: fixed(c.eBin[K], 1), bb5: fixed(c.eBB[K], 1),
    o0: c.obs[0], b0: fixed(c.eBin[0], 1), bb0: fixed(c.eBB[0], 1),
    rho: fixed(c.fit.rho, 2), rhoA: fixed(c.rhoA, 2), vr: fixed(1 + (K - 1) * c.fit.rho, 1),
    p5: pct(c.obs[K] / c.n), pb: pct(c.pBin ** K), pbb: pct(c.pass),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const narrow = W < 480;
  const c = compute(st.p.project as Binary);
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "band", color: C.rule, label: L.obs },
    { kind: "ring", color: R.s2, label: L.bin },
    { kind: "dot", color: R.sut, label: L.bb },
  ]);
  out.push(lg.svg);
  const top = 12 + lg.height + 22, h = narrow ? 200 : 240;
  const yMax = Math.max(...c.obs, ...c.rBin.map((v) => v[1]), ...c.rBB.map((v) => v[1])) * 1.08;
  const y = linear([0, yMax], [top + h, top]);
  const left = titledLeft({ scale: y, count: 4, format: (v: number) => fixed(v, 0) }, narrow ? 40 : 52), right = W - 10;
  const band = (right - left) / (K + 1);
  const cx = (k: number) => left + band * (k + 0.5);
  out.push(el("text", { x: 4, y: top - 8, "font-size": 11, class: "fig-t-muted" }, L.wh));
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], count: 4, format: (v) => fixed(v, 0), title: L.y }));
  const xs = linear([-0.5, K + 0.5], [left, right]);
  out.push(axis({ scale: xs, orient: "bottom", at: top + h, ticks: [0, 1, 2, 3, 4, 5], format: (v) => String(v), title: L.x, grid: false }));
  for (let k = 0; k <= K; k++) {
    const bw = band * 0.62;
    out.push(el("rect", { x: cx(k) - bw / 2, y: y(c.obs[k]), width: bw, height: top + h - y(c.obs[k]), fill: C.rule }));
    const off = band * 0.15;
    const [b0, b1] = c.rBin[k], [d0, d1] = c.rBB[k];
    out.push(el("line", { x1: cx(k) - off, x2: cx(k) - off, y1: y(b0), y2: y(b1), stroke: R.s2, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: cx(k) - off, cy: y(c.eBin[k]), r: 4.2, fill: C.paper, stroke: R.s2, "stroke-width": 2 }));
    out.push(el("line", { x1: cx(k) + off, x2: cx(k) + off, y1: y(d0), y2: y(d1), stroke: R.sut, "stroke-width": 1.6 }));
    out.push(el("circle", { cx: cx(k) + off, cy: y(c.eBB[k]), r: 4.2, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));
  }
  const ro = readoutNum(tpl(L.read, vars(st.p, lang)), W, top + h + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c15-overdisp",
  title: { en: "Success counts against the binomial and beta-binomial models (simulated data)", zh: "成功次数的分布与二项、Beta-二项模型（模拟数据）" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    travel: (p) => ({ ...p, project: "travel" }),
    robot: (p) => ({ ...p, project: "robot" }),
  },
});
