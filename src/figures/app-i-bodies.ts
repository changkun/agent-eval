// Who evaluates, who receives the results and which body oversees, in two
// arrangements the book's chapters touch but its chapter 39 figure (c39-arrangements)
// does not draw, as appendix I read the official texts on
// 16 December 2026. Each state keeps the five roles of c39-arrangements and their
// colours: the duty holder, the evaluator, the overseeing body, the user or deployer and
// the public. A role a text does not involve is drawn as a dashed ghost. Arrows carry
// documents, results or reports; a dashed arrow is one the text allows but does not
// require.
//
//   eu    EU high-risk AI systems, Regulation (EU) 2024/1689 as amended by 2026/1744:
//         conformity assessment by the provider, with a notified body in some cases
//         (Article 43); instructions for use to the deployer (Article 13); the deployer's
//         monitoring, logs, reports and information duties (Article 26); serious
//         incidents to the market surveillance authority (Article 73); the AI Office's
//         competence over the systems listed in Article 75 as amended. Chapter 39 draws the general-purpose model route.
//   cn    China, the 2018 provisions on security assessment of internet information
//         services with public-opinion attributes or social-mobilisation capacity:
//         self-assessment or a third-party assessor, the report filed through the
//         national platform with the cyberspace and public security authorities, written
//         review, inspection, expert review, a public risk notice when a provider refuses.
// California SB 53 is drawn from the statute in c39-arrangements.
//
// The EU state swaps the deployer and the public so that every arrow stays straight: the
// deployer sits under the provider, beside the authority and the affected people.

import { defineFigure, type Lang, type State } from "bookkit/figures/types.ts";
import { tpl } from "bookkit/figures/lib/format.ts";
import { diagram, type Edge, type Node, type Role, type Spec } from "./lib/diagram.ts";
import { R } from "./lib/roles.ts";

type Party = "dev" | "eval" | "reg" | "buyer" | "pub";
type Place = Record<Party, [number, number, number?]>;
interface Regime {
  // name and note of each party, and whether it takes part
  parties: Record<Party, [string, string, boolean]>;
  // narrow: a shorter label for the phone layout, where a gap between two boxes is narrow
  edges: Array<[Party, Party, string, { both?: boolean; dashed?: boolean; narrow?: string }?]>;
  describe: string;
}

// Zero-width spaces (​) mark where a note may break.
const zh: Record<string, Regime> = {
  eu: {
    parties: {
      dev: ["提供方", "做符合性评估，​建立上线后监测​（第\u00a043、72\u00a0条）", true],
      eval: ["公告机构", "附件三第\u00a01\u00a0点的系统​在部分情形下、​附件一的产品​按其法规参与​（第\u00a043\u00a0条）", true],
      reg: ["市场监督管理机构", "成员国设立或指定；​第\u00a075\u00a0条所列的​几类系统​由 AI\u00a0办公室监督", true],
      buyer: ["部署方", "按使用说明使用，​指派有能力的人监督；​在其控制下的日志​至少保存六个月，​法律另有规定的除外​（第\u00a026\u00a0条）", true],
      pub: ["受影响的人", "附件三的系统​参与对其的决定时，​由部署方告知​（第\u00a026\u00a0条第\u00a011\u00a0款）", true],
    },
    edges: [
      ["dev", "eval", "文档\n证书", { both: true, dashed: true }],
      ["dev", "buyer", "使用说明\n风险", { both: true }],
      ["dev", "reg", "严重事件"],
      ["buyer", "reg", "风险\n严重事件", { narrow: "风险" }],
      ["buyer", "pub", "告知"],
    ],
    describe: "欧盟，高风险 AI 系统（《人工智能法》，按 2026/1744 号条例修订后的文本）：提供方做符合性评估，附件三第 1 点的系统在部分情形下、附件一所列法规覆盖的产品按其法规由公告机构参与（第 43 条）；提供方随系统给部署方使用说明（第 13 条），并建立上线后监测（第 72 条）；部署方按说明使用，指派有能力的人监督，在其控制下的日志至少保存六个月，适用的欧盟或成员国法律另有规定的除外，特别是欧盟的个人数据保护法律（第 26 条）；按该条第 5 款监测运行，在该款所列的风险或严重事件情形下，告知提供方、市场监督管理机构等，例外见该款；提供方向市场监督管理机构报告严重事件（第 73 条）；部署方告知受附件三系统决定影响的人（第 26 条第 11 款）。按修订后的第 75 条，基于通用模型、模型和系统出自同一提供方或同一企业的系统（该条所列例外除外），以及超大型在线平台和搜索引擎里的系统，由 AI 办公室监督其提供方，其中高风险系统的严重事件报给 AI 办公室。",
  },
  cn: {
    parties: {
      dev: ["互联网信息服务提供者", "有舆论属性或​社会动员能力的服务：​自行评估；​第三条第一、二项​在上线或​功能增设前，​第三至五项​自发生之日起\u00a030\u00a0个​工作日内​提交报告（第七条）", true],
      eval: ["第三方安全评估机构", "提供者可以委托​（第四条）", true],
      reg: ["网信部门和公安机关", "地市级以上​书面审查，​必要时现场检查；​省级以上​组织专家评审​（第八至十条）", true],
      buyer: ["用户", "本图不涉及", false],
      pub: ["公众", "提供者拒不评估的，​经全国互联网安全​管理服务平台​提示风险（第十三条）", true],
    },
    edges: [
      ["dev", "eval", "委托", { dashed: true }],
      ["dev", "reg", "评估报告\n审查", { both: true }],
      ["reg", "pub", "风险提示", { dashed: true }],
    ],
    describe: "中国，2018 年《具有舆论属性或社会动员能力的互联网信息服务安全评估规定》：提供者在第三条所列的五种情形下，例如服务上线、增设功能、用户规模显著增加导致舆论属性或社会动员能力重大变化，自行或委托第三方安全评估机构开展安全评估；第三条第一、二项的情形在上线或功能增设前提交评估报告，第三至五项的情形自发生之日起 30 个工作日内提交；报告通过全国互联网安全管理服务平台提交所在地地市级以上网信部门和公安机关；两者书面审查，必要时现场检查，风险较大的由省级以上组织专家评审；提供者拒不评估的，经平台向公众提示风险。",
  },
};

const en: Record<string, Regime> = {
  eu: {
    parties: {
      dev: ["Provider", "conformity assessment, post-market monitoring (Articles\u00a043, 72)", true],
      eval: ["Notified body", "for some Annex\u00a0III point\u00a01 systems, and for Annex\u00a0I products under their own law (Article\u00a043)", true],
      reg: ["Market surveillance authority", "established or designated by each member state; the AI Office for the systems listed in Article\u00a075", true],
      buyer: ["Deployer", "uses per the instructions, assigns competent oversight; keeps the logs under its control at least six months unless law provides otherwise (Article\u00a026)", true],
      pub: ["Affected people", "informed by the deployer when an Annex\u00a0III system takes part in decisions about them (Article\u00a026(11))", true],
    },
    edges: [
      ["dev", "eval", "files\ncertificate", { both: true, dashed: true }],
      ["dev", "buyer", "instructions\nrisks", { both: true }],
      ["dev", "reg", "serious incidents"],
      ["buyer", "reg", "risks\nserious incidents", { narrow: "risks" }],
      ["buyer", "pub", "notice"],
    ],
    describe: "EU, high-risk AI systems (the AI Act as amended by Regulation 2026/1744): the provider carries out the conformity assessment, with a notified body for some Annex III point 1 systems and for products covered by the Annex I legislation under that legislation (Article 43); it gives the deployer instructions for use (Article 13) and runs post-market monitoring (Article 72). The deployer uses the system per the instructions, assigns oversight to competent people, and keeps the logs under its control for at least six months unless applicable Union or national law, in particular Union law on personal data protection, provides otherwise (Article 26); it monitors the system under Article 26(5) and, in the cases of risk or serious incident that paragraph lists, informs the provider, the market surveillance authority, and others, with the exceptions in that paragraph. The provider reports serious incidents to the market surveillance authority (Article 73). The deployer informs people subject to decisions an Annex III system takes part in (Article 26(11)). Under the amended Article 75, the AI Office supervises the providers of systems built on a general-purpose model where model and system come from the same provider or undertaking (with the exceptions that article lists), and of systems in very large online platforms and search engines; providers of high-risk systems among them report serious incidents to the AI Office.",
  },
  cn: {
    parties: {
      dev: ["Internet information service provider", "services with public opinion attributes or social mobilization capacity: assess; file the report before launch or before the function is added for items 1 and 2 of Article 3, within 30 working days of the case arising for items 3 to 5 (Article 7)", true],
      eval: ["Third-party security assessor", "the provider may commission one (Article 4)", true],
      reg: ["Cyberspace and public security authorities", "written review at city level or above, inspection if needed; expert review at provincial level (Articles 8 to 10)", true],
      buyer: ["Users", "not covered here", false],
      pub: ["Public", "warned through the national platform when a provider refuses to assess (Article 13)", true],
    },
    edges: [
      ["dev", "eval", "request", { dashed: true, narrow: "" }],
      ["dev", "reg", "report\nreview", { both: true }],
      ["reg", "pub", "risk notice", { dashed: true }],
    ],
    describe: "China, the 2018 Provisions on the Security Assessment of Internet Information Services with Public Opinion Attributes or Social Mobilization Capacity: in the five cases of Article 3, such as when a service goes online, a function is added, or a marked increase in users leads to a major change in its public opinion attributes or social mobilization capacity, the provider carries out a security assessment itself or commissions a third-party assessor; it files the report before launch or before the function is added for items 1 and 2 of Article 3 and within 30 working days for items 3 to 5, through the national internet security management service platform with the cyberspace and public security authorities at city level or above. They review it in writing and inspect on site if needed; for services with larger risks, authorities at provincial level or above organize an expert review. When a provider refuses to assess, they warn the public through the platform.",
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
      { value: "cn", label: { en: "China: security assessment", zh: "中国：安全评估" } },
      { value: "eu", label: { en: "EU: high-risk systems", zh: "欧盟：高风险系统" } },
    ],
    default: "eu", control: "buttons" as const,
  },
};
type P = { regime: string };

const ROLE: Record<Party, Role> = { dev: "sut", eval: "grader", reg: "emph", buyer: "human", pub: "plain" };
const COLOR: Record<Party, string> = { dev: R.sut, eval: R.grader, reg: R.mark, buyer: R.human, pub: R.env };

// The places of c39-arrangements: the developer and the evaluator sit over the gaps of
// the row below, so each vertical arrow runs down the middle of an overlap.
const WIDE: Place = { dev: [1, 0, 2], eval: [3, 0, 2], reg: [0, 1, 2], pub: [2, 1, 2], buyer: [4, 1, 2] };
const NARROW: Place = { dev: [0, 0], eval: [1, 0], reg: [0, 1], buyer: [1, 1], pub: [0, 2, 2] };
// EU: the deployer takes the middle of the bottom row, under the provider and between
// the authority and the affected people. On a phone the notified body goes on top and
// the provider spans the row below it, over the authority and the deployer.
const WIDE_EU: Place = { ...WIDE, buyer: [2, 1, 2], pub: [4, 1, 2] };
const NARROW_EU: Place = { eval: [0, 0, 2], dev: [0, 1, 2], reg: [0, 2], buyer: [1, 2], pub: [0, 3, 2] };

function spec(p: P, lang: Lang, w: number): Spec {
  const narrow = w < 560;
  const table = lang === "zh" ? zh : en;
  const key = table[p.regime] ? p.regime : "eu";
  const reg = table[key];
  const nodes: Node[] = (Object.keys(reg.parties) as Party[]).map((id) => {
    const [name, note, on] = reg.parties[id];
    return { id, lines: [{ s: name, kind: "name" as const }, { s: note }], role: on ? ROLE[id] : "ghost" };
  });
  const edges: Edge[] = reg.edges.map(([from, to, label, o]) =>
    ({ from, to, label: narrow && o?.narrow !== undefined ? o.narrow : label, color: COLOR[from], both: o?.both, dashed: o?.dashed }));
  const eu = key === "eu";
  return {
    nodes, edges, minWide: 560,
    wide: { cols: 6, colGap: 56, rowGap: 64, place: eu ? WIDE_EU : WIDE },
    // 48 px between the columns holds a two-line label such as 风险/事件.
    narrow: { cols: 2, colGap: 48, rowGap: 56, place: eu ? NARROW_EU : NARROW },
  };
}

function describe(st: State<P>, lang: Lang): string {
  const table = lang === "zh" ? zh : en;
  const reg = table[st.p.regime] ?? table.eu;
  return tpl(labels[lang].describe, { d: reg.describe });
}

export default defineFigure({
  name: "app-i-bodies",
  title: { en: "Who evaluates, who receives the results, who supervises", zh: "谁评估，交给谁，谁监督" },
  labels,
  params,
  render: (st, lang) => diagram(st as State<P>, spec((st as State<P>).p, lang, st.w), describe(st as State<P>, lang)),
  describe: (st, lang) => describe(st as State<P>, lang),
});
