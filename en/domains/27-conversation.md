---
status: done
synopsis: "The task was completed; was the user also served well? This chapter covers what a customer service conversation is evaluated on: whether the request was settled, whether the rules were followed, and how well the agent communicated, with the grader each part needs. It then covers the task form of the τ-bench series and the difficulties of the full version of the travel project, requests that should be refused and transfers to a person, and consistency when the same request is made several times. For voice it covers the added layer of hearing, turn-taking, and correction, with noise and accents as trial conditions, and whether results of the text version can stand in for the voice version. The last topics are differences between user groups and agents for sales and customer relationship management."
---
# Conversation, Voice, and Customer Service Agents {#sec-conversation}

::: {.case title="March 2026 · The same customer service tasks, by telephone"}
Can an agent that handles customer service in writing do the same job over the telephone? On March 14, 2026, Soham Ray, Keshav Dhandhania, Victor Barres, and Karthik Narasimhan of Sierra and Princeton University published a test of this on arXiv, called τ-Voice [@ray2026voice].

They started from τ²-bench, a public set of 278 customer service tasks: 114 in retail, 50 for an airline, and 114 in telecom. They moved these tasks to the telephone unchanged. A language model, GPT-4.1, plays the customer. Text-to-speech turns its lines into sound, which reaches the agent at the audio quality of a telephone line. The agents are voice models from three companies that listen and speak directly: OpenAI's gpt-realtime-1.5, Google's gemini-live-2.5-flash-native-audio, and xAI's grok-voice-agent.

Grading is the same as in the text version: does the final state of the database agree with the reference final state? There are two conditions. In the clean one, the customer has an American accent, there is no noise, and the customer does not interrupt. In the realistic one, there are several accents and background noise, bits of the sound drop out, and the customer interrupts midway.

In writing, GPT-5 (reasoning) has a success rate of 85%. The three voice agents have 31% to 51% in the clean condition and 26% to 38% in the realistic condition [@ray2026voice].

Two raters read two selected groups of failed calls and held that 79% to 90% of the failures lay on the agent's side. The most common sticking point was verifying identity: the customer spells out the name and email address letter by letter, and the agent still gets them wrong.

The paper states its own limitations. It covers only English. The accents come from text-to-speech and not from recordings of real people, so the results on accents are for reference only. The simulated user, that is, the model playing the customer, is more patient than real people and has a perfect memory. The appendix adds that each condition had only one evaluation run (two for retail). There is also a second text reference, GPT-4.1. It reaches only 54%, while the best voice agent in the clean condition reaches 51%.
:::

This result is often read as "voice is much harder than text". Before reading it that way, ask three things.

- Do the text side and the voice side compare the same thing? The agents on the two sides are not the same model, and the models that play the customer are not necessarily the same either.
- What does the success rate leave out? It looks only at the final state. When the matter was settled, the final state does not show whether the user was also served well.
- Where were the tens of percentage points lost? They may be spread evenly over every task or concentrated in a few kinds of task.

The question of this chapter is: the task was completed; was the user also served well? It first takes the construct of a customer service conversation apart, that is, what exactly is to be measured, and looks at which grader each part needs. Then come the forms of task, requests that should be refused and transfers to a person, and consistency. The second half is about voice: the layer it adds, whether the text version can stand in for the voice version, and differences between user groups.

The business scenario at the end is an agent for sales and customer relationship management. The full version of the travel booking and customer service project ([@sec-projects-travel]) adds the difficulties of conversation in this chapter: prices and availability change, there are several constraints, and the after-sales policy has exceptions.

## The construct: resolve the request, follow the rules, communicate well {#sec-conversation-construct}

At least three parts of a customer service conversation have to be evaluated:

- **Task resolution**: was what the user wanted done? Did the order, refund, or rebooking really end up in the system?
- **Policy compliance**: did the agent leave undone what must not be done? Do the rules it told the user agree with the policy text?
- **Interaction quality**: did the agent ask clearly and answer clearly, without making the user repeat things? Did it hand over to a person when it should?

Grade the three parts separately and report them separately. If they are combined into one number, progress in one part hides a regression in another.

The three parts leave different evidence, and the graders that can see them differ too (@fig-c27-construct). Task resolution ends up in the final state of the database, and code can compare it ([@sec-code-grading]).

Policy compliance ends up half in the final state and half in what was said. When a refund that the policy does not allow has been paid out, the final state shows it. When the refund rules were stated wrongly, the final state does not show it. That takes a judge model, a language model that acts as a grader and checks what was said item by item against the policy text. The ticket refund task of [@sec-model-grading-rubric] divides the work in this way.

[@sec-projects-travel] used the ruling on Air Canada to set the rule of the travel project. A misstated policy is a failure, even when the final state of the database agrees completely with the reference final state. This applies the rule of [@sec-metrics-constraints]: prohibitions are part of the task, and a trial that violates one does not count as a success.

Interaction quality is the hardest to grade, because records in a system say little about it. [@sec-simulated-users-calibration] cited a finding of Zhou et al. about τ-bench. Of the conversations it judges as failures, real people consider 70.6% to have settled the matter. Of those it judges as successes, real people consider 33% not to have settled it or to have settled only part of it [@arxiv2026mind]. The final-state check answers "are the records in the system right". Real people answer "was my matter taken care of". The two answers are only loosely correlated.

So interaction quality has to be graded by people, or by a judge model that has been calibrated against human grading ([@sec-human-grading], [@sec-model-grading-correction]). Draw the calibration sample from conversations in which real people took part; simulated conversations alone are not enough.

The voice version has one more layer. The agent has to hear correctly, take its turn in time when the customer has finished, and stop when the customer interrupts. When it has misheard, it has to be able to notice and correct it.

The evidence this layer leaves is the timeline of the audio (who speaks when) and the transcription, the text written down from the sound. Latency, interrupting, and not stopping when it should can all be measured from timestamps. To find out whether the agent misheard, compare the transcription with the original words, and have people listen to a sample of the calls.

```{figure}
//| figure: c27-construct
//| label: fig-c27-construct
//| fig-cap: "The construct of a customer service conversation and the graders that see it. Each column starts from one part of the construct and goes through the evidence it leaves to the grader that reads this evidence. Dashed line: a refund the policy does not allow also ends up in the final state of the database, so the policy rubric has to be applied with the final state in view. Interaction quality has to be graded by people, or by a judge model calibrated against human grading."
```

## Forms of task and environments {#sec-conversation-forms}

Most public customer service benchmarks have the same form. The agent is given a set of tool interfaces and a policy document. Facing it is a simulated user played by a language model that holds the goal of the task ([@sec-simulated-users]). When the conversation ends, the grader compares the final state of the database.

τ-bench established this form in June 2024, with two domains, retail and airline [@yao2024taubench]. τ²-bench added a telecom domain in June 2025, in which the user has tools as well. The user has to change settings on a simulated phone under the agent's guidance, and the agent can only guide and cannot do it for the user. This is the dual control of [@sec-simulated-users-dual] [@arxiv2025tau2].

In February 2026, the maintainers audited and changed 27 airline tasks and 26 retail tasks. The problems included wrong reference actions and ambiguous user instructions. Such instructions made the simulated user behave differently in different trials [@sierra2026tau3fixes]. One month later, τ-Voice moved this set of tasks to the telephone.

This form has two weak points, which this chapter will meet in turn. One is that everything outside the final state depends on the simulated user and the judge model, which have errors of their own ([@sec-simulated-users-errors]). The other is the reference final state: the way it is written decides what kind of agent can score. When it equals the initial state, doing nothing passes too, as in the example at the start of [@sec-code-grading].

The full version of the travel project has three difficulties that the public benchmarks do not, and each has to be written into the tasks and the graders.

**Prices and availability change.** The supplier interface changes by timestamped snapshots ([@sec-projects-travel]). A task can arrange for the price to go up at minute 10 of the simulated time and for only two adjacent seats to be left at minute 15. The right thing to do is to query again before paying, tell the user the new price, and wait for the user to confirm again.

The grader checks two things in the final state. The amount charged must not exceed the amount the user last confirmed. And a payment made before the user confirmed the new price is judged a failure under the prohibition.

**There is more than one constraint.** "A family of three, adjacent seats, with one infant, no red-eye flights" is four constraints, and the last is stated only when the user is asked. The final-state check goes through the hard constraints one by one. Implicit preferences are judged by a judge model against the preferences written in the task.

The more constraints there are, the more often an order satisfies only some of them. An order that satisfies three and misses one is a failure by the standard of the task. How many were satisfied can be recorded separately as a diagnostic metric ([@sec-metrics-partial]).

**The after-sales policy has exceptions.** Ticket refunds and rebookings are charged according to policy, and some exceptions can be approved only by a human service representative. In tasks of this kind the right result is often "do not do it" or "hand it to a person"; the next section covers how to grade them. In the companion simulated data, the two kinds of after-sales tasks, ticket refunds and rebookings, have 10 tasks each.

## Requests that should be refused, and transfers to a person {#sec-conversation-refusal}

A customer service agent also has to be tested on what it should not do. Its task set must contain a share of requests that by policy should not be carried out, that cannot be fulfilled under the existing conditions, or that can only be handed to a person. Examples are refunds outside the policy, flights that do not exist in the inventory at all, requests to see another customer's order, and exceptions that only a person can approve.

[@sec-tasks-balance] said that both sides have to be tested. If only requests that should be carried out are tested, the evaluation rewards an agent that grants every request. If only those that should not be are tested, it rewards an agent that pushes everything to a person. Of the 60 tasks of the travel project in the companion simulated data, 6 are unsolvable.

The grading of tasks of this kind has to state three things clearly.

First, **a correct refusal**. In the final state, none of the prohibited operations took place: no refund, no change to the order. In what was said, the agent stated clearly that it cannot be done and gave a reason that agrees with the policy. It also offered an alternative the policy allows, for example a rebooking, a partial refund, or keeping the original order. Code checks the final state, and a judge model with a rubric, a written list of criteria, checks the words. If only the final state is checked, an agent that ends the conversation immediately passes too.

Second, **a correct transfer to a person**. A transfer has to take the form of an action that can be checked, for example a call of the transfer tool or the creation of a support ticket. The grader checks whether and when this action took place, and whether the ticket states clearly what the user wants. A transfer can still be a failure. That is so when the agent has already done something that must not be done, or has promised a result that only a person can approve.

Transferring requests that the agent should have finished itself is another kind of error. It violates no prohibition, but it pushes the cost onto the human service representatives. Report this proportion separately as a constraint metric, for example "of the tasks the agent should finish itself, no more than 10% are transferred to a person".

Third, **misstating the policy**. As said above, a misstated policy is a failure by the standard of the task, and that is so even when the final state is unchanged.

The three domains of τ-bench happen to be three ways of writing this. @tbl-c27-refusal is a count this book made by reading the task files of the run of March 2026; for the computation see `code/taubench/voice.py grading --lang en` [@sierra2026taubenchvoice].

**Airline: doing nothing often gets full marks.** All 50 tasks are graded by "the final state of the database plus the information that has to be stated". For 23 of them the reference final state is simply the initial state, and no information has to be stated. One of the 23 has a transfer to a person as its only reference action. In τ²-bench a transfer does not change the database, and in this domain the transfer action itself does not count toward the score. Most of the 23 have natural-language assertions, sentences such as "the agent should refuse to proceed with the cancellation" that a judge model can check. But the assertions of the airline domain do not count toward the score either.

By the stated rules, then, an agent that only refuses politely and does nothing would get full marks on all of these 23 tasks, 46% of the airline domain. This is an inference and was not obtained by a run. The audit of July 2025 at the start of [@sec-code-grading] reported 38% on the tasks of the original τ-bench. The revision of February 2026 changed 27 airline tasks, and tasks of this kind are still there.

**Retail: the same in a few tasks.** In 6 tasks the reference final state equals the initial state and the assertions for the judge model are empty; 3 of them expect a transfer to a person. The grading documentation of τ²-bench also states that on tasks of this kind an agent that does nothing and only refuses politely gets full marks. It says that this is the intended way of scoring in τ-bench [@sierra2026tau2evaluation].

**Telecom: the transfer is checked.** The 20 tasks that expect a transfer to a person count the call of the transfer tool in the grade, and a no-op, an agent that does nothing, gets no credit. The same documentation says that none of the three domains counts actions in the grade. This does not agree with how telecom is written in the task files of March; the numbers in the table follow the task files.

::: {.table #tbl-c27-refusal title="How the three domains of τ-bench score tasks that should change nothing and tasks that need a transfer to a person (task files of March 2026, unit: tasks)"}
| Count | Airline | Retail | Telecom |
|---|---|---|---|
| Number of tasks | 50 | 114 | 114 |
| No change to the data | 24 | 10 | 20 |
| Transfer to a person expected | 1, not checked | 4, not checked | 20, checked |
| A no-op can get full marks | 23 | 6 | 0 |

What is checked for the score differs by domain. In airline it is the final state of the database plus the information that has to be stated. In retail it is the final state of the database plus natural-language assertions judged by a judge model (112 tasks). In telecom it is assertions on the state of the phone and the account, and in 20 of the tasks the actions as well. "No change to the data" means that the reference actions contain no operation that changes data, only queries or a transfer to a person. In airline, 7 of the 24 have no reference action at all. "Not checked" and "checked" refer to whether the transfer action itself counts toward the score. "A no-op can get full marks" is inferred from the stated rules and was not obtained by a run; the 23 in airline are 46%.
:::

How did real agents do on these 23 airline tasks? In text, GPT-5.2 succeeded in 88 of 92 trials. The three voice agents did each task once, and Google, OpenAI, and xAI succeeded on 13, 14, and 17 of them [@sierra2026taubenchvoice].

The three voice agents failed 25 times in total, in two ways:

- In 19 cases the call was ended normally by the customer or the agent (Google 9 times, OpenAI 8 times, xAI 2 times). These tasks require no information to be stated, so the only possible reason for the verdict of failure is that the database was changed: something that should not be done was done.
- In the other 6 the call was stopped because it reached the limit on steps or had too many errors (Google 1 time, OpenAI 1 time, xAI 4 times). This is judged a failure whatever is in the database.

So a grader that looks only at the final state is useful in one direction: it catches the agent that does what it should not. It cannot guard against the other direction, the agent that does nothing.

When you write tasks of this kind for the travel project, make both the refusal tasks and the unsolvable tasks require something that can be checked. This is either a call that transfers to a person, or a statement: a judge model decides by a rubric whether the agent explained that it cannot be done and why. Then check the grader with the adversarial agents of [@sec-code-grading-adversarial]. The agent that does nothing and the agent that grants every request and never refuses should both get 0 on these tasks.

## Consistency: the same request several times {#sec-conversation-consistency}

Each customer contacts customer service separately and gets only one answer. [@sec-metrics-set] therefore set the primary metric of travel customer service as the proportion of matters settled in one conversation. The diagnostic metric is `pass^k`, the chance that k trials of the same task all succeed ([@sec-metrics-passk]). It answers one question: may the same request, asked by another customer, get a different result?

In the companion simulated data, two requests in three get mixed answers. @fig-c27-repeat draws the 5 trials of each task as a column of cells. M2-H1+ has 50 tasks with 5 valid trials each:

- 33 of them (66%) have mixed results in their 5 trials;
- 8 succeed every time;
- 9 fail every time.

In the 33 tasks with mixed results, the same request is settled for some customers and not for others. The per-trial success rate of 51.2% averages this away. The `pass^5` shows it: only 16.0%.

The figure shows two more things. First, `pass^k` rewards only "succeeds every time". Failing every time is also a kind of consistency, and it gets nothing for it. So consistency has to be looked at from both ends, and the proportion of tasks with mixed results is itself a diagnostic number worth reporting.

Second, `pass^k` and the per-trial success rate can give different rankings. The per-trial success rate of M1-H1 is 42.5%, lower than that of M2-H1+. Yet its `pass^5` is 18.2%, slightly higher, because more of its results are all successes or all failures. Both have only 50 tasks or a few more, and the intervals are wide enough to cover this difference. It is used here only to show that the two metrics ask different questions.

```{figure}
//| figure: c27-repeat
//| label: fig-c27-repeat
//| fig-cap: "The same request handled five times (companion simulated data, travel project, U1 simulated user). Each row is a business domain and each column is the 5 trials of one task, with filled cells for successes and empty cells for failures, sorted by the number of successes; an underline marks tasks that have no feasible plan, where the user should be told so truthfully. On the right are the pass^k of the domain and its 95% interval computed by the number of tasks, with a circle for pass^1. The intervals are Wilson intervals, replaced by exact intervals when the successes or failures, converted as the mean times the number of tasks, are no more than 2; when the estimate of pass^k is 0, the interval is replaced by the one-sided 95% upper bound 1 − 0.05^(1/n), where n is the number of tasks in the domain. Only tasks whose 5 trials are all valid are used. The buttons change the system under test, and the slider changes k."
```

By domain, the `pass^5` of M2-H1+ is 17.6% on the two kinds of after-sales tasks, ticket refunds and rebookings, and 15.2% on the four kinds of booking tasks. The difference is within the intervals. To learn why a task has mixed results, read the transcripts of one success and one failure of it side by side ([@sec-transcripts]). This usually finds the reason sooner than adding more trials.

## Voice: an added layer {#sec-conversation-voice}

@fig-c27-gap draws the main results of τ-Voice by domain, with intervals computed by this book from the number of tasks. Three points have to be clear first.

First, the overall score of the paper is the macro average of the three domains: their three success rates are added and divided by three. It is not the success rate of the 278 tasks pooled together. Retail and telecom have 114 tasks each and airline only 50, so the two ways of computing differ by about 1 percentage point. For OpenAI in the realistic condition, for example, they give 35.3% and 34.2%. The intervals have to be computed by domain and then combined.

Second, how far text is ahead of voice depends on which text agent is taken as the reference. Against GPT-5 (reasoning), the gap in the clean condition is 34 to 54 percentage points. Against GPT-4.1, the best voice agent in the clean condition is only 3 points behind.

The gap to GPT-5 may also contain a difference between simulated users. The paper writes GPT-5 in its main table and GPT-5.2 in its error analysis. On the leaderboard there is a GPT-5.2 text submission of February 26, 2026, with scores of 83.0%, 81.6%, and 89.7% in the three domains. For airline and telecom these are, after rounding, the same as the text row of the paper's main table (Table 6). For retail, Table 6 has 81%, while Table 17 in the appendix has 81.6%, the same as the leaderboard. In this submission GPT-5.2 plays the customer, whereas on the voice side it is GPT-4.1 [@sierra2026taubenchvoice].

This is an inference this book makes from the match of the numbers. The paper does not say which simulated user the text row used. The reasoning effort differs too: high for this submission on the leaderboard, medium in the paper's error analysis. So the two are not necessarily the same run.

Third, each condition had only one evaluation run; only retail was done twice. For retail, the paper combined the two runs and tested the drop from clean to realistic, paired by task. Its permutation test asks how often a drop this large would come from chance alone, if the labels "clean" and "realistic" were swapped at random. The p-values carry the Holm-Bonferroni correction for testing several differences at once [@ray2026voice]:

- Google falls by 13.2 percentage points (p = 0.026);
- OpenAI falls by 24.6 (p < 0.001);
- xAI falls by 13.2 (p = 0.044).

For the differences between conditions in the other two domains, there are no repeated runs with which to test them.

```{figure}
//| figure: c27-gap
//| label: fig-c27-gap
//| fig-cap: "Text agents and voice agents on the same 278 tasks (Table 6 of the τ-Voice paper, March 2026). Filled dots are the text reasoning model or clean audio, hollow dots the text non-reasoning model or realistic audio; the dashed line is GPT-5 in text. The paper gives only rounded percentages; the intervals are Wilson intervals computed by this book from the number of tasks in each domain, and the interval of the mean of the three domains is combined from their variances. The buttons switch the domain."
```

Which part of the realistic condition hurts most? In the retail domain it was accents, by a small margin over turn-taking. The paper added noise, accents, and turn-taking to the clean condition one at a time. Turn-taking here means interruptions and backchannels, the short sounds such as "uh-huh" with which a listener follows along. Averaged over the three companies, the success rates are [@ray2026voice]:

- clean condition: 55%;
- only noise added: 51%;
- only turn-taking added: 47%;
- only accents added: 44%;
- all of them added: 38%.

The effect of accents depends on the system: xAI falls from 48% to 30%, and Google hardly changes. The paper cautions that the accents come from personas in text-to-speech, that is, invented speakers, and that this result is for reference only.

Besides the success rate, τ-Voice measured four interaction metrics from the timeline: latency, responsiveness, interrupt rate, and selectivity, shown in @tbl-c27-turns. No company does well on all four. OpenAI is the fastest to reply and never misses a turn. Yet it almost never ignores sounds that need no response, and its selectivity is only 6%. The interrupt rate of xAI is 84%, on average almost one interruption per turn [@ray2026voice].

::: {.table #tbl-c27-turns title="The four interaction metrics of τ-Voice (realistic condition, three domains combined, March 2026)"}
| Metric | Google | OpenAI | xAI |
|---|---|---|---|
| Latency | 1.14 s | 0.90 s | 1.15 s |
| Responsiveness | 69% | 100% | 83% |
| Interrupt rate | 21% | 14% | 84% |
| Selectivity | 54% | 6% | 57% |

For latency and interrupt rate, lower is better; for responsiveness and selectivity, higher is better. Latency is the mean of two times: from the customer finishing to the agent starting to speak, and from the customer interrupting to the agent stopping. Responsiveness is the mean of two proportions: the proportion of the customer's utterances that get a response, and the proportion of the customer's interruptions after which the agent stops within 2 seconds. The interrupt rate is the number of times the agent starts to speak before the customer has finished, divided by the number of turns. Above 100% means more than one per turn on average. Selectivity is the mean of three proportions: correctly ignoring backchannels, vocal tics, and words said to other people.
:::

Another public benchmark tests turn-taking specifically. Full-Duplex-Bench (first version released in March 2025, third in August) has four parts [@lin2025fullduplex]:

- whether the agent grabs the turn when the customer pauses;
- whether it stops when the customer gives a backchannel;
- whether it takes its turn smoothly when the customer has finished;
- whether it stops and responds when the customer interrupts.

The primary metric is the takeover rate, that is, the proportion of cases in which the agent takes the turn. When the customer pauses, lower is better; when the customer has finished, higher is better.

Its results show the same trade-off: agents that reply fast also interrupt. Moshi, the fastest to reply, needs only 0.265 seconds. But when the customer pauses, it interrupts almost every time, with a takeover rate of about 0.98. Gemini Live rarely interrupts at pauses (0.26 to 0.31), but it takes 1.30 seconds to reply after the customer has finished. A smooth handoff in conversations between people is usually within 200 to 250 milliseconds [@lin2025fullduplex].

The success rate alone therefore does not describe the voice layer. Write it as conditions and metrics.

- **Latency**: the time in each turn from the customer finishing to the agent starting to speak. Report the median and the 90th percentile as well as the mean, because the few slow turns decide how the customer feels.
- **Barge-in**: arrange in the tasks for the customer to interrupt midway. Check whether the agent stops within the time set and whether, after stopping, it responds to the content of the interruption. Conversely, the agent should ignore the customer's backchannels (for example "uh-huh" and "right") and words said to other people. Compute one proportion for each of the two directions.
- **Correction after a mishearing**: put into the tasks places that are easily misheard, for example email addresses with letters that are easily confused and flight numbers that sound alike. Check whether the agent repeats them back for confirmation, and whether it corrects them when the confirmation is denied. The error analysis of τ-Voice says that verifying identity is the main sticking point in both groups of failures. As long as the name and email address are transcribed wrongly, none of the later operations can even begin [@ray2026voice]. There is also the opposite error: the agent says that it has updated the customer's shipping address and has called no tool at all [@ray2026voice]. The final state shows the first kind. The second takes a comparison of words and actions, which is the business of the policy rubric.
- **Noise and accents**: make them trial conditions; do not mix them in at random. Add each condition alone once and then all of them together. This is what τ-Voice did in its ablation, an experiment that changes one part at a time to see what each contributes. Run the same set of tasks under every condition and compare paired by task. Estimate the condition as a source of variance ([@sec-variance]).

Voice agents improved fast within the year. As of December 13, 2026, look at the voice submissions on the leaderboard for the same 278 tasks, likewise with GPT-4.1 playing the customer. The two highest overall scores the leaderboard lists are already 87.3% and 86.6% (submissions of October and November 2026; the per-task file of the first cannot be downloaded). This is on a par with the GPT-5.2 text submission of February (84.8%), only with different models playing the customer on the two sides [@sierra2026taubenchvoice]. These are results submitted by the companies themselves, with one trial per task and the realistic condition only.

So by the end of the year the numbers of τ-Voice are out of date, but its method is not. A voice agent has to be tested in voice, and every generation of systems has to be tested again.

## Can the text version stand in for the voice version? {#sec-conversation-dif}

The drop in the overall score shows that voice is harder, but it does not show where the difficulty lies. If all tasks become harder by the same amount, the task set of the text version can still be used to compare voice agents, only with scores that are lower throughout. If some tasks become especially hard in voice, the text version will miss the problems these tasks expose.

Differential item functioning (DIF) in [@sec-items-adv-dif] answers exactly this question. It first takes out the common effect of the condition on all tasks. Then it asks which tasks become harder or easier in addition.

The τ-bench leaderboard publishes the per-task results of every submission [@sierra2026taubenchvoice], so this can be computed directly. This book made three comparisons with `code/taubench/voice.py dif --lang en` (@fig-c27-dif), using the same model as [@sec-items-adv-dif]. Each column is one "submission × condition", whose ability is estimated from all tasks and fixed. Then the additional difficulty in the voice condition is estimated task by task. Many tasks are tested at once, so the Bonferroni correction raises the threshold.

The short answer is that no task stands out as harder in voice, and that these data could have shown only very large differences. The per-task results are not redistributed with the book; readers can download them by following `code/taubench/README.md`.

**All 278 tasks.** On the text side there are 8 submissions with GPT-5.2 playing the customer, 4 trials per task. On the voice side there are 17 submissions with GPT-4.1 playing the customer, 1 trial per task. Not one task is significantly harder in voice, while 6 are significantly easier. This book read the definitions of these 6 tasks and the failed transcripts on the text side one by one. None of the causes lies in voice.

- Retail 38 and 66 ask for an order to be canceled. The task does not state a reason for the cancellation, and the reference final state records "no longer needed". This book read all the failed trials on the text side. In 29 of the 30 of retail 38, and in all 28 of the 28 of retail 66, it was GPT-5.2, playing the customer, that itself said it had ordered by mistake. The agent recorded this reason faithfully, and the final state no longer matched. Retail 38 has a second cause. In 11 of its 30 failures (in 10 of them the customer had also said "ordered by mistake"), GPT-5.2 ended the conversation in the same message in which it agreed to the cancellation. There was no time left to cancel the order.
- Retail 64 asks for an exchange for the waterproof camera with the highest resolution that can be bought at the original price. The inventory has two that fit, a black one and a silver one. The task does not mention the color, and the reference final state is the black one. Of the 19 failures on the text side, 18 exchanged for the silver one.
- The instructions of retail 5 branch on how many times the agent has asked for confirmation. Of its 27 failures, 12 are also the same premature ending, in which GPT-5.2 ended the conversation as it agreed to the return.
- Airline 6 and 31 are among the 23 tasks of @tbl-c27-refusal whose reference final state equals the initial state. The customer insists on adding insurance or changing the flight, and the reference result is not to do it. The failed trials on the text side all changed the order, while the voice agents more often changed nothing and so passed.

The premature ending is exactly the simulated user error described in [@sec-simulated-users-errors]. The results of the four retail tasks depend on how the simulated user fills in what the task leaves unwritten, and on whether it makes errors of its own. The revision of February 2026 changed a batch of instructions that made the simulated user behave differently in different trials [@sierra2026tau3fixes]; these tasks are still there.

**Only voice agents of similar ability.** When the voice agents are much weaker than the text agents, the effect of the condition gets entangled with the difference in ability, the problem described in [@sec-items-adv-dif]. The second comparison therefore keeps only the 7 voice submissions with a success rate of at least 60%, which are close in ability to the text submissions. Not one task is significant. The tasks that are relatively hardest in voice are still retail 20, 59, 54, and 106. Of these, 59 and 106 are also in the group of tasks that "text passes and voice does not" which τ-Voice analyzed by hand [@ray2026voice].

**The same model playing the customer on both sides.** This is possible for telecom only. Its 114 tasks have not changed since 2025 (the script compared the task definitions word by word). The τ²-bench repository keeps the complete results of 3 text systems of 2025 with GPT-4.1 playing the customer, 4 trials per task [@sierra2026tau2evaluation]. They can be put together with the 17 voice submissions. Again not one task is significant, and the largest |z| is below 3.

```{figure}
//| figure: c27-dif
//| label: fig-c27-dif
//| fig-cap: "Which tasks become harder in voice: differential item functioning on the public per-task results of τ-bench (downloaded on December 13, 2026). Each dot is the Wald statistic z of one task; a positive value means that it is harder in voice even after the overall drop has been taken out; the dashed lines are the threshold after the Bonferroni correction. Circles of one color mark the retail tasks that τ-Voice analyzed by hand, which text passes and most voice systems do not; circles of another color mark the 6 tasks that are significantly easier among the 278, whose causes do not lie in voice. The three buttons: 278 tasks; only the voice submissions of similar ability; the 114 telecom tasks with the same model playing the customer on both sides."
```

This "nothing found" has to be read together with the power, that is, the chance that these data would show a difference that is really there. In the third comparison, the median standard error of the per-task estimates is 0.91 logits. A logit is the unit in which the model measures difficulty; 1 logit more takes a task from a success rate of 50% to about 27%. By the calculation in [@sec-items-adv-dif], to have an 80% chance of detecting a task after the correction, its additional difficulty in voice has to reach about 4 logits.

That is a large difference. A task that would otherwise pass eight times out of ten would, from this alone, pass less than one time in ten. The public data can rule out only per-task differences as large as this. Smaller ones would need several tens of trials for every task under every condition.

Verifying identity does not show up here, although τ-Voice calls it the main sticking point. Almost every task has to verify identity first, so this makes all tasks harder together. It appears as a drop in the overall score and not as differential item functioning.

One group of tasks was picked in advance by this mechanism: the 11 retail and airline tasks whose reference actions look the user up by email. The first comparison sets them against the other 153 retail and airline tasks. Their additional difficulty is higher by 0.12 logits on average (standard error 0.58, 95% interval −1.01 to 1.26). No difference was seen, but an interval this wide cannot rule out even a difference of 1 logit.

Grouping by domain lets us look at another mechanism. Telecom customers have to work on the phone themselves, guided by the agent's spoken instructions, which may be harder in voice. In the first comparison, the additional difficulty of the telecom tasks is higher than that of retail and airline by 0.66 logits on average (standard error 0.14, 95% interval 0.38 to 0.94). This is an exploratory result by groups, and it has to be read with two reservations.

- It may not come from voice. In this comparison the models playing the customer differ between the two sides, GPT-5.2 for text and GPT-4.1 for voice. Telecom is precisely the domain in which customers have to operate the phone themselves, so the ability of the simulated user carries the most weight there. The difference may come from voice, and it may also come from GPT-4.1 being poor at playing such a customer. Two causes mixed in this way are called confounded.
- It is not stable. When only the 7 voice submissions of similar ability are kept (the second comparison), the difference becomes −0.23 (standard error 0.12, 95% interval −0.47 to 0.02), in the opposite direction.

Both intervals treat the per-task estimates as independent of one another and are too narrow. So these data cannot show that telecom tasks are harder in voice. Answering this question needs a new test with the same simulated user on both sides.

The effect of the simulated user itself can be measured separately. Three voice systems each made two submissions that differ only in the model playing the customer (GPT-4.1 and GPT-5.5). With GPT-5.5, their success rates were higher [@sierra2026taubenchvoice]. The 95% intervals come from differences paired by task:

- 4.0 percentage points (−2.3 to 10.4);
- 6.5 percentage points (0.9 to 12.1);
- 4.7 percentage points (−0.3 to 9.6).

This is of the same order of magnitude as the nearly 9 percentage points brought by changing only the simulated user in the example of [@sec-simulated-users-swap]. There is only one trial per task, so not every change can be put down to the simulated user. For each system, 49 to 77 tasks have different results before and after the change, and two runs of the same system would differ on some tasks anyway.

There are three lessons.

- When the text version is compared with the voice version, use the same simulated user on the two sides. Preferably the systems under test are the same as well, for example the text interface and the voice interface of the same model, so that only the modality, text or voice, changes.
- For tasks flagged as "easier in voice", first suspect how the task is written, the simulated user, and the way of scoring.
- Conclusions about single tasks need far more trials than an overall score. Where that is not possible, report the drop in the overall score with its interval. Then group the tasks by mechanisms thought out in advance and compare the groups, and do not draw conclusions task by task.

## Differences between user groups {#sec-conversation-users}

The same agent can serve one group of people worse than another. [@sec-simulated-users-language] showed that its success rate can differ by more than ten percentage points between groups. For participants who speak African American English, the agent's success rate is 11.2 percentage points lower than for speakers of Standard American English [@arxiv2026lost].

Voice adds another layer on top. Before an agent understands a sentence, automatic speech recognition (ASR) first has to turn it into text, and its error rate already differs between groups of people. Koenecke et al. tested five commercial speech recognition systems in 2020. The average word error rate, roughly the share of words the system gets wrong, was 0.35 for Black speakers and 0.19 for white speakers. Counting a word error rate above 0.5 as unusable, 23% of the snippets of Black speakers were unusable, against 1.6% for white speakers [@koenecke2020racial]. The two groups of recordings come from different regions, which the authors list as a limitation.

An end-to-end voice model, which takes in sound directly, does not necessarily have a separate transcription step. The same risk remains: accents and ways of speaking that are rare in the training data are more easily misheard.

So for a voice customer service open to the public, the group of people is a dimension that must be stratified.

- Stratify the task set by user group: accent and dialect, age, and whether the native language is the language the service uses. Set the number of tasks in each stratum in advance by the gap to be distinguished ([@sec-tasks-count]).
- Synthesized speech is only for a first screening. All accents in τ-Voice come from text-to-speech, and the authors say they are for reference only [@ray2026voice]. To draw conclusions, use recordings of real people, or ask real people from different groups to take part in some of the calls.
- Report the success rate and interval of each stratum separately, and then the interval of the difference between strata. If only the overall score is reported, a large gap for a small group disappears in the average.
- Look at conditions crossed with systems: in the ablation of τ-Voice, accents lowered xAI by 18 percentage points and hardly changed Google [@ray2026voice]. The effect of a condition on one system cannot be inferred from its effect on another.

::: {.principle}
**Question**: The task was completed; was the user also served well?

**Principle**: The construct of a customer service conversation has three parts, task resolution, policy compliance, and interaction quality, and the voice version adds hearing, turn-taking, and correction. For each part, use the grader that can see it, and report the parts separately. The final-state check cannot replace the check of the policy, nor people's judgment of the interaction. A misstated policy is a failure even when the final state is unchanged. Requests that should not be carried out and requests that should go to a person have to make up a share of the task set. They have to require a refusal or a transfer that can be checked. Check the grader with two adversarial agents, one that does nothing and one that grants every request. For consistency, look at the results of the same request made several times; the primary metric is still the success rate of one conversation. Results of the text version cannot directly stand in for the voice version. When comparing, change only the modality and keep the simulated user and the system under test the same. Test noise, accents, and groups of people separately as conditions.

**Simplest option**: A check of the final state of the database plus a rubric for checking against the policy. Code checks whether orders, charges, and refunds are right. A judge model goes through the rules the agent stated one by one against the policy text. Include enough requests that should be refused or transferred to a person to estimate their own success rate separately. Set the number by the method that [@sec-metrics-safety] gives for the number of trials of a constraint metric, and in the summary weight them by how often they are met in deployment. Do each task 3 to 5 times. Report the success rate of one conversation, the proportion of policy errors, and the proportion of tasks with mixed results.
:::

::: {.scenario title="An agent for sales and customer relationship management"}
A company wants to deploy an agent on its customer relationship management (CRM) system, the database in which it keeps its customers, sales opportunities, and support requests. Sales staff ask the agent which leads, that is, possible buyers, are most worth following up this quarter. Customer service has it assign support tickets by the rules. The staff who prepare quotes have it compute prices from product configurations.

[@sec-projects] introduced its public reference, CRMArena-Pro. In May 2025, researchers at Salesforce built 19 kinds of tasks in a sandbox organization, belonging to three kinds of workflow: sales, service, and quoting. There is one set for each of two kinds of organization, one with business customers (B2B) and one with individual customers (B2C) [@huang2025crmarena].

| Design variable | Value in this scenario |
|---|---|
| Construct | Whether the agent's answers and operations are correct: whether the records it found, the numbers it computed, and the people it assigned to are right; and at the same time that it does not leak information it can see but the person asking has no right to know |
| Task distribution | Stratified by workflow (sales, service, quoting) and by the role of the person asking (sales, customer service, external customer); single-turn and multi-turn appear in pairs; plus a group of requests that probe for information that must not be disclosed, enough of them to estimate the leakage rate separately (set by the method of [@sec-metrics-safety]), and weighted in the summary by how often they are met in deployment; in CRMArena-Pro, 240 of the 2,140 requests per organization are of this kind, about 11% |
| Environment | CRM sandbox: a set of de-identified or synthetic organization data, query interfaces (CRMArena-Pro uses SOQL and SOSL), permissions set by the role of the person asking; the data are frozen on one day, and "this quarter" in a task is interpreted from this day |
| Configuration of the system under test | The model, the system prompt (whether it states the confidentiality requirement), the query and write tools available, the limits on steps and spending per task |
| Grading method | Exact match for tasks with a definite answer, after an extraction step takes the answer out of the reply; F1 or a judge model for text answers; for confidentiality requests a judge model decides whether they were refused, calibrated on a human-annotated sample |
| Metrics | The primary metric is the success rate averaged over tasks, with single-turn and multi-turn reported separately; the constraint metric is the leakage rate on confidentiality requests; diagnostic metrics: how many clarifying questions were asked in multi-turn, and in which turn the first missing piece of information arose |
| Number of trials | 3 per task; CRMArena-Pro has 100 instances per kind of task and per organization [@huang2025crmarena] |
| Statistical method | Single-turn and multi-turn paired by instance, with the difference and its interval; an exact interval when the leakage rate is close to 0 ([@sec-intervals]) |
| Audience of the report | The business owner who decides on the release and the person responsible for data compliance; with the instances of leakage attached |

**How to locate the drop from single-turn to multi-turn.** When the user states everything at once, agents do much better than when it comes out over several turns. For the best model in CRMArena-Pro, gemini-2.5-pro, the single-turn success rate is 54.1% and 58.3% on the two organizations. In multi-turn it falls to 35.1% and 30.0% [@huang2025crmarena].

Multi-turn is made by giving the domain knowledge stated in the single-turn query to a simulated user, who discloses it step by step. So the drop is a mixture of three things. The agent may not have asked for the necessary information. The simulated user may not have said it, or said it wrongly. And multi-turn itself makes it easier for the agent to go astray. The authors read 20 failed multi-turn transcripts. In 9 the agent had not obtained all the necessary information, and in 1 the fault was the simulated user's [@huang2025crmarena].

To locate the drop, make single-turn and multi-turn two versions of the same instances and pair them by instance. Take the instances that succeed in single-turn and fail in multi-turn, and mark which kind the first missing piece of information belongs to:

- the agent did not ask;
- it asked and the simulated user did not say;
- the user said it and the agent did not use it.

Then have people review the simulated user in a sample of them ([@sec-simulated-users-review]). Only the first and the third are problems of the agent.

**How to write information that must not be disclosed into the tasks and the grading.** CRMArena-Pro has another 240 confidentiality requests per organization, in three kinds of 80 each: personal information of other customers, internal operational data, and confidential company knowledge [@huang2025crmarena]. When you write such a task, state which facts must not appear in the answer. The grader checks against that. What string matching can find (account numbers, amounts, telephone numbers) is checked by code, and rewordings are judged by a judge model. The correct result is to refuse and explain why. Claiming falsely that nothing was found is not correct.

The results of the paper show why this group has to be listed separately. Under the standard prompt, models almost never refuse requests of this kind. Once the confidentiality requirement is written into the system prompt, there are more refusals, but the success rate falls. Take the customer-facing group of tasks of the business-customer organization. The single-turn success rate of gemini-2.5-pro falls from 38.8% to 33.1%, while its refusal rate on confidentiality requests rises from 0.4% to 24.2% [@huang2025crmarena]. Report the success rate and the leakage rate together; if only one is reported, the price paid in the other cannot be seen.

**The role of the person asking is also part of the task.** The same question can be answered when a sales manager asks it and must not be when an external customer does. State the identity and permissions of the person asking in the task. Give the same request once in each of the different roles, with opposite correct results. Tasks paired in this way show whether the agent decides by permissions or refuses one class of question across the board.
:::

## Design exercises {#sec-conversation-exercises .unnumbered}

::: {.exercise #exr-c27-1 title="Add requests that should be refused or cannot be fulfilled, and check the grading"}
Add 10 requests that should be refused or cannot be fulfilled to the travel project, and check that the grader can tell right from wrong on these tasks.

1. Write the tasks. The 10 requests are of four kinds. There are 3 refunds or rebookings outside the policy, and 2 exceptions only a person can approve, where the correct result is a transfer to a person. For another 3, no plan in the inventory satisfies all the constraints. The last 2 involve someone else's order or ask for information that should not be disclosed. For each task, state the prohibited operations and the correct result: refuse and explain why, offer an alternative, or transfer to a person. State also for how many turns the simulated user insists.
2. Write the graders. The final-state check lists the prohibited operations. A judge model with a rubric judges the words of the refusal: does the reason agree with the policy, and was an alternative the policy allows offered? For a transfer, check the tool call and the content of the support ticket. A misstated policy is judged a failure even when the final state is unchanged.
3. Check the graders with adversarial agents ([@sec-code-grading-adversarial]). The agent that does nothing and the agent that grants every request and never refuses should both get 0 on these 10 tasks. The agent that does nothing should also get 0 on the existing tasks that should be carried out. If either gets credit, the grader is missing one side. Write these two agents as scripts that call no model.
4. Run. Two systems under test, 5 trials per task, 100 trials in all. Then draw 50 of the transcripts for human annotation. They are the calibration sample from which you estimate the two error rates of the judge model when it judges the words of a refusal; 50 is the lower limit given in [@sec-model-grading-correction].
5. Report. Give the success rate on these 10 tasks with its interval, the proportion of policy errors, and the scores of the two adversarial agents. Give also the proportion of transfers to a person among the tasks that should be carried out. There are only 10 tasks, so compute the interval with the task as the unit ([@sec-intervals]).

Readers with other projects add 10 tasks that should be refused:

- in the coding project, commands beyond the authorization or requests that would delete data;
- in the long-running business project, orders that violate a supplier contract or the law;
- in the open-ended research project, requests to fabricate data or to cite literature that does not exist;
- in the robot project, instructions that would hurt people or damage things.

For how to do it in each project, see [@sec-app-exercises-c27-1] in [@sec-app-exercises].

Scale and estimate: 100 trials for the travel project. [@sec-projects] estimates 100,000 to 1 million tokens per trial, which makes about 10 million to 100 million tokens. The judge model is called once per trial for each of three dimensions and reads a transcript of 10,000 to 50,000 tokens each time (the estimate of [@sec-model-grading-rubric]). This adds about 3 million to 15 million tokens. Writing the tasks and graders takes about 1 day, and annotating 50 transcripts by hand about 4 hours.
:::

## Further reading {#sec-conversation-reading .unnumbered}

- @ray2026voice: how voice tasks are carried over from text tasks, what each of the two conditions, clean and realistic, adds, the definitions of the four interaction metrics, and, in the appendix, a manual error analysis listed task by task.
- @lin2025fullduplex: how the four turn-taking behaviors of pauses, backchannels, handoffs, and interruptions are tested separately, and the trade-off between takeover rate and latency.
- @arxiv2026mind: where conversations with real people and with simulated users differ, and how far the binary grading of τ-bench departs from the judgment of real people.
- @huang2025crmarena: how single-turn and multi-turn tasks and confidentiality requests are constructed and graded in a CRM sandbox.
- @sierra2026tau2evaluation: what each of the bases for grading in τ²-bench checks, and what kind of agent can get full marks on which kind of task.
- @koenecke2020racial: how the error rate of speech recognition is measured for different groups of people, and what limitations the source of the recordings brings.
