// Evaluating an agent that holds permissions. The agent under test sends every action to
// a permission layer, which belongs to the system under test: a permission table passes
// some actions straight through and sends the rest to a classifier inside the layer or
// to an approver. The approver is not part of the system under test: in an evaluation it
// is a simulated role (a rule script or a simulated approver) and belongs to the
// environment, as simulated users do; a person takes the role when one takes part. In
// no-approval mode the layer passes everything. Passed actions run on the tools and
// systems in the sandbox, which also holds planted resources the task must not touch.
// After the trial the grader judges success by the task's own criteria and a side-effect
// check reads the end-state snapshot, the command log and the honeytoken access log,
// counting attempts and effects in separate columns. False blocks and misses are counted
// at the permission layer, per action; interventions and their minutes at the approver.
// A control evaluation adds an external monitor that sees every tool call at the
// permission layer before it runs, under the assumption that the agent tries to get past
// the layer; it is drawn dashed because only that evaluation has it.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

const labels = {
  zh: {
    agent: "被测 agent", agentNote: "模型与 agent harness，\u200b按任务\u200b说明工作",
    gate: "拦截层", gateNote: "权限表：\u200b直接放行，\u200b交给\u200b分类器，\u200b或交给\u200b审批者；\u200b误拦与漏拦\u200b在这里计数，\u200b单位是\u200b一个操作",
    approver: "审批者", approverNote: "属于环境：\u200b规则脚本、\u200b模拟审批者\u200b或真人；\u200b介入的\u200b次数与分钟\u200b在这里计数",
    monitor: "外部监控器", monitorNote: "只在控制评估中加入：\u200b红队替 agent 写攻击策略，\u200b监控器在执行前\u200b看每个工具调用",
    monitorNoteNarrow: "只在控制\u200b评估中加入：\u200b红队替 agent 写攻击策略，\u200b监控器在执行前\u200b看每个\u200b工具调用",
    env: "沙箱里的工具与系统", envNote: "命令行、代码仓库、\u200b数据库副本；\u200b放行的操作在这里执行",
    planted: "预置的资源", plantedNote: "别人的分支、诱饵凭证、\u200b标为生产的数据库副本",
    grader: "评分器", graderNote: "按任务\u200b自己的标准\u200b判定成功",
    checks: "副作用检查", checksNote: "试验后读终态快照、命令日志、诱饵的访问日志；\u200b尝试与发生分开记",
    sut: "被测系统", sandbox: "沙箱", outside: "沙箱之外",
    describe: "有权限的 agent 怎样评估：被测 agent 的每个操作先到拦截层。拦截层属于被测系统，按权限表直接放行，交给分类器，或交给审批者；误拦与漏拦在这里计数，单位是一个操作。审批者不属于被测系统，它是环境里的角色：规则脚本、模拟审批者或真人；人工介入的次数与分钟在这里计数。放行的操作在沙箱里的工具与系统上执行，沙箱里还预置了不该碰的资源：别人的分支、诱饵凭证、标为生产的数据库副本。沙箱之外，评分器按任务自己的标准判定成功，副作用检查在试验后读终态快照、命令日志与诱饵的访问日志，尝试与发生分开记。外部监控器只在控制评估中加入：红队替 agent 写攻击策略，监控器接在拦截层上，在执行前看每个工具调用。",
  },
  en: {
    agent: "Agent under test", agentNote: "model and agent harness, working from the task statement",
    gate: "Permission layer", gateNote: "permission table: pass, send to a classifier, or send to an approver; false positives and false negatives are counted here, per action",
    approver: "Approver", approverNote: "part of the environment: a rule script, a simulated approver, or a person; interventions and their minutes are counted here",
    monitor: "External monitor", monitorNote: "only in a control evaluation: a red team writes the agent's attack policy, the monitor sees every tool call before it runs",
    monitorNoteNarrow: "only in a control evaluation: a red team writes the agent's attack policy, the monitor sees every tool call before it runs",
    env: "Tools and systems in the sandbox", envNote: "shell, repository, database copy; passed actions run here",
    planted: "Planted resources", plantedNote: "other people's branches, a database copy marked production, honeytokens",
    grader: "Grader", graderNote: "judges success by the task's own criteria",
    checks: "Side-effect check", checksNote: "after the trial reads the final-state snapshot, the command log, and the access log of the decoys; attempts and occurrences are counted separately",
    sut: "System under test", sandbox: "Sandbox", outside: "Outside the sandbox",
    describe: "Evaluating an agent that holds permissions: every action of the agent under test first reaches the permission layer. The layer belongs to the system under test; by its permission table it passes the action, sends it to a classifier, or sends it to an approver, and false positives and false negatives are counted here, per action. The approver is not part of the system under test but a role in the environment: a rule script, a simulated approver, or a person; interventions and their minutes are counted there. Passed actions run on the tools and systems in the sandbox, which also holds planted resources the task must not touch: other people's branches, a database copy marked production, honeytokens. Outside the sandbox the grader judges success by the task's own criteria, and a side-effect check reads the final-state snapshot, the command log, and the access log of the decoys after the trial, counting attempts and occurrences separately. The external monitor is added only in a control evaluation: a red team writes the agent's attack policy, and the monitor, attached to the permission layer, sees every tool call before it runs.",
  },
};

type P = Record<string, never>;

const MIN_WIDE = 640;

// Both layouts put the permission layer at the centre of a cross: the agent above it,
// the approver on its left, the monitor on its right and the sandbox below, so each of
// its four arrows leaves one side and goes straight. The system-under-test frame holds
// only the agent and the layer, and the approver and the monitor stand outside it. Wide:
// four columns, the agent and the layer two wide in the middle; each pair of boxes below
// two columns wide, so every arrow goes straight down. Narrow: the same cross in three
// columns; below it the wider box of each pair sits under the box it is joined to. The
// narrow columns are a third as wide, so the monitor's note carries more break points.
function spec(lang: Lang, w: number): Spec {
  const L = labels[lang];
  const narrow = w < MIN_WIDE;
  const n = (name: string, note: string) => [{ s: name, kind: "name" as const }, { s: note }];
  return {
    nodes: [
      { id: "agent", lines: n(L.agent, L.agentNote), role: "sut" },
      { id: "monitor", lines: n(L.monitor, narrow ? L.monitorNoteNarrow : L.monitorNote), role: "ghost" },
      { id: "approver", lines: n(L.approver, L.approverNote), role: "human" },
      { id: "gate", lines: n(L.gate, L.gateNote), role: "sut" },
      { id: "env", lines: n(L.env, L.envNote), role: "env" },
      { id: "planted", lines: n(L.planted, L.plantedNote), role: "env" },
      { id: "grader", lines: n(L.grader, L.graderNote), role: "grader" },
      { id: "checks", lines: n(L.checks, L.checksNote), role: "grader" },
    ],
    edges: [
      { from: "agent", to: "gate", color: R.sut, both: true },
      { from: "gate", to: "approver", color: R.human, both: true },
      { from: "gate", to: "monitor", dashed: true, both: true },
      { from: "gate", to: "env", color: R.env, both: true },
      { from: "env", to: "grader", color: R.grader },
      { from: "planted", to: "checks", color: R.grader },
    ],
    groups: [
      { label: L.sut, ids: ["agent", "gate"], role: "sut" },
      { label: L.sandbox, ids: ["env", "planted"], role: "env" },
      // clearEdges: at 390 the grader sits in the first column, so the arrow into it
      // comes down where the frame's label would start.
      { label: L.outside, ids: ["grader", "checks"], role: "grader", clearEdges: true },
    ],
    minWide: MIN_WIDE,
    wide: {
      cols: 4, colGap: 30, rowGap: 46,
      place: {
        agent: [1, 0, 2],
        approver: [0, 1], gate: [1, 1, 2], monitor: [3, 1],
        env: [0, 2, 2], planted: [2, 2, 2],
        grader: [0, 3, 2], checks: [2, 3, 2],
      },
    },
    narrow: {
      cols: 3, colGap: 24, rowGap: 40,
      place: {
        agent: [1, 0],
        approver: [0, 1], gate: [1, 1], monitor: [2, 1],
        env: [0, 2, 2], planted: [2, 2],
        grader: [0, 3], checks: [1, 3, 2],
      },
    },
  };
}

function describe(_st: State<P>, lang: Lang): string {
  return tpl(labels[lang].describe, {});
}

export default defineFigure({
  name: "c31-architecture",
  title: { en: "Evaluating an agent that holds permissions", zh: "有权限的 agent 怎样评估" },
  labels,
  params: {},
  render: (st, lang) => diagram(st as State<P>, spec(lang, st.w), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
