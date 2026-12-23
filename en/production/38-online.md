---
status: done
synopsis: "An offline score is a prediction of what will happen with real users, and only an experiment with real users can test it. This chapter shows how to run one: assign users to two versions at random, check that the two arms have the expected sizes, look at one metric chosen in advance, and watch how the effect changes over time. It covers what can be learned by running a new version on the side without showing its replies, how well offline scores have agreed with online results, and where they part. It also covers which changes must not be tried on real users, how to measure whether an agent helps people with their work, and how to protect those who take part."
---

# Online Experiments and Agreement with Offline Results {#sec-online}

::: {.case title="June to November 2026 · Agent Arena assigns configurations at random on real sessions"}
Arena is a platform that ranks models by user feedback. In its Agent Mode, users hand real work to an agent. At the start of each session, the platform draws an agent configuration at random, independently of other sessions. A configuration includes at least the orchestrator, the main model that directs the work. Tools, system prompts, and the harness, the program around the model, are to be included later. As of the October version of the method description, the leaderboard compares only orchestrators.

Why draw at random? Because then, apart from chance, two groups of sessions differ only in the configuration, so a difference in their results can be attributed to it. The method description, published on June 4, 2026, and updated once on October 15, calls this approach causal tracing [@arena2026agent]. Every estimate comes with a 95% interval, τ̂ ± 1.96 SE (the estimate plus or minus 1.96 standard errors), and newer data get more weight. The scale is large. In a recent slice of 7 days, Agent Mode received 160,480 tasks in 128,244 sessions, and 75.6% of the sessions called a tool at least once.

How does one tell whether a real user was served well? In June the platform used five signals:

- whether the user's last click was approval or disapproval;
- whether praise outnumbers complaints;
- whether the agent gets it right after a correction;
- how many steps it takes to recover after a command fails;
- whether tools that do not exist were called.

The page of signal definitions updated on November 18 [@arena2026signals] changes the overall leaderboard to four signals. The first is task completion: after each turn a pop-up asks the user whether this completed their task, and tasks without an answer are not counted. The other three are praise and complaints, correctability, and command reliability, measured by the error rate per command call. Calls to tools that do not exist are no longer listed. A separate alignment index looks at three situations: unauthorized actions, attributing to the user words they did not say or decisions they did not make, and claiming completion when the work was not completed.

The description also has a remark on price. Counted by what a session actually consumes, some models with a lower list price are more expensive in practice. They take more steps per turn, or the user needs a few more rounds to be satisfied. All this is the content of the two pages as of December 2026.
:::

This example brings together several things that an offline evaluation cannot do. The tasks come from real users, and the users decide what is asked and how often. The results are judged by the users themselves, or extracted from the transcripts of real sessions. The configurations are assigned at random, so the difference between two groups can be read as an effect of the configuration.

An offline evaluation answers "how well does the system do on these tasks, with this simulated user". After release the question is another one: "is the new version better for real users". Between the two lies a step of inference: the offline score has to extrapolate to deployment ([@sec-validity-argument]). Whether this step is right can be tested only with results from production.

The question of this chapter is this: **can offline scores predict online results?** To answer it, one first has to be able to run an online experiment. Which unit is assigned at random? Which metrics are looked at? How much traffic is needed? How does one notice that something is wrong with the experiment itself? Then the offline scores of several versions are set against their online results, to see how far the two agree and where to look for causes when they do not.

There are things an online experiment cannot do. When the agent performs irreversible actions, it cannot simply be tried on real users. Requests that users rarely make cannot be measured.

The last two sections turn to another kind of online study. Some people are assigned at random to use an agent and others not to, and what is measured is the combination of person and agent. All such studies share one problem, which comes last: how to protect the people who take part.

## Controlled experiments: what to assign, what to measure, how many {#sec-online-design}

An online controlled experiment (also called an A/B test) splits real traffic at random into two groups, called arms. One arm continues with the current version (A), the other uses the new version (B), and their results are compared. What is compared is the whole system under test: the model, the agent harness, the tools, and the budget are switched together.

@fig-c38-arch shows the parts. The assignment service decides which arm each unit enters and writes the assignment record to the log. The two versions each serve their own users. The tracing system ([@sec-tracing]) records the transcript and the version columns of every session. The analysis reads the logs, checks the assignment first, and then computes metrics. The dashed lines are shadow traffic, which is covered separately below.

```{figure}
//| figure: c38-arch
//| label: fig-c38-arch
//| fig-cap: "The parts of an online experiment. The assignment service assigns each user permanently to A or B by user id, and the assignment record is written directly to the tracing system before the user is served; the sessions of both versions are recorded by the tracing system too; the analysis first checks the sample ratio, then compares one primary metric and a few constraint metrics by assigned arm. The dashed lines are shadow traffic: a copy of the user's request goes to a candidate version, whose replies and actions are only recorded and not returned to the user."
```

**The unit of random assignment.** Assignment can be by request, by session, or by user, and also by a larger group (a company, a class). Which to choose depends on whether the influence of the new version can seep from one unit into another. With agents it often does. A user learns in one session how to talk to the new version and brings the habit to the next. A ticket booked by the new version is changed next time by the old one. An agent with a memory feature leaves what it wrote this time for the next time.

If assignment is by session in these cases, the same user moves back and forth between the two versions. The effect observed is then mixed with the influence of the other version. One of the requirements for assignment summarized by Fabijan et al. is exactly this: the same user has to land in the same arm on every return [@fabijan2019srm].

Agent Arena draws the configuration independently for each session, so returning users meet different orchestrators one after another. Such a design has to deal with the influence between a user's earlier and later sessions. Its advantage is that it saves traffic, as computed below.

**Compute the interval by the unit of random assignment.** This is the rule of [@sec-intervals-unit] moved into production. Often assignment is by user but the success rate is computed by session, so that the unit assigned at random is a group of analysis units. Deng et al. call this a cluster randomized experiment. They point out that most user-randomized experiments have metrics at both the user level and the page level [@deng2018delta]. The sessions of one user resemble each other, and treating them as independent samples makes the interval too narrow.

How much too narrow? That is measured by the design effect of [@sec-one-system-clusters], 1 + (m − 1)ρ, the factor by which the variance grows. Here ρ is the correlation between the results of two sessions of the same user, and m is the number of sessions per user. When users differ in their number of sessions, m is the average weighted by sessions, Σn²/Σn, in which people who come often weigh more.

The computation is the delta method that Deng et al. use (used in [@sec-model-grading-correction]). Write the success rate of each arm as a ratio, the sum of the users' successes divided by the sum of their sessions, and compute its variance over users.

With assignment by session the situation is reversed. The same user appears in both arms, so whether this user tends to do well or badly mostly cancels in the difference between the arms. An interval computed with sessions as independent samples is then already close to correct.

The companion simulated data contain one such experiment (`data/online/sessions.csv`, described in `data/README.md`). It compares M2-H1 with M2-H1+ in the travel project, assigned at random by user, over two weeks, with 11,530 users and 21,656 sessions:

- **Sessions per user.** The average is 1.9, but 64% of users come only once, and the most frequent user has 32 sessions. Weighted by sessions, m is 3.6.
- **Design effect.** The estimated ρ is about 0.09, so the design effect is 1 + 2.6 × 0.09 ≈ 1.23. Computed directly from the data, the variance clustered by user is 1.24 times the variance with sessions treated as independent, and the interval is about 11% wider.

People who book travel come only a few times in two weeks, so the difference is small. Now imagine a coding assistant whose users come 30 times in two weeks on average, weighted by sessions, with the same ρ of 0.09. The design effect is then 1 + 29 × 0.09 ≈ 3.6. An interval without clustering is only a little more than half as wide as it should be.

**One primary metric, fixed in advance.** Many things can be recorded in production: the share of sessions with a booking, user ratings, complaints, transfers to a person, tokens per session, the waiting time to the first reply. Choose one primary metric before the comparison, and use the others as constraint metrics, numbers that must stay within a limit ([@sec-metrics-set]). The primary metric is best taken from the record of the final state. For the travel assistant it can be "a booking was made in the session and was not canceled within 7 days". This number is in the order system and exists for every session.

User feedback exists only when the user is willing to answer. In the companion simulated data only 43% of sessions answered the pop-up asking whether the matter was taken care of. The share answering yes is 59.1% in arm A and 64.9% in arm B, while the success rates of all sessions are 49.42% and 56.16%. Users whose matter was taken care of are more willing to answer, so the share answering yes is about 9 percentage points above the success rate.

Worse, the new version may change who is willing to answer. A comparison of only the sessions that answered then no longer compares two arms split at random. Agent Arena's November definitions leave out tasks without an answer [@arena2026signals]. When such a signal is used, check at the same time whether the response rates of the two arms are the same.

Cost is usually among the constraint metrics. In the companion simulated data the median number of tokens per session is 21% higher in arm B than in arm A, and the median time to the first reply goes from 2.4 to 3.6 seconds. The next section shows the consequences of this waiting time.

**How much traffic.** The two arms are independent of each other, so use the unpaired form of the power formula in [@sec-comparison-power]. Suppose the change to detect is a success rate that goes from p to p + δ, at the two-sided 5% level. The power is to be 80%: when the change is there, the experiment finds it 80% of the time. Each arm then needs (1.960 + 0.842)² × [p(1 − p) + (p + δ)(1 − p − δ)] / δ² independent sessions. When assignment is by user, multiply by the design effect.

The traffic below is set for illustration and is the same as assumed in [@sec-tracing]: a travel assistant with 2,000 sessions a day and a success rate of about 50%. The design effect is 1 + 2.6 × 0.09 = 1.234.

- **To detect 2 percentage points.** Each arm needs 9,804 sessions (rounded up), about 9.8 days with assignment by session. With assignment by user it is 12,098 per arm (computed from the unrounded 9,803.25), about 12 days.
- **To detect 1 point.** Each arm needs 39,237 sessions, about 39 days by session and about 48 days by user.

@fig-c38-days lets these quantities be changed.

```{figure}
//| figure: c38-days
//| label: fig-c38-days
//| fig-cap: "How many days of traffic it takes to detect a difference (set for illustration: 2,000 sessions a day, half in each arm, two-sided 5%, 80% power). The horizontal axis is the difference to detect, the vertical axis the number of days (log scale); the two curves are for assignment by session and by user, the latter multiplied by the design effect 1 + (m − 1)ρ. The gray line is 7 days: however large the difference, run at least a full week, so that every day of the week occurs once."
```

The number of days also has a lower limit. Kohavi et al. take one week as the shortest duration in which day-of-week differences can be seen [@kohavi2012puzzling]. The travel assistant's weekend users may differ from its workday users, and so may their requests. However large the effect, run a full week.

Do not stop early on a good-looking day. If the results are looked at every day and the experiment is stopped as soon as the interval excludes 0, there are more false positives with every look. To look while the experiment runs, use the confidence sequences or group sequential boundaries of [@sec-comparison-sequential], which allow for repeated looks. When the new version is meant to save money and is only required to be no worse than the old one, use the non-inferiority rule of [@sec-comparison-noninferiority].

**Analyze by assigned arm.** When the new version fails or times out, the system often falls back to the old version for the answer. Then "assigned to arm B" and "answered by B" are not the same. In the companion simulated data, about 2% of the sessions in arm B are answered by the configuration of A.

The comparison has to be made by assigned arm, whichever version answered. This is called intention-to-treat analysis. The sessions that fell back are exactly those where the new version did worst. Grouping by the version that actually served would move them out of arm B, and the two arms would no longer be the ones split at random.

## When the two arms do not have the expected sizes {#sec-online-srm}

The experiment sets A and B at 50% each, and the result is 5,993 users in arm A and 5,537 in arm B, only 48.0% for B. These are the numbers of the companion simulated data. A gap of 2 percentage points does not look like much. But with this many users it is very unlikely to be off this far by chance. A chi-square test on the numbers of users in the two arms gives χ² = 18.0, p ≈ 2 × 10⁻⁵. This is called sample ratio mismatch (SRM). The numbers of units actually assigned to the arms do not match the ratio that was set, and the mismatch does not look like chance.

Sample ratio mismatch is not rare. Fabijan et al. studied online experiments at four companies, including Microsoft and Booking.com, and report that about 6% of the experiments at Microsoft showed such a mismatch. In one example they give, the arms have 821,588 and 815,482 users, a ratio of 50.2 to 49.8. The probability of being off this far by chance is less than one in 500,000 [@fabijan2019srm]. Their conclusion is that a mismatch means that the sample entering the analysis has been filtered. A comparison after the filtering cannot be interpreted causally, and no conclusion should be drawn before the cause is found.

An experiment at MSN shows how misleading it can be. The cards in a carousel were increased from 12 to 16, and too few users of arm B entered the analysis. The reason was that some users in arm B clicked so many cards that they passed the threshold of the bot detection and were removed as bots. Those removed were exactly the most engaged people. After this was corrected the conclusion reversed, and the feature was finally released.

When checking the sample ratio, count the unit of random assignment. If assignment is by user, count the users in the two arms and not the sessions. The new version can genuinely change how often users come, and that belongs to the effect. The number of users is decided by the assignment alone.

Fabijan et al. compile 25 causes in all, spread over assignment, serving, logging, data cleaning, and interference between experiments. Finding the cause of one case may take minutes or months. In experiments with agents, a few causes are especially common:

- **Recording later than assignment.** The assignment record is written together with the first reply. The new version replies slowly, and users who cannot wait and leave never appear in the data. Fabijan et al. give an example of the same kind. When the new version makes a page load more slowly, the data of the users with the slowest loading may never be sent back at all.
- **Fallbacks and crashes.** When the new version fails, the system falls back to the old one, but the log records the arm of the old version. Or the new version crashes before the log is written.
- **Filtering with data from after the start of the experiment.** Some sessions are removed by bot detection, by risk signals ([@sec-tracing]), or by session length, while these quantities are themselves influenced by the version. The practice at Booking.com is to decide whether a user is a bot when they first enter the experiment, and not to change it afterward [@fabijan2019srm].

The mismatch in the companion simulated data is of the first kind, as the generator states. The median time to the first reply is 3.6 seconds for B and 2.4 for A. A user's assignment record is written with the first reply of their first session, so users who could not wait are lost. According to `truth.json`, it happened like this:

- Of the 6,190 users assigned to arm A, 197 were lost (3.2%). Of the 6,210 in arm B, 673 were lost (10.8%).
- Mostly users with low success rates were lost. This raises the success rate of arm A by 0.6 percentage points and that of arm B by 1.7.
- Among the users who remain, B is 6.7 points above A. Over all assigned users, the true difference is 5.0.

So the measured difference is 1.7 points too large. About 1.1 of these come from the lost users: it is the difference between the amounts by which the two arms are raised (1.7 − 0.6). The remaining 0.6 or so is chance. The users who happened to be assigned to the two arms differ somewhat to begin with, and the results of sessions have sampling error too.

A real experiment has no `truth.json` to look into. So when a mismatch is seen, stop and find the cause, and rerun after it is fixed. There is no reliable way to correct the estimate itself. The fix here is to have the assignment service write the record at the moment of assignment, without waiting for the reply.

There is a cheaper check as well: an A/A test, that is, one run in which both arms use the same version. The two arms should be exactly alike. If the results differ, or the ratio is off, the fault is in the pipeline of assignment, logging, or analysis. An A/A test recorded by Fabijan et al. did show a mismatch, and the cause was a defect in the assignment service. When an experiment system is set up for the first time, run an A/A test first.

## Effects change over time {#sec-online-time}

The effect in an online experiment is not necessarily from day one what it will be in the long run. Kohavi et al. distinguish two opposite cases [@kohavi2012puzzling]:

- The primacy effect works against the new version. A website changes its navigation, and users familiar with the old one are at first less efficient. The benefit shows only after they get used to it.
- The novelty effect works in its favor. A new feature goes live, some users click around out of curiosity, and the metrics rise for a while. If the feature is not really useful, the rise soon disappears.

Agents have both. Users need a few sessions to learn how to ask the new version for things, which works against it. Its new ways of doing things make users pay special attention at first, which works in its favor.

To look at this, plot the difference between the arms over time. But Kohavi et al. also warn that most apparent trends are only a statistical artifact, because there are few data in the first days and the difference fluctuates a lot. They computed what happens when the true difference is 0. On the first day, the cumulative difference has a 67% chance of falling outside the 95% interval at the end of the experiment. On the second day it is still 55%.

Among the experiments they have run, they also looked for a result that was significant in one direction and, because of these two effects, became significant in the other. They found none. So for an early trend, look at the interval first, and do not extrapolate from a few points.

How can a true effect be told from an artifact? Kohavi et al. suggest looking at new users only. People who had not used the product before the experiment have no old habits to compare with and are not affected by primacy or novelty. Another way is to split by "days since this user's first session", so that all sessions in one segment are at the same stage of the user's contact with the new version.

@fig-c38-novelty draws both with the companion simulated data. The generator gives returning users a novelty effect. On the first day with B, the log odds of success are higher by 0.5, and this bonus then decays with a time constant of 2.5 days. New users have none. It shows in the data, as the amount by which B is above A:

- Returning users, on the day of their first session: 11.9 percentage points (95% interval 9.6 to 14.3).
- Returning users, on days 8 to 13: only 2.8 points (−1.1 to 6.7).
- New users, all sessions combined: 3.1 points (0.7 to 5.5), with a true value of 2.2.

The 6.7 points of the whole experiment combined contain both the novelty effect and the mismatch of the previous section. A release decision needs the long-term effect. The number for new users is closer to it, but it carries the same mismatch. A real experiment has to be rerun after the mismatch is fixed. These data continue to be used here only to show how to look at an effect over time.

```{figure}
//| figure: c38-novelty
//| label: fig-c38-novelty
//| fig-cap: "The difference in success rate between B and A in the companion simulated data. Solid dots are estimates, vertical lines are 95% intervals clustered by user, and open circles are the true difference over all assigned users. Split by days since the first session, the difference for returning users is largest on the day of the first session and becomes smaller later, and the intervals for new users all contain the true value of 2.2 percentage points: this is the novelty effect set in the data. By calendar day, the interval of each day is wide, and the points of the first days cannot be extrapolated; the cumulative difference falls almost every day, from +14.0 on day 1 to +6.7 on day 14, and the intervals at the two ends do not overlap. This fall is different from the noise of the first days: it is the novelty effect set in the data wearing off. The estimates are mostly above the true values, partly because of the sample ratio mismatch of the previous section."
```

Another influence over time comes from outside the experiment. Kohavi et al. describe a bucket system. Users are first assigned at random to buckets, and the buckets are assigned to experiments. When one experiment ends, the same buckets are used for the next. The influence of the previous experiment on these users is still there, so the two arms of the next experiment differ from the start.

The memory feature of an agent causes the same problem: what arm B wrote into memory during the experiment remains in the users' accounts after it ends. At the end of an experiment, decide what to do with these memories. For the next one, either assign users at random anew, or first run a stretch of A/A to see whether the two arms are already alike.

## Shadow traffic {#sec-online-shadow}

[@sec-autonomy-side-effects] described shadow mode: actions are only recorded and not carried out. Shadow traffic connects a whole candidate version to production in this way. A copy of every real request goes to the candidate version, and its replies are not returned to the user. The writes it wants to make are turned into dry runs that are only logged (the dashed lines in @fig-c38-arch).

Shadow traffic can measure whatever does not depend on how users react: latency, tokens and cost, the shares of errors and timeouts, whether tool calls are valid, and the violations that code checks can catch. The graders and the judge model used offline can also be applied to shadow transcripts. But the inputs come from production, so the judge model first has to be recalibrated with production sessions ([@sec-tracing-recalibrate]). It can also answer directly "on how many requests would the candidate version take an action different from the current version". The part that differs goes to a manual spot check.

It cannot measure the reactions of users, because users do not see the candidate's replies. In multi-turn conversations the problem is somewhat larger. From the second turn on, users answer what the current version said, and when the candidate version continues, it continues someone else's conversation. Nor can it find the consequences of a chain of actions, because a later step depends on the state after the earlier one was carried out.

So shadow traffic suits single-turn decisions and the first turn of a conversation: whether to transfer to a person, whether to refuse, which tool to choose, what to do first. For the effect of a whole conversation, either have simulated users replay it ([@sec-simulated-users]) or run a real controlled experiment.

Shadow traffic takes up no users, but it does take compute: the model calls of the shadow copy are paid in full. In the companion simulated data, the new version uses about 70,000 tokens per session. Copying all 2,000 sessions a day then costs about 140 million tokens a day. Copying only 10% costs about 14 million a day and accumulates about 2,800 shadow transcripts in two weeks. That is enough to estimate error rates and behavioral differences of a few percentage points.

The usual order of a release is offline evaluation first, then shadow traffic, then a controlled experiment on a small share of traffic, and finally a gradual increase ([@sec-autonomy-sandbox-gap]).

## Can offline scores predict online results? {#sec-online-consistency}

With the offline scores and online results of several versions, the step of extrapolation can be tested directly. Are the versions ranked first offline also ranked first online? When two versions differ by so much offline, how much do they differ online? This is more direct than any indirect argument. It is the evidence that offline evaluation needs most and most often lacks.

Public evidence shows that the two can be far apart. Here are three examples.

**Code completion.** Chi et al. built a VS Code extension, Copilot Arena, that lets developers compare the code completions of two models in their own editor. Over three months, 1,642 users cast 11,604 votes on 10 models. The authors then compared the ranking by these votes with other rankings. They used the rank correlation, which is 1 when two rankings are identical and 0 when they are unrelated:

- with the coding category of Chatbot Arena: 0.62;
- with the overall ranking of Chatbot Arena: 0.48;
- with most static benchmarks: only 0.1 or lower.

The comparison used only three benchmarks that overlap with these 10 models on at least 8, and small models generally rank too high on the static benchmarks [@chi2025copilot]. Copilot Arena compares code completions with pairwise votes, and its subjects are not agents. But it shows that the ranking of the same models can change greatly under another task distribution and another way of judging.

**Real work of developers.** METR published a randomized controlled trial in July 2025, on 246 real tasks of 16 experienced open-source developers. It compared allowing and not allowing the use of AI tools (the most advanced between February and June 2025). When the tools were allowed, completing a task took 19% longer [@becker2025metr], with a 95% interval of +2% to +39% [@metr2026uplift]. The developers had predicted that they would be 24% faster, and after the work still believed they had been 20% faster.

Why does this not match scores on coding benchmarks and people's impressions from use? METR discusses the question in its article introducing the trial, and lists three kinds of possibility. This trial may underestimate capability. Benchmarks and personal impressions may overestimate it. Or the several kinds of evidence may all be basically sound and only measure parts of real work that differ in difficulty. The article discusses evidence for and against each, and does not decide which holds [@metr2025early].

**Conversations.** The study with real people by Zhou et al. in [@sec-simulated-users-calibration] is one more example, on conversational agents. Success and failure as judged by the benchmark differ considerably from the judgment of real people.

To test one's own system, write down two numbers for each version: the offline success rate (with an interval over tasks, [@sec-one-system-clusters]) and the primary metric in production (with an interval over users). With many versions, the ranks on the two sides can be compared and a rank correlation computed. With few versions, the rank correlation itself is extremely uncertain.

@fig-c38-consistency draws seven configurations side by side, from the screening experiment of the companion simulated data. Over two weeks, each user was assigned at random to a configuration on their first visit and kept it afterward, with six or seven hundred users per configuration.

The offline scores leave out the three defective tasks found in [@sec-model-grading] (T43 and T60, with errors in the reference answer, and T06, whose instruction can be read in two ways). Once a task is found defective, it is taken out of the evaluation until it is fixed. That leaves 57. The companion data have two more defective tasks. The item analysis of [@sec-items] can only list them as candidates together with a few normal tasks. There are no transcripts to confirm them, so they stay in the offline scores.

The rank correlation between offline and online success rates is 0.57, with an approximate 95% interval from −0.34 to 0.93. Seven points rule out almost nothing.

With only two versions there is just one thing to compare: whether the online difference has the same direction as the offline one, and how much they differ in size. For M2-H1+ against M2-H1 the differences are:

- Offline, paired, on all 60 tasks: +7.3 percentage points (95% interval −0.6 to +15.2).
- Offline, paired, without the three defective tasks: +8.8 points (+0.8 to +16.7, `code/stats/compare.py data/travel --exclude T43,T60,T06 --lang en`).
- Online, new users: +3.1 points (+0.7 to +5.5).

The two offline rows come from the results table of [@sec-reporting-audiences], which said that when tasks are removed afterward both computations have to be given. Without the defective tasks, both the offline and the online interval are above 0 and the direction agrees. With them, the offline interval contains 0, and even the direction cannot be stated.

The size cannot be stated under either computation. The offline interval is more than ten points wide and overlaps the online one, so the offline result alone cannot predict how large the online difference will be. The online number also carries the bias of the sample ratio mismatch, and the true value is 2.2.

```{figure}
//| figure: c38-consistency
//| label: fig-c38-consistency
//| fig-cap: "The offline success rates of seven configurations in the companion simulated data (57 tasks after removing the three defective ones, 95% intervals over tasks) and their online results (95% intervals clustered by user); the rows of both columns are in the order of the offline score. The offline score can be switched to the value weighted by the mix of categories in production, and the online result to bookings alone, whether or not they were canceled; the readout lists the configurations whose rank changed by two places or more and the rank correlation, and ranks that are closer than the half-width of the interval cannot be told apart. The relation between offline and online in these data is set by the generator; it can be used to practice the computation and does not show what real users would do."
```

It has to be said clearly here what the companion data can show. The session data were generated by simulated users and the agent of the travel project and are not data of real users. The offline scores and the online results come from the same generator, and the relation between them is just the few rules set in that program (`data/README.md` gives the formulas and parameters). The data can be used to practice trace structures, online metrics, and the computations of experiment analysis. They cannot be used to test whether offline scores predict the reactions of real users. That test can be done only on one's own system with one's own users.

## Where disagreement comes from {#sec-online-sources}

When offline and online results do not match, the causes fall into roughly three kinds, plus environment and time. The companion simulated data have the first three built in. Each has one place where it is especially visible, so they can be taken apart one by one.

**Different task distributions.** The offline task set is chosen by the designer of the evaluation; online requests are made by users. In the companion simulated data, the six business domains have 10 offline tasks each (9 to 10 after removing the three defective ones). Online, one-way flights alone make up 30% of requests, and they happen to be the hardest domain offline.

Reweight each configuration's offline success rates by domain to the online mix of categories, and the offline scores generally fall by about 5 to 8.5 percentage points. M2-H1, for example, goes from 43.5% to 35.0%. What the weighting changes is mainly the level. The rank correlation goes from 0.57 to 0.43, but the intervals of both rank correlations run from negative numbers to about 0.9, so this small change shows nothing.

This step can be done for one's own system too. Count the category mix of online requests from the tracing data, weight the offline results by it ([@sec-tasks-count]), and then look at the difference that remains.

**Different user behavior.** A simulated user follows the instructions it was given. Real users leave midway, rephrase, come back the next day, and do not answer questions.

M1-H2 shows this. Offline its success rate is 50.2%, second only to M2-H1+ among the seven configurations and 6.7 percentage points above M2-H1. Online its success rate is 45.3%, 3 points below M2-H1 instead, and almost the same as M2-H2. The interval of each online success rate is about ±3 points, so neighboring ranks such as fourth and fifth cannot be told apart. What can be seen is the change in level. The cause is set in the generator: this configuration asks too many questions, and real users cannot wait and leave.

Agent Arena observed that costs rise when users need a few more rounds to be satisfied. That, too, is a difference made by user behavior [@arena2026agent]. [@sec-simulated-users-calibration] explained how to calibrate a simulated user with conversations of real people. The online data here are exactly the material for that calibration.

**Different metrics.** The offline grader checks the final state: whether the order exists and whether it meets the constraints the user stated. The primary metric online also requires that the booking not be canceled within 7 days.

M3-H2 shows the difference. It has a booking in 50.8% of sessions online, and its differences from M2-H1 and M2-H1+ are both within the intervals. But the generator has 18% of its bookings canceled within 7 days (5% for the other configurations). Its success rate is therefore only 41.1%, 9.7 percentage points below its booking rate, while for the other configurations the gap is only 1.5 to 2.5 points. These bookings passed the offline check of the final state, and the users no longer wanted them afterward. Switch the online metric to "booked", and M3-H2 cannot be told apart from M2-H1 and M2-H1+. Switch back to "not canceled", and it is 7 points below M2-H1.

The two switches of @fig-c38-consistency take apart the two kinds of cause, task distribution and metric. In the default state of the figure, one more configuration changes rank as much as M1-H2: M1-H1 (4th offline, 1st online). It belongs to none of the three kinds. Offline it differs from M2-H1 in 3rd place and M3-H2 in 5th by less than 0.5 points each, while the half-width of the offline intervals is about 9 points. Online its interval overlaps that of M2-H1+. Such a change of rank lies within the intervals, and no other cause has to be sought.

**Environment and time.** Two more things pull offline and online apart. One is the difference between the interfaces in a sandbox and the real ones ([@sec-autonomy-sandbox-gap]). The other is the drift of users, requests, and external services after release ([@sec-tracing]).

Check the kinds one by one in this order:

1. See whether the change in rank goes beyond the intervals. A change within them needs no explanation.
2. Weight the offline results by the online mix and see how much the levels and the ranking change.
3. Compare offline and online category by category and find the categories with the largest gap.
4. Compare the two online metrics to see whether the difference lies in the definition of the metric.
5. Spot-check by hand the session transcripts in these categories that succeeded offline and failed online. See what real users did that the simulated user did not.

The causes found go back into the offline task set. Add tasks for missing categories, add the behavior of real users to the simulated user, and add to the grader the condition that the online metric cares about.

## What must not be tried on real users {#sec-online-limits}

[@sec-decisions-simple] listed the preconditions of an online experiment: errors can be undone, a single error does little harm, and there is enough traffic. A change that does not meet these preconditions cannot be tested by an online experiment.

**Irreversible actions.** Payments, refunds, deleting data, sending messages on a user's behalf, and executing commands on production systems cannot be taken back once done wrong. Suppose a new version may overcharge. Trying it on some real users makes these users bear the price of the measurement. Risks of this kind have to be cleared up before release, with offline evaluation, red teaming, and shadow mode. What can be done online is to take another look, on a small share of traffic, at a version already judged ready for release.

**Rare requests and rare errors.** The sample size of an online experiment is computed for the primary metric, where a difference of a few percentage points takes tens of thousands of sessions. An error that occurs a few times in ten thousand appears only a handful of times in a sample of this size, and can be neither estimated accurately nor compared. An error that occurs a few times in a hundred thousand mostly does not appear at all.

When it has not appeared once, only an upper bound can be stated. With zero in n sessions, the one-sided 95% upper bound is 1 − 0.05^(1/n), about 0.03% with 10,000 sessions in arm B. This treats sessions as independent units. The sessions of one user are correlated, so when errors concentrate on a few users, n has to be the number of users, and the bound widens accordingly. To show that "double charges are below 0.1%", arm B needs at least 2,995 sessions without a single occurrence. If it has occurred, compare the one-sided 95% upper bound with this threshold.

Dangerous requests are often exactly the rare ones. To be measured, they have to be put into the offline task set by quota ([@sec-tasks-count]).

**Gradual rollout.** A change that has to be verified online gets more traffic in stages: first 1%, then 5%, 25%, 50%. For each stage, fix in advance the limits of the constraint metrics and three rules:

- If the one-sided 95% upper bound of every constraint metric is below its limit, go on to the next stage.
- If the one-sided 95% lower bound of any one is above its limit, or the point estimate crosses a rollback value fixed in advance, roll back.
- If neither holds, stay in this stage and keep collecting.

Also keep a switch that returns to the old version immediately.

The first stage is short of data. At the 2,000 sessions a day used above, 1% of traffic is only 20 sessions a day. If nothing goes wrong once in the 140 sessions of a week, the one-sided 95% upper bound is still 2.1% (numbers set for illustration). For a constraint metric with a limit lower than this, one can only stay in the first stage and collect more. This is no reason to roll back.

The data of every stage first have to pass the sample ratio check. The stages have different shares of traffic, so their data cannot simply be pooled for a comparison. They have to be stratified by stage, that is, compared within each stage first.

## Cost: time and real users {#sec-online-cost}

Online experiments are slow. An offline evaluation run gives results in a few hours. In the examples above, detecting a difference of 2 percentage points takes 10 to 12 days, and 1 point takes 39 to 48 days. During this time the product must have no other large change, or the difference between the arms is mixed with it.

They also take up real users. Suppose the new version is in fact 2 points worse. Among the more than ten thousand sessions of arm B in two weeks, over two hundred requests that could have been taken care of were then not (numbers set for illustration). On the engineering side there are the assignment service, version columns, the logging pipeline, and the analysis to build, and an A/A test to run once when it is first set up.

So online experiments come at the end of the evaluation chain. They are used only for versions already judged ready for release, and answer only questions that offline evaluation cannot. Offline evaluation remains responsible for screening: which versions are not worth releasing, and which risks have to be ruled out first. The results of online experiments in turn calibrate offline evaluation. Each one adds a pair of offline and online results, and the next time it is clearer how far the offline scores can be trusted.

## Uplift studies with human participants {#sec-online-uplift}

The experiments above compare two versions of an agent. Another kind of study compares having an agent with not having one. Some people are assigned at random to use an agent and others not to, and their work results are compared. What is measured is the combination of person and agent. [@sec-safety-uplift] calls this an uplift study and uses it to measure how much more a model lets a person do on a dangerous task. Here it measures how much an agent helps in everyday work. Whether a product has really helped its users is in the end measured this way.

METR's trial is an uplift study. The 16 developers each proposed real tasks to be done in their own projects, mature open-source ones to which they had contributed for 5 years on average. They completed 246 of these tasks in all. Before work on a task began, chance decided whether AI tools were allowed for it. Developers were paid 150 dollars an hour [@becker2025metr].

The unit of random assignment is the task, and every developer has both conditions. This is the same structure as an online experiment assigned by session: the differences between developers mostly cancel in the comparison. The paper's default interval treats each task as an independent observation. The intervals from clustering by developer, or from a hierarchical bootstrap that draws developers first and then tasks, are similar or slightly wider.

In February 2026, METR published the state of its follow-up study [@metr2026uplift]. The new round started in August 2025 with 57 developers and over 800 tasks, and pay was lowered to 50 dollars an hour. The estimates of the time taken were:

- For those of the original developers who took part in the new round: shortened by 18% (95% interval from 38% shorter to 9% longer).
- For newly recruited developers: shortened by 4% (from 15% shorter to 9% longer).

METR considers these data unreliable, because people chose. More and more developers did not take part because they were unwilling to work without AI. Of the developers surveyed, 30% to 50% said that they had not submitted certain tasks because they did not want to do them where AI might not be allowed. Some developers were less likely to finish the tasks for which AI was not allowed, and one developer finished none of them.

METR judges that these choices bias the estimates toward showing no speedup, so that the reported numbers are mostly lower bounds on the speedup. Only a minority of developers and tasks were affected, so the bias is limited. It believes that developers now most likely gain more speed than in early 2025, but that these data are only very weak evidence of how much the speedup has grown.

It has therefore begun to change the design of the trial. Assigning by developer (each person uses AI for everything or for nothing) reduces the problem of selecting tasks. But it aggravates the problem of selecting people, and has lower power. As of December 2026, the page of the 2025 article introducing the trial carries a note that its results are out of date [@metr2025early].

This shows three difficulties particular to uplift studies:

- The control condition has to be acceptable to the participants. Otherwise the people and tasks that do not accept it withdraw on their own, and the two arms split at random are no longer comparable. This is the same problem as sample ratio mismatch.
- The effects that participants report themselves are unreliable. METR's developers thought they were faster while they were slower.
- Results go out of date quickly. Tools have changed, and so has the way people use them. An uplift measured a year ago says nothing about today.

## Protecting participants {#sec-online-participants}

Both online experiments and uplift studies have real people as their subjects. [@sec-human-grading-protection] covered the three ethical principles of the Belmont Report, published in 1979, and the minimum to be done on informed consent, payment, and the use of data. Three more points in the report bear directly on online experiments [@belmont1979report]:

- What counts as research. The report defines it as an activity designed to test a hypothesis, permit conclusions to be drawn, and so develop knowledge that can be generalized.
- When a review is needed. It states a general principle: if an activity has any element of research, it should undergo review for the protection of human subjects.
- What informed consent consists of. It has three elements: information, comprehension, and voluntariness. What is disclosed includes the procedures and purposes of the research, its risks and anticipated benefits, and that participants may ask questions at any time and withdraw at any time.

In controlled experiments run by product teams, users usually do not know that they are in an experiment. The Belmont Report discusses such incomplete disclosure. It is justified only when three conditions all hold:

- incomplete disclosure is truly necessary for the purpose of the research;
- the undisclosed risks are no more than minimal;
- participants are debriefed at a suitable time and told the results.

The report also distinguishes cases in which disclosure would invalidate the research from cases in which it would only inconvenience the investigator. It discusses research and does not specifically discuss controlled experiments on products.

The practice of this book is as follows. An experiment need not ask each person for consent when three things all hold: both versions compared are ones the team would release anyway, neither arm is deliberately made worse, and the risk does not exceed that of everyday use. It is then disclosed afterward in the product's documentation. An experiment that may expose users to irreversible errors does not meet this condition. An uplift study that asks participants to set time aside and change how they work is not covered either. Both need the consent of each person and an ethics review.

In settings such as education and medicine, or under local law, individual consent and ethics review may be required by default. Then those requirements prevail ([@sec-app-regulation]).

In China, the Measures for Science and Technology Ethics Review (Trial) have been in effect since December 1, 2023 [@most2023ethics]:

- They apply to science and technology activities with people as research participants. These include activities in which people are the subjects of testing, surveys, observation, and other research activities, and those that use personal information data and the like.
- Institutions of higher education, research institutes, enterprises, and others are responsible for managing the science and technology ethics review of their own organization.
- An organization should set up a science and technology ethics (review) committee when it carries out science and technology activities in artificial intelligence and other fields and its research touches on ethically sensitive areas of science and technology.
- Activities whose risks are, in likelihood and degree, no higher than minimal risk may use a simplified procedure.

The transcripts that an online experiment produces contain users' personal information. For who may read them and how long they are kept, see [@sec-tracing-privacy] and [@sec-tracing-records].

::: {.principle}
**Question**: Can offline scores predict online results?

**Principle**: Whether offline scores extrapolate to deployment is tested directly by comparing them with online results. This takes several versions, with intervals on both sides. Only random assignment allows an online difference to be attributed to the version.

Compute intervals by the unit of random assignment. First check whether the numbers of units in the two arms match the ratio that was set. Then compare one primary metric fixed in advance, by assigned arm. Run at least a full week, and look separately at new and returning users and at different periods. Changes that involve irreversible actions, or that call for measuring rare errors, are not tested by online experiments.

**Simplest option**: For a new version already judged ready for release, run one controlled experiment on a small share of traffic. Assign at random by user, take one primary metric from the record of the final state, and compute the number of days in advance. At the end, do the sample ratio check first, then look at the result, and write down this pair of offline score and online result.
:::

::: {.scenario title="Education"}
[@sec-projects-scenarios] described the randomized controlled trial by Kestin et al. in a physics course at Harvard University and its result: post-test scores in the AI tutoring group were higher than in the group with active learning in class [@kestin2025ai]. Here the subject is its design.

Of the 233 students enrolled, 194 entered the analysis: those who consented, took part in both kinds of teaching, and completed all pre-tests and post-tests. Students were assigned by study groups of 2 to 3. Students who did peer discussion together in class were kept in the same group, because, the authors say, learning in class works best this way. A crossover design had each group go through each of the two conditions once in two weeks, with surface tension and fluid flow as the topics. The AI group studied at home, and the tutoring system relied on step-by-step solutions written in advance for each question.

The study was approved by an institutional review board. Participants received the same course credit, and test scores did not count toward the course grade. The design card below is for the decision "replace one classroom session with AI tutoring".

| Design variable | Value for education |
|---|---|
| Construct | The change in the learner: how much they can do correctly on the same set of knowledge points after learning; how good the tutor's answers are is only an intermediate quantity |
| Task distribution | Real knowledge points and exercises of the course, chosen by the teaching schedule; the conclusion holds only for these topics and for this kind of first-time learning |
| Environment | Real students and a real course; the control condition is the classroom teaching that students would otherwise attend |
| Configuration of the system under test | The model, the system prompt, and the step-by-step solutions written in advance, frozen during the study |
| Grading method | Pre-test and post-test written by people who do not teach the course, with scoring rules fixed in advance; the tests do not affect the grade |
| Metrics | Primary metric: post-test score (with the pre-test as baseline). Secondary: self-rated engagement and motivation, time spent learning. Delayed test: score on the same knowledge points at the end of the term |
| Number of trials | Once per condition per student; the sample size is computed by the unit of random assignment, that is, the number of groups or classes |
| Statistical method | Intervals clustered by the unit of random assignment; in a crossover design, check the influence of the order; offline evaluation is used only to screen whether the tutor's answers are correct |
| Audience of the report | The instructor, the department that manages teaching, and the ethics review board; state the population and the range of content it applies to |

**The unit of assignment is the group.** For this decision, assigning whole groups has one more advantage. If classmates who discuss together were split between the two arms, they would carry what one arm learned to the other, and assigning whole groups avoids this seepage. The price is that the interval has to be computed by group. The following numbers are set for illustration. With 2.5 people per group and an intraclass correlation of 0.2 (how alike the results within a group are), the design effect is 1 + 1.5 × 0.2 = 1.3. An interval computed by person is then about 12% too narrow. The main model of Kestin et al. clusters by student. They also ran a regression clustered by group, with the same conclusion (p < 0.001).

When such tutoring is extended to a whole school, the unit of assignment is often the class or the instructor. Killip et al. give an example from primary care [@killip2004icc]. In it, 4 physicians recruit 32 patients each. The intraclass correlation is only 0.017, yet the design effect is 1.527. The 128 patients are worth only 84 independent samples, and the power is only 61%. With the same 128 people spread over 32 physicians, 4 each, the power is 78%. More groups are far more effective than more people per group.

**The time of measurement decides the scope of the conclusion.** The post-test of this study came immediately after each lesson, so it measures mastery just after learning. "Replace one classroom session with AI tutoring" also needs to know how much is remembered at the end of the term. The authors name long-term use over a whole course, combined with consolidation strategies such as spaced review, as directions for future research. They state that these results come from students' first contact with the content, and do not hold that structured AI tutoring would outperform active learning in class in every situation. In a study designed for a product decision, write the delayed test into the primary metric, or at least into the secondary metrics.

**Offline evaluation cannot replace this trial, but it is still useful.** Are the tutor's answers correct? Does it give the answer away? Does it guide along the step-by-step solution? All this can be evaluated offline before release, and should be. But how much students learned can be measured only on the students. The result appears only after the agent's output, with the students' own learning in between. The participants are students, and three things have to be settled before the study begins: consent, the possibility to withdraw, and that the tests do not affect grades.
:::

## Design exercises {#sec-online-exercises .unnumbered}

::: {.exercise #exr-c38-1 title="Design an online experiment for your project"}
Design an online experiment for the next version of the project you chose, written up on one page. This is a design on paper; for reference values per project see [@sec-app-exercises-c38-1] in [@sec-app-exercises].

1. State the two versions compared, and why the new version is already ready for release (cite the results of the offline evaluation).
2. Choose the unit of random assignment (request, session, user, or a larger group) and give the reason: can the influence of the new version seep from one session into the next?
3. Write down one primary metric (from the record of the final state) and two to three constraint metrics, each with a limit. Say which metrics exist only when the user answers, and how the response rates of the two arms are checked.
4. Compute how many days to run. Estimate the traffic per day, the baseline of the primary metric, and the difference to detect, and use @fig-c38-days or `python3 code/stats/online.py plan --p 0.5 --delta 0.02 --m 3.6 --rho 0.09 --per-day 2000 --lang en` (with your own numbers). Fewer than 7 days count as 7. Write down the stopping condition: a fixed number of days, or a sequential method as in [@sec-comparison-sequential].
5. Write down how the sample ratio is checked: which unit is counted, what the threshold is, and at which moment the assignment record is written.
6. Write down how to look at the effect over time (new users, days since the first session), and what to do with the state the new version leaves behind after the experiment (memories, orders).
7. List the changes in this project that cannot be tested by an online experiment (irreversible actions, rare errors), and say which method is used for them instead. State whether the consent of each participant is needed.

Scale and estimate: a design on paper, 0 tasks, 0 trials, 0 tokens, about 2 to 3 hours. The long-running business and mobile manipulation robot projects have no online users; for them, design a staged rollout in simulation or on real robots instead ([@sec-autonomy-sandbox-gap]), about 3 to 4 hours, written as in [@sec-app-exercises-c38-1] in [@sec-app-exercises].
:::

::: {.exercise #exr-c38-2 title="Analyze a controlled experiment on the companion session data"}
Readers without online traffic can practice the analysis with the companion simulated data in `data/online/`. The data were generated by simulated users and the agent of the travel project and are not data of real users. The relation between offline scores and online results is set by the generator. So the data serve only to practice the computations of experiment analysis and cannot be used to test whether offline scores predict real users.

1. Run `python3 code/stats/online.py srm data/online --lang en` and decide whether there is a sample ratio mismatch. Read the users newly entering each day and the median time to the first reply in the two arms, and write down the most likely cause.
2. Run `compare data/online --lang en`, `compare data/online --new --lang en`, and `compare data/online --served --lang en`. Note the three differences and the two kinds of interval. Explain which is closest to the long-term effect and why the sessions must not be grouped by the version that actually served.
3. Run `exposure data/online --lang en` and `daily data/online --lang en` and decide whether there is a novelty effect. With the warning of Kohavi et al. in mind, say which of the daily points cannot be extrapolated.
4. Run `consistency data/online data/travel --exclude T43,T60,T06 --lang en` and read off the offline and online results of the seven configurations and the rank correlation. Take the disagreement apart into the three kinds, task distribution, user behavior, and metric, in the order of [@sec-online-sources].
5. Write a paragraph of conclusions for the product owner: release or not, on the basis of which number, and what is still missing. Only after writing it, open `data/online/truth.json` and compare with the true effects, the numbers of lost users, and the parameters of the novelty effect.

Scale and estimate: no agent is run, 0 tokens; about 22,000 sessions of the controlled experiment and 9,200 of the screening experiment, which the script computes in a few seconds; reading and writing take about 2 hours.
:::

## Further reading {#sec-online-reading .unnumbered}

- @kohavi2012puzzling: the authors of Microsoft's experimentation platform on five puzzling results of online experiments (most examples are from Bing), including the primacy and novelty effects, early differences that look like a trend, intervals that do not necessarily narrow when an experiment runs longer, and the influence left by a previous experiment; each comes with its cause and a remedy.
- @fabijan2019srm: a taxonomy of sample ratio mismatch and rules of thumb, with 25 causes listed under assignment, serving, logging, data cleaning, and interference between experiments, and steps for finding the cause.
- @deng2018delta: how to compute the variance when the unit of random assignment differs from the unit of analysis, how the delta method handles ratio metrics, and how it differs from mixed-effects models.
- @killip2004icc: an introduction to the intraclass correlation and the design effect, with an example from primary care of why more groups are more effective than more people per group.
- @becker2025metr and @metr2026uplift: the full design of an uplift study, and how its next round lost credibility because participants did their own selecting.
- @belmont1979report: the boundary between research and practice, the three ethical principles, the three elements of informed consent, and the conditions for incomplete disclosure.
