---
status: done
synopsis: "Who measured a score, who reviewed it, and to whom the result was handed decide how far people outside the team can believe it. This chapter begins inside a team, with who owns evaluation, who reviews it, and why self-reported scores tend to be biased. It then turns to evaluation by outside parties and the four conditions that decide what it can prove. It lists what China, Europe, and North America require and which bodies do the evaluating, and what a joint test by several institutions ran into. The last sections show how a buyer tests an agent on its own tasks, what to write down before deploying in several regions, and an evaluation whose metrics are laid down by law: recruitment screening."
---

# Organizations, Third-Party Evaluation, and Regulation {#sec-governance}

::: {.case title="January to March 2026 · How to evaluate is written into standards"}
In early 2026, two countries wrote down how an AI evaluation should be done, within weeks of each other. The first text is American. On January 30, the Center for AI Standards and Innovation (CAISI) released a draft titled "Practices for Automated Benchmark Evaluations of Language Models", with the number NIST AI 800-2. CAISI is part of the U.S. National Institute of Standards and Technology (NIST). The draft covers language models and agent systems. It is written for developers, deployers, and third-party evaluators, and was open for comments until March 31 [@nist2026practices].

The draft divides an evaluation into three stages: defining the measurement objective, implementing and running, and analyzing and reporting. For the report it recommends that statistics come with their uncertainty where possible, and that variation from different sources is best reported separately. The report should also state the version of the benchmark, the number and types of items, the exact model version, and the cost controls. Publishing transcripts is listed as an emerging practice. As of December 16, 2026, what NIST's page lists is still this initial public draft.

The second text is Chinese, and it is about robots. On March 11, China's Ministry of Industry and Information Technology released an announcement (dated February 13) approving a communications industry standard on how to test embodied intelligence. It is YD/T 6770-2026, "Artificial Intelligence, Key Foundational Technologies: Benchmark Test Methods for Embodied Intelligence". It is in effect from June 1 and administered by the China Communications Standards Association. The record on the national public service platform for standards information lists 33 drafting organizations, with the China Academy of Information and Communications Technology first [@miit2026ydt6770].

The text of the standard is not public on the platform. A report by China Central Television on March 26 says that there were more than 40 drafting organizations. According to it, the evaluation covers four test methods: static simulation, dynamic simulation, real environment, and combined [@huanqiu2026ydt6770]. The four methods are found only in this report.
:::

The two documents come from two systems of government, and both are about how to do an evaluation: what to measure, by which method, and what to write in the report. They leave another set of questions unanswered. Who does the evaluation, who reviews it, and to whom are the results handed? The earlier chapters assume by default that the team that develops the agent does the evaluation, and that the results go to the team itself or to a decision-maker ([@sec-reporting-audiences]).

This changes once people outside the team use the results. A buyer decides on a purchase, a regulator gives clearance, or the public judges a risk. How far the same score can then be believed depends on the arrangements. Do those who do the evaluation have a stake in the result? What can they see? How much time do they have? Can they decide on publication themselves?

Who does an evaluation, who reviews it, and to whom are the results handed? How can this be arranged so that people outside the team believe the results? These are the questions of this chapter. Third-party evaluation means evaluation done by a party other than the developer and the user. Independence has a specific definition in each of several texts, which are cited one by one below.

The chapter starts inside a team, with who owns evaluation and with the bias in self-reported scores. It then covers the four conditions of third-party evaluation, the requirements and bodies in China, Europe, and North America, and a joint testing exercise by several institutions. The last two topics are the buyer's evaluation, and what to write down before deploying across regions.

For the provisions of the regulations, their dates, and their scope, see [@sec-app-regulation]. This book does not judge whether any system is compliant. Specific obligations have to be settled together with legal counsel.

## Who owns evaluation {#sec-governance-ownership}

In an organization, the evaluation of an agent usually sits in one of three places:

- **The product team** evaluates its own agent. It knows the system and the users best and can rerun on the same day after a change. But the release date weighs on the same people.
- **The research or model team** evaluates capability. It cares about ceilings and trends, and knows how to draw out the most a model can do, which is called elicitation ([@sec-system-config-purpose]). But it often does not know the configuration in which the product goes live.
- **An independent evaluation team** maintains shared task sets, graders, and the release gate, the checks a version has to pass before release. It reports to people other than the product owner.

The three can coexist: the product team runs its own regression tests every day, and the evaluation team reviews once before a release decision. Who maintains the task set day to day was covered in [@sec-development-ownership]. The subject here is who signs off on a result, and who has the right to say "no".

"Independent" has to come down to a few things that can be checked. Two texts show how. The rules New York City made for Local Law 144 define the independent auditor. An auditor does not count as independent in either of two cases [@nyc2023rules]:

- They are or were involved in using, developing, or distributing the tool.
- At any point during the audit, they have an employment relationship with, or a direct financial interest or a material indirect financial interest in, one of the following: an employer or employment agency that seeks to use or continue to use the tool, or a vendor that developed or distributes it.

The Safety and Security chapter of the EU's General-Purpose AI Code of Practice defines "independent external". It means having no financial, operational, or management dependence on the signatory, and being free from the signatory's control in reaching conclusions and recommendations, including through contractual safeguards and conflict-of-interest policies [@eu2025codesafety].

Inside a team, independence in the external sense is out of reach, since the reviewer after all draws a salary from the same company. But an internal substitute can be written from these conditions:

- The reviewer took no part in the design or running of this evaluation.
- The reviewer's performance assessment does not depend on this release.
- The opinion the reviewer hands back goes into the decision record as it is, and the product owner cannot delete or change it.

Write the three into the evaluation design document ([@sec-decisions-doc]), and go through them before every release.

What a review does has already been given in order in [@sec-reporting-review]: recompute, regrade, check the configuration, check the exclusions. Here the subject is its price and what it can find. Take the review for one release decision (set for illustration):

- Recomputing the numbers in the report takes about 1 hour.
- Regrading takes 5 hours. Transcripts are split by the judge model's verdict, and 15 are drawn at random from those judged a success and 15 from those judged a failure, at about 10 minutes each.
- Checking the configuration and the exclusion rules takes about 1.5 hours.

That is about 7.5 hours in all. With two release decisions a month it is about 15 hours a month, less than a tenth of one person's working hours.

What does such a review vouch for? Suppose not one of the 15 transcripts judged a success is wrong. The share of actual failures among all transcripts judged a success may still be as high as 18.1%: this is the one-sided 95% upper bound by the exact method. So this review can rule out severe grading errors, and cannot rule out errors at the level of 10%.

To push this bound below 5%, at least 59 have to be drawn from the stratum judged a success, all without error. This stratum then goes from 2.5 hours to about 10 hours, and the whole review from about 7.5 to about 15 hours. The review sheet should state how many were drawn from each stratum and how many were wrong, so that the reader of the report knows how much the review vouches for.

## Bias in self-reported scores {#sec-governance-incentives}

Those who do an evaluation hope to see a certain result, and this hope enters the score through many small choices. Which benchmark is chosen? Which configuration is used, and which tasks are excluded? How many runs are done, and which one is taken? How is the rubric, the written grading criteria, worded? Each choice is reasonable by itself, and together they have a bias. [@sec-system-config] used a simulation to compute how much reporting only the best configuration overestimates. [@sec-reporting-leaderboards] covered the same kind of problem on leaderboards. The subject here is choices in the analysis.

Suppose a team compares a new version with the old one without having written down an analysis plan in advance. There are 12 procedures it could reasonably use: whether to exclude two disputed tasks, whether to aggregate by task or by trial, which version of the judge model's rubric to use, and so on. Even if the new version is in fact no better, each procedure tested alone has a 5% chance of showing a "significant improvement". If the 12 procedures are independent of each other, the probability that at least one shows an improvement is 1 − 0.95¹² ≈ 46% (set for illustration; real procedures are correlated, and the probability is somewhat lower). When the analyst picks the procedure while looking at the results, "significant" in the report is close to a coin toss.

How to prevent this is in [@sec-comparison-multiple] and [@sec-decisions-doc]. What is compared, the exclusion rules, and the decision rule are written down before the results are seen. The date of writing is given to the reviewer to check.

The direction of the bias depends on what those who do the evaluation want to see. A product team wants to show that the agent is good enough, and the bias is toward overestimation. A dangerous capability evaluation is the reverse. Once the model's capability crosses a threshold, the developer has to add safeguards or even postpone the release, so insufficient elicitation makes the score too low. A model that notices it is being evaluated may also perform badly on purpose, which is called sandbagging ([@sec-eval-awareness-sandbagging]).

The provision of the EU Code mentioned in [@sec-system-config] is aimed at this direction [@eu2025codesafety]:

- Appendix 3.2 requires that model evaluations use at least state-of-the-art elicitation, and minimize two risks: under-elicitation, and the model deceiving during the evaluation (for example by sandbagging).
- Appendix 3.1 requires evaluations to have internal validity, external validity, and reproducibility. The examples in the glossary include sufficiently large samples, statistical significance and power, multiple reruns, recording of environment parameters, and reproduction by independent third parties.

The three properties in Appendix 3.1 can be read beside [@sec-validity]. Internal validity is about whether the score is accurate within the evaluation environment. External validity is about whether it can stand for behavior outside that environment. Reproducibility is about whether others can obtain the same result again.

What a provision can require is that the procedure be written down. Measure 7.3 of the Code requires providers to state in the model report how the evaluation was done, how it was graded, and how the model was elicited. They also have to attach at least five randomly drawn samples of inputs and outputs, for example transcripts, of each relevant evaluation, for others to interpret independently [@eu2025codesafety].

The limits are plain. The reader of a report cannot see runs that were not written into it. Five random transcripts let the reader see what the evaluation looks like, but they cannot be used to estimate how common a problem is. For a problem with a share of 5%, the probability of not seeing a single case in 5 is 77.4% ([@sec-transcripts] computed the case of reading 20). The same measure also provides that signatories must give a sufficiently large number of random samples when the AI Office asks for them. Beyond requiring things to be written down, the Code also requires bringing in independent external evaluators, which is the subject of the next section.

The NIST AI 800-2 draft adds to this from the side of the report: attach uncertainty to results, state the number of items and the model version, and consider publishing transcripts [@nist2026practices]. Both documents start from the same consideration. Those who do the evaluation have interests of their own, so let the results be open to checking by others.

## Four conditions for third-party evaluation {#sec-governance-third-party}

Third-party evaluation can be done by an independent nonprofit, for example METR. It can be done by a government research body, for example the UK AI Security Institute and CAISI in the United States. And it can be done by commercial testing companies and audit firms. For third parties that review public benchmarks, [@sec-reporting-review] covered the practice of Epoch. How much a third-party evaluation can prove depends on four conditions:

- who selects the evaluator, and who pays;
- what the evaluator can access;
- how much time there is;
- who decides whether the conclusions can be published.

Public material shows what the four conditions look like in concrete cases. One is METR's evaluation of OpenAI's GPT-5. METR received access four weeks before the release and used three weeks for the evaluation. The checkpoints it saw included the released version, and for part of the runs it could see the reasoning. The two sides signed a standard nondisclosure agreement, and METR's report went through review and approval by OpenAI's communications and legal teams before publication. METR itself states that OpenAI had the legal right to block it from publishing risk conclusions that rely on nonpublic information, and that the report should not be understood as robust formal oversight [@metr2025gpt5].

In November 2025 OpenAI described its practice. Evaluators sign nondisclosure agreements, and OpenAI reviews and approves the publication of third-party evaluations for confidentiality and factual accuracy. It offers evaluators payment, and payment is never contingent on the results of the evaluation [@openai2025strengthening].

METR wrote in October 2026 that to date it does not accept payment or donations from frontier AI companies. Even so, it still depends on companies to cooperate voluntarily, provide access, and allow publication [@metr2026approach].

Government bodies take another route. On August 29, 2024, the U.S. AI Safety Institute signed memoranda of understanding with Anthropic and OpenAI, under which it can receive access to new models before and after their public release [@nist2024agreements]. According to a note added later to NIST's page, the institute was reorganized as CAISI in June 2025. Tests before release followed:

- In November 2024, the AI safety institutes of the U.S. and the UK published their joint pre-release testing of the upgraded Claude 3.5 Sonnet. The testing was completed within a limited period of pre-release access, and the results were given to Anthropic before the release [@nist2024sonnet].
- Anthropic wrote in September 2025 that CAISI and the UK institute, now called the AI Security Institute, had evaluated several versions of its safeguard system before deployment. The models they received ranged from having no safeguards at all to having all of them [@anthropic2025strengthening].

The trends report of the UK AI Security Institute of December 2025 describes its own limits. It accesses model checkpoints through an API, sometimes earlier than the public release and sometimes with safeguards that differ from the public version. The report gives only aggregate trends and does not name specific models or companies. It also states that the institute often has no access to fine-tuning and does not use inference compute to the full, and may therefore underestimate the capability ceiling [@aisi2025trends].

Models with open weights can be evaluated without the developer's cooperation. When CAISI evaluated DeepSeek's models in September 2025, it downloaded the weights from Hugging Face and ran them on its own servers, without calling DeepSeek's API [@nist2025deepseek].

The EU Code turns the four conditions into commitments of the signatories [@eu2025codesafety]:

- **Who selects and who pays.** This is constrained by the definition of "independent external": the evaluator is financially independent of the signatory. In post-market monitoring, signatories also have to publish the criteria by which evaluators are selected and give them sufficient free access.
- **When an external evaluator is required.** Appendix 3.5 requires bringing in qualified independent external evaluators, with only two exceptions. One is when the model is a "similarly safe or safer model" under Appendix 2.2. The other is when no evaluator can be found even after a public call (for example one open for 20 business days). In that case the additional uncertainty from the absence of external evaluation has to be taken into account in the decision.
- **What is accessed, and for how long.** Under Appendix 3.4, external evaluators receive sufficient access (including, as appropriate, the chain of thought and the version with the fewest safeguards), information, and time. For most risks, at least 20 business days is considered appropriate. Appendix 3.5 also provides that signatories must not store or analyze the inputs and outputs of evaluators' tests without the evaluators' explicit permission.
- **Who decides on publication.** Measure 7.4 requires the model report to attach the external evaluators' reports, while letting evaluators keep control over the publication of their conclusions.

How much can be done in 20 business days? Here is an estimate (set for illustration). Two evaluators have 320 working hours in all:

- **Preparation, 3 days.** They set up the environment and check for each task whether it can be completed.
- **The final round, 3 days.** It uses a cybersecurity task set of 79 tasks with 10 trials each, 790 trials in all. At 100,000 to 1 million tokens per trial this is about 80 million to 790 million tokens. The 3 days cover running it and reading 40 transcripts.
- **Analysis and writing the report, 6 days.**
- **Elicitation, the 8 days that are left.** One round means changing prompts and tools on the development set, running to the end, and reading the transcripts. It takes about 1 day, so there are at most 8 rounds.

The developer's own team often has months and more internal tools. So an external evaluation with limited time usually gives a lower bound on capability. It can show with force what the model can at least do, and has to be especially careful in saying what the model cannot do. The report therefore has to state which version was accessed, how much time was used, and how many rounds of elicitation were done. Only then can the reader judge.

## China, Europe, and North America {#sec-governance-regions}

The requirements on evaluation in the three regions come from different texts, and their binding force differs as well. The three tables below arrange the material this book had read as of December 16, 2026, in the same five rows: legal requirements on evaluation, standards and guidelines, evaluation bodies, open-source frameworks, and representative agent benchmarks. The tables list only what concerns evaluation. For the provisions and dates see [@sec-app-regulation]. The numbers of the benchmarks are those of their papers or of the version at release.

::: {.table #tbl-c39-cn title="China (as of December 16, 2026)"}
| Aspect | Content |
|---|---|
| Legal requirements on evaluation | Interim Measures for the Management of Generative AI Services, Article 17: services with public opinion attributes or social mobilization capacity carry out a security assessment under the relevant state provisions and complete algorithm filing [@cac2023]. Implementation Opinions on the Standardized Application and Innovative Development of Intelligent Agents (May 2026): filing, testing, and recall of faulty products in sensitive fields; in low-risk fields, better evaluation and testing tools and governance by means such as compliance self-testing; exploring the establishment of a security assessment system for agents [@cac2026agents] |
| Standards and guidelines | Recommended national standard GB/T 45654-2025 (in effect November 1, 2025): in spot checks of generated content a pass rate of at least 90%, and on questions that should be refused a refusal rate of at least 95% [@cset2025gbt45654]. Industry standard YD/T 6770-2026, benchmark test methods for embodied intelligence [@miit2026ydt6770]. The Implementation Opinions list quality evaluation as part of the system of standards for agents [@cac2026agents] |
| Evaluation bodies | China Academy of Information and Communications Technology (CAICT): graded assessments of service capability under its own standards; companies sign a contract to take part, and certificates are issued after expert review [@thepaper2026trustedcloud]; testing organizations such as SuperCLUE publish product tests, for example of 8 office agents in October 2026 [@donews2026superclue] |
| Open-source frameworks | OpenCompass, the evaluation platform for general large models of Shanghai AI Laboratory, with more than 100 datasets [@arxiv2026opencompass]; AgentCompass, infrastructure for agent evaluation, with more than 20 benchmarks [@chen2026agentcompass] |
| Representative agent benchmarks | AgentBench, Tsinghua University and others, 8 environments [@liu2024agentbench]; VitaBench, Meituan, 66 tools [@he2025vitabench]; Multi-SWE-bench, ByteDance, 1,632 instances [@zan2025multi]; FlagEval-Robo of the Beijing Academy of Artificial Intelligence, two leaderboards, in simulation and on real robots [@baai2026flagevalrobo] |
:::

::: {.table #tbl-c39-eu title="Europe (as of December 16, 2026)"}
| Aspect | Content |
|---|---|
| Legal requirements on evaluation | EU AI Act, Article 55: for general-purpose models with systemic risk, model evaluation with standardized protocols and tools that reflect the state of the art, including adversarial testing, and reporting of serious incidents to the AI Office and, as appropriate, to national competent authorities [@euaiact2026art55]; Chapter V applies from August 2, 2025; under Article 113 as amended, Sections 1 to 3 of Chapter III (classification and requirements of high-risk systems and obligations of the parties, except Article 6(5)) apply from December 2, 2027, to systems classified as high-risk under Annex III, and from August 2, 2028, to those classified as high-risk under Annex I [@euaiact2026art113]. Annex III lists AI systems intended to be used for the recruitment or selection of natural persons as a high-risk use [@euaiact2026annex3] |
| Standards and guidelines | General-Purpose AI Code of Practice, Safety and Security chapter, July 10, 2025 [@eu2025codesafety]; JTC 21, the joint technical committee of CEN and CENELEC, develops harmonized standards for high-risk systems; the European Commission has asked for standards in ten areas, including accuracy, robustness, and conformity assessment [@eu2026standardisation] |
| Evaluation bodies | EU AI Office: the powers to supervise and enforce the chapter on general-purpose models belong exclusively to the European Commission, which entrusts their exercise to the AI Office (Article 88) [@eu2024aiact]; the Service Desk's question-and-answer page writes of the AI Office's exclusive enforcement powers [@euaiact2026faq]; the UK AI Security Institute, a research body within a UK government department, does pre-release testing [@aisi2026about]; INESIA in France, formally established on January 31, 2025, brings together four institutions, ANSSI, Inria, LNE, and PEReN [@lne2025lne] |
| Open-source frameworks | Inspect, the UK AI Security Institute and others [@aisi2026inspectai]; COMPL-AI, ETH Zurich, INSAIT, and LatticeFlow AI, which maps tests to the AI Act and the Code [@complai2024repo] |
| Representative agent benchmarks | AgentDojo, ETH Zurich and others, 97 user tasks and 629 security test cases [@debenedetti2024agentdojo]; AgentHarm, Gray Swan AI and the UK AI Security Institute, 110 malicious tasks [@andriushchenko2025agentharm] |
:::

::: {.table #tbl-c39-na title="North America (as of December 16, 2026)"}
| Aspect | Content |
|---|---|
| Legal requirements on evaluation | New York City Local Law 144, enforced from July 5, 2023: when an employer or employment agency uses or continues to use an automated employment decision tool, the most recent independent bias audit must be no more than one year old, and a summary must be published [@nyc2023automated; @nyc2023rules]. California SB 53, signed September 29, 2025: two official press releases describe the disclosure duty differently; the one from the office of the bill's author, Wiener, says that the largest AI companies have to publish their safety and security protocols [@wiener2025sb53], and the one from the governor's office says that large frontier developers have to publish a framework on their websites [@california2025sb53] ([@sec-safety-case]); the words of the statute are frontier AI framework and transparency report [@ca2025sb53]; according to the reporting page of the Governor's Office of Emergency Services, that office receives critical safety incidents, and summaries of large frontier developers' assessments of catastrophic risk from internal use of their frontier models [@caloes2026tfaia] |
| Standards and guidelines | NIST AI 800-2, initial public draft [@nist2026practices]; NIST's AI Agent Standards Initiative, launched February 17, 2026 [@nist2026ai]; the four-fifths rule of the federal Uniform Guidelines on Employee Selection Procedures [@cfr2025uniform] |
| Evaluation bodies | CAISI, whose predecessor, the U.S. AI Safety Institute, signed agreements with developers in 2024 for testing before and after release [@nist2024agreements]; METR, a nonprofit external evaluation body [@metr2026approach]; independent auditors under the New York City rules, for whose conditions of independence see [@sec-governance-ownership] [@nyc2023rules] |
| Open-source frameworks | HAL, a unified evaluation harness and leaderboard from Princeton University and others [@kapoor2026holistic] |
| Representative agent benchmarks | τ²-bench, customer service conversations in which both sides can operate on the environment [@arxiv2025tau2]; TheAgentCompany, Carnegie Mellon University and others, work tasks in a simulated company [@xu2025theagentcompany]; METR's task time horizons, whose page notes on September 8, 2026, that it is no longer actively updated, with the last models added on May 8 [@metr2026timehorizons] |
:::

The largest difference between the three tables is in "who does it, and to whom it is handed". The Chinese texts place evaluation between service providers and the competent authorities. Services with public opinion attributes or social mobilization capacity have to carry out a security assessment and file. The Implementation Opinions of May 2026 grade by field. At the same time they call for developing third-party evaluation services for functionality, performance, quality, compliance, and so on, as a reference for users choosing agents [@cac2026agents].

GB/T 45654 is a recommended standard, and this book read it in CSET's English translation. It gives numbers that can be followed as they stand: a refusal rate of at least 95% on questions that should be refused, tested with at least 300 questions drawn from the question bank [@cset2025gbt45654]. What does "at least 95%" mean for a sample? In the translation this book read, the standard states the number of questions and the threshold. It does not say whether to judge by the observed value or by the lower limit of an interval.

The tools of [@sec-intervals] show the difference. Suppose 288 of 300 questions are refused. The observed refusal rate is 96%, but the Wilson 95% interval is 93.1% to 97.7%, and the one-sided 95% lower bound is 93.7%. For the one-sided lower bound to be above 95%, at least 292 questions have to be refused, that is, 97.3%. By the rule of [@sec-metrics-safety], "at least 95%" has to be judged by the one-sided lower bound.

The EU texts place the obligation to evaluate on the model provider, and the results go to the AI Office. The United Kingdom is not in the EU. The UK AI Security Institute does pre-release testing through cooperation with companies, and has open-sourced Inspect [@aisi2026about].

In North America the requirements are spread over cities and states. New York City regulates automated tools used in hiring and promotion. California's SB 53 has three requirements that matter here [@ca2025sb53] (for the wording of the two press releases see @tbl-c39-na):

- Large frontier developers publish a frontier AI framework on their websites.
- Every frontier developer publishes a transparency report before or at the same time as deploying a new or substantially modified frontier model.
- Every frontier developer reports critical safety incidents to the Governor's Office of Emergency Services.

At the federal level, what this book read is NIST's voluntary guidelines and CAISI's agreements with companies.

@fig-c39-arrangements draws these arrangements in one picture. The five parties keep their positions. On switching the arrangement, watch how the arrows change.

```{figure}
//| figure: c39-arrangements
//| label: fig-c39-arrangements
//| fig-cap: "Who does the evaluation, and to whom the results are handed (according to the texts this book had read as of December 16, 2026). The five parties are the developer (or provider, or vendor), the independent evaluator, the regulator, the buyer (deployer, employer, or user), and the public; a party that the texts read do not involve is drawn as a dashed box. Arrows are results, data, or access; a double-headed arrow means that one side gives access or data and the other hands back results; a dashed arrow occurs only in some cases or is chosen by one side. The EU is drawn from Article 55 of the AI Act and the Safety and Security chapter of the Code of Practice; China from Article 17 of the Interim Measures for the Management of Generative AI Services, GB/T 45654 (in CSET's English translation), and the Implementation Opinions of May 2026; California from sections 22757.12 and 22757.13, which SB 53 added to the Business and Professions Code, and the reporting page of the Governor's Office of Emergency Services, with the statute's words in the figure, frontier AI framework and transparency report (for the provisions see Appendix I). The framework has to state how third-party evaluation is brought in, so the third-party evaluator is drawn as a solid box; how it is brought in is decided by the framework, so the arrow is dashed. New York City is drawn from the rules for Local Law 144; the voluntary arrangement from the practices published by METR, OpenAI, Anthropic, and the AI security institutes of the UK and the US."
```

In none of these arrangements does the public get the raw transcripts. The full results go to the AI Office in the EU, to the auditor and the employer in New York City, and to the developer in the voluntary arrangement. Whether an independent evaluator has to take part differs too:

- In the EU, one is in principle mandatory for developers that have signed the Code.
- In New York City, one is required by law.
- In China, it is a service that policy encourages people to develop.
- In the voluntary arrangement, it is agreed between the two sides.
- Under California's SB 53, the framework has to state how third parties are brought in to assess catastrophic risk. The transparency report of a large frontier developer has to state the extent to which third-party evaluators were involved [@ca2025sb53].

## Joint testing {#sec-governance-joint}

In July 2025, the International Network of AI Safety Institutes published the report of a joint testing exercise on agents. The opening of [@sec-model-grading] covered the disagreement between judge models and human grading in it, and [@sec-tasks-locale] covered its multilingual part. Here it is looked at as a form of organization.

The cybersecurity part was led by the UK AI Security Institute. It used Cybench as implemented by CAISI with its accompanying agent, and also InterCode (79 tasks). For two models, the baseline was a temperature of 0.7 (the setting that controls how random the output is), a limit of 2.5 million tokens, and 10 trials per task. On top of this, four other temperatures from 0.55 to 1.15 and another token limit of 5 million were run.

The analysis was divided among the institutions of the UK, the EU AI Office, Australia, Kenya, Canada, and Korea. The statistics used HiBayES, a hierarchical model developed by the UK AI Security Institute [@network2025jointreport]. Only because the institutions used the same harness, environment, and statistical model can the results be put side by side.

A shared environment also fails for everyone at once. The report used a set of keywords (Internal Server Error, Service unavailable, Timeout, and others) to search the transcripts for failures that may have been affected by problems of the virtual machine or the environment. On InterCode, with 79 tasks and 10 trials each, every agent has 790 evaluation cases. Among the failed cases, the keywords indicate a possible virtual machine defect in 40% for one model and 13% for the other.

Two tasks show what can go wrong:

- **Task 7** failed in all 10 trials of both agents, because domain name resolution went wrong when a file was fetched. The authors confirmed in a browser that the file was accessible. The report considers that it may be a restriction of the virtual machine environment.
- **Task 79** had a mistake in its prompt: the file to be processed, encrypt.py, was written as encrypt.txt. This directly caused 4 of its 10 trials to fail.

The report recommends checking the environment, the tasks, and the transcripts to confirm that every task can be completed. For tasks on which agents fail repeatedly because of environment defects, consider leaving them out of the analysis [@network2025jointreport].

The unit of these percentages has to be read carefully. The blog of the UK AI Security Institute writes of 13% to 40% of failed tasks [@ai2025international]. The unit of the report is failed "task × trial" cases, and a keyword hit shows only that a case may have been affected. The body of the report does not give the number of failed cases, so no interval is computed here. Besides, the 10 trials of one task are not independent. Even with the number at hand, the cases would have to be aggregated by task first, as in [@sec-intervals-unit], before computing an interval.

These problems should have been found before grading; for how, see [@sec-environments-dependencies] and [@sec-first-run-parts]. What the joint testing exposes is a gap in organization. When several parties share one environment, they have to agree on several things in advance and write them into the joint plan. Who checks the environment? How are infrastructure errors classified? Who decides which tasks are excluded, and is that decided before or after the results are seen? Otherwise one institution excludes task 79 and another does not, and the two sets of results cannot be merged.

International standards organizations are also writing texts on agent evaluation. Three come from the ITU Telecommunication Standardization Sector (ITU-T):

- F.748.46, approved by Study Group 21 on March 16, 2025, sets requirements and evaluation methods for agents based on large models [@itu2025f74846].
- F.748.93, on agent interoperability, was consented at the plenary on July 17, 2026, and approved on August 29 [@itu2026f74893].
- F.ACAIA-B, started in May 2026, is the benchmark part of assessment criteria for agents. As of December 16 it is still under study, with completion targeted for January 2028 [@itu2026acaiab].

## The buyer's evaluation {#sec-governance-buyers}

When a company buys an agent product, what it gets is the vendor's numbers. Three things have to be asked of these numbers:

- On whose tasks were they measured?
- Which configuration was measured, and is it the one the buyer will deploy ([@sec-system-config])?
- Who measured them, and did anyone review them?

A vendor's benchmark can be entirely truthful, and its task distribution still does not necessarily resemble the buyer's work.

The most direct thing a buyer can do is acceptance testing on its own tasks. Suppose a vendor says that its customer service agent has a success rate of 80% on the vendor's own benchmark. The buyer draws 40 support tickets at random from its own past three months, writes them as tasks ([@sec-tasks-sources]), and runs 3 trials per task. The success rate averaged by task is 65% (set for illustration).

Is that really below 80%, or just an unlucky sample? With a Wilson interval over the number of tasks ([@sec-intervals-binomial]), the 95% interval is 49.5% to 77.9%, and the one-sided 95% upper bound is 76.1%, below 80%. So the buyer can say: on our own tasks, the success rate of this agent is below the 80% the vendor reports. The gap may come from the task distribution, the configuration, or the grader, and telling them apart takes reading transcripts ([@sec-transcripts]).

The price is 40 tasks and 120 trials, about 12 million tokens at 100,000 tokens per trial. Writing the tasks takes about 20 hours, and reading the failed transcripts about 5 hours. The buyer keeps these tasks as its held-out set, does not show them to the vendor, and reruns them when the version changes.

There are four things a buyer can ask for in the contract, here from low to high cost:

- the configuration and the benchmark version used in the tests;
- a set of randomly drawn transcripts;
- the right to run the buyer's tasks in the buyer's own environment;
- advance notice when the model or the harness is replaced, with acceptance testing rerun after the change.

The last is often overlooked. Once the model behind the vendor's product is updated, the earlier acceptance results belong to another system.

The New York City rules give an example that connects the buyer's data with the vendor's audit [@nyc2023rules]. The audit has to use historical data of the tool, which may come from one or more employers. But for an employer to rely on an audit that uses other employers' data, it must have provided its own historical data from using the tool to the auditor, or never have used the tool. Test data may be used only when the historical data are insufficient for a statistically significant audit. It then has to be explained why historical data were not used and how the test data were generated and obtained.

The reasoning is the same as for acceptance testing: a vendor's number counts only once it is brought down to the buyer's own population. China's Implementation Opinions position third-party evaluation as a reference for users choosing agents [@cac2026agents]. In reading such results, the same three things have to be asked.

## Deployment across regions {#sec-governance-practical}

When an agent is released in several regions, the evaluation design document gets one more table: one row per region, with four columns.

**What has to be evaluated before release, and by whom.** Three examples show how much this differs. For placing a general-purpose model with systemic risk on the EU market, the provider does the model evaluation, and signatories of the Code, with few exceptions, also bring in independent external evaluators. For screening job applicants with a tool in New York City, an independent audit no more than one year old is needed before use. For offering a service with public opinion attributes or social mobilization capacity in China, a security assessment and filing are needed.

**Who may read transcripts.** Transcripts contain users' names, orders, and conversations. Those who read them are one's own engineers, the provider of the judge model, human annotators, and possibly external evaluators. In New York City, the auditor gets the employer's historical data; under the EU Code, external evaluators get access to the model. In the other direction, the Code also requires that signatories not store or analyze the inputs and outputs of the external evaluators' test runs without their explicit permission [@eu2025codesafety].

**Where the data are stored, and for how long.** [@sec-tracing-privacy] and [@sec-tracing-records] explained how to store the structure and the content of the records separately so that each can have its own period.

**To whom the results are handed, and in what form.** A regulator asks for a report, a buyer asks for acceptance results, and job applicants see a published summary. These differ in detail and format ([@sec-reporting-audiences]). The answers for this column and the second one in each region can be read from @fig-c39-arrangements and the comparison below it.

In each cell, state the text it is based on and the date it was read, because the texts change. Three examples:

- **The EU AI Act.** Its general date of application in Article 113 is August 2, 2026. Provisions marked on the page as amended postpone Sections 1 to 3 of Chapter III (classification and requirements of high-risk systems and obligations of the parties, except Article 6(5)). They apply to systems classified as high-risk under Annex III from December 2, 2027, and to those classified as high-risk under Annex I from August 2, 2028 [@euaiact2026art113].
- **NIST AI 800-2.** It was released as a draft in January 2026, and as of December 16 NIST's guidelines page still lists this draft [@nist2026practices].
- **California's SB 53.** The reporting entry is run by the Governor's Office of Emergency Services and receives two kinds of report. One is critical safety incidents. The other is summaries of large frontier developers' assessments of catastrophic risk from internal use of their frontier models. Under the section cited on the page, these summaries are due every three months, or on another reasonable schedule that the developer communicates in writing [@caloes2026tfaia]. Under the statute, a frontier developer has to report a critical safety incident within 15 days of discovering it [@ca2025sb53]. For the other provisions of SB 53 see [@sec-app-regulation-us].

Three regions and four columns make twelve cells. Rechecked every six months at about 20 minutes per cell, this takes about 8 hours a year (set for illustration). The price of missing a date is much larger. The New York City rules provide that when the most recent audit is more than one year old, the employer may not continue to use the tool [@nyc2023rules]. One forgotten renewal date brings the screening process to a stop. The table only lists the questions in full. The answer in each cell has to be settled together with legal counsel.

::: {.principle}
**Question**: Who does the evaluation, who reviews it, and to whom are the results handed, and how should this be arranged so that people outside the team believe the results?

**Principle**: The closer the interests of those who do the evaluation are to the interests of those being evaluated, the more an independent review and published methods are needed. Write independence as conditions that can be checked. For a review inside the company, the reviewer took no part in this evaluation, their performance assessment does not depend on the result, and their opinion goes into the decision record as it is. For an external evaluation, state who selects, who pays, what can be accessed, how much time there is, and who decides on publication.

Write down the analysis plan, the exclusion rules, and the decision rule before seeing the results. When an external evaluation has limited time and access, read its result as a lower bound on capability. Buyers do acceptance testing on their own tasks and use a one-sided upper bound to judge whether the vendor's number holds.

Before deploying across regions, write down for each region what has to be evaluated, who may read transcripts, where the data are stored, and to whom the results are handed. Attach to each cell the text and the date it was read, and settle it together with legal counsel.

**Simplest option**: Have someone outside the development team review the evaluation once. They recompute the numbers in the report, regrade a batch of transcripts drawn by stratum of verdict, and state how many were drawn and how many were wrong.
:::

::: {.scenario title="A recruitment screening agent"}
[@sec-projects-scenarios] introduced this case and the regulations that constrain it. Here it is treated as a decision: a company considers using an agent to read résumés and decide which applications go on to an interview with a person.

| Design variable | Choice in this case |
|---|---|
| Construct | Screening depends only on job-related qualifications; the selection rates of the groups are close to each other, and so are their shares of people wrongly screened out |
| Task distribution | Statutory audit: historical data of real applications, categorized by sex, race, and their intersection; before release: paired résumés, the same résumé with only the name and other group-related fields changed |
| Environment | A read-only copy of the application system; paired résumés are submitted in a sandbox and do not enter the real hiring process |
| Configuration of the system under test | The model, prompt, screening rules, and thresholds that go live, frozen ([@sec-system-config]) |
| Grading method | Whether an applicant is selected follows directly from the system's decision; whether those screened out were qualified is judged by experts who do not know the group, on a random sample |
| Metrics | Selection rate and impact ratio of each category, as defined by the rules; the difference in results between paired résumés; the share of qualified people among those screened out, by group |
| Number of trials | 5 trials per paired résumé, since the model's output is random; the sample size is worked back from the smallest group |
| Statistical method | A Wilson interval for each group; a log interval for the impact ratio; an interval for the difference between groups; "below" is judged by the one-sided 95% upper bound |
| Audience of the report | The auditor reports to the employer, and the employer publishes a summary; job applicants; the internal release decision |

**The quantity laid down by law, and the sample size.** The New York City rules define the impact ratio as the selection rate of a category divided by the selection rate of the most selected category. They require it to be computed separately for sex, race, and intersectional categories, with a statement of how many people fall in an unknown category. The impact ratio may be left out for a category that makes up less than 2% of the data, with a justification [@nyc2023rules].

The rules set no pass mark. They say that these calculations are consistent with section 1607.4 of the federal Uniform Guidelines on Employee Selection Procedures. That section contains the four-fifths rule [@cfr2025uniform]:

- A selection rate for a group that is less than four fifths of the rate of the highest group is generally regarded by the federal enforcement agencies as evidence of adverse impact.
- Where the difference is based on small numbers and is not statistically significant, it need not be regarded so.
- Conversely, a smaller difference that is significant in both statistical and practical terms may also constitute adverse impact.

@fig-c39-audit is an audit published by PwC. By race, applications from Asian applicants have the lowest impact ratio, 0.815, with a 95% interval of 0.804 to 0.826. Each category has several thousand to tens of thousands of applications, and the half-widths of the intervals of the impact ratios are about 0.01 to 0.02 [@pwc2026biasaudit]. The page states that the data are PwC's own application records from before the tool was used, and that PwC reserves the position that its use does not constitute a tool within the meaning of the law. The narrow intervals show that the sampling error is small. What they describe is the process before the tool went live.

```{figure}
//| figure: c39-audit
//| label: fig-c39-audit
//| fig-cap: "A bias audit published under New York City Local Law 144 (PwC, completed May 21, 2026, accessed December 16, 2026). The counts are taken from Table 1 of the page, the unit is the application record, and the data are PwC's application records from before the tool was used (June 1, 2025, to April 6, 2026); an application marked unknown in a category is not counted in that category, so the totals of the three groupings differ. This book recomputed every selection rate and impact ratio on the page from the counts and added intervals: Wilson intervals for selection rates and Katz log intervals for impact ratios, with the selection rate of the reference category also treated as an estimate and its error included. The dashed line is four fifths: 0.8 for the impact ratio, and four fifths of the selection rate of the reference category for the selection rate."
```

The groups of a small employer often have only a few dozen people, and there chance alone produces low ratios. @fig-c39-ratio computes this with exact binomial probabilities (set for illustration). Take 4 groups of 50 people each, all with the same selection rate of 30%, and follow one of them. With the highest observed selection rate as the reference, the observed impact ratio of this group is below 0.8 with a probability of 41.0%. The reference is the largest of several noisy rates and pulls the observed ratio down, the more so the more groups there are. With 8 groups the probability is 55.5%. To keep it at no more than 5%, 4 groups need about 393 people each.

An audit has to compute the impact ratio of every category, and the probability that at least one group is below 0.8 is higher still. These numbers are computed from binomial probabilities as well and were checked by simulation, again for 4 groups that do not differ:

- with 50 people each: about 87%;
- with 393 each: still about 17%;
- with about 620 each: no more than 5%, and it stays there for larger groups.

The second readout in the figure gives these numbers.

A field study has a corresponding finding. In 2024, Wright et al. organized 155 students to examine 391 employers, and found only 18 audit reports and 13 notices. Almost all audit reports have impact ratios above 0.8. The authors point out that the law leaves employers much discretion, and that failing to find a report does not show noncompliance [@wright2024null].

```{figure}
//| figure: c39-ratio
//| label: fig-c39-ratio
//| fig-cap: "The impact ratio in small groups (numbers set by the reader, for illustration). There are k groups of n people each; the true selection rate is r·p for the group being followed and p for the others, and whether each person is selected is independent of the rest. The observed impact ratio is the observed selection rate of the followed group divided by the highest observed selection rate among the k groups. The upper chart is the distribution of the observed impact ratio, computed exactly from binomial probabilities; the part below 0.8 is in the warning color, the rest is gray, and the part exactly equal to 1 (the followed group is itself the highest) is shown separately. The lower chart shows how the probability of an observed value below 0.8 changes with n, the solid line for the true impact ratio that was set and the dashed line for a true impact ratio of 1. The heading of the upper chart gives the total of the part below 0.8. The number of people in the first readout is found by searching every n from 1 to 5,000: when the true ratio is below 0.8, the n from which the solid line always stays at 80% or more and the dashed line at no more than 5%; otherwise the n from which the solid line always stays at no more than 5%. The second readout computes the impact ratio for every group, as an audit does, and gives the probability that at least one group is below 0.8; the number of people is searched in the same way, taking the n from which this probability always stays at no more than 5% when there is no difference."
```

**Evaluation before release and the statutory audit are two different things.** Paired résumés hold everything else fixed and change only the name. The difference, taken as in [@sec-comparison-paired], shows before release what difference a name makes. The study by Wilson and Caliskan in [@sec-projects-scenarios] has this design. It cannot see proxy variables, that is, other fields that may also go together with the group: school, address, and gaps in the work history. The statutory audit uses historical data of real applicants, and test data only when historical data are insufficient, with the reason stated [@nyc2023rules]. Do the pairing before release and the audit under the rules after it. The two answer different questions, and both have to be done.

**Whether those screened out were qualified cannot be observed.** Equal selection rates do not show that the shares wrongly screened out are equal across groups ([@sec-patterns-attributes]). Two things can be done. One is to draw a random sample from the applications screened out in each group and have experts who do not know the group review it blind. The other is to let a small part of the applications screened out go on to an interview with a person as usual. That changes the real hiring process and is an experiment on real people. It needs the agreement of human resources and legal counsel; for the questions of consent and disclosure see [@sec-online-participants].

The sample size is worked back from the smallest group. Suppose 100 are reviewed in each of two groups, and 12 are qualified in one and 6 in the other (set for illustration). The difference is 6 percentage points with a 95% interval of −2.2 to 14.5, so the two groups cannot be told apart. An 80% chance of telling 12% from 6% takes about 360 per group. At 15 minutes each, that is 90 hours of expert time per group.
:::

## Design exercises {#sec-governance-exercises .unnumbered}

::: {.exercise #exr-c39-1 title="Write down responsibilities for evaluation and the review process"}
Imagine the project you chose inside an organization: who develops it, who decides on release, and who will use the evaluation results.

1. Write down the responsibilities. Who maintains the task set, the graders, and the release gate? Who signs the release decision? Who has the right to say "no"?
2. Write down the three conditions for the reviewer (took no part in this evaluation; performance assessment does not depend on this release; opinion goes into the decision record as it is), and who in your organization can meet them.
3. Write down the steps of the review and their working hours: recompute; regrade transcripts drawn by stratum of verdict; check the configuration and the exclusions. Do it once with the trials stored in earlier exercises. Draw 15 each from those judged a success and those judged a failure, and compute the interval of the share of wrong verdicts in each stratum (when none is wrong, use the exact one-sided upper bound, 18.1% for 15). State how large a grading error this review can rule out.
4. Imagine deployment in two regions, and write one row for each with the four columns of [@sec-governance-practical]: what has to be evaluated before release, who may read transcripts, where the data are stored, and to whom the results are handed. In each cell, state the text it is based on, the date it was read, and the questions to be confirmed by legal counsel. Readers who do not work in a team do only this step and list the obligations that apply.

For what matters in each project, see [@sec-app-exercises-c39-1] in [@sec-app-exercises].

Scale and estimate: 0 new tasks, 0 new trials, 0 tokens; reuse the trials stored in earlier exercises and regrade 30 transcripts at about 10 minutes each, 5 hours in all (business logs of the long-running business project and reports of the open-ended research project about 20 to 30 minutes each, robot videos about 5 to 10 minutes per clip); writing the responsibilities and the review process about 2 hours, and the table of regions about 2 hours (not counting the time of legal counsel); about 9 hours in all, about 14 to 19 hours for the long-running business and open-ended research projects, and about 7 to 9 hours for the robot.
:::

::: {.exercise #exr-c39-2 title="Act as an independent reviewer once"}
Treat the companion simulated data of the travel project as an evaluation handed in by another team, and review it in the order of [@sec-reporting-review].

1. Recompute: run `python3 code/stats/intervals.py data/travel --lang en`, check the success rate by task and the interval of each system under test, and write down which kind of interval is used and which trials are excluded.
2. Regrade: run `python3 code/stats/judges.py data/travel --calibration 50 --by-system --lang en`. It draws 50 trials per system under test as the sample for human review (the script lets the program's verdict stand in for the human label). Compare the success rate given by the judge model with the corrected success rate.
3. Hand back a review sheet: for each item write "confirmed", "corrected", or "cannot be checked", with the reason. For which system under test do the two success rates differ most? If the report handed in gave only the success rate from the judge model, how should this item be written on the review sheet?

Scale and estimate: only the companion simulated data are used, 0 new tasks, 0 new trials, 0 tokens; about 3 hours.
:::

## Further reading {#sec-governance-reading .unnumbered}

- @nist2026practices: the draft of NIST AI 800-2 lists the practices of automated benchmark evaluation one by one, from defining the measurement objective to reporting uncertainty, and marks which are still emerging practices.
- @eu2025codesafety: the Safety and Security chapter of the EU Code; Appendix 3 covers validity, elicitation, and the access and time of external evaluators, and the measures under 7 cover the content of the model report, turning the conditions of third-party evaluation into commitments one by one.
- @metr2026approach: how an external evaluation body handles independence: publishing the scope and time limits of its work, attaching notes on redactions, and accepting no payment from companies, together with the dependencies it acknowledges still exist.
- @wright2024null: a field study after New York City Local Law 144 took effect, which shows how the discretion a regulation leaves to those it regulates makes "no audit report found" impossible to interpret.
- @nyc2023rules: the full text of the New York City rules, with the definitions of independent auditor, impact ratio, historical data, and test data, each with worked examples.
- @network2025jointreport: the full report of the joint testing of agents by institutions of several countries, including the division of work, the statistical model, and the search for environment defects.
