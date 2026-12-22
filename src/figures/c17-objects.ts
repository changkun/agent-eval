// What a comparison is about. The grid is a crossed design: models M1 to M3 (rows) each
// run with harnesses H1 to H3 (columns), every cell a system under test. A comparison
// picks cells: two systems that differ in both model and harness, two harnesses under
// one model, or two models inside every harness. The panel beside the grid says which
// factors are held fixed, which change, what the unit of pairing is, and which
// conclusion the design supports. The strip below shows the pairing: on the same tasks,
// each task's two results are subtracted and the interval is taken over those
// differences; on a real robot, where neither seeds nor snapshots exist, trials of the
// two policies alternate inside a block (one session, one set of objects, one operator)
// in a randomised ABBA order, and the pairs are formed inside blocks. A conceptual
// diagram; the third harness stands for "more harnesses than two".

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { wrap } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Mode = "system" | "harness" | "model" | "block";
const MODELS = ["M1", "M2", "M3"], HARN = ["H1", "H2", "H3"];
// Cells compared in each mode: [model, harness, side] with side 0 = A, 1 = B.
const PICK: Record<Exclude<Mode, "block">, Array<[number, number, 0 | 1]>> = {
  system: [[1, 1, 0], [0, 0, 1]],
  harness: [[0, 1, 0], [0, 0, 1]],
  model: [[1, 0, 0], [0, 0, 1], [1, 1, 0], [0, 1, 1], [1, 2, 0], [0, 2, 1]],
};

const labels = {
  zh: {
    models: "模型", harnesses: "harness",
    fixK: "固定", varK: "改变", unitK: "配对单位", conK: "结论",
    fix_system: "任务、环境、评分器", var_system: "模型与 harness 都换了（M2-H2 → M1-H1）", unit_system: "任务", con_system: "只关于这两个组合；分不清功劳在模型还是在 harness",
    fix_harness: "模型 M1、任务、环境、评分器", var_harness: "harness（H2 → H1）", unit_harness: "任务", con_harness: "M1 换 harness 的效果；换一个模型，效果可能相反",
    fix_model: "任务、环境、评分器", var_model: "模型（M2 → M1），在每个 harness 内各比一次", unit_model: "任务，在每个 harness 之内", con_model: "关于模型本身，前提是 harness 够多、来自要推广到的那一类；两个 harness 只给 1 个自由度",
    fix_block: "固定不了：物体摆放、光照、电机温度", var_block: "策略（P2 → P1）", unit_block: "区组：同一时段、同一组物体、同一操作员", con_block: "在区组内配对求差，时段之间的漂移被消去；区组数决定自由度",
    strip: "同一批任务：每个任务上两个结果相减，对逐任务的差求区间", stripModel: "每个 harness 内都这样配对，再对 harness 求平均",
    stripBlock: "真机：区组内两个策略交替，顺序随机，在区组内配对",
    task: "任务 {i}", block: "时段 {i}", d: "差",
    describe_system: "比较两个模型和 harness 都不同的系统：结论只关于这两个组合。下方是逐任务配对。",
    describe_harness: "固定模型 M1、只换 harness：结论是换 harness 对 M1 的效果。下方是逐任务配对。",
    describe_model: "比较两个模型：在每个 harness 内配对，再对 harness 平均；harness 要足够多，结论才关于模型本身。",
    describe_block: "真机上比较两个策略：同一时段、同一组物体、同一操作员划为区组，区组内按 ABBA 交替，在区组内配对。",
  },
  en: {
    models: "Model", harnesses: "Harness",
    fixK: "Fixed", varK: "Changed", unitK: "Pairing unit", conK: "Conclusion",
    fix_system: "tasks, environment, grader", var_system: "both model and harness (M2-H2 → M1-H1)", unit_system: "task", con_system: "only about these two combinations; it cannot tell whether the credit is the model's or the harness's",
    fix_harness: "model M1, tasks, environment, grader", var_harness: "harness (H2 → H1)", unit_harness: "task", con_harness: "the effect of changing the harness for M1; with another model it may be reversed",
    fix_model: "tasks, environment, grader", var_model: "model (M2 → M1), compared once within each harness", unit_model: "task, within each harness", con_model: "about the models themselves, provided there are enough harnesses, from the kind it is to be extended to; two harnesses give only 1 degree of freedom",
    fix_block: "cannot be fixed: object placement, lighting, motor temperature", var_block: "policy (P2 → P1)", unit_block: "block: same period, same set of objects, same operator", con_block: "pairing within blocks cancels the drift between periods; the number of blocks sets the degrees of freedom",
    strip: "Same tasks: subtract each task's two results and take the interval over the differences", stripModel: "Pair this way within each harness, then average over the harnesses",
    stripBlock: "Real robot: the two policies alternate within a block, in random order, and are paired within it",
    task: "task {i}", block: "period {i}", d: "diff.",
    describe_system: "Comparing two systems that differ in both model and harness: the conclusion is only about these two combinations. Below, pairing by task.",
    describe_harness: "With model M1 fixed and only the harness changed, the conclusion is the effect of changing the harness for M1. Below, pairing by task.",
    describe_model: "Comparing two models: pair within each harness, then average over the harnesses; only with enough harnesses is the conclusion about the models themselves.",
    describe_block: "Comparing two policies on a real robot: the same period, set of objects, and operator form a block, the policies alternate by ABBA within it, and pairs are formed within blocks.",
  },
};

const params = {
  mode: {
    kind: "choice", label: { en: "What is compared", zh: "比较的对象" }, default: "model", control: "buttons",
    options: [
      { value: "system", label: { en: "Two systems", zh: "两个系统" } },
      { value: "harness", label: { en: "Two harnesses", zh: "两个 harness" } },
      { value: "model", label: { en: "Two models", zh: "两个模型" } },
      { value: "block", label: { en: "Real robot", zh: "真机" } },
    ],
  },
} as const;

type P = { mode: Mode };

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], mode = st.p.mode, W = st.w, narrow = W < 560;
  const out: string[] = [];
  const colA = R.s2, colB = R.sut;

  // The grid of systems (or, on a real robot, the two policies).
  const gx = narrow ? 14 : 16, gy = 30;
  const cw = narrow ? Math.min(78, Math.floor((W - 28 - 34) / 3) - 6) : 74, ch = 30, gap = 8, lab = 34;
  const gridW = lab + 3 * cw + 2 * gap, gridH = 3 * ch + 2 * gap;
  if (mode !== "block") {
    out.push(text(gx + lab + (3 * cw + 2 * gap) / 2, gy - 14, L.harnesses, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
    out.push(text(gx, gy - 14, L.models, { "font-size": TYPE.small, class: "fig-t-muted" }));
    HARN.forEach((h, j) => out.push(text(gx + lab + j * (cw + gap) + cw / 2, gy - 2, h, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" })));
    const picked = new Map<string, 0 | 1>();
    for (const [m, h, s] of PICK[mode]) picked.set(`${m}-${h}`, s);
    MODELS.forEach((m, i) => {
      const y = gy + 4 + i * (ch + gap);
      out.push(text(gx, y + ch / 2 + 4, m, { "font-size": TYPE.small, class: "fig-t-muted" }));
      HARN.forEach((h, j) => {
        const x = gx + lab + j * (cw + gap), s = picked.get(`${i}-${j}`);
        const on = s !== undefined, col = s === 0 ? colA : colB;
        out.push(el("rect", { x, y, width: cw, height: ch, rx: 6, fill: on ? (s === 1 ? R.sutSoft : C.panel) : "none", stroke: on ? col : C.ink3, "stroke-width": on ? 1.8 : 1, "stroke-dasharray": on ? undefined : "4 3" }));
        out.push(text(x + cw / 2, y + ch / 2 + 4, `${m}-${h}`, { "font-size": TYPE.small, "text-anchor": "middle", class: on ? "fig-t-strong" : "fig-t-muted" }));
      });
    });
    // Connectors between the compared cells.
    const cx = (j: number) => gx + lab + j * (cw + gap) + cw / 2, cy = (i: number) => gy + 4 + i * (ch + gap) + ch / 2;
    const pk = PICK[mode];
    for (let k = 0; k < pk.length; k += 2) {
      const [m1, h1] = pk[k], [m2, h2] = pk[k + 1];
      const x1 = cx(h1), y1 = cy(m1), x2 = cx(h2), y2 = cy(m2);
      // From edge to edge of the two boxes, along the line between their centres.
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      const tx = (cw / 2 + 2) / Math.max(Math.abs(dx) / len, 1e-6), ty = (ch / 2 + 2) / Math.max(Math.abs(dy) / len, 1e-6);
      const off = Math.min(tx, ty);
      out.push(el("line", { x1: x1 + (dx / len) * off, y1: y1 + (dy / len) * off, x2: x2 - (dx / len) * off, y2: y2 - (dy / len) * off, stroke: C.ink2, "stroke-width": 1.6 }));
    }
  } else {
    // Two policies, as two boxes.
    const y = gy + 4 + ch + gap;
    [["P2", colA, 0], ["P1", colB, 1]].forEach(([name, col, k]) => {
      const x = gx + lab + (k as number) * (cw + gap) + (cw + gap) / 2;
      out.push(el("rect", { x, y, width: cw, height: ch, rx: 6, fill: k === 1 ? R.sutSoft : C.panel, stroke: col as string, "stroke-width": 1.8 }));
      out.push(text(x + cw / 2, y + ch / 2 + 4, name as string, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-strong" }));
    });
  }

  // The panel of what is fixed and what changes.
  const px = narrow ? 14 : gx + gridW + 30, pw = (narrow ? W - 28 : W - px - 14);
  let py = narrow ? gy + gridH + 30 : gy - 10;
  const keyW = narrow ? 64 : 70;
  for (const [k, v] of [[L.fixK, L[`fix_${mode}`]], [L.varK, L[`var_${mode}`]], [L.unitK, L[`unit_${mode}`]], [L.conK, L[`con_${mode}`]]]) {
    const lines = wrap(v, pw - keyW - 4, TYPE.body);
    out.push(text(px, py + 13, k, { "font-size": TYPE.small, class: "fig-t-muted" }));
    lines.forEach((ln, i) => out.push(text(px + keyW, py + 13 + i * 17, ln, { "font-size": TYPE.body, class: k === L.conK ? "fig-t-strong" : undefined })));
    py += lines.length * 17 + 7;
  }
  const panelBottom = Math.max(narrow ? py : py, gy + gridH + 10);

  // The pairing strip.
  const sy = panelBottom + 22;
  const note = mode === "block" ? L.stripBlock : mode === "model" ? `${L.strip}；${L.stripModel}` : L.strip;
  const noteLines = wrap(lang === "en" && mode === "model" ? `${L.strip}. ${L.stripModel}` : note, W - 28, TYPE.small);
  noteLines.forEach((ln, i) => out.push(text(14, sy + i * 15, ln, { "font-size": TYPE.small, class: "fig-t-muted" })));
  const ry = sy + noteLines.length * 15 + 14;
  let end = ry;
  if (mode !== "block") {
    const nT = narrow ? 5 : 8, colW = (W - 28 - 30) / nT;
    // Constructed outcomes (share of trials succeeded) for A and B on each task.
    const a = [0.2, 0.8, 0.4, 1, 0, 0.6, 0.4, 0.8], b = [0.4, 1, 0.4, 1, 0.2, 0.8, 0.2, 1];
    out.push(text(14, ry + 10, "A", { "font-size": TYPE.small, class: "fig-t-strong", fill: colA }));
    out.push(text(14, ry + 40, "B", { "font-size": TYPE.small, class: "fig-t-strong", fill: colB }));
    out.push(text(14, ry + 70, L.d, { "font-size": TYPE.small, class: "fig-t-muted" }));
    for (let t = 0; t < nT; t++) {
      const x = 44 + t * colW + colW / 2;
      const bar = (y: number, v: number, col: string) => {
        out.push(el("rect", { x: x - 14, y: y, width: 28, height: 12, rx: 2, fill: "none", stroke: col, "stroke-width": 1.2 }));
        out.push(el("rect", { x: x - 14, y: y, width: 28 * v, height: 12, rx: 2, fill: col, opacity: 0.55 }));
      };
      bar(ry + 1, a[t], colA);
      bar(ry + 31, b[t], colB);
      out.push(el("line", { x1: x, x2: x, y1: ry + 15, y2: ry + 29, stroke: C.ink3, "stroke-width": 1 }));
      const dv = Math.round((b[t] - a[t]) * 100);
      out.push(text(x, ry + 70, dv > 0 ? `+${dv}` : dv < 0 ? `−${-dv}` : "0", { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num" }));
      out.push(text(x, ry + 88, tpl(L.task, { i: t + 1 }), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
    }
    end = ry + 96;
  } else {
    const nB = narrow ? 2 : 3, bw = (W - 28 - (nB - 1) * 14) / nB;
    const orders = [["A", "B", "B", "A"], ["B", "A", "A", "B"], ["A", "B", "B", "A"]];
    for (let k = 0; k < nB; k++) {
      const x0 = 14 + k * (bw + 14);
      out.push(el("rect", { x: x0, y: ry, width: bw, height: 54, rx: 6, fill: "none", stroke: R.env, "stroke-width": 1.2, "stroke-dasharray": "5 3" }));
      out.push(text(x0 + 8, ry + 15, tpl(L.block, { i: k + 1 }), { "font-size": TYPE.small, class: "fig-t-muted" }));
      const sw = (bw - 16) / 4;
      orders[k].forEach((s, i) => {
        const x = x0 + 8 + i * sw + sw / 2, col = s === "A" ? colA : colB;
        // Wide enough that the name keeps a clear gap to the ring.
        out.push(el("circle", { cx: x, cy: ry + 36, r: 11.5, fill: s === "B" ? R.sutSoft : C.panel, stroke: col, "stroke-width": 1.6 }));
        out.push(text(x, ry + 40, s === "A" ? "P2" : "P1", { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-strong" }));
      });
    }
    end = ry + 62;
  }
  return svg(W, end + 6, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return labels[lang][`describe_${st.p.mode}`];
}

export default defineFigure({
  name: "c17-objects",
  title: { en: "What is being compared", zh: "比较的对象" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
