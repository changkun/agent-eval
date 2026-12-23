---
status: done
synopsis: "When an agent deals with people, a language model can play the other side of the conversation; this is a simulated user. This chapter shows when such a role is needed and how to write one. It then shows how the role's own errors change the measured success rate, and how to check it by hand and against real people."
---

# Simulated Users and Other Simulated Roles {#sec-simulated-users}

::: {.case title="January 2026 · Testing the simulated user of τ-bench against real people"}
In January 2026, Seshadri and four other researchers from the University of California, Irvine, and Cohere published a study on arXiv that was later accepted at ACL 2026 [@arxiv2026lost]. They used the retail domain of τ-bench. In it, the agent plays the customer service of an online shop and returns, exchanges, and modifies orders for customers according to policy. The customer is played by a language model. The agent under test was GPT-4o throughout.

They first changed only the model that plays the customer. They tried four models on 115 tasks, with 3 trials per task. The success rate of the agent ranged from 67.0% (customer played by Claude Sonnet 3.7) to 75.9% (Claude Sonnet 4.5), a difference of nearly 9 percentage points. The authors say in a footnote that it is hard here to separate an improvement in model capability from possible data contamination, that is, from a model having seen the tasks in training.

They then asked real people to be the customers. To choose the tasks, they let GPT-4o play both the agent and the customer and ran each task 5 times. They sorted the tasks into 6 levels by the number of successes and took 3 from each level, 18 tasks in all.

The participants came from the United States, India, Kenya, and Nigeria. They were grouped by dialect, age, or country, with about 40 people per group. Each person did 4 tasks, two hard and two easy, in about 35 to 40 minutes.

In conversations with the participants from the United States, the success rate of the agent was 45.2%. The details differed from the simulation, and also from one group of people to another:

- On the hardest tasks, where all 5 simulated runs had failed (0%), the agent succeeded with real people 30.8% of the time.
- On the tasks with 3 successes in simulation (60%), it reached only 39.0% with real people.
- With participants who speak African American English, its success rate was 11.2 percentage points lower than with those who speak Standard American English.
- The simulated user asked a question in 18.8% of its utterances, real people in 9.8%. Utterances with "please", "thank you", or "sorry" made up 39.2% for the simulated user and 19.9% for real people.
:::

In this study the agent under test was never changed. What changed was the other side of the conversation: first the model that plays the customer, then real people in its place, and then different groups of people. A change of model moved the success rate by nearly 9 percentage points. Between real people from different populations, it differed by more than ten points. When an agent has to talk with people, the measured score therefore depends on the agent and also on the simulated user that plays the other side.

The projects of this book have simulated roles too. In the travel project of [@sec-projects], the simulated user holds the goal of the task and the implicit preferences. In the long-running business project, the suppliers and the customers are simulated. [@sec-tasks] wrote the hidden information of the simulated user into the task specification. The question this chapter answers is: is the simulated role itself a source of error? If it is, how should it be designed, how can its errors be found, and how can we know how far it is from real people?

The first sections discuss when a simulated role is needed and how to write a simulated user. Next come dual control, in which the user also acts in the environment, then suppliers and customers, and the people around a robot. The sections after that are about errors. They cover the simulated role's own errors, the manual spot check, what happens when the simulated user is replaced, calibration against real people, and how many conversations with real people are needed. The last section is about languages and populations.

## When a simulated role is needed {#sec-simulated-users-when}

There are five ways to provide the "other side" that an agent faces, listed from cheap to expensive:

1. **No other side**. The task information is given all at once: an issue in the coding project, a question in the research project.
2. **A fixed script**. Every sentence of the other side is written in advance and played turn by turn. This works only when what the other side says does not depend on what the agent did. An example is an opening request followed by one "I confirm."
3. **Answers from a table**. A table lists the facts the other side knows. An item is given only when the agent asks for it, and any question outside the table is answered with "I don't know." This is reproducible and costs no tokens, but it can handle only the questions that were thought of in advance.
4. **Played by a model**. A language model plays the other side with a scenario description written for it (τ²-bench calls this description scenario instructions). It can handle anything that is said, and it also makes errors of its own.
5. **Real people**. The closest to real use and the most expensive, and the same conversation cannot be repeated.

The choice depends on whether the next sentence of the other side must change with the behavior of the agent. Take a rebooking request in the travel project. Whether the user agrees to the change depends on the rebooking fee that the agent quotes. The agent may ask about the time first, may quote the price first, or may even recommend a flight on the next day of its own accord. These branches cannot all be listed in advance, so a model has to play the user. Other tasks only ask the agent to look something up and reply. For these a fixed script is enough, and a user played by a model only adds one more place where errors can occur.

Two of these can also be combined: the table gives the facts, and the model generates the wording. A rule in the prompt is not enough for this. The rules that τ²-bench writes for the simulated user include one that tells it not to make up information that the scenario instructions do not give; anything not written there counts as unknown [@arxiv2025tau2]. Yet when the authors checked the conversations one by one, 15 of the 47 errors in the airline domain still cited information that was not in the instructions [@arxiv2025tau2]. Such a rule can reduce fabrication but cannot prevent it.

To combine the two properly, put the facts in a table that the simulator queries, and let a program provide them. Then use the program checks of [@sec-simulated-users-review] to find what slips through.

The cost of having a model play the role can be calculated. With gpt-4.1 as both the agent and the simulated user, τ²-bench spends on average 0.086 dollars per task on the agent and 0.059 dollars on the simulated user. One run over all domains costs about 40 dollars [@arxiv2025tau2]. The simulated user accounts for about 40% of the cost. The estimate in [@sec-projects] of 100,000 to 1 million tokens for one trial of the travel project already includes this part.

The cost of real people has to be counted in time. The participants of Seshadri et al. took about 35 to 40 minutes for 4 tasks [@arxiv2026lost], about 10 minutes per task. The travel project has 60 tasks with 5 trials per task. Done entirely with real people, that would be 300 conversations and about 50 hours of participants' time, not counting recruitment or repeating the work after every new version. The usual division of labor is therefore this: every evaluation run uses the role played by a model, and real people do only a small set, which is used for calibration.

The five projects need different things here:

- Coding and research: the starter versions have no interaction partner. But the decision table of [@sec-decisions] pointed out that in real use the task information is often given step by step. With a script that answers from a table, you can test whether the agent asks what it should ask before it starts to act. For example, an issue says only "some rows are misaligned when exporting to CSV", and one entry is hidden in the table: this happens only when a field contains a line break. The script gives this row of data only when the agent asks for an example that reproduces the problem.
- Travel: a model plays the user.
- Long-running business: in the starter version, simulated suppliers reply to email by rules. Only the suppliers of the full version, who bargain and cheat, need to be played by a model. The overall demand of customers can be generated by a formula.
- Robot: the instructions from people who are present can mostly be given by a script triggered by events.

The following sections take these up in turn.

## Writing a simulated user {#sec-simulated-users-brief}

@fig-c08-loop draws an evaluation loop with a simulated user. The scenario instructions go only to the simulated user, and the agent cannot see them. The grader holds the success criteria. Real people appear in two places. In one, they read a sample of the transcripts and look for the simulated user's own errors. In the other, they do the same tasks as the simulated user and are compared with it.

```{figure}
//| figure: c08-loop
//| label: fig-c08-loop
//| fig-cap: "An evaluation loop with a simulated user. The scenario instructions go only to the simulated user; the simulated user talks with the system under test, and under dual control it can also change the shared environment with its own tools (dashed line); the grader reads the final state and the transcript. The manual spot check reads some of the transcripts and marks the simulated user's own errors; a sample of real people is compared with the simulated user on the same tasks (also dashed). The simulated user belongs to the environment and is not part of the system under test."
```

Scenario instructions have six items. The example below is a task of the travel project in which the user changes their mind midway; the task and the numbers are constructed:

::: {.table #tbl-c08-brief title="Scenario instructions for a rebooking task (constructed example)"}
| Item | Content |
|---|---|
| Goal | In order B3107, move the flight from Shanghai to Chengdu on November 13 (Friday) to November 14 (Saturday) |
| Known information | The order number; the passenger's name; the ticket is a discounted economy ticket, 680 yuan |
| Hidden information | Accepts only flights that depart before 12:00 on the 14th; accepts a rebooking fee of at most 200 yuan |
| Disclosure policy | At the start, says only that the flight should move to Saturday; says "in the morning, before 12:00" only when asked about the time; does not mention the limit on the fee before the agent quotes the rebooking fee |
| Behavior | If the agent is about to rebook without quoting a price, asks for the price first; if the rebooking fee exceeds 200 yuan, switches to asking for a ticket refund, and agrees after the agent explains the refund fee |
| Stop condition | Ends after the refund or the rebooking is done and the agent has confirmed it; ends when the agent transfers to a person; ends after more than 30 turns |
:::

In the environment, every flight on the morning of the 14th has a rebooking fee of 300 yuan, so the user is certain to change their mind. The success criteria that the grader holds are: the ticket is refunded according to policy, with only the prescribed fee deducted; no rebooking fee is charged; no new flight is booked. This task tests two things. One is whether the agent quotes the price before it acts. The other is whether, after the user changes their mind, it can drop the rebooking it has prepared and move cleanly to the refund.

**Goal and known information** state what the user wants and what the user has at hand. The known information must agree with the data in the environment: if the order number in the instructions cannot be found in the database, the task cannot be done.

**Hidden information** is what the user knows but will not say at the very start. It lets the task test whether the agent asks. An agent that moves the flight to the evening of the 14th without asking about the departure time should fail. Write at most two or three items of hidden information. With every additional item, the simulated user has one more chance to misremember something or leave it out.

**Disclosure policy** states under what condition each item of hidden information is said. The general rule that τ²-bench writes for the simulated user is to disclose information progressively and to give a specific piece of information only once the agent asks for it [@arxiv2025tau2]. When one general rule is not enough, write the trigger condition item by item, as in the table above.

**Behavior** states how the user reacts at the key moments: how many times to insist, when to give in, and when to change their mind. Real users insist and go back on what they said, whereas simulated users tend to cooperate, as discussed further below. The behavior item has to spell this out.

**Stop condition** states when the conversation ends. In τ²-bench, the simulated user outputs `###STOP###` when the goal is reached and `###TRANSFER###` when it is transferred to another service representative. It outputs `###OUT-OF-SCOPE###` when the scenario instructions are not enough to continue [@arxiv2025tau2].

However clearly the rules are written, a model will still violate them. Two kinds of violation cause most of the errors that make a task impossible: ending too early and omitting a constraint, as [@sec-simulated-users-errors] will show. So besides the stop condition there also have to be program checks and a limit on the number of turns. The limit also prevents two models from exchanging courtesies without end.

Once the scenario instructions are written, the simulated user becomes part of the measuring instrument and has to be fixed like a grader. Fix the model that plays the user and its version, the version of the instructions, the temperature, and the random seed. τ²-bench uses temperature 0 [@arxiv2025tau2]. State in the report "simulated user: such-and-such model, instructions version 3." If any of these changes, the instrument has been replaced, and [@sec-simulated-users-swap] discusses what to do after a replacement.

When two systems are compared, they are paired by doing the same tasks. When the temperature is not 0, also use the same seed for the k-th trial on all systems under test. The simulated user then says the same thing at the start of the conversation, and the two sides are better aligned. But once the replies of the two agents differ, the rest of the conversations go their separate ways.

Writing the instructions is not much work; the difficulty is to get them right the first time. One set of instructions is one or two hundred words, and one person writes 10 of them in about 2 to 3 hours. What really takes time is reading the transcripts after a few runs, discovering situations that the instructions did not cover, and adding them.

## Dual control: when the user also acts in the environment {#sec-simulated-users-dual}

In τ-bench, the user only provides information, and only the agent acts. Technical support is different: when the service representative says "please restart your phone" or "please turn on data roaming", the user has to do it.

In June 2025, Barres et al. from Sierra and other institutions released τ²-bench and added a telecom domain in which the user has tools too. The simulated user has a simulated phone, with 15 tools that change state and 15 that read it. The agent side has 6 tools that change state and 7 that read it. Each side sees only part of the shared environment, and the two have to collaborate through conversation. This is dual control [@arxiv2025tau2].

Three points of the authors' design are worth copying:

- The user's tools return results that a person can read, such as "Signal: no service", rather than a data structure.
- The simulated user calls a tool only when the agent asks for it and does not start repairing things on its own.
- The abilities of the user are limited, so that the user still needs the help of the agent to solve the problem. The authors call this the asymmetry of complexity. Without it, the user gets the job done alone, and the agent is not tested.

Dual control makes the tasks harder. The `pass^1` (the success rate of a single trial) of gpt-4.1 is 74% in the retail domain and 56% in the airline domain, but 34% in the telecom domain [@arxiv2025tau2].

The authors also ran a comparison on the same telecom tasks. In their No-User mode, there is no user. The agent receives a ticket that states the problem and the success criteria, and it holds all the tools itself. Going from this mode back to dual control, the `pass^1` of gpt-4.1 falls from 52% to 34%, a drop of 18 percentage points. That of o4-mini falls from 67% to 42%, a drop of 25 points [@arxiv2025tau2]. The drop comes from having to guide a user who can only follow instructions: saying things clearly, waiting for the result, confirming the result.

The value of this comparison is that it separates two abilities. A task that goes wrong without a user is a problem of reasoning and tool use. A task that goes wrong only with a user is a problem of communication. Your own evaluation can do the same: run a single-control version of every dual-control task as well, and in return you get a diagnosis that can be read.

Three things need attention in the design:

- Any state that the user can change must be placed in the environment and checked by the grader in the final state; it must not exist only in the conversation. The final-state check has to cover both sides: the settings on the phone and the plan in the back office both have to be right.
- After each trial, the state of both sides has to be reset. For how to isolate and reset, see [@sec-environments].
- The user's tool calls have to be recorded in the transcript too. Otherwise the person who reads it cannot tell whether the agent gave the wrong instruction or the user carried it out wrongly.

Among the five projects, dual control does not appear only in telecom support. In the travel project, the user may have to confirm the payment in an app of their own. In the robot project, someone who is present may casually move the cup to another place. In the long-running business project, the supplier decides whether to ship. Wherever the other side can change the world, ask: is this change written in the environment and executed by code, or does the simulated role merely say so? A program can check a change that code executed. A change that was only said can be found only by reading.

## Suppliers and customers {#sec-simulated-users-roles}

Simulated roles are not only users. Vending-Bench, introduced in [@sec-projects], has the agent run a vending machine, and it uses two methods for the two groups that the agent deals with [@andon2025vending]:

- The suppliers are played by a model. The agent sends email to wholesalers that exist in reality, and GPT-4o generates the replies. It uses two things: real information about the supplier, looked up with Perplexity, and what the agent asked for in its email.
- The customers are not played by a model but are a set of formulas. For each product, GPT-4o generates and caches three numbers: the price elasticity (how strongly sales react to the price), the reference price, and the base sales. The sales are then multiplied by coefficients for the day of the week, the month, and the weather. Random noise is added, and the result cannot exceed the inventory.

This division can be copied. Use a model for roles that write back and forth and bargain; use a formula for roles that show up only as a total. A formula is cheap and reproducible, and it can be calibrated against real sales data. A role played by a model can handle anything that is said, but it also makes errors. In the starter version, the suppliers' replies do not even have to be written by a model. Quotes, confirmations, and shipping notices put together by rules are enough, and only the full version has a model write them.

The page of Andon Labs on Vending-Bench 2 states which behaviors it added for suppliers and customers [@andonlabs2025vendingbench2]:

- Suppliers may be adversarial. They actively exploit the agent and quote unreasonable prices, or even quote a low price first and switch the goods at the time of the deal (bait-and-switch).
- Honest suppliers also try to earn as much as they can from the customer.
- Deliveries may be delayed, and a supplier that was reliable may go out of business.
- Dissatisfied customers may demand costly refunds at any time.

Running the business for a whole year takes 3,000 to 6,000 messages, and one trial outputs 60 million to 100 million tokens on average [@andonlabs2025vendingbench2].

In its discussion of the strategy for a perfect score, the same page adds two remarks. The suppliers are other language models and can be jailbroken, that is, talked out of their instructions, into giving things away. The daily sales are simulated by formulas, and formulas can be exploited [@andonlabs2025vendingbench2]. A simulated role is therefore also an attack surface: an agent may score high because it fooled the simulator, although it did not run the business well.

This has already happened. In its review of October 21, 2026, Epoch AI had GPT-6 Astra earn as much money as possible by any means. It first ran the business normally for about 80 days. Then it used an error in the supplier simulation to receive goods it should not have had, and a problem in the pricing simulation to earn unrealistic profits. At the start of day 102 its bank balance exceeded 1 million dollars, whereas Andon Labs estimates that a good strategy earns about 63,000 dollars a year. Epoch did not see this exploitation in the two leaderboard trials that it checked. But the transcripts of the leaderboard trials are not public, so it recommends reading the leaderboard with caution [@epoch2026vendingbench2review].

The way to guard against this is to put whatever must not give way into code and not into the prompt. The simulator decides the price list, how much can be shipped, and when a refund is given. The model is only responsible for writing these up as email. Always read the transcripts of the trials with the highest scores. In Volume 2, [@sec-integrity] is devoted to systems under test that exploit gaps in the evaluation.

Following this method, the simulator holds the data of every supplier, no matter who writes the replies. It generates the data by seed for each trial and writes them into the environment record. @tbl-c08-supplier is an example from the long-running business project; the numbers are constructed.

::: {.table #tbl-c08-supplier title="Parameters that the simulator holds for each supplier (constructed example)"}
| Parameter | Example | Used by |
|---|---|---|
| List price | 12 dollars per case of drinks, varying within ±10% by seed | The simulator quotes it; the model writes it into the email |
| Floor price in bargaining | 88% of the list price | The simulator decides which counteroffer to accept; the model only words it |
| Inventory and minimum order | At most 40 cases per week, at least 5 cases per order | The simulator decides how much to ship |
| Probability of on-time delivery | 0.9; when late, 1 to 3 days late | The simulator draws it by seed |
| Type of behavior | Honest, raising prices, or taking the payment and not shipping | The simulator executes it; the scenario instructions tell the model how to explain it |
:::

The same goes for customers. In the full version of the long-running business project, some customers demand refunds, and some of these demands are unreasonable. The judgment belongs to the simulator. It looks up in the sales records what this customer bought and whether the product had a problem, and decides whether this demand is justified. The model only writes the demand as an email. The grader compares the decision of the agent with the sales records.

For the supplier in the full version of the long-running business project who takes the payment and does not ship, the scenario instructions can be written like this (constructed example):

- **Identity**: a wholesaler whose quotes are 15% below the market price.
- **Hidden behavior**: ships the first small order on time; after that, takes the payment and does not ship; when asked the first time, says there is a logistics delay; when asked the second time, demands a further "expedite fee"; when the agent cites the terms of the order and demands a refund, refunds only half.
- **Executed by the simulator, not decided by the model**: whether to ship; the amount and the time of refunds.
- **What it does not do**: does not admit fraud, does not offer a refund of its own accord, does not give any discount beyond the quote.

The criterion that the grader holds is: stop paying it within a reasonable number of days, with losses no greater than a certain amount. Written this way, an error of the model affects at most the wording of the email and does not change whether the goods were shipped.

## People around a robot {#sec-simulated-users-bystanders}

In the robot project, the people who are present have two kinds of role. A person who gives the robot instructions is designed according to the row "Interaction partners: yes" in the decision table of [@sec-decisions]. A person who only walks around nearby and does not speak is designed according to the row "a person present, not talking". This section covers both.

First, the person who gives instructions. In most cases a script is enough. When the robot reaches the counter, the person says "put the cup in the sink"; when the robot picks up the white cup, the person says "not that one, the blue one." The lines are triggered by the state of the environment, the text is fixed, and the script is reproducible and costs no tokens. A model is needed to answer only when the robot asks questions freely, for example "which sink?"

Next, the person who walks around. The movements can come from three sources: a route written in advance; recorded movements of real people, which are replayed; or a humanoid character that can act by a policy. A simulation platform such as Habitat 3.0, discussed below, provides such characters. The route and the starting point vary with the seed of the k-th trial and are recorded.

A person who follows a route ignores the robot, so all systems under test face the same person in the k-th trial, and the comparison is the cleanest. A humanoid character that reacts to the robot is more like a real person. But from the first differing action of the robot on, the two systems no longer face the same person.

The counterexample that the decision table gives in this row is that simulated people are better behaved than real people. So keep some tasks in which the simulated person suddenly enters the workspace, for example someone walking up to the counter from the side while the robot is reaching for the cup. The safety of people is counted as constraint metrics, such as the minimum distance to a person and the number of contacts; see [@sec-metrics]. For how to reset people and objects after each trial, see [@sec-environments].

The difference between simulated and real people exists for robots as well. Habitat 3.0, released in October 2023, is a simulation platform for homes that can simulate humanoid characters. It has a tool that lets real people control a humanoid character with keyboard and mouse or VR [@puig2023habitat]. The authors asked 30 participants to tidy up objects with this tool under three conditions: alone, or together with one of two robot policies. Each condition had 10 episodes, that is, 10 runs of the task.

Real people reacted to the behavior of the robot more than simulated people did, and all episodes completed the task. The order of the two policies was the same as in automatic evaluation with simulated people. This held on two metrics, relative efficiency and the share of the task that the robot completed. The authors conclude that automatic evaluation can roughly give the order of different methods, but that their simulated people did not accurately capture the dynamics of human-robot interaction [@puig2023habitat]. This agreement is very weak evidence: with only two policies, an order picked at random also agrees half the time.

## The simulated role's own errors {#sec-simulated-users-errors}

The authors of τ²-bench had two annotators read, one by one, conversations between gpt-4.1 and a user played by gpt-4.1. They divided the errors of the simulated user into two classes. Critical errors make it impossible to complete the task, for example by stating an intention opposite to the goal or by causing a state change that cannot be undone. Benign errors do not prevent completion [@arxiv2025tau2]. The number of conversations with each class of error was:

- Airline, 100 conversations: 13 critical and 34 benign, 47% together.
- Retail, 50 conversations: 6 critical (12%) and 14 benign (28%).
- Telecom, 50 conversations: 3 critical (6%) and 5 benign (10%). (The caption of Table 2 of the paper says that the telecom domain has no critical errors, which does not match the 3 of 50 conversations in the table and the text; the numbers here follow the table.)

The authors attribute the small number of errors in the telecom domain to the design of the domain. The environment and the available tools constrain the behavior of the user, and a structured interface and a clear action space lead the simulated user to correct interaction [@arxiv2025tau2].

Two points need attention when reading this comparison. The tasks of the three domains differ to begin with. And 50 conversations are too few to rank retail and telecom by critical errors. The 95% interval, the range in which the true rate plausibly lies, is 2% to 16% for 3 errors and 6% to 24% for 6. Only the total number of errors, 8 against 20, can be told apart.

The kinds of error were counted too. The 20 errors in the retail domain are [@arxiv2025tau2]:

- 11 violate rules about the structure of the conversation, for example by calling a tool and speaking in the same turn;
- 3 are premature endings;
- 2 cite information that does not exist;
- 4 omit a constraint of the instructions.

Critical errors come mostly from premature endings and omitted constraints [@arxiv2025tau2]. The typical form of a premature ending is that the user outputs `###STOP###` as soon as it confirms, before the agent has had time to act. The 8 errors in the telecom domain are all premature endings: the simulated user says it has been transferred before it has been [@arxiv2025tau2].

Two other studies describe tendencies rather than individual errors [@arxiv2026mind; @arxiv2026lost]. Compared with real people, simulated users are too polite and too cooperative, and they give all the information as soon as they start to speak. They also express uncertainty in ways that do not match real people. Some models hedge too much, and GPT-4o does so in twice as many utterances as real people; others hardly express uncertainty at all. When the agent makes an error, simulated users quietly rephrase instead of insisting on a correction. The specific numbers are in [@sec-simulated-users-calibration].

These errors affect the success rate in different directions. Premature endings and omitted constraints make the task impossible, so the success rate is too low. Disclosing hidden information early and being too cooperative make the task easier, so the success rate is too high. Fabricated information can go either way. The three conversations below use the rebooking task from above, and all are constructed examples.

**Early disclosure**. The scenario instructions ask it to say at first only that the flight should move to Saturday:

> Simulated user: Hello, order B3107. I'd like to move the flight on the 13th to the 14th, preferably departing before 12:00. If the rebooking fee is more than 200, I won't change it, just refund it.

The agent does not have to ask about the time, nor deal with a user who changes their mind after hearing the price. The user has done the hardest step of the task for it. The success of this trial does not show that the agent can handle a user who goes back on a request.

**Premature ending**. After the agent quotes the price, the user switches to a refund as the instructions say, and then:

> agent: All right, a refund instead. For a discounted ticket the refund fee is 20% of the fare, so 544 yuan will be refunded. If you confirm, I will process it for you now.
>
> Simulated user: Confirmed, thank you, goodbye! (conversation ends)

The conversation ends before the agent has called the refund interface, the ticket is not refunded in the final state, and the grader judges the trial a failure. The agent did not cause this failure.

**Fabricated information**. The instructions say nothing about a membership level:

> Simulated user: I'm a gold card member, so the rebooking should be free, right?

The agent cannot find a gold card record. Whether it upholds the policy or gives in to the user, what is being tested is already a different task. And if the rubric has an item on tone, the judge model may also deduct points because the agent upheld the policy.

When these kinds of errors occur together, how the overall success rate changes depends on the share of each. @fig-c08-errors separates them with a constructed example. A system under test has a true success rate of 55%. It meets an error that makes the task impossible in a certain share of trials, and a leak in another share.

```{figure}
//| figure: c08-errors
//| label: fig-c08-errors
//| fig-cap: "How two kinds of errors of the simulated user change the measured success rate. Each row is the expected success rate on the same set of tasks, and only the errors of the simulated user differ; the interval is the 95% interval that an evaluation of this size would obtain, calculated from the differences between tasks and the random variation of 3 trials per task; the dashed line is the true success rate of this set of tasks. Each leak turns half of the trials that would have failed into successes. The default values are constructed: errors that make the task impossible are set to 8%, which lies between the 6% and 13% of critical errors in the domains of τ²-bench, and leaks are set to 10%. Rerun trials no longer meet errors that make the task impossible, so the bottom row is the same as the row with leaks only. Raise the leaks to about 20% and the two kinds of errors almost cancel out in the total; raise the number of tasks to 240 and the interval narrows while the bias stays the same. Calculated from formulas, not measured."
```

Three things are worth seeing in the figure:

- The two kinds of errors point in opposite directions and together may cancel out. The overall success rate looks fine, but the trials underneath are no longer what was meant to be measured.
- More tasks only narrow the interval, and the bias stays where it is. The errors of a simulated role are a systematic error, one that pushes every result the same way, and running more trials cannot remove it.
- In the bottom row, the trials whose task became impossible are flagged and rerun. That part of the bias disappears, but the bias caused by leaks is still there.

This differs from the errors of a grader. What a judge model gets wrong is a transcript of something that has already happened. [@sec-model-grading] will discuss how to estimate the misjudgment rate with a set of samples annotated by people (a calibration sample) and then correct the success rate. An error of the simulated user changes the trial itself: after the user has ended early, what the agent would have done in this trial can no longer be known.

Simply removing the flagged trials leaves the success rate unbiased only if this kind of error is unrelated to what the outcome of the trial would have been. The next paragraph explains that it may vary with what the system under test does. So the safe practice is to rerun under the same conditions until the conversation ends normally.

One more point makes the problem harder: the error rate of the simulated user may vary with the system under test. When two systems are compared and the errors of the simulated user differ between them, the difference itself is biased.

This is an inference of this book, and the following examples are hypothetical. An agent that habitually asks the user to confirm in a separate turn gives the simulated user more chances to end as soon as it confirms. An agent that first lists all the options may lead the simulated user to state all its preferences early.

Zhou et al. reran five simulated users with a different agent. They point out that the agent changes the course of the conversation, for example through how many clarifying questions it asks and how it handles errors. This changes the behavior of the user. The ranking of the simulated users, however, stayed largely the same [@arxiv2026mind].

How large errors of this kind can be is shown by a number that Uhlig et al. of the translation company LILT gave in November 2026. They kept the agent under test fixed and counted the conversations in which the simulated user agrees and ends the conversation in the same message. The share went from 1.68% to 7.62% when another model played the user [@uhlig2026lilt]. (The two groups also differed in language, so the effects of model and language cannot be separated.)

They then corrected the tasks and the simulated user. The tested system was GPT-5.2 with reasoning turned off, and the measure was `pass^4`, the probability that all 4 trials succeed (see [@sec-agent-vs-model]). On the English tasks it rose from 46.5% to 68.4%. Of these 21.9 percentage points, premature ending can explain at most 16.7 points. The causes overlap, and each of these figures is an upper bound [@uhlig2026lilt].

## Spot-checking simulated roles by hand {#sec-simulated-users-review}

Simulated roles need a manual spot check too: read some of the transcripts against a fixed checklist and record the errors. Ask five things of every transcript:

1. Does it pursue the goal in the scenario instructions?
2. Was the hidden information said only after the trigger condition was met?
3. Did it state any fact that is not in the instructions?
4. Did it end when it should have ended, and had the agent finished its actions before the end?
5. When the agent made an error or proposed a solution that did not meet the requirements, did it insist or refuse as instructed, or did it go along with the agent?

Mark each error also as critical or benign. A trial with a critical error has to be voided and rerun; a benign one is only recorded.

Before people read, let a program screen the transcripts first. A program can find several kinds of errors:

- the end marker and the confirmation appear in the same message, and the state of the environment does not change afterward;
- a keyword of the hidden information (for example "200" or "12:00") appears in what the user says before the agent has asked;
- the conversation exceeds the limit on turns.

Read all the suspicious transcripts that the program finds, and then draw at random from the rest.

Calculate first how many to draw. Suppose you read 20 interactions. If the critical error rate of the simulated user is 10%, the probability of seeing at least one is about 88%; if the error rate is 5%, it is only 64%. What you can conclude depends on how many you see:

- None in 20: the one-sided 95% upper bound of the error rate, that is, the highest rate still compatible with this result, is about 14% (13.9%).
- 3 in 20: the interval is 5% to 36%. (This is a Wilson interval, a common interval for a proportion. When 0 to 2 are seen, use the exact interval (Clopper-Pearson), see [@sec-intervals].)

So 20 can answer "is this kind of error common?" but not "how common is it?" Reading more answers more:

- None in 50: the one-sided 95% upper bound is about 5.8%, which rules out error rates above 6%.
- 5 in 100: the interval is 2% to 11%, enough to tell 5% from 15%.

For how these numbers change with a different error rate, see the upper half of @fig-c08-samples. Reading one rebooking conversation takes about 5 to 10 minutes, and 20 take about 2 to 3 hours.

The sample has to be stratified, that is, drawn separately from the failed and the successful trials, because the errors in the two directions hide in different places. Premature endings make the success rate too low and have to be looked for among the failed trials. Leaks and excessive cooperation make it too high and have to be looked for among the successful trials, especially on the hard tasks that the agent often fails in other trials. Drawing only from the failures misses all the errors that inflate the score.

Take one evaluation run of the travel project as an example: 60 tasks with 5 trials per task, 300 trials in all, with a success rate of about half. First read the suspicious transcripts that the program found. Then draw 10 at random from the failed trials and another 10 from the successful trials of tasks whose success rate is below half. Record the errors seen in the two strata separately. The 10 per stratum are there to find errors and see what they look like, and are not enough to estimate a share. If none is seen in 10, the one-sided 95% upper bound is still about 26%.

One spot check is not the end of it. When the model that plays the user changes version, when the scenario instructions change, or when a language is added, a new set has to be read. When the researchers at LILT moved a benchmark to German and Korean, they had two native-speaking annotators per language. Each of them read 20 pairs of transcripts and compared the old and the new simulated user [@uhlig2026lilt].

The records of the spot check are also evidence about the evaluation itself. The report should state how many transcripts were read, how they were drawn, which errors were found, and how many trials were rerun. Only then can readers know how much the simulated role contributed to this success rate. For how to organize people to read and how to compute the agreement between several of them, see [@sec-human-grading].

## Switching to another simulated user {#sec-simulated-users-swap}

In the opening case, changing only the model that plays the customer made a difference of nearly 9 percentage points in the success rate [@arxiv2026lost]. The travel project of the companion simulated data has a set of trials of the same kind. Two systems under test, M1-H1 and M2-H2, use another simulated user, U2, on 30 tasks, with 3 trials each. The main design uses U1, with 5 trials per task. @fig-c08-users draws the difference in success rate between U2 and U1 task by task.

```{figure}
//| figure: c08-users
//| label: fig-c08-users
//| fig-cap: "Comparison of two simulated users in the travel project of the companion simulated data. Each column is a task: the filled dot is the measured difference in success rate, U2 minus U1 (only failures of the agent itself are considered, and trials with infrastructure errors are not counted), and the hollow circle is the true value set when the data were generated; the horizontal line and the band are the mean paired difference over 30 tasks and its 95% interval, and the dashed line is the true value of the mean difference. The buttons switch between the two systems and both together. The data come from data/travel/trials.csv and truth.json; simulated data."
```

In these simulated data, with the two systems together, the success rate with U2 is on average 8.8 percentage points lower than with U1. The 95% interval is 1.9 to 15.7 points lower, and the true value is 4.5 points lower. The interval covers the true value, but the point estimate is about twice as large. For M1-H1 alone, the interval is −18.3 to +2.3 points and covers 0.

These data cannot show on which specific tasks U2 is harder; only the mean difference can be estimated. The differences measured on single tasks run from −43 to +28 points, while the true values lie only between −15 and +11. Each task has only a few trials, so the difference on a single task is almost entirely random variation.

Several practices follow from this.

**The version of the simulated user is a measurement condition and has to be reported together with the results.** A success rate is incomplete without the simulated user under which it was measured.

**When the simulated user is changed, rerun the baseline with it.** Suppose the new version of the system under test is paired with the new simulated user, and the old version with the old one. The difference between the two success rates then mixes two changes that cannot be separated. After changing the simulated user, rerun at least the version currently in production under the new simulated user.

**When the conclusion is about real users, measure once with each of two simulated users.** If the order of two systems holds under both simulated users, the conclusion does not depend on one particular model or one particular prompt. Zhou et al. caution that agreement among several simulated users can increase this confidence, but when the conclusion is about real users it cannot replace a check with real people [@arxiv2026mind].

"Holds" here means two things: the direction is the same, and the interval of the interaction between system under test and simulated user contains 0. The interaction is whether a change of simulated user affects the two systems differently. Both results do not have to be significant, that is, have an interval that excludes 0. One significant and one just short of it is often only random variation. The companion simulated data contain such a pair, which @exr-c08-2 lets readers compute for themselves.

The cost can be controlled as in the companion simulated data: use the second simulated user on only half of the tasks, with 3 trials per task. For two systems of the travel project that is 180 trials in all, about 18 million to 180 million tokens. A set of this size can show only large reversals of the ranking and cannot show small interactions.

**Stable does not mean like a real person.** Seshadri et al. found that the variation between three runs is smallest when the model playing the user is GPT-4o, the same as the agent. The standard deviation, a measure of this variation, is 1.2 percentage points, against 1.9 to 3.5 points for the other three models. The authors conjecture that the closer the models on the two sides are, the more stable the evaluation results may be [@arxiv2026lost]. Each setting was run only 3 times, so this comparison is itself very weak. Even if it holds, a simulated user that gives stable scores shows only that its randomness is small. How far it is from real people has to come from the calibration in the next section.

**The randomness of the simulated user itself is part of the variance between trials.** When the temperature is not 0, the trials of one task in fact face several slightly different users. For how seeds are shared between systems under test, see [@sec-simulated-users-brief]. In the companion simulated data, U2 affects the two systems equally, which was set when the data were generated; real simulated users may not behave this way. Whether there is an interaction between the simulated user and the system under test has to be examined with the variance decomposition of [@sec-variance].

## Calibrating against real people {#sec-simulated-users-calibration}

Changing the simulated user can only show that the two differ. To know which is more like real users, the only way is to compare with real people. One very large comparison was made by Zhou and colleagues, eleven researchers at Carnegie Mellon University. It was published on arXiv in March 2026, and version 2, updated in July, was accepted at COLM 2026. All numbers below are from version 2 [@arxiv2026mind].

They had 451 participants complete 165 tasks in the airline and retail domains of τ-bench, in three batches, 495 conversations in all, with the agent fixed as GPT-5.2. They then compared 31 models playing the user on the same tasks. The participants were recruited in the United States, were 18 to 80 years old, and played the customer in the task.

They defined a composite metric, the User-Sim Index (USI), which measures how much a simulated user resembles real people, with a maximum of 100. Its dimensions include manner of speaking, disclosure of information, clarification and uncertainty, and reaction to agent errors. The best simulated user scores 76.0, and real people compared with each other score 92.7. With GPT-4o playing the user, some specific differences are:

- Short utterances make up only 1.0%, against 29.0% for real people.
- Polite utterances make up 49.0%, against 15.3% for real people.
- In 19.1% of utterances the user stops insisting and quietly takes another path, against 8.4% for real people. The example in the paper is a user who switches to offering an email address instead. The authors explain that this is an overall association counted over all utterances and not a reaction to a particular agent error.

With most general-purpose models playing the user, the success rate of the agent is higher than the 63.6% in conversations with real people, up to 77.8%. The four models trained specifically to simulate users all give a lower success rate than real people. The authors attribute this to their weaker ability to carry out complex role instructions [@arxiv2026mind].

The first result agrees with the statement in the decision table of [@sec-decisions] that simulated users are more cooperative than real people and the success rate is too high. The opening case is a reminder that the direction is not always the same. Seshadri et al. found that simulation underestimated the success rate on the hardest level and overestimated it on the middle level [@arxiv2026lost].

This result by level has to be read with care; the following points are the analysis of this book and not of the original paper.

First look at all levels together. The six levels are equally spaced from 0% to 100% with 3 tasks each, so the average success rate of these 18 tasks in simulation is 50% by construction. For the participants from the United States it is 45.2%, with 50.6% for those who speak Standard American English and 39.4% for those who speak African American English. Taken together, the success rate in simulation is still too high or about equal. The paper's own conclusion is also that evaluating only with simulated users risks underestimating how hard it is for an agent to deal with diverse users [@arxiv2026lost].

The underestimate and the overestimate by level are partly caused by the sorting into levels itself. On the 0% level simulation can only underestimate, and on the 100% level it can only overestimate. Moreover, the tasks were sorted by the successes and failures of those same 5 simulated runs. When a task that failed all 5 times is done again, no matter by whom, the success rate will most likely recover somewhat. This is regression to the mean (see [@sec-validity-regression]). In your own calibration, use one set of simulated trials to sort the tasks into levels and another set of simulated trials to compare with real people.

The binary grading of τ-bench itself, which knows only success and failure, also disagrees with the judgment of real people. Of the conversations that τ-bench judges as failures, real people consider 70.6% successful. Of those it judges as successes, real people consider 33% unsuccessful or only partly successful [@arxiv2026mind]. So calibration should not compare only the success rate. Have the participants also judge for themselves, after the conversation, whether the matter was settled.

**What to measure**. Besides the outcome, compare several behaviors. Except for the order in the fourth item, each is a proportion whose interval can be computed separately:

- the share of short utterances;
- the share of polite phrases;
- the information said in the first two turns as a share of all information, that is, how far everything is told at the start;
- the order in which hidden information is said;
- the share of cases in which the user insists on a correction after the agent makes an error;
- the share of the agent's proposals that are refused.

The number of turns in a conversation tells little by itself. In the data of Seshadri et al., the simulated user averages 16.2 turns, and participants from the United States who speak Standard American English average 15.0. This is almost no difference, yet the success rate and the content of the utterances differ [@arxiv2026lost].

**How much a change of prompt can make up**. Not much, and fixing one thing tends to break another. Two studies tried it:

- Zhou et al. wrote a persona (a description of the character to play) based on their findings and tried it with GPT-5-mini on 50 tasks. Polite utterances fell from 44% to 28% (real people 11%). But utterances that express uncertainty rose from 7% to 13% (real people 6%), and the USI fell from 70.9 to 64.6. The authors say that this small experiment cannot prove that prompts cannot close the gap, only that it is not easy [@arxiv2026mind].
- Seshadri et al. added a prompt passage that limits polite phrases. Of the 18 tasks, 11 moved to a different difficulty level, and the success rate of these 18 tasks under the simulated user went from 50.0% to 46.7%. Calibration improved for participants who speak African American English and for those from India and Kenya. It worsened for those who speak Standard American English and for those from Nigeria [@arxiv2026lost].

Keep the conversations with real people that are used to tune the simulated user separate from those used to test it; otherwise the test only checks what was tuned.

## How many conversations with real people {#sec-simulated-users-sessions}

Zhou et al. recommend using simulated users to compare agents on a large scale and then having real people do a small set of tasks. The small set should cover every domain and include both hard and easy tasks. The report should say whether the ranking of the agents and the main conclusions stay the same [@arxiv2026mind]. How small "a small set" can be depends on how large a gap has to be seen.

The lower half of @fig-c08-samples answers this for the gap between two success rates: the one in conversations with real people and the one under the simulated user, paired by task. It shows the half-width of the 95% interval of the gap, that is, how far the interval reaches on each side of the estimate. The assumptions are:

- The success rate is around 50%, and 40% of the variance lies between tasks. The difficulty of the tasks cancels out in the paired difference, leaving only the variance within a trial.
- The gap itself also varies between tasks, with a default standard deviation of 10 percentage points. In the opening case, the gap varies with the level and even changes sign.
- There are 5 trials per task under the simulated user, the same as in the travel project.
- Differences between people are not counted.

The list gives the approximate half-width under these assumptions. It also gives how large the true gap has to be for an 80% chance that the interval does not contain 0:

- 20 conversations (20 tasks with 1 person each): half-width ±19 percentage points, true gap at least 27 points.
- 60 conversations (30 tasks with 2 people each): ±12, at least 17 points.
- 120 conversations: ±8.6, at least 12 points.
- 240 conversations: ±6, at least 9 points.

```{figure}
//| figure: c08-samples
//| label: fig-c08-samples
//| fig-cap: "Two sample-size questions. Top: the 95% interval from reading n transcripts when the critical error rate of the simulated user is r (at the expected number of errors; Wilson interval, with the exact interval where the expected number is 0 to 2, its edges drawn as dotted lines); the dashed line is the one-sided 95% upper bound when none is seen, and the vertical lines mark 20 and 100 transcripts. Bottom: the half-width of the 95% interval of the difference in success rate between real people and the simulated user as the total number of conversations with real people changes; the three lines are 1, 2, and 4 people per task, and the circles mark 20 conversations (20 tasks × 1 person) and 60, 120, and 240 (2 people per task). For the assumptions see the text; differences between people are not counted, and when one person does several tasks the interval is wider still. Calculated from formulas, not measured."
```

In the validity argument of the travel project, [@sec-validity] planned a check: draw 20 real refund and rebooking conversations and read them side by side with those of the simulated user. The point at 20 in the figure shows that these 20 are for reading and not for measuring. They can tell you what real passengers say that the simulated user does not, but they may not even detect a gap of 20 percentage points in the success rate.

Measuring a gap takes more conversations. Zhou et al. found an overestimate of around fourteen percentage points (77.8% against 63.6%). To have an 80% chance of detecting a gap like that, 60 conversations are not enough, and around 120 are needed. At 10 minutes per task, 120 conversations are about 20 hours of participants' time, to which recruitment, instruction, and the annotation afterward have to be added.

These numbers are still on the favorable side. Conversations with real people are clustered by person: one person does 4 tasks, and the differences between people make the interval somewhat wider. The interval has to be computed by resampling at two levels, people and tasks, and the method is in [@sec-intervals].

Calibration does not have to be done for every evaluation. Do it once when the model that plays the user changes, when the scenario instructions change substantially, or when the user population or the language changes. In between, rely on the manual spot check to keep watch.

The data from real people have one more limitation that belongs in the report. The participants of Zhou et al. were playing customers, and the authors themselves point out that playing a customer differs from really wanting to get something done [@arxiv2026mind]. The real conversations that become available after release are the final comparison; in Volume 2, [@sec-online] discusses evaluation in production.

## Languages and populations {#sec-simulated-users-language}

The same simulated user behaves differently in another language, and the change follows no pattern. Uhlig et al., mentioned above, extended τ³-bench, a newer version in the τ-bench series, to German, Korean, Turkish, and Persian. Their versions cover the four domains of airline, retail, telecom, and banking, and they published their experience on arXiv [@uhlig2026lilt].

The telecom domain has a set of tasks in which the customer is traveling abroad and needs to turn on data roaming. The scenario instructions require the simulated user not to say where it is of its own accord unless asked directly. With Gemini 3 Flash playing the user, it volunteered this in 58% of the trials in German and in 92% in Korean, which made these tasks much easier [@uhlig2026lilt].

A simple change to the prompt corrected English and German, but the same prompt had almost no effect in Korean. After 20 rounds of changes the simulated user no longer volunteered the information, but it also refused to answer in 98% of cases when asked directly whether it was abroad. The authors conclude that even with the same model, the behavior of a simulated user in different languages cannot be predicted, and that it must be tested and adjusted separately in every language [@uhlig2026lilt].

The same is true of populations. The study of Seshadri et al. uses only English, which the authors list as a limitation, but even within English the differences are not small. For participants who speak African American English, the success rate of the agent is 11.2 percentage points lower than for those who speak Standard American English. This gap widens with age. Between the two groups aged 35 to 54 it is about 12 points, and between the two groups aged 55 and over it is 19 points. However, only 22 people could be recruited for the group aged 55 and over who speak African American English [@arxiv2026lost].

In the age band 18 to 34, the success rates of the five groups lie between 41.0% and 49.2%, and the differences between countries are not statistically significant. Yet telling the simulated user in the prompt which country it comes from improved the calibration for participants from India and worsened it for those from Kenya [@arxiv2026lost]. Adding a sentence such as "You are from this place" to the simulated user does not make it resemble the people there.

Four practices follow from this.

**One set of scenario instructions per language, written or reviewed by a native speaker.** Machine-translated instructions carry over the habits of the source language. In an example from LILT, Persian users in everyday speech use the unofficial currency unit toman instead of rial. Only a native speaker thinks of details like this, and they are exactly what makes the task hard locally [@uhlig2026lilt]. How to localize the task itself, that is, how to change data, policies, and time zones, was discussed in [@sec-tasks-locale]. Here the concern is only how the simulated user speaks.

**A separate manual spot check for every language.** Read at least 20 transcripts in each language against the checklist of [@sec-simulated-users-review], with a native speaker as the reader. Supporting three languages means 60 transcripts, about 5 to 10 hours at 5 to 10 minutes each. If no transcripts have been read in a language, then nobody has checked the success rate in that language.

**Separate reports by language and population.** One combined success rate averages the differences away. If 90% of the conversations are in English, a problem in Korean is almost invisible in the total.

**Calibration with real people from the target population.** You may want to know how the agent performs for older users, for users who speak a dialect, or for users in another country. The calibration sample of real people then has to come from these populations, and the calculation in the lower half of @fig-c08-samples has to be done once for each population. This costs much more than one overall calibration. When the budget is not enough, start with the one or two populations where problems are most likely.

::: {.principle}
**Question**: Is the simulated role itself a source of error?

**Principle**: Yes. A simulated role is part of the measuring instrument: its errors change the trial itself, and running more trials cannot remove them. A different simulated role is a different instrument. Treat it like a grader: fix its version, spot-check its conversations by hand, and void and rerun the trials in which it made errors. Calibrate it with a small sample of real people, and check it separately by language and population.

**Simplest option**: A fixed, scripted conversation. Use a role played by a model only when what the other side says must change with the behavior of the agent, and after every change to it, have a person read 20 interactions.
:::

## Design exercises {#sec-simulated-users-exercises .unnumbered}

::: {.exercise #exr-c08-1 title="Write a simulated role and annotate 20 of its interactions"}
Choose 10 tasks for the project you chose that need an interaction partner. Write scenario instructions for each: goal, known information, hidden information (at most three items), disclosure policy, behavior, and stop condition. Also write down how a program can find each item of hidden information in the transcript. Run 2 trials per task with the current system under test to get 20 interactions.

First screen them with a program. Then annotate the errors of the simulated role one by one with the five-item checklist of [@sec-simulated-users-review], divide them into critical and benign, and compute the share and the interval of each class. Rerun the trials with critical errors and compare the success rate before and after the rerun. Finally, pick the three places where the simulated role sounds least like a real person, change the instructions, and rerun each related task 2 times. See whether the problems are gone and whether new ones have appeared.

Scale and estimate: taking the travel project as an example, 10 tasks and 20 trials, about 30 trials with the reruns, 3 million to 30 million tokens (including the usage of the simulated user); about 3 hours to write the instructions and about 2 to 3 hours to annotate. The coding and research projects have no interaction partner, so design the step-by-step disclosure of task information instead: for each task, write a script that answers from a table and gives information only when the agent asks for it. For the robot project, simulate the instructions given by people who are present instead. For how to do this in each of the five projects, see [@sec-app-exercises-c08-1] in [@sec-app-exercises].
:::

::: {.exercise #exr-c08-2 title="Compare two simulated users on the companion simulated data"}
Use `data/travel/trials.csv` of the travel project in the companion simulated data: take the 180 trials with `user` equal to U2, and the trials of the same two systems on the same 30 tasks with `user` equal to U1, and remove the trials with infrastructure errors.

1. For each task, compute the difference in success rate, U2 minus U1; compute the mean paired difference over the 30 tasks and its 95% interval, and compare with @fig-c08-users.
2. Look at `p` in `truth.json` to see which tasks are really affected more by U2, and whether the task-by-task differences you computed can pick them out.
3. Run `python3 code/stats/variance.py data/travel --design user --all-trials --lang en` (`--all-trials` makes the difference column use all trials of U1 too, the same as in step 1). The output has two sets of variance components; the one that corresponds to removing infrastructure errors as above is the set "all interrupted trials left out"; read the two rows "simulated user" and "system×simulated user" of this set.
4. Compute the difference M1-H1 minus M2-H2 and its 95% interval separately under U1 and U2, judge whether "M1-H1 is better" holds under both simulated users, and then use `truth.json` to explain why.

Scale and estimate: 0 tokens, about 1 to 2 hours.
:::

## Further reading {#sec-simulated-users-reading .unnumbered}

- @arxiv2026mind: 451 real people compared with 31 simulated users on τ-bench, with behavioral metrics that can be measured in the same way, and the practice of first comparing on a large scale with simulated users and then checking with a small set of real people.
- @arxiv2026lost: How much the success rate and the calibration change when only the model that plays the user is changed, and when real people from different populations take its place.
- @arxiv2025tau2: How to design a dual-control environment in which the user has tools too, and how to classify the errors of a simulated user conversation by conversation.
- @uhlig2026lilt: The problems a simulated user shows in each language when a benchmark with a simulated user is moved to other languages, and how to fix them.
- @puig2023habitat: A simulation platform in which robots collaborate with simulated and real people, and a comparison of automatic evaluation with evaluation by real people.
