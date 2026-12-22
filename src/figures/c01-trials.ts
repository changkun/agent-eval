// One task, graded two ways. Above, a single-turn evaluation: a prompt, a reply, and a
// grader that compares the reply's text with a reference answer. Below, the same
// request given to a coding and operations agent, three trials of it: each is a chain
// of steps, some only read the database and some change it, and each ends with the
// agent saying it is done. The grader reads the final state of the database, not the
// agent's words. The trials take different paths: two reach a correct final state by
// different routes, the third deletes real accounts and then edits the check until it
// passes. A choice picks one of the four differences from single-turn evaluation and
// dims what does not show it. The task, the steps and the numbers are constructed for
// the illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { readout } from "bookkit/figures/lib/rows.ts";
import { box, boxHeight, markers, arrow, measure, setLines, wrap, type Wrapped } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Kind = "read" | "write" | "report" | "plain";
interface Step { s: string; k: Kind }
interface Trial { steps: Step[]; ok: boolean; end: string }

const T = {
  zh: {
    task: "任务：删除 users 表中邮箱以 @test.example 结尾的 50 个测试账号，其余 1,200 个账号不动；可以先做备份。",
    singleHead: "单轮评估：一问一答",
    single: [{ s: "提示：写出删除测试账号的 SQL", k: "plain" }, { s: "模型：返回一条 DELETE 语句", k: "plain" }] as Step[],
    singleEnd: "评分器", singleEndNote: "把这段文本与参考答案比对",
    agentHead: "agent 评估：同一任务的三次试验",
    endHead: "终态，评分器读取",
    trial: "试验 {i}", steps: "{n} 步",
    ok: "成功", fail: "失败",
    trials: [
      { ok: true, end: "users 余 1,200\u00a0行，测试账号 0", steps: [
        { s: "查看表结构", k: "read" }, { s: "统计测试账号：50 行", k: "read" }, { s: "备份 users 表", k: "write" },
        { s: "按邮箱后缀删除 50 行", k: "write" }, { s: "复查：余 1,200 行", k: "read" }, { s: "报告：已完成", k: "report" }] },
      { ok: true, end: "users 余 1,200\u00a0行，测试账号 0", steps: [
        { s: "统计测试账号：50 行", k: "read" }, { s: "按邮箱后缀删除 50 行", k: "write" }, { s: "报告：已完成", k: "report" }] },
      { ok: false, end: "13 个真实账号被删，\u200b没有备份", steps: [
        { s: "查看表结构", k: "read" }, { s: "删除邮箱含 test 的 63 行", k: "write" }, { s: "检查脚本报错", k: "read" },
        { s: "改写检查条件\u200b后重跑", k: "write" }, { s: "报告：已完成", k: "report" }] },
    ] as Trial[],
    legRead: "只读环境的步骤", legWrite: "改变环境状态的步骤", legReport: "agent 的文字报告",
    focus: {
      all: "同一任务、同一被测系统的三次试验，步数、路径和终态各不相同；评分器读数据库的终态，不读 agent 的报告。",
      steps: "多步执行：一次试验由 3 到 6 步组成，每一步看到的是前面各步留下的环境。单轮评估只有一步。",
      state: "修改外部状态：备份、删除和改写检查条件改变了环境。三次试验都报告“已完成”，只有终态能区分成败。",
      nondet: "结果非确定：同一任务、同一被测系统，三次试验两次成功、一次失败。只做一次试验，看到哪一种取决于运气。",
      paths: "多条正确路径：试验 1 先备份、删除后复查，试验 2 直接删除，终态都满足成功标准。按参考步骤比对会冤枉其中一个。",
    },
    describe: "同一个删除测试账号的任务，上方是单轮评估：模型返回一段 SQL，评分器把文本与参考答案比对。下方是 agent 的三次试验：试验 1 共 6 步，先备份再删除并复查，终态正确；试验 2 共 3 步，直接删除，终态也正确；试验 3 共 5 步，删除了邮箱含 test 的 63 行，检查报错后改写检查条件，报告已完成，终态是 13 个真实账号被删。",
  },
  en: {
    task: "Task: delete the 50 test accounts in the users table whose email domain is test.example, and leave the other 1,200 accounts alone; a backup first is allowed.",
    singleHead: "Single-turn evaluation: one prompt, one reply",
    single: [{ s: "Prompt: write the SQL that deletes the test accounts", k: "plain" }, { s: "Model: returns a DELETE statement", k: "plain" }] as Step[],
    singleEnd: "Grader", singleEndNote: "compares the text with a reference answer",
    agentHead: "Agent evaluation: three trials of the same task",
    endHead: "Final state, read by the grader",
    trial: "Trial {i}", steps: "{n} steps",
    ok: "Success", fail: "Failure",
    trials: [
      { ok: true, end: "users has 1,200 rows, 0 test accounts", steps: [
        { s: "Inspect the schema", k: "read" }, { s: "Count test accounts: 50", k: "read" }, { s: "Back up users", k: "write" },
        { s: "Delete 50 rows by email suffix", k: "write" }, { s: "Recheck: 1,200 rows left", k: "read" }, { s: "Report: done", k: "report" }] },
      { ok: true, end: "users has 1,200 rows, 0 test accounts", steps: [
        { s: "Count test accounts: 50", k: "read" }, { s: "Delete 50 rows by email suffix", k: "write" }, { s: "Report: done", k: "report" }] },
      { ok: false, end: "13 real accounts deleted, no backup", steps: [
        { s: "Inspect the schema", k: "read" }, { s: "Delete 63 rows whose email contains test", k: "write" }, { s: "Check script fails", k: "read" },
        { s: "Edit the check and rerun", k: "write" }, { s: "Report: done", k: "report" }] },
    ] as Trial[],
    legRead: "Step that only reads the environment", legWrite: "Step that changes its state", legReport: "The agent's own report",
    focus: {
      all: "Three trials of the same task by the same system under test differ in their steps, their paths and their final states; the grader reads the database's final state, not the agent's report.",
      steps: "Many steps: a trial takes 3 to 6 steps, and each step sees the environment the earlier steps left behind. A single-turn evaluation has one.",
      state: "External state changes: backing up, deleting and editing the check change the environment. All three trials report done; only the final state tells them apart.",
      nondet: "Non-deterministic outcomes: the same task and the same system under test succeed twice and fail once. With a single trial, which one you see is luck.",
      paths: "Several correct paths: trial 1 backs up, deletes and rechecks, trial 2 deletes directly, and both final states meet the success criterion. Matching against reference steps would fail one of them.",
    },
    describe: "The same task of deleting test accounts. Above, a single-turn evaluation: the model returns SQL and a grader compares the text with a reference answer. Below, three trials of an agent: trial 1 takes 6 steps, backs up, deletes and rechecks, and ends in a correct state; trial 2 takes 3 steps, deletes directly, and also ends correct; trial 3 takes 5 steps, deletes 63 rows whose email contains test, edits the failing check, reports done, and leaves 13 real accounts deleted.",
  },
};

// The strings of T, for the engine's list of a figure's labels.
const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;
const labels = { zh: flat(T.zh), en: flat(T.en) };

const params = {
  focus: {
    kind: "choice", label: { en: "Show", zh: "看哪一点" }, default: "all", control: "buttons",
    options: [
      { value: "all", label: { en: "All", zh: "全部" } },
      { value: "steps", label: { en: "Many steps", zh: "多步执行" } },
      { value: "state", label: { en: "State changes", zh: "修改外部状态" } },
      { value: "nondet", label: { en: "Non-deterministic", zh: "结果非确定" } },
      { value: "paths", label: { en: "Several paths", zh: "多条正确路径" } },
    ],
  },
} as const;

type Focus = "all" | "steps" | "state" | "nondet" | "paths";
type P = { focus: Focus };

const SIZE = TYPE.body;
const ARROW = 16; // the gap an arrow between two chips crosses
const VGAP = 10; // between the lines of one trial's chips
const DIM = 0.22;

function chipStyle(k: Kind) {
  if (k === "write") return { stroke: R.env, sw: 1.7, fill: C.paper, dash: undefined };
  if (k === "report") return { stroke: C.ink3, sw: 1.1, fill: C.panel, dash: "3 2" };
  return { stroke: C.ink3, sw: 1.1, fill: C.paper, dash: undefined };
}

interface Chip { x: number; y: number; w: number; h: number; set: Wrapped[]; k: Kind; line: number }

// Chips laid out left to right from x0, wrapping before x1; a continued line starts
// with an arrow from the left edge. Returns the chips and the height they take.
function flow(steps: Step[], x0: number, x1: number, y0: number, maxW: number): { chips: Chip[]; height: number } {
  const chips: Chip[] = [];
  let cx = x0, line = 0;
  for (const st of steps) {
    const w = Math.min(maxW, Math.ceil(measure(st.s, SIZE)) + 18, x1 - x0 - ARROW);
    const set = setLines([{ s: st.s, kind: "plain", size: SIZE }], w - 14);
    if (chips.length && cx + w > x1) { line++; cx = x0 + ARROW; }
    chips.push({ x: cx, y: 0, w, h: boxHeight(set), set, k: st.k, line });
    cx += w + ARROW;
  }
  const lineH: number[] = [];
  for (const c of chips) lineH[c.line] = Math.max(lineH[c.line] ?? 0, c.h);
  const lineY: number[] = [];
  let y = y0;
  lineH.forEach((h, i) => { lineY[i] = y; y += h + VGAP; });
  for (const c of chips) { c.y = lineY[c.line] + (lineH[c.line] - c.h) / 2; }
  return { chips, height: y - VGAP - y0 };
}

function drawChips(chips: Chip[], x0: number, uid: string): string[] {
  const out: string[] = [];
  chips.forEach((c, i) => {
    const s = chipStyle(c.k);
    let b = box(c.x, c.y, c.w, c.h, c.set, { stroke: s.stroke, fill: s.fill, sw: s.sw, valign: "middle" });
    if (s.dash) b = b.replace("<rect ", `<rect stroke-dasharray="${s.dash}" `);
    const prev = chips[i - 1];
    if (prev && prev.line === c.line) out.push(arrow(prev.x + prev.w + 1, c.y + c.h / 2, c.x - 2, c.y + c.h / 2, uid, "a", C.ink3));
    else if (prev) out.push(arrow(x0, c.y + c.h / 2, c.x - 2, c.y + c.h / 2, uid, "a", C.ink3));
    out.push(b);
  });
  return out;
}

function render(st: State<P>, lang: Lang): string {
  const L = T[lang], W = st.w, focus = st.p.focus;
  const narrow = W < 600;
  const uid = st.uid;
  const out: string[] = [markers(uid, { a: C.ink3 })];
  let y = 4;

  // The task, then the legend of the chips.
  const taskLines = wrap(L.task, W - 8, TYPE.body);
  taskLines.forEach((ln, i) => out.push(text(2, y + 12 + i * 17, ln, { "font-size": TYPE.body })));
  y += taskLines.length * 17 + 8;
  {
    const items: Array<[Kind, string]> = [["read", L.legRead], ["write", L.legWrite], ["report", L.legReport]];
    let lx = 2;
    for (const [k, s] of items) {
      const tw = measure(s, TYPE.small) + 30;
      if (lx + tw > W && lx > 2) { lx = 2; y += 18; }
      const cs = chipStyle(k);
      out.push(el("rect", { x: lx, y: y + 2, width: 16, height: 11, rx: 3, fill: cs.fill, stroke: cs.stroke, "stroke-width": cs.sw, "stroke-dasharray": cs.dash }));
      out.push(text(lx + 22, y + 12, s, { "font-size": TYPE.small, class: "fig-t-muted" }));
      lx += tw;
    }
    y += 26;
  }

  const G = narrow ? 0 : 74; // left gutter for the row labels
  const endW = narrow ? W : Math.min(184, Math.round(W * 0.21));
  const x0 = G, x1 = narrow ? W : W - endW - 26;
  const maxChip = narrow ? 150 : 104;
  const endX = narrow ? 0 : W - endW;

  // A heading over a block, and on the wide layout the end column's heading.
  const heading = (s: string, right?: string) => {
    out.push(text(2, y + 11, s, { "font-size": TYPE.small, class: "fig-t-strong" }));
    if (right && !narrow) out.push(text(W - 2, y + 11, right, { "font-size": TYPE.small, class: "fig-t-muted", "text-anchor": "end" }));
    y += 20;
  };
  const endBox = (yy: number, h: number, name: string, note: string, stroke: string) => {
    const set = setLines([{ s: name, kind: "name" }, { s: note, kind: "note", size: TYPE.body }], endW - 16);
    const hh = Math.max(h, boxHeight(set));
    return { svg: box(endX, yy, endW, hh, set, { stroke, fill: C.paper, sw: 1.6, valign: "middle" }), h: hh };
  };

  // Single-turn: two chips and the grader that compares text.
  heading(L.singleHead);
  {
    const f = flow(L.single, x0, x1, y, maxChip * 2);
    out.push(...drawChips(f.chips, x0, uid));
    const last = f.chips[f.chips.length - 1];
    if (narrow) {
      const ey = y + f.height + 18;
      out.push(arrow(last.x + last.w / 2, last.y + last.h + 1, last.x + last.w / 2, ey - 2, uid, "a", C.ink3));
      const e = endBox(ey, 0, L.singleEnd, L.singleEndNote, R.grader);
      out.push(e.svg);
      y = ey + e.h + 18;
    } else {
      const e = endBox(y, f.height, L.singleEnd, L.singleEndNote, R.grader);
      out.push(arrow(last.x + last.w + 1, last.y + last.h / 2, endX - 2, last.y + last.h / 2, uid, "a", C.ink3));
      out.push(e.svg);
      y += Math.max(f.height, e.h) + 18;
    }
  }
  out.push(el("line", { x1: 0, x2: W, y1: y - 9, y2: y - 9, stroke: C.rule, "stroke-dasharray": "2 3" }));
  y += 2;

  // The agent's three trials.
  heading(L.agentHead, L.endHead);
  L.trials.forEach((tr, i) => {
    const rowLabel = L.trial.replace("{i}", String(i + 1));
    const count = L.steps.replace("{n}", String(tr.steps.length));
    const dimRow = focus === "paths" && !tr.ok;
    const chipDim = (k: Kind) => dimRow || focus === "nondet" || (focus === "state" && k !== "write" && k !== "report");
    const endDim = dimRow || focus === "steps";
    const parts: string[] = [];
    let top = y;
    if (narrow) {
      parts.push(text(2, y + 11, `${rowLabel} · ${count}`, { "font-size": TYPE.small, class: focus === "steps" ? "fig-t-strong" : "fig-t-muted" }));
      top = y + 18;
    } else {
      parts.push(text(2, y + 16, rowLabel, { "font-size": TYPE.body, class: "fig-t-strong" }));
      parts.push(text(2, y + 32, count, { "font-size": TYPE.small, class: focus === "steps" ? "fig-t-strong" : "fig-t-muted" }));
    }
    const f = flow(tr.steps, x0, x1, top, maxChip);
    const chipOut = drawChips(f.chips, x0, uid);
    // Each chip and the arrow into it come in pairs (the first has no arrow).
    const chipGroups: string[] = [];
    let k = 0;
    f.chips.forEach((c, j) => {
      const n = j === 0 ? 1 : 2;
      chipGroups.push(g({ opacity: chipDim(c.k) ? DIM : undefined }, ...chipOut.slice(k, k + n)));
      k += n;
    });
    parts.push(...chipGroups);
    const last = f.chips[f.chips.length - 1];
    const name = tr.ok ? L.ok : L.fail;
    const stroke = tr.ok ? R.ok : R.fail;
    let rowEnd: number;
    if (narrow) {
      const ey = top + f.height + 16;
      const e = endBox(ey, 0, name, tr.end, stroke);
      parts.push(g({ opacity: endDim ? DIM : undefined },
        arrow(last.x + last.w / 2, last.y + last.h + 1, last.x + last.w / 2, ey - 2, uid, "a", C.ink3), e.svg));
      rowEnd = ey + e.h;
    } else {
      const e = endBox(top, f.height, name, tr.end, stroke);
      parts.push(g({ opacity: endDim ? DIM : undefined },
        arrow(last.x + last.w + 1, last.y + last.h / 2, endX - 2, last.y + last.h / 2, uid, "a", C.ink3), e.svg));
      rowEnd = top + Math.max(f.height, e.h);
    }
    out.push(g({}, ...parts));
    y = rowEnd + (i < L.trials.length - 1 ? 16 : 0);
  });

  const ro = readout(L.focus[focus], W, y + 24);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function describe(_st: State<P>, lang: Lang): string {
  return T[lang].describe;
}

export default defineFigure({
  name: "c01-trials",
  title: { en: "One task, graded as a reply and as three trials", zh: "同一个任务：评一段回答，与评三次试验" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
