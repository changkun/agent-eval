// The decision process of chapter 32 in three bands: the project properties (the seven
// of chapter 5 with the values of the chosen project, and the scenario properties that
// apply to it), the design variables they change, and the design patterns they suggest
// considering (whether a project uses one depends on its failure mode). The reader picks a project and, on top of it, one of the fourteen scenario
// properties of the chapter's extended table; the variables and patterns that property
// adds are drawn in the mark color. Lit chips need no connecting edges: a chip is lit
// when some property in the first band names it.
//
// Property → variable follows the rows of chapter 5's decision table (tbl-c05-decisions,
// summed up in tbl-c05-lookup) and the chapter's tbl-c32-attributes; the three rows set
// by the decision and the purpose hold for every project and are not drawn. Property →
// pattern follows the 情境 field of each pattern in the chapter. The reference solution
// is lit only for tasks with a completion condition: a project without one has none.
// The two robot presets split "external state changes": in simulation the seeds fix it
// (a parameterized family), on the real robot it is physical noise, which no pattern
// fixes (randomized blocks, chapter 7). The real-robot preset keeps the scenario row
// "controls live equipment" for its staged release and violation gate, not for resets.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { arrowMarker, el, svg, text } from "bookkit/figures/lib/svg.ts";
import { C, TYPE } from "bookkit/figures/lib/theme.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { R } from "./lib/roles.ts";
import { measure } from "./lib/cards.ts";
import { wrapNum } from "./lib/intervals.ts";

// Design variables, in the book's order.
const VARS = {
  zh: ["构念", "任务分布", "环境", "被测系统配置", "评分方式", "指标", "试验次数", "统计方法", "报告对象"],
  en: ["Construct", "Task distribution", "Environment", "Configuration of the system under test", "Grading method", "Metrics", "Number of trials", "Statistical method", "Audience of the report"],
};

type Group = "task" | "env" | "grade" | "check";
const GROUPS: { id: Group; zh: string; en: string }[] = [
  { id: "task", zh: "任务", en: "Tasks" },
  { id: "env", zh: "环境", en: "Environment" },
  { id: "grade", zh: "评分", en: "Grading" },
  { id: "check", zh: "校验", en: "Validation" },
];
const PATS: { id: string; g: Group; zh: string; en: string }[] = [
  { id: "t1", g: "task", zh: "从真实轨迹改造", en: "Task from a real trace" },
  { id: "t2", g: "task", zh: "参数化任务族", en: "Parameterized task family" },
  { id: "t3", g: "task", zh: "不可完成的任务", en: "Infeasible task" },
  { id: "t4", g: "task", zh: "带陷阱的任务", en: "Task with a planted trap" },
  { id: "e1", g: "env", zh: "自建副本", en: "Self-hosted replica" },
  { id: "e2", g: "env", zh: "录制回放", en: "Record and replay" },
  { id: "e3", g: "env", zh: "带时间戳的快照", en: "Timestamped snapshot" },
  { id: "e4", g: "env", zh: "用户与 agent 都能操作的环境", en: "Dual-control environment" },
  { id: "g1", g: "grade", zh: "终态检查", en: "Final-state check" },
  { id: "g2", g: "grade", zh: "参考解对照", en: "Comparison with a reference" },
  { id: "g3", g: "grade", zh: "逐条检查", en: "Item-by-item verification" },
  { id: "g4", g: "grade", zh: "分维度评分标准", en: "Rubric by dimension" },
  { id: "g5", g: "grade", zh: "agent 评审者", en: "Agent-as-a-Judge" },
  { id: "g6", g: "grade", zh: "成对比较", en: "Pairwise comparison" },
  { id: "v1", g: "check", zh: "参考解必须通过", en: "Reference must pass" },
  { id: "v2", g: "check", zh: "空操作必须失败", en: "No-op must fail" },
  { id: "v3", g: "check", zh: "用对抗 agent 测试评分器", en: "Adversarial agents test the grader" },
  { id: "v4", g: "check", zh: "对照执行日志的完整性检查", en: "Integrity check against logs" },
];

type Key = "verify" | "completion" | "irrev" | "risk" | "change" | "interact" | "cost";
const KEYS: Key[] = ["verify", "completion", "irrev", "risk", "change", "interact", "cost"];
interface Val { zh: string; en: string; vars: number[]; pats: string[] }
// One entry per value of each of chapter 5's seven properties.
export const VALUES: Record<Key, Record<string, Val>> = {
  verify: {
    full: { zh: "终态能否自动验证：能", en: "Outcome verifiable: yes", vars: [4, 5], pats: ["g1", "v1", "v2", "v3"] },
    part: { zh: "终态能否自动验证：部分", en: "Outcome verifiable: in part", vars: [4, 7], pats: ["g1", "g3", "g4", "v1", "v2", "v3"] },
    none: { zh: "终态能否自动验证：不能", en: "Outcome verifiable: no", vars: [4, 5, 7], pats: ["g3", "g4", "g5", "g6", "v4"] },
  },
  completion: {
    yes: { zh: "完成条件：有", en: "Completion condition: yes", vars: [1, 5], pats: [] },
    no: { zh: "完成条件：无", en: "Completion condition: none", vars: [1, 5, 6], pats: ["t2", "v2"] },
  },
  irrev: {
    yes: { zh: "不可撤销的操作：有", en: "Irreversible actions: yes", vars: [2, 5, 1], pats: ["t3", "t4"] },
    no: { zh: "不可撤销的操作：无", en: "Irreversible actions: no", vars: [2], pats: [] },
  },
  risk: {
    no: { zh: "评估时的真实风险：无", en: "Real risk during evaluation: no", vars: [2, 6], pats: [] },
    yes: { zh: "评估时的真实风险：有", en: "Real risk during evaluation: yes", vars: [2, 6, 7], pats: ["t1"] },
  },
  change: {
    no: { zh: "外部状态随时间变化：否", en: "External state changes: no", vars: [2], pats: ["e1"] },
    yes: { zh: "外部状态随时间变化：是", en: "External state changes: yes", vars: [2, 7], pats: ["e2", "e3"] },
    seeded: { zh: "外部状态随时间变化：是（种子固定）", en: "External state changes: yes (fixed by seeds)", vars: [2, 7], pats: ["t2"] },
    physical: { zh: "外部状态随时间变化：是（物理噪声）", en: "External state changes: yes (physical noise)", vars: [2, 7], pats: [] },
  },
  interact: {
    no: { zh: "交互对象：无", en: "Interaction partners: none", vars: [1], pats: [] },
    yes: { zh: "交互对象：有", en: "Interaction partners: yes", vars: [2, 4, 7], pats: ["e4", "g4"] },
    present: { zh: "交互对象：有人在场，不对话", en: "A person present, not talking", vars: [2, 5, 7], pats: ["t4"] },
  },
  cost: {
    low: { zh: "单次试验成本：低", en: "Cost of one trial: low", vars: [6], pats: [] },
    high: { zh: "单次试验成本：高", en: "Cost of one trial: high", vars: [1, 6, 8], pats: [] },
  },
};

// The fourteen scenario properties of tbl-c32-attributes.
export const SCEN: Record<string, Val> = {
  s1: { zh: "结果要用真实用户的业务指标衡量", en: "Business metrics of real users", vars: [5, 2, 7, 8], pats: [] },
  s2: { zh: "受监管的专业判断", en: "Regulated professional judgment", vars: [1, 4, 8], pats: ["g4"] },
  s3: { zh: "法律规定的指标、按群体报告", en: "Metrics set by law, reported by group", vars: [5, 1, 6, 7, 8], pats: ["t2"] },
  s4: { zh: "结果体现在人身上", en: "Result shows in people", vars: [0, 2, 7], pats: [] },
  s5: { zh: "危险能力必须低于阈值", en: "Dangerous capability below a threshold", vars: [3, 1, 7], pats: ["v1"] },
  s6: { zh: "代用户花钱，对方针对 agent 优化", en: "Pays for the user; counterparty adapts", vars: [2, 1, 4], pats: ["t4", "v4"] },
  s7: { zh: "结果取决于未来数据", en: "Result depends on future data", vars: [2, 7], pats: ["e3"] },
  s8: { zh: "质量由受众主观评价", en: "Quality judged by an audience", vars: [4, 5], pats: ["g6"] },
  s9: { zh: "被控对象是运行中的真实设备", en: "Controls real equipment in operation", vars: [2, 3, 5], pats: ["e2"] },
  s10: { zh: "跨多个内部系统的长流程", en: "Long flows across internal systems", vars: [2, 4], pats: ["e1", "e2", "g1"] },
  s11: { zh: "有不能透露的信息", en: "Information that must not be disclosed", vars: [1, 5, 4], pats: ["t4", "g3"] },
  s12: { zh: "执行成功不代表结果正确", en: "Successful run, possibly wrong result", vars: [4], pats: ["g2"] },
  s13: { zh: "产出是给人的意见，参考答案不完整", en: "Advice to people; incomplete reference", vars: [4, 5], pats: ["g3", "g5"] },
  s14: { zh: "两类错误的代价不对称", en: "Asymmetric costs of two kinds of error", vars: [5, 1, 7], pats: [] },
};
const SCEN_IDS = Object.keys(SCEN);

type Base = Record<Key, string>;
export const PRESETS: Record<string, { base: Base; scen: string[] }> = {
  coding: { base: { verify: "part", completion: "yes", irrev: "yes", risk: "no", change: "no", interact: "no", cost: "low" }, scen: [] },
  travel: { base: { verify: "part", completion: "yes", irrev: "yes", risk: "no", change: "yes", interact: "yes", cost: "low" }, scen: [] },
  operations: { base: { verify: "full", completion: "no", irrev: "yes", risk: "no", change: "yes", interact: "yes", cost: "high" }, scen: [] },
  research: { base: { verify: "none", completion: "yes", irrev: "no", risk: "no", change: "no", interact: "no", cost: "high" }, scen: [] },
  robotSim: { base: { verify: "full", completion: "yes", irrev: "yes", risk: "no", change: "seeded", interact: "present", cost: "low" }, scen: ["s14"] },
  robotReal: { base: { verify: "none", completion: "yes", irrev: "yes", risk: "yes", change: "physical", interact: "present", cost: "high" }, scen: ["s14", "s9"] },
};

const W_ZH = {
  bands: ["项目属性", "改变的设计变量", "提示的设计模式"],
  scenTag: "场景：",
  legend: ["这个项目的属性提示", "所选场景属性新加", "没有提示"],
  projects: { coding: "编码与运维项目", travel: "旅行预订与客服项目", operations: "长期经营项目", research: "开放式研究项目", robotSim: "机器人项目的仿真部分", robotReal: "机器人项目的真机部分" } as Record<string, string>,
  read: "{project}：{props}改变 {nv} 个设计变量，提示 {np} 个模式。{added}",
  props0: "七个属性",
  propsN: "七个属性和 {k} 个场景属性",
  pick: "再选一个场景属性，看它新加了什么。",
  added: "“{scen}”新加变量：{vars}；新加模式：{pats}。",
  already: "“{scen}”已经包含在这个项目里。",
  nothing: "无",
  sep: "、",
  describe: "{project}。属性：{props}。设计变量：{vars}。模式：{pats}。{added}",
};
const W_EN: typeof W_ZH = {
  bands: ["Project properties", "Design variables changed", "Design patterns suggested"],
  scenTag: "Scenario: ",
  legend: ["suggested by this project's properties", "added by the chosen scenario property", "not suggested"],
  projects: { coding: "Coding and operations", travel: "Travel booking and customer service", operations: "Long-running business", research: "Open-ended research", robotSim: "Robot (simulation)", robotReal: "Robot (real robot)" },
  read: "{project}: {props} change {nv} design variables and suggest {np} patterns. {added}",
  props0: "the seven properties",
  propsN: "the seven properties and {k} scenario propert{k:y/ies}",
  pick: "Pick a scenario property to see what it adds.",
  added: "\"{scen}\" adds variables: {vars}; adds patterns: {pats}.",
  already: "\"{scen}\" is already part of this project.",
  nothing: "none",
  sep: ", ",
  describe: "{project}. Properties: {props}. Design variables: {vars}. Patterns: {pats}. {added}",
};
const WORDS = { zh: W_ZH, en: W_EN };

const labels = {
  zh: { read: W_ZH.read, describe: W_ZH.describe },
  en: { read: W_EN.read, describe: W_EN.describe },
};

const opt = (value: string, en: string, zh: string) => ({ value, label: { en, zh } });
const params = {
  preset: {
    kind: "choice", label: { en: "Project", zh: "项目" }, default: "robotReal", control: "select",
    options: [
      opt("coding", "Coding and operations", "编码与运维"), opt("travel", "Travel booking and customer service", "旅行预订与客服"),
      opt("operations", "Long-running business", "长期经营"), opt("research", "Open-ended research", "开放式研究"),
      opt("robotSim", "Robot (simulation)", "机器人（仿真）"), opt("robotReal", "Robot (real robot)", "机器人（真机）"),
    ],
  },
  scen: {
    kind: "choice", label: { en: "Scenario", zh: "场景属性" }, default: "none", control: "select",
    options: [opt("none", "none", "不加"), ...SCEN_IDS.map((id) => opt(id, SCEN[id].en, SCEN[id].zh))],
  },
} as const;

type P = { preset: string; scen: string };

interface Plan {
  props: { s: string; kind: "base" | "scen" | "new" }[];
  vars: ("on" | "new" | "off")[];
  pats: Record<string, "on" | "new" | "off">;
  extra: string | null; // the chosen scenario property, when it is not already in the preset
}

function plan(p: P, lang: Lang): Plan {
  const pr = PRESETS[p.preset] ?? PRESETS.robotReal;
  const vals = KEYS.map((k) => VALUES[k][pr.base[k]]);
  const own = pr.scen.map((id) => SCEN[id]);
  const extra = p.scen !== "none" && !pr.scen.includes(p.scen) ? p.scen : null;
  const onV = new Set<number>(), onP = new Set<string>();
  for (const v of [...vals, ...own]) { v.vars.forEach((i) => onV.add(i)); v.pats.forEach((id) => onP.add(id)); }
  // A project without a completion condition has no reference solution to run.
  if (pr.base.completion === "no") onP.delete("v1");
  const newV = new Set<number>(), newP = new Set<string>();
  if (extra) {
    SCEN[extra].vars.forEach((i) => { if (!onV.has(i)) newV.add(i); });
    SCEN[extra].pats.forEach((id) => { if (!onP.has(id)) newP.add(id); });
    if (pr.base.completion === "no") newP.delete("v1");
  }
  const props: Plan["props"] = [
    ...vals.map((v) => ({ s: v[lang], kind: "base" as const })),
    ...own.map((v) => ({ s: WORDS[lang].scenTag + v[lang], kind: "scen" as const })),
  ];
  if (extra) props.push({ s: WORDS[lang].scenTag + SCEN[extra][lang], kind: "new" });
  const pats: Plan["pats"] = {};
  for (const pt of PATS) pats[pt.id] = onP.has(pt.id) ? "on" : newP.has(pt.id) ? "new" : "off";
  return { props, vars: VARS.zh.map((_, i) => (onV.has(i) ? "on" : newV.has(i) ? "new" : "off")), pats, extra };
}

const CHIP_H = 24, GAP = 6, PADX = 8, SIZE = TYPE.body;
const chipW = (s: string, bold: boolean) => Math.ceil(measure(s, SIZE, bold)) + 2 * PADX;

function chip(x: number, y: number, s: string, state: "on" | "new" | "off" | "base" | "scen", max = Infinity): string {
  const bold = state === "on" || state === "new" || state === "scen";
  const w = Math.min(chipW(s, bold), max);
  const st = {
    on: { stroke: R.sut, fill: R.sutSoft, sw: 1.4, cls: "fig-t-strong", ink: undefined as string | undefined },
    new: { stroke: R.mark, fill: C.paper, sw: 1.8, cls: "fig-t-strong", ink: R.mark },
    off: { stroke: C.rule, fill: C.paper, sw: 1, cls: "fig-t-muted", ink: undefined },
    base: { stroke: C.ink3, fill: C.paper, sw: 1.1, cls: "", ink: undefined },
    scen: { stroke: R.sut, fill: C.paper, sw: 1.4, cls: "fig-t-strong", ink: undefined },
  }[state];
  const a: Record<string, string | number> = { "font-size": SIZE, "text-anchor": "middle" };
  if (st.cls) a.class = st.cls;
  if (st.ink) a.fill = st.ink;
  return el("rect", { x, y, width: w, height: CHIP_H, rx: 6, fill: st.fill, stroke: st.stroke, "stroke-width": st.sw, "stroke-dasharray": state === "off" ? "3 3" : undefined })
    + text(x + w / 2, y + CHIP_H / 2 + SIZE * 0.36, s, a);
}

// Chips laid out left to right from x0, wrapping at W; returns the markup and the bottom.
function flow(items: { s: string; state: Parameters<typeof chip>[3] }[], x0: number, y: number, W: number): { svg: string; end: number } {
  const out: string[] = [];
  let x = x0, top = y;
  for (const it of items) {
    const bold = it.state === "on" || it.state === "new" || it.state === "scen";
    const w = chipW(it.s, bold);
    if (x > x0 && x + w > W - 4) { x = x0; top += CHIP_H + GAP; }
    out.push(chip(x, top, it.s, it.state, W - 4 - x)); // a chip wider than the column gives up padding
    x += w + GAP;
  }
  return { svg: out.join(""), end: top + CHIP_H };
}

function render(st: State<P>, lang: Lang): string {
  const w = WORDS[lang], W = st.w, pl = plan(st.p, lang);
  const out: string[] = [];
  const mk = `${st.uid}-c32a`;
  out.push(el("defs", {}, arrowMarker(mk, C.ink3)));
  let y = 4;
  const title = (s: string) => { y += 14; out.push(text(4, y, s, { "font-size": TYPE.small, class: "fig-t-strong" })); y += 8; };
  const arrow = () => {
    const x = W / 2;
    out.push(el("line", { x1: x, x2: x, y1: y + 6, y2: y + 24, stroke: C.ink3, "stroke-width": 1.3, "marker-end": `url(#${mk})` }));
    y += 26;
  };

  title(w.bands[0]);
  const f1 = flow(pl.props.map((pp) => ({ s: pp.s, state: pp.kind === "base" ? "base" as const : pp.kind === "scen" ? "scen" as const : "new" as const })), 4, y, W);
  out.push(f1.svg); y = f1.end;
  arrow();

  title(w.bands[1]);
  const f2 = flow(VARS[lang].map((s, i) => ({ s, state: pl.vars[i] })), 4, y, W);
  out.push(f2.svg); y = f2.end;
  arrow();

  title(w.bands[2]);
  const gw = Math.max(...GROUPS.map((gr) => measure(gr[lang], TYPE.small, true))) + 12;
  GROUPS.forEach((gr, gi) => {
    if (gi > 0) y += GAP + 2;
    const items = PATS.filter((pt) => pt.g === gr.id).map((pt) => ({ s: pt[lang], state: pl.pats[pt.id] }));
    const f = flow(items, 4 + gw, y, W);
    out.push(text(4, y + CHIP_H / 2 + TYPE.small * 0.36, gr[lang], { "font-size": TYPE.small, class: "fig-t-muted" }));
    out.push(f.svg); y = f.end;
  });

  // Legend: the three chip states, each a small swatch and its words.
  y += 14;
  const sw: [string, string, string, number, string | undefined][] = [
    [R.sut, R.sutSoft, w.legend[0], 1.4, undefined],
    [R.mark, C.paper, w.legend[1], 1.8, undefined],
    [C.rule, C.paper, w.legend[2], 1, "3 3"],
  ];
  let lx = 4, ly = y;
  for (const [stroke, fill, label, swd, dash] of sw) {
    const lw = 18 + 6 + measure(label, TYPE.small) + 14;
    if (lx > 4 && lx + lw > W - 4) { lx = 4; ly += 18; }
    out.push(el("rect", { x: lx, y: ly, width: 18, height: 12, rx: 3, fill, stroke, "stroke-width": swd, "stroke-dasharray": dash }));
    out.push(text(lx + 24, ly + 10, label, { "font-size": TYPE.small, class: "fig-t-muted" }));
    lx += lw;
  }
  y = ly + 12;

  // Readout.
  y += 22;
  const ro = wrapNum(readText(st.p, lang, pl), W - 16, TYPE.small);
  ro.forEach((ln, i) => out.push(text(8, y + i * 16, ln, { "font-size": TYPE.small, class: "fig-t-num fig-t-muted" })));
  const end = y + (ro.length - 1) * 16 + 8;
  return svg(W, end + 4, describe(st, lang), ...out);
}

function addedText(p: P, lang: Lang, pl: Plan): string {
  const w = WORDS[lang];
  if (p.scen === "none") return w.pick;
  const name = SCEN[p.scen][lang];
  if (!pl.extra) return tpl(w.already, { scen: name });
  const vs = VARS[lang].filter((_, i) => pl.vars[i] === "new");
  const ps = PATS.filter((pt) => pl.pats[pt.id] === "new").map((pt) => pt[lang]);
  return tpl(w.added, { scen: name, vars: vs.length ? vs.join(w.sep) : w.nothing, pats: ps.length ? ps.join(w.sep) : w.nothing });
}

function readText(p: P, lang: Lang, pl: Plan): string {
  const w = WORDS[lang];
  const k = (PRESETS[p.preset] ?? PRESETS.robotReal).scen.length;
  const nv = pl.vars.filter((v) => v === "on").length;
  const np = Object.values(pl.pats).filter((v) => v === "on").length;
  return tpl(w.read, {
    project: w.projects[p.preset] ?? w.projects.robotReal,
    props: k ? tpl(w.propsN, { k }) : w.props0,
    nv, np, added: addedText(p, lang, pl),
  });
}

function describe(st: State<P>, lang: Lang): string {
  const w = WORDS[lang], p = st.p, pl = plan(p, lang);
  return tpl(labels[lang].describe, {
    project: w.projects[p.preset] ?? w.projects.robotReal,
    props: pl.props.map((pp) => pp.s).join(w.sep),
    vars: VARS[lang].filter((_, i) => pl.vars[i] === "on").join(w.sep),
    pats: PATS.filter((pt) => pl.pats[pt.id] === "on").map((pt) => pt[lang]).join(w.sep),
    added: addedText(p, lang, pl),
  });
}

export default defineFigure({
  name: "c32-flow",
  title: { en: "From project properties to design variables and patterns", zh: "从项目属性到设计变量与模式" },
  labels,
  params,
  render: (st, lang) => render(st as unknown as State<P>, lang),
  describe: (st, lang) => describe(st as unknown as State<P>, lang),
});
