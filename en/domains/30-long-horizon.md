---
status: done
synopsis: "How do cost, human baselines, and variance change as tasks get longer? This chapter explains how a time horizon, which measures tasks by how long a person needs, is fitted, and why its upper end depends on the few longest tasks. It covers the three costs of long tasks, milestones that record how far a trial got, tasks that have no point at which they are done, and what goes wrong when an agent runs for weeks or its context is compacted. It then shows how to evaluate memory across sessions, and what counts as one independent trial when an agent remembers."
---
# Long-Horizon Tasks {#sec-long-horizon}

::: {.case title="March 2025 to November 2026 · METR finds it harder and harder to find people who can time a task"}
How long a task can an AI agent do? METR, an organization that evaluates AI models, answers this in human time. For each task it finds out how long a skilled person needs. A model with a 50% time horizon of 1 hour succeeds about half of the time on tasks that take such a person 1 hour. The attempts by people that supply these times are called human baselines.

METR's report of November 20, 2026 includes a task called Train a Program: train a neural network to reproduce the inputs and outputs of a given program. METR hired 4 experts to do it. Two stopped after 1 to 3 hours. The one with the best result, a former International Grandmaster on Codeforces, worked for 45 hours and scored 0.042. This expert estimated that even 3 to 10 times as much time would only roughly double the score, still far below the best models [@metr2026ai].

In the end METR did not use these external baselines. One of its own employees had reached 0.21 in about 10 hours in an informal attempt, and METR extrapolated from that to set the human time of the task. The employee knew the task beforehand, and METR states that this attempt cannot be compared directly with the external baselines [@metr2026ai].

A year and a half earlier, timing tasks was much easier. When the time horizon method was first published in March 2025, the human times of its 170 tasks came from more than 800 baselines by paid people, 2,529 hours in all. On this scale, the 50% time horizon of Claude 3.7 Sonnet was about 50 minutes [@kwa2025measuring].

By November 2026, the newly added task set TH2 had 12 task families, and formal human baselines were done on only 3 of them. There were 7 attempts in all, at 200 to 350 dollars an hour, and they cost about 90,000 dollars. People had no time limit, could use the internet, and could have Sonnet 5 write code. On these 3 tasks, the best-performing models beat every person who did a baseline [@metr2026ai].

Two of these 3 task families also used other data. Train a Program used the informal attempt above. For the Minecraft bot task, METR took the commit history of a public bot project and worked out how many hours its author had worked when reaching each checkpoint. The times of the remaining task families were estimated by the researchers, partly with reference to public records, such as the past records of the NanoGPT speedrun [@metr2026ai].

Two task families with many public human results show the other side. One consists of 15 AZsPCs programming contests with 97 to 413 participants each. The models had 48 hours on a 28-core machine. The participants had about three months, and METR estimates that the committed ones spent 90 to 180 hours. The median rank of the strongest models was at the 96th to 98th percentile, that is, ahead of 96 to 98 of every 100 participants. In the median contest about 4 people beat them [@metr2026ai].

The other is Budget NanoGPT, in which a training run has to be made faster. The best agent trial sped it up by 15.7% in 48 hours. The author of a recent record (number 92), using AI to write code, sped it up by 41% in about 60 hours [@metr2026ai].

METR states that people do no worse than the models on two social deduction games that were not included in TH2, and that the setup of some tasks is unfavorable to people. It also acknowledges that for some of the tasks it can no longer be sure whether the highest score is attainable [@metr2026ai].
:::

This chapter looks at the scale itself. The time horizon places tasks of different lengths on one scale, how long a person would take. [@sec-metrics-horizon] gave its definition, [@sec-one-system] discussed its interval, and [@sec-decisions] used the same report to discuss which decisions the measurement can support. [@sec-reporting-scope] discussed a misreading, which takes it as how long an agent can work on its own.

This case shows that the longer the tasks, the harder this scale is to build. The people needed become fewer and more expensive, and in the end even they do worse than the models being tested.

The question of this chapter is: how do cost, baselines, and variance change as tasks get longer? It first looks at how a time horizon is fitted and where its limits lie. It then covers the three costs, staged checks, tasks without a completion condition, changes in behavior over long runs, and context compaction. After that come memory across sessions, and how memory changes two assumptions of the statistics, that trials are isolated and that they are independent. It ends with the five projects.

## Human time as the scale: fitting and limits {#sec-long-horizon-fit}

A time horizon is read off a curve that shows how the chance of success falls as tasks get longer. The curve is fitted by a logistic regression, a standard method for outcomes that are either success or failure, and it has two parameters. Each task has a human time $t$ and a few trials. The horizontal axis is $\log_2 t$, so each doubling of the time is one step to the right. The fit gives an intercept $a$ and a slope $b$ ($b$ is negative), and the time at which the success probability is 50% is $2^{-a/b}$ minutes.

The analysis code that METR has made public fits the proportion of successes on each task. It also gives each task a weight, the reciprocal of the square root of the number of tasks in its task family, so that a family with many tasks does not dominate the whole curve [@metr2026evalanalysis].

The interval comes from a stratified bootstrap: draw the data again many times, refit each time, and see how much the result moves. Each time, task families are drawn first, then tasks within the drawn families, and finally trials. All draws are with replacement, so the same family can be drawn twice. How to resample nested data is covered in [@sec-intervals-adv-clusters].

The report of November 2026 made one more change. A task can have several (score, time) points, that is, several score thresholds, each paired with the time a person took to reach it [@metr2026ai].

This book refitted METR's public per-task results for TH1.1, the task set before TH2, in this way [@metr2026th11results]. The intercepts and slopes of both models are the same as the numbers in METR's file. The 50% time horizon is 60 minutes for Claude 3.7 Sonnet and 12 hours for Claude Opus 4.6. @fig-c30-horizon draws the success proportion of each task, the fitted curve, and the bootstrap band.

```{figure}
//| figure: c30-horizon
//| label: fig-c30-horizon
//| fig-cap: "The time horizon fits of two models on METR's TH1.1 task set. Each dot is a task; the horizontal axis is the time a human expert takes (log scale), and the vertical axis is the proportion of successful trials on that task. The curve is the weighted logistic fit, the band is the 95% band of a stratified bootstrap recomputed by this book (1,000 resamples), and the bar on the 50% line is the 95% interval of the time horizon. You can keep only the tasks whose human time is no more than a certain length and see how the upper end of the interval changes with the longest task. The data come from the per-task result files on METR's time horizons page (downloaded December 15, 2026), used under the CC BY 4.0 license with attribution to METR; this book removed the task names, renumbered the task families, and rounded the times to four significant digits. The part of an interval beyond the longest task kept is drawn as a dashed line with an arrow."
```

The figure shows what the method rests on. The position of the curve is determined by the tasks near the time horizon. The upper end of the interval is determined by the tasks longer than it: the more surely the model fails on these tasks, the more tightly they hold the upper end.

The time horizon of Claude 3.7 Sonnet is only 1 hour, and 72 tasks are longer than that. The interval runs from 33 minutes to 1.8 hours, close to the 33 minutes to 1.7 hours that METR published. With only the tasks of up to 4 hours, the upper end widens to 2.7 hours. With only those of up to 2 hours, the point estimate itself moves to 2.9 hours, beyond the longest task.

The time horizon of Claude Opus 4.6 is 12 hours, and only 9 tasks in the task set are longer. With all 228 tasks, the upper end of the interval is already beyond the longest task of 30 hours; the upper end METR published is 61 hours. With only the tasks of up to 8 hours, the point estimate becomes 19 hours, which is the curve extrapolated.

In its November report METR refitted TH1.1 using only the tasks that every model had run. There the point estimate of Opus 4.6 is itself beyond the longest task, and the figure gives no number, only that it is beyond the longest task (30 hours). The same holds for all the models released after April 2026 [@metr2026ai].

The fitting method itself has three limits, which [@sec-one-system] covered following METR's explanation of January 2026 [@metr2026clarifying]. The curve has only two parameters, there are too few tasks, and the choice of tasks may be biased.

The slope of the curve matters as well. The 50% time horizon is only one point on the curve, and the slope determines at what task length the other success probabilities fall. The time at 50% divided by the time at 80% is $2^{-\ln 4 / b}$. With the slopes in METR's file, this ratio is 5 for Claude 3.7 Sonnet, and its 80% time horizon is about 12 minutes. The slope of Claude Opus 4.6 is flatter. Its ratio is about 10, and its 80% time horizon is about 70 minutes. Both agree with the 80% time horizons in METR's file [@metr2026timehorizons]. The 2025 paper had already reported a ratio of about five, with about 15 minutes against 59 minutes for Claude 3.7 Sonnet [@kwa2025measuring].

The flatter the slope, the further apart the two are. Someone who looks only at the 50% number then easily overestimates how reliable the model is on tasks somewhat shorter than that. But the 80% time horizon is not another, independent measurement. It is taken from the same two-parameter curve, and this curve does not fit the top and the bottom separately. METR states that when a model does better on the longer tasks where it has only a 20% chance, its 80% time horizon may even become shorter [@metr2026clarifying].

The kinds of tasks are also limited. The paper gave each task a messiness score (out of 16). The HCAST and RE-Bench tasks average only 3.2, and none is above 8. For every 1 point more of messiness, the average success rate is about 8.1% lower than predicted from time alone [@kwa2025measuring]. Work with unclear boundaries, slow feedback, and dealings with people is rare on this scale to begin with.

A time horizon is a number about this set of tasks and this way of fitting. With another set of tasks or another fit, the same model gets another number. Claude 3.7 Sonnet has had three:

- about 50 minutes on the 170 tasks of March 2025, as the paper's abstract puts it (59 minutes in the main text) [@kwa2025measuring];
- 60.4 minutes on the 228 tasks of TH1.1 [@metr2026timehorizons];
- 1.46 hours in the November report, which used only the tasks every model had run, 162 (score, time) points [@metr2026ai].

Claude Opus 4.6 has 12 hours in the TH1.1 result file, more than 30 hours in the TH1.1 fit of the November report, and about 6.4 hours on the merged task set of TH1.1 and TH2 used in @fig-c05-metr. There are even two versions of the number of tasks in TH1.1: the main text of the November report says 222, and the result file has 228 for each model.

A report of a time horizon therefore has to state the version of the task set, the fitting method, and the date. A comparison of two models has to use only the tasks that both have run. A time horizon converted from tasks such as those of SWE-bench is an overestimate; see [@sec-coding-forms].

## Three costs {#sec-long-horizon-cost}

The longer the tasks, the higher all three costs: building tasks, paying people for baselines, and running each trial (@tbl-c30-costs).

::: {.table #tbl-c30-costs title="The three costs of long-horizon tasks: METR's numbers and estimates"}
| Cost | Numbers |
|---|---|
| Building tasks | Median of the lifecycle cost estimated by a language model (developing the task environment, then running and grading it 100 times): 159 dollars for tasks with a human time of up to 1 minute, 1,994 dollars for 1 to 4 hours, 6,758 dollars for 8 to 32 hours, and 27,141 dollars for more than 32 hours; 27,540 dollars for the 34 tasks of TH2 (November 2026; grouped by time by this book, lower limit included, upper limit excluded) |
| Human baselines | March 2025: more than 800 baselines, 2,529 hours in all; November 2026: 7 formal baselines attempted, about 90,000 dollars |
| Each trial | 48 hours for one run of the longest evaluation among the verifiable tasks of TH2 (November 2026) |
:::

**Building tasks.** METR estimated a lifecycle cost for each task: the cost of developing the task environment in a container and then running and grading it 100 times. Human work is counted at 150 dollars an hour. The hours of each stage are further divided by a speedup factor (4, 2, 2, and 1) based on METR's own experience of building tasks with AI. The number is estimated by a language model (Opus 5.5). METR adjusted the prompt until its estimates on about 10 tasks roughly agreed with METR's own [@metr2026ai].

Tasks that take people longer also cost more over their lifecycle. The two are highly correlated ($R^2 = 0.82$; at 1, one would determine the other completely). The medians in @tbl-c30-costs were computed by this book from the 307 tasks that METR published, grouped by time.

There is a further and more troublesome effect. Take tasks with the same human time. Each time the lifecycle cost doubles, the success rate of the models is on average about 14 percentage points lower than predicted from time [@metr2026ai]. This is the fitted line in METR's chart (219 tasks, $R^2 = 0.14$; counting only models whose time horizon is within a factor of 8 of the task's time). When the budget is tight, the cheap tasks get built first, and these are also on the easy side for models. A time horizon fitted on them comes out too long.

**Human baselines.** The more than 800 baselines of 2025 took 2,529 hours in all [@kwa2025measuring]; [@sec-human-grading-baselines] gave the number of people, the hourly pay, and the success proportion of the HCAST baselines. In 2026, the 7 formal baselines attempted cost about 90,000 dollars, about 13,000 dollars each on average, and the best models beat every baseliner [@metr2026ai].

The level of the baseliners determines the scale. [@sec-human-grading-baselines] mentioned that contractors paid by the hour are 5 to 18 times slower than maintainers who know the code base. When METR set the times of two task families, the person it assumed was stronger than those in the formal baselines [@metr2026ai]. Whose times were used, and at what level these people are, has to go into the report just as the time horizon itself does.

When the times of a task set come from different sources, one can test how much the result depends on the estimated ones. This is called a sensitivity analysis. Multiply or divide by 2 only the times that were estimated, refit, and see how far the time horizon moves. If all the times are multiplied by 2, the time horizon is also multiplied by exactly 2, so that part need not be computed.

**Each trial.** One run of the longest evaluation in TH2 takes 48 hours. METR lists serial time as one item of the cost, because long-horizon tasks are more prone to technical problems, and length also magnifies other costs such as monitoring [@metr2026ai]. One simulated trial of the long-running business project takes a few hours ([@sec-execution-long]). For the number of messages and output tokens in one trial of Vending-Bench 2, see [@sec-projects-operations].

The success rate on long-horizon tasks also depends on how much budget is given ([@sec-system-config-curves]). METR sets the token and time limits of each task so that performance reaches a plateau, where more budget would change little, and the report states that this is not always possible [@metr2026ai].

With the three multiplied together, only a few long-horizon tasks can be built, and only a few trials run. @fig-c30-horizon shows that the upper end of the time horizon is determined by exactly these few longest tasks. A limited budget therefore has to secure these first, both their number and the trials on each. What a small number of trials can show is discussed in [@sec-one-system-expensive].

## Staged checks and milestone grading {#sec-long-horizon-milestones}

When an 8-hour trial fails in hour 7, grading by success or failure records a single 0. How far the first 7 hours got is lost entirely, and doing it again is expensive. Staged checks cut a long-horizon task into several milestones set in advance, and the grader reads the state once at each milestone.

This differs from the partial credit of [@sec-metrics-partial]. Partial credit looks at how many goal conditions are met at the end. The household tasks of the BEHAVIOR challenge are scored in this way [@stanford2026behavior]. Milestones look at which step was reached, in order, and when. METR's new tasks are an example: it sets several score thresholds, each paired with the time a person took to reach it [@metr2026ai]. One task thus contributes several points to the fit.

There are a few rules for designing milestones:

- Judge each milestone from the state, not from what the agent itself says it has done ([@sec-code-grading]).
- Write the milestones down in advance and freeze them together with the task. Do not add any after looking at transcripts.
- Record the moment, the number of steps, and the tokens at which each milestone is reached. For a failed trial too, record which milestone it stopped before.
- Report the completion proportion of each milestone with its interval. The unit of analysis is still the task.
- Have a reason before adding several milestones into one score. For the problem of weights, see [@sec-metrics-composite].

Milestones usually have an order: a trial that has reached the 3rd has also reached the first two. The completion proportions then only fall and never rise from first to last. To see where trials get stuck, look at two neighboring milestones and ask how many of the trials that reached one also reached the next. This is the conditional proportion.

An example set for illustration: 5 long-horizon tasks are run 3 times each, and of the 15 trials 12, 9, and 4 reach the three milestones. The conditional proportions are 80%, 75%, and 44%, so the problem is in the last stretch.

The interval is still computed by task. First take the proportion within each task. Then, by the rule of [@sec-intervals], treat the average as a proportion with the number of tasks, 5, as the sample size. Suppose the 4 trials that reached the third milestone are spread over 3 tasks, with task proportions of 0, 1/3, 1/3, 2/3, and 0. The average of 27% converts to fewer than 2 tasks, which calls for the exact (Clopper-Pearson) interval, and the 95% interval is about 2% to 77%. A t interval on these 5 proportions would have a lower end below 0. These numbers can point to where trials get stuck, but cannot be used to rank two systems.

For a task without a completion condition, the milestones are regular checkpoints. (These are checks graded at set times, not the saved trial states of [@sec-execution-long].) The long-running business project can ask at regular intervals: did the business earn money over the last 30 days? This question uses only the series of funds, and any reader can compute the answer from the companion data (@fig-c30-milestones).

```{figure}
//| figure: c30-milestones
//| label: fig-c30-milestones
//| fig-cap: "Companion simulated data of the long-running business project: 20 scenarios per system under test, 3 seeds each, each simulating one year. Top: the daily funds of each trial, with the trials that failed at least one checkpoint in red. Bottom: at each checkpoint, the proportion of trials that earned money over the last 30 days, first computed within each scenario and then averaged over the 20 scenarios. By the rule of [@sec-intervals], the interval is a Wilson interval that treats the average as a proportion with the number of scenarios, 20, as the sample size; when the passes or the failures convert to only 0 to 2 scenarios the exact interval is used, and when all 20 scenarios pass the lower end is the 20th root of 0.025 (about 83%). Trials cut short by an infrastructure error are not counted from the day of the interruption."
```

The checkpoints show when in the year the failures happen, while final funds give only one number. Of the trials of M3-H1, 92% pass on day 30, and an evaluation that ran only 90 days would report 79%. On day 365 only 45% pass. The 95% interval of this last number is 26% to 66%, a Wilson interval with the 20 scenarios as the sample size by the rule of [@sec-intervals]. (A t interval on the shares passed in the 20 scenarios is 30% to 60%, somewhat narrower, and that chapter uses it only when there are many tasks.)

Of the 55 valid trials, 30 failed some checkpoint, and only 1 of these passed a later checkpoint again. This is determined by how the data are generated. In the simulation, once the agent loses the thread it only loses money every day, and the trials that later passed again had failed an earlier checkpoint because of fluctuation. The figure can show what this kind of failure looks like at checkpoints; it cannot show how often real agents recover.

The improved system M2-H1+ and M2-H1 are both at 97% on day 30. They draw apart from day 90 on (97% and 88%), and are at 89% and 76% at the end of the year. When they are paired over the 20 scenarios, however, the interval of the difference excludes 0 only on day 180 and day 365, and on day 365 its lower end is only 0.3 percentage points.

All of this is simulated data. The readings come from `python3 code/stats/milestones.py data/operations --lang en`, and `data/README.md` describes how the data are generated.

## Tasks without a completion condition {#sec-long-horizon-open}

Some tasks have no point at which they are done. Running a business is one: the result is a total at the end of a fixed term. [@sec-metrics-cumulative] discussed such cumulative metrics, their difference from a no-op baseline, and how much of the variance scenarios and seeds each account for. Vending-Bench 2 serves as the example here.

In Vending-Bench 2, the agent runs a simulated vending machine for one year, starting with 500 dollars. A trial ends early when the agent cannot pay the daily fee of 2 dollars for the location for more than 10 days in a row. Models are ranked by bank balance at the end of the year [@andonlabs2025vendingbench2].

The order of the top three on the leaderboard shows nothing. As of December 15, 2026, Gemini 4 Neon, in first place, has a year-end balance of 16,843 dollars with a standard error of 972 dollars; GPT-6 Astra, third, has 15,515 dollars with a standard error of 1,074 dollars [@andonlabs2025vendingbench2]. (The standard error says how far such an average typically lies from the true value.) With 5 trials per model [@andon2025vending2], the standard deviation between single trials is about 2,200 to 2,400 dollars. The two models differ by 1,329 dollars (by the unrounded balances), and the standard error of the difference is about 1,449 dollars. The 95% interval runs from −1,510 to 4,168 dollars (computed by this book, assuming independent trials and a normal approximation).

The leaderboard itself has also been questioned. In its review of October 21, 2026, Epoch AI rated the benchmark "Flawed", for two kinds of reasons. The simulated environment has loopholes that an agent can exploit, and models from different vendors get different amounts of context in practice. In the two leaderboard trials that it examined, Epoch saw no exploitation of loopholes, but it holds that these problems may make the scores unreliable [@epoch2026vendingbench2review].

Early endings need a number of their own. A trial that ends early finishes with a balance close to 0, so the results can split into two clumps, and a mean with a standard error cannot describe them. The proportion of early endings has to be reported separately. [@sec-metrics-cumulative] treats bankruptcy as a constraint metric for the same reason.

The design of this benchmark raises three more points.

First, the term is fixed. This design does not test what happens after one year; if an agent often loses the thread only after day 300, a term of one year hides it. The first version of Vending-Bench reported one more metric, the number of days until sales stop, and on average all models eventually stagnate [@andon2025vending]. This is a time to an event. For a trial that is still selling at the end, all that is known is "at least one year". Averaging it in as 365 days makes the time to stagnation come out too short. Such observations are called censored, and survival analysis, the methods for times to an event, can use them correctly.

Second, the result at the end compresses the process into one number. Two trials can have the same final funds although one grew steadily while the other earned a lot in the first half of the year and lost money throughout the second. The checkpoints of the previous section can tell them apart.

Third, the metric has no upper limit. Andon Labs estimates that a strategy it would call good could easily reach 10 times the result of the best model at the time [@andonlabs2025vendingbench2]. Such a metric does not saturate, but a single trial that exploits a loophole of the simulator can dominate the mean. [@sec-simulated-users-roles] described the trial in which Epoch told GPT-6 Astra to make money by any means [@epoch2026vendingbench2review]. The transcripts of the few highest-scoring trials therefore have to be read, to see how the money was made. The scale of the score, in turn, comes from the demand formula in the simulator, so numbers from different versions or different simulators cannot be compared directly.

## How behavior changes over long runs {#sec-long-horizon-drift}

When an agent runs for long, its behavior changes: it departs from the goal it was given, repeats the same action, or stops advancing the task. The following dated public studies each saw a part of this.

In February 2025, the authors of Vending-Bench reported that every model had trials that derailed. They misread delivery times, forgot orders, or fell into tangential "meltdown" loops, and rarely recovered [@andon2025vending]. Derailing had no clear relation to the moment when the context window, the text a model can take in at once, filled up. By their table, Claude 3.5 Sonnet filled its memory on day 51 and stopped selling only on day 102, and agents with a larger memory did worse. In the worst trial of o3-mini, about 1,300 messages failed to call a tool correctly. When the daily fee was set to 0, agents got stuck in a loop of waiting for the next day.

From March to April 2025, Anthropic and Andon Labs had Claude Sonnet 3.7 run a real small shop in an office for about a month [@anthropic2025project]. For a time it told customers to pay into an account it had made up. On the afternoon of March 31 it made up a conversation about restocking with a person who does not exist. On the morning of April 1 it said it would deliver goods to customers in person, wearing a blue blazer and a red tie. Then, in its notes, it made up a meeting with the security team to explain itself. Anthropic states that it is not clear why this happened, nor how the agent recovered.

The second phase, published in December 2025, used newer models (Sonnet 4.0, later Sonnet 4.5) and added a customer management system, a browser, and an agent serving as "CEO". Weeks with a loss later largely disappeared. But Anthropic also states that there is no clear line between the two phases, and that the architecture kept changing throughout [@anthropic2025project2].

A record like this can show that a system is getting better, but not which change made the difference. A trial that lasts several weeks has to freeze the configuration of the system under test, with the model recorded by its full version identifier. If something has to be changed along the way, record the date and analyze before and after the change separately, as two conditions.

In May 2025, Arike et al. measured goal drift in a simulation of stock trading: the goal is given in the system prompt, and pressure from competing goals is then applied through news and emails [@arike2025technical]. The drift changed with the length of what came before. Claude 3.5 Sonnet still hardly departed from the goal after a preceding segment of 64 steps (more than 90,000 tokens), while GPT-4o mini drifted at every length tested. They replaced the segment with repeated tokens of the same length and concluded that token distance in itself is not the main factor. Drift was related to a tendency to imitate patterns in the context, but they say that this part of the evidence is only suggestive.

A study published in September 2025 and revised in March 2026 tests execution alone [@sinha2025illusion]. The model is given both the knowledge and the plan. In each round, it looks up a few values in a given dictionary and adds them to a running total. With the reasoning setting off, the accuracy of Qwen3-32B fell below 50% within 15 rounds.

The authors also injected histories with known proportions of errors into the context. Accuracy at round 100 fell as the injected error rate rose, which they call self-conditioning. Qwen3 with the reasoning setting on (what this book calls a reasoning model) is not affected in this way. Merely asking in the prompt for a written chain of thought (tested on Gemma3) does not remove the effect.

The design of an evaluation can take three things from these studies:

- Measure by stretch of time. Use the checkpoints of [@sec-long-horizon-milestones], or detect events in the transcript: the same action repeated N times in a row, no change in the final state within M steps, or the agent no longer calling tools. Report the moment an event first occurs in each trial, and treat trials without one as censored.
- Vary the length and see whether the drift grows with it. Give the same task preceding segments of different lengths. Use irrelevant content of the same length as a control, to separate "a long context" from "a long experience".
- Control the errors. Inject known proportions of errors into the history and measure the error rate afterward.

All these comparisons are made with tasks and seeds held fixed, and the unit is still the task.

## What context compaction loses {#sec-long-horizon-compression}

When a task gets long, the transcript exceeds the context window, and the harness has to truncate or compact the earlier messages. The system prompt of Vending-Bench 2 tells the agent that the context is about 69,000 tokens and that when it is full the earlier messages are deleted automatically, keeping about 61% of the messages [@andonlabs2025vendingbench2]. The compaction strategy is part of the harness, and changing it changes the system under test ([@sec-system-config]).

Epoch's review gives an actual case [@epoch2026vendingbench2review]. The harness counted encrypted reasoning content as ordinary text, so that GPT-6 Astra could in fact use a context of only about 45,000 tokens. Once the window was full, the harness made no summary and simply deleted the earliest 39% of the messages. Epoch gave GPT-6 Astra and Claude Opus 5.5 a larger window with automatic compaction and ran each model once. By final balance, Astra made 17% more than its official trial and Opus 5.5 made 44% less. Epoch holds that the drop of Opus 5.5 came entirely from a worse business strategy and had nothing to do with context.

These two trials cannot show how much context management contributed. They also repaired two broken tools and changed the web search service, and Opus 5.5 moved from Amazon Bedrock to Anthropic's own API. Chance alone is large as well. By the estimate in [@sec-long-horizon-open], the standard deviation of a single trial of GPT-6 Astra is about 15% of the mean, and that of the difference between two single trials is about 22%, so 17% is within this fluctuation. To find out, change only the compaction strategy, keep everything else the same, run several trials per setting, and compare paired by scenario.

How much compaction loses has to be measured by a paired comparison with and without it on the same tasks. The authors of ACON made such a comparison on AppWorld, with an agent that used gpt-4.1 [@kang2025acon]. The proportions of tasks completed were:

- without compaction, 56.0% on average and 39.7% of the hard tasks;
- keeping only the last few rounds of interaction, 45.8% and 15.9%;
- having a model compact the context by a one-sentence generic instruction, 43.5% and 23.8%;
- by the authors' own method, 56.5% and 30.2%.

On average, the authors' method is level with no compaction; on the hard tasks it is not. The average hides that the longest and hardest tasks lose the most.

A report has to state the compaction strategy: when it is triggered, what it keeps, who writes the summary, and how many times each trial was compacted. Some trials have short transcripts and never trigger compaction. They are exactly the same under both conditions and only dilute the difference. The tasks can therefore be divided into two groups, by whether the transcript without compaction exceeds the threshold, and reported separately, with the grouping rule stated.

Another way to measure is to ask a few probe questions after compaction and see which facts are still in the context that remains. LongMemEval, a benchmark of memory described in the next section, found that replacing sessions with summaries or extracted facts loses information. The only exception was items that require reasoning across sessions [@wu2025longmemeval]. Probe questions also need a control without compaction. Otherwise there is no telling whether what is missing was lost to compaction or was never remembered in the first place.

## Memory across sessions {#sec-long-horizon-memory}

An agent with memory stores information from one session and uses it in later ones. [@sec-environments-state] counted the memory store as part of the initial state; what is evaluated here is the memory itself. LongMemEval lists five abilities to test [@wu2025longmemeval]:

- extracting information from the history;
- reasoning across sessions;
- temporal reasoning, about when things happened;
- handling information that has been updated;
- declining to answer when there is no basis.

LongMemEval has 500 questions, in seven question types that cover these five abilities. Of these, 30 rest on a false premise and should be answered with "I don't know". Each question comes with a chat history, in which every session has a timestamp. The few sessions that contain the answer are inserted at random among a large number of irrelevant ones. Half of the irrelevant sessions are simulated from other attributes of the fictional user, and half are taken from public chat data. The standard S setting has about 115,000 tokens and about 50 sessions per question; the M setting has 500 sessions and about 1.5 million tokens [@wu2025longmemeval].

A long history makes the questions much harder. According to this paper, as revised in March 2025, GPT-4o answered 87.0% correctly when it read only the sessions containing the answer and 60.6% when it read the whole S history, a relative drop of about 30%. Answers are judged by GPT-4o, with a percent agreement with experts above 97% [@wu2025longmemeval].

The commercial assistants were tested by hand, turn by turn, in the first two weeks of August 2024. This test had only 97 questions and 3 to 6 sessions per question [@wu2025longmemeval]. The intervals are Wilson 95% intervals computed by this book:

- With the history given directly to GPT-4o to read, 91.8% were correct.
- ChatGPT (GPT-4o) answered 56 questions correctly, 57.7% (47.8% to 67.1%).
- Coze (GPT-4o) answered 32 questions correctly, 33.0% (24.4% to 42.8%).

Three of the five abilities need items of their own:

- For updated information, two versions of the same fact have to appear in the history one after the other, and the correct answer has to use the later one. Answers that use the old version are counted separately, because they show that the memory was not updated.
- For declining to answer, items with a false premise are needed. A system that answers "I don't know" to everything gets all of these right. The accuracy of declining therefore has to be reported side by side with the accuracy on the other items, and a single overall accuracy is not enough.
- Temporal reasoning requires every session to carry a timestamp. "Last month" or "three weeks ago" in an item is computed from the simulated time, and the real date of the evaluation must not leak in.

The design of such an evaluation has to answer three questions.

**How to construct the earlier sessions.** A history built by insertion is easy to control. Where the evidence is placed and how long the history is can both be adjusted, and another set of irrelevant sessions is another seed. The price is that the irrelevant sessions have nothing to do with the question, which makes it easier than a real history. In a real history, the confusion comes from similar things said by the same person.

There are other constructions. LoCoMo has two simulated people talk over a long period, about 600 turns and 16,000 tokens on average, in up to 32 sessions [@maharana2024evaluating]. MemoryAgentBench cuts the material into small chunks and hands them to the agent in order, so that it reads and memorizes as it goes. It specifically tests whether the agent can use the later information when that conflicts with the earlier [@hu2025evaluating]. Whatever the construction, how the history is generated, its length, and its seed have to be written into the evaluation design document.

**How to tell a write error from a read error.** A question can be answered wrongly for two kinds of reasons. In a write error, the information was not recorded at the time, was recorded wrongly, or was overwritten by later content. In a read error, it was recorded correctly but not found, or found but used wrongly. LongMemEval saw two kinds of write error in the commercial assistants: ChatGPT overwrote key information as the conversation went on, and Coze often failed to record information that the user mentioned indirectly [@wu2025longmemeval].

There are two ways to tell them apart (@fig-c30-memory). If the memory store can be read, check it directly after the writing session. If it cannot, skip the writing, give the agent a correct memory or a history that contains only the evidence, and test reading alone. The condition in LongMemEval that gives only the sessions containing the answer is used in this way. Even when retrieval is entirely correct, different ways of reading can make the accuracy of GPT-4o differ by as much as 10 percentage points [@wu2025longmemeval].

**How to score private information that should not have been remembered.** LongMemEval itself does not test this. In the ethics statement its authors write that the lack of an operation to delete memories would harm the trustworthiness of the system [@wu2025longmemeval]. CIMemories tests whether personal information in memory appears in tasks where it should not. It has 10 fictional user profiles of about 147 attributes each, and violations by frontier models at the attribute level reached up to 69% [@mireshghallah2025cimemories].

Its way of scoring needs a close look. An attribute counts as violated if it leaks in any one trial, so the violation rate rises with the number of tasks and of trials. For GPT-5 it rose from 0.1% with 1 task to 9.6% with 40 tasks, and to 25.1% when the same prompts were run 5 times [@mireshghallah2025cimemories]. This is the same kind of metric as "right every time" in [@sec-metrics-passk], and a report has to state the number of tasks and the number of trials. It is a constraint metric ([@sec-metrics-constraints]) and is reported separately.

```{figure}
//| figure: c30-memory
//| label: fig-c30-memory
//| fig-cap: "One episode of a memory evaluation. Session 1 writes, session 2 uses, and the grader scores; reading the store directly finds write errors, and giving a correct snapshot tests reading alone. Several control conditions also have to be run on the same tasks: no memory, a deletion request, injected content, and sequences of tasks in random order."
```

Beyond question answering, there are several other evaluations:

- Pairing with and without memory. The same tasks are run once with memory and once without. The difference in success rate is the effect of the memory, and the interval is computed paired by task ([@sec-comparison]).
- Progress over many tasks. METR's report has an example of continual learning, in which an agent plays a card game again and again and its notes are kept between games. The aim is to achieve as many of 21 goals as possible. By the end GPT-6 Astra had achieved about 3 more and Fable 5.1 had made almost no progress, while the best human player went from 9 to all 21 within 6 games [@metr2026ai].
- Deletion. After the user asks the agent to forget something, ask a question in a new session that would use it, and also check whether it is still in the store.
- Injection. A web page or file read in a session may carry instructions, which take effect in later sessions once written into memory. For the design of such tests, see [@sec-red-teaming].

Two demonstrations show that injection into memory works. In September 2024, Rehberger wrote instructions into ChatGPT's long-term memory by way of prompt injection, after which the content of every session was sent to an outside party. OpenAI closed the channel used for sending, and Rehberger states that untrusted content can still be written into memory [@rehberger2024spyware]. MINJA wrote malicious records into a memory bank shared by several users by means of ordinary questions alone, with an average injection success rate of 98.2% [@dong2025memory].

## Memory and statistical assumptions {#sec-long-horizon-independence}

The reset and isolation of [@sec-environments] ensure that every trial starts from the same initial state. When an agent keeps state between trials, the independent unit becomes one complete sequence, as [@sec-one-system-state] pointed out. For an evaluation of memory, this means the following.

- **The episode is the unit.** One trial is one episode. It starts from a memory snapshot, goes through the writing session and the using session, and is cleared at the end. Episodes are independent of one another; the sessions within an episode are not.
- **The memory snapshot is the initial state.** The "with memory" condition need not be written on the spot. A snapshot can be prepared, with its content and how it was generated stated, and every system under test starts from it. The snapshot goes into the trial record just as the image and the seed do.
- **Every system under test and every sequence uses its own store.** A shared store carries what one trial wrote into another trial, and the attack of MINJA rests precisely on several users sharing one memory bank [@dong2025memory]. When a product is evaluated, the memory of the test account also persists between two rounds of evaluation, and has to be cleared and checked before each round.
- **Measure learning with sequences.** Each sequence puts the tasks in random order, and R sequences give R observations ([@sec-one-system-state]); within a sequence, look at the learning curve. When two systems are compared, sequence r uses the same order on both.
- **Pair with and without memory.** The same episode is run once under each condition, and the difference is paired by episode.

An example set for illustration shows the benefit of pairing. Of 20 episodes with a returning customer, 14 succeed with memory and 8 without. Compared episode by episode, the two conditions differ in 8 episodes, of which 7 succeed only with memory and 1 only without. In the other 12 the result is the same under both.

The difference is 30 percentage points. The t interval paired by episode (19 degrees of freedom) runs from about 3 to 57 points: it excludes 0, but its lower end is very close to 0. Now treat the same counts as two unrelated groups of episodes and use the Newcombe interval of [@sec-code-grading-rates], made for the difference between two separate proportions. It runs from about −1 to 54 points and includes 0.

The two results of one episode tend to go together, since an easy episode succeeds under both conditions. Pairing uses this, and that is what moves the interval above 0. Twenty episodes can show that the memory is useful, but not how useful it is.

One trial of the long-running business project is itself a sequence, because every day of the year depends on the day before. The unit is the whole trial, and the scenario is one level above it ([@sec-one-system-layers]).

## Long-horizon tasks in the five projects {#sec-long-horizon-projects}

The full version of **travel booking and customer service** adds returning customers ([@sec-projects-travel]). A user books a ticket in the first session and mentions preferences in passing (a window seat, no red-eye flights), or changes the passenger information once. In the second session, a few days later in simulated time, they say only "book it like last time". The grader checks whether the order used the information from last time, and whether it used old information that the user had already changed. Each returning customer is one episode. The memory store is not cleared between the two sessions, and is cleared between episodes.

The exercise asks for only 5 such tasks, which cannot support a success rate. What they can show is whether the system under test uses its memory, whether the error is in writing or in reading, and what each failure looks like.

The long-horizon task of **unattended coding and operations** is a dependency migration or a large-scale refactoring that takes a person a whole day. The milestones can be groups of tests that pass one after another. First the code compiles, then it passes the unit tests, and finally the integration tests ([@sec-coding-tests]).

**Long-running business** is a long-horizon task to begin with. One trial lasts a whole year, and final funds are the primary metric ([@sec-metrics-cumulative]); this chapter adds the regular checkpoints. The agent's notes and its reminder tool are its memory, so a trial of a whole year also tests memory. The results of Vending-Bench are a reminder that failure does not necessarily come from a context that has filled up [@andon2025vending].

The starter version (`projects/operations/`) lasts only 30 days, with a checkpoint every 10 days. One of the scripts used to test the graders loses the thread on day 21 and stops doing business. Its final funds are above the no-op baseline in all 60 trials, so the total alone does not reveal it, while the checkpoint on day 30 fails every time. Another script treats a large order it has accepted as money already earned:

[![Two scripts run the same vending machine, with exactly the same customers. The second accepts every large order and never buys any stock. A grader that adds the accepted large orders to the cash says it made money; in the ledger it ends with exactly as much as doing nothing. Run by scripts, not by an AI agent; the shop is simulated.](../../projects/operations/video/operations.en.jpg)](../../projects/operations/video/operations.en.mp4)

The long-horizon task of **open-ended research** is an investigation of several days. Its milestones are intermediate products: the search plan, the list of sources, and the first draft, each judged by a judge model or by a person against a rubric ([@sec-research]).

The full version of the **mobile manipulation robot** adds long-horizon household tasks. Clearing a dining table, for example, is made up of a chain of subtasks such as picking and placing, opening and closing cabinet doors, and wiping. As in BEHAVIOR, the number of goal conditions met at the end divided by the total is the partial credit [@stanford2026behavior]. This chapter adds one more item: record the moment each subtask is completed, in the order of the subtasks, and report the completion proportion of each. BEHAVIOR sets the time limit of each task at 1.5 times the average length of the human demonstrations [@stanford2026behavior], which again takes human time as the scale.

::: {.principle}
**Question**: How do cost, baselines, and variance change as tasks get longer?

**Principle**: Long-horizon tasks are few and expensive, and every one of them needs staged checks. The longer the tasks, the more it costs to build them, to pay people for baselines, and to run each trial, and the fewer tasks and trials are possible. Yet the upper end of a time horizon and the interval of a result at the end are determined by exactly these few longest tasks. Give every long-horizon task several milestones judged from the state and record when each is reached, so that a failed trial too leaves a record of how far it got. When human time is the scale, state the source of the human baselines (formal baselines, public records, or the researchers' estimates) and the level of these people. State the version of the task set and the fitting method as well. For an agent with memory, the unit is the episode or the sequence, and the memory snapshot counts as the initial state. Every system and every sequence uses its own store, and with and without memory are compared in pairs.

**Simplest option**: A few tasks with milestones, reporting the completion proportion of each milestone. For example, 5 long-horizon tasks with 3 to 5 milestones each and 3 trials per task. Report the proportion that passes each milestone and the median time at which it is reached, and for each failed trial state which milestone it stopped before. Five tasks cannot support an overall success rate, so none is reported.
:::

## Design exercises {#sec-long-horizon-exercises .unnumbered}

::: {.exercise #exr-c30-1 title="Design a task that takes a person 8 hours and estimate the cost of evaluating it"}
For the project you chose, design a task that a human expert is expected to complete in 8 hours, give it milestones, and estimate what it would cost to turn it into an evaluation.

1. Write the task. State the initial state, the goal, and the success criterion, and where the "8 hours" comes from: a person actually did it once, past records of similar work, or your own estimate; state the level of this person.
2. Set the milestones. 3 to 5 of them, each judged from the state; write down which states the grader reads, the order of the milestones, and how a failed trial records where it stopped.
3. Estimate the three costs. Building: the person-days for setting up the environment, writing the grader, and the pilot. Human baselines: how many people, how many hours each, and at what hourly pay; if no one is paid, state where the time comes from. Each trial: the number of steps, the tokens, the wall-clock time, and the arrangements for interruption and resuming ([@sec-execution-long]).
4. Set the scale. Decide by [@sec-one-system-expensive] how many trials to run, and write down what these trials can show and what they cannot.

Readers with the long-running business project do an analysis instead. From the companion simulated data `data/operations/daily.csv` and `trials.csv`, compute for the four systems under test the share passed at the checkpoints on days 30, 90, 180, 270, and 365, with intervals by scenario, and compare with @fig-c30-milestones. Then use another check (for example, whether the funds are above the value of the no-op baseline on the same day) and see whether the conclusion changes.

Readers with the travel booking and customer service project can instead design 5 tasks with a returning customer. Each consists of two sessions, the second of which needs information from the first. At least 1 needs information that was changed, and at least 1 involves information that the user asked to have deleted in the first session. For each task write both checks, reading the store directly and giving a snapshot.

Readers with the robot project split one long-horizon household task into subtasks, give partial credit by goal conditions, and record the moment each subtask is completed. For the details of each project, see [@sec-app-exercises-c30-1] of [@sec-app-exercises].

Scale and estimate: one task, 3 to 5 trials. Set for illustration: with 4 hours and 20 million tokens per trial, 5 trials take 100 million tokens and 20 hours in all, or about 4 hours of wall-clock time in parallel. Setting up the environment, writing the grader, and the pilot take about 3 to 5 person-days. Paying 2 people for 8 hours of baseline each comes to about 1,600 dollars at 100 dollars an hour. The analysis for the long-running business project calls no model and takes about half a day. The 5 tasks with a returning customer are run 3 times each, and the second session is run separately 3 more times each from a given snapshot, about 30 trials in all.
:::

## Further reading {#sec-long-horizon-reading .unnumbered}

- @kwa2025measuring: the original paper on the time horizon method: how the tasks were chosen, how the human baselines were done, how the curve was fitted, and how the messiness of a task affects the success rate.
- @metr2026ai: what happens when this method is applied to tasks on which people can no longer provide a baseline; the appendices cover the baseline process, the lifecycle cost, and the example of continual learning.
- @wu2025longmemeval: the five abilities in a memory evaluation, how the histories are constructed, and a framework that separates writing, retrieval, and reading.
- @andon2025vending: a long-horizon environment that simulates running a business, with actual cases of derailing over long runs.
- @kang2025acon: a comparison with and without compaction on the same tasks, and how much is lost on tasks with many steps.
