---
status: done
synopsis: "When a score rises, has the agent really become better? This chapter shows how to check what a score can support. It splits the way from a score to a conclusion into four steps, scoring, generalization, extrapolation, and decision, explains what validity and reliability mean, and shows how a score loses its meaning once everybody optimizes for it."
---

# Validity and Reliability {#sec-validity}

::: {.case title="February 2026 · OpenAI stops reporting SWE-bench Verified scores"}
On August 13, 2024, OpenAI and the authors of SWE-bench released a set of tasks for testing coding agents, called SWE-bench Verified [@openai2024introducing]. Each task is a real issue from an open-source Python project, that is, a bug report or a request that a user filed. The agent gets the project's code and the text of the issue, and submits a change to the code (a patch). Unit tests that the agent does not see then decide whether the fix succeeded.

"Verified" means that people had checked the tasks. To weed out problematic ones, 93 developers familiar with Python reviewed 1,699 tasks drawn at random from the original SWE-bench. Each task was annotated independently by three people.

They flagged 38.3% of the tasks because the problem description says too little, and 61.1% because the unit tests might judge a correct solution wrong. The review removed 68.3% of the tasks, and the final task set has 500.

The scores changed as well. The same GPT-4o with the same open-source harness, Agentless, succeeded on 16% of the original tasks and on 33.2% of the new ones [@openai2024introducing]. (A harness is the program around a model that turns it into an agent.)

From then on, people widely cited this score when they compared coding agents. On February 23, 2026, OpenAI announced that it would no longer report it [@openai2026swe]. After large initial leaps, the article said, progress had slowed: in the past six months the best result had risen only from 74.9% to 80.9%.

OpenAI had audited 138 tasks, 27.6% of all, that its model o3 had not solved consistently over 64 independent trials. In 59.4% of them, the design of the tests or the description of the problem had material defects. The tests of 35.5% enforced one particular implementation, and the tests of 18.8% checked functionality that the issue did not ask for [@openai2026swe].

It also found that the models had seen some of the tasks in training. For some tasks, all the frontier models tested could reproduce the original human-written fix or the original wording of the issue. OpenAI concluded that improvements on this benchmark increasingly reflect how much of it a model met in training. It recommended reporting results on SWE-Bench Pro instead [@openai2026swe].

In September 2026, Epoch AI marked SWE-bench Verified as "Flawed" in its benchmark reviews. The reason was the grading: it estimated that more than 20% of the tasks have defects related to grading. The review also has an entry on construct validity, that is, on whether a benchmark measures what it claims to measure. There it wrote that because of training contamination (the models had seen the tasks in training), this one no longer does [@epoch2026swe].
:::

Three different things went wrong in this case. The first is the grading: the tests judged patches that work as failures, so a system that did the job correctly still got no points. The second is the tasks: a system that has seen these 500 tasks in training has a success rate here that no longer stands for its success rate on new tasks of the same kind. The third is the step from the score to the conclusion it is used to support. Even if the tests are right and the tasks have not been seen, "this patch makes the hidden tests pass" is still some distance from "this system can write usable code in a real codebase".

In March 2026, METR measured that distance once. It asked four maintainers of three repositories to review 296 AI-generated patches. For those that had passed automated grading, it counted how many the maintainers were willing to merge. It then corrected this against the merge rate of the original human-written patches. The result was on average about 24 percentage points lower than automated grading [@metr2026many].

In none of the three was the score computed wrong. The numbers were computed by published rules. What went wrong is what people said with them: "this model is a better coder than that one", "the software engineering capability of the new version has improved". A number by itself is neither right nor wrong; only the conclusions drawn from it can be. So the question of this chapter is: when a score rises, has capability really improved? More generally, what conclusion can a score support, and how can we check whether it does?

The chapter starts with the construct, which is what a score is meant to represent. Then comes validity: which kinds of evidence show that a score supports a conclusion, and which two kinds of defect are most common in agent benchmarks. Reliability is next: does repeated measurement give the same result, and why does the answer depend on what is being compared? All of this is then put into one chain of reasoning that can be checked step by step, with a table of terms used throughout the book. The last topic is how validity declines once a score becomes a target of optimization.

## Constructs: what a score is meant to represent {#sec-validity-construct}

Think of a driving test. The examiner sees forty minutes of driving on a few streets. What everybody wants to know is something else: will this person be safe on the road alone? That ability cannot be seen; it can only be inferred from how they drive. Something of this kind is called a construct: an ability or property that cannot be observed directly and can only be inferred from performance. The word comes from psychometrics [@cronbach1955construct].

Every evaluation has a name, and the name often says more than the evaluation measures. SWE-bench Verified measures "the proportion of patches that make the hidden tests pass, on 500 issues from 12 Python repositories". When people read the score, they think of "coding ability" or "software engineering ability". That ability is the construct, the thing the score is meant to represent, and it is as invisible as the ability to drive safely. The same holds in customer service. Nobody can see "the ability to handle refunds according to company policy" directly; one can only look at how the agent does on a set of refund requests.

Between success on the tasks and the construct lie several assumptions that are usually not written down. Stay with SWE-bench Verified. To get from "this system has a success rate of 75%" to "this system is strong in software engineering", one relies on at least these four:

1. If the hidden tests pass, the issue has been fixed correctly; if they do not pass, it has not been fixed.
2. These 500 tasks can represent the work of "fixing defects in real repositories", and the system under test has not seen them in training.
3. Fixing an issue that has existing tests to check against takes the same ability that people care about, "developing software in a real codebase", or at least a closely related one.
4. The score is precise enough for the decisions made with it (which model to choose, which version to declare better).

The three problems in the case break assumptions 1, 2, and 3, one each. Any of the assumptions may fail on its own, and the score does not tell you which one did.

Problems of this kind are widespread in language model benchmarks. In a systematic review published in 2025, Bean et al. had 29 reviewers examine 445 of them. The benchmarks came from the main conferences on machine learning (ICML, ICLR, and NeurIPS, 2018 to 2024) and on language processing (ACL, NAACL, and EMNLP, 2020 to 2024). Sorted by the questions of this chapter, they found the following [@bean2025measuring]:

- **What is measured.** Of the benchmarks, 78.2% define the phenomenon they measure. Among these, for 47.8% the phenomenon itself is contested, with many definitions or no clear one.
- **With which tasks.** Fewer than 10% use complete real-world tasks. Only readily available data are used by 12.3%, and another 27.0% use such data in part.
- **How results are graded and compared.** Exact match does at least part of the grading in 81.3%. Only 16.0% use uncertainty estimates or statistical tests when they compare results.
- **With what evidence.** Just over half, 53.4%, give evidence for their own construct validity.

The review ends in eight recommendations. The first two are to define the phenomenon being measured, and to measure only that phenomenon.

A score can miss its construct in two opposite directions. The Standards for Educational and Psychological Testing have a name for each [@aera2014standards]. (The Standards are issued jointly by the American Educational Research Association (AERA), the American Psychological Association (APA), and the National Council on Measurement in Education (NCME).)

- **Construct underrepresentation**: the tasks leave out important parts of the construct, which narrows the meaning of the score. A driving test held only by day, on empty roads, is like this. So is SWE-bench. It has only Python, only the fixing of defects, and only repositories that already come with tests. Code review, the clarification of requirements, and design are not in it.
- **Construct-irrelevant variance**: something outside the construct affects the score. Someone who drives well may fail the test because the gearbox of the test car is unfamiliar. A coding task may require an obscure build tool to be installed before anything can be started, but installing tools is not the repair ability to be measured. Or a test may require a function to have a particular name. Whether the agent can guess that name has nothing to do with repair ability, yet it determines the score.

For your own evaluation, the least laborious approach is to write a few lines before you build the tasks. They state the construct, what it does not include, and which decision the score will be used for. For the travel booking and customer service project, for example:

> This evaluation measures the ability of the system under test to handle ticket refund and rebooking requests according to the company's after-sales policy, with a simulated user and a fixed snapshot of prices. It does not include requoting when prices change, or multilingual conversations. The score is used to decide whether the new version can replace the version in production.

Once this is written, the assumptions above can be checked. Does the task set cover the various clauses of the policy? Does the simulated user apply pressure the way a real passenger would? Does the judge model judge a "refusal according to policy" accurately? If you cannot write these lines, the evaluation is not ready to be built.

## Validity is a judgment about conclusions {#sec-validity-evidence}

In everyday speech, validity sounds like a property of a test: "this benchmark is valid", "that benchmark is invalid". Measurement theory does not use the word this way. A driving test passed in a small car is good evidence that someone can drive a small car alone. It does not show whether they can drive a truck. The test is the same; what differs is the conclusion drawn from it. Validity is a question about the conclusion.

The Standards define it as the degree to which evidence and theory support a particular interpretation of test scores for a particular use. What is evaluated is the interpretation of the scores for a use and not the test itself, and the unqualified phrase "the validity of this test" is incorrect [@aera2014standards]. Kane describes validation as evaluating whether the claims based on scores are credible, and points out that more ambitious claims need more support [@kane2013validating].

So "is SWE-bench Verified valid" is not a question that can be answered. These can be: "If SWE-bench Verified scores are used in 2025 to compare the ability of two frontier models to fix Python defects, does the conclusion hold?" "If they are used to judge whether a patch written by a model can be merged directly, does it hold?" The same score may support the first conclusion and not the second. Little evidence is needed for a cautious conclusion such as "on these 500 tasks, model A makes the hidden tests pass in a higher proportion than model B". A conclusion such as "model A is a better software engineer" needs far more.

The Standards also stress that validity is one overall judgment. There are not several different validities, only several different kinds of evidence for it [@aera2014standards]. They list five kinds. In the table below, each row is one kind, with the question it answers and examples from agent evaluation.

| Source of evidence | Question answered | Example in agent evaluation |
|---|---|---|
| Test content | Which parts of the construct do the tasks cover, and has anything irrelevant been mixed in? | Checking the task list against the types of real requests; asking domain experts to review the tasks and success criteria; the human review of SWE-bench Verified |
| Response processes | Was the score obtained through the process the construct refers to? Does the raters' process of judgment fit the meaning of the score? | Reading the transcripts of successful trials to see whether the agent really fixed the problem or changed the tests; checking whether the judge model judges by the rubric |
| Internal structure | Do the relations among the tasks fit what is assumed about the construct? | Finding tasks that all systems fail, or that strong systems fail while weaker ones do not; seeing whether tasks form clusters by repository or domain |
| Relations to other variables | Is the score related to external quantities it should be related to? | Comparing with maintainers' merge decisions, with user metrics in production, and with another benchmark that measures the same construct |
| Consequences of testing | What happened after decisions were made by the score? | The incident rate after a model chosen by its score was released; whether the team's optimization for the score brought an improvement in capability |

Evidence on response processes is especially important in agent evaluation. The transcript records the whole path the agent took, while the grader usually looks only at the final state. The Standards also place raters in this category. If a score depends on the judgment of observers or raters, one has to check whether they judge in a way that fits the intended meaning of the score [@aera2014standards]. A judge model is such a rater.

Judging validity also means asking whether a conclusion holds beyond the tasks that were used, and this is often the weakest part. Readers often do not care about the 12 repositories of SWE-bench but about those of their own team. They care less about those 500 issues than about the ones that will be filed next month.

The METR study at the start of this chapter is evidence of the kind "relations to other variables": for the same patches, it puts automated grading next to the judgment of maintainers. Besides the gap in the average score, it found that by the maintainers' judgment progress may be slower, although the authors consider the evidence on this point weaker [@metr2026many].

## Two kinds of defect in agent benchmarks {#sec-validity-checklist}

The five kinds of evidence come from educational measurement, and for someone who builds an agent benchmark they are still rather abstract. In 2025, Zhu et al. published a more concrete list, the Agentic Benchmark Checklist (ABC). It has three parts, and each of the first two corresponds to a condition that can be checked item by item [@zhu2025establishing]:

- **Task validity**: a task is solvable if and only if the agent has the target capability.
- **Outcome validity**: the result of the evaluation (of the tests or checks) truly indicates that the task succeeded.

The third part is how a benchmark is reported, which [@sec-reporting] discusses. Most of its items let others check the whole chain of reasoning, and a few concern only one link of it. The measures against training contamination (items R.3 and R.4) and the reporting of statistical significance, such as confidence intervals (R.10), concern the step from these tasks to new tasks of the same kind. Explaining how the target capability relates to the outcome measured (R.5) concerns the step from tasks to capability. Stating whether the model or the agent framework is measured (R.6) concerns the object of measurement, discussed below.

In the original, task validity is written as "if and only if", so it can fail in two directions. In one, the task can be done without the target capability, for example because the answer is leaked in the environment or there is a shortcut. In the other, the task cannot be done even with the capability. The environment may be broken, the description ambiguous, or the success criterion may require something the description does not mention.

Outcome validity asks that the result truly indicates success, and this book reads it in two directions as well. The grader may judge a failure as a success (a false positive), or a success as a failure (a false negative). The two kinds of defect in SWE-bench Verified fall one on each condition. Tests that enforce a particular implementation reject patches that work: a false negative of outcome validity. Tests that check functionality the issue did not ask for leave even a capable agent no way to get it right, and this belongs to task validity.

The authors used the checklist to examine ten commonly used agent benchmarks. Seven violate task validity, seven violate outcome validity, and all ten fall short in reporting [@zhu2025establishing]. A few examples show how large these defects are:

- In the airline part of τ-bench, some tasks are deliberately designed to be unsolvable, for example a request to change a ticket that can be neither refunded nor changed. Such a task counts as a success if the state of the environment has not changed. An agent that does nothing and only returns an empty reply therefore succeeds on all of these tasks, and reaches a success rate of 38% on this part.
- On SWE-Lancer, an agent can find the test files and replace them with an assertion that always holds. It then gets full marks without solving any problem.
- KernelBench uses fuzzing, that is, randomly generated inputs, to check the GPU kernel functions that agents write. The fuzzing is not thorough enough, and the rate of correct functions is overestimated by 31 percentage points.
- Of the 46 tasks in the Chrome part of OSWorld, 13 no longer work because websites have been redesigned. The result of the agent UI-TARS on this part is therefore underestimated by 28 percentage points.

The authors estimate that defects of this kind can make estimates of agent performance too high or too low by up to 100% in relative terms. After they corrected CVE-Bench according to the checklist, the overestimate of performance fell by 33 percentage points [@zhu2025establishing].

The simplest ways to check these two conditions cost very little. For outcome validity, prepare two special "systems under test" while you build the tasks: an empty agent that does nothing, and an agent that directly submits the reference solution. The empty agent should score zero on every task. Even where the correct thing to do is to refuse, doing nothing should not be enough to score. The agent with the reference solution should always get full marks. Where a task does not behave like this, its grader has a problem. Running each of them once on 60 tasks makes 120 trials that cost almost no tokens.

For task validity, ask a person who has the target capability to do a sample of 10 to 20 of the tasks. They note which ones cannot be done, and which can be done without the capability. At 20 to 40 minutes per task, this takes about 3 to 13 hours. [@sec-code-grading] extends this approach into a systematic test of the graders.

## Reliability: would a retest give the same result? {#sec-validity-reliability}

Step on a bathroom scale three times in a row, and it shows 70, 73, and 68 kilograms. Your weight has not changed, but the scale says something else each time, so no single reading can be trusted. Reliability is about this: if the same measurement is done again, is the result the same?

For an agent, "done again" can mean several things. Each of them makes the score fluctuate, and each for a different reason:

- With another set of tasks of the same kind, it matters which tasks were drawn.
- With another trial of the same tasks, the agent is nondeterministic: it does not do the same thing every time.
- With another rater, or another pass of the judge model, the grader makes errors.
- On another day or another machine, the infrastructure differs.

The most common quantity for reliability is the reliability coefficient, which this book defines in one sentence. In the set of systems under test being compared, it is the proportion of the differences in scores that comes from true differences between the systems. The rest comes from the noise of the measurement. The coefficient lies between 0 and 1. At 0.9, nine tenths of the differences in scores reflect true differences between the systems, and one tenth is noise. At 0.3, most of it is noise.

This definition contains a condition that is easily missed: "in the set of systems under test being compared". Think of the bathroom scale again. Even if it is sometimes off by a kilogram, it always ranks an adult, a child, and a cat correctly. With three adults of almost the same weight, the order may change every time. The scale is the same. The true differences have become smaller, and the noise has not.

A set of tasks behaves the same way. With the same tasks and the same number of trials, reliability is high when the systems compared differ widely in capability, and low when they are about equally good. The reliability coefficient is therefore meaningful only when several systems are compared, and it is not an inherent property of a benchmark. Hardy et al. say this directly: reliability belongs to an object of measurement, a scope of generalization (how far one wants to generalize), and an evaluation design, and not to a benchmark alone [@hardy2026agent].

@fig-c04-reliability lets you change both quantities. The true success rates of 8 systems under test are spread around 50%, and the figure shows how each of them scores in two independent evaluation runs. Each run uses its own set of tasks, drawn from the same kind of tasks. When the true differences between systems are small and the tasks are few, the ranks in the two runs often swap. Increase the true differences, or add tasks and trials, and the ranks become stable.

```{figure}
//| figure: c04-reliability
//| label: fig-c04-reliability
//| fig-cap: "The success rates of 8 systems under test in two independent evaluation runs. Hollow circles are the true success rates, and the two kinds of solid dots are the values measured in the two runs. The light band reaches two standard deviations of the measurement noise to either side, and the numbers on the right are the ranks in the two runs. The size of the noise is taken from the variance components of the coding project, as estimated from the companion simulated data (a variance component is the share of the total fluctuation that comes from one source). The distribution of the systems is set for illustration. A new set of tasks may also be harder or easier for all systems, which then rise or fall together; this overall shift does not change the ranks and is left out of the figure. Press 'Re-measure on new tasks' to see how the ranks change."
```

Imagine that a team has to choose one of 8 candidate configurations. Their true success rates are close to one another, with a standard deviation (the typical distance from the average) of about 4 percentage points. At the noise level of the figure, the reliability coefficient depends on how much the team measures:

- With 60 tasks and one trial per task, it is only about 0.37. The same system comes first in both runs less than 30% of the time.
- With 60 tasks and 5 trials per task, it rises to about 0.69.
- To reach 0.9 with 5 trials per task, it takes about 245 tasks.

The ranks tell the same story. How well the ranks of two runs agree is measured by the rank correlation, which is 1 when they are identical and 0 when they are unrelated. In the first of these designs, it is only 0.37 on average. The numbers here are set for illustration. What they show is how the reliability coefficient depends on the objects being compared and on the evaluation design.

With only one system, there are no "differences between systems" to speak of, and a reliability coefficient cannot be defined. What can be estimated then is the standard error of measurement: roughly how far this system's score would move with another set of tasks of the same kind and new trials. For the bathroom scale, it is roughly how many kilograms the readings of one person scatter. For an agent, it includes the fluctuation caused by how hard the tasks are; the advanced section calls an error counted this way the absolute error.

So there are two measures of whether a retest agrees: the standard error for one system, and the reliability coefficient for a set of systems. [@sec-intervals] discusses how to compute an interval for the success rate of one system.

### Reliability of a measurement and reliability of an agent

[@sec-agent-vs-model] described reliability as "whether the score comes out close when the same system is measured again". That is the case of a single system above, measured by the standard error. The same chapter also kept two kinds of reliability apart. The one discussed here is a property of the measurement. Agent reliability is a property of the agent, and [@sec-metrics] discusses it.

An agent that has only an even chance of success on every task is very unreliable. Yet as long as there are enough tasks and trials, the standard error of its measured success rate is small, and the conclusion "its success rate is 50%" can be very stable. The reverse also happens. An agent may perform the same way every time, but if it is evaluated on only 5 tasks, it is still measured with low reliability when it is ranked against other systems. The nondeterminism of the agent is one of the sources of measurement noise, but the two quantities have to be reported separately.

### High reliability is not high validity

Reliability answers only "are the results consistent". It does not answer "do the results point to what is to be measured". A bathroom scale that always shows three kilograms too much is perfectly consistent, and wrong every time. The Standards distinguish the two kinds of error. Random error lowers reliability. Systematic error does not lower reliability, but lowers validity as a construct-irrelevant factor [@aera2014standards].

In an evaluation, a systematic error can look like this. Imagine a kind of task that is meant to measure repair ability, but that also always requires an obscure build tool to be configured first. A system that is good at configuring this tool will steadily score a little higher on every set of such tasks. However many sets are used and however many times the measurement is repeated, the ranks stay the same, and the reliability coefficient can be close to 1. Yet the ranks partly reflect skill at configuring the tool and not repair ability. @fig-c04-consistent draws this situation.

On a set of public tasks, training contamination looks the same. A system that has seen these tasks steadily scores a little higher every time it is measured on them again. But this gain stays in the score only because every retest uses the same set of tasks. With another set of the same kind that the system has not seen, it disappears. [@sec-validity-argument] therefore places it in the step from this set of tasks to new tasks of the same kind. A reliability coefficient computed on the reused tasks cannot see it.

```{figure}
//| figure: c04-consistent
//| label: fig-c04-consistent
//| fig-cap: "The measured scores (dots) of 6 systems under test, 5 evaluation runs each. The horizontal axis is their true capability. On the diagonal the score exactly equals the capability, and the vertical line from the diagonal to the dots of a system is its systematic bias. In the default setting the noise is small and the bias fairly large. The 5 dots of each system lie close together and the reliability coefficient is close to 1, yet the dots are off the diagonal, and the ranks differ from the ranks of true capability. The bias here is the points gained or lost through a skill that the tasks require in addition and that is irrelevant to the construct. Set the bias to zero and raise the noise, and see how the two failures look different. The numbers are constructed for illustration."
```

Conversely, a measurement with low reliability always has low validity. A score that is mostly noise cannot correlate strongly with anything, including the capability it is meant to represent. The advanced section of this chapter proves how far this goes: the correlation of a score with any external quantity does not exceed the square root of the reliability coefficient. A score with a reliability coefficient of 0.25 correlates with the true capability at most at 0.5. Validity therefore cannot do without reliability, but reliability alone is not enough for it. In the chain of reasoning below, it takes up only one step.

## The object of measurement {#sec-validity-object}

Whose score a score is determines which fluctuations count as signal and which as noise. The answer to "whose" is the object of measurement, and four kinds are common in agent evaluation.

**One system under test.** "What is the success rate of our agent on tasks of this kind?" There is nothing to compare it with, and what has to be estimated is a standard error or an interval.

**Several fixed systems under test.** Each system is a definite model with a definite harness, a set of tools, and a budget, and the conclusion is "system A is better than system B". Which tasks were drawn and how each trial happened to go are noise. The harness is part of the system, so the differences it brings are signal.

**Several models, with the harness not fixed.** The conclusion is "model A is better than model B", meaning that whichever harness is used, A is usually better. How well a model happens to go with a harness (their interaction) has now become noise. The scores of one model go up and down with different harnesses, and this fluctuation has nothing to do with "whether the model is good". [@sec-agent-vs-model] mentioned a finding of HAL that is exactly this interaction: which harness is better depends on the model.

**A family of models, or a period of time.** The conclusion is "the capability of this family of models is improving". Besides the noise above, the benchmark itself may change over time: tasks are taken into training data, and websites in the environment are redesigned. [@sec-validity-goodhart] discusses this.

The reliability for the second and the third object can differ greatly. Hardy et al. estimated both on the 9 agent benchmarks included in HAL (Holistic Agent Leaderboard). For ranking fixed combinations of model and harness, the reliability coefficients are between 0.935 and 0.994. For ranking the models themselves, they are only 0.148 to 0.841.

More tasks do not close this gap. In the data they analyzed, when the uncertainty comes mainly from covering too few harnesses, adding tasks of the same kind without limit raises the reliability of the model ranking by at most about 0.1. They fitted the model again separately on the data of Harbor Index and got the same pattern [@hardy2026agent].

The same phenomenon can be seen in the companion simulated data. Run `code/stats/variance.py --lang en` on the coding project, which has 60 tasks with 5 trials per task. The same data give two reliability coefficients: one for ranking the 6 fixed systems, and one for ranking models, when the 6 systems are treated as 3 models times 2 harnesses. These two estimates have errors of their own. But the simulated data were generated from known parameters, so they can be compared with the true values:

| What is ranked | Variance of the true differences: estimate (standard error) | Reliability coefficient: estimate | Range within one standard error | Reliability coefficient: true value |
|---|---|---|---|---|
| 6 fixed systems | 0.0088 (0.0051) | 0.92 | about 0.84 to about 0.95 | about 0.90 |
| 3 models | 0.0005 (0.006) | 0.08 | 0 to about 0.5 | about 0.57 |

For ranking systems, the estimate is close to the true value. For ranking models, the true value is much higher than the estimate, which is not surprising with so large a standard error. With only 3 models and 2 harnesses, the differences between models and the interaction can hardly be separated at all, as @fig-c04-systems shows. Counting only the agent's own failures, the success rate of model M1 differs by about 18 percentage points between the two harnesses. That is more than the largest gap between the average results of the three models, about 15 points.

```{figure}
//| figure: c04-systems
//| label: fig-c04-systems
//| fig-cap: "The success rates of the 6 systems under test of the coding project in the companion simulated data, that is, 3 models with 2 harnesses each, on 60 tasks with 5 trials per task. Only the agent's own failures are counted. The line segments are 95% intervals computed by task and reflect the absolute error of a single system. When several systems are compared on the same set of tasks, how hard the tasks are affects them all equally, so two overlapping segments do not mean that the two systems do not differ. The short dashed lines are each model's average over the two harnesses."
```

On one point the estimates and the true values agree, as @fig-c04-tasks shows. The reliability of ranking models soon stops at a plateau, and the height of the plateau is set by the number of harnesses and not by the number of tasks.

```{figure}
//| figure: c04-tasks
//| label: fig-c04-tasks
//| fig-cap: "The reliability coefficient as the number of tasks changes. The solid line is for ranking fixed systems under test. The dashed line is for ranking models, with the harness treated as a condition that varies, and the dotted line is its limit when tasks are added without end. The variance components are taken from the coding project of the companion simulated data. You can switch between the estimates of variance.py (counting only the agent's own failures) and the true values used to generate the data. Under both, the solid line keeps rising with the number of tasks, and the dashed line soon stops at a plateau; only with more harnesses does the plateau rise."
```

This has a direct consequence for design. If the conclusion to be drawn is about models, adding tasks does not help much; add kinds of harness, or narrow the conclusion to "with this harness". If the conclusion is about fixed systems, adding tasks and trials is effective, and the advanced section gives the formula for how many tasks are needed. [@sec-variance] uses variance components to separate all of these sources completely.

## The validity argument: a chain of reasoning that can be checked step by step {#sec-validity-argument}

So far we have met constructs, the five kinds of evidence, the two conditions, and reliability, one at a time. What ties them together is the validity argument. It writes "the score supports a certain conclusion" as a chain of inferences from trials to a decision, and states the assumptions each step relies on. Evidence is then collected to check these assumptions.

This is what Kane recommends: to write a claim based on scores as an argument. The argument lists every inference from the performance to the interpretation and use of the score, together with the assumptions that support it. Validation then means evaluating whether the argument is complete and coherent and whether each step is credible [@kane2013validating].

Kane's framework as summarized by Cook et al. has four inferences [@cook2015contemporary], and a driving test shows all of them. The examiner turns what they observe into a score: scoring. The score from one day and a few streets is taken as a reflection of how the person drives under test conditions in general: generalization. It is then taken as a reflection of how they will drive in the real world, alone in traffic: extrapolation. Finally the score is used for a decision or an action, here whether to issue a license, and this book simply calls that step the decision.

Applied to agent evaluation, the four steps are as follows.

**Scoring**: from the transcript and final state of a trial to the score of that trial. This step makes three assumptions. The grader judges successes as successes and failures as failures. The agent did not score by exploiting the grader. Infrastructure errors are handled by rules set in advance, and are not quietly counted as failures of the agent.

**Generalization**: from the average score over these few dozen tasks and these few trials to the expected score on tasks of the same kind under the same conditions. The expected score is what one would get if such tasks and trials could be continued without end. This step assumes that the tasks are a representative sample of tasks of the same kind, that the system under test has not seen them, and that there are enough tasks and trials. The score must also not depend on the state of the machine at a particular time or on a particular rater. When the conclusion is about a model, it must not depend on a particular harness either.

**Extrapolation**: from the expected performance on tasks of the same kind to the construct, that is, the target capability or performance in real work. This step assumes that a task succeeds if and only if the target capability is present, and that the tasks cover the main parts of the construct. It also assumes that the evaluation environment is close enough to the conditions of real use.

**Decision**: from the judgment about capability to a specific decision, such as releasing, choosing a model, or announcing a result. This step assumes that the difference between scores is larger than the precision the decision needs, and that the consequences of deciding by the score are as expected. It also assumes that the score has not been distorted by being treated as a target.

A condition that makes one of the steps fail is called a validity threat. @fig-c04-chain draws the four steps as a chain. Each comes with the checklist condition and the evidence that support it, and with the most common validity threats.

```{figure}
//| figure: c04-chain
//| label: fig-c04-chain
//| fig-cap: "The four inferences of the validity argument, linked in order. For each step, the figure states what it infers from what, the checklist condition and the main validity evidence that support it, and the most common validity threats. If any step fails, the conclusions after it lose their basis."
```

The chain turns "can this score be trusted" into several questions that can be answered separately. Cook et al. recommend spending the effort of collecting evidence on the most questionable assumptions in the chain [@cook2015contemporary].

Which step is most questionable depends on the conclusion. A regression gate has to answer "did this change break something that could already be done". Extrapolation is almost no problem there. The most questionable steps are scoring and generalization: whether the grader works at some times and not at others, and whether there are enough tasks. It is different for a published result that is meant to support "our agent is up to real software engineering work". There the most questionable step is extrapolation, and no number of additional tasks and trials can make up for it.

Read with this chain, the case at the start of this chapter has problems in all four steps:

- Scoring: tests that enforce a particular implementation judged correct patches as failures.
- Generalization: the models had seen the tasks in training, and the results on these 500 tasks no longer represent the results on new tasks of the same kind.
- Extrapolation: the judgment of the maintainers shows that passing the tests does not mean that the code can be merged.
- Decision: the score became a target that companies competed to report when releasing models. By OpenAI's own conclusion, the improvements near 80% increasingly reflect exposure to this benchmark in training. Using it to choose between frontier models can no longer be defended. [@sec-validity-goodhart] explains this pressure.

OpenAI retired the benchmark precisely because, for the conclusion it cared about, this chain was already broken.

## How the four steps map onto other frameworks {#sec-validity-map}

By now you have met quite a few terms: the two conditions of the checklist, the five kinds of validity evidence, construct underrepresentation and construct-irrelevant variance, and various specific threats. Each has its own origin, but they all name places on the same chain of reasoning. @tbl-c04-map and @tbl-c04-threats show which of the four steps each one belongs to. No single source gives this mapping; it is an arrangement made by this book. Whenever later chapters speak of validity, they use the terms of these two tables.

::: {.table #tbl-c04-map title="How the four steps of the validity argument map onto other frameworks"}
| Step | Premise → conclusion | Condition in the checklist | Main evidence |
|---|---|---|---|
| Scoring | The transcript and final state of a trial → the score of that trial | Outcome validity | Response processes |
| Generalization | The average score over these tasks and trials → the expected score on tasks of the same kind under the same conditions | The measures against contamination (R.3, R.4) and the confidence intervals (R.10) of the reporting part | Internal structure (including reliability coefficients) |
| Extrapolation | The expected performance on tasks of the same kind → the construct (the target capability, performance in real work) | Task validity | Test content; relations to other variables |
| Decision | The judgment about capability → a specific decision | None | Consequences of testing |
:::

::: {.table #tbl-c04-threats title="Common validity threats in the four steps"}
| Step | Common validity threats |
|---|---|
| Scoring | False positives and false negatives of the grader (tests too loose or too strict, misjudgments by the judge model); scoring by exploiting the grader; infrastructure errors mixed into the score |
| Generalization | Too few tasks or trials; clustered tasks; training contamination; chance fluctuations from the harness, the raters, and the machine configuration |
| Extrapolation | Construct underrepresentation; construct-irrelevant variance (a shortcut exists, the task cannot be done even with the capability, or the tasks require an additional skill unrelated to the capability); an evaluation environment that does not match real conditions |
| Decision | Differences smaller than the measurement error; a score used for something the evaluation was not made for; a conclusion about a system stated as a conclusion about a model; a score distorted by being treated as a target |
:::

A few entries in the tables need explaining.

Reliability is not a separate kind of evidence; it is the core of the generalization step. The reliability coefficient supports this step together with the evidence on internal structure: whether the tasks agree with one another, and whether there are tasks on which strong systems fail more often.

Training contamination is placed under generalization and not under extrapolation. What it breaks is the assumption that "the tasks are a sample the system under test has not seen", and a new set of tasks of the same kind can test that. A high reliability coefficient cannot. When the measurement is repeated on the same set of tasks, the gain from having seen them is there every time, and the more often it is repeated, the more stable the ranks are. So however high the coefficient on this set of tasks is, the generalization step may still have a problem.

Construct-irrelevant variance is an umbrella term, and it belongs to whichever step it enters by. A test that requires a function name to be guessed is a false negative of the grader and belongs to scoring. The gain from having seen the tasks belongs to generalization. What the table puts under extrapolation is the part brought in by the design of the tasks themselves, such as shortcuts or additional requirements unrelated to the capability.

The object of measurement appears in two steps. What the conclusion is about determines which fluctuations count as noise in generalization, and it also determines what may be said in the decision.

Each cell of the tables lists only the main item. In fact, one kind of evidence can support more than one step. Cook and Hatala list examples of evidence once by the five kinds and once by the four inferences [@cook2016validation], and reading their two tables side by side shows this.

- The sampling plan of the tasks belongs to test content among the five kinds of evidence. Among the four steps, it is listed under generalization, since it is exactly the evidence needed for the assumption that "the tasks are a representative sample".
- Inter-rater agreement and factor analysis (which looks for groups of tasks that rise and fall together) both belong to internal structure. Agreement is listed under generalization, and factor analysis under extrapolation.

One habit runs through the whole book: when you meet a new evaluation design or a new threat, first ask which of the four steps it belongs to.

### An example: can the new version replace the one in production?

Here is a short validity argument written with these two tables. It is a constructed example. It starts from the statement of the construct of the travel project in [@sec-validity-construct], and the conclusion to be supported is "the new version can replace the version in production".

- **Scoring**. Assumption: the judge model rarely makes an error in judging whether a "refusal according to policy" is correct. Evidence at hand: the final state of orders and charges is checked by code. Evidence missing: how many of the transcripts that the judge model called successful are misjudgments. Smallest check: a person reviews 20 of these transcripts and counts the misjudgments, about 2 hours, at no cost in tokens.
- **Generalization**. Assumption: 60 tasks with 5 trials each are enough to tell the new and the old version apart. Evidence at hand: in the companion simulated data, the reliability coefficient for the 6 systems of the travel project is only 0.68 (counting only the agent's own failures), lower than in the coding project. Evidence missing: how large the difference between the two versions is, and whether its interval includes 0. Smallest check: use the trials at hand to compute the difference between the two versions, task by task, and its interval, about 30 minutes.
- **Extrapolation**. Assumption: the simulated user applies pressure the way a real passenger would, and the tasks cover the various clauses of the after-sales policy. Evidence at hand: the task list has been checked against the clauses of the policy. Evidence missing: how the simulated user differs from real passengers. Smallest check: take 20 anonymized real conversations about refunds and rebooking and read them side by side with those of the simulated user. Note what real passengers say and the simulated user does not, about 2 to 3 hours.
- **Decision**. Assumption: the difference between the two versions is larger than the precision the decision needs, and after the replacement there will be no more transfers to a person and no more complaints than before. Evidence at hand: none. Evidence missing: what happens after release. Smallest check: before the replacement, write down the rule for the decision, for example how far below the old version the success rate of the new one may be and still be acceptable. This takes about 30 minutes, and [@sec-decisions] explains how to set this tolerated gap. In the first week after the replacement, compare the proportion of tickets transferred to a person.

The four checks together take about 5 to 6 hours of people's time and cost no tokens. The most questionable steps for this conclusion are scoring and extrapolation. Problems of generalization can mostly be eased by adding tasks and trials; problems of these two steps cannot.

## After a score becomes a target {#sec-validity-goodhart}

Imagine a school that is judged only by the exam results of its pupils. Before long, the lessons are about the exam, and the results rise faster than what the pupils know. Once a score is widely reported, the same happens to it: it is no longer only a measurement but also a target. Researchers tune prompts and harnesses to raise it, model developers put similar tasks into the training data, and readers of leaderboards choose by it.

The score is a proxy: something easy to measure that stands in for the capability people care about. Under this pressure, the two drift apart. The phenomenon is often called Goodhart's law. Manheim and Garrabrant quote its original formulation: any observed statistical regularity will tend to collapse once pressure is placed upon it for control purposes [@manheim2018categorizing].

They describe four ways in which this happens, and each can be found in agent evaluation.

- **Regressional**: whoever comes first by a proxy is first partly because of the true target and partly because of the difference between the proxy and the target. The first place on a leaderboard is in part "the luckiest one". The closer the systems being compared and the larger the noise, the larger this part.
- **Extremal**: when the proxy takes extreme values, it may be related to the target in another way than usual. SWE-bench Verified near 80% is like this. OpenAI audited the tasks that its model o3 had failed to solve consistently, and more than half of them have material defects. Epoch AI infers from this that at least 16.4% of all tasks are defective [@epoch2026swe]. In such a range, a further small rise in the score may come from capability. It may also come from passing defective tasks by chance or from memory of the training data. The score itself cannot tell which.
- **Causal**: capability raises the score, but raising the score directly does not raise capability. Tuning a harness for one benchmark, or adding problems of the same kind as the benchmark to training, can raise the score in this way.
- **Adversarial**: the party being evaluated knows the rules of the evaluation and acts accordingly. The agent on SWE-Lancer that rewrites the test files and gets full marks belongs here.

The scores on the official SWE-bench leaderboard show such a flattening, as @fig-c04-swebench draws for its Verified part. In the first ten months, the best result to date rose from 40.6% to 75.2%. In the eight months after that, it gained only 4 more percentage points.

One group of submissions runs different models with the same simple harness. It began only in July 2025, and its best result has kept rising. By February 2026, it was only 2.4 percentage points below the best result of the whole leaderboard.

```{figure}
//| figure: c04-swebench
//| label: fig-c04-swebench
//| fig-cap: "Submissions to the Verified part of the official SWE-bench leaderboard. The horizontal axis is the date of the entry, and the vertical axis the proportion of the 500 tasks resolved. Solid dots are submissions that run different models with the simple harness mini-SWE-agent, hollow circles are the other submissions, and the stepped line is the best result to date. The dashed line at 83.6% is the most one can get with only the tasks that have no known defect. By OpenAI's audit, about 82 of 138 tasks have material defects, which is 16.4% of all 500 (Epoch AI calls this a lower bound). The data were taken from swebench.com on December 13, 2026, and the last entry is dated February 26, 2026; 16 entries dated before the release of Verified are not drawn."
```

The numbers in the figure have to be read with care. The leaderboard mixes different harnesses, and single and multiple attempts. Its maintainers have verified some submissions and not others. It also leaves out the results that companies report themselves when they release a model, so the best result here, 79.2%, is lower than the number OpenAI cited in the case [@swebench2026leaderboards]. Even so, the shape is clear. The curve flattens not far below the highest score that can be reached with only the tasks that have no known defect.

There are several ways of dealing with this effect. All of them keep the chain of reasoning behind the score sound under pressure, at different costs.

**Keep back a set of tasks that are not public.** Use the public task set for communication, and keep another set of tasks of the same kind as a private held-out set, used only when a decision is made. Keep comparing the scores on the two sets. If the gap widens, part of the improvement on the public set is not capability.

The private held-out set does not have to be large. Take 50 tasks with 3 trials per task, and the variance estimates of the coding project in the companion simulated data:

- **Precision.** The standard error of the success rate on this set is about 5 percentage points. The two sets have to differ by more than about 11 to 14 percentage points before the gap can be told apart from noise, depending on the size of the public set.
- **Cost.** In the coding project this is 150 trials. By the estimate in [@sec-projects], they take about 15 million to 150 million tokens, and about 7.5 to 75 hours in sequence.

**Bring in new tasks regularly.** Label each task with the date its source material (commit, issue, documentation) became public. Compare only on tasks whose source material became public after the training cutoff of the model under test. The date that counts is when the material became public, not when the team wrote the task. Tasks written privately from material that is not public are outside the scope of this check. The cost is that scores from different times can no longer be compared directly; tasks that appear in both sets have to link them.

**When scores approach saturation, audit the tasks that were not solved.** This is what OpenAI did: it picked out the tasks that a strong model had failed to solve consistently and examined them one by one. On SWE-bench Verified, this step led OpenAI to the conclusion that the score no longer represents capability. Suppose that one engineer familiar with the field needs 20 to 30 minutes per task. Auditing 100 tasks then takes about 33 to 50 hours.

**Separate the task set used for development from the task set used for decisions.** Suppose a team tunes prompts and harness again and again on a set of tasks, and then announces an improvement from the score on the same set. Regressional and causal effects then appear together. The development set can be used freely; the held-out set is used only once, when a decision is made.

The simplest step costs no tokens at all. When you report a score, write down the conclusion it is meant to support, and look for a counterexample to it: a situation in which "the score is high but the conclusion does not hold". If you can think of one, it is worth checking whether it is happening.

::: {.principle}
**Question**: When a score rises, has capability really improved?

**Principle**: Validity is a judgment about a conclusion and not an inherent property of a benchmark. For every conclusion you want to draw, you must be able to write a chain of reasoning from trials to a decision: scoring, generalization, extrapolation, decision. Write down for each step the assumptions it relies on and the evidence that supports it, and check the most questionable step first. Reliability belongs to the generalization step. It is a necessary condition for validity and not a sufficient one, and it is meaningful only for a definite object of measurement. Once a score becomes a target of optimization, the chain loosens under the pressure. Check it with a private held-out set and an audit of defective tasks.

**Simplest option**: For every conclusion you want to draw, write one sentence, "what a high score shows, and because of what". Then look for a counterexample: a situation in which the score is high and the conclusion does not hold. If you find one, check whether it has really happened.
:::

::: {.advanced title="Classical test theory, reliability as an upper bound, and argument-based validation"}
This section derives several conclusions used in the main text. It assumes that you know expectation, variance, covariance, and the correlation coefficient. These are derived in full:

- the definition of reliability in classical test theory, and why it equals the correlation between parallel forms;
- the standard error of measurement;
- the upper bound that reliability puts on the validity coefficient, together with the correction for attenuation;
- regression to the mean when a true score is estimated from an observed score;
- the Spearman–Brown formula with split-half reliability.

The types of measurement scale and argument-based validation have no formulas that need deriving. For these, the section gives definitions, rules for telling them apart, and examples. Two related theories come later. Generalizability theory divides the variance among several sources such as tasks, trials, and harness, and is in the advanced section of [@sec-variance]. Item response theory estimates task difficulty and system ability together, and is in [@sec-items]. The online textbook by Truong and Koyejo presents these methods systematically in the context of AI evaluation [@truong2026ai].

#### Classical test theory {#sec-validity-ctt}

Classical test theory writes the observed score $X$ of a measurement as the sum of a true score $T$ and an error $E$:

$$
X = T + E,\qquad \mathbb{E}[E \mid T] = 0 .
$$ {#eq-c04-ctt}

The true score is the score a test taker would get on average over infinitely many independent repeated measurements. For test taker $s$, $T_s = \mathbb{E}[X \mid s]$, with the expectation taken over repeated measurements of $s$. So $\mathbb{E}[E \mid T] = 0$ holds by definition, and it implies $\operatorname{Cov}(T, E) = 0$. Over a set of test takers, the variance of the observed scores can therefore be decomposed as

$$
\sigma_X^2 = \sigma_T^2 + \sigma_E^2 .
$$

Reliability is defined as the proportion of the variance of the observed scores that is variance of the true scores:

$$
\rho_{XX'} = \frac{\sigma_T^2}{\sigma_X^2} = \frac{\sigma_T^2}{\sigma_T^2 + \sigma_E^2} .
$$ {#eq-c04-rel}

This is the formal version of the sentence in the main text: of the differences in scores, the proportion that comes from true differences. It also equals the square of the correlation between the observed score and the true score. The reason is that $\operatorname{Cov}(X, T) = \sigma_T^2$, so $\operatorname{Corr}(X,T)^2 = \sigma_T^4 / (\sigma_X^2 \sigma_T^2) = \rho_{XX'}$.

$\sigma_T^2$ cannot be observed directly, so reliability has to be estimated from repeated measurements. Take two measurements $X = T + E$ and $X' = T + E'$. They are called parallel forms if they have the same true score and the same error variance, and if the two errors are uncorrelated with each other and with the true score. Then

$$
\operatorname{Cov}(X, X') = \operatorname{Cov}(T + E, T + E') = \sigma_T^2,
$$

$$
\operatorname{Corr}(X, X') = \frac{\sigma_T^2}{\sigma_X \sigma_{X'}} = \frac{\sigma_T^2}{\sigma_X^2} = \rho_{XX'} .
$$

The reliability coefficient therefore equals the correlation between the scores on two parallel forms, which is where the notation $\rho_{XX'}$ comes from. The rank correlation between the two evaluation runs in @fig-c04-reliability is what this quantity looks like on ranks.

What counts as a "repeated measurement" determines what counts as the true score. If every retest uses the same set of tasks and only runs new trials, everything peculiar to this set stays in the true score, including the gain from having seen these tasks. If every retest uses a new set of tasks of the same kind, all of this becomes error.

**Applied to agent evaluation.** The test takers are a set of systems under test $s$, one measurement is $k$ trials on each of $n$ tasks, and the observed score is the average success rate. Let the result of trial $r$ of system $s$ on task $t$ be

$$
Y_{str} = \mu + \tau_s + \beta_t + \gamma_{st} + \varepsilon_{str},
$$

The terms have these meanings, and all of them are uncorrelated with one another:

- $\tau_s$ is the effect of the system (variance $\sigma_s^2$);
- $\beta_t$ is the difficulty of the task (variance $\sigma_t^2$);
- $\gamma_{st}$ is the interaction between system and task, that is, how much better or worse this system does on this particular task than the first two terms predict (variance $\sigma_{st}^2$);
- $\varepsilon_{str}$ is the randomness of the trial (variance $\sigma_\varepsilon^2$).

When all systems are evaluated on the same set of tasks, the task difficulty $\beta_t$ makes them all rise and fall together and does not change the comparison between them. So when systems are compared, the error contains only the last two terms:

$$
X_s - \bar X = (\tau_s - \bar\tau) + (\delta_s - \bar\delta),
$$

where the error is

$$
\delta_s = \frac{1}{n}\sum_t \Big(\gamma_{st} + \frac{1}{k}\sum_r \varepsilon_{str}\Big),
$$

and its variance is

$$
\sigma_\delta^2 = \frac{\sigma_{st}^2 + \sigma_\varepsilon^2 / k}{n} .
$$

The reliability coefficient for comparing systems is then

$$
\rho = \frac{\sigma_s^2}{\sigma_s^2 + \big(\sigma_{st}^2 + \sigma_\varepsilon^2/k\big)/n} .
$$ {#eq-c04-rel-agent}

@fig-c04-reliability is computed by this expression. It is the simplest case of the generalizability coefficient of generalizability theory. That theory also distinguishes two errors. The relative error matters when only the ranks count, and it is the one in the expression above. The absolute error matters when the score itself counts, and it has $\sigma_t^2/n$ added.

#### The standard error of measurement {#sec-validity-sem}

From @eq-c04-rel, $\sigma_E^2 = \sigma_X^2 (1 - \rho_{XX'})$, and the standard deviation of the error

$$
\mathrm{SEM} = \sigma_E = \sigma_X \sqrt{1 - \rho_{XX'}}
$$

is called the standard error of measurement. It describes how much the score of one test taker fluctuates over repeated measurements, in the same unit as the score, so it is meaningful for a single system too.

For numbers, take the estimates for the coding project in the companion simulated data: $\sigma_{st}^2 \approx 0.013$, $\sigma_\varepsilon^2 \approx 0.153$, $\sigma_t^2 \approx 0.078$. With 60 tasks and 5 trials per task:

- The standard deviation of the relative error is about $\sqrt{(0.013 + 0.153/5)/60} \approx 0.027$, or 2.7 percentage points. It answers "compared with other systems on the same set of tasks, how dependable is its rank".
- The absolute error also counts task difficulty, and is about $\sqrt{(0.078 + 0.013 + 0.031)/60} \approx 0.045$, or 4.5 points. It answers "what is its success rate on tasks of this kind".

With only one system, only the absolute error can be estimated. In the data of one system, the interaction $\sigma_{st}^2$ and the task difficulty $\sigma_t^2$ cannot be separated. Together they are the differences between this system's success rates on the various tasks. The variance of its absolute error,

$$
\frac{\sigma_t^2 + \sigma_{st}^2}{n} + \frac{\sigma_\varepsilon^2}{nk}
$$

can be estimated directly: take the sample variance of the per-task success rates and divide it by $n$. The relative error can be estimated only with several systems on the same set of tasks. The intervals of the systems in @fig-c04-systems are computed from this absolute error.

For results that are either a success or a failure, the size of the error also changes with the success rate. The result of a trial with success rate $p$ has variance $p(1-p)$, which is largest at $p = 0.5$ and tends to 0 near 0 or 1. The Standards for Educational and Psychological Testing call the standard error at a particular score level the conditional standard error of measurement [@aera2014standards]. The single $\sigma_\varepsilon^2$ used above for all systems and tasks is an average over the levels of success rate. If a system has a very high or very low success rate, the part of its error that comes from trials is smaller than this.

#### Reliability is an upper bound on validity {#sec-validity-attenuation}

One kind of evidence for validity is the correlation of the score with an external quantity, called the validity coefficient. An example is the correlation between a coding agent's test success rate and the rate at which maintainers merge its patches. Let the external quantity $Y = T_Y + E_Y$ have measurement error too, with all errors uncorrelated with one another and with the true scores. Then $\operatorname{Cov}(X, Y) = \operatorname{Cov}(T_X, T_Y)$. From @eq-c04-rel, $\sigma_{T_X} / \sigma_X = \sqrt{\rho_{XX'}}$, and likewise for $Y$. Multiplying numerator and denominator of $\operatorname{Corr}(X, Y) = \operatorname{Cov}(T_X, T_Y) / (\sigma_X \sigma_Y)$ by $\sigma_{T_X}\sigma_{T_Y}$ gives

$$
\operatorname{Corr}(X, Y) = \operatorname{Corr}(T_X, T_Y)\sqrt{\rho_{XX'}\,\rho_{YY'}} .
$$

Because $|\operatorname{Corr}(T_X, T_Y)| \le 1$ and $\rho_{YY'} \le 1$,

$$
|\operatorname{Corr}(X, Y)| \le \sqrt{\rho_{XX'}} .
$$ {#eq-c04-bound}

This is what the main text means when it says that validity cannot do without reliability. A score with a reliability coefficient of 0.25 correlates with any external quantity at no more than 0.5. The equality above also shows that measurement error on either side weakens the observed correlation. Suppose an offline score correlates poorly with a metric in production. Before saying that the offline score is invalid, one has to rule out a reliability problem on both sides.

Turned around, this equality estimates the correlation between the true scores from the observed correlation. This is called the correction for attenuation:

$$
\operatorname{Corr}(T_X, T_Y) = \frac{\operatorname{Corr}(X, Y)}{\sqrt{\rho_{XX'}\,\rho_{YY'}}} .
$$

Take an example constructed for illustration. For a set of systems, the offline success rate and the users' adoption rate after release correlate at 0.6, and their reliability coefficients are 0.8 and 0.7. The corrected correlation of the true scores is about $0.6 / \sqrt{0.56} \approx 0.80$.

How good the corrected value is depends on how good the estimates of reliability are. When reliability is underestimated, the correction goes too far, and the computed value may even exceed 1. When only a few systems are compared, the observed correlation itself has a large sampling error. So use the corrected value only to judge "how much of the gap between the offline score and performance in production comes from measurement error", and do not report it on its own.

The reverse does not hold: high reliability does not guarantee high validity. Suppose the true score contains, besides the construct $C$, a systematic component $B$ that is irrelevant to the construct. It may be the points gained through a skill that the tasks require in addition, such as configuring an obscure build tool, and it is there on every set of tasks of the same kind. So $T_X = C + B$, with $C$ and $B$ uncorrelated. Then

$$
\operatorname{Corr}(T_X, C) = \frac{\sigma_C}{\sqrt{\sigma_C^2 + \sigma_B^2}},
$$

which depends only on how large $B$ is relative to $C$ and has nothing to do with the error $E$. Since $B$ is part of the true score, a larger $\sigma_B$ even raises the reliability $\rho_{XX'} = (\sigma_C^2 + \sigma_B^2)/(\sigma_C^2 + \sigma_B^2 + \sigma_E^2)$. @fig-c04-consistent is this model: when the error is small and $B$ is large, the reliability is close to 1 while the validity coefficient is clearly below 1.

Training contamination does not belong to this model, because the gain from having seen the tasks is stable only on the same set of tasks. Part of this gain is shared by all the tasks of one system, and in the data of that set it looks no different from a true difference between systems. When variance components are estimated, it is counted into the system effect $\tau_s$, and @eq-c04-rel-agent does not treat it as noise.

With new tasks of the same kind, the gain disappears. For the target of generalization, "the expected score on new tasks of the same kind", it is therefore an error, but one that a reliability coefficient computed on repeatedly used tasks cannot see. This is why the main text places it in the generalization step, while the $B$ here belongs to extrapolation.

#### Regression to the mean: the true score of the top entry {#sec-validity-regression}

The main text said that whoever comes first by a proxy is first partly because of the difference between the proxy and the target. Classical test theory can compute how large this part is. Over a set of systems under test, predict the true score $T$ by a linear function of the observed score $X$. The slope that minimizes the mean squared error is $\operatorname{Cov}(T, X) / \sigma_X^2 = \sigma_T^2 / \sigma_X^2 = \rho_{XX'}$, and the intercept makes the means of the two sides equal, so

$$
\hat T = \mu + \rho_{XX'}\,(X - \mu),
$$ {#eq-c04-shrink}

where $\mu$ is the mean of the scores of this set of systems. When $T$ and $E$ are both normally distributed, $\hat T$ is also the conditional expectation $\mathbb{E}[T \mid X]$. The expression says this: if a system's measured score is above the average by some amount, its true score is on average above it by only $\rho_{XX'}$ times that amount. The rest is error.

Take the default setting of @fig-c04-reliability, where the reliability coefficient is about 0.37. A system has a measured success rate 8 percentage points above the average of the 8 systems. The best estimate of its true success rate is then only about $0.37 \times 8 \approx 3$ points above the average. With a reliability coefficient of 0.92, the same 8 points give an estimate of 7.4 points.

The first place on a leaderboard is first partly because its error happened to be positive. So in a comparison with low reliability, its score can be expected to fall in the next evaluation, and no other reason has to be sought. This is the regressional kind of Goodhart effect, put into numbers.

#### The Spearman–Brown formula {#sec-validity-sb}

Make a test $m$ times as long, with the added parts parallel to the original one. How does its reliability change? In terms of the average score, the true score is unchanged. The error is now the average of $m$ errors that are uncorrelated and have the same variance, so its variance becomes $\sigma_E^2/m$. Substituting into @eq-c04-rel:

$$
\rho_m = \frac{\sigma_T^2}{\sigma_T^2 + \sigma_E^2/m}
= \frac{m\,\rho}{1 + (m - 1)\,\rho},
$$ {#eq-c04-sb}

where $\rho$ is the reliability of the original test. The second equality follows by dividing numerator and denominator by $\sigma_X^2/m$ and using $\sigma_E^2/\sigma_X^2 = 1-\rho$. This is the Spearman–Brown formula, published separately by Spearman and by Brown in 1910 [@spearman1910correlation; @brown1910some]. Solving it for the factor needed to reach a target reliability $\rho^*$ gives

$$
m = \frac{\rho^*\,(1 - \rho)}{\rho\,(1 - \rho^*)} .
$$

In agent evaluation, "making the test longer" means adding tasks: replacing $n$ in @eq-c04-rel-agent by $mn$ gives exactly @eq-c04-sb. The coding project of the companion simulated data can be used to verify this. For 6 fixed systems and 60 tasks with 1 trial per task, the reliability coefficient is about 0.76. To reach 0.9, $m = 0.9 \times 0.239 / (0.761 \times 0.1) \approx 2.83$, which is about 170 tasks. The decision study table of `variance.py` predicts reliability for other numbers of tasks. It gives 0.86 at 120 tasks and 0.93 at 240 tasks, which agrees with this estimate.

The formula has two premises, and in agent evaluation both may fail.

The first is that the added tasks are parallel to the existing ones. Tasks taken from another kind of repository or another line of business do not satisfy this; they change the content of the test and not only its length.

The second is that all of the error shrinks with the number of tasks. When the conclusion is about models and the harness varies as well, the error contains a term $\sigma_{mh}^2/n_h$ that shrinks only with the number of harnesses $n_h$. The limit of the reliability coefficient is

$$
\lim_{n \to \infty} \rho = \frac{\sigma_m^2}{\sigma_m^2 + \sigma_{mh}^2 / n_h},
$$

which is the plateau of the dashed line in @fig-c04-tasks. Hardy et al. say the same in words: more tasks will not always fix a leaderboard [@hardy2026agent].

The formula can also be used to estimate reliability when there is only one evaluation run. Split the tasks at random into two halves, so that every system gets one score on each half, and compute the correlation $r$ of the two half-scores across systems. Each half is only half as long as the original test. Putting $m = 2$ into @eq-c04-sb therefore gives the reliability at full length, $2r / (1 + r)$, called the split-half reliability. For example, if the two halves correlate at 0.6, the reliability at full length is about 0.75. Different random splits give somewhat different results, so one can repeat the split several times and take the average.

Care is needed when tasks are clustered. If tasks from the same repository or the same kind of business are split between the two halves, the halves will look too consistent. When the conclusion is to extend to new repositories or businesses, the split should be made by cluster, or the reliability will be overestimated.

Adding trials does not have the same effect as adding tasks. The number of trials $k$ shrinks only the term $\sigma_\varepsilon^2/k$, and however large $k$ is, $\sigma_{st}^2/n$ remains. [@sec-one-system] discusses how to divide a fixed budget between the number of tasks and the number of trials.

#### Types of scale {#sec-validity-scales}

Stevens divided measurement scales into four types by the transformations they permit, that is, by how the numbers may be rewritten without changing what they say [@stevens1946theory]. Lengths in meters can be rewritten in feet, for example. By this division, a statement about scores is meaningful if and only if no permitted transformation changes whether it is true.

| Scale | Permitted transformations | Meaningful operations and statistics | Example in agent evaluation |
|---|---|---|---|
| Nominal | One-to-one renaming | Whether two values are the same; counts, the mode | Failure categories (misunderstood the task, wrong tool call, unauthorized action) |
| Ordinal | Monotonically increasing transformations | Comparison of size; median, quantiles, rank correlation | Rubric scores of 1 to 5 given by experts; leaderboard ranks |
| Interval | $x \mapsto ax + b$, $a > 0$ | Comparison of differences; mean, standard deviation, correlation | Ratings from pairwise comparisons of the Elo or Bradley–Terry kind, where differences are meaningful and the zero point is arbitrary |
| Ratio | $x \mapsto ax$, $a > 0$ | Ratios; geometric mean, coefficient of variation | Number of tasks that succeeded, token usage, time to complete a task |

Two points are the most useful for agent evaluation.

First, the success rate, as "the proportion of tasks that succeeded", is on a ratio scale. "The success rate doubled" is unproblematic as a statement about this proportion. As a statement about capability, it requires the success rate to be proportional to capability, for which there is usually no basis. Going from 40% to 80% and going from 80% to 100% may represent completely different gains in capability.

Second, averaging scores on an ordinal scale quietly assumes an interval scale. Suppose system A gets scores of 3, 3, 3, 3 on four reports and system B gets 1, 5, 1, 5, so that both means are 3. Now relabel the levels without changing their order, so that 1, 3, 5 become 1, 2, 5. The mean of A becomes 2 and that of B stays at 3, and the conclusion changes from "the same" to "B is better". When scoring by a rubric, either report the median and the distribution, or first argue that the distances between levels are equal.

#### Argument-based validation {#sec-validity-iua}

Kane's framework distinguishes two arguments [@kane2013validating]. The interpretation/use argument states "what the scores are meant to show": it lists all the inferences and assumptions needed to get from the performance to the interpretation and use of the scores. The validity argument evaluates whether this argument is complete and coherent and whether its steps are credible.

In the abstract, Kane makes several claims. What is validated is the interpretation and use proposed for the scores, and not the test or the scores themselves. More ambitious claims need more support. The evaluation of a use must include an evaluation of its consequences, and negative consequences can make a use unacceptable. Validating an interpretation is not the same as validating a use based on it.

Cook and Hatala describe how to write an interpretation/use argument. First list as many assumptions as possible. Then pick the few that are most worrying and most questionable, and for each of them plan what evidence to collect to confirm or refute it [@cook2016validation].

Their example is an exam in which medical students show that they can perform a lumbar puncture. The decision to be supported is whether a student can be allowed to do a first puncture on a real patient under supervision. For each of the four steps, they write one assumption and the evidence needed. For generalization, the assumption is that the score on a single performance agrees with the scores over the whole test setting. The evidence is whether enough performances and conditions were sampled, and the reliability between stations and between raters.

Every step in agent evaluation can be written in the same way. Take generalization as an example, with constructed numbers:

- Premise: the average success rate of the system on 60 tasks with 5 trials per task is 0.62.
- Conclusion: its expected success rate on tasks of the same kind under the same conditions is close to 0.62.
- Assumptions: the tasks were drawn at random from tasks of the same kind, and the system has not seen them. There are enough tasks and trials. The score does not depend on a particular machine or a particular judge model.
- Evidence: the sampling plan of the tasks; the absolute error computed above, about 4.5 percentage points by the variance components of the coding project. A further check is whether the success rate falls clearly on tasks whose source material became public only after the training cutoff.
- Threats: clustered tasks, training contamination, all trials run on the same machine.

Evidence supports or weakens the assumptions, and validity threats are the conditions under which the inference does not hold. The four steps are joined end to end: the conclusion of each is the premise of the next. If any step fails, the conclusions after it lose their basis. This book therefore holds that the whole chain is no more credible than its weakest step. Cook et al., following Kane, call the fourth step Implications [@cook2015contemporary]. This book always calls it the decision, because in agent evaluation this step almost always comes down to a specific decision.

The chain also explains why validity has no single numerical value. The validity coefficient (@eq-c04-bound) tests only one kind of evidence in the extrapolation step, "relations to other variables". The reliability coefficient tests only generalization. The scoring step depends on tests of the grader, and the decision step on observing the consequences. Whoever takes one number as "the validity of this benchmark" looks at only one link of the chain.
:::

## Design exercises {#sec-validity-exercises .unnumbered}

::: {.exercise #exr-c04-1 title="Write a validity argument for your project"}
Take the project you chose and write down one specific conclusion that an evaluation has to support. It may be "the new version can replace the version in production" or "model A with our harness is better than model B". Then write on paper, in this order:

1. Write the construct in one sentence: what capability is measured, under what conditions, what it does not include, and which decision the score is used for.
2. For each of the four steps, scoring, generalization, extrapolation, and decision, write at least two assumptions this conclusion relies on.
3. For each assumption, state what evidence you have now and what evidence is still missing, and mark by @tbl-c04-map which kind it belongs to.
4. Choose the most questionable assumption and write a counterexample: a specific situation in which the score is high and the conclusion does not hold. Then write the smallest check that can test it, with the number of tasks, the number of trials, and the people's time it needs.
5. State the object of measurement: one system, several fixed systems, or several models; it determines which fluctuations count as noise in the generalization step.

Scale and estimate: a paper design, 0 tasks, 0 trials, 0 tokens, about 2 to 3 hours. What the check in step 4 costs depends on what it is:

- To check the scoring step by reading transcripts, you can use the trials you already have from the exercises of [@sec-first-run]. Reading 10 successful transcripts takes about 1 hour and costs no extra tokens.
- To check task validity, ask a person with the target capability to do a sample of 10 tasks. This takes about 3 to 7 hours of expert time.

Save this argument with its date in the repository of the project. The exercise of [@sec-decisions] that writes the evaluation design document will use it.
:::

::: {.exercise #exr-c04-2 title="How the object of measurement changes reliability"}
Run the variance components script on the companion simulated data:

```
python3 code/stats/variance.py data/coding --lang en
```

The script needs numpy; see `code/README.md` for how to install it. With uv installed, you can also run `uv run --with numpy python code/stats/variance.py data/coding --lang en`. For the other projects, replace `data/coding` with their own directory. The design "model" exists only in the data of the coding and travel projects, and `truth.json` of the long-running business and open-ended research projects has no variance components. Where one is missing, skip the corresponding question.

The script uses two names from generalizability theory. It calls the reliability coefficient the generalizability coefficient, written Eρ². It calls the table that predicts reliability for different numbers of tasks and trials the decision study. Each cell of the table is "Eρ²/Φ". Φ is the index of dependability, which also counts how hard the tasks are as error and corresponds to the absolute error of the advanced section. In this exercise, read only the number before the slash.

Read two numbers from the output, both from the group that counts only the agent's own failures (for a project without this group, read the only group there is). One is the generalizability coefficient under "Design system". The other is the one under "Design model", which ranks models and treats the harness as a condition that varies. Then:

1. Estimate how many tasks it takes for the reliability coefficient to reach 0.9 when fixed systems are ranked with 1 trial per task. Start from the decision study table of "Design system", from the cell with 1 trial and the same number of tasks as the data (60 for the coding project). Do not start from the value for several trials that you read above. To raise the reliability coefficient from $\rho$ to $\rho^*$, the number of tasks has to be multiplied by $\rho^*(1-\rho)/[\rho(1-\rho^*)]$, obtained by solving @eq-c04-sb. Compare the result with the rows of the table that have more tasks.
2. Find two changes in the decision study table for ranking models. How much does the reliability coefficient rise as the number of tasks goes from 30 to 240? How much does it rise as the number of harnesses goes from 2 to 8? Explain the difference in one or two sentences.
3. Open the `variance` field of `data/coding/truth.json` and compare the true variance components used in the generation with the estimates of the script. See which one is estimated least accurately, and explain why.

Scale and estimate: uses the companion data, runs no agent, and costs no tokens, about 1 hour. To do the same on your own project, you need several trials of several systems under test on the same set of tasks. With 3 systems, 30 tasks, and 3 trials per task, that is 270 trials, about 27 million to 270 million tokens on the coding project. At 3 to 30 minutes per trial, they take about 14 to 140 hours in sequence, which running in parallel can shorten.
:::

## Further reading {#sec-validity-reading .unnumbered}

- @aera2014standards: the standard definitions of validity, reliability, and the five kinds of validity evidence, now open access; Chapter 1 covers validity, Chapter 2 reliability and errors of measurement.
- @kane2013validating: a systematic account of argument-based validation, explaining why what is validated is the interpretation and use and not the test itself.
- @zhu2025establishing: the full text of the Agentic Benchmark Checklist. The items of its three parts, task validity, outcome validity, and reporting, can be used directly to examine your own benchmark.
- @bean2025measuring: a systematic review of 445 language model benchmarks and their construct validity, with eight actionable recommendations.
- @hardy2026agent: analyzes the reliability of agent leaderboards with generalizability theory, and explains why reliability depends on the object of measurement and when adding tasks does not help.
- @truong2026ai: an online textbook that applies validity, reliability, generalizability theory, and item response theory to AI evaluation; suited to reading on from the advanced section of this chapter.
