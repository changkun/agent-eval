---
status: done
synopsis: "How evaluation becomes a part of development. Write the tasks first and then change the agent, and in every round of the improvement loop record what changed and how the score moved. The smoke test set runs on every commit, the regression set runs every night behind a non-inferiority gate against an anchor version, and the full set and the held-out set run before a release. The gate's margin has to be in proportion to the noise of the trials, and the false block rate and the false pass rate can be computed in advance. The development set and the held-out set are kept apart, and anchor items connect old and new scores when the held-out set is replaced. The evaluation itself has to be tested too. Production failures become tasks by the shortest path. The task store has owners, review, and retirement, and the retirement notice of a hosted model is treated as work to be scheduled."
---
# Evaluation in the Development Process {#sec-development}

::: {.case title="January 2026 · Anthropic's roadmap for evals: start from 20 to 50 real failures"}
On January 9, 2026, Anthropic's engineering blog published "Demystifying evals for AI agents" by Mikaela Grace, Jeremy Hadfield, Rodrigo Olivares, and Jiri De Jonghe [@anthropic2026demystifying]. The second half of the article is a roadmap from zero with nine steps in three groups. The groups are collecting tasks (steps 0 to 3), designing the harness and the graders (steps 4 and 5), and long-term maintenance and use (steps 6 to 8).

Step 0 is to start early. The authors write that teams often think they need several hundred tasks before they can begin, while 20 to 50 simple tasks taken from real failures are in fact a very good start. Their reason is that early in development the effect of every change is obvious, and with a large effect a small sample is enough. Only a mature agent needs a larger and harder evaluation to detect smaller effects.

Step 8 is about long-term maintenance. An evaluation suite is a living artifact that needs continuous investment and a clear owner. The division of work they found most effective is that a dedicated evaluation team owns the core infrastructure, while domain experts and product teams contribute most of the tasks and run the evaluations themselves. Product managers, customer success managers, and even salespeople can submit an evaluation task as a pull request, that is, a proposed change that others review before it is merged into the code base.

The article recommends evaluation-driven development: before the agent can do it, write the evaluation that defines the planned capability, and then iterate until the agent does it well. In an example from the first half of the article, Descript regularly runs two separate evaluation suites. One measures quality, and the other is for regression testing, which checks that what worked before still works.

The article also says how often evaluations run. Graduated tasks form a regression set that runs continuously; automated evaluations run on every change to the agent and every model upgrade, and can run on every commit. It does not cover three things: how to divide tasks into tiers by size and cost, which change in score should block a change to the agent, and whether the score can still be trusted after repeated improvement on the same batch of tasks.
:::

First, check the reason given for step 0 with the statistics of this book. In the companion simulated data of the coding project, by the decomposition of [@sec-comparison-power], with 3 trials per task the standard deviation $s_d$ of the per-task paired differences between two versions is about 0.338. For a power of 80%, that is, an 80% chance of detecting a difference that really exists:

- with 30 tasks, the difference has to be about 17 percentage points;
- with 50 tasks, it has to be about 13 percentage points;
- detecting a regression of 5 percentage points takes about 359 tasks.

So 20 to 50 tasks are enough to see the large changes of early development, just as the article says. They cannot guard an agent that is already mature, whose changes mostly differ by only a few percentage points.

The question of this chapter is how to turn the first few dozen tasks into an evaluation that someone is responsible for. It has four parts:

- which tasks to run and at what rhythm;
- how to set the margin of a gate in proportion to the noise;
- how to keep trusting the score after repeated improvement;
- who maintains the evaluation.

[@sec-architecture] covered the components of the evaluation system and the versions to record on every row, and [@sec-comparison-noninferiority] covered the statistics of the regression gate. This chapter connects them to the development process.

## Write the tasks first, then change the agent {#sec-development-tasks-first}

Evaluation-driven development does for agents what test-driven development does for code. Before having the agent learn to do something, write the tasks that check it and confirm that the current version cannot do them. Then change the agent until it can [@anthropic2026demystifying]. Writing the tasks first has three benefits:

- the criterion for success is settled before anyone sees how the agent does it, and is not bent by the way it does it;
- that the current version fails shows that the task really tests this change;
- after the change the task stays in the task store, so that if a later version can no longer do it, there is a record to consult.

A new task has to meet the points of [@sec-tasks-life]:

- write out the success condition;
- supply a reference solution, which passes the grader, while an agent that does nothing does not;
- have a second person read only the specification and write down what they understand success to be, for comparison with the author.

One more is added here: before the change, run the current version several times and record where it fails. This record is the basis for judging later whether the change worked. It also helps those who read transcripts to tell "the change had no effect" from "the task itself is flawed".

**Capability tasks and regression tasks.** [@sec-first-run-capability] distinguished two kinds of evaluation. A capability eval asks what the agent can do, and its tasks have low success rates at first. A regression eval asks whether the agent can still do what it could do before, and its tasks should succeed almost every time. The improvement loop turns capability tasks into regression tasks one by one: when the agent does a task reliably, the task "graduates" from the capability set into the regression set [@anthropic2026demystifying].

[@sec-first-run-capability] also calculated how much evidence "reliably" takes. To tell a task with a success rate of 90% per trial from one that succeeds almost every time takes 29 successes in a row (0.9²⁹ is about 4.7%). By this measure 3 out of 3 or 5 out of 5 is very weak evidence.

Here is an imagined example from the travel project. In production, a user changed the departure date in the middle of the conversation, but the agent issued the ticket for the original date. Write the task first. In the third turn the user changes the date from May 3 to May 4. The success condition is that the final booking is dated May 4, the charge equals the new fare, and the hold on the original date has been released. The current version runs it 3 times and issues the ticket for the original date all 3 times. The transcripts show that it fixed the flight in the first turn and did not check again.

Only then change the agent, for example by adding a step before issuing the ticket: check the booking item by item against the conditions last confirmed in the conversation. After the change, run it 3 more times. If all 3 succeed, this only shows that the change worked for this task. An agent with a success rate of 80% per trial also has a probability of 0.8³, about 51%, of succeeding all three times ([@sec-first-run-capability]). So at this point the task stays in the capability set. Several more tasks of the same kind have to be written (a change in the number of travelers, a change of cabin) to see whether the change fixed only this one.

**Trials that were used to select tasks cannot serve as the baseline.** The companion simulated data show how much this matters. First pick the tasks on which the first 3 trials all succeeded, and then look at the success rate of the same system on these tasks in the last 2 trials:

- M2-H1 in the coding project: 12 tasks, only 75% in the last 2 trials;
- the same selection in the travel project: 11 tasks, 82% in the last 2;
- P3 in the robot project: 7 tasks, 57% in the last 2.

This is the winner's curse described in [@sec-system-config-purpose]: when tasks are chosen by their observed success rate, the ones chosen happen to be high, and the next measurement falls back. Suppose these tasks go into the regression set and the very trials that selected them serve as the baseline of the anchor version. Then any new version will look like a regression. In the coding project, M2-H1 succeeded in at least 80% of all its 5 trials on 18 tasks. On these 18 the record of M2-H1 is 93.3% and that of M2-H1+ only 84.4%, while on all 60 tasks the two are almost the same.

The baseline has to come from new trials outside the selection. The simplest way is to have the anchor version and the new version each run again on the same night, which [@sec-development-tiers] comes back to.

## The improvement loop {#sec-development-loop}

The improvement loop runs on the development set, a set of tasks whose scores and transcripts the developers can look at as they like. One round has five steps:

1. run the current version on the development set;
2. read transcripts;
3. code the failures, that is, assign each failure to a category;
4. decide whether to change the agent or the evaluation;
5. rerun after the change.

The method for reading and coding transcripts is in [@sec-transcripts], and the rules that lead from a category to an action are in [@sec-transcripts-actions]. For failures attributed to the agent, change the agent; for failures attributed to the grader, the task, or the environment, change the evaluation.

**Record changes to the agent and changes to the evaluation separately.** Both kinds of change move the score, and when they are mixed in one round there is no telling why it moved. When the evaluation is changed, the task or the grader moves to a new version. The old transcripts are regraded by the new grader without redoing the trials ([@sec-architecture-data]; for how to regrade, see [@sec-grading-pipeline-regrade]). When the agent is changed, the evaluation stays as it is, and the two versions are compared paired on the same tasks. Each round gets one row in the improvement log; @tbl-c24-log shows three rounds of the coding project, with numbers set for illustration.

::: {.table #tbl-c24-log title="Three rows of the coding project's improvement log (set for illustration; development set of 30 tasks, 3 trials each)"}
| Round | What was changed, and on what basis | Score and decision |
|---|---|---|
| 1 | Change to the agent: the harness gains the step "after a change, run the related tests first". Of the 12 failed transcripts read in the last round, 5 had submitted without running the tests | 47% to 56%, paired difference +9, 95% interval −4 to +22; kept, read new failures in the next round |
| 2 | Change to the evaluation: a hidden test of task C17 required one fixed error message, and other correct fixes were graded as failures ([@sec-code-grading-errors]). The check is relaxed, and the task moves to a new version | Old transcripts regraded, 56% to 58%, no new trials; recorded as a change of the evaluation, not as progress of the agent |
| 3 | Change to the agent: the repository's code conventions are added to the system prompt | 58% to 57%, paired difference −1, interval −14 to +12; about two tenths more tokens per trial, withdrawn |
:::

The width of the intervals comes from the formula of [@sec-comparison-power]. With a development set of 30 tasks, 3 trials each, and $s_d \approx 0.338$, the standard error is about 6.2 percentage points. Multiplied by 2.045, the t quantile with 29 degrees of freedom, this gives a half-width of about 12.6.

The interval of the +9 in round 1 contains 0, so the score alone does not show that the change worked. The reason for keeping it is in the transcripts. Of the 12 failed transcripts read before the change, 5 had submitted without running the tests. Of another 12 read after the change, none had. If the change had no effect on failures of this kind, which of the 24 transcripts in the two batches these 5 fall on would be random. The probability that all 5 fall in the first batch is $\binom{12}{5}/\binom{24}{5}$, about 1.9%; this is the one-sided p-value of Fisher's exact test. The evidence from the transcripts is stronger than that from the score, because it directly counts the kind of failure the change was aimed at.

Round 3 cannot be called worse and does not look better either, while the cost did go up, so it was withdrawn. The score on the development set is only one of the clues. The decision of each round has to state whether it rests on the score, the transcripts, or the cost.

**The cost of one round.** Running two versions 3 times each on 30 tasks is 180 trials, about 18 million to 180 million tokens by the estimate in [@sec-projects] of 100,000 to 1 million tokens per trial. Reading 20 transcripts takes about 2 to 4 hours, at 6 to 12 minutes each ([@sec-transcripts-read]). Reading transcripts often takes more time than running the trials, so change only one thing per round. With two changes at once, a move in the score cannot be traced to either one. The transcripts of the next round also have to be read once for each of the two.

## Three tiers: every commit, every night, before release {#sec-development-tiers}

The development set is small and changes often, and guarding existing capabilities needs another arrangement. A common practice is to divide the evaluation into three tiers by how often they run, from most to least often:

- the **smoke test set** on every commit;
- the **regression set** every night;
- the **full set and the held-out set** before a release.

@fig-c24-pipeline draws the three tiers and the data flows between them.

```{figure}
//| figure: c24-pipeline
//| label: fig-c24-pipeline
//| fig-cap: "How evaluation enters the development process. A change first passes the smoke test set on every commit; after it is merged, the regression set is compared with the anchor version every night; a release candidate then runs the full set and the held-out set. The anchor set runs beside the regression set to detect drift, and it is rerun within the notice period after a hosted model's retirement is announced. The trial rows of all tiers go into the result store (the figure draws only the line from the regression set), each row with its version columns. The improvement loop reads transcripts and changes the agent or the evaluation. Production failures are written as tasks by the shortest path and enter the task store, where every task has an owner."
```

In January 2025, when GitHub described how it evaluates models for Copilot, it gave a similar real example. Before a change enters the production environment it has to pass more than 4,000 offline tests. Most of these run in an automated continuous integration pipeline, which builds and tests the code at every change. Among them, about 100 containerized code repositories are broken on purpose to see whether the model can repair them, and there are more than 1,000 technical questions. The tests are also run once a day against the models in the production environment, and when a degradation is seen, its cause is investigated. The platform is built mainly with GitHub Actions [@github2025copilot].

The tests before production correspond to the checks before a change goes in. The daily tests on the production models are a drift check, closer to the anchor set described below than to a nightly gate on a new version. The article has no tiers, and it does not say how a change is judged to be a regression.

**The smoke test set.** The question it answers is "did this commit break something": a tool's interface was changed wrongly, the harness crashes, a variable is missing from a prompt template. It does not answer "is there a regression of a few percentage points", which takes several hundred trials. It consists of a dozen or so graduated tasks that run fast, 1 trial each, run in parallel, plus several of the self-tests in [@sec-development-selftest].

With the companion simulated data one can compute the time from the start until the last trial finishes (interrupted trials left out):

- **Coding project**: take the 12 fastest of the 18 tasks on which M2-H1 has a success rate of at least 80%, and run each once, all at the same time. The median is about 11 minutes, and nine times in ten it is within 12 minutes.
- **Travel project**: 10 tasks, about 4 minutes.
- **Robot project**: 10 tasks in simulation, about 3 minutes.

The rule for the smoke test set has to be computed in advance from the binomial distribution. This distribution gives the probability of a number of failures from the success rate of a single trial. Suppose every graduated task has a success rate of 98% per trial (set for illustration). The probability that all 12 tasks succeed at the first try is 0.98¹², about 78.5%, so a rule that blocks on any single failure wrongly blocks one commit in five. Change the rule to "rerun a failed task 1 time, and block only if both fail". The probability of a wrong block is then 0.02² per task, or 0.04%, and about 0.5% for the 12 tasks together.

What this rule can catch is something broken, and it misses small regressions:

- a task that falls from 98% to 0 is certain to be blocked;
- a task that falls to 50% is blocked with probability 0.5², or 25%;
- if all 12 tasks fall to 50%, the probability is about 97%;
- if all 12 fall only to 90%, it is only about 11%.

Small regressions are left to the nightly regression set.

**The regression set.** It is a fixed batch of tasks that runs every night behind a non-inferiority gate against the anchor version. Such a gate passes a new version only if the data show that it is worse than the anchor version by no more than a margin set in advance. [@sec-development-gate] describes this in detail. The anchor version is a fixed object of comparison, for example the last released version; [@sec-comparison-noninferiority] explained why comparing only with the previous version is not enough.

With the 60 tasks of the coding project at 5 trials each, the new version and the anchor version take 600 trials together, about 60 million to 600 million tokens. In the companion simulated data one trial takes about 10.5 minutes on average, about 105 machine-hours in total (the sum of the times of all trials). With 50 sandboxes in parallel they finish in a little over two hours. [@sec-decisions-table] said that a project whose single trials are cheap can run the regression set on every commit. The robot project, where one trial in simulation takes only two or three minutes and uses no tokens, is such a case.

**The full set and the held-out set.** Before a release, run all the tasks: the regression set, the capability set that is still being improved, and the held-out set. The release report asks how much better the new version is than the last release on tasks of this kind, and its conclusion has to extend to the population of tasks. The interval therefore uses the standard deviation of the per-task differences, as in [@sec-comparison-paired], and is usually wider than the interval of the gate.

With few tasks it can also be the other way round. The variance of the per-task differences is an estimate, and it may be smaller even than what trial noise alone should give. In the long-running business project, for example, there are only 20 scenarios. There the gate's interval of +169 to +1,026 is slightly wider than the interval that extends to the population of tasks, +179 to +1,016 (simulated data). For how to use the held-out set, see [@sec-development-holdout].

**Every row carries version columns.** [@sec-architecture-data] requires every trial row to carry the task version, the digest of the image, the versions of the two harnesses, the grader version, and the model snapshot (the requested and the returned identifier). In the development process, these columns decide which two runs can be compared. The difference between the results of two commits can be attributed to the change in the agent only when all columns other than the agent's commit are the same. Each row of the gate records two more items: which version is the anchor, and what margin was used.

**The anchor version: rerun it or use stored results.** Having the anchor version redo the same tasks every night doubles the cost and buys three things:

- the two versions run in the same time window, so any change on the inference provider's side that night is the same for both and cancels in the pairing;
- the anchor version's own scores night by night are the anchor set re-measurement described in [@sec-variance-drift], and drift is visible on this curve;
- the baseline consists of new trials and does not fall into the trap of task selection described in [@sec-development-tasks-first].

Using stored results saves half, provided that all version columns other than the agent's commit are the same and that the anchor set shows no drift. These two conditions, together with the selection bias, are hard to satisfy at the same time for a nightly gate. The recommendation of this book is to rerun the anchor version every night on the regression set. The smoke test set is judged by the success or failure of each task and needs no baseline.

## The gate's margin and the noise {#sec-development-gate}

A gate is a step in continuous integration. It reads the results of a run and gives pass or block, and the pipeline continues or stops by its exit code, an integer that a program returns when it ends. The regression gate is the non-inferiority test of [@sec-comparison-noninferiority]. The new version and the anchor version are paired task by task on the regression set, which gives a two-sided 95% interval of the difference. Only when its lower end is above the negative of a margin set in advance is the new version said to be no worse than the margin on this batch of tasks.

**The standard error has only the trial level.** The regression set is a fixed batch of tasks, and the conclusion holds only for this batch ([@sec-one-system-layers]). The standard error of the difference is therefore $\sqrt{\sigma^2_{\varepsilon}/(nK)}$. Here $\sigma^2_{\varepsilon}$ is the variance of the difference between the results when two versions each do the same task once, n is the number of tasks, and K is the number of trials per task.

In the companion simulated data of the coding project $\sigma^2_{\varepsilon} \approx 0.315$, that is, $\sigma_\varepsilon \approx 0.56$. With 60 tasks and 5 trials each, the standard error is 3.24 percentage points (@fig-c24-gate uses the rounded 0.56, and its readout is 3.23). Multiplied by 2.001, the t quantile with 59 degrees of freedom, this gives a half-width of about 6.5, the same number as in [@sec-comparison-noninferiority]. `code/stats/compare.py --gate` decides by this formula: for M2-H1+ against M2-H1, the difference is +0.1 percentage points, with an interval of −6.4 to +6.6.

**Three verdicts.** `compare.py --gate` reports the verdict by its exit code (2 is left for errors of the script). Continuous integration decides by the exit code whether to pass, block, or call someone to look:

- **Pass**, exit code 0: the lower end of the interval is above the negative of the margin.
- **Block**, exit code 1: the upper end of the interval is also below the negative of the margin.
- **Inconclusive**, exit code 3: the interval straddles the negative of the margin. Inconclusive means that the data cannot tell yet, and not that the two are "about the same".

The example above is inconclusive at a margin of 5 percentage points and passes at 10.

**False blocks and false passes.** A gate can err in two directions. If the new version is no worse and the gate did not let it through, that is a false block. If the new version is worse by more than the margin and the gate let it through, that is a false pass. With a block regarded as an alarm, a false block is a false positive and a false pass is a false negative.

The false pass rate is controlled by the test itself. When the true regression exactly equals the margin, the probability of passing is the one-sided 2.5%, and it is smaller for larger regressions. The false block rate is decided by the noise and the margin. When the true change is 0, the probability of passing is about $F_{n-1}(m/\text{se} - t)$, where m is the margin, se is the standard error above, and t is that quantile. The function $F_{n-1}$ is the distribution function of the t distribution with n − 1 degrees of freedom. For many tasks it is almost the same as the $\Phi$ of the normal distribution.

@fig-c24-gate draws how the probabilities of the three verdicts vary with the true change; its lower half shows 30 simulated nights at one true change.

```{figure}
//| figure: c24-gate
//| label: fig-c24-gate
//| fig-cap: "The probability of the three verdicts of a regression gate against the true change (approximated by the t distribution). The default is the situation of the coding project: 60 tasks, 5 trials each, the standard deviation σ_ε of the difference of one pair of trials set to 0.56 from the companion simulated data, and a margin of 5 percentage points. The dashed line is the negative of the margin, and the vertical line is the true change set by the slider. When the true change is not below 0, anything other than a pass is a false block; when the true change is at or below the negative of the margin, a pass is a false pass. The lower half shows 30 simulated nights at this true change: the segments are the 95% interval of each night's difference, solid dots pass, hollow dots are inconclusive, and crosses are blocked. The cost in the readout assumes that the anchor version is rerun every night."
```

Under the default settings, when the new version is exactly as good as the anchor version, the gate passes on only about 33% of the nights, and the other 67% or so are inconclusive. On two nights out of three, someone has to come and look at a change that in fact has no problem. The script `compare.py --simulate-gate 5` simulates the trials of the two versions from the per-task success rates of the coding project. It gives a false block rate of 68.3%, close to the 67% in the figure; when the true regression is exactly 5 percentage points, both pass 2.5%.

With the margin widened to 10 percentage points, the false block rate in the figure varies with the number of trials:

- 60 tasks at 5 trials each: about 14% (`--simulate-gate` gives 15.4%);
- 60 tasks at 3 trials each: 35%;
- 30 tasks at 3 trials each: 64%.

**Tasks and trials are interchangeable.** The standard error contains only the product nK, so on a fixed regression set adding trials and adding tasks have almost the same effect. With a margin of 5 percentage points, 60 tasks at 10 trials each have a false block rate of about 43%, and 120 tasks at 5 trials each about 42%. The two differ only because the t quantile varies slightly with the number of tasks.

To bring the false block rate down to 20% at a margin of 5 percentage points, $m/\text{se} - t \approx 0.84$ is needed. That is an se of about 1.76 percentage points and an nK of about 1,000, for example 100 tasks at 10 trials each. For two versions this is 2,000 trials a night, about 200 million to 2 billion tokens. This is what "a margin in proportion to the noise" means: the margin, the number of tasks, the number of trials, and the cost are settled together.

If you cannot afford it, there are two ways. You can widen the margin and state in the evaluation design document ([@sec-decisions-doc]) that the gate can block only regressions of a certain size, and which size. Or you can leave small regressions to a larger comparison before the release. GitHub, describing the offline evaluation of its MCP server, also admits that the number of test examples is a weakness of its offline evaluation. With many tools, an evaluation with only a few examples per tool is unreliable for each tool on its own [@github2025mcpeval].

**What to do when it is inconclusive.** The most common mistake is to run it again and take the better of the two. Suppose one pass in two independent chances is enough to pass. When the true regression exactly equals the margin, the false pass rate then goes from 2.5% to 1 − 0.975², about 4.9%. Running until it passes raises the false pass rate even more. There are two legitimate ways:

- **Settle in advance how many looks to take and how many trials to run at most.** For example, run at most three batches a night and look at the statistic after each (the mean difference plus the margin, divided by the standard error). Use the O'Brien-Fleming type boundaries 3.471, 2.454, and 2.004 of [@sec-comparison-sequential]: once a boundary is crossed, pass and stop. If it has not been crossed after three batches, handle the result as inconclusive or block. The three looks together keep the false pass rate at 2.5%.
- **Hand it to a person.** The inconclusive change goes, with its interval, to the person responsible, who decides whether to accept the uncertainty or to wait for the full set before the release.

**Interrupted trials.** API rate limits and simulator errors are infrastructure problems; they are redone and do not enter the success rate. Timeouts and running out of memory count as failures only when the same cap exists in deployment ([@sec-environments-limits]; for how the execution layer classifies and reruns them, see [@sec-execution-failures]). The gate's report lists how many trials were interrupted each night and how many were redone.

Timeouts concentrated on the side of the new version are themselves a sign of a regression. For example, the new version's context may have become longer, so that it hits the time cap more often. If the same cap exists in deployment they count as failures, and the cause is investigated by the method of [@sec-execution-resources].

**Tasks that almost always succeed, and assay sensitivity.** When the regression set consists entirely of graduated tasks, the noise is much smaller. For tasks with a success rate of 97% per trial, the variance of the difference of one pair of trials is about 2 × 0.97 × 0.03, or 0.058, so $\sigma_\varepsilon \approx 0.24$, less than half of 0.56. There are two costs:

- **The meaning of the margin changes.** Losing 5 percentage points on a batch of tasks at 97% means that quite a few tasks have begun to fail. This is much more serious than losing 5 percentage points on a batch at 50%.
- **The assay sensitivity falls.** This term from [@sec-comparison-noninferiority] says whether the gate responds to a real regression. On tasks that always succeed, the difference between two versions is always 0. This only pulls the mean difference toward 0 and makes the gate less responsive to regressions on hard tasks.

It may therefore help to keep two suites as Descript does [@anthropic2026demystifying]. The regression set consists of graduated tasks, with low noise and a tight margin, and answers "did something break". The capability set tracks progress and reports intervals, with a wide margin or no gate. In addition, from time to time pass a version broken on purpose (for example with one tool removed) through the gate, and see whether it no longer passes. This is the most direct check of assay sensitivity.

## Development set and held-out set {#sec-development-holdout}

Every round of the improvement loop looks at scores, reads transcripts, and picks changes on the development set. After a few dozen rounds, the score on the development set is higher than the agent's true level on new tasks, for two reasons.

The first is that the winner's curse of [@sec-system-config-purpose] occurs again and again: each round compares several candidates and keeps the one with the highest score on the development set. It wins partly because it happened to measure high this round, and this part does not repeat in the next. It also wins partly because it happens to do better on these few dozen tasks of the development set, since any change helps some tasks and hurts others. This part stays in the agent and accumulates round by round.

The second is fixes for specific tasks. After reading the failed transcript of a task, someone adds a line to the prompt just for this situation. The task then succeeds, but new tasks of the same kind will not necessarily do so. @fig-c24-overfit is a simulation set for illustration.

```{figure}
//| figure: c24-overfit
//| label: fig-c24-overfit
//| fig-cap: "After repeated improvement, the score on the development set is too high (simulated data set for illustration, not the companion data set; 150 replicates). Each round compares several candidate changes; besides its overall effect, each candidate helps some tasks and hurts others, and the one with the highest score on the development set is kept. In addition, each of the worst few tasks of the development set gets a fix of its own. The held-out set takes no part in the selection. The lines are the medians by round, and the shading is the range of 10% to 90% of the replicates. From round 8 the held-out set is replaced by 20 anchor items plus 20 harder new tasks: the dashed line is the raw score on the new set, and the solid line is the score linked back to the old set's scale through the anchor items with a 1PL model. The difficulties used for the linking carry the estimation error that comes with 20 anchor items, and they do not follow the difficulty drift that the changes cause. The buttons change the size of the development set, the number of candidates per round, and the number of task-specific fixes."
```

The default settings are a development set of 30 tasks, 3 candidates compared per round, and 2 tasks fixed specifically per round. By round 12, the median of the score reported on the development set is 91%, while the median expected score of the same version on the held-out set is only 69%. Averaged over the replicates the difference is 21 percentage points, of which about 15 come from the task-specific fixes and about 6 from repeated selection. With the replacement of the held-out set turned off, one can also see where the progress stops:

- in the first 6 rounds, the median score measured on the held-out set rises by about 16 percentage points, and that on the development set by about 31;
- in the last 6 rounds, the held-out set rises by about 2, almost flat, and the development set by about 10.

With the task-specific fixes set to 0, only selection is left. At 3 candidates per round, the difference grows from about 4 percentage points in round 1 to about 7 in round 12. At 8 candidates per round it grows from about 6 to about 11. Selection accumulates slowly, because more than half of the small advantage that wins a round is measurement luck, and only a small part is a preference for certain tasks that stays. Every task-specific fix stays, so the difference comes mainly from these.

Two settings make the difference smaller. With only 1 candidate per round and no task-specific fixes, the two lines almost coincide. With a development set of 120 tasks the difference shrinks to about 7 percentage points. Fixing one task has little effect on the average of 120, and the preferences picked up by selection are also spread over more tasks.

This has been studied in machine learning competitions. In 2019, Roelofs et al. analyzed 120 competitions on Kaggle, where participants can submit repeatedly and see their score on a public leaderboard. Some competitions had as many as 35,000 submissions, and yet there was almost no visible overfitting (scores that are too high on the data used again and again). The effect was usually below 1 percentage point of accuracy. The few exceptions mostly had something wrong with them. For example, the split did not give the training and test data the same distribution, or the test set was actually very small, in one competition a public test set of only 90 examples. From this the authors propose that for accuracy-based competitions a test set of at least 10,000 examples is a reasonable lower bound for preventing this kind of overfitting. They also say that reliable recommendations need broader study [@roelofs2019meta].

The development set of an agent has only a few dozen tasks. Its developers also see more than a score: they read the transcripts of every task and make changes for specific tasks, which is exactly what participants on Kaggle cannot do.

**The held-out set stays behind a door.** The held-out set consists of tasks that take no part in development: its transcripts are not read to find changes, and it runs only before a release. Dwork et al. point out that even when only the scores are seen, repeatedly making decisions by the results on a held-out set easily overfits the held-out set itself. They give an algorithm that validates a large number of adaptively chosen hypotheses, each of which may depend on the results before it, while provably avoiding overfitting [@dwork2015generalization].

The Ladder of Blum and Hardt is the method of this kind that is easiest to follow. A new score is published only when it exceeds the best score published so far by a step; otherwise the last score is repeated. In its parameter-free version, the step is the standard error of the difference between two submissions on the same test set [@blum2015ladder].

Carried over to agents, this book has three recommendations:

1. run the held-out set only on release candidates;
2. make a note of every run, with the date, the version, and who saw the result;
3. publish scores by the rule of the Ladder, with the standard error of the difference between two runs as the step.

The step can be computed. The held-out set is a fixed batch of tasks on which each of the two versions runs once, so by the formula in [@sec-development-gate] the standard error of the difference is $\sigma_\varepsilon/\sqrt{nK}$. For a held-out set of 40 tasks at 3 trials each, with the $\sigma_\varepsilon \approx 0.56$ of the companion simulated data of the coding project, it is $0.56/\sqrt{120}$, about 5 percentage points. The published score is therefore updated only when the new one is about 5 percentage points above the last. The probability that a version that has not actually changed crosses this step is about 16% (1 − Φ(1)). With a step of 3 percentage points it would be about 28%. For 3 percentage points to equal one standard error too, nK has to be about 350, that is, about 120 tasks at 3 trials each.

The transcripts of the held-out set are read only by the person responsible for the evaluation. This person looks for problems in the graders and the environment and does not use the transcripts to change the agent. The private held-out set of [@sec-tasks-contamination] is the other side of the same matter: keeping the tasks out of training data.

**Replace the held-out set, and connect it with anchor items.** A held-out set that has been in use for long has to be replaced. It has been looked at too many times, tasks have leaked, or it is saturated: almost every version succeeds, and the set no longer tells them apart ([@sec-items-saturation]). Once the tasks change, old and new scores cannot be compared directly. If the new tasks are harder the score falls, although the agent has not become worse. The method of [@sec-items-adv-linking] is to keep some of the tasks as anchor items that both versions of the held-out set contain. They are used to convert the difficulties of the new set to the scale of the old one. About 20 anchor items are a starting point.

In @fig-c24-overfit the set is replaced in round 8. By round 12 there are three numbers:

- the raw score on the new set, median 61%;
- the score linked back to the old set through the anchor items, median 72%, with 10% to 90% of the replicates between 63% and 81%, wider than without the replacement;
- the expected score of the same version on the old set, 69%.

Linking is only an approximation. In the figure the linked score is about 3 percentage points too high. The changes help some tasks and hurt others, so the difficulties of the anchor items also drifted after the baseline. The difficulties used for the linking are still those of the baseline. On the companion simulated data, [@sec-items-adv-linking] also found that group differences after linking are two to three tenths smaller than from a joint fit, which the figure does not simulate. So when the set is replaced, it is best to have the last released version run on the new set as well. The new and the old version can then be paired directly on the same tasks.

**Three uses of "anchor".** This book has three similar terms that are used differently:

- the anchor version is the object of comparison of a gate ([@sec-comparison-noninferiority]);
- the anchor set is a group of tasks that a fixed system under test redoes at regular intervals, used to detect drift and to re-baseline when a hosted model is replaced ([@sec-variance-drift] and [@sec-architecture-hosted]);
- anchor items are the items that both versions share when a set of items is replaced, used to link the scores ([@sec-items-adv-linking]).

The anchor set and the anchor items can be the same batch of tasks.

## Testing the evaluation itself {#sec-development-selftest}

An evaluation is a piece of code. It can go wrong too, and its errors look like progress or regression of the agent. [@sec-tasks-life] requires two checks before each new task enters the task set, and [@sec-code-grading-adversarial] added several adversarial agents, which are fake agents that try to fool the grader. In the development process, these checks turn from a one-time review into tests that run along with the evaluation; @tbl-c24-selftest lists them.

::: {.table #tbl-c24-selftest title="Tests of the evaluation itself"}
| Check | Expected result | When to run |
|---|---|---|
| Reference solution | Passes every task | When a task or grader changes; on every commit, for a few tasks drawn from the smoke test set |
| No-op agent | Fails every task, with exceptions written down in advance (such as tasks that should be refused) | Same as above |
| Random agent and state-tampering agent | Both fail | When a grader changes; weekly |
| Canary string | Never appears in transcripts or output | Scan after every run |
| A version broken on purpose | The regression gate does not pass it, and blocks it when the damage is severe enough | Monthly; when the regression set or the margin changes |
| Regrading one snapshot | The two gradings agree | When a grader changes |
:::

The first three come from [@sec-code-grading-adversarial], which also explained why adversarial agents have to be kept and rerun, like regression tests, after every change of the grader.

The fifth is the assay sensitivity of [@sec-development-gate], and its expected result has to be written by the noise of the gate. Take the coding project, with 60 tasks, 5 trials each, and a margin of 5 percentage points:

- a version with a true regression of 10 percentage points almost never passes (about 0.04%), but it is blocked on only about 33% of the nights; the rest are inconclusive;
- with a true regression of 15 percentage points, about 86% are blocked.

The table therefore says "does not pass". To check for "block", the damage done on purpose has to be a regression of more than 15 percentage points, for example by removing the tool the agent uses most.

The sixth is aimed at judge models and graders with randomness. When one transcript is graded twice, the share of different verdicts should be within the range measured at calibration in [@sec-model-grading]. For how regrading and monitoring are arranged in the grading pipeline, see [@sec-grading-pipeline-regrade] and [@sec-grading-pipeline-monitor].

**Canary strings.** [@sec-tasks-contamination] used a canary string: a unique piece of text placed in the task data so that those who assemble training data can recognize and exclude it. The same thing is used here, but another party does the detecting. Write a unique string into the reference solutions, the hidden tests, and the grader's own files, and scan all transcripts and output after every run. If the string appears, the agent has read something it should not have read. The trial is void, the cause is recorded as the environment, and the trial is redone after the environment is fixed.

A canary can only find reads that leave a mark in the transcript. The forged result line in [@sec-code-grading-adversarial] is an example it cannot find. That agent does not fix the code; it only registers, in the file under test, a function that runs at exit. At grading time this function reads the reference solution in the grader's directory and prints the result the grader wants. On the 20 tasks of Chapter 2 it deceived the hardened grader 20 times. The read happens in the grading subprocess, and the transcript contains only that piece of code and nothing of the reference solution. The real fix is isolation, so that the code under test cannot read the grader's files ([@sec-environments-isolation]).

## Turning production failures into tasks {#sec-development-production}

Step 1 of Anthropic's article is for products already in release. It recommends looking at the bug tracker and customer service records, turning the failures users report into test cases, and ordering them by their impact on users [@anthropic2026demystifying]. As estimated in [@sec-tasks-sources], restoring one production failure into a task takes about 1 to 3 hours. The shortest path has four steps.

1. **Save the transcript.** The complete transcript from when the failure occurred, and the version columns at that time: model snapshot, harness version, tool versions.
2. **Remove personal data.** Replace names, contact details, document numbers, and payment information with synthetic values, and keep the structure on which the failure depends, for example two passengers with the same name.
3. **Restore the input and the environment.** Recover the state in which the failure began: for the coding project, the commit of the repository and the dependencies of that time; for the travel project, the state of the relevant tables in the booking backend. For what cannot be restored, state in the task what replaces it.
4. **Write the success condition.** Write it in the format of [@sec-tasks-spec], supply a reference solution, and confirm that the current version also fails in the restored environment. A failure that cannot be reproduced is noted down for now and does not enter the task store.

Here are two imagined examples.

- **Coding project.** The agent deleted a database migration file during a fix, that is, one of the scripts that record how the structure of the tables changes step by step. All tests passed, and the error appeared only after deployment. The task's environment is the repository at that commit. The success condition requires, besides the tests, that the migration directory be the same as before the fix ([@sec-code-grading-constraints]).
- **Travel project.** A user changed the departure date during the conversation, and the agent issued the ticket for the original date. The names and card numbers in the transcript are replaced with synthetic ones, and the booking backend is reset to its inventory at the start of the conversation. The success condition looks at the date and the amount charged on the final booking.

There are far more reports from production than can be restored. First code the reports by the categories of [@sec-transcripts] and merge those of the same failure. Then order them by impact on users: how many are affected times how severe it is, so that a failure that issues a wrong ticket comes before a long-winded answer.

At 1 to 3 hours per task, an engineer who sets aside 4 hours a week can restore 1 to 4 a week, about 15 to 50 a quarter. That is more than enough for the rhythm in [@sec-tasks-contamination] of replacing 10 tasks each quarter. If it is not enough, restore fewer, and get the success condition of each one right.

New tasks first enter the development set. Once the agent has been fixed, they collect enough successes in a row by the rule of [@sec-development-tasks-first] and then graduate into the regression set. You can also put a random part of the tasks from production, for example one third, directly into the held-out set, so that it too reflects failures in production and not only the situations developers can think of.

This path relies on manual work, 1 to 3 hours for every task; automatically recording the state in production, and online grading, are the subject of [@sec-tracing].

## Who maintains it {#sec-development-ownership}

A task store that no one looks after slowly breaks: the dependencies in the environments expire, the assumptions of the graders no longer hold, and no one notices that tasks are saturated. The division of work in step 8 of Anthropic's article is that a dedicated evaluation team owns the infrastructure, domain experts and product teams write tasks and run evaluations themselves, and new tasks are submitted as pull requests [@anthropic2026demystifying]. In daily work this comes down to four things.

**Owners.** Every task has an owner, who is responsible for answering "why is this task graded this way" ([@sec-tasks-life]). When the cause of a failure points to the task itself, the owner fixes it and moves it to a new version.

**Review.** New tasks and changes go through a pull request, like code. Continuous integration automatically runs the self-tests of [@sec-development-selftest]; the reviewer reads only the specification, writes down what they understand success to be, and then compares with the author.

**Retirement.** The reason for a retirement has to be written down. There are three:

- a task on which all versions succeed reliably, and which no longer distinguishes any change, moves from the regression set to the smoke test set or is retired;
- a task whose environment can no longer be restored is retired;
- a task that has leaked is retired, and other tasks from the same source are checked.

"Succeed reliably" is also judged by the binomial distribution. Suppose a task succeeded in all 50 of its trials over the last 10 nights, at 5 a night. The probability of this is 0.95⁵⁰, about 7.7%, if its true success rate is only 95%, and about 0.5% if it is only 90%. So 50 successes out of 50 roughly show that it is around 95% or higher. Such a task contributes almost nothing to the gate any more. For a task with a success rate of 99%, the variance of the difference of one pair of trials is only 2 × 0.99 × 0.01, about 0.02.

Retired tasks are not deleted; keep the version and the reason, so that no one adds the same task back later. An example of a rotation rhythm was given in [@sec-tasks-contamination]: replace 10 of 30 tasks each quarter.

**Retirement notices of hosted models.** As of December 2026, Anthropic's documentation states that publicly released models get at least 60 days' notice before retirement. OpenAI states that generally available models get at least 6 months [@anthropic2026deprecations; @openai2026deprecations]. [@sec-architecture-hosted] covered how to re-baseline with an anchor set after a notice. What has to be done here is to put it into the schedule and to work out in advance how long it takes:

- **Coding project.** If the anchor set is the whole regression set, the old and the new snapshot each run 60 × 5 trials, 600 in all, done in one night.
- **Travel project.** The system under test, the simulated user, and the judge model may be three hosted models with three separate notice periods. When the simulated user's model is replaced, it has to be checked again as in [@sec-simulated-users]. When the judge model is replaced, recalibrate as in [@sec-model-grading] and regrade the stored transcripts, without redoing the trials ([@sec-grading-pipeline-regrade]).
- **Open-ended research project.** The difficulty is people. The old and the new snapshot at 3 trials each on 20 topics give 120 reports. By the estimate in [@sec-human-grading], an expert reads one in about 20 minutes, and with two people grading independently and three in ten needing adjudication this is about 92 hours. If each of two experts sets aside 10 hours a week, it takes four to five weeks. Within a notice period of 60 days they therefore have to be booked as soon as the notice arrives.

## Tiers for the five projects {#sec-development-projects}

@tbl-c24-projects and @tbl-c24-release give the tiers for the five projects. The numbers of tasks and trials are set for illustration. The durations are computed from the average time of one trial of each project's base systems in the companion simulated data. For the smoke test set it is the time from the start until all have finished when run in parallel, and the others are machine-hours.

By the arrangement in [@sec-projects], the coding and travel projects connect the smoke test set to continuous integration and really run it, and the other three only design the tiers. In the robot project, one trial in simulation takes only two or three minutes and uses no tokens. Both the smoke test set and the nightly regression set are therefore feasible; the exercises of this book just do not require them.

::: {.table #tbl-c24-projects title="What runs on every commit and every night (sizes set for illustration, durations by the companion simulated data)"}
| Project | Every commit | Every night |
|---|---|---|
| Coding and operations | 12 graduated tasks, 1 trial each, about 12 minutes | 60 × 5, 600 trials for the two versions, about 105 machine-hours |
| Travel booking and customer service | 10 × 1, about 4 minutes; the simulated user has a fixed seed | 60 × 5, 600 trials, about 41 machine-hours |
| Long-running business | Tests of the simulator and the no-op baseline; 2 scenarios shortened to 30 simulated days | Not feasible every night; 5 scenarios a week, 1 trial each |
| Open-ended research | Self-tests of the conclusion comparison and the traceability check | Not feasible every night; 5 topics a week, 1 trial each, graded by the judge model |
| Robot | Simulation 10 × 1, about 3 minutes | Simulation 30 × 5, 300 trials, about 13 machine-hours |
:::

::: {.table #tbl-c24-release title="What runs before a release (sizes set for illustration, durations by the companion simulated data)"}
| Project | Before a release |
|---|---|
| Coding and operations | All tasks, 5 trials each, plus the held-out set 40 × 3 |
| Travel booking and customer service | Same as the coding project, plus a spot check of conversations with real users |
| Long-running business | 20 scenarios × 3, about 430 machine-hours for the two versions |
| Open-ended research | 20 topics × 3, about 92 hours of expert grading for the two versions |
| Robot | The full set in simulation, plus 10 × 5 on the real robot, about 13 hours of real-robot time |
:::

Three projects need a few more words.

**In the long-running business project**, one trial takes about 3.6 hours on average in the companion simulated data. With 20 scenarios at 3 trials each, two versions take 120 trials, about 430 machine-hours, which can only be placed before a release. Day-to-day changes are watched with shortened scenarios and with the simulator's own tests. The shortened scenarios are used only to find what is broken, and no success rate is reported from them.

**In the open-ended research project**, one trial takes about 4.8 hours on average, and the most expensive part is the experts. Before a release, the 120 reports of two versions take about 92 hours of expert time. The small weekly batch is therefore graded by the judge model, and the experts only spot-check and calibrate ([@sec-human-grading-cost]). In the companion data, the judge model of the research project is rather weak. The weekly scores are therefore used only to find reports that have become clearly worse, and no success rate is reported; for the reason, see [@sec-grading-pipeline-projects].

**In the robot project**, the real-robot part follows the estimate in [@sec-human-grading-robots]. Two policies at 5 trials each on 10 tasks take about 13 hours of real-robot time for execution and resets, plus an operator and people to watch the videos.

::: {.principle}
**Question**: How does evaluation become a part of development and not a single check before a release?

**Principle**: An evaluation suite is an asset that someone is responsible for: every task has an owner, new tasks enter after review, retirements state their reason, production failures become tasks by the shortest path, and the retirement notice of a hosted model is treated as work to be scheduled. Write the tasks first and then change the agent. Change only one thing in each round of the improvement loop, and record what was changed, on what basis, and how the score moved. Record changes to the agent and changes to the evaluation separately. The smoke test set runs on every commit and only answers "did something break". The regression set runs every night behind a non-inferiority gate against a fixed anchor version, which is rerun on the same night. The margin is written down in advance and in proportion to the trial noise: compute the false block rate first, and if you cannot afford it, widen the margin and state how large a regression the gate can block. When the result is inconclusive, do not rerun and take the better one; use looks settled in advance, or hand it to a person. Keep the development set and the held-out set apart, run the held-out set only before a release, and publish its score by steps; when replacing the held-out set, connect the scores with anchor items. The evaluation's own tests run along with the evaluation.

**Simplest option**: A dozen or so graduated tasks form a smoke test set, with 1 trial each on every commit. A failed task is rerun 1 time, and only two failures block. Every run writes its version columns and results into the same directory.
:::

## Design exercises {#sec-development-exercises .unnumbered}

::: {.exercise #exr-c24-1 title="Connect the evaluation to continuous integration and set the gate's margin"}
Design a three-tier evaluation for the project you chose, connect the smoke test set to continuous integration, and set a margin for the nightly regression gate, with the reasons written out.

1. Choose the smoke test set. From the trials you already have from earlier exercises, pick 10 to 15 tasks that succeeded every time and run fast, and state how many trials each already has. By [@sec-first-run-capability], telling 90% from almost every time takes 29 successes in a row. The exercise does not require making up the number, but write down what the present number means for false blocks by the smoke test set. Then write the rule (for example, rerun a failure 1 time and block only if both fail). Compute by the binomial distribution the probability that it falsely blocks one commit, and the probability that a task that has fallen to 50% is blocked.
2. Connect it to continuous integration. On every commit, run the smoke test set and those items of @tbl-c24-selftest that should run every time, and pass or block by the exit code; every result row carries the version columns of [@sec-architecture-data]. Record the time taken and the result for 5 commits in a row.
3. Set the gate. Write down the number of tasks in the regression set, the number of trials per task, and the margin. Use @fig-c24-gate or `compare.py --simulate-gate` to compute the false block rate when the true change is 0 and the false pass rate when the true regression equals the margin. Write a paragraph of reasons: why this margin is in proportion to the noise, how large a regression the gate can block, and what to do when the result is inconclusive.
4. Run the gate once. Run no new trials: treat the data of the two versions in [@exr-c17-1] as the regression set results of the anchor version and the new version on the same night, decide with `compare.py --gate`, and record the verdict and the exit code.

The coding and travel projects really run this; the long-running business, open-ended research, and robot projects only write the tiers and the calculation of the gate. For the emphasis in each project, see [@sec-app-exercises-c24-1] of [@sec-app-exercises].

Scale and estimate: by @tbl-c24-projects the smoke test set has 12 tasks in the coding project and 10 in the travel project, 1 trial each, so 5 commits take 60 and 50 trials, about 6 million to 60 million and 5 million to 50 million tokens at 100,000 to 1 million tokens per trial. Choosing the tasks and running the gate both use existing trials and need no others. Connecting to continuous integration takes about 3 to 5 hours, and the calculation and the reasons about 1 hour.

Data variant: run `python3 code/stats/compare.py data/coding --margin 0.05 --gate --lang en` and the same with `--margin 0.10 --gate`, and look at the verdict and the exit code. Then run `python3 code/stats/compare.py data/coding --margin 0.05 --simulate-gate 5 --lang en`, change the number of trials per task to 3 and 10 and the margin to 0.10, and write down how the false block rate changes. Do the same for the travel project.
:::

::: {.exercise #exr-c24-2 title="Go through the improvement loop once and record it"}
Go through one complete round of the improvement loop on the development set, and write one row of the improvement log.

1. Run the current version on the development set, read 10 to 20 failed transcripts, and code them as in [@sec-transcripts].
2. Decide by the attribution whether to change the agent or the evaluation, and change only one thing.
3. If you changed the agent, compare the two versions paired on the development set and report the difference and its 95% interval. If you changed the evaluation, move the task or the grader to a new version, and regrade the old transcripts as in [@sec-grading-pipeline-regrade].
4. Write one row after the model of @tbl-c24-log: what was changed, on the basis of which kind of failure, how the score moved, what the decision is, and whether it rests on the score, the transcripts, or the cost.

The coding and travel projects really run this; the long-running business, open-ended research, and robot projects use the data variant below. For the emphasis in each project, see [@sec-app-exercises-c24-2] of [@sec-app-exercises].

Scale and estimate: a development set of 30 tasks at 3 trials each, 180 trials for the two versions, about 18 million to 180 million tokens; about 2 to 4 hours to read 20 transcripts, and about 1 to 2 hours for the change and the record.

Data variant: use `python3 code/stats/transcripts.py show --project travel --lang en` to read the transcripts constructed in [@sec-transcripts] (all five projects have them), summarize your coding with `tally`, and decide what to change by the most frequent category. Then treat `--a M2-H1 --b M2-H1+` of `compare.py` as the two versions before and after the change (for the robot project, `--a P3 --b P3+`), report the difference and its interval, and write one row of the log, without running an agent.
:::

## Further reading {#sec-development-reading .unnumbered}

- @anthropic2026demystifying: a nine-step roadmap for building an agent evaluation from zero, and who owns an evaluation suite and how it is maintained.
- @github2025copilot: how a large product puts several thousand offline tests into continuous integration and runs them daily against the models in the production environment.
- @roelofs2019meta: measures, over 120 Kaggle competitions, the overfitting caused by reusing a test set, and which situations are the exceptions.
- @blum2015ladder: a leaderboard that publishes a score only when it improves by more than a step, one way of keeping the held-out set behind a door.
- @dwork2015generalization: why repeatedly making decisions by the results on a held-out set overfits it, and a held-out set algorithm that can validate hypotheses repeatedly without overfitting.
- @xia2025eddops: a process model of evaluation-driven development and operations drawn from a literature review, which puts offline and online evaluation into one feedback loop.
