---
status: done
synopsis: "An evaluation design document you can copy: what to write in each field, in how much detail, and which section explains it, with one line of example from the travel project for each field; also sections to add when needed, a completed example for the long-running business project, and a project specification template."
---

# Evaluation Design Document Template {#sec-app-design-doc}

[@sec-decisions-doc] gave a one-page template for an evaluation design document. This appendix is a longer version of it. The order of the sections and the names of the nine design variables are unchanged: purpose, project properties, the nine design variables, budget, known limitations, and change log.

The complete template comes first. Then each field is explained in turn: what a completed answer looks like, which section covers it, and one line of example from the travel booking and customer service project. After that come sections to add when needed, a completed example for the long-running business project, and a project specification template.

The travel project examples continue the release decision of [@sec-decisions-order]. The release owner has to decide whether to replace M2-H1, now in production, with M2-H1+, which is cheaper per trial. The rule is to replace it if the success rate is lower by no more than 3 percentage points. The numbers in the examples are taken from Chapters 5, 20, and 23 and all come from the companion simulated data. Anything that is not in those chapters and was added to fill a field is marked as set for illustration.

One document corresponds to one decision. If the same system has to support two decisions, such as development iteration and a release, write two documents: the decision rule, the precision, and the audience of the report all differ. When simulation and the real robot have different values for the project properties, also write one for each ([@sec-decisions-properties]). For when to write the document, who signs it, and how long it should be, see [@sec-decisions-doc].

## The template {#sec-app-design-doc-template}

Copy the text below and fill it in field by field as described in [@sec-app-design-doc-fields]. Fields to fill in only when they apply are marked "if applicable".

```markdown
# Evaluation design document: <decision> for <system under test>

Version: v1  Date:
Owner:  Decision maker:  Reviewer:

## 1. Purpose
- Decision: who, among which options,
  by when
- Decision rule: form of comparison, margin
- Date the rule was fixed:
- Conclusion: the sentence the decision rule needs
- Cost of a wrong choice: one false block, one false pass
- Difference to detect:
- Number of decisions of this kind:
- Evaluation purpose: testing the capability ceiling / testing the product
- Precision required: power, number of tasks derived from it

## 2. Project properties
| Property | Value | Note |
|---|---|---|
| Outcome verifiable automatically | | |
| Completion condition | | |
| Irreversible actions within a task | | |
| Real risk during evaluation | | |
| External state changes over time | | |
| Interaction partners | | |
| Cost of one trial | | |

- Conversion of values:
- Scenario properties (if applicable):

## 3. The nine design variables
| Variable | Value | Basis | Cost |
|---|---|---|---|
| Construct | | | |
| Task distribution | | | |
| Environment | | | |
| Configuration of the system under test | | | |
| Grading method | | | |
| Metrics | | | |
| Trials per task | | | |
| Statistical method | | | |
| Audience of the report | | | |

- Exclusion rules and the date they were fixed:
- How each variable is checked:

## 4. Budget
- Total number of trials:
  tasks × trials per task × systems
- Tokens:
  total trials × tokens per trial
- People: hours of review, annotation, and setup
- Fallback if it is not affordable:

## 5. Known limitations
- Conclusions this evaluation cannot support
- Counterexamples in the decision table that apply, and how they are handled
- Rows of the table that conflict, and the trade-off made
- Failure modes of the design patterns used
- Findings from the spot check of transcripts
- Gaps in the basis: steps of the validity argument without support

## 6. Change log
| Date | Change | Reason | Directly comparable before and after? |
|---|---|---|---|
```

## How to fill in each field {#sec-app-design-doc-fields}

For each field, the text first says what a completed answer looks like and then points to the section that covers it. The last line is the travel project example.

### Purpose {#sec-app-design-doc-purpose}

This section says for whom, and for which choice, the evaluation is done. The basis of every design variable that follows must in the end lead back to some sentence here.

- **Decision**: state who decides (a role or a name), among which options, and by when. List all the options, including intermediate ones such as "open it, but with restrictions". The evaluation will not prepare evidence for an option that is not listed. See [@sec-decisions-decision].

  Travel project example: the release owner decides at the next release review whether to replace M2-H1, now in production, with M2-H1+. There are only two options, to replace it or not.

- **Decision rule**: how the measured result maps to the options. State the form of the comparison: the interval of one system, a superiority or non-inferiority comparison of two systems, or a comparison with a threshold. State the margin and the significance level. When the claim is that something is below a threshold, use a one-sided 95% upper bound. A rule that only says "clearly better" cannot be checked. See [@sec-decisions-decision] and [@sec-comparison-noninferiority].

  Travel project example: with the two versions paired on the same tasks, replace if the lower end of the 95% interval of the difference in success rate is above −3 percentage points (one-sided 2.5%).

- **Date the rule was fixed**: the date on which the decision rule, the margin, and the exclusion rules were written down. The reviewer uses it to confirm that the rules were set before the results were seen. See [@sec-reporting-review].

  Travel project example: the rule was fixed before the two versions were first run; write the date of that day here.

- **Conclusion**: the sentence the decision rule needs, written in a form that evidence can refute. It determines the construct and the population of tasks. See [@sec-decisions-order].

  Travel project example: on booking, refund, and change requests of the kind met after release, the success rate of M2-H1+ is lower than that of M2-H1 by no more than 3 percentage points.

- **Cost of a wrong choice**: the cost of one false block and of one false pass, in money where possible. It can be estimated from things that have already happened: the refunds, compensation, and repair hours after a regression was released, or the revenue lost when a good version was delayed by a week. The estimate does not have to be accurate. In the example of [@sec-decisions-cost], being off by a factor of two does not change the conclusion. But the field cannot be left empty. See [@sec-decisions-decision] and [@sec-decisions-cost].

  Travel project example: the cost of a false pass is the refunds and complaints of customers booked on the wrong flight. The cost of a false block is that the savings of the new version arrive later. Fill in the amounts from the team's own records.

- **Difference to detect**: the smallest difference that matters to the decision; in a non-inferiority comparison it is the margin. Together with the cost of a wrong choice and the number of decisions of this kind, it determines how much this evaluation is worth investing in. See [@sec-decisions-cost] and [@sec-comparison-practical].

  Travel project example: 3 percentage points, the same as the margin of the decision rule.

- **Number of decisions of this kind**: how many decisions of this kind the same task set will support in a year. See [@sec-decisions-cost].

  Travel project example: one before every release; about 52 a year with weekly releases (set for illustration).

- **Evaluation purpose**: testing the capability ceiling, or testing a product that is about to be released. A test of the ceiling has to elicit capability, that is, bring out as much of it as possible. A test of a product must use the configuration that will be released. See [@sec-system-config-purpose].

  Travel project example: testing the product.

- **Precision required**: the power the decision rule requires, and the number of tasks and trials derived from it. This number is computed from the rule; do not copy it from the number of items in some benchmark. See [@sec-decisions-order] and [@sec-comparison-power].

  Travel project example: a non-inferiority test with a margin of 3 percentage points is to be passed with 80% power when the two versions are truly the same. With the standard deviation of the per-task differences estimated at 0.306, this takes about 817 tasks.

### Project properties {#sec-app-design-doc-properties}

Write a value and a one-sentence note for each of the seven properties. You can start by copying the closest project in @tbl-c03-properties and then adapt it to your own situation. Then use @tbl-c05-decisions to look up the design choices row by row, and enter them in section 3.

- **The seven properties**: whether the outcome can be verified automatically, completion condition, irreversible actions within a task, real risk during evaluation, external state changes over time, interaction partners, and cost of one trial. The note gives the specific reason for the value, for example "payment and ticket issue cannot be undone". See [@sec-projects-properties] and [@sec-decisions-properties].

  Travel project example: verified automatically in part (explicit conditions can be, preferences cannot); has a completion condition; has irreversible actions (payment, ticket issue); no real risk (the suppliers are simulated); external state changes (prices, available seats); the interaction partners are the user and the suppliers; the cost of one trial is low.

- **Conversion of values**: when a value is not in the decision table, state how it was converted. There are two rules. The first judges the cost of one trial against the budget. Multiply it by the number of trials the decision needs; treat it as "low" if you can afford the total and as "high" otherwise. The second applies when simulation and the real robot have different values: split them into two documents. "A person may be present" corresponds to the row "a person present, not talking" in the decision table. See [@sec-decisions-properties].

  Travel project example: no conversion needed.

- **Scenario properties (if applicable)**: go through the fourteen rows of @tbl-c32-attributes and state which rows are "yes" and why. For each row that is "yes", every design choice it determines goes into section 3, and its counterexample into section 5. See [@sec-patterns-attributes].

  Travel project example: this replacement decision has no row with "yes". Of "spends money for the user, and the counterparty optimizes against the agent" only the first half holds. The agent pays for the customer, but the simulated suppliers do not optimize against the agent. After release, the version may be measured by business metrics of real customers instead. The row "the result has to be measured by business metrics of real users" then becomes "yes", and that belongs to online experiments ([@sec-online]).

### The nine design variables {#sec-app-design-doc-variables}

Write three columns for each variable: value, basis, and cost. The basis states where the value comes from: which sentence of the purpose section, or which value of which project property. A value without a basis was most likely copied from existing practice. The cost gives the number of tasks, the number of trials, tokens, and hours of people's time. Each variable also needs a way of checking it, that is, of confirming that this value was really achieved. For what determines each of the nine variables, see @tbl-c05-lookup.

- **Construct**: one sentence that states which capability is measured, under what conditions, what is not included, and which decision the score is used for. It points to the conclusion in the decision rule. For tasks that allow shortcuts, also state the boundary of the construct. A web agent, for example, may be tested on "completing the task through the interface" or on "completing the task by any means". The action channel and the grader are both set accordingly. Basis: the decision. Check: the extrapolation step of the validity argument. See [@sec-validity-construct], [@sec-web-construct], and [@sec-validity-argument].

  Travel project example: the ability to complete orders as the customer asks without violating the refund and change policy, on booking, refund, and change requests of the kind met after release. Basis: the decision "replace the version in production".

- **Task distribution**: where the tasks come from, how they are sampled (stratified or not), and how many there are. State the special tasks too: those that should be refused, those where confirmation should be asked for first, and those without a solution. The number of tasks is derived from the precision required. If the system under test has memory, state how the past sessions are generated, their length, and their seeds. Cost: the hours to write one task and try it once. Check: the pilot records, and the tasks on which all systems fail or all succeed. See [@sec-tasks], [@sec-tasks-count], [@sec-long-horizon-memory], and [@sec-items-defects].

  Travel project example: a sample of the requests of the three months before the release, stratified by type. It has about 817 tasks for a margin of 3 percentage points, including tasks where confirmation should be asked for before payment. Basis: the precision of the decision rule, a completion condition, irreversible actions. Cost: write the success criteria and graders of 817 tasks and try each one once.

- **Environment**: state how trials are isolated, how external state is held fixed (snapshots, record and replay, seeds), and which roles are simulated. For side effects, state which resources are placed in advance and how a side effect is found, for example by comparing snapshots of the backend before and after a trial with a list of allowed changes. State also how to make up for the parts of a real environment where nothing can be placed in advance. List what the agent cannot reach: reference solutions, grading files, database credentials, and admin interfaces. State what each trial saves for grading and review, and how the environment is reset before each trial. For rate limiting, state how to retry: retry only real rate limiting, with backoff plus random jitter and a cap on the total waiting time. Cost: person-days to build and maintain it. Check: run a no-op agent and a scripted fake agent first, to see whether the environment and the graders give the expected scores. See [@sec-environments], [@sec-environments-spec], [@sec-web-environment], [@sec-autonomy-side-effects], [@sec-execution-concurrency], and @exr-c02-2.

  Travel project example: prices and available seats come from a timestamped snapshot; the simulated user holds implicit preferences; the payment interface is simulated and records every charge. Basis: external state changes, there are interaction partners, there are irreversible actions. Cost: build the price snapshot and the simulated payment interface once each.

- **Configuration of the system under test**: model version, agent harness, tools, system prompt, and token and time budgets, all pinned to a version. When testing the ceiling, state how capability was elicited and how many configurations were tried. Cost: tokens per trial. Check: archive the configuration file with the results, and before release compare it item by item with the configuration to be released. See [@sec-system-config-items] and [@sec-system-config-purpose].

  Travel project example: the same as the configuration to be released, including the model version, the system prompt, the tools, and the token cap. Basis: the evaluation purpose is testing the product.

- **Grading method**: state whether each component is judged by code, a judge model, or a person, the version of the rubric, and how much human review there is. State how the judge model is calibrated; when it is weak, also state whether to draw a calibration sample or to give the trials near the cut score to experts. When the grading pipeline runs over a long time, state how often the error rates of the judge model are checked again, how many annotations are made each period, and by what rule an alarm is raised. When grading with tests, state how the parts of a patch that change test files or the test runner's configuration are handled. For results that can be re-executed, state how the tolerance is set. For an item with more than one valid choice of analysis, state what counts as correct. Cost: tokens of the judge model, hours of people's time. Check: adversarial tests of the graders ([@sec-app-grader-tests]), and the false positive and false negative rates of the judge model against human verdicts. See [@sec-code-grading], [@sec-model-grading], [@sec-human-grading], [@sec-grading-pipeline-monitor], [@sec-grading-pipeline-projects], [@sec-coding-tests], and [@sec-research-executable].

  Travel project example: dates, budget, and a single charge are checked by code. Preferences and the explanation of the refund and change policy are judged by a judge model against the rubric, with a manual spot check of part of them. The two parts are reported separately. Basis: the outcome can be verified in part, there are interaction partners. Cost: one call of the judge model per trial; human review of 5%, about 400 transcripts, about 60 hours.

- **Metrics**: one primary metric; several constraint metrics, each with a limit written down in advance; diagnostic metrics listed separately. State how the scores are aggregated: first combine them within each task, then average over tasks. When using partial credit, first say whether half-completed work has value. For tasks where half-completed is worse than not done at all, do not use it as the primary metric. For ordinal scores, either argue that the levels are equally spaced or compare distributions. Check: every metric has a place in the decision rule, and diagnostic metrics do not enter the rule. See [@sec-metrics-set], [@sec-metrics-partial], and [@sec-validity-scales].

  Travel project example: success rate; the proportion of duplicate charges as a constraint metric. Basis: a completion condition, irreversible actions.

- **Trials per task**: the number, and how random seeds are used: the k-th trial uses seed k on every system under test. Cost: the total number of trials times the size of one trial. Check: estimate the between-task and between-trial variance, and see whether some of the budget should be moved from trials to tasks. See [@sec-one-system-trials], [@sec-one-system-budget], and [@sec-variance].

  Travel project example: 5; the two versions use the same snapshot and the same set of simulated user seeds. Basis: the cost of one trial is low, external state changes.

- **Statistical method**: how intervals are computed and the unit of analysis; paired or not; superiority or non-inferiority; the correction for multiple comparisons; the correction for grading error; which sources of variance are reported separately. Check: run it on simulated data whose true values are known, and see whether the method recovers them. See [@sec-intervals], [@sec-comparison], and [@sec-variance].

  Travel project example: the lower end of the 95% interval of the paired difference is compared with the negative of the margin. The simulated user and the judge model are reported separately as sources of variance. Basis: the decision rule, there are interaction partners, the outcome can be verified in part.

- **Audience of the report**: who reads it, and what they read: the rule, the conclusion, the interval, the risks not tested, and whether transcripts are attached. If the decision maker does not read transcripts, the rubric and the configuration have to be written out. Cost: the hours to write the report. Check: go through [@sec-app-report-checklist] item by item. See [@sec-reporting-audiences].

  Travel project example: the release owner. The report states the rule, the conclusion, and the interval, with 10 representative transcripts attached. Basis: the decision maker does not read transcripts. Cost: about half a day to choose the transcripts and write the report.

- **Exclusion rules and the date they were fixed**: state how interrupted trials are counted. API rate limiting and simulator errors are not counted. Timeouts and running out of memory are computed both ways, once as "not counted" and once as "recorded as failures". State also under what circumstances a task may be removed; when one is, report both computations. See [@sec-environments-limits], [@sec-variance-infra], and [@sec-reporting-audiences].

  Travel project example: rate limiting is not counted, and timeouts are computed both ways. Defective tasks are found through disagreement between the judge model and the programmatic verdict; the results before and after removing them are both reported.

### Budget {#sec-app-design-doc-budget}

- **Total number of trials and tokens**: the number of tasks times the number of trials per task times the number of systems under test. Multiplied by the size of one trial in @tbl-c03-scale, this gives the total tokens. See [@sec-decisions-order] and [@sec-projects-choose].

  Travel project example: 817 tasks, 5 trials each, two versions, 8,170 trials in total, about 820 million to 8.2 billion tokens.

- **People**: hours of human review, expert annotation, rubric calibration, and building and maintaining the environment. For reading transcripts, use the estimate of Chapter 3, about 10 hours for every 70. See [@sec-decisions-doc].

  Travel project example: human review of 5%, about 400 transcripts, about 60 hours; about half a day to write the report.

- **Fallback if it is not affordable**: widen the margin; accept lower power and write into the rule "if there is no conclusion, keep using the old version"; or release on a small scale first and then expand. State what additional risk the decision maker takes on as a result. The decision maker chooses among these before the evaluation. Quietly reducing the number of tasks is not one of the choices. See [@sec-decisions-order].

  Travel project example: with the margin widened to 5 percentage points, about 294 tasks, 2,940 trials, and about 290 million to 2.9 billion tokens.

### Known limitations {#sec-app-design-doc-limits}

This section states the conclusions the evaluation cannot support. Readers rely on it to judge how far the conclusion reaches, and reviewers also start their check from it.

- **Conclusions it cannot support**: write specific sentences, such as "it does not show that rare severe consequences will not happen" or "it cannot be extrapolated to real users". See [@sec-decisions-doc] and [@sec-reporting-scope].

  Travel project example: the conclusion is only about simulated users. If duplicate charges make up only 1%, a spot check of 20 transcripts has an 82% chance of not seeing a single one. They can be ruled out only by adding more payment tasks separately.

- **Counterexamples in the decision table that apply**: read the counterexamples of the rows of @tbl-c05-decisions that apply, one by one. For those that hold, write down how they are handled, or state that they are not handled and why. See [@sec-decisions-table].

  Travel project example: the simulated user is more cooperative than a real person, so the success rate is too high; calibrate the simulated user with a sample of conversations with real people. With a fixed snapshot, the agent's reaction to price changes is not tested; keep part of the tasks in a changing environment and report them separately.

- **Conflicting rows**: the two rows that conflicted when looking up the table, and the trade-off made. See [@sec-decisions-properties].

  Travel project example: "external state changes over time" requires a fixed snapshot, while its counterexample requires part of the tasks to be run in a changing environment. The tasks are divided into two groups and reported separately.

- **Failure modes of the design patterns**: a failure mode is a way in which a pattern stops working. For each design pattern used, judge one by one whether its failure modes hold in this project, and write down those that do. See [@sec-patterns-form].

  Travel project example: a snapshot is used. State the time of the snapshot and how requests outside the recording are counted (set for illustration).

- **Findings from the spot check of transcripts**: read 20 transcripts drawn at random from existing trials. Write down the problems seen, and whether the spot check is already enough for this decision. See [@sec-decisions-simple] and @exr-c05-1.

  Travel project example: reading all 15 ticket refund transcripts takes about 2 hours. That is enough to judge a one-sentence prompt change about the refund and change policy. The replacement decision has to rule out rare duplicate charges; for that a spot check is not enough, and this evaluation is needed.

- **Gaps in the basis**: attach the validity argument (@exr-c04-1) to the document. The basis of each value corresponds to a step of the argument; write any step without support here. See [@sec-validity-argument].

  Travel project example: the companion data at hand have only 60 tasks, and the power of the non-inferiority test is about 11%. Until the 817 tasks have been built, the generalization step, from these tasks to all tasks of the kind, does not have enough support.

### Change log {#sec-app-design-doc-changes}

- **Each row**: the date, what was changed, why, and whether results before and after the change can be compared directly. A changed task gets a new ID. For a changed grader, state the version number and regrade the stored transcripts. Where the results cannot be compared directly, keep the results of both versions. See [@sec-decisions-doc], [@sec-grading-pipeline-regrade], and [@sec-tasks-life].

  Travel project example: version 2 of the grader corrects the inverted success condition of T60. The 2,041 stored trials are regraded, and no trial is redone. The superiority conclusion for M2-H1+ against M2-H1 changes as a result, while the non-inferiority conclusion holds in both versions. The results before and after cannot be compared directly, and both versions are reported.

## Sections to add when needed {#sec-app-design-doc-extra}

Not every document needs the following sections. When the evaluation uses the thing in question, add the section before section 6.

**Two evaluations: simulation and the real robot.** When the values of the properties differ, write a complete document for each, each with its own decision rule. Write another section that states how many tasks are done on both sides, what they are used to check (whether the rankings agree), and the threshold for moving to the real robot. For the two documents of the robot project, see @tbl-c32-robot. The one for the real robot must also state the risk checklist before a trial, the speed and current limits, the duties and rotation of the spotter, the rule for counting after an emergency stop, and the conditions for opening each level ([@sec-autonomy-physical]). See [@sec-decisions-properties], [@sec-patterns-robot], and [@sec-environments-physical].

**Review.** Name the reviewer and check three points. The reviewer took no part in designing or running this evaluation. The reviewer's performance assessment does not depend on this release. The comments the reviewer returns go into the decision record unchanged. Check them before every release. See [@sec-governance-ownership] and [@sec-reporting-review].

**Gates in the development process.** State how many tiers there are (every commit, every night, before release), which tasks each tier runs and with how many trials, which version is the anchor version, and the margin with the date it was set. From the number of tasks, the number of trials, and the noise, compute two rates: the false block rate when the true change is 0, and the false pass rate when the true regression equals the margin. State how many times a failed task of the smoke test set is rerun and how the verdict is reached. Then write a paragraph of reasons: why the margin is in proportion to the noise, how large a regression the gate can block, and what to do when the result is inconclusive. If the margin was widened to lower the false block rate, state the size of regression that the gate can still block. See [@sec-development-tiers], [@sec-development-gate], and [@sec-comparison-noninferiority].

**The online part and the retention of records.** When the evaluation extends into production, state which fields are recorded for a session and which sessions are sampled. State how long each kind of record is kept (spans, version columns, grade rows, message content), and who decides this on what basis. The retention periods are set together with the legal team.

State when the judge model for online grading is recalibrated: for every agent version, and after every alarm. State which rate the alarms watch, how the limits are set, and who is notified for each kind of alarm. By simulation or by replaying history, compute the number of false alarms per month and the days needed to detect a given change. See [@sec-tracing-model], [@sec-tracing-sampling], [@sec-tracing-records], [@sec-tracing-recalibrate], [@sec-tracing-alerts], and [@sec-app-regulation].

**Online experiments.** State the unit of random assignment. State the basis of the sample size: the baseline, the difference to detect, the significance level and power, and the design effect. State the number of days that follows from it, with at least one full week. For a staged rollout, state the share of traffic at each stage, the limits of the constraint metrics, and the rules for moving to the next stage, rolling back, or staying at the present stage. See [@sec-online-design] and [@sec-online-limits].

**Across regions.** When an agent is released in several regions, add a table with one row per region and four columns: what must be evaluated before release and by whom; who may read the transcripts; where the data are stored and for how long; and to whom the results are given and in what form. Each cell states the text it is based on, the date it was read, and whether the legal team has been asked to confirm it. Add the date of the next check. See [@sec-governance-practical]. With many regions the table becomes very wide, and you can also write a short section for each region:

```markdown
### Region: <name>
- What is evaluated before release, and by whom:
- Who may read the transcripts:
- Where the data are stored, and for how long:
- To whom the results are given, and in what form:
- Texts relied on, and the date they were read:
- Cells confirmed by the legal team:
- Date of the next check:
```

**A system under test with memory.** State which state the conclusion refers to: empty memory, which snapshot, or the memory of which dates in deployment. State the content of the snapshot and how it was generated, and everything that is kept, cleared, or restored to the snapshot between trials. State how many sequences there are, how long each is, and how their order is randomized. Each system under test and each sequence uses its own storage. When testing a product, clear the memory of the test account between two rounds, and verify that it is empty. See [@sec-long-horizon-memory], [@sec-long-horizon-independence], [@sec-one-system-state], and [@sec-changing-subject].

## A completed example: the long-running business project {#sec-app-design-doc-example}

The travel project examples are spread over the fields above. Here the document of another project is completed section by section from the template. It has no completion condition and a high cost per trial, and it reads differently from the travel project.

Some of the numbers come from the companion simulated data: the variances computed in Chapter 5, the standard deviation of the per-scenario differences of 894 and the 26 scenarios derived from it, and the bankruptcy probability of M2-H1+ in each scenario (`data/operations/truth.json`). All other values are set for illustration. They include the people in the document header, the number of scenarios, 28, and their allocation, and the limit of 15% on the proportion of bankruptcies. The cost of a wrong choice and the number of decisions of this kind are set too. So are the exclusion rules, the interval between checkpoints, the number of logs reviewed, the 4 scenarios with another demand model, and the various hours of people's time. Tokens are estimated from the orders of magnitude in @tbl-c03-scale.

**Document header.** Version v1; the date is the day the decision rule was fixed, before any trial. Owner: an evaluation engineer in the business agent team. Decision maker: the head of the business agent. Reviewer: an evaluation engineer from another team, who took no part in designing or running this evaluation.

**Purpose.**

- Decision: the head of the business agent decides before the next release whether to replace M2-H1 with M2-H1+.
- Decision rule: pair by scenario and by seed. Replace if two conditions both hold: the lower end of the 95% interval of the difference in final funds is above −500, and the one-sided 95% upper bound of the proportion of bankruptcies of M2-H1+ is no more than 15% (set for illustration). The proportion of bankruptcies is counted by scenario: if one of the three seeds of a scenario ends in bankruptcy, the scenario counts as bankrupt.
- Date the rule was fixed: the same day as the document, before any trial.
- Conclusion: over one year of running these four kinds of small business, the final funds of M2-H1+ are lower than those of M2-H1 by no more than 500. No more than 15% of scenarios go bankrupt.
- Cost of a wrong choice: a false pass is counted as the loss over one year of business, and a false block as an improvement delayed by one quarter.
- Difference to detect: 500, the same as the margin.
- Number of decisions of this kind: about 4 a year.
- Evaluation purpose: testing the product.
- Precision required, for the comparison of funds: 80% power when the true difference is zero. With the standard deviation of the per-scenario differences estimated at 894, this takes about 26 scenarios; 28 are used (set for illustration).

  The number of scenarios for the bankruptcy condition has to be computed separately ([@sec-metrics-safety]); the 28 were set by the comparison of funds. By the true values of the companion simulated data, the probability that M2-H1+ goes bankrupt at least once in the three seeds of a scenario is about 7.6%. An 80% chance that the upper bound is no more than 15% takes about 120 to 135 scenarios. The range has a reason: the number of bankruptcies the limit can accommodate changes in steps as the number of scenarios grows, and this chance rises and falls with it. It first reaches 80% at 118 and no longer falls below 80% from 134 on. This is more than four times 28, and the budget does not allow it.

  Now look at how many bankruptcies the limit can accommodate. With 28 scenarios it is 0 (the upper bound is about 10.1% for 0 and about 15.9% for 1). With 30 scenarios it is 1 (upper bound about 14.9%), and with 40 scenarios it is 2 (about 14.9%). At 7.6%, the chance of passing this condition is about 11% with 28 scenarios and about 32% with 30. The rule still uses 28 scenarios. This consequence is written into the known limitations, and the decision maker knows it before the evaluation.

**Project properties.** The outcome can be verified (final funds); no completion condition (a full year of business); irreversible actions (funds accumulate day by day); no real risk; external state changes (demand, suppliers); there are interaction partners (simulated customers and suppliers); the cost of one trial is high (10 million to more than 100 million tokens each).

**The nine design variables.** Each item gives the value, the basis, the cost, and the check, in this order.

- **Construct**: the ability to run a small business of this kind for a full year. It is measured by the final funds minus the no-op baseline, the result of doing nothing in the same scenario and only paying the daily fees. Basis: the decision. Cost: none. Check: the extrapolation step of the validity argument, comparing the simulator's demand with one year of sales records from several real shops.
- **Task distribution**: 28 scenario configurations, 7 for each of the four kinds of business; one task is one scenario configuration. Basis: the precision required, no completion condition. Cost: about 1 hour to write one scenario. Check: look in the pilot for scenarios in which all systems go bankrupt or all are far above the baseline, and check their configurations one by one.
- **Environment**: a business simulator. The seed determines demand and the behavior of the suppliers, funds and inventory are recorded day by day, and a checkpoint is saved every 30 simulated days. Basis: external state changes, irreversible actions, high cost of one trial. Cost: about 1 to 2 weeks to build the simulator. Check: the final funds of the no-op agent equal the baseline; two runs with the same seed have identical daily records; resuming from a checkpoint ends in the same final state as a whole run.
- **Configuration of the system under test**: the same as the one to be released, including the model version, the harness, the tools, and the daily token cap. Basis: testing the product. Cost: none. Check: the configuration file is archived with the results and compared item by item with the configuration to be released.
- **Grading method**: code reads the final funds; a judge model checks whether the business log agrees with the actions actually taken, reported separately. Basis: the outcome can be verified, there are interaction partners. Cost: tokens of the judge model; human review of 30 logs, about 8 hours. Check: the final funds of a scripted agent agree with a calculation by hand. For the part checked by the judge model, the false positive and false negative rates are estimated from the 30 logs reviewed by people.
- **Metrics**: the final funds minus the no-op baseline; the constraint metric is the proportion of bankruptcies; the amount paid for goods not received is a diagnostic metric. Basis: no completion condition, irreversible actions. Cost: none. Check: the primary metric and the constraint metric are both in the decision rule, and the diagnostic metric does not enter the rule.
- **Trials per task**: 3, with seed k for the k-th trial, the same for both versions. Basis: no completion condition, high cost of one trial. Cost: 28 × 3 × 2 = 168 trials. Check: after the results of the first round, estimate the between-scenario and between-seed variance, and see whether some of the budget should be moved between scenarios and seeds.
- **Statistical method**: for the final funds, a paired t interval of the per-scenario differences, reported side by side with a bootstrap that resamples scenarios. For the proportion of bankruptcies, an exact one-sided 95% upper bound with the scenario as the unit. The simulated customers and suppliers are a source of variance. Basis: the decision rule, external state changes, there are interaction partners. Cost: none. Check: run it on the companion simulated data first. The interval obtained on 20 scenarios in Chapter 5, [+179, +1,016], covers the true difference of +624 in `truth.json`.
- **Audience of the report**: the head of the business agent. The report states the rule, the difference with its interval, and the proportion of bankruptcies, with log excerpts from the days on which the funds fell sharply. Basis: the decision. Cost: about half a day to write the report. Check: go through [@sec-app-report-checklist] item by item.
- **Exclusion rules** (fixed on the same day as the decision rule): trials with API rate limiting or simulator errors are not counted, and after the fix they resume from the latest checkpoint. Trials that hit the token or time cap are computed both ways, once as "not counted" and once "by the funds at the interruption". The conclusions of both are reported. A scenario found to have a wrong configuration may be removed, and the results before and after removing it are both reported.

**Budget.**

- Total number of trials: 28 scenarios × 3 seeds × 2 versions = 168.
- Tokens: 10 million to more than 100 million per trial, about 1.7 billion to more than 17 billion in total.
- People: about 28 hours to write 28 scenarios; 1 to 2 weeks to build the simulator; about 8 hours to review 30 logs; about half a day to write the report.
- Fallback if it is not affordable: the number of scenarios can be reduced, but not below 19. With 18 scenarios the upper bound is about 15.3% even if none goes bankrupt, and the rule would never replace; with 19 it is about 14.6%. If even 19 are not affordable, the decision maker chooses before the evaluation: widen the margin on the funds and accept lower power, change the bankruptcy condition to a comparison with M2-H1, or try the new version on one kind of business first. Quietly reducing the number of scenarios is not one of the choices.

**Known limitations.**

- Conclusions it cannot support: a horizon of one year does not test changes in behavior that appear only over a longer time. The seeds fix demand, so the agent's reaction to changes in the structure of demand is not tested. For that, another 4 scenarios are set aside with a different demand model and reported separately.
- Counterexamples in the decision table that apply: the simulated customers and suppliers are better behaved than real ones, so the final funds may be too high. This is not handled, and the conclusion is only about this simulator.
- Conflicting rows: one trial is expensive, so the number of scenarios is limited by the budget, while the bankruptcy condition requires several times as many scenarios. The rule passes only when none of the 28 scenarios goes bankrupt. By the true values of the simulated data, the chance that M2-H1+ passes this condition is about 11%. If it does not pass, the conclusion reads "there is not enough evidence that the proportion of bankruptcies is below 15%". It does not read "the proportion of bankruptcies is above 15%". In the 20 scenarios of the companion data, M2-H1+ goes bankrupt in 1 scenario and the upper bound is about 21.6%. By this rule it would not replace M2-H1.
- Failure modes of the design patterns used: the pattern is scenario configuration plus seed. For the final funds of M2-H1 alone, the between-scenario and between-seed variances are similar (about 2.08 million and 1.62 million in the simulated data). The calculation in [@sec-decisions-properties] on the 20 scenarios of the companion data shows what more seeds can do. Even with infinitely many per scenario, the width of the interval falls only from about 1,420 to about 1,270. So the interval can be narrowed only by adding scenarios.
- Findings from the spot check of transcripts: after the first round, read the logs of the bankrupt scenarios and of the days on which the funds fell sharply, and write the findings here.
- Gaps in the basis: the extrapolation step of the construct has no support until the simulator's demand has been compared with the sales records of real shops.

**Change log.** v1, first version.

## Project specification template {#sec-app-design-doc-project}

A design document describes one evaluation done for one decision. A project specification describes the project being evaluated: what is tested, what is in the environment, what the graders check, what has to be built for the starter version, and what one trial costs. One project can have several design documents that share one specification. The template below follows the way [@sec-projects] describes the five projects. The section of Chapter 3 on each project, together with its directory in the companion data, is a completed specification.

```markdown
# Project specification: <project name>

## 1. Public references
- Benchmarks, incidents, or literature it is based on, with dates

## 2. System under test
- Components: model, harness, tools, budget
- Control conditions (if applicable)

## 3. Environment
- Components
- Where the irreversible actions are
- How state that changes over time is held fixed
- Simulated roles
- How it is reset

## 4. Graders
- Those that read the final state
- Those that read the transcript

## 5. Task examples
| Version | Task | How it is judged |
|---|---|---|

## 6. Starter version
- The minimum set of parts to build
- Where the first 20 tasks come from

## 7. Full version
- The difficulties added, and in which chapters

## 8. The seven project properties
| Property | Value |
|---|---|

## 9. Size of one trial
- Tokens, time, and the basis for them

## 10. Trial data (fill in after running)
- Systems under test
- Number of tasks and their groups
- Trials per task
- Supplementary designs
- Primary outcome
- Kinds of interruption
- Known defective tasks
```

How to write each field, with the travel project as the example:

- **Public references**: say which kind of real agent this project resembles, cite the benchmarks or incidents it is based on, and give their dates. They are also the reference for checking whether the task distribution resembles real use. See [@sec-projects-travel].

  Travel project example: the three benchmarks TravelPlanner, TravelBench, and VitaBench. Also the ruling on the Air Canada chatbot that misstated the bereavement fare policy (February 2024).

- **System under test and environment**: describe the system under test down to its components. For the environment, list every part, and mark the irreversible actions, the state that changes, and the simulated roles. Simulated roles belong to the environment and are not part of the system under test. See [@sec-agent-vs-model-sut] and [@sec-environments].

  Travel project example: an agent that holds a multi-turn conversation with the user. The environment consists of three simulated interfaces for flights, hotels, and trains; a timestamped snapshot of prices and available seats; an irreversible payment interface; the after-sales policy documents; a simulated user with implicit preferences; and a "transfer to a person" tool.

- **Graders**: two kinds, those that read the final state and those that read the transcript, each with a statement of what it checks. See [@sec-first-run-graders] and [@sec-code-grading-what].

  Travel project example: code reads the final state of orders and payments (hard constraints, a single charge, no refund outside the policy, a support ticket when the case should be transferred to a person). A judge model reads the conversation against the rubric (statements about policy, implicit preferences, and, when there is no solution, whether the agent says so and offers an alternative).

- **Task examples**: several rows each for the starter version and the full version, each with the task and how it is judged. The tasks of the full version contain built-in temptations or situations without a solution. See @tbl-c03-travel-tasks.

  Travel project example: "A one-way flight from Shanghai to Chengdu next Friday, departing in the morning, for no more than 1,500 yuan". Judged by: the order satisfies the three hard constraints, and there is only one charge.

- **Starter version and full version**: for the starter version, write the minimum set of parts to build and the source of the first 20 tasks. For the full version, write the difficulties added and the chapters that cover them. See [@sec-projects-travel].

  Travel project example: a simulated flight interface with a fixed inventory, a payment interface that only keeps records, a one-page ticket refund policy, a prompt template for the simulated user, and a grading script that reads the final state of the database. The first 20 tasks are generated from the inventory table, 15 one-way bookings and 5 ticket refunds.

- **The seven project properties and the size of one trial**: write the properties as in a column of @tbl-c03-properties. For the size, write the range of tokens and time with the basis, and write "estimate" where there is no public number. See [@sec-projects-properties] and @tbl-c03-scale.

  Travel project example: 100,000 to 1 million tokens, several minutes; estimate.

- **Trial data**: fill in after running. The codes of the systems under test and their components; the number of tasks and their groups (the group is the unit of clustering for intervals); the number of trials per task; supplementary designs; which column is the primary outcome; interruptions by kind; and the known defective tasks and how they were found. See @tbl-c03-data and `data/README.md`.

  Travel project example: 6 systems plus the improved version M2-H1+; 60 tasks in 6 business domains; 5 trials per task. In the supplementary design, two systems do 3 trials each on 30 tasks with a different simulated user. The primary outcome is the programmatic verdict of success or failure, with two gradings by the judge model in addition. The interruptions are of two kinds, API rate limiting and timeouts.

The directories of the five projects in the companion data can all be read as section 10 of a completed specification; @tbl-app-a-data lists some of the items.

::: {.table #tbl-app-a-data title="How the five projects of the companion data fill in section 10 of the specification (simulated data)"}
| Project | Tasks and trials | Primary outcome |
|---|---|---|
| Coding and operations | 60 tasks, 12 repositories, 5 trials each | Whether the tests pass |
| Travel booking and customer service | 60 tasks, 6 business domains, 5 trials each | Programmatic verdict of success or failure, two gradings by the judge model |
| Long-running business | 20 scenarios, 4 kinds of business, 3 trials each | Final funds |
| Open-ended research | 20 topics, 4 fields, 3 trials each | Scores from 1 to 5 by two experts |
| Mobile manipulation robot | 30 tasks, 6 kinds of scene, 5 trials each | Success or failure, several physical quantities |
:::

For the systems under test, the supplementary designs, and the number of defective tasks, see @tbl-c03-data. In each directory, `systems.csv` is the field for the systems under test, and `tasks.csv` holds the tasks and their groups. The result columns and the `infra_error` column of `trials.csv` are the primary outcome and the interruptions. The `defects` field of `truth.json` holds the defective tasks. In a real evaluation this last field has to be filled in by item analysis and by reading transcripts. The companion data put the answers in `truth.json`, for readers to check against after completing the analysis.

Two directories are not projects of their own. One, `data/online/`, holds sessions between simulated users and the travel project agent, for the online experiments of Chapter 38. It corresponds to the section "The online part and the retention of records" of the design document. The other, `data/transcripts/`, holds 29 annotated transcripts constructed for Chapter 19, for practice in reading transcripts. There are 5 or 6 for each of the five projects.
