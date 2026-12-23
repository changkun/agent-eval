---
status: done
synopsis: "Tasks such as open research questions and content creation have no reference answer, and the person or model that grades becomes part of the measurement. This chapter looks at what serves as the reference today; why hiring experts, comparing a judge model with people for agreement, and correcting with human annotation are all not enough; what each of five methods now being tried adds; and how to judge progress. It also gives the business scenario of content creation."
---

# Tasks Without a Reference Answer {#sec-no-ground-truth}

Facts in this chapter were checked on December 16, 2026.

A programming problem can be tested once it is handed in, and a ticket booking can be looked up as an order in the database. Take another kind of task. An agent is asked to write a follow-up paper along a line of thought that a scientist has not yet published. Or it writes a short story of eight sentences from an idea given by a model. At the moment of handing in, nobody knows whether the conclusions of the paper are right, and no accepted standard says whether the story is well written. The two people who know the field best may give different scores after reading it.

[@sec-patterns] puts such tasks in a class of their own, tasks without a reference answer, and lists the grading methods that can still be used for them. What they have in common is this: at the moment of handing in, there is no answer to compare with, and nobody can write down a check that has to pass. Grading can rest only on the judgment of people or of a judge model, so the rater becomes part of the measurement.

Earlier chapters covered separately the tools that are useful here. [@sec-model-grading] explained how to estimate and correct the error rates of a judge model, [@sec-human-grading] how experts grade and how to measure agreement between raters, and [@sec-research] how to split a research report into claims and compare it with the execution log. This chapter puts them into a situation that is becoming more and more common: the system under test has caught up with the rater, or has even surpassed the rater. Which methods still stand then, and which conclusions can still be checked? The leaderboards and reports cited in the text are the versions that could be read on the date of checking.

## Where things stand {#sec-no-ground-truth-now}

For evaluating such tasks today, the reference comes roughly from three sources. Two questions have to be asked of each: what to do when the experts disagree with one another, and what to do when the result can be seen only after a long time.

**Experts judge directly.** GDPval asks experts of the same occupation to compare two deliverables, one from a model and one from a practitioner. It reports the proportion of the model's deliverables judged better than, or no worse than, the practitioner's (the opening case of [@sec-human-grading]). The comparison is designed to be blind, so the experts are not told which is which; the paper admits in a footnote that a model's style may still give it away. The paper describes one benefit of this metric as having no upper limit. The baseline is now the deliverable of human experts and can later be replaced by stronger and stronger models, so the evaluation can keep going [@patwardhan2025gdpval].

This design replaces "how good is it" with "whom is it better than". It avoids an absolute standard, but the people who grade still have to see which deliverable is better. For the disagreement between experts, GDPval reports the percent agreement among people ([@sec-human-grading]). Whether a deliverable is of use in real work after it has been handed over is something it does not measure.

**Experts set conditions, and an agent judge judges by them.** Into the Unknown is the research benchmark introduced in [@sec-projects-research]. It asks scientists at national laboratories to state the conditions a follow-up paper must meet. From these an AI agent drafts the task description and two rubrics, one for research direction and one for integrity. The scientists then review and revise them, making 112 changes in all. Grading is done criterion by criterion by an agent judge, a judge model that is itself an agent and can read code and logs (Agent-as-a-Judge) [@arxiv2026into].

This replaces "is this paper good" with "does it meet these necessary conditions". Conditions can be checked, but meeting all of them is not the same as having done good research, and whatever lies outside the conditions does not enter the measurement.

The disagreement of experts appears here in another form. The authors of the original paper read three anonymous follow-up papers and wrote down their criticisms, and the agent judge's verdicts were checked against these. On whether the research direction was completed, the two sides agreed in every case; on scientific quality and impact, they agreed only about 70% of the time ([@sec-research-experts]). Whether a research direction was worth pursuing at all can be seen only when follow-up work has been published, cited, and replicated, and this benchmark did not wait that long.

**A judge model gives the scores, and human annotation calibrates it.** Most of the output is left to a judge model. People then annotate a small part of it as a calibration sample, and the success rate given by the judge model is corrected with the formula of [@sec-model-grading-correction]. Grading becomes cheap, and the price is that the human verdicts in the calibration sample are taken as the true value.

A calibration sample is usually annotated by two people independently, with disagreements passed to a third for adjudication ([@sec-human-grading]). The disagreement is removed in the adjudication, and the final labels no longer show how much dispute there was. For tasks whose results can be seen only after a long time, the calibration sample, too, can only be annotated by the judgment of the moment.

The three share one premise: there is always someone who can tell good from bad, or can write down the conditions that tell them apart. While the system under test is weaker than the raters, this premise roughly holds. Once it has caught up with them, the premise can no longer be relied on.

There is also a class of tasks whose results can be seen only after a long time. A piece of investment advice, a policy analysis, or a research direction is known to be right or wrong only months or even years later. For these tasks, all three sources can only let the judgment of the moment stand in for the later result.

## Why existing methods are not enough {#sec-no-ground-truth-why}

**Experts are expensive, and harder and harder to find.** [@sec-human-grading-cost] worked out how many person-hours it takes to have two experts each grade the research project once. [@sec-measurement-gap] explained that finding people who do better than the models to serve as baselines is already both hard and expensive. The more expertise grading requires, the fewer people can be hired, and the more easily the same group of experts is asked again and again. Their preferences then quietly become part of the benchmark.

**"Agrees as well as people do" depends on whom you compare with.** The usual way to validate a judge model compares two numbers. One is how well its scores agree with the pooled label of several raters. The other is how well these raters agree with one another. When the first is not lower than the second, the judge model is said to have reached human level. He et al. point out that the two numbers are not comparable. A pooled label is the median of several people and is steadier than any one of them, so a judge model that is compared with it gains an advantage [@arxiv2026agreement].

They use two comparable baselines instead. One holds out each rater in turn and compares that rater with the pooled label of the others; it is called the matched baseline. The other treats the judge model as one more rater and compares it with each person one by one. [@sec-model-grading-agreement] cited some of these numbers, and @fig-c41-baseline draws all nine comparisons on three software engineering benchmarks.

```{figure}
//| figure: c41-baseline
//| label: fig-c41-baseline
//| fig-cap: "He et al. compare the agreement of judge models with people on three software engineering benchmarks (ordinal Krippendorff's alpha); redrawn from the numbers in the paper's Table VI and Tables III to V. Each row is one criterion of one benchmark, with the number of items at the end of the row. The value is the agreement among people minus the agreement of the judge model with people, and a positive value means that people lead. The ring is the conventional comparison (the judge model against the pooled label), the vertical tick is the matched baseline, and the solid dot with the horizontal line is the gap of the pairwise comparison, person by person, with its 95% bootstrap interval; the paper gives intervals only for the pairwise comparison. Code summaries were judged by GPT-4-turbo, commit messages by GPT-4, and code readability by Mistral Large."
```

By the conventional comparison, the judge model looks no worse than people on two criteria: the "why" of commit messages, and code readability. By the other two baselines, people lead on all nine. Some of the leads are large and some small:

- On "why", people lead by only 0.03 (matched baseline) and 0.04 (pairwise comparison).
- On code readability, the paper says that the matched gap is not significant. It is also the only criterion whose pairwise interval contains 0, and there are only 124 code snippets there.

A more hidden problem appears when the items are stratified by how much people disagree on them. Take the code summaries on which people disagree most (the Low stratum) and the criterion of adequacy. The matched gap of GPT-4-turbo is −0.43 for both Java and Python, which makes the judge model look much more reliable than people.

The authors exposed this with a control. They put one human rater in the place of the judge model and let the disagreement of the other two decide which items count as disputed. This person leads in the same way, with a gap of −0.48 (Java) and −0.39 (Python). On the same summaries, against the same two people, the gap of GPT-4-turbo is only −0.26 and −0.30 [@arxiv2026agreement]. So picking items by disagreement produces such a lead by itself, and the lead does not show that the judge model has surpassed people.

**A judge model is most biased when it judges a system stronger than itself.** [@sec-model-grading-bias] already covered METR's result of November 2026, in which models write problems and judge models score them. When the model that wrote the problem is stronger than the judge model, the scores are too high. The stronger the judge model is relative to that model, the smaller the excess (@fig-c11-metr).

The left half of the same chart looks from another angle, at how well the judge models agree with one human rater. The measure is the concordance correlation coefficient (CCC). It becomes smaller when the two sets of scores do not rise and fall together, and also when one is too high or too low overall. The problems are in two groups, according to whether the model that wrote them was released before June 9, 2026. The left half has 15 judge models. The right half, which Chapter 11 used, has 17, adding Claude Haiku 5.5 and GPT-6 Luna.

The result is that all 15 judge models agree less with the human rater on problems written by the newer models. Claude Opus 5.5, which has the highest agreement, falls from 0.83 (95% interval 0.38 to 0.93) to 0.51 (0.25 to 0.64) [@metr2026ai].

This comparison can be taken only as a signal. METR set only one problem-writing task and had only one human rater, and what was judged are the problems that the models wrote for this task. The two groups of problems also differ in level to begin with. By this book's count of the data in the chart, the human scores of the 27 problems written by older models lie between 0 and 0.37. Those of the 18 written by newer models lie between 0.20 and 0.58.

**Calibration needs a more accurate reference.** The correction of Chapter 11 takes the human verdicts in the calibration sample as the true value. Put any reference rater in the place of "human" and the equation still holds. Let $m$ be the proportion that the judge model judges successful and $m_E$ the proportion that the reference judges successful. Relative to the reference, the judge model has two error rates:

- $a$ is how often it judges failure when the reference judges success, which corresponds to the false negative rate of Chapter 11;
- $b$ is how often it judges success when the reference judges failure, which corresponds to the false positive rate.

Then $m = (1-a)\,m_E + b\,(1-m_E)$ always holds: of the successes the judge model gives, one part are successes for the reference too, and the other part are failures for the reference. Calibrating against the reference on the same system and then correcting therefore gives exactly the reference's success rate $m_E$, and the errors of the reference itself remain in the result unchanged. To know how wrong the reference is, one needs a still more accurate reference, and this chain of questions has no end.

The other problem is which system the calibration sample comes from. Error rates change with the system under test ([@sec-model-grading-systems]). Rates estimated on a system that the judge model is able to judge no longer hold when carried over to a system stronger than the judge model. @fig-c41-weak draws both points with one model set for illustration.

```{figure}
//| figure: c41-weak
//| label: fig-c41-weak
//| fig-cap: "A model set for illustration. The system under test and the raters are on one ability scale; once the ability of the system passes the level of a rater, the proportion of failures that this rater judges as successes rises steeply. The level of the judge model is fixed at 0, and the level of the expert can be changed. All curves are expected values, without sampling error. The thick line uses a calibration sample from the system at the ring (with the expert's verdicts as the reference) to estimate the judge model's two error rates and then corrects with the formula of Chapter 11; when the judge model is recalibrated on the system at the triangle, the corrected value falls exactly on the expert's curve."
```

With the default settings, the calibration sample comes from a system of ability −1.5. There the judge model's false positive rate against the expert is only 6.7%. Used on a system of ability 1.5, its false positive rate against the true outcomes has already risen to 88%. The corrected success rate is clipped at 100%, about 29 percentage points above the true 71.1%.

Recalibrating on this system removes this bias, but what comes out is the 83.0% given by the expert. The expert's level is only 1.5, and the expert, too, overestimates by 11.9 points.

Drag the calibration system close to the triangle and something else appears. There the judge model's two error rates sum to nearly 100%. This means that its chance of judging success is about the same whether the reference judges success or failure, so its verdict carries almost no information. The denominator of the correction then approaches 0, and a little sampling error in the calibration sample makes the result swing widely. The companion simulated data of the research project contain a weaker judge model generated by the same mechanism. @exr-c41-1 uses it to see how much of this rise can be seen with a few dozen reports per system.

## Directions being tried {#sec-no-ground-truth-directions}

Each of the directions below puts one thing in the place of a reference answer. All of them have experimental results, and all have limits that their authors state themselves.

**Let the world give the answer.** Some questions have no answer now but will have one after a while: the result of an election, the value of an indicator next quarter, whether an experiment can be replicated. ForecastBench accepts only questions whose answers are unknown at the time of submission, and grades them once they are resolved. The answers do not exist yet at submission, so they cannot appear in the training data. Grading uses the Brier score, the squared difference between the predicted probability and the result (0 or 1); lower is better [@karger2025forecastbench].

In the 2025 version of the paper, people had also answered 200 of the questions. The people to compare with are the superforecasters, who consistently do well in forecasting tournaments:

- The median forecast of the superforecasters has a Brier score of 0.096.
- The best model, Claude 3.5 Sonnet, has 0.122, a significant difference (p < 0.001). Here, for every question taken from a prediction market, the prompt contained the crowd forecast of the market at the time.
- Without this reference, the best model has 0.136.

Now its leaderboard, as of December 16, 2026 (the table is marked as updated on December 15, 2026). By the numbers, the best systems are already on a par with the superforecasters. The leaderboard converts the results into a Brier index, where 100% is all correct and 50% is equivalent to knowing nothing [@forecastbench2026leaderboard]:

- First is NeuroFusion's adaptive ensemble 1 at 68.7% (95% interval 67.4% to 70.1%).
- The superforecaster median is 67.5% (66.0% to 69.1%), tied for third with Google DeepMind's fire hedgehog. The page's one-sided test does not show that the superforecasters beat the first place (p = 0.88).
- Of the models of Anthropic and OpenAI with web search, the best are Claude Opus 5.5 in 9th place at 65.9% and GPT-5.5 in 10th place at 65.8%. The page marks it as Likely that the superforecasters beat them (p = 0.03 and 0.02). These two entries were submitted by ForecastBench itself, and under its rules they were also given the crowd forecast for market questions.

The human comparison group last answered questions in July 2024, on a different batch. Whether the two sides can be compared relies on a model that adjusts for the difficulty of the questions.

The benefit of this direction is that the rater is the world itself, which does not have to be stronger than the system under test. Its limits are plain too: it applies only to questions that will be resolved, and one has to wait. The value of a research paper often remains unclear even after several years.

**Split into claims that can be checked.** Whether a long answer is true cannot be judged as a whole; once it is split, the factual claims in it can be checked one by one. The SAFE method of Wei et al. has a model split an answer into single facts and then checks each with a search engine [@wei2024long].

The comparison with people used an earlier dataset by Min et al. In it, people had already split 496 answers into 16,011 facts and crowd annotators had checked them one by one, so SAFE did only the checking. The percent agreement between the two sides was 72%. Who is right when they disagree? The authors drew 100 of the disagreements at random and checked them on the web themselves to serve as the true value: SAFE was right on 76% and the crowd annotators on 19%. SAFE costs 0.19 dollars to check one answer; the crowd annotation reported by Min et al. cost 4 dollars per answer.

The authors also state the limits. The true values come from their own annotation, and SAFE still falls short of expert level. For lack of expert annotation fact by fact, they did not rigorously compare SAFE with experts.

[@sec-research-claims] explained how a research report is split into claims. This direction turns part of what cannot be checked into something that can. What is left over, for example whether a claim matters or whether a piece of research is new, still has to be judged by people.

**Compare with the execution log.** Can the numbers a research agent reports be traced back to the run records that produced them? This check does not require knowing the right answer. The integrity check of Into the Unknown does this, and [@sec-research-logs] described what it found. It can find things that were claimed but not done and numbers that contradict the records; it cannot find out whether what was done is any good.

**A panel of raters.** Verga et al. formed a panel of three smaller models from different model families. It takes the majority on question answering tasks and the average on the pairwise comparisons of Chatbot Arena [@verga2024replacing]. The panel is often closer to human verdicts than a single large model, but not always:

- **Question answering on Natural Questions.** With the standard prompt, the kappa between the panel and the human verdicts was 0.763, against 0.627 for GPT-4 alone. Kappa is the agreement that is left after chance agreement is taken out, and 1 is complete agreement. With a prompt tuned for GPT-4, GPT-4 rose to 0.725 and the panel fell to 0.699.
- **The ranking of nine models on Chatbot Arena.** Kendall's τ, which measures how well two rankings agree, was 0.778 against 0.667. This means that GPT-4 alone put two more pairs of models in the wrong order than the panel did.
- **Multi-hop question answering, where several pieces of information have to be linked.** The scores that the panel gave to the models departed from the human verdicts with a standard deviation of 2.2, against 6.1 for GPT-3.5 alone.
- **Cost.** At the list prices at the time the paper was written, the panel cost about one seventh to one eighth as much as GPT-4 alone.

All these experiments were done on tasks with reference answers or human rankings and not tested in a setting without a reference. Averaging can remove noise that is independent between raters; it cannot remove a bias that all the judge models share. The advanced section of [@sec-model-grading] covered the Dawid-Skene model, which estimates the error rates of several raters at once when there is no true value. It, too, requires the errors of the raters to be independent of one another.

**Debate: let two strong systems find fault with each other.** When the rater is weaker than the system under test, one idea is debate. Two strong systems each defend one of two answers, and the weak rater only has to judge whose argument stands up. This belongs to the research on scalable oversight, which asks how people with less ability can oversee a stronger system.

Khan et al. experimented with reading comprehension questions from QuALITY. The debaters can see the passage, and the judge, who can be a person or a model and decides which side is right, cannot [@khan2024debating]. With the most persuasive debaters, human judges who did not read the passage were right 88% of the time and a model judge (GPT-4-Turbo) 76%. Answering directly without a debate, seeing only the question and the two options, people were right 60% of the time and the model 48%.

Kenton et al. replaced the judge with models equal to or weaker than the debaters and extended the tasks to nine, covering mathematics, programming, and logical reasoning. The tasks are of three types: question answering whose answer can be found in a passage (extractive), question answering without a passage, and multimodal tasks [@kenton2024scalable]. They made two comparisons:

- **With consultancy.** In consultancy only one side, the consultant, makes its case. When the consultant was assigned a position at random, debate did better on all nine tasks. In half of the cases, however, the consultant was arguing for the wrong answer, and the authors themselves say that this is probably an easy baseline to beat.
- **With answering directly.** Here the judge answers alone, without the passage. Debate had the advantage only on extractive question answering, where there is an information gap: the debaters see the passage and the judge does not. On the tasks without an information gap the results were mixed.

In the first study, the "weakness" of the judge comes from not seeing the passage. The second is a reminder that, with a gap in ability instead, the conclusion is not yet firm.

@tbl-c41-directions puts the evidence and the gaps of the five directions together.

::: {.table #tbl-c41-directions title="The evidence for the five directions and the gaps they leave"}
| Direction | Evidence so far | Gaps left |
|---|---|---|
| Let the world give the answer | ForecastBench paper (2025): superforecaster median 0.096; best model 0.122 (with the crowd forecast as a reference), 0.136 without it (Brier score) | Applies only to questions that will be resolved; one has to wait |
| Split into claims | SAFE: right on 76% of the sampled disagreements, crowd annotators 19% | The true value is the authors' own annotation; no rigorous comparison with experts; does not judge importance |
| Compare with the execution log | The integrity check of Into the Unknown (Chapter 28) | Finds what was not done; does not find whether the work is good |
| A panel of raters | With the standard prompt, panel kappa 0.763, GPT-4 alone 0.627 | Tested only on tasks with reference answers or human rankings; the result changes with the prompt; a shared bias does not average out |
| Debate | With the most persuasive debaters, people without the passage right 88% of the time, 60% when answering directly | The judge's weakness is not seeing the passage; mixed results without an information gap |
:::

## What would count as progress {#sec-no-ground-truth-progress}

By progress this book means a grading method whose error can still be estimated and corrected when the rater is weaker than the system under test. The sentence can be split into several things that can be checked.

**First show that it works in a setting where the answers are known.** There is a ready-made way of testing this, called sandwiching, proposed by Cotra in 2021 and carried out in experiments by Bowman et al. Pick a kind of task on which the model under test is stronger than ordinary people and weaker than experts, like the layer in the middle. Ordinary people oversee the model and judge its answers with the help of some method, and the experts only decide at the end what was right [@bowman2022measuring].

In their simple baseline experiment, the reference answers that come with the datasets played the role of the experts. Ordinary people answered with the help of the model. On MMLU and on time-limited QuALITY, they scored about 10 percentage points higher than the model answering alone, and up to 36 points higher than they did without the model.

To count as progress, a new grading method should report its false positive rate and false negative rate against the experts in a design like this, separately for weaker and stronger systems under test. What matters is what happens when the ability of the system passes the level of the rater. Do the error rates remain stable, and does the corrected success rate still stay close to the experts' verdicts? In @fig-c41-weak, this means that the corrected thick line no longer departs from the true value to the right of the judge model's level.

**The calibration sample comes from a system as strong as the system under test.** The report states which system and which version the calibration sample comes from, and calibration is redone when the system under test moves to a new generation ([@sec-model-grading-recalibrate]). Correcting a new system with nothing but a calibration sample from an old one is exactly the error in the default settings of @fig-c41-weak.

**Agreement with people is reported against a comparable baseline.** Use the matched baseline or pairwise comparisons person by person, with intervals, and stratify by the degree of agreement between the raters; no longer report only the single number against the pooled label. A conclusion drawn from strata also needs a control like that of He et al., to rule out the illusion created by picking items by disagreement.

**Early scores can predict later results.** For tasks whose answers will be resolved, one can first grade with a judge model or experts and, once the results are known, check how well the early scores predicted them. Signals such as reading and return visits after a piece of content has been published ([@sec-tracing-signals]) are also a kind of late result. Suppose a grading method has been validated on such tasks and is then used on tasks of the same kind that cannot be resolved for now. There is better reason to trust it than a method for which only percent agreement was looked at. This item is a recommendation of this book.

That a judge model is more consistent with itself, or agrees more with another judge model, is not progress. [@sec-research-experts] cited a check from Into the Unknown, in which the same 52 papers were each graded four times. One judge model gave the same overall rating all four times far more often than another. The authors themselves state that self-consistency is not the same as correctness.

::: {.scenario title="Content creation"}
[@sec-projects-scenarios] described the writing experiment of Doshi and Hauser and its results. Stories by writers who could use AI ideas were each rated by readers as more novel and more useful, but the stories were more similar to one another [@doshi2024generative]. Here we look at its design.

The writers were recruited on the online platform Prolific, limited to residents of the United Kingdom. They were randomly assigned to one of three topics: an adventure at sea, in the jungle, or on another planet. Each wrote a story of exactly eight sentences suitable for teenagers and young adults (roughly 15 to 24 years old). In the two AI conditions they could ask GPT-4 for a three-sentence starting idea, at most once in one group and at most five times in the other.

Separately recruited readers each read 6 stories (2 per topic). They rated them without knowing whether the writer had used AI and were told only after rating. The design card below is the design for the decision "let writers use AI ideas".

| Design variable | Value for content creation |
|---|---|
| Construct | The quality of a single story as readers perceive it (novel, useful), and the diversity of a batch of works as a whole; the two are kept apart |
| Task distribution | Randomly assigned topics with a fixed genre, length, and readership; the conclusion holds only for short stories of this kind |
| Environment | The writers' real writing process; the control condition is the same task without AI |
| Configuration of the system under test | The model, the prompt, and the number of ideas each person can request, fixed during the study |
| Grading method | Blind rating by readers, each reading several works from different conditions; novelty and usefulness are each the average of three items on a nine-point scale |
| Metrics | Single story: the average of the readers' ratings. Whole: the cosine similarity of each story to the average embedding of the other works in the same condition |
| Number of trials | A pre-registered two-phase study: one story per writer, with 293 writers analyzed (100 and 98 in the two AI conditions); 600 readers read 6 stories each, 3,519 ratings in all after the stories of excluded writers were removed |
| Statistical method | Compared by assigned condition, regardless of whether AI was actually used; for reader-level results, standard errors clustered by reader |
| Audience of the report | Content platforms, publishers, and writers; state who the readers are and what genre the works belong to |

**The quality of single stories and the diversity of the whole are two metrics.** The diversity of the whole is not a property of a single story. How similar one story is to "the other stories of the same condition" can be computed only when there is a batch of works. Doshi and Hauser computed this similarity with embedding vectors from OpenAI (multiplied by 100). An embedding vector turns a piece of text into a list of numbers, and texts with similar meanings get similar numbers.

The result is that in both groups with AI ideas, the stories were more similar. Compared with the group that worked alone, the similarity was 0.871 higher in the one-idea group (P < 0.001) and 0.718 higher in the five-idea group (P = 0.003). In the group that worked alone, similarity ranges over 8.10 points from lowest to highest, and the two differences are 10.7% and 8.9% of this range. The authors say that this resembles a social dilemma: each writer on their own is better off, but the range of new content produced as a whole becomes narrower.

@fig-c41-diversity, after the card, demonstrates this with a model set for illustration. The ideas AI gives to the writers are close to one another and happen to be of the kind readers like. The more the writers rely on them, the higher the ratings of single stories and the more alike the works. An evaluation that reports only the ratings of single stories would take this direction for steady improvement.

**Who rates.** The stories were written for readers of roughly 15 to 24, but they were rated by readers recruited separately on Prolific. The screening conditions were living in the United Kingdom, at least 95% of earlier submissions approved by researchers, and not having taken part in the writing phase. The paper says that they were not selected for publishing experience and were ordinary readers, and age is not among the screening conditions it lists either.

These two kinds of readers answer different questions:

- **Recruited readers.** They are cheap and easy to control, can rate blind, and can be randomly assigned the stories they read. They answer "when an average reader reads this story, do they find it novel and useful?" Their ratings are enough to compare the three conditions, but cannot say directly whether the target readers would like the stories.
- **Target readers.** What they answer is the question a content platform cares about. But if one goes to a real platform to see their reactions (completion rate, return visits, [@sec-tracing-signals]), the effects of recommendation and exposure are mixed in, and the conditions are no longer randomly assigned.

The design of an evaluation therefore has to state first which readers the conclusion is meant to extend to and then choose the raters. When the two do not match, the report states the gap; [@sec-patterns] gives the same reminder for tasks of this kind.

The paper has another, exploratory result, a difference between the two kinds of conditions in questions asked only after readers had been told. Readers held that writers who could use AI ideas have a smaller claim to ownership of the story, smaller by at least 25%.

**When a judge model takes the place of readers, there is one more layer of bias.** Content creation involves a large amount of rating, which is easily handed to a judge model. [@sec-model-grading-bias] explained that a judge model gives scores that are too high to its own output. What is judged here is not the judge model's own output but stories that people wrote from a model's ideas. None of the studies cited in Chapter 11 tested whether this preference extends to such stories. If it does, it adds to the homogenization that AI brings and makes the evaluation rate the more model-like stories higher.

When a judge model rates single stories, the calibration sample should include works written by people alone, and the judge model's bias relative to readers should be reported separately for the two kinds of works. The report also has to state which embedding model is used for the diversity of the whole, because the similarity values change with another embedding model.
:::

```{figure}
//| figure: c41-diversity
//| label: fig-c41-diversity
//| fig-cap: "A model set for illustration, not the data of Doshi and Hauser. Forty writers have ideas of their own (hollow circles); with AI, each also receives one AI idea (orange dots), and these ideas all lie near the region that readers rate highly. A writer moves the story a certain proportion of the way to the AI idea (solid dots, joined by thin lines to the writer's original idea). The two sets of bars are the readers' mean rating (1 to 9) and the mean distance of a story to the center of the others. Increase the difference between the AI ideas, and the loss of diversity in the whole becomes smaller."
```

## A small replication exercise {#sec-no-ground-truth-exercise}

::: {.exercise #exr-c41-1 title="Take one expert as the reference and compare two judge models with the other expert"}
This exercise uses the companion simulated data of the open-ended research project. The first four steps do not run an agent: 0 trials, 0 tokens, about 1 to 2 hours. Step 5 uses the reader's own agent, and its cost is estimated in that step. The data contain 219 reports without infrastructure errors; each has the scores of two experts and two scores from each of two judge models, all from 1 to 5.

`judge_1` is the judge model used in Chapters 11 and 12. `judge_b_1` is a weaker judge model generated by the mechanism of @fig-c41-weak: once the ability of the system under test passes its level, it becomes lenient (for how it is generated, see `data/README.md`). "Weaker" means that its level lies between M3-H1 and M2-H1. M3-H1 is weaker than it, and on this system it judges failures as successes less often than the first judge model does (true values 21% against 53%, in the sample 17.6% against 61.8%). But it is also stricter there, with more false negatives (true value 22.7%, in the sample 36.4%, 8/22). The stronger the system under test, the more lenient it is.

1. Run `python3 code/stats/judges.py data/research --lang en` and read the weighted kappa between the two experts and that between the judge model's first scoring and expert 1. Judged by these two numbers alone, the judge model agrees with expert 1 even more than the two experts agree with each other (0.622 against 0.570, simulated data).
2. Run `python3 code/stats/judges.py data/research --cut 3 --judge judge_1,judge_b_1 --lang en`. It counts 3 points or more as success and, with expert 1 as the reference, lists the false positive rate and false negative rate of the two judge models and of expert 2, system by system and overall; it then does the same with expert 2 as the reference. The proportions in the row "all" are computed over all reports pooled, with intervals from a bootstrap over tasks. The intervals of the single systems are Wilson intervals, replaced by the exact (Clopper-Pearson) interval when the number of hits or of misses is no more than 2. The Wilson interval treats several reports on one task as independent of one another, but reports on the same topic are often rated well together or badly together, and the interval is then too narrow. After each table there is a table of differences. The systems are ordered by the proportion the reference judges successful, from low to high, and for every two systems it lists the difference in false positive rate with its Newcombe interval, the method for comparing two independent proportions ([@sec-code-grading-rates], [@sec-comparison-paired]). Check the row "all", with expert 1 as the reference (simulated data):
   - False positive rate: 52.1% for both the judge model and the weaker judge model (50/96), and 18.8% for expert 2 (18/96).
   - False negative rate: 8.9% for the judge model (11/123), 6.5% for the weaker judge model (8/123), and 37.4% for expert 2 (46/123).
3. With expert 2 as the reference instead, the error rates of all three raters change. Explain why (the two experts differ in strictness, see [@sec-human-grading-scores]), and write down which set of numbers counts as "the error rate of the judge model", and how it relates to the matched baseline of @fig-c41-baseline.
4. With expert 1 as the reference, read the false positive rates of the three raters in order of the ability of the system under test, from weak to strong. The order is M3-H1; M2-H1 and M2-H1+; and M1-H1 (`data/research/truth.json`). M2-H1+ is the same model as M2-H1 with the same ability, with an improved harness that brings a real but modest improvement on part of the topics.
   - **Read the numbers in the sample (simulated data).** For the weaker judge model they are, in this order, 17.6% (6/34, 95% interval 8.3% to 33.5%), 57.1% (12/21, 36.5% to 75.5%), 66.7% (16/24, 46.7% to 82.0%), and 94.1% (16/17, exact interval 71.3% to 99.9%). For the judge model they are 61.8%, 23.8%, 66.7%, and 47.1%. For expert 2 they lie between 16.7% and 20.6%. The overall false positive rates of the two judge models are the same, and the difference is only in the rows of the single systems.
   - **To compare systems, look at the interval of the difference.** Look first at the weaker judge model's own intervals: those of the two systems in the middle do not overlap with that of M3-H1, overlap with that of M1-H1, and overlap with each other. But to compare two systems, the interval to look at is that of the difference ([@sec-comparison-paired]). In the table of differences, only the one between M2-H1 and M2-H1+ contains 0 (−9.5 percentage points, interval −35.2 to 17.6); the intervals of the other five do not contain 0. M2-H1 and M2-H1+ are 39.5 (13.5 to 60.1) and 49.0 (23.5 to 67.0) points higher than M3-H1. M1-H1 is 37.0 (9.0 to 58.1) and 27.5 (1.4 to 48.0) points higher than these two, and 76.5 (50.1 to 87.0) points higher than M3-H1.
   - **These intervals cannot be fully trusted.** They treat several reports on one topic as independent of one another and are too narrow when reports cluster. Six pairs of systems were also compared at once, so even if each interval is accurate, one of them may by chance not contain the true difference. For the pair whose lower end is only 1.4, the true difference is about 21 points; the verdict was not wrong this time, but the margin is thin.
   - **The column of the judge model is a reminder.** On M2-H1 it is 38.0 points lower than on M3-H1 and 42.9 points lower than on M2-H1+, and neither interval contains 0. Yet in `truth.json` its true false positive rates on M3-H1, M2-H1, and M2-H1+ are 53%, 63%, and 61%, and M2-H1 is not lower at all. Both pairs use the cell of M2-H1 (5 of 21 reports), and it is this cell that happens to be low. This book ran a bootstrap over topics, and the two intervals still do not contain 0. So the problem is not in how the interval is computed; a single sample can be off by this much.
   - **Then compare with the true values given under `judge_b`.** For the weaker judge model they are 21%, 70%, 68%, and 89%, and the trend of the sample agrees with them. The judge model is lenient to the same degree for every system, but the failed reports of strong systems are closer to 3 points. Its true false positive rate therefore also rises from 53% to 68%, and these 15 points cannot be seen in the sample. Write down: to tell apart a difference such as 53% against 68%, roughly how many reports that the expert judges as failures are needed per system?
5. Do it once with your own agent. Prepare one judge model that is clearly weaker than the system under test and one that is about its equal. Take 60 outputs already produced in earlier exercises, without running the agent again. For the coding, travel, and robot projects, these are the 20 tasks × 3 trials of @exr-c02-1; for the open-ended research project, the 60 reports of step 4 of @exr-c28-1; for the long-running business project, 60 decision points from existing transcripts. Have two experts annotate them independently, then have each of the two judge models grade them once. Compute the false positive rate and false negative rate against each expert and list them beside the gap between the two experts. When the outputs come from two or more systems under test (for example the two systems of @exr-c28-1), report system by system.
   - **Cost.** If a judge model reads about 100,000 tokens for one report with its execution log (set for illustration), the two judge models take about 12 million tokens in all. Expert annotation, computed as in [@sec-human-grading-cost], with two experts each annotating once and no adjudication needed here, takes 60 × 20 minutes × 2 = 40 hours.
   - **What it can give.** The intervals from 60 outputs are wide to begin with, and once split by system each cell has only a few dozen and the intervals are wider still. This step serves to estimate how large a sample is needed; to draw a conclusion, enlarge the sample according to the answer of step 4.
:::

## Unsolved problems {#sec-no-ground-truth-open}

The hardest is to say how "judges well" is to be measured at all. Research taste means choosing the right question, seeing whether a result matters, and knowing which path is worth taking. For content creation, it is knowing what will move the readers. These abilities can at present be measured only by the judgment of experts, and experts disagree among themselves. Meeting "the conditions that scientists wrote down", as in Into the Unknown, covers only the part that can be written as conditions. Citations, replication, and long-term feedback from readers arrive late, and factors unrelated to quality are mixed into them. How to turn good and bad judgment into a quantity that has an interval and can be measured repeatedly has no answer.

Next, sandwiching needs experts who are stronger than the system under test. Once the system under test surpasses, in some domain, every expert who can be found, this step of validating a grading method cannot be done at all. How far debate and panels can go then depends on whether the properties validated in domains that still have experts can be extrapolated. The results of Kenton et al. show that the conclusion may change when the gap between judge and debaters has a different source.

Third, how to discover a shared bias. Several judge models trained on similar data may make mistakes together on the same kind of output. A panel cannot remove such errors, and methods like Dawid-Skene will even take them for the true value. Without a true value, there is at present only one way to discover mistakes that raters make together: check afterwards on tasks that have reference answers.

Fourth, whether the system under test will learn to persuade the rater. With model judges, Khan et al. observed that a more persuasive consultant lowers the accuracy of the judge. A system that was rewarded in training because of a judge model's preferences may naturally write text that appeals more to a judge model ([@sec-model-grading-injection]). Whether a system knows that it is being evaluated, and whether it changes its behavior because of this, is the topic of [@sec-eval-awareness]; on tasks without a reference answer, such changes are even harder to discover.

Last, how diversity should be measured. When the diversity of the whole is measured by the cosine similarity of embedding vectors, the result depends on the embedding model. Embedding vectors will not tell you whether readers care about variety of plot, of characters, or of style. Whether a batch of works on a content platform is "too similar" has to be seen in the end in the reactions of a real audience. This leads back to the first problem.

## Further reading {#sec-no-ground-truth-reading .unnumbered}

- @arxiv2026agreement: why comparing a judge model with a pooled label favors the judge model, how to construct two comparable human baselines, and the selection effect when stratifying by disagreement.
- @bowman2022measuring: the design of sandwiching and its first baseline experiment, a point of reference when validating methods of scalable oversight.
- @kenton2024scalable: a comparison of debate, consultancy, and direct answering on nine tasks (of three types) when the judge is equal to or weaker than the debaters.
- @karger2025forecastbench: the design of a benchmark from questions not yet resolved, and how people and models are compared on the same questions.
- @doshi2024generative: a complete example of measuring the quality of single works and the diversity of the whole separately.
