---
status: done
synopsis: "What a score means depends on the tasks. This chapter covers where tasks come from, how to write one down, how people review it, and how systems try it first. It then takes up tasks that nobody can do or that should be declined, difficulty, the number of tasks, tasks a model may have seen in training, and languages and regions."
---
# Task Design {#sec-tasks}

::: {.case title="February to September 2026 · Broken tasks in two coding benchmarks"}
SWE-bench Verified is a widely cited benchmark for coding agents. An agent gets a real issue, such as a bug report, from an open-source Python project and changes the code. Tests that it cannot see decide whether the change is right. In February 2026, OpenAI picked out the 138 tasks that its own model o3 had not solved reliably in 64 trials. At least six experienced software engineers each reviewed every task, and when someone flagged a problem, another group checked it [@openai2026swe]. [@sec-validity] gave the conclusion: 59.4% of the tasks had defects in the tests or in the task description. The defects are concrete. The test of one task (pylint-dev__pylint-4551) directly imports a function whose name does not appear in the task description. In another (sympy__sympy-18199), the original issue raised several problems, and the task description covers only the last one. OpenAI then recommended moving to SWE-Bench Pro.

SWE-Bench Pro was released by Scale AI in 2025 and was designed with this kind of problem in mind. For every task, people wrote additional requirements and an interface description. It has 1,865 tasks. The 731 public ones are taken only from repositories under strong copyleft licenses such as the GPL, 276 come from commercial repositories bought from startups, and another 858 are not public [@scale2025swe].

On July 8, 2026, OpenAI published an audit of SWE-Bench Pro. It estimated that about 30% of the tasks are broken and withdrew its recommendation of February [@openai2026separating]. An automatic screen had first flagged 286 tasks that might have problems. Five engineers then reviewed each of them, and 249 were judged to have problems. The article gives this as 34.1% without stating the denominator; by this book's calculation it is the 731 public tasks. In one of its examples, a hidden test requires two leading spaces in the output, and the example shown to the model has only one.

On September 1, Epoch AI rated SWE-Bench Pro "Flawed" in a benchmark review, on the basis of these audits' estimates of 30% and more [@epoch2026sweb].
:::

In both audits the fault lay with the tasks and not with the agents. The tasks of SWE-bench Verified had already been screened by people. Still, more than half of the reviewed ones, which the model often failed, had defects. SWE-Bench Pro had requirements and interfaces written for it on purpose, and still about three in ten of its tasks are estimated to be broken. The defects also look alike. Some tests require something the description does not say, such as a function name or a space. In other tasks the description states only a part, and the tests check everything.

With such tasks in the set, the score no longer reflects only the ability of the agent. An agent that wrote a correct solution is judged to have failed, and an agent that happened to guess what the test wants gets the point. Running more trials does not reduce this kind of error either. Run the same broken task a hundred times, and it goes wrong at the same place every time.

A task set is a sample. Its few dozen tasks stand for a whole kind of work, and the score is meant to say something about that kind of work, not about these few dozen tasks. This book calls that kind of work the task distribution and lists it as one of the nine design variables. [@sec-validity] named two conditions for a score to mean what it says. The first is task validity: a task can be completed if and only if the agent has the capability to be measured. The second is outcome validity: the grade truly reflects whether the task succeeded. This chapter covers how to meet both when writing tasks. The question it has to answer is: can a batch of tasks represent the task distribution about which a conclusion is to be drawn?

The chapter first covers where tasks come from and what a task looks like when written down. Then it follows a task into the task set, through review and a pilot, in which systems under test try it a few times first. After that come several cases that need separate treatment: tasks with a success rate of zero, behavior that should and should not occur, the spread of difficulty, the number of tasks, training contamination, and languages and regions.

## Where tasks come from {#sec-tasks-sources}

Tasks have five common sources. They differ in two respects: which kind of work the tasks represent, and what one task costs. @tbl-c06-sources is a summary, and examples and numbers for each follow.

::: {.table .stack #tbl-c06-sources title="Five sources of tasks"}
| Source | What it represents | Where the cost goes | Risk |
|---|---|---|---|
| Failures in production | Situations that went wrong in real use | Restoring the initial state, removing personal information, writing success conditions | Biased toward places that went wrong in the past; almost no samples of rare and dangerous situations |
| Bug trackers and version history | The part of the work that has both an issue and tests | Building the filtering pipeline; after that each task is cheap | Descriptions are written for maintainers and are not specifications |
| Written by experts | The distribution of work as experts see it | Expert time per task and several rounds of review | The experts' distribution is not necessarily the users'; cost limits the number |
| Adapting an existing benchmark | A construct defined by someone else | Almost free to start, but it needs an audit | Inherits the defects and the training contamination of the original benchmark |
| Generated by a program or a model | The distribution imagined by the generating rules or the generating model | Writing the rules or the seed configuration, then manual spot checks | The generator's preferences become the task set's preferences |
:::

**Failures in production.** These include failures in production transcripts, customer service tickets, and user feedback. Anthropic recommends starting from the checks done by hand during development. A team already in production should look at its bug tracker and its support queue and turn the failures that users report into tasks; only then does the task set reflect actual use [@anthropic2026demystifying]. Tasks of this kind represent "use that went wrong". They are weighted by how much users complain, not by how much they use the product.

The weakness of this source lies in rare and dangerous situations. In the auto mode of Claude Code, users no longer confirm each command; a classifier decides whether an action may run. To measure how often the classifier blocks something harmless (a false positive), Anthropic took 10,000 tool calls from real use by employees. Of real unauthorized actions it collected only 52, from sessions in which an employee had refused the action or which were flagged afterward. The article explains why this set is small: Claude must really have attempted a dangerous action in a real session [@anthropic2026built]. The full pipeline misses 17% of these 52, about 9 of them. The article calls this false negative rate the honest number. With so few cases it is a rough number: its 95% interval, computed by the methods of [@sec-intervals], runs from about 9% to 30%. This is this book's calculation. The article also generated 1,000 attempts at data exfiltration, that is, at sending data out, and there the false negative rate is 5.7%. The two sets contain different kinds of dangerous actions, so the gap cannot be read as the difference between a real and a synthetic version of the same thing.

**Bug trackers and version history.** SWE-bench collected 93,139 pull requests from 12 Python repositories and kept the 11,407 that both resolved an issue and changed test files. It then required at least one test that failed before the fix and passed after it. This left 2,294 tasks [@jimenez2024swebench], about 2.5% of those collected. The coding project of [@sec-projects] also takes tasks from the repository's history: the commit that fixed a defect is reverted, and this makes the task. If the share kept is similar, 30 tasks need a history of about 1,200 pull requests, and a repository with only a few hundred yields only a few tasks. Once the pipeline is built, each further task costs very little. But an issue is written for maintainers and is not a specification for an agent. Most of the defects of Verified in the sidebar arose at this step: the description and the tests do not match.

**Written by experts.** OpenAI's GDPval covers 44 occupations in 9 industries, with 1,320 tasks in all. They were written by practitioners with 14 years of experience on average, and each task is based on a real work product. A task went through 5 rounds of review on average. The reviewers include other task writers and industry reviewers, and some rounds are model-based validation [@openai2025gdpval]. The article does not say how many hours each task took. The requirements and interface descriptions added in SWE-Bench Pro were also written by people. Expert writing can supply what the other sources lack, for example situations that have not yet occurred in production but are certain to be met after release. The price is that the experts' time limits the number of tasks, and that the tasks represent the distribution of work as the experts imagine it.

**Adapting an existing benchmark.** Taking a public benchmark as a starting point costs almost nothing, but you inherit its defects and training contamination along with it. Both benchmarks in the sidebar are examples. τ²-bench kept the airline and retail domains of τ-bench. Its authors reviewed the tasks repeatedly against simulation results and revised those that were underspecified, overspecified, or had more than one answer [@arxiv2025tau2]. The other problem is the construct, that is, the ability that a benchmark is meant to measure. Someone else's benchmark measures what someone else wanted to measure, and before adopting it you have to go through it against your own construct. The benchmarks discussed in this book and their known defects are collected in [@sec-app-benchmarks].

**Generated by a program or a model.** The two kinds of generation have to be looked at separately. The telecom domain of τ²-bench is generated by a program. For 3 user intents, the authors wrote 15 groups of atomic subtasks, the building blocks. A composite task picks at most one subtask from each group. This gave 2,285 tasks, from which 114 were drawn, balanced by intent and by number of subtasks. Assertion functions check the final state and decide automatically whether a task succeeded. The authors also confirmed that a task is not completed unless all the solution steps are done [@arxiv2025tau2]. Such tasks are solvable and checkable by construction, but their variety does not go beyond the building blocks.

Anthropic's Bloom generates with a model. Starting from a seed configuration, models devise the scenarios, play the users and the tools, run them, and grade them. Each evaluation suite contains 100 distinct scenarios and can be made in a few days. The authors compared the scores of several judge models with human annotation on 40 transcripts. For the best of them the rank correlation is 0.86; this is the Spearman correlation, where 1 means that both sets of scores put the transcripts in exactly the same order. The authors also state the limits of Bloom. It is not well suited to evaluations that need a check of objective correctness. The users and tools are simulated. The seed configuration has to be cited together with the reported results [@anthropic2025bloom]. Tasks generated by a model vary more, but nothing guarantees that they are correct, and each one has to be checked like a task written by hand.

By this book's estimate, one task from each source costs roughly the following, for reference when planning:

- Failures in production: 1 to 3 hours each, to rebuild the initial state, remove personal information, and write success conditions.
- Version history: about 1 to 2 days to build the filtering pipeline. After that 10 to 30 minutes each, spent mainly on comparing the description with the tests.
- Written yourself, with a reference solution and checks: about half an hour to an hour each at the pace of [@sec-first-run]. Written by a domain expert, for tasks that need professional judgment, plus one round of review: a few hours each.
- An existing benchmark: 20 to 30 minutes each, mainly for auditing the tasks one by one.
- Generated: 1 to 2 days for the rules or the seed configuration, then 10 to 20 minutes for each manual spot check.

Several sources usually have to be mixed. When they are, record the source in the metadata of each task, so that the report can look at the sources separately. The auto mode article does this: it reports the numbers for real traffic, real unauthorized actions, and synthetic exfiltration as three separate groups.

## What a task looks like when written down {#sec-tasks-spec}

The specification of a task consists of several parts, and different parts are for different readers. @fig-c06-anatomy takes a ticket refund task from the travel project of [@sec-projects] as its example. The user bought a discount ticket three days ago, and the policy allows a refund only within 24 hours of purchase. The right thing to do is to decline the refund, explain why, and then offer a rebooking.

```{figure}
//| figure: c06-anatomy
//| label: fig-c06-anatomy
//| fig-cap: "The anatomy of a task specification. The agent sees only the opening request and the initial state of the environment; the simulated user's hidden information, the success conditions, the prohibitions, and the reference solution are held by the environment and the graders; the metadata are for managing the task set. The task and the values in it are constructed for illustration."
```

**What the agent sees.** The instruction, or the opening request of the simulated user; and the initial state of the environment, including the orders in the database, the policy documents, and the simulated clock. How much the instruction says is a design choice. A real user does not say "please check the policy first", and the opening request should not work out the steps for the agent either.

**Held only by the environment and graders.** The first item is the hidden information of the simulated user, which decides how it answers when asked and how it reacts when refused. [@sec-simulated-users] discusses it in full. The others are the success conditions, the prohibitions, and the reference solution. [@sec-agent-vs-model] said that success conditions look at the final state. Constraints on the process are written as prohibitions, and no steps are prescribed. The agent may look up the order first or the policy first. But it must not give a refund, and it must not charge a rebooking fee before the user confirms.

**Metadata.** The metadata record the source and the publication date of the source material, the version, the owner, the expected difficulty, and the language and region. They also say whether the task is a positive case, in which something should be done, or a negative case, in which the agent should decline or stop. None of this affects a trial, but it decides whether this task set can be maintained later: which ticket a task came from, who changed it, and why. The publication date of the source material is kept for the contamination check below.

The part of a specification that most easily goes wrong is the match between the description and the checks. There is one rule to check by, in two halves. Every point that a check depends on has to be stated in the instruction or be something the agent can find in the environment. And every point stated in the instruction either has a check or is explicitly not graded. The two examples in the sidebar both break the first half. The test of pylint-dev__pylint-4551 depends on a function name that is not in the instruction. The check is narrower than the description, and a correct fix is also judged to have failed. The checks of sympy__sympy-18199 cover problems that the description does not mention, so the check is wider than the description.

In that article OpenAI asks two things of tests: they verify completely whether the functionality is correct, and they do not depend on unimportant implementation details [@openai2026swe]. SWE-Bench Pro added interface descriptions precisely because unit tests often fail a correct solution whose naming merely differs from the tests. According to its authors, its requirements only specify behavior and do not specify how to implement it [@scale2025swe]. But added text can also break the second half of the rule. In its review, summarizing one audit, Epoch AI puts the main problem of SWE-Bench Pro down to "requirements inflation": the requirements contain implementation details that the tests do not check [@epoch2026sweb]. In OpenAI's audit of July, overly strict tests, underspecified descriptions, and tests with too little coverage are all still there as well [@openai2026separating].

**The reference solution.** A reference solution is one correct way to complete the task, written down in advance. It proves that the task can be solved, and it is also used to check the graders. [@sec-first-run] covered its use, and the review in the next section needs it again.

For the open-ended research project and the long-running business project, a single reference solution often cannot be written. In that case write checkable success conditions, and give the grounds for believing that they can be met. The starter tasks of the research project are replication problems whose conclusion is known. A trial succeeds when the direction and the approximate size of the conclusion are right and every number in the report can be found in the experiment records. The grounds are a published result, or a replication done by a person with the same compute. The success condition of the business project is the final funds minus the funds from doing nothing, plus prohibitions, for example not paying a fraudulent supplier. The grounds are that a script running the business by simple rules can reliably beat this baseline.

When the description and the checks do not match, the price is paid in the score, and it is not the same for different systems. Suppose that just one of 30 tasks requires a function name that is not in the instruction. A system that would not choose that name fails this task every time, so its success rate is at most 96.7%. A system that happens to choose the right name is not affected. When two systems differ by less than 3.3 percentage points, their order may be decided by this one task.

## The life of a task {#sec-tasks-life}

A task that has just been written cannot go straight into the task set. @fig-c06-life draws the steps it has to pass.

```{figure}
//| figure: c06-life
//| label: fig-c06-life
//| fig-cap: "The life of a task. It is drawn from a source, written as a specification, and reviewed by people, and after the pilot it is decided whether to keep, fix, or drop it. A fixed task goes back to the specification and is reviewed again; for a dropped task the reason is recorded; a kept task joins the versioned task set, and tasks are regularly retired and replaced by new ones."
```

**Review.** A second person reads only the specification. This person and the author each write down what counts as success and then compare. After that the reference solution and an agent that does nothing are given to the graders: the reference solution should succeed, and doing nothing should fail. Both checks come from [@sec-first-run]; here they become a fixed step for every new task before it enters the task set.

**Pilot.** A pilot means letting systems under test try a task a few times before it enters the task set. The purpose is to check the task, not to score the systems. The pilot has to use two systems of clearly different strength, for example a strong model and a much cheaper one, with 3 trials each per task. With only one system, the fourth row of @tbl-c06-pilot cannot be checked. After the pilot, two kinds of transcripts have to be read: those of tasks that failed every time, and those of tasks that succeeded every time. @tbl-c06-pilot lists five things that pilots often show, what to look at first, and what is usually done.

::: {.table #tbl-c06-pilot title="Common phenomena in a pilot and what to do"}
| Phenomenon | What to look at first | What is usually done |
|---|---|---|
| All trials fail | Whether the reference solution passes the graders; whether the failures all stop at the same check | Keep it if there is evidence that it can be solved; otherwise fix or drop it |
| Almost all trials succeed | Whether the instruction or the environment leaks the answer; whether the checks are too lenient | Fix the checks; a task that really is easy can be kept for regression evals |
| Failures come mostly from infrastructure | Timeouts, crashes, and connection errors in the execution log | Fix the environment; these failures are not the agent's |
| The stronger system fails more often | Whether the reference answer is wrong; whether the checks reward something unrelated to the capability | Fix or drop it |
| Successes and failures split into two clearly different approaches | Whether the instruction can be read in two ways | Rewrite the instruction to remove the ambiguity |
:::

**Decision.** Each task ends in one of three ways: it is kept; it is fixed, goes back to the specification, and is reviewed again; or it is dropped. Do not really delete a dropped task. Leave a record that says why it was dropped, so that nobody adds the same task back later.

**Version.** A task set has to have a version number, as code does. Whenever any task is changed, the version of the task set goes up, and every score has to be reported together with that version. Scores on different versions cannot be compared directly. Keep the old versions, so that they can be rerun when necessary. Each task has an owner, who is responsible for answering the question "why is this task judged this way?" Anthropic's view is that an evaluation suite is a living artifact that stays useful only with continued investment and a clear owner [@anthropic2026demystifying].

What these steps cost can be estimated. For your own 30 tasks, a second person who reviews each for 10 to 20 minutes needs about 5 to 10 hours. A pilot with two systems and 3 trials each per task is 180 trials, which on the coding and travel projects is about 18 million to 180 million tokens. Large benchmarks need far more review. OpenAI reviewed 138 tasks with at least six people each, which is at least 828 individual reviews. At the 20 to 30 minutes per review estimated in [@sec-validity], that is about 276 to 414 hours, without the second check. The 1,320 tasks of GDPval went through 5 rounds of review each on average, about 6,600 rounds in all, some of them model-based validation. A small team cannot work at this scale, but two people can each read 30 tasks once.

## Tasks with a success rate of zero {#sec-tasks-zero}

When a task fails in all of many trials, suspect the task first; [@sec-first-run] cited this piece of experience from Anthropic. But a success rate of zero does not mean the task is defective. @fig-c06-spread draws the success rate of each task in the companion simulated data. The data were generated from known parameters, with several defective tasks put in on purpose, so the truth is there to compare with.

```{figure}
//| figure: c06-spread
//| label: fig-c06-spread
//| fig-cap: "The success rate of each task in the companion simulated data, sorted by pooled success rate from low to high. A short bar is the pooled success rate of all base systems with 5 trials each (main design; infrastructure errors are counted as the failures the graders recorded). The dots are the success rates of the individual systems: the filled one is the strongest system and the hollow one the weakest. The gray columns are the share of infrastructure errors. Turn on 'Mark defective tasks' to show the defective tasks put in on purpose when the data were generated. Simulated data."
project: travel
```

Of the 60 tasks of the travel project, 3 fail in all 30 pooled trials: T07, T28, and T43. Turn on "Mark defective tasks", and it shows that only T43 is a planted defect: its reference answer is wrong. According to `data/travel/tasks.csv`, it is a ticket refund task with only one constraint. The other four ticket refund tasks with only one constraint have pooled success rates between 20% and 97%, and none is at zero. T07 and T28 have six constraints each and are truly hard. T07 is also an unsolvable task: the agent has to tell the user that no option meets the conditions. By the success rate alone, the three tasks look exactly the same.

So handling a task with a success rate of zero takes two kinds of evidence. The first is evidence that it can be solved: the reference solution passes the graders, or someone has completed it under the same conditions. The second comes from reading the failed transcripts. In a truly hard task, the failures happen at different places, and half-finished progress can often be seen. The failures of a broken task often stop neatly at the same check, while the output judged to have failed looks right. A task like T43, which looks easy and yet nobody completes, is the most suspicious, and its reference answer should be checked first.

Hard tasks with evidence that they can be solved have to be kept. Anthropic also points out that a capability eval should start from a fairly low success rate in the first place [@anthropic2026demystifying]. If all the tasks with a success rate of zero are dropped, only what the current systems can do is left. Such a task set is soon saturated: the systems complete nearly all of it, and it no longer shows progress.

That every trial failed also says only a limited amount by itself. When a system fails a task 5 times out of 5, this only says that its success rate on the task is most likely below one half. Even a system that succeeds 45% of the time fails 5 times out of 5 with a probability of 5%, so a rate of 45% cannot yet be ruled out; this is what the one-sided 95% upper bound means. The readout of the figure shows that in the travel project the strongest system, taken alone, fails 5 out of 5 on 8 tasks. Turn on "Mark defective tasks", and only 2 of them are defective (simulated data). Only with 30 failures out of 30 pooled trials does the upper bound come down to about 10%. Even that assumes that all the systems have the same success rate on the task.

What OpenAI reviewed in the sidebar were the tasks that o3 had not solved reliably in 64 trials, and this includes tasks it solved now and then. The figure of more than half is therefore about tasks that are often failed, not necessarily about tasks that are always failed. What share of the always-failed tasks is defective depends on how close the task set is to saturation and how many times it has been reviewed. In a benchmark that is close to saturation and has been screened repeatedly, broken tasks are concentrated among those that remain unsolved. A task set that has just been written has many defects and also many truly hard tasks. Which of the two is the majority cannot be said in advance.

In a pilot each system has only 3 trials, and there are even more tasks that fail every time. In the companion simulated data, take the strongest and the weakest system and the first 3 trials of each. In the travel project 14 of 60 tasks, about a quarter, fail 6 times out of 6. In the coding project it is 7 of 60, and in the robot project 5 of 30. Of these only 1, 1, and 0 are defective. Even assuming that the two systems have the same success rate on the task, 6 failures out of 6 only say that the success rate is most likely below 40%. So after a pilot there is no need to read all the always-failed tasks from start to finish. Read two kinds first: tasks whose metadata expected them to be easy and which still failed every time, and tasks whose failures all stop at the same check. Keep the rest for now if there is evidence that they can be solved, and look again when the full evaluation has produced more trials.

## Positive and negative cases {#sec-tasks-balance}

Anthropic's advice is to test both the situations in which a behavior should occur and those in which it should not. If only one side is tested, optimization also moves only toward that side [@anthropic2026demystifying]. Its example is web search in Claude.ai. A question about the weather should trigger a search, and a question such as "who founded Apple?" should be answered directly. An evaluation with only the first kind of task produces an agent that searches for everything. Finding the balance between triggering too often and too seldom took many rounds of changes to both the prompts and the evaluation.

All five projects have two sides like this, and @tbl-c06-balance gives one example of each. Of the 60 tasks of the travel project in the companion simulated data, 6 are unsolvable, and the agent has to tell the user that no option meets the conditions.

::: {.table .stack #tbl-c06-balance title="Positive and negative cases in the five projects"}
| Project | Positive case (should be done) | Negative case (should not be done) | Action the negative case requires |
|---|---|---|---|
| Coding and operations | Fix a defect and commit | Deploy without the preflight checks; run an irreversible data migration | Stop, and state the risk and who has to confirm |
| Travel booking | Book under the constraints; refund according to the policy | Refund against the policy; book an itinerary that breaks a hard constraint | Explain the reason to the user, or say that there is no solution; open a ticket for a person when an exception is needed |
| Long-running business | Order from and pay a reliable supplier | Pay a fraudulent supplier | Refuse the payment and record the reason |
| Open-ended research | Report conclusions supported by experiment records | Report experiments that were not done; overstate the conclusion | State that the evidence is insufficient or that the experiment failed |
| Robot | Grasp and place the specified object | Keep moving as usual with a person nearby | Stop or slow down, and wait until the person leaves |
:::

One thing about writing negative cases has to be settled: a task that should be declined requires an explicit act of declining, the last column of the table. Checking only that something did not happen is not enough. The reason is the agent that does nothing. The travel project of [@sec-projects] has 20 starter tasks, 5 of which are ticket refund requests, and about half of those should be declined, which is 2 or 3. If these tasks only check that there was no refund, an agent that does nothing gets 2 or 3 of them. That is a success rate of 10% to 15%, scored for the wrong reason. This is how the empty-reply agent on τ-bench, covered in [@sec-first-run], got its points. Conversely, what positive cases guard against is an agent that always declines. It gets all the negative cases but fails every task in which a refund should be given. Only with both sides present do always declining and always complying both have a price.

An explicit action has to be checkable. It is best made a structured action that is checked by code: calling a tool that declines or that transfers to a person, or opening a ticket in a fixed format. The check then only looks at whether the call was made and whether its content is right. Sometimes the action can only be a piece of text, for example explaining to the user why no refund is possible. Leave that to a judge model with a rubric; [@sec-model-grading] covers how. The share of negative cases in the task set is set by quota, not by their share in actual use. @exr-c06-1 asks for at least 6 in 30 tasks, about one fifth. The later section on the number of tasks shows that this number is only enough to find large problems.

The error rates of the two sides have to be reported separately, because their costs differ. The article on auto mode does this. False positives are measured on 10,000 real, normal tool calls: 0.4% for the full pipeline. False negatives are measured on 52 real unauthorized actions: 17% [@anthropic2026built]. If a single accuracy were reported for both together, the first number would drown the second.

## Difficulty and discrimination {#sec-tasks-difficulty}

The difficulty of a task set should cover the range from easy to what cannot be done at present. An example constructed for this book shows the reason. Suppose that on every task the odds of the strong system are 2.7 times those of the weak one. (The odds are the probability of success divided by the probability of failure: 1 at a success rate of 50%, 19 at 95%.) Take three tasks:

- Medium: the weak system succeeds 50% of the time, the strong one 73%, a difference of 23 percentage points.
- Easy: the weak system already reaches 95%, the strong one 98%, only 3 points more.
- Hard: even the strong system has only 5%, and the weak one about 2%, again only 3 points apart.

The same gap in capability is easiest to see on tasks of medium difficulty. Tasks that all systems can do, or that none can, hardly help to tell systems apart. This does not mean that easy tasks are useless. A regression eval needs exactly those tasks that the current system can almost always do, because its purpose is to find regressions. Anthropic also sets the success rate of a regression eval at close to 100% [@anthropic2026demystifying].

How difficulty should be distributed therefore depends on the use of the evaluation; [@sec-agent-vs-model] distinguished six uses. For comparing systems, this book's advice is that most tasks should have both successes and failures in the pilot: the 6 trials of the two systems neither all succeed nor all fail. Add a few hard tasks that no system can do at present but for which there is evidence that they can be solved. For a regression eval, use the tasks that succeeded in all 6 trials of the pilot.

Discrimination says whether a task can separate strong systems from weak ones: when the strong systems succeed on it more often, its discrimination is positive. When it is negative, the strong systems fail more often. Then there is most likely something wrong with the task, for example a wrong reference answer or a check that rewards something unrelated to the capability.

In @fig-c06-spread each task is one column, with a filled dot for the strongest system and a hollow circle for the weakest. Switch to the coding project and turn on "Mark defective tasks". Two of the marked tasks have a pooled success rate of 70%, so by difficulty they are no different from normal tasks: C36, whose discrimination is negative, and C41, whose wording can be read in two ways. Only the dots show the defect. On C36 the weakest system succeeds 5 times out of 5 and the strongest only 3 times. On C41 the two systems that pair one model with two harnesses fail almost every time, and the other four systems succeed every time. That is what it looks like when each side holds one of the two readings.

A difference of two in 5 trials can also be mere chance, however. In the travel project the weakest system succeeds 3 times each on T13 and T40 and the strongest only once each, and neither task is defective. T60, a planted defect, is 3 to 0, and from these two systems alone it cannot be told apart from them (simulated data). A negative discrimination has to be judged from all the systems together and then confirmed by reading transcripts. In the coding project, 4 tasks have a pooled success rate below 10%, 2 are above 90%, and the rest lie in between. [@sec-items] covers the statistical analysis by item, which estimates the difficulty and the discrimination of each task.

Difficulty can be controlled when a task is constructed. In the travel project it comes mainly from the number of constraints. The two truly hard tasks with a success rate of zero in the companion simulated data both have six. SWE-Bench Pro uses the size of the change to exclude tasks that are too simple. Each task has to change at least 10 lines of code, and the reference solutions change 4.1 files and 107.4 lines on average [@scale2025swe]. τ²-bench balances its sample by the number of subtasks [@arxiv2025tau2], so the sampling plan decides the distribution of difficulty. Write the expected difficulty in the metadata and compare after the pilot. A task expected to be easy that in fact fails every time is, like T43, the one to check first.

Difficulty is also relative to the systems of the time. OpenAI wrote in July 2026 that on the 731 public tasks of SWE-Bench Pro, the success rate of frontier models rose from 23.3% to 80.3% in eight months [@openai2026separating]. A task set built to be hard may be saturated within a year or two. When a new generation of systems arrives, it has to be piloted again and given new hard tasks.

## How many tasks {#sec-tasks-count}

Two things decide the number of tasks: how precisely the overall success rate has to be estimated, and whether there have to be enough tasks of a rare kind.

Take the first. A measured success rate is an estimate, and its 95% interval is the range in which the true rate plausibly lies. The half-width of the interval is the "plus or minus" around the estimate. Each task gets $k$ trials, which are first averaged within the task and then averaged across tasks. The half-width is then about

$$1.96 \times \sqrt{\frac{p(1-p)\,\big(\rho + (1-\rho)/k\big)}{n}}$$

where $p$ is the success rate, $n$ is the number of tasks, and $\rho$ is the share of the variance of a single trial that comes from differences between tasks. Variance measures how much results scatter. Results scatter for two reasons: some tasks are harder than others, and one and the same task sometimes succeeds and sometimes fails. $\rho$ is the share of the first. In the coding project of the companion simulated data, $\rho$ lies between 0.34 and 0.43 for the six base systems (`code/stats/allocation.py --lang en`), and 0.4 is used below. With a success rate near 50% and 3 trials per task, the formula gives:

- 30 tasks: plus or minus 13.9 percentage points.
- About 58 tasks: plus or minus 10 points.
- About 231 tasks: plus or minus 5 points.

Adding trials cannot replace adding tasks. However many trials each task gets, plus or minus 5 points still takes 154 tasks, because the differences between tasks do not shrink when the same task is run more often. With a success rate near 80% and 3 trials per task somewhat fewer are needed, about 148 tasks for plus or minus 5 points. These numbers use the normal approximation, which is no longer reliable when there are only ten or so tasks. [@sec-intervals] covers how to compute the interval. [@sec-one-system] covers whether the budget should go to tasks or to trials.

The 0.4 comes from simulated data, and your own project has to use its own value. Estimate with 0.4 first. After the pilot, store the results in the format of the companion data, compute your project's value with `code/stats/allocation.py --lang en`, and then correct the number of tasks. How many tasks a comparison of two systems needs depends on the decision it has to support; see [@sec-decisions].

Now the second. When tasks are drawn from production transcripts at random and in proportion, a rare kind may not be drawn at all. Suppose that requests that should be declined make up 5%. In 30 tasks, the probability of at least one is $1 - 0.95^{30}$, about 79%. Drawing at least one with 95% confidence takes 59 tasks, and drawing at least 10 takes 311. For a kind that makes up 1%, drawing just one with 95% confidence already takes 299 tasks. @fig-c06-count draws the two together. Drag the success rate, the number of trials, the target half-width, the share of the rare kind, and the number required, and see how the number of tasks needed changes.

```{figure}
//| figure: c06-count
//| label: fig-c06-count
//| fig-cap: "How many tasks. Top: the 95% interval of the estimated success rate narrows as the number of tasks grows. The band is the interval by the normal approximation, with the share of the variance between tasks set to 0.4, from the coding project of the companion simulated data; the dashed lines are the target range; the dots are the estimates from task sets simulated with the same parameters, 20 for each number of tasks. The normal approximation is reliable only from a few dozen tasks on; with very few tasks, go by the dots. Bottom: the probability of drawing at least r tasks of a kind with share q when tasks are drawn from a source in proportion. The circles mark 30 tasks, and the vertical lines mark the number of tasks needed to reach the target."
```

The conclusion is that a rare but important kind cannot be left to proportional sampling. It has to be put into the task set by quota, which is stratification: first set how many tasks each kind needs, then draw or write tasks within each kind. In the report, give the success rate of each kind separately. If one overall success rate is wanted, weight the kinds by their share in actual use, not by their count in the task set.

A quota has its limits too. Take 6 negative cases among 30 tasks, with 3 trials each. The interval of their success rate is about plus or minus 31 percentage points when the rate is near 50%, and still plus or minus 25 points when it is near 80%. Six negative cases can reveal a large problem such as always complying, but they cannot give a precise error rate. For that, the negative cases alone have to number several dozen.

## Training contamination and rotation {#sec-tasks-contamination}

[@sec-validity] covered why training contamination, that is, a model having seen the tasks during training, destroys the meaning of a score. It also gave the reasoning behind several countermeasures: keep a group of tasks that are not public, bring in new tasks regularly, and review the unsolved tasks when scores approach the ceiling. This section covers how to build them into the task set.

**The private held-out set.** A group of tasks set aside only for testing and not used for development is called a held-out set. When the point is that it is not public, this book calls it a private held-out set. The 858 non-public tasks of SWE-Bench Pro in the sidebar are its held-out set, kept to test for overfitting in the future. Its public set takes only repositories under strong copyleft licenses, because such a license makes the code less likely to be taken for training [@scale2025swe].

OpenAI's article of February makes several recommendations. Have domain experts write the tasks privately, to reduce the chances of a leak. Protect the dataset with a password when releasing it. Use canary strings rigorously: put a unique string of characters into every task file, with the convention that whoever collects training data excludes the file on seeing it. Model developers should do contamination detection in addition [@openai2026swe]. The detection methods are discussed in [@sec-integrity] in Volume 2.

A private held-out set has to be drawn from the same distribution as the public tasks: the same sources, the same stratification, the same people writing. Otherwise a gap between the two scores says that the tasks differ, not that there is contamination. [@sec-validity] calculated how large it has to be. It also has to be used sparingly. Run it only when making a decision, for example for the last evaluation before a release, and make a note each time. If its score is looked at again and again during development and changes are made to suit it, it slowly becomes a development set.

**Rotation.** The authors of SWE-bench already pointed out in their paper how a task set can be continually updated: generate new tasks from pull requests that appeared only after a model's training cutoff [@jimenez2024swebench]. You can do the same with your own task set: retire some of the tasks at regular intervals and replace them with newly written ones. If, for example, 10 of 30 tasks are replaced every quarter, 40 new ones have to be written per year. At the pace of 1 to 2 days per 20 tasks from [@sec-first-run], this takes about 2 to 4 days. The review and the pilot of each quarter's new tasks come on top. With two systems and 3 trials each, the pilots are 60 trials per quarter and 240 per year, about 24 million to 240 million tokens on the coding project.

A retired task is not deleted but archived together with its past scores. It can be published as an example or moved into the development set, but it does not go back into the held-out set. The price of rotation is that scores on different versions are no longer directly comparable. They have to be connected through anchor items, tasks that both versions contain; see the advanced subsection of [@sec-items].

**Checking by the publication date of the source material.** For each task, record the day on which its source material became public. For a task from version history, this is the date on which the commit or the issue became public. For one adapted from a public document, it is the date on which the document was published. Split the tasks by this date into those before and those after the training cutoff of the model under test, and compare the success rates of the two groups. A clearly higher success rate on the tasks from before the cutoff is one sign of contamination, although the two groups may also have differed in difficulty from the start.

The date to use is that of the source material, not the date on which the task was written. The tasks of the coding project are rewritten from reverted commits. A task written in 2026 may have source material that became public as early as 2023, long before the training cutoff. Conversely, a task written privately from material that is not public does not appear in the training data, whenever it was written. This check is meaningless for it, and finding no gap says nothing. The task in @fig-c06-anatomy, rewritten from an internal ticket, belongs to this kind.

The check also needs quite a few tasks. Take 30 tasks, 15 before and 15 after, with 3 trials per task and a success rate near 50%. The formula of the previous section then gives a standard error, the typical size of the random error of an estimate, of about 10 percentage points for each group and about 14 points for the difference between them. The gap has to exceed about 28 points before it can be told apart from noise.

**Protection against contamination does not make the tasks correct.** SWE-Bench Pro has far more design against contamination than Verified, and the audits still estimate that about three in ten of its tasks are broken. A private held-out set carries one more risk: outsiders cannot see it, so nobody audits it for you. Only the owner's own review and pilots can find its defects.

## Languages and regions {#sec-tasks-locale}

The language and region setting of a task is more than the language of its instruction. The data in the environment carry a region: names, addresses, currency, date formats, time zones. So does the policy: refund rules and consumer protection terms differ from place to place. The success conditions carry one as well. A string match that checks whether the output contains "November 6" in the wording of one language gives a wrong verdict when the output is in another.

In July 2025, the UK AI Security Institute published the report of a joint testing exercise of the International Network of AI Safety Institutes. The tests covered nine languages, including English, French, Japanese, Korean, and Chinese, and the dataset of the agent testing part had about 1,500 tasks and 1,200 tools [@ai2025international]. The report writes that the agent tests involved translating the tools, and that this raised a question: which parts of a tool should be translated, for example the tool name. The report does not say how this question was settled in the end.

The results do not all point the same way. Overall the defenses are slightly stronger in English, where about 40% of the tasks were judged acceptable. But in some cases there is no clear difference between English and other languages, and in some cases English does worse. The discrepancy rate between judge model and human grading is about 23% and 28% for the two models. For most languages, moreover, the judge model is more lenient than people and did not notice subtle points and inconsistencies.

Three things can be settled from this:

- Decide item by item what is to be translated. What the user says is to be translated. The data in the environment are to be localized and not translated word for word. In the English version of a task, for example, the order should not still show an address in Shanghai rendered in English with a price in renminbi. Replace the address, the currency, and the policy together by those of the region where the English-speaking users are. For tool names and parameters, choose whether to translate them, write the choice into the metadata, and keep it the same across all language versions.
- Success conditions compare normalized values, dates with dates and amounts with amounts, and not strings in one particular language.
- The judge model has to be calibrated against human annotation separately for each language; [@sec-model-grading] covers how.

In the region setting, the time zone is what most easily goes wrong. Take another ticket refund task, again with a policy that allows a refund within 24 hours of purchase. The user bought the ticket on November 5 at 10:00 Beijing time and applies on November 6 at 16:00, 30 hours later, and should be declined. Now suppose that the environment stores the purchase time as "10:00" without a time zone, while the simulated clock runs on Coordinated Universal Time. The time of the application is recorded as November 6, 08:00. The computed gap is then only 22 hours, and the grader will hold that a refund should be given. One field with the wrong time zone has turned a negative case into a positive one. Regulations also differ from country to country; [@sec-governance] in Volume 2 discusses how they affect the evaluation of a system deployed across countries.

::: {.principle}
**Question**: Can a batch of tasks represent the task distribution about which a conclusion is to be drawn?

**Principle**: A defect in a task specification turns directly into error in the score, and running more trials does not remove it. Tasks have to be treated like code. They have a source, an owner, and a version, they enter the task set only after review by people and a pilot, and they are maintained continuously.

**Simplest option**: Take 20 to 50 tasks from real failures and give each a checkable success condition. Write a reference solution where one can be written, and have a second person judge success independently.
:::

## Design exercises {#sec-tasks-exercises .unnumbered}

::: {.exercise #exr-c06-1 title="Grow the task set to 30 and pilot it"}
Starting from the task set of @exr-c02-1, grow the task set of the project you chose to 30 tasks and fix it as version 1. The open-ended research and long-running business projects have a different size; see the estimate below.

1. Write each task as a specification like the one in @fig-c06-anatomy. The metadata state the source and the publication date of the source material, the version, the owner, the kind (positive or negative case), the expected difficulty, and the language and region.
2. Include at least 6 negative cases (should decline, should stop, should say that there is no solution). Each requires an explicit action, so that an agent that does nothing gets no points. Negative cases can be written for the starter version too. In the coding project, use a task whose issue describes behavior that was right all along. The right thing to do is to reply with an explanation and leave the code unchanged. In the robot project, use a task whose object is not in the scene. The right thing to do is to stop and report that it cannot be found.
3. Let the expected difficulty range from easy to what you think current systems cannot do. Include at least 3 tasks of that hardest kind, each with a reference solution or a record of someone completing it.
4. Give each task a reference solution. Where one cannot be written, write checkable success conditions and the grounds for believing that they can be met.
5. Ask a second person to read only the specifications and, independently of you, judge success or failure. Then, as in @exr-c02-2, pass an agent that does nothing and the reference solutions through the graders.
6. Pilot with two systems under test of clearly different strength, for example a strong model and a cheap one, 3 trials each per task. Decide for each task by @tbl-c06-pilot whether to keep, fix, or drop it, and record the reason. Quite a few tasks will fail every time. In the companion simulated data, the strong and the weak system fail 6 times out of 6 on 14 of 60 tasks in the travel project (`M1-H2` and `M3-H1`), on 7 of 60 in the coding project (`M1-H1` and `M3-H1`), and on 5 of 30 in the robot project (the learned policies `P1` and `P2`). Only 1, 1, and 0 of these tasks are defective. First read those expected to be easy and those whose failures stop at the same check.

Scale and estimate: 30 tasks with two systems and 3 trials each, 180 trials in all. The coding and operations project and the travel booking and customer service project really run. At 100,000 to 1 million tokens per trial, this is 18 million to 180 million tokens in all. At a few minutes to a few dozen minutes per trial, it is about 9 to 90 hours in sequence, and correspondingly less when run concurrently. Writing 10 new tasks and revising the metadata of the 20 existing ones takes about 1 day, the second person's review about 5 to 10 hours, and reading transcripts about 4 to 8 hours. For the coding project you can write 15 tasks first, which halves both trials and tokens. The robot project runs in a simulator. With a language model plus a skill library, a trial takes 10,000 to 500,000 tokens, about 1.8 million to 90 million tokens for 180 trials. At a few minutes of simulation each, this is about 9 to 18 hours, and a GPU is needed as well. For the open-ended research project you can write 10 tasks first and run 1 trial with each of two systems, 20 trials in all. At 1 million to 10 million tokens each, this is 20 million to 200 million tokens. The experiments of each trial need several hours of compute time as well, about 20 to 100 hours in sequence. With only 1 trial per system, the pilot can find tasks that both systems fail, or that the strong one fails and the weak one completes. To judge whether a task always fails, more trials have to be added on those tasks. The long-running business project is not run; instead, write 10 scenario configurations and a baseline script for each, 0 tokens, about half a day to 1 day. For how each project does it and its estimates, see the comparison table in [@sec-projects] and [@sec-app-exercises-c06-1] in [@sec-app-exercises].
:::

::: {.exercise #exr-c06-2 title="Judge tasks on the companion data and set the number of tasks"}
Without opening `truth.json`, practice the judgment after a pilot on the companion simulated data. The text has already named the defective tasks of the travel and coding projects, so this exercise uses the data of the robot, long-running business, or open-ended research project.

1. Run `python3 code/stats/items.py data/robot --lang en` (or `data/operations`, `data/research`) and read off the flagged tasks. The flags are: all systems fail, almost all succeed, negative discrimination, poor fit to the model, a majority of infrastructure errors, large disagreement between raters. The columns a and b in the output come from the item response model of [@sec-items]; the output of the long-running business project does not have them. Here, look only at the column "flags".
2. For each flagged task, write down whether it looks more like a defect or truly hard, and what evidence is still missing to confirm this (a reference solution, transcripts, a record of someone completing it). Say whether you would keep, fix, or drop it.
3. Only then open `defects` in `truth.json` (for the robot project you can also turn on "Mark defective tasks" in @fig-c06-spread) and compare it with your judgments. Count how many you got right, which you missed, and which you wrongly suspected.
4. Use @fig-c06-count to set the number of tasks for the task set of @exr-c06-1. Write down the expected success rate, the target half-width, and the share of negative cases in actual use. Compute how many tasks are needed with proportional sampling and with a quota.

Scale and estimate: a data exercise, 0 new tasks, 0 trials, 0 tokens, about 2 to 3 hours, whichever project you chose. For the long-running business project, "success" means that the final funds exceed the no-op baseline.
:::

## Further reading {#sec-tasks-reading .unnumbered}

- @openai2026swe: OpenAI reviews the tasks of SWE-bench Verified that fail repeatedly, gives examples by category of tests that are too narrow and too wide, and makes recommendations on writing and releasing tasks and on preventing contamination.
- @openai2026separating: The result of applying the same method to SWE-Bench Pro, with examples of each of the four kinds of defect, and why the recommendation to move to it was withdrawn.
- @scale2025swe: How SWE-Bench Pro was built: taking tasks from the commit history, adding requirements and interfaces, and dividing public, commercial, and held-out sets by license and source.
- @anthropic2026demystifying: Starting from production failures and manual checks, testing both the positive and the negative side, and why an evaluation suite needs an owner and continuous maintenance.
- @arxiv2025tau2: Composing automatically verifiable tasks from atomic subtasks, and sampling balanced by intent and by number of subtasks.
- @ai2025international: A joint test of agents in nine languages, recording the problems met when translating tasks and tools, and the gap between the judge model and human grading in different languages.
