// Budget curves on the companion data, as code/stats/budget.py computes them, for the
// figures of chapter 9. A trial run once at the largest budget records the tokens it
// had used when it succeeded (tokens_to_success); under a cap B it succeeds exactly
// when that number exists and is at most B, and it spends min(total tokens, B). The
// truncation assumes the agent neither knows the cap nor changes how it works because
// of it. Main design only (standard resources, the first simulated user), trials with
// an infrastructure failure left out, so a failure is the agent's own. The data are
// simulated (lib/dataset.ts); the systems are not real models.

import { PhiInv } from "bookkit/figures/lib/stats.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { wrapText } from "bookkit/figures/lib/svg.ts";
import { TYPE } from "bookkit/figures/lib/theme.ts";
import { dataset } from "./dataset.ts";
import { isExactCount, ruleInterval } from "./intervals.ts";

export type BudgetProject = "coding" | "travel";
export const SYSTEMS = ["M1-H1", "M1-H2", "M2-H1", "M2-H2", "M3-H1", "M3-H2"] as const;

interface Trial { at: number; total: number } // at = NaN for a failed trial, so at <= B is false for every B
type ByTask = Map<string, Trial[]>;

const memo = new Map<string, ByTask>();
function byTask(project: BudgetProject, system: string): ByTask {
  const key = `${project}/${system}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const out: ByTask = new Map();
  for (const r of dataset(project).trials.rows as Record<string, unknown>[]) {
    if (r.system !== system || r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    const t = r.task as string;
    const list = out.get(t) ?? [];
    list.push({ at: r.tokens_to_success == null ? NaN : Number(r.tokens_to_success), total: Number(r.tokens_in) + Number(r.tokens_out) });
    out.set(t, list);
  }
  memo.set(key, out);
  return out;
}

// Student t quantile by the Cornish-Fisher expansion around the normal quantile, as in
// c05-paired; within 0.001 of the exact value for 19 or more degrees of freedom.
export function tq(p: number, v: number): number {
  const z = PhiInv(p), z3 = z ** 3, z5 = z ** 5, z7 = z ** 7;
  return z + (z3 + z) / (4 * v) + (5 * z5 + 16 * z3 + 3 * z) / (96 * v * v) + (3 * z7 + 19 * z5 + 17 * z3 - 15 * z) / (384 * v ** 3);
}

export interface Est { mean: number; lo: number; hi: number; n: number }
function tInterval(xs: number[]): Est {
  const n = xs.length, mean = xs.reduce((s, v) => s + v, 0) / n;
  const sd = Math.sqrt(xs.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1));
  const half = tq(0.975, n - 1) * sd / Math.sqrt(n);
  return { mean, lo: mean - half, hi: mean + half, n };
}

function taskRates(project: BudgetProject, system: string, B: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const [t, list] of byTask(project, system)) out.set(t, list.filter((x) => x.at <= B).length / list.length);
  return out;
}

// Success rate under cap B with a 95% interval over tasks, as budget.py prints it: the t
// interval clipped to [0, 1], or, when the rate times the task count leaves 0 to 2
// successes or failures, the exact interval on the task count (chapter 14's rule; the
// script marks those cells *).
export function rateAt(project: BudgetProject, system: string, B: number): Est {
  const e = tInterval([...taskRates(project, system, B).values()]);
  if (isExactCount(e.mean * e.n, e.n)) {
    const [lo, hi] = ruleInterval(e.mean * e.n, e.n);
    return { ...e, lo, hi };
  }
  return { ...e, lo: Math.max(0, e.lo), hi: Math.min(1, e.hi) };
}

// Paired difference a − b under cap B: per task, then a t interval over tasks.
export function diffAt(project: BudgetProject, a: string, b: string, B: number): Est {
  const ra = taskRates(project, a, B), rb = taskRates(project, b, B);
  return tInterval([...ra.keys()].filter((t) => rb.has(t)).sort().map((t) => (ra.get(t) as number) - (rb.get(t) as number)));
}

// Tokens spent per trial and per success under cap B (per success is NaN with no success).
export function costAt(project: BudgetProject, system: string, B: number): { perTrial: number; perSuccess: number; wins: number; trials: number } {
  let spent = 0, wins = 0, trials = 0;
  for (const list of byTask(project, system).values()) for (const x of list) { spent += Math.min(x.total, B); wins += x.at <= B ? 1 : 0; trials++; }
  return { perTrial: spent / trials, perSuccess: wins ? spent / wins : NaN, wins, trials };
}

// Every budget at which some trial of the system succeeds: the only places the cost per
// success can reach its lowest value, since between two of them the successes stay the
// same and the spending only grows.
export function breakpoints(project: BudgetProject, ...systems: string[]): number[] {
  const s = new Set<number>();
  for (const sys of systems) for (const list of byTask(project, sys).values()) for (const x of list) if (Number.isFinite(x.at)) s.add(x.at);
  return [...s].sort((a, b) => a - b);
}

// The cap with the fewest tokens per success, searched over every breakpoint.
const cheapMemo = new Map<string, { budget: number; perSuccess: number }>();
export function cheapest(project: BudgetProject, system: string): { budget: number; perSuccess: number } {
  const key = `${project}/${system}`;
  const hit = cheapMemo.get(key);
  if (hit) return hit;
  let best = { budget: Infinity, perSuccess: Infinity };
  for (const b of breakpoints(project, system)) {
    const c = costAt(project, system, b);
    if (c.perSuccess < best.perSuccess) best = { budget: b, perSuccess: c.perSuccess };
  }
  cheapMemo.set(key, best);
  return best;
}

// Budgets at which the observed mean difference a − b changes sign, searched over every
// breakpoint of the two systems. An estimate: the intervals hold budget by budget.
const signMemo = new Map<string, number[]>();
export function signChanges(project: BudgetProject, a: string, b: string): number[] {
  const key = `${project}/${a}/${b}`;
  const hit = signMemo.get(key);
  if (hit) return hit;
  const out: number[] = [];
  let prev = 0;
  for (const B of breakpoints(project, a, b)) {
    const d = diffAt(project, a, b, B).mean;
    const s = Math.sign(Math.abs(d) < 1e-12 ? 0 : d);
    if (s !== 0 && prev !== 0 && s !== prev) out.push(B);
    if (s !== 0) prev = s;
  }
  signMemo.set(key, out);
  return out;
}

// A small 32-bit generator, the same as mulberry32 in code/stats/budget.py, so a seed
// gives the same draws in the figure and in the script.
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// numpy's default quantile: linear interpolation between order statistics.
export function quantile(xs: number[], q: number): number {
  const s = [...xs].sort((a, b) => a - b), pos = (s.length - 1) * q, i = Math.floor(pos);
  return i + 1 < s.length ? s[i] + (pos - i) * (s[i + 1] - s[i]) : s[i];
}

// The number of tasks with at least one counted trial of the system.
export function taskCount(project: BudgetProject, system: string): number {
  return byTask(project, system).size;
}

// Every trial of one system (main design, no infrastructure failure), in a flat list.
export function trialsOf(project: BudgetProject, system: string): Trial[] {
  return [...byTask(project, system).values()].flat();
}

// The cost-per-success minimum of a set of trials: spending under cap c is the sum of
// min(total, c), successes are the trials with at <= c; the minimum lies on a success.
function minimumOf(trials: Trial[]): { budget: number; perSuccess: number } | null {
  const totals = trials.map((x) => x.total).sort((a, b) => a - b);
  const ats = trials.map((x) => x.at).filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  if (!ats.length) return null;
  let best = { budget: NaN, perSuccess: Infinity }, j = 0, below = 0, w = 0;
  for (let i = 0; i < ats.length; i++) {
    const c = ats[i];
    if (i + 1 < ats.length && ats[i + 1] === c) continue;
    while (j < totals.length && totals[j] < c) below += totals[j++];
    w = i + 1;
    const r = (below + c * (totals.length - j)) / w;
    if (r < best.perSuccess) best = { budget: c, perSuccess: r };
  }
  return best;
}

// Task bootstrap of the minimum, as cheapest_boot in budget.py: resample as many tasks
// as there are, with replacement, and find the minimum again in each resample.
export interface Boot { budgets: number[]; values: number[]; budget: [number, number]; perSuccess: [number, number] }
const bootMemo = new Map<string, Boot>();
export function cheapestBoot(project: BudgetProject, system: string, reps = 1000, seed = 9): Boot {
  const key = `${project}/${system}/${reps}/${seed}`;
  const hit = bootMemo.get(key);
  if (hit) return hit;
  const tasks = byTask(project, system), names = [...tasks.keys()].sort();
  const u = mulberry32(seed), budgets: number[] = [], values: number[] = [];
  for (let r = 0; r < reps; r++) {
    const pick: Trial[] = [];
    for (let k = 0; k < names.length; k++) pick.push(...(tasks.get(names[Math.floor(u() * names.length)]) as Trial[]));
    const m = minimumOf(pick);
    if (m) { budgets.push(m.budget); values.push(m.perSuccess); }
  }
  const out: Boot = {
    budgets, values,
    budget: [quantile(budgets, 0.025), quantile(budgets, 0.975)],
    perSuccess: [quantile(values, 0.025), quantile(values, 0.975)],
  };
  bootMemo.set(key, out);
  return out;
}

// The readout of the chapter 9 figures: wrapped a little inside the panel (the numerals of
// the readout are wider than wrapText assumes) and never ending on a line of three or
// fewer characters.
export function readoutFit(s: string, w: number, y: number): { svg: string; end: number } {
  const pad = w < 480 ? 30 : 14;
  for (let cut = pad; cut <= pad + 60; cut += 6) {
    const lines = wrapText(s, w - cut - 16, TYPE.small);
    if (lines[lines.length - 1].replace(/\s/g, "").length > 3) return readout(s, w - cut, y);
  }
  return readout(s, w - pad, y);
}
