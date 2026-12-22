// Who runs an evaluation and who receives its results, under five arrangements, as the
// book read the official texts on 16 December 2026. The same five parties stay in the
// same places in every state: the developer (or provider, or vendor), an independent
// evaluator, a regulator, a buyer (the deploying organisation, employer or user) and the
// public. A party the arrangement does not involve, as far as the texts read say, is
// drawn as a dashed ghost. The arrows carry results, data or access; a two-headed arrow
// is an exchange (access or data one way, results the other).
//
//   eu    EU AI Act Article 55 and the General-Purpose AI Code of Practice, Safety and
//         Security chapter (Appendix 3.4, 3.5, Measures 7.3, 7.4, 10.2); the AI Office,
//         to which the Commission entrusts its exclusive powers to supervise and enforce
//         Chapter V (Article 88(1)).
//   cn    China: Article 17 of the 2023 interim measures (security assessment and filing
//         for services with public-opinion attributes or social-mobilisation capacity),
//         the recommended standard GB/T 45654-2025, and the May 2026 implementing
//         opinions on agents (filing, testing and recall in sensitive fields;
//         third-party evaluation services as a reference for users).
//   ca    California SB 53, Business and Professions Code sections 22757.12 and 22757.13
//         as read in the Legislative Counsel's data (appendix I), with the Cal OES
//         reporting page (incident reports, periodic summaries of internal-use risk
//         assessments, reports from the public). The notes use the statute's terms: the
//         frontier AI framework and the transparency report. The third-party evaluator
//         is drawn solid because the framework must describe how the developer uses
//         third parties to assess catastrophic risk (22757.12(a)(5)) and the report must
//         say how far third-party evaluators were involved (22757.12(c)(2)(C)); the
//         arrow is dashed because the statute leaves the arrangement to the framework.
//   nyc   New York City Local Law 144 and its rules: independent auditor, historical
//         data from the employer or from the vendor's several employers, the summary
//         published by the employer before use. The Department of Consumer and Worker
//         Protection enforces the law (its FAQ) and receives no audit results, so it is
//         drawn as a party with no arrow.
//   vol   Voluntary arrangements between frontier developers and outside evaluators
//         (METR, the UK AI Security Institute, the US CAISI): pre-release access under a
//         nondisclosure agreement, publication after the developer's review.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Node, type Role, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Party = "dev" | "eval" | "reg" | "buyer" | "pub";
interface Regime {
  // name and note of each party, and whether it takes part
  parties: Record<Party, [string, string, boolean]>;
  edges: Array<[Party, Party, string, { both?: boolean; dashed?: boolean }?]>;
  describe: string;
}

// Zero-width spaces (​) mark where a note may break.
const zh: Record<string, Regime> = {
  eu: {
    parties: {
      dev: ["模型提供方", "按第\u00a055\u00a0条做模型评估，​含对抗测试；​签署准则的​按其附录\u00a03\u00a0做", true],
      eval: ["独立外部评估者", "准则附录\u00a03.5：​除少数例外都要请；​时间一般​至少\u00a020\u00a0个工作日", true],
      reg: ["欧盟 AI 办公室", "受委员会委托​监督和执行​通用模型一章​（第\u00a088\u00a0条）", true],
      buyer: ["下游的使用方", "本图不涉及", false],
      pub: ["公众", "必要时看到​报告的摘要（措施\u00a010.2）；​外部评估者​可自行发表", true],
    },
    edges: [
      ["dev", "eval", "访问\n结果", { both: true }],
      ["dev", "reg", "模型报告"],
      ["dev", "pub", "摘要"],
      ["eval", "pub", "自行发表", { dashed: true }],
    ],
    describe: "欧盟，系统性风险的通用模型：模型提供方按《人工智能法》第 55 条做模型评估，含对抗测试；签署行为准则的，请独立外部评估者（附录 3.5，有少数例外），给足访问和时间（一般至少 20 个工作日）。提供方把模型报告交给 AI 办公室，必要时公布摘要；通用模型一章的监督和执法权专属于欧盟委员会，由委员会交给 AI 办公室执行（第 88 条第 1 款）；外部评估者对发表自己的结果保有控制。",
  },
  cn: {
    parties: {
      dev: ["服务提供者", "有舆论属性或​社会动员能力的，​按规定做安全评估​并备案", true],
      eval: ["第三方评测机构", "GB/T\u00a045654 是​推荐性国标，​也供第三方​评估机构参考", true],
      reg: ["网信等主管部门", "敏感领域：​备案、​检测、​问题产品召回", true],
      buyer: ["用户与采购方", "第三方评测结果​供用户选择​智能体时参考", true],
      pub: ["公众", "本图不涉及", false],
    },
    edges: [
      ["dev", "eval", "委托\n结果", { both: true }],
      ["dev", "reg", "评估与备案"],
      ["eval", "buyer", "评测结果"],
    ],
    describe: "中国，生成式 AI 服务与智能体：具有舆论属性或社会动员能力的服务，提供者按国家有关规定做安全评估并备案（《生成式人工智能服务管理暂行办法》第十七条）；推荐性国标 GB/T 45654 列出评估项，也供第三方评估机构参考；2026 年 5 月的实施意见要求敏感领域实行备案、检测、问题产品召回，并发展第三方评测服务，为用户选择智能体提供参考。",
  },
  ca: {
    parties: {
      dev: ["大型前沿开发者", "公布前沿 AI 框架​和透明度报告；​内部使用的​灾难性风险评估​定期交摘要", true],
      eval: ["第三方评估者", "框架写明​怎样请第三方，​报告写明​参与的程度", true],
      reg: ["州长应急​服务办公室", "接收​重大安全事件，​保密接收​内部使用的​评估摘要", true],
      buyer: ["使用方", "本图不涉及", false],
      pub: ["公众", "看到框架​和透明度报告；​也可报告​重大安全事件", true],
    },
    edges: [
      ["dev", "eval", "按框架", { both: true, dashed: true }],
      ["dev", "reg", "事件与摘要"],
      ["dev", "pub", "框架与报告"],
      ["pub", "reg", "事件报告"],
    ],
    describe: "加州 SB 53，按《商业与职业法典》第 22757.12、22757.13 条：大型前沿开发者在网站上公布前沿 AI 框架（frontier AI framework），框架写明怎样请第三方评估灾难性风险和缓解措施的有效性；部署新的或经实质修改的前沿模型之前或同时公布透明度报告，大型前沿开发者在报告里写明第三方评估者参与的程度。透明度报告和重大安全事件报告是每个前沿开发者的义务，不限于大型开发者；图中画的是大型前沿开发者。州长应急服务办公室接收重大安全事件报告，并保密接收大型前沿开发者内部使用其前沿模型的灾难性风险评估摘要，每三个月一次或按开发者书面告知的其他合理安排；按该办公室的报告页面，公众也可以报告重大安全事件。条文见附录九。",
  },
  nyc: {
    parties: {
      dev: ["工具供应商", "可把多家雇主的​历史数据交给​审计者", true],
      eval: ["独立审计者", "独立的条件​见规则​第\u00a05-300\u00a0条；​最近一次审计​在一年内", true],
      reg: ["消费者与​劳工保护局", "执行这部法律；​不接收审计结果", true],
      buyer: ["雇主", "用自己的历史数据，​或从未用过​该工具", true],
      pub: ["求职者与公众", "雇主网站上的​审计日期与​结果摘要", true],
    },
    edges: [
      ["dev", "eval", "历史\n数据"],
      ["eval", "buyer", "数据与结果", { both: true }],
      ["buyer", "pub", "公布摘要"],
    ],
    describe: "纽约市第 144 号地方法：雇主或职业介绍机构使用或继续使用自动化就业决策工具时，最近一次独立偏差审计须在一年内；审计者没有参与过使用、开发或分发该工具，在审计期间与打算使用或继续使用该工具的雇主或职业介绍机构、开发或分发该工具的供应商没有雇佣关系，没有直接经济利益或重大的间接经济利益。审计用历史数据，可以来自雇主自己，也可以是供应商汇集的多家雇主的数据；引用用了别家数据的审计，雇主须向审计者提供过自己的数据，或从未用过该工具；历史数据不足以做统计上显著的审计时，可以用测试数据。雇主在网站上公布审计日期和结果摘要。这部法律由消费者与劳工保护局执行，审计结果不交给它。",
  },
  vol: {
    parties: {
      dev: ["前沿模型开发者", "发布前提供​检查点和防护​较少的版本；​保密协议", true],
      eval: ["外部评估者", "METR、​英国 AI 安全研究所、​美国 CAISI 等；​发表前由开发者审阅", true],
      reg: ["监管方", "这类安排由​双方约定，​不来自法规", false],
      buyer: ["使用方", "本图不涉及", false],
      pub: ["公众", "外部报告；​系统卡里的摘要", true],
    },
    edges: [
      ["dev", "eval", "访问\n发现", { both: true }],
      ["eval", "pub", "报告"],
      ["dev", "pub", "系统卡"],
    ],
    describe: "自愿的第三方评估：前沿模型开发者在发布前向外部评估者（METR、英国 AI 安全研究所、美国 CAISI 等）提供检查点和防护较少的版本，双方签保密协议；评估者的发现先交给开发者，公开的报告发表前由开发者审阅，有的还要开发者批准；开发者在系统卡里公布摘要。安排由双方约定，不来自法规。",
  },
};

const en: Record<string, Regime> = {
  eu: {
    parties: {
      dev: ["Model provider", "evaluates under Article\u00a055, including adversarial testing; signatories follow the Code's Appendix\u00a03", true],
      eval: ["Independent external evaluator", "Appendix\u00a03.5: required with few exceptions; generally at least 20\u00a0business days", true],
      reg: ["EU AI Office", "supervises and enforces the chapter on general-purpose models for the Commission (Article\u00a088)", true],
      buyer: ["Downstream user", "not covered here", false],
      pub: ["Public", "summaries of the reports where necessary (Measure\u00a010.2); external evaluators may publish", true],
    },
    edges: [
      ["dev", "eval", "access\nresults", { both: true }],
      ["dev", "reg", "model report"],
      ["dev", "pub", "summary"],
      ["eval", "pub", "own publication", { dashed: true }],
    ],
    describe: "EU, general-purpose models with systemic risk: the provider evaluates the model under Article 55 of the AI Act, including adversarial testing; signatories of the Code bring in independent external evaluators (Appendix 3.5, with few exceptions) with enough access and time (generally at least 20 business days). The provider sends its model report to the AI Office and publishes summaries where necessary; the Commission has exclusive powers to supervise and enforce the chapter on general-purpose models and entrusts them to the AI Office (Article 88(1)); external evaluators keep control over publishing their findings.",
  },
  cn: {
    parties: {
      dev: ["Service provider", "services with public opinion attributes or social mobilization capacity: security assessment and filing", true],
      eval: ["Third-party evaluator", "GB/T\u00a045654, a recommended standard, is also a reference for third-party assessors", true],
      reg: ["Cyberspace and sector authorities", "sensitive fields: filing, testing, recall of faulty products", true],
      buyer: ["Users and buyers", "third-party results as a reference when choosing an agent", true],
      pub: ["Public", "not covered here", false],
    },
    edges: [
      ["dev", "eval", "request\nresults", { both: true }],
      ["dev", "reg", "assessment, filing"],
      ["eval", "buyer", "results"],
    ],
    describe: "China, generative AI services and agents: providers of services with public opinion attributes or social mobilization capacity carry out a security assessment and filing under the relevant state provisions (Article 17 of the Interim Measures for the Management of Generative AI Services); the recommended standard GB/T 45654 lists what to assess and is also a reference for third-party assessors; the Implementation Opinions of May 2026 require filing, testing, and recall of faulty products in sensitive fields, and call for developing third-party evaluation services as a reference for users choosing agents.",
  },
  ca: {
    parties: {
      dev: ["Large frontier developer", "publishes a frontier AI framework and transparency reports; periodic summaries of internal-use catastrophic-risk assessments", true],
      eval: ["Third-party evaluator", "the framework says how third parties are used; the report, how far they were involved", true],
      reg: ["Office of Emergency Services", "receives incidents; receives internal-use summaries confidentially", true],
      buyer: ["User", "not covered here", false],
      pub: ["Public", "sees the framework and transparency reports; may report critical safety incidents", true],
    },
    edges: [
      ["dev", "eval", "as\nset out", { both: true, dashed: true }],
      ["dev", "reg", "incidents, summaries"],
      ["dev", "pub", "framework, reports"],
      ["pub", "reg", "incident reports"],
    ],
    describe: "California SB 53, Business and Professions Code sections 22757.12 and 22757.13: a large frontier developer publishes a frontier AI framework on its website, describing how it uses third parties to assess catastrophic risks and the effectiveness of mitigations; before or when it deploys a new frontier model or a substantially modified one, it publishes a transparency report, which for a large frontier developer states the extent to which third-party evaluators were involved. The transparency report and critical safety incident reports bind every frontier developer, not only large ones; the figure draws a large one. The Office of Emergency Services receives critical safety incident reports, and receives confidentially large frontier developers' summaries of assessments of catastrophic risk from internal use of their frontier models, every three months or on another reasonable schedule the developer communicates in writing; according to the office's reporting page, members of the public can report critical safety incidents. The sections are in Appendix I.",
  },
  nyc: {
    parties: {
      dev: ["Tool vendor", "may give the auditor historical data from several employers", true],
      eval: ["Independent auditor", "independence as defined in §\u00a05-300; latest audit within a year", true],
      reg: ["Dept. of Consumer and Worker Protection", "enforces the law; receives no audit results", true],
      buyer: ["Employer", "its own historical data, or never used the tool", true],
      pub: ["Applicants and public", "audit date and summary on the employer's website", true],
    },
    edges: [
      ["dev", "eval", "past\ndata"],
      ["eval", "buyer", "data,\nresults", { both: true }],
      ["buyer", "pub", "summary"],
    ],
    describe: "New York City Local Law 144: an employer or employment agency may use or keep using an automated employment decision tool only if its latest independent bias audit is no more than a year old; the auditor has never been involved in using, developing, or distributing the tool, and during the audit has no employment relationship with, and no direct or material indirect financial interest in, an employer or employment agency that seeks to use or continue to use the tool or a vendor that developed or distributes it. The audit uses historical data, the employer's own or the vendor's pooled data from several employers; to rely on an audit that uses others' data, the employer must have given the auditor its own data or never used the tool; test data may be used when historical data is insufficient for a statistically significant audit. The employer publishes the audit date and a summary of results on its website. The Department of Consumer and Worker Protection enforces the law; the audit results do not go to it.",
  },
  vol: {
    parties: {
      dev: ["Frontier developer", "pre-release checkpoints and less-safeguarded versions; nondisclosure agreement", true],
      eval: ["External evaluator", "METR, UK AI Security Institute, US CAISI, and others; developer reviews before publication", true],
      reg: ["Regulator", "agreed between the two sides, not required by law", false],
      buyer: ["User", "not covered here", false],
      pub: ["Public", "external reports; summaries in system cards", true],
    },
    edges: [
      ["dev", "eval", "access\nfindings", { both: true }],
      ["eval", "pub", "report"],
      ["dev", "pub", "system card"],
    ],
    describe: "Voluntary third-party evaluation: before release, a frontier developer gives external evaluators (METR, the UK AI Security Institute, the US CAISI, and others) checkpoints and versions with fewer safeguards under a nondisclosure agreement; findings go to the developer first, and public reports are reviewed, and in some arrangements approved, by the developer before publication; the developer publishes summaries in system cards. The arrangement is agreed between the two sides, not required by law.",
  },
};

const labels = {
  zh: { describe: "{d}" },
  en: { describe: "{d}" },
};

const params = {
  regime: {
    kind: "choice" as const, label: { en: "Arrangement", zh: "安排" },
    options: [
      { value: "cn", label: { en: "China", zh: "中国" } },
      { value: "eu", label: { en: "EU", zh: "欧盟" } },
      { value: "ca", label: { en: "California", zh: "加州" } },
      { value: "nyc", label: { en: "NYC hiring", zh: "纽约市招聘" } },
      { value: "vol", label: { en: "Voluntary", zh: "自愿安排" } },
    ],
    default: "eu", control: "buttons" as const,
  },
};
type P = { regime: string };

const ROLE: Record<Party, Role> = { dev: "sut", eval: "grader", reg: "emph", buyer: "human", pub: "plain" };
const COLOR: Record<Party, string> = { dev: R.sut, eval: R.grader, reg: R.mark, buyer: R.human, pub: R.env };

function spec(p: P, lang: Lang, w: number): Spec {
  const narrow = w < 560;
  const reg = (lang === "zh" ? zh : en)[p.regime] ?? (lang === "zh" ? zh : en).eu;
  const nodes: Node[] = (Object.keys(reg.parties) as Party[]).map((id) => {
    const [name, note, on] = reg.parties[id];
    return { id, lines: [{ s: name, kind: "name" as const }, { s: note }], role: on ? ROLE[id] : "ghost" };
  });
  const edges: Edge[] = reg.edges.map(([from, to, label, o]) => {
    const e: Edge = { from, to, label, color: COLOR[from], both: o?.both, dashed: o?.dashed };
    // Narrow: the public spans the bottom row, so arrows to it from the top row would
    // run through the boxes between; they take the lanes beside the grid (the public's
    // note says what it receives, since lane arrows carry no label).
    if (narrow && to === "pub" && from === "dev") e.route = "left";
    if (narrow && to === "pub" && from === "eval") e.route = "right";
    return e;
  });
  return {
    nodes, edges, minWide: 560,
    // Wide: the developer and the evaluator sit over the gaps of the row below, so every
    // arrow is straight: each top box overlaps two boxes below by one column, and each
    // vertical arrow runs down the middle of its own overlap.
    wide: {
      cols: 6, colGap: 56, rowGap: 64,
      place: { dev: [1, 0, 2], eval: [3, 0, 2], reg: [0, 1, 2], pub: [2, 1, 2], buyer: [4, 1, 2] },
    },
    narrow: {
      cols: 2, colGap: 40, rowGap: 56,
      place: { dev: [0, 0], eval: [1, 0], reg: [0, 1], buyer: [1, 1], pub: [0, 2, 2] },
    },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const reg = (lang === "zh" ? zh : en)[st.p.regime] ?? (lang === "zh" ? zh : en).eu;
  return tpl(labels[lang].describe, { d: reg.describe });
}

export default defineFigure({
  name: "c39-arrangements",
  title: { en: "Who runs an evaluation and who receives the results", zh: "谁做评估，结果交给谁" },
  labels,
  params,
  render: (st, lang) => diagram(st as State<P>, spec((st as State<P>).p, lang, st.w), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
