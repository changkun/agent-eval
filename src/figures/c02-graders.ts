// Where each kind of grader spends a person's time. A code-based grader is written
// once per task and then costs almost nothing however often the evaluation runs; a
// person grading by hand reads every trial of every run; a judge model costs a rubric,
// grading points for each task and a calibration set read by a person, and after that
// tokens instead of hours. The reader sets the number of tasks, how often the
// evaluation will run, and how long a person needs to read one transcript; the figure
// shows the person-hours of each kind on a log axis, as a band from the low to the high
// unit costs with a dot at the middle, the tokens the judge model reads, and the kind
// of error each makes. The unit costs are the book's assumptions for the illustration,
// not measurements, and the hours leave out the judge's systematic error and its
// recalibration when the rubric or the judge model changes.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { log } from "bookkit/figures/lib/scale.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { measure, wrap } from "./lib/cards.ts";
import { axisGrid, textBox, type Box } from "./lib/charts.ts";
import { R } from "./lib/roles.ts";

const TRIALS = 3; // trials per task, as in the chapter's first run
// Unit costs as [low, high]; the dot sits at the middle of each.
const CHECK_H: [number, number] = [20 / 60, 40 / 60]; // hours to write one task's check script
const RUBRIC_H: [number, number] = [1, 3]; // hours to write the judge model's rubric
const POINTS_H: [number, number] = [10 / 60, 15 / 60]; // hours to write one task's grading points
const CALIB_N = 50; // trials a person labels to calibrate the judge model
const JUDGE_TOK = 20_000; // tokens the judge model reads per graded trial

const labels = {
  zh: {
    x: "所需的人工小时（对数刻度）",
    code: "基于代码", codeErr: "误判是系统性的：重跑多少次都错在同一处",
    model: "基于模型", modelErr: "误判有随机的，也有系统性的：要用人工标注校准",
    human: "人工", humanErr: "误判来自评分者之间的分歧和疲劳",
    tok: "另需 {t} token",
    hours: "{h} 小时",
    read: "{n} 个任务 × 3 次试验，这套评估运行 {r} 次，人读一条轨迹 {m} 分钟：基于代码 {a0} 到 {a1} 小时，全花在编写检查上；基于模型 {b0} 到 {b1} 小时，另需 {t} token；人工约 {c} 小时。",
    describe: "{n} 个任务、每个 3 次试验、评估运行 {r} 次、人读一条轨迹 {m} 分钟时，基于代码的评分器需 {a0} 到 {a1} 人工小时，基于模型的评分器需 {b0} 到 {b1} 人工小时并另需 {t} token，人工评分约需 {c} 小时。",
  },
  en: {
    x: "Person-hours needed (log scale)",
    code: "Code-based", codeErr: "errs systematically: the same mistake on every rerun",
    model: "Model-based", modelErr: "errs at random and systematically: calibrate against human annotation",
    human: "Human", humanErr: "errs through disagreement between raters and through fatigue",
    tok: "plus {t} tokens",
    hours: "{h} h",
    read: "{n} tasks × 3 trials, evaluation runs: {r}, {m} minutes to read a transcript: code-based {a0} to {a1} h, all spent writing checks; model-based {b0} to {b1} h plus {t} tokens; human about {c} h.",
    describe: "With {n} tasks of 3 trials each, evaluation runs: {r}, and {m} minutes to read a transcript, a code-based grader needs {a0} to {a1} person-hours, a model-based grader {b0} to {b1} person-hours and {t} tokens, and human grading about {c} hours.",
  },
};

const params = {
  runs: { kind: "range", label: { en: "Number of evaluation runs", zh: "这套评估要运行几次" }, min: 1, max: 50, default: 1, step: 1 },
  tasks: { kind: "range", label: { en: "Tasks", zh: "任务数" }, min: 10, max: 100, default: 20, step: 10 },
  minutes: { kind: "range", label: { en: "Minutes to read one transcript", zh: "人读一条轨迹的分钟数" }, min: 1, max: 30, default: 5, step: 1 },
} as const;

type P = { runs: number; tasks: number; minutes: number };

type Range = [number, number];

function costs(p: P) {
  const graded = TRIALS * p.tasks * p.runs;
  const calib = (CALIB_N * p.minutes) / 60;
  const human = (graded * p.minutes) / 60;
  return {
    code: CHECK_H.map((h) => h * p.tasks) as Range,
    model: [0, 1].map((i) => RUBRIC_H[i] + POINTS_H[i] * p.tasks + calib) as Range,
    human: [human, human] as Range,
    tokens: JUDGE_TOK * graded,
  };
}
const mid = (r: Range) => (r[0] + r[1]) / 2;

function hoursFmt(h: number): string {
  return h >= 100 ? String(Math.round(h)) : h >= 10 ? h.toFixed(0) : h.toFixed(1);
}
function tokFmt(t: number, lang: Lang): string {
  if (lang === "zh") return t >= 1e8 ? `${+(t / 1e8).toFixed(1)} 亿` : `${+(t / 1e4).toFixed(0)} 万`;
  return t >= 1e6 ? `${+(t / 1e6).toFixed(1)} million` : `${Math.round(t / 1e3)} thousand`;
}
function vars(p: P, lang: Lang) {
  const c = costs(p);
  return {
    n: p.tasks, r: p.runs, m: p.minutes,
    a0: hoursFmt(c.code[0]), a1: hoursFmt(c.code[1]), b0: hoursFmt(c.model[0]), b1: hoursFmt(c.model[1]),
    c: hoursFmt(c.human[0]), t: tokFmt(c.tokens, lang),
  };
}

const DOMAIN: [number, number] = [0.1, 10_000];
function tickFmt(v: number, lang: Lang): string {
  if (v >= 10_000) return lang === "zh" ? "1 万" : "10,000";
  if (v >= 1000) return lang === "zh" ? "1000" : "1,000";
  return String(v);
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, p = st.p;
  const narrow = W < 560;
  const c = costs(p);
  const rowsData = [
    { name: L.code, err: L.codeErr, h: c.code, color: R.grader, note: "" },
    { name: L.model, err: L.modelErr, h: c.model, color: R.grader, note: tpl(L.tok, { t: tokFmt(c.tokens, lang) }) },
    { name: L.human, err: L.humanErr, h: c.human, color: R.human, note: "" },
  ];
  const gutter = narrow ? 0 : Math.min(230, Math.round(W * 0.32));
  const left = narrow ? 10 : gutter + 14, right = W - 16;
  const x = log(DOMAIN, [left, right]);
  const out: string[] = [];
  const top = 6;
  // Row layout: wide, the name and the kind of error stacked in the left gutter;
  // narrow, both on lines above the marks.
  let y = top;
  const rowsOut: string[] = [];
  const ys: number[] = [];
  // The boxes of the names above the marks (narrow) and of the value labels, which the
  // gridlines stop short of.
  const boxes: Box[] = [];
  for (const r of rowsData) {
    if (narrow) {
      rowsOut.push(text(0, y + 12, r.name, { "font-size": TYPE.body, class: "fig-t-strong" }));
      boxes.push(textBox(0, y + 12, r.name, TYPE.body));
      const errLines = wrap(r.err, W - 4, TYPE.small);
      errLines.forEach((ln, i) => rowsOut.push(text(0, y + 28 + i * 14, ln, { "font-size": TYPE.small, class: "fig-t-muted" })));
      errLines.forEach((ln, i) => boxes.push(textBox(0, y + 28 + i * 14, ln)));
      const cy = y + 28 + errLines.length * 14 + 6;
      ys.push(cy);
      y = cy + 22;
    } else {
      const errLines = wrap(r.err, gutter - 4, TYPE.small);
      const h = Math.max(46, 20 + errLines.length * 14 + 8);
      const cy = y + 16;
      rowsOut.push(text(gutter, cy + 4, r.name, { "font-size": TYPE.body, class: "fig-t-strong", "text-anchor": "end" }));
      errLines.forEach((ln, i) => rowsOut.push(text(gutter, cy + 20 + i * 14, ln, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "end" })));
      ys.push(cy);
      y += h;
    }
  }
  const axisY = y + 2;
  const clamp = (h: number) => Math.max(DOMAIN[0], Math.min(DOMAIN[1], h));
  // The value and, for the judge model, its tokens, above the line: starting at the
  // dot when it fits there, ending at the dot when it fits that way, otherwise set
  // against the figure's right edge.
  const values = rowsData.map((r, i) => {
    const [lo, hi] = [x(clamp(r.h[0])), x(clamp(r.h[1]))];
    const hours = r.h[0] === r.h[1] ? hoursFmt(r.h[0]) : `${hoursFmt(r.h[0])}–${hoursFmt(r.h[1])}`;
    const label = tpl(L.hours, { h: hours }) + (r.note ? (lang === "zh" ? "，" : ", ") + r.note : "");
    const lw = measure(label, TYPE.small) + 4;
    const [lx, anchor] = hi + 6 + lw <= W ? [hi + 6, "start" as const] : lo - 6 - lw >= 0 ? [lo - 6, "end" as const] : [W, "end" as const];
    boxes.push(textBox(lx, ys[i] - 9, label, TYPE.small, anchor));
    return { lo, hi, label, lx, anchor };
  });
  out.push(...axisGrid(x, "bottom", [top, axisY], {}, boxes));
  out.push(axis({ scale: x, orient: "bottom", at: axisY, span: [top, axisY], grid: false, title: L.x, format: (v) => tickFmt(v, lang) }));
  out.push(...rowsOut);
  rowsData.forEach((r, i) => {
    const cy = ys[i];
    const { lo, hi, label, lx, anchor } = values[i];
    const px = x(clamp(mid(r.h)));
    out.push(el("line", { x1: left, x2: lo, y1: cy, y2: cy, stroke: r.color, "stroke-width": 3, "stroke-linecap": "round", opacity: 0.55 }));
    // The band from the low to the high unit costs; a single cost has no band.
    if (hi - lo > 1) out.push(el("rect", { x: lo, y: cy - 7, width: hi - lo, height: 14, rx: 7, fill: r.color, opacity: 0.35 }));
    out.push(el("circle", { cx: px, cy, r: 5.5, fill: r.color, stroke: C.paper, "stroke-width": 1.5 }));
    out.push(text(lx, cy - 9, label, { "font-size": TYPE.small, "text-anchor": anchor, class: "fig-t-num fig-t-halo" }));
  });
  const ro = readout(tpl(L.read, vars(p, lang)), W, axisY + 56);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c02-graders",
  title: { en: "What each kind of grader costs in people's time", zh: "三类评分器花在人身上的时间" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
