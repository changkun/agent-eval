---
status: done
synopsis: "Two systems have different scores. Is the difference real or chance, and is it about the models, the harnesses, or combinations of the two? This chapter covers how to have two systems do the same tasks and take the difference task by task, how many tasks it takes to detect a difference, and how to read the result against a margin set in advance. The second half covers harder cases: comparing many pairs of systems at once, looking as the trials go and stopping early, real robots whose conditions cannot be fixed, and how a regression gate judges that a new version has not become worse."
---
# Comparing Two Systems {#sec-comparison}

::: {.case title="September 2026 · Hardy et al.: with the same models, a change of harness changes the ranking"}
On September 30, 2026, Michael Hardy, Ruhana Azam, Anka Reuel, Mykel Kochenderfer, and Sanmi Koyejo published the paper "Agent Evaluation Reliability: More Tasks Won't (Always) Fix An Agent Leaderboard" on arXiv [@hardy2026agent]. An agent leaderboard ranks many models, and each model needs some harness, the program around the model, before it can do the tasks. The paper asks whether the ranking would still hold with other tasks, or with another harness.

It answers with a reliability. A reliability lies between 0 and 1. The closer it is to 1, the less the ranking would change if everything were done again. The method of estimating it is called generalizability theory. [@sec-validity-object] has already introduced the main conclusions:

- When fixed combinations of model and harness are ranked, the reliability is 0.935 to 0.994, which is quite good.
- When the models themselves are ranked, it is only 0.148 to 0.841, which is not reliable, and adding tasks does not rescue it.

Here we look at the data the paper used and the recommendations it gives.

The main analysis uses the data of HAL (Holistic Agent Leaderboard): 9 benchmarks, 29,923 trials, 54 models, and 13 harnesses (the paper calls them scaffolds). The two sets of reliability figures above, cited in [@sec-validity-object], were estimated on these 9 benchmarks. Another data set, Harbor Index, was fitted separately, and its conclusions show the same pattern. Each benchmark has only 2 to 3 harnesses. The authors state that these models and harnesses are neither fully crossed nor replicated in a balanced way: not every model was paired with every harness.

They also compared the harnesses directly. With the same models and the same tasks, does another harness give the same ranking? This agreement is measured by a reliability too, and its estimates (posterior medians) range from 0.151 to 0.852 over the benchmarks. The paper also observes that changing the harness can change which tasks a model completes without raising its total score on the benchmark.

Online-Mind2Web is the most extreme example of why adding tasks is not enough. It already has 300 tasks. Even if tasks of the same kind were added without limit, the reliability of the ranking of models would rise only from 0.148 to 0.153. When the 9 benchmarks are combined for the ranking, the reliability is higher, but the ranks are still uncertain. For many pairs of adjacent models, the posterior probability of which one ranks ahead, that is, the probability computed after seeing the data, is close to one half. This is about the same as tossing a coin.

The first of the paper's recommendations is to state whether the object of measurement is the model, or the system made of a model and a harness.

- To evaluate the model itself, pair the same models with several harnesses and report how much the conclusion changes with the harness. Do not credit the model with an advantage that appears only on one harness.
- To evaluate the combination that will be deployed, count the differences between harnesses as part of the object itself.

The authors remind readers in a footnote that a reliable ranking does not mean reliable scores.
:::

When a team has two scores, the question it asks most often is which one is better. This question has two halves.

One half is what is being compared. The data of Hardy et al. show that this has to be settled first. The same two scores can be a comparison of two deployment options, and they can also be read as a comparison of two models. The data support the first reading, and often do not support the second.

The other half is whether the difference is real. Here are two comparisons from the companion simulated data. Each sets an old version against an improved version of it, with 5 trials per task:

- Coding project, 60 tasks: M2-H1 (model M2 paired with harness H1) has a success rate of 49.3% and its improved version M2-H1+ has 49.4%, almost the same.
- Robot project, 30 tasks: policy P3 has 49.6% and its improved version P3+ has 63.9%, a difference of 14.3 percentage points.

These data were generated from a known model, so the answer is known. The true gains in the two places are in fact about the same, both around 5 percentage points. The first comparison missed a real gain, and the second magnified it to almost three times its size.

This chapter answers both halves of the question. First settle the object of the comparison. Then have the two systems do the same tasks and subtract task by task, which is called pairing. The number of tasks is computed from the size of the difference to be detected. When the results are in, the interval of the difference is read against the margin that the decision set in advance. The margin says how large a difference has to be before it matters.

The later sections cover harder cases. Comparing many pairs at once calls for a way to control wrong calls, and expensive trials for a way to look as you go. On a real robot, whose conditions cannot be fixed, the pairing is done within blocks. Regression gates use a non-inferiority test. The basic tools of statistics (intervals, the bootstrap, and the logic of tests) are in [@sec-intervals]. What determines the interval of one system, and how a budget is divided between tasks and trials, is in [@sec-one-system].

## What is being compared: the model, the harness, or the combination {#sec-comparison-object}

[@sec-validity-object] distinguished several objects of measurement. In a comparison there are three things to ask: which factors are fixed, which ones change, and whether the factors that change count as signal or as noise. @fig-c17-objects draws the common cases on a grid, with one row per model and one column per harness.

```{figure}
//| figure: c17-objects
//| label: fig-c17-objects
//| fig-cap: "What is being compared. Each cell of the grid is a system under test (a model paired with a harness), and the third column stands for 'more than two harnesses'. Choose what to compare, and see which cells are compared, which factors are fixed, which ones change, what the pairing is by, and what conclusion can be drawn. Below is the unit of pairing: task by task on the same tasks, or, on a real robot, a block in which the two policies alternate within the same period. A schematic drawing; the results on the tasks are set for illustration."
```

**Comparing two systems.** Take two cells, in which both the model and the harness may differ. The conclusion is only about these two combinations: "M1-H1 is better than M2-H2". It cannot tell whether the credit belongs to the model or to the harness, and it does not need to, as long as the decision itself is a choice between these two deployment options. This is the most common comparison and the least demanding one. The tasks, the environment, the grader, and the budget are all fixed, and the system under test is replaced as a whole.

**Comparing two harnesses.** The model is fixed and only the harness changes. The conclusion is "for model M1, H1 is better than H2". With another model a conclusion of this kind may be reversed, because which harness is better depends on the model; [@sec-system-config-harness] showed this with simulated data.

**Comparing two models.** The conclusion is "M1 is stronger than M2", meaning that M1 is usually better whichever harness it is paired with. The two are compared once within each harness, and the results are then averaged over the harnesses. Some models work especially well with one particular harness, which is called the pairing effect. In a comparison of this kind it becomes noise: the larger it is, the less this average can be trusted.

Work through it with the simulated data of [@sec-system-config-harness]. In the coding project the two harnesses give opposite answers (in parentheses is the 95% interval of the per-task paired difference, which the next section explains):

- with H1, M1 is higher than M2 by 14.7 percentage points (7.2 to 22.1);
- with H2, M2 is higher than M1 by 7.9 points (0.4 to 15.5).

Now average over these two harnesses: compute on each task the average of the differences under the two harnesses, and then take the interval over the tasks. M1 comes out higher by 3.4 points, with an interval of −2.6 to 9.3. This conclusion is only about "the average over these two harnesses": the tasks are treated as drawn at random, and the harnesses are fixed as these two.

To extend the conclusion to "harnesses in general", the harnesses have to be treated as a random sample too. The independent observations are then the harnesses, not the tasks, and there are only two numbers: the differences under the two harnesses, 14.7 and −7.9. Two numbers can hardly pin down a mean:

- The standard deviation of the two is about 16.0, and the standard error of their mean about 11.3.
- The interval is the mean plus or minus some multiple of the standard error, and this multiple is the 97.5% quantile of Student's t distribution. Its degrees of freedom are the number of observations minus 1, only 1 here, which makes the multiple as large as 12.71.
- So the interval is 3.4 plus or minus about 143 percentage points. This is wider than the whole range that a success rate can take, which amounts to saying nothing.

This is why [@sec-system-config-harness] says that two harnesses are only the lower limit. With 2, 3, 5, and 10 harnesses, the multiple is 12.71, 4.30, 2.78, and 2.26. A conclusion about models needs about five harnesses or more. They also have to come from the kind to which the conclusion is to be extended, for example all mature product harnesses, or all minimal tool-calling loops.

The data of Hardy et al. are in exactly this situation. Each benchmark has only 2 to 3 harnesses, and the differences between models cannot be separated from the pairing effect. However many tasks there are, the independent harnesses are still those two or three. How to split the variance of the scores is covered in [@sec-variance]. It shows how much comes from the model, how much from the harness, and how much from the particular pairing of the two, which statistics calls their interaction. The larger the interaction, the more harnesses are needed.

In actual projects, most decisions need only the first kind of comparison. When the team of the travel booking and customer service project chooses one of two models for its own harness, what it compares is two combinations. One harness is enough, and the conclusion is written as "when paired with our harness". When the robot project compares two policies, the policy is the object.

The third kind is needed when a ranking of models is published, or when the conclusion is to be used on someone else's harness. Its cost multiplies with the number of harnesses. Five harnesses and two models, with 60 tasks and 5 trials each for every system, are 3,000 trials. For the coding project, at an estimated 100,000 to 1 million tokens per trial, this is about 300 million to 3 billion tokens.

## Pairing: differences on the same tasks {#sec-comparison-paired}

When two systems do the same tasks, the comparison should be made task by task. Write $d_t$ for the difference between the success rates of the two systems on task t. It is the average over the trials of the new system minus the average over the trials of the old one. With n tasks there are n differences, and we take their mean and its interval. The interval is computed in the same way as for the success rate of one system in [@sec-intervals], only applied to the differences. This is called a paired comparison.

The unpaired way computes a success rate and a standard error for each of the two systems separately and then adds the two variances. It treats the two groups of results as if they came from two unrelated batches of tasks.

Why is pairing better? Hard tasks are hard for both systems, and easy ones easy for both. Subtracting task by task cancels most of the effect of difficulty, so the differences that are left are less spread out and their mean is more accurate. How spread out the differences are is measured by their variance:

$$
\operatorname{Var}(d) = V_A + V_B - 2r\sqrt{V_A V_B}
$$

$V_A$ and $V_B$ are the variances between tasks of the per-task success rates of the two systems. r is the per-task correlation of the two. It measures how far the two systems agree on which tasks are hard: 1 means full agreement and 0 means none at all. The formula says that the variance of the difference is the sum of the two variances minus a last term. The more the two systems agree, the more is subtracted. The unpaired calculation lacks the last term.

Since the two systems mostly agree on what is hard, r is usually positive, and not small. When the two variances are close, the paired standard error is about $\sqrt{1-r}$ times the unpaired one. When r is 0.75 only half of it is left, which is equivalent to getting an interval of the same width with a quarter of the tasks. Miller, writing on statistical methods for evaluating language models, calls this a "free" reduction of variance [@miller2024adding].

@fig-c17-paired draws this with the five projects of the companion simulated data. Look at two of them, both for the improved version M2-H1+ minus M2-H1:

- Coding project: the per-task correlation is r = 0.74, and the paired difference is +0.1 percentage points. The paired 95% interval is −6.8 to +7.1. The unpaired interval is −13.2 to +13.5, almost twice as wide. The paired standard error is 0.52 times the unpaired one.
- Long-running business project: it has the highest r, 0.85. Over 20 scenarios, the final funds of M2-H1+ are on average 598 higher. The paired interval, 179 to 1,016, excludes 0; the unpaired interval, −433 to 1,629, contains 0.

In the business project, with the same set of data, whether the comparison is paired determines whether a conclusion can be drawn.

```{figure}
//| figure: c17-paired
//| label: fig-c17-paired
//| fig-cap: "The paired and the unpaired interval of the same difference (simulated data). In the scatter plot each point is a task, with the per-task mean of the old version on the horizontal axis and that of the new version on the vertical axis; points lying along the diagonal show that the same tasks are hard or easy for both versions. The interval plot draws the two intervals, and the dashed line is the true gain of the generative model on these tasks. The ratio plot shows how the ratio of the paired to the unpaired standard error changes with the per-task correlation r; the curve is √(1 − r), for two groups with the same spread, and the dots are the five projects. Switch projects to see that the higher the correlation, the more pairing saves."
```

**The unit of pairing.** Pairing presupposes that the two systems face the same conditions: the same tasks, the same environment snapshot, the same grader, and the same budget and resource configuration. The conditions differ only in the one item being compared.

Where possible, the randomness should be aligned too. The simulated user of the travel project and the simulator of the robot project both have random seeds, and with the same seed the random part is the same. Let trial k of the two systems use the same seed, and they face the same wording from the user or the same initial positions of the objects. This shared fluctuation then cancels out in the difference. The travel and robot projects of the companion simulated data were generated in this way. The shared fluctuation in these data is not large, though; the advanced section of this chapter gives how much it saves.

**What the variance of the per-task difference is made of.** The per-task differences vary, for two reasons. The improvement helps more on some tasks than on others, and every trial has some chance in it. When two systems do the same set of tasks, the variance of the difference is estimated from the per-task differences, as [@sec-model-grading] said. Write it as $s_d^2$. Let each system do K trials on each task. The variance then splits into two parts, one for each reason:

$$
s_d^2 \approx \sigma^2_{\Delta} + \frac{\sigma^2_{\varepsilon}}{K}
$$

The first part, $\sigma^2_{\Delta}$, is the variance between tasks of the true gain on each task. The true gain on a task is the difference between the true success probabilities of the two systems on it. In the second part, $\sigma^2_{\varepsilon}$ is the noise of one pair of trials. When the two systems each do the same task once, it is the variance of the difference between their results. Averaging K trials per task divides this noise by K. So more trials can bring down only the second part.

Both parts can be estimated from the data, and `code/stats/compare.py` splits them in this way. Pair the trials on the same task by their number; the variance within tasks of the difference of pair k gives $\sigma^2_{\varepsilon}$. Subtract $\sigma^2_{\varepsilon}/K$ from the sample variance of the per-task differences, and the result is $\sigma^2_{\Delta}$.

In the simulated data of the coding project, $\sigma^2_{\varepsilon} \approx 0.315$ and $\sigma^2_{\Delta} \approx 0.009$. The second is a rough estimate: its standard error is about 0.013, larger than the value itself. With 5 trials, the variance of the per-task difference is about $0.009 + 0.315/5 = 0.072$, a standard deviation of 0.269. When the two systems share seeds, the shared fluctuation is subtracted from $\sigma^2_{\varepsilon}$, which becomes smaller. This split decides a question of the next section: how far more trials can bring $s_d$ down.

**When pairing is impossible.** Some comparisons cannot be paired by their nature, because the two systems did two different sets of tasks. An example is a human baseline from someone else's paper compared with one's own agent. The two groups can then only be treated as independent samples. For the difference between two independent success rates there is the Newcombe interval used in [@sec-code-grading-rates], which is composed of the Wilson intervals of the two rates.

The price is high. [@sec-human-grading-baselines] imagined a human baseline: 20 tasks, of which people complete 13, or 65%. Suppose the agent completes 14 of another 20 tasks, or 70%, a difference of 5 percentage points. The Newcombe interval is −22.6 to +31.7.

If the agent does the same 20 tasks that the people did, the comparison can be paired task by task. But on each task the people have only one 0 or 1, and how much the interval narrows depends on how many tasks the two have different results on:

- only 3 differ (2 completed by the agent but not by the people, and 1 the other way round): the paired interval is about −13.4 to +23.4;
- 7 differ (4 and 3): the paired interval is about −23.3 to +33.3, much the same as without pairing.

In both cases the interval contains 0 and is more than 36 percentage points wide. To say that the agent "surpassed people" takes many more tasks.

@tbl-c17-forms lists the forms of comparison used in this book, one per row. The rule is written in the decision, and the form is determined by the rule ([@sec-decisions-decision]). Superiority asks whether the new version is better. Non-inferiority asks whether it has not become too much worse, and the margin set in advance says how much is too much.

::: {.table #tbl-c17-forms title="Forms of comparison"}
| Comparison | Decision rule | How to compute |
|---|---|---|
| One system against a threshold | The success rate is at least a certain value | The one-sided 95% lower bound, with the task as the unit, is above the threshold ([@sec-intervals]) |
| Two systems, superiority | Adopt the new version only if it is better | The whole 95% interval of the per-task difference is above 0 |
| Two systems, non-inferiority | Adopt it if it is not worse than the old version by more than the margin | The lower end of the same interval is above the negative of the margin |
| Two systems, different tasks | Same as above | The Newcombe interval of the difference between two independent proportions, much wider |
| Many pairs of systems | Find the pairs that really differ | Pair each one, then apply the Holm or BH correction |
| Looking as you go | Stop as soon as there is a conclusion | A confidence sequence, or a number of looks fixed in advance |
:::

## Power: how many tasks {#sec-comparison-power}

Power is the probability that an evaluation detects a difference when the difference does exist; "detects" here means that the 95% interval of the difference excludes 0. A power of 80% means that if the same evaluation were done ten times, about eight of them would see the difference. How to use it to work back from the decision rule to the number of tasks was shown in [@sec-decisions-order] for a non-inferiority test. Here we cover superiority comparisons, and how the number of trials enters the calculation.

Let the true difference be δ and the standard deviation of the per-task difference $s_d$. The standard error of the mean difference over n tasks is $s_d/\sqrt{n}$, so $\delta\sqrt{n}/s_d$ says how many standard errors the true difference is worth. This number determines the power, which is about $\Phi(\delta\sqrt{n}/s_d - 1.96)$. Here Φ is the cumulative distribution function of the standard normal distribution. It gives the probability that this distribution falls below a given number. The power is higher when the difference is larger, when there are more tasks, and when the per-task differences vary less. Solving for the number of tasks, a power of 80% takes

$$
n = \left(\frac{(1.960 + 0.842)\, s_d}{\delta}\right)^2
$$

tasks. 1.960 corresponds to a two-sided significance level of 5%, and 0.842 to a power of 80%. The number of tasks is inversely proportional to the square of δ: to detect a difference half as large takes four times as many tasks.

**An example.** The team of the coding project wants to know whether M2-H1+ is better than M2-H1; an improvement of 5 percentage points would be worth the change. In the companion simulated data $s_d = 0.269$, which gives 228 tasks. With 5 trials per task this is 2,280 trials for the two versions together. At the 100,000 to 1 million tokens per trial estimated in [@sec-projects], they take about 230 million to 2.3 billion tokens.

With only the 60 tasks at hand, the power to detect 5 points is about 30%. The minimum detectable difference at 80% power is about 9.7 points. The result at the beginning of the chapter, +0.1 with an interval of −6.8 to +7.1, is just what insufficient power looks like. The true gain in the generative model is 4.6 points, and the power of 60 tasks to detect it is about 26%. About three evaluations in four would not see it.

**How the number of trials enters.** Put in the split of the previous section: with K trials per task, $s_d^2 \approx \sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K$. To detect the same 5 percentage points, the number of tasks needed and the total number of trials of the two versions are:

- 1 trial per task: about 1,019 tasks, 2,038 trials;
- 3 trials per task: about 359 tasks, 2,154 trials;
- 5 trials per task: about 228 tasks, 2,280 trials;
- 10 trials per task: about 129 tasks, 2,580 trials.

The number of trials per task goes up ten times and the number of tasks goes down to an eighth. Yet the total number of trials does not fall; it even rises a little. The reason is that the noise of a single trial makes up the great majority here. As long as K is not large, $\sigma^2_{\varepsilon}/K$ is far larger than $\sigma^2_{\Delta}$. What matters then is the total number of trials, and an extra trial is about as useful on an old task as on a new one.

With infinitely many trials only the part between tasks is left, and about 30 tasks are needed. But the estimate of $\sigma^2_{\Delta}$ is very rough, and this number can only serve as a rough estimate of the lower limit. Which combination costs least depends on what it costs to write a task compared with running a trial. [@sec-one-system] covers how to compute this allocation. When two systems are compared, the single-trial variance there is replaced by $\sigma^2_{\varepsilon}$, and the variance between tasks by $\sigma^2_{\Delta}$.

How many does it take without pairing? With the same design, about 856 tasks, 3.8 times as many as with pairing. When [@sec-agent-vs-model] said that a difference of a few percentage points takes several hundred tasks, it meant the number after pairing.

Miller gave a worked example of the same form. Let the result of each question have no randomness (variance within questions 0) and take 1/9 as the variance of the per-question difference. Detecting 3 percentage points then takes about 969 questions. The paper explains that these parameters are made up but reasonable, and on that basis recommends that new evaluations have at least 1,000 questions [@miller2024adding].

```{figure}
//| figure: c17-power
//| label: fig-c17-power
//| fig-cap: "How many tasks it takes to detect a difference (simulated data). The thick line is the power of a paired comparison to detect the chosen difference against the number of tasks, with the chosen number of trials per task; the shading is the 95% range obtained by resampling the tasks 300 times and estimating the two parts of the variance again. The thin lines are other numbers of trials, with the number beside each line; the dashed line is the power of the same design without pairing. The circle in the color of the thick line is the number of tasks needed for 80% power, and the horizontal bar is its range; when the number needed goes beyond the horizontal axis, only the number is written at the end of the axis. The gray circle is the design at hand. Drag the difference to detect, and switch the number of trials and the project."
```

**The number of tasks has an error too.** The $s_d$ in the formula is estimated from the tasks at hand. With 60 tasks its own relative error is about 9%. The number of tasks goes by its square and is therefore off by about 18%, which is one standard error.

The bootstrap in @fig-c17-power gives a 95% range, 172 to 358 tasks, which is much wider. There are two reasons. A 95% range is about plus or minus two standard errors. Besides, the distribution of the per-task differences has fairly heavy tails: very large differences are more frequent than in a normal distribution. The error of $s_d$ is therefore larger than the normal approximation gives. The lower end of the range is on the high side because of how the figure computes it. The figure composes $s_d$ again from the two parts of the variance, and when the part between tasks comes out below 0 in a resample it is recorded as 0. In planning, one can take the upper end of the range, or first do a pilot and compute again with its data.

Power should be computed before the evaluation, for the difference the decision cares about. Computing the "post hoc power" from the observed difference after the evaluation is done gives no new information: it only expresses the p-value in another way. The p-value is the probability of a result at least as extreme as this one if the two systems did not differ. Gelman and Carlin point out that when samples are small and noise is large, significant results often greatly overestimate the effect [@gelman2014beyond]. Power computed from such an estimate will be too high as well.

**The five projects.** The same formula asks for very different numbers of tasks in the other projects.

- Travel project: $s_d = 0.306$. Detecting 5 percentage points with 5 trials per task takes 294 tasks. A non-inferiority test with a margin of 5 percentage points needs the same number ([@sec-decisions-order]), because the two are the same formula, with δ replaced by the margin. With a margin of 3 points it takes 817.
- Robot project, in simulation: $s_d = 0.253$. Detecting 5 points takes 202 tasks and 2,020 trials, with a few minutes of simulation per trial for the learned policy. If the requirement is lowered to 10 points, only 51 tasks are needed.
- Robot project, on a real robot: 2,000 trials cannot be done. Then either set the difference the decision cares about larger, or use the sequential methods and block designs described later.
- Long-running business project: one trial takes more than 1 million tokens, and only 20 scenarios are at hand, with 3 trials each. But the per-task results are highly correlated, and at 80% power a difference of about 560 in final funds can be detected. The true gain of the simulated improved version, 624, is above this.
- Open-ended research project: one trial also takes more than 1 million tokens, and only 20 research topics are at hand, with 3 trials each. About 0.45 points can be detected (the average of two experts on a 1-to-5 scale). The simulated improvement is only about 0.19 points, which cannot be seen at this scale.

@exr-c17-1 lets readers do this calculation for the project they chose.

## Statistical significance and practical significance {#sec-comparison-practical}

An interval that excludes 0 is called statistically significant: if the two systems were in fact equally good, a result like this would seldom come about by chance. It does not say how large the difference is, nor whether that size matters to the decision. Whether it matters is set by the decision. The margin of [@sec-decisions-decision] is a number of this kind: the decision-maker writes down in advance how large a regression is acceptable and how large an improvement is worth the change. Once the interval is there, see where it falls relative to 0, the positive margin, and the negative margin, and not only whether it contains 0.

@fig-c17-verdicts shows five comparisons set for illustration, with a margin of 3 percentage points:

- The interval of A is entirely above +3: significant, and the improvement is indeed large enough.
- The interval of B lies between 0 and +3: significant, but the improvement is not enough to be worth the change. This result is common on large benchmarks with several thousand tasks; with enough tasks, any tiny difference is significant.
- The interval of C runs from −2 to +10: not significant, but it does not show that the two versions are the same. The improvement may be 0, and it may also be 10 points. This is insufficient power.
- The interval of D lies between −3 and +3: not significant either, but this is a definite conclusion. The difference is within the margin and can be ignored.
- The lower end of the interval of E is below −3: a regression beyond the margin cannot be ruled out.

Judged only by whether they are significant, A and B are one class and C, D, and E another. Read against the margin, they are five different conclusions, which correspond to five different decisions.

```{figure}
//| figure: c17-verdicts
//| label: fig-c17-verdicts
//| fig-cap: "Significant does not mean important (five intervals set for illustration). The shading is the range between the negative and the positive margin, and the margin is set in advance by the decision. The conclusion of each row depends on the position of the interval relative to 0 and to the two margins; the number of tasks after it is about how many it takes to get an interval of this width when the standard deviation of the per-task difference is 0.27 (the value in the simulated data of the coding project). Drag the margin to see how the same intervals change their conclusions."
```

In the companion simulated data, the estimate for M2-H1+ in the coding project is +0.1, and its interval, −6.8 to +7.1, is even wider than that of C. The improvement may be more than 3 points, and the regression may also be more than 3 points; read as in @fig-c17-verdicts, it belongs with E. To report "no significant difference" is right, and to write "the improvement does not work" is wrong.

One cannot even say that it is not worse than the old version. By the non-inferiority rule with a margin of 3 percentage points, the lower end of the interval would have to be above −3, and it is −6.8. By the formula of [@sec-decisions-order], it takes about 631 tasks to be able to say so.

**Significant results are too large.** When power is low there is another, less visible problem. The true difference is not large, and only the evaluations whose estimates happen to be too large come out significant. So among significant results the estimates are systematically higher than the true value. Gelman and Carlin give two quantities to measure this [@gelman2014beyond]:

- the exaggeration ratio: how many times the true value a significant estimate is on average;
- the probability of a Type S error: the probability that a significant result has the opposite sign to the true value.

When the true effect is 2.8 standard errors, the power is 80%. The exaggeration ratio is then about 1.12 and the probability of a Type S error about 1.2 × 10⁻⁶, both small. The exaggeration ratio starts to be a problem when the power is below 50%, and below 10% the sign starts to be unreliable too.

The robot project is an example. P3+ is 14.3 percentage points higher than P3, with an interval of 4.9 to 23.8, which is significant. The true gain in the generative model is 5.2 points, and by the $s_d = 0.253$ at hand the power of 30 tasks to detect it is about 20%. At this power the average exaggeration ratio of significant results is about 2.2, and this time it happened to be 2.7. The true value lies within the interval, so the interval is not wrong. What is wrong is to report only the point estimate of 14.3, that is, the single number, or to use it to plan the next step.

So when reporting a comparison, write the difference and the interval first, and then the margin and the conclusion read against it. For a significant result with low power, note that the estimate may be too large, and check it with more tasks in the next round.

## Comparing many pairs at once {#sec-comparison-multiple}

Comparing six systems two by two gives 15 pairs, and doing this many comparisons at the same time is called multiple comparisons. With a 95% interval for each pair, the probability of a wrong call on any one pair of equal systems is 5%. The probability of at least one wrong call among the 15 pairs is much larger. This probability is called the family-wise error rate (FWER), where the "family" is the set of comparisons done together.

If the 15 comparisons were mutually independent, the probability of no wrong call at all would be 0.95¹⁵, and the family-wise error rate 1 − 0.95¹⁵, about 54%. Pairwise comparisons share systems and tasks and are positively correlated, so it is actually somewhat smaller. The lower half of @fig-c17-pairs measures it on simulated data. It takes 6 systems with exactly the same true success probabilities, resamples 60 tasks each time with 5 trials per system and task, and simulates this 2,000 times. Without correction, 38.1% of the simulations call at least one pair "different".

```{figure}
//| figure: c17-pairs
//| label: fig-c17-pairs
//| fig-cap: "Fifteen comparisons at once (simulated data). In the upper plot each row is one pair of the six base systems; the thick line is the 95% interval of the per-task paired difference, the thin line is the interval widened by Bonferroni (level 1 − 0.05/15), and the short vertical line is the true difference of the generative model on these tasks. Rows are sorted by p-value, filled points are the pairs that the chosen rule calls different, and each row also gives the original and the corrected p-value. The lower plot is the share of cases in which each rule calls at least one pair 'different' on 6 truly equal systems, with 95% Wilson intervals; the dashed line is 5%. Switch the rule and the project."
```

**Ways to correct.** To correct is to ask more of each pair, the more pairs there are. Let there be m comparisons and an overall error level α, here 0.05. Three ways are common:

- The Bonferroni correction is the simplest: use the level α/m for each comparison, that is, multiply each p-value by m and compare it with 0.05. The probability of at least one error is at most the sum of the probabilities of each error (the union bound). So the family-wise error rate is at most α.
- Holm's stepwise procedure [@holm1979simple] also controls the family-wise error rate and has higher power. Sort the p-values from smallest to largest. Compare the smallest with α/m, the second smallest with α/(m − 1), and so on, and stop at the first one that is not significant.
- The procedure of Benjamini and Hochberg (BH) controls another quantity, the false discovery rate (FDR): the expected share of wrong calls among the pairs called different. When all pairs are the same it equals the family-wise error rate, and otherwise it is smaller, so its power is higher [@benjamini1995controlling].

When all systems are the same, Holm calls at least one pair exactly as often as Bonferroni, 4.5% for both in the figure. For BH it is 5.0%. When some pairs really differ, Holm calls more of them than Bonferroni.

**On the simulated data.** For the six systems of the coding project, in these data no pair has a true difference of 0. Of the 15 pairs, 11 are significant without correction, 9 after the BH correction, and 6 after the Bonferroni and Holm corrections. For the 5 pairs removed by the Holm correction, the absolute true differences are between 1.7 and 13.6 percentage points. These differences do exist, and missing them is the price of the correction.

Now the intervals. One of the 15 95% intervals does not cover the true difference. It is the one for M1-H2 minus M1-H1: the estimate is −17.8, the interval −24.5 to −11.0, and the true difference −10.1. One wrong interval in 15 is just what 95% intervals should look like, except that one does not know in advance which it is. The wider Bonferroni intervals all cover the true difference.

This matters for two statements in [@sec-system-config-harness], both of them about one pair on its own:

- With the budget limit lifted, the first two in the ranking are M1-H1 and M2-H2. They differ by 9.9 percentage points, with an interval of 2.2 to 17.6; on its own, p = 0.013. Put the pair among the 15 and apply the Holm correction, and the p-value becomes 0.091, no longer significant.
- M3 has a higher plateau with H2, where the plateau is the level at which the success rate flattens once the budget is large. The basis is that M3-H1 minus M3-H2 is −10.7 points, with an interval of −18.6 to −2.8. After the Holm correction p = 0.071, no longer significant either.

The reading on its own and the corrected reading are both right; they answer different questions. If the decision named the two systems to be compared before seeing the data, it is one comparison and needs no correction. Suppose instead that the first two were picked for comparison after seeing the results of the 15 pairs. The picking itself has then used up part of the evidence, and the correction has to be for 15 pairs. The first place so picked also carries the winner's curse covered in [@sec-system-config]: whoever comes first has probably had some luck, and its score is too high. Only when the report states whether the comparison was fixed in advance or picked afterward does the reader know which number to use.

**Which correction to choose.** Ask which costs more, a wrong call or a missed difference.

- When one wrong "different" is very costly, use the family-wise error rate. This is the case for release gates, for public claims that the new version is better, and for the main conclusions of a paper. The procedure is Holm, which is never worse than Bonferroni.
- When a few candidates worth a closer look are to be selected from many, use the false discovery rate. An example is picking a few of twenty prompt variants for the next round of evaluation: one or two wrong ones do little harm, and missing good ones costs more.
- When what is wanted is a complete ranking instead of comparisons of a number of pairs, use the Bradley-Terry model of [@sec-human-grading-pairwise]. It gives the strength and the rank range of each system.

**Several constraint metrics.** The decision rule of [@sec-metrics-set] requires the primary metric to be non-inferior and two or three constraint metrics all to stay within their limits. Release is allowed only when all of these are met. It also mentions that the more constraints there are, the easier it is for one of them to go over the limit by chance. There are two ways to write such a rule, and they have to be looked at separately.

The first is "every constraint has to be shown to hold", for example that the one-sided 95% upper bound of the error rate is below 1%. For a version that really violates a constraint to pass the gate, the test of that constraint has to pass by chance. The probability of this is at most the error rate of that single test, so no correction is needed. The price falls on power. If each constraint has a 90% chance of being shown to hold, the chance that all three pass is only 0.9³, about 73%. A version that is in fact acceptable then has more than a one in four chance of being blocked. For the three together to have a 90% chance of passing, each needs a power of about 96.5%, which takes more tasks.

The second is "block if any constraint gets significantly worse", with a one-sided 2.5% test for each. A version that has not changed in any respect is falsely blocked with a probability of 1 − 0.975³, about 7.3%, with three constraints, and about 22% with ten. This way needs a correction such as Holm's. The two ways err in opposite directions, and the rule has to state which one it is.

## Looking as you go: sequential comparison {#sec-comparison-sequential}

On a real robot one trial is counted in minutes, and someone also has to reset the scene. It is then natural to want to look as you go: do a pair, look at the interval, and stop once it excludes 0. A comparison of this kind, which follows a rule written down in advance and may stop at any time, is called a sequential comparison.

The trouble is that every look is one more chance to see "excludes 0" by accident. Checking one system against a threshold in this way has the same effect, as [@sec-one-system] explained: the probability of a wrong call grows with every look. That chapter gave a method with three looks fixed in advance. With two systems the problem is the same, and it is met more easily, because how much two systems differ is even harder to estimate in advance.

@fig-c17-sequential demonstrates this on the simulated data of the robot project. One step is one pair of trials: draw one of the 30 tasks at random, and let each of the two policies do it once. First look at the case where the two policies are exactly the same (P3 against P3), so that every stop is a wrong call. From pair 10 on, look at an ordinary 95% interval after every pair, and stop as soon as it excludes 0. By pair 30, 23% of the simulated evaluations have already stopped wrongly, and 32% by pair 100. By pair 1,500, half of the evaluations have announced a difference that does not exist.

```{figure}
//| figure: c17-sequential
//| label: fig-c17-sequential
//| fig-cap: "Looking as you go (simulated data of the robot project). One step is one pair of trials: draw a task at random and let each of the two policies do it once, with the results drawn by the true success probabilities of the generative model. The thick line is the share of simulated evaluations in which the confidence sequence has stopped before each number of pairs, out of 1,000 simulations. The vertical line is the fixed sample size set at 80% power for the difference assumed in planning, and the dot is the power of this fixed design at the true difference; when the fixed sample size is above 1,500 pairs, neither is drawn and both are given only in the readout. When the two policies are the same, the dashed line is the share of wrong stops when an ordinary interval is looked at after every pair from pair 10 on. The light band is 10 to 60 pairs, a common scale of comparisons on real robots. Switch the policies compared, and drag the difference assumed in planning."
```

**Confidence sequences.** The solution is an interval that holds at every moment. A confidence sequence is a series of intervals, one after every pair. They cover the true value simultaneously with 95% probability, however many times one looks and at whichever look one stops [@howard2021time]. The survey by Ramdas et al. calls methods of this kind anytime-valid inference: a confidence sequence still holds under continuous looking and arbitrary stopping [@ramdas2023game].

One of its constructions can be understood as betting. Imagine a gambler who does not believe that "the two policies do not differ". At every pair of results they stake part of the capital in hand, and the share they stake is decided only by the results so far. If the two policies are really the same, the game is fair to the gambler, and the capital is unlikely to rise very high. The probability that it ever rises to 40 times is at most one in forty, however long they play. This is Ville's inequality. So once the capital has risen to 40 times, there is reason to say that the two policies differ. A two-sided comparison takes two gamblers, one betting that the new policy is better and one that it is worse, each with a threshold of 40 times. Together the probability of a wrong call is at most 5%.

`compare.py --sequential` implements a betting confidence sequence of this kind, with the way of betting taken from Waudby-Smith and Ramdas [@waudbysmith2024estimating]. In the figure, when the two policies are the same, it stops wrongly within 1,500 pairs in 2.2% of cases.

**Does it save anything?** A confidence sequence pays a price for being able to stop at any time. With the same amount of data, it is wider than an interval looked at only once at the end. So it has to be compared with a fixed sample size, where the number of pairs is set in advance and one looks only once, when they are all done. The fixed size is set by the difference assumed in planning, and which way is cheaper depends on how accurate that assumption is:

- When it is accurate, going sequentially does not save anything. The true difference between P1 and P2 is 9.8 percentage points. Planned for an assumed 10 points, the fixed sample takes 275 pairs, with a power of 79% at the true difference. The median number of pairs at which the confidence sequence stops is 312, and only 46% of the simulated evaluations use fewer than the fixed sample.
- When the assumption is smaller than the true difference, going sequentially saves a lot. Take P1 and P2 again, but plan more conservatively, for an assumed 5 points, and the fixed sample takes 1,099 pairs. The confidence sequence stops earlier in 99% of the simulations, still with a median of 312, saving about 70%. The true difference between P3+ and P2 is 18.9 points. Planned for 10 points it takes 307 pairs, and the median of the confidence sequence is 86 pairs, also a saving of about 70%.
- When the assumption is larger than the true difference, both ways do badly. P3+ and P3 differ by only 5.2 points. The 284 pairs planned for 10 points have a power of only 31%, and the confidence sequence too stops within 1,500 pairs in only 61% of cases.

So a sequential method saves in the cases where the true difference is larger than the one assumed in planning. When one does not know in advance how large the difference is, this is exactly its use. There is no need to pay for all the trials of the worst case as protection against a small difference. When the difference is large it stops early, and when it is small, a few extra looks do not lead to a wrong call.

**The results of Snyder et al.** Snyder et al. proposed a sequential method for comparing robot policies, whose construction is also a betting one. The capital is multiplied at every pair by a factor that depends on the difference of its results, and the test stops when it reaches 1/α. They report two numbers in the abstract. Compared with standard batch methods, the number of evaluations is reduced by up to 70%. Compared with existing sequential methods designed for success-or-failure outcomes, it is reduced by up to 50% [@snyder2026binary]. A batch method fixes the number of trials in advance and looks only when all of them are done.

The 70% comes from a specific set of conditions:

- The tasks are long-horizon manipulation in simulation, five tasks in all, and the comparison is between a policy that was pretrained and then fine-tuned and a single-task policy.
- The results record the progress made on the task (partial credit), and not only success or failure.
- The baseline of the batch method is a fixed 200 trials for each task and each policy. One task that none of the methods could resolve is counted as 200 trials.

With success-or-failure outcomes only, the saving is 25% to 35%. On real robots it is about 45% with progress, and 16% to 25% with success or failure only. Their test is one-sided, with a significance level of 5%. The authors also state that these methods depend critically on independent and identically distributed evaluation data. This means that the trials do not affect one another and the conditions stay the same.

They mention that evaluations of robot manipulation often have only 10 to 60 trials, and the light band in the figure is this range. Within it a confidence sequence can seldom stop. When the difference is around 10 percentage points, about 6% of the simulations stop within 60 pairs, and even when it is close to 19 points only about 30% do. For what a small number of trials can show, [@sec-one-system] gave the thresholds.

**A few looks fixed in advance.** When there is no need to stop at any time, one can look only at a few points fixed in advance. An example is one look after a third, one after two thirds, and one after all of the tasks. What one looks at is the z statistic of the per-task difference, the mean difference divided by its standard error. It says how many standard errors the mean difference is away from 0. The thresholds of the three looks are 3.471, 2.454, and 2.004, strict first and looser later, and the evaluation stops as soon as one is crossed. These are boundaries of the O'Brien-Fleming type [@obrien1979multiple]. [@sec-one-system] used the same shape for one system, where a one-sided 5% gave 2.961, 2.094, and 1.710. When two systems are compared, the statistic becomes that of the paired difference, and 2.5% per side gives the three numbers above.

When the two systems are truly the same, the three looks together announce "the new version is better" with a probability of 2.5%. This is the same as one side of a 95% interval looked at only once. When both directions are to be checked, the other side uses the same boundaries, and together they make 5%. The price is small. In a comparison whose maximum number of tasks is set for 80% power, the power falls to about 79%. When the true difference equals the value assumed in planning, only about 84% of the tasks are used on average.

It is cheaper than a confidence sequence, but how to look has to be fixed in advance. One may not add a look or extend the evaluation on the spot. The advanced section of this chapter derives how the boundaries are determined and how the 2.5% is divided over the three looks.

**In your own evaluation.** Two things have to be written down in advance. One is the definition of a step: draw a task at random, and let the two systems do it once each under the same conditions, in random order. The other is the rule for stopping, including the largest number of pairs to be done. The method of Snyder et al. requires the trials to be independent, while trials in the same period on a real robot are not. Once a motor heats up, for example, the next several trials are all affected. The block design of the next section is meant for this.

## Pairing within blocks {#sec-comparison-blocks}

[@sec-environments-physical] explained that trials on a real robot can neither be seeded nor stored as snapshots. The objects are never placed in exactly the same way, the lighting changes with time, and the motors heat up. The remedy is to group trials from the same period, with the same set of objects and the same operator, into a block. Within the block the two systems alternate in an order such as ABBA or BAAB. Here we cover how to use the blocks in the analysis.

Imagine a case set for illustration: the robot runs continuously for a day and its motors gradually heat up. The success rate falls linearly by 12 percentage points from morning to evening.

One arrangement is to do all the trials of P1 in the morning and those of P2 in the afternoon. Even if the two policies are equally good, P2 will be about 6 percentage points lower on average. The average conditions of the morning and the afternoon differ by half of the fall over the whole day. This is a bias and not noise, and it does not shrink however many trials are done.

The other arrangement is to divide the day into a number of blocks and alternate by ABBA within each block. Within a block the drift is a sloping line. A takes the two ends and B the middle, the average conditions the two go through are the same, and a linear drift cancels out within the block.

The unit of comparison then becomes the block. Compute one difference per block, the average of P1 minus the average of P2 within the block, and take the mean and the interval of these differences. The degrees of freedom are the number of blocks minus 1. With few blocks the t quantile is large and the interval is wide. With the same 48 trials per policy:

- with 6 blocks (8 pairs per block) the quantile is 2.57, and the interval is about 31% wider than one computed by the normal approximation;
- with 12 blocks it is 2.20, about 12% wider;
- with 24 blocks (2 pairs per block, exactly one ABBA) it is 2.07, about 6% wider.

Once the block differences are averaged, the total amount of information hardly depends on how the blocks are divided. Only this quantile changes, so blocks should rather be short and many.

Nor may a block be too long. In AutoEval, mentioned in [@sec-environments-physical], the motors started to overheat and the scores to drift after about 8 hours of continuous running. If a block spans such a turning point, the drift is no longer a straight line, and ABBA cannot cancel it. Tasks can also be crossed with blocks: spread the trials of the same task over different blocks, and pair within the cells of task by block.

It is not only real robots that need this. For a model called through an API, the load and the faults on the server side change with time. Anthropic observed informally that the success rate fluctuates with the time of day, as [@sec-environments-limits] mentioned. When two such systems are compared, they should be run alternately within the same time window, instead of one being measured today and the other tomorrow. Shared seeds in a simulated environment are the extreme case of the same idea: every pair of trials is a block.

Block designs and sequential methods can be used together: a step is then a block and no longer an arbitrary pair of trials. Blocks are approximately independent of one another, and the confidence sequence is updated block by block. The price is that there are fewer steps and that it stops later.

## Non-inferiority and regression gates {#sec-comparison-noninferiority}

Many decisions do not ask whether the new version is better, but whether it has not become worse. Examples are switching to a cheaper model, compressing a prompt, upgrading a dependency, or refactoring the context management of the harness. [@sec-decisions-decision] gave a rule of this kind. This book uses the same interval for it as for the superiority rule, the two-sided 95% interval of the difference. Superiority requires the lower end of the interval to be above 0, and non-inferiority requires it to be above the negative of the margin set in advance. With a margin of 3 percentage points, for example, the lower end has to be above −3. Only then can one say that the new version is not worse than the old one.

The lower end is used on one side only, so this is a one-sided 2.5% test. The guidance on non-inferiority trials of the U.S. Food and Drug Administration (FDA) puts it in the same way: using the limit of a two-sided 95% confidence interval is equivalent to a one-sided test at the level 0.025 [@fda2016noninferiority]. The number of tasks needed is computed from the margin. In the example of the travel project in [@sec-decisions-order], it was 817 tasks with a margin of 3 points and about 294 with 5 points. The long-running business project with a margin of 500 needs only 26 scenarios.

**Where the margin comes from.** The margin is the largest regression the decision-maker is willing to bear, and it has to be written down before the data are seen. The FDA guidance distinguishes two numbers [@fda2016noninferiority]:

- M1 is the whole effect of the control treatment, the existing treatment used for comparison. Non-inferiority has to guarantee at least that the new treatment has not lost all of it.
- M2 is the largest gap that is clinically acceptable. It is usually set smaller than M1 and serves as the margin actually used. If the new treatment has important advantages in other respects, for example if it is safer, M2 may be relaxed.

Carried over to agents, M1 corresponds to "the new version has to be at least better than not using this agent at all", and M2 to "how many points below the old version we can accept". A cheaper and faster version can be given a slightly wider M2 in exchange, and this exchange is for the decision-maker to set.

**Regression gates.** Regression tests are a set of tasks run again at every change, to find out whether what worked before has become worse. A change that does not pass is blocked, and this is a regression gate. It is the most common use of the non-inferiority test, and [@sec-development] covers how to connect it to the development process. Three points have to be thought through here first.

First, the conclusion of a regression set usually holds only for this set of tasks. As [@sec-one-system] explained, when the set of tasks is fixed and the question is whether there is a regression on these tasks, the variance has only the level of trials. When two systems are compared with n tasks and K trials per task, the standard error of the difference is $\sqrt{\sigma^2_{\varepsilon}/(nK)}$. This is the noise of one pair of trials, divided by the total number of pairs, and then the square root. The term between tasks, $\sigma^2_{\Delta}$, does not appear.

In the simulated data of the coding project, with 60 tasks and 5 trials each, the half-width of the interval is about 6.5 percentage points. It is about 7.0 when the conclusion is extended to tasks of the same kind (both use the t quantile with 59 degrees of freedom). Here $\sigma^2_{\Delta}$ is very small, so the two do not differ much. The conclusion of the gate has to be written as "no regression on the regression set".

Second, comparing only with the previous version lets quality slide down bit by bit. Suppose each version is only required not to be worse than the previous one by more than 3 percentage points. Each may then quietly lose a point or two within the margin and pass the gate every time. After five versions it may have lost 5 to 10 points relative to the original version. This is a reminder that this book gives by arithmetic. The gate should compare against a fixed anchor version, for example the version that passed the last full evaluation, with which all later versions are compared. When the anchor version is replaced, do a full evaluation again.

Third, the gate has to be able to detect a regression. The FDA guidance calls this assay sensitivity: if a trial cannot detect even a difference that really exists, its "no difference" shows nothing. On some tasks in the regression set both versions always succeed, so the difference is always 0 and its variance is 0 too. Such tasks only make the gate easier to pass. A regression set therefore has to keep the tasks that can tell the old and new versions apart; [@sec-items] covers how to find them at the level of items. The most direct way to check the sensitivity is to put a version known to be worse through the gate as a control and see whether the gate blocks it.

::: {.principle}
**Question**: Is the difference between the scores of two systems real, and what is it about?

**Principle**: First state what is being compared: two combinations, two harnesses under one model, or the models themselves. For a conclusion about models, the harnesses are the independent observations, and enough of them have to be covered. Pair on the same tasks under the same conditions, and take the interval over the per-task differences. Report the difference and the interval, and then read the conclusion against the margin set in advance by the decision, instead of reporting only whether it is significant. Compute the number of tasks before the evaluation from the difference to be detected and the variance of the per-task difference. Correct when many pairs are compared at once, and correct a comparison picked afterward for the range it was picked from. Use a confidence sequence when looking as you go, and pair within blocks when conditions cannot be fixed. For regression gates use a non-inferiority test, against a fixed anchor version.

**Simplest option**: With the same tasks and the same configuration, have the two systems each do several trials per task. Run `code/stats/compare.py` to get the mean of the per-task differences, the 95% interval, and the number of tasks needed to detect a given difference. In the report, state what is being compared, the margin, and the conclusion read against the margin.
:::

::: {.advanced title="The variance of a paired difference, power, and sequential tests"}
This section derives three things in full:

- the variance of a paired difference under two-level sampling: its relation to the per-task correlation of the two systems, the case of shared seeds, and how the two parts of the variance are estimated;
- power and sample size: the correction for Student's t distribution, the allocation between tasks and trials, the number of tasks for a non-inferiority test, and the error of $s_d$, checked by simulation;
- group-sequential tests: how the boundaries are determined, and how the error rate is divided over the looks.

The corrections for multiple comparisons, the sequential probability ratio test, anytime-valid confidence sequences, and the non-inferiority test are only outlined, with references. Among these, short proofs are given that the Holm procedure controls the family-wise error rate and of Ville's inequality.

#### The variance of a paired difference {#sec-comparison-adv-variance}

Let task t be drawn at random from the population of tasks, and let system s ∈ {A, B} have the true success probability $p_{st}$ on task t. Each system does K trials on each task, and the result of trial k is $y_{stk} \in \{0, 1\}$. Trial k of the two systems may share an environment seed. Write $c_t = \operatorname{Cov}(y_{Atk}, y_{Btk} \mid t)$, which measures how far the two trials of a pair tend to succeed or fail together; when the seed is not shared, $c_t = 0$. Different trials of the same system are independent of one another given the task. The per-task difference is

$$
d_t = \bar y_{Bt} - \bar y_{At}, \qquad \bar y_{st} = \frac{1}{K}\sum_{k=1}^{K} y_{stk}.
$$

Given the task, $\operatorname{E}(d_t \mid t) = \Delta_t = p_{Bt} - p_{At}$. The variance within a task of the difference of a pair of trials, $y_{Btk} - y_{Atk}$, is

$$
e_t = p_{At}(1 - p_{At}) + p_{Bt}(1 - p_{Bt}) - 2c_t,
$$

so $\operatorname{Var}(d_t \mid t) = e_t/K$. Write $\sigma^2_{\varepsilon} = \operatorname{E}_t(e_t)$; by the law of total variance,

$$
\begin{aligned}
\operatorname{Var}(d_t) &= \operatorname{Var}_t(\Delta_t) + \operatorname{E}_t(e_t)/K \\
&= \sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K.
\end{aligned}
$$

The variance of the mean difference $\bar d$ over n tasks is $(\sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K)/n$. When the conclusion holds only for this set of tasks, the $\Delta_t$ are fixed, the first term disappears, and the variance is $\sigma^2_{\varepsilon}/(nK)$.

**Relation to the correlation.** Write $V_s = \operatorname{Var}(\bar y_{st}) = \sigma^2_{s,\text{task}} + \sigma^2_{s,\text{within}}/K$, where $\sigma^2_{s,\text{task}} = \operatorname{Var}_t(p_{st})$ and $\sigma^2_{s,\text{within}} = \operatorname{E}_t[p_{st}(1 - p_{st})]$; this is the two-level decomposition of [@sec-intervals]. The covariance of the per-task results of the two systems is $\operatorname{Cov}_t(p_{At}, p_{Bt}) + \operatorname{E}_t(c_t)/K$, and the correlation is

$$
r = \frac{\operatorname{Cov}_t(p_{At}, p_{Bt}) + \operatorname{E}_t(c_t)/K}{\sqrt{V_A V_B}},
$$

so $\operatorname{Var}(d_t) = V_A + V_B - 2r\sqrt{V_A V_B}$, which is the formula in the main text.

Without pairing, the two groups of results are treated as coming from two independent sets of tasks, and the variance of the mean difference is counted as $(V_A + V_B)/n$. The ratio of the two is

$$
\frac{\operatorname{Var}(d_t)}{V_A + V_B} = 1 - \frac{2r\sqrt{V_A V_B}}{V_A + V_B},
$$

which is $1 - r$ when $V_A = V_B$, with a ratio of standard errors of $\sqrt{1 - r}$. When $V_A \ne V_B$, $2\sqrt{V_A V_B} \le V_A + V_B$, and for r ≥ 0 the ratio is not less than $1 - r$: the more the spreads of the two systems differ, the less pairing saves.

The correlation has two sources. The first is the difficulty of the tasks, which acts on both systems, that is, $\operatorname{Cov}_t(p_{At}, p_{Bt})$. The second is the covariance $c_t$ between the trials of a pair brought by shared seeds, which can be used only when the pairing goes down to the level of trials. The correlation also changes with K. The larger K, the smaller the trial term in $V_s$, and the closer r is to the correlation between the true success probabilities of the two systems. In the coding project of the companion simulated data, the correlation between the observed per-task means is 0.74 and that between the true success probabilities is 0.945. The gap comes from the noise of 5 trials.

**Estimation.** The differences of a pair of trials $e_{tk} = y_{Btk} - y_{Atk}$ are independent and identically distributed given the task, with variance $e_t$. So take the sample variance of $e_{tk}$ within each task and average it over the tasks. The result is an unbiased estimate of $\sigma^2_{\varepsilon}$ (it takes at least two pairs per task). The sample variance $s_d^2$ of the per-task differences is an unbiased estimate of $\sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K$, so

$$
\hat\sigma^2_{\Delta} = \max\!\left(0,\; s_d^2 - \frac{\hat\sigma^2_{\varepsilon}}{K}\right).
$$

Under the normal approximation, the standard error of the sample variance is about $s_d^2\sqrt{2/(n - 1)}$. The estimate $\hat\sigma^2_{\varepsilon}$ uses many more trials and has a small error, so this can also serve as a rough estimate of the standard error of $\hat\sigma^2_{\Delta}$. When $\sigma^2_{\Delta}$ is smaller than this standard error, the data cannot tell how much the gain differs between tasks. In the simulated data of the coding project, $\hat\sigma^2_{\varepsilon} = 0.315$ and $\hat\sigma^2_{\Delta} = 0.009$, with a standard error of about 0.013; the true values in the generative model are 0.307 and 0.011.

Trials with infrastructure errors are not counted, so the numbers of valid trials per task may not be equal. In that case, $\sigma^2_{\varepsilon}/K$ should be replaced by a weighting such as $e_t(1/m_{At} + 1/m_{Bt})/2$ over the tasks. The two denominators are the numbers of valid trials of the two systems on task $t$. `compare.py` counts by the number of trials in the design and ignores the roughly 4% of trials that are missing.

**How much shared seeds save.** By the formula above, shared seeds subtract $2\operatorname{E}_t(c_t)$ from $\sigma^2_{\varepsilon}$. In the travel and robot projects of the companion simulated data, trial k of the two systems shares a seed, so $\operatorname{E}_t(c_t)$ can be estimated. Pair the trials by their number, compute within each task the covariance of success and failure of the two systems, and average over the tasks. The 21 pairs of systems of the travel project and the 6 pairs of the robot project give values between −0.02 and 0.03, with standard errors between 0.01 and 0.02. Taken one at a time, 26 of the 27 pairs cannot be told apart from 0.

The true values in the generative model are about 0.007 for the travel project and about 0.01 for the robot project. What is subtracted is therefore about 0.015 to 0.02, or 4% to 6% of a $\sigma^2_{\varepsilon}$ of about 0.33. Shared seeds cost nothing and are worth doing, but in these data they do not save much. Two things are needed to save a lot. The chance events of the environment have to act on the two systems in similar ways, and the result has to be mainly determined by the environment. An example is an object whose initial position determines how hard it is to grasp.

#### Power and sample size {#sec-comparison-adv-power}

Write $\sigma_d^2 = \sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K$. The statistic of the paired t test is $T = \bar d/(s_d/\sqrt n)$; when the true mean difference is δ > 0, T approximately follows a normal distribution with mean $\theta = \delta\sqrt n/\sigma_d$ and variance 1. A two-sided test at level α rejects when $|T| > z_{1-\alpha/2}$, and its power is

$$
1 - \beta = \Phi(\theta - z_{1-\alpha/2}) + \Phi(-\theta - z_{1-\alpha/2}).
$$

The second term is the probability that the estimate falls on the wrong side and is significant as well, and it can be ignored unless the power is very low. Setting the first term equal to 1 − β gives

$$
n = \frac{(z_{1-\alpha/2} + z_{1-\beta})^2\,(\sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K)}{\delta^2}.
$$

This is the same formula as Miller's equation (9): his $\omega^2$ is $\sigma^2_{\Delta}$ here, and without shared seeds his $\sigma^2_A/K_A + \sigma^2_B/K_B$ is $\sigma^2_{\varepsilon}/K$ here [@miller2024adding]. Conversely, the minimum detectable difference with n tasks at 80% power is $(z_{0.975} + z_{0.8})\sigma_d/\sqrt n$.

**The correction for the t distribution.** With small samples the test uses $t_{n-1,\,1-\alpha/2}$ and not $z_{1-\alpha/2}$, and the exact value of the power comes from the noncentral t distribution. An approximation that is good enough is to replace $z_{1-\alpha/2}$ in the formula by $t_{n-1,\,1-\alpha/2}$. Then check one by one starting from the n of the normal approximation, and take the first n whose power reaches 1 − β. With several dozen tasks this adds only one or two tasks, and `compare.py` prints both when they differ.

**How to divide between tasks and trials.** Take the cost of one trial as the unit, let the cost of writing and validating one task be c, and let the two systems each do K trials per task. The total cost of n tasks is $n(c + 2K)$. With the power fixed, $n \propto \sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K$, and the total cost is proportional to

$$
\begin{aligned}
&\left(\sigma^2_{\Delta} + \sigma^2_{\varepsilon}/K\right)(c + 2K) \\
&= c\,\sigma^2_{\Delta} + 2\sigma^2_{\varepsilon} + 2K\sigma^2_{\Delta} + c\,\sigma^2_{\varepsilon}/K.
\end{aligned}
$$

Treating K as a continuous variable, differentiating, and setting the derivative to 0 gives $K^{*} = \sqrt{c\,\sigma^2_{\varepsilon}/(2\sigma^2_{\Delta})}$. This has the same form as the result of [@sec-one-system] for allocating the budget of one system. The variance between tasks is replaced by $\sigma^2_{\Delta}$, the variance of a single trial by $\sigma^2_{\varepsilon}$, and the cost of trials per task is doubled because there are two systems. The more it costs to write a task, and the noisier the trials, the more trials each task should get.

Work it out with the simulated data of the coding project, for detecting 5 percentage points. Let writing one task cost as much as 10 trials, and compute the number of tasks needed and the total cost for every K from 1 to 100. The cheapest is K = 14 with 100 tasks, and the formula gives 13.0. When writing one task costs as much as 1 trial, the cheapest is K = 4 with 277 tasks.

This optimum is very unstable. $\hat\sigma^2_{\Delta} = 0.009$ has a standard error of about 0.013. Take it one standard error higher, at 0.022, and at the same cost ratio the optimum found by searching one by one falls to K = 9 (the formula gives about 8.5). In planning it is best to take a moderate K by the estimates at hand first, and to adjust it after a pilot.

**Non-inferiority.** The null hypothesis is $\Delta \le -m$, and the power is computed for two versions that are equally good (Δ = 0). At $\Delta = 0$ the test statistic $(\bar d + m)/(s_d/\sqrt n)$ has mean $m\sqrt n/\sigma_d$, and a one-sided 2.5% test passes when it exceeds $z_{0.975}$, so

$$
n = \frac{(z_{0.975} + z_{0.8})^2\,\sigma_d^2}{m^2},
$$

the same as the formula for superiority, only with δ replaced by the margin m. This is where the 817 tasks of [@sec-decisions-order] come from.

When the new version is in fact worse than the old one by Δ₀ (0 < Δ₀ < m), the mean becomes $(m - \Delta_0)\sqrt n/\sigma_d$. The number of tasks needed grows, in inverse proportion to $(m - \Delta_0)^2$. For the travel project with a margin of 3 percentage points and a new version that is really worse by 1 point, it takes about 1,837 tasks, 2.2 times 817. So the number of tasks computed for two equally good versions gives too little power when the new version is slightly worse. When the true level of the new version is uncertain, it is safer to plan for a value that is slightly worse.

**How the error of $s_d$ carries over to n.** Under the normal approximation the relative standard error of $s_d^2$ is about $\sqrt{2/(n_0 - 1)}$, where $n_0$ is the number of tasks used to estimate it. The relative standard error of $s_d$ is about half of that, $1/\sqrt{2(n_0 - 1)}$. Since n is proportional to $s_d^2$, the relative error of the computed number of tasks is about $\sqrt{2/(n_0 - 1)}$. That is about 18% with 60 tasks and about 32% with 20 tasks.

**Checking by simulation.** On the generative model of the coding project, draw n tasks with replacement from the true success probabilities of the 60 tasks. Let the two versions each do K Bernoulli trials per task, and do a two-sided 5% paired t test. Each design is repeated 4,000 times. The true mean difference is 4.61 percentage points, $\sigma^2_{\Delta} = 0.0107$, and $\sigma^2_{\varepsilon} = 0.307$ (without shared seeds).

The first column of @tbl-c17-check is the number of tasks times the number of trials per task. Except in the first row, the number of tasks is the value needed for 80% power computed by the formula. The simulated power agrees with the formula, and the coverage of the 95% interval is close to 95% everywhere. With 4,000 simulations, the simulation error is about 0.6 percentage points for the power and about 0.35 points for the coverage.

The coverage here is for the mean gain over the population of tasks. If the mean gain over the 60 tasks at hand is taken as the true value, the level of tasks is no longer random, and the coverage will be above 95%. `ComparisonDesign` in `code/stats/test_recovery.py` does a similar check.

::: {.table #tbl-c17-check title="The power formula and simulation (generative model of the coding project)"}
| Tasks × trials | Power: formula / simulation | Coverage |
|---|---|---|
| 60 × 5 | 26.4% / 26.4% | 94.4% |
| 1,176 × 1 | 80.0% / 79.4% | 94.7% |
| 419 × 3 | 80.1% / 80.3% | 95.0% |
| 267 × 5 | 80.0% / 80.2% | 95.4% |
| 154 × 10 | 80.2% / 79.8% | 94.7% |
:::

#### Multiple comparisons {#sec-comparison-adv-multiple}

There are m null hypotheses $H_1, \dots, H_m$, of which $m_0$ are true, and the set of the subscripts of the true ones is $I_0$. The family-wise error rate is the probability of rejecting at least one true null hypothesis.

**Bonferroni.** Reject each hypothesis when $p_i \le \alpha/m$. By the union bound, $P(\bigcup_{i \in I_0}\{p_i \le \alpha/m\}) \le m_0\,\alpha/m \le \alpha$, which holds for any correlation structure. The corresponding simultaneous intervals use the level $1 - \alpha/m$ for each comparison; these are the thin lines in @fig-c17-pairs.

**Holm.** Sort the p-values as $p_{(1)} \le \dots \le p_{(m)}$. Starting from j = 1, if $p_{(j)} \le \alpha/(m - j + 1)$, reject $H_{(j)}$ and go on; otherwise stop and reject no more [@holm1979simple].

The proof that it controls the family-wise error rate: let the first true null hypothesis to be rejected be in position j. The j − 1 rejected before it are all false null hypotheses, of which there are at most $m - m_0$, so $j \le m - m_0 + 1$. Its being rejected means that $p_{(j)} \le \alpha/(m - j + 1) \le \alpha/m_0$. Making a family-wise error therefore implies that some true null hypothesis has a p-value of at most $\alpha/m_0$. By the union bound the probability of that is at most $m_0 \cdot \alpha/m_0 = \alpha$.

When all null hypotheses are true, the event that Holm rejects at least one is $p_{(1)} \le \alpha/m$, the same as for Bonferroni. This is why the shares of the two in the lower plot of @fig-c17-pairs are exactly the same. The Holm-corrected p-value is $\max_{i \le j}\min(1, (m - i + 1)p_{(i)})$, and this is what `compare.py --pairs` prints.

**Benjamini-Hochberg.** Let R be the number of rejections and V the number of true null hypotheses among them; the false discovery rate is $\operatorname{E}(V/\max(R, 1))$. The procedure is to find the largest j with $p_{(j)} \le j\alpha/m$ and reject $H_{(1)}, \dots, H_{(j)}$. Benjamini and Hochberg proved that when the test statistics are mutually independent, this procedure keeps the false discovery rate at or below α. When all null hypotheses are true V = R, and the false discovery rate equals the family-wise error rate; otherwise it is smaller [@benjamini1995controlling].

Pairwise comparisons share systems and tasks, and their statistics are not independent. In the simulated data the family-wise error rate on systems that are all the same is 5.0%, in agreement with the nominal level. This is not a proof for the general case, and when the correlation is strong one has to consult the literature on dependent tests.

**The number of pairwise comparisons.** Comparing k systems two by two gives k(k − 1)/2 pairs. For 10 systems this is 45 pairs, and the individual level of Bonferroni falls to about 0.1%. When only the comparison of each new system with one baseline system matters, there are k − 1 pairs, and the correction is much lighter. The range of the comparisons has to be written down before the data are seen.

#### Sequential tests: the sequential probability ratio test and confidence sequences {#sec-comparison-adv-sequential}

**The sequential probability ratio test.** Wald's sequential probability ratio test (SPRT) [@wald1945sequential] tests a simple null hypothesis $f_0$ against a simple alternative $f_1$. At every new observation it updates the likelihood ratio $\Lambda_n = \prod_{i \le n} f_1(x_i)/f_0(x_i)$, which says how many times more likely the data are under the alternative than under the null hypothesis. It rejects the null hypothesis when $\Lambda_n \ge A$, accepts it when $\Lambda_n \le B$, and otherwise goes on. The usual approximations are $A \approx (1 - \beta)/\alpha$ and $B \approx \beta/(1 - \alpha)$.

Applied to the success-or-failure outcomes of two systems, only the pairs in which the two results differ carry information. Let q be the probability that B succeeds in such a pair; the null hypothesis is q = 1/2 and the alternative $q = q_1$. The SPRT requires an alternative to be specified in advance. Its average sample size is largest when the true difference lies between the null hypothesis and the alternative that was set.

Ramdas et al. point out that Wald's test is in essence the likelihood ratio of a simple null hypothesis against a simple alternative [@ramdas2023game]. Among the methods compared by Snyder et al., STEP is a sequential test designed for success-or-failure outcomes. The authors report that in simulations with such outcomes it is optimal, as expected [@snyder2026binary].

**Ville's inequality.** Let $M_0 = 1$ and let $M_n \ge 0$ be a nonnegative supermartingale with respect to the data, that is, $\operatorname{E}(M_{n+1} \mid x_1, \dots, x_n) \le M_n$: given the data so far, the next step is not expected to be larger. Then for any c > 0, $P(\exists n: M_n \ge c) \le 1/c$.

Proof: let τ be the first time $M_n$ reaches c. For any N, $\tau \wedge N$ is a bounded stopping time, and by the optional stopping theorem $\operatorname{E}(M_{\tau \wedge N}) \le M_0 = 1$. Since $M_{\tau \wedge N} \ge c \cdot \mathbf 1\{\tau \le N\}$, $P(\tau \le N) \le 1/c$, and letting N → ∞ gives the result.

Ramdas et al. call a nonnegative martingale that starts from 1 a test martingale, and explain that it is the capital of the gambler in a betting game [@ramdas2023game].

**The betting confidence sequence.** Transform the difference of a pair $d_i \in [-1, 1]$ into $x_i = (d_i + 1)/2 \in [0, 1]$, with mean μ. For a candidate value m, define

$$
\begin{aligned}
K_n^{+}(m) &= \textstyle\prod_{i \le n}\bigl(1 + \lambda_i^{+}(x_i - m)\bigr), \\
K_n^{-}(m) &= \textstyle\prod_{i \le n}\bigl(1 - \lambda_i^{-}(x_i - m)\bigr),
\end{aligned}
$$

where $\lambda_i^{\pm} \ge 0$ depends only on the first i − 1 observations, and $\lambda_i^{+} \le 1/m$ and $\lambda_i^{-} \le 1/(1 - m)$ guarantee that every factor is nonnegative. When μ = m, $\operatorname{E}(x_i - m \mid \text{past}) = 0$, and both processes are nonnegative martingales that start from 1. By Ville's inequality, the probability that either one ever reaches 2/α is at most α/2, and for the two together at most α. So

$$
C_n = \left\{ m : K_j^{\pm}(m) < 2/\alpha,\ j \le n \right\}
$$

is a 1 − α confidence sequence: the probability that $\mu \in C_n$ holds for all n simultaneously is at least 1 − α. "No difference" corresponds to m = 1/2. Stop when $C_n$ first excludes 1/2, and stopping at any moment does not change this guarantee. How the betting fractions are chosen affects only the power, not the validity.

`compare.py` takes the positive or the negative part of $\lambda = (\hat\mu - m)/(\hat\sigma^2 + (\hat\mu - m)^2)$, truncated at half of the largest bet allowed. Here $\hat\mu$ and $\hat\sigma^2$ are the mean and the variance of the observations so far (with one prior observation). This is close to the bets with approximately optimal growth rate of Waudby-Smith and Ramdas [@waudbysmith2024estimating]. Another class of constructions uses the method of mixtures, which integrates a family of exponential supermartingales over their parameter and gives boundaries in closed form [@howard2021time].

#### Group-sequential boundaries and the allocation of error rates {#sec-comparison-adv-groupseq}

Let at most N tasks be done, with looks after $n_\ell$ tasks are completed, and information fractions $t_\ell = n_\ell/N$, $\ell = 1, \dots, L$, $t_L = 1$. The statistic $Z_\ell$ of look ℓ is the mean difference over the first $n_\ell$ tasks divided by its standard error. The sum over the first $n_\ell$ tasks is a prefix of the sum over the N tasks. Under the normal approximation, therefore, $Z_\ell = W(t_\ell)/\sqrt{t_\ell}$, where W is a standard Brownian motion whose increments over separate segments are mutually independent. $(Z_1, \dots, Z_L)$ is therefore multivariate normal, with

$$
\operatorname{Corr}(Z_\ell, Z_{\ell'}) = \sqrt{t_\ell/t_{\ell'}}, \qquad \ell < \ell'.
$$

When the true difference is δ, the mean of $Z_\ell$ is $\theta\sqrt{t_\ell}$, with $\theta = \delta\sqrt N/\sigma_d$. The one-sided rule is to stop at the first $Z_\ell \ge b_\ell$ and announce that the new system is better, and the boundaries have to satisfy

$$
P_0\Bigl(\textstyle\bigcup_{\ell \le L}\{Z_\ell \ge b_\ell\}\Bigr) = \alpha.
$$

One equation does not determine L boundaries, so a shape for them has to be chosen as well. The O'Brien-Fleming type takes $b_\ell = c/\sqrt{t_\ell}$, very strict early on and closer and closer later to the threshold of a single look [@obrien1979multiple]. The Pocock type takes $b_\ell = c$, the same at every look [@pocock1977group].

Take L = 3, equal spacing, and α = 2.5%. Do a bisection on c, estimating the probability on the left by simulation at each step (here with 1 million to 20 million draws each). This gives c = 2.004 for the O'Brien-Fleming type, that is, 3.471, 2.454, and 2.004, and c = 2.289 for the Pocock type.

Once the boundaries are set, how the 2.5% is divided over the looks is set too. The error rate newly spent at a look is the probability of not having stopped before and crossing the boundary this time:

- the O'Brien-Fleming type spends about 0.026%, 0.69%, and 1.78% at the three looks in order;
- the Pocock type spends about 1.10%, 0.80%, and 0.60%.

The one-sided levels of the three O'Brien-Fleming looks, each on its own, are 0.03%, 0.71%, and 2.25%. The three add up to more than 2.5%, because later looks are correlated with earlier ones and the same wrong call is counted more than once.

The O'Brien-Fleming type leaves almost all of the error rate to the end, and its last threshold, 2.004, is close to 1.96, so it loses almost no power. At θ = 1.960 + 0.842, where the power of a single look is 80%, its power is about 79.3%. The probabilities of stopping at the three looks are about 3%, 40%, and 36%, and about 84% of the tasks are used on average. The Pocock type has a larger chance of stopping early, but at the last look it has to cross 2.289, and it loses more power.

One can also write down in advance only a curve of how the cumulative error rate spent grows with t, and compute the boundary from the actual t at each look. The times of the looks then need not be fixed in advance [@lan1983discrete]. All of this is a normal approximation. For one system, [@sec-one-system] computed exactly by the number of successes. There, boundaries of the same shape at a one-sided 5% give a probability of a wrong call of at most 4.86% for the thresholds and limits on trials offered in @fig-c15-sequential.

A group-sequential design is cheaper than a confidence sequence at the looks fixed in advance. But it does not allow a look to be added or the evaluation to be extended on the spot. A confidence sequence does, and the price is that its interval is wider at every moment.

#### Non-inferiority {#sec-comparison-adv-noninferiority}

The null hypothesis of a non-inferiority test is $H_0: \Delta \le -m$ and the alternative is $\Delta > -m$. The lower end $L$ of a two-sided $1 - 2\alpha'$ interval satisfies $P_{\Delta}(L > \Delta) = \alpha'$, so the rule "reject $H_0$ when L > −m" has the error rate α′ at $\Delta = -m$. A two-sided 95% interval corresponds to α′ = 2.5%, which is how the FDA guidance puts it [@fda2016noninferiority]. An equivalence test has to show both sides, that is, $-m < L$ and $U < m$, which amounts to two one-sided tests; D in @fig-c17-verdicts is an example.

Both rules can be read from the same interval at the same time: a lower end above 0 is superiority, and above −m is non-inferiority. Testing non-inferiority first and superiority after it has passed needs no correction, because the rejection region of superiority is contained in that of non-inferiority. The other way round, when non-inferiority is used after superiority turned out not to be significant, the margin has to be the one set in advance. It may not be chosen after the interval has been seen.

The problem of the anchor version can be written as a formula. Let the true difference of version j relative to version j − 1 be $\Delta_j$. The gate of each version only controls the probability of letting through a version with $\Delta_j \le -m$, and does not limit $\sum_j \Delta_j$. After J versions, the true difference relative to the original version can be close to $-Jm$, while the error rate of every single gate is only 2.5%. Comparing with a fixed anchor version means replacing the object of the test, $\Delta_j$, by $\sum_{i \le j}\Delta_i$.
:::

## Design exercises {#sec-comparison-exercises .unnumbered}

::: {.exercise #exr-c17-1 title="Compare two versions of the agent in your project"}
Compare two versions of the agent in the project you chose, report the difference and the interval, and compute how many tasks it takes to detect 5 percentage points.

1. Write down the decision rule before the data are seen: superiority or non-inferiority, and for non-inferiority what the margin is and who sets it. State what is being compared: the one item in which the two versions differ (the model, the prompt, a component of the harness, or the budget), with the rest of the configuration the same.
2. Take 30 tasks from the task set of @exr-c06-1, and do 3 trials per task with each of the two versions, using the same environment snapshot for the two versions on the same task. In an environment with random seeds, use the same seed for trial k of the two versions. Arrange the results in the format of the companion data as `trials.csv`, `tasks.csv`, and `systems.csv` (see `data/README.md`), and put them in a directory named after the project, for example `mine/travel`.
3. Run `python3 code/stats/compare.py mine/<project> --a <old version> --b <new version> --margin <margin> --lang en`. A margin on a success rate is written as a fraction: 3 percentage points is `0.03`. Record the paired difference, the 95% interval, the unpaired interval, the per-task correlation r, and the conclusion read against the margin (use one of the five statements in @fig-c17-verdicts).
4. Read two things from the split of the variance and the power table printed by the script. The first is how many tasks it takes to detect 5 percentage points with 1, 3, and 5 trials per task, and how many trials and tokens in total. The second is the minimum detectable difference at 80% power with 30 tasks and 3 trials. Judging by the companion simulated data, at this scale the minimum detectable difference at 80% power is about 16.5 to 19 percentage points. The half-width of the interval is about 12 to 14 points, much wider than the usual margins. So unless the true difference is very large, the result will most likely fall into C or E of @fig-c17-verdicts. One can then say neither that the new version is better nor that the difference can be ignored.
5. Write a paragraph for the decision-maker: what the conclusion is, and which kind it belongs to when read against the margin. Add how many tasks and how many tokens the next round needs to get a usable conclusion.

Scale and estimate: 30 tasks × 3 trials × 2 versions, 180 trials in all. For the coding and travel projects, at the 100,000 to 1 million tokens per trial of [@sec-projects], this is about 18 million to 180 million tokens. At a few minutes to several dozen minutes per trial, it takes about 9 to 90 hours run in sequence. For the learned policy of the robot project, a trial takes a few minutes in simulation, about 9 to 18 hours, and a GPU is needed in addition. For the long-running business and open-ended research projects one trial takes more than 1 million tokens, so use the data instead. For the details of each project see [@sec-app-exercises-c17-1] in [@sec-app-exercises].

Data variant: run `python3 code/stats/compare.py data/<project> --margin <margin> --lang en`, and change `--a` and `--b` to compare two other systems. Write the margin on a success rate as a fraction, for example `--margin 0.03`; for the long-running business and open-ended research projects, write it in the unit of the result, for example `--margin 500`. For the robot project add `--sequential --reps 1000` and look at the distribution of the number of tasks at which the confidence sequence stops. One step of the script is one task on which the two policies each do 5 trials, and not the pair of single trials of @fig-c17-sequential, so the numbers of tasks it gives cannot be compared directly with the numbers of pairs in the figure. This step is done only for the robot project, because what stopping early saves is trials that can only be done one after another: on a real robot each trial has to wait its turn and someone has to reset the scene. In projects that call a model through an API, the trials can be sent out at the same time and finished in one batch, and the moment of stopping no longer matters. 0 trials, 0 tokens, about 1 hour (simulated data).
:::

::: {.exercise #exr-c17-2 title="Back to Chapter 9: does the difference between harnesses exceed the noise?"}
@exr-c09-1 recorded the success rates of two harnesses at 4 levels of the budget; at that time it only recorded and drew no conclusion. Now draw the conclusion.

1. Write down what is being compared: the same model paired with two harnesses. The conclusion is about the difference between the two harnesses under this model, and not about the model.
2. The 4 levels of the budget are 4 comparisons. Decide in advance which correction to use. To tell others that this harness is better, control the family-wise error rate with Bonferroni or Holm. If the aim is only to select the levels of the budget worth checking again at a larger scale, use BH.
3. Run `python3 code/stats/budget.py mine/<project> --a <harness A> --b <harness B> --budgets <4 levels> --lang en`, and read the 95% interval of the paired difference, the two-sided p-value, and the Holm-corrected p-value at each level of the budget. Then run it once more with `--level 0.9875` to get the Bonferroni intervals (level 1 − 0.05/4), four intervals that hold simultaneously. Compare the three sets of conclusions.
4. Judge at which levels of the budget the difference exceeds the noise, and whether the direction is consistent. When the direction is opposite under different budgets, the conclusion has to state the budget.
5. Estimate by the power formula of this chapter how many tasks it takes to detect a difference of 10 percentage points at every level. The standard deviation of the per-task difference can be worked back from the half-width h of the 95% interval; with 20 tasks, $s_d \approx h\sqrt{20}/2.09$ (2.09 is the 97.5% quantile of the t distribution with 19 degrees of freedom).

Scale and estimate: 0 new trials, 0 tokens, about 1 hour.

Data variant: run `python3 code/stats/budget.py data/coding --a M1-H1 --b M1-H2 --tasks 20 --trials 3 --budgets 1e5,3e5,1e6,3e6 --lang en`. With seed 0, the 95% intervals at the two levels of 1 million and 3 million tokens exclude 0. After the Holm correction only the level of 3 million is left (corrected p = 0.005), and with `--level 0.9875` its interval is +6.8 to +44.8. With `--seed 1` and `2`, two levels are significant without correction, and after the Holm correction none is left (corrected p between 0.057 and 0.063); with `--seed 3` no level is significant even without correction. Then remove `--tasks` and `--trials` to use all 60 tasks with 5 trials each, and see how the conclusion changes.

The long-running business and open-ended research projects ran only one harness in @exr-c09-1, and in the data too each model is paired with only one. Use `M2-H1` and the improved version `M2-H1+` of the same model in place of the two harnesses. Their trials use many more tokens, so change the budgets too: `--budgets 2e7,3e7,5e7,1e8` for the long-running business and `--budgets 1e6,3e6,1e7,3e7` for open-ended research. 0 trials, 0 tokens, about 1 hour (simulated data).
:::

## Further reading {#sec-comparison-reading .unnumbered}

- Miller, "Adding Error Bars to Evals" [@miller2024adding]: An introduction to statistics written for the evaluation of language models. It has formulas for paired differences, cluster-robust standard errors, repeated sampling per question, and power analysis. The sample size formula of this chapter is the same as its equation (9).
- Gelman and Carlin, "Beyond Power Calculations" [@gelman2014beyond]: Why significant results are too large, or even have the opposite sign, when power is low, and how to compute the Type S error and the exaggeration ratio before an evaluation from a reasonable effect size.
- Benjamini and Hochberg, "Controlling the False Discovery Rate" [@benjamini1995controlling]: The original paper on the false discovery rate, and a short one. It gives several kinds of situations suited to controlling the false discovery rate, for example several endpoints combined into one overall decision, or screening among many candidates. They can be carried over directly to the choice of a correction.
- Ramdas, Grünwald, Vovk, and Shafer, "Game-Theoretic Statistics and Safe Anytime-Valid Inference" [@ramdas2023game]: A survey of where test martingales, Ville's inequality, and confidence sequences come from and how they are connected, which explains anytime-valid inference in the language of betting.
- Snyder et al., "Beyond Binary Success" [@snyder2026binary]: Sequential methods for comparing robot policies; Table II gives the number of trials each method used in simulation and on real robots, and the appendix discusses the correlation brought by paired evaluation.
- Hardy et al., "Agent Evaluation Reliability" [@hardy2026agent]: The source of the case in this chapter; its recommendations on the object of measurement can be used directly as a checklist before comparing models.
