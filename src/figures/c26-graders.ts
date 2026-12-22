// Grading a web task by the text on the final page versus by the state in the backend:
// a constructed set of 60 tasks, one trial each, not data from any benchmark. The reader
// sets three counts out of the 60: the tasks the agent really completed (the order is in
// the database), the tasks it did not complete although the page shows a success
// message (a confirmation page, a "saved" banner, text the agent typed into a field),
// and the tasks it completed although the final page shows different text (it navigated
// away, the site words the confirmation another way, the result sits on another page).
// The second count is bounded by the failures and the third by the successes; a value
// past that bound is counted at the bound, and the readout says so. The backend grader counts the completed
// tasks; the text grader counts the completed tasks whose page shows the text, plus the
// failed tasks whose page shows it. Both rates get a 95% interval over the 60 tasks by
// the book's rule (Wilson; exact when the successes or failures are 0 to 2), the
// sampling error of a set of this size; the dashed line is the rate the
// backend records, the truth on these tasks. Both graders are drawn in the grader color,
// the page-text one as a ring. The grid shows each task: filled when the
// backend records it as completed, ringed where the text grader's verdict differs. When
// the two kinds of error are about equal the text grader's rate looks right while many
// of its verdicts are wrong.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { fixed, pct, tpl } from "bookkit/figures/lib/format.ts";
import { measure } from "./lib/cards.ts";
import { forest, matrix, type IntervalRow } from "./lib/charts.ts";
import { ruleInterval } from "./lib/intervals.ts";
import { R } from "./lib/roles.ts";

const N = 60;

type P = { done: number; fakeOk: number; hiddenOk: number };

export function model(p: P) {
  const done = Math.max(0, Math.min(N, Math.round(p.done)));
  const fakeOk = Math.max(0, Math.min(N - done, Math.round(p.fakeOk)));
  const hiddenOk = Math.max(0, Math.min(done, Math.round(p.hiddenOk)));
  const textPass = done - hiddenOk + fakeOk;
  const [blo, bhi] = ruleInterval(done, N);
  const [tlo, thi] = ruleInterval(textPass, N);
  return { done, fakeOk, hiddenOk, textPass, wrong: fakeOk + hiddenOk, blo, bhi, tlo, thi };
}

const labels = {
  zh: {
    grid: "60 个任务，每格一个（为说明而设）",
    filled: "后端记录为完成", hollow: "后端没有完成", ring: "页面文字评分器判错",
    backend: "按后端状态评分", text: "按页面文字评分",
    x: "成功率（点为测得的值，线为 60 个任务的 95% 区间）",
    truth: "后端记录的成功率 {t}",
    read: "按页面文字评分得 {tr}（{tk}/60），按后端状态评分得 {br}（{bk}/60），总数相差 {gap} 个百分点；逐个任务看，页面文字评分器判错了 {w} 个（{wp}），其中 {a} 个把没有完成的判为成功，{b} 个把完成了的判为失败。",
    cancel: "两类错误大体相互抵消，总的成功率看不出问题，判错的任务却不少：拿它挑出失败的任务来读轨迹，或者比较两个错法不同的系统，结论都会错。",
    clean: "两个评分器逐个任务都一致。",
    clamped: "滑块超出了可能的范围，{what}，按 {v} 个计。",
    clampA: "没有完成的任务只有 {n} 个", clampB: "完成的任务只有 {n} 个",
    describe: "构造的 60 个网页任务，每个运行一次：后端记录为完成的 {bk} 个；没有完成但最后页面显示成功文字的 {a} 个；完成了但最后页面的文字不同的 {b} 个。按后端状态评分的成功率是 {br}，95% 区间 {blo} 到 {bhi}；按页面文字评分是 {tr}，95% 区间 {tlo} 到 {thi}；页面文字评分器逐个任务判错 {w} 个。",
  },
  en: {
    grid: "60 tasks, one cell each (set for illustration)",
    filled: "completed in the backend", hollow: "not completed", ring: "page-text grader is wrong",
    backend: "Graded by backend state", text: "Graded by page text",
    x: "Success rate (dot: measured; line: 95% interval over 60 tasks)",
    truth: "success rate the backend records: {t}",
    read: "Grading by page text gives {tr} ({tk}/60) and grading by backend state gives {br} ({bk}/60), {gap} percentage points apart; task by task, the page-text grader is wrong on {w} ({wp}): it passes {a} that were not completed and fails {b} that were.",
    cancel: "The two kinds of error roughly cancel, so the overall success rate shows no problem although many tasks are misjudged. Whoever uses this grader to pick the failed tasks whose transcripts to read, or to compare two systems on which it errs in different ways, reaches wrong conclusions.",
    clean: "The two graders agree on every task.",
    clamped: "A slider is beyond the possible range: {what}, so {v} are counted. ",
    clampA: "only {n} tasks were not completed", clampB: "only {n} tasks were completed",
    describe: "A constructed set of 60 web tasks, one trial each: {bk} completed in the backend; {a} not completed although the last page shows a success message; {b} completed although the last page shows different text. Graded by backend state the success rate is {br}, 95% interval {blo} to {bhi}; graded by page text it is {tr}, 95% interval {tlo} to {thi}; the page-text grader is wrong on {w} tasks.",
  },
};

const params = {
  done: { kind: "range", label: { en: "Tasks completed in the backend", zh: "后端记录为完成的任务" }, min: 0, max: 60, default: 30, step: 1 },
  fakeOk: { kind: "range", label: { en: "Not completed, page shows success", zh: "没有完成，页面显示成功" }, min: 0, max: 30, default: 8, step: 1 },
  hiddenOk: { kind: "range", label: { en: "Completed, page text differs", zh: "完成了，页面文字不同" }, min: 0, max: 30, default: 6, step: 1 },
} as const;

function vars(p: P, _lang: Lang) {
  const o = model(p);
  const gap = Math.abs(o.textPass - o.done) / N * 100;
  return {
    tr: pct(o.textPass / N, 1), tk: o.textPass, br: pct(o.done / N, 1), bk: o.done,
    gap: fixed(gap, 1), w: o.wrong, wp: pct(o.wrong / N, 1), a: o.fakeOk, b: o.hiddenOk,
    blo: pct(o.blo, 1), bhi: pct(o.bhi, 1), tlo: pct(o.tlo, 1), thi: pct(o.thi, 1),
    t: pct(o.done / N, 1),
  };
}

function readText(p: P, lang: Lang): string {
  const L = labels[lang], o = model(p), v = vars(p, lang);
  const sep = lang === "zh" ? "" : " ";
  // A slider past what the first one allows is said first, so the readout ends on the
  // finding rather than on the note.
  let s = "";
  if (Math.round(p.fakeOk) > o.fakeOk) s += tpl(L.clamped, { what: tpl(L.clampA, { n: N - o.done }), v: o.fakeOk });
  else if (Math.round(p.hiddenOk) > o.hiddenOk) s += tpl(L.clamped, { what: tpl(L.clampB, { n: o.done }), v: o.hiddenOk });
  s += tpl(L.read, v);
  if (o.wrong === 0) s += sep + L.clean;
  else if (o.wrong >= 6 && Math.abs(o.textPass - o.done) <= Math.max(2, o.wrong / 4)) s += sep + L.cancel;
  return s;
}

// The grid's legend uses the grid's own marks: a filled cell, an empty cell, a ringed cell.
function cellLegend(x: number, y: number, w: number, items: Array<{ kind: "filled" | "hollow" | "ring"; label: string }>): { svg: string; height: number } {
  const parts: string[] = [];
  const s = 11, rowH = 18;
  let cx = x, cy = y;
  for (const it of items) {
    const tw = s + 8 + measure(it.label, TYPE.small) + 18;
    if (cx + tw > x + w && cx > x) { cx = x; cy += rowH; }
    const top = cy - 8;
    if (it.kind === "filled") parts.push(el("rect", { x: cx, y: top, width: s, height: s, rx: 2, fill: R.sut }));
    else parts.push(el("rect", { x: cx + 0.6, y: top + 0.6, width: s - 1.2, height: s - 1.2, rx: 2, fill: "none", stroke: C.ink3, "stroke-width": 1 }));
    if (it.kind === "ring") parts.push(el("rect", { x: cx - 2, y: top - 2, width: s + 4, height: s + 4, rx: 3, fill: "none", stroke: R.mark, "stroke-width": 1.6 }));
    parts.push(text(cx + s + 8, cy + 2, it.label, { "font-size": TYPE.small, class: "fig-t-muted" }));
    cx += tw;
  }
  return { svg: g({}, ...parts), height: cy - y + rowH };
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], W = st.w, o = model(st.p);
  const out: string[] = [];
  const narrow = W < 480;
  const short = narrow && lang === "en"; // two English labels are wider than a phone
  // The grid: completed tasks first (those whose page text agrees, then those whose text
  // differs), then the failed tasks (those whose page shows success, then the rest).
  const cols = narrow ? 15 : 30;
  const rowsN = N / cols;
  out.push(text(8, 14, L.grid, { "font-size": TYPE.small, class: "fig-t-muted" }));
  const cellMax = narrow ? 20 : 22;
  const gridW = Math.min(W - 16, cols * (cellMax + 3));
  const kind = (i: number) => (i < o.done - o.hiddenOk ? 0 : i < o.done ? 1 : i < o.done + o.fakeOk ? 2 : 3);
  const m = matrix({
    x: 8, y: 24, w: gridW, rows: rowsN, cols, cell: cellMax, gap: 3,
    value: (r, c) => (kind(r * cols + c) <= 1 ? 1 : 0),
    mark: (r, c) => { const k = kind(r * cols + c); return k === 1 || k === 2; },
  });
  out.push(m.svg);
  const lg = cellLegend(8, 24 + m.height + 20, W - 16, [
    { kind: "filled", label: L.filled },
    { kind: "hollow", label: L.hollow },
    { kind: "ring", label: L.ring },
  ]);
  out.push(lg.svg);

  const top = 24 + m.height + 20 + lg.height + 22;
  const items: IntervalRow[] = [
    // Both rows are graders, so both take the grader color; the page-text grader is the
    // second kind of the same mark, a ring.
    { label: L.backend, est: o.done / N, lo: o.blo, hi: o.bhi, color: R.grader, note: `${o.done}/60` },
    { label: L.text, est: o.textPass / N, lo: o.tlo, hi: o.thi, color: R.grader, note: `${o.textPass}/60`, strong: true, hollow: true },
  ];
  const f = forest(items, { w: W, top, domain: [0, 1], xTitle: short ? "Success rate (line: 95% interval, 60 tasks)" : L.x, format: (v) => pct(v), gutter: lang === "zh" ? 120 : 160, noteGutter: 54, ref: { at: o.done / N } });
  out.push(f.svg);
  const truthLabel = tpl(short ? "backend records {t}" : L.truth, { t: pct(o.done / N, 1) });
  const left = narrow ? 14 : (lang === "zh" ? 120 : 160), right = W - (narrow ? 18 : 54);
  const px = left + (o.done / N) * (right - left);
  const tw = measure(truthLabel, TYPE.small);
  const anchorEnd = px + 4 + tw > W - 4;
  out.push(text(anchorEnd ? px - 4 : px + 4, top - 6, truthLabel, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": anchorEnd ? "end" : "start" }));
  const ro = readout(readText(st.p, lang), W, f.end + 8);
  out.push(ro.svg);
  return svg(W, Math.ceil(ro.end + 6), describe(st, lang), g({}, ...out));
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c26-graders",
  title: { en: "Grading by page text and by backend state", zh: "按页面文字评分与按后端状态评分" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    cancel: (p) => ({ ...p, done: 30, fakeOk: 9, hiddenOk: 9 }),
    inflate: (p) => ({ ...p, done: 24, fakeOk: 15, hiddenOk: 1 }),
    clean: (p) => ({ ...p, fakeOk: 0, hiddenOk: 0 }),
  },
});
