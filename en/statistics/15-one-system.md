---
status: done
synopsis: "How certain a system's success rate is depends on whom the conclusion holds for. For this batch of tasks only, there is just the variation between trials; when it extends to tasks of the same kind, the differences between tasks count as well, and often make up the larger part. This chapter covers the two layers of randomness, how many trials to run per task, how to divide a fixed budget between tasks and trials, cluster-robust standard errors and the design effect when tasks come in groups, the beta-binomial model of the number of successes, and what can be concluded when trials are expensive, when results are close to 0 or 100%, and when an agent keeps state between trials."
---
# One System: How Certain Is the Result? {#sec-one-system}

::: {.case title="January 2026 · METR's time horizon: 4 hours 49 minutes, with an interval up to 20 hours"}
On January 22, 2026, METR published a note on the limitations of its time horizon metric [@metr2026clarifying]. The metric asks how long a task may take human experts for the agent still to have a 50% chance of completing it; [@sec-metrics] gives the definition. The example in the note is Claude Opus 4.5. Its 50% time horizon is about 4 hours 49 minutes, with a 95% confidence interval from 1 hour 49 minutes to 20 hours 25 minutes. The interval comes from the bootstrap. Tasks are resampled at random, and when more of the hard ones happen to be drawn, the result is lower. The program has a 2.5% chance of giving one below 1 hour 49 minutes. The author writes that they really do not know whether Claude's "true" time horizon is 3.5 hours or 6.5 hours.

The note gives several clues to why the interval is so wide:

- The paper has only about 170 tasks, because METR put quality before quantity. That number used to be enough. It has now become a problem, because long-horizon tasks that take people more than 2 hours are lacking.
- The results of each model are fitted with a logistic curve of two parameters, an S-shaped curve that describes how the success rate falls as tasks get longer. With so few tasks, at most one or two more parameters could be added. The whole analysis fits about 300,000 curves, most of them for the bootstrap intervals.
- Like the authors of most benchmarks, METR mainly writes tasks that models cannot do yet, and there may be a selection bias here.

One week later, on January 29, METR released a new version of its task set, TH1.1 [@metr2026th11]. The tasks went from 170 to 228, and the long-horizon tasks that take people more than 8 hours went from 14 to 31. The interval became narrower, as the ratio of its upper end to the point estimate shows:

- According to this January announcement, the ratio for Opus 4.5 was 4.4 on the old task set and 2.3 on the new one. (The numbers in the earlier note give about 4.2 for the old one.) The announcement also says that the changes in the estimates come mainly from the changes to the task set and from random variation in the trials.
- On March 3, METR's time horizon page recorded the correction of a regularization error that affected the measurements. (Regularization limits the size of the parameters when a curve is fitted.) The results files linked from the page give the corrected values for Opus 4.5. They are 246.8 minutes (104.3 to 821.6) on the old task set and 293.0 minutes (161.7 to 623.7) on the new one. The upper ends are 3.3 and 2.1 times the point estimate [@metr2026timehorizons].

METR writes that these intervals are still wide and that it is still adding long-horizon tasks. Of the 31 long-horizon tasks, only 5 have a measured human completion time.
:::

The number 4 hours 49 minutes says little by itself. What is useful is its interval, and why the interval is wide. METR's later report states that the interval comes from a hierarchical bootstrap over two levels, task families and trials [@metr2026ai]. It resamples "which tasks happened to be used this time", and also "what results each task happened to give". TH1.1 narrowed the interval by adding tasks, above all long-horizon tasks close to the limit of what the models can do, and not by running the existing tasks more times.

Any team that reports the success rate of its own system faces the same two layers of randomness. This chapter answers two questions. How certain is the number at hand? And should the next budget go to writing more tasks or to running more trials on each task? The answer depends on four things: whom the conclusion holds for, which layer of variation is larger, the ratio of the two costs, and whether the tasks are independent. How to compute an interval for one success rate was covered in [@sec-intervals]. This chapter covers what determines the interval, and how to use it to allocate a budget before an evaluation.

## Two layers of randomness: whom the conclusion holds for {#sec-one-system-layers}

In [@sec-intervals-estimate], the coding project of the companion simulated data was used to tell two true values apart. The system under test M1-H1 ran 5 trials on each of 60 tasks, and leaving out infrastructure errors its success rate is 64.0%. The average success probability on these 60 tasks is 60.4%, and the population average over tasks of the same kind is 63.9%. The two true values correspond to two kinds of conclusion. One is "the success rate of M1-H1 on these 60 tasks"; the other is "the success rate of M1-H1 on tasks of this kind". Their intervals differ in width, because they have to include different sources of randomness.

The first layer of randomness is within a task. When the same task is done twice, the model's sampling, what the tools return, and the timing of the environment may all differ, and so the result differs. The second layer is between tasks. These 60 tasks are only a part of the tasks of the same kind that could be written, and with another batch of tasks the success rate would change too.

Each layer has a variance, in the notation of [@sec-intervals-adv-twolevel]. The first symbol, $\sigma^2_{\text{task}}$, is the variance between tasks of their true success probabilities; it is large when some tasks are hard and others easy. The second, $\sigma^2_{\text{within}}$, is the variance of a single trial within the same task (the average of $p_t(1-p_t)$ over tasks, where $p_t$ is the true success probability of task t). It is larger when a repeated trial is less predictable. With n tasks and k trials per task:

- When the conclusion holds for this batch of tasks only, the tasks are fixed and the variance has only the trial layer: $\sigma^2_{\text{within}}/(nk)$. It shrinks as the total number of trials, nk, grows.
- When the conclusion extends to tasks of the same kind, the tasks are random too, and the variance is that of @eq-c14-var, $\sigma^2_{\text{task}}/n + \sigma^2_{\text{within}}/(nk)$. The added first term shrinks only as the number of tasks n grows.

In the companion simulated data, `code/stats/allocation.py` estimates $\sigma^2_{\text{task}} = 0.079$ and $\sigma^2_{\text{within}} = 0.153$ from the trials of M1-H1. By the normal approximation, the 95% intervals for the two kinds of conclusion are:

- For a conclusion about these 60 tasks only, plus or minus 4.4 percentage points, or 59.6% to 68.4%. It is about the average over these 60 tasks, 60.4%. This time it also covers the population's 63.9%, but it guarantees nothing about the population.
- Extended to tasks of the same kind, plus or minus 8.4 points, nearly twice as wide.

The widths here use the normal approximation, for planning. The t interval that [@sec-intervals-unit] computed for the data at hand is 55.4% to 72.6%, slightly wider.

```{figure}
//| figure: c15-layers
//| label: fig-c15-layers
//| fig-cap: "The layers of randomness behind one success rate. Top row: the population of tasks of the same kind, divided into groups (repositories, domains, or scenes). Middle row: the tasks in the evaluation. Bottom row: the trials of each task, filled for a success. Choose what the conclusion is about to see which layers are random and which term each adds to the variance. The widths in the readout come from M1-H1 in the coding project of the companion simulated data (`code/stats/allocation.py`); the clustered case uses the t distribution with 11 degrees of freedom."
```

Drawing a conclusion about this batch of tasks only is not always laziness. In several situations it is exactly the question to be answered:

- a fixed set of regression tests, where every release uses the same tasks and the question is whether this release does worse on them than the last;
- the acceptance tasks written into a contract;
- the score of a benchmark itself, where the question is "how much did it score on SWE-bench Verified" and not "how much can it do across all bug-fixing work".

Conversely, the result of an evaluation may have to predict how the system will do on new tasks after release. Then the conclusion has to extend, and the variance between tasks has to be included. The report has to state which of the two it is.

Extending to tasks of the same kind also hides an assumption. Statistical generalization requires that the tasks were drawn at random from the population, while most task sets are picked and written by people. Those who pick have preferences, those who write have habits, and METR itself mentions that it tends to write tasks that models cannot do yet. Treating such a task set as a random sample is a modeling assumption, not a fact. The "tasks of the same kind" to which the interval extends are really "tasks picked and written by the same people in the same way". They are not necessarily the tasks actually met in production.

Going from such tasks to production is the extrapolation inference of [@sec-validity]. It rests on the design of the task distribution ([@sec-tasks]), and the interval cannot help with it. One sentence in the report, "we treat these tasks as a random draw from such and such a source", tells the reader what the interval presupposes.

There is also a case in between, where the pool of tasks is finite. For example, 100 tasks are drawn for an evaluation from an internal library of 500, and the conclusion is about these 500 tasks. The task term then has to be multiplied by the finite population correction, $1 - n/N$, where n is the number of tasks drawn and N the size of the library. The larger the share drawn, the smaller the task term. When all are drawn it vanishes, which takes us back to the case of "this batch of tasks only". The advanced section gives the derivation.

The third layer in the figure is the groups of tasks. The 60 tasks of the coding project come from 12 code repositories. The tasks of the travel project belong to 6 business domains, and those of the robot project to 6 scenes. Tasks in one group share an environment and habits, and their results get better or worse together. If these groups are themselves a sample, for example because the conclusion is to extend to other repositories, the group is a third layer of randomness. The variance then gains one more term, which [@sec-one-system-clusters] deals with.

## How many trials per task {#sec-one-system-trials}

When the conclusion is to extend to tasks of the same kind, more trials help only so far, because they shrink only the second term of the variance. As the number of trials goes from 1 to infinity, the second term falls from $\sigma^2_{\text{within}}/n$ to 0, and the first term, $\sigma^2_{\text{task}}/n$, stays exactly as it was. The interval therefore has a floor, set by the differences between tasks and the number of tasks. No number of trials gets below it.

Take the 60 tasks of M1-H1 in the companion simulated data. By the normal approximation, the half-width of the 95% interval changes with the number of trials per task as follows:

- 1 trial: plus or minus 12.2 percentage points;
- 3 trials: 9.2;
- 5 trials: 8.4;
- 10 trials: 7.8;
- infinitely many: 7.1.

Going from 1 to 3 narrows it by 3 points, going from 5 to 10 by only 0.6, and from 10 to infinitely many only 0.7 is left in all. Halving the interval, to plus or minus 4.2, cannot be done by adding trials alone, because the floor is 7.1. Staying at 5 trials, the number of tasks has to rise to 240, that is, 4 times as many. The half-width of the interval is inversely proportional to the square root of the number of tasks, so halving the width always takes four times the tasks.

```{figure}
//| figure: c15-width
//| label: fig-c15-width
//| fig-cap: "The half-width of the interval against the number of tasks (log scale) and the number of trials per task, with the two variances estimated from the trials of each project's first system. The shaded band is the 95% range of the 5-trial curve under a bootstrap over tasks. The hollow points come from resampling tasks with replacement from the data at hand and taking the first k trials of each, and exist only up to the number of tasks at hand. The dashed line is the floor with infinitely many trials. Companion simulated data."
```

When can adding trials alone halve the interval? A condition can be worked out: with the number of tasks fixed and k trials per task at present, it can if and only if $\rho < 1/(3k+1)$. Here $\rho = \sigma^2_{\text{task}}/(\sigma^2_{\text{task}} + \sigma^2_{\text{within}})$ is the correlation between two trials of the same task introduced in [@sec-intervals]. It is called the intraclass correlation, and it is also the share of the variance of a single trial that comes from differences between tasks. With 1 trial per task at present, the condition is $\rho < 0.25$; with 3 it is 0.1, and with 5 it is 0.0625.

This condition is hard to meet. In the companion simulated data, counting the improved versions too, the values of $\rho$ for the systems of each project are:

- coding, 0.34 to 0.46;
- travel, 0.28 to 0.39;
- robot, 0.24 to 0.34;
- open-ended research, 0.38 to 0.61;
- long-running business, 0.47 to 0.86.

None meets the condition for 3 or 5 trials per task. Only the 0.24 of the robot's improved version P3+ (standard error 0.09) is just below the 0.25 for 1 trial. This is not a peculiarity of simulated data. As long as tasks differ clearly in difficulty, so that some can almost always be done and some almost never, $\rho$ will not be small.

Why, then, run several trials per task at all? There are three reasons, all with little or nothing to do with the width of the interval:

1. With only one trial the differences between tasks cannot be separated from the variation between trials. Then $\rho$ cannot be estimated, and there is nothing to plan the next evaluation with. At least some of the tasks need two or more trials, which the decision table in [@sec-decisions] also requires.
2. The consistency metrics of [@sec-metrics], such as the proportion of tasks on which all k trials succeed, must have several trials per task to be computed at all.
3. The pattern of successes and failures over the trials of each task is a clue for finding bad tasks. When one task fails all five times, and the other systems fail it every time too, the problem is most likely in the task itself ([@sec-tasks]).

The two variances are themselves estimates, and not very precise ones. The script `allocation.py` uses a one-way random-effects analysis of variance. This method splits the total variation into a part between tasks and a part within tasks, and allows the tasks to have different numbers of valid trials. The standard errors come from a bootstrap over tasks: tasks are drawn with replacement, and the trials of a task come along as a whole.

For M1-H1, $\sigma^2_{\text{task}}$ is 0.079, with a 95% range of about 0.05 to 0.11 from the bootstrap of `allocation.py`; $\rho$ is 0.34, with a standard error of 0.06. Open-ended research has only 20 questions, and the variance between questions for M1-H1 is 0.40 with a standard error of 0.18, almost half of the estimate. Whether estimates this rough are good enough to allocate a budget is a question for the next section.

Another way to read the interval is the effective sample size: how many mutually independent trials these trials are worth. For k trials of the same task, the variance of the number of successes is $1 + (k-1)\rho$ times that of k independent trials. This factor is called the design effect. Here it is the design effect at the level of trials; [@sec-one-system-clusters] will meet it again at the level of groups of tasks. With 5 trials per task and $\rho = 0.34$, the factor for M1-H1 is 2.36: 300 trials give only as much information as about 127 mutually independent trials. The effective number of tasks in [@sec-intervals-adv-neff] (119 for M1-H1) is the same quantity, computed there directly from the sample variance and multiplied by a small-sample factor.

## A fixed budget: dividing it between tasks and trials {#sec-one-system-budget}

The previous section fixed the number of tasks and asked whether more trials help. The practical question is often another one: there is a budget, it can pay for more tasks or for more trials, and what is the best way to divide it? The answer depends on the ratio of two costs.

- The cost of one trial is mainly tokens and running time. By the estimates of [@sec-projects], one trial in the coding and travel projects takes 100,000 to 1 million tokens.
- The cost of one more task is writing it, reviewing it, and building its environment. By the estimates of [@sec-tasks], writing a task oneself takes about half an hour to an hour. Having a domain expert write it, and then reviewing it, takes several hours. A new task also needs a pilot, and the reviewer has to read its transcripts.

Write the extra cost of one more task as c times the cost of one trial. For example, c = 10 means that one more task costs as much as 10 trials. The budget B is measured in units of the cost of one trial as well. Then n tasks with k trials each spend $n(c + k)$.

For the same money, the number of trials per task that makes the variance smallest is

$$
k^\ast = \sqrt{\frac{c\,\sigma^2_{\text{within}}}{\sigma^2_{\text{task}}}} = \sqrt{\frac{c\,(1-\rho)}{\rho}}.
$$ {#eq-c15-kopt}

Here c is the cost ratio described above, $\sigma^2_{\text{within}}$ is the variance between trials, and $\sigma^2_{\text{task}}$ is the variance between tasks. The second equality writes the ratio of the two variances with $\rho$. What it says is intuitive. The more expensive a task (large c), the more trials should be run on each. The more the tasks differ (large $\rho$), the more of the money should go to writing tasks. The budget is not in the formula: it decides only the number of tasks and does not change how many trials each task should get.

This result has long been in textbooks on two-stage sampling. Snijders writes it for multilevel designs and points out that the optimal sample size within a group does not depend on the budget [@snijders2001sampling].

The formula gives a continuous value. In practice it has to be an integer, and the number of tasks the budget can buy also has to be rounded down: $n = \lfloor B/(c+k) \rfloor$. Both `allocation.py` and @fig-c15-alloc go through every integer k and take the one with the narrowest interval. Take the two variances of M1-H1 as an example. Suppose that one more task costs as much as 10 trials (a ratio set for illustration) and that the budget is 900:

- 1 trial per task buys 81 tasks, for a half-width of plus or minus 10.5 percentage points;
- 2 trials, 75 tasks, 9.0;
- 3 trials, 69 tasks, 8.5;
- 5 trials, 60 tasks, 8.4, the narrowest;
- 10 trials, 45 tasks, back to 9.0.

The continuous approximation is $k^\ast = 4.40$, close to the 5 trials found by checking every integer.

```{figure}
//| figure: c15-alloc
//| label: fig-c15-alloc
//| fig-cap: "Allocation under a fixed budget. In the upper chart the horizontal axis is the number of trials per task and the vertical axis is the number of tasks, both on a log scale. The gray lines join designs with the same half-width, labeled in percentage points; the teal curve is the designs that spend the whole budget, and the dot is the narrowest design found by checking every integer. The magenta curve is the designs with half that half-width; it levels off on the right, and with fewer tasks than this level no number of trials reaches it. Where the horizontal dashed line from the dot meets the magenta curve, adding trials alone can halve the interval. The lower chart is the half-width for each integer k within the budget. Drag the two variances, the cost of a task, and the budget. The defaults are the estimates for M1-H1 in the coding project of the companion simulated data."
```

The ratio of the two costs changes the answer. When the tasks are already written and one more costs almost nothing (c = 0), the optimum is 1 trial per task. The same budget of 900 then buys 900 tasks, for a half-width of plus or minus 3.1.

The 1,800 trials of [@sec-agent-vs-model] are 3 models, 2 harnesses, and 60 tasks with 5 trials each, or 300 trials per system. If 300 written tasks of the same kind were already at hand, the same 300 trials could be divided differently. With 1 trial on each of 300 tasks the half-width is plus or minus 5.5, and with 2 on each of 150 it is 6.3. With 3 on each of 100 it is 7.1, and with 5 on each of 60 it is 8.4. In that situation 5 trials per task is waste. But with only 1 trial on every task $\rho$ cannot be estimated, and the compromise is to run a second trial on 30 to 60 of them.

Conversely, when tasks are expensive, each should get more trials. With c = 40 and a budget of 2,500, the optimum is 9 trials per task on 51 tasks.

Will inaccurate variance estimates lead the allocation astray? Only slightly. The tasks of M1-H1 were resampled 1,000 times by the bootstrap, and each time the two variances were estimated again and the optimal integer k was found again. With c = 10 and a budget of 900, more than nine in ten resamples give 4 or 5. More important, the width is not sensitive to k. If 4 trials are used whatever the resample, the interval is on average only 0.4% wider than that resample's own optimal design. With 3 trials it is 2.0% wider, and with 2 trials 7.2% wider. The curve is flat near the optimum (lower chart of @fig-c15-alloc), so rough variance estimates are good enough for choosing the number of trials.

By the same calculation, the optimum is 2 or 3 trials when a task costs only 3 trials, and 6 to 9 when it costs 30. The widths of these designs are almost the same. Now take a wider range, with $\rho$ between 0.3 and 0.45 and the budget still 900. With c between 5 and 10, the optimum falls at 3 to 5 trials; at c = 20 it can reach 8. For every whole number c from 5 to 20, the best choice among 3 to 5 trials is at most 1.5% wider than the optimum. This is where the simplest option of this chapter comes from.

The long-running business project is exactly the opposite case: scenarios are cheap, trials are expensive, and the scenarios differ a lot. In the companion simulated data, M2-H1 has a between-scenario variance of about 2.08 million and a between-seed variance of about 1.62 million (figures already used in [@sec-decisions]). This gives $\rho = 0.56$; for M1-H1 it reaches 0.86. A new scenario is only a set of configuration parameters and costs almost nothing to generate. One trial, on the other hand, takes 1 to 10 million tokens, and 10 million to more than 100 million in the full version. So c is far below 1.

Take c = 0.5 (set for illustration): the optimum is 1 seed per scenario. The budget of 20 scenarios with 3 seeds each can instead pay for 46 scenarios with 1 seed each. The full width of the 95% interval for the final funds of M2-H1 then falls from about 1,420 to about 1,110. The full width is the difference between the two ends, not the half-width after the plus or minus sign. Some of the scenarios still need two or more seeds, for the reason given in the previous section. When two versions are compared, the seeds also have to be shared between the systems; [@sec-comparison] covers paired designs.

Finally, how much budget does it take to halve the interval? Under the optimal allocation, four times as much. The variance is inversely proportional to the budget, and the optimal k does not change with it. So the way to do it is to multiply the number of tasks by 4 at the same k.

Whether adding trials alone can do it depends on the optimum itself. It can be shown that under the optimal allocation, adding trials alone can halve the interval if and only if $\sigma^2_{\text{within}}/\sigma^2_{\text{task}} > 9c$. That happens when a task costs hardly more than a trial and the tasks hardly differ. In @fig-c15-alloc, drag the between-task variance to 0.01, the variance of a single trial to 0.2, and the cost of a task to 1. The optimum is then 4 trials per task on 180 tasks. Adding trials alone would take 40 trials per task and 8.2 times the original budget, against 4 times for adding tasks alone. Even where it is possible, adding trials alone costs more.

## Grouped tasks: cluster-robust standard errors {#sec-one-system-clusters}

Tasks in one group tend to do well or badly together. Tasks in the same code repository share a build system, a coding style, and testing habits; when a dependency of a repository breaks, all its tasks fail together. In the travel project, tasks in the same business domain share a set of interfaces and the policies on refunds and changes. In the robot project, tasks in the same scene share the lighting and the layout of the furniture.

Treating such tasks as mutually independent makes the standard error too small and the interval too narrow. In the case at the start of [@sec-intervals], Miller reported an example of questions grouped by passage. The standard error computed by group is 3.05 times the one computed with each question as independent [@miller2024adding].

How much too small is measured by the design effect. Kish's definition is a ratio: the actual variance of a sample, divided by the variance of a simple random sample of the same size [@cameron2015practitioner]. A ratio of 2 means that the tasks give only as much information as half as many independent ones. With G groups of m tasks each,

$$
\text{design effect} = 1 + (m - 1)\,\rho_{\text{group}},
$$ {#eq-c15-deff}

where $\rho_{\text{group}}$ is the correlation between the success rates of two tasks in the same group [@snijders2001sampling]. At 0, being in the same group makes no difference; the closer it is to 1, the more the tasks of a group behave like one task. The more tasks per group and the larger the correlation, the larger the design effect.

This is the same formula as the $1 + (k-1)\rho$ at the level of trials in [@sec-one-system-trials], only moved up one level. There, the several trials of one task are correlated; here, the several tasks of one group are. To avoid confusion, the correlation at the group level is written $\rho_{\text{group}}$. When the groups differ in size, $m - 1$ has to be replaced. Divide the variance of the group sizes by the average group size, and add the average group size minus 1 [@cameron2015practitioner]. So the more uneven the groups, the larger the design effect.

The 60 tasks of the coding project are in 12 repositories, 5 per group on average. If $\rho_{\text{group}} = 0.25$, the design effect is 2 and the standard error has to be multiplied by $\sqrt 2 = 1.41$. If the same 60 tasks came from 30 repositories with 2 each, the design effect would be only 1.25. Using more sources and taking fewer tasks from each when the task set is designed works better than a correction afterward.

The correction afterward is the cluster-robust standard error, which treats one group as one observation. It is computed in three steps:

1. Within each group, add up the differences between the tasks' success rates and the overall mean. This gives G group sums.
2. Compute the variance from these G group sums and multiply it by the small-sample correction $G/(G-1)$.
3. For the interval, use the t distribution with $G - 1$ degrees of freedom [@cameron2015practitioner].

For every system, `allocation.py` prints both standard errors and the ratio of their squares, which is the estimated design effect. The results in the companion simulated data are plotted in @fig-c15-cluster, and for most systems the design effect is above 1:

- coding project, 12 repositories: from 0.90 to 2.06 for the 7 systems, 5 of them above 1;
- travel project, only 6 domains: all 7 systems above 1, from 1.43 to 3.31;
- robot project, 6 scenes: from 0.78 to 1.52.

For M2-H1 in the travel project, the 95% interval is 34.9% to 52.5% with tasks as independent and 23.2% to 64.2% clustered by domain.

```{figure}
//| figure: c15-cluster
//| label: fig-c15-cluster
//| fig-cap: "The 95% interval of each system's success rate, computed in two ways: gray treats the tasks as mutually independent (t distribution, degrees of freedom the number of tasks minus one), teal clusters by group (t distribution, degrees of freedom the number of groups minus one). Each row gives the estimated design effect. Within one project the design effect jumps from system to system, partly because there are too few groups and the cluster-robust standard error itself is poorly estimated. Companion simulated data."
```

Within one project and one grouping, the design effect jumps between 0.9 and 2, which is itself a warning. With only 6 or 12 groups, the cluster-robust standard error is estimated from only 6 or 12 numbers, and is very unstable itself.

The survey by Cameron and Miller says that with few groups, tests based on cluster-robust standard errors reject too often and the intervals are too narrow. A nominal 5% test may in fact reject up to 10% of the time. There is no clear line for how many groups count as few, and the more the better. For the panel data they discuss (the same units observed at several points in time), the current consensus is that 50 groups are enough [@cameron2015practitioner].

A constructed example in @fig-c15-groups looks at this. Sixty tasks are divided evenly into G groups, groups and tasks each carry a random difficulty, each task gets 5 trials, and the evaluation is simulated 2,000 times.

- With 12 groups, the true design effect is about 2.25. Treating the tasks as mutually independent gives a standard error whose median is only 67% of the true value. Only 81.5% of the 95% intervals then cover the population success rate. The median of the cluster-robust standard error is close to the true value, and with the t distribution on 11 degrees of freedom the coverage returns to 94.4%. In one evaluation in ten, however, it comes out below 74% of the true value.
- With 6 groups, the coverage of the independent calculation drops to 68.0%, and that of the clustered one is still 93.5%. But in one evaluation in ten the cluster-robust standard error is below 58% of the true value.

In this example the groups are of equal size and only one mean has to be estimated, so the t distribution can make up for it. With fewer groups of uneven size, it may not. In the simulations that Cameron and Miller summarize, the rejection rate is still too high, even with $G - 1$ degrees of freedom [@cameron2015practitioner].

```{figure}
//| figure: c15-groups
//| label: fig-c15-groups
//| fig-cap: "The cluster-robust standard error with few groups, a constructed example: 60 tasks divided evenly into groups, with standard deviations of 1.2 for the group effect and 1.3 for the task effect on the logit scale, 5 trials per task, and 2,000 simulations. The two histograms are the distributions of the two standard errors divided by the true standard error; 1 means the estimate is exactly right. Switch the number of groups to see how much too small the independent standard error is and how widely the cluster-robust one is spread."
```

Whether to cluster goes back to the question of [@sec-one-system-layers]: are the groups random?

- If a travel product supports only these 6 domains and the conclusion is only about these 6, the domains are fixed. There is no need to cluster by domain, and the tasks are still treated as sampled within the domains.
- If a coding agent is to be used on new repositories, the repository is the unit of sampling and clustering is required.

If the decision is to cluster and there are fewer than 20 groups, give both intervals in the report and state the number of groups. Read the clustered interval as a rough estimate. The Bayesian methods that model the groups, mentioned in [@sec-intervals-small], are another way [@bowyer2025position].

## Success counts spread more than the binomial distribution {#sec-one-system-betabinom}

That tasks differ in difficulty can be seen directly in the distribution of the number of successes. If all tasks had the same success probability, the number of successes in 5 trials of a task would follow a binomial distribution. Most tasks would sit in the middle, and 5 successes in 5 or 5 failures in 5 would both be rare. In the companion simulated data, 52 tasks of M1-H1 have all 5 trials done, with a success rate of 64%. The expectation of the binomial distribution is far from what happened:

- tasks that succeed all 5 times: about 5.5 expected, 15 in fact;
- tasks that fail all 5 times: about 0.3 expected, 3 in fact;
- tasks that succeed 3 times: about 17.7 expected, 6 in fact.

The numbers of successes crowd toward the two ends and are much more spread out than the binomial distribution, which is called overdispersion.

```{figure}
//| figure: c15-overdisp
//| label: fig-c15-overdisp
//| fig-cap: "Tasks with all 5 trials done, counted by number of successes (gray bars), against the expectations of two models: the binomial model (hollow dots, all tasks have the same success probability) and the beta-binomial model (solid dots, the success probabilities of the tasks follow a beta distribution, fitted by maximum likelihood). The vertical lines are the 95% range of each count when data of the same size are generated from the fitted model. Companion simulated data."
```

The standard model for this is the beta-binomial distribution. It has two steps. First, each task draws a success probability $p_t$ from a beta distribution, a distribution of adjustable shape over the values from 0 to 1. Then k trials are done with this $p_t$, and the number of successes follows a binomial distribution. The beta distribution has two parameters, $\alpha$ and $\beta$, which can be rewritten as the mean $\mu$ and $\rho = 1/(\alpha + \beta + 1)$. This $\rho$ is exactly the correlation between two trials of the same task, and the variance of the number of successes is $1 + (k-1)\rho$ times that of the binomial distribution.

Fitting by maximum likelihood means finding the parameters under which these data are most likely to appear. The data of M1-H1 give Beta(1.32, 0.74), with a mean of 64.1% and $\rho = 0.33$, almost the same as the 0.34 from the analysis of variance. The variance of the number of successes is about 2.3 times that of the binomial distribution. The model predicts 15.5 tasks with 5 successes in 5 and 4.1 with none, in agreement with the actual 15 and 3.

The other two projects look the same. For M1-H1 in the travel project, 10 tasks succeed all 5 times, where the binomial model predicts only 0.7; for P1 in the robot project it is 5 against 0.7.

This model has three uses:

1. It checks the variance estimates. Under the beta-binomial model the variance of the average success rate is exactly @eq-c14-var, only with the shape of a distribution added. The analysis of variance in `allocation.py` and the beta-binomial fit should therefore give similar values of $\rho$. When the two are far apart, it is worth checking the data for unusual tasks.
2. It links the proportion of tasks on which all k trials succeed, from [@sec-metrics], to the success rate. The binomial model puts the probability of 5 successes in 5 at $0.641^5$, about 11%. The beta-binomial model puts it at the average of $p_t^5$ over the beta distribution, about 30%. The actual value is 29%. Working out the proportion of all k successes from the average success rate understates consistency by a wide margin.
3. It is the basis for modeling groups in small samples. Bowyer et al. argue against intervals based on the central limit theorem when tasks are few. In their simulations, only the Bayesian method based on a grouped beta-binomial model reached the nominal coverage [@bowyer2025position].

The tasks most worth looking at in the figure are often those at the two ends. For M1-H1 in the travel project, 13 tasks fail all 5 times, where the binomial model predicts only 3.7 and the beta-binomial model 14.0. The good fit means that this many complete failures is not abnormal, because the difficulty of the tasks is spread this widely to begin with.

Even so, every task that fails completely is worth opening its transcripts for. It may be that the system cannot do it, or the task itself may be defective. A defective task has to be repaired or removed from the task set, and cannot be counted in the success rate ([@sec-tasks]; for the analysis of single tasks see [@sec-items]). Conversely, some counts cannot be explained even by the beta-binomial model, for example far more complete failures than it predicts. This often means that a small batch of bad tasks is mixed in.

For projects with success-or-failure outcomes, `allocation.py` fits the beta-binomial model and lists the actual distribution of the number of successes beside the expectations of the two models. It also gives a likelihood ratio test, which compares how likely the data are under the beta-binomial model and under the binomial model. For M1-H1 the likelihood ratio is 40.8, and the binomial model is clearly rejected. In practice this test almost always rejects. Its use is not as a test but as a reminder. As long as tasks differ in difficulty, all the trials cannot be treated as independent draws from one binomial distribution.

## When trials are expensive: what a few trials can show {#sec-one-system-expensive}

With real robots and with the full version of the long-running business, the price of one trial is counted in hours. One design for the real-robot part was estimated in [@sec-human-grading]: 3 policies, each with 5 trials on each of 10 tasks, take about 20 hours on the real robot. In the full version of the long-running business, 20 scenarios with 3 seeds each are 60 trials. At 10 million to more than 100 million tokens per trial, that is 600 million to more than 6 billion tokens. What an evaluation of this size can show has to be worked out in advance.

Start with the success rate of one system. Take 10 tasks with 5 trials each, a success rate near 60%, and $\rho$ set to the 0.34 of the robot project in the companion simulated data. The normal approximation of @eq-c14-var gives a 95% interval of about plus or minus 21 percentage points. With only 10 tasks, the t distribution with 9 degrees of freedom makes it about plus or minus 24. Such an evaluation can separate policies at 30% and 80%, but not policies at 60% and 70%. A "3/5" on a single task shows almost nothing; what supports a conclusion is the summary over tasks.

The table below gives the thresholds for several common statements after a few trials, assuming that the trials are mutually independent and that all of them together form one proportion. "At least some value" looks at one side only, and so uses the one-sided 95% lower bound. If the true success rate is in fact lower, such a bound is wrong at most 5% of the time. The table uses the exact (Clopper-Pearson) lower bound, whose coverage is never below the nominal value at any true success rate. The Wilson interval is not used here. When a proportion has only 0 to 2 failures and the true success rate is close to 100%, its coverage may fall below the nominal 95% (the coverage figure in [@sec-intervals-binomial]).

::: {.table #tbl-c15-few title="What a few trials can support (mutually independent trials, one-sided 95% exact lower bound)"}
| The statement | What it takes |
|---|---|
| The system can sometimes complete tasks of this kind | One success is enough, but it says nothing about the success rate |
| The success rate is at least 80% | 10 successes in 10 are not enough (lower bound 74.1%); 14 in 14 (lower bound 80.7%); at most 2 failures in 30 (lower bound 80.5%) |
| The success rate is at least 90% | 28 successes in 28 are not enough (lower bound 89.9%); 29 in 29 (lower bound 90.2%); with 1 failure it takes 46 trials (lower bound 90.1%) |
| The success rate is near some value, with an error of plus or minus 10 percentage points | About 100 independent trials when the success rate is near 50%; several trials of one task are not independent, so convert to a number of tasks by @eq-c14-var |
| A certain failure rarely happens | If it has never been seen, only an upper bound can be reported; for the number of trials needed see [@sec-intervals-small] |
:::

In an expensive project, the "mutually independent trials" of the table can sometimes be achieved by design, depending on whether a new task can be generated each time.

The long-running business can do it. When every trial generates a new scenario, every trial is an instance newly drawn from the task distribution. This corresponds to c close to 0 in [@sec-one-system-budget]: with 1 trial per instance the interval is narrowest. Over the population, the number of successes follows a binomial distribution, and a binomial interval can take the number of trials directly as its sample size. The price is that consistency on the same instance cannot be seen, so a few instances still have to be repeated several times.

The robot project is different: its task configurations are a fixed batch. Each trial only randomizes the placement of the objects and the starting position of the robot within a configuration. This removes only part of the correlation. The trials of one task are still correlated through the task itself, and in the companion simulated data $\rho$ is still 0.34 for P1. The interval still has to be computed by task, or the share of the variance between tasks has to be checked first. Trials on a real robot can neither be seeded nor saved as snapshots, so only randomizing and blocking are left. Test the different policies in turn within the same period, and record conditions such as the lighting and the battery level ([@sec-environments]).

**When results are close to 0 or 100%.** The interval cannot use the normal approximation, as [@sec-intervals-binomial] explained. Follow the rule of [@sec-intervals]:

- With several trials per task, use the Wilson interval with the number of tasks as the sample size.
- When there are only 0 to 2 successes or failures, report the exact interval or a one-sided upper bound. With several trials per task, the count is converted as the average success rate times the number of tasks, and need not be an integer.

What has to be added here concerns the estimates of the two variances. When the success rate is close to its ceiling, most tasks succeed every time and the differences between tasks can hardly be seen. The $\sigma^2_{\text{task}}$ estimated by the analysis of variance is then often 0. Imagine a system with an average success rate of 97% and an actual $\rho$ between tasks of 0.3, evaluated on 30 tasks with 3 trials each. In simulation, 55% of such evaluations estimate $\sigma^2_{\text{task}} = 0$, and in 13% every trial succeeds. Planning with 0, @eq-c15-kopt would recommend infinitely many trials per task and as few tasks as possible, which is almost certainly wrong. In this situation `allocation.py` prints a warning and plans with the 90% quantile of the bootstrap distribution instead. Another way is to borrow $\rho$ from a similar system that is less close to the ceiling.

Being close to the ceiling has a further meaning. METR's note mentions that as the benchmark begins to saturate, models such as Opus 4.5 have wider error ranges [@metr2026clarifying]. Only the tasks close to the limit of ability can tell abilities apart. When tasks are added for a system close to the ceiling, they should be hard ones. After another batch of tasks that it can do every time, the interval will hardly be narrower.

**Looking while running.** When trials are expensive, it is natural to want to look at the results along the way and stop once there are enough. This has a price: the more often one looks, the more chances there are to hit a run of good luck, and the more wrong calls there are.

Suppose the success rate of a policy is to be confirmed as at least 80% on a real robot. There are at most 30 mutually independent trials (a new task configuration each time), and the rule for the conclusion is a one-sided 95% exact lower bound above 80%. When the true success rate is exactly 80%, making the claim is a wrong call, and its probability is:

- 4.42% when looking only once, at the end (which takes 28 or more successes in 30);
- 8.55% when looking after every trial and stopping as soon as the condition is met, above the nominal one-sided 5%;
- 12.51% when looking after every trial with the limit relaxed to 60 trials.

```{figure}
//| figure: c15-sequential
//| label: fig-c15-sequential
//| fig-cap: "The price of looking at the results along the way when one system is checked against a threshold, computed exactly, trial by trial, from the distribution of the number of successes. The upper chart is the probability of claiming 'at least the threshold' at different true success rates; at the threshold it is the probability of a wrong call. The lower chart is the average number of trials used by the chosen plan. The three plans have the same limit on trials, and all stop early once the claim can no longer be made. Drag the threshold and the limit on trials, and switch the plan."
```

To keep the possibility of stopping early, fix the times of the looks and the criteria in advance. The third plan in @fig-c15-sequential looks once at one third, once at two thirds, and once at the end. Its boundaries are of the O'Brien-Fleming type, a set of criteria that starts strict and relaxes later. The criteria of the first two looks are very strict: in quantiles of the normal distribution they are 2.961 and 2.094, where a single look uses 1.645. The last uses 1.710. How such boundaries are derived is covered in [@sec-comparison]. There each side gets 2.5%, which gives 3.471, 2.454, and 2.004; here the same equation is solved for a one-sided 5%. The figure computes the probability of a wrong call exactly from the number of successes. For every combination of threshold and limit on trials that the figure offers, it is no more than 4.86%.

The price is power, the probability of making the claim when the policy really is good enough. With a threshold of 80% and at most 30 trials, the second look requires 20 successes in 20. The last one requires 29, which is 1 more than with a single look, and the probability of a wrong call is 1.77%. At a true success rate of 95%, the probability of making the claim is 58.4%, against 81.2% with a single look. With the limit relaxed to 60 trials, both make the claim with a probability of about 97% at a true success rate of 95%. The third plan then uses 46.2 trials on average, against 59.7 for a single look.

Another kind of early stopping needs no correction at all: stop as soon as the threshold could not be reached even if all the remaining trials succeeded. It does not change the conclusion and only saves time. With at most 30 trials and a true success rate of only 80%, it stops after about 15 trials on average. For sequential designs that compare two systems, see [@sec-comparison].

## Agents that keep state between trials {#sec-one-system-state}

Up to here this chapter has assumed that the trials of one task are mutually independent, and that the trials of different tasks are too. Every trial starts from the same initial state, which the reset and isolation of [@sec-environments] ensure. An assistant with long-term memory, or an agent that updates itself from experience, breaks this assumption. How it does on the 20th task depends on what it remembered from the first 19; the same task gives different results early and late in the order. The order of the trials becomes a factor.

The independent unit is then no longer the trial, nor the task, but a complete sequence: starting from a clean initial state and doing all the tasks in some order. The design is to run R mutually independent sequences, each in its own random order. The success rate of each sequence is one observation, and the interval is computed over R observations with R − 1 degrees of freedom.

The price is visible at once. With few sequences the 97.5% quantile of the t distribution is large, and so the interval is wide. With 3 sequences there are only 2 degrees of freedom, and the quantile is 4.30, more than twice 1.96. With 5 sequences it is 2.78, and with 10 it is 2.26. The information within a sequence is not wasted. It can be used to look at the learning curve, for example by comparing the success rates of the first and second halves of a sequence. An interval for the average level, however, can come only from between sequences.

Conversely, if the product does come with memory and the evaluation clears the memory between trials, what is measured is another system. The problem then lies in the configuration of the system under test ([@sec-system-config]). For the sake of statistical independence, the evaluation no longer measures what it was meant to measure, and its validity is biased. How to evaluate long-horizon and continually learning agents is the subject of [@sec-long-horizon] in Volume 2.

::: {.principle}
**Question**: How certain is the success rate at hand, and should the next budget go to tasks or to trials?

**Principle**: First state whom the conclusion holds for. For this batch of tasks only, count just the variation between trials. When it extends to tasks of the same kind, count the differences between tasks too. Treating hand-picked tasks as a random sample is an assumption that has to be stated. Then tell whether the variation comes from between tasks or between trials. When the differences between tasks dominate, more trials help little, and halving the width takes four times the tasks. When tasks come in groups, or an agent keeps state between trials, the independent units are the groups and the sequences, and the interval is computed with their number.

**Simplest option**: Run 3 to 5 trials per task. Estimate the two variances with `code/stats/allocation.py`, plot how the width of the interval changes with the number of tasks and trials, and read off what it takes to halve it. In the report, state what the conclusion is about, the independent unit, and how the interval was computed.
:::

::: {.advanced title="The variance of two-level sampling, the allocation of a budget, and the design effect"}
This section derives in full:

- the variance of the average success rate for different objects of the conclusion, including the case of a finite population;
- the estimates of the two variances (the variance components) and their standard errors when tasks have different numbers of trials, and how the total variance of a single trial splits up;
- the optimal allocation under a fixed budget, its integer solution, and the condition for halving the interval;
- the optimal allocation when tasks may have different numbers of trials;
- the design effect under a three-level model, the bias of the cluster-robust standard error, and the allocation of a budget across three levels;
- the moments of the beta-binomial model, its intraclass correlation, and the probability that all k trials succeed;
- the error of checking against a threshold midway.

Further corrections for very few groups are given only in overview, with references. The variance of the average success rate under the two-level model was derived in [@sec-intervals-adv-twolevel] and is used here directly.

#### The object of the conclusion and its variance {#sec-one-system-adv-object}

The notation:

- The true success probability of task $t$ is $p_t$, and the result of trial $j$ is $Y_{tj} \in \{0, 1\}$.
- Given $p_t$ the trials are independent, with $\mathbb{E}[Y_{tj} \mid p_t] = p_t$ and $\operatorname{Var}(Y_{tj} \mid p_t) = p_t(1-p_t)$.
- The success rate of task $t$ is $x_t = \frac1k\sum_j Y_{tj}$, and the estimator is $\hat p = \frac1n\sum_t x_t$.

When the conclusion is only about the task set $S$ in the evaluation, the true value is $\bar p_S = \frac1n\sum_{t\in S} p_t$. The $p_t$ are then fixed numbers, and only the trials are random:

$$
\operatorname{Var}(\hat p \mid S) = \frac{1}{n^2}\sum_{t\in S}\frac{p_t(1-p_t)}{k} = \frac{\bar\sigma^2_{\text{within},S}}{nk},
$$

where $\bar\sigma^2_{\text{within},S}$ is the average of $p_t(1-p_t)$ over this batch of tasks. Its unbiased estimate is the average of the per-task sample variances (with divisor $k - 1$), which is the within-group mean square of the analysis of variance.

When the tasks are drawn independently from an infinite population, the law of total variance gives $\sigma^2_{\text{task}}/n + \sigma^2_{\text{within}}/(nk)$; see [@sec-intervals-adv-twolevel]. When $n$ tasks are drawn without replacement from a finite population of $N$ tasks and the true value is the average over these $N$ tasks, $\bar p_N$,

$$
\begin{aligned}
\operatorname{Var}(\hat p) &= \operatorname{Var}\big(\mathbb{E}[\hat p \mid S]\big) + \mathbb{E}\big[\operatorname{Var}(\hat p \mid S)\big] \\
&= \Big(1 - \frac{n}{N}\Big)\frac{S^2_{\text{task}}}{n} + \frac{\bar\sigma^2_{\text{within},N}}{nk},
\end{aligned}
$$

The first term is the variance of the sample mean $\bar p_S$ under simple random sampling without replacement, where $S^2_{\text{task}}$ is the variance of the $N$ values $p_t$ with divisor $N - 1$. In the second term, taking the expectation over $S$ turns the average of $p_t(1-p_t)$ into the population average. When $n = N$ the first term is 0, which is the case of fixed tasks again; as $N \to \infty$ it returns to the infinite population. In an actual calculation, $S^2_{\text{task}}$ is replaced by $\hat\sigma^2_{\text{task}}$ from the analysis of variance, and $\bar\sigma^2_{\text{within},N}$ by the within-group mean square.

The size of the correction depends on the share drawn. When 100 tasks are drawn from a library of 500, the correction factor is 0.8 and the standard error of the task term is multiplied by $\sqrt{0.8} = 0.89$. When half are drawn, it is multiplied by 0.71. The correction is noticeable only when the share drawn is large; when less than a tenth is drawn, the population can simply be treated as infinite.

For success-or-failure outcomes there is also an identity. Write $\mu = \mathbb{E}[p_t]$. The total variance of a single trial is $\mu(1-\mu)$, and

$$
\begin{aligned}
\sigma^2_{\text{task}} + \sigma^2_{\text{within}} &= \operatorname{Var}(p_t) + \mathbb{E}[p_t] - \mathbb{E}[p_t^2] \\
&= \mu(1-\mu).
\end{aligned}
$$

So $\rho = \sigma^2_{\text{task}}/\big(\mu(1-\mu)\big)$: the sum of the two variances is determined by the average success rate, and only its division between the two levels can vary. For M1-H1, $0.079 + 0.153 = 0.232$, which agrees with $0.64 \times 0.36 = 0.230$. When the average success rate is close to 0 or 1, $\mu(1-\mu)$ is small and so are both variances. The share between tasks can then be seen only from which tasks a small number of failures falls on. This is where the planning difficulty described in the main text comes from.

#### Estimating variance components and their standard errors {#sec-one-system-adv-anova}

Task $t$ has $k_t$ valid trials (infrastructure errors are not counted), $K = \sum_t k_t$ in total. The between-group and within-group mean squares are

$$
\begin{aligned}
\text{MS}_{\text{between}} &= \frac{1}{n-1}\sum_t k_t (x_t - \bar Y)^2, \\
\text{MS}_{\text{within}} &= \frac{1}{K-n}\sum_t\sum_j (Y_{tj} - x_t)^2,
\end{aligned}
$$

where $\bar Y$ is the average over all trials. Under the random-effects model $\mathbb{E}[\text{MS}_{\text{within}}] = \sigma^2_{\text{within}}$ and $\mathbb{E}[\text{MS}_{\text{between}}] = \sigma^2_{\text{within}} + k_0\sigma^2_{\text{task}}$, with

$$
k_0 = \frac{1}{n-1}\Big(K - \frac{\sum_t k_t^2}{K}\Big),
$$

and $k_0 = k$ when all tasks have the same number of trials. Hence $\hat\sigma^2_{\text{task}} = (\text{MS}_{\text{between}} - \text{MS}_{\text{within}})/k_0$, truncated to 0 when negative, and $\hat\sigma^2_{\text{within}} = \text{MS}_{\text{within}}$. This is `components()` in `allocation.py`.

For their standard errors, normal theory gives $\operatorname{Var}(\text{MS}) \approx 2\,\text{MS}^2/(\text{df}+2)$, combined by the formulas above. This approximation assumes that the task effects follow a normal distribution and that the variance within a task is the same for all tasks. Success-or-failure outcomes satisfy neither: $p_t$ is confined between 0 and 1, and the within-task variance $p_t(1-p_t)$ changes from task to task.

How far off it is can be seen by resampling tasks and simulating trials again from the true success probabilities of M1-H1 in the coding project. The standard error from normal theory overstates the actual variation of $\hat\sigma^2_{\text{task}}$ by about 40% (0.023 against 0.017). It understates that of $\hat\sigma^2_{\text{within}}$ by about 20% (0.013 against 0.016). The standard errors that `allocation.py` prints therefore come from a bootstrap over tasks instead. It draws $n$ tasks with replacement, takes all the trials of each along as a whole, and computes the two components again. A check in `test_recovery.py` confirms that they differ from the actual standard deviation in repeated simulation by less than 30%.

An estimator truncated at 0 is biased. When $\sigma^2_{\text{task}}$ is very small, or the success rate is close to 0 or 1, the point estimate is 0 with a high probability. The main text gave a figure for this. Planning should then use an upper quantile of it and not the point estimate.

#### The optimal allocation under a fixed budget {#sec-one-system-adv-alloc}

The budget constraint is $n(c + k) = B$, where $c$ is the extra cost of one more task in units of one trial. Substituting $n = B/(c+k)$,

$$
\begin{aligned}
V(k) &= \frac{(c + k)\big(\sigma^2_{\text{task}} + \sigma^2_{\text{within}}/k\big)}{B} \\
&= \frac{c\sigma^2_{\text{task}} + \sigma^2_{\text{within}}}{B} + \frac{k\sigma^2_{\text{task}} + c\sigma^2_{\text{within}}/k}{B}.
\end{aligned}
$$

Setting the derivative in $k$ to 0, $\sigma^2_{\text{task}} - c\sigma^2_{\text{within}}/k^2 = 0$, gives @eq-c15-kopt. The second derivative $2c\sigma^2_{\text{within}}/(Bk^3) > 0$, so this is a minimum. It does not contain $B$, a property that Snijders stresses when citing Cochran [@snijders2001sampling]. Substituting back, the minimum variance is

$$
V^\ast = \frac{\big(\sqrt{c\,\sigma^2_{\text{task}}} + \sqrt{\sigma^2_{\text{within}}}\big)^2}{B},
$$

which is inversely proportional to the budget. When the allocation follows $k^\ast$, halving the width takes four times the budget.

What does departing from the optimum cost? Let $k = rk^\ast$ and write $A = c\sigma^2_{\text{task}} + \sigma^2_{\text{within}}$ and $C = \sqrt{c\,\sigma^2_{\text{task}}\sigma^2_{\text{within}}}$; then $V(rk^\ast)/V^\ast = \big(A + C(r + 1/r)\big)/(A + 2C)$. Near $r = 1$, $r + 1/r$ changes only to second order, so the curve is flat.

For M1-H1 with $c = 10$, $A = 0.945$, $C = 0.348$, and $k^\ast = 4.40$. With 3 trials ($r = 0.68$) the variance ratio is 1.031 and the width grows by only 1.6%. After rounding to integers at the point estimates, 69 tasks with 3 trials each are 1.55% wider than 60 tasks with 5 each. The 2.0% of the main text is another quantity: the average over 1,000 bootstrap resamples, each compared with that resample's own optimum.

The integer solution has to be found by checking every value. $V(k)$ is convex on $k > 0$, so with a continuous budget the optimal integer is either $\lfloor k^\ast\rfloor$ or $\lceil k^\ast\rceil$. But the rounding in $n = \lfloor B/(c+k)\rfloor$ makes $V$ jump like a sawtooth over the integers, and a comparison of the two neighboring integers does not always stand for the whole range. This is why `best_allocation()` in `allocation.py` and @fig-c15-alloc compute every integer $k$.

The two extremes are worth remembering:

- When $c = 0$, $k^\ast = 0$ and the integer optimum is 1, which is simple random sampling. Snijders also points out that a simple random sample is optimal when the cost depends only on the total sample size [@snijders2001sampling].
- When $\sigma^2_{\text{task}} \to 0$, $k^\ast \to \infty$. Then only the total number of trials matters, and fewer tasks cost less.

Halving the interval needs a condition. With the number of tasks $n$ unchanged, going from $k$ to $k'$ trials requires $\sigma^2_{\text{task}}/n + \sigma^2_{\text{within}}/(nk') = \tfrac14\big(\sigma^2_{\text{task}}/n + \sigma^2_{\text{within}}/(nk)\big)$, that is,

$$
\frac{\sigma^2_{\text{within}}}{k'} = \frac14\Big(\frac{\sigma^2_{\text{within}}}{k} - 3\sigma^2_{\text{task}}\Big).
$$

A solution exists only if the right-hand side is positive: $\sigma^2_{\text{within}}/\sigma^2_{\text{task}} > 3k$, that is, $(1-\rho)/\rho > 3k$, or $\rho < 1/(3k+1)$. At the optimum $k = k^\ast$, $\sigma^2_{\text{within}}/\sigma^2_{\text{task}} = k^{\ast 2}/c$, and the condition becomes $k^\ast > 3c$, that is, $\sigma^2_{\text{within}}/\sigma^2_{\text{task}} > 9c$.

#### Should every task get the same number of trials? {#sec-one-system-adv-uneven}

With the tasks fixed and the total number of trials $K$ fixed, let task $t$ get $k_t$ trials. The variance of the average success rate is $\sigma^2_{\text{task}}/n + \frac{1}{n^2}\sum_t p_t(1-p_t)/k_t$. To minimize the second term under $\sum_t k_t = K$, use the Cauchy-Schwarz inequality,

$$
\begin{aligned}
&\Big(\sum_t \frac{p_t(1-p_t)}{k_t}\Big)\Big(\sum_t k_t\Big) \\
&\qquad \ge \Big(\sum_t \sqrt{p_t(1-p_t)}\Big)^2,
\end{aligned}
$$

with equality when $k_t \propto \sqrt{p_t(1-p_t)}$. This means more trials on the tasks whose results are most uncertain ($p_t$ close to 1/2) and fewer on those that almost always succeed or almost always fail.

Even if the true $p_t$ of every task were known, the gain would be limited: the second term falls from $\mathbb{E}[p_t(1-p_t)]/(nk)$ to $\big(\mathbb{E}\sqrt{p_t(1-p_t)}\big)^2/(nk)$. With the Beta(1.32, 0.74) fitted to M1-H1, the ratio of the two is 0.90. With 60 tasks and 5 trials each on average, the half-width falls from 8.38 to 8.26 percentage points, because the first term is not affected.

The actual $p_t$ are not known. All that can be done is to run a few trials on each task first and then give the remaining trials to the tasks with mixed results. This has a trap: when the number of trials depends on the earlier results, the average over all trials of a task is no longer unbiased.

Suppose each task first gets 2 trials, those with two different results get 3 more, and those with two equal results stop. For a task with a true success rate of 0.8, the expectation of the average over all its trials is $0.8^2 + 2 \times 0.8 \times 0.2 \times (1 + 3 \times 0.8)/5 = 0.858$, pushed toward 1. One with a true success rate of 0.2 is pushed toward 0 (0.142).

To stay unbiased, the number of trials of each task has to be decided before its own results are seen. It can follow, for example, the type of task, or the results of another system or of the previous version. For all this trouble the half-width narrows by only about 0.1 percentage points, so equal numbers of trials are a reasonable default.

#### The design effect and the cluster-robust standard error {#sec-one-system-adv-cluster}

The three-level model adds a level of groups above the tasks. Task $t$ belongs to group $g(t)$, and its success rate is written $x_t = \mu + u_{g(t)} + v_t + \bar e_t$, where the last three terms are independent of one another:

- $u$ comes from the group, with $\operatorname{Var}(u) = \sigma^2_{\text{group}}$;
- $v$ comes from the different tasks within a group, with $\operatorname{Var}(v) = \sigma^2_{\text{task}}$;
- $\bar e_t$ comes from the trials, with $\operatorname{Var}(\bar e_t) = \sigma^2_{\text{within}}/k$.

Write $\tau^2 = \sigma^2_{\text{task}} + \sigma^2_{\text{within}}/k$. Group $g$ has $m_g$ tasks, $n = \sum_g m_g$, and

$$
\operatorname{Var}(\hat p) = \frac{1}{n^2}\Big(\sigma^2_{\text{group}}\sum_g m_g^2 + n\tau^2\Big).
$$

The correlation between the success rates of two tasks in the same group is $\rho_{\text{group}} = \sigma^2_{\text{group}}/(\sigma^2_{\text{group}} + \tau^2)$. Treating the tasks as mutually independent uses $(\sigma^2_{\text{group}} + \tau^2)/n$. The ratio of the two is

$$
\begin{aligned}
\text{design effect} &= 1 + \rho_{\text{group}}\Big(\frac{\sum_g m_g^2}{n} - 1\Big) \\
&= 1 + \rho_{\text{group}}\Big(\frac{V_m}{\bar m} + \bar m - 1\Big),
\end{aligned}
$$

where $\bar m$ and $V_m$ are the mean and the variance of the group sizes (with divisor $G$). For groups of equal size $V_m = 0$, which gives @eq-c15-deff. For unequal sizes it is the form that the Moulton formula cited by Cameron and Miller takes when a mean is estimated [@cameron2015practitioner]. Note that the denominator of $\rho_{\text{group}}$ contains the trial noise $\sigma^2_{\text{within}}/k$. The more trials per task, the more precise the success rates of the tasks, and the stronger the correlation of tasks in one group appears.

The cluster-robust variance estimate is $\hat V_{\text{CR}} = \frac{G}{G-1}\cdot\frac{1}{n^2}\sum_g\Big(\sum_{t\in g}(x_t - \hat p)\Big)^2$. If the true value $\mu$ is used in place of $\hat p$, $\mathbb{E}\big[(\sum_{t\in g}(x_t-\mu))^2\big] = m_g^2\sigma^2_{\text{group}} + m_g\tau^2$, and the sum divided by $n^2$ is exactly $\operatorname{Var}(\hat p)$. Using $\hat p$ in place of $\mu$ brings a downward bias of order $1/G$, which $G/(G-1)$ makes up exactly when the groups are of equal size.

The estimate $\hat V_{\text{CR}}$ is an average of the squares of $G$ group sums. When the group sums are approximately normal it is approximately $\operatorname{Var}(\hat p)\cdot\chi^2_{G-1}/(G-1)$, so $(\hat p - \mu)/\sqrt{\hat V_{\text{CR}}}$ approximately follows $t_{G-1}$.

The approximation also shows how unstable it is. The coefficient of variation is the standard deviation divided by the mean. For $\chi^2_{G-1}/(G-1)$ it is $\sqrt{2/(G-1)}$, and for the standard error about half of that: about 0.21 at $G = 12$ and about 0.32 at $G = 6$. This agrees with the tenth percentiles in @fig-c15-groups (74% and 58% of the true value).

Conversely, the ratio of the squares of the two standard errors estimates the design effect, and from it one can work back to $\hat\rho_{\text{group}} = (\widehat{\text{design effect}} - 1)\big/\big(\sum_g m_g^2/n - 1\big)$, as @exr-c15-2 does. It inherits the instability of the cluster-robust standard error. With 6 groups, the coefficient of variation of the variance estimate is $\sqrt{2/5} = 0.63$. An estimate of the design effect that is off by a factor of two is nothing unusual, and an estimate below 1 is read as a correlation of 0. A more stable way is a three-level analysis of variance or a random-effects model that estimates $\sigma^2_{\text{group}}$ directly. The principle is the same as for the two levels in [@sec-one-system-adv-anova], only with one more level of mean squares.

When the groups differ in size and are very few, neither $G/(G-1)$ nor $t_{G-1}$ is enough. Cameron and Miller survey several further corrections [@cameron2015practitioner]:

- The CR2 estimate. It adjusts the residuals by the leverage of each group (how strongly that group affects the estimate) and is used together with the degrees of freedom of Bell and McCaffrey. The literature has been moving toward it, and it reduces but does not eliminate the excess rejection with few groups.
- The wild cluster bootstrap. They caution that when the bootstrap is used, the distribution of the resampled values should be checked.

#### Allocating a budget across three levels {#sec-one-system-adv-alloc3}

The allocation of a budget can be extended to groups. A new group costs $c_{\text{group}}$; it may be the container image and reset scripts of a repository, or the interfaces and policies of a domain. A new task costs $c$, and a trial costs 1. Write $G$ for the number of groups, $v = Gm$ for the total number of tasks, and $w = Gmk$ for the total number of trials. When the groups are of equal size, the variance and the budget constraint are

$$
\begin{aligned}
V &= \frac{\sigma^2_{\text{group}}}{G} + \frac{\sigma^2_{\text{task}}}{v} + \frac{\sigma^2_{\text{within}}}{w}, \\
B &= c_{\text{group}}\,G + c\,v + w.
\end{aligned}
$$

By the Cauchy-Schwarz inequality, $V B \ge \big(\sqrt{c_{\text{group}}\sigma^2_{\text{group}}} + \sqrt{c\,\sigma^2_{\text{task}}} + \sqrt{\sigma^2_{\text{within}}}\big)^2$. Equality holds when $G$ to $\sqrt{\sigma^2_{\text{group}}/c_{\text{group}}}$, $v$ to $\sqrt{\sigma^2_{\text{task}}/c}$, and $w$ to $\sqrt{\sigma^2_{\text{within}}}$ are all in the same proportion. Hence

$$
\begin{aligned}
m^\ast &= \frac{v}{G} = \sqrt{\frac{c_{\text{group}}\,\sigma^2_{\text{task}}}{c\,\sigma^2_{\text{group}}}}, \\
k^\ast &= \frac{w}{v} = \sqrt{\frac{c\,\sigma^2_{\text{within}}}{\sigma^2_{\text{task}}}}.
\end{aligned}
$$

Here $k^\ast$ is the same as in @eq-c15-kopt: the presence of groups does not change how many trials each task should get. Without the group term, the inequality gives the $k^\ast$ and $V^\ast$ of the two-level case. How many tasks per group is decided by the cost ratio and the variance ratio of groups and tasks. The form is completely symmetric with the number of trials per task.

Take a set of numbers for illustration: $\sigma^2_{\text{group}} = 0.02$, $\sigma^2_{\text{task}} = 0.06$, $\sigma^2_{\text{within}} = 0.153$, $c = 10$, and $c_{\text{group}} = 100$ give $m^\ast = 5.5$ and $k^\ast = 5.0$. With a budget of 3,000, 17 groups of 5 tasks with 5 trials per task have a half-width of about plus or minus 9.3 percentage points. The same money spent on 7 groups of 20 tasks gives plus or minus 11.6. When the optimum falls at $m < 1$ or $k < 1$ the boundary has to be taken, and the integer solutions still have to be checked one by one.

#### The beta-binomial model {#sec-one-system-adv-betabinom}

Let $p_t \sim \text{Beta}(\alpha, \beta)$ with $\mu = \alpha/(\alpha+\beta)$, and given $p_t$ let $X_t \sim \text{Bin}(k, p_t)$. The variance of the beta distribution is $\operatorname{Var}(p_t) = \mu(1-\mu)/(\alpha+\beta+1)$, so $\mathbb{E}[p_t(1-p_t)] = \mu(1-\mu)(\alpha+\beta)/(\alpha+\beta+1)$, and by the law of total variance

$$
\begin{aligned}
\operatorname{Var}(X_t) &= k\,\mathbb{E}[p_t(1-p_t)] + k^2\operatorname{Var}(p_t) \\
&= k\mu(1-\mu)\big(1 + (k-1)\rho\big),
\end{aligned}
$$

where $\rho = 1/(\alpha+\beta+1) = \operatorname{Var}(p_t)/\big(\mu(1-\mu)\big)$. By the identity in [@sec-one-system-adv-object] this is $\sigma^2_{\text{task}}/(\sigma^2_{\text{task}} + \sigma^2_{\text{within}})$, which agrees with the definition in [@sec-intervals-adv-twolevel]. The distribution of the number of successes is

$$
P(X_t = x) = \binom{k}{x}\frac{B(x+\alpha,\; k-x+\beta)}{B(\alpha, \beta)},
$$

where $B$ is the beta function. The likelihood can be written in the same way when tasks have different numbers of trials. To find its maximum, `allocation.py` searches a grid of $(\mu, \rho)$ that it refines step by step.

The binomial model is the special case $\rho = 0$, which lies on the boundary of the parameter space. The null distribution of the likelihood ratio statistic is therefore not the chi-square distribution with 1 degree of freedom. It is a half-and-half mixture of 0 and the chi-square distribution with 1 degree of freedom, and the p-value is half of the usual one.

The probability that all k trials succeed is the expectation of $p_t^k$ under the beta distribution:

$$
\mathbb{E}[p_t^k] = \frac{B(\alpha + k, \beta)}{B(\alpha, \beta)} = \prod_{j=0}^{k-1}\frac{\alpha + j}{\alpha + \beta + j}.
$$

The fitted Beta(1.32, 0.74) of M1-H1 gives about 0.30 at $k = 5$. When $k$ is large it decays as the power law $k^{-\beta}$, while the $\mu^k$ of the binomial model decays exponentially. Beyond the $k$ that has been observed, the result of an extrapolation depends on the shape of the beta distribution near $p = 1$. This is an assumption of the model that the data can hardly test.

#### The error of interim looks against a threshold {#sec-one-system-adv-sequential}

Suppose one system is checked against a threshold $p_0$ with at most $N$ mutually independent trials, and the looks come after trials $j_1 < j_2 < \dots < j_L = N$. At look $\ell$, if the number of successes $X_{j_\ell} \ge a_\ell$, the threshold is declared reached and the run stops. Here $a_\ell$ is the smallest number of successes for which the exact lower bound at one-sided level $1 - \Phi(z_\ell)$ is above $p_0$, and $\Phi$ is the standard normal distribution function.

The probability of a declaration can be computed exactly by recursion over $(j, X_j)$, trial by trial. At each step, split the states still in progress to $X_j + 1$ and $X_j$ with probabilities $p$ and $1-p$, and at each look remove the part that has crossed $a_\ell$. At $p = p_0$ this probability is the probability of a wrong call. When every $z_\ell$ is 1.645 and there is a look after every trial, it is the probability of a union of correlated events and grows with the number of looks. The values are given in @fig-c15-sequential.

The three equally spaced looks take $z = (2.961, 2.094, 1.710)$, which is $1.7096/\sqrt{t_\ell}$ (with $t_\ell = j_\ell / N$) rounded to three decimals. The constant 1.7096 comes from numerical integration over the partial sums of standard normals. It makes the probability of crossing at any look 5%, equal to the one-sided level of a single look. A simulation of 4 million runs with the three rounded values gives 4.995%.

The one-sided levels $1 - \Phi(z_\ell)$ of the three looks are 0.15%, 1.81%, and 4.36%, which add up to 6.3%, more than 5%. The three crossing events are highly correlated, and the probability of their union is well below the sum. This set of criteria therefore cannot be justified by simple addition; it needs the recursion above or a simulation. The number of successes is discrete. The error that the figure computes exactly by the recursion is no more than 4.86% for the combinations of threshold and limit on trials it offers. For other combinations, compute it again: with a threshold of 76% and 189 trials it is 4.99%.

Stopping once the threshold can no longer be reached does not change the event of a declaration, only the time of stopping. It does not affect the error and only lowers the average number of trials. For sequential designs that compare two systems and for how the error rate is spent, see [@sec-comparison].
:::

## Design exercises {#sec-one-system-exercises .unnumbered}

::: {.exercise #exr-c15-1 title="Draw the interval-width chart of your project and decide the next budget"}
On the project you chose, have one system run 5 trials on every task, or use the trials of the corresponding project in the companion simulated data. Answer "how certain is the result, and where should the budget go".

1. Report the success rate and its 95% interval (by the method of [@sec-intervals]), and state what the conclusion is about: only this batch of tasks, or tasks of the same kind. If it extends, state how the task set was picked and from which population it is treated as a random draw.
2. Run `python3 code/stats/allocation.py data/<project> --system <system> --plot width.png --lang en` (plotting needs matplotlib; put your own data into the format of `trials.csv` first). Note the two variances, $\rho$, and their standard errors, and the width for this batch of tasks only. The script prints the full width of the interval; the half-width after the plus or minus sign is half of it.
3. Read off from the width chart and from the paragraph "Halving the width" of the script whether adding trials alone can halve the interval, and how many tasks it takes when only tasks are added. Check it with $\rho < 1/(3k+1)$.
4. Estimate your own c. Take the hours of human work to write, review, and build the environment of one task, multiply them by the cost per hour, and divide by the token and compute cost of one trial. Run with `--task-cost` and `--budget` (the budget of the next round of evaluation), and compare the optimal integer design that the script gives with what you had planned. Then multiply c by 3 and divide it by 3, run again each time, and see whether the conclusion changes.
5. Write a paragraph for the person who decides the budget: should the next money go to tasks or to trials, what width is expected, and on what assumptions?

Scale and estimate: if you run it yourself, taking the coding project as an example, 30 tasks with 5 trials each are 150 trials. At 100,000 to 1 million tokens per trial, that is about 15 million to 150 million tokens. At a few minutes to a few tens of minutes per trial, it is about 7.5 to 75 hours run one after another. With the companion simulated data it is 0 tokens. Each run of the script takes less than 1 second, and the whole exercise about 2 hours.
:::

::: {.exercise #exr-c15-2 title="Check grouping and overdispersion on simulated data"}
Use the companion simulated data to check what the second half of this chapter says.

1. Run `allocation.py` on the project you chose and look at the clustering table: which systems have a design effect above 1? Using @eq-c15-deff and the average group size, work back to roughly what $\rho_{\text{group}}$ is.
2. Decide whether this project should be clustered: are the groups in the conclusion (repositories, domains, scenes, scenario families, research areas) fixed, or is it to extend to new groups?
3. Run with `--tasks 30 --trials 3 --seed`, once for each seed from 0 to 4, see how much the design effect and $\rho$ jump for the same system, and compare with @fig-c15-groups. The robot project has only 30 tasks, so use `--tasks 15`; the long-running business and open-ended research have only 20, so use `--tasks 10`.
4. For a project with success-or-failure outcomes, look at the table of the beta-binomial model: how many tasks actually succeed all 5 times, and how many do the binomial and the beta-binomial models each predict? Then take the fitted parameters and use the product formula of the advanced section to compute the probability that all k trials succeed at k = 10. Compare it with $\mu^{10}$, and explain where the difference comes from.

Scale and estimate: 0 new tasks, 0 trials, 0 tokens, about 1 hour.
:::

## Further reading {#sec-one-system-reading .unnumbered}

- Snijders, "Sampling" [@snijders2001sampling]: sampling for multilevel designs, in very few pages. The design effect, the optimal sample size per group under a fixed budget, and the standard error of the intraclass correlation are all there; replace "group" by task and "individual" by trial, and it is the problem of this chapter.
- Cameron and Miller, "A Practitioner's Guide to Cluster-Robust Inference" [@cameron2015practitioner]: a practical survey of cluster-robust standard errors, where the design effect comes from, the problem of few groups, and several corrections, with simulation results.
- The position paper by Bowyer, Aitchison, and Ivanova [@bowyer2025position]: why intervals based on the central limit theorem are too narrow in language model evaluations with few or grouped tasks, and the Bayesian alternative that models the groups.
- METR, "Time Horizon 1.1" [@metr2026th11]: how a benchmark narrows its intervals by adding long-horizon tasks, and which changes come from the task set and which from the evaluation infrastructure.
- METR, "Clarifying limitations of time horizon" [@metr2026clarifying]: the source of this chapter's case, in which the authors of a metric themselves list why its interval is wide and which readings do not hold.
