---
status: done
synopsis: "A result is worth something only if its readers can check it and do not misread it. This chapter shows what to write for the development team, for the decision-maker, and for the public, what others need to repeat the work, how far a conclusion reaches, how to draw results and rankings honestly, and how outsiders review a benchmark."
---
# Reporting and Reproducibility {#sec-reporting}

::: {.case title="August to November 2026 · Reviews of benchmarks, and a graph that is misread"}
Benchmarks grade AI models, and a benchmark can be graded too. From August 10, 2026, the research organization Epoch AI has been publishing reviews of benchmarks made by others, one after another (Benchmark Reviews). Each review follows a public scoring form in three steps [@epoch2026reviews]:

1. Is a review possible at all? The reviewers have to be able to inspect the tasks and the grading logic. They also need the harness and the API settings used to evaluate each model: reasoning effort, token and time limits, available tools, system prompt. These may be open to the public, or shown only to the reviewers under a non-disclosure agreement. If they cannot be seen, the verdict is "Not enough information".
2. Are there defects that affect the score? One example is wrongly graded tasks that affect 20% or more of the total score. Another is a leaderboard that mixes results from different versions that are not comparable. If any one of these is over the line, the verdict is "Flawed".
3. The third step records quality items that do not affect the verdict, for example how many evaluation runs were made for each model.

As of December 13, 2026, Epoch had published 33 reviews covering 31 benchmarks (two versions each were reviewed of CritPt and FrontierCode). The verdict was Flawed in 15, Not enough information in 10, and passed (Verified) in 8 [@epoch2026reviews].

The verdict of the September 3 review of SWE-bench Verified was covered in [@sec-validity]. The review itself rests on work done before: the audits already published by OpenAI and Berkeley RDI, and a review of Epoch's own from 2025. The page states that this is an incomplete review, which stopped once the errors found exceeded the threshold [@epoch2026swe].

In the September 1 review of SWE-Bench Pro, the entry for reviewability is "partial". The review also records a deviation in the evaluation settings. The leaderboard ranks two kinds of results together. Some were run with a cost limit and at most 50 turns (shown in gray on the leaderboard). Others had no cost limit and at most 250 turns [@epoch2026sweb].

On November 20, MIT Technology Review reported on a different problem, a graph that is widely misread. It is METR's updated time horizon graph, and the headline called it the most misunderstood graph in AI. (A time horizon says how hard a task a model can manage, measured by how long people need for it.) The article says that this graph has spread widely and is also widely misread, because the metric it uses is complex. The update added longer and more open-ended tasks, and for most of these the human completion time is estimated, not measured. In the task of judging philosophical arguments, most of the arguments were graded by only one person [@mittr2026graph].
:::

The two events are two sides of one question: what does a result need, so that others can rely on it? Before reviewers can reach a verdict, they have to be able to see the tasks, the grading logic, and the settings used for each model. Of Epoch's 33 reviews, 10 did not get past even this step. Before readers can use a number, they have to read it correctly. A widely spread graph can be read to mean something it did not say, and the news report itself did not write out which reading is the wrong one.

Earlier chapters have all placed demands on the report. [@sec-agent-vs-model] asks for the full configuration of the system under test, and [@sec-validity] lists the reporting part of the benchmark checklist. The chapters on statistics, from [@sec-intervals] on, ask for intervals, for paired comparisons, and for a statement of how many comparisons were made. This chapter does not repeat these methods. It gathers them into a way of writing a report. Whom is it for, and which items does it contain? What has to be published so that others can check it, and how far does the conclusion reach? Then come the drawing of figures, the reading of leaderboards, and the question of who reviews a benchmark.

## One result, three kinds of reader {#sec-reporting-audiences}

The audience of the report is one of the nine design variables. [@sec-decisions] said that two things decide how detailed the report should be. Do the decision-makers read transcripts, and do they understand the way of grading? There are three common kinds of reader:

- The development team has to find out what to change next. It needs all the details, including the failed tasks, the excluded trials, and the problems of the graders themselves.
- Decision-makers have to make one decision by a rule set in advance. They need the rule, the conclusion, the interval, and the risks that were not measured. They do not read transcripts.
- The readers of a public report include users, customers, regulators, and other teams. They have to judge whether the number can be compared and whether it can be trusted. They need the configuration and the methods, while the tasks themselves often cannot be made public.

What follows goes through one example, the release decision of the travel project from [@sec-decisions-order]. The numbers come from the companion simulated data. (The Friday release review imagined at the opening of Part I used two hypothetical numbers, 68% and 64%; here they are replaced by the actual results in the companion data.) The version in production is called M2-H1, and the new one M2-H1+. Each trial of the new version is cheaper. The rule was written in advance: the new version replaces the old one if its success rate is lower by no more than 3 percentage points. There are 60 tasks with 5 trials per system per task, 600 trials in all.

**The team report.** Its core is a table of results (@tbl-c20-result), with a note beside it on how each number was computed.

The first note is about interrupted trials. Of the 600 trials, 18 were interrupted, and these are written down by system and cause (`compare.py` lists them). M2-H1 has 5 rate limits and 3 timeouts, M2-H1+ has 9 rate limits and 1 timeout. By the rule of [@sec-variance-infra], a rate limit is an infrastructure error. In a real evaluation it is repaired and the trial redone. The companion data cannot do that, so these trials can only be left out. Timeouts can be left out too, or counted as failures, so the success rate is computed once each way.

The second note is about defective tasks. [@sec-model-grading] found 3 of them: T43 and T60, whose reference answers are wrong, and T06, whose instruction can be read in two ways. They were found from the disagreements between the judge model and the programmatic verdict, which has nothing to do with which version is ahead. Even so, when tasks are removed after the fact, both computations have to be given, because the result can change. With all tasks, the 95% interval of the per-task difference is −0.6 to +15.2. Without the 3 tasks it is +0.8 to +16.7, and it no longer contains 0. So both are written down. The report adds that the decision rule looks at whether the lower end of the interval is above −3, which holds under both computations.

Task by task, the new version is better on 23 tasks, worse on 17, and the same on 20. The task that got worse the most, T60, is itself a defective task.

::: {.table #tbl-c20-result title="Table of results for the release decision of the travel project (simulated data, 60 tasks, 5 trials per task; the unit of the difference is percentage points; in square brackets is the 95% interval, by the Wilson method on the number of tasks for a success rate, and the interval of the per-task paired difference for a difference)"}
| Metric | M2-H1 | M2-H1+ | Difference |
|---|---|---|---|
| Success rate, interrupted trials left out | 43.7% [31.9, 56.3] | 51.0% [38.7, 63.2] | +7.3 [−0.6, +15.2] |
| Success rate, timeouts counted as failures | 43.6% | 51.0% | +7.4 [−0.5, +15.3] |
| Without the 3 defective tasks (57 tasks) | 43.5% | 52.3% | +8.8 [+0.8, +16.7] |
| The 54 tasks that can be completed | 45.6% | 53.3% | |
| The 6 unsolvable tasks, where the user should be told so | 26.7% | 30.0% | |
| Mean tokens per trial (interrupted trials left out) | 543,000 | 511,000 | −5.9% |
| Tokens per success (interrupted trials left out) | 1.228 million | 1.000 million | −18.6% |
| Proportion of duplicate charges (constraint metric) | Not measured | Not measured | |
:::

A few more things have to be written below the table:

- **Success rates by domain.** On one-way flights both versions reach only a little over 10%, and on combined bookings the old version is slightly higher. But each domain has only 10 tasks, and the Wilson 95% intervals are 40 to 53 percentage points wide. So these numbers serve only to find problems and do not each support a conclusion.
- **Unsolvable tasks.** The 6 unsolvable tasks have to be reported separately. As [@sec-tasks] explained, an error on a task that should be done (a positive case) and an error on one that should be declined (a negative case) have different costs.
- **The grader.** The percent agreement between the grades of the judge model and the programmatic verdict is about 90% for both versions. False positives and false negatives are both around 10% as well. So there is no sign that the grader favors either version.
- **Cost.** Tokens are in the data and money is not. To convert them into cost, the date of the price list has to be stated.
- **Power,** the chance of detecting a difference that is really there. With 60 tasks, an 80% chance takes a true difference of at least 11.1 percentage points.
- **The chance of passing the rule.** With 60 tasks, the observed difference has to be about +4.9 or more to pass. A new version with a true difference of 0 would fail to pass in about nine of ten evaluations. For a sufficient chance of passing, [@sec-decisions-order] computed that a margin of 3 points takes about 817 tasks. This version passed because the observed difference was large enough: the simulated new version really is better.
- **What was not measured.** The constraint metric set in @tbl-c05-doc-travel, the proportion of duplicate charges, was not recorded in this run. The two versions were compared with only one kind of simulated user.

**The decision-maker's version.** It has at most 300 words and only what the decision needs. Every number can be traced to its source in the team report:

> Conclusion (simulated data): by the rule set in advance, M2-H1+ can replace M2-H1. The rule is that the success rate of the new version is lower than that of the old one by no more than 3 percentage points. On 60 tasks with 5 trials per task, the new version reached 51.0% and the old one 43.7%. The difference is +7.3 percentage points, with a 95% interval of −0.6 to +15.2. The lower end is above −3, so the rule is met. The conclusion does not change under either way of counting timeouts, nor when 3 defective tasks are removed. It cannot be said that the new version is better, because the interval contains 0. (Without the 3 defective tasks it does not contain 0, but the rule looks at all tasks.) Tokens per trial are about 6% lower. Not measured: duplicate charges, which this run did not record; real customers, since a simulated user was used. On the 6 unsolvable tasks, where the user should be told so, both versions succeeded only about 30% of the time. For the results by domain, see the team report. Recommendation: measure duplicate charges before the release.

**The public statement.** Less can be said in public than in the decision-maker's version, but more about the methods has to go with it. What can be said is this. On 60 simulated booking and after-sales tasks, the success rate of the new version does not fall below that of the old one by more than the margin set in advance. The interval, the number of tasks, and the number of trials go with it.

Two things must not be said. One is "the success rate improved by 7.3 percentage points". At the level used for the decision, it has not been shown that the new version is better than the old one. The other is "success rate 51%" alone, without the number of tasks and the interval.

The methods section describes the composition of the tasks: six kinds of request with 10 tasks each, 6 of the 60 unsolvable. It also names the model of the simulated user and the configuration of the systems under test. The tasks themselves are not published, because they are the held-out set used for decisions. Once public, they would enter later training data, and the next evaluation would no longer be clean ([@sec-validity]).

@tbl-c20-audiences puts the three reports side by side. The three must not contradict one another: every number in a shorter version is a number in a longer one. What the shorter version leaves out is detail, not evidence to the contrary.

::: {.table #tbl-c20-audiences title="Three reports on the same evaluation"}
| Reader | What goes in | What is left out, or only pointed to |
|---|---|---|
| Development team | The table of results; both computations for interrupted trials and for defective tasks; results by task and by domain; the two error rates of the grader; power; items not measured; the full configuration of the systems under test and the environment; where the transcripts are | Nothing is left out |
| Decision-maker | The rule, the conclusion, the interval; whether the conclusion stays the same under both computations; conclusions that cannot be drawn; the change in cost; risks not measured, and recommendations | Numbers by domain, details of the grader, results by task, transcripts |
| Public | The conclusion with its interval, the number of tasks and of trials; the composition of the tasks, the configuration, and the methods; known limitations | The text of the tasks and the reference answers; the internal decision rule and cost |
:::

## The report checklist {#sec-reporting-checklist}

Whoever the report is for, there is a set of items that every report needs. If any one of them is missing, the reader cannot judge whether the number can be compared with other numbers. @tbl-c20-core lists this set, one item to a row, and notes which chapter explained why it is needed.

::: {.table #tbl-c20-core title="Items every report needs"}
| Item | What to write | See |
|---|---|---|
| Decision and conclusion | The decision to be supported, the rule written in advance, and the one conclusion to be drawn | [@sec-decisions] |
| Model | Provider, full version number, reasoning effort, temperature, output limit | [@sec-agent-vs-model] |
| Harness and tools | Repository and commit, version of the system prompt, context management, rules for retrying and stopping, list of tools and permissions | [@sec-system-config] |
| Budget and resources | Limits on tokens, steps, time, and cost; CPU and memory | [@sec-system-config], [@sec-environments] |
| Tasks | Name and version of the task set, number of tasks, composition, known defects and excluded tasks | [@sec-tasks] |
| Environment | Image version, date of the data snapshot, model of the simulated user, random seeds | [@sec-environments], [@sec-simulated-users] |
| Number of trials | Number of trials per task; interrupted trials and the two ways of counting them | [@sec-one-system], [@sec-variance] |
| Graders | Way of grading and version; version and prompt of the judge model; false positive rate and false negative rate against human verdicts | [@sec-code-grading], [@sec-model-grading] |
| Dates of the run | Start and end dates of the evaluation run, API version | [@sec-variance-drift] |
| Intervals | Kind of interval and unit of analysis; for a comparison, the interval of the paired difference | [@sec-intervals], [@sec-comparison] |
| Scope | For which task distribution and which conditions the conclusion holds, and what it does not apply to | This chapter |
:::

Beyond this set, items are added according to what the evaluation uses:

- With a judge model, add the size of the calibration sample to the two error rates of the core item ([@sec-model-grading]).
- With human grading, add the number of raters and their agreement ([@sec-human-grading]).
- With a simulated user, add how much of the variation in the results it causes, that is, its variance ([@sec-simulated-users], [@sec-variance]).
- When two systems are compared, state whether the comparison was fixed in advance or picked afterward. State also the margin of non-inferiority, the largest loss at which the new system still counts as no worse ([@sec-comparison]).
- With constraint metrics, state the limit and the way of judging for each ([@sec-metrics]).
- For a time horizon, follow the wording given in a later section of this chapter.
- If the items were analyzed one by one, state which were flagged and how they were handled ([@sec-items]).

When an item on the checklist was not measured this time, it must not be left empty, and its row must not be deleted. Write "not measured", and add one sentence on how it might change the conclusion. In the travel project the proportion of duplicate charges, a constraint metric, was not recorded, so the report says "not measured". It explains that the conclusion holds only for the success rate: whether customers will be charged too much after the replacement is something about which this evaluation says nothing. Readers will take an empty row to mean that the item does not matter, or that the result was normal. Only when "not measured" is written out does the decision-maker know what is still missing. The last row of @tbl-c20-result is written this way.

A published checklist for benchmarks, the Agentic Benchmark Checklist (ABC), has a third part about reporting, with 13 items [@zhu2025establishing]. The core items above cover those on stating the construct and the object of measurement (R.5, R.6) and on statistical significance (R.10). Two other groups are often left out:

- **Defects.** State how defects are prevented, found, and corrected (R.7). Explain qualitatively and quantitatively how the defects that cannot be removed affect the results (R.8, R.9). Tell the reader how to read the results in the presence of defects (R.11). Computing once more without the 3 defective tasks, as above, is what R.9 asks for.
- **References to compare with.** Give baselines that are not AI, such as human experts (R.12). Give trivial agents too (R.13), for example one that does nothing. [@sec-code-grading] mentioned that of the ten benchmarks audited, only GAIA reported a trivial agent.

The full checklist, merged and without duplicates, and its correspondence with the items of ABC are in [@sec-app-report-checklist].

Each of the five projects has items it must add:

- **Coding.** The tasks come in groups from 12 repositories, and tasks of one repository resemble each other. The report has to state whether the intervals allow for this, that is, whether they are clustered by repository. It also states the resource configuration.
- **Travel.** Report positive cases and the unsolvable negative cases separately, and state the model of the simulated user.
- **Long-running business.** The result is the final funds. State the number of scenarios and of random seeds, and give the distribution, not only the mean.
- **Open-ended research.** State the number of experts, the agreement between them, and the bias of the judge model relative to the experts.
- **Robot.** Report results in simulation and on the real robot separately. State the number of real-robot trials and the number of safety stops.

## The chain of transcripts, logs, and reproduction {#sec-reporting-chain}

A number in a report is the end of a chain. The configuration of the system under test and the versions of the tasks and the environment are run and give transcripts and final states. Graders turn these into one record per trial. Analysis scripts turn the records into the tables of the report. To check a conclusion, a third party does not have to start all over again; the work can be redone from any link of the chain (@fig-c20-chain).

```{figure}
//| figure: c20-chain
//| label: fig-c20-chain
//| fig-cap: "The chain from an evaluation run to a report. Each group is a step that a third party can redo: rerunning takes the configuration, the versions of the tasks and the environment, and a model that can still be called; regrading takes the transcripts, the final states, and the graders, and no new trials; recomputing takes only the records of the single trials and the analysis scripts."
```

**Recomputing** is the cheapest. With only the records of the single trials and the analysis scripts, any reader can recompute the tables, the intervals, and the exclusion rules. One row is one trial, with the task, the trial number, the score, the tokens, the time, and the reason for interruption. The companion data of this book have this format (`data/README.md`), and the scripts that go with them are in `code/stats/`. If only the aggregated success rates are published, readers cannot even recompute the intervals, let alone the paired differences.

**Regrading** takes the transcripts, the final states, and the graders, but no new trials. The submission rules of SWE-bench are a concrete example. Each submission keeps three things in a public repository of the submitter's own: its predicted patches, the test output of every task, and the reasoning traces. Anyone can then use one command to judge every task again from the recorded test output, without containers and without running anything again. For a system that makes several attempts and then picks one, the transcripts have to include all attempts and the mechanism of picking [@swebench2026checklist].

When a judge model did the grading, regrading also requires that this judge model can still be called. It is safer to store the judge model's raw output for every transcript as well. Then others can still check whether it judged correctly, even after the model is retired.

**Rerunning** takes the full configuration, the versions, and the random seeds, and the model under test also has to be still callable. This last condition is the hardest to maintain for long. Once the model is retired or changed, the same configuration can never be run again. So the evidence that can last is the second half of the chain, and the transcripts and the trial records have to be archived together with the report.

It must also be possible to walk the chain back from the report. Every number in the report should be traceable to the command that computed it and the version of the data. Take @tbl-c20-result:

- The +7.3 [−0.6, +15.2] in the first row comes from running `compare.py --margin 0.03` on the trial records of the travel project.
- The +8.8 [+0.8, +16.7] in the third row is without the defective tasks. It comes from the same command, with the tasks to be removed named at the end: `python3 code/stats/compare.py data/travel --margin 0.03 --exclude T43,T60,T06 --lang en`. The exclusion rule is written in the command and not in a copy of the data with rows deleted, so a reader sees from the command alone what was removed.
- The two rows on tokens come from `budget.py`, which also leaves out interrupted trials.

State the version of the record file, preferably with its hash, a short fingerprint that changes when the file does. Every row of the records carries a trial number, which points to the transcript and the final state of that trial. A reader who doubts a number can then follow the trial numbers to the trials that produced it. They can read those transcripts themselves, without having to believe what the author of the report says about them. The simplest way to do all this is to append a table to the report with one row per number. The row gives the command, the version of the data, and the exclusion rule used.

What to publish depends on which kind of conclusion the report wants readers to be able to confirm (@tbl-c20-publish).

::: {.table #tbl-c20-publish title="The least that has to be published for each kind of conclusion"}
| Conclusion | At least to be published |
|---|---|
| What the success rate of a system is | The records of the single trials, the composition of the tasks, the analysis scripts |
| A is better than B, or not worse than B | The trial-by-trial records of both systems on the same tasks; the rule and the margin written in advance |
| The grading can be trusted | A batch of transcripts and final states, the code or the prompt of the graders, the calibration sample and the two error rates |
| The result can be reproduced | The full configuration, the versions of the tasks and the environment, the random seeds |
| A rank on a leaderboard | All versions each participant has ever submitted, not only the best one |
:::

Publishing has costs, and it also has conflicts. The cost is storage and tidying up: HAL published all agent logs, with model calls amounting to 2.5 billion tokens [@kapoor2026holistic].

The conflicts are of two kinds. One is privacy. Some tasks are rewritten from production requests, and some conversations are with real users. Their transcripts contain names, orders, and payment information, and have to be anonymized first. The other is contamination: once the tasks and the reference answers are public, they enter later training data. The case of [@sec-validity] is an example, and Epoch's review states that the tasks and solutions of SWE-bench Verified are already 100% public [@epoch2026swe].

Several compromises can be combined:

- Show the tasks only to reviewers. Epoch's scoring form accepts private inspection under a non-disclosure agreement [@epoch2026reviews].
- Keep a private held-out set, which is R.3 of ABC.
- Publish the transcripts and not the reference answers.
- Publish only after the tasks have been retired.

In every case the report has to state the version of the task set, preferably with the hash of the task files. Only then can readers confirm that what others checked is the same set of tasks.

## Whom a conclusion holds for: scope and common misreadings {#sec-reporting-scope}

A score holds only for the task distribution (the mix of tasks) and the conditions that produced it. [@sec-one-system-layers] distinguished a conclusion about this set of tasks from one about tasks of the same kind. The report has to go one step further. It has to state which kind "the same kind" is, and how far the mix in deployment is from it.

Take the travel project again. Of the 60 tasks, 20 are after-sales (refunds and rebookings) and 40 are bookings, so after-sales makes up one third. Suppose that after the release more than half of the requests are after-sales. Does the conclusion still hold? This can be computed directly, by giving the two groups the weights they have in deployment (simulated data).

On the 20 after-sales tasks alone, the new version minus the old one is +9.3 percentage points, with a 95% interval of −8.9 to +27.4. On the 40 booking tasks alone it is +6.4, with an interval of −2.0 to +14.7. When the share of after-sales is w, the weighted difference is w times the after-sales difference plus 1 − w times the booking difference. Its variance, which sets the width of the interval, is w² times the variance of the after-sales difference plus (1 − w)² times that of the booking difference.

@fig-c20-scope shows the result. The variances of the two groups are estimated separately. The interval uses a t quantile, the multiplier for small samples, which depends on a number called the degrees of freedom. Here the Welch–Satterthwaite formula gives that number from the variances and the numbers of tasks of the two groups.

```{figure}
//| figure: c20-scope
//| label: fig-c20-scope
//| fig-cap: "Which mix of requests the conclusion holds for (companion simulated data, travel project, main design, simulated user U1, interrupted trials left out). The horizontal axis is the share of after-sales requests (refunds and rebookings) in deployment. The curve is M2-H1+ minus M2-H1, with the 20 after-sales tasks and the 40 booking tasks weighted by this share. The shading is the 95% interval (the variances of the two groups estimated separately, Welch–Satterthwaite degrees of freedom), and the dashed line is the margin of the decision rule, −3. The dotted line is the share in the evaluation itself, one third. Every share from 0 to 100% is checked in steps of 0.1 percentage point, and the circle marks the share at which the lower end of the interval first falls below −3. Drag the slider to change the share of after-sales."
```

As the share of after-sales goes from 0 to 1, the weighted difference stays between +6.4 and +9.3. What changes is the interval. There are only 20 after-sales tasks, so the larger their weight, the wider the interval. At one third, the share in the evaluation itself, the interval is −0.7 to +15.3. This is slightly different from the −0.6 to +15.2 in the first row of @tbl-c20-result. That row computes one variance from the paired differences of all 60 tasks. Here the variances of the two groups are estimated separately, and the degrees of freedom differ too.

The lower end falls below −3 when the share of after-sales exceeds 58.7%. This number depends on how the degrees of freedom are computed. With the normal approximation it is 63.9%, with the total number of tasks minus 2 it is 61.8%, and with the number of after-sales tasks minus 1 it is 57.5%. The differences are small, but the report has to state which one was used, or readers cannot recompute the same number.

So the report states the scope like this. The conclusion holds for a mix of requests with about one third after-sales. Once after-sales reaches about 60% (59%) or more, these 20 after-sales tasks are not enough to support it, and tasks have to be added. This does not mean that the new version is worse on after-sales.

The other half of the scope is the conditions. Only one kind of simulated user was used this time, so the conclusion does not automatically extend to real customers. If the model API changes after the date of the run, the conclusion has to be confirmed again ([@sec-variance-drift]).

Two misreadings are common, and the report has to rule them out in advance.

**Taking a benchmark score for performance in deployment.** In the case of [@sec-validity], the maintainers' judgments show that passing the tests does not mean that a patch can be merged. METR has a further worry, about evaluations like its own that run in containers and are easy to run. In its report of November 2026 it writes that it is increasingly worried that they overestimate ability in the real world. The reason is that similar reinforcement learning environments are more and more common in training [@metr2026ai].

So the report has to write out what the score does not cover. Which types of task are not in the task set? What did the grading check, and what did it not? Where does the configuration of the system under test differ from the one in deployment?

**Taking a time horizon for the length of time an agent can work on its own.** [@sec-metrics-horizon] has already listed several misreadings of the time horizon. It is a scale of task difficulty, not a length of working time. The number at 50% is not the length of task that can be handed over without supervision. It depends on the domain, and its interval is wide. When a report uses a time horizon, these readings have to stand in the same sentence, not in a footnote. The sentence needs five things:

- the threshold of the success rate (50% or 80%);
- the task set and its version;
- how the human times were obtained, measured or estimated, and what share each makes up (in METR's report of November 2026, only 9% of the human times come directly from human baselines [@metr2026ai]);
- the interval;
- the domain of the tasks.

Write "on the software tasks of a given task set, the 50% time horizon is about X hours (95% interval a to b), with the human times of most tasks estimated". Do not write "can work on its own for X hours".

There is another reason to write the interval together with the number: it gets lost when others pass the number on. The news report says that in the original graph the length of the tasks frontier models can complete doubles every four months. It gives only this one number [@mittr2026graph].

METR's own November report gives an interval with the number and states the task set. On the updated and merged set of TH1.1 and TH2 tasks, the doubling time is about 3.61 months, with a 95% interval of 2.08 to 4.94 months. The upper end is more than twice the lower. Earlier, with TH1.1 alone, the doubling time was 105 days [@metr2026ai].

Those who pass a result on usually take only one number. The report can make sure that this number is incomplete without its interval and its task set. One way is to write the interval in the title, in the abstract, and on the figure.

## How to draw results {#sec-reporting-charts}

Many readers look only at the figures, and the same result drawn in different ways leads them to different conclusions. @fig-c20-charts draws the same simulated data of the coding project's 7 systems six times. Imagine that the team has to choose one of two candidate configurations, M1-H1 and M2-H2, for release. It fixed before the run that this pair would be compared. All six drawings answer the same question: is M1-H1 better than M2-H2?

```{figure}
//| figure: c20-charts
//| label: fig-c20-charts
//| fig-cap: "Six ways to draw the same result (companion simulated data, coding project, 7 systems under test, 60 tasks, standard resource configuration, interrupted trials left out). The release decision fixed before the run that M1-H1 and M2-H2 would be compared, and the reader wants to know whether M1-H1 is better than M2-H2. Each of the first five misleads in one place; the text below the figure says which conclusion it leads to and what the numbers actually support. The honest version gives each system's estimate and Wilson 95% interval. It lists the two systems to be compared first and the others by name, and writes no ranks. Below them it draws the per-task difference of the two and the 95% interval of the paired difference. Switch between the ways of drawing."
```

Each of the five misleading drawings breaks one rule:

- **Start the axis at 0 when the length of a bar stands for a value.** The truncated axis makes the bar of M1-H1 more than seven times as long as that of M3-H1, while the success rate is less than twice as high.
- **Give every estimate its interval,** and state in the caption the kind of interval and the unit of analysis. Without intervals, even a difference of 0.1 percentage point is read as an order.
- **To compare two systems, draw their paired difference and its interval,** not the two separate intervals. [@sec-intervals-ci] explained that when the separate intervals overlap, the interval of the difference may still exclude 0. This is the case here.
- **Give rank ranges,** and do not write the ranking as whole numbers from 1 to 7. The next section covers how to compute them.
- **Draw the dots of the single tasks together with the interval of the average.** The dots show the distribution, which is good. But what they show is the spread of task difficulty, not the uncertainty of the average success rate. Without the interval, readers take the spread to mean that the systems cannot be told apart.

At the bottom of the honest version stands the paired difference. M1-H1 minus M2-H2 is +9.9 percentage points, with a 95% interval of 2.2 to 17.6 and p = 0.013. (If the two were in fact equally good, a difference at least this large would turn up in only 1.3% of such evaluations.) This interval can be used directly because the pair was fixed before the run.

Suppose instead that the pair had been picked after seeing the results of all 21 pairs, for example because the two stand at the top. The picking itself would then have used up data, and the correction would have to be for 21 pairs ([@sec-comparison-multiple]). The next section shows that after this correction the difference of this pair is no longer significant. So the caption and the text have to state when the pair to be compared was fixed. From a figure that marks only two systems, the reader cannot know whether they were fixed in advance or picked afterward.

A table can mislead in the same way. The leaderboard in @fig-c20-charts writes the ranks as whole numbers from 1 to 7, and readers will think that each place is settled. Sorting by estimate from high to low and setting the highest row in bold has the same effect. The paper cited at the opening of [@sec-intervals] is about exactly this habit: the best result is set in bold, although it has not necessarily been tested for significance.

In a table for decision-makers, the estimate and the interval each have their own column, and the header states the unit and the kind of interval. The order of the rows follows the comparison fixed in advance or the names of the systems, not the estimates. If ranks are written, write rank ranges.

Two more rules cannot be seen from the figures. When several panels compare the same quantity, use the same axis, or readers will compare the heights in the panels. The caption has to state which evaluation run the data come from, how many tasks there are, and how many trials each task has. When the figure is passed on by itself, this information then travels with it.

Numbers in the text have their own conventions:

- Write a result as "51.0% (95% interval 38.7% to 63.2%, 60 tasks, 5 trials per task)", so that the interval, the number of tasks, and the number of trials travel with the number (simulated data).
- Set the number of decimals by the width of the interval. When the interval is more than twenty percentage points wide, one decimal is enough, and a second only looks precise. For tokens and cost, keep three significant digits.
- Write the difference between two success rates as signed percentage points, not as a relative percentage. From 43.7% to 51.0% is +7.3 percentage points. Written as "an improvement of 17%", the same difference looks more than twice as large.

## Leaderboards {#sec-reporting-leaderboards}

A leaderboard puts many systems in one column. A column has only one order, while the data often support only part of it. @fig-c20-ranks gives each system an interval and a rank range, the places the system may plausibly hold.

```{figure}
//| figure: c20-ranks
//| label: fig-c20-ranks
//| fig-cap: "A leaderboard with rank ranges (companion simulated data; the coding project with the standard resource configuration, the travel project with the main design and simulated user U1; 60 tasks each, interrupted trials left out). On the left are the success rates of the 7 systems under test with Wilson 95% intervals (on the number of tasks), and on the right the rank ranges. There are three ways to compute a rank range. The bootstrap draws the tasks again at random, 2,000 times, and takes the 2.5% and 97.5% quantiles of each system's rank. The second is the rule of [@sec-human-grading-pairwise], from the 95% intervals of the per-task paired differences. The third is the same rule with Bonferroni intervals, which are widened to correct for 21 pairs. The short magenta vertical lines and the circles are the true success rates and the true ranks in the generative model. The tasks are treated as drawn independently of one another. The ends of the bootstrap ranges depend on the random seed, and another seed may move them by one place. Switch the project and the method."
```

On the coding project, the bootstrap and the pairwise intervals give the same rank ranges. M1-H1 is 1st, M3-H1 is 7th, and the five systems in between lie within places 2 to 6. So one can conclude that M1-H1 ranks first and M3-H1 last. One cannot conclude anything about the order of the five in between. M2-H1+ and M2-H1 differ by only 0.1 percentage point, and which of them comes first means nothing.

Both of these ranges are given for each system separately. They do not correct for looking at 7 systems and 21 comparisons at the same time. The more comparisons one looks at, the more likely it is that some difference comes about by chance. With the corrected (simultaneous) intervals, the range of M1-H1 becomes places 1 to 2, because its difference from M2-H2 is no longer significant. This agrees with [@sec-comparison-multiple], where the difference of the same pair has p = 0.091 under the Holm correction for 15 pairs.

Which interval is right depends on the question asked:

- **Is M1-H1 better than M2-H2, a pair named in advance?** Use the uncorrected interval for this pair.
- **Where does the one system M1-H1 rank?** This concerns its 6 comparisons with the other 6 systems, and the correction is within these 6. In the Holm procedure, the largest of the 6 p-values, 0.013 against M2-H2, has the multiplier 1. It is still below 0.05, so M1-H1 still ranks 1st. In the more conservative Bonferroni method, 0.013 times 6 exceeds 0.05, and the range is places 1 to 2.
- **What does the whole leaderboard say,** with the probability of being wrong in at least one place under control? Use the simultaneous ranges.

When a report writes "first place", it has to state which of these is meant.

On the travel project, no system's rank can be settled under the simultaneous correction. The system observed in first place, M2-H1+, is in fact second in the generative model, and the true first, M1-H2, was observed in second place. In this sample all true ranks lie within their ranges, but this is only one sample.

The two definitions of a rank range often give similar results but mean different things. The rule of [@sec-human-grading-pairwise] counts how many systems are clearly above or below a system. The bootstrap looks at where its rank falls when the tasks are drawn again.

Both treat the tasks as drawn independently of one another. But the 60 tasks of the coding project come from 12 repositories. [@sec-one-system-clusters] said that if the conclusion is to extend to new repositories, the analysis should be clustered by repository. The factor by which this changes the variance is called the design effect. Computed there, it ranges from 0.90 to 2.06 between systems. So with clustering the intervals of some systems become wider and those of others narrower, and the rank ranges change with them. The report has to state which analysis was used.

Besides ranks, a leaderboard has to settle three kinds of rules.

**Submission rules.** They decide whether the numbers on the leaderboard are the same quantity. The submission checklist of SWE-bench is an example [@swebench2026checklist]:

- Each task is attempted only once, or the submission is declared as making several attempts from which the system itself picks one. Counting a success when any one attempt succeeds is not accepted.
- The test information used for the evaluation and the hints that come with the items must not be used.
- The system must not have web access, or the submission has to explain how looking up the answers on the web has been prevented.
- A technical report has to be attached.
- Since November 2025, Verified and Multilingual accept only submissions with at least one author from an academic or research institution, and with an arXiv preprint or a technical report.

**Disclosure of cost.** On the same benchmark and with the same model, a change of harness alone can double the cost. On the travel project of the companion data, with no budget cap, the tokens used per success are 1.281 million for M1-H1 and 641,000 for M1-H2 (simulated data, `budget.py`). Tokens are compared only within one model. Between models, convert them into money by the price lists of the same day before comparing ([@sec-system-config-cost]).

In practice the cost is often missing. As of December 13, 2026, the instructions and the submission checklist of SWE-bench contain no requirement to disclose cost or numbers of tokens [@swebench2026checklist]. Epoch's review of SWE-Bench Pro records it as a deviation that results with and without a cost limit are ranked together [@epoch2026sweb]. HAL gives the cost beside the success rate, but its leaderboard shows the best run of each combination. The authors state that for most evaluations they could afford only one run and that there are no statistical tests [@kapoor2026holistic].

A leaderboard should give at least the budget cap and the actual cost of every entry. It is best drawn as the Pareto frontier of [@sec-metrics-pareto], the systems that no other system beats when success rate and cost are taken together.

**Preventing selection.** [@sec-system-config] covered the winner's curse: when many configurations are tried on the same set of tasks and only the best is reported, the score comes out too high. Leaderboards amplify this. Singh et al. analyzed Chatbot Arena, a leaderboard of chat models ranked by human preference. They found that a few providers could test several variants privately before a public release, publish only the best result, and retract scores when necessary. Before the release of Llama 4, Meta had tested 27 private variants [@singh2025leaderboard].

This leaderboard is not an agent benchmark, but the mechanism is the same. There are several countermeasures. Register all versions each participant has ever submitted, limit the number of submissions, and use a private held-out set. The leaderboard should also show from how many submissions an entry was picked.

## Third-party review and the standing of a benchmark {#sec-reporting-review}

It is hard to see the faults in a report one has written oneself. A third-party check can be done by colleagues outside the team, who recompute from the trial records and regrade a batch of transcripts. It can also be a review of a public benchmark by an organization like Epoch. Epoch's scoring form is worth a close look, because it writes every step of the review as a rule that can be followed [@epoch2026reviews].

**First see whether a review is possible.** The first gate is reviewability: can the tasks, the grading logic, and the settings of each model be inspected? This gate decided the verdict of 10 of the 33 reviews. For those who write reports it is a direct demand. If others are to reach a verdict, they have to be able to see things, at least under a non-disclosure agreement.

**Then see how many defects there are.** A benchmark is over the line when grading errors affect 20% or more of the total score of the sample checked. How many tasks to check is also fixed. When there are more than 50, draw 50 at random, stratified by category where there are categories. When the observed error rate is between 15% and 25%, extend the sample to 100.

This design can be examined with the tools of [@sec-intervals]. Draw 50 and find 10 with errors, and the observed error rate is exactly 20%, with a Wilson 95% interval of 11.2% to 33.0%. Extend to 100 and find 20, and the interval is 13.3% to 28.9%. Both intervals cross 20%. So when the true error rate of a benchmark is near the threshold, even a sample of 100 cannot tell on which side it lies. A larger sample narrows the interval, but it does not and cannot remove the judgment call near the threshold. If the review page also states how many were checked and how many were wrong, readers can judge for themselves how far the verdict is from the threshold.

**A review also stops.** As soon as the errors found cross the threshold, the review stops and is published, without checking the rest of the benchmark. When a trustworthy external audit already exists, it is cited directly and not redone. The review of SWE-bench Verified was made this way. This saves the reviewers' labor. The price is that the numbers on the review page are a lower bound, not an estimate for all the tasks.

**The reviewer's own interests.** Epoch does not review its own benchmarks, giving conflict of interest as the reason, and marks them in the list as its own. They are audited by Generality Labs, a separately funded non-profit organization. Epoch may see the first draft, raise objections, and have confidential information removed. It cannot change the conclusions or block the audit. The first draft and the final version are both published, so anyone can see what Epoch's comments changed.

Epoch admits that this is still not perfect, because it commissions the audits and also pays the API costs incurred in them. Its stated worry is that an auditor might go easy in order to be hired again [@epoch2026reviews].

The party under review also has a chance to speak. The developers of the benchmark are notified at least one day before a review is published, and if they wish, their response is published in full. When information is lacking, they are given one week to answer when they will provide the material.

**Checking within a team.** What Epoch does can also be brought into a team. The checker is someone who took no part in this evaluation. They receive the report, the checklist filled in according to [@sec-app-report-checklist], the records of the single trials, and the analysis scripts. They also receive the dates on which the exclusion rules and the decision rule were written into the design document. The work goes from cheap to expensive:

1. Recompute. Compute every number in the decision-maker's version again from the records. Most errors of copying and of units are found in this step.
2. Regrade. Stratify by the grader's verdict, and draw a batch of transcripts at random from each stratum. Judge them without looking at the grader's conclusion, then compare, and estimate the two error rates by the method of [@sec-model-grading].
3. Check the configuration. Is the configuration of the system under test written in the report the same as the one to be released ([@sec-system-config])?
4. Check the exclusions. Were the rules for the tasks and trials that were removed fixed before the results of the comparison were seen ([@sec-decisions-doc])?

The checker hands back a list in which every item is marked "confirmed", "corrected", or "could not be checked", with the reason why it could not be checked. Items that could not be checked are written into the report as they are.

**Who decides the standing of a benchmark.** At least three parties do.

- **Model developers** decide what they report themselves. In February 2026, OpenAI stopped reporting SWE-bench Verified and recommended reporting SWE-Bench Pro instead ([@sec-validity]). In July it published an audit of SWE-Bench Pro and withdrew this recommendation ([@sec-tasks]).
- **The authors of a benchmark** decide how it is maintained. SWE-bench limits submissions to Verified and Multilingual to teams with authors from academic or research institutions. The reason it gives is that it wants to be a benchmark for research and not a platform for validating products [@swebench2026checklist]. τ-bench notes on the front page of its repository that its airline and retail tasks are out of date ([@sec-code-grading]).
- **Third-party reviewers** give an outside judgment, but their verdict is about one particular snapshot. When the developers release a new version that corrects the errors listed, Epoch considers a new review [@epoch2026reviews].

No single party has the final say. What a report can do is state which version of the benchmark was used, and what its review status was as of which day. An example is "SWE-bench Verified, rated Flawed by Epoch AI as of December 13, 2026". From this readers decide how large a conclusion the number can bear.

::: {.principle}
**Question**: Can the readers of the report check the conclusion, and will they misread it?

**Principle**: The report states the configuration of the system under test, the number of tasks and of trials per task, the intervals, and the scope. Write versions of different length for different readers; a shorter version only leaves out details and contains no number that is not in the longer one. Publish the records of the single trials and the analysis scripts, so that others can recompute. As far as privacy and contamination allow, publish the transcripts, the final states, and the graders too, so that others can regrade. What cannot be made public is opened to reviewers under a non-disclosure agreement. The conclusion goes only as far as the evidence supports. A comparison gives the interval of the paired difference, and a rank gives its range. A time horizon states the threshold, the task set, and the source of the human times. A benchmark is cited with its version and its review status as of a given day.

**Simplest option**: One table of results and a filled-in checklist. The table gives each system's success rate and interval, and the paired difference with its interval for the pair to be compared. Each of the two ways of counting interrupted trials has its own row. The checklist follows [@sec-app-report-checklist]. Archive the records of the single trials and the analysis scripts together with the report.
:::

## Design exercises {#sec-reporting-exercises .unnumbered}

::: {.exercise #exr-c20-1 title="Write an evaluation report and a decision-maker's version for your project"}
Write a full evaluation report for the project you chose, and then a decision-maker's version of at most 300 words. This is a design on paper. The steps are the same for all five projects, and the numbers are taken from the companion simulated data. For the items each project has to add, see [@sec-app-exercises-c20-1] of [@sec-app-exercises].

1. Take the decision, the decision rule, and the conclusion to be drawn from the design document of @exr-c05-1, and write them at the beginning of the report. If you have not done that exercise, write one for your own project after the example of [@sec-decisions-order].
2. Compute the table of results from the companion data. Settle the exclusions first, then make the comparison. First, run `python3 code/stats/items.py data/travel --lang en` (with the directory of your own project). The tasks it lists are only candidates whose transcripts are worth reading, and the companion data have no transcripts of them. For the evidence that the transcripts of the three defective tasks of the travel project would show, see the analysis in [@sec-model-grading-agreement]. For how to read transcripts in your own evaluation, see [@sec-transcripts]. Second, before running any comparison, write down which tasks to remove and why. Third, run `python3 code/stats/compare.py data/travel --margin 0.03 --lang en` (with the directory and the margin of your own project; it works for all five). Then run it once more with `--exclude` and the task ids you wrote down, for example `--exclude T43,T60,T06`, and write the results before and after the removal into the table. The script lists the interrupted trials by system and cause. For projects whose result is a success rate, run it once more with `--infra fail`, which counts timeouts and running out of memory as failures. The results of the long-running business and of open-ended research are continuous, so `--infra fail` does not apply, and the script can only leave interrupted trials out. One could also record timeouts and running out of memory as the lowest score on the scale (1 point for open-ended research). How far the result moves then is one bound of a sensitivity analysis. Whether to do it is up to you; if you do, state it. The result of these two projects is not a success rate; write it by the primary metric chosen in @exr-c13-1. The table has to have at least: the primary metric and interval of each system, the paired difference and its interval, the way of counting interrupted trials (both ways for a success rate), the results after removing the suspect tasks, and the cost.
3. Fill in @tbl-c20-core item by item; for items that are not in the data, write "not measured" and explain how it would change the conclusion.
4. Draw one honest figure: each system's estimate and interval, plus the per-task differences of the pair to be compared and the interval of the paired difference. The caption states the data, the number of tasks, the number of trials, and the kind of interval.
5. Write the scope: for which task distribution and which conditions does the conclusion hold? Name the misreading a reader is most likely to make, and write one sentence that rules it out in advance.
6. Following @tbl-c20-publish, write down what you would publish, what you would not, and the reasons for not publishing it.
7. Write the decision-maker's version and count its words; check one by one that every number in it can be found in the full report.

Scale and estimate: on paper plus data, using all tasks of the companion data (60 tasks each for coding and travel, 20 scenarios for the long-running business, 20 topics for open-ended research, 30 tasks for the robot), 0 new trials, 0 tokens, about 4 to 6 hours (simulated data).
:::

## Further reading {#sec-reporting-reading .unnumbered}

- @epoch2026reviews: the scoring form of the benchmark reviews, the sampling and the threshold, the meaning of the three verdicts, how developers respond, and how Epoch's own benchmarks are handed to an external auditor.
- @zhu2025establishing: the 13 items of the reporting part of the Agentic Benchmark Checklist; the appendix has a benchmark report rewritten to follow the checklist, with a leaderboard that gives the possible rank range of every entry.
- @swebench2026checklist: the concrete submission rules of one leaderboard, and how to regrade from the records without running anything again.
- @singh2025leaderboard: how private testing and selective publication make the scores on a leaderboard too high.
- @metr2026clarifying: what the time horizon can and cannot show; a report can be checked against it directly while it is being written.
