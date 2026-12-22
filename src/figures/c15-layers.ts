// The layers of chance behind one success rate, and which of them a conclusion has to
// count. Top row: the kind of task the conclusion is about, all the tasks that could
// have been written, falling into groups (repositories, domains, scenes). Second row:
// the n tasks in the evaluation, joined to where they came from. Third row: the k trials
// of each task, filled for a success and hollow for a failure. The reader picks what the
// conclusion is about: these tasks only, tasks of this kind, or tasks of this kind when
// the tasks come in groups. Each row then says whether it is random for that conclusion
// (it enters the variance, accent panel) or fixed, and which term it adds. Treating
// hand-picked tasks as a random sample is an assumption, and the second row says so.
// The worked numbers are those of the coding project's system M1-H1 in the companion
// data (code/stats/allocation.py): plus or minus 4.4, 8.4 and 9.0 points; the last uses
// the cluster standard error with t on 11 degrees of freedom.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readoutNum } from "./lib/intervals.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    pop: "同类任务的总体", popNote: "可能写出的全部任务，按仓库、领域或场景成组",
    chosen: "评估里的 n 个任务", chosenNote: "挑出来的任务当作随机抽样，是建模假设",
    trials: "每个任务 k 次试验", trialsNote: "实心为成功，空心为失败",
    rnd: "随机", fix: "固定，不进入方差", ign: "不建模，假定任务之间独立", none: "不涉及",
    tG: "方差加一项 σ²组 / G", tT: "方差加一项 σ²任务 / n", tW: "方差加一项 σ²内 / (nk)",
    group: "组",
    these: "结论只对这批任务成立。任务固定，方差只剩 σ²内 / (nk)。编码项目 M1-H1 的 60 个任务、每个 5 次试验：正负 4.4 个百分点。换一批任务，这个区间不保证什么。",
    kind: "结论推广到同类任务。任务也是随机的，方差是 σ²任务 / n + σ²内 / (nk)：同一份数据，正负 8.4 个百分点，比只对这批任务宽近一倍。前提是这批任务可以当作从同类任务中随机抽出。",
    clusters: "任务按仓库成组时，同组任务的结果相关，组也是抽样的单位，方差再加一项 σ²组 / G。同一份数据按 12 个仓库聚类，M1-H1 的聚类标准误反而略小（设计效应 0.90），用自由度 11 的 t 分布后是正负 9.0 个百分点。组只有 12 个，聚类标准误本身很不稳：同一项目的另外六个系统，设计效应从 0.91 到 2.06。",
    describe: "结论的对象：{what}。{text}",
    wThese: "只对这批任务", wKind: "同类任务", wClusters: "同类任务，任务成组",
  },
  en: {
    pop: "Tasks of the same kind", popNote: "every task that could be written, in groups by repository, domain, or scene",
    chosen: "The n tasks in the evaluation", chosenNote: "treating hand-picked tasks as a random sample is a modeling assumption",
    trials: "k trials of each task", trialsNote: "filled for a success, hollow for a failure",
    rnd: "random", fix: "fixed, adds no variance", ign: "not modeled: tasks assumed independent", none: "not involved",
    tG: "variance: + σ²_group / G", tT: "variance: + σ²_task / n", tW: "variance: + σ²_within / (nk)",
    group: "group",
    these: "The conclusion holds for these tasks only. The tasks are fixed and the variance is σ²_within / (nk) alone. Coding project, M1-H1, 60 tasks with 5 trials each: plus or minus 4.4 percentage points. For another set of tasks this interval promises nothing.",
    kind: "The conclusion extends to tasks of the same kind. The tasks are random too, and the variance is σ²_task / n + σ²_within / (nk): the same data give plus or minus 8.4 percentage points, nearly twice as wide as for these tasks only. The premise is that these tasks can be treated as a random draw from tasks of the same kind.",
    clusters: "When tasks are grouped by repository, the results of tasks in one group are correlated and the group is a unit of sampling too, which adds σ²_group / G to the variance. Clustering the same data by 12 repositories gives M1-H1 a cluster-robust standard error that is in fact slightly smaller (design effect 0.90), and with the t distribution on 11 degrees of freedom plus or minus 9.0 percentage points. With only 12 groups the cluster-robust standard error is itself very unstable: for the project's other six systems the design effect runs from 0.91 to 2.06.",
    describe: "Conclusion about: {what}. {text}",
    wThese: "these tasks only", wKind: "tasks of the same kind", wClusters: "tasks of the same kind, in groups",
  },
};

const params = {
  claim: {
    kind: "choice", label: { en: "The conclusion is about", zh: "结论的对象" }, default: "kind", control: "buttons",
    options: [
      { value: "these", label: { en: "These tasks only", zh: "只对这批任务" } },
      { value: "kind", label: { en: "Tasks of the same kind", zh: "同类任务" } },
      { value: "clusters", label: { en: "Same kind, tasks in groups", zh: "同类任务，任务成组" } },
    ],
  },
} as const;

type P = { claim: string };
type Status = "rnd" | "fix" | "ign" | "none";

const STATUS: Record<string, [Status, Status, Status]> = {
  these: ["none", "fix", "rnd"],
  kind: ["ign", "rnd", "rnd"],
  clusters: ["rnd", "rnd", "rnd"],
};

// A fixed picture: six groups of candidate tasks, twelve of them chosen, five trials each.
const GROUPS = 6, PER = 14, CHOSEN = [[0, 2], [0, 9], [0, 12], [1, 4], [1, 7], [2, 1], [2, 10], [2, 13], [4, 3], [4, 8], [5, 5], [5, 11]] as const;
const K = 5;
const OUTCOMES = (() => {
  const r = rng(1503);
  const shift = Array.from({ length: GROUPS }, () => r() - 0.5);
  return CHOSEN.map(([gi]) => {
    const p = Math.min(0.95, Math.max(0.05, 0.6 + 0.5 * shift[gi] + 0.5 * (r() - 0.5)));
    return Array.from({ length: K }, () => (r() < p ? 1 : 0));
  });
})();

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const narrow = W < 560;
  const claim = st.p.claim;
  const status = STATUS[claim];
  const out: string[] = [];
  // Columns: name on the left and status on the right when wide; stacked when narrow.
  const nameW = narrow ? W - 12 : 150, statW = narrow ? W - 12 : 176;
  const x0 = narrow ? 6 : nameW + 14, x1 = narrow ? W - 6 : W - statW - 14;
  const vw = x1 - x0;
  const rowsSpec = [
    { name: L.pop, note: L.popNote, term: L.tG, h: narrow ? 64 : 70 },
    { name: L.chosen, note: L.chosenNote, term: L.tT, h: 26 },
    { name: L.trials, note: L.trialsNote, term: L.tW, h: K * 11 + 8 },
  ];
  let y = 6;
  const geo: Array<{ top: number; vTop: number; vH: number; bottom: number }> = [];
  for (let i = 0; i < 3; i++) {
    const rs = rowsSpec[i];
    const st0 = status[i];
    const nameLines = wrapText(rs.name, nameW, TYPE.body);
    const noteLines = wrapText(rs.note, nameW, TYPE.small);
    const statLines = [L[st0], ...(st0 === "rnd" ? [rs.term] : [])].flatMap((s) => wrapText(s, statW - 12, TYPE.small));
    let top = y, vTop: number;
    const labelH = nameLines.length * 16 + noteLines.length * 14;
    if (narrow) {
      vTop = top + labelH + 6;
    } else {
      vTop = top + 8;
    }
    const vH = rs.h;
    let bottom = narrow ? vTop + vH + 6 + statLines.length * 14 + 6 : Math.max(vTop + vH + 8, top + labelH + 12, top + statLines.length * 14 + 20);
    // Panel: accent when this layer is random for the chosen conclusion.
    const fill = st0 === "rnd" ? R.sutSoft : C.panel;
    out.push(el("rect", { x: 1, y: top, width: W - 2, height: bottom - top, rx: 6, fill, stroke: st0 === "rnd" ? R.sut : C.rule, "stroke-width": st0 === "rnd" ? 1.2 : 0.8, opacity: st0 === "none" ? 0.55 : 1 }));
    let ty = top + 16;
    for (const ln of nameLines) { out.push(text(8, ty, ln, { "font-size": TYPE.body, class: "fig-t-strong" })); ty += 16; }
    for (const ln of noteLines) { out.push(text(8, ty - 2, ln, { "font-size": TYPE.small, class: "fig-t-muted" })); ty += 14; }
    const sx = narrow ? 8 : W - statW - 4;
    let sy = narrow ? vTop + vH + 18 : top + 18;
    for (const ln of statLines) {
      out.push(text(sx, sy, ln, { "font-size": TYPE.small, fill: st0 === "rnd" ? R.sut : C.ink2, class: st0 === "rnd" ? "fig-t-strong" : "" }));
      sy += 14;
    }
    geo.push({ top, vTop, vH, bottom });
    y = bottom + (narrow ? 22 : 26);
  }
  // Row 1: groups of candidate tasks.
  const g1 = geo[0];
  const gw = vw / GROUPS;
  const dotPos = (gi: number, j: number) => {
    const cols = narrow ? 4 : 5, rowsN = Math.ceil(PER / cols);
    const cx = x0 + gi * gw + gw * (0.18 + (0.64 * (j % cols)) / (cols - 1));
    const cy = g1.vTop + 16 + ((g1.vH - 24) * Math.floor(j / cols)) / Math.max(1, rowsN - 1);
    return [cx, cy] as const;
  };
  const chosenSet = new Set(CHOSEN.map(([a, b]) => `${a}-${b}`));
  for (let gi = 0; gi < GROUPS; gi++) {
    out.push(el("rect", { x: x0 + gi * gw + 3, y: g1.vTop + 2, width: gw - 6, height: g1.vH, rx: 5, fill: C.paper, stroke: status[0] === "rnd" ? R.sut : C.ink3, "stroke-width": 0.9, "stroke-dasharray": status[0] === "rnd" ? undefined : "3 3" }));
    out.push(text(x0 + gi * gw + gw / 2, g1.vTop + 12, `${L.group} ${"ABCDEF"[gi]}`, { "font-size": 10, "text-anchor": "middle", class: "fig-t-muted" }));
    for (let j = 0; j < PER; j++) {
      const [cx, cy] = dotPos(gi, j);
      const on = chosenSet.has(`${gi}-${j}`);
      out.push(el("circle", { cx, cy: cy + 6, r: on ? 3.2 : 2.2, fill: on ? C.ink : C.ink3, opacity: on ? 1 : 0.45 }));
    }
  }
  // Row 2: the chosen tasks, joined to where they came from.
  const g2 = geo[1], g3 = geo[2];
  const tw = vw / CHOSEN.length;
  CHOSEN.forEach(([gi, j], i) => {
    const [cx, cy] = dotPos(gi, j);
    const tx = x0 + tw * (i + 0.5);
    // Wide, a line joins each task to where it came from; narrow, the lines would cross
    // the row labels, and the group's letter in the box says the same.
    const s = Math.min(18, tw - 3);
    if (!narrow) {
      out.push(el("line", { x1: cx, y1: cy + 9, x2: tx, y2: g2.vTop + 3, stroke: C.ink3, "stroke-width": 0.8, opacity: 0.8 }));
      out.push(el("line", { x1: tx, y1: g2.vTop + 4 + s, x2: tx, y2: g3.vTop + 2, stroke: C.ink3, "stroke-width": 0.8 }));
    }
    out.push(el("rect", { x: tx - s / 2, y: g2.vTop + 4, width: s, height: s, rx: 2, fill: C.paper, stroke: status[1] === "rnd" ? R.sut : C.ink, "stroke-width": 1.3 }));
    out.push(text(tx, g2.vTop + 4 + s / 2 + 3.5, "ABCDEF"[gi], { "font-size": 10, "text-anchor": "middle", class: "fig-t-muted" }));
    OUTCOMES[i].forEach((o, t) => {
      out.push(el("circle", { cx: tx, cy: g3.vTop + 8 + t * 11, r: 3.6, fill: o ? R.sut : C.paper, stroke: R.sut, "stroke-width": 1.3 }));
    });
  });
  const ro = readoutNum(L[claim as "these" | "kind" | "clusters"], W, y + 4);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  const c = st.p.claim as "these" | "kind" | "clusters";
  const what = { these: L.wThese, kind: L.wKind, clusters: L.wClusters }[c];
  return tpl(L.describe, { what, text: L[c] });
}

export default defineFigure({
  name: "c15-layers",
  title: { en: "Two layers of sampling and whom the conclusion holds for", zh: "两层抽样与结论对谁成立" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    these: (p) => ({ ...p, claim: "these" }),
    clusters: (p) => ({ ...p, claim: "clusters" }),
  },
});
