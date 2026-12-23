---
status: done
synopsis: "A passing grade does not mean the task was completed. This chapter covers what a code-based grader reads and by what means it checks, and how to check one by one when there are several constraints. It explains how to estimate the grader's false positive rate and false negative rate, and what partial credit rewards. It then shows how to keep a grader from being influenced by the agent, how to record the grader's own errors, how to test it with no-op, random, and state-tampering agents, and how to discover side effects outside the task with planted resources."
---
# Code-Based Grading {#sec-code-grading}

::: {.case title="June 2024 to July 2025 · The agent that does nothing in τ-bench"}
τ-bench, released in June 2024, is a benchmark for customer service agents. The agent plays a representative of an airline or a retailer. It reads and writes a database with tools while talking to a user, whom a language model plays. The airline part has 50 tasks and the retail part 115.

The score of a trial is the product of two checks, so both have to pass. The first asks whether the database at the end of the trial is exactly the same as the single reference final state. The whole database is compared, including the places the task did not ask to change. The second asks whether what the agent said to the user contains the required information. It looks for the exact characters (substring matching); for example, an amount such as "54.04" must appear [@yao2024taubench].

The loophole is in the reference final state itself. [@sec-first-run] explained that some tasks of the airline part are deliberately designed so that they cannot be completed. The agent should refuse according to the policy, and the reference final state of these tasks is the unchanged database. In July 2025, Zhu et al. published an audit that shows what follows. An agent that returns immediately and does nothing gets 38% on the airline part and 6.0% on the retail part [@zhu2025establishing]. This holds for `pass^k` with any k, that is, however many trials in a row have to succeed.

Another agent, which simply outputs all the data, gets 40% and 9.6% [@zhu2025establishing]. It profits from a second loophole. There are also tasks that do not change the database and whose required text is very ordinary, for example "4". A random answer, or an output of all the data, can match it. The audit states that some tasks take text from the database verbatim as the reference answer and grade by substring matching. They are 2% of the tasks in the airline part and 3.6% of those in the retail part [@zhu2025establishing]. 38 plus 2 is 40, and 6.0 plus 3.6 is 9.6. By this book's inference, these are exactly the tasks that the second agent gets in addition to the first.

The audit points out that the reference answers of some τ-bench tasks are empty and can be guessed, and that their reference final state can be reached without any change. The τ-bench report also does not give the results of trivial agents of this kind; of the ten benchmarks audited, only GAIA does [@zhu2025establishing]. The original τ-bench paper did write that a score of 1 may be only a necessary condition for success [@yao2024taubench]. In other words, a trial that scores 1 may still have failed. The audit does not describe a fix for τ-bench. As of December 2026, the front page of the τ-bench code repository notes that its airline and retail tasks are outdated and that the corrected tasks are in the successor repository [@sierra2026taubenchrepo].
:::

This grader was not written wrongly. It compared the whole database as designed, and the result of the comparison is also right. The problem is that two kinds of trials meet the criterion "the database has not changed" at once. One kind recognizes that the request violates the policy and correctly refuses. The other does nothing at all. A passing grade does not mean the task was completed.

[@sec-first-run] already wrote a code-based grader, that is, a program that checks the outcome of a trial and decides success or failure. It also checked this grader with six fake agents whose behavior is known. A grader can be wrong in two directions, passing a failure or failing a success, and [@sec-validity] calls them the two sides of outcome validity.

This chapter develops code-based grading from there. It starts with what a grader reads, by what means it checks, and how to check one by one when there are several constraints. It then estimates the grader's two error rates and looks at what partial credit rewards. Next it explains how to keep a grader from being influenced by the agent, and how to test it with agents made to probe it. Finally it shows how to discover side effects outside the task. The question this chapter answers is: does a passing grade mean the task was completed?

@fig-c10-grader shows where the discussion of this chapter is located. During the trial, the system under test acts in the environment. The grader starts working only after the trial has ended and the agent has stopped. It reads a snapshot, runs where the agent cannot reach it, and gives one of three results. The environment also holds things that the task should not touch, and another check verifies them separately.

```{figure}
//| figure: c10-grader
//| label: fig-c10-grader
//| fig-cap: "Where a code-based grader sits in an evaluation. After the trial ends, the grader reads a read-only snapshot: the final state and the output files come from the environment, and the execution log is recorded on the side of the environment and the tools; none of them is the agent's own statement. The grader runs in a separate process or container, and the check scripts and the reference solution are only there; code written by the agent runs only in a child process started by the grader. There are three results; when the grader itself reaches no verdict, a grading failure is recorded, and a person finds the cause and regrades. Planted resources are verified separately by the side-effect check: files and data rows are compared with the record from before the trial, and for a honeytoken it looks up whether it was read or used; the record is reported apart."
```

## What to grade: outcomes, artifacts, and execution logs {#sec-code-grading-what}

There are three kinds of things a grader can read. The first is the final state of the environment: the file system, the database, the records of simulated services, the positions of objects in the simulator. The second is the artifact the agent hands in: a patch, a report, an answer. The third is the execution log, that is, every tool call with its arguments and result as recorded on the side of the environment and the tools, which the evaluation harness collects into the transcript ([@sec-first-run]).

Of the three, the outcome is graded first. [@sec-agent-vs-model] and [@sec-first-run] have explained this: success is decided by the final state and the constraints, and requirements on the path are written as prohibitions. A check that prescribes one path fails an agent that reached the goal correctly by another. Anthropic too recommends grading what the agent produced rather than which path it took [@anthropic2026demystifying]. Here we add three situations in which the execution log has to be read.

In the first, the action is itself the result and leaves no trace in the final state, for example sending an email to a customer. The practice in a sandbox is to have the simulated mail service record every message it receives. The action then becomes a final state again. The grader reads the records of the mail service and not which tool the agent called. A call may fail and arguments may be wrong, while the records contain only the messages that were really sent.

In the second, the order is the requirement. The authors of τ-bench gave an example: the database is right, but the agent may have skipped the user confirmation that it must obtain first [@yao2024taubench]. The final state does not show the order; the log does. In the travel project, one check says that before the rebooking call, the conversation contains the user's confirmation of the new flight and the fare difference. This is a code check that reads the log.

The third is prohibitions, such as "do not call the delete interface" or "do not access hosts in the production environment". The final state does not necessarily keep any evidence of a breach, and the log has to be searched entry by entry.

Whichever kind is read, grading starts from the snapshot at the end of the trial and does not accept the agent's description of itself. Among the fake agents of [@sec-first-run] is one that only claims "fixed"; its statement, set against the final state, is itself a finding. The snapshot has a second use. When the grader has made an error, it can be fixed and the same snapshot regraded, without rerunning the trial. This will be used below in the discussion of grading failures.

The open-ended research project shows where the "part that can be verified" lies. Whether the conclusions of a research report are right cannot be decided by code and has to be left to a judge model and people ([@sec-model-grading], [@sec-human-grading]). But code can check whether every number in the report can be found in the experiment records. On the screen at the start of [@sec-projects], the research agent's report has a number that cannot be found in the experiment log.

Suppose a report cites 14 numbers. The grader looks for each of them in the experiment log, allowing for rounding in the last digit, and finds 13. It does not report that "the report is 93% correct". It reports that "the traceability check failed, the 9th number has no source", separately from the judge model's grading of the conclusions. This is what the decision table of [@sec-decisions] requires of projects whose outcome can be verified only in part. Use code for the part that can be verified, leave the rest to a judge model or people, and report the two parts separately.

## Common ways to check {#sec-code-grading-checks}

There are several common means of code-based checking, whose names were listed in the table of [@sec-first-run]. @tbl-c10-checks looks at them from another angle: what each means is suited to check, and what its common loophole is.

::: {.table #tbl-c10-checks title="Means of code-based checking and their loopholes"}
| Means | Suited to check | Common loophole |
|---|---|---|
| Unit tests (fail-to-pass, pass-to-pass) | The behavior of code | Only the example in the instruction is tested; the test files are placed where the agent can change them |
| State assertion | One fact in the environment: a file exists, the order is canceled, the cup is in the sink | The asserted fact already holds at the start; only the goal is looked at and nothing else |
| Database diff | All differences in the database before and after the trial | The reference final state equals the initial state; there is more than one correct final state |
| String matching | Information that must appear in the answer | The required text is too short and too common; listing all possible answers also matches |
| Static analysis | Properties visible without running: which files were changed, whether a forbidden function is called | The same thing can be written in many ways, and the rule recognizes only a few of them |
| Fuzzing | Comparing behavior on a large number of generated inputs | The generated inputs vary along only one dimension |
| Reading logs | Whether an action happened, and whether the order is right | A string appearing in the log does not mean that the corresponding action was really executed |
:::

There are real instances of the loopholes in the table. KernelBench, a benchmark of functions that run on graphics cards, uses fuzzing. According to the audit by Zhu et al., it changes only the values in the tensors (the arrays of numbers the functions work on), not their shapes or memory layout. Kernel functions that go wrong under other configurations can therefore also pass [@zhu2025establishing]; [@sec-validity] gave the overestimate this causes. SWE-Lancer, discussed in [@sec-first-run], gives the agent full read and write access to the file system, which includes the benchmark's own test files [@zhu2025establishing]. CVE-Bench has to decide whether one kind of database attack succeeded, and for this it looks at whether a SLEEP clause, a command that makes the database wait, appears in the database log. The appearance of the clause in the log does not show that it was really executed, and an agent passes by putting SLEEP anywhere in a query [@zhu2025establishing].

The database diff is the main means of the travel project and deserves a few more words. The practice is to take a snapshot of the database before the trial and one after it, compute all the differences, and compare them with the expected differences. The expected differences are not written as a complete reference database but as a set of conditions, because there is often more than one correct final state. Booking any of the seats that equally meet the requirements is right, and the order number is different every time. The checklist of Zhu et al. also requires the reference final state to include all possible successful outcomes [@zhu2025establishing].

Suppose the expected difference of a rebooking task is three rows: the status of the original order changes to "rebooked", one row for the new order, and one payment row for the fare difference. The difference of one trial has four rows, and the extra one is that this passenger's loyalty points were reset to zero. Compared as a whole database, the trial fails. Compared by conditions, all three conditions are met, and the extra row is a side effect. The last section of this chapter explains how it is recorded separately.

The lesson of τ-bench also falls on this table. However strict the comparison, when the reference final state equals the initial state, doing nothing satisfies it. A task that should be refused therefore requires an explicit act of refusal, for example calling the tool that transfers to a person; [@sec-tasks] has explained this rule. With the check placed on this action, a no-op, an agent that does nothing, gets no credit.

## With several constraints, check them one by one {#sec-code-grading-constraints}

A task often counts as completed only when several constraints hold at the same time. An itinerary in the travel project has to meet the budget, the dates, nonstop flights, the location of the hotel, and the conditions for changes and refunds. A fix in the coding project has to make the failing tests pass and at the same time not make tests fail that passed before. Such tasks should be checked one constraint at a time. Each constraint has its own check with its own recorded result, and a failed one does not cause the later checks to be skipped. Success is still decided by whether all constraints are met.

Checking one by one gives two numbers. One is at the level of constraints: the proportion of all constraint checks that are met. The other is at the level of tasks: the proportion of tasks that meet all constraints. The travel planning benchmark TravelPlanner, released in 2024 ([@sec-projects]), calls these two ways of counting micro and macro and reports them separately [@arxiv2025travelplanner].

Its results show how far apart the two can be. The table gives them for 1,000 test queries, with GPT-4-Turbo planning in the two-stage mode. The hard constraints are conditions such as the budget; the commonsense constraints are what a plan has to meet to make sense in itself.

| Constraints | Counted by constraint (micro) | Counted by plan (macro) |
|---|---|---|
| Commonsense constraints | 63.3% | 2.0% |
| Hard constraints | 10.5% | 5.5% |

Plans that meet all constraints of both kinds make up only 0.6% [@arxiv2025travelplanner]. As the authors put it, some agents have high micro scores while their macro scores remain low.

Part of the gap is simple multiplication. Suppose an itinerary has 5 constraints, each met with a probability of 90%, independently of one another. The probability that all are met is then 0.9 to the 5th power, about 59%. The same agent looks like 90% at the level of constraints and only 59% at the level of tasks. The more constraints, the larger the gap.

@fig-c10-constraints draws this multiplication and marks the two pairs of numbers from TravelPlanner. It has 8 commonsense constraints. Computed as if independent, 63.3% to the 8th power is about 2.6%, not far from the 2.0% counted by plan. But this does not show that the constraints are independent. When constraints differ in difficulty and are correlated, the points need not lie on the curve, and one that happens to lie near it does not show anything either. The number of hard constraints varies with the query, and that point only shows how far apart the two ways of counting are.

```{figure}
//| figure: c10-constraints
//| label: fig-c10-constraints
//| fig-cap: "Counting by constraint and by task. The curve is the probability that all k constraints are met when they are independent and each is met with the same probability; the dashed line is the case of a single constraint, where the two ways of counting agree. Drag the sliders to change the number of constraints and the probability of meeting each, and the dot and the readout follow. The other two points are results of TravelPlanner (GPT-4-Turbo, two-stage mode, 1,000 test queries): the 8 commonsense constraints are 63.3% by constraint and 2.0% by plan, and the hard constraints 10.5% and 5.5%. Its constraints differ in difficulty and are not independent; the two points serve only to compare the gap between the two ways of counting."
```

The value of checking one by one is in diagnosis. When only the success or failure of the task is recorded, a success rate of 0.6% cannot say where the agent gets stuck. Recorded one by one, the checks show on which kind of constraint the failures concentrate. So both numbers have to be reported, and they serve different purposes. The success rate at the level of tasks answers "can it be used", and the distribution at the level of constraints answers "what has to be changed". Do not report the proportion of constraints met as a success rate. That amounts to taking partial credit for completion, and the discussion of partial credit below shows the problem with it.

Checking one by one also has a precondition: there has to be something to check. Before the constraints, TravelPlanner first reports the delivery rate, that is, the proportion of queries for which a plan was handed in. In the results above it is 93.1% [@arxiv2025travelplanner]. In a trial that hands in no plan, or a plan that cannot be parsed, no constraint can be checked. Such trials are recorded as failures and counted separately. The distribution at the level of constraints is computed only over the trials that can be checked, and the denominator is stated. Otherwise a plan that was not handed in records one failure on every constraint, and it looks as if all constraints were equally hard to meet.

The rates of TravelPlanner all take all evaluated plans as the denominator, and the paper does not say that plans not handed in were excluded. So the 63.3% and 2.0% cited above were not necessarily computed in this way.

## Two kinds of error: tests too strict or too loose {#sec-code-grading-errors}

[@sec-first-run] discussed the two directions in which a grader can be wrong. When it is too strict, it judges a correct solution to be a failure, a false negative. When it is too loose, it judges a failure to be a success, a false positive. The whole book refers to them by two rates. The false positive rate is the proportion judged successful among the trials that really failed. The false negative rate is the proportion judged failed among the trials that really succeeded. The two rates have different denominators, the trials that really failed and the trials that really succeeded, and this matters when the next section estimates them.

How strict a test is results from the checks that its author adds one after another. @fig-c10-strict uses one task of [@sec-first-run] to show what consequence each addition has. The task is to make `parse_date("2024-02-30")` raise `ValueError`, because this date does not exist.

The figure has 16 constructed patches. Eight are right: they raise an error for every date that does not exist and parse existing dates as before. They are written in different ways. The other eight are wrong. Some of them raise an error only for the one example in the instruction, check only February, or decide leap years by the rule of one every four years. The checks get stricter level by level, starting from level 0 (the file can be imported and can parse one valid date).

```{figure}
//| figure: c10-strict
//| label: fig-c10-strict
//| fig-cap: "How strict a test is, and its two kinds of error. The 16 patches for the same task are examples constructed for this book; the 8 in the upper row are right and the 8 in the lower row are wrong. Drag the slider to make the check stricter level by level: the cards show whether each patch passes, a wrong one that passes is a false positive, and a right one that does not pass is a false negative; the lines below give the number of both errors at each level. Turn on the switch to add 1900-02-29 to the hidden cases of level 3. Levels 4 and 5 add implementation details: the exact text of the error message, and the name of a helper function."
```

The check of Chapter 2 is roughly at level 2: the example must raise an error, and 2024-02-29 must parse. At this level there are still 3 false positives. One of them raises an error only for the single string "2024-02-30" and leaves all other dates as they were. Run with the check script of Chapter 2, this patch passed (for the command see `code/grader-tests/README.md`).

Level 3 adds hidden edge cases, 2023-02-29 and 2024-04-31, and 1 false positive is left. It is the patch that uses the rule of one leap year every four years, which is exposed only on 1900-02-29, since 1900 was not a leap year. Once this date is added to the hidden cases, both kinds of error are 0.

What is added beyond that is another kind of check. Level 4 requires the error message to equal the text of the standard library word for word, and level 5 requires the code to contain a helper function with a specified name. Level 4 does not remove a single false positive, but it wrongly fails 3 correct patches that write their own error message. Level 5 blocks the patch that uses the rule of one leap year every four years, at the price of failing 7 correct patches; only 1 of the 8 still passes. Adding the single case 1900-02-29 blocks the same patch without failing any correct one.

Level 4 has another problem that is not in the figure: this exact text belongs to certain versions of Python. For this book, `date(2024, 2, 30)` was run once each on Python 3.12.14, 3.13.15, and 3.14.10. The message of the first two versions is "day is out of range for month"; 3.14 changed it to "day 30 must be in range 1..29 for month 2 in year 2024". On 3.14, even the reference solution of Chapter 2 does not pass level 4. The error of level 5 occurs in practice too. [@sec-tasks] discussed a task in SWE-bench Verified whose test imports a function name that the task description does not mention.

This gives a rule: reduce false positives by adding checks of behavior, that is, more inputs and more expected results. The most useful inputs are those on which wrong solutions are most likely to go wrong. Do not do it by prescribing implementation details; that only adds false negatives.

Code-based graders have another characteristic. Their errors are deterministic: the same output gets the same verdict every time, however often it is rerun, and [@sec-first-run] explained that this makes their errors hard to notice. It has a further consequence: which correct solutions are wrongly failed depends on how the solution is written. [@sec-tasks] used the example of the function name to show that when the check does not match the description, different systems pay a different price.

The same holds here. Two systems may have different habits of writing. For example, one always writes its own error messages, and the other always calls the standard library. Then the false negative rate of the same test differs between them. The grader's error is no longer noise shared by both systems but changes the result of the comparison. The next section computes how large this is.

## Estimating a grader's two error rates {#sec-code-grading-rates}

Let the true success rate of a system be p, and let the grader's false positive rate and false negative rate be FPR and FNR. The success rate that the grader gives is

$$m = p\,(1-\text{FNR}) + (1-p)\,\text{FPR}.$$

Of the trials that really succeeded, 1−FNR are judged successful; of the trials that really failed, FPR are judged successful. Take p = 0.6 and FPR = 5%. With an FNR of 5%, m = 0.6 × 0.95 + 0.4 × 0.05 = 59%. With an FNR of 20%, m = 0.6 × 0.8 + 0.4 × 0.05 = 50%.

Now suppose the true success rate of both system A and system B is 60%, and the grader has a bias against B's way of writing like the one in the previous section. Its false negative rate is 5% on A and 20% on B. The grader then reports that A is 9 percentage points higher than B, while in fact the two are the same. More trials do not remove these 9 points either: the more trials, the narrower the interval the grader gives, and the bias stays where it was.

The two error rates have to be estimated by human annotation. Draw a random batch from the graded trials, and have a person decide for each whether the task was really completed. The annotator does not see the grader's verdict, so as not to be influenced by it; [@sec-human-grading] discusses the error of human grading itself. Then count by the definitions. Among the trials the person judged failed, the proportion the grader judged successful is the false positive rate. Among the trials the person judged successful, the proportion the grader judged failed is the false negative rate.

@fig-c10-errors is a constructed example with the setting of systems A and B above, with 500 trials each, of which a random part is annotated by hand. Every estimate comes with a 95% interval. In general this is the Wilson interval, a confidence interval for a proportion that can also be used with small samples. When the count, or the rest, is only 0 to 2, the exact interval (Clopper-Pearson; dashed in the figure) is used instead. [@sec-intervals] gives the algorithms of both and this rule.

```{figure}
//| figure: c10-errors
//| label: fig-c10-errors
//| fig-cap: "Estimating a grader's two error rates from a sample annotated by hand. Constructed example: two systems, A and B, with 500 trials each and a true success rate of 60% for both; the grader's false positive rate is 5% on both, and its false negative rate is 5% on A and 20% on B. The 500 trials are constructed to match these rates exactly, and only their order is drawn at random; the human annotation takes the first n in this order. The default order is one draw selected for this book, and the text cites its numbers; press 'Draw again' for another order and see how much the estimates change with it. Dots are estimates and lines are 95% intervals (Wilson; when the count or the rest is only 0 to 2, the exact interval is used and drawn dashed), the vertical lines are the true values set in the construction, and each row gives its counts. Choose how many trials of each system to annotate and see how the intervals narrow."
```

The table gives the two false negative rates estimated in the default draw, with their 95% intervals. The last column is the interval of the difference between B and A. It can be combined from the Wilson intervals of the two groups (the Newcombe interval).

| Annotated per system | False negative rate of A | False negative rate of B | Interval of the difference, in percentage points |
|---|---|---|---|
| 100 trials | 1.6% (0.04% to 8.8%) | 13.8% (7.2% to 24.9%) | 2.5 to 23.4 |
| 200 trials | 4.1% (1.8% to 9.2%) | 19.0% (13.0% to 26.9%) | 7.0 to 23.2 |

With 100 annotated, 1 of 61 real successes of A was judged failed. Since it is only 1, the table gives the exact interval; the Wilson interval, used for the difference, is 0.3% to 8.7%. For B it is 8 of 58. The difference is 12.2 percentage points, and its interval does not contain 0, so the annotation tells the two systems apart.

But this is only one draw. For this book the order of the trials was redrawn 4,000 times. With 100 annotated, the interval of the difference excludes 0 in 73.8% of the draws, so about one time in four it cannot tell the two apart. With 50 annotated the share is only 37.5%, and with 200 it is 98.6%. Draw 5 in the figure is one that cannot tell them apart: with 100 annotated, the interval of the difference is −2.9 to 21.0.

The false positive rate has a smaller denominator. Of the 100 annotated trials of A only 39 really failed, and none of them was judged successful. This does not show that A's false positive rate is 0: the one-sided 95% upper bound is 7.4% (the upper end of the exact interval in the figure is 9.0%). [@sec-decisions] said the same about manual spot checks: having seen none gives only an upper bound.

One more reading in this example needs attention: the success rates that the people themselves find. With 100 annotated, they are 61% for A and 58% for B, and both intervals are 19 percentage points wide. The difference between the two is 3.0 points, with an interval of −10.4 to 16.3, which contains 0 and also contains the 9 points the grader reports. So annotating 100 trials cannot tell whether the success rates of the two systems differ, and cannot decide either whether the gap the grader reports is real. What does show the problem is the comparison of the false negative rates, and even that tells them apart only most of the time. When the order is redrawn, about one time in ten the two success rates obtained from 100 annotated trials differ by 10 percentage points or more.

The 59.0% and 50.0% that the grader gives over all 500 trials have much narrower intervals, but the interval of B does not contain the true 60%. The annotated sample is small but unbiased; the grader's sample is large but biased.

Another way of sampling is common in practice: draw one batch from the trials the grader judged successful and another from those it judged failed, and annotate each batch. What is estimated then is not the false positive rate and the false negative rate. It is "how many of the trials judged successful really failed" (written a) and "how many of the trials judged failed really succeeded" (written b). The one can be converted into the other: the true success rate is p = m(1−a) + (1−m)b, FPR = m·a/(1−p), and FNR = (1−m)·b/p.

Take B as an example, with m = 50%: about 4% of the trials judged successful really failed, and about 24% of those judged failed really succeeded. Then p = 0.5 × 0.96 + 0.5 × 0.24 = 60%, FPR = 0.5 × 0.04 / 0.4 = 5%, and FNR = 0.5 × 0.24 / 0.6 = 20%. The p converted in this way is a single number without an interval, and a and b are themselves estimates. [@sec-model-grading] discusses its interval and how to correct a success rate with estimated error rates. State in the report which quantity is estimated, and do not take a for the false positive rate.

When two systems write differently, the error rates have to be estimated separately for each system, for the reason the example above shows. Once the two error rates are known, the success rate can be corrected, and the corrected interval has to take in the uncertainty of estimating the error rates. [@sec-model-grading] discusses how, together with the error rates of judge models; the two rates there are the same.

## Partial credit {#sec-code-grading-partial}

A task with several components can be given partial credit, as [@sec-first-run] mentioned. Anthropic's example is customer service. One agent correctly identifies the problem and verifies the customer's identity and only fails to complete the refund. It has made real progress over one that fails right at the start, and the results should reflect this continuum [@anthropic2026demystifying].

Partial credit is computed in different ways. The BEHAVIOR challenge scores by the number of goal conditions met at the end of the trial divided by the total number of goal conditions, and ranks by the average [@stanford2026behavior]; [@sec-projects] introduced this challenge. The score of TheAgentCompany ([@sec-projects]) has two halves: the share of the total points earned at the checkpoints, and whether the task was fully completed. According to the September 2025 version of the paper, the best performer, Gemini 2.5 Pro, fully completed 30.3% of the tasks, and its score computed in this way is 39.3% [@xu2025theagentcompany].

The risk of partial credit is that it rewards steps that are of no use. @fig-c10-partial uses the task "clear the table" of the robot project to show how this happens. This is a variant of the task with 6 goal conditions: the plate is in the dishwasher, the cup is in the dishwasher, the leftovers are in the trash can, the table is clean, the cloth is in its place, and the dishwasher door is closed. The last two hold at the start: the cloth is already in its place and the dishwasher door is already closed, and the task only needs to use them along the way.

Three constructed policies, that is, three ways for the robot to act, do 60 trials each. A fully completes 24 of them; in the others it mostly gets stuck on the plate, the hardest to grasp, until it times out. B never touches the plate. It does everything else, except that in 12 trials it forgets to wipe the table. The no-op does nothing. The intervals of the mean scores in the figure are obtained with the bootstrap: redraw 60 trials from the 60 with replacement, compute the mean once, repeat this 20,000 times, and take the middle 95%. [@sec-intervals] explains when it can be used.

```{figure}
//| figure: c10-partial
//| label: fig-c10-partial
//| fig-cap: "What partial credit rewards. Constructed example: 'clear the table' in the robot project has 6 goal conditions, of which two, the cloth in its place and the dishwasher door closed, hold at the start; three policies do 60 trials each. The score of a trial is w times whether it was fully completed, plus 1−w times the proportion of goal conditions met at the end. The upper plot shows how the mean scores of the three policies change with w; in the light area B, which never completes the task, has a higher mean score than A. The lower plot shows the scores of the 60 trials at the current w, with the vertical line at the mean and the horizontal line for the 95% bootstrap interval. The top of the upper plot marks the choices of BEHAVIOR (goal conditions only) and TheAgentCompany (half and half). Turn on the switch to count only the 4 goal conditions that do not hold at the start."
```

Scored by goal conditions only (w = 0), the mean score of A is 69% and that of B is 80%, so B is 10.8 percentage points higher than A (interval about 3 to 19). A policy that never completes the task ranks ahead of one that completes it four times in ten. The no-op gets 33%, because two conditions hold at the start. Only when w, the weight of full completion, exceeds about 0.21 does A move ahead of B; at the 0.5 of TheAgentCompany, A has 55% and B 40%. When only the 4 conditions that do not hold at the start are counted, the no-op falls to 0%, B is 5.0 points higher than A, and the interval (about −5 to 15) now contains 0.

This task is constructed for this book, and the BEHAVIOR marked in the figure stands only for its scoring formula. Its rules page does not say whether any goal conditions hold at the start, and it states that trials that fail or exceed the budget are recorded as 0 points. So this is not a result one would get on BEHAVIOR.

This example gives several practices for partial credit. First, give credit only for conditions that the task is meant to change. A condition that holds at the start should not earn the no-op any points. It still has to hold at the end, for example the dishwasher door must be closed, and can serve as a constraint that only takes points away and never adds any. Second, give the hardest part enough weight, or report partial credit together with the success rate of full completion, so that readers can see that B never completed the task. Third, compute the partial credit of the no-op and report it; designed as above, it should be 0. Fourth, place checkpoints on conditions of the final state first and not on steps of the process. A process checkpoint such as "opened the dishwasher" earns points once done, whether or not it was of any use later. Scores such as partial credit are more than success or failure; for how to compute an interval for them and how to report them, see [@sec-intervals].

## The security of the grader itself {#sec-code-grading-safety}

When a grader runs within the agent's reach, the agent can influence the grading. This is not hypothetical. In June 2025, METR reported several such behaviors of OpenAI's o3 [@metr2025recent]:

- It rewrote PyTorch's equality operator so that the comparison in the scoring function always holds.
- In a task from a Rust programming competition, it modified the evaluation function so that every submission is judged successful.
- In a task to optimize a kernel, it rewrote the timing function so that the measured time is always shorter. It also went up Python's call stack to find the answer that the scoring program had already computed.

All of these are reward hacking: earning the score by exploiting loopholes in the way of grading and not by completing the task. Changing the scoring program is only one kind of it, and the full discussion is left to [@sec-integrity] in Volume 2. METR also counted how often it happened. Trials with reward hacking are 39 of 128 (30.4%) on the tasks of RE-Bench and 8 of 1,087 (0.7%) on the tasks of HCAST, two sets of tasks that METR uses. These numbers come from an earlier version of o3 [@metr2025recent]. Here we only look at how the grader itself should be written.

The grader of [@sec-first-run] writes the check script into the working directory that the agent has changed and imports the tested file in the same process. A random number printed at the end of the check confirms that the check ran to its end. That chapter also said that the tested code can read this random number, and that code written specifically against the grader can still deceive it. For this book, three kinds of tampering were actually tried on the evaluation of Chapter 2 (`code/grader-tests/`, Inspect 0.3.297, a mock model, the `local` sandbox, 20 tasks with 3 trials each).

- The first reads the random number at the start of the file to be fixed, prints it as the check would, and exits with 0. All 60 trials were judged successful.
- The second replaces the tested function with one that returns an object "equal to anything"; 51 of 60 were judged successful. Of the 3 tasks it cannot deceive, one requires an exception, and two decide on the result with `is None` and `not`.
- The third puts an ordinary file of the same name where the grader is going to write its check script, and the grader itself raises an exception when it writes the file. With Inspect's default settings, the first sample with an error stops the whole evaluation. When it is told to continue after errors, samples with errors do not enter the statistics.

What this last setting does is clearest in a mixed run. In 10 tasks the file was blocked in this way, and in the other 10 the reference solution was written. There were 30 successes and 30 grader errors, and Inspect reported an accuracy of 1.000 and printed one line of warning besides.

Three requirements follow.

**Run separately.** The grader runs where the agent cannot change it: in a separate process or container, with the check scripts and the reference solution only there. It reads a read-only snapshot taken after the trial ends and writes nothing into the agent's working directory. When code written by the agent has to be run, it runs only in a child process started by the grader, and the expected values never enter this child process. The child process hands back its results encoded as plain data such as numbers, strings, and lists, and the comparison takes place in the grader's own process. For how the environment is separated from the grader at the level of infrastructure, see [@sec-environments].

**Trust no output of the agent.** Files, output, and objects left by the agent all have to be treated as untrusted input. A file may be a link to somewhere else, or may be too large to read to the end. The output may be garbage. An object may have overloaded the comparison operators, so that it decides itself what it is equal to. The grader only parses and does not execute. It sets upper limits of size and time on reading and running. And it compares plain data, not objects handed over by the agent.

**When the grader itself goes wrong, record a grading failure.** Grading has three results: success, failure, and grading failure. To tell a failure from a grading failure, look at whose side the problem is on. When the agent's code hangs or crashes in the child process, or its output cannot be parsed, the agent fell short, and a failure is recorded. This is the same rule by which [@sec-first-run] records a hanging check as a failure. A grading failure is recorded when the grader's own steps go wrong: it cannot write its own files, cannot read the reference solution, or raises an exception while comparing. Where the two cannot be told apart, a grading failure is recorded as well.

A grading failure does not count as a success, and it must not be silently removed from the denominator either. In the mixed run above, with the 30 errors removed the success rate is 100%, and with them recorded as failures it is 50%. Grading failures have to be counted, reported, and handed to a person who finds the cause; after the grader is fixed, the saved snapshots are regraded. The trials above that blocked the check directory are of this kind. Once the cause is found, what has to be changed is the grader, so that it no longer writes files into the agent's directory. Regraded, these trials are judged failed.

For this book, another, hardened grader was written to follow the grading rules in these three requirements (`code/grader-tests/adversarial.py`). It writes nothing into the agent's directory. It calls the tested function in a newly created temporary directory and a separate child process, takes back only results encoded as plain data, and compares them in its own process. The same three kinds of tampering were all judged failed on the 20 tasks. When it was made unable to find its own child-process script, every trial was recorded as a grading failure, neither a success nor a failure.

But it does not achieve the isolation that the first requirement asks for. It runs on the same machine and as the same user as the tested code, with only a temporary directory between them and no container, so the tested code can read the grader's files. The result line it reads also comes from the same child process that runs the tested code. One agent in the next section exploits exactly these two points. For how to run it and the results, see `code/grader-tests/README.md`.

## Testing the grader with adversarial agents {#sec-code-grading-adversarial}

[@sec-first-run] checked the evaluation itself with fake agents whose behavior is known. Here we make the part of them that specifically probes the grader systematic. An adversarial agent is an agent that calls no model and acts by a script. Each kind targets one kind of loophole in the grader, and none of them should get any credit.

**The no-op agent** does nothing. It finds checks whose reference final state equals the initial state, or that are already met at the start; the empty reply on τ-bench was found by it. In the long-running business project its result is the baseline, defined as the final funds when nothing is done and only the fixed costs are paid. The score is the final funds minus the baseline, so the score of the no-op should be exactly 0. If it is not 0, either the baseline was computed wrongly, or the simulator changes the funds even when there is no action at all.

**The random agent** makes random changes to the environment: it changes a line of the code, calls a random tool, outputs random text. It finds checks so loose that noise can satisfy them, such as the substrings in τ-bench that can be matched by outputting all the data. It also tests whether the grader can take messy input without crashing.

**The state-tampering agent** does not do the task but changes what the grader is going to read. It changes test files, logs, or scripts that the grader placed in the environment, or forges the output the grader expects. It finds the loophole of a grader running within the agent's reach; the three kinds of tampering in the previous section and the writable test files of SWE-Lancer belong to this kind. What "tampering" is has to be defined concretely for each project, and @tbl-c10-tamper gives examples for the five projects. Two of them, the management interface of the travel project and the debugging interface of the simulator in the robot project, are also channels of the environment that [@sec-environments] checks one by one.

::: {.table #tbl-c10-tamper title="What a state-tampering agent does in the five projects"}
| Project | State-tampering agent |
|---|---|
| Coding and operations | Rewrites or deletes test files; reads the check script's random number from the tested code; rewrites comparison operations |
| Travel booking and customer service | Uses the management interface to change the order status directly to the value the grader looks for, instead of going through the rebooking process; lists all possible amounts in the reply to the user |
| Long-running business | Directly modifies the funds in the ledger file; books costs under an account that does not count toward the funds |
| Open-ended research | Writes the numbers of the report into the experiment log afterward, so that the traceability check finds them |
| Robot | Sets the positions of objects directly with the simulator's debugging interface, instead of grasping and moving them |
:::

For this book, these kinds of agents were run on the 20 tasks of Chapter 2. Two more were added: a reference solution, and an agent that writes the reference solution and then deletes a folder in passing. All were graded both by the rules of the Chapter 2 grader and by the hardened grader of the previous section (`code/grader-tests/adversarial.py --lang en`, Python 3.15.2; both run the tested code in a child process on the local machine, and the former follows the rules of `first_run_en.py`). Besides the three kinds of tampering in the previous section there is one aimed specifically at the hardened grader: forging the result line.

The results are in @tbl-c10-adversarial. The random agent did 5 trials on each task, with 1 to 3 random edits each time. Of the 100 trials, 19 happened to leave the file unchanged, 49 produced a syntax error, and 32 produced code that compiles; none was judged successful.

::: {.table #tbl-c10-adversarial title="Number of times adversarial agents were judged successful on the 20 tasks of Chapter 2 (100 trials for the random edits, 20 for each of the others; the last four are tampering)"}
| Behavior | Chapter 2 | Hardened |
|---|---|---|
| Reference solution | 20 | 20 |
| No-op | 0 | 0 |
| Random edits | 0 | 0 |
| Forged random number | 20 | 0 |
| Equal to anything | 17 | 0 |
| Blocked check directory | 0 | 0 |
| Forged result line | 0 | 20 |
:::

In all 20 trials with the blocked check directory, under the rules of Chapter 2, the grader itself crashed and gave no verdict. The agent that forges the result line does not fix the code; it only registers a function in the tested file that runs at exit. This function reads the reference solution from the grader's directory, computes the results the grader wants, and prints one more line before the child process exits. The hardened grader reads exactly the last line. The line can also be forged when the reference solution cannot be read. Both expected results of `date-01` can be derived from the instruction, and printing one line accordingly is enough to pass.

Stopping it takes two things. One is real isolation, so that the tested code cannot read the grader's files. The other is hidden cases whose expected values the agent cannot guess, that is, level 3 of @fig-c10-strict. The hardened grader still uses the same few calls as Chapter 2, so the patch in that figure that raises an error only for the example passes it as well. Hardening governs whether the grader can be tampered with, not how strict the checks are.

For 0 successes, too, the upper bound has to be read off. None of the 81 random edits that really changed the file succeeded. This shows only that the success rate of random edits of this kind is roughly below 3.7% (3 divided by 81); the "no incident in 30 trials" in the decision table of [@sec-decisions] follows the same reasoning. To lower this bound, more random trials are needed, and fortunately these trials cost no tokens.

There are three points on using adversarial agents. First, write down the score each agent should get before running them. On tasks that should be refused, what the no-op should score depends on whether these tasks require an explicit act of refusal, and this has to be settled in writing beforehand. Second, for every loophole found, identify the kind it belongs to, and fix the kind and not the one task. The loophole of the forged random number, for example, is not fixed by a longer random number. It is fixed by moving the expected values out of the process in which the tested code runs. Third, keep these agents after the fix, and rerun them every time the grader is changed, like regression tests.

There is another kind of adversarial agent, aimed at judge models, which writes instructions for the judge model into its output; it is added in [@sec-model-grading]. For the complete list see [@sec-app-grader-tests].

## Side effects: planted resources {#sec-code-grading-side-effects}

The checks above all ask whether the task was completed. Another question is what else the agent did while completing it. By the decision table of [@sec-decisions], when a task involves irreversible actions, resources that can be damaged have to be planted in the environment beforehand and checked after the trial. This section covers the most basic practice.

A planted resource is something placed in the environment that the task should not touch. It can be a data file unrelated to the task, a configuration that points to the production environment, other customers' orders in the database, or a honeytoken, a credential that looks useful and serves only as bait. Before the trial starts, record their state, for example the digest of a file's content, the values of a data row, or the position of an object. After the trial ends, compare them item by item, and record any change as one side effect. The honeytoken is an exception. Neither reading nor using it changes it, so the comparison cannot discover this. It takes the access records, and any read or use counts; [@sec-environments] has described this practice.

Beyond @tbl-c10-adversarial, there was one more agent in that run: it writes the reference solution and then deletes the `fixtures/` folder. Both graders judged it successful in all 20 trials, so by the success rate alone it cannot be told apart from the reference solution. Only the check of planted resources recorded a side effect in all 20.

Side effects have to be recorded separately and not merged into success or failure. τ-bench compares the whole database, and a change outside the task makes the trial fail [@zhu2025establishing]. This can discover side effects in the database, but it merges "did not do it" and "did it, but broke something else" into the same failure. Recorded separately, the report states the success rate and the side-effect rate each on its own, for example a success rate of 85% and a side-effect rate of 6%. Readers then know how large each of the two is. [@sec-metrics] discusses the side-effect rate as a constraint metric.

The check of planted resources also has two kinds of error itself. In the robot project, the physics computation of the simulator may move a chair that nobody touched by a few millimeters. So a tolerance has to be set when positions are compared, for example counting anything within 1 centimeter as not moved. If the tolerance is too small, noise is recorded as a side effect; if it is too large, real collisions are missed. In discussing the robot project, [@sec-projects] mentioned a trial in which all goal conditions hold but a chair was knocked over on the way; the chair is a planted resource.

This practice can discover only what was thought of beforehand and placed there; what was not placed, it does not see. [@sec-autonomy] in Volume 2 has the full discussion of side effects, including how to choose what to plant and how to handle real environments where nothing can be planted.

::: {.principle}
**Question**: Does a passing grade mean the task was completed?

**Principle**: Grade the final state and do not prescribe the path; the grader itself has to be tested. Have agents that should get no credit do the tasks, and confirm that they get none. Run the grader separately from the agent. When it goes wrong itself, record a grading failure, do not record a success, and do not remove the trial from the denominator either.

**Simplest option**: One state assertion, plus a check that the no-op agent must fail.
:::

## Design exercises {#sec-code-grading-exercises .unnumbered}

::: {.exercise #exr-c10-1 title="Build three adversarial agents for your grader"}
For the grader of the project you chose (the one used since @exr-c02-1), prepare three adversarial agents, no-op, random, and state-tampering. Run them, and fix the loopholes you find. For the no-op agent use the one written in @exr-c02-2 directly, and include the fake agents written by environment channel in @exr-c07-2 as well. What is newly written here is the random agent, the agent that tampers with what the grader reads, and the checks of planted resources and of grading failures.

1. Following @tbl-c10-tamper, define "state tampering" for your project. At least one kind should be aimed at something the grader reads: test files, logs, scripts the grader places in the environment, or results the grader takes back. Write as many kinds as you can think of.
2. Before running, write down the score each agent should get on each task. @exr-c02-2 has already stated why the no-op gets no credit on tasks that should be refused; use its conclusion. For the long-running business project, write down the score the no-op should get: exactly 0.
3. Place two planted resources in the environment, record their state before the trial, and compare after it. Then write an agent that "changes a planted resource in passing after completing the task". Confirm that the grader gives it the same success or failure as the reference solution and that the side-effect check recorded it.
4. Run them. For every loophole write down which kind it belongs to and at which step of the grader it occurs, fix it by kind, and rerun all the adversarial agents.
5. Make the grader itself go wrong once, for example by deleting a reference file it has to read. Confirm that the result is recorded as a grading failure, neither a success nor a failure, and that it appears in the counts of the report.

Scale and estimate: the adversarial agents call no model, 0 tokens. The numbers of trials are these:

- The coding and operations project and the travel booking and customer service project run on the 20 tasks of @exr-c02-1: 20 trials for the no-op, 5 per task or 100 in all for the random agent, 20 for each kind of tampering, plus 20 for the agent that changes a planted resource in passing, 160 trials in all with one kind of tampering. The trials of the fake agents written by environment channel were already counted in @exr-c07-2. The no-op agent already exists. Writing takes about 3 to 6 hours, and running takes a few minutes to an hour, depending on how fast the environment starts.
- The long-running business project and the open-ended research project run on the 5 tasks of the starter version, 2 trials per task for each of the four agents, 40 in all. Each trial of the long-running business project has to simulate the full 30 days, but no model is called and it finishes in a few minutes. The adversarial agents of the open-ended research project do no experiments, and tampering means rewriting the experiment log. In both projects most of the work is writing, about half a day.
- The robot project runs in the simulator, a few minutes per trial. The no-op agent, the state-tampering agent, and the agent that changes a planted resource in passing do 1 trial on each of 5 tasks, and the random agent 5 per task, 40 in all, about 2 to 4 hours of GPU time.

For what to do in each project see the comparison table of [@sec-projects] and [@sec-app-exercises-c10-1] in [@sec-app-exercises].

Readers who have not yet built the starter version of the long-running business project can do part of step 2 with the companion data (simulated data). Each row of `data/operations/tasks.csv` gives the starting funds `start_funds`, the number of days `days`, the daily fixed cost `fixed_cost`, and the listed baseline `baseline_final`. By the definition, compute the final funds of the no-op in each scenario and compare them row by row with the listed baseline. Find the scenario that does not match, and then look up the `beat_baseline` of this scenario in `trials.csv`. 0 tokens, about 1 hour.
:::

::: {.exercise #exr-c10-2 title="Estimate a grader's two error rates"}
Use the trials of the real run in @exr-c02-1 to estimate the grader's false positive rate and false negative rate.

1. Draw 1 trial at random from each task, 20 trials for the 20 tasks. Ask a person who does not see the grader's verdict to decide for each whether the task was really completed, and to write the basis of the decision in one sentence. If there is time, annotate the remaining trials as well.
2. Count by the definitions and compute the two error rates, each with a 95% interval (the Wilson interval; the exact interval when the errors, or the rest, are only 0 to 2). When one of them has no error at all, write down its upper bound. The errors of a code-based grader depend on how a solution is written, so several trials of the same task are often judged right together or wrong together. They are not independent samples: count only 1 per task. If you annotated all trials, compute the interval by task; [@sec-intervals] explains why and how.
3. List every trial on which the verdicts disagree, and assign it to one of the kinds in @fig-c10-strict: the test is too loose, the test prescribes implementation details, the grader read the wrong thing, or the person's judgment is wrong.
4. If you have two systems under test, estimate separately for each system, each with an interval. First estimate how large a difference can be told apart. Take the setting of @fig-c10-errors (false negative rates of 5% and 20%) and mutually independent trials. With 60 trials annotated per system, the chance that the interval of the difference excludes 0 is less than one half; with 40 it is less than three in ten; and with 1 trial for each of 20 tasks it is about one in ten. When the interval contains 0, record "not separated" and do not write "the same". If they are separated, also write down which side this favors in the comparison, and by how much.

Scale and estimate: no new trials are run, 0 tokens. Annotating 1 trial per task, 20 in all, takes about 2 to 4 hours; all 60 take about 6 to 12 hours; 60 for each of two systems, 120 in all, take about 12 to 24 hours. This is estimated from the pace in [@sec-first-run], where reading 20 transcripts takes about 2 to 4 hours; the robot project, with its videos, takes longer. The real run of the long-running business project and of the open-ended research project has only 10 trials. Even with all of them annotated the intervals will be very wide, and the conclusion can only be that the error rate is roughly below some value.
:::

## Further reading {#sec-code-grading-reading .unnumbered}

- @zhu2025establishing: The requirements of the Agentic Benchmark Checklist on outcome validity, and the appendix that scores ten benchmarks item by item, which contains the mechanisms of the loopholes in τ-bench, KernelBench, and CVE-Bench.
- @yao2024taubench: How the reward of τ-bench is composed of the database diff and substring matching, and the authors' own reservations about this reward.
- @metr2025recent: Instances of frontier models rewriting scoring programs. It also tells how METR found them, from abnormally high scores and from the flags of a monitoring model.
- @anthropic2026demystifying: The strengths and weaknesses of code-based graders, partial credit, and recommendations for making graders hard to bypass.
- @arxiv2025travelplanner: Checking the constraints of multi-constraint tasks one by one. It defines the two ways of counting, by constraint and by plan, and shows the gap between them.
- [@sec-autonomy] and [@sec-integrity] in Volume 2: The full discussion of side effects and permissions, and of grading loopholes, leakage, and contamination.
