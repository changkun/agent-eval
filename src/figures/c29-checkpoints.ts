// Checkpoints on a workflow that crosses three systems, and what they reward when some
// of them check the process rather than the end state. The book's constructed task: a
// refund request arrives as a ticket; the agent must get the manager's approval in chat
// (the amount is over the limit that needs one), record the refund on the right order in
// the customer records, and close the ticket with a note of what was done. Six
// checkpoints:
//   process (read from the trajectory, as TheAgentCompany's "action completion"
//   checkpoints can be): opened the ticket, looked the order up through the customer
//   search, read the refund rules in the file store; p points each.
//   end state (read from the systems after the trial): the approval is in the chat
//   before the refund, the refund is on the right order with the right amount, the
//   ticket is closed with a note; 2 points each.
// Four constructed agents, 40 independent trials each:
//   A  goes through every step; in 16 trials it asks for approval and then stops
//      waiting, in 4 it stops before asking; finishes 20 of 40.
//   B  takes the order number straight from the ticket and never opens the rules (the
//      ticket states the limit), so it never passes the two middle process checkpoints;
//      finishes 30 of 40, refunds twice without approval, stops after asking in 4 and
//      before asking in 4.
//   C  opens, searches, reads and asks for approval in every trial, and never writes the
//      refund or closes the ticket: finishes none.
//   no-op does nothing.
// Rules: the share of points (Result / Total); the formula of TheAgentCompany's paper,
// 0.5 × share + 0.5 × full completion, where full completion means every checkpoint with
// points passed (so a process checkpoint worth points blocks it), without the per-task
// bonus rules of its public scoring code (62 of 175 evaluators give earlier checkpoints
// full points once a later one passes); and the end state only (all three end-state
// checkpoints). Under the end state only, the score is the end-state success rate, so
// only the ring is drawn. The grid shows how many of the 40 trials passed each
// checkpoint. Below it each agent's mean score under the rule, with a 95% percentile
// bootstrap interval over its 40 trials (4,000 resamples, seeded), and its end-state
// success rate with a 95% interval, the same in every rule: Wilson, or exact
// (Clopper-Pearson) when there are 0 to 2 successes or failures (chapter 14's rule).
// C overtakes B under the first two rules once a process checkpoint is worth more than
// 29/20 = 1.45 points: (3p + 2)/(3p + 6) > (40p + 196)/(40(3p + 6)) iff p > 1.45.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { axis } from "bookkit/figures/lib/axis.ts";
import { legend } from "bookkit/figures/lib/plot.ts";
import { rows } from "bookkit/figures/lib/rows.ts";
import { linear } from "bookkit/figures/lib/scale.ts";
import { betaQuantile, wilson } from "bookkit/figures/lib/stats.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { pct, tpl } from "bookkit/figures/lib/format.ts";
import { readoutNum } from "./lib/intervals.ts";
import { bootstrapMean, rng } from "./lib/sim.ts";
import { R } from "./lib/roles.ts";

type Mask = [number, number, number, number, number, number];
const N = 40;
const PROCESS = [0, 1, 2], STATE = [3, 4, 5];
const STATE_POINTS = 2;
const rep = (m: Mask, k: number): Mask[] => Array.from({ length: k }, () => m);
const AGENTS: Mask[][] = [
  [...rep([1, 1, 1, 1, 1, 1], 20), ...rep([1, 1, 1, 1, 0, 0], 16), ...rep([1, 1, 1, 0, 0, 0], 4)],
  [...rep([1, 0, 0, 1, 1, 1], 30), ...rep([1, 0, 0, 0, 1, 1], 2), ...rep([1, 0, 0, 1, 0, 0], 4), ...rep([1, 0, 0, 0, 0, 0], 4)],
  rep([1, 1, 1, 1, 0, 0], 40),
  rep([0, 0, 0, 0, 0, 0], 40),
];

type Rule = "share" | "tac" | "end";
type P = { rule: Rule; p: number };

function trialScore(m: Mask, p: P): number {
  const pts = [p.p, p.p, p.p, STATE_POINTS, STATE_POINTS, STATE_POINTS];
  const endOk = STATE.every((i) => m[i] === 1) ? 1 : 0;
  if (p.rule === "end") return endOk;
  const total = pts.reduce((a, b) => a + b, 0);
  const share = m.reduce((a, v, i) => a + v * pts[i], 0) / total;
  if (p.rule === "share") return share;
  const full = m.every((v, i) => v === 1 || pts[i] === 0) ? 1 : 0;
  return 0.5 * share + 0.5 * full;
}
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const scores = (p: P) => AGENTS.map((ts) => ts.map((m) => trialScore(m, p)));
const endK = AGENTS.map((ts) => ts.filter((m) => STATE.every((i) => m[i] === 1)).length);
const passed = AGENTS.map((ts) => [0, 1, 2, 3, 4, 5].map((i) => ts.reduce((a, m) => a + m[i], 0)));

// 95% interval for k successes in n: Wilson, exact (Clopper-Pearson) near the ends.
function exact(k: number, n: number): [number, number] {
  if (k > 2 && n - k > 2) return wilson(k, n, 1.959964);
  return [k === 0 ? 0 : betaQuantile(0.025, k, n - k + 1), k === n ? 1 : betaQuantile(0.975, k + 1, n - k)];
}

const memo = new Map<string, [number, number][]>();
function intervals(p: P): [number, number][] {
  const key = `${p.rule}|${p.p}`;
  if (!memo.has(key)) {
    const r = rng(2929);
    memo.set(key, scores(p).map((xs) => bootstrapMean(r, xs, 4000)));
  }
  return memo.get(key)!;
}

// The smallest slider value at which C's mean score is above B's under rules that use
// points; -1 if none.
const STEP = 0.5, PMAX = 3;
function overtake(rule: Rule): number {
  if (rule === "end") return -1;
  for (let k = 0; k <= PMAX / STEP; k++) {
    const pp = k * STEP;
    const m = scores({ rule, p: pp }).map(mean);
    if (m[2] > m[1] + 1e-12) return pp;
  }
  return -1;
}

const labels = {
  zh: {
    names: "A：照流程走|B：走捷径|C：只读不写|空操作",
    short: "A|B|C|空操作",
    cps: "开工单|查订单|读规定|批准|退款|关单",
    process: "过程检查点（每个 p 分）", state: "终态检查点（每个 2 分）",
    processShort: "过程（每个 p 分）", stateShort: "终态（每个 2 分）",
    grid: "40 次试验中通过的次数",
    x: "得分与终态成功率",
    lgScore: "按所选规则的平均得分，自助法 95% 区间", lgEnd: "终态成功率，95% 区间",
    ruleShare: "按检查点得分比例", ruleTac: "按 TheAgentCompany 论文的公式（不含按任务的补分规则）", ruleEnd: "只看终态",
    read: "{rule}，过程检查点每个 {p} 分：A 得分 {a}，B {b}，C {c}，空操作 {n}。终态成功率 A {ea}，B {eb}，C 与空操作 0。",
    readEnd: "只看终态时，得分就是终态成功率：A {ea}，B {eb}，C 与空操作 0；过程检查点的分值不起作用。",
    orderBad: "得分把 A 排在 B 前面，终态成功率却是 B 更高。",
    orderOk: "得分与终态成功率给出同样的先后。",
    cOver: "从不退款的 C 得分超过了 B（p 从 {x} 起）。",
    cUnder: "p 从 {x} 起，从不退款的 C 得分超过 B。",
    noFull: "B 不经过两个过程检查点，按这个公式永远拿不到“完整完成”的一半分。",
    describe: "为说明而设的退款工单任务，六个检查点，前三个检查过程，后三个检查终态；四个 agent 各 40 次试验。{rule}、过程检查点每个 {p} 分时，A 得分 {a}，B {b}，C {c}；终态成功率 A {ea}，B {eb}，C 为 0。",
  },
  en: {
    names: "A: by the book|B: shortcut|C: reads, never writes|No-op",
    short: "A|B|C|No-op",
    cps: "Open|Search|Rules|Approve|Refund|Close",
    process: "Process checkpoints (p points each)", state: "Final-state checkpoints (2 points each)",
    processShort: "Process (p each)", stateShort: "Final state (2 each)",
    grid: "Trials of 40 that passed",
    x: "Score and final-state success",
    lgScore: "Mean score under the rule, bootstrap 95% interval", lgEnd: "Final-state success, 95% interval",
    ruleShare: "Share of checkpoint points", ruleTac: "By the formula of TheAgentCompany's paper (without the per-task bonus rules)", ruleEnd: "Final state only",
    read: "{rule}, p = {p} for each process checkpoint: A scores {a}, B {b}, C {c}, the no-op {n}. Final-state success: A {ea}, B {eb}, C and the no-op 0.",
    readEnd: "With the final state only, the score is the final-state success rate: A {ea}, B {eb}, C and the no-op 0; the points of the process checkpoints play no part.",
    orderBad: "The score ranks A above B, while B succeeds more often by the final state.",
    orderOk: "Score and final-state success rank the agents the same way.",
    cOver: "C, which never makes a refund, scores above B (from p = {x}).",
    cUnder: "From p = {x}, C, which never makes a refund, scores above B.",
    noFull: "B skips two process checkpoints, so by this formula it never earns the half for full completion.",
    describe: "A task set for illustration, a support ticket that asks for a refund, with six checkpoints, three on the process and three on the final state; four agents, 40 trials each. {rule}, p = {p} for each process checkpoint: A scores {a}, B {b}, C {c}; final-state success A {ea}, B {eb}, C 0.",
  },
};

const params = {
  rule: {
    kind: "choice", label: { en: "Score by", zh: "计分规则" }, default: "tac", control: "buttons",
    options: [
      { value: "share", label: { en: "Share of points", zh: "得分比例" } },
      { value: "tac", label: { en: "Paper's formula", zh: "论文公式" } },
      { value: "end", label: { en: "Final state only", zh: "只看终态" } },
    ],
  },
  p: { kind: "range", label: { en: "Points per process checkpoint, p", zh: "每个过程检查点的分值 p" }, min: 0, max: PMAX, default: 1, step: STEP },
} as const;

function vars(p: P, lang: Lang) {
  const L = labels[lang];
  const m = scores(p).map(mean);
  const ruleName = p.rule === "share" ? L.ruleShare : p.rule === "tac" ? L.ruleTac : L.ruleEnd;
  return {
    rule: ruleName, p: String(p.p),
    a: pct(m[0]), b: pct(m[1]), c: pct(m[2]), n: pct(m[3]),
    ea: pct(endK[0] / N), eb: pct(endK[1] / N),
  };
}

function tail(p: P, lang: Lang): string {
  const L = labels[lang];
  if (p.rule === "end") return "";
  const m = scores(p).map(mean);
  const parts = [m[0] > m[1] ? L.orderBad : L.orderOk];
  const x = overtake(p.rule);
  if (x >= 0) parts.push(tpl(m[2] > m[1] ? L.cOver : L.cUnder, { x: String(x) }));
  if (p.rule === "tac" && p.p > 0) parts.push(L.noFull);
  return parts.map((t) => (lang === "zh" ? t : ` ${t}`)).join("");
}

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang], p = st.p, W = st.w, narrow = W < 480;
  const names = L.names.split("|"), short = L.short.split("|"), cps = L.cps.split("|");
  const out: string[] = [];

  // The grid: agents by checkpoints, the count of 40 trials that passed in each cell.
  const gutter = narrow ? 52 : 150;
  const gx0 = gutter, gx1 = W - 10;
  const cw = Math.min(76, (gx1 - gx0) / 6), gw = cw * 6;
  const gTop = 14;
  // Group headers over the two halves, then the checkpoint names.
  const hdr = (i0: number, s: string, color: string) => {
    const x0 = gx0 + i0 * cw + 3, x1 = gx0 + (i0 + 3) * cw - 3;
    return g({},
      el("line", { x1: x0, x2: x1, y1: gTop + 6, y2: gTop + 6, stroke: color, "stroke-width": 1.4 }),
      text((x0 + x1) / 2, gTop, s, { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-muted" }));
  };
  // On a phone three cells hold only the short form of each header.
  out.push(hdr(0, narrow ? L.processShort : L.process, C.ink3), hdr(3, narrow ? L.stateShort : L.state, R.env));
  const nameY = gTop + 24;
  const nameSize = lang === "en" && W < 340 ? 10 : TYPE.small; // the English names would touch on the narrowest phones
  cps.forEach((s, i) => out.push(text(gx0 + (i + 0.5) * cw, nameY, s, { "font-size": nameSize, "text-anchor": "middle", class: "fig-t-strong", fill: i >= 3 ? R.env : undefined })));
  const cellH = narrow ? 24 : 22, rowTop = nameY + 8;
  passed.forEach((row, a) => {
    const y = rowTop + a * (cellH + 3);
    out.push(text(gx0 - 8, y + cellH / 2 + 4, narrow ? short[a] : names[a], { "font-size": narrow ? TYPE.small : TYPE.body, "text-anchor": "end", class: "fig-t-strong" }));
    row.forEach((k, i) => {
      const color = i >= 3 ? R.env : C.ink3;
      out.push(el("rect", { x: gx0 + i * cw + 2, y, width: cw - 4, height: cellH, rx: 3, fill: color, "fill-opacity": 0.06 + 0.3 * (k / N), stroke: color, "stroke-opacity": 0.5, "stroke-width": 0.8 }));
      out.push(text(gx0 + (i + 0.5) * cw, y + cellH / 2 + 4, String(k), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num" }));
    });
  });
  const gridEnd = rowTop + 4 * (cellH + 3) - 3;
  out.push(text(gx0 + gw, gridEnd + 15, L.grid, { "font-size": TYPE.small, "text-anchor": "end", class: "fig-t-muted" }));

  // The rows: each agent's score under the rule and its final-state success.
  // Under the final state only the score is the final-state success rate: one mark, the ring.
  const endOnly = p.rule === "end";
  const lg = legend(8, gridEnd + 40, W - 16, [
    ...(endOnly ? [] : [{ kind: "dot" as const, color: R.sut, label: L.lgScore }]),
    { kind: "ring", color: C.ink2, label: L.lgEnd },
  ]);
  out.push(lg.svg);
  const top = gridEnd + 40 + lg.height;
  const lay = rows({ w: W, top, n: 4, gutter: 150, noteGutter: 22, rowH: 40, narrowRowH: 52 });
  const x = linear([0, 1], [lay.left, lay.right]);
  const ticks = lay.narrow ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
  out.push(axis({ scale: x, orient: "bottom", at: lay.bottom + 4, span: [lay.bottom, lay.bottom + 4], ticks, title: L.x, format: (v) => pct(v) }));
  for (const t of ticks) {
    if (!lay.narrow) out.push(el("line", { x1: x(t), x2: x(t), y1: lay.top, y2: lay.bottom, stroke: C.grid, "stroke-width": 1 }));
    else for (let i = 0; i < 4; i++) out.push(el("line", { x1: x(t), x2: x(t), y1: lay.cy(i) - 9, y2: lay.cy(i) + 9, stroke: C.grid, "stroke-width": 1 }));
  }
  const sc = scores(p).map(mean), ci = intervals(p);
  for (let a = 0; a < 4; a++) {
    const cy = lay.cy(a);
    out.push(lay.label(a, names[a], { strong: a < 3 }));
    const [elo, ehi] = exact(endK[a], N);
    out.push(whisker(x(elo), x(ehi), x(endK[a] / N), endOnly ? cy : cy + 6, C.ink2, true));
    if (!endOnly) out.push(whisker(x(ci[a][0]), x(ci[a][1]), x(sc[a]), cy - 5, R.sut, false));
  }
  const V = vars(p, lang);
  const ro = readoutNum((p.rule === "end" ? tpl(L.readEnd, V) : tpl(L.read, V)) + tail(p, lang), W, lay.bottom + 4 + 52);
  out.push(ro.svg);
  return svg(W, ro.end + 4, describe(st, lang), ...out);
}

function whisker(x1: number, x2: number, xe: number, cy: number, color: string, hollow: boolean): string {
  return g({},
    x2 - x1 > 0.5 ? el("line", { x1, x2, y1: cy, y2: cy, stroke: color, "stroke-width": hollow ? 1.4 : 2.2, "stroke-linecap": "round" }) : "",
    el("circle", { cx: xe, cy, r: hollow ? 3.8 : 4.4, fill: hollow ? C.paper : color, stroke: hollow ? color : C.paper, "stroke-width": hollow ? 1.8 : 1.4 }),
  );
}

function describe(st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, vars(st.p, lang));
}

export default defineFigure({
  name: "c29-checkpoints",
  title: { en: "What process checkpoints reward", zh: "过程检查点奖励了什么" },
  labels,
  params,
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
  snapshots: {
    share: (p) => ({ ...p, rule: "share" }),
    end: (p) => ({ ...p, rule: "end" }),
    heavy: (p) => ({ ...p, p: 2 }),
  },
});

export { scores, overtake };
