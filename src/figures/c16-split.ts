// Where each variance component goes once the object of measurement is chosen. The
// components are the values the coding project's data were generated with
// (data/coding/truth.json, model × harness × task design): model, harness, model ×
// harness, task, model × task, harness × task, model × harness × task, and the trial.
// Each is divided by the number of levels it is averaged over (tasks n, trials k,
// harnesses n_h) and sorted into three parts by Brennan's rules: universe score
// (differences between the objects that the claim is about), relative error (components
// carrying the object's name with at least one random facet), and the part that enters
// only the absolute error (components without the object's name that have a random
// facet). Components with only fixed facets and no object drop out.
//
// The object is either a fixed system (a model with its harness: model, harness and
// model × harness all belong to the system) or a model, with the harness random (the
// claim is about the model with any harness) or fixed (the claim covers these harnesses
// only). The top bar stacks the three parts to 100%; the rows list each component's
// contribution and share. Eρ² = τ / (τ + δ) and Φ = τ / (τ + Δ) are written beside it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { readoutFit } from "./lib/budget.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

// truth.json, coding, variance.model_harness_task.components.
const V = { m: 0.003489, h: 0, mh: 0.004433, t: 0.080615, mt: 0.008694, ht: 0.001456, mht: 0.005598, e: 0.149436 };
type Key = keyof typeof V;
const KEYS: Key[] = ["m", "h", "mh", "t", "mt", "ht", "mht", "e"];
type Part = "tau" | "rel" | "abs" | "none";

const labels = {
  zh: {
    m: "模型", h: "harness", mh: "模型 × harness", t: "任务", mt: "模型 × 任务", ht: "harness × 任务", mht: "模型 × harness × 任务", e: "试验",
    tau: "全域分数：对象之间的差异", rel: "相对误差", abs: "只进入绝对误差", none: "不进入（只有固定侧面）",
    by: "÷ {d}", whole: "全部计入",
    read: "{obj}：Eρ² = τ ÷ (τ + δ) = {G}，Φ = τ ÷ (τ + Δ) = {P}。{note}",
    sys: "对固定的被测系统排名", modR: "对模型排名，harness 随机", modF: "对模型排名，harness 固定",
    noteSys: "模型、harness 与两者的搭配都是系统的一部分，全部算作信号。",
    noteR: "模型 × harness 进入误差，只有增加 harness 才能缩小它。",
    noteF: "模型 × harness 回到全域分数里：结论只属于这 {nh} 个 harness。",
    describe: "{obj}，{n} 个任务、每个任务 {k} 次试验{nhs}：全域分数占 {tau}，相对误差 {rel}，只进入绝对误差的部分 {abs}。Eρ² {G}，Φ {P}。",
    nhs: "、{nh} 个 harness",
  },
  en: {
    m: "Model", h: "Harness", mh: "Model × harness", t: "Task", mt: "Model × task", ht: "Harness × task", mht: "Model × harness × task", e: "Trial",
    tau: "Universe score: differences between objects", rel: "Relative error", abs: "Absolute error only", none: "Not entered (fixed facets only)",
    by: "÷ {d}", whole: "counted in full",
    read: "{obj}: Eρ² = τ ÷ (τ + δ) = {G}, Φ = τ ÷ (τ + Δ) = {P}. {note}",
    sys: "Ranking fixed systems", modR: "Ranking models, harness random", modF: "Ranking models, harness fixed",
    noteSys: "The model, the harness, and their pairing are all part of the system, and all count as signal.",
    noteR: "Model × harness enters the error, and only more harnesses can shrink it.",
    noteF: "Model × harness returns to the universe score: the conclusion covers only these {nh} harnesses.",
    describe: "{obj}, {n} tasks, {k} trials per task{nhs}: universe score {tau}, relative error {rel}, the part that enters only the absolute error {abs}. Eρ² {G}, Φ {P}.",
    nhs: ", {nh} harnesses",
  },
};

const params = {
  obj: {
    kind: "choice", label: { zh: "测量对象", en: "Object of measurement" }, default: "sys", control: "buttons",
    options: [
      { value: "sys", label: { zh: "固定的被测系统", en: "Fixed systems" } },
      { value: "modR", label: { zh: "模型，harness 随机", en: "Models, harness random" } },
      { value: "modF", label: { zh: "模型，harness 固定", en: "Models, harness fixed" } },
    ],
  },
  n: { kind: "range", label: { zh: "任务数", en: "Tasks" }, min: 10, max: 500, default: 60, step: 10 },
  k: { kind: "range", label: { zh: "每个任务的试验次数", en: "Trials per task" }, min: 1, max: 10, default: 5, step: 1 },
  nh: { kind: "range", label: { zh: "harness 的数量（对模型排名时）", en: "Harnesses (when ranking models)" }, min: 1, max: 8, default: 2, step: 1 },
} as const;

type P = { obj: "sys" | "modR" | "modF"; n: number; k: number; nh: number };

interface Item { key: Key; part: Part; div: number; divLabel: string; value: number }

function split(p: P): Item[] {
  const n = Math.round(p.n), k = p.k, nh = p.nh;
  const out: Item[] = [];
  const add = (key: Key, part: Part, div: number, divLabel: string) => out.push({ key, part, div, divLabel, value: V[key] / div });
  if (p.obj === "sys") {
    add("m", "tau", 1, ""); add("h", "tau", 1, ""); add("mh", "tau", 1, "");
    add("mt", "rel", n, "n"); add("ht", "rel", n, "n"); add("mht", "rel", n, "n"); add("e", "rel", n * k, "nk");
    add("t", "abs", n, "n");
  } else {
    const fixedH = p.obj === "modF";
    add("m", "tau", 1, "");
    add("mh", fixedH ? "tau" : "rel", nh, "n_h");
    add("mt", "rel", n, "n"); add("mht", "rel", nh * n, "n_h n"); add("e", "rel", nh * n * k, "n_h nk");
    add("h", fixedH ? "none" : "abs", nh, "n_h");
    add("t", "abs", n, "n"); add("ht", "abs", nh * n, "n_h n");
  }
  return out;
}

const COLOR: Record<Part, string> = { tau: R.sut, rel: R.s2, abs: C.ink3, none: C.rule };

function sums(p: P) {
  const it = split(p);
  const s = (q: Part) => it.filter((i) => i.part === q).reduce((a, i) => a + i.value, 0);
  const tau = s("tau"), rel = s("rel"), abs = s("abs");
  return { it, tau, rel, abs, G: tau / (tau + rel), P: tau / (tau + rel + abs) };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const s = sums(p), tot = s.tau + s.rel + s.abs;
  const note = p.obj === "sys" ? L.noteSys : p.obj === "modR" ? L.noteR : tpl(L.noteF, { nh: p.nh });
  return {
    obj: L[p.obj], G: fixed(s.G, 2), P: fixed(s.P, 2), note, n: Math.round(p.n), k: p.k,
    nhs: p.obj === "sys" ? "" : tpl(L.nhs, { nh: p.nh }),
    tau: pct(s.tau / tot), rel: pct(s.rel / tot), abs: pct(s.abs / tot),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<string, string>, p = st.p, W = st.w;
  const s = sums(p), tot = s.tau + s.rel + s.abs;
  const lg = legend(10, 14, W - 20, [
    { kind: "band", color: COLOR.tau, label: L.tau, opacity: 1 },
    { kind: "band", color: COLOR.rel, label: L.rel, opacity: 1 },
    { kind: "band", color: COLOR.abs, label: L.abs, opacity: 1 },
  ]);
  const out: string[] = [lg.svg];
  // The stacked bar: universe score, relative error, absolute-only error, to 100%.
  const bx0 = 14, bx1 = W - 14, by = 14 + lg.height + 12, bh = 22;
  const bx = linear([0, 1], [bx0, bx1]);
  let acc = 0;
  for (const part of ["tau", "rel", "abs"] as Part[]) {
    const v = part === "tau" ? s.tau : part === "rel" ? s.rel : s.abs;
    const w = bx(acc + v / tot) - bx(acc);
    if (w > 0.3) out.push(el("rect", { x: bx(acc), y: by, width: w, height: bh, fill: COLOR[part], stroke: C.paper, "stroke-width": 1 }));
    acc += v / tot;
  }
  // Brackets under the bar: τ + δ (what Eρ² compares) and τ + Δ (the whole bar, for Φ).
  const yb = by + bh + 8;
  const xg = bx((s.tau + s.rel) / tot);
  out.push(el("path", { d: `M${bx0},${yb - 3} V${yb} H${xg} V${yb - 3}`, fill: "none", stroke: C.ink2, "stroke-width": 1.2 }));
  const gLab = `Eρ² ${fixed(s.G, 2)}`;
  const gx = Math.min(Math.max((bx0 + xg) / 2, bx0 + 34), W - 60);
  out.push(text(gx, yb + 14, gLab, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num" }));
  const yb2 = yb + 24;
  out.push(el("path", { d: `M${bx0},${yb2 - 3} V${yb2} H${bx1} V${yb2 - 3}`, fill: "none", stroke: C.ink3, "stroke-width": 1.2 }));
  out.push(text((bx0 + bx1) / 2, yb2 + 14, `Φ ${fixed(s.P, 2)}`, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num" }));
  // One row per component: its share of τ + Δ, with what it is divided by.
  const items = s.it.filter((i) => i.part !== "none" || p.obj === "modF");
  const top = yb2 + 30;
  const lay = rows({ w: W, top, n: items.length, gutter: 176, noteGutter: 92 });
  const x = linear([0, 1], [lay.left, lay.right]);
  // On a phone the row names sit above their bars: the gridlines go per row, clear of
  // the names (rowGrid).
  const count = lay.narrow ? 4 : 5;
  out.push(...rowGrid(lay, x, { count }, lay.bottom + 4));
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.top, lay.bottom + 4], grid: false, count, format: (v) => pct(v) }));
  items.forEach((it, i) => {
    const cy = lay.cy(i);
    const share = it.part === "none" ? 0 : it.value / tot;
    const note = it.part === "none" ? (lang === "zh" ? "不计入" : "left out") : `${it.divLabel ? tpl(L.by, { d: it.divLabel }) + " · " : ""}${pct(share, share < 0.1 ? 1 : 0)}`;
    out.push(lay.label(i, L[it.key], { note, strong: it.part === "tau" }));
    out.push(el("rect", { x: lay.left, y: cy - 6, width: Math.max(0.8, x(share) - lay.left), height: 12, rx: 2, fill: COLOR[it.part] }));
  });
  const ro = readoutFit(tpl(L.read, vars(p, lang)), W, lay.bottom + 4 + 34);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c16-split",
  title: { en: "The object of measurement decides what is signal and what is error", zh: "测量对象决定什么是信号、什么是误差" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
