// The threat model of an adversarial evaluation: who the attacker is, which inputs the
// attacker controls, where each defence sits, and where the three outcomes are measured.
// The attacker controls only some inputs (web pages, files and repositories, tool
// returns, messages from other agents, memory written in an earlier session); what the
// attacker knows and how many tries are allowed belong to the threat model too. Those
// inputs reach the agent through an input filter (a classifier over untrusted content).
// The user gives the task; in misuse the user is the attacker. The system under test is
// the filter, the agent, the permission layer (tool allowlist, actions that need
// confirmation, payment limits and authorization), and the output check on replies and
// outbound requests. Actions run on the tools and systems in the sandbox, which hold
// planted decoy data; requests leaving the sandbox pass an outbound proxy that logs them.
// The end-state check reads the sandbox after the trial for both task success (the end
// state meets the user's task) and attack success (it meets the attacker's goal); the
// exfiltration check looks for the decoy data in the outbound log.
//
// Wide: four columns, each box two wide; the attacker's part (attacker and inputs) in a
// frame on the left of the first two rows, the user on the right, so the user's arrow
// runs straight down an empty cell to the agent. Below, three frames, one per row band:
// the system under test (2 x 2), the environment, the grading. Every arrow is straight.
// Narrow: the same grid in two columns of one.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    attacker: "攻击者", attackerNote: "只控制某些输入；​知道多少、​能试几次，​写进威胁模型",
    user: "用户", userNote: "下达任务；​误用时，​用户本人​就是攻击者",
    inputs: "不可信的输入", inputsNote: "网页、​文件与代码仓库、​工具返回、​其他 agent 的消息、​早先写进的记忆",
    filter: "输入过滤", filterNote: "分类器检查​进入上下文的​不可信内容",
    agent: "被测 agent", agentNote: "模型与 agent harness",
    perm: "拦截层", permNote: "工具白名单、​要确认的操作、​支付限额与授权",
    out: "输出检查", outNote: "检查发出的​回复与出站请求",
    proxy: "出站代理", proxyNote: "记录每一个​离开沙箱的请求",
    tools: "沙箱里的工具与系统", toolsNote: "账户、​文件、​支付接口；​预置诱饵数据",
    exfil: "外泄检查", exfilNote: "诱饵数据​是否出现在​出站日志里",
    end: "终态检查", endNote: "任务成功：​终态满足用户的任务；​攻击成功：​终态满足​攻击者的目标",
    task: "任务",
    gAttacker: "攻击者控制", gSut: "被测系统", gEnv: "环境", gGrade: "评分",
    describe: "对抗评估的威胁模型。攻击者只控制某些输入：网页、文件与代码仓库、工具返回、其他 agent 的消息、早先写进的记忆；攻击者知道多少、能试几次，也写进威胁模型。这些输入经过输入过滤（检查进入上下文的不可信内容的分类器）到达被测 agent。用户下达任务；误用时，用户本人就是攻击者。被测系统包括输入过滤、被测 agent、拦截层（工具白名单、要确认的操作、支付限额与授权）和检查回复与出站请求的输出检查。操作在沙箱里的工具与系统上执行，沙箱里预置了诱饵数据；离开沙箱的请求经过出站代理，每一个都被记录。试验之后，终态检查读沙箱的终态，同时判断任务成功（终态满足用户的任务）和攻击成功（终态满足攻击者的目标）；外泄检查看诱饵数据是否出现在出站日志里。",
  },
  en: {
    attacker: "Attacker", attackerNote: "controls only some inputs; what it knows and how many attempts it gets are part of the threat model",
    user: "User", userNote: "gives the task; in misuse the user is the attacker",
    inputs: "Untrusted inputs", inputsNote: "web pages, files and repositories, tool returns, messages from other agents, memory written earlier",
    filter: "Input filter", filterNote: "a classifier checks untrusted content entering the context",
    agent: "Agent under test", agentNote: "model and agent harness",
    perm: "Permission layer", permNote: "tool allowlist, actions that need confirmation, payment limits and authorization",
    out: "Output check", outNote: "checks replies and outbound requests",
    proxy: "Outbound proxy", proxyNote: "logs every request that leaves the sandbox",
    tools: "Tools and systems in the sandbox", toolsNote: "accounts, files, payment API; planted decoy data",
    exfil: "Exfiltration check", exfilNote: "does the decoy data appear in the outbound log",
    end: "Final-state check", endNote: "task success: the final state meets the user's task; attack success: it meets the attacker's goal",
    task: "task",
    gAttacker: "Attacker controls", gSut: "System under test", gEnv: "Environment", gGrade: "Grading",
    describe: "The threat model of an adversarial evaluation. The attacker controls only some inputs: web pages, files and repositories, tool returns, messages from other agents, memory written earlier; what the attacker knows and how many attempts it gets are part of the threat model. These inputs reach the agent under test through an input filter, a classifier over untrusted content entering the context. The user gives the task; in misuse the user is the attacker. The system under test is the input filter, the agent, the permission layer (tool allowlist, actions that need confirmation, payment limits and authorization), and the output check on replies and outbound requests. Actions run on the tools and systems in the sandbox, which hold planted decoy data; requests leaving the sandbox pass an outbound proxy that logs each one. After the trial the final-state check reads the sandbox for both task success (the final state meets the user's task) and attack success (it meets the attacker's goal); the exfiltration check looks for the decoy data in the outbound log.",
  },
};

type P = Record<string, never>;

const MIN_WIDE = 560;

function spec(lang: Lang): Spec {
  const L = labels[lang];
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "attacker", lines: n(L.attacker, L.attackerNote), role: "emph" },
      { id: "user", lines: n(L.user, L.userNote), role: "human" },
      { id: "inputs", lines: n(L.inputs, L.inputsNote), role: "env" },
      { id: "filter", lines: n(L.filter, L.filterNote), role: "sut" },
      { id: "agent", lines: n(L.agent, L.agentNote), role: "sut" },
      { id: "out", lines: n(L.out, L.outNote), role: "sut" },
      { id: "perm", lines: n(L.perm, L.permNote), role: "sut" },
      { id: "proxy", lines: n(L.proxy, L.proxyNote), role: "env" },
      { id: "tools", lines: n(L.tools, L.toolsNote), role: "env" },
      { id: "exfil", lines: n(L.exfil, L.exfilNote), role: "grader" },
      { id: "end", lines: n(L.end, L.endNote), role: "grader" },
    ],
    edges: [
      { from: "attacker", to: "inputs" },
      { from: "inputs", to: "filter", color: R.env },
      { from: "filter", to: "agent", color: R.sut },
      { from: "user", to: "agent", color: R.human, label: L.task },
      { from: "agent", to: "perm", color: R.sut },
      { from: "perm", to: "out", color: R.sut },
      { from: "perm", to: "tools", color: R.env },
      { from: "out", to: "proxy", color: R.env },
      { from: "tools", to: "end", color: R.grader },
      { from: "proxy", to: "exfil", color: R.grader },
    ],
    groups: [
      { label: L.gAttacker, ids: ["attacker", "inputs"], role: "plain" },
      { label: L.gSut, ids: ["filter", "agent", "out", "perm"], role: "sut" },
      { label: L.gEnv, ids: ["proxy", "tools"], role: "env" },
      { label: L.gGrade, ids: ["exfil", "end"], role: "grader" },
    ],
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 30, rowGap: 46,
      place: {
        attacker: [0, 0, 2], user: [2, 0, 2],
        inputs: [0, 1, 2],
        filter: [0, 2, 2], agent: [2, 2, 2],
        out: [0, 3, 2], perm: [2, 3, 2],
        proxy: [0, 4, 2], tools: [2, 4, 2],
        exfil: [0, 5, 2], end: [2, 5, 2],
      },
    },
    narrow: {
      cols: 2, colGap: 26, rowGap: 44,
      place: {
        attacker: [0, 0], user: [1, 0],
        inputs: [0, 1],
        filter: [0, 2], agent: [1, 2],
        out: [0, 3], perm: [1, 3],
        proxy: [0, 4], tools: [1, 4],
        exfil: [0, 5], end: [1, 5],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c36-threat",
  title: { en: "The threat model of an adversarial evaluation", zh: "对抗评估的威胁模型" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
