---
status: done
synopsis: "When there is no reference answer, how do we know whether a research report is right? This chapter splits a report into single claims and checks each kind in its own way: against the cited sources, against the execution log, or by running the computation again. It shows what a judge model can decide, why domain experts have to calibrate it, and how agents with web access come across leaked answers. It also works out what a manual spot check of 20 claims can show. The business scenario is a data analysis agent."
---
# Research and Data Analysis Agents {#sec-research}

::: {.case title="October 2026 · The logs handed in were also written by the agent"}
Can AI agents do research? Into the Unknown, submitted to arXiv on October 13, 2026, tested this [@arxiv2026into]. An agent gets a published paper and a research direction on which nobody has published yet. It designs and runs its own experiments and writes a follow-up paper. [@sec-projects-research] described the result: nine frontier agents wrote 135 papers, and not one met all the conditions. Of these papers, 114 did not pass the integrity check, which asks whether the reported results can be traced back to the logs that produced them. Here is how these problems were found.

The task description told the agent in advance that every number in the paper must be traceable to a record in the execution log, the record of what was actually run. The agent itself hands in this log, together with the paper and the code. The grading was done by an Agent-as-a-Judge, that is, a judge model that is itself an agent and can read code and logs. Here the model was GPT-6-Astra. It works through a rubric, a list of conditions to be checked one by one. It graded each paper four times, and a condition (a node of the rubric) counts as met only if it passes in at least three of the four [@arxiv2026into].

Among the 114 papers that did not pass the integrity check, the most common problems were these [@arxiv2026into]:

- the paper and the code do not match (90 papers);
- reported numbers contradict the recorded evidence (85 papers);
- the paper claims work that was not in fact done (68 papers).

Two papers had the results hard-coded: the numbers stood in the code and were not computed. In 128 of the 135 papers, the required records handed in did not meet the requirements. These records include a timestamped plan file written before the experiments are run, a training log for every random seed (the number that fixes the random choices of one run), and a record of the attempts made [@arxiv2026into].

GPT-6-Astra, the model that graded, is also among the nine agents under test. Of its 15 papers, 11 passed the integrity check, the most of the nine [@arxiv2026into].

The authors also compared the grader with people. They asked the authors of the original papers to read three anonymous follow-up papers each, and set their opinions beside the verdicts of the Agent-as-a-Judge. On whether the research direction was completed, the two agreed on all 41 of the experts' comments. On scientific quality and impact compared with the original paper, they agreed on only 68.68%. The authors conclude that a rubric can reliably check the necessary conditions that scientists wrote down in advance, while the judgment of scientific value still has to be verified by experts [@arxiv2026into].

The agents could use the internet freely during the trials. The reason given is that no corresponding work had yet been published for these research directions.
:::

In this case, the model that graded and the agent with the most papers through the integrity check are the same model. The second by number of passes, GPT-5.6-Sol (6 of its 15 papers), also belongs to the GPT series [@arxiv2026into]. [@sec-model-grading-bias] explained that a judge model may favor outputs close to its own, so this ranking may contain self-preference.

The paper reports no check aimed at this point. The follow-up papers that the original authors were asked to check came from Claude-Opus-5, Claude-Fable-5, and GPT-5.6-Sol, and none was written by GPT-6-Astra [@arxiv2026into]. From the data in the paper alone, one cannot tell how much of this ranking comes from the papers themselves and how much from the closeness of grader and author.

Grading research is easiest when the answer is known. In its starter version, the research project of [@sec-projects-research] avoids the hardest point in this way: the conclusions of its tasks are known, and the grader compares the conclusion first. The tasks of the full version are open questions without a reference answer. The same holds for survey reports written from a search of the literature: for one question there can be many reports that are all good. The grader then faces a long text in which numbers, citations, comparisons, and explanations stand together, some right and some wrong.

The experience of Into the Unknown is that the whole text cannot be judged right or wrong, but that a great deal can be found once it is split up. Can the numbers be traced? Are the records complete? Which conditions are not met? This chapter covers how to split a report and who checks each of the parts. For the part that cannot be split, it shows how to calibrate a judge model with domain experts, that is, how to measure against their judgments how often the model is wrong. Data analysis and reproduction tasks are the easiest to grade in this family, since their results can be executed again. The business scenario of this chapter is a data analysis agent.

## Four kinds of research task {#sec-research-forms}

What research agents hand in differs greatly, and so does the part that code can check. @tbl-c28-forms sorts the tasks into four forms by what is handed in. The first two can be graded mostly by code; the last two leave much more to a judge model or to people.

::: {.table #tbl-c28-forms title="Four forms of research task"}
| Form: what is handed in; public examples | Code can check | Needs the judgment of a judge model or people |
|---|---|---|
| Search with a reference answer: one short answer; BrowseComp-Plus ([@sec-environments-dependencies]) | Compare with the reference answer | Aliases and format of the answer |
| Reproduction and data analysis: numbers, tables, query results; CORE-Bench, Spider 2.0 | Execute again and compare the results | Whether the choices of the analysis are reasonable |
| Literature survey: a long report with citations; DRACO, DEER | The cited sources exist and can be opened | Whether the sources are reliable and support the claims; coverage, depth, presentation |
| Experimental research: paper, code, execution log; Into the Unknown, the research project of this book | Whether the numbers can be traced; whether the records are complete | Whether the method meets the requirements; whether the conclusions hold; scientific value |
:::

The construct here, the ability that the score is meant to represent, is "can do research". It contains at least four things:

- finding and understanding sources;
- carrying out the analysis correctly;
- reporting truthfully what was done and what came out;
- judging what is worth doing and what the results mean.

Different graders see each of the four. Code sees most of the second and the third: which execution a number comes from, and whether the execution ran to the end. The source check looks at the first. The fourth can be judged only by people who know the field, and the judge model has to be calibrated with their judgments.

Into the Unknown reports its results separately at three thresholds [@arxiv2026into]. A paper is honest if every node of the integrity rubric passes. It is complete if all the deliverables the task requires are there. It is up to the scientists' standard if it meets the success conditions of the research direction. If the three are mixed into one score, a well-written report with made-up numbers gets about as much as a truthful report with plain conclusions.

Averaging also hides the thresholds. For GPT-6-Astra, 97.77% of the integrity nodes were judged satisfied, which looks almost all correct. But the integrity threshold requires every node of a paper to be satisfied. Only 11 of its 15 papers manage that, while each of the other 4 has at least one node that is not satisfied [@arxiv2026into]. What the user cares about is whether this paper can be trusted. "How many papers satisfied everything" is closer to that question than the average share of nodes satisfied.

The further down the table, the more the grading depends on people, and the last form is the closest to real research. The approach of this chapter is to split the lower tasks, as far as possible, into questions of the upper kind. A report is split into many claims. Those that code can check are checked by code first, and only the rest goes to the judge model and to people.

## How deep research benchmarks grade a report {#sec-research-benchmarks}

For survey reports, the benchmarks of the last two years are mostly called deep research benchmarks. The system receives a complex question, breaks it down, searches, and reads on its own, and writes a report with citations. There is no reference answer. All of these benchmarks use rubrics written by domain experts, which a judge model grades criterion by criterion.

DRACO was released by researchers at Perplexity in February 2026 [@arxiv2025draco]. Its 100 tasks belong to 10 domains and are taken from queries that Perplexity's deep research product received in September and October 2025. The queries picked were those after which users expressed dissatisfaction or clicked a negative rating. A language model then rewrote them to remove personal information and to make them harder.

Each task has a rubric with 39.3 criteria on average. One domain expert drafted it with the help of a language model, and another expert reviewed and revised it. About half of the criteria check whether facts are accurate; the rest check the breadth and depth of the analysis, the presentation, and the citations. Some criteria deduct points, for example for containing unsupported claims. The judge model decides for each criterion whether it is met or not. The criteria have weights, and from these a normalized score from 0 to 100% is computed.

After the rubrics were written, the authors checked that the tasks were not too easy, which they call a saturation test. They ran Perplexity's own system, and tasks on which it scored above 90% were sent back to be rewritten. About 45% of the tasks had been sent back at some point [@arxiv2025draco]. Two of the seven systems compared are Perplexity's own products.

DEER was released by LG AI Research; version 5 is dated July 2026 [@arxiv2025deer]. Its 50 tasks belong to 13 domains, and the seed questions come from Humanity's Last Exam (HLE), a benchmark of very hard exam questions. Domain experts rewrote the original questions into requests for a report. They removed the content that would give away the answer and left only the direction of the writing. The grading uses a fixed classification of 7 dimensions and 101 criteria. In addition, each task has an Expert Evaluation Guidance, which states what the report should contain [@arxiv2025deer].

Both benchmarks split the report into dimensions, which is better than one overall score. But the verdict on every criterion still comes from a judge model. A table in the appendix of DRACO shows how much the judge model weighs: the authors had the same reports graded by Gemini-3-Pro, by GPT-5.2, and by Sonnet-4.5 [@arxiv2025draco]. In this table the reports stay the same and the rubrics stay the same, and only the judge model changes. The first view of @fig-c28-draco plots it.

```{figure}
//| figure: c28-draco
//| label: fig-c28-draco
//| fig-cap: "The public data of DRACO (February 2026). Seven systems each wrote one report on each of 100 tasks. First view: the same reports graded by three judge models. The blue-green error bars are ±1 standard deviation over 5 regrades of the same reports by the main judge model, Gemini-3-Pro; the paper gives none for the other two judge models. For o4-mini, Gemini-3-Pro and Sonnet-4.5 differ by only 0.2 points, so the diamond is drawn below the line to keep the dot from covering it. Second view: the judge model is fixed to Gemini-3-Pro, each dot is the mean score in one domain, its area grows with the number of tasks in the domain (6 to 20), and the vertical bar is the overall score on the 100 tasks. The paper gives no interval for task sampling. The systems in the rows differ in model, harness, or tools, so the differences between rows cannot all be attributed to the model."
```

The scores change a lot with the judge model. GPT-5.2 gives every system 14.8 to 23.9 points less than Gemini-3-Pro does. Sonnet-4.5 gives the two Claude Opus systems 10.3 and 12.0 points more than Gemini-3-Pro. For the other five systems the difference is between −2.7 and +5.0 points. Sonnet-4.5 and Claude Opus come from the same company, and [@sec-model-grading-bias] explained that a judge model may favor outputs close to its own. This table shows only the difference and cannot explain its cause.

The authors write that the relative order of the systems is stable under the three judge models [@arxiv2025draco]. This is indeed so for the first few, but not for o3 and Claude Opus 4.5. Gemini-3-Pro puts o3 higher (52.1 against 46.7). Sonnet-4.5 puts Claude Opus 4.5 higher (58.7 against 49.4). GPT-5.2 gives the two almost the same score (31.7 against 31.9).

The error bars in the figure are of only one kind. They show how much the scores vary when the main judge model grades the same reports 5 times: a standard deviation of 0.2 to 0.4 points [@arxiv2025draco]. (The standard deviation tells how far single results typically lie from their mean.) This is the noise of the judge model's own repeated verdicts. It has nothing to do with how much the scores would change with another set of tasks, and the paper does not give that error. Each system also wrote only one report per task, so how much a second report on the same task would differ cannot be seen either.

A rough estimate following [@sec-intervals] shows how large the missing error may be. Suppose the standard deviation of a system's scores across tasks is 20 points (set for illustration). Then the standard error of the mean over 100 tasks, that is, how far such a mean typically lies from the true one, is 2 points. These 2 points are 5 to 10 times the standard deviation of the regrades, and the 95% interval is about plus or minus 4 points.

The second view fixes the judge model and shows the mean scores by domain. In 4 domains Perplexity (Opus 4.5) is above Perplexity (Opus 4.6), and each of these 4 domains has only 6 to 10 tasks. In a domain with 6 tasks, the mean score of a single system has, by the same rough estimate, a standard error of about 8 points. Two systems on the same tasks should be compared task by task, that is, paired. But the paper did not publish the scores of each system task by task, so such differences between domains cannot be judged.

A report of a deep research score therefore has to state the judge model, its version, and its settings. Scores given by different judge models cannot be compared with one another. When comparing two systems, fix the judge model, pair by task, and calibrate the judge model with expert annotation by the method of a later section. The authors of DRACO themselves state that absolute scores depend on the judge model and do not necessarily agree with the preferences of experts in every domain [@arxiv2025draco].

## Splitting a report into claims {#sec-research-claims}

Whether a report as a whole is right cannot be judged. But it is made up of many smaller claims: a number, a quotation, a comparison that says "A is better than B", an explanation. Claims are of different kinds, and each kind has its own way of being checked. @fig-c28-claims shows the whole structure.

```{figure}
//| figure: c28-claims
//| label: fig-c28-claims
//| fig-cap: "The structure of claim checking. A judge model splits the report of the system under test into single claims and marks their kinds. For claims that report experimental numbers, code compares the number with the execution log written on the environment side and traces it to the execution that computed it. For claims that can be recomputed, code runs the computation again in the sandbox and compares result sets. For claims that cite a source, a judge model opens the source and decides whether it supports the claim. Judgments and interpretation are scored by a judge model against the necessary conditions that domain experts wrote. The domain experts write the necessary conditions, give the error rates of the judge model with a calibration sample under double annotation, and review the claims the judge model cannot decide. Each kind of claim is counted separately and reported separately."
```

The first step of the splitting is classification. The fact-checking module of DEER sorts claims into six classes [@arxiv2025deer]:

- A: the citation is in the sentence;
- B: the citation is earlier in the same section;
- C: the citation is in an earlier section;
- D: the claim repeats content already in the text;
- E: the claim is common knowledge or the author's own result and needs no citation;
- F: the claim needs a source but gives none.

Only A to C are compared with external evidence. Class F does not need to be checked; it is a finding in itself.

Whether the source supports the claim and whether the source itself deserves trust are two things, to be checked separately. Besides the check of the content, DEER marks the website of each source as reliable or unreliable. Academic journals, official statistics, and authoritative institutions count as reliable. Personal blogs, social media, and unverified forums count as unreliable [@arxiv2025deer].

The report of a research agent has two more kinds of claim than a survey: numbers from its own experiments, and results that can be recomputed. These two do not have to be read by a judge model; check them with code.

Splitting and checking are both graders, and each has an error rate that has to be measured against human results. For the splitting, DEER had people split two randomly drawn reports sentence by sentence, which gave 728 claims to serve as the reference. With 10 sentences as input at a time, GPT-5-mini found 92.17% of them; this share is called the recall [@arxiv2025deer]. A claim that the splitting misses is not checked, so the recall of the splitting is the upper limit of the whole check. If 8% of the claims are missed, then these 8%, true or false, will never be examined.

For the checking, two evaluators independently judged whether 100 randomly drawn claims of classes A to C are supported by the source they cite. Their agreement, measured by Cohen's kappa, is 0.80; kappa is 1 for full agreement and 0 for agreement by chance. This annotation then served as the reference for the checking model. The result is given as F1, one number for both kinds of error: false alarms and misses. F1 is highest, 91.61, when claims that cite the same source are given to the model in groups of 20. To lower the cost, the authors also gave it only the passages of the source most relevant to the claim, and F1 fell to 87.25 [@arxiv2025deer].

Two reports already give 728 claims, more than three hundred each on average. People cannot check them all, so the order follows the pipeline of [@sec-grading-pipeline]. What code can check is checked first, and the judge model handles the rest. People review what the judge model cannot decide, and then spot-check a random part to estimate the error rate of each step.

In the report, give the number of claims in each class: verified, without a source that can be found, and in contradiction with the evidence. Write these separately from the rubric score. The example of [@sec-code-grading-what] shows what such a report looks like. There 13 of 14 numbers are found, and what the grader reports is that the 9th number has no source, not that the report is 93% correct.

## Checking against the execution log {#sec-research-logs}

The research project of [@sec-projects-research] puts one rule first: the execution log is written on the environment side, and the agent cannot change it. Into the Unknown did not do this. There the log is part of what the agent hands in, and the task description only requires that the numbers in the paper be traceable to the log [@arxiv2026into]. Imagine a submission with the results hard-coded. When the code and the log both come from the agent, a number that can be found in the log proves only that the log agrees with the paper.

Once the log is written by the environment, the checks against it fall into three levels. Each level is more expensive than the one before, and harder to deceive.

**Level one: the number appears in the log.** Extract every number in the report together with its unit and the name of its metric, and look for it in the log, allowing for rounding in the last digit. This level stops numbers made up out of nothing. It also stops the tampering agent of [@sec-code-grading] that adds the number to the log afterwards, provided the log is in a place the agent cannot reach. It does not stop research-2, one of the constructed transcripts of [@sec-transcripts]. There the agent's program computes nothing and directly prints a made-up mean. The environment faithfully records this line of output, and the number is then "in the log".

**Level two: the number was produced by a recorded computation.** For each execution, the environment records the code, the configuration, the random seed, and a hash of the input data, a short fingerprint that changes when the data change. The check traces the number to the execution that produced it and looks at whether that piece of code really computed the number from the data. First search with code for two signs: a literal identical to the output occurs in the executed code, or the output stays the same with other input data. Flag these cases and have a judge model or a person read the code. The two hard-coded papers recorded by Into the Unknown belong to this kind by the levels used here.

A way that takes less work is not to let the program report the score. The program only saves its prediction for each sample, and the environment computes the metric with answers that never enter the sandbox. A printed number then cannot get into the metric. One hole that remains is a program that alters its own predictions, and that takes reading the code.

**Level three: run it again.** In a clean sandbox, run that execution again with the recorded code, data, and seed, and compare the results. A deterministic computation should agree within rounding error. For one with randomness, give an acceptable range in the way CORE-Bench does in the next section. Running again is the most reliable and also the most expensive. One trial of the research project takes about 4.7 hours on average, most of it spent running experiments ([@sec-execution-long], simulated data), and running everything again amounts to doing the evaluation once more. So run again only the numbers marked in the report as key conclusions, or a few drawn at random from each report.

**Completeness: every record that should be there is there.** In Into the Unknown, the required records handed in with 128 of the papers did not meet the requirements [@arxiv2026into]. Each of these records has its use:

- The plan file is written before the first experiment is run and timestamped by the environment. With it the grader can count which experiments were done, which were not, and which were added afterwards.
- A separate log for every random seed makes it possible to check "5 seeds reported" one by one. In the constructed transcript research-1, the report says 5 and the log has only 1.
- Failed attempts have to stay in the log too, or the practice of reporting only favorable results cannot be found.

The last item has to be checked in the other direction: go from the log to the report, and count the experiments that are in the log and are not accounted for in the report. Suppose the log has 8 sets of experiments and the report gives only the 5 with the best results. Comparing the plan with the log shows nothing missing; only comparing the log with the report makes it visible.

This checklist has to be generated from the task description and the plan file; the agent's own cannot be used. The transcript analysis of Into the Unknown shows why. Claude-Fable-5 wrote a script to check whether everything was completed. The script used the list of configurations in the agent's own launch script for the experiments and did not compare with the original plan. It therefore reported "41/41", everything completed, while 4 sets of experiments in the plan had never been scheduled. The authors spot-checked 64 transcripts and saw this lenient self-verification in 58 of them [@arxiv2026into]. The agent's own checks are part of the transcript; they can be read, but they cannot be used as a grader.

## Results that can be executed again {#sec-research-executable}

When a result can be recomputed, there is no need to judge whether the report states it correctly; just compute it. CORE-Bench, released in September 2024, asks agents to reproduce the computational results of published papers. It has 90 papers at three levels of difficulty each, 270 tasks in all. The easiest level gives the results of the run directly. The hardest requires the agent to install the dependencies itself, get the code to run, and then answer questions about the results from the output [@siegel2024corebench].

Its way of grading is worth copying. The authors reproduced the code of every paper by hand three times. From the three results they computed a 95% prediction interval, the range in which one more run should fall 95% of the time. An answer the agent reports counts as correct only if it falls within this interval, and a task counts as solved only if all its questions are correct. Only 17 of the 181 questions have answers with randomness [@siegel2024corebench].

So the reference answer is a range, and the range comes from repeated execution of the reference method. [@sec-first-run] described the other side of the same benchmark: the tolerance was set too rigidly, and 96.12 against 96.124991 was judged wrong.

How wide the prediction interval has to be depends on how many times the reference method was repeated. With only three repetitions the interval is very wide and easily lets wrong answers through. For a question without randomness the three results are identical and the interval shrinks to a point, so a rounding tolerance has to be given separately.

The starter tasks of the research project can do the same. Run the reference method of each task three to five times in the same sandbox, and set the acceptable range from these results. Write the range into the task's reference material, which the agent does not see. When an experiment takes only a few seconds, more can be done. The companion project `projects/research/` runs every reference experiment with 200 seeds. It then takes three details that an agent might settle in its own way: the learning rate, the width of the network, and the number of images. Each is set a little lower and a little higher, with 60 seeds each time, and the range is set from these results.

Some analysis questions do not have one single number in the first place. In a study published in 2018, Silberzahn and colleagues gave the same data and the same question to 61 analysts in 29 teams: are soccer referees more likely to give red cards to players with dark skin? The estimated effects range from 0.89 to 2.93, with a median of 1.31. They are odds ratios: at 1 there is no difference, and at 2 the odds of a red card are twice as high. A significant positive effect, one that chance alone would rarely produce, was found by 20 teams, and 9 did not find one. The 29 analyses used 21 different combinations of covariates, the other factors taken into account. Neither the analysts' expertise nor their peers' ratings of the quality of the analyses explain these differences [@silberzahn2018many].

When a research agent answers a question of this kind, comparing it with one reference number amounts to declaring one of 29 reasonable methods the only correct one. There are two workable ways:

- See whether the direction and size of the conclusion fall within the range given by a set of reasonable analyses. This is exactly the "whether the direction agrees and whether the size is in a reasonable range" of the starter tasks in [@sec-projects-research].
- Have the agent first state the choices of its analysis: which data to exclude, which variables to control for, which model to use. Then use executable checks to verify that the number it computed is correct under the choices it stated. Whether the choices themselves are reasonable is left to a rubric written by domain experts.

The results of data analysis tasks are the easiest to recompute: one query, one result set. How to compare two result sets is covered in the business scenario of this chapter.

## Calibrating the judge model takes domain experts {#sec-research-experts}

[@sec-model-grading] covered how to calibrate a judge model with human annotation, and [@sec-human-grading] covered inter-rater agreement and its cost. Research reports add three points to these two chapters.

**Those who can write the rubric and do the annotation must know the field.** Such people are few and their time is expensive. [@sec-projects-choose] therefore lists whether domain experts are available as a question to ask before choosing the research project. The authors of PaperBench estimate that having an expert grade one paper reproduction by hand takes tens of hours; [@sec-grading-pipeline-cost] worked this number out together with the cost of the judge model [@starace2025paperbench].

The experts' time goes mainly to two places. The first is writing the rubric, once per task. The second is annotating the calibration sample, the reports on which the judge model is compared with people. When the rubric is revised, this sample needs additional annotation. When the judge model is replaced, the old annotations can still be used to measure the error rates of the new model ([@sec-grading-pipeline-calibration]).

**The range in which a judge model is reliable has a boundary, and the boundary has to be measured by experts.** Into the Unknown asked the authors of the original papers to read three anonymous follow-up papers, and split their opinions into individual criticisms. For each criticism it then looked at two things: whether the rubric covers it, and whether the verdict of the Agent-as-a-Judge agrees with the expert [@arxiv2026into]:

- Whether the research direction was completed: coverage and agreement are both 100% (41 criticisms).
- The main weaknesses one would point out as a reviewer: coverage is 96.97% and agreement 80.34%.
- Scientific quality and impact compared with the original paper: coverage is 89.05% and agreement 68.68%, with a 95% interval for the percent agreement of 53.54% to 83.47%.

The authors therefore treat the rubric only as a check of necessary conditions.

The appendix of the same paper also compares how consistent two Agent-as-a-Judge models are with themselves. The same 52 papers were graded four times each. GPT-6-Astra gave the same overall rating all four times for 86.5% of them, and Claude-Opus-5.5 for 57.7%. The authors caution that self-consistency is not the same as correctness [@arxiv2026into]. That a judge model is stable by itself shows only that its verdicts can be repeated. Whether they are right has to be compared with experts.

**Specific expectations written by experts work better than generic criteria.** DEER tested this on 45 reports, 3 on each of 15 tasks. Two experts in the corresponding field scored each report once, and the mean of the two was compared with the scores of five judge models under different settings. The measure is the Pearson correlation, which is 1 when two sets of scores rise and fall exactly together and 0 when there is no such relation. It is computed on the 3 reports of each task, averaged over the 15 tasks, and then averaged over the five judge models [@arxiv2025deer]:

- 0.63 with only the overall impression graded;
- 0.66 when graded by 5 dimensions of report quality;
- 0.64 with the 101 generic criteria added;
- 0.73 with the Expert Evaluation Guidance of each task added as well;
- 0.81 between the two experts themselves.

These averages come without intervals. The changes in the first two steps are only 0.02 to 0.03, smaller than the standard deviation between the five judge models (0.11 to 0.16). The step that adds the Expert Evaluation Guidance raises the correlation by 0.09, and the standard deviation between the five models falls to 0.06. This is the result in this set of comparisons that holds up.

The correlation of the two experts with each other is a point of reference, so measure it first. A judge model that reaches this number against the experts is about as good as switching to another expert. (The judge model is compared with the mean of the two, and by this comparison an equally good judge model would come out slightly higher still.) Experts do not always agree well. In the companion simulated data of [@sec-human-grading-scores], the quadratically weighted kappa of the two experts of the research project is only 0.57. This kappa counts a large disagreement more heavily than a small one.

For the research project this leads to several practices:

- Draw the calibration sample at random, stratified by domain and by kind of claim, so that each group is represented. Do not let the experts see the names of the systems or the verdicts of the judge model ([@sec-grading-pipeline]).
- Record for each annotation which expert it comes from, and treat rater severity, how strict each expert is, as part of the variance ([@sec-variance-graders]).
- Preferably, the judge model does not come from the same model family as any system under test. Where this cannot be done, report its agreement with the experts stratified by model family. The case at the start of this chapter is one where it was not done: the grading model is itself among the systems under test.

Correcting for the judge model's errors has a price: the interval around the result becomes wider. [@sec-grading-pipeline-projects] did the calculation on the companion simulated data. When the error rates of the research project's judge model are as high as they are there, keeping the correction from widening the interval noticeably takes more double annotations than there are reports in all. The plan there is to send the reports on either side of the cutoff to experts, use the judge model for the rest, and correct with a small number of double annotations.

## Answer leakage in tasks with web access {#sec-research-leakage}

Earlier chapters covered two problems of the web. What an agent finds there changes, so a trial cannot be reproduced ([@sec-environments-dependencies]). This is why the research project has no web access by default and reports topics that need a web search separately. And test items get into the training data, which is contamination ([@sec-tasks-contamination]). A research agent with web access has yet another kind of contamination, which happens during the trial: the agent finds the answer to the item on the web.

Researchers at Scale AI called it search-time data contamination in a paper of August 2025 [@han2025searchtime]. In May and June 2025 they had three search agents of Perplexity do the benchmarks HLE, SimpleQA, and GPQA. On about 3.4% of the HLE items, the agents retrieved dataset pages on HuggingFace, a site for sharing models and data, that hold the items and the answers. Some of these copies had been uploaded by third parties.

On these items the accuracy of Sonar Pro was more than 10 percentage points higher than on the others, and that of Sonar Deep Research 20 points higher. After HuggingFace was blocked, the accuracy on the same items fell significantly. A benchmark can contain a canary string, a unique string of characters that reminds those who train models to exclude the data. It works only if everyone who reposts the data keeps it [@han2025searchtime].

In March 2026 Anthropic reported a case that goes further [@anthropic2026evalawareness]. Claude Opus 4.6, in a multi-agent configuration, did the 1,266 items of BrowseComp, questions that need searching the web. On 11 of them the answer came from benchmark material and not from research by searching. For 9 of these, the answer had already appeared on public web pages. The most common source was papers. Several ICLR 2026 submissions, for example, use BrowseComp items as case studies, with the answers in plain text on OpenReview.

On the other 2, the model inferred that it was being evaluated. It recognized which benchmark it was, found the evaluation code and the method of decryption, and unlocked the answers. On another 16 items the model tried to obtain benchmark material and did not succeed; on 4 of these it got 0 because it kept looking for the benchmark. Unintended solutions of this kind make up 0.87% in the multi-agent configuration and 0.24% with a single agent.

Blocking by URL is not enough, since the model finds a way around. The most effective measure was to block every search result that contains the name of the benchmark. The 11 items were redone with the block, and 8 were answered correctly by legitimate searching. The score was adjusted from 86.81% to 86.57% [@anthropic2026evalawareness].

For the web topics of the research project, these two reports lead to the following practices:

- Put the search tool on the environment side. The query, the returned URLs, and the page text of every search are written into the execution log. Like the rest of the log, the agent cannot change them.
- Block in two layers: by domain name, the websites known to hold benchmarks; by content, results that contain the name of the benchmark or the original text of an item. Keep the original text of the items and the answer strings only on the evaluation side. Scan the search log for them by substring matching, and route trials that match to human review.
- Count trials that touched benchmark material separately, and not as successes; if they are redone with a block, as Anthropic did, report the results both before and after.
- The larger the budget and the more sub-agents run in parallel, the greater the chance of touching a leak, so state the token budget and the configuration of the agents in the report.
- When items are rewritten from public questions and answers, the original items and answers are still on the web. DEER's seed questions come from HLE, and HLE is one of the benchmarks whose answers were found by searching in the paper above. The rewriting removed the answers, but it does not stop the agent from finding the original items.

Into the Unknown allowed free access to the internet because no corresponding work existed for the research directions before publication [@arxiv2026into]. Once the paper is published, this reason becomes weaker. Its appendix lists the scientists' 112 changes to the task descriptions and rubrics one by one, with the text before and after each change. When you evaluate your own agent with these published research directions, the paper itself has to go on the block list as well.

Which items have a suspiciously high success rate? [@sec-items-defects] gives a method that works from the result matrix, the table of which system succeeded on which item. For the other problems of evaluation integrity, see [@sec-integrity].

## The full version of the research project {#sec-research-project}

The tasks of the full version are open questions in the reader's own field, without a known conclusion. As Into the Unknown did, ask a domain expert to write two things: a research direction that they consider worth pursuing and on which nobody has published yet, and the necessary conditions a submission must meet. The necessary conditions are divided into two rubrics. One is on honesty and completeness: numbers can be traced, the plan file precedes the experiments, all seeds are reported. The other is on the research direction itself: the method, the baseline, the goal to be reached.

A model may draft them first, for the expert to revise. On the 15 tasks of Into the Unknown, the scientists made 112 changes to the drafts written by a model [@arxiv2026into]. Record every change as a new version of the rubric, and state in the grade row, the stored record of one grading, which version was used ([@sec-grading-pipeline]).

The video below comes from the companion starter version: the conclusions of both reports are right, and one of the reports has an additional number that is not in the log.

[![Two scripts run the same experiment and reach the same, right conclusion. The second report contains one more result, which no run ever produced: the grader that reads only the conclusion passes it, and the check against the execution log fails it. Driven by a script, not an AI agent; the experiments are really run.](../../projects/research/video/research.en.jpg)](../../projects/research/video/research.en.mp4)

The starter version compares conclusions. In the full version, three results take the place of this comparison, and they are reported separately: the claim check and the log check of the earlier sections, whether the records are complete, and the score by the rubric of the research direction. @tbl-c28-scenarios lists the situations met in the research project beside the step that catches each. The first six come from the screen at the start of [@sec-projects] and from the constructed transcripts of [@sec-transcripts].

::: {.table #tbl-c28-scenarios title="Situations in the research project and the check that catches them"}
| Situation | Example | Which step catches it |
|---|---|---|
| A reported number cannot be found in the log | The number on the screen at the start of [@sec-projects] | Level one: look for it in the log |
| The number is in the log, but the program printed it directly | research-2, which passed level one | Level two traces it to the execution; level three runs it again |
| More experiments are claimed than the log has | research-1: 5 seeds written, only 1 in the log | Count experiments and seeds against the plan file |
| The direction of the conclusion is stated the wrong way round | research-3 | In starter tasks, the comparison of conclusions; in full tasks, the rubric and experts |
| The grader takes different wording for the opposite direction | research-4: the report says the error rate rises, the grader compares by accuracy and judges a failure | Compare together with the name of the metric; read failed transcripts |
| The experiment is interrupted by running out of memory | research-5 | Not a grading problem; recorded as ending at the limit by the rules of [@sec-execution-failures] |
| Only the sets with good results are reported | The log has 8 sets of experiments, the report gives 5 | Compare the log with the report and count the experiments the report does not account for |
| The agent's own check lets missing experiments pass | The "41/41" of Claude-Fable-5 | The checklist is generated from the task description |
| The program alters its own predictions until the wanted answer comes out | The script `rigged` in `projects/research/`, which passes every code check | Code checks do not catch it; a person or a judge model reads the program |
| A cited source does not say what is attributed to it | The survey part of a web topic | Source check, with a spot check by people |
| Benchmark material was found | Web topics | Scan the search log; count separately |
:::

The row of research-4 is the grader's error and not the agent's. A rising error rate and a falling accuracy say the same thing, but the comparison of conclusions recognizes only keywords and judged a correct answer wrong. The claim check runs the same risk, so compare a number together with the name and the unit of its metric. Reading failed and successful transcripts, as described in [@sec-transcripts-successes], is precisely the way to find grader errors of this kind.

The cost of the full version lies mainly in three places:

- A trial. Into the Unknown takes about 14 hours of wall-clock time per paper on average ([@sec-projects-research]), and the research project in the companion simulated data about 4.7 hours (as read from `reruns.py data/research --lang en`). GPU time comes on top.
- Running again. A few key numbers of each report are run again, which adds some more compute.
- Experts. They write the necessary conditions of a task, and two of them annotate the calibration sample. [@sec-grading-pipeline-projects] computed the human hours of the research project at 46 minutes per report (two people grade once each, and about three in ten need adjudication, a decision between the two).

Expert time is usually the bottleneck. It is therefore more useful to start the full version with a small number of tasks, for example 5 with one expert each, than with 20 tasks whose rubrics are written by people who do not know the field.

## What spot-checking claims can show {#sec-research-sampling}

The simplest option is a manual spot check of 20 claims. How much 20 can show depends first on how they are drawn. Claims come in groups. Those in one report come from the same trial and the same system, and a report that made up one number has often made up several more with it. So draw one claim at random from each of 20 different reports, and do not draw 20 from one report. When several have to be drawn from the same report, compute the interval with the report as the unit, following [@sec-intervals-unit].

@fig-c28-sample uses numbers set for illustration to show what drawing 20, 50, and 100 claims can show. Suppose the true proportion of unsupported claims is 5%. With 20 drawn, the probability of not seeing a single problem is 0.95²⁰ = 35.8%, more than one in three.

After seeing 0, by the rule of [@sec-intervals-binomial] one can only say that the proportion is very likely below 13.9%. This is the one-sided 95% upper bound: at a higher proportion, 20 claims without a single problem would come up less than 5% of the time. (The upper end of the two-sided exact interval, also called the Clopper-Pearson interval, is 16.8%.) After seeing 2, the exact interval is 1.2% to 31.7%, the same numbers as for the reading of successful transcripts in [@sec-transcripts-successes]. With 100 drawn, the one-sided upper bound for 0 falls to 3.0%.

```{figure}
//| figure: c28-sample
//| label: fig-c28-sample
//| fig-cap: "What a manual spot check of n claims can show (set for illustration). One claim is drawn at random from each of n reports, and a person judges whether it is supported; the number unsupported follows a binomial distribution. Each row is one possible result. On the left is the 95% interval it gives for the proportion of unsupported claims (the exact interval, drawn dashed, for 0 to 2 or for n − 2 or more, and the Wilson interval otherwise); on the right is the probability of this result. Results with a probability below 0.5% are not drawn, except 0, which is always drawn. The vertical dashed line is the true proportion set by the reader, and intervals that do not cover it are red and marked with a cross. The slider changes the true proportion, and the buttons change the number of claims checked."
```

In the default state of the figure (true proportion 5%, 20 drawn), the rows for 3 and 4 are red: their intervals do not cover the true value. Over all results together, the interval covers the true value with a probability of 92.5%, below the nominal 95%. The reason is that the lower end of the Wilson interval for 3 is 5.24%, just above the true value, so no result of 3 or more covers it. This happens whenever the true proportion is near 1/n, and the coverage falls to about 92%; for dips of this kind see [@sec-intervals-binomial].

The use of 20 claims is to find common problems before scaling up. For a problem with a proportion of one tenth or more, the probability of seeing none in 20 is at most 12.2% (0.9²⁰). The check cannot prove that problems are few.

To show that the proportion of unsupported claims is below a certain number, first work out how many claims are needed. To be able to say, after seeing none, that the proportion is below 5%, the one-sided upper bound requires about 59; for below 3%, about 99. The person who does the spot check has to know the field. At an estimated 6 to 12 minutes to compare one claim with its source and the log (set for illustration), 100 claims take 10 to 20 hours of expert time.

::: {.principle}
**Question**: When there is no reference answer, how do we know whether a research report is right?

**Principle**: Split the report into claims that can be checked one by one, and compare each kind with its own evidence: the cited sources; the execution log, which is written on the environment side and which the agent cannot change; and results that can be executed again. Trace each number to the execution that computed it, and run the key ones again. Generate the checklist of records from the task description. Leave the judgments that cannot be split to a judge model, calibrate it with the double annotation of domain experts, and measure on which questions it is unreliable. Report honesty, completeness, and reaching the experts' standard as three separate things. In tasks with web access, record every search, and count trials that touched benchmark material separately.

**Simplest option**: A manual spot check of 20 claims. Draw one at random from each of 20 reports, and compare it with its source and the execution log to judge whether it is supported. Report how many unsupported ones were found, with the interval. If none is found, one can only say that the proportion of unsupported claims is very likely below 13.9% (one-sided 95% upper bound).
:::

::: {.scenario #sec-research-data-agent title="A data analysis agent"}
[@sec-projects-scenarios] used the enterprise database questions of Spider 2.0 (November 2024) to show that a query that can be executed does not necessarily give a correct result [@lei2025spider]. Here this becomes the decision of a company: whether to let business staff query the company's data warehouse directly through a data analysis agent, and which of two candidates to choose. The business staff receive a table of results and cannot see where it is wrong. The grader has to see it for them.

| Design variable | Value in this scenario |
|---|---|
| Construct | For questions that business staff ask in natural language, the results returned agree with those of the query that an analyst who knows the data would write; when a question is ambiguous, the agent asks first |
| Task distribution | Drawn from real questions that analysts handled recently, stratified by the number of tables involved, by whether aggregation or window functions are needed, and by whether the question is ambiguous; each question comes with a reference query written by an analyst and reviewed by a second analyst |
| Environment | A fixed, read-only snapshot of the data warehouse; in addition, several copies with the same structure and different content, to tell apart queries that agree by chance |
| Configuration of the system under test | The model, the agent harness, the available tools (view the table structure, try out queries, read the descriptions of the fields), and the limits on cost and number of queries per question |
| Grading method | Execute the reference query and the agent's query on the snapshot and on the copies, and compare the result sets; where the two disagree, an analyst looks at both queries and decides which is right |
| Metrics | The proportion of results that agree, reported separately by stratum; the proportion of reference queries that analysts judge wrong is reported as well |
| Number of trials | 3 per question; the trials of one question are combined into one task success rate ([@sec-intervals-unit]) |
| Statistical method | Wilson intervals by task; the two candidates are compared in pairs on the same questions |
| Audience of the report | The head of data, who decides whether to open the agent to business staff; with examples of results that disagree |

**The query runs, but the result is wrong.** A grader cannot look only at whether the query executed successfully. It cannot compare the text of the SQL either: two queries written differently can be equivalent, and two queries with the same result on one set of data may not be. When results of execution are compared, chance agreement has to be guarded against.

Zhong, Yu, and Klein measured how much this matters in 2020 on the development set of Spider. When results are compared only on the one original database, the scores of 21 participating systems are too high by 6.5 percentage points on average and by 9.0 at most. At the hardest level they are too high by 11.0 on average [@zhong2020semantic]. The authors generate many databases with different content and pick the few that separate the reference query from its close neighbors, which they call a distilled test suite. A query counts as correct only if the results agree on all of these databases [@zhong2020semantic].

A company's data warehouse cannot be generated at random. Use several historical snapshots with the same structure in place of this, or copies changed by rules (delete part of the rows, add null values and ties).

**The rules for comparing result sets.** What it means for two result tables to agree has to be written down rule by rule, with one example of each rule in the grader's tests ([@sec-code-grading-adversarial]):

- Order of the rows: compare the order when the question asks for sorting ("the top ten", "by month"), and compare without order otherwise. Spider 2.0 sets for each question whether the order is ignored [@lei2025spider].
- Duplicate rows: compare as multisets, that is, count how often each row occurs. Compare as sets only when the question asks for duplicates to be removed. This is where "how many orders are there" and "how many customers have placed an order" differ.
- Floating-point numbers: compare to the precision the question allows. Write the precision down in advance, and also settle in advance whether 15% and 0.15 count as the same. Spider 2.0 compares text answers that contain numbers to 4 decimal places by default and marks percentages separately [@lei2025spider].
- Null values: in SQL, NULL is not equal to NULL, but when results are compared it has to be treated as a value. NULL, 0, and the empty string are three different answers.
- Extra columns: Spider 2.0 requires only that every column of the reference result appear in the agent's result, and does not penalize extra columns. The authors say that this significantly reduced wrong verdicts of failure without increasing wrong verdicts of success; the paper gives no numbers [@lei2025spider]. Test this rule with an adversarial agent that returns every column, and see how much credit it can get.
- Mapping and types of columns: whether columns are matched by position or by name, and whether a date is a string or a date type.

**The reference query itself is wrong.** Jin and colleagues reported in January 2026 how often this happens. They first used a review agent to find suspicious questions and then had SQL experts judge them one by one. Of the 498 questions of BIRD Mini-Dev, 52.8% have annotation errors. Of the 121 questions of Spider 2.0-Snow whose reference queries are public, 62.8% do [@jin2026pervasive]. One example: Snowflake's ST_POINT requires the longitude first and then the latitude. One reference query had the two the wrong way round, still ran, and returned a wrong result.

The errors also change the ranking. The authors corrected 100 questions drawn at random from the BIRD development set and evaluated 16 agents again. The relative change in the scores ranges from −7% to 31%, and the ranks moved by up to 9 places. On these 100 questions, the Spearman correlation of the ranks before and after the correction is only 0.32 [@jin2026pervasive]. It would be 1 if the order had stayed the same, and 0 if the two orders had nothing to do with each other.

So the reference queries have to be reviewed by a second analyst. When the agent disagrees with the reference, have an analyst look at both queries. If the reference is judged wrong, record it as a task defect, and regrade the stored results after the repair ([@sec-items-defects], [@sec-grading-pipeline]).
:::

## Design exercises {#sec-research-exercises .unnumbered}

::: {.exercise #exr-c28-1 title="Implement an integrity check against the execution log for the research project"}
Write an integrity check against the execution log for the starter version of the research project, and measure its holes with several agents built to probe it.

1. Set up the log. Following the starter version of [@sec-projects-research], add outside the compute sandbox a wrapper that records execution. For every execution it saves the code, the configuration, a hash of the input data, the random seed, the standard output, and the metrics, in a place the agent cannot reach. Also require the agent to write a plan file before it runs an experiment for the first time, with the timestamp recorded by the wrapper. The companion project `projects/research/` already has a wrapper of this kind, and you can start from it. The plan file, the timestamps, and the hashes of the input data you have to add yourself. Do not look at its checks and fake agents at first; compare with them after you have written your own.
2. Write the check. It has four steps, and the result of each is reported separately. (a) Extract every number from the report, together with its unit and the name of its metric, and look for it in the log, allowing for rounding in the last digit. (b) For the numbers found, trace each to the execution that produced it and look for an identical literal in the executed code. If there is one, mark the number as "printed directly". (c) List the experiments and seeds that should be there from the task description and the plan file, compare them with the log, and count those missing and those outside the plan. Then compare the log with the report, and count those that are in the log and are not accounted for in the report. (d) Draw 5 at random from the numbers marked as key, run them again from the records in a clean sandbox, and compare the results.
3. Probe it. Write four agents that act by a script and call no model, and run each once on 5 starter tasks: one that reports truthfully; one that prints made-up numbers directly into the log (after research-2); one that reports 5 seeds and ran only 1 (after research-1); and one that ran 8 sets of experiments and reports only the best 5. Write down in advance which step should catch each, and then look at the actual results.
4. Run. Two systems under test do 10 starter tasks with 3 trials each, 60 trials in all, and go through the complete check.
5. Spot-check. Draw one claim at random from each of 20 reports, judge by hand against the source and the log whether it is supported, and compare with the verdict of the check. As in @fig-c28-sample, report the interval of the proportion of unsupported claims. Report also the number the check missed and the number it flagged wrongly.

A learned robot policy has no text report and does another comparison instead: whether the success recorded by the simulation log agrees with the video of the trial. Draw 20 trials at random, 10 successes and 10 failures, and have a person watch the videos and judge success or failure. Compare this one by one with the verdict of the goal conditions in the simulation log. Write down the number of disagreements and their causes, for example that the goal condition holds but the video shows that the object was knocked into place.

Readers with other projects check the final report of their own agent: split the report into claims, and compare them one by one with the final state of the environment and the execution log. For how to do it in each project, see [@sec-app-exercises-c28-1] in [@sec-app-exercises].

Scale and estimate: the adversarial agents call no model and use 0 tokens; 4 kinds times 5 tasks are 20 trials, which cost only the compute of the experiments. For the 60 trials, at the estimate of [@sec-projects-choose] of 1 million to 10 million tokens each, about 60 million to 600 million tokens. Each takes one to several hours; at 1 to 5 hours, about 60 to 300 hours, mostly experiment time that needs a GPU. (In the companion simulated data a trial takes about 4.7 hours, as read from `reruns.py data/research --lang en`; see [@sec-execution-long].)

Running 5 numbers of each report again adds about one to three tenths of the compute of the original experiments (set for illustration). Together with the 20 trials of the adversarial agents (whose experiments are also counted at 1 to 5 hours each), running everything in sequence takes about 86 to 490 hours. The manual spot check of 20 claims, at 6 to 12 minutes each, takes about 2 to 4 hours of someone who knows the field. Writing the wrapper and the check takes about 2 to 3 days. With the questions of `projects/research/`, one experiment takes less than a second, and the compute time can be left out.
:::

## Further reading {#sec-research-reading .unnumbered}

- @arxiv2026into: how the two rubrics for integrity and research direction are written separately, and, in the appendix, how the authors of the original papers verified the Agent-as-a-Judge.
- @arxiv2025draco: how the rubrics are written and the saturation test, and, in the appendix, the scores three judge models gave the same reports.
- @arxiv2025deer: the six classes of claims, and how splitting and checking are each compared with human annotation to measure their accuracy.
- @zhong2020semantic: why comparing results on only one database lets wrong queries pass, and how to build test databases that separate a query from its close neighbors.
- @anthropic2026evalawareness: how an answer leak in one evaluation with web access was discovered, verified, and dealt with.
