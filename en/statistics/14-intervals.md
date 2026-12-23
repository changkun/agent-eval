---
status: done
synopsis: "A success rate is an estimate from one sample and has to be reported with an interval. This chapter covers what a success rate estimates, what a standard error and a confidence interval say and do not say, why the trials of each task are first combined into one number and the interval is then computed over tasks, how to choose among the Wilson, exact, and beta intervals, when the bootstrap works and when it fails, what to do with only twenty or thirty tasks, how to compute an interval for a continuous outcome, and the logic of a hypothesis test with its two kinds of error."
---
# A Statistics Primer: Success Rates, Intervals, and the Bootstrap {#sec-intervals}

::: {.case title="November 2024 · Adding error bars to evaluations"}
In November 2024, Evan Miller of Anthropic posted the paper "Adding Error Bars to Evals" on arXiv. An error bar is the short line drawn beside a number in a plot to show how far off it may be. The paper opens by saying that evaluations are in essence experiments, yet the literature on evaluations has seldom borrowed the methods other sciences use to analyze and plan experiments. In question-answering evaluations of language models, error bars are conspicuously absent. The custom in the field is to set the best result in bold. Whether it is significant, that is, whether the lead is too large to look like chance, is not necessarily tested [@miller2024adding].

The paper uses a fictional example to show how this leads to wrong conclusions. Two models code-named Galleon and Dreadnought are compared on three evaluations. Judged by the scores alone, Dreadnought wins two of them. The picture changes when each difference is given a 95% interval, the range in which the real difference may lie (all differences are Galleon minus Dreadnought):

- MATH: 65.5% against 63.0%, a lead of 2.5 percentage points for Galleon. The interval is 1.2 to 3.8 and excludes 0.
- HumanEval: Dreadnought leads by 3.1 points. The interval is −7.2 to +1.0 and includes 0.
- MGSM: Dreadnought leads by 2.7 points. The interval is −6.1 to +0.7 and includes 0.

An interval that includes 0 means that the two models may also be equally good. These intervals come from pairing the models question by question and taking differences, and they account for the grouping of questions in MGSM. The paper concludes that a careful analyst would reach the opposite of the apparent judgment. Only Galleon's lead on MATH holds up, and the other two differences cannot be told apart from statistical noise.

The paper also uses real results of Anthropic models to show the effect of grouped questions. The reading comprehension evaluation DROP asks several questions about each passage. The standard error, defined below, measures how imprecise a mean score is. Computed by passage, it is 3.05 times the one that treats each question as an independent sample. The paper discusses question-answering evaluations and does not cover agents. Its recommendations are, in order:

1. Compute a standard error for the mean score.
2. When questions are grouped, compute it by group.
3. Answer each question several times and average within the question first, to reduce the variance.
4. Compare two models with differences paired by question.
5. Estimate in advance how many questions are needed.
:::

The success rate changes when the same evaluation is rerun as it is, as @fig-c02-rerun in [@sec-first-run] has already shown. With 20 tasks and 3 trials per task, the middle 95% of many reruns fall between 40% and 60%. When each rerun uses another set of tasks of the same kind, they fall between 33% and 67%. If a success rate is reported without its range of fluctuation, the reader has no way to know whether it can support a decision.

This chapter opens Part III, which asks how far an observed number can be trusted. It first makes clear what a success rate estimates, and what a standard error and a confidence interval each mean. It then turns to the unit of analysis, the point where agent evaluations go wrong most often: the several trials of one task are not several independent samples. The next four sections cover how to choose among several intervals, and where the bootstrap is useful and where it fails. They also cover what to do when there are few tasks, and how to compute an interval for continuous outcomes such as money and ratings. The chapter ends by using simulation to introduce the logic of a hypothesis test.

Comparing two systems is left to [@sec-comparison], and how many tasks and trials one system needs is left to [@sec-one-system].

## What a success rate estimates {#sec-intervals-estimate}

The success rate that one evaluation gives is an estimate of a quantity that cannot be seen. That quantity has to be stated first, or there is nothing for an interval to be about. In the coding project of the companion simulated data, the system under test M1-H1 ran 5 trials on each of 60 tasks. Leaving out infrastructure errors, its success rate is 64.0%. The data were generated by a program and the true values are written in `truth.json`, and here there are two true values:

- The average success probability on these 60 tasks is 60.4%. It answers "how does this system do on this set of tasks".
- The population average over tasks of the same kind is 63.9%. The population is all the tasks of that kind, and this value answers "how does the system do on tasks of this kind".

Most evaluations are done for the second question. The task set is a sample drawn from a kind of work, and the conclusion is meant to extend to new tasks of the same kind. The intervals in this chapter answer the second question by default. The case where only this set of tasks matters is left to [@sec-one-system].

Three words need to be told apart:

- The estimand is the quantity to be estimated, for example the average success probability on tasks of the same kind; this book also calls it the true value.
- The estimator is the method that computes it from data, for example "take the success rate of each task, then average".
- The estimate is the number that this method gives on this particular data, for example 64.0%.

The same estimator applied to a repeated evaluation gives a different estimate. Imagine repeating the evaluation many times, each time with another set of tasks of the same kind and new trials. The distribution of all these estimates is called the sampling distribution. The row of dots at the bottom of @fig-c02-rerun shows what a sampling distribution looks like.

The most common measures of how spread out a distribution is are the variance and the standard deviation. The variance is the average of the squared differences between the values and their mean. The standard deviation is the square root of the variance, in the same unit as the original quantity. It can be read as "roughly how far the values lie from the mean". Each of the 60 tasks of M1-H1 has a success rate. Some succeed every time and some fail every time, and the standard deviation of the 60 rates is 0.334. This describes how much the tasks differ, not how precise the mean is.

How precise the mean is depends on how spread out its own sampling distribution is: if the evaluation were repeated many times, how much would the means differ? The standard deviation of this distribution is called the standard error. For the mean of n mutually independent units, the standard error is the standard deviation between units divided by $\sqrt{n}$. The more the units differ, the less precise the mean; the more units there are, the more precise it is, and four times as many units halve the standard error. The standard error of M1-H1 is $0.334/\sqrt{60} = 0.043$, or 4.3 percentage points. Its square, $s^2/n$ with $s$ the standard deviation between units, is the variance of the mean.

Earlier chapters have already computed it this way. In [@sec-model-grading], a success rate is estimated from the verdicts of a judge model. Its variance is the sample variance of the per-task proportions divided by the number of tasks, which that chapter writes as $T$. For the `stderr` that Inspect prints in [@sec-first-run], the trials of each task are averaged first. The standard deviation of the 20 task means is then divided by $\sqrt{20}$ [@aisi2026inspectai]. Miller writes that Inspect's built-in `stderr()` correctly computes the standard error by the central limit theorem, which is explained below [@miller2024adding]. Why the divisor is the square root of the number of tasks, and not of the number of trials, is the subject of the section on the unit of analysis.

The estimate itself also depends on the denominator, that is, on how interrupted trials are counted. [@sec-environments] set the rule of this book. A trial that ends by hitting a limit that also exists in deployment is an ending at the limit and counts as a failure of the system under test. A termination that the agent did not cause is an infrastructure error: its cause is found and fixed, the trial is redone, and it does not enter the success rate.

Of the 300 trials of M1-H1 in the main design, 9 were interrupted. Two of them hit an API rate limit, can only be infrastructure errors, and are left out under both ways of counting. The other 7 ended by timeout or by running out of memory. The companion simulated data cannot tell which of these are endings at the limit, so only a range can be given. With the 7 also left out, the success rate is 64.0%; with the 7 counted as failures, it is 62.3% (`code/stats/intervals.py data/coding --infra fail --lang en`). The success rate that the rule calls for lies between the two.

The trials to be redone cannot be added here, and leaving them out amounts to assuming that they would turn out like the rest. A report has to state how these trials were handled. It also has to give the number of endings at the limit and the number of infrastructure errors separately. [@sec-variance] treats infrastructure errors as one source of variance.

## What a confidence interval says and does not say {#sec-intervals-ci}

A 95% confidence interval is a procedure for computing an interval. Its property is this: if the evaluation is repeated many times and an interval is computed by the procedure each time, about 95% of the intervals cover the true value. The "95%" is the hit rate of the procedure, not a property of any one interval.

@fig-c14-intervals draws this sentence. It treats the true success probabilities of the 60 tasks of M1-H1 in the companion simulated data as the population of tasks of the same kind. The true value is therefore known: it is their average, 60.4%. Each evaluation draws 20 new tasks from this population, runs 3 trials per task, and computes one 95% interval by task, drawn as one row. In the default 100 evaluations, 97 intervals cover the true value; over 20 other batches of 100 each, the average is about 94. Press "Start over" and then "One more evaluation" again and again. Each interval either covers the true value or does not, and there is no way to know in advance which it will be.

```{figure}
//| figure: c14-intervals
//| label: fig-c14-intervals
//| fig-cap: "A hundred intervals (simulated data). The true success probabilities of the 60 tasks of M1-H1, in the coding project of the companion simulated data, serve as the population; the dashed line is the true value, 60.4%. Each row is the 95% interval of one evaluation: tasks are drawn from the population with replacement, each gets a few trials, and the interval is computed by the chosen method. Solid lines cover the true value, red dashed lines miss it, and the bold row on top is the latest. Switch to 'Trials as independent' and clearly more intervals miss; set the tasks to 60 and the trials to 5, and the share that covers falls further below 95%."
```

This rules out several common misreadings.

**This interval contains the true value with 95% probability.** Not correct when read this way. The true value is a fixed number, and the interval once computed is two fixed numbers; it either contains the true value or does not. The interval that does speak of "95% probability" is a different one, the credible interval of Bayesian methods. It first gives the true value a prior distribution, an assumption made before seeing the data about which values the true value may take; see the beta interval below. Bowyer et al. write that confidence intervals are often misread as credible intervals [@bowyer2025position]. The two are often close in value but differ in meaning.

**95% of the tasks fall within the interval.** Not correct. The interval is about the average success rate, not about single tasks. Of the 60 tasks of M1-H1, 18 succeed every time and 4 fail every time, and the tasks' success rates are spread between 0 and 1. The Wilson interval of the average success rate, in contrast, is only about 24 percentage points wide.

**If the evaluation is run again, its result has a 95% chance of falling in this interval.** Not correct. The interval is meant for the true value, and the new evaluation has sampling error of its own. Because both estimates carry error, they are usually further from each other than this estimate is from the true value. To predict the next result, the interval has to be about $\sqrt{2}$ times as wide.

**If the intervals of two systems overlap, the systems do not differ.** Not correct. Two separate intervals may overlap while the interval of the difference still excludes 0. A comparison has to look at the interval of the difference, and the difference has to be taken paired by task; [@sec-comparison] explains how.

**The narrower the interval, the better the system.** Not correct. The width of the interval says how precise the estimate is, not whether the system is good.

The confidence level of 95% is a convention, and this book uses it throughout. To test whether there is a difference, look at whether the two-sided 95% interval excludes 0. To test whether a version is "no worse than the old one", look at whether the lower end of the interval is above the negative of the margin. The margin is the largest loss accepted in advance. This corresponds to a one-sided significance level of 2.5%. [@sec-decisions] described this non-inferiority test.

Earlier chapters have already used such intervals. For 5 successes in 10, [@sec-environments] gives a 95% interval of about 24% to 76%, more precisely 23.7% to 76.3%. For 9 successes in 15, [@sec-agent-vs-model] gives 36% to 80%. These are all the Wilson interval described below. A range this wide is what ten or fifteen trials can give.

## The unit of analysis: combine by task first, then compute the interval {#sec-intervals-unit}

An agent evaluation usually runs several trials on each task. The trials of one task are correlated: if the task is hard, most of them fail; if it is easy, most of them succeed. The degree to which two quantities change together is measured by the correlation coefficient, which lies between −1 and 1. The closer it is to 1, the more the two rise and fall together; 0 means no linear relation.

The correlation coefficient between the results of two trials of the same task is written $\rho$. It is the quantity already used in [@sec-tasks]: the share of the variance of a single trial that comes from differences between tasks. The two descriptions are equivalent. For the six base systems of the coding project in the companion simulated data, $\rho$ is between 0.34 and 0.43. Correlation coefficients will be used again later. The paired comparison of [@sec-comparison] works because the results of two systems on the same task are positively correlated, and [@sec-items] also uses the coefficient when analyzing single tasks.

Correlated trials cannot be treated as independent samples. Five trials of one task carry less information than 5 independent tasks. The correct procedure is to take the task as the unit of analysis, so that one task counts as one data point. First combine the trials of each task into one number, the task's success rate. Then treat these numbers as n independent observations and compute their mean and interval, with the number of tasks n as the sample size. The bootstrap, described later, computes an interval by redrawing the data many times; it also resamples tasks, and takes all the trials of a task along together. @fig-c14-unit draws this structure.

```{figure}
//| figure: c14-unit
//| label: fig-c14-unit
//| fig-cap: "The unit of analysis (constructed example). Tasks and trials: the trials of each task are first combined into the task's success rate, then the mean and the interval are computed over tasks, and the bootstrap draws tasks with replacement. People, nested: each person does a set of tasks of their own, and the unit of analysis is the person. People × tasks: in the figure each person does 3 tasks and each task is done by 2 people, smaller than the design in [@sec-simulated-users] (4 tasks per person); people and tasks have to be resampled separately, and a conversation counts as many times as the product of the two numbers of draws. Press 'Draw again' to see another draw."
```

What happens when all trials are treated as independent samples can be seen directly on the companion simulated data. @tbl-c14-methods gives the intervals of M1-H1 computed in several ways. The last column is the coverage: the share of intervals computed in the same way that cover the true value in a simulation. The simulation draws 60 tasks with replacement from the true success probabilities of these 60 tasks (draw one, note it, put it back, draw the next). It runs 5 trials on each and repeats this ten thousand times (`code/stats/coverage.py data/coding --system M1-H1 --lang en`). The t interval in the table is the mean of the task success rates plus or minus about two standard errors. The next section explains it together with the Wilson, exact, and beta intervals.

::: {.table #tbl-c14-methods title="95% intervals of M1-H1 in the coding project (simulated data, 60 tasks, 291 valid trials; the first six rows are computed by task)"}
| Method | Interval | Coverage |
| --- | --- | --- |
| Wilson, number of tasks | 51.4–75.0 | 99.4 |
| Exact interval | 50.6–76.0 | 99.6 |
| Beta interval | 51.3–75.0 | 99.4 |
| Wilson, effective number of tasks 119 | 55.1–72.1 | 95.4 |
| t interval | 55.4–72.6 | 95.0 |
| Bootstrap | 55.4–72.6 | 94.3 |
| Wrong: trials as independent samples | 58.3–69.2 | 76.6 |
:::

The numbers in the table are percentages. The first three rows are 23 to 25 percentage points wide and the middle three about 17. The last row treats the 291 trials as 291 independent samples. Its interval is only 11.0 points wide and looks precise, but it covers the true value only about three times in four. Miller makes the same point about question-answering evaluations. When each question is answered K times, a standard error computed over all K times N answers is inconsistent, because the answers to one question are not independent draws. Inconsistent means that it does not approach the right value however many questions there are [@miller2024adding].

The sources of variance show why the gap is so large. The measured success rate of a task may lie near the overall average or far from it, for two reasons. Tasks are harder or easier, so their true success probabilities differ. And each task gets only k trials, so its measured rate is not exactly its true probability. Adding the variances of these two parts and averaging over n tasks gives the variance of the average success rate:

$$
\begin{aligned}
\operatorname{Var}(\hat p) &= \frac{1}{n}\Big(\sigma^2_{\text{task}} + \frac{\overline{p(1-p)}}{k}\Big) \\
&= \frac{p(1-p)}{n}\Big(\rho + \frac{1-\rho}{k}\Big),
\end{aligned}
$$ {#eq-c14-var}

The first line adds up the two parts just described, and the second line rewrites the same quantity with $\rho$; the derivation is in this chapter's advanced section. The symbols are:

- $\hat p$ is the measured average success rate, and $p$ is its true value.
- $\sigma^2_{\text{task}}$ is the variance between tasks of $p_t$, the true success probability of task t. This is the part due to harder and easier tasks.
- $\overline{p(1-p)}$ is the average of $p_t(1-p_t)$ over tasks, which is the variance of one trial of a given task. Divided by k, it is the part due to the limited number of trials.

More trials shrink only the second term in the parentheses. The first term comes from the differences between tasks, and only more tasks shrink it. Treating all trials as independent samples amounts to assuming $\rho = 0$, for a variance of $p(1-p)/(nk)$. The differences between tasks are then taken not to exist, and the interval is too narrow.

This is the formula [@sec-tasks] used to estimate the number of tasks. The half-width of the interval is about 1.96 times the square root of this variance; once the half-width wanted is fixed, the formula can be solved for $n$. That chapter found that, with a success rate of 50%, 3 trials per task, and $\rho = 0.4$, about 58 tasks are needed to bring the half-width down to 10 percentage points.

@fig-c14-width shows how the half-widths of three intervals change with the number of trials per task. With 60 tasks, 5 trials per task, $\rho = 0.4$, and a success rate of 50%:

- The interval computed by task is plus or minus 9.1 percentage points. However many trials are run, it cannot get narrower than plus or minus 8.0.
- Treating the 300 trials as independent samples gives plus or minus 5.7, and only about 78% of such intervals cover the true value.
- The interval with the number of tasks as the sample size does not change with the number of trials. The figure computes it by the normal approximation, which is close to the Wilson interval of the next section. That section also explains why it is too wide and why it is still useful.

```{figure}
//| figure: c14-width
//| label: fig-c14-width
//| fig-cap: "Interval width against the number of trials per task (computed by the normal approximation, success rate 50%). Top: the half-width of the 95% interval computed by task (solid line) falls as trials are added but stops at the floor shown by the dashed line, which is set by the differences between tasks; with all trials treated as independent samples (red dashed line) it keeps narrowing; with the number of tasks as the sample size (dotted line, by the normal approximation) it does not change with the number of trials. Bottom: the share of intervals computed in the latter two ways that cover the true value; for the by-task interval it is 95%. Drag the number of tasks and ρ, the correlation of two trials of a task, to see how the floor and the two coverage curves move."
```

The error rates of a grader also need an interval computed by task, except that each is a ratio whose denominator varies from task to task. In [@sec-code-grading], a grader's false positive rate and false negative rate are estimated from human annotation. The denominator of the false positive rate is the trials that people judged failed, and that of the false negative rate is the trials that people judged successful. The trials of one task are often judged right together or wrong together, so the unit is still the task. But when several trials of each task are annotated, the error rate cannot be computed for each task and then averaged. Many tasks have no trials of one of the two kinds, so their proportion is undefined, and the average of the per-task proportions does not equal the overall proportion.

The estimate is the pooled ratio, the total number of misjudgments divided by the total number of trials in the denominator. For the interval, bootstrap over tasks: take all the annotated trials of a drawn task along together, and recompute this ratio each time. The standard error of the ratio estimator from survey sampling, computed with the task as the unit, also works. When there are few tasks, follow [@sec-code-grading]: annotate only 1 trial per task and use the ordinary Wilson interval. When there are only 0 to 2 misjudgments, report the exact interval or a one-sided upper bound instead, for the reason given in the next section.

The same reasoning extends one level up, where the unit of analysis can be a person. In [@sec-simulated-users], a check was planned: real people hold a batch of conversations, and the results are compared with those of the simulated user. The conversations of one person are correlated too: some people are brief, some like to ask follow-up questions. If each person does a set of tasks of their own, tasks are nested in people and the unit of analysis is the person. Combine by person first, compute the interval over people, and have the bootstrap draw people with replacement, taking all of a person's conversations along together.

The design in that chapter is a different case, in which people and tasks are crossed: each person does 4 tasks, and the same task is done by different people. When both people and tasks are random sources, each has to be resampled separately. Draw a full set of people with replacement, and draw a full set of tasks with replacement. A conversation then counts as many times as the product of the number of times its person and its task were drawn. Crossed data are unbalanced when not everyone does every task. Owen shows that on unbalanced crossed data this procedure gives a variance slightly too large, and cites McCullagh's result that no bootstrap is exact for crossed data [@owen2007pigeonhole]. Tasks grouped by code repository or by business area raise the same problem, which [@sec-one-system] handles with the design effect.

## Which interval to choose {#sec-intervals-binomial}

Start with the simplest case: n independent units, each with only two possible results, success or failure, for example one trial per task. With x successes the success rate is $\hat p = x/n$. The textbook interval is $\hat p \pm 1.96\sqrt{\hat p(1-\hat p)/n}$, called the normal approximation interval or the Wald interval. Under the root, $\hat p(1-\hat p)/n$ is the variance of the success rate, and its square root is the standard error. The formula therefore says: go 1.96 standard errors to each side of the measured success rate.

The number 1.96 comes from the central limit theorem: when many independent quantities are averaged, the distribution of the mean is close to a normal distribution. A normal distribution is bell-shaped, centered on its mean, and symmetric on both sides, with about 95% of its values within 1.96 standard deviations of the center. When n is not large, or the success rate is close to 0 or 1, this approximation is poor.

@fig-c14-coverage computes exactly the coverage of four intervals, that is, the probability that the interval covers the true success rate when that rate has a given value. A good interval should be close to 95% everywhere. The curves are jagged because the number of successes can only be an integer. When the true success rate moves slightly, the set of success counts whose interval covers it changes.

The normal approximation interval does worst. Brown, Cai, and DasGupta call its coverage chaotic, and say that the chaos is far more persistent than people think. With 100 trials, for example, the coverage is 95.2% at a true success rate of 10.6% but only 91.1% at 10.7% [@brown2001interval]. Computed as in the figure, at a true success rate of 50% the coverage is 90.4% with 18 trials and still only 91.9% with 40, in agreement with their paper. It is worse when the success rate is near 0 or 1: with no success at all, this interval shrinks to the single point [0, 0] and says nothing.

```{figure}
//| figure: c14-coverage
//| label: fig-c14-coverage
//| fig-cap: "Coverage of four binomial intervals (computed exactly, not simulated). The horizontal axis is the true success rate and the vertical axis is the probability that a 95% interval from n independent trials covers the true value; the dashed line is the nominal 95%. The normal approximation (Wald) is below 95% at most positions and drops sharply near 0 and 1. The Wilson and beta intervals mostly swing around 95%, but have very narrow dips right next to 0 and 1; at n = 5 Wilson falls to about 83%. The exact interval is never below 95%, at the price of being too wide. Drag the number of trials to see how the jagged shape changes with n."
```

The other three intervals are computed as follows, and each has its strength and its price.

**Wilson interval.** It does not add a fixed width on each side of the estimate. It goes through the possible true success rates and keeps all those that "do not much contradict" the observed one. To compute it, replace the variance $\hat p(1-\hat p)$ in the normal approximation by the still undetermined $p(1-p)$, and solve a quadratic equation. The center of the result is pulled toward 50%, the ends never go beyond 0 and 1, and with no success at all it still gives an upper limit. With 20 trials and a true success rate between 10% and 90%, its average coverage is 95.3% and its lowest is 92.6%. In the case cited in [@sec-tasks], 9 of 52 unauthorized actions were missed (17%). The range of about 9% to 30% given there is the Wilson interval, more precisely 9.4% to 29.7%.

Closer to the two ends there are exceptions. They concern a single proportion, for example 1 trial per task or the calibration sample for a grader's error rate. When the true proportion is around 1/n or smaller (or equally close to 1), the coverage has a few very narrow dips. A dip lies at the lower end of the interval for x successes. If the true value is slightly below this end, every sample with x or more successes gives an interval that misses it. The deepest dip is just below the lower end for x = 1. At n = 20, the coverage falls to 83.7% where the true value is slightly below 0.89%, and for larger n it is also about 84%. When the true value is 1/n it is about 92%.

So when there is a single proportion and only 0 to 2 successes or failures, report the exact interval or a one-sided upper bound instead. Brown et al. note that except where p is very close to 0 or 1, the coverage of the Wilson interval fluctuates acceptably near 95% [@brown2001interval]. For small n (they draw the line at 40), they recommend the Wilson interval or one version of the beta interval below. That version is the equal-tailed Jeffreys interval, which leaves 2.5% on each side.

**Exact interval.** The binomial distribution is the distribution of the number of successes in n independent trials with the same probability of success each time. The Clopper-Pearson interval is constructed directly from it and guarantees coverage of at least 95% at any true success rate. The price of the guarantee is that it is too wide: with 20 trials the average coverage is 97.4%. Brown et al. call it wastefully conservative, and Bowyer et al. also say it is too conservative in practice [@brown2001interval; @bowyer2025position]. It can be used where "never below 95%, whatever the case" is required, such as reporting an upper bound on the rate of safety violations to a regulator.

**Beta interval.** This is a Bayesian procedure: first assume which values the true success rate may take, then correct the assumption with the data. The beta distribution is a family of distributions between 0 and 1 whose shape is controlled by two parameters. The starting point assumes that the true success rate is uniformly distributed between 0 and 1, which is the Beta(1, 1) prior. After x successes in n, the distribution of the true success rate becomes Beta(x + 1, n − x + 1), called the posterior distribution. Its middle 95% is the credible interval. It can be read directly as "under this prior, the true success rate lies in it with 95% probability".

In value it is very close to the Wilson interval. Its weakness is near the boundaries: with no success at all, its lower end is still slightly above 0. Bowyer et al. recommend the Wilson interval or this beta interval for small samples [@bowyer2025position]. The Jeffreys interval that Brown et al. recommend is the same procedure with the prior changed to Beta(1/2, 1/2).

With no success at all, three upper limits give similar numbers. Take 20 trials as an example. The upper end of the Wilson interval is $3.84/(n + 3.84)$, where 3.84 is the square of 1.96, which gives 16.1%; the exact interval gives 16.8%. The third is the one-sided 95% upper bound. When something never occurs in n trials, [@sec-agent-vs-model] says that its rate is roughly below 3/n, and that is an approximation of this bound. The exact formula is $1 - 0.05^{1/n}$: if the rate were just this value, the probability of seeing none in n trials would be only 5%. For 20 trials it is 13.9%, close to 3/20 = 15%. The upper end of a two-sided 95% interval corresponds to a one-sided 97.5% bound and is therefore slightly higher. All three say the same thing: after seeing none in 20, the rate may still be as high as about 15%.

Here n is the number of mutually independent units, and the bound holds only for the population that these units represent. When every trial is a newly drawn scenario or instance, the trial is the unit, and the bound holds for scenarios drawn in the future. When the same batch of tasks is run several times each, two statements are possible. Suppose it never occurs in 20 tasks with 3 trials each:

- For the rate on new tasks or after deployment, the unit is the task and n is the number of tasks. The one-sided 95% upper bound is 13.9%.
- For these 20 tasks alone, the count of 60 can be used and the bound is 4.9%. What it bounds is $\bar p$, the average of the rates $p_t$ of these 20 tasks. The reason: when the trials of one task are mutually independent, the probability of seeing none in the 60 is the product of the 60 factors $1 - p_t$. This product is no greater than $(1 - \bar p)^{60}$.

In a report, give first the bound that matches the conclusion, and state which population it holds for.

Now return to the case of several trials per task. The simplest use is to compute the success rate of each task and put two numbers into the Wilson interval. Their average serves as the "proportion of successes", and the number of tasks as n. The correlation between trials does not make an interval computed this way too narrow. A task success rate between 0 and 1 has a variance of at most $p(1-p)$, reached when every task's success rate is either 0 or 1. With the number of tasks as the sample size, the Wilson interval computes with exactly this maximum.

The price is that it is too wide when tasks have several trials. The simulations of `coverage.py` give its coverage, and its average width as a multiple of that of the t interval:

- 60 tasks with 5 trials each (@tbl-c14-methods): 99.4% and 1.31 times; on this data set, 23.6 against 17.3 percentage points.
- 20 tasks with 3 trials each: 98.8% and 1.10 times.
- With only 1 trial per task it is the ordinary Wilson interval, and the dips at the two ends described above come with it.

Its strength shows when tasks are few and the success rate is close to 0 or 1. That is exactly where the other procedures fail, as the next two sections will show.

The exception above for counts of 0 to 2 applies here as well, but the count has to be converted. Multiply the average success rate by the number of tasks and treat the product as the number of successes among n tasks. This number need not be an integer; when the average success rate of 24 tasks is 0.958, for example, the equivalent number of failures is about 1. When the equivalent number of successes or failures is no more than 2, use it to compute the exact interval or a one-sided upper bound; otherwise use the Wilson interval. The scripts and figures of this book all follow this rule.

There are two ways to get an interval that is not too wide. One is the t interval: the mean of the task success rates, plus or minus a multiple of the standard error. The multiple is the 97.5% quantile of the t distribution, 2.09 for 20 tasks. A quantile is the number below which a given share of the values fall. Student's t distribution has heavier tails than the normal distribution, so the multiple is a little larger than 1.96. This makes up for the fact that the standard deviation is itself estimated.

The other is to replace the sample size in the Wilson interval by the effective number of tasks: the number of independent trials that these data are worth. It is $\hat p(1-\hat p)$ divided by the variance estimated from @eq-c14-var, times a compensation factor given in the advanced section. In survey sampling, this use of an "effective sample size" has long been applied to proportions from cluster samples [@franco2019comparative]. The effective number of tasks of M1-H1 is 119, between its 60 tasks and its 291 trials, and the interval is 55.1% to 72.1%.

Both procedures have coverage close to 95% on the companion simulated data. When the success rate is close to 0, the t interval fails, and the version with the effective number of tasks also becomes too narrow. When the equivalent number of successes or failures is no more than 2, both procedures likewise switch to the exact interval. Franco et al. caution that when the effective sample size itself is not estimated accurately, all intervals of this kind become too narrow [@franco2019comparative].

@tbl-c14-choose sums up the choice.

::: {.table #tbl-c14-choose title="How to choose an interval for a success rate"}
| Situation | What to use | Reason |
|---|---|---|
| Default; all the more when tasks are few or the success rate is close to 0 or 1 | Wilson interval by task, with the number of tasks as the sample size | Correlated trials do not make it too narrow; far more reliable near 0 or 1 than the t interval and the bootstrap |
| Only 0 to 2 successes or failures: for a single proportion (1 trial per task, a calibration sample) count them directly; with several trials per task, use the average success rate times the number of tasks | Exact interval or one-sided upper bound | Wilson has dips as low as about 84% where the true value is below about 1/n |
| Fairly many tasks, success rate not near 0 or 1 | t interval, or Wilson interval with the effective number of tasks | Width close to what is actually needed |
| A guarantee that "coverage is not below 95%" is required | Exact interval | Conservative, but guaranteed |
| A statement of "the probability that the true value lies in it" is wanted | Beta interval | A Bayesian reading; the prior must be stated |
| The statistic has no formula, or the data have several levels | Bootstrap over the topmost unit | Needs no formula; too narrow when tasks are few |
:::

## The bootstrap {#sec-intervals-bootstrap}

The bootstrap was proposed by Efron [@hesterberg2014teachers]. The idea is to let the sample at hand stand in for the population that cannot be seen. Given the success rates of n tasks, draw n times with replacement from these n numbers. This gives a new sample, in which some tasks appear twice and some not at all; take its mean. Resampling like this 2,000 times gives 2,000 means, whose distribution approximates the sampling distribution. Their 2.5% and 97.5% quantiles, which cut off the lowest 2.5% and the highest 2.5%, form an interval called the percentile interval. The bootstrap row of `intervals.py` is computed this way. The unit that is resampled must be the unit of analysis described in [@sec-intervals-unit], here the task: when a task is drawn, all its trials come along together.

The strength of the bootstrap is that it needs no formula. Some quantities lack a simple formula for the standard error: a median, the difference between two systems' medians, a mean after removing the highest and lowest 10%, or a ratio. The bootstrap still gives them an interval. When the data have several levels, resampling the topmost unit is enough. A statistic is a number computed from data. For one with a ready formula, such as the average success rate, the bootstrap has little advantage. Miller holds that the bootstrap is unnecessary unless the sampling scheme or the estimator is complicated [@miller2024adding].

The bootstrap has several known failures, drawn in @fig-c14-bootstrap.

```{figure}
//| figure: c14-bootstrap
//| label: fig-c14-bootstrap
//| fig-cap: "The bootstrap over tasks (simulated data). The success probabilities of the tasks are drawn from a beta distribution with an adjustable mean and a within-task correlation of 0.4. Top: the success rate of each task in this set. Middle: the distribution of the average success rate over 2,000 resamples of the tasks, with three 95% intervals below it; the dashed line is the true value. Bottom: the share of each of the three intervals that covers the true value as the number of tasks changes, with 1,000 simulations per point. Set the average success rate to 3% and press 'Draw another set of tasks', and you will meet a set without a single success: the bootstrap interval shrinks to a point."
```

**When everything succeeds or everything fails, the interval shrinks to a point.** If the sample contains only zeros, every resample contains only zeros. Bowyer et al. give two real examples. On a 20-question tool use evaluation from LangChain, the intervals computed by the central limit theorem either extend beyond 0 and 1 or shrink to zero width. On AIME 2025 II, with 15 questions, the central limit theorem intervals likewise shrink to zero width in some cases and extend beyond 0 and 1 in others. The bootstrap intervals also shrink to zero width [@bowyer2025position].

For a system with a low success rate this happens easily when tasks are few. Set the average success rate in @fig-c14-bootstrap to 3% and press "Draw another set of tasks" a few times. A set of tasks without a single success will turn up. The bootstrap interval and the t interval are then both 0 to 0, and the Wilson interval is 0 to 16.1%.

**With few tasks it is too narrow.** There are two reasons. The variance of the resampled means is only $(n-1)/n$ times the variance of the real sampling distribution. The percentile interval also in effect uses the normal multiple of 1.96 in place of the t multiple. Hesterberg writes that the commonly used bootstrap percentile interval undercovers in small samples [@hesterberg2014teachers]. On the companion simulated data, for M1-H1 in the coding project with 20 tasks and 3 trials each, the bootstrap covers 92.8% and the t interval 94.4%. With 60 tasks and 5 trials each, they cover 94.3% and 95.0% (`coverage.py`).

**When the success rate is close to 0 or 1, it fails more visibly.** Take an average task success probability of 3%, a correlation of 0.5 between two trials of the same task, and 20 tasks. With 3 trials per task, the t interval and the bootstrap cover only about 67%, while the Wilson interval with the number of tasks as the sample size reaches 97.6%. With only one trial per task, the first two cover only about 45%; the advanced section explains where this number comes from. The Wilson interval reaches 97.9% (`coverage.py --beta 0.03,0.5`).

**Statistics such as the median are unreliable when tasks are few.** Hesterberg points out that the ordinary bootstrap does poorly for the median and other quantiles in small samples [@hesterberg2014teachers].

The bootstrap therefore suits cases with fairly many tasks, a success rate not near 0 or 1, and a statistic without a ready formula. With only twenty or thirty tasks, its interval has to be read side by side with the Wilson interval.

## When there are few tasks {#sec-intervals-small}

In a 2025 position paper, Bowyer, Aitchison, and Ivanova argue against intervals based on the central limit theorem when there are fewer than a few hundred data points [@bowyer2025position]. In their simulation the true success rate is uniformly distributed between 0 and 1. With 100 independent questions, the 95% normal approximation interval covers the true value only 92.5% of the time on average. With fewer questions it does worse, and such intervals are generally too narrow, that is, they understate the uncertainty. Their recommendations depend on the case:

- When questions are independent, use the Wilson interval or the beta interval with a uniform prior.
- When questions are grouped, only one Bayesian method that models the groups reached the nominal coverage, the stated 95%, in their simulations. They write that, to their knowledge, no ready-made frequentist method (one that sets no prior, such as the t interval) suits such small grouped samples.
- To compare two models, use a Bayesian method for the interval of the difference.

The paper also has reservations. The authors do not dispute that methods based on the central limit theorem "are usually sufficient in practice when their assumptions are satisfied". The "few hundred" in the title does not mean that a hard limit exists either.

In the five projects of this book, having few tasks is the normal state. The companion simulated data have only 20 tasks each for the long-running business and open-ended research projects, and 30 for the robot. The comparison with real people in [@sec-simulated-users] reads 20 conversations. When [@sec-code-grading] estimates the error rates of a grader, the calibration sample is only a few dozen to a hundred human annotations. In these cases use the Wilson interval with the number of tasks as the sample size. It is too wide, but it does not mislead anyone into thinking that the measurement is precise. When there are only 0 to 2 successes, failures, or misjudgments, follow the exception in [@sec-intervals-binomial] and report the exact interval or a one-sided upper bound instead. With several trials per task, this count is the average times the number of tasks.

With few tasks, it matters more to say in advance what this evaluation can tell apart. With 20 tasks and a success rate near 50%, the Wilson interval with the number of tasks as the sample size is plus or minus about 20 percentage points (@fig-c14-width is drawn by the normal approximation and reads 21.9). Even with 3 trials per task and $\rho = 0.4$, @eq-c14-var still gives plus or minus about 17 points. Such an evaluation can separate systems at 30% and 70%, but not systems at 45% and 55%. Writing this sentence in the report is more useful than giving a precise-looking 52.5%.

Rates close to 0, such as those of violations, unauthorized actions, and leaks, are in a similar position: not having seen one does not mean that they are rare. With none seen in 50, as [@sec-simulated-users] worked out, the one-sided 95% upper bound is still 5.8%; with 5 seen in 100, the interval is 2.2% to 11.2%. For such quantities, report the upper bound and state the number of trials. When a rate has to be shown to be below some very small value, the number of trials needed can be worked out backward. For example, if none is seen, bringing the upper bound below 1% takes about 300 trials with the one-sided 95% bound, and about 380 with the two-sided 95% Wilson interval.

## Continuous outcomes: funds, ratings, and partial credit {#sec-intervals-continuous}

The final funds of a long-running business agent, the expert ratings of open-ended research, and the partial credit of [@sec-code-grading] are not results of the success-or-failure kind. The rule for the unit of analysis stays the same: first average the trials of each task, then compute an interval for the mean of the tasks. Use the t interval or the bootstrap over tasks, both of which are in `intervals.py`; the Wilson, exact, and beta intervals apply only to proportions.

The difficulty with continuous outcomes is skewness: the tail of the distribution is longer on one side than on the other. Incomes are like this: a few very large values pull up the mean. Final funds have a floor of 0, where the trials that go bankrupt end up. Of one system's few trials, one may go bankrupt while two make money.

@fig-c14-skew shows this for M3-H1 in the long-running business project of the companion simulated data. Over 20 scenario configurations and 55 valid trials, 7 went bankrupt, and in 20 the final funds were below the starting funds of 1,000. Averaging within a scenario first dilutes part of the extremes of single trials. The interval is then computed over the 20 scenarios:

- The mean is 2,304, and the generating model's true value, 2,495, lies within both intervals below.
- The t interval is 1,527 to 3,081, symmetric on both sides of the mean.
- The bootstrap interval is 1,612 to 3,034 (`intervals.py`; the figure shows another round of resampling, 1,637 to 3,042). It is slightly asymmetric, its upper end about 730 from the mean and its lower end about 690.

The asymmetry arises because the distribution of scenario means is skewed to the right. A few scenarios where the business did well pull the mean up, and the median is only 2,022. The bootstrap interval is also somewhat narrower, which is the small-sample narrowness described in [@sec-intervals-bootstrap]. For M1-H1 in open-ended research, the mean of the two experts' ratings is 2.78, the t interval is 2.44 to 3.12, and the true value is 2.82.

```{figure}
//| figure: c14-skew
//| label: fig-c14-skew
//| fig-cap: "Continuous outcomes by task (simulated data). Top: each row is a task, the dots are the results of its trials, and the vertical tick is the task's mean; the outcome is final funds for the long-running business project and the mean of two experts' ratings for open-ended research. Bottom: the distribution of the 20 task means, with the t interval and the bootstrap interval over tasks; the triangle is the median and the dashed line is the generating model's true value. The intervals take the task as the unit. The ends of the bootstrap interval depend on the random numbers used for resampling; the figure shows one round, and the values that the script intervals.py gives differ from it by less than 50."
```

Skewness makes the normal approximation converge slowly: it takes a great deal of data to become accurate. Hesterberg's example is a moderately skewed population such as the exponential distribution. A 95% t interval should miss 2.5% on each side. For the actual rate on each side to be within 10% of this nominal value, a sample of about 5,000 is needed [@hesterberg2014teachers]. Twenty tasks are far from enough, so when skewness is evident, report the t interval and the bootstrap interval side by side. If they differ much, skewness is at work, and both ends of the interval have to be read with caution.

Whether to report the mean or the median depends on what the decision cares about. For the expected return, look at the mean: one bankruptcy and one large profit offset each other, which is exactly the overall total an operator cares about. For "what a typical run will look like", look at the median. A tail event such as bankruptcy is reported separately as a proportion. Its unit of analysis is still the scenario. Compute the bankruptcy proportion of each scenario first, then a Wilson interval with the number of scenarios, 20, as the sample size. This is the procedure for the success rate in [@sec-intervals-binomial]. The report also gives the count, as in "7 bankruptcies in 55 trials".

Partial credit is also averaged by task. For the single task "clear the table", [@sec-code-grading] ran a bootstrap over its 60 trials; the unit there is the trial, because the question is only about that one task. For partial credit on a set of tasks, average by task first and then compute the interval with the task as the unit.

## The logic of a test {#sec-intervals-test}

An interval answers "roughly where is the true value". Many decisions ask another question: "is the new version better than the old one". A hypothesis test is a way of turning such a question into a rule. This section first uses simulation to show how it works, and then gives the definition.

@fig-c14-test simulates two versions that each run 3 trials on the same 60 tasks. The difference is taken task by task, and "a difference" is called when the 95% interval of the difference excludes 0. The same evaluation is simulated 200 times in each of two worlds:

- In the world where the two versions are in fact equally good, 7 evaluations call a difference, or 3.5%. All of these are wrong calls, because no difference exists.
- In the world where the new version is in fact better by 8 percentage points, only 77 evaluations call the difference, and 123 see none, or 61.5%. These are wrong calls too.

When the number of tasks rises to 200, the first kind of wrong call happens 8 times, or 4.0%, still around 5%. The second kind drops to 32 times, or 16.0%.

```{figure}
//| figure: c14-test
//| label: fig-c14-test
//| fig-cap: "Two kinds of error in a test (simulated data, constructed example). Two versions each run 3 trials on the same tasks, whose success probabilities are uniformly distributed between 20% and 80%. The difference is taken task by task, and a difference is called when its 95% interval excludes 0. Each dot is the difference measured by one evaluation; filled dots call a difference and hollow circles call none. The upper and lower rows are 200 simulations each, and the dashed lines are their true differences. Every filled dot in the upper row is a false positive, and every hollow circle in the lower row is a false negative."
```

These are the two kinds of error of a test. In the words of [@sec-decisions]:

- Calling a difference that does not exist is a false positive, which statistics calls a type I error. The probability of this error in the world of "no difference" is the significance level. Here it is 5%: the rule uses the two-sided 95% interval, which has a 5% chance of not covering 0 when the difference is 0.
- Missing a difference that does exist is a false negative, called a type II error. The probability of calling a difference at a given true difference is the power; the higher the power, the rarer this error. In the figure the power is about 39% with 60 tasks and a difference of 8 percentage points, and about 84% with 200 tasks.

The assumption of "no difference" is called the null hypothesis. Another common way of reporting is the p-value: the probability, assuming the null hypothesis holds, of a result at least as extreme as this one. The smaller the p-value, the less such a result looks like chance. A p-value below 0.05 is the same judgment as a two-sided 95% interval that excludes 0. This book therefore reports intervals throughout: an interval also gives the direction and the size.

Several rules follow from these two kinds of error:

- Seeing no difference is not the same as there being none. With 60 tasks, a real improvement of 8 percentage points goes unseen in about six evaluations out of ten.
- Significant does not mean large, either. With enough tasks, a very small difference is also significant, and whether it is worth caring about depends on the difference itself.
- Relaxing the significance level from 5% to 10% makes false negatives fewer and false positives more frequent. The two errors trade off against each other, and only more tasks or less noise can lower both.

The problem with the table in Miller's example is that it looks only at the point estimates, the single measured numbers, and not at the interval of the difference. The interval of the 2.5-point lead on MATH excludes 0. For the other two, where the deficits look larger, the intervals both include 0 [@miller2024adding].

How to pair two systems task by task is the subject of [@sec-comparison]. The same chapter covers how to control wrong calls when many systems are compared in pairs, and how many tasks give enough power.

::: {.principle}
**Question**: How much can a success rate tell?

**Principle**: Every reported number carries an interval, and the interval takes the task as the unit of analysis. First combine the trials of each task into one number, then compute the interval over tasks. The trials of one task are not independent samples; when there are people or groups of tasks above the tasks, the topmost independent unit is the one that counts. The width of the interval says what this evaluation can tell apart, not whether the system is good.

**Simplest option**: One number per task (its success rate), and a Wilson interval with the number of tasks as the sample size.
:::

::: {.advanced title="Sampling distributions, coverage of intervals, beta intervals, and the bootstrap"}
This section derives several conclusions used in the main text, and assumes that the reader is familiar with expectation, variance, and conditional expectation. The following are derived in full:

- the expectation, variance, and sampling distribution of the success rate estimator under the binomial model;
- the variance of the average success rate under two-stage sampling, the estimation of $\rho$, and why an interval with the number of tasks as the sample size does not understate the variance;
- the construction of the Wilson interval, the relation between the exact interval and the beta distribution, the upper bound on the coverage of the normal approximation interval near the boundaries, and the conjugate update of the beta prior;
- the effective number of tasks, the factor by which the bootstrap variance is too small, and why nested data are resampled only at the topmost level;
- the correspondence between intervals and tests, with a check of the power in the test figure by the normal approximation.

The following are given only in overview with pointers to the literature: the full comparison of the coverage of binomial intervals [@brown2001interval], improved bootstrap intervals [@hesterberg2014teachers], and the pigeonhole bootstrap for crossed data [@owen2007pigeonhole]. The design effect when tasks are grouped by repository or by area, and the beta-binomial model, are in the advanced section of [@sec-one-system].

#### The binomial model and the sampling distribution of the estimator {#sec-intervals-adv-model}

Start with the simplest case: each task gets only one trial, tasks do not differ, and the n trials are mutually independent, each succeeding with probability $p$. The number of successes $X$ follows a binomial distribution, and the probability that it takes the value $x = 0, 1, \dots, n$ is

$$
P(X = x) = \binom{n}{x} p^x (1-p)^{n-x}.
$$ {#eq-c14-binom}

The estimator of the success rate is $\hat p = X/n$. $X$ is the sum of n independent variables that take the value 0 or 1, each with expectation $p$ and variance $p(1-p)$, so

$$
\mathbb{E}[\hat p] = p, \qquad \operatorname{Var}(\hat p) = \frac{p(1-p)}{n}.
$$

The first formula says that $\hat p$ is unbiased: if the evaluation is repeated many times, the average of the estimates is the true value. The second gives the standard error $\sqrt{p(1-p)/n}$, which is largest at $p = 1/2$ and is 11.2 percentage points at $n = 20$. By the central limit theorem, for large n the distribution of $(\hat p - p)/\sqrt{p(1-p)/n}$ is close to the standard normal distribution. This is the common starting point of the normal approximation interval and the Wilson interval.

This sampling distribution is discrete: $\hat p$ can only take the $n + 1$ values $0, 1/n, \dots, 1$, with probabilities given by @eq-c14-binom. At $n = 20$ and $p = 0.5$, even the most likely value $\hat p = 0.5$ has a probability of only 17.6%, and the probability of falling between 0.3 and 0.7 is 95.9%. The jagged coverage discussed below comes from this discreteness.

When $p$ is near 0 the distribution is also asymmetric. At $n = 20$ and $p = 0.03$, the probability of $\hat p = 0$ is $0.97^{20} = 54.4\%$, that of $\hat p = 0.05$ is 33.6%, and the remaining 12.0% is spread over larger values. This distribution is squeezed against the left end with a tail to the right. The normal approximation treats it as a symmetric bell, and so it fails near the boundaries.

When each task gets $k$ trials and tasks differ, the number of successes of a task is still binomial given $p_t$, but $p_t$ itself varies from task to task. The next subsection derives the variance of the average success rate under this two-level model. When $p_t$ follows a beta distribution, the number of successes follows a beta-binomial distribution, which the advanced section of [@sec-one-system] uses.

#### The mean success rate under two-stage sampling {#sec-intervals-adv-twolevel}

Tasks $t = 1, \dots, n$ are drawn independently from the population, and their true success probabilities $p_t$ have mean $p$ and variance $\sigma^2_{\text{task}}$. Each task gets $k$ independent trials, the number of successes is $X_t \mid p_t \sim \text{Binomial}(k, p_t)$, and the task success rate is $x_t = X_t / k$. By the law of total variance,

$$
\begin{aligned}
\operatorname{Var}(x_t) &= \operatorname{Var}\big(\mathbb{E}[x_t \mid p_t]\big) \\
&\quad + \mathbb{E}\big[\operatorname{Var}(x_t \mid p_t)\big] \\
&= \sigma^2_{\text{task}} + \frac{\mathbb{E}[p_t(1-p_t)]}{k}.
\end{aligned}
$$

Also, $\mathbb{E}[p_t(1-p_t)] = p - \mathbb{E}[p_t^2] = p(1-p) - \sigma^2_{\text{task}}$. Write $\rho = \sigma^2_{\text{task}} / \big(p(1-p)\big)$, the share of the variance $p(1-p)$ of a single trial that comes from differences between tasks. The covariance of two trials $Y_{t1}, Y_{t2}$ of the same task is $\operatorname{Var}(p_t) = \sigma^2_{\text{task}}$, and the variance of each is $p(1-p)$. So $\rho$ is also their correlation coefficient. Substituting gives

$$
\begin{aligned}
\operatorname{Var}(x_t) &= p(1-p)\Big(\rho + \frac{1-\rho}{k}\Big), \\
\operatorname{Var}(\hat p) &= \frac{\operatorname{Var}(x_t)}{n},
\end{aligned}
$$

which is @eq-c14-var, with $\hat p = \frac{1}{n}\sum_t x_t$. $\operatorname{Var}(x_t)$ is estimated by the sample variance $s^2$ of the $x_t$, and the standard error is $s/\sqrt{n}$. This is the quantity used by the t interval and by Inspect's `stderr`.

The t interval uses the quantile of the $t_{n-1}$ distribution and not 1.96. The reason is that if the task success rates are approximately normal, $(\hat p - p)/(s/\sqrt n)$ follows a t distribution with $n - 1$ degrees of freedom. Its 97.5% quantile is 2.093 at $n = 20$ and 2.001 at $n = 60$. Task success rates are confined between 0 and 1 and are often skewed, so this is only an approximation. How good it is has to be checked by simulating the coverage.

$\rho$ can be estimated from data. Start with the variance within tasks. For the $k$ trials of task $t$, the expectation of the sample variance (with divisor $k - 1$) is $p_t(1-p_t)$. Averaging over tasks gives the estimate $\hat\sigma^2_{\text{within}}$ of the variance within tasks, which estimates $\mathbb{E}[p_t(1-p_t)]$. Now take the variance between tasks. By the formula above, the expectation of the sample variance $s^2$ of the task success rates is $\sigma^2_{\text{task}} + \mathbb{E}[p_t(1-p_t)]/k$. Subtracting gives $\hat\sigma^2_{\text{task}} = s^2 - \hat\sigma^2_{\text{within}}/k$ and $\hat\rho = \hat\sigma^2_{\text{task}}/(\hat\sigma^2_{\text{task}} + \hat\sigma^2_{\text{within}})$.

This is the estimate from a one-way random-effects analysis of variance. `allocation.py` computes it this way, with the corresponding correction when tasks have different numbers of trials. With only a few dozen tasks, the error of $\hat\rho$ itself is not small, and `allocation.py` also gives the standard errors of the two variance components. How to use it to divide a budget between tasks and trials is discussed in [@sec-one-system].

Treating the $nk$ trials as independent samples uses the variance $p(1-p)/(nk)$, whose ratio to the true variance is $1/\big(1 + (k-1)\rho\big)$. The half-width of the interval shrinks by the square root of the same ratio, so the actual coverage of the nominal 95% interval is about

$$
2\,\Phi\!\left(\frac{1.96}{\sqrt{1 + (k-1)\rho}}\right) - 1,
$$

where $\Phi$ is the standard normal distribution function. The simulation of @tbl-c14-methods draws tasks from the true success probabilities of these 60 tasks recorded in `truth.json`, and the $\rho$ of this population is 0.41. At $k = 5$ and $\rho = 0.41$ the formula gives about 77%, in agreement with the simulated 76.6%. Substituting $\rho = 0.34$, estimated from the data of M1-H1, gives about 80%.

An interval with the number of tasks as the sample size does not understate the variance, because $x^2 \le x$ for any random variable $x$ with values in $[0, 1]$, so

$$
\begin{aligned}
\operatorname{Var}(x_t) &= \mathbb{E}[x_t^2] - p^2 \\
&\le \mathbb{E}[x_t] - p^2 = p(1-p),
\end{aligned}
$$

with equality only when $x_t$ takes only the values 0 and 1, that is, when $\rho = 1$ or $k = 1$. The Wilson, exact, and beta intervals with the number of tasks as the sample size all compute the variance as $p(1-p)/n$, which is exactly this upper bound. They are about $1/\sqrt{\rho + (1-\rho)/k}$ times as wide as actually needed, about 1.39 times at $k = 5$ and $\rho = 0.4$.

In the simulation of `coverage.py`, the average width of the Wilson interval is 1.31 times that of the t interval, slightly less than this value. The quantile used by the t interval is slightly larger than 1.96, and the half-width of the Wilson interval is slightly smaller than that of the normal approximation. An upper bound on the variance is not a guarantee of coverage. At $k = 1$ this is the Wilson interval of a single proportion, and where the true value is very small it still has the dips described in the main text.

#### Construction and coverage of three binomial intervals {#sec-intervals-adv-binomial}

Let $X \sim \text{Binomial}(n, p)$, $\hat p = X/n$, and $z = 1.96$. The normal approximation interval starts from the central limit theorem, $(\hat p - p)/\sqrt{p(1-p)/n} \approx N(0, 1)$, and then replaces the unknown $p$ in the denominator by $\hat p$.

The Wilson interval does not make this replacement. It finds all $p$ that satisfy $|\hat p - p| \le z\sqrt{p(1-p)/n}$. Squaring both sides and collecting terms gives a quadratic inequality in $p$, $(n + z^2)p^2 - (2n\hat p + z^2)p + n\hat p^2 \le 0$. Its two roots are the two ends of the interval, written as a center plus or minus a half-width:

$$
\begin{aligned}
\text{center} &= \frac{\hat p + z^2/(2n)}{1 + z^2/n}, \\
\text{half-width} &= \frac{z}{1 + z^2/n}\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}.
\end{aligned}
$$ {#eq-c14-wilson}

The center is a weighted average of $\hat p$ and 1/2, with weights $n$ and $z^2$, so the smaller n is, the closer the center is to 1/2. When $\hat p = 0$ the upper end is $z^2/(n + z^2)$, the $3.84/(n + 3.84)$ of the main text. Finding all the parameter values that a test does not reject is called inverting the test, and the Wilson interval inverts the score test.

The exact interval inverts the test of the binomial distribution itself. After observing $x$ successes, the lower end $p_L$ is the value that satisfies $P(X \ge x \mid p_L) = 0.025$, and the upper end $p_U$ satisfies $P(X \le x \mid p_U) = 0.025$. The binomial and beta distributions are related by $P(X \ge x \mid p) = P(B \le p)$ with $B \sim \text{Beta}(x, n - x + 1)$. So $p_L$ is the 2.5% quantile of $\text{Beta}(x, n-x+1)$ and $p_U$ is the 97.5% quantile of $\text{Beta}(x+1, n-x)$, and `intervals.py` computes them this way.

The tail probability on each side is held to no more than 2.5%, so the coverage is at least 95% for every $p$. Because the number of successes is discrete, the coverage at most values of $p$ is strictly above 95%, so the interval is too wide.

The coverage of any interval procedure can be computed exactly:

$$
C(p) = \sum_{x=0}^{n} \binom{n}{x} p^x (1-p)^{n-x}\, \mathbf{1}\big[\, p \in \text{CI}(x) \,\big].
$$

@fig-c14-coverage computes this sum at 495 values of $p$. As $p$ moves continuously, $C(p)$ jumps whenever an end of the interval for some $x$ passes $p$, which is the source of the jagged shape. Brown et al. call it the lattice structure of the binomial distribution.

They compared the Wald, Wilson, Jeffreys, Agresti-Coull, and other intervals systematically. They pointed out that the chaos in the coverage of the Wald interval is far more persistent than people think. For small n they recommend the Wilson interval or the equal-tailed Jeffreys interval. For larger n the Agresti-Coull interval (add two successes and two failures, then use the normal approximation) can also be used, and above n = 40 the three are already very close. This section does not repeat their expansions and asymptotic comparisons [@brown2001interval].

The failure of the normal approximation near the boundaries can be read directly from this sum. At $x = 0$ the Wald interval is $[0, 0]$ and contains no positive $p$, so $C(p) \le 1 - (1-p)^n$, however good the interval is for $x \ge 1$. At $n = 20$ and $p = 0.03$ the right-hand side is $1 - 0.97^{20} = 0.456$.

The coverage of about 45% in the main text, with only one trial per task, sits just under this bound. There `coverage.py --beta 0.03,0.5 --tasks 20 --trials 1` gives 45.2% for the t interval and 45.0% for the bootstrap. The probability that all 20 tasks fail is then $0.97^{20}$, whatever the distribution between tasks. When all fail, the t interval and the bootstrap interval both shrink to 0 to 0. The upper end of the Wilson interval at $x = 0$ is $z^2/(n + z^2)$, or 16.1% at $n = 20$. It still covers 3%, so this bound does not limit it.

#### Beta priors and credible intervals {#sec-intervals-adv-beta}

Take the prior $p \sim \text{Beta}(a, b)$, with density proportional to $p^{a-1}(1-p)^{b-1}$. After observing $x$ successes in $n$, the likelihood is proportional to $p^x(1-p)^{n-x}$, and the posterior density is proportional to the product of the two, $p^{a+x-1}(1-p)^{b+n-x-1}$, which is again a beta distribution:

$$
\begin{aligned}
p \mid x &\sim \text{Beta}(a + x,\; b + n - x), \\
\mathbb{E}[p \mid x] &= \frac{a + x}{a + b + n}.
\end{aligned}
$$

A prior and a posterior that belong to the same family are called conjugate. $a = b = 1$ is the uniform prior, with posterior mean $(x + 1)/(n + 2)$; $a = b = 1/2$ is the Jeffreys prior. Taking the 2.5% and 97.5% quantiles of the posterior gives the equal-tailed credible interval. The prior amounts to having seen $a + b$ trials beforehand, $a$ of them successful. Its influence can therefore be neglected when $n$ is much larger than $a + b$; when $n$ is only in the teens, the prior must be stated in the report.

Compare this with the exact interval. Its lower end is a quantile of $\text{Beta}(x, n-x+1)$ and its upper end a quantile of $\text{Beta}(x+1, n-x)$, and the two bracket the posterior under the uniform prior, $\text{Beta}(x+1, n-x+1)$. In the description that Bowyer et al. quote, the exact interval corresponds to a Bayesian interval with the uniform prior removed [@bowyer2025position].

The uniform prior amounts to having seen one success and one failure beforehand, and pulls the interval toward 1/2. When the true success rate is very small, this pull is enough to carry the interval past the true value. At $n = 20$, the lower end of the beta interval for $x = 0, 1, 2, 3$ is 0.12%, 1.17%, 3.05%, and 5.45% in turn. If the true success rate is 3%, 2 successes are enough for the whole interval to lie above 3%. At $p = 0.03$, $P(X \ge 2) = 12.0\%$, so the coverage is 88.0%, and the value simulated by `coverage.py --beta 0.03,0.5 --tasks 20 --trials 1` is 88.4%. The lower end of the Wilson interval at $x = 2$ is 2.79% and still covers 3%; it begins to miss only from $x = 3$. $P(X \ge 3) = 2.1\%$, for a coverage of 97.9%.

#### The effective number of tasks {#sec-intervals-adv-neff}

The effective number of tasks replaces the sample size in the Wilson interval by a number that makes the binomial variance equal to the actual variance:

$$
n_{\text{eff}} = \frac{\hat p(1-\hat p)}{s^2/n}\left(\frac{z}{t_{n-1}}\right)^2,
$$ {#eq-c14-neff}

where $s^2$ is the sample variance of the task success rates and $t_{n-1}$ is the 97.5% quantile of the t distribution with $n - 1$ degrees of freedom. Leaving aside the last factor, @eq-c14-var gives the expectation of $n_{\text{eff}}$ as approximately $n/\big(\rho + (1-\rho)/k\big)$. This lies between $n$ and $nk$: it equals the number of tasks when $\rho = 1$ and the number of trials when $\rho = 0$. The last factor compensates for the sampling error of $s^2$ itself: with few tasks $t_{n-1}$ is larger than $z$, and the effective number of tasks becomes correspondingly smaller. In survey sampling, this adjustment was proposed by Korn and Graubard, and Dean and Pagano changed the numerator to the normal quantile. The factor here is the same as that of Dean and Pagano, with tasks as the clusters and the number of tasks minus one as the degrees of freedom [@franco2019comparative].

`intervals.py` further restricts $n_{\text{eff}}$ to $[n, nk]$. The lower limit comes from the variance bound above, and the upper limit is the total number of trials; when $\hat p$ is 0 or 1, or $s^2 = 0$, it takes $n$. With only one trial per task, $s^2 = \frac{n}{n-1}\hat p(1-\hat p)$, so $n_{\text{eff}}$ is smaller than $n$ and is set to $n$, and the interval reduces to the ordinary Wilson interval.

This interval was checked with `coverage.py`. The three success-or-failure projects in the companion simulated data have 15 base systems, with 60 tasks each for coding and travel, 30 for the robot, and 5 trials per task. On these its coverage is between 95.0% and 95.6%. When the mean task success probability is 3% with 60 tasks, and the within-task correlation is 0.2, 0.5, or 0.8, the coverage drops to between 89.8% and 91.9%. Franco et al. simulated the case in which within-cluster correlation exists and the design effect is estimated by a simple formula. All intervals of this kind then undercover, mainly because the effective sample size is not estimated accurately [@franco2019comparative].

#### The bootstrap: principle and failures {#sec-intervals-adv-bootstrap}

The bootstrap replaces the population distribution $F$ by the empirical distribution $\hat F_n$, which gives each observation probability $1/n$. It approximates the distribution of "n draws from $F$" by that of "n draws from $\hat F_n$". This is called the plug-in principle. For a mean, the variance of sampling from $\hat F_n$ can be computed directly. The variance of $\hat F_n$ is $\hat\sigma^2 = \frac{1}{n}\sum (x_t - \bar x)^2 = \frac{n-1}{n}s^2$, so the variance of the bootstrap mean is $\hat\sigma^2/n = \frac{n-1}{n}\cdot\frac{s^2}{n}$. That is $(n-1)/n$ times the usual estimate, and the standard deviation is $\sqrt{(n-1)/n}$ times as large.

When the data are roughly symmetric, the percentile interval is moreover approximately $\bar x \pm z\hat\sigma/\sqrt n$ and not $\bar x \pm t_{n-1} s/\sqrt n$. Multiplying the two factors, with 20 observations its width is only $\sqrt{19/20} \times 1.960/2.093 = 0.91$ times that of the t interval. For normal data, Hesterberg lists the one-sided non-coverage, whose nominal value is 2.5%: it is 4.8% with 10 observations, 3.6% with 20, and 3.0% with 40 [@hesterberg2014teachers]. This is most of the reason why the bootstrap interval in @fig-c14-skew is narrower than the t interval.

The cases of failure can all be read from the plug-in principle. The distribution $\hat F_n$ has probability only at observed values. When all of them are 0, $\hat F_n$ is a point distribution at 0, and no resampling can bring out any variation. A statistic may also fail to be smooth in $\hat F_n$. The median of a small sample, for example, can only take one of a few observed values, and its bootstrap distribution is a handful of discrete points. When the observations are not mutually independent, independent draws from $\hat F_n$ erase the correlation, which is why resampling must be by task and not by trial.

Improved procedures include the bootstrap-t interval and the bias-corrected and accelerated interval (BCa). Hesterberg compared several intervals on the exponential distribution, and the bootstrap-t interval did best. Its non-coverage on each side comes within 10% of the nominal value at a sample size of about 100, where the ordinary t interval needs about 5,000 [@hesterberg2014teachers]. What these procedures improve is the error caused by skewness; they cannot repair the structural failures above, and this section does not go into them.

#### Resampling nested and crossed data {#sec-intervals-adv-clusters}

The nested case: $m$ people each hold $k$ conversations of their own. Write $\bar y_i$ for the mean of person $i$ and $\bar y = \frac1m\sum \bar y_i$ for the overall mean. People are drawn independently, so $\operatorname{Var}(\bar y) = \operatorname{Var}(\bar y_i)/m$, and $\operatorname{Var}(\bar y_i) = \sigma^2_{\text{person}} + \sigma^2_{\text{within}}/k$ already includes the variation within people. When only people are resampled, the bootstrap variance approximates $\widehat{\operatorname{Var}}(\bar y_i)/m$, which is exactly what is needed. Suppose instead that people are drawn first and conversations are then resampled within each drawn person. The variation within people is then added once more, the variance is too large by about $\sigma^2_{\text{within}}/(mk)$, and the interval is too wide. Nested data are therefore resampled only at the topmost level.

The crossed case: person $i$ is crossed with task $j$, and not every pair is observed. Write the result as $Y_{ij} = \mu + a_i + b_j + e_{ij}$, with three random terms that come from the person, the task, and the combination of the two. There is now no independent topmost level: drawing only people treats the variation of tasks as fixed, and drawing only tasks ignores the variation of people. McCullagh proved that even in the fully balanced case no bootstrap gives the variance of the overall mean exactly.

The pigeonhole bootstrap that Owen studied resamples people and tasks separately with replacement. The weight of an observation is the product of the number of times its row and its column were drawn. Under a crossed random-effects model with imbalance and unequal variances, the expectation of the variance it gives is about

$$
\frac{(\nu_A + 2)\sigma^2_A + (\nu_B + 2)\sigma^2_B + 3\sigma^2_E}{N},
$$

while the true variance is about $(\nu_A\sigma^2_A + \nu_B\sigma^2_B + \sigma^2_E)/N$. Here $N$ is the number of observations, and $\sigma^2_A$, $\sigma^2_B$, and $\sigma^2_E$ are the variances of the three terms above. Pick an observation at random and count all the observations of its person: the expectation of this count is $\nu_A$, and $\nu_B$ is the same for tasks. The naive bootstrap that resamples only single observations gives about $(\sigma^2_A + \sigma^2_B + \sigma^2_E)/N$, which is far too small.

The pigeonhole bootstrap is thus slightly conservative. Owen writes that it is not overly so when each $\nu$ is much larger than 2 and $\sigma^2_E$ does not dominate [@owen2007pigeonhole]. In the comparison with real people in [@sec-simulated-users] each person does only 4 tasks, so $\nu_A = 4$ and the excess width will be somewhat more noticeable. Here it is better to err on the wide side.

#### How intervals and tests correspond {#sec-intervals-adv-test}

Suppose the estimator $\hat\delta$ of a difference is approximately normal with standard error $\text{SE}$. The rule "call a difference if the 95% interval $\hat\delta \pm 1.96\,\text{SE}$ excludes 0" is equivalent to $|\hat\delta|/\text{SE} > 1.96$, that is, to the two-sided 5% test rejecting the null hypothesis $\delta = 0$. When the true difference is 0, the probability of calling a difference is therefore the probability that the interval does not cover 0. It equals 1 minus the coverage of the interval at $\delta = 0$, so the type I error of the test is accurate only if the coverage of the interval is accurate. If the interval of the difference covers only 77%, like the wrong method in @tbl-c14-methods, the chance of calling a difference when there is none is about 23%, not 5%.

The same approximation can check the power in @fig-c14-test. When the true difference is $\delta$, $\hat\delta$ approximately follows $N(\delta, \text{SE}^2)$, and the probability of calling a difference is about $\Phi(\delta/\text{SE} - 1.96)$. The term from the other side, $\Phi(-\delta/\text{SE} - 1.96)$, can be neglected when $\delta$ is not too small. In the setting of the figure, the success probability on task $t$ is $p_t$ for the old version and $p_t + \delta$ for the new one, with 3 trials each. The expectation of the per-task difference $d_t$ is $\delta$ for every task, so the difficulty of the tasks cancels out in the difference and only the variation of the trials remains:

$$
\begin{aligned}
\operatorname{Var}(d_t) = \tfrac{1}{3}\,\mathbb{E}\big[\,&p_t(1-p_t) \\
&+ (p_t+\delta)(1-p_t-\delta)\,\big].
\end{aligned}
$$

When $p_t$ is uniformly distributed between 0.2 and 0.8, $\mathbb{E}[p_t(1-p_t)] = 0.5 - 0.28 = 0.22$; at $\delta = 0.08$ the formula gives about 0.145, for a standard deviation of 0.38. The power follows:

- With 60 tasks, $\text{SE} = 0.38/\sqrt{60} = 0.049$ and $\delta/\text{SE} = 1.63$, for a power of about $\Phi(-0.33) = 37\%$. The 200 simulations in the figure give 38.5%, with a simulation error of about 3 percentage points.
- With 200 tasks, $\text{SE} = 0.027$ and $\delta/\text{SE} = 2.98$, for a power of about 85%. The 200 simulations in the figure give 84.0%.

Both agree with the formula. The improvement of a real system will not be equally large on every task, and part of the variation between tasks will remain in the difference. How a paired comparison handles it, and how the power and the number of tasks needed are computed, is the subject of [@sec-comparison].
:::

## Design exercises {#sec-intervals-exercises .unnumbered}

::: {.exercise #exr-c14-1 title="Compute intervals for your project in two ways"}
Take one set of trial results from the project you chose, compute two 95% intervals by task, compare them, and then see how far off the wrong method is.

1. Put the results into the format of the companion simulated data: one trial per row, with the system under test, the task, the trial number, and the result, and a separate column for infrastructure errors.
2. Combine by task first, one number per task. First method: a Wilson interval with the number of tasks as the sample size, the simplest option of this chapter; for a continuous outcome use the t interval instead. Second method: a bootstrap over tasks, drawing tasks with replacement 2,000 times and taking the 2.5% and 97.5% quantiles. `code/stats/intervals.py` lists these two together with the others and the wrong method. It is best to write the bootstrap yourself first and then check it against the script.
3. Compare the two intervals. What is the ratio of their widths? Is the bootstrap interval symmetric? Are there tasks that succeed every time or fail every time, and what share are they? For a project with success-or-failure results, estimate $\rho$, the correlation of two trials of the same task, with `code/stats/allocation.py`. Compute from @eq-c14-var how wide the by-task interval should be, and compare it with the two intervals above.
4. Look at the wrong method: with all trials treated as independent samples, how much narrower is the interval than the by-task one? By the formula in the advanced section, what is its actual coverage, roughly?
5. Handle interrupted trials by the rule of [@sec-environments]. A termination the agent did not cause is fixed and redone and does not enter the success rate; a trial that ended by hitting a limit that also exists in deployment counts as a failure. Where the cause cannot be told (as in the companion simulated data), compute the first interval once with `--infra exclude` and once with `--infra fail`. The two bracket the range of the success rate, and the report gives both.
6. Write one sentence on what this evaluation can tell apart: at this interval width, how many percentage points apart do two systems have to be to be distinguished?

Data sources for each project, following @tbl-c03-exercises:

- Coding and operations, travel booking and customer service: use the results of the real run of @exr-c02-1, 20 tasks × 3 trials.
- Robot: use the results of @exr-c02-1, 20 tasks × 3 trials; compute the learned policy and the language model with a skill library separately.
- Long-running business, open-ended research: the first run has only 5 tasks × 2 trials, which is too few. Use `data/operations` (final funds) and `data/research` (the mean of two experts' ratings) from the companion simulated data instead, 20 tasks × 3 trials each. Take `M1-H1`, and use the t interval as the first method. Then turn the results into success or failure and compute the two intervals of the success rate once. For the long-running business use `--outcome beat_baseline`. For open-ended research follow the definition in `data/README.md`, where a mean of at least 3 from the two experts counts as a success, and compute it yourself.

Scale and estimate: no new trials, 0 tokens. With the results of Chapter 2, it takes about 1 hour to put the data in order and about 1 to 2 hours to run the scripts, compute, and write the statement. With the companion simulated data, it takes about 1 hour.
:::

::: {.exercise #exr-c14-2 title="Count the coverage on simulated data"}
Use `code/stats/coverage.py` to check what this chapter says about coverage. It resamples tasks from the true success probabilities recorded in `truth.json`, repeats each interval procedure ten thousand times, and counts how many intervals cover the true value.

1. Run the default settings on one system of the project you chose (`M1-H1` for coding and travel, `P3` for the robot), then run once with `--tasks 20 --trials 3` and once with `--tasks 20 --trials 1`. Note the coverage and width of the Wilson interval with the number of tasks as the sample size, the t interval, the bootstrap, and the wrong method.
2. Use `--beta 0.03,0.5 --tasks 20 --trials 3` to see which procedures stay reliable when the success rate is close to 0, then replace 0.03 by the lowest success rate in your project.
3. Run once more with `--fixed`: every simulation now uses the same set of tasks, and the true value is the average of this set. Explain why the coverage of every procedure is close to 100%: which part of the variance in the interval does not exist in this question?

The data for the long-running business and open-ended research do not have true task probabilities like those of the success-or-failure projects; use the data of the coding project.

Scale and estimate: 0 tokens; each run takes about 10 seconds to 1 minute, about 1 hour in all.
:::

## Further reading {#sec-intervals-reading .unnumbered}

- @miller2024adding: analyzes question-answering evaluations as experiments, with formulas and examples for the standard error, the standard error computed by group, repeated answers to one question, pairing by question, and power analysis.
- @bowyer2025position: why intervals based on the central limit theorem are unreliable with few data points; how the Wilson interval, the beta interval, and Bayesian methods that model groups perform in simulations; and a Bayesian procedure for comparing two models.
- @brown2001interval: a systematic comparison of intervals for a binomial proportion, why the coverage of the normal approximation interval is chaotic, and advice on choosing an interval.
- @hesterberg2014teachers: the principle of the bootstrap, why the percentile interval is too narrow in small samples, the effect of skewed data, and several improved intervals.
- @owen2007pigeonhole: resampling crossed data such as people and tasks or users and items, and why no exact procedure exists.
