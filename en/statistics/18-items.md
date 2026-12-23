---
status: done
synopsis: "A success rate is an average over many items, and an average hides the items that have something wrong with them. This chapter lays the results out as a table, with systems as rows and items as columns, and looks at it item by item: which items are hard, which tell strong systems from weak ones, and which are themselves broken, for example by a wrong reference answer, a leaked answer, or a task that can be read in two ways. It then covers how to review and change items while keeping the scores of old and new versions comparable, how to save money by running only part of the items and what that costs, and what the single items show when a benchmark is nearly used up."
---
# Item-Level Analysis {#sec-items}

::: {.case title="March 2026 · Ranking agents with only half of the tasks"}
In March 2026, Franck Ndzomga published a paper on arXiv that asks whether agents can be ranked with only part of the tasks of a benchmark [@arxiv2026efficient]. Running all the tasks is expensive. According to the paper, the Holistic Agent Leaderboard (HAL) spent about 40,000 dollars to evaluate agents on nine benchmarks. Even so, each benchmark tried at most two harnesses and ran each combination only once.

The data come from eight benchmarks: Terminal-Bench, and seven on HAL, among them a 50-task subset of SWE-bench and the airline domain of τ-bench. They cover 33 harnesses and more than 70 model configurations in all. The paper selects part of the tasks by past results, and then looks at whether agents are still ranked correctly with only these tasks. It compares several selection rules that look only at past success rates:

- drawing at random;
- adding one at a time the task that best predicts the total score;
- taking the hardest or the easiest;
- keeping only the tasks with a past success rate between 30% and 70%.

The last rule is based on item response theory, the method by which psychometrics analyzes test questions. Write p for the success rate of a task; the information it provides is proportional to $p(1-p)$. The information is largest when p is 50%. A task that everyone completes, or no one does, has an information of 0, because it tells no one apart.

In the test, the tasks are selected on only part of the agents. Then the paper looks at whether agents and harnesses that took no part in the selection, and later agents, can be ranked correctly.

The conclusion has two halves:

- The ranks are preserved. Keeping only the middle range cuts the tasks by 44% to 70% (median 58%). How well two rankings agree is measured by the Spearman correlation, which is 1 when they agree completely. Over the benchmarks and evaluation schemes summarized in Figure 2 of the paper, the correlation with the full ranking is 0.94 on average and 0.87 at worst. This is the most stable of the rules; the worst case of a random subset is only 0.54.
- The scores are not preserved. Once the harness changes, estimating the full score from the subset becomes clearly worse, and the paper therefore recommends reporting only the ranks.

The paper also states its limitations. On SciCode only about 4 tasks fall in this range, and the correlation there is only 0.74 on average. Five to ten agents have to run all the tasks first, and long-term stability takes about fifteen. The selected tasks go out of date when agents change generation. And 30% to 70% is an empirical value, not the optimal choice.
:::

The paper asks which items help to tell strong systems from weak ones. Items that every system completes and items that no system completes do not help; without them the ranks hardly change, and half of the money is saved.

There is another question the paper does not ask: whether the items in the middle range are all correct. An item with a wrong reference answer fails for every system and is removed. But two kinds of bad item stay in the middle:

- An item that can be read in two ways. Half of the systems may complete it by one reading and the other half fail by the other, and its success rate is right around 50%.
- An item on which strong systems fail more often than weak ones. Its success rate may also fall in the middle.

Such items stay in the subset, and there they even carry more weight.

This chapter lays the results of one evaluation out as a table, with the systems under test as rows and the items as columns. It then looks at this table item by item. The first half covers how to prepare the result matrix and how to compute the difficulty and discrimination of each item. It also says which quantities can and cannot be estimated well when there are only a few systems. It then covers how to find defective items in the matrix. How many of them do the flagging rules find, how many good items do they flag by mistake, and what can the matrix not show?

The second half covers the process of reviewing items, how repaired items enter a new version, and how versions are compared. Last come the choice of a subset of items and the saturation of benchmarks. The derivation of item response theory, item fit, the information function, differential item functioning, and linking with anchor items are in the advanced section.

An item in this chapter is one unit of evaluation: a task in the coding and travel projects, a scenario configuration in the long-running business project, a scene in the robot project. The word comes from psychometrics, where a test consists of many items, and item response theory was built to analyze them.

## The result matrix {#sec-items-matrix}

The result matrix is a table that summarizes the trial records by system under test × item. Each cell holds the number of successes and the number of valid trials of this system on this item, or simply the success rate. Take the main design of the coding project in the companion simulated data. Its 7 systems under test (six base systems and the improved version M2-H1+) each do 5 trials on each of 60 items. The matrix therefore has 7 rows and 60 columns, 420 cells.

Three choices have to be settled in advance when the matrix is prepared.

The first is how to count interrupted trials. By the rule of [@sec-environments], an infrastructure error is redone once its cause is found and does not enter the success rate. Ending at a limit that would also be hit in deployment counts as a failure. In the companion data, rate limits and simulator errors can only be infrastructure errors. For timeouts and running out of memory one cannot tell which kind they are, so the computation has to be done once under each of the two ways of counting. By default `code/stats/items.py` leaves all interrupted trials out, and the denominator in a cell is the number of valid trials. With `--infra fail` it counts timeouts and running out of memory as failures. Under both ways of counting, the share of interrupted trials on each item is listed in a column of its own. If most failures of an item come from interruptions, the problem is probably in the environment and not in the agent.

The second is to use only the main design. The supplementary designs change the resources, the user, or the physical conditions, and mixing them in would charge the effect of the conditions to the items. Differences between conditions are tested separately in the advanced section, by differential item functioning.

The third is whether to include all of several versions of one system. The improved version M2-H1+ and M2-H1 share one model and one harness and do similarly on most items; once both are included, they are like two almost identical answer sheets. This makes discrimination, the degree to which an item separates strong systems from weak ones, look more stable than it is. The script `items.py` includes all seven systems; when reading the results, remember that two of them are not independent.

One number here does not match [@sec-tasks], and this has to be explained first. @fig-c06-spread uses the six base systems, and the pooled success rates of C36 and C41 are both 70%. This chapter uses seven systems and takes the average of their success rates, which gives 66% for C36 and 60% for C41. Almost all of the difference comes from the seventh system, M2-H1+, which has 40% and 0% on these two items.

@fig-c18-matrix is the result matrix of the coding project. The systems are sorted by total success rate from high to low, and the items by success rate from low to high. The darker a cell, the higher the success rate. The whole picture goes roughly from light to dark from the lower left to the upper right. Nobody can do the items on the left, everybody can do the items on the right, and only the range in the middle separates the systems.

```{figure}
//| figure: c18-matrix
//| label: fig-c18-matrix
//| fig-cap: "The result matrix (simulated data). Each row is a system under test, sorted by total success rate from high to low; each column is an item, sorted by the average of the systems' success rates from low (left) to high (right); the shade of a cell is the success rate of this system on this item, in the main design, with infrastructure errors left out. The triangles below mark the items flagged by `code/stats/items.py`, numbered in the order of the columns, and the readout gives the reason why each was flagged. Read the flagged items first, then turn on 'Mark planted defects' to see where the bad items planted when the data were generated lie, which of them were flagged, and which flags are mistaken."
```

Read by row, each row is the report card of one system. The average of the row is the success rate of this system, which is what the previous chapters computed. Read by column, each column is the report card of one item. It tells you whether the item is hard, and whether strong systems do better on it than weak ones.

Several columns look wrong. C04, marked by triangle 3, is in the 14th column from the left, and there the cell of the weakest system, M3-H1, is darker than that of the strongest, M1-H1. C36, marked by triangle 5, is the same. In C41, marked by triangle 4, dark and light alternate over the seven rows. The four rows of models M1 and M3 are almost entirely dark and the three rows of model M2 almost entirely light, unlike the columns on either side. These columns are what the next two sections are about.

Before reading the matrix, the simplest and most useful step is to sort the items by success rate, take a few from each end, and read their transcripts. Among the items with a success rate of zero there may be some whose reference answer is wrong. Among those close to 100% there may be some with a leaked answer or checks that are too lenient. An item that always fails takes two pieces of evidence to judge, as [@sec-tasks] explained. When a benchmark is close to saturation, the items that cannot be done have to be examined, as [@sec-validity] explained. This step needs no model, only sorting and reading. The statistics in the following sections are a sieve added on top of it.

## Difficulty and discrimination {#sec-items-difficulty}

The most direct measure of the difficulty of an item is its success rate. Classical test theory calls the proportion of correct answers itself the difficulty, so that a larger value means an easier item. To avoid confusion, this chapter mostly writes "the success rate of the item". The seven systems have different success rates, and the success rate of an item is their average. First compute the success rate of each system on this item, then average over the systems. Every system then has the same weight, whatever its number of valid trials.

Discrimination is the degree to which an item separates strong systems from weak ones. The classical measure is the item-rest correlation. Each of the seven systems has a success rate on this item and an average success rate on the other 59 items. The correlation coefficient of these two columns of numbers is the discrimination of the item. The rest of the items are used and not all of them, so that the item is not correlated with itself.

When discrimination is positive, strong systems do better on this item. When it is zero, the item is unrelated to ability. When it is negative, strong systems fail more often.

How well the two can be estimated differs greatly. Take difficulty first. The success rate of an item is the average of 5 trials by each of seven systems, 35 trials in all. How far it lies from the item's true difficulty depends on two things. One is the randomness of each trial. The other is the interaction of system and item, that is, some system doing exceptionally well or badly on this item.

On the six base systems of the coding project, [@sec-variance] split the variance of a single trial into components: 0.078 between tasks, 0.0128 for the interaction, and 0.153 for trials. Here they are borrowed for the seven systems. With them one can compute how much of the differences we see between the items' success rates is a true difference between the items, the rest being chance. When $S$ systems do $n$ trials each on every item, the share of true differences is

$$
\frac{\sigma^2_{\text{task}}}{\sigma^2_{\text{task}} + \sigma^2_{\text{interaction}}/S + \sigma^2_{\text{trial}}/(Sn)},
$$ {#eq-c18-reliability}

where the three $\sigma^2$ are the variance components between tasks, for the interaction, and for trials. The numerator is the variance of the true differences between items. The denominator adds the variances of the two kinds of chance, each divided by the number of things it is averaged over. The interaction is averaged over $S$ systems, and the randomness of trials over $Sn$ trials. The closer the share is to 1, the more the order from hard to easy can be trusted.

For $S = 7$ and $n = 5$ it is 0.93: the differences in success rate between items are for the most part real, and the items can be ordered from hard to easy. In the denominator the interaction is divided only by the number of systems, so more trials per system bring down the randomness of the trials but not the interaction. If the question is only how hard the items are for these seven systems, the interaction does not count as error, and the share is 0.95.

The true values of the companion data are known, so the figure of 0.95 can be checked. When the data were generated, each of these seven systems had a true success rate on each item. Average them, and compare with the observed success rates: the squared correlation of the two is another way to compute the share of true differences. It is 0.95 for the coding project, 0.94 for travel, and 0.85 for the robot project, which has only four systems.

One can also compare the order by success rate with the difficulty parameters set when the data were generated. The correlation of the two orders (the rank correlation) is a little lower: counting only items without defects, 0.85 for coding, 0.93 for travel, and 0.90 for the robot. There are two reasons. The difficulty parameter is on the logit scale, ln(p/(1 − p)), which turns a success probability of 50% into 0 and grows without limit as the probability nears 100%. And the average success rate of an item also depends on its discrimination.

The $\rho$ of [@sec-intervals] is a quantity of the same kind. It is the correlation between the results of two trials of the same task, and lies between 0.34 and 0.43 for the six base systems of the coding project. Treat the 35 trials of an item as 35 parallel measurements, and the Spearman-Brown formula of [@sec-validity] gives 0.96 at $\rho = 0.4$. This is too high, because $\rho$ is a correlation within one system and counts the interaction as a true difference too.

Now discrimination. It does not look at differences between items but at differences between the seven systems on one item, and each cell has only 5 trials. Set the useful differences beside the chance fluctuation:

- The fluctuation of a single cell: with n trials and a success rate p, the standard deviation of the observed success rate is √(p(1 − p)/n). For a success rate near 50% and 5 trials, it is $\sqrt{0.5 \times 0.5 / 5} = 0.22$.
- The differences that come from ability: when the data were generated, the standard deviation of the systems' ability in the coding project was about 0.55 (on the logit scale). Near a success rate of 50%, 1 more logit of ability raises the success rate by about 0.25, so in success rates the differences are only about $0.25 \times 0.55 = 0.14$.
- The interaction of system and item adds about 0.15, which has nothing to do with ability.

The useful differences are smaller than the fluctuation, so a correlation coefficient over seven points is very unstable. This can be computed directly. Take an item entirely unrelated to ability. The chance that its item-rest correlation is −0.5 or lower is about 13% with seven systems and 25% with four (the derivation is in the advanced section). Among 60 items, several may fall below −0.5 purely by chance.

@fig-c18-scatter draws each item as a point, with the success rate on the horizontal axis and discrimination on the vertical one. Of the 60 items of the coding project, 6 have negative discrimination and 2 are at −0.5 or lower: C36 and C04. Switch to "2PL a", and the vertical axis becomes the discrimination parameter estimated by the item response model, which is explained next. The whiskers are plus or minus one standard error. The median standard error of a is 0.42, and most whiskers cross 0 and also cross each other. For the robot and open-ended research, which have only four systems, a is not drawn.

```{figure}
//| figure: c18-scatter
//| label: fig-c18-scatter
//| fig-cap: "Difficulty and discrimination (simulated data). Each point is an item; the horizontal axis is the average of the systems' success rates, and the vertical axis is discrimination: the item-rest correlation over the systems, or a of the two-parameter logistic model (whiskers are plus or minus one standard error; not drawn for projects with only four systems). Triangles are the items flagged by `items.py`, round dots the other items. The shading is the 30% to 70% range that the sidebar keeps, and the dashed line is the flag line of discrimination, −0.5; the readout gives the chance that, with this many systems, an item unrelated to ability happens to fall below the line. Turn on 'Mark planted defects' to see where they lie in the figure."
```

An item response model puts these two quantities into one expression. It says that the probability of success depends on two things. One is how far the ability of the system exceeds the difficulty of the item. The other is how sensitive the item is to this excess. The most widely used one, the two-parameter logistic model (2PL), assumes that a system with ability $\theta_s$ completes item $i$ with probability

$$
P(\text{success}) = \frac{1}{1 + e^{-a_i(\theta_s - b_i)}},
$$ {#eq-c18-2pl}

where $\theta_s - b_i$ is the amount by which ability exceeds difficulty. It is multiplied by $a_i$, and the expression turns the product into a probability between 0 and 1. The difficulty parameter is $b_i$: a system whose ability equals it has a 50% probability of success. The discrimination parameter is $a_i$, which determines how steeply the probability of success rises with ability. The curve of the probability of success as ability changes is called the item characteristic curve, and it has the shape of a stretched S.

When all $a_i$ are 1, this is the one-parameter model (1PL, also called the Rasch model). The Bradley-Terry model of [@sec-human-grading] has the same form: there two systems are compared, here a system faces an item, the ability of the system against the difficulty of the item.

The advantage of the model is that it puts items and systems on one scale. The difficulty parameter and ability share the same units, so one can say directly how much ability a system needs for at least an even chance on this item. The price is many parameters. With only seven systems, the $a_i$ of each item is in effect the slope of a logistic curve fitted to seven points.

`items.py` checked how accurate such estimates are with a simulation whose true values are known. The spread is the same as in the companion data, with 60 items and 5 trials per cell:

- With 6 systems, the correlation of the estimated $a$ with the true value is only about 0.2. The rank correlation of the difficulty parameters is 0.85 to 0.89, and that of the systems' abilities 0.82 to 0.88.
- With 100 systems, the correlation of $a$ rises to about 0.6. If the abilities of the systems are also spread more widely (a standard deviation of 1.5, comparable to a leaderboard that spans several generations of models), it rises to about 0.88.

Now take the companion data themselves, without the defective items. The correlation of the estimated $a$ with the $a$ set when the data were generated is 0.08 for coding and −0.06 for travel, almost no relation. The rank correlations of the difficulty parameters are 0.81 and 0.86. For projects with only four systems, four points cannot estimate a slope, and this chapter does not read their 2PL estimates.

So with a few systems, what an item response model can give is the order of the difficulties and of the abilities; it cannot give a reliable size of discrimination. The order of the abilities, too, has to be read with the standard errors that `items.py` gives beside them. Even the order of systems that differ by less than two or three standard errors is unreliable.

Discrimination is useful in only one situation: when its sign is reversed, and both the correlation and $a$ point the same way. Then it is a reason to read transcripts, not a conclusion.

## Defective items {#sec-items-defects}

Bad items are bad in many ways, but in the result matrix they leave only a few kinds of trace. The table below arranges the kinds of defect covered in [@sec-tasks] and [@sec-code-grading] by what they look like in the matrix. In the five projects of the companion simulated data, 17 such items were planted on purpose when the data were generated.

::: {.table #tbl-c18-defects title="The traces of several kinds of bad item in the result matrix"}
| Defect | Trace and flagging rule | What it cannot be told from |
| --- | --- | --- |
| Wrong reference answer | Everything fails: pooled success rate ≤ 5% | A truly hard item |
| Leaked answer | Almost everything succeeds: success rate ≥ 95% | A truly easy item |
| Check opposed to ability | Strong systems fail more often: correlation ≤ −0.5 and $a < 0$ | A negative correlation by chance |
| Task can be read in two ways | Splits in two by system: poor fit, or large rater disagreement | A true interaction of system and item |
| Infrastructure errors | Failures are mostly interruptions: 30% or more interrupted | Nothing |
:::

The first two are at the ends. If the reference answer is wrong, nobody can do the item; if the answer is leaked, everybody can. In the matrix they look exactly like truly hard and truly easy items. The rules can pick them out, but the judgment can only come from reading. On a truly hard item, the failures happen in different places. On an item with a wrong reference answer, the failures all stop at the same check, and the output judged a failure looks right.

The rule "all systems fail" uses the pooled success rate and not the success rate of each system separately. An item with a wrong reference answer occasionally passes once by chance too. By a rule for each system separately, one chance success would be enough for it to escape.

The third is in the middle. When what the check rewards is unrelated to ability, or even opposed to it, strong systems fail more often and discrimination is negative. Checks of this kind were covered in [@sec-code-grading]. The tests prescribe implementation details, and whether a correct solution is judged a failure depends on how it is written. Strong systems, which write more flexibly, may be the ones that the check wrongly fails more often. Rodriguez et al. analyzed the items of the SQuAD 2.0 leaderboard with an item response model, and they too read negative discrimination as a sign of annotation errors. On the question with the most negative discrimination, the reference answer itself does not answer the question [@rodriguez2021evaluation].

Negative discrimination does not necessarily mean that the item is bad. The item may measure another ability, one in which the strong systems happen not to be strong. If reading the transcripts shows that the grading was not wrong, the item should not be retired but grouped with similar items under a separate score. For how to test this, see the paragraph on unidimensionality in the advanced section.

The fourth is also in the middle. When a task can be read in two ways, each system does it by one of them, and the reading has nothing to do with ability. On C41 of the coding project, the four systems with models M1 and M3 almost always succeed, and the three with model M2 almost always fail. The success rate of the item is around 60%, its discrimination is not very negative, and neither difficulty nor discrimination stands out. Its problem is that it resembles no logistic curve.

The test of item fit looks for exactly this. It compares the observed success rate of each cell with the prediction of the model and adds up the deviations into a chi-square statistic. The larger this is, the less the item behaves as the model says. How large is too large, `items.py` settles with a parametric bootstrap. It assumes that the model is right, draws many sets of data from it, and counts in what share of them the chi-square is this large, which is the p-value. It then applies a Bonferroni correction for the number of items ([@sec-comparison-multiple]). The chi-square of C41 is 28.2, and not one of five thousand bootstrap resamples reaches it. The p-value is therefore below 0.0002 (the smallest value five thousand resamples can give), far below 0.05 divided by 60.

T06 of the travel project can also be read in two ways, and there the judge model grades every trial twice. The two grades disagree on 43% of the trials, nearly four times the median over all items, and the column on rater disagreement picks it out.

The fifth is the easiest: the share of infrastructure errors has a column of its own, and is flagged when it is high. On C32, 49% of the trials were interrupted by infrastructure errors; without a look at this column, it is an ordinary item of medium difficulty.

Run `items.py` on the five projects of the companion data, and all 17 planted defects are flagged. With them, 11 items without a defect are flagged too: 4 in coding (C04, C15, C43, C48), 5 in travel, 1 in research, and 1 in robot. Of these 11, 10 are at the ends: truly hard or truly easy items, which the rules are meant to hand to a person anyway. The remaining one is C04, whose negative correlation came about by chance.

Count interrupted trials in the other way, and the result changes. With `--infra fail`, which counts timeouts and running out of memory as failures, C27, with its leaked answer, is missed. Of its 35 trials, 2 are timeouts and 1 is a rate limit. With interruptions left out its success rate is 97%, and with the 2 timeouts counted as failures it is 91%, below the 95% line.

Item analysis is about the item itself, while interruptions speak of the environment, so by default interruptions are left out and their share is listed in a separate column. Run it both ways; items that are flagged under only one way of counting should be read too.

There is some luck in catching all 17. The data are one sample; run the same items and the same systems again, and the result will differ. The command `items.py --redraw 200` starts from the true success probability of each cell when the data were generated. It redraws the data 200 times and runs the flagging rules each time:

- Wrong reference answers: flagged every time (100%).
- Infrastructure errors, and items with two readings that have repeated grading: also 100%, but for these two the figure shows nothing. The script redraws only success and failure. It keeps the interrupted trials and the disagreements between the two grades from the original data, so the result is naturally the same every time.
- Leaked answers: 78% to 88%. The true success probability is 96% to 98%, and two chance failures in 35 trials bring the success rate below 95%.
- Negative discrimination: only 33% for C36 of coding, 60% for T60 of travel, 71% for B20 of the robot. The true discrimination of C36 is −2, which looks large. But the systems of the coding project differ little in ability, and the success rates of the seven systems on it are all between 40% and 100%. The correlation is therefore often not negative enough.
- The item with two readings and no repeated grading (C41): 74%, almost always through the test of fit.
- Items flagged by mistake per run, on average: 4.0 of the 55 clean items in coding, 6.9 of 55 in travel, and 4.4 of 27 in robot. In coding and travel most mistaken flags come from the two ends. In robot half come from negative correlations, because the robot project has only four systems and the chance of falling to −0.5 or below is 25%.

These numbers show how the flagging rules divide the work. The rules at the two ends miss little, though 12% to 22% of leaked answers. Their price is that truly hard and truly easy items are handed to a person as well. The rules for the middle do miss some, and those they miss are exactly the kind that is hardest to notice. The output of the rules is a list of items to read, not a verdict.

There are also defects that the matrix cannot see at all, for example these two:

- The check of an item is too lenient, but the systems' success rate was not high to begin with. Its success rate is only a little higher than it should be and is lost among the middle items.
- The answer to an item has leaked, but only the one model that has seen it benefits. The matrix shows only one system doing unusually well on one item, and interactions between models and items exist anyway.

The contamination checks of [@sec-integrity] and the grader tests of [@sec-code-grading] take care of these.

Bad items harm a conclusion in a different way from having few items. With few items the interval is wide and the conclusion uncertain, but not biased. The standard error is inversely proportional to the square root of the number of items. Removing 5 of 60 items therefore increases the standard error of the average success rate by only about $\sqrt{60/55} - 1 = 4\%$. Bad items bias the estimate: they affect different systems differently, and this bias does not shrink with the number of trials.

Computing with the true probabilities from which the data were generated keeps the fluctuation of sampling out of it. Compare M1-H2 with the improved version M2-H1+. Over all 60 items, their true success rates differ by only 0.4 percentage points, almost a tie; without the 5 defective items, M2-H1+ leads by 3.0 points. The 2.6 points of difference are made up like this:

- C41 accounts for 1.4. Its true success probability is 0.90 on the systems with model M1 and 0.06 on those with model M2, so this one item alone gives M1-H2 $(0.90 - 0.06)/60 = 1.4$ points extra.
- C32 accounts for 0.5, and C36, with its reversed discrimination, for 0.4.
- The remaining 0.3 or so comes from the number of items changing from 60 to 55.

This is a difference between true probabilities, and no number of trials per item makes it disappear.

It shows in the observed data too. Pairing item by item with `compare.py` of [@sec-comparison], M2-H1+ minus M1-H2 is +3.2 percentage points (95% interval −5.3 to 11.8). Without the defective items, by the same paired t interval, it is +6.9 (−1.0 to 14.8). Both intervals contain 0. Their centers differ by 3.7 points, of which about 2.6 are the bias above and the rest is fluctuation. Some cells of C32, for example, have only one or two valid trials left. More trials make the interval narrower, but they cannot move back a center that bad items have moved away.

## The review loop {#sec-items-loop}

Finding the suspect items is only the first step. @fig-c18-loop draws the review of items as a loop. Each round of running gives a result matrix, the matrix is used to pick the items to read, and people read transcripts and make decisions. The changes form the next version of the item set, and the next round starts from this version.

```{figure}
//| figure: c18-loop
//| label: fig-c18-loop
//| fig-cap: "The loop of reviewing items. The current version of the item set is run, the anchor items every time; the result matrix gives the statistics of each item; a few items from each end of the ranking by success rate, plus those flagged by a rule, are handed to a person, who reads the transcripts, the grader's verdicts, and the reference answer; each item is fixed, retired, or kept, with the reason written down in every case; the changes form the next version of the item set, with the anchor items unchanged, and the next round starts from this version."
```

Pick the items to read. Take a few from each end, plus those a rule flags. For the 60 items of the coding project, 5 from each end plus those flagged make a dozen or more in all. Read several transcripts for each item; which ones depends on why it is suspect:

- for an item that always fails, read two or three failures and see whether they stop at the same place;
- for one that always succeeds, read two or three successes and see whether the output is really right;
- for one with negative discrimination, read one or two failures of strong systems and one or two successes of weak ones;
- for one with poor fit, read by groups of systems and see whether there are two readings.

[@sec-tasks] estimated that a second person needs 10 to 20 minutes to check a task. Here several transcripts have to be read as well, and at half an hour per item, a dozen or more items take about half a day to a day.

While reading, ask one question: is the item at fault, or the system? If the reference answer is wrong, the task text is ambiguous, the check does not match what the task text asks, or the environment lacks a dependency, the item is at fault. If all systems make the same mistake while the task text and the checks are right, the systems are at fault. The item is then doing what it should do and has to be kept. How to read transcripts systematically and classify failures is covered in [@sec-transcripts].

Decide, and write it down. There are three decisions:

- Fix: change the task text, the environment, or the grader. A repaired item gets a new id, and the results under the old id are no longer mixed with those under the new one.
- Retire: take the item out of the score, and archive it together with all its past results, without deleting it.
- Keep: write down why it is hard or easy by nature.

Every item that was read leaves a record: who read it, which transcripts, the conclusion, and the reasons. When it is flagged again in the next round, look at this record first.

Public benchmarks are repaired in this way too. In February 2026, before the release of τ³-bench, the maintainers of τ-bench changed more than 50 tasks in the airline and retail domains. They changed 27 of the 50 airline tasks and 26 of the 114 retail tasks. Most changes were taken from an outside review (τ-Bench Verified), and some came from contributions by Amazon and the community. The reasons for the changes fall into five kinds: wrong expected actions, ambiguous user instructions, constraints that cannot be satisfied, missing fallback behavior, and loopholes in the policy.

The first kind had the largest effect: the expected actions of some tasks violated the domain's own policy, for example by compensating passengers who were not eligible. After the repair, pass^1 (the success rate with a single try) of three models in the airline domain rose by 14.0 to 20.0 percentage points. The maintainers' explanation is that many of the original airline tasks punished agents that followed the policy correctly [@sierra2026tau3fixes]. In a result matrix, such items may show negative discrimination: the better an agent keeps to the rules, the more easily it is judged a failure.

Once the item set has version numbers, a score has to state its version. For the airline domain, with 27 tasks changed, the scores of the versions before and after cannot be compared directly. The same three models were run before and after, and the rise of 14 to 20 points comes mainly from the changes to the items and not from progress of the agents. The regular rotation of tasks has the same problem, covered in [@sec-tasks].

The solution is anchor items: a set of items that stays unchanged across versions and is run with every version and in every run. The results of one system on the anchor items should be the same in both versions. When two groups of systems have each done only one version, their results on the anchor items are what puts the two versions on one scale. How this is computed is the linking of the advanced section. The same set of anchor items can also serve as the anchor set of [@sec-variance]: run every time, it shows drift and links versions as well.

Anchor items have to meet three conditions:

- they have no defects themselves, so they are checked first in a review;
- their distribution of difficulty is close to that of the whole item set;
- there are enough of them: in the simulation of the advanced section, the standard error of linking with 20 anchor items is about 0.2 units of ability.

## Item subsets {#sec-items-subsets}

Back to the case that opened the chapter. When is it worth choosing a subset and ranking systems with fewer items?

There are three conditions:

- There are many items and a single trial is expensive. For a benchmark with several hundred items at a few dollars per trial, halving the items saves real money. For a task set of 30 items built in-house, the money a subset saves does not make up for the risk it brings.
- Enough systems have already run all the items, so that there is something to base the choice on. The paper says five to ten are needed first, and about fifteen for long-term stability [@arxiv2026efficient].
- Only ranks are needed, not scores.

There are at least four risks. The first two are stated in the paper of the case, and this chapter adds the other two.

First, the choice is based on past systems. For which systems an item is informative depends on their ability. An item with a success rate of 50% is most informative for the average level of the time. After a change of generation these items may already be too easy for the new systems. The time test of the paper spans about 105 days on Terminal-Bench, during which the number of agents grew by about 40%. The author writes that the selected tasks will gradually get worse as the population of agents changes. A large jump in ability in particular would quickly make the original selection invalid [@arxiv2026efficient].

Second, the scores are not preserved. The success rate on a subset is not the success rate on all items, and the more one-sided the selection, the larger the difference. Try two subsets on the coding project of the companion data, and compare them with the results on all items:

- Only the 19 items with a success rate between 30% and 70%: the rank correlation of the seven systems' ranking is 0.89. The absolute difference in success rate is 3.4 percentage points on average and 7.1 at most.
- The 20 most informative items: the rank correlation is 0.96, and the difference in success rate is 8.1 points on average and 20.7 at most.

In both cases the same seven systems were used to select the items and to test them, so these two rank correlations are too high. And with only seven systems, 0.96 and 0.89 differ by the order of only one or two pairs of systems, which is not enough to say which rule is better.

Third, the bad items left in the middle range gain weight. The 19 items of the coding project between 30% and 70% include C32, C36, and C41, and all three are defects. C36 has negative discrimination, C41 can be read in two ways, and the failures of C32 come mostly from the infrastructure. Defects are 5 of all 60 items (8%) and 3 of these 19 (16%), so their share doubles. The 25 middle items of the travel project include T60 and T06.

The bad items at the ends (wrong reference answers, leaked answers) are removed, and those in the middle stay. As the previous section said, the bad items in the middle are exactly the ones the flagging rules miss most easily. So review the middle items before choosing a subset.

Fourth, selection and testing have to use different systems. If the same systems are used to select the items and then to test the ranking, the ranks are of course preserved. The paper avoids this with nested cross-validation. It divides the agents again and again into a part for training and a part for testing, and selects the items only on the part for training [@arxiv2026efficient]. Do the same when choosing a subset of your own: hold out a few systems that take no part in the selection and are used only for testing.

@fig-c18-subset puts these points together in one simulation. There are 60 items plus three defective ones, 63 in all. Ten earlier systems try each item 5 times, and items are selected by their success rates. Then ten new systems also try each item 5 times. All of this is repeated 200 times, to see how the ranking from the subset correlates with the true abilities of the new systems.

With the default settings, selecting the 20 items closest to 50% gives an average correlation of 0.76, better than a random subset of the same size (0.70) and worse than all 63 items (0.85). The success rate on the subset differs from that on all items by 4.4 percentage points on average.

Make the new systems stronger, and the advantage of the middle rule disappears. When they are stronger by 1.5 units of ability, it falls to 0.64, the same as a random subset (0.63). Selecting the 20 easiest falls to 0.47, while selecting the hardest has 0.77.

The defects have an effect too. Of the three defective items, the one with two readings has a success rate of 56% on the earlier systems and is selected by the middle rule. Turn off "Defective items", and with new systems stronger by 1.5 the middle rule has 0.70, which is 0.06 higher than with the defects.

```{figure}
//| figure: c18-subset
//| label: fig-c18-subset
//| fig-cap: "Choosing a subset of items (simulated data). 60 items are generated by the two-parameter model, with the same spread as in the companion data; ten earlier systems try each item 5 times, and the rule selects items by their success rates; the average ability of ten new systems is higher than that of the earlier ones by the value set, and they too try each item 5 times, repeated 200 times. Top: the Spearman correlation of the new systems' ranking with their true abilities, with all items, with the chosen subset, and with a random subset of the same size; the box is 25% to 75%, the whiskers 5% to 95%, and the vertical line the median. Bottom: the difference in success rate between the subset and all items. 'Defective items' adds three items built after the defects in the companion data, two of which have a success rate close to 50% on the earlier systems."
```

A safe way has three rules:

- Use a subset only for everyday ranking and screening. Go back to all items for systems with close ranks and for comparisons on which a decision depends.
- Run all items from time to time and check whether the ranks given by the subset still hold; the paper suggests selecting again when the rank correlation falls below 0.75 [@arxiv2026efficient].
- Review the items in a subset before using them, as with anchor items.

There is also a more targeted way to choose a subset. In the range of ability you care about, for example around the top places of a leaderboard, choose the items that best tell systems apart. The information function of the item response model gives how much information each item has at each ability, and the items are chosen by it. This requires reliable discrimination parameters, which, as said above, take many systems; the advanced section demonstrates it on a public result matrix.

## Saturation {#sec-items-saturation}

[@sec-first-run] covered saturation: once every task in an evaluation that can be done is done, it no longer gives a signal of improvement [@anthropic2026demystifying]. Ott et al. collected 3,765 benchmarks from computer vision and natural language processing and found that a large share of them came close to saturation quickly [@ott2022mapping]. [@sec-validity] described the situation of SWE-bench Verified near 80%. OpenAI examined the tasks that the strongest models repeatedly failed to do and found that more than half had substantive defects. Epoch AI inferred from this that at least 16.4% of all tasks are defective.

Seen at the level of items, saturation is a matter of counting: an item can separate two systems only when one of them completes it and the other does not. Items that all leading systems complete carry no information about the ranks among them; neither do items that none of them completes, and some of those are bad items. What a regression gate needs ([@sec-comparison-noninferiority]) is exactly the kind that separates: items that one of the old and new versions completes and the other does not.

@fig-c18-saturation counts them on the public results of SWE-bench Verified. The SWE-bench maintainers keep the per-item results of every submission on the 500 items in a public repository [@swebench2026experiments]. At each point in time, take the 10 submissions with the highest success rates up to then. Then divide the 500 items into three classes: resolved by all 10, resolved by some and not by others, and resolved by none of the 10.

```{figure}
//| figure: c18-saturation
//| label: fig-c18-saturation
//| fig-cap: "Saturation item by item (public data). The 500 items of SWE-bench Verified, divided into three classes by how many of the submissions with the highest success rates up to each point in time resolve them, with colors as in the legend: all resolve it, some do and some do not (the number on the bar), none resolves it; on the right is the range of success rates of these submissions. The data were taken from the public repository SWE-bench/experiments (commit 40f164d) on December 13, 2026: of the 173 submissions with per-item results, the 157 after the release of Verified (August 13, 2024); each submission reports one result per item, and 82 of the 173 are marked as having made more than one attempt internally; only counts are drawn, and the per-item results are not reproduced. After March 2026 there is only one entry (September 1, 2026, 71.8%), which did not reach the top 20."
```

At the end of 2024, the success rates of the top 10 were between 51.8% and 62.2%, and 248 items could separate them. By March 2026 the top 10 were between 75.8% and 79.2%. By then 290 items were resolved by all of them and 48 by none, and only 162 items still separated them.

The ranks rest on these 162 items. The first and the 10th place differ by 3.4 percentage points, and their results differ on only 61 items. Paired item by item, the 95% interval of this difference is 0.3 to 6.5 percentage points, which barely excludes 0. The first and the 5th place differ by 1.8, with an interval of −0.9 to 4.5, which contains 0.

One can also ask how reliable the ranks of the top 10 are in themselves. Split the 500 items at random into two halves of 250 and rank the top 10 with each half. The rank correlation between the two rankings is only 0.21 on average. Twice as many items give a steadier ranking, but projected to 500 items by the Spearman-Brown formula of [@sec-validity], it is still only about 0.34. The top 20 (74.4% to 79.2%) do a little better, with 0.35 between the halves. This benchmark can still separate a system at 50% from one at 75%, but it can no longer put the top 10 in order.

These numbers have to be read together with their source. The results in the repository were run and reported by each submitter; harnesses and conditions differ, and some made several attempts internally. Among the top 10, 4 are marked as such and 1 carries no mark. The repository collects only per-item results run by the submitters themselves. Since November 2025 it has accepted only submissions from academic and research teams with an open-source method and a peer-reviewed paper [@swebench2026experiments]. The scores that providers of frontier models publish themselves (for example the 80.9% cited in [@sec-validity]) are not among them.

In the repository, 175 folders have per-item results. For 2 of these, the per-item results do not match their own metadata (for example, 0% by the per-item results and 69.6% in the metadata), and they were not counted.

How many of the 48 items that none resolves are bad items is something the matrix cannot answer. 26 items are resolved by none of the 173 submissions. By the review cited in [@sec-validity], more than half of the items that the strongest models repeatedly fail to do have substantive defects. For a benchmark close to saturation, the item-level analysis gives three things to do:

- move the items that all leading systems complete to a regression eval, where, as [@sec-first-run] said, they can still guard against regressions;
- examine one by one the items that none completes, and fix or retire them;
- add new hard items with evidence that they can be solved, so that the number of items that separate the leading systems grows again.

All three change the item set, so all of them have to be done under a new version number, with the anchor items kept.

::: {.principle}
**Question**: Which items in a success rate are doing the work, and which are working against it?

**Principle**: Regularly lay the results out as a matrix of items × systems and check it item by item. Bad items bias the estimate toward some systems. More trials do not remove this bias, and neither do more items as long as the share of bad items stays the same. Having few items only makes the interval wider. So repair the items first, then add items. The statistics only pick out the items to read; the judgment comes from reading transcripts. Every change of the item set gets a new version number, and unchanged anchor items connect the versions.

**Simplest option**: Sort the items by success rate, take a few from each end, have a person read their transcripts, and write down the reason for fixing, retiring, or keeping each.
:::

::: {.advanced title="Item response theory, fit, information, differential item functioning, and linking"}
This section gives the derivations of the item response theory used in the main text, and assumes that the reader is familiar with maximum likelihood estimation, Fisher information, and logistic regression. It derives in full:

- the 1PL and 2PL models and their identification constraints, and the alternating Newton estimation of the penalized joint likelihood, with standard errors;
- why discrimination cannot be estimated well from a few systems, how many systems it takes, and the null distribution of the item-rest correlation when there are few systems;
- the chi-square statistic of item fit and the parametric bootstrap;
- the item information function and the choice of a subset;
- the Wald test of uniform differential item functioning and its power;
- mean-sigma linking and shift linking with anchor items.

Several of them are demonstrated on the public result matrix of SWE-bench Verified. The section only outlines the following and gives references: the three- and four-parameter models, computerized adaptive testing, and factor analysis and multidimensional item response theory for testing unidimensionality. A systematic textbook is the one by Embretson and Reise [@embretson2000item]. Lord's book is the source for the information function, linking, and adaptive testing [@lord1980applications].

#### 1PL and 2PL {#sec-items-adv-models}

System $s = 1, \dots, S$ does $n_{si}$ valid trials on item $i = 1, \dots, I$ and succeeds $k_{si}$ times. An item response model makes two assumptions. Given the ability $\theta_s$ of the system, the trials are independent of each other, and the probability of success depends only on $\theta_s$ and the parameters of the item:

$$
\begin{aligned}
k_{si} \mid \theta_s &\sim \text{Binomial}(n_{si}, P_{si}), \\
P_{si} &= \sigma\big(a_i(\theta_s - b_i)\big), \\
\sigma(x) &= \frac{1}{1 + e^{-x}}.
\end{aligned}
$$ {#eq-c18-model}

The assumption of independence given ability is called local independence. It rules out an interaction of system and item. The companion data do have an interaction, so the model does not hold completely, and this is one source of the bias in several estimates below.

The derivative of $P_{si}$ with respect to $\theta_s$ is $a_i P_{si}(1 - P_{si})$, which equals $a_i/4$ at $\theta_s = b_i$, so $a_i$ determines the slope of the curve at its midpoint. The 1PL model sets all $a_i = 1$, and then $\operatorname{logit} P_{si} = \theta_s - b_i$, the same form as the Bradley-Terry model [@bradley1952rank].

The model has an identification problem: several sets of parameters give the same probabilities. For any $c > 0$ and $d$, replace $\theta_s$ by $c\theta_s + d$, $b_i$ by $cb_i + d$, and $a_i$ by $a_i/c$, and all $P_{si}$ stay the same. So the scale has to be fixed by hand: `items.py` standardizes the abilities of the systems at hand to mean 0 and standard deviation 1. The 1PL model is free only up to a shift, and fixing the mean is enough.

This decides what the scale means: with the same items and other systems, the scale changes. The abilities of different groups of systems cannot be compared directly; that takes the linking below.

Write $\operatorname{logit} P_{si}$ as $a_i\theta_s + c_i$ with $c_i = -a_i b_i$. When $\theta$ is known, the $(a_i, c_i)$ of each item is a binomial logistic regression on $\theta_s$ with only $S$ data points. Everything below starts from this.

#### Estimation and standard errors {#sec-items-adv-estimation}

The log-likelihood is

$$
\begin{aligned}
\ell = \sum_{s,i} \Big[ & k_{si} \log P_{si} \\
&+ (n_{si} - k_{si}) \log(1 - P_{si}) \Big].
\end{aligned}
$$

Let the residual be $r_{si} = k_{si} - n_{si}P_{si}$ and the weight $w_{si} = n_{si}P_{si}(1 - P_{si})$. Differentiating with respect to $\eta_{si} = a_i\theta_s + c_i$ gives $\partial \ell/\partial \eta_{si} = r_{si}$ and $\partial^2 \ell/\partial \eta_{si}^2 = -w_{si}$, so

$$
\begin{aligned}
\frac{\partial \ell}{\partial c_i} &= \sum_s r_{si}, \\
\frac{\partial \ell}{\partial a_i} &= \sum_s \theta_s r_{si}, \\
\frac{\partial \ell}{\partial \theta_s} &= \sum_i a_i r_{si},
\end{aligned}
$$

and the Fisher information matrix of the block of item parameters is

$$
\mathcal{I}_i = \sum_s w_{si} \begin{pmatrix} \theta_s^2 & \theta_s \\ \theta_s & 1 \end{pmatrix},
$$ {#eq-c18-fisher}

while the ability block is $\sum_i a_i^2 w_{si}$. Estimating all item parameters and all abilities at once is called joint maximum likelihood. It has two faults.

First, the estimate may not exist: when all trials of an item succeed or all fail, $b_i$ runs off to infinity, just like the systems in [@sec-human-grading] that win everything or lose everything. Second, it is biased. The parameters of each item are determined by only $S$ points, $S$ does not grow with the number of items, and the estimates do not converge to the true values. Logistic regression on small samples overestimates the absolute value of the slope.

`items.py` adds three priors, which amounts to adding penalty terms to the log-likelihood: $a_i \sim N(1, 1)$, which is allowed to be negative, since otherwise items with negative discrimination could not be found; $c_i \sim N(0, 2^2)$; and $\theta_s \sim N(0, 1)$. With the penalty the estimate always exists, and slopes that are too large in small samples are pulled back.

The solution uses an alternating Newton method. With the abilities fixed, take one Newton step for the $(a_i, c_i)$ of each item, using @eq-c18-fisher plus the curvature of the prior. Then, with the item parameters fixed, take one Newton step for each $\theta_s$. Repeat until the change per step is below $10^{-7}$. Each of the two blocks is concave by itself, and the iteration is stable. After convergence the abilities are standardized, and $a$ and $c$ are converted accordingly.

The standard error of $a_i$ is taken from the diagonal of the inverse of @eq-c18-fisher plus the curvature of the prior, and the standard error of $b_i = -c_i/a_i$ from the delta method:

$$
\begin{aligned}
\operatorname{Var}(\hat b_i) \approx \frac{1}{a_i^2}\Big[ & \operatorname{Var}(\hat c_i) + b_i^2 \operatorname{Var}(\hat a_i) \\
&+ 2b_i \operatorname{Cov}(\hat a_i, \hat c_i)\Big].
\end{aligned}
$$

Both standard errors treat the abilities as known and ignore the error of the abilities themselves, so they are too small. When $|a_i|$ is close to 0, $b_i$ has no meaning, and `items.py` does not report it when the standardized $|a_i| \le 0.2$.

With many systems, the standard way is marginal maximum likelihood. It treats ability as a random effect from a normal distribution, integrates it out, and estimates only the item parameters, solved with the EM algorithm [@bock1981marginal]. The estimates of the item parameters then converge as the number of systems grows. The logistic model with crossed random effects of [@sec-variance-glmm] is a 1PL in which both ability and item are random effects, with an interaction of system and item added. With a few systems, neither way can rescue discrimination, for the reason given in the next subsection.

#### Why discrimination cannot be estimated well from a few systems {#sec-items-adv-few}

By @eq-c18-fisher, when the abilities are known and all $P_{si}$ are near 50%, $w_{si} \approx n/4$ and

$$
\operatorname{Var}(\hat a_i) \approx \frac{1}{\sum_s w_{si}(\theta_s - \bar\theta)^2} \approx \frac{4}{n S \sigma_\theta^2},
$$

where $\sigma_\theta^2$ is the variance of the systems' ability on the logit scale. The precision of the slope depends on how widely the independent variable is spread, as in ordinary regression. On the standardized scale $\sigma_\theta = 1$, and with $n = 5$ and $S = 7$ the standard error is about $\sqrt{4/35} = 0.34$. When $P_{si}$ is away from 50%, $w_{si}$ is smaller and the standard error larger, and the prior pulls it back a little. The median standard errors of $a$ for the coding and travel projects of the companion data are about 0.42 and 0.34.

How large is the signal? The companion data were generated with $\log a \sim N(0, 0.25^2)$, so the standard deviation of $a$ is about 0.26. The standard deviation of the systems' ability is about 0.55, and on the standardized scale $a$ has to be multiplied by 0.55, which gives a standard deviation of about 0.14. The standard error is more than twice the signal. Measurement error attenuates a correlation coefficient (the advanced section of [@sec-validity]), so the correlation of the estimated $a$ with the true value is at most about $0.14/\sqrt{0.14^2 + 0.34^2} = 0.38$.

In practice it is lower. The success probability of most cells is far from 50%, so $w_{si}$ is much smaller than $n/4$, and the abilities themselves are estimated too. In the simulation only about 0.2 is left, and it is 0.20 without the interaction as well.

For the standard error to be no larger than the standard deviation of the signal, on the scale of the true values $4/(nS\sigma_\theta^2) \le 0.26^2$ is needed, that is,

$$
nS\sigma_\theta^2 \ge 59.
$$

With $\sigma_\theta = 0.55$, $nS \ge 196$, about 40 systems at 5 trials per cell; with $\sigma_\theta = 1.5$, comparable to a leaderboard that spans several generations of models, $nS \ge 26$, about 6 systems. This is only a lower bound. It assumes that the success probability of every cell is near 50%, while the standard deviation of difficulty between items is about 1.77.

`items.py --simulate` gives the actual numbers, all with 60 items and 5 trials per cell:

- With $\sigma_\theta = 0.55$, for 6, 20, 40, and 100 systems the actual error of $a$ is 0.80, 0.45, 0.35, and 0.26, and the correlation with the true value 0.20, 0.40, 0.48, and 0.63. It takes about 100 systems for the error to come down to the size of the signal, more than twice the lower bound.
- With $\sigma_\theta = 1.5$, 6 systems have an error of 0.44 and a correlation of 0.33, 20 systems an error of 0.26 and a correlation of 0.63, and 100 systems a correlation of 0.88. Again it takes about three times the lower bound.
- With an interaction (standard deviation 0.61), 100 systems, and $\sigma_\theta = 0.55$, the reported standard error is 0.22 and the actual error 0.28. The standard error is too small by about one fifth, which is the price of a model that does not hold completely.

The difficulty parameters are much better off. The variance of $c_i$ is about $4/(nS)$, which does not depend on the spread of the abilities. With $n = 5$ and $S = 7$ the standard error is about 0.34, while the standard deviation of difficulty between items on the logit scale is about 1.77, five times as large. This is why, in the main text, items can be ordered by difficulty and not by discrimination. It says on the logit scale what @eq-c18-reliability says for success rates.

The rule for negative discrimination uses the correlation coefficient and not $a$, and requires that the two have the same sign. The reason is that the distribution of the correlation coefficient under the null hypothesis has a simple form. Suppose the total scores of the systems are independent of an item unrelated to ability and approximately normally distributed. The density of the sample correlation coefficient $r$ over $S$ points is then proportional to $(1 - r^2)^{(S-4)/2}$. For $S = 4$ this is the uniform distribution on $[-1, 1]$, and $P(r \le -0.5) = 0.25$; for $S = 7$,

$$
P(r \le -0.5) = \frac{\int_{-1}^{-0.5} (1 - r^2)^{3/2} \, dr}{\int_{-1}^{1} (1 - r^2)^{3/2} \, dr} \approx 0.13.
$$

Of 60 items unrelated to ability, about 8 are expected to fall below the line by chance. For items that really discriminate, the expected correlation is around 0.45 (from the signal and noise above), and the chance of falling below −0.5 is small. The rule therefore flags some items by mistake. The mistaken flags for negative correlation counted by `--redraw` are most frequent in the robot project, which has only four systems, 2.3 per redraw on average. The coding project, with seven systems, has 1.0.

#### Item fit {#sec-items-adv-fit}

The Pearson chi-square statistic of item $i$ is

$$
X_i^2 = \sum_s \frac{(k_{si} - n_{si}\hat P_{si})^2}{n_{si}\hat P_{si}(1 - \hat P_{si})}.
$$

When the parameters are known, each term is approximately a chi-square with one degree of freedom, and $X_i^2$ approximately follows $\chi^2_S$. The parameters are estimated, so there are fewer degrees of freedom, but how many fewer is not clear. The item parameters use up two, while the abilities are shared by all items, and each item bears only part of them. In addition, each cell has only 5 trials and $\hat P_{si}$ is often close to 0 or 1, so the chi-square approximation is unreliable.

The parametric bootstrap avoids all this: redraw all numbers of successes from the fitted $\hat P_{si}$, fit again, recompute $X_i^{2*}$ for each item, repeat $B$ times, and take as the p-value

$$
p_i = \frac{1 + \#\{X_i^{2*} \ge X_i^2\}}{1 + B}.
$$

Adding 1 to the numerator and the denominator ensures that the p-value is not 0 and that the test is not too liberal under the null hypothesis. The smallest unit of the p-value is $1/(B+1)$. With a Bonferroni correction for the number of items the threshold is $0.05/I$, which is 0.00083 for $I = 60$. So $B$ has to be far larger than 1,200 to reach a decision, and `items.py` uses 5,000. C41 has $X^2 = 28.2$; none of 5,000 resamples reached it, a further check with twenty thousand found none either, and the p-value is below 0.0001.

The test of fit does not catch items with negative discrimination. An item with negative discrimination can be fitted perfectly well by a falling logistic curve, since 2PL allows $a_i < 0$: the p-value of C36 is 0.76. What it catches is items that resemble no monotonic curve, such as those that split in two by system when the task can be read in two ways.

With many items and many systems, a common statistic is $S\text{-}X^2$ by Orlando and Thissen, which groups systems by total score and so avoids the bias of grouping by estimated ability [@orlando2000likelihood]. With a few systems no groups can be formed, and the parametric bootstrap is more suitable.

#### The information function and the choice of a subset {#sec-items-adv-information}

The Fisher information that the result $Y$ of one trial provides about ability is the variance of the derivative of the log-likelihood with respect to $\theta$. With $\operatorname{logit} P = a(\theta - b)$, $\partial \log p(Y)/\partial \theta = a(Y - P)$, whose variance is $a^2 P(1-P)$. So the information function of item $i$ is

$$
\mathcal{I}_i(\theta) = a_i^2 P_i(\theta)\big(1 - P_i(\theta)\big),
$$ {#eq-c18-info}

$n$ trials give $n$ times as much, and the information of the items adds up to the test information. The standard error of an ability estimate is about the reciprocal of the square root of the test information. The information of an item is largest at $\theta = b_i$, where it is $a_i^2/4$. When $P(1-P)$ falls to half, $P = 0.146$ or $0.854$, which corresponds to $\theta - b_i = \pm 1.76/a_i$. This is where the range in the case comes from. With $a = 1$, items with a success rate between 15% and 85% have at least half of the maximum information, and 30% to 70% is a narrower choice [@arxiv2026efficient].

This expression explains two things about choosing a subset. First, information is information about a particular ability. Items chosen because the success rate of all systems at the time is close to 50% are most informative for systems of average level. To separate the top places of a leaderboard, one should choose the items that are most informative near the ability of the top places, and these are on the hard side for the average level. Second, information is proportional to $a_i^2$, so choosing items by information takes a reliable $a_i$, and that, as said above, takes many systems.

tinyBenchmarks does exactly this. It fits an item response model to the results of many models, picks 100 of the 14,000 questions of MMLU, and can estimate the score of a new model from them [@polo2024tinybenchmarks]. There is also a study that found that methods such as item analysis and item response theory can hardly reduce the variance of evaluation results significantly [@madaan2024quantifying].

The public result matrix of SWE-bench Verified has enough systems to test this. The data are the same download as in @fig-c18-saturation of the main text (December 13, 2026), here with all 173 submissions and 500 items [@swebench2026experiments]. The per-item results are not reproduced with the book. Readers can download them from this public repository and recompute the numbers of this subsection and of the main text with `code/swebench/verified.py`. With 2PL fitted to all 173 submissions, the median of $a$ is 1.99 (with standardized ability), which shows that the abilities of these submissions are widely spread.

Take the 100 submissions before July 1, 2025 as the "earlier systems" and select items on them; test with the 73 submissions after that. Keeping the items with a success rate of 30% to 70% on the earlier systems leaves 176. The rank correlation of the ranking on a subset with the ranking on all 500 items is:

- All 73 new submissions: 0.970 for the middle range, and 0.979 on average for random subsets of the same size, about the same.
- Only the top 20 of the new submissions (success rates 74.2% to 79.2%): only 0.43 for the middle range, and 0.71 on average for random subsets (5% quantile 0.52). The 176 items that are most informative at the ability of the strongest few of the earlier systems have 0.90.

The items of the middle range are already too easy for the new top 20, whose ranks rest on harder items.

These numbers have to be compared with a baseline. When the new top 20 are ranked with two halves of 250 items each, the rank correlation between the halves is only 0.39. The ranks given by all 500 items are therefore themselves unstable. The 0.90 above is a correlation between a subset and all items; the subset is part of all items, and part of the correlation comes from the overlap. What it shows is that almost all differences among the top 20 lie on these 176 items, not that these 176 items rank them accurately.

This matrix also shows how the number of systems affects discrimination. Take a few submissions at random, estimate $a$ on them alone, and correlate it with the estimate on 173 submissions:

- With 6, the correlation is about 0.48 (counting only items with both successes and failures among these submissions, about 320 on average). With 6 that are adjacent in time, whose abilities are closer, it is only 0.37.
- With 20 and 50 it is 0.69 and 0.83.

Note that many submissions share a model or a harness, so the submissions are not independent of each other, and the standard errors estimated on 173 submissions are too small.

#### Differential item functioning {#sec-items-adv-dif}

When systems of the same ability do the same item under two conditions and have different probabilities of success, the item has differential item functioning (DIF) between the two conditions. The conditions can be resource configurations, types of user, or text and voice, or whether the source material of an item was made public before or after the training cutoff. If all items become harder or easier together, that is the effect of the condition itself and not DIF. DIF is about some items changing more or less than the rest.

The logistic regression test of Swaminathan and Rogers matches ability by the total score and then looks at whether the condition can still explain success and failure [@swaminathan1990detecting]. The option `items.py --dif` follows the same idea but matches by the ability estimated with 1PL. The columns of the model are "system × condition", each with its own ability $\theta_{sc}$, which absorbs the common effect of the condition on all items. The model is

$$
\operatorname{logit} P_{sci} = \theta_{sc} - b_i - \gamma_i x_c,
$$

where $x_c$ is 1 for the columns under the condition being examined, the focal group, and 0 for those under the condition used as the basis of comparison, the reference group. A value of $\gamma_i > 0$ means that for the focal group this item is harder than the common change would make it.

`items.py --dif` first estimates the ability of each column on all items with 1PL. It then fixes the abilities, estimates $(b_i, \gamma_i)$ for each item, obtains the standard error of $\gamma_i$ from the Fisher information, and forms the Wald statistic $z_i = \hat\gamma_i/\text{SE}$. The information matrix of $(b_i, \gamma_i)$ is $\begin{pmatrix} W_R + W_F & W_F \\ W_F & W_F \end{pmatrix}$, where $W_R$ and $W_F$ are the sums of $w_{sci}$ under the two conditions, and its inverse gives

$$
\begin{aligned}
\operatorname{Var}(\hat\gamma_i) &= \frac{W_R + W_F}{(W_R + W_F)W_F - W_F^2} \\
&= \frac{1}{W_F} + \frac{1}{W_R}.
\end{aligned}
$$

So the power of a DIF test depends on how many trials this item has under each condition and how far its success rate is from 50%. In the supplementary design of the coding project in the companion data, M1-H1 and M2-H2 do 30 items 3 times each under the loose configuration. The standard configuration is the condition of the main design, and the 5 trials of each of these two systems in the main design serve as the reference. When the data were generated, 5 memory-intensive items were made an extra 1.6 logits harder under the standard configuration, and three of them, C05, C26, and C60, are among these 30 items.

`items.py --dif` puts C05 first ($\hat\gamma = -1.88$, $z = -1.45$, easier under the loose configuration), C60 fourth, and C26 fifth. None of them reaches the threshold after the Bonferroni correction, $|z| > 3.14$.

This is a problem of power. Without infrastructure errors, each item has 5 to 6 valid trials under the loose configuration and 7 to 10 under the standard configuration. The standard errors of the three items are between 1.0 and 1.4. With a true $\gamma = -1.6$, the expected size of $z$ is between 1.2 and 1.6. The power at a two-sided 5% level is then about 20% to 40%, and after the correction for 30 items below 7%. For 80% power after the correction, the expected size of $z$ has to reach $3.14 + 0.84 = 3.98$, and the standard error has to fall to $1.6/3.98 \approx 0.40$. The information then has to grow by a factor of about 6 to 12, which means increasing the valid trials under each condition to around 40 to 100.

When condition and ability are entangled, DIF and discrimination cannot be told apart. The environment images of SWE-bench were rebuilt on September 11, 2025. As [@sec-environments] explained, the git repository in the container had kept later commits, and agents could find the real fix in them. Take the dates of the submission folders as the dividing line (the date is only an approximation of the image version). The public matrix then has 132 submissions before and 41 after, and those after are stronger on average.

First estimate ability by 1PL and test every item (Bonferroni correction for 500 items, $|z| > 3.891$). After the correction 17 items are significant, and 16 of them became harder after the rebuild. Then look only at submissions of similar ability (success rates of 60% to 80%; 44 before, 68.4% on average, and 34 after, 72.1% on average). Of these 16, 15 fell. One item from pytest, for example, fell from 77% to 38%, although the group after is stronger by 3.7 percentage points on average. This fits the removal of the leaked git history: items that were completed with the ready-made fix in the repository could no longer be done after the rebuild.

With ability estimated by 2PL instead, none is significant. The $a$ of all 16 items that became harder is below the median of 1.99, and that of the one that became easier is 3.25. The two groups of systems differ in ability, and the change is entangled with ability. The 1PL model assumes the same slope for every item. On items with a small $a$, strong systems do less well than it expects, and the items are reported as harder. On items with a large $a$ it is the other way around, and they are reported as easier. The 2PL model absorbs both into $a$.

One can also compare item by item between submissions of similar ability, without a model. After the correction 4 items are significant, all of which became easier after the rebuild. One of them is the very item that 1PL reported as easier, and another rose from 36% to 94%. Of the 26 items with $|z| > 3$, 22 became easier and 4 harder. If the submissions were independent, chance alone should give only about 1.3, but many submissions share models and harnesses.

A number of items did change with the rebuild, some up and some down, and the reasons can be known only by reading logs and transcripts. The lesson is that to test the effect of a condition, it is best to have the same systems do the items under both conditions. The supplementary designs of the companion data are arranged in this way. When that is not possible, at least compare systems of similar ability.

DIF is a tool for later chapters. [@sec-integrity] uses it to check for contamination. It asks whether items whose source material was public before the training cutoff are easier, at the same ability, than those after it. In [@sec-conversation], the text and voice versions of the same set of tasks are compared to see which tasks become harder in voice.

#### Anchor items and linking {#sec-items-adv-linking}

Two versions of an item set have each been done by a group of systems. The two are fitted separately, each with its own scale: each time the group at hand is standardized to mean 0 and standard deviation 1. The two scales differ by a linear transformation $\theta^* = A\theta + B$, and correspondingly $b^* = Ab + B$ and $a^* = a/A$. The shared anchor items have a difficulty estimate on each of the two scales. Solving for $A$ and $B$ from these is called linking. The mean-sigma method takes

$$
A = \frac{\operatorname{sd}(b^{\text{reference}})}{\operatorname{sd}(b^{\text{new}})}, \qquad
B = \overline{b^{\text{reference}}} - A\,\overline{b^{\text{new}}},
$$

with the means and standard deviations computed over the anchor items. Methods that solve for $A$ and $B$ from the difference of the item characteristic curves (the Haebara method and the Stocking–Lord method) are more stable; see the book by Kolen and Brennan [@kolen2014test]. The 1PL model has only a shift: $A = 1$, and $B$ is the average difference of the anchor items' difficulties. Its standard error is the standard deviation of these differences divided by the square root of the number of anchor items.

`items.py --link 20` simulates one rotation on the coding project. It takes 20 random anchor items, which both versions have. The other 40 are sorted by success rate; the 20 easier ones are only in version 1, and the 20 harder ones only in version 2. The three systems with lower total success rates do only version 1, and the four with higher ones only version 2. By success rate alone, group 2 has 35% to 51% on its own version and group 1 has 48% to 59%. So group 2 looks like the weaker group, because the items it did are harder.

Fit 1PL separately, with each group centered on itself, and the average ability of group 2 is 0.54 lower than that of group 1. On the 17 anchor items that have both successes and failures in both groups and can be used for linking, the shift is $B = +1.14$ (standard error 0.17). After linking, group 2 is 0.61 higher than group 1, while a joint fit of all systems on all items puts it 0.71 higher.

Linking corrects the direction, but the size still falls short. Averaged over 30 random choices of anchor items, with 10, 20, and 30 anchor items the difference between the groups after linking is 0.51, 0.53, and 0.59. This is about 20% to 30% smaller than the 0.71 of the joint fit, while the standard errors of $B$ are 0.31, 0.21, and 0.18.

This shortfall is systematic and not noise. On data generated strictly by 1PL, `test_recovery.py` has checked that the same procedure recovers a known difference between groups. The companion data have unequal $a$ and an interaction of system and item, so 1PL does not hold completely. In the separate fits, the shrinkage of the priors also pulls the scales of the two groups toward the middle.

Four points need attention in practice:

- The anchor items themselves are not changed, neither their task text nor their environment nor their grader.
- The difficulties of the anchor items have to be spread out and not taken only from the middle.
- The anchor items have to be checked for DIF of their own. Suppose the difference in difficulty of one anchor item between the two versions is clearly out of line with the rest. Then it has changed (for example, it has leaked) and has to be removed from the anchor items before linking.
- The more anchor items, the more stable; around 20 is a starting point.

The rotation of [@sec-tasks], the version management of [@sec-development], and the contamination checks of [@sec-integrity] all use this step.

#### Overview: the three-parameter model, adaptive testing, and unidimensionality {#sec-items-adv-survey}

The three-parameter model adds a lower limit to 2PL: $P = g_i + (1 - g_i)\sigma(a_i(\theta - b_i))$, where $g_i$ was originally the probability of guessing a multiple-choice question correctly. In agent evaluation, checks that are too lenient and leaked answers both raise the lower limit. The four-parameter model adds an upper limit $u_i < 1$ as well. The feasibility parameter of Rodriguez et al. is such an upper limit, for some items that nobody can possibly do because of annotation errors [@rodriguez2021evaluation]. The additional parameters are even harder to estimate than $a$; do not use them with a few systems [@lord1980applications; @embretson2000item].

Computerized adaptive testing picks the next item by the current estimate of ability, choosing the one that is most informative at this ability. It stops when the standard error has fallen to a preset value [@wainer2000computerized; @vanderlinden2010elements]. Agent trials are expensive, so adaptive testing is very attractive. It has two limits: it needs item parameters calibrated in advance on many systems, and using the same items over and over makes them leak easily.

Item response theory assumes that one ability is enough to explain the correlations between items, which is called unidimensionality. Agent tasks are often not like this: coding is mixed with operations, browsing with reasoning. The items of the main text whose discrimination is negative although the grading is not wrong may be a sign of a second ability.

The way to test this is a factor analysis of the residuals of system × item, to see whether the items still have correlations in clusters after the first ability has been removed. If so, use multidimensional item response theory [@reckase2009multidimensional]. Burnell et al. ran a factor analysis on the results of 29 language models on 27 tasks and obtained three factors, reasoning, comprehension, and language modeling [@burnell2023revealing]. Ruan et al. found from about 100 public models that benchmark scores can be predicted from a low-dimensional space of capabilities [@ruan2024observational]. A factor structure cannot be estimated from a few systems. What can be done is to group the items by source (the same repository, the same domain) and see whether the residuals within a group are correlated.
:::

## Design exercises {#sec-items-exercises .unnumbered}

::: {.exercise #exr-c18-1 title="Find the bad items in a result matrix"}
First find the planted defects in the companion simulated result matrix, then use the same method to check your own items.

1. Choose the data of one project from @tbl-c03-exercises, and do not look at the flags of `items.py` yet. Sort the items by success rate yourself and list 5 from each end. Write down for each item what you think may be wrong with it and which transcripts you would read to judge.
2. Run `code/stats/items.py data/<project> --all --lang en`. For each flagged item, write down which rule flagged it, and whether it belongs to one of the kinds of defect in this chapter's table or may be hard or easy by nature. Compare with your list from step 1 to see which items sorting alone can find and which take the rules.
3. Open the `defects` of `data/<project>/truth.json` and count how many were flagged, how many were missed, and how many were flagged by mistake. For projects whose result is success or failure (coding, travel, robot), also run `--redraw 200` to see how much of this result is luck. Which kinds of defect are flagged almost every time, and which are often missed?
4. For the items flagged by mistake, explain why the rule flags them: a negative correlation by chance, or an item that is truly hard or truly easy? For those missed (if any), explain why they do not stand out in the matrix.
5. Move on to your own items. Arrange the results of the real runs of the project you chose since Chapter 2 into `trials.csv` in the format described in `data/README.md` (one row per trial, with a separate column for interrupted trials), and put it in a directory. Run `items.py`, and run it once more with `--infra fail`. With only two or three systems, the columns on discrimination and 2PL are unreliable. Look only at the two ends of the success rate, the share of interruptions, and the rater disagreement.
6. Take 3 items from each end, plus the flagged ones, and read two or three transcripts of each. Following the loop of this chapter, write down the decision to fix, retire, or keep, with the reasons.

The data for each project, following @tbl-c03-exercises:

- Coding and operations, travel booking and customer service, robot: `data/coding`, `data/travel`, and `data/robot` of the companion simulated data, main design, seven systems under test (four for the robot). With only four systems, the columns of the two-parameter model are there only for completeness, and `items.py` reminds you not to read them.
- Long-running business: `data/operations`, with scenario configurations as items and the final funds as the result. `items.py` replaces the difficulty by the average final funds of the systems in this scenario, replaces "all systems fail" by "no system exceeds the baseline", and has no columns for the item response model.
- Open-ended research: `data/research`, where an average score of the two experts of at least 3 counts as a success. There are four systems under test, and the columns of the two-parameter model are again not to be read. The column on rater disagreement comes from the two experts.

Scale and estimate: steps 1 to 4 need no new trials, 0 tokens, about 2 hours. Steps 5 and 6 use existing results and need no new trials; reading a dozen or more items with two or three transcripts each takes about 3 to 5 hours. For how to do it in each project and the reference values, see [@sec-app-exercises-c18-1] of [@sec-app-exercises].
:::

::: {.exercise #exr-c18-2 title="Subsets, anchor items, and differential item functioning"}
Use several options of `items.py` to check what this chapter says about subsets, linking, and differential item functioning. The long-running business has no item response model; use the data of the coding project for steps 1, 3, and 4.

1. On the project you chose, run `--band 0.3,0.7` and `--subset 20` (`--subset` selects items by a; for projects with only four systems run only `--band`). Note which flagged items each subset contains, the rank correlation of the ranks, and the average and the maximum of the difference in success rate. Explain why the rank correlations here are too high.
2. Open @fig-c18-subset, and with "How much stronger the new systems are" at 0, 0.75, and 1.5, note the average correlation of each of the four rules. Find the place where the middle rule goes from better than a random subset to about equal to it, and explain why.
3. Run `--link 10`, `--link 20`, and `--link 30`. There have to be at least 2 fewer anchor items than items: the robot project has 30 items, so run only the first two; open-ended research has 20 items, so run `--link 5` and `--link 10` instead. Note the shift $B$, its standard error, and the difference in ability between the two groups after linking against that of the joint fit. When the number of anchor items is doubled, by about how much does the standard error of $B$ shrink, and does this agree with what the square root of the number of anchor items predicts?
4. Run `--dif` on the coding, travel, or robot project. Look in `truth.json` for the items on which the condition of the supplementary design had an additional effect when the data were generated. For the coding project, `resource.memory_tasks` lists the items made additionally harder under the standard configuration. For the travel and robot projects you can compare the true probabilities `p` under the two conditions and find the few that change most. In which places do they come, and are they significant? By the formulas of the advanced section, compute how many systems and how many trials are needed under each condition for these items to be detected after the correction.

The long-running business project has no item response model, so use the coding project for steps 1, 3, and 4. Open-ended research has no supplementary design, so use the coding project for step 4.

Scale and estimate: 0 tokens; each run takes a few seconds to a minute, about 2 hours in all.
:::

## Further reading {#sec-items-reading .unnumbered}

- @arxiv2026efficient: selecting a subset of the tasks of agent benchmarks by past success rates, how several rules do on held-out agents, harnesses, and times, and the analysis of why ranks are preserved and scores are not.
- @rodriguez2021evaluation: analyzing the items of a leaderboard with item response models, the relation between negative discrimination and annotation errors, and using the model to pick items worth annotating and worth evaluating.
- @sierra2026tau3fixes: how a public benchmark reviews and changes its own tasks, with examples of each of the five kinds of problem and the scores before and after the changes.
- @embretson2000item: a textbook of item response theory, from 1PL to multi-parameter models, estimation, fit, and information functions, written for readers in psychology, with concrete examples.
- @kolen2014test: the standard reference on the design of anchor items and on methods of linking and equating; read it when an item set changes version.
- @truong2026ai: the online textbook AI Measurement Science; chapter 3 goes from the meaning of measurement to the Rasch model and multi-parameter logistic models, and chapter 6 covers choosing items by Fisher information and computerized adaptive testing; it can be read after the advanced section of this chapter.
