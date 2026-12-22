// Helpers for chapter 14's figures. The interval methods are the same as in
// code/stats/intervals.py: a t interval over per-task means, Wilson with a (possibly
// fractional) sample size, the effective number of tasks, and a percentile bootstrap over
// tasks. The readout and the label width allow for the width of digits (see numWidth).

import { betaQuantile, mean, PhiInv, variance, wilson } from "bookkit/figures/lib/stats.ts";
import { labelWidth, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { TYPE } from "bookkit/figures/lib/theme.ts";
import type { Rng } from "./sim.ts";

// The engine's labelWidth counts a Latin character at 6.3 px in a 12 px font, but the
// tabular digits of a readout measure about 7.1 px at 11 px, so lines full of numbers come
// out wider than estimated and can run past the SVG. Chapter 14's figures
// estimate Latin characters at 7.8 px instead; Chinese characters stay at a full em.
const LATIN = 7.8;
export function numWidth(s: string, size: number = TYPE.small): number {
  return labelWidth(s, LATIN) * (size / 12);
}

// wrapText with numWidth: the engine's own pieces (a line may break between Chinese
// characters, never inside a Latin word), measured with the wider Latin estimate. A last
// line holding a single letter, digit or Han character (punctuation does not count) is
// avoided by wrapping a little narrower.
export function wrapNum(s: string, maxPx: number, size: number = TYPE.small): string[] {
  let lines = wrapOnce(s, maxPx, size);
  for (let narrower = 6; narrower <= 60 && lines.length > 1 && lonely(lines[lines.length - 1]); narrower += 6) {
    lines = wrapOnce(s, maxPx - narrower, size);
  }
  return lines;
}

// A line with at most one character besides punctuation and spaces.
export const lonely = (ln: string) => [...ln.replace(/[\s，。、；：！？）》」』”’…%,.;:!?)]/g, "")].length <= 1;

function wrapOnce(s: string, maxPx: number, size: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const word of s.split(" ")) {
    if (!word) continue;
    // wrapText with no room returns each piece of a word on a line of its own.
    wrapText(word, 0, size).forEach((piece, k) => {
      const next = cur ? `${cur}${k === 0 ? " " : ""}${piece}` : piece;
      if (cur && numWidth(next, size) > maxPx) { out.push(cur); cur = piece; } else cur = next;
    });
  }
  if (cur) out.push(cur);
  return out;
}

// The engine's readout (rows.ts), wrapped by wrapNum.
export function readoutNum(s: string, w: number, y: number): { svg: string; end: number } {
  const lines = wrapNum(s, w - 16, TYPE.small);
  return {
    svg: lines.map((ln, i) => text(8, y + i * 16, ln, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" })).join(""),
    end: y + (lines.length - 1) * 16 + 8,
  };
}

export const Z95 = 1.959964;

// The q quantile of Student's t with df degrees of freedom, from the Cornish-Fisher
// expansion around the normal quantile (within 0.01 of the table for df >= 4, 0.001 for df >= 9).
export function tQuantile(q: number, df: number): number {
  const z = PhiInv(q);
  const z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * df) + (5 * z5 + 16 * z3 + 3 * z) / (96 * df ** 2) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * df ** 3);
}

// Mean +- t * sd / sqrt(n) over the per-task values xs.
export function tInterval(xs: number[], level = 0.95): [number, number] {
  const n = xs.length, m = mean(xs);
  const half = tQuantile(0.5 + level / 2, n - 1) * Math.sqrt(variance(xs) / n);
  return [m - half, m + half];
}

// Wilson's interval for a proportion p observed on n units (n need not be whole).
export function wilsonP(p: number, n: number, z = Z95): [number, number] {
  return wilson(p * n, n, z);
}

// The book's interval rule (chapter 14): the exact (Clopper-Pearson) interval when the
// count k or the rest n - k is 0 to 2, Wilson otherwise, at the two-sided level given.
// k need not be whole (an expected count); the beta quantiles take any positive parameters.
export function isExactCount(k: number, n: number): boolean {
  return k <= 2 + 1e-9 || n - k <= 2 + 1e-9;
}
export function ruleInterval(k: number, n: number, level = 0.95): [number, number] {
  const a = (1 - level) / 2;
  if (!isExactCount(k, n)) return wilson(k, n, PhiInv(1 - a));
  return [k <= 0 ? 0 : betaQuantile(a, k, n - k + 1), k >= n ? 1 : betaQuantile(1 - a, k + 1, n - k)];
}

// The effective number of tasks: how many independent trials the variance of the mean
// of the per-task rates xs is worth, scaled by (z / t)^2 for the estimated variance and
// kept between the number of tasks and the number of trials (code/stats/intervals.py).
export function effectiveN(xs: number[], trials: number, level = 0.95): number {
  const n = xs.length, p = mean(xs), s2 = variance(xs);
  if (p <= 0 || p >= 1 || s2 <= 0) return n;
  const zt = PhiInv(0.5 + level / 2) / tQuantile(0.5 + level / 2, n - 1);
  return Math.min(Math.max((p * (1 - p)) / (s2 / n) * zt * zt, n), trials);
}

// The means of B resamples of xs drawn with replacement, sorted.
export function bootMeans(r: Rng, xs: number[], B: number): number[] {
  const n = xs.length, out = new Array<number>(B);
  for (let b = 0; b < B; b++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += xs[Math.floor(r() * n)];
    out[b] = s / n;
  }
  return out.sort((a, b) => a - b);
}

// The percentile interval from sorted bootstrap means.
export function percentile(sorted: number[], level = 0.95): [number, number] {
  const q = (u: number) => {
    const h = (sorted.length - 1) * u, i = Math.floor(h);
    return sorted[i] + (sorted[Math.min(i + 1, sorted.length - 1)] - sorted[i]) * (h - i);
  };
  return [q((1 - level) / 2), q(0.5 + level / 2)];
}
