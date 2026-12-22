// Seeded draws for figures that simulate trials. A figure's render must not touch
// Math.random or the clock, so every draw comes from a generator seeded by the
// figure's parameters: the same settings give the same picture at build time and in
// the browser. A figure that shows simulated data says so in its caption.

import { normal, rng, type Rng } from "bookkit/figures/lib/random.ts";

export { rng, normal, type Rng };

// One trial: 1 with probability p.
export const bernoulli = (r: Rng, p: number): number => (r() < p ? 1 : 0);

// Successes in n independent trials of probability p.
export function binomial(r: Rng, n: number, p: number): number {
  let k = 0;
  for (let i = 0; i < n; i++) if (r() < p) k++;
  return k;
}

// Gamma(shape, 1) by Marsaglia and Tsang; shape below 1 by the boost u^(1/shape).
export function gamma(r: Rng, shape: number): number {
  if (shape < 1) return gamma(r, shape + 1) * Math.pow(r() || 1e-12, 1 / shape);
  const z = normal(r);
  const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number, v: number;
    do { x = z(); v = 1 + c * x; } while (v <= 0);
    v = v * v * v;
    const u = r();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

// Beta(a, b): a task's chance of success when tasks differ in difficulty.
export function beta(r: Rng, a: number, b: number): number {
  const x = gamma(r, a), y = gamma(r, b);
  return x / (x + y);
}

// Beta parameters with mean m and the spread of tasks around it: rho is the share of
// the variance of single trials that lies between tasks (0: all tasks alike, 1: every
// task always or never succeeds).
export function betaFromMean(m: number, rho: number): [number, number] {
  const k = 1 / Math.max(1e-6, rho) - 1;
  return [m * k, (1 - m) * k];
}

export function quantile(xs: number[], q: number): number {
  const s = xs.slice().sort((a, b) => a - b);
  const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}

// A percentile bootstrap interval of the mean of xs, resampling the units xs holds.
export function bootstrapMean(r: Rng, xs: number[], B = 1000, level = 0.95): [number, number] {
  const n = xs.length, means: number[] = [];
  for (let b = 0; b < B; b++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += xs[Math.floor(r() * n)];
    means.push(s / n);
  }
  return [quantile(means, (1 - level) / 2), quantile(means, 1 - (1 - level) / 2)];
}
