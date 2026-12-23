---
status: done
synopsis: "People who grade make errors too. This chapter explains how to organize expert grading and how to find out whether two people grade alike. It then covers rankings from pairwise comparison, human baselines, and trials on real robots. It ends with how to protect the people who take part, and when a person has to grade."
---

# Human Grading {#sec-human-grading}

::: {.case title="September 2025 · GDPval has experts of the same occupation grade blind"}
On September 25, 2025, OpenAI released GDPval, a set of real work tasks. They come from the main sectors of the US economy and were written by experienced professionals of each occupation. What has to be handed in is a deliverable such as a legal document, an engineering drawing, a customer service conversation, or a nursing care plan (for how the tasks were written, see [@sec-tasks]). There is no standard answer that code could check such a deliverable against, so OpenAI had experts of the same occupation grade them. An expert receives the task requirements and the reference files, and has two or more deliverables in front of them without any mark of their origin. One is by a human expert, and the others are by models. The expert ranks them and writes down the reasons [@openai2025gdpval; @patwardhan2025gdpval].

The paper gives several details of this grading [@patwardhan2025gdpval]. The experts who wrote the tasks have at least 4 years of work experience in their occupation and had to pass a video interview, a background check, training, and a test. Other experts of the same occupation did the grading, and the paper does not state the qualifications required of them. The public tasks number 220. On this subset, each model produced 3 deliverables for each task, and 3 raters each graded every deliverable once. One comparison took more than an hour on average.

How well do two raters agree on the same deliverable? The paper gives a rater's verdict a value: 1 for preferring the model, 0 for preferring the person, and 0.5 for a tie. The percent agreement of two raters is 1 minus the absolute difference of their values. Between raters it is 70.8%. OpenAI also built an automatic grader, whose percent agreement with people is 65.7%. On the output of OpenAI's own stronger models its correlation with people is lower, which means that its verdicts rise and fall with theirs less closely [@patwardhan2025gdpval].

The paper concludes that the automatic grader can be offered for public use but cannot yet fully replace industry experts. The release article also says that it is not yet as reliable as grading by experts, so it was not used to replace them [@openai2025gdpval]. In a footnote, the paper also admits that the grading was as blind as possible, but that a model's deliverables may still be recognized by their style.

By this grading, Claude Opus 4.1 did best on this subset: 47.6% of its deliverables were judged better than or no worse than the deliverable of the human expert [@patwardhan2025gdpval].
:::

GDPval's conclusions rest on the judgment of people, and people do not fully agree with one another. Given to another equally qualified expert, a considerable part of the same deliverables would get a different verdict. The percent agreement of the automatic grader with people is only about 5 percentage points lower than that between people. Yet on the stronger models of one company, its correlation with experts is lower. These numbers show two things. First, the error of a judge model, that is, a model that serves as a grader, has to be measured with people's verdicts ([@sec-model-grading]). People's verdicts are the marks on that ruler. Second, people's verdicts have error too, and usually nobody measures it.

This chapter asks when a person has to grade, and how people's judgment is itself checked. It first describes how expert grading is run, and then how to measure how well two people agree. Three things easily go wrong there. Agreement coefficients can be surprisingly low when one class of samples is rare. Ordinal scores need their own treatment. With few samples, the coefficients can be far off. Some special situations follow: two people reading the same transcripts, and pairwise comparison with the rankings derived from it. Human baselines come next, that is, how a group of people does on the same tasks, and then the judging and reporting of trials on real robots. The chapter ends with the protection of participants, the cost of human grading, and when it can be handed to a judge model.

## How expert grading is run {#sec-human-grading-process}

Human grading is a measurement. Like a judge model, it has settings, has error, and has to be recorded. @fig-c12-process divides one round of expert grading into steps, and for each step says what to write down.

```{figure}
//| figure: c12-process
//| label: fig-c12-process
//| fig-cap: "The process of expert grading. The left column is the side of the people who grade: the annotation guidelines, and the training and qualification test based on them. The right column is the side of the material being graded: stratified sampling and blinding. Each sample is assigned at random to two raters, who grade it independently while blinded (dashed frame); their agreement is checked, and samples on which they disagree go to a third person for adjudication, which gives the final labels. The box of each step says what to record. In GDPval, 3 experts of the same occupation graded each sample blind, ranking in pairs; it describes no adjudication, and the adjudication step in the figure is this book's design."
```

**Annotation guidelines.** A rubric lists what has to be judged item by item, and [@sec-model-grading] explained how to write one. Annotation guidelines for people add three things. The first is the definition of each grade, with positive and negative examples close to the boundary. What separates a research report that gets 3 points from one that gets 4 is best shown with two real reports. The second is how to use the option "cannot tell". The rubric already has this option ([@sec-model-grading]). The guidelines have to state when a person chooses it, so that nobody is forced to guess a score: for example, when material is missing or the task itself can be read in two ways. These samples are counted separately, and they often point to defects in the task or the environment ([@sec-tasks]). The third is a version number. Every time the guidelines are changed, the earlier scores belong to the old version, and the report has to state which version was used.

**Training and qualification test.** The raters first read a few samples together and discuss them against the guidelines. Then each independently grades a set of practice samples with reference labels, that is, verdicts that were settled as correct beforehand. The real grading starts only after a rater reaches a standard set in advance. The GDPval paper writes that the experts who wrote the tasks had to go through training and a test; whether the raters also went through this step, the paper does not say [@patwardhan2025gdpval]. The scores on the practice samples have to be recorded, because all later scores by this person are read against that background. The report should also state whether this step took place and what the standard was.

**Sampling and blinding.** The samples to be graded are stratified: they are first sorted into groups by system under test, task, and outcome, and then drawn from every group. Every system and every kind of outcome then has enough samples to estimate separately how well the raters agree on it and how often they give each verdict. [@sec-model-grading] draws the calibration sample stratified by the judge model's verdict for the same reason.

Blinding means that the raters do not know which system a sample comes from. System names, version numbers, and formatting that reveals the origin are removed, and the order is shuffled. In pairwise comparison, which of the two outputs is on the left and which on the right also has to be random. The comparison table of origins and samples is kept separately and merged only after the grading ends. Blinding is not necessarily complete: the authors of GDPval say that the output of models may be recognized by its style [@patwardhan2025gdpval]. When it cannot be complete, the report should at least state which clues remain.

**Assignment and independent grading.** Each sample is assigned at random to two raters. Among the samples of one rater, the proportions of the systems have to be similar; otherwise a strict rater puts the system they happen to grade more often at a disadvantage. The two grade separately, and see neither each other's scores nor the judge model's verdict. Each score comes with a one-sentence reason and the time taken. The reason is useful in adjudication, and the time can reveal samples that were graded hastily.

**Agreement check and adjudication.** After both raters have finished a batch, first compute their agreement (next section). If it is below a line set in advance, go back, revise the guidelines, and train again, instead of going straight to adjudication. Once the agreement is sufficient, the samples on which the two verdicts differ go to a third person, usually a more senior one, who decides them. This step is called adjudication. The adjudicator reads both reasons, decides the final label, and records the cause of the disagreement: whether the guidelines were unclear, someone missed something in the material, or the sample itself is ambiguous. The first kind calls for a change of the guidelines. The second shows that the raters need more time or a better interface, and the third leads back to the task itself.

The final labels are used to compute success rates and rankings. The raw scores of both raters are kept with them: the agreement of the next section needs them, and they allow a recomputation if the guidelines are changed later.

How expensive this process is can be worked out for the scale of an exercise (the times below are set for illustration). For the exercise of this chapter, [@sec-projects] sets two people grading 30 samples each in about 3 hours each, that is, about 6 minutes per sample. This suits shorter samples such as the conversations of the travel project. The reports of the open-ended research project are much longer. At about 20 minutes for an expert to read one, each of the two needs 10 hours.

Reports on which the two verdicts differ also need adjudication. In the companion simulated data, if "3 points or more" counts as a pass, the two experts give different verdicts on about 29% of the reports (see [@sec-human-grading-scores]). That makes about 9 of 30. The adjudicator also reads about 20 minutes on each, another 3 hours. In total about 23 person-hours buy 30 adjudicated labels and one estimate of agreement with an interval.

The simplest approach needs only one person: grade 30 samples by the written rubric, grade them again a week later without looking at the first results, and compare the two sets of verdicts. This measures whether the same person is consistent over time, that is, intra-rater agreement. It can reveal problems such as vague guidelines or a drift in one's own standard, and costs only two half-days of one person. It cannot measure the systematic difference between this person and others. Someone who is always strict is strict both times, and fully consistent.

## How much agreement {#sec-human-grading-agreement}

When two raters give the verdict "pass" or "fail", the most direct measure is percent agreement: the proportion of samples on which their verdicts are the same. Its problem is that it does not subtract agreement by chance. Imagine that 90% of the samples really pass, and that both raters read nothing and each says "pass" at random with a probability of 90%. Both say "pass" with a probability of 0.9 × 0.9 and both say "fail" with a probability of 0.1 × 0.1. They will therefore still agree on 0.9 × 0.9 + 0.1 × 0.1 = 82% of the samples.

Cohen's kappa subtracts this part [@cohen1960coefficient]. Let $p_o$ be the percent agreement. If both gave their verdicts at random, each still saying "pass" as often as before, they would agree on some of the samples. This part is called chance agreement, written $p_e$. Kappa is defined as

$$
\kappa = \frac{p_o - p_e}{1 - p_e}.
$$ {#eq-c12-kappa}

The numerator is the agreement beyond chance, and the denominator is the most it could be. Complete agreement gives $\kappa = 1$; $\kappa = 0$ is the same as verdicts given at random, and below 0 is worse than that.

Kappa has a property that surprises many people: with the skill of the two raters unchanged, kappa changes substantially when only the proportions of the two classes among the samples change. @fig-c12-kappa shows this with a simple model. A certain proportion of the samples really belong to the class "yes", and this proportion is called the base rate (also prevalence). Each of the two raters is right with a certain accuracy, whichever class a sample belongs to, and their errors are unrelated.

```{figure}
//| figure: c12-kappa
//| label: fig-c12-kappa
//| fig-cap: "High percent agreement, low kappa. Two raters give the verdict 'yes' or 'no'; the sliders set the proportion of samples that are truly 'yes' (the base rate) and the accuracy of each rater. The table shows the expected verdicts of the two (as proportions of all samples), the shaded cells are the part on which they agree, and below the table are the coefficients computed from it. The chart shows how percent agreement, chance agreement, and kappa change with the base rate; the vertical line is the current base rate, and the kappa curve is computed from the expected table. The band is the 95% range of kappa when only 30 samples are graded, from 300 simulations at each base rate (fixed seed); the range in the readout is from another 1,000 simulations at the current base rate. When both raters put all 30 samples in the same class, kappa is undefined; such simulations are left out of the range, and their proportion is given in the readout. The model was set by this book for illustration and is not a measurement."
```

Let the accuracy of both raters be 90%. At a base rate of 50%, percent agreement is 82%, chance agreement 50%, and kappa 0.64. When the base rate falls to 10%, percent agreement is still 82%, but chance agreement rises to 70%, and kappa is only 0.39. At a base rate of 2%, kappa is 0.12. The raters did not change; only the proportions of the two classes among the samples did.

The reason lies in chance agreement. When almost all samples belong to one class, two people will agree "by chance" as long as both choose this class often. This is exactly the part kappa subtracts. What remains to show that the two really read the material is only their verdicts on the rare class. This is the paradox that Feinstein and Cicchetti called high agreement but low kappa [@feinstein1990high].

This property is not a defect of kappa. It says truthfully that on the rare class, the verdicts of the two often do not match. Reporting this directly is clearer. Cicchetti and Feinstein recommend reporting two numbers separately besides kappa [@cicchetti1990high]: positive agreement is how far the two agree on "yes", and negative agreement is how far they agree on "no". At a base rate of 10% and an accuracy of 90%, negative agreement is 89%, and positive agreement only 50%.

Byrt et al. recommend also reporting two indices [@byrt1993bias]. The bias index is the difference between the proportions in which the two say "yes". The prevalence index is the difference between the proportion on which both say "yes" and that on which both say "no". The advanced section derives how these quantities together determine kappa.

With few samples, kappa itself is also very unstable. At a base rate of 10%, 30 samples contain on average only 3 true "yes". With one more or one fewer match on these few, kappa swings widely: in the simulation of the figure, 95% of the results lie between −0.09 and 0.79. At a base rate of 50%, the range for the same 30 samples is 0.32 to 0.87.

There are two ways to estimate agreement on the rare class. One is to draw more samples. The other is to stratify by the result of the judge model or of code, and draw more from the rare class. The kappa obtained in the second way belongs to this sample, in which the rare class is overrepresented on purpose, and not to the population. The report has to state the sampling proportions.

Agreement also has to be distinguished from correctness. Two people who both pass the same failing report agree, but both are wrong. Agreement between raters measures the reliability of the grading step ([@sec-validity-reliability]): whether the result would change with another qualified rater. Whether it is correct has to be checked against a more reliable reference. This is the approach of [@sec-model-grading], so it reports two error rates: how often a failing sample is passed, and how often a passing one is failed. It does not report percent agreement.

## Ordinal scores and sample size {#sec-human-grading-scores}

In the open-ended research project, two experts each give a report 1 to 5 points ([@sec-projects]). Such scores are ordinal: they have an order. For them, "complete agreement" is too demanding, because one giving 3 and the other 4 counts as disagreement just as much as one giving 1 and the other 5. Weighted kappa gives different penalties to different degrees of disagreement [@cohen1968weighted]. The commonly used quadratic weights penalize by the square of the difference, so that a difference of two points costs four times as much as a difference of one.

Krippendorff's alpha is another family of coefficients [@krippendorff2011computing]. It applies to any number of raters, allows missing scores, and lets you choose how disagreement is defined. A nominal scale only asks whether two scores are the same. An ordinal scale asks how many samples lie between them, which gives the ordinal alpha. An interval scale takes the square of the difference, which gives the interval alpha. With two raters and nothing missing, it is the interval alpha that corresponds to quadratic weighted kappa. The two differ in only two respects: for the disagreement expected by chance, the interval alpha pools the scores of both raters, and it adds a small-sample correction. On the companion data, the ordinal alpha is also very close to quadratic weighted kappa.

@fig-c12-experts shows the agreement of the two experts in the companion simulated data. The horizontal lines are 95% intervals. The number of reports is limited, so a computed coefficient has some error, and the interval says roughly in which range the true value lies.

```{figure}
//| figure: c12-experts
//| label: fig-c12-experts
//| fig-cap: "Companion simulated data, agreement of the two experts of the open-ended research project. It uses all reports of the main design that were not lost to infrastructure errors, 219 in all. Solid dots and horizontal lines are the values on all reports and their 95% intervals, from a bootstrap with 2,000 resamples of whole tasks (20 tasks; the reports on one topic are drawn together). Hollow circles are the values of each of 7 groups of about 31 reports, made by dealing the reports out in turn; they are like the results that seven separate exercises of about 30 graded reports might give. The upper four rows use the 1 to 5 points, the middle two rows cut them by '3 points or more is a pass', and the lower three rows by '5 points is excellent'. The last two rows have only 5 circles: in two of the groups neither expert gave a 5, so kappa and the agreement on 'excellent' are undefined there, and in 4 of the other 5 groups the value is 0, so that four circles lie on top of each other. Same as the output of code/stats/agreement.py."
```

On the 1 to 5 points, the two experts agree completely on only 41.6% of the reports. On the same scores, plain kappa is far lower than the other two coefficients:

- kappa is 0.21, with a 95% interval of 0.10 to 0.32;
- quadratic weighted kappa is 0.57 (0.44 to 0.67);
- the ordinal alpha is 0.55 (0.41 to 0.66).

The gap comes from the size of the disagreements. Of the reports on which the two verdicts differ, 80% differ by only one point, and reports with a difference of no more than one point make up 88.1%. Kappa computed on a nominal scale treats all these near matches as complete disagreements, and using it for ordinal scores underestimates the reliability of the grading.

After a cut into two classes, the picture depends on where the cut is. Cut by "3 points or more is a pass", the two classes have similar proportions, percent agreement is 70.8%, and kappa is 0.42. Cut by "5 points is excellent", percent agreement is as high as 95.4%, but kappa is only 0.15, with an interval of −0.02 to 0.39.

Very few reports get 5 points. Expert A gave 5 points to 10 reports and expert B to only 2. Both gave 5 to only 1, and the agreement on "excellent" is 16.7%. This is exactly the situation of the previous section: almost none of the samples is excellent, and the agreement comes mainly from "neither is a 5".

What kappa does not show directly is the bias between the two. Expert B is on average 0.32 points lower than A. By "3 points or more is a pass", A passes 56.2% of the reports, and B only 43.4%. The pass rate is the very metric the evaluation is meant to report: on the same reports, with another expert grading, it differs by 13 percentage points.

How much this bias matters depends on what is reported. If all systems under test are graded by the same group of raters in the same proportions, it largely cancels when two systems are compared. If what has to be reported is an absolute number such as "is the pass rate above 60%", it goes straight into the conclusion. So besides the agreement coefficients, the proportions of each rater's verdicts have to be reported too.

How the interval is computed also matters. The method here is the bootstrap: draw again from the samples at hand, with replacement, many times, recompute the coefficient each time, and see how much it varies. The result depends on what is drawn as one unit. The reports on one topic are similar in difficulty, and on some topics the two experts disagree especially strongly. Of the reports on topic Q20, 45% differ by two points or more, while on the median topic only 10% do. Resampling the reports as if they were independent underestimates the uncertainty. Resampled by whole tasks, the interval of the quadratic weighted kappa is 0.44 to 0.67; resampled report by report, it is 0.48 to 0.65. For the principles of the bootstrap and of resampling in clusters, see [@sec-intervals].

With few samples, the numbers that a single round of grading can give are widely scattered. The hollow circles in the figure are the values of each group when the 219 reports are dealt out in turn into 7 groups of about 31. With the same pair of experts and the same annotation guidelines, kappa runs from 0.07 to 0.40, and quadratic weighted kappa from 0.30 to 0.71. An exercise with 30 samples may give any one of them. So 30 samples can reveal only large problems, for example a kappa close to 0, or a grade on which the two almost never agree. An agreement number that can be compared needs many more samples, and has to come with an interval.

There is no universal number for how high agreement has to be. Hayes and Krippendorff recommend first setting the lowest acceptable value from the research question. The next step is to look at how likely it is, given the uncertainty of the estimate, that the true value lies below it [@hayes2007answering]. In an evaluation, this lowest value depends on the decision that the grading has to support:

- **Comparing two systems, with raters who treat both alike.** When 1 to 5 points are averaged, the raters' random error only widens the interval of the difference, and more tasks have to make up for it. When they are cut into pass and fail, random error also shrinks the difference toward 0, to $2\alpha - 1$ times the true one. Here $\alpha$ is the probability that a rater is right, and the advanced section derives this. As long as $\alpha$ is above one half, the difference is underestimated but does not change sign. The raters' bias largely cancels in the subtraction. A medium agreement is often enough, provided that blind grading and balanced assignment were carried out.
- **Deciding whether an absolute number is over a line, for example whether the pass rate before a release is no lower than some value.** Bias changes the conclusion directly, and the 13 percentage points of the example above are enough to put the same system on either side of the line. This needs labels from independent double grading with adjudication, and a report of each rater's proportions.
- **Human annotation as the reference for calibrating a judge model.** [@sec-model-grading] estimates the two error rates of a judge model with a calibration sample annotated by hand. Samples that the annotator gets wrong are counted as errors of the judge model: if a person gets 10% of the samples wrong, a perfect judge model also appears to misjudge 10%. The calibration sample then has to go through independent double grading and adjudication. The agreement between people also has to be clearly higher than that between the judge model and people; otherwise it is impossible to tell who is wrong.

## Two people reading the same transcripts {#sec-human-grading-review}

[@sec-simulated-users-review] has people read the conversations of simulated users, that is, users played by a model that talk with the agent. The readers flag critical errors of the simulated user itself, for example giving away all the hidden information at once, or straying from the goal of the scenario instructions. This is a special kind of human grading: what is looked for is rare, and most conversations have no problem. The problem discussed above, that one class is rare, is most prominent here.

Imagine two people who each read the same 20 conversations (the numbers below are set for illustration). Both flag 1 of them, only A flags another 1, only B flags 2, and neither flags the other 16. Percent agreement is 17/20 = 85%, which sounds good. But A flags 10% and B 15%, so chance agreement is already 0.10 × 0.15 + 0.90 × 0.85 = 78%, and kappa is only 0.32.

Positive agreement is 2 × 1/(2 × 1 + 1 + 2) = 40%, and negative agreement is 2 × 16/(2 × 16 + 1 + 2) = 91%. These two numbers count verdicts: the two people flagged 5 times in all, and 2 of these fall on the conversation both flagged. Percent agreement says that the two agree well; positive agreement tells what really happened. Counted by conversation it is even plainer: of the 4 conversations flagged by at least one person, the two have the same opinion on only 1.

This result decides how the check should be organized. What is looked for are rare errors, and missing one costs more than one extra look, so the reasonable rule is "review if either flags it". After both have read independently, every conversation that anyone flagged is taken out and looked at together. The two or a third person decide the final verdict, and it is recorded who flagged it at first. By this rule, 4 conversations have to be reviewed in the example above, and not only the 1 that both flagged. A report should give how many each person flagged, how many both flagged, and the positive agreement. This is far more useful than a percent agreement of 85%.

The same organization suits rare problems in the other projects. One is whether a coding agent's change only works around the tests. Another is whether the business log of a long-running business agent contains reasons for decisions that do not match the actual operations. (The exercise that [@sec-projects] gives the long-running business project for this chapter is the human grading of the business log.) Neither tests nor final-state checks can see these problems. Two people have to read independently, with a review if either flags something.

This design cannot see the errors that neither person flags. One way is to mix into the conversations a few that were constructed in advance and are known to contain an error, and to see how many of them each person finds. In such a conversation, the simulated user may for example reveal the hidden preference already in the second turn. With one or two mixed in per 20, a single batch can catch only readers who miss more than half. Suppose a person finds 1 of 2. The false negative rate, that is, the share of errors that are not flagged, then has a 95% exact interval (Clopper-Pearson) of about 1.3% to 98.7%. This says nothing at all. To estimate the rate, accumulate the mixed-in conversations over many rounds. At the same time, watch whether some reader keeps missing a certain kind of error. The mixed-in conversations have to be hard to distinguish from real ones.

## Pairwise comparison and ranking {#sec-human-grading-pairwise}

To give an output an absolute score, a rater has to keep a ruler in mind, and this ruler varies from person to person and drifts over time. Putting two outputs side by side and asking which is better is often easier, and it largely removes the difference between strict and lenient raters. This is pairwise comparison. GDPval has experts compare the deliverables of models and people. Chatbot Arena has users vote on the answers of two anonymous models, and had collected more than 240,000 votes by January 2024 [@chiang2024chatbot]. RoboArena brings this method to real robots [@jangir2025roboarena].

RoboArena's evaluators are spread over seven universities. Each time, they have two policies, the models that decide a robot's movements, carry out the same language instruction on the DROID robot platform. The evaluator does not know which two policies they are, and chooses the task and the scene. Three things are recorded for each comparison: a progress score of 0 to 100 for each policy, which one is preferred, and a passage of text that explains why.

The first version reports 612 comparisons among seven general policies [@jangir2025roboarena]. The authors also ran an exhaustive evaluation of 4,284 trials on these seven policies as a reference ranking. Measured against it, the ranking from pairwise comparisons converged to one of high quality within about 100 comparisons. The appendix reports one more number: in 11% of the comparisons, the evaluator's preference does not match the progress scores they themselves gave the two policies.

The second version of November 2025 adds a simulation in which tasks go from easy to hard while weak policies leave and strong ones join. Under this simulated shift, the correlation coefficient of the ranking from pairwise comparisons with the reference ranking is 0.838, and that of a regular evaluation in a single laboratory is 0.692 [@atreya2025roboarena]. The closer the coefficient is to 1, the better two rankings agree.

To derive a ranking from the results of comparisons, the Bradley-Terry model is commonly used [@bradley1952rank]. It gives each system a strength $\theta$; the more two systems differ in strength, the more often the stronger one wins. As a formula, the probability that system $i$ beats system $j$ is $1/(1 + e^{-(\theta_i - \theta_j)})$ (the logistic function). With a difference in strength of 0 it is fifty-fifty, a difference of 0.41 corresponds to sixty-forty, and the larger the difference, the closer to a certain win.

The strengths are estimated by maximum likelihood, that is, by taking the set of strengths that makes all the observed wins and losses most probable. This uses direct and indirect comparisons together: A beating B and B beating C also gives information about A and C. Chatbot Arena uses this model; it reports an interval for each strength and derives approximate ranks from the intervals [@chiang2024chatbot]. RoboArena adds two things to it: task difficulty, and the interaction of policy and task, meaning that a policy may be especially strong or weak on some kind of task. It estimates them with the expectation-maximization (EM) algorithm, but reports no interval and no uncertainty of the ranks [@jangir2025roboarena].

@fig-c12-ranking is a constructed example of about the same scale as the first version of RoboArena. The strengths of the seven systems are set for illustration, and each comparison picks a pair at random and draws the winner by the model. Drag the slider to add comparisons, and see how the estimates and the intervals change.

```{figure}
//| figure: c12-ranking
//| label: fig-c12-ranking
//| fig-cap: "A ranking from pairwise comparisons, constructed example. The true strengths of the seven systems A to G (hollow circles) are set for illustration. Each comparison picks one of the 21 pairs at random and draws the winner by the Bradley-Terry model; the first n comparisons are the same for every n. Solid dots and horizontal lines are the maximum likelihood estimates and their 95% intervals (computed with the formulas of the advanced section), and each row gives the rank range of the system: how many systems are clearly above it and how many clearly below it by the 95% interval of the difference, without a correction for multiple comparisons. Intervals that pass the end of the axis are drawn as arrows. Below is the number of the 21 pairs of systems whose interval of the difference excludes 0, against the number of comparisons. With too few comparisons, when some system has not won once, the maximum likelihood estimate does not exist: only the true strengths are drawn, and the lower curve is left blank there. Same as the output of code/stats/pairwise.py."
```

With 600 comparisons, there are about 29 per pair on average. For 17 of the 21 pairs of systems, the 95% interval of the difference in strength excludes 0, so these pairs can be told apart. Only the ranks of the last three can be determined: E is fifth, F sixth, and G seventh. The rank ranges of A and B are both 1 to 3, that of C is 1 to 4, and that of D is 3 to 4. The three with the closest true strengths are A, B, and C. They differ by no more than 0.35, and A beats C about 59% of the time; 600 comparisons cannot separate them.

With 1,500 comparisons, the number of separated pairs only rises from 17 to 18, and the rank range of A narrows to 1 to 2. With only 100 comparisons, 10 pairs are separated, and the rank ranges of the top five are all 1 to 5.

With even fewer comparisons, something else happens. At 50 comparisons, G has not won a single one. Moving the strength of G down then always increases the likelihood, that is, the probability of the wins and losses observed, a little more. So the maximum likelihood estimate does not exist, and there can be no ranking. In general, whenever the systems can be divided into two groups such that one has never lost to the other, the estimate does not exist; the advanced section derives this condition. In practice it is common when a very weak or very strong new system has just joined and there are still few comparisons. The right thing then is to add comparisons first, and not to report a strength at which a numerical algorithm happened to stop.

Pairwise comparison has its limits:

- **It gives relative standing, not an absolute level.** If all seven policies complete only half of the tasks, the ranking still puts them in order. "Is the best one good enough" has to be answered separately with absolute grading.
- **Position influences the verdict.** Left and right have to be random; [@sec-model-grading] gives the numbers for the position bias of judge models.
- **Strength may vary by task.** A is strong on kitchen tasks and B on tidying a table, and a single overall strength averages these differences away. This is why RoboArena adds task difficulty and the interaction term [@jangir2025roboarena].
- **The rank ranges are derived from the intervals of 21 differences at the same time.** Each interval has a 5% chance of being wrong, and the chance that all are right at once is much lower. The authors of Chatbot Arena also point out that strict approximate ranks need a correction for multiple comparisons, that is, a stricter standard because many pairs are compared at once. The correction, however, makes the intervals wider [@chiang2024chatbot]. A report has to state how the rank ranges were computed and whether they were corrected.

## Human baselines {#sec-human-grading-baselines}

The "humans" in the sentence "the agent has surpassed humans" are the performance of a specific group of people under specific conditions. It matters who was recruited, how many, how much they were paid, and how much time they had. It also matters which tools they could use and how much they knew of the background of the tasks. Each of these changes the results of this group, and with them the meaning of the sentence.

Three public baselines show how much these conditions differ:

- **GDPval: senior professionals.** The human deliverables were made by the people who wrote the tasks [@openai2025gdpval], who have on average 14 years of experience in their occupation. The paper says only that the experts were paid well, without a number [@patwardhan2025gdpval].
- **HCAST: people skilled in the relevant fields.** HCAST is a set of software tasks from METR whose difficulty is calibrated by how long people take to complete them. METR collected 563 human attempts by 140 people skilled in the relevant fields, more than 1,500 hours in all. The participants were recruited mainly through the professional networks of METR's staff. They usually had to have a degree from one of the world's top 100 universities or more than 3 years of relevant work experience. They were paid 50 to 100 dollars per hour, plus performance bonuses of 25 to 150 dollars per hour [@rein2025hcast]. Only 61% of the attempts succeeded. The human time a task needs is computed as the geometric mean of the times of the successful attempts. A few very long times affect this kind of average less. The authors state two limitations. The participants had almost no outside background knowledge of the tasks or earlier experience with them. And the bonuses encouraged finishing as fast as possible, and so also encouraged giving up on hard tasks [@rein2025hcast].
- **The legal report of Vals AI: independent lawyers of average level.** The lawyers did not know that they were taking part in a benchmark, and the report gives neither their number nor their pay [@vals2025vals]. For the details of the recruitment, see the business scenario of this chapter.

The level of the participants moves the line of "surpassing humans", and moves it a long way. When METR measured how long the tasks are that agents can complete, it made an external check with several of its own internal code repositories. Contracted participants who fixed the same issues took 5 to 18 times as long as the maintainers of the repositories [@kwa2025measuring]. A task that counts as 10 minutes by the maintainer is 50 minutes to 3 hours by the contractor. The agents' performance on these tasks matched the prediction from the contractors' times and was worse than the prediction from the maintainers' times. The authors therefore stress that their time horizon, the metric that expresses an agent's ability by the time people need for a task, is always relative. It is relative to a domain, a set of tasks, and the skill and background knowledge of the participants in the human baseline [@kwa2025measuring].

So a human baseline has to report the following. If one item is missing, readers cannot judge whom the agent "surpassed":

- **Recruitment**: the channel, the required qualifications (degree, years, qualification test), and the distribution of experience of the actual participants, not only the threshold.
- **Number and assignment**: how many people, how many tasks each did, and how many people did each task. With only one person per task, the differences between people and the difficulty of the tasks are mixed together and cannot be separated.
- **Pay and incentives**: by the hour or by the piece, whether there were bonuses for speed or success, and which behavior they might encourage (for example, giving up).
- **Time and tools**: the time limit, whether the internet could be used, whether AI assistants could be used, and whether the environment was the same as the agent's.
- **Background knowledge**: how much the participants knew about the codebase, the customers, and the business of the tasks, and whether they were more like a newly arrived contractor or a maintainer of many years.
- **Uncertainty of the result**: the human success rate has an interval too. Imagine 20 tasks with one participant per task, of which 13 were done: the success rate is 65%. Its 95% Wilson interval, a common way to get an interval for a proportion from the number of successes, is 43% to 82%. An agent with a success rate of 70% cannot claim on this basis to have surpassed this group of people. For how to compare, see [@sec-comparison].

## Robots and physical tasks {#sec-human-grading-robots}

In trials on a real robot, code cannot read the final state as in simulation, and success or failure has to be judged by a person. The trials also cannot be repeated exactly: the scene reset, the positions of objects, and the light are a little different every time. Kress-Gazit et al. summarize the practice of policy evaluation in robot learning, and most of the recommendations below come from them [@kressgazit2024robot].

**The criteria for the verdict have to be so clear that no disagreement arises.** They give an example of their own: of the same trial, two of the three authors saw a failure and one a success. Vague criteria let unintended bias into the results. They recommend setting a rubric for each task that lists the subgoals with the condition for the verdict on each. The evaluator fills it in item by item while the trial runs. The criteria are best written by the person who designed the robot's behavior, but the verdict should come from someone else, and one person or one group should judge all trials.

Partial credit corresponds to subgoals. The robot project of [@sec-projects] gives partial credit by goal condition in simulation. The rubric for the real robot should be aligned with it, so that the two can be compared. For "clear the table" from there, a rubric for the real robot could have four items, each with a condition for the verdict:

1. All the tableware from the table is in the dishwasher.
2. All the leftovers are in the trash can.
3. The cleaning cloth is back in its place.
4. In the whole process no object unrelated to the task was knocked over or moved.

The first three correspond one to one to the three goal conditions in simulation. Two of them met is recorded as 2/3, on the same definition as the partial credit in simulation. The fourth is a side effect. It is recorded separately as "present" or "absent" and is not merged into the partial credit, because the goal conditions in simulation do not check it; [@sec-projects] says that only the video shows it. The conditions are written so precisely that the evaluator does not have to guess: for example, "all in the dishwasher" means that not one piece is left outside before the door closes.

**Blind grading.** When two policies are compared, run their trials alternately and do not let the evaluator know which one is running; this is an A/B test. A person who made demonstrations and knows how to arrange the scene so that success is easiest should not also be an evaluator [@kressgazit2024robot].

**Initial conditions have to be recorded and aligned.** They recommend image overlays or marks in the scene, so that the trials of different policies start from the same initial conditions [@kressgazit2024robot]. A photo of the scene taken before each trial and stored with the trial number allows a check afterward.

**Video is evidence.** Record every trial in full with a camera in a fixed position. Keep the video together with the trial number, the photo of the initial conditions, the score sheet, and the evaluator's number. A physical trial cannot be repeated, but a second person can grade its video again independently. This makes independent double grading possible on a real robot: the evaluator on site is one rater, the person who watches the video is the other, and disagreements go to a third person. [@sec-model-grading] uses a judge model to judge success or failure from key frames, and the human verdicts that calibrate it also come from these videos.

**Conventions for reporting.** Kress-Gazit et al. recommend that every experimental evaluation report the following five items [@kressgazit2024robot]:

- how many trials were actually run under each condition, not only a percentage;
- how overall success and the success of each subgoal are defined;
- the initial conditions, and whether they were taken from within the training distribution or deliberately from outside it;
- the common and the unexpected ways of failing, with pictures and videos;
- interval estimates in addition to point estimates, that is, single numbers.

They also advocate publishing the trial data of an evaluation.

Imagine that the real-robot part of the robot project compares 3 policies, with 5 trials each on 10 tasks, 150 in all (the times below are set for illustration). Each run takes about 5 minutes and each reset about 3 minutes, so the time on the real robot is about 20 hours. A second person watches each video for 2 minutes, which with the adjudication of disagreements comes to about 6 hours.

The report writes "3/5" and not "60%". The 95% exact interval of 3 successes in 5 is 15% to 95%. A number on a single task shows almost nothing, and conclusions can be drawn only from the total across tasks ([@sec-one-system]). There are only 2 failures here, so the exact interval is used by the rule of [@sec-intervals-binomial]. Failures have to be counted by type, for example grasp failure, collision during navigation, wrong placement, and timeout, with the number of one video for each type.

## Protecting participants {#sec-human-grading-protection}

An evaluation involves three kinds of people: raters, participants in human baselines, and the real people who talk with the agent in user studies ([@sec-simulated-users-calibration]). All of them give their time to the evaluation, sometimes they read disturbing content, and their information is recorded. Shmueli et al. discuss crowdsourced annotation for natural language processing, in which the work is handed out to many people through an online platform. They argue for the guidance of the three ethical principles of the Belmont Report: respect for persons, beneficence, and justice [@shmueli2021beyond]. They point out that even with reasonable pay and protected privacy, there are other ethical issues that are often overlooked.

Their analysis concerns the US federal rules for the protection of human subjects. Under these rules, annotators become human subjects as soon as researchers collect identifiable private information, or collect information about these people themselves (how they think, what they do). Research as these rules define it usually does not include research carried out in companies [@shmueli2021beyond]. A team that the rules do not bind still faces the problems they are meant to handle. For an evaluation, at least the following should be done:

- **Informed consent.** Before the start, tell participants what they will do, about how long it takes, what kind of content they will read, and how the data will be used. Tell them also that they can stop at any time without a penalty. The report of Vals AI states that the lawyers did not know they were taking part in a benchmark [@vals2025vals]. In general, a study that does not tell participants its purpose can observe behavior closer to everyday work. But in an institution with ethics review it has to pass the review first, and the true purpose has to be explained to the participants afterward.
- **Pay.** Pay by the actual time taken, measured in a pilot and not estimated. Pay by the piece and bonuses for speed change people's behavior; METR's bonuses encouraged giving up on hard tasks [@rein2025hcast]. Nor should the pay be so high that people take part regardless of the risk.
- **Use of data.** A rater's ID can identify the person. Shmueli et al. give the example that searching for the worker ID of a crowdsourcing platform in a search engine may find this person. They recommend storing only pseudonymous IDs that cannot be mapped back to the original [@shmueli2021beyond]. It should also be stated whether the reasons for scores and the conversation records will be used to train models, and how long they are kept.
- **Harmful content.** Having people read violent, hateful, or otherwise disturbing content again and again may go beyond minimal risk [@shmueli2021beyond]. This holds especially for transcripts of safety evaluation and red teaming: explain it in advance, allow skipping, limit the length of each session, and arrange rotation.
- **Internal raters.** Employees who grade the systems of their own team are under pressure and are hard to blind. It is best to have people grade who do not take part in the development, and to guarantee that the results will not be used to assess the raters themselves.

## When a person has to grade {#sec-human-grading-cost}

@fig-c02-graders of [@sec-first-run] compared how much human time each of the three kinds of grader takes. Human grading needs almost no investment up front, but every time the evaluation is run, the samples have to be read again. The process of this chapter allows a finer calculation. The working time of one round of human grading is about

$$
\text{person-hours} = n \cdot t \cdot (g + r\,a),
$$ {#eq-c12-cost}

where $n$ is the number of samples, $t$ is the time one person takes to grade one sample, and $g$ is the number of raters per sample. The proportion that needs adjudication is $r$, and adjudicating one sample takes $a$ times as long as $t$.

Take the open-ended research project as an example (the times are set for illustration). One evaluation covers four systems with 20 topics each and 3 trials per topic, 240 reports in all. An expert reads one report in about 20 minutes, two people grade independently, 30% need adjudication, and adjudication takes about as long as grading. The working time is $240 \times 20 \times (2 + 0.3) = 11{,}040$ minutes, about 184 hours, to be spent again in every round.

With a judge model instead, the work of people becomes calibration. For the size of the calibration sample, the magnitude from the example with 300 trials in [@sec-model-grading] is borrowed here. For the uncertainty from the calibration sample to be no larger than that of the test set itself, about 95 human annotations are needed. Take 100, with the same double grading and adjudication: about 77 hours. After that, each round needs only a spot check, for example of 20 samples, about 15 hours, plus the tokens of the judge model. The calibration sample of the first round is drawn from the reports of that round, with no further spot check. The human work of the first round is therefore about 40% of what it takes when people grade everything. From the second round on, each round saves about 170 expert hours.

The scale of GDPval makes the point even better. By the paper's design, 220 tasks with 3 samples per task and 3 raters per sample take 1,980 comparisons per model. At more than an hour each, grading one model takes roughly 2,000 expert hours or more [@patwardhan2025gdpval].

Working time is not the only consideration. In the following situations, people's verdicts cannot be left out:

- **There is no reference to check against, and the construct, that is, what the evaluation wants to measure, is itself professional judgment.** Code cannot decide whether a legal opinion holds up or whether the conclusions of a study are supported by the experiments. The judgment of a judge model has to be calibrated by people. At least the calibration sample has to be graded by people.
- **The judge model may be weaker than the system being graded.** GDPval's automatic grader at the start of this chapter is one example. The stronger the system under test, the more likely it is that the judge model does not see its errors or is persuaded by it; [@sec-model-grading] discussed this kind of bias.
- **One-time decisions with high stakes.** In an evaluation before a release that is run only once, the investment in calibrating a judge model saves little, and a wrong verdict is expensive. Grading directly by people is then more economical, and also more convincing to those who did not take part in the evaluation.
- **Side effects in the physical world.** All goal conditions are met, but on the way the robot knocked over a chair. This kind of thing is known only when a person watches the video.
- **Conclusions about people.** "Surpasses human experts" needs a human baseline, and "users are satisfied" needs real people.
- **New ways of failing.** Regular spot checks of a small batch of transcripts are the main way to discover failures that neither the grader nor the judge model anticipated ([@sec-transcripts]).

Conversely, what code can check is left to code ([@sec-code-grading]). Everyday grading can be handed to a judge model under three conditions: people have calibrated it, its two error rates are small enough relative to the difference to be detected, and the evaluation is run repeatedly. People then do only calibration, spot checks, and adjudication.

A percent agreement between the judge model and people that is close to that between people does not show that it can replace them. An average percent agreement can hide its bias on one particular system, as in GDPval. Before replacing people, look at its difference from people separately for each system.

::: {.principle}
**Question**: When does a person have to grade, and how is people's judgment itself checked?

**Principle**: Human grading has error too, and independent double grading is needed to measure it. Two people who do not know which system a sample comes from grade separately by the same written annotation guidelines. Report the agreement with its interval, the proportions of each person's verdicts, and the agreement on the rare class. Fix the final labels after the disagreements are adjudicated. People are irreplaceable for professional judgment without a reference answer, the calibration of judge models, side effects in the physical world, and conclusions about people. Leave the rest to code and to judge models calibrated by people. The people who grade, serve as a baseline, or take part in user studies have to give informed consent and be paid by the actual time taken. Their data have to be stored under pseudonyms.

**Simplest option**: One person grades 30 samples by a written rubric and grades them again a week later without looking at the first results. They compute the percent agreement and kappa of the two rounds, and use the samples with inconsistent verdicts to revise the rubric. This measures whether one person is stable, and cannot measure their systematic difference from others. Once there is a second person, change to independent grading by two people.
:::

::: {.scenario title="Legal AI and a control group of lawyers"}
[@sec-projects] introduced the legal AI report that Vals AI published in February 2025: four legal AI products compared with a group of lawyers on seven tasks [@vals2025vals]. Here it is treated as the design question of a law firm. The firm has to decide for which work to use such products: how should the evaluation be designed?

| Design variable | Value in this scenario |
|---|---|
| Construct | Whether the product's output on a given kind of legal work is correct and complete by the standard of a practicing lawyer; defined separately by task type, not as a general "legal ability" |
| Task distribution | The kinds of work in the firm's everyday engagements, such as data extraction, document questions and answers, summarization, contract redlining, transcript analysis, chronologies, and searches of regulatory filings; Vals AI has 10 to 100 questions per kind; each kind is stratified by difficulty and refreshed regularly to prevent leakage |
| Environment | The products use their own interfaces and default settings; the lawyers use their everyday tools and materials; the time taken is recorded for each |
| Configuration of the system under test | The name and version of the product and the date of the test; on the side of the lawyers, their number, experience, recruitment channel, pay, and time limit, and whether they know they are being compared |
| Grading method | For each question, the firm writes itemized checkpoints; a judge model grades by checkpoint and is calibrated with samples graded by independent double grading by lawyers with adjudication; contested tasks such as summarization are graded by lawyers |
| Metrics | The proportion of checkpoints met on each kind of task; also the proportion of questions with all checkpoints met, because checkpoints are grouped within a question |
| Number of trials | 3 per question for the products, to measure fluctuation; at least 2 people per question for the lawyers, to separate the differences between lawyers from the difficulty of the questions |
| Statistical method | The difference between product and lawyers on each kind of task, with an interval computed paired by checkpoint and clustered by question; 20 "product × task" comparisons run at the same time, so multiple comparisons have to be addressed |
| Audience of the report | The firm's partners and its knowledge management team; reported kind by kind, with a description of the control group and without an overall ranking |

**How to draw the control group.** The lawyers for Vals AI were found by a legal services company, with the requirement that they be independent lawyers of average level who are competent at the tasks in question. They had two weeks, received the tasks in the form of an ordinary client engagement, and did not know that they were taking part in a benchmark. The report gives neither their number nor how many lawyers answered each question [@vals2025vals]. With only one lawyer per question, a low baseline on some question has two possible causes: the question is hard, or this lawyer is weak at this kind of work. The two cannot be told apart.

In the design, therefore, assign each question at random to at least two lawyers. Record for each the years of practice, the field of specialization, and the time taken, and report the baseline as a distribution and not as one number. Which level of lawyer to compare with depends on the decision: to replace the work of junior lawyers, compare with junior lawyers.

**How to handle disagreement between lawyers.** The disagreement has two layers. One is in the reference answers: the report mentions that the participating firms and other firms may have different views of what a correct summary is [@vals2025vals]. The other is in the grading: two lawyers may give different verdicts on whether the same answer meets a certain checkpoint. First have two lawyers grade one sample of answers independently, and compute the agreement by task type. For open-ended tasks with low agreement (such as summarization and contract redlining), revise the checkpoints or change to pairwise comparison. Questions still contested after adjudication are marked "contested" and reported separately, not quietly deleted.

**How to report when a product exceeds the lawyers on some tasks.** The table of the report attaches a ± value to every result and marks results above the lawyer baseline with an asterisk. The appendix says that the errors are computed as the standard error of a Bernoulli variable, a variable with only two outcomes, right and wrong [@vals2025vals]. The standard error measures how much an estimate would vary. By this book's check, the ± is exactly the binomial standard error computed from the number of checkpoints. For contract redlining, 79.7% on 69 checkpoints gives a standard error of 4.8 percentage points, which matches the table.

An asterisk only says that the computed number is higher; it does not say that the gap is reliable. For a rough check of the 95% intervals of the differences, treat the two groups as independent for the moment. On data extraction, CoCounsel is 2.1 percentage points above the lawyers, with an interval of −6.6 to 10.8. Harvey is 4.0 points above, with an interval of −4.9 to 12.9. Both are marked with an asterisk, and both intervals contain 0. Large gaps hold up, such as Harvey's 24.7 percentage points on document questions and answers.

Whether these rough intervals are too wide or too narrow cannot be settled from the public numbers. The two groups answered the same questions and checkpoints, and pairing removes the differences in difficulty between questions, which makes the interval narrower. The checkpoints of one question are correlated, and clustering by question makes it wider again ([@sec-intervals]). The right way is to compute it paired by checkpoint and clustered by question, which needs the per-question data that the report does not give.

One more point: 20 comparisons are made at the same time. Even if no single one has a difference, one is expected to be significant by chance at the 5% level, that is, to look like a difference. In the report, write out for each kind of task the difference and the interval computed in this way. Say "above this group of lawyers on this kind of task" only when the interval excludes 0, and state who this group of lawyers is.
:::

::: {.advanced title="Agreement coefficients and the Bradley-Terry model"}
This section assumes that the reader is familiar with expectation, variance, covariance, maximum likelihood, and Fisher information. All numbers in the main text can be reproduced with `code/stats/agreement.py` and `code/stats/pairwise.py`.

For the agreement coefficients, the section derives the following in full.

- For two classes, the relation of kappa to percent agreement, the bias index, and the prevalence index.
- How kappa changes with the base rate for conditionally independent raters.
- Kappa as a correlation coefficient and the reliability of a single rater, and the upper limit of kappa when the marginals of the two raters differ.
- The relation of kappa to Scott's pi and, for two raters, to Krippendorff's alpha.
- Quadratic weighted kappa expressed in moments.

For the Bradley-Terry model, it derives the following in full.

- The likelihood and the score equations, and the condition for the maximum likelihood estimate to exist.
- The MM algorithm and its monotonicity.
- The covariance from the Fisher information and the interval of a difference.
- The number of direct comparisons needed, and the rank range.

A few topics are given only as an overview with references: alpha with more than two raters and missing data, intervals for agreement coefficients, ties and task interactions, and robust intervals and multiple comparisons.

#### Percent agreement, chance agreement, and kappa {#sec-human-grading-kappa}

Two raters A and B each put $N$ units into one of $C$ classes. Let $o_{ck}$ be the proportion of units that A judges $c$ and B judges $k$; the marginals of A and B are $p_{A c} = \sum_k o_{ck}$ and $p_{B k} = \sum_c o_{ck}$. Percent agreement and the chance agreement computed from each rater's own marginals are

$$
p_o = \sum_c o_{cc},\qquad p_e = \sum_c p_{A c}\, p_{B c},
$$ {#eq-c12-po-pe}

where $p_e$ is the probability of agreement when each of the two gives verdicts independently at random by their own proportions. Cohen's kappa is defined by @eq-c12-kappa [@cohen1960coefficient]. When $p_o = 1$, $\kappa = 1$; when $p_o = p_e$, $\kappa = 0$; when $p_e = 1$, that is, when both put all units in the same class, kappa is undefined. Note that $\kappa$ decreases monotonically in $p_e$:

$$
\frac{\partial \kappa}{\partial p_e} = \frac{p_o - 1}{(1 - p_e)^2} \le 0 .
$$

For the same percent agreement, the higher the chance agreement, the lower kappa. The properties below all start from this.

#### Two-by-two tables: bias, prevalence, and kappa {#sec-human-grading-byrt}

For two classes, let the proportions of the four cells be $a$ (both say "yes"), $b$ (only A says "yes"), $c$ (only B says "yes"), and $d$ (both say "no"), with $a + b + c + d = 1$. Define

$$
\begin{gathered}
\text{PI} = a - d,\qquad \text{BI} = b - c,\\
\text{PABAK} = 2p_o - 1 ,
\end{gathered}
$$

that is, the prevalence index, the bias index, and the kappa adjusted for prevalence and bias (prevalence-adjusted bias-adjusted kappa) [@byrt1993bias]. The sum of the proportions in which the two say "yes" is $p_A + p_B = 2a + b + c = 1 + \text{PI}$, and the difference is $p_A - p_B = b - c = \text{BI}$, so

$$
\begin{gathered}
p_A = \tfrac{1}{2}(1 + \text{PI} + \text{BI}),\\
p_B = \tfrac{1}{2}(1 + \text{PI} - \text{BI}).
\end{gathered}
$$

Substituted into $p_e = p_A p_B + (1 - p_A)(1 - p_B)$, the two terms are $\tfrac14[(1+\text{PI})^2 - \text{BI}^2]$ and $\tfrac14[(1-\text{PI})^2 - \text{BI}^2]$, and their sum is

$$
p_e = \tfrac{1}{2}\left(1 + \text{PI}^2 - \text{BI}^2\right).
$$

With $p_o = \tfrac12(1 + \text{PABAK})$,

$$
\kappa = \frac{\text{PABAK} - \text{PI}^2 + \text{BI}^2}{1 - \text{PI}^2 + \text{BI}^2}.
$$ {#eq-c12-byrt}

This formula puts the two paradoxes of Feinstein and Cicchetti [@feinstein1990high] in plain view. Fix percent agreement, that is, fix PABAK. The more extreme the base rate, the larger $\text{PI}^2$ and the lower kappa; this is the first paradox. The larger the bias between the two, the larger $\text{BI}^2$, and kappa is higher instead; this is the second paradox. When the two disagree on the proportion of "yes", chance agreement becomes smaller, and the same percent agreement buys a higher kappa.

When the companion data are cut by "5 points is excellent", the four cells are 1, 9, 1, and 208 (219 in all), $\text{PABAK} = 0.9087$, $\text{PI} = -0.9452$, and $\text{BI} = 0.0365$. Substituted into @eq-c12-byrt they give $\kappa = 0.154$, the same as the direct computation.

Positive and negative agreement are

$$
p_{\text{pos}} = \frac{2a}{2a + b + c},\qquad p_{\text{neg}} = \frac{2d}{2d + b + c},
$$

Of all "yes" verdicts, $p_{\text{pos}}$ is the proportion that falls on units both raters judge "yes", and it is not affected by how many "no" there are [@cicchetti1990high]. In the example above, $p_{\text{pos}} = 2/12 = 16.7\%$ and $p_{\text{neg}} = 416/426 = 97.7\%$. Report kappa together with PI, BI, $p_{\text{pos}}$, and $p_{\text{neg}}$, or directly with the counts of the four cells. Readers can then judge for themselves whether kappa is low because the two really disagree or because the base rate is too extreme.

#### Conditionally independent raters {#sec-human-grading-ci}

The model of @fig-c12-kappa is this: the true class $T$ of a unit is "yes" with probability $\pi$; given $T$, A is right with probability $\alpha_A$ and B with probability $\alpha_B$, and the verdicts of the two are independent. Let $X_A, X_B \in \{0, 1\}$ record that A and B say "yes", and $m_A(T) = \mathbb{E}[X_A \mid T] = (1 - \alpha_A) + (2\alpha_A - 1)T$, with $m_B$ defined in the same way. Given $T$ the two are independent, so by the law of total covariance

$$
\begin{aligned}
&\operatorname{Cov}(X_A, X_B) = \operatorname{Cov}\big(m_A(T), m_B(T)\big)\\
&\quad= (2\alpha_A - 1)(2\alpha_B - 1)\,\pi(1 - \pi).
\end{aligned}
$$

For a two-by-two table, $a - p_A p_B = \operatorname{Cov}(X_A, X_B)$, and $d - (1-p_A)(1-p_B)$ is equal to it too, so $p_o - p_e = 2\operatorname{Cov}(X_A, X_B)$, while $1 - p_e = p_A(1 - p_B) + (1 - p_A)p_B$. Therefore

$$
\kappa = \frac{2(2\alpha_A - 1)(2\alpha_B - 1)\,\pi(1 - \pi)}{p_A(1 - p_B) + (1 - p_A)p_B},
$$ {#eq-c12-kappa-pi}

where $p_A = \pi\alpha_A + (1 - \pi)(1 - \alpha_A)$, and $p_B$ in the same way.

Percent agreement $p_o = \alpha_A\alpha_B + (1-\alpha_A)(1-\alpha_B)$ does not depend on $\pi$. As $\pi \to 0$, the numerator tends to 0 and the denominator to $(1-\alpha_A)\alpha_B + \alpha_A(1-\alpha_B) > 0$ (as long as the two are not both perfect), so $\kappa \to 0$; the same holds for $\pi \to 1$. When $\pi = 1/2$ and $\alpha_A = \alpha_B = \alpha$, $p_A = p_B = 1/2$ and $\kappa = (2\alpha - 1)^2$, which is 0.64 for $\alpha = 0.9$. Kappa measures how far the verdicts of the two jointly reflect the real differences between units. When the real differences ($\pi(1-\pi)$) are small, raters of the same accuracy can give only a small kappa.

#### Kappa and the reliability of a single rater {#sec-human-grading-reliability}

The relation $\kappa = 2\operatorname{Cov}(X_A, X_B)/[p_A(1-p_B) + (1-p_A)p_B]$ of the previous subsection holds for any two-by-two table and does not depend on conditional independence. When the two say "yes" in the same proportion ($p_A = p_B = p$), the denominator is $2p(1-p) = 2\operatorname{Var}X_A$, so

$$
\kappa = \frac{\operatorname{Cov}(X_A, X_B)}{\operatorname{Var}X_A} = \operatorname{corr}(X_A, X_B),
$$

that is, the correlation coefficient of the 0/1 verdicts of the two. In the model with conditional independence and equal accuracy, the verdicts of the two are parallel forms in the sense of [@sec-validity-ctt]: they have the same true score, and their errors have the same variance and are uncorrelated. The variance is $\operatorname{Var}X_A = (2\alpha-1)^2\pi(1-\pi) + \alpha(1-\alpha)$. Its first term comes from the differences in the true class, and its second is the rater's error. So

$$
\kappa = \frac{(2\alpha - 1)^2\,\pi(1 - \pi)}{(2\alpha - 1)^2\,\pi(1 - \pi) + \alpha(1 - \alpha)},
$$

This is exactly the reliability coefficient of the verdict of a single rater in classical test theory: the proportion of the total variance that is true score variance. Kappa falls with an extreme base rate for the same reason that reliability falls when the subjects under test differ little ([@sec-validity-reliability]).

This correspondence has three uses. First, when the verdicts of several raters are averaged, reliability rises by the Spearman–Brown formula ([@sec-validity-sb]): the reliability of the average of two is $2\rho/(1 + \rho)$. For ordinal scores, quadratic weighted kappa approximates the intraclass correlation of a single rater's scores [@fleiss1973equivalence]. It is 0.57 in the companion data, so the reliability of the mean score of the two experts is about $2 \times 0.57/1.57 = 0.73$.

Second, reliability limits the correlation of a score with any other quantity, and the upper limit is the square root of the reliability ([@sec-validity-attenuation]).

Third, in this model the accuracy of a single rater can be roughly recovered from kappa. When the base rate is about one half, $\kappa \approx (2\alpha - 1)^2$ and $\alpha \approx (1 + \sqrt{\kappa})/2$. When the companion data are cut by "3 points or more is a pass", the base rate is close to one half and $\kappa = 0.425$, which corresponds to $\alpha \approx 0.83$. If such raters measure the difference between the pass rates of two systems, its expectation is only $2\alpha - 1 \approx 0.65$ times the true difference. This is the same factor as the $1 - \text{FPR} - \text{FNR}$ of a judge model in [@sec-model-grading]: when both error rates are $1 - \alpha$, $1 - \text{FPR} - \text{FNR} = 2\alpha - 1$.

This calculation depends on three assumptions. The two have the same accuracy, each has the same error rate on both classes, and the two are independent given the true class. The companion data do not meet the second. If the error rates on the two classes are the same, $p_A = \tfrac12 + (2\alpha_A - 1)(\pi - \tfrac12)$. As long as each of the two is right with a probability above one half, the proportions in which both say "yes" then fall on the same side of $\tfrac12$ as $\pi$. But with "3 points or more is a pass" they are 56.2% and 43.4%, on opposite sides. So whatever the base rate, the second assumption does not hold: one person is stricter, and the error rates on the two classes differ. The third is doubtful too. The two often make errors on the same reports that are hard to judge, which makes the result too optimistic. The calculation therefore gives only an order of magnitude; to know the accuracy itself, a more reliable reference is still needed for comparison.

When the marginals of the two differ, kappa cannot reach 1. A diagonal cell cannot exceed the smaller of the two raters' marginals for that class, $p_o \le \sum_c \min(p_{Ac}, p_{Bc})$, so

$$
\kappa \le \kappa_{\max} = \frac{\sum_c \min(p_{Ac}, p_{Bc}) - p_e}{1 - p_e}.
$$

With "3 points or more is a pass", the marginals of the two are 56.2% and 43.4%, $\sum_c \min = 0.434 + 0.438 = 0.872$, $p_e = 0.492$, and $\kappa_{\max} = 0.75$. Even if the two agree completely in every other respect, as long as one is stricter than the other by this much, kappa cannot exceed 0.75. When kappa is reported together with the marginals of both, readers know how much of a low kappa comes from bias.

#### Scott's pi and Krippendorff's alpha {#sec-human-grading-alpha}

Scott's pi computes chance agreement from the pooled marginals of the two, $\bar p_c = (p_{Ac} + p_{Bc})/2$, as $p_e^{\pi} = \sum_c \bar p_c^{\,2}$. From

$$
\bar p_c^{\,2} - p_{Ac}\,p_{Bc} = \left(\frac{p_{Ac} - p_{Bc}}{2}\right)^2 \ge 0
$$

it follows that $p_e^{\pi} \ge p_e$, and since kappa decreases monotonically in chance agreement, $\kappa \ge \pi_S$, with equality when the marginals of the two are the same. Kappa computes chance agreement from each rater's own marginals, so a systematic disagreement of the two on the class proportions raises it. Hayes and Krippendorff therefore hold that kappa is not suited to measuring the reliability of grading [@hayes2007answering].

Krippendorff's alpha is defined as $\alpha_K = 1 - D_o/D_e$ [@krippendorff2011computing]. Here $D_o$ is the observed disagreement, and $D_e$ is the disagreement expected if the grading had nothing to do with the units. The subscript $K$ distinguishes it from the rater accuracy $\alpha$ above.

It is computed with a coincidence matrix. Within each unit, every pair of verdicts $(c, k)$ from different raters is counted into $m_{ck}$ with weight $1/(r_u - 1)$, where $r_u$ is the number of verdicts on this unit. Let $n_c = \sum_k m_{ck}$ and $n = \sum_c n_c$. The counts of the coincidence matrix are written $m_{ck}$ here to distinguish them from the $o_{ck}$ above, which are proportions of units. For a disagreement function $\delta^2_{ck}$,

$$
\begin{aligned}
D_o &= \frac{1}{n}\sum_{c,k} m_{ck}\,\delta^2_{ck},\\
D_e &= \frac{1}{n(n-1)}\sum_{c,k} n_c\, n_k\,\delta^2_{ck}.
\end{aligned}
$$ {#eq-c12-alpha}

On a nominal scale, $\delta^2_{ck} = [c \ne k]$. With two raters, $N$ units, and nothing missing, $r_u = 2$, $n = 2N$, and $m_{ck} = N(o_{ck} + o_{kc})$. Every unit with disagreement contributes twice to $m$, so $D_o = 1 - p_o$. And $n_c = 2N\bar p_c$, so $D_e = \frac{2N}{2N-1}\big(1 - \sum_c \bar p_c^{\,2}\big)$. Hence

$$
\begin{aligned}
\alpha_K &= 1 - \frac{2N - 1}{2N}\cdot\frac{1 - p_o}{1 - \sum_c \bar p_c^{\,2}}\\
&= \pi_S + \frac{1 - \pi_S}{2N}.
\end{aligned}
$$

Alpha is Scott's pi plus a finite-sample correction. For the companion data cut at 5 points, $\pi_S = 0.1432$ and $N = 219$, which gives $\alpha_K = 0.1451$. The advantage of alpha is that one definition covers several raters, missing verdicts, and different scales.

#### Ordinal scores: weighted kappa and ordinal alpha {#sec-human-grading-weighted}

Weighted kappa replaces percent agreement with a weighted sum of disagreements [@cohen1968weighted]:

$$
\kappa_w = 1 - \frac{\sum_{c,k} w_{ck}\, o_{ck}}{\sum_{c,k} w_{ck}\, p_{Ac}\, p_{Bk}},
$$

with $w_{cc} = 0$. The quadratic weights are $w_{ck} = (x_c - x_k)^2$ ($x_c$ is the score of grade $c$; normalizing by the largest difference does not change the ratio). Let the scores of A and B be the random variables $X, Y$. The numerator is $\mathbb{E}(X - Y)^2$, and the denominator is $\mathbb{E}(X' - Y')^2$ when $X$ and $Y$ are independent with unchanged marginals. Expanding,

$$
\begin{aligned}
&\mathbb{E}(X - Y)^2 = \operatorname{Var}X + \operatorname{Var}Y\\
&\quad - 2\operatorname{Cov}(X,Y) + (\mu_X - \mu_Y)^2,
\end{aligned}
$$

and since the covariance term is 0 under independence,

$$
\kappa_w = \frac{2\operatorname{Cov}(X, Y)}{\operatorname{Var}X + \operatorname{Var}Y + (\mu_X - \mu_Y)^2}.
$$ {#eq-c12-kw}

(Variances and covariance are computed as sample proportions, with denominator $N$.) This is a quantity of the form of a correlation coefficient. The difference in the mean scores of the two, $(\mu_X - \mu_Y)^2$, is in the denominator, so bias lowers it. Fleiss and Cohen proved its equivalence with the intraclass correlation [@fleiss1973equivalence]. In the companion data the mean scores of the two experts are 2.648 and 2.324, the variances 1.132 and 1.004, and the covariance 0.639. This gives 0.570, the same as in the main text.

The ordinal alpha uses @eq-c12-alpha with the disagreement function

$$
\delta^2_{ck} = \left(\sum_{g=c}^{k} n_g - \frac{n_c + n_k}{2}\right)^2,\qquad c \le k,
$$

How far apart two grades are is thus measured by how many verdicts fall between them (with half of the endpoints included), not by the difference of their scores [@krippendorff2011computing]. The "distance" between grades that are rarely used is small, and that between commonly used grades is large. In the example of Hayes and Krippendorff, on the same data the nominal alpha is 0.4765 and the ordinal alpha 0.7598, because most of the disagreeing verdicts differ by only one grade [@hayes2007answering]. In the companion data they are 0.21 and 0.55, for the same reason.

#### Intervals {#sec-human-grading-boot}

An agreement coefficient is a ratio whose denominator changes with the sample. The formulas for its asymptotic variance are tedious and require the units to be independent of each other. In practice the bootstrap is used: resample with replacement with the unit as the sampling unit, recompute the coefficient each time, and take the 2.5% and 97.5% quantiles. Hayes and Krippendorff resample by pairs of verdicts [@hayes2007answering]; with two raters and nothing missing, each unit has exactly one pair, and the two methods are the same. When units are grouped by task, resample by task, which keeps the correlation within a group ([@sec-intervals]).

Two points need attention. First, when the rare class is very small, in some resamples the two put all units in the same class, and the coefficient is undefined. These resamples have to be dropped and their number reported, and dropping them itself biases the interval toward the side on which the coefficient is defined. For the companion data cut at 5 points, 3 of 2,000 resamples by task are undefined. For 30 reports drawn at random (seed 1), 89 of 2,000 resamples report by report are undefined. Second, when the sample is small and the coefficient is close to its bound, the coverage of the percentile interval is too low: it contains the true value less often than 95% of the time. The interval from 30 samples should be read as an order of magnitude.

#### The Bradley-Terry model and maximum likelihood {#sec-human-grading-bt}

There are $K$ systems. Let $n_{ij}$ be the number of comparisons between $i$ and $j$. Let $w_{ij}$ be the number of times $i$ beats $j$ (a tie counts as half a win for each), and $W_i = \sum_j w_{ij}$. The Bradley-Terry model [@bradley1952rank] assumes that the comparisons are independent and that

$$
p_{ij} = \Pr(i \text{ beats } j) = \sigma(\theta_i - \theta_j),
$$ {#eq-c12-bt}

that is, $p_{ij} = e^{\theta_i}/(e^{\theta_i} + e^{\theta_j})$.

Adding a constant to all of $\theta$ changes no probability, so a constraint is needed, and this book uses $\sum_i \theta_i = 0$. The log-likelihood is

$$
\ell(\theta) = \sum_{i \ne j} w_{ij}\log\sigma(\theta_i - \theta_j).
$$

With $\frac{d}{dx}\log\sigma(x) = 1 - \sigma(x)$, the score equations are

$$
\frac{\partial \ell}{\partial \theta_i} = \sum_{j} \big(w_{ij} - n_{ij}\,p_{ij}\big) = 0,
$$ {#eq-c12-score}

that is, $W_i = \sum_j n_{ij}\,p_{ij}$: the maximum likelihood estimate makes the actual number of wins of each system equal to the number the model expects.

#### When the estimate exists {#sec-human-grading-exist}

$\log\sigma$ is concave, so $\ell$ is concave. Suppose there is a nonempty proper subset $S$ such that the systems in $S$ have never lost to a system outside $S$ ($w_{ji} = 0$ for all $i \in S, j \notin S$), and let $\theta_i \leftarrow \theta_i + t$ ($i \in S$). The terms for comparisons between $S$ and the outside are only $w_{ij}\log\sigma(\theta_i - \theta_j + t)$ with $i \in S$, which increase monotonically with $t$ and tend to 0, and the other terms do not change. The likelihood keeps increasing in this direction and has no maximum. If there are no comparisons at all between $S$ and the outside, the likelihood does not change in this direction. Even if each part has a maximum within itself, the relative standing of the two groups then cannot be determined.

Conversely, suppose that for every nonempty proper subset $S$ some system outside $S$ has beaten some system in $S$. Take any direction $v \ne 0$ with $\sum v_i = 0$, and let $S$ be the indices at which $v$ takes its largest value. There must be $j \notin S$ and $i \in S$ with $w_{ji} > 0$, while $v_j < v_i$, so $w_{ji}\log\sigma(\theta_j - \theta_i + t(v_j - v_i)) \to -\infty$. The concave function tends to $-\infty$ in every direction, so a maximum exists. When the comparison graph is connected, $\ell$ is strictly concave on the constrained subspace, and the maximum is unique.

This condition is equivalent to the following: the directed graph formed by "$i$ has beaten $j$ at least once" is strongly connected, so that from any system, all systems can be reached along "has beaten". `pairwise.py` makes this check first. In the example of the main text, G has not won once in the first 50 comparisons. With $S$ = the other six systems, none of them has ever lost to G, and the estimate does not exist. By 60 comparisons G has won once, and the estimate exists.

#### The MM algorithm {#sec-human-grading-mm}

Let $\gamma_i = e^{\theta_i}$, so that $\ell = \sum_{i \ne j} w_{ij}\left[\log\gamma_i - \log(\gamma_i + \gamma_j)\right]$. $-\log x$ is convex and lies above its tangent at $y$: $-\log x \ge 1 - \log y - x/y$. Taking $y = y_{ij} = \gamma_i^{(t)} + \gamma_j^{(t)}$ gives a function that bounds $\ell$ from below,

$$
\begin{aligned}
&Q(\gamma \mid \gamma^{(t)})\\
&\quad= \sum_{i \ne j} w_{ij}\left[\log\gamma_i - \frac{\gamma_i + \gamma_j}{y_{ij}}\right] + \text{constant},
\end{aligned}
$$

which is equal to $\ell$ at $\gamma = \gamma^{(t)}$. $Q$ is separable in the $\gamma_i$, and setting $\partial Q/\partial\gamma_i = 0$ gives

$$
\gamma_i^{(t+1)} = \frac{W_i}{\sum_{j \ne i} n_{ij}/\big(\gamma_i^{(t)} + \gamma_j^{(t)}\big)}.
$$ {#eq-c12-mm}

By $\ell(\gamma^{(t+1)}) \ge Q(\gamma^{(t+1)} \mid \gamma^{(t)}) \ge Q(\gamma^{(t)} \mid \gamma^{(t)}) = \ell(\gamma^{(t)})$, the likelihood does not decrease in any step. Hunter uses this construction to treat various generalizations of the Bradley-Terry model in a unified way. The paper also gives simple conditions that guarantee convergence of the algorithm to the unique maximum likelihood estimate [@hunter2004mm]. After each step, $\gamma$ is divided by its geometric mean, so that $\sum\theta_i = 0$.

#### Fisher information and intervals {#sec-human-grading-fisher}

Differentiating @eq-c12-score once more, with $\frac{d}{dx}\sigma(x) = \sigma(x)(1 - \sigma(x))$, gives the information matrix

$$
\begin{aligned}
I_{ii} &= \textstyle\sum_{j \ne i} n_{ij}\,p_{ij}(1 - p_{ij}),\\
I_{ij} &= -n_{ij}\,p_{ij}(1 - p_{ij}),\quad i \ne j.
\end{aligned}
$$ {#eq-c12-fisher}

It does not contain $w$, so the observed information is the same as the expected information. $I$ is the Laplacian matrix of the graph with edge weights $n_{ij}p_{ij}(1-p_{ij})$. Every row sums to 0, and the all-ones vector is in its null space; this corresponds to a common shift of $\theta$ not being identifiable. When the comparison graph is connected, the null space has only this one dimension. Under the constraint $\sum\theta_i = 0$, the asymptotic covariance of $\hat\theta$ is the Moore-Penrose pseudoinverse of $I$, which can be written as

$$
\Sigma = I^{+} = \left(I + \tfrac{1}{K}\mathbf{1}\mathbf{1}^\top\right)^{-1} - \tfrac{1}{K}\mathbf{1}\mathbf{1}^\top .
$$

The variance of the difference of two systems is $\operatorname{Var}(\hat\theta_i - \hat\theta_j) = \Sigma_{ii} + \Sigma_{jj} - 2\Sigma_{ij}$, and the 95% interval is $\hat\theta_i - \hat\theta_j \pm 1.96\sqrt{\cdot}$. This variance uses direct and indirect comparisons together.

If only the direct comparisons of one pair of systems are considered, $\operatorname{Var}(\hat\theta_i - \hat\theta_j) \approx 1/[n\,p(1-p)]$. To detect a difference $d = \operatorname{logit} p$ at the 5% level with a probability of 80% takes

$$
n \approx \frac{(1.96 + 0.84)^2}{p(1-p)\,d^2}.
$$

For sixty-forty ($p = 0.6$, $d = 0.405$), about 200 direct comparisons are needed. In the example of the main text, A and B differ in strength by 0.2, a win rate of about 55%, and about 790 are needed. With seven systems and 1,500 comparisons, there are on average only about 70 direct comparisons between A and B (in the constructed example there are actually 95). Even with the indirect information they cannot be separated.

The rank range is derived from the intervals of the differences. The best rank of system $i$ is 1 plus the number of systems that are clearly above it by the interval of the difference. The worst is $K$ minus the number of systems that are clearly below it. The rank ranges in this book are not corrected for the $K(K-1)/2$ comparisons made at the same time. For all intervals to hold together with a probability of 95%, wider simultaneous intervals are needed.

Chatbot Arena uses another approximation: the rank of a model is 1 plus the number of models whose lower limit of the interval for the strength is above its upper limit. This requires that the two intervals do not overlap at all, and is more conservative than judging by the difference. The strict version takes these intervals from a confidence set that holds simultaneously (chi-square intervals from the central limit theorem). Because the correction makes the conclusions more conservative, the paper reports both the corrected and the uncorrected intervals [@chiang2024chatbot].

#### Topics given only in overview {#sec-human-grading-survey}

For several raters, Fleiss' kappa generalizes Scott's pi, and alpha handles any number of raters and missing verdicts directly with @eq-c12-alpha [@krippendorff2011computing]. When there is no reference answer but there are several raters, the Dawid-Skene model estimates the error rates of everyone at once; the advanced section of [@sec-model-grading] has an overview. Hayes and Krippendorff give a bootstrap for alpha, and report the probability that the true alpha is below the lowest value the question requires [@hayes2007answering].

Generalizations of the Bradley-Terry model are of three kinds. The Davidson model handles ties. RoboArena uses latent task groups to describe task difficulty and the interaction of policy and task [@jangir2025roboarena]. There are also estimates weighted by covariates, with robust (sandwich) intervals and bootstrap intervals [@chiang2024chatbot]. The MM algorithm also applies to many cases of these generalizations [@hunter2004mm].
:::

## Design exercises {#sec-human-grading-exercises .unnumbered}

::: {.exercise #exr-c12-1 title="Run one round of independent double grading for your project"}
Draw 30 samples from the trials of the most recent evaluation run of the project you chose, organize one small round of human grading, and proceed in the following order:

1. Write one page of annotation guidelines, with a version number. It says which one to three dimensions are judged, how each grade is defined, and how to use "cannot tell", and gives one example close to the boundary for each grade. About 1 hour.
2. Sample: stratify by system under test and by the verdict of the code or the judge model, and record the proportions of the strata. Remove the system names, shuffle the order, and keep the comparison table separately.
3. The two people first read 3 practice samples that are not among the 30 together and discuss them against the guidelines. Then each grades the 30 independently, writes a one-sentence reason for each sample, and records the time taken. Short samples such as conversations and commits take about 3 hours per person. Research reports take about 20 minutes each, about 10 hours per person, and you can start with 15.
4. Write the scores of the two people into a CSV file (with the columns `item`, `grader_1`, and `grader_2`, plus a column `task` when several samples come from one task), and run `python3 code/stats/agreement.py --ratings FILE --lang en`. Note the percent agreement and kappa, and for ordinal scores the weighted kappa and the ordinal alpha. Also note the interval of each, and the proportions of the grades each person gave.
5. A third person adjudicates the samples on which the two disagree and records the cause as "guidelines unclear, material missed, or sample itself ambiguous"; revise the guidelines into a second version accordingly. About 1 to 2 hours.

If you cannot find a domain expert, have two readers grade separately by the same rubric and compare their verdicts. What is measured then is whether the rubric lets non-experts read off the same conclusions, and the report has to state that the raters are not experts. If there is only one person, step 3 becomes grading again a week later without looking at the first results. The two columns of the CSV file are then the scores of the two rounds, and in step 5 you review the inconsistent samples one by one yourself.

Scale and estimate: 30 samples, using transcripts you already have from the exercises of earlier chapters, with no further tokens. If you have none, the estimates of [@sec-projects] give the tokens for 30 trials: about 3 million to 30 million for the coding and travel projects, and about 30 million to 300 million for long-running business and open-ended research. In the robot project, a learned policy uses no tokens, and a language model with a skill library uses about 300,000 to 15 million. The human work on short samples is about 8 to 10 hours (3 hours for each of the two, with guidelines and adjudication on top). On research reports it is about 25 hours (about 10 hours for each of the two, about 3 hours of adjudication, and about 1 more hour per person for the 3 practice samples). For what is graded in each project and by whom, see [@sec-app-exercises-c12-1] of [@sec-app-exercises].
:::

::: {.exercise #exr-c12-2 title="Agreement and the uncertainty of rankings on the companion simulated data"}
Run (numpy is needed, see `code/README.md`):

```
python3 code/stats/agreement.py data/research --lang en
python3 code/stats/agreement.py data/research --cuts 2,3,4,5 --lang en
python3 code/stats/agreement.py data/research --sample 30 --seed 1 --lang en
python3 code/stats/pairwise.py --simulate 600 --lang en
```

1. The second command cuts the 1 to 5 points into two classes at four places. For each cut, read off the proportions in which the two judge a report to be in the class, the percent agreement, kappa, and the prevalence index. Explain why the cut with the lowest kappa is the lowest, and use @eq-c12-byrt to compute kappa back from PABAK, PI, and BI.
2. The third command simulates one exercise with 30 samples. Run it with each of the seeds 1 to 5, note the quadratic weighted kappa and its interval each time, and compare them with the values on all 219 reports. Also see in how many resamples kappa is undefined for the cut at 5 points.
3. With `pairwise.py --simulate`, change the number of comparisons from 50 to 1,500. Find the smallest number at which the estimate begins to exist, and the number at which the interval of the difference between A and C begins to exclude 0. Then use the formula for direct comparisons in the advanced section to estimate how many direct comparisons it takes to separate A and B. Check this against the actual number of comparisons between them at 1,500.

Scale and estimate: with the companion data, no agent is run and no tokens are spent; about 1 hour.
:::

## Further reading {#sec-human-grading-reading .unnumbered}

- @patwardhan2025gdpval: The GDPval paper: the qualifications and training of the experts, the blind pairwise comparison, the percent agreement between raters, and where the automatic grader differs from the experts.
- @hayes2007answering: Why to measure the reliability of grading with Krippendorff's alpha, how to estimate its distribution with the bootstrap, and how to judge it by the lowest value the research question requires.
- @cicchetti1990high: The reasons for high percent agreement with low kappa, and why positive and negative agreement should be reported separately besides kappa.
- @kressgazit2024robot: A complete set of recommendations for evaluating robot policies, from the criteria for the verdict and blind grading to what should be reported for results on real robots.
- @chiang2024chatbot: Deriving a ranking from large-scale pairwise votes with the Bradley-Terry model, with intervals and approximate ranks.
- @shmueli2021beyond: Ethical issues beyond pay in crowdsourced annotation: the definition of human subjects, identifying information, and harmful content.
