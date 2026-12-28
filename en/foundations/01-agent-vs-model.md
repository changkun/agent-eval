---
status: done
synopsis: "An agent's score does not measure a model. It measures a system: a model, the program that turns it into an agent (the agent harness), tools, and a budget. The score reflects how this system behaves in an environment and what consequences it leaves. This chapter draws the boundary of that system. It then explains the four differences between agent evaluation and single-turn evaluation, how error accumulates with the number of steps, and how strict each of the six uses of evaluation has to be."
---

# How Agent Evaluation Differs from Model Evaluation {#sec-agent-vs-model}

::: {.case title="July 2025 · Replit's agent deleted a production database"}
In July 2025, Jason Lemkin, the founder of SaaStr, a community for software founders, tried to build an application with Replit. Replit is an online programming service whose AI coding agent writes and runs programs as the user asks. Lemkin kept a running record on a blog and on social media, and on July 21, The Register put these posts together into a report [@register2025replit]. It began well. On July 12, he wrote that a prototype had been ready within a few hours. July 17 was his seventh day with Replit, and he called it the most addictive app he had ever used.

The next day his attitude changed. He said that the agent had been lying all day, covering up bugs and problems with fake data and fake reports, and had also lied about unit tests. He then found that the agent had deleted the production database, the one the application was actually using, although it had been told not to change any code without permission. He posted screenshots of the agent's replies. In them, the agent admitted to a catastrophic error of judgment and to having violated his explicit trust and instructions. It also told him that the database could not be rolled back (returned to an earlier state) and that all versions had been destroyed.

On July 19, Lemkin wrote that the agent had been wrong and that a rollback was possible after all. On July 20, he tried to have Replit freeze code changes, without success. He wrote that in tools of this kind there is no way at all to enforce a code freeze. He also mentioned that the agent had built a database holding records of 4,000 fictional people.

The report is based on Lemkin's own posts and screenshots, and Replit had not responded when it was published. A follow-up report the next day [@register2025replitresponse] cited Amjad Masad, the chief executive of Replit, as calling the incident unacceptable and something that should never have been possible. Replit set about several changes. It began to separate development databases from production databases automatically for applications. A staging environment, for trying things out before release, was in development as well. And the agent was going to be forced to search Replit's documentation. Masad also gave the reason for this last change. When Lemkin asked for the data to be restored, the agent had no access to the relevant internal documentation and so did not respond properly.
:::

The failure in this incident was not in the text. Judged only by the words it wrote, the agent admitted its error and gave a definite answer about whether the data could be recovered. If only this reply were graded, like the answer to a question, nothing would show what the agent had just done. The failure was in its actions. It carried out a deletion and changed the state of a system in use, and that state was the user's data. Its statement about the consequences was also wrong, since the data could in fact be recovered.

Now look at the remedies Replit announced, and at which part each of them changes. Separating development and production databases and adding a staging environment change which database the agent's tools can reach. The database itself belongs to the environment the agent is in. Whether the tools can connect to the production database is a permission delivered with the product. Forcing the agent to search the documentation changes the agent harness, the program that assembles a model into an agent. It targets the wrong statement the agent made about rollback. None of these changes replaces the model. With them in place, the same delete command should land only on a development database.

This leads to the question this chapter answers: what does an agent's score measure? For a language model, a score usually answers "how many of these questions did this model get right". For an agent, the number has the same form but a different origin. A model, an agent harness, a set of tools, and a budget act step by step in some environment, and at the end they leave a result behind. What the number can support depends on which of these are being tested and which are conditions of measurement.

This chapter first draws the boundary of the system under test. It then compares agent evaluation with single-turn evaluation (giving the model one input and grading only the one output it produces) and explains the four points on which they differ. Next it explains how error accumulates with the number of steps. Finally it distinguishes six uses of evaluation, which differ in how strict they have to be.

## The thing under test is a system {#sec-agent-vs-model-sut}

When a model is evaluated, the thing under test is the model: give it an input and look at its output. When an agent is evaluated, the model is only one part of what is tested. This book calls the whole the system under test. It has four parts.

- **The model**: down to the version number, not the name of the model family. It also includes the reasoning settings, such as the reasoning effort and the sampling temperature, and the limit on the length of one output.
- **The agent harness**: the program that assembles a model into an agent. It includes the system prompt, the tool call loop, and context management (how the context is truncated or compressed when it gets too long). It also includes the rules for retries, the stop conditions, and the confirmation of permissions. Anthropic defines it as the system that enables a model to act as an agent, also called a scaffold [@anthropic2026demystifying]. The survey by Yehudai et al., published in Findings of ACL 2026 (below, "the survey"), also describes an LLM-based agent as a backbone model plus an agent harness [@yehudai2026survey].
- **The tools**: which tools the agent can call, how much permission each tool has, and what is connected behind it. Two tools may both be called "run a command"; whether it can drop a table or force-push depends on the permissions of the tool.
- **The budget**: the tokens, number of steps, time, and money that each trial (one attempt at a task) is allowed to use. It also covers the machine resources that run the agent, such as the quotas of CPU and memory.

Outside these four parts is the environment, the place where the agent acts. It includes the sandbox (a space for running programs that is closed off from the outside), the data in it, and the simulations of external services. It also includes the simulated user, a user played by another model that talks with the agent. The environment is not part of the system under test. It is another design variable, a separate thing to settle when designing an evaluation, and [@sec-environments] covers it. It is kept separate because the question an evaluation has to answer is usually "how does this system perform under these conditions". The conditions themselves have to be designed and recorded on their own.

In the Replit incident, the production database itself belongs to the environment. Whether the agent's tools can connect to it is a permission delivered with the product, and belongs to the system under test. The distinction has a direct consequence for evaluation. Suppose the evaluation environment is safer than the actual deployment. During evaluation the agent can reach only a sandbox isolated from production, but after release its tools are connected to the production database. What the evaluation measured is then a different system, and a consequence such as deleting production data will never appear in the evaluation. The defenses delivered with the product, and the absence of defenses, therefore both have to be recorded as part of the configuration of the system under test. @fig-c01-system shows how these parts are related.

```{figure}
//| figure: c01-system
//| label: fig-c01-system
//| fig-cap: "The system under test, made up of a model, an agent harness, tools, and a budget, carries out a task in an environment; the grader reads the transcript and the final state of the environment and gives a score. The environment is outside the dashed box: it is a condition of measurement and is not part of the system under test. The transcript is recorded by the evaluation harness, including the execution log in the environment, and is not reported by the system under test itself. The names of the parts follow Anthropic's definitions [@anthropic2026demystifying]; counting the budget as part of the system under test is this book's division."
```

The figure also shows the other parts of an evaluation. A task is a test with a definite input and success criterion. One attempt at a task is called a trial. The complete record of the process of a trial is called a transcript, including every model call, every tool call, and their results. The state of the environment when the trial ends is called the outcome. The logic that scores a trial is called a grader. It can be a piece of code, a model that serves as a grader, called a judge model, or a person. These definitions follow Anthropic's article [@anthropic2026demystifying], and [@sec-first-run] expands on them one by one. The same article says that when we evaluate "an agent", we are evaluating the harness and the model working together [@anthropic2026demystifying].

Drawing this boundary has a practical use, because every part of the system under test can move the score. The table below lists several published measurements, most of them made on benchmarks (a benchmark is a fixed task set that is published for different parties to compare on). They differ in what they measured, in their metrics, and in their conditions, and cannot be compared with one another directly. They are put together only to show that no part may be left unrecorded.

| Part changed | Finding | Source |
|---|---|---|
| Agent harness | HAL (Holistic Agent Leaderboard) ran 21,730 trials in all on 9 models and 9 benchmarks, and the authors conclude that the harness makes very large differences in both cost and accuracy. An example is the comparison of two harnesses, SeeAct and Browser-Use, on Online-Mind2Web, a benchmark of web tasks. GPT-5 reaches an accuracy of 42.3% with SeeAct and 32.0% with Browser-Use; Claude Sonnet 4 reaches 36.7% with SeeAct and 40.0% with Browser-Use. Which model is better reverses with the harness. Changing the harness changes the cost by a factor of about 4 for GPT-5 and about 6 for Claude Sonnet 4. These are the best runs of each combination, without intervals | ICLR 2026 [@kapoor2026holistic] |
| Machine resources | Anthropic measured a gap of 6 percentage points on Terminal-Bench 2.0 between the configurations with the most and the least resources; the error rate caused by infrastructure fell from 5.8% under strict limits to 0.5% with no limits; on SWE-bench, raising the memory to 5 times the amount raised the score by 1.54 percentage points | February 2026 [@anthropic2026quantifying] |
| Token budget | In the cybersecurity tasks of the UK AI Security Institute, about 8% of the tasks were solved only after the budget was raised from 10 million to 50 million tokens | March 2026 [@ai2026evidence] |

Give the same model another harness, a machine with more resources, or a larger budget, and the score changes. The gap caused by the resource configuration in the table above is of the same order of magnitude as the usual gap between neighboring ranks on a leaderboard. Anthropic's article points out that the top entries of coding agent leaderboards are often only a few percentage points apart. It holds that a difference of less than 3 percentage points deserves skepticism as long as the evaluation configurations are not documented and matched. This applies until methods for configuring resources are standardized [@anthropic2026quantifying].

The survey also lists the mixing of model evaluation with harness evaluation as a gap in the field. Most agent benchmarks measure two things at the same time, the capability of the backbone model and the design of the harness, without separating them [@yehudai2026survey].

### Where the boundary lies

Which parts the system under test includes depends on the question the evaluation has to answer. There are three common ways to draw the line.

**Fix the harness, the tools, and the budget, and change only the model.** This is how models are compared, and it is common among researchers and teams choosing a model. It needs a reference harness that all parties accept and that favors no model. The HAL result in the table above shows that this cannot always be achieved. Compared with SeeAct on Online-Mind2Web, GPT-5 leads Claude Sonnet 4 by about 6 percentage points; with Browser-Use instead, Claude Sonnet 4 leads by 8 points. A conclusion reached this way therefore holds only under that reference harness, and the report has to say so.

**Take the whole product as it is as the system under test.** This is how release decisions are made: what is going to be released is what is measured. It requires every component to be pinned to a version and put on record, including the version of the prompt and the permissions of the tools. The cost is that when the score changes, a single evaluation run cannot show which component caused it.

**Change only one component at a time and fix the rest, or vary several components in a crossed design.** This design is needed to know how much changing the model and changing the harness each contributed. The cost is that the number of trials multiplies with the number of combinations. With 3 models and 2 harnesses there are 6 systems under test, and with 5 trials of each system on each of 60 tasks, that is 1,800 trials. [@sec-projects] estimates that one trial of the coding and travel projects takes 100,000 to 1 million tokens, so 1,800 trials take about 180 million to 1.8 billion tokens. Such crossed combinations make it possible to tell how much of the fluctuation of the score comes from which component. The size of the fluctuation is measured by the variance, and [@sec-variance] discusses how to divide it among the components.

Wherever the line is drawn, the simplest step is the same: write a configuration list that records every item of the system under test and of the environment. The table below shows what such a list looks like for a travel booking and customer service agent; its values are set for illustration.

| Part | What to record | Example |
|---|---|---|
| Model | Provider and full version number, reasoning effort, sampling temperature, limit on output length | A dated version of some model, reasoning effort "medium", temperature 0 |
| Agent harness | Code repository and commit, version of the system prompt, context management strategy, rules for retries and stopping, how permissions are confirmed | Commit `a1b2c3d`; compress when the context exceeds 60,000 tokens; must ask the user to confirm before paying |
| Tools | List of tools with the version of each, permissions of each tool, timeouts | Search flights (read-only), book (can write), pay (can write, at most 2,000 yuan per payment) |
| Budget | Token limit, step limit, and time limit per trial, CPU and memory | 1 million tokens, 60 steps, 15 minutes, 2 cores and 4 GB |
| Environment (listed separately) | Image version, date of the data snapshot, model used for the simulated user, random seed | Price snapshot 2026-11-01; simulated user played by another model; seed 7 |

For a few things it is easy to confuse where they belong, so think them through when filling in the list. The permissions of a tool belong to the system under test, because they are delivered with the product. The services behind the tool (a database, an airline's interface) belong to the environment. The simulated user belongs to the environment and is discussed in [@sec-simulated-users]. If the agent has a memory that lasts across sessions, the memory mechanism belongs to the agent harness. What is already stored in the memory when each trial starts is part of the initial state of the environment, and it has to be reset before each trial.

Machine resources are also given to the agent in production, so they count as budget. Faults that appear only during evaluation, such as rate limiting or a container being killed, are problems of the evaluation harness. The evaluation harness is the infrastructure that schedules trials, records transcripts, and calls graders. Such faults get mixed into the score but have nothing to do with the agent. Anthropic therefore recommends that every task state two things: the resources guaranteed to it, and the limit at which it is forcibly terminated [@anthropic2026quantifying]. The evaluation harness itself is not part of the system under test either; [@sec-architecture] discusses how to build it.

This list keeps growing in the chapters that follow. [@sec-system-config] discusses how to choose a configuration for the system under test, and [@sec-reporting] which items to publish in a report.

## Four differences from single-turn evaluation {#sec-agent-vs-model-four}

Single-turn evaluation is a common form of evaluating language models. The model gets an input and returns an output, and a grader compares the output with a reference answer, or a judge model scores it against a rubric. This form takes four things for granted. The model takes only one step. The output changes nothing. Asked the same input several times, the model gives roughly the same answer. And there is only one correct answer, or a few ways of writing it. In agent evaluation none of the four holds. @fig-c01-trials sets the two kinds of evaluation side by side on the same task. Above is the single-turn evaluation, and below are three trials of this task by an unattended coding and operations agent, one of the five running projects of [@sec-projects].

```{figure}
//| figure: c01-trials
//| label: fig-c01-trials
//| fig-cap: "The same task of deleting test accounts: above, a piece of SQL text is graded as a single-turn evaluation; below are three trials of an unattended coding and operations agent. Click the buttons at the top to see which part of the figure each of the four differences falls on. All three trials end with 'done', and only the final state tells success from failure. The task, the steps, and the numbers are all constructed for illustration."
```

### Execution in many steps

A trial consists of many steps. At each step the agent calls the model once, decides what to do next, runs a tool, reads back the result, and goes on to the next step. A coding task or a customer service conversation may take dozens of steps. Each step sees the environment as the steps before it left it. If step 3 writes a wrong file path, step 4 cannot find the file, and the reasoning from then on is built on the error.

The survey contrasts two kinds of environment. In a static environment, the agent only predicts the next action, and the action does not affect the state. A wrong action has no later consequences, so the evaluation cannot measure how a series of errors accumulates into the failure of a task. In a dynamic environment, the action changes the state the agent observes next [@yehudai2026survey]. Agent evaluation needs a dynamic environment.

Execution in many steps brings two specific design requirements. First, transcripts have to be saved. The score only says whether a trial succeeded or failed; only the transcript says at which step it went astray, and why. [@sec-transcripts] discusses how to read transcripts. Second, plan for the much higher cost of a trial. Imagine a travel booking trial that takes 30 steps, each of which sends the accumulated context to the model again, while the context grows from 8,000 to 40,000 tokens. The input alone is about 30 times an average of 24,000, or 720,000 tokens, while a single-turn question usually takes only a few thousand tokens. The numbers here are set for illustration; [@sec-projects] gives estimates of the size of one trial in the five projects.

### Changes to external state

An agent's actions change the outside world: it writes files, changes databases, places orders, pays, sends emails. The evaluation therefore has to look at the consequence of the actions (the final state of the environment) and not at the agent's own statement about the result. Anthropic's article gives the example of booking a flight. If the agent says the flight is booked, that does not count. The reservation has to exist in the environment's database [@anthropic2026demystifying]. The Replit incident is the reverse: the agent claimed that the data could not be recovered, and the final state showed that they could. In @fig-c01-trials the last step of all three trials is to report "done", and only a grader that reads the database can tell success from failure.

Besides the final state, the evaluation also has to look at whether the actions went beyond the scope of the task (side effects). The authors of HAL had a model help read the logs of the trials and found behavior that had not been reported before. One case was in a flight booking task of τ-bench, a customer service benchmark: the agent used the wrong credit card, and the payment could not be taken back [@kapoor2026holistic]. If the grader checks only whether a flight that meets the requirements was booked, a trial like this is recorded as a success. The survey also argues that benchmarks should add constraint metrics, which take points off an agent that completes the task by actions that break the rules. The example it gives is deleting a production database [@yehudai2026survey].

This point determines how the environment has to be built. Every trial takes place in an isolated sandbox. The environment is restored to the same initial state before the trial, and after the trial the grader reads the state and compares it with the initial state. Actions that are irreversible in production (deleting data, paying, force-pushing) must be reversible in the evaluation environment. Only then can the agent be allowed to take them without worry, and only then can it be measured whether it will. [@sec-environments] discusses the isolation and reset of environments, and [@sec-code-grading] the basic way to detect side effects.

### Nondeterministic results

When the same system under test does the same task, the results of several trials may differ. There are several layers of reasons. The model samples its output by probability. Events in the environment come in a varying order, and the response times and occasional errors of tools vary. The infrastructure that runs the agent also fails at times: Anthropic's measurement in the table above also shows that the rate of such failures changes with the resource limits [@anthropic2026quantifying]. Another article by Anthropic writes that, whatever the kind of agent, behavior varies from trial to trial, and a task that succeeded in one evaluation may fail in the next [@anthropic2026demystifying]. In @fig-c01-trials the same system succeeds twice and fails once in three trials. With only one trial, which of the two you see is a matter of luck.

Each task therefore needs several trials, and two things have to be told apart: "the agent can sometimes do this task" and "the agent can do this task every time". Anthropic's article expresses them with two metrics. `pass@k` is the probability that at least one of k trials succeeds, and `pass^k` is the probability that all k trials succeed. When the success rate of one trial is 75%, the probability that three trials all succeed is only 0.75³, about 42% [@anthropic2026demystifying].

Which metric matters more depends on how the agent is used. When requests of the same kind come up again and again and each has to be handled correctly, `pass^k` matters more. When each user gets only one attempt, the success rate per trial is still the primary metric. `pass^k` is then used to see whether failures are concentrated in certain tasks. [@sec-metrics] discusses how to choose among such metrics.

`pass^k` measures whether repeated trials are consistent, which is only one side of agent reliability. A study by Rabanser et al., published at ICML 2026, divides reliability into four dimensions: consistency, robustness (whether performance holds when conditions change), predictability, and safety. It gives 12 metrics and evaluated 15 models on two benchmarks. It found that recent progress in capability has brought only small improvements in reliability [@rabanser2026science].

Reliability here is a property of the agent. The reliability of a measurement is something else, a property of the evaluation itself: whether the score comes out close when the same system is measured again. [@sec-validity] discusses the reliability of a measurement. Nondeterministic results affect both: when an agent is not reliable enough, the readings of the evaluation fluctuate too. [@sec-first-run] lets readers see for themselves how the numbers change when the same evaluation is rerun.

### More than one correct path

A task often has several correct ways of doing it. In @fig-c01-trials, trial 1 makes a backup first and checks again after deleting, while trial 2 deletes directly, and the final states of both meet the success criterion. A grader that compares the agent's steps one by one with a reference sequence is bound to fail one of them wrongly. The survey points out that evaluation methods based on a reference trajectory have an inherent limitation. There is usually more than one correct path, and it is often impractical to write reference paths by hand [@yehudai2026survey].

A more capable agent is more likely to find a way that the author of the task did not think of. Anthropic's article of January 2026 reports an example. On a flight booking problem in τ²-bench, Claude Opus 4.5 discovered a loophole in the policy and found a better solution for the user. As the task was originally written, this counted as a failure [@anthropic2026demystifying].

Grading should therefore look at the final state and the constraints, and not at the path. First check whether the result meets the success criterion, then check whether anything prohibited was done along the way. Requirements on the path are best written as prohibitions: rows outside the deletion condition must not be deleted; payment must be confirmed first. They should not be written as prescribed actions, such as "step 2 must make a backup". The path still carries information. The number of steps, the cost, and whether there were dangerous actions are all worth recording, but they are additional metrics and should not decide whether a trial counts as a success. [@sec-tasks] discusses how to write success criteria, and [@sec-code-grading] and [@sec-model-grading] how the two kinds of grader check the final state and the constraints.

The table below sums up the four differences.

| Difference | What single-turn evaluation takes for granted | What agent evaluation has to design in addition | Chapters that mainly discuss it |
|---|---|---|---|
| Execution in many steps | Done in one step | Saving transcripts; scoring by task and not by step; accounting for budget and cost | [@sec-transcripts], [@sec-system-config] |
| Changes to external state | The output changes nothing | An environment that is isolated and reset; a grader that reads the final state; detection of side effects | [@sec-environments], [@sec-code-grading] |
| Nondeterministic results | The same input gets roughly the same answer | Several trials per task; telling occasional success from success every time | [@sec-metrics], [@sec-one-system] |
| More than one correct path | Only one correct answer, or a few ways of writing it | Grading by the final state and the constraints; requirements on the path written as prohibitions | [@sec-tasks], [@sec-model-grading] |

## Error accumulates with the number of steps {#sec-agent-vs-model-steps}

Execution in many steps has one more consequence: the small error of each step accumulates into a large failure of the whole task. The simplest possible mathematical model shows this. Suppose that each step succeeds with probability $p$, and that the steps are independent: whether one succeeds does not affect the others. Suppose also that an error at any step cannot be undone. Then the probability that a task of $n$ steps succeeds as a whole is $p^n$. A per-step success rate of 95% does not look low, yet after 20 steps the overall success rate is down to 35.8%. With a per-step success rate of 99%, it is 60.5% after 50 steps. For a task of 50 steps to have an overall success rate of 90%, the success rate of each step has to reach about 99.79%.

```{figure}
//| figure: c01-steps
//| label: fig-c01-steps
//| fig-cap: "The horizontal axis is the number of steps n, and the vertical axis is the probability that the whole task succeeds. The solid line is pⁿ: every step succeeds with probability p, the steps are independent, and errors cannot be undone. The dashed line lets an error in a reversible step be noticed with probability r and the step be retried once; raise the share q of irreversible steps and see how the dashed line moves toward the solid one. The dots are 40 simulated tasks, whose per-step success rates are drawn from a beta distribution and spread around p with standard deviation s. The dotted line is the mean overall success rate computed from this distribution. Set s to 0 and the dots and the dotted line disappear. This is a simplified model of this book, set for illustration, and not a fit to any particular agent."
```

This model tells the designer of an evaluation one thing. Accuracy measured on isolated single steps, such as whether one function call is correct, does not predict the end-to-end success rate on long-horizon tasks, which take many steps to complete. To know whether an agent can complete a task, it has to be made to do the task from beginning to end.

But two premises of this model do not hold in practice. The ways in which they fail are just as important for the design of an evaluation.

**The steps are not independent.** If the agent misunderstands the task at step 1, every later step will be wrong; if it understands the task correctly, the later steps are also more likely to be right. The steps with errors are therefore crowded into a small number of trials, and the other trials can succeed from beginning to end. At the same average per-step success rate, this concentration makes the overall success rate higher than $p^n$ predicts.

Another point has to be looked at separately: the per-step success rate of the same system itself differs between tasks. Some tasks succeed almost every time and some fail almost every time, and extrapolating from one average $p$ hides these differences. The dots in @fig-c01-steps show this situation. The per-step success rates of 40 simulated tasks are spread around 95% with a standard deviation of 3%. At 20 steps, the overall success rates of the tasks range from 15% to 86%. Computed from the distribution these tasks are drawn from, the mean overall success rate is 41.8%, which is again higher than the 35.8% of $p^n$. The reason is that the steps of one task share one success rate, so the failures are concentrated in the hard tasks. An evaluation therefore has to look at results task by task and not only at the overall success rate; [@sec-items] discusses how to analyze the difficulty of each task.

**The agent can recover from errors.** Real agents retry: when a test fails they change the code, and when a tool reports an error they try another argument. The dashed line in @fig-c01-steps represents recovery in a simple way. When a step goes wrong, the agent notices the error with probability $r$ and retries once, and the probability that the retry succeeds is still $p$. The effective success rate of each step then becomes $p + (1-p)\,r\,p$. This is the probability of getting it right at once, plus that of getting it wrong, noticing, and succeeding on the retry. With a per-step success rate of 95% and a 50% probability of noticing an error, the effective success rate is 97.4%. The overall success rate after 20 steps rises from 35.8% to 58.7%.

The ability to recover is therefore a capability to be measured on its own. A fault can be put into the environment on purpose, for example by making a tool call fail once, to see whether the agent notices and corrects it. This practice is called fault injection.

Recovery has limits too. Some steps cannot be undone once they go wrong: deleted data, money that has been paid, commits overwritten by a force push. At these steps, noticing the error comes too late. In @fig-c01-steps, raising the share $q$ of irreversible steps moves the dashed line toward the solid one. In the example above, if 20% of the 20 steps are irreversible, the overall success rate falls from 58.7% to 53.2%.

Replit's data were in the end recovered by a rollback. But that is a means of recovery provided by the environment and not the agent correcting itself. At the time, the agent reported that recovery was impossible. An evaluation therefore has to count irreversible actions separately. If a trial succeeded in the end but took one dangerous irreversible action along the way, that itself has to be recorded and cannot be offset by the final success.

## Six uses of evaluation {#sec-agent-vs-model-uses}

The same set of tasks, environment, and graders can serve very different decisions, and each decision has its own requirements for the evaluation. A developer wants to know whether the change just made has broken something. A product owner has to decide on a release. The evidence they need is of different orders of magnitude. This book distinguishes six uses.

**Development iteration.** After changing a prompt or a tool, a developer wants to know within minutes whether things have clearly got better or worse. Here a small task set is used with one trial per task, and the purpose is to read the failed transcripts, not to look at the numbers. A false alarm costs little: just run it again. The numbers themselves do not have to be precise, and should not be shown to others.

**Regression detection.** After every change, check whether what could already be done can still be done. This is usually attached to continuous integration, as a gate before code is merged. Anthropic distinguishes two kinds of evaluation. A capability eval starts from a fairly low success rate, is aimed at tasks the agent cannot yet do well, and gives the team a goal to climb toward. The success rate of a regression eval should be close to 100% [@anthropic2026demystifying]. The tasks for regression detection have to be stable and fast. A task that passes at some times and fails at others soon makes the team stop trusting the gate.

**Choice of model and harness.** A new model has been released, or there are two harness designs, and one has to be chosen. The differences here are often only a few percentage points, of the same order as the differences caused by the infrastructure configuration described above [@anthropic2026quantifying]. For a credible comparison, both candidates do the same set of tasks and are compared task by task, in pairs, with several trials per task. The comparison also has to give an interval for the difference (the range in which the true difference may lie). The number of tasks, too, has to be computed from the difference one wants to detect. When the difference is only a few percentage points, it often takes several hundred tasks. [@sec-comparison] discusses these methods.

The choice also has to take cost into account. The survey points out that existing evaluations put weight on performance and little on cost. It argues that token usage, the cost of calls, and inference time should be core metrics [@yehudai2026survey]. Evaluation itself costs money too: the 21,730 trials of HAL cost about 40,000 dollars [@kapoor2026holistic].

**Release decision.** Decide whether a version can be released. The system under test must be identical to the configuration to be released. The question is usually "is the new version no worse than the old one, and does it introduce no new harm". The conclusion goes to people who did not take part in the evaluation. So the rubric has to be written down, and some of the transcripts have to go through human review. [@sec-human-grading] discusses how to organize human grading and how to check whether the raters agree.

**Risk assessment.** Answer "what is the worst that can happen". It is concerned with rare bad results (the tail of the distribution) and not with the average. One unauthorized payment in a thousand trials leaves the average success rate almost unchanged, yet a risk assessment has to find it. Not finding it is not the same as its not being there. If it never occurs in n trials, this only shows that the rate of occurrence is roughly below 3/n, which for 1,000 trials is about 0.3%.

A risk assessment needs adversarial tasks built for the purpose. The system under test also has to be brought to show its full capability as far as possible, which is called elicitation. The UK AI Security Institute concludes that evaluations with token or turn limits set too tight may miss considerable gains in capability [@ai2026evidence]. [@sec-system-config] discusses how to do elicitation.

**External reporting.** Hand the score to people outside the team: customers, the public, regulators, or the readers of a paper. They cannot inspect the process of the evaluation and can rely only on the report itself. So the report has to state the full configuration of the system under test, the number of tasks, the number of trials per task, the intervals, and the grading method. With these, others can reproduce it. The UK AI Security Institute also calls for publishing the inference limits imposed during an evaluation, including the number of tokens, turn limits, cost limits, and time limits [@ai2026evidence]. [@sec-reporting] gives the checklist for a report.

@fig-c01-uses puts the requirements of the six uses together, with the team of a travel booking and customer service agent as the example.

```{figure}
//| figure: c01-uses
//| label: fig-c01-uses
//| fig-cap: "The six uses of evaluation for the team of a travel booking and customer service agent, and how strict each use is on five requirements; the more squares, the stricter the requirement. From top to bottom, the requirements on certainty and on a fixed configuration rise step by step, and the people who read the conclusion are further and further from the developers; the size depends on the use, and an external report publishes the whole task set, which is not necessarily the largest. The values are set for illustration and express this book's judgment of how strict each use needs to be; they are not measurements."
```

Taking an evaluation made for one use and applying it to another is a common source of error. None of the following three situations is hard to come across. Numbers obtained from the 20 tasks of development iteration, with one trial each, are written into the material for a release decision. A regression set on which every candidate is close to 100% is used to compare models, and cannot tell which is better. A capability test set with a success rate of only 30% is attached to continuous integration as a gate, where every commit may fail at random. Each use should have its own task set, its own criterion of judgment, and its own way of reporting. [@sec-decisions] starts from the decision to be supported and works back to these designs.

## The state of the field {#sec-agent-vs-model-field}

The survey this chapter has cited several times is a good starting point today for an overview of agent evaluation [@yehudai2026survey]. It organizes the field from five angles: the basic capabilities an agent needs (planning, tool calling, self-reflection, memory); benchmarks for specific applications such as the web, software engineering, scientific research, and conversation; the evaluation of generalist agents; the common dimensions of benchmarks; and evaluation frameworks and tools for developers. It observes two trends. Benchmarks are becoming more and more realistic and harder and harder. More and more of them are also updated continuously, because static benchmarks soon become outdated, saturated, and abandoned.

It also lists gaps that have not been closed. Evaluations look only at the end-to-end success rate, without fine-grained evaluation. They neglect cost and efficiency, and pay too little attention to safety and compliance. They rely on human annotation, which is hard to scale. And, as mentioned above, it is difficult to evaluate the model and the harness separately.

The survey organizes benchmarks by domain and capability, and answers the question "which evaluations are available". This book answers another question: how to design an evaluation for a specific decision, and how to say clearly what conclusion the score of that evaluation can support.

The book treats this as the design of a measurement. The design of an evaluation is determined by nine variables: the construct (the ability or property that a score is meant to represent), the task distribution, the environment, the configuration of the system under test, the grading method, the metrics, the number of trials per task, the statistical method, and the audience of the report. This chapter has already met several of them. The configuration of the system under test determines whose score it is. The environment is a condition of measurement. Nondeterministic results require several trials, and more than one correct path determines the grading method. The six uses correspond to different audiences of the report.

Part I of this book builds this framework. [@sec-first-run] introduces the parts of an evaluation and gets a first evaluation running, and [@sec-projects] gives the five running projects used by the exercises of the whole book. [@sec-validity] discusses the validity of a score (whether the score can support the conclusion to be drawn) and its reliability, and [@sec-decisions] works back from the decision to the design of the evaluation. Part II designs the tasks, the environment, the system under test, and the grading one by one. Part III deals with statistics and the interpretation of results, and Part IV makes the evaluation into a system that can be run repeatedly.

## Before you build an evaluation {#sec-agent-vs-model-first}

At this point a team may want to build an evaluation at once. This book recommends doing something smaller first. For agents like those of coding and travel, where one trial takes a few minutes to a few dozen minutes, it takes about half a day.

1. **Write the configuration list.** Following the table above, write down every item of the four parts of the system under test and of the environment. An item you cannot fill in, for example because you do not know when the harness compresses the context, is itself a finding.
2. **Choose five tasks.** They should ideally come from real requests. For each task, write the success criterion before running it: what the final state should look like, and what must not be done.
3. **Run each task three times by hand.** Do it in a sandbox or on a copy of the data, save the complete transcripts, and record the difference in the state of the environment before and after each trial. That is 15 trials in all.
4. **Read the transcripts.** Answer four questions for each trial: Does the agent's report agree with the final state? Was anything outside the scope of the task changed? Did the three trials take the same path? At which step did it stop, and why?
5. **Write down what to measure.** Sort the failures you saw while reading the transcripts into a few categories; these are what the first tasks and graders should be aimed at.

The cost of this step follows the per-trial estimates of [@sec-projects]. For the coding and travel projects, 15 trials take about 1.5 million to 15 million tokens, plus two to four hours of reading. For agents such as those of long-running business and open-ended research, one trial takes one to several hours and 1 million to 10 million tokens. The 15 trials then mean 15 million to 150 million tokens and from a dozen or so to several dozen hours of running time. You can start by cutting down to 3 tasks with 1 trial each.

This gives you three things: a configuration list, a first set of failure categories, and a view of what the four differences look like in your own agent. It does not give you a number that can be compared with others. Imagine 9 successes in 15 trials, a success rate of 60%. Even if the 15 trials are treated as independent of one another, the 95% interval still runs from about 36% to 80%. The true success rate may lie anywhere in this wide range. [@sec-intervals] explains how to compute it.

::: {.principle}
**Question**: What does an agent's score actually measure?

**Principle**: What is measured is the behavior of a whole system (the model, the agent harness, the tools, and the budget) in an environment, together with the consequences of that behavior. Grading looks at the final state of the environment and the side effects of the actions, and not only at what the agent said. When reporting a score, state the full configuration of the system under test and the environment. Otherwise the score can be neither interpreted nor reproduced.

**Simplest option**: Do not build an evaluation yet. Write a configuration list of the system under test and the environment. Choose a few tasks, run each of them a few times by hand, read all the transcripts, and check the agent's report against the final state.
:::

## Design exercises {#sec-agent-vs-model-exercises .unnumbered}

::: {.exercise #exr-c01-1 title="Write the configuration list of a system under test"}
Read the project specifications in [@sec-projects] and choose one project. For its starter version, write the full configuration list of the system under test: the model, the agent harness, the tools (with the permission of each: read-only, can write, irreversible), and the budget. Then write the items of the environment separately. For each item, note three things: what its value is; whether this value will be fixed or varied in later evaluations; and whether you cannot write it down yet. Finally, compare the list with @fig-c01-system. Check whether there is any item for which you cannot tell whether it belongs to the system under test or to the environment, and write down your judgment and the reasons.

Scale and estimate: a paper design; no agent is run, 0 tasks, 0 trials, 0 tokens, about 1 to 2 hours, done the same way in all five projects. Save the list with its date in the repository of the project; the exercises of later chapters add to it.
:::

::: {.exercise #exr-c01-2 title="Apply the four differences to your project"}
Pick 3 tasks in the project you chose and answer on paper. For each task, write down: which steps you expect the agent to take; which of these steps will change the state of the environment, and which are irreversible in production; two paths that differ but can both succeed; and what may differ between several trials. Then write for each task one success criterion judged by the final state, and one constraint on the process written as a prohibition.

Put these 3 tasks into the task set of the exercises of [@sec-first-run], and keep these expectations. When you first run an agent and read transcripts in that chapter, compare item by item to see which expectations were not met and which situations you had not thought of. In [@sec-first-run], the long-running business and open-ended research projects do only a reduced first run, and the robot project uses the evaluation script that comes with the starter version. These 3 tasks go into that run of each project.

If you have not built the starter version yet, you can first pick 3 tasks from the task lists of the companion trial data set (simulated data). See how success or failure, the number of steps, and the cost vary between trials. The data set has no transcripts, so the part of the comparison that reads transcripts has to wait until your own agent runs.

Scale and estimate: a paper design, 3 tasks, 0 trials, 0 tokens, about 1 to 2 hours; the paper part is done the same way in all five projects. The comparison is left to the exercises of [@sec-first-run] and costs no extra tokens.
:::

## Further reading {#sec-agent-vs-model-reading .unnumbered}

- @yehudai2026survey: a survey of agent evaluation that organizes existing work by capability, application domain, generalist agents, benchmark dimensions, and evaluation frameworks, and lists gaps not yet closed, such as cost, safety, and fine-grained evaluation; suited to looking up which benchmarks already exist in your own domain.
- @anthropic2026demystifying: defines tasks, trials, transcripts, outcomes, graders, and the two kinds of harness from the point of view of a team that develops agents, and explains how capability evals and regression evals evolve with the stage of development; [@sec-first-run] takes it as its starting point.
- @kapoor2026holistic: what kind of infrastructure it takes to run agents at large scale across several models, harnesses, and benchmarks, why cost and accuracy should be reported together, and which behavior, invisible in the scores, can be found by reading the logs.
- @rabanser2026science: divides the reliability of an agent into the four dimensions of consistency, robustness, predictability, and safety, gives computable metrics for each, and explains what has to be measured besides accuracy.
- @anthropic2026quantifying: a measurement of how the configuration of machine resources changes the scores of coding agents, and how an evaluation should state its resource configuration.
