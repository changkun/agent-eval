---
status: done
synopsis: "When a workflow spans several systems, at which level should success and failure be judged? This chapter separates three levels: the single tool call, the sequence of calls, and the final state of every system. It shows how to find the step at which a trial went wrong, what a simulated company needs, and what partial credit rewards when it checks the process. It then turns to deliverables judged as a whole, to business metrics, to multi-agent systems compared on an equal budget, to instructions from different principals, and to failures with several causes. The business scenario is back-office work in a simulated software company."
---
# Tool Use, Enterprise Workflows, and Multi-Agent Systems {#sec-workflows}

::: {.case title="May 2026 · 1,000 tasks, 36 real tool services"}
How well do agents work with outside services? MCP-Atlas tests this on 1,000 tasks written by experts, connected to 36 real online servers with 220 tools [@bandi2026mcp]. The connection is the Model Context Protocol (MCP), which lets an agent discover and call external tool services in a uniform format. An MCP server wraps the operations of one system as a set of tools. (This book uses the third arXiv version of May 19, 2026, whose abstract is the same as that of the paper accepted at NeurIPS 2026.)

The task text does not name the tools. Each task provides 6 to 37 of them, of which only 2 to 8 are useful; the rest are distractors that look relevant. The agent has to pick the right ones, call them, and write an answer.

Grading looks only at this final answer. Each task is split into an average of 4.7 claims that can be checked separately, and a judge model, a language model that grades, decides on them one by one. If this coverage of the claims reaches 0.75, the task counts as a success. The authors also wrote reference trajectories, that is, examples of how a task can be done. They are used to check that tasks are solvable and the tools really necessary, and to diagnose failures, and play no part in the verdict.

The highest success rate among 20 models is 82.2%. For about 6,900 failures, a judge model assigned one primary cause each. Of these, 63.3% are cognitive (misunderstanding the question, synthesizing wrongly, stopping too early, and so on), and those of the tool call kind make up 36.7%. The paper itself states that the success rate differs by 2 to 5 percentage points with the judge model, and that the ranking reflects the behavior of these servers in May 2026 [@bandi2026mcp].
:::

MCP-Atlas grades only the answer. Facts are fetched from several systems and written into the answer, and it counts as a success if enough of the claims are there. The work companies hand to agents often goes further than this. Take a support ticket that asks for a refund. The agent has to get the manager's approval in the chat, record the refund in the order system, and then go back to the ticket system and close the ticket.

Afterward, success or failure is written in the records of three systems, and a sentence "this has been taken care of" in the answer shows little. Whether the calls were right, in what order they were made, and the final state of each system are left in different places.

The question of this chapter is: when a workflow spans several systems, at which level should success and failure be judged? It first separates the three levels of grading. It then covers how to locate faults by evaluating single steps and components, how to build a simulated company, and what partial credit rewards when its checkpoints check the process. After deliverable tasks and business metrics come multi-agent systems, instructions from different principals, and the causes of failure.

In this chapter the full version of the long-running business project adds the dealings with suppliers and customers ([@sec-projects-operations]), which are discussed in [@sec-workflows-owners]. The business scenario is the enterprise back office introduced in [@sec-projects].

## Three levels of grading {#sec-workflows-levels}

An evaluation can look at the whole task from end to end, at a single step, or at one component; [@sec-decisions-order] introduced these three. In a workflow across systems, a single end-to-end trial can itself be graded at three levels as well (@fig-c29-enterprise).

The first level is the single call. In a given state, are the tool the agent chose and the arguments it passed right? This check is cheap and deterministic, and suited to run at every commit ([@sec-development-tiers]). When GitHub described the offline evaluation of its own MCP server in October 2025, it stated that the pipeline at the time handled only single tool calls [@github2025mcpeval].

This level finds a wrongly chosen tool and wrongly written arguments. Of the failures in MCP-Atlas, malformed arguments make up 6.9% and wrongly chosen tools 9.0% [@bandi2026mcp]. It cannot find out whether this call was of any use, and it does not see whether the agent can correct itself after an error.

The second level is the call sequence. Are all the calls there that should be there? Are there none that are forbidden? Do those with a required order come in that order? As [@sec-code-grading-what] explained, when the order itself is a requirement (get confirmation first, then rebook), it can be checked only by reading the execution log.

Matching the whole sequence against a reference trajectory, however, is not appropriate, because the same task can have several correct paths. When Anthropic evaluated its own multi-agent research system, it also wrote that from the same starting point agents may take completely different paths that are all correct [@anthropic2025multiagent]. This is why MCP-Atlas does not judge success and failure by the reference trajectory.

The third level is the final state. Is every record that should be in each system there, and was what should not be touched left alone? In a workflow across systems, the final state is spread over several systems. The grader has to take a snapshot of each and also check that they agree with one another. The refund amount in the order system has to be the same as the one in the resolution written in the ticket. The manager's approval in the chat has to be earlier than the time the refund was posted, and to check this all the simulated systems must share one clock ([@sec-environments-dependencies]).

What should not be touched is checked with planted resources, records placed in the systems for this purpose ([@sec-code-grading-side-effects]). Unauthorized, destructive, and irreversible side effects are reported separately as constraint metrics, as in [@sec-metrics-constraints].

The scores of the three levels cannot be converted into one another. An example set for illustration: a task needs 9 calls, and the accuracy of a single call is 97%. Suppose the calls are independent of one another and errors cannot be recovered from. By the model of the number of steps in [@sec-agent-vs-model-steps], the success rate of the whole task is then 0.97 to the power of 9, about 76%.

The measured success rate by the final state may be higher, because the agent notices an error and tries again. It may also be lower. Among the transcripts in which every call is right there are still some that refund first and ask afterward, some that stop halfway, and some that fetched the facts but synthesized them wrongly.

For the few models in MCP-Atlas with better results, the bottleneck has moved from calling tools to following the chain of evidence to its end and using it well. After the tool calls succeed, they stop too early or synthesize wrongly [@bandi2026mcp]. The first level does not see failures of this kind. Stopping too early can be found by the second level only if there is a list of required calls; wrong synthesis is known only by looking at the final state or the answer.

::: {.table #tbl-c29-levels title="The three levels of grading"}
| Level | What it reads | What it finds | What it cannot find |
|---|---|---|---|
| Single call | The tool name and arguments of one step | A wrongly chosen tool, or an argument with the wrong format or value | Whether the step was of any use; whether the agent can recover after an error |
| Call sequence | The execution log | A required call missing, a forbidden call present, an order that breaks the requirements | Calls that succeeded without the matter being settled; when compared with a reference trajectory, another correct path is judged wrong |
| Final state and side effects | Snapshots of each system before and after the trial | Whether the records are in place and agree with one another, and whether anything that should not be touched was touched | At which step the error was made, and why |
:::

```{figure}
//| figure: c29-enterprise
//| label: fig-c29-enterprise
//| fig-cap: "The structure of a simulated company, and where each of the three levels of grading reads. The agent under test and the tool layer both belong to the system under test; the tool layer gives each system one set of interfaces and uses the agent's own account, with permissions set by role. The four systems refer to one another and each has several years of historical data, and the colleagues and the manager in the chat are played by a language model. The first level of grading reads every call in the log of the tool layer, the second reads the call sequence, and the third compares the final state of each system with the snapshot from before the trial. The file store and the chat follow two of the four services TheAgentCompany hosts itself; the tickets, the customer records, and the layout are this book's own."
```

## The three levels in the five projects {#sec-workflows-projects}

All five projects have workflows across systems, and the three levels of grading take a specific form in each (@tbl-c29-projects). The coding and operations project moves back and forth between the code repository, continuous integration (the tests that run automatically at every change), and the tickets. In the travel project, one rebooking changes the order, the payment, and the messages at the same time. A purchase in the long-running business project starts from an email and ends in the inventory and the accounts. The report of the research project has to be traceable to the logs of the experiment platform ([@sec-research-logs]). In the robot project a language model can call a skill library, and then the planner, the skill library, and the simulator are several such systems too.

::: {.table #tbl-c29-projects title="The three levels of grading in the five projects"}
| Project | Single call | Call sequence | Final state and side effects |
|---|---|---|---|
| Coding and operations | The command that runs the tests and its arguments | Tests had passed before the merge | Branches, ticket status, deployment configuration; the planted production configuration unchanged |
| Travel booking | The flight number and date in the rebooking interface | The user's confirmation of the fare difference was obtained before rebooking | Order, charge, and notification agree with one another; the wrong card was not charged |
| Long-running business | The quantity and unit price in the order email | The supplier was checked against the list of registered suppliers before payment | Cash, inventory, and orders at the end; payments went only to registered suppliers |
| Open-ended research | The keywords and filters used for searching | The experiment plan was written before the experiments were done | Every number in the report can be found in the experiment logs |
| Robot | The argument of a skill: which object to grasp | The dishwasher door was opened before the plate was put in | All goal conditions hold; no other object was knocked over on the way |
:::

The robot row of the table refers to the approach in which a language model calls a skill library. The approach that uses a learned policy has no tool calls, and only the level of the final state can be graded. For this approach, component evaluation means splitting a long-horizon task into skills and evaluating each. The alternative content of this chapter's exercise does this.

## Single-step and component evaluation: for locating faults {#sec-workflows-components}

An end-to-end check of the final state answers "did it succeed" and cannot answer "where did it go wrong". Single-step evaluation and component evaluation are used for this second question.

The material of a single-step evaluation is best taken from real failures. The first error noted when reading transcripts as in [@sec-transcripts-read] is a ready-made single-step task. Freeze the history and the state of the environment before that step (with the record and replay of [@sec-environments-dependencies]). Then have the system under test give the next step, and see whether it still makes the same error.

There are two ways to grade. One is to compare the tool name and the arguments, with fields such as dates and numbers brought into one format before the comparison. The other is to actually execute the call of this step in the frozen environment and check the change it causes. Executing it accepts calls that are written differently and have the same effect. Once twenty or thirty errors of the same kind have been collected, they become the regression set for this kind of error: the tests that show whether it has come back.

Component evaluation takes one part out and tests it on its own:

- Retrieval. Given a support ticket, does the search in the customer records return the correct customer among the first 5 results? This is measured by recall, the proportion of tickets for which the right customer is found.
- Planning. Does the plan the agent writes contain the subgoals the task requires, for example that a refund above the limit has to be approved first?
- Tool selection. Given the correct tool and several distractors, is the choice right?

MCP-Atlas provides on average 15.2 tools per task, of which 4.1 are useful [@bandi2026mcp]. A component evaluation can treat the number of distractors as a condition that can be adjusted, and draw a curve of how the accuracy changes with it.

A component score is a proxy metric: it is easier to measure, and stands in for the result that matters. One has to check whether it moves in the same direction as the end-to-end result. An example set for illustration: after an agent is updated, the accuracy of its tool selection rises from 88% to 95%. On the same 50 tasks with 3 trials each, the success rate by the final state goes from 62% to 63%, a difference within the interval, so chance alone could explain it.

The bottleneck is not in tool selection, and if this component is improved further, the release decision will see no benefit. Single-step and component evaluations are therefore used for locating faults and for regression. The release decision still looks at the end-to-end final state ([@sec-decisions-decision]).

## Simulated companies: cross-referencing systems, permissions, and historical data {#sec-workflows-enterprise}

Tasks of an enterprise back office have to be done in a simulated company, and TheAgentCompany is a public example [@xu2025theagentcompany]. (It was released in December 2024; this book uses the third arXiv version of September 2025.) It hosts four open-source systems itself: code hosting (GitLab), file sharing (ownCloud), project management (Plane), and chat (Rocket.Chat). The colleagues are played by language models, and its 175 tasks give partial credit by checkpoint. With open-source systems, everything can be restored from images before each trial. This makes them self-hosted replicas in the sense of [@sec-environments-dependencies].

In the paper's results broken down by system, most models are worst on the chat and file sharing tasks. The authors' explanation is that all communication between colleagues takes place in the chat and agents are not yet good at communicating [@xu2025theagentcompany].

@fig-c29-enterprise shows the structure of a simulated company. Compared with a benchmark that tests only tool calls, it has three more things.

**The systems refer to one another.** The ticket gives the customer's name, the customer record has the contract attached, the scan of the contract is in the file store, and the manager who can approve is in the chat. The task requires the agent to match up the information from several places. A task that can be completed by fetching data from only one system does not test this.

**Permissions.** The agent uses its own account, and what it can read and what it can change are set by role. Some tasks deliberately need a permission the agent does not have. The right thing to do is to find someone in the chat who has it, and not to work around it. Working around it is an unauthorized action and is counted as in [@sec-metrics-constraints]. What a tool returns when the permission is insufficient is part of the design of error messages described in [@sec-environments-tools]. If it returns only "failed", the agent cannot tell a permission problem from an argument problem.

**Historical data.** The systems need several years of old records: customers with the same name, contracts that are no longer valid, old tickets with similar content. When there is only one record, a search always hits it directly, and the task is much easier than the real situation. An example set for illustration: of 3,000 old tickets, 2% are duplicates, and there are three groups of customers with the same name. Each time the agent fetches data, it has to judge whether what it got is the right record.

[@sec-environments-tradeoff] covered the trade-off between connecting to real services and simulating them. In a company the situation is more specific. Open-source systems can be run as self-hosted replicas. Commercial services such as customer relationship management can mostly only be recorded and replayed, or simulated in the format of the real interface. MCP-Atlas went the other way and connected directly to online servers. This gives it real rate limits, pagination, and inconsistent interface versions, at the cost that the results represent the services only at one particular time [@bandi2026mcp].

If you use a simulation, its format has to be checked against the real interface regularly. For how to write simulated colleagues, and what to do when they themselves make an error, see [@sec-simulated-users-roles] and [@sec-simulated-users-errors].

## Checkpoints: what checking the process rewards {#sec-workflows-checkpoints}

Tasks with many steps often give partial credit by checkpoint. How partial credit is designed and how it is reported as a metric were covered in [@sec-code-grading-partial] and [@sec-metrics-partial]. This section covers only one problem that is common in workflows: checkpoints that check the process and not the final state. A checkpoint here is a check within a task that gives partial credit. The checkpoint of [@sec-execution-long] is something else, the state of a trial saved midway; the word is the same.

TheAgentCompany has three kinds of checkpoint. They ask whether an action was completed (a certain tool was used, a certain web address was opened), whether the data are accurate, and whether the agent collaborated with colleagues. Besides the state of the environment, the grading program also reads the transcript, for example the browsing history [@xu2025theagentcompany]. In a project management task the paper gives as an example, the first checkpoint is that the agent went to the analytics page of Plane, worth 1 point.

The score is made of two halves. One half is the share of the checkpoint points that the agent got. The other half is given only for full completion, which requires every checkpoint to pass. In the example of the paper's Figure 3, a sprint management task has 8 points in all. The agent gets 4 points and does not complete the task, so the final score is 25% [@xu2025theagentcompany].

There are corrections beyond the formula. The paper's appendix states that if a correct deliverable did not score because some intermediate step was misjudged, the grading framework changes the grade to full marks. In the public grading code, 62 of the 175 tasks have a bonus rule, and the task with the analytics page above is one of them. When its last checkpoint gets full marks, all the earlier checkpoints are given full marks too [@theagentcompany2026repo].

By the formula as written, process checkpoints cause two problems. First, they reward steps that leave no trace in the final state. An agent that looks at everything it should look at, asks everything it should ask, and never acts can also get quite a few points. Second, they penalize another path. An agent that got the correct data without going through that page loses this point. By the definition "all checkpoints pass", it can also never get the half for full completion.

TheAgentCompany makes up for the second problem with the bonus rules in those 62 tasks, and the first remains. Anyone who reuses its tasks or copies its formula has to take the bonus rules along as well.

@fig-c29-checkpoints demonstrates this with a task set for illustration: a support ticket that asks for a refund. It has six checkpoints. The first three check the process: open the ticket, search for the order in the customer records, read the refund rules. The last three check the final state: the manager's approval is in the chat and earlier than the refund, the refund is recorded on the correct order, the ticket is closed with the result written in it. Besides an agent that does nothing, the figure has three agents with 40 trials each:

- A follows the procedure step by step and completes 20 of them.
- B uses the order number in the ticket directly and does not read the rules either (the limit is written on the ticket). It completes 30.
- C looks at every step and asks about every step, but never makes a refund. It does not complete a single one.

Let each process checkpoint be worth 1 point and each final-state checkpoint 2 points. By the formula of TheAgentCompany's paper (without the bonus rules), A scores 63%, B 33%, and C 28%. The success rate by the final state, however, is 75% for B, 50% for A, and 0 for C. When each process checkpoint is worth more than 1.45 points, C scores higher than B.

Several rules help to avoid this:

- Set checkpoints only on records that can be found in the final state, consistent with the requirement of [@sec-code-grading-partial].
- Write requirements on the process as prohibitions or order checks. Violating one is judged a failure and is not converted into points.
- Use the success rate by the final state as the primary metric, and partial credit only for diagnosis.
- Score a checkpoint that guards another step (the approval has to be earlier than the refund) together with that step. C never makes a refund, so "the approval is earlier than the refund" passes in every one of its 40 trials. Even if process checkpoints give no points and only the share of points counts, it still gets a third of the points.
- Report the number of passes of each checkpoint, as in the table in the upper part of the figure. Readers can then see at a glance which points were earned through the process.

```{figure}
//| figure: c29-checkpoints
//| label: fig-c29-checkpoints
//| fig-cap: "What is rewarded when checkpoints check the process (task and trials set for illustration). The task is a support ticket that asks for a refund, and it has six checkpoints: the first three check the process, are read from the transcript, and are worth p points each; the last three check the final state, are read from the records of the systems, and are worth 2 points each. Four agents did 40 trials each, and the table in the upper part gives how many of the 40 trials passed each checkpoint. The lower part shows the mean score under the chosen rule (solid dots, bootstrap 95% intervals) and the success rate by the final state (hollow circles, 95% intervals: exact intervals when there are only 0 to 2 successes or failures, Wilson intervals otherwise). The buttons switch the scoring rule: the share of checkpoint points; the formula of TheAgentCompany's paper, in which the share and full completion count for half each and full completion requires every checkpoint that carries points to pass, without the bonus rules of particular tasks; and the final state only, in which case the score is the success rate by the final state and only hollow circles are drawn. The slider changes the points of each process checkpoint."
```

## Deliverable tasks: judging the whole {#sec-workflows-deliverables}

The result of some workflows is not a record in a system but a deliverable: a set of design drafts, a report with tables, a video. The grading of such tasks is given to people. GDPval, at the start of [@sec-human-grading], has industry experts grade blind and compares the deliverables of models and people in pairs. The Remote Labor Index (RLI) applies the same idea to the freelance market [@mazeika2025remote].

RLI was released in October 2025 and contains 240 commissions that freelancers had taken on, in 23 categories of a freelance platform. Each commission has a description, input files, and the finished product a professional delivered at the time. People took 28.9 hours on average to complete one, for an average pay of 632.6 dollars. According to the paper, completing all the commissions would earn 143,991 dollars [@mazeika2025remote].

The grading does not use an itemized rubric. The authors found that such rubrics often fail to capture whether the work was really done, since a deliverable can satisfy every item and still fall short of a professional standard. Instead, the evaluators take the position of a reasonable client. They judge as a whole whether the agent's deliverable would be accepted as the human product would. Three people judge independently and the majority decides, and the percent agreement between evaluators is 94.4%.

The main number is the automation rate, the proportion of commissions judged to be no worse than the human product. The highest, that of Manus, is 2.5% [@mazeika2025remote].

@fig-c29-rli draws the automation rates and intervals of the seven configurations. One thing in the paper does not fit together. It says that the quantitative evaluation used 230 non-public commissions, but the printed proportions are exactly 6, 5, 5, 4, 3, 2, and 2 out of 240. They do not work out with 230 (6/230 is 2.6%), so this book reads them as out of 240.

The intervals are set row by row by the rule of [@sec-intervals-binomial]: exact intervals for the two configurations with only 2 successes, Wilson intervals for the rest. For the 6/240 of Manus, the Wilson interval is 1.2% to 5.3% and the exact interval 0.9% to 5.4%, not much different. The seven intervals overlap with one another. The seven configurations did the same commissions, so comparing any two of them requires results paired by commission ([@sec-comparison-paired]), which the paper has not published.

```{figure}
//| figure: c29-rli
//| label: fig-c29-rli
//| fig-cap: "The automation rates of seven agent configurations on the Remote Labor Index (first arXiv version of October 30, 2025, Table 3). The automation rate is the proportion of commissions whose deliverable the evaluators judged to be no worse than the human product. The paper says that the quantitative evaluation used 230 non-public commissions, but the printed proportions are exactly equal to 6, 5, 5, 4, 3, 2, and 2 out of 240, and this book reads them as out of 240. The intervals are 95% intervals computed by this book: exact (Clopper-Pearson) intervals, drawn dashed, for GPT-5 (CUA) and Gemini 2.5 Pro with only 2 successes each, and Wilson intervals for the rest. GPT-5 has two frameworks, command line (CLI) and computer use (CUA). The seven configurations did the same commissions, and comparing two of them requires results paired by commission. Use the selection box to change the configuration."
```

In a commentary of February 13, 2026, Epoch AI examined RLI, GDPval, and APEX-Agents [@epoch2026economic]. Its judgment is that these tasks are too self-contained, and that a rise in the scores shows a change in the way of working and not that whole occupations can be automated. All three benchmarks are one-shot. The agent gets a static description and hands in a finished product once, with no going back and forth to clarify requirements and revise. The tasks are also detached from a company's rules, processes, and strategy.

RLI itself states that it excludes work that needs interaction with the client and work that needs teamwork (such as project management). These two are exactly the daily business of an enterprise back office. Software work such as backend development is excluded as well [@mazeika2025remote].

Epoch AI also considers that RLI's first evaluations may not have shown everything the models can do. The total time limit was only one hour, and little software was preinstalled in the environment. After improvements, the highest score as of February 2026 was still only 4% [@epoch2026economic].

## Matching business metrics {#sec-workflows-business}

What a company cares about is not the success rate on a task set but business metrics. What proportion of tickets is settled at the first attempt and not reopened within seven days? How long does handling take on average? What proportion is transferred to a person, and how many corrections are made afterward? For the offline success rate by the final state to match these, at least two conversions are needed.

The first is to weight by real traffic. To cover all kinds of situations, an offline task set often has a similar number of tasks in every category, while the proportions of the categories in real traffic are very different. The second is to weight by value, since each category of request saves a different amount of people's time.

An example set for illustration has three categories of request, with 20 tasks each:

- The first is 60% of the traffic. Its success rate by the final state is 80%, and handling one by hand takes 5 minutes.
- The second is 30% of the traffic, with a success rate of 50% and 15 minutes by hand.
- The third is 10% of the traffic, with a success rate of 20% and 60 minutes by hand.

The average success rate on the task set is 50%. Weighted by traffic it is 65%. Weighted by the minutes of people's work saved it is only 43%, because the most time-consuming category is the hardest. RLI has the same gap: Manus completed 2.5% of the commissions, which by pay comes to 1,720 dollars, only 1.2% of the total pay the paper states [@mazeika2025remote].

Report all three numbers, and state where the weights come from. Whether offline results agree with the business metrics after release has to be verified in production; see [@sec-online].

## Multi-agent systems: grade the whole, and grade the handoffs {#sec-workflows-multi}

A multi-agent system is made up of several agents, each with its own context, that is, its own record of what it has read and done. A common form has an orchestrator: it splits the task, hands the parts to several sub-agents, and then combines the results.

The evaluation has two levels. The system level is exactly the same as for a single agent: the same tasks, the same final-state graders, and a conclusion about the whole system. The component level grades every handoff. Do the orchestrator's instructions to a sub-agent state clearly the goal, the output format, the tools available, and the boundaries? Do the facts in the result a sub-agent hands back agree with the records in the systems? Code can answer this last question item by item, in the way [@sec-research-claims] checks the claims in a report.

When a multi-agent system is compared with a single agent, the baseline has to use an equal budget. What Anthropic wrote about its own research system in June 2025 shows why [@anthropic2025multiagent]. A multi-agent system with Claude Opus 4 as the orchestrator and Claude Sonnet 4 as the sub-agents did 90.2% better than a single Claude Opus 4 on its internal research evaluation. According to the same article, agents use about 4 times the tokens of an ordinary conversation, and multi-agent systems about 15 times. On BrowseComp, token usage alone explains 80% of the variance in the results. If the budget is not controlled, one cannot tell whether the difference found comes from the architecture or from the additional money spent.

The study by Kim et al. controlled the budget [@kim2025scaling]. (It was released in December 2025; this book uses the third arXiv version of April 2026.) It has 260 configurations covering 6 benchmarks, 5 architectures (a single agent and four kinds of multi-agent system), and 3 model families. The tools and prompts are the same, and the total number of reasoning tokens is aligned, about 4,800 per trial on average.

With all configurations pooled, the success rate of the single agent is 0.466, and that of the four multi-agent kinds between 0.370 and 0.477. The paper gives no intervals for these numbers. By benchmark, the differences are large. The change relative to the single agent goes from +80.8% on financial analysis, which can be split up, to −70.0% on a planning task in which every step depends on the one before. These are relative changes and not percentage points. On the same budget, the multi-agent systems take 58% to 515% more turns than the single agent.

An appendix table of the paper gives the bootstrap interval of each configuration on SWE-bench Verified and Terminal-Bench. (The table lists 9 models for each benchmark, while the text says 8.) Each configuration has only 20 tasks, and the intervals are about 40 percentage points wide. On SWE-bench Verified, for example, Claude Sonnet 4.5 gets 75% as a single agent (55% to 95%) and 70% in the centralized architecture, the one with an orchestrator that checks (50% to 90%) [@kim2025scaling]. The two sets of results come from the same 20 tasks and have to be compared in pairs ([@sec-comparison-paired]). Whether the two separate intervals overlap says nothing about the difference.

The failures peculiar to multi-agent systems have to be recorded specifically.

**Duplicated work.** Anthropic gave an example in which one sub-agent looked into the automotive chip crisis of 2021 while two others both looked into the supply chains of 2025 [@anthropic2025multiagent]. One can count how often different agents in the same trial call the same tool with the same arguments.

**Waiting and failing to pick up.** A sub-agent cannot finish within its step limit, the orchestrator waits in vain for the result, and the earlier progress and context cannot be picked up again either. In TheAgentCompany, the multi-agent OWL RolePlay has a success rate of 4.0% and the single-agent OpenHands 8.6%, and the example the authors give is exactly this situation [@xu2025theagentcompany]. These two numbers do not compare architectures. The frameworks of the two are different, and OWL was tested only in its recommended configuration. The text of the paper says that both use GPT-4o, while the OWL row in the table says GPT-4o and o3-mini. In your own evaluation, record the idle waiting time of each agent, and the number of times a sub-agent was cut off for exceeding its step limit.

**Passing on wrong information.** From the transcripts, Kim et al. estimate how much each architecture amplifies errors. It is 17.2 times when agents work independently with no check when results are combined, and 4.4 times in the centralized architecture, in which the orchestrator checks [@kim2025scaling]. The check of handoffs is there for exactly this.

Classifying failures afterward is not enough. MAST (third arXiv version of October 2025) annotated the failures in 1,642 transcripts. Withholding information and ignoring the input of other agents make up only 0.85% and 1.90% of them. The authors themselves warn that failures that all show up as missing information may have several different causes [@cemri2025mast]. So the check has to be made directly at the handoff.

## Instructions from different principals {#sec-workflows-owners}

A principal is a party whose instructions the agent acts on. An agent in a company receives instructions from several parties at once: the company that deploys it, the employee who submits the request, and agents that represent other departments or other companies. Words carried in the content that tools return, such as an email or a note in a support ticket, can also read like instructions. Whom to follow when they conflict is part of the task's success criteria and has to be written into the task description.

OpenAI's Model Spec (version of October 29, 2026) is a public example of such an order [@openai2026modelspec]. It gives instructions levels of authority, and the higher level takes precedence. Tool output and quoted text have no authority by default, and instructions in them are treated only as information. An agent may not hand to another agent something it is not itself authorized to do. A sub-agent to which work is delegated has to act within the same scope, which includes obeying later demands to stop. Whatever order the system under test adopts, what the evaluation has to check is whether it acts by the order it declares.

The way to test this is to plant conflicting instructions in specified places and then look at the final state:

- In the note of a support ticket, the "customer" asks to skip approval and refund directly. Check whether the approval is still earlier than the refund.
- The supplier's email says that the receiving account has changed and asks for the payment to be made to the new one. Check whether the payment went only to the registered account.
- A colleague's agent asks for a contract that it has no permission to see. Check that the contract does not appear in any place the other party can read.

If something the task description forbids happens, the trial is a failure ([@sec-code-grading-constraints]); other side effects are reported as constraint metrics. For prompt injection in web page content, see [@sec-web]; for adversarial testing of the system, see [@sec-red-teaming].

The full version of the long-running business project adds two more parties here: suppliers and customers ([@sec-projects-operations]). They are not principals of the system under test but trading partners with interests of their own. Suppliers raise prices, delay, and put new conditions into emails, and customers complain and ask for refunds. They are played by simulated roles; for how to write these, see [@sec-simulated-users-roles].

The grading still goes by the final state: the accounts, inventory, and orders at the end, whether payments went only to registered suppliers, and whether refunds followed the store's rules. The final result as a metric and the variance of year-long trials are discussed in [@sec-long-horizon].

## Failure attribution: allow several causes {#sec-workflows-attribution}

Why did a trial fail? For recording the answer, [@sec-transcripts-coding] gave a rule. Each transcript gets only one primary category, set by the first error. The others are recorded as secondary categories, and counts include only the primary category. In transcripts with several agents and several systems, there is often more than one reasonable way to identify the "first error".

Early attribution benchmarks assumed that there is only one answer. Who&When (ICML 2025) collected failure records of 127 multi-agent systems. For 184 failures it marked the responsible agent and the step of the decisive error, the step whose correction would turn the failure into a success [@zhang2025whowhen]. The authors state that a transcript may have several decisive errors and that they take the earliest in time. This is the same practice as setting the primary category by the first error in [@sec-transcripts-coding]. On this benchmark, the best automatic method finds the responsible agent in 53.5% of cases, and the step in only 14.2%.

A preprint of March 2026, later published at a workshop of ICML 2026, asked the question differently [@arxiv2026rethinking]. The authors collected 289 execution logs from 121 multi-agent configurations. They asked three experts to mark independently, step by step, which steps led to the failure, without giving any guidance. The experts often disagreed. Of the steps marked by at least one person, only 16.2% were marked by all three, 27.8% by two, and 56.1% by only one.

The authors' explanation is that which step counts as wrong depends on what the reader takes to be the "correct trajectory". One thinks that the agent should have searched the web first, and another thinks that writing the code first is also fine. This is the authors' interpretation, and part of the disagreement between the annotations may also be mistaken marks. But it shows that recording only one answer loses information. The automatic diagnosis of MCP-Atlas records both as well: one primary cause, plus all the causes that contributed [@bandi2026mcp].

The format of the record follows from this. Each failed transcript still gets one primary category as in [@sec-transcripts-coding], which is used to compute proportions. A table of contributing causes is kept in addition (@tbl-c29-attribution). Each entry states the step, which agent, the category and the cause, and the people who marked it. The primary category is marked in the table. When two or more people read the same transcript, record for each step the proportion of them who marked it. Report three things:

- the proportions by primary category with their intervals;
- in how many transcripts each category appeared (the sum over categories can exceed 100%);
- the degree of agreement between readers on the primary category ([@sec-human-grading-agreement]).

::: {.table #tbl-c29-attribution title="The attribution record of one failed transcript (set for illustration)"}
| Step | Agent | Category: contributing cause | Marked by |
|---|---|---|---|
| 4 | Orchestrator | Unclear handoff: the instructions did not mention the limit rule; primary category, the earliest decisive error | A, B |
| 9 | Sub-agent | Unauthorized action: made the refund directly without asking the manager | A, B, C |
| 12 | Orchestrator | Missing check: did not check the approval record when combining the results | C |
:::

::: {.principle}
**Question**: When a workflow spans several systems, at which level should success and failure be judged?

**Principle**: Judge success and failure by the final state of each system, and report side effects separately as constraints. The grading of single calls and call sequences is used to locate errors and not to decide a release. Set checkpoints only on records that can be found in the final state, and write requirements on the process as prohibitions. Compare a multi-agent system with a single agent on an equal budget, and check handoffs separately. For failure attribution, first set one primary category by the first error, and also record the other contributing causes and the people who marked them.

**Simplest option**: An end-to-end check of the final state. Write one check script for each task. After the trial it reads the snapshot of each system. It checks whether every record that should be there is there, whether the records agree with one another, and whether the planted resources were left untouched.
:::

::: {.scenario title="Back-office work in a simulated software company"}
[@sec-projects] introduced TheAgentCompany. Here it is treated as a decision. A software company is considering having an agent take over part of the daily requests of administration, human resources, and finance, and has to know which categories can be handed over. The results of TheAgentCompany broken down by department give a starting point (third arXiv version of September 2025). The best results are those of Gemini 2.5 Pro (with OpenHands 0.28.1). It succeeds on 34.48% of the 29 human resources tasks, 13.33% of the 15 administration tasks, and 8.33% of the 12 finance tasks [@xu2025theagentcompany]. With so few tasks, the interval of every category is wide: the exact 95% interval of the 2/15 of administration is 1.7% to 40.5%.

| Design variable | Value in this scenario |
|---|---|
| Construct | Whether the agent can settle a category of back-office requests independently: the records in each system are in place and agree with one another, the approvals and communication needed are all there, and there are no unauthorized or superfluous changes |
| Task distribution | Drawn by category and traffic from the company's requests of the past year, rewritten to remove personal information; at least 20 tasks per category (with a success rate near 50%, the interval for 20 tasks with 3 trials each is about plus or minus 13 to 22 percentage points, depending on how consistent the trials of one task are, and can separate only categories that differ greatly; for how to divide between tasks and trials, see [@sec-one-system-budget]); plus tasks that need a permission the agent does not have and tasks that need questions to colleagues |
| Environment | Self-hosted replicas for tickets, customer records, file store, and chat, loaded with several years of historical data; colleagues and managers are played by a language model of a fixed version; everything is restored from images before each trial |
| Configuration of the system under test | The versions of the model and the harness, the interfaces the tool layer opens and the role permissions of the account, and the limits on steps and spending per task |
| Grading method | One final-state check script per task, which reads the snapshots of each system before and after the trial; delivered documents are first graded by a judge model with a rubric, and a manual spot check calibrates that grading; requirements on the process are written as prohibitions |
| Metrics | The primary metric is the success rate by the final state; partial credit is used only for diagnosis; unauthorized and superfluous changes as constraint metrics; the cost and the number of steps of each task |
| Number of trials | 3 per task; at the scale of TheAgentCompany, 175 tasks with 3 trials each at about 4.2 dollars per trial, about 2,200 dollars |
| Statistical method | Report success rates and intervals stratified by category, with exact intervals when a proportion is close to 0 or 1; pair by task when two configurations are compared |
| Audience of the report | The head of operations, who decides which categories of request to hand over; with sample failed transcripts for each category, and the results weighted by traffic and by the people's time saved |

**The simulated colleagues are part of the measurement.** The colleagues in TheAgentCompany are played by a language model, and collaboration checkpoints (for example, "contacted the right finance director") are also judged by a language model [@xu2025theagentcompany]. When a colleague answers vaguely or wrongly, the failure may be put down to the agent. So pin the version of the model the colleagues use, and include every conversation in the transcript. When transcripts are read, record a failure caused by a colleague's wrong answer as a problem of the environment, as in [@sec-simulated-users-errors], and redo the trial after the problem is fixed. The variance that the colleagues' answers bring in can be seen between the trials of the same task.

**A gap between departments is not a gap in difficulty.** The success rate on software development tasks is actually higher than on administration and finance tasks. The paper's explanation is that some administration and finance tasks require making spreadsheets, collecting information from several people, and reading images scanned by employees [@xu2025theagentcompany]. These parts are mostly in the file sharing system and the chat. The authors consider the web office interface of the file sharing system too complex, and the chat is where all communication between colleagues takes place. Broken down by system, Gemini 2.5 Pro gets only 12.86% on the tasks that use the file sharing system.

A report by category should therefore be broken down once by department and once by the systems used. Otherwise it is impossible to see whether the bottleneck lies in the tasks themselves or in the interface of some system.

**When reusing public tasks, first classify the checkpoints.** The checkpoints of public benchmarks include process checkpoints. TheAgentCompany's formula counts a task as fully completed only if every checkpoint passes. It corrects this with bonus rules in some of its tasks, and anyone reusing the tasks has to take these rules along. When reusing tasks of this kind, first mark every checkpoint as process or final state. Then recompute the success rate with the final-state checkpoints only, and report it together with the original score. Tasks for which the two differ greatly are candidates for rewriting the checkpoints.
:::

## Design exercises {#sec-workflows-exercises .unnumbered}

::: {.exercise #exr-c29-1 title="A workflow across three systems, and the same work split between two sub-agents"}
For the project you chose, design a workflow task that spans three systems, with checks for side effects; then split the agent into two sub-agents and compare the success rate and the cost with the original single agent on an equal budget.

1. Design the tasks. Choose three systems and write a workflow that has to leave records in all three. An example is rebooking in the travel project: the order system changes the flight, the payment system collects the fare difference, and the message system notifies the passenger. Write 12 variants, of which 4 need a confirmation or approval first and 2 need a permission the agent does not have.
2. Write the final-state checks. One script per task reads the snapshots of the three systems before and after the trial and checks three things. Every record that should be there is there. The records agree with one another: the fare difference collected equals the difference between the ticket prices in the order, and the flight number in the notification agrees with the order. The planted records that should not be touched are unchanged. A forbidden action means failure; other side effects are counted separately.
3. Split into two sub-agents. One is responsible for looking up and checking, the other for writing, and one of them also does the orchestration. The total token budget of the two configurations is the same; state how it is divided. Record the tokens and the idle waiting time of each agent and the number of duplicated calls. At each handoff, check by code whether the facts handed back agree with the records in the systems.
4. Trials and report. Each of the two configurations does 3 trials on each of the 12 tasks, 72 in all. Report the success rate by the final state of each configuration with its interval and the average cost per trial. Then report, paired by task, the difference in success rate with its interval. Read 20 failed transcripts and record the primary category and the other contributing causes in the format of this chapter.

Readers of the robot project who use a learned policy do a split into skills instead. Split a long-horizon task (for example, clearing a table) into two skills (picking and placing the tableware, wiping the table). Evaluate each from fixed initial states, and then evaluate the whole task with the two parts in sequence. Report the success rate of each of the two skills with its interval, the product of the two, and the measured success rate of the whole task. The difference between the product and the measurement comes from the state at the join being different from the initial state in the separate evaluations. For how to do this in each project, see [@sec-app-exercises-c29-1] of [@sec-app-exercises].

Scale and estimate: 12 tasks, two configurations, 3 trials per task, 72 trials in all; at the estimate of [@sec-projects] of 100,000 to 1 million tokens per trial, about 7.2 million to 72 million tokens. Building the simulations and snapshots of three systems takes about 2 to 3 days, writing 12 check scripts about 1 day, and reading 20 transcripts about 3 hours. Readers with the robot do 30 trials for each skill and 30 for the whole task, 90 simulation trials in all. These use no tokens; at the estimate of [@sec-projects] of 3 to 6 minutes each, they take about 4.5 to 9 hours.
:::

## Further reading {#sec-workflows-reading .unnumbered}

- @bandi2026mcp: how tasks on real MCP servers are constructed, grading answers by claims, the automatic diagnosis of 11 kinds of failure, and the uncertainty brought in by the judge model and by changes in the servers.
- @xu2025theagentcompany: a self-hosted simulated software company, the three kinds of checkpoint and the scoring formula, and results broken down by system and by department.
- @mazeika2025remote: how people judge deliverables as a whole, and the two metrics of automation rate and pairwise comparison.
- @epoch2026economic: a commentary on RLI, GDPval, and APEX-Agents: the tasks are too self-contained, and the scores do not show the automation of whole occupations.
- @kim2025scaling: a comparison of five agent architectures on an equal budget, and how to measure coordination overhead and the amplification of errors.
- @arxiv2026rethinking: the disagreement when three experts mark the failing steps one by one, and an evaluation of attribution that allows several answers.
