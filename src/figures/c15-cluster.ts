// Tasks that come in groups, in the companion data: for every system of a project, the
// 95% interval of its success rate computed two ways. Grey: tasks treated as
// independent (standard error of the task means, t on n - 1 degrees of freedom).
// Accent: clustered by the project's groups (repositories, domains, scenes), with the
// small-sample factor G / (G - 1) and t on G - 1 degrees of freedom. On the right of
// each row, the design effect, the ratio of the two squared standard errors. With six
// or twelve groups the clustered standard error is itself a rough estimate, which is
// why the ratio jumps from system to system within one project.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { readoutNum } from "./lib/intervals.ts";
import { el, g, svg } from "bookkit/figures/lib/svg.ts";
import { C } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { memo } from "bookkit/figures/lib/random.ts";
import { clusterSE, systemsOf, taskTrials, tQuantile, type Binary } from "./lib/twolevel.ts";
import { R } from "./lib/roles.ts";
import { rowGrid } from "./lib/charts.ts";

const labels = {
  zh: {
    x: "成功率", iid: "按任务独立（t，自由度 n − 1）", cl: "按组聚类（t，自由度 G − 1）",
    deff: "设计效应 {d}",
    read: "{name}：{n} 个任务分在 {G} 个{unit}里。{m} 个系统的设计效应从 {lo} 到 {hi}，{gt} 个大于 1。聚类区间的半宽是按任务独立的 {rlo} 到 {rhi} 倍，其中自由度从 {df1} 降到 {df2} 一项就占 {tr} 倍。模拟数据。",
    describe: "{name}，{G} 个{unit}：设计效应从 {lo} 到 {hi}；聚类区间的半宽是按任务独立的 {rlo} 到 {rhi} 倍。模拟数据。",
  },
  en: {
    x: "Success rate", iid: "tasks independent (t, n − 1 df)", cl: "clustered by group (t, G − 1 df)",
    deff: "design effect {d}",
    read: "{name}: {n} tasks in {G} {unit}. The design effects of the {m} systems run from {lo} to {hi}; {gt} exceed 1. The clustered half-width is {rlo} to {rhi} times the independent one, of which the drop in degrees of freedom from {df1} to {df2} alone gives a factor of {tr}. Simulated data.",
    describe: "{name}, {G} {unit}: design effects from {lo} to {hi}; clustered half-width {rlo} to {rhi} times the independent one. Simulated data.",
  },
};

const NAMES: Record<Binary, { zh: string; en: string; uzh: string; uen: string }> = {
  coding: { zh: "编码与运维项目", en: "Coding and operations project", uzh: "仓库", uen: "repositories" },
  travel: { zh: "旅行预订项目", en: "Travel booking project", uzh: "领域", uen: "domains" },
  robot: { zh: "机器人项目", en: "Robot project", uzh: "场景", uen: "scenes" },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
} as const;

type P = { project: string };

const compute = memo((project: Binary) => {
  return systemsOf(project).map((sys) => {
    const tt = taskTrials(project, sys);
    const means = tt.map((t) => t.y.reduce((a, b) => a + b, 0) / t.y.length);
    const c = clusterSE(means, tt.map((t) => t.cluster));
    const n = means.length, mu = means.reduce((a, b) => a + b, 0) / n;
    const ti = tQuantile(0.975, n - 1), tc = tQuantile(0.975, c.G - 1);
    return { sys, n, G: c.G, mu, hi: ti * c.iid, hc: tc * c.cl, deff: (c.cl / c.iid) ** 2, tr: tc / ti };
  });
});

function vars(p: P, lang: Lang) {
  const proj = p.project as Binary;
  const rs = compute(proj);
  const d = rs.map((r) => r.deff), ratio = rs.map((r) => r.hc / r.hi);
  const N = NAMES[proj];
  return {
    name: lang === "zh" ? N.zh : N.en, unit: lang === "zh" ? N.uzh : N.uen,
    n: rs[0].n, G: rs[0].G, m: rs.length,
    lo: fixed(Math.min(...d), 2), hi: fixed(Math.max(...d), 2), gt: d.filter((v) => v > 1).length,
    rlo: fixed(Math.min(...ratio), 2), rhi: fixed(Math.max(...ratio), 2), tr: fixed(rs[0].tr, 2),
    df1: rs[0].n - 1, df2: rs[0].G - 1,
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w;
  const proj = st.p.project as Binary;
  const rs = compute(proj);
  const out: string[] = [];
  const lg = legend(4, 12, W - 8, [
    { kind: "line", color: C.ink3, label: L.iid, width: 3 },
    { kind: "line", color: R.sut, label: L.cl, width: 3 },
  ]);
  out.push(lg.svg);
  const top = 12 + lg.height + 6;
  const ro = rows({ w: W, top, n: rs.length, gutter: 70, noteGutter: 104, rowH: 34, narrowRowH: 44 });
  const lo = Math.max(0, Math.min(...rs.map((r) => r.mu - r.hc)) - 0.05), hi = Math.min(1, Math.max(...rs.map((r) => r.mu + r.hc)) + 0.05);
  const x = linear([Math.floor(lo * 10) / 10, Math.ceil(hi * 10) / 10], [ro.left, ro.right]);
  // Gridlines per row on a phone, so none crosses a name line (rowGrid).
  out.push(...rowGrid(ro, x, { count: W < 480 ? 4 : 6 }, ro.bottom));
  out.push(axis({ scale: x, orient: "bottom", at: ro.bottom + 4, span: [top, ro.bottom], grid: false, count: W < 480 ? 4 : 6, format: (v) => pct(v), title: L.x }));
  rs.forEach((r, i) => {
    const y = ro.cy(i);
    // Narrow: the name line sits across the grid lines, so give it the halo that masks them.
    const lab = ro.label(i, r.sys, { note: tpl(L.deff, { d: fixed(r.deff, 2) }) });
    out.push(ro.narrow ? lab.replace(/class="(fig-t-[a-z]+)"/g, 'class="$1 fig-t-halo"') : lab);
    out.push(el("line", { x1: x(r.mu - r.hi), x2: x(r.mu + r.hi), y1: y - 4, y2: y - 4, stroke: C.ink3, "stroke-width": 3, "stroke-linecap": "round" }));
    out.push(el("line", { x1: x(r.mu - r.hc), x2: x(r.mu + r.hc), y1: y + 4, y2: y + 4, stroke: R.sut, "stroke-width": 3, "stroke-linecap": "round" }));
    out.push(el("circle", { cx: x(r.mu), cy: y, r: 3.8, fill: C.ink, stroke: C.paper, "stroke-width": 1.4 }));
  });
  const rd = readoutNum(tpl(L.read, vars(st.p, lang)), W, ro.bottom + 56);
  out.push(rd.svg);
  return svg(W, rd.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c15-cluster",
  title: { en: "Intervals with independent tasks and clustered by group (simulated data)", zh: "按任务独立与按组聚类的区间（模拟数据）" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    travel: (p) => ({ ...p, project: "travel" }),
    robot: (p) => ({ ...p, project: "robot" }),
  },
});
