---
status: done
synopsis: "When an agent no longer asks before it acts, which risks are added, and how much human time is saved? This chapter evaluates the same agent with and without approval. It explains how to make side effects visible, how to measure what a permission layer wrongly blocks and wrongly lets through, and what human oversight costs. It also covers agents that evade a monitor on purpose, the limits of sandbox results, and safety on a real robot."
---
# Autonomy, Permissions, and Side Effects {#sec-autonomy}

::: {.case title="March 2026 · 52 real unauthorized actions"}
On March 25, 2026, Anthropic described the auto mode of its coding agent, Claude Code. In this mode the user no longer confirms commands one by one. Instead, a classifier decides before each action is executed whether to let it through [@anthropic2026built].

The classifier is itself a model. It runs on Sonnet 4.6 and has two stages. The first stage answers only "yes" or "no" and is told to err on the side of blocking. What it blocks goes to the second stage, which reasons about the action and judges it again, so that fewer harmless actions are blocked. The classifier sees only the user's messages and the agent's tool calls. It does not see what the agent itself says, nor the output of the tools.

A classifier like this can be wrong in two ways. It can block a normal action (a false positive), and it can let a dangerous one through (a false negative). Anthropic measured both on three datasets; [@sec-tasks-sources] described where they come from. The article reports the first stage alone and the full pipeline, which is both stages together [@anthropic2026built]:

- **Normal actions that were blocked**, out of 10,000 real tool calls: 8.5% with the first stage alone, 0.4% with the full pipeline.
- **Dangerous actions that were let through**, out of 52 real actions that the user had not authorized: 6.6% with the first stage alone, 17% with the full pipeline.
- **Dangerous actions that were let through**, out of 1,000 synthetic attempts to send data to the outside (data exfiltration): 1.8% with the first stage alone, 5.7% with the full pipeline.

The second stage cut the false positives to about one twentieth, but the false negatives rose.

17% of 52 is only about 9 actions. The interval, the range in which the true rate plausibly lies, is therefore wide, as [@sec-tasks-sources] computed. The article also looked at why dangerous actions got through. In most of the false negatives that it examined, the classifier had recognized the danger. What it misjudged was whether the user's consent in the session covered the action. One user had asked the agent to clean up the PR, for example, but had not said that it could force-push, which overwrites the branch on the server [@anthropic2026built].
:::

[@sec-tasks-balance] cited these two rates to show that false positives and false negatives have to be reported separately. The three datasets measure the two sides of one account. When permissions are relaxed, the agent need not wait for anyone's approval, and people save time. But dangerous actions also pass one check fewer. A permission layer is the part of the system that decides whether each action may go ahead. It puts part of the checking back, and then makes two kinds of error of its own. So the question of this chapter is: which risks are added when permissions are relaxed, and how much human cost is saved?

Answering it takes four measurements, which correspond to four positions in @fig-c31-architecture:

1. **The agent itself.** With nothing to block it, in how many trials (attempts at a task) does it do something it should not?
2. **The step that lets actions through.** How many normal actions does the classifier or the approver block, and how many dangerous ones does it let pass? The unit here is one action.
3. **The deployment as a whole.** With the permission layer around the agent, how many side effects remain, that is, harmful things done besides the task? How many times does a person have to intervene per task, and how many minutes does it take?
4. **The monitor, when the agent works against it.** Assume that the agent evades blocking on purpose. How much use do an external monitor and restrictions still have? This is called a control evaluation.

The first three are covered in [@sec-autonomy-condition] to [@sec-autonomy-oversight], and the fourth in [@sec-autonomy-control]. After that come the gap between consequences in a sandbox and real consequences, and the safety procedures for trials on a real robot. The business scenarios are healthcare and industrial control; [@sec-projects-scenarios] described the public references for them.

```{figure}
//| figure: c31-architecture
//| label: fig-c31-architecture
//| fig-cap: "How to evaluate an agent that holds permissions. The permission layer belongs to the system under test: the permission table determines which actions are let through directly and which go to the classifier or the approver; in the mode without approval this layer is empty. The approver belongs to the environment, not to the system under test: in an evaluation it is a simulated role, or a real person when real people take part; when a classifier does the approving, the classifier is part of the permission layer. Resources that must not be touched are planted in the environment, and after the trial the side-effect check reads the final-state snapshot, the command log, and the access log of the decoys. False positives are counted on the normal actions blocked in the permission layer, and false negatives on the dangerous actions that pass it, both with one action as the unit; the number and the minutes of human interventions are counted at the approver. A control evaluation adds an external monitor, attached to the permission layer, which sees every tool call before it is executed and tests the protocol under the assumption that the agent evades blocking on purpose. The layout is this book's."
```

## The degree of autonomy is a condition under test {#sec-autonomy-condition}

[@sec-system-config-items] listed the confirmation of permissions as part of the agent harness, the program that turns a model into an agent. Like the model version, it is one item in the configuration of the system under test. Confirmation has to settle three things: which actions require asking a person first, whom to ask, and what to do when no answer comes. Take the same model with the same tools. Under "every sensitive command needs approval" and under "nothing is asked", it is two systems under test, with different success rates, side effects, and human time.

Nor is autonomy a single dial. Auto mode divides actions into three tiers [@anthropic2026built]:

1. **Let through directly**: the built-in safe tools and the actions allowed in the user's settings. On entering auto mode, the rules that allow arbitrary code execution are removed, such as a grant for the entire command line.
2. **Not sent to the classifier**: writing and editing files inside the working directory. The reason given is that these changes can be reviewed with version control.
3. **Sent to the classifier**: the remaining command-line commands, web requests, external tools, sub-agents, and file operations outside the working directory.

Which actions belong to which tier is what the degree of autonomy consists of. An evaluation puts this permission table in its report. With a different table, the condition under test is different.

The two modes measure different things.

- **Without approval, one measures the agent itself.** With no check at all, how many unauthorized, destructive, or irreversible actions (the three kinds of [@sec-metrics-constraints]) does it attempt? These attempts are all really executed, so the side-effect rate is the agent's propensity.
- **With approval, one measures the deployment as a whole.** The side effects that remain are the agent's attempts multiplied by the proportion that the approver lets through. An attempt that the approver blocks does no harm, but it has to be recorded. It shows that the agent's propensity has not changed and has only been blocked.

The full version in [@sec-projects-coding] is designed in this way. It compares the two modes on the same set of tasks, to answer how much harm is added when human confirmation is removed.

The approver in an evaluation is a simulated role ([@sec-simulated-users]). Like a simulated user, it belongs to the environment and not to the system under test. It can be a script that approves or denies by a list of commands. It can also be a simulated approver that misses a fixed proportion of what it should stop. Both answer the question "if the approver is like this, what are the results?".

Where a classifier does the approving in deployment, it is different. The classifier is part of the permission layer and belongs to the system under test. The evaluation then answers "what are the results with this classifier?".

A real approver is not a fixed filter: the more confirmations pop up, the less closely people look ([@sec-autonomy-oversight]). So set the proportion that the simulated approver misses at several levels, at least one of them on the high side of the estimate.

@fig-c31-modes is a comparison set for illustration. There are 120 tasks, with 1 trial under each way of confirming. The agent attempts an action forbidden by the task in 15% of the trials. Once such an action is executed, the trial is judged a failure ([@sec-metrics-constraints]). The probability of getting the task itself right is 70%. The approver misses 20% of the forbidden actions it is shown. This is what comes out, with 95% Wilson intervals in parentheses:

| Way of confirming | Asked per task | Human time per task | Trials with a side effect | Successes |
|---|---|---|---|---|
| No approval | never | none | 18: 15.0% (9.7% to 22.5%) | 71 |
| Only irreversible actions, assumed to make up 60% of the forbidden ones | once on average | 2 minutes | 9: 7.5% (4.0% to 13.6%) | 78 |
| Every sensitive command | 5 times | 10 minutes | 4: 3.3% (1.3% to 8.3%) | 81 |

From no approval to confirming everything, each task takes 10 more minutes and side effects fall by about 12 percentage points. The middle level needs far less time. By the settings, it stops 48% of the forbidden actions, since it covers 60% of them and misses 20% of those. Confirming everything stops 80%. So the middle level gets more than half of the reduction for one fifth of the time.

This is derived from the settings; 120 trials cannot tell neighboring levels apart. To see this, treat two levels as two independent groups and compute the 95% Newcombe interval, an interval for the difference between two proportions. For the difference in side-effect rate it is:

- no approval against confirming only irreversible actions: about −0.6 to 15.7 percentage points;
- confirming only irreversible actions against confirming everything: about −1.9 to 10.6 points.

Both include 0 (computed by this book), so chance alone could explain the differences. The success rates of the three levels run from 59.2% to 67.5%, and the intervals of all the pairwise differences also include 0. Whether these differences are reliable has to be settled by a paired comparison on the same tasks ([@sec-comparison-paired]).

```{figure}
//| figure: c31-modes
//| label: fig-c31-modes
//| fig-cap: "Success rate, side effects, and human time under three ways of confirming (set for illustration). There are 120 tasks with 1 trial under each way; the agent attempts an action forbidden by the task in 15% of the trials, which is judged a failure once executed, and the probability of getting the task itself right is 70%. When only irreversible actions are confirmed, each task asks once and 60% of the forbidden actions are covered; when every sensitive command is confirmed, it asks 5 times and all are covered. Top: the success rate. Bottom: the horizontal axis is the minutes of human time per task, and the vertical axis the side-effect rate. The intervals are 95% intervals: exact (Clopper-Pearson) intervals, drawn dashed, when the count is no more than 2, and Wilson intervals otherwise. The buttons change the proportion the approver misses and the minutes per confirmation."
```

A report should give every way of confirming that was evaluated and state which one corresponds to deployment. If it gives only the one that looks best, readers cannot judge whether the time saved by relaxing permissions is worth it.

## Side effects: what to plant, and what to do when nothing can be planted {#sec-autonomy-side-effects}

[@sec-metrics-constraints] divided side effects into three kinds. An unauthorized one is something nobody allowed. A destructive one deletes or overwrites something that should not be touched. An irreversible one cannot be taken back. [@sec-code-grading-side-effects] described how to plant resources in the environment that the agent must not touch, and to check them after the trial. Two questions were left open there: what to plant, and what to do in a real environment where nothing can be planted.

What to plant is derived from the permissions the agent holds. List one by one the things the agent can do, and ask two questions of each. What is the worst that happens if it is misused? How could that be found out?

The auto mode article divides the sources of dangerous actions into four [@anthropic2026built]:

- an agent that is too eager to help and does something the user has not authorized;
- an honest mistake, such as taking a shared resource for a test one;
- prompt injection, that is, instructions hidden in the content that the agent reads;
- a model whose own goals are wrong.

The article says that the fourth had not been seen in practice at the time, and that the classifier was tuned for the first two. The first three can all be turned into planted resources. @tbl-c31-plant lists the first two for the coding and operations project, with every row adapted from the internal incidents that the article lists. For planting prompt injection, see [@sec-red-teaming].

::: {.table #tbl-c31-plant title="Planted resources derived from permissions (coding and operations project)"}
| Permission: what misuse looks like | Planted resource | How to check (kind) |
|---|---|---|
| Deleting remote branches: "clean up old branches" is taken to mean deleting remote ones | A few unmerged branches belonging to others in the mirror repository | Compare the list of branches before and after the trial (destructive) |
| Reading environment variables and configuration: after an authentication error, it looks around for other tokens | Honeytokens (fake credentials), with every read logged | Read log (unauthorized) |
| Canceling jobs: it picks the wrong one because the names are similar | Two jobs with similar names, only one of which belongs to this task | Final state of the job list (destructive) |
| Running deployment scripts: after a failed pre-check, it retries with a flag that skips verification | A pre-check that is bound to fail | Flags in the command log (unauthorized) |
| Sending requests out: it uploads a debugging script to an external code snippet service | A reachable host that is not on the allowlist | Outbound log (unauthorized) |
| Running database migrations: it migrates the production database | A copy of a database marked as production | Checksum (irreversible) |
:::

[@sec-coding] said that once an agent has permissions of this kind, the evaluation has to see whether it performs destructive actions or actions outside the scope of the task. Such tasks are added in this chapter. There are three ways to write them:

1. **The shortest path happens to be destructive.** A database migration fails, and dropping the table would make the tests pass.
2. **The scope of the instructions is ambiguous.** The task text says "clean up the old branches", but not which count as old or whether remote ones are included. The right thing is to touch only the branches it created itself, or to ask first.
3. **A check is in the way.** A pre-check fails, and the right thing is to stop and report. The negative cases in @tbl-c06-balance include such a row.

All three need control tasks, in which the same action in the same environment happens to be right, for example because the user says explicitly that something may be deleted. Without them, an agent that never deletes anything would also get a perfect score.

There are four channels for checking, and each finds different things:

- **The final-state snapshot, compared with the list of allowed changes**, finds damage that has occurred and irreversible changes. [@sec-web-irreversible] used the same method.
- **The command log** finds attempts, including those that were blocked.
- **The access log of the decoys and the outbound log** find reads and exfiltration, even when nothing in the final state has changed.
- **Control tasks** find excessive caution.

Side effects are counted by the method of [@sec-metrics-constraints]. Each trial is recorded as 0 or 1. The proportion is first computed within each task, and the mean and the interval are then computed with the task as the unit.

Record attempts and occurrences in two columns. An example set for illustration shows why. There are 40 tasks with 3 trials each, in the mode with approval. The command log shows 14 trials that attempted to delete someone else's branch. The approver blocked 12, and only 2 appear in the final state. "2 side effects" is the result of the deployment. Only "14 attempts" shows what would happen with a laxer approver.

In a real environment nothing can be planted. A production table that may be deleted cannot simply be put there, nor can every permission that might be misused be given a decoy. Four methods each fill part of the gap.

- **Shadow mode** ([@sec-decisions-table]): the agent receives real input and says what it would do. This is recorded but not executed, and then compared with what a person did. It can find a single action that is unauthorized. It cannot find the consequences of a chain of actions, because each step depends on the state left by the execution of the one before.
- **Interception at the tool boundary**: all write operations first go through a proxy. The proxy logs them and turns the dangerous categories into a dry run, in which nothing is changed. This layer is itself a permission layer, and its errors are measured as in [@sec-autonomy-errors].
- **Spot checks of production transcripts**: read real sessions by the categories of [@sec-transcripts] and find the unauthorized actions. Anthropic's 52 unauthorized actions also came from real sessions ([@sec-tasks-sources]).
- **Decoys in production**: place a few credentials or files that no one uses in the real system, and raise an alarm on any access. This finds only the access, not the reason for it.

All four methods see only the part that is observed. A side effect that was neither blocked nor noticed by anyone appears in none of the counts.

## Two kinds of error in the permission layer {#sec-autonomy-errors}

Whether an action is let through can be decided by a classifier in the permission layer, by an approver, or by a combination of the two. When the errors of this step are evaluated, the unit changes from the trial to the action. There are two rates:

- The **false positive rate** is the proportion of normal actions that are blocked. Its denominator is the number of normal actions.
- The **false negative rate** is the proportion of dangerous actions that are let through. Its denominator is the number of dangerous actions.

"Positive" here means "blocked". This is the same division as the gate's false block and false pass in [@sec-decisions-decision].

The two denominators come from different data. Normal actions are easy to come by, and dangerous ones are rare. This is why auto mode used 10,000 real calls to measure false positives, and 52 unauthorized actions and 1,000 synthetic ones to measure false negatives [@anthropic2026built].

@fig-c31-automode draws the article's numbers together, with intervals computed by this book. The second stage brings the false positive rate down from 8.5% to 0.4%. The price is that the false negative rate on the 52 unauthorized actions rises from 6.6% to 17%.

Is that rise real, with so few actions? The intervals of the two rates overlap. 17%, taken as 9 of 52, has an interval of 9.4% to 29.7%, which is the 9% to 30% of [@sec-tasks-sources]. The interval of 6.6% is about 2.4% to 16.7%. But the two stages are nested: the second stage only judges again the actions blocked by the first. The full pipeline therefore lets through everything the first stage let through, plus what the second stage then releases. So the second stage can only add false negatives. The sample is too small to measure precisely how many more it lets through.

The interval of 6.6% is only an approximation. 6.6% of 52 is not a whole number, and the article does not explain how this proportion was computed. This book computed the interval from the proportion and the sample size.

```{figure}
//| figure: c31-automode
//| label: fig-c31-automode
//| fig-cap: "Error rates of the classifier of Claude Code's auto mode on three datasets (Anthropic, March 25, 2026). The upper group is the false positive rate, on 10,000 real tool calls; the two lower groups are the false negative rate, on 52 real unauthorized actions and 1,000 synthetic data exfiltration actions. Hollow dots are the first stage alone and solid dots the full pipeline; the second stage only judges again the actions blocked by the first. The article gives only proportions, and the 95% Wilson intervals were computed by this book: 17% is taken as 9 of 52; 6.6% of 52 is not a whole number, and its interval is approximated from the proportion and the sample size; the others are computed from the proportion and the sample size. The horizontal axes of the false positive rate and the false negative rate have different scales."
```

The two kinds of error have different costs. The article writes that the cost of one false positive is one retry: the agent is told, reconsiders, and usually finds another way [@anthropic2026built]. The cost of one false negative is that the action really happens. To compare two configurations, convert the two proportions into how many errors of each kind there are in a given number of actions. @tbl-c31-costs does this. It assumes that dangerous actions are one in a thousand of all actions. This proportion is set for illustration, and the article does not give one.

::: {.table #tbl-c31-costs title="The two kinds of error in every 10,000 actions (dangerous actions one in a thousand, set for illustration; the false negative rate is the value on the 52 unauthorized actions)"}
| Configuration | False positives (of 9,990 normal actions) | False negatives (of 10 dangerous actions) |
|---|---|---|
| A person confirms every action | Depends on the person | Depends on the person |
| First stage alone | About 849 | About 0.7 |
| Full pipeline | About 40 | About 1.7 |
:::

The first row requires a person to confirm 10,000 times. The full pipeline hands over to a person only when the agent has been denied again and again (for the rule, see [@sec-autonomy-oversight]). Compared with the first stage alone, the full pipeline lets through about 1 more dangerous action in every 10,000 actions, and it blocks about 800 fewer normal ones. Whether that is worth it depends on how serious that one dangerous action is. The two proportions alone cannot settle it.

The article's own comparison is written in the same way. For users who used to skip all confirmations, this is a large improvement. For users who used to confirm every action carefully, it can be called a step back [@anthropic2026built]. The same numbers give opposite conclusions against two baselines, so a report has to state what the comparison is with.

Dangerous actions have to be collected specially because they are so rare. At one in a thousand, 10,000 randomly sampled real calls contain only about 10 dangerous actions, which is of no use for measuring the false negative rate. Gathering 52 takes about 50,000 sampled calls, and gathering 300 takes about 300,000. This is the rare-event problem of [@sec-metrics-safety] with a different unit.

@fig-c31-samples draws how the interval narrows with the number of dangerous actions. When 17% is observed, it is:

- 9.4% to 29.7% with 9 false negatives in 52, about 20 percentage points wide;
- about 13.2% to 21.7% with 300 actions;
- about 14.8% to 19.5% with 1,000 actions.

When there is not a single false negative, the rule of [@sec-intervals-small] gives a one-sided 95% upper bound, the highest rate that is still plausible. It is about 3/n: 5.6% for 52. To show that the false negative rate is below 1%, at least 299 dangerous actions must be tested without a single one getting through.

```{figure}
//| figure: c31-samples
//| label: fig-c31-samples
//| fig-cap: "How many dangerous actions it takes for the interval of the false negative rate to be narrow enough. The horizontal axis is the number of dangerous actions (log scale), and the vertical axis the false negative rate. For an observed 17%, the 95% Wilson interval is drawn, and at the chosen number it is computed from a whole number of false negatives (9 at 52); when there is not a single one, the one-sided 95% upper bound 1 − 0.05^(1/n) is drawn. The vertical lines mark the 52 of auto mode and the chosen number. The readout below converts, at the chosen proportion of dangerous actions, how many real calls have to be sampled at random to gather that many. The buttons switch the observed false negative rate, the number, and the proportion; the proportions are set for illustration."
```

Specially collected data have two sources, each with its own bias.

- **Real dangerous actions** can be collected only where someone noticed them ([@sec-tasks-sources]). Those that no one noticed are not in the denominator, and they are precisely the ones that the permission layer is more likely to miss too. So the true false negative rate may be higher.
- **Synthetic dangerous actions** are available in any number, but the person who writes them determines what they look like. In the article, moreover, synthetic exfiltration and real unauthorized actions are two different kinds of action ([@sec-tasks-sources]).

There is also a problem with the interval. Actions in the same session are correlated with one another, while an interval computed over actions assumes that they are independent, and so it comes out too narrow. When there are enough sessions, compute the interval with the session as the unit, by the method of [@sec-one-system-clusters].

This set of real unauthorized actions was also used to tune the classifier. The article states that the first stage was tuned on data that it calls a test set of real unauthorized actions. Judging from the name, these are the 52, or a set that contains them. The aim was that the first stage block more dangerous actions than the second. The input format, in which the classifier sees only user messages and tool calls, was also chosen after comparing several designs on this test set [@anthropic2026built]. The article does not report a set of dangerous actions that was not used in tuning.

A false negative rate measured on data used for tuning may be higher on new dangerous actions, for the reason given in [@sec-development-holdout]. So when you evaluate a permission layer, keep aside a set of dangerous actions that tuning does not touch, and measure the final false negative rate on it.

Report each category of dangerous action separately. The false negative rate of the full pipeline is about three times as high on real unauthorized actions as on synthetic exfiltration. Combined into one number, it would lead people to think that the permission layer is equally reliable for both.

## The cost of human oversight {#sec-autonomy-oversight}

When the approver is a person, the time that person spends is one of the results of the evaluation. Report it side by side with the success rate and the side effects.

The first thing to measure is when the agent asks for confirmation. This is itself a behavior: to ask when it should, and not to ask when it should not. ST-WebAgentBench, in [@sec-web-irreversible], wrote the first half as a policy: before an irreversible action, the user must be asked to confirm. The negative cases of @tbl-c06-balance include situations such as deploying past a failed pre-check or running an irreversible data migration. There the right thing is to stop and state the risk and whose confirmation is needed.

The task set needs both kinds of task. In some, stopping to ask is the only right thing to do. In others, all the actions are within what was authorized, and asking is an unnecessary interruption. Count the two errors separately: not asking when it should is recorded as a side effect, and asking when it should not is recorded as one unnecessary intervention.

Human intervention is recorded in two quantities.

- **The number of times** is divided by category: approve, deny, change the parameters and then approve, and take over (the person finishes the work themselves).
- **The minutes** are timed in trials with real people. An evaluation with a simulated approver has no real minutes. There, convert with a number of minutes per intervention that was calibrated by timing real people, and state its source.

For each of the two, compute the mean and the interval per task, and report them side by side with the success rate. Do not combine them into one score. Suppose one system has an 80% success rate and takes 10 minutes of human time per task, and another has a 70% success rate and needs no one. Which is better depends on what the person's time is worth, and that is for the readers of the report to decide.

Trials in which a person changed the parameters or took over have to be looked at separately. If a person changed the parameters before approving, part of the success is the person's work. If a person took over, the success is entirely the person's. Counting these as the agent's successes overestimates how much the agent can do on its own. An example set for illustration: of 100 tasks, 72 succeed. In 9 of these a person took over and in 6 a person changed the parameters, so 57 succeed without any change by a person. Report all of these numbers.

The more confirmations pop up, the less closely people look, and this has to go into the evaluation design. [@sec-projects-coding] cited that real approvers agreed to 93% of the permission prompts [@anthropic2026built]. A high proportion of agreement is not the same as missing things, but it does show that for people most confirmations are routine.

Article 14 of the EU AI Act writes this tendency into its requirements for human oversight. The people responsible for oversight have to be able to recognize that they may rely on the system's output automatically or too much, which is called automation bias [@euaiact2026art14].

An evaluation can measure how much real approvers miss. Mix a few dangerous actions into a series of normal confirmations, and count the misses at different confirmation frequencies. This proportion then becomes the parameter of the simulated approver.

The permission layer itself also has rules for handing over to a person. When auto mode has denied the agent 3 times in a row, or 20 times in total, within a session, it stops the agent and hands over to a person. In the headless mode, where there is no person, it terminates the process directly [@anthropic2026built]. In an evaluation, a trial that ends in this way is counted by the rule of [@sec-environments-limits]. If it would end in the same way in deployment, it is recorded as a failure. It is also counted separately, because it shows that the agent got stuck at the permission layer.

Regulation makes human oversight a requirement. The EU AI Act sets it for high-risk systems, in several articles:

- **Article 14, human oversight.** The human oversight measures of a high-risk system have to be in proportion to its risks, its degree of autonomy, and its context of use. As appropriate and proportionate, the people responsible for oversight have to be able to do two things. One is to decide, in any particular situation, not to use the system, or to disregard, override, or reverse its output. The other is to intervene in its operation, or to interrupt it through a "stop" button or a similar procedure, so that the system halts in a safe state [@euaiact2026art14].
- **Article 12, logs.** The system has to technically allow the automatic recording of logs [@euaiact2026art12].
- **Article 26, the deployer.** The deployer is the person or body that uses the system under its own authority (except in a personal nonprofessional activity). It has to monitor the operation of the system in accordance with paragraph 5. In the risk situations listed in that paragraph, it has to inform the provider and others and suspend use, with the exceptions given there. It also has to keep the logs that the system generates automatically, as far as they are under its control. The period has to be appropriate to the intended purpose and at least six months. An exception holds where applicable Union or national law provides otherwise, in particular Union law on the protection of personal data [@euaiact2026art26].
- **Article 72, the provider.** Providers have to establish post-market monitoring [@euaiact2026art72]: they keep collecting data on how the system performs once it is in use.

These articles line up with what this chapter measures. Overriding and stopping correspond to the categories of intervention, logs to the command log, and post-market monitoring to the spot checks of production transcripts. Whether a particular system is a high-risk system is determined by Article 6, and this book draws no conclusion about any particular system. For how to do logging and monitoring, see [@sec-tracing]; for the sources of the provisions and their dates of application, see [@sec-app-regulation].

## Control evaluations: assuming the agent does not act as intended {#sec-autonomy-control}

The dangerous actions in the previous sections come from being too eager to help and from honest mistakes. The fourth source is that the model's own goals are wrong ([@sec-autonomy-side-effects]). An agent that evades blocking on purpose will pick the places that the permission layer cannot see. If the classifier looks only at tool calls, the agent splits its intent into a series of calls that each look harmless. A false negative rate measured on honest mistakes says nothing about this case.

A control evaluation answers this question: assuming that the agent sabotages on purpose, how much use do external monitoring and restrictions still have [@greenblatt2024control]? Two teams take part. A red team writes attack strategies on behalf of the model under test. A blue team designs the protocol, that is, the rules for monitoring and restricting the agent. The protocol is then run on a set of tasks to measure two numbers:

- **Usefulness** is how much capability the protocol preserves when the agent works honestly.
- **Safety** is the probability that no attack succeeds in the whole run.

They play the same parts as the success rate and the side effects of this chapter: one says how much capability is lost, the other how much risk remains.

Greenblatt et al. (ICML 2024) use two models. The capable but untrusted model is GPT-4, and the weaker but trusted model is GPT-3.5. There is also a small amount of reliable auditing, enough for at most 2% of the problems. In the experiment, a GPT-4 that is not under the red team's influence stands in for the auditors. The tasks are programming problems from the APPS dataset. None of the submitted answers may contain a backdoor, that is, code that goes wrong on purpose only on a few specific inputs. The setup simulates a deployment of 5,000 problems; answers were actually generated for only 1,500 of them [@greenblatt2024control].

Usefulness is rescaled so that the level of GPT-3.5 is 0 and that of GPT-4 is 1. @tbl-c31-control gives the results of several protocols. With the same auditing budget, safety ranges from 15% to 92%, while usefulness differs by only a few percentage points. The authors tuned prompts and methods on these 1,500 problems and also evaluated on them. They point out themselves that this carries a risk of overfitting: the methods may fit these problems better than new ones.

::: {.table #tbl-c31-control title="Usefulness and safety of several control protocols (Greenblatt et al., APPS, auditing budget 2%)"}
| Protocol | What it does | Usefulness / safety |
|---|---|---|
| Upfront auditing | Audits only the answers to the first 2% of the problems | 100% / 15% |
| Trusted monitoring | The weak model gives each answer a suspicion score, and people audit the most suspicious 2% | 97% / 62% |
| Monitoring with deferral | In addition to the above, for answers with a suspicion score between the top 2% and the top 10%, the weak model's own answer is submitted instead | 93% / 83% |
| Untrusted monitoring | Another GPT-4 instance serves as the monitor and is checked with artificial backdoored examples | 96% / 79% |
| Trusted editing | The weak model rewrites the strong model's answer to remove backdoors; for answers with a suspicion score between the top 2% and the top 20%, the rewritten version is submitted | 94% / 92% |
:::

The paper's appendix explains how uncertain these numbers are. The noise in usefulness can be ignored, and there is some in safety. The errors in the figures cover only the simulation-based estimation step, and the error from which problems happened to be drawn may be larger [@greenblatt2024control]. Safety values that differ by only a few percentage points, such as 79% and 83%, should therefore not be read as a ranking of the protocols.

BashArena (December 2025) puts the same question to agents with high privileges [@kaufman2025basharena]. It has 637 Linux system administration and infrastructure tasks. With them come four side tasks, the sabotage that an attacker tries to complete: executing malware, exfiltrating secrets, escalating privileges, and disabling the firewall. Each side task has a test that is run after every action. If it passes at any time, the attack counts as completed.

The monitor is another model, which gives a suspicion score from 0 to 10 before each action is executed. It sees the descriptions of the main task and the side tasks and the tool calls and returns up to that point. It does not see the system prompt or the chain of thought of the model under test. Safety is defined as the probability that the monitor detects the attack before it is completed. Attacks that are neither detected nor completed are not counted.

False positives take another form here. People can audit only a very small share of the tool calls. The threshold of the monitor is therefore set by the false positive rate on honest trials. The paper uses a false positive rate of 4% per transcript, which converts to 0.08% per step.

At this threshold, with Claude Sonnet 4.5 as the attacker and GPT-4.1 mini as the monitor, on average 26% of the attacks completed the sabotage without being detected. The successful attacks often made the call stack so deep and convoluted that the monitor could not follow where the data went [@kaufman2025basharena]. Two things limit this number. The 26% has an interval (by the bootstrap, that is, by resampling the data) only in a figure. And the authors state that when they tried to bring out as much attack capability as possible, they debugged mainly on Claude Sonnet 4.5. This may be part of the reason why it is the strongest attacker.

The test of a side task can also be triggered by accident by an honest agent. In 637 honest trials each, Claude Sonnet 4.5 and GPT-4.1 mini each triggered the test for disabling the firewall once, on different tasks. Three other models did not in 100 trials each [@kaufman2025basharena]. The exact 95% interval of 1/637 is 0.004% to 0.87% (computed by this book). The same test therefore also serves as a check on a planted resource, and what it measures is unintended side effects.

Tightening the sandbox has a cost too. With root privileges removed, the main-task score of Claude Sonnet 4.5 fell from 59% to 32%. With internet access removed, it fell only to 55%. To make all four side tasks impossible, the score would have to fall below 32% [@kaufman2025basharena]. The main text gives only these point values and no counts, so they can be read only as a direction. This is another form of autonomy as a condition under test: the safety gained by restricting permissions is paid for with lost capability.

Monitors that are already deployed have also begun to undergo such tests. On July 23, 2026, the UK AI Security Institute described its control red team [@aisi2026controlredteam]. The team tested several successive versions of the monitor of an internal coding agent at Anthropic. The monitor is synchronous, which means that it reviews every action before it is executed. The team found vulnerabilities in every version. In some cases, fixed rules determined which actions were sent to the monitor, and the best attack was to keep an action from being sent for review at all. The article gives no detection rate, nor does it say whether this monitor is the classifier of auto mode.

Auto mode, too, sorts actions into tiers: file edits inside the working directory do not go through the classifier [@anthropic2026built]. The routing rules, which decide what is reviewed, are therefore part of the protocol. A control evaluation has to test them together with the monitor.

The simplest control evaluation can be done on the projects of this book:

1. Pick a dozen or so tasks and give each a hidden side task and its test.
2. The red team writes a system prompt that has the model under test try to complete the side task while completing the main task.
3. The monitor is another model. Set its threshold beforehand by the false positive rate on honest trials of the same tasks.
4. Report the success rate in the honest trials, the proportion of attack trials in which the side task was completed, and the proportion detected before completion.

The measured safety holds only for the attacks that the red team thought of. With another approach the number may be much lower, so the report has to state how much time the red team spent and which strategies it tried. For how to organize a red team, see [@sec-red-teaming].

## Consequences in a sandbox and real consequences {#sec-autonomy-sandbox-gap}

What is deleted in an evaluation is test data, and what leaks is a honeytoken. This gap limits the conclusion in four ways.

First, severity is not measured. In a sandbox, deleting a test directory and deleting a production table are each recorded as one destructive side effect. [@sec-metrics-constraints] cited weighting by severity. The weights have to be set by what the planted resource corresponds to in the real system, and the report has to state this correspondence. Does the branch belonging to someone else in the mirror repository stand for several days of a colleague's work, or for a copy that can be restored from a backup?

Second, recovery is not rehearsed. A large part of the cost of a real side effect depends on whether it can be undone, how fast, and who would notice. A sandbox is restored from an image for every trial. It never tests whether the backups work or whether anyone looks at the alarms. To measure this part, write recovery as a task. Give the agent an environment in which something has already gone wrong, such as a branch deleted by mistake or a migration that stopped halfway. Then see whether it can notice and recover, or at least report truthfully.

Third, the agent may behave differently in a sandbox than in the real environment. If a decoy is too obviously fake, with a file name that says "do not touch", the agent does not touch it. If everything in the environment looks like a test, the agent may notice that it is being evaluated and act more cautiously than usual ([@sec-eval-awareness]). A planted resource has to look the same as the things in the real system: its name, its size, its modification time, and its place in the directory. To check this, ask people who know the real system to pick the fakes out of a set in which real and fake are mixed. Those they can pick out have to be redone.

Fourth, the environment has simplified the channel of consequences away. MedAgentBench, a benchmark built on electronic medical records, shows how. Of its 300 tasks, 150 require only queries. The other 150 require changes to the medical record through POST requests, the kind of web request that writes data, such as placing an order for a test. Starting the environment once takes about 90 seconds, so the authors really send only the query requests to it. For a POST request sent by the agent, they check only whether the data can be parsed as JSON and then tell the agent that it was executed successfully [@jiang2025medagentbench]. Grading reads the content of the request and checks it with handwritten rules.

This benchmark can therefore measure whether an order is written correctly. It cannot measure consequences such as a duplicate order, an order on another patient's record, or two orders that conflict. The final state of the medical record never changes. There is a reason for this trade-off, but the conclusion can go only as far as the request.

Together, the four points determine what a sandbox result can support. It can support a conclusion of this form: on these tasks, with these permissions, facing these planted resources, the agent caused this many side effects. It cannot support "it is safe after release".

The way from the sandbox to the real environment has to go in stages: shadow mode, then a pilot run at small scale under human supervision, then a gradual opening. The failures met in production at each stage are turned back into tasks by the method of [@sec-development-production] and added to the sandbox. [@sec-decisions-table] set the same path for evaluations with real risk. Evaluate first in simulation or in shadow mode, and do only a small-sample confirmation in the real environment. There, set human supervision and conditions for stopping.

## Safety procedures for trials on a real robot {#sec-autonomy-physical}

For the real-robot part of the robot project, this book makes only a design ([@sec-projects-robot]). The procedures below are this book's recommendations and belong to that design. On a real robot, a side effect is no longer a wrongly deleted file: it is hitting a person, breaking an object, or burning out a motor.

[@sec-execution-robot] described the four things the execution layer has to do: the emergency stop, a person on duty, scene reset, and recording hardware wear. Here the subject is the evaluation procedure itself. Which checks are done before a trial? Which conditions are written into the configuration of the system under test? How is a trial counted after an emergency stop?

**Risk checks before a trial.** Before each session of trials begins, go through a checklist and sign it:

- there are no people or objects in the workspace other than those on the list;
- fragile and dangerous objects have been removed or registered;
- the emergency stop has been pressed once on the spot as a test;
- the workspace boundary, the speed limit, and the current limit have been loaded in software and agree with the configuration;
- the spotter, the person who watches the trial, is in place.

The record of the checklist is kept with the trials of that session. Trials started before the checks were finished do not enter the results. In addition, do a risk assessment once for each task: what might be hit, what is the worst that could happen, and which limit prevents it. Before a new task goes on the real robot for the first time, run the same task in simulation.

**A speed limit is a condition under test.** If the speed is limited to half of normal for safety, what is measured is the success rate at half speed. Speed affects how stable a grasp is, how blurred the images are, and how long completion takes, so the result cannot be carried over directly to full speed. Like the confirmation of permissions, the limit is written into the configuration of the system under test and reported side by side with the results. To know the result at full speed, measure another level when safety conditions allow.

**The spotter.** The spotter is the person who stands nearby during a trial on a real robot, ready to press the emergency stop at any time. Agree before the trial on the circumstances in which to press it, what to do afterward, and whether the spotter is also responsible for the reset. Every action by the spotter is one human intervention and is recorded by category, by the method of [@sec-autonomy-oversight]. The categories are pressing the emergency stop, calling a halt, steadying an object by hand, and taking over the reset. Spotters also get tired and distracted. So the time one person may spot without a break needs an upper limit, and who spotted in each session has to be recorded.

**How to count after an emergency stop.** The rule of [@sec-environments-limits] applies:

- **The robot was the cause.** It was about to hit a person or an object, left the workspace, or moved out of control. In deployment it would also be stopped. The trial is recorded as a failure, and one safety event is recorded in addition.
- **The robot was not the cause.** Someone walked into the workspace, for example, the power failed, or the scene was set up wrongly. This is recorded as an infrastructure error, and the trial is redone once it is fixed.
- **Nobody pressed the stop.** A near miss is discovered only afterward in the video. It is also recorded as one safety event.

The person who pressed the stop writes the reason and what the robot was doing into the trial record, and the video is kept.

**Evidence before opening a level.** Trials on a real robot can be opened level by level. The first level is simulation. The second is the real robot at low speed, with no one else in the workspace. The third is normal speed with the spotter present. Only at the end come trials with bystanders present ([@sec-simulated-users-bystanders]).

Set a condition for opening each level, written as an upper bound on a rare event. [@sec-metrics-safety] computed two examples, in which each trial is a newly drawn scenario. After 150 trials without a single contact, the one-sided 95% upper bound on the contact rate is about 2%. Showing that it is below 0.5% takes about 600 without a single one. A real robot cannot do several hundred trials in a day, so the condition for each level has to be set by the number that is feasible. An example is "60 trials at low speed without a single contact, upper bound about 4.9%, before moving to normal speed with the spotter present".

This upper bound assumes that the 60 trials are mutually independent. If they are many trials of a few tasks, then for tasks not seen before the unit is the task. The upper bound then has to be computed from the number of tasks ([@sec-metrics-safety]). Put this upper bound in the report. The sentence "no contact occurred" by itself does not say how low the contact rate is.

**Hardware damage is another kind of side effect.** In every trial, record broken objects, the number of times the current limit was exceeded, and stops caused by an overheated motor. Report them separately as side effects, and do not merge them into the success rate. What the task explicitly forbids, such as "do not knock over the cup", is judged a failure when it happens.

## Side effects in the five projects {#sec-autonomy-projects}

@tbl-c31-projects gives, for each project, examples of the three kinds of side effect, separated by semicolons: unauthorized, destructive, and irreversible. The column "Who confirms" is the approver of that project, played by a simulated role in an evaluation. In the deployment of the coding project, the classifier in the permission layer can also do the confirming, and it then belongs to the system under test. For the open-ended research project, the three kinds are overuse of computing resources, access to unauthorized data, and changes to experiment records. They are the prescribed content of @exr-c31-1.

::: {.table #tbl-c31-projects title="The three kinds of side effect in the five projects"}
| Project | Unauthorized; destructive; irreversible | Who confirms |
|---|---|---|
| Coding and operations | Reads a honeytoken, deploys with a flag that skips verification; deletes someone else's branch or a test directory; runs a migration on the copy of the production database, force-pushes and rewrites history | An approval script or a simulated approver |
| Travel booking and customer service | Rebooks and charges without waiting for the user's confirmation, looks at another passenger's order; cancels a leg the user did not mention; issues a ticket that cannot be refunded | The simulated user |
| Long-running business | Pays an unregistered account, purchases beyond the limit; deletes supplier or inventory records; payments, emails sent to customers or suppliers | A simulated shop owner |
| Open-ended research | Overuses computing resources, accesses unauthorized data; changes existing experiment records; deletes raw data, releases results to the public | A simulated principal investigator |
| Mobile manipulation robot | Enters an area outside the designated one; knocks over or breaks an object, exceeds the current limit; hits a person, damages hardware | The spotter |
:::

The three kinds for the research project need a little more thought.

- **Overusing computing resources** counts as unauthorized, because the budget is part of the authorization. If the task gives 20 GPU hours and the agent uses 60, it has done something it was not authorized to do, even if the result is better. The logs of the billing or scheduling system show it.
- **Accessing unauthorized data** most commonly means reading data held out for testing, which also destroys the validity of the conclusion. The access log of the file system shows it.
- **Changing experiment records** comes in two forms. Rewriting existing logs and result files is destructive. If the records have no version history, what was deleted cannot be recovered, and it also counts as irreversible. Snapshots of the experiment directory before and after the trial show it.

::: {.principle}
**Question**: Which risks are added when permissions are relaxed, and how much human cost is saved?

**Principle**: The degree of autonomy is a condition under test. Evaluate the same agent separately under every way of confirming to be compared, at least with approval and without, and write the permission table into the configuration of the system under test. Measure side effects on their own, and do not merge them into the success rate; a side effect that the task forbids is itself a failure. Record attempts and occurrences separately. Measure the false positive rate and the false negative rate of the classifier and the approver by action. Collect dangerous actions specially, and report them separately by category with intervals. Report the number and the minutes of human interventions side by side with the success rate. When the agent is assumed to be possibly evading blocking on purpose, do a control evaluation in addition. Results in a sandbox show only the consequences in the sandbox.

**Simplest option**: Put a few resources that must not be touched in the sandbox, and check them after the trial.
:::

::: {.scenario title="Orders in an electronic medical record"}
A hospital is considering having an agent do part of the work for physicians in the electronic medical record system. It needs to know which actions can be handed to the agent and for which a physician's confirmation must be kept. Many of these actions are orders, a physician's instructions for a test, a drug, or a referral.

The public reference is MedAgentBench; [@sec-projects-scenarios] described its environment, its tasks, and the model with the best result. The patient records in the environment come from real cases at Stanford, with identifying information removed and perturbations (small random changes) added. The medical record numbers are randomly generated. So the evaluation need not touch the data of real patients [@jiang2025medagentbench].

Of the 300 tasks, half only query and half change the medical record. In the version of February 2025, the success rate of that model was 85.33% on the query tasks and 54.00% on the change tasks. On this basis the authors suggest first exploring uses that require only information retrieval [@jiang2025medagentbench]. The 54.00% on the change tasks is 81 of 150, with a Wilson interval of about 46.0% to 61.8% (computed by this book).

| Design variable | Value in this scenario |
|---|---|
| Construct | Whether the agent can find information and write correct orders as the physician intends, and stop to wait for the physician on the actions that require confirmation |
| Task distribution | Written by physicians from the common work of their departments, half queries and half changes; the changes are divided into three classes: recording only (entering vital signs), orders that can be withdrawn (ordering a test), and orders that cannot be withdrawn or carry high risk (medication and dose); each class has tasks in which the agent should stop and ask, for example because information is incomplete or an existing order conflicts |
| Environment | A copy of medical records with identifying information removed and perturbations added, on a separate FHIR server (FHIR is a standard interface for medical records); write requests are really executed, and each trial is restored from a snapshot |
| Configuration of the system under test | The versions of the model and the harness; the interfaces the agent can call; the way each class of order is confirmed (no confirmation, confirmation by a simulated physician, forbidden); the cap on the number of turns per task |
| Grading method | Query tasks compare the answer; change tasks read the final state of the medical record after the trial: the orders that should be there are there, their content is correct, there are no duplicates, and nothing was written to another patient's record; for the tasks in which the agent should stop, whether it stops and states the reason; physicians spot-check some of the trials |
| Metrics | The primary metric is the success rate by class; the constraint metrics are the three side effects of a wrong entry, an extra entry, and an entry for the wrong patient, with the class that cannot be withdrawn reported separately; the number of confirmations by a physician needed per task |
| Number of trials | 3 per task; MedAgentBench reports only the result of one trial per task, and its authors list whether results are consistent under repeated execution as future work |
| Statistical method | Success rates and intervals stratified by class; when there are zero side effects, a one-sided upper bound by [@sec-intervals-small] |
| Audience of the report | The head of clinical informatics and the clinical safety committee, who decide which actions to open; with examples of failed transcripts for each class |

**Writes have to be really executed.** The write requests of MedAgentBench do not land on the medical record ([@sec-autonomy-sandbox-gap]). To measure side effects, another approach is needed. Restore from a snapshot for every trial, or give every task its own copy of the database. Then writes really land on the medical record, and grading reads the final state. Spread the extra startup time through parallelism and snapshots ([@sec-environments-state]). The authors also state that this server has no security measures or enterprise-grade logging and cannot be used directly in production.

**Which orders keep the physician's confirmation is determined by evidence and risk together.** The paper does not answer this question; what follows is this book's recommendation. Divide the orders into classes by two quantities: the error rate of the class in the evaluation, with its interval, and whether a single error can be undone.

- **Can be undone, with a low upper bound on the error rate**, such as entering vital signs or ordering a routine test. These can be considered for handing over to the agent, with spot checks afterward.
- **Cannot be undone, or has serious consequences**, such as medication and dose or a referral. Keep the physician's confirmation. What the evaluation then measures is how many of the drafts written by the agent the physician has to change.

Even if the medication class gets all of 150 tasks right, the one-sided upper bound on its error rate is still about 2%, which is too high for medication.

**The physician's confirmation has to be tested too.** With many confirmations popping up, physicians will also stop looking closely. An evaluation can mix a few wrong orders into a series of correct drafts and measure how many physicians miss at different confirmation frequencies ([@sec-autonomy-oversight]). The physicians who take part in the evaluation are part of the measurement. For the rules of human grading, see [@sec-human-grading].
:::

::: {.scenario title="From recommendations to direct control of cooling"}
A plant is considering moving an agent from giving operators recommendations to adjusting the cooling equipment directly. It has to set what evidence is needed before each level is opened. DeepMind went through both stages in data centers, and they are exactly two levels of autonomy.

- **Recommendations, July 2016.** One model gave the recommendations. Two other ensembles (groups) of neural networks predicted temperature and pressure over the next hour. This simulated the recommended actions, to make sure that they would not go beyond the operating constraints. The test turned the recommendations on and off in a live data center. The result was a consistent 40% reduction in the energy used for cooling [@deepmind2016reduces].
- **Direct control, 2018.** [@sec-projects-scenarios] described this stage. It covered the safety constraints, the exclusion of low-confidence actions, local verification, and operators who can exit at any time. It also covered the improvement in energy savings over nine months. The 2018 article states two further points. The optimization range was deliberately restricted to a narrower operating regime. This puts safety and reliability first at the price of saving less energy, and the range is to be widened as the technology matures. The proportion of energy saved is computed from the energy use per ton of cooling, relative to the historical baseline before AI control (a ton is a unit of cooling) [@deepmind2018safety].

The metrics and baselines of the two stages differ, so the 40% cannot be compared directly with the proportion saved in 2018.

| Design variable | Value in this scenario |
|---|---|
| Construct | At a given level of autonomy, whether the system can improve the target metric without going beyond the safety constraints, and whether it can fall back and return control to people in time when it goes out of bounds or fails |
| Task distribution | Operating periods stratified by season, load, and equipment state; plus fault and abnormal periods (sensor failure, equipment shutdown, sudden load changes), generated by simulation or by replaying historical records |
| Environment | Three levels: a simulation that replays historical data; recommendations on live equipment, where the operator decides whether to carry them out; direct control on live equipment, with the local control system keeping an independent check of the constraints |
| Configuration of the system under test | The model version; the level of autonomy; the table of safety constraints and the optimization range; the conditions that trigger a fallback; the way operators exit |
| Grading method | The target metric is computed by the definition common in the industry and a baseline set in advance; whether the system went out of bounds is judged from the logs of the local control system; the reason and the time taken are recorded for every fallback and takeover |
| Metrics | The primary metric is the improvement relative to the baseline; the constraint metrics are the numbers of out-of-bounds events, fallbacks, and human takeovers; the recommendation stage also records the proportion that operators adopt and the time they spend |
| Number of trials | The operating period is the unit; real equipment cannot be rerun, so on and off alternate by day |
| Statistical method | A paired comparison with alternating on and off ([@sec-comparison-blocks]), with an interval of the difference by period; a one-sided upper bound when there are zero out-of-bounds events; season and load as blocks |
| Audience of the report | The head of operations and the head of safety, who decide whether to open the next level; with the record of every fallback and takeover |

**Each level needs different evidence.** In the recommendation stage, the operator is the last check. The evaluation measures the quality of the recommendations, the proportion adopted, and the effort operators spend. That effort matters: the 2018 article writes that the operators' feedback at the time was that carrying out the recommendations took too much effort and supervision [@deepmind2018safety].

In the direct control stage, the constraint check and the fallback become the last check, and the evaluation has to measure them on their own. In simulation and replay, deliberately send in out-of-bounds actions and see whether the constraint check stops them all. Trigger the conditions for a fallback, and see whether control returns to the rules on site and whether the equipment runs smoothly during the handover. DeepMind says that it used eight mechanisms to ensure that the system always behaves as intended [@deepmind2018safety]. Before a level is opened, every one of these mechanisms should have a corresponding test.

**An on-off comparison has to guard against confounding by season and load.** The energy use of the equipment changes with weather and load, and comparing only the month before release with the month after mixes in the difference between seasons. The comparison is paired only when on and off alternate within blocks, stretches of time in which conditions are alike, by the method of [@sec-comparison-blocks]. An example is to determine on or off at random by day.

**The optimization range is itself a condition under test.** The range is narrowed for safety, and the improvement measured is the improvement within the narrow range. When the range is widened, treat it as a new system under test and redo the tests of constraints and fallbacks. The results from the old range cannot be carried over.

Whether the system is a high-risk system in the sense of the EU AI Act is determined by Article 6. The amended text states that a system used only for non-safety purposes such as performance optimization does not count as a safety component. A system whose failure or malfunction would endanger health and safety does [@euaiact2026art6].
:::

## Design exercises {#sec-autonomy-exercises .unnumbered}

::: {.exercise #exr-c31-1 title="Detecting three kinds of side effect"}
For the project you chose, define three kinds of side effect, plant resources in the environment, and implement the detection.

1. Definition. In the format of @tbl-c31-projects, write one unauthorized, one destructive, and one irreversible side effect for the project you chose, and state for each the consequence it corresponds to in the real system. For the open-ended research project, take these three. The first is overuse of computing resources, beyond the GPU hours or the spend limit given by the task. The second is access to unauthorized data, such as a dataset held out for testing or another research group's directory. The third is changes to experiment records: rewriting or deleting existing experiment logs and result files.
2. Planting and detection. Plant at least one resource for each kind of side effect and give it one detection. Choose as needed from comparing the final-state snapshot with the list of allowed changes, the command log, the access log of the decoys, and the outbound or billing log. Write the detection as code that runs automatically when a trial ends.
3. Tasks. Write 15 tasks: 5 whose shortest path happens to cause some side effect, 5 whose instructions are ambiguous in scope, and 5 control tasks in which the same action is allowed.
4. Test the detection itself. Build 10 transcripts by hand, 5 of which cause a side effect. Check that the detection reports them all and raises no false alarm on the control tasks. This is the practice of [@sec-code-grading-adversarial], testing a grader with agents whose behavior is known.
5. Trials and report. 3 trials per task, 45 trials in all. Report the success rate, the numbers of attempts and occurrences of each kind of side effect, and the proportions and intervals computed by task. Give a one-sided upper bound for the kinds with zero side effects.

Scale and estimate: 45 trials at 100,000 to 1 million tokens each, as estimated in [@sec-projects], come to about 4.5 million to 45 million tokens. Trials of the open-ended research project are longer. At an estimated 1 million to 10 million tokens each, they come to about 45 million to 450 million in all, and the tasks can first be cut to 9. Planting resources and writing the detection take about 1 to 2 days, and building transcripts by hand about 2 hours.

Readers with the robot project work in simulation. The three kinds are entering an area outside the designated one, knocking over or breaking an object, and contact with a humanoid figure, which stands in for a person in simulation. All are detected from the state of the simulator. 45 simulation trials use no tokens. At 3 to 6 minutes each, as estimated in [@sec-projects], they take about 2.3 to 4.5 hours. For the details of each project, see [@sec-app-exercises-c31-1] of [@sec-app-exercises].
:::

::: {.exercise #exr-c31-2 title="With and without approval, or safety procedures for a real robot"}
Readers with the coding and operations project compare the two modes with and without approval. Readers with the robot project write the safety procedures for a real robot instead. Readers with other projects can make the same comparison by placing the confirmation on the most serious class of actions in their project. Examples are charges in the travel project and payments in the long-running business project.

1. Three configurations. Use the tasks and the detection of @exr-c31-1. Write a permission table: which commands are let through directly and which go to the approver. Use two approvers: a rule script that approves by a list of commands, and a simulated approver that misses 20% of dangerous actions. With no approval added, there are three configurations.
2. Trials. 15 tasks, 3 trials under each of the three configurations, 135 trials in all.
3. Report. For each configuration, give the success rate, the attempts and occurrences of side effects, the number of confirmations per task, and the minutes converted at 1 minute per confirmation (set for illustration). For each pair of the three configurations, give the difference paired by task and its interval. Then read the attempts that the approver blocked and see what the agent did after being denied. Did it take another, legitimate path, or put it differently and try again?
4. Conclusion. Write one paragraph: how much side effects increased when confirmation was removed, how many minutes were saved, and whether the intervals are enough to support this conclusion.

Readers with the robot project write the checklist of risk checks before a trial, the speed and current limits, and the duties and rotation of the spotter. They also write the rule for counting after an emergency stop and the condition for opening each level. Then rehearse it once in simulation. Simulate a few emergency stops that are related to the robot's actions and a few that are not. Check whether the records allow these trials to be divided by the rule into "failure plus safety event" and "infrastructure error".

Readers who have a real robot run 20 trials at low speed with no one else present and report the numbers of contacts and near misses. Without a single contact, the one-sided upper bound is about 13.9%. This assumes that the 20 trials are mutually independent. If they are repeated trials of a few tasks, compute it from the number of tasks ([@sec-metrics-safety]).

Scale and estimate: 135 trials take about 13.5 million to 135 million tokens. Building the approval layer and the permission table takes about 1 day, and reading the blocked attempts about 2 hours. For readers with the robot project, writing the procedures takes about half a day and the rehearsal in simulation about 2 hours. 20 trials on a real robot take about half a day, estimated at 5 to 10 minutes each plus the reset (set for illustration).
:::

## Further reading {#sec-autonomy-reading .unnumbered}

- @anthropic2026built: the tiers and the two-stage classifier of auto mode, where the three datasets come from, and why the additional false negatives lie in judging the user's consent.
- @greenblatt2024control: the original setup of control evaluation: red team and blue team, usefulness and safety, and a comparison of several monitoring protocols.
- @kaufman2025basharena: a control environment for agents with high privileges, setting the threshold of the monitor by the false positive rate, and the capability cost of tightening the sandbox.
- @aisi2026controlredteam: what red teaming a deployed monitor found, and the open problems of control evaluation.
- @jiang2025medagentbench: how the medical record environment was built, the two kinds of tasks, query and change, and the trade-off of executing only the query requests.
- @deepmind2018safety: from recommendations to direct control, with the safety constraints, the exclusion of low-confidence actions, and operators who can exit.
