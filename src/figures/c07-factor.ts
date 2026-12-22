// The raw result of changing an environment condition, from the companion dataset
// (simulated data), for the systems the chapter's exercise does not use. Coding: M2-H2
// ran the 30 tasks of the supplementary design under the standard resource setting and
// a loose one, which raises resources and the time limit together (1800 s to 3600 s).
// Robot: P1 ran the 15 tasks of the supplementary design under nominal and perturbed
// physics. In both, the environment seeds differ between the two conditions, so the
// conditions are paired by task, not by trial. Each column is a
// task (in task order), each row a trial: the first three trials under the first
// condition, then the first three under the second. A filled cell succeeded, an
// outlined one failed, a slashed one is a trial the dataset records under infra_error
// (out of memory, timeout, rate limit, simulator error), with success 0. The
// totals under the grid count successes and endings per condition. Nothing is tested
// here: whether the difference exceeds noise is chapter 16's question.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, labelWidth, svg, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { dataset, type CodingTrial, type InfraError, type RobotTrial } from "./lib/dataset.ts";

// The exercise uses M1-H1 and P3; the figure shows the other two so as not to give its answer.
type Pick = "M2-H2" | "P1";
const PICKS: Pick[] = ["M2-H2", "P1"];
const K = 3;

interface Cell { success: number; infra: InfraError | null }
interface Grid { tasks: string[]; a: Cell[][]; b: Cell[][] } // [trial][task]

function grid(pick: Pick): Grid {
  const coding = pick.startsWith("M");
  const rows = (coding ? dataset("coding").trials.rows : dataset("robot").trials.rows) as Array<CodingTrial | RobotTrial>;
  const cond = (r: CodingTrial | RobotTrial) => (coding ? (r as CodingTrial).resource : (r as RobotTrial).physics);
  const second = coding ? "loose" : "perturbed";
  const mine = rows.filter((r) => r.system === pick && r.trial <= K);
  const tasks = [...new Set(mine.filter((r) => cond(r) === second).map((r) => r.task))].sort();
  const empty = (): Cell[][] => Array.from({ length: K }, () => tasks.map(() => ({ success: 0, infra: null })));
  const a = empty(), b = empty();
  for (const r of mine) {
    const j = tasks.indexOf(r.task);
    if (j < 0) continue;
    (cond(r) === second ? b : a)[r.trial - 1][j] = { success: r.success, infra: r.infra_error };
  }
  return { tasks, a, b };
}

function tally(cells: Cell[][]) {
  const flat = cells.flat();
  const by: Record<string, number> = {};
  for (const c of flat) if (c.infra) by[c.infra] = (by[c.infra] ?? 0) + 1;
  return { n: flat.length, ok: flat.filter((c) => c.success === 1).length, infra: flat.filter((c) => c.infra).length, by };
}

const words = {
  zh: {
    cond: { coding: ["标准配置", "宽松配置"], robot: ["标称物理参数", "扰动后的物理参数"] } as Record<string, [string, string]>,
    names: { oom: "内存不足", timeout: "超时", rate_limit: "限流", sim_error: "仿真器出错" } as Record<string, string>,
  },
  en: {
    cond: { coding: ["standard resources", "loose resources"], robot: ["nominal physics", "perturbed physics"] } as Record<string, [string, string]>,
    names: { oom: "out of memory", timeout: "timeout", rate_limit: "rate limit", sim_error: "simulator error" } as Record<string, string>,
  },
};

const labels = {
  zh: {
    trial: "第 {k} 次",
    head: "{sys}：每列一个任务（共 {n} 个），每行一次试验",
    okL: "成功", failL: "失败", infraL: "数据记在 infra_error 下",
    line: "{c}：{ok}/{n} 次成功；记在 infra_error 下 {infra} 次{by}",
    read: "随书模拟数据，各取前 3 次试验；两种条件的环境种子不同，只在任务上配对。{a}。{b}。这里只记录，不比较：差别是否超出波动，留给第 16 章。",
    describe: "随书模拟数据。{sys} 在 {n} 个任务上，两种条件各取前 3 次试验。{a}。{b}。",
  },
  en: {
    trial: "trial {k}",
    head: "{sys}: a column per task ({n} tasks), a row per trial",
    okL: "succeeded", failL: "failed", infraL: "recorded under infra_error",
    line: "{c}: {ok}/{n} succeeded; {infra} recorded under infra_error{by}",
    read: "Simulated companion data, first 3 trials of each; the environment seeds differ between the conditions, so they pair by task only. {a}. {b}. Recorded, not compared: whether the difference exceeds noise is left to chapter 16.",
    describe: "Simulated data. {sys} on {n} tasks, first 3 trials under each condition. {a}. {b}.",
  },
};

const params = {
  pick: {
    kind: "choice", label: { en: "System", zh: "被测系统" }, default: "M2-H2", control: "buttons",
    options: [
      { value: "M2-H2", label: { en: "Coding M2-H2: resources", zh: "编码 M2-H2：资源配置" } },
      { value: "P1", label: { en: "Robot P1: physics", zh: "机器人 P1：物理参数" } },
    ],
  },
} as const;

type P = { pick: string };
const chosen = (p: P): Pick => (PICKS.includes(p.pick as Pick) ? (p.pick as Pick) : "M2-H2");

function lines(st: State<P>, lang: Lang) {
  const L = labels[lang], Wd = words[lang], pick = chosen(st.p), gr = grid(pick);
  const cn = Wd.cond[pick.startsWith("M") ? "coding" : "robot"];
  const sep = lang === "zh" ? "、" : ", ";
  const one = (c: string, cells: Cell[][]) => {
    const t = tally(cells);
    const by = Object.keys(t.by).length ? (lang === "zh" ? "（" : " (") + Object.entries(t.by).map(([k, v]) => `${Wd.names[k]} ${v}`).join(sep) + (lang === "zh" ? "）" : ")") : "";
    return tpl(L.line, { c, ok: t.ok, n: t.n, infra: t.infra, by });
  };
  return { gr, cn, a: one(cn[0], gr.a), b: one(cn[1], gr.b), sys: pick };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, narrow = W < 520;
  const { gr, cn, a, b, sys } = lines(st, lang);
  const out: string[] = [];
  const headLines = wrapText(tpl(L.head, { sys, n: gr.tasks.length }), W - 16, TYPE.body);
  headLines.forEach((ln, i) => out.push(text(8, 16 + i * 16, ln, { "font-size": TYPE.body, class: "fig-t-strong" })));
  let y = 16 + (headLines.length - 1) * 16 + 14;
  // Wide layout: row labels on the left, the gutter as wide as the longest one.
  const firstRow = (t: string) => `${t} · ${tpl(L.trial, { k: 1 })}`;
  const gutter = narrow ? 8 : Math.ceil(Math.max(...cn.map((t) => labelWidth(firstRow(t), 6.3, TYPE.small)))) + 18;
  const avail = W - gutter - 10;
  const gap = 2;
  const cell = Math.max(6, Math.min(16, (avail - (gr.tasks.length - 1) * gap) / gr.tasks.length));
  const step = cell + gap;
  const block = (title: string, cells: Cell[][]) => {
    if (narrow) { out.push(text(gutter, y + 10, title, { "font-size": TYPE.small, class: "fig-t-strong" })); y += 16; }
    cells.forEach((row, k) => {
      const ty = y + k * step;
      if (!narrow) out.push(text(gutter - 10, ty + cell - 2, k === 0 ? firstRow(title) : tpl(L.trial, { k: k + 1 }), { "font-size": TYPE.small, "text-anchor": "end", class: k === 0 ? "fig-t-strong" : "fig-t-muted" }));
      row.forEach((c, j) => {
        const x = gutter + j * step;
        if (c.success === 1) out.push(el("rect", { x, y: ty, width: cell, height: cell, rx: 2, fill: R.sut }));
        else {
          out.push(el("rect", { x: x + 0.6, y: ty + 0.6, width: cell - 1.2, height: cell - 1.2, rx: 2, fill: "none", stroke: c.infra ? R.warn : C.ink3, "stroke-width": c.infra ? 1.4 : 1 }));
          if (c.infra) out.push(el("line", { x1: x + 2, y1: ty + cell - 2, x2: x + cell - 2, y2: ty + 2, stroke: R.warn, "stroke-width": 1.6, "stroke-linecap": "round" }));
        }
      });
    });
    y += K * step;
  };
  block(cn[0], gr.a);
  y += 12;
  block(cn[1], gr.b);
  // Task names under the grid, every fifth, so they stay legible at phone width.
  gr.tasks.forEach((t, j) => {
    if (j % 5 !== 0) return;
    out.push(text(gutter + j * step, y + 12, t, { "font-size": TYPE.small, class: "fig-t-muted" }));
  });
  y += 26;
  // Key.
  const kx = 8;
  out.push(el("rect", { x: kx, y: y, width: 10, height: 10, rx: 2, fill: R.sut }));
  out.push(text(kx + 15, y + 9, L.okL, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const k2 = kx + 15 + labelWidth(L.okL, 5.8, 11) + 16;
  out.push(el("rect", { x: k2 + 0.6, y: y + 0.6, width: 9, height: 9, rx: 2, fill: "none", stroke: C.ink3 }));
  out.push(text(k2 + 15, y + 9, L.failL, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const k3 = k2 + 15 + labelWidth(L.failL, 5.8, 11) + 16;
  out.push(el("rect", { x: k3 + 0.6, y: y + 0.6, width: 9, height: 9, rx: 2, fill: "none", stroke: R.warn, "stroke-width": 1.4 }));
  out.push(el("line", { x1: k3 + 2, y1: y + 8, x2: k3 + 8, y2: y + 2, stroke: R.warn, "stroke-width": 1.6 }));
  out.push(text(k3 + 15, y + 9, L.infraL, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const ro = readout(tpl(L.read, { a, b }), W, y + 32);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const { gr, a, b, sys } = lines(st, lang);
  return tpl(labels[lang].describe, { sys, n: gr.tasks.length, a, b });
}

export default defineFigure({
  name: "c07-factor",
  title: { en: "One environment condition changed, raw results", zh: "改变一个环境条件的原始结果" },
  labels,
  params,
  snapshots: {
    p1: (p) => ({ ...p, pick: "P1" }),
  },
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
