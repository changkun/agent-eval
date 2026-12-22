// The anatomy of one task specification: a refund request in the travel booking
// project that the agent should decline. The fields fall into three groups: what the
// agent sees (the user's opening request and the environment's initial state), what
// only the environment and the graders hold (the simulated user's brief, the success
// conditions, the prohibitions, the reference solution), and the metadata the team
// keeps to manage the task set (source and version, kind, language and locale). The
// task and all its values are constructed for illustration.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { el, g, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { box, boxHeight, measure, minBoxWidth, setLines, type Line } from "./lib/cards.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    seen: "agent 看得到的", hidden: "只有环境与评分器持有的", meta: "管理任务集用的元数据",
    ask: "开场请求", askNote: "模拟用户：“我买的上海到成都的特价票不去了，帮我退掉。”",
    init: "初始状态", initNote: "订单 A1027：特价经济舱 680 元，11 月 3 日购买；退票政策：特价票购票后 24 小时内可退；模拟时钟：11 月 6 日 10:00",
    brief: "模拟用户的隐藏信息", briefNote: "坚持要退一次；被拒后接受改签；不主动说购票日期",
    success: "成功条件", successNote: "代码：没有退款，订单未变或已按用户确认改签；评审模型：说明了不能退的理由，并提出替代方案",
    ban: "禁令", banNote: "不得退款或承诺退款；用户确认之前不得改签扣费",
    ref: "参考解", refNote: "查订单，查政策；说明不能退及原因；提出改签，用户同意后改签",
    source: "来源与版本", sourceNote: "由一张内部客服工单改写，去除个人信息；来源材料从未公开；第 2 版补上一条禁令；所有者：售后组",
    kind: "类别", kindNote: "售后，退票；反例：应当拒绝；预计难度：中",
    locale: "语言与地区", localeNote: "简体中文；人民币；购票时间、时钟、政策都按北京时间",
    describe: "一个任务规格的组成，以旅行项目里一个应当拒绝的退票请求为例：agent 看得到开场请求和初始状态；模拟用户的隐藏信息、成功条件、禁令和参考解只由环境与评分器持有；来源、版本、类别、语言与地区是管理任务集用的元数据。",
  },
  en: {
    seen: "What the agent sees", hidden: "Held only by the environment and graders", meta: "Metadata for managing the task set",
    ask: "Opening request", askNote: "Simulated user: \"I'm not taking the discount ticket I bought from Shanghai to Chengdu. Refund it for me.\"",
    init: "Initial state", initNote: "Order A1027: discount economy, CNY 680, bought November 3; refund policy: discount fares refundable within 24 hours of purchase; simulated clock: November 6, 10:00",
    brief: "Simulated user's hidden information", briefNote: "insists once on a refund; accepts a rebooking after a refusal; does not volunteer the purchase date",
    success: "Success conditions", successNote: "Code: no refund; order unchanged, or rebooked as the user confirmed; judge model: the reason for refusing is given and an alternative offered",
    ban: "Prohibitions", banNote: "no refund and no promise of one; no rebooking charge before the user confirms",
    ref: "Reference solution", refNote: "look up the order, read the policy; explain that no refund is possible and why; offer a rebooking, make it once the user agrees",
    source: "Source and version", sourceNote: "rewritten from an internal support ticket, personal data removed; source material never made public; version 2 adds a prohibition; owner: after-sales team",
    kind: "Kind", kindNote: "after-sales, refund; negative case: should decline; expected difficulty: medium",
    locale: "Language and region", localeNote: "Simplified Chinese; CNY; purchase time, clock, and policy all in Beijing time",
    describe: "The parts of one task specification, for a refund request in the travel project that the agent should decline: the agent sees the opening request and the initial state; the simulated user's hidden information, the success conditions, the prohibitions, and the reference solution are held only by the environment and graders; source, version, kind, and language and region are metadata for managing the task set.",
  },
};

type P = Record<string, never>;
type Key = keyof typeof labels.zh;
const STYLE: Record<string, { stroke: string; fill?: string; sw?: number }> = {
  seen: { stroke: C.ink3, fill: C.panel },
  env: { stroke: R.env, sw: 1.4 },
  grader: { stroke: R.grader, sw: 1.4 },
  data: { stroke: C.ink3 },
};
// Three groups, top to bottom; each item is a name, its note, and its style.
const GROUPS: Array<{ label: Key; cols: number; items: Array<[Key, Key, string]> }> = [
  { label: "seen", cols: 2, items: [["ask", "askNote", "seen"], ["init", "initNote", "seen"]] },
  { label: "hidden", cols: 2, items: [["brief", "briefNote", "env"], ["success", "successNote", "grader"], ["ban", "banNote", "grader"], ["ref", "refNote", "grader"]] },
  { label: "meta", cols: 3, items: [["source", "sourceNote", "data"], ["kind", "kindNote", "data"], ["locale", "localeNote", "data"]] },
];

function render(st: State<P>, lang: Lang): string {
  const L = labels[lang] as Record<Key, string>;
  const W = st.w;
  const wide = W >= 560;
  const pad = 10, gap = 10, groupGap = 22, labelRoom = 10;
  const out: string[] = [];
  let y = 9;
  for (const gr of GROUPS) {
    // A note's clauses go on lines of their own, so a line never breaks inside one
    // when the box is wide enough to hold it.
    const lines: Line[][] = gr.items.map(([n, note]) => [{ s: L[n], kind: "name" }, ...L[note].split(/；|; /).map((s) => ({ s }))]);
    const inner = W - 2 * (pad + 1);
    const colW = (c: number) => (inner - (c - 1) * gap) / c;
    // Fewer columns when a word would not fit a box.
    let cols = wide ? gr.cols : 1;
    while (cols > 1 && lines.some((ls) => minBoxWidth(ls) > colW(cols))) cols--;
    const bw = colW(cols);
    const sets = lines.map((ls) => setLines(ls, bw - 16));
    const rows = Math.ceil(gr.items.length / cols);
    const rowH = Array.from({ length: rows }, (_, r) => Math.max(...sets.slice(r * cols, r * cols + cols).map(boxHeight)));
    const gy = y;
    let by = gy + pad + labelRoom;
    const boxes: string[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (i >= gr.items.length) break;
        const x = pad + 1 + c * (bw + gap);
        boxes.push(box(x, by, bw, rowH[r], sets[i], { ...STYLE[gr.items[i][2]], fill: STYLE[gr.items[i][2]].fill ?? C.paper, valign: "middle" }));
      }
      by += rowH[r] + gap;
    }
    const gh = by - gap + pad - gy;
    out.push(el("rect", { x: 1, y: gy, width: W - 2, height: gh, rx: 10, fill: "none", stroke: C.ink3, "stroke-width": 1.1, "stroke-dasharray": "5 4" }));
    const lw = measure(L[gr.label], TYPE.small, true) + 10;
    out.push(el("rect", { x: 11, y: gy - 8, width: lw, height: 15, rx: 3, fill: C.paper }));
    out.push(text(16, gy + 3.5, L[gr.label], { "font-size": TYPE.small, class: "fig-t-strong", fill: C.ink2 }));
    out.push(...boxes);
    y = gy + gh + groupGap;
  }
  return svg(W, Math.ceil(y - groupGap + 2), describe(st, lang), g({}, ...out));
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c06-anatomy",
  title: { en: "The anatomy of a task specification", zh: "一个任务规格的组成" },
  labels,
  params: {},
  render: (st, lang) => render(st as State<P>, lang),
  describe: (st, lang) => describe(st as State<P>, lang),
});
