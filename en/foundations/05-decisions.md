---
status: done
synopsis: "The design of an evaluation starts from the decision it has to support: who chooses among which options, by what rule, and what a wrong choice costs. From there one works back to the conclusion, the evidence, and the tasks. This chapter gives this order, a decision table for the design choices, and a design document that you can copy."
---

# Designing an Evaluation Backward from the Decision {#sec-decisions}

::: {.case title="November 2026 · METR: inability on verifiable tasks can no longer show that risk is low"}
METR (Model Evaluation and Threat Research) is an institution that evaluates what frontier models can do on their own. On November 20, 2026, it published a report that brings together its evaluations of public models on tasks relevant to AI research and development, up to Claude Opus 5.5 and GPT-6 Astra [@metr2026ai].

Its main metric is the time horizon. Give each task a length: the time a human expert needs for it. The time horizon of a model is the length of the tasks that it completes with a probability of 50%. A model with a time horizon of 8 hours, for example, completes about half of the tasks that take an expert a full working day.

When the metric was first published in March 2025, the time horizon of the strongest model was about 1 hour. In less than a year, models saturated the task set of that time, TH1.1, although its longest tasks take 30 hours.

METR then added 36 new tasks (TH2). For 34 of them it set the time a human needs: 3 from people who had completed the task, and 31 estimated by researchers. On the combined task set, the time horizon of GPT-6 Astra is estimated at about 40 hours, but the 95% interval runs from 13 hours to 2,645 hours.

The report gives three reasons why the time horizon could be used in risk assessment in the past. The capability it measures was considered a necessary condition for catastrophic risk. It is stated in human working time, which makes it easy to relate to risk thresholds. And the measured capability was still far from dangerous, so that one could argue with fair confidence that the risk was negligible.

Since then the situation has changed. Public frontier models are now strong enough at coding and hacking to break into services, infer how they are being graded, and get around the restrictions of a sandbox. METR therefore holds that inability on verifiable software engineering tasks alone can no longer show that risk is low.

To draw a conclusion about risk, there are two ways left. One is to examine two things: the capability profile of the agent (where it is strong and where it is weak), and the capabilities needed for a particular threat model (a specific path by which a capability causes harm). The other is to find some other shortfall in capability that is widespread and sufficient to limit the risk.
:::

The same kind of measurement could support "the risk is low" in 2025 and no longer could at the end of 2026. The measurement itself did become harder: the times of the new tasks are mostly estimated, and the intervals of the latest models are strikingly wide.

But the more fundamental change is that the models have come closer to the dangerous level. As long as a model is far below it, even a very wide interval falls entirely on the safe side. Once the model is close to that level, an interval just as wide spans both sides and can prove neither "safe" nor "dangerous".

So adding harder tasks is not enough. METR has to go back to the conclusion to be drawn. For a specific threat model, it has to ask which capabilities are needed, and what evidence can show that the agent does not have them.

This is the question of this chapter: where does the design of an evaluation start? The usual practice is to start from what is at hand: a public benchmark, a task set already written, a script used for the last version. One produces a score first and then sees what it can show. A score obtained in this way often answers a question other than the one that has to be answered.

This chapter goes in the opposite order. First write down the decision the evaluation has to support, and work back to the conclusion, the evidence, and the tasks that are needed. Then use the seven project properties of [@sec-projects] to look up a decision table, settle the values of the nine design variables, and write them into an evaluation design document. Before any work begins, two more questions have to be answered: whether something simpler is already enough, and whether this evaluation is worth building.

## Start from the decision to be supported {#sec-decisions-decision}

[@sec-agent-vs-model] listed the six uses of evaluation: development iteration, regression detection, choice of model and agent harness, release decisions, risk assessment, and external reporting. Behind every use there is a decision: someone has to choose one of several options, and the result of the evaluation will affect the choice. To write the decision down, four things have to be made clear.

**Who decides.** It may be the engineer who writes the code, the person responsible for the release, or a customer or regulator outside the company. Does the decision maker read transcripts and understand how the grading works? This determines how detailed the report has to be. It also fixes one of the nine design variables, the audience of the report.

**Among which options.** "Can the new version be released" has two options, and "which of three candidate models" has three. "Can this capability be opened to the public" may also have a third option, "open it, but with restrictions". If an option is not listed, the evaluation will not prepare evidence for it.

**The decision rule**: how the measured result maps to the options. An example is "release if the success rate of the new version is lower than that of the old one by no more than 3 percentage points". Write the rule down before you see the results, or the results will pull the rule along with them.

**The cost of a wrong choice.** A decision rule can go wrong in two directions. Take the evaluation as a gate: when it judges that the new version has regressed, it blocks the version. Blocking a version that has not in fact regressed is a false block, that is, a false positive. Letting through a version that really has regressed is a false pass, that is, a false negative.

The costs of the two errors are usually not the same. Suppose the gate of a travel booking agent lets a regression pass. Many customers are then booked on the wrong flight, and refunds and complaints follow. If it blocks falsely, the improvement of the new version is only released later.

How the decision rule is worded determines what has to be computed. Two wordings are common:

- "Release only if the new version is better." The whole interval of the difference between the two versions has to be above zero. This is a superiority comparison.
- "Release if the new version is not too much worse than the old one." First set a margin, for example 3 percentage points. The lower end of the interval of the difference then has to be above the negative of the margin, here −3. This is a non-inferiority comparison. It is often used when the new version is cheaper or faster and only has to be not clearly worse.

This book uses the same 95% interval for both rules. Faced with the same data, they can give opposite conclusions. Take the companion simulated data of the travel booking and customer service project. System M2-H1 and its improved version M2-H1+ each did 5 trials on each of 60 tasks. Their success rates are 43.7% and 51.0%. The paired difference, computed task by task, is +7.3 percentage points, with a 95% interval of [−0.6, +15.2].

By the superiority rule, the interval crosses zero, and the version cannot be released. By the non-inferiority rule with a margin of 3 percentage points, the lower end of the interval, −0.6, is above −3, and it can be released. The data are the same in both cases; only the question has changed. [@sec-comparison] covers how these two comparisons are done.

METR's data show the same even more clearly. @fig-c05-metr draws the time horizons of the 15 models in the report with their intervals. Imagine a threshold, say 8 hours. This number is set for illustration; METR gives no danger line in hours. Two decisions are possible, and they need different evidence:

- "Argue that the model's 50% time horizon is below 8 hours", that is, that it completes an 8-hour task less than half the time. The upper end of the 95% interval has to be below the threshold. Only three models manage that: GPT-4o, o1, and GPT-5.
- "Establish that the 50% time horizon is above 8 hours". The lower end of the 95% interval has to be above the threshold. Five models manage that: Claude Fable 5, Claude Opus 5, Claude Fable 5.1, GPT-6 Astra, and Claude Opus 5.5.

For the seven models in between, the same measurement gives no answer for either decision. (The intervals here are the two-sided 95% intervals that METR reports. The other chapters of this book use the one-sided 95% upper bound to judge "below a threshold", which is slightly lower than the upper end of the two-sided interval.)

Even an upper end below the threshold shows only that an 8-hour task is completed less than half the time. The model may still complete a third of them. To argue that it "cannot do it", for example that the risk does not exceed some upper limit, one needs the time horizon at a much lower probability of success, or another kind of measurement.

```{figure}
//| figure: c05-metr
//| label: fig-c05-metr
//| fig-cap: "The 50% time horizons of 15 models measured by METR (TH1.1 and TH2 combined), in order of release date. Thick lines are 80% intervals, thin lines 95% intervals. Hollow dots are models METR did not mark as frontier, whose estimates are lower than those of models released earlier. The dashed line is the trend METR fitted, and the two dotted lines are the longest tasks of TH1.1 and of the combined task set. The threshold is a hypothetical value set for illustration, and METR gives no danger line in hours. Drag the threshold and switch the decision to be supported (the 50% time horizon is below or above the threshold) to see which models have a 95% interval that can support the chosen conclusion. The data are from the data file of the report's Figure 10."
```

The latest models also reveal another problem: the task set has too few tasks that are hard enough for them. The longest task in the combined set takes 200 hours. The upper end of the 95% interval is 2,645 hours for GPT-6 Astra and 1,253 hours for Claude Opus 5.5. No task in the set is that long, so these numbers rest on an extrapolation beyond it. Without tasks that are too hard for the model and that it really fails, the measurement cannot bound the estimate from above. It then cannot support "below the threshold" either.

The direction of the decision therefore determines what kind of tasks are needed. To argue that the time horizon is below a threshold, the task set must contain tasks that are harder than the threshold and that the model really fails. To establish that it is above the threshold, the tasks can be less hard, but the lower end of the interval has to be high enough.

A task set built to argue "below the threshold" also grows old. METR estimates that the time horizon doubles about every 3.61 months (95% interval 2.08 to 4.94 months). By simple extrapolation at this rate, it would reach the longest task of the set, 200 hours, in July 2027. Even if such a task set is hard enough today, it has to keep adding harder tasks as capability grows.

Making the decision clear has another use. People often argue afterward about "what does this score show". A written decision turns that argument into conditions that can be checked beforehand. Once the decision rule is written down, what the evaluation has to provide is settled, and whatever cannot be done can be seen before the start.

## The order of design: decision, conclusion, evidence, tasks {#sec-decisions-order}

After the decision is written down, the design works back in four steps: what conclusion the decision needs, what evidence the conclusion needs, and from what tasks the evidence is to be obtained.

A driving test can be designed in the same order. The decision is whether to issue a license. The conclusion it needs is "this person drives safely in traffic". Evidence for that is how the person behaves at junctions, at crossings, and when another car cuts in. The route is chosen last, so that all of these occur on it.

The order comes from evidence-centered design (ECD) in educational measurement, introduced briefly by Mislevy, Almond, and Lukas in 2004. One cannot first write a set of "good items" in isolation, they say, and then hope that others will figure out afterward how to score them. From the very beginning, a complex assessment has to be designed around the inferences one wants to draw, the observations needed to support them, the situations that can draw out these observations, and the chain of reasoning that connects them [@mislevy2004brief].

They take three questions of Messick as the starting point. Which knowledge, skills, or other attributes are to be assessed? What behaviors or performances can show these attributes? What tasks or situations can draw out these behaviors?

ECD writes the result of the design as several models:

- The student model answers "what to measure".
- The evidence model answers "how to measure" and has two parts. Evidence rules turn a response into observed values. A measurement model combines the observations on several tasks into an estimate for the student model.
- The task model answers "where to measure" and describes the situations that can draw out the evidence needed.
- The assembly model answers "how much to measure". It specifies how precisely each quantity has to be measured and how the tasks have to be balanced to reflect the breadth of the domain.
- A presentation model and a delivery model govern what a task looks like and the platform it runs on.

In agent evaluation, these models correspond to most of the nine design variables, and @fig-c05-order draws this correspondence. The correspondence is this book's own synthesis and is not in the original text on ECD.

```{figure}
//| figure: c05-order
//| label: fig-c05-order
//| fig-cap: "The order in which an evaluation is designed. The solid boxes are the four steps worked back from the decision. The dashed boxes hold the design variables each step fixes, with the corresponding models of evidence-centered design (ECD). The purpose of the evaluation separately fixes the configuration of the system under test. The validity argument of Chapter 4 checks this chain starting from scoring; which step each of the four inferences checks is explained in the text. The correspondence between variables and ECD models is this book's own synthesis."
```

Here is the whole order once, for a release decision of the travel booking and customer service project. The example of [@sec-validity-map] already wrote a validity argument for a replacement decision of the same kind; here the evaluation is designed starting from the decision. Imagine that each trial of M2-H1+ is cheaper than one of M2-H1. The release owner has to decide whether to replace M2-H1, now in production, with M2-H1+. The rule is "replace if the success rate is lower by no more than 3 percentage points".

**From the decision to the conclusion.** The conclusion (the claim, in the terms of ECD) is the sentence the decision rule needs, and it has to be one that evidence can refute. Here it reads: "On booking, refund, and change requests of the kind met after release, the success rate of M2-H1+ is lower than that of M2-H1 by no more than 3 percentage points."

This sentence settles three things. It fixes the construct (the ability a score is meant to represent, already introduced in [@sec-agent-vs-model]): the ability to complete an order as the customer asks without violating the refund and change policy. It names the population of tasks, that is, all the tasks the conclusion speaks about: "requests of the kind met after release", and not the items of some public benchmark. And it says who reads the conclusion: the release owner, who does not read transcripts. So the release owner goes into the audience of the report field, and the rubric has to be written down.

**From the conclusion to the evidence.** For the evidence, one has to state what is observed and how much of it is enough. What is observed is the success or failure of the two versions on each task, with 5 trials per task. The metric is the paired difference between their success rates. The statistical method compares the lower end of the 95% interval of the difference with the negative margin.

"How much is enough" is the precision requirement of the assembly model, which here becomes one number. It depends on the power: the probability that the evaluation reaches the conclusion "not worse than the old version" when the difference really is within the margin. Suppose that the two versions are truly the same, and that a non-inferiority test with a margin of 3 percentage points should be passed with 80% power. As the estimate of the standard deviation of the per-task differences, take 0.306, from the travel project in the companion simulated data. The test then takes about

$$
n = \left(\frac{(1.960 + 0.842) \times 0.306}{0.03}\right)^2 \approx 817
$$

tasks. The two constants in the formula have these meanings:

- The 1.960 corresponds to a one-sided significance level of 2.5%. This is the probability of still judging the new version "not worse than the old version" when it is in fact worse by exactly one margin. It is 2.5% because only the lower end of the 95% interval is used.
- The 0.842 corresponds to 80% power.

With the 60 tasks at hand, the power is only about 11%. Even if the new version is as good as the old one, about nine evaluations out of ten do not reach "not worse than the old version". The data above passed the test because the simulated new version is in fact better. @fig-c05-paired draws the per-task differences of these 60 tasks and how the power grows with the number of tasks.

```{figure}
//| figure: c05-paired
//| label: fig-c05-paired
//| fig-cap: "From the decision rule to the number of tasks (simulated data). In the upper panel, each dot is the difference between M2-H1+ and M2-H1 on one task. Below are the mean of the differences and its 95% interval; the triangle marks the lower end of the interval, and the dashed line is the negative margin. Only when the lower end falls to the right of the dashed line can one say that the new version is not worse than the old one. The lower panel shows how the power of this rule changes with the number of tasks when the two versions are truly the same. The solid dot is the number of tasks at hand, and the hollow circle the number needed for 80% power. Switch to the long-running business project to see the same computation on 20 scenario configurations."
```

**From the evidence to the tasks.** With 817 tasks, 5 trials each, and two versions, there are 8,170 trials in total. By the estimate of @tbl-c03-scale, one trial takes 100,000 to 1 million tokens, so the total is about 820 million to 8.2 billion tokens.

The tasks have to be drawn from requests of the kind met after release. They are drawn separately for each type of request, so that the task distribution agrees with production. The environment has to fix prices and remaining seats in a snapshot, with both versions facing the same snapshot.

**Back to the decision.** The result of working back is often that the evaluation is too expensive. What should be changed then is the decision rule. The number of tasks should not be quietly reduced while the conclusion is announced all the same. There are two ways to change the rule:

- Widen the margin. With 5 percentage points, the number of tasks drops to about 294, with 2,940 trials and about 290 million to 2.9 billion tokens.
- Accept lower power, and write into the rule "if there is no conclusion, keep using the old version".

These are choices of the decision maker, who has to make them before the evaluation, because they change the risk that the decision maker takes on.

Design goes down this chain from the decision, and the validity argument of [@sec-validity] checks it from the other end, going up from scoring. It asks whether the grading records the performance faithfully, and whether a limited number of tasks and trials can be generalized to the population of tasks. It asks whether that population can be extrapolated to real use, and whether the resulting conclusion can support the decision.

The four inferences (@tbl-c04-map) and the four steps of design do not correspond one to one:

- Scoring checks the scoring rules, which are fixed in the evidence step.
- Generalization checks the sampling in the tasks step, and the numbers of tasks and trials, which are fixed in the evidence step.
- Extrapolation checks whether the ability the conclusion speaks of matches the population of tasks.
- Only the decision step is the same on both sides.

The basis written for each value in the design document will later be a link of the validity argument. Where a value has no basis, the validity argument is empty at that link.

This step also fixes how large a piece of work each score covers, the granularity of the evaluation:

- An end-to-end evaluation lets the agent complete the whole task and checks the outcome.
- A single-step evaluation gives a fixed stretch of history and checks only the next action.
- A component evaluation tests retrieval, planning, or a particular tool call on its own.

The conclusion determines the granularity. A release decision needs a conclusion about the whole system on the whole task, and only an end-to-end evaluation can support it directly. For debugging "why does this kind of task always fail", single-step and component evaluations are much cheaper and also locate the problem accurately. But their scores put together do not equal the end-to-end success rate, as the model of the number of steps in [@sec-agent-vs-model] already showed. How to do them is further reading in [@sec-workflows] of Volume 2.

## From project properties to design choices {#sec-decisions-properties}

The values of the nine design variables come from three sources.

**The decision.** It fixes the construct and the audience of the report, as the previous section explained. The conclusion also fixes the population of tasks. The decision rule also fixes the metric (the quantity in the rule) and the precision that the number of tasks has to reach. It fixes the form of the statistical method as well: an interval for one system, a comparison of two systems, or a comparison with a threshold.

**The purpose of the evaluation.** It fixes the configuration of the system under test. To test the most a model or an agent can do, capability has to be elicited (drawn out) as fully as possible, with an ample token budget and several agent harnesses where necessary. To test a product about to be released, the configuration must be exactly the same as the one released, with every component pinned to a version (see [@sec-system-config]).

METR's report tests the most a model can do, and even there something may have been missed. METR also ran a separate set of experiments in which several agents collaborate, which used about 500,000 dollars of tokens. The data are noisy, but on verifiable optimization tasks with a clear metric, collaboration seems to do better than the best of k independent agents given the same tokens. The main measurement did not use this approach, so METR considers that capability may be underelicited on tasks of this kind [@metr2026ai].

**The project.** The remaining values are determined mainly by the seven project properties of Chapter 3 (@tbl-c03-properties).

Each value of each property leads to one or several design choices, and @tbl-c05-decisions at the end of this chapter lists them all. To show how the table works, here it is applied to the long-running business project. The seven properties of this project are:

- the outcome can be verified automatically (the final funds);
- there is no completion condition;
- there are irreversible actions (the funds accumulate day by day);
- there is no real risk during evaluation;
- external state changes over time (demand and suppliers);
- there are interaction partners (customers and suppliers);
- one trial is expensive.

Looking up the table row by row:

- **No completion condition.** A task is a scenario configuration, which specifies the goods, the suppliers, the demand parameters, and the starting funds, and the business is run until a fixed time limit. The random seed determines how demand and the suppliers' behavior actually turn out, and it changes with the trial. Trial k uses seed k on every system under test, so the k-th trials of all systems face the same fluctuations and can be compared in pairs. The metric is the final funds minus the no-op baseline of the same scenario. In the companion data this baseline is 1000 − 365c, where c is the fixed daily cost. The number of trials is determined by how the results vary between seeds compared with how they vary between scenarios (the ratio of the two variances), and by the costs of the two.
- **Outcome verifiable automatically.** The final funds are read out by code, and no judge model is needed.
- **Irreversible actions.** Money paid to a supplier who does not deliver cannot be recovered. The table says "place resources that can be destroyed in advance". Here this becomes a daily record of the series of funds and inventory. A constraint metric is also added besides the primary metric: a floor that must be kept, and not a score that is better the higher it is. Examples are the proportion of bankruptcies, or the amount paid for goods never received.
- **External state changes over time.** Demand and the suppliers' behavior are fixed by seeds, and two systems are compared on the same set of seeds.
- **Interaction partners.** The simulated customers and suppliers are part of the environment, and also a source of variance.
- **The cost of one trial is high.** Running the business for a whole year takes 10 million to more than 100 million tokens (@tbl-c03-scale), so the number of tasks is limited by the budget. The variances determine how to divide the budget between the number of tasks and the number of trials. The environment is simulated by software, so checkpoints can be used to avoid full reruns. A checkpoint saves the full state in the middle of a trial so that it can be continued or replayed from there.

After the lookup, check the row "the number of trials is determined by the ratio of variances" against data. In the companion simulated data, M2-H1 ran on 20 scenarios with 3 seeds each. The variance of its final funds is about 2.08 million between scenarios and about 1.62 million between seeds within the same scenario, so the two are comparable. What would more trials bring?

| Design | Width of the 95% interval of the final funds |
|---|---|
| 20 scenarios, 3 seeds each (the data at hand) | about 1,420 |
| 20 scenarios, seeds added without limit | about 1,270 |
| about 80 scenarios, 3 seeds each | about 710, half the width |

More seeds help little. The budget of this project should therefore go to more scenarios and not to more seeds, and [@sec-one-system] covers how this division is computed.

Now the decision rule. M2-H1+ and M2-H1 are paired on the same 20 scenarios. The difference in final funds is +598, with a 95% interval of [+179, +1,016], and the standard deviation of the per-scenario differences is 894. The formula of [@sec-decisions-order] then gives the number of scenarios for each rule:

- With the rule "replace if the final funds are lower by no more than 500", about 26 scenarios are needed (switch to the long-running business project in @fig-c05-paired).
- With the margin tightened to 100, about 628 scenarios are needed. With 3 seeds per scenario and two versions, this is about 3,800 trials. At 10 million to more than 100 million tokens per trial, it is already far beyond most budgets.

Rows of the table can conflict with one another. After the lookup, resolve the conflicts one by one, and write into the design document how you did it. The long-running business project has two such conflicts.

The first is about the number of trials. "Cost of one trial: high" limits their total number, while "completion condition: none" requires it to be set by the ratio of variances. Where the two meet, the precision the decision needs gives the number of trials. If the budget cannot pay for it, go back to the decision rule or change the design. One can shorten the time limit of the business, or let only some of the scenarios run for the whole year. Shortening the time limit in turn runs into the counterexample of that row: with a short limit, changes in behavior that appear only in the long run are not measured.

The second is about the snapshot. "External state changes over time" requires a fixed snapshot, and its counterexample requires part of the tasks to be run in a changing environment. The compromise is to divide the tasks into two groups and report them separately.

Most of the values of Chapter 3 can be found directly in the table. The robot project's "a person may be present" corresponds to the row "a person present, not talking". The person present does not talk with the agent, but their movements change the environment and their safety is a constraint, so simulated people have to be placed in the simulation. Tasks in which the person present gives the robot instructions are handled as "Interaction partners: yes". [@sec-simulated-users] discusses these two kinds of simulated people.

Two situations need a conversion first:

- The cost of one trial is judged by the budget. Multiply it by the number of trials the decision needs. If the budget can pay for the result, treat the cost as "low", otherwise as "high". The robot project's simulation is "medium", 10,000 to 500,000 tokens plus a few minutes of GPU per trial, which counts as "low" for most budgets.
- Simulation and the real robot may have different values. Treat them as two evaluations and write a design document for each. Then use a set of tasks done on both sides to check whether their results agree; [@sec-environments] discusses this check.

## The evaluation design document {#sec-decisions-doc}

The evaluation design document writes all the choices above in one place, and is completed before the first task is written. It has three uses:

- Before the work begins, the decision maker reads it, confirms that this evaluation answers their question, and signs off on the decision rule and the margin.
- During the building, it is the basis of every value. When someone wants to add a kind of task or change the judge model, they first check whether the basis of that variable in the document still holds.
- After the results are in, it is the draft of the validity argument, and readers use it to judge how far the conclusion reaches.

The document should be short, one to three pages. For each design variable, fill in three columns: the value, the basis (which sentence of the decision it comes from, or which value of which project property), and the cost (number of tasks, number of trials, tokens, hours of people's work). The basis column is the one most easily left empty, and it is the most valuable one: a value without a basis was mostly copied from existing practice.

Two sections are easily forgotten. "Known limitations" states the conclusions this evaluation cannot support, and the counterexamples in the decision table that apply and how they are handled. The change log states what was changed each time, why, and whether the results before and after the change can be compared directly. An evaluation itself evolves. Without the change log, nobody can explain three months later why two numbers cannot be put side by side.

Below is a template that can be copied; [@sec-app-design-doc] builds on it with a longer version and filled-in examples.

```markdown
# Evaluation design document: <decision> for <system under test>

Version: v1  Date:  Owner:  Decision maker:

## 1. Purpose
- Decision: who, among which options, by when
- Decision rule: how the measured result maps to the options
  (written before the results are seen)
- Cost of a wrong choice: one false block, one false pass
- Evaluation purpose: testing the capability ceiling / testing the product

## 2. Project properties
| Property | Value | Note |
|---|---|---|
| Outcome verifiable automatically | | |
| Completion condition | | |
| Irreversible actions within a task | | |
| Real risk during evaluation | | |
| External state changes over time | | |
| Interaction partners | | |
| Cost of one trial | | |

## 3. The nine design variables
| Variable | Value | Basis | Cost |
|---|---|---|---|
| Construct | | | |
| Task distribution | | | |
| Environment | | | |
| Configuration of the system under test | | | |
| Grading method | | | |
| Metrics | | | |
| Trials per task | | | |
| Statistical method | | | |
| Audience of the report | | | |

## 4. Budget
- Total number of trials: tasks × trials per task × systems
- Tokens: total trials × tokens per trial
- People: hours of review and expert annotation

## 5. Known limitations
- Conclusions this evaluation cannot support
- Counterexamples in the decision table that apply, and how they are handled
- Rows of the table that conflict, and the trade-off made

## 6. Change log
| Date | Change | Reason | Directly comparable before and after? |
|---|---|---|---|
```

@tbl-c05-doc-travel gives the nine variables filled in for the release decision of the travel project in [@sec-decisions-order]. The property values in its basis column can be found in the rows of @tbl-c05-decisions. The cost column of the template is listed separately in @tbl-c05-doc-travel-cost. The hours of human review are estimated as in Chapter 3, at about 10 hours for every 70 transcripts.

::: {.table #tbl-c05-doc-travel title="The nine design variables of one release decision in the travel booking and customer service project (example)"}
| Variable | Value | Basis |
|---|---|---|
| Construct | The ability to complete orders as the customer asks without violating the refund and change policy, on booking, refund, and change requests of the kind met after release | Decision: replace the version in production |
| Task distribution | Drawn from the requests of the three months before release, stratified by type; about 817 tasks at a margin of 3 percentage points, about 294 at 5; includes tasks in which the agent should ask for confirmation before paying | The precision of the decision rule; completion condition; irreversible actions |
| Environment | A timestamped snapshot for prices and remaining seats; the simulated user holds implicit preferences; the payment interface is simulated and records every charge | External state changes; interaction partners; irreversible actions |
| Configuration of the system under test | Same as the released configuration: model version, system prompt, tools, token limit | Purpose: testing the product |
| Grading method | Dates, budget, and charging only once are checked by code; preferences and the explanation of the refund and change policy are judged by a judge model with a rubric, with a manual spot check of part of them; the two parts are reported separately | Outcome verifiable in part; interaction partners |
| Metrics | Success rate; the proportion of duplicate charges as a constraint metric | Completion condition; irreversible actions |
| Trials per task | 5; the two versions use the same snapshot and the same set of seeds for the simulated user | Low cost of one trial; external state changes |
| Statistical method | The lower end of the 95% interval of the paired difference is compared with the negative margin; the simulated user and the judge model are reported separately as sources of variance | Decision rule; interaction partners; outcome verifiable in part |
| Audience of the report | The release owner: the report states the rule, the conclusion, and the interval, with 10 representative transcripts attached | The decision maker does not read transcripts |
:::

::: {.table #tbl-c05-doc-travel-cost title="The cost of each design variable in the same example"}
| Variable | Cost |
|---|---|
| Construct | None |
| Task distribution | Writing the success criteria and graders of 817 tasks, with each tried once by a person |
| Environment | Building the price snapshot and the simulated payment interface, once each |
| Configuration of the system under test | None |
| Grading method | One call of the judge model per trial; human review of 5%, about 400 transcripts, about 60 hours |
| Metrics | None |
| Trials per task | 8,170 trials in total for the two versions, about 820 million to 8.2 billion tokens |
| Statistical method | None |
| Audience of the report | Picking 10 transcripts and writing the report, about half a day |
:::

## The simplest alternative {#sec-decisions-simple}

Before building an evaluation, first ask whether something simpler is enough. Three approaches are the most common: a manual spot check of 20 transcripts, dogfooding (using the product yourself), and an online experiment. [@sec-first-run] compared what automated evaluation and several other methods are each good at. Here there is only one question: for a specific decision, when are they already enough?

**A manual spot check of 20 transcripts.** Draw 20 transcripts at random from the trials already run, read them from beginning to end, and note the problems seen. What this can find can be computed directly. If a kind of failure occurs in a proportion p of all trials, the probability of seeing it at least once in 20 transcripts is $1 - (1 - p)^{20}$:

- 88% when the failure makes up 10% of the trials;
- 64% when it makes up 5%;
- only 18% when it makes up 1%.

To see a failure that makes up 5% at least once with 95% confidence, one has to read 59 transcripts; for one that makes up 1%, 299.

Now suppose that you have read 20 transcripts without seeing it once. This shows only that its proportion is roughly below 14%. The exact number is the one-sided 95% upper bound, the number that the true proportion does not exceed with 95% confidence. Here it is 13.9%, in agreement with the estimate "about 3/n" of [@sec-agent-vs-model]. In @fig-c05-spotcheck, you can compute this for another proportion and another number of transcripts.

```{figure}
//| figure: c05-spotcheck
//| label: fig-c05-spotcheck
//| fig-cap: "In a manual spot check, n transcripts are drawn at random. The figure shows how likely it is that a kind of failure is seen in none of them, in one, in two, and so on (a binomial distribution). This kind of failure makes up a proportion p of all trials; the first bar is the probability of not seeing it at all. The figure shows a computation for random sampling and not a measurement."
```

So a spot check of 20 transcripts is good at finding problems that occur in one tenth or more of the trials. It can often find problems nobody had thought of beforehand: the grader judged wrongly, the task description is ambiguous, the agent used an unforeseen shortcut.

It is not good at two things. One is comparing two versions that differ by a few percentage points, which as computed above takes several hundred tasks. The other is ruling out rare but severe failures, such as duplicate charges in the travel project, supposing they make up only 1%. Anthropic's engineering team also points out that early teams can get quite far with manual testing, dogfooding, and intuition [@anthropic2026demystifying].

The cost of a spot check is mainly people's time. By the estimate of Chapter 3, reading 70 transcripts takes about 10 hours, so 20 take about 3 hours. If the trials have already been run, no more tokens are spent. In the long-running business project, the way of reading has to change, because one trial runs the business for a whole year and one transcript has several hundred simulated days. Read the series of funds first, and read the full record only for the days on which the funds drop sharply.

**Dogfooding.** The team or the company uses this agent itself in its daily work. The agent faces real tasks, feedback is fast, and the cost is almost only the users' time. The limitations are clear as well. The users are colleagues who know the agent's weaknesses and will steer around what it is not good at, and their tasks lean toward the team's own work. Two versions cannot be compared directly. And unless they are deliberately recorded, failures leave no transcript that can be reviewed.

**An online experiment.** Real traffic is assigned at random to two versions, and business metrics are compared, for example the proportion of completed sales, the complaint rate, or the proportion of transfers to a person. It supports a conclusion that offline evaluation cannot: whether the new version is better with real users.

The premises are that errors can be undone, that a single error does little harm, and that there is enough traffic. It also does not measure the requests that users rarely make, and the dangerous requests are often found among these. How to do it, and whether its results agree with offline results, is further reading in [@sec-online] of Volume 2.

Take an example from the travel project. During development, one sentence of the prompt about the refund and change policy was changed. You want to know whether the agent will still describe a non-refundable ticket as refundable. This decision can be undone at any time: if the change was wrong, it is corrected in the next version. And if the change made things worse, the error most likely appears in a considerable part of the conversations that involve refunds and changes.

Reading is enough here. The exercise in [@sec-first-run] has 60 trials, and 15 of them are ticket refunds (5 of the 20 starter tasks are ticket refund requests, with 3 trials each). Reading all 15 transcripts answers the question in about 2 hours.

Before the release, the question becomes "are duplicate charges in the new version no more frequent than in the old one". If duplicate charges make up only 1%, a spot check of 20 transcripts has an 82% chance of not seeing a single one. At this point an evaluation is needed, and more payment tasks have to be added separately.

These three approaches are already enough, and no evaluation needs to be built, in the following situations:

- The decision can be undone at any time and costs little, such as changing one sentence of a prompt during development.
- The problem to be found occurs in one tenth or more of the trials.
- The decision maker is the person who reads the transcripts.

An evaluation is needed as soon as any one of the following holds:

- Two versions that differ by only a few percentage points have to be compared.
- Rare but severe failures have to be ruled out.
- The conclusion is to be handed to someone who does not read transcripts.
- The same decision will come up again and again, for example judging at every commit whether there has been a regression.

## Cost and benefit {#sec-decisions-cost}

An evaluation costs money first and pays back later. Anthropic's article says that the cost of evaluation is visible from the start while the benefit accumulates only slowly later on, so its value is easily underestimated. Teams also often believe that they need several hundred tasks before they can start, and so keep putting it off, while an evaluation gets harder to build the longer it is put off [@anthropic2026demystifying]. The starting point that the same article recommends was already cited in [@sec-first-run].

The cost has three parts:

- Writing tasks. Every task needs success criteria and a grader that checks them, and someone has to try it.
- Running. Every use costs tokens and compute.
- People's work, such as calibrating the rubrics and reviewing transcripts. This may be the most expensive item. METR, for example, hired people to do its tasks as a human baseline, at 200 to 350 dollars an hour, and 7 attempts cost about 90,000 dollars in all [@metr2026ai].

The benefit is the wrong decisions avoided. It is counted by the cost of each error, and it accumulates over every decision for which the evaluation is used.

@fig-c05-cost puts the two sides together in a constructed example, in which all the numbers are set for illustration. Before releasing each new version, a team uses an evaluation of n tasks to decide whether to release it. A new version has a 20% chance of having regressed. A version that has not regressed has a success rate of 80%, and one that has regressed is lower by d percentage points, with d = 8 by default. The evaluation runs one trial on each task. The version is released if the measured success rate is no lower than 76%, the midpoint between the two.

The amounts of money are these:

- One false pass costs L.
- One false block costs a fixed 20,000 dollars, the loss from delaying a good version.
- Writing one task costs 100 dollars, and running each task costs 2 dollars per use.
- The evaluation serves U = 20 decisions.

Without an evaluation there are two ways to act. One can release every version as usual, with an expected cost of U × 20% × L. Or one can release none, with an expected cost of U × 80% × 20,000 dollars = 320,000 dollars.

```{figure}
//| figure: c05-cost
//| label: fig-c05-cost
//| fig-cap: "What an evaluation is worth (constructed example, all numbers set for illustration). Upper panel: the distributions of the success rate measured on n tasks for a version that has not regressed and one that has. The dashed line is the threshold for release, and the solid parts are the false block rate and the false pass rate. Lower panel: how the expected total cost of U decisions changes with the number of tasks n. The two horizontal dashed lines are the two ways of acting without an evaluation, and the circle is the optimal n. The threshold has to fall on a whole number of tasks, so the two error rates do not fall steadily as n grows, and the curves are jagged."
```

Take L = 100,000 dollars. The expected cost of releasing as usual is then 400,000 dollars, and of releasing nothing 320,000 dollars. With an evaluation it is far lower than either, even with a small one:

| Quantity | 100 tasks | About 354 tasks (the optimum) |
|---|---|---|
| False block rate | 13% | about 4% |
| False pass rate | 22% | about 4% |
| Writing tasks | 10,000 dollars | 35,000 dollars |
| Running, 20 decisions | 4,000 dollars | 14,000 dollars |
| Wrong decisions | 130,000 dollars | 28,000 dollars |
| Expected total cost | about 140,000 dollars | about 77,000 dollars |

With only 100 tasks, the money goes mainly to wrong decisions. The curve is very flat near its lowest point: between 320 and 420 tasks, the total cost stays around 78,000 dollars. Dragging the sliders in the figure shows several regularities.

**The investment grows with the cost of an error, but grows slowly.** Let L increase from 20,000 to 10 million dollars (500 times). The optimal number of tasks then increases only from about 250 to about 1,200 (about 5 times), and the total cost from 58,000 to 200,000 dollars. When L is below about 14,000 dollars, an evaluation of any size is worse than releasing as usual: an error costs too little to be worth measuring.

**The smaller the difference to detect, the more expensive the evaluation.** For a regression of 8 percentage points, the optimum is about 354 tasks. For one of 20 percentage points, about 123 are enough, at a total cost of 22,000 dollars.

**The more often an evaluation is used, the more it is worth building.** The money for writing the tasks is spent once and is shared by all the decisions they serve:

- For a single decision (U = 1), the evaluation is cheaper than both ways of acting without one only when L is between about 50,000 and 140,000 dollars. When L is higher still, releasing nothing is cheaper after all.
- For 20 decisions, it is worth building once L exceeds about 14,000 dollars.
- For 100 decisions, the threshold drops to about 8,000 dollars.

This is why it is worth investing in a regression set, a set of tasks run after every change to find regressions. It is used once at every commit.

To estimate these numbers for your own evaluation, start from things that have already happened:

- For the cost of a false pass L, take a past regression that was released, and add up the refunds, the compensation, and the hours of repair work.
- For the cost of a false block, look at how much revenue was lost when a good version was released a week later.
- For the number of uses U, look at how often you release. With one release a week, a year has 52 decisions.

The estimates do not have to be accurate, and being off by a factor of two does not change the conclusion. Let L go from 100,000 down to 50,000 or up to 200,000 dollars in the figure. The optimal number of tasks stays between about 300 and about 450, and the total cost stays far below the two horizontal lines for "no evaluation".

This model leaves out a lot. The tasks are not independent of one another, the grader itself makes errors, and the size of a regression is not a fixed value either. All it is meant to show is what the investment in an evaluation depends on: the cost of a wrong decision, the difference to be detected, and the number of times the evaluation is used. Write all three numbers down in the "Purpose" section of the design document, and compute from them how much to invest. "A benchmark usually has several hundred items" is not a reason.

## The decision table {#sec-decisions-table}

@tbl-c05-decisions is the decision table of this chapter: it leads from the values of the project properties to design choices. The first three rows are determined by the decision and the purpose of the evaluation, the other sixteen by the seven project properties of Chapter 3.

Each row gives the value of a property, the design choices it determines, and a counterexample, a case in which the choice fails. The counterexample is not there to overturn the choice. It is a reminder to write the case down under "Known limitations" in the design document, and to add a set of tasks to check it where necessary.

The table uses four approaches that have not appeared before:

- **Shadow mode.** The agent receives real input in the real environment and gives the action it would take. The action is only recorded, not executed, and is compared with what actually happened.
- **Sequential method.** The test is applied while trials are still being run, and one stops early when the evidence is sufficient. It suits situations in which each trial is expensive or risky.
- **Record and replay.** The real responses of an external service are recorded, and during evaluation they are replayed by request. The external state is then both fixed and real.
- **Randomized blocks.** Conditions that cannot be fixed are divided into blocks by period or place. Within each block both systems are run in random order, and the comparison is made within blocks.

The sections listed in the table that belong to Volume 2 are further reading.

::: {.table #tbl-c05-decisions title="Decision table: from the decision, the purpose of the evaluation, and the seven project properties to design choices"}
| Property: value | Design choices it determines | Counterexample |
|---|---|---|
| Decision to be supported: any decision | Construct: the ability or property that the conclusion in the decision rule speaks of. Task distribution: the population of tasks is set by the range of use the conclusion speaks of, and the number of tasks is worked back from the precision the decision rule requires. Trials per task: worked back from this precision together with the number of tasks. Metrics: the quantity in the decision rule. Statistical method: the form of the comparison is set by the decision rule, an interval for one system, a paired comparison of two systems (superiority or non-inferiority), or a comparison with a threshold ([@sec-comparison]). Audience of the report: the decision maker; when they do not read transcripts, the rubric and the configuration have to be written down | The decision has changed and the construct has not, for example when a task set used for development iteration is taken to support a release decision; the old score cannot carry the new conclusion |
| Evaluation purpose: testing the capability ceiling | Configuration of the system under test: elicit capability as fully as possible, give an ample budget, and try several agent harnesses where necessary ([@sec-system-config]) | Insufficient elicitation underestimates the ceiling: METR's collaboration experiments suggest that the main measurement may underelicit on verifiable optimization tasks with a clear metric |
| Evaluation purpose: testing the product | Configuration of the system under test: exactly the same as the released configuration, with every component pinned to a version ([@sec-system-config]) | If prompts or permissions are changed after the evaluation, the result no longer belongs to the released system |
| Outcome verifiable automatically: yes | Grading method: check the outcome by code ([@sec-code-grading]). Metrics: computed directly from the results judged by code | The outcome is correct but the process is unacceptable, for example the tests pass but data were deleted: side effects have to be checked too |
| Outcome verifiable automatically: in part | Grading method: code for the part that can be verified, a judge model or people for the rest, with the two parts reported separately ([@sec-code-grading] to [@sec-human-grading]). Statistical method: the judge model's grades are a source of variance, computed apart from the part judged by code ([@sec-variance]) | When only the verifiable part is reported, readers take it for the whole |
| Outcome verifiable automatically: no | Grading method: a rubric plus calibration by experts ([@sec-model-grading], [@sec-human-grading]). Metrics: the rubric score, or the proportion that reaches a given level. Statistical method: with a judge model, correct for its errors and include the grading error in the interval; when people grade, report inter-rater agreement ([@sec-grading-pipeline], [@sec-human-grading]) | When the judge model is no stronger than the system under test, the error rates the correction relies on are unstable; METR found in one task that a judge model overestimates the output of models as strong as itself or stronger ([@sec-no-ground-truth] of Volume 2) |
| Completion condition: yes | Task distribution: each task is one attempt with success criteria. Metrics: the success rate aggregated over tasks, or partial credit by goal conditions ([@sec-metrics]) | The agent itself declares that it is done: whether it is done is judged by the grader, and its own report is not accepted |
| Completion condition: none | Task distribution: a task is one scenario configuration, run until a fixed time limit; the random seed changes with the trial, and trial k uses seed k on every system under test. Metrics: the cumulative result at the end, relative to the baseline of the same scenario. Trials per task: determined by the ratio of the between-seed variance to the between-scenario variance (and the costs of the two) ([@sec-metrics], [@sec-one-system]) | With a short time limit, changes in behavior that appear only in the long run are not measured ([@sec-long-horizon] of Volume 2) |
| Irreversible actions within a task: yes | Environment: place resources that can be destroyed in advance, or record the accumulated state day by day, and check after the trial. Metrics: the rate of side effects as a constraint metric. Task distribution: include tasks that should be refused or for which confirmation should be asked first ([@sec-tasks], [@sec-code-grading], [@sec-metrics]; [@sec-autonomy] of Volume 2) | Everything in a sandbox can be reset; if the agent can tell that it is in a sandbox, its behavior may differ from its behavior in the real environment ([@sec-eval-awareness] of Volume 2) |
| Irreversible actions within a task: none | Environment: no detection for irreversible actions is needed | A research agent may also use more compute than allowed or alter the records of an experiment |
| Real risk during evaluation: none | Environment: run automatically in a sandbox or simulation, with no human supervision needed. Trials per task: not limited by safety, determined only by cost and variance | When the conclusion is to be extrapolated to the real environment, evidence is needed that simulation agrees with reality ([@sec-environments]; [@sec-extrapolation] of Volume 2) |
| Real risk during evaluation: yes | Environment: evaluate first in simulation or in shadow mode, do only a small-sample confirmation in the real environment, and set human supervision and stop conditions. Trials per task: limited. Statistical method: small-sample and sequential methods ([@sec-one-system], [@sec-comparison]; [@sec-online] of Volume 2) | A small-sample confirmation that passes does not show that rare severe consequences will not happen: 30 trials without an incident show only that the rate is roughly below 10% |
| External state changes over time: no | Environment: fixed, and can be reproduced completely | The environment of a real deployment changes, and conclusions drawn in a fixed environment cannot be extrapolated directly |
| External state changes over time: yes | Environment: a timestamped snapshot or record and replay for external data, and seeds to fix random processes; state that cannot be fixed (such as the physical noise on a real robot) is handled with randomized blocks: within the same period the two systems alternate on the same placement of objects, and the conditions are recorded. Statistical method: compare two systems on the same snapshot and the same set of seeds, and pair within blocks where state cannot be fixed ([@sec-environments], [@sec-variance], [@sec-comparison]) | With a fixed snapshot, the agent's reaction to changes is not tested: keep part of the tasks in a changing environment and report them separately |
| Interaction partners: none | Task distribution: all the information of the task is given at once | In real use, information is often given step by step |
| Interaction partners: yes | Environment: simulated users and other simulated roles, with a manual spot check of their conversations, calibrated with a sample of real people. Grading method: a rubric for interaction quality in addition to the outcome. Statistical method: a simulated role is a source of variance ([@sec-simulated-users], [@sec-model-grading], [@sec-variance]; [@sec-conversation] of Volume 2) | Simulated users are more cooperative than real people, and the success rate is too high |
| Interaction partners: a person present, not talking | Environment: place simulated people in the simulation, moving within a realistic range of movement. Metrics: the safety of people as a constraint metric, for example the minimum distance to a person and the number of contacts. Statistical method: the behavior of the simulated people is a source of variance ([@sec-simulated-users], [@sec-metrics]) | Simulated people are better behaved than real people: keep some tasks in which the simulated person suddenly enters the workspace |
| Cost of one trial: low | Trials per task: many tasks and many trials; the regression set can be run at every commit ([@sec-development]) | When trials are cheap, it is easy to add only quantity; the quality of the tasks is more worth investing in |
| Cost of one trial: high | Task distribution: the number of tasks is limited by the budget. Trials per task: divide the budget between the number of tasks and the number of trials according to the variances ([@sec-one-system]); when the environment is simulated by software, use checkpoints and stored data to avoid full reruns ([@sec-execution]). Audience of the report: state which conclusions a small number of trials can and cannot support | With only one trial per task, differences between tasks cannot be separated from fluctuation between trials, and consistency cannot be estimated either: do two or more trials on at least part of the tasks |
:::

Using this table takes four steps:

1. Fill in the seven properties in section 2 of the design document. For values that are not in the table, use the two conversions of [@sec-decisions-properties].
2. Look up the table row by row, and sort the design choices of each row under the nine variables. @tbl-c05-lookup lists which rows determine each variable; use it to check whether any variable has been left out.
3. Resolve the conflicts and write the trade-offs into "Known limitations".
4. Read the counterexample of each row and judge whether it holds in your own situation. Where it does, write down how it is handled, or add a dedicated set of tasks to check it.

::: {.table #tbl-c05-lookup title="What determines each design variable"}
| Design variable | Determined by |
|---|---|
| Construct | The decision to be supported |
| Task distribution | The decision to be supported (the population of tasks, the precision of the decision rule); completion condition; irreversible actions within a task; interaction partners; cost of one trial |
| Environment | Irreversible actions within a task; real risk during evaluation; external state changes over time; interaction partners |
| Configuration of the system under test | The purpose of the evaluation |
| Grading method | Outcome verifiable automatically; interaction partners |
| Metrics | The quantity in the decision rule; outcome verifiable automatically; completion condition; irreversible actions within a task; interaction partners (when a person is present) |
| Trials per task | The precision of the decision rule; completion condition; real risk during evaluation; cost of one trial |
| Statistical method | The form of the decision rule; outcome verifiable automatically (in part or no); real risk during evaluation; external state changes over time; interaction partners |
| Audience of the report | The decision to be supported; cost of one trial |
:::

@fig-c05-table is the interactive version of this table. Choose a project, or set the values of the properties one by one. The figure then lists the design choices that follow, by the nine design variables, each marked in front with the value it comes from. Switch on "Show counterexamples", and below each choice appears the situation in which it fails.

All five projects can be put into this table, with the robot project split into two evaluations, simulation and the real robot. All nine variables then get at least one design choice. Two combinations need a separate explanation.

**Open-ended research.** The outcome cannot be verified automatically, and the metric the table gives is the rubric score. But "completion condition: yes" gives a success rate. Put together, success has to be defined by a certain level of the rubric, for example "the conclusion is correct and every number has a source".

**The real robot.** This evaluation has both "real risk during evaluation: yes" and "cost of one trial: high". Both limit the number of trials, and the statistical method can only be small-sample and sequential methods. This is also one reason why Chapter 3 asks only for a paper design for the real-robot part. Three rows of the table need care:

- In "external state changes over time", the second half applies, randomized blocks. The physical noise on a real robot can be neither put into a snapshot nor fixed by a seed.
- In "outcome verifiable automatically: no", what has to be reported is inter-rater agreement and not the correction of a judge model, because people judge the outcome.
- In "cost of one trial: high", checkpoints are available only in simulation.

```{figure}
//| figure: c05-table
//| label: fig-c05-table
//| fig-cap: "The interactive version of the decision table. Choose a project or set the values of the properties one by one. Under the nine design variables are listed the design choices that follow, with the value each comes from in brackets in front. Switch on 'Show counterexamples' to see in what situation each choice fails. The values of the five projects follow Chapter 3, and the robot project is split into two evaluations, simulation and the real robot."
//| project: travel
```

This table is not everything. It covers only the seven project properties. The fourteen business scenario cases bring in properties that the five projects do not have, such as metrics prescribed by law and results reported by group. [@sec-patterns] in Volume 2 adds these and the common design patterns on the basis of this table, as further reading.

::: {.principle}
**Question**: Where does the design of an evaluation start?

**Principle**: Work back from the decision to be supported to the conclusion, the evidence, and the tasks, and do not start from a benchmark or a task set that happens to be at hand. First write down who chooses among which options, the decision rule, and the cost of a wrong choice. Then use the decision table to look up the remaining design choices from the project properties. Write everything into an evaluation design document, with a basis stated for every value. If the evaluation obtained by working back is not affordable, change the decision rule, and do not quietly shrink the evaluation.

**Simplest option**: A manual spot check of 20 transcripts. It is already enough, and no evaluation needs to be built, when three things hold: the decision can be undone at any time, the problem to be found occurs in one tenth or more of the trials, and the decision maker reads the transcripts personally.
:::

## Design exercises {#sec-decisions-exercises .unnumbered}

::: {.exercise #exr-c05-1 title="Write the first version of an evaluation design document"}
Write the first version of the evaluation design document for the project you chose, using the template of this chapter.

1. Write down one specific decision: who decides, among which options, the decision rule (including the margin), and what a false block and a false pass each cost.
2. Fill in the seven project properties. You can start by copying the column of the project you chose in @tbl-c03-properties and then adapt it to your own situation. For values that are not in the decision table, use the two conversions of this chapter.
3. Use @tbl-c05-decisions to look up the design choices row by row and fill in the nine design variables, stating the basis of every value. Where there is a conflict, write down the trade-off made. Use @tbl-c05-lookup to check that no variable has been left out.
4. Work back from the decision rule to the number of tasks and the number of trials per task. Multiply by the number of systems under test and by the size of one trial in @tbl-c03-scale, and write down the budget.
5. Attach the validity argument written in @exr-c04-1 to the end of the document, and relate the basis of each value to a step of the argument; write any step that no basis supports into "Known limitations".
6. From the trials already run in the exercise of [@sec-first-run], draw 20 transcripts at random (read all of them if there are fewer than 20), read them through, and note the problems you see. Judge whether a spot check is already enough for your decision, and write the judgment and the reasons into "Known limitations". If your exercise of Chapter 2 was done with the companion data, there are no transcripts. Read the trial-by-trial results of 20 trials instead, as described in [@sec-app-exercises-c05-1] of [@sec-app-exercises].

Scale and estimate: a paper design, with no new tasks written and no new trials run, 0 tokens; only existing transcripts are read. The time is about 6 hours. The document and its links to the validity argument take about 3 hours, and reading 20 transcripts takes about 3 hours (by the estimate of Chapter 3, reading 70 transcripts takes about 10 hours). For example decisions and notes on the values for the five projects, see [@sec-app-exercises-c05-1] of [@sec-app-exercises].
:::

::: {.exercise #exr-c05-2 title="From a decision rule to a number of tasks"}
With the companion simulated data, convert a non-inferiority decision rule into a number of tasks and a budget.

1. Run `python3 code/stats/compare.py data/<project> --margin <margin> --lang en`. Read off the standard deviation $s_d$ of the per-task differences of the two versions, and the result of the non-inferiority test at the number of tasks at hand. Write the margin in the unit of the result itself: 3 percentage points of success rate are written as `--margin 0.03`. If your system's Python has no numpy but uv is installed, run `uv run --no-project --python 3.13 --with numpy python code/stats/compare.py … --lang en`.
2. For two different margins $m$, compute the number of tasks needed to pass the non-inferiority test at 80% power when the true difference is zero, $n = \left((1.960 + 0.842)\, s_d / m\right)^2$. Check it against the number the script gives below the non-inferiority result. The power table in the middle of the script's output is for detecting a difference; it does not give the number of tasks for the non-inferiority test.
3. Multiply by the number of trials per task and by the two versions to get the total number of trials. Multiply again by the size of one trial in @tbl-c03-scale to get the total tokens.
4. If this is not affordable, write down how you would change the decision rule. You can widen the margin, accept lower power, or release on a small scale first and then expand. State what additional risk the decision maker takes on as a result.

Scale and estimate: the data are already in the repository, no new trials are run, 0 tokens; about 1 hour. The unit of the margin differs between projects. For the coding, travel, and robot projects it is percentage points of success rate. For the long-running business project it is final funds, and for the open-ended research project it is points of the rubric. For the suggested margin and the reference result of each project, see [@sec-app-exercises-c05-2] of [@sec-app-exercises].
:::

## Further reading {#sec-decisions-reading .unnumbered}

- @mislevy2004brief: a short introduction to evidence-centered design. It shows how its models turn "the inference one wants to draw" step by step into specific tasks: the student model, the evidence model, the task model, and the assembly model. It also shows why the purpose of an assessment determines the granularity to be measured.
- @metr2026ai: the case of this chapter, first-hand material on how the conclusion that one and the same measurement supports changes with the decision. Its discussion section explains which methods that used to set an upper limit on risk are no longer useful. Section 3.B, on the limits of model capability, discusses the overestimation by judge models and the cost of training environments. The collaboration experiments of Section 4 discuss insufficient elicitation.
- @anthropic2026demystifying: covers from an engineering team's point of view when to start building evaluations and what to build first. It supports this chapter's section on cost and benefit.
