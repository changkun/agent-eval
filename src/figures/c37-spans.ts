// One agent session of the travel assistant in production, drawn as the spans of its
// two traces, in the span names of the OpenTelemetry GenAI semantic conventions (read
// 2026-12-16). The session has no span of its own: it is the set of traces that share
// gen_ai.conversation.id. Each trace is one turn: an invoke_agent span, and under it the
// model calls (chat with the model name; model-a is constructed) and tool calls
// (execute_tool) in the order they ran. One trace per turn is this chapter's design, not
// a rule of the convention. The tool call
// that changes the booking records a reference to the state it left (the order and its
// version), so a failure can be restored later; the last turn carries two
// gen_ai.evaluation.result events, one from a code check run on every session and one
// from the judge model, present only when the session was sampled. The judge grades the
// whole session and the convention has no session span, so hanging its grade on the last
// turn is the book's choice, as is the grader-version attribute. Message content is
// not on the spans: it is stored elsewhere and the spans carry a reference. Times,
// versions and ids are constructed for the illustration.
//
// On a wide column the span names sit in a column left of the bars; on a phone each
// name sits above its bar.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { wrap } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

type Kind = "agent" | "model" | "tool";
interface Span { d: number; k: Kind; name: string; t0: number; t1: number; note?: string }
interface Turn { title: string; spans: Span[]; evals?: string[] }

const T = {
  zh: {
    session: "一次 agent 会话",
    conv: "两轮共用 gen_ai.conversation.id = c-7f3a；会话没有自己的 span；一轮一条 trace 是本章的设计",
    versions: "每个 span 带版本列：agent v2.3.1、模型快照、提示 v14、工具定义 v7",
    axis: "从这一轮开始计的秒数",
    content: "消息内容（gen_ai.input.messages 等）默认不记；要记时存到另一处，单独授权，span 上只记引用",
    legendAgent: "invoke_agent：一轮", legendModel: "chat：模型调用", legendTool: "execute_tool：工具调用", legendEval: "评分事件",
    turns: [
      {
        title: "第 1 轮：用户要把明天去成都的航班改到后天",
        spans: [
          { d: 0, k: "agent", name: "invoke_agent 旅行助手", t0: 0, t1: 9.2 },
          { d: 1, k: "model", name: "chat model-a", t0: 0, t1: 1.8 },
          { d: 1, k: "tool", name: "execute_tool get_order", t0: 1.8, t1: 2.3 },
          { d: 1, k: "tool", name: "execute_tool search_flights", t0: 2.3, t1: 3.9 },
          { d: 1, k: "model", name: "chat model-a", t0: 3.9, t1: 5.6 },
          { d: 1, k: "tool", name: "execute_tool get_policy", t0: 5.6, t1: 6.0 },
          { d: 1, k: "model", name: "chat model-a", t0: 6.0, t1: 9.2 },
        ],
      },
      {
        title: "第 2 轮：用户选定一班，确认改签费",
        spans: [
          { d: 0, k: "agent", name: "invoke_agent 旅行助手", t0: 0, t1: 6.5 },
          { d: 1, k: "model", name: "chat model-a", t0: 0, t1: 1.5 },
          { d: 1, k: "tool", name: "execute_tool change_booking", t0: 1.5, t1: 4.1, note: "状态引用：订单 T-60231 第 3 版，扣款 120 元" },
          { d: 1, k: "model", name: "chat model-a", t0: 4.1, t1: 6.5 },
        ],
        evals: [
          "gen_ai.evaluation.result：代码检查“改签费合规”，pass",
          "gen_ai.evaluation.result：评审模型对整个会话的评分“答复符合政策”，pass；只在会话被抽中时有；挂在最后一轮上、带评分器版本 j-3，都是本书的做法",
        ],
      },
    ] as Turn[],
    describe: "旅行助手在生产环境里的一次 agent 会话，画成两条 trace 的 span。会话没有自己的 span，两轮共用同一个 gen_ai.conversation.id。本章的设计里每一轮是一条 trace：一个 invoke_agent span，下面依次是模型调用（chat 加模型名，model-a 为说明而设）和工具调用 execute_tool：第 1 轮查订单、查航班、查政策，第 2 轮调用 change_booking 改签，这个 span 记下订单与版本的引用。最后一轮挂着两个评分事件：代码检查对每个会话都有，评审模型对整个会话的评分只在会话被抽中时有；把它挂在最后一轮上是本书的做法，约定里没有会话的 span。消息内容不记在 span 上，另存一处，span 上只记引用。时间、版本和编号为说明而设。",
  },
  en: {
    session: "One agent session",
    conv: "both turns share gen_ai.conversation.id = c-7f3a; the session has no span of its own; one trace per turn is this chapter's design",
    versions: "every span carries version columns: agent v2.3.1, model snapshot, prompt v14, tool definitions v7",
    axis: "seconds from the start of the turn",
    content: "message content (gen_ai.input.messages and others) is not recorded by default; when it is, it goes elsewhere under its own access rules and the span keeps a reference",
    legendAgent: "invoke_agent: a turn", legendModel: "chat: model call", legendTool: "execute_tool: tool call", legendEval: "grade event",
    turns: [
      {
        title: "Turn 1: the user wants to move tomorrow's flight to Chengdu to the day after",
        spans: [
          { d: 0, k: "agent", name: "invoke_agent travel_assistant", t0: 0, t1: 9.2 },
          { d: 1, k: "model", name: "chat model-a", t0: 0, t1: 1.8 },
          { d: 1, k: "tool", name: "execute_tool get_order", t0: 1.8, t1: 2.3 },
          { d: 1, k: "tool", name: "execute_tool search_flights", t0: 2.3, t1: 3.9 },
          { d: 1, k: "model", name: "chat model-a", t0: 3.9, t1: 5.6 },
          { d: 1, k: "tool", name: "execute_tool get_policy", t0: 5.6, t1: 6.0 },
          { d: 1, k: "model", name: "chat model-a", t0: 6.0, t1: 9.2 },
        ],
      },
      {
        title: "Turn 2: the user picks a flight and accepts the change fee",
        spans: [
          { d: 0, k: "agent", name: "invoke_agent travel_assistant", t0: 0, t1: 6.5 },
          { d: 1, k: "model", name: "chat model-a", t0: 0, t1: 1.5 },
          { d: 1, k: "tool", name: "execute_tool change_booking", t0: 1.5, t1: 4.1, note: "state reference: order T-60231 version 3, charged 120 yuan" },
          { d: 1, k: "model", name: "chat model-a", t0: 4.1, t1: 6.5 },
        ],
        evals: [
          "gen_ai.evaluation.result: code check \"change fee within policy\", pass",
          "gen_ai.evaluation.result: the judge model's grade of the whole session, \"reply follows policy\", pass; present only when the session was sampled; hanging it on the last turn and the grader version j-3 are the book's choices",
        ],
      },
    ] as Turn[],
    describe: "One agent session of the travel assistant in production, drawn as the spans of two traces. The session has no span of its own; both turns share one gen_ai.conversation.id. In this chapter's design each turn is one trace: an invoke_agent span with the model calls (chat plus the model name; model-a is constructed) and tool calls (execute_tool) under it in order: turn 1 looks up the order, the flights and the policy; turn 2 calls change_booking, and that span records a reference to the order and its version. The last turn carries two grade events: the code check exists for every session, the judge's grade of the whole session only when the session was sampled; hanging it on the last turn is the book's choice, since the convention has no session span. Message content is not on the spans; it is stored elsewhere and the spans keep a reference. Times, versions and ids are constructed for the illustration.",
  },
};

const flat = (o: Record<string, unknown>): Record<string, string> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;
const labels = { zh: flat(T.zh), en: flat(T.en) };

type P = Record<string, never>;

const MONO = "var(--font-mono)";
const NARROW = 560;
const T_MAX = 10;
const ROW = 20; // a row on a wide column
const ROW_N = 34; // a row on a phone: the name, then the bar
const BAR = 11;
const LH = 15;

function monoWidth(s: string, size: number): number {
  let w = 0;
  for (const ch of s) w += /[⺀-鿿　-〿＀-￯“”]/.test(ch) ? size : size * 0.64;
  return w;
}

function barStyle(k: Kind): Record<string, string | number> {
  if (k === "agent") return { fill: R.sutSoft, stroke: R.sut, "stroke-width": 1.2 };
  if (k === "model") return { fill: R.sut, stroke: "none" };
  return { fill: R.env, stroke: "none" };
}

// Lines of small text at x, wrapped to w; returns markup and the height taken.
function para(s: string, x: number, y: number, w: number, a: Record<string, string | number> = {}): { svg: string; h: number } {
  const lines = wrap(s, w, TYPE.small);
  return { svg: lines.map((ln, i) => text(x, y + 11 + i * LH, ln, { "font-size": TYPE.small, ...a })).join(""), h: lines.length * LH + 4 };
}

function render(st: State<P>, lang: Lang): string {
  const L = T[lang];
  const W = st.w;
  const narrow = W < NARROW;
  const pad = 8;
  const out: string[] = [];
  let y = 4;

  // The session: its name, the shared id, the version columns.
  out.push(text(pad, y + 13, L.session, { "font-size": TYPE.label, class: "fig-t-strong" }));
  y += 22;
  for (const s of [L.conv, L.versions]) { const p = para(s, pad, y, W - 2 * pad, { class: "fig-t-muted" }); out.push(p.svg); y += p.h; }
  y += 4;

  // Legend: one swatch per kind of span, and the grade event's diamond.
  const items: Array<[string, Record<string, string | number> | "eval"]> = [
    [L.legendAgent, barStyle("agent")], [L.legendModel, barStyle("model")], [L.legendTool, barStyle("tool")], [L.legendEval, "eval"],
  ];
  let lx = pad;
  for (const [s, sty] of items) {
    const w = 22 + monoWidth(s, TYPE.small) + 14;
    if (lx > pad && lx + w > W - pad) { lx = pad; y += 18; }
    if (sty === "eval") out.push(diamond(lx + 8, y + 7, R.grader));
    else out.push(el("rect", { x: lx, y: y + 2, width: 16, height: BAR - 1, rx: 2, ...sty }));
    out.push(text(lx + 22, y + 11, s, { "font-size": TYPE.small, "font-family": MONO }));
    lx += w;
  }
  y += 24;

  // The bar area and its time scale, shared by both turns.
  const nameW = narrow ? 0 : Math.max(...L.turns.flatMap((t) => t.spans.map((s) => s.d * 12 + monoWidth(s.name, TYPE.small)))) + 12;
  const x0 = pad + nameW, x1 = W - pad - 10;
  const sx = (t: number) => x0 + (t / T_MAX) * (x1 - x0);
  const ticks = [0, 2, 4, 6, 8, 10];
  out.push(text(narrow ? pad : x0, y + 10, L.axis, { "font-size": TYPE.small, class: "fig-t-muted" }));
  y += 16;
  // Tick labels, a gap, then short ticks up from the axis line (they never reach a digit).
  for (const t of ticks) out.push(text(sx(t), y + 10, String(t), { "font-size": TYPE.small, "text-anchor": "middle", class: "fig-t-num fig-t-muted" }));
  y += 19;
  out.push(el("line", { x1: x0, y1: y, x2: x1, y2: y, stroke: C.rule, "stroke-width": 1 }));
  for (const t of ticks) out.push(el("line", { x1: sx(t), y1: y - 4, x2: sx(t), y2: y, stroke: C.rule, "stroke-width": 1 }));
  y += 8;

  for (const turn of L.turns) {
    const hd = wrap(turn.title, W - 2 * pad, TYPE.small, true);
    hd.forEach((ln, i) => out.push(text(pad, y + 11 + i * LH, ln, { "font-size": TYPE.small, class: "fig-t-strong" })));
    y += hd.length * LH + 6;
    const top = y;
    const rows: string[] = [];
    const grid: string[] = [];
    for (const s of turn.spans) {
      const indent = s.d * 12;
      // Light gridlines behind this row's bar (wide only: on a phone the names sit in the
      // bar area). They stop at the row, so none runs through a note under it.
      const gEnd = s.note ? y + (ROW + BAR) / 2 + 1 : y + ROW;
      if (!narrow) for (const t of ticks.slice(1)) grid.push(el("line", { x1: sx(t), y1: y, x2: sx(t), y2: gEnd, stroke: C.grid, "stroke-width": 1 }));
      const by = narrow ? y + 17 : y + (ROW - BAR) / 2;
      if (narrow) rows.push(text(pad + indent, y + 11, s.name, { "font-size": TYPE.small, "font-family": MONO }));
      else rows.push(text(pad + indent, y + 14, s.name, { "font-size": TYPE.small, "font-family": MONO }));
      rows.push(el("rect", { x: sx(s.t0), y: by, width: Math.max(2, sx(s.t1) - sx(s.t0)), height: BAR, rx: 2, ...barStyle(s.k) }));
      y += narrow ? ROW_N : ROW;
      if (s.note) {
        const nx = narrow ? pad + 12 : sx(s.t0);
        const p = para(s.note, nx, y - 4, x1 - nx, { fill: R.env });
        rows.push(p.svg);
        y += p.h;
      }
    }
    out.push(...grid, ...rows);
    if (turn.evals) {
      // The grade events hang on the turn's invoke_agent span: a diamond at its end.
      const agent = turn.spans[0];
      const ay = narrow ? top + 17 + BAR / 2 : top + ROW / 2;
      out.push(diamond(sx(agent.t1) + 7, ay, R.grader));
      y += 2;
      for (const s of turn.evals) {
        out.push(diamond(pad + 5, y + 7, R.grader));
        const p = para(s, pad + 16, y - 1, W - 2 * pad - 16, { fill: R.grader });
        out.push(p.svg);
        y += p.h;
      }
    }
    y += 10;
  }
  const p = para(L.content, pad, y, W - 2 * pad, { class: "fig-t-muted" });
  out.push(p.svg);
  y += p.h + 4;
  return svg(W, Math.ceil(y), L.describe, g({}, ...out));
}

function diamond(cx: number, cy: number, color: string): string {
  const r = 5;
  return el("path", { d: `M${cx},${cy - r}L${cx + r},${cy}L${cx},${cy + r}L${cx - r},${cy}Z`, fill: color });
}

export default defineFigure({
  name: "c37-spans",
  title: { en: "The spans of one agent session", zh: "一次 agent 会话的 span" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (_st, lang) => T[lang].describe,
});
