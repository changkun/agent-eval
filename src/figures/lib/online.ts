// The companion session data of chapter 38: simulated users talking to the travel
// project's agent, in two online experiments. The numbers are invented. They are not real
// users, and since both the offline scores and the online outcomes come from this one
// generator, the data cannot test whether offline scores predict real users; the relation
// between the two is built in below and written to truth.json.
//
// Experiment E1 ("screening"): two weeks in which each new user is assigned at random to
// one of the seven travel configurations (M1-H1 ... M3-H2, M2-H1+) and keeps it. Its use is
// offline-online consistency: per configuration, the online booking and success rates
// against the offline success rate of data/travel.
//
// Experiment E2 ("sessions"): two weeks of an A/B test, M2-H1 (arm A) against M2-H1+ (arm
// B), randomised by user, 50/50. Built in on purpose, for the reader to find:
//   - repeat users with a user effect, so sessions of one user are correlated;
//   - a sample ratio mismatch: a user enters the analysis only once their first session
//     gets a first reply (the assignment record is written with it); B replies later, so
//     more B users leave before that and are missing, and they are the less successful;
//   - a novelty effect: returning users (who used the old version before) succeed more
//     with B in their first days with it, fading with days since their first session;
//   - a fallback: a few B sessions are served by A's configuration (analyse by `arm`).
//
// The online model of a session in category d served by configuration c:
//
//   P(booked)  = sigmoid(alpha + beta * logit(p_c,t) + gamma_c + u_i + novelty)
//   P(success) = P(booked) * (1 - revert_c)
//
// p_c,t is the true offline probability of configuration c on a task t drawn from the
// travel tasks of domain d (data/travel truth.json, p.U1; the five defective tasks are not
// requests anyone makes, so they are left out); u_i ~ N(0, sdUser) the user's own effect;
// gamma_c what real users do with configuration c that the simulated user U1 did not;
// revert_c the share of bookings undone within seven days. The three ways offline and
// online can differ are thus the task mix (online category shares differ from the offline
// ten tasks per domain), user behaviour (gamma) and the metric (booked vs not reverted).
//
// Pure function of DATASET_SEED, each concern on its own stream under "online", so the
// project datasets are untouched.

import { dataset, streamSeed } from "./dataset.ts";
import { gamma, normal, rng, type Rng } from "./sim.ts";

export const CATEGORIES = ["oneway", "roundtrip", "hotel", "bundle", "refund", "change"] as const;
export type Category = (typeof CATEGORIES)[number];
export const CONFIGS = ["M1-H1", "M1-H2", "M2-H1", "M2-H2", "M3-H1", "M3-H2", "M2-H1+"] as const;

export const ONLINE = {
  days: 14,
  // Share of online requests by category; offline has ten tasks in each domain.
  mix: [0.3, 0.22, 0.18, 0.08, 0.1, 0.12],
  alpha: 0.8,
  beta: 0.8,
  gamma: { "M1-H1": 0.05, "M1-H2": -0.6, "M2-H1": 0, "M2-H2": 0.05, "M3-H1": -0.05, "M3-H2": 0.1, "M2-H1+": -0.08 } as Record<string, number>,
  revert: { "M1-H1": 0.05, "M1-H2": 0.05, "M2-H1": 0.05, "M2-H2": 0.05, "M3-H1": 0.05, "M3-H2": 0.18, "M2-H1+": 0.05 } as Record<string, number>,
  sdUser: 1.0,
  returningShare: 0.55,
  // Sessions after the first over the whole two weeks: Poisson with a gamma-distributed
  // mean (negative binomial), so a few heavy users come back many times.
  extra: { returning: 1.6, new: 0.6 },
  extraShape: { returning: 0.5, new: 1 },
  firstDayMeanReturning: 2.5,
  // Feedback pop-up: answered with these probabilities; "yes" given the outcome.
  answer: { success: 0.5, failure: 0.35 },
  yes: { success: 0.93, failure: 0.12 },
  screening: { users: 4900 },
  ab: {
    users: 12400, control: "M2-H1", treatment: "M2-H1+", fallback: 0.02,
    replyMedian: { "M2-H1": 2.4, "M2-H1+": 3.6 } as Record<string, number>, replySdLog: 0.45,
    abandon: { A: 0.02, B: 0.07 }, abandonUser: 1.1,
    novelty: 0.5, tau: 2.5,
  },
};

export type SessionRow = {
  session: number; user: number; day: number; returning: number; arm: "A" | "B"; served: string; category: Category;
  first_reply_s: number; turns: number; tokens: number; booked: number; success: number; confirmed: number | null; complaint: number; handoff: number;
};
export type ScreeningRow = { session: number; user: number; day: number; returning: number; config: string; category: Category; booked: number; success: number };
export type ConfigRow = { config: string; model: string; harness: string; offline_tasks: number; offline_k: number; offline_n: number };

const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
const logit = (p: number): number => Math.log(p / (1 - p));
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
const sum = (xs: number[]): number => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]): number => (xs.length ? sum(xs) / xs.length : NaN);
function round(x: number, d = 0): number {
  const f = 10 ** d, v = Math.round(x * f) / f;
  return v === 0 ? 0 : v;
}
interface Src { u: Rng; z: () => number }
const src = (...parts: (string | number)[]): Src => { const u = rng(streamSeed("online", ...parts)); return { u, z: normal(u) }; };
function poisson(u: Rng, lam: number): number {
  const L = Math.exp(-lam);
  let k = 0, p = 1;
  do { k++; p *= u(); } while (p > L);
  return k - 1;
}
function pick(u: Rng, w: readonly number[]): number {
  let r = u() * sum(w as number[]);
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r < 0) return i; }
  return w.length - 1;
}
// E[sigmoid(x + sd Z)], Z standard normal, on a fixed grid.
const QZ: number[] = [], QW: number[] = [];
for (let i = 0; i <= 40; i++) { const z = -5 + i * 0.25; QZ.push(z); QW.push(Math.exp(-z * z / 2)); }
{ const s = sum(QW); for (let i = 0; i < QW.length; i++) QW[i] /= s; }
const meanSigmoid = (x: number, sd: number): number => { let s = 0; for (let i = 0; i < QZ.length; i++) s += QW[i] * sigmoid(x + sd * QZ[i]); return s; };

// The defective travel tasks the book finds from the data a team has (chapter 11: T43 and
// T60 with wrong references, T06 with two readings). The offline scores in configs.csv
// leave them out, as chapters 11 and 20 do; code/stats/online.py takes the same list with
// --exclude. Two more planted defects cannot be seen without truth.json and stay in.
export const OFFLINE_EXCLUDED: readonly string[] = ["T43", "T60", "T06"];
export function offlineExcluded(): string[] {
  return [...OFFLINE_EXCLUDED];
}

// The travel project's true per-task probabilities (simulated user U1), by domain,
// without the defective tasks.
function offlineTruth() {
  const d = dataset("travel");
  const truth = d.truth as unknown as { p: { U1: Record<string, number[]> }; defects: Record<string, string> };
  const tasks = d.tasks.rows;
  const pool: number[][] = CATEGORIES.map((c) => tasks.map((t, i) => (t.domain === c && !truth.defects[t.task] ? i : -1)).filter((i) => i >= 0));
  const p = (c: string, i: number): number => clamp(truth.p.U1[c][i], 0.02, 0.98);
  // Observed offline score: main design (simulated user U1), interrupted trials and the
  // three found defective tasks left out (code/stats/online.py consistency --exclude with
  // the same list); offlineTasks are the indices of the tasks it covers.
  const drop = new Set(OFFLINE_EXCLUDED);
  const offlineTasks = tasks.map((t, i) => (drop.has(t.task) ? -1 : i)).filter((i) => i >= 0);
  const configs: ConfigRow[] = CONFIGS.map((c) => {
    const rs = d.trials.rows.filter((r) => r.system === c && r.user === "U1" && !r.infra_error && !drop.has(r.task));
    const sys = d.systems.rows.find((s) => s.system === c)!;
    return { config: c, model: sys.model, harness: sys.harness, offline_tasks: new Set(rs.map((r) => r.task)).size, offline_k: sum(rs.map((r) => r.success)), offline_n: rs.length };
  });
  return { tasks, truth, pool, p, configs, offlineTasks };
}

export interface OnlineData {
  configs: { columns: (keyof ConfigRow)[]; rows: ConfigRow[] };
  screening: { columns: (keyof ScreeningRow)[]; rows: ScreeningRow[] };
  sessions: { columns: (keyof SessionRow)[]; rows: SessionRow[] };
  truth: Record<string, unknown> & {
    configs: Record<string, { offline_true: number; offline_true_by_category: number[]; online_booked_true: number; online_success_true: number; online_success_true_by_category: number[] }>;
    ab: { effect_all: number; effect_new: number; effect_returning: number; effect_logged: number; by_exposure_day: number[]; by_exposure_day_returning: number[]; by_exposure_day_new: number[]; by_day: number[]; assigned: { A: number; B: number }; lost: { A: number; B: number } };
  };
}

interface User { id: number; u: number; returning: number; days: number[] }
function drawUsers(s: Src, n: number, firstId: number): User[] {
  const O = ONLINE, users: User[] = [];
  for (let i = 0; i < n; i++) {
    const returning = s.u() < O.returningShare ? 1 : 0;
    const u = O.sdUser * s.z();
    const first = returning ? Math.min(O.days, 1 + Math.floor(-O.firstDayMeanReturning * Math.log(1 - s.u()))) : 1 + Math.floor(s.u() * O.days);
    const left = (O.days - first + 1) / O.days;
    const shape = returning ? O.extraShape.returning : O.extraShape.new;
    const k = poisson(s.u, (returning ? O.extra.returning : O.extra.new) * left * gamma(s.u, shape) / shape);
    const days = [first];
    for (let j = 0; j < k; j++) days.push(first + Math.floor(s.u() * (O.days - first + 1)));
    days.sort((a, b) => a - b);
    users.push({ id: firstId + i, u, returning, days });
  }
  return users;
}

function generate(): OnlineData {
  const O = ONLINE, off = offlineTruth();
  // A request in category k: one of that domain's tasks, at random.
  const drawTask = (u: Rng, k: number): number => off.pool[k][Math.floor(u() * off.pool[k].length)];
  const linear = (c: string, t: number): number => O.alpha + O.beta * logit(off.p(c, t)) + O.gamma[c];

  // ---- E1: screening, seven configurations, randomised by user.
  const sU = src("screening", "users"), sA = src("screening", "assign"), sO = src("screening", "outcomes");
  const scr: { user: User; config: string; day: number; k: number; booked: number; success: number }[] = [];
  for (const user of drawUsers(sU, O.screening.users, 50001)) {
    const config = CONFIGS[Math.floor(sA.u() * CONFIGS.length)];
    for (const day of user.days) {
      const k = pick(sO.u, O.mix), t = drawTask(sO.u, k);
      const booked = sO.u() < sigmoid(linear(config, t) + user.u) ? 1 : 0;
      const success = booked && sO.u() >= O.revert[config] ? 1 : 0;
      scr.push({ user, config, day, k, booked, success });
    }
  }
  scr.sort((a, b) => a.day - b.day || a.user.id - b.user.id);
  const screening: ScreeningRow[] = scr.map((r, i) => ({
    session: i + 1, user: r.user.id, day: r.day, returning: r.user.returning, config: r.config, category: CATEGORIES[r.k], booked: r.booked, success: r.success,
  }));

  // ---- E2: A/B test, M2-H1 against M2-H1+, randomised by user.
  const A = O.ab.control, B = O.ab.treatment;
  const aU = src("ab", "users"), aA = src("ab", "assign"), aL = src("ab", "logging"), aO = src("ab", "outcomes"), aX = src("ab", "signals");
  const novelty = (returning: number, since: number): number => (returning ? O.ab.novelty * Math.exp(-since / O.ab.tau) : 0);
  type Pot = { day: number; since: number; returning: number; arm: "A" | "B"; enrolled: boolean; pA: number; pB: number };
  const pot: Pot[] = []; // potential success probabilities of every session of every assigned user
  const rows: (Omit<SessionRow, "session">)[] = [];
  const assigned = { A: 0, B: 0 }, lost = { A: 0, B: 0 };
  for (const user of drawUsers(aU, O.ab.users, 1)) {
    const arm: "A" | "B" = aA.u() < 0.5 ? "A" : "B";
    assigned[arm]++;
    // The assignment record is written with the first reply of the user's first session.
    const q = sigmoid(logit(O.ab.abandon[arm]) - O.ab.abandonUser * user.u / O.sdUser);
    const enrolled = aL.u() >= q;
    if (!enrolled) lost[arm]++;
    const first = user.days[0];
    for (const day of user.days) {
      const k = pick(aO.u, O.mix), t = drawTask(aO.u, k);
      const since = day - first;
      const xA = linear(A, t) + user.u, xB = linear(B, t) + user.u + novelty(user.returning, since);
      pot.push({ day, since, returning: user.returning, arm, enrolled, pA: sigmoid(xA) * (1 - O.revert[A]), pB: sigmoid(xB) * (1 - O.revert[B]) });
      const served = arm === "B" && aO.u() >= O.ab.fallback ? B : A;
      const booked = aO.u() < sigmoid(served === B ? xB : xA) ? 1 : 0;
      const success = booked && aO.u() >= O.revert[served] ? 1 : 0;
      const reply = O.ab.replyMedian[served] * Math.exp(O.ab.replySdLog * aX.z());
      const answered = aX.u() < (success ? O.answer.success : O.answer.failure);
      const yes = aX.u() < (success ? O.yes.success : O.yes.failure) ? 1 : 0;
      const complaint = aX.u() < sigmoid(-3.2 + 1.5 * (1 - success)) ? 1 : 0;
      const handoff = aX.u() < (success ? 0.02 : 0.12) ? 1 : 0;
      const turns = 2 + poisson(aX.u, 3 + 2 * (1 - success));
      const tokens = Math.round(turns * 9000 * Math.exp(0.35 * aX.z()) * (served === B ? 1.25 : 1));
      if (!enrolled) continue;
      rows.push({
        user: user.id, day, returning: user.returning, arm, served, category: CATEGORIES[k], first_reply_s: round(reply, 1), turns, tokens,
        booked, success, confirmed: answered ? yes : null, complaint, handoff,
      });
    }
  }
  rows.sort((a, b) => a.day - b.day || a.user - b.user);
  const sessions: SessionRow[] = rows.map((r, i) => ({ session: i + 1, ...r }));

  // ---- Truth.
  const byCat = (c: string, f: (x: number) => number): number[] => CATEGORIES.map((_, k) => mean(off.pool[k].map((t) => f(linear(c, t)))));
  const configs = Object.fromEntries(CONFIGS.map((c) => {
    const booked = byCat(c, (x) => meanSigmoid(x, O.sdUser));
    const succ = booked.map((b) => b * (1 - O.revert[c]));
    // True offline success rate over the tasks the offline score covers, overall and by domain.
    const offAll = mean(off.offlineTasks.map((i) => off.truth.p.U1[c][i]));
    const offIn = (cat: string) => off.offlineTasks.filter((i) => off.tasks[i].domain === cat);
    return [c, {
      offline_true: round(offAll, 4),
      offline_true_by_category: CATEGORIES.map((cat) => round(mean(offIn(cat).map((i) => off.truth.p.U1[c][i])), 4)),
      online_booked_true: round(sum(booked.map((b, k) => b * O.mix[k])), 4),
      online_success_true: round(sum(succ.map((b, k) => b * O.mix[k])), 4),
      online_success_true_by_category: succ.map((x) => round(x, 4)),
    }];
  }));
  const eff = (xs: Pot[]): number => round(mean(xs.map((p) => p.pB - p.pA)), 4);
  const truth = {
    note: "Simulated. Not real users. Offline and online numbers come from one generator (src/figures/lib/online.ts), so their relation is the one set here.",
    seed_stream: "online",
    params: O,
    configs,
    ab: {
      estimand: "difference in success probability, B minus A, averaged over all sessions of all assigned users (intention to treat), lost users included",
      effect_all: eff(pot),
      effect_new: eff(pot.filter((p) => !p.returning)),
      effect_returning: eff(pot.filter((p) => p.returning)),
      // What the logged sessions would show on average: B's enrolled sessions against A's.
      effect_logged: round(mean(pot.filter((p) => p.enrolled && p.arm === "B").map((p) => p.pB)) - mean(pot.filter((p) => p.enrolled && p.arm === "A").map((p) => p.pA)), 4),
      // How much leaving out the lost users raises each arm's success rate.
      inflation: {
        A: round(mean(pot.filter((p) => p.enrolled && p.arm === "A").map((p) => p.pA)) - mean(pot.filter((p) => p.arm === "A").map((p) => p.pA)), 4),
        B: round(mean(pot.filter((p) => p.enrolled && p.arm === "B").map((p) => p.pB)) - mean(pot.filter((p) => p.arm === "B").map((p) => p.pB)), 4),
      },
      by_exposure_day: Array.from({ length: O.days }, (_, d) => eff(pot.filter((p) => p.since === d))),
      by_exposure_day_returning: Array.from({ length: O.days }, (_, d) => eff(pot.filter((p) => p.since === d && p.returning))),
      by_exposure_day_new: Array.from({ length: O.days }, (_, d) => eff(pot.filter((p) => p.since === d && !p.returning))),
      by_day: Array.from({ length: O.days }, (_, d) => eff(pot.filter((p) => p.day === d + 1))),
      assigned, lost,
      srm_cause: "the assignment record is written with the first reply of a user's first session; B's first reply is slower, so more B users leave before it and never enter the analysis, and they are the less successful users",
    },
  };
  return {
    configs: { columns: ["config", "model", "harness", "offline_tasks", "offline_k", "offline_n"], rows: off.configs },
    screening: { columns: ["session", "user", "day", "returning", "config", "category", "booked", "success"], rows: screening },
    sessions: {
      columns: ["session", "user", "day", "returning", "arm", "served", "category", "first_reply_s", "turns", "tokens", "booked", "success", "confirmed", "complaint", "handoff"],
      rows: sessions,
    },
    truth: truth as OnlineData["truth"],
  };
}

let cache: OnlineData | undefined;
// The whole simulated session data, generated once per page or process.
export function online(): OnlineData {
  return (cache ??= generate());
}

// ---- Analysis helpers for the figures of chapter 38 (the same formulas as code/stats/online.py).

const Z95 = 1.959964;
export interface Diff { a: number; b: number; diff: number; lo: number; hi: number; se: number; seNaive: number; sessions: number }
// B - A of a rate per session, randomised by user: each arm's rate is its sum of successes
// over its sessions; the interval clusters by user (delta method, the joint per-user
// linearisation phi_i of online.py's diff_by_cluster).
export function diffByCluster(rows: { user: number; arm: string; y: number }[]): Diff {
  const by = new Map<number, [number, number, number, number]>(); // S_A, N_A, S_B, N_B
  let SA = 0, NA = 0, SB = 0, NB = 0;
  for (const r of rows) {
    const v = by.get(r.user) ?? [0, 0, 0, 0];
    if (r.arm === "B") { v[2] += r.y; v[3] += 1; SB += r.y; NB += 1; } else { v[0] += r.y; v[1] += 1; SA += r.y; NA += 1; }
    by.set(r.user, v);
  }
  const ra = SA / NA, rb = SB / NB, K = by.size;
  let s2 = 0;
  for (const [sa, na, sb, nb] of by.values()) { const phi = (sb - rb * nb) / NB - (sa - ra * na) / NA; s2 += phi * phi; }
  const se = Math.sqrt((K / (K - 1)) * s2);
  const d = rb - ra;
  return { a: ra, b: rb, diff: d, lo: d - Z95 * se, hi: d + Z95 * se, se, seNaive: Math.sqrt(ra * (1 - ra) / NA + rb * (1 - rb) / NB), sessions: NA + NB };
}

// A rate per session with its user-clustered standard error (online.py's ratio_by_cluster).
export function ratioByCluster(rows: { user: number; y: number }[]): { rate: number; lo: number; hi: number; users: number } {
  const by = new Map<number, [number, number]>();
  let S = 0, N = 0;
  for (const r of rows) { const v = by.get(r.user) ?? [0, 0]; v[0] += r.y; v[1] += 1; by.set(r.user, v); S += r.y; N += 1; }
  const R = S / N, K = by.size, mN = N / K;
  let e2 = 0;
  for (const [s, n] of by.values()) e2 += (s - R * n) ** 2;
  const se = Math.sqrt(e2 / (K * (K - 1))) / mN;
  return { rate: R, lo: R - Z95 * se, hi: R + Z95 * se, users: K };
}

// Ranks from 0; values within 1e-9 of each other tie and share their average rank
// (online.py's avg_ranks).
export function avgRanks(v: number[], tol = 1e-9): number[] {
  const o = v.map((_, i) => i).sort((i, j) => v[i] - v[j] || i - j);
  const r = new Array<number>(v.length);
  for (let i = 0; i < o.length; ) {
    let j = i;
    while (j + 1 < o.length && v[o[j + 1]] - v[o[i]] <= tol) j++;
    for (let k = i; k <= j; k++) r[o[k]] = (i + j) / 2;
    i = j + 1;
  }
  return r;
}

// Spearman's rank correlation, the Pearson correlation of the average ranks, with the
// approximate 95% interval of online.py: Fisher's transform with standard error
// sqrt(1.06 / (n - 3)).
export function spearman(x: number[], y: number[]): { r: number; lo: number; hi: number } {
  const rx = avgRanks(x), ry = avgRanks(y), n = x.length, m = (n - 1) / 2;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxy += (rx[i] - m) * (ry[i] - m); sxx += (rx[i] - m) ** 2; syy += (ry[i] - m) ** 2; }
  const r = sxy / Math.sqrt(sxx * syy);
  const z = Math.atanh(Math.max(-0.999999, Math.min(0.999999, r))), se = Math.sqrt(1.06 / (n - 3));
  return { r, lo: Math.tanh(z - Z95 * se), hi: Math.tanh(z + Z95 * se) };
}

// Offline success rate per configuration: main design (simulated user U1), interrupted
// trials and the excluded tasks left out, mean of per-task means with a t interval over
// tasks; plus the rate per domain and its squared standard error (s_d^2 / n_d over the
// domain's tasks), for reweighting to the online mix (online.py's offline_by_config).
export interface Offline { rate: number; lo: number; hi: number; by: number[]; byVar: number[] }
export function offlineByConfig(tq: (q: number, df: number) => number, exclude: readonly string[] = []): Record<string, Offline> {
  const d = dataset("travel");
  const dom = new Map(d.tasks.rows.map((t) => [t.task, t.domain]));
  const drop = new Set(exclude);
  const out: Record<string, Offline> = {};
  for (const c of CONFIGS) {
    const per = new Map<string, number[]>();
    for (const r of d.trials.rows) if (r.system === c && r.user === "U1" && !r.infra_error && !drop.has(r.task)) { const a = per.get(r.task) ?? []; a.push(r.success); per.set(r.task, a); }
    const tasks = [...per.keys()].sort();
    const means = tasks.map((t) => mean(per.get(t)!));
    const n = means.length, mu = mean(means);
    const sd = Math.sqrt(sum(means.map((x) => (x - mu) ** 2)) / (n - 1));
    const half = tq(0.975, n - 1) * sd / Math.sqrt(n);
    const inDom = CATEGORIES.map((cat) => tasks.map((t, i) => (dom.get(t) === cat ? means[i] : NaN)).filter((x) => !Number.isNaN(x)));
    const by = inDom.map((xs) => mean(xs));
    const byVar = inDom.map((xs, k) => sum(xs.map((x) => (x - by[k]) ** 2)) / (xs.length - 1) / xs.length);
    out[c] = { rate: mu, lo: mu - half, hi: mu + half, by, byVar };
  }
  return out;
}
