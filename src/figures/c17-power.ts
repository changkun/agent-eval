// How many tasks a paired comparison needs to detect a given difference, on the book's
// simulated companion data. For the base and improved versions of a project (M2-H1 and
// M2-H1+, the robot's P3 and P3+) the variance of a per-task difference is split as
// code/stats/compare.py splits it: trials of the two versions on one task are paired by
// trial index, and s2_e, the mean within-task variance of those trial differences, is the
// noise of one trial of each. A per-task difference (each version's mean over its valid
// trials, new minus old) has variance s_d^2 at the design at hand, k0 = 5 trials per
// task, so the between-task variance of the true difference is s2_delta = s_d^2 - s2_e/k0
// (floored at 0; trials lost to infrastructure errors, about 4%, are ignored). With k
// trials per task a per-task difference then has variance s2_delta + s2_e / k, and the
// power of the two-sided 5% paired test of a true difference delta on n tasks is about
// Phi(delta sqrt(n) / sd - 1.96). The dashed line is the unpaired comparison of the
// same design: each version's per-task variance (between-task plus within-task over k,
// split the same way) adds up. The band and the bar at 80% are the 2.5% to 97.5% range
// of 300 resamples of the tasks (every variance re-estimated each time), the
// uncertainty of planning from the data at hand. The data are simulated
// (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear, log } from "bookkit/figures/lib/scale.ts";
import { axis, tickWidth, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readoutNum } from "./lib/intervals.ts";
import { axisGrid, clearOf, gapLines, gapPolyline, hits, leaderTo, placeLabelSoft, textBox, type Box, type Obstacles, type Spot } from "./lib/charts.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { Phi, PhiInv } from "bookkit/figures/lib/stats.ts";
import { rng } from "bookkit/figures/lib/random.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";

type Proj = "coding" | "travel" | "robot";
const PAIR: Record<Proj, [string, string]> = { coding: ["M2-H1", "M2-H1+"], travel: ["M2-H1", "M2-H1+"], robot: ["P3", "P3+"] };
const KS = [1, 3, 5, 10] as const;
const Z975 = PhiInv(0.975), Z80 = PhiInv(0.8);
const N_MIN = 10, N_MAX = 5000;

// Per task: trial index -> outcome, for one system (main design, infrastructure errors left out).
function trialsBy(project: Proj, system: string): Map<string, Map<number, number>> {
  const out = new Map<string, Map<number, number>>();
  for (const r of dataset(project).trials.rows as Record<string, unknown>[]) {
    if (r.system !== system || r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    if (project === "robot" && r.physics !== "nominal") continue;
    const t = r.task as string;
    if (!out.has(t)) out.set(t, new Map());
    (out.get(t) as Map<number, number>).set(Number(r.trial), Number(r.success));
  }
  return out;
}

// What one task contributes to the estimates: its paired trial differences and each
// version's own trial outcomes.
interface TaskRec { e: number[]; ya: number[]; yb: number[] }
interface Comp { sDelta: number; sE: number; vA: number; vB: number; wA: number; wB: number }

const mean = (v: number[]) => v.reduce((s, x) => s + x, 0) / v.length;
const varS = (v: number[]) => { const m = mean(v); return v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1); };
const K0 = 5; // trials per task in the design at hand (coding, travel, robot)

// Between-task variance of one version's per-task means, less the trial noise of a
// mean of K0 trials (floored at 0), and the mean within-task variance.
function split(groups: number[][]): [number, number] {
  const within = mean(groups.filter((v) => v.length >= 2).map(varS));
  return [Math.max(0, varS(groups.map(mean)) - within / K0), within];
}

function components(recs: TaskRec[]): Comp {
  const sE = mean(recs.filter((r) => r.e.length >= 2).map((r) => varS(r.e)));
  const sD2 = varS(recs.map((r) => mean(r.yb) - mean(r.ya)));
  const [vA, wA] = split(recs.map((r) => r.ya));
  const [vB, wB] = split(recs.map((r) => r.yb));
  return { sDelta: Math.max(0, sD2 - sE / K0), sE, vA, vB, wA, wB };
}

interface Fit { comp: Comp; boot: Comp[]; n: number; k: number }
const memo = new Map<Proj, Fit>();
function fit(project: Proj): Fit {
  const hit = memo.get(project);
  if (hit) return hit;
  const [A, B] = PAIR[project];
  const ta = trialsBy(project, A), tb = trialsBy(project, B);
  const recs: TaskRec[] = [];
  for (const [t, ma] of [...ta].sort(([x], [y]) => (x < y ? -1 : 1))) {
    const mb = tb.get(t);
    if (!mb) continue;
    const ks = [...ma.keys()].filter((k) => mb.has(k)).sort((x, y) => x - y);
    recs.push({ e: ks.map((k) => (mb.get(k) as number) - (ma.get(k) as number)), ya: [...ma.values()], yb: [...mb.values()] });
  }
  const r = rng(1717);
  const boot: Comp[] = [];
  for (let b = 0; b < 300; b++) {
    const s: TaskRec[] = [];
    for (let i = 0; i < recs.length; i++) s.push(recs[Math.floor(r() * recs.length)]);
    boot.push(components(s));
  }
  const out = { comp: components(recs), boot, n: recs.length, k: K0 };
  memo.set(project, out);
  return out;
}

const sdPaired = (c: Comp, k: number) => Math.sqrt(c.sDelta + c.sE / k);
const sdUnpaired = (c: Comp, k: number) => Math.sqrt(c.vA + c.vB + (c.wA + c.wB) / k);
const power = (sd: number, delta: number, n: number) => Phi((delta * Math.sqrt(n)) / sd - Z975);
const need = (sd: number, delta: number) => Math.ceil((((Z975 + Z80) * sd) / delta) ** 2);
function quantile(v: number[], q: number): number {
  const s = [...v].sort((a, b) => a - b), i = (s.length - 1) * q, lo = Math.floor(i);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo);
}

const labels = {
  zh: {
    pairedK: "配对，每个任务 {k} 次", others: "配对，其他试验次数", unpaired: "不配对，{k} 次", band: "自助法 95% 范围",
    power: "检出这个差的功效", tasks: "任务数（对数刻度）", here: "手头 {n}", need: "80%：{n}", needOut: "80%：{n}，在横轴之外",
    tok_rate: "，按一次试验十万到一百万 token，约 {lo}到 {hi} token", tok_robot: "，学习得到的策略每次几分钟仿真",
    read: "{name}（模拟数据）：检出 {d} 个百分点的真实差，配对、每个任务 {k} 次试验时，80% 功效约需 {n} 个任务（自助法 95% 范围 {lo} 到 {hi}），两个版本共 {trials} 次试验{tok}。不配对约需 {nu} 个任务。手头 {n0} 个任务、每个 {k0} 次时，功效约 {p0}。",
    describe: "{name}的模拟数据中，检出 {d} 个百分点的差、每个任务 {k} 次试验时，配对比较约需 {n} 个任务达到 80% 功效（范围 {lo} 到 {hi}），不配对约需 {nu} 个。",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目", name_robot: "机器人项目",
    more: "超过 {n}",
  },
  en: {
    pairedK: "Paired, {k} trials per task", others: "Paired, other numbers of trials", unpaired: "Unpaired, {k} trials", band: "Bootstrap 95% range",
    power: "Power to detect the difference", tasks: "Tasks (log scale)", here: "at hand {n}", need: "80%: {n}", needOut: "80%: {n}, beyond the axis",
    tok_rate: ", about {lo} to {hi} tokens at 100,000 to 1 million tokens per trial", tok_robot: "; a learned policy takes a few minutes of simulation per trial",
    read: "In the {name} (simulated data), detecting a true difference of {d} percentage points with 80% power, paired and with {k} trials per task, takes about {n} tasks (bootstrap 95% range {lo} to {hi}), {trials} trials for the two versions together{tok}. Without pairing it takes about {nu} tasks. With the {n0} tasks at hand and {k0} trials each, the power is about {p0}.",
    describe: "In the {name}'s simulated data, detecting a difference of {d} percentage points with {k} trials per task takes about {n} tasks for 80% power with pairing (range {lo} to {hi}) and about {nu} without.",
    name_coding: "coding project", name_travel: "travel booking and customer service project", name_robot: "robot project",
    more: "over {n}",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
  delta: { kind: "range", label: { en: "Difference to detect", zh: "要检出的差" }, min: 0.02, max: 0.2, default: 0.05, step: 0.005, percent: true },
  k: {
    kind: "choice", label: { en: "Trials per task", zh: "每个任务的试验次数" }, default: 5, control: "buttons",
    options: KS.map((k) => ({ value: k, label: { en: String(k), zh: String(k) } })),
  },
} as const;

type P = { project: Proj; delta: number; k: number };

function stats(p: P) {
  const F = fit(p.project);
  const sd = sdPaired(F.comp, p.k);
  const sds = F.boot.map((c) => sdPaired(c, p.k));
  const sdLo = quantile(sds, 0.025), sdHi = quantile(sds, 0.975);
  return {
    F, sd, sdLo, sdHi,
    n: need(sd, p.delta), nLo: need(sdLo, p.delta), nHi: need(sdHi, p.delta),
    nu: need(sdUnpaired(F.comp, p.k), p.delta),
    p0: power(sdPaired(F.comp, F.k), p.delta, F.n),
  };
}

function words(n: number): string {
  // 1.2 亿 / 1,200 万 style for token totals.
  if (n >= 1e8) return `${(n / 1e8).toFixed(n >= 1e9 ? 0 : 1).replace(/\.0$/, "")} 亿`;
  if (n >= 1e4) return `${Math.round(n / 1e4).toLocaleString("en-US")} 万`;
  return n.toLocaleString("en-US");
}
function wordsEn(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, "")} billion`;
  if (n >= 1e6) return `${Math.round(n / 1e6).toLocaleString("en-US")} million`;
  return n.toLocaleString("en-US");
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], s = stats(p);
  const cap = (n: number) => (n > 99999 ? tpl(L.more, { n: "99,999" }) : n.toLocaleString("en-US"));
  const trials = 2 * s.n * p.k;
  const w = lang === "zh" ? words : wordsEn;
  const tok = p.project === "robot" ? L.tok_robot : tpl(L.tok_rate, { lo: w(trials * 1e5), hi: w(trials * 1e6) });
  return {
    name: L[`name_${p.project}`], d: (p.delta * 100).toFixed(1).replace(/\.0$/, ""), k: p.k,
    n: cap(s.n), lo: cap(s.nLo), hi: cap(s.nHi), nu: cap(s.nu), trials: trials.toLocaleString("en-US"), tok,
    n0: s.F.n, k0: s.F.k, p0: pct(s.p0),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const s = stats(p), F = s.F;
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: tpl(L.pairedK, { k: p.k }), width: 2.6 },
    { kind: "band", color: R.sutBand, label: L.band },
    { kind: "line", color: R.sut, label: L.others, width: 1.2, opacity: 0.45 },
    { kind: "dash", color: R.s2, label: tpl(L.unpaired, { k: p.k }) },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + (narrow ? 22 : 12), H = narrow ? 230 : 280;
  // The last tick label ("5,000") is centred on the right end: leave room for its half.
  const right = W - Math.max(narrow ? 12 : 18, Math.ceil(tickWidth("5,000") / 2) + 4);
  const yP = linear([0, 1], [top + H, top]);
  const left = titledLeft({ scale: yP, count: 5, format: (v) => pct(v) }, narrow ? 40 : 54);
  const xN = log([N_MIN, N_MAX], [left, right]);
  const xTicks = narrow ? [10, 30, 100, 300, 1000, 5000] : [10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  // The axes and the 80% line go in once the labels have their places (below), so the
  // gridlines, and the 80% line where a label has to sit across it, stop short of them.
  const axesAt = out.length;
  out.push("", "");
  if (narrow) out.push(text(left + 4, top - 8, L.power, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const curve = (sd: number) => {
    const pts: Array<[number, number]> = [];
    for (let i = 0; i <= 160; i++) { const n = N_MIN * Math.pow(N_MAX / N_MIN, i / 160); pts.push([xN(n), yP(power(sd, p.delta, n))]); }
    return pts;
  };
  const path = (sd: number) => curve(sd).map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`);
  // The band: power at the 2.5% and 97.5% bootstrap quantiles of the per-task SD
  // (power falls as the SD grows, so these are the band's two edges).
  const up = path(s.sdLo), dn = path(s.sdHi).reverse();
  out.push(el("path", { d: "M" + up.join("L") + "L" + dn.join("L") + "Z", fill: R.sutBand, stroke: "none" }));
  // The thin curves go in once the labels have their places: the two labels below may sit
  // across one, which then stops short of them.
  const thinAt = out.length;
  out.push("");
  out.push(el("path", { d: "M" + path(sdUnpaired(F.comp, p.k)).join("L"), fill: "none", stroke: R.s2, "stroke-width": 2, "stroke-dasharray": "6 4" }));
  out.push(el("path", { d: "M" + path(s.sd).join("L"), fill: "none", stroke: R.sut, "stroke-width": 2.6 }));

  // Labels keep clear of every curve, the band's edge, the dots, the range bar and each
  // other; off the band and the 80% line where there is room.
  const band = [...curve(s.sdLo), ...curve(s.sdHi).reverse()];
  const thin = KS.filter((k) => k !== p.k);
  const curves = [curve(s.sd), curve(sdUnpaired(F.comp, p.k)), ...thin.map((k) => curve(sdPaired(F.comp, k)))];
  const y80 = yP(0.8), line80: Array<[number, number]> = [[left, y80], [right, y80]];
  const clampN = (n: number) => Math.min(N_MAX, Math.max(N_MIN, n));
  const ph = power(sdPaired(F.comp, F.k), p.delta, F.n);
  const cx = xN(F.n), cy = yP(ph), here = tpl(L.here, { n: F.n });
  const ringIn = s.n >= N_MIN && s.n <= N_MAX;
  // `placed` holds the labels (for the lines to stop short of); the hard obstacles also
  // hold the range bar.
  const placed: Box[] = narrow ? [textBox(left + 4, top - 8, L.power)] : [];
  const bar: Box = { x0: xN(clampN(s.nLo)) - 2.5, y0: y80 - 2.5, x1: xN(clampN(s.nHi)) + 2.5, y1: y80 + 2.5 };
  const thinCurves = curves.slice(2);
  const hard: Obstacles = {
    lines: [...curves.slice(0, 2), [...band, band[0]]],
    dots: [[cx, cy, 4.5], ...(ringIn ? [[xN(s.n), y80, 5.5]] : [])] as Array<[number, number, number]>,
    boxes: [...placed, bar],
  };
  const soft: Obstacles = { areas: [band], lines: [line80, ...thinCurves] };
  const ceiling = top - (narrow ? 4 : 8);
  const plotBox = { x0: left + 2, y0: ceiling, x1: right, y1: top + H - 2 };
  const thinLabels: string[] = [];
  // Labels for the thin curves at their 50% crossing, when that falls inside the plot:
  // right of the crossing, else above-left or below-right of it, off the curve; where the
  // curves crowd there, the same at another power along the curve.
  for (const k of thin) {
    const sdk = sdPaired(F.comp, k), n50 = ((Z975 * sdk) / p.delta) ** 2;
    if (n50 < N_MIN * 1.3 || n50 > N_MAX / 1.3) continue;
    const sk = `${k}`, spots: Spot[] = [];
    for (const pw of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.85]) {
      const n = (((Z975 + PhiInv(pw)) * sdk) / p.delta) ** 2;
      if (n < N_MIN || n > N_MAX) continue;
      const x0 = xN(n), y0 = yP(pw);
      spots.push([x0 + 4, y0 + 4, "start"], [x0 - 6, y0 - 2, "end"], [x0 + 6, y0 + 10, "start"], [x0 - 6, y0 - 12, "end"], [x0 + 6, y0 + 20, "start"], [x0 - 6, y0 - 22, "end"]);
    }
    const sp = placeLabelSoft(sk, TYPE.small, spots, { ...hard, lines: [...hard.lines!, ...thinCurves] }, soft, plotBox) ?? spots[0];
    const b = textBox(sp[0], sp[1], sk, TYPE.small, sp[2]);
    placed.push(b); hard.boxes!.push(b);
    thinLabels.push(text(sp[0], sp[1], sk, { "font-size": TYPE.small, "text-anchor": sp[2], class: "fig-t-halo fig-t-muted" }));
  }
  out.push(...thinLabels);
  // The bar of the bootstrap range on the 80% line, and the ring at the estimate. When the
  // estimate falls outside the axis, the label stands at that end instead of a ring.
  out.push(el("line", { x1: xN(clampN(s.nLo)), x2: xN(clampN(s.nHi)), y1: y80, y2: y80, stroke: R.sut, "stroke-width": 5, opacity: 0.35, "stroke-linecap": "round" }));
  // The 80% label and the label of the design at hand are placed together; the pair that
  // stays in the plot and runs into the fewest labels and marks is taken, the nearest
  // places first.
  let need: [number, string, "start" | "middle" | "end"];
  if (ringIn) {
    out.push(el("circle", { cx: xN(s.n), cy: y80, r: 5.5, fill: C.paper, stroke: R.sut, "stroke-width": 2.2 }));
    const anchor = xN(s.n) > right - 70 ? "end" : xN(s.n) < left + 50 ? "start" : "middle";
    need = [xN(s.n), tpl(L.need, { n: s.n.toLocaleString("en-US") }), anchor];
  } else if (s.n > N_MAX) need = [right - 2, tpl(L.needOut, { n: s.n.toLocaleString("en-US") }), "end"];
  else need = [left + 6, tpl(L.needOut, { n: s.n.toLocaleString("en-US") }), "start"];
  out.push(el("circle", { cx, cy, r: 4.5, fill: C.paper, stroke: C.ink2, "stroke-width": 1.8 }));
  // Places for the 80% label: centred above or below the ring, then beside it (upper left
  // or lower right first, where the curve through the ring is not).
  const [nx, nStr, nAnchor] = need;
  const needSpots: Spot[] = [[nx, y80 - 11, nAnchor], [nx, y80 + 18, nAnchor], [nx, y80 - 23, nAnchor], [nx, y80 + 30, nAnchor]];
  if (ringIn) needSpots.push([nx - 9, y80 - 7, "end"], [nx + 9, y80 + 16, "start"], [nx - 9, y80 - 19, "end"], [nx + 9, y80 + 28, "start"], [nx + 9, y80 - 7, "start"], [nx - 9, y80 + 16, "end"]);
  // Then along the 80% line beyond either end of the range bar, nearest first; outside the
  // axis, down or up the plot's edge.
  if (ringIn) for (let m = 0; 12 * m < right - left; m++) needSpots.push([bar.x1 + 4 + 12 * m, y80 - 6, "start"], [bar.x0 - 4 - 12 * m, y80 - 6, "end"], [bar.x1 + 4 + 12 * m, y80 + 15, "start"], [bar.x0 - 4 - 12 * m, y80 + 15, "end"]);
  else for (let yy = y80 + 42; yy < top + H - 4; yy += 12) needSpots.push([nx, yy, nAnchor]);
  // Places for the label of the design at hand: around its circle, then farther out with a
  // thin leader to the circle, so it can leave the band and the curves through the circle.
  const near: Spot[] = [
    [cx + 7, cy - 6, "start"], [cx + 7, cy + 15, "start"], [cx - 7, cy - 6, "end"], [cx - 7, cy + 15, "end"],
    [cx + 9, cy + 4, "start"], [cx - 9, cy + 4, "end"],
  ];
  const far: Spot[] = [];
  for (const d of [26, 38, 50, 62, 74, 92, 112, 132]) for (const dy of [-d, d, -d / 2, d / 2]) for (const dx of [-d, d, -d / 2, d / 2, 0]) far.push([cx + dx, cy + dy + 4, dx > 0 ? "start" : dx < 0 ? "end" : "middle"]);
  const inPlot = (b: Box) => b.x0 >= plotBox.x0 && b.x1 <= plotBox.x1 && b.y0 >= plotBox.y0 && b.y1 <= plotBox.y1;
  let best: { cost: number; ns: Spot; spot: Spot; lead: boolean } | undefined;
  for (const [i, ns] of needSpots.entries()) {
    const nb = textBox(ns[0], ns[1], nStr, TYPE.small, ns[2]);
    const nCost = (inPlot(nb) ? 0 : 1e6) + 100 * hits(nb, hard) + 3 * hits(nb, soft) + i * 2;
    if (best && nCost >= best.cost) continue;
    [...near, ...far].forEach((sp, j) => {
      const lead = j >= near.length;
      const hb = textBox(sp[0], sp[1], here, TYPE.small, sp[2]);
      let cost = nCost + (inPlot(hb) ? 0 : 1e6) + 100 * hits(hb, { ...hard, boxes: [...hard.boxes!, nb] }) + 3 * hits(hb, soft) + (lead ? 20 + j * 0.2 : j);
      if (lead) {
        const ld = leaderTo(hb, [cx, cy, 5.5]);
        // A leader never runs through a label; crossing a curve or the range bar costs a little.
        if (!clearOf(nb, { lines: [ld] }, 0) || placed.some((o) => !clearOf(o, { lines: [ld] }, 0))) cost += 1e5;
        if (!clearOf(bar, { lines: [ld] }, 0)) cost += 4;
        cost += 2 * hits({ x0: Math.min(ld[0][0], ld[1][0]), y0: Math.min(ld[0][1], ld[1][1]), x1: Math.max(ld[0][0], ld[1][0]), y1: Math.max(ld[0][1], ld[1][1]) }, { lines: curves }, 0);
      }
      if (!best || cost < best.cost) best = { cost, ns, spot: sp, lead };
    });
  }
  const bb = best!;
  const nb = textBox(bb.ns[0], bb.ns[1], nStr, TYPE.small, bb.ns[2]), hb = textBox(bb.spot[0], bb.spot[1], here, TYPE.small, bb.spot[2]);
  placed.push(nb, hb);
  out[thinAt] = thinCurves.flatMap((c) => gapPolyline(c, [nb, hb]).map((pc) => el("path", { d: "M" + pc.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join("L"), fill: "none", stroke: R.sut, "stroke-width": 1.2, opacity: 0.45 }))).join("");
  if (bb.lead) {
    const [[a1, b1], [a2, b2]] = leaderTo(hb, [cx, cy, 5.5]);
    out.push(el("line", { x1: a1, y1: b1, x2: a2, y2: b2, stroke: C.ink3, "stroke-width": 0.8 }));
  }
  out.push(text(bb.ns[0], bb.ns[1], nStr, { "font-size": TYPE.small, "text-anchor": bb.ns[2], class: "fig-t-halo fig-t-strong" }));
  out.push(text(bb.spot[0], bb.spot[1], here, { "font-size": TYPE.small, "text-anchor": bb.spot[2], class: "fig-t-halo fig-t-muted" }));
  out[axesAt] = [
    axis({ scale: yP, orient: "left", at: left, span: [left, right], grid: false, title: narrow ? undefined : L.power, count: 5, format: (v) => pct(v) }),
    ...axisGrid(yP, "left", [left, right], { count: 5 }, placed),
    axis({ scale: xN, orient: "bottom", at: top + H, span: [top, top + H], grid: false, title: L.tasks, ticks: xTicks, format: (v) => v.toLocaleString("en-US") }),
    ...axisGrid(xN, "bottom", [top, top + H], { ticks: xTicks }, placed),
  ].join("");
  out[axesAt + 1] = gapLines([[left, y80, right, y80]], placed, { stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "4 3" }).join("");
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 24, top + H + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c17-power",
  title: { en: "Tasks needed to detect a difference", zh: "检出一个差需要多少任务" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    k1: (p) => ({ ...p, k: 1 }),
    k10: (p) => ({ ...p, k: 10 }),
    robot: (p) => ({ ...p, project: "robot" }),
  },
});
