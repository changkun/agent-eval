// The unit of analysis, drawn as the structure of the data. Three cases, picked by the
// reader. Tasks and trials: trials sit under their task, each task's trials are first
// combined into the task's rate, and the interval is taken over tasks; the bootstrap
// resamples tasks, carrying each task's trials along. People, tasks and trials, nested:
// every person does tasks of their own, so the person is the unit that is resampled.
// People and tasks crossed, the shape of chapter 8's check with real users (there each
// person does four tasks; here, smaller, each person does three and each task is done by
// two people): people and tasks are resampled
// independently, and a conversation then counts as often as its person times its task
// was drawn; one such draw is shown, and a button draws another. Constructed example.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { wrapNum } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";
import { rng } from "./lib/sim.ts";

const labels = {
  zh: {
    lvTop: "汇总", lvPerson: "人", lvTask: "任务", lvTrial: "试验",
    topTasks: "成功率 = 各任务成功率的平均", topTasks2: "区间以任务为单位，样本量是任务数",
    topPeople: "成功率 = 各人成功率的平均", topPeople2: "区间以人为单位，样本量是人数",
    task: "任务 {i}", person: "第 {i} 人",
    resampleTask: "自助法在这一层重抽：有放回地抽任务，一个任务的几次试验整组带走",
    trialNote: "同一任务的几次试验彼此相关，只用来合成这个任务的成功率",
    resamplePerson: "自助法在这一层重抽：有放回地抽人，一个人的全部任务和试验整组带走",
    nestedNote: "每个人做的是自己的任务，任务嵌套在人之中，不再单独重抽",
    gridTitle: "行是人，列是任务；实心格成功，空心格失败，空白是没有做",
    times: "×{k}",
    crossNote: "人和任务各自有放回地抽一遍。格中的数是这段对话这一次计入的次数：它的人被抽中的次数乘以它的任务被抽中的次数。",
    crossNote2: "这样抽出的区间略偏宽，没有一种自助法对交叉的数据是精确的（Owen 2007）。",
    ok: "成功", fail: "失败",
    describeTasks: "分析单位示意（构造的例子）：每个任务的几次试验先合成这个任务的成功率，再在任务之间求平均和区间；自助法有放回地抽任务，一个任务的试验整组带走。",
    describeNested: "分析单位示意（构造的例子）：每个人做自己的任务，任务嵌套在人之中；先按人合成，区间以人为单位，自助法有放回地抽人，一个人的全部任务和试验整组带走。",
    describeCrossed: "分析单位示意（构造的例子）：4 个人与 6 个任务交叉，每人做 3 个任务，每个任务有 2 个人做。人和任务各自有放回地抽一遍，一段对话计入的次数是它的人与它的任务各被抽中次数的乘积。这一次抽到的人：{rows}；任务：{cols}。",
  },
  en: {
    lvTop: "Summary", lvPerson: "People", lvTask: "Tasks", lvTrial: "Trials",
    topTasks: "Success rate = mean of the task rates", topTasks2: "Interval over tasks; the sample size is the number of tasks",
    topPeople: "Success rate = mean of the people's rates", topPeople2: "Interval over people; the sample size is the number of people",
    task: "Task {i}", person: "Person {i}",
    resampleTask: "The bootstrap resamples here: tasks drawn with replacement, each with all its trials",
    trialNote: "Trials of one task are correlated; they only make up that task's rate",
    resamplePerson: "The bootstrap resamples here: people drawn with replacement, each with all their tasks and trials",
    nestedNote: "Each person does tasks of their own; tasks are nested in people and not resampled on their own",
    gridTitle: "Rows are people, columns are tasks; filled succeeded, hollow failed, blank not done",
    times: "×{k}",
    crossNote: "People and tasks are each drawn with replacement. The number in a cell is how many times that conversation counts in this draw: its person's count times its task's count.",
    crossNote2: "Intervals from such draws are slightly too wide; no bootstrap is exact for crossed data (Owen 2007).",
    ok: "success", fail: "failure",
    describeTasks: "The unit of analysis (constructed example): each task's trials are first combined into the task's rate, then the mean and interval are taken over tasks; the bootstrap draws tasks with replacement, each with all its trials.",
    describeNested: "The unit of analysis (constructed example): each person does tasks of their own, nested in the person; results are combined by person, the interval is over people, and the bootstrap draws people with all their tasks and trials.",
    describeCrossed: "The unit of analysis (constructed example): 4 people crossed with 6 tasks, each person doing 3 tasks and each task done by 2 people. People and tasks are each drawn with replacement; a conversation counts as many times as the product of its person's and its task's draws. This draw, people: {rows}; tasks: {cols}.",
  },
};

const params = {
  mode: {
    kind: "choice", label: { en: "Data", zh: "数据的结构" }, default: "tasks", control: "buttons",
    options: [
      { value: "tasks", label: { en: "Tasks and trials", zh: "任务与试验" } },
      { value: "nested", label: { en: "People, nested", zh: "人、任务与试验（嵌套）" } },
      { value: "crossed", label: { en: "People × tasks", zh: "人与任务交叉" } },
    ],
  },
  draw: { kind: "range", label: { en: "Draw", zh: "第几次抽" }, min: 0, max: 999, default: 0, step: 1, control: false },
} as const;

type P = { mode: "tasks" | "nested" | "crossed"; draw: number };

// Constructed outcomes: 1 success, 0 failure.
const TASK_TRIALS = [[1, 1, 0], [0, 0, 0], [1, 0, 1], [1, 1, 1], [0, 1, 0]];
const NESTED = [[[1, 0], [1, 1]], [[0, 0], [1, 0]], [[1, 1], [0, 1]]];
// Person (row) by task (column); null where the person did not do the task.
const GRID: Array<Array<number | null>> = [
  [1, 0, null, 1, null, null],
  [null, 1, 1, null, 0, null],
  [0, null, 1, null, null, 1],
  [null, null, null, 1, 1, 0],
];

function counts(n: number, r: () => number): number[] {
  const c = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) c[Math.floor(r() * n)]++;
  return c;
}

function draw(p: P) {
  const r = rng(31337 + p.draw * 97);
  return { rows: counts(GRID.length, r), cols: counts(GRID[0].length, r) };
}

function box(x: number, y: number, w: number, h: number, lines: string[], o: { stroke?: string; fill?: string; sw?: number; bold?: boolean } = {}): string {
  const parts = [el("rect", { x, y, width: w, height: h, rx: 5, fill: o.fill ?? C.paper, stroke: o.stroke ?? C.ink3, "stroke-width": o.sw ?? 1.2 })];
  const lh = 15, y0 = y + h / 2 - ((lines.length - 1) * lh) / 2 + 4;
  lines.forEach((s, i) => parts.push(text(x + w / 2, y0 + i * lh, s, { "font-size": i === 0 && o.bold ? TYPE.label : TYPE.small, "text-anchor": "middle", class: i === 0 && o.bold ? "fig-t-strong" : "fig-t-muted" })));
  return g({}, ...parts);
}

function cell(x: number, y: number, s: number, v: number): string {
  return v ? el("rect", { x, y, width: s, height: s, rx: 2, fill: C.ink2 }) : el("rect", { x: x + 0.75, y: y + 0.75, width: s - 1.5, height: s - 1.5, rx: 2, fill: C.paper, stroke: C.ink2, "stroke-width": 1.3 });
}

function note(x: number, y: number, w: number, s: string, color: string, cls = "fig-t-muted"): { svg: string; h: number } {
  const lines = wrapNum(s, w, TYPE.small);
  return { svg: lines.map((ln, i) => text(x, y + 11 + i * 15, ln, { "font-size": TYPE.small, fill: color, class: cls })).join(""), h: lines.length * 15 };
}

function renderTasks(W: number, L: typeof labels.zh, nested: boolean): { svg: string; h: number } {
  const narrow = W < 560;
  const gut = narrow ? 0 : 56;
  const out: string[] = [];
  const x0 = gut, w = W - gut - 2;
  let y = 4;
  const level = (s: string, yy: number) => { if (!narrow) out.push(text(0, yy, s, { "font-size": TYPE.small, class: "fig-t-strong" })); };
  // Summary box.
  const topH = 46;
  out.push(box(x0, y, w, topH, nested ? [L.topPeople, L.topPeople2] : [L.topTasks, L.topTasks2], { stroke: C.ink, sw: 1.8, bold: true }));
  level(L.lvTop, y + topH / 2 + 4);
  const topBottom = y + topH;
  y += topH + 12;
  // The note on the resampled level, between the summary and that level; the
  // connectors from the summary stop short of it and go on below it.
  const noteTop = y;
  const n1 = note(x0, y, w, nested ? L.resamplePerson : L.resampleTask, R.sut, "");
  const noteBottom = y + n1.h + 3;
  y += n1.h + 16;
  const down = (cx: number, to: number) => [
    el("line", { x1: cx, x2: cx, y1: topBottom, y2: noteTop - 1, stroke: C.ink3, "stroke-width": 1 }),
    el("line", { x1: cx, x2: cx, y1: noteBottom, y2: to, stroke: C.ink3, "stroke-width": 1 }),
  ].join("");
  if (!nested) {
    const nT = narrow ? 4 : 5;
    const slotW = w / nT, bw = Math.min(110, slotW - 10), bh = 40;
    level(L.lvTask, y + bh / 2 + 4);
    const cs = 14, gap = 5;
    for (let i = 0; i < nT; i++) {
      const cx = x0 + slotW * i + slotW / 2;
      const tr = TASK_TRIALS[i];
      const k = tr.reduce((a, b) => a + b, 0);
      out.push(down(cx, y));
      out.push(box(cx - bw / 2, y, bw, bh, [tpl(L.task, { i: i + 1 }), `${k}/${tr.length}`], { stroke: R.sut, sw: 1.6 }));
      const ty = y + bh + 26;
      const tw = tr.length * cs + (tr.length - 1) * gap;
      tr.forEach((v, j) => {
        const sx = cx - tw / 2 + j * (cs + gap);
        out.push(el("line", { x1: sx + cs / 2, x2: cx, y1: ty, y2: y + bh, stroke: C.ink3, "stroke-width": 0.8 }));
        out.push(cell(sx, ty, cs, v));
      });
    }
    // The bracket that marks the resampled level.
    out.push(el("rect", { x: x0 - 4, y: y - 6, width: w + 6, height: bh + 12, rx: 7, fill: "none", stroke: R.sut, "stroke-width": 1.2, "stroke-dasharray": "5 3" }));
    out.push(n1.svg);
    const ty = y + bh + 26;
    level(L.lvTrial, ty + cs / 2 + 4);
    const n2 = note(x0, ty + cs + 8, w, L.trialNote, C.ink2);
    out.push(n2.svg);
    return { svg: g({}, ...out), h: ty + cs + 8 + n2.h + 4 };
  }
  // Nested: people, their own tasks, the trials of each task.
  const nP = NESTED.length;
  const slotW = w / nP, bw = Math.min(120, slotW - 12), bh = 36;
  level(L.lvPerson, y + bh / 2 + 4);
  const taskY = y + bh + 30, tbw = Math.min(64, slotW / 2 - 8), tbh = 26;
  const trialY = taskY + tbh + 22, cs = 13, gap = 4;
  let taskNo = 0;
  for (let i = 0; i < nP; i++) {
    const cx = x0 + slotW * i + slotW / 2;
    out.push(down(cx, y));
    out.push(box(cx - bw / 2, y, bw, bh, [tpl(L.person, { i: i + 1 })], { stroke: R.human, sw: 1.6 }));
    NESTED[i].forEach((tr, j) => {
      taskNo++;
      const tx = cx + (j === 0 ? -1 : 1) * (slotW / 4);
      out.push(el("line", { x1: tx, x2: cx, y1: taskY, y2: y + bh, stroke: C.ink3, "stroke-width": 1 }));
      out.push(box(tx - tbw / 2, taskY, tbw, tbh, [tpl(L.task, { i: taskNo })]));
      const tw = tr.length * cs + (tr.length - 1) * gap;
      tr.forEach((v, k) => {
        const sx = tx - tw / 2 + k * (cs + gap);
        out.push(el("line", { x1: sx + cs / 2, x2: tx, y1: trialY, y2: taskY + tbh, stroke: C.ink3, "stroke-width": 0.8 }));
        out.push(cell(sx, trialY, cs, v));
      });
    });
  }
  out.push(el("rect", { x: x0 - 4, y: y - 6, width: w + 6, height: trialY + cs + 6 - (y - 6), rx: 7, fill: "none", stroke: R.sut, "stroke-width": 1.2, "stroke-dasharray": "5 3" }));
  out.push(n1.svg);
  level(L.lvTask, taskY + tbh / 2 + 4);
  level(L.lvTrial, trialY + cs / 2 + 4);
  const n2 = note(x0, trialY + cs + 12, w, L.nestedNote, C.ink2);
  out.push(n2.svg);
  return { svg: g({}, ...out), h: trialY + cs + 12 + n2.h + 4 };
}

function renderCrossed(W: number, L: typeof labels.zh, p: P): { svg: string; h: number } {
  const narrow = W < 560;
  const out: string[] = [];
  const d = draw(p);
  let y = 4;
  const t = note(0, y, W - 4, L.gridTitle, C.ink2);
  out.push(t.svg);
  y += t.h + 10;
  const nR = GRID.length, nC = GRID[0].length;
  const labW = narrow ? 92 : 110;
  const cs = Math.min(42, (W - labW - 8) / nC - 6), gap = 6;
  const gx = labW, gy = y + 30;
  // Column headers with their draw counts.
  for (let c = 0; c < nC; c++) {
    const cx = gx + c * (cs + gap) + cs / 2;
    const faded = d.cols[c] === 0;
    out.push(text(cx, y + 11, tpl(L.task, { i: c + 1 }), { "font-size": TYPE.small, "text-anchor": "middle", class: faded ? "fig-t-muted" : "fig-t-strong" }));
    out.push(text(cx, y + 25, tpl(L.times, { k: d.cols[c] }), { "font-size": TYPE.small, "text-anchor": "middle", fill: faded ? C.ink3 : R.sut, class: "fig-t-num" }));
  }
  for (let r = 0; r < nR; r++) {
    const ry = gy + r * (cs + gap);
    const faded = d.rows[r] === 0;
    out.push(text(labW - 44, ry + cs / 2 + 4, tpl(L.person, { i: r + 1 }), { "font-size": TYPE.small, "text-anchor": "end", class: faded ? "fig-t-muted" : "fig-t-strong" }));
    out.push(text(labW - 12, ry + cs / 2 + 4, tpl(L.times, { k: d.rows[r] }), { "font-size": TYPE.small, "text-anchor": "end", fill: faded ? C.ink3 : R.human, class: "fig-t-num" }));
    for (let c = 0; c < nC; c++) {
      const v = GRID[r][c];
      const cx = gx + c * (cs + gap);
      if (v === null) {
        out.push(el("rect", { x: cx, y: ry, width: cs, height: cs, rx: 3, fill: "none", stroke: C.grid, "stroke-width": 1 }));
        continue;
      }
      const wgt = d.rows[r] * d.cols[c];
      out.push(g({ opacity: wgt === 0 ? 0.35 : 1 }, cell(cx, ry, cs, v)));
      out.push(text(cx + cs / 2, ry + cs / 2 + 4, String(wgt), { "font-size": TYPE.small, "text-anchor": "middle", fill: v ? C.paper : C.ink, class: "fig-t-num" }));
    }
  }
  const gridBottom = gy + nR * (cs + gap);
  // Wide: the notes stand in a column right of the grid; narrow: under it.
  const gridRight = gx + nC * (cs + gap);
  const side = !narrow && W - gridRight - 24 >= 200;
  const nx = side ? gridRight + 18 : 0, nw = side ? W - nx - 4 : W - 4;
  let ny = side ? gy : gridBottom + 6;
  const n1 = note(nx, ny, nw, L.crossNote, R.sut, "");
  out.push(n1.svg);
  ny += n1.h + 6;
  const n2 = note(nx, ny, nw, L.crossNote2, C.ink2);
  out.push(n2.svg);
  ny += n2.h + 4;
  return { svg: g({}, ...out), h: Math.max(ny, gridBottom + 4) };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as typeof labels.zh, W = st.w, p = st.p;
  const body = p.mode === "crossed" ? renderCrossed(W, L, p) : renderTasks(W, L, p.mode === "nested");
  // Key for the trial squares.
  const ky = body.h + 10;
  const kx = Math.max(64, 20 + measure(L.ok, TYPE.small) + 16);
  const key = g({},
    cell(4, ky, 11, 1), text(20, ky + 10, L.ok, { "font-size": TYPE.small, class: "fig-t-muted" }),
    cell(kx, ky, 11, 0), text(kx + 16, ky + 10, L.fail, { "font-size": TYPE.small, class: "fig-t-muted" }),
  );
  return svg(W, ky + 20, describe(st, lang), body.svg, key);
}

function describe(st: State<P>, lang: Lang): string {
  const L = labels[lang];
  const p = st.p;
  if (p.mode === "tasks") return L.describeTasks;
  if (p.mode === "nested") return L.describeNested;
  const d = draw(p);
  const list = (c: number[], name: string) => c.map((k, i) => `${tpl(name, { i: i + 1 })} ${tpl(L.times, { k })}`).join(lang === "zh" ? "、" : ", ");
  return tpl(L.describeCrossed, { rows: list(d.rows, L.person), cols: list(d.cols, L.task) });
}

export default defineFigure({
  name: "c14-unit",
  title: { en: "The unit of analysis", zh: "分析单位" },
  labels,
  params,
  actions: [
    { label: { en: "Draw again", zh: "再抽一次" }, primary: true, run: (p) => ({ ...p, draw: (p.draw + 1) % 1000 }), enabled: (p) => p.mode === "crossed" },
  ],
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    nested: (p) => ({ ...p, mode: "nested" }),
    crossed: (p) => ({ ...p, mode: "crossed" }),
  },
});
