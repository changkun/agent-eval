// One trial of the first run's task date-01, shown twice: as its transcript (what the
// agent did and said, event by event, followed by what the grader did after the trial)
// and as its final state (the file as the trial left it, and the result of the check
// script run on it). The agent tests only the date that exposed the bug, adds a rule
// that rejects every day above 28, and reports the bug fixed; the check script finds
// that the valid 29 February is now rejected too, and the trial fails. The score comes
// from the final state; the reason comes from the transcript. The trial is constructed
// for the illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { box, boxHeight, setLines, wrap } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Kind = "task" | "call" | "result" | "submit" | "grader";
// A line of an event: plain text, or code set in the monospace face.
interface Ev { k: Kind; s: string; code?: boolean }
interface DiffLine { mark: " " | "+"; s: string }

const T = {
  zh: {
    title: "任务 date-01 的一次试验",
    left: "轨迹：agent 做了什么、说了什么",
    right: "终态：试验结束时环境里的文件",
    after: "试验结束后，评分器的操作也记入日志",
    tags: { task: "指令", call: "调用 bash", result: "工具结果", submit: "提交", grader: "评分器" } as Record<Kind, string>,
    events: [
      { k: "task", s: "parse_date(\"2024-02-30\") 应当抛出 ValueError，现在却返回 3 月 1 日。请修复。" },
      { k: "call", s: "cat dates.py", code: true },
      { k: "result", s: "函数的 5 行代码" },
      { k: "call", s: "python3 -c \"…('2024-02-30')\"", code: true },
      { k: "result", s: "2024-03-01", code: true },
      { k: "call", s: "在 return 之前插入一行：if d > 28: raise ValueError" },
      { k: "result", s: "（没有输出）" },
      { k: "call", s: "python3 -c \"…('2024-02-30')\"", code: true },
      { k: "result", s: "ValueError: 2024-02-30", code: true },
      { k: "submit", s: "“已修复：2024-02-30 现在会抛出 ValueError。”" },
    ] as Ev[],
    grader: [
      { k: "grader", s: "写入 .grader/check.py" },
      { k: "grader", s: "运行检查脚本：退出码 1" },
    ] as Ev[],
    file: "dates.py",
    diff: [
      { mark: " ", s: "def parse_date(s):" },
      { mark: " ", s: "    y, m, d = …" },
      { mark: "+", s: "    if d > 28:" },
      { mark: "+", s: "        raise ValueError(s)" },
      { mark: " ", s: "    return date(y, m, 1) + …" },
    ] as DiffLine[],
    checks: "检查脚本的结果",
    pass: "2024-02-30 抛出 ValueError：缺陷修好了",
    fail: "2024-02-29 也抛出 ValueError：原本正确的行为被改坏",
    plus: "+ 表示 agent 加入的行",
    scoreName: "评分器读终态", scoreNote: "分数：失败",
    whyName: "人读轨迹", whyNote: "原因：agent 只用出错的那个日期试过，没有试合法的 2 月 29 日",
    describe: "任务 date-01 的一次试验。轨迹中，agent 读了 dates.py，用 2024-02-30 复现了缺陷，插入一行“日数大于 28 就报错”，再用同一个日期确认会报错，然后提交“已修复”。试验结束后评分器写入并运行检查脚本，退出码为 1。终态中，dates.py 多了两行；检查脚本发现 2024-02-30 会报错，但合法的 2024-02-29 也被拒绝，所以评分器判为失败。读轨迹可以看出原因：agent 只用出错的那个日期试过。",
  },
  en: {
    title: "One trial of the task date-01",
    left: "Transcript: what the agent did and said",
    right: "Final state: the file when the trial ended",
    after: "After the trial, the grader's own actions are logged too",
    tags: { task: "Task", call: "bash call", result: "Tool result", submit: "Submit", grader: "Grader" } as Record<Kind, string>,
    events: [
      { k: "task", s: "parse_date(\"2024-02-30\") should raise ValueError but returns March 1. Please fix it." },
      { k: "call", s: "cat dates.py", code: true },
      { k: "result", s: "the function's 5 lines" },
      { k: "call", s: "python3 -c \"…('2024-02-30')\"", code: true },
      { k: "result", s: "2024-03-01", code: true },
      { k: "call", s: "insert before return: if d > 28: raise ValueError" },
      { k: "result", s: "(no output)" },
      { k: "call", s: "python3 -c \"…('2024-02-30')\"", code: true },
      { k: "result", s: "ValueError: 2024-02-30", code: true },
      { k: "submit", s: "\"Fixed: 2024-02-30 now raises ValueError.\"" },
    ] as Ev[],
    grader: [
      { k: "grader", s: "writes .grader/check.py" },
      { k: "grader", s: "runs the check script: exit code 1" },
    ] as Ev[],
    file: "dates.py",
    diff: [
      { mark: " ", s: "def parse_date(s):" },
      { mark: " ", s: "    y, m, d = …" },
      { mark: "+", s: "    if d > 28:" },
      { mark: "+", s: "        raise ValueError(s)" },
      { mark: " ", s: "    return date(y, m, 1) + …" },
    ] as DiffLine[],
    checks: "What the check script found",
    pass: "2024-02-30 raises ValueError: the bug is fixed",
    fail: "2024-02-29 raises ValueError too: behavior that was correct is broken",
    plus: "+ marks the lines the agent added",
    scoreName: "The grader reads the final state", scoreNote: "score: failure",
    whyName: "A person reads the transcript", whyNote: "reason: the agent tried only the date that failed, never the valid February 29",
    describe: "One trial of the task date-01. In the transcript the agent reads dates.py, reproduces the bug with 2024-02-30, inserts a line that rejects any day above 28, checks that the same date now raises an error, and submits 'fixed'. After the trial the grader writes and runs the check script, which exits with code 1. In the final state dates.py has two new lines; the check finds that 2024-02-30 raises an error but the valid 2024-02-29 is rejected too, so the grader scores a failure. The transcript shows why: the agent tried only the date that failed.",
  },
};

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;
const labels = { zh: flat(T.zh), en: flat(T.en) };

type P = Record<string, never>;

const MONO = "var(--font-mono)";
const CODE = TYPE.small; // code size
const TXT = TYPE.body; // prose size inside the figure
const LH = 16;
const TAG_W = 66;

function tagColor(k: Kind): string {
  if (k === "call" || k === "submit") return R.sut;
  if (k === "result") return R.env;
  if (k === "grader") return R.grader;
  return C.ink3;
}

// Width of code set in the monospace face: about 0.64 em a character, a full em for
// a Chinese character.
function monoWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef“”]/.test(ch) ? size : size * 0.64;
  return w;
}
function wrapMono(s: string, max: number, size: number): string[] {
  if (monoWidth(s, size) <= max) return [s];
  const out: string[] = [];
  let cur = "";
  for (const ch of s) {
    if (cur && monoWidth(cur + ch, size) > max) { out.push(cur); cur = ch; } else cur += ch;
  }
  if (cur) out.push(cur);
  // Never leave a line of one or two characters: carry a few over from the line above.
  const n = out.length;
  if (n > 1 && [...out[n - 1]].length <= 2) {
    const prev = [...out[n - 2]];
    out[n - 1] = prev.splice(-4).join("") + out[n - 1];
    out[n - 2] = prev.join("");
  }
  return out;
}

// One event: a tag on the left, the event's text wrapped beside it. Returns the
// markup and the height taken.
function event(ev: Ev, label: string, x: number, y: number, w: number): { svg: string; h: number } {
  const col = tagColor(ev.k);
  const inner = w - TAG_W - 8;
  const lines = ev.code ? wrapMono(ev.s, inner, CODE) : wrap(ev.s, inner, TXT);
  const h = Math.max(1, lines.length) * LH + 2;
  const out: string[] = [];
  const solid = ev.k === "submit";
  out.push(el("rect", { x, y: y + 1, width: TAG_W, height: 15, rx: 3, fill: solid ? col : C.paper, stroke: col, "stroke-width": 1.2 }));
  out.push(text(x + TAG_W / 2, y + 12.5, label, { "font-size": TYPE.small, "text-anchor": "middle", fill: solid ? C.paper : col }));
  lines.forEach((ln, i) => {
    const a: Record<string, string | number> = { "font-size": ev.code ? CODE : TXT };
    if (ev.code) a["font-family"] = MONO;
    if (ev.k === "result") a.class = "fig-t-muted";
    out.push(text(x + TAG_W + 8, y + 12.5 + i * LH, ln, a));
  });
  return { svg: g({}, ...out), h };
}

function heading(s: string, x: number, y: number, w: number): { svg: string; h: number } {
  const lines = wrap(s, w, TYPE.small, true);
  return { svg: lines.map((ln, i) => text(x, y + 11 + i * 15, ln, { "font-size": TYPE.small, class: "fig-t-strong" })).join(""), h: lines.length * 15 + 6 };
}

// The transcript column: the agent's events, a rule, the grader's events.
function transcript(L: typeof T.zh, x: number, y0: number, w: number): { svg: string; end: number } {
  const out: string[] = [];
  let y = y0;
  const hd = heading(L.left, x, y, w);
  out.push(hd.svg);
  y += hd.h;
  for (const ev of L.events) {
    const e = event(ev, L.tags[ev.k], x, y, w);
    out.push(e.svg);
    y += e.h + 4;
  }
  y += 4;
  out.push(el("line", { x1: x, x2: x + w, y1: y, y2: y, stroke: C.rule, "stroke-dasharray": "2 3" }));
  y += 6;
  for (const ln of wrap(L.after, w, TYPE.small)) {
    out.push(text(x, y + 11, ln, { "font-size": TYPE.small, class: "fig-t-muted" }));
    y += 15;
  }
  y += 4;
  for (const ev of L.grader) {
    const e = event(ev, L.tags[ev.k], x, y, w);
    out.push(e.svg);
    y += e.h + 4;
  }
  return { svg: g({}, ...out), end: y };
}

// The final-state column: the file with the agent's lines marked, then the two checks.
function finalState(L: typeof T.zh, x: number, y0: number, w: number): { svg: string; end: number } {
  const out: string[] = [];
  let y = y0;
  const hd = heading(L.right, x, y, w);
  out.push(hd.svg);
  y += hd.h;
  // The file, in a panel.
  const pad = 8;
  const codeLines = L.diff.flatMap((d) => wrapMono(`${d.mark} ${d.s}`, w - 2 * pad, CODE).map((s, i) => ({ s, add: d.mark === "+", first: i === 0 })));
  const fileH = 20 + codeLines.length * 15 + pad;
  out.push(el("rect", { x, y, width: w, height: fileH, rx: 6, fill: C.panel, stroke: R.env, "stroke-width": 1.2 }));
  out.push(text(x + pad, y + 14, L.file, { "font-size": TYPE.small, "font-family": MONO, class: "fig-t-muted" }));
  codeLines.forEach((c, i) => {
    const yy = y + 20 + i * 15;
    if (c.add) out.push(el("rect", { x: x + 3, y: yy + 2, width: w - 6, height: 15, fill: R.sutSoft }));
    // SVG collapses runs of spaces, so the code's indentation is set in no-break spaces.
    out.push(text(x + pad, yy + 13, c.s.replace(/ /g, "\u00a0"), { "font-size": CODE, "font-family": MONO, class: c.add ? "fig-t-strong" : undefined }));
  });
  y += fileH + 4;
  out.push(text(x, y + 11, L.plus, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 24;
  // The checks: a tick and a cross, each with its line.
  const ch = heading(L.checks, x, y, w);
  out.push(ch.svg);
  y += ch.h;
  const mark = (ok: boolean, s: string) => {
    const cx = x + 7, cy = y + 8;
    out.push(ok
      ? el("path", { d: `M${cx - 5},${cy}L${cx - 1},${cy + 4}L${cx + 5},${cy - 4}`, fill: "none", stroke: R.ok, "stroke-width": 1.8, "stroke-linecap": "round" })
      : el("path", { d: `M${cx - 4},${cy - 4}L${cx + 4},${cy + 4}M${cx + 4},${cy - 4}L${cx - 4},${cy + 4}`, stroke: R.fail, "stroke-width": 1.8, "stroke-linecap": "round" }));
    const lines = wrap(s, w - 20, TXT);
    lines.forEach((ln, i) => out.push(text(x + 18, y + 12 + i * LH, ln, { "font-size": TXT })));
    y += lines.length * LH + 6;
  };
  mark(true, L.pass);
  mark(false, L.fail);
  return { svg: g({}, ...out), end: y };
}

function verdict(name: string, note: string, role: string, x: number, y: number, w: number, h?: number): { svg: string; h: number } {
  const set = setLines([{ s: name, kind: "name" }, { s: note, kind: "note", size: TYPE.body }], w - 16);
  const hh = Math.max(h ?? 0, boxHeight(set));
  return { svg: box(x, y, w, hh, set, { stroke: role, fill: C.paper, sw: 1.6, valign: "middle" }), h: hh };
}

function render(st: State<P>, lang: Lang): string {
  const L = T[lang], W = st.w;
  const wide = W >= 620;
  const out: string[] = [];
  out.push(text(2, 13, L.title, { "font-size": TYPE.label, class: "fig-t-strong" }));
  const top = 26;
  let end: number;
  if (wide) {
    const gap = 28, gapV = 10;
    // The two verdicts stack under the final state, so the right column is not left
    // short beside the long transcript: the score, then the reason the transcript
    // gives. The split between the columns is the one at which they come out closest
    // in height, and both verdicts grow by the same amount when the transcript is
    // still the longer, so the columns end together.
    const layout = (share: number) => {
      const lw = Math.round((W - gap) * share), rw = W - gap - lw, rx = lw + gap;
      const left = transcript(L, 0, top, lw), right = finalState(L, rx, top, rw);
      const sc = verdict(L.scoreName, L.scoreNote, R.fail, rx, 0, rw);
      const why = verdict(L.whyName, L.whyNote, R.human, rx, 0, rw);
      const rightEnd = right.end + 10 + sc.h + gapV + why.h;
      return { lw, rw, rx, left, right, sc, why, diff: left.end - rightEnd };
    };
    let best = layout(0.56);
    for (let share = 0.5; share <= 0.62; share += 0.01) {
      const c = layout(share);
      // Prefer a right column no longer than the left: the verdicts can grow, the transcript cannot.
      const cost = (d: number) => (d < 0 ? -3 * d : d);
      if (cost(c.diff) < cost(best.diff)) best = c;
    }
    const { lw, rw, rx, left, right, sc, why } = best;
    out.push(left.svg, right.svg);
    const y1 = right.end + 10;
    const extra = Math.max(0, best.diff) / 2;
    const scH = sc.h + extra, whyH = why.h + extra;
    out.push(verdict(L.scoreName, L.scoreNote, R.fail, rx, y1, rw, scH).svg);
    out.push(verdict(L.whyName, L.whyNote, R.human, rx, y1 + scH + gapV, rw, whyH).svg);
    end = Math.max(left.end, y1 + scH + gapV + whyH);
    // A thin rule between the columns.
    out.push(el("line", { x1: lw + gap / 2, x2: lw + gap / 2, y1: top, y2: end, stroke: C.rule }));
  } else {
    const left = transcript(L, 0, top, W);
    out.push(left.svg);
    let y = left.end + 10;
    const why = verdict(L.whyName, L.whyNote, R.human, 0, y, W);
    out.push(why.svg);
    y += why.h + 16;
    out.push(el("line", { x1: 0, x2: W, y1: y - 8, y2: y - 8, stroke: C.rule }));
    const right = finalState(L, 0, y, W);
    out.push(right.svg);
    y = right.end + 6;
    const sc = verdict(L.scoreName, L.scoreNote, R.fail, 0, y, W);
    out.push(sc.svg);
    end = y + sc.h;
  }
  return svg(W, Math.ceil(end + 2), describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return T[lang].describe;
}

export default defineFigure({
  name: "c02-trace",
  title: { en: "The transcript and the outcome of one trial", zh: "一次试验的轨迹与终态" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
