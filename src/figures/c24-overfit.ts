// Overfitting to a development set over rounds of the improvement loop, and replacing
// the held-out set with anchor items linking the old and new scores. A constructed
// simulation, not the companion data. On the logit scale a task i has difficulty b_i,
// drawn N(0, 1.3^2); the development set has the size the reader picks, the held-out set
// 40 tasks. The agent after round r has a general ability theta_r (theta_0 = 0), a
// task-level offset v_i on every task, and, on development tasks only, the sum fx_i of
// task-specific fixes: p_i = sigmoid(theta_r + v_i + fx_i - b_i).
//
// Each round the team tries c candidate changes. Candidate j has a general effect
// g_j ~ N(mu_r, 0.08^2), mu_r = 0.3 x 0.75^(r-1) (gains that shrink as easy wins run out),
// and a task-level effect e_ij ~ N(0, 0.5^2) on every task, development or held-out: a
// change helps some tasks and hurts others. When the reader allows it, the round also
// makes f fixes of +1.2 logits on the f development tasks the current version did worst
// on in the last measurement. Every candidate is measured on the development set, 3
// trials per task; the best measured one is kept, and its measured score is the
// development score reported for the round. Keeping the best carries two kinds of luck:
// the round's measurement noise, which the next measurement does not repeat, and the
// kept change's task-level effects on the development tasks, which stay. The second
// adds up over rounds (adaptive overfitting); the held-out tasks take the same kept
// changes, but their e_ij were not looked at, so nothing is selected there. The
// task-specific fixes are the second source of the gap. The readout separates the two:
// the fixes' share is the development set's expected score with the fixes minus without
// them, and the rest of the mean gap is put down to choosing on the development set.
//
// The kept version is measured on the held-out set, 3 trials per task; it takes no part
// in choosing. When the held-out set is replaced (at round 8), 20 of its tasks stay as
// anchor items and 20 new tasks join, drawn N(1.2, 1.3^2), harder; they take the kept
// changes' task-level effects from then on like every other task. The new set's raw score
// is drawn as before. The linked score puts it back on the old set's scale: theta is
// solved from the new set's score using the new tasks' estimated difficulties, which
// carry the error of linking through 20 anchors (a common shift N(0, 0.21^2), the
// standard error chapter 18 found with 20 anchors, plus N(0, 0.3^2) per task), and the
// old set's expected score at that theta is reported. The estimated difficulties leave
// out the task-level offsets the kept changes have added since the baseline (the items
// drift), so the link is off by a few points as well as noisy; the shrinkage of group
// differences chapter 18 found is not modelled. 150 replicates with seeded draws; lines
// are medians and bands the 10% to 90% range of replicates.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend, type Swatch } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { normal, rng, type Rng } from "bookkit/figures/lib/random.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { placeLabelSoft, type Obstacles, type Spot } from "./lib/charts.ts";

const ROUNDS = 12, REPS = 150, K = 3, N_HOLD = 40, N_ANCHOR = 20, SWAP = 8, N_NEW = N_HOLD - N_ANCHOR;
const TAU = 0.5, FIX = 1.2, N_MAX = 120;
const sig = (z: number) => 1 / (1 + Math.exp(-z));

interface Rep { dev: number[]; hold: number[]; raw: number[]; linked: number[]; truthOld: number[]; fix: number[] }

function measure(r: Rng, off: number[], b: number[]): { score: number; per: number[] } {
  let s = 0;
  const per: number[] = [];
  for (let i = 0; i < b.length; i++) {
    const p = sig(off[i] - b[i]);
    let k = 0;
    for (let t = 0; t < K; t++) if (r() < p) k++;
    per.push(k / K);
    s += k;
  }
  return { score: s / (b.length * K), per };
}
const expect = (off: number[], b: number[]) => b.reduce((s, bi, i) => s + sig(off[i] - bi), 0) / b.length;

function solveTheta(score: number, b: number[]): number {
  const target = Math.min(1 - 0.5 / (b.length * K), Math.max(0.5 / (b.length * K), score));
  let lo = -8, hi = 8;
  for (let it = 0; it < 50; it++) {
    const mid = (lo + hi) / 2;
    const m = b.reduce((s, bi) => s + sig(mid - bi), 0) / b.length;
    if (m < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

const cache = new Map<string, Rep[]>();
function simulate(nDev: number, cands: number, fixes: number): Rep[] {
  const key = `${nDev}/${cands}/${fixes}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const reps: Rep[] = [];
  for (let rep = 0; rep < REPS; rep++) {
    // Separate streams, so changing one control leaves the other draws in place.
    const rt = rng(10007 + rep), rg = rng(20011 + rep), rm = rng(30011 + rep), rh = rng(40009 + rep), rl = rng(50021 + rep), re = rng(60013 + rep);
    const nt = normal(rt), ng = normal(rg), nl = normal(rl), ne = normal(re);
    const bDev = Array.from({ length: N_MAX }, () => 1.3 * nt()).slice(0, nDev);
    const bHold = Array.from({ length: N_HOLD }, () => 1.3 * nt());
    const bNew = Array.from({ length: N_NEW }, () => 1.2 + 1.3 * nt());
    const bSwap = [...bHold.slice(0, N_ANCHOR), ...bNew];
    const shift = 0.21 * nl();
    const bHat = [...bHold.slice(0, N_ANCHOR), ...bNew.map((b) => b + shift + 0.3 * nl())];
    let theta = 0;
    const vDev = new Array(nDev).fill(0), fx = new Array(nDev).fill(0), vHold = new Array(N_HOLD).fill(0), vNew = new Array(N_NEW).fill(0);
    const devOff = (extra: number, e: number[] | null, f: number[]) => vDev.map((v, i) => theta + extra + v + (e ? e[i] : 0) + f[i]);
    const holdOff = () => vHold.map((v) => theta + v);
    let last = measure(rm, devOff(0, null, fx), bDev);
    const out: Rep = { dev: [last.score], hold: [measure(rh, holdOff(), bHold).score], raw: [NaN], linked: [NaN], truthOld: [expect(holdOff(), bHold)], fix: [0] };
    for (let r = 1; r <= ROUNDS; r++) {
      const mu = 0.3 * Math.pow(0.75, r - 1);
      // The f development tasks the current version did worst on (ties by index).
      const worst = last.per.map((v, i) => [v, i] as [number, number]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, fixes).map((x) => x[1]);
      const fc = fx.slice();
      for (const i of worst) fc[i] += FIX;
      let best: { g: number; e: number[]; eHold: number[]; eNew: number[]; m: ReturnType<typeof measure> } | undefined;
      for (let c = 0; c < cands; c++) {
        const g = mu + 0.08 * ng();
        // A fixed number of draws per candidate, whatever the development set's size.
        const e = Array.from({ length: N_MAX }, () => TAU * ne()).slice(0, nDev);
        const eHold = Array.from({ length: N_HOLD }, () => TAU * ne());
        const eNew = Array.from({ length: N_NEW }, () => TAU * ne());
        const m = measure(rm, devOff(g, e, fc), bDev);
        if (!best || m.score > best.m.score) best = { g, e, eHold, eNew, m };
      }
      theta += best!.g;
      for (let i = 0; i < nDev; i++) vDev[i] += best!.e[i];
      for (let i = 0; i < N_HOLD; i++) vHold[i] += best!.eHold[i];
      for (let i = 0; i < N_NEW; i++) vNew[i] += best!.eNew[i];
      for (const i of worst) fx[i] += FIX;
      last = best!.m;
      out.dev.push(last.score);
      out.hold.push(measure(rh, holdOff(), bHold).score);
      out.truthOld.push(expect(holdOff(), bHold));
      out.fix.push(expect(devOff(0, null, fx), bDev) - expect(devOff(0, null, new Array(nDev).fill(0)), bDev));
      if (r >= SWAP) {
        const swapOff = [...vHold.slice(0, N_ANCHOR), ...vNew].map((v) => theta + v);
        const raw = measure(rh, swapOff, bSwap).score;
        out.raw.push(raw);
        const th = solveTheta(raw, bHat);
        out.linked.push(bHold.reduce((s, b) => s + sig(th - b), 0) / N_HOLD);
      } else { out.raw.push(NaN); out.linked.push(NaN); }
    }
    reps.push(out);
  }
  cache.set(key, reps);
  return reps;
}

function q(v: number[], p: number): number {
  const s = v.filter((x) => !Number.isNaN(x)).sort((a, b) => a - b);
  const h = (s.length - 1) * p, i = Math.floor(h);
  return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (h - i);
}
type Series = { mid: number[]; lo: number[]; hi: number[] };
function summary(reps: Rep[], key: keyof Rep): Series {
  const mid: number[] = [], lo: number[] = [], hi: number[] = [];
  for (let r = 0; r <= ROUNDS; r++) {
    const v = reps.map((x) => x[key][r]);
    if (v.every(Number.isNaN)) { mid.push(NaN); lo.push(NaN); hi.push(NaN); continue; }
    mid.push(q(v, 0.5)); lo.push(q(v, 0.1)); hi.push(q(v, 0.9));
  }
  return { mid, lo, hi };
}

const labels = {
  zh: {
    dev: "开发集上报告的分数", hold: "保留集（旧集）", raw: "新保留集的原始分数", linked: "经锚题链接回旧集",
    y: "成功率", x: "改进循环的轮次", swap: "换保留集",
    read: "开发集 {n} 个任务、每轮比较 {c} 个候选、每轮修 {f} 个具体任务（为说明而设的模拟数据，{reps} 次重复）：第 {R} 轮开发集上报告的分数中位数 {d}（10% 到 90% 的重复在 {dl} 到 {dh}），同一版本在旧保留集上的期望中位数 {tr}。按各次重复平均，两者差 {gap} 个百分点，其中专门的修改占 {gfx}，在开发集上挑选占 {gsel}（第 1 轮时挑选占 {gsel1}）。{swap}",
    swapOn: "第 {s} 轮起保留集换成 20 个锚题加 20 个更难的新任务：第 {R} 轮新集的原始分数 {raw}，经锚题链接回旧集的刻度后 {lk}（{ll} 到 {lh}）。",
    swapOff: "第 {R} 轮保留集实测 {h}（{hl} 到 {hh}）。",
    describe: "改进循环中开发集与保留集的分数（为说明而设的模拟数据）：开发集 {n} 个任务、每轮 {c} 个候选、每轮修 {f} 个具体任务时，第 {R} 轮开发集 {d}、保留集 {h}。",
  },
  en: {
    dev: "Reported development score", hold: "Held-out set (old set)", raw: "New held-out set, raw", linked: "Linked to the old set by anchor items",
    y: "Success rate", x: "Round of the improvement loop", swap: "held-out set replaced",
    read: "{n} development tasks, {c} candidates compared each round, {f} task-specific fixes a round (simulated data set for illustration, {reps} replicates): at round {R} the reported development score has median {d} (10% to 90% of replicates within {dl} to {dh}), against a median expected {tr} for the same version on the old held-out set. Averaged over replicates the gap is {gap} points: {gfx} from the task-specific fixes and {gsel} from choosing on the development set ({gsel1} at round 1). {swap}",
    swapOn: "From round {s} the held-out set is 20 anchor items plus 20 harder new tasks: at round {R} its raw score is {raw}; linked back to the old set's scale through the anchors, {lk} ({ll} to {lh}).",
    swapOff: "At round {R} the held-out set measures {h} ({hl} to {hh}).",
    describe: "Development and held-out scores over the improvement loop (simulated data set for illustration): with {n} development tasks, {c} candidates and {f} task-specific fixes a round, at round {R} the development set reads {d} and the held-out set {h}.",
  },
};

const params = {
  n: {
    kind: "choice", label: { en: "Development tasks", zh: "开发集的任务数" }, default: 30, control: "buttons",
    options: [30, 60, 120].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
  c: {
    kind: "choice", label: { en: "Candidates compared each round", zh: "每轮比较的候选" }, default: 3, control: "buttons",
    options: [1, 3, 8].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
  f: {
    kind: "choice", label: { en: "Task-specific fixes a round", zh: "每轮针对具体任务的修改" }, default: 2, control: "buttons",
    options: [0, 1, 2, 4].map((v) => ({ value: v, label: { en: String(v), zh: String(v) } })),
  },
  swap: { kind: "toggle", label: { en: "Replace the held-out set at round 8", zh: "第 8 轮换保留集" }, default: true },
} as const;

type P = { n: number; c: number; f: number; swap: boolean };

function stats(p: P) {
  const reps = simulate(p.n, p.c, p.f);
  return { reps, dev: summary(reps, "dev"), hold: summary(reps, "hold"), raw: summary(reps, "raw"), linked: summary(reps, "linked"), truth: summary(reps, "truthOld") };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = stats(p), R_ = ROUNDS;
  const pc = (v: number) => pct(v);
  const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
  const mean = (f: (x: Rep) => number) => s.reps.reduce((a, x) => a + f(x), 0) / s.reps.length;
  const gap = Math.round(mean((x) => x.dev[R_] - x.truthOld[R_]) * 100);
  const gfx = Math.round(mean((x) => x.fix[R_]) * 100);
  const gap1 = Math.round(mean((x) => x.dev[1] - x.truthOld[1]) * 100), gfx1 = Math.round(mean((x) => x.fix[1]) * 100);
  return {
    n: p.n, c: p.c, f: p.f, reps: REPS, R: R_,
    d: pc(s.dev.mid[R_]), dl: pc(s.dev.lo[R_]), dh: pc(s.dev.hi[R_]), tr: pc(s.truth.mid[R_]),
    h: pc(s.hold.mid[R_]), gap: signed(gap), gfx: signed(gfx), gsel: signed(gap - gfx), gsel1: signed(gap1 - gfx1),
    swap: p.swap
      ? tpl(L.swapOn, { s: SWAP, R: R_, raw: pc(s.raw.mid[R_]), lk: pc(s.linked.mid[R_]), ll: pc(s.linked.lo[R_]), lh: pc(s.linked.hi[R_]) })
      : tpl(L.swapOff, { R: R_, h: pc(s.hold.mid[R_]), hl: pc(s.hold.lo[R_]), hh: pc(s.hold.hi[R_]) }),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const s = stats(p);
  const out: string[] = [];
  const items: Swatch[] = [
    { kind: "line", color: R.sut, label: L.dev, width: 2.4 },
    { kind: "line", color: R.s2, label: L.hold, width: 2.4 },
  ];
  if (p.swap) {
    items.push({ kind: "line", color: R.s3, label: L.linked, width: 2.4 });
    items.push({ kind: "dash", color: R.s3, label: L.raw });
  }
  const lg = legend(10, 14, W - 20, items);
  out.push(lg.svg);
  const top = 14 + lg.height + (narrow ? 22 : 12), H = narrow ? 240 : 290;
  const right = W - (narrow ? 12 : 18);
  const all = [...s.dev.lo, ...s.dev.hi, ...s.hold.lo, ...s.hold.hi, ...(p.swap ? [...s.raw.lo, ...s.linked.hi] : [])].filter((v) => !Number.isNaN(v));
  const y0 = Math.max(0, Math.floor(Math.min(...all) * 10) / 10), y1 = Math.min(1, Math.ceil(Math.max(...all) * 10) / 10);
  const yP = linear([y0, y1], [top + H, top]);
  const left = titledLeft({ scale: yP, count: 5, format: (v) => pct(v) }, narrow ? 40 : 54);
  const xR = linear([0, ROUNDS], [left + 6, right - 6]);
  out.push(axis({ scale: yP, orient: "left", at: left, span: [left, right], title: narrow ? undefined : L.y, count: 5, format: (v) => pct(v) }));
  if (narrow) out.push(text(left + 4, top - 8, L.y, { "font-size": TYPE.small, class: "fig-t-muted" }));
  out.push(axis({ scale: xR, orient: "bottom", at: top + H, span: [top, top + H], grid: false, title: L.x, ticks: narrow ? [0, 2, 4, 6, 8, 10, 12] : Array.from({ length: ROUNDS + 1 }, (_, i) => i), format: (v) => String(v) }));
  const rs = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const draw = (ser: Series, from: number, to: number, color: string, dash?: string, bandOn = true) => {
    const xs = rs(from, to);
    if (bandOn) {
      const up = xs.map((r) => `${xR(r).toFixed(1)},${yP(ser.hi[r]).toFixed(1)}`);
      const dn = xs.map((r) => `${xR(r).toFixed(1)},${yP(ser.lo[r]).toFixed(1)}`).reverse();
      out.push(el("path", { d: "M" + up.join("L") + "L" + dn.join("L") + "Z", fill: color, "fill-opacity": 0.16, stroke: "none" }));
    }
    out.push(el("path", { d: "M" + xs.map((r) => `${xR(r).toFixed(1)},${yP(ser.mid[r]).toFixed(1)}`).join("L"), fill: "none", stroke: color, "stroke-width": 2.4, "stroke-dasharray": dash }));
  };
  const holdTo = p.swap ? SWAP - 1 : ROUNDS;
  draw(s.hold, 0, holdTo, R.s2);
  if (p.swap) {
    draw(s.raw, SWAP, ROUNDS, R.s3, "6 4", false);
    draw(s.linked, SWAP, ROUNDS, R.s3);
    const xs = xR(SWAP - 0.5);
    out.push(el("line", { x1: xs, x2: xs, y1: top, y2: top + H, stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "3 3" }));
  }
  draw(s.dev, 0, ROUNDS, R.sut);
  if (p.swap) {
    // The swap line's label beside it, near the top, at the first place clear of the curves
    // and the bands' edges, and off the bands where there is room; drawn last, over them.
    const xs = xR(SWAP - 0.5), w = numWidth(L.swap);
    const pts = (ser: Series, from: number, to: number, k: "lo" | "mid" | "hi") => rs(from, to).map((r) => [xR(r), yP(ser[k][r])] as [number, number]);
    const bandOf = (ser: Series, from: number, to: number) => [...pts(ser, from, to, "hi"), ...pts(ser, from, to, "lo").reverse()];
    const bands = [bandOf(s.hold, 0, holdTo), bandOf(s.linked, SWAP, ROUNDS), bandOf(s.dev, 0, ROUNDS)];
    const hard: Obstacles = { lines: [pts(s.hold, 0, holdTo, "mid"), pts(s.raw, SWAP, ROUNDS, "mid"), pts(s.linked, SWAP, ROUNDS, "mid"), pts(s.dev, 0, ROUNDS, "mid"), ...bands.map((b) => [...b, b[0]])] };
    const side: Array<[number, "start" | "end"]> = xs + 4 + w > right ? [[xs - 4, "end"], [xs + 4, "start"]] : [[xs + 4, "start"], [xs - 4, "end"]];
    const spots: Spot[] = [];
    for (let yy = top + 12; yy < top + H - 4; yy += 10) for (const [sx, an] of side) spots.push([sx, yy, an]);
    const sp = placeLabelSoft(L.swap, TYPE.small, spots, hard, { areas: bands }, { x0: left + 2, y0: top, x1: right, y1: top + H - 1 }) ?? spots[0];
    out.push(text(sp[0], sp[1], L.swap, { "font-size": TYPE.small, "text-anchor": sp[2], class: "fig-t-halo fig-t-muted" }));
  }
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 24, top + H + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c24-overfit",
  title: { en: "Overfitting to the development set", zh: "对开发集的过拟合" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    honest: (p) => ({ ...p, c: 1, f: 0 }),
    large: (p) => ({ ...p, n: 120 }),
  },
});

