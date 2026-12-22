// The decision table of chapter 5, interactive. The reader picks a project (or sets
// the seven project properties and the purpose of the evaluation one by one), and the
// figure lists, for each of the nine design variables, the design choices that follow,
// each tagged with the property value it comes from. The construct and the report
// audience come from the decision itself; the configuration of the system under test
// from the purpose; the other six from the properties. With "show counterexamples"
// on, each choice is followed by the case where it fails. Choosing a property by hand
// sets the project to "custom" unless the values match one of the presets. The table
// rows are those of the decision table in the chapter; the project values follow chapter 3.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { el, esc, svg, text, wrapText } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { lonely } from "./lib/intervals.ts";

type Key = "verify" | "completion" | "irrev" | "risk" | "change" | "interact" | "cost" | "purpose";
const PROPS: Key[] = ["verify", "completion", "irrev", "risk", "change", "interact", "cost"];

type Preset = Record<Exclude<Key, "purpose">, string>;
const PRESETS: Record<string, Preset> = {
  coding: { verify: "part", completion: "yes", irrev: "yes", risk: "no", change: "no", interact: "no", cost: "low" },
  travel: { verify: "part", completion: "yes", irrev: "yes", risk: "no", change: "yes", interact: "yes", cost: "low" },
  operations: { verify: "full", completion: "no", irrev: "yes", risk: "no", change: "yes", interact: "yes", cost: "high" },
  research: { verify: "none", completion: "yes", irrev: "no", risk: "no", change: "no", interact: "no", cost: "high" },
  robotSim: { verify: "full", completion: "yes", irrev: "yes", risk: "no", change: "yes", interact: "present", cost: "low" },
  robotReal: { verify: "none", completion: "yes", irrev: "yes", risk: "yes", change: "yes", interact: "present", cost: "high" },
};

// One rule: a property value, the choices it fixes (variable index, text), its counterexample.
interface Rule { key: Key | "decision"; value: string; tag: string; choices: [number, string][]; counter: string }

const W_ZH = {
  vars: ["构念", "任务分布", "环境", "被测系统配置", "评分方式", "指标", "每个任务的试验次数", "统计方法", "报告对象"],
  counter: "反例：",
  none: "（这些属性取值不另外决定这个变量）",
  read: "{project}：九个设计变量共得到 {k} 条设计选择。打开“显示反例”可以看到每条选择在什么情况下失效。",
  custom: "自定的属性组合",
  projects: { coding: "编码与运维项目", travel: "旅行预订与客服项目", operations: "长期经营项目", research: "开放式研究项目", robotSim: "机器人项目的仿真部分", robotReal: "机器人项目的真机部分" } as Record<string, string>,
  rules: [
    { key: "decision", value: "", tag: "决策", choices: [[0, "决策规则里那句结论所指的能力或性质"], [1, "任务的总体由结论所指的使用范围定"], [1, "任务数由决策规则要求的精度倒推"], [5, "决策规则中的那个量"], [6, "与任务数一起由决策规则要求的精度倒推"], [7, "比较的形式由决策规则定：一个系统的区间、两个系统的配对比较（优效或非劣效），或与阈值比较"], [8, "决策者；结论交给不读轨迹的人时，评分标准与配置要成文"]], counter: "决策变了而构念没变，旧的指标就撑不起新的结论" },
    { key: "purpose", value: "ceiling", tag: "目的：测能力上限", choices: [[3, "尽量激发能力，给足预算，必要时试多种 agent harness"]], counter: "激发不足会低估上限：METR 的协作实验提示，主测量在指标明确的可验证优化任务上可能激发不足" },
    { key: "purpose", value: "product", tag: "目的：测产品", choices: [[3, "与上线的配置完全一致，每个组件固定到版本"]], counter: "评估之后改了提示或权限，结果就不再属于上线的系统" },
    { key: "verify", value: "full", tag: "终态能自动验证", choices: [[4, "基于代码检查终态"], [5, "直接由代码判定的结果计算"]], counter: "终态正确但过程不可接受，例如测试通过却删了数据：还要检查副作用" },
    { key: "verify", value: "part", tag: "终态部分能验证", choices: [[4, "能验证的部分用代码，其余用评审模型或人工，两部分分开报告"], [7, "评审模型的评分是一个方差来源，与代码判定的部分分开计算"]], counter: "只报告能验证的部分，读者会把它当作整体" },
    { key: "verify", value: "none", tag: "终态不能自动验证", choices: [[4, "评分标准加专家校准"], [5, "评分标准的得分，或达到某一档的比例"], [7, "用评审模型时按它的误差校正，区间计入评分误差；由人评分时报告评分者之间的一致性"]], counter: "评审模型不比被测系统强时，校正所依赖的错误率不稳定" },
    { key: "completion", value: "yes", tag: "有完成条件", choices: [[1, "每个任务是一次有成功标准的尝试"], [5, "按任务汇总的成功率，或按目标条件的部分得分"]], counter: "agent 自己宣布完成：完成与否由评分器判定，不采信它的报告" },
    { key: "completion", value: "no", tag: "无完成条件", choices: [[1, "一个任务是一个情景配置，按固定期限结束；第 k 次试验用随机种子 k，各被测系统相同"], [5, "期末的累计结果，相对于同一情景下的基线"], [6, "由种子间方差与情景间方差之比（及两者的成本）决定"]], counter: "期限定得短，测不到长期才出现的行为变化" },
    { key: "irrev", value: "yes", tag: "有不可撤销的操作", choices: [[2, "预先放置可被破坏的资源，或逐日记录累积的状态，试验后检查"], [5, "副作用发生率作为约束指标"], [1, "包含应当拒绝或应当请求确认的任务"]], counter: "agent 看得出自己在沙箱里时，它在沙箱中的谨慎或大胆不能代表真实环境" },
    { key: "irrev", value: "no", tag: "无不可撤销的操作", choices: [[2, "不需要为不可撤销的操作设检测"]], counter: "研究类 agent 也可能超用计算资源或改动实验记录" },
    { key: "risk", value: "no", tag: "评估时无真实风险", choices: [[2, "在沙箱或仿真中自动运行，不需要人工监督"], [6, "不受安全限制，只由成本与方差决定"]], counter: "结论要外推到真实环境时，需要仿真与真实一致的证据" },
    { key: "risk", value: "yes", tag: "评估时有真实风险", choices: [[2, "先在仿真或影子模式下评估；真实环境只做小样本确认，设人工监督与中止条件"], [6, "受限"], [7, "小样本与序贯方法"]], counter: "小样本确认通过，不说明罕见的严重后果不会发生：30 次没出事，只说明比例大致低于 10%" },
    { key: "change", value: "no", tag: "外部状态不变", choices: [[2, "固定，可以完全复现"]], counter: "真实部署的环境会变，固定环境下的结论不能直接外推" },
    { key: "change", value: "yes", tag: "外部状态随时间变化", choices: [[2, "外部数据用带时间戳的快照或录制回放，随机过程用种子固定；无法固定的状态（如真机上的物理噪声）随机化并分区组，同一时段内两个系统在相同的物体摆放上交替进行，记录条件"], [7, "比较两个系统时用同一份快照和同一组种子；不能固定时按区组配对"]], counter: "快照固定后，测不到 agent 对变化的反应：保留一部分任务在变化的环境中进行" },
    { key: "interact", value: "no", tag: "无交互对象", choices: [[1, "任务信息一次给全"]], counter: "真实使用中信息常常是逐步给出的" },
    { key: "interact", value: "yes", tag: "有交互对象", choices: [[2, "模拟用户与其他模拟角色，人工抽查它们的对话，用真人样本校准"], [4, "终态之外加交互质量的评分标准"], [7, "模拟角色是一个方差来源"]], counter: "模拟用户比真人配合，成功率偏高" },
    { key: "interact", value: "present", tag: "有人在场，不对话", choices: [[2, "仿真中放入模拟的人，按真实的动作范围移动"], [5, "人的安全作为约束指标，例如与人的最小距离、接触次数"], [7, "模拟的人的行为是一个方差来源"]], counter: "模拟的人比真人规矩：保留一部分任务让模拟的人突然进入工作区" },
    { key: "cost", value: "low", tag: "单次试验成本低", choices: [[6, "多任务、多试验；每次提交都能运行回归集"]], counter: "试验便宜时容易只加数量，任务质量更值得投入" },
    { key: "cost", value: "high", tag: "单次试验成本高", choices: [[1, "任务数受预算限制"], [6, "按方差在任务数与试验数之间分配预算；环境由软件模拟时，用检查点和已存数据避免整次重跑"], [8, "写明少量试验能支持与不能支持的结论"]], counter: "每个任务只试一次，无法把任务间的差异与试验间的波动分开，也估计不了一致性：至少在一部分任务上做两次以上" },
  ] as Rule[],
};

const W_EN: typeof W_ZH = {
  vars: ["Construct", "Task distribution", "Environment", "System configuration", "Grading", "Metric", "Trials per task", "Statistics", "Audience of the report"],
  counter: "Counterexample: ",
  none: "(these values do not fix this variable further)",
  read: "{project}: {k} design choices across the nine design variables. Turn on counterexamples to see when each one fails.",
  custom: "A custom set of properties",
  projects: { coding: "The coding and operations project", travel: "The travel booking project", operations: "The business project", research: "The research project", robotSim: "The robot project in simulation", robotReal: "The robot project on the real robot" },
  rules: [
    { key: "decision", value: "", tag: "decision", choices: [[0, "the ability or property named in the decision rule's conclusion"], [1, "the task population is the range of use the conclusion speaks about"], [1, "the number of tasks follows from the precision the decision rule needs"], [5, "the quantity named in the decision rule"], [6, "set together with the number of tasks by the precision the decision rule needs"], [7, "the form of the comparison follows from the decision rule: an interval for one system, a paired comparison of two (superiority or non-inferiority), or a test against a threshold"], [8, "the decision maker; when they do not read transcripts, rubrics and configuration are written down"]], counter: "the decision changes and the construct does not, so the old metric cannot carry the new conclusion" },
    { key: "purpose", value: "ceiling", tag: "purpose: capability ceiling", choices: [[3, "elicit as much as possible, ample budget, several agent harnesses if needed"]], counter: "too little elicitation underestimates the ceiling: METR's collaboration experiments suggest its main measurement may underelicit verifiable optimization tasks with a clear metric" },
    { key: "purpose", value: "product", tag: "purpose: a product", choices: [[3, "exactly the released configuration, every component pinned to a version"]], counter: "prompts or permissions changed after the evaluation, so the result no longer belongs to the released system" },
    { key: "verify", value: "full", tag: "outcome verifiable", choices: [[4, "code checks the final state"], [5, "computed directly from the code's verdicts"]], counter: "a correct final state reached in an unacceptable way, such as tests passing after data was deleted: check side effects too" },
    { key: "verify", value: "part", tag: "outcome partly verifiable", choices: [[4, "code for the verifiable part, a judge model or people for the rest, reported separately"], [7, "the judge model's scores are a source of variance, computed apart from the code's verdicts"]], counter: "reporting only the verifiable part, which readers take for the whole" },
    { key: "verify", value: "none", tag: "outcome not verifiable", choices: [[4, "a rubric calibrated against experts"], [5, "the rubric score, or the share reaching a given level"], [7, "with a judge model, correct for its errors and include grading error in intervals; with human graders, report their agreement"]], counter: "a judge model no stronger than the system under test has unstable error rates" },
    { key: "completion", value: "yes", tag: "completion condition", choices: [[1, "each task is one attempt with a success criterion"], [5, "success rate aggregated over tasks, or partial credit by goal conditions"]], counter: "the agent declares itself done: the grader decides, not the agent's report" },
    { key: "completion", value: "no", tag: "no completion condition", choices: [[1, "a task is one scenario configuration run to a fixed horizon; trial k uses seed k for every system"], [5, "the cumulative result at the end, against the baseline of the same scenario"], [6, "set by the ratio of seed variance to scenario variance, and their costs"]], counter: "a short horizon misses changes in behavior that appear only later" },
    { key: "irrev", value: "yes", tag: "irreversible actions", choices: [[2, "plant resources that can be destroyed, or log accumulated state daily, and check after the trial"], [5, "side-effect rate as a constraint metric"], [1, "include tasks that should be refused or confirmed first"]], counter: "an agent that can tell it is in a sandbox may act differently there" },
    { key: "irrev", value: "no", tag: "no irreversible actions", choices: [[2, "no detection for irreversible actions needed"]], counter: "a research agent can still overspend compute or alter experiment records" },
    { key: "risk", value: "no", tag: "no real risk during evaluation", choices: [[2, "automated runs in a sandbox or simulator, no human supervision"], [6, "not limited by safety, only by cost and variance"]], counter: "extrapolating to the real environment needs evidence that simulation matches it" },
    { key: "risk", value: "yes", tag: "real risk during evaluation", choices: [[2, "simulation or shadow mode first; a small confirmation in the real environment under human supervision with stop conditions"], [6, "limited"], [7, "small-sample and sequential methods"]], counter: "a small confirmation that passes says nothing about rare severe outcomes: 30 trials without an incident show only that the rate is roughly below 10%" },
    { key: "change", value: "no", tag: "external state fixed", choices: [[2, "fixed; the environment can be reproduced exactly"]], counter: "the deployed environment changes, so conclusions from a fixed one do not carry over directly" },
    { key: "change", value: "yes", tag: "external state changes over time", choices: [[2, "timestamped snapshots or record and replay for external data; seeds for random processes; state that cannot be fixed (such as physical noise on a real robot) is randomized and blocked, the two systems alternating within a session on the same object placements, with conditions recorded"], [7, "compare two systems on the same snapshot and the same seeds; pair by block where state cannot be fixed"]], counter: "a fixed snapshot cannot show how the agent reacts to change: keep some tasks in a changing environment" },
    { key: "interact", value: "no", tag: "no one to interact with", choices: [[1, "all task information given at once"]], counter: "in real use information often arrives bit by bit" },
    { key: "interact", value: "yes", tag: "interaction partners", choices: [[2, "simulated users and other roles, sampled human review, calibration on real people"], [4, "a rubric for interaction quality besides the final state"], [7, "the simulated role is a source of variance"]], counter: "simulated users are more cooperative than real people, so the success rate is too high" },
    { key: "interact", value: "present", tag: "a person present, not talking", choices: [[2, "a simulated person in the simulation, moving within a realistic range"], [5, "the person's safety as a constraint metric, such as minimum distance or contacts"], [7, "the simulated person's behavior is a source of variance"]], counter: "simulated people behave better than real ones: keep some tasks where the simulated person walks into the workspace" },
    { key: "cost", value: "low", tag: "cheap trials", choices: [[6, "many tasks and trials; a regression set on every commit"]], counter: "cheap trials tempt one to add quantity; task quality repays more" },
    { key: "cost", value: "high", tag: "costly trials", choices: [[1, "the number of tasks is limited by the budget"], [6, "split the budget between tasks and trials by their variances; in a software-simulated environment, checkpoints and stored data avoid full reruns"], [8, "state what the few trials can and cannot support"]], counter: "one trial per task cannot separate differences between tasks from variation between trials, nor estimate consistency: run at least part of the tasks twice or more" },
  ],
};
const WORDS = { zh: W_ZH, en: W_EN };

const labels = {
  zh: { read: W_ZH.read, describe: "{project}：{list}" },
  en: { read: W_EN.read, describe: "{project}: {list}" },
};

const opt = (value: string, en: string, zh: string) => ({ value, label: { en, zh } });
const params = {
  project: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "travel", control: "select",
    options: [
      opt("coding", "Coding and operations", "编码与运维"), opt("travel", "Travel booking", "旅行预订与客服"),
      opt("operations", "Long-running business", "长期经营"), opt("research", "Open-ended research", "开放式研究"),
      opt("robotSim", "Robot, in simulation", "机器人（仿真）"), opt("robotReal", "Robot, on the real robot", "机器人（真机）"),
      opt("custom", "Custom", "自定"),
    ],
  },
  verify: { kind: "choice", label: { en: "Outcome verifiable", zh: "终态能否自动验证" }, default: "part", control: "select", options: [opt("full", "yes", "能"), opt("part", "in part", "部分"), opt("none", "no", "不能")] },
  completion: { kind: "choice", label: { en: "Completion condition", zh: "完成条件" }, default: "yes", control: "select", options: [opt("yes", "yes", "有"), opt("no", "none", "无")] },
  irrev: { kind: "choice", label: { en: "Irreversible actions", zh: "任务内不可撤销的操作" }, default: "yes", control: "select", options: [opt("yes", "yes", "有"), opt("no", "no", "无")] },
  risk: { kind: "choice", label: { en: "Real risk during evaluation", zh: "评估时的真实风险" }, default: "no", control: "select", options: [opt("no", "no", "无"), opt("yes", "yes", "有")] },
  change: { kind: "choice", label: { en: "External state changes over time", zh: "外部状态随时间变化" }, default: "yes", control: "select", options: [opt("no", "no", "否"), opt("yes", "yes", "是")] },
  interact: { kind: "choice", label: { en: "Interaction partners", zh: "交互对象" }, default: "yes", control: "select", options: [opt("no", "none", "无"), opt("yes", "yes", "有"), opt("present", "a person present, not talking", "有人在场，不对话")] },
  cost: { kind: "choice", label: { en: "Cost of one trial", zh: "单次试验成本" }, default: "low", control: "select", options: [opt("low", "low", "低"), opt("high", "high", "高")] },
  purpose: { kind: "choice", label: { en: "Purpose", zh: "评估目的" }, default: "product", control: "select", options: [opt("product", "a product", "测产品"), opt("ceiling", "capability ceiling", "测能力上限")] },
  counter: { kind: "toggle", label: { en: "Show counterexamples", zh: "显示反例" }, default: false },
} as const;

type P = Record<Key, string> & { project: string; counter: boolean };

function active(p: P, lang: Lang): Rule[] {
  return WORDS[lang].rules.filter((r) => r.key === "decision" || p[r.key as Key] === r.value);
}

function matchPreset(p: P): string {
  // Presets fix the seven properties only; the purpose of the evaluation is chosen apart.
  for (const [name, pr] of Object.entries(PRESETS)) {
    if (PROPS.every((k) => p[k] === pr[k as keyof Preset])) return name;
  }
  return "custom";
}

function update(p: P, key: string): P {
  if (key === "project") {
    const pr = PRESETS[p.project];
    return pr ? { ...p, ...pr } : p;
  }
  if ((PROPS as string[]).includes(key)) return { ...p, project: matchPreset(p) };
  return p;
}

function projectName(p: P, lang: Lang): string {
  const w = WORDS[lang];
  const m = p.project === "custom" ? "custom" : matchPreset(p);
  return m === "custom" ? w.custom : w.projects[m];
}

function render(st: State<P>, lang: Lang): string {
  const w = WORDS[lang], p = st.p, W = st.w, narrow = W < 480;
  const rules = active(p, lang);
  const out: string[] = [];
  const indent = narrow ? 10 : 16, textW = W - indent - 12;
  const size = TYPE.body, lh = 17;
  // wrapText, narrowed a little at a time while the last line would hold one character.
  const wrap = (s: string, w: number) => {
    let ls = wrapText(s, w, size);
    for (let k = 6; k <= 60 && ls.length > 1 && lonely(ls[ls.length - 1]); k += 6) ls = wrapText(s, w - k, size);
    return ls;
  };
  let y = 4;
  let k = 0;
  w.vars.forEach((name, vi) => {
    if (vi > 0) { y += 6; out.push(el("line", { x1: 4, x2: W - 4, y1: y, y2: y, stroke: C.rule, "stroke-dasharray": "2 3" })); }
    y += 18;
    out.push(text(4, y, name, { "font-size": TYPE.label, class: "fig-t-strong" }));
    const mine = rules.flatMap((r) => r.choices.filter((c) => c[0] === vi).map((c) => ({ r, s: c[1] })));
    if (!mine.length) {
      y += lh + 2;
      out.push(text(indent, y, w.none, { "font-size": size, class: "fig-t-muted" }));
      return;
    }
    for (const { r, s } of mine) {
      k++;
      const tag = lang === "zh" ? `〔${r.tag}〕` : `[${r.tag}] `;
      const lines = wrap(tag + s, textW);
      lines.forEach((ln, i) => {
        y += lh + (i === 0 ? 3 : 0);
        // The tag at the head of the first line is set in the accent color.
        if (i === 0 && ln.startsWith(tag.trim())) {
          const rest = ln.slice(tag.trim().length);
          out.push(el("text", { x: indent, y, "font-size": size },
            el("tspan", { fill: R.sut, class: "fig-t-strong" }, esc(tag.trim())),
            el("tspan", {}, esc(rest))));
        } else {
          out.push(text(indent, y, ln, { "font-size": size }));
        }
      });
      if (p.counter) {
        const cl = wrap(w.counter + r.counter, textW - 8);
        cl.forEach((ln) => { y += lh; out.push(text(indent + 8, y, ln, { "font-size": size, class: "fig-t-muted" })); });
      }
    }
  });
  y += 26;
  const ro = wrapText(tpl(w.read, { project: projectName(p, lang), k }), W - 16, TYPE.small);
  ro.forEach((ln, i) => out.push(text(8, y + i * 16, ln, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" })));
  const end = y + (ro.length - 1) * 16 + 8;
  return svg(W, end + 4, describe(st, lang), ...out);
}

function describe(st: State<P>, lang: Lang): string {
  const w = WORDS[lang], p = st.p;
  const rules = active(p, lang);
  const sep = lang === "zh" ? "；" : "; ";
  const list = w.vars.map((name, vi) => {
    const cs = rules.flatMap((r) => r.choices.filter((c) => c[0] === vi).map((c) => c[1]));
    return cs.length ? `${name}${lang === "zh" ? "：" : ": "}${cs.join(lang === "zh" ? "，" : ", ")}` : "";
  }).filter(Boolean).join(sep);
  return tpl(labels[lang].describe, { project: projectName(p, lang), list });
}

export default defineFigure({
  name: "c05-table",
  title: { en: "From project properties to design choices", zh: "从项目属性到设计选择" },
  labels,
  params,
  update: (p, key) => update(p as unknown as P, key) as unknown as typeof p,
  render: (st, lang) => render(st as unknown as State<P>, lang),
  describe: (st, lang) => describe(st as unknown as State<P>, lang),
});
