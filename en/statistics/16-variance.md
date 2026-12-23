---
status: done
synopsis: "Measure the same system again and the score changes; change the set of tasks, the grader, or the day, and it changes too. This chapter splits the fluctuation of the score among its sources: task sampling, trials, infrastructure, graders, simulated roles, and the physical environment are random error; changes in model serving and external services are drift; the configuration of the system under test and the resource limits are conditions to be fixed and reported. It covers how to estimate the variance of each source with repeated experiments, how to judge whether the effect of a changed condition exceeds the noise, and which source is worth paying to reduce. The advanced section is a full treatment of generalizability theory."
---
# Sources of Variance {#sec-variance}

::: {.case title="February 2026 · Anthropic measures infrastructure noise: one model, only the resource configuration changed, success rates 6 percentage points apart"}
With one and the same model, changing only the resources of the environment moved the success rate on a coding benchmark by 6 percentage points. That is the finding of an article by Gian Segato, published on Anthropic's engineering blog on February 5, 2026 [@anthropic2026quantifying]. They ran the same Claude model on Terminal-Bench 2.0 under six resource configurations, with everything else unchanged. The strictest is 1 times: the resources guaranteed to the container are exactly the limit at which it is forcibly terminated, namely the value the task specifies. From there they relaxed the resources step by step, up to no limit. Between the configurations with the most and the least resources, the success rates differ by 6 percentage points (p < 0.01).

The article uses one task to show where the gap comes from. The task is called bn-fit-modify and asks for a Bayesian network to be fitted. For some models the first step is to install a whole set of libraries such as pandas, networkx, and scikit-learn. With generous resources this path works. With tight ones the container is killed for running out of memory during the installation, before the agent has written a single line of code for the solution. The task also has a lean solution that implements the mathematics with only the standard library; some models do this by default and some do not.

The author concludes that different models have different default approaches, and the resource configuration determines which of them happens to succeed. Tight limits reward economical strategies; generous limits reward agents that make good use of resources.

These conclusions each have their bounds. The article does not say how many trials were run under each configuration. The main measurements use one Claude model. The author says that the core result was repeated on other Anthropic models, with the same direction and different magnitudes, and that models from other companies were not rigorously tested. The task bn-fit-modify is an example that explains the mechanism, not a statistic.
:::

In this case the 6 percentage points come from the conditions of measurement; they are not a difference in ability. Nor are they entirely noise, because the resources changed the paths the agent could take. One score mixes several things: some change at random when the measurement is repeated, some drift slowly with time, and some are conditions the evaluator chose. Mixing them up leads to two kinds of mistake: taking a difference caused by the conditions for a difference in ability, or taking noise for signal.

The question of this chapter is where the fluctuation of a score comes from, and which source is most worth paying to reduce. The size of a fluctuation is measured by the variance, the average squared distance of the results from their mean. The variances of sources that are unrelated to one another simply add up, so they can be taken apart one by one.

The chapter first divides the sources into three kinds, then gives the simplest check and the full decomposition. It then discusses in turn infrastructure errors, environment conditions, graders, the physical environment, and drift over time, and finally how to allocate a budget by the results of the decomposition. How to compute an interval for one success rate was covered in [@sec-intervals], and how many tasks and trials the evaluation of one system needs in [@sec-one-system]. This chapter is about which parts make up the variance behind those intervals.

Apart from the cited cases, the numbers in this chapter all come from the companion simulated data ([@sec-projects]) and are computed with `code/stats/variance.py`. Whatever comes from simulated data is marked as such.

## Three kinds of source {#sec-variance-kinds}

**Random error** is the part that changes when the measurement is repeated. It has several sources:

- The tasks are drawn from tasks of the same kind, and with another set of the same kind the score changes.
- When the same task is done again, the agent takes a different path and the result may differ.
- The environment's seed, the simulated user's replies, and the initial positions of a robot's objects are not exactly the same each time.
- When a judge model grades the same transcript twice, the results may differ; another expert is more or less severe.

What these sources have in common is that the conclusion we care about is not about any one particular value of them. Nobody wants to know "the success rate of this system on these 60 tasks". What they want to know is its success rate on tasks of this kind, and these 60 tasks are only a sample.

**Drift** is the part that changes with time, in one direction or slowly. The model provider updates its serving stack, and the behavior under the same model name changes. An external website is redesigned, the format an interface returns changes, the price of an air ticket changes. Drift is not a random fluctuation that shows up in every repeated measurement. It means that today's score and next month's score no longer measure the same thing. How snapshots and record and replay fix external dependencies was covered in [@sec-environments]; later in this chapter we discuss how to detect drift on the side of model serving.

**Conditions to be fixed and reported** are the part the evaluator chooses. They are the configuration of the system under test (the model snapshot, harness, tools, and budget, [@sec-system-config]) and the resource and time limits of the container ([@sec-environments]). They are design variables, not noise. The 6 percentage points in the case belong to this kind: once the resource configuration changes, what is measured is the success rate under another condition.

The way to handle sources of this kind is to choose them to match the deployment and write them into the report. To know their effect, change them systematically, as Anthropic did, and read the result as a conclusion "under this condition".

Which kind a source belongs to depends on what the conclusion is about. The harness is the clearest example, and [@sec-validity-object] explained its two cases. When fixed systems under test are ranked, the harness is part of the system and the difference it brings is signal. When models are ranked, whichever harness they are paired with, the pairing effect of model and harness becomes noise. (The pairing effect means that a change of harness helps one model more than another.) With the same set of trials, when the object of measurement changes, what counts as error changes with it.

The sources also have structural relations with one another, which decide what cancels out when systems are compared.

- Crossed: when all systems do the same set of tasks, every system meets every task. The difficulty of a task acts on all systems alike, and it cancels out when systems are compared.
- Nested: trials lie within the combination of system and task. Trial 2 of system A on task 5 and trial 2 of system B on task 5 have nothing in common, unless the two share the same environment seed. When seeds are shared, the seed is nested within the task and crossed with the systems. The part of the fluctuation that the seed brings then also cancels out in a comparison.

In @fig-c16-facets, the three kinds of source are placed along the path of one trial. The figure can be switched between the five projects to see what each source is in each project.

```{figure}
//| figure: c16-facets
//| label: fig-c16-facets
//| fig-cap: "The three kinds of source along one trial. The task is drawn from tasks of the same kind and crossed with the systems under test. A trial passes through the system under test, the environment, and the grader to a score; each system repeats every task k times, with trials nested within the combination of system and task. Each box says which kind of source it brings: random error, drift over time, or a condition that is fixed and reported; infrastructure errors are recorded separately and redone after the fix. The buttons switch between the five projects to show what each source looks like in the companion data."
```

## The simplest check: three evaluation runs of the same configuration {#sec-variance-runs}

Before any decomposition, do one cheap thing. With the same configuration and the same set of tasks, do three complete evaluation runs, each with one trial per task. See how far apart the three success rates are. This answers the most direct question: where will today's number fall if it is measured again tomorrow?

The coding project of the companion simulated data shows that two runs that differ by 10 points are nothing unusual. Treat trials 1, 2, and 3 of M1-H1 on the 60 tasks as three evaluation runs of 60 trials each (simulated data). The `run` design of `variance.py` decomposes them:

- The variance between runs is estimated as 0 (95% interval 0 to 0.0003). There is no overall drift among these three runs, and all the fluctuation comes from the randomness of each trial of each task.
- The interaction of task and run, that is, the same task giving different results in different runs, is estimated as 0.159.

By these components, the success rate of one run has a standard deviation of about 5.1 percentage points between repeated measurements. For the difference between two runs it is about 7.3 points. A standard deviation is the square root of a variance. It has the same unit as the success rate and can be read as "how far off it usually is".

The value of this check lies in the opposite case. The three runs may differ far more than the randomness of the trials would lead one to expect. Then the variance of the run term is not 0, and something changes between runs. It may be model serving, the degree of rate limiting, some external dependency, or the time of day. (Anthropic's informal observation that the success rate fluctuates with the time of day was cited in [@sec-environments].) In that case do not rush to compare systems; first find out what is changing.

What three runs can say is also limited. They only measure the same set of tasks again, and the fluctuation that another set of tasks would bring is not in them. Nor can they tell how much comes from the randomness of the trials and how much from the other sources. Telling the sources apart takes a design in which each source varies on its own.

## Splitting the total variance among its sources {#sec-variance-decompose}

**The design of a repeated experiment.** The most basic design is several systems, one set of tasks, and $k$ trials of each system on each task. The main design of the companion coding project is of this form: 6 systems, 60 tasks, 5 trials per cell. The result of one trial (0 or 1) can be written as a sum of several parts:

- the average over all trials;
- how much better than average this system is;
- how much easier than average this task is;
- how much better or worse than usual this system does on this task (the interaction);
- the randomness of this one trial.

Apart from the average, the variance of each part between trials is called a variance component. The part of measurement theory that deals with this is generalizability theory. Cronbach et al. set it out systematically in 1972 [@cronbach1972dependability], and Brennan's book of 2001 is the standard reference today [@brennan2001generalizability]. It calls every condition that varies a facet; tasks, trials, graders, and harnesses are all facets. The advanced section of [@sec-validity] derived the reliability (how stable a score is when the measurement is repeated) for tasks and trials as the only two facets. The advanced section of this chapter gives the general procedure.

**Reading a variance component.** The square root of a component is a standard deviation in the same unit as the score. It can be read as "roughly how much the score of one trial moves when only this source varies". The estimates for the coding project when only the agent's own failures are considered (simulated data):

- Trial: 0.153, a standard deviation of about 39 percentage points. The same system on the same task often succeeds once and fails the next time; for the toss of a fair coin this variance is 0.25.
- Task: 0.078, a standard deviation of about 28 percentage points. Tasks differ greatly in difficulty.
- Interaction of system and task: 0.0128, a standard deviation of about 11 percentage points. A system does better or worse than usual on certain tasks.
- System: 0.0088, a standard deviation of about 9 percentage points. This is what is to be measured, and it is also the smallest of the four.

Of the total variance, trials account for 61%, tasks for 31%, the interaction for 5%, and systems for only 3.5%. This does not mean that the evaluation was badly done. The result of a single trial is mostly noise to begin with, and only after averaging over 60 tasks with 5 trials each does the noise shrink enough. How far it shrinks depends on which question is to be answered.

**The ranking and the score itself.** There are two kinds of question, and the error differs in size between them.

- When systems are compared for their ranking, the difficulty of the tasks acts on all systems alike and cancels out. The error comes only from the interaction and the trials, and shrinks with the number of tasks and trials. With 60 tasks and 5 trials per cell, its standard deviation is about 2.7 percentage points. It is called the relative error.
- When what matters is a system's success rate on tasks of this kind itself, the difficulty of the tasks no longer cancels out. The standard deviation of the error rises to about 4.5 percentage points. It is called the absolute error.

The same distinction was used in [@sec-validity-sem]. Each of the two errors has a coefficient between 0 and 1, and the closer to 1, the more reliable:

- The generalizability coefficient Eρ² is the share of the real differences between systems in "real differences plus relative error", and measures how reliable the ranking is.
- The index of dependability Φ uses the absolute error in place of the relative error, and measures how reliable the score itself is.

For the 6 systems of the coding project, Eρ² is 0.92 and Φ is 0.81 (simulated data): the ranking can largely be trusted, the scores themselves somewhat less.

The absolute error and Φ treat the tasks as drawn independently of one another. The 60 tasks of the coding project are in fact spread over 12 code repositories. When the conclusion is to extend to new repositories, the repository is another facet, tasks are nested within repositories, and the absolute error is larger still ([@sec-one-system-clusters]). The effect on Eρ² is smaller, because all systems do the same repositories and the difficulty of a repository cancels out in the comparison.

**The uncertainty of the estimates themselves.** Almost every agent evaluation has only a few systems under test, two or three harnesses, and one or two graders. The variance estimates for these facets are all very imprecise. The coding project has only 6 systems, so the variance between systems can only be estimated from 6 numbers. The script `variance.py` gives each component a 95% generalized confidence interval (the advanced section explains how it is computed):

- For the system term it is 0.0030 to 0.056, which as a standard deviation is about 5 to 24 percentage points.
- The interval of Eρ² is 0.80 to 0.99, and that of Φ is 0.58 to 0.96.
- The trial term has more than 1,300 degrees of freedom: its estimate draws on more than 1,300 independent pieces of information. Its interval is only 0.143 to 0.166. (This interval covers only repeated measurement on the same set of tasks and is too narrow for another set; see the advanced section.)

So report variance components with their intervals, and when reading them look at the interval first and the point estimate second. The advantage of simulated data is that the true value is known: the true variance between systems in the coding project is 0.0063, which lies within the interval.

Several designs of the five projects are drawn together in @fig-c16-components. Each row is a variance component, drawn as a standard deviation with its 95% interval. For designs with a true value, a circle marks the value used to generate the data. The color of a row says what part it plays when systems are compared. One color is for differences in the object of measurement itself. Another is for interactions that include the object, which enter the relative error. The third is for components without the object, which enter only the absolute error.

```{figure}
//| figure: c16-components
//| label: fig-c16-components
//| fig-cap: "Variance components of the companion simulated data, one design at a time. Each row is a component. The horizontal axis is its square root (a standard deviation; points on the 1-to-5 scale for the research project, percentage points of success rate for the others), and the line is the 95% generalized confidence interval, with an arrow where an end goes beyond the axis. The circle is the true value used to generate the data (only the system and model designs of coding and the system designs of travel and robot have one). The color says what part the component plays when objects of measurement are compared. The buttons switch the design and the two ways of counting interrupted trials (all left out; or timeouts and out-of-memory counted as failures, with API rate limits and simulator errors left out). The readout gives the generalizability coefficient and the index of dependability with their intervals. The values are computed by code/stats/variance.py --lang en."
```

Switching between the designs in the figure shows how wide many of the intervals are.

- The travel project has 6 systems and 60 tasks, and its systems differ less (variance 0.0014, a standard deviation of about 4 percentage points). Its Eρ² is only 0.68, with an interval from 0.14 to 0.95, and the ranking it gives is very unreliable.
- The robot project has only 3 systems. The upper end of the interval of the system term reaches 0.49, and the interval of Eρ² is 0.42 to 1.00.
- In the design with two experts in the research project, the interval of the rater severity term is too wide to draw. Two experts give only 1 degree of freedom.

These wide intervals say the same thing: when a facet has only two or three values, the data can say almost nothing about how large its variance is.

## Infrastructure errors are another source {#sec-variance-infra}

For trials that hit a limit, this book uses one rule ([@sec-environments-limits]), which looks at why the trial ended:

- If the limit also exists in the deployment behind the decision, the trial is an ending at the limit and counts as a failure of the system under test.
- A termination that the agent did not cause is an infrastructure error. Its cause is found and fixed, and the trial is redone and does not enter the success rate.

Infrastructure errors are themselves a source of variance, and one to be eliminated rather than estimated. They make the score change with the state of the machines, the load of the cluster, and the degree of rate limiting. None of these has anything to do with the system under test.

The companion simulated data do not distinguish the two kinds of ending. Every timeout and every out-of-memory kill is recorded under `infra_error` together with API rate limits and simulator errors. In the coding project this is 83 of the 1,800 trials of the main design (4.6%): 36 timeouts, 24 out of memory, and 23 rate limits (simulated data). Rate limits and simulator errors can only be infrastructure errors and are always left out. Which kind a timeout or an out-of-memory kill is depends on the deployment one has in mind, and the data do not show it.

So whenever this book uses these data it computes both ways (as in [@sec-intervals]):

- Counting timeouts and out-of-memory as failures amounts to assuming that all of them are endings at the limit.
- Leaving them out as well amounts to assuming that all of them are infrastructure errors.

The real situation lies between the two, and the two results give a range.

On the coding project this range is narrow. With timeouts and out-of-memory counted as failures (simulated data):

- the trial term rises to 0.158, the interaction falls to 0.0108, and the system term is 0.0083;
- Eρ² is still 0.92, and Φ is 0.81;
- the success rates of the systems fall by 0.8 to 2.7 percentage points and the ranking does not change; only M1-H2 and M3-H2 both end up at 44.5%.

The reason is that timeouts and out-of-memory kills are spread fairly evenly over the 6 systems, 7 to 15 of each system's 300 trials. Had they been concentrated in one system, things would be different. The agent in the case that first installs a whole set of libraries is killed in large numbers under a tight memory limit. Counting these trials as failures puts it lower in the ranking, and leaving them out puts it higher. When the two ways of counting give different rankings, it shows that this condition has to be settled first. One way of counting may not be picked afterward.

Leaving trials out is not neutral either. Once the killed trials are left out, the remaining ones are no longer a sample of the original set of tasks. The killed ones often belong to a certain kind of task or a certain approach, and what remains leans toward easy tasks or lean approaches. The rule says fix and redo, not leave out. Only when the redone trials give results under the same conditions does the denominator return to what it was.

With the companion data nothing can be redone, only left out. Under both ways of counting, the trials left out therefore have to be corrected for, by the method of unweighted means (advanced section). Simply filling the missing cells with the average and computing as usual would make the interaction term too large by about 30%.

Infrastructure errors also have to be reported on their own: how many each system had, separated by cause. A clear difference between the infrastructure error rates of two systems is itself a clue. Either the environment is unfair to one of them, or some limit is selecting among approaches. In that case go back to the environment specification first ([@sec-environments-spec]) instead of comparing success rates.

## Resources, simulated users, and physics parameters: does the difference between conditions exceed the noise? {#sec-variance-conditions}

The resource configuration, the style of the simulated user, and the physics parameters of the simulator are all conditions to be fixed and reported. To find out how much the success rate changes when one of them is changed, change only that one and keep the rest. Have the same systems do the same tasks twice, take the difference task by task, and compute the interval with the task as the unit ([@sec-comparison]). The part that variance components play here is to answer another question in advance: with this many tasks and trials, how large a difference can be resolved?

**How large a difference can be resolved.** The width of the interval of a difference decides how small a difference can be seen. When one system does $n$ tasks with $k$ trials each under each of two conditions, the per-task difference has two parts that fluctuate. One is the interaction of task and condition: some tasks are affected strongly by the condition, some weakly. The other is the randomness of the trials on each side. By the components estimated from the resource design of the coding project (simulated data), the half-width of the 95% interval of the difference is about:

- ±12 percentage points with 30 tasks and 3 trials per condition;
- ±6 points with 60 tasks and 5 trials per condition;
- ±3 points with 120 tasks and 10 trials per condition.

In the case, Anthropic cares about differences of a few percentage points. To see a difference that small, a single system needs over a hundred tasks with about 10 trials each. Here the randomness of the trials makes up the larger part, so adding trials works about as well as adding tasks, which is different from comparing systems.

**The resources of the coding project.** The figure and the text of [@sec-environments] use the results of M2-H2 under the standard and the loose resource configurations. Paired task by task, loose minus standard is −1.1 percentage points (simulated data, 30 tasks, the first 3 trials under each condition). Its 95% interval under the two ways of counting is:

- −10.6 to +8.4 with timeouts and out-of-memory counted as failures;
- −9.3 to +7.0 with all of them left out.

Under both ways of counting the interval contains 0, and is not much narrower than the resolution of ±12. These data can say neither that the resources have an effect nor that they have none. All they can say is that the effect is probably no more than 10 percentage points.

The exercise of that chapter uses two smaller sets of data, and the question it left is answered here (simulated data, 3 trials under each condition):

- For the first 20 tasks of M1-H1 in the coding project, loose minus standard is +0.8 percentage points (−15.3 to +16.9), the same under both ways of counting.
- For the 15 tasks of policy P3 in the robot project, perturbed minus nominal is −2.2 (−15.2 to +10.8). With all interrupted trials left out it is −5.6 (−18.5 to +7.3).

All the intervals contain 0, and the difference that so few tasks can resolve is about ±16 percentage points. The conclusion is that these two sets of data cannot resolve the effect, which is not to say that the conditions have none. The loose configuration in the companion data relaxes the resource and time limits together, and the environment seeds of the two conditions differ too, so only the tasks are paired. Even if a difference were seen, there would be no telling whether memory or time caused it.

**The simulated users of the travel project.** Two simulated users were compared in [@sec-simulated-users], and U2 lowers the success rate. This conclusion holds under both ways of counting (simulated data):

- With all interrupted trials left out, U2 minus U1 is −8.8 percentage points (95% interval −15.7 to −1.9). The command is `variance.py data/travel --design user --all-trials --lang en`, which uses all 5 trials of U1, as that chapter does.
- Recomputed with timeouts counted as failures, the difference is −8.4, with an interval of −15.2 to −1.7, which still excludes 0.

The range is narrow because most of the interruptions in this set of trials are API rate limits, which are left out under both ways of counting. Of the 300 trials of U1, 16 were interrupted, 12 by rate limits and 4 by timeouts. Of the 180 of U2, 2 were interrupted, 1 by a rate limit and 1 by a timeout. This is what the range of the previous section looks like for a particular conclusion. Compute both ways, and rely on a conclusion only when it holds under both; when it does not, state which premise it depends on.

That chapter left one more question: does the difference between the two simulated users vary from system to system? The answer of the decomposition is that the interaction of system under test and simulated user is estimated as 0, under both ways of counting. The true value when the data were generated is 0.00001. In these data, changing the simulated user affects the two systems equally.

**The physics parameters of the robot project.** Policy P1 did 15 tasks under two sets of physics parameters, nominal and perturbed. Perturbed minus nominal is −14.4 percentage points (95% interval −35.6 to +6.7). It is the same under both ways of counting, because all the interruptions in this set are simulator errors, which are always left out (simulated data). The point estimate is not small, but the interval contains 0. By the components estimated from the two policies together, the resolution of 15 tasks with 3 trials per condition is about ±17 percentage points. To bring the half-width below 10 percentage points, the same components call for about 30 tasks with 5 trials per condition, or 20 tasks with 10.

**Changing the resources systematically.** Comparing only two configurations answers whether these two differ. The question in the case goes further: the resources change which approach can succeed, and may therefore change the ranking of the systems.

To see this, make the resource configuration a facet crossed with the systems. Give it several levels (for example 1, 2, and 3 times the value the task specifies, and no limit), and have every system do the same tasks at every level. Then look at the interaction of system and resource configuration: if it is not 0, the ranking may change with the resource configuration. The resource configuration is still a fixed condition, and the conclusion has to be written as "which one is better under which configuration". The level that matches the deployment is the main result, and the others show how sensitive the conclusion is to the resources.

The companion coding data have only two levels. The interaction of system and resource configuration is estimated as 0 (with a very wide interval), so no change of ranking can be seen.

A constructed example of this is drawn in @fig-c16-resource. Two agents face the same 60 tasks. Agent A always takes the lean approach. Agent B first installs large dependencies on half of the tasks. When they can be installed its success rate is higher, and when they cannot it is killed by the memory limit. The memory limit is relaxed from 1 times the value the task specifies to no limit. See how the two success rates and their difference change, and how many trials per task it takes for the difference to exceed the noise.

```{figure}
//| figure: c16-resource
//| label: fig-c16-resource
//| fig-cap: "The effect of the resource configuration on the success rate (constructed example; the numbers are not measurements, and what is drawn is one draw from the model). There are 60 tasks. A always takes the lean approach. B first installs large dependencies on about half of the tasks: when they can be installed, the chance of success is higher; when the memory peak goes over the limit, it is killed. The upper panel is the success rate of the two under six memory limits, with 95% intervals computed by task. The lower panel is B minus A, paired by task; a filled point means that the interval excludes 0. The buttons choose how killed trials are counted (as failures when the deployment also has this limit; left out when it does not), the number of trials per task, and the limit of the readout."
```

As the limit is relaxed, the lead passes from A to B. At the default settings (killed trials counted as failures, 3 trials per task), B minus A changes as follows:

- at a limit of 1 times, A leads by about 27 percentage points;
- near 3 times, the two cannot be told apart;
- with no limit, B leads by about 4 points, but the interval contains 0, and with 10 trials per task it still contains 0 (−2.2 to +10.2).

The figure shows one draw from this model. Integrated over the distribution of the model itself, B minus A has an expected value of about −27 percentage points at 1 times, about 0 at 3 times, and about +4 with no limit. This draw is close to the expectation. In another draw the difference at each level changes, and so does whether the interval contains 0. In 3,000 draws from this model, the interval with no limit and 10 trials per task excludes 0 in about 30% of them. On 60 tasks, a difference of 4 percentage points can mostly not be resolved. The reversal of the ranking itself is not noise; it comes from the approaches of the two agents succeeding and failing under different conditions.

Switch to "left out" and the gap at 1 times almost disappears. The killed trials are all removed, and what remains of B is the tasks on which it did not install large dependencies. This shows the two points of the previous section. Which limit matches the deployment decides which conclusion is the main result, and leaving out killed trials measures a different set of tasks.

## Variance introduced by graders {#sec-variance-graders}

Ways of grading were divided in [@sec-decisions] into code, judge models, and people. A verdict by code gives the same result when it is rerun on the same transcript and brings no variance. (It may have systematic errors, which are the problem of [@sec-code-grading].) Judge models and people are different: grade the same transcript twice and the results may differ. This is a source of variance independent of the randomness of the trials, and it has to be estimated separately from verdicts by code.

**Repeated grading by a judge model.** The agreement between repeated gradings in the companion data was reported in [@sec-model-grading]. For the binary grades of the travel project the two gradings are the same in 88.6% of cases. For the 1-to-5 scores of the research project the two are exactly the same in only 62.6%. Treat the two gradings as a facet nested within the trial, and its variance component can be estimated (simulated data):

- Travel project: 0.057, a standard deviation of about 24 percentage points, equal to more than 40% of the randomness of the trials (0.134). For binary grades this component is exactly half the share of cases in which the two gradings disagree, here 11.4%.
- Research project: 0.175, three quarters of the trial component (0.237).

The variance of repeated grading, like that of trials, shrinks with the number of gradings: grade each trial twice and take the average, and this term is halved. Whether it is worth paying to bring it down has to be judged against the other sources. In the travel project, with each trial graded twice, Eρ² is 0.65. Only a few more trials per system, or a few more tasks, are needed to raise it by more.

Repeated grading by a judge model deserves attention in two situations. The first is when there are already many trials and the other sources have all been brought down. The second is when a conclusion is to be drawn about a single trial, for example when failed transcripts are picked out to be read. Here the instability of one grading directly decides how accurate the picking is.

A judge model has one more kind of error that does not shrink with repetition: it may be systematically too lenient or too strict toward a certain system. Repeated grading cannot estimate this term. It takes a calibration sample labeled by people ([@sec-model-grading]).

**Rater severity.** The research project has two experts, each of whom scores every trial of every system, so experts and systems are crossed. The result of the decomposition (simulated data):

- Severity between experts, that is, one expert scoring higher overall than the other: variance 0.050, a standard deviation of about 0.22 points.
- Interaction of expert and system: only 0.0016.
- Interaction of expert and trial, that is, the two experts often giving different scores to the same trial: 0.474, the largest term.
- Variance between systems: 0.080, a standard deviation of about 0.28 points.

Eρ² is 0.90 and Φ is only 0.61. Rater severity acts on all systems alike, cancels out when systems are compared, and enters only the absolute error.

This structure illustrates a design rule: raters should be crossed with systems, not nested within them. When every expert grades the outputs of all systems, without knowing which system an output comes from, severity is the same for all systems and cancels out in a comparison.

If each system were graded by an expert of its own, the severity of the experts would be mixed into the differences between systems. In this set of data, the standard deviation of severity, 0.22 points, is about as large as the standard deviation between systems, 0.28 points. The two could not be told apart at all. How to train raters and how to measure agreement was covered in [@sec-human-grading]. The addition here is that however high the agreement, the way raters are assigned to systems determines whether severity cancels out or gets mixed into the conclusion.

**Simulated roles.** When the temperature of the simulated user is not 0, the several trials of one task face several slightly different users ([@sec-simulated-users]). In the companion data this part of the fluctuation is mixed with the randomness of the trials. Estimating it on its own requires the seed of the simulated user and the seed of the agent to vary separately. For example, fix the agent's seed on a task and do several trials with different seeds for the simulated user, and then the reverse.

Mostly there is no need to separate them: when systems are compared, both enter the relative error, and the treatment is the same, more trials. Separating them is worthwhile when the simulated user's part is so large that it outweighs the fluctuation of the agent itself. What should be examined then is the design of the simulated user, instead of adding trials.

## Variance of the physical environment {#sec-variance-physical}

In simulated evaluation of robots, the initial conditions are determined by the seed and can be shared between systems. Sharing seeds makes only a small part of the fluctuation cancel out in a comparison, and most of it stays in the randomness of each policy.

The 3 policies of the companion robot project share seeds. Take the seed as a facet nested within the task and crossed with the systems. The variance of the seed term is then estimated as 0.0082 (95% interval 0 to 0.028). The term for different policies ending differently on the same seed is 0.151 (simulated data). The seed component of the travel project is even smaller, 0.0046. The long-running business project shares demand shocks between systems, and this term is estimated as 0.

Sharing seeds costs no extra money, and whatever cancels out is a gain, so use it whenever possible. Just do not expect it to take the place of more trials.

On a real robot there are no seeds. The objects are never placed in exactly the same way, and the lighting changes with the time of day. The motors heat up when they work continuously, and grippers and sensors wear out. An observation of AutoEval was cited in [@sec-environments-physical]: after WidowX had run continuously for about 8 hours the motors overheated, and the scores began to drift [@zhou2025autoeval]. Some of these sources are random error (small differences in the initial positions) and some are drift (wear, heating), and they are handled differently.

For the random part, control and record it as far as possible, as Kress-Gazit et al. recommend [@kressgazit2024robot]:

- align the initial conditions with image overlays or markers in the scene;
- keep the evaluators from knowing which policy is running;
- alternate A and B;
- report how many evaluations were done under each condition and not only percentages.

What cannot be controlled, turn into a facet that can be estimated. Group the trials with the same period, the same set of objects, and the same operator into a block. Within the block, alternate the two policies (the ABBA rotation of [@sec-environments-physical]). Blocks and policies are then crossed, and the effects of the period, the temperature, and the operator cancel out in the comparison. Record the block of each trial, and the size of the block term can be estimated in the same way as that of the seed.

The part that drifts has to be detected separately, by the same method as drift in model serving in the next section. At the start, in the middle, and at the end of the evaluation, run the same reference policy once over the same set of tasks. See whether its success rate falls with time. If the reference policy falls, the hardware is changing. Comparisons within this period have to be paired by block, and if it falls too far, stop for maintenance.

## Drift over time {#sec-variance-drift}

**Model serving.** The behavior under one model name can change. In 2023, Chen, Zaharia, and Zou compared the performance of the March and June versions of GPT-4. On judging whether a number is prime, accuracy fell from 84% to 51% [@chen2023chatgpt]. That was an update of the model itself.

Even when the model does not change, the serving stack may. In September 2025 Anthropic published a postmortem: between August and September, three infrastructure problems one after another lowered the quality of the answers to some of the requests. One of them, a routing error, at first affected only 0.8% of requests, and in the worst hour reached 16% of Sonnet 4 requests [@anthropic2025postmortem]. The model's name had not changed, yet the answer to the same request depended on which server it was sent to.

They acknowledged that the evaluations they were running at the time did not capture the degradation that users reported, partly because Claude often recovers well from isolated mistakes. They also acknowledged having relied too much on noisy evaluations. The improvement that followed was to develop evaluations that tell working implementations from broken ones more reliably, and to run them continuously on true production systems.

**Fix the version.** The first line of defense is to fix the version of the model. Record in the configuration list the identifier of the model snapshot, not an alias that will be pointed at a new version. Anthropic's documentation explains that each of its model identifiers is a fixed snapshot, and that the aliases of earlier models point to a dated identifier [@anthropic2026modelids]. The rules of other providers differ and have to be looked up. But the postmortem above shows that fixing the identifier does not fix the serving stack: routing, hardware, and compilers may all change. When open-weight models hosted by a third party are used, the quantization and the inference engine may also change under the same name ([@sec-system-config]).

**Anchor sets and remeasurement.** The second line of defense is detection. Choose a set of tasks as the anchor set. Do them again with the same system under test, in every evaluation run or at fixed intervals, and compare with a baseline. The baseline is the three evaluation runs at the beginning of this chapter: they show how large the normal fluctuation between runs is. In the example of the coding project, with 60 tasks and 1 trial per task, the difference between two runs has a standard deviation of about 7.3 percentage points. Only a degradation of about 14 points or more, about two standard deviations, can be told apart from normal fluctuation in a single remeasurement.

There are three ways to detect smaller drift: a larger anchor set, more trials per task, or tasks with strong discrimination. A task that almost always succeeds on the baseline has results with little variance, and stands out as soon as it starts to fail. Anthropic's postmortem does not say what exactly the evaluations that tell working implementations from broken ones more reliably look like; this book reads them as evaluations of this kind.

Remeasuring an anchor set detects a change, not its cause. When a fall is seen, first check three things for a change: the model identifier and serving party, the environment's snapshot and dependencies, and the rate of infrastructure errors. If all three are unchanged, then suspect that the serving stack has changed under the same name.

## Reducing variance: where to spend {#sec-variance-reduce}

Each means of reducing variance acts on only certain components. Match the results of the decomposition with the means, and it is clear where the money should go.

- **Fix the resource configuration and the time limit**: this removes the differences brought by the resource conditions, and also part of the infrastructure errors. The cost is almost zero, provided the values are chosen to match the deployment.
- **Fix the model version and detect drift with an anchor set**: this prevents today's score and next month's score from measuring two different things.
- **Repeat trials**: this divides the variance of the trials by $k$ and does nothing for the interaction of task and system. It is most effective when the interaction is small and the trial variance is large.
- **Add tasks**: this shrinks both the interaction and the trial part, and is also the only way to shrink the task difficulty term in the absolute error.
- **Use a paired design**: all systems do the same set of tasks, and task difficulty cancels out in the comparison. Share seeds, and the part of the seed cancels out too. Alternate by block on a real robot, and the effects of the period and the operator cancel out.
- **Have the judge model grade more than once**: this shrinks only the regrading term.
- **Add harnesses**: when the conclusion is about models, the pairing effect of model and harness shrinks only with the number of harnesses.

A decision study converts these means into reliability. Take the estimated variance components, put in the numbers of tasks, trials, and harnesses one has in mind, and compute Eρ² and Φ again. For ranking the 6 systems of the coding project, Eρ² is (simulated data):

- with 1 trial per task: 0.76 with 60 tasks, 0.86 with 120, and 0.93 with 240;
- with 5 trials per task: already 0.86 with 30 tasks, and 0.92 with 60.

By the point estimates, with 5 trials per task about 45 tasks reach 0.9, or 225 trials per system in all. With 1 trial per task it takes about 170 tasks, or 170 trials in all. Counted in total trials, adding tasks is cheaper, because tasks take away the interaction part of the error. But one more task also needs someone to write the task and its grader. Which way costs less depends on how many trials writing one task is worth (the last paragraph of this section).

Two other projects look different. In the travel project the systems differ little, and reaching the same 0.9 takes several hundred tasks. In the research project each trial is expensive and the tasks are few, but the systems differ a lot. There, 20 tasks with 3 trials each already reach 0.92, only with an interval from 0.68 to 1.00.

This conversion is drawn as curves in @fig-c16-dstudy, together with the uncertainty of the variance components themselves. When a component has a wide interval, the predicted reliability can only be given as a range too. When models are ranked and the harness is treated as a random facet, the curve soon stops at a plateau, and no number of tasks helps any further. The same plateau was drawn in @fig-c04-tasks in [@sec-validity]. When the harness is treated as a fixed facet, the plateau disappears.

```{figure}
//| figure: c16-dstudy
//| label: fig-c16-dstudy
//| fig-cap: "Decision study: predicted reliability coefficients as the numbers of tasks, trials per task, and harnesses change. The solid line is computed from the estimated variance components, and the band is the 95% interval, derived from the generalized confidence intervals of the components; the vertical line is the number of tasks in the data. The buttons switch the project and the object of measurement (ranking systems, or ranking models with the harness random or fixed) and the coefficient (Eρ² for the ranking, Φ for the score itself). When the harness is random, the dotted line is the limit with infinitely many tasks. The data are the estimates from the companion simulated data with only the agent's own failures considered, computed by code/stats/variance.py --lang en."
```

Whether to treat the harness as random or as fixed depends on how far the conclusion is to reach; it is not a technical choice in statistics. Random means that these two harnesses are only a sample of many, and the conclusion is to extend to others. Fixed means that the conclusion is only about these two. For ranking the 3 models of the coding project (simulated data):

- with the harness random, Eρ² is only 0.08;
- with the harness as a fixed facet, Eρ² is 0.93 (95% interval 0.86 to 1.00), about the same as for ranking the 6 fixed systems.

The whole difference lies in the pairing effect of model and harness. When the harness is random, it is error. When the harness is fixed, it belongs to the conclusion itself, and the conclusion becomes "when paired with these two harnesses, model A is better than model B". A conclusion with a wider scope takes more harnesses; with only two harnesses, the honest way to write it is to narrow the conclusion.

This is taken apart in @fig-c16-split. Once the object of measurement is chosen, the figure shows which part each variance component falls into. The figure uses the true values with which the data were generated, not the estimates above. For ranking models with the harness random, Eρ² in the figure is 0.57, while the estimate is only 0.08. Why the two differ so much was discussed in [@sec-validity].

```{figure}
//| figure: c16-split
//| label: fig-c16-split
//| fig-cap: "The object of measurement decides what is signal and what is error. The variance components are the true values with which the companion coding data were generated (a design in which models, harnesses, and tasks are all crossed). Each component is divided by the number of times it is averaged (tasks, trials, harnesses) and assigned by the object of measurement to one of three parts: differences between objects (the universe score), the relative error, and the part that enters only the absolute error. The bar at the top stacks the three parts to 100%, and the braces mark which parts Eρ² and Φ each compare; each row below is the share of one component. The buttons switch between ranking fixed systems and ranking models with the harness random or fixed; the sliders change the numbers of tasks, trials, and harnesses."
```

The last question is the budget. One trial of the coding project takes about 100,000 to 1 million tokens (the estimate of [@sec-validity]). One more task needs someone to write the task and its grader, and in addition every system has to do $k$ trials on it, $Sk$ trials for $S$ systems. One more harness needs another integration.

The best allocation for one system was computed in [@sec-one-system-budget]. When $S$ systems are compared on shared tasks, the difficulty of the tasks cancels out in the comparison. The same derivation then gives the best number of trials per task, $k^* = \sqrt{c\,\sigma^2_\varepsilon / (S\,\sigma^2_{st})}$. Here $c$ is the cost of writing one task, expressed as a number of trials. The numerator has the trial component, $\sigma^2_\varepsilon$, and the denominator has the interaction of system and task, $\sigma^2_{st}$. The more expensive a task and the more random the trials, the more trials each task should get. The more systems and the larger the interaction, the fewer trials, with the money going to tasks.

In the coding project the trial component is about 12 times the interaction, so with 6 systems $k^* \approx \sqrt{2c}$. That is about 4.5 trials when writing one task is worth 10 trials, and about 3 when it is worth 5 (simulated data). The data already have 5 per cell, so the next money should go to trials only if writing one task costs more than about 12.5 trials; otherwise add tasks. Projects with a large interaction have a smaller $k^*$ and have more reason to add tasks. When the conclusion is about models, add harnesses, or narrow the conclusion. For how to allocate when two systems are compared in pairs, see [@sec-comparison].

::: {.principle}
**Question**: Where does the fluctuation of a score come from, and which source is most worth paying to bring down?

**Principle**: Decompose first, and then decide where the budget goes. Divide the sources into three kinds. For random error (tasks, trials, seeds and simulated roles, graders), estimate the variance components with repeated experiments, and give the components intervals. For drift (model serving, external services), prevent it with fixed versions and detect it by remeasuring an anchor set. Choose the conditions to be fixed (system configuration, resources and limits) to match the deployment and report them; to know their effect, change them systematically. Record infrastructure errors and agent failures separately, and redo the trials with infrastructure errors after the fix. When the data cannot tell the two apart, compute both ways, and rely on a conclusion only if it holds under both. Cross raters with systems, and do not nest them within systems. Whether the harness is treated as random or as fixed depends on whether the conclusion is about models or about fixed systems.

**Simplest option**: Do three evaluation runs of the same configuration and see how much they differ. Then take data in which several systems do several trials each on the same set of tasks. Run `variance.py` on them, and read what share the trials, the tasks, and the interaction of system and task each take. Use a decision study to decide whether the next money goes to tasks or to trials.
:::

::: {.advanced title="Generalizability theory"}
Generalizability theory splits the error of a score among its sources, and then uses these numbers to predict how large the error would be under another design. This section derives in full:

- the expected mean squares of crossed and nested designs, and the estimates of variance components from mean squares with their standard errors;
- the general rules for the relative error, the absolute error, the generalizability coefficient, and the index of dependability;
- fixed and random facets, and the nested design with shared seeds;
- the formulas of decision studies;
- the correction for missing trials by unweighted means;
- generalized confidence intervals for variance components and coefficients.

Two kinds of method are only outlined, with references. One is the logistic mixed-effects model for binary outcomes; the companion `glmm.py` implements it, but the Laplace approximation is not derived here. The other is restricted maximum likelihood, Bayesian fitting, and other methods of estimation for unbalanced data. This section assumes that the reader is familiar with expectation, variance, the decomposition of sums of squares, and the chi-square distribution. For a systematic treatment of generalizability theory see Brennan's book [@brennan2001generalizability]. For the general theory of estimating variance components see the book by Searle et al. [@searle1992variance].

#### Model and facets {#sec-variance-model}

Take the main design of the coding project as the example: $S$ systems, $n$ tasks, and $k$ trials per cell. Write the result of trial $r$ of system $s$ on task $t$ as

$$
Y_{str} = \mu + \tau_s + \beta_t + \gamma_{st} + \varepsilon_{str} ,
$$ {#eq-c16-model}

Besides the overall mean $\mu$, the right-hand side has four terms, which are mutually uncorrelated and have mean 0:

- the system effect $\tau_s$, with variance $\sigma^2_s$;
- the task effect $\beta_t$, with variance $\sigma^2_t$;
- the interaction $\gamma_{st}$, with variance $\sigma^2_{st}$;
- the trial error $\varepsilon_{str}$, with variance $\sigma^2_\varepsilon$. For binary outcomes it is the average over the cells of $p_{st}(1-p_{st})$, where $p_{st}$ is the success probability of the cell.

The notation is the same as in @eq-c04-rel-agent in the advanced section of [@sec-validity]. This is a random-effects model: systems, tasks, and trials are all regarded as drawn from their own populations. Systems and tasks are two crossed facets; trials are nested within the combination of system and task, written $r{:}st$.

In generalizability theory a value of a facet is called one of its conditions. The object of measurement is the thing to be compared, here the systems. The expected score of an object over all facets is called its universe score, and its variance $\sigma^2_s$ is the true-score variance of [@sec-validity].

#### Expected mean squares and estimation {#sec-variance-ems}

As in the analysis of variance, decompose the total sum of squares into four parts and divide each by its degrees of freedom to get the mean squares:

- systems, $M_s$, with $S-1$ degrees of freedom;
- tasks, $M_t$, with $n-1$;
- interaction, $M_{st}$, with $(S-1)(n-1)$;
- trials, $M_\varepsilon$, with $Sn(k-1)$.

We derive the expectation of $M_s$ as an example. The average of system $s$ is

$$
\bar Y_{s\cdot\cdot} = \mu + \tau_s + \bar\beta + \bar\gamma_{s\cdot} + \bar\varepsilon_{s\cdot\cdot} ,
$$

where $\bar\beta$ is the same for all systems and cancels out in $\bar Y_{s\cdot\cdot} - \bar Y_{\cdot\cdot\cdot}$. The remaining three terms are independent of one another. The term $\bar\gamma_{s\cdot}$ is the average of $n$ interactions, with variance $\sigma^2_{st}/n$; $\bar\varepsilon_{s\cdot\cdot}$ is the average of $nk$ trials, with variance $\sigma^2_\varepsilon/(nk)$. For $S$ independent and identically distributed quantities, the sum of squares around their average has expectation $(S-1)$ times the variance of one of them, so

$$
\begin{aligned}
\mathbb{E}[M_s] &= nk \cdot \mathbb{E}\Big[\tfrac{1}{S-1}\textstyle\sum_s (\bar Y_{s\cdot\cdot} - \bar Y_{\cdot\cdot\cdot})^2\Big]\\
&= \sigma^2_\varepsilon + k\sigma^2_{st} + nk\sigma^2_s .
\end{aligned}
$$

The same derivation gives

$$
\begin{aligned}
\mathbb{E}[M_t] &= \sigma^2_\varepsilon + k\sigma^2_{st} + Sk\sigma^2_t ,\\
\mathbb{E}[M_{st}] &= \sigma^2_\varepsilon + k\sigma^2_{st} ,\\
\mathbb{E}[M_\varepsilon] &= \sigma^2_\varepsilon .
\end{aligned}
$$ {#eq-c16-ems}

The general rule is that the expected mean square of an effect is a sum of components. The subscripts decide which: every component whose subscripts include all the subscripts of that effect counts. Each one is multiplied by the sample sizes of the facets that are not in its subscript. Solving @eq-c16-ems backward gives the estimates of the variance components:

$$
\begin{aligned}
\hat\sigma^2_\varepsilon &= M_\varepsilon ,\\
\hat\sigma^2_{st} &= \frac{M_{st} - M_\varepsilon}{k} ,\\
\hat\sigma^2_s &= \frac{M_s - M_{st}}{nk} ,\\
\hat\sigma^2_t &= \frac{M_t - M_{st}}{Sk} .
\end{aligned}
$$ {#eq-c16-est}

Every estimate is a linear combination of mean squares, $\hat\sigma^2 = \sum_j c_j M_j$. Under the assumption of normality the mean squares are mutually independent, and $f_j M_j / \mathbb{E}[M_j]$ follows a chi-square distribution with $f_j$ degrees of freedom. The variance of $M_j$ is therefore $2\,\mathbb{E}[M_j]^2/f_j$. Using $M_j$ in place of the expectation and $f_j + 2$ as the denominator gives an unbiased estimate of this variance [@searle1992variance], and the standard error is

$$
\widehat{\operatorname{SE}}(\hat\sigma^2) = \sqrt{\sum_j \frac{2\,c_j^2 M_j^2}{f_j + 2}} .
$$ {#eq-c16-se}

This standard error rests on the assumption of normality. Success-or-failure outcomes do not satisfy it: [@sec-one-system-adv-anova] saw on the coding data that it overestimates the actual fluctuation of the task component by about 40%. So for binary outcomes it can serve only as a reference. The intervals in this chapter all come from the generalized confidence intervals below, whose coverage has been checked by simulation.

A difference may be negative, for example when $M_s < M_{st}$. A negative variance has no meaning. The convention is to record it as 0, and `variance.py` does so too. This makes the estimates of small components slightly too large, and its effect on the generalizability coefficient can usually be ignored.

With only one system, the model loses $\tau_s$ and $\gamma_{st}$ and becomes the one-way random-effects model $Y_{tr} = \mu + \beta_t + \varepsilon_{tr}$: the task is the only random facet, and trials are nested within tasks. By the same rule, $\mathbb{E}[M_t] = \sigma^2_\varepsilon + k\sigma^2_t$ and $\mathbb{E}[M_\varepsilon] = \sigma^2_\varepsilon$, so $\hat\sigma^2_t = (M_t - M_\varepsilon)/k$. This is the model of [@sec-one-system-adv-anova], which also discussed the problem of the standard error for success-or-failure outcomes.

The same pair of formulas was used in [@sec-metrics] to split the final funds of the long-running business into a part between scenarios and a part between seeds. There, scenarios take the place of tasks, and seeds the place of trials. When the numbers of trials per task are not equal, $k$ is replaced by $k_0 = (K - \sum_t k_t^2 / K)/(n - 1)$, where $K$ is the total number of trials.

With more facets the method is the same, only with more effects. A model × harness × task design has 7 effects plus the trials. The expected mean squares are still written out by the general rule above, and a triangular system of linear equations is solved. For any number of crossed and nested facets, `variance.py` builds the system of equations automatically by this rule.

#### Relative error, absolute error, and two coefficients {#sec-variance-coefficients}

The observed score of the object of measurement $s$ is its average $\bar Y_{s\cdot\cdot}$ over $n$ tasks with $k$ trials each. By @eq-c16-model,

$$
\bar Y_{s\cdot\cdot} = \mu + \tau_s + \bar\beta + \bar\gamma_{s\cdot} + \bar\varepsilon_{s\cdot\cdot} .
$$

When the ranking of the objects is compared, $\bar\beta$ is the same for all objects and does not affect it. The error is $\delta_s = \bar\gamma_{s\cdot} + \bar\varepsilon_{s\cdot\cdot}$, and the relative error variance is

$$
\sigma^2_\delta = \frac{\sigma^2_{st}}{n} + \frac{\sigma^2_\varepsilon}{nk} .
$$

When what matters is the score itself, $\bar\beta$ is error as well, and the absolute error variance is

$$
\sigma^2_\Delta = \sigma^2_\delta + \frac{\sigma^2_t}{n} .
$$

The two coefficients are defined as

$$
E\rho^2 = \frac{\sigma^2_s}{\sigma^2_s + \sigma^2_\delta} ,\qquad
\Phi = \frac{\sigma^2_s}{\sigma^2_s + \sigma^2_\Delta} .
$$ {#eq-c16-coef}

The coefficient $E\rho^2$ is @eq-c04-rel-agent of [@sec-validity]. Imagine repeating the whole measurement independently, with another set of tasks of the same kind and new trials: $E\rho^2$ approximates the correlation between the two rankings. The other coefficient, $\Phi$, answers how close the score itself is to the universe score, and it has a meaning for a single system too.

The general rule is as follows [@brennan2001generalizability]. For any combination of facets and for each variance component $\sigma^2_\alpha$, let $d_\alpha$ be the product of the sample sizes of the facets in $\alpha$ other than the object of measurement:

- $\alpha$ contains only the object of measurement: it enters the universe score variance $\tau$;
- $\alpha$ contains the object of measurement and at least one random facet: $\sigma^2_\alpha / d_\alpha$ enters both $\sigma^2_\delta$ and $\sigma^2_\Delta$;
- $\alpha$ does not contain the object of measurement but contains at least one random facet: $\sigma^2_\alpha / d_\alpha$ enters only $\sigma^2_\Delta$.

The facets inside which a facet is nested also count in $d_\alpha$. The trial component $\sigma^2_\varepsilon$ has the subscript $r{:}st$, which apart from the object of measurement contains $t$ and $r$, so $d = nk$.

#### Fixed facets {#sec-variance-fixed}

That a facet is fixed means that the conclusion is only about the few values in the data and is not extended to other values of the same kind. The rule becomes:

- $\alpha$ contains the object of measurement and all its other subscripts are fixed facets: $\sigma^2_\alpha / d_\alpha$ enters the universe score variance;
- $\alpha$ does not contain the object of measurement and all its subscripts are fixed facets: it enters none of the terms.

The rest is unchanged. Take the design model $m$ × harness $h$ × task $t$ as the example. For ranking models with the harness random,

$$
\begin{aligned}
\tau &= \sigma^2_m ,\\
\sigma^2_\delta &= \frac{\sigma^2_{mh}}{n_h} + \frac{\sigma^2_{mt}}{n} + \frac{\sigma^2_{mht}}{n_h n} + \frac{\sigma^2_\varepsilon}{n_h n k} ;
\end{aligned}
$$

With the harness fixed, $\sigma^2_{mh}/n_h$ moves from the error to $\tau$:

$$
\tau = \sigma^2_m + \frac{\sigma^2_{mh}}{n_h} .
$$

With the harness random, the limit as $n \to \infty$ is $\sigma^2_m / (\sigma^2_m + \sigma^2_{mh}/n_h)$, which does not depend on the number of tasks. This is the plateau in @fig-c04-tasks. The estimates for the coding project (simulated data) are $\hat\sigma^2_m = 0.0005$ and $\hat\sigma^2_{mh} = 0.0106$, so with two harnesses the limit is about 0.09. With the harness fixed, $E\rho^2 = 0.93$. Fixed or random is a choice about the conclusion, and it may not be made after looking at the data. First write down what the conclusion is about, and then choose accordingly.

#### Nesting: shared seeds {#sec-variance-nested}

The seeds of the travel, long-running business, and robot projects are shared between systems: seed $r$ of task $t$ is the same for all systems. The seed $r$ is then nested within the task and crossed with the systems, and the model becomes

$$
Y_{str} = \mu + \tau_s + \beta_t + \gamma_{st} + \eta_{r:t} + \varepsilon_{sr:t} ,
$$

where $\eta_{r:t}$ is the effect of the seed within the task (variance $\sigma^2_{r:t}$), and $\varepsilon_{sr:t}$ is the difference between systems on the same seed together with the remaining randomness. The seed effect $\eta_{r:t}$ does not contain the object of measurement, so by the rule above it enters only the absolute error. When systems are compared, the part of the fluctuation that comes from the shared seed cancels out.

The same data can also be analyzed with trials nested within system × task. Then $\sigma^2_{r:t}$ and $\sigma^2_{sr:t}$ merge into one trial component, and the interaction term loses $\sigma^2_{r:t}/k$. The reason is that shared seeds cancel out in the system × task contrasts but vary within a cell, so $\mathbb{E}[M_{st}] = \sigma^2_{sr:t} + k\sigma^2_{st}$ and $\mathbb{E}[M_\varepsilon] = \sigma^2_{r:t} + \sigma^2_{sr:t}$.

The two analyses give the same $\sigma^2_\delta$, and therefore the same coefficient. In the travel project $E\rho^2$ is 0.679 in both, while the interaction term is 0.0087 in the analysis with nested trials and 0.0096 in the analysis with seeds (simulated data). The difference shows in the decision study. The analysis with nested trials puts the variance of the seeds into the trial component and subtracts it from the interaction. Once the number of shared seeds per task changes, its prediction of $\sigma^2_\delta$ is wrong.

#### Decision studies {#sec-variance-dstudy}

A generalizability study (G study) estimates the variance components. A decision study (D study) takes these components, puts in the sample sizes one has in mind, $n'$, $k'$, and $n_h'$, and computes the coefficients again by @eq-c16-coef. When the task is the only facet that changes, it reduces to the Spearman-Brown formula of [@sec-validity]. The number of tasks needed to reach a target $E\rho^{2*}$ follows from solving @eq-c16-coef for $n$:

$$
n = \frac{E\rho^{2*}}{1 - E\rho^{2*}} \cdot \frac{\sigma^2_{st} + \sigma^2_\varepsilon / k}{\sigma^2_s} .
$$

For the coding project with $k = 5$ and a target of 0.9, $n = 9 \times (0.0128 + 0.0307) / 0.0088 \approx 45$; with $k = 1$, $n = 9 \times 0.166 / 0.0088 \approx 170$ (simulated data). These are point estimates. When the intervals of the components are wide, the interval of the number of tasks needed is just as wide, and this is what the band in @fig-c16-dstudy draws.

A decision study assumes that the tasks, trials, and harnesses to be added come from the same population as the existing ones. With another kind of task, the variance components themselves change, and the G study has to be done again.

#### Missing trials {#sec-variance-missing}

Once trials with infrastructure errors are left out, the numbers of trials in the cells, $k_{st}$, are no longer equal, and the formulas above cannot be used directly. To correct for this, `variance.py` uses the method of unweighted means:

1. Fill in the missing trials with the average of the cell, which gives a balanced array;
2. Change the degrees of freedom at the level of trials to the actual $\sum_{st}(k_{st} - 1)$, so that $M_\varepsilon$ is still an unbiased estimate of the variance within cells;
3. In the expected mean squares of the upper levels, change the coefficient of $\sigma^2_\varepsilon$ from 1 to $k \cdot \overline{1/k_{st}}$, that is, $k$ times the average of $1/k_{st}$ over the cells.

The reason for step 3 is that the trial error variance of a cell average $\bar Y_{st\cdot}$ is $\sigma^2_\varepsilon / k_{st}$. After the cell averages have been filled in, the part of the upper mean squares that comes from the trials has expectation $\sigma^2_\varepsilon$ times $k \cdot \overline{1/k_{st}}$, and not $\sigma^2_\varepsilon$. Doing only step 1 and computing as usual amounts to pretending that the filled-in values are independent trials as well. Then $M_\varepsilon$ is too small, and the estimate of the interaction, $(M_{st} - M_\varepsilon)/k$, is too large.

How much too large was checked by simulation. Trials were drawn again and those at the positions of the 83 interrupted trials (4.6%) of the companion coding data were removed. Filling in without correcting makes the interaction too large by about 30% on average, and with the correction it is too large by about 3%. When the variances of the cells are equal the correction is unbiased. The remaining 3% comes from the missing positions falling slightly more often in cells where $p(1-p)$ is large. A check in `test_recovery.py` confirms that the corrected estimate is close to the true value and that the one with filling in only is clearly too large.

When many trials are missing, or when being missing is related to the result (for example, timeouts only on hard tasks), this correction is not enough either. It then takes the likelihood methods mentioned below, or a return to the rule itself: fix and redo.

#### Intervals {#sec-variance-intervals}

The standard error of @eq-c16-se is useless when the degrees of freedom are few. With only 6 systems, the lower end of $\hat\sigma^2_s \pm 2\,\mathrm{SE}$ is often negative, while the actual distribution is strongly skewed to the right. The script `variance.py` uses Weerahandi's generalized confidence interval [@weerahandi1993generalized]. Under the assumption of normality $f_j M_j / \mathbb{E}[M_j] \sim \chi^2_{f_j}$, so

$$
\mathbb{E}[M_j] \;\overset{d}{=}\; \frac{f_j\, m_j}{\chi^2_{f_j}} ,
$$

where $m_j$ is the observed mean square. The interval is computed as follows:

1. Draw each $\chi^2_{f_j}$ independently from its own chi-square distribution, and compute a variance component by the linear combination of @eq-c16-est (a negative one is recorded as 0).
2. Repeat this several thousand times and take the 2.5% and 97.5% quantiles; this is the interval of the component.
3. For each draw, compute the coefficient by @eq-c16-coef; this gives the interval of the coefficient.

In repeated simulations under the normal model, the coverage of the intervals of the system, task, interaction, and trial components is between 92% and 96%. A check in `test_recovery.py` confirms with the same simulation that the coverage is not below 90%.

For binary outcomes there are two points to note. First, the assumption of normality does not hold. But the averages of tasks and cells are approximately normal, and in simulations the intervals of the system, task, and interaction components still come close to the nominal coverage. Second, the trial component is the average of $p(1-p)$ over these cells and changes with the tasks that happen to be drawn. Its interval reflects only repeated measurement on the same cells, and is too narrow for another set of tasks. In a simulation with 6 systems and 60 tasks, its coverage is only about 76%. Fortunately the estimate of the trial component is precise to begin with, and this deviation rarely affects a conclusion.

#### Mixed-effects models for binary outcomes {#sec-variance-glmm}

The analysis above treats 0 and 1 as continuous numbers, and the variance components are on the scale of the success rate. Another approach regards each trial as whether a latent continuous quantity crosses a threshold:

$$
\operatorname{logit} \Pr(Y_{str} = 1) = \mu + \tau_s + \beta_t + \gamma_{st} ,
$$

with each effect following a normal distribution. This is a logistic mixed-effects model, one of the generalized linear mixed models (GLMM). Its variance components are on the log-odds scale and are not compressed when the success rate is close to 0 or 1. The price is that the level of trials has no variance component that can be estimated. In terms of the latent variable, the variance of the logistic distribution is $\pi^2/3 \approx 3.29$. This is used as the variance at the level of trials when the shares of the components are compared [@nakagawa2010repeatability].

The random effects in the likelihood have to be integrated out, and there is no closed form. Breslow and Clayton discussed the Laplace approximation and penalized quasi-likelihood in 1993 [@breslow1993approximate]; lme4 in R uses the Laplace approximation or adaptive Gauss-Hermite quadrature [@bates2015fitting].

The companion `glmm.py` follows the approach of lme4 and implements maximum likelihood with the Laplace approximation in numpy. It writes each random effect as a standard normal times its own standard deviation, and finds the mode by Newton iteration for given standard deviations. It then approximates the marginal likelihood at the mode, and optimizes numerically over the standard deviations.

The figures here are for the coding project (`variance.py data/coding --logit --lang en`, the agent alone, simulated data). The variance on the log-odds scale is about 2.71 for tasks, 0.30 for systems (standard error about 0.2), and 0.24 for the interaction of system and task. With $\pi^2/3$ at the level of trials, the generalizability coefficient on the latent scale is about 0.95, higher than the 0.92 on the scale of the success rate.

The main reason it is higher is not the scale: it treats the latent continuous propensity as an observed quantity. Each trial records only 0 or 1 and carries less information than that continuous quantity, yet the error counts only the $\pi^2/3$ of the continuous quantity. So it is the reliability of the average latent propensity and not of the observed success rate. To say how reliable the ranking by success rate is, use the 0.92 on the scale of the success rate [@nakagawa2010repeatability].

Repeated simulation (8 systems, 80 tasks, 40 times for each setting) shows that the Laplace approximation recovers the variances of systems and tasks. But it underestimates the interaction when there are only a few trials per cell. For an interaction with a true value of 0.25, the average estimate is about 0.18 with 5 trials per cell. With 20 per cell it is about 0.24, close to the true value. The first two are checked in `test_recovery.py`; for the interaction it requires only that it is neither zero nor too large.

When should each be used?

- When most success rates lie between 20% and 80% and the data are roughly balanced, use the analysis of variance on the scale of the success rate. It is simple and transparent, and its coefficients can be read directly as how reliable the ranking is. The numbers in this chapter all use it.
- Use a mixed-effects model when success rates are close to 0 or 1, or when the numbers of trials per cell differ greatly. Use it also when features of the tasks and of the systems are to go into the model as covariates.

The analysis of agent leaderboards by Hardy et al. uses a mixed-effects model: a Bayesian Bernoulli-logit mixed model, with $\pi^2/3$ of the logistic distribution at the level of trials. Their data have few repeated trials of the same model, task, and harness, and the three-way interaction cannot be separated from this level [@hardy2026agent]. The reliability figures cited in [@sec-validity] come from there. The difficulty of the tasks and the ability of the systems can also be put into one model and estimated jointly; that is the item response theory of [@sec-items].

#### Other methods of estimation {#sec-variance-other}

When the data are unbalanced, the estimates of the analysis of variance are not unique. Restricted maximum likelihood (REML) is the more general approach; on balanced data, when all the estimates are positive, it gives the same estimates as the analysis of variance. Bayesian fitting gives the posterior distribution of the components and is more natural than the generalized confidence interval with small samples. The price is that a prior has to be chosen, and for facets with only two or three levels the prior has a large influence on the result. For multivariate generalizability theory, which analyzes several scores at once (for example success rate and cost), see the second half of Brennan's book.
:::

## Design exercises {#sec-variance-exercises .unnumbered}

::: {.exercise #exr-c16-1 title="Design a set of repeated experiments for your project"}
Design a set of repeated experiments for the project you chose that estimates how much variance at least three sources each account for. Then go back to the data recorded in the exercise of [@sec-environments] and judge whether the difference seen there exceeds the noise.

1. Choose the sources. Besides tasks and trials, choose at least one more: repeated grading by a judge model, shared seeds, simulated users, experts, the resource configuration, or the time of day of the evaluation run. Write down whether each source is crossed with the systems or nested, and which facets are treated as fixed. Give the reason: whether the conclusion is about fixed systems or about models.
2. Do the trials. The coding project keeps the 2 resource configurations × 20 tasks × 3 trials of the exercise of [@sec-environments]. In addition, do another 20 × 3 with the standard configuration at another time of day, as the third source. For example, do one set on a weekday afternoon and the other in the early hours of the morning. For the other projects, see [@sec-app-exercises-c16-1] in [@sec-app-exercises]. Record infrastructure errors separately by cause, and redo those that can be redone.
3. Decompose. Arrange the results in the same format as the companion `trials.csv`, run `variance.py`, and read each component and its 95% interval. Compute the interrupted trials in both ways: timeouts and out-of-memory counted as failures, or all left out. API rate limits and simulator errors are always left out.
4. Answer the question that [@sec-environments] left. Pair task by task and compute the difference between the two conditions and its 95% interval. Compare it with "How small a difference between conditions can be resolved" in the output of `variance.py`. Write down the conclusion: it exceeds the noise, it does not, or this set of data cannot resolve it. When the two ways of counting give different conclusions, state which premise the conclusion depends on.
5. Write one sentence of advice based on a decision study: in the next evaluation, should additional money go to tasks, to trials, or to another source?

An alternative that uses the companion simulated data:

```
python3 code/stats/variance.py data/coding --design resource --systems M1-H1 --first 20 --lang en
python3 code/stats/variance.py data/robot --design physics --systems P3 --lang en
python3 code/stats/variance.py data/coding --design run --systems M1-H1 --max-trials 3 --lang en
```

The first two use the data of the exercise of [@sec-environments], the first 3 trials of each. These are the first 20 tasks of `M1-H1` in the coding project and the 15 tasks of `P3` in the robot project. The third treats three trials of the same system as three evaluation runs. In the data of the travel, long-running business, and open-ended research projects, `--design seed`, `--design judge`, `--design expert`, and `--design user` can be used to estimate the corresponding sources.

Scale and estimate: the coding project keeps the existing 120 trials and does another 60, about 6 million to 60 million tokens and about 3 to 30 hours in sequence. The analysis takes about 2 hours. With the companion data no agent is run and no tokens are spent, and it takes about 1 to 2 hours.
:::

::: {.exercise #exr-c16-2 title="Objects of measurement and raters on simulated data"}
Run on the companion simulated data:

```
python3 code/stats/variance.py data/coding --design model --lang en
python3 code/stats/variance.py data/coding --design model --fixed harness --lang en
python3 code/stats/variance.py data/travel --design judge --lang en
python3 code/stats/variance.py data/research --design expert --lang en
python3 code/stats/variance.py data/coding --logit --lang en
```

`--design model` and `--logit` each print one group of results for each of the two ways of counting interrupted trials; the questions below all read the group "all interrupted trials left out".

1. Compare the generalizability coefficients of the first two commands. Use the rules of the advanced section to explain which component moved from the error into the universe score. Then write one sentence for each of the two coefficients on what kind of conclusion it supports.
2. How is the "regrading" term of the third command related to the agreement between repeated gradings in the travel project reported in [@sec-model-grading]? Estimate in the manner of a decision study which helps Eρ² more: having the judge model grade each trial twice and taking the average, or doing one more trial per task.
3. In the fourth command, why does the severity of the experts lower only Φ and not Eρ²? Suppose the two experts each graded half of the systems. Write down which term rater severity would then enter, and estimate how much larger it would make the differences between systems look.
4. The fifth command gives the components on the log-odds scale. Why is the task variance there much larger than the 0.078 on the scale of the success rate? The generalizability coefficient on the latent scale is higher than that on the scale of the success rate; what does it measure, and can it be used to say how reliable the ranking by success rate is?

Scale and estimate: with the companion data no agent is run and no tokens are spent; it takes about 1 hour.
:::

## Further reading {#sec-variance-reading .unnumbered}

- @brennan2001generalizability: The standard reference on generalizability theory, with systematic derivations and examples of crossed and nested designs, fixed facets, G studies and decision studies, the two errors, and the two coefficients.
- @cronbach1972dependability: The founding work of generalizability theory, which introduced facets, the universe score, and the distinction between G studies and decision studies.
- @searle1992variance: The general theory of estimating variance components, including expected mean squares, unbalanced data, restricted maximum likelihood, and intervals.
- @anthropic2026quantifying: How the resource configuration changes the scores of coding benchmarks for agents, and their recommendations for setting and reporting resources.
- @anthropic2025postmortem: A postmortem of problems in the serving stack that changed the quality of a model under the same name, and why the evaluations of the time did not find them.
- @hardy2026agent: Analyzes the reliability of agent leaderboards with a Bernoulli-logit mixed model, and shows how the object of measurement determines the reliability.
- @kressgazit2024robot: Practical recommendations for evaluating robot policies: initial conditions, blinding of the evaluators, alternating A and B, and what to report.
- @nakagawa2010repeatability: How the repeatability (intraclass correlation) of binary and count data is estimated on the original scale and on the latent scale, and several ways of computing intervals.
