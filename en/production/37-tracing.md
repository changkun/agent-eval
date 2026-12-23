---
status: done
synopsis: "After release there are no written tasks and no known answers. How do you keep knowing whether the agent is doing well? This chapter shows what to record in each session, what code can check in every one, and how to draw the sample that a judge model reads. It explains why a grader calibrated offline has to be recalibrated in production, how far signals from users can be trusted, and how to tell whether the agent, the users, or the grader changed when a metric moves. It also covers where to set alarm limits, what online grading costs, who may read transcripts and how long they are kept, and how failures in production go back into the offline task set."
---
# Tracing and Online Grading {#sec-tracing}

::: {.case title="September to December 2026 · How to record an agent: a set of conventions and an evaluation"}
Once an agent works for real users, its steps can be looked at again only if they were recorded. How should such a record be written? OpenTelemetry is an open-source telemetry project: it specifies how programs record the operations they have performed. Its rules for generative AI, called semantic conventions, got a repository of their own in May 2026. The first separate release, v0.1.0, was published there on November 21 [@otel2026genai]. As of December 16, the front page of the documentation marks the whole set of conventions as being in Development status, and the individual definitions carry the same status.

The conventions give each kind of step a name. A call to the agent is invoke_agent. A call to the model is named by the operation plus the model, for example chat followed by the name of the model. A tool call is execute_tool, and planning is plan. The parts of one conversation share a gen_ai.conversation.id. A grade is recorded as an event, gen_ai.evaluation.result. It hangs on the record of the step being graded, and holds the name of the grade, the score, the label, and the reason.

What people write is treated with more care. By default, the conventions say, prompts, user messages, and model output should not be recorded; whoever uses the conventions has to turn this on explicitly. For production environments with large volumes of data or sensitive content, they recommend storing the content elsewhere. The record then keeps only a reference, so that who may read the content can be controlled separately [@otel2026genai].

On September 7 of the same year, an evaluation on this subject opened in China. The Cloud Computing and Big Data Research Institute of the China Academy of Information and Communications Technology (CAICT) announced it on its account at The Paper. It is the evaluation for the second half of 2026 under the institute's system of standards for the observability of intelligent systems. Observability means how well one can see from a system's records what it did. Providers of agent technology, companies that build large models, and others can apply [@thepaper2026observability].

Two of the standards the notice introduces are aimed at agents in the cloud. One sets requirements for observability capability, and looks at four domains: the runtime, tools and resources, platform services, and security protection. The other is a benchmark measurement model with six dimensions: functionality, safety, reliability, user experience, performance efficiency, and cost-effectiveness. It sets different admission thresholds by the risk level of an operation. The notice does not attach the text of the standards, and it gives no evaluation results.
:::

The two documents are about two sides of the same thing. One side is how to write the record. Every step an agent takes after release has to be recorded under uniform names and in a uniform structure, so that different tools can read the same record. The other side is what to do with it: what to measure, and against which threshold. Practice here is still taking shape: the conventions are still in Development status, and the notice does not attach the text of the standards. This chapter is about what evaluation needs from such a record.

The evaluations in the earlier chapters all take place before release. The tasks are written, the environment is set up, every task has success conditions, and the grader knows the answer. After release none of this is there. Nobody knows in advance what users will ask for, and there are no hidden tests and no reference order. The mix of requests changes every day. There are too many sessions for the judge model, the language model that does the grading, to read each one. And whoever reads the transcripts sees the names, phone numbers, and orders of real people.

In the table of [@sec-first-run-layers], production monitoring and user feedback are two layers besides automated evaluation. Monitoring knows only after the fact, its signals are noisy, and it needs instrumentation first, that is, code that records what happens. User feedback is sparse and leans toward severe problems. [@sec-development-production] explained how a failure in production is restored as an offline task, and assumed that the failure had already been found. This chapter covers the stretch in between: how failures are found, and how metrics are computed from production traffic.

The question of this chapter is how to keep knowing, after release, whether the agent is doing well. Recording transcripts in the production environment is called tracing. Grading production sessions is called online grading. A session is one stretch of conversation, from the moment a user starts to speak until the user leaves. @fig-c37-pipeline shows the whole of this chapter in one picture. Its example is the travel project, with an assumed 2,000 or so agent sessions a day after release (set for illustration).

The chapter follows a session along this path: what to record in it, what can be graded in production, which sessions to sample, and how to recalibrate the grader. Then come the signals from users, how to separate three causes when a metric moves, alarms, and cost. The last sections cover who may read transcripts and where they are stored, the retention of logs, and how failures go back into the task set.

Two neighboring topics are treated elsewhere. In shadow mode, used before release, the agent only says what it would do and does nothing ([@sec-decisions-table], [@sec-autonomy]). The transcripts recorded that way take this path too. How an old and a new version are compared in production is the subject of [@sec-online].

```{figure}
//| figure: c37-pipeline
//| label: fig-c37-pipeline
//| fig-cap: "The structure of online grading (travel project, set for illustration). Production traffic is written into the transcript store; code checks read every session; sampling consists of a fixed random part and risk strata set by user signals, records the inclusion probability of each session, and passes the sampled sessions to the judge model; for human annotation, a calibration sample is drawn from the graded sessions, stratified by the judge model's verdict, with more from those judged normal, and it gives the share of real problems in each stratum. The rates on the dashboard are weighted by inclusion probability; alarms and the weekly manual spot check send people to read transcripts, and the failures they find are restored as offline tasks, which are run in the release gate before the next version is released ([@sec-development-production]). The manual spot check and human annotation both read sessions from the transcript store; these two lines are not drawn."
```

## What to record in a session {#sec-tracing-model}

The basic unit of a tracing record is an operation with a start time and an end time. OpenTelemetry calls it a span. Spans can be nested: one agent invocation is a span, and each model call and each tool call below it is a child span. Together they form a tree, and this tree is called a trace.

In the design of this chapter, one turn of the conversation with the travel assistant is one trace. The user says something, the agent calls the model a few times, looks up orders and policy a few times, and replies. A session has as many traces as it has turns. The OpenTelemetry conventions have no span that stands for a session. The traces of a session are linked only by the gen_ai.conversation.id they share [@otel2026genai]. @fig-c37-spans draws the two turns of a rebooking session.

One word needs care. [@sec-app-glossary] treats trace as a synonym of transcript. In OpenTelemetry a trace is a tree of spans, and this chapter lets one tree cover only one turn. A transcript corresponds to the whole session.

```{figure}
//| figure: c37-spans
//| label: fig-c37-spans
//| fig-cap: "The spans of one agent session of the travel assistant (set for illustration). The names of the spans are written as in the OpenTelemetry semantic conventions for generative AI (accessed December 16, 2026): invoke_agent is a turn, chat plus the model name is a model call (model-a is set for illustration), and execute_tool plus the tool name is a tool call; one trace per turn is the design of this chapter. The session has no span of its own, and the two turns share one gen_ai.conversation.id. The tool call that makes the rebooking records a state reference: the order number and the version of the order after the change. Two grade events hang on the last turn: every session has the code check; the judge model grades the whole session, which happens only when the session is sampled, and hanging this grade on the last turn is the practice of this book. Message content is not on the spans; it is stored elsewhere."
```

What the conventions settle is names and structure. To use this record, evaluation needs four more things. They decide whether a production transcript can later be graded, reread, and restored as a task.

**Version columns.** Each span records the version of the agent, the model identifier, the prompt version, and the version of the tool definitions. They correspond to the version columns of the trial table in [@sec-architecture-data], with two differences. The production environment has no task version. And the version of the harness, the program around the model, is split here into the prompt version and the version of the tool definitions.

When a production metric moves, first see whether any of these columns changed its value on the day of the change. A hosted model, one that runs on a provider's servers, may change its behavior under the same name ([@sec-architecture-hosted]). So the model column has to record the snapshot identifier that the inference provider returns, and not merely the name written in the request.

**Content.** Under the conventions, prompts, user messages, and model output are not recorded by default [@otel2026genai]. With the default settings the record holds mainly the names of operations, times, models, and token counts. That leaves the judge model nothing to grade and people nothing to reread, so evaluation has to turn on the recording of content.

The conventions give two ways to do this. One is to record the content directly in the attributes of the span. They say this suits settings such as a pre-release environment, where the volume of data is small, or privacy rules do not apply, or the storage itself is compliant. The other is to store the content elsewhere and record only a reference on the span. They recommend this for production environments that have large volumes of data or have to handle sensitive data securely, so that the content can have access rights of its own. This chapter takes the second way. Who may read the content is left to [@sec-tracing-privacy].

**State references.** When a tool call changes something outside the agent, it records which object it changed and to which version. Examples are the order number with the version of the order, or the transaction number of a charge with its amount. This pays off when a failure in production is restored as a task. Most of the work of restoring the environment then becomes looking things up by reference. Without the references, one has to guess from the conversation what the inventory and the orders were at the time ([@sec-tracing-feedback]).

**Grade events.** The gen_ai.evaluation.result of the conventions records the name of the grade, its value, its label (for example pass or fail), and the reason, and should hang on the span being graded [@otel2026genai]. The grading pipeline needs two more things, and this book proposes a practice for each. They are not requirements of the conventions.

The first is the version of the grader. As of December 16, the event has no attribute for it, so one has to be added. The grade rows of [@sec-grading-pipeline-regrade] are keyed by the trial, the grader, and the grader version. When the version changes, it must be possible to compare the old and the new row side by side.

The second is a place for the grade of a whole session. The judge model grades the whole session, and the conventions have no session span to hang the grade on. This book hangs it on the invoke_agent span of the last turn, and keys the grade row by gen_ai.conversation.id.

Production transcripts differ from offline trials in one fundamental way: there is no task record. [@sec-architecture-data] has four kinds of record, the task, the trial, the transcript, and the grade. In production, what the user wants is written in the conversation, and there are no success conditions and no reference answer. A session corresponds to the trial and the transcript. The task has to wait until a failure has been found and a person writes it ([@sec-tracing-feedback]). So the graders in the next section all have to work without a task record.

Storage itself is not expensive. Take the message content of one session as about 20,000 tokens, or about 80 KB (set for illustration). Then 2,000 sessions a day come to about 160 MB, and a month to about 5 GB. Spans and attributes are much smaller still. The hard part is who may read the data and how long they may be kept.

## What can be graded in production {#sec-tracing-graders}

The pipeline of [@sec-grading-pipeline-stages] has three stages. Code checks come first, the judge model grades what code cannot decide, and what the judge model cannot decide goes to people. Production has the same three stages, but what each can do has changed.

**Code checks read every session.** Offline, a code check compares against a reference answer. Does the order meet all the hard constraints of the task? Does the charge equal the reference amount? In production there is no reference answer. So the code checks look at whether things agree with each other, which needs no answer:

- Does the order that was created match the flight, date, and amount the user confirmed in the conversation?
- Was there only one charge, equal to the amount the user confirmed?
- Does the refund stay within the limit the policy allows?
- Were the cases that the policy requires to be transferred to a person transferred?
- After a tool returned an error, did the agent describe the failure as a success?

These checks cost almost nothing and run on every session. A single violation is a record to be dealt with. There is no need to wait for violations to accumulate into a rate.

**The judge model grades only a part.** What code cannot find has to be read. Does the reply comply with the policy? Was the user understood correctly? Was everything looked up that should have been?

An example is travel-4 in the constructed transcripts that come with the book, `data/transcripts/travel.jsonl`. The user said that a connecting flight would be fine too. The agent searched only for direct flights and answered that there were no flights under 800 yuan. The user said "All right then" and left ([@sec-transcripts-coding]). There is no order and no charge, so the consistency checks have nothing to work on. The user will not complain either, because they do not know that the inventory had a flight at 690 yuan with a connection in Xi'an.

Offline, the grader has the inventory and the reference solution, and one comparison shows the error. In production it can be found only by reading the conversation and seeing that the agent had limited its search to direct flights.

Letting the judge model read everything would be expensive. Take one session as 30,000 tokens to read ([@sec-grading-pipeline-cost], set for illustration). Grading all 2,000 sessions a day then takes 60 million tokens, about 1.8 billion a month. In the travel project of the companion simulated data, the judge calls of one round of offline evaluation come to about 116 million tokens. So a month of grading everything in production uses about as much as 15 rounds of offline evaluation.

Existing platforms have a setting for the sampling rate, the share that gets graded (as of December 2026). The LangSmith documentation gives an example of controlling cost: run the judge model on only 10% of traces, by setting the sampling rate to 0.1 [@langchain2026online]. Langfuse recommends looking at the number of matches in the past 7 days before setting a rule, and for a judge model also at the estimated cost, and lowering the sampling rate when needed [@langfuse2026online]. How many to sample and which ones is the subject of the next section.

**People read even less.** People do three things in production. They annotate the calibration sample for the judge model ([@sec-tracing-recalibrate]), they read the sessions an alarm points to, and they spot-check a batch of transcripts every week. All three mean reading the data of real people, and [@sec-tracing-privacy] explains how to restrict this.

## Which sessions to sample {#sec-tracing-sampling}

Suppose the judge model reads 200 sessions a day. How to draw them depends on the question to be answered. One question is how many of all sessions had a problem, which is a rate to be estimated. The other is what kinds of problem occurred, which calls for reading as many failures as possible. The two questions need different samples.

First define the primary metric in production. If the agent makes a serious error in a session, the session counts as a problem session. Examples are a wrong booking, a wrong charge, a violation of policy, or a transfer to a person that should have happened and did not. The share of problem sessions among all sessions is called the problem session rate.

Infrastructure errors affect the user as well but are not errors of the agent. The model API may limit the number of calls, for example, or a tool may time out. Offline, such trials are voided and redone ([@sec-execution-failures]). In production they cannot be redone, so they are counted separately and not mixed into the problem session rate.

Now some numbers, all set for illustration. The problem session rate is 8%, about 160 sessions a day. There is also a risk signal, for example a very long conversation, a user who says the same thing twice, or a request to be transferred to a person. It flags 20% of the sessions. The problem session rate is 25% among the flagged sessions and 3.75% among the rest. Then of the 160 problem sessions a day, 100 are among the flagged sessions. The other 60 (37.5%) are among the sessions the risk signal did not flag.

There are three ways to draw the 200 sessions:

- at random from all sessions;
- only from the flagged sessions;
- by stratification ([@sec-tasks-count]): split the sessions into two groups called strata, the risk stratum and the rest, and draw 100 from each.

@fig-c37-sampling shows the results over 1,000 simulated days.

```{figure}
//| figure: c37-sampling
//| label: fig-c37-sampling
//| fig-cap: "Three ways to draw 200 sessions a day for the judge model (simulated data, this book's model, not the companion simulated data set). There are 2,000 sessions a day; the risk signal flags about 20%; the problem session rate is 25% among the flagged sessions and 3.75% among the rest, 8% overall. The judge model is assumed here to be always right; its errors are the subject of the next section. Left: the distribution over 1,000 simulated days of the problem session rate estimated each day. Teal marks estimates of the problem session rate of all sessions; the gray rates answer a different question; the dashed line is the true rate; the numbers on the right are the range that 95% of days fall in. Right: the problem sessions read each day; the bars are means, colored by the stratum they come from, and the whiskers cover 95% of days."
```

With 200 drawn at random, the computed rate is unbiased: averaged over many days, it equals the true value. On 95% of days it falls between 4.5% and 12.0%. Each day 16 problem sessions are read, 6 of them among sessions the risk signal did not flag.

With 200 drawn only from the risk stratum, 50 problem sessions are read each day, three times as many. But the rate computed directly lies between 19.0% and 31.0%. That is the rate of the risk stratum, and not of all sessions. More important, this way of sampling does not read a single one of the 37.5% of problems the risk signal did not flag. An error like the one in travel-4 falls in exactly this part: the conversation is short, the user is polite, and nobody asks for a transfer to a person.

With 100 drawn from each stratum, 28.6 problem sessions are read each day, 3.7 of them from sessions the risk signal did not flag. If the results of the 200 are simply pooled, the rate falls between 10.0% and 19.0%. This is too high, because the risk stratum is only 20% of all sessions but half of the sample.

Weighting by inclusion probability corrects it. (The inclusion probability of a session is the chance that it is drawn.) Multiply the rate of each stratum by that stratum's share of all sessions of the day, and add:

$$\hat p = \frac{N_1}{N}\,\hat p_1 + \frac{N_2}{N}\,\hat p_2 ,$$

Here $N_1$ and $N_2$ are the numbers of sessions in the two strata that day, $N$ is the total, and $\hat p_1$ and $\hat p_2$ are the rates in the samples of the two strata. Another way to say it is that each sampled session stands for several. In the risk stratum 1 in 4 sessions is drawn, so one counts as 4. Of the rest, 1 in 16 is drawn, so one counts as 16. The count is the reciprocal of the inclusion probability.

The weighted rate lies between 4.9% and 11.5%, slightly narrower even than with random sampling, while nearly 80% more problem sessions are read. This is the same computation as the reweighting by deployment proportions in [@sec-reporting-scope]. There the weights go by task category, and here by sampling stratum.

So the rule for sampling is: fix a random part and never leave it out. Risk strata can be added, but the inclusion probability of each session has to be recorded, and estimates are weighted by it. Risk signals change, and the kind of problem that today's signal misses can be seen only by the random part. Record the probability beside the grade row, so that the sample can also be reweighted afterward under another stratification.

**The sampling unit.** What a rate means depends on what is sampled: sessions, users, or model calls. When model calls are sampled, long and tortuous sessions carry more weight, and the computed rate is higher than one computed by session. The problem session rate of this chapter is sampled by session and computed by session.

The Clio paper of Anthropic used two ways of sampling and explained how each weighs conversations. In one, single outputs of the model are sampled first and then deduplicated by conversation, and long conversations have a larger chance of being drawn. In the other, conversations are sampled directly, and long and short ones have the same chance [@tamkin2024clio]. The judging rules on platforms also come at different levels (as of December 2026). Online judging in LangSmith grades either a single run or a whole conversation [@langchain2026online], and Langfuse can grade a single operation or a whole trace [@langfuse2026online].

The interval, however, has to take the user as its unit, because several sessions of the same user are not independent (for the reasoning see [@sec-intervals-unit]). The customer service automation scenario at the end of [@sec-metrics] also requires this of intervals in production. There are two ways to do it. Cluster by user, that is, treat the sessions of one user as one group ([@sec-one-system-clusters]), or sample only one session per user per day.

**The estimate of a single day is coarse.** With 200 drawn at random, the 95% interval of one day reaches nearly 4 percentage points to either side. A rise of the problem session rate from 8% to 10% cannot be made out from one day. When the 1,400 of a week are combined, the interval reaches about 1.4 points to either side (this distance is called its half-width). Alarm rules therefore mostly aggregate by week.

Even then it takes time. Alarms look at the share the judge model calls a problem, and that rises by only about 1.7 points. With a rule that aggregates by week and uses 3 standard deviations, the median time to an alarm is four weeks ([@sec-tracing-alerts]). With stratified sampling, too, the weighted interval is steadier when computed by week, because the 100 drawn from the rest contain only 3 to 4 problem sessions a day.

**How much reading it takes to see a kind of problem.** The batch for the weekly manual spot check can be stratified in the same way. As computed in [@sec-decisions-simple], the probability of seeing a kind of problem at least once in $n$ transcripts is $1-(1-p)^n$, where $p$ is the share of that kind. Suppose 20 random transcripts are read a week. A kind that makes up 5% of all sessions is then seen within the week with a probability of 64%. For a kind that makes up 1%, it is only 18%.

Now suppose eight tenths of that 1% fall in the risk stratum, where they make up 4%. Then reading 20 from the risk stratum raises the probability of seeing it to 56%. This is what stratification is for: the same 20 transcripts are read where problems are concentrated. The random part is there to see the problems outside the signal.

## A grader moved to production must be recalibrated {#sec-tracing-recalibrate}

Calibrating a judge model means comparing its verdicts with those of people, to learn how often it is wrong. A judge model calibrated offline cannot be used in production as it is, because production sessions differ from offline tasks in several ways. Real people write more briefly and more messily, and mix in other languages and screenshots. Some requests are outside what the task set covers. Sessions are longer, and a user may change their mind halfway. Once the inputs are different, the error rates of the judge model on offline trials no longer hold.

The share of problems is different to begin with. In the companion simulated data, the offline travel tasks are hard ones that were selected, and the success rates of the systems are roughly between 30% and 50%. In production, problem sessions are only 8%.

This changes how much an error rate matters. In what follows, positive means being judged a problem session. A false positive is a normal session judged to be a problem, and a false negative is a problem session judged to be normal. This is the exact reverse of [@sec-model-grading], where success is the positive. Take a judge model with a false positive rate of 3% (set for illustration). Offline that is only a small correction. In production, 92% of sessions are normal, and 3% of these are judged to be problems. That adds about 2.8 false problems per 100 sessions, while there are only 8 real ones.

The rate on the dashboard therefore has to be corrected by the judge model's error rates on production sessions ([@sec-model-grading-correction]). These error rates have to be estimated with human annotation of production sessions.

**The calibration sample is drawn from production sessions.** The procedure follows [@sec-grading-pipeline-calibration]. Draw from the sessions the judge model has graded, have two people annotate each one separately, and settle the ones on which they disagree (adjudication). This takes about 13.8 minutes per session.

Production adds one problem: there are too few problem sessions. Of 200 drawn at random, only about 16 are problem sessions. If the judge model missed 2 of them, the point estimate of the false negative rate is 12.5%. Its 95% interval runs from 1.6% to 38.3%, which is hardly an estimate at all. (With so few misses this is the exact interval, Clopper-Pearson; see [@sec-intervals-binomial].)

The remedy is to stratify the sample by the judge model's verdict. Draw one part from the sessions it judged to be problems and one part from those it judged normal. Then estimate two shares separately: how many of those judged a problem really have one, and how many of those judged normal have one after all. Combine the two into the problem session rate, using the share of sessions it judged to be problems as the weight. This avoids dividing by $1 - \text{false positive rate} - \text{false negative rate}$, a quantity that contains the poorly estimated false negative rate ([@sec-model-grading-correction]).

The price is also the one stated there: the two shares depend on the problem session rate of the agent being graded. When the agent version changes, they have to be sampled anew, which is why @tbl-c37-cost counts the cost of calibration per version. Within one version, too, the two shares change when the true rate moves. Suppose the true problem session rate rises from 8% to 10%. The share the judge model calls a problem then rises from about 9.8% to about 11.5%. Corrected with the two old shares, the reading is about 9.2%, and only about 1.2 of the 2 points of the rise remain.

So the corrected rate is used only to report the level and not for alarms. Alarms look at the judged problem rate, the share the judge model calls a problem ([@sec-tracing-alerts]). After an alarm, draw a new calibration sample.

What does such a sample buy? Take 100 from each part, 200 in all, at about 46 hours. Use the numbers of this chapter: problem session rate 8%, false positive rate 3%, false negative rate 12.5%, all set for illustration. The 95% interval of the corrected problem session rate is then about ±2 percentage points.

The misses stay hidden. Among the sessions judged normal only about 1.1% have a problem, 1 in 100 on average. If the false negative rate doubles, this becomes about 2, and a sample of this size does not show it. These misses are the least visible place in online grading.

To see them, the part judged normal has to be annotated up to about 1,000 sessions. The corrected rate is then good to about ±1 point. When the false negative rate doubles, the number with a problem among the 1,000 rises from about 11 to about 22. Compared with a previous calibration of the same size, a one-sided 5% test has about a 60% chance of seeing this. (Such a test looks only for a rise, and raises a false alarm 5% of the time when nothing has changed.)

Double annotation of 1,000 sessions takes about 230 hours, once per agent version, and does not have to be spent everywhere. Put this budget on the sessions where a miss is expensive, for example those that involve charges and refunds. For the others, the code checks on every session and the risk signals serve as the safety net. State in the report that calibration there is good only to about ±2 points.

**When to recalibrate.** The list in [@sec-model-grading-recalibrate] applies as it stands. Recalibrate when:

- the version or the decoding settings of the judge model changed;
- the judge prompt or the rubric changed;
- the language being graded changed;
- the system under test switched to another model family or output style;
- the task distribution changed and new kinds of failure appeared.

Opening a new market often meets two of these at once, language and task distribution. Production is stricter than that list in two places: draw a new sample for every agent version, and also after every alarm. The reason is that the two shares above depend on the problem session rate of the agent being graded. Keep old annotations, recorded under the grader version and the agent version.

**Monitoring the judge model.** The monitoring of [@sec-grading-pipeline-monitor] cannot be copied over. There, 20 randomly drawn items a week are double-annotated, four weeks are combined, and alarms follow a 99% rule. The false alarm rate over half a year is about 4.9%. That chapter explained that the 4.9% comes from a simulation and holds only for that simulation.

In production, 20 random sessions contain on average only 1.6 problem sessions. When the false negative rate doubles, the percent agreement between the judge model and people falls only from about 96.2% to 95.2%, which cannot be seen. Monitoring in production therefore samples by the judge model's verdict instead. Most annotations go to sessions it judged normal, and the share of problems among them is compared with the one at calibration.

Even so it takes many annotations. To see the false negative rate double, four weeks combined need about 1,000 of them, about 250 a week. Compared with a calibration of 1,000, that gives about a 60% chance at one-sided 5%. With 20 a week, 80 in four weeks, the chance is only about one in four. So monitoring, like calibration, is concentrated on the kind of session where a miss is expensive.

In production one more check can be added that costs no human time. Keep the calibration sample that has already been annotated, and regrade it every week with the current judge model. The inputs and the human labels are unchanged. So if the verdicts changed, the judge model may have changed, for example because a hosted judge model was updated under the same name.

It may also be only the judge model's own fluctuation. When the same version grades twice, some verdicts differ anyway. In the simulation of [@sec-grading-pipeline-regrade] it is 11.0%. In production, where problem sessions are only 8%, the share may be much lower, but that is known only after measuring it. So measure a baseline first: let the same version of the judge model grade the stored calibration sample twice, and record the share of verdicts that differ. In the weekly regrade, the judge model counts as changed only when the share of changed verdicts is clearly above this baseline.

Grading 200 sessions once takes about 6 million tokens, and measuring the baseline costs one more pass. This check cannot find the judge model making errors on a newly appearing kind of session. That takes new annotations.

## Signals from users {#sec-tracing-signals}

Users grade the agent too, only irregularly. The explicit signals are thumbs up and thumbs down, a rating at the end of the conversation, and satisfaction surveys. The table of [@sec-first-run-layers] named their limits: user feedback is sparse and leans toward severe problems, and relying only on users to find problems hurts users. The weaknesses of surveys were covered in the customer service automation scenario at the end of [@sec-metrics]. Few people answer, and when the survey goes out the user does not yet know whether the refund has arrived.

Implicit feedback is what users show without being asked, and it is far more plentiful. The user says the same request again in other words. They give up midway, ask to be transferred to a person, or cancel right after booking. They make contact again through any channel within 7 days.

Liu et al. studied the feedback that users leave in the following turn in two public conversation logs, WildChat and LMSYS. They annotated 109 conversations by hand, turn by turn. Of these, 75 were LMSYS conversations that earlier work had annotated because they contained feedback, and 34 were drawn at random from WildChat. In these conversations such feedback is common in long multi-turn conversations, and in later turns it makes up more than half of the user utterances [@liu2025feedback]. The sample is not large, and part of it was selected because it contained feedback.

They also found that the signal is noisy. The prompts that led to positive feedback were slightly lower in quality and slightly higher in toxicity. Users may praise the model for complying with a request it should not have complied with. Recognizing feedback by program is hard as well. They used GPT-4o-mini for this. On the data annotated turn by turn, binary classification had a precision of 61.1% and a recall of 35.9%. Precision is the share of its hits that are right, and recall is the share of the real cases that it finds.

They studied logs of chat assistants, not agents, but the two points call for the same caution with agents. A satisfied user does not mean the work was done right, and a program that identifies user signals makes errors of its own.

So user signals have to be treated as a grader. They have a false positive rate and a false negative rate, which have to be estimated with human annotation, as for the judge model. The risk signal of [@sec-tracing-sampling] is such a grader. It flags 20% of the sessions and catches 100 of the 160 problem sessions, a recall of 62.5%. Three out of four flagged sessions have no problem. It is well suited to deciding where to read more. Used directly as a quality metric, it would treat "the user rephrased" as "the agent made an error".

The second use of user signals is as a constraint metric ([@sec-metrics-set]), a number that has to stay within a limit while the primary metric is improved. An example is the rate of repeated contact within 7 days. Count it by user, and include contacts through other channels. Keep in mind that the agent can influence this number: making repeated contact harder lowers it as well. A signal that the agent can influence should not be the sole target of optimization.

## Did the agent, the users, or the grader change? {#sec-tracing-drift}

When the problem session rate in production rises, there are three possibilities. The agent got worse. The users changed, with more hard requests. Or the grader changed and judges the same sessions differently. The responses are entirely different: the first calls for a rollback or a fix, the second mostly does not require touching the agent, and the third requires recalibrating the judge model. One curve alone cannot separate them, and three checks are needed.

**Stratify by the mix of users.** Split the sessions by request category, channel, language, and new or returning users, and compute the rate of each stratum. Then weight these rates by a fixed reference mix, for example that of the previous quarter. The result is the standardized rate. When only the mix changed, the raw rate moves, while the rates of the strata and the standardized rate do not.

**Regrade the calibration sample with the current grader.** This is the weekly check at the end of [@sec-tracing-recalibrate]. The stored sessions and human labels are unchanged. Only when the share of changed verdicts is clearly above the baseline of repeated grading by the same version is the problem in the grader. For what to do then, see [@sec-grading-pipeline-monitor] and [@sec-grading-pipeline-regrade].

**Remeasure the agent with the anchor set.** The anchor set ([@sec-variance-drift]) is a fixed group of offline tasks, with a simulated user and environment snapshots. The very agent now running in production redoes them at regular intervals. So that changes in the grader do not mix in, the anchor set judges the final state with code checks as far as possible. If the results on the anchor set fall, something changed on the agent side, even if not a word in the version columns changed.

[@sec-variance-drift] warned that remeasuring detects a change and does not give its cause. First check three places: the model identifier and the inference provider, the snapshots and dependencies of the environment, and the share of infrastructure errors. Only if none of the three changed, suspect that the serving stack, the provider's software that runs the model, changed under the same name. The provider's routing error described in that chapter was of this kind.

Each of the three checks is sensitive to one cause. @tbl-c37-drift shows the signature they give together: each column is a cause, and each row is what one reading then does.

::: {.table #tbl-c37-drift title="The signatures of three causes on four readings (stratum rates standardized to a fixed mix; the regrade of the calibration sample compared with the baseline of repeated grading by the same version; the anchor set judged by code checks)"}
| Reading | The agent changed | The users changed | The grader changed |
|---|---|---|---|
| Raw rate | up | up | up or down |
| Rates of the strata | up | unchanged | up or down |
| Regrade of the calibration sample | within the baseline | within the baseline | above the baseline |
| Remeasurement of the anchor set | down | unchanged | unchanged |
:::

In the column "The users changed", the rates of the strata are unchanged only when the change in the mix falls on the fields used for stratification. If requests within one category became harder, the rates of the strata rise too, and the column looks as if the agent had changed. The anchor set is needed to tell them apart.

An example (set for illustration). One Monday, the share the judge model called a problem in the previous week was 10.8%, above the weekly limit of 10.5% ([@sec-tracing-alerts]). In the weeks before it had stayed at about 8%.

First comes the mix. The 1,400 sessions graded that week are split into two strata by request category. Each stratum's rate is weighted by inclusion probability, because the sampling was by risk stratum:

- Booking sessions, about 336: from 5.0% to 5.1%, with a 95% half-width of about 2.4 percentage points.
- Refund and rebooking sessions, about 1,064: from 12.5% to 12.6%, with a half-width of about 2.0 points.

The half-widths do not yet count the widening caused by the weights. The changes in both strata are far inside the intervals. But refund and rebooking sessions had risen from the usual 40% to 76%: there was a typhoon that week, and a large number of flights were canceled. Standardized to the usual mix of 60% booking and 40% refund and rebooking, the rate is 8.1%, with a half-width of about 1.6 points. That is in line with normal weeks.

Then come the other two checks. When this version of the judge model was released, the 200 stored calibration sessions had been graded twice, and 6 verdicts differed. In this week's regrade 5 verdicts changed (both numbers set for illustration), which is not above the baseline. The anchor set's result from the night before was also in its usual range.

The conclusion is that the users changed. The agent does not need a rollback. But the 12.6% rate of the refund and rebooking stratum now affects more people. It is worth reading a batch of sessions from that stratum to see where the errors are.

The three checks have to be set up in advance; once a metric has moved it is too late. The category fields needed for stratification have to be recorded in the session. The calibration sample has to be stored with its content and labels. The anchor set has to be run every night on the production configuration ([@sec-development-tiers]). When a metric moves, check the version columns first. They show at once who released what on the day of the change, except for changes that the inference provider made under the same name.

## Alarms: whom to notify and where to set the limits {#sec-tracing-alerts}

**Whom to notify.** Different signals go to different people:

- A violation found by a code check, for example a charge that does not match the confirmed amount, notifies the engineer on call at the first case. There is no need to wait for it to become a rate.
- When the judged problem rate crosses its limit, the person responsible for evaluation is notified. They first read a batch of sessions to judge whether the agent, the users, or the grader changed.
- A change in the mix of users is reported to the person responsible for the product, for information, with no action required.

The outcome of an alarm is that someone reads transcripts, not an automatic rollback. Automatic shutdown is reserved for hard conditions written in advance. The permission layer, which decides what the agent may do, has such a rule ([@sec-autonomy-oversight]): after several refusals in a row within one session, stop the agent and transfer to a person.

**Which rate the alarm looks at.** The share of sessions that the judge model calls a problem is called the judged problem rate below. It is weighted by inclusion probability but not corrected for the error rates of the judge model. Alarms look at this rate: it does not carry the error of the calibration sample, and when the true rate moves, it moves with it. The rate corrected as in [@sec-tracing-recalibrate] is used only to report the level.

The price is that changes are damped. When the true rate rises by some amount, the judged problem rate rises by only $1 - \text{false negative rate} - \text{false positive rate}$ times that amount. With the numbers of this chapter the factor is 1 − 12.5% − 3% = 0.845. So when the true problem session rate rises by 2 percentage points, the judged problem rate rises by about 1.7.

**Where to set the limit.** Any rate goes up and down a little by itself, and the limit has to lie above these ordinary movements. Their usual size is measured by the standard deviation. The most direct limit is the baseline plus 3 standard deviations. Suppose every session had the same chance $p$ of being a problem (the binomial distribution). With $n$ sessions graded a day, the standard deviation of the rate is then $\sqrt{p(1-p)/n}$.

In production this is wrong, because the true problem session rate itself changes from day to day. Requests on weekends differ from those on workdays, and the weather, promotions, or an outage at some supplier change the mix of the day. This day-to-day variation comes on top of the binomial noise of sampling. It is the same thing as the overdispersion described in [@sec-one-system-betabinom]. A limit computed from the binomial distribution is too narrow, and ordinary days cross it too.

@fig-c37-alert shows this with an example (set for illustration). The judged problem rate averages 8% and varies from day to day with a standard deviation of 1 percentage point. When 2,000 sessions are graded a day, the binomial noise is only about 0.6 points, and the day-to-day variation is the larger part. Three standard deviations then give two different limits:

- With binomial standard deviations, the limit is 9.8%, with 2.0 false alarms a month on average.
- With the day-to-day variation included in the standard deviation, the limit is 11.5%, with 0.09 false alarms a month.

The more sessions graded a day, the smaller the binomial noise and the further apart the two computations. With only 50 graded a day, the binomial noise is far larger than the day-to-day variation, and the two limits are almost the same.

The 8% here is the judged rate. With the error rates of [@sec-tracing-recalibrate], a true 8% would be judged as about 9.8%. The baseline would then be higher, the limits higher too, and in most settings the alarm slower.

```{figure}
//| figure: c37-alert
//| label: fig-c37-alert
//| fig-cap: "The alarm limit of a daily metric (set for illustration, this book's model). The rate in the figure is the judged problem rate, the share of sessions that the judge model calls a problem, 8% on average. The value of each day follows a beta distribution with mean 8% and standard deviation 1 percentage point, and the number of sessions judged a problem that day follows a binomial distribution at this rate; from day 57 (the first day of week 9) the mean rises. When the true problem session rate rises by 2 points, the judged problem rate rises by about 1.7 points (with the error rates in the text), so the default is 1.7. The 'One day' rule raises an alarm when the rate of the day crosses the limit; 'Per week' looks once a week at the rate of all sessions graded that week. The limit is the baseline plus a number of standard deviations, computed from history: binomial noise plus day-to-day variation (divided by 7 when aggregated by week). The upper chart is one simulation of 84 days, a stretch chosen to be typical for both rules when the limit is at 3 standard deviations: no alarm before day 57; for a rule whose median falls within the 28 days shown, the first alarm comes between half and twice the median, and otherwise there is no alarm in this stretch. The dotted line is 3 standard deviations from the binomial distribution alone. The lower chart shows, as the limit moves from 1.5 to 4 standard deviations, the number of false alarms a month and the median number of days until the first alarm after the rise; both are computed exactly from the beta-binomial distribution, not simulated, and days are assumed independent. When there are fewer than 0.001 false alarms a month, the circle is drawn at the left edge."
```

Where the limit comes from also decides how fast the alarm is. The default in the figure is a rise of 1.7 points in the judged problem rate, which stands for a rise of 2 percentage points in the true problem session rate. With 200 sessions graded a day:

- One day, limit at 3 standard deviations: the median first alarm comes on day 22, with 0.1 false alarms a month.
- Aggregated by week and looked at once a week, 3 standard deviations (limit 10.5%): the median is day 28, and false alarms fall to fewer than 0.01 a month.
- Aggregated by week, 2 standard deviations: the median is day 7, with about 0.1 false alarms a month.

The two rules have to be compared at the same level of false alarms. The first and the third have about the same, and there the weekly rule is much faster. For large changes the one-day rule is fast too: when the judged problem rate rises by 4 points, its median (3 standard deviations) is day 4.

So use both rules. The one-day rule, with a wide limit, catches sudden large changes, for example a broken tool API. Aggregating by week catches slow small changes. With only 50 graded a day, aggregated by week with 3 standard deviations, it takes about 98 days to find a rise of 1.7 points. That amounts to not watching at all, and it is the lower limit for the sampling rate ([@sec-tracing-cost]).

The numbers in the figure assume that days are independent. Real traffic has a weekly cycle and long-term trends, so a limit has to be checked against one's own history. Take the data of the past few months and replay them with the candidate limit. Count how many times it would have raised an alarm, and see in hindsight whether something had really gone wrong each time. For a metric with a clear cycle, compare with the same day of the previous week, or standardize by mix before setting the limit ([@sec-tracing-drift]).

Besides aggregating by week there are two more options. One is to combine the most recent weeks and look once a week, as in [@sec-grading-pipeline-monitor]. The other is the sequential test of [@sec-comparison-sequential]. It can be looked at and stopped at any time, with the false alarm rate controlled in advance.

## Cost {#sec-tracing-cost}

The cost of online grading grows with traffic, and the cost of offline evaluation grows with the number of versions. This is the largest difference between the two. @tbl-c37-cost puts the monthly bill of the travel assistant in one place, at 2,000 sessions a day.

::: {.table #tbl-c37-cost title="Monthly cost of online grading for the travel assistant (2,000 sessions a day, set for illustration)"}
| Item | Procedure | Per month |
|---|---|---|
| Code checks | All sessions | almost nothing |
| Judge model | 200 sampled a day, 30,000 tokens each | about 180 million tokens |
| Regrading the calibration sample | 200 a week; plus one measurement of the repeated-grading baseline | about 26 million tokens; the baseline once, about 6 million |
| Remeasuring the anchor set | 60 tasks once each per night, 100,000 to 1 million tokens each | about 180 million to 1.8 billion tokens |
| Calibration sample | For each grader or agent version and after each alarm, 100 judged a problem and 100 judged normal, double annotation plus adjudication | about 46 hours each time |
| Monitoring the judge model | 20 a week with double annotation, sampled by verdict | about 20 hours |
| Weekly manual spot check | 40 a week (20 random, 20 from the risk stratum), 6 to 12 minutes each | about 17 to 35 hours |
| Storage | Message content stored separately | about 5 GB |
:::

Some rows need an explanation:

- **Judge model.** About 180 million tokens a month is one tenth of grading everything. It corresponds to the judge usage of one and a half rounds of offline evaluation in the companion simulated data ([@sec-grading-pipeline-cost]).
- **Anchor set.** It runs with the nightly regression set, as in [@sec-development-tiers], so this cost can also be booked under the regression set. Its size is the 60 tasks of [@sec-variance-drift], and the tokens per trial are the estimate of [@sec-projects] for the travel project. Running it once a week instead costs about one seventh, at the price that only larger drops can be seen.
- **Calibration sample.** The 46 hours are 200 sessions at 13.8 minutes each. They arise only when the grader or the agent changes version or after an alarm. But versions change often in production, and several changes in a quarter are quite ordinary.
- **Monitoring the judge model.** The 20 hours are the 4.6 hours a week of [@sec-grading-pipeline-cost] times the number of weeks in a month.
- **Manual spot check.** The time follows the 6 to 12 minutes per transcript of [@sec-transcripts-read].

The calibration sample and the monitoring in the table buy only a correction good to about ±2 percentage points. They cannot show the false negative rate doubling. To show that, one calibration takes about 230 hours and monitoring about 250 hours a month ([@sec-tracing-recalibrate]), which is worth it only for sessions where a miss is expensive.

Turning tokens and hours into money depends on unit prices. Record the two separately, with human hours in a line of their own.

The sampling rate trades cost against the speed of detection. Take the model of the previous section: a true rise of 2 percentage points, which is a rise of 1.7 points in the judged problem rate. Aggregate by week and use 3 standard deviations. The median time to an alarm is:

- 98 days with 50 sessions graded a day;
- 28 days with 200;
- 7 days with 1,000, that is, the end of the first week.

Grading still more cannot be faster than the rhythm of looking once a week. The one-day rule has a median of 10 days even at 2,000 a day.

Grading 1,000 instead of 200 costs about 720 million more tokens a month and buys detection three weeks earlier. Another way is to spend no more tokens and accept more false alarms. With 200 a day and the weekly limit relaxed to 2 standard deviations, the median is also day 7, with about 0.1 false alarms a month, one or two a year. Most of the time 200 a day is a suitable point, and the budget saved goes to the risk stratum and the calibration sample.

There is one more public number. The Clio paper gives a rough estimate of the cost of processing 100,000 conversations: about 48.81 dollars (December 2024), assuming that a conversation has 1,000 tokens on average. In this estimate, Claude 3 Haiku extracts a summary and other attributes from each conversation, and Claude 3.5 Sonnet names the clusters and builds the hierarchy [@tamkin2024clio].

Measured in tokens read, writing a summary costs about as much as grading. A session in this chapter has 20,000 to 30,000 tokens, and writing its summary also takes reading that many. The cost is set by the number of tokens per session times the unit price of the model. So for an aggregate analysis of all production traffic, sampling or a cheaper model has to be considered as well.

## Who may read transcripts, and where they are stored {#sec-tracing-privacy}

[@sec-reporting-chain] discussed publishing transcripts of tasks rewritten from production requests and of conversations with real users. It said that they may contain names, orders, and payment information. The production transcripts of the travel assistant are exactly like this. Here the question is not publication but what happens inside: who may read them, to what extent, in which country they are stored, and for how long.

**Access by role.** Spans, version columns, and counts can be seen by every engineer. Message content can be read only by the people who do human annotation and by the staff on call who handle alarms. Every reading needs a reason and leaves a record. The dashboard shows only aggregated numbers. OpenTelemetry recommends that production environments with large volumes of data or sensitive content store the content elsewhere, precisely so that the content can have access rights of its own [@otel2026genai].

**De-identify before annotation.** Before anything goes to annotators, replace names, identity document numbers, phone numbers, and card numbers with placeholders. Keep the structure that grading needs: amounts, dates, flight numbers, policy clauses. The program that does this misses things too. Check a sample and record how much it missed, as with the judge model.

**Where an aggregate is enough, do not read the original text.** In Clio, a model reads the conversations and writes summaries without private information. Similar summaries are grouped into clusters, and people see only the clustered results. There are four layers of protection [@tamkin2024clio]:

- Private information is removed when a conversation is summarized.
- The number of accounts and the number of conversations in a cluster both have to exceed a minimum, or the cluster is discarded.
- Private information is removed once more when the cluster summary is written.
- At the end a model audits the cluster summaries and deletes clusters that contain private information.

The paper checked how well this works. An automatic privacy auditing model looked at a sample of 5,000 conversations at three stages of the pipeline. About 10% of the raw conversations contained private information, and about 1.5% after being written as summaries. At the stage of cluster summaries almost all were rated at the highest privacy level. On a test set of 1,237 difficult cases compiled by the authors, this auditing model had an accuracy of 98% [@tamkin2024clio].

Safety investigations are handled differently. There, Clio does not use the minimum cluster size (number of accounts and of conversations) or the final audit, and results can be traced to accounts. Only a small number of authorized people can see them, and no automatic action is taken on the clustering results alone. Most analyses for evaluation are of the first kind, and aggregates are enough for them.

**Where they are stored.** The rules of three jurisdictions differ. The following lists only what the provisions say; how they apply to a specific system has to be judged by legal counsel. For the sources of the provisions and their dates of application, see [@sec-app-regulation].

- The General Data Protection Regulation of the EU requires that personal data be limited to what is necessary for the purposes of processing. In a form that permits identification of the person, the data may be kept for no longer than is necessary for those purposes. They may be kept longer where they are processed solely for archiving in the public interest, scientific or historical research, or statistical purposes, with appropriate measures. Where, among other cases, the data are no longer necessary for the original purpose, the person has the right to demand erasure, with the exceptions in Article 17(3) of the Regulation. A transfer of personal data to a third country or an international organization has to meet the conditions of Chapter V of the Regulation [@gdpr2016].
- The Personal Information Protection Law of China provides that, unless laws or administrative regulations provide otherwise, the retention period is the shortest time necessary to achieve the purpose of processing. Providing personal information abroad for business or similar needs requires meeting one of several conditions, such as passing a security assessment, obtaining certification, or concluding a standard contract. Two groups have to store in China the personal information collected and generated in China: operators of critical information infrastructure, and handlers of personal information whose volume reaches the quantity specified by the national cyberspace authority. Where it is truly necessary for them to provide it abroad, they have to pass a security assessment organized by the national cyberspace authority; where provisions allow the assessment to be waived, those provisions apply. Handlers of personal information also have to adopt measures such as encryption and de-identification, and set access permissions reasonably [@pipl2021].
- Two further Chinese texts matter here. The Interim Measures for the Management of Generative AI Services require that providers not unlawfully retain input information and usage records from which a user's identity can be recognized [@cac2023]. The Provisions on Promoting and Regulating Cross-Border Data Flows of 2024 exempt a number of cases from the assessment, the contract, and the certification. One example is the booking of flights and hotels that is necessary to perform a contract to which the individual is a party. For handlers other than operators of critical information infrastructure, they set tiers by the cumulative number of people whose information is provided abroad in the year [@cac2024crossborder]. Whether sending transcripts abroad for analysis for the purpose of evaluation counts as necessary to perform a contract has to be judged by legal counsel.
- The United States has no single corresponding statute. California's Attorney General has a page that explains the California Consumer Privacy Act (as of its update of August 28, 2026). According to it, the act gives consumers rights including the right to know, to delete, and to opt out of sale or sharing. Since 2023 these also include the right to correct and the right to limit the use of sensitive personal information [@caoag2026ccpa].
- The U.S. Department of Justice has a Data Security Program. According to its page (as of the update of October 8, 2026), the program took effect on April 8, 2025. It implements the executive order on preventing access by countries of concern to Americans' bulk sensitive personal data and U.S. government-related data. It concerns countries of concern, and covered persons under their jurisdiction, ownership, control, or direction. It prohibits or restricts them from taking part in certain classes of transactions with U.S. persons that may give them access to U.S. government-related data or to bulk genomic, geolocation, biometric, health, financial, or other sensitive personal data of U.S. persons [@doj2026dsp]. For the individual requirements and dates see [@sec-app-regulation-us] [@cfr2025part202].

For the evaluation process, two points are easily missed. The first is the judge model. Sending content to a hosted judge model in another region may constitute a cross-border transfer. So decide the region of the judge model together with that of the transcript store. The second is tools. With a hosted tracing platform, the data are in the platform's region. As [@sec-architecture-frameworks] said, as of December 2026 Langfuse can be self-hosted, and self-hosting LangSmith is an add-on to the enterprise plan.

## Retaining logs, and monitoring after release {#sec-tracing-records}

When [@sec-autonomy] discussed several requirements of the EU's AI Act, it left how to do logging and monitoring to this section. Three articles on high-risk systems matter here:

- Article 12 requires that high-risk systems technically allow the automatic recording of events, that is, logs, over their whole lifetime. The logs serve to identify risks and to support post-market monitoring and the monitoring by deployers [@euaiact2026art12].
- Article 26(6) requires deployers to keep the logs that the system generates automatically and that are under their control. The period has to be appropriate to the intended purpose of the system and at least six months, unless applicable EU or member state law, in particular EU law on the protection of personal data, provides otherwise [@euaiact2026art26].
- Article 72 requires providers to establish a post-market monitoring system proportionate to the risks. It actively and systematically collects, documents, and analyzes data on the performance of the system throughout its lifetime [@euaiact2026art72].

This book draws no conclusion on whether a specific system is a high-risk system. For the text of the articles and their dates of application, see [@sec-app-regulation].

What this chapter builds is related to these articles. The transcript store with its version columns can take on part of the automatic recording that Article 12 speaks of. Online grading, the manual spot check, and alarms can take on part of the post-market monitoring that Article 72 speaks of. They are the production side of the evaluations that [@sec-autonomy] does before release. That chapter also speaks of a command log. Every command that an agent with permissions executes is a tool call. So in production the command log of [@sec-autonomy] corresponds to these execute_tool spans, which are also in the transcript store.

Structure and content are stored separately so that each can have its own retention period. Spans, version columns, state references, and grade rows contain less personal information than message content. But through the session identifier and the order number they can be linked to a person, and the reason for a grade may quote the user's own words. So they may still be personal data.

The two kinds of record are linked by the session identifier. After the content is deleted, the structure and the grades remain and the metrics can still be computed, but the original text can no longer be reread. How long each is kept has to be settled together with legal counsel, including whether content may be kept for less than the minimum period of Article 26(6); for the provisions see [@sec-app-regulation]. Write the periods into the evaluation design document ([@sec-decisions-doc]) as soon as they are settled, before anything has gone wrong.

Two more words need to be told apart. In [@sec-app-glossary], the execution log is the record on the side of the environment and the tools, and is part of the transcript of a trial. Tracing is the practice of recording transcripts in the production environment. In the system of this chapter, the logs that regulations speak of can be recorded by tracing. The execution log is only the part of them on the tool side.

## Failures go back into the task set {#sec-tracing-feedback}

[@sec-development-production] described the four steps by which a failure in production becomes a task: store the transcript, remove personal data, restore the input and the environment, and write the success conditions. One task takes about 1 to 3 hours. With the tracing of this chapter, most of the first three steps become lookups. The transcript and the version columns are already in the transcript store. The content was de-identified before annotation. The state references point to the order and its version at the time. What is left for people is mainly to write the success conditions, which is exactly the task record that the production environment lacks.

Online grading also decides which failures to restore first. The failures found by the weekly manual spot check and by alarms are sorted into the categories of [@sec-transcripts-coding]. They are ranked by reach times severity, that is, by how many users a problem affects and how bad it is ([@sec-development-production]), and those at the top are restored first. The shares of the kinds of problem that online grading gives can also be used to weight the composition of the offline task set ([@sec-reporting-scope]). The offline success rate is then closer to the situation in production.

Tasks that come from production are recorded with their source and date. As [@sec-development-production] said, a random part of them, for example a third, can go directly into the held-out set, the tasks kept back from development. Online grading adds one thing here. After these tasks are fixed and the new version is released, the dashboard shows whether the share of the same kind of problem in production has really gone down.

## The five projects {#sec-tracing-projects}

**Coding and operations.** A session in production is one piece of work that a developer hands to the agent, and the spans are mainly commands and file changes. Code checks run on every session. Did the continuous integration tests pass? Were commands executed that the permission layer forbids ([@sec-autonomy])? Were merged changes reverted within 7 days? The judge model grades a sample for whether the commit message describes the change truthfully. The user signals are the developer's later edits and reverts of the agent's changes. The risk stratum is the sessions that use commands such as deleting, pushing, and changing permissions. Code is an asset of the company, so both the transcript store and the judge model have to be in regions the company allows.

**Travel booking and customer service.** The examples of this chapter all come from here. Consistency checks read every session, and the judge model samples 200 a day. The risk stratum is sessions with long conversations, users repeating themselves, and requests to be transferred to a person. The judged problem rate raises alarms by weekly aggregation. A change of mix like the typhoon is separated out by stratification.

**Long-running business.** One run of the business lasts tens to hundreds of simulated days. In production this would be a real business, and one session is a very long period. [@sec-projects-operations] said that most trials of the original Vending-Bench take about 25 million tokens. Sampling by session makes no sense here, and the sampling unit is the decisions of one day. Draw a few days at random, and add the days with unusual order quantities or price changes. The judge model checks against the log whether reasons and actions agree. The primary metric is the cumulative result relative to the baseline, read by week. The seasons are themselves a change in the mix of users, so standardization has to compare with the same period of earlier years.

**Open-ended research.** Sessions are few and long, and one report is one session. Code checks verify whether the numbers in the report can be reproduced from the experiment records. The judge model grades every report, since there are few enough that no sampling is needed. Experts spot-check and calibrate following the plan of [@sec-human-grading-cost], monthly instead of weekly. The user signal in production is whether readers acted on the report. It has a long delay and much noise, and is suitable only for reference.

**Mobile manipulation robot.** In production this is a fleet of robots deployed in homes, and the transcripts are sensor data and video. Code checks read the robot's own state: collisions, emergency stops, human interventions. The number of human interventions per hour is a ready-made production metric. Video is sampled by risk: segments of near collisions and those before and after an emergency stop are all kept, and a random part is added.

The video shows other people's homes, and de-identification and retention periods are stricter than for text. Where faces and screens can be blurred on the robot before uploading, do not upload the original footage. A condition that concerns the safety of persons triggers a notification as soon as it is met, and the robot stops in a safe state. It does not wait for a rate to be computed.

::: {.principle}
**Question**: After release, how does one keep knowing whether the agent is doing well?

**Principle**: Production transcripts are the source of evaluation data, and an offline grader moved to production has to be recalibrated. Each session records spans, version columns, state references, and grade events with the grader version. Message content is stored separately, with access by role. Code checks read every session. The judge model reads a sample drawn with known probabilities. The fixed random part of it is not left out, and risk strata are weighted by inclusion probability.

Draw the calibration sample from production sessions the judge model has graded, stratified by verdict, and have people annotate it. State how precise a rate it can give, and annotate more of the sessions where a miss is expensive. Compare the regrade of the calibration sample with the baseline of repeated grading by the same version. Treat user signals as a grader with error rates. Compute the intervals of metrics with the user as the unit.

Alarms look at the judged problem rate, and the corrected rate only reports the level. Set limits from the historical day-to-day variation, and compute the false alarms before release. When a metric moves, check the version columns first. Then use stratification, the regrade of the calibration sample, and the anchor set to separate the agent, the users, and the grader. Write down in advance who may read transcripts and where they are stored, and settle together with legal counsel how long each field is kept. Restore failures in production as tasks, and keep part of them in the held-out set.

**Simplest option**: Within the retention period that was settled, keep all transcripts and spot-check a batch by hand every week, 20 at random plus 20 flagged by the risk signal. Sort the failures, and restore the most important ones as tasks.
:::

## Design exercises {#sec-tracing-exercises .unnumbered}

::: {.exercise #exr-c37-1 title="Define a trace structure and three online metrics for your project"}
For the project you chose, imagine a version that has been released. Who uses it, roughly how many sessions are there a day, and what is a session?

1. Write down the trace structure. Which spans make up a session? Use the OpenTelemetry names (invoke_agent, chat, execute_tool, and plan when needed). Which version columns does each span carry? Which tool calls record state references, and what do the references point to? How are events on the user's side (transfer to a person, cancellation, repeated contact) linked to the session? Which attributes does a grade event carry, including the grader version? For each field, write down whether its content is recorded, where it is stored, who may read it, and who sets the retention period on what basis.
2. Define three online metrics: one computed by code checks on every session, one computed by the judge model on sampled sessions, and one from user signals. For each metric write down:
   - the sampling design: how large the random part is, how the risk strata are divided, how the inclusion probability is recorded;
   - the unit over which the interval is computed;
   - whether it is read by day or by week;
   - how the alarm limit is set from history. First use the reasoning of @fig-c37-alert, with a baseline and a day-to-day variation of your own, to compute the false alarms per month and the days it takes to find a given change;
   - whom to notify when the limit is crossed.
3. Try it once on your own agent. If the project already has users, record 50 sessions with the structure of step 1. If not, let the trials stored in earlier exercises stand in for sessions. Compute the three metrics.

   Annotate 20 by hand, stratified by the judge model's verdict: 10 judged a problem and 10 judged normal. If fewer than 10 were judged a problem, annotate all of them and give the remaining places to the stratum judged normal. Two people annotate separately, and disagreements are adjudicated.

   Report the share of real problems in each stratum with its 95% exact interval. If the stratum judged normal contains no problem session at all, report the one-sided 95% upper bound, which is about 26% with 10 annotated and about 18% with 15. Write down what this shows, and how many would have to be annotated to see the false negative rate clearly ([@sec-tracing-recalibrate]). With the same annotations, see how many the user signal flagged correctly, and state that 20 gives only the order of magnitude.
4. Write down the three checks for when a metric moves. By which fields do you stratify, and which period is the reference mix taken from? How many calibration sessions do you store, and how often are they regraded? Which tasks does the anchor set use, how often does it run, and what judges the final state?

For what matters in each project, see [@sec-app-exercises-c37-1] in [@sec-app-exercises].

Scale and estimate: 0 new tasks; 50 sessions recorded, or stored trials reused (0 new trials); 50 judge calls, about 1.5 million tokens at 30,000 tokens each; human annotation of 20, double annotation plus adjudication, about 13.8 minutes each, about 4.6 hours; writing the trace structure and the metric definitions about 2 hours, and connecting the recording about 2 to 4 hours; about 9 to 11 hours in all.
:::

::: {.exercise #exr-c37-2 title="Try risk signals on constructed transcripts"}
The book's `data/transcripts/` has 29 annotated transcripts constructed for [@sec-transcripts]. They are not production sessions, but they can be used to try out the trace structure and risk signals.

1. Choose the 5 to 6 transcripts of the project you chose, map each step (`user`, `call`, `obs`, `say`, and so on) to a span following the trace structure of @exr-c37-1, and write the result as a JSON file.
2. Write down two or three risk signals, for example the length of the conversation, utterances the user repeats, or tool errors, and judge for each transcript whether it would be flagged.
3. Compare with the reader's verdicts in `annotations.jsonl`. Of the transcripts the reader judged failures, how many were not flagged by any risk signal? If only the risk stratum were sampled, would these failures be seen?

Scale and estimate: only the book's constructed transcripts are used, 0 tokens, about 2 hours.
:::

## Further reading {#sec-tracing-reading .unnumbered}

- @otel2026genai: the documentation of the semantic conventions for generative AI, with the kinds of span in the agent section, the three ways of recording content, and the attributes of the evaluation result event; still marked as Development as of December 2026.
- @tamkin2024clio: how to analyze large numbers of real conversations without anyone reading the original text, how much private information each of the four layers of privacy protection removes, and how the two sampling units give long and short conversations different weight; the appendix of the paper has a section on sampling.
- @liu2025feedback: how common and how noisy the implicit feedback is that users leave in conversations, and the precision and recall of identifying it automatically.
- @langfuse2026online: how rules for online grading are written in an existing tool: filters, the sampling rate, and whether a single operation or a whole trace is graded.
- @euaiact2026art26: the obligations of deployers, including monitoring operation and the retention period of logs; to be read together with Articles 12 and 72.
