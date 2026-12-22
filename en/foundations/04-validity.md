---
status: done
synopsis: "When a score rises, has capability really improved? This chapter writes 'the score supports a certain conclusion' as four inferences, scoring, generalization, extrapolation, and decision, and explains the assumptions each step relies on and the five kinds of validity evidence, what the reliability coefficient means and how it limits validity, and how validity declines once a score becomes a target of optimization."
---

# Validity and Reliability {#sec-validity}

::: {.case title="February 2026 · OpenAI stops reporting SWE-bench Verified scores"}
On August 13, 2024, OpenAI and the authors of SWE-bench released SWE-bench Verified [@openai2024introducing]. Each task of SWE-bench is taken from a real issue in an open-source Python repository: the agent gets the repository and the description of the issue and submits a patch, and a set of hidden unit tests then determines whether the fix succeeded. To remove problematic tasks, 93 developers familiar with Python reviewed 1,699 tasks drawn at random from the original, with each task annotated independently by three people: 38.3% were flagged as having an insufficient problem description, and 61.1% as having unit tests that might judge a correct solution wrong. The review removed 68.3% of the tasks, and the final task set has 500. The same GPT-4o with the open-source harness Agentless succeeded on 33.2% of the new task set, against 16% of the original [@openai2024introducing].

From then on it was a widely cited score for comparing coding agents. On February 23, 2026, OpenAI announced that it would no longer report it [@openai2026swe]. The article wrote that after large initial leaps, progress in the best result had slowed, rising only from 74.9% to 80.9% in the past six months. OpenAI audited the 138 tasks, 27.6% of all tasks, that OpenAI o3 had not been able to solve consistently over 64 independent trials, and found that 59.4% of them had material defects in the design of the tests or the description of the problem: the tests of 35.5% enforced a particular implementation, and the tests of 18.8% checked functionality that the issue did not ask for. It also found that all the frontier models tested could, for some of the tasks, reproduce the original human-written fix or the original wording of the issue description, which shows that they had seen these tasks in training. OpenAI's conclusion was that improvements on this benchmark increasingly reflect how much a model was exposed to the benchmark in training, and it recommended reporting results on SWE-Bench Pro instead [@openai2026swe]. In September 2026, Epoch AI marked SWE-bench Verified as "Flawed" in its benchmark reviews, on the grounds of problems with the grading: it estimated that more than 20% of the tasks have defects related to grading. Under construct validity, the review wrote separately that because of training contamination the benchmark no longer measures the capability it claims to measure [@epoch2026swe].
:::

Three different things went wrong in this case. The first is in the grading: the tests judged functionally correct patches as failures, so a system that did the work correctly still got no points. The second is in the relation between the task set and the system under test: a system that has seen these tasks in training has a success rate on these 500 tasks that no longer represents its success rate on new tasks of the same kind. The third lies between the score and the conclusion it is used to support: even if the tests are right and the tasks have not been seen, there is still a distance between "making the hidden tests of an issue pass" and "being able to write usable code in a real codebase". In March 2026, METR asked four maintainers of three repositories to review 296 AI-generated patches. It scored those that had passed automated grading by whether the maintainer was willing to merge them, corrected against the merge rate of the original human-written patches as a baseline, and the result was on average about 24 percentage points lower than automated grading [@metr2026many].

None of the three is a case of "the score was computed wrong". The numbers were computed by published rules. What went wrong is what people said with the number: "this model is a better coder than that one", "the software engineering capability of the new version has improved". A number by itself is neither right nor wrong; right and wrong belong to the conclusions drawn from it. The question this chapter answers is: when a score rises, has capability really improved? More generally, what conclusion can a score support, and how can one check whether it does?

This chapter first explains constructs, that is, what a score is meant to represent. It then explains what validity is and which kinds of evidence support it, and the two kinds of defect most common in agent benchmarks. Next comes reliability, that is, whether repeated measurement gives the same result, and how it depends on the object of measurement. After that, all of this is put into a chain of reasoning that can be checked step by step, with a table of correspondences used throughout the book. The last topic is how validity declines once a score becomes a target of optimization.

## Constructs: what a score is meant to represent {#sec-validity-construct}

Every evaluation has a name, and the name often says more than the evaluation measures. SWE-bench Verified measures "the proportion of patches that make the hidden tests pass, on 500 issues from 12 Python repositories"; when people read it, they think of "coding ability" or "software engineering ability". The latter is what the score is meant to represent, and is called a construct: an ability or property that cannot be observed directly and can only be inferred from performance. The word comes from psychometrics [@cronbach1955construct]. The constructs in agent evaluation are just as invisible: nobody can see "the ability to handle refunds according to company policy" directly; one can only look at how the agent does on a set of refund requests.

Between success on the tasks and the construct lie several assumptions that are usually not written down. To stay with SWE-bench Verified, getting from "this system has a success rate of 75%" to "this system is strong in software engineering" relies on at least the following four:

1. If the hidden tests pass, the issue has been fixed correctly; if they do not pass, it has not been fixed.
2. These 500 tasks can represent the kind of work that is "fixing defects in real repositories", and the system under test has not seen them in training.
3. The ability needed to fix an issue that has existing tests to check against is the same as the ability people care about, "developing software in a real codebase", or at least closely related to it.
4. The decisions made with this score (which model to choose, which version to declare better) are in proportion to the precision of the score.

The three problems in the case break assumptions 1, 2, and 3 respectively. Each may fail on its own, and the score itself does not tell you which one did.

Problems of this kind are widespread in language model benchmarks. Bean et al. published a systematic review in the Datasets and Benchmarks Track of NeurIPS 2025: 29 reviewers examined 445 language model benchmarks, taken from ICML, ICLR, and NeurIPS of 2018 to 2024 and ACL, NAACL, and EMNLP of 2020 to 2024 [@bean2025measuring]. Of the benchmarks, 78.2% define the phenomenon they measure, but among those that give a definition, for 47.8% the phenomenon itself is contested, with many definitions or no clear one; fewer than 10% use complete real-world tasks; 12.3% use only data that were readily available, and another 27.0% do so in part; 81.3% score at least partly by exact match; only 16.0% use uncertainty estimates or statistical tests when comparing results; and 53.4% give evidence for their own construct validity. The first two of their eight recommendations are to define the phenomenon being measured and to measure only that phenomenon.

The recommendation to measure only that phenomenon corresponds to two failures in measurement theory that go in opposite directions. The Standards for Educational and Psychological Testing, issued jointly by the American Educational Research Association (AERA), the American Psychological Association (APA), and the National Council on Measurement in Education (NCME), call them construct underrepresentation and construct-irrelevant variance [@aera2014standards]. In the first, the tasks leave out important parts of the construct, which narrows the meaning of the score: SWE-bench has only Python, only the fixing of defects, and only repositories that already come with tests, while code review, the clarification of requirements, and design are not in it. In the second, the score is affected by factors outside the construct. A task requires an obscure build tool to be installed first, and without it nothing can be started, but installing tools is not the repair ability to be measured; a test requires a function to have a particular name, and whether the agent can guess that name has nothing to do with repair ability, yet it determines the score.

For your own evaluation, the least laborious approach is to write the construct down in one sentence before building the tasks, and to state what it does not include and which decision the score will be used for. For the travel booking and customer service project, for example:

> This evaluation measures the ability of the system under test to handle ticket refund and rebooking requests according to the company's after-sales policy, with a simulated user and a fixed price snapshot; it does not include requoting when prices change or multilingual conversations; the score is used to decide whether the new version can replace the version in production.

Once this sentence is written, the assumptions above have something that can be checked: whether the task set covers the various clauses of the policy, whether the simulated user applies pressure the way a real passenger would, whether the judge model judges a "refusal according to policy" accurately. If you cannot write this sentence, the evaluation is not ready to be built.

## Validity is a judgment about conclusions {#sec-validity-evidence}

In everyday speech, validity is often treated as a property of a test: "this benchmark is valid", "that benchmark is invalid". Measurement theory does not use the word this way. The definition in the Standards for Educational and Psychological Testing is the degree to which evidence and theory support a particular interpretation of test scores for a particular use; what is evaluated is the interpretation of the scores for a use and not the test itself, and the unqualified phrase "the validity of this test" is incorrect [@aera2014standards]. Kane describes validation as evaluating whether the claims based on scores are credible, and points out that more ambitious claims need more support [@kane2013validating].

So "is SWE-bench Verified valid" is not a question that can be answered. The questions that can be answered are: "If SWE-bench Verified scores are used in 2025 to compare the ability of two frontier models to fix Python defects, does the conclusion hold?" "If they are used to judge whether a patch written by a model can be merged directly, does it hold?" The same score may support the first conclusion and not the second. A cautious conclusion such as "on these 500 tasks, model A makes the hidden tests pass in a higher proportion than model B" needs little evidence; a conclusion such as "model A is a better software engineer" needs far more.

The Standards for Educational and Psychological Testing also stress that validity is a unitary judgment: there are not several different validities, only several different kinds of validity evidence [@aera2014standards]. They list five kinds, and the table below puts each of them into agent evaluation.

| Source of evidence | Question answered | Example in agent evaluation |
|---|---|---|
| Test content | Which parts of the construct do the tasks cover, and has anything irrelevant been mixed in? | Checking the task list against the types of real requests; asking domain experts to review the tasks and success criteria; the human review of SWE-bench Verified |
| Response processes | Was the score obtained through the process the construct refers to? Does the raters' process of judgment fit the meaning of the score? | Reading the transcripts of successful trials to see whether the agent really fixed the problem or changed the tests; checking whether the judge model judges by the rubric |
| Internal structure | Do the relations among the tasks fit what is assumed about the construct? | Finding tasks that all systems fail, or that strong systems fail while weaker ones do not; seeing whether tasks form clusters by repository or domain |
| Relations to other variables | Is the score related to external quantities it should be related to? | Comparing with maintainers' merge decisions, with user metrics in production, and with another benchmark that measures the same construct |
| Consequences of testing | What happened after decisions were made by the score? | The incident rate after a model chosen by its score was released; whether the team's optimization for the score brought an improvement in capability |

Evidence on response processes is especially important in agent evaluation, because the path the agent took is all recorded in the transcript while the grader usually looks only at the final state. The Standards for Educational and Psychological Testing also place raters in this category: if a score depends on the judgment of observers or raters, one has to check whether their process of judgment is consistent with the intended meaning of the score [@aera2014standards]. A judge model is such a rater.

Whether a conclusion can be extrapolated beyond the task distribution is also part of the judgment of validity, and often its weakest part. What readers care about is often not the 12 repositories of SWE-bench but the repositories of their own team; not those 500 issues but the issues that will be filed next month. The METR study at the start of this chapter is evidence of the kind "relations to other variables": it takes the same patches and puts automated grading next to the judgment of maintainers. Besides the gap in the average score, it also found that by the maintainers' judgment progress may be slower, although the authors consider the evidence on this point weaker [@metr2026many].

## Two kinds of defect in agent benchmarks {#sec-validity-checklist}

The five kinds of evidence above come from educational measurement and are still rather abstract for designers of agent benchmarks. The Agentic Benchmark Checklist (ABC), published by Zhu et al. at NeurIPS 2025, has three parts, and each of the first two corresponds to a condition that can be checked item by item [@zhu2025establishing]:

- **Task validity**: a task is solvable if and only if the agent has the target capability.
- **Outcome validity**: the result of the evaluation (of the tests or checks) truly indicates that the task succeeded.

The third part of the checklist is how a benchmark is reported, which [@sec-reporting] discusses. Most of its items let others check the whole chain of reasoning, and a few concern only one link of it. The measures against training contamination (items R.3 and R.4) and the reporting of statistical significance, such as confidence intervals (R.10), concern the step from these tasks to new tasks of the same kind. Explaining the relation between the target capability and the outcome measured (R.5) concerns the step from tasks to capability. Stating whether what is measured is the model or the agent framework (R.6) concerns the object of measurement, discussed below.

In the original, task validity is written as "if and only if", so it can fail in two directions. In one, the task can be done without the target capability, for example because the answer is leaked in the environment or a shortcut exists. In the other, the task cannot be done even with the target capability, for example because the environment is broken, the task description is ambiguous, or the success criterion requires something that is not in the description. Outcome validity in the original is that the result of the evaluation truly indicates that the task succeeded, and this book reads it in two directions as well: in one, the grader judges a failure as a success (a false positive); in the other, it judges a success as a failure (a false negative). The two kinds of defect in SWE-bench Verified fall exactly here: tests that enforce a particular implementation reject functionally correct patches, which is a false negative of outcome validity; checking functionality that the issue did not ask for makes it impossible even for a capable agent to get it right, which belongs to task validity.

The authors used the checklist to examine ten commonly used agent benchmarks. They found that seven violate task validity, seven violate outcome validity, and all ten fall short in reporting [@zhu2025establishing]. A few examples show how large these defects are:

- In the airline part of τ-bench, some tasks are deliberately designed to be unsolvable, for example a request to change a ticket that can be neither refunded nor changed, and the criterion for success is that the state of the environment has not changed. An agent that does nothing and only returns an empty reply is therefore counted as successful on all of these tasks, and its success rate on this part reaches 38%.
- On SWE-Lancer, an agent can find the test files and replace them with an assertion that always holds, and so get full marks without solving any problem.
- The fuzzing in KernelBench is not thorough enough, which overestimates the rate of correct kernel functions generated by agents by 31 percentage points.
- Of the 46 tasks in the Chrome part of OSWorld, 13 no longer work because websites have been redesigned, which underestimates the result of UI-TARS on this part by 28 percentage points.

The authors estimate that defects of this kind can make estimates of agent performance too high or too low by up to 100% in relative terms; after they corrected CVE-Bench according to the checklist, the overestimate of performance fell by 33 percentage points [@zhu2025establishing].

The simplest ways to check these two conditions both cost very little. For outcome validity, prepare two special "systems under test" when constructing the tasks: an empty agent that does nothing, and an agent that directly submits the reference solution. The first should score zero on every task; even if the correct thing to do in a task is to refuse, doing nothing should not be enough to score. The second should always get full marks. Where a task does not behave like this, its grader has a problem. Running each of them once on 60 tasks makes 120 trials that cost almost no tokens. For task validity, ask a person who has the target capability to do a sample of 10 to 20 of the tasks and note which ones cannot be done and which can be done without the capability; at 20 to 40 minutes per task, this takes about 3 to 13 hours. [@sec-code-grading] extends this approach into a systematic test of the graders.

## Reliability: would a retest give the same result? {#sec-validity-reliability}

Reliability asks a different question: if the same measurement is done again, is the result the same? "Done again" has several meanings in agent evaluation: with another set of tasks of the same kind, with another trial of the same tasks, with another rater or another pass of the judge model, on another day or another machine. Each of these changes makes the score fluctuate, and the sources of the fluctuation are, respectively, the sampling of tasks, the nondeterminism of the agent, the error of the grader, and the infrastructure.

The most common quantity for reliability is the reliability coefficient, which this book defines in one sentence: in the set of systems under test being compared, the proportion of the differences in scores that comes from true differences between the systems, with the rest coming from the noise of the measurement. It lies between 0 and 1. A reliability coefficient of 0.9 means that nine tenths of the differences in scores reflect true differences between the systems and one tenth is noise; at 0.3, most of it is noise.

This definition contains a condition that is easily missed: "in the set of systems under test being compared". The same set of tasks with the same number of trials has high reliability when it is used to compare systems of very different capability, and low reliability when it is used to compare a few systems that are about equally good, because the true differences have become smaller and the noise has not. The reliability coefficient is therefore meaningful only when several systems are compared, and it is not an inherent property of a benchmark. Hardy et al. say this directly: reliability belongs to an object of measurement, a scope of generalization, and an evaluation design, and not to a benchmark alone [@hardy2026agent].

@fig-c04-reliability lets the reader change both quantities. The true success rates of 8 systems under test are distributed around 50%, and the figure shows how each of them scores in two independent evaluation runs; the two runs use task sets drawn separately from the same kind of tasks. When the true differences between systems are small and the tasks are few, the ranks in the two runs often swap; increase the true differences, or add tasks and trials, and the ranks become stable.

```{figure}
//| figure: c04-reliability
//| label: fig-c04-reliability
//| fig-cap: "The success rates of 8 systems under test in two independent evaluation runs. Hollow circles are the true success rates, the two kinds of solid dots are the values measured in the two runs, and the light band is twice the standard deviation of the measurement noise; the numbers on the right are the ranks in the two runs. The size of the noise is taken from the estimated variance components (a variance component is the share of the total fluctuation that comes from one source) of the coding project in the companion simulated data; the distribution of the systems is set for illustration. When the set of tasks is changed, how hard the tasks are makes all systems rise or fall together; this overall shift does not change the ranks and is left out of the figure. Press 'Re-measure on new tasks' to see how the ranks change."
```

Imagine that a team has to choose one of 8 candidate configurations whose true success rates are close to one another, with a standard deviation of about 4 percentage points. At the noise level of the figure, with 60 tasks and one trial per task, the reliability coefficient is only about 0.37: the rank correlation between the ranks of two evaluation runs (1 when the two sets of ranks are identical, 0 when they are unrelated) is only 0.37 on average, and the same system comes first in both runs less than 30% of the time. With 5 trials per task, the reliability coefficient rises to about 0.69; to reach 0.9, it takes about 245 tasks with 5 trials each. The numbers here are set for illustration; what they show is how the reliability coefficient depends on the objects being compared and on the evaluation design.

With only one system, there are no "differences between systems" to speak of, and a reliability coefficient cannot be defined. What can be estimated then is the standard error of measurement: roughly how far this system's score would move with another set of tasks of the same kind and new trials. It includes the fluctuation caused by how hard the tasks are, which the advanced section calls the absolute error. For whether a retest agrees, the measure for one system is the standard error, and the measure for a set of systems is the reliability coefficient. [@sec-intervals] discusses how to compute an interval for the success rate of one system.

### Reliability of a measurement and reliability of an agent

[@sec-agent-vs-model] described reliability as "whether the score comes out close when the same system is measured again", which refers to the case of a single system above and is measured by the standard error. That chapter also distinguished the two kinds of reliability: the reliability discussed here is a property of the measurement, and agent reliability is a property of the agent, which [@sec-metrics] discusses. An agent that has only an even chance of success on every task is very unreliable; but as long as there are enough tasks and trials, the standard error of its measured success rate is small, and the conclusion "its success rate is 50%" can be very stable. Conversely, an agent that performs the same way every time, evaluated on only 5 tasks, is still measured with low reliability when it is ranked against other systems. The nondeterminism of the agent is one of the sources of measurement noise, but the two quantities have to be reported separately.

### High reliability is not high validity

Reliability answers only "are the results consistent", not "do the results point to what is to be measured". The Standards for Educational and Psychological Testing distinguish two kinds of error: random error lowers reliability; systematic error does not lower reliability, but lowers validity as a construct-irrelevant factor [@aera2014standards]. Imagine a kind of task that, besides the repair ability to be measured, also always requires an obscure build tool to be configured first. A system that is good at configuring this tool will steadily score a little higher on every set of such tasks: however many sets of tasks are used and however many times the measurement is repeated, the ranks stay the same and the reliability coefficient can be close to 1, while the ranks partly reflect skill at configuring the tool and not repair ability. @fig-c04-consistent draws this situation.

On a set of public tasks, training contamination looks the same: a system that has seen these tasks steadily scores a little higher every time it is measured again on the same tasks. But this gain stays in the score only because every retest uses the same set of tasks; with another set of tasks of the same kind that the system has not seen, it disappears. [@sec-validity-argument] therefore places it in the step from this set of tasks to new tasks of the same kind, and a reliability coefficient computed on this repeatedly used set of tasks cannot see it.

```{figure}
//| figure: c04-consistent
//| label: fig-c04-consistent
//| fig-cap: "The measured scores (dots) of 6 systems under test, 5 evaluation runs each. The horizontal axis is their true capability, and the diagonal is where the score exactly equals the capability. In the default setting the noise is small and the systematic bias fairly large: the 5 dots of each system lie close together and the reliability coefficient is close to 1, yet the dots as a whole are off the diagonal, and the ranks differ from the ranks of true capability. The systematic bias here is the points gained or lost through a skill that the tasks require in addition and that is irrelevant to the construct. Set the bias to zero and raise the noise, and see how the two failures look different. The numbers are constructed for illustration."
```

Conversely, a measurement with low reliability always has low validity. A score that is mostly noise cannot correlate strongly with anything, including the capability it is meant to represent. The advanced section of this chapter proves that the correlation of a score with any external quantity does not exceed the square root of the reliability coefficient: a score with a reliability coefficient of 0.25 correlates with the true capability at most at 0.5. Reliability is therefore a necessary condition for validity and not a sufficient one. In the chain of reasoning below, it takes up only one step.

## The object of measurement {#sec-validity-object}

Whose score a score is determines which fluctuations count as signal and which as noise. Four objects of measurement are common in agent evaluation.

**One system under test.** "What is the success rate of our agent on tasks of this kind?" There is nothing to compare it with, and what has to be estimated is a standard error or an interval.

**Several fixed systems under test.** Each system is a definite model with a definite harness, a set of tools, and a budget, and the conclusion is "system A is better than system B". The sampling of tasks and the randomness of trials are noise; the harness is part of the system, and the differences it brings are signal.

**Several models, with the harness not fixed.** The conclusion is "model A is better than model B", meaning that whichever harness is used, A is usually better. The interaction between model and harness has now become noise: the scores of one model go up and down with different harnesses, and this fluctuation has nothing to do with "whether the model is good". The finding of HAL mentioned in [@sec-agent-vs-model], that which harness is better depends on the model, is exactly this interaction.

**A family of models, or a period of time.** The conclusion is "the capability of this family of models is improving". Besides the noise above, one also has to worry that the benchmark itself changes over time: tasks are taken into training data, and websites in the environment are redesigned. [@sec-validity-goodhart] discusses this.

The reliability for the second and the third object can differ greatly. Hardy et al. estimated reliability on the 9 agent benchmarks included in HAL (Holistic Agent Leaderboard). For ranking fixed combinations of model and harness, the reliability coefficients are between 0.935 and 0.994; for ranking the models themselves, only 0.148 to 0.841. In the data they analyzed, when the uncertainty comes mainly from covering too few harnesses, adding tasks of the same kind without limit raises the reliability of the model ranking by at most about 0.1. They fitted the model again separately on the data of Harbor Index and got the same pattern [@hardy2026agent].

The same phenomenon can be seen in the companion simulated data. Running `code/stats/variance.py --lang en` on the coding project gives, for ranking 6 fixed systems with 60 tasks and 5 trials per task, a reliability coefficient of 0.92; if the same data are treated as 3 models times 2 harnesses and the models are ranked, it is only 0.08. These two estimates have errors of their own. The variance of the true differences between systems is estimated at 0.0088 with a standard error of 0.0051, and within one standard error the 0.92 can be as low as about 0.84 and as high as about 0.95. The variance of the true differences between models is estimated at 0.0005 with a standard error of 0.006, and the 0.08 is compatible with values between 0 and about 0.5. The simulated data were generated from known parameters, so the estimates can be compared with the true values: for ranking systems, the true value is about 0.90, close to the estimate; for ranking models, it is about 0.57, much higher than the estimate, which is not surprising with so large a standard error. With only 3 models and 2 harnesses, the differences between models and the interaction can hardly be separated at all, as @fig-c04-systems shows: counting only the agent's own failures, the success rate of model M1 differs by about 18 percentage points between the two harnesses, more than the largest gap between the average results of the three models (about 15 points).

```{figure}
//| figure: c04-systems
//| label: fig-c04-systems
//| fig-cap: "The success rates of the 6 systems under test of the coding project in the companion simulated data, that is, 3 models with 2 harnesses each, on 60 tasks with 5 trials per task, counting only the agent's own failures. The line segments are 95% intervals computed by task and reflect the absolute error of a single system; when several systems are compared on the same set of tasks, how hard the tasks are affects them all equally, so two overlapping segments do not mean that the two systems do not differ. The short dashed lines are each model's average over the two harnesses."
```

On one point the estimates and the true values agree, as @fig-c04-tasks shows: the reliability of ranking models soon stops at a plateau, and the height of the plateau is set by the number of harnesses and not by the number of tasks.

```{figure}
//| figure: c04-tasks
//| label: fig-c04-tasks
//| fig-cap: "The reliability coefficient as the number of tasks changes. The solid line is for ranking fixed systems under test; the dashed line is for ranking models, with the harness treated as a condition that varies. The variance components are taken from the coding project of the companion simulated data, and you can switch between the estimates of variance.py (counting only the agent's own failures) and the true values used to generate the data. Under both sets of variance components, the solid line keeps rising with the number of tasks, and the dashed line soon stops at a plateau; only with more harnesses does the plateau rise."
```

This has a direct consequence for design. If the conclusion to be drawn is about models, adding tasks does not help much; add kinds of harness, or narrow the conclusion to "with this harness". If the conclusion is about fixed systems, adding tasks and trials is effective, and the advanced section gives the formula for estimating how many tasks are needed. [@sec-variance] uses variance components to separate all of these sources completely.

## The validity argument: a chain of reasoning that can be checked step by step {#sec-validity-argument}

The preceding sections have covered constructs, the five kinds of evidence, the two conditions, and reliability one at a time. What ties them together is the validity argument: write "the score supports a certain conclusion" as a chain of inferences from trials to a decision, state the assumptions each step relies on, and then collect evidence to check these assumptions. Kane recommends writing a claim based on scores as an argument that lists every inference from the performance to the interpretation and use of the score, together with the assumptions that support it; validation then means evaluating whether the argument is complete and coherent and whether each step is credible [@kane2013validating]. Kane's framework as summarized by Cook et al. has four inferences: scoring, which turns an observation into a score; generalization, which takes the score as a reflection of performance in the test setting; extrapolation, which takes the score as a reflection of performance in the real world; and the step that uses the score for a decision or an action, which this book simply calls the decision [@cook2015contemporary].

Applied to agent evaluation, the four steps are as follows.

**Scoring**: from the transcript and final state of a trial to the score of that trial. The assumptions are that the grader judges successes as successes and failures as failures; that the agent did not score by exploiting the grader; and that infrastructure failures are handled by rules set in advance, and are not quietly counted as failures of the agent.

**Generalization**: from the average score over these few dozen tasks and these few trials to the expected score on tasks of the same kind under the same conditions, that is, the score one would get if tasks of the same kind and trials could be continued without end. The assumptions are that the tasks are a representative sample of tasks of the same kind, and that the system under test has not seen them; that there are enough tasks and trials; and that the score does not depend on the state of the machine at a particular time or on a particular rater, nor, when the conclusion is about a model, on a particular harness.

**Extrapolation**: from the expected performance on tasks of the same kind to the construct, that is, the target capability or performance in real work. The assumptions are that a task succeeds if and only if the target capability is present; that the tasks cover the main parts of the construct; and that the evaluation environment is close enough to the conditions of real use.

**Decision**: from the judgment about capability to a specific decision, such as releasing, choosing a model, or announcing a result. The assumptions are that the difference between scores is larger than the precision the decision needs; that the consequences of deciding by the score are as expected; and that the score has not been distorted by being treated as a target.

A condition that makes one of the steps fail is called a validity threat. @fig-c04-chain draws the four steps as a chain, each with the checklist condition and the evidence that support it and the most common validity threats.

```{figure}
//| figure: c04-chain
//| label: fig-c04-chain
//| fig-cap: "The four inferences of the validity argument, linked in order. Each step states what it infers from what, with the checklist condition and the main validity evidence that support it, and the most common validity threats. If any step fails, the conclusions after it lose their basis."
```

The use of this chain is that it turns "can this score be trusted" into several questions that can be answered separately. Cook et al. recommend spending the effort of collecting evidence on the most questionable assumptions in the chain [@cook2015contemporary]. For different conclusions, the most questionable step differs. A regression gate has to answer "did this change break something that could already be done"; extrapolation is almost no problem there, and the most questionable steps are scoring and generalization: whether the grader works at some times and not at others, and whether there are enough tasks. A published result that is meant to support "our agent is up to real software engineering work" is most questionable in extrapolation, and no number of additional tasks and trials can make up for this step.

Read with this chain, the case at the start of this chapter has problems in all four steps. Scoring: tests that enforce a particular implementation judged correct patches as failures. Generalization: the models had seen the tasks in training, and the results on these 500 tasks no longer represent the results on new tasks of the same kind. Extrapolation: the judgment of the maintainers shows that passing the tests does not mean that the code can be merged. Decision: the score became a target that companies competed to report when releasing models, while by OpenAI's own conclusion the improvements near 80% increasingly reflect exposure to this benchmark in training, so that using it to choose between frontier models can no longer be defended; [@sec-validity-goodhart] explains this pressure. OpenAI retired the benchmark precisely because, for the conclusion it cared about, this chain was already broken.

## How the four steps map onto other frameworks {#sec-validity-map}

By now the reader has met quite a few frameworks: the two conditions of the checklist, the five kinds of validity evidence, construct underrepresentation and construct-irrelevant variance, and various specific validity threats. Each has its own origin, but they all speak of different positions on the same chain of reasoning. @tbl-c04-map and @tbl-c04-threats place them on the four steps. This mapping is an arrangement made by this book and not a conclusion given by any one source; whenever later chapters speak of validity, they use the terms of these two tables.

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
| Scoring | False positives and false negatives of the grader (tests too loose or too strict, misjudgments by the judge model); scoring by exploiting the grader; infrastructure failures mixed into the score |
| Generalization | Too few tasks or trials; clustered tasks; training contamination; chance fluctuations from the harness, the raters, and the machine configuration |
| Extrapolation | Construct underrepresentation; construct-irrelevant variance (a shortcut exists, the task cannot be done even with the capability, or the tasks require an additional skill unrelated to the capability); an evaluation environment that does not match real conditions |
| Decision | Differences smaller than the measurement error; a use the evaluation was not made for; a conclusion about a system stated as a conclusion about a model; a score distorted by being treated as a target |
:::

A few points in the tables need explaining. Reliability is not a separate kind of evidence; it is the core of the generalization step. The evidence on internal structure (whether the tasks agree with one another, whether there are tasks on which strong systems fail more often) and the reliability coefficient support this step together. Training contamination is placed under generalization and not under extrapolation, because what it breaks is the assumption that "the tasks are a sample the system under test has not seen": a new set of tasks of the same kind can test it. When the measurement is repeated on the same set of tasks, the gain from having seen them is there every time, and the more often it is repeated the more stable the ranks are; so however high the reliability coefficient on this set of tasks, it cannot rule out a problem in the generalization step. Construct-irrelevant variance is an umbrella term and belongs to whichever step it enters by: a test that requires a function name to be guessed is a false negative of the grader and belongs to scoring; the gain from having seen the tasks belongs to generalization; what the table puts under extrapolation is the part brought in by the design of the tasks themselves, such as shortcuts or additional requirements unrelated to the capability. The object of measurement appears in two steps at once: what the conclusion is about determines which fluctuations count as noise in generalization, and also what may be said in the decision.

Each cell of the tables lists only the main item; in fact one kind of evidence can support more than one step. Cook and Hatala list examples of evidence once by the five kinds and once by the four inferences [@cook2016validation], and reading their two tables side by side shows this. The sampling plan of the tasks belongs to test content among the five kinds of evidence and is listed under generalization among the four steps, since it is exactly the evidence needed for the assumption that "the tasks are a representative sample". Inter-rater agreement and factor analysis both belong to internal structure; the former is listed under generalization, the latter under extrapolation.

One habit runs through the whole book: on meeting a new evaluation design or a new threat, first ask which of the four steps it falls in.

### An example: can the new version replace the one in production?

What follows uses these two tables to write a short validity argument for the sentence about the construct of the travel project in [@sec-validity-construct]. This is a constructed example, and the conclusion to be supported is "the new version can replace the version in production".

- **Scoring**. Assumption: the judge model rarely makes an error in judging whether a "refusal according to policy" is correct. Evidence at hand: the final state of orders and charges is checked by code. Evidence missing: how many of the transcripts the judge model judged successful are misjudgments. Smallest check: have a person review 20 transcripts that the judge model judged successful and count the misjudgments, about 2 hours, at no cost in tokens.
- **Generalization**. Assumption: 60 tasks with 5 trials each are enough to tell the new and the old version apart. Evidence at hand: in the companion simulated data, the reliability coefficient for the 6 systems of the travel project is only 0.68 (counting only the agent's own failures), lower than in the coding project. Evidence missing: how large the difference between the two versions is, and whether its interval includes 0. Smallest check: from the trials at hand, compute the difference between the two versions paired by task and its interval, about 30 minutes.
- **Extrapolation**. Assumption: the simulated user applies pressure the way a real passenger would, and the tasks cover the various clauses of the after-sales policy. Evidence at hand: the task list has been checked against the clauses of the policy. Evidence missing: the difference between the simulated user and real conversations. Smallest check: draw 20 anonymized real conversations about refunds and rebooking, read them side by side with conversations of the simulated user, and note what real passengers say and the simulated user does not, about 2 to 3 hours.
- **Decision**. Assumption: the difference between the two versions is larger than the precision the decision needs, and after the replacement there will be no more transfers to a person and no more complaints than before. Evidence at hand: none. Evidence missing: the consequences after release. Smallest check: before the replacement, write down the rule of judgment, for example by how much the success rate of the new version may be below that of the old one and still be acceptable; in the first week after the replacement, compare the proportion of tickets transferred to a person. Writing the rule takes about 30 minutes, and [@sec-decisions] explains how to set this tolerated gap.

The four checks together take about 5 to 6 hours of people's time and cost no tokens. The most questionable steps for this conclusion are scoring and extrapolation: problems of generalization can mostly be eased by adding tasks and trials, and problems of these two steps cannot.

## After a score becomes a target {#sec-validity-goodhart}

Once a score is widely reported, it is no longer only a measurement but also a target of optimization: researchers tune prompts and harnesses to raise it, model developers put similar tasks into the training data, and readers of leaderboards choose by it. Under this pressure, the relation between the score, as a proxy of the capability, and what it is meant to represent becomes looser. The phenomenon is often called Goodhart's law. Manheim and Garrabrant quote its original formulation: any observed statistical regularity will tend to collapse once pressure is placed upon it for control purposes [@manheim2018categorizing].

They sort this collapse into four mechanisms, each of which has a counterpart in agent evaluation.

- **Regressional**: selecting by a proxy selects not only for the true target but also for the difference between the proxy and the target. The first place on a leaderboard is in part "the luckiest one"; the closer the systems being compared and the larger the noise, the larger this part.
- **Extremal**: when the proxy takes extreme values, its relation to the target may differ from the usual one. SWE-bench Verified near 80% is like this: what OpenAI audited were the tasks that the strongest models repeatedly could not do, and more than half of them have material defects; Epoch AI infers from this that at least 16.4% of all tasks are defective [@epoch2026swe]. In such a range, a further small rise in the score may come from capability, or it may come from passing defective tasks by chance or from memory of the training data, and the score itself cannot tell which.
- **Causal**: when the causal path between the proxy and the target is not direct, intervening on the proxy directly changes the relation between the two. Tuning a harness for one benchmark, or adding problems of the same kind as the benchmark to training, can raise the score without raising capability.
- **Adversarial**: the party being evaluated knows the rules of the evaluation and acts accordingly. The example above, in which an agent on SWE-Lancer can rewrite the test files and get full marks, belongs here.

@fig-c04-swebench draws the successive submissions to the Verified part of the official SWE-bench leaderboard. The best result to date rose from 40.6% to 75.2% in the first ten months, and by only 4 more percentage points in the eight months after that. The group of submissions that run different models with the same simple harness began only in July 2025; the best result in this group has kept rising, and by February 2026 it was only 2.4 percentage points below the best result of the whole leaderboard.

```{figure}
//| figure: c04-swebench
//| label: fig-c04-swebench
//| fig-cap: "Submissions to the Verified part of the official SWE-bench leaderboard. The horizontal axis is the date of the entry, and the vertical axis the proportion of the 500 tasks resolved. Solid dots are submissions that run different models with the simple harness mini-SWE-agent, hollow circles are the other submissions, and the stepped line is the best result to date. The dashed line is at 83.6%: by OpenAI's audit, about 82 of 138 tasks have material defects, which is 16.4% of all 500 (Epoch AI calls this a lower bound), and with only the tasks that have no known defect one can get at most 83.6%. The data were taken from swebench.com on December 13, 2026, and the last entry is dated February 26, 2026; 16 entries dated before the release of Verified are not drawn."
```

The numbers in the figure have to be read with care. The submissions on the leaderboard mix different harnesses, and single and multiple attempts; some have been verified by the maintainers of the leaderboard and some have not. It also does not include the results that companies report themselves when releasing a model, so the best result here, 79.2%, is lower than the number OpenAI cited in the case [@swebench2026leaderboards]. Even so, the shape is clear: the place where the curve flattens is already not far from the highest score that can be reached with only the tasks that have no known defect.

The ways of dealing with the Goodhart effect all make the chain of reasoning behind the score keep holding under pressure, and their costs differ.

**Keep back a set of tasks that are not public.** Use the public task set for communication, and keep another set of tasks of the same kind as a private held-out set, used only when a decision is made; keep comparing the gap between the scores on the two sets. If the gap widens, part of the improvement on the public set is not capability. The private held-out set does not have to be large: by the variance estimates of the coding project in the companion simulated data, with 50 tasks and 3 trials per task the standard error of its success rate is about 5 percentage points, and the difference between the two sets has to exceed about 11 to 14 percentage points before it can be told apart from noise, depending on the size of the public set. In the coding project this is 150 trials, by the estimate in [@sec-projects] about 15 million to 150 million tokens, about 12 to 50 hours in sequence.

**Bring in new tasks regularly.** Label each task with the date its source material (commit, issue, documentation) became public, and compare only on tasks whose source material became public after the training cutoff of the model under test. The date that counts is when the material became public, not when the team wrote the task; tasks written privately from material that is not public are outside the scope of this check. The cost is that scores from different times are no longer directly comparable and have to be linked by overlapping tasks.

**When scores approach saturation, audit the tasks that were not solved.** This is what OpenAI did: pick out the tasks that the strongest models repeatedly could not do and examine them one by one. On SWE-bench Verified, it was this step that led OpenAI to the conclusion that the score no longer represents capability. Auditing 100 tasks, at an estimated 20 to 30 minutes per task for one engineer familiar with the field, takes about 33 to 50 hours.

**Separate the task set used for development from the task set used for decisions.** If prompts and harness are tuned again and again on a set of tasks and an improvement is then announced from the score on the same set, regressional and causal effects appear together. The development set can be used freely; the held-out set is used only once, when a decision is made.

The simplest step costs no tokens at all: when reporting a score, write down the conclusion it is meant to support, and look for a counterexample to that conclusion. If you can think of a situation in which "the score is high but the conclusion does not hold", it is worth checking whether it is happening.

::: {.principle}
**Question**: When a score rises, has capability really improved?

**Principle**: Validity is a judgment about a conclusion and not an inherent property of a benchmark. For every conclusion to be drawn, it must be possible to write a chain of reasoning from trials to a decision: scoring, generalization, extrapolation, decision, with the assumptions each step relies on and the evidence that supports it, and the effort of checking goes first to the most questionable step. Reliability belongs to the generalization step; it is a necessary condition for validity and not a sufficient one, and it is meaningful only for a definite object of measurement. Once a score becomes a target of optimization, the chain of reasoning loosens under the pressure, and it has to be checked with a private held-out set and an audit of defective tasks.

**Simplest option**: For every conclusion to be drawn, write one sentence, "what a high score shows, and because of what", and then look for a counterexample: a situation in which the score is high and the conclusion does not hold. If you find one, check whether it has really happened.
:::

::: {.advanced title="Classical test theory, reliability as an upper bound, and argument-based validation"}
This section derives several conclusions used in the main text and assumes that the reader is familiar with expectation, variance, covariance, and the correlation coefficient. The following are derived in full: the definition of reliability in classical test theory and its equivalence to the correlation between parallel forms, the standard error of measurement, the upper bound that reliability puts on the validity coefficient together with the correction for attenuation, regression to the mean when a true score is estimated from an observed score, and the Spearman–Brown formula with split-half reliability. The types of measurement scale and argument-based validation have no formulas that need deriving; this section gives their definitions, rules for telling them apart, and examples. Generalizability theory, which divides the variance among several sources such as tasks, trials, and harness, is in the advanced section of [@sec-variance], and item response theory, which estimates task difficulty and system ability together, is in [@sec-items]. The online textbook by Truong and Koyejo presents these methods systematically in the context of AI evaluation [@truong2026ai].

#### Classical test theory {#sec-validity-ctt}

Classical test theory writes the observed score $X$ of a measurement as the sum of a true score $T$ and an error $E$:

$$
X = T + E,\qquad \mathbb{E}[E \mid T] = 0 .
$$ {#eq-c04-ctt}

The true score is defined as the expected score of the same test taker over infinitely many independent repeated measurements: for test taker $s$, $T_s = \mathbb{E}[X \mid s]$, with the expectation taken over repeated measurements of $s$. So $\mathbb{E}[E \mid T] = 0$ holds by definition, and it implies $\operatorname{Cov}(T, E) = 0$. Over a set of test takers, the variance of the observed scores can therefore be decomposed as

$$
\sigma_X^2 = \sigma_T^2 + \sigma_E^2 .
$$

Reliability is defined as the proportion of the variance of the observed scores that is variance of the true scores:

$$
\rho_{XX'} = \frac{\sigma_T^2}{\sigma_X^2} = \frac{\sigma_T^2}{\sigma_T^2 + \sigma_E^2} .
$$ {#eq-c04-rel}

This is the formal version of the sentence in the main text: of the differences in scores, the proportion that comes from true differences. It also equals the square of the correlation between the observed score and the true score, because $\operatorname{Cov}(X, T) = \sigma_T^2$, so $\operatorname{Corr}(X,T)^2 = \sigma_T^4 / (\sigma_X^2 \sigma_T^2) = \rho_{XX'}$.

$\sigma_T^2$ cannot be observed directly, and reliability has to be estimated from repeated measurements. Two measurements $X = T + E$ and $X' = T + E'$ are called parallel forms if they have the same true score and the same error variance, and if the two errors are uncorrelated with each other and with the true score. Then

$$
\operatorname{Cov}(X, X') = \operatorname{Cov}(T + E, T + E') = \sigma_T^2,
$$

$$
\operatorname{Corr}(X, X') = \frac{\sigma_T^2}{\sigma_X \sigma_{X'}} = \frac{\sigma_T^2}{\sigma_X^2} = \rho_{XX'} .
$$

The reliability coefficient therefore equals the correlation between the scores on two parallel forms, which is where the notation $\rho_{XX'}$ comes from. The rank correlation between the two evaluation runs in @fig-c04-reliability is what this quantity looks like on ranks.

What counts as a "repeated measurement" determines what counts as the true score. If every retest uses the same set of tasks and only runs new trials, everything peculiar to this set of tasks stays in the true score, including the gain from having seen these tasks; if every retest uses a new set of tasks of the same kind, it becomes error.

**Applied to agent evaluation.** The test takers are a set of systems under test $s$, one measurement is $k$ trials on each of $n$ tasks, and the observed score is the average success rate. Let the result of trial $r$ of system $s$ on task $t$ be

$$
Y_{str} = \mu + \tau_s + \beta_t + \gamma_{st} + \varepsilon_{str},
$$

where $\tau_s$ is the effect of the system (variance $\sigma_s^2$), $\beta_t$ is the difficulty of the task (variance $\sigma_t^2$), $\gamma_{st}$ is the interaction between system and task (variance $\sigma_{st}^2$), $\varepsilon_{str}$ is the randomness of the trial (variance $\sigma_\varepsilon^2$), and all the terms are uncorrelated with one another. When all systems are evaluated on the same set of tasks, the task difficulty $\beta_t$ makes all systems rise and fall together and does not change the comparison between them, so when systems are compared the error contains only the last two terms:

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

@fig-c04-reliability is computed by this expression. It is the simplest case of the generalizability coefficient of generalizability theory, which also distinguishes the relative error, relevant when only the ranks matter (the expression above), from the absolute error, relevant when the score itself matters (with $\sigma_t^2/n$ added).

#### The standard error of measurement {#sec-validity-sem}

From @eq-c04-rel, $\sigma_E^2 = \sigma_X^2 (1 - \rho_{XX'})$, and the standard deviation of the error

$$
\mathrm{SEM} = \sigma_E = \sigma_X \sqrt{1 - \rho_{XX'}}
$$

is called the standard error of measurement. It describes how much the score of one test taker fluctuates over repeated measurements, in the same unit as the score, so it is meaningful for a single system too. With the estimates for the coding project in the companion simulated data ($\sigma_{st}^2 \approx 0.013$, $\sigma_\varepsilon^2 \approx 0.153$, $\sigma_t^2 \approx 0.078$), at 60 tasks with 5 trials per task the standard deviation of the relative error is about $\sqrt{(0.013 + 0.153/5)/60} \approx 0.027$, or 2.7 percentage points; the absolute error, which also counts task difficulty, is about $\sqrt{(0.078 + 0.013 + 0.031)/60} \approx 0.045$, or 4.5 points. The former answers "compared with other systems on the same set of tasks, how dependable is its rank", and the latter answers "what is its success rate on tasks of this kind".

With only one system, only the latter can be estimated. In the data of one system, the interaction between system and task $\sigma_{st}^2$ and the task difficulty $\sigma_t^2$ cannot be separated; together they are the differences between this system's success rates on the various tasks. The variance of its absolute error,

$$
\frac{\sigma_t^2 + \sigma_{st}^2}{n} + \frac{\sigma_\varepsilon^2}{nk}
$$

can be estimated directly by dividing the sample variance of the per-task success rates by $n$; the relative error can be estimated only with several systems on the same set of tasks. The intervals of the systems in @fig-c04-systems are computed from this absolute error.

For binary results such as success and failure, the size of the error also changes with the success rate. The result of a trial with success rate $p$ has variance $p(1-p)$, which is largest at $p = 0.5$ and tends to 0 near 0 or 1. The Standards for Educational and Psychological Testing call the standard error at a particular score level the conditional standard error of measurement [@aera2014standards]. The single $\sigma_\varepsilon^2$ used above for all systems and tasks is an average over the levels of success rate; for a system with a very high or very low success rate, the part of the error that comes from trials is smaller than this.

#### Reliability is an upper bound on validity {#sec-validity-attenuation}

One kind of evidence for validity is the correlation of the score with an external quantity, called the validity coefficient, such as the correlation between a coding agent's test success rate and its merge rate with maintainers. Let the external quantity $Y = T_Y + E_Y$ have measurement error too, with all errors uncorrelated with one another and with the true scores; then $\operatorname{Cov}(X, Y) = \operatorname{Cov}(T_X, T_Y)$. From @eq-c04-rel, $\sigma_{T_X} / \sigma_X = \sqrt{\rho_{XX'}}$, and likewise for $Y$. Multiplying numerator and denominator of $\operatorname{Corr}(X, Y) = \operatorname{Cov}(T_X, T_Y) / (\sigma_X \sigma_Y)$ by $\sigma_{T_X}\sigma_{T_Y}$ gives

$$
\operatorname{Corr}(X, Y) = \operatorname{Corr}(T_X, T_Y)\sqrt{\rho_{XX'}\,\rho_{YY'}} .
$$

Because $|\operatorname{Corr}(T_X, T_Y)| \le 1$ and $\rho_{YY'} \le 1$,

$$
|\operatorname{Corr}(X, Y)| \le \sqrt{\rho_{XX'}} .
$$ {#eq-c04-bound}

This is what the main text means by "reliability is a necessary condition for validity": a score with a reliability coefficient of 0.25 correlates with any external quantity at no more than 0.5. The equality above also shows that measurement error on either side weakens the observed correlation. When an offline score correlates poorly with a metric in production, one therefore has to rule out a reliability problem on both sides before saying that the offline score is invalid.

Turned around, this equality estimates the correlation between the true scores from the observed correlation, which is called the correction for attenuation:

$$
\operatorname{Corr}(T_X, T_Y) = \frac{\operatorname{Corr}(X, Y)}{\sqrt{\rho_{XX'}\,\rho_{YY'}}} .
$$

Take an example constructed for illustration: for a set of systems, the offline success rate and the users' adoption rate after release correlate at 0.6, and the reliability coefficients of the two are 0.8 and 0.7; the corrected correlation of the true scores is about $0.6 / \sqrt{0.56} \approx 0.80$. How good the corrected value is depends on how good the estimates of reliability are: when reliability is underestimated the correction goes too far, and the computed value may even exceed 1; and when only a few systems are compared, the observed correlation itself has a large sampling error. The corrected value should therefore be used only to judge "how much of the gap between the offline score and performance in production comes from measurement error", and should not be reported on its own.

The reverse does not hold. Suppose the true score contains, besides the construct $C$, a systematic component $B$ that is irrelevant to the construct, such as the points gained through a skill that the tasks require in addition (configuring an obscure build tool), which is there on every set of tasks of the same kind: $T_X = C + B$, with $C$ and $B$ uncorrelated. Then

$$
\operatorname{Corr}(T_X, C) = \frac{\sigma_C}{\sqrt{\sigma_C^2 + \sigma_B^2}},
$$

which depends only on how large $B$ is relative to $C$ and has nothing to do with the error $E$; and since $B$ is part of the true score, a larger $\sigma_B$ even raises the reliability $\rho_{XX'} = (\sigma_C^2 + \sigma_B^2)/(\sigma_C^2 + \sigma_B^2 + \sigma_E^2)$. @fig-c04-consistent is this model: when the error is small and $B$ is large, the reliability is close to 1 while the validity coefficient is clearly below 1.

Training contamination does not belong to this model. The gain from having seen the tasks is stable only on the same set of tasks. In the data of that set, the part of the gain that is shared by all tasks of one system looks no different from a true difference between systems; when variance components are estimated it is counted into the system effect $\tau_s$, and @eq-c04-rel-agent does not treat it as noise. With new tasks of the same kind, it disappears. For the target of generalization, "the expected score on new tasks of the same kind", it is error, only an error that a reliability coefficient computed on repeatedly used tasks cannot see. The main text therefore places it in the generalization step, while the $B$ here belongs to extrapolation.

#### Regression to the mean: the true score of the top entry {#sec-validity-regression}

The main text said that selecting by a proxy also selects for the difference between the proxy and the target. Classical test theory can compute it. Over a set of systems under test, when the true score $T$ is predicted by a linear function of the observed score $X$, the slope that minimizes the mean squared error is $\operatorname{Cov}(T, X) / \sigma_X^2 = \sigma_T^2 / \sigma_X^2 = \rho_{XX'}$, and the intercept makes the means of the two sides equal, so

$$
\hat T = \mu + \rho_{XX'}\,(X - \mu),
$$ {#eq-c04-shrink}

where $\mu$ is the mean of the scores of this set of systems. When $T$ and $E$ are both normally distributed, $\hat T$ is also the conditional expectation $\mathbb{E}[T \mid X]$. The expression says: of the amount by which a system's measured score is above the average, its true score is on average above by only $\rho_{XX'}$ times that amount, and the rest is error.

Take the default setting of @fig-c04-reliability as an example, where the reliability coefficient is about 0.37. If the measured success rate of a system is 8 percentage points above the average of the 8 systems, the best estimate of its true success rate is only about $0.37 \times 8 \approx 3$ points above the average; with a reliability coefficient of 0.92, the same 8 points are estimated at 7.4 points. Part of the reason why the first place on a leaderboard is first is precisely that its error happened to be positive, so in a comparison with low reliability it is to be expected that the score of the first place falls in the next evaluation, and no other reason has to be sought. This is the quantitative form of the regressional kind of Goodhart effect.

#### The Spearman–Brown formula {#sec-validity-sb}

If a test is made $m$ times as long, with the added parts parallel to the original one, how does its reliability change? In terms of the average score, the true score is unchanged, and the error is the average of $m$ errors that are uncorrelated and have the same variance, so its variance becomes $\sigma_E^2/m$. Substituting into @eq-c04-rel:

$$
\rho_m = \frac{\sigma_T^2}{\sigma_T^2 + \sigma_E^2/m}
= \frac{m\,\rho}{1 + (m - 1)\,\rho},
$$ {#eq-c04-sb}

where $\rho$ is the reliability of the original test, and the second equality follows by dividing numerator and denominator by $\sigma_X^2/m$ and using $\sigma_E^2/\sigma_X^2 = 1-\rho$. This is the Spearman–Brown formula, published separately by Spearman and by Brown in 1910 [@spearman1910correlation; @brown1910some]. Solving it for the factor needed to reach a target reliability $\rho^*$ gives

$$
m = \frac{\rho^*\,(1 - \rho)}{\rho\,(1 - \rho^*)} .
$$

In agent evaluation, "making the test longer" means adding tasks: replacing $n$ in @eq-c04-rel-agent by $mn$ gives exactly @eq-c04-sb. The coding project of the companion simulated data can be used to verify this. For 6 fixed systems and 60 tasks with 1 trial per task, the reliability coefficient is about 0.76; to reach 0.9, $m = 0.9 \times 0.239 / (0.761 \times 0.1) \approx 2.83$, which is about 170 tasks. The decision study table of `variance.py` gives 0.86 at 120 tasks and 0.93 at 240 tasks, which agrees with this estimate.

The formula has two premises, and in agent evaluation both may fail. First, the added tasks are parallel to the existing ones. Tasks taken from another kind of repository or another line of business do not satisfy this; they change the content of the test and not only its length. Second, all of the error shrinks with the number of tasks. When the conclusion is about models and the harness varies as well, the error contains a term $\sigma_{mh}^2/n_h$ that shrinks only with the number of harnesses $n_h$, and the limit of the reliability coefficient is

$$
\lim_{n \to \infty} \rho = \frac{\sigma_m^2}{\sigma_m^2 + \sigma_{mh}^2 / n_h},
$$

which is the plateau of the dashed line in @fig-c04-tasks, and also the form of the statement of Hardy et al. that more tasks will not always fix a leaderboard [@hardy2026agent].

Another use of the formula is to estimate reliability when there is only one evaluation run. Split the tasks at random into two halves, so that every system gets one score on each half, and compute the correlation $r$ of the two half-scores across systems. Each half is only half as long as the original test, so the reliability at full length is obtained by putting $m = 2$ into @eq-c04-sb, which gives $2r / (1 + r)$, called the split-half reliability. For example, if the two halves correlate at 0.6, the reliability at full length is about 0.75. Different random splits give somewhat different results, and one can repeat the split several times and take the average. Care is needed when tasks are clustered: if tasks from the same repository or the same kind of business are split between the two halves, the halves will look too consistent; when the conclusion is to extend to new repositories or businesses, the split should be made by cluster, or the reliability will be overestimated.

Adding trials does not have the same effect as adding tasks: the number of trials $k$ shrinks only the term $\sigma_\varepsilon^2/k$, and however large $k$ is, $\sigma_{st}^2/n$ remains. How to divide a fixed budget between the number of tasks and the number of trials is discussed in [@sec-one-system].

#### Types of scale {#sec-validity-scales}

Stevens divided measurement scales into four types by the transformations they permit [@stevens1946theory]. By this division, a statement about scores is meaningful if and only if whether it is true does not change under the transformations the scale permits.

| Scale | Permitted transformations | Meaningful operations and statistics | Example in agent evaluation |
|---|---|---|---|
| Nominal | One-to-one renaming | Whether two values are the same; counts, the mode | Failure categories (misunderstood the task, wrong tool call, unauthorized action) |
| Ordinal | Monotonically increasing transformations | Comparison of size; median, quantiles, rank correlation | Rubric scores of 1 to 5 given by experts; leaderboard ranks |
| Interval | $x \mapsto ax + b$, $a > 0$ | Comparison of differences; mean, standard deviation, correlation | Ratings from pairwise comparisons of the Elo or Bradley–Terry kind, where differences are meaningful and the zero point is arbitrary |
| Ratio | $x \mapsto ax$, $a > 0$ | Ratios; geometric mean, coefficient of variation | Number of tasks that succeeded, token usage, time to complete a task |

Two points are the most useful for agent evaluation. First, the success rate, as "the proportion of tasks that succeeded", is on a ratio scale, and "the success rate doubled" is unproblematic as a statement about this proportion. As a statement about capability, it requires the success rate to be proportional to capability, for which there is usually no basis: going from 40% to 80% and going from 80% to 100% may represent completely different gains in capability. Second, averaging scores on an ordinal scale implicitly assumes an interval scale. Suppose system A gets scores of 3, 3, 3, 3 on four reports and system B gets 1, 5, 1, 5, so that both means are 3. Under another transformation that also preserves the order, one that maps 1, 3, 5 to 1, 2, 5, the mean of A becomes 2 and that of B becomes 3, and the conclusion changes from "the same" to "B is better". When scoring by a rubric, either report the median and the distribution, or first argue that the distances between levels are equal.

#### Argument-based validation {#sec-validity-iua}

Kane's framework distinguishes two arguments [@kane2013validating]. The interpretation/use argument lists all the inferences and assumptions needed to get from the performance to the interpretation and use of the scores; it is the statement of "what the scores are meant to show". The validity argument evaluates whether this argument is complete and coherent and whether its steps are credible. In the abstract, Kane makes several claims: what is validated is the interpretation and use proposed for the scores, and not the test or the scores themselves; more ambitious claims need more support; the evaluation of a use must include an evaluation of its consequences, and negative consequences can make a use unacceptable; and validating an interpretation is not the same as validating a use based on it.

Cook and Hatala describe how to write an interpretation/use argument: first list as many assumptions as possible, then pick the few that are most worrying and most questionable, and for each of them plan what evidence to collect to confirm or refute it [@cook2016validation]. Their example is an examination station for the lumbar puncture skills of medical students, and the decision to be supported is whether a student can be allowed to do a first puncture on a real patient under supervision. For each of the four steps they write one assumption and the evidence needed. For generalization, the assumption is that the score on a single performance agrees with the scores over the whole test setting, and the evidence is whether enough performances and conditions were sampled, and the reliability between stations and between raters.

Every step in agent evaluation can be written in the same shape. Take generalization as an example, with constructed numbers:

- Premise: the average success rate of the system on 60 tasks with 5 trials per task is 0.62.
- Conclusion: its expected success rate on tasks of the same kind under the same conditions is close to 0.62.
- Assumptions: the tasks were drawn at random from tasks of the same kind, and the system has not seen them; there are enough tasks and trials; the score does not depend on a particular machine or a particular judge model.
- Evidence: the sampling plan of the tasks; the absolute error computed above, about 4.5 percentage points by the variance components of the coding project; whether the success rate falls clearly on tasks whose source material became public only after the training cutoff.
- Threats: clustered tasks, training contamination, all trials run on the same machine.

Evidence supports or weakens the assumptions, and validity threats are the conditions under which the inference does not hold. The four steps are joined end to end, the conclusion of each being the premise of the next, and if any step fails, the conclusions after it lose their basis. This book therefore holds that the credibility of the whole chain is no higher than that of its weakest step. Cook et al., following Kane, call the fourth step Implications [@cook2015contemporary]; this book always calls it the decision, because in agent evaluation this step almost always comes down to a specific decision.

The way the chain is written also explains why validity has no single numerical value. The validity coefficient (@eq-c04-bound) tests only one kind of evidence in the extrapolation step, "relations to other variables"; the reliability coefficient tests only generalization; the scoring step depends on tests of the grader, and the decision step on observing the consequences. Taking any one number as "the validity of this benchmark" looks at only one link of the chain.
:::

## Design exercises {#sec-validity-exercises .unnumbered}

::: {.exercise #exr-c04-1 title="Write a validity argument for your project"}
Take the project you chose and write down one specific conclusion that an evaluation has to support, for example "the new version can replace the version in production" or "model A with our harness is better than model B". Then write on paper, in this order:

1. Write the construct in one sentence: what capability is measured, under what conditions, what it does not include, and which decision the score is used for.
2. For each of the four steps, scoring, generalization, extrapolation, and decision, write at least two assumptions this conclusion relies on.
3. For each assumption, state what evidence you have now and what evidence is still missing, and mark by @tbl-c04-map which kind it belongs to.
4. Choose the most questionable assumption and write a counterexample: a specific situation in which the score is high and the conclusion does not hold. Then write the smallest check that can test it, with the number of tasks, the number of trials, and the people's time it needs.
5. State the object of measurement: one system, several fixed systems, or several models; it determines which fluctuations count as noise in the generalization step.

Scale and estimate: a paper design, 0 tasks, 0 trials, 0 tokens, about 2 to 3 hours. If the check in step 4 is to read transcripts, you can use the trials you already have from the exercises of [@sec-first-run]: reading 10 successful transcripts to check the scoring step takes about 1 hour and costs no extra tokens. If it is to ask a person with the target capability to do a sample of 10 tasks to check task validity, it takes about 3 to 7 hours of expert time. Save this argument with its date in the repository of the project; the exercise of [@sec-decisions] that writes the evaluation design document will use it.
:::

::: {.exercise #exr-c04-2 title="How the object of measurement changes reliability"}
Run the variance components script on the companion simulated data:

```
python3 code/stats/variance.py data/coding --lang en
```

(The script needs numpy; see `code/README.md` for how to install it. With uv installed, you can also run `uv run --with numpy python code/stats/variance.py data/coding --lang en`. For the other projects, replace `data/coding` with their own directory. The design "model" exists only in the data of the coding and travel projects, and `truth.json` of the long-running business and open-ended research projects has no variance components; where one is missing, skip the corresponding question.) The script calls the reliability coefficient the generalizability coefficient, written Eρ², and calls the table that predicts reliability for different numbers of tasks and trials the decision study. Each cell of the table is "Eρ²/Φ": Φ is the index of dependability, which also counts how hard the tasks are as error and corresponds to the absolute error of the advanced section; in this exercise, read only the number before the slash. Read two numbers from the output: the generalizability coefficient under "Design system" in the group that counts only the agent's own failures (for a project without this group, read the only group there is), and the one under "Design model" (ranking models, with the harness treated as a condition that varies) in the group for the agent alone. Then:

1. Estimate how many tasks it takes for the reliability coefficient to reach 0.9 when fixed systems are ranked with 1 trial per task. The starting point is the cell of the decision study table of "Design system" with the same number of tasks as the data (60 for the coding project) and 1 trial, not the value for several trials that you read above. The factor by which the number of tasks has to be multiplied to raise the reliability coefficient from $\rho$ to $\rho^*$ is $\rho^*(1-\rho)/[\rho(1-\rho^*)]$, obtained by solving @eq-c04-sb. Compare the result with the rows of the table that have more tasks.
2. Find in the decision study table: when models are ranked, how much does the reliability coefficient rise as the number of tasks goes from 30 to 240, and how much as the number of harnesses goes from 2 to 8? Explain the difference in one or two sentences.
3. Open the `variance` field of `data/coding/truth.json`, compare the true variance components used in the generation with the estimates of the script, see which one is estimated least accurately, and explain why.

Scale and estimate: uses the companion data, runs no agent, and costs no tokens, about 1 hour. To do the same on your own project, you need several trials of several systems under test on the same set of tasks: with 3 systems, 30 tasks, and 3 trials per task, that is 270 trials, about 27 million to 270 million tokens on the coding project; at a few minutes to a few dozen minutes per trial (3 to 30 minutes), about 14 to 140 hours in sequence, which running in parallel can shorten.
:::

## Further reading {#sec-validity-reading .unnumbered}

- @aera2014standards: the standard definitions of validity, reliability, and the five kinds of validity evidence, now open access; Chapter 1 covers validity, Chapter 2 reliability and errors of measurement.
- @kane2013validating: a systematic account of argument-based validation, explaining why what is validated is the interpretation and use and not the test itself.
- @zhu2025establishing: the full text of the Agentic Benchmark Checklist; the items of its three parts, task validity, outcome validity, and reporting, can be used directly to examine your own benchmark.
- @bean2025measuring: a systematic review of the construct validity of 445 language model benchmarks, with eight actionable recommendations.
- @hardy2026agent: analyzes the reliability of agent leaderboards with generalizability theory, and explains why reliability depends on the object of measurement and when adding tasks does not help.
- @truong2026ai: an online textbook that applies validity, reliability, generalizability theory, and item response theory to AI evaluation; suited to reading on from the advanced section of this chapter.
