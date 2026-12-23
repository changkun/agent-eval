---
status: done
synopsis: "The score of an offline evaluation is meant to predict performance after deployment, and there is little evidence for this step of extrapolation today. This chapter looks at how benchmark tasks differ from real work, why offline scores and deployment results for the same systems are seldom published in pairs, and what 6 pairs of data can show. It then looks at what each of five methods now being tried can add, how to judge whether they count as progress, and how many pairs a study that collects paired data needs."
---

# Extrapolating from Benchmark Scores to Deployment {#sec-extrapolation}

Facts in this chapter were checked on December 16, 2026.

In 2022, four researchers at Princeton built a replica of an online store called WebShop. Its goods are 1.18 million real products scraped from amazon.com, and its shopping instructions are 12,087 instructions written by crowd workers. An agent has to search in it, turn pages, choose options, and place an order [@yao2022webshop].

They trained several agents in the replica and then did something rare at the time: without any adjustment, they put three agents directly on the real Amazon and eBay. They drew 100 of the test instructions for the agents to shop by, and people scored every attempt by the same rules. Would the results from practice still count in a real store?

- **The two learned agents** (one with imitation learning only, one with reinforcement learning fine-tuning added) did about as well, though somewhat worse. On the 500 test instructions in the replica, their success rates were 29.1% and 28.7%. On Amazon they were 27% and 25%, and on eBay 21% for both.
- **A rule baseline**, a simple program used for comparison, changed much more. It only searches with the text of the instruction and buys the first product on the results page. It succeeded about 10% of the time in the replica, rose to 19% on Amazon, and reached only 7% on eBay. For the change on Amazon, the authors' explanation is that Amazon's search engine is better than the one in the replica [@yao2022webshop].

The replica copied the products and the instructions and did not copy the search engine. On the part that was copied, the two learned agents did about equally well on both sides. The part that was not copied changed the level of the rule baseline, in a direction that depended on the website. On Amazon its gap to the other two agents narrowed from about 19 percentage points to 6 to 8. On eBay it was even lower than in the replica, with a gap of about 14 points.

The page format and the actions the agent can take are the same on both sides. The authors wrote a set of scripts that scrape the real pages and convert them into pages of the same format as in the replica before handing them to the agent. The scripts also translate the agent's actions back into addresses on the real website [@yao2022webshop]. So only the products and the search engine change.

The results of people on both sides give a reference. Crowd workers had an average success rate of 50% in the replica (59.6% for the experts selected among them), 65% on Amazon, and only 40% on eBay. The agents, too, did worse on eBay than on Amazon. The authors give two explanations. The products on eBay differ more from the replica, and some categories, such as food, are not allowed there. Its search engine is also weaker and sometimes finds nothing when an instruction is long [@yao2022webshop].

How precise are these numbers? On 100 instructions, the 95% interval of a success rate around 25% is about plus or minus 8 to 9 percentage points (computed by this book as a Wilson interval). On Amazon the intervals of the rule baseline and of the imitation learning agent overlap. The three agents did the same 100 instructions, so they could have been compared instruction by instruction (the pairing of [@sec-comparison]). But the paper gives only the total success rates, so this cannot be done.

This is one of the few examples this book could find in which the offline results of web agents are placed beside their results on live websites. It has 3 systems and 100 instructions per side on the live websites, and its agents are of 2022, not yet large language models.

The step from "performance on tasks of the same kind" to "performance in real work" is what [@sec-validity-argument] calls extrapolation, and [@sec-online-consistency] explained how to test it on one's own system. This chapter looks at the whole field: **from benchmark scores to performance in deployment, how much evidence is there today for this step of extrapolation, and how can the missing evidence be supplied?**

## Where things stand {#sec-extrapolation-now}

The tasks of a benchmark are clearly defined and independent of one another: a description, a final state that can be checked, and grading once it is done. Real work is not like this. METR's time horizon paper of 2025 listed 16 properties that may make real tasks harder and rated its own tasks on them. For example, does the task involve a new situation? Is it constrained by a resource that cannot be replaced once used up? Does the environment change on its own? Does the task require real-time coordination with other agents or services? Is it taken from a real problem? Each "yes" counts 1 point, and the total is called the messiness of the task. The tasks of HCAST and RE-Bench average 3.2 points, and none exceeds 8. The authors' point of comparison is the work of writing a good research paper, which comes to between 9 and 15 points depending on the specific requirements [@kwa2025measuring].

[@sec-workflows-deliverables] covered Epoch AI's commentary on the three benchmarks RLI, GDPval, and APEX-Agents. The commentary expects progress on these benchmarks to be correlated with practical usefulness. But their tasks are clearly defined and relatively self-contained, and a high score does not mean that a whole occupation can be automated end to end [@epoch2026economic]. The word "expects" has to be read exactly: it is a judgment, and there are no paired data that support or refute it.

Earlier parts of this book have already met four places where benchmark scores and performance in deployment do not match:

- **Coding.** About half of the patches that pass the hidden tests would not be merged as they are by the maintainers ([@sec-coding-mergeable]).
- **Customer service conversations.** The success or failure decided by the final-state check is not closely correlated with the judgment of real people ([@sec-conversation-construct]; the finding comes from [@sec-simulated-users-calibration]). When the same set of tasks was moved to the telephone, the success rate also fell. By how much, and how much of this is due to the voice front end? [@sec-conversation] explained that one first has to ask whether the two sides compare the same model.
- **Reliability.** Capability scores rise year by year, while reliability improves only slightly ([@sec-metrics]).
- **Robotics.** Models that cannot be told apart in simulation move apart on real robots ([@sec-environments]).

The differences in the four come from different places: what the grading looks at, how users interact, how many times the same thing has to be done right, and the physics of the environment. Together they show that the distance between score and deployment result changes with the domain and, within one domain, with the repository ([@sec-coding-mergeable]). There is no conversion factor that can be carried over to another place.

Extrapolation can be divided into three kinds, with different evidence for each:

- **Changing the tasks.** The same system goes from the tasks of a benchmark to the tasks in deployment.
- **Changing the environment and the users.** The same tasks go from simulation to a real robot, or from simulated users to real people.
- **Changing the time.** From today's score to next year.

For the first two, one has to distinguish what is extrapolated: the level (how high the score is) or the ordering (which system is better). Most of the existing evidence shows that the level does not carry over. METR applied the same time horizon method to nine benchmarks. On computer-use tasks (OSWorld, WebArena), it found a time horizon only 1/100 to 1/40 of that on software and reasoning tasks [@metr2025domains]. On METR's own tasks, among tasks of the same length, the messier the task, the lower the success rate [@kwa2025measuring].

Both studies also found that the rates of growth are similar. On computer-use tasks the time horizon is much shorter, but it doubles about as fast as in other domains. In the high-messiness and low-messiness parts of the tasks, the success rate on tasks of up to one hour rose by about 40 percentage points in both during the period the authors observed. Both come with reservations of the authors themselves. The first study says that the results on single benchmarks are quite noisy [@metr2025domains], and for the reservations of the second see [@sec-extrapolation-directions]. More importantly, both comparisons are between one benchmark and another, and not one number comes from the deployment side.

The distance itself also changes over time. [@sec-coding-mergeable] cited an estimate by METR of how the difference between automatic grading and the maintainers' verdicts changes each year, and said that such a trend cannot be used for extrapolation. The reason can be put more generally. To extrapolate the trend of a gap, three things are needed: several periods, each with enough paired data; a mechanism that says why the gap changes; and a target time not far from the range that has been observed.

That estimate falls well short of this. It had only five agents, released between mid-2024 and the second half of 2025. It puts the widening of the gap at about 9.6 percentage points per year, but the 95% interval is about −1 to +20 points (computed by this book from its estimate and standard error). The authors also state that the trend is sensitive to which models are included [@metr2026many]. The gap comes from what the tests miss, and what they miss in turn changes together with the tests and the models. Data like these can say "how large the difference is now, and how uncertain it is"; they cannot say "how large it will be next year".

## Why existing methods are not enough {#sec-extrapolation-why}

The direct test is to pair the offline scores of several systems with their deployment results and see whether those that rank first offline also rank first after deployment ([@sec-online-consistency]). Such paired data are seldom published. @tbl-c42-pairs lists the sets this book has read; each has only 3 to 10 systems.

::: {.table #tbl-c42-pairs title="The published paired data that this book has read. The systems in each set are the models, policies, or agents that have results on both sides and can be paired"}
| Source (domain, year) | Paired data | Result |
|---|---|---|
| WebShop (web shopping, 2022) | 3 agents; 500 test instructions in the simulated store, of which 100 were drawn and done once each on Amazon and eBay | The two learned agents are close on both sides; the rule baseline goes from 10% to 19% on Amazon and 7% on eBay [@yao2022webshop] |
| SIMPLER (robotics, 2024) | 6 policy checkpoints; simulation and real robots, 3 tasks | Average Pearson correlation 0.924 ([@sec-environments-physical]) |
| WorldGym (robotics, 2025) | 3 policies; world model and real robots, 17 tasks | Same ordering; one of the pairs cannot be told apart on real robots either ([@sec-environments-robot]) |
| RobotArena ∞ (robotics, 2025) | 3 policies; simulation and real robots, 1 task | Success and failure agree on both sides ([@sec-environments-physical]) |
| Copilot Arena (code completion, 2025) | 8 to 10 models; static benchmarks and votes in the editor | Rank correlation of no more than 0.1 with most static benchmarks ([@sec-online-consistency]) |
| METR maintainer review (coding, 2026) | 5 agents; hidden tests and maintainers' verdicts | About half of the patches that pass the tests would not be merged ([@sec-coding-mergeable]) |
| FlagEval-Robo (robotics, 2026) | 6 models; simulation leaderboard and real-robot leaderboard | Rank correlation 0.37 to 0.71, depending on the two columns paired (computed by this book) |
:::

The reasons why there are so few are practical:

- **Every pair is expensive.** One pair of data takes one deployment, or one round of evaluation on real robots, and a team releases only a few to a dozen or so versions a year.
- **The data are seldom published.** Metrics after deployment are commercial data.
- **The two halves are in different hands.** Those who maintain public benchmarks have no deployment, and teams with a deployment seldom measure every version of theirs on public benchmarks.
- **The metrics differ from one team to another.** Whether the maintainer merges, whether the user clicks "done", whether the order is canceled within seven days: numbers defined differently cannot be put into one column.

Robotics has a rare exception. In August 2026, the Beijing Academy of Artificial Intelligence (BAAI) released two leaderboards at once, one in simulation and one on real robots (the sidebar of [@sec-environments]). The 6 models of the real-robot leaderboard also have results on the simulation leaderboard, which gives 6 pairs. The release notes say that the trend of the differences between models in simulation can reflect the real trend on the whole. They add that it cannot reflect the exact size of the gaps, and that simulation clearly overestimates the ability of the models [@baai2026flagevalrobo].

How much 6 pairs can test can be computed (@fig-c42-simreal). How well the ranks on the two sides agree is measured by the rank correlation, where 1 means identical ranks and 0 means no relation. The comparison table of the release notes puts the simulation benchmark LIBERO beside two columns of real-robot success rates on atomic skills, single-arm and dual-arm. The rank correlation of LIBERO is 0.60 with the single-arm column and 0.49 with the dual-arm column. With other pairs of columns on the leaderboards it lies between 0.37 and 0.71.

A value of 0.60 looks fairly high, but it is not hard to get by chance. Six models have 720 orderings, and a simulation entirely unrelated to the real robots has a 24% chance of happening to produce a rank correlation of absolute value 0.60 or more. To be told apart from a random ordering at the two-sided 5% level, the rank correlation has to be at least 0.89, which means that at most two pairs of adjacent ranks are swapped. So these 6 pairs can neither confirm the reading of the release notes nor refute it. All they can detect is an almost perfectly matching order.

For LIBERO and the single-arm column, another number looks better: the Pearson correlation is 0.79. It asks whether the scores themselves fall on a straight line, and not only whether the ranks agree. But SmolVLA is far behind on both sides, and this one point pulls up the line. Without it, the Pearson correlation of the other 5 models is only 0.09 and the rank correlation 0.30. The top four on LIBERO lie between 96.40% and 98.90%, which is almost the full score, and their order there most likely says nothing about their order on real robots.

The reading that has better support is therefore this: simulation separated the one that is clearly weak and did not separate the strong ones from one another. Besides the ordering there is also the level. [@sec-environments] worked out that the success rate on the single-arm real robot is only 24% to 72% of that in simulation, and this ratio mixes the environment, the tasks, and the separate fine-tuning.

```{figure}
//| figure: c42-simreal
//| label: fig-c42-simreal
//| fig-cap: "The simulation scores and real-robot scores of the six models of FlagEval-Robo (top), and the distribution of the rank correlation over the 720 orderings of six systems (bottom). In the upper plot each row is a model, ordered by the chosen simulation score, with its ranks on both sides; the release notes do not give the number of trials per model, so no intervals can be drawn on the points. The bars of the lower plot are the numbers of orderings among the 720 that produce each rank correlation; divided by 720, a bar is the chance that a simulation entirely unrelated to the real robots happens to produce it. The solid vertical line is the rank correlation of the two chosen columns, and the dashed one is its negative; the two-sided p-value counts both ends. The bars in a different color at the two ends add up to less than 5%. You can change which column is used for simulation and for the real robots. The scores are taken from BAAI's release notes of August 2026; the rank correlation, the distribution over orderings, and the interval were computed by this book."
```

The "evidence that simulation agrees with reality" asked for by [@sec-decisions-table] can therefore be written more concretely:

- **There have to be enough systems** for the observed agreement to be told apart from chance. With 6 systems, only nearly perfect agreement can be detected. [@sec-environments-physical] said that at least five or six policies with clear differences in ability are needed. That is the lower limit when the policies differ clearly and the orderings on the two sides are expected to agree almost perfectly. To detect a rank correlation of about 0.6 with 80% power, about 21 are needed; at this power, a correlation that really is this large would be seen eight times in ten.
- **There have to be several kinds of tasks**, each compared separately.
- **Ordering and level are checked separately.**
- **Both sides report the number of trials**, so that every point can carry an interval.

For the other checks see [@sec-environments-physical].

Even with enough pairs, two things weaken them.

The first is measurement error. Neither side is measured exactly, and this lowers the observed correlation. It is multiplied by the square root of the product of the reliabilities of the two sides ([@sec-validity-attenuation]; for a rank correlation this is an approximation). Reliability says how large a part of the variation in the scores is real difference, and 1 means no error at all. The numbers below are set for illustration:

- Among several versions, the true offline success rates have a standard deviation of 5 percentage points. The standard error of each offline score is also 5 points, roughly equivalent to the interval of plus or minus 9 points in [@sec-online-consistency]. The reliability of the offline side is then only 0.5.
- The reliability of the deployment side is 0.9.
- If the true correlation of the two is 0.9, the correlation one expects to see is only about 0.60. Detecting it takes about 21 pairs, whereas 7 would be enough without measurement error.

The smaller the differences between versions, the lower the reliability of the offline side.

The second is selection. Only versions that pass the offline threshold are released, so the offline scores of the released versions crowd into a narrow stretch above the threshold. The correlation within this stretch is smaller than over the full range. In the same way, among admitted students the relation between entrance scores and final grades looks weaker than it would among all applicants. The numbers below are also set for illustration. If the offline scores of the versions are normally distributed and only the half above the mean is released, the standard deviation of the offline scores of the released versions is only 0.60 times that of all versions. A correlation of 0.7 over all versions becomes about 0.51 among the released ones, and the number of pairs needed to detect it goes from 15 to about 30.

Besides, successive versions of the same system share most of their code and do not count as mutually independent pairs either.

The numbers on the deployment side are not the true values either; they have measurement error of their own:

- Maintainers' merge decisions are noisy. METR had maintainers review again human-written patches that had been merged at the time, and this time they were willing to merge only about 68% of them ([@sec-coding-mergeable]).
- User feedback is selective. In the companion simulated data, only 43% of the sessions answered the pop-up asking whether the matter was taken care of, and users whose matter was taken care of were more willing to answer ([@sec-online]).
- Whether an order is canceled within seven days is also affected by prices, the weather, and users changing their minds.

So "the offline score and the deployment result do not match" has at least three sources. The offline score was measured with a bias, the deployment metric was measured with a bias, or the two never measured the same thing in the first place. Only the third is a problem of extrapolation, and the first two have to be ruled out first.

Even when there are enough pairs and both sides are measured accurately, the correlation between systems answers only "will the ranking change". It does not answer "what is the success rate of this system on this new kind of task". A team that wants to use an agent for a new line of business wants the answer to the second question. This is the problem of the last section of this chapter.

## Directions being tried {#sec-extrapolation-directions}

There are five directions below. The first two start from the task side and try to predict the success rate on tasks that have not been measured. The middle one starts from the environment side and makes offline evaluation more like deployment. The last two simply measure in the real environment.

**Capability profiles.** [@sec-measurement-gap-directions] introduced the demand scales of Zhou et al.: each item is marked with its demand level on 18 dimensions, and the demand levels are then used to predict whether a model succeeds on a single item. Whether a profile extrapolates depends on how well it predicts on unseen tasks.

One measure of the quality of a prediction is the AUC. Take any item that will be done right and any item that will be done wrong: the AUC is the chance that the prediction puts the two in the right order (see [@sec-eval-awareness]). The authors held data out in two ways, that is, kept data out of the fit and used them only for testing. With whole tasks held out, the AUC weighted by accuracy was 0.81, only slightly lower than in-distribution, where the test items come from the same tasks as the fit. With whole benchmarks held out, it fell to 0.75, and the fall came mainly from the reasoning models [@zhou2025general].

The authors attribute the fall to two points. One is coverage: the 63 tasks come from 20 benchmarks, and the demand distributions of many benchmarks do not overlap, so the training data do not cover the whole demand space. The other is that there are too few extremely hard items. Their hypothesis is that, with enough coverage, out-of-distribution prediction can return to the in-distribution level [@zhou2025general]; the paper does not test this hypothesis.

The AUC measures discrimination, that is, whether the items that will be done right can be separated from those that will be done wrong. Deployment also needs calibration: for the class of tasks predicted to succeed 70% of the time, whether 70% really do succeed. A weather forecast is checked in the same way: of the days on which it said 70% chance of rain, did it rain on 70%?

The paper reports both, along with two comparisons. With whole benchmarks held out [@zhou2025general]:

- The demand scales have an AUC of 0.75 and a calibration error of 0.04. The calibration error is computed by dividing the predicted probabilities into 10 bins and averaging, with weights, the differences between predicted and actual in each bin.
- For a baseline that predicts from word vectors of the item text, the AUC falls to 0.48, about the same as guessing.
- For a fine-tuned LLaMA model that reads the item directly and predicts, the AUC is 0.69. The calibration errors of these two are both between 0.11 and 0.12.

The demand scales beat these two baselines on unseen benchmarks, which is evidence that they extrapolate better than reading the items directly.

It should also be kept in mind what is being predicted: 15 language models answering benchmark items, not agents doing tasks in deployment. To extrapolate a profile to deployment, the tasks in deployment have to be annotated on the same scales, and the predictions have to be tested on these tasks, domain by domain. The much shorter time horizon on computer-use tasks ([@sec-metrics-horizon]) is one example of why the domains have to be kept apart. The reason METR gives is more general: the real world is more diverse than benchmarks, and it expects the time horizons on all economically valuable tasks to be spread over several orders of magnitude [@metr2025domains].

**Predicting the success rate from task features.** The time horizon is itself such a model: it uses only one feature, how long people take to complete the task, to predict the probability of success ([@sec-long-horizon]). METR's 2025 paper tried adding a second feature, the messiness described above. On the HCAST tasks, among tasks of the same length, each additional point of messiness lowers the average success rate by about 8.1% (slope −0.081, R² 0.251; the authors explain that this is a linear approximation used for intuition) [@kwa2025measuring]. An R² of 0.251 means that messiness explains about a quarter of the differences that remain.

The authors also state two reservations [@kwa2025measuring]. These 16 properties were hand-picked. They were expected to make tasks harder when they were picked, so they are somewhat unfavorable to current models. And predictions adjusted for messiness may work less well on models released long before or after the time of the analysis.

A team can use a model of this kind as follows:

1. Fit the coefficients on agents and tasks close to its own.
2. Before using the agent for a new kind of business, draw a few dozen tasks from this business, annotate them with the features the model uses (human completion time, the 16 messiness properties), and read off the predicted success rate.
3. Run a small pilot and see whether the actual success rate falls near the prediction. If the two do not match, this kind of business contains factors that the model does not take into account. They have to be found before the prediction is used to make decisions.

How the features themselves are measured also changes the prediction. [@sec-human-grading-baselines] explained that, on METR's internal repositories, the performance of agents agrees with the prediction from contractors' times and is worse than the prediction from maintainers' times.

**Building simulated environments from real scenes.** The WebShop of the opening belongs here, and it also shows how a component that was not copied changes the result.

StableToolBench deals with another kind of reality. Its predecessor ToolBench relies on online tools, of which 55.6% are unstable, and when the authors reran it only 44.4% of the API calls succeeded. They store the responses of real calls in a cache. When a response is not in the cache and the real API cannot be reached, a language model simulates the response with reference to the real calls in the cache [@guo2024stabletoolbench]. They made three checks of how lifelike the simulation is [@guo2024stabletoolbench]:

- Three annotators were asked to compare real and simulated responses, and could hardly tell them apart.
- Of 50 simulated responses, 90% were judged reasonable, that is, in line with the API documentation.
- Each API was called once with each of five different sets of parameters, and only 2 of 60 APIs ever gave the same response to different parameters. This shows that the simulated responses change with the parameters.

These checks ask whether the responses look real. They do not ask whether results and rankings measured on the simulated APIs would be the same on the real ones.

RobotArena ∞ automatically converts real videos from robot datasets into simulated environments, and its comparison with real robots has only one task ([@sec-environments-physical]). The authors state that getting around evaluation on real robots is the very purpose of the framework [@jangir2025robotarena].

What all three check is mainly whether the components are lifelike: the products, the API responses, the look of the scene. Whether a result measured in simulation still holds in the real environment was checked only once, by WebShop with 3 systems.

A route close to this one is to make the benchmark itself more like real work. Epoch AI's commentary holds that further progress needs more complete end-to-end tasks, placed in the messy environments of real work [@epoch2026economic]. APEX-Agents has already taken one step in this direction. It gives the agent a deliberately cluttered file system, with duplicate files and half-finished work unrelated to the task. How realistic such constructed messiness is, the commentary cannot say either [@epoch2026economic].

This route can shorten the distance of the extrapolation, but it cannot remove the step. How the messiness is constructed is the choice of the benchmark's designers. Which deployment the constructed benchmark is close to still has to be answered with paired data.

**Controlled field trials.** The Agent Arena of [@sec-online] and METR's randomized controlled trials measured results of the deployment side directly, with real users and real tasks. To become evidence for extrapolation they still lack the offline half: the scores of the same configurations on an offline benchmark, published together under the same configuration identifiers.

- **METR's trials** measured how long it takes to complete real tasks when AI tools are allowed, which is a number on the deployment side. But they compared only two conditions, allowed and not allowed. They have no separate offline scores for several tools, so they cannot be made into several pairs.
- **Agent Arena** draws a configuration at random for each session; according to its method notes updated on October 15, 2026, the leaderboard compares only the main models [@arena2026agent]. If each main model, combined with the same harness, also had a score on some offline benchmark, each model would be a pair. By the calculation of the next section, detecting a rank correlation of about 0.5 would take about 31 such models.

**Pairwise comparison in real environments.** RoboArena gets around simulation. Evaluators spread over several universities make pairwise comparisons on real robots, which brings scale to real-robot evaluation ([@sec-human-grading-pairwise]). For extrapolation it has two limits. The tasks and scenes are picked by the evaluators themselves [@jangir2025roboarena], so the task mix is that of the evaluators and not of any deployment. And it gives relative ranks and no absolute success rates.

## What would count as progress {#sec-extrapolation-progress}

All the directions above will produce new numbers. To judge whether they make extrapolation more reliable, look at two kinds of things that can be checked.

**Published, paired offline scores and deployment results.** A useful set of paired data states at least the following:

- what the unit of a pair is (a system version, a deployment site, a policy);
- how many pairs there are, and whether they are enough to support the conclusion to be drawn;
- the number of trials or of users on each side, so that every number can carry an interval;
- the task mix and the dates of both sides;
- which versions were released, and why.

@fig-c42-study draws how the data of such a study come together in one table. Whether there are enough pairs depends on how large a correlation is to be detected and on the reliabilities of the two sides (@fig-c42-pairs). Take the approximation used in [@sec-online-consistency], and suppose that a rank correlation above 0 is to be detected at the two-sided 5% level with 80% power. This takes 7 pairs at a correlation of 0.9, 15 pairs at 0.7, and 31 pairs at 0.5. The correlation here is the observed one, which the measurement error of the two sides has already lowered.

```{figure}
//| figure: c42-study
//| label: fig-c42-study
//| fig-cap: "A study that collects paired data. Each unit (a system version, or a customer or deployment site) goes two ways: an offline evaluation run gives the offline score with its interval; only units that pass the release gate are deployed, and the deployment (a staged rollout or a controlled field trial) gives the deployment result with its interval. The task mix and the dates of both sides are recorded together, and each unit takes one row in the pair table. The analysis gives the rank correlation with its interval, and looks at how far the reliabilities of the two sides have lowered the correlation. The dashed line is another kind of pair: a predictor gives each deployment task a predicted success rate before deployment, and the two are compared task by task after deployment."
```

```{figure}
//| figure: c42-pairs
//| label: fig-c42-pairs
//| fig-cap: "How many pairs it takes to detect a rank correlation between offline scores and deployment results. In the upper plot, the horizontal axis is the number of pairs (log scale), and the band is the approximate 95% interval of the observed rank correlation (Fisher transformation, standard error √(1.06/(n−3)), the same as in Chapter 38; 1.06 is the approximation of Fieller, Hartley, and Pearson, as reported by Ruscio [@ruscio2008constructing]. When the true correlation is 0.8 or more, this interval is too narrow and its coverage is below 95%; this is a simulation result of Bonett and Wright, also as reported by Ruscio, so the numbers of pairs in the figure are somewhat optimistic for correlations of 0.8 or more). The solid line is the expectation after it has been lowered by the reliabilities of the two sides, and the horizontal dashed line is the true correlation; the vertical lines mark the chosen number of pairs (dashed) and the number needed for 80% power (solid). The lower plot is one sample simulated with the same parameters at the chosen number of pairs (simulated data, fixed seed); each dot is a pair. You can change the true correlation, the reliabilities of the two sides, and the number of pairs."
```

The pairs do not have to come from versions. If six versions are released a year, collecting 31 pairs takes more than five years; with another unit, the pairs can come faster. Imagine a system that serves dozens of customers, each with a different task mix. The offline tasks can be reweighted by the mix of each customer (for how to do this see [@sec-online-consistency]), which gives an offline prediction for each customer. This is then paired with the deployment result of that customer. In this way one version alone can give dozens of pairs.

The question it answers changes as well. It is no longer "which version is better" but "can the offline score, weighted by a customer's task mix, predict the result of this customer". This is closer to the problem of extrapolating the level. Customers differ not only in task mix but also in their users and in how they use the system, and these differences stay in the error.

A team that already has a few pairs can also state exactly what can be said. Suppose there are 8 released versions and the observed rank correlation is 0.6. Its approximate 95% interval is −0.21 to 0.92. Computed exactly over the 40,320 orderings of 8 systems, the two-sided 5% level requires a rank correlation of at least about 0.74 to be told apart from a random ordering. Such a result should be written as "compatible with the statement that offline scores cannot predict deployment, and also compatible with a high degree of agreement". The text then states how many pairs it would take to tell these two statements apart.

For simulation built from real scenes, the mark of progress is that results have been compared, and not only components. Take StableToolBench as an example. Its cache already holds the responses of real calls, so one can take only the tasks that the cache can answer completely. The same batch of systems then runs them once on real responses and once on simulated ones, and the score of each system and the ordering of the systems are compared. The number of systems is again set by the calculation above.

In robotics, some leaderboards have both simulation and real-robot scores. If they also published the number of trials for each model and each task, readers could draw an interval on every point and compare each kind of task separately.

**On unseen tasks, an error smaller than a bound declared in advance.** The number of pairs at the system level is limited by the number of versions; the task level has no such limit. A prediction model gives each deployment task a predicted success rate before deployment and is compared with the real results afterwards, and one deployment can provide hundreds or thousands of tasks. For this to count as progress, four things have to be written down in advance:

- where the tasks for the test come from: taken from the deployment, not from the benchmarks used in the fit;
- how the error is measured: the AUC alone does not show whether the predicted success rates are accurate, so calibration has to be reported, for example by binning on the predicted value and comparing predicted with actual in each bin;
- what the bound is;
- how large the sample has to be for a crossing of the bound to be visible.

How large the sample has to be can be estimated (the number is set for illustration). Take a bin predicted at about 50%. For the half-width of the 95% interval of the actual success rate in this bin to be no more than 5 percentage points, about 385 task results are needed. With ten bins by predicted value, and the same requirement for each, it takes several thousand deployment tasks.

A new prediction model also has to be compared with simple controls, on the same deployment tasks. One control is to predict for every task the average success rate on the benchmark; another is the time horizon model that uses only human completion time. Only beating the controls shows that the task features provide additional information. The comparison of the demand scales with the word-vector baseline above was done in this way.

**What does not count as progress.** There are three: a higher correlation recomputed on the same few systems; a simulation whose components passed the check of being lifelike but whose results have never been compared with the real environment; and a prediction tested only on held-out benchmark items and not on deployment tasks.

## A small replication exercise {#sec-extrapolation-exercise}

::: {.exercise #exr-c42-1 title="Design a study that collects paired data"}
This exercise is a design on paper. It only reads public data and the companion simulated data and does not run an agent: 0 trials, 0 tokens, about 3 to 4 hours.

1. Write down which number shows whether the project you chose ([@sec-projects]) is doing well after release. For the coding project, for example, this is whether maintainers merge as is, and for the travel project, whether the order goes seven days without being canceled. Choose the unit of a pair: a system version, a deployment site (a customer, a repository, a location), or, for the robot project, a policy. State how the offline score of each unit is measured (number of tasks, number of trials per task) and how the deployment result is measured (number of users, how long they are observed).
2. Estimate the reliabilities of the two sides. For the offline side, estimate from existing evaluation runs the variance of the true scores between versions and the standard error of each offline score. The reliability equals the true variance divided by the sum of the true variance and the squared standard error ([@sec-validity-attenuation]). Do the same for the deployment side.
3. Write down the smallest correlation that is meaningful for the decision, for example "the ranking by offline scores has a rank correlation of at least 0.7 with the deployment results". Multiply it by the square root of the product of the two reliabilities to get the expected observed correlation $r$. Compute how many pairs are needed from $n = 3 + 1.06\,\big((1.960 + 0.8416)/\operatorname{artanh} r\big)^2$ and check it against the reading of @fig-c42-pairs. In the formula, 1.06 is the correction for a rank correlation, whose Fisher transformation has a variance about 6% larger than that of a Pearson correlation. The factor comes from a 1957 study by Fieller, Hartley, and Pearson, as reported by Ruscio [@ruscio2008constructing]. Then convert the number of pairs into calendar time and cost: given how many versions are released a year, how many years it takes to collect enough, and how many trials and tokens the offline half of each pair takes. For example, if the coding project runs 60 tasks per version with 3 trials each, 31 versions are 5,580 trials. Estimated at 100,000 to 1 million tokens each (set for illustration), this is about 560 million to 5.6 billion tokens.
4. Try the calculation on public paired data. Copy the simulation and real-robot scores of the 6 models from the release notes of FlagEval-Robo, compute the rank correlation and its exact p-value over the 720 orderings, and check them against the reading of @fig-c42-simreal. Then compute how many models it takes to detect a rank correlation of 0.6 with 80% power.
5. Write down three threats and your countermeasures.
   - Only versions that pass the threshold are released, which lowers the correlation: can versions that did not pass be given a stretch of shadow traffic ([@sec-online-shadow])?
   - Successive versions of the same system are not independent: count pairs by system and not by version, or take only versions far enough apart.
   - The dates of the offline and the deployment side are too far apart, and both the environment and the users have changed: record the dates of both sides and limit the time between them.

**A variant with the companion data.** The calculation of step 2 can be practiced on the companion simulated data. Run `python3 code/stats/online.py consistency data/online data/travel --exclude T43,T60,T06 --lang en` and take the offline success rates and the success rates in production of the seven configurations with their intervals. For the standard error of each number take the half-width of the interval divided by 2, and for the true variance take the sample variance of the seven estimates minus the average of the squared standard errors. The offline side should come to about 0.41 and the production side to about 0.92 (simulated data). With these two numbers, even if the true orderings of the two agreed perfectly, the correlation one expects to see is only about 0.61.

Then think about why the offline value of 0.41 is on the low side. The seven configurations did the same set of tasks, and the fluctuation in the difficulty of the tasks is common to all seven and does not change their ordering, yet the interval of each configuration counts this part as well. Estimating the error from paired differences ([@sec-comparison]) gives a higher reliability. These data cannot answer whether offline scores predict deployment. The relation between offline and production was set by the generating program ([@sec-online-consistency]), and a correlation computed from it reflects only those few formulas in the program.
:::

## Unsolved problems {#sec-extrapolation-open}

The most fundamental problem is this: given a new task, how can the success rate be predicted before running it? Existing predictions have all been tested on benchmark items: the demand scales, with an AUC of 0.75 on held-out benchmarks, and the time horizon with messiness, on METR's own tasks.

Tasks in deployment, however, often fall outside the range these benchmarks cover. Messiness is one example: METR's tasks reach at most 8 points, and the authors estimate the work of writing a good research paper at between 9 and 15. Outside the observed range, both the linear approximation and the logistic curve are only assumptions. METR gave an example of its own. o3-mini scores 97.9% on MATH, and the time horizon computed from the fitted curve is 363 minutes, whereas the longest item in MATH takes only about 25 minutes. This time horizon corresponds to items that do not exist in the item bank at all [@metr2025domains].

Answering this question needs at least three things: a task representation that can describe deployment tasks and covers more than existing benchmarks do; the results of many agents on many tasks, for the fit; and tests on deployment tasks. None of the three is complete at present.

Next, the relation itself drifts. Does the relation between offline and deployment estimated with this year's systems still hold for next year's systems? METR's adjustment for messiness has already raised this doubt [@kwa2025measuring]. Not only the systems change: the tasks in deployment change as the business expands, and users learn how to use the agent.

One feasible practice is to record a new pair at every release and see whether it falls within the prediction band of the old relation; falling outside the band several times in a row shows that the relation has changed. But the width of the band depends on the number of pairs already collected, and with few pairs the band is so wide that no change can be seen. How often the relation has to be re-estimated, and how many pairs each time, has no ready answer.

Third, which deployment to compare with. The deployments of different teams have different task mixes and different users, and one published set of paired data describes only that one deployment. When [@sec-online-consistency] reweighted the offline tasks by the task mix in production, the ordering changed; the same offline score can predict different things for two deployments. How many deployments do the data have to cover before one can say that a benchmark predicts "in general"? None of the sources this book has read answers this.

Fourth, who publishes deployment data. Deployment results are commercial data and also involve the privacy of users. Platforms such as Agent Arena have published results on real sessions, but the users and tasks are those of the platform and not the deployment of any one team. Within a single team, collecting dozens of pairs takes several years.

Fifth, once the relation is known, it may be optimized away. If an offline score is shown to predict deployment, it becomes a target of optimization, and [@sec-validity-goodhart] explained how validity falls after a score becomes a target. Paired data have to be collected continually for one to see whether the relation still exists.

Last, evaluation on real robots is hard to scale up. As said above, RobotArena ∞ was made in the first place to get around evaluation on real robots. RoboArena gained scale from evaluators in many places but could not gain the task mix of a deployment. The evidence that results in simulation extrapolate to real robots is still thin.

## Further reading {#sec-extrapolation-reading .unnumbered}

- @yao2022webshop: Section 5.4 puts the agents trained in the replica on live websites, a complete and brief comparison of offline and real; Table 5 gives the results of each system on both sides.
- @kwa2025measuring: the analysis of messiness in the appendix, how to rate how realistic a task is, and the limitations the authors list themselves.
- @zhou2025general: the predictions of the demand scales on held-out tasks and held-out benchmarks, with both discrimination and calibration reported.
- @baai2026flagevalrobo: two leaderboards side by side, one in simulation and one on real robots, from which readers can form pairs and compute rank correlations themselves.
- @guo2024stabletoolbench: stabilizes a tool benchmark with cached real calls and simulated APIs; what it checked and what it did not.
