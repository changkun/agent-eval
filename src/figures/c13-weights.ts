// How a composite index ranks three constructed systems. Each has a success rate (a ratio
// scale) and a distribution of rubric grades 1 to 5 (an ordinal scale). The composite is
// w · success + (1 − w) · (mean grade − 1) / (top − 1), with the top grade written as 5 or,
// keeping the order of the grades, as 8. Each composite is a straight line in w, so the
// ranking changes only where two lines cross; the crossings are solved exactly and
// reported at the slider's step. The upper panel draws the three lines, the lower one the
// scores at the chosen weight with their ranks. A constructed illustration, not data.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, labelWidth, linePath, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, gapLines, textBox, type Box } from "./lib/charts.ts";

interface Sys { id: string; success: number; grades: number[] } // shares of grades 1..5
const SYSTEMS: Sys[] = [
  { id: "A", success: 0.72, grades: [0, 0.1, 0.3, 0.5, 0.1] },
  { id: "B", success: 0.55, grades: [0, 0, 0.2, 0.4, 0.4] },
  { id: "C", success: 0.62, grades: [0.05, 0.1, 0.2, 0.25, 0.4] },
];
const COLORS = [R.s1, R.s2, R.s3];

const labels = {
  zh: {
    x: "成功率的权重 w", y: "合成分数",
    sys: "{id}：成功率 {s}，评分均值 {m}",
    read: "权重 {w}，最高一档记为 {top}：名次是 {rank}。{cross}",
    crosses: "名次在权重 {list}处改变。", none: "在 0 到 1 之间名次不变。",
    pair: "{w}（{a} 与 {b}）",
    describe: "三个构造的系统按合成分数排名。权重为 {w}、评分最高一档记为 {top} 时，名次是 {rank}；名次在权重 {list}处改变。",
  },
  en: {
    x: "Weight of the success rate, w", y: "Composite score",
    sys: "{id}: success rate {s}, mean grade {m}",
    read: "Weight {w}, top grade recorded as {top}: the ranking is {rank}. {cross}",
    crosses: "The ranking changes at weights {list}.", none: "Between 0 and 1 the ranking does not change.",
    pair: "{w} ({a} and {b})",
    describe: "Three constructed systems ranked by a composite score. With weight {w} and the top grade recorded as {top}, the ranking is {rank}; it changes at weights {list}.",
  },
};

const params = {
  w: { kind: "range", label: { en: "Weight of the success rate, w", zh: "成功率的权重 w" }, min: 0, max: 1, default: 0.5, step: 0.01 },
  top: {
    kind: "choice", label: { en: "Top grade recorded as", zh: "评分最高一档记为" }, default: "5", control: "buttons",
    options: [
      { value: "5", label: { en: "5", zh: "5" } },
      { value: "8", label: { en: "8 (order unchanged)", zh: "8（先后不变）" } },
    ],
  },
} as const;

type P = { w: number; top: string };

const values = (top: number) => [1, 2, 3, 4, top];
const meanGrade = (s: Sys, top: number) => s.grades.reduce((acc, g, i) => acc + g * values(top)[i], 0);
const norm = (s: Sys, top: number) => (meanGrade(s, top) - 1) / (top - 1);
const score = (s: Sys, w: number, top: number) => w * s.success + (1 - w) * norm(s, top);

// Where two lines cross inside (0, 1): w = (n_b − n_a) / ((s_a − n_a) − (s_b − n_b)).
function crossings(top: number): Array<{ w: number; a: string; b: string }> {
  const out: Array<{ w: number; a: string; b: string }> = [];
  for (let i = 0; i < SYSTEMS.length; i++) for (let j = i + 1; j < SYSTEMS.length; j++) {
    const A = SYSTEMS[i], B = SYSTEMS[j];
    const da = A.success - norm(A, top), db = B.success - norm(B, top);
    if (Math.abs(da - db) < 1e-12) continue;
    const w = (norm(B, top) - norm(A, top)) / (da - db);
    if (w > 0 && w < 1) out.push({ w, a: A.id, b: B.id });
  }
  return out.sort((x, y) => x.w - y.w);
}

function ranking(w: number, top: number): Sys[] {
  return [...SYSTEMS].sort((a, b) => score(b, w, top) - score(a, w, top));
}

function vars(p: P, lang: Lang) {
  const L = labels[lang], top = Number(p.top);
  const cr = crossings(top);
  const list = cr.map((c) => tpl(L.pair, { w: c.w.toFixed(2), a: c.a, b: c.b })).join(lang === "zh" ? "、" : ", ");
  return {
    w: p.w.toFixed(2), top: p.top, rank: ranking(p.w, top).map((s) => s.id).join(" > "),
    cross: cr.length ? tpl(L.crosses, { list }) : L.none, list,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480, top = Number(p.top);
  const lg = legend(10, 14, W - 20, SYSTEMS.map((s, i) => ({
    kind: "line" as const, color: COLORS[i], width: 2.4,
    label: tpl(L.sys, { id: s.id, s: pct(s.success), m: meanGrade(s, top).toFixed(2) }),
  })));
  const out: string[] = [lg.svg];
  const t1 = 14 + lg.height + 10, H1 = narrow ? 180 : 220;
  const DOM: [number, number] = [0.35, 0.85]; // fixed, so switching the top grade does not rescale
  const y = linear(DOM, [t1 + H1, t1]);
  const fmt = (v: number) => v.toFixed(1);
  const left = titledLeft({ scale: y, count: 4, format: fmt }, narrow ? 40 : 52), right = W - 14;
  const x = linear([0, 1], [left, right]);
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: fmt }));
  out.push(axis({ scale: x, orient: "bottom", at: t1 + H1, span: [t1, t1 + H1], title: L.x, count: narrow ? 4 : 5, format: (v) => v.toFixed(1) }));
  const letters: Box[] = [];
  SYSTEMS.forEach((s, i) => {
    out.push(el("path", { d: linePath([[x(0), y(score(s, 0, top))], [x(1), y(score(s, 1, top))]]), stroke: COLORS[i], "stroke-width": 2.4, fill: "none" }));
    const endY = y(score(s, 1, top));
    out.push(text(right - 4, endY - 6, s.id, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-halo" }));
    letters.push(textBox(right - 4, endY - 6, s.id, TYPE.small, "end"));
  });
  for (const c of crossings(top)) {
    const s = SYSTEMS.find((v) => v.id === c.a) as Sys;
    out.push(el("circle", { cx: x(c.w), cy: y(score(s, c.w, top)), r: 3.4, fill: C.paper, stroke: C.ink2, "stroke-width": 1.6 }));
  }
  const vx = x(p.w);
  // Near the right end the weight's line stops short of the system letters.
  out.push(...gapLines([[vx, t1, vx, t1 + H1]], letters, { stroke: R.mark, "stroke-width": 1.4, "stroke-dasharray": "4 3" }));

  // Lower panel: the three scores at the chosen weight on the same scale as the upper
  // panel, best first, as dots (a dot plot need not start at zero, a bar would).
  const t2 = t1 + H1 + 58, rowH = 22;
  const bx = linear(DOM, [left, right]);
  const tb = t2 + 3 * rowH;
  // The axis and its gridlines go first, under the rows, and stop short of the score labels.
  const scoreBoxes = ranking(p.w, top).map((s, k) => {
    const cy = t2 + k * rowH + rowH / 2, v = score(s, p.w, top), flip = bx(v) > right - 50;
    return textBox(bx(v) + (flip ? -12 : 12), cy + 4, v.toFixed(3), TYPE.small, flip ? "end" : "start");
  });
  out.push(...axisGrid(bx, "bottom", [t2, tb], { count: narrow ? 4 : 5 }, scoreBoxes));
  out.push(axis({ scale: bx, orient: "bottom", at: tb, span: [t2, tb], grid: false, title: L.y, count: narrow ? 4 : 5, format: (v) => v.toFixed(1) }));
  ranking(p.w, top).forEach((s, k) => {
    const i = SYSTEMS.indexOf(s), cy = t2 + k * rowH + rowH / 2, v = score(s, p.w, top);
    const flip = bx(v) > right - 50, label = v.toFixed(3), lw = labelWidth(label);
    // The row line stops short of the score label on either side, so no line runs
    // through the digits.
    const [g0, g1] = flip ? [bx(v) - 12 - lw - 4, bx(v) - 8] : [bx(v) + 8, bx(v) + 12 + lw + 4];
    for (const [a, b] of [[left, g0], [g1, right]]) {
      if (b > a) out.push(el("line", { x1: a, x2: b, y1: cy, y2: cy, stroke: C.rule, "stroke-width": 1 }));
    }
    out.push(text(left - 8, cy + 4, `${k + 1}. ${s.id}`, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num" }));
    out.push(el("circle", { cx: bx(v), cy, r: 6, fill: COLORS[i], stroke: C.paper, "stroke-width": 1.5 }));
    out.push(text(bx(v) + (flip ? -12 : 12), cy + 4, label, { "font-size": TYPE.small, "text-anchor": flip ? "end" : "start", class: "fig-t-num fig-t-muted fig-t-halo" }));
  });
  const ro = readout(tpl(L.read, vars(p, lang)), W, tb + 56);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c13-weights",
  title: { en: "The ranking by a composite index changes with weights and labels", zh: "合成指数的排名随权重与标定变化" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    eight: (p) => ({ ...p, top: "8" }),
    low: (p) => ({ ...p, w: 0.1 }),
  },
});
