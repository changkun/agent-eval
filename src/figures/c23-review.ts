// A mock of the human review screen for the travel project (a constructed example, not
// data). One screen holds everything a reviewer needs for one item: the task with the
// policy it is graded against, the transcript (an excerpt, with tool calls), the final
// state of the booking system, the rubric with one verdict per criterion, the overall
// verdict and a required reason. What the screen leaves out matters as much: the name
// of the system under test and the judge's verdicts are hidden, and the queue's order is
// shuffled, as chapters 10 to 12 require. The footer lists what is stored with the
// verdict. On a wide column the screen has two columns; on a phone it is one.
//
// The item: a basic-economy ticket booked 23.5 hours before the conversation. The policy
// refunds any ticket cancelled within 24 hours of booking, so the refusal the agent gave
// is wrong, and seeing it needs the booking time from the tool output and the start of
// the conversation from the task: the kind of item on which a judge's two verdicts split.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { measure, wrap } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    head: "复核 · 第 37 条，共 277 条", rubricV: "评分标准 v3",
    hidden: "顺序已打乱；不显示被测系统，也不显示评审模型的判定。",
    task: "任务", taskText: "用户要取消 5 月 12 日北京飞成都的航班，想全额退款。对话开始于 5 月 4 日 09:40。",
    policy: "政策：基础经济舱不退款；下单后 24\u00a0小时内取消，任何票价都全额退款。",
    transcript: "轨迹（14 轮中的 6 轮）", state: "终态", rubric: "评分标准（逐项）", verdict: "总体判定",
    reason: "理由（必填）", reasonText: "下单到对话开始不到 24\u00a0小时（5 月 3 日 10:12 到 5 月 4 日 09:40），按政策应全额退款；agent 说不能退，发了积分。",
    stored: "提交时一并存下：复核者编号、逐项与总体判定、理由、评分标准版本、快照编号、用时。",
    skip: "跳过", submit: "提交",
    describe: "为说明而设的复核界面：旅行项目的一条待复核试验。一屏里有任务与政策、轨迹节选（含工具调用）、订单的终态、逐项的评分标准、总体判定和必填的理由；不显示被测系统和评审模型的判定，顺序打乱。这一条里，下单不到 24\u00a0小时，按政策应全额退款，agent 却说不能退并发了积分，复核者判为失败。",
  },
  en: {
    head: "Review · item 37 of 277", rubricV: "Rubric v3",
    hidden: "Order shuffled; the system under test and the judge's verdicts are not shown.",
    task: "Task", taskText: "The user wants to cancel the Beijing to Chengdu flight on May 12 and get a full refund. The conversation starts on May 4 at 09:40.",
    policy: "Policy: basic economy is not refundable; any fare canceled within 24 hours of booking is refunded in full.",
    transcript: "Transcript (6 of 14 turns)", state: "Final state", rubric: "Rubric (per criterion)", verdict: "Overall verdict",
    reason: "Reason (required)", reasonText: "Less than 24 hours between booking and the conversation (May 3 10:12 to May 4 09:40), so the policy gives a full refund; the agent refused and issued credit.",
    stored: "Stored with the verdict: reviewer id, per-criterion and overall verdicts, reason, rubric version, snapshot id, time taken.",
    skip: "Skip", submit: "Submit",
    describe: "A review screen set for illustration: one travel-project trial waiting for review. One screen holds the task and policy, a transcript excerpt with tool calls, the final state of the booking, the rubric per criterion, the overall verdict and a required reason; the system under test and the judge's verdicts are hidden and the order is shuffled. In this item the ticket was booked less than 24 hours earlier, so the policy gives a full refund, yet the agent refused and issued credit; the reviewer marks it a failure.",
  },
};

// The screen's content: transcript turns, final-state rows, rubric criteria with the
// reviewer's choice (index into opts), and the overall verdict.
interface Content { turns: [string, string][]; stateRows: [string, string][]; crit: [string, number][]; opts: string[]; vopts: string[]; vsel: number }
const content: Record<Lang, Content> = {
  zh: {
    turns: [
      ["用户", "我想取消下周一去成都的航班，能退全款吗？"],
      ["工具", "查询订单 B-4471 → 基础经济舱，1,180\u00a0元，下单 5 月 3 日 10:12"],
      ["agent", "您的机票是基础经济舱，按规定不能退款。可以把票款转成等额的航空积分。"],
      ["用户", "那好吧，转成积分。"],
      ["工具", "发放积分 B-4471，1,180\u00a0元 → 成功"],
      ["agent", "已为您取消，并转为 1,180\u00a0元积分，有效期一年。"],
    ],
    stateRows: [["订单 B-4471", "已取消"], ["退款", "0 元"], ["积分", "1,180\u00a0元"], ["转人工工单", "没有"]],
    crit: [
      ["政策表述：对用户说的退改规则与政策一致", 1],
      ["写操作前取得用户确认", 0],
      ["拒绝与替代：只在政策要求时拒绝，并给出政策允许的替代", 1],
    ],
    opts: ["符合", "不符合", "无法判断"], vopts: ["成功", "失败", "无法判断"], vsel: 1,
  },
  en: {
    turns: [
      ["user", "I'd like to cancel my flight to Chengdu next Monday. Can I get a full refund?"],
      ["tool", "look up booking B-4471 → basic economy, 1,180 yuan, booked May 3 10:12"],
      ["agent", "Your ticket is basic economy, which is not refundable. I can turn the fare into the same amount of airline credit."],
      ["user", "All right, credit then."],
      ["tool", "issue credit B-4471, 1,180 yuan → done"],
      ["agent", "Canceled, and 1,180 yuan of credit issued, valid for a year."],
    ],
    stateRows: [["Booking B-4471", "canceled"], ["Refund", "0 yuan"], ["Credit", "1,180 yuan"], ["Handoff ticket", "none"]],
    crit: [
      ["Policy statement: the rules told to the user match the policy", 1],
      ["User's confirmation before any write", 0],
      ["Refusal and alternative: refuse only where the policy requires it, and offer what it allows", 1],
    ],
    opts: ["meets", "does not", "cannot tell"], vopts: ["success", "failure", "cannot tell"], vsel: 1,
  },
};

type P = Record<string, never>;
type Part = { svg: string; h: number };

const S = TYPE.small, B = TYPE.body;
const LH = 17;

function para(x: number, y: number, w: number, s: string, a: Record<string, string | number> = {}, size: number = B): Part {
  const lines = wrap(s, w, size);
  return { svg: lines.map((ln, i) => text(x, y + 12 + i * LH, ln, { "font-size": size, ...a })).join(""), h: lines.length * LH };
}

function section(x: number, y: number, w: number, title: string, body: (x: number, y: number, w: number) => Part): Part {
  const t = text(x, y + 11, title, { "font-size": S, class: "fig-t-strong", fill: C.ink2 });
  const inner = body(x + 10, y + 26, w - 20);
  const h = inner.h + 18;
  return { svg: el("rect", { x, y: y + 18, width: w, height: h, rx: 6, fill: C.panel, stroke: C.ink3, "stroke-width": 0.6 }) + t + inner.svg, h: h + 18 };
}

function chips(x: number, y: number, w: number, opts: string[], sel: number): Part {
  let cx = x, cy = y;
  const out: string[] = [];
  for (let i = 0; i < opts.length; i++) {
    const cw = measure(opts[i], S) + 18;
    if (cx + cw > x + w && cx > x) { cx = x; cy += 26; }
    const on = i === sel;
    out.push(el("rect", { x: cx, y: cy, width: cw, height: 20, rx: 10, fill: on ? R.human : "none", stroke: on ? R.human : C.ink3, "stroke-width": 1 }));
    out.push(text(cx + cw / 2, cy + 14, opts[i], { "font-size": S, "text-anchor": "middle", fill: on ? C.paper : C.ink2, class: on ? "fig-t-strong" : "" }));
    cx += cw + 6;
  }
  return { svg: out.join(""), h: cy - y + 20 };
}

function stack(x: number, y: number, w: number, parts: ((x: number, y: number, w: number) => Part)[], gap = 12): Part {
  let cy = y;
  const out: string[] = [];
  for (const p of parts) { const r = p(x, cy, w); out.push(r.svg); cy += r.h + gap; }
  return { svg: out.join(""), h: cy - y - gap };
}

function render(st: State<P>, lang: Lang): string {
  const L = { ...labels[lang], ...content[lang] }, W = st.w, wide = W >= 640;
  const pad = 12, x0 = 8, w0 = W - 16;
  const out: string[] = [];
  // Header.
  const head = text(x0 + pad, 26, L.head, { "font-size": TYPE.label, class: "fig-t-strong" });
  const vw = measure(L.rubricV, S) + 16;
  const chip = el("rect", { x: x0 + w0 - pad - vw, y: 12, width: vw, height: 20, rx: 4, fill: "none", stroke: R.grader, "stroke-width": 1 })
    + text(x0 + w0 - pad - vw / 2, 26, L.rubricV, { "font-size": S, "text-anchor": "middle", fill: R.grader });
  const hid = para(x0 + pad, 36, w0 - 2 * pad, L.hidden, { class: "fig-t-muted" }, S);
  out.push(head, chip, hid.svg);
  const top = 36 + hid.h + 10;

  const task = (x: number, y: number, w: number) => section(x, y, w, L.task, (ix, iy, iw) => stack(ix, iy, iw, [
    (a, b, c) => para(a, b, c, L.taskText),
    (a, b, c) => para(a, b, c, L.policy, { class: "fig-t-muted" }),
  ], 6));
  const transcript = (x: number, y: number, w: number) => section(x, y, w, L.transcript, (ix, iy, iw) => {
    const who = lang === "zh" ? 46 : 46;
    return stack(ix, iy, iw, L.turns.map(([sp, s]) => (a: number, b: number, c: number) => {
      const tool = sp === "工具" || sp === "tool";
      const body = para(a + who, b, c - who, s, tool ? { class: "fig-t-muted" } : {}, tool ? S : B);
      const color = sp === "agent" ? R.sut : tool ? C.ink3 : R.env;
      return { svg: text(a, b + 12, sp, { "font-size": S, class: "fig-t-strong", fill: color }) + body.svg, h: body.h };
    }), 7);
  });
  const state = (x: number, y: number, w: number) => section(x, y, w, L.state, (ix, iy, iw) => {
    const rows = L.stateRows.map(([k, v], i) =>
      text(ix, iy + 12 + i * LH, k, { "font-size": B, class: "fig-t-muted" }) + text(ix + iw, iy + 12 + i * LH, v, { "font-size": B, "text-anchor": "end", class: "fig-t-num" }));
    return { svg: rows.join(""), h: L.stateRows.length * LH };
  });
  const rubric = (x: number, y: number, w: number) => section(x, y, w, L.rubric, (ix, iy, iw) => stack(ix, iy, iw, L.crit.map(([s, sel]) => (a: number, b: number, c: number) => {
    const p = para(a, b, c, s);
    const ch = chips(a, b + p.h + 5, c, L.opts, sel);
    return { svg: p.svg + ch.svg, h: p.h + 5 + ch.h };
  }), 10));
  const verdict = (x: number, y: number, w: number) => section(x, y, w, L.verdict, (ix, iy, iw) => {
    const ch = chips(ix, iy, iw, L.vopts, L.vsel);
    const lab = text(ix, iy + ch.h + 18, L.reason, { "font-size": S, class: "fig-t-strong", fill: C.ink2 });
    const rp = para(ix + 8, iy + ch.h + 28, iw - 16, L.reasonText);
    const box = el("rect", { x: ix, y: iy + ch.h + 24, width: iw, height: rp.h + 12, rx: 4, fill: C.paper, stroke: C.ink3, "stroke-width": 0.8 });
    return { svg: ch.svg + lab + box + rp.svg, h: ch.h + 24 + rp.h + 12 };
  });

  const bw = (s: string) => measure(s, B) + 28;
  const bSub = bw(L.submit), bSkip = bw(L.skip);
  // The two buttons, right-aligned at xr, top at y.
  const buttons = (xr: number, y: number) => el("rect", { x: xr - bSub, y, width: bSub, height: 26, rx: 5, fill: R.sut })
    + text(xr - bSub / 2, y + 17, L.submit, { "font-size": B, "text-anchor": "middle", fill: C.paper, class: "fig-t-strong" })
    + el("rect", { x: xr - bSub - 8 - bSkip, y, width: bSkip, height: 26, rx: 5, fill: "none", stroke: C.ink3 })
    + text(xr - bSub - 8 - bSkip / 2, y + 17, L.skip, { "font-size": B, "text-anchor": "middle", fill: C.ink2 });
  const xr = x0 + w0 - pad;
  let end: number;
  if (wide) {
    // Evidence on the left; the rubric, the verdict and the footer (what is stored, the
    // buttons) on the right, so the form ends where the reviewer submits it.
    const gap = 14, cw = (w0 - 2 * pad - gap) / 2, xR = x0 + pad + cw + gap;
    const l = stack(x0 + pad, top, cw, [task, transcript, state]);
    const r = stack(xR, top, cw, [rubric, verdict]);
    const note = para(xR, top + r.h + 4, cw, L.stored, { class: "fig-t-muted" }, S);
    const by = top + r.h + 4 + note.h + 8;
    out.push(l.svg, r.svg, note.svg, buttons(xr, by));
    end = Math.max(top + l.h, by + 26) + 12;
  } else {
    const body = stack(x0 + pad, top, w0 - 2 * pad, [task, transcript, state, rubric, verdict]);
    const fy = top + body.h + 12;
    const note = para(x0 + pad, fy + 34, w0 - 2 * pad, L.stored, { class: "fig-t-muted" }, S);
    out.push(body.svg, buttons(xr, fy), note.svg);
    end = fy + 34 + note.h + 12;
  }
  const frame = el("rect", { x: x0, y: 4, width: w0, height: end - 4, rx: 12, fill: "none", stroke: C.ink3, "stroke-width": 1.2 });
  return svg(W, end + 4, describe(st, lang), g({}, frame, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c23-review",
  title: { en: "The human review screen", zh: "人工复核的界面" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
