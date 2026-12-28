---
status: done
---
# Production and Organizations {#sec-part-production}

Imagine that the travel booking agent has been live for three months. Its success rate on the offline task set, the tasks the team wrote before release, has not changed. Yet customer service says that complaints have increased. Nobody can say what changed: the agent, what users ask for, or the grader in production.

Meanwhile the team has built a new version whose offline score is several percentage points higher. Should it replace the old one for all users at once, or first be tried on part of them? For how long? Will the difference found that way agree with the offline score?

People outside the team are asking too. A corporate customer wants to buy the agent and asks to see an evaluation that the team did not produce itself. The team also plans to enter the markets of the EU and China. Each has its own rules on who carries out an evaluation, how long records are kept, and to whom the results are handed.

The first six parts assume by default that an evaluation is finished before release, on the team's own task set. The tasks are written, the graders are calibrated, and the team itself reads the scores. After release this is no longer so. Real users start the sessions, there are no reference answers, and the graders face inputs they have not seen. The scores are also shown to people outside the team. This part asks how evaluation continues into deployment, who does it, and to whom they answer.

[@sec-tracing] is about recording and grading sessions after release (tracing and online grading). It covers what to record in a session, what can be graded in production, and which sessions to sample for grading. It explains why a grader calibrated offline has to be recalibrated in production, and what the signals from users can show.

When the success rate changes, the chapter separates three causes: a change in the agent, in the users, or in the grader. Alarms look at the share of sessions that the judge model, the language model that does the grading, calls a problem. Their limits have to allow for the true problem rate itself going up and down from day to day. The chapter also covers who may read transcripts, where they are stored and for how long, and how failures in production go back into the offline task set.

[@sec-online] is about controlled experiments with real users: chance decides who gets the new version and who keeps the old one. The chapter covers what to assign, what to look at, and how many users are needed. It also covers what to do when the sizes of the two groups do not match, or when the effect changes over time. Another method is shadow traffic: the new version handles real requests on the side, and its replies are not given to users. The chapter says what this can measure.

Whether offline scores predict results in production has to be checked configuration by configuration. The companion simulated data have only seven configurations. The interval of the rank correlation, which says how well the offline and the online ranking agree, is so wide that it rules out almost nothing. The chapter also covers which changes must not be tried on real users. Its last topic is uplift studies, which measure how much an agent helps people, and how they protect their participants.

[@sec-governance] is about who owns evaluation in an organization, and why scores reported by the developer tend to be too high. A third-party evaluation has to meet four conditions to count as independent: who selects and who pays, what access is given, how much time there is, and whether the results can be made public. The chapter lists the rules on evaluation in China, Europe, and North America, each with its as-of date. It also covers the joint testing by national evaluation bodies, how buyers do acceptance testing, and the four questions to answer when deploying across regions.

Of the fourteen business scenarios listed in [@sec-projects-scenarios], two are written up in this part: education ([@sec-online]) and recruitment screening ([@sec-governance]). The three chapters are best read in order. The shadow traffic of [@sec-online] first needs the grader recalibrated on production sessions, as in [@sec-tracing-recalibrate]. And [@sec-governance] builds on [@sec-tracing-privacy] when it answers who may read transcripts and where the data are stored.
