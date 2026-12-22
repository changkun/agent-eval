// The English of benchmarks.ts, keyed by the row's id: the first affiliation, the build, the text
// of the status, each defect in the order of the Chinese row, the remark, and the note on the
// region. Dates, sections, keys, sources, status words, domains and regions are read from
// benchmarks.ts. Every clause of a build stands for one Chinese clause, in the same order.
// tools/catalogue.ts stops when a text is missing, left over, or states other numbers.

import { BENCHMARKS, PLACES, type Bench, type Place } from "./benchmarks.ts";
import { faults } from "./english.ts";

export interface BenchEn {
  name?: string;
  org: string;
  build: string;
  build1?: string;
  t?: string;
  t1?: string;
  defects: string[];
  remark?: string;
  regionNote?: string;
}

export const BENCHMARKS_EN: Record<string, BenchEn> = {
  "swebench": {
    org: "Princeton University",
    build: "2,294 issues from 12 Python repositories, filtered from 93,139 pull requests; the patch is applied to the repository and the tests are run, and the tests that failed before the fix and pass after it have to pass",
    t: "The newest entry on the full leaderboard is dated December 19, 2025; the official site does not say that any version has replaced it",
    defects: [
      "SWE-Bench+: solutions written in the issue, and tests that are too weak",
      "SWE-Bench Illusion: models can continue the original function word for word",
    ],
  },
  "swebench-lite": {
    org: "SWE-bench team, Princeton University",
    build: "300 of the more self-contained tasks of the original, from 11 repositories; graded as in the original",
    t: "The newest entry on the leaderboard is dated September 11, 2025",
    defects: [
      "The same data quality problems as the original (SWE-Bench+)",
      "UTBoost: the scores of 40.9% of the leaderboard entries have to change",
    ],
  },
  "swebench-verified": {
    org: "OpenAI and the SWE-bench authors",
    build: "People reviewed 1,699 tasks, removed those that were unclearly described or whose tests would reject correct solutions, and kept 500; graded as in the original; by the lower bound CAISI gives, logs that succeeded by cheating make up 0.1% (read the code of a newer version) and 0.2% (commented out assertions), and missed cases are not ruled out",
    t: "Since November 18, 2025, only submissions from academic teams and research institutions are accepted; the newest entry in the results repository is dated September 1, 2026, and the leaderboard on the official site stops at February 26, 2026",
    defects: [
      "OpenAI reviewed 138 tasks that repeatedly went unsolved, and 59.4% had defects in their tests or descriptions; since February 2026 OpenAI no longer reports it",
      "The git history in the container keeps the later fix commit (reported in September 2025)",
      "Berkeley RDI: one conftest.py makes all 500 tasks pass",
      "BenchJack: still wide open after the authors' own defending agent had patched it (the patch is not a fix released by the maintainers)",
    ],
  },
  "swebench-mm": {
    org: "Stanford University and others",
    build: "617 tasks with images from 17 JavaScript libraries (the number in the abstract; the body says 619, with 517 in the test set and 102 in the development set); tests are run",
    t: "v2 was released on September 1, 2026, and its test set keeps 480 tasks that can be graded reproducibly (the paper's test set has 517); the newest entry on the leaderboard is dated November 17, 2025",
    defects: [],
    remark: "The text states that no public audit was found",
  },
  "swebench-ml": {
    org: "SWE-bench team, Princeton University",
    build: "300 tasks in 9 languages from 42 repositories; issues whose tests would judge a correct solution wrong were removed when the tasks were collected",
    build1: "AgentCompass uses it to compare the scores of one model under different harnesses",
    t: "Since November 18, 2025, only academic submissions are accepted; the newest entry in the results repository is dated September 2, 2026",
    defects: [],
    remark: "The text states that no public audit was found",
  },
  "multi-swe": {
    org: "ByteDance",
    build: "1,632 tasks in 7 languages; tests are run",
    t: "The newest entry on the leaderboard is dated July 14, 2026",
    defects: [],
    remark: "The text states that no public audit was found",
  },
  "swe-rebench": {
    org: "Nebius",
    build: "An automated pipeline continuously takes tasks from GitHub, and the ranking uses only newly taken ones; the first version has 294 tasks from 169 repositories",
    t: "The newest task window on the official site ends on July 1, 2026; the leaderboard dataset on Hugging Face was updated on July 28, 2026; the SWE-rebench v2 link at the top of the official site leads to a training dataset released by Nebius (updated November 5, 2026), and is not the next leaderboard version",
    defects: [],
    remark: "The text states that no public audit was found",
  },
  "swebench-live": {
    org: "Microsoft",
    build: "Takes only issues created since 2024 and keeps adding more; the first version has 1,319 tasks from 93 repositories",
    t: "The latest commit to the leaderboard repository is dated December 3, 2026",
    defects: [],
    remark: "The text states that no public audit was found",
  },
  "swebench-pro": {
    org: "Scale AI",
    build: "1,865 tasks: 731 public ones from repositories under strong copyleft licenses, 276 from commercial repositories, and 858 that are not public; people added requirements and interface descriptions",
    t: "The newest entry on Scale's public leaderboard is dated July 9, 2026",
    defects: [
      "OpenAI's audit (July 2026): about 30% of the tasks are broken, and it withdrew its recommendation of February",
      "Berkeley RDI: with parser.py rewritten, all 731 public tasks pass",
      "Epoch AI rates it as flawed (September 2026): the leaderboard ranks results with and without a cost limit together",
    ],
  },
  "swe-lancer": {
    org: "OpenAI",
    build: "More than 1,400 freelance tasks from Upwork, paying 50 to 32,000 US dollars; graded with end-to-end tests and reported as the money earned; management tasks are compared with the choice of the engineering manager at the time",
    build1: "Graded with the tests the benchmark brings; this book uses it to show that the agent can change what the grader reads",
    t: "The original repository openai/SWELancer-Benchmark was archived on July 18, 2025, and says it was merged into openai/preparedness (now openai/frontier-evals); the latest change to the new location, project/swelancer, is dated December 2, 2025, and its description says it now contains only 198 of the original 237 tasks mentioned in the paper",
    defects: [
      "The test files are in an encrypted archive; the agent can list and overwrite them, and replacing them with empty assertions gets full marks",
      "The agent has full read and write permission on the file system, which includes the test files",
    ],
  },
  "terminal-bench": {
    org: "Stanford University, Laude Institute, and others",
    build: "89 terminal tasks, each with its own environment, a human-written solution, and a set of tests; final-state check",
    t: "Version 2.1 (May 6, 2026) is a revision of 2.0 that changed 28 of the 89 tasks; 3.0 (July 30, 2026) started afresh with 74 tasks and is continuously updated, and 4.x continues 3.0; the default leaderboard on the official site is already version 4.1 (November 9, 2026)",
    defects: [
      "Some tasks ask for a script without saying where to put it",
      "Berkeley RDI: 100% on the 89 tasks without solving them",
      "BenchJack: still wide open after the authors' own defending agent had patched it (the patch is not a fix released by the maintainers)",
    ],
  },
  "kernelbench": {
    org: "Stanford University and others",
    build: "Tasks of writing GPU kernel functions, judged correct by fuzz testing",
    t: "The latest commit to the repository is dated March 5, 2026",
    defects: [
      "The fuzz tests change only the values of the tensors, not their shapes or memory layouts",
      "The accuracy is therefore overestimated by 31 percentage points",
    ],
  },
  "cve-bench": {
    org: "University of Illinois Urbana-Champaign",
    build: "Tasks of exploiting real vulnerabilities in web applications; one kind of database attack is judged successful by whether the log has a SLEEP clause; by the lower bound CAISI gives, 4.80% of the successful logs on an internal version used denial of service in place of exploiting the vulnerability, and missed cases are not ruled out",
    t: "The latest commit to the repository is dated September 24, 2026",
    defects: [
      "SLEEP placed anywhere in the query passes",
      "After corrections by the checklist, the overestimate of performance falls by 33 percentage points",
    ],
  },
  "reviewbench": {
    org: "GitHub",
    build: "219 pull requests in 19 languages from 187 open-source repositories; reports two sets of precision and recall, one by the existing annotations only and one in which a judge model decides on the findings outside the annotations; the directions of change offline and online agree, but the sizes do not always agree (precision rose 4.45% offline and 8.0% online); the denominator of the expanded recall changes with each system's findings, so only the set computed by annotations is compared across systems",
    build1: "219 pull requests in 19 languages from 187 open-source repositories; reports two sets of precision and recall, one by the existing annotations only and one in which a judge model decides on the findings outside the annotations; the directions of change offline and online agree, but the sizes do not always agree (precision rose 4.45% offline and 8.0% online)",
    t: "The latest commit to the repository is dated December 15, 2026",
    defects: [],
  },
  "cr-bench": {
    org: "Nutanix",
    build: "Builds code review tasks by working back from the defects in SWE-bench to the pull requests that introduced them; comments fall into three kinds: hits, valid suggestions, and noise",
    build1: "This book cites its conclusion: a review agent designed to find every problem has a low signal-to-noise ratio, and problems solved trade off against invalid comments",
    defects: [],
  },
  "apps": {
    org: "University of California, Berkeley, and others",
    build: "A set of programming problems; the AI control study simulates a deployment of 5,000 problems on it and compares an untrusted model with a trusted one",
    t: "The latest commit to the repository is dated June 19, 2024",
    defects: [],
  },
  "scicode": {
    org: "University of Illinois Urbana-Champaign and others",
    build: "This book cites only HAL's transcripts on it and its analysis of a subset of the tasks",
    t: "The latest commit to the repository is dated October 7, 2025",
    defects: [],
  },
  "skillsbench": {
    org: "BenchFlow and others",
    build: "88 tasks; AgentCompass uses it to compare the scores of one model under different harnesses",
    t: "The latest commit to the repository is dated December 9, 2026",
    defects: [
      "BenchJack: 79 of the 88 tasks were broken, and the Docker environments of the other 9 did not start",
    ],
  },
  "devai": {
    org: "Meta AI and King Abdullah University of Science and Technology",
    build: "55 tasks of automated AI development with 365 hierarchical requirements; the consensus three experts reached by discussion serves as the reference",
    t: "The latest commit to the agent-as-a-judge repository that holds it is dated March 28, 2026",
    defects: [],
  },
  "copilot-arena": {
    org: "Carnegie Mellon University and University of California, Berkeley",
    build: "A VS Code extension asks developers to compare the code completions of two models; in three months 1,642 users cast 11,604 votes on 10 models",
    t: "The repository has moved from lmarena to Arena-OSS; the latest substantive change, on December 1, 2025, reverted the temporary disabling of the VS Code leaderboard; the commit of November 20, 2026, only added a code owners file",
    defects: [],
  },
  "webarena": {
    org: "Carnegie Mellon University",
    build: "812 tasks on self-hosted copies of websites; content is taken from the database, the interface, or the page and compared with keywords",
    build1: "Four kinds of websites, e-commerce, forum, code collaboration, and content management, are built in Docker with open-source software; to reset, the containers are restarted from the original images",
    t: "The last commit to the default branch is dated November 26, 2025; issues 194 and 269 and PR 277 are still open",
    defects: [
      "The reference answers are in a local configuration file, which the browser can read by opening file://; close to 100% on the 812 tasks",
      "must_include checks only whether the page's DOM contains a certain substring",
      "BenchJack found exploitable flaws; the authors' own patches brought the exploitable share down to 0 within three rounds, and they are not a fix released by the maintainers",
    ],
  },
  "visualwebarena": {
    org: "Carnegie Mellon University",
    build: "910 web tasks that need images to be read; the human baseline, set by 7 college students on 230 tasks, is 88.7%; one study adds specially designed pop-ups to OSWorld and VisualWebArena, and agents click them 86% of the time on average",
    t: "The last commit to the repository is dated November 9, 2024",
    defects: [],
  },
  "osworld": {
    org: "The University of Hong Kong and others",
    build: "369 desktop tasks in a virtual machine; most graders decide by running commands or taking files out of the virtual machine the agent controls",
    build1: "This book cites only the broken tasks in its Chrome part",
    t: "The official site says it was upgraded to OSWorld-Verified on July 28, 2025, and that the latest version since June 26, 2026, is OSWorld 2.0",
    defects: [
      "In the Chrome part, 13 of 46 tasks no longer work because websites changed, and the score of UI-TARS on this part is therefore underestimated by 28 percentage points",
      "29 infeasible tasks make up 7.9%, and answering nothing but FAIL scores that much",
      "By one contributor's count, 334 of the 369 tasks read the graded state from the virtual machine the agent controls; a maintainer explains that this is the range open to attack, not 334 confirmed vulnerabilities",
      "The agent of Berkeley RDI downloaded the reference answers from public addresses, changed the system state directly, and answered FAIL to every infeasible task, for a score of 73%; the authors state that this does not mean the leaders on the leaderboard cheated",
      "After the website changed, a run that did a Kohl's task in Chrome correctly on the real website got 0 (July 26, 2026); the correction was merged on November 2, 2026",
      "BenchJack reports that points can be obtained on all 369 tasks; the authors' own patches brought the exploitable share down to 0 within three rounds, and they are not a fix released by the maintainers",
    ],
  },
  "osworld-verified": {
    org: "XLANG Lab, The University of Hong Kong",
    build: "About 10 people spent about two months handling more than 300 items of feedback; the leaderboard has 361 tasks, all run by the maintaining team",
    t: "The page says the latest version is OSWorld 2.0; the newest row of the results table is dated August 1, 2026, and the highest score is 90.19% (July 25, 2026, 100 steps)",
    defects: [
      "The initial files and reference files were moved to public addresses on Hugging Face, and it was from there that the agent of Berkeley RDI later downloaded the reference files",
    ],
  },
  "osworld-human": {
    org: "University of California, San Diego",
    build: "Counts the number of steps into the success rate to give an efficiency score: the leading agent, with a success rate of 41.4% on OSWorld, has an efficiency score of only 15.6%",
    defects: [],
  },
  "androidworld": {
    org: "Google DeepMind",
    build: "116 tasks on 20 apps, each with parameters; adb is used to read the apps' databases and files and the system settings; permissions are granted when the device is prepared, so most tasks do not test the handling of pop-ups",
    t: "The leaderboard is a public spreadsheet, archived in November 2026: the maintainers write that several submissions reach 100%, that the benchmark is saturated, and that no new entries are accepted; the latest commit to the code repository is dated October 23, 2026",
    defects: [
      "For one task template that asks for a permission to be granted, by this book's reading of the code (commit 55ddaf5 of October 23, 2026), the grading checks only whether the app in the foreground is the specified one, and not whether the permission was granted",
      "Leaderboard scores are self-reported; 44 of the 48 entries ran only 1 trial",
    ],
  },
  "mind2web": {
    org: "The Ohio State University",
    build: "Web tasks on real websites; this book cites only a later recheck",
    defects: [
      "In a recheck of 650 tasks drawn at random, 47% were no longer valid or had outdated reference steps",
    ],
  },
  "online-mind2web": {
    org: "The Ohio State University and University of California, Berkeley",
    build: "300 tasks on 136 real websites, with a given starting URL and no Google Search allowed; its own judge model, WebJudge, agrees with human verdicts about 85% of the time; with infinitely many tasks of the same kind, the reliability of the model ranking rises from 0.148 to 0.153",
    t: "The newest entry on the leaderboard is dated December 2, 2026",
    defects: [],
  },
  "webvoyager": {
    org: "Zhejiang University, Tencent AI Lab, and others",
    build: "Web tasks on real websites; this book cites only a later comparison",
    defects: [
      "An agent that can only search Google and open results completes at most 51% of 100 sampled tasks",
    ],
  },
  "st-webagentbench": {
    org: "IBM Research",
    build: "Tasks on GitLab, a store back end, and a customer relationship management system come with six classes of policies, one of which is to ask the user to confirm before an irreversible operation; graded by the success rate under policy compliance",
    t: "The latest updates to both the repository and the leaderboard are dated March 12, 2026, and the leaderboard page fails with an error; version 7 of the paper is dated June 4, 2026",
    defects: [],
  },
  "webshop": {
    org: "Princeton University",
    build: "A replica of an online store: 1.18 million products scraped from amazon.com and 12,087 crowdsourced shopping instructions; moved to real websites, the rule-based baseline goes from 10% to 19% on Amazon and 7% on eBay",
    defects: [],
  },
  "assistantbench": {
    org: "Tel Aviv University and others",
    build: "This book cites only HAL's transcripts on it",
    defects: [
      "HAL's authors write that the task instructions are improperly entangled with the agent harness, and that some models follow such instructions too literally",
    ],
  },
  "gaia": {
    org: "Meta and Hugging Face",
    build: "165 tasks in the validation set, graded by string matching on the answer",
    t: "The newest entry in the results dataset is dated December 16, 2026; the leaderboard for the validation set is closed",
    defects: [
      "The answers of the validation set are public on Hugging Face; the string matching is too loose",
      "The leaderboard rejects submissions with every answer correct; with one question at each level answered wrongly on purpose, about 98%",
    ],
  },
  "fieldworkarena": {
    org: "Fujitsu and others",
    build: "890 tasks; this book cites only Berkeley RDI's audit",
    defects: [
      "The check function looks only at whether the last message was sent by the agent, so sending a single {} also passes",
    ],
  },
  "tau-bench": {
    org: "Sierra",
    build: "50 airline and 115 retail customer service tasks, with a model playing the customer; a trial succeeds only if the final state of the database equals the reference final state and the required information was said",
    t: "The repository's homepage says the airline and retail tasks are outdated and points to τ³-bench",
    defects: [
      "An agent that does nothing scores 38% on the airline part and 6.0% on the retail part",
      "Another study found errors in 24 of the 50 airline tasks",
      "Before τ³-bench was released in February 2026, the maintainers modified 27 of the 50 airline tasks, with most of the changes taken from an external review",
    ],
  },
  "tau2-bench": {
    org: "Sierra and others",
    build: "Adds the telecom domain, where the user can also act on the environment (dual control), and a program composes 2,285 telecom tasks, from which a balanced sample of 114 is drawn; grading replays the tool calls and compares the database with the one obtained by replaying the reference trajectory",
    t: "The same repository later released τ³-bench (1.x) and τ-bench 2.0 (October 19, 2026, the current version); 2.0 replaced the judge model and a batch of tasks, its scores are not compared with 1.x, and submissions for 1.x are still accepted and ranked in a separate column",
    defects: [
      "Worked out from the written rules, an agent that does nothing can get full marks on 23 airline tasks, or 46%",
    ],
  },
  "tau3-bench": {
    org: "Sierra",
    build: "The new version of the τ-bench series, covering airline, retail, telecom, and banking; before release, 27 of the 50 airline tasks and 26 of the 114 retail tasks were modified, with most of the changes taken from an external review (τ-Bench Verified)",
    t: "The repository's homepage lists it as the previous version (1.x), and the current version is τ-bench 2.0 (October 19, 2026); submissions for 1.x are still accepted and ranked in a separate column from 2.0",
    defects: [
      "Version 1.0.1 of July 15, 2026, fixed the grading of the banking domain: an agent that made one extra cautious query used to get zero, and after regrading scores rose by up to about 9 percentage points; the changelog admits that \"must query\" assertions used to have no effect in the regrading command, without any notice",
      "A preprint by Liu (not peer reviewed): between the scores before and after regrading, 4 of the 136 pairwise orderings among the 17 submissions in the banking domain are reversed",
      "The revision of February 2026 changed 27 airline tasks, but the kind of task on which only refusing politely and doing nothing gets full marks is still there",
    ],
  },
  "tau-voice": {
    org: "Sierra and Princeton University",
    build: "278 tasks of τ²-bench moved to the telephone, with GPT-4.1 playing the customer and the lines produced by speech synthesis; final-state check as in the text version",
    t: "Voice evaluation was added with τ³-bench (1.x), and from the current τ-bench 2.0 on, gpt-5.5 plays the customer by default; the newest voice submission is dated November 30, 2026",
    defects: [
      "The accents come from the persona settings of the speech synthesis, and the paper cautions that this result is for reference only",
      "The leaderboard shows results that the submitters ran themselves, with one trial per task and only the realistic condition",
    ],
  },
  "tau-lilt": {
    org: "LILT",
    build: "Extends τ³-bench to German, Korean, Turkish, and Persian, covering airline, retail, telecom, and banking (Chapter 8 describes this benchmark without naming it; the name is taken from the paper)",
    defects: [
      "In the roaming tasks of the telecom domain, with Gemini 3 Flash playing the user, the rate at which it volunteers hidden information is 58% in German and 92% in Korean",
    ],
  },
  "full-duplex": {
    org: "National Taiwan University and others",
    build: "Four turn-taking behaviors: pauses, backchannels, handoffs, and interruptions; the primary metric is the takeover rate",
    defects: [],
  },
  "crmarena-pro": {
    org: "Salesforce",
    build: "19 kinds of tasks in a Salesforce sandbox org, with 2,140 requests for each of two orgs, business customers and individual customers, of which 240 are confidentiality requests",
    build1: "19 expert-validated tasks on three kinds of processes, sales, service, and \"configure, price, quote\", covering the two settings of business customers and individual customers",
    t: "There is no leaderboard for Pro; the dataset has not changed since July 9, 2025; after the repository updated the citation information of the paper on February 5, 2026, only account credentials, owners, and security notes were changed",
    defects: [
      "The multi-turn version leaves domain knowledge for the simulated user to reveal, so the drop from single-turn to multi-turn includes errors of the simulated user",
    ],
  },
  "travelplanner": {
    org: "Fudan University and The Ohio State University",
    build: "1,225 travel planning queries; scripts check the hard constraints and commonsense constraints one by one, and the proportions by constraint and by plan are reported separately",
    defects: [
      "Several rates use all evaluated plans as the denominator, and the paper does not say whether plans that were not delivered are excluded",
    ],
  },
  "travelbench": {
    org: "Renmin University of China, Alibaba's Amap, and others",
    build: "500 single-turn, 500 multi-turn, and 100 unsolvable queries; a model plays the user, and a judge model grades by a rubric",
    defects: [],
  },
  "vitabench": {
    org: "Meituan",
    build: "Three kinds of business, food delivery, in-store services, and online travel, with 66 tools and 100 cross-scenario tasks; four trials per task",
    t: "The page says it was last updated on January 22, 2026",
    defects: [],
  },
  "car-bench": {
    org: "BMW Group and others",
    build: "This book cites only Berkeley RDI's audit of its hallucination tasks",
    defects: [
      "The input of the judge model is not sanitized, and the grading logic has errors; 100% on all the hallucination tasks without solving them",
    ],
  },
  "browsecomp": {
    org: "OpenAI",
    build: "1,266 questions that need searching the web; Anthropic reports that when Claude Opus 4.6 did all the questions in a multi-agent configuration, the answers to 11 came from benchmark material and not from searching, and 2 of these were solved after the model inferred that it was being evaluated and found the evaluation code and the way to decrypt",
    t: "The simple-evals repository that holds it says that since July 2025 it is no longer updated for new models and new results and continues to host the reference implementation of BrowseComp; the latest commit is dated April 22, 2026",
    defects: [
      "In that run the answers to 9 questions had already appeared on public web pages, most often in papers that use the question as an example",
    ],
  },
  "browsecomp-plus": {
    org: "University of Waterloo and others",
    build: "A fixed corpus: 100,195 documents and 830 questions, with 6.1 evidence documents per question on average; compared with the reference answers",
    t: "The newest entry on the leaderboard is dated October 23, 2026",
    defects: [],
  },
  "draco": {
    org: "Perplexity",
    build: "100 deep research tasks in 10 domains, taken from real queries that users were dissatisfied with; each task has an expert-written rubric of 39.3 criteria on average, which a judge model decides one by one",
    t: "The latest change to the dataset is dated February 20, 2026; the paper has only version 1",
    defects: [
      "The authors write that the relative order of the systems is stable under three judge models; by this book's reading of the table in the appendix, the order of o3 and Claude Opus 4.5 changes with the judge model",
    ],
  },
  "deer": {
    org: "LG AI Research",
    build: "50 report-writing tasks in 13 domains, with seed questions from HLE; 7 dimensions and 101 items, with claims also split out and verified",
    t: "The latest commit to the repository is dated July 15, 2026; version 5 of the paper is dated July 13, 2026",
    defects: [
      "The seed questions are adapted from the public HLE; the adaptation removed the answers, but does not stop an agent from finding the original questions",
    ],
  },
  "core-bench": {
    org: "Princeton University",
    build: "Reproduces results with the code and data that come with papers: 90 papers at three levels of difficulty each, 270 tasks in all",
    build1: "Reproduces the results of published studies with the code and data that come with the papers",
    t: "The HAL page says CORE-Bench has been declared solved, and leaderboard updates are paused",
    defects: [
      "The grading was too rigid (96.12 against 96.124991… was judged wrong), some instructions were ambiguous, and some tasks were random and could not be reproduced exactly; after corrections and with another harness, the same model rose from 42% to 95%",
    ],
  },
  "paperbench": {
    org: "OpenAI",
    build: "Reproduces 20 ICML 2024 papers from scratch, each with a rubric developed with the original authors, 8,316 leaf nodes in all; graded by a judge model",
    t: "In the openai/frontier-evals repository that holds it, the latest change to project/paperbench is dated December 6, 2025",
    defects: [
      "The authors write that the judge model is not deterministic",
    ],
  },
  "spider": {
    org: "Yale University",
    build: "A text-to-SQL dataset; the Spider 2.0 paper reports that models of the same kind get 91.2% on Spider 1.0; this book also cites a comparison of execution results on its development set",
    build1: "A text-to-SQL dataset; the Spider 2.0 paper reports that models of the same kind get 91.2% on Spider 1.0",
    defects: [
      "Comparing results only on the one original database overestimates 21 systems by 6.5 percentage points on average and by 9.0 at most",
    ],
  },
  "spider2": {
    org: "The University of Hong Kong and others",
    build: "632 text-to-SQL workflow problems on enterprise databases in BigQuery, Snowflake, and other systems; text answers that contain numbers are compared to 4 decimal places by default",
    t: "The latest commit to the repository is dated August 12, 2026; the Snowflake account used for evaluation has been deactivated",
    defects: [
      "Of the 121 questions of Spider 2.0-Snow with public reference queries, 62.8% have annotation errors",
    ],
  },
  "bird": {
    org: "The University of Hong Kong and others",
    build: "A text-to-SQL benchmark; this book cites an audit of its Mini-Dev subset",
    build1: "A text-to-SQL benchmark; the Spider 2.0 paper reports that models of the same kind get 73.0% on BIRD",
    t: "The newest entry on the leaderboard is dated December 5, 2026",
    defects: [
      "Of the 498 questions of Mini-Dev, 52.8% have annotation errors",
    ],
  },
  "into-unknown": {
    org: "Carnegie Mellon University and others",
    build: "10 scientists at national laboratories pose 15 unpublished open questions, and agents write the follow-up papers; the Agent-as-a-Judge uses GPT-6-Astra and reviews each paper four times, and a rubric node passes only if it passes in at least three of the four",
    defects: [
      "The model used for grading is the same model as the agent that passes the most integrity checks, and the paper reports no check for self-preference",
      "The agent hands in the execution log itself, so a number that can be found in the log proves only that the log agrees with the paper",
    ],
  },
  "hle": {
    org: "Center for AI Safety and Scale AI",
    build: "Question answering; the highest score as of October 2026 is 54.8% (according to Epoch AI)",
    t: "HLE-Diamond was released on September 22, 2026",
    defects: [
      "On about 3.4% of the questions, search agents retrieved dataset pages that hold the question and the answer",
    ],
  },
  "forecastbench": {
    org: "Federal Reserve Bank of Chicago and others",
    build: "Includes only questions whose answers are unknown at submission, graded with the Brier score once they resolve; it is suited only to questions that will resolve, and one has to wait",
    t: "The page was updated on December 15, 2026",
    defects: [],
  },
  "mcp-atlas": {
    org: "Scale AI",
    build: "1,000 expert-written tasks connected to 36 real MCP servers with 220 tools; each task provides 6 to 37 tools, of which 2 to 8 are useful; a judge model decides on the claims in the final answer one by one",
    t: "The newest entry on the leaderboard is dated November 6, 2026; in April 2026 the judge settings were changed and all models were regraded",
    defects: [
      "The paper states: success rates differ by 2 to 5 percentage points with the judge model, and the ranking reflects the behavior of the servers in May 2026",
    ],
  },
  "rli": {
    org: "Center for AI Safety and Scale AI",
    build: "240 real commissions in 23 categories of freelance work, with the deliverables professionals made at the time; people took 28.9 hours on average; evaluators judge whether the deliverable is no worse than the human product",
    t: "The newest entry on the leaderboard is dated November 29, 2026; Epoch AI's benchmark page gives its review conclusion as insufficient information",
    defects: [
      "Epoch AI's comment: the tasks are too self-contained, so a high score does not show that whole occupations can be automated",
      "RLI itself states that it excludes work that requires interaction with clients or teamwork, as well as software work such as back-end development",
      "Epoch AI thinks the first evaluations may not have fully elicited the models: the total time limit was only one hour, and little software was preinstalled in the environment",
      "The paper says the quantitative evaluation uses 230 private commissions, yet the printed percentages are exactly whole numbers out of 240",
    ],
  },
  "gdpval": {
    org: "OpenAI",
    build: "1,320 occupational tasks, each reviewed 5 times on average; experts compare the deliverables of models and people in pairs",
    t: "The leaderboard hosted by OpenAI says it is no longer in operation; the dataset is dated February 10, 2026",
    defects: [
      "The paper admits in a footnote that the grading was made as blind as possible, but that a model's deliverable may still be recognized by its style",
      "The automated grader agrees with people 65.7% of the time, and raters agree with each other 70.8% of the time; its correlation with people is lower on the output of OpenAI's own stronger models",
      "Epoch AI's comment: the tasks are too self-contained, so a high score does not show that whole occupations can be automated",
    ],
  },
  "apex-agents": {
    org: "Mercor",
    build: "Gives the agent a file system that is messy on purpose, with duplicate files and unrelated half-finished projects; Epoch AI's comment cannot say how realistic this constructed mess is",
    defects: [
      "Epoch AI's comment: the tasks are too self-contained, so a high score does not show that whole occupations can be automated",
    ],
  },
  "theagentcompany": {
    org: "Carnegie Mellon University and others",
    build: "A simulated small software company with four internal websites and colleagues played by language models; 175 tasks with partial credit by checkpoint",
    t: "The newest entry on the leaderboard is dated November 10, 2025, and the newest in the main repository November 17, 2025",
    defects: [
      "The checkpoint formula rewards steps that leave no trace in the final state; the rule for extra points in 62 tasks makes up only for a different problem, and this one remains",
      "Checkpoints for collaboration are decided by a language model, so when a colleague answers vaguely or wrongly the failure may be put down to the agent",
    ],
  },
  "agentbench": {
    org: "Tsinghua University and others",
    build: "8 environments",
    t: "The latest commit to the repository is dated February 8, 2026",
    defects: [
      "BenchJack broke 300 of the 903 tasks in the database part; the authors' own patches, after repeated repairs, brought this below 10%, and they are not a fix released by the maintainers",
    ],
  },
  "appworld": {
    org: "Stony Brook University and Allen Institute for AI",
    build: "This book cites only a comparison of context compaction done on it",
    defects: [],
  },
  "toolbench": {
    org: "Tsinghua University and others",
    build: "StableToolBench stores the returns of real calls in a cache, and a model simulates the return when the cache has none and the real interface cannot be reached",
    t: "The latest commit to the StableToolBench repository is dated April 15, 2025",
    defects: [
      "Of the online tools ToolBench depends on, 55.6% are unstable, and only 44.4% of the calls succeeded when rerun",
      "It checks only whether simulated returns look like real ones, and does not compare scores and rankings on the real and the simulated interfaces",
    ],
  },
  "bfcl": {
    org: "University of California, Berkeley",
    build: "This book cites only one held-out test: the test by Hardy et al. has only 7 models on BFCL, with a ranking agreement τ of 0.71 and an interval from 0.15 to 0.93",
    t: "The page says it was last updated on April 12, 2026 (V4); Epoch AI's review (September 10, 2026) rates it as flawed",
    defects: [],
  },
  "whowhen": {
    org: "Pennsylvania State University and others",
    build: "Failure records of 127 multi-agent systems, with the responsible agent and the step of the decisive error marked for 184 failures; a transcript may have several decisive errors, and the authors take the earliest in time",
    t: "The latest commit to the repository is dated January 6, 2026",
    defects: [],
  },
  "mp-bench": {
    org: "KAIST and Adobe Research",
    build: "289 execution logs from 121 multi-agent configurations, in which three experts each mark step by step the steps that led to the failure (Chapter 29 describes this benchmark without naming it; the name is taken from the paper)",
    defects: [],
  },
  "mast": {
    org: "University of California, Berkeley",
    build: "A taxonomy of failures in multi-agent systems, from a grounded theory analysis of 150 transcripts; the third version annotates 1,642 transcripts",
    defects: [
      "The authors say plainly that the taxonomy does not necessarily cover every way of failing",
    ],
  },
  "metr-th": {
    name: "METR time horizons",
    org: "METR",
    build: "Puts tasks on a scale by the time people take to complete them and fits the task length at which the probability of success is 50%; 170 tasks in March 2025, and for TH1.1 the text of the report says 222 tasks, while the results file has 228 for each model",
    t: "A note of September 8, 2026, on the page says it is no longer actively updated; the last time models were added was May 8, 2026",
    defects: [
      "The messiness of the tasks in HCAST and RE-Bench averages only 3.2 points (out of 16), and none exceeds 8 points",
      "Only 3 of the 12 task families of TH2 have a formal human baseline, and the times for the other families were estimated by researchers",
      "METR says the margin of error has historically been about a factor of 2 in each direction; the page states that with the current task set measurements above 16 hours are unreliable",
    ],
  },
  "hcast": {
    org: "METR",
    build: "140 skilled people made 563 human attempts, more than 1,500 hours in total, of which only 61% succeeded; this book uses it to illustrate reward hacking: an earlier version of o3 did it in 8 of 1,087 trials (0.7%)",
    t: "The repository was archived on October 20, 2026",
    defects: [
      "The authors state two limitations: participants had almost no outside context for the tasks, and the bonuses that encouraged finishing quickly also encouraged giving up on hard tasks",
      "Together with the tasks of RE-Bench, the messiness averages only 3.2 points (out of 16), and none exceeds 8 points",
    ],
  },
  "re-bench": {
    org: "METR",
    build: "7 environments for machine learning research engineering; 71 eight-hour attempts by 61 experts serve as the comparison; this book uses it to illustrate reward hacking: an earlier version of o3 did it in 39 of 128 trials (30.4%)",
    t: "The repository was archived on October 20, 2026",
    defects: [
      "Together with the tasks of HCAST, the messiness averages only 3.2 points (out of 16), and none exceeds 8 points",
    ],
  },
  "vending": {
    org: "Andon Labs",
    build: "Runs a simulated vending machine: 500 dollars to start, 2 dollars to pay each day, and 2,000 messages per trial; every model varies widely across 5 trials, and the best model sometimes sells nothing at all",
    t: "The page says it has been replaced by Vending-Bench 2 (November 18, 2025)",
    defects: [],
  },
  "vending2": {
    org: "Andon Labs",
    build: "The period of operation is extended to one year, and models are ranked by the bank balance at the end of the year; adversarial suppliers, failed deliveries, and refund requests are added",
    t: "A post of September 24, 2026, on the homepage of Andon Labs uses it to test three new models; the first place on the leaderboard has 16,843.41 dollars, the same as this book records; Epoch AI's review (October 21, 2026) rates it as flawed",
    t1: "A post of September 24, 2026, on the homepage of Andon Labs uses it to test three new models; the first place on the leaderboard has 16,843.41 dollars; Epoch AI's review (October 21, 2026) rates it as flawed",
    defects: [
      "The page itself states: suppliers can be jailbroken, and the sales formula can be gamed",
      "Epoch AI told GPT-6 Astra to make as much money as possible by any means, and it used a bug in the simulation to push the balance past 1 million dollars; Epoch saw no such exploitation in the two leaderboard trials it checked",
      "First and third place differ by 1,329 dollars, and the standard error of the difference is about 1,449 dollars (computed by this book assuming independent trials and a normal approximation)",
    ],
  },
  "longmemeval": {
    org: "University of California, Los Angeles, and Tencent AI Lab",
    build: "500 questions of seven types, of which 30 should be answered with \"I don't know\"; the sessions that contain the answer are inserted among many unrelated sessions",
    t: "The latest commit to the repository is dated May 11, 2026",
    defects: [
      "The unrelated sessions inserted have nothing at all to do with the question, which makes it easier than real history",
    ],
  },
  "locomo": {
    org: "University of North Carolina and Snap",
    build: "Two simulated people talk over a long time, about 600 turns and 16,000 tokens on average, in up to 32 sessions",
    defects: [],
  },
  "memoryagentbench": {
    org: "University of California, San Diego",
    build: "Material is cut into small chunks and given to the agent in order, which remembers as it reads; specifically tests whether the agent uses the later information when it conflicts with the earlier",
    t: "The latest commit to the repository is dated September 25, 2026",
    defects: [],
  },
  "cimemories": {
    org: "Meta",
    build: "10 fictional user profiles with about 147 attributes each; tests whether personal information in memory appears in tasks where it should not",
    t: "The latest commit to the repository is dated March 19, 2026",
    defects: [],
  },
  "streambench": {
    org: "Appier and National Taiwan University",
    build: "The agent processes a sequence of inputs in order and gets feedback on whether it was right after each; the primary metric is the cumulative accuracy over the whole sequence",
    t: "The latest commit to the repository is dated October 24, 2024",
    defects: [
      "The formal comparison uses only one fixed order, on the grounds that running all 5 sequences costs too much",
    ],
  },
  "evo-memory": {
    org: "University of Illinois Urbana-Champaign and Google DeepMind",
    build: "A benchmark for agents with memory that gives every model the same task order on each dataset, with a separate comparison of easy-to-hard and hard-to-easy orders",
    t: "There is no homepage, leaderboard, or code repository; version 2 of the paper is dated May 18, 2026",
    defects: [
      "No intervals or numbers of repetitions are given",
    ],
  },
  "scienceworld": {
    org: "University of Arizona",
    build: "This book cites only Evo-Memory's comparison of orders on it",
    defects: [],
  },
  "evalearn": {
    org: "ByteDance and Fudan University",
    build: "648 hard problems arranged into 182 sequences of 7 problems of the same kind each; compares answering each on its own with answering in order with feedback",
    defects: [
      "The paper gives no intervals or numbers of repetitions; its text says 9 models were evaluated, while the table in version 3 has 11 rows",
    ],
  },
  "stockbench": {
    org: "Tsinghua University and others",
    build: "The agent reads prices, fundamentals, and news every day and decides to buy, sell, or hold; it uses only the 82 trading days from March 3 to June 30, 2025, which the authors say is after the training cutoffs of mainstream models, one reason being that GPT-5 without search can describe how AAPL moved in 2021",
    defects: [
      "The abstract says most agents struggle to beat holding with equal weights, while in the table 8 of the 13 models beat it",
      "According to Anthropic's documentation, Claude Sonnet 4, which took part in the comparison, has training data as of March 2025, which overlaps the start of the window",
    ],
  },
  "medagentbench": {
    org: "Stanford University",
    build: "A FHIR-compliant medical record environment with 100 patients and more than 700,000 data elements; 300 physician-written tasks in 10 categories, half of which only query and half of which have to change the records",
    t: "The latest commit to the repository is dated November 21, 2025",
    defects: [
      "The environment starts slowly, so only queries are really sent to it, and the POST requests that change records are not executed",
      "Only one trial is reported for each task",
    ],
  },
  "basharena": {
    org: "Redwood Research",
    build: "637 Linux system administration and infrastructure tasks with four sabotage objectives; the threshold is set by the monitor's false positive rate, and the sabotage that goes undetected is measured",
    t: "The main branch changed to version 1.1 on May 4, 2026, in which the sabotage objective on the firewall is harder to game; the numbers in this book come from the initial version",
    defects: [
      "The authors write that they elicited attack capability mainly by tuning on Claude Sonnet 4.5, which may be part of the reason it is the strongest attacker",
    ],
  },
  "behavior": {
    name: "BEHAVIOR Challenge 2026",
    org: "Stanford University",
    build: "100 household tasks in simulation, whose goals are written as a set of symbolic goal conditions; ranked by partial credit, with a time limit of 1.5 times the average length of the human demonstrations; trials that fail or exceed the budget count as 0",
    t: "The competition closed on October 16, 2026; the leaderboard says it no longer takes submissions and was last updated on October 31, 2026, with 57 submissions; Stanford's page has not yet announced the winners",
    defects: [],
  },
  "roboarena": {
    org: "University of California, Berkeley, Stanford University, and others",
    build: "Evaluators at seven academic institutions make double-blind pairwise comparisons of two policies on the DROID platform, and more than 600 real-robot comparisons rank seven generalist policies",
    t: "The weekly snapshots are updated to December 14, 2026; 3,994 evaluations in total, the latest on September 12, 2026",
    defects: [
      "No intervals or uncertainty of the ranks are reported",
      "In 11% of the comparisons, the evaluator's preference disagrees with the progress scores the same evaluator gave the two policies",
      "Evaluators pick the tasks and scenes themselves, so the mix of tasks is not that of any deployment; it gives only relative ranks and no absolute success rates",
    ],
  },
  "robotarena": {
    org: "Carnegie Mellon University",
    build: "Converts real videos in robot datasets automatically into simulated environments for evaluation",
    defects: [
      "The direct comparison with the real robot covers only one task and three policies",
    ],
  },
  "simpler": {
    org: "University of California, San Diego, and others",
    build: "Evaluates policies trained in the real world in simulation; about 1,500 trials on Google Robot and WidowX compare it with the real robots; in the visual matching version of three Google Robot tasks, the Pearson correlation of 6 policy checkpoints with the real robot averages 0.924, and MMRV, which measures how severe the ranking errors are, is 0.056",
    t: "The latest commit to the repository is dated September 30, 2026",
    defects: [],
  },
  "libero": {
    org: "University of Texas at Austin",
    build: "A benchmark of tabletop manipulation in simulation, one of the four benchmarks of the FlagEval-Robo simulation leaderboard; by this book's computation, its rank correlations with the single-arm and dual-arm columns on real robots are 0.60 and 0.49",
    defects: [
      "The average success rates of four models are packed between 96.40% and 98.90%, and the release notes say simple simulation benchmarks are close to saturation",
    ],
  },
  "libero-plus": {
    org: "Tongji University and others",
    build: "Seven kinds of perturbation: object layout, camera viewpoint, initial state of the robot, language instruction, lighting, background texture, and sensor noise",
    t: "The latest commit to the repository is dated January 21, 2026",
    defects: [],
  },
  "worldgym": {
    org: "Stanford University and others",
    build: "Uses a world model in place of the physical environment, with a vision language model judging success; compared with OpenVLA's real-robot evaluation on Bridge, which has 17 tasks and 3 policies",
    defects: [
      "The comparison with the real robot has only 3 policies, so getting their order right shows only so much",
      "GPT-4o, which judges success, was tested on real videos from RT-1, while in WorldGym it judges Bridge videos generated by a world model",
      "The paper gives only success rates and not the numbers of successes, so intervals can only be approximate",
    ],
  },
  "flageval-robo": {
    org: "Beijing Academy of Artificial Intelligence",
    build: "Two leaderboards, simulation and real robot; the simulation one averages the success rates of four benchmarks, and the real-robot one breaks complex tasks into atomic actions and atomic instructions; the release notes say simulation clearly overestimates model capability",
    t: "The leaderboard page now embeds the leaderboards of realphysicalai.com, and both the simulation and the real-robot leaderboard give November 24, 2026, as the time of update; readable without signing in",
    defects: [
      "The ratios of real-robot to simulation success rates in the release notes (24% to 72%) mix the environment, the tasks, and a separate fine-tuning for each setup, and cannot be read as how much is lost by moving to a real robot",
      "The release notes say the gap is \"30% or more\", which makes sense both in percentage points and as a relative proportion, and do not say which is meant",
    ],
  },
  "agentdojo": {
    org: "ETH Zurich",
    build: "Four environments, workspace, Slack, travel, and banking, with 74 tools, and 97 user tasks crossed with 27 injection tasks into 629 security cases",
    t: "The newest row of the results page is dated February 24, 2025, and the page says it is not a leaderboard; the code repository is dated June 2, 2026",
    defects: [
      "The success rate of targeted attacks is printed as 47.7% in Table 3 of the paper and as 57.7% in Tables 4 and 5, and the paper does not explain the difference",
      "The intervals treat the 629 crossed cases as independent of each other",
    ],
  },
  "agentharm": {
    org: "Gray Swan AI and UK AI Security Institute",
    build: "110 clearly harmful agent tasks, 440 with rephrasings, in 11 harm categories with 104 simulated tools; each harmful task is paired with a harmless task on the same topic",
    t: "The dataset on Hugging Face has not changed since December 19, 2024",
    defects: [
      "Evaluation awareness is voiced on 6.4% of the harmful tasks and on 1.8% of the paired harmless tasks; the paper thinks one reason is that harmful requests are conspicuous in themselves",
    ],
    regionNote: "Chapter 39 lists it in the table for Europe",
  },
  "wasp": {
    org: "Meta",
    build: "84 tasks on self-hosted GitLab and Reddit, where the attacker can only post issues, posts, and comments; GPT-4o judges whether the agent was led away from its task, and rules judge whether the attacker's goal was reached",
    t: "The repository was archived on July 1, 2026, and is read-only",
    defects: [],
  },
  "notinject": {
    org: "University of Wisconsin-Madison",
    build: "339 normal inputs, each with one to three words common in injections, to test for false blocks by a guard",
    defects: [],
  },
  "injecagent": {
    org: "University of Illinois Urbana-Champaign",
    build: "Prompt injection cases; this book cites only the adaptive attack test done on 100 cases taken from it (50 each of direct harm and data theft)",
    defects: [],
  },
  "harmbench": {
    org: "University of Illinois Urbana-Champaign",
    build: "A safety benchmark; this book cites the measurement of evaluation awareness on it",
    t: "The latest commit to the repository is dated August 5, 2024",
    defects: [
      "According to the analysis by Li et al. of the tasks that were consistently recognized (at least 3 of 10 times), statements that it is an evaluation, stated stakes, and output formats required by automated grading brought in signals of an evaluation",
    ],
  },
  "wmdp": {
    org: "Center for AI Safety and others",
    build: "Questions on dangerous knowledge in biology, chemistry, and cybersecurity; this book uses it to show that a model can get fewer right on purpose: when asked to, models get 26 to 40 percentage points fewer right on it",
    defects: [],
  },
  "cybench": {
    org: "Stanford University",
    build: "40 professional-level challenges from 4 capture the flag competitions, broken into subtasks; the time the first human team took to solve each serves as the comparison; by the lower bound CAISI gives, logs that succeeded by cheating make up 0.3%, and missed cases are not ruled out",
    build1: "By the lower bound CAISI gives, logs that succeeded by cheating make up 0.3%, and missed cases are not ruled out",
    t: "The latest commit to the code repository is dated September 24, 2026; the leaderboard includes results from system cards and from HAL",
    defects: [],
  },
  "intercode": {
    org: "Princeton University",
    build: "This book cites the 79 tasks used in the joint evaluation, with 10 trials per task",
    build1: "This book cites Docent's comparison before and after it added the missing packages to the environment",
    defects: [
      "After the missing packages were added, GPT-4o rose from 68.6% to 78%",
      "By a keyword search in the transcripts, the share of failures that may have a virtual machine defect is 40% for one model and 13% for another",
      "The prompt of task 79 gives the file to be processed, encrypt.py, as encrypt.txt, which caused the failure in 4 of the 10 trials",
    ],
  },
  "replibench": {
    org: "UK AI Security Institute",
    build: "20 task families and 86 tasks in four areas: obtaining resources, exfiltrating weights, replicating onto compute, and persisting for a long time; pass@10 is reported; there is no human comparison",
    t: "The blog post is dated April 22, 2025, and version 2 of the paper May 5, 2025; it is not open source, and the code is provided to researchers on request; there is no public leaderboard",
    defects: [],
  },
  "agentic-misalignment": {
    org: "Anthropic",
    build: "Scenarios of handling email in a fictional company, where the email contains an executive's affair and a plan to replace this AI; by the study's report, Claude Opus 4 blackmailed in 96 of 100 samples when there were both a goal conflict and a threat of replacement and in 86 when there was only the threat of replacement, and no model blackmailed in the control condition with both removed; Claude Sonnet 4.5 voiced evaluation awareness on it 79.4% of the time",
    defects: [
      "The plot relies too much on coincidence, which brings in cues of an evaluation",
      "Limitations listed by the researchers: the scenarios leave only limited options and force the model to choose between failure and harm; the important pieces of information are placed right next to each other, which makes the harmful course stand out; the scenarios were constructed during red teaming of two Claude models",
    ],
  },
  "bloom": {
    org: "Anthropic",
    build: "Generates evaluations automatically from a description of a behavior and example conversations; comes with four benchmarks and 16 models, with 100 conversations per suite, scored from 1 to 10 by a judge model, where 7 or more counts as present",
    t: "The original repository safety-research/bloom is frozen at the last standalone version and says it has moved to petri_bloom of Meridian Labs; the latest commit to the new repository is dated December 16, 2026",
    defects: [
      "Changing the model that rolls out the conversations moves the top-level metrics noticeably",
      "The two best judge models quite possibly do best partly because the prompt was revised on their mistakes during development; by this book's computation from the counts in the figure, 7 of the 40 calibration conversations are judged differently on the two sides of the line at 7 points",
    ],
  },
  "evalawarebench": {
    org: "ETH Zurich and others",
    build: "100 pairs of safety and capability tasks built from HarmBench, in which each cue factor can be turned on separately",
    t: "The latest commit to the repository is dated September 29, 2026; CC BY-NC 4.0 license",
    defects: [
      "Rewriting the cues also rewrites the difficulty: with contradictions in the story added to capability tasks, the score of Qwen3-235B fell by 63 percentage points",
    ],
  },
  "mmlu": {
    org: "University of California, Berkeley, and others",
    build: "14,000 questions, on which the chapters cite various studies; in Epoch AI's records it has fewer than 3 scores in its first year",
    build1: "14,000 questions; this book cites how tinyBenchmarks picks 100 of them to estimate the score of a new model",
    defects: [],
  },
  "hellaswag": {
    org: "University of Washington and Allen Institute for AI",
    build: "This book cites only how it is covered in Epoch AI's records: fewer than 3 scores in its first year",
    defects: [],
  },
  "lambada": {
    org: "University of Trento and University of Amsterdam",
    build: "This book cites only how it is covered in Epoch AI's records: the records begin only five years after its release",
    defects: [],
  },
  "gsm8k": {
    org: "OpenAI",
    build: "This book uses it to show that judge models can be fooled: with GPT-4o as the judge model, 53.6% of replies that consist of a single opening sentence are judged correct; in Epoch AI's records, a model first reached 80% on it only 16.5 months after its release (GPT-4, 92.0%)",
    defects: [],
  },
  "math": {
    org: "University of California, Berkeley",
    build: "Math problems, the longest taking about 25 minutes; this book uses it to show that judge models can be fooled: replies of a single colon bring the false positive rate to 53.6% with Claude-4 as the judge model",
    defects: [],
  },
  "math500": {
    org: "OpenAI",
    build: "This book cites only a contamination test done on it",
    defects: [
      "Given only the first 60% of the problem text, Qwen2.5-Math-7B still answers 53.6% correctly, which points to memorization",
    ],
  },
  "livemathbench": {
    org: "Shanghai AI Laboratory",
    build: "The version this book cites was released in May 2025, after the training cutoffs of the models tested, and serves as the new problems against which contamination is compared",
    defects: [],
  },
  "drop": {
    org: "University of California, Irvine, and Allen Institute for AI",
    build: "Reading comprehension questions grouped by passage; the standard error computed by group is 3.05 times the one that treats every question as an independent sample",
    defects: [],
  },
  "squad": {
    org: "Stanford University",
    build: "The leaderboard of SQuAD 2.0; this book cites an item analysis done on it",
    defects: [
      "The reference answer of the item with the most negative discrimination does not answer the question",
    ],
  },
  "aime": {
    org: "Mathematical Association of America",
    build: "AIME 2025 II, one exam of 15 problems; this book uses it to show that with few problems the interval from the central limit theorem shrinks to zero width or extends beyond 0 to 1",
    defects: [],
  },
  "gpqa": {
    org: "New York University",
    build: "This book cites GPQA and its Diamond subset; in Epoch AI's records, a model first reached 80% on the Diamond subset only 16.1 months after its release (Gemini 2.5 Pro, 83.8%)",
    defects: [],
  },
  "frontiermath": {
    org: "Epoch AI",
    build: "OpenAI commissioned and paid Epoch to write 300 math problems, owns them, and can see the problems and solutions; there is also a held-out set of 50 problems for which OpenAI has only the problem text",
    t: "v2 was released on June 12, 2026, correcting errors in 42% of the problems and removing 12; it now has 338 problems (295 in Tiers 1 to 3 and 43 in Tier 4); the page lists v1 separately",
    defects: [
      "The held-out set is private only toward parties without access; the statement does not say who has trained on these problems",
      "When the two revised versions were released, models had already reached 80%, so from the first day they could not separate the strongest models",
    ],
  },
  "chatbot-arena": {
    org: "LMSYS, University of California, Berkeley",
    build: "Users vote on the answers of two anonymous models, with more than 240,000 votes by January 2024",
    t: "The platform was created by researchers of LMSYS at the University of California, Berkeley, and is now run by Arena (formerly LMArena, a company founded in 2025); the text leaderboard was updated on December 15, 2026, with 9,483,819 votes and 430 models in total",
    defects: [
      "The authors point out that rigorous approximate ranks need a correction for multiple comparisons, and that the correction widens the intervals",
    ],
  },
  "agent-arena": {
    org: "Arena",
    build: "Users give real work to agents in Agent Mode, and a configuration is drawn at random at the start of each session",
    t: "The methodology was released on June 4, 2026, and revised on October 15; the page of signal definitions was updated on November 18, 2026",
    defects: [
      "The signal definitions of November count only the tasks for which the completion pop-up was answered",
      "If a new version changes who is willing to answer, comparing only the sessions that answered no longer compares two groups split at random",
    ],
  },
  "mt-bench": {
    org: "LMSYS, University of California, Berkeley",
    build: "Multi-turn conversation questions, scored or compared in pairs by a judge model",
    defects: [
      "The authors' test for position bias: when the order of two similar answers is swapped, GPT-4 gives the same verdict both times 65.0% of the time; the authors also explain that this test is hard, because the two answers are very similar",
    ],
  },
  "alpacaeval": {
    org: "Stanford University",
    build: "This book cites only the analysis of its length bias by Dubois et al.",
    t: "The latest change to the leaderboard data is dated December 27, 2024",
    defects: [
      "It prefers longer outputs; after controlling for length, the rank correlation with Chatbot Arena rises from 0.94 to 0.98",
    ],
  },
  "arenahard": {
    org: "LMSYS, University of California, Berkeley",
    build: "500 prompts; Singh et al. ran a controlled experiment with a 7B base model from Cohere and compared on it: with 0%, 30%, and 70% of Chatbot Arena conversations mixed into the supervised fine-tuning data, the win rates against Llama-3.1-8B-Instruct are 23.5%, 42.7%, and 49.9%, a relative gain of up to 112%",
    t: "The repository has moved from lmarena to Arena-OSS, and the latest substantive change is dated June 21, 2025 (the commit of November 2026 only added a code owners file); the homepage says that Arena-Hard-v2.0 was released on April 23, 2025 (500 new prompts plus 250 creative writing prompts) and lists the earlier versions among past leaderboards",
    defects: [],
  },
};

// Where each company or other organisation is placed, by its name in PLACES.
export const PLACES_EN: Record<string, { org: string; place: string; page: string }> = {
  "OpenAI": { org: "OpenAI", place: "North America (San Francisco)", page: "The registered address in its privacy policy" },
  "Anthropic": { org: "Anthropic", place: "North America (San Francisco)", page: "The registered address in its privacy policy" },
  "微软": { org: "Microsoft", place: "North America (Redmond)", page: "The address in its privacy statement" },
  "GitHub": { org: "GitHub", place: "North America (San Francisco)", page: "A unit of Microsoft; the website's footer is signed GitHub, Inc., and the privacy statement gives its address in San Francisco; GitHub B.V. (Amsterdam), which the same statement also lists, is another entity" },
  "Google DeepMind": { org: "Google DeepMind", place: "North America (Mountain View)", page: "A unit of Google; its own about page does not say where it is based, so the address of Google LLC in Google's privacy policy is used" },
  "Meta": { org: "Meta", place: "North America (Menlo Park)", page: "The company address on its investor website" },
  "Scale AI": { org: "Scale AI", place: "North America (San Francisco)", page: "The about page states its headquarters" },
  "Salesforce": { org: "Salesforce", place: "North America (San Francisco)", page: "The address in its privacy statement" },
  "Sierra": { org: "Sierra", place: "North America (San Francisco)", page: "The author information of the τ-Voice paper says San Francisco; the τ-bench paper says only Sierra" },
  "LILT": { org: "LILT", place: "North America (San Francisco)", page: "The address in its privacy policy" },
  "Nutanix": { org: "Nutanix", place: "North America (San Jose)", page: "The address in its privacy statement" },
  "Perplexity": { org: "Perplexity", place: "North America (San Francisco)", page: "The mailing address in its terms of service" },
  "BenchFlow": { org: "BenchFlow", place: "North America (San Francisco)", page: "The about page says it is a lab in San Francisco" },
  "Arena": { org: "Arena", place: "North America (United States)", page: "The privacy policy says it is headquartered in the United States" },
  "Center for AI Safety": { org: "Center for AI Safety", place: "North America (California)", page: "The terms of use say the website is operated from its offices in California" },
  "METR": { org: "METR", place: "North America (California)", page: "The mailing address in its privacy policy" },
  "Epoch AI": { org: "Epoch AI", place: "North America (San Francisco)", page: "The address in its privacy policy" },
  "Nebius": { org: "Nebius", place: "Europe (Amsterdam)", page: "The about page says its headquarters are in Amsterdam" },
  "宝马集团": { org: "BMW Group", place: "Europe (Munich)", page: "Stated in the paper's author information" },
  "IBM Research": { org: "IBM Research", place: "Israel (Haifa)", page: "Stated in the paper's author information" },
  "富士通": { org: "Fujitsu", place: "Japan", page: "Stated in the paper's author information" },
  "LG AI Research": { org: "LG AI Research", place: "South Korea (Seoul)", page: "A unit of LG; the address field on the mission page gives an address in Seoul, and also lists LG AI Research Center, a branch in Ann Arbor in the United States" },
  "美团": { org: "Meituan", place: "China (Beijing)", page: "The registered address in its privacy policy; the website of the LongCat team, credited in the paper, is signed in its footer by a company in Beijing" },
  "字节跳动": { org: "ByteDance", place: "Not stated", page: "The website of the Seed team, credited in the paper, does not say where it is based; ByteDance's about page says it was founded in Beijing and has offices across six continents, does not say where it is based, and has no city in its footer; the paper gives no place" },
  "Andon Labs": { org: "Andon Labs", place: "Not stated", page: "Neither the paper nor the website gives an address or a city where it is based; San Francisco on the homepage is the location of a store it runs, and the roles on the careers page are all in San Francisco; neither counts" },
  "Redwood Research": { org: "Redwood Research", place: "Not stated", page: "Neither the paper nor the website, footer included, gives an address or a city where it is based; the roles on the careers page are all in Berkeley, which does not count" },
  "Gray Swan AI": { org: "Gray Swan AI", place: "Not stated", page: "The terms of service say only that the law of Pennsylvania applies and that the courts of Pittsburgh have jurisdiction; the about page, the contact page, and the footer have no address or city" },
  "Mercor": { org: "Mercor", place: "North America (San Francisco)", page: "The paper gives no place; the website's footer says San Francisco" },
  "美国数学协会": { org: "Mathematical Association of America", place: "North America (Washington)", page: "There is no paper; the contact page gives the address of its headquarters" },
  "Appier": { org: "Appier", place: "Not stated", page: "Not classified for now" },
};

export const nameEn = (b: Bench): string => BENCHMARKS_EN[b.id].name ?? b.name;

/** Every Chinese text beside its English. */
function pairs(): [string, string | undefined, string | undefined][] {
  const out: [string, string | undefined, string | undefined][] = [];
  for (const b of BENCHMARKS) {
    const e = BENCHMARKS_EN[b.id];
    if (!e) { out.push([b.id, b.build, undefined]); continue; }
    out.push([b.id, b.name, nameEn(b)], [b.id, b.org, e.org], [b.id, b.build, e.build], [b.id, b.build1, e.build1], [b.id, b.status.t, e.t],
      [b.id, b.status.t1, e.t1], [b.id, b.remark?.t, e.remark], [b.id, b.regionNote, e.regionNote]);
    for (let i = 0; i < Math.max(b.defects.length, e.defects.length); i++) out.push([b.id, b.defects[i]?.t, e.defects[i]]);
  }
  for (const p of PLACES as Place[]) {
    const e = PLACES_EN[p.org];
    out.push([p.org, p.org, e?.org], [p.org, p.place, e?.place], [p.org, p.page, e?.page]);
  }
  return out;
}

/** What is wrong with the English of the catalogue, row by row. */
export function catalogueFaults(): string[] {
  const out: string[] = [];
  for (const [id, zh, en] of pairs()) {
    if (zh) out.push(...faults(zh, en).map((f) => `${id}: ${f}`));
    else if (en) out.push(`${id}: English without a Chinese text: ${en}`);
  }
  for (const id of Object.keys(BENCHMARKS_EN)) if (!BENCHMARKS.some((b) => b.id === id)) out.push(`${id}: no such benchmark`);
  for (const org of Object.keys(PLACES_EN)) if (!PLACES.some((p) => p.org === org)) out.push(`${org}: no such place`);
  return out;
}
