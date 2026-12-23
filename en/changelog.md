---
status: done
---
# Changelog {#sec-changelog .unnumbered}

What changed in each update, the latest first.

## December 23, 2026 {#v-2026-12-23 .unnumbered}

The book now has an English edition and starter versions of its five running projects. The corrections below are changes to the earlier Chinese text; the English edition contains them.

- **Corrected:** [@sec-projects] said that the amount charged must not exceed the amount the user confirmed. It must equal the last confirmed amount. A refused refund must also leave a record, and debts are subtracted from the final funds.
- **Corrected:** [@sec-validity] said that the 150 trials of a held-out set take about 12 to 50 hours in sequence. They take about 7.5 to 75 hours.
- **Corrected:** [@sec-tasks] said that the two examples in the sidebar break the rule on descriptions and checks in opposite directions. Both break its first half: the check depends on something the instruction does not say.
- **Corrected:** In [@sec-code-grading], the second robot strategy was said to do everything except the plate every time. In 12 of its 60 trials it forgets to wipe the table.
- **Corrected:** [@sec-human-grading] now defines positive agreement as a share of all the "yes" verdicts the two raters give. The page took it as a share of the items where at least one rater says yes. Random error keeps the sign of a difference only when raters are right more than half the time.
- **Corrected:** In [@sec-metrics], the limit of 0.5 dollars per task includes the cost of human work. In [@sec-system-config], the lowest cost of M1-H1, 774,000 tokens, is per success; the unit was missing.
- **Corrected:** In [@sec-intervals], the Wilson interval of the average success rate is about 24 percentage points wide, not "a dozen or so". The power with 200 tasks is about 85%, where the page said 84%.
- **Corrected:** [@sec-one-system] and [@sec-comparison] said that the chance of a wrong call stays below 4.86% for every threshold and limit on trials. This holds only for the choices the figure offers. [@sec-comparison] also says now that the 5% chance of a wrong call applies when the two systems are equal.
- **Corrected:** In [@sec-variance], adding trials pays only if writing a task costs more than about 12.5 trials, not 12. The error left after the correction for missing trials is about 3%, not 4%.
- **Corrected:** [@sec-items] said that the rules for very easy and very hard items miss almost nothing. They miss 12% to 22% of leaked answers. For infrastructure failures and items with two readings, the 100% in the figure shows nothing.
- **Corrected:** The sample public statement in [@sec-reporting] said that the new version's success rate is not lower than the old one's. It now says only that it is not lower by more than the margin set in advance.
- **Corrected:** In [@sec-execution], a cap of 2 million tokens per trial leads to 1.92 billion tokens in all, not 1.93 billion. In [@sec-development], the two lines for one candidate per round almost coincide; the page said that they coincide.
- **Corrected:** [@sec-web] named one difference on OSWorld that holds up. For GPT-4o, both 11.36% (accessibility tree) and 11.21% (tree and screenshot) are clearly above 5.03% (screenshot) and 4.59% (marks on the screenshot).
- **Corrected:** In [@sec-conversation], the two highest voice scores are 87.3% and 86.6%, not "between 86% and 87%". In retail task 38, two causes of failure overlap: 10 of the 11 unfinished cancellations also gave the wrong reason.
- **Corrected:** In a figure of [@sec-workflows], only the file store and the chat follow TheAgentCompany. The page said that all the systems do.
- **Corrected:** [@sec-eval-awareness] said that the refusal rates of the control models fell slightly. They fell by 1.28 to 11.46 percentage points. In [@sec-red-teaming], one injection task appears in 16 to 40 cases, not "more than ten and up to forty".
- **Corrected:** [@sec-safety] and [@sec-governance] now say that the EU code of practice binds only the developers who sign it. In China, services able to mobilize the public must also be assessed and filed.
- **Corrected:** In [@sec-online], weighting by the online mix lowers the offline scores by about 5 to 8.5 percentage points, not 5 to 8. The cost table in [@sec-tracing] left out the baseline for regrading, about 6 million tokens.
- **Corrected:** The summary of [@sec-measurement-gap] no longer says that the strongest systems finish each new benchmark sooner and sooner. The data show this only under one way of counting. Seeing a 70% share of wins takes nearly 50 tasks with different results, not about 41.
- **Corrected:** [@sec-changing-subject] now says that a change of 8 percentage points over 60 tasks may be chance. In [@sec-app-exercises], 30 robot tasks can detect about 16.5 percentage points, where the page said about 16.
- **New:** The whole book can be read in English, with its figures, exercises, and appendices.
- **New:** Each of the five projects in [@sec-projects] has a starter version that can be run. The projects are travel booking, coding and operations, long-running business, open-ended research, and a robot. The versions are in the zip file named in [@sec-preface-materials].
- **Wording:** All chapters and appendices are easier to read. Long sentences are split, terms are explained where they first appear, and numbers that belong together are set as lists or tables.
- **Figures and films:** [@sec-projects], [@sec-coding], [@sec-web], [@sec-research], and [@sec-long-horizon] each have a short video of a starter project. Scripts do the same task twice, and one kind of grader passes a result that another fails.
- **Figures and films:** The reading below the OSWorld figure in [@sec-web] now names both pairs of intervals. The budget figure in [@sec-projects] uses a wider range of tokens for the robot, up to 500,000 per trial.
- **Website:** The book's address opens the edition in your browser's language.

## December 16, 2026 {#v-2026-12-16 .unnumbered}

The book was first published, in Chinese: 43 chapters in eight parts and nine appendices, with interactive figures, simulated trial data, and analysis scripts.
