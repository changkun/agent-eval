// The result matrix of one project in the simulated companion data: one row per system
// under test (the strongest by overall success rate on top), one column per item sorted
// from the hardest on the left to the easiest on the right, each cell shaded by that
// system's success rate on that item (main design, infrastructure errors left out, as
// code/stats/items.py counts them; lib/items-c18.ts holds its output). A triangle under a
// column marks an item items.py flags, numbered in column order; the readout says which
// rule flagged it. A second toggle, off by default, rings the items the generator made
// defective on purpose (dataset().truth.defects) and sorts the flags into defects caught,
// clean items flagged, and defects missed. The flags are shown first so a reader judges
// them before seeing the answer.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { dataset } from "./lib/dataset.ts";
import { ITEMS, type ItemProjectName, type Rule } from "./lib/items-c18.ts";
import { numWidth, readoutNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    x: "题目，按难度从难（左）到易（右）排列",
    scale: "这个系统在这个题目上的成功率", flagged: "被标记的题目", defect: "故意放入的缺陷",
    r_fail: "所有系统都失败", r_ceiling: "几乎所有试验都成功", r_neg: "区分度为负", r_misfit: "与模型拟合差",
    r_infra: "基础设施失败多", r_dis: "评分者分歧大",
    k_wrong_reference: "参考答案错误", k_leak: "答案泄漏或检查过松", k_negative_discrimination: "区分度为负",
    k_infra: "失败多来自基础设施", k_ambiguous: "题意有两种读法",
    read: "{n} 个题目 × {s} 个被测系统。被标记的题目 {f} 个：{fl}。",
    readDef: "生成数据时故意放入的缺陷 {d} 个：{dl}。被标出的 {caught} 个，漏掉的 {miss} 个；标出的题目里没有缺陷的 {clean} 个{cl}，它们是真的很难、很容易，或者碰巧排出了负相关。",
    readHidden: "先读被标记的题目，再打开“标出故意放入的缺陷”对答案。",
    caughtMark: "（已标出）", missMark: "（未标出）", list: "：{x}", none: "",
    describe: "{name}的结果矩阵：{n} 个题目 × {s} 个被测系统，按难度排列；items.py 标记了 {f} 个题目。模拟数据。",
  },
  en: {
    x: "Items, from hardest (left) to easiest (right)",
    scale: "This system's success rate on this item", flagged: "Flagged item", defect: "Defect planted on purpose",
    r_fail: "all systems fail", r_ceiling: "almost all trials succeed", r_neg: "negative discrimination", r_misfit: "poor model fit",
    r_infra: "many infrastructure errors", r_dis: "raters disagree often",
    k_wrong_reference: "wrong reference answer", k_leak: "leaked answer or lenient check", k_negative_discrimination: "negative discrimination",
    k_infra: "failures mostly from infrastructure", k_ambiguous: "two readings of the task",
    read: "{n} items × {s} systems under test. Flagged items, {f}: {fl}.",
    readDef: "Defects planted on purpose when the data were generated, {d}: {dl}. Flagged: {caught}; missed: {miss}. Flagged items without a defect: {clean}{cl}; they are sound items that are very hard or very easy, or have a negative correlation by chance.",
    readHidden: "Read the flagged items first, then turn on \"Mark planted defects\" to check your answers.",
    caughtMark: " (flagged)", missMark: " (not flagged)", list: ": {x}", none: "",
    describe: "Result matrix of the {name} project: {n} items × {s} systems under test, sorted by difficulty; items.py flags {f} items. Simulated data.",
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
  reveal: { kind: "toggle", label: { en: "Mark planted defects", zh: "标出故意放入的缺陷" }, default: false },
} as const;

type P = { project: string; reveal: boolean };

interface Col { id: string; diff: number; rules: readonly Rule[]; rate: (number | null)[]; defect: string | null }

function columns(proj: ItemProjectName) {
  const D = ITEMS[proj];
  const defects = dataset(proj).truth.defects as Record<string, string>;
  const cols: Col[] = D.rows.map((r) => ({
    id: r[0], diff: r[1], rules: r[5],
    rate: r[6].map((k, j) => (r[7][j] > 0 ? k / r[7][j] : null)),
    defect: defects[r[0]] ?? null,
  }));
  cols.sort((a, b) => a.diff - b.diff || (a.id < b.id ? -1 : 1));
  // Systems by overall success rate over the valid trials, strongest first.
  const tot = D.systems.map((_, j) => {
    let k = 0, n = 0;
    for (const r of D.rows) { k += r[6][j]; n += r[7][j]; }
    return k / n;
  });
  const order = D.systems.map((_, j) => j).sort((a, b) => tot[b] - tot[a]);
  return { D, cols, order, tot };
}

function vars(p: P, lang: Lang) {
  const L = labels[lang] as Record<string, string>;
  const proj = p.project as ItemProjectName;
  const { D, cols } = columns(proj);
  const sep = lang === "zh" ? "；" : "; ", sep2 = lang === "zh" ? "、" : ", ";
  const flagged = cols.filter((c) => c.rules.length);
  const fl = flagged.map((c, i) => `${i + 1} ${c.id} ${c.rules.map((r) => L["r_" + r]).join(sep2)}`).join(sep);
  const defs = cols.filter((c) => c.defect);
  const caught = defs.filter((c) => c.rules.length);
  const clean = flagged.filter((c) => !c.defect);
  const dl = defs.map((c) => `${c.id} ${L["k_" + c.defect]} ${pct(c.diff)}${c.rules.length ? L.caughtMark : L.missMark}`).join(sep);
  return {
    name: NAMES[proj][lang], n: cols.length, s: D.systems.length, f: flagged.length, fl,
    d: defs.length, dl, caught: caught.length, miss: defs.length - caught.length, clean: clean.length,
    cl: clean.length ? tpl(L.list, { x: clean.map((c) => c.id).join(sep2) }) : L.none,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const proj = p.project as ItemProjectName;
  const { D, cols, order } = columns(proj);
  const narrow = W < 480;
  const out: string[] = [];

  // Legend: a shade ramp, the flag triangle, the defect ring.
  let y = 6;
  const ramp = [0, 0.25, 0.5, 0.75, 1];
  const rw = 16;
  out.push(text(8, y + 11, L.scale, { "font-size": TYPE.small, class: "fig-t-muted" }));
  let lx = 8 + numWidth(L.scale) + 10;
  if (lx + ramp.length * (rw + 2) + 70 > W) { y += 18; lx = 8; }
  ramp.forEach((v, i) => {
    const x = lx + i * (rw + 2);
    out.push(el("rect", { x, y: y + 2, width: rw, height: 11, fill: R.sut, "fill-opacity": v, stroke: C.rule, "stroke-width": 0.6 }));
  });
  out.push(text(lx, y + 26, "0%", { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" }));
  out.push(text(lx + (ramp.length - 1) * (rw + 2) + rw, y + 26, "100%", { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num fig-t-muted" }));
  y += 34;
  let kx = 8;
  out.push(el("path", { d: `M${kx + 5},${y + 2}L${kx + 10},${y + 11}L${kx},${y + 11}Z`, fill: R.warn }));
  out.push(text(kx + 15, y + 11, L.flagged, { "font-size": TYPE.small, class: "fig-t-muted" }));
  kx += 15 + numWidth(L.flagged) + 18;
  if (p.reveal) {
    if (kx + 120 > W) { y += 18; kx = 8; }
    out.push(el("rect", { x: kx, y: y + 1, width: 10, height: 11, rx: 2, fill: "none", stroke: R.mark, "stroke-width": 1.6 }));
    out.push(text(kx + 15, y + 11, L.defect, { "font-size": TYPE.small, class: "fig-t-muted" }));
  }
  y += 24;

  // The matrix.
  // The row labels end 6 px left of the matrix; leave room for the widest of them.
  const left = Math.max(narrow ? 50 : 60, Math.max(...D.systems.map((s) => numWidth(s))) + 14), right = W - 8;
  const n = cols.length;
  const cw = (right - left) / n;
  const rh = narrow ? 12 : 15;
  const top = y;
  order.forEach((j, row) => {
    const cy = top + row * rh;
    out.push(text(left - 6, cy + rh / 2 + 4, D.systems[j], { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-num fig-t-muted" }));
    cols.forEach((c, i) => {
      const v = c.rate[j], x = left + i * cw;
      if (v === null) out.push(el("circle", { cx: x + cw / 2, cy: cy + rh / 2, r: 1, fill: C.ink3 }));
      else out.push(el("rect", { x: x + 0.4, y: cy + 0.6, width: Math.max(1, cw - 0.8), height: rh - 1.2, fill: R.sut, "fill-opacity": v, stroke: C.rule, "stroke-width": 0.4 }));
    });
  });
  const bottom = top + order.length * rh;
  if (p.reveal) cols.forEach((c, i) => {
    if (!c.defect) return;
    out.push(el("rect", { x: left + i * cw - 1, y: top - 2, width: cw + 2, height: bottom - top + 4, rx: 2, fill: "none", stroke: R.mark, "stroke-width": 1.6 }));
  });

  // Flags under the columns, numbered; where columns crowd, a number drops to the first
  // row below in which it clears the numbers already placed there.
  y = bottom + 6;
  const rowEnd: number[] = [];
  let num = 0;
  cols.forEach((c, i) => {
    if (!c.rules.length) return;
    num++;
    const x = left + (i + 0.5) * cw;
    out.push(el("path", { d: `M${x},${y}L${x + 4},${y + 7}L${x - 4},${y + 7}Z`, fill: R.warn }));
    const w = numWidth(String(num));
    let row = 0;
    while (row < rowEnd.length && rowEnd[row] > x - w / 2 - 4) row++;
    rowEnd[row] = x + w / 2;
    out.push(text(x, y + 19 + row * 12, String(num), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num fig-t-strong" }));
  });
  y += 24 + Math.max(1, rowEnd.length) * 12;
  out.push(text((left + right) / 2, y + 8, L.x, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  y += 26;

  const v = vars(p, lang);
  const s = tpl(L.read, v) + " " + (p.reveal ? tpl(L.readDef, v) : L.readHidden);
  const ro = readoutNum(s, W, y);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c18-matrix",
  title: { en: "The result matrix and its flagged items", zh: "结果矩阵与被标记的题目" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    reveal: (p) => ({ ...p, reveal: true }),
    travel: (p) => ({ ...p, project: "travel", reveal: true }),
  },
});
