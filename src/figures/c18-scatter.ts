// Difficulty against discrimination for every item of one project in the simulated
// companion data, from code/stats/items.py (lib/items-c18.ts). The horizontal axis is
// the difficulty (the mean of the per-system success rates); the vertical axis is either
// the correlation of the item with the rest score over systems, or the 2PL a with a
// whisker of one standard error; projects with four systems or fewer (robot, research)
// never show a, because four points cannot estimate a slope: choosing a there snaps back
// to the correlation, and the readout of those projects says why. Flagged items are orange triangles, the others grey dots. A shaded band marks 30% to 70%, the band the chapter's case keeps as its subset.
// On the correlation view a dashed line marks the flag threshold of -0.5, and the readout
// gives the chance that an item unrelated to ability falls below it with this many
// systems (the null density of a correlation over S points is proportional to
// (1 - r^2)^((S - 4) / 2)). A toggle, off by default, rings and names the planted defects.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, tickWidth } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { ITEMS, type ItemProjectName } from "./lib/items-c18.ts";
import { readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { axisGrid, placeLabel, placeLabelLed, textBox, type Obstacles, type Spot } from "./lib/charts.ts";

const labels = {
  zh: {
    x: "难度（各系统成功率的平均）",
    yCorr: "区分度：题目与其余题目总分的相关", yA: "2PL 的 a（须线为正负一个标准误）",
    flagged: "被标记的题目", other: "其余题目", defect: "故意放入的缺陷", band: "30%–70%：案例保留的区间", cut: "标记线 −0.5",
    readCorr: "{n} 个题目，{s} 个系统。相关为负的 {neg} 个，不大于 −0.5 的 {neg5} 个；{s} 个系统时，一个与能力无关的题目落到 −0.5 以下的机会约 {chance}。",
    readA: "{n} 个题目，{s} 个系统。a 为负的 {aneg} 个；a 的标准误中位数 {se}，大多数题目的须线跨过 0 或跨过彼此，a 的大小排不出题目之间的高低。",
    readBand: "30%–70% 之间有 {band} 个题目，其中被标记的 {bf} 个{bfl}。",
    readDef: "故意放入的缺陷：{dl}。",
    readFew: "这个项目只有 {s} 个系统，四个点估不出斜率，不画 2PL 的 a。",
    list: "（{x}）", none: "",
    describe: "{name}的 {n} 个题目：横轴难度，纵轴{which}；被标记的 {f} 个。模拟数据。",
    whichCorr: "题目与总分的相关", whichA: "2PL 的 a",
  },
  en: {
    x: "Difficulty (mean of the per-system success rates)",
    yCorr: "Discrimination: item-rest correlation", yA: "2PL a (whiskers: one standard error)",
    flagged: "Flagged item", other: "Other items", defect: "Planted defect", band: "30% to 70%: the sidebar's range", cut: "flag line −0.5",
    readCorr: "{n} items, {s} systems. Negative correlation: {neg}; at or below −0.5: {neg5}. With {s} systems, an item unrelated to ability has a chance of about {chance} of falling to −0.5 or below.",
    readA: "{n} items, {s} systems. Negative a: {aneg}; median standard error of a {se}. The whiskers of most items cross 0 or each other: the size of a cannot rank the items.",
    readBand: "Items between 30% and 70%: {band}, of which flagged: {bf}{bfl}.",
    readDef: "Planted defects: {dl}.",
    readFew: "This project has only {s} systems; four points cannot estimate a slope, so 2PL a is not drawn.",
    list: " ({x})", none: "",
    describe: "The {n} items of the {name} project: difficulty across, {which} up; {f} flagged. Simulated data.",
    whichCorr: "item-rest correlation", whichA: "2PL a",
  },
};

const NAMES: Record<ItemProjectName, { zh: string; en: string }> = {
  coding: { zh: "编码与运维项目", en: "coding and operations" },
  travel: { zh: "旅行预订与客服项目", en: "travel booking" },
  robot: { zh: "机器人项目", en: "robot" },
  research: { zh: "开放式研究项目", en: "open-ended research" },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
      { value: "research", label: { en: "Research", zh: "开放式研究" } },
    ],
  },
  measure: {
    kind: "choice", label: { en: "Discrimination as", zh: "区分度用" }, default: "corr", control: "buttons",
    options: [
      { value: "corr", label: { en: "Correlation", zh: "相关" } },
      { value: "a", label: { en: "2PL a", zh: "2PL 的 a" } },
    ],
  },
  reveal: { kind: "toggle", label: { en: "Mark planted defects", zh: "标出故意放入的缺陷" }, default: false },
} as const;

type P = { project: string; measure: string; reveal: boolean };

// P(r <= c) for the correlation of two unrelated variables over S points.
export function nullBelow(c: number, S: number): number {
  const f = (r: number) => Math.pow(Math.max(0, 1 - r * r), (S - 4) / 2);
  const N = 4000;
  let all = 0, below = 0;
  for (let i = 0; i < N; i++) {
    const r = -1 + (2 * (i + 0.5)) / N, v = f(r);
    all += v;
    if (r <= c) below += v;
  }
  return below / all;
}

function data(proj: ItemProjectName) {
  const D = ITEMS[proj];
  const defects = dataset(proj).truth.defects as Record<string, string>;
  return { D, rows: D.rows.map((r) => ({ id: r[0], diff: r[1], corr: r[2], a: r[3], se: r[4], flagged: r[5].length > 0, defect: defects[r[0]] ?? null })) };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang] as Record<string, string>;
  const proj = p.project as ItemProjectName;
  const { D, rows } = data(proj);
  const S = D.systems.length;
  const sep = lang === "zh" ? "、" : ", ";
  const band = rows.filter((r) => r.diff >= 0.3 && r.diff <= 0.7);
  const bf = band.filter((r) => r.flagged);
  const ses = rows.map((r) => r.se).sort((a, b) => a - b);
  const kind: Record<string, Record<string, string>> = {
    zh: { wrong_reference: "参考答案错误", leak: "答案泄漏", negative_discrimination: "区分度为负", infra: "基础设施", ambiguous: "两种读法" },
    en: { wrong_reference: "wrong reference", leak: "leak", negative_discrimination: "negative discrimination", infra: "infrastructure", ambiguous: "two readings" },
  };
  return {
    name: NAMES[proj][lang], n: rows.length, s: S, f: rows.filter((r) => r.flagged).length,
    neg: rows.filter((r) => r.corr < 0).length, neg5: rows.filter((r) => r.corr <= -0.5).length,
    chance: pct(nullBelow(-0.5, S)), aneg: rows.filter((r) => r.a < 0).length, se: fixed(ses[Math.floor(ses.length / 2)], 2),
    band: band.length, bf: bf.length, bfl: bf.length ? tpl(L.list, { x: bf.map((r) => r.id).join(sep) }) : L.none,
    dl: rows.filter((r) => r.defect).map((r) => `${r.id} ${kind[lang][r.defect!]}`).join(sep),
    which: showA(p) ? L.whichA : L.whichCorr,
  };
}

// Systems at or below which the 2PL columns are not shown (decision for projects with four systems).
const FEW = 4;
const few = (p: P) => ITEMS[p.project as ItemProjectName].systems.length <= FEW;
const showA = (p: P) => p.measure === "a" && !few(p);

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const proj = p.project as ItemProjectName;
  const { rows } = data(proj);
  const narrow = W < 480;
  const useA = showA(p);
  const out: string[] = [];
  const items = [
    { kind: "band" as const, color: C.panel, label: L.band },
    { kind: "dot" as const, color: C.ink3, label: L.other },
    { kind: "dot" as const, color: R.warn, label: L.flagged },
    ...(p.reveal ? [{ kind: "ring" as const, color: R.mark, label: L.defect }] : []),
  ];
  const lg = legend(8, 12, W - 16, items);
  out.push(lg.svg);
  const top = 12 + lg.height + 22;
  out.push(text(8, top - 10, useA ? L.yA : L.yCorr, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const left = narrow ? 40 : 50, right = W - Math.max(12, tickWidth(pct(1)) / 2 + 3);
  const h = narrow ? 230 : 280;
  // The x domain starts a little below 0%, so the data begin 10 px right of the y axis and
  // a defect ring at 0% clears the tick labels.
  const x = linear([-10 / (right - left - 10), 1], [left, right]);
  const dom: [number, number] = useA ? [-1.5, 2.5] : [-1, 1];
  const y = linear(dom, [top + h, top]);
  out.push(el("rect", { x: x(0.3), y: top, width: x(0.7) - x(0.3), height: h, fill: C.panel }));
  // The axes go in once the labels have their places (below), so the gridlines stop short
  // of them.
  const axesAt = out.length;
  out.push("");
  out.push(el("line", { x1: left, x2: right, y1: y(0), y2: y(0), stroke: C.ink3, "stroke-width": 1, "stroke-dasharray": "3 3" }));
  const clamp = (v: number) => Math.max(dom[0], Math.min(dom[1], v));
  // Labels keep clear of the points, the rings, the reference lines, the band's edges and
  // each other.
  const at = (r: (typeof rows)[number]): [number, number] => [x(r.diff), y(clamp(useA ? r.a : r.corr))];
  const defects = p.reveal ? rows.filter((q) => q.defect) : [];
  const marks: Obstacles = {
    dots: [...rows.map((r) => [...at(r), r.flagged ? 5 : 2.8] as [number, number, number]), ...defects.map((r) => [...at(r), 8.8] as [number, number, number])],
    lines: [
      [[left, y(0)], [right, y(0)]],
      [[x(0.3), top], [x(0.3), top + h]], [[x(0.7), top], [x(0.7), top + h]],
      ...(useA ? rows.map((r) => [[x(r.diff), y(clamp(r.a - r.se))], [x(r.diff), y(clamp(r.a + r.se))]] as Array<[number, number]>) : []),
    ],
    boxes: [],
  };
  const within = { x0: left + 2, y0: top, x1: right, y1: top + h - 1 };
  if (!useA) {
    out.push(el("line", { x1: left, x2: right, y1: y(-0.5), y2: y(-0.5), stroke: R.warn, "stroke-width": 1.1, "stroke-dasharray": "5 3" }));
    // The label goes below the line, at the leftmost spot where it is clear, else above it.
    const ly0 = y(-0.5), spots: Spot[] = [];
    for (const base of [13, -4]) for (let lx = left + 4; lx < right - 40; lx += 6) spots.push([lx, ly0 + base, "start"]);
    const sp = placeLabel(L.cut, TYPE.small, spots, marks, within) ?? spots[0];
    marks.boxes!.push(textBox(sp[0], sp[1], L.cut));
    marks.lines!.push([[left, ly0], [right, ly0]]);
    out.push(text(sp[0], sp[1], L.cut, { "font-size": TYPE.small, class: "fig-t-muted fig-t-halo" }));
  }
  const sorted = [...rows].sort((a, b) => Number(a.flagged) - Number(b.flagged));
  for (const r of sorted) {
    const [cx, cy] = at(r);
    if (useA) out.push(el("line", { x1: cx, x2: cx, y1: y(clamp(r.a - r.se)), y2: y(clamp(r.a + r.se)), stroke: r.flagged ? R.warn : C.ink3, "stroke-width": 1, opacity: r.flagged ? 0.9 : 0.45 }));
    if (r.flagged) out.push(el("path", { d: `M${cx},${cy - 5}L${cx + 4.6},${cy + 3.4}L${cx - 4.6},${cy + 3.4}Z`, fill: R.warn }));
    else out.push(el("circle", { cx, cy, r: 2.8, fill: C.ink3, opacity: 0.7 }));
  }
  for (const r of defects) {
    const [cx, cy] = at(r);
    out.push(el("circle", { cx, cy, r: 8, fill: "none", stroke: R.mark, "stroke-width": 1.6 }));
  }
  // Each defect's id beside its ring at the first clear place, right of it first; where
  // the points crowd, farther out with a thin leader to the ring.
  for (const r of defects) {
    const [cx, cy] = at(r);
    const near: Spot[] = [[cx + 11, cy - 6, "start"], [cx - 11, cy - 6, "end"], [cx + 11, cy + 13, "start"], [cx - 11, cy + 13, "end"], [cx + 12, cy + 4, "start"], [cx - 12, cy + 4, "end"], [cx, cy - 12, "middle"], [cx, cy + 21, "middle"]];
    const far: Spot[] = [];
    for (const d of [22, 32, 44, 56, 70, 85, 100]) for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6, dx = d * Math.cos(a), dy = d * Math.sin(a);
      far.push([cx + dx, cy + dy + 4, Math.abs(dx) < 4 ? "middle" : dx > 0 ? "start" : "end"]);
    }
    const res = placeLabelLed(r.id, TYPE.small, near, far, marks, [cx, cy, 9], within);
    const sp = res?.at ?? near[0];
    if (res?.leader) {
      out.push(el("line", { x1: res.leader[0][0], y1: res.leader[0][1], x2: res.leader[1][0], y2: res.leader[1][1], stroke: C.ink3, "stroke-width": 0.8 }));
      marks.lines!.push(res.leader);
    }
    marks.boxes!.push(textBox(sp[0], sp[1], r.id, TYPE.small, sp[2]));
    out.push(text(sp[0], sp[1], r.id, { "font-size": TYPE.small, "text-anchor": sp[2], class: "fig-t-num fig-t-strong fig-t-halo" }));
  }
  out[axesAt] = [
    axis({ scale: y, orient: "left", at: left, span: [left, right], grid: false, count: 5, format: (v) => fixed(v, 1) }),
    ...axisGrid(y, "left", [left, right], { count: 5 }, marks.boxes!),
    axis({ scale: x, orient: "bottom", at: top + h, span: [top, top + h], grid: false, ticks: [0, 0.25, 0.5, 0.75, 1], format: (v) => pct(v), title: L.x }),
    ...axisGrid(x, "bottom", [top, top + h], { ticks: [0, 0.25, 0.5, 0.75, 1] }, marks.boxes!),
  ].join("");
  const v = vars(p, lang);
  let s = tpl(useA ? L.readA : L.readCorr, v) + " " + tpl(L.readBand, v);
  if (few(p)) s += " " + tpl(L.readFew, v);
  if (p.reveal) s += " " + tpl(L.readDef, v);
  const ro = readoutNum(s, W, top + h + 54);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c18-scatter",
  title: { en: "Difficulty against discrimination", zh: "难度与区分度" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  // a is never shown for a four-system project: asking for it there returns to the correlation.
  update: (p) => (p.measure === "a" && few(p as P) ? { ...p, measure: "corr" } : p),
  snapshots: {
    a: (p) => ({ ...p, measure: "a" }),
    reveal: (p) => ({ ...p, reveal: true }),
    robot: (p) => ({ ...p, project: "robot", reveal: true }),
  },
});
