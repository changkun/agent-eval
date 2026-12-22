---
status: done
---
# Statistics Reference {#sec-app-stats}

This appendix collects the formulas, thresholds, and rules used throughout the book. Each entry gives the formula, when to use it, when not to use it, the chapter that explains it, and the script and command that compute it. All commands are run from the root of the repository and need Python 3.10 or later and numpy; the companion simulated data are under `data/`, and all options of the scripts are in `code/README.md`. The sample size tables in the last section are computed by `code/stats/sizes.py`.

A few rules are used again and again in the book:

| Situation | Rule |
|---|---|
| The interval of one proportion | The Wilson interval; the exact interval when there are only 0 to 2 successes or failures |
| One system's success rate on a set of tasks | First compute the success rate of each task, then the interval with the number of tasks as the sample size; take the average success rate times the number of tasks as the number of successes (it need not be an integer), and choose the Wilson or the exact interval by the row above |
| Saying that a rate of occurrence is below a threshold, or that a success rate is at least a threshold | A one-sided 95% bound |
| The difference of two proportions with different units | The Newcombe interval |
| Two systems do the same tasks | Pair task by task, and compute the 95% interval of the difference |
| A new version is no worse than the old one | The lower end of the two-sided 95% interval of the difference is above the negative of the margin |
| The error rates of a grader | For the overall row, the pooled proportion and a bootstrap over tasks; for the small cells of each system, the Wilson interval, and the exact interval when the count is 0 to 2 |
| Power computed exactly from the binomial distribution | Plan with the sample size from which the power never again falls below 80% |

## One proportion {#sec-app-stats-proportion}

### The Wilson interval

$$
\begin{aligned}
\text{center} &= \frac{\hat p + z^2/(2n)}{1 + z^2/n}, \\
\text{half-width} &= \frac{z}{1 + z^2/n}\sqrt{\frac{\hat p(1-\hat p)}{n} + \frac{z^2}{4n^2}}
\end{aligned}
$$

$\hat p = k/n$, and $z = 1.96$ for a two-sided 95% interval.

| Use for | Do not use for |
|---|---|
| The default interval of one proportion: an error rate in a calibration sample, or a success rate with one trial per task; one system's success rate on a set of tasks, with n the number of tasks and k the average success rate times the number of tasks | Only 0 to 2 successes or failures (k or n − k at most 2; k need not be an integer): when the true value is below about 1/n, the coverage has dips as low as about 84%, so use the exact interval or a one-sided upper bound instead; treating several trials of the same task as independent samples |

Explained in [@sec-intervals-binomial], @eq-c14-wilson. Compute: `python3 code/stats/sizes.py interval 8 58 --lang en`.

### The exact interval

$$
\begin{aligned}
\text{lower end} &= B^{-1}(0.025;\ k,\ n-k+1), \\
\text{upper end} &= B^{-1}(0.975;\ k+1,\ n-k)
\end{aligned}
$$

$B^{-1}(q;\,a,\,b)$ is the q quantile of the Beta(a, b) distribution; the lower end is 0 when k = 0, and the upper end is 1 when k = n. This is the Clopper-Pearson interval.

| Use for | Do not use for |
|---|---|
| One proportion with k ≤ 2 or n − k ≤ 2; likewise the success rate on a set of tasks, where k is the average success rate times the number of tasks and need not be an integer; when the coverage must be at least 95% at every true value. Apply the rule row by row, also within one table or one figure | The default interval: it is conservative, wider than the Wilson interval |

Explained in [@sec-intervals-binomial], [@sec-intervals-adv-beta]. Compute: `python3 code/stats/sizes.py interval 0 20 --lang en`; `sizes.py` accepts only integers, and when k is not an integer (a success rate averaged over tasks), see the row "By task: exact interval (Clopper-Pearson)" of `python3 code/stats/intervals.py data/coding --lang en`.

### One-sided 95% bounds and thresholds

To say that a rate of occurrence is below a threshold t, its one-sided 95% upper bound has to be below t; to say that a success rate is at least t, its one-sided 95% lower bound has to be above t. The upper bound is computed in one of three ways, depending on the number of occurrences k:

| Number of occurrences | One-sided 95% upper bound |
|---|---|
| k = 0 | $1 - 0.05^{1/n}$ |
| 1 ≤ k ≤ 2, or n − k ≤ 2 | $B^{-1}(0.95;\ k+1,\ n-k)$ |
| Otherwise | The upper end of the Wilson interval with z = 1.645 |

The lower bound mirrors the upper bound: the lower bound for k successes is 1 minus the upper bound for "n − k failures"; when all succeed, the lower bound is $0.05^{1/n}$.

| Use for | Do not use for |
|---|---|
| Statements that something "rarely happens": constraint metrics, side effects, violations, exfiltration; statements that "the success rate is at least the threshold" | The difference between two systems: use the paired interval or the Newcombe interval; the non-inferiority judgment of a difference: use the lower end of the two-sided 95% interval ([@sec-app-stats-paired]) |

Explained in [@sec-safety-rare], [@sec-metrics-safety]. Compute: the last two rows of the table printed by `python3 code/stats/sizes.py interval 8 58 --lang en`; for the numbers needed, see @tbl-app-c-zero and @tbl-app-c-stable.

@tbl-c15-few in [@sec-one-system-expensive] uses exactly this lower bound; the interim looks in the same section use the exact lower bound for every number of successes.

### Upper limits with zero events

$$
1 - 0.05^{1/n} \approx \frac{3}{n}, \qquad n \ge \frac{\ln 0.05}{\ln(1 - t)}
$$

The expression on the left is the one-sided 95% upper bound of the rate of occurrence when nothing happened in n independent units; the one on the right is the n needed to bring it below the threshold t. The one on the right also answers another question: how many transcripts have to be read at random to see, with 95% confidence, at least one event of a kind whose proportion is t, because the probability of seeing at least one is $1 - (1-t)^n$ ([@sec-transcripts-howmany]).

| Use for | Do not use for |
|---|---|
| n mutually independent units: tasks, test cases, scenarios, with the upper bound holding for the population they represent; trials count as units only when each one is a newly drawn scenario or instance ([@sec-intervals-binomial]) | Saying something about new test cases after several trials of the same ones: n is the number of test cases; for example, with 20 test cases, 3 trials each, and no hit, the upper bound for new test cases is 13.9%, and the 4.9% computed from 60 trials holds only for the average hit rate on these 20 test cases ([@sec-intervals-binomial], [@sec-red-teaming-exfiltration]); test cases formed by crossing two factors: conservatively, take as n the smaller of the numbers of levels of the two factors ([@sec-red-teaming-joint]); about an attacker who has seen the defense and works to get around it, this upper bound says nothing |

Explained in [@sec-metrics-safety], [@sec-intervals-small]. Compute: `python3 code/stats/sizes.py zero --lang en`.

## The difference of two proportions with different units {#sec-app-stats-newcombe}

### The Newcombe interval

$$
\begin{aligned}
\text{lower end} &= d - \sqrt{(\hat p_2 - l_2)^2 + (u_1 - \hat p_1)^2}, \\
\text{upper end} &= d + \sqrt{(u_2 - \hat p_2)^2 + (\hat p_1 - l_1)^2}
\end{aligned}
$$

$d = \hat p_2 - \hat p_1$, and $[l_i,\,u_i]$ is the Wilson interval of group i.

| Use for | Do not use for |
|---|---|
| Two groups with different units: the error rates in the separate calibration samples of two systems, the old and the new group of tasks in a control test, two systems on two different sets of tasks | Two systems that do the same tasks: pair task by task, and the interval is much narrower; grouped units (several sessions of the same user): compute the variance by group ([@sec-app-stats-clusters]) |

Explained in [@sec-code-grading-rates], [@sec-comparison-paired]. Compute: `python3 code/stats/sizes.py diff 13 20 14 20 --lang en`, which is the example of a human baseline and an agent in [@sec-comparison-paired].

## One system's success rate on a set of tasks {#sec-app-stats-tasks}

### Two levels of variance

$$
\operatorname{Var}(\hat p) = \frac{p(1-p)}{n}\Big(\rho + \frac{1-\rho}{k}\Big)
$$

n tasks have k trials each, and ρ is the correlation between the results of two trials of the same task. First compute the success rate $x_t$ of each task, then the mean and the interval of these n numbers. Treating the nk trials as independent samples underestimates the variance by a factor of $1 + (k-1)\rho$.

| Use for | Do not use for |
|---|---|
| Judging whether the width of an interval comes from the tasks or from the trials; planning the number of tasks and of trials | A conclusion only about the tasks at hand: only the level of trials is left in the variance ([@sec-one-system-layers]) |

Explained in [@sec-intervals-unit], @eq-c14-var, [@sec-intervals-adv-twolevel]. Compute: `python3 code/stats/allocation.py data/coding --lang en`.

### Ways to compute an interval by task

| Method | How to compute it | When to use it |
|---|---|---|
| Wilson interval by task | $\hat p$ is the average of the tasks' success rates and n the number of tasks; use the exact interval instead when $n\hat p$ or $n(1-\hat p)$ is at most 2 | The default; needed all the more when there are few tasks or the success rate is close to 0 or 1 |
| t interval | $\hat p \pm t_{n-1}\,s/\sqrt n$, where s is the sample standard deviation of the tasks' success rates | Fairly many tasks, and a success rate not close to 0 or 1 |
| Wilson interval with the effective number of tasks | The sample size is replaced by $n_{\text{eff}}$ from @eq-c14-neff, which `intervals.py` keeps between the number of tasks and the total number of trials | As above |
| Beta interval | The 2.5% and 97.5% quantiles of the posterior Beta(a + x, b + n − x), $x = n\hat p$, with the uniform prior a = b = 1 | When you want to state "the probability that the true value lies in it"; state the prior |
| Bootstrap over tasks | Resample the tasks with replacement, taking all trials of a task along as a group, and take the 2.5% and 97.5% quantiles of the resampled results | The statistic has no formula, or the data have several levels |

When not to use them: an interval that treats all trials as independent samples is too narrow and serves only for comparison. The bootstrap shrinks to a point when all succeed or all fail; with few tasks it is too narrow, because the variance of the resampled mean is smaller by a factor of (n − 1)/n, and on the companion simulated data with 20 tasks and 3 trials each its coverage is 92.8%. When the success rate is close to 0 or 1, both the t interval and the bootstrap break down; use the Wilson interval with the number of tasks as the sample size, and the exact interval when the converted number of successes or failures is at most 2. Nested data are resampled only at the top level; when people and tasks are crossed, resample people and tasks separately with replacement, with the weight of an observation equal to the product of the numbers of times its row and its column were drawn, and the result is slightly too wide. For continuous results (final funds, expert scores), use the t interval and the bootstrap.

Explained in [@sec-intervals-binomial], [@sec-intervals-bootstrap], [@sec-intervals-continuous], [@sec-intervals-adv-neff], [@sec-intervals-adv-clusters]. Compute: `python3 code/stats/intervals.py data/coding --lang en`.

## Grouped units and the design effect {#sec-app-stats-clusters}

### The design effect

$$
\text{design effect} = 1 + (m - 1)\,\rho_{\text{group}}
$$

m is the number of units per group, and $\rho_{\text{group}}$ is the correlation between the results of two units of the same group. When the groups differ in size, m is the average weighted by group size, $\sum_g m_g^2 / \sum_g m_g$, which equals the variance of the group sizes (with the number of groups as the divisor) divided by the average group size, plus the average group size. The standard error is multiplied by the square root of the design effect, and the effective sample size is the sample size divided by the design effect. At the level of trials the same expression is written $1 + (k-1)\rho$.

| Use for | Do not use for |
|---|---|
| Planning: tasks from the same repository, the same domain, or the same scene; several sessions of the same user in an online experiment randomized by user | Computing an interval afterwards: use the cluster-robust standard error below, computed directly from the data |

Explained in [@sec-one-system-clusters], @eq-c15-deff, [@sec-one-system-adv-cluster], [@sec-online-design]. The computation is as follows, with m and ρ set to the values that [@sec-online-design] obtains on the companion simulated data, 3.6 (weighted by the number of sessions) and 0.09, which are also the defaults of `plan`; the numbers of sessions and of users are rounded up:

```
python3 code/stats/online.py plan --p 0.5 --delta 0.02 --m 3.6 --rho 0.09 --per-day 2000 --lang en
```

### The cluster-robust standard error

$$
\hat V_{\text{CR}} = \frac{G}{G-1}\cdot\frac{1}{n^2}\sum_{g=1}^{G}\Big(\sum_{t \in g}(x_t - \hat p)\Big)^2
$$

There are G groups and n tasks; the interval uses the t distribution with G − 1 degrees of freedom. The ratio of the squares of the two standard errors is an estimate of the design effect.

| Use for | Do not use for |
|---|---|
| The interval when tasks are grouped by repository, domain, or scene | With very few groups it is itself unstable: with 6 groups the coefficient of variation of the variance estimate is about 0.63, and an estimated design effect that is off by a factor of two is nothing unusual; when the estimate is below 1, read the intraclass correlation as 0. With few groups of unequal size, neither $G/(G-1)$ nor $t_{G-1}$ is enough; see CR2 and the wild cluster bootstrap |

Explained in [@sec-one-system-clusters], [@sec-one-system-adv-cluster]. Compute: `python3 code/stats/allocation.py data/coding --lang en`.

### Per-user ratios in production

$$
\hat R = \frac{\sum_i S_i}{\sum_i N_i}, \qquad
\widehat{\operatorname{Var}}(\hat R) = \frac{\sum_i (S_i - \hat R N_i)^2}{K(K-1)\,\bar N^2}
$$

$S_i$ and $N_i$ are the number of successes and the number of sessions of user i, K is the number of users, and $\bar N$ is the average number of sessions per user. This is the delta method.

| Use for | Do not use for |
|---|---|
| Online experiments that are randomized by user and compute the success rate by session | Randomization by session: the same user is then in both groups, most of the user's own level cancels in the difference, and treating the sessions as independent is already close to correct |

Explained in [@sec-online-design]. Compute: `python3 code/stats/online.py compare data/online --lang en`.

## Grader error rates and correction {#sec-app-stats-grader}

### Estimating the two error rates

The false positive rate is the proportion of trials that the grader judges a success among those that people judge a failure; the false negative rate is the proportion of trials that the grader judges a failure among those that people judge a success. The denominators are the numbers of trials that people judge a failure and a success; state them in the report. The calibration sample is drawn at random from the trials of this evaluation, spread over different tasks as far as possible; for how to measure the two error rates, see [@sec-app-grader-tests-rates].

| Use for | Do not use for |
|---|---|
| The overall row: pool all labels to compute the proportion, with a bootstrap over tasks for the interval; when each task is labeled only once, use the Wilson interval directly. The small cells of each system: the Wilson interval, and the exact interval when the count is 0 to 2 | Computing the error rate of each task first and then averaging: some tasks have a denominator of 0. The Wilson interval of each system treats several labels of the same task as independent, and is too narrow when the labels are clustered by task; say so in the report |

Explained in [@sec-code-grading-rates], [@sec-model-grading-correction]. Compute:

```
python3 code/stats/judges.py data/travel --calibration 50 --by-system --exclude T43,T60,T06 --lang en
```

### Correcting a success rate

$$
\hat p = \frac{\hat m - \widehat{\text{FPR}}}{1 - \widehat{\text{FPR}} - \widehat{\text{FNR}}}
$$

$\hat m$ is the success rate given by the grader. With $J = 1 - \text{FPR} - \text{FNR}$, the variance to first order is

$$
\begin{aligned}
J^2 \operatorname{Var}(\hat p) \approx{}& \operatorname{Var}(\hat m)\\
&+ (1 - p)^2\,\text{FPR}(1 - \text{FPR})/k_0\\
&+ p^2\,\text{FNR}(1 - \text{FNR})/k_1 ,
\end{aligned}
$$

where $k_0$ and $k_1$ are the numbers of trials in the calibration sample that people judge a failure and a success; $\operatorname{Var}(\hat m)$ is computed by task, as the sample variance of the $\hat m_t$ of the tasks divided by the number of tasks. When the calibration sample is taken from the same n trials that are being corrected, subtract $2c/(nJ^2)$ from the variance as well (for c, see the next entry); leaving it out makes the interval too wide.

| Use for | Do not use for |
|---|---|
| A judge model or code-based grader whose error rates have been estimated from a calibration sample | J close to 0, that is, two error rates that add up to nearly 100%: the error is magnified until the corrected value says almost nothing, and the rubric and the judge model should be changed instead. Sharing one pair of error rates also has conditions: when the two systems come from different model families or one of them is from the same family as the judge model, when their output styles are clearly different, when the change is aimed at something the judge model can see, or when the result is to support a release or procurement decision, calibrate each system separately |

Explained in [@sec-model-grading-correction], @eq-c11-rg, @eq-c11-var, [@sec-model-grading-systems]. Compute with the command of the previous entry, which gives both the bootstrap interval and the delta method interval.

### How large the calibration sample must be

$$
\begin{aligned}
\text{calibration part} &= \frac{c}{k\,J^2}, \\
c &= (1 - p)\,\text{FPR}(1 - \text{FPR}) \\
&\quad + p\,\text{FNR}(1 - \text{FNR})
\end{aligned}
$$

The calibration part is what k randomly drawn labels contribute to the variance of the corrected success rate, treating the k labels as mutually independent; when the errors are clustered by task, it is underestimated. For it to be no larger than the test part $\operatorname{Var}(\hat m)/J^2$, $k \ge c / \operatorname{Var}(\hat m)$ is needed: about 95 labels in the example that [@sec-model-grading-correction] sets for illustration (p = 0.45, FPR = 10%, FNR = 7%, 300 independent trials).

| Use for | Do not use for |
|---|---|
| Deciding how many trials to label; seeing why calibration is expensive when J is small | Very small p: the FNR term is held down by p, but $k_1$ is also very small, FNR can hardly be estimated, and the first-order approximation is no longer reliable |

Explained in [@sec-model-grading-correction], @eq-c11-cal, [@sec-human-grading-cost]. Compute by hand from the formula above; the error rates and $\hat m$ it needs come from the command of the previous entry.

### Converting from stratified sampling

$$
\begin{aligned}
p &= m(1 - a) + (1 - m)\,b, \\
\text{FPR} &= m\,a / (1 - p), \qquad \text{FNR} = (1 - m)\,b / p
\end{aligned}
$$

a is the proportion of the trials judged a success that are in fact failures, and b is the proportion of the trials judged a failure that are in fact successes; the two come from labels drawn separately from the trials judged a success and those judged a failure.

| Use for | Do not use for |
|---|---|
| Labels drawn in strata by the grader's verdict: converting back to the success rate and the two error rates | Reporting a and b directly as the false positive rate and false negative rate of random sampling: they do not estimate the same quantities; say so in the report |

Explained in [@sec-code-grading-rates], @eq-c11-strat.

## Paired comparison of two systems {#sec-app-stats-paired}

### Per-task differences

$$
\bar d \pm t_{n-1}\,\frac{s_d}{\sqrt n}, \qquad s_d^2 \approx \sigma^2_{\Delta} + \frac{\sigma^2_{\varepsilon}}{K}
$$

$d_t$ is the success rate of the new system on task t minus that of the old one, and $s_d$ is the standard deviation of these differences; $\sigma^2_{\Delta}$ is the variance of the true gain between tasks, $\sigma^2_{\varepsilon}$ is the noise of the difference between one pair of trials, and K is the number of trials per task and system. When the per-task correlation of the two systems is r and their variances are similar, the paired standard error is about $\sqrt{1-r}$ times the unpaired one.

| Use for | Do not use for |
|---|---|
| Two systems that do the same tasks, under conditions that differ only in the one thing being compared; where a random seed can be shared, the k-th trials share it | Two different sets of tasks: use the Newcombe interval; when the conclusion is only about a fixed regression set, the standard error has only the level of trials, $\sqrt{\sigma^2_{\varepsilon}/(nK)}$ |

Explained in [@sec-comparison-paired], [@sec-comparison-adv-variance]. Compute: `python3 code/stats/compare.py data/coding --margin 0.03 --lang en`.

### Reading a conclusion against a margin

| Position of the interval (margin δ) | Reading |
|---|---|
| Entirely above +δ | Better, and by enough |
| Between 0 and +δ | Significant, but not enough to be worth switching |
| Contains 0, with the upper end above +δ and the lower end not below −δ | Insufficient power: the improvement may be 0, or far larger than the margin |
| Entirely between −δ and +δ | The difference is within the margin and can be ignored (equivalence) |
| The lower end below −δ | A regression larger than the margin cannot be ruled out |

Non-inferiority: the lower end of the two-sided 95% interval of the difference is above −δ, which amounts to a one-sided test at 2.5%; the power is computed for two versions that are equally good. If the lower end of the same interval is above 0, that is superiority: testing non-inferiority first and superiority only after it passes needs no correction, and in the opposite order the margin has to be the one fixed in advance. A gate compares with a fixed anchor version, not only with the previous version; put a version known to be worse into the regression set as a control, to confirm that the gate can detect a regression.

Explained in [@sec-comparison-practical], [@sec-comparison-noninferiority], [@sec-decisions-decision]. Compute: `python3 code/stats/compare.py data/coding --margin 0.03 --lang en`.

### Multiple comparisons

With m comparisons, the family-wise error rate is the probability of at least one wrong call.

| Procedure | Rule | Controls |
|---|---|---|
| Bonferroni | $p_i \le \alpha/m$ | The family-wise error rate |
| Holm | Sort the p-values from small to large, compare the j-th with $\alpha/(m - j + 1)$, and stop at the first that is not significant | The family-wise error rate, with power no lower than Bonferroni |
| Benjamini-Hochberg | Find the largest j with $p_{(j)} \le j\alpha/m$ and reject the first j | The false discovery rate |

Comparing k systems pairwise gives k(k − 1)/2 pairs. Use Holm for release gates, public claims, and the main conclusions of a paper; use Benjamini-Hochberg for screening many candidates; use the Bradley-Terry model for a complete ranking ([@sec-app-stats-agreement]). A comparison picked after seeing the results is corrected for the range it was picked from; when every one of several constraints has to be shown to hold, no correction is needed, and the price is paid in power.

Explained in [@sec-comparison-multiple], [@sec-comparison-adv-multiple]. Compute: `python3 code/stats/compare.py data/coding --pairs --lang en`.

## Power and sample size {#sec-app-stats-power}

### How many tasks a paired comparison needs

$$
\begin{aligned}
n &= \left(\frac{(z_{0.975} + z_{0.8})\,s_d}{\delta}\right)^2, \\
\text{power} &\approx \Phi\!\left(\frac{\delta\sqrt n}{s_d} - 1.96\right)
\end{aligned}
$$

$z_{0.975} = 1.960$ and $z_{0.8} = 0.842$. The minimum detectable difference with n tasks at 80% power is $(z_{0.975} + z_{0.8})\,s_d/\sqrt n$. With K trials per task, replace $s_d$ by $\sqrt{\sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K}$. For a non-inferiority test, replace δ by the margin; this gives the number of tasks that pass with 80% power when the two versions are truly the same.

| Use for | Do not use for |
|---|---|
| Fixing the number of tasks before an evaluation from the difference to be detected; with few tasks, replace $z_{0.975}$ by $t_{n-1}$ and check n one by one, which adds one or two at a few dozen tasks | An exact number: $s_d$ is estimated from the tasks at hand, and the computed number of tasks is off by about 18% (one standard error) with 60 tasks and by about 32% with 20 tasks |

Explained in [@sec-comparison-power], [@sec-comparison-adv-power]. Compute: `python3 code/stats/sizes.py power --sd 0.269 --delta 0.05 --n 60 --lang en`; for a table, see @tbl-app-c-power.

### How many units two independent proportions need

$$
\begin{aligned}
n &= \frac{(z_{0.975} + z_{0.8})^2\,V}{\delta^2}, \\
V &= p(1-p) + (p+\delta)(1-p-\delta)
\end{aligned}
$$

This is the number of units per group; with grouped units, multiply by the design effect as well.

| Use for | Do not use for |
|---|---|
| The traffic of an online experiment; comparing two groups with different units | Cases where pairing is possible: pairing needs far fewer |

Explained in [@sec-online-design], [@sec-comparison-power]. Compute: `python3 code/stats/sizes.py props --lang en`; for a table, see @tbl-app-c-props.

### Planned sample size with exact power

When power is computed exactly from the binomial distribution, it rises and falls like a sawtooth with the sample size, and one more trial may even lower it. Plan with the point from which it is "never again below 80%": find the first n that reaches 80%, go on checking up to three times that n plus 200, and take the last n that is below 80% plus one.

| Use for | Do not use for |
|---|---|
| Threshold judgments, zero events, and other cases where power is computed exactly from the binomial distribution | A sample size computed by the normal approximation: there is no sawtooth there, so use it as it is |

Explained in [@sec-safety-rare]. Compute: `python3 code/stats/sizes.py stable --lang en`; for a table, see @tbl-app-c-stable.

### How many pairs a rank correlation needs

$$
n = 3 + c\left(\frac{z_{0.975} + z_{0.8}}{\operatorname{artanh} r}\right)^2
$$

For the Spearman rank correlation c = 1.06 (the approximation of Fieller, Hartley, and Pearson, as reported by Ruscio [@ruscio2008constructing]), and for the Pearson correlation c = 1. The approximate 95% interval of a rank correlation is $\tanh\!\big(\operatorname{artanh} r \pm 1.96\sqrt{1.06/(n-3)}\big)$.

| Use for | Do not use for |
|---|---|
| Whether offline scores can predict results in production, or whether two benchmarks agree on the ranks | Only a few versions: in the companion simulated data the rank correlation of 7 configurations is 0.57, with an interval from −0.34 to 0.93, which rules out almost nothing; for very small n look at the exact critical values; when the true correlation is 0.8 or higher, the interval with c = 1.06 is too narrow, with coverage below 95% (simulations by Bonett and Wright, as reported by Ruscio [@ruscio2008constructing]), and the number of pairs computed from it is on the optimistic side |

Explained in [@sec-online-consistency], [@sec-extrapolation-progress], @fig-c42-pairs. For tables, see @tbl-app-c-pairs and @tbl-app-c-crit. Compute:

```
python3 code/stats/sizes.py pairs --lang en
python3 code/stats/online.py consistency data/online data/travel --exclude T43,T60,T06 --lang en
```

## One system's budget and small numbers of trials {#sec-app-stats-budget}

### How many trials per task

$$
k^\ast = \sqrt{\frac{c\,\sigma^2_{\text{within}}}{\sigma^2_{\text{task}}}} = \sqrt{\frac{c\,(1-\rho)}{\rho}}, \qquad n = \left\lfloor \frac{B}{c + k} \right\rfloor
$$

c is the cost of adding one task, expressed as a number of trials, and B is the budget in units of one trial. When two systems are compared with K trials each per task, $K^\ast = \sqrt{c\,\sigma^2_\varepsilon/(2\sigma^2_\Delta)}$ ([@sec-comparison-adv-power]). The optimal k does not depend on the budget; in practice, check the integers k one by one and take the one with the narrowest interval. Halving the width takes four times the budget: keep the same k and multiply the number of tasks by 4. With the number of tasks fixed and k trials per task at present, adding trials alone can halve the width if and only if $\rho < 1/(3k+1)$; under the optimal allocation, if and only if $\sigma^2_{\text{within}}/\sigma^2_{\text{task}} > 9c$.

| Use for | Do not use for |
|---|---|
| Allocating the numbers of tasks and trials under a fixed budget; the curve is very flat near the optimum, so rough variance estimates are enough | A success rate close to 0 or 100%: the variance between tasks is then often estimated as 0, and planning with it gives the wrong advice that "the fewer tasks, the better" |

Explained in [@sec-one-system-budget], @eq-c15-kopt, [@sec-one-system-adv-alloc]. Compute:

```
python3 code/stats/allocation.py data/coding --task-cost 10 --budget 900 --lang en
```

### Statements a few trials can support

@tbl-c15-few is based on the one-sided 95% exact lower bound: it takes 14 successes out of 14 to say that the success rate is at least 80%, 29 out of 29 to say at least 90%, and 46 trials when there is 1 failure. The last two numbers are the "0 events" and "At most 1 event" of the row for a threshold of 10% in @tbl-app-c-zero, with the threshold read as 1 minus the success rate. A "3/5" on a single task says almost nothing; what can support a conclusion is the summary over tasks.

Explained in [@sec-one-system-expensive]. Compute: `python3 code/stats/sizes.py interval 14 14 --lang en`, which prints a one-sided 95% lower bound of 80.7%; for `interval 29 29` it is 90.2%.

## Interim looks {#sec-app-stats-sequential}

| Procedure | Rule | Use for |
|---|---|---|
| Look only once, at the end | The interval does not contain 0, or the lower bound is above the threshold | Trials are cheap and the sample size is fixed in advance |
| Three looks fixed in advance | Look once at one third, at two thirds, and at the end, compare the statistic with three boundaries in turn, and stop once one is crossed: for a paired difference, 2.5% on each side, with 3.471, 2.454, 2.004; for one system against a threshold, one-sided 5%, with 2.961, 2.094, 1.710 | One system against a threshold, or the paired difference of two systems; when both sides of a paired difference are checked, the other side uses the same boundaries |
| Confidence sequence | Constructed by betting; the interval is updated after every pair of results and holds whenever one stops | When you want to be able to stop at any time; it saves the most when the true difference is larger than the design assumed |
| Stop when the goal is out of reach | Stop when the threshold could not be reached even if all remaining trials succeeded | Does not change the conclusion, only saves trials |

If one looks with an ordinary interval after every trial and stops as soon as the condition is met, the probability of a wrong call rises with the number of looks: for one system against a threshold of 80%, with at most 30 trials and the rule that the one-sided 95% exact lower bound is above the threshold, the probability of a wrong call is 4.42% when looking only once at the end and rises to 8.55% when looking every time, above the nominal one-sided 5%; with at most 60 trials it is 12.51%. The one-sided levels of the three boundaries for the paired difference, each taken alone, are 0.03%, 0.71%, and 2.25%, which add up to more than 2.5% because the three looks are correlated; counted as the error rate newly spent at each look, they are about 0.026%, 0.69%, and 1.78% in turn, 2.5% in all. The three boundaries for one system are set for a one-sided 5% and are 0.15%, 1.81%, and 4.36% when each is taken alone; computed exactly from the number of successes, the probability of a wrong call is at most 4.86% for all thresholds and maximum numbers of trials. How one step is defined and how many to do at most is written down in advance; on a real robot, trials of the same period are not independent, so update by block.

Explained in [@sec-one-system-expensive], [@sec-one-system-adv-sequential], [@sec-comparison-sequential], [@sec-comparison-adv-groupseq]. The three looks for one system are computed exactly from the number of successes in @fig-c15-sequential; to compute a confidence sequence:

```
python3 code/stats/compare.py data/robot --sequential --reps 1000 --lang en
```

## Variance components and decision studies {#sec-app-stats-variance}

### Expected mean squares and estimation

The expected mean square of an effect is the sum of all variance components whose subscripts contain all subscripts of the effect, each multiplied by the sample sizes of the facets that are not in its subscripts. For system s × task t with k trials per cell:

$$
\begin{aligned}
\hat\sigma^2_\varepsilon &= M_\varepsilon, \\
\hat\sigma^2_{st} &= (M_{st} - M_\varepsilon)/k, \\
\hat\sigma^2_s &= (M_s - M_{st})/(nk), \\
\hat\sigma^2_t &= (M_t - M_{st})/(Sk)
\end{aligned}
$$

A negative estimate is recorded as 0. For intervals, use the generalized confidence interval: draw from the chi-square distribution of each mean square, combine the draws by the expressions above, and take the 2.5% and 97.5% quantiles. When the cells have unequal numbers of trials after infrastructure errors have been left out, correct with unweighted means: fill up the cells with their averages, take the actual number for the degrees of freedom of the level of trials, and change the coefficient of $\sigma^2_\varepsilon$ in the expected mean squares of the upper levels to k times the average of $1/k_{st}$ over the cells.

| Use for | Do not use for |
|---|---|
| Splitting the variance of a success rate into its sources: tasks, trials, harness, resource configuration, simulated user, judge model, and others | The standard errors of @eq-c16-se on binary results: they rest on the assumption of normality and are only a rough guide; the interval of the trial component is too narrow when the set of tasks changes |

Explained in [@sec-variance-decompose], [@sec-variance-ems], @eq-c16-est, [@sec-variance-missing], [@sec-variance-intervals]. Compute: `python3 code/stats/variance.py data/coding --lang en`.

### Two coefficients

$$
\begin{aligned}
\sigma^2_\delta &= \frac{\sigma^2_{st}}{n} + \frac{\sigma^2_\varepsilon}{nk}, \qquad
\sigma^2_\Delta = \sigma^2_\delta + \frac{\sigma^2_t}{n}, \\
E\rho^2 &= \frac{\sigma^2_s}{\sigma^2_s + \sigma^2_\delta}, \qquad
\Phi = \frac{\sigma^2_s}{\sigma^2_s + \sigma^2_\Delta}
\end{aligned}
$$

The general rule: each component $\sigma^2_\alpha$ is divided by $d_\alpha$, the product of the sample sizes of the facets in α other than the object of measurement; components that contain only the object of measurement go into the universe score variance τ; those that contain the object of measurement and at least one random facet go into both $\sigma^2_\delta$ and $\sigma^2_\Delta$; those that do not contain the object of measurement but contain at least one random facet go only into $\sigma^2_\Delta$. Fixed facets change two things: a component that contains the object of measurement and whose other subscripts are all fixed facets goes into τ; one that does not contain the object of measurement and whose subscripts are all fixed facets goes into none of them. The rest stays the same.

| Use for | Do not use for |
|---|---|
| $E\rho^2$: comparing ranks; $\Phi$: seeing how close a score itself is to the universe score, which also has meaning for a single system | Deciding between fixed and random after seeing the data: first write down what the conclusion is about |

Explained in [@sec-variance-coefficients], @eq-c16-coef, [@sec-variance-fixed]. Compute, with harness as a fixed facet in the second command:

```
python3 code/stats/variance.py data/coding --lang en
python3 code/stats/variance.py data/coding --design model --fixed harness --lang en
```

### Decision studies

$$
n = \frac{E\rho^{2*}}{1 - E\rho^{2*}}\cdot\frac{\sigma^2_{st} + \sigma^2_\varepsilon/k}{\sigma^2_s}
$$

This is the number of tasks needed to reach the target coefficient $E\rho^{2*}$. When only the one facet of tasks changes, it is the Spearman-Brown formula.

| Use for | Do not use for |
|---|---|
| How high the reliability would be with more tasks, trials, or harnesses | A different kind of task: the variance components themselves change and have to be estimated again; when the intervals of the components are wide, the interval of the number of tasks needed is just as wide |

Explained in [@sec-variance-dstudy]. Compute: `python3 code/stats/variance.py data/coding --lang en`.

## Item analysis {#sec-app-stats-items}

| Quantity | Definition |
|---|---|
| Difficulty | The success rate of the item: computed for each system first, then averaged over the systems ([@sec-items-difficulty]) |
| Discrimination | The correlation, over the systems, between the success rate on the item and the average success rate on the other items ([@sec-items-difficulty]) |
| Reliability of the order of difficulties | $\sigma^2_{\text{task}}$ divided by the sum of itself, $\sigma^2_{\text{interaction}}/S$, and $\sigma^2_{\text{trial}}/(Sn)$, with S systems doing n trials each (@eq-c18-reliability) |
| Two-parameter model | $\operatorname{logit} P_{si} = a_i(\theta_s - b_i)$, with ability standardized to mean 0 and standard deviation 1 (@eq-c18-2pl, [@sec-items-adv-models]) |
| Information | $a_i^2 P_i(1 - P_i)$, computed at ability θ; for a subset, choose the items with much information (@eq-c18-info, [@sec-items-adv-information]) |

For the flagging rules, see @tbl-c18-defects: pooled success rate ≤ 5%, success rate ≥ 95%, correlation ≤ −0.5 and a < 0, poor fit or large rater disagreement, 30% or more interrupted. The output of the rules is a list of items to read, and no conclusion is drawn about any of them before its transcripts have been read. With only a few systems, what can be read is the order of the difficulties and of the abilities; the size of discrimination cannot be estimated well, and it serves as a reason to read transcripts only when its sign is reversed and the correlation and a point the same way.

**Differential item functioning.** The model is $\operatorname{logit} P_{sci} = \theta_{sc} - b_i - \gamma_i x_c$, with $x_c$ equal to 1 for the focal group, that is, under the condition being examined. $\operatorname{Var}(\hat\gamma_i) = 1/W_F + 1/W_R$, where the $W$ are the sums of $w_{sci}$ for this item under the two conditions; the Wald statistic is $z_i = \hat\gamma_i/\text{SE}$. When I items are tested at the same time, the Bonferroni threshold is $|z| > z_{1 - 0.025/I}$, which is 3.14 for 30 items.

**Linking.** The mean-sigma method: $A = \operatorname{sd}(b^{\text{reference}})/\operatorname{sd}(b^{\text{new}})$, $B = \overline{b^{\text{reference}}} - A\,\overline{b^{\text{new}}}$, with the means and standard deviations computed over the anchor items; for 1PL, A = 1 and B is the average difference of the anchor items' difficulties. Anchor items stay unchanged across versions and are run every time; they have no defects themselves, their distribution of difficulty is close to that of the whole item set, and there are enough of them: in the simulation of [@sec-items-adv-linking], the standard error of linking with 20 anchor items is about 0.2 units of ability. Before linking, check each anchor item for differential item functioning of its own, and remove from the anchor items any whose change in difficulty is clearly out of line with the others ([@sec-integrity-prevention]).

Explained in [@sec-items-defects], [@sec-items-adv-dif], [@sec-items-adv-linking]. Compute:

```
python3 code/stats/items.py data/coding --lang en
python3 code/stats/items.py data/coding --band 0.3,0.7 --link 20 --dif --lang en
```

## Rater agreement and ranking {#sec-app-stats-agreement}

| Quantity | Formula |
|---|---|
| Cohen's kappa | $\kappa = (p_o - p_e)/(1 - p_e)$, $p_e = \sum_c p_{Ac}\,p_{Bc}$ (@eq-c12-kappa, [@sec-human-grading-kappa]) |
| PABAK | $2p_o - 1$; kappa changes with the base rate and with the bias between the two people, see @eq-c12-byrt ([@sec-human-grading-byrt]) |
| Krippendorff's alpha | $\alpha_K = 1 - D_o/D_e$, computed from the coincidence matrix; covers more than two raters and missing verdicts (@eq-c12-alpha, [@sec-human-grading-alpha]) |
| Weighted kappa | With quadratic weights it equals $2\operatorname{Cov}(X,Y)$ divided by $\operatorname{Var}X + \operatorname{Var}Y + (\mu_X - \mu_Y)^2$ (@eq-c12-kw, [@sec-human-grading-weighted]) |
| Bradley-Terry | $\Pr(i \text{ beats } j) = \sigma(\theta_i - \theta_j)$; the estimate does not exist when a system wins everything (@eq-c12-bt, [@sec-human-grading-bt], [@sec-human-grading-exist]) |
| Person-hours | $n \cdot t \cdot (g + r\,a)$: the number of samples, the time per sample, the number of raters per sample, the proportion adjudicated, and the time for adjudication as a multiple (@eq-c12-cost) |

A high percent agreement does not mean accuracy: kappa and alpha describe the raters among themselves, and the error of a grader relative to people is described by the two error rates ([@sec-app-stats-grader]). When a judge model does pairwise comparisons, compare every pair twice with the order swapped, and count an output as the winner only when both comparisons favor it ([@sec-model-grading-forms], [@sec-model-grading-bias]).

Compute: `python3 code/stats/agreement.py data/research --lang en`, `python3 code/stats/pairwise.py --simulate 600 --lang en`.

## Aggregating metrics {#sec-app-stats-metrics}

$$
\begin{aligned}
\widehat{\mathrm{pass}^k} &= \binom{c}{k} \Big/ \binom{n}{k}, \\
\widehat{\mathrm{pass@}k} &= 1 - \binom{n-c}{k} \Big/ \binom{n}{k}
\end{aligned}
$$

One task has n trials and c successes; compute the values task by task first, then average over the tasks.

| Use for | Do not use for |
|---|---|
| At least k trials per task | Computing $p^k$ from the overall success rate: when tasks differ, it underestimates `pass^k`; with fewer than k trials per task there is nothing to estimate from |

Explained in [@sec-metrics-passk]. Compute:

```
python3 code/stats/metrics.py data/coding passk --systems M1-H1,M2-H2 --a M1-H1 --b M2-H2 --lang en
```

## Sample size tables {#sec-app-stats-tables}

The tables below are computed by the subcommands of `code/stats/sizes.py`, with the command given in the title of each table; the numbers in the tables are the output of the commands. z is the unrounded quantile, and sample sizes are rounded up.

::: {.table #tbl-app-c-nwidth title="The smallest n for which the half-width of the 95% interval reported by the rule is at most the given value: the Wilson interval, or the exact interval, marked *, when only 0 to 2 successes or failures are expected; in parentheses the normal approximation z² p(1 − p) / half-width² (python3 code/stats/sizes.py n-width --lang en)"}
| Half-width (percentage points) | p = 50% | p = 10% |
|---|---|---|
| ±20 | 21 (25) | 13* (9) |
| ±15 | 39 (43) | 21 (16) |
| ±10 | 93 (97) | 37 (35) |
| ±5 | 381 (385) | 141 (139) |
| ±3 | 1,064 (1,068) | 388 (385) |
| ±2 | 2,398 (2,401) | 868 (865) |
:::

::: {.table #tbl-app-c-width title="The half-width of the 95% interval reported by the rule, in percentage points: the Wilson interval, or the exact interval, marked *, in cells where only 0 to 2 successes or failures are expected; p and 1 − p give the same values (python3 code/stats/sizes.py width --lang en)"}
| n | p = 50% | p = 10% |
|---|---|---|
| 10 | 26.3 | 22.1* |
| 20 | 20.1 | 15.2* |
| 30 | 16.8 | 11.1 |
| 50 | 13.4 | 8.5 |
| 100 | 9.6 | 6.0 |
| 200 | 6.9 | 4.2 |
| 500 | 4.4 | 2.6 |
| 1,000 | 3.1 | 1.9 |
:::

With several trials per task, read n as the number of tasks: the Wilson interval with the number of tasks as the sample size has the width in the table, which is too wide but never too narrow; by the normal approximation of @eq-c14-var, the width actually needed is about the value in the table times $\sqrt{\rho + (1-\rho)/k}$.

::: {.table #tbl-app-c-zero title="The smallest number of trials for which the one-sided 95% upper bound is below the threshold, with the exact upper bound for 0 to 2 occurrences; also the number needed to show, with all successes or at most 1 failure, that the success rate is at least 1 − threshold (python3 code/stats/sizes.py zero --lang en)"}
| Threshold | 0 events | At most 1 event |
|---|---|---|
| 10% | 29 | 46 |
| 5% | 59 | 93 |
| 2% | 149 | 236 |
| 1% | 299 | 473 |
| 0.5% | 598 | 947 |
| 0.1% | 2,995 | 4,742 |
:::

::: {.table #tbl-app-c-stable title="Showing that a rate of occurrence is below a threshold: the sample size from which the power never again falls below 80% when the true proportion is 1/4 or 1/2 of the threshold; in parentheses the sample size that first reaches 80% (python3 code/stats/sizes.py stable --lang en)"}
| Threshold | True proportion = threshold/4 | True proportion = threshold/2 |
|---|---|---|
| 10% | 72 (61) | 188 (164) |
| 5% | 147 (147) | 405 (356) |
| 2% | 373 (373) | 1,018 (895) |
| 1% | 748 (748) | 2,161 (1,794) |
| 0.5% | 1,499 (1,499) | 4,327 (3,591) |
:::

::: {.table #tbl-app-c-power title="The number of tasks a paired comparison needs to detect an average difference δ at a two-sided 5% level with 80% power; s_d is the standard deviation of the per-task differences (python3 code/stats/sizes.py power --lang en)"}
| δ (percentage points) | s_d = 0.25 | s_d = 0.3 |
|---|---|---|
| 3 | 546 | 785 |
| 5 | 197 | 283 |
| 8 | 77 | 111 |
| 10 | 50 | 71 |
| 15 | 22 | 32 |
| 20 | 13 | 18 |
:::

::: {.table #tbl-app-c-props title="Two independent proportions p and p + δ, two-sided 5% level, 80% power: the number of units needed per group; with grouped units, multiply by the design effect as well (python3 code/stats/sizes.py props --lang en)"}
| δ (percentage points) | p = 50% | p = 10% |
|---|---|---|
| 1 | 39,237 | 14,749 |
| 2 | 9,804 | 3,839 |
| 5 | 1,562 | 683 |
| 10 | 385 | 197 |
:::

::: {.table #tbl-app-c-pairs title="The number of pairs needed to detect a correlation above 0 at a two-sided 5% level with 80% power (python3 code/stats/sizes.py pairs --lang en)"}
| r | Rank correlation | Pearson |
|---|---|---|
| 0.9 | 7 | 7 |
| 0.8 | 10 | 10 |
| 0.7 | 15 | 14 |
| 0.6 | 21 | 20 |
| 0.5 | 31 | 30 |
| 0.4 | 50 | 47 |
| 0.3 | 90 | 85 |
:::

::: {.table #tbl-app-c-crit title="Two-sided 5% critical values of the rank correlation for n systems without ties: the smallest c with P(|ρ| ≥ c) ≤ 0.05, by enumerating all permutations (python3 code/stats/sizes.py pairs --lang en)"}
| n | Critical value | p |
|---|---|---|
| 5 | 1.000 | 0.017 |
| 6 | 0.886 | 0.033 |
| 7 | 0.786 | 0.048 |
| 8 | 0.738 | 0.046 |
| 9 | 0.700 | 0.043 |
:::
