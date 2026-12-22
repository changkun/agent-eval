// Two levels of chance in one system's success rate, as chapter 15's figures need them:
// the trials of each task in the companion data, the split of their variance into a
// between-task and a within-task part (one-way random-effects ANOVA, the estimator of
// code/stats/allocation.py), a bootstrap over tasks, the width of the interval for n
// tasks and k trials, the cluster standard error, and a beta-binomial fit. Everything
// is pure; draws come from a seeded generator.

import { dataset, type Project } from "./dataset.ts";
import { rng, type Rng } from "./sim.ts";

export const Z95 = 1.959964;

export type Binary = "coding" | "travel" | "robot";

// The factor level of each project's main design (data/README.md).
const MAIN: Record<Binary, (r: Record<string, unknown>) => boolean> = {
  coding: (r) => r.resource === "standard",
  travel: (r) => r.user === "U1",
  robot: (r) => r.physics === "nominal",
};
const CLUSTER: Record<Binary, string> = { coding: "repo", travel: "domain", robot: "scene" };

export interface TaskTrials { task: string; cluster: string; y: number[] }

// The trials of one system on each task: main design, infrastructure failures left out,
// in trial order. Tasks keep the order of tasks.csv.
export function taskTrials(project: Binary, system: string): TaskTrials[] {
  const d = dataset(project as Project);
  const by = new Map<string, Array<[number, number]>>();
  for (const r of d.trials.rows as Array<Record<string, unknown>>) {
    if (r.system !== system || r.infra_error || !MAIN[project](r)) continue;
    const t = r.task as string;
    if (!by.has(t)) by.set(t, []);
    by.get(t)!.push([r.trial as number, r.success as number]);
  }
  const key = CLUSTER[project];
  return (d.tasks.rows as Array<Record<string, unknown>>)
    .filter((t) => by.has(t.task as string))
    .map((t) => ({
      task: t.task as string,
      cluster: String(t[key]),
      y: by.get(t.task as string)!.sort((a, b) => a[0] - b[0]).map((p) => p[1]),
    }));
}

export function systemsOf(project: Binary): string[] {
  return dataset(project as Project).systems.rows.map((s) => s.system);
}

export interface Split { n: number; kbar: number; mean: number; s2b: number; s2w: number; rho: number }

// One-way random-effects ANOVA with unequal group sizes, as components() in
// code/stats/allocation.py: s2b between tasks (floored at 0), s2w within a task.
export function anova(groups: number[][]): Split {
  const gs = groups.filter((y) => y.length > 0);
  const T = gs.length;
  let N = 0, S = 0, sm2 = 0, ssw = 0, sumM = 0;
  const means: number[] = [];
  for (const y of gs) {
    const m = y.length, s = y.reduce((a, b) => a + b, 0), mu = s / m;
    N += m; S += s; sm2 += m * m; sumM += mu; means.push(mu);
    for (const v of y) ssw += (v - mu) ** 2;
  }
  const grand = S / N;
  let ssb = 0;
  gs.forEach((y, i) => { ssb += y.length * (means[i] - grand) ** 2; });
  const msw = ssw / (N - T), msb = ssb / (T - 1);
  const m0 = (N - sm2 / N) / (T - 1);
  // Equal mean squares (a single failure, say) can leave 1e-18 from rounding: within a
  // relative tolerance the between-task variance is exactly 0, as in allocation.py.
  const s2b = msb - msw <= 1e-9 * Math.max(msb, msw) ? 0 : (msb - msw) / m0;
  return { n: T, kbar: N / T, mean: sumM / T, s2b, s2w: msw, rho: s2b + msw > 0 ? s2b / (s2b + msw) : 0 };
}

// Bootstrap over tasks: draw T tasks with replacement, each with all its trials.
export function bootstrapSplit(groups: number[][], B: number, seed: number): Split[] {
  const r = rng(seed), T = groups.length, out: Split[] = [];
  for (let b = 0; b < B; b++) {
    const pick: number[][] = [];
    for (let i = 0; i < T; i++) pick.push(groups[Math.floor(r() * T)]);
    out.push(anova(pick));
  }
  return out;
}

// Width (both ends) of the normal-approximation interval for n tasks and k trials each;
// k = Infinity gives the floor that trials cannot get below.
export function width(n: number, k: number, s2b: number, s2w: number, z = Z95): number {
  return 2 * z * Math.sqrt(s2b / n + (Number.isFinite(k) ? s2w / (n * k) : 0));
}

// Width when the conclusion is about these n tasks only: the tasks are fixed.
export function widthFixed(n: number, k: number, s2w: number, z = Z95): number {
  return 2 * z * Math.sqrt(s2w / (n * k));
}

// Standard error of the mean of task means: independent tasks, and clustered with the
// small-sample factor G / (G - 1).
export function clusterSE(means: number[], clusters: string[]): { iid: number; cl: number; G: number } {
  const n = means.length, mu = means.reduce((a, b) => a + b, 0) / n;
  let ss = 0;
  for (const m of means) ss += (m - mu) ** 2;
  const iid = Math.sqrt(ss / (n - 1) / n);
  const sums = new Map<string, number>();
  means.forEach((m, i) => sums.set(clusters[i], (sums.get(clusters[i]) ?? 0) + (m - mu)));
  const G = sums.size;
  let s2 = 0;
  for (const v of sums.values()) s2 += v * v;
  return { iid, cl: Math.sqrt((G / (G - 1)) * s2) / n, G };
}

// Student t quantile by bisection on the regularised incomplete beta (df >= 1).
export function tQuantile(p: number, df: number): number {
  const cdf = (t: number) => {
    const x = df / (df + t * t);
    const tail = 0.5 * incBeta(x, df / 2, 0.5);
    return t >= 0 ? 1 - tail : tail;
  };
  let lo = -50, hi = 50;
  for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (cdf(m) < p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

function logGamma(z: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let x = z, y = z, tmp = x + 5.5;
  tmp -= (x + 0.5) * Math.log(tmp);
  let ser = 1.000000000190015;
  for (const v of c) ser += v / ++y;
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function incBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  const cf = (xx: number, aa: number, bb: number) => {
    let c = 1, d = 1 - ((aa + bb) * xx) / (aa + 1);
    d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d);
    let h = d;
    for (let m = 1; m <= 200; m++) {
      const m2 = 2 * m;
      let an = (m * (bb - m) * xx) / ((aa + m2 - 1) * (aa + m2));
      d = 1 + an * d; d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d);
      c = 1 + an / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      h *= d * c;
      an = (-(aa + m) * (aa + bb + m) * xx) / ((aa + m2) * (aa + m2 + 1));
      d = 1 + an * d; d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d);
      c = 1 + an / c; if (Math.abs(c) < 1e-30) c = 1e-30;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 1e-12) break;
    }
    return h;
  };
  return x < (a + 1) / (a + b + 2) ? (bt * cf(x, a, b)) / a : 1 - (bt * cf(1 - x, b, a)) / b;
}

// Beta-binomial log-likelihood of successes x out of m (without the binomial
// coefficients), success chance ~ Beta(a, b).
function bbLogLik(x: number[], m: number[], a: number, b: number): number {
  let ll = 0;
  for (let i = 0; i < x.length; i++) {
    for (let j = 0; j < x[i]; j++) ll += Math.log(a + j);
    for (let j = 0; j < m[i] - x[i]; j++) ll += Math.log(b + j);
    for (let j = 0; j < m[i]; j++) ll -= Math.log(a + b + j);
  }
  return ll;
}

export interface BBFit { mean: number; rho: number; a: number; b: number }

// Maximum likelihood over (mean, rho) with rho = 1 / (a + b + 1), on a grid refined six
// times, as beta_binomial_fit() in code/stats/allocation.py.
export function fitBetaBinomial(x: number[], m: number[]): BBFit {
  let lo = [1e-4, 1e-6], hi = [1 - 1e-4, 0.999];
  let best = [x.reduce((s, v) => s + v, 0) / m.reduce((s, v) => s + v, 0), 1e-6];
  for (let it = 0; it < 6; it++) {
    let bl = -Infinity;
    const G = 41;
    for (let i = 0; i < G; i++) {
      const mu = lo[0] + ((hi[0] - lo[0]) * i) / (G - 1);
      for (let j = 0; j < G; j++) {
        const rho = lo[1] + ((hi[1] - lo[1]) * j) / (G - 1);
        const nu = 1 / rho - 1;
        const ll = bbLogLik(x, m, mu * nu, (1 - mu) * nu);
        if (ll > bl) { bl = ll; best = [mu, rho]; }
      }
    }
    const dm = (hi[0] - lo[0]) / 10, dr = (hi[1] - lo[1]) / 10;
    lo = [Math.max(1e-6, best[0] - dm), Math.max(1e-7, best[1] - dr)];
    hi = [Math.min(1 - 1e-6, best[0] + dm), Math.min(0.9999, best[1] + dr)];
  }
  const nu = 1 / best[1] - 1;
  return { mean: best[0], rho: best[1], a: best[0] * nu, b: (1 - best[0]) * nu };
}

function choose(n: number, k: number): number {
  let c = 1;
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
  return c;
}

export function binomialPmf(k: number, p: number): number[] {
  return Array.from({ length: k + 1 }, (_, x) => choose(k, x) * p ** x * (1 - p) ** (k - x));
}

export function betaBinomialPmf(k: number, a: number, b: number): number[] {
  return Array.from({ length: k + 1 }, (_, x) =>
    Math.exp(Math.log(choose(k, x)) + logGamma(x + a) + logGamma(k - x + b) - logGamma(k + a + b)
      + logGamma(a + b) - logGamma(a) - logGamma(b)));
}

// Draw from a discrete distribution given by its probabilities.
export function drawIndex(r: Rng, probs: number[]): number {
  let u = r();
  for (let i = 0; i < probs.length; i++) { u -= probs[i]; if (u < 0) return i; }
  return probs.length - 1;
}
