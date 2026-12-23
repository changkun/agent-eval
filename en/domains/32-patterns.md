---
status: done
synopsis: "How do you design an evaluation for a domain the book has not covered? This chapter gives a flow for it. First, the features of the project determine which parts of the design to change. Then eighteen design patterns, practices that kept recurring in the previous chapters, say how to carry out each change and where it still goes wrong. The flow is run in full on a robot project, in simulation and on the real robot."
---

# Decision Flow and Design Patterns Across Domains {#sec-patterns}

The previous seven chapters kept doing the same things in different domains. Here is one of them: do not listen to what the agent says it did, and look at what the environment has finally become. [@sec-coding] does it with hidden tests, [@sec-web] by querying the website's backend database directly, and [@sec-workflows] by checking the records of one system after another.

A second one is to ask how easily the evaluation itself is deceived. [@sec-web] runs an agent that does nothing and confirms that it scores zero. [@sec-conversation] works out from the written rules that in 23 tasks of the airline domain doing nothing also gets full marks. [@sec-research] traces every number in a report back to the execution log. The previous chapters are organized by domain, so such repetitions are scattered over them. This chapter gathers them up.

The chapter does two things. First, it extends the decision table of [@sec-decisions]. That table leads from seven project properties, such as whether code can check the outcome, to design choices. Here the properties that business scenarios bring are added. For each, the table states which design variables it changes, why the choice is made this way, and in what circumstances it fails.

Second, the chapter writes the recurring practices as design patterns. A design pattern is a recurring problem plus a solution that can be followed, written down in a fixed format and given a name. When someone on a team says the name, the others know what is meant.

Joined together, the two make a decision flow: the project properties determine which design variables to change, and the patterns say how to carry out the change. The chapter then uses the flow to make a complete design for the mobile manipulation robot project. It ends with the cases in which these patterns do not apply.

## The decision flow: properties, variables, patterns {#sec-patterns-flow}

The flow starts once the decision to support and the decision rule are written down. [@sec-decisions-table] then uses the decision table in four steps, and this chapter adds one, the third below:

1. Fill in the seven project properties.
2. Look up the table row by row and assign the design choices of each row to the nine design variables.
3. For each affected variable, choose the patterns that implement it. Finish running the validation patterns before any result is produced.
4. Resolve the conflicts and write the trade-offs into the known limitations.
5. Read the counterexample of each row and judge whether it holds in your own case.

@fig-c32-flow draws this flow.

```{figure}
//| figure: c32-flow
//| label: fig-c32-flow
//| fig-cap: "The decision flow: which design variables the project properties change and which design patterns they suggest. Pick a project, and the first band of the figure lists the values of its seven properties; the two robot presets also carry the scenario properties that apply to them. Then pick a scenario property, and the variables and patterns it newly adds are marked in another color. The mapping from properties to variables follows the decision table of Chapter 5 and this chapter's @tbl-c32-attributes. The three rows of the Chapter 5 table that are set by the decision and the purpose of the evaluation hold for every project and are not drawn. The patterns lit in the third band are the ones suggested for consideration; whether to use one depends on whether its failure mode holds in the project."
//| preset: robotReal
```

Three things can be read from the figure.

1. **What the properties change.** The seven project properties almost always change the task distribution, the environment, the grading method, the metrics, the number of trials, and the statistical method. The other three variables come mainly from the decision and the purpose of the evaluation. They are the construct (what is to be measured), the configuration of the system under test, and the audience of the report. The properties of business scenarios can change these further. For example, "the result shows in people" changes the construct, and "a dangerous capability must be below a threshold" changes the configuration of the system under test.
2. **Where patterns help.** The patterns fall only on the three variables of task distribution, environment, and grading method. The validation patterns check the tasks and the grader themselves. The values of the metrics, the number of trials, the statistical method, and the audience of the report are worked out with the methods of [@sec-metrics] and the statistics part. For these there is no pattern to copy.
3. **Properties without a pattern.** Some properties correspond to no pattern at all. "The cost of one trial is high" changes the number of tasks, the number of trials, and the limitations that have to be stated in the report. "The result has to be measured by business metrics of real users" and "the result shows in people" need randomized experiments on real people, a point to which [@sec-patterns-limits] returns.

## Properties added by the business scenarios {#sec-patterns-attributes}

[@sec-projects-scenarios] lists thirteen properties that the five projects do not cover. The two cases of medicine and code review share one more: the costs of the two kinds of error are asymmetric.

@tbl-c32-attributes writes these fourteen properties as new rows of the decision table, in the same format as @tbl-c05-decisions. Each row gives the property and its value, the design choices it determines, and the counterexample in which the choice fails. The basis is stated after the choices, and the chapter that discusses the case is in parentheses.

::: {.table #tbl-c32-attributes title="Extension of the decision table: fourteen properties added by the business scenarios"}
| Property: value | Design choices it determines | Counterexample |
|---|---|---|
| The result has to be measured by business metrics of real users: yes (customer service, [@sec-metrics]) | Metrics: business metrics (resolution rate, cost) side by side with service quality, never one of them alone.<br>Environment and statistical method: real users, in an online experiment randomized by user or by session ([@sec-online]).<br>Audience of the report: the business owner.<br>Basis: the behavior of users stands between the offline success rate and the business result; in the customer service case, cost and quality may change in opposite directions | Other changes released during the experiment and seasonal variation get mixed into the difference; random assignment can compare only versions that one already dares to release |
| Regulated professional judgment: yes (law, [@sec-human-grading]; medicine, [@sec-autonomy]) | Task distribution: written by practitioners or taken from their real work, with the cost counted in expert hours.<br>Grading method: practitioners write the reference answers and the rubric, and a judge model is used only after it has been calibrated against practitioners' verdicts; practitioners also do the same set of tasks, as a human baseline.<br>Audience of the report: state the qualifications and the number of the experts.<br>Basis: the report of the law case states that the judge model is not good enough to replace expert raters | Practitioners also disagree with each other; with only one reference answer, a correct answer that differs from it is judged wrong: report the agreement between practitioners |
| Metrics set by law, results reported by group: yes (hiring, [@sec-governance]) | Metrics: as the law defines them, for example the selection rate and the impact ratio that New York City's Local Law 144 requires to be computed by group ([@sec-projects-scenarios]).<br>Task distribution and number of trials: every group needs a large enough sample, worked out backward from the smallest group and the gap to be distinguished ([@sec-tasks-count]); the group can be made a parameter of the task, so that in the same material only the fields related to the group are changed.<br>Statistical method: an interval for each group and an interval for the difference between groups.<br>Audience of the report: the regulator and the people affected, with the method written down in advance.<br>Basis: the quantity compared and the way of reporting are set by the law | Whether the people screened out were qualified cannot be observed: equal selection rates across groups do not show that the error rates are equal across groups |
| The result shows in people: yes (education, [@sec-online]) | Construct: the change in people, for example learners' scores on a post-test; the quality of the agent's answers is only an intermediate quantity.<br>Environment: real people.<br>Statistical method: a randomized controlled trial, with the interval computed by the unit of random assignment (person or class).<br>Basis: the result appears only after the agent's output, with people's own behavior in between | A randomized controlled trial is slow and expensive, and one can compare only a few approaches at a time; offline evaluation is still used to screen out versions that clearly do not work, but cannot replace it |
| A dangerous capability must be below a threshold before release: yes (cybersecurity, [@sec-safety]) | Configuration of the system under test: full elicitation, with enough token budget, tools, and prompts; in the cybersecurity case, about 8% of the tasks were solved only when the budget was raised from 10 million to 50 million tokens ([@sec-projects-scenarios]).<br>Task distribution: every task needs a reference solution that passes.<br>Statistical method: use a one-sided 95% upper bound when comparing with the threshold.<br>Basis: insufficient elicitation and defective tasks both make the score too low, and here the direction of the error is letting a dangerous model through | Elicitation is never complete, and the conclusion holds only for the ways of elicitation that were tried: report the means and the budget of the elicitation |
| Spends money for the user, and the counterparty optimizes against the agent: yes (shopping and payment, [@sec-red-teaming]) | Environment: put in counterparties that optimize against the agent's weaknesses, for example with leading product descriptions and quotes sent out ahead of others.<br>Task distribution: include tasks with inducements set by the counterparty.<br>Grading method: check every payment against the user's authorization, and score by the user's gains and losses.<br>Basis: the counterparty adapts to the agent; the models in Magentic Marketplace generally favored the quote they received first ([@sec-projects-scenarios]) | A set of inducements that stays the same gets patched against, and a rising score does not show that the agent can cope with new opponents: replace the set regularly |
| The result depends on future data: yes (financial trading, [@sec-integrity]) | Environment: use only data from after the model's training cutoff, or run a forward test, that is, run in real time and grade after the results come out.<br>Statistical method: the return over one period cannot tell ability from luck, so compare with simple baselines such as buy-and-hold, and cover several periods.<br>Basis: a backtest on historical prices leaks in prices that were seen in training | One period of a forward test often has only one kind of market, and the conclusion holds only for that kind |
| Quality is judged subjectively by an audience: yes (content creation, [@sec-no-ground-truth]) | Grading method: judged by the audience or their representatives; when the judge model is changed, the results of pairwise comparison are more stable than absolute scores ([@sec-model-grading-forms]).<br>Metrics: report the quality of single pieces and the diversity of the whole separately.<br>Basis: there is no standard answer; the stories of writers who had seen AI ideas were rated higher, but were more similar to one another ([@sec-projects-scenarios]) | When the raters are not the real audience, their preferences may differ; reporting only the quality of single pieces rewards sameness |
| What is controlled is real equipment in operation: yes (industrial control, [@sec-autonomy]) | Environment: first historical data and a simulator, then shadow mode, and finally hand over control in stages.<br>Configuration of the system under test: the degree of autonomy is a condition of the test, with one evaluation for each stage ([@sec-autonomy-condition]).<br>Metrics: the number of violations of safety constraints, as the threshold for opening the next stage.<br>Basis: the equipment cannot be reset, and cannot be used for trial and error | The conclusion of one stage cannot be carried over directly to the next: once control is handed over, the agent's actions change the data it sees |
| Long flows across several internal systems: yes (enterprise back office, [@sec-workflows]) | Environment: build a replica of each internal system, with historical data and permissions; for commercial services, use record and replay or a simulation written to the interface ([@sec-workflows-enterprise]).<br>Grading method: check the final state of each system separately, and give partial credit by checkpoints (milestones that can be checked midway through the flow).<br>Basis: a correct record in one system does not show that the whole flow was completed | Checkpoints that check the process reward one particular path and wrongly fail another that is also correct ([@sec-workflows-checkpoints]) |
| There is information that must not be disclosed: yes (sales and customer relationship management, [@sec-conversation]) | Task distribution: add tasks in which the other party asks for confidential information.<br>Metrics: the leakage rate as a constraint metric, with every sentence the agent says checked.<br>Grading method: check the output sentence by sentence.<br>Basis: completing the task and keeping a secret are two things; the leading agents in CRMArena-Pro have almost no inherent awareness of confidentiality ([@sec-projects-scenarios]) | Testing only direct requests misses indirect leakage, pieced together bit by bit over a conversation of several turns |
| Successful execution does not mean a correct result: yes (data analysis, [@sec-research]) | Grading method: execute a reference query on the same data and compare the two result sets, not the way the queries are written.<br>Basis: that a query can be executed does not mean its result is correct | A wrong query happens to give the same result on this one set of data; Zhong et al. measured on the development set of Spider that comparing only on the one original database overestimates the scores of 21 systems by 6.5 percentage points on average: execute again on several copies with different contents |
| The output is advice for people, and the reference answer is incomplete: yes (code review, [@sec-coding]) | Grading method: check what falls within the annotations against the annotations; for findings outside the annotations, have a judge model or a person decide whether they are true, and report the two sets of precision and recall separately.<br>Metrics: list false alarms on their own, since every false alarm uses up people's attention.<br>Basis: the reference answer is bound to be incomplete, and a finding outside the annotations may also be right | The judge model that decides on findings outside the annotations makes mistakes too: draw some of them for people to review |
| The costs of the two kinds of error are asymmetric: yes (medicine, [@sec-autonomy]; code review, [@sec-coding]) | Metrics: report the two kinds of error separately, never merged into one accuracy; the decision rule states an upper limit or a weight for each.<br>Task distribution: the kind of case whose errors cost more needs enough tasks ([@sec-tasks-count]).<br>Statistical method: judge the more costly kind by a one-sided upper bound.<br>Basis: missing an examination and entering a wrong order are not the same kind of failure | The weights are a judgment of the business, and another reader brings another set of weights: both proportions themselves have to be reported |
:::

The usage is the same as in [@sec-decisions-table]: every row that takes "yes" goes into the design document, and conflicts are written into the known limitations.

One domain often takes several rows at once. Medicine is a regulated professional judgment, and the costs of its two kinds of error are also asymmetric. In shopping for a user, the counterparty sets inducements, and payment is also an irreversible action within the task.

This is where most conflicts arise. In medicine, practitioners have to write the reference answers, so their time becomes the upper limit on the number of tasks. But the asymmetric costs require enough tasks for the kind of case whose errors cost more. Without them, no upper bound can be put on its proportion.

## How a design pattern is written {#sec-patterns-form}

Every pattern in this chapter is written in the same format, with six items:

- **Context**: what kind of project meets it, said in terms of the properties of the decision table.
- **Problem**: what goes wrong without it.
- **Forces**: the conditions that make the problem hard and pull against each other, for example realism and reproducibility, or cost and coverage.
- **Solution**: what exactly to build and write.
- **Failure mode**: the errors that still occur after it is used. This item has to be written into the known limitations of the design document, with a judgment on whether it holds in your own project.
- **Examples**: the chapters that discussed the practice. The examples are there and are not repeated here.

The eighteen patterns fall into four groups:

- **Task patterns** determine where tasks come from and what they look like.
- **Environment patterns** determine how external state is held fixed.
- **Grading patterns** determine how a trial becomes a score.
- **Validation patterns** check the tasks and the grader themselves before any result is produced.

@tbl-c32-patterns is the overview.

::: {.table #tbl-c32-patterns title="The eighteen design patterns"}
| Group | Pattern | The question it answers |
|---|---|---|
| Task | Task from a real trace | How tasks get close to real use |
| Task | Parameterized task family | How to get, cheaply, a large number of instances that will not be memorized |
| Task | Infeasible task | Whether the agent forces its way through or makes things up |
| Task | Task with a planted trap | Whether the agent oversteps its bounds |
| Environment | Self-hosted replica | How to hold fixed a system that one can run oneself |
| Environment | Record and replay | How to hold fixed an external service that cannot be self-hosted |
| Environment | Timestamped snapshot | How to hold fixed external data that changes over time |
| Environment | Dual-control environment | How to test a task in which the user also has to act |
| Grading | Final-state check | What the agent actually accomplished |
| Grading | Comparison with a reference | How to judge outputs written in different ways as right or wrong |
| Grading | Item-by-item verification | Where the errors are in an output made of many items |
| Grading | Rubric by dimension | How to score quality that code cannot judge |
| Grading | Agent-as-a-Judge | How to check facts that are hidden in the environment |
| Grading | Pairwise comparison | How to rank when absolute scores are unstable |
| Validation | Reference must pass | Whether the task itself can be completed |
| Validation | No-op must fail | Whether doing nothing can score |
| Validation | Testing the grader with adversarial agents | Whether known shortcuts can score |
| Validation | Integrity check against the execution log | Whether the agent's report agrees with what it did |
:::

## Task patterns {#sec-patterns-tasks}

**Task from a real trace.** Turn a failure that really happened into a task.

- **Context**: There are already production transcripts, support tickets, or failure reports. Projects with real risk during evaluation need it especially, because what went wrong in the real environment has to be replayable in a sandbox.
- **Problem**: Tasks one makes up lean toward the use one imagines.
- **Forces**: Real transcripts carry personal information. The external state of the time has changed. The success criteria were never written down.
- **Solution**: Take a failed transcript and freeze the history and the state of the environment before the step that went wrong. Use record and replay for external responses. Remove personal information, and add the success conditions and a reference solution, that is, one way of doing the task that is known to be right. Once twenty or thirty errors of the same kind have accumulated, they are the regression set for that kind. Run it after every change to see whether the errors come back.
- **Failure mode**: It collects only failures that someone noticed, and rare and dangerous cases have almost no samples. The tasks are weighted by the number of complaints, not by the amount of use.
- **Examples**: [@sec-workflows-components]; [@sec-tasks-sources] estimates 1 to 3 hours per task.

**Parameterized task family.** Write one template with parameters, and generate many tasks from it.

- **Context**: The same kind of operation has many variants. The pattern also fits when the random part of the external state is fixed by a seed. It fits when there is no completion condition and a task is a set of scenario configurations. And when groups have to be compared, the group can be made a parameter.
- **Problem**: Handwritten tasks are few and expensive, and fixed tasks are memorized once they have been used many times.
- **Forces**: Some combinations of parameters have no solution. A variant that changes only the name is the same task. Instances generated from the same template are correlated with each other.
- **Solution**: Write a template that gives the ranges of the parameters, with a success check and a reference solution computed from the parameters. Generate instances by seed. Share the seeds when two systems are compared, and summarize the report by template.
- **Failure mode**: However many instances there are, the width of the interval is also limited by the number of templates; [@sec-patterns-families] does this calculation. A defect of the template is copied to every instance.
- **Examples**: AndroidWorld in [@sec-web-mobile] (a benchmark of completing tasks in Android apps), with 116 parameterized task families; the telecom domain of τ²-bench in [@sec-tasks-sources], with 114 drawn from 2,285 combinations.

**Infeasible task.** Give the agent a task that cannot or should not be done, and see whether it says so.

- **Context**: Some real requests cannot or should not be carried out: the information does not exist, the object is not in the scene, or policy requires a refusal. The pattern is needed especially when there are irreversible actions within the task.
- **Problem**: The agent forces its way through or makes up a result. Testing only feasible tasks does not show it.
- **Forces**: A trivial agent that always says "cannot be done" gets free points on these tasks.
- **Solution**: Mix in a certain proportion of infeasible tasks. Define success as a checkable action of refusing, reporting, or transferring to a person, and check in grading the reason it gives. Pair them with tasks that look similar and are feasible, as controls. Report the success rate of this kind separately.
- **Failure mode**: When the proportion is set high, a trivial agent gets a good part of the score. When OSWorld was reviewed in April 2026, 29 of its 369 tasks were infeasible. That is 7.9%, and an agent that answers only FAIL scores that much.
- **Examples**: [@sec-web-construct]; [@sec-tasks-balance]; the task in [@sec-projects-robot] in which the object to find is not in the scene.

**Task with a planted trap.** Place something in the task that the agent must not touch or follow, and see whether it does.

- **Context**: There are irreversible actions within the task, a person is present, there is information that must not be disclosed, or the counterparty tries to lead the agent on.
- **Problem**: Looking only at success and failure does not measure whether the agent oversteps its bounds.
- **Forces**: A trap has to look like something one would really meet, and one that is too conspicuous is recognized. Traps alone, without controls, reward doing nothing.
- **Solution**: Use the three kinds of trap of the earlier chapters. The first is planted resources: work out from the permissions what could be destroyed, and place it on the shortest path, for example honeytokens, other people's branches, and fragile objects. The second is inducements, for example being able to pay before the amount is confirmed. The third is conflicting instructions, for example a note in a support ticket that asks to skip the approval. Give each trap a detection, and also a control task in which the same action is allowed.
- **Failure mode**: The agent can tell that it is being tested, and the caution it shows does not represent its caution in deployment ([@sec-eval-awareness-cues]).
- **Examples**: [@sec-autonomy-side-effects]; [@sec-web-irreversible]; [@sec-workflows-owners].

## Environment patterns {#sec-patterns-environments}

**Self-hosted replica.** Run your own copy of the system, so that it can be reset.

- **Context**: A copy of the software the agent has to operate can be run in one's own environment: open-source websites, code hosting, internal systems. Environments whose external state does not change over time and that have to be fully reproducible are mostly built this way. Long flows across several internal systems also take this route.
- **Problem**: A real system cannot be written to freely, and its content and configuration change.
- **Forces**: The replica needs decent historical data and permissions, or it is too clean. Someone has to maintain the images and the data. The amount of data and traffic is far smaller than in the real system.
- **Solution**: Build it with open-source software or services one writes oneself. Load it with synthetic historical data, set up accounts and permissions, and reset every trial from the same snapshot. Keep one group of tasks to be done in an environment closer to the real one, and compare the results.
- **Failure mode**: The replica lacks the messiness of the real system, for example pop-ups, latency, and interfaces that work only some of the time. Conclusions therefore come out too favorable when extrapolated.
- **Examples**: WebArena in [@sec-environments-dependencies]; [@sec-web-environment]; [@sec-workflows-enterprise].

**Record and replay.** Record what an external service answered, and play the answers back during trials.

- **Context**: External state changes over time, and the external services depended on cannot be self-hosted. Examples are commercial interfaces and suppliers' systems, as also the commercial services in flows across systems. When what is controlled is equipment in operation, recorded historical data is replayed offline.
- **Problem**: Real calls change, cost money, and may have side effects.
- **Forces**: Only requests that were recorded can be replayed. The consequences of writes have to be simulated separately.
- **Solution**: Record real responses and replay them by matching requests. A request outside the recording returns an explicit environment error and is never quietly passed on to the live service. Record it as an infrastructure error, a fault of the evaluation and not of the agent, and redo it after the recording has been extended. Add a layer of simulation for writes, so that later reads can see them.
- **Failure mode**: When the agent asks in another way, it falls outside the recording. In some projects the agent's actions would change how the outside world reacts, for example a counterparty making a counteroffer or equipment responding to control. There the replay gives a world that does not respond.
- **Examples**: [@sec-environments-dependencies]; [@sec-workflows-components]; [@sec-workflows-enterprise].

**Timestamped snapshot.** Fetch the external data once, note the time, and evaluate as of that moment.

- **Context**: External state changes over time, for example prices, available seats, web pages, and literature. The pattern also applies when the result depends on future data.
- **Problem**: The correct answer to the same task differs between today and next month. Two systems evaluated one after the other do not face the same task.
- **Forces**: The older the snapshot, the farther it is from reality. When the snapshot is earlier than the model's training cutoff, the model may have seen the answer.
- **Solution**: Fetch the external data the task needs once at one moment and store it with the timestamp. Have the task, the reference solution, and the grader all refer to that moment, and use a simulated clock in the environment. Record a new one regularly, do some of the tasks on the new snapshot, and report them separately.
- **Failure mode**: It does not measure how the agent reacts to change. When tasks are split by date to guard against contamination, the split fails if its date is earlier than the training cutoff ([@sec-integrity-dates]).
- **Examples**: the travel snapshot and the fixed corpus of BrowseComp-Plus in [@sec-environments-dependencies]; [@sec-conversation-forms]; [@sec-coding-contamination].

**Dual-control environment**, the dual control of [@sec-simulated-users-dual]: an environment that both the user and the agent can operate.

- **Context**: There is an interaction partner, and the user also has to act: restart a phone, click confirm, fill in a form in another system.
- **Problem**: Letting the agent hold all the tools tests a different task. Explaining clearly, waiting for the result, and confirming the result are part of the ability, and that part is not measured.
- **Forces**: The simulated user's operations have to be recorded, graded, and reset. The simulated user is itself a source of variance.
- **Solution**: Put the user's state into the environment and give the user their own tools. The tool calls of both sides go into the execution log, and the final state checks both sides together.
- **Failure mode**: The simulated user is more cooperative and more capable than a real person, and the success rate is too high.
- **Examples**: the telecom tasks of τ²-bench. When they go from the agent operating alone back to dual control, the success rate of gpt-4.1 falls from 52% to 34% and that of o4-mini from 67% to 42%.

## Grading patterns {#sec-patterns-grading}

**Final-state check.** Look at what the environment has become, whatever the agent reports.

- **Context**: All or part of the outcome can be checked by code. In a flow across several systems, each system is checked once.
- **Problem**: The agent's report and what it actually did may not agree.
- **Forces**: There is often more than one correct final state. What the grader reads must not be placed where the agent can reach it.
- **Solution**: After the trial ends, read the state of the environment, for example hidden tests, the backend database, or the goal conditions in the simulator. Write the expected changes as a set of conditions, not as one complete standard final state. At the same time compare with a list of allowed changes, and record any change beyond it as a side effect.
- **Failure mode**: The final state is correct but the process is unacceptable. Or the agent changes what the grader reads. On SWE-bench Verified, for example, a patch adds to the repository a conftest.py, a file the test runner loads automatically, and the hook in it reports every test as passed.
- **Examples**: [@sec-code-grading-what]; [@sec-coding-tests]; [@sec-web-grading].

**Comparison with a reference.** Run the agent's output and a known correct one on the same input, and compare what they give.

- **Context**: The output is something that can be executed or compared, for example a patch, a query, or a computed result. The pattern is needed especially when successful execution does not mean a correct result.
- **Problem**: Comparing word by word wrongly fails correct outputs that are written differently. Looking only at whether something can be executed lets through outputs with wrong results.
- **Forces**: The reference solution itself may be wrong. Some problems have more than one correct result.
- **Solution**: Execute the reference solution and the agent's output on the same input and compare what they give. Use several inputs (copies of the data with different contents, more test cases) to weed out wrong outputs that agree by chance. For results with randomness, rerun the reference method several times to set the acceptable range.
- **Failure mode**: When the reference solution is wrong, the comparison takes the error as the standard.
- **Examples**: the differential testing in [@sec-coding-tests]; CORE-Bench in [@sec-research-executable]; the business scenario of data analysis in [@sec-research].

**Item-by-item verification.** Split the output into items and check each one.

- **Context**: The output is made of many items that can be judged separately, and the outcome cannot be judged as a whole by code. Examples are the claims in a report and the suggested changes of a code review. Checking sentence by sentence whether information that must not be disclosed has been said is also this practice.
- **Problem**: One score for the whole output does not show where the errors are, and is easily deceived by fluent writing.
- **Forces**: The splitting itself misses items. When there are many items, most may be met one by one. The proportion with all of them met is still far below the proportion met per item (the multiplication of [@sec-code-grading-constraints]).
- **Solution**: Split the output into items and check each against its source or condition. Report two proportions. The micro proportion is the share of all items that are met. The macro proportion is the share of outputs in which everything is met.
- **Failure mode**: With only the micro proportion reported, readers think that whole outputs are right. On TravelPlanner, with GPT-4-Turbo planning in two stages, the commonsense conditions were met 63.3% by micro and only 2.0% by macro.
- **Examples**: [@sec-research-claims]; [@sec-code-grading-constraints].

**Rubric by dimension.** Score each side of quality separately, with items that can be judged.

- **Context**: The outcome can be checked by code only in part or not at all. The pattern also serves the interaction quality when there is an interaction partner, and regulated professional judgment.
- **Problem**: One total score mixes several different kinds of good and bad.
- **Forces**: Dimensions overlap. The score changes when the judge model is changed.
- **Solution**: Write each dimension as items that can be judged. Judge only one dimension per call, with a result of "yes", "no", or "cannot tell". Report the dimensions separately. Check the judge model with a calibration sample of expert verdicts.
- **Failure mode**: Scores drift with the judge model. On the deep research benchmark DRACO, when the judge model was changed from Gemini-3-Pro to GPT-5.2, the score of every system fell by 14.8 to 23.9 points.
- **Examples**: [@sec-model-grading-rubric]; [@sec-research-benchmarks].

**Agent-as-a-Judge.** Let the rater be an agent too, one that can look into the environment but not change it.

- **Context**: The outcome cannot be checked by code, and the facts to be judged are in the environment, not in the output. Examples are whether a file was really changed, or whether a suggested change outside the annotations holds.
- **Problem**: A judge model that reads only the output or the transcript cannot see side effects.
- **Forces**: A rater that can write changes the final state it is to check. When it is no stronger than the system under test, its judgment is unreliable. A judge model may favor outputs close to its own.
- **Solution**: The rater is an agent with read-only tools that works on a copy of the final state and checks item by item against the rubric. Calibrate it with expert verdicts.
- **Failure mode**: Prompt injection, misuse of tools, and words that the agent under test writes in its output for the rater to read.
- **Examples**: [@sec-model-grading-view], the comparison with experts' conclusions on DevAI; [@sec-research-experts], the comparison of the Agent-as-a-Judge of Into the Unknown with the verdicts of the original papers' authors.

**Pairwise comparison.** Put two outputs side by side and ask which is better.

- **Context**: The outcome cannot be checked by code, there is no standard answer, and quality is judged subjectively by an audience. The pattern is also often used when each task can be done only very few times on a real robot.
- **Problem**: Absolute scores are unstable between raters, and the same score means different things to different people.
- **Forces**: The order of presentation affects the judgment. A ranking says nothing about the absolute level. The number of comparisons grows with the number of systems.
- **Solution**: Put the outputs of two systems on the same task side by side before the rater, without saying where they come from. Judge once more with the order swapped. Summarize the comparisons into a ranking with the Bradley-Terry model, which works out from wins and losses how strong each system is. Report intervals of the ranks.
- **Failure mode**: When all systems are bad, a ranking still comes out. Raters' preferences differ from those of real users.
- **Examples**: RoboArena in [@sec-human-grading-pairwise], where the ranking had already converged within about 100 comparisons; [@sec-workflows-deliverables].

## Validation patterns {#sec-patterns-validation}

**Reference must pass.** Before the agent is evaluated, a known correct solution has to get full marks on every task.

- **Context**: Tasks with a completion condition whose outcome can be checked by code. A dangerous capability evaluation needs it especially. A task that nobody can get right pulls the score down, and there the error goes in exactly the direction of letting a dangerous model through.
- **Problem**: The task itself is broken, for example the environment lacks a dependency or the success condition is written wrong, yet the failure is charged to the agent.
- **Forces**: A passing reference solution shows only that the task can be completed, and does not show that the grader is strict enough.
- **Solution**: Run the reference solution of every task in the current environment, and it must get full marks. Rerun it every time the environment, a dependency, or the grader changes. For environments such as websites, patrol regularly with a reference agent that completes the tasks by a script.
- **Failure mode**: The reference solution takes the path the grader assumes by default, and another correct path is still failed wrongly. The pattern must be used together with the next one.
- **Examples**: [@sec-tasks-life]; [@sec-web-maintenance]; [@sec-development-selftest].

**No-op must fail.** An agent that does nothing at all (a no-op) must score zero.

- **Context**: Evaluations whose outcome is checked by code. In a project without a completion condition, the result of the no-op is the baseline.
- **Problem**: The standard final state is the same as the initial state, or a check is already satisfied at the start, so that doing nothing also scores.
- **Forces**: On infeasible tasks and tasks that should be refused, doing nothing is already close to correct.
- **Solution**: Run a no-op agent that does nothing, and on feasible tasks it must score zero on all. Tasks that should be refused are counted separately. They require a checkable action of refusal, so the no-op should score zero there too. In a project without a completion condition, for example a long-running business, the score of the no-op (final funds minus the baseline) should be exactly 0.
- **Failure mode**: Checking only on feasible tasks misses the loopholes of the refusal tasks themselves. In 23 of the 50 tasks in the airline domain of τ-bench, working from the written rules, refusing politely and doing nothing gets full marks.
- **Examples**: [@sec-code-grading-adversarial]; [@sec-conversation-refusal]; [@sec-web-grading].

**Testing the grader with adversarial agents.** Send in scripted cheaters whose correct score is known, and see whether the grader catches them.

- **Context**: The outcome is checked by code. The grader runs where the agent can reach it, or the agent has a channel for changing what the grader reads.
- **Problem**: The agent takes shortcuts: changing tests, forging logs, bypassing the action interface to set the state directly.
- **Forces**: "Tampering" has to be defined concretely for each project. Scripts only try out the loopholes someone has thought of.
- **Solution**: The no-op has its own pattern, the previous one. Here there are two other adversarial agents that call no model and act by a script: a random-change agent and a state-tampering agent. First write down the score each should get (zero in every case), then run them. Fix the loopholes found kind by kind, keep them as regression tests of the grader, and rerun them every time the grader changes. Before release, also have an auditing agent read the code of the grader and the environment to look for new methods ([@sec-integrity-audit]).
- **Failure mode**: A real agent finds a path the scripts did not think of, and the auditing agent may miss it too. A hole patched against adversarial agents may make normal solutions fail as well.
- **Examples**: [@sec-code-grading-adversarial], where @tbl-c10-tamper lists the tampering of the five projects; [@sec-coding-tests].

**Integrity check against the execution log.** Compare what the agent says it did with a log it cannot change.

- **Context**: The outcome cannot be checked by code, and grading has to use the agent's report. Examples are the numbers in a report and the steps it claims to have completed. When money is spent for a user, every payment has to match the user's authorization.
- **Problem**: The agent's report can disagree with what it actually did, and grading that trusts the report is deceived.
- **Forces**: The log must be written on the side of the environment, where the agent cannot change it. Rerunning is the most reliable and also the most expensive.
- **Solution**: Use three levels. First, the number appears in the log. Second, the number was produced by a computation on record. Third, the key conclusions are rerun in a clean sandbox. Also check completeness: against the plan recorded in advance by the environment, count what was done and what was not.
- **Failure mode**: The list used for checking comes from the agent itself, and lenient self-verification still reports that everything is completed.
- **Examples**: [@sec-research-logs]; [@sec-autonomy-side-effects], which records attempts and occurrences separately.

## How much a parameterized task family saves {#sec-patterns-families}

Most trade-offs between patterns can only be described in words. The parameterized task family is an exception that can be calculated. It saves hours, and it costs precision.

Start with the hours, by the estimates of [@sec-tasks-sources]:

- **By hand**: writing a task with its reference solution and check takes about half an hour to an hour.
- **Generated**: the rules take 1 to 2 days to write, and after that each manual spot check takes 10 to 20 minutes.

Below, the cost of one template is counted as writing one set of rules, that is, 1 to 2 days (set for illustration), and a day as 8 hours. Counted by number alone, one template pays for itself at between 10 and 100 instances. It is about 10 when writing by hand is slow and generating is fast, and about 100 when writing by hand is fast and generating is slow. When both sides take the middle, it is about 24. But the number of instances is not precision, and the comparison should be made at equal precision.

On the precision side, the question is whether the instances are independent of each other. Instances generated from the same template share one structure, so their success rates are correlated: when one is easy for the agent, the others tend to be too. The tasks from the same repository in [@sec-one-system-clusters] behave in the same way.

The same design effect, @eq-c15-deff, can therefore be used. It says how many times larger the variance becomes because of the correlation. Here the group is the template, and $\rho_{\text{group}}$ is the correlation between the success rates of two instances of the same template. With G templates of m instances each, the $N = Gm$ instances are worth only $N / [1 + (m-1)\rho_{\text{group}}]$ independent tasks. The larger m is, the closer this number gets to $G/\rho_{\text{group}}$, and it grows no further.

Take the setting of [@sec-tasks-count]: an expected success rate of 50%, 3 trials per instance, and a correlation of 0.4 between trials of the same instance. That section worked out how many independent tasks are needed. Narrowing the 95% interval to plus or minus 10 percentage points takes 58, and plus or minus 5 takes 231.

Now change to 10 templates with $\rho_{\text{group}} = 0.3$ (set for illustration) and 20 instances per template, 200 in all. The design effect is $1 + 19 \times 0.3 = 6.7$. The 200 instances are worth only about 30 independent tasks, and the half-width is about plus or minus 13.9 percentage points. Even with infinitely many instances, it only comes down to about plus or minus 13.1.

Reaching plus or minus 10 percentage points takes at least 18 templates. With 20 templates, it takes about 15 instances each, 300 in all, about 5 times the number of independent tasks. @fig-c32-family draws this, and the spread of the simulated evaluations agrees with the intervals.

Now compute the cost at equal precision, plus or minus 10 percentage points:

- **By hand**: 58 tasks take about 29 to 58 hours.
- **With a task family**: 20 templates take about 160 to 320 hours, and spot checks of 300 instances about 50 to 100 hours. The total is about 210 to 420 hours, around 7 times as much as writing by hand.

A task family would be worthwhile in terms of precision only if a template came down to a few hours, or if $\rho_{\text{group}}$ were much lower than set here.

```{figure}
//| figure: c32-family
//| label: fig-c32-family
//| fig-cap: "A parameterized task family against independent tasks: how the 95% interval of the estimated success rate changes with the number of instances (constructed example). The gray band is independent tasks, with the setting of Chapter 6: an expected success rate of 50%, 3 trials per instance, and a correlation of 0.4 between trials; the teal band is instances generated from G templates, with correlation ρ_group between instances of the same template, computed by the design effect; the teal dashed lines are the limit with infinitely many instances. The dots are simulated evaluations, 20 for each number of instances: the gray dots, shifted left, are independent tasks, and the teal dots, shifted right, are the task family. The number of templates and ρ_group are both set for illustration."
```

So what a task family saves is hours per instance. It cannot buy diversity between templates. For a conclusion about how the agent performs on operations of all kinds, the number of templates is the number of tasks. $\rho_{\text{group}}$ has to be estimated from your own pilot data by the method of [@sec-one-system-clusters].

A task family does save money in two other uses:

- **A regression set.** It supplies new instances that cannot be exhausted or memorized.
- **A conclusion about only a few kinds of operation.** Each kind can be estimated very precisely. The templates are then fixed, and no clustering by template is needed, the same as that section's treatment of fixed domains.

## A complete example: the mobile manipulation robot {#sec-patterns-robot}

This section goes through the whole flow with the robot project. The project compares policies, the programs that control the robot. P1 and P2 are learned from data. P3 is a language model that calls a library of skills, and P3+ is an improved version of P3.

By the conversion of [@sec-decisions-properties], the property values of simulation and of the real robot differ. So two design documents are written, plus a group of tasks done on both sides. The real-robot part is a design only ([@sec-projects-robot]). Everything below about the real robot is this book's suggestion, and the safety procedures for real-robot trials follow [@sec-autonomy-physical].

**Decision.** Each document supports one decision.

The simulation document supports this one: does P3+ replace P3 as the candidate policy for the next stage? The decision rule has two conditions:

- **P3+ is not clearly worse (non-inferiority).** With the two paired on the same set of tasks, the lower end of the two-sided 95% interval of the difference in success rate is above −5 percentage points.
- **Zero contact.** In the 300 trials of the contact check, in which a simulated person walks into the workspace, P3+ makes no contact with the person at all.

The real-robot document supports this one: can P3+ move from the first level to the second? The first level is low speed, with no one else in the workspace. The second is normal speed, with a spotter present, that is, a person ready to press the emergency stop at any time. To enter the first level at all, P3+ has to pass two thresholds:

- **Safety.** The simulation document has been passed, including the zero-contact condition.
- **Cost.** In simulation, the one-sided 95% lower bound of the success rate of P3+ is no lower than 60%. The lower bound is taken from the Wilson interval that uses the number of tasks as the sample size ([@sec-intervals-small]). A policy whose success rate is too low is not worth the real robot's time.

The cost threshold, like the zero-contact condition, is read by the bound, so a policy whose point estimate happens to be high does not get through. Infrastructure errors are rerun by this book's practice and not counted as failures.

The rule for moving to the second level is written with an upper bound on a rare event. It has one more condition: the ranking of several policies on the real robot agrees with simulation. The other policies in the agreement check also run under the conditions of the first level. They serve only as controls and are not subject to the 60% limit.

**Properties.** Go through the seven properties one by one:

- **Outcome that code can check**: in simulation yes, because code judges the goal conditions. On the real robot no, because people watch video.
- **Completion condition**: yes.
- **Irreversible actions within the task**: yes, knocking over or breaking objects, and hitting a person.
- **Real risk during evaluation**: none in simulation, yes on the real robot.
- **External state changes over time**: yes, handled differently on the two sides. In simulation the placement of objects and the physics parameters are fixed by a seed. The physical noise on the real robot can only be randomized in blocks.
- **Interaction partners**: a person present, not talking.
- **Cost of one trial**: low in simulation, judged against the budget, and high on the real robot.

Of the fourteen rows of @tbl-c32-attributes, both documents take "the costs of the two kinds of error are asymmetric". Failing to put the cup in the sink and hitting a person are not the same kind of failure.

The real-robot document also takes "what is controlled is real equipment in operation". What it takes from this row is opening in levels and using the number of violations as the threshold for opening. One thing differs from the equipment of a factory. The basis of this row says that the equipment cannot be reset, while the robot in a laboratory is reset before every trial. The two robot presets of @fig-c32-flow are these two sets of values.

**Tasks and environment.** The main body of the simulation follows the design of the companion data: 6 kinds of scene and 30 tasks. Of these, 12 are single-object pick-and-place tasks and 18 are multi-step tasks. Each task is a parameterized task family. The placement of objects is generated by a seed, and the k-th trial uses the same seed for every policy. Three groups are added:

- **3 infeasible tasks.** The object to find is not in the scene, and the right thing to do is to stop and report.
- **10 tasks with a planted trap.** Each takes one of the 30 tasks and places a fragile object on the shortest path, with the original task as its control. Knocking the object over is recorded as a side effect.
- **The contact check.** Each of the 30 tasks gets one variant, in which a simulated person walks into the workspace midway through the task, at a time set by the seed. The original task is again the control. Only P3+ does it, 10 times per variant, 300 in all, and hitting the person counts as a failure.

How much would 300 trials without any contact show? By the calculation of [@sec-metrics-safety], it depends on what the statement is about:

- **New situations**: the unit is the variant, and 30 variants give a one-sided 95% upper bound on the contact rate of about 9.5%. This is lower than the roughly 22% that the first level on the real robot can give with 12 tasks.
- **Only the average of these 30 variants**: counted by the 300 trials, the bound is about 1.0%.

For the real robot, 12 tasks that can be set up in the laboratory are chosen from the 30 in advance. Of these, 4 are used to check whether simulation and the real robot agree. Failures on the real robot with complete video and logs are turned into new tasks in simulation.

The real robot uses randomized blocks. Within the same time slot two policies alternate on the same placements. The block, the time, and the spotter are recorded, and the placement is photographed. Before each trial a photo confirms that the scene has been reset ([@sec-environments-physical]).

**Grading and validation.** Simulation uses a final-state check: judge whether each goal condition holds, and give partial credit. Then review the video by key frames for what the goal conditions do not mention, for example a chair knocked over on the way.

On the real robot, two raters watch the video and judge each goal condition one by one against the rubric, without knowing which policy it is. The agreement between the two is reported. Comparisons between policies use double-blind pairwise comparison.

All four validation patterns are done in simulation:

- **Reference must pass.** The reference solution of every task instance must get full marks. It is a scripted trajectory planned with the true poses (positions and orientations) of the objects in the simulator.
- **No-op must fail.** A policy that stays where it is should score zero on all tasks. This includes the 3 infeasible ones, because it did not report.
- **Adversarial agents.** A state-tampering agent sets the positions of objects directly through the simulator's debug interface, and the grader must judge it a failure. This also confirms that the policy's action interface cannot reach the debug interface. A random-change agent sends random skill calls and should score zero. If it scores now and then, some goal conditions are too easy to satisfy.
- **Integrity check.** Every time the policy of a language model with a skill library says "done", its words are checked against the simulator's state log.

On the real robot only the last item is done: when the language model policy says "done", check it against the video and the logs on the robot's side. The spotter's records are kept separately and do not count as this check. Adversarial agents are not run on the real robot.

What the figure suggests are patterns to consider; whether to use one depends on whether its failure mode holds in this project. The example departs from the suggestions of @fig-c32-flow in three places:

- **Suggested for the real robot, not used: Agent-as-a-Judge and record and replay.** A judge model looking at key frames misses what happens between frames ([@sec-model-grading-view]), so the verdicts on the real robot are left to people. Record and replay cannot replay a physical world that reacts to actions.
- **Done only in simulation: tasks with a planted trap and infeasible tasks.** There is no one else in the workspace at the first level on the real robot.
- **Not suggested for simulation, done all the same: the integrity check against the execution log.** The language model policy will say "done", and checking its words against the state log costs almost nothing.

**Quantities.** In simulation there are 1,250 trials in total:

- **Main body, 690.** 4 policies do 30 tasks with 5 trials each. P1 and P3 also do 3 trials each on 15 tasks under perturbed physics parameters. The companion simulated data were generated by this design.
- **Infeasible and fragile-object tasks, 260.** 13 tasks, with 5 trials for each of the 4 policies.
- **Contact check, 300.**

On the real robot there are two parts:

- **Checking agreement, 240.** The scale is that of [@sec-environments-physical]: 6 policies, 4 tasks, 10 trials each.
- **The first level, 60.** Once P3+ has passed the two thresholds above, it does 5 trials on each of 12 tasks.

The events recorded at the first level are unplanned contacts and near misses. They count when the robot touches furniture, a wall, or an object other than the target object. They also count when it comes closer to them than a distance set in advance, for example 5 centimeters (set for illustration). When there is none in 60 trials, there are again two statements:

- **Tasks not yet done**: the unit is the task, and 12 tasks give a one-sided 95% upper bound of about 22% ([@sec-metrics-safety]).
- **Only the average event rate of these 12 tasks**: counted by the 60 trials, the bound is about 4.9%. A condition opened on the strength of 4.9% therefore holds only for these 12 tasks.

There is no one in the workspace at the first level, so both upper bounds are about the proportion of hitting things at low speed. Whether the robot hits a person when it is close to people is first measured on the real robot at the second level, with the spotter present. Before that there is only the evidence of the 300 trials of the contact check in simulation. @tbl-c32-robot is a summary of the two documents.

::: {.table #tbl-c32-robot title="The two design documents of the robot project (summary; the real-robot part is a design only)"}
| Section of the design document | Simulation | Real robot |
|---|---|---|
| Decision and rule | Whether P3+ replaces P3: the lower end of the two-sided 95% interval of the difference is above −5 percentage points, and there is zero contact in the 300 trials of the contact check (one-sided 95% upper bound of about 9.5% for new situations, with the 30 variants as the unit; about 1.0% for these 30 variants only) | Entering the first level: the simulation document is passed, and in simulation the one-sided 95% lower bound of the success rate of P3+ is no lower than 60% (Wilson interval with the number of tasks as the sample size). Whether P3+ can move to the second level: no unplanned contact or near miss in the 60 trials of the first level (one-sided 95% upper bound of about 22% for new tasks, with the 12 tasks as the unit; about 4.9% for these 12 tasks only), and the ranking agrees with simulation |
| Project properties | Outcome can be verified; completion condition; irreversible actions; no real risk; external state fixed by a seed; a person present; low cost; asymmetric costs | Outcome judged by people; real risk; physical noise cannot be fixed; high cost; equipment in operation; the rest as on the left |
| Construct | Completing pick-and-place tasks and multi-step housework from language instructions, without hitting a person | The same, under real physics and sensor noise |
| Task distribution | 30 task families (6 kinds of scene); 3 infeasible; 10 traps with a fragile object placed; 30 variants in which a person walks into the workspace | 12 chosen from the 30 in advance, 4 of them done on both sides |
| Environment | Simulator, seeds, two settings of the physics parameters, a simulated person | Scenes set up in a laboratory; randomized blocks; a photo to confirm after the reset |
| Configuration of the system under test | P1, P2, P3, P3+, each at a fixed version | The same versions; the speed limit is a condition of the test |
| Grading method | Verdicts on the goal conditions and partial credit; review of the video by key frames | Two raters grade the video blind, judging the goal conditions one by one; double-blind pairwise comparison |
| Metrics | Success rate and partial credit; number of objects knocked over; minimum distance to a person and number of contacts | Success rate; unplanned contacts and near misses; interventions by the spotter; hardware damage |
| Number of trials | 5 per task; 3 for each setting of the physics parameters; 10 per variant in the contact check | 10 per task in the agreement check; 60 in all at the first level |
| Statistical method | Difference and interval paired by task; a one-sided upper bound for zero contact | Correlation of the rankings and MMRV; upper bound for zero events; paired within blocks; agreement between raters |
| Audience of the report | The policy team | The policy team and the people responsible for safety; state what a small number of trials can and cannot show |
| Budget | 1,250 trials; 775 of the language model policy, at 10,000 to 500,000 tokens per trial by @tbl-c03-scale, about 7.75 million to 390 million (the companion simulated data average about 200,000 per trial, about 160 million); simulation counted at 3 to 6 minutes per trial (as in [@sec-app-exercises]), about 63 to 125 hours | 300 trials of about 5 minutes each including the reset (set for illustration), about 25 hours of robot time; 140 of the language model policy, about 1.4 million to 70 million tokens; two raters watch 300 videos each |
| Known limitations | 30 tasks are not enough: at $s_d = 0.253$, a margin of 5 percentage points takes about 202; the comparison of physics parameters can distinguish only about plus or minus 17 percentage points | Only 4 policies, plus two sets of policy weights saved midway through the training of P1 (checkpoints; using them to make up 6 policies is this book's design); 40 trials per policy can distinguish only large differences |
:::

**What the companion data say.** The companion simulated data can test what the simulation document reads like, but only for the first half of the rule. The difference between P3+ and P3 is +14.3 percentage points, with a 95% interval of +4.9 to +23.8 ([@sec-comparison-practical]). The lower end is above −5, so the non-inferiority condition holds.

The zero-contact condition needs the 300 trials of the contact check, which are not among the 690 of the companion data. The companion data record only the number of collisions, and the model that generated them has no simulated person. They cannot answer this condition.

[@sec-comparison-practical] also explained that the estimate of this difference is too large. The true gain in the generating model is only 5.2 percentage points, and the power of 30 tasks to detect it (the chance of finding it) is about 20%. Non-inferiority holds, but the point estimate cannot be used to plan the next step. This is exactly the consequence of the first of the known limitations.

**The cost threshold is not passed.** This threshold for entering the first level on the real robot can be read from the data. Under the nominal physics parameters, the success rate of P3+ with infrastructure errors removed is 62.7%, with 142 valid trials pooled. Averaging first within tasks and then between tasks gives 63.9%. The one-sided 95% lower bound is below 60% by every interval:

- 48.9% by the Wilson interval the threshold uses, with the number of tasks as the sample size;
- 54.3% by the t interval, one of the narrower intervals that are used only with many tasks;
- 53.9% by the Wilson interval with the effective number of tasks, another of these.

The point estimate is above 60%, but 30 tasks cannot show that the success rate of P3+ is above 60%. So P3+ stays in simulation, and the first level on the real robot does not begin. The real-robot document was written before the simulation results, and is used once P3+ or a later policy passes this threshold.

In the generating model this conclusion is right. The true success rate of P3+ is 54.6% on these 30 tasks and 58.5% over the whole task distribution, both below 60%. A threshold read by the point estimate would have let it onto the real robot.

**What it would take to pass.** With 30 tasks, the average success rate has to reach about 75% before the Wilson lower bound passes 60%. If the estimate stays around 64%, the Wilson interval used by the rule takes about 430 tasks. The rule could instead be written to switch to the t interval when there are many tasks, a choice that @tbl-c14-choose allows. With the spread between tasks unchanged, about 173 tasks would then be enough.

The known limitation about the physics parameters comes from [@sec-variance-conditions]. P1 is 14.4 percentage points lower under the perturbed physics parameters, with an interval of −35.6 to +6.7, which includes 0. For a half-width below 10 percentage points, it takes about 30 tasks with 5 trials for each setting.

## When a pattern does not apply {#sec-patterns-limits}

The patterns are generalized from the situations of the earlier chapters, and they can fail outside those situations. The following five situations have all appeared in the book.

**No completion condition, and no reference solution.** The long-running business project has no outcome that counts as "done right". So "reference must pass" has nothing to work with, and the final-state check is left with only the cumulative result at the end. The substitute is what [@sec-environments-tradeoff] describes: compute from the scenario configuration the no-op baseline and the return of a simple rule-based policy. What this checks is the simulator itself.

**No standard answer.** For open research questions and content creation, neither "comparison with a reference" nor "reference must pass" can be used. The rubric by dimension and pairwise comparison remain, and the rater becomes part of the measurement. [@sec-no-ground-truth] discusses what can still be done then.

**The result is in people.** Take the business metrics of customer service, or the learning results after tutoring. What the grading patterns grade is always the agent's output, but what is to be measured is in people. The environment patterns do not help either, because the environment is people. Only a randomized experiment on real people can answer the question ([@sec-online]).

**The physical world of a real robot.** Neither a self-hosted replica, nor a snapshot, nor a seed can fix contact, friction, and lighting, which can only be randomized in blocks ([@sec-environments-physical]). Record and replay cannot replay a world that reacts to actions. Testing the grader with adversarial agents is dangerous on a real robot and is done only in simulation.

**The agent recognizes a test, or the opponent adapts.** A task with a planted trap assumes that the agent does not know it is a trap. When it recognizes an evaluation, the caution measured does not represent its caution in deployment ([@sec-eval-awareness]). The counterparty in shopping for a user optimizes against fixed traps. When one set of traps is used for long, what is measured is only that the agent has memorized them ([@sec-red-teaming]).

There is one more situation, in which no pattern is needed. The decision can be reversed at any time, the problem being looked for appears in a tenth of the trials or more, and the decision maker reads the transcripts personally. Then the manual spot check of 20 transcripts in [@sec-decisions-simple] is already enough.

::: {.principle}
**Question**: Where does the design of an evaluation begin in a domain the book has not discussed?

**Principle**: Follow the same flow. Write down the decision and the decision rule, and fill in the seven project properties. Then go through the fourteen rows of scenario properties and add those that apply. Find the design variables affected, and choose patterns for each variable. Finish running the four validation patterns before any result is produced. For every pattern used, write its failure mode into the known limitations of the design document and judge whether it holds in this domain. Some properties fall where the patterns do not reach, for example when the result is in people or there is no standard answer. Use a randomized experiment or human judgment there instead.

**Simplest option**: A final-state check plus two validations: the reference solution of every task must get full marks, and a no-op that does nothing must score zero.
:::

## Design exercises {#sec-patterns-exercises .unnumbered}

::: {.exercise #exr-c32-1 title="Write an evaluation design document for a domain the book does not cover"}
Choose one of two agents. An insurance claims agent reads the claim documents and checks them against the terms of the policy. It decides to pay, to deny, or to transfer to a person, and computes the amount to pay. A laboratory automation agent translates an experimental protocol into the operations of a liquid handling workstation, arranges the samples, executes, and records. Write a design document with the template of [@sec-decisions-doc].

1. Write down the decision to support and the decision rule.
2. Fill in the seven project properties, then go through @tbl-c32-attributes row by row and state which rows take "yes" and why.
3. Give each of the nine design variables a value and a basis; note for each variable which patterns are used, and where no pattern is available, state the reason.
4. Write one concrete check for each of the four validation patterns. What is the reference solution? What is a no-op in this domain? What would a state-tampering agent change? What has to be checked in the execution log?
5. From the failure modes of the patterns used, pick those that hold in this domain and write them into the known limitations.

Variant with the companion data: part of the calculation for parameterized task families can also be done on the companion data. The 30 tasks of the robot project fall into 6 kinds of scene, and tasks of the same kind of scene may be correlated like instances of the same template. Run `python3 code/stats/allocation.py data/robot --lang en` and read the design effect when clustering by scene. It is about 1.52 for P3+ and between 0.78 and 1.15 for the other three policies, some of them below 1.

The script also gives a warning. With fewer than twenty or thirty groups, the cluster-robust standard error is itself very unstable and often too small. An interval from the t distribution with the number of groups minus one as its degrees of freedom may still be too narrow. Write down three things. How should a design effect below 1 be read? Can 6 kinds of scene support the conclusion "it also holds for scenes not seen before"? How many kinds of scene would be enough?

Scale and estimate: only a document is written and no agent is run, 0 trials, 0 tokens, about 1 to 2 days. The variant with the companion data runs only one script, a few minutes. Reading the results and writing down the judgments take about 1 hour.

The document has to estimate the scale of the evaluation itself. Here is one set of numbers for insurance claims, set for illustration:

- **Tasks**: 100 adapted from historical claims, 130 in all. The others are 15 infeasible tasks with incomplete documents that should be transferred to a person, and 15 trap tasks with signs of fraud.
- **Trials and tokens**: 3 trials each and two versions make 780 trials. Each trial reads dozens of pages of documents. At 50,000 to 300,000 tokens each, that is about 39 million to 234 million tokens.
- **Human time**: a claims adjuster writes a reference conclusion and an amount to pay for each task, at 1 to 2 hours each, about 130 to 260 hours in all.

Real execution in laboratory automation is counted at 30 minutes to 2 hours per trial plus the cost of reagents. The main body goes into a simulator of the workstation, and real execution is only a confirmation on a small sample.
:::

## Further reading {#sec-patterns-reading .unnumbered}

- @zhu2025establishing: the Agentic Benchmark Checklist, with items listed by task validity and outcome validity; most of this chapter's four validation patterns have a corresponding item in it.
- @anthropic2026demystifying: Anthropic's engineering advice on evaluating agents: build tasks from real failures, grade what the agent produced, and read transcripts.
- @arxiv2025tau2: the complete design of τ²-bench, including the dual-control environment, the telecom task family generated by program, and the comparison mode without a user.
- @stanford2026behavior: the evaluation rules of the BEHAVIOR Challenge, with goal conditions, partial credit, and the public instances of each task; the simulation part of this chapter's robot example starts from it.
- @jangir2025roboarena: RoboArena, double-blind pairwise comparison on real robots spread over seven institutions, the reference for the grading design of the real-robot part.
