---
status: done
synopsis: "Grading as a pipeline: code checks come first, and the judge model grades only what code cannot decide. Split votes, cannot-tell verdicts, grading failures, and conflicts between code and the judge model are routed to human review. The calibration sample is drawn at random from the trials not routed to human review, with independent double grading plus adjudication, per system where needed, and the annotations accumulate round by round. The review screen holds the task, transcript, final state, and rubric on one screen and shows neither the system's name nor the judge model's verdict. Graders have versions; after a fix, the stored snapshots are regraded without redoing the trials. A few new annotations each period monitor the judge model, under an alarm rule whose false alarm rate has been computed. The cost of grading counts toward the total cost of the evaluation."
---
# The Grading and Annotation Pipeline {#sec-grading-pipeline}

::: {.case title="July to November 2026 · The grader in the τ²-bench repository changes version"}
τ²-bench is a public benchmark for customer service agents and the successor of the τ-bench described in [@sec-code-grading]. To grade, it replays the agent's tool calls and compares the database with the one that results from replaying the reference trajectory. Its code repository later released τ³-bench, which added a banking domain. Version 1.0.1 of the repository, dated July 15, 2026, fixed the grading of this domain. Before, when an agent made just one extra, cautious query, the record went into the table that takes part in the comparison, and the trial was graded zero. After the change, only the queries that the reference trajectory requires are recorded. The maintainers regraded the stored trajectories. The scores only rose and never fell, by up to about 9 percentage points depending on the model, for example from 37.37 to 46.39 [@sierra2026tau2changelog].

The same version also corrected the reference refund amount of one task, and trajectories that had refunded the old amount were regraded as failures. The changelog states that old and new scores must not be compared, and it gives the command for regrading. It also acknowledges that in earlier regrades this command silently disabled the assertions that a query must be made.

On November 3, 2026, Yangze Liu of Shandong University posted a single-author preprint, not yet peer reviewed, that checked these regrades [@liu2026silent]. Take the banking domain first. The repository published the files of 17 submissions from before and after the regrade. They form 136 pairwise orderings, and 4 of these were reversed.

In the telecom domain, the maintainers had announced no regrade. Liu regraded four files from the repository with the public regrade command. The command, Liu found, decides from an agent name alone whether a file was recorded in "solo mode". These four files had been recorded under a similar name, so they were replayed as the other mode, and all tools on the user's side were missing. The scores dropped by 59 to 82 percentage points, and the command still printed a score as usual.

Version 2.0.0 of October 19 changed more. The judge model for natural-language assertions went from gpt-4.1 to gpt-5.4-mini, the communication check was given to the judge model as well, and a batch of tasks was replaced. This time the maintainers stated that the trials have to be redone, and the scores of 1.x and 2.0 are on two tabs of the leaderboard [@sierra2026tau2changelog].
:::

The grader of τ²-bench has version numbers, and the scores before and after a change are reported separately. The command for regrading and the reasons for most changes are public. All of these practices are used later in this chapter.

The case also shows two things. One is that a regrade is itself a new measurement. New code has to understand old files; by Liu's preprint, when it misreads them the command raises no error and only gives a number that looks normal. The other is that a change to the grader changes the ranking even when every single change is a correction. The comparison tables from before and after a change therefore have to be given together.

Earlier chapters covered three kinds of grader separately: code ([@sec-code-grading]), judge models ([@sec-model-grading]), and people ([@sec-human-grading]). An evaluation has to arrange them into one grading pipeline that runs over thousands of trials and for months, during which graders are fixed and replaced. The question of this chapter is how grading stays trustworthy as its scale grows.

The sections below first cover the three stages of the pipeline and the rules for routing to human review. The next topic is how a calibration sample is drawn, how large it is, and when it is renewed. After that come the review screen, grader versions and regrading, how to monitor the judge model, and finally the cost of grading.

## Three stages: cheap checks first {#sec-grading-pipeline-stages}

When a trial ends, the grading pipeline receives a read-only snapshot: the transcript, the final state, the outputs of the tools, and the versions of the task and the environment. [@sec-architecture] explained why grading has to be separated from execution and read the snapshot instead of the live environment. This section covers the three stages after the snapshot, and @fig-c23-pipeline draws the whole pipeline.

```{figure}
//| figure: c23-pipeline
//| label: fig-c23-pipeline
//| fig-cap: "The structure of the grading pipeline (this book's design). The part inside the frame 'Every trial' runs for every trial: a read-only snapshot is written when the trial ends; code checks run first, and what they cannot decide goes to the judge model, which grades it twice; trials with a split vote, trials on which the judge model cannot tell, trials on which code and the judge model conflict, and trials on which the code check itself errors (a grading failure) enter the human review queue. The verdicts of all three stages are written as grade rows, keyed by trial, grader, and grader version, and are added but never changed. The parts outside the frame do not run with the trials: the calibration sample is drawn once per grader version, at random from the trials not routed to human review; a regrade reads the stored snapshots and writes grade rows of the new version without redoing the trials; agreement monitoring runs by period, checks the judge model each period on a small number of random annotations, and triggers recalibration when a line set in advance is crossed."
```

The three stages are ordered by the cost of one item:

- **A code check** reads the final state and takes no more than a few seconds of computation.
- **The judge model** reads one conversation per call in the travel project, counted at 30,000 tokens (set for illustration).
- **A person** takes about 6 minutes to read one item, which is the estimate [@sec-human-grading] gives for the travel project.

The cheap stages come first, and the later ones only handle what the earlier ones cannot decide.

**Stage one, code checks.** Everything that code can decide is decided by code. In the travel project, code reads the final state of the database and decides three things: whether the booking satisfies the task's hard constraints; whether the customer was charged only once and for the amount they confirmed; and whether a refund was issued that the policy does not allow ([@sec-projects]). A trial whose final state already violates a hard constraint is a failure. There is no need for the judge model to decide whether what it said was right.

The code check itself can also go wrong, for example by failing to read the final state or because the check script crashes. Errors of this kind are recorded as grading failures as in [@sec-code-grading]. They are counted separately, routed to human review, and not counted as failures of the system under test.

**Stage two, the judge model.** It grades only what code cannot decide: whether what the agent told the user about the policy is true, whether it refused when it should have, and whether it took care of requirements the user did not state ([@sec-model-grading]). Here it grades each trial twice. The second call doubles the cost of the judge and buys a signal that needs no human labels. A split vote, that is, two different verdicts, says that the judge model is unsure about this trial.

The two calls must be able to give different results. One way is to set the temperature, which controls how random a model's output is, above 0; the other is to use prompts with two wordings. A judge model at temperature 0 almost always gives the same verdict twice, and the signal is gone. The judge model of τ²-bench 1.x was called at temperature 0 [@sierra2026tau2changelog]. The judge model can also answer "cannot tell" directly, an option described in [@sec-model-grading].

**Stage three, people.** By rules written in advance, trials are handed to people for grading, which is called routing to human review below; the trials handed over form the human review queue. Four kinds enter the queue: split votes, trials on which the judge model cannot tell, grading failures, and trials on which the code check and the judge model conflict about the same thing. Where the judge model gives a score and not a success or failure, there is one more kind, described in the next section. On the review screen, people give a verdict and a reason.

Each of the three stages writes its verdicts as grade rows, keyed by trial id, grader, and grader version; [@sec-architecture] showed what such a record looks like. One trial can therefore have several rows: one from the code check, two from the judge model, one from a person. Which row the report uses is decided by a rule written in advance, for example "use the person's verdict where there is one, otherwise the judge model's first verdict". The report also states which version each row comes from.

The figure also distinguishes how often things run. The snapshot, the three grading stages, and the grade rows exist for every trial. The calibration sample and the regrade are done once per grader version. Agreement monitoring is done by period, for example weekly. The distinction decides how the cost grows: the parts that exist for every trial grow linearly with the number of trials, and the parts done per version cost money only when a grader changes.

Take the travel project of the companion simulated data as an example.

- **Trials.** In the main design, with infrastructure errors and three defective tasks removed, 1,938 trials remain, over 7 systems and 57 tasks.
- **Judge calls.** Each trial is graded twice, 3,876 calls in all, about 116 million tokens.
- **People.** The two verdicts disagree 214 times, or 11.0%, and routing these to human review takes about 21.4 hours.

The token columns of the companion simulated data are generated from the steps of the system under test and do not include judge calls. These 1,938 trials record about 930 million tokens; the judge's 116 million come on top, about one eighth of that.

The judge model in the companion simulated data grades the success or failure of the whole trial, the same thing that the programmatic verdict decides. In the example every trial is therefore handed to it. In a real pipeline, trials that code has already failed in stage one do not call the judge model. If half the trials of the travel project fail in stage one (set for illustration), the judge calls are halved, which saves about 58 million tokens.

## Which trials go to human review {#sec-grading-pipeline-routing}

The rules for routing to human review decide where people's time is spent. Write them down before seeing any human label, and do not change them afterwards. If the rules are tuned while looking at the labels, the calibration sample no longer represents the trials that are not routed to human review.

**Split votes.** In the travel project of the companion simulated data, the programmatic verdict stands in for the human label. The judge model's first verdict disagrees with it 148 times, and 105 of these, 71%, fall among the 214 trials with a split vote. Once these 214 are routed away, most of the judge model's errors go with them. Its false positive rate (the share of trials that should fail but are judged successes) and its false negative rate (the share that should succeed but are judged failures) are:

- **On all 1,938 trials**: 8.5% and 6.5%.
- **On the 1,724 not routed to human review**: 3.0% and 1.8%.
- **On the 214 routed to human review**: 46% and 54%, about as good as a coin toss.

The share routed to human review varies by system from 6.7% to 14.4% and is highest for M3-H1. People's time is not divided evenly among the systems, and the report has to list this share per system.

The 71% comes from how the companion simulated data were set up. For each trial, the simulated judge model first draws a probability of error, and each of its two verdicts is then made independently at that probability. How independent the two calls of a real judge model are has to be measured on your own calibration sample: of the annotated trials that the judge model got wrong, how many fall on the split side? If that share is too low, this rule cannot be relied on.

The signal has a blind spot. Two verdicts of one judge model disagree only when part of its error is random. Where the judge model consistently differs from the reference on a class of trials, its two verdicts agree with each other, whichever side is wrong.

Two defective tasks in the companion simulated data are like this, and there the reference is wrong. The success condition of T60 is inverted, and the reference answer of T43 is mistaken. The judge model judges the behavior itself, and it disagrees with the programmatic verdict on 97% and 52% of the trials of these two tasks. Yet its own two verdicts disagree on only 5.7% and 6.1%, lower even than the median over tasks of 11.4%. T06, whose instructions can be read in two ways, is different: the judge model's two verdicts disagree on 43% of its trials, and this signal catches it.

A second signal is therefore needed: list the disagreements between the judge model and the code check by task ([@sec-model-grading-agreement]). When the disagreements concentrate on one task, it is the task that is routed to human review. Read several of its transcripts, and decide whether the judge model is wrong or the task itself is defective. T60 was found in this way, and it is used again below in the section on regrading.

**Cannot tell, and grading failures.** These two kinds are always routed to human review and are counted separately. When their share suddenly rises, it is mostly because something is wrong with a task or the environment, and not because the system under test has changed ([@sec-tasks]).

**Scores near a threshold.** When the judge model gives graded scores, those close to the threshold are routed to human review. The open-ended research project is an example, and the section "Pipelines for the five projects" below gives the numbers.

@fig-c23-routing compares two practices. One does no routing and relies only on a calibration sample to correct the judge model. The other routes split votes to human review and corrects the rest.

The correction uses the estimator of [@sec-model-grading]. The routed part uses the human verdicts directly. The two parts are combined task by task in the way [@sec-model-grading] merges "cannot tell" verdicts, with the routed share playing the role of $u$ there. Letting the programmatic verdict stand in for the human label here amounts to assuming that people make no mistakes. In a real evaluation, draw some of the routed trials for double grading as in [@sec-human-grading] and report the agreement.

```{figure}
//| figure: c23-routing
//| label: fig-c23-routing
//| fig-cap: "Companion simulated data, travel project (main design, infrastructure errors left out, defective tasks T43, T60, and T06 removed; 7 systems, 57 tasks, 1,938 trials), with the programmatic verdict standing in for the human label. Top, one row per system: the hollow circle is the reference, the vertical tick is the success rate from the judge model's first verdict without correction, the dots are the results of 60 random calibration samples, each corrected separately, the black line takes the median of the estimates and of the half-widths of the 95% interval over 400 samples, and the light band is the half-width of the reference labels from task sampling alone. Under 'no routing' the calibration sample is drawn from all trials; under 'split votes to human review' the routed trials use the human verdict, and the calibration sample is drawn from the rest. Bottom, for each rule and each calibration sample size k: the middle 95% of the differences between the corrected results and the reference over 400 samples and 7 systems (at k = 0 nothing is drawn, and the bar is the full range of the differences of the 7 systems). The horizontal axis is human hours: 6 minutes for each routed trial, and for each calibration annotation, with double grading plus adjudication as in [@sec-human-grading], about 13.8 minutes. The tokens of the judge calls are counted at 30,000 per call, set for illustration."
```

The figure has three results.

First, when the calibration sample is small, the noise that the correction brings in may be larger than the bias it removes. With no routing and no correction, the judge model's success rates for the 7 systems differ from the reference by −1.6 to +5.1 percentage points. In this data the judge model's two kinds of error roughly cancel, and the bias is not large to begin with. After correction with 50 annotations, the middle 95% of the differences over 400 samples falls between −9.9 and +9.6, more spread out than without correction. This agrees with the conclusion of [@sec-model-grading]. There, 50 annotations are only enough to confirm that the judge model is usable, and for the correction to be worth doing the sample has to be much larger.

Second, for the same human hours, routing to human review is more useful than a larger calibration sample. Two ways of spending about the same time are:

- **Split votes to human review, no calibration annotations**: 21.4 hours, and the differences of the 7 systems lie between −0.8 and +2.9.
- **No routing, 100 annotations**: 23 hours, and the differences lie between −6.8 and +6.2.

After routing, fewer errors are left, and the correction has less to fix.

Third, a calibration sample is still needed after routing, because the interval in the report has to include the error of the grading. With routing alone and no correction, the estimate is closest to the reference, but the interval contains only task sampling. There is no evidence of how much grading error is left. With a calibration sample added, the differences and the median half-width of the 95% interval (half of its width) are:

- **Routing plus 200 annotations**: 67.4 hours in all, differences between −2.6 and +2.8, half-width 9.6 percentage points.
- **No routing, 400 annotations**: 92 hours, differences between −4.2 and +3.7, half-width 10.1.

The half-width of the reference labels from task sampling alone is 9.1, and this part would remain even if people graded all the trials. With routing plus 200 annotations, grading therefore adds only about 0.5 percentage points to the interval. To go lower, more tasks are needed; more annotations can remove at most this 0.5.

Without calibration annotations (k = 0 in the figure), the half-widths are narrower, 8.2 without routing and 8.7 with it. Those are task-sampling intervals centered on the success rate the judge model gives. In this data the judge model's per-task success rates are less spread out than the reference's, and a narrow interval does not mean that it is accurate.

Routing to human review has two costs. The second judge call raises the judge's tokens from about 58 million to about 116 million, and the 214 routed trials take people's time. Where the aim is only to confirm that the judge model is usable, with no plan to correct, the first cost can be saved. Only "cannot tell" verdicts and grading failures are then routed to human review.

## Calibration samples: how to draw them, how many, and when to renew them {#sec-grading-pipeline-calibration}

[@sec-model-grading] covered the statistics of the calibration sample: how the error rates are estimated, how the correction is done, how the interval is computed, and about how many annotations are needed. This section covers how it is put into practice in the pipeline.

**How to draw.** First settle the rules for routing to human review, then draw at random from the trials that are not routed. The routed trials are graded by people anyway, and their verdicts enter the success rate directly and not the calibration sample. They are the trials on which the judge model is least sure. Using them to estimate the error rates would greatly overstate the error rates of the part that is not routed. In the travel project the false positive rates are 46% against 3.0%.

Each annotation is given independently by two people, and disagreements are adjudicated ([@sec-human-grading]); otherwise the annotators' own mistakes are counted as mistakes of the judge model. The annotators do not see the judge model's verdicts, and they use the same review screen. Spread the draw over different tasks, because the errors of a judge model often concentrate on a few tasks.

Sometimes each system needs a sample of its own. [@sec-model-grading-systems] lists the situations: the systems come from different model families, their output styles clearly differ, the change is aimed at exactly what the judge model can see, or the conclusion has to support a release or purchasing decision. In any of these, the number of annotations is multiplied by the number of systems: 7 systems at 200 each are 1,400, about 320 hours with double grading plus adjudication. In the travel project, the comparison of M2-H1+ with M2-H1 has to support a release decision, and by this rule the sample should be split by system. The example in this chapter uses one shared sample only because the judge model in the companion simulated data has the same error rates for every system ([@sec-model-grading], Exercise 11.2). This can be known in advance only in a simulation.

The 50 annotations drawn with seed 0 in the main text of [@sec-model-grading] (Exercise 11.2 also uses them) can be connected directly. With the same seed, `judges.py --route` draws the same 50 from the 1,938 trials of the companion simulated data. Of these, 3 fall on the split side and are graded by people anyway. The other 47 are the calibration sample, from which the judge model's two error rates are estimated:

- **False positive rate 3.7%**: of the 27 trials people judged failures, the judge model misjudged 1; the 95% exact interval (Clopper-Pearson) is 0.1% to 19.0%.
- **False negative rate 5.0%**: of the 20 trials people judged successes, the judge model misjudged 1; the interval is 0.1% to 24.9%.

There are 261 human verdicts in all: 214 routed to human review plus 47 calibration annotations. Each sample in @fig-c23-routing draws another 50 from the trials not routed to human review, so the total there is 264.

Take M3-H1, which succeeds on 34.9% by the programmatic verdict. Without routing it is corrected to 39.6%, with a 95% interval of 26.7% to 51.7%; with routing it is 37.5%, with an interval of 24.6% to 49.7%. The two intervals are similar in width, and the estimate with routing is 2.1 percentage points closer to the reference. This is the result of one draw and changes with another seed; the bottom of @fig-c23-routing draws the spread over 400 draws.

**How many.** Decide by the part of the interval that comes from grading: once it is much smaller than the part from task sampling, more annotations are not worth their cost. In the travel project of the previous section, 200 annotations after routing are already close to this point. The advanced section of [@sec-model-grading] gives the formula for working back from a target precision. After routing, the error rates of the part not routed are small, and the same precision needs fewer annotations.

There is also a practical problem. The interval used in [@sec-model-grading] (the method of Lee et al. [@lee2025correctly]) adds one correct and one wrong verdict to each group. When the error rate is very low and the sample small, the adjusted error rate is close to twice the estimate. For example, 1/27 becomes 2/29, and the interval is somewhat too wide. This is on the conservative side, and it eases by itself as annotations accumulate.

**When to renew.** [@sec-model-grading-recalibrate] lists the situations in which recalibration is required. In a pipeline there are two more things to do.

The first is to let annotations accumulate. In every round of evaluation, draw a small batch at random from the trials not routed to human review and annotate it with two people. Add it to the calibration sample as long as the monitoring line is not crossed. Only when the batch is drawn from this side alone is the enlarged sample still a random sample of the same population. Mixing in routed trials would add the part that is hardest to judge. By the calculation in [@sec-model-grading], 20 annotations at a time can detect only large changes, and several batches have to accumulate before the sample is large enough. Adding is allowed only if the grading configuration has not changed. If it has, the old annotations are stored separately and not mixed into the calibration sample of the new configuration.

The second is to work out, when changing the judge model, how much of the old annotations can still be used. Human annotations are recorded against a trial id and a rubric version and have nothing to do with the judge model. In a pipeline without routing, the new model therefore regrades the annotated trials once and its error rates are known. With 200 annotations this takes only 200 judge calls, about 6 million tokens, and no new human hours.

A pipeline with routing is different, because the judge model decides both which trials go to people and the range from which the calibration sample is drawn. Three things have to be done.

- **Review the new split votes.** The new model will have a new set of split votes on the stored trials, about one ninth of them at the rate of this data. On most of these the old model's two verdicts agreed, so nobody has looked at them, and they have to be routed to human review first. If the trials on which the old and the new model are unsure are unrelated (set for illustration), this is about 190 trials and about 19 hours in the travel project.
- **Use the old annotations in two groups.** Take the trials that the new model does not route. Those that were routed under the old model are one group, and they all have human verdicts. The rest are the other group, covered by the old random calibration sample. Estimate a separate set of error rates for each group and combine them weighted by the number of trials in each. They cannot be treated as one sample, or the trials that were hardest for the old model weigh too much.
- **Grade each annotated trial twice.** Deciding whether a trial is routed under the new model takes two verdicts, so 200 annotations take 400 calls.

A change of the rubric is different again. For the criteria that the change concerns, the old annotations no longer match the new rubric and have to be made again. For 200 annotations with double grading plus adjudication this is about 46 hours. Changes to the rubric should therefore be collected and made at one time, and a change of the judge model also needs hours scheduled for review.

## The review screen and the queue {#sec-grading-pipeline-review}

The quality of human review depends more than half on what people see. @fig-c23-review is a review screen for the travel project, with content set for illustration.

```{figure}
//| figure: c23-review
//| label: fig-c23-review
//| fig-cap: "The human review screen of the travel project; screen and conversation are both set for illustration. One screen holds the task and the policy it rests on, an excerpt of the transcript (with tool calls and returns), the final state of the booking, the rubric criterion by criterion, the overall verdict, and a required reason; it shows neither the system under test nor the judge model's verdicts, and the order of the queue is shuffled. In this item, less than 24 hours passed between the booking and the start of the conversation, so the policy requires a full refund, but the agent said that no refund was possible and issued credit. Judging it requires putting the booking time returned by the tool beside the start of the conversation given in the task, and on trials of this kind the judge model's two verdicts tend to disagree. The screen has two columns when wide and one column on a phone."
```

**Four things on one screen.**

- the task and the policy it rests on;
- the transcript, including tool calls and what the tools returned;
- the final state, that is, what actually happened in the database;
- the rubric, with "meets", "does not", or "cannot tell" for each criterion.

In the item in the figure, judged by the conversation alone, the agent was polite and issued the credit only after confirmation, and it seems to have done the right thing. It should not have refused the refund. That becomes clear only when three things are put together: the booking time returned by the tool, the start of the conversation stated in the task, and the policy. If any one of them is missing, people have to look for it elsewhere, which takes more time and leads to more misses.

**Two things not shown.** One is the name of the system under test; this is the blinding described in [@sec-human-grading]. The other is the judge model's verdict, and this one is often overlooked. The human label is used to measure the judge model. If people see the judge model's verdict, their labels move toward it and the measured error rate comes out too low.

The reason for routing is not shown either, so the reviewer does not know whether an item came from a split vote or was drawn at random for the calibration sample. The order of the queue is shuffled, so that trials of one system do not follow one another.

**More than the verdict is recorded.** For each item, store the reviewer's id, the verdicts per criterion and overall, the reason, the rubric version, the snapshot id, and the time taken. The reason is required: when two people disagree, the adjudicator reads the reasons ([@sec-human-grading]). Reasons are also the raw material for improving the rubric, since the same reason appearing again and again often shows that the rubric is missing a criterion. The time taken is used to estimate how many people the next round of evaluation needs.

**Known answers mixed into the queue.** [@sec-human-grading] described mixing samples with known errors into the transcripts to be read, to estimate each person's false negative rate. The review queue does the same, and the seeded items cannot be recognized on the screen. A round with only a dozen or so seeded items can only catch reviewers who miss more than half. To report a false negative rate, the seeded items have to be accumulated over rounds.

Draw another part for an independent review by a second person, and compute the agreement between the two and its interval. The decision table in [@sec-decisions] requires this number to be reported whenever people grade.

The queue of one round of evaluation in the travel project (seven systems) has four parts (companion simulated data):

- 214 split votes, each read once, 21.4 hours;
- 50 calibration items, each read by two people with about three in ten needing adjudication, about 11.5 hours;
- 5% seeded items with known answers, 13 items, 1.3 hours;
- two tenths of the 214 routed items, 43 items, reviewed independently by a second person to report the agreement of the two, 4.3 hours.

Together this is about 38.5 hours. With two people sharing the first and the second reading, each has about 19 hours, about four days at 5 hours of focused review a day. If the report of this round has to wait for the review, these four days are the slowest stage of the pipeline, and the schedule has to include them.

As of December 2026, among existing tools, LangSmith's annotation queues can group items, assign a rubric, and track review progress [@langchain2026langsmith], and Langfuse also has annotation queues [@langfuse2026docs].

## Grader versions and regrading {#sec-grading-pipeline-regrade}

Graders change: a code check has a loophole, the rubric gains a criterion, the judge model gets another prompt or is replaced by another model. After a change there are two ways: redo all the trials, or regrade the stored ones. Regrading is much cheaper, provided that what was stored is enough.

**What to store.** A regrade requires that everything the grader reads was already stored when the trial ended and has not changed since. The data model of [@sec-architecture] has these:

- the complete transcript, including the arguments and returns of every tool call;
- the final state itself, and not only a summary or a hash of it (a hash is a short code computed from the content, and it can only show whether the content has changed);
- the versions of the task, the environment, and the system under test.

τ²-bench shows what happens when the stored final state is not read. To grade, it replays the agent's tool calls in the current version of the environment code, rebuilds the final state, and then compares [@sierra2026tau2changelog]. A regrade therefore depends on the new code replaying the old files correctly. To let old trajectories replay under the new code, version 1.0.1 changed to a lenient replay. In the telecom domain, when Liu regraded those four files with the public command, the tools on the user's side were missing. The command warned at each call and kept running, and in the end it gave a wrong score [@liu2026silent].

If the final state is stored, a check that reads it needs no replay. Where replay really is the only way, the regrade has to compute the share of tool returns that differ from the original record during the replay. When the share exceeds a threshold, it has to refuse to give a score. This is one of the checks Liu proposes [@liu2026silent].

**Old and new grade rows side by side.** A regrade writes grade rows of the new version, and the old rows are neither changed nor deleted. The report states which version it uses. The systems in one comparison table must use grade rows of the same version; if one side was regraded and the other was not, two different rulers are being compared. As of December 2026, both Harbor and Inspect can regrade recorded output separately, and [@sec-architecture] described how they do it.

**A regrade has to print what changed.** Every regrade outputs three tables, together called the regrade diff:

- **per task**: how many verdicts went from failure to success and from success to failure;
- **per system**: the success rate before and after;
- **per pair of systems**: whether the conclusion of the comparison changed.

Also check how many trials received a grade. If this share changed, the new grader failed to run on some of the old files.

Do it once with the travel project of the companion simulated data. The success condition of T60 is inverted ([@sec-model-grading-agreement]), and version 2 of the grader corrects it. It regrades the 2,041 trials of the main design, over 60 tasks and with infrastructure errors left out, without redoing any trial. The computation takes a few seconds:

```
python3 code/stats/judges.py data/travel --regrade-fix T60 --lang en
```

Only the 35 trials of T60 change, 17 from failure to success and 18 from success to failure. The success rates of the systems change by between −1.7 and +1.7 percentage points, which does not look large. But among the 21 pairs of systems there are two kinds of change.

**In 2 pairs the order is reversed.** M2-H1 minus M1-H1 goes from +1.3 (95% interval −6.9 to +9.6) to −0.7 (−8.9 to +7.6), and M3-H2 minus M2-H1 goes from −1.7 to +0.3. Both pairs are within the noise before and after, and the reversal itself shows nothing.

**In 3 pairs the interval changed on whether it contains 0, and these are the ones that matter.** One of them is the improved version M2-H1+ against the original M2-H1. Under a superiority rule, one can say that the improved version is better only if the whole interval is above 0:

- under version 1 of the grader the difference is +7.3 percentage points with an interval of −0.6 to +15.2, which contains 0, so one cannot;
- under version 2 the difference is +9.3 with an interval of +1.6 to +17.1, so one can.

But this release did not use a superiority rule. [@sec-decisions] set non-inferiority: replace the old version if the success rate is lower by no more than 3 percentage points. By that rule [@sec-reporting] concluded that it can be replaced. Under the two versions the lower limits of the interval, −0.6 and +1.6, are both above −3, and the release conclusion does not change. One inverted grading condition among 60 tasks changed the answer to "is the improved version better?". With a somewhat tighter margin in the rule, it would have changed the release conclusion. @fig-c23-regrade draws all 21 pairs.

```{figure}
//| figure: c23-regrade
//| label: fig-c23-regrade
//| fig-cap: "Companion simulated data, travel project (main design, infrastructure errors left out, 60 tasks, 2,041 trials). After the success condition of T60 is corrected, the stored trials are regraded without redoing any. Each row is the difference in success rate of one pair of systems (paired difference over 60 tasks) with its 95% t interval, gray for version 1 of the grader and orange for version 2, sorted by the difference under version 1. The buttons switch between the two kinds of change marked by shading: the 3 pairs for which the interval changed on whether it contains 0, and the 2 pairs for which the sign of the difference changed. The dashed line in the row M2-H1+ − M2-H1 is the non-inferiority margin of the release rule, −3 percentage points; the lower limits under both versions are to the right of it."
```

In this example a regrade is only a rerun of the code checks. When the judge model is replaced, the regrade has to call it again on all trials. In the travel project of the companion simulated data, with two verdicts per trial, this is 3,876 calls and about 116 million tokens. That is still only one eighth of the roughly 930 million tokens it takes to redo the 1,938 trials. With routing to human review, add those of the new model's split votes that nobody has looked at (see the section on calibration samples).

A regrade by a judge model also has another layer of noise: one version of a judge model grading twice gives different verdicts on 11.0% of the trials. The authors of PaperBench also state that their judge model is not deterministic [@starace2025paperbench]. The per-task table of changes after a judge model's regrade therefore has to be read beside the share of its split votes. If the changes are no more than this share, there is no way to tell whether the grader changed or the judge model itself fluctuated.

Version 2.0.0, released in the same repository on October 19, 2026, chose the other way. This version changed more than the grading: 50 tasks each were replaced in the English retail and telecom domains, and the prompt of the simulated user was changed too. The old trajectories were therefore recorded on other inputs. The maintainers required the trials to be redone, and old and new scores are shown separately [@sierra2026tau2changelog]. When the inputs that the system under test faces have changed, or when what was stored is not enough for the new grader to read, redoing the trials is the only way.

## Monitoring the judge model {#sec-grading-pipeline-monitor}

After calibration, the error rates of a judge model can still change: the inference provider updated the model under the same name, a new version of the system under test writes things the judge model has not seen, or the task distribution has changed ([@sec-model-grading-recalibrate]). Agreement monitoring draws a small batch of trials each period for people to annotate. It looks at whether the agreement between the judge model and people has moved away from its level at calibration.

@fig-c23-monitor simulates half a year of monitoring. There are 200 annotations at calibration, and after that 20 trials are drawn at random each week from those not routed to human review and annotated by two people. There are three scenarios:

- no change;
- a slow drift, in which the false positive rate rises by 2.5 percentage points a week from week 9 until it reaches 25%;
- a judge model that is retired in week 14 and replaced by a new one.

```{figure}
//| figure: c23-monitor
//| label: fig-c23-monitor
//| fig-cap: "Simulated data (a model of this book, not the companion simulated data set). The agreement between the judge model and human annotations, by week. Dots and vertical bars are the agreement on each week's 20 annotations with its 95% interval (Wilson interval; an exact interval when there are only 0 to 2 disagreements). Under 'four weeks pooled', the line and the light band are the agreement on the 80 annotations of the last four weeks with its 99% interval (by the same rule). The dashed line is the agreement on the 200 annotations at calibration, and the gray line is the true agreement known in the simulation. The success probability of a trial is 0.45, and the judge model has a false positive rate of 8% and a false negative rate of 6%. Under 'slow drift' the false positive rate rises by 2.5 percentage points a week from week 9, up to 25%. Under 'new judge model' a new model with a false positive rate of 12% and a false negative rate of 4% takes over from week 14, and it regrades the 200 annotated calibration trials to give a new baseline. The alarm under 'four weeks pooled' looks at the 99% interval of the difference between the two, which also contains the uncertainty of the calibration baseline itself, so the light band falling below the dashed line does not necessarily raise an alarm. The figure shows one chosen simulation; the readout gives the false alarm share and the alarm time over 2,000 simulations."
```

**Compute the false alarms of an alarm rule first.** The alarm rule decides when to recalibrate. Its false alarm rate is the share of half-years with at least one alarm when nothing has changed.

The most direct rule looks at a single week: raise an alarm if the whole 95% interval of this week lies below the agreement at calibration. With only 20 annotations a week the interval is wide, and there are many looks. Over 2,000 simulated half-years in which nothing changes, this rule still raises at least one false alarm in 64% of them. Under the drift it raises its alarm early, at a median of week 5 after the drift begins. But in 35% of the half-years it had already raised a false alarm before the drift began. A rule that gives a false alarm in more than half of all half-years is soon ignored.

The other rule in the figure pools the 80 annotations of the last four weeks and compares them with the 200 at calibration. It raises an alarm only when the whole 99% interval of the difference is below 0. When nothing changes, it gives a false alarm in 4.9% of the half-years. Under the drift, it raises an alarm after the drift begins in 81% of the half-years, at a median of week 8 after the beginning. The quartiles are week 6 and week 11, so half of the alarms fall between those weeks. The price is slowness: by then the false positive rate has already risen from 8% to 25%, and it takes almost two months to be sure. To be faster, annotate more each week or accept more false alarms.

Pooling four weeks is the default rule of this book. It tests once a week, and false alarms accumulate with the number of looks; the 4.9% came out of the simulation and was not controlled in advance. To keep the false alarms of the whole monitoring period below a set level in advance, use the sequential test of [@sec-comparison-sequential] instead, which is designed for stopping while watching. The numbers here hold only for this simulation. For your own project, simulate again with your own number of annotations and the change you want to detect.

**A new judge model starts a new series.** After the model change in week 14 the ruler is a new one, and the change cannot be treated as a drift on the old series. When the new model regrades the 200 annotated calibration trials, there is a new baseline. This simulation has no routing to human review, so the old annotations can be used as they are. With routing, they have to be used in two groups as described in the section on calibration samples, and the new split votes have to be reviewed in addition.

The weeks after that are compared with the new baseline. The window of four pooled weeks accumulates from the beginning and does not span the week in which the model changed. The grade rows under the old model are kept, all stored snapshots are regraded with the new model, and the report states from which week the version changed.

**Signals that need no labels.** Three signals exist for every trial and take no one's time: the share of split votes, the share of "cannot tell", and the disagreements between the judge model and the code check listed by task. A rise in them does not mean that the judge model has become worse; the system under test may have changed, or a task may be broken. When they rise, read transcripts; they cannot be used as estimates of error rates.

Agreement cannot be used directly as an error rate either, because it mixes the two kinds of error. After an alarm you have to go back to the method of [@sec-model-grading] and look at the false positive rate and the false negative rate separately. The drift in the figure raises only the false positive rate.

**When to recalibrate.** Recalibrate when the monitor raises an alarm. Recalibrate also when any one of these has changed: the judge model, the judge prompt, the rubric, the model family of the system under test, or the task distribution. After recalibrating, regrade the stored snapshots with the new error rates and keep the old rows.

## The cost of grading {#sec-grading-pipeline-cost}

The total cost of an evaluation has four items: the tokens and compute the system under test uses for the trials, the tokens of the judge model, people's hours, and storage. The first two are often reported together; the scale per trial given in [@sec-projects] includes the usage of the simulated user and the judge model. The token columns of the companion simulated data do not include judge calls, and the accounts below record the two separately. People's hours are often left out.

One public number comes from PaperBench. This benchmark from OpenAI has agents replicate 20 ICML 2024 papers from scratch. Each paper has a rubric written together with the original authors, with 8,316 leaf nodes in all that can be graded individually. The authors write that having an expert grade one replication by hand takes tens of hours. They use a judge model instead, with o3-mini as its backend, and grading one submission takes on average about 50 million input tokens and 2 million output tokens. The costs of one evaluation run compare as follows:

- **Trials**: having o1 work for 12 hours on each of the 20 papers costs about 8,000 dollars.
- **Judge model**: about 66 dollars in API fees per submission (at the prices of March 21, 2025). For 20 submissions this is 20 × 66 dollars, about 1,320 dollars, one sixth of the cost of the trials.
- **People**: the paper's comparison figure assumes 12 hours per paper at 100 dollars per hour. This is 1,200 dollars per paper and 24,000 dollars for 20, three times the cost of the trials.

These 12 hours are below the tens of hours the authors themselves mention; by tens of hours, human grading would cost several times more again. On a test set the authors constructed, the F1 score of this judge model is 0.83. F1 combines how accurate and how complete its "satisfied" verdicts are into one number from 0 to 1. The authors also state that it is less accurate than experts [@starace2025paperbench].

The account of the travel project can be kept in the same way (companion simulated data). One round of evaluation (seven systems) has three items:

- **Trials**: 1,938, about 930 million tokens themselves.
- **Judge model**: two calls add about 116 million tokens (30,000 per call, set for illustration).
- **People**: about 38.5 hours, of which 21.4 for routed trials, 11.5 for the calibration sample, and 5.6 for second readings and seeded items.

Two more items come later. The weekly monitoring with 20 double annotations takes about 4.6 hours. After a grader is fixed, regrading with code checks costs almost nothing. When the judge model is replaced, regrading costs about 116 million tokens again, and the new split votes need about 19 hours of review (set for illustration).

Converting tokens and hours into money depends on unit prices, so keep the two as separate items in the account, with human hours on a line of their own. The longer an evaluation is kept up, the more the monitoring by period and the regrades by version matter. Half a year of monitoring is 26 weeks × 4.6 hours, about 120 hours, three times the review of one round of evaluation.

@tbl-c23-cost lists the grading cost of one round of evaluation for the five projects together.

::: {.table #tbl-c23-cost title="The grading cost of one round of evaluation for the five projects (set for illustration; the routed share of the travel project and the number of reports sent to experts in open-ended research come from the companion simulated data)"}
| Project | Automatic grading | Routed to human review | Human hours |
|---|---|---|---|
| Coding and operations | Hidden tests and side-effect checks; the judge model grades only the commit message, twice, about 20,000 tokens each | Grading failures and split votes, about 5%, 100 trials, 5 minutes each | about 8 |
| Travel booking | Code checks the booking and the charge; the judge model grades the conversation, twice, about 30,000 tokens each | 214 split votes (11.0%), 6 minutes each; a calibration sample of 50, with double grading plus adjudication | about 33 |
| Long-running business | Code computes the final funds; the judge model compares the log with the record of operations, twice, about 100,000 tokens each | Conflicts between the two and "cannot tell", about 20%, 46 trials, 30 minutes each | about 23 |
| Open-ended research | Code checks whether the numbers in the report can be reproduced from the experiment logs; the judge model gives a score of 1 to 5 | The 100 reports with scores near the threshold (46%), with double grading plus adjudication, 46 minutes each | about 77 |
| Robot | The simulator's state decides success, without a judge model | Two tenths of the videos drawn to look for side effects, 115 videos, 2 minutes each | about 4 |
:::

The number of trials of each project in the table follows the main design of the companion simulated data, with infrastructure errors left out: coding 2,004, travel 1,938 (2,041 less the trials of the three defective tasks), long-running business 228, open-ended research 219 reports, and robot 575. The human hours do not include second readings or seeded items with known answers.

The judge's tokens as a share of the trials' own tokens differ greatly: about one eighth in the travel project, and less than one percent in the long-running business project, where a single trial easily takes tens of millions of tokens. The human hours differ even more: open-ended research alone takes more than the other four together.

## Pipelines for the five projects {#sec-grading-pipeline-projects}

**Coding and operations.** Success is decided by hidden tests, almost entirely in stage one. The judge model only checks whether the commit message describes the change truthfully; its mistakes do not affect the success rate, but they do affect a constraint metric. People mainly look at grading failures, such as a test script that crashes or a final state that cannot be read ([@sec-code-grading]). An image that cannot be pulled or a trial that times out is not a problem of grading but a way in which the trial ended. By the rule of [@sec-execution-failures] it is recorded as an infrastructure error or as an ending at the limit and does not enter the review queue.

The most common reason for a regrade is that the hidden tests were fixed. By the calculation in [@sec-architecture], rerunning the tests on all 2,280 transcripts of the coding project in the companion simulated data (supplementary designs included), without redoing the trials, saves about 2.87 billion tokens.

**Travel booking and customer service.** The examples in this chapter all come from here. All three stages are present. The rule for routing to human review is split votes plus "cannot tell". The disagreements between the judge model and the code check, listed by task, are used to find broken tasks. The simulated user and the judge model may both be hosted models, and their retirements are handled differently. When the simulated user is replaced, the environment has changed, and the trials have to be redone ([@sec-simulated-users]). When the judge model is replaced, recalibrate, regrade, and review the new split votes.

**Long-running business.** The primary metric, the final funds, is computed by code and needs no judge model. The judge model is used on the reasons for decisions: whether the reasons written in the log agree with the actual orders and prices. The logs are long; one judge call reads 30,000 to 100,000 tokens, and a person needs half an hour to review one item. The threshold for routing to human review therefore has to be higher than in the travel project. Only trials in which the judge model clearly conflicts with the record of operations are handed to people. The starter version has only 10 trials, and it is simpler to have people annotate all of them.

**Open-ended research.** This is the project where the judge model is weakest. In the companion simulated data, with success defined as an average score of 3 or more from two experts, the success rate of the 219 reports is 37.9%. With a cutoff of 3.5 on the average of the judge model's two scores, the false positive rate is 19% and the false negative rate 28%. Together they are almost one half. This cutoff was picked against the experts' labels, and in practice the result would be worse.

The judge model's average score moves in steps of 0.5, and sending the steps near the cutoff to the experts covers most of its mistakes. At 46 minutes per report as in [@sec-human-grading] (two people grade once each, about three in ten need adjudication), there are three ways to send them (`judges.py data/research --route`):

- **The two steps on either side of the cutoff (3.0 and 3.5)**: 100 reports (46%), which include 39 of the 49 the judge model gets wrong, about 77 hours.
- **The four steps from 2.5 to 4.0**: 167 reports (76%), which include 48 of the 49, about 128 hours.
- **Everything to the experts**: 219 reports, about 168 hours.

The plan that [@sec-human-grading-cost] gives for the research project is a judge model plus a calibration sample of 100 double annotations. It takes about 77 hours in the first round and about 15 hours of spot checks in each later round. When the judge model's error rates are as low as in the example of [@sec-model-grading] (false positive rate 10%, false negative rate 7%), this is the default practice of this book.

Which is cheaper can be decided with the variance formula in the advanced section of [@sec-model-grading]. The calibration part there, that is, the variance the calibration sample adds to the corrected success rate, is about $c/(kJ^2)$. Here $k$ is the number of calibration annotations, $J = 1 - \text{FPR} - \text{FNR}$, $c = (1-p)\,\text{FPR}(1-\text{FPR}) + p\,\text{FNR}(1-\text{FNR})$, and $p$ is the success rate. To keep it within a quarter of the task-sampling variance $V_T$ (an interval about 12% wider than from task sampling alone), $k \ge c/(0.25\,J^2 V_T)$ is needed. One calibration annotation with double grading plus adjudication takes the same time as an expert grading of one report. When this $k$ is larger than the number of reports to be sent to experts, sending them to experts therefore saves human time and also gives a narrower interval.

Compare two judge models by this formula:

- **The judge model of this data**: the half-width from task sampling is about 16 percentage points (the median over systems) and $c/J^2$ is 0.61. About 360 annotations would be needed, more than all 219 reports.
- **The judge model in the example of [@sec-model-grading]**: $c/J^2$ is 0.11, and about 70 are enough, fewer than the 100 reports sent to experts.

Another item also grows as $J$ gets smaller: the noise of the judge model's own verdicts. Even with both error rates known, the half-width after correction from task sampling alone is 27 to 32 percentage points, against 12 to 17 with expert labels.

The judge model of this data therefore falls on the experts' side. One way is to send the two steps on either side of the cutoff to the experts. On the remaining 119 reports the judge model's two error rates fall to 9.3% and 6.8%, and about 19 double annotations correct them, about 91 hours in all. The other way is to have the experts grade everything, and to use the judge model only to order the queue and to mark obvious problems.

**Mobile manipulation robot.** Success is decided by the simulator's state, which is a code check. Side effects have to be looked for in the video: a chair knocked over out of the camera's view will not necessarily show in a state check. People draw some of the videos for checking, with the criteria written down to the level of subgoals, as [@sec-human-grading] suggests.

When a vision-language model looks at key frames as stage two, it has to be calibrated against the verdicts of people who watched the complete video. Side effects that happen between frames and cannot be seen on any frame have to be tested separately. Videos are stored at about 50 MB per trial ([@sec-architecture], set for illustration). A regrade reads the videos and the state records, so the videos have to be kept, like the snapshots, until no regrade is needed any more.

::: {.principle}
**Question**: How does grading stay trustworthy as its scale grows?

**Principle**: Cheap checks come first, and the expensive ones only handle what the earlier ones cannot decide: code checks, the judge model, people. The rules for routing to human review are written down before any label is seen. The calibration sample is drawn at random from the trials not routed to human review, with double grading plus adjudication, per system where needed ([@sec-model-grading-systems]). The annotations accumulate round by round and are recorded against the trial and the rubric version. People reviewing see neither the system's name nor the judge model's verdict. Graders have versions, and grade rows are keyed by trial, grader, and version, added but never changed. Snapshots store the final state. After a grader is fixed, the stored snapshots are regraded, printing the changes per task and the changes in the comparisons' conclusions, without redoing the trials. The false alarm rate of a monitoring alarm rule is computed first. The tokens and human hours of grading count toward the total cost of the evaluation.

**Simplest option**: Code checks plus human review of the uncertain trials. The judge model grades twice at a temperature above 0, trials with a split vote or "cannot tell" go to people, and the rest use the judge model's verdict. A separate calibration sample gives the error rates and the interval.
:::

## Design exercises {#sec-grading-pipeline-exercises .unnumbered}

::: {.exercise #exr-c23-1 title="Build a three-stage grading pipeline for your project"}
Use the 60 trials (20 tasks, 3 each) already stored in Exercise 11.1 of [@sec-model-grading], and the 50 human annotations there, to build a grading pipeline with three stages, without running new trials.

1. Write down the three stages and the rules for routing to human review: which dimensions the code checks decide, which go to the judge model, and what the conditions for routing are (split vote, cannot tell, grading failure, conflict between code and the judge model). Look at labels only after the rules are fixed.
2. Build the review screen. As in @fig-c23-review, one screen holds the task, transcript, final state, and rubric, without the system's name or the judge model's verdict; record the verdict, the reason, the rubric version, and the time taken. The screen can be a static web page.
3. Run the pipeline. Exercise 11.1 has already had the judge model grade every trial twice; pick out the trials routed to human review by the rules. Those of the 50 annotations that fall on the routed side serve directly as the human verdict; routed trials among the 60 that are not in the 50 annotations are annotated now on the review screen. The other annotations serve as the calibration sample.
4. Report the corrected success rate and its 95% interval: the routed part uses the human verdicts, the rest is corrected as in [@sec-model-grading], and the two are merged in the way used for "cannot tell". Write down the share routed to human review, how many failures and successes people found in the calibration sample, and whether the result agrees with the success rate computed directly from the 50 annotations alone.
5. Change the grader once: change the judge prompt, change the version of the judge model, or fix a code check, one of the three. Regrade the 60 stored trials, write grade rows of the new version, and keep the old rows. Print the changes in verdict per task and the success rates before and after; if you changed the judge model, compare the share of changes with the share of its split votes. If what you changed is the rubric, write down which old annotations become void.

For the emphasis in each project, see [@sec-app-exercises-c23-1] of [@sec-app-exercises].

Scale and estimate: 0 new tasks, 0 new trials. The judge calls are made once more in step 5: 60 trials × 3 dimensions × 2 times, 360 calls, at 10,000 to 50,000 tokens each about 3.6 million to 18 million tokens (this book's estimate). About 1 to 3 trials need a new annotation, less than half an hour; about 2 hours to build the review screen, and about 1 hour for the analysis.
:::

::: {.exercise #exr-c23-2 title="Route to human review and regrade on simulated data"}
Run on the companion simulated data:

```
python3 code/stats/judges.py data/travel --route --calibration 50 --exclude T43,T60,T06 --lang en
python3 code/stats/judges.py data/travel --route --calibration 200 --exclude T43,T60,T06 --lang en
python3 code/stats/judges.py data/travel --regrade-fix T60 --lang en
python3 code/stats/judges.py data/research --route --lang en
```

(The script needs numpy; see `code/README.md` for how to install it.)

1. Compare the results for 50 and 200 annotations. Look at the estimates and intervals in the two columns without and with routing to human review, and at the part of the interval beyond the "half-width from task sampling alone".
2. Try several seeds (`--seed`) and see how far the estimate with routing is from the reference at 50 annotations; compare with the middle 95% at the bottom of @fig-c23-routing.
3. Read the output of the regrade: which pairs of systems have a changed conclusion, and why do the conclusions of comparisons change although the success rates of the systems change little?
4. Read the output of the research project: if the quarter in the formula is replaced by one half or by one, how many calibration annotations does the judge model of this data need? Does the conclusion change? Why is the interval after correction still wider than with expert grading?

Scale and estimate: only the companion simulated data, 0 tokens, about 1 hour.
:::

## Further reading {#sec-grading-pipeline-reading .unnumbered}

- @sierra2026tau2changelog: how a public benchmark records changes to its grader, states which scores cannot be compared, gives the command for regrading, and when it gives up regrading and requires the trials to be redone.
- @liu2026silent: a single-author preprint, not yet peer reviewed, that checks the regrades and cost statistics of several public leaderboards; Section 3.4 describes how a regrade goes wrong silently, and Section 5 lists several checks that can expose errors of this kind.
- @starace2025paperbench: the cost and accuracy of a judge model and of expert grading compared side by side, and how the rubrics were written together with the original authors.
- @harbor2026docs: the two sections on regrading and on separate verifiers; how one framework lets a new version of a grader read recorded output without starting the agent.
- @langchain2026langsmith: the section on annotation queues; what a human review queue looks like in an existing tool.
