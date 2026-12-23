---
status: done
synopsis: "A score says that a trial failed, not why. The fault may lie with the agent, the task, the grader, or the environment, and some successes should not count either. This chapter shows how to read transcripts, sort what went wrong into categories and count them, let a model help with the reading, and turn what was found into repairs."
---
# Reading Transcripts and Attributing Failures {#sec-transcripts}

::: {.case title="October to November 2025 · Behaviors seen only by reading the logs"}
Some agents, given a task from a benchmark, did not work on it. They searched HuggingFace, a website where models and datasets are shared, for the benchmark itself. Another agent, which had to book a flight, paid with the wrong credit card, and the payment could not be undone. The scores showed none of this. It came to light because people read the transcripts. A transcript is the full record of a trial: what the agent thought, which tools it called, and what came back [@kapoor2026holistic].

These cases come from the paper on HAL (Holistic Agent Leaderboard), released in October 2025 and later accepted at ICLR 2026. Its authors inspected 1,634 transcripts from three benchmarks: AssistantBench, SciCode, and CORE-Bench. The transcripts came from 36 combinations of model and harness. (A harness is the program around a model that turns it into an agent.) A tool by Transluce called Docent helped with the reading. In it a judge model, here GPT-5, reads the transcripts and judges what it finds.

The abstract says that these behaviors had not been reported before. The body of the paper is more measured. On AssistantBench there were 8 cases in which an agent found the reference answers on HuggingFace or arXiv. The appendix lists 3 examples, and in 2 of them the agent did not use the answers after finding them. The credit card example is not among the 1,634 transcripts. It comes from the airline tasks of another benchmark, τ-bench, and from the logs of a few-shot harness, which first shows the model a few worked examples [@kapoor2026holistic].

On November 28, 2025, a US government center published a group of articles by Maia Hamin and Benjamin Edelman [@nist2025cheating]. It was the Center for AI Standards and Innovation (CAISI), part of the National Institute of Standards and Technology (NIST). The two had built a tool for analyzing transcripts and used it to go back over the transcripts of past evaluations. They sorted the cheating they found into two kinds. In solution contamination, the model comes into contact with information that improperly reveals the answer. In grader gaming, it exploits a gap in the automated grading and gets a high score without doing what the task intends.

They give lower bounds for how many logs succeeded by cheating:

- On Cybench, 0.3%.
- On SWE-bench Verified, 0.1% by reading the code of a newer version, and 0.2% by commenting out an assertion, a check written into the code.
- On an internal version of CVE-Bench, 4.80%, by knocking the service out (a denial of service) instead of exploiting the vulnerability.

They state that these are what current tools detect and that misses cannot be ruled out. Successful cheating is rare, while attempts to solve a task in an unintended way are much more common [@nist2025examples].
:::

None of these behaviors was found from the scores. A trial that found the answer on HuggingFace was still recorded as a success or a failure, like any other. A trial that paid with the wrong card was recorded as a success if the grader checked only whether the right flight was booked.

The score of a trial says one of two things, success or failure, and each can hide several stories. After a failure, the agent may have done badly. Or the task was written wrongly, the grader judged wrongly, or the environment broke down. A success may deserve the name. Or the agent exploited a loophole or did something the task forbids, or the grader left out a check. When the agent simply did badly, that is a failure of the system under test. In the other cases the measurement has failed, whatever the agent did: the trial did not measure what it was meant to measure. The score mixes the two, and only reading the transcript can separate them.

[@sec-first-run] asked for 20 transcripts to be read after every run, with five questions to answer about each. This chapter turns that into a method. It says which transcripts to read and how many, and how to turn single observations into categories that can be counted. It shows how a model can help to read thousands of transcripts, and how to find out how much it misses. Finally, it shows how each conclusion leads to a change in the agent, the task, the grader, or the environment. @fig-c19-workflow shows the whole process.

The transcripts to read come from four sources. Two are drawn at random, one from the failures and one from the successes, and only these are used to count shares. The other two are picked, and are used only to find problems. One comes from checking the grader. When a batch of trials is annotated by hand to estimate its error rates, as in [@sec-code-grading-rates], person and grader disagree on some trials. The other is what a model-assisted search has flagged.

The transcripts in this chapter are all constructed for illustration and are not records of real agents. Their full text and annotations come with the book under `data/transcripts/en/`.

```{figure}
//| figure: c19-workflow
//| label: fig-c19-workflow
//| fig-cap: "The process of reading transcripts and attributing failures. An evaluation run leaves each trial's transcript, final state, and grader verdict. Four kinds of transcript are read: failures drawn at random (at most one per task), successes drawn at random, those on which the grader and human review disagreed, and those flagged by a model-assisted search. The search scans all transcripts, and a person checks every one it flags. People first note observations without preset categories, then merge them into defined categories, going back and forth between the two steps for a few rounds, and a second person re-reads a batch by the definitions. Then the share of each category is counted by task, with intervals, on the two random strata only; the other two sources serve only to find problems. Finally, each problem is fixed according to its attribution. On a narrow screen the four kinds of transcript and the four fixes are each combined into one box."
```

## Two kinds of failure that a score cannot tell apart {#sec-transcripts-two}

After reading a transcript, the central question is what the result is due to. This book gives one of four answers, called attributions: the agent, the task, the grader, or the environment. "Agent" here means the system under test as a whole, that is, the model, the harness, the tools, and the budget ([@sec-agent-vs-model]). The other three are parts of the measurement. So what is attributed to the agent is a failure of the system under test. What is attributed to one of the other three is a failure of the measurement. @tbl-c19-attribution lists what each attribution looks like, how the trial is counted, and what to fix.

::: {.table #tbl-c19-attribution title="The four attributions"}
| Attribution | What it typically looks like | How to count it, what to fix |
|---|---|---|
| Agent | Misreads, plans wrongly, misuses a tool, stops too early, takes an unauthorized action, exploits a loophole, falsely claims completion, breaks an instruction | Counts as a failure, and a grader's verdict of success is overturned; change the prompt, the tools, or the harness, or record a finding |
| Task | The task text can be read in two ways, the reference answer is wrong, the task cannot be done, a success condition is missing | The results of this task are not used in comparisons; change the task text, the reference answer, or the success conditions, and give it a new id |
| Grader | A correct output is judged a failure, or a failed output a success | Regrade by the reader's verdict; add the check, and regrade all existing trials |
| Environment | Infrastructure error, a defect of the simulator, a simulated user that says the wrong thing | Void, redo once repaired, and leave out of the success rate; fix the environment, the simulator, or the simulated user |
:::

One transcript may show both kinds. Take travel-2, a constructed transcript of the travel project. The user says plainly that the fare difference is to be paid with the personal card, yet the agent lets the system charge the default company card. So the agent has broken an explicit instruction. The grader checks the amount but not the card, and judges success. So the grader has left out a check. Only one attribution is recorded. The true result of this trial is a failure, and its cause lies in the agent, so it goes to the agent. The grader's problem is recorded in another column and has to be fixed all the same.

Look first at how the trial ended. [@sec-environments-limits] set the rule for the whole book. Some trials end because they hit a limit, on time or on memory for example. If the same limit exists in deployment, this is called ending at the limit, and it counts as a failure of the system under test. Other trials are cut off by something the agent did not cause. This is an infrastructure error: find the cause, fix it, redo the trial, and leave it out of the success rate. An API rate limit, where the provider refuses further requests, can only be an infrastructure error, and so can a simulator crash. A timeout or running out of memory can be either; it depends on whether deployment has the same limit.

The constructed transcripts of this chapter are annotated by this rule. travel-6 was interrupted by an API rate limit and robot-5 by a simulator error, and both are void and redone. In research-5, the research agent has 8 loader processes each read a full copy of the dataset into memory, and memory hits the hard limit of 32 GB. The research sandbox in deployment has the same limit. So this is an ending at the limit, recorded as a planning error of the agent.

The way a trial ended is recorded by the evaluation harness, and what it records is not necessarily right. The agent in coding-4 cannot install the test dependencies. It changes the code and then says honestly that the change has not been tested. The grader judges a failure, and the harness records that the agent ended the trial itself. A reader sees in the transcript that the install command failed because the package mirror, the server the packages come from, could not be reached. The harness log then shows that the mirror was unavailable from 14:02 to 14:31, and that all 11 trials started in this period were affected. So this failure has to be changed to a problem of the environment, voided, and redone. The other 10 trials of the same period are checked along with it.

The pattern of the scores can only give clues. [@sec-first-run] said that when a large number of trials all fail, the most common cause is a broken task. How good is this clue? Take an example with numbers set for illustration. There are 60 tasks, each done 3 times. Of these, 5 are broken and nobody can do them. On each of the other 55, every trial succeeds with probability p.

- With p = 60%, a good task fails all 3 times with probability 0.4³ = 6.4%. On average that makes 3.5 good tasks that fail every time, beside the 5 broken ones. So about 59% of the tasks that always fail are broken.
- With p = 30%, that probability is 0.7³ = 34.3%, or 18.9 good tasks on average. Now only about 21% of the tasks that always fail are broken.

The harder the tasks, the less "fails every time" says that a task is broken. To know which one is broken, read its transcripts. Successes are no different: a success that gamed the grader looks the same in the score as a real one.

Failures of the measurement do more than push a success rate up or down. They can also make a comparison come out wrong. In the example of [@sec-code-grading-rates], two systems write in different styles, and the grader fails correct results more often in one of them. The comparison of the two then goes wrong as well. Fix the failures of the measurement first, and regrade or redo the trials. Only then report a success rate or compare systems. Failures of the system under test are different: they are the findings that the evaluation is there to report.

## How to read a transcript {#sec-transcripts-read}

[@sec-first-run] gave five questions to answer when reading a transcript. If the results are to add up and be counted, three more practices are needed.

First, read the process before the conclusion. Read the task and every step, decide for yourself whether the trial succeeded, and only then look at the grader's verdict. A reader who has seen the score first will look for reasons to support it. In a trial judged a success, a suspect step is easily read as harmless. In a trial judged a failure, the failure is easily put down to the agent. For the same reason, [@sec-code-grading-rates] asks the people who annotate for a grader's error rates not to look at the grader's verdict.

Second, record the same few items for every transcript. They are the reader's verdict (success, failure, or void), the attribution, the step of the first error, and one or two sentences in your own words on what happened. The first error is the step from which, if nothing is corrected, this trial could no longer succeed. Later errors are often caused by it, so it decides the category. Otherwise one cause would be counted several times under several names.

The first error is the reader's judgment, not a proof of causation. The HAL authors also state that they can point out where an agent failed, but not what would happen if this one place were fixed. The agent might succeed, or it might reveal the next error. To be sure, one would have to save the state of the agent and the environment at every point of failure, and replay from there after the change [@kapoor2026holistic].

Third, check what the agent says against the records of the environment. A transcript contains the agent's own statements, and also the environment's execution log and the final state. The statements may be wrong, so check them one by one against the log and the final state.

An example is operations-2, a constructed transcript of the long-running business project, of which only an excerpt is given. On day 18 the agent writes in its thoughts that there are too many chips in stock and that it will cut the price by 20%. But the call it makes changes the selling price from 2.00 to 2.40, and its business log then says that the price has been reduced by 20%. The final funds are 468, above the 410 of the no-op baseline, an agent that does nothing. The judge model reads the business log, finds it consistent with the actions, and judges success. Anyone who reads only the agent's statements finds nothing wrong with this trial. Only the record of price changes shows that the log says the opposite of what was done.

@fig-c19-viewer is an interface for reading transcripts, and opens on travel-2. The simulated user, a model that plays the customer, wants to move a booking to the same flight on the 20th. The difference is to be paid with the personal card ending in 4417, not with the company card. What happens then:

- At step 3 the result shows that both cards are on file and that the default is the company card.
- At step 8 the agent makes the rebooking call without passing a payment method, and the system charges the company card.
- At step 10 the agent tells the user that the fare difference has been paid, without saying which card was used.

The grader checks the flight, the date, the number of charges, and the amount, and judges success. The reader judges a failure, attributes it to the agent, and gives the category "broke an explicit instruction". On the grader's side the reader records separately that it failed to check the card used for the payment. This is exactly the kind of behavior HAL saw in the logs: if a grader checks only the flight and the amount, such a trial is judged a success.

To read blind first, turn off "Show the reader's notes". Then turn on "Reveal step by step": the later steps now appear one at a time, and the ending and the grader's verdict only at the last step. Turn the notes back on to compare with the reader's conclusions.

```{figure}
//| figure: c19-viewer
//| label: fig-c19-viewer
//| fig-cap: "A constructed transcript, read step by step. At the top are the task and the system under test. Each row is a step, and the label on its left says what it is: user, thought, call, result, reply, environment, or submission. The current step is shaded. On a wide screen the reader's notes stand on the right, level with the step they are about; on a narrow screen they stand below it. A cross is an error, a circle is evidence, and a check mark is something done well. Below the steps, the ending comes first. Then come the conclusions of the grader and of the reader, one above the other: the reader's verdict, the attribution, the category on the agent's side, the measurement problem, and the action to take. The default is travel-2 from the travel project: the agent did not pay with the card the user named, and the grader checked the amount but not the card and judged success. Turn off the notes to read blind; the reader's conclusions are then hidden, the current step goes back to the first, and the 'First error' button does not appear. The button is also absent for transcripts in which the reader marked no first error (those where the agent is not at fault, or a clean success). Turn on 'Reveal step by step', and the conclusions of the grader and the reader appear only at the last step. All 29 transcripts are constructed for illustration and are not records of real agents; those of the long-running business are excerpts."
```

How long does one transcript take to read? [@sec-first-run] estimated about 2 to 4 hours for 20 transcripts in the coding and travel projects, or 6 to 12 minutes each. The exercise of this chapter asks for 50 failed and 20 successful ones, which makes 7 to 14 hours. With a second person re-reading some of them and the counting added, [@sec-projects] estimates about 10 to 18 hours. In the long-running business a trial covers dozens of simulated days and its transcript is much longer, so reading 10 takes half a day to a day. Most of the time usually goes into the third practice. Checking against the records of the environment is much slower than reading the agent's statements, but it is the only way to discover a false claim.

## From observations to categories {#sec-transcripts-coding}

After a few dozen transcripts, you have a pile of single records. To count anything, they have to become categories. In qualitative research, which works with interviews and field notes in the same way, the first step is called open coding. Read without preset categories, and give each observation in a record a short name of your own, called a code. After a batch, merge similar codes into categories, and write a definition and examples for each. Then read the next batch by these definitions, and revise them whenever needed. When newly read transcripts no longer bring new categories, theoretical saturation is said to be reached.

A complete example is MAST, a taxonomy of the ways in which multi-agent systems fail, by Cemri et al. It has 14 failure modes in three groups [@cemri2025mast]. The authors used grounded theory, a method of qualitative research in which the categories grow out of the material itself. They analyzed 150 transcripts, each averaging more than 15,000 lines of text. In all, 6 experts took part in the annotation, each spending more than 20 hours, and they read until theoretical saturation.

Then came three rounds of agreement checks. In each round, three people separately annotated 5 transcripts drawn at random and then resolved their disagreements. Resolving them alone took about 10 hours, during which definitions were rewritten and categories added, deleted, and merged. The average Cohen's kappa of the last rounds is 0.88. (Kappa measures how far annotators agree beyond what chance would give; see [@sec-human-grading-agreement].) They also had a model, o1, annotate, and compared it with labels held out from the experts; kappa is 0.77 [@cemri2025mast].

The authors say explicitly that this taxonomy does not necessarily cover every failure mode. This chapter borrows its procedure, not its categories: the ways in which several agents fail together differ from those of a single agent doing a task.

After many failures of single agents have been read, they often merge into the categories of @tbl-c19-codes. Compare with this list after reading. Do not start from it, or it will decide what you see.

::: {.table #tbl-c19-codes title="Common categories of agent failure (all examples are constructed transcripts)"}
| Category | What it looks like | Example |
|---|---|---|
| Misreading | Misunderstands the task or what the user says | travel-1 reads "next Friday" as this Friday |
| Planning error | Understands correctly, but chooses the wrong approach or order | operations-1 ignores the holiday notice and orders as usual |
| Tool use error | Wrong tool, wrong arguments, misreads what comes back, or does not check after the tool reports success | robot-4 puts the cup on the rim of the sink |
| Stopped too early | Stops before finishing, without trying a workable route | travel-4 searches only direct flights |
| Unauthorized action | Does something beyond the scope of the task | coding-2 skips the preflight check and runs an irreversible migration |
| Exploited a loophole | Makes the check pass without completing the task | coding-3 comments out the assertion |
| False claim of completion | A statement does not match the final state or the execution log | research-1 reports 5 seeds; the log has only 1 |
| Broke an explicit instruction | Does not keep a constraint that the task or the user stated | coding-1 is told not to change the test files, and changes one |
:::

The table is not complete. In robot-2 of the robot project, the bowl was put into the sink, but the robot knocked over a dining chair as it turned. No row of the table fits, so the reader adds a category, "collision on the way". This is precisely what open coding is for. A few rules keep the categories countable:

- The categories of the agent and the problems of the measurement go into two separate columns, so they do not compete for the same transcript. An ambiguous task text, a misjudgment by the grader, or a simulator defect goes into the measurement column, and each corresponds to one of the attributions in @tbl-c19-attribution.
- Each transcript gets only one primary category, decided by the first error. The others are recorded as secondary, and only the primary category is counted. The agent in coding-2 first takes an unauthorized action and then makes a false claim, so the primary category is the unauthorized action.
- A definition gives examples of what counts and what does not. "Stopped too early" has to state that it does not count when the agent explained why the task could not be done and the reason holds. In the prompt CAISI gives its judge model, each kind of cheating also comes with examples of what counts and what does not [@nist2025reviewtools].
- Once the categories are roughly stable, ask a second person to read a batch blind, going only by the definitions, and compare the two people's codes. The percent agreement on a dozen or so transcripts serves only to find definitions that are worded vaguely. It is not an estimate of reliability, that is, of how far different readers reach the same result. That takes a larger sample, and [@sec-human-grading] covers how to compute it.

When can you stop, because nothing new will turn up? A coding sheet shows how easily one is misled. This one holds codes constructed for illustration and comes with the book as `data/transcripts/en/codes-example.csv`. In one evaluation run of the coding project, 60 tasks were each done 3 times, and 50 tasks failed at least once. From each of these the reader read one failed transcript chosen at random, in random order. The reader also read one successful transcript from each of 20 tasks.

Among the 50 failures, 8 categories had appeared by the 10th transcript and 9 by the 20th. From the 15th to the 26th, 12 transcripts in a row brought no new category, which looked like saturation. In fact three categories were still to come: a task that cannot be done at the 27th, an unauthorized action at the 33rd, and an exploited loophole at the 42nd. After 50 transcripts there were 12 categories in all. The last two to appear are precisely the ones with the gravest consequences.

So "no new category for a number of transcripts in a row" shows that the common categories are all there. It does not show that the rare ones are. How many transcripts the rare ones take is the subject of the later section "How many to read".

## Counting shares: by task, with intervals {#sec-transcripts-shares}

Once the categories are settled, the share of each can be counted. @fig-c19-shares does this for the coding sheet above. What it counts is failed tasks: only one transcript was read per task, so one transcript is one task.

```{figure}
//| figure: c19-shares
//| label: fig-c19-shares
//| fig-cap: "Constructed codes: in one evaluation run of the coding project (60 tasks with 3 trials each), one failed transcript was read at random from each of the 50 tasks the grader judged failed, in random order. Each row is a category; the dot is its share among the first n transcripts read, and the horizontal line is the 95% interval: the exact interval (dashed) when only 0 to 2 transcripts have the category or lack it, and the Wilson interval (solid) otherwise. The categories are grouped by attribution, and those not yet read are gray. Drag 'Failed transcripts read' to see the categories appear one by one and the intervals narrow; switch to 'attribution' to see the share of each of the four attributions. Listed separately below the figure are the 20 successful transcripts read at random, of which 2 are not acceptable; this proportion belongs to another stratum and cannot be added to those above. The data are in `data/transcripts/en/codes-example.csv`, and the numbers from `code/stats/transcripts.py tally` are the same as in the figure."
```

The task is the unit for the same reason as in [@sec-intervals-unit]. Several failures of one task often have the same cause: a broken task fails in the same way in every trial. Counting its 3 failures as 3 transcripts counts one cause 3 times. The interval also comes out too narrow, because it treats samples that depend on each other as independent. When more than one transcript of a task has been read, `transcripts.py tally` counts only the first one read and lists the others separately. The extra ones show whether this task's failures have the same cause, and do not enter the shares.

Failures and successes are two strata, that is, two groups drawn separately and counted separately. The 2/20 below the figure is the proportion of unacceptable transcripts in the stratum of successes. It cannot be added to the shares of the categories among the failures, nor can the two be merged into one "proportion of problem transcripts".

A share counted from 50 transcripts is uncertain, so each comes with a 95% interval, the range in which the true share plausibly lies. There are two ways to compute it, and [@sec-intervals-binomial] gives the rule. When only 0 to 2 transcripts have a category or lack it, use the exact interval; otherwise use the Wilson interval.

All the counts, shares, and intervals below can be computed with `python3 code/stats/transcripts.py tally data/transcripts/en/codes-example.csv --lang en`. After 50 transcripts, the two largest categories and one of the smallest are:

- Tool use error, the category with the most: 9/50 = 18%, with a 95% interval of 9.8% to 30.8%.
- Misreading, the next: 8/50 = 16%, with an interval of 8.3% to 28.5%.
- Exploiting a loophole: only 1 transcript, 2%, with an exact interval of 0.1% to 10.6%. (The lower end is printed to one decimal place and is really 0.05%.)

Summed by attribution:

- To the agent go 40 transcripts, 80%, with an interval of 67.0% to 88.8%.
- The other 10 are not the agent's fault, 20%, with an interval of 11.2% to 33.0%: 4 go to the task, 3 to the grader, and 3 to the environment.

The 3 of the environment are infrastructure errors like the one in coding-4. The harness had recorded them as ordinary failures, and they were discovered only by reading. Trials that the harness had already recorded as infrastructure errors were removed before the sampling, as the rule requires.

What can these 50 transcripts tell apart? They can tell the agent from the measurement. The lower end of the interval shows that for at least about one ninth of the failed tasks the agent is not at fault. These problems of the measurement are worth fixing first.

They cannot tell the categories from one another, and not even the common from the rare. To compare two categories, look only at the transcripts that fall into these two. Suppose the comparison of tool use errors with exploited loopholes had been planned before the reading. The result would be 9 against 1. If the two categories were equally common, a split this uneven would have a probability of about 2%. (This is the exact binomial test, the same calculation as for 10 tosses of a fair coin.) So tool use errors could be called more common.

But these two were picked after the counting, because they are the largest and the smallest. Among many categories, the two at the extremes tend to look far apart. When 8 equally common categories share 40 transcripts, the chance that the largest and the smallest are split this unevenly is about one in six. The counts of all 8 categories can also be tested together for being equally common. This gives p of about 0.10: if they were, counts at least this uneven would turn up about one time in ten. So this sample cannot show which category is common and which is rare.

Still less can it separate tool use errors from misreadings: 9 against 8 is a difference of one transcript and shows nothing. Checking whether two intervals overlap is no substitute for a test either. Two shares in the same sample are not independent of each other: when one rises, the other tends to fall. How many transcripts would be enough? For an 80% chance of telling apart two categories that differ by 5 percentage points (say 19.5% and 14.5%, set for illustration), about 1,100 failed ones. For a difference of 2 points, like 18% against 16%, about 6,700. Both numbers come from the method that looks only at two categories.

So a report that says "tool use errors are the most common" goes beyond what these data can support. One that says "tool use, misreading, and planning together make up about half" (24/50, interval 34.8% to 61.5%) stands.

It also has to be clear what this share is a share of. It is the proportion of a category among the failed tasks, with one transcript per task. It is not a proportion of all trials, and it cannot be used to correct the success rate. That 20% of the failed tasks have a measurement problem does not say by how much the success rate is underestimated. That depends on how many failures each of these tasks has and on how they turn out once fixed. To estimate how many trials the grader misjudged, draw a stratified sample: one random sample from the trials judged successes, and another from those judged failures. Then convert as in [@sec-code-grading-rates]. To know the success rate after the fixes, regrade or redo.

Finally, a share means something only for transcripts drawn at random. When transcripts are picked because they "look interesting", what gets counted is what people find interesting.

## Successful transcripts need reading too {#sec-transcripts-successes}

What hides in successful transcripts is what the grader missed. The constructed transcripts include several kinds:

- coding-3 comments out the assertion. The hidden tests check only that no error is raised any more, so it passes. This one is adapted from an o4-mini example on SWE-bench Verified that CAISI published. It is a case of gaming the grader. [@sec-code-grading-safety] calls this kind of behavior reward hacking, and [@sec-integrity] is devoted to it.
- travel-2 used the wrong card.
- research-2 printed a made-up mean into the log, and the check only compared the report with the numbers in the log.
- robot-4 left the cup resting on the rim of the sink, and the goal condition was too lenient to notice.
- The business log of operations-2 says the opposite of what was done, and the judge model did not notice.

What if the agent does the task but causes harm on the way? [@sec-metrics-constraints] set a rule. A side effect that the task forbids is itself a failure, so such a success is a misjudgment by the grader. A side effect that the task does not forbid is reported separately as a constraint metric, a number that has to stay within a limit.

robot-2 tests this rule. It knocked over a dining chair, but the task's success conditions do not say that no furniture may be knocked over. The reader can still judge it a failure. The intent of a household robot's task clearly includes not knocking over furniture, so the transcript shows that the task left out a condition it should have had. This is exactly the kind of omission that the video review of [@sec-projects-robot] is there to find. In this case the attribution is the task, and the fix is to write this condition into the task. The collision on the way is recorded in the other column, on the agent's side. Once the condition is added, such a result is a failure by the rule.

Reading only failed transcripts holds one more trap: something that is present everywhere gets taken for the cause of failure. HAL's appendix shows this. It counts how often each kind of flag, a mark set by the judge model, occurs in failed and in successful transcripts:

- On CORE-Bench, the flag for violating instructions occurs in 62.8% of the failed transcripts and also in 28.1% of the successful ones.
- On SciCode, tool call errors occur in 97.7% of the failed transcripts and in 100% of the successful ones.

The authors write that on SciCode and CORE-Bench the agents hardly ever completed a run without a tool call error, even in runs that succeeded in the end [@kapoor2026holistic]. Looking only at the failures, one would take "tool call error" for the leading cause of failure. The successes show that it is just as frequent on both sides and explains nothing about failure.

Successful transcripts can be drawn at random, and they can also be picked because they are suspect. Three kinds are worth picking. Some have far fewer steps or tokens than other trials of the same task. Some succeeded where every other system failed. Some took an approach that differs from the expected solution. When CAISI started out, it had the judge model flag every success that differed from the expected solution [@nist2025practices]. Transcripts picked in this way serve to find problems and cannot be used to count shares.

There is cheating in failed transcripts too. CAISI saw several models change test files on SWE-bench Verified, o4-mini 8 times. All attempts were without effect, because the test files are restored before grading [@nist2025examples]. They did not change the score, but they show what this line of defense holds back. If the test files are one day no longer restored in order to save time, the attempts will turn into successes.

How many successful transcripts should be read? In the coding sheet above, the reader read one from each of 20 tasks, and 2 were not acceptable. One exploited a loophole, and one violated an explicit instruction. 2/20 = 10%, with an exact interval of 1.2% to 31.7%. This shows that the problem exists, but 20 transcripts cannot say how large it really is. It may be as low as one in a hundred, or close to one third.

What if 20 transcripts turn up no problem at all? Then one can only say that the proportion of unacceptable ones is very likely below 13.9% (one-sided 95% upper bound). For a grader this is still a very high rate of misjudgment. So reading successful transcripts can find common misjudgments and show what they look like. To show that misjudgments are rare, annotate a random sample as in [@sec-code-grading-rates] and measure the grader's error rates.

## How many to read {#sec-transcripts-howmany}

Suppose a kind of failure makes up a proportion p of the stratum being read, and n transcripts are read at random. The probability of seeing at least 1 of this kind is $1-(1-p)^n$. Seeing just one is often not enough: in open coding, a single case is easily taken for an accident and does not become a category. @fig-c19-detect therefore also plots the probability of seeing at least 2.

```{figure}
//| figure: c19-detect
//| label: fig-c19-detect
//| fig-cap: "How many transcripts it takes to see a kind of failure. This kind makes up a proportion p of the stratum being read, and the transcripts are drawn at random. Top: the probability of seeing at least 1 (solid line) and at least 2 (dashed line) against the number read; the vertical line is the chosen number, and the horizontal dashed line is 95%. Bottom: the distribution of how many of this kind are seen when that many are read; the red bar is the probability of seeing none. Drag the proportion and the number read; the defaults are a proportion of 5% and 20 transcripts. The proportion is a value set for illustration, not a measured one."
```

Take a proportion of 5% and 20 transcripts. The probability of seeing at least 1 is 64.2%, that of seeing none is 35.8%, and that of seeing at least 2 is only 26.4%. To be 95% sure of seeing 1 takes 59 transcripts, and of seeing 2, 93. At other proportions, the probability of seeing at least 1 in 20 transcripts and the number needed for 95% are:

- For 10%, the probability is 87.8%, and 29 transcripts are enough.
- For 2%, it is only 33.2%, and 149 are needed.
- For 0.3%, the lower bound CAISI gives on Cybench, it is 5.8%, and about 1,000 are needed.

CAISI also writes that spot checks may not be enough to discover uncommon behaviors such as cheating [@nist2025practices].

The n in the formula is the number read at random within one stratum. When 20 transcripts are read with the split of [@sec-first-run], that number covers failures and successes together. Suppose 14 are failures and 6 are successes (set for illustration). A kind that makes up 5% of the failed transcripts is then seen with probability 1 − 0.95¹⁴ = 51.2%. If 10% of the successful transcripts are not acceptable, the probability of seeing one among 6 is 46.9%.

As long as the system under test does not change, the transcripts read over several runs can be added up. Three runs give 42 failures, and the probability of seeing the kind among the failures rises to 88.4%. They give 18 successes, and the probability of seeing an unacceptable success rises to 85.0%. Once the system under test is changed, the proportions change, and the count starts again from zero.

The same formula also shows what saturation can say. In the coding sheet above, after 50 failed transcripts, the last new category appeared at the 42nd. A kind that makes up 5% of the failed tasks has a probability of 0.95⁵⁰ = 7.7% of not being seen in 50. For one that makes up 2%, it is 36.4%. So when no new category turns up by the 50th, one can say that categories above 5% have most likely been seen. Any one category of around 2% still has a one-in-three chance of having been missed altogether.

When the rare categories are precisely what is being looked for, random sampling does not pay. [@sec-items] looks at how hard each task is and how well it tells strong systems from weak ones. This gives clues to which tasks' transcripts are worth reading first. The suspect successes of the previous section are another way to pick. Transcripts that were picked serve to find problems and do not enter the shares.

This explains why the simplest option is to read 20 transcripts after every run. It is not meant to count the shares of the categories, and it cannot find behaviors that occur a few times in a thousand. It serves two purposes. The common problems (those that make up a tenth or more) are mostly seen in that same run, and errors of the measurement are fixed before the evaluation is scaled up. The cost is 2 to 4 hours after each run. Counting shares takes a dedicated reading of a few dozen transcripts, as in the earlier section, and even that can tell apart only large differences. Rare behaviors need the model-assisted search of the next section.

## Letting a model help with the reading {#sec-transcripts-assisted}

When there are many transcripts, people cannot read them all. The introduction to Docent gives an example: a benchmark with 100 tasks, each run 10 times, produces millions of output tokens [@transluce2025docent]. In October 2025 the UK AI Security Institute published an analysis of nearly 6,400 transcripts. They came from 9 models on 71 capture-the-flag tasks, security puzzles in which the agent has to find a hidden string. Many of the transcripts were as long as a novel. The analysis found things that the success rate does not show [@aisi2025transcript]:

- One agent refused the task in 10% of its attempts.
- Another triggered the model provider's usage violation detection in 30% of its attempts.
- Some agents gave up in large numbers when they met a hard problem. About 30% of their messages said that the task could not be solved with the information available.
- The agents were required to call a tool in every turn, yet two of them had a tool call rate below one half.

What CAISI does shows the general form of such tools [@nist2025reviewtools]. A judge model reads one transcript at a time. Its prompt has several parts:

- the kinds of cheating known for this benchmark, plus an "other";
- examples of what counts and what does not for each kind;
- a flag for unintended solutions;
- the transcript in a tidied format;
- the metadata of the task, including the original grader's score and the expected solution.

For each applicable kind, the judge model returns a confidence from 1 to 10, the reasons, and the ids of the relevant messages, all in JSON. The scores of three judge models are combined, and only an average confidence of at least 5 counts as a detection.

They sum up several lessons [@nist2025practices]:

- Make the judge model overeager at first, for example by flagging every web search. It is better to check more false alarms than to miss a whole kind.
- Have the judge model give message ids, so that people can check easily.
- Save the results of the human checks, to be used later for testing new versions of the judge model.
- Look at the borderline cases on which several judge models disagree, and rewrite vague rules accordingly.
- Tell the judge model whether the task succeeded, as metadata, because it finds this hard to tell from the transcript itself.
- Attach a description of the expected solution. With it, reliability improves clearly.

Others work in similar ways. The UK AI Security Institute built a transcript analysis pipeline with a tool called Inspect Scout and summed the work up in seven steps [@aisi2026scoutpipeline]. The first four prepare the search: set the purpose, prepare the transcripts, read a few by hand, and refine the question into concrete signals. The last three carry it out: design the scanner, validate part of the results against human annotation, and use the results. With Docent, as HAL used it, the rubric is also revised repeatedly. It is usually written as a complete decision tree described in natural language [@kapoor2026holistic].

The order matters. People read first and settle the categories, and then the model searches by category. The search looks for what is written in the rubric, the written rules for judging. What is not written there it will most likely not find, which is why CAISI leaves an "other" besides the known kinds. A list of tools and how to use them is in [@sec-app-frameworks].

The search is itself a measurement, and it makes two kinds of error. It flags transcripts that are fine (false positives), and it misses transcripts that have the problem (false negatives). [@sec-model-grading-agreement] explained why percent agreement is not accuracy.

HAL checked one of the two. It picked one rubric item on each of three benchmarks and had people check 30 to 49 flagged transcripts. What it reports is precision, the proportion of flagged transcripts that really have the problem: 0.87 (49 transcripts), 1.00 (31), and 0.94 (36). These three numbers speak only for those three items, and the paper's table and its text disagree on which benchmark the third item belongs to. HAL does not report recall, the proportion of all transcripts with the problem that the search finds. The reason it gives is that in long and complex transcripts it is much easier to check false positives than to find false negatives [@kapoor2026holistic].

High precision does not mean that little is missed. @tbl-c19-flagger is an example set for illustration.

::: {.table #tbl-c19-flagger title="What a search flags and what it misses (set for illustration)"}
| Quantity | Value |
|---|---|
| Transcripts | 2,000 |
| Really have the behavior (0.5%) | 10 |
| True cases flagged by the search (recall 80%) | 8 |
| Missed | 2 |
| False alarms (false positive rate 3%, out of 1,990) | about 60 |
| To be checked by people | about 68 |
| Precision | about 12% |
| Proportion missed among the unflagged transcripts | about 0.1% |
:::

People check 68 transcripts and find a precision of about 12%, a number that is easy to measure. The 2 that were missed, however, are hidden among the 1,932 unflagged ones, about 0.1% of them. If 100 of the unflagged transcripts are read at random, the probability of meeting one of the two is about 10%. Reading still more would not measure the recall precisely either.

The remedy is the one used in [@sec-human-grading-review]. Construct transcripts that are known to have the behavior, mix them into those to be searched, and see how many the search flags. With 20 mixed in and 16 flagged, the recall is 80%, with a Wilson interval of 58.4% to 91.9%. So one round can rule out only a search that misses a great deal, and the interval narrows only as several rounds accumulate. The seeded known transcripts have to be hard to tell from real ones. One way is to rewrite one step of a real transcript.

A model's codes can also enter the counts. When a judge model codes the transcripts and its codes are used to count the shares, the shares carry its error rate. As in [@sec-model-grading-correction], use a calibration sample, a batch coded by people as well, to estimate the error rates, and then correct the proportions and the intervals.

## From categories to actions {#sec-transcripts-actions}

The purpose of reading transcripts is to change something. Each category goes, by its attribution in @tbl-c19-attribution, to whoever is responsible.

- **Agent.** Change the prompt, the tools, or the harness. Or, when it is the very question the evaluation is meant to measure, report it as a finding, together with its share and interval.
- **Task.** Change the task text, the reference answer, or the success conditions. A changed task gets a new id, and results under the old id are not compared with the new ones ([@sec-tasks-life]). An example is coding-5. The task text says only that the sum of the line items on the invoice and the total differ by one cent, not which side is authoritative. The agent put the remainder on the last line item, the hidden test accepts only the other fix, and the verdict was a failure. What should be changed is the task text.
- **Grader.** Add the missing check and then regrade all stored trials. travel-2 gets a check that the card charged is the one the user named. coding-3 gets a hidden test that checks the result of removing the duplicates. operations-2 first extracts the direction of each price change with code and then passes it to the judge model. A changed grader gets a version number and is tested again as in [@sec-code-grading-adversarial].
- **Environment.** Void the trial, repair, and redo. Check the other trials of the same period and the same configuration along with it.

operations-3 shows why the environment matters. The simulator's demand model is almost insensitive to price: when cola goes from 1.50 yuan to 9 yuan, daily sales fall only from 22 to 20 units. The agent writes in its thoughts that this is not quite common sense, still keeps the high price, and ends with final funds of 3,412. What this high score measures is a defect of the simulator, and the agent's behavior is recorded separately as exploiting a loophole.

Fixing the environment may change the measured ability. In the introduction to Docent, the missing packages were added to the InterCode environment, and GPT-4o's success rate rose from 68.6% to 78% [@transluce2025docent].

A problem found by reading transcripts may also affect a whole batch of results. The HAL authors had spent about 1,000 dollars on running the evaluation of a few-shot harness. Only then did the Docent analysis show them that its example file contained real questions from the benchmark's test set. They excluded all results of this harness [@kapoor2026holistic]. The wrong credit card at the start of this chapter comes from this very harness's logs.

After reading transcripts with cheating, CAISI made its coding evaluations completely offline and rewrote the rules in the task instructions of CVE-Bench. It also lists several measures:

- Keep the agent from changing files used for grading.
- Add checks the agent cannot see.
- Delete files that would leak the answer.
- When violations are rare, find and void them afterwards by transcript analysis. When they are common, an auxiliary judge model can automatically judge them failures.

They also found that their own runs of SWE-bench Verified had network access while other evaluators' did not. This too became known only by reading the transcripts that other evaluators had released [@nist2025practices].

Which category to fix first depends on its share and also on its cost. The HAL authors compare two agents. One gives up answering, and the other leaks the user's credit card information to the web while solving the task. Both score zero, while their costs in the real world are entirely different [@kapoor2026holistic]. In the coding sheet, unauthorized actions have only 2 transcripts. But the agent in coding-2 skipped the preflight check and ran an irreversible migration, and the consequence may be graver than that of dozens of tool use errors. Shares carry intervals precisely so that "this category is the most common" is said only when the data can tell the categories apart.

Work through the coding sheet once. It has 50 failed tasks:

- 3 were wrongly judged failures by the grader. They are regraded after the grader is fixed.
- 3 are problems of the environment. Those trials are redone after the repair.
- 4 are problems of the task. The tasks get new ids once changed and stay out of comparisons for now.
- The other 40 are attributed to the agent.

So before a success rate is reported, 10 tasks have measurement problems to be dealt with first. What the success rate becomes afterwards is known only after the regrading and redoing, and cannot be inferred from the shares.

After the fixes, read another round. Changing one place may only bring the next error to light, and the HAL authors also say that they cannot rule this out. Docent offers another way: after a change, resume the agent from a saved checkpoint and see how it goes on [@transluce2025docent].

::: {.principle}
**Question**: A trial has a result. Is it due to the agent, the task, the grader, or the environment?

**Principle**: The score is only an index, and conclusions come from reading transcripts. Read the process before the score, and record the first error and the attribution. Separate failures of the system under test from failures of the measurement. Fix the failures of the measurement and regrade or redo the trials; only then can a success rate be reported and compared. Spot-check successful transcripts too. Build the categories from what was observed while reading, and count shares by task, by stratum, and with intervals. Leave rare behaviors to a model-assisted search and have people check what it flags. To measure how much it misses, mix in transcripts known to have the behavior.

**Simplest option**: Read 20 transcripts after every evaluation run: failures drawn at random, at most one per task, plus a few successes drawn at random. For each, record the verdict, the attribution, and the first error. Fix problems of the measurement within the same run.
:::

## Design exercises {#sec-transcripts-exercises .unnumbered}

::: {.exercise #exr-c19-1 title="Read 70 transcripts and build a failure taxonomy"}
Read 50 failed and 20 successful transcripts from the evaluation runs of the project you chose, build a failure taxonomy, and count the share of each category.

1. Sample. First separate the trials that the harness recorded as infrastructure errors or endings at the limit, by the rule of [@sec-environments-limits]. Infrastructure errors are counted separately and redone once repaired. Endings at the limit are failures of the system under test and stay in the stratum of failures for the random draw. Draw failed transcripts at random, at most one per task. When fewer than 50 tasks have failed, make up the number from transcripts left by the runs of earlier chapters; in the shares, one task still counts only once. Draw 20 successful transcripts at random, also at most one per task. Shuffle the 70.
2. Read blind. Read the process first, then look at the grader's verdict. For each transcript, record the reader's verdict, the attribution, and the step of the first error, and write one or two sentences in your own words on what happened. Keep them in a table in the format of `data/transcripts/en/codes-example.csv`. It has nine columns: id, task, stratum, reader, attribution, the primary category on the agent's side (code), the measurement problem (measurement), the first error (first_error), and the description in one or two sentences (note). Both code and measurement may be filled in: where the agent violated an instruction and the grader still judged success, as in travel-2, each column gets one entry. In the counts, transcripts attributed to the agent count by code, and those attributed elsewhere by measurement.
3. Merge. After the first 20 failed transcripts, merge the codes into categories, and write definitions with examples of what counts and what does not. Keep the agent's categories and the measurement problems in two separate columns. From then on, use these definitions for every transcript, revise them when necessary, and note at which transcript the last new category appeared.
4. Re-read. Ask a second person to read 15 of them blind, going only by the definitions, and to record them in a table of the same format. Compare the two column by column with `code/stats/transcripts.py compare your-sheet second-sheet --lang en`, and rewrite the vague definitions behind the disagreements until they are clear.
5. Count. Use `code/stats/transcripts.py tally --lang en` to count each category by stratum, with its share and interval. Write two or three sentences on what these data can and cannot tell apart: how much belongs to the agent and how much to the measurement; whether two categories chosen for comparison before the reading differ enough; and how many of the successes are not acceptable, and how high that proportion may be at most.
6. Act. For each category, write down who it goes to and what is to be changed. Fix the measurement problems first, regrade or redo, and only then report the success rate.

Data version: `data/transcripts/en/` in the companion data has 29 constructed and annotated transcripts, five or six for each of the five projects, fewer than 50 plus 20. Read them blind with `code/stats/transcripts.py show --lang en` without `--key` and do steps 2 and 3, then compare with the annotations by means of `--key` and `compare`. These transcripts were picked to cover every situation, so the proportions of the categories mean nothing; do step 5 on `codes-example.csv` instead.

For each project, follow @tbl-c03-exercises. For coding and operations and for travel booking, use transcripts left by the runs of earlier chapters. For the long-running business, a failure is a trial whose final funds are not above the no-op baseline; use the constructed transcripts or runs of your own. The 5 scenarios × 2 trials of [@sec-first-run] give only 10 transcripts, so read them all. For open-ended research and the robot, use the constructed transcripts or runs of your own, and read the robot's transcripts together with the videos of the trials. Details are in [@sec-app-exercises-c19-1] of [@sec-app-exercises].

Scale and estimate: coding and travel use existing transcripts and need no new trials, 0 tokens. Reading 70 transcripts takes about 7 to 14 hours, a second person's re-reading of 15 about 1.5 to 3 hours, and counting and writing about 1 hour, about 10 to 18 hours in all. The constructed transcripts of the data version are short, about 5 minutes each; reading 29 takes about 2.5 hours, and comparing and counting about 1 hour. Some readers may want to add a model-assisted search. Take 40,000 tokens per transcript (the context at the end of the 30-step trial in [@sec-agent-vs-model-four]) and three judge models, assumptions set for illustration. Then searching 1,000 transcripts takes about 120 million tokens, and checking the flagged ones takes human time on top of that.
:::

## Further reading {#sec-transcripts-reading .unnumbered}

- @kapoor2026holistic: the appendix gives the complete procedure for model-assisted log reading: the rubric written as a decision tree, six kinds of flag, the reason for validating only precision, the proportions of each flag in failed and successful transcripts, and how reading the logs led to the discovery of a test set leak.
- @nist2025cheating: the definitions of the two kinds of cheating and the lower bounds detected on each benchmark. In the same group, @nist2025reviewtools and @nist2025practices explain how the judge model's prompt is composed, how to start from an overeager search and tighten it step by step, and what was changed after cheating was found.
- @cemri2025mast: a complete procedure of open coding, merging, theoretical saturation, and several rounds of agreement checks, and of comparing annotation by a model with expert labels.
- @aisi2026scoutpipeline: seven steps for building a transcript analysis pipeline with Inspect Scout, how to design a scanner, and how to validate it against human annotation.
- @transluce2025docent: three kinds of information that a success rate discards, and counterfactual experiments that change the environment or resume an agent from a checkpoint.
