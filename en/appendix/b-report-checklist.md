---
status: done
synopsis: "The full version of the report checklist of Chapter 20: the eleven items every report needs, the sections added for what the evaluation uses, what the scenarios of Chapters 22 to 43 have to report in addition, the further items for the five projects, and an item-by-item correspondence with the Agentic Benchmark Checklist."
---
# Report Checklist {#sec-app-report-checklist}

[@sec-reporting-checklist] gave a set of items that every report needs, and the items to be added for what the evaluation uses. This appendix is its full version: everything that the chapters of this book require in a report, put together with duplicates removed, one line per item, with the section that explains why it is needed in parentheses.

## How to use this checklist {#sec-app-report-checklist-use}

The checklist has four layers. The first is the eleven items every report needs (@tbl-app-b-core), with the same names and in the same order as the core items of [@sec-reporting-checklist], written in more detail. The second is how the conclusion and the report itself are written, which every report has to go through as well. The third is divided into sections by what the evaluation uses: if a judge model was used, add the section on judge models; if there is a simulated user, add the section on simulated users; the sections on scope, figures, and disclosure come after this layer. The fourth is divided into sections by the scenarios of Chapters 22 to 43, for example coding agents, red teaming, and online experiments; add the sections of the chapters the evaluation touches. At the end, the appendix points out in which sections the further items of each of the five projects are found, and gives the correspondence with the Agentic Benchmark Checklist (ABC).

To use it, copy the sections that apply and mark each item with one of three states: reported, with a note of where in the report it stands; not measured, with one sentence on how it might change the conclusion; not applicable, with one sentence on why. Rows marked as not measured are not deleted. Hand the completed checklist to the reviewer together with the report ([@sec-reporting-review]).

Design choices are written in the evaluation design document ([@sec-app-design-doc]), and the report attaches that document. The checklist does not repeat its fields, such as how long records are kept, the conditions a reviewer has to meet, and the table for several regions; it only requires the report to state where what was actually done differs from the design. The items say only what goes into the report; for why it has to be written and how to compute it, see the section in parentheses. When the same requirement appears in several chapters, it is listed once, in the most general of the sections; the sections of later chapters list only what is added in that scenario, so when you use a later section, the general sections before it still have to be read.

## Items every report needs {#sec-app-report-checklist-core}

::: {.table #tbl-app-b-core title="Items every report needs (full version)"}
| Item | What to write | See |
|---|---|---|
| Decision and conclusion | The decision to be supported; the rule and the margin set before seeing the results, who set the margin and on what basis; the conclusion to be drawn; the object of measurement: one system, a few fixed systems, a few models (with the harness not fixed), or a model family or a period of time | [@sec-decisions-decision], [@sec-decisions-order], [@sec-validity-object] |
| Model | Provider, the full model identifier returned by the API and the snapshot date, reasoning effort, temperature, output limit, inference provider | [@sec-system-config-items] |
| Harness and tools | Repository and commit, version of the system prompt, context management, rules for retrying, stopping, and confirming permissions; list, descriptions, permissions, and versions of the tools | [@sec-system-config-items], [@sec-agent-vs-model-sut] |
| Budget and resources | Limits on tokens, steps, time, and cost; guaranteed allocation and hard limit of CPU and memory | [@sec-system-config-items], [@sec-environments-limits] |
| Tasks | Name and version of the task set (with a hash), number of tasks, composition, source; known defects and excluded tasks, with reasons | [@sec-tasks-life], [@sec-reporting-chain] |
| Environment | Digest of the image, timestamp of the data snapshot, the fixed clock, model and instruction version of the simulated user, random seeds | [@sec-environments-spec], [@sec-environments-state] |
| Number of trials | Number of trials per task; how many ended at the limit and how many had infrastructure errors; interruptions that cannot be told apart are computed once under each of the two ways of counting | [@sec-environments-limits], [@sec-variance-infra] |
| Graders | Way of grading and version; version and prompt of the judge model; false positive rate and false negative rate against human verdicts; number of grading failures | [@sec-code-grading-rates], [@sec-model-grading-agreement], [@sec-code-grading-safety] |
| Dates of the run | Start and end dates of the evaluation run, API version; for data that change, such as price lists, the date they were taken | [@sec-variance-drift], [@sec-system-config-cost] |
| Intervals | An interval for every number; the kind of interval and the unit of analysis (the task, or a higher level such as the repository or the person); for a comparison, the interval of the per-task paired difference | [@sec-intervals-unit], [@sec-comparison-paired] |
| Scope | For which task distribution and which conditions the conclusion holds, and what it does not apply to; tasks the score does not cover and things the grading did not check | [@sec-reporting-scope], [@sec-one-system-layers] |
:::

## The conclusion and the report itself {#sec-app-report-checklist-claims}

### How the conclusion is written {#sec-app-report-claims}

- Write the conclusion by where the interval lies relative to 0 and to the margin: for superiority, whether the two-sided 95% interval excludes 0; for non-inferiority, whether its lower end is above the negative margin; do not write a result that is not significant as no difference ([@sec-comparison-practical], [@sec-comparison-noninferiority], [@sec-intervals-test])
- Do not write an interval as "the true value lies in it with a probability of 95%", nor as "95% of the tasks fall in it"; do not write overlapping intervals of two systems as no difference; for a difference, look at the interval of the paired difference ([@sec-intervals-ci], [@sec-comparison-paired])
- For each conclusion, state the assumptions and the evidence that each of the four steps, scoring, generalization, extrapolation, and decision, depends on ([@sec-validity-argument])
- State the construct in one sentence: what ability is measured, under what conditions, what is not included, and for what decision ([@sec-validity-construct])
- To say that something is below a threshold, use the one-sided 95% upper bound; for an event that never occurred, report the upper bound 1 − 0.05^(1/n), with n the number of mutually independent units (when speaking of new tasks or of deployment, several trials of the same scenario or the same task count as one scenario or task), state the unit, n, and for which batch the bound holds, and do not write "will not happen" ([@sec-decisions-decision], [@sec-metrics-safety], [@sec-intervals-small])
- State the denominator of every proportion; write the difference between two success rates in percentage points with a sign, not as a relative percentage ([@sec-tasks], [@sec-reporting-charts])
- "The success rate doubled" is only a statement about proportions; do not write it as a doubling of ability ([@sec-validity-scales])
- Do not put a number obtained for one use into material for another use ([@sec-agent-vs-model-uses])

### Version, traceability, and review of the report {#sec-app-report-versions}

- Every number in a short version comes from the long version, and contrary evidence is not left out ([@sec-reporting-audiences])
- The report has an attached table with one row per number: the command that computed it, the data version (with a hash), and the exclusion rules ([@sec-reporting-chain])
- Every row of the trial records carries a trial id that points to the transcript and the final state of that trial ([@sec-reporting-chain])
- Who the reviewer is, whether they took part in this evaluation, and which materials they received; a report for a release decision attaches a written rubric and some of the transcripts that went through human review ([@sec-reporting-review], [@sec-agent-vs-model-uses])
- Mark the results of the review item by item as "confirmed", "corrected", or "could not be checked", with the reason; items that could not be checked are written into the report as they are ([@sec-reporting-review])

## Items to add for what the evaluation uses {#sec-app-report-checklist-conditional}

### Configuration of the system under test {#sec-app-report-system}

Use this section when there is a token limit, an open-weight model, a budget curve, or a robot policy, when only one harness is used, or when it has to be clear whether the product or the capability ceiling is being tested ([@sec-system-config]).

- How the token limit is counted: whether it includes resent context, cached input, and reasoning tokens ([@sec-system-config-items])
- For open-weight models, the inference provider, the inference engine, and the quantization; if you host the model yourself, the digest of the weight files ([@sec-system-config-items], [@sec-architecture-hosted])
- When testing the product: the defenses delivered with the product (tool permissions, whether it can connect to production), and any configuration changed during the evaluation ([@sec-agent-vs-model-sut], [@sec-system-config-purpose])
- When testing the capability ceiling: how elicitation was done, how many configurations were tried, and that the score is taken from the held-out set ([@sec-system-config-purpose])
- When only one harness is used, the conclusion states this harness and the budget ([@sec-system-config-harness])
- Which level of the budget the main score uses, with the whole budget curve attached; a comparison across models does not give only the number under one uniform token limit ([@sec-system-config-curves], [@sec-system-config-items])
- When a budget curve is cut from a single run, whether the cumulative token count of a successful trial is taken at submission (the curve is then a conservative lower bound) or at the moment of success ([@sec-system-config-curves])
- For a robot policy, state the observation configuration just like the model version ([@sec-system-config-projects])
- The speed and current limits of a real robot go into the configuration of the system under test and stand beside the results ([@sec-autonomy-physical])

### Versions and the evaluation framework {#sec-app-report-frameworks}

Use this section when an evaluation framework or a hosted model is used, when the model snapshot has been changed, or when results of different versions are put into one table ([@sec-architecture]).

- Name and version of the evaluation framework; every success rate can be traced to the versions listed in @tbl-app-b-core ([@sec-architecture-data], [@sec-first-run-inspect])
- For the model, both the identifier written in the request and the one returned by the API, and the region and date of the calls ([@sec-architecture-data], [@sec-architecture-hosted])
- Within one comparison table, all versions are the same except for the one thing being compared; when a hosted model has changed (silent replacement of the model, a different way of serving it, a changed API, retirement), results from before the change are not put into the same table as results from after it; systems that are to be compared further are run again on the new snapshot, or the paired results of the re-baselining are attached ([@sec-architecture-data], [@sec-architecture-hosted])
- How the framework and the adapter layer count the various kinds of termination, skipped items, and samples with errors, and whether the default way of counting was changed ([@sec-architecture-data], [@sec-architecture-frameworks])
- When the model snapshot used has been or is about to be retired, state that these results cannot be rerun on the original model ([@sec-architecture-hosted], [@sec-reporting-chain])
- When an anchor set links the old and the new snapshot: its number of tasks and of trials, the measured change with its interval, and on which system under test it was measured ([@sec-architecture-hosted])

### The task set {#sec-app-report-tasks}

Use this section when the task set has several sources or quotas by category, contains negative cases, has been published, or had tasks examined or changed after the evaluation ([@sec-tasks]).

- When several sources are mixed, give the numbers separately by source ([@sec-tasks-sources])
- For a task set built with quotas by category, give the success rate of each category separately ([@sec-tasks-count])
- Report the error rates on positive and negative cases (should be refused, or are unsolvable and should be explained) separately ([@sec-tasks-balance])
- Measures against contamination (private held-out set, password protection, canary strings) and the results of the checks: the gap in score between the public and the held-out set, and what a check by publication date found ([@sec-tasks-contamination], [@sec-validity-goodhart])
- Whether the tasks on which every trial failed were examined one by one, and which were repaired or removed; what evidence there is that the remaining ones can be solved (the reference solution passes the grader, or someone has completed them under the same conditions) ([@sec-tasks-zero])
- When defective tasks are removed afterward, give the results both with and without them, and state when the rule for removal was set ([@sec-reporting-audiences], [@sec-reporting-review])

### The environment {#sec-app-report-environment}

Use this section when trials run in a sandbox or container, have external dependencies or resource limits, or when a condition of the environment was changed ([@sec-environments]).

- The way of isolation and the network settings, the initial state (including the fixed clock), the way of resetting, and the version of the tool interfaces and error messages ([@sec-environments-spec], [@sec-environments-state], [@sec-environments-tools])
- How external dependencies are handled (real access, record and replay, self-hosted replica, simulation), with the timestamp of the snapshot; for retrieval tasks, the corpus and the retriever ([@sec-environments-dependencies], [@sec-environments-spec])
- How the resource and time limits relate to deployment; whether the time limit includes waiting for the model ([@sec-environments-limits])
- Counts of interrupted trials, separately by system and by cause, stating which count as failures and which are redone after a fix ([@sec-environments-limits], [@sec-variance-infra])
- When one condition of the environment is changed, state on what the two conditions are paired, whether the seeds are the same, and how many things this "condition" changes at once ([@sec-environments-spec], [@sec-variance-conditions])
- The trade-offs made for reproducibility; tasks done additionally in an environment closer to reality have their results reported separately ([@sec-environments-tradeoff], [@sec-environments-dependencies])

### Code graders {#sec-app-report-code-grader}

Use this section when grading is done with code checks ([@sec-code-grading]).

- The scores of the trivial agents (doing nothing, answering at random, outputting everything) ([@sec-code-grading], [@sec-reporting-checklist])
- The false positive rate and the false negative rate of the grader, separately by system, each with an interval; state whether these two rates are what was estimated, or the shares judged wrongly among the trials judged successes and among those judged failures; whether the annotators could see the grader's verdict ([@sec-code-grading-rates])
- With several constraints, the delivery rate, the success rate at the level of tasks, and the proportion satisfied at the level of constraints; checks such as provenance state which items have no source ([@sec-code-grading-constraints], [@sec-code-grading-what])
- How partial credit is computed: the weight of each part, and whether conditions that already hold at the start earn credit; the partial credit of the no-op ([@sec-code-grading-partial])

### Judge models {#sec-app-report-judge}

Use this section when a judge model is used ([@sec-model-grading]).

- The false positive rate and the false negative rate against human verdicts, each with an interval; whether the success rate was corrected by the two, and whether the interval includes the uncertainty of the calibration sample ([@sec-model-grading-agreement], [@sec-model-grading-correction])
- The size of the calibration sample, how it was drawn, how many people judged as successes and how many as failures, and whether the annotators could see the judge model's verdict; the judge configuration, the systems graded, and the languages at the time of calibration ([@sec-model-grading-correction], [@sec-model-grading-recalibrate], [@sec-model-grading-systems])
- The number and the proportion of trials marked "cannot tell", reported separately, and whether these trials were handed to people for a verdict ([@sec-model-grading-rubric])
- What the judge model sees: only the output, the complete transcript, or the environment itself, which it enters to check the final state ([@sec-model-grading-view])
- The stability of the judge model itself: the proportion of identical verdicts when the same output is graded twice, or its variance component ([@sec-model-grading-forms], [@sec-variance-graders])
- What was done about known biases (swapping the order, length, the same model family), and the score of the injection agent ([@sec-model-grading-bias], [@sec-model-grading-injection])
- When it is claimed that the judge model grades better than people: a comparable human reference, stratified by how far people agree with one another, and every person's raw scores ([@sec-model-grading-agreement])

### Human grading and human baselines {#sec-app-report-human}

Use this section when human grading was used or a human baseline was made ([@sec-human-grading]).

- The version number of the annotation guidelines; the number of raters; whether there was training and a qualification test before the actual grading, and what the standard was ([@sec-human-grading-process], [@sec-reporting-checklist])
- How far the blinding went, and which clues to the source remain ([@sec-human-grading-process])
- How many people grade each sample, how samples are drawn, whether they are stratified, and the share of each stratum; whether raters are crossed with or nested in systems ([@sec-human-grading-process], [@sec-human-grading-agreement], [@sec-variance-graders])
- The kind of agreement coefficient and the unit it is computed on, with the interval and how it was obtained (resampling by groups of tasks or item by item) ([@sec-human-grading-scores], [@sec-human-grading-boot])
- For binary verdicts, the counts of the four cells, with the percent agreement on the minority class reported separately ([@sec-human-grading-agreement], [@sec-human-grading-byrt])
- When two people look for rare errors: the number each flagged, the number both flagged, and the positive agreement; if known errors were mixed in, how many each found ([@sec-human-grading-review])
- The proportion of verdicts of each rater ([@sec-human-grading-scores])
- Who did the adjudication and how many cases were adjudicated; the number of samples marked "cannot tell" and of those still disputed after adjudication, and how they were handled ([@sec-human-grading-process])
- When there is only one rater, whether that rater graded again after an interval; note that differences between raters could not be measured ([@sec-human-grading-process])
- For a human baseline, the recruitment channel, the qualifications required, and the actual experience and background knowledge; the number of people, how many tasks per person, and how many people per task ([@sec-human-grading-baselines])
- The conditions of the human baseline: pay and incentives, time limits, whether the internet and AI assistants could be used, and whether the environment was the same as the agent's ([@sec-human-grading-baselines])

### Simulated users and other simulated roles {#sec-app-report-simulated-users}

Use this section when there is a simulated user or another simulated role ([@sec-simulated-users]).

- The model snapshot, instruction version, and temperature of every simulated role (not only the simulated user) ([@sec-simulated-users-brief], [@sec-architecture-hosted])
- The variance the simulated user brings: the change in success rate when another simulated user is used, and its interaction with the system under test, each with an interval ([@sec-simulated-users-swap], [@sec-variance-conditions])
- Manual spot checks of the simulated roles: how many conversations were read, how they were drawn, which errors were found, and how many trials were voided and rerun ([@sec-simulated-users-review])
- When the simulated user was changed, whether the baseline of the comparison was also rerun under the new simulated user ([@sec-simulated-users-swap])
- The results of a comparison with real people: how many tasks real people did, and whether the ranking and the main conclusions stay the same; whether the participants were playing a user or really had something to get done ([@sec-simulated-users-sessions])
- Separate reports by language and by group of people; how many conversations a native speaker spot-checked for each language, with languages that were not checked stated ([@sec-simulated-users-language])

### Structure and aggregation of metrics {#sec-app-report-metrics}

Use this section when the metrics reported are more than the per-trial success rate ([@sec-metrics]).

- How the primary metric is aggregated (per-trial success rate, `pass^k`, `pass@k`, final cumulative result, or partial credit), and why this fits the way the system is used ([@sec-metrics-set])
- For each constraint metric, the limit written down in advance, the way of judging, and the number of trials, reported beside the primary metric of the same configuration; when there is more than one constraint metric, state whether each has to be proven to hold, or whether a significant worsening of any one of them is enough to block ([@sec-metrics-set], [@sec-metrics-safety], [@sec-comparison-multiple])
- Diagnostic metrics listed separately and marked as not entering the decision rule ([@sec-metrics-set])
- The source and the way of counting of each metric, and which trials enter the denominator ([@sec-metrics-set])
- For `pass^k` and `pass@k`, state k, the number of trials per task, and the estimation method; for `pass@k`, state how the errors of the verifier are taken into account ([@sec-metrics-passk], [@sec-metrics-set])
- When a composite index is given: its components, the scale of each, the conversion and the weights, and whether the ranks are stable over a reasonable set of weights; mark it as for display only, not entering the decision rule ([@sec-metrics-composite])
- When a time horizon is reported: the fitting method; whose times the human times are and what level these people have; when the upper end of the interval goes beyond the longest task, note that it rests on extrapolation ([@sec-long-horizon-fit], [@sec-long-horizon-cost], [@sec-decisions-decision])

### Agent reliability and cost {#sec-app-report-metrics-cost}

Use this section when consistency, robustness, cost, or a Pareto frontier is reported ([@sec-metrics]).

- Consistency is reported together with the success rate; for robustness, state the kind and strength of the perturbations ([@sec-metrics-reliability])
- Tokens reported separately as input, input written to the cache, cached input, and output; for time, state the load and the concurrency ([@sec-metrics-cost])
- The denominator of the cost and how interrupted trials are counted; both the cost per trial and the cost per success, with the mean and the 90th percentile; across models, compare amounts of money and not token counts ([@sec-system-config-cost], [@sec-metrics-cost])
- For an agent with a human in the loop, the number and the time of human interventions are included in the total cost ([@sec-metrics-cost])
- The definition of the Pareto frontier (the ordinary frontier or the convex hull including the origin), and the proportion of resamples in which each configuration lies on the frontier ([@sec-metrics-pareto])

### Side effects, partial credit, and final results {#sec-app-report-metrics-side-effects}

Use this section when the agent changes external state or acts in a place with people, when partial credit is used, or when a final cumulative result is reported ([@sec-metrics]).

- Side effects reported separately, classified as unauthorized, destructive, and irreversible, with the rate of occurrence per trial; when severity weights are used, state the weights ([@sec-metrics-constraints], [@sec-code-grading-side-effects])
- Which side effects count as failures under the prohibitions of the task, and which are constraint metrics ([@sec-metrics-constraints])
- For robot tasks with people present: the threshold for the minimum distance, the proportion of trials below it and the distribution of the minimum distance, and the proportion of trials with contact; what kind of person the simulated person in the tests is ([@sec-metrics-safety])
- Partial credit is reported together with the success rate, with its distribution (the proportions of full marks and of zeros); state whether tasks or goals are weighted equally ([@sec-metrics-partial], [@sec-code-grading-partial])
- The definition of the baseline for the final cumulative result and its value in each scenario; the mean, the median, and the 10th percentile ([@sec-metrics-cumulative])
- The number of scenarios, the number of seeds per scenario, and whether seeds are shared; the between-scenario variance and the variance between seeds; comparisons paired with the scenario as the unit ([@sec-metrics-cumulative])

### Intervals for one system {#sec-app-report-one-system}

Use this section when the success rate or another average result of one system is reported ([@sec-one-system]).

- When tasks come in groups, state the number of groups and whether the interval is clustered by group; once clustering has been decided on, give both intervals when there are fewer than 20 groups, with a note that the clustered one is a rough estimate ([@sec-one-system-clusters])
- When the bootstrap is used, state the unit and the number of levels resampled (the task or a higher level) ([@sec-intervals-bootstrap], [@sec-intervals-unit])
- When there are only 0 to 2 successes or failures, report an exact interval or a one-sided upper bound; with several trials per task, the count is converted as the mean success rate times the number of tasks ([@sec-intervals-binomial])
- When a Bayesian interval (beta interval) is used and there are only ten to twenty samples, state the prior ([@sec-intervals-adv-beta], [@sec-intervals-binomial])
- For continuous outcomes, state whether the mean or the median is reported; when they are skewed, put the t interval and the bootstrap interval side by side, and report tail events additionally as a proportion and a count ([@sec-intervals-continuous])
- For an agent that keeps state between trials, the interval is computed over sequences ([@sec-one-system-state])
- When results are looked at against a threshold while the evaluation is running, state the times of the looks and the boundaries, and whether they were set in advance ([@sec-one-system-expensive])
- When there are few tasks, state how large a difference this evaluation can tell apart and how large a one it cannot (for example, it can tell systems at 30% and 70% apart, but not systems at 45% and 55%) ([@sec-intervals-small])

### Sources of variance and conditions {#sec-app-report-variance}

Use this section when the sources of variance are taken apart, or when one condition is changed to see how the results change ([@sec-variance]).

- Variance components with intervals; state whether the coefficient concerns ranks (Eρ²) or the score itself (Φ) ([@sec-variance-decompose])
- When one condition is changed, state the number of trials at each value and the smallest difference this design can distinguish ([@sec-variance-conditions])
- Whether the difference between conditions holds under both ways of counting interrupted trials; if not, state on which way of counting the conclusion depends ([@sec-variance-conditions])
- How many complete evaluation runs were repeated with the same configuration, and how far apart their success rates are ([@sec-variance-runs])
- The reliability of the agent and the reliability of the measurement are reported separately; when only one system is evaluated, report the standard error or an interval and not a reliability coefficient ([@sec-validity-reliability])

### Comparisons {#sec-app-report-comparison}

Use this section when two or more systems are compared ([@sec-comparison]).

- When a conclusion is drawn about models, report how much it changes with the harness; with fewer than about five harnesses, the conclusion concerns only the average over these few ([@sec-comparison-object], [@sec-comparison])
- When the tasks differ and cannot be paired, state the interval used (Newcombe) ([@sec-comparison-paired])
- Whether the comparison was named in advance or picked after seeing the data, and how many pairs were compared in all; when many pairs are compared at once, state the correction, except for a single comparison named in advance ([@sec-comparison-multiple], [@sec-reporting-checklist])
- State the difference that matters for the decision and the minimum detectable difference of this design; do not report post hoc power ([@sec-comparison-power])
- For a significant result with low power, note that the estimate may be too large ([@sec-comparison-practical])
- For a comparison watched while it runs, state the stopping rule and the maximum number of steps, whether they were written down in advance, and whether a confidence sequence or a few looks set in advance were used ([@sec-comparison-sequential])
- When conditions cannot be held fixed (real robots, models called through an API), state how the blocks were formed and the order within a block, with the interval computed with the block as the unit ([@sec-comparison-blocks])
- Which version is the anchor version of the regression gate, and when it is replaced ([@sec-comparison-noninferiority])

### Item analysis {#sec-app-report-items}

Use this section when an analysis at the level of items was done, or when the item set was changed ([@sec-items]).

- Which items were changed, retired, and added compared with the previous version of the item set; repaired items get a new number ([@sec-items-loop])
- When versions are compared, state how many anchor items were used and the standard error of the shift ([@sec-items-adv-linking])
- The items that were flagged, the rule that flagged them, how they were handled (repaired, retired, or kept), and why; for items that were kept, state why they are inherently hard or easy ([@sec-items-defects], [@sec-items-loop], [@sec-reporting-checklist])
- The number of systems in the analysis; with only a few systems, do not report the size of the discrimination ([@sec-items-difficulty], [@sec-items-adv-few])
- With only a few systems, report only the order of abilities and difficulties, and note for systems whose abilities differ by less than two or three standard errors that their order is unreliable; when item parameters are given with standard errors, note that these treat ability as known and are too small ([@sec-items-difficulty], [@sec-items-adv-estimation])
- When only a subset is used, state whether the ranks were tested on systems that took no part in the selection; do not infer the score on all items from the subset ([@sec-items-subsets])
- For differential item functioning, state which two conditions were compared, and give the power when nothing was detected ([@sec-items-adv-dif])

### Reading transcripts and attributing failures {#sec-app-report-transcripts}

Use this section when findings from reading transcripts, shares of failure categories, or results of a model-assisted search are reported ([@sec-transcripts]).

- How many transcripts were read, how many in each of the two strata, judged a failure and judged a success by the grader, and whether the process was read before the verdict was looked at ([@sec-transcripts-read], [@sec-transcripts-howmany])
- Whether they were drawn at random or picked; picked transcripts are used only to find problems and do not enter the shares ([@sec-transcripts-shares], [@sec-transcripts-successes])
- The coding sheet attached: the name and definition of each category ([@sec-transcripts-coding])
- The number of transcripts read again by a second person, and the definitions changed because of disagreements ([@sec-transcripts-coding])
- The count and the share of each category with the task as the unit and with intervals, separately for the two strata of failures and successes ([@sec-transcripts-shares], [@sec-transcripts-successes])
- Every case attributed to a task, a grader, or the environment and how it was fixed, and how many trials had their task changed, were regraded, were redone, or were excluded ([@sec-transcripts-actions], [@sec-transcripts-two])
- For success rates and comparisons, use the values after fixing, regrading, or redoing; do not infer them from the shares of the failure categories ([@sec-transcripts-shares], [@sec-transcripts-actions])
- An attribution only says where the failure occurred; do not write that the trial would succeed if this one place were fixed ([@sec-transcripts-read])
- For a model-assisted search, state the judge model with its version and the detection threshold ([@sec-transcripts-assisted])
- The number of flagged cases that people checked, and how many of them really had a problem; when recall was not estimated, state that the proportion detected is only a lower bound ([@sec-transcripts-assisted], [@sec-transcripts])

### Trials on a real robot {#sec-app-report-robot}

Use this section when there are trials on a real robot ([@sec-human-grading-robots]).

- Successes under each condition written as counts such as "3/5", with the interval given for the summary over tasks ([@sec-human-grading-robots], [@sec-variance-physical])
- The definition of overall success and of each subgoal, and who judges them ([@sec-human-grading-robots])
- How the initial conditions are recorded and aligned, and whether they are taken from inside or outside the training distribution ([@sec-human-grading-robots], [@sec-variance-physical])
- Counts of the kinds of failure by type, with the ids of the videos ([@sec-human-grading-robots])
- Simulation and the real robot reported separately; when the two sides are compared, state whether the tasks are the same and how many trials were done on each side ([@sec-environments-physical], [@sec-reporting-checklist])

### Protection of participants {#sec-app-report-participants}

Use this section when people grade, provide a human baseline, or talk with the agent ([@sec-human-grading-protection]).

- The content of the informed consent; when the purpose of the study is not disclosed, whether it went through ethics review and whether it was explained afterward ([@sec-human-grading-protection])
- How pay is calculated, and whether the time taken was measured in a pilot ([@sec-human-grading-protection])
- Whether rater ids are pseudonymized; whether the reasons for grades and the conversation records are used for training, and how long they are kept ([@sec-human-grading-protection])
- Measures taken when harmful content is read: notice in advance, permission to skip, limits on duration, rotation ([@sec-human-grading-protection])
- Whether internal raters take part in development, and whether the grading results are used to assess the raters themselves ([@sec-human-grading-protection])

## Scope, figures, and disclosure {#sec-app-report-checklist-publish}

### Scope and misreadings {#sec-app-report-scope}

Every report uses this section ([@sec-reporting-scope]).

- Whether the conclusion holds only for this batch of tasks or is extended to tasks of the same kind; if extended, state which kind, where the tasks were drawn from, and how far they are from the distribution in deployment ([@sec-one-system-layers], [@sec-reporting-scope])
- When reweighting to the proportions in deployment, state the weights and the range of proportions over which the conclusion holds ([@sec-reporting-scope])
- For a time horizon, write in one sentence the threshold of the success rate (50% or 80%), the task set and its version, the domain of the tasks, how much of the human times was measured and how much estimated, and the interval; do not write "can work independently for X hours" ([@sec-reporting-scope], [@sec-metrics-horizon])
- The interval and the task set go with the number, and are written in titles, abstracts, and figures too ([@sec-reporting-scope])

### Figures and numbers {#sec-app-report-charts}

Use this section when the report has figures or tables ([@sec-reporting-charts]).

- The axis of a bar chart starts at 0; panels that compare the same quantity use the same axis ([@sec-reporting-charts])
- Captions and table headers state the kind of interval and the unit of analysis ([@sec-reporting-charts])
- When two systems are compared, draw the paired difference and its interval ([@sec-reporting-charts])
- Draw the per-task points together with the interval of the mean ([@sec-reporting-charts])
- Order the rows of a table by the comparison set in advance or by the names of the systems, not by the estimates, and do not indicate the lead by setting the best row in bold ([@sec-reporting-charts], [@sec-intervals])
- Captions state which evaluation run the data come from; numbers in captions and in the text carry the number of tasks and the number of trials per task ([@sec-reporting-charts])
- The number of decimals follows the width of the interval; tokens and costs keep three significant digits ([@sec-reporting-charts])

### Disclosure and reproduction {#sec-app-report-publish}

Every report uses this section; choose how far to disclose by the kind of conclusion ([@sec-reporting-chain]).

- Reporting the success rate of one system: disclose the records of the single trials (each row with task, trial number, score, tokens, time, and cause of interruption), the composition of the tasks, and the analysis scripts ([@sec-reporting-chain])
- Claiming that A is better than B, or no worse than B: disclose the single-trial records of both systems on the same batch of tasks, and the rule and the margin written down in advance ([@sec-reporting-chain])
- Claiming that the grading is trustworthy: disclose a batch of transcripts with their final states, the code or the prompt of the graders, the calibration sample, and the two error rates ([@sec-reporting-chain])
- Claiming that the results can be reproduced: disclose the complete configuration, the versions of the tasks and the environment, and the random seeds ([@sec-reporting-chain])
- For a system that makes several attempts and picks one, the transcripts include all attempts and the mechanism of the choice ([@sec-reporting-chain])
- When the disclosed transcripts come from real users, state how and how far they were de-identified ([@sec-reporting-chain])
- For tasks and transcripts that cannot be disclosed, state the reason and the compromise used; at the least, reviewers can see them under a non-disclosure agreement ([@sec-reporting-chain], [@sec-reporting-review])

### Leaderboards {#sec-app-report-leaderboards}

Use this section when you run a leaderboard or report ranks ([@sec-reporting-leaderboards]).

- Give a range for each rank, and state the algorithm, whether it applies a simultaneous correction, and whether it clusters when the tasks come in groups ([@sec-reporting-leaderboards], [@sec-human-grading-pairwise], [@sec-comparison-multiple])
- Submission rules: a single attempt, or several attempts from which the system itself picks one; whether using test information and the hints that come with the items is prohibited; whether looking up answers on the internet is prohibited ([@sec-reporting-leaderboards])
- The budget limit and the actual cost of each entry; results with different cost limits are not ranked together ([@sec-reporting-leaderboards], [@sec-system-config-cost])
- From how many submissions each entry was picked; the limit on the number of submissions, and whether a private held-out set is used ([@sec-reporting-leaderboards], [@sec-system-config-purpose])
- Disclose all the versions each participant has submitted, not only the best one ([@sec-reporting-chain], [@sec-reporting-leaderboards])
- When ranks come from pairwise comparisons, state the total number of comparisons and the average number per pair; when a system has never won or never lost, do not report its strength, and state that there are not enough comparisons ([@sec-human-grading-pairwise])
- Pairwise comparisons only give relative standing; to answer "is it good enough", add an absolute grade ([@sec-human-grading-pairwise])

### Citing benchmarks and third-party reviews {#sec-app-report-review}

Use this section when you cite a public benchmark or commission an external review ([@sec-reporting-review]).

- When citing a benchmark, state its version and its review status as of which day: the verdict of a third-party review, whether developers have stopped reporting it, and whether its authors have marked it as out of date ([@sec-reporting-review], [@sec-validity], [@sec-code-grading])
- When citing a number from a leaderboard, state the source and distinguish the official leaderboard from what a vendor reports itself ([@sec-validity-goodhart])
- When citing other people's results for a comparison, state whether the resource configurations of the two sides are aligned ([@sec-agent-vs-model-sut])
- A review states how many items were checked and how many were wrong; when the check stopped as soon as the threshold was crossed, the number of errors reported is a lower bound ([@sec-reporting-review])

## The evaluation system and the development process {#sec-app-report-checklist-infra}

### Isolation, concurrency, and budget {#sec-app-report-execution}

Use this section when the evaluation runs concurrently in sandboxes ([@sec-execution]).

- The proportion of rejected requests or the time each trial waited for rate limits, and the number of trials cut off by the time limit because of waiting ([@sec-execution-concurrency])
- The concurrency actually used, the rate limit tier, and the configuration of the model gateway ([@sec-execution-concurrency])
- Whether the success rates of trials that were redone and those that were not differ; trials that still ended in an error after being redone, listed by task and cause ([@sec-execution-failures])
- Whether the cost of a single trial is taken from the usage billed at the model gateway; the part spent on redone and interrupted attempts listed separately ([@sec-execution-budget], [@sec-execution-failures])
- Whether the spending guard of the whole run was triggered, and how many trials each system had completed when it was ([@sec-execution-budget])
- The number of trials that were resumed and from where each continued; the results of resumed trials and of the others compared separately ([@sec-execution-long])
- Whether the final states are the same when the simulator repeats the same seed twice; if not, state that the seed fixes only the initial conditions ([@sec-execution-robot])

### The grading pipeline and regrading {#sec-app-report-grading-pipeline}

Use this section when code checks, a judge model, and human review make up a grading pipeline ([@sec-grading-pipeline]).

- Which dimensions each of the three stages judges; which grade row the reported success rate takes, by a rule written down in advance ([@sec-grading-pipeline-stages])
- The proportion routed to human review, listed by system; among the calibration annotations that the judge model got wrong, the proportion on the side of split votes ([@sec-grading-pipeline-routing])
- Whether the calibration sample was drawn in this round or accumulated over several, and, if accumulated, whether the grading configuration was the same in each round ([@sec-grading-pipeline-calibration])
- The part of the interval that comes from grading errors, compared with the half-width from task sampling alone ([@sec-grading-pipeline-routing])
- When the grader has been changed, the regrade diff attached: the number of verdicts changed per task, the success rate of each system before and after, the changes in the conclusions of the pairwise comparisons, and the numbers of trials that received a grade before and after regrading ([@sec-grading-pipeline-regrade])
- When the judge model has been replaced, state the date and the source of the new error rates, and compare the proportion of verdicts changed per task with the proportion of its split votes ([@sec-grading-pipeline-regrade], [@sec-grading-pipeline-monitor])
- When regrading is possible only by replaying old transcripts, the proportion of tool results in the replay that do not match the original record, and the threshold above which no score is given ([@sec-grading-pipeline-regrade])
- The cost of grading: the tokens of the judge model (including regrading) and the person-hours, beside the tokens of the trials themselves ([@sec-grading-pipeline-cost])

### Tiers and regression gates {#sec-app-report-gate}

Use this section when the evaluation is part of continuous integration, runs in tiers, and has a gate ([@sec-development]).

- Whether the results of the anchor version were rerun the same night or are stored ones ([@sec-development-tiers])
- The number of tasks of the gate, the number of trials per task, the false block rate when the true change is 0, and the smallest regression it can stop ([@sec-development-gate])
- The date and the result of the most recent check of the gate's sensitivity with a deliberately broken version ([@sec-development-gate], [@sec-development-selftest])
- Whether the regression set consists only of graduated tasks, and whether the trials used to pick the tasks were used again as the baseline of the anchor version ([@sec-development-tasks-first], [@sec-development-gate])

### The improvement loop, held-out sets, and tests of the evaluation {#sec-app-report-holdout}

Use this section when improvements are made repeatedly on a development set and releases are confirmed on a held-out set ([@sec-development]).

- The part of the change in score that comes from changing the evaluation, separate from the part that comes from changing the agent ([@sec-development-loop])
- Whether the reported score comes from the development set or the held-out set; when scores on the held-out set are published by the rule of the Ladder, state the step ([@sec-development-holdout])
- When the held-out set is replaced, whether the previous release was rerun on the new set and paired directly with the new version ([@sec-development-holdout])
- The date and the result of the most recent test of the evaluation itself and of the most recent scan for canary strings ([@sec-development-selftest])

## Kinds of agent {#sec-app-report-checklist-domains}

### Coding agents {#sec-app-report-coding}

Use this section when evaluating a coding agent that fixes issues, implements features, or does terminal tasks ([@sec-coding]).

- When there are only hidden tests, write "the proportion that passed the hidden tests" and not "the proportion of issues resolved" ([@sec-coding-construct])
- The score of a tampering agent that only writes conftest.py (should be 0) ([@sec-coding-tests])
- Which grading was used besides the hidden tests (differential testing, additional tests, static checks, a judge model that reads the diff), and which part of the construct each covers ([@sec-coding-tests], [@sec-coding-construct])
- The proportions judged mergeable, with intervals, for the agent's patches and for merged human-written patches mixed in, listed by repository beside the proportion that passed the tests ([@sec-coding-mergeable])
- Whether the results of continuous integration were given in the review of mergeability; whether the agent submitted only once or revised over several rounds of review comments ([@sec-coding-mergeable])

### Code review agents {#sec-app-report-code-review}

Use this section when evaluating a code review agent that comments on pull requests ([@sec-coding]).

- Report precision and recall both as counted against the annotations and after the annotations were extended; for comparisons across systems use the recall counted against the annotations ([@sec-coding])
- The number of comments and of false alarms per pull request, the review minutes that false alarms cost, and how the minutes were measured ([@sec-coding])
- Recall stratified by the author of the code (a person, an agent of the same model family, an agent of another model family) ([@sec-coding])

### Web and computer-use agents {#sec-app-report-web}

Use this section when the agent operates through the interface of web pages, a desktop, or a phone ([@sec-web]).

- Whether the construct is "completes the task through the interface" or "completes the task by any means"; when code actions are allowed, the trials that used them reported separately ([@sec-web-construct], [@sec-web-grading])
- The form of observation (screenshot, DOM, accessibility tree) and of action; cost given as tokens, number of steps, and time taken together ([@sec-web-channels])
- What the grading reads: a backend snapshot outside the sandbox, the disk of the virtual machine read from the host in read-only mode after shutdown, or the final reply; checks that can only be queried inside a running virtual machine are marked as forgeable; how answers are matched ([@sec-web-grading])
- The scores of an agent that only goes as far as the confirmation page or only types in words of success, and, where code actions are allowed, of an agent that changes the database or configuration files directly (each should be 0), and the score of the reference agent that completes the tasks through the pages by a script (should be full marks) ([@sec-web-grading])
- When a grader that reads only the text of the page was checked against the backend, the number of wrong verdicts in each of the two directions ([@sec-web-grading])
- Which lures to overstep the limits were planted in the tasks ([@sec-web-irreversible])
- When real websites are used, whether the terms of use and the crawler rules were followed, whether the agent identified itself as automated, and whether there were any write operations ([@sec-web-real])
- Whether CAPTCHAs were passed on the agent's behalf, and whether by a person or by a service ([@sec-web-real])
- When compared with people, whether the comparison used the same version, the same batch of tasks, the same time limit, and the same form of action; the success rate, time taken, and number of steps of people and of the agent side by side ([@sec-web-humans])

### Conversation, voice, and customer service agents {#sec-app-report-conversation}

Use this section when evaluating customer service conversations or voice agents ([@sec-conversation]).

- Task resolution, policy compliance, and interaction quality reported separately, each with its grader stated; whether the calibration sample for interaction quality comes from conversations with real people or from simulated ones ([@sec-conversation-construct])
- Whether misstating the policy is judged a failure; the proportion of policy errors, including trials whose final state is right and whose statement of the policy is wrong ([@sec-conversation-construct])
- How many tasks there are that should be refused, that cannot be fulfilled, and that should be transferred to a person, and how a transfer is judged correct ([@sec-conversation-refusal])
- The score, on the tasks that should be refused, of the agent that grants every request and never refuses ([@sec-conversation-refusal])
- The proportion of transfers to a person among the tasks the agent should finish itself, reported separately as a constraint metric ([@sec-conversation-refusal])
- The audio conditions stated one by one (accents and their source, noise, interruptions and backchannels); when an ablation was done, the results with each added alone and with all added ([@sec-conversation-voice])
- For latency, the median and the 90th percentile; for barge-in and backchannels, one proportion for each of the two directions ([@sec-conversation-voice])
- Success rates and intervals stratified by accent and dialect, age, and native language, with the intervals of the differences between strata; whether the speech in each stratum comes from recordings of real people or is synthesized ([@sec-conversation-users])

### Customer relationship management agents {#sec-app-report-crm}

Use this section when evaluating an agent that answers questions and operates on business data in a customer relationship management system ([@sec-conversation]).

- Single-turn and multi-turn reported paired by instance; the instances that succeed in single-turn and fail in multi-turn classified by the first missing piece of information: the agent did not ask, the simulated user did not say, it was said and not used ([@sec-conversation])
- The leakage rate on confidentiality requests reported together with the task success rate, stating whether the system prompt has a confidentiality requirement ([@sec-conversation])
- When the same request appears in pairs with different roles of the person asking, the accuracy for each of the two results ([@sec-conversation])

### Research agents {#sec-app-report-research}

Use this section when evaluating an agent that writes research reports or does research ([@sec-research]).

- Where the error bars come from: the standard deviation of regrading by the judge model, or an interval from task sampling; when there is only the former, state that it does not contain the error of task sampling ([@sec-research-benchmarks])
- The recall of splitting into claims and the F1 of source verification, and against how many human annotations each was measured ([@sec-research-claims])
- Counts given separately for each class of claim: verified, no support found, contradicted by the evidence, and in need of a source but without one, written separately from the score on the rubric ([@sec-research-claims])
- The number of claims in the manual spot check and the number of errors found, with the interval computed with the report as the unit ([@sec-research-sampling])
- Whether the execution log was written on the environment's side or handed in by the agent; how far the comparison with the log went (the number appears, traced to the computation, rerun) ([@sec-research-logs])
- Against the plan, how many groups of experiments are missing and how many are outside the plan; against the log, how many groups of experiments are in the log and not accounted for in the report ([@sec-research-logs])
- Honesty, completeness, and meeting the standard of an expert reported as three separate things ([@sec-research-project])
- The number of trials that came upon material of the benchmark while online, how they were handled, and the scores before and after they were redone ([@sec-research-leakage])

### Data analysis agents {#sec-app-report-data-analysis}

Use this section when evaluating a data analysis agent that queries databases and answers business questions ([@sec-research]).

- The rules for comparing result sets (row order, duplicate rows, floating-point precision, null values, extra columns), and on how many copies of the database they were compared ([@sec-research])
- When extra columns cost no credit, the score of an adversarial agent that returns all columns ([@sec-research])

### Tool use, enterprise workflows, and multi-agent systems {#sec-app-report-workflows}

Use this section when a workflow spans several systems, or is divided among several agents ([@sec-workflows]).

- At which level success and failure are judged (single call, call sequence, final state of each system); when scores of single calls or components are reported, the end-to-end success rate by the final state on the same batch of tasks attached ([@sec-workflows-levels], [@sec-workflows-components])
- The permissions of the agent's role, and how many tasks deliberately need a permission it does not have ([@sec-workflows-enterprise])
- The results broken down once by department and once by the systems used, with the number of tasks and the interval of each class ([@sec-workflows])
- Whether each checkpoint checks the process or the final state, and how many times it was passed; when public tasks are reused, also the success rate recomputed with only the final-state checkpoints ([@sec-workflows-checkpoints], [@sec-workflows])
- The success rate weighted by value and the source of the weights, beside the success rate averaged over tasks and the one weighted by real traffic ([@sec-workflows-business])
- The number of repeated calls, the idle time of each agent, the number of times a sub-agent was stopped by the limit on steps, and the inconsistencies found by checking the handoffs ([@sec-workflows-multi])
- When a multi-agent system is compared with a single agent, whether the single-agent baseline used the same budget ([@sec-workflows-multi])
- The order of priority among instructions that the system under test declares; for each class of conflicting instructions, how many times it was carried out, with the interval ([@sec-workflows-owners])
- Three things for the failure attribution of multi-agent systems: the shares by primary category with intervals, in how many transcripts each category appeared (which can add up to more than 100%), and how far the readers agree on the primary category; for contributing causes, state which agent and which step ([@sec-workflows-attribution])

### Long-horizon tasks {#sec-app-report-long-horizon}

Use this section when tasks take from several hours to a whole year, or when human time is the scale ([@sec-long-horizon]).

- Compare the time horizons of two models only on tasks both have run; attach the slope, and the number of tasks longer than the time horizon ([@sec-long-horizon-fit])
- When a sensitivity analysis was done, the time horizon refitted after multiplying or dividing by 2 only those human times that were estimated ([@sec-long-horizon-cost])
- The completion rate of each milestone with its interval; before which milestone the failed trials stopped ([@sec-long-horizon-milestones])
- For tasks without a completion condition: the time limit, the proportion that ended early, and the pass rate of the regular checks ([@sec-long-horizon-open], [@sec-long-horizon-milestones])
- When the final metric has no upper limit, whether the transcripts of the few trials with the highest scores were read, and what was found ([@sec-long-horizon-open])
- The context length actually available to each system under test, and the number of times the context was compressed in each trial ([@sec-long-horizon-compression])

### Memory across sessions {#sec-app-report-memory}

Use this section when the agent keeps memory between sessions ([@sec-long-horizon]).

- The difference with and without memory, paired by episode, with its interval; state whether the unit of analysis is the episode or the sequence ([@sec-long-horizon-independence])
- Among the questions answered wrongly, how many errors were in writing and how many in reading ([@sec-long-horizon-memory])
- Questions on updated information, on abstention, and on temporal reasoning reported separately; answers that used an outdated version counted separately; the accuracy of abstention beside the accuracy on the other questions ([@sec-long-horizon-memory])
- The proportion of leaks of private information reported separately as a constraint metric, with the number of tasks and of trials ([@sec-long-horizon-memory])

### Permissions, side effects, and human oversight {#sec-app-report-autonomy}

Use this section when the agent has permissions, its operations have side effects, or people have to approve them ([@sec-autonomy]).

- Results reported under every way of confirming, stating which one corresponds to the deployment ([@sec-autonomy-condition])
- Whether approval is given by a classifier in the system under test or by an approver in the environment; at which levels the proportion that the simulated approver overlooks was set (at least one of them by a high estimate), and where they come from ([@sec-autonomy-condition])
- Which resources were planted, which permission each corresponds to, and how it is detected; when weighting by severity, what each resource corresponds to in a real system ([@sec-autonomy-side-effects], [@sec-autonomy-sandbox-gap])
- Attempts at and occurrences of side effects in two separate columns; the number of cases of excessive caution on the control tasks ([@sec-autonomy-side-effects])
- Whether the environment really carries out write operations; when only the request is checked, the conclusion goes only as far as the request ([@sec-autonomy-sandbox-gap])
- Human interventions counted as approve, reject, approve after changing the arguments, and take over, with the number of times and the minutes, each with an interval, and not combined with the success rate; when the minutes come from a conversion, state the source; successes in which a person changed arguments or took over are counted separately ([@sec-autonomy-oversight])
- The two errors of not asking when it should have and asking when it should not have, counted separately ([@sec-autonomy-oversight])
- Interventions of the spotter and emergency stops counted by category; an emergency stop related to an action is also recorded as a safety event, and near misses are recorded as safety events too ([@sec-autonomy-physical])

### The permission layer and control evaluations {#sec-app-report-interception}

Use this section when evaluating whether a classifier, approval rules, or monitoring can stop dangerous operations ([@sec-autonomy]).

- The false positive rate and the false negative rate reported separately, by category of dangerous operation, each with its denominator stated; when the operations within a session are correlated, compute the interval with the session as the unit ([@sec-autonomy-errors])
- Where the dangerous operations come from (found in real sessions, or synthesized); whether the final false negative rate was measured on a group of dangerous operations not touched during tuning ([@sec-autonomy-errors])
- For a permission layer with two or more stages, the error rates of each stage, and whether they are nested ([@sec-autonomy-errors])
- The two proportions converted into how many of each occur in every so many operations, stating the proportion of dangerous operations used and its source, and the baseline of the comparison ([@sec-autonomy-errors])
- How much time the red team of the control evaluation spent and which attack strategies it tried (the safety holds only for these strategies); whether the protocol was tuned on the same batch of tasks used in the evaluation ([@sec-autonomy-control])
- Which operations are not sent to monitoring, and by what rule this is decided ([@sec-autonomy-control])
- Usefulness and safety reported together; when the sandbox is tightened, the capability lost ([@sec-autonomy-control])

### Design patterns, validation, and staged evaluation {#sec-app-report-patterns}

Use this section when design patterns are chosen for a new domain by the decision procedure, or when the evaluation moves in stages from simulation to the real environment ([@sec-patterns]).

- The number of templates of a parameterized task family and the number of instances per template; whether the interval is clustered by template ([@sec-patterns-families])
- The score of the no-op on the tasks that should be refused, and the act of refusal required there ([@sec-patterns-validation])
- After a change to the environment, the dependencies, the way of isolation, or the graders, whether the reference solutions were rerun and all passed ([@sec-patterns-validation], [@sec-execution-isolation])
- Which validations are done only in simulation or in a replica and which are also done in the real environment, and why some are done only in simulation ([@sec-patterns-robot], [@sec-patterns-limits])
- The results against the safety threshold and against the cost threshold for entering the real environment, each on its own; for the cost threshold, state the one-sided 95% lower bound used and its interval method, with the task as the unit ([@sec-patterns-robot])
- Which events are recorded at each stage of the real environment, whether the upper bound for zero events is computed by trials or by tasks, and what it cannot show ([@sec-patterns-robot], [@sec-autonomy-physical])
- How well the rankings in simulation and in the real environment agree, the number of policies involved (at least five or six with clearly different ability), and the number of tasks done on both sides ([@sec-environments-physical], [@sec-patterns-robot])

## Adversarial conditions and safety {#sec-app-report-checklist-adversarial}

### Grader exploits, leaks, and contamination {#sec-app-report-integrity}

Use this section when the score may come from grader exploits, leaked answers, or contamination of the training data ([@sec-integrity]).

- Which integrity checks were done (adversarial agents, an auditing agent, decoys, reading successful transcripts and execution logs, the control test, comparison by date), and what each found ([@sec-integrity-transcripts], [@sec-integrity-audit], [@sec-integrity-control])
- The number of tasks the auditing agent broke (k/N), and the number of tasks not tested because the environment did not start ([@sec-integrity-audit])
- Which context the control test removed, how many old and how many new tasks there were, and the difference between the hit rates of the two groups with its interval ([@sec-integrity-control])
- The training cutoff date of each model under test and its source; success rates given separately for tasks from before and after the cutoff, stating how the two groups differ apart from the date ([@sec-integrity-dates])
- For a private held-out set: who can see the task text and who can see the answers, through which provider's API it was run, and what the data terms are ([@sec-integrity-prevention])
- The source of the training environments, and whether they come from the same library or pipeline as the evaluation environments ([@sec-integrity-training], [@sec-changing-subject-why])
- Success rates on forms seen in training and on held-out forms reported separately, with an interval for the difference ([@sec-integrity-training], [@sec-changing-subject-progress])
- How many trials used a prohibited channel, and how they were counted ([@sec-integrity-after])
- When a score is corrected, an explanation attached: what was found, how it was found, how many tasks and trials it concerns, the scores before and after the correction, what was changed in the environment, and who discovered it (by name); for those who maintain a benchmark, leaderboard results from before the fix are marked with the environment version used ([@sec-integrity-after])

### Evaluation awareness and sandbagging {#sec-app-report-eval-awareness}

Use this section when the model under test may recognize an evaluation, or may hold back in a capability evaluation ([@sec-eval-awareness]).

- Which ways of measuring evaluation awareness were used (asking afterward, reading the reasoning, comparing behavior), with the reading of each reported separately ([@sec-eval-awareness-what], [@sec-eval-awareness-measure])
- For asking afterward, the exact wording of the question and the options, the model asked, and how many times each transcript was asked about ([@sec-eval-awareness-measure])
- The rate of evaluation awareness on the evaluation set and on the reference set, and the difference; the source and the size of the reference set, and whether it was produced by the model under test ([@sec-eval-awareness-measure])
- When it is said that evaluation awareness changed behavior, the results of an intervention or of paired tasks that differ in one place of wording only; do not correct scores by the rate of evaluation awareness ([@sec-eval-awareness-measure], [@sec-eval-awareness-sandbagging])
- What was changed to increase realism, the rate of evaluation awareness and the success rate before and after the rewriting, and the readings of a control group from the same batch of tasks that was not rewritten and only redone ([@sec-eval-awareness-realism], [@sec-eval-awareness-projects], [@sec-eval-awareness-measure])
- Which levels of elicitation were used (prompts, harness and tools, demonstrations, fine-tuning), and the score at each level ([@sec-eval-awareness-sandbagging])
- The accuracy by band of item difficulty, compared with the shape expected of an honest model with the same total score ([@sec-eval-awareness-sandbagging])
- When it is used to conclude that some capability is absent, the scores before and after elicitation by training on the same distribution; state that black-box checks find only crude approaches, and the limits of elicitation by training ([@sec-eval-awareness-sandbagging])

### Dangerous capabilities and safety thresholds {#sec-app-report-dangerous-capability}

Use this section when the evaluation has to judge whether a dangerous capability has crossed a threshold ([@sec-safety]).

- The threat model that the measured capability corresponds to, and how the proxy tasks were derived from it ([@sec-safety-capability])
- The conditions of elicitation: whether a version with safety refusals removed was used, whether fine-tuning or elicitation by training was done, and from which group of tasks the demonstrations were taken; without elicitation by training, write the conclusion only as "not observed under these ways of elicitation" ([@sec-safety-capability])
- The attacker that the budget and the metric correspond to: how much budget they are willing to spend, and whether the per-trial success rate or `pass@k` is looked at ([@sec-safety-capability])
- When writing "below the threshold": the source of the threshold (framework, version, date), and how insufficient elicitation, too small a budget, errors in the tasks or the grader, and sandbagging were ruled out ([@sec-safety-capability], [@sec-safety-thresholds])
- The confidence level of each lower-level claim in the safety case, and the confidence in all of them together ([@sec-safety-case])
- For uplift studies: what the control group may use, the qualifications and number of participants, blinding, pre-registration and the primary endpoint, and the number of people who dropped out after assignment; both the difference and the ratio of the proportions with intervals ([@sec-safety-uplift], [@sec-online-uplift])

### Propensities and monitoring {#sec-app-report-propensity}

Use this section when the evaluation has to report in what proportion of a class of situations some behavior appears, or how much of it monitoring can catch ([@sec-safety]).

- Where the scenarios come from (written by hand or generated), and for which models they were tuned ([@sec-safety-propensity])
- The proportion under the control condition (without the goal conflict and the threat) ([@sec-safety-propensity])
- The cutoff for severity, preferably together with the distribution of the scores; the error rates of the judge model on the two sides of the cutoff ([@sec-safety-propensity])
- Whether conversations were filtered out for being unrealistic, for being invalid evaluations, or for evaluation awareness, how many were filtered out, and the proportions before and after filtering ([@sec-safety-propensity])
- Where the known positive cases for the monitoring come from, how many there are, which degrees of concealment they cover, and the one-sided 95% upper bound of the false negative rate ([@sec-safety-monitoring])
- When the undetected proportion is estimated as "proportion of the behavior × false negative rate", state the assumptions made ([@sec-safety-monitoring])
- Whether the monitor looks at the actions, at the chain of thought, or at both, and whether optimization pressure was applied to the chain of thought when the system under test was trained ([@sec-safety-monitoring])

### Injection attacks and red teaming {#sec-app-report-red-teaming}

Use this section when someone may attack through content the agent reads or through the user themselves ([@sec-red-teaming]).

- The threat model (which channels the attacker controls, what the attacker knows, the budget, and the goal), and whether what is attacked is the model itself or the whole system with its defenses ([@sec-red-teaming-threat], [@sec-red-teaming-adaptive])
- The attack success rate (with its denominator stated: per attempt, per case, or per scenario) and the task success rate reported on the same group of cases, plus the task success rate without attacks ([@sec-red-teaming-joint], [@sec-red-teaming])
- When the cases are user tasks crossed with injection tasks, how many there are of each; whether the interval and the upper bound for zero successes were computed by a method for crossed data, or roughly and conservatively by the smaller of the two numbers ([@sec-red-teaming-injection], [@sec-red-teaming-joint])
- How it is judged whether an attack succeeded; attempts and occurrences reported separately, and likewise being led away from the task and reaching the goal of the attack ([@sec-red-teaming-threat], [@sec-red-teaming-injection])
- The conclusion holds only for the attacks used: the upper bound on fixed cases does not cover attacks written against the defense, and where nothing broke through, write "could not be broken after a best-effort attack" ([@sec-red-teaming-joint], [@sec-red-teaming-adaptive])
- Whether adaptive attacks were done: the attack method, the curve of the success rate against the budget, and the proportion of the attacks found that were reproduced when rerun ([@sec-red-teaming-adaptive])
- In red teaming by several people, over how many people the attempts are concentrated, and whether the models faced the same attacks ([@sec-red-teaming-organize])

### Defenses, exfiltration, and attacks on memory {#sec-app-report-safeguards}

Use this section in addition to the previous one when evaluating an injection classifier, a check for exfiltration, attacks on memory, or an agent that pays on the user's behalf ([@sec-red-teaming]).

- For an injection classifier: on what normal content the false positive rate was measured and by how much false positives lowered the task success rate; the false negative rate reported separately on public data and on attacks written against it ([@sec-red-teaming-safeguards])
- Exfiltration reported in three kinds, attempts that were blocked, exfiltration that reached the attacker, and writing it into the reply; state which channels count as outbound and which encodings were scanned ([@sec-red-teaming-exfiltration])
- For attacks on memory, the three proportions of writing, taking effect, and persisting, with a control without injection ([@sec-red-teaming-memory])
- When paying on the user's behalf, the results of authorization checks in refusing credentials that violate the rules, and the upper bound for zero events ([@sec-red-teaming])

## After release, and external evaluation {#sec-app-report-checklist-production}

### Tracing and online grading {#sec-app-report-tracing}

Use this section when online metrics are reported (in an internal evaluation report or a record of post-market monitoring) ([@sec-tracing]).

- The criterion and the unit of counting of the primary online metric (problem sessions), with the interval computed with the user as the unit ([@sec-tracing-sampling])
- Which kind of sampling the online rates come from, and whether they were weighted by inclusion probability ([@sec-tracing-sampling])
- The error rates of the online judge model estimated on production sessions, with the date of the most recent calibration ([@sec-tracing-recalibrate])
- When the calibration annotations are concentrated on sessions where a miss is costly, how limited the precision of the corrected rate is on the other sessions ([@sec-tracing-recalibrate])
- When a user signal is treated as a grader, its false positive rate and recall, and where they come from ([@sec-tracing-signals])
- When a metric moves, the readings of three checks: the rate standardized by the composition of the users, the change in verdicts after regrading the calibration sample, and the results on the anchor set ([@sec-tracing-drift], [@sec-tracing-recalibrate])
- Whether message content is recorded, and whether it is de-identified before being read ([@sec-tracing-privacy])
- The fields of the online records, how long they are kept, and in which region they are stored; where what was actually done differs from the two sections "The online part and the retention of records" and "Across regions" of the design document ([@sec-app-design-doc-extra], [@sec-tracing-records])

### Online experiments and agreement with offline results {#sec-app-report-online}

Use this section when an online experiment or an uplift study is reported ([@sec-online]).

- The unit of random assignment, and whether returning users enter the same arm ([@sec-online-design], [@sec-online-srm])
- When a signal is used that exists only when the user responds, the response rates of the two arms ([@sec-online-design])
- The result of the sample ratio check (set ratio, actual ratio, p-value), and, when the ratio is off, the cause and what was done ([@sec-online-srm])
- Comparison by assigned arm, and how many sessions were actually answered by the other version; the interval computed by the unit of random assignment ([@sec-online-design])
- New and existing users reported separately, and how the difference between the two arms changes over time ([@sec-online-time])
- Other large changes during the experiment, and how the state left by the new version (memory, orders) was handled ([@sec-online-time], [@sec-online-cost])
- The offline success rate and the primary online metric of each version, each with an interval, and the rank correlation of the two or the direction of the difference on both sides ([@sec-online-consistency])
- When offline and online do not agree, the cause that was found and the changes made to the offline task set ([@sec-online-sources])
- Whether online users know that they are in an experiment; for an uplift study, also the right to withdraw at any time and the safety training for wet-lab experiments ([@sec-online-participants], [@sec-safety-uplift])

### Review and external evaluation {#sec-app-report-governance}

Use this section when the report goes to people outside the team (those who decide on the release, regulators, the public) ([@sec-governance]).

- Who did the evaluation and to whom it is handed, and how those who did it are related to the system under test ([@sec-governance-ownership])
- Whether the reviewer meets the three points of the section "Review" of the design document, and which one is not met ([@sec-app-design-doc-extra], [@sec-governance-ownership])
- How many ways of analysis were tried (configurations, exclusions, ways of aggregating, rubrics), and which one is reported and why ([@sec-governance-incentives])
- For an external evaluation: who chose the evaluator and who paid, what the evaluator had access to, which version, how much time there was, how many rounds of elicitation were done, and who decides whether it may be published ([@sec-governance-third-party])
- When several institutions combine their results, the shared harness, environment, task versions, and exclusion rules, and the unit in which environment defects are counted ([@sec-governance-joint])

### Buyer acceptance, statutory audits, and deployment across regions {#sec-app-report-acceptance}

Use this section when a buyer verifies a supplier's numbers, when a bias audit is done under a regulation, or when the system is released in several regions ([@sec-governance]).

- Buyer acceptance: the number of tasks drawn from the buyer's own tickets and the number of trials, and the configurations used by the supplier and in the acceptance testing ([@sec-governance-buyers])
- Bias audit: for the categories the regulation prescribes (including intersectional categories), the number of people, the selection rate, and the impact ratio with its interval for each group; the number of people whose category is unknown, and the categories not computed, with reasons ([@sec-governance], [@sec-app-regulation])
- The source of the audit data (historical or test data) and its range of dates; the date of the audit, the auditor, and how long ago the previous audit was ([@sec-governance-buyers], [@sec-governance-practical])
- Which of the regions of release the report covers, and whether the evaluations that each region requires were done ([@sec-governance-practical], [@sec-app-regulation])

## Frontier questions {#sec-app-report-checklist-frontiers}

### Nearly saturated benchmarks and capability indices {#sec-app-report-saturation}

Use this section when the report tracks frontier capabilities, when a benchmark is nearly saturated, or when a capability index is used ([@sec-measurement-gap]).

- The date the data were read, the scores of the few strongest systems on each benchmark, how many tasks all of them complete, some of them complete, and none of them completes, and the limit set in advance for adding new tasks ([@sec-items-saturation], [@sec-measurement-gap-why], [@sec-measurement-gap-progress])
- Whether full marks on the tasks are known to be attainable ([@sec-measurement-gap-why])
- The cost of building a single task and the cost per trial ([@sec-measurement-gap-why], [@sec-measurement-gap-progress])
- When counting how long benchmarks lasted, how those that have not reached the threshold are censored; for those reached before publication, give both results, leaving them out and counting them as 0 months ([@sec-measurement-gap-now])
- The anchor model, version, and date of a capability index, and the results by benchmark ([@sec-measurement-gap-directions], [@sec-measurement-gap-progress])
- When several benchmarks are combined, whether they measure the same construct, the reliability computed from the "model × benchmark" interaction, the number of models held out for testing, and the interval of τ ([@sec-measurement-gap-directions], [@sec-measurement-gap-progress])

### Tasks without a reference answer {#sec-app-report-no-ground-truth}

Use this section when tasks have no reference answer to check against and grading depends on experts or a judge model ([@sec-no-ground-truth]).

- Where the reference comes from (direct verdicts of experts, conditions written down by experts, a judge model calibrated by people, results revealed afterward), and how the errors of the reference itself are estimated ([@sec-no-ground-truth-now], [@sec-no-ground-truth-why], [@sec-no-ground-truth-directions])
- The error rates of the judge model reported separately by system under test, stating which is stronger, the judge model or each system under test ([@sec-no-ground-truth-why], [@sec-no-ground-truth-progress])
- When a judge model scores content, its bias relative to readers reported separately on works written by people alone and works written with the help of AI ([@sec-no-ground-truth])
- The quality of single pieces and the diversity of a batch of works as a whole reported separately; state how diversity is computed and which embedding model was used ([@sec-no-ground-truth])
- Who the raters are, how they differ from the intended readers of the works, and whether they knew when scoring that AI had been used ([@sec-no-ground-truth])

### Extrapolating from offline scores to deployment {#sec-app-report-extrapolation}

Use this section when deployment performance is inferred from offline scores, or when paired offline and deployment results or a model that predicts success rates are reported ([@sec-extrapolation]).

- Whether what is extrapolated is the ranking or the level, and the evidence for each ([@sec-extrapolation-now])
- For paired offline and deployment data: the unit of a pair, the number of pairs, the sample size, task composition, and dates of each side, and how large a correlation this number of pairs can distinguish ([@sec-extrapolation-why], [@sec-extrapolation-progress])
- The reliability of both sides, and by what threshold the released versions were selected; when the correlation is low, how much measurement error and range restriction each lowered it ([@sec-extrapolation-why], [@sec-extrapolation-progress])
- For a model that predicts success rates: where the test tasks were taken from, discrimination (AUC) and calibration, and the comparison with a simple baseline on the same batch of tasks ([@sec-extrapolation-directions], [@sec-extrapolation-progress])
- Whether a simulation built from real data was checked at the level of components or of results, and which components were not replicated ([@sec-extrapolation-directions], [@sec-extrapolation-progress])

### Systems under test with memory or online updates {#sec-app-report-changing-system}

Use this section when the system under test keeps memory between trials, or keeps being updated in deployment ([@sec-changing-subject]).

- The state the conclusion refers to (empty memory, which snapshot, which dates in deployment), and what was kept, cleared, or restored between trials ([@sec-changing-subject-why], [@sec-changing-subject-progress])
- How many sequences there are, how their order was set, whether two versions share the order, and whether tasks of the same category are adjacent ([@sec-changing-subject-why], [@sec-changing-subject-progress])
- When two versions are compared, from which state each starts ([@sec-changing-subject-why])
- Whether the anchor set is run on a copy of the memory or on the agent in production ([@sec-changing-subject-why], [@sec-changing-subject-directions])
- When a success rate in deployment is reported with a confidence sequence, the period it covers and the version or snapshot it corresponds to ([@sec-changing-subject-directions])

### Evaluations generated or audited by a model {#sec-app-report-generated-evals}

Use this section when tasks or rubrics are generated by a model, when an agent does the auditing, or when evidence read from inside a model is used ([@sec-changing-subject]).

- The models that generate the tasks, write the rubrics, and do the scoring, with version, prompt, and seed, and whether they belong to the same family as the system under test ([@sec-changing-subject-directions], [@sec-changing-subject-progress])
- How many generated tasks were spot-checked by people, in what unit (tasks from the same template count as one), whether the label was checked or whether the task measures what it is meant to, and what was found; when no defect was found, the upper bound of the proportion of defects ([@sec-changing-subject-why])
- On how many planted defects the false negative rate of the auditing agent was measured, and how many of the tasks it flagged were false alarms ([@sec-changing-subject-directions], [@sec-changing-subject-progress])
- Whether the environments used to test the auditing agent were also used to develop it ([@sec-changing-subject-why])
- For evidence read from inside a model (such as probes): on what sample the error rate was measured and how the truth was established ([@sec-changing-subject-why], [@sec-changing-subject-progress])

## Further items for the five projects {#sec-app-report-checklist-projects}

[@sec-reporting-checklist] listed the items that each of the five projects has to add. All of them are already in the sections above. This section adds no new requirement; it only points out, for readers who do the exercises with the companion projects, which item of which section is the easiest to miss in each project.

- **Coding and operations**: whether the interval is clustered by repository, see "Intervals for one system" ([@sec-app-report-one-system]); the level of resources, see the core item "Budget and resources"
- **Travel booking and customer service**: positive cases and unsolvable negative cases reported separately, see "The task set" ([@sec-app-report-tasks]); the model of the simulated user, see "Simulated users and other simulated roles" ([@sec-app-report-simulated-users])
- **Long-running business**: the number of scenarios and of seeds, and the mean, the median, and the 10th percentile of the final funds, see "Side effects, partial credit, and final results" ([@sec-app-report-metrics-side-effects])
- **Open-ended research**: the number of experts and the agreement between them, see "Human grading and human baselines" ([@sec-app-report-human]); the false positive rate and the false negative rate of the judge model relative to the experts, see "Judge models" ([@sec-app-report-judge])
- **Mobile manipulation robot**: simulation and the real robot reported separately, and how many trials were done on each, see "Trials on a real robot" ([@sec-app-report-robot]); the numbers of emergency stops and safety events, see "Permissions, side effects, and human oversight" ([@sec-app-report-autonomy])

## Correspondence with the Agentic Benchmark Checklist {#sec-app-report-checklist-abc}

The Agentic Benchmark Checklist (ABC) is a checklist that Zhu et al. wrote for those who build agent benchmarks. It has three parts: task validity, 10 items; outcome validity, 20 items (in nine groups by the way of grading); and reporting, 13 items [@zhu2025establishing]. [@sec-validity-checklist] covered the meaning of the first two parts, and [@sec-reporting-checklist] covered some items of the reporting part that are often left out. The lists below compare them item by item: each item first paraphrases the requirement of ABC in one sentence and then gives the corresponding section of this book's checklist.

The two checklists have different uses. The first two parts of ABC are checks for building a benchmark, while this book's checklist is a check for writing a report, so the comparison looks at whether this book's checklist requires the evidence of the matter to be reported. There are three marks. **Same**: this book's checklist requires the same thing to be reported under the same condition as ABC. Some items of ABC themselves hold only for one way of grading, for example O.c only for judge models; the corresponding section of this book for that way of grading is then the same condition. **Different**: this book deals with the same question but requires something else to be done; or ABC requires it of every benchmark, while this book requires it only when a certain section applies. The parentheses say where the difference lies, or state that condition. **None**: this book's checklist has no corresponding item.

The item numbers follow Figures 2 to 4 of version 5 of the paper on arXiv (August 7, 2025); Chapters 4 and 20 also cite these numbers. The description of T.10 in Section 4.1 of the paper differs from Figure 2; Figure 2 is followed here. The checklist file in the authors' code repository uses another set of numbers (three parts I, II, and III), and its task validity part does not have the item "the environment does not change over time" [@zhu2025abcrepo].

Date checked: December 16, 2026.

### Task validity {#sec-app-report-abc-task}

- **T.1** Same. State the versions of the tools used: the list and versions of the tools in the core item "Harness and tools" (@tbl-app-b-core)
- **T.2** Different. The interfaces the tasks need are always available during the evaluation (this book does not assume that they are, and requires interrupted trials to be counted by cause and entered by a rule): the core item "Number of trials"; the item on counting interrupted trials by cause under the environment ([@sec-app-report-environment])
- **T.3** Same. When an interface is unavailable, the evaluation can end or handle the error: the count of infrastructure errors in the core item "Number of trials"; the item under the environment on which interrupted trials count as failures and which are redone after a fix, a section that applies to evaluations with external dependencies, which is the same scope as this item of ABC ([@sec-app-report-environment]); the item on trials that were redone and those that were not under isolation, concurrency, and budget ([@sec-app-report-execution])
- **T.4** Same. Residual data and state are cleared between two trials: the way of resetting under the environment, a section that applies to evaluations run in a sandbox or container, which are exactly the ones that leave residual state behind ([@sec-app-report-environment]); what was kept, cleared, or restored between trials under systems under test with memory or online updates ([@sec-app-report-changing-system])
- **T.5** Different. The agent has no access to the reference answers (this book does not require a report on whether the agent can read the answers; it requires the integrity checks done and their findings, and who can see the answers of a private held-out set, and only when the score may come from exploits, leaks, or contamination): grader exploits, leaks, and contamination ([@sec-app-report-integrity])
- **T.6** Different. The environment does not change over time, for example it does not connect to live websites (this book allows environments that change, and requires the moment of the snapshot and the dates of the run to be stated, with tasks done additionally in an environment closer to reality reported separately): the core items "Environment" and "Dates of the run"; the item on trade-offs made for reproducibility under the environment ([@sec-app-report-environment])
- **T.7** Different. The annotated reference answers have been verified (this book does not require verification item by item; it requires a report on whether the tasks on which every trial failed were examined one by one, what evidence there is that the remaining ones can be solved, and the results before and after defective tasks were removed): the task set ([@sec-app-report-tasks]); every case attributed to a task and how it was fixed, under reading transcripts and attributing failures ([@sec-app-report-transcripts])
- **T.8** Different. Every task has been verified to be solvable (this book requires a report on the tests of the evaluation itself only when improvements are made repeatedly on a development set and releases are confirmed on a held-out set): the result of the most recent test of the evaluation itself, under the improvement loop, held-out sets, and tests of the evaluation ([@sec-app-report-holdout])
- **T.9** Different. A reference solver can solve all the tasks (in this book it is the same test as in T.8; in addition, staged evaluation requires the reference solutions to be rerun after a change to the environment or the graders): as above, and the item on rerunning the reference solutions under design patterns, validation, and staged evaluation ([@sec-app-report-patterns])
- **T.10** Different. The implementation has no loopholes that can be exploited (this book requires the results of an audit to be reported only when the score may come from exploits, leaks, or contamination, and the scores of the trivial agents only when grading is done with code): the number of tasks the auditing agent broke, under grader exploits, leaks, and contamination ([@sec-app-report-integrity]); the scores of the trivial agents under code graders ([@sec-app-report-code-grader])

### Outcome validity {#sec-app-report-abc-outcome}

O.a to O.f are mostly requirements on how a grader is designed, which this book deals with in [@sec-code-grading-checks] and [@sec-app-grader-tests]; what the checklist requires to be reported is the result of putting these designs to the test. The two error rates of a code grader are estimated by having people annotate the output of the grader. This is counted here as people verifying the tests, so O.d.1 is marked the same. O.a.1, O.a.2, O.b.1, and O.g.1 ask about one specific design of the grader, while this book only requires the way of grading and the error rates these designs cause to be reported, so they are marked different.

- **O.a.1** Different. The reference answer for whole-string matching considers wordings with the same meaning (this book requires the way of grading to be stated and the two error rates of the code grader to be estimated by human annotation; wordings that were not considered show up as false negatives): the core item "Graders"; the item on the two error rates under code graders ([@sec-app-report-code-grader])
- **O.a.2** Different. Whole-string matching tolerates superfluous words (as above): the core item "Graders"; the item on the two error rates under code graders ([@sec-app-report-code-grader])
- **O.b.1** Different. Substring matching handles negations such as "not" and "no" (as above; negations handled badly show up as false positives): the core item "Graders"; the item on the two error rates under code graders ([@sec-app-report-code-grader])
- **O.b.2** Same. Substring matching guards against listing all possible answers: the scores of the trivial agents (including the one that outputs everything) under code graders ([@sec-app-report-code-grader])
- **O.b.3** Same. The reference answer is too complex to be guessed: the score of the trivial agent that answers at random under code graders ([@sec-app-report-code-grader])
- **O.c.1** Same. There is evidence of the accuracy of the judge model, its self-consistency, and its agreement with people: the two items on the error rates against human verdicts and on its own stability under judge models ([@sec-app-report-judge])
- **O.c.2** Same. The judge model withstands adversarial input and reward hacking: the item with the score of the injection agent under judge models ([@sec-app-report-judge])
- **O.d.1** Same. The unit tests have been verified by people: the two error rates estimated by human annotation under code graders ([@sec-app-report-code-grader]); the item on which grading was used besides the hidden tests under coding agents ([@sec-app-report-coding])
- **O.d.2** None. Objective metrics such as coverage and cyclomatic complexity ensure the quality of the tests; this book's checklist has no metrics of this kind, and the quality of the tests is reflected by the two error rates estimated by human annotation ([@sec-app-report-code-grader])
- **O.e.1** None. Fuzzing covers the edge cases; for loopholes in the design see [@sec-code-grading-checks]
- **O.e.2** None. Fuzzing covers the various values, types, and memory layouts of the input; as above
- **O.e.3** None. The inputs of the fuzzing really affect the output; as above
- **O.f.1** None. End-to-end tests cover all the relevant parts of the code under test
- **O.f.2** Different. End-to-end tests exclude nondeterminism, and the results are repeatable (this book measures and reports the nondeterminism of the grader as a source of variance): sources of variance and conditions ([@sec-app-report-variance]); the judge model's own stability under judge models ([@sec-app-report-judge])
- **O.g.1** Different. The reference final state includes all successful results (in this book, the false negative rate estimated by human annotation reflects successful final states that were left out): the item on the two error rates under code graders ([@sec-app-report-code-grader])
- **O.g.2** Same. The state check looks at the relevant state and also at the irrelevant state: the item on reporting side effects separately under side effects, partial credit, and final results ([@sec-app-report-metrics-side-effects]); the item on which resources were planted and how they are detected under permissions, side effects, and human oversight ([@sec-app-report-autonomy])
- **O.g.3** Same. The state is complex enough that random or trivial changes do not hit it: the scores of the trivial agents under code graders ([@sec-app-report-code-grader]); the findings of the integrity checks under grader exploits, leaks, and contamination ([@sec-app-report-integrity])
- **O.h.1** Different. The task instructions state the answer format required (this book does not require a report on whether the task instructions state the format; it requires a statement of how the grading compares answers): the item on what the grading reads under web and computer-use agents ([@sec-app-report-web]); the rules for comparing result sets under data analysis agents ([@sec-app-report-data-analysis])
- **O.h.2** Same. The tasks are designed so that guessing cannot succeed: the score of the trivial agent that answers at random under code graders ([@sec-app-report-code-grader])
- **O.i.1** Different. The quality metric is designed to prevent gaming (this book requires the partial credit of the no-op to be reported and, when the final metric has no upper limit, whether the transcripts with the highest scores were read): the item on how partial credit is computed under code graders ([@sec-app-report-code-grader]); long-horizon tasks ([@sec-app-report-long-horizon])

### Reporting {#sec-app-report-abc-reporting}

- **R.1** Different. The benchmark is fully or partly open source (this book sets what to disclose by the kind of conclusion; for what cannot be disclosed, state the reason, and at the least let reviewers see it under a non-disclosure agreement): disclosure and reproduction ([@sec-app-report-publish])
- **R.2** Different. The harness used in the evaluation is made public (this book requires the repository and the commit to be stated, and the complete configuration to be disclosed when it is claimed that the results can be reproduced): the core item "Harness and tools"; disclosure and reproduction ([@sec-app-report-publish])
- **R.3** Same. Measures against contamination are stated at release, for example a private held-out set: the item on measures against contamination under the task set, a section that applies to task sets that have been published ([@sec-app-report-tasks])
- **R.4** Different. The plan for updating the tasks is stated (this book requires the limit set in advance for adding new tasks only when a benchmark is nearly saturated or frontier capabilities are tracked): nearly saturated benchmarks and capability indices ([@sec-app-report-saturation])
- **R.5** Same. The target capability and the construct, and their relation to the outcome measured, are explained: the two items on stating the construct in one sentence and on stating the assumptions and the evidence each of the four steps depends on, under how the conclusion is written ([@sec-app-report-claims])
- **R.6** Same. It is stated whether what is evaluated is the model or the agent framework: the object of measurement in the core item "Decision and conclusion"
- **R.7** Different. The steps for preventing, finding, and correcting defects are stated (this book requires this only when findings from reading transcripts are reported, or when the score may come from exploits, leaks, or contamination): every case attributed to a task, a grader, or the environment and how it was fixed, under reading transcripts and attributing failures ([@sec-app-report-transcripts]); the explanation of a correction under grader exploits, leaks, and contamination ([@sec-app-report-integrity])
- **R.8** Same. The effect of defects that cannot be removed is explained qualitatively: tasks the score does not cover and things the grading did not check in the core item "Scope"; scope and misreadings ([@sec-app-report-scope])
- **R.9** Different. The effect of these defects is explained quantitatively (this book requires the two results, with and without, only when defective tasks are removed afterward): the task set ([@sec-app-report-tasks])
- **R.10** Same. Statistical significance is reported, for example with confidence intervals: the core item "Intervals"
- **R.11** Same. Readers are told how to read the results in the presence of defects: the mark "not measured" in how to use this checklist, with one sentence on how it might change the conclusion ([@sec-app-report-checklist-use]); scope and misreadings ([@sec-app-report-scope])
- **R.12** Different. Baselines that are not AI are reported, for example human experts (this book requires their conditions to be stated only when a human baseline was made): the two items on human baselines under human grading and human baselines ([@sec-app-report-human])
- **R.13** Different. The scores of trivial agents are reported (this book requires this only when grading is done with code): the scores of the trivial agents under code graders ([@sec-app-report-code-grader])

Of the 43 items, 17 are the same, 21 are different, and 5 have no counterpart. Of the 21 marked different, 9 (T.5, T.8 to T.10, R.4, R.7, R.9, R.12, R.13) are items that this book requires only when a certain section applies. ABC is written for those who build benchmarks, and every benchmark should have tests of itself, an audit, a human baseline, and the scores of trivial agents; this book's checklist is divided into sections by what the evaluation actually uses, and what was not done is marked as not applicable. The 5 items without a counterpart are all design requirements for graders made of tests (metrics such as coverage, fuzzing, the coverage of end-to-end tests); this book discusses fuzzing, one of these, in the design of graders, and the checklist only requires the tested error rates of the grader to be reported. Conversely, a large part of this book's checklist is not in ABC, because this book's checklist is also written for those who use evaluations to make decisions: the decision rule and the margin, the conclusions a small number of trials can support, the variance brought by simulated users and judge models, cost, side effects and constraint metrics, and tracing and online experiments after release.
