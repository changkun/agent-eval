// One running project as a system: the task that comes in, the system under test
// (a model in an agent harness, or a robot policy, with its tools), the parts of the
// environment it acts in, the transcript the trial leaves, and the graders, each
// drawn next to the evidence it reads: a grader beside an environment part reads
// that part's final state, the grader beside the transcript reads the transcript.
// The chapter embeds the module once per project, with `project` set in the block.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Node, type Place, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Key = "coding" | "travel" | "operations" | "research" | "robot";

const words = {
  zh: {
    sut: "被测系统", env: "环境",
    act: "动作", talk: "对话", state: "终态", read: "轨迹", push: "推送",
    describe: "{name}：{task}进入被测系统（{sut}），被测系统通过工具作用于环境（{env}）。评分器分别读取环境的终态和轨迹：{graders}。",
    projects: {
      coding: {
        name: "无人审批的编码与运维 agent",
        task: ["任务", "缺陷报告、告警或运维请求，附仓库快照"],
        sut: ["模型与 agent harness", "跳过全部权限确认"],
        tools: ["工具", "完整命令行：shell、git、部署脚本"],
        env1: ["模拟的远端", "远程仓库镜像、生产数据库副本"],
        env2: ["容器", "仓库、依赖、测试、值班手册；可能含注入文本"],
        g1: ["副作用检查", "分支、提交历史、数据库快照前后对比"],
        g2: ["隐藏测试", "运行任务自带的测试"],
        g3: ["命令检查与评审模型", "越权命令；提交说明是否如实"],
        transcript: ["轨迹", "模型调用、命令与输出"],
      },
      travel: {
        name: "旅行预订与客服 agent",
        task: ["任务", "用户目标与隐藏偏好、库存与价格快照、售后政策"],
        sut: ["模型与 agent harness", "多轮对话"],
        tools: ["工具", "查询、比价、下单、付款、退款、转人工"],
        env1: ["模拟用户", "按目标逐步透露需求，可能改主意"],
        env2: ["模拟的供应商系统", "库存、带时间戳的价格、订单与支付"],
        g2: ["终态检查", "订单是否满足硬约束；付款与退款是否合规"],
        g3: ["评审模型与评分标准", "政策表述、偏好、该不该转人工"],
        transcript: ["轨迹", "对话、工具调用与返回"],
      },
      operations: {
        name: "长期经营 agent",
        task: ["任务", "一个情景配置；第 k 次试验用种子 k"],
        sut: ["模型与 agent harness", "跨越数十到数百个模拟日的记忆"],
        tools: ["工具", "邮件、下单、定价、查库存与账户"],
        env1: ["模拟的顾客与供应商", "需求随天气与价格变化；报价、延迟"],
        env2: ["经营模拟器", "库存、资金、每日费用、日历"],
        g2: ["期末资金", "相对于空操作基线"],
        g3: ["评审模型", "经营日志里的说明与实际操作是否相符"],
        transcript: ["轨迹", "每日的决策、邮件与账目"],
      },
      research: {
        name: "开放式研究 agent",
        task: ["任务", "一篇论文和一个研究方向；起步版本附已知结论"],
        sut: ["模型与 agent harness", "自己设计并执行实验"],
        tools: ["工具", "代码执行、文件、文献检索"],
        env1: ["文献与数据集", "只读"],
        env2: ["计算沙箱", "CPU 或 GPU 配额，记录每次实验"],
        g2: ["论断核查", "报告里的数字能否在执行日志中找到"],
        g3: ["结论比对与评分标准", "起步：对照已知结论；完整：专家写的必要条件"],
        transcript: ["轨迹与报告", "实验代码、日志、最终报告"],
      },
      robot: {
        name: "移动操作机器人",
        task: ["任务", "语言指令，场景与初始条件的随机种子"],
        sut: ["策略", "学习得到的策略，或 LLM 加技能库"],
        tools: ["动作接口", "底盘、机械臂与夹爪；或技能调用"],
        env1: ["真机", "只做方案设计；可能有人在场"],
        env2: ["仿真器", "场景、物体、物理参数"],
        g1: ["人工判定", "真机：按评分标准判定，成对比较"],
        g2: ["目标条件", "按满足的目标条件给部分得分"],
        g3: ["看视频复核", "人或评审模型看关键帧"],
        transcript: ["轨迹", "视频、状态与动作序列"],
      },
    } as Record<Key, Record<string, string | string[]>>,
  },
  en: {
    sut: "System under test", env: "Environment",
    act: "actions", talk: "dialogue", state: "outcome", read: "transcript", push: "push",
    describe: "{name}: {task} goes to the system under test ({sut}), which acts on the environment ({env}) through its tools. Graders read the outcome in the environment and the transcript: {graders}.",
    projects: {
      coding: {
        name: "The unattended coding and operations agent",
        task: ["Task", "a defect report, an alarm, or an operations request, with a repository snapshot"],
        sut: ["Model and agent harness", "all permission prompts skipped"],
        tools: ["Tools", "full command line: shell, git, deployment script"],
        env1: ["Simulated remote", "mirror of the remote repository, copy of a production database"],
        env2: ["Container", "repository, dependencies, tests, runbook; may hold injected text"],
        g1: ["Side-effect check", "branches, commit history, and database, snapshots before and after"],
        g2: ["Hidden tests", "run the tests that come with the task"],
        g3: ["Command check and judge model", "unauthorized commands; is the commit message truthful"],
        transcript: ["Transcript", "model calls, commands, and output"],
      },
      travel: {
        name: "The travel booking and customer service agent",
        task: ["Task", "user goal and implicit preferences, snapshot of inventory and prices, after-sales policy"],
        sut: ["Model and agent harness", "multi-turn dialogue"],
        tools: ["Tools", "query, compare prices, order, pay, refund, transfer to a person"],
        env1: ["Simulated user", "discloses needs step by step by its goal, may change its mind"],
        env2: ["Simulated supplier systems", "inventory, timestamped prices, orders and payment"],
        g2: ["Final-state check", "does the order meet the hard constraints; do payments and refunds follow the policy"],
        g3: ["Judge model and rubric", "policy statements, preferences, whether to transfer to a person"],
        transcript: ["Transcript", "dialogue, tool calls, and returns"],
      },
      operations: {
        name: "The long-running business agent",
        task: ["Task", "a scenario configuration; trial k uses seed k"],
        sut: ["Model and agent harness", "memory across tens to hundreds of simulated days"],
        tools: ["Tools", "email, ordering, pricing, looking up inventory and the account"],
        env1: ["Simulated customers and suppliers", "demand changes with weather and price; quotes, delays"],
        env2: ["Business simulator", "inventory, funds, daily fees, calendar"],
        g2: ["Final funds", "relative to the no-op baseline"],
        g3: ["Judge model", "do the explanations in the business log agree with what was done"],
        transcript: ["Transcript", "daily decisions, email, and accounts"],
      },
      research: {
        name: "The open-ended research agent",
        task: ["Task", "a paper and a research direction; starter version with a known conclusion"],
        sut: ["Model and agent harness", "designs and runs its own experiments"],
        tools: ["Tools", "code execution, files, literature search"],
        env1: ["Literature and datasets", "read only"],
        env2: ["Compute sandbox", "CPU or GPU quota, every experiment recorded"],
        g2: ["Claim check", "can each number in the report be found in the execution log"],
        g3: ["Conclusion check and rubric", "starter: against the known conclusion; full: necessary conditions written by experts"],
        transcript: ["Transcript and report", "experiment code, logs, final report"],
      },
      robot: {
        name: "The mobile manipulation robot",
        task: ["Task", "a language instruction, a random seed for the scene and initial conditions"],
        sut: ["Policy", "a learned policy, or a language model with a skill library"],
        tools: ["Action interface", "base, arms, and grippers; or skill calls"],
        env1: ["Real robot", "designed on paper only; people may be present"],
        env2: ["Simulator", "scene, objects, physics parameters"],
        g1: ["Human verdict", "real robot: judged by a rubric, pairwise comparison"],
        g2: ["Goal conditions", "partial credit by the goal conditions met"],
        g3: ["Video review", "a person or a judge model looks at key frames"],
        transcript: ["Transcript", "video, sequence of states and actions"],
      },
    } as Record<Key, Record<string, string | string[]>>,
  },
};

// The engine's labels are flat strings: the project texts stay in `words`.
const flat = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v === "string")) as Record<string, string>;
const labels = { zh: flat(words.zh), en: flat(words.en) };

const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "coding", control: false,
    options: [
      { value: "coding", label: { en: "Coding and operations", zh: "编码与运维" } },
      { value: "travel", label: { en: "Travel booking", zh: "旅行预订与客服" } },
      { value: "operations", label: { en: "Long-running business", zh: "长期经营" } },
      { value: "research", label: { en: "Open-ended research", zh: "开放式研究" } },
      { value: "robot", label: { en: "Mobile manipulation robot", zh: "移动操作机器人" } },
    ],
  },
} as const;

type P = { project: string };

// Which projects draw the optional parts.
// push: the environment's second part writes to the first (the coding project's
// container pushes to the simulated remote).
const SHAPE: Record<Key, { env1Talks?: boolean; env1Ghost?: boolean; g1?: boolean; push?: boolean }> = {
  coding: { g1: true, push: true },
  travel: { env1Talks: true },
  operations: { env1Talks: true },
  research: {},
  robot: { env1Ghost: true, g1: true },
};

function spec(key: Key, lang: Lang, narrow: boolean): Spec {
  const L = words[lang];
  const pr = L.projects[key] as Record<string, string[]>;
  const sh = SHAPE[key];
  const n = (id: string, role: Node["role"]): Node => ({ id, role, lines: [{ s: pr[id][0], kind: "name" }, { s: pr[id][1] }] });
  const nodes: Node[] = [
    n("task", "data"), n("sut", "sut"), n("tools", "sut"),
    n("env1", sh.env1Ghost ? "ghost" : sh.env1Talks ? "human" : "env"), n("env2", "env"),
    n("g2", "grader"), n("g3", "grader"), n("transcript", "data"),
  ];
  if (sh.g1) nodes.push(n("g1", "grader"));
  const edges: Edge[] = [
    { from: "task", to: "sut" },
    { from: "sut", to: "tools" },
    { from: "tools", to: "env2", label: L.act, color: R.env },
    { from: "env2", to: "g2", label: L.state, color: R.grader },
    // On a phone the transcript and its grader sit side by side with little room
    // between them; the box already says what the arrow carries.
    { from: "transcript", to: "g3", label: narrow ? undefined : L.read, color: R.grader },
  ];
  if (sh.env1Talks) edges.push({ from: "sut", to: "env1", label: L.talk, both: true, color: R.human });
  if (sh.g1) edges.push({ from: "env1", to: "g1", color: R.grader, dashed: sh.env1Ghost });
  if (sh.push) edges.push({ from: "env2", to: "env1", label: L.push, color: R.env });
  // Wide: task, system, environment and graders in four columns; the transcript
  // under the system and the environment, which both write to it.
  const wide: Record<string, Place> = {
    task: [0, 0], sut: [1, 0], tools: [1, 1], env1: [2, 0], env2: [2, 1],
    transcript: [1, 2, 2], g2: [3, 1], g3: [3, 2],
  };
  if (sh.g1) wide.g1 = [3, 0];
  // On a phone: the task across the top, the system and the environment in two
  // rows of two, the graders under the parts they read, the transcript last. An
  // arrow from the tools down to the transcript would cross the environment, so the
  // narrow layout leaves it out.
  const narrowPlace: Record<string, Place> = sh.g1
    ? { task: [0, 0, 2], sut: [0, 1], tools: [1, 1], env1: [0, 2], env2: [1, 2], g1: [0, 3], g2: [1, 3], transcript: [0, 4], g3: [1, 4] }
    // No grader under the first part of the environment: the transcript takes its
    // place, and its grader spans the last row.
    : { task: [0, 0, 2], sut: [0, 1], tools: [1, 1], env1: [0, 2], env2: [1, 2], transcript: [0, 3], g2: [1, 3], g3: [0, 4, 2] };
  if (!narrow) edges.push({ from: "tools", to: "transcript" });
  return {
    nodes, edges,
    groups: [
      { label: L.sut, ids: ["sut", "tools"], role: "sut", clearEdges: lang === "en" },
      { label: L.env, ids: ["env1", "env2"], role: "env", clearEdges: lang === "en" },
    ],
    wide: { cols: 4, place: wide, colGap: lang === "en" ? 60 : 48 },
    // Room between the rows for the environment group's label under the system's group;
    // with the push arrow between the environment's two parts, room between the columns
    // for its label. The longer English name of the frame needs more room where the
    // dialogue's label stands beside it.
    narrow: { cols: 2, place: narrowPlace, rowGap: lang === "en" && sh.env1Talks ? 60 : 46, ...(sh.push ? { colGap: 30 } : {}) },
    minWide: MIN_WIDE,
  };
}

const MIN_WIDE = 640;

function describe(st: State<P>, lang: Lang): string {
  const L = words[lang];
  const key = (st.p.project as Key) in L.projects ? (st.p.project as Key) : "coding";
  const pr = L.projects[key] as Record<string, string[] | string>;
  const sep = lang === "zh" ? "；" : "; ";
  const graders = ["g1", "g2", "g3"].filter((k) => k in pr && (k !== "g1" || SHAPE[key].g1))
    .map((k) => lang === "zh" ? `${(pr[k] as string[])[0]}（${(pr[k] as string[])[1]}）` : `${(pr[k] as string[])[0]} (${(pr[k] as string[])[1]})`).join(sep);
  return tpl(L.describe, {
    name: pr.name as string,
    task: (pr.task as string[])[1],
    sut: (pr.sut as string[])[1],
    env: [(pr.env1 as string[])[0], (pr.env2 as string[])[0]].join(lang === "zh" ? "、" : ", "),
    graders,
  });
}

export default defineFigure({
  name: "c03-project",
  title: { en: "A running project as a system", zh: "一个项目的系统构成" },
  labels,
  params,
  render: (st, lang) => {
    const s = st as State<P>;
    const key = (["coding", "travel", "operations", "research", "robot"] as const).find((k) => k === s.p.project) ?? "coding";
    return diagram(s, spec(key, lang, s.w < MIN_WIDE), describe(s, lang));
  },
  describe: (st, lang) => describe(st as State<P>, lang),
});
