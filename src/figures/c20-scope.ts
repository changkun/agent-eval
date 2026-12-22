// Whom a conclusion holds for: the travel release decision (M2-H1+ against M2-H1, the
// main design with simulated user U1, infrastructure errors left out) reweighted to a
// deployment's mix of requests. The 60 tasks fall into two strata: after-sales (refunds and
// changes, 20 tasks) and booking (the other four domains, 40 tasks). In each stratum the
// per-task differences give a mean d_s and a variance of that mean v_s = s_s² / n_s. At an
// after-sales share w the weighted difference is w·d_a + (1 − w)·d_b, its variance
// w²·v_a + (1 − w)²·v_b, and the 95% interval uses a t quantile with Welch–Satterthwaite
// degrees of freedom (the two strata's variances are estimated separately). The curve and
// band show every share from 0 to 1; the dashed line is the decision's margin of −3
// points. The crossing is found by checking every share in steps of 0.1 percentage point
// (1,001 values) for the first whose lower end falls below the margin. The reader's share
// is a slider; the evaluation's own share (one third) is marked. The data are simulated
// (src/figures/lib/dataset.ts), not real agents.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum, tQuantile } from "./lib/intervals.ts";
import { dataset } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, clearOf, placeLabel, textBox, type Box, type Obstacles, type Spot } from "./lib/charts.ts";

const A = "M2-H1", B = "M2-H1+";
const AFTER = new Set(["refund", "change"]);
const MARGIN = -0.03;

interface Stratum { n: number; d: number; v: number }
interface Scope { after: Stratum; book: Stratum; own: number; cross: number | null }

function stratum(xs: number[]): Stratum {
  const n = xs.length, d = xs.reduce((s, x) => s + x, 0) / n;
  const s2 = xs.reduce((s, x) => s + (x - d) ** 2, 0) / (n - 1);
  return { n, d, v: s2 / n };
}

// The weighted difference at after-sales share w, with its 95% interval.
export function at(S: Scope, w: number): { est: number; lo: number; hi: number; df: number } {
  const a = w * w * S.after.v, b = (1 - w) ** 2 * S.book.v;
  const est = w * S.after.d + (1 - w) * S.book.d, se = Math.sqrt(a + b);
  const df = (a + b) ** 2 / ((a > 0 ? (a * a) / (S.after.n - 1) : 0) + (b > 0 ? (b * b) / (S.book.n - 1) : 0));
  const q = tQuantile(0.975, df);
  return { est, lo: est - q * se, hi: est + q * se, df };
}

let memo: Scope | null = null;
function scope(): Scope {
  if (memo) return memo;
  const D = dataset("travel");
  const domain = new Map<string, string>();
  for (const t of D.tasks.rows as Record<string, unknown>[]) domain.set(t.task as string, t.domain as string);
  const sum = new Map<string, [number, number, number, number]>();
  for (const r of D.trials.rows as Record<string, unknown>[]) {
    if (r.user !== "U1" || r.infra_error || (r.system !== A && r.system !== B)) continue;
    const t = r.task as string, k = r.system === A ? 0 : 2;
    const c = sum.get(t) ?? [0, 0, 0, 0];
    c[k] += Number(r.success); c[k + 1] += 1;
    sum.set(t, c);
  }
  const da: number[] = [], db: number[] = [];
  for (const [t, c] of [...sum.entries()].sort()) {
    if (!c[1] || !c[3]) continue;
    const d = c[2] / c[3] - c[0] / c[1];
    (AFTER.has(domain.get(t) as string) ? da : db).push(d);
  }
  const S: Scope = { after: stratum(da), book: stratum(db), own: da.length / (da.length + db.length), cross: null };
  for (let i = 0; i <= 1000; i++) {
    if (at(S, i / 1000).lo < MARGIN) { S.cross = i / 1000; break; }
  }
  memo = S;
  return S;
}

const pts = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}`;
// A share as the slider shows it: whole percentages plainly, one third as 33.3%.
const share = (w: number) => (Math.abs(w * 100 - Math.round(w * 100)) < 1e-9 ? pct(w, 0) : pct(w, 1));

const labels = {
  zh: {
    x: "部署时售后请求的占比", y: "M2-H1+ 减 M2-H1（百分点）",
    est: "按占比加权的差", band: "95% 区间（Welch–Satterthwaite 自由度）", margin: "界值 −3",
    own: "评估里的占比", cross: "下端低于 −3",
    read: "（模拟数据）售后占 {w} 时，加权后的差是 {est} 个百分点，95% 区间 {lo} 到 {hi}，下端{verdict}界值 −3。售后 20 个任务上的差是 {da}，预订 40 个任务上是 {db}；逐个检查 0 到 100% 的每个占比（步长 0.1 个百分点），售后占到 {cross} 以上时，区间下端低于 −3，这 60 个任务就不足以支持“不比旧版本差”。",
    above: "高于", below: "低于",
    describe: "旅行项目的发布决策按部署时售后请求的占比重新加权（模拟数据）：加权后的差在 {db} 与 {da} 之间，区间随售后占比变宽，占比超过 {cross} 时下端低于界值 −3。",
  },
  en: {
    x: "Share of after-sales requests in deployment", y: "M2-H1+ minus M2-H1 (points)",
    est: "Difference weighted by share", band: "95% interval (Welch–Satterthwaite degrees of freedom)", margin: "Margin −3",
    own: "Share in the evaluation", cross: "Lower end below −3",
    read: "(Simulated data) At an after-sales share of {w}, the weighted difference is {est} points, 95% interval {lo} to {hi}; the lower end is {verdict} the −3 margin. The difference is {da} on the 20 after-sales tasks and {db} on the 40 booking tasks; checking every share from 0 to 100% in steps of 0.1 point, the lower end falls below −3 once after-sales reaches {cross}, and these 60 tasks no longer support \"not worse than the old version\".",
    above: "above", below: "below",
    describe: "The travel release decision reweighted to a deployment's share of after-sales requests (simulated data): the weighted difference stays between {db} and {da}, the interval widens with the after-sales share, and above {cross} its lower end falls below the −3 margin.",
  },
};

const params = {
  w: { kind: "range", label: { en: "After-sales share", zh: "售后占比" }, min: 0, max: 1, default: 1 / 3, step: 0.01, percent: true },
} as const;

type P = { w: number };

function vars(p: P, lang: Lang) {
  const L = labels[lang], S = scope(), r = at(S, p.w);
  return {
    w: share(p.w), est: pts(r.est), lo: pts(r.lo), hi: pts(r.hi),
    verdict: r.lo > MARGIN ? L.above : L.below,
    da: pts(S.after.d), db: pts(S.book.d), cross: S.cross === null ? "—" : pct(S.cross, 1),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480, S = scope();
  const out: string[] = [];
  const lg = legend(10, 14, W - 20, [
    { kind: "line", color: R.sut, label: L.est, width: 2.4 },
    { kind: "band", color: R.sutBand, label: L.band },
    { kind: "dash", color: R.mark, label: L.margin },
  ]);
  out.push(lg.svg);
  const top = 14 + lg.height + (narrow ? 22 : 14), H = narrow ? 210 : 250;
  const yD = linear([-0.15, 0.3], [top + H, top]);
  const yfmt = (v: number) => `${Math.round(v * 100)}`;
  const left = titledLeft({ scale: yD, ticks: [-0.1, 0, 0.1, 0.2, 0.3], format: yfmt }, narrow ? 34 : 50);
  const right = W - (narrow ? 16 : 22);
  const xW = linear([0, 1], [left, right]);
  // The axes go in once the labels have their places (below), so the gridlines stop short
  // of them.
  const axesAt = out.length;
  out.push("");
  if (narrow) out.push(text(left + 4, top - 8, L.y, { "font-size": TYPE.small, class: "fig-t-muted" }));
  // The band, the curve, the zero line and the margin.
  const up: string[] = [], dn: string[] = [], mid: string[] = [];
  for (let i = 0; i <= 200; i++) {
    const w = i / 200, r = at(S, w);
    up.push(`${xW(w).toFixed(1)},${yD(r.hi).toFixed(1)}`);
    dn.push(`${xW(w).toFixed(1)},${yD(r.lo).toFixed(1)}`);
    mid.push(`${xW(w).toFixed(1)},${yD(r.est).toFixed(1)}`);
  }
  out.push(el("path", { d: "M" + up.join("L") + "L" + dn.reverse().join("L") + "Z", fill: R.sutBand, stroke: "none" }));
  out.push(el("line", { x1: left, x2: right, y1: yD(0), y2: yD(0), stroke: C.ink3, "stroke-width": 1 }));
  out.push(el("line", { x1: left, x2: right, y1: yD(MARGIN), y2: yD(MARGIN), stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "5 4" }));
  out.push(el("path", { d: "M" + mid.join("L"), fill: "none", stroke: R.sut, "stroke-width": 2.4 }));
  // The evaluation's own share, the crossing, and the reader's share.
  const own = xW(S.own);
  out.push(el("line", { x1: own, x2: own, y1: top, y2: top + H, stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "2 3" }));
  out.push(text(own + 4, top + 12, L.own, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  const r = at(S, p.w), x = xW(p.w);
  // The crossing's label goes below the margin line, left or right of the circle; the full
  // label before the short one (the share alone), the first place clear of the band's edge,
  // the curve, the reader's interval bar, the line at the evaluation's own share and its
  // label, and off the band itself where there is room.
  const boxes: Box[] = [textBox(own + 4, top + 12, L.own), ...(narrow ? [textBox(left + 4, top - 8, L.y)] : [])];
  if (S.cross !== null) {
    const cx = xW(S.cross), cy = yD(MARGIN);
    out.push(el("circle", { cx, cy, r: 4, fill: C.paper, stroke: R.mark, "stroke-width": 2 }));
    const long = `${L.cross}${lang === "zh" ? "：" : ": "}${pct(S.cross, 1)}`, short = pct(S.cross, 1);
    const pt = (q: string) => q.split(",").map(Number) as [number, number];
    const band = [...up.map(pt), ...dn.map(pt)];
    const hard: Obstacles = {
      lines: [[...band, band[0]], mid.map(pt), [[x, yD(r.hi) - 6], [x, yD(r.lo) + 6]], [[own, top], [own, top + H]]],
      dots: [[x, yD(r.est), 5], [cx, cy, 4]],
      boxes,
    };
    const soft: Obstacles = { areas: [band] };
    const within = { x0: left + 2, y0: top, x1: W - 4, y1: top + H - 1 };
    const at = (dys: number[]): Spot[] => dys.flatMap((dy): Spot[] => [[cx - 6, cy + dy, "end"], [cx + 6, cy + dy, "start"]]);
    const spots = at([16, 30, 44]);
    const both = { ...hard, areas: soft.areas };
    const clear = (q: string, o: Obstacles, sps: Spot[]) => { const sp = placeLabel(q, TYPE.small, sps, o, within); return sp && clearOf(textBox(sp[0], sp[1], q, TYPE.small, sp[2]), o) ? sp : null; };
    let pick: [string, Spot] | null = null;
    // The full label wherever it fits (off the band, else on it; near the circle, else
    // farther down), the short one only when the full one fits nowhere.
    for (const [q, o] of [[long, both], [long, hard], [short, both], [short, hard]] as Array<[string, Obstacles]>) {
      for (const sps of [at([16, 30]), at([44])]) { const sp = clear(q, o, sps); if (sp) { pick = [q, sp]; break; } }
      if (pick) break;
    }
    const [q, sp] = pick ?? [short, placeLabel(short, TYPE.small, spots, both, within) ?? spots[0]];
    boxes.push(textBox(sp[0], sp[1], q, TYPE.small, sp[2]));
    out.push(text(sp[0], sp[1], q, { "font-size": TYPE.small, "text-anchor": sp[2], class: "fig-t-halo", fill: R.mark }));
  }
  out[axesAt] = [
    axis({ scale: yD, orient: "left", at: left, span: [left, right], grid: false, title: narrow ? undefined : L.y, ticks: [-0.1, 0, 0.1, 0.2, 0.3], format: yfmt }),
    ...axisGrid(yD, "left", [left, right], { ticks: [-0.1, 0, 0.1, 0.2, 0.3] }, boxes),
    axis({ scale: xW, orient: "bottom", at: top + H, span: [top, top + H], grid: false, title: L.x, ticks: [0, 0.25, 0.5, 0.75, 1], format: (v) => pct(v) }),
    ...axisGrid(xW, "bottom", [top, top + H], { ticks: [0, 0.25, 0.5, 0.75, 1] }, boxes),
  ].join("");
  // The reader's share: the weighted difference and its interval.
  out.push(el("line", { x1: x, x2: x, y1: yD(r.lo), y2: yD(r.hi), stroke: R.sut, "stroke-width": 3 }));
  out.push(el("circle", { cx: x, cy: yD(r.est), r: 5, fill: R.sut, stroke: C.paper, "stroke-width": 1.4 }));
  const ro = readoutNum(tpl(L.read, vars(p, lang)), W - 8, top + H + 58);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c20-scope",
  title: { en: "Which mix of requests the conclusion holds for", zh: "结论对哪种请求组合成立" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    half: (p) => ({ ...p, w: 0.5 }),
    most: (p) => ({ ...p, w: 0.8 }),
  },
});

// Exposed for the chapter's numbers.
export { scope };
