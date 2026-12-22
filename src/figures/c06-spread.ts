// How hard the tasks of one project are, task by task, in the simulated companion
// dataset. One column per task, sorted from the lowest pooled success rate to the
// highest. In each column: a short bar at the pooled success rate over all base systems
// and their trials (main design only; an infrastructure failure counts as the failure
// the grader recorded), a dot for each system's own rate over its five trials (the
// strongest system filled in the accent, the weakest as an orange ring, the others
// grey), and a grey bar from the floor at the share of trials that ended in an
// infrastructure failure. In the travel project a triangle under the axis marks the
// tasks with no solution, where the right answer is to tell the user so.
//
// A toggle reveals the deliberately defective tasks from the generator's truth
// (dataset().truth.defects): their columns are shaded and numbered, and the readout
// names them. Everything is read from src/figures/lib/dataset.ts, the module that
// writes data/<project>/*.csv, so the figure and the files agree.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis, titledLeft } from "bookkit/figures/lib/axis.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { dataset, type DefectKind } from "./lib/dataset.ts";
import { R } from "./lib/roles.ts";

type Proj = "coding" | "travel" | "robot";

const labels = {
  zh: {
    y: "成功率", x: "任务，按合计成功率从低到高排列",
    pooled: "合计成功率", strong: "最强的系统", weak: "最弱的系统", other: "其余系统", infra: "基础设施失败的比例",
    unsolvable: "应当说明无解的任务",
    k_wrong_reference: "参考答案错误", k_leak: "答案泄漏或检查过松", k_negative_discrimination: "区分度为负",
    k_infra: "失败多来自基础设施", k_ambiguous: "题意有两种读法",
    read: "{n} 个任务，每个任务 {s} 个系统各 {k} 次试验，共 {t} 次。合计成功率为零的任务 {z} 个{zl}；最强的系统 {top} 单独看，{k} 次全败的任务有 {zs} 个。合计成功率低于 10% 的 {lo} 个，高于 90% 的 {hi} 个。",
    readDef: "缺陷任务 {d} 个：{dl}。合计成功率为零的任务里，{zd} 个是缺陷任务；最强的系统 {k} 次全败的 {zs} 个任务里，{zsd} 个是缺陷任务。",
    readHidden: "打开“标出缺陷任务”，看哪些是生成数据时故意放进去的缺陷任务。",
    list: "（{x}）", none: "",
    describe: "{name}的 {n} 个任务按合计成功率排列，从 {min} 到 {max}；合计成功率为零的任务 {z} 个。模拟数据。",
  },
  en: {
    y: "Success rate", x: "Tasks, by pooled success rate from lowest to highest",
    pooled: "Pooled success rate", strong: "Strongest system", weak: "Weakest system", other: "Other systems", infra: "Share of infrastructure failures",
    unsolvable: "Unsolvable tasks, where the agent should say so",
    k_wrong_reference: "wrong reference answer", k_leak: "leaked answer or lenient check", k_negative_discrimination: "negative discrimination",
    k_infra: "failures mostly from infrastructure", k_ambiguous: "two readings of the task",
    read: "{n} tasks, each run by {s} systems {k} times, {t} trials in all. Tasks at zero pooled success: {z}{zl}. Tasks on which the strongest system, {top}, fails all {k} trials: {zs}. Below 10% pooled: {lo}; above 90%: {hi}.",
    readDef: "Defective tasks: {d} ({dl}). Defective among the tasks at zero pooled success: {zd}; among the {zs} tasks on which the strongest system fails all {k} trials: {zsd}.",
    readHidden: "Turn on \"Mark defective tasks\" to see which defective tasks were put in on purpose when the data were generated.",
    list: " ({x})", none: "",
    describe: "The {n} tasks of the {name} project, sorted by pooled success rate from {min} to {max}; tasks at zero pooled success: {z}. Simulated data.",
  },
};

const NAMES: Record<Proj, { zh: string; en: string }> = {
  coding: { zh: "编码与运维项目", en: "coding and operations" },
  travel: { zh: "旅行预订与客服项目", en: "travel booking" },
  robot: { zh: "机器人项目", en: "robot" },
};

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "travel", control: "buttons",
    options: [
      { value: "coding", label: { en: "Coding", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel", zh: "旅行预订" } },
      { value: "robot", label: { en: "Robot", zh: "机器人" } },
    ],
  },
  reveal: { kind: "toggle", label: { en: "Mark defective tasks", zh: "标出缺陷任务" }, default: false },
} as const;

type P = { project: string; reveal: boolean };

interface TaskRow {
  task: string;
  pooled: number;
  infra: number;
  bySys: number[]; // in the order of `systems`
  unsolvable: boolean;
  defect: DefectKind | null;
}
interface Summary { systems: string[]; strong: number; weak: number; k: number; rows: TaskRow[] }

const cache = new Map<Proj, Summary>();
function summary(proj: Proj): Summary {
  const hit = cache.get(proj);
  if (hit) return hit;
  const d = dataset(proj);
  const systems = (d.systems.rows as Array<{ system: string; base: string | null }>).filter((s) => !s.base).map((s) => s.system);
  const main = (r: Record<string, unknown>) =>
    systems.includes(r.system as string) &&
    (r.resource === undefined || r.resource === "standard") &&
    (r.user === undefined || r.user === "U1") &&
    (r.physics === undefined || r.physics === "nominal");
  const trials = (d.trials.rows as Array<Record<string, unknown>>).filter(main);
  const tasks = (d.tasks.rows as Array<Record<string, unknown>>);
  const defects = d.truth.defects;
  const cell = new Map<string, { s: number; n: number }>();
  const infra = new Map<string, number>();
  const sysTot = systems.map(() => ({ s: 0, n: 0 }));
  let k = 0;
  for (const r of trials) {
    const key = `${r.task}|${r.system}`;
    const c = cell.get(key) ?? { s: 0, n: 0 };
    c.s += Number(r.success); c.n += 1;
    cell.set(key, c);
    if (r.infra_error) infra.set(r.task as string, (infra.get(r.task as string) ?? 0) + 1);
    const si = systems.indexOf(r.system as string);
    sysTot[si].s += Number(r.success); sysTot[si].n += 1;
    k = Math.max(k, Number(r.trial));
  }
  const rates = sysTot.map((t) => t.s / t.n);
  const strong = rates.indexOf(Math.max(...rates)), weak = rates.indexOf(Math.min(...rates));
  const rows: TaskRow[] = tasks.map((t) => {
    const id = t.task as string;
    const bySys = systems.map((s) => { const c = cell.get(`${id}|${s}`)!; return c.s / c.n; });
    const n = systems.length * k;
    const succ = systems.reduce((a, s) => a + cell.get(`${id}|${s}`)!.s, 0);
    return { task: id, pooled: succ / n, infra: (infra.get(id) ?? 0) / n, bySys, unsolvable: t.solvable === 0, defect: defects[id] ?? null };
  });
  rows.sort((a, b) => a.pooled - b.pooled || (a.task < b.task ? -1 : 1));
  const out = { systems, strong, weak, k, rows };
  cache.set(proj, out);
  return out;
}

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const proj = p.project as Proj;
  const S = summary(proj);
  const zero = S.rows.filter((r) => r.pooled === 0);
  const defs = S.rows.filter((r) => r.defect);
  const sep = lang === "zh" ? "、" : ", ";
  return {
    name: NAMES[proj][lang], n: S.rows.length, s: S.systems.length, k: S.k, t: S.rows.length * S.systems.length * S.k,
    z: zero.length, zl: zero.length ? tpl(L.list, { x: zero.map((r) => r.task).join(sep) }) : L.none,
    top: S.systems[S.strong], zs: S.rows.filter((r) => r.bySys[S.strong] === 0).length,
    lo: S.rows.filter((r) => r.pooled < 0.1).length, hi: S.rows.filter((r) => r.pooled > 0.9).length,
    d: defs.length,
    dl: defs.map((r) => `${r.task} ${(L as Record<string, string>)["k_" + r.defect]} ${pct(r.pooled)}`).join(sep),
    zd: zero.filter((r) => r.defect).length,
    zsd: S.rows.filter((r) => r.bySys[S.strong] === 0 && r.defect).length,
    min: pct(S.rows[0].pooled), max: pct(S.rows[S.rows.length - 1].pooled),
  };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w;
  const proj = p.project as Proj;
  const S = summary(proj);
  const narrow = W < 480;
  const items = [
    { kind: "line" as const, color: C.ink, label: L.pooled, width: 2.4 },
    { kind: "dot" as const, color: R.sut, label: L.strong },
    { kind: "ring" as const, color: R.s2, label: L.weak },
    { kind: "dot" as const, color: C.ink3, label: L.other, opacity: 0.6 },
    { kind: "band" as const, color: C.rule, label: L.infra },
  ];
  const lg = legend(8, 14, W - 16, items);
  const top = 14 + lg.height + 10;
  const height = narrow ? 190 : 230;
  const y = linear([0, 1], [top + height, top]);
  // Wide enough that the rotated title clears the "100%" ticks and stays inside the SVG.
  const left = titledLeft({ scale: y, count: 4, format: (v) => pct(v) }, narrow ? 46 : 58), right = W - 8;
  const n = S.rows.length;
  const col = (right - left) / n;
  const cx = (i: number) => left + (i + 0.5) * col;
  const out: string[] = [lg.svg];
  out.push(axis({ scale: y, orient: "left", at: left, span: [left, right], title: L.y, count: 4, format: (v) => pct(v) }));
  out.push(el("line", { x1: left, x2: right, y1: top + height, y2: top + height, stroke: C.rule }));

  // Shaded columns for the defective tasks, under everything.
  if (p.reveal) S.rows.forEach((r, i) => {
    if (r.defect) out.push(el("rect", { x: left + i * col, y: top, width: col, height, fill: C.panel }));
  });
  const dotR = narrow ? 1.5 : 2.2;
  S.rows.forEach((r, i) => {
    const x = cx(i);
    if (r.infra > 0) out.push(el("rect", { x: x - col * 0.3, y: y(r.infra), width: col * 0.6, height: top + height - y(r.infra), fill: C.rule }));
    // Each system keeps its own place across the column, so dots at the same rate
    // stand side by side instead of on top of each other.
    const sx = (si: number) => x + (S.systems.length > 1 ? (si / (S.systems.length - 1) - 0.5) * col * 0.7 : 0);
    r.bySys.forEach((v, si) => {
      if (si === S.strong || si === S.weak) return;
      out.push(el("circle", { cx: sx(si), cy: y(v), r: dotR, fill: C.ink3, opacity: 0.55 }));
    });
    out.push(el("circle", { cx: sx(S.weak), cy: y(r.bySys[S.weak]), r: dotR + 0.9, fill: "none", stroke: R.s2, "stroke-width": 1.3 }));
    out.push(el("circle", { cx: sx(S.strong), cy: y(r.bySys[S.strong]), r: dotR + 0.6, fill: R.sut }));
    const hw = Math.max(2, col * 0.42);
    out.push(el("line", { x1: x - hw, x2: x + hw, y1: y(r.pooled), y2: y(r.pooled), stroke: C.ink, "stroke-width": 2.4, "stroke-linecap": "round" }));
  });

  // Under the axis: triangles for the tasks with no solution, numbers for the defects.
  let yy = top + height + 10;
  const hasUnsolvable = S.rows.some((r) => r.unsolvable);
  if (hasUnsolvable) {
    S.rows.forEach((r, i) => {
      if (!r.unsolvable) return;
      const x = cx(i);
      out.push(el("path", { d: `M${x},${yy - 4}L${x + 3.6},${yy + 3}L${x - 3.6},${yy + 3}Z`, fill: C.ink2 }));
    });
    yy += 12;
  }
  if (p.reveal) {
    let lastX = -Infinity, rowAlt = 0, num = 0;
    S.rows.forEach((r, i) => {
      if (!r.defect) return;
      num++;
      const x = cx(i);
      rowAlt = x - lastX < 14 ? 1 - rowAlt : 0;
      lastX = x;
      out.push(text(x, yy + 9 + rowAlt * 12, String(num), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-strong" }));
    });
    yy += 24;
  }
  out.push(text((left + right) / 2, yy + 12, L.x, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  yy += 18;
  if (hasUnsolvable) {
    const lx = left;
    out.push(el("path", { d: `M${lx + 4},${yy + 2}L${lx + 7.6},${yy + 9}L${lx + 0.4},${yy + 9}Z`, fill: C.ink2 }));
    out.push(text(lx + 13, yy + 10, L.unsolvable, { "font-size": TYPE.small, class: "fig-t-muted" }));
    yy += 16;
  }
  const v = vars(p, lang);
  let s = tpl(L.read, v) + " ";
  if (p.reveal) {
    // Number the defects in the readout in the order of the columns.
    const defs = S.rows.filter((r) => r.defect);
    const sep = lang === "zh" ? "；" : "; ";
    const dl = defs.map((r, i) => `${i + 1} ${r.task} ${(L as Record<string, string>)["k_" + r.defect]} ${pct(r.pooled)}`).join(sep);
    s += tpl(L.readDef, { ...v, dl });
  } else s += L.readHidden;
  // The revealed list's digits and Latin names run wider than the engine's estimate, so
  // that readout wraps 12 px early to stay inside the frame.
  const ro = readout(s, p.reveal ? W - 12 : W, yy + 16);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c06-spread",
  title: { en: "Task difficulty in the companion data", zh: "随书数据中各任务的难度" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    reveal: (p) => ({ ...p, reveal: true }),
    coding: (p) => ({ ...p, project: "coding", reveal: true }),
  },
});
