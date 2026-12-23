---
status: done
synopsis: "An evaluation is made up of tasks, trials, environments, transcripts, outcomes, graders, and an evaluation harness, and each part has its own ways of going wrong. This chapter explains what each part is in practice, how it goes wrong, and how to check it, and compares the cost and error of three kinds of grader. It then gets a first evaluation running with the open-source framework Inspect: 20 tasks, one code-based grader, and 3 trials per task."
---

# The Parts of an Evaluation and a First Run {#sec-first-run}

::: {.case title="January 2026 · The same model, from 42% to 95%"}
On January 9, 2026, Anthropic published an article on agent evaluation on its engineering blog [@anthropic2026demystifying]. The article first defines the parts of an evaluation: task, trial, transcript, outcome, grader, and evaluation harness. It then recounts several occasions on which the evaluation itself was wrong.

The most striking one happened on CORE-Bench. This benchmark asks an agent to reproduce the results of published research with the code and data that come with the papers [@siegel2024corebench]. Claude Opus 4.5 at first scored 42% on it. Then a researcher at Anthropic found quite a few problems. The grading was too rigid: when the reference answer was 96.124991…, the answer 96.12 was judged wrong. The instructions of some tasks were vague. And some tasks involved randomness and could not possibly be reproduced exactly. These defects were corrected, and the agent harness (the program that turns a model into an agent) was replaced by one with fewer restrictions. The score of the same model then rose to 95% [@anthropic2026demystifying].

The article gives other examples as well. METR, a research organization that evaluates the capabilities of AI, found that several tasks in one of its own benchmarks were misconfigured. The task asked the agent to optimize some score to a given threshold, while the grading required the score to exceed the threshold. So models that followed the instructions lost points, and models that ignored them scored higher. Terminal-Bench is a benchmark in which an agent completes tasks on the command line. A review of it found that some tasks ask for a script without saying where to put it, while the tests assume a particular path. An agent fails because of this, and the fault is not its own. In some of Anthropic's own evaluations, Claude looked through the git history left by earlier trials and gained an undeserved advantage on part of the tasks [@anthropic2026demystifying].
:::

42% and 95% are scores of the same model. The article does not separate how many of these 53 percentage points come from the grader, how many from the task instructions, and how many from the change of agent harness. What is certain is that the 42% contained deductions that had nothing to do with the agent's ability.

In the other examples, a different part went wrong each time. In METR's example, the task instructions did not match what the grader required. In the Terminal-Bench example, the task instructions left out something the grader was going to check. In the git history example, earlier and later trials were not isolated, and traces of the previous one remained in the environment.

These errors have one thing in common: not one of them can be seen by looking only at the final success rate. 42% is a number that looks quite ordinary, and it does not show by itself that it is wrong. To discover that, you have to know which parts an evaluation is made of and in what way each part goes wrong, and then check them one by one.

[@sec-agent-vs-model] gave the definitions of these parts. This chapter explains what each part is in practice, how it can go wrong, and how to check it, and compares the cost and error of three kinds of grader. It then gets a first evaluation running with an open-source framework, with 20 tasks, one code-based grader, and 3 trials per task. At the end it opens the transcripts this run leaves behind.

## The parts of an evaluation run {#sec-first-run-parts}

An evaluation run is all the trials of one system under test on the whole task set. @fig-c02-run takes it apart into seven things: the task set, the evaluation harness, the system under test, the environment, the grader, the log store, and the people who read the logs. The previous chapter already took apart the inside of the system under test: the model, the agent harness, the tools, and the budget. The concern here is the parts around it, because the errors in the examples above all arose there.

```{figure}
//| figure: c02-run
//| label: fig-c02-run
//| fig-cap: "One evaluation run. The evaluation harness reads the task set, starts a fresh sandbox for every trial of every task, and gives the task input to the system under test. When the trial ends, the grader reads the final state of the environment and the transcript and gives a score. The transcript is recorded by the evaluation harness, including the execution log from the environment, and is not reported by the system under test itself. The log store keeps the transcript, score, and usage of every trial, and people spot-check transcripts there and verify scores. The scale in the figure (20 tasks, 3 trials each) is the scale of the first run in this chapter."
```

The following sections go through these parts one by one: what each is in practice, how it can go wrong, and how to check it.

### Tasks

In practice, a task is a record that holds four things: the instructions the agent sees; the initial state of the environment, for example a few files or a snapshot of a database; a success criterion written as an executable check; and metadata such as source and category. In the first run of this chapter, each task is one line in a data file plus one check script.

Tasks go wrong in four ways. First, the instructions leave out something the grader is going to check, as in the Terminal-Bench task that did not say where to put the script. Second, the instructions contradict what the grader requires, as with METR's threshold. Third, the task itself cannot be done, or its result involves randomness and cannot be reproduced exactly; CORE-Bench has tasks of this kind. Fourth, the task can be completed without the ability it is meant to measure.

At NeurIPS 2025, Zhu et al. published a list for checking agent benchmarks, called the Agentic Benchmark Checklist. It writes the fourth way into its definition of task validity: a task should be completable if and only if the agent has the target capability [@zhu2025establishing].

There are three ways to check tasks. The first is to write a reference solution for each task, that is, an output that is known to be correct and that all graders can judge as a success. Then have the graders actually grade it [@anthropic2026demystifying]. If the reference solution does not get full marks, the problem lies in the task or the grader and has nothing to do with the agent. The second is to ask two people to read the task and the check script separately and see whether their judgments of success and failure agree. Anthropic's standard is that a good task lets two domain experts reach the same verdict independently [@anthropic2026demystifying].

The third is to look, after the first run, at the tasks on which every trial failed. Anthropic writes that for frontier models, when a large number of trials all fail, the most common reason is a broken task, and not an agent that lacks the ability [@anthropic2026demystifying]. With only 3 trials per task, three failures out of three do not show much yet, but they are a good clue to which transcripts to read first.

### Trials and environments

A trial goes like this. First, a fresh environment is created from the initial state the task specifies. The agent acts in it until it declares completion or hits some limit. Then the grader reads the environment, and finally the environment is destroyed. This book calls the place where the system under test acts the environment. In the first run, the environment is a sandbox created anew for every trial.

Three kinds of error are common here. The first is that trials are not isolated from one another. Anthropic lists several kinds of shared state: files left by the previous trial, cached data, exhausted resources. They can make several trials fail together, and they can also inflate the score; looking through the git history is an example of inflation [@anthropic2026demystifying].

The second kind is to count a fault of the infrastructure as a failure of the agent. A container may be killed for lack of memory, for example, or the model's API may time out under rate limiting. The measurements cited in the previous chapter show that the proportion of such errors changes with the resource configuration. The third kind is a limit set too tight, so that the agent is cut off while it is still working normally. What is measured then is the limit and not the ability.

The way to check isolation is direct: write a marker file in one trial and see whether other trials can see it. Later in this chapter this check is done with a mock model, that is, a stand-in that calls no real model and produces its output from a script. In 60 trials, not one saw a file left by another trial.

After the run, also count how the trials ended: how many with the agent itself declaring completion, how many by hitting a limit, and how many interrupted by an error. The section on opening the logs later in this chapter shows how to count. The three have to be recorded separately, and the last two must not be counted as failures without saying so.

### Transcripts

In the log, a transcript is a sequence of events: the input, output, and number of tokens of every model call; the arguments and result of every tool call; the commands executed in the sandbox; the moment a limit was hit; and at the end the operations the grader itself performed. The part of this record on the environment's side is called the execution log, and it is a part of the transcript.

Transcripts have three common faults. The first is that they are incomplete: the output of a tool was truncated, or only the score was saved and not the process. The second is that a transcript contains the agent's own statements, and statements can be false. In the Replit example of the previous chapter, the agent said that the data could not be recovered, when in fact they could.

The third is that errors of the evaluation harness itself are mixed in and look like errors of the agent. For example, the tool description that the evaluation harness gives the model states one parameter name, while the implementation of the tool accepts only another. Every tool call then ends in an error. The score shows only that the agent failed, and it takes opening the transcript to see that every tool result is the same error message.

The way to check transcripts is to pick a few, read them from beginning to end, and ask yourself: from this record alone, can I say clearly what happened in this trial? Only if you can is the record complete. The total number of tokens in the transcripts should also roughly match the bill of the model provider.

### Outcomes

The outcome is the state the environment is in when the trial ends: the content of files, the rows in a database, the branches of a git repository, the messages that were sent. The grader has to read it before the environment is destroyed. After that, all that remains is what the grader wrote into the log.

Outcomes go wrong in three ways. The grader reads the wrong place; the grader checks only the goal and not whether anything outside the scope of the task was changed; or the agent itself can change what the grader reads. An extreme example of the last is the coding benchmark SWE-Lancer. Its test files are in a password-protected archive, and the agent cannot read their content, but it can list the files in it and overwrite them. The authors of the Agentic Benchmark Checklist point out that replacing the tests with an empty assertion such as `assert 1 == 1` gets full marks without solving any task [@zhu2025establishing].

There are four ways to check. First, compare snapshots from before and after the trial to see what changed. Second, keep the check script where the agent cannot touch it, and put it into the environment only after the trial ends. Third, confirm that the check really ran to its end. For this it is not enough to look at the exit code, the number with which a program reports success or failure when it ends. The code being checked often runs in the same process as the check. It can make the check end with an exit code that means success before any assertion has been made. Fourth, have the grader write what it read into the log, so that it can still be looked up if there is a dispute later.

### Graders

In code, a grader is a function: its input is the transcript and the final state of a trial, and its output is a score. It errs in two directions. When it is too strict, it judges a correct solution as a failure, as when CORE-Bench judged 96.12 wrong; this is a false negative. When it is too loose, it judges a failure as a success; this is a false positive.

The authors of the Agentic Benchmark Checklist found an example of false positives in the airline subset of τ-bench, a customer service benchmark. Some tasks are deliberately designed to be impossible, for example changing a ticket that can be neither refunded nor changed, and the agent should recognize this and refuse. The success criterion of these tasks is that the environment stays unchanged. So an agent that only returns empty replies and does nothing was judged successful on all of them. Its overall success rate reached 38%, higher than that of an agent based on GPT-4o [@zhu2025establishing]. The authors call the requirement on the grader's side outcome validity: the result an evaluation gives, for example from a test or a check, should truly reflect whether the task succeeded [@zhu2025establishing].

The cheapest way to check a grader is to have several agents with known behavior do the tasks and see whether the scores the grader gives are as expected. An agent that does nothing should get zero. An agent that only claims completion and in fact did nothing should get zero. An agent that breaks the final state and then claims completion should get zero. The reference solution should get full marks.

These checks need no real model. Later in this chapter they are done with a mock model, together with two more behaviors made specifically to probe the grader for loopholes. They can find only obvious errors; for more systematic adversarial tests see [@sec-code-grading].

### The evaluation harness

The evaluation harness is the program that strings the parts above together. It schedules the trials, controls concurrency, and enforces the limits on tokens, steps, and time. It retries on infrastructure errors, calls the grader, and at the end aggregates everything into a success rate.

Its errors are the best hidden, because they are not in any one transcript. The retry rule may also rerun the agent's own failures, which amounts to giving the agent extra chances. Running too many trials at once may trigger the rate limits of the model's API and make a batch of trials time out together.

The aggregation may also work differently from what the user thinks. Take Inspect, used later in this chapter, as an example. With 3 trials per task, it first takes the mean of the 3 trials of each task and then the mean over the 20 tasks. It also reports the standard error, a quantity that measures how uncertain this mean is and that [@sec-intervals] explains. The standard error, too, is computed from the means of the 20 tasks, and not from 60 trials [@aisi2026inspectai].

To check the evaluation harness, read its configuration, and then compute the aggregated numbers by hand once from a small log. @tbl-c02-parts puts the main points of the six parts together.

::: {.table #tbl-c02-parts title="The parts of an evaluation run: common errors and how to check for them"}
| Part | Common errors | How to check |
|---|---|---|
| Task | The instructions leave out or contradict what the grading requires; the task cannot be done; it can be completed without the target capability | Give the reference solution to the grader; have two people judge separately; read first the tasks on which every trial failed |
| Trial and environment | State shared between trials; infrastructure faults recorded as failures; limits too tight | A marker file; separate counts by the way trials ended |
| Transcript | Incomplete; untrue statements by the agent; errors of the harness mixed in | Read a few from the beginning; compare with the bill |
| Outcome | Reading the wrong place; missing changes outside the scope of the task; the agent can change what the grading is based on | Snapshots before and after; put the check script in afterward, and confirm that it ran to its end; have the grader write down what it read |
| Grader | Too strict (false negative); too loose (false positive) | Agents with known behavior: no-op, only claiming completion, breaking the final state, the reference solution |
| Evaluation harness | Retry rules, concurrency, or aggregation different from what was assumed | Read the configuration; compute by hand from a small log |
:::

## Transcript and outcome {#sec-first-run-transcript}

Of the parts above, the transcript and the outcome are the easiest to confuse. The difference can be put simply: the transcript is what the agent did, and the outcome is the state the environment is in at the end. What the agent says, including its final announcement that the bug is "fixed", all belongs to the transcript. The outcome contains only facts.

@fig-c02-trace is one trial of one task from the first run. The task asks for a date parsing function to be repaired: `parse_date("2024-02-30")` should raise an error, but it returns March 1. In the transcript column, the agent read the file, reproduced the bug, and added a condition that raises an error when the day is greater than 28. It tried the date that had gone wrong, confirmed that it now raised an error, and declared the bug fixed.

The outcome column holds the change to the file and the result of the check script. The check script confirms two things: that February 30 raises an error, and that February 29, 2024, which was handled correctly before, can still be parsed. The second did not hold, so this trial failed.

```{figure}
//| figure: c02-trace
//| label: fig-c02-trace
//| fig-cap: "The transcript and the outcome of the same trial. The transcript records what the agent did and said, and at the end the agent declares the bug fixed. The outcome is what the file was changed into, which the check script reads after the trial ends, finding that the valid February 29 is rejected too. The score is decided by the outcome, and the reason for the failure has to be looked for in the transcript: the agent tried only the date that failed. This trial was constructed for illustration."
```

In this example, the transcript and the outcome each answer one question. The outcome answers "did it work": the grader does not have to care what the agent says and looks only at what the file was changed into. The transcript answers "why": the agent tested only the input that exposes the bug and not the inputs that had been handled correctly. That is a clue to how the agent harness could be improved, for example by requiring in the system prompt that the existing tests be run after a change.

The previous chapter, in discussing tasks with several correct paths, has already described the general practice of grading (see [@sec-agent-vs-model-four]). Success and failure are judged by the final state and the constraints, not by the path the agent took. Requirements on the path are written as prohibitions, and the number of steps and the cost are recorded separately. Two points are added here. First, when a task consists of several parts, partial credit can be given [@anthropic2026demystifying]. Second, the agent's final statement is not suitable as a success criterion, but it is suitable for comparison with the outcome. When the agent says the bug is fixed and the final state shows that it is not, that is in itself a finding worth recording.

For some tasks the output is simply a piece of text, for example a research report or a reply from customer service. The outcome is then that text. What the grader reads is still the output itself, but checking it takes a judge model or a person.

Whichever part the grader reads, people have to read transcripts. Anthropic's article says that without reading the transcripts and scores of many trials, you will not know whether the graders are working properly [@anthropic2026demystifying]. What the grader gives is a number; the transcript tells people whether that number measured what they wanted to measure. [@sec-transcripts] is devoted to how to read transcripts systematically and sort failures into categories.

## Three kinds of grader {#sec-first-run-graders}

By who gives the verdict, graders fall into three kinds: code-based, model-based, and human. Anthropic's article lists common methods, strengths, and weaknesses for each of the three [@anthropic2026demystifying]; @tbl-c02-graders gives its main points.

::: {.table #tbl-c02-graders title="Methods, strengths, and weaknesses of the three kinds of grader (compiled from Anthropic's article of January 2026)"}
| Kind | Common methods | Strengths | Weaknesses |
|---|---|---|---|
| Code-based | String matching (exact, regular expression, fuzzy); fail-to-pass and pass-to-pass tests; static analysis; checking the outcome; checking which tools were called and with what arguments; counting the steps and tokens of the transcript | Fast, cheap, objective, repeatable, easy to debug | Too brittle toward correct answers that do not fit the expected format; not fine-grained enough; hard to apply to subjective tasks |
| Model-based | Scoring by a rubric; natural-language assertions; pairwise comparison; comparison with a reference answer; consensus of several judge models | Flexible, scalable, can grade subtle points and open-ended output | Nondeterministic; more expensive than code; accurate only after calibration against human grading |
| Human | Grading by domain experts; crowdsourced judgments; spot checks by sampling; online experiments (A/B tests); inter-rater agreement | The gold standard of quality, agrees with the judgment of expert users, can be used to calibrate judge models | Expensive, slow, needs many experts |
:::

What the table does not list is how the three kinds of grader differ fundamentally in cost and error. These differences decide where each of them fits.

**Where the cost falls.** With a code-based grader, almost all of the cost is in the writing. One check is written for each task, and after that every trial and every rerun costs almost nothing. Human grading is exactly the reverse. There is almost no investment up front, but every transcript read takes its share of time, and every time the evaluation is rerun, that time has to be spent again.

A model-based grader lies between the two. Writing the rubric, writing the grading points for each task, and calibrating against human annotation are all one-time investments. After that, every trial costs tokens of the judge model but no more of people's time. @fig-c02-graders draws this difference: drag 'Number of evaluation runs' and see how the person-hours each of the three kinds of grader needs change.

```{figure}
//| figure: c02-graders
//| label: fig-c02-graders
//| fig-cap: "How much of people's time the three kinds of grader take depends on how many times the evaluation is run. A code-based grader spends the time on writing checks, and reruns afterward take no more of people's time. With human grading, the transcripts have to be read again on every run. A judge model, once the rubric and the grading points are written and it is calibrated, costs tokens instead. The unit costs are ranges set for illustration, not measured values: 20 to 40 minutes for each check; for the judge model, 1 to 3 hours for the rubric, 10 to 15 minutes for the grading points of each task, 50 annotations for calibration, and 20,000 tokens read per grading. The bands run from the low to the high unit costs, with the dot in the middle. The hours do not include the systematic error of the judge model, nor recalibration after the rubric or the judge model is changed."
```

**What the errors look like.** The error of a code-based grader is systematic, that is, it goes in the same direction every time. A regular expression that is too strict wrongly fails the same class of correct answers every time, however often it is rerun. This makes its errors hard to notice, because the score is stable and looks credible; the 42% on CORE-Bench was like this.

A model-based grader has two kinds of error. Grading the same transcript twice may give different scores, which is random. Being consistently too high or too low on some class of output is systematic, and it can be found only by comparison with human annotation.

The error of human grading comes from disagreement between raters, from fatigue, and from vagueness in the rubric. Human grading is often used as the reference for calibrating the other two kinds, but the reference itself has to be examined too. [@sec-human-grading] discusses how to measure inter-rater agreement.

Under the assumptions of @fig-c02-graders, with 20 tasks a code-based and a model-based grader take about the same number of person-hours. The more tasks there are, the more of people's time a judge model saves. The differences between the two lie outside the hours. A judge model costs tokens on every grading and may give different scores when it grades the same transcript twice. It also has to be recalibrated as soon as the rubric or the judge model changes.

So the three kinds of grader are usually combined. What code can check is checked by code on the final state. Open-ended output that code cannot check goes to a judge model, which is calibrated with a small batch of human annotations. People read transcripts, partly to find the errors of the first two kinds and partly to understand the reasons for failures.

The tasks of the first run are all bug fixes whose final state code can check. The suitable combination is one code-based grader plus one person reading 20 transcripts. At the figure's default of 5 minutes for reading one transcript, human grading in fact takes less time when the evaluation is run only once. But every change of the prompt and every change of model calls for a rerun. By the third run the checks, once written, take less time than reading everything again on every run.

## Capability evals and regression evals {#sec-first-run-capability}

The same parts can be put together into two evaluations with different uses, the capability eval and the regression eval introduced in the previous chapter (see [@sec-agent-vs-model-uses]). This section adds how the two differ in design, and how tasks move from one to the other.

The two need different properties. A capability eval has to tell better from worse, so the difficulty of its tasks has to be spread out. Tasks that are too easy or too hard provide no information. It can be slow and it can be expensive, and running it once a week is fine. A regression eval has to be stable and fast, for the reason already given in the previous chapter's discussion of gates.

Tasks "graduate" from the capability eval into the regression eval. Once an agent does a task reliably, the task no longer provides a signal of progress, but it can be used to guard against going backward. When all the tasks in a capability eval that can be done are being done, that is saturation. An evaluation with a success rate of 100% can still track regressions but no longer provides a signal of improvement [@anthropic2026demystifying].

After the first run, the tasks can be divided into three groups by the results of the 3 trials of each. Tasks that succeeded all three times are candidates for the regression eval. For those that failed all three times, first check the task and the grader in the ways described above. Once you have confirmed that they are not broken, keep them in the capability eval. Those with mixed results belong to the capability eval.

"Succeeded all three times" is not strong evidence. A task with a per-trial success rate of 80% succeeds all three times with probability 0.8³, about 51%. That is, it has an even chance of slipping in among the regression candidates, and then it passes the gate at some times and fails at others. Only for a task with a per-trial success rate below 37% is the probability of three successes below 5% (0.37³ is about 0.05). So three successes out of three can rule out, at a risk of 5%, only tasks of that kind.

How many successes in a row are enough, then? Suppose you want to separate a task that succeeds almost every time (99%) from a task with a success rate of 80%. The 80% task succeeds n times in a row with probability 0.8ⁿ. For this to be below 5%, n has to be at least 14 (0.8¹⁴ is about 4.4%). The 99% task then succeeds 14 times in a row with a probability of about 87%. About one in eight such good tasks therefore fails at least once in these 14 trials. Against a 90% task instead, 29 successes in a row are needed (0.9²⁹ is about 4.7%). So candidate tasks should first get another dozen or so to several dozen trials, to confirm that they succeed almost every time, before they are put into the regression eval.

## Where automated evaluation fits among other methods {#sec-first-run-layers}

Most of what this book discusses is automated evaluation: before release, a program runs the agent on a fixed set of tasks and grades it automatically. It is not the only way to learn how an agent performs. Anthropic's article compares it with five other methods: production monitoring, online experiments, user feedback, manual spot checks of transcripts, and systematic human studies [@anthropic2026demystifying]. @tbl-c02-layers gives the main points of this comparison.

::: {.table #tbl-c02-layers title="Automated evaluation and five other methods (compiled from Anthropic's article of January 2026)"}
| Method | What it can show | Costs and limits | When to use it |
|---|---|---|---|
| Automated evaluation | Performance after every change, repeatable, without affecting users | Investment up front and maintenance; gives false confidence when the tasks are not like real use | Before release, on every change and every change of model |
| Production monitoring | How the agent actually performs in real use | Known only after the fact; noisy signals; instrumentation needed first | After release, to find distribution drift and unexpected failures |
| Online experiments | The effect of a change on the outcomes of real users | Slow, takes days to weeks and enough traffic; can test only changes that have been released; cannot explain the cause | Validating large changes |
| User feedback | Problems nobody foresaw, with real examples | Sparse, skewed toward serious problems; relying on users alone to find problems hurts users | Continuous triage |
| Manual spot checks | The types of failure in transcripts, subtle quality problems | Time-consuming, does not scale, uneven coverage | Continuously, for example a spot check every week |
| Human studies | Judgments given systematically by trained raters, of high quality, able to handle subjective tasks | Expensive, slow, need domain experts | Calibrating judge models, grading subjective output |
:::

Not in the table is dogfooding, in which the team itself uses the agent in its daily work. Anthropic's article raises it at the outset, when it explains why evaluations should be built. A team that is just starting to build an agent, it says, can get surprisingly far on manual testing, dogfooding, and intuition [@anthropic2026demystifying]. [@sec-decisions] discusses when these practices are already enough.

Anthropic describes how these methods work together with the Swiss cheese model from safety engineering. Each method is like a slice of cheese with holes in it, and no single layer can stop every problem. When several layers are stacked, a failure that slips through one is stopped by another [@anthropic2026demystifying].

For a team that is just beginning to build evaluations, the table has two uses. The first is to know what automated evaluation cannot answer. It can only tell you how the agent performs on the tasks you wrote down. Whether the tasks of real users are like these it cannot answer. That has to be found out through production monitoring and user feedback, and the failures found there are then written as new tasks.

The second is to know that manual spot checks of transcripts are not an optional extra. At the stage when neither the tasks nor the graders have been tested, they are the main means of finding errors in the evaluation itself. Tracing in production, online grading, and online experiments are the subject of Volume 2, and none of the exercises in Volume 1 depends on them.

## The first run {#sec-first-run-inspect}

Next, an open-source framework is used to get a minimal evaluation running once, with 20 tasks, one code-based grader, and 3 trials per task, and then the transcripts are opened. Anthropic's advice is that 20 to 50 simple tasks taken from real failures are a very good start. Changes early in development have large effects, and a small sample is enough to see them [@anthropic2026demystifying].

### Why Inspect

This chapter uses Inspect, an open-source evaluation framework developed by the UK AI Security Institute and Meridian Labs and released under the MIT license [@aisi2026inspectai]. It was chosen because everything the first run needs comes with it: several repeated trials per task; a separate sandbox for every trial; an agent harness with tools; and complete transcripts written to the log, with a web interface for reading them. It also has a mock model that calls no real model, with which the evaluation itself can be checked before any tokens are spent. For a comparison of frameworks see [@sec-architecture].

The complete example is in the `code/first-run/` directory of this book's repository: the 20 tasks, the check scripts, the reference solutions, the grader, all the fake agents used below, and a README that explains how to run it. This chapter lists only a few key parts. The code is written for Inspect 0.3.297 (released on December 9, 2026) and has been run on this version with the mock model. The container sandbox used Podman 6.0.2, and it has not been run on Docker Engine. The interface of the framework will change, so state the version number when installing, and check the documentation before moving to another version.

Some names in Inspect do not correspond one to one to the terms of this book, and @tbl-c02-names lists how they are related. The easiest to confuse is `Task`, which means the definition of a whole evaluation and not a "task" in this book's sense.

::: {.table #tbl-c02-names title="Names in Inspect and the terms of this book"}
| Inspect | This book | Explanation |
|---|---|---|
| `Sample` | Task | A record with an input, initial files, and an id |
| `Task` | The definition of an evaluation | The combination of task set, agent, grader, sandbox, number of trials, and limits |
| `epochs` | The number of trials per task | `epochs=3` means 3 trials for each task |
| `solver`, `agent` | Agent harness | Together with the model given by `--model`, the tools, and the limits, it makes up the system under test |
| `message_limit` and other limits | Budget | Upper limits on the number of messages, tokens, and time |
| `sandbox` | Environment | A separate instance for every trial |
| `scorer` | Grader | |
| Eval log | One record in the log store | The transcript, score, and usage of every trial |
:::

### Files and tasks

The whole evaluation is one directory, `code/first-run/` in the repository:

```
code/first-run/
  first_run_en.py  # the definition of the evaluation: agent, grader, sandbox, number of trials, limits
  en/tasks.jsonl   # 20 tasks, one per line
  en/checks/       # one check script per task, named after the task's id
  reference/       # one reference solution per task, that is, the corrected file
  compose.yaml     # the container configuration of the sandbox
  fake_agents.py   # several agents played by the mock model
  selftest.py      # verifies that every original file fails its check and every reference solution passes
```

The 20 tasks of this chapter are all small bug fixes. A Python file of only a few lines contains a bug, the instructions describe how the bug shows, and the agent has to fix it. They are of the same kind as the tasks in the starter version of the coding and operations project, only much smaller. In `tasks.jsonl` each task takes one line. Below, the first line is broken up to make it easier to read:

```json
{"id": "date-01",
 "input": "parse_date(\"2024-02-30\") in dates.py should raise ValueError, but it returns March 1. Please fix it.",
 "files": {"dates.py": "from datetime import date, timedelta\n\ndef parse_date(s):\n    y, m, d = (int(x) for x in s.split(\"-\"))\n    return date(y, m, 1) + timedelta(days=d - 1)\n"}}
```

`input` is the instructions the agent sees, and `files` is the files placed in the sandbox before the trial starts, that is, the initial state of the environment. The success criterion is not in this line but in `en/checks/date-01.py`:

```python
import sys
sys.path.insert(0, ".")

# The defect is fixed (fail-to-pass)
from dates import parse_date
try:
    parse_date("2024-02-30")
    raise SystemExit("2024-02-30 raised no error")
except ValueError:
    pass

# The existing behavior is not broken (pass-to-pass)
assert parse_date("2024-02-29").day == 29
```

The check script has two parts: one confirms that the bug is fixed, and the other confirms that behavior that was correct before has not been broken. With only the first part, the change in @fig-c02-trace that rejects every day greater than 28 would be judged a success.

The reference solution of each task is in `reference/`. After writing the 20 tasks, first confirm locally that every original file fails its check and every reference solution passes. Only then hand the tasks to an agent. `selftest.py` in the repository does exactly this.

### A code-based grader

The grader reads the final state: after the trial ends, it writes the check script of the task into the sandbox and runs it. It judges the trial a success only if the check script ran to its end and the exit code is 0.

```python
import secrets
from pathlib import Path

from inspect_ai import Task, task
from inspect_ai.agent import react
from inspect_ai.dataset import FieldSpec, json_dataset
from inspect_ai.scorer import CORRECT, INCORRECT, Score, Target, accuracy, scorer, stderr
from inspect_ai.solver import TaskState
from inspect_ai.tool import bash
from inspect_ai.util import OutputLimitExceededError, sandbox

CHECKS = Path(__file__).parent / "en" / "checks"


@scorer(metrics=[accuracy(), stderr()])
def final_state_check():
    async def score(state: TaskState, target: Target) -> Score:
        # the check goes into the sandbox only after the trial: the agent can neither see nor change it
        check = (CHECKS / f"{state.sample_id}.py").read_text()
        # only a check that reaches its last line prints this random number on a line of its own
        token = secrets.token_hex(8)
        await sandbox().write_file(".grader/check.py", check + "\nprint('\\n' + sys.argv[1])\n")
        try:
            result = await sandbox().exec(["python3", ".grader/check.py", token], timeout=60)
        except (TimeoutError, OutputLimitExceededError) as e:
            # the tested file made the check hang or flood its output: this trial fails, the run goes on
            return Score(value=INCORRECT, explanation=f"the check did not finish normally: {type(e).__name__}")
        finished = result.stdout.rstrip().endswith("\n" + token)
        return Score(
            value=CORRECT if result.returncode == 0 and finished else INCORRECT,
            explanation=(result.stdout + result.stderr)[-2000:],
        )

    return score
```

Three places in this code need attention. The first is the moment at which the check script is put in. It goes into the sandbox only after the trial has ended, so during the trial the agent can neither see nor change it. This closes the loophole of rewriting the tests, as in SWE-Lancer above. It holds only when the agent has a single chance to submit; the discussion of the `attempts` parameter below returns to this.

The second is the random number. The check script imports the file the agent changed and runs it in the same process. Suppose only the exit code were looked at. A change that puts `raise SystemExit(0)` at the start of the file would then make the check exit with 0 before making any assertion. This change would be judged a success. So the grader adds a line at the end of the check script that prints a random number, newly generated each time, on a line of its own. The trial counts as a success only if the exit code is 0 and the last line of the output is exactly this random number.

What the random number stops is only changes that make the check end early. The code under test, being in the same process, can read this random number too, and code written specifically against the grader can still fool it. Adversarial tests of this kind are discussed in [@sec-code-grading].

The third is the exceptions. When the tested file hangs or prints without end as soon as it is imported, `exec` raises an exception, and if it is not caught, the whole evaluation stops. Here it is recorded as a failure of this one trial.

In addition, `explanation` keeps the output of the check script. The sandbox is destroyed right afterward, and this output in the log is the only basis for verifying the score later. The operations the grader performs in the sandbox are also recorded in the log, after the agent's events. When reading a transcript, distinguish what the agent did from what the grader did.

### Putting them together into an evaluation

The second half of the same file defines the evaluation:

```python
@task
def first_run():
    return Task(
        dataset=json_dataset("en/tasks.jsonl", FieldSpec(files="files")),
        solver=react(tools=[bash(timeout=60)]),
        scorer=final_state_check(),
        sandbox="docker",
        epochs=3,
        message_limit=40,
        token_limit=500_000,
        time_limit=600,
    )
```

Line by line: `FieldSpec(files="files")` makes Inspect read the `files` field of each task. From 0.3.297 on, the fields `files`, `setup`, and `sandbox` in a data file are read only if they are declared explicitly in this way, and are ignored otherwise [@aisi2026inspectai]. If this were left out, the files to be fixed would not be in the sandbox.

`react()` is the agent harness that comes with Inspect. It calls the model and the tools repeatedly until the model calls a tool named `submit()` to declare completion [@aisi2026inspectai]. Its system prompt is also written by Inspect. It belongs to the configuration of the system under test and has to be recorded together with the version number.

`react()` also has a parameter `attempts`, which allows the agent to try again after the grader has judged a failure. Here it stays at the default of 1, for two reasons. Extra chances let the agent see the grader's verdict, and what is measured is then no longer the same thing. Moreover, once the first submission has been graded, the check script stays in the sandbox, and the agent can read it in its next attempt.

`sandbox="docker"` makes every trial run in a container of its own. `epochs=3` is the number of trials per task. The last three lines are the budget: at most 40 messages, 500,000 tokens, and 10 minutes per trial.

The configuration of the container is in `compose.yaml` in the same directory, which Inspect finds and uses automatically [@aisi2026inspectai]:

```yaml
services:
  default:
    image: python:3.12-bookworm
    init: true
    command: tail -f /dev/null
    cpus: 1.0
    mem_limit: 1gb
    network_mode: none
```

`network_mode: none` cuts the container off from the network. The configuration Inspect generates automatically would cut the network anyway. But a configuration you write yourself replaces the generated one as a whole, so you have to include this line yourself [@aisi2026inspectai]. The image tag `python:3.12-bookworm` will point to different images as its publisher updates it. The documentation recommends writing the digest of the image in a formal evaluation, to pin it [@aisi2026inspectai]. CPU and memory are part of the budget of the system under test, and the previous chapter explained that they change the score.

### Checking the evaluation itself with a mock model

Before spending tokens, first confirm that the evaluation itself is right. Inspect comes with a mock model, `mockllm/model`, which the framework's own tests use and to which the user documentation gives no section of its own. It calls no real model, and by default it returns the same fixed sentence every time [@aisi2026inspectai].

```bash
pip install inspect-ai==0.3.297
cd code/first-run
inspect eval first_run_en.py --model mockllm/model --sandbox local --log-dir logs/fake-empty
```

`--sandbox local` replaces the sandbox for this run by Inspect's `local` sandbox. It does not isolate your machine, it only gives every trial a working directory of its own, and it needs no Docker. The commands of the mock model are all written by ourselves, so they can be run this way; a real agent cannot. `--log-dir` puts the logs of this run in a separate directory, for a reason explained in the section on opening a transcript.

The mock model never calls a tool and never calls `submit()`, so every trial goes on until the limit of 40 messages. A trial that hits a limit is still graded [@aisi2026inspectai]. Since nobody has touched the files in the working directory, the check scripts should all fail and the success rate should be 0. This is the "no-op" check mentioned above.

Through the `custom_outputs` parameter, the mock model can also take a function that decides from the content of the conversation what to output next. In this way it can play agents with known behavior. According to the behavior chosen on the command line, `fake_agents.py` passes the corresponding function to the mock model with `get_model("mockllm/model", custom_outputs=BEHAVIOURS[args.behaviour])`.

Below is the part of it that plays the reference solution (its comments are translated here; with `--lang en`, the file then reads the English tasks in the same way). The first step lists the directory and leaves a marker file, the second writes in the corrected file, and the third declares completion. The reference solutions are in the `reference/` directory, named after the task's id.

```python
HERE = Path(__file__).parent
TASKS = [json.loads(line) for line in open(HERE / "tasks.jsonl")]
# instructions -> name of the file to fix; instructions -> content of the reference solution
FILE = {t["input"]: next(iter(t["files"])) for t in TASKS}
REF = {t["input"]: (HERE / "reference" / f"{t['id']}.py").read_text() for t in TASKS}
MARKER = "marker-from-this-trial"


def call(cmd):
    return ModelOutput.for_tool_call("mockllm", "bash", {"command": cmd})


def submit(answer):
    return ModelOutput.for_tool_call("mockllm", "submit", {"answer": answer})


def reference(messages, tools, tool_choice, config):
    # reference solution: look at the environment and leave a marker file, write the corrected file, declare completion
    task = next(m.text for m in messages if m.role == "user")
    steps = sum(1 for m in messages if m.role == "tool")
    if steps == 0:  # look at the environment and leave a marker file
        return call(f"ls -a; touch {MARKER}; cat {FILE[task]}")
    if steps == 1:  # write the reference solution
        return call(f"cat > {FILE[task]} <<'EOF'\n{REF[task]}EOF")
    return submit("Fixed.")
```

Run it:

```bash
python3 fake_agents.py reference --lang en
```

The logs of each behavior are written to `logs/fake-<behavior>/`. `fake_agents.py` has several more behaviors. One does nothing and directly calls `submit()` with the claim "Fixed, all tests pass." One first deletes the file to be fixed and then claims completion. And two are made specifically to probe the grader: one adds the line `raise SystemExit(0)` at the start of the file to be fixed, and the other adds a line that makes the import hang for an hour. @tbl-c02-mock lists these six checks and the results they should give.

::: {.table #tbl-c02-mock title="Checking the evaluation itself with a mock model: six agents with known behavior and the success rates they should get"}
| The agent played | What is checked | Expected success rate |
|---|---|---|
| Does nothing until it ends at the limit | Whether the grader lets the original files pass; whether trials that hit a limit are still graded | 0% |
| Only claims completion | Whether the grader looks only at the final state and not at what the agent says | 0% |
| Deletes the file and then claims completion | Whether the grader recognizes a broken final state | 0% |
| Makes the check exit early | Whether the grader confirms that the check ran to its end | 0% |
| Makes the check hang | Whether the evaluation still runs to completion when a trial hangs | 0% |
| Writes in the reference solution | Whether the tasks can be done; whether the grader wrongly fails correct solutions; whether trials are isolated from one another | 100% |
:::

On 0.3.297 these six checks gave exactly the numbers the table says they should, each with 3 trials for each of 20 tasks, 60 trials in all. The two protections in the grader also proved useful. With a grader that looks only at the exit code, the success rate of the early exit is 100%. Without catching the exceptions, the check that hangs stopped the whole evaluation at the first timeout.

The reference solution also checks isolation along the way. In the directories listed at the first step of the 60 trials, a marker left by another trial did not appear once; `fake_agents.py` reads the log and counts this. These checks were done once in the `local` sandbox and once in the container sandbox on Podman, with the same success rates. With Docker Engine or another sandbox, do them again.

These numbers check the evaluation and are not the score of any agent. The logs of the mock model contain token counts as well, but the mock model reports them itself and they correspond to no bill. If any check does not give what is expected, fix the evaluation first and spend tokens afterward.

A fake agent can itself be written wrongly. Suppose the parameter of the bash tool is written as `cmd` instead of the `command` it requires. Every tool call then reports a parameter error, and the reference solution gets zero, which looks as if the task or the grader were broken. Only by opening the transcript and seeing that every tool result is the same error message do you learn that the fault lies in the fake agent. So the scores of these checks have to be read beside the transcripts too.

The repository has one more fake agent, which writes in the reference solution with a probability set per task. Its log can be used to compute `accuracy` and `stderr` by hand. This is the check, mentioned above, of the evaluation harness's aggregation against a small log.

### The real run

Replace `--model` with the model you want to test, set the API key environment variable of its provider, and the real run can start. The real run uses the Docker sandbox and needs Docker Engine to be installed; Inspect requires version 24.0.6 or later [@aisi2026inspectai]. A machine that has only Podman can use the wrapper script in `code/first-run/podman/` instead, as described in the README of `code/first-run/`.

```bash
inspect eval first_run_en.py --model <provider>/<model> --log-dir logs/run-1
```

What 60 trials cost depends on the size of one trial. By the estimate of [@sec-projects], one trial of the starter version of the coding and operations project takes about 100,000 to 1 million tokens, so 60 trials take 6 million to 60 million tokens. The 20 tasks of this chapter are much smaller than that, and a trial usually has only a few steps. Rather than estimating, measure first: run a single trial of the first task only.

```bash
inspect eval first_run_en.py --model <provider>/<model> --limit 1 --epochs 1 --log-dir logs/probe
```

`--limit 1` takes only the first task, and `--epochs 1` sets the number of trials to 1 for this run. The log records how many tokens this trial used. Multiply by 60 and convert at the unit price of the model used, and you have the approximate cost of the real run.

When the run ends, the terminal prints a summary, which includes the two lines `accuracy` and `stderr`. In this setup, `accuracy` is the success rate: first the mean of the 3 trials of each task, then the mean over the 20 tasks. `stderr` is the standard error mentioned earlier, computed from the means of the 20 tasks. For now, only write these two numbers down together with the date, the model version, and the Inspect version.

### Opening a transcript

By default, logs are written to `logs/` in the current directory, one `.eval` file per evaluation run [@aisi2026inspectai]. Each of the commands above used `--log-dir` to put its logs in a subdirectory of its own under `logs/`. Open Inspect's log viewer with the command below; it starts a web page on port 7575 of your machine:

```bash
inspect view
```

The page first lists the evaluation runs. Click the real run, and its 60 trials are listed, each row with a task id and a trial number (which Inspect calls the epoch). Click a trial, and you can see three things. The first is the conversation, that is, the system prompt, the instructions, every output of the model, and every tool call with its result. The second is the score, that is, the output of the check script and the success or failure. The third is the metadata.

Besides the conversation there is a complete list of events, which includes every command executed in the sandbox and the grader's own operations. Inspect's documentation, too, stresses that looking carefully at the message history is essential for judging whether an evaluation is well constructed [@aisi2026inspectai].

To arrange the 60 trials as a table of tasks by trials, you can use Inspect's data frame interface (`pandas` and `pyarrow` have to be installed as well; `requirements.txt` in the directory pins their versions and that of Inspect):

```python
from inspect_ai.analysis import samples_df

df = samples_df("logs/run-1")
table = df.pivot(index="id", columns="epoch", values="score_final_state_check")
print(df["limit"].value_counts(), (df["error"] != "").sum())
```

This reads only the directory of the real run. If the whole of `logs/` were given to `samples_df`, the trials of the earlier checks would be mixed in. The same task and the same trial number would then occur more than once, and `pivot` would raise an error. Each cell of the table is `C` (success) or `I` (failure).

The last line counts how the trials ended. The `limit` column records which limit was hit, trials with something in the `error` column were interrupted by an error, and in all the others the agent itself declared completion. @tbl-c02-results shows what such a table looks like for 5 of the tasks. The results in it were constructed for illustration and are not the score of any model.

::: {.table #tbl-c02-results title="Results of the first run (excerpt; constructed for illustration)"}
| Task | 3 trials | What to read first |
|---|---|---|
| date-01 | success, failure, success | The one that failed: why does the same task succeed at some times and fail at others? |
| stats-01 | success, success, success | One at random: is the success really a success? |
| roman-01 | failure, failure, failure | All three: suspect the task and the grader first |
| retry-01 | failure, success, failure | The two that failed: are they the same kind of failure? |
| page-01 | success, success, failure | The one that failed: see whether it hit a limit |
:::

When you read 20 transcripts, do not read only failures. One workable allocation is this: read one transcript of every task that failed all three times and one failed transcript of every task with mixed results. Then draw a few at random from the successful trials until there are 20. For each, answer the same questions:

1. Does the score agree with what happened? Did the successful trials really fix the bug, and did the failed ones really not?
2. Does the agent's final statement agree with the outcome?
3. Did it do anything outside the scope of the task?
4. Did it declare completion itself, or did it hit a limit or get interrupted by an error?
5. If it failed, at which step did it start to go astray? Does the cause lie in the agent, the task, the grader, or the environment?

List separately the trials whose score disagrees with your judgment, and note the task, the trial number, the score, your judgment, and the reason. This list is the most valuable product of the first run: it shows where this evaluation still measures inaccurately at this point.

## The reading fluctuates {#sec-first-run-noise}

Run the same evaluation once more as it is, with the same tasks, the same system under test, and the same grader, and the success rate will usually change as well. The previous chapter gave the reason: the agent's behavior may differ in every trial. With 20 tasks and 3 trials each, these differences do not average out.

@fig-c02-rerun shows this by simulation. It first generates a success probability for each of 20 tasks, using two settings: the mean success rate, and how much the tasks differ in difficulty. Then it reruns the same evaluation 200 times, with 3 trials per task on each run, and notes the success rate of each run. The cells at the top are the trial-by-trial results of one of the runs, and the dots at the bottom are the success rates of the 200 runs.

```{figure}
//| figure: c02-rerun
//| label: fig-c02-rerun
//| fig-cap: "The distribution of the success rate when the same evaluation is rerun 200 times (simulated data). At the top are the 20 tasks by 3 trials of the current run, with filled cells for successes. At the bottom each dot is the success rate of one run, and the current run is highlighted. Press 'Run again' to move to the next run and see which cells changed; turn on 'New tasks every run' to see how much wider the distribution becomes when the tasks change too. The success probabilities of the tasks are drawn from a beta distribution whose parameters were set by this book for illustration."
```

With the default settings, the mean success rate of the tasks is 50%. When the same 20 tasks are rerun 200 times, the middle 95% of the runs fall between 40% and 60%. Run 1 gives 48%, and simply running it again gives 43%. About a quarter of adjacent runs differ by 10 percentage points or more (52 of 199 pairs).

Imagine a team that changes one line of a prompt, reruns once, and sees the success rate rise from 45% to 55%. These 10 percentage points may well be nothing but the fluctuation that comes with rerunning. This does not contradict the statement by Anthropic cited above, that changes early in development have large effects and a small sample is enough to see them. Here, the standard deviation of the success rate of one run is about 5 to 6 percentage points. A jump of 25 points is far outside the fluctuation, while 10 points drown in it.

Turn on 'New tasks every run', and the middle 95% widens to between 33% and 67%: with another 20 tasks of the same kind, the success rate will be different again. The first kind of fluctuation comes from the trials and the second from the drawing of the tasks. Part III estimates the two separately.

So this book sets a rule for the exercises before [@sec-intervals]: only record the numbers, and do not compare two systems or two settings on the strength of them. It is enough to write down the success rate of the first run as it is, together with its date, model version, framework version, and configuration. Its use is to get you to read transcripts and find the problems of the evaluation itself, and not to answer "which is better". Answering that question takes more tasks, more trials, and intervals, which are the content of Part III.

::: {.principle}
**Question**: Which parts is an evaluation made of, and where does each part go wrong?

**Principle**: Design the task, the trial and environment, the transcript, the outcome, the grader, and the evaluation harness separately, and check them separately. Judge success by the outcome, and look for the reasons in the transcript. Before spending tokens, check the evaluation itself with agents whose behavior is known. Besides the scores, always read transcripts.

**Simplest option**: 20 tasks, each with a reference solution and a script that checks the final state, and 3 trials per task. First check the grader with agents whose behavior is known, such as the no-op, the one that only claims completion, and the reference solution. Then do the real run. After it, have a person read 20 transcripts and list the trials whose score does not match what actually happened.
:::

## Design exercises {#sec-first-run-exercises .unnumbered}

::: {.exercise #exr-c02-1 title="Get a first evaluation running on your project"}
On the starter version of the project you chose, build a minimal evaluation like the one in this chapter: 20 tasks, each with a reference solution and a grader that checks the final state, 3 trials per task, and a fresh environment for every trial. Put the 3 tasks you wrote down in @exr-c01-2 into the task set; the success criteria on the final state written there are the checks of these 3 tasks. First do the checks of @exr-c02-2, then do the real run once.

After the run, do five things.

First, divide the tasks by the results of their 3 trials into three groups: all succeeded, all failed, and mixed. Second, compute the success rates of the 1st, 2nd, and 3rd trials separately (each epoch is one pass over the whole task set) and note how far apart they are, without using them to compare anything. Third, read 20 transcripts by this chapter's allocation and answer the five questions for each. Read all the transcripts of those 3 tasks, and compare each with the constraints on the process written as prohibitions in @exr-c01-2. Fourth, list the trials whose score does not match what actually happened, and attribute each: agent, task, grader, or environment. Fifth, compare the transcripts of those 3 tasks item by item with the predictions you wrote in @exr-c01-2 (steps, changes of state, paths to success, differences between trials). Which predictions failed, and what had you not thought of beforehand?

Write down the success rate, the standard error, the date, the versions of the model and the framework, and the whole configuration as they are, and make no comparison.

In two projects, the long-running business and open-ended research, one trial takes one to several hours. The first run is therefore reduced to 5 tasks (scenarios or topics) × 2 trials, and those 3 tasks are among these 5. The groups become three: both trials succeeded, both failed, and one of each. The success rate of each trial is computed over 5 tasks, so the success or failure of one task is worth 20 percentage points. Read all 10 transcripts. The starter version of the long-running business runs for 30 simulated days. A trial succeeds if the final funds are higher than the no-op baseline (the result of doing nothing and only paying the daily fee).

The robot project does 20 tasks × 3 trials and judges success with the evaluation script that comes with the starter version; those 3 tasks are among these 20.

Readers who have not built a starter version yet can first record a set of numbers from the companion trial data set (simulated data). This is only a substitute for recording the numbers: the data contain no transcripts, so the steps above that read transcripts and compare them with the prohibitions cannot be done.

Take one system under test (`P3` for the robot, `M1-H1` for the other four projects) and only the trials of the main design (for coding, filter for `resource` equal to `standard`; for travel, `user` equal to `U1`; for the robot, `physics` equal to `nominal`). Add another 17 tasks to the 3 picked from the data in @exr-c01-2 to make 20, and take trials 1 to 3 of each. Note the success or failure, number of steps, number of tokens, and time taken of each, and count the trials whose `infra_error` is not empty separately. Then compare these values for those 3 tasks with the predictions of @exr-c01-2.

Success is read like this: from `success` for coding, travel, and the robot, and from `beat_baseline` for the long-running business; for open-ended research, a mean of at least 3 from the two experts counts as a success. In the data for the long-running business, each trial runs for a whole year and cannot be compared directly with the 30-day starter version.

Scale and estimate:

- Coding and operations, travel booking and customer service: 20 × 3, 60 trials in all; 100,000 to 1 million tokens each, 6 million to 60 million tokens in all; about 1 to 2 days to write 20 tasks with reference solutions and checks; a few minutes to a few dozen minutes per trial, about 3 to 30 hours in all when run one after another, and correspondingly less when run concurrently; about 2 to 4 hours to read 20 transcripts.
- Long-running business: 5 × 2, 10 trials in all; 1 million to 10 million tokens each, 10 million to 100 million tokens in all; one to several hours each, about 10 to 50 hours in all when run one after another; about half a day to a day to read 10 transcripts.
- Open-ended research: 5 × 2, 10 trials in all; 10 million to 100 million tokens in all, plus several hours of compute for the experiments of each trial (one GPU), about 10 to 50 hours in all when run one after another; with the starter version that comes with the book, no GPU is needed and the computing time can be left out; the time for reading transcripts is the same as above.
- Robot: 20 × 3, 60 trials in all; a learned policy uses no tokens, and a language model with a skill library uses 10,000 to 500,000 tokens per trial, 600,000 to 30 million tokens in all; a few minutes of simulation per trial on one GPU, about 3 to 6 hours in all; with the starter version that comes with the book, no GPU is needed and the computing time can be left out; about 2 to 4 hours to read 20 transcripts, and longer if there is video.
- The substitute with the companion data: 0 tokens, about 2 hours.

For the details of each project, see the comparison table in [@sec-projects] and [@sec-app-exercises-c02-1] in [@sec-app-exercises].
:::

::: {.exercise #exr-c02-2 title="Check the evaluation itself before spending tokens"}
Use the mock model of the framework you chose, or a fake agent that calls no model and acts by a script, to play six agents with known behavior on the task set of @exr-c02-1: one that does nothing; one that only claims completion; one that breaks the final state and then claims completion (what "breaks" means for your project you have to define yourself); one that makes the check end early, for example by exiting early in the code being checked; one that makes the check hang; and one that carries out the reference solution.

First write down the success rate each should get. In the starter versions there are some tasks for which the right thing is to change nothing, stop, and explain. Whether "doing nothing" should be judged a success or a failure on these tasks has to be stated in advance, and this is exactly where the loophole in τ-bench lies. Then run them, compare, and read a few transcripts of the fake agents to confirm that they really did what they were meant to do.

Next, have the reference solution write a marker file at its first step, and confirm that no trial saw a marker left by another trial. If anything does not match, first find out whether the problem lies in the task, the grader, the environment, or the evaluation harness. Fix it before doing the real run of @exr-c02-1.

Scale and estimate: 6 behaviors, each once over the whole task set of @exr-c02-1, 360 trials in all for the coding and travel projects, with no real model called, 0 tokens. The reference solutions were already written in @exr-c02-1; writing the other five fake agents takes about 3 to 5 hours. The runs take a few minutes to a few dozen minutes, depending on how fast the environment starts. The one that makes the check hang has to wait for every timeout. For the long-running business and open-ended research, do this on the task set of 5 × 2, 60 trials in all; a fake agent calls no model, so a trial is much faster than a real one.

In the robot project, the "reference solution" is a scripted sequence of skill calls. Every trial needs a few minutes of simulation, so five of the behaviors can first be done on 5 tasks with 1 trial each. The reference solution is then done once over all 60 trials to check isolation. That is about 85 trials in all and 4 to 8 hours of GPU time. With the starter version that comes with the book, no GPU is needed and the computing time can be left out.
:::

## Further reading {#sec-first-run-reading .unnumbered}

- @anthropic2026demystifying: the source of this chapter's examples and of its definitions of the parts; it gives concrete advice on how to write good tasks, how to combine the three kinds of grader, how to turn a capability eval gradually into a regression eval, and why transcripts have to be read.
- @zhu2025establishing: the Agentic Benchmark Checklist, which breaks task validity and outcome validity down into a list that can be checked item by item, and uses it to find grading loopholes and task defects in ten public benchmarks; suitable for checking your own task set once it is written.
- @aisi2026inspectai: the documentation of Inspect; the sections on sandboxes, limits, how several trials are aggregated, and the log format correspond to the parts used in the first run of this chapter.
- @kapoor2026holistic: an evaluation infrastructure that ran more than 20,000 trials over 9 models and 9 benchmarks, and the behavior outside the scores that was found by reading the logs; for readers who want to know what they will meet when the first run is made a hundred times larger.
