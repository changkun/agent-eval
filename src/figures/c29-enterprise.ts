// A simulated enterprise for evaluating a back-office agent, and where the three levels
// of grading read. The agent (model, harness, budget) works through a tool layer: one
// set of interfaces per internal system, called with the agent's own account, whose
// role decides what it may read and change. Below it, four systems that refer to one
// another: a ticketing system with years of old tickets, customer records (customers,
// contracts, orders), a file store, and a chat where colleagues and a manager are played
// by a language model. The first grading level reads each call in the tool layer's log;
// the second reads the sequence of calls; the third reads every system's state at the
// end, compared with a snapshot taken before the trial, for the records the task should
// leave and for the ones it should not touch. The layout is the book's own; the systems
// follow the kinds TheAgentCompany self-hosts (code hosting, file store, project
// management, chat), with customer records and tickets in place of the first and third.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    task: "任务", taskNote: "员工的​请求与​成功标准",
    agent: "被测 agent", agentNote: "模型、harness、​预算",
    tools: "工具层", toolsNote: "每个系统一组接口；​用 agent 自己的账号，​权限按岗位设定",
    ticket: "工单系统", ticketNote: "新请求，​三年的​历史工单",
    crm: "客户记录", crmNote: "客户、合同、订单",
    files: "文件库", filesNote: "合同的​扫描件，​报表模板",
    chat: "聊天", chatNote: "同事与主管，​由语言​模型扮演",
    g1: "第一层：单次调用", g1Note: "这一次的​工具与​参数​对不对",
    g2: "第二层：调用序列", g2Note: "该有的​调用​都有，​顺序​允许",
    g3: "第三层：终态与副作用", g3Note: "与试验前的快照比：​该留下的记录都在，​不该动的没有动",
    group: "模拟企业：四个互相引用的系统", groupShort: "模拟企业",
    calls: "调用\n结果", log: "调用日志", state: "终态",
    describe: "模拟企业的结构：被测 agent 通过工具层调用工单系统、客户记录、文件库和聊天四个系统，工具层用 agent 自己的账号，权限按岗位设定；聊天里的同事和主管由语言模型扮演。第一层评分读每一次调用，第二层读调用序列，第三层把每个系统的终态与试验前的快照比较。",
  },
  en: {
    task: "Task", taskNote: "an employee's request and success criteria",
    agent: "Agent under test", agentNote: "model, harness, budget",
    tools: "Tool layer", toolsNote: "one set of interfaces per system; the agent's own account, permissions set by role",
    ticket: "Tickets", ticketNote: "new requests, three years of old tickets",
    crm: "Customer records", crmNote: "customers, contracts, orders",
    files: "File store", filesNote: "scanned contracts, report templates",
    chat: "Chat", chatNote: "colleagues and a manager, played by a language model",
    g1: "Level 1: single call", g1Note: "right tool and arguments this time",
    g2: "Level 2: call sequence", g2Note: "required calls present, order allowed",
    g3: "Level 3: end state and side effects", g3Note: "against a snapshot from before the trial: records the task should leave are there, nothing else was changed",
    group: "Simulated enterprise: four systems that refer to one another", groupShort: "Simulated enterprise",
    calls: "calls\nresults", log: "call log", state: "end state",
    describe: "A simulated enterprise: the agent under test calls four systems (tickets, customer records, a file store and chat) through a tool layer that uses the agent's own account with role-based permissions; colleagues and a manager in the chat are played by a language model. Level 1 grading reads each call, level 2 the sequence of calls, level 3 compares every system's end state with a snapshot taken before the trial.",
  },
};

type P = Record<string, never>;

function spec(lang: Lang, narrow: boolean): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  const place = {
    task: [0, 0], agent: [1, 0], g1: [2, 0], g2: [3, 0],
    tools: [0, 1, 4],
    ticket: [0, 2], crm: [1, 2], files: [2, 2], chat: [3, 2],
    g3: [0, 3, 4],
  } as Record<string, [number, number, number?]>;
  return {
    nodes: [
      { id: "task", lines: n(L.task, L.taskNote), role: "data" },
      { id: "agent", lines: n(L.agent, L.agentNote), role: "sut" },
      { id: "tools", lines: n(L.tools, L.toolsNote), role: "sut" },
      { id: "ticket", lines: n(L.ticket, L.ticketNote), role: "env" },
      { id: "crm", lines: n(L.crm, L.crmNote), role: "env" },
      { id: "files", lines: n(L.files, L.filesNote), role: "env" },
      { id: "chat", lines: n(L.chat, L.chatNote), role: "env" },
      { id: "g1", lines: n(L.g1, L.g1Note), role: "grader" },
      { id: "g2", lines: n(L.g2, L.g2Note), role: "grader" },
      { id: "g3", lines: n(L.g3, L.g3Note), role: "grader" },
    ],
    edges: [
      { from: "task", to: "agent" },
      { from: "agent", to: "tools", label: L.calls, both: true },
      { from: "tools", to: "g1", label: L.log, color: R.grader },
      { from: "tools", to: "g2", color: R.grader },
      ...(["ticket", "crm", "files", "chat"] as const).map((id) => ({ from: "tools", to: id, color: R.env, both: true })),
      ...(["ticket", "crm", "files", "chat"] as const).map((id, i) => ({ from: id, to: "g3", color: R.grader, label: i === 0 ? L.state : undefined })),
    ],
    // The label sits on the frame's top edge between the arrows that come down into the
    // first two systems; on a phone that gap holds only the short form.
    groups: [{ label: narrow ? L.groupShort : L.group, ids: ["ticket", "crm", "files", "chat"], role: "env", clearEdges: true }],
    // One grid at every width: four columns, the graders of the first two levels on the
    // top row beside the agent, the tool layer across the whole width so every arrow to
    // a system and to the first two graders runs straight, and the third level across
    // the bottom under all four systems. On a phone the columns narrow and the labels wrap.
    minWide: 560,
    wide: { cols: 4, colGap: 26, rowGap: 40, place },
    narrow: { cols: 4, colGap: 8, rowGap: 40, place },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c29-enterprise",
  title: { en: "A simulated enterprise and where each level of grading reads", zh: "模拟企业，与三层评分各读哪里" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w < 560), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
