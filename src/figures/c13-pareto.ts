// Success against cost per trial on the book's simulated companion data, with the Pareto
// frontier drawn from point estimates and its uncertainty, as code/stats/metrics.py
// computes them (the pareto mode). Main design only, trials with an infrastructure error
// left out. A system's success rate is the mean over tasks of its per-task rate; its cost
// is the mean over all its valid trials (wall-clock seconds, or tokens in and out). A
// system is on the frontier when no other system is at least as successful and at most
// as costly, and better on one of the two. The task bootstrap resamples the tasks with
// replacement, the same draw for every system, 1,000 times with mulberry32 seed 13 (the
// script's default), and gives each system a 95% range on both axes and the share of
// resamples in which it is on the frontier. The data are simulated; the systems are not
// real models, and tokens of different models are not the same unit (chapter 9).

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, labelWidth, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { dataset } from "./lib/dataset.ts";
import { mulberry32, quantile, readoutFit } from "./lib/budget.ts";
import { axisGrid, clearOf, gapLines, textBox } from "./lib/charts.ts";

type Proj = "coding" | "travel";
type Cost = "seconds" | "tokens";
const REPS = 1000, SEED = 13;

const labels = {
  zh: {
    y: "成功率", x_seconds: "每次试验的时间（秒）", x_tokens: "每次试验的 token（万）",
    front: "点估计画出的前沿", on: "在前沿上的系统", off: "不在前沿上的系统", range: "95% 范围（任务自助法）",
    bars: "在 1,000 次重抽中落在前沿上的比例",
    read: "{name}（模拟数据，{n} 个任务）：按{cost}计，点估计画出的前沿上是 {front}。对任务重抽 1,000 次，{freq}。{note}",
    freqItem: "{s} 在 {f} 的重抽里落在前沿上",
    noteTokens: "不同模型的 token 不是同一个单位，这一种计法只作对照。", noteSeconds: "",
    cost_seconds: "时间", cost_tokens: " token ",
    describe: "{name}的模拟数据中，按{cost}计，点估计画出的帕累托前沿上是 {front}；重抽任务时，{freq}。",
    name_coding: "编码与运维项目", name_travel: "旅行预订与客服项目", sep: "，", and: "；",
  },
  en: {
    y: "Success rate", x_seconds: "Time per trial (seconds)", x_tokens: "Tokens per trial (thousands)",
    front: "Frontier from point estimates", on: "On the frontier", off: "Not on the frontier", range: "95% range (task bootstrap)",
    bars: "Share of 1,000 resamples in which the system is on the frontier",
    read: "{name} (simulated data, {n} tasks): by {cost}, the frontier drawn from point estimates has {front} on it. With the tasks resampled 1,000 times, the share of resamples in which each system is on the frontier is {freq}. {note}",
    freqItem: "{f} for {s}",
    noteTokens: "Tokens of different models are not the same unit, so this way of counting is only for contrast.", noteSeconds: "",
    cost_seconds: "time", cost_tokens: "tokens",
    describe: "{name} (simulated data): by {cost}, the Pareto frontier drawn from point estimates has {front} on it; when the tasks are resampled, the share of resamples in which each system is on the frontier is {freq}.",
    name_coding: "Coding and operations project", name_travel: "Travel booking and customer service project", sep: ", ", and: "; ",
  },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "travel", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding and operations", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel booking and customer service", zh: "旅行预订与客服" } },
    ],
  },
  cost: {
    kind: "choice", label: { en: "Cost", zh: "花费" }, default: "seconds", control: "buttons",
    options: [
      { value: "seconds", label: { en: "Time", zh: "时间" } },
      { value: "tokens", label: { en: "Tokens", zh: "token" } },
    ],
  },
} as const;

type P = { project: Proj; cost: Cost };

// Not dominated: no other system with success at least as high and cost at least as low,
// better in one. A small tolerance keeps rates that are equal in exact arithmetic equal
// whatever the order of summation (the script uses the same).
function onFrontier(S: number[], Cs: number[]): boolean[] {
  const es = 1e-12, ec = 1e-9 * Math.max(1, ...Cs.map(Math.abs));
  return S.map((s, i) => !S.some((sj, j) => j !== i && sj >= s - es && Cs[j] <= Cs[i] + ec && (sj > s + es || Cs[j] < Cs[i] - ec)));
}

interface Result {
  systems: string[]; n: number; S: number[]; Cs: number[]; on: boolean[];
  sLo: number[]; sHi: number[]; cLo: number[]; cHi: number[]; freq: number[];
}
const memo = new Map<string, Result>();
function compute(project: Proj, cost: Cost): Result {
  const key = `${project}/${cost}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const ds = dataset(project);
  const systems = (ds.systems.rows as Record<string, unknown>[]).map((r) => r.system as string);
  const tasks = (ds.tasks.rows as Record<string, unknown>[]).map((r) => r.task as string);
  const si = new Map(systems.map((s, i) => [s, i])), ti = new Map(tasks.map((t, i) => [t, i]));
  const Z = () => systems.map(() => tasks.map(() => 0));
  const succ = Z(), spend = Z(), cnt = Z();
  for (const r of ds.trials.rows as Record<string, unknown>[]) {
    if (r.infra_error) continue;
    if (project === "coding" && r.resource !== "standard") continue;
    if (project === "travel" && r.user !== "U1") continue;
    const i = si.get(r.system as string), j = ti.get(r.task as string);
    if (i === undefined || j === undefined) continue;
    succ[i][j] += Number(r.success);
    spend[i][j] += cost === "tokens" ? Number(r.tokens_in) + Number(r.tokens_out) : Number(r.seconds);
    cnt[i][j] += 1;
  }
  const stats = (idx: number[]) => {
    const S: number[] = [], Cs: number[] = [];
    for (let i = 0; i < systems.length; i++) {
      let rs = 0, rn = 0, sp = 0, n = 0;
      for (const j of idx) {
        if (cnt[i][j] > 0) { rs += succ[i][j] / cnt[i][j]; rn++; }
        sp += spend[i][j];
        n += cnt[i][j];
      }
      S.push(rs / rn);
      Cs.push(sp / n);
    }
    return { S, Cs };
  };
  const all = tasks.map((_, j) => j);
  const base = stats(all);
  const u = mulberry32(SEED), T = tasks.length;
  const sB: number[][] = systems.map(() => []), cB: number[][] = systems.map(() => []);
  const freq = systems.map(() => 0);
  for (let r = 0; r < REPS; r++) {
    const idx = Array.from({ length: T }, () => Math.floor(u() * T));
    const b = stats(idx), on = onFrontier(b.S, b.Cs);
    for (let i = 0; i < systems.length; i++) {
      sB[i].push(b.S[i]);
      cB[i].push(b.Cs[i]);
      if (on[i]) freq[i]++;
    }
  }
  const out: Result = {
    systems, n: T, S: base.S, Cs: base.Cs, on: onFrontier(base.S, base.Cs),
    sLo: sB.map((v) => quantile(v, 0.025)), sHi: sB.map((v) => quantile(v, 0.975)),
    cLo: cB.map((v) => quantile(v, 0.025)), cHi: cB.map((v) => quantile(v, 0.975)),
    freq: freq.map((f) => f / REPS),
  };
  memo.set(key, out);
  return out;
}

// Tokens are counted in units of ten thousand in Chinese and in thousands in English,
// as the axis title of each edition says.
const scaleCost = (cost: Cost, lang: Lang) => (v: number) => (cost === "tokens" ? v / (lang === "zh" ? 1e4 : 1e3) : v);

function vars(p: P, lang: Lang) {
  const L = labels[lang], r = compute(p.project, p.cost);
  const order = r.systems.map((_, i) => i).sort((a, b) => r.Cs[a] - r.Cs[b]);
  const onFront = order.filter((i) => r.on[i]).map((i) => r.systems[i]);
  const front = lang === "zh" ? onFront.join("、") : new Intl.ListFormat("en").format(onFront);
  // Every system that is on the frontier in at least 5% of resamples, most often first.
  const listed = r.systems.map((_, i) => i).filter((i) => r.freq[i] >= 0.05).sort((a, b) => r.freq[b] - r.freq[a]);
  const items = listed.map((i) => tpl(L.freqItem, { s: r.systems[i], f: pct(r.freq[i]) }));
  const freq = lang === "zh" ? items.join(L.sep) : new Intl.ListFormat("en").format(items);
  return {
    name: L[`name_${p.project}`], n: r.n, cost: L[`cost_${p.cost}`], front, freq,
    note: p.cost === "tokens" ? L.noteTokens : L.noteSeconds,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const r = compute(p.project, p.cost), sc = scaleCost(p.cost, lang);
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.front, width: 2 },
    { kind: "dot", color: R.sut, label: L.on },
    { kind: "ring", color: C.ink3, label: L.off },
    { kind: "line", color: C.ink3, label: L.range, width: 1.2, opacity: 0.6 },
  ]);
  const out: string[] = [lg.svg];
  const t1 = 14 + lg.height + 10, H = narrow ? 280 : 270;
  const ys = [...r.sLo, ...r.sHi];
  const yDom: [number, number] = [Math.floor(Math.min(...ys) * 20) / 20, Math.ceil(Math.max(...ys) * 20) / 20];
  const y = linear(yDom, [t1 + H, t1]);
  const pctF = (v: number) => pct(v);
  const left = titledLeft({ scale: y, count: 5, format: pctF }, narrow ? 40 : 52);
  const right = W - (narrow ? 64 : 96);
  const xs = [...r.cLo, ...r.cHi].map(sc);
  // More room on the left than on the right, so a label can sit left of the leftmost
  // points without touching the y-axis line (the right has the margin beyond the plot).
  const span = Math.max(...xs) - Math.min(...xs);
  const x = linear([Math.min(...xs) - span * 0.1, Math.max(...xs) + span * 0.04], [left, right]);
  const xFmt = (v: number) => (lang === "zh" ? String(Math.round(v)) : Math.round(v).toLocaleString("en-US"));
  // The axes go in once the labels have their places (below), so the gridlines stop short
  // of them.
  const axesAt = out.length;
  out.push("");

  // Ranges first, so the points sit on top of them; they go in once the labels have their
  // places (below), stopped short of a label that could not avoid one.
  const rangesAt = out.length;
  out.push("");
  // The frontier as a staircase: from each frontier point across to the next one's cost,
  // then up to its success rate.
  const fr = r.systems.map((_, i) => i).filter((i) => r.on[i]).sort((a, b) => r.Cs[a] - r.Cs[b]);
  const stair: Array<[number, number]> = [];
  fr.forEach((i, k) => {
    if (k > 0) stair.push([x(sc(r.Cs[i])), y(r.S[fr[k - 1]])]);
    stair.push([x(sc(r.Cs[i])), y(r.S[i])]);
  });
  if (stair.length > 1) out.push(el("path", { d: linePath(stair), fill: "none", stroke: R.sut, "stroke-width": 2 }));
  // Labels are placed one at a time, frontier systems first, each at the candidate spot
  // (above, below, left or right of its point) that overlaps least with labels already
  // placed, with every point, and with the range lines, stays inside the plot, and is not
  // nearer to another point than to its own.
  const items = r.systems.map((s, i) => ({ i, s, x: x(sc(r.Cs[i])), y: y(r.S[i]) }));
  for (const it of items) {
    const on = r.on[it.i];
    out.push(el("circle", { cx: it.x, cy: it.y, r: on ? 4.8 : 4.2, fill: on ? R.sut : C.paper, stroke: on ? C.paper : C.ink3, "stroke-width": on ? 1.5 : 1.8 }));
  }
  type Box = { x0: number; x1: number; y0: number; y1: number };
  const placed: Box[] = [];
  // The labels' boxes as drawn (for the lines that stop short of them) and the leaders.
  const drawn: Box[] = [];
  const leaders: Array<Array<[number, number]>> = [];
  // Segments a label must not cross: both range lines of every system and each step
  // of the frontier staircase.
  const segs: Box[] = r.systems.flatMap((_, i) => [
    { x0: x(sc(r.cLo[i])), x1: x(sc(r.cHi[i])), y0: y(r.S[i]), y1: y(r.S[i]) },
    { x0: x(sc(r.Cs[i])), x1: x(sc(r.Cs[i])), y0: y(r.sHi[i]), y1: y(r.sLo[i]) },
  ]);
  for (let k = 1; k < stair.length; k++) {
    const [[ax, ay], [bx2, by]] = [stair[k - 1], stair[k]];
    segs.push({ x0: Math.min(ax, bx2), x1: Math.max(ax, bx2), y0: Math.min(ay, by), y1: Math.max(ay, by) });
  }
  // Does the segment from (x1, y1) to (x2, y2) cross an axis-aligned segment sg?
  const crossesLeader = (x1: number, y1: number, x2: number, y2: number, sg: Box) => {
    if (sg.y0 === sg.y1) {
      if ((y1 - sg.y0) * (y2 - sg.y0) >= 0) return false;
      const xc = x1 + ((sg.y0 - y1) / (y2 - y1)) * (x2 - x1);
      return xc > sg.x0 && xc < sg.x1;
    }
    if ((x1 - sg.x0) * (x2 - sg.x0) >= 0) return false;
    const yc = y1 + ((sg.x0 - x1) / (x2 - x1)) * (y2 - y1);
    return yc > sg.y0 && yc < sg.y1;
  };
  const inter = (a: Box, b: Box) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const crosses = (a: Box, sgm: Box) => sgm.x0 <= a.x1 && sgm.x1 >= a.x0 && sgm.y0 <= a.y1 && sgm.y1 >= a.y0;
  const order = [...items].sort((a, b) => Number(r.on[b.i]) - Number(r.on[a.i]) || r.freq[b.i] - r.freq[a.i]);
  for (const it of order) {
    const i = it.i, on = r.on[i];
    const label = lang === "zh" ? `${it.s}（${pct(r.freq[i])}）` : `${it.s} (${pct(r.freq[i])})`;
    // Latin at 7.8 px per letter: the labels hold wide letters (M, H, %), and a narrower
    // estimate let leaders and lines run into the ends of them.
    const w = labelWidth(label, 7.8, TYPE.small);
    // Near spots first; the far ones (marked lead) get a thin leader line to the point.
    const near: Array<{ dx: number; dy: number; anchor: "start" | "end" | "middle"; lead?: boolean }> = [
      { dx: 7, dy: -6, anchor: "start" }, { dx: 7, dy: 15, anchor: "start" },
      { dx: -7, dy: -6, anchor: "end" }, { dx: -7, dy: 15, anchor: "end" },
      { dx: 0, dy: -10, anchor: "middle" }, { dx: 0, dy: 20, anchor: "middle" },
      { dx: 9, dy: 4, anchor: "start" }, { dx: -9, dy: 4, anchor: "end" },
    ];
    const far = [-68, -56, -44, -34, -22, 30, 42, 54, 66].flatMap((dy) => [
      ...[-40, -20, 12, 32, 52].flatMap((dx) => [
        { dx, dy, anchor: "start" as const, lead: true }, { dx: -dx, dy, anchor: "end" as const, lead: true },
      ]),
      { dx: 0, dy, anchor: "middle" as const, lead: true },
    ]);
    const cands = [...near, ...far];
    let best = { score: Infinity, lx: 0, ly: 0, anchor: "start" as "start" | "end" | "middle", box: { x0: 0, x1: 0, y0: 0, y1: 0 }, lead: false };
    cands.forEach((c, k) => {
      const lx = it.x + c.dx, ly = it.y + c.dy;
      const x0 = c.anchor === "start" ? lx : c.anchor === "end" ? lx - w : lx - w / 2;
      const box = { x0: x0 - 1, x1: x0 + w + 1, y0: ly - 9, y1: ly + 2 };
      // Far spots cost a little more the farther the label sits from its point.
      let score = k * 0.1 + (c.lead ? 8 + Math.hypot(c.dx, c.dy) * 0.05 : 0);
      // Keep clear of the y-axis line by more than a stroke, and inside the figure.
      if (box.x0 < left + 8 || box.x1 > W - 2 || box.y0 < t1 - 6 || box.y1 > t1 + H - 2) score += 400;
      for (const b of placed) score += inter(box, b) * 4;
      for (const q of items) {
        const pb = { x0: q.x - 5, x1: q.x + 5, y0: q.y - 5, y1: q.y + 5 };
        score += inter(box, pb) * 6;
      }
      // Crossing a range line costs more than a leader, so a label moves away instead.
      for (const sgm of segs) if (crosses(box, sgm)) score += 30;
      // Nor run into another label's leader.
      if (!clearOf(box, { lines: leaders }, 0)) score += 30;
      // A label without a leader must be clearly nearer to its own point than to any
      // other, measured from the point to the nearest edge of the label.
      const gapTo = (q: { x: number; y: number }) => Math.hypot(Math.max(box.x0 - q.x, 0, q.x - box.x1), Math.max(box.y0 - q.y, 0, q.y - box.y1));
      const own = gapTo(it);
      if (!c.lead && items.some((q) => q.i !== i && gapTo(q) < own + 8)) score += 60;
      // A label at the end of a leader must still not sit next to another point, and the
      // leader itself should cross as few lines as possible.
      if (c.lead) {
        if (items.some((q) => q.i !== i && gapTo(q) < 12)) score += 60;
        const ex = Math.max(box.x0, Math.min(it.x, box.x1)), ey = box.y1 < it.y ? box.y1 : box.y0;
        segs.forEach((sg, k) => {
          if (k === 2 * i || k === 2 * i + 1) return; // its own range lines start at the point
          if (crossesLeader(it.x, it.y, ex, ey, sg)) score += 12;
        });
        // A leader through a label already placed costs as much as a label on a line.
        if (placed.some((b) => !clearOf(b, { lines: [[[it.x, it.y], [ex, ey]]] }, 0))) score += 30;
      }
      if (score < best.score) best = { score, lx, ly, anchor: c.anchor, box, lead: !!c.lead };
    });
    placed.push(best.box);
    if (best.lead) {
      const bx = Math.max(best.box.x0, Math.min(it.x, best.box.x1));
      const by = best.box.y1 < it.y ? best.box.y1 : best.box.y0;
      out.push(el("line", { x1: it.x, y1: it.y, x2: bx, y2: by, stroke: C.ink3, "stroke-width": 0.8 }));
      leaders.push([[it.x, it.y], [bx, by]]);
    }
    drawn.push(textBox(best.lx, best.ly, label, TYPE.small, best.anchor), best.box);
    out.push(text(best.lx, best.ly, label, { "font-size": TYPE.small, "text-anchor": best.anchor, class: on ? "fig-t-halo" : "fig-t-muted fig-t-halo" }));
  }

  out[rangesAt] = r.systems.flatMap((_, i) => {
    const cx = x(sc(r.Cs[i])), cy = y(r.S[i]);
    return [
      ...gapLines([[x(sc(r.cLo[i])), cy, x(sc(r.cHi[i])), cy]], drawn, { stroke: C.ink3, "stroke-width": 1.2, opacity: 0.55 }),
      ...gapLines([[cx, y(r.sLo[i]), cx, y(r.sHi[i])]], drawn, { stroke: C.ink3, "stroke-width": 1.2, opacity: 0.55 }),
    ];
  }).join("");
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, title: L.y, count: 5, format: pctF }),
    ...axisGrid(y, "left", [left, right], { count: 5 }, drawn),
    axis({ scale: x, orient: "bottom", at: t1 + H, span: [t1, t1 + H], grid: false, title: L[`x_${p.cost}`], count: narrow ? 4 : 6, format: xFmt }),
    ...axisGrid(x, "bottom", [t1, t1 + H], { count: narrow ? 4 : 6 }, drawn),
  ].join("");
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, t1 + H + 56);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c13-pareto",
  title: { en: "The frontier of success rate and cost, and its uncertainty", zh: "成功率与花费的前沿及其不确定性" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    coding: (p) => ({ ...p, project: "coding" }),
    codingTokens: (p) => ({ ...p, project: "coding", cost: "tokens" }),
    travelTokens: (p) => ({ ...p, cost: "tokens" }),
  },
});
