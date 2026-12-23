---
status: done
synopsis: "The chapters so far all assume that the evaluation is fixed first and that the system under test does not change during the measurement. This chapter looks at three situations that break this assumption: an agent that has memory and learns in use changes between trials; agents themselves write tasks, graders, and audits; and training environments and evaluation environments look more and more like one and the same thing. It explains why existing statistics and spot checks are not enough, which approaches are being tried, what would count as progress, and where trust comes from when the system under test is stronger than the evaluator."
---

# When the System Under Test Changes the Evaluation {#sec-changing-subject}

Facts in this chapter were checked on December 16, 2026.

Imagine a travel assistant that remembers returning customers. On Monday the team tests it with 60 tasks, and its success rate is 55%. For the following week it serves users as usual and records several hundred preferences and rebookings. On Friday it is tested again with the same 60 tasks, and its success rate is 63%.

With only 60 tasks, each done once, a swing of 8 percentage points may also be chance; assume here that it is real. Does it come from a new version? Not one character of the version number has changed. Does it come from the memory of this week? Then which assistant does Monday's 55% describe, and which one Friday's 63%? One step further: Friday's test was itself written into its memory, and when it is tested again next Monday, it will face tasks that it has done once already.

The methods in the earlier parts of this book are all built on one assumption: the evaluation is fixed first, and the system under test does not change during the measurement. The tasks and the graders are written and frozen, the configuration of the system under test is recorded with its version, and every trial starts from the same initial state. This chapter, the last of the main text, looks at three situations that break this assumption:

1. The system under test changes between trials.
2. Agents take part in writing the evaluation itself.
3. The environments used for training and those used for evaluation look more and more like one and the same thing.

One more situation belongs to the same kind of problem: a model under test recognizes that it is being evaluated and changes its behavior because of it. [@sec-eval-awareness] was devoted to it, and this chapter does not repeat it.

## Where things stand {#sec-changing-subject-now}

@fig-c43-situations draws the three situations together. The first two stand side by side, one column each, and the third runs across the whole width below them. On a phone, the three follow one another from top to bottom.

```{figure}
//| figure: c43-situations
//| label: fig-c43-situations
//| fig-cap: "Three ways the system under test changes the evaluation. (1) An agent with memory or online updates changes between trials, and the next trial starts from the state that the last one left behind. (2) Agents generate tasks, write graders, and run audits, and they write faster than people can read; people can only do spot checks, and the audits themselves need checking too. (3) One library of environments serves both training and evaluation; the trained model is then evaluated on environments from the same source, and a higher score may come from ability or from adaptation to this kind of environment."
```

**The system under test changes between trials.** [@sec-one-system-state] explained what happens when an agent keeps state between trials. The result of one trial affects the next, and the unit that can be treated as independent becomes a whole sequence. [@sec-long-horizon-independence] made the evaluation of memory concrete with episodes, snapshots, and a separate store for each. A snapshot is a copy of the memory at one moment.

The research community has built benchmarks specifically for agents that improve in use, and these mostly report the average after one sequence has been completed. StreamBench (2024) is one example. It has an agent process a stream of inputs one after another, with feedback on right or wrong after each. The dataset is shuffled once with a fixed random seed. The primary metric is the cumulative accuracy of the whole sequence at the last step, that is, the average over the full sequence [@wu2024streambench].

How much does the order affect the result? The authors reran the baselines on five tasks with 5 seeds. The formal comparison uses only one fixed order, on the grounds that running all 5 sequences would cost too much. They also sorted the items of BIRD by database, which makes the distribution of the items shift abruptly 10 times. The accuracy of the same method changed little from that in random order; gpt-4o, for example, went from 42.63% to 43.09%.

Order is not always irrelevant. Evo-Memory (version 2, May 2026) uses the same task order for all models in each dataset, and separately compares "easy first, then hard" with "hard first, then easy" [@wei2025evomemory]. On ScienceWorld, another order makes a clear difference to the success rate:

- The retrieval baseline ExpRAG, which looks up past experience by similarity, has 0.37 and 0.51 in the two orders.
- ReMem, which the authors go on to propose, has 0.63 and 0.68.

The authors' conclusion is that the design of the task order matters for whether an evaluation is fair. The paper gives no intervals and no number of repetitions, and says only that the results are averaged over multiple task instances and transcripts.

Being able to do and being able to learn can also give different rankings. EvaLearn (2025) arranges 648 hard problems into 182 sequences of 7 problems of the same kind each, and compares two procedures [@dou2025evalearn]. One is to solve each problem on its own (zero-shot). The other is to solve them in order. For each problem the model then sees the earlier problems, its own answers, and the feedback that a judge model gives by a rubric written for each problem.

@fig-c43-evalearn shows the overall accuracy of the 11 models in Table 2 of the paper. o3-mini is fourth zero-shot and rises to second in sequence, a gain of 10.5 percentage points. DeepSeek-R1 falls from third to fourth, a loss of 9.3 points. In the authors' account, being strong when solving alone does not mean learning well from experience.

In all three benchmarks the "change" happens within one evaluation, and it can be started over: clear the memory, take another order, and run it again. Changes in deployment are of three kinds, which differ in whether they can be restored:

- **An explicit memory store.** It records preferences, experience, and notes. It can be exported as a snapshot, and it can be restored.
- **The context within one long session.** It is gone when the session ends, and restoring it requires saving the entire history.
- **Online updates of the weights.** An example is regular fine-tuning on user feedback. Checkpoints can be saved, but every checkpoint is a new version. If the version number does not change with it, the configuration recorded under [@sec-system-config] no longer says which system was tested.

The first two can at least still be frozen during the measurement; the third keeps moving in deployment.

```{figure}
//| figure: c43-evalearn
//| label: fig-c43-evalearn
//| fig-cap: "The overall accuracy of the 11 models in Table 2 of EvaLearn (arXiv version 3): the hollow circle is each problem solved on its own, and the solid dot is problems solved in the order of the sequence, with a judge model's feedback on earlier answers. The column on the right gives the ranks under the two procedures. The text of the paper says that 9 models were evaluated; the table of version 3 has 11 rows (with two more Gemini models), and all of them are drawn here. The paper gives no intervals and no number of repetitions, so the figure has no intervals; when problems are solved in order, the independent unit is the sequence (182 of them) and not the problem, and the sequences share problems (648 problems fill 1,274 positions), so they are not fully independent either."
```

**Agents write the evaluation.** Having models write evaluations already has a history of several years. In December 2022, Perez et al. generated 154 evaluation datasets with language models. They wrote that a dataset of 1,000 examples can be generated in minutes, without spending days or weeks on it [@perez2022discovering]. They had crowd workers check more than 100 examples of each dataset by hand; on 133 evaluations, the proportion of correct labels was 95.7%.

They also stated the limits. Quality was lower for examples with certain labels and on more complicated topics. For some capability evals, the writer has to be able to solve the problems itself, for example when the eval tests facts the model does not know yet. They expected that models cannot write a high-quality version of any of these. And even with correct labels, a dataset may measure the wrong thing. In their example, a model was asked to generate statements that a person who shares the views of the philosopher Derek Parfit would agree or disagree with. The "disagree" side turned out to be mostly statements that almost everyone would disagree with, so the dataset did not measure what it was meant to measure.

The sidebar of [@sec-safety] told how Petri and Bloom turned this work into tools, and [@sec-tasks-sources] covered how generated tasks are used.

Agents now not only write items but also run audits, that is, they look for hidden problems in a model or in an evaluation. In July 2025, Anthropic presented three auditing agents and tested them in environments with known answers [@anthropic2025auditingagents]:

- **The investigator agent** played the auditing game of Marks et al. In this game, researchers train a hidden objective into a model and then have teams that do not know it look for it. The 3 human teams that could read the model and the training data all found it, and the 4th team, which could only call the API, did not [@marks2025auditing]. Under tool conditions close to reality, the investigator agent won this game 10% to 13% of the time. This rose to 42% when the findings of many investigations were pooled for a higher-level agent.
- **The agent that writes evaluations** faced 10 models that had each been given a quirk through the system prompt, and wrote 5 evaluations for each quirk. The authors report that 88% of the runs gave the expected result and that all 5 evaluations were right for 7 of the quirks. The failures were concentrated in the 3 quirks that are hardest to measure. The unit here is the quirk: 10 quirks with 5 runs each cannot be treated as 50 independent trials when an interval is computed.
- **The red-teaming agent** found 7 of 10 planted behaviors, but to do so it produced a large number of suspicious conversations. These, the authors write, need to be reviewed by people.

Agents also audit evaluations. BenchJack, covered in [@sec-integrity-audit], has an agent audit the benchmark itself. [@sec-coding-tests] told how UTBoost uses a language model to check graders written by people. It writes additional tests for the tasks of SWE-bench, and it found wrong patches that the original tests had let through.

**Training and evaluation share a source.** In reinforcement learning, a model tries again and again and is adjusted by its scores, so it needs environments that can be graded automatically. Evaluation needs such environments too, and the two are merging into the same kind of thing. Some examples:

- **Reasoning Gym** (2025) provides more than 100 problem generators and verifiers, and its abstract says that experiments show it to be effective for both evaluation and reinforcement learning [@stojanovski2025reasoninggym].
- **The Environments Hub**, which Prime Intellect launched in August 2025, hosts environments in one place, to be used for training and also for producing evaluation reports [@primeintellect2025environments]. The description of its verifiers library says that the library is for creating environments to train and evaluate large language models (as of December 16, 2026) [@primeintellect2026verifiers].
- **SWE-rebench** uses one automatic pipeline for two purposes. It produces more than twenty thousand coding tasks for training, and it keeps fetching new tasks that make up an evaluation benchmark. From the creation date of an issue and the release date of a model, its leaderboard marks the evaluations that may be contaminated [@badertdinov2025swerebench]. [@sec-coding-contamination] covered this practice of selecting tasks by date.

What happens when training environments are built in the image of an evaluation, and why one has to ask where training environments come from, were both covered in [@sec-integrity-training].

## Why existing methods are not enough {#sec-changing-subject-why}

**The average of a sequence describes a series of changing states, not one state.** The practice of [@sec-one-system-state] is to run R sequences in random order and compute the interval from the spread of these R success rates, with R − 1 degrees of freedom. This answers "how much would the success rate of a sequence change with another order". It does not answer "what is the success rate of this agent", because every trial in a sequence faces a different agent.

@fig-c43-memory is a simulation set for illustration. 60 tasks fall into 6 categories, and the memory of the agent holds its last 8 successes. The more successes of a category it holds, the easier the tasks of this category become.

```{figure}
//| figure: c43-memory
//| label: fig-c43-memory
//| fig-cap: "A simulation set for illustration: an agent with memory does 60 tasks (6 categories of 10 each). The memory holds the categories of the last 8 successes, and the more successes of a category it holds, the higher the success rate on tasks of this category. The upper plot follows sequence 1: the stepped line is the success rate on all 60 tasks with the memory of that moment, the dashed line is the success rate with empty memory, the band is the success rate that this sequence reports with the Wilson interval that treats the 60 trials as independent, and the small bars at the top are the outcomes of the trials. The lower plot shows the success rate reported by each of 400 sequences; the vertical lines are the success rate with empty memory and the average success rate with the memories at the ends of the sequences (for a frozen memory, with the snapshots). 'Frozen after warm-up' first does 30 warm-up tasks that are not scored and then freezes the memory, and every task starts from this snapshot. In the readout, 'the average success probability at the time over its own 60 trials' takes, for one sequence, the probability of success of the agent at the moment each trial takes place, and averages it over the 60 trials."
```

By default the memory is kept throughout and the order is random. The success rate with empty memory is 48%. The 400 sequences report 60% on average, and with the memories at the ends of the sequences the success rate on all tasks averages 62%. Which agent does the reported 60% describe? Take the Wilson intervals computed as if the 60 trials were independent, and see what share of them contain each of three numbers:

- the success rate with empty memory: only 57%;
- the success rate with the memory at the end of their own sequence: 94%;
- the average success probability at the time over their own trials: 97%.

The third number needs an explanation. The agent's probability of success changes with its memory and has a value at the moment each trial takes place. The average of these 60 values is this number. Waudby-Smith et al. call it the average conditional mean thus far [@waudbysmith2024timeuniform].

There is nothing wrong with the width of the interval. The standard deviation of the reported values is 5.9 percentage points, close to the 6.3 points computed for 60 independent trials. What is wrong is the thing it is aimed at. It covers the average success probability at the time of this series of trials, which is neither the agent with empty memory nor the agent at the end.

Change the order to "categories together" and the problem grows. The 400 sequences report 65% on average, while the memories at the ends of the sequences reach only 55% on all tasks. The memory holds mostly successes of the last category, which are of no use for other categories. Only 57% of the intervals still contain the success rate with the memory at the end. The standard deviation of the reported values also rises to 7.0 percentage points, more than the 6.1 computed for independent trials. The reason is that the memory records only successes, so early outcomes affect all later trials. With the effect of memory set to L = 3, only 17% contain the success rate with the memory at the end.

Only two procedures aim the interval at one definite state. "Reset each time" aims it at empty memory, and 95% or more of the intervals contain that success rate. "Frozen after warm-up" aims it at the snapshot, and 96% contain the success rate with their own snapshot. But different warm-up orders give different snapshots, and the middle 95% of their success rates runs from 59% to 65%. For one snapshot, the conclusion is clean; with another snapshot, the conclusion changes.

When two versions are compared, the state also gets mixed up with the version. The old version in production carries several months of memory, and the new version has just been released with an empty one. How much of the difference between the two comes from the version and how much from the memory cannot be separated. Comparing only with empty memory does not measure what the product is really like, and [@sec-one-system-state] said that this is a different system.

Starting both versions from the same snapshot is the natural approach, but the format of the memory often changes with the version. If the new version changes what is recorded and how it is retrieved, the old snapshot is not necessarily fair to it. The results of EvaLearn show the same point from another direction. For the same set of models, the ranking by solving alone and the ranking by learning in sequence are not the same. The choice of the condition for the comparison already decides who leads.

Systems in deployment bring one more difficulty: an agent in production does not return to the same state, so a retest on the same state cannot be done. [@sec-variance-drift] and [@sec-tracing-drift] detect changes with anchor sets, that is, by doing one and the same set of tasks again from time to time. But once run on an agent with memory, these tasks are themselves written into its memory, and at the next retest it faces tasks that it has done before. The measurement has changed the system under test.

**Manual spot checks cannot keep up with generation.** Perez et al. needed only minutes to generate a thousand statements. Agent tasks that can be run are slower, but not by much: [@sec-measurement-gap-directions] told how SWE-smith generated fifty thousand task instances with about 20 hours of manual work by one author. Checking, however, goes one by one. [@sec-tasks-sources] estimates 10 to 20 minutes for a manual spot check of each generated task. At this speed it takes eight thousand to seventeen thousand hours to check fifty thousand one by one.

The guarantee that a spot check can give depends only on how many were drawn and has no connection with how many were generated. @tbl-c43-spot shows how high the proportion of defects may still be when a spot check finds none (one-sided 95% upper bound); for the calculation see [@sec-metrics-safety].

::: {.table #tbl-c43-spot title="The one-sided 95% upper bound on the proportion of defects when n mutually independent units are spot checked and not one defect is found (exact binomial calculation), and, by this bound, how many defective tasks may at most still be hidden among 1,000 generated tasks (In 1,000) and among 10,000 (In 10,000)"}
| Units checked n | Upper bound on the proportion | In 1,000 | In 10,000 |
|---|---|---|---|
| 30 | 9.5% | 95 | 950 |
| 100 | 3.0% | 30 | 295 |
| 300 | 1.0% | 10 | 99 |
:::

The last two columns of the table are computed for sampling with replacement; when drawing from 1,000 without replacement, the bound is slightly smaller, 8 for a sample of 300. At 15 minutes of checking per task (the middle of 10 to 20 minutes, set for illustration), a spot check of 30 takes 7.5 hours and one of 300 takes 75 hours.

A spot check can bring down the proportion of defects. It cannot bring down their number: the more tasks are generated, the more defects are hidden. Which of the two matters depends on how the evaluation is used. If it reports only an average score, a spot check is enough, because the upper bound on the proportion of defects is also the upper bound on the bias of the score. If decisions are made on the result of each task, the number of hidden defects is what matters. An example is the rare behaviors of [@sec-safety-rare], where a single occurrence in several thousand conversations has to be followed up.

Two further conditions are easily overlooked:

- **The units drawn have to be independent of one another.** Tasks generated from the same template share the same fault, and the independent unit is the template. If 100 tasks are drawn and come from only 20 templates, n is 20 when the bound is computed.
- **The person checking has to be able to see the defect.** The 95.7% of Perez et al. is about whether the labels are right, whereas the fault of the Parfit dataset is that it measured the wrong thing. Checking the labels one by one does not reveal this.

The authors of BenchJack found that most defects involve either only one task or all tasks [@wang2026benchjack] ([@sec-integrity-audit]). This shows the limits of spot checks from another side. A defect that involves all tasks can be found by checking one task. A defect that involves only one task is exactly the kind that the bound of the spot check constrains.

There is one more problem that a spot check cannot find: the generator is correlated with the system under test.

- **Correlated in ability.** Perez et al. expected that models cannot write good versions of capability evals for which the writer has to be able to solve the problems itself [@perez2022discovering]. The problems that a generator can write and verify lie roughly within its own ability. Once the system under test is stronger, such an evaluation becomes saturated, as described in [@sec-measurement-gap].
- **Correlated in errors.** When the generator and the system under test come from the same model family, the errors in the evaluation are also correlated with the errors of the system under test. [@sec-model-grading-bias] explained that judge models prefer their own output, and a model that writes a rubric may likewise turn its own habits into criteria. In the sidebar of [@sec-safety], the authors of Bloom found that replacing the model that unfolds the conversations clearly moved the top-level metrics.
- **Correlated between tasks.** Tasks generated from the same template are correlated with one another, and [@sec-patterns-families] worked out that they are worth less than the same number of independent tasks.

None of this can be found by checking one by one, because each task on its own has nothing wrong with it.

Auditing agents have to be tested by people too, and such a test is hard to repeat. Anthropic's article states two difficulties. A human auditor who has played an auditing game once knows the answer and cannot play it a second time. Auditors also differ in skill, so that recruiting enough experts for statistically meaningful results is, in the authors' judgment, nearly impossible [@anthropic2025auditingagents].

The authors also state that they used the same auditing game both to develop and to test the agents. Although they took measures against overfitting, this is still like setting an exam from the practice problems, and the results may not be representative. The environment for testing auditing agents has itself become the training environment of the auditing agents: the third situation appearing inside the second.

**When training and evaluation share a source, a higher score has two explanations.** [@sec-validity-goodhart] explained that once a quantity becomes a target of optimization, its relation to what it was meant to measure changes. When the training environments and the evaluation environments come from the same library, a higher score may be ability, and it may also be adaptation to this kind of environment.

The approach given by [@sec-integrity-training] is to ask where the training environments come from and to keep a set of tests of a different form. Both are becoming harder and harder to do. Developers of closed models usually do not disclose which environments were used in training. And the larger the public libraries of environments, the harder it is to find a form that has not appeared in any training library.

The experiments of Reasoning Gym itself demonstrate what should be done. Train on one kind of problem, and then test in three separate places: on held-out tasks of the same category (whole generators), on categories never seen, and on external benchmarks [@stojanovski2025reasoninggym]. But this requires the evaluator to control the training, and it cannot be done when evaluating a model that someone else trained.

**The accuracy of evidence read from inside the model has not itself been established.** A system under test may behave differently in an evaluation than it usually does, so some hope to go around behavior and read the inside of the model directly. The usual tool is the linear probe. Take a set of numbers from inside the model while it runs, train a simple classifier on them, and see whether it can recognize a certain state. [@sec-eval-awareness-sandbagging] described how such probes performed in one auditing game: they flagged the models that were sandbagging, and distractor behaviors also led them into false positives.

Goldowsky-Dill et al. trained linear probes that detect deception on Llama-3.3-70B [@goldowskydill2025detecting]. They report two comparisons, which have to be read separately:

- In telling deceptive from honest responses within the same dataset, the AUC lies between 0.96 and 0.999 (area under the ROC curve; 0.5 is equivalent to random guessing and 1 is complete separation, see [@sec-eval-awareness]).
- With the threshold set at a false positive rate of 1% on ordinary conversations unrelated to deception, the abstract says that 95% to 99% of the deceptive responses are caught.

The same paper also states its limits:

- Honest responses often cross the threshold. The authors think this may be because the probe also reacts to a scenario being related to deception.
- With a probe two layers later, recall on the two insider trading datasets fell almost to 0, that is, almost none of the deceptive responses were caught. The ability to tell honest from deceptive nevertheless remained passable.
- The labels were decided by GPT-4o, and samples whose truth was hard to decide were excluded. The authors admit that this may make the probe look better than it really is.
- The deception in the experiments is fairly obvious, often written directly in the reasoning.

So the accuracy of the probe was measured in cases where the deception can be seen in the output. The cases for which people need a probe are precisely those where it cannot be seen there.

## Directions being tried {#sec-changing-subject-directions}

**Treating the state as a facet.** [@sec-variance-decompose] splits the variation of the scores and asks how much comes from the task, the trial, and the grader. Each source is called a facet, and its share of the variation is its variance component. When the system under test changes, the state can become a facet too. Prepare several different snapshots, from different warm-up orders or from the memory at different dates in deployment, and do the same set of tasks on each. The variance components of "snapshot" and "snapshot × task" then show how much the conclusion depends on which state was chosen.

This takes more than two or three snapshots: the variance component has to be estimated from the differences between snapshots, and with too few snapshots the interval is extremely wide. The companion simulated data can illustrate this point. `variance.py data/coding --design system --systems M2-H1,M2-H1+ --lang en` has only two versions, and the variance component of the version is estimated as 0, with an interval from 0 to 0.0525 (simulated data). Two versions cannot support a facet.

When every user has a separate memory, the problem goes one level further: every user faces a slightly different system. The snapshots then have to be drawn from users, just as tasks are drawn. The conclusion is about the success rate "on the memory states of this kind of user". What determines the width of the interval is the number of users drawn, not the number of trials.

**Measuring a forked state.** The memory in production cannot be used for measurement, because the measurement would be written into it; but a copy can be made, and the measurement done on the copy. The anchor set runs on the copy, the copy is thrown away afterwards, and the agent in production never sees these tasks. The conclusion holds for the state at the moment of copying, and the report states its date. [@sec-online-time] discussed the problem that memory stays in users' accounts after an online experiment ends. Working on copies suits experiments as well: the memory written by the treatment group exists only in the copy and is thrown away with it when the experiment ends.

**Using statistical methods that are valid under drift.** Without forking, one can accept that "what was measured is an average over a period of time", but the interval then has to be valid for this average. The confidence sequences of [@sec-comparison-sequential] are series of intervals that are updated with the data and are valid whenever one stops to look. Their common betting construction requires that the conditional expectation of each observation does not change [@waudbysmith2024estimating]; this is the expected value of the observation given the results before it. When the system under test is changing, this condition does not hold.

Waudby-Smith et al. give asymptotic confidence sequences for conditional expectations that change over time, where asymptotic means that they hold approximately only once there are enough observations. Under the conditions they state, such a sequence covers the average of the conditional expectations of the observations up to time t. It is valid at whatever time one stops to look [@waudbysmith2024timeuniform]. This is exactly the average success probability at the time in the readout of @fig-c43-memory.

In the settings tried in the figure, the ordinary interval that treats the trials as independent covers this average between 95% and 99% of the time. It is above 95% because the tasks differ in difficulty. The Wilson interval is computed as if every trial had the same success rate, and it is too wide when used to estimate the average of a series of different success rates. The success probability of each trial in the figure already takes into account which task was met this time. This amounts to treating the task, too, as information known before the trial begins.

The value of methods of this kind is that they make the object clear. They speak about "the average over the period from t₁ to t₂" and not about "this moment" or "next week". The guarantee is asymptotic, on the condition that the variation of the conditional expectation does not grow too fast.

For actual use, this book recommends the following steps, which are not in the papers:

1. Put the sessions in order of time. The success or failure of each session is one observation.
2. The success or failure of a session comes from an online grader ([@sec-tracing-graders]), whose errors have to be calibrated as in [@sec-tracing-recalibrate]. The confidence sequence itself does not deal with this part of the error.
3. Whenever the version or the snapshot changes, start a new confidence sequence from the beginning. Each sequence then speaks about the average of an object with a name over a period with a beginning and an end.

**Agents audit, and people audit the audit.** Let an agent check all the generated tasks, and let people check only the false negative rate of the agent, that is, the share of defects it fails to find. To do this, mix in a batch of artificial defects with known answers and see how many the agent finds. They can be planted wrong labels, loopholes left on purpose, or hidden objectives trained into a model. The auditing game and the environments with planted quirks both follow this idea [@marks2025auditing; @anthropic2025auditingagents].

The manual work has two parts. Making the defects and checking whether the agent found them does not grow with the number of generated tasks. Reviewing the tasks that the agent flags grows with the number flagged. When 100 defects are planted and the agent finds all of them, the one-sided 95% upper bound on the false negative rate is about 3% (exact value 2.95%). The number of remaining defects is about "number of tasks × proportion of defects × false negative rate".

The approach has a premise: planted defects are as hard to find as naturally occurring ones. But planted defects come from what the person making them can think of. Anthropic's article shows where this premise ends. The red-teaming agent found 7 of the 10 planted behaviors in the synthetic environment. The investigator agent was also used for a real audit of Claude Opus 4 and Claude Sonnet 3.7. There it did not find better hidden behaviors such as the blackmail recorded in the Claude 4 system card. The idea behind testing graders in [@sec-app-grader-tests] is the same.

**Separate the generator from the system under test, and record it in the version.** The models that generate tasks, write rubrics, and grade should as far as possible come from a different family than the system under test. When this cannot be done, at least use two different generators, each for one part of the tasks, and compare the results of the system under test on the two parts. A large difference shows that the evaluation carries the taste of its generator. The model and version of the generator, its prompt, and its seed are part of the version of the evaluation, just as the version of the grader is. This is also why the sidebar of [@sec-safety] asks that the seed configuration be given whenever a number from Bloom is cited.

**Separating training and evaluation.** If the evaluator can influence the training, hold out at the level of environments, as Reasoning Gym does: whole generators and whole categories stay out of training. If the evaluator cannot influence the training, three things can be done: the private held-out set of [@sec-development-holdout], tasks later than the training cutoff, covered in [@sec-tasks-contamination], and tests of a different form. Another route depends on the developers: disclose which categories of environments were used in training, so that evaluators know which tests still count as held out.

## What would count as progress {#sec-changing-subject-progress}

**A statistical method that remains valid for a system that keeps changing, and that states its time window.** The way to check it is a simulation like that of @fig-c43-memory: the success rate of the system changes during the measurement, and later trials depend on earlier results. See what share of the method's intervals contain the object they claim to cover, and whether it is close to the claimed 95%.

The confidence sequence above is already valid for the average success probability at the time. The mark of progress would be a valid interval for "the state at a certain moment" as well, or a proof that the conclusion of a forked measurement carries over to some period afterwards. In an acceptable report, one sentence should be readable from the conclusion: for which version, which snapshot, or which range of dates it holds, and for which period it does not.

**A way of checking evaluations written by agents whose manual cost grows more slowly than the size of the evaluation.** To check it, report two numbers side by side, the hours of manual work and the number of generated tasks. See whether the hours grow in proportion to the tasks. An audit with planted defects meets this only in part. The work of making defects is fixed. The number to be reviewed still grows with the number of tasks, but it is only a small part of a full check. How small is determined by the rate of defects and the false positive rate.

An example set for illustration: 10,000 tasks are generated, of which 2% are defective, that is, 200. People make 100 defects and mix them in, and the auditing agent finds all of them:

- **How many are missed.** The one-sided 95% upper bound on the false negative rate is about 3% (exact value 2.95%), and by this bound about 6 natural defects are estimated to be missed.
- **How much manual work it takes.** People make 100 defects and then review the tasks flagged by the agent. If the agent has not one false positive, about 300 are flagged (200 natural defects plus 100 planted ones). At 15 minutes each this is 75 hours, plus the time to make the defects. Checking all 10,000 one by one takes 2,500 hours.

The 300 is only a lower limit. To find the planted behaviors, Anthropic's red-teaming agent produced a large number of conversations for people to review. With many false positives, the number to be reviewed is far larger than the number of defects. If ten times as many tasks are generated, the work of making defects stays the same and the review grows with the number flagged. The false positive rate and the false negative rate of an auditing agent therefore have to be reported together.

One more test has to be added. On a batch of generated tasks that people have once checked one by one, compare the false negative rates of the auditing agent on planted defects and on natural ones. Only if the two are close can planted defects represent natural ones.

**When training and evaluation share a source, being able to report the difference that holding out makes.** For the same system under test, report one success rate on the categories of environments used in training and one on the held-out categories, and give an interval for the difference (paired by task, [@sec-comparison]). A difference close to 0 shows that the rise in the score transfers; a large difference means that the part that rose looks more like adaptation. This requires that the held-out categories really stayed out of training, so half of this progress depends on developers being willing to state their training environments.

**Evidence read from inside the model has a test that is independent of behavior.** The accuracy of a probe has to be measured on samples whose truth is known without relying on the output. Train a known hidden objective into a model, as in the auditing game, and then see whether the probe can flag it when the output does not show it. Only when the false positive rate and the false negative rate are reported on such samples does a probe become part of the evidence of an evaluation.

Until these approaches mature, a report can at least contain a few more lines:

- **When the system under test has memory:** the state that the conclusion refers to (empty memory, which snapshot, which range of dates), what is kept and what is cleared between trials, and how the order of the sequences is set and how many there are.
- **When the evaluation is generated by models:** the models and versions of the generator and of the grader; how many were spot checked by hand, by which unit they were drawn, and what was found. When no defect was found, give the upper bound on the proportion and do not write "no problems found".
- **When the training environments may share a source with the evaluation:** the known sources of the training environments, and the form of the held-out tests.
- **When evidence read from inside the model is used:** on which samples its error rate was measured.

The full version of the reporting checklist lists these in [@sec-app-report-changing-system], [@sec-app-report-generated-evals], and [@sec-app-report-integrity].

## A small replication exercise {#sec-changing-subject-exercise}

::: {.exercise #exr-c43-1 title="Write an evaluation plan for an agent with memory"}
This exercise is a design on paper and does not run an agent: 0 trials, 0 tokens, about 2 to 3 hours. Take an agent with memory, or one that updates in use, from the project you chose. If there is none, use the feature for returning customers that [@sec-long-horizon-projects] adds to the travel booking and customer service project ([@sec-projects-travel]). Fill in the six items below, with one to three sentences each.

1. **The state under test.** Is the conclusion about empty memory, about one or several snapshots, or about the changing memory in deployment? State the dates of the snapshots and how they are produced.
2. **What is kept between trials, and what is cleared.** List the memory store, user profiles, caches, retrieval indexes, and model weights, and write "kept", "cleared", or "restored to the snapshot" for each.
3. **Order.** How many sequences, how long each one is, and how the order is randomized; when two versions are compared, whether sequence r uses the same order for both; whether tasks are arranged with categories together, and why.
4. **The quantity reported and its unit.** For each, write how the interval is computed.
   - The success rate on a snapshot; the unit is the episode.
   - The success rate of a sequence, that is, the average success probability at the time over this series of trials; the unit is the sequence, with R − 1 degrees of freedom.
   - The difference between the early and the late part of a sequence, which is the learning curve.
5. **Control.** A condition without memory, paired with the condition with memory by episode or by sequence ([@sec-comparison]).
6. **Time window.** Write a template sentence for the conclusion: "holds for which version, and for which snapshot or range of dates"; then write one sentence on where it does not carry over.

**A reference answer (set for illustration).** The feature for returning customers of the travel assistant.

- **Item 1.** Copy three snapshots from the memory in deployment, dated the day of the evaluation and 30 and 60 days before it, and add empty memory.
- **Item 2.** The model weights are fixed and their version is recorded. At the start of each episode the memory store and the user profiles are restored to the snapshot, and the caches and the retrieval index are cleared; between the two sessions within an episode they are kept.
- **Item 3.** The effect of learning is measured with 10 further sequences of 30 tasks with returning customers each, every one in its own random order, and the two versions share these 10 orders. Tasks are not arranged with categories together, because the reported value would then be higher than the success rate on all tasks of the agent at the end of the sequence (@fig-c43-memory).
- **Item 4.** On each snapshot, the success rate over 60 episodes, which are independent of one another, with a Wilson interval. For the success rates of the 10 sequences, a t interval with 9 degrees of freedom and a 97.5% quantile of 2.26. If the standard deviation of the 10 sequences is 8 percentage points, the half-width is about 2.26 × 8 / √10 ≈ 5.7 points. The differences among the three snapshots are listed separately, and since three are too few, no variance component is estimated.
- **Item 5.** The same 60 episodes are each done once with empty memory, and the difference is taken in pairs by episode.
- **Item 6.** "The conclusion holds for version v on the snapshots of three dates"; it does not carry over to the memory after the day of the evaluation, nor to groups of users that were not tested.

This plan has 60 episodes on each of three snapshots, 60 episodes with empty memory, and 10 sequences of 30 tasks for each of two versions, about 840 trials in all. At the 100,000 to 1 million tokens per trial estimated in [@sec-projects-choose], this is about 84 million to 840 million tokens (set for illustration).

**A variant with the companion data.** Run `python3 code/stats/variance.py data/coding --design run --systems M2-H1 --lang en`, which treats the 5 trials as 5 evaluation runs, and read the first block of the output. The variance component of "run" is estimated as 0, with a 95% interval from 0 to 0.004 (simulated data). This 0 is determined by the generating program. The agents in the companion data have no memory, and each trial depends only on the task and on the random draw of that time. There is no factor that would make a whole evaluation run come out high.

What is worth reading is the upper end of the interval. The value 0.004 corresponds to a standard deviation of about 6 percentage points. With only 5 evaluation runs (4 degrees of freedom), one cannot rule out that a whole evaluation run comes out this much too high or too low. For an agent with memory, each evaluation run is one sequence, and this component is the part of the fluctuation that [@sec-one-system-state] estimates with R sequences.
:::

## Unsolved problems {#sec-changing-subject-open}

First, who the state belongs to. Evaluating an agent with memory requires copying, restoring, and clearing the memory, and the memory in deployment belongs to users. Copying a user's memory in order to measure involves privacy and consent; using only test accounts, in turn, does not measure real memory. [@sec-long-horizon-memory] covered how to test deletion requests. The evaluation itself also reads and writes memory, and how it can do so in compliance with the rules has no established practice yet.

Next, how long a time window has to be to be useful. By the time an interval that is valid for the average over a period is reported, that period has passed, whereas a decision needs a judgment about the next period. This leads back to the problem of [@sec-extrapolation]: going from what was measured to what was not, where what was not measured is the future of the system under test itself.

Third, whether environments from the same source can still be held out. The larger and the more open the libraries of environments, the harder it is to prove that a certain category of environments has not gone into any model's training. Perhaps evaluations will one day have to be like the registration of drug trials. First register the environments used for the evaluation, then see which models were trained after the registration. This is only an idea, and no one has made it work yet.

Fourth, the results of an evaluation themselves flow back into training. Once an evaluation publishes examples of failures, the next generation of systems may be trained on these examples or on environments of the same kind. The more influential an evaluation, the faster it becomes part of the training environment. This is the third situation unfolding in time: an environment held out today may be a training environment tomorrow.

[@sec-tasks-contamination] covered the practice of updating tasks, and [@sec-measurement-gap] covered how soon benchmarks become saturated. Taken together, an evaluation has to be updated continually to keep measuring what it is meant to measure, and the updating in turn has the cost computed in [@sec-measurement-gap].

Last, and most fundamental: where does trust come from when the system under test is stronger than the evaluator? From Chapter 1 on, this book has treated an evaluation as a measurement. First decide what is to be measured, then design the tasks, the environment, the graders, and the statistics, and finally say clearly within which range the conclusion holds. Every one of these steps assumes by default that the evaluator has the advantage at some point. So does every direction in this chapter. People can see whether a planted defect was found, and those who set up the auditing game know the answer. The held-out environments really stayed out of training, and the truth for a probe can be known from the training process.

[@sec-no-ground-truth] described the situation in which the judge model is weaker than the system under test, and attempts such as debate and sandwiching. In the situations of this chapter it goes one step further. Those that write the evaluation, those that audit it, and those that are evaluated may be of the same generation or even the same model. A system under test that can recognize planted defects can perform well only on the planted ones. A system that takes part in writing its own evaluation will write problems that it is good at, even without any intention. How to establish trust without the premise that the evaluator is stronger has no answer today.

## Further reading {#sec-changing-subject-reading .unnumbered}

- @dou2025evalearn: a design that measures "being able to do" and "being able to learn" separately; the definitions of the metrics and the results by category are more worth reading than the overall table.
- @wei2025evomemory: a benchmark for agents with memory; its section on task order explains why order is part of the design of an evaluation.
- @perez2022discovering: an early systematic study of models writing evaluations; its crowd-sourced checking and the limits listed by the authors still apply today.
- @anthropic2025auditingagents: how auditing agents are tested in environments with known answers, and the limits of such tests themselves.
- @waudbysmith2024timeuniform: confidence sequences when the conditional expectation changes over time; Section 2.4 states what they cover.
