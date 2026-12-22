// What the texts in appendix I say about three practical questions of an evaluation
// (who may read transcripts, where data is stored, how long logs and records are kept,
// with the human oversight that goes with them), and the dates they apply from. One row
// is one clause of one text, as read on READ_DATE. The appendix's four tables
// (tbl-app-i-access, -storage, -retention, -dates) are written from these rows by
// tools/app-i.ts, and the filterable figure app-i-rules draws the same rows, so the two
// cannot disagree.
//
// region: the jurisdiction whose text it is. The laws collected are China's, the EU's
// and the US's; other countries' laws are not in the appendix.
// zh, en: what the clause says, as a sentence fragment without a final stop.
// law, art: the text and the article, as the reader would look them up.
// cite: bibliography keys, printed after the clause in the table.
// date: for topic "dates", the day (YYYY-MM-DD).

export type Region = "中国" | "欧盟" | "美国";
export type Topic = "access" | "storage" | "retention" | "dates";

export const READ_DATE = "2026-12-16";
export const REGIONS: Region[] = ["中国", "欧盟", "美国"];
export const REGION_EN: Record<Region, string> = { 中国: "China", 欧盟: "EU", 美国: "US" };

export const TOPICS: Record<Topic, { zh: string; en: string }> = {
  access: { zh: "谁能读轨迹", en: "Who may read transcripts" },
  storage: { zh: "数据存在哪里", en: "Where data is stored" },
  retention: { zh: "日志、保存期限与人的监督", en: "Logs, retention, and human oversight" },
  dates: { zh: "日期", en: "Dates" },
};

export interface Text { zh: string; en: string }
export interface Rule {
  region: Region;
  topic: Topic;
  date?: string;
  zh: string;
  en: string;
  // The text and the article. A table cell names the text once and, for the clauses
  // after it from the same text, only the article.
  law?: Text;
  art?: Text;
  cite?: string[];
}

const L = (zh: string, en: string): Text => ({ zh, en });
const PIPL = L("《个人信息保护法》", "Personal Information Protection Law");
const GAI = L("《生成式人工智能服务管理暂行办法》", "Interim Measures for the Management of Generative AI Services");
const XB = L("《促进和规范数据跨境流动规定》", "Provisions on Promoting and Regulating Cross-Border Data Flows");
const GDPR = L("《通用数据保护条例》", "GDPR");
const AIA = L("《人工智能法》", "AI Act");
const CODE = L("《通用人工智能行为准则》安全与安保一章", "General-Purpose AI Code of Practice, Safety and Security chapter");
const NYC = L("纽约市规则", "6 RCNY");
const BPC = L("加州《商业与职业法典》", "California Business and Professions Code");
const CIV = L("加州《民法典》", "California Civil Code");
const CFR = L("联邦法规汇编第 28 编", "28 CFR");

export const RULES: Rule[] = [
  // Who may read transcripts.
  { region: "中国", topic: "access", law: PIPL, art: L("第五十一条", "Article 51"), zh: "处理者合理确定个人信息处理的操作权限", en: "the handler sets the operating permissions for processing personal information reasonably" },
  { region: "中国", topic: "access", law: PIPL, art: L("第二十一条", "Article 21"), zh: "委托处理要约定目的、期限、处理方式和保护措施，并监督受托人", en: "commissioned processing needs an agreement on purpose, period, method, and safeguards, and the handler supervises the processor" },
  { region: "中国", topic: "access", law: GAI, art: L("第十一条", "Article 11"), zh: "提供者不得非法向他人提供使用者的输入信息和使用记录", en: "providers may not unlawfully give users' inputs and usage records to others" },
  { region: "中国", topic: "access", law: GAI, art: L("第十九条", "Article 19"), zh: "参与安全评估和监督检查的机构和人员对履行职责中知悉的秘密和个人信息依法保密", en: "bodies and people taking part in security assessments and inspections keep confidential, as the law requires, the secrets and personal information they learn in their duties" },
  { region: "欧盟", topic: "access", law: GDPR, art: L("第 5 条第 1 款 (c) 项", "Article 5(1)(c)"), zh: "数据以处理目的所必需为限", en: "data limited to what is necessary for the purposes of processing" },
  { region: "欧盟", topic: "access", law: CODE, art: L("附录 3.5", "Appendix 3.5"), zh: "签署方未经外部评估者明确许可，不得存储或分析其测试运行的输入和输出", en: "signatories may not store or analyze the inputs and outputs of external evaluators' test runs without the evaluators' express permission", cite: ["eu2025codesafety"] },
  { region: "美国", topic: "access", law: NYC, art: L("第 5-302 条 (a) 款", "§ 5-302(a)"), zh: "偏差审计用工具的历史数据，可以来自多个雇主或职业介绍机构，但一家雇主只有向审计者提供过自己使用该工具的历史数据，或从未用过该工具，才可以引用用了别家数据的审计", en: "a bias audit uses the tool's historical data, which may come from several employers or employment agencies, but an employer may rely on an audit that uses others' data only if it gave the auditor its own historical data from the tool or has never used the tool" },
  { region: "美国", topic: "access", law: NYC, art: L("第 5-302 条 (b) 款", "§ 5-302(b)"), zh: "历史数据不足以做统计上显著的审计时，可以引用用测试数据的审计，审计摘要说明为何不用历史数据、测试数据怎样生成和取得", en: "an employer may rely on an audit that uses test data when historical data is insufficient for a statistically significant audit, and the audit's summary explains why historical data was not used and how the test data was generated and obtained" },
  { region: "美国", topic: "access", law: BPC, art: L("第 22757.13 条 (f) 项", "§ 22757.13(f)"), zh: "SB 53 下交给州长应急服务办公室的重大安全事件报告、内部使用的灾难性风险评估报告，以及负责评估、管理或处理重大安全事件风险的员工按《劳动法典》第 1107 条起所作的举报，不适用加州公共记录法", en: "critical safety incident reports submitted to the California Governor's Office of Emergency Services under SB 53, reports of assessments of catastrophic risk from internal use, and disclosures made under Labor Code § 1107 and following by employees responsible for assessing, managing, or addressing the risk of critical safety incidents are exempt from the California Public Records Act" },
  { region: "美国", topic: "access", law: CIV, art: L("第 1798.110 条", "§ 1798.110"), zh: "加州消费者有权要求收集其个人信息的企业告知收集了哪几类和哪些个人信息、来源的类别、目的、向哪几类第三方披露", en: "California consumers have the right to request from a business that collects their personal information the categories and specific pieces collected, the categories of sources, the purposes, and the categories of third parties it discloses to" },

  // Where data is stored.
  { region: "中国", topic: "storage", law: PIPL, art: L("第四十条", "Article 40"), zh: "关键信息基础设施运营者和处理个人信息达到国家网信部门规定数量的处理者，境内收集和产生的个人信息存储在境内，确需向境外提供的，通过国家网信部门组织的安全评估，规定可以不评估的从其规定", en: "critical information infrastructure operators and handlers whose volume reaches the number set by the national cyberspace authority store personal information collected and generated in China in China; where providing it abroad is truly necessary, it needs a security assessment organized by the national cyberspace authority, unless the rules exempt it" },
  { region: "中国", topic: "storage", law: PIPL, art: L("第三十八条", "Article 38"), zh: "因业务等需要确需向境外提供的，要具备安全评估、认证、标准合同或法律、行政法规或者国家网信部门规定的其他条件之一，中国缔结或参加的国际条约、协定有规定的，可以按其规定", en: "providing personal information abroad for business or other needs requires one of a security assessment, a certification, a standard contract, or another condition set by laws, administrative regulations, or the national cyberspace authority; where a treaty or agreement that China has concluded or joined has provisions, those may be followed" },
  { region: "中国", topic: "storage", law: PIPL, art: L("第三十九条", "Article 39"), zh: "向境外提供的，告知个人境外接收方的名称、联系方式、处理目的等事项，并取得个人单独同意", en: "a handler that provides personal information abroad tells the person the foreign recipient's name, contact details, purpose of processing, and other matters, and obtains separate consent" },
  { region: "中国", topic: "storage", law: PIPL, art: L("第五十五条", "Article 55"), zh: "向境外提供前做个人信息保护影响评估", en: "a personal information protection impact assessment before providing data abroad" },
  { region: "中国", topic: "storage", law: XB, art: L("第五条", "Article 5"), zh: "为订立、履行个人作为一方当事人的合同所必需等三种情形，以及关键信息基础设施运营者以外的处理者自当年 1 月 1 日起累计向境外提供不满 10 万人个人信息（不含敏感个人信息）的，免予申报安全评估、订立标准合同和通过认证，所说的个人信息不包括重要数据", en: "three listed cases, such as what is necessary to conclude or perform a contract to which the person is a party, and handlers other than critical information infrastructure operators that have provided fewer than 100,000 people's personal information abroad since January 1 of the year (sensitive personal information excluded), are exempt from the security assessment, the standard contract, and certification; the personal information meant here excludes important data" },
  { region: "中国", topic: "storage", law: XB, art: L("第七条", "Article 7"), zh: "关键信息基础设施运营者向境外提供个人信息或重要数据，其他处理者向境外提供重要数据，或自当年 1 月 1 日起累计提供 100 万人以上个人信息（不含敏感个人信息）或 1 万人以上敏感个人信息的，申报安全评估，属于第三至六条情形的从其规定", en: "a security assessment is filed when a critical information infrastructure operator provides personal information or important data abroad, or another handler provides abroad important data, or personal information of 1,000,000 or more people (sensitive excluded) or sensitive personal information of 10,000 or more people since January 1 of the year; the cases of Articles 3 to 6 follow those articles" },
  { region: "中国", topic: "storage", law: XB, art: L("第八条", "Article 8"), zh: "关键信息基础设施运营者以外的处理者，自当年 1 月 1 日起累计向境外提供 10 万人以上、不满 100 万人个人信息（不含敏感个人信息）或不满 1 万人敏感个人信息的，订立标准合同或通过认证，属于第三至六条情形的从其规定", en: "handlers other than critical information infrastructure operators that have provided personal information of 100,000 to under 1,000,000 people (sensitive excluded), or sensitive personal information of fewer than 10,000 people, abroad since January 1 of the year conclude a standard contract or obtain certification; the cases of Articles 3 to 6 follow those articles" },
  { region: "欧盟", topic: "storage", law: GDPR, art: L("第 44 至 46 条", "Articles 44 to 46"), zh: "向第三国或国际组织传输个人数据，包括再转移，要满足第五章的条件，例如欧盟委员会的充分性认定或适当的保障措施", en: "transfers of personal data to a third country or an international organization, onward transfers included, meet the conditions of Chapter V, for example an adequacy decision or appropriate safeguards" },
  { region: "美国", topic: "storage", law: CFR, art: L("第 202.301 至 202.305、202.401 条", "§§ 202.301 to 202.305 and 202.401"), zh: "摘要：美国人涉及政府相关数据或大批美国人敏感个人数据、可能让受关注国家或受管人员（定义见第 202.211 条）获取这些数据的交易，有几类被禁止，有几类是受限交易，要满足安全要求等条件", en: "summary: transactions by U.S. persons that involve government-related data or bulk U.S. sensitive personal data and could give a country of concern or a covered person (defined in § 202.211) access to it; some are prohibited, others are restricted transactions that must meet the security requirements and other conditions" },
  { region: "美国", topic: "storage", law: CFR, art: L("第 202.601 条", "§ 202.601"), zh: "受关注国家是中国、古巴、伊朗、朝鲜、俄罗斯和委内瑞拉", en: "the countries of concern are China, Cuba, Iran, North Korea, Russia, and Venezuela" },
  { region: "美国", topic: "storage", law: CFR, art: L("第 202.256 条", "§ 202.256"), zh: "美国人指美国公民、国民或合法永久居民，难民或获庇护者，仅按美国法律设立的实体及其境外分支，以及身在美国的任何人", en: "a U.S. person is a U.S. citizen, national, or lawful permanent resident, a refugee or asylee, an entity organized solely under U.S. law (foreign branches included), or any person in the United States" },
  { region: "美国", topic: "storage", law: CFR, art: L("第 202.206 条", "§ 202.206"), zh: "匿名化、假名化、去标识化或加密的数据也计入大批数据", en: "anonymized, pseudonymized, de-identified, or encrypted data still counts toward bulk data" },

  // Logs, retention and human oversight.
  { region: "中国", topic: "retention", law: PIPL, art: L("第十九条", "Article 19"), zh: "除法律、行政法规另有规定外，保存期限为实现处理目的所必要的最短时间", en: "unless laws or administrative regulations provide otherwise, kept for the shortest time necessary for the purpose of processing" },
  { region: "中国", topic: "retention", law: PIPL, art: L("第五十六条", "Article 56"), zh: "个人信息保护影响评估报告和处理情况记录至少保存三年", en: "impact assessment reports and processing records kept for at least three years" },
  { region: "中国", topic: "retention", law: GAI, art: L("第十一条", "Article 11"), zh: "不得非法留存能够识别使用者身份的输入信息和使用记录", en: "inputs and usage records that identify users may not be retained unlawfully" },
  { region: "欧盟", topic: "retention", law: AIA, art: L("第 12 条", "Article 12"), zh: "高风险系统在技术上能自动记录日志", en: "high-risk systems technically allow automatic recording of logs" },
  { region: "欧盟", topic: "retention", law: AIA, art: L("第 14 条第 4 款", "Article 14(4)"), zh: "在适当和相称的范围内，被指派监督的人能决定不用系统，或无视、推翻、撤回其输出，能介入系统的运行或中断系统，让它停在安全的状态", en: "as appropriate and proportionate, the people assigned to oversight can decide not to use the system or disregard, override, or reverse its output, and can intervene in its operation or interrupt it so that it halts in a safe state" },
  { region: "欧盟", topic: "retention", law: AIA, art: L("第 19 条、第 26 条第 6 款", "Articles 19 and 26(6)"), zh: "提供方和部署方各自保存在其控制下的自动生成的日志，期限与预期用途相称，至少六个月，适用的欧盟或成员国法律另有规定的除外，特别是欧盟的个人数据保护法律（受欧盟金融服务法约束的金融机构，把日志作为按该法保存的文档的一部分）", en: "providers and deployers each keep the automatically generated logs under their control for a period appropriate to the intended purpose, at least six months, unless applicable Union or national law, in particular Union law on the protection of personal data, provides otherwise; financial institutions under Union financial services law keep the logs as part of the documentation kept under that law" },
  { region: "欧盟", topic: "retention", law: AIA, art: L("第 26 条第 2 款", "Article 26(2)"), zh: "部署方把监督指派给有必要能力、培训和权限并得到必要支持的自然人", en: "deployers assign oversight to natural persons with the necessary competence, training, and authority, and the necessary support" },
  { region: "欧盟", topic: "retention", law: GDPR, art: L("第 5 条第 1 款 (e) 项", "Article 5(1)(e)"), zh: "以可识别本人的形式保存不超过处理目的所必需的期限，仅为公共利益存档、科学或历史研究、统计目的处理，并按第 89 条第 1 款采取适当措施的，可以保存更久", en: "kept in a form that identifies the data subject no longer than necessary for the purposes; longer only when processed solely for archiving in the public interest, scientific or historical research, or statistics, with the safeguards of Article 89(1)" },
  { region: "欧盟", topic: "retention", law: GDPR, art: L("第 17 条", "Article 17"), zh: "数据对原目的已不再必要、本人撤回同意且没有其他法律依据等情形下，本人有权要求删除，例外见该条第 3 款", en: "the data subject may have data erased on grounds such as the data no longer being necessary or consent being withdrawn with no other legal ground, with the exceptions in its paragraph 3" },
  { region: "美国", topic: "retention", law: CIV, art: L("第 1798.100 条", "§ 1798.100"), zh: "控制收集的企业告知每类个人信息打算保存多久，无法确定时告知确定期限的标准，为每个所告知目的保存的时间，不超过该目的合理必要的时间", en: "a business that controls the collection discloses how long it intends to keep each category, or if that is not possible the criteria used to set the period, and keeps the data no longer than reasonably necessary for each disclosed purpose" },
  { region: "美国", topic: "retention", law: BPC, art: L("第 22757.12 条 (f) 项", "§ 22757.12(f)"), zh: "前沿开发者删节 SB 53 要求公布的文件时，未删节的信息保存五年", en: "a frontier developer that redacts a document published under SB 53 keeps the unredacted information for five years" },
  { region: "美国", topic: "retention", law: NYC, art: L("第 5-301 条", "§ 5-301"), zh: "最近一次偏差审计已超过一年的，雇主或职业介绍机构不得使用或继续使用该工具", en: "an employer or employment agency may not use or keep using the tool if more than a year has passed since its latest bias audit" },

  // Dates.
  { region: "欧盟", topic: "dates", date: "2018-05-25", zh: "《通用数据保护条例》适用", en: "GDPR applies" },
  { region: "中国", topic: "dates", date: "2018-11-30", zh: "《具有舆论属性或社会动员能力的互联网信息服务安全评估规定》施行", en: "Provisions on the Security Assessment of Internet Information Services with Public Opinion Attributes or Social Mobilization Capacity take effect" },
  { region: "中国", topic: "dates", date: "2021-11-01", zh: "《个人信息保护法》施行", en: "Personal Information Protection Law takes effect" },
  { region: "美国", topic: "dates", date: "2023-01-01", zh: "2020 年第 24 号提案修改的《加州消费者隐私法》条文施行", en: "CCPA sections amended by Proposition 24 (2020) become operative" },
  { region: "美国", topic: "dates", date: "2023-07-05", zh: "纽约市第 144 号地方法开始执行", en: "enforcement of New York City Local Law 144 begins" },
  { region: "中国", topic: "dates", date: "2023-08-15", zh: "《生成式人工智能服务管理暂行办法》施行", en: "Interim Measures for the Management of Generative AI Services take effect" },
  { region: "中国", topic: "dates", date: "2024-03-22", zh: "《促进和规范数据跨境流动规定》公布并施行", en: "Provisions on Promoting and Regulating Cross-Border Data Flows promulgated and in effect" },
  { region: "欧盟", topic: "dates", date: "2024-08-01", zh: "《人工智能法》生效（公报 7 月 12 日刊登，第 113 条：刊登后第二十天生效）", en: "AI Act enters into force (published July 12; Article 113: on the twentieth day after publication)" },
  { region: "欧盟", topic: "dates", date: "2025-02-02", zh: "《人工智能法》第一、二章（总则、禁止的做法）适用", en: "AI Act Chapters I and II (general provisions, prohibited practices) apply" },
  { region: "美国", topic: "dates", date: "2025-04-08", zh: "联邦法规汇编第 28 编第 202 部分（司法部的数据安全计划）生效（第 202.216 条）", en: "28 CFR Part 202 (the Justice Department's Data Security Program) takes effect (§ 202.216)" },
  { region: "欧盟", topic: "dates", date: "2025-08-02", zh: "《人工智能法》第三章第 4 节（通报机构与公告机构）、第五章（通用模型）、第七章（治理）、第十二章（罚则，第 101 条除外）和第 78 条适用", en: "AI Act Chapter III Section 4 (notifying authorities and notified bodies), Chapter V (general-purpose models), Chapter VII (governance), Chapter XII (penalties, except Article 101), and Article 78 apply" },
  { region: "美国", topic: "dates", date: "2025-10-06", zh: "第 202 部分 J 分部对受限交易的尽职调查和审计要求，以及第 202.1103、202.1104 条的报告要求开始适用", en: "Part 202's due diligence and audit requirements for restricted transactions (subpart J) and the reports of §§ 202.1103 and 202.1104 begin to apply" },
  { region: "中国", topic: "dates", date: "2025-11-01", zh: "GB/T 45654-2025 实施", en: "GB/T 45654-2025 in force" },
  { region: "美国", topic: "dates", date: "2026-01-01", zh: "加州 SB 53 生效", en: "California SB 53 takes effect" },
  { region: "中国", topic: "dates", date: "2026-06-01", zh: "YD/T 6770-2026 实施", en: "YD/T 6770-2026 in force" },
  { region: "欧盟", topic: "dates", date: "2026-07-27", zh: "2026/1744 号条例生效；《人工智能法》第 102 至 110 条适用", en: "Regulation 2026/1744 enters into force; AI Act Articles 102 to 110 apply" },
  { region: "欧盟", topic: "dates", date: "2026-08-02", zh: "《人工智能法》的一般适用日期（第 113 条第二段）", en: "general date of application of the AI Act (Article 113, second paragraph)" },
  { region: "欧盟", topic: "dates", date: "2026-12-02", zh: "《人工智能法》修订时第 5 条新增的几项（第 1 款 (ba)、(bb) 项和第 1a、1b 款）适用；2026 年 8 月 2 日前已投放市场的生成合成音频、图像、视频或文本的系统，提供方要在此日前采取必要步骤满足第 50 条第 2 款（修订后的第 111 条第 4 款）", en: "the points added to AI Act Article 5 (1(ba), 1(bb), 1a, 1b) apply; providers of systems generating synthetic audio, image, video, or text placed on the market before August 2, 2026 take the necessary steps to comply with Article 50(2) by this date (amended Article 111(4))" },
  { region: "美国", topic: "dates", date: "2027-01-01", zh: "加州州长应急服务办公室开始每年发布 SB 53 事件的汇总报告", en: "the California Governor's Office of Emergency Services starts publishing its annual aggregate report on SB 53 incidents" },
  { region: "欧盟", topic: "dates", date: "2027-08-02", zh: "原文本：《人工智能法》第 6 条第 1 款及相应义务适用；修订后由 2028 年 8 月 2 日一行取代", en: "original text: AI Act Article 6(1) and the corresponding obligations apply; replaced by the August 2, 2028 row in the amended text" },
  { region: "欧盟", topic: "dates", date: "2027-09-02", zh: "欧盟委员会发布上线后监测计划的指南和模板的期限（修订后的第 72 条第 3 款）", en: "deadline for the Commission's guidance and template for the post-market monitoring plan (amended Article 72(3))" },
  { region: "欧盟", topic: "dates", date: "2027-12-02", zh: "修订后：《人工智能法》第三章第 1 至 3 节（第 6 条第 5 款除外）对按第 6 条第 2 款和附件三归为高风险的系统适用", en: "as amended: AI Act Chapter III Sections 1 to 3 (except Article 6(5)) apply to systems high-risk under Article 6(2) and Annex III" },
  { region: "欧盟", topic: "dates", date: "2028-08-02", zh: "修订后：《人工智能法》第三章第 1 至 3 节（第 6 条第 5 款除外）对按第 6 条第 1 款和附件一归为高风险的系统适用", en: "as amended: AI Act Chapter III Sections 1 to 3 (except Article 6(5)) apply to systems high-risk under Article 6(1) and Annex I" },
  { region: "欧盟", topic: "dates", date: "2030-08-02", zh: "第三章适用日期前已投放市场或投入使用、供公共机构使用的高风险系统，提供方和部署方要在此日前采取必要步骤满足要求和义务（修订后的第 111 条第 2 款）", en: "providers and deployers of high-risk systems intended for public authorities and placed on the market or put into service before the Chapter III date take the necessary steps to comply by this date (amended Article 111(2))" },
];

// "2026-12-16" as 2026 年 12 月 16 日.
export const zhDay = (s: string) => {
  const [y, m, d] = s.split("-");
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const enDay = (s: string) => {
  const [y, m, d] = s.split("-");
  return `${MONTHS[Number(m) - 1]} ${Number(d)}, ${y}`;
};
