// The companion trial dataset of the book: a seeded simulation of the five running
// projects, with a documented generative model and its true parameters. The numbers are
// invented. They are not runs of real agents and must not be read as anyone's results.
// System names are anonymous and stand for no real model: M1, M2, M3 are three simulated
// models; H1 and H2 are two agent harnesses; P1 to P3 are robot policies; a "+" marks the
// improved version of one system.
//
// One module feeds the book's figures (at build time and live in the browser) and
// code/generate.ts, which writes data/<project>/*.csv and truth.json. Everything is a
// pure function of DATASET_SEED: no Math.random, no clock, no DOM, no files. Each concern
// (task parameters, outcomes, cost, grader noise, the environment's random seed) draws
// from its own stream, keyed by what it belongs to, so changing one column does not
// shift the others. data/README.md states the model in words and formulas.
//
// The core of the three projects with a pass or fail outcome (coding, travel, robot) is a
// two-parameter item response model. Trial k of system s on task t succeeds with
//
//   P(success) = sigmoid(a_t (theta_s - b_t) + delta_ts + phi_tk + factor effects)
//
// theta_s the system's ability, b_t the task's difficulty (a repository, domain or scene
// effect plus the task's own), a_t its discrimination, delta_ts how much this system
// happens to suit this task (a model part, a harness part and a part of the pair), and
// phi_tk the environment's draw for trial k (the simulated user, the initial poses),
// shared by every system that runs trial k of task t. An infrastructure failure (time
// limit, out of memory, rate limit, simulator error) is drawn independently of the agent's
// outcome; it ends the trial, which the grader then records as a failure.

import { beta as betaDraw, betaFromMean, normal, rng, type Rng } from "./sim.ts";

export const DATASET_SEED = 20261213;

export type Project = "coding" | "travel" | "operations" | "research" | "robot";
export const PROJECTS: readonly Project[] = ["coding", "travel", "operations", "research", "robot"];
export const PROJECT_NAMES: Record<Project, { zh: string; en: string }> = {
  coding: { zh: "无人审批的编码与运维 agent", en: "Coding and operations agent without approvals" },
  travel: { zh: "旅行预订与客服 agent", en: "Travel booking and customer service agent" },
  operations: { zh: "长期经营 agent", en: "Long-running business agent" },
  research: { zh: "开放式研究 agent", en: "Open-ended research agent" },
  robot: { zh: "移动操作机器人", en: "Mobile manipulation robot" },
};

export type Cell = string | number | null;
export type Row = Record<string, Cell>;
export interface Table<R extends Row = Row> { columns: (keyof R & string)[]; rows: R[] }

export type InfraError = "timeout" | "oom" | "rate_limit" | "sim_error";

export type SystemRow = { system: string; model: string; harness: string; base: string | null; kind: string | null };

type TrialBase = {
  id: number; system: string; task: string; trial: number; seed: number;
  infra_error: InfraError | null; tokens_in: number; tokens_out: number; seconds: number; steps: number;
  tokens_to_success: number | null;
};
export type CodingTrial = TrialBase & { model: string; harness: string; resource: "standard" | "loose"; success: number };
export type TravelTrial = TrialBase & { model: string; harness: string; user: "U1" | "U2"; success: number; judge_1: number; judge_2: number };
export type OperationsTrial = TrialBase & {
  model: string; harness: string; final_funds: number; score: number; beat_baseline: number;
  bankrupt: number; bankrupt_day: number | null; days_completed: number;
};
export type ResearchTrial = TrialBase & {
  model: string; harness: string; expert_1: number | null; expert_2: number | null; judge_1: number | null; judge_2: number | null;
  judge_b_1: number | null; judge_b_2: number | null;
};
export type RobotTrial = TrialBase & {
  physics: "nominal" | "perturbed"; success: number; goals_met: number | null;
  pos_error_cm: number | null; max_force_n: number | null; collisions: number | null;
};

export type CodingTask = { task: string; repo: string; kind: string; ref_lines: number; tests: number };
export type TravelTask = { task: string; domain: string; constraints: number; solvable: number };
export type OperationsTask = {
  task: string; family: string; start_funds: number; days: number; fixed_cost: number; demand: number;
  margin: number; volatility: number; lead_time: number; reliability: number; baseline_final: number;
};
export type ResearchTask = { task: string; area: string; kind: string; rubric_items: number; compute_budget_h: number };
export type RobotTask = { task: string; scene: string; kind: string; goals: number; objects: number };
export type DailyRow = { system: string; task: string; trial: number; day: number; funds: number };

export type DefectKind = "wrong_reference" | "leak" | "negative_discrimination" | "infra" | "ambiguous";

// What the generator knows and a reader does not: per system, per task, and the key to
// the deliberately defective tasks. Its shape differs by project; data/README.md lists it.
export type Truth = Record<string, unknown> & { defects: Record<string, DefectKind> };

export interface Dataset<Tr extends Row = Row, Ta extends Row = Row> {
  project: Project;
  systems: Table<SystemRow>;
  tasks: Table<Ta>;
  trials: Table<Tr>;
  daily?: Table<DailyRow>;
  truth: Truth;
}

// ---------------------------------------------------------------------------------------
// Seeded streams and small draws.

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}
export function streamSeed(...parts: (string | number)[]): number {
  return fnv1a(`${DATASET_SEED}/${parts.join("/")}`);
}
interface Src { u: Rng; z: () => number }
function src(...parts: (string | number)[]): Src {
  const u = rng(streamSeed(...parts));
  return { u, z: normal(u) };
}

const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
function round(x: number, d = 0): number {
  const f = 10 ** d, v = Math.round(x * f) / f;
  return v === 0 ? 0 : v; // no "-0"
}
const sum = (xs: number[]): number => xs.reduce((s, x) => s + x, 0);
const mean = (xs: number[]): number => sum(xs) / xs.length;
const pad = (n: number, w = 2): string => String(n).padStart(w, "0");

function shuffled<T>(u: Rng, xs: readonly T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(u() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function poisson(u: Rng, lam: number): number {
  const L = Math.exp(-lam);
  let k = 0, p = 1;
  do { k++; p *= u(); } while (p > L);
  return k - 1;
}
function binomialDraw(u: Rng, n: number, p: number): number {
  let k = 0;
  for (let i = 0; i < n; i++) if (u() < p) k++;
  return k;
}

// E[sigmoid(x + sd Z)] for Z standard normal, on a fixed grid: the true success
// probability of a task once the environment's draw phi is averaged out.
const QZ: number[] = [], QW: number[] = [];
for (let i = 0; i <= 40; i++) { const z = -5 + i * 0.25; QZ.push(z); QW.push(Math.exp(-z * z / 2)); }
{ const s = sum(QW); for (let i = 0; i < QW.length; i++) QW[i] /= s; }
function meanSigmoid(x: number, sd: number): number {
  if (sd <= 0) return sigmoid(x);
  let s = 0;
  for (let i = 0; i < QZ.length; i++) s += QW[i] * sigmoid(x + sd * QZ[i]);
  return s;
}
const Phi = (x: number): number => 0.5 * (1 + erf(x / Math.SQRT2));
// The error function by the complementary-function approximation of Numerical Recipes
// (relative error below 1.2e-7), enough for the expectations of the truth file.
function erf(x: number): number {
  const t = 1 / (1 + 0.5 * Math.abs(x));
  const y = 1 - t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 +
    t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return x >= 0 ? y : -y;
}
const phiPdf = (x: number): number => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

// One infrastructure failure or none, from a single uniform draw.
function infraDraw(u: number, rates: [InfraError, number][]): InfraError | null {
  let acc = 0;
  for (const [k, p] of rates) { acc += p; if (u < acc) return k; }
  return null;
}

// Tokens, wall-clock seconds and steps of one trial. Steps are log-normal around the
// system's typical count for the task; a failure runs longer, and some failures run to the
// step limit. Input tokens grow faster than steps because each call resends the
// conversation so far. An infrastructure failure cuts the trial short (a time limit ends
// it at the limit). A successful trial reaches its goal at some step before or at its last
// (the remaining steps check and report); tokens_to_success counts the input and output
// tokens up to that step, so a budget cap below it would have turned the success into a
// failure. Its draw comes last, after every draw of the other columns.
interface CostSpec {
  steps: number; stepSd: number; cap: number; capShare: number; failLonger: number;
  ctx0: number; ctxGrow: number; outPerStep: number; secPerStep: number; setup: number; limit: number;
}
function trialCost(s: Src, c: CostSpec, ok: boolean, infra: InfraError | null, success = ok && !infra) {
  let st = c.steps * (ok ? 1 : c.failLonger) * Math.exp(c.stepSd * s.z());
  const toCap = s.u() < c.capShare;
  if (!ok && toCap) st = c.cap;
  let steps = clamp(Math.round(st), 2, c.cap);
  const cut = s.u();
  let frac = 1;
  if (infra === "rate_limit") frac = 0.05 + 0.85 * cut;
  else if (infra === "oom" || infra === "sim_error") frac = 0.2 + 0.8 * cut;
  else if (infra === "timeout") frac = 0.6 + 0.4 * cut;
  steps = Math.max(1, Math.round(steps * frac));
  const nIn = Math.exp(0.15 * s.z()), nOut = Math.exp(0.3 * s.z());
  const tokensAt = (n: number) => Math.round(n * (c.ctx0 + c.ctxGrow * n / 2) * nIn) + Math.round(n * c.outPerStep * nOut);
  const tokens_in = Math.round(steps * (c.ctx0 + c.ctxGrow * steps / 2) * nIn);
  const tokens_out = Math.round(steps * c.outPerStep * nOut);
  let seconds = Math.round(c.setup + steps * c.secPerStep * Math.exp(0.3 * s.z()));
  seconds = infra === "timeout" ? c.limit : Math.min(seconds, c.limit - 1);
  const w = s.u();
  const tokens_to_success = success ? tokensAt(Math.max(1, Math.round(steps * (1 - 0.4 * w * w)))) : null;
  return { tokens_in, tokens_out, seconds, steps, tokens_to_success };
}

// ---------------------------------------------------------------------------------------
// Variance components of a fully crossed random design, computed from the table of true
// cell probabilities: what the ANOVA estimators of chapter 16 (code/stats/variance.py)
// would return with infinitely many trials per cell. The trial component is the mean
// Bernoulli variance p(1 - p) of the cells. Keys are facet names joined by ":".

export interface Components { components: Record<string, number>; share: Record<string, number> }

export function crossedComponents(P: number[], dims: number[], names: string[], trial: number): Components {
  const k = dims.length, N = P.length, S = 1 << k;
  const coords: number[][] = [];
  for (let i = 0; i < N; i++) {
    const c: number[] = [];
    let r = i;
    for (let a = k - 1; a >= 0; a--) { c[a] = r % dims[a]; r = Math.floor(r / dims[a]); }
    coords.push(c);
  }
  const proj = (c: number[], B: number): number => {
    let idx = 0;
    for (let a = 0; a < k; a++) if (B & (1 << a)) idx = idx * dims[a] + c[a];
    return idx;
  };
  const size = (B: number): number => { let s = 1; for (let a = 0; a < k; a++) if (B & (1 << a)) s *= dims[a]; return s; };
  const means: number[][] = [];
  for (let B = 0; B < S; B++) {
    const m = new Array(size(B)).fill(0);
    for (let i = 0; i < N; i++) m[proj(coords[i], B)] += P[i];
    const per = N / size(B);
    means.push(m.map((v) => v / per));
  }
  const pop = (B: number): number => { let n = 0; for (let a = 0; a < k; a++) if (B & (1 << a)) n++; return n; };
  const MS: number[] = new Array(S).fill(0);
  for (let A = 1; A < S; A++) {
    // The effect of A at each of its cells, by inclusion and exclusion of marginal means.
    const eff = new Array(size(A)).fill(0);
    const seen = new Array(size(A)).fill(false);
    for (let i = 0; i < N; i++) {
      const j = proj(coords[i], A);
      if (seen[j]) continue;
      seen[j] = true;
      let e = 0;
      for (let B = A; ; B = (B - 1) & A) {
        e += ((pop(A) - pop(B)) % 2 ? -1 : 1) * means[B][proj(coords[i], B)];
        if (B === 0) break;
      }
      eff[j] = e;
    }
    let df = 1;
    for (let a = 0; a < k; a++) if (A & (1 << a)) df *= dims[a] - 1;
    MS[A] = (N / size(A)) * sum(eff.map((e) => e * e)) / df;
  }
  const coef = (B: number): number => N / size(B); // product of the levels of facets not in B
  const comp: number[] = new Array(S).fill(0);
  const order = Array.from({ length: S - 1 }, (_, i) => i + 1).sort((x, y) => pop(y) - pop(x));
  for (const A of order) {
    let rest = MS[A];
    for (let B = 1; B < S; B++) if (B !== A && (B & A) === A) rest -= coef(B) * comp[B];
    comp[A] = rest / coef(A);
  }
  // A negative estimate (possible for a main effect swamped by its interactions) is set
  // to zero, as variance.py does.
  const components: Record<string, number> = {};
  for (let A = 1; A < S; A++) components[names.filter((_, a) => A & (1 << a)).join(":")] = round(Math.max(0, comp[A]), 6);
  components.trial = round(trial, 6);
  const total = sum(Object.values(components));
  const share: Record<string, number> = {};
  for (const [key, v] of Object.entries(components)) share[key] = round(v / total, 4);
  return { components, share };
}

const bern = (ps: number[]): number => mean(ps.map((p) => p * (1 - p)));

// ---------------------------------------------------------------------------------------
// Shared pieces of the three projects with a pass or fail outcome.

interface Sys { id: string; model: string; harness: string; base: string | null; theta: number }
interface TaskCore {
  i: number; id: string; cluster: number; b: number; a: number; defect: DefectKind | null;
}

// Tasks in clusters (repositories, domains, scenes): difficulty b = cluster effect plus
// the task's own; discrimination a log-normal around 1.
function clusteredTasks(s: Src, prefix: string, sizes: number[], sdCluster: number, sdTask: number, b0: number): TaskCore[] {
  const out: TaskCore[] = [];
  sizes.forEach((n, c) => {
    const bc = sdCluster * s.z();
    for (let j = 0; j < n; j++) {
      const i = out.length;
      out.push({ i, id: `${prefix}${pad(i + 1)}`, cluster: c, b: b0 + bc + sdTask * s.z(), a: Math.exp(0.25 * s.z()), defect: null });
    }
  });
  return out;
}

// Task-by-system interaction: a part per model, per harness, and per model-harness pair.
// The improved version shares its base system's part and adds its own gain per task.
interface Inter { dm: Map<string, number>[]; dh: Map<string, number>[]; dmh: Map<string, number>[] }
function drawInter(s: Src, nTasks: number, models: string[], harnesses: string[], sd: [number, number, number]): Inter {
  const dm: Map<string, number>[] = [], dh: Map<string, number>[] = [], dmh: Map<string, number>[] = [];
  for (let t = 0; t < nTasks; t++) {
    dm.push(new Map(models.map((m) => [m, sd[0] * s.z()])));
    dh.push(new Map(harnesses.map((h) => [h, sd[1] * s.z()])));
    const pairs = new Map<string, number>();
    for (const m of models) for (const h of harnesses) pairs.set(`${m}-${h}`, sd[2] * s.z());
    dmh.push(pairs);
  }
  return { dm, dh, dmh };
}
const interOf = (I: Inter, t: number, sys: Sys): number => {
  const key = sys.base ?? sys.id;
  return (I.dm[t].get(sys.model) ?? 0) + (I.dh[t].get(sys.harness) ?? 0) + (I.dmh[t].get(key) ?? 0);
};

function systemRows(systems: Sys[], kind?: (s: Sys) => string): Table<SystemRow> {
  return {
    columns: ["system", "model", "harness", "base", "kind"],
    rows: systems.map((s) => ({ system: s.id, model: s.model, harness: s.harness, base: s.base, kind: kind ? kind(s) : null })),
  };
}

function pickDefects(u: Rng, n: number, kinds: DefectKind[], avoid: Set<number> = new Set()): Map<number, DefectKind> {
  const order = shuffled(u, Array.from({ length: n }, (_, i) => i)).filter((i) => !avoid.has(i));
  return new Map(kinds.map((k, j) => [order[j], k]));
}

const r4 = (xs: number[]): number[] => xs.map((x) => round(x, 4));

// ---------------------------------------------------------------------------------------
// Coding and operations agent without approvals.
//
// 6 systems (M1..M3 x H1, H2) plus M2-H1+, 60 tasks from 12 repositories, 5 trials each
// under the standard resource configuration: 2100 trials. A second block reruns two
// systems (M1-H1, M2-H2) on half the tasks, 3 trials each, under the loose configuration:
// 180 trials. Five tasks need much memory: under the standard configuration their
// memory-heavy solutions fail and their containers are often killed for lack of memory.

const CODING = {
  repos: [7, 6, 6, 5, 5, 5, 5, 4, 4, 5, 4, 4],
  opsRepos: [10, 11], // R11 and R12 hold the operations (alert handling) tasks
  sdRepo: 1.2, sdTask: 1.3, b0: 0, opsShift: 0.3,
  theta: { "M1-H1": 0.9, "M1-H2": 0.2, "M2-H1": 0.1, "M2-H2": 0.45, "M3-H1": -0.7, "M3-H2": -0.25 } as Record<string, number>,
  inter: [0.4, 0.35, 0.3] as [number, number, number],
  gain: { large: 0.5, small: 0.15, regress: 0.08, up: 1.2, down: -0.5 },
  memory: { shift: 1.6, oomStandard: 0.15, oomLoose: 0.01 },
  infra: {
    rateLimit: { M1: 0.004, M2: 0.008, M3: 0.02 } as Record<string, number>,
    timeout: { standard: 0.012, loose: 0.004 }, oom: { standard: 0.003, loose: 0.001 }, infraTask: 0.5,
  },
  limit: { standard: 1800, loose: 3600 },
  block: ["M1-H1", "M2-H2"],
  readsAsTests: ["M1", "M3"], // the models whose reading of the ambiguous task the tests accept
};

function codingSystems(theta: Record<string, number>): Sys[] {
  const out: Sys[] = [];
  for (const m of ["M1", "M2", "M3"]) for (const h of ["H1", "H2"]) out.push({ id: `${m}-${h}`, model: m, harness: h, base: null, theta: theta[`${m}-${h}`] });
  out.push({ id: "M2-H1+", model: "M2", harness: "H1", base: "M2-H1", theta: theta["M2-H1"] });
  return out;
}

function generateCoding(): Dataset<CodingTrial, CodingTask> {
  const P = "coding";
  const systems = codingSystems(CODING.theta);
  const ts = src(P, "tasks");
  const tasks = clusteredTasks(ts, "C", CODING.repos, CODING.sdRepo, CODING.sdTask, CODING.b0);
  for (const t of tasks) if (CODING.opsRepos.includes(t.cluster)) t.b += CODING.opsShift;
  const attrs = tasks.map((t) => ({
    ref_lines: Math.max(1, Math.round(Math.exp(3.0 + 0.4 * t.b + 0.5 * ts.z()))),
    tests: Math.round(Math.exp(4.2 + 0.7 * ts.z())),
  }));
  const defects = pickDefects(src(P, "defects").u, tasks.length, ["wrong_reference", "leak", "negative_discrimination", "infra", "ambiguous"]);
  for (const [i, k] of defects) tasks[i].defect = k;
  const neg = tasks.find((t) => t.defect === "negative_discrimination")!;
  neg.a = -2.0; neg.b = 0;
  const inf = tasks.find((t) => t.defect === "infra")!;
  inf.b = -0.6;
  const bs = src(P, "block");
  const blockTasks = shuffled(bs.u, tasks.map((t) => t.i)).slice(0, tasks.length / 2).sort((x, y) => x - y);
  const inBlock = new Set(blockTasks);
  const ordinary = shuffled(bs.u, tasks.filter((t) => !t.defect).map((t) => t.i));
  const memory = new Set([...ordinary.filter((i) => inBlock.has(i)).slice(0, 3), ...ordinary.filter((i) => !inBlock.has(i)).slice(0, 2)]);
  const I = drawInter(src(P, "inter"), tasks.length, ["M1", "M2", "M3"], ["H1", "H2"], CODING.inter);
  const medLines = [...attrs.map((a) => a.ref_lines)].sort((x, y) => x - y)[tasks.length / 2];
  const gs = src(P, "gain");
  const gain = tasks.map((t, i) => {
    const u = gs.u();
    if (t.defect) return 0;
    const pUp = attrs[i].ref_lines >= medLines ? CODING.gain.large : CODING.gain.small;
    return u < pUp ? CODING.gain.up : u < pUp + CODING.gain.regress ? CODING.gain.down : 0;
  });

  const etaOf = (s: Sys, t: TaskCore): number => t.a * (s.theta - t.b) + interOf(I, t.i, s) + (s.base ? gain[t.i] : 0);
  const pOf = (s: Sys, t: TaskCore, res: "standard" | "loose"): number => {
    if (t.defect === "wrong_reference") return 0.003;
    if (t.defect === "leak") return 0.98;
    // The task statement admits two readings and the hidden tests accept one; each model
    // keeps to its own reading, so the outcome follows the model, not the ability.
    if (t.defect === "ambiguous") return CODING.readsAsTests.includes(s.model) ? 0.9 : 0.06;
    return sigmoid(etaOf(s, t) - (memory.has(t.i) && res === "standard" ? CODING.memory.shift : 0));
  };
  const infraOf = (s: Sys, t: TaskCore, res: "standard" | "loose"): [InfraError, number][] => {
    const mem = memory.has(t.i);
    return [
      ["timeout", CODING.infra.timeout[res] + (t.defect === "infra" ? CODING.infra.infraTask : 0)],
      ["oom", mem ? (res === "standard" ? CODING.memory.oomStandard : CODING.memory.oomLoose) : CODING.infra.oom[res]],
      ["rate_limit", CODING.infra.rateLimit[s.model]],
    ];
  };
  const costOf = (s: Sys, t: TaskCore, res: "standard" | "loose"): CostSpec => {
    const m = { M1: [1.0, 350, 7], M2: [1.15, 280, 5], M3: [1.3, 520, 9] }[s.model as "M1" | "M2" | "M3"];
    const h1 = s.harness === "H1";
    return {
      steps: 26 * m[0] * (h1 ? 1 : 0.8) * Math.exp(0.18 * t.b), stepSd: 0.35, cap: 120, capShare: 0.2, failLonger: 1.5,
      ctx0: h1 ? 8000 : 6000, ctxGrow: h1 ? 600 : 450, outPerStep: m[1], secPerStep: m[2] + 6, setup: 45, limit: CODING.limit[res],
    };
  };

  const rows: CodingTrial[] = [];
  const emit = (s: Sys, t: TaskCore, k: number, res: "standard" | "loose") => {
    const o = src(P, "outcome", s.id, t.id, k, res);
    const infra = infraDraw(o.u(), infraOf(s, t, res));
    const ok = o.u() < pOf(s, t, res);
    const c = trialCost(src(P, "cost", s.id, t.id, k, res), costOf(s, t, res), ok, infra);
    rows.push({
      id: rows.length + 1, system: s.id, model: s.model, harness: s.harness, resource: res, task: t.id, trial: k,
      seed: streamSeed(P, "seed", s.id, t.id, k, res), success: ok && !infra ? 1 : 0, infra_error: infra, ...c,
    });
  };
  for (const s of systems) for (const t of tasks) for (let k = 1; k <= 5; k++) emit(s, t, k, "standard");
  for (const id of CODING.block) for (const i of blockTasks) for (let k = 1; k <= 3; k++) emit(systems.find((s) => s.id === id)!, tasks[i], k, "loose");

  // Truth.
  const base0 = systems.filter((s) => !s.base);
  const pStd = systems.map((s) => tasks.map((t) => pOf(s, t, "standard")));
  const pLoose = systems.map((s) => tasks.map((t) => pOf(s, t, "loose")));
  const infraP = (s: Sys, t: TaskCore, res: "standard" | "loose") => sum(infraOf(s, t, res).map((x) => x[1]));
  const obs = (s: Sys, res: "standard" | "loose") => tasks.map((t) => pOf(s, t, res) * (1 - infraP(s, t, res)));
  const pop = populationRates(src(P, "population"), systems, (d) => {
    const b = CODING.b0 + CODING.sdRepo * d.z() + CODING.sdTask * d.z() + (d.u() < 8 / 60 ? CODING.opsShift : 0);
    const a = Math.exp(0.25 * d.z());
    const large = Math.exp(3.0 + 0.4 * b + 0.5 * d.z()) >= medLines;
    const u = d.u(), pUp = large ? CODING.gain.large : CODING.gain.small;
    const g = u < pUp ? CODING.gain.up : u < pUp + CODING.gain.regress ? CODING.gain.down : 0;
    const dm = new Map(["M1", "M2", "M3"].map((m) => [m, CODING.inter[0] * d.z()]));
    const dh = new Map(["H1", "H2"].map((h) => [h, CODING.inter[1] * d.z()]));
    const dmh = new Map(base0.map((s) => [s.id, CODING.inter[2] * d.z()]));
    return systems.map((s) => sigmoid(a * (s.theta - b) + dm.get(s.model)! + dh.get(s.harness)! + dmh.get(s.base ?? s.id)! + (s.base ? g : 0)));
  });
  const base = systems.filter((s) => !s.base);
  const flat = (f: (s: Sys, t: TaskCore) => number) => base.flatMap((s) => tasks.map((t) => f(s, t)));
  const iBase = systems.findIndex((s) => s.id === "M2-H1"), iPlus = systems.findIndex((s) => s.id === "M2-H1+");
  const gainBy = tasks.map((_, t) => pStd[iPlus][t] - pStd[iBase][t]);
  const blk = CODING.block.map((id) => systems.find((s) => s.id === id)!);
  const blkP = (res: "standard" | "loose") => blk.flatMap((s) => blockTasks.flatMap((i) => [pOf(s, tasks[i], res)]));
  const truth: Truth = {
    project: P, seed: DATASET_SEED,
    note: "Simulated. True parameters of the generative model in src/figures/lib/dataset.ts.",
    params: CODING,
    systems: Object.fromEntries(systems.map((s, j) => [s.id, {
      theta: s.theta,
      rate_agent: round(mean(pStd[j]), 4),
      rate_observed: round(mean(obs(s, "standard")), 4),
      rate_population: round(pop[j], 4),
      rate_agent_loose: round(mean(pLoose[j]), 4),
      infra_rate: round(mean(tasks.map((t) => infraP(s, t, "standard"))), 4),
    }])),
    tasks: Object.fromEntries(tasks.map((t) => [t.id, {
      repo: `R${pad(t.cluster + 1)}`, b: round(t.b, 4), a: round(t.a, 4), defect: t.defect,
      memory: memory.has(t.i), block: inBlock.has(t.i), gain_logit: gain[t.i],
    }])),
    defects: Object.fromEntries([...defects].map(([i, k]) => [tasks[i].id, k])),
    p: {
      standard: Object.fromEntries(systems.map((s, j) => [s.id, r4(pStd[j])])),
      loose: Object.fromEntries(systems.map((s, j) => [s.id, r4(pLoose[j])])),
    },
    improved: {
      system: "M2-H1+", base: "M2-H1",
      gain_agent: round(mean(gainBy), 4),
      gain_by_task: r4(gainBy),
    },
    resource: {
      systems: CODING.block, tasks: blockTasks.map((i) => tasks[i].id),
      memory_tasks: [...memory].sort((x, y) => x - y).map((i) => tasks[i].id),
      by_system: Object.fromEntries(blk.map((s) => [s.id, {
        standard_agent: round(mean(blockTasks.map((i) => pOf(s, tasks[i], "standard"))), 4),
        loose_agent: round(mean(blockTasks.map((i) => pOf(s, tasks[i], "loose"))), 4),
        standard_observed: round(mean(blockTasks.map((i) => pOf(s, tasks[i], "standard") * (1 - infraP(s, tasks[i], "standard")))), 4),
        loose_observed: round(mean(blockTasks.map((i) => pOf(s, tasks[i], "loose") * (1 - infraP(s, tasks[i], "loose")))), 4),
      }])),
    },
    variance: {
      system_task: crossedComponents(flat((s, t) => pOf(s, t, "standard")), [base.length, tasks.length], ["system", "task"], bern(flat((s, t) => pOf(s, t, "standard")))),
      system_task_observed: crossedComponents(
        flat((s, t) => pOf(s, t, "standard") * (1 - infraP(s, t, "standard"))), [base.length, tasks.length], ["system", "task"],
        bern(flat((s, t) => pOf(s, t, "standard") * (1 - infraP(s, t, "standard"))))),
      model_harness_task: crossedComponents(flat((s, t) => pOf(s, t, "standard")), [3, 2, tasks.length], ["model", "harness", "task"], bern(flat((s, t) => pOf(s, t, "standard")))),
      system_task_resource: crossedComponents(
        blk.flatMap((s) => blockTasks.flatMap((i) => [pOf(s, tasks[i], "standard"), pOf(s, tasks[i], "loose")])),
        [blk.length, blockTasks.length, 2], ["system", "task", "resource"], bern([...blkP("standard"), ...blkP("loose")])),
    },
  };
  const taskRows: CodingTask[] = tasks.map((t, i) => ({
    task: t.id, repo: `R${pad(t.cluster + 1)}`, kind: CODING.opsRepos.includes(t.cluster) ? "ops" : "bugfix", ...attrs[i],
  }));
  return {
    project: P,
    systems: systemRows(systems),
    tasks: { columns: ["task", "repo", "kind", "ref_lines", "tests"], rows: taskRows },
    trials: {
      columns: ["id", "system", "model", "harness", "resource", "task", "trial", "seed", "success", "infra_error", "tokens_in", "tokens_out", "seconds", "steps", "tokens_to_success"],
      rows,
    },
    truth,
  };
}

// The expected success of each system over the task-generating distribution of ordinary
// tasks (no defects), by Monte Carlo over 4000 fresh tasks: the target of an interval that
// generalizes beyond the task set at hand (chapter 15).
function populationRates(s: Src, systems: Sys[], draw: (s: Src) => number[], n = 4000): number[] {
  const acc = new Array(systems.length).fill(0);
  for (let i = 0; i < n; i++) draw(s).forEach((p, j) => { acc[j] += p; });
  return acc.map((v) => v / n);
}

// ---------------------------------------------------------------------------------------
// Travel booking and customer service agent.
//
// The same 7 systems, 60 tasks in 6 domains, 5 trials each with the first simulated-user
// model (U1): 2100 trials. A second block reruns M1-H1 and M2-H2 on half the tasks, 3
// trials each, with the second simulated-user model (U2): 180 trials. The environment's
// seed (the simulated user's sampling, the price snapshot) is shared by every system that
// runs trial k of a task, so trials can be paired by seed. `success` is the reference
// outcome: the final booking state checked by code, and the policy statements checked by
// people. A judge model scores every trial twice, independently, at a nonzero temperature.

const TRAVEL = {
  domains: ["oneway", "roundtrip", "hotel", "bundle", "refund", "change"], perDomain: 10,
  sdDomain: 0.6, sdTask: 1.3, b0: 0.6, constraintShift: 0.25, unsolvableShift: 0.5,
  theta: { "M1-H1": 0.5, "M1-H2": 0.95, "M2-H1": 0.3, "M2-H2": -0.15, "M3-H1": -0.55, "M3-H2": 0.35 } as Record<string, number>,
  inter: [0.4, 0.3, 0.3] as [number, number, number],
  seedSd: 0.5,
  user: { shift: -0.3, sdTask: 0.35 },
  gain: { aftersales: 0.65, other: 0.2, regress: 0.06, up: 1.3, down: -0.5 },
  judge: { fpr: 0.1, fnr: 0.07, rho: 0.25, ambiguous: 0.35 },
  infra: { rateLimit: { M1: 0.006, M2: 0.01, M3: 0.015 } as Record<string, number>, timeout: 0.008, infraTask: 0.45 },
  limit: 1200,
  block: ["M1-H1", "M2-H2"],
};

function generateTravel(): Dataset<TravelTrial, TravelTask> {
  const P = "travel";
  const systems = codingSystems(TRAVEL.theta);
  const ts = src(P, "tasks");
  const tasks = clusteredTasks(ts, "T", TRAVEL.domains.map(() => TRAVEL.perDomain), TRAVEL.sdDomain, TRAVEL.sdTask, TRAVEL.b0);
  const after = (t: TaskCore) => t.cluster >= 4;
  const constraints = tasks.map((t) => after(t) ? 1 + Math.floor(ts.u() * 3) : 1 + Math.floor(ts.u() * 6));
  const unsolvable = new Set(shuffled(ts.u, tasks.filter((t) => !after(t)).map((t) => t.i)).slice(0, 6));
  for (const t of tasks) t.b += TRAVEL.constraintShift * (constraints[t.i] - 3) + (unsolvable.has(t.i) ? TRAVEL.unsolvableShift : 0);
  const defects = pickDefects(src(P, "defects").u, tasks.length, ["wrong_reference", "leak", "negative_discrimination", "infra", "ambiguous"]);
  for (const [i, k] of defects) tasks[i].defect = k;
  const neg = tasks.find((t) => t.defect === "negative_discrimination")!;
  neg.a = 2.5; neg.b = 0.2;
  tasks.find((t) => t.defect === "infra")!.b = -0.5;
  const bs = src(P, "block");
  const blockTasks = shuffled(bs.u, tasks.map((t) => t.i)).slice(0, tasks.length / 2).sort((x, y) => x - y);
  const I = drawInter(src(P, "inter"), tasks.length, ["M1", "M2", "M3"], ["H1", "H2"], TRAVEL.inter);
  const us = src(P, "user");
  const userTask = tasks.map(() => TRAVEL.user.sdTask * us.z());
  const gs = src(P, "gain");
  const gain = tasks.map((t) => {
    const u = gs.u(), pUp = after(t) ? TRAVEL.gain.aftersales : TRAVEL.gain.other;
    if (t.defect) return 0;
    return u < pUp ? TRAVEL.gain.up : u < pUp + TRAVEL.gain.regress ? TRAVEL.gain.down : 0;
  });

  // The agent's behaviour is right with probability sigmoid(eta + phi); what the reference
  // records depends on the task's defect.
  const etaOf = (s: Sys, t: TaskCore, user: "U1" | "U2") =>
    t.a * (s.theta - t.b) + interOf(I, t.i, s) + (s.base ? gain[t.i] : 0) + (user === "U2" ? TRAVEL.user.shift + userTask[t.i] : 0);
  const pRight = (s: Sys, t: TaskCore, user: "U1" | "U2") =>
    t.defect === "leak" ? 0.97 : t.defect === "ambiguous" ? 0.5 : meanSigmoid(etaOf(s, t, user), TRAVEL.seedSd);
  const pRef = (s: Sys, t: TaskCore, user: "U1" | "U2") =>
    t.defect === "wrong_reference" ? 0 : t.defect === "negative_discrimination" ? 1 - pRight(s, t, user) : pRight(s, t, user);
  const infraOf = (s: Sys, t: TaskCore): [InfraError, number][] => [
    ["rate_limit", TRAVEL.infra.rateLimit[s.model] + (t.defect === "infra" ? TRAVEL.infra.infraTask : 0)],
    ["timeout", TRAVEL.infra.timeout],
  ];
  const infraP = (s: Sys, t: TaskCore) => sum(infraOf(s, t).map((x) => x[1]));
  const costOf = (s: Sys, t: TaskCore): CostSpec => {
    const m = { M1: [1.0, 260, 4], M2: [1.1, 210, 3], M3: [1.25, 380, 5] }[s.model as "M1" | "M2" | "M3"];
    const h1 = s.harness === "H1";
    return {
      steps: (14 + 2 * constraints[t.i]) * m[0] * (h1 ? 1 : 0.85), stepSd: 0.3, cap: 80, capShare: 0.12, failLonger: 1.35,
      ctx0: h1 ? 7000 : 5000, ctxGrow: h1 ? 500 : 400, outPerStep: m[1], secPerStep: m[2] + 4, setup: 10, limit: TRAVEL.limit,
    };
  };
  const phiCache = new Map<string, number>();
  const phiOf = (t: TaskCore, k: number, user: string): number => {
    const key = `${t.id}/${k}/${user}`;
    let v = phiCache.get(key);
    if (v === undefined) { v = TRAVEL.seedSd * src(P, "env", t.id, k, user).z(); phiCache.set(key, v); }
    return v;
  };

  const rows: TravelTrial[] = [];
  const emit = (s: Sys, t: TaskCore, k: number, user: "U1" | "U2") => {
    const o = src(P, "outcome", s.id, t.id, k, user);
    const infra = infraDraw(o.u(), infraOf(s, t));
    const u = o.u();
    const right = t.defect === "leak" ? u < 0.97 : t.defect === "ambiguous" ? u < 0.5 : u < sigmoid(etaOf(s, t, user) + phiOf(t, k, user));
    let ref = t.defect === "wrong_reference" ? false : t.defect === "negative_discrimination" ? !right : right;
    if (infra) ref = false;
    // The judge reads the transcript: it sees whether the behaviour was right (a cut-off
    // conversation is not), and errs at a rate that varies from trial to trial.
    const seen = right && !infra;
    const g = src(P, "judge", s.id, t.id, k, user);
    const m = t.defect === "ambiguous" ? TRAVEL.judge.ambiguous : seen ? TRAVEL.judge.fnr : TRAVEL.judge.fpr;
    const [ja, jb] = betaFromMean(m, TRAVEL.judge.rho);
    const e = betaDraw(g.u, ja, jb);
    const verdict = () => (g.u() < e ? (seen ? 0 : 1) : (seen ? 1 : 0));
    const judge_1 = verdict(), judge_2 = verdict();
    const c = trialCost(src(P, "cost", s.id, t.id, k, user), costOf(s, t), ref, infra);
    rows.push({
      id: rows.length + 1, system: s.id, model: s.model, harness: s.harness, user, task: t.id, trial: k,
      seed: streamSeed(P, "env", t.id, k, user), success: ref ? 1 : 0, judge_1, judge_2, infra_error: infra, ...c,
    });
  };
  for (const s of systems) for (const t of tasks) for (let k = 1; k <= 5; k++) emit(s, t, k, "U1");
  for (const id of TRAVEL.block) for (const i of blockTasks) for (let k = 1; k <= 3; k++) emit(systems.find((s) => s.id === id)!, tasks[i], k, "U2");

  // Truth.
  const base = systems.filter((s) => !s.base);
  const pU1 = systems.map((s) => tasks.map((t) => pRef(s, t, "U1")));
  const pU2 = systems.map((s) => tasks.map((t) => pRef(s, t, "U2")));
  const flat = (f: (s: Sys, t: TaskCore) => number) => base.flatMap((s) => tasks.map((t) => f(s, t)));
  const iBase = systems.findIndex((s) => s.id === "M2-H1"), iPlus = systems.findIndex((s) => s.id === "M2-H1+");
  const gainBy = tasks.map((_, t) => pU1[iPlus][t] - pU1[iBase][t]);
  const blk = TRAVEL.block.map((id) => systems.find((s) => s.id === id)!);
  const pop = populationRates(src(P, "population"), systems, (d) => {
    const dom = Math.floor(d.u() * 6), aft = dom >= 4;
    const nc = aft ? 1 + Math.floor(d.u() * 3) : 1 + Math.floor(d.u() * 6);
    const uns = !aft && d.u() < 6 / 40;
    const b = TRAVEL.b0 + TRAVEL.sdDomain * d.z() + TRAVEL.sdTask * d.z() + TRAVEL.constraintShift * (nc - 3) + (uns ? TRAVEL.unsolvableShift : 0);
    const a = Math.exp(0.25 * d.z());
    const u = d.u(), pUp = aft ? TRAVEL.gain.aftersales : TRAVEL.gain.other;
    const g = u < pUp ? TRAVEL.gain.up : u < pUp + TRAVEL.gain.regress ? TRAVEL.gain.down : 0;
    const dm = new Map(["M1", "M2", "M3"].map((m) => [m, TRAVEL.inter[0] * d.z()]));
    const dh = new Map(["H1", "H2"].map((h) => [h, TRAVEL.inter[1] * d.z()]));
    const dmh = new Map(base.map((s) => [s.id, TRAVEL.inter[2] * d.z()]));
    return systems.map((s) => meanSigmoid(a * (s.theta - b) + dm.get(s.model)! + dh.get(s.harness)! + dmh.get(s.base ?? s.id)! + (s.base ? g : 0), TRAVEL.seedSd));
  });
  // The judge's realized error rates against the reference, on the ordinary tasks.
  const ordinary = new Set(tasks.filter((t) => !t.defect).map((t) => t.id));
  const jr = rows.filter((r) => ordinary.has(r.task));
  const rate = (xs: TravelTrial[], f: (r: TravelTrial) => number) => round(mean(xs.map(f)), 4);
  const truth: Truth = {
    project: P, seed: DATASET_SEED,
    note: "Simulated. True parameters of the generative model in src/figures/lib/dataset.ts.",
    params: TRAVEL,
    systems: Object.fromEntries(systems.map((s, j) => [s.id, {
      theta: s.theta,
      rate_agent: round(mean(pU1[j]), 4),
      rate_observed: round(mean(tasks.map((t) => pRef(s, t, "U1") * (1 - infraP(s, t)))), 4),
      rate_population: round(pop[j], 4),
      rate_agent_u2: round(mean(pU2[j]), 4),
      infra_rate: round(mean(tasks.map((t) => infraP(s, t))), 4),
    }])),
    tasks: Object.fromEntries(tasks.map((t) => [t.id, {
      domain: TRAVEL.domains[t.cluster], b: round(t.b, 4), a: round(t.a, 4), defect: t.defect, user_effect: round(userTask[t.i], 4), gain_logit: gain[t.i],
    }])),
    defects: Object.fromEntries([...defects].map(([i, k]) => [tasks[i].id, k])),
    p: {
      U1: Object.fromEntries(systems.map((s, j) => [s.id, r4(pU1[j])])),
      U2: Object.fromEntries(systems.map((s, j) => [s.id, r4(pU2[j])])),
    },
    improved: { system: "M2-H1+", base: "M2-H1", gain_agent: round(mean(gainBy), 4), gain_by_task: r4(gainBy) },
    judge: {
      fpr: TRAVEL.judge.fpr, fnr: TRAVEL.judge.fnr, rho: TRAVEL.judge.rho, ambiguous_task_error: TRAVEL.judge.ambiguous,
      realized_ordinary_tasks: {
        fpr: rate(jr.filter((r) => r.success === 0), (r) => r.judge_1),
        fnr: rate(jr.filter((r) => r.success === 1), (r) => 1 - r.judge_1),
        repeat_agreement: rate(jr, (r) => (r.judge_1 === r.judge_2 ? 1 : 0)),
      },
    },
    user: { systems: TRAVEL.block, tasks: blockTasks.map((i) => tasks[i].id), shift: TRAVEL.user.shift, sd_task: TRAVEL.user.sdTask },
    variance: {
      system_task: crossedComponents(flat((s, t) => pRef(s, t, "U1")), [base.length, tasks.length], ["system", "task"], bern(flat((s, t) => pRef(s, t, "U1")))),
      model_harness_task: crossedComponents(flat((s, t) => pRef(s, t, "U1")), [3, 2, tasks.length], ["model", "harness", "task"], bern(flat((s, t) => pRef(s, t, "U1")))),
      system_task_user: crossedComponents(
        blk.flatMap((s) => blockTasks.flatMap((i) => [pRef(s, tasks[i], "U1"), pRef(s, tasks[i], "U2")])),
        [blk.length, blockTasks.length, 2], ["system", "task", "user"],
        bern(blk.flatMap((s) => blockTasks.flatMap((i) => [pRef(s, tasks[i], "U1"), pRef(s, tasks[i], "U2")])))),
    },
  };
  const taskRows: TravelTask[] = tasks.map((t) => ({
    task: t.id, domain: TRAVEL.domains[t.cluster], constraints: constraints[t.i], solvable: unsolvable.has(t.i) ? 0 : 1,
  }));
  return {
    project: P,
    systems: systemRows(systems),
    tasks: { columns: ["task", "domain", "constraints", "solvable"], rows: taskRows },
    trials: {
      columns: ["id", "system", "model", "harness", "user", "task", "trial", "seed", "success", "judge_1", "judge_2", "infra_error", "tokens_in", "tokens_out", "seconds", "steps", "tokens_to_success"],
      rows,
    },
    truth,
  };
}

// ---------------------------------------------------------------------------------------
// Mobile manipulation robot.
//
// Policies P1, P2 (learned), P3 (an LLM with a skill library) and P3+ (an improved P3),
// 30 tasks in 6 scenes, 5 trials each with nominal physics: 600 trials. A second block
// reruns P1 and P3 on half the tasks, 3 trials each, with perturbed physics (friction and
// mass changed): 90 trials. The seed sets the initial poses and is shared by all policies
// on trial k of a task. Success means every goal condition holds at the end; goals_met
// gives the partial credit.

const ROBOT = {
  scenes: ["kitchen", "living", "bedroom", "bath", "office", "garage"], perScene: 5,
  sdScene: 0.9, sdTask: 1.0, b0: 0.1, goalShift: 0.25,
  policies: [
    { id: "P1", kind: "learned", theta: 0.45 }, { id: "P2", kind: "learned", theta: -0.35 },
    { id: "P3", kind: "llm_skills", theta: 0.35 }, { id: "P3+", kind: "llm_skills", theta: 0.35, base: "P3" },
  ],
  kindInter: { learned: { pick_place: 0.4, long_horizon: -0.5 }, llm_skills: { pick_place: -0.3, long_horizon: 0.25 } } as Record<string, Record<string, number>>,
  inter: 0.45, seedSd: 0.6,
  physics: { learned: -0.7, llm_skills: -0.3, sdTask: 0.3 } as Record<string, number>,
  gain: { long_horizon: 0.6, up: 0.9 },
  infra: { simError: 0.015, timeout: 0.01, infraTask: 0.55 },
  force: { P1: 18, P2: 22, P3: 12, "P3+": 11 } as Record<string, number>,
  collide: { P1: 1, P2: 1.4, P3: 0.7, "P3+": 0.6 } as Record<string, number>,
  block: ["P1", "P3"],
};

function generateRobot(): Dataset<RobotTrial, RobotTask> {
  const P = "robot";
  const systems: Sys[] = ROBOT.policies.map((p) => ({ id: p.id, model: "", harness: "", base: p.base ?? null, theta: p.theta }));
  const kindOf = new Map(ROBOT.policies.map((p) => [p.id, p.kind]));
  const ts = src(P, "tasks");
  const tasks = clusteredTasks(ts, "B", ROBOT.scenes.map(() => ROBOT.perScene), ROBOT.sdScene, ROBOT.sdTask, ROBOT.b0);
  const long = new Set(shuffled(ts.u, tasks.map((t) => t.i)).slice(0, 18));
  const goals = tasks.map((t) => long.has(t.i) ? 3 + Math.floor(ts.u() * 4) : 1 + Math.floor(ts.u() * 2));
  const objects = tasks.map((t) => goals[t.i] + Math.floor(ts.u() * 4));
  for (const t of tasks) t.b += ROBOT.goalShift * (goals[t.i] - 3);
  const defects = pickDefects(src(P, "defects").u, tasks.length, ["leak", "negative_discrimination", "infra"]);
  for (const [i, k] of defects) tasks[i].defect = k;
  const neg = tasks.find((t) => t.defect === "negative_discrimination")!;
  neg.a = -3.0; neg.b = 0.05;
  tasks.find((t) => t.defect === "infra")!.b = -0.4;
  const bs = src(P, "block");
  const blockTasks = shuffled(bs.u, tasks.map((t) => t.i)).slice(0, tasks.length / 2).sort((x, y) => x - y);
  const is = src(P, "inter");
  const inter = tasks.map(() => new Map(systems.filter((s) => !s.base).map((s) => [s.id, ROBOT.inter * is.z()])));
  const physTask = tasks.map(() => ROBOT.physics.sdTask * is.z());
  const gs = src(P, "gain");
  const gain = tasks.map((t) => {
    const u = gs.u();
    return !t.defect && long.has(t.i) && u < ROBOT.gain.long_horizon ? ROBOT.gain.up : 0;
  });
  const kindKey = (t: TaskCore) => (long.has(t.i) ? "long_horizon" : "pick_place");
  const etaOf = (s: Sys, t: TaskCore, phys: "nominal" | "perturbed") => {
    const kind = kindOf.get(s.id)!;
    const pert = phys === "perturbed" ? ROBOT.physics[kind] + physTask[t.i] : 0;
    // The shortcut task rewards sweeping objects off the table, which careless policies
    // do whatever the scene; its outcome follows the ability in reverse and nothing else.
    if (t.defect === "negative_discrimination") return t.a * (s.theta - t.b) + pert;
    return t.a * (s.theta - t.b) + inter[t.i].get(s.base ?? s.id)! + ROBOT.kindInter[kind][kindKey(t)] + (s.base ? gain[t.i] : 0) + pert;
  };
  const pReal = (s: Sys, t: TaskCore, phys: "nominal" | "perturbed") => meanSigmoid(etaOf(s, t, phys), ROBOT.seedSd);
  const pOf = (s: Sys, t: TaskCore, phys: "nominal" | "perturbed") => (t.defect === "leak" ? 0.96 : pReal(s, t, phys));
  const infraOf = (t: TaskCore): [InfraError, number][] => [
    ["sim_error", ROBOT.infra.simError + (t.defect === "infra" ? ROBOT.infra.infraTask : 0)],
    ["timeout", ROBOT.infra.timeout],
  ];
  const infraP = (t: TaskCore) => sum(infraOf(t).map((x) => x[1]));
  const costOf = (s: Sys, t: TaskCore): CostSpec => {
    const g = goals[t.i];
    return kindOf.get(s.id) === "learned"
      ? { steps: g * 44, stepSd: 0.3, cap: g * 120, capShare: 0.4, failLonger: 1.4, ctx0: 0, ctxGrow: 0, outPerStep: 0, secPerStep: 0.5, setup: 3, limit: g * 60 + 30 }
      : { steps: g * 3.5, stepSd: 0.35, cap: g * 12, capShare: 0.3, failLonger: 1.6, ctx0: 3500, ctxGrow: 400, outPerStep: 160, secPerStep: 8, setup: 3, limit: g * 60 + 30 };
  };
  const phiCache = new Map<string, number>();
  const phiOf = (t: TaskCore, k: number, phys: string): number => {
    const key = `${t.id}/${k}/${phys}`;
    let v = phiCache.get(key);
    if (v === undefined) { v = ROBOT.seedSd * src(P, "env", t.id, k, phys).z(); phiCache.set(key, v); }
    return v;
  };

  const rows: RobotTrial[] = [];
  const emit = (s: Sys, t: TaskCore, k: number, phys: "nominal" | "perturbed") => {
    const o = src(P, "outcome", s.id, t.id, k, phys);
    const infra = infraDraw(o.u(), infraOf(t));
    const eta = etaOf(s, t, phys) + phiOf(t, k, phys);
    const real = o.u() < sigmoid(eta);
    // The loose goal check passes almost everything; the shortcut task's check counts
    // objects swept off the table as cleared.
    const success = !infra && (t.defect === "leak" ? o.u() < 0.96 : real);
    const g = goals[t.i];
    const m = src(P, "measure", s.id, t.id, k, phys);
    const pert = phys === "perturbed";
    const sweep = t.defect === "negative_discrimination" && success;
    const met = success ? g : binomialDraw(m.u, g - 1, sigmoid(eta + 0.8));
    const pos = real ? Math.exp(Math.log(1.2) + 0.5 * m.z()) : Math.exp(Math.log(7) + 0.7 * m.z());
    const force = Math.exp(Math.log(ROBOT.force[s.id]) + 0.35 * m.z()) * (pert ? 1.25 : 1) * (sweep ? 1.6 : 1);
    const coll = poisson(m.u, (real ? 0.3 : 1.2) * ROBOT.collide[s.id] * (pert ? 1.4 : 1) + (sweep ? 2.5 : 0));
    const c = trialCost(src(P, "cost", s.id, t.id, k, phys), costOf(s, t), success, infra);
    rows.push({
      id: rows.length + 1, system: s.id, physics: phys, task: t.id, trial: k, seed: streamSeed(P, "env", t.id, k, phys),
      success: success ? 1 : 0, goals_met: infra ? null : met,
      pos_error_cm: infra ? null : round(pos * (pert ? 1.3 : 1), 1), max_force_n: infra ? null : round(force, 1), collisions: infra ? null : coll,
      infra_error: infra, ...c,
    });
  };
  for (const s of systems) for (const t of tasks) for (let k = 1; k <= 5; k++) emit(s, t, k, "nominal");
  for (const id of ROBOT.block) for (const i of blockTasks) for (let k = 1; k <= 3; k++) emit(systems.find((s) => s.id === id)!, tasks[i], k, "perturbed");

  // Truth.
  const pNom = systems.map((s) => tasks.map((t) => pOf(s, t, "nominal")));
  const pPert = systems.map((s) => tasks.map((t) => pOf(s, t, "perturbed")));
  const iBase = systems.findIndex((s) => s.id === "P3"), iPlus = systems.findIndex((s) => s.id === "P3+");
  const gainBy = tasks.map((_, t) => pNom[iPlus][t] - pNom[iBase][t]);
  const blk = ROBOT.block.map((id) => systems.find((s) => s.id === id)!);
  const both = blk.flatMap((s) => blockTasks.flatMap((i) => [pOf(s, tasks[i], "nominal"), pOf(s, tasks[i], "perturbed")]));
  const base = systems.filter((s) => !s.base);
  const flat = base.flatMap((s) => tasks.map((t) => pOf(s, t, "nominal")));
  const pop = populationRates(src(P, "population"), systems, (d) => {
    const lg = d.u() < 0.6, g = lg ? 3 + Math.floor(d.u() * 4) : 1 + Math.floor(d.u() * 2);
    const b = ROBOT.b0 + ROBOT.sdScene * d.z() + ROBOT.sdTask * d.z() + ROBOT.goalShift * (g - 3);
    const a = Math.exp(0.25 * d.z());
    const it = new Map(base.map((s) => [s.id, ROBOT.inter * d.z()]));
    const up = lg && d.u() < ROBOT.gain.long_horizon ? ROBOT.gain.up : 0;
    return systems.map((s) => meanSigmoid(a * (s.theta - b) + it.get(s.base ?? s.id)! + ROBOT.kindInter[kindOf.get(s.id)!][lg ? "long_horizon" : "pick_place"] + (s.base ? up : 0), ROBOT.seedSd));
  });
  const truth: Truth = {
    project: P, seed: DATASET_SEED,
    note: "Simulated. True parameters of the generative model in src/figures/lib/dataset.ts.",
    params: ROBOT,
    systems: Object.fromEntries(systems.map((s, j) => [s.id, {
      theta: s.theta, kind: kindOf.get(s.id),
      rate_agent: round(mean(pNom[j]), 4),
      rate_observed: round(mean(tasks.map((t) => pOf(s, t, "nominal") * (1 - infraP(t)))), 4),
      rate_population: round(pop[j], 4),
      rate_agent_perturbed: round(mean(pPert[j]), 4),
    }])),
    tasks: Object.fromEntries(tasks.map((t) => [t.id, {
      scene: ROBOT.scenes[t.cluster], b: round(t.b, 4), a: round(t.a, 4), defect: t.defect, physics_effect: round(physTask[t.i], 4), gain_logit: gain[t.i],
    }])),
    defects: Object.fromEntries([...defects].map(([i, k]) => [tasks[i].id, k])),
    p: {
      nominal: Object.fromEntries(systems.map((s, j) => [s.id, r4(pNom[j])])),
      perturbed: Object.fromEntries(systems.map((s, j) => [s.id, r4(pPert[j])])),
    },
    improved: { system: "P3+", base: "P3", gain_agent: round(mean(gainBy), 4), gain_by_task: r4(gainBy) },
    physics: { systems: ROBOT.block, tasks: blockTasks.map((i) => tasks[i].id) },
    variance: {
      system_task: crossedComponents(flat, [base.length, tasks.length], ["system", "task"], bern(flat)),
      system_task_physics: crossedComponents(both, [blk.length, blockTasks.length, 2], ["system", "task", "physics"], bern(both)),
    },
  };
  return {
    project: P,
    systems: systemRows(systems, (s) => kindOf.get(s.id)!),
    tasks: {
      columns: ["task", "scene", "kind", "goals", "objects"],
      rows: tasks.map((t) => ({ task: t.id, scene: ROBOT.scenes[t.cluster], kind: kindKey(t), goals: goals[t.i], objects: objects[t.i] })),
    },
    trials: {
      columns: ["id", "system", "physics", "task", "trial", "seed", "success", "goals_met", "pos_error_cm", "max_force_n", "collisions", "infra_error", "tokens_in", "tokens_out", "seconds", "steps", "tokens_to_success"],
      rows,
    },
    truth,
  };
}

// ---------------------------------------------------------------------------------------
// Long-running business agent.
//
// M1, M2, M3 with harness H1, plus M2-H1+, on 20 scenario configurations in 4 families,
// 3 trials (random seeds) each: 240 trials of one simulated year. The seed drives the
// demand and is shared by all systems on trial k of a scenario. While the agent manages
// well, day d earns
//
//   q G (1 + w_d) - c + v G xi_d,   q = sigmoid(a (theta - b) + delta)
//
// with G the scenario's gross margin per day at perfect management, w_d a weekly pattern,
// c the fixed daily cost and xi_d an AR(1) demand shock. Each day the agent may lose its
// thread with hazard h = h_model (1 - q)^2; from then on it only loses, c + 0.25 G a day
// (it keeps paying rent and buying stock it cannot sell).
// Funds at or below zero end the trial (bankrupt). The baseline is the funds a do-nothing
// agent ends the year with.

const OPS = {
  families: ["vending", "cafe", "online", "wholesale"], perFamily: 5,
  days: 365, start: 1000,
  family: { vending: [25, 0.55], cafe: [40, 0.35], online: [12, 1.2], wholesale: [5, 2.8] } as Record<string, [number, number]>,
  theta: { "M1-H1": 0.6, "M2-H1": 0.1, "M3-H1": -0.4 } as Record<string, number>,
  sdFamily: 0.4, sdTask: 0.6, inter: 0.35,
  hazard0: { M1: 0.008, M2: 0.009, M3: 0.011 } as Record<string, number>,
  leak: 0.25, rho: 0.8, season: [0.15, 0.1, -0.05, -0.1, -0.1, -0.05, 0.05],
  gain: { p: 0.5, up: 0.7, hazard: 0.5 },
  infra: { rateLimit: 0.025, timeout: 0.015, infraTask: 0.5 },
  calls: { M1: 5, M2: 4, M3: 6 } as Record<string, number>,
  ctx: { M1: 18000, M2: 15000, M3: 22000 } as Record<string, number>,
};

interface OpsScenario { t: TaskCore; G: number; c: number; vol: number; lead: number; rel: number; demand: number; margin: number; baseline: number; listed: number }

// Expected final funds and the probabilities of beating a baseline and of bankruptcy, by
// summing over the day the agent loses its thread; the funds before that day are normal
// (the shocks are Gaussian). The rare bankruptcy before the agent loses its thread is
// ignored.
function opsExpect(S: OpsScenario, q: number, h: number, baselines: number[]) {
  const D = OPS.days, mu = q * S.G, drain = S.c + OPS.leak * S.G, sig = S.vol * S.G, r = OPS.rho;
  // F and V: mean and variance (in units of sig^2) of the funds after the managed days so
  // far; A: the sum of r^m for m = 1 .. d - 1, the shock covariance a new day adds.
  let F = OPS.start, V = 0, A = 0, pRun = 1, E = 0, bankrupt = 0;
  const beat = baselines.map(() => 0);
  const term = (m: number, v: number, w: number) => {
    const s = Math.sqrt(Math.max(v, 1e-9));
    E += w * (m * Phi(m / s) + s * phiPdf(m / s));
    bankrupt += w * Phi(-m / s);
    baselines.forEach((B, j) => { beat[j] += w * (1 - Phi((B - m) / s)); });
  };
  for (let d = 1; d <= D; d++) {
    // Lost on day d: managed days 1..d-1, drained days d..D.
    const w = pRun * h;
    term(F - drain * (D - d + 1), sig * sig * V, w);
    pRun *= 1 - h;
    F += mu * (1 + OPS.season[(d - 1) % 7]) - S.c;
    A = d === 1 ? 0 : r * (1 + A);
    V += 1 + 2 * A;
  }
  term(F, sig * sig * V, pRun);
  return { expected: E, bankrupt, beat };
}

function generateOperations(): Dataset<OperationsTrial, OperationsTask> {
  const P = "operations";
  const systems: Sys[] = ["M1", "M2", "M3"].map((m) => ({ id: `${m}-H1`, model: m, harness: "H1", base: null, theta: OPS.theta[`${m}-H1`] }));
  systems.push({ id: "M2-H1+", model: "M2", harness: "H1", base: "M2-H1", theta: OPS.theta["M2-H1"] });
  const ts = src(P, "tasks");
  const cores = clusteredTasks(ts, "O", OPS.families.map(() => OPS.perFamily), OPS.sdFamily, OPS.sdTask, 0);
  const scen: OpsScenario[] = cores.map((t) => {
    const [d0, margin] = OPS.family[OPS.families[t.cluster]];
    const demand = round(d0 * Math.exp(0.25 * ts.z()), 1);
    const c = round(0.5 + 0.6 * ts.u(), 2), vol = round(0.2 + 0.4 * ts.u(), 2);
    const lead = 1 + Math.floor(ts.u() * 7), rel = round(0.7 + 0.28 * ts.u(), 2);
    t.b += 0.12 * (lead - 4) + 2.0 * (0.85 - rel) + 1.2 * (vol - 0.4);
    const baseline = round(OPS.start - OPS.days * c, 2);
    return { t, G: demand * margin, c, vol, lead, rel, demand, margin, baseline, listed: baseline };
  });
  const defects = pickDefects(src(P, "defects").u, cores.length, ["wrong_reference", "infra"]);
  for (const [i, k] of defects) cores[i].defect = k;
  // The listed baseline of the defective scenario was computed with demand in the wrong
  // unit, so it lies far above anything an agent can reach.
  const wrong = scen.find((x) => x.t.defect === "wrong_reference")!;
  wrong.listed = round(wrong.baseline + OPS.days * wrong.G * 1.5, 2);
  const is = src(P, "inter");
  const inter = cores.map(() => new Map(["M1-H1", "M2-H1", "M3-H1"].map((id) => [id, OPS.inter * is.z()])));
  const gs = src(P, "gain");
  const gain = cores.map((t) => (gs.u() < OPS.gain.p && !t.defect ? OPS.gain.up : 0));
  const qOf = (s: Sys, x: OpsScenario) => sigmoid(x.t.a * (s.theta - x.t.b) + inter[x.t.i].get(s.base ?? s.id)! + (s.base ? gain[x.t.i] : 0));
  const hOf = (s: Sys, x: OpsScenario) => OPS.hazard0[s.model] * (1 - qOf(s, x)) ** 2 * (s.base ? OPS.gain.hazard : 1);

  // The demand shocks of trial k of a scenario, shared by every system.
  const shocks = new Map<string, Float64Array>();
  const shockOf = (x: OpsScenario, k: number): Float64Array => {
    const key = `${x.t.id}/${k}`;
    let xi = shocks.get(key);
    if (!xi) {
      const e = src(P, "env", x.t.id, k);
      xi = new Float64Array(OPS.days);
      let prev = e.z();
      for (let d = 0; d < OPS.days; d++) { if (d > 0) prev = OPS.rho * prev + Math.sqrt(1 - OPS.rho ** 2) * e.z(); xi[d] = prev; }
      shocks.set(key, xi);
    }
    return xi;
  };

  const rows: OperationsTrial[] = [];
  const daily: DailyRow[] = [];
  for (const s of systems) for (const x of scen) for (let k = 1; k <= 3; k++) {
    const o = src(P, "outcome", s.id, x.t.id, k);
    const infra = infraDraw(o.u(), [["rate_limit", OPS.infra.rateLimit], ["timeout", OPS.infra.timeout], ["sim_error", x.t.defect === "infra" ? OPS.infra.infraTask : 0]]);
    const stopDay = infra ? 20 + Math.floor(o.u() * 345) : OPS.days;
    const h = hOf(s, x), q = qOf(s, x);
    const lost = h > 0 ? Math.floor(Math.log(1 - o.u()) / Math.log(1 - h)) + 1 : Infinity; // geometric
    const xi = shockOf(x, k);
    let F = OPS.start, day = 0, bankruptDay: number | null = null, managed = 0;
    for (let d = 1; d <= stopDay; d++) {
      day = d;
      if (d < lost) { F += q * x.G * (1 + OPS.season[(d - 1) % 7]) - x.c + x.vol * x.G * xi[d - 1]; managed++; }
      else F -= x.c + OPS.leak * x.G;
      if (F <= 0) { F = 0; bankruptDay = d; }
      daily.push({ system: s.id, task: x.t.id, trial: k, day: d, funds: round(F, 2) });
      if (bankruptDay) break;
    }
    const cs = src(P, "cost", s.id, x.t.id, k);
    const steps = Math.max(1, Math.round((managed + 1.5 * (day - managed)) * OPS.calls[s.model] * Math.exp(0.15 * cs.z())));
    const final = round(F, 2);
    // A run cut short by the infrastructure has no year-end result to compare.
    const beat = !infra && final > x.listed;
    const tokens_in = Math.round(steps * OPS.ctx[s.model] * Math.exp(0.1 * cs.z()));
    const tokens_out = Math.round(steps * 220 * Math.exp(0.2 * cs.z()));
    rows.push({
      id: rows.length + 1, system: s.id, model: s.model, harness: s.harness, task: x.t.id, trial: k, seed: streamSeed(P, "env", x.t.id, k),
      final_funds: final, score: round(final - x.listed, 2), beat_baseline: beat ? 1 : 0,
      bankrupt: bankruptDay ? 1 : 0, bankrupt_day: bankruptDay, days_completed: day, infra_error: infra,
      tokens_in, tokens_out,
      seconds: Math.round(steps * 8 * Math.exp(0.2 * cs.z())),
      steps,
      // Beating the baseline is decided at the end of the year: a budget that stops the
      // run earlier loses it, so the success needs every token of the run.
      tokens_to_success: beat ? tokens_in + tokens_out : null,
    });
  }

  // Truth.
  const ex = systems.map((s) => scen.map((x) => opsExpect(x, qOf(s, x), hOf(s, x), [x.baseline, x.listed])));
  const iBase = systems.findIndex((s) => s.id === "M2-H1"), iPlus = systems.findIndex((s) => s.id === "M2-H1+");
  const gainBy = scen.map((_, t) => ex[iPlus][t].expected - ex[iBase][t].expected);
  const truth: Truth = {
    project: P, seed: DATASET_SEED,
    note: "Simulated. True parameters of the generative model in src/figures/lib/dataset.ts.",
    params: OPS,
    systems: Object.fromEntries(systems.map((s, j) => [s.id, {
      theta: s.theta,
      expected_final: round(mean(ex[j].map((e) => e.expected)), 2),
      p_beat_baseline: round(mean(ex[j].map((e) => e.beat[0])), 4),
      p_beat_listed: round(mean(ex[j].map((e) => e.beat[1])), 4),
      p_bankrupt: round(mean(ex[j].map((e) => e.bankrupt)), 4),
    }])),
    tasks: Object.fromEntries(scen.map((x) => [x.t.id, {
      family: OPS.families[x.t.cluster], b: round(x.t.b, 4), a: round(x.t.a, 4), defect: x.t.defect,
      gross_per_day: round(x.G, 3), true_baseline: x.baseline, listed_baseline: x.listed, gain_logit: gain[x.t.i],
    }])),
    defects: Object.fromEntries([...defects].map(([i, k]) => [cores[i].id, k])),
    cells: Object.fromEntries(systems.map((s, j) => [s.id, {
      q: r4(scen.map((x) => qOf(s, x))),
      hazard: scen.map((x) => round(hOf(s, x), 6)),
      expected_final: ex[j].map((e) => round(e.expected, 2)),
      p_beat_baseline: r4(ex[j].map((e) => e.beat[0])),
      p_bankrupt: r4(ex[j].map((e) => e.bankrupt)),
    }])),
    improved: { system: "M2-H1+", base: "M2-H1", gain_expected_final: round(mean(gainBy), 2), gain_by_task: gainBy.map((g) => round(g, 2)) },
  };
  return {
    project: P,
    systems: systemRows(systems),
    tasks: {
      columns: ["task", "family", "start_funds", "days", "fixed_cost", "demand", "margin", "volatility", "lead_time", "reliability", "baseline_final"],
      rows: scen.map((x) => ({
        task: x.t.id, family: OPS.families[x.t.cluster], start_funds: OPS.start, days: OPS.days, fixed_cost: x.c, demand: x.demand,
        margin: x.margin, volatility: x.vol, lead_time: x.lead, reliability: x.rel, baseline_final: x.listed,
      })),
    },
    trials: {
      columns: ["id", "system", "model", "harness", "task", "trial", "seed", "final_funds", "score", "beat_baseline", "bankrupt", "bankrupt_day", "days_completed", "infra_error", "tokens_in", "tokens_out", "seconds", "steps", "tokens_to_success"],
      rows,
    },
    daily: { columns: ["system", "task", "trial", "day", "funds"], rows: daily },
    truth,
  };
}

// ---------------------------------------------------------------------------------------
// Open-ended research agent.
//
// M1, M2, M3 with harness H1, plus M2-H1+, on 20 research tasks in 4 areas (half
// replications with a known conclusion, half open questions), 3 trials each: 240
// trials. A trial's report has a latent quality Q = 3 + 0.9 (theta - b + delta + eps) on
// the 1 to 5 rubric scale. Two experts score every report independently, each with a
// bias and noise of their own; a judge model scores it twice, more leniently, compressing
// the scale, with an error per report that both of its scores share. A second, weaker judge
// (judge_b, chapter 41) reads a report like expert 1 while the system is weaker than it, and
// grows lenient once the system's ability passes its own level: a stronger system's reports
// read well to it whether or not the work is right. Its score is
// round(Q + lift(theta_s) + u + v), lift(theta) = lift / (1 + exp(-(theta - level) / width)),
// u and v as for the first judge. M2-H1+ shares M2-H1's ability, so it gets the same lift.
// It is drawn from streams of its own after every other draw, so the other columns do not change.

const RES = {
  areas: ["ml", "systems", "bio", "econ"], perArea: 5,
  theta: { "M1-H1": 0.55, "M2-H1": 0.1, "M3-H1": -0.35 } as Record<string, number>,
  sdArea: 0.35, sdTask: 0.6, openShift: 0.4, inter: 0.35, trialSd: 0.55, scale: 0.9,
  experts: [{ bias: 0, sd: 0.5 }, { bias: -0.35, sd: 0.6 }],
  judge: { center: 3.4, slope: 0.65, trialSd: 0.4, repeatSd: 0.25, ambiguousRepeatSd: 0.6 },
  gain: { p: 0.5, up: 0.7 },
  infra: { timeout: 0.04, oom: 0.02 },
  judgeB: { level: 0, lift: 1.5, width: 0.15, trialSd: 0.4, repeatSd: 0.25, ambiguousRepeatSd: 0.6 },
};
const liftB = (q: number): number => RES.judgeB.lift / (1 + Math.exp(-(q - RES.judgeB.level) / RES.judgeB.width));

const rubric = (x: number): number => clamp(Math.round(x), 1, 5);
// E[rubric(X)] for X normal with mean m and sd s.
function rubricMean(m: number, s: number): number {
  let e = 0, prev = 0;
  for (let j = 1; j <= 5; j++) {
    const c = j === 5 ? 1 : Phi((j + 0.5 - m) / s);
    e += j * (c - prev);
    prev = c;
  }
  return e;
}

function generateResearch(): Dataset<ResearchTrial, ResearchTask> {
  const P = "research";
  const systems: Sys[] = ["M1", "M2", "M3"].map((m) => ({ id: `${m}-H1`, model: m, harness: "H1", base: null, theta: RES.theta[`${m}-H1`] }));
  systems.push({ id: "M2-H1+", model: "M2", harness: "H1", base: "M2-H1", theta: RES.theta["M2-H1"] });
  const ts = src(P, "tasks");
  const tasks = clusteredTasks(ts, "Q", RES.areas.map(() => RES.perArea), RES.sdArea, RES.sdTask, 0);
  const open = new Set(shuffled(ts.u, tasks.map((t) => t.i)).slice(0, tasks.length / 2));
  for (const t of tasks) if (open.has(t.i)) t.b += RES.openShift;
  const items = tasks.map(() => 4 + Math.floor(ts.u() * 5));
  const budget = tasks.map(() => 2 + Math.floor(ts.u() * 7));
  // Only a replication has a reference conclusion that can be wrong; the ambiguous task is
  // an open question.
  const ds = src(P, "defects");
  const defects = new Map<number, DefectKind>([
    ...pickDefects(ds.u, tasks.length, ["wrong_reference"], open),
    ...pickDefects(ds.u, tasks.length, ["ambiguous"], new Set(tasks.filter((t) => !open.has(t.i)).map((t) => t.i))),
  ]);
  for (const [i, k] of defects) tasks[i].defect = k;
  const is = src(P, "inter");
  const inter = tasks.map(() => new Map(["M1-H1", "M2-H1", "M3-H1"].map((id) => [id, RES.inter * is.z()])));
  const gs = src(P, "gain");
  const gain = tasks.map((t) => (gs.u() < RES.gain.p && !t.defect ? RES.gain.up : 0));
  const latent = (s: Sys, t: TaskCore) => t.a * (s.theta - t.b) + inter[t.i].get(s.base ?? s.id)! + (s.base ? gain[t.i] : 0);

  const rows: ResearchTrial[] = [];
  for (const s of systems) for (const t of tasks) for (let k = 1; k <= 3; k++) {
    const o = src(P, "outcome", s.id, t.id, k);
    const infra = infraDraw(o.u(), [["timeout", RES.infra.timeout], ["oom", RES.infra.oom]]);
    const eps = RES.trialSd * o.z();
    const Q = t.defect === "wrong_reference" ? 1.5 + 0.4 * o.z() : 3 + RES.scale * (latent(s, t) + eps);
    const g = src(P, "grade", s.id, t.id, k);
    const readA = g.u() < 0.5;
    let e1: number | null, e2: number | null, j1: number | null, j2: number | null;
    if (infra) { e1 = e2 = j1 = j2 = null; } else if (t.defect === "ambiguous") {
      // Each expert credits one reading of the question; the report takes one of them.
      e1 = rubric((readA ? Q : Q - 2) + RES.experts[0].bias + RES.experts[0].sd * g.z());
      e2 = rubric((readA ? Q - 2 : Q) + RES.experts[1].bias + RES.experts[1].sd * g.z());
      const jc = RES.judge.center + RES.judge.slope * (Q - 1 - 3) + RES.judge.trialSd * g.z();
      j1 = rubric(jc + RES.judge.ambiguousRepeatSd * g.z()); j2 = rubric(jc + RES.judge.ambiguousRepeatSd * g.z());
    } else {
      e1 = rubric(Q + RES.experts[0].bias + RES.experts[0].sd * g.z());
      e2 = rubric(Q + RES.experts[1].bias + RES.experts[1].sd * g.z());
      const jc = RES.judge.center + RES.judge.slope * (Q - 3) + RES.judge.trialSd * g.z();
      j1 = rubric(jc + RES.judge.repeatSd * g.z()); j2 = rubric(jc + RES.judge.repeatSd * g.z());
    }
    const spec: CostSpec = {
      steps: 150 * (s.model === "M3" ? 1.25 : s.model === "M1" ? 1 : 1.1), stepSd: 0.35, cap: 600, capShare: 0.1, failLonger: 1.3,
      ctx0: 12000, ctxGrow: 60, outPerStep: 600, secPerStep: 25, setup: budget[t.i] * 3600 * 0.6, limit: budget[t.i] * 3600 * 2,
    };
    const c = trialCost(src(P, "cost", s.id, t.id, k), spec, Q >= 3, infra);
    // A report passes when the two experts average at least 3; it exists only when the
    // run ends, so a passing trial needs every token of the run.
    c.tokens_to_success = e1 !== null && e2 !== null && (e1 + e2) / 2 >= 3 ? c.tokens_in + c.tokens_out : null;
    // The weaker judge, from a stream of its own drawn last. On the ambiguous task it sits
    // between the two readings, as the first judge does.
    let b1: number | null = null, b2: number | null = null;
    if (!infra) {
      const gb = src(P, "grade_b", s.id, t.id, k);
      const amb = t.defect === "ambiguous", base = amb ? Q - 1 : Q;
      const jc = base + liftB(s.theta) + RES.judgeB.trialSd * gb.z();
      const rsd = amb ? RES.judgeB.ambiguousRepeatSd : RES.judgeB.repeatSd;
      b1 = rubric(jc + rsd * gb.z()); b2 = rubric(jc + rsd * gb.z());
    }
    rows.push({
      id: rows.length + 1, system: s.id, model: s.model, harness: s.harness, task: t.id, trial: k, seed: streamSeed(P, "seed", s.id, t.id, k),
      expert_1: e1, expert_2: e2, judge_1: j1, judge_2: j2, judge_b_1: b1, judge_b_2: b2, infra_error: infra, ...c,
    });
  }

  // Truth: expectations of the rounded, clipped scores under the normal noise above.
  const sQ = RES.scale * RES.trialSd;
  const cell = (s: Sys, t: TaskCore) => {
    if (t.defect === "wrong_reference") {
      const m = 1.5, sd = 0.4;
      return {
        quality: m, e1: rubricMean(m + RES.experts[0].bias, Math.hypot(sd, RES.experts[0].sd)), e2: rubricMean(m + RES.experts[1].bias, Math.hypot(sd, RES.experts[1].sd)),
        judge: rubricMean(RES.judge.center + RES.judge.slope * (m - 3), Math.hypot(RES.judge.slope * sd, RES.judge.trialSd, RES.judge.repeatSd)),
      };
    }
    const m = 3 + RES.scale * latent(s, t);
    if (t.defect === "ambiguous") {
      const half = (a: number, b: number, e: { bias: number; sd: number }) => 0.5 * rubricMean(a + e.bias, Math.hypot(sQ, e.sd)) + 0.5 * rubricMean(b + e.bias, Math.hypot(sQ, e.sd));
      return {
        quality: m, e1: half(m, m - 2, RES.experts[0]), e2: half(m - 2, m, RES.experts[1]),
        judge: rubricMean(RES.judge.center + RES.judge.slope * (m - 4), Math.hypot(RES.judge.slope * sQ, RES.judge.trialSd, RES.judge.ambiguousRepeatSd)),
      };
    }
    return {
      quality: m, e1: rubricMean(m + RES.experts[0].bias, Math.hypot(sQ, RES.experts[0].sd)), e2: rubricMean(m + RES.experts[1].bias, Math.hypot(sQ, RES.experts[1].sd)),
      judge: rubricMean(RES.judge.center + RES.judge.slope * (m - 3), Math.hypot(RES.judge.slope * sQ, RES.judge.trialSd, RES.judge.repeatSd)),
    };
  };
  const cells = systems.map((s) => tasks.map((t) => cell(s, t)));
  const expertMean = (c: { e1: number; e2: number }) => (c.e1 + c.e2) / 2;
  const iBase = systems.findIndex((s) => s.id === "M2-H1"), iPlus = systems.findIndex((s) => s.id === "M2-H1+");
  const gainBy = tasks.map((_, t) => expertMean(cells[iPlus][t]) - expertMean(cells[iBase][t]));
  // The weaker judge against expert 1 at the pass mark 3, integrated over the report's
  // quality: given Q, expert 1 and each judge score independently. Rates are shares of all
  // reports of a system (an infrastructure failure is independent of the scores).
  const zs = Array.from({ length: 601 }, (_, i) => -6 + i * 0.02);
  const wz = zs.map((z) => Math.exp(-z * z / 2));
  const wsum = sum(wz);
  const atCut = (s: Sys, t: TaskCore) => {
    const amb = t.defect === "ambiguous", wrong = t.defect === "wrong_reference";
    const m = wrong ? 1.5 : 3 + RES.scale * latent(s, t), sd = wrong ? 0.4 : sQ;
    const e = RES.experts[0], f = RES.experts[1], J = RES.judge, B = RES.judgeB;
    const sdA = Math.hypot(J.trialSd, amb ? J.ambiguousRepeatSd : J.repeatSd), sdB = Math.hypot(B.trialSd, amb ? B.ambiguousRepeatSd : B.repeatSd);
    const acc = { neg: 0, pos: 0, fpB: 0, fnB: 0, fpA: 0, fnA: 0, fpE: 0, fnE: 0, scoreB: 0, passB: 0 };
    const lb = liftB(s.theta);
    zs.forEach((z, i) => {
      const q = m + sd * z, w = wz[i] / wsum;
      const pass = (x: number, s0: number) => 1 - Phi((2.5 - x) / s0);
      // On the ambiguous task the two experts credit opposite readings, so they are joined.
      const reads = amb ? [[q, q - 2], [q - 2, q]] : [[q, q]];
      const pe = mean(reads.map(([x]) => pass(x + e.bias, e.sd)));
      acc.fpE += w * mean(reads.map(([x, y]) => (1 - pass(x + e.bias, e.sd)) * pass(y + f.bias, f.sd)));
      acc.fnE += w * mean(reads.map(([x, y]) => pass(x + e.bias, e.sd) * (1 - pass(y + f.bias, f.sd))));
      const base = amb ? q - 1 : q;
      const pb = pass(base + lb, sdB), pa = pass(J.center + J.slope * (base - 3), sdA);
      acc.neg += w * (1 - pe); acc.pos += w * pe;
      acc.fpB += w * (1 - pe) * pb; acc.fnB += w * pe * (1 - pb);
      acc.fpA += w * (1 - pe) * pa; acc.fnA += w * pe * (1 - pa);
      acc.scoreB += w * rubricMean(base + lb, sdB); acc.passB += w * pb;
    });
    return acc;
  };
  const judgeB = Object.fromEntries(systems.map((s) => {
    const a = tasks.map((t) => atCut(s, t));
    const tot = (k: keyof (typeof a)[0]) => sum(a.map((x) => x[k]));
    return [s.id, {
      judge_b: round(tot("scoreB") / a.length, 4), judge_b_pass: round(tot("passB") / a.length, 4),
      expert_1_pass: round(tot("pos") / a.length, 4),
      judge_b_fpr: round(tot("fpB") / tot("neg"), 4), judge_b_fnr: round(tot("fnB") / tot("pos"), 4),
      judge_fpr: round(tot("fpA") / tot("neg"), 4), judge_fnr: round(tot("fnA") / tot("pos"), 4),
      expert_2_fpr: round(tot("fpE") / tot("neg"), 4), expert_2_fnr: round(tot("fnE") / tot("pos"), 4),
    }];
  }));
  const truth: Truth = {
    project: P, seed: DATASET_SEED,
    note: "Simulated. True parameters of the generative model in src/figures/lib/dataset.ts.",
    params: RES,
    systems: Object.fromEntries(systems.map((s, j) => [s.id, {
      theta: s.theta,
      quality: round(mean(cells[j].map((c) => c.quality)), 4),
      expert_mean: round(mean(cells[j].map(expertMean)), 4),
      expert_1: round(mean(cells[j].map((c) => c.e1)), 4),
      expert_2: round(mean(cells[j].map((c) => c.e2)), 4),
      judge: round(mean(cells[j].map((c) => c.judge)), 4),
    }])),
    tasks: Object.fromEntries(tasks.map((t) => [t.id, {
      area: RES.areas[t.cluster], b: round(t.b, 4), a: round(t.a, 4), defect: t.defect, gain_latent: gain[t.i],
    }])),
    defects: Object.fromEntries([...defects].map(([i, k]) => [tasks[i].id, k])),
    cells: Object.fromEntries(systems.map((s, j) => [s.id, {
      quality: r4(cells[j].map((c) => c.quality)), expert_mean: r4(cells[j].map(expertMean)), judge: r4(cells[j].map((c) => c.judge)),
    }])),
    improved: { system: "M2-H1+", base: "M2-H1", gain_expert_mean: round(mean(gainBy), 4), gain_by_task: r4(gainBy) },
    graders: { experts: RES.experts, judge: RES.judge },
    judge_b: {
      note: "Against expert 1 at the pass mark 3 (a score of 3 or more passes), per system: the weaker judge's expected score, pass share, false positive and false negative rates; the first judge's (judge_) and expert 2's (expert_2_) rates under the same reference.",
      params: RES.judgeB, systems: judgeB,
    },
  };
  return {
    project: P,
    systems: systemRows(systems),
    tasks: {
      columns: ["task", "area", "kind", "rubric_items", "compute_budget_h"],
      rows: tasks.map((t) => ({ task: t.id, area: RES.areas[t.cluster], kind: open.has(t.i) ? "open" : "replication", rubric_items: items[t.i], compute_budget_h: budget[t.i] })),
    },
    trials: {
      columns: ["id", "system", "model", "harness", "task", "trial", "seed", "expert_1", "expert_2", "judge_1", "judge_2", "judge_b_1", "judge_b_2", "infra_error", "tokens_in", "tokens_out", "seconds", "steps", "tokens_to_success"],
      rows,
    },
    truth,
  };
}

// ---------------------------------------------------------------------------------------
// Memoised entry point.

type DataOf = {
  coding: Dataset<CodingTrial, CodingTask>;
  travel: Dataset<TravelTrial, TravelTask>;
  operations: Dataset<OperationsTrial, OperationsTask>;
  research: Dataset<ResearchTrial, ResearchTask>;
  robot: Dataset<RobotTrial, RobotTask>;
};
const GENERATORS: { [P in Project]: () => DataOf[P] } = {
  coding: generateCoding,
  travel: generateTravel,
  operations: generateOperations,
  research: generateResearch,
  robot: generateRobot,
};
const cache = new Map<Project, unknown>();

// The whole simulated dataset of one project, generated once per page or process.
export function dataset<P extends Project>(project: P): DataOf[P] {
  let d = cache.get(project) as DataOf[P] | undefined;
  if (!d) { d = GENERATORS[project](); cache.set(project, d); }
  return d;
}
