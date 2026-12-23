---
status: done
synopsis: "Models improve fast, while the tasks that test them keep getting more expensive and people who can set a baseline are harder to find. This chapter uses public data to see how soon after its release a benchmark meets a high score, explains why task cost, human times, and evaluation budgets fall behind, and weighs six remedies and what would count as progress."
---

# Measurement Falls Behind Capability {#sec-measurement-gap}

Facts in this chapter were checked on December 16, 2026.

On November 20, 2026, METR published a capability evaluation report. METR is a research institution that evaluates what frontier models can do on their own. The title of the report is "AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure". The sidebar of [@sec-decisions] covered its risk conclusion, and how the TH1.1 task set stopped being hard enough within a year. This chapter is about the second half of the title.

What makes it harder? METR measures how long a task is by the time a person needs to complete it. The most reliable way to know is to have people do the task, which gives a human baseline. But in many domains, the report says, it is already both hard and expensive to find people who do better than the models to serve as baselines [@metr2026ai]. METR built new, longer tasks. Of its estimates of how long people take to complete a task, only 9% use a human baseline directly. The rest rely on public records, expert opinion, and extrapolation.

Earlier chapters have already met this problem from different directions:

- **The ruler is hard to build.** A time horizon uses human time as its scale and says how long a task a model can complete. The longer the tasks, the harder this ruler is to build ([@sec-long-horizon]). In the figure of [@sec-decisions], the upper ends of the intervals of the strongest few models already lie beyond the longest task.
- **Benchmarks go out of date fast.** SWE-bench Verified took about a year and a half from its release until OpenAI stopped reporting it ([@sec-coding-family]).
- **The items stop telling systems apart.** Once the leading systems have done every item that can be done, a benchmark no longer distinguishes them. This is called saturation ([@sec-items-saturation]).
- **The score moves with the budget.** The more budget is given, the higher the success rate one sees ([@sec-system-config-curves]).

This chapter puts these observations together and asks: when the capability of the systems under test grows faster than evaluation methods are renewed, how can we still know how strong a system is?

## Where things stand {#sec-measurement-gap-now}

How long a benchmark remains usable can be counted roughly from public records. Epoch AI maintains a benchmark database with the results of models on dozens of benchmarks, which anyone can download under the CC BY 4.0 license [@epoch2026benchmarks]. This book took 41 benchmarks from it, by the rules listed in step 1 of @exr-c40-1. Their results lie between 0 and 1 (most are proportions of success), and their records begin within the first year after the benchmark's release.

For each benchmark, first set a threshold, for example 80%, and find the first model in the record of results that reaches it. The release date of this model minus the release date of the benchmark is the "time to reach the threshold". @fig-c40-saturation draws the result.

```{figure}
//| figure: c40-saturation
//| label: fig-c40-saturation
//| fig-cap: "The time from the release of 41 public benchmarks until the first model reached the threshold. The horizontal axis is the benchmark's release date, and the vertical axis is the number of months. A solid dot is a benchmark that a model has reached; a hollow circle is one not yet reached, drawn at the position of its last result, with an arrow that means 'at least this long'; a cross is a benchmark that a model had reached before its release (that model was tested afterwards), for which no time is counted. The dashed line is the longest time observable up to the day the data were read, and no point can lie in the shaded area. You can switch the threshold, and click a benchmark to read its record. The data come from Epoch AI's benchmark database (CC BY 4.0, downloaded December 16, 2026); for the selection rules see step 1 of @exr-c40-1. SWE-bench Verified uses the results of Epoch's own tests."
```

With 80% as the threshold, models have reached it on 19 of the 41 benchmarks and have not reached it yet on 14. On the other 8, a model had reached it before the benchmark was released.

The 14 not yet reached cannot simply be dropped, and their times cannot be treated as if they had been reached. Take OSWorld: its last result came 22 months after its release and is still below 80% [@epoch2026benchmarks]. All that is known about its time is "at least 22 months". Statistics calls this censoring: observation stopped before the event had happened. The same occurs in medical studies that follow patients: on the day the study ends, some of them are still alive.

There is a ready-made way to handle such data, the Kaplan–Meier estimator. It counts a censored benchmark as "survived at least until this point" and then estimates the distribution of the time to reach the threshold. How the 8 benchmarks reached before release are counted changes the result, so both ways are given:

- **Leave these 8 out and estimate from the other 33.** The median time is 15.2 months, that is, an estimated half of the benchmarks are reached before then (95% interval 10.7 to 16.5 months). The proportion that reaches 80% within 12 months of release is 39% (19% to 59%).
- **Count them as reached at 0 months.** The median time is 11.3 months (4.3 to 16.0 months), and the proportion within 12 months is 51% (34% to 68%).

The intervals come from the bootstrap: draw again and again from these benchmarks, with replacement, and see how much the result moves. With the threshold at 70%, the median times under the two ways of counting are 10.8 and 9.3 months; at 90%, both are 16.7 months.

In @tbl-c40-examples, each row is an often-cited benchmark of the figure, with numbers from the same records.

::: {.table #tbl-c40-examples title="The time from the release of six benchmarks until the first model reached 80% (Epoch AI's benchmark database, downloaded December 16, 2026). The basis column gives the first model to reach it and its result, or, where no model has reached it yet, the highest result up to the last one recorded; 'at least' marks the censored time up to the last result"}
| Benchmark (release) | Time to 80% | Basis |
|---|---|---|
| GSM8K (October 2021) | 16.5 months | GPT-4, 92.0% |
| GPQA Diamond (November 2023) | 16.1 months | Gemini 2.5 Pro, 83.8% |
| SWE-bench Verified (August 2024) | 20.1 months | Claude Opus 4.7, 83.5% |
| OSWorld (April 2024) | at least 22.2 months | highest 72.1% as of February 2026 |
| Humanity's Last Exam (January 2025) | at least 20.4 months | highest 54.8% as of October 2026 |
| Remote Labor Index (October 2025) | at least 12.4 months | highest 41.3% as of November 2026 |
:::

The 8 benchmarks on which a model reached 80% before release were all released in 2025 or later, and two of them are revised versions of FrontierMath. When they were published, some of the models already public could score 80% or more on them. By this threshold, they were unable from the first day to distinguish the strongest few models.

Is saturation speeding up? Comparing the average times of old and new benchmarks directly would mislead, and the dashed line in the figure shows why. For the benchmarks released in 2026, at most about a year had passed on the day the data were read, so their points can only lie below the dashed line. Suppose only the benchmarks already reached were counted and averaged. New benchmarks would then seem to saturate especially fast, because the slow ones have not had time to appear. The Kaplan–Meier estimator also counts those not yet reached, so a comparison becomes possible.

This book divided the benchmarks by release year into a 2021–2024 group and a 2025–2026 group. It computed the proportion that reaches 80% within 12 months, again in two ways:

- **Leaving out the benchmarks reached before release.** It is 18% for the 11 benchmarks of the 2021–2024 group and 54% for the 22 of the 2025–2026 group, a difference of 36 percentage points (bootstrap over benchmarks, 95% interval −1 to 70). The interval contains 0, so these 33 benchmarks cannot establish a difference between the two groups.
- **Counting them at 0 months.** All 8 are in the 2025–2026 group, which rises to 66%. The difference is 48 points (14 to 78), and the interval does not contain 0.

So the numbers point to new benchmarks saturating faster only when the benchmarks reached before release are counted. Even then, this cannot be read directly as a speeding-up of the growth of model capability. There are at least three other reasons:

1. **The records differ in density.** The more models have been tested, the earlier the first one to cross the threshold is found. In these records, take the number of results per benchmark within 6 months of release (including older models tested afterwards). Its median is 14 in the 2021–2024 group and 27 in the 22 benchmarks of the 2025–2026 group that enter the comparison.
2. **The people who write the items differ.** A benchmark reached before its release tells how close a new benchmark was to the frontier when it was published. This depends on the people who wrote the items, not only on the models.
3. **There are few early benchmarks.** The 2021–2024 group has only 11, and they are what is left after removing benchmarks of the early years whose records are incomplete.

The limits of the records themselves also have to be kept in mind when reading this figure:

1. **Dates.** The figure uses the release date of the model. The result may have been measured only months later, and the settings differ.
2. **Coverage.** Epoch itself chooses which benchmarks to include. Benchmarks of the early years, such as MMLU and HellaSwag, have fewer than 3 results in their first year in these records, and the record of LAMBADA begins only five years after its release. These records include only general-purpose large language models. The "time to reach 80%" of these benchmarks therefore tells when the collection began, which is why they are not in the figure.
3. **Who measures.** In Epoch's own tests, SWE-bench Verified reached 80% only with Claude Opus 4.7, released in April 2026 (@tbl-c40-examples). In the sidebar of [@sec-validity], however, the best result that OpenAI cited in February 2026 was already above 80% [@openai2026swe]. Results also change with the harness, the program around a model that turns it into an agent. Who submits the results on a leaderboard, and with which harness, was discussed in [@sec-reporting-leaderboards].

Most of the 14 benchmarks not yet saturated at the 80% threshold ask an agent to operate a computer, complete long-horizon tasks, or do practical work, for example OSWorld and Remote Labor Index. The highest result on Remote Labor Index is still less than half. But it was released only a year ago, and its censored point in the figure says only that 12 months were not enough. Benchmarks built to be hard do not last long either; [@sec-tasks-difficulty] cited the example of SWE-Bench Pro.

METR's report describes the present state more directly. It extended the time horizon task set to a human time of 200 hours. [@sec-reporting-scope] cited its estimate of how long the time horizon of models takes to double. By a simple extrapolation at that rate, models will reach the longest threshold in this set of tasks in July 2027 [@metr2026ai].

## Why existing methods are not enough {#sec-measurement-gap-why}

In the face of growing capability, the methods of the earlier chapters fall behind in three places. New tasks get more and more expensive. The scale made of human time loses its reference. And the evaluation budget cannot catch up with the budget that models are able to use.

**New tasks get more and more expensive.** METR estimated a lifecycle cost for each task: the cost of developing the task environment and then running and grading it 100 times. [@sec-long-horizon-cost] explained that the longer a task takes people, the higher its lifecycle cost, and that the two are highly correlated. The chart data that METR has made public also give the slope of this relation: with logarithms taken of both, the fitted slope over 307 tasks is 0.45 [@metr2026ai]. In other words, when the human time doubles, the cost is multiplied by about $2^{0.45} \approx 1.37$. The slope is below 1, so among the existing tasks, cost rises more slowly than task length.

But the task length that the frontier requires is itself growing exponentially. What follows is this book's calculation, which METR did not make. Suppose the time horizon doubles every 3.61 months, following METR's trend. Then the human time of a frontier task one year from now is $2^{12/3.61} \approx 10$ times what it is now. By the slope above, the lifecycle cost of a single frontier task is about $2^{0.45 \times 12/3.61} \approx 2.8$ times what it is now; with the two ends of the interval of the doubling time, it is 2.1 to 6.1 times.

This is only the cost of a single task, and the number of tasks has not become smaller. The fit also covers only tasks that METR has actually built; extrapolated to longer tasks, the slope may change.

Consider what these multipliers mean for one team. Imagine that it maintains a private held-out set of 60 tasks, tasks that are never published and are kept for testing, all at the frontier length (the team and the number of tasks are set for illustration). The tasks that METR built for the current frontier are called TH2. By the chart data it published (the 34 of them that have points on the scale), their median human time is about 122 hours and their median lifecycle cost is 27,540 dollars (medians computed by this book) [@metr2026ai]. This gives an estimate of the total for 60 tasks:

- **Now:** about 1.65 million dollars. This already includes the human work and compute of running and grading each task 100 times, at the models and prices of METR's estimate. With the 8 to 32 hour band in the table of [@sec-long-horizon-cost], which is below the current frontier, it is only about 410,000 dollars.
- **One year from now:** the frontier length is about 10 times what it is now, and at 2.8 times the cost the total is about 4.6 million dollars. With the two ends of the interval of the doubling time, it is between 3.5 million and 10 million dollars.
- **Two years from now:** multiplied once more, about 13 million dollars, or between 7.5 million and 60 million dollars with the two ends of the interval.

The last two are already far beyond the tasks that METR has actually built and show only the order of magnitude. They do not yet include the rotation described in [@sec-tasks-contamination]. Tasks have to be rebuilt after they have been made public or covered by training, so the same money has to be spent again every so often.

The ways of saving money are limited too. [@sec-long-horizon-cost] explained that, at the same human time, cheap tasks tend to be easier for models. METR converts this difference into time horizon: the difficulty added by a doubling of the cost is, in its words, "very roughly equivalent to halving the time horizon of the agent" [@metr2026ai]. If the frontier length is filled up with cheap tasks, what gets measured is therefore the easy part of the capability. The cost is saved, but the measurement gap is not narrowed.

METR also states two limits. First, the rates of progress it sees on the high-cost and the low-cost parts of its tasks are similar, and performance on the most expensive tasks is improving over time as well. Second, its tasks cover a limited range of relative cost; at still higher cost, the doubling time may be longer, or it may be shorter [@metr2026ai]. In other words, cheap tasks make the measured level too high, and so far they have not made the measured trend too fast.

**The human scale loses its reference.** A time horizon places tasks on the ruler of "how long it takes a person", on the premise that some person can do them. Once models surpass every expert who can be found, human time can only be estimated by researchers; the sidebar of [@sec-decisions] gave the shares of estimates and of human baselines in METR's new tasks. Estimates have errors, and METR's interval leaves this error out: it bootstraps only over task families (groups of similar tasks) and trials. The more the scale relies on estimates, the more likely the interval is to look narrower than it really is. The sidebar of [@sec-long-horizon] described how METR turned to ranks in public contests as a reference. That too is useful only while models have not yet surpassed the strongest contestants.

Leaving human baselines has another consequence. For some tasks, METR writes, "we no longer know for sure whether the highest possible scores are achievable". When models approach an unknown upper limit, it looks as if progress were slowing down. METR holds that so far this has little effect on its tasks, but that the effect may grow [@metr2026ai]. A score that has not reached the top then does not tell "the model is still far off" from "the task itself can only be done this well". [@sec-safety-capability] said that an unsolved task gives only a lower bound on capability. Once the scale has lost its reference, it is not even clear how far this lower bound is from the real capability.

**The evaluation budget cannot catch up.** In the sidebar of [@sec-system-config], the UK AI Security Institute tested newer models on cybersecurity tasks and found that they still improve when the budget is already very high. Whether the conclusion holds in other domains needs more testing. The institute concludes that the community may need methods for estimating the performance of long runs from shorter, cheaper ones. Otherwise the gap between measured and actual capability is likely to widen. And a reliable estimate of performance needs many tasks and many repetitions [@ai2026evidence].

Three things add up here. Tasks get longer. The number of trials each task needs does not fall. And the budget given to each trial has to be large enough to show whether performance levels off. The lifecycle cost is estimated for a fixed way of running and does not include the budget added in order to find the upper limit.

These three together also produce a statistical problem. An item distinguishes systems only when some of them succeed at it and others do not ([@sec-items-saturation]). Once the leading systems have done most of the items, only a few are left that can distinguish them, and the intervals of their ranks widen accordingly. New tasks are expensive, so the gap cannot be filled.

Item response theory, the method that psychometrics uses to analyze test items, puts a number on this. Let $p$ be the probability that the system under test succeeds at an item. In a logistic model with a discrimination of 1, the information that the item gives about ability equals $p(1-p)$ (derived in [@sec-items-adv-information]). An item with an even chance gives the most, 0.25 at $p = 0.5$. An item that almost always succeeds gives little, about 0.02 at $p = 0.98$; the first is about 13 times the second.

So there are two ways to estimate ability near the strongest system as accurately as at a middling level. One is to prepare more than ten times as many of these items. The other is to bring in new items on which the system has only an even chance, and these are precisely the long-horizon tasks that are expensive and hard to build. When METR says that item response theory lags behind, this is what it means: the items are too easy for the strongest models, so there is little information.

A team that maintains its own task set meets this in another form. Suppose two systems are compared in a paired way: both do the same tasks, and each task has only the two results of success and failure. The tasks that both succeed at or both fail contribute nothing to the difference. Only the tasks on which their results differ count.

The numbers below are set for illustration and computed with the formula of [@sec-comparison-power] (two-sided 5%, 80% power). A power of 80% means that, if the difference is real, about eight in ten evaluations would detect it. If one system wins 70% of the tasks with different results, nearly 50 such tasks are needed to see this difference. The total number of tasks then depends on how large a share such tasks have:

- When both systems are around 60%, and tasks with different results make up 30%, about 160 tasks are enough.
- When both systems have reached about 95%, and tasks with different results make up only 5%, about 970 are needed.

The task set has not changed, but after stronger candidate models come in, the differences it can detect have quietly become coarser. One practical measure is to count, after each evaluation run, how many tasks are left on which the two leading systems have different results. When the count falls to a number set in advance, start adding new tasks.

## Directions being tried {#sec-measurement-gap-directions}

Each of the six directions below fills in a part. Each has its premises and its cost, and no single one solves the problem alone.

**Capability indices across benchmarks.** A single benchmark saturates. Linking many benchmarks into one ruler makes it possible to compare two generations of models that are far apart. Epoch AI's Epoch Capabilities Index (ECI) does this. It uses a model similar to item response theory, takes the average score on each benchmark as input, and links more than 50 benchmarks to one scale. In Epoch's words, this allows comparisons between models "even over timespans long enough for single benchmarks to reach saturation". The scale is fixed by two anchors, with Claude 3.5 Sonnet set at 130 and GPT-5 at 150. Epoch also states that the absolute values have no meaning in themselves [@epoch2026eci]. Since November 4, 2026, it has used a Bayesian model and gives credible intervals.

The method comes from a paper by Ho et al., who fitted model capabilities and benchmark difficulties from 1,324 results of 179 models on 38 benchmarks. They also listed the limitations: how the unit is to be interpreted; that the biases of the benchmarks themselves are inherited, such as a leaning toward mathematics and item errors that hold down the full score; and that one number is not enough to describe a model [@ho2025rosetta].

METR used the same idea for an index of its own (the METR Capability Index, MCI), with the single task and not the whole benchmark as the unit. The data are 113 task families, 333 tasks, and 38,180 graded trials. They are fitted with a two-parameter logistic model, where the two parameters of a task are its difficulty and its discrimination. The anchors are GPT-4o and Claude Opus 4.6, and one unit equals the 633 days between the releases of these two models [@metr2026ai].

Indices of this kind need no human baselines, which is a strength and also a limitation. METR states in the appendix that the capability axis reflects the pattern of strengths and weaknesses among models, not among people. It also thinks that item response theory "will likely be a lagging indicator of acceleration": when capability suddenly accelerates, an index shows it only after some time. Once the strongest models reliably do the tasks that distinguish weaker models, there is little information left for comparison. Without regularization, that is, without an extra constraint on the estimates, the intervals of the ability estimates become very wide. Acceleration is then hard to tell from statistical uncertainty [@metr2026ai].

An index solves the problem of single benchmarks saturating, but when all benchmarks saturate at once, it fails along with them. It is also a composite index, and [@sec-metrics-composite] explained what a composite index hides: two models with the same index can have entirely different strengths. Three things should be looked at when reading an index of this kind: which two models are the anchors, how many tasks are left near the strongest models that can distinguish them, and how wide their intervals are. The "633 days" of the MCI are the distance between the two anchors and serve to fix the unit of the scale. They are not a prediction of future capability.

**Pooling benchmarks.** With the total number of tasks unchanged, a model ranking becomes more reliable when the tasks are spread over several benchmarks. Hardy et al. analyzed 9 agent benchmarks on the HAL leaderboard with generalizability theory, which splits the error of a score among its sources. [@sec-validity-object] and [@sec-comparison] presented their conclusions about the object of measurement. Another of their results is used here: spreading the same number of tasks over 9 benchmarks raises the expected reliability of the model ranking from about 0.44 to 0.75 [@hardy2026agent]. The highest possible reliability is 1, and the higher it is, the less the ranking changes when it is measured again on other tasks.

The reason lies in the structure of the error. For a model ranking, one term of the error is the interaction "model × benchmark": a model happens to be good at the kind of tasks of a certain benchmark. If an exam asks only geometry, students who are good at geometry rank too high, and a few more geometry questions do not correct this. This term shrinks only with the number of benchmarks, and no number of tasks within one benchmark reduces it. The plateau in @fig-c04-tasks forms in this way, though what varies there is the harness. @fig-c40-pool recomputes this curve with the variance components of the paper's Table 8, that is, with how much each source fluctuates, and draws the error split into its parts.

```{figure}
//| figure: c40-pool
//| label: fig-c40-pool
//| fig-cap: "With the total number of tasks unchanged, how the reliability of the model ranking changes when all tasks are put in 1 benchmark and when they are spread evenly over several (upper plot), and which terms make up the error variance (lower plot). The curves are computed with Equation 9 of the paper by Hardy et al. and the variance components of its Table 8, with only 1 agent harness, as in the paper's decision study. The bands are this book's approximate 68% intervals, obtained by drawing the standard deviations of Table 8 independently 2,000 times according to their posterior means and posterior standard deviations; this ignores the correlation between the parameters, and the result differs from the intervals in the paper's Figure 3a by about 0.03. The dashed line in the lower plot is the variance between models; when a bar of error terms is as long as this line, the reliability is 0.5. You can change the number of benchmarks and the total number of tasks."
```

First the reliability in the upper plot. At 450 tasks, the recomputed medians are 0.45 and 0.75, which differ by about 0.01 from the paper's values of about 0.44 and 0.75. At 100 tasks, the two arrangements give 0.44 and 0.72.

The bars below show the mechanism, with the posterior means of the standard deviations in Table 8. When all 450 tasks are in 1 benchmark, the error variance is 0.71. The two terms "model × benchmark" and "model × benchmark × harness" together come to about 0.57, not much smaller than the variance between models, 0.61. Raising the tasks from 100 to 450 lowers the error only from 0.74 to 0.71. Spread over 9 benchmarks, each of these two terms shrinks to one ninth and the error falls to 0.20. What remains is mainly "model × harness", which shrinks only with more harnesses.

The paper also counted the money [@hardy2026agent]:

- Running all 9 benchmarks on HAL in full costs 47,000 dollars or more.
- A design that allocates the tasks evenly reaches a comparable reliability for about 19,000 dollars.
- A design with about 14 tasks per benchmark and an expected reliability of about 0.71 costs only 8,144 dollars, 83% less.

They also tested the ranking given by the pooled model on 4 external benchmarks that did not take part in the fit. How well two rankings agree is measured by Kendall's τ, where 1 is complete agreement and 0 is no relation. Between the model effects estimated by the pooled model and the rankings on the external benchmarks, τ is 0.789 on average; simply averaging the scores of the 9 benchmarks gives only 0.463. But each external benchmark has only 6 to 20 models, and three of the four intervals are wide. On BFCL, for example, with 7 models, τ is 0.71 with an interval of 0.15 to 0.93. The authors describe these results as pieces of predictive evidence that corroborate one another, not as proof that a single agent ability exists.

The conclusion also has premises. The benchmarks provide roughly equal amounts of information. Models and benchmarks are sufficiently crossed, that is, roughly the same models are measured on each benchmark. And adding a benchmark has no extra setup cost.

For a team that has to compare several candidate models, this gives direct advice. At an unchanged task budget, do not add tasks to one benchmark; it is better to move a part of them to several other benchmarks, with a dozen or so tasks each. These benchmarks should take their tasks from different sources but measure the same construct, the ability that the score is meant to represent. Putting unrelated benchmarks together yields an average whose meaning nobody can state.

Pooling benchmarks relieves noise, not saturation. Once the strongest models have saturated all the benchmarks, there is no measurable difference left between models, however small the "model × benchmark" term is. At that point it meets the same problem as a capability index.

**Capability profiles.** A profile gives up a single total score and describes, dimension by dimension, what a system can and cannot do. The beginning of [@sec-decisions] cited METR's judgment that there are two ways to draw a conclusion about risk [@metr2026ai]. One is to look concretely at the agent's capability profile (which capabilities it is strong in and which it is weak in) together with one particular threat model, which says how a capability leads to harm. The other is to find some other general lack of capability that is enough to limit the risk.

Zhou et al. gave one way of making a profile [@zhou2025general]. With 18 rubrics, they mark what each item demands on 18 dimensions at levels from 0 to 5+. The highest level is an open "5 and above", so the scale itself does not saturate. They annotated the 16,108 items of 63 tasks and then used the demand levels to predict whether each of 15 models succeeds on a single item. The quality of the prediction is measured by the AUC, where 0.5 is equivalent to random guessing and 1 is complete separation (area under the ROC curve, see [@sec-eval-awareness]). The average AUC, weighted by accuracy, was about 0.84. The items still come from existing benchmarks. The demand levels were annotated by a language model (GPT-4o) and then compared with the consensus of five human annotators, reached by the Delphi method: several rounds of anonymous rating that gradually bring agreement.

For a team, the way to use a profile is first to write down which capabilities the decision it cares about requires, for example those listed by the threat models of [@sec-safety-capability]. It then looks, one capability at a time, for items that can distinguish systems. When the items on one capability are saturated, harder items are added on that one only, and the whole evaluation does not have to be rebuilt. How a profile extrapolates to tasks in deployment is the question of [@sec-extrapolation].

**Tasks that are hard to verify automatically.** Tasks that tests can decide are the cheapest and also the easiest for training to cover. METR worries that its containerized evaluations, which are easy to run, overestimate real capability because training contains similar environments. One of its responses is to use more tasks graded by people and more qualitative evidence [@metr2026ai]. Its TH2 task set has 12 task families. Of these, 8 can be verified automatically. The other 4 are hard to verify and need judgment; some of their tasks are graded by people and some by a judge model, that is, a model acting as a grader [@metr2026ai].

The price lies in the grading itself. Grading by people is slow and expensive, and with a judge model instead, one meets the problem of a judge model that is weaker than the system under test. On one task, METR found that a judge model overestimates the quality of the output when that output comes from a model that is as strong or stronger; [@sec-model-grading-bias] covered this kind of bias. How to grade when there is no reference answer is the subject of [@sec-no-ground-truth].

**Generated tasks.** Generating tasks automatically can push the cost of a single task very low. SWE-smith generated 50,000 task instances automatically from 128 Python repositories, each of which makes existing tests of the repository fail. The total was 1,360 dollars and about 20 hours of human work by one of the authors [@yang2025swesmith].

The key to the saving is the environment. SWE-bench first finds tasks and then sets up an environment for each: its 2,294 tasks each have a Docker image of at least several GB. SWE-smith goes the other way. It first sets up one runtime environment per repository and then synthesizes hundreds or thousands of tasks inside it [@yang2025swesmith]. METR's lifecycle cost also starts with the development of a containerized task environment. Sharing the environment and varying only the content of the task is a direct way to lower the cost of a single task.

But these are data prepared for training. The tasks are all small bug fixes, and their length does not grow with the frontier. Instances synthesized in one repository are also correlated with one another; [@sec-patterns-families] worked out that instances generated from one template are worth less than the same number of independent tasks. METR's finding above is a further reminder that cheap tasks are often easier tasks. Generated tasks have to show that they measure the expensive part of the capability, and not only that there are many of them. For other examples of generating tasks with models, see [@sec-tasks-sources]. Having agents write evaluations, so that the object of the evaluation in turn affects the evaluation, is the topic of [@sec-changing-subject].

**Extrapolation from short runs.** One route mentioned by the UK AI Security Institute is not to run every task to its full budget. Instead, the performance of long runs is extrapolated from the observed inference scaling curves [@ai2026evidence]. Such a curve shows how the success rate changes as the budget grows; [@sec-system-config-curves] explained how to draw one. The premise is that the shape of the curve stays the same at budgets that have not been observed. METR sets the budget so that results reach a plateau, but did not achieve this for every task ([@sec-long-horizon-cost]). Extrapolating from benchmarks to performance in deployment is the question of [@sec-extrapolation].

## What would count as progress {#sec-measurement-gap-progress}

All the directions above will produce new numbers. Several things can be checked to see whether they have really narrowed the measurement gap.

**When the system under test has surpassed every human baseline, it is still possible to give an estimate of capability with an interval.** For an estimate of capability to count, it has to answer at least three questions. What are the anchors of the scale? Does the upper end of the interval lie within the range the tasks cover? How much does the unknown upper limit of the full score matter? Once a time horizon has lost its human baselines, the upper end of the interval passes the longest task and only a lower bound remains. A capability index has models as its anchors, and the width of its intervals depends on how many tasks are left that can distinguish the strongest models.

The mark of progress is that, for the strongest model of the time, the upper end of the interval is still finite. The anchor should also be something that can be stated in one sentence: "how much stronger it is than a certain fixed reference model", or "how large a part it can complete of a certain class of tasks with a known optimal solution". @fig-c30-horizon can be used directly for this check. Keep only the tasks with shorter human times, and see from where on the upper end of the interval passes the longest of the tasks that are kept.

**The cost of new tasks rises more slowly than the length of frontier tasks, and cheap tasks are not easier than expensive ones.** The first condition can be written as a number. Let $b$ be the slope of log cost on log task length, and let the frontier double every $T$ months. The cost of a single frontier task is then multiplied by $2^{12b/T}$ each year. By METR's data, $b$ is about 0.45 and this multiplier is about 2.8. A new method of building tasks that makes $b$ at the frontier length clearly smaller would be progress. If $b$ falls from 0.45 to 0.2, the yearly multiplier falls from about 2.8 to $2^{0.2 \times 12/3.61} \approx 1.6$, which over two years is about 2.5 times instead of about 8 times.

But the second condition has to be reported along with it: among tasks of the same length, is the success rate of models higher on the low-cost ones? METR's cost adjustment analysis is a check of this kind. If generated tasks turn out to be on the easy side in this check, no value of $b$, however small, counts.

**A pooled index can predict benchmarks that did not take part in the fit, including for models stronger than those in the fit.** Hardy et al. tested whether rankings agree on held-out benchmarks, and this test should also be done over time. Fit with the models released before a certain date, and see whether the index ranks the models released afterwards correctly. An index is needed most when capability suddenly accelerates, and only in this way can one see whether it lags at that moment.

The test itself also has a sample size problem: the models newly released in the held-out period often number only from a few to twenty-odd. In planning, one can first ask whether these models are able to tell a real ranking from a random ordering. This book computed the following with the approximate standard error of Kendall's τ when the rankings are completely unrelated; the standard error says how far τ moves by chance alone.

- With 7 models, the standard error of τ is about 0.32 and the half-width of the 95% interval about 0.62.
- With 20 models, the standard error is about 0.16 and the half-width about 0.32.

When τ itself is close to 0.8 the interval is somewhat narrower. The effect of the number of models can be seen in the results of Hardy et al.: the interval is 0.15 to 0.93 for BFCL with 7 models and 0.60 to 0.87 for SWE-bench Verified with 20 models. For this test to be able to distinguish anything, there have to be at least about twenty held-out models. That in turn requires that the evaluation can be kept running for some time.

Until these methods are mature, an evaluation report that tracks frontier capability can at least state the following, so that the reader knows how close it is to saturation:

- the date the data were read;
- on each benchmark, the results of the strongest few systems, and how many tasks are left on which their results differ;
- whether the full score of a task is known to be achievable;
- the cost of building a single task and the cost of each trial;
- which two models anchor any capability index used in the conclusion.

None of this needs a new method; it takes only a few more lines in the report. The full version of the report checklist lists them in [@sec-app-report-saturation].

"A benchmark that lasts longer" does not in itself count as progress. A new benchmark may fail to saturate for a long time because it measures something truly difficult. It may also be that its items contain errors and the full score cannot be reached. The censoring analysis above can tell how long it has lasted; it cannot tell why.

## A small replication exercise {#sec-measurement-gap-exercise}

::: {.exercise #exr-c40-1 title="Recompute the time to saturation of benchmarks from public records"}
This exercise only reads public data and does not run an agent: 0 trials, 0 tokens, about 3 to 4 hours.

1. Download the data archive from Epoch AI's benchmark page and note the download date. Read `benchmark_metadata.csv` and select benchmarks by the following rules. The metadata give a release date and a results file of the benchmark's own (the `source_file` column). The results are taken from the `score_column` column, and the release date of the model from the `Release date` column of the results file. The result multiplied by `scale` lies between 0 and 1, and rows outside this range are not used. `score_ceiling` is not below 0.9, and `random_baseline` is below 0.5. There are at least 10 results with a model release date, at least one of them later than the release of the benchmark. There are at least 3 results whose model release date is no later than 12 months after the release of the benchmark (models from before the release also count). There are four special cases. SWE-bench Verified has no results file in the metadata; read the `mean_score` column of `swe_bench_verified.csv` instead, which holds the results of Epoch's own tests. Humanity's Last Exam likewise has no results file; read the `Accuracy` column of `hle_external.csv` instead. The entry named Terminal Bench in the metadata is not used, because its file holds results of the Terminal-Bench 2.0 leaderboard while the metadata give the release date of version 1.0. METR Time Horizons is not used either: its main result is a time horizon, its score column is the average score on METR's task set, and the records mix old and new versions of this task set. Check that you get 41. If the data have been updated, the number will be different; note the difference.
2. Choose three benchmarks: SWE-bench Verified, one that is censored (OSWorld or Remote Labor Index), and one that matters most to the project you chose. For each, sort by model release date and find the first model that reaches 80% and its date. Where none has reached it, note the date of the last result and the censored time.
3. Compare the result for SWE-bench Verified with its own leaderboard and with the result cited by OpenAI in the sidebar of [@sec-validity]. Write down the scores, dates, and dates of reading of the three sources, and explain where the differences come from: who ran it, with which harness, and whether the date refers to the release of the model or to the submission of the result.
4. Compute the Kaplan–Meier estimate with all the selected benchmarks and check the median time against the reading in the figure. Then drop the rule "at least 3 results within a year of release", see how the times of early benchmarks such as MMLU become longer, and explain why this rule is necessary.
5. Divide the benchmarks into two groups by release year, compare the proportions that reach 80% within 12 months, and give a bootstrap interval for the difference between the groups. Compute it once with the benchmarks reached before release left out and once with them counted at 0 months. Write a short conclusion: can these data show that saturation is speeding up, and what other causes, besides growth in capability, could produce this difference?

With the data of December 16, 2026, step 1 should give 41 benchmarks, of which, with 80% as the threshold, 19 are reached, 14 are censored, and 8 were reached before release. The numbers will change once the data are updated, which is the very reason to note the date of reading.

**A variant with the companion data.** The mechanism of pooling benchmarks can be seen in the companion simulated data, where what varies is the agent harness and not the benchmark. Run `python3 code/stats/variance.py data/coding --design model --lang en`. The first block of the output counts timeouts and out-of-memory as failures. The variance between models is estimated as 0, and no generalizability coefficient, the reliability Eρ² used above, can be computed. Read the decision study table of the second block ("all interrupted trials left out"), which predicts what the reliability would be under another design. With the same 480 "harness × task" cells of 1 trial each, Eρ² is about 0.08 with 2 harnesses of 240 tasks each and about 0.22 with 8 harnesses of 60 tasks each (simulated data). Explain this difference with the variance components of [@sec-variance-decompose]. In these data the variance between models is estimated at only 0.0005 (95% interval 0 to 0.23), and the interval of Eρ² = 0.081 runs from 0 to 0.98. So it can only show the ratio between the two designs and cannot be taken as a usable level of reliability.
:::

## Unsolved problems {#sec-measurement-gap-open}

The most fundamental problem is this: when a system succeeds at every task that can be built, how is it to be measured? Every direction above assumes that there are still tasks it cannot do. A capability index needs items that can distinguish the strongest models, and pooling benchmarks needs differences that remain between models. A capability profile needs a higher level on each dimension, and grading by people needs raters who can see what is good and what is bad. When all of this has been used up, only two routes seem to remain. One is to build tasks so hard that the system under test cannot do them; by the calculation above, their cost multiplies every year. The other is to measure instead the outcomes the system produces in an open environment; this has no control and is hard to repeat.

Between these two routes there are a few candidate methods, each of which leaves a part unsolved. What follows is this book's own summary and not the conclusion of any source.

1. **Change to a quantity that has no ceiling.** Once the success rate has reached the top, compare how many tokens, how much time, and how much money the same tasks take. This does not saturate, but it measures efficiency, which is a different construct from "what it can do". [@sec-metrics-pareto] explained how to report cost and success rate together.
2. **Use tasks without a full score.** The score of an optimization task can keep rising, for example when a piece of training code is to be sped up; [@sec-long-horizon-open] explained how to grade tasks without a completion condition. The difficulty is that the full score is unknown. When a score stops rising, it may be the limit of the model or the limit of the task.
3. **Make only pairwise comparisons.** Ask experts to judge which of two systems' outputs is better, which needs no absolute standard. The difficulty is that the raters have to be able to see the difference. Once the system under test has surpassed the experts, this premise no longer holds.

None of the three answers one question. When the system under test surpasses, in some capability, everyone who can be found, what should the sentence "how strong is it" refer to?

Second, whether a capability index will fail exactly when it is needed most. METR holds that item response theory is a lagging indicator of acceleration. If capability suddenly accelerates in some year, an index may show it only after new and harder tasks exist, and by then the decisions have been made. How to design a measurement that detects acceleration in time has no answer at present.

Third, what can be given besides a lower bound when the upper limit of the full score is unknown. Without human baselines, it can no longer be determined for some tasks whether the highest score is achievable. A score that stops somewhere may be the limit of the model or the limit of the task. The evidence of being "below the threshold" that [@sec-safety-capability] asks for is even harder to give on such tasks.

Fourth, who pays. The cost of a single frontier task is multiplied by 2 to 6 each year. The number of tasks has to be large enough for reliability, and the number of trials and the tokens per task are growing as well. How does the cost of maintaining a frontier evaluation grow for an institution, who bears it, and are the results made public? These are not statistical questions, yet they decide whether measurement can keep up.

Fifth, who keeps the records. The saturation analysis of this chapter relies on results compiled by one institution, Epoch AI. It decides which benchmarks and which models are included, and whose test results are used. The incomplete records of the early years have already kept nine benchmarks out of the figure. The history of benchmarks from release to saturation itself needs its sources and coverage stated, just as an evaluation does.

Last, time itself. The numbers in this chapter are all as of December 16, 2026. A point that is censored in @fig-c40-saturation today may have become a solid dot a few months from now.

## Further reading {#sec-measurement-gap-reading .unnumbered}

- @metr2026ai: the main source for where things stand in this chapter. The main text explains why measurement is getting harder; the appendix covers the capability index with its limitations and the estimation of lifecycle cost.
- @hardy2026agent: why pooling benchmarks raises reliability when the total number of tasks is unchanged, and the premises on which this conclusion holds.
- @ho2025rosetta: the method for linking many benchmarks into one ruler; the limitations the authors list themselves deserve to be read one by one.
- @zhou2025general: describes a capability profile by the demand levels of items, with an open highest level on the scale.
- @ai2026evidence: how the evaluation budget determines the capability one sees, and why methods are needed for inferring long runs from short ones.
