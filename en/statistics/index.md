---
status: done
---
# Statistics and the Interpretation of Results {#sec-part-statistics}

Go back to the table at the start of Part I: the new version succeeds on 68% of 60 tasks, the old version on 64%. The first two parts covered how the tasks, the environments, the configuration of the system under test, and the graders behind these two numbers should be designed. This part asks how much the numbers themselves can say once the design is right. They are less certain than they look, for four reasons:

- There are only 60 tasks. For 68% on 60 tasks, the 95% interval computed by task is about plus or minus 12 percentage points. The interval is the range by which the number may be off. When the two versions are compared in pairs on the same tasks, the interval of the difference is still wide: about plus or minus 7 points in the companion simulated data. A difference of 4 points is smaller than that and lies within the error.
- Measured again on another day, or with another set of seeds (the starting values that determine the random numbers), the numbers will change again.
- A few of the 60 tasks may themselves be badly written, so that everyone fails them or everyone succeeds.
- Of the trials that the grader judges failed, some are the agent's fault and some are the fault of the task, the grader, or the environment. The scores alone cannot tell them apart.

[@sec-intervals] starts with what a success rate estimates, how to attach a range of error to it, called a confidence interval, and what such an interval says and does not say. Each task usually gets several trials. The chapter explains why they are first combined into one number, and why the interval is then computed with the task as the unit.

[@sec-one-system] covers whom a conclusion about one system holds for: only this batch of tasks, or tasks of the same kind. Should a fixed budget go to more tasks or to more trials per task? And what should be done when tasks come in groups, or when trials are expensive?

[@sec-variance] covers why scores fluctuate. The fluctuation comes from tasks, trials, infrastructure, graders, simulated roles, and the physical environment. The chapter estimates the size of each source and shows how to design an evaluation that keeps it low.

[@sec-comparison] covers whether the difference between two systems is real and whom it is about. It answers in turn how to compare in pairs on the same batch of tasks, and how many tasks it takes to detect a difference of a given size. It then shows how to correct when many pairs are compared at once, and how to judge whether it is possible to stop while results are still coming in. Last comes the test used by a regression gate. It asks not whether there is a difference but whether the new version is worse by more than a margin set in advance.

The last three chapters return from averages to single items and single transcripts. [@sec-items] spreads the results out into a table of items × systems under test. It finds the items that are too hard, too easy, or that strong systems get wrong instead. It also judges when a benchmark has become saturated and can no longer tell systems apart.

[@sec-transcripts] covers how to read transcripts and attribute failures. Should a failure be counted against the agent, the task, the grader, or the environment? And why do the transcripts of successes have to be read as well?

[@sec-reporting] gathers what the earlier chapters ask of a report. It says what to write for the development team, for decision makers, and for the public. It also covers how to plot results with their intervals, and what has to be made public so that others can check them.

The methods of this part all come with companion simulated data and scripts. The true values of the simulated data are known, so readers can check whether each method recovers them. The full derivations are in the advanced sections of Chapters 14 to 18.

After reading this part, readers will know how to read the table at the start. First ask how wide the interval of these 4 percentage points is and what is being compared. Then look at which items and which transcripts hold the difference up.
