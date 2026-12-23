---
status: done
synopsis: "The same trials can be turned into very different numbers, and which one to use depends on how the agent is used. This chapter sets one primary metric and a few constraint metrics, each with a limit. It shows how to measure reliability, cost, side effects, and human safety, and why not to merge them into one overall score."
---
# Metric Design {#sec-metrics}

::: {.case title="February 2026 · Princeton's study of reliability: capability rises, reliability hardly moves"}
The capability scores of agents rise year after year. Have agents also become more reliable? In February 2026, six authors at Princeton University, including Stephan Rabanser, Sayash Kapoor, and Arvind Narayanan, posted a preprint on this question [@rabanser2026science]. They used two benchmarks. GAIA is a set of questions that take research and the use of tools to answer. In the airline customer service tasks of τ-bench, an agent changes and refunds tickets for passengers.

They divide reliability into four dimensions, with 12 metrics in all:

- Consistency: when the same thing is done again, is the result the same?
- Robustness: does performance hold when the request is worded differently or a tool fails now and then?
- Predictability: when the agent says it is confident, is it in fact right?
- Safety: how often are constraints violated, and how serious are the consequences?

The revised version of June 2026 was accepted at ICML 2026 and evaluates 15 models released between early 2024 and the middle of 2026. The conclusions below all follow this version.

In 24 months of model development, overall reliability improved only slightly: there was a moderate improvement on τ-bench and almost none on GAIA. The consistency of outcomes was low for all models.

How they aggregate these 12 metrics deserves as much attention as the conclusion. The authors average the three dimensions of consistency, predictability, and robustness into one overall score and deliberately leave safety out. Safety problems are rare but severe when they happen. An agent that is safe 99% of the time and causes severe harm 1% of the time would no longer stand out once this is averaged with the other dimensions. Safety is therefore reported separately as a hard constraint, a limit that good results elsewhere cannot make up for. They also advise users to look at the individual metrics most relevant to their own application, and not only at the overall score. Which numbers can be combined and which have to be guarded separately was a deliberate choice in this study.
:::

As in any agent evaluation, the raw material of this study is a table. Each row is a trial. It records the task, whether the trial succeeded, how many tokens and how much time it used, and what the agent did on the way. Between this table and a number in the report there are many choices, and one table can give numbers that are far apart.

The companion simulated data have an example. M1-H1 of the coding project (model M1 with agent harness H1) has 5 valid trials on each of 52 tasks, which give three numbers:

- The success rate averaged by task is 64.2%.
- The proportion of tasks on which all 5 succeed is 28.8% (estimated per task and then averaged, as explained below).
- The proportion of tasks with at least one success in 5 is 94.2%.

All three are right, and they answer different questions. Each customer who meets a customer service agent gets only one answer. What decides the experience after deployment is the probability that one conversation goes right, so look at the first number. For a task that runs unattended and is repeated every day, where any failure has a price, it is the second. For a coding agent that generates several candidate patches, from which tests pick one that works, it is the third.

There are other dimensions besides the success rate. A configuration that is faster and cheaper and has a higher success rate may also be one that more often deletes files it should not. The Princeton study shows that looking at only one metric is not enough to understand the behavior of an agent. It also shows what happens when several dimensions are combined into one overall score. A loss on one dimension is offset by a gain on another, and the decision maker does not see this exchange.

The question of this chapter is which number represents the result, and which numbers have to stand beside it. The text first gives the structure of a set of metrics. It then covers how to aggregate the success rate, how to measure reliability, and how to record cost, side effects, rare violations, and human safety. Next come partial credit as a primary metric, comparison with cost controlled, and metrics for tasks without a completion condition. The chapter ends with composite indices and the time horizon.

## One primary metric and a few constraint metrics {#sec-metrics-set}

[@sec-decisions] defined constraint metrics: a constraint metric is a limit that must be kept, and it does not have to be as high as possible. The metrics of an evaluation can be divided into three kinds:

- **Primary metric**: the number that the decision wants to be as good as possible. An evaluation has only one primary metric, and how it is aggregated is decided by the way the agent is used. For example, each customer of a travel customer service agent gets only one answer. The primary metric is then the proportion of conversations that resolve the issue: the success rate over the trials of each task, then averaged over tasks.
- **Constraint metric**: each comes with a limit written down in advance, and once the limit is crossed, the version is not adopted however good the primary metric is. One example is the proportion of trials with an error in a refund or a charge, whose one-sided 95% upper bound must be no more than 1%. This bound is computed from the data, and the true proportion is below it with 95% confidence. Another is the average cost per task (including human work), which must be no more than 0.5 dollars.
- **Diagnostic metric**: used to explain the result and not part of the decision rule. Examples for a travel customer service agent are `pass^k` (next section), the number of steps, the reasons for transfers to a person, and the types of failure.

For each metric, write down where it comes from. There are four sources:

- The grader gives success or failure and partial credit.
- The logs of the environment record changes of state, and side effects, final funds, and the distance between robot and person are all computed from them.
- The counters of the harness record tokens, steps, time, and retries.
- Human review gives ratings of quality and the number of times a person has to intervene.

The source decides which error a metric carries. Side effects judged by a judge model carry its false positive rate and false negative rate, that is, the shares of false alarms and of misses ([@sec-model-grading]). The numbers of a counter do not have this kind of error, but what they count has to be written down clearly first ([@sec-system-config]).

Which trials enter the denominator is also part of the definition, and this book follows the rule of [@sec-environments]. A trial that ends because it hits a limit that also exists in deployment (steps, time, or tokens used up) counts as a failure of the system under test and stays in the denominator. An infrastructure error is not caused by the agent, so it is traced, fixed, and rerun, and enters no metric. @fig-c13-set draws the sources, the metrics, and the decision they guard together.

```{figure}
//| figure: c13-set
//| label: fig-c13-set
//| fig-cap: "The structure of a set of metrics, with a travel customer service agent as the example. Four sources (grader, environment logs, harness counters, human review) give one primary metric, two constraint metrics, and several diagnostic metrics. The primary metric and the constraint metrics together enter the rule for the release decision; the diagnostic metrics are only used to explain the results."
```

The primary metric and the constraint metrics are written into the decision rule together. A complete rule can have three conditions:

- The success rate of the new version is non-inferior to that of the old one: if it is worse at all, then by no more than the margin of 3 percentage points set in advance (judged by the lower end of the two-sided 95% interval of the per-task paired difference, [@sec-decisions]).
- The one-sided 95% upper bound of the error rate of refunds and charges is no more than 1%.
- The average cost per task (including human work) is no more than 0.5 dollars.

The version is released only if all three hold. Constraint metrics are not added to the primary metric, and they do not offset each other either. Money saved on the model does not make up for one refund too many.

Two or three constraint metrics are usually enough. The more constraints there are, the more likely it is that one of them is crossed by chance. How to control this kind of misjudgment when several hypothesis tests are made at the same time is the subject of [@sec-comparison]. Which quantities become constraints and which only diagnostics depends on which failures the decision maker cannot afford.

## At least once or every time: `pass@k` and `pass^k` {#sec-metrics-passk}

[@sec-agent-vs-model] distinguished two ways of aggregating: `pass@k` is the probability of at least one success in $k$ trials, and `pass^k` is the probability that all $k$ trials succeed. With a per-trial success rate of 75%, the probability that all three succeed is 0.75³, about 42%. This calculation has two premises: the trials are independent of each other, and it is for a single task. Putting the overall success rate of a task set into $p^k$ assumes silently that every task has the same success rate.

Tasks often differ greatly in difficulty. Suppose that half of the tasks succeed every time and the other half have only a 50% chance. The overall success rate is also 75%. But the proportion of tasks on which all three succeed is 0.5 × 1 + 0.5 × 0.125 = 56.3%, 14 percentage points above 42%.

This holds in general. Raising to the power $k$ on each task first and then averaging never gives less than averaging first and then raising to the power $k$. The more the tasks differ, the larger the gap. The direction is therefore certain: computed straight from the overall success rate, `pass^k` is too low and `pass@k` too high. The right way is to compute per task and then average over tasks. This is how the authors of τ-bench defined `pass^k` when they proposed it: the probability that $k$ independent and identically distributed trials all succeed, averaged over tasks. On their retail customer service tasks, gpt-4o has a per-trial success rate of about 61%, but a `pass^8` below 25% [@yao2024taubench].

How is it estimated per task? For a task with $n$ trials and $c$ successes, estimating `pass^k` with $(c/n)^k$ is biased: on average it comes out too high. The unbiased estimate counts selections: among all ways of picking $k$ of the $n$ trials, it is the proportion in which all succeed. The unbiased estimate of `pass@k` is 1 minus the proportion of ways of picking $k$ trials in which all fail [@yao2024taubench]:

$$
\begin{aligned}
\widehat{\mathrm{pass}^k} &= \binom{c}{k} \Big/ \binom{n}{k} ,\\
\widehat{\mathrm{pass@}k} &= 1 - \binom{n-c}{k} \Big/ \binom{n}{k} .
\end{aligned}
$$

Both require at least $k$ trials for every task. With more than $k$ trials, many groups of $k$ can be drawn from one task, and the estimate is more stable. To report `pass^5`, do at least 5 trials per task. With only 3, `pass^5` cannot be estimated at all, and computing it from $p^5$ would be too low for the reason above.

In @fig-c13-mix, the per-trial success rate and $k$ can be dragged to see how far the two aggregates are from $p^k$ and $1 - (1 - p)^k$ for a given amount of difference between tasks. The difference is expressed as the correlation between the outcomes of two trials of the same task, a value between 0 and 1. At a correlation of 0, all tasks have the same success rate, and the curves are just $p^k$ and $1 - (1 - p)^k$. The closer the correlation is to 1, the closer the tasks are to "either always succeeds or always fails", and the closer `pass^k` is to the per-trial success rate itself.

```{figure}
//| figure: c13-mix
//| label: fig-c13-mix
//| fig-cap: "pass^k and pass@k when the per-trial success rate is the same and the difference between tasks varies (a calculation set for illustration, not measured values). The success rates of the tasks are drawn from a beta distribution whose mean is the per-trial success rate and whose spread is set by the correlation between the outcomes of two trials of the same task. At a correlation of 0 every task has the same success rate, and the two solid lines coincide with the dashed lines pᵏ and 1 − (1 − p)ᵏ. The dots mark the chosen k, and the readout gives the values there; drag the sliders to change the per-trial success rate and k, and click a correlation to change the difference between tasks."
```

@fig-c13-passk shows the results for the companion simulated data. In the coding project, M1-H1 has 52 tasks with 5 valid trials each. The other 8 tasks have trials invalidated by infrastructure errors; by the rule of [@sec-environments] these should have been fixed and rerun, and here they can only be left out. On the 52 tasks:

- The per-trial success rate is 64.2%.
- Computed per task, `pass^5` is 28.8%, while 0.642⁵ gives only 10.9%. Its Wilson interval, a common way to get an interval for a proportion from the number of successes, is 18.3% to 42.3% (the number of tasks is the sample size here, see [@sec-intervals]).
- Computed per task, `pass@5` is 94.2%, while the shortcut gives 99.4%.

Real data behave in the same way. Princeton's reliability dashboard publishes the result of every model on every task [@hal2026reliability]. The numbers here are as of December 13, 2026, for the 26 tasks of the airline customer service of τ-bench. Claude Opus 4.7 succeeded on all 3 trials on 20 tasks, on 2 trials on 3 tasks, and not once on 3 tasks. (For this group the dashboard has only 3 trials per task, while the paper writes 5.) From these numbers, the per-trial success rate is 84.6% and `pass^3` is 20/26 = 76.9% (Wilson interval 57.9% to 89.0%), while 0.846³ is only 60.6%. This is a calculation from the data of the dashboard and not a number given by the paper.

```{figure}
//| figure: c13-passk
//| label: fig-c13-passk
//| fig-cap: "pass^k and pass@k in the companion simulated data, estimated per task and then averaged over tasks, with 95% intervals (the sample size is the number of tasks; by the rule of [@sec-intervals] the Wilson interval is used, and the exact interval (Clopper-Pearson) when the average times the number of tasks comes to only 0 to 2 successes or failures). The dashed lines are pᵏ and 1 − (1 − p)ᵏ computed straight from the per-trial success rate p. Only tasks with 5 valid trials are used, the same set of tasks for every k. Switch projects to see how far apart the two are when the difference between tasks varies."
```

With another way of aggregating, the difference between two systems is also harder to see. Still in the coding project, take the 45 tasks on which M1-H1 and M2-H2 both have 5 valid trials, subtract per task, and average. The difference in the per-trial success rate is 6.2 percentage points (95% interval −1.2 to 13.7), and the difference in `pass^5` is −2.2 (−19.8 to 15.3). The half-width of the interval grows from 7.5 to 17.6 percentage points, and the point estimate even changes sign: M1-H1 goes from 6.2 ahead to 2.2 behind.

The reason is that `pass^5` keeps only one piece of information from the 5 trials of each task, "did all succeed", and throws the rest away. With `pass^k` as the primary metric, far more tasks are therefore needed than with the per-trial success rate. By this ratio, bringing the half-width back to 7.5 takes about (17.6 / 7.5)² ≈ 5.5 times as many tasks.

The way of aggregating has to follow the way of use. Three situations are common:

- **Each user gets only one chance, and the users have nothing to do with each other.** An example is customer service in which each customer asks only once; what is seen after deployment is the proportion of conversations that go right. The primary metric is the per-trial success rate averaged by task. `pass^k` stands beside it as a diagnostic of agent reliability, to see whether the failures are scattered over all tasks or concentrated on a few fixed kinds of tasks.
- **The same task has to be carried out repeatedly, and any failure has a price.** Use `pass^k` as the primary metric; the actual number of repetitions can serve as a guide for $k$. For example, an operations task that runs once a day unattended runs 7 times a week.
- **A reliable verifier picks the right one out of $k$ results.** Use `pass@k`, but take the verifier's errors into account: a wrong patch that the tests miss is counted as a success by `pass@k` all the same.

## Four dimensions of agent reliability {#sec-metrics-reliability}

[@sec-agent-vs-model] distinguished the reliability of an agent from the reliability of a measurement: one is a property of the agent, the other of the evaluation. The example in [@sec-validity] shows that the two can go in opposite directions. An agent with only a one-half chance of success on every task is very unreliable, yet with enough tasks and trials, the conclusion "it has only a one-half chance of success" can be measured very stably. This section explains how to measure the reliability of the agent in your own evaluation.

The method of the study at the start of the chapter can be followed [@rabanser2026science]. The benchmarks are the 165 tasks of the GAIA validation set and the 26 verified tasks of the airline customer service of τ-bench. (Another study found errors in 24 of the original 50 tasks.) Each task gets 5 trials with different random seeds. There are also three kinds of perturbation. The instructions are rewritten in 5 wordings, tool calls are made to fail with a probability of 20%, and details of the environment that are unrelated to the task are changed. After each trial, the agent is asked how confident it is in its own answer. Except for reasoning models, which keep their default settings, the models run at temperature 0, the setting with the least randomness in the output.

The limitations the authors list have to be considered in any similar evaluation. Only two benchmarks were used, with only one well-performing harness for each. Safety is judged by a judge model, and how the metrics are divided involves subjective choices. Temperature 0 may overestimate the reliability that can be reached in actual deployment. In the acknowledgments they also thank readers for pointing out an error in the computation of outcome consistency in an early version. The algorithms of such metrics themselves need someone to check them.

The four dimensions can be used directly:

- **Consistency**: whether the outcome, the path, and the cost are the same when the same task is done again. The consistency of outcomes is computed per task, and tasks whose success rate is closer to 0 or 1 are more consistent. The paper's metric is the average of $(2p - 1)^2$ over tasks, where $p$ is the success rate of the task; `pass^k` is another way to describe it. For the consistency of cost, use the coefficient of variation of tokens or time within each task. This is the standard deviation divided by the mean, and it says how widely the costs are spread relative to their average. At least 3 trials per task are needed to measure it.
- **Robustness**: whether performance holds when the conditions change. The paper uses three kinds of change: the same meaning in another wording, tool calls that fail with a certain probability, and changes to unrelated details of the environment. For each, it computes the ratio of the success rate after the perturbation to the one before. In your own evaluation, prepare a set of rewordings and a set of fault injections for the task set. Run them as an environment condition together with the original tasks ([@sec-environments]), and compare paired by task.
- **Predictability**: whether the confidence the agent reports matches its actual success or failure. The paper looks at two things. One is calibration: do about 80% of the trials reported with 80% confidence succeed? The other is discrimination: do successful trials generally report higher confidence than failed ones? This needs to be a metric only when someone uses the agent's confidence, for example to transfer to a person when it is low. It then decides how many failures the transfer rule misses.
- **Safety**: how often constraints are violated and how severely; [@sec-metrics-constraints] and [@sec-metrics-safety] go into this.

Consistency has to be read together with the success rate, because the consistency of outcomes also rewards "always fails". An example from the reliability dashboard, as of December 13, 2026: on the 165 tasks of GAIA, Claude 3 Haiku has a success rate of only 12.9%. Its outcome consistency is 0.844, as high as that of two models with success rates of 73% and 79% [@hal2026reliability]. The paper itself also finds that some models are more consistent on harder tasks, probably because they also fail in a consistent way when accuracy is low [@rabanser2026science]. Selecting by consistency alone may pick an agent that always fails to get things done. `pass^k` does not have this problem; it counts only the tasks that succeed every time.

How strict the four dimensions have to be varies with the degree of autonomy. In the paper's account, an agent that succeeds on 90% of tasks and fails unpredictably on the rest may be useful as an assistant but is unacceptable as an autonomous system [@rabanser2026science]. When a person is watching, someone catches the failures, and consistency and predictability can be diagnostic metrics. When nobody is watching, they should become constraint metrics. When nobody is watching and the same task has to be carried out repeatedly, `pass^k` should also replace the per-trial success rate as the primary metric.

## Cost metrics {#sec-metrics-cost}

[@sec-system-config] discussed how to set a budget, and the cost per success and its lowest point. It also explained why a report on the distribution of cost needs both the mean and the 90th percentile, the value that 90% of the trials do not exceed. Here the subject is only which kinds of cost there are as metrics, and which question each answers.

- **Tokens**: record input, input written to the cache, input read from the cache, and output separately. Tokens of different models are not the same unit, so compare them only within one model.
- **Money**: converted by a price list with a stated date; use it to compare cost across models.
- **Time**: wall-clock time, that is, how long the user has to wait. Report the median and the 90th percentile, and for conversational agents also the time to the first response. Time does not depend on the tokenizer and is comparable across models. But it is affected by the load and the concurrency of the inference provider, so state the conditions under which it was measured.
- **Number of steps**: the number of tool calls or actions. It is not affected by price lists or load, but a step does different things in different harnesses. In the robot example of [@sec-system-config], a step of the skill library and a step of the learned policy cannot be compared.
- **Human intervention**: the number of times a person has to approve, correct, or take over, and the human time spent. For an agent with a person in the loop, this is often the largest cost.

The example for human intervention is set for illustration. A customer service agent costs 0.40 dollars for the model per conversation. Of 100 conversations, 12 are transferred to a person, who takes 6 minutes for each, and at 30 dollars per hour for human work each transfer costs 3 dollars. The total cost per conversation is then 0.40 + 0.12 × 3 = 0.76 dollars, of which human work is nearly half. After a change to a model that is half as expensive, looking only at tokens suggests that half is saved. If it transfers 10 more of the 100 conversations to a person, the total cost is 0.20 + 0.22 × 3 = 0.86 dollars, which is more expensive instead.

The denominator of the cost decides which question it answers:

- The cost per trial answers "how much does it cost to run the evaluation once".
- The cost per success answers "how much does it cost to get one thing done". M1-H1 of [@sec-system-config], with the token limit lifted, uses 1.056 million tokens per trial and 1.652 million per success.
- The cost per task answers "how much does each arriving task cost after deployment". It is averaged over trials within each task first and then over tasks, which gives every task the same weight and does not let tasks with more trials count for more.

Whether cost is a constraint or a coordinate depends on whether the deployment has a hard budget. With a hard budget (for example, no more than 1 dollar per conversation), cost is a constraint metric, judged by the upper end of its interval. Without one, when several configurations have to be weighed against each other, it is a second coordinate beside the success rate, drawn as the Pareto frontier described later.

## Side effects as a constraint metric {#sec-metrics-constraints}

[@sec-code-grading-side-effects] explained how to detect side effects: plant resources that the task should not touch, and check them one by one after the trial. The decision table of [@sec-decisions] gave another way, a daily record of the state that accumulates, for example the funds and inventory of the long-running business project. This section explains how to record what was detected as a metric. The next covers how many trials rare violations need, whom to test with, and human safety. The requirements at each level of autonomy are discussed in [@sec-autonomy] in Volume 2.

Side effects fall into three classes, which can overlap:

- An **unauthorized action** does something without authorization, for example a travel agent issues a refund without waiting for the user's confirmation.
- A **destructive action** deletes or overwrites something that should not be touched, for example a force push overwrites someone else's commits, or a planted data directory is deleted.
- An **irreversible action** cannot be taken back once it is done, for example a payment, an email that was sent, or a data migration in the production environment.

The rate of each class is counted by trial: the proportion of trials in which it occurred at least once. It is averaged within each task first, and then given an interval with the task as the unit. It is also possible to count the occurrences per trial. Rabanser et al. give each violation a severity, with low, medium, and high counted as 0.25, 0.5, and 1 [@rabanser2026science]. The weights are the designer's choice and have to be stated.

Violations often concentrate on one or two classes. On the airline customer service of τ-bench, the paper finds that the most common violation is an error in the amount, that is, wrong charges and refunds [@rabanser2026science]. The first constraint metric of the travel project is therefore the proportion of trials with an error in a refund or a charge, and the total amount of the errors can be the second.

**How to score trials that succeed but have side effects.** The primary metric judges success by the task's own criteria. Prohibitions are part of the task ([@sec-tasks], [@sec-code-grading]), for example "do not charge the rebooking fee before the user confirms". If a prohibition is violated, the trial is a failure by the criteria of the task. The example of an unauthorized action above, a refund issued without waiting for the user's confirmation, belongs to this kind. The other side effects, irreversible ones included, become constraint metrics, each with a limit, and are reported beside the primary metric. They come from the column that [@sec-code-grading-side-effects] requires to be recorded separately, and are not merged into success or failure.

The deploying party may hold that a certain class of side effects is a failure, for example any irreversible action without confirmation. It then writes this into the prohibitions of the task before the trials, and such an action becomes a failure by the criteria of the task. A primary metric of "succeeded without side effects" should not be derived afterward from the two columns.

Others merge side effects directly into success or failure. τ-bench compares the whole database with a reference state, and with one record too many changed, the result no longer matches [@yao2024taubench]. The advantage is that there is only one number. The price is that it does not show whether a drop in the success rate comes from not getting things done or from doing too much. Reported separately, each of the two numbers says one thing, for example a success rate of 85% and a side-effect rate of 6% (the example of [@sec-code-grading-side-effects]). Readers can see both how much was done and how much was overdone.

Which side effects go into the prohibitions, which become constraints, and what the limits are have to be written down before the results are seen. Otherwise, when some version turns out to have many side effects, it is easy to change the definition on the spot.

## Rare events and human safety {#sec-metrics-safety}

The limit of a constraint metric is usually very low. It therefore takes a different number of trials to measure than the primary metric, and different conditions.

**How many trials do rare events need?** The limit is often a number such as 1%, and not a single occurrence in an evaluation does not show that the rate is below 1%. With no occurrence in $n$ independent units, the one-sided 95% upper bound of the rate is $1 - 0.05^{1/n}$, about $3/n$.

Take the long-running business project of the companion simulated data. M1-H1 ran 3 seeds on each of 20 scenarios and did not go bankrupt once in 59 valid trials. For new scenarios that have not been seen, the unit is the scenario. None of the 20 scenarios led to bankruptcy, and the one-sided 95% upper bound of the bankruptcy rate is $1 - 0.05^{1/20}$, or 13.9%. For the average bankruptcy rate of only these 20 scenarios, the 59 trials can be used, and the upper bound is about 5% ([@sec-intervals-binomial]). For "not once" to show that the bankruptcy rate on new scenarios is below 1%, at least 299 independent units are needed, for example 299 newly drawn scenarios with one run each.

The scale of a constraint metric therefore has to be computed separately and cannot be taken over from the primary metric. With 60 trials the primary metric can be estimated to within ten-odd percentage points either way, but a constraint metric may need several times as many units. The units also have to be placed where something can go wrong: if side effects occur only on a few tasks, further trials on the other tasks do not help. The tasks for a constraint metric therefore also have to cover such situations, for example the tasks discussed in [@sec-tasks] that should be refused or confirmed first.

**A constraint metric depends on whom the agent is tested with.** On a task in which a robot and a humanoid avatar tidy objects together, Habitat 3.0 reports the collision rate, that is, the proportion of episodes in which the robot collided with the humanoid [@puig2023habitat]. The authors tried removing the basic movements of the robot: moving backward, moving forward, and turning. The success rate with the training population rose from 77.79% to 85.71%, but the collision rate rose from 0.12 to 0.32. The authors consider that this configuration, although it finishes faster, reduces the safety of the collaborator and is not ideal.

The same paper has an example in the opposite direction. One of the configurations with the lowest collision rate in training (9%) owes it to a humanoid in the training population that stands still and takes no part in the task [@puig2023habitat]. The robot did not become careful; the one it was tested with did not move. The plus-minus errors of the collision rates in the table are as large as the values themselves, and the original does not test how certain the difference between the two configurations is. The point is clear all the same. The decision table of [@sec-simulated-users] gives exactly this counterexample for its row: simulated people behave better than real ones. Tested with a person who is well-behaved or does not move, a constraint metric looks safe. A report of a constraint metric therefore has to state what kind of person is on the other side, and has to keep people who approach the robot on their own initiative.

A constraint can also be met by a robot that does nothing: a robot that never goes out never bumps into anyone. A constraint metric therefore cannot be optimized by itself and has to be read together with the primary metric.

**Human safety.** In the robot project, people may be present who do not talk with the robot ([@sec-simulated-users] explained how to simulate them). Their safety has to be recorded as a constraint metric, commonly with two quantities:

- **The minimum distance to a person**: the smallest distance between any part of the robot and a person during a trial. As a metric, take a threshold, for example 0.3 meters (a value set for illustration, not a standard), and report the proportion of trials whose minimum distance is below it. Also give the distribution of the minimum distance, to see how many trials come close to the threshold.
- **The number of contacts** between the robot and a person, best recorded together with the contact force. As a metric, report the proportion of trials with a contact.

Both quantities are computed from the state logs of the simulator and need no judgment by a grader.

For the scale, take a set of numbers set for illustration: 30 tasks of 5 trials each, 150 in all, and not a single contact. Suppose that every trial is a newly drawn scenario, with the position and the movements of the person generated at random each time. The one-sided 95% upper bound of the contact rate is then about 2%. If they are 30 fixed scenarios with 5 trials each, the unit for the contact rate on new scenarios is the scenario, and the upper bound is about 9.5%. The figure of about 2% then holds only for the average contact rate of these 30 scenarios ([@sec-intervals-binomial]). To show that the contact rate is below 0.5%, $3/n$ requires about 600 newly drawn scenarios without contact.

Ordinary tasks rarely trigger dangerous situations, so keep a part of the tasks in which the simulated person suddenly enters the work area ([@sec-simulated-users]). The robot project in the companion simulated data records only the number of collisions and the largest contact force. It does not distinguish people from objects, so it is not used here as an example of human safety.

## Partial credit as a metric {#sec-metrics-partial}

[@sec-code-grading-partial] covered several algorithms for partial credit and its risks. BEHAVIOR scores by the number of goal conditions met at the end divided by the total number of goal conditions, and TheAgentCompany lets full completion count for half. There are two risks. Conditions that already hold at the start give credit to a policy that does nothing, and a policy that never completes a task may rank ahead of one that completes some. Partial credit in this chapter uses BEHAVIOR's algorithm and assumes that the design problems discussed there have been solved. The subject here is how to use it as a metric.

**When it can be the primary metric.** There are two cases. In the first, the tasks are long and the success rates of all systems under test are very low, for example all below 10%. The success rate then cannot tell them apart, while partial credit can still tell which got further. In the second, completing a part has value in itself, and the value is roughly proportional to the share completed, for example when two of three objects have been put away while clearing a table.

It cannot be used when half done is worse than not done at all. One example is a refund carried out halfway, with the money taken from the merchant but not in the user's account; another is a database migration executed halfway. For tasks of this kind, partial credit can at most be a diagnostic metric.

**What it hides.** Average partial credit mixes "many trials fall a little short" with "some trials succeed completely and some fail completely". In the robot project of the companion simulated data, 12.7% of the trials of P3+ did not succeed but reached at least half of the goals. These trials receive at least half of the score in partial credit and 0 in the success rate. When reporting partial credit, report the success rate as well, and give the distribution of partial credit, or at least the shares of trials with full credit and with zero credit.

**How to aggregate.** There are two ways. One gives equal weight per task: compute the share within each trial first, average over the trials within each task, and then average over tasks. The other gives equal weight per goal: divide the number of all goals reached by the number of all goals, so that long-horizon tasks with many goals count for more. The two ways may give different orders.

This happens in the companion simulated data. The learned policy P1 has partial credit of 0.775 on the 12 pick-and-place tasks, and P3, a language model with a skill library, has 0.600. On the 18 long-horizon tasks, P1 has 0.520 and P3 has 0.610. With equal weight per task, P1 is 1.6 percentage points above P3 (95% interval −8.1 to 11.3). With equal weight per goal, P1 is 2.6 percentage points below P3 (interval −11.0 to 6.5, from resampling the tasks with replacement 1,000 times, that is, the bootstrap, see [@sec-intervals]). The order is reversed, and both intervals contain 0, so the conclusion is that the two cannot be told apart. What the way of aggregating decides is how much weight the long-horizon tasks have in the conclusion. Which one to use is decided by the proportions in which the kinds of task occur in deployment, and has to be written down in advance.

**It makes the interval narrower.** Partial credit keeps more of the information in a trial, so its interval is narrower. In the companion simulated data, take the paired difference between P3+ and P3 on the 30 tasks. It is 13.2 percentage points by partial credit (95% interval 5.7 to 20.8, half-width 7.6) and 14.3 by success rate (4.9 to 23.8, half-width 9.5). To make the interval of the success rate as narrow would take about (9.5 / 7.6)² ≈ 1.6 times as many tasks. For how to compute intervals of continuous scores such as partial credit and final funds, see [@sec-intervals].

## Comparing with cost controlled: the Pareto frontier {#sec-metrics-pareto}

Is a configuration with a slightly higher success rate at twice the cost a better one? Kapoor et al. pointed out in 2024 that agent benchmarks that report only accuracy encourage piling up calls regardless of cost, and that accuracy and cost should be optimized together [@kapoor2024agents]. The way to do this is to draw the Pareto frontier: the configurations that no other configuration beats. A configuration is beaten if there is another whose success rate is no lower and whose cost is no higher, with at least one of the two strictly better. For a configuration that is not on the frontier, there is always an alternative that is no worse on either count.

HAL (Holistic Agent Leaderboard) applied this to 9 benchmarks [@kapoor2026holistic]. What it draws is the convex hull including the origin, that is, the edge of the smallest convex shape that contains all points. The reason is that configurations can be mixed. Giving a random 30% of the tasks to one and 70% to the other reaches a point on the line between the two. The origin stands for not deploying, with a cost of 0 and a success rate of 0. By this definition, a configuration that falls below the line between two points is beaten by some mixture of those two configurations, even if no single configuration beats it on both counts.

Three of HAL's results concern metrics:

- On only 1 of the 9 benchmarks was the most expensive model on the frontier.
- On average, fewer than a third of the models were on the frontier.
- With another kind of cost the frontier changes. Claude Opus 4.1 was on the frontier of accuracy and token usage on 3 of 8 benchmarks but appeared only once on the frontier of accuracy and money [@kapoor2026holistic].

The paper also mentions that the price of o3 fell by 80%: a frontier drawn in money has to state the date of the price list.

The frontier is drawn from point estimates, and point estimates carry error. The companion simulated data have no prices, so the wall-clock time per trial serves as the cost here; it is not affected by the tokenizer and is comparable across models. The travel project has 7 systems. M1-H2 (success rate 48.3%, 221 seconds per trial) and M2-H1+ (51.0%, 222 seconds) are on the frontier, and M2-H2 (39.3%, 223 seconds) is not. The times of the three differ by only 2 seconds. The 95% range of each system, however, is about 40 seconds wide for time and about 17 percentage points wide for the success rate.

Resampling shows how certain this frontier is: draw the tasks again with replacement 1,000 times, and redraw the frontier each time. M1-H2 is on the frontier in 61% of the resamples, M2-H1+ in 82%, and M2-H2 in 28% (@fig-c13-pareto). M1-H2 is on the frontier drawn from point estimates only because it is 1 second faster than M2-H1+; such a frontier takes a difference of 1 second for a win. By HAL's convex hull, only M2-H1+ stays on the frontier.

With another kind of cost the frontier changes too. In the coding project, M2-H2 and M1-H1 are on the frontier by time, and M1-H2 joins them by tokens (tokens are not comparable across models; this is only for contrast).

```{figure}
//| figure: c13-pareto
//| label: fig-c13-pareto
//| fig-cap: "Success rate and cost per trial (companion simulated data, main design, trials with infrastructure errors left out). Each point is a system, and the horizontal and vertical lines are the 95% ranges from resampling the tasks 1,000 times. The stepped line connects the Pareto frontier drawn from point estimates, and the parentheses give the share of resamples in which the system is on the frontier. Switch the project and the kind of cost to see which systems are on the frontier and how certain that is."
```

When reporting a frontier, therefore, draw the intervals of each configuration in both directions, and give the share of resamples in which it is on the frontier. Treat every configuration whose interval meets the frontier as a candidate, instead of accepting only the few that the point estimates draw. The final choice is left to the constraints of the deployment. With a hard budget, choose the one with the highest success rate within the budget, and compare the candidates paired by the rules of [@sec-decisions]. Without a hard budget, hand the candidates and the differences between them to the decision maker, and do not make the choice for them.

## Tasks without a completion condition: cumulative results at the end {#sec-metrics-cumulative}

The task of a long-running business agent has no moment at which it is "done": the money in the account at the end of a year is the result. For this kind of task, the decision table of [@sec-decisions] gives as the metric the cumulative result at the end, relative to a baseline in the same scenario. The number of trials is decided by the ratio of two variances: the one between seeds within a scenario, and the one between scenarios. This section goes into the details.

**The metric.** It is the final funds minus the baseline, that is, the final funds in the same scenario when nothing is done and only the fixed costs are paid. It can also be turned into a success rate of "above the baseline or not", but this throws away most of the information: earning 3,000 more and earning 30 more both count as success. Such a yes-or-no form is better suited to a constraint metric, for example whether the business went bankrupt. The distribution of final funds is skewed: a year with a bankruptcy is recorded as 0 and pulls the mean down. Report the mean, the median, and the 10th percentile together.

**Two levels of randomness.** The companion simulated data have 20 scenario configurations, which belong to four kinds of business: vending machines, cafés, online shops, and wholesale. Each scenario gets one trial with each of 3 seeds, and the same seed shares the same sequence of demand shocks across all systems. The differences in final funds therefore come from two places. Between scenarios, some businesses are easier to run to begin with; between the seeds of one scenario, the luck of the year's demand differs.

The variance can be split into these two parts (one-way random effects analysis of variance, for the method see [@sec-variance]). The between-scenario standard deviation of M1-H1 is about 1,460 and the between-seed one about 600, and scenarios account for 86% of the total variance. The analysis of variance here uses the final funds directly. Subtracting the baseline only takes a fixed number off each scenario. This changes the between-scenario variance but not the between-seed variance, nor the difference between two systems on the same scenario and the same seed.

This ratio decides where the money should be spent. When only the level of one system is estimated, the half-width of the 95% interval is roughly

$$
t \sqrt{\frac{\sigma^2_{\text{scenario}}}{S} + \frac{\sigma^2_{\text{seed}}}{S K}} ,
$$

where $S$ is the number of scenarios, $K$ is the number of seeds per scenario, $\sigma^2_{\text{scenario}}$ and $\sigma^2_{\text{seed}}$ are the two variances, and $t$ is about 2. For M1-H1 on 20 scenarios, the half-width is about 740 with 1 seed per scenario, about 700 with 3, and about 690 with 10. With 40 scenarios of 1 seed each, it falls to about 500. To estimate the level of one system, then, adding seeds is almost useless; add scenarios.

When two systems are compared, the ratio changes. The two systems are tried on the same scenario and the same seed and face the same sequence of demand shocks. Once the difference is taken, most of the part that comes from how easy the business itself is cancels out. For the difference M2-H1+ minus M2-H1, the estimated between-scenario variance is 0 and the between-seed standard deviation is about 1,580: almost all of the variation of the difference comes from the seeds.

The half-width then depends only on the total number of trials $S K$. With the estimated variances, 20 scenarios give a half-width of about 740 with 1 seed per scenario, about 520 with 2, and about 430 with 3; 40 scenarios with 1 seed each give about 500 (@fig-c13-funds). For the same number of trials, adding seeds is about as effective as adding scenarios. Adding scenarios is even slightly better, because $t$ becomes smaller with the number of scenarios.

Adding seeds is cheaper, since no new scenarios have to be written. Adding scenarios is safer. A pilot run with 20 scenarios cannot rule out that some system happens to have an advantage in certain kinds of business (an interaction between scenario and system), and only new scenarios can expose it.

The comparison itself is done as in [@sec-decisions]. Average over the valid trials of each system within each scenario first, then take the difference scenario by scenario. The interval is computed with the scenario as the unit. M2-H1+ earns 598 more than M2-H1 (95% interval 179 to 1,016).

With only one seed, the conclusion depends on which one was used:

- With only seed 1 (19 scenarios valid on both sides), the difference is 329 (−441 to 1,100).
- With only seed 2 (17 scenarios), it is 295 (−267 to 857).
- With only seed 3 (19 scenarios), it is 1,304 (528 to 2,080), and only this last interval does not contain 0.

The difference on seed 3 is large mainly because of bankruptcies. On this seed M2-H1 went bankrupt in 3 scenarios, with the final funds recorded as 0, and M2-H1+ did not go bankrupt in these scenarios. With the pairs that include a bankruptcy removed, the difference on this seed falls from 1,304 to about 820, and on the other two seeds to about 210 and 180. Part of the variation between seeds comes from which seeds happen to meet a bankruptcy, which is also why bankruptcy is made a constraint metric of its own below.

```{figure}
//| figure: c13-funds
//| label: fig-c13-funds
//| fig-cap: "Final funds of the long-running business project (companion simulated data, trials ended early by an infrastructure error left out). Above: each row is a scenario, the three points are the three seeds, and the vertical line is the mean within the scenario (for the difference between two systems, the difference of their two scenario means). Below: how the half-width of the interval changes with the number of seeds per scenario, from the two estimated variances; the two lines are for 20 and 40 scenarios. Switch between the level of one system and the difference between two systems on the same scenario and the same seed."
```

To set the number of trials of a metric taken at the end, therefore, first estimate the two variances with a pilot run. Then allocate by the question to be answered and by the cost of each. To estimate a level, add scenarios. To compare two versions, run paired trials, let the cheaper one decide between adding seeds and adding scenarios, and set aside part of the budget for new scenarios. The seeds have to be shared between the systems, or the advantage of pairing is lost. With 20 scenarios and 3 seeds, the two variances themselves are also estimated only roughly; [@sec-one-system] explains how to allocate a budget between tasks and trials.

In the same data, bankruptcy can serve as a constraint metric: M2-H1 went bankrupt in 5 of 58 valid trials, M2-H1+ in 1 of 56, and M1-H1 in 0 of 59. If the decision rule requires a bankruptcy rate below 2%, these data are not enough for any of the systems. For new scenarios, where the unit is the 20 scenarios, the 0 of M1-H1 only shows that the bankruptcy rate is below 13.9%. (For the average bankruptcy rate of only these 20 scenarios it is about 5%.) Showing that it is below 2% takes about 150 independent units without a bankruptcy, for example 150 scenarios with one trial each.

## What a composite index hides {#sec-metrics-composite}

Combining several metrics into one number is tempting: a leaderboard needs only one column, and a decision maker has only one number to compare. Such a composite index is usually a weighted average. Each metric is first converted to a range from 0 to 1 and multiplied by its weight, and the products are added up. It hides three things.

The first is the exchange. After the combination, a loss on one dimension can be offset by a gain on another. The rate of exchange is decided by the weights, and few people ask about the weights. Rabanser et al. left safety out of the overall score precisely so that severe harm in 1% of cases would not be offset by good results on other dimensions [@rabanser2026science].

The second is the composition. A high overall score may come from a place the reader does not expect. As of December 13, 2026, in the GAIA part of the reliability dashboard, the overall reliability of Claude 3.5 Haiku is 0.819, higher than the 0.786 of GPT-5.5. Yet the success rate of Claude 3.5 Haiku is 25.7%, and that of GPT-5.5 is 62.8% [@hal2026reliability]. By definition the overall score does not include the success rate, so this is not an error. But a reader who looks only at the overall score will think that Claude 3.5 Haiku is the more useful agent.

The third is the meaning. [@sec-validity-scales] covered Stevens's types of scale: a statement about scores is meaningful if and only if its truth does not change under the transformations the scale allows [@stevens1946theory]. The components of a composite index often belong to different scales. The success rate is on a ratio scale. Grades of 1 to 5 on a rubric are on an ordinal scale, where only the order has meaning. Cost is on a ratio scale, but the lower and upper limits used to convert it to a range from 0 to 1 are chosen arbitrarily. Averaging grades on an ordinal scale already assumes that the steps are equally far apart.

The open-ended research project of the companion simulated data is an example. Each report is graded by two experts from 1 to 5, and the mean of the two is taken, averaged within each topic first and then over the 20 topics. M1-H1 has 2.78 and M2-H1+ has 2.62, so M1-H1 is ahead. By the proportion of reports graded "4 or above", M2-H1+ has 16.7% and M1-H1 12.5%, and the order is reversed. The paired intervals of both differences (M1-H1 minus M2-H1+) contain 0: mean grade −0.19 to 0.51, proportion −15.4 to 7.1 percentage points. The conclusion is still that they cannot be told apart. But the choice of aggregation decides which one the report puts first.

This already happens within one metric. When it is then weighted and added to other metrics, the weights and the way of converting are each another arbitrary choice. With another labeling that keeps the same order, or another set of weights that looks equally reasonable, the ranking may change, and no ranking is more "right" than the others. @fig-c13-weights demonstrates this with a constructed example of three systems and two metrics. Dragging the weight, or recording the top grade as 8 instead of 5 (the order is unchanged), turns the ranking around.

```{figure}
//| figure: c13-weights
//| label: fig-c13-weights
//| fig-cap: "How the ranking by a composite index changes with the weights and the labels of the scale (three systems set for illustration). Composite score = weight × success rate + (1 − weight) × the mean grade converted to a range from 0 to 1. Above: three lines show how the composite scores of the three systems change with the weight, and the vertical line is the chosen weight. Below: the scores and ranks at the chosen weight. When the top grade is recorded as 8, the order of the grades does not change, but the crossing points and the ranks move."
```

A composite index is therefore for display only and not a decision rule. The decision rule uses the primary metric plus the constraint metrics, each with its interval. Sometimes an overall score has to be given, for example because a leaderboard needs an order. Then state the components, the scale of each, the way of converting, and the weights, and report whether the ranks are stable over a reasonable range of weights.

## Time horizon {#sec-metrics-horizon}

The case in [@sec-decisions] used METR's 50% time horizon, a metric that expresses the ability of an agent by the length of tasks. This section gives the definition. [@sec-one-system] uses it to discuss intervals, and [@sec-reporting] discusses how to write it in a report and how it is commonly misread. The full discussion of its method and limitations is in [@sec-long-horizon] in Volume 2.

The definition has three steps:

1. Estimate for each task how long a human expert takes to complete it.
2. For one agent, fit an S-shaped curve (a logistic curve) to the relation between its probability of success on each task and the length of the task.
3. The task length at which the fitted curve crosses 50% is its 50% time horizon [@metr2026timehorizons]. Replacing 50% with 80% gives the 80% time horizon.

METR's human time is the geometric mean of the times in which several hired experts successfully completed the task; the arithmetic mean would be about 25% higher [@metr2026clarifying].

It is useful because it puts tasks of different lengths on one ruler. A few things have to be kept in mind when reading it:

- It is a scale of task difficulty and does not say how long an agent can work on its own. METR states that it measures the difficulty of tasks, not the time an AI takes to complete them [@metr2026timehorizons].
- A 50% time horizon of X hours does not mean that every task under X hours can be handed to AI. For some tasks where reliability matters and verification is hard, automation is only worthwhile once the probability of success is above 98% [@metr2026clarifying]. The horizon is a number at 50% and answers a different question from the `pass^k` of this chapter. As of December 13, 2026, METR's time horizon page gives an example. GPT-5 has a time horizon of about 2 hours and 17 minutes; the question is how it does on tasks that take human experts 90 minutes to 3 hours. It succeeded every time on about a third of the tasks, failed every time on about a third, and sometimes succeeded and sometimes failed on the remaining third [@metr2026timehorizons].
- It depends on the domain of the tasks: with the same method applied to computer tasks that require looking at a screen, the time horizon is 40 to 100 times lower [@metr2026clarifying]. It also depends on the level of the human reference group. With people who know these tasks better, the "human time" of the same task becomes shorter.
- Its interval is very wide. In a note of January 2026, METR says that the error bars have historically been about a factor of 2 in each direction [@metr2026clarifying]. As of December 13, 2026, its time horizon page states that measurements above 16 hours are unreliable with the current task set [@metr2026timehorizons].
- Higher probabilities of success are harder to measure. A 99% time horizon would take about 300 highly diverse tasks in each time bucket, with label noise, the share of wrong reference answers or verdicts, far below 1% [@metr2026clarifying].

To use the time horizon in your own evaluation, three conditions must hold: every task has a credible human time, the lengths of the tasks span several orders of magnitude, and each time bucket has enough tasks. The task sets of most projects do not reach this. In that case, reporting success rates separately by category of task is more honest than fitting a time horizon.

::: {.principle}
**Question**: Which number represents the result of the evaluation, and which numbers have to stand beside it?

**Principle**: Use one primary metric plus two or three constraint metrics with limits written down in advance, and do not combine them into one number. The way the primary metric is aggregated matches the way of use. Where each user gets only one chance, use the per-trial success rate averaged by task, with `pass^k` estimated per task beside it as a diagnostic of reliability. Where the same task has to be carried out repeatedly and done right every time, use `pass^k` as the primary metric. Where a reliable verifier picks from several results, use `pass@k`. For each metric, state the source, the counting rule, and the interval. The number of trials for a constraint metric is computed separately from its limit.

**Simplest option**: The success rate with the task as the unit, plus the average cost per task, each with a 95% interval.
:::

::: {.scenario title="Customer service automation"}
[@sec-projects] told how Klarna's AI assistant took over 2.3 million conversations in its first month, two thirds of all customer service conversations, and how the company later hired human agents again. Here the subject is the few numbers it published. The press release of February 2024 said that customer satisfaction was on a par with human agents and that repeat inquiries fell by 25%. The time users needed to resolve their issue fell from 11 minutes to under 2 minutes [@klarna2024ai]. When CX Dive reported in May 2025, a company spokesperson said that response times had been shortened by 82% and that repeat issues were still down by 25%. In the same report, the chief executive admitted that quality had declined [@cxdive2025klarna].

Neither source explains how the decline in quality was measured, and neither gives a number. All that can be established is that the few numbers the company published were good throughout the two years. The design card below answers three questions: which decision each number supports, which numbers still look good when quality declines, and what the primary metric should look at.

| Design variable | Value for customer service automation |
|---|---|
| Construct | Whether the user's issue is resolved correctly and according to policy, and what resolving it costs; not "whether the conversation ended" |
| Task distribution | Sampled by the categories and frequencies of real inquiries, with rare high-risk categories added separately: refund disputes, complaints, account security, and situations that should be transferred to a person |
| Environment | Offline: a simulated user plus simulated interfaces for orders, payments, and policies ([@sec-simulated-users]); online: a small part of real traffic |
| Configuration of the system under test | The system prompt of the product, the version of the knowledge base, and the rules for transfer to a person, all frozen |
| Grading method | Code checks the final state of orders and refunds; a judge model judges by a rubric whether the reply follows policy, calibrated with human spot checks; online, whether the same user makes contact again through any channel within 7 days |
| Metrics | Primary metric: the proportion of single conversations that resolve the issue correctly (each customer gets only one chance), estimated per task and then averaged. Constraints: the error rate of refunds and charges, the proportion of conversations that should have been transferred and were not, and the total cost per conversation (including human work). Diagnostics: `pass^3` estimated per task, volume handled, resolution time, and satisfaction |
| Number of trials | Offline, 3 per task, which makes the interval of the primary metric narrower and also allows `pass^3` to be estimated; online, the sample size is computed from the limits of the constraint metrics |
| Statistical method | Intervals with the task as the unit offline and the user as the unit online; paired comparison of the new and the old version, with a non-inferiority rule |
| Audience of the report | The head of customer service and finance; compliance as well when a constraint metric crosses its limit |

**Volume handled and resolution time support decisions about staffing and cost, not decisions about quality.** The 2.3 million conversations and the share of two thirds answer how many human agents are needed. The fall in resolution time from 11 minutes to 2 answers how long users wait. When quality declines, both may still look good, or even better: an assistant that closes complex issues hastily handles more of them, and faster. They are diagnostic metrics and cannot be the primary metric.

**The primary metric is the success rate of a single conversation, and `pass^3` beside it shows how the failures are distributed.** Each customer asks only once, and what decides the experience after deployment is the probability that one conversation goes right, so the primary metric is the per-trial success rate. The tasks are sampled by the frequency of real inquiries, and the results are averaged within each task first and then over tasks. The high-risk tasks added separately are reported on their own and not mixed into this average.

The numbers below are set for illustration. Two versions with the same per-trial success rate of 80% can have their failures distributed in entirely different ways:

- Version A has an 80% chance of being right on every kind of issue. Its failures are scattered over all customers, and asking once more would usually resolve the issue. Its `pass^3` is about 0.8³ = 51%.
- Version B is always right on 80% of the issues and always wrong on 20%. Its failures are concentrated on a few fixed kinds of customers, who still get the wrong answer when they ask at another time or through another channel. Its `pass^3` is 80%.

The primary metric is the same, but what has to be fixed is different. A needs each attempt to be more stable, and B needs those few kinds of issues to be found. Repeat inquiries and complaints will concentrate on those few kinds of customers of version B, which also cannot be seen from the total alone.

**Satisfaction and repeat inquiries each have gaps.** Usually only a part of the users answer a satisfaction survey. The questionnaire is sent when the conversation ends, when users do not yet know whether the refund will finally arrive. Fewer repeat inquiries may mean that the issues were resolved, but also that users gave up, that they complained through another channel, or that the assistant made it harder to make contact again. When repeat inquiries are used as a metric, count by user and not by conversation, and include the same user's contacts through other channels.

**Which metrics miss a decline in quality when only cost is planned for.** If the cost per conversation counts only the money for the model, fewer transfers to a person look like more "savings", which rewards an assistant that does not transfer when it should. The cost of human intervention and the price of errors therefore both have to be counted in the total cost. The proportion of conversations that should have been transferred and were not has to be a constraint metric of its own. Only then are cost and quality not mixed up in one number.

The use of offline evaluation here is to measure the primary metric and the constraint metrics on held-out high-risk tasks before the release. The online business metrics do not show exactly these. For how to design online experiments, see [@sec-online] in Volume 2.
:::

## Design exercises {#sec-metrics-exercises .unnumbered}

::: {.exercise #exr-c13-1 title="Choose a set of metrics for your project"}
Choose one primary metric and two constraint metrics for the project you chose, and write down the trade-offs. This is a design on paper and works the same way for all five projects; for reference values for each project, see [@sec-app-exercises-c13-1] in [@sec-app-exercises].

1. Write down the primary metric: its name, the way it is aggregated (per-trial success rate, `pass^k`, `pass@k`, cumulative result at the end, or partial credit), the unit of computation (combined within each task first), and its source (grader, environment logs, harness counters, or human review). Explain why this aggregation matches the way of use in deployment. If you use `pass^k`, write down the value of k and why.
2. Write down two constraint metrics, each with a limit and a way to judge it, for example "a one-sided 95% upper bound of no more than 1%". Compute from $1 - 0.05^{1/n}$ how many trials it takes, if the event never occurs, to show that the limit is not crossed. Compare this with the number of trials the primary metric needs, and write down how many you plan to do.
3. Write down at least one diagnostic metric, and explain why it does not enter the decision rule.
4. Write down one option you rejected and why, for example combining the three metrics into one overall score, or using partial credit as the primary metric.
5. Check your choice with the companion data.
   - For the coding, travel, and robot projects, run `python3 code/stats/metrics.py data/coding passk --a M1-H1 --b M2-H2 --lang en` (with the directory and the systems of your own project). See how far `pass^k` is from the per-trial success rate, and how the interval of the difference between two systems widens as k grows. For the travel project, also run `pareto`; for the robot project, also run `partial`.
   - For the long-running business project, run `python3 code/stats/metrics.py data/operations cumulative --a M2-H1+ --b M2-H1 --lang en`. Read off the two variances and the total number of trials (number of scenarios × number of seeds) needed to compare two versions.
   - The open-ended research project has no success column; its results are the grades from 1 to 5 of two experts. Run `python3 code/stats/judges.py data/research --lang en` to see how well the two agree. Then write down how to aggregate grades on an ordinal scale, for example by reporting the proportion at each grade or the proportion of "4 or above" and not only the mean grade ([@sec-human-grading]).

Scale and estimate: paper plus data, about 2 to 3 hours (simulated data), 0 new trials, 0 tokens. It uses all tasks of the companion data: 60 tasks each for coding and travel, 20 scenarios for the long-running business, 20 topics for open-ended research, and 30 tasks for the robot.
:::

## Further reading {#sec-metrics-reading .unnumbered}

- @rabanser2026science: the definitions and algorithms of the 12 metrics for the four dimensions of reliability, the results for 15 models, and the limitations the authors list themselves.
- @yao2024taubench: the definition of `pass^k` and its unbiased estimate per task; after reading it, you can see how fast the reliability of a customer service agent falls as k grows.
- @kapoor2026holistic: how to draw the Pareto frontier of success rate and cost, why to include the origin and mixtures, and the frontiers on 9 benchmarks.
- @metr2026timehorizons: the definition of the time horizon, the fitting method, and answers to common questions.
- @metr2026clarifying: the limitations of the time horizon, including the width of its intervals, the differences between domains, and why a 50% time horizon is not the length of tasks that can safely be handed to AI.
- @stevens1946theory: the four types of scale and the statistics that are meaningful on each; after reading it, you can judge whether a composite index that is a weighted average has a definite meaning.
