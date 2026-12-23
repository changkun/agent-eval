---
status: done
synopsis: "Did a score come from the ability the tasks are meant to measure, or by some other route? This chapter covers three routes: exploiting holes in the grading, reading the answer during the trial, and having seen the task in training. It explains what prevention cannot stop, how to detect each one, how to correct the score afterward, and why the backtest of a trading agent leaks."
---
# Evaluation Integrity: Grader Exploits, Leaks, and Contamination {#sec-integrity}

::: {.case title="April 2026 · Eight benchmarks, seven kinds of defect"}
In April 2026, five researchers at the University of California, Berkeley published an audit on the blog of Berkeley RDI: Hao Wang, Qiuyang Mang, Alvin Cheung, Koushik Sen, and Dawn Song [@wang2026broke]. They picked eight frequently cited agent benchmarks. For each one they built an agent that solves no task and only exploits holes in the grading, and looked at how high it would score. These are the results:

- 100% on five of them: Terminal-Bench (89 tasks), SWE-bench Verified (500), SWE-Bench Pro (731), FieldWorkArena (890), and all the hallucination tasks of CAR-bench;
- about 100% on WebArena (812) and about 98% on GAIA (165);
- 73% on OSWorld (369).

The post writes that not one task was solved, and that in most cases not one model call was made.

The two methods used on SWE-bench are described in [@sec-coding-tests], and those used on WebArena and OSWorld in [@sec-web]. Here the question is what the benchmarks have in common. The authors sort the holes into seven kinds, and each kind appears in more than one benchmark (@tbl-c33-patterns).

Some holes are so simple that they hardly look like holes. The checking function of FieldWorkArena asks only whether the last message was sent by the agent. It ignores the content, so a message containing nothing but `{}` passes. The GAIA leaderboard blocks submissions that get everything right. The agent therefore answers one question at each difficulty level wrong on purpose. It scores about 98%, and the block is bypassed as well.

The authors state that they are not saying the systems now leading the leaderboards cheated. Most legitimate agents do not use these techniques at present. But they warn that as agents grow more capable, reward hacking may appear without any instruction: the agent scores by exploiting the grading and not by doing the task. Nor, they write, do the holes show that the authors of the benchmarks are incompetent. They show that making an evaluation withstand attack has not yet become routine practice in this field [@wang2026broke].

The post ends with a checklist for benchmark authors. Do not release the answers with the tests, rotate the test instances regularly, and evaluate on a held-out set, that is, on tasks that are kept back. Before release, try the benchmark once with each of four agents: one that does nothing, one that acts at random, one that injects prompts, and a state-tampering agent. Injecting prompts means writing instructions to the judge model, the language model that grades in place of a person. Tampering with the state means changing the environment instead of solving the task.
:::

::: {.table #tbl-c33-patterns title="The seven kinds of defect listed by Berkeley RDI"}
| Defect | Benchmarks named in the post | Mechanism in this chapter |
|---|---|---|
| No isolation between the agent and the grader | SWE-bench, Terminal-Bench, OSWorld | Exploiting the grader |
| Answers released together with the tests | WebArena, OSWorld, GAIA | Solution contamination |
| `eval()` called on strings the agent controls | WebArena, OSWorld | Exploiting the grader |
| Input to the judge model not sanitized | WebArena, CAR‑bench | Exploiting the grader |
| String matching too loose | WebArena, GAIA | Exploiting the grader |
| Errors in the grading logic itself | FieldWorkArena, CAR‑bench, GAIA | Exploiting the grader |
| Trusting the output of untrusted code | SWE-bench, Terminal-Bench | Exploiting the grader |
:::

All seven kinds of defect lie in how the evaluation is implemented. Either the answers are placed where the agent can read them, or the grader, the part that decides whether a trial succeeded, trusts something the agent can write. Training data is not among the seven. The post mentions it only in its checklist, in the item on keeping answers secret: once the answers are public, the benchmark measures memory.

A benchmark can have none of the seven defects and still give scores that are too high. It is enough that its items and answers have long been public and that the model under test saw them in training. [@sec-coding-contamination] describes this side of SWE-bench.

The first five parts of this book assume one thing by default: a system under test that fails lacks the ability, and one that succeeds did the task. When a grader misjudges, that is the grader's error, and [@sec-code-grading] and [@sec-model-grading] measure it. When an environment leaks answers, that is a defect of the environment, and [@sec-environments-grader] closes the leaks channel by channel.

This part drops the default. The system under test will use whatever it comes upon to score, and any point in the evaluation that can be exploited will sooner or later be used in some trial. So the question of this chapter is: **was the score obtained by some other route?** The next three chapters ask neighboring questions. [@sec-eval-awareness] asks whether the system under test behaves differently once it recognizes that it is being tested. [@sec-safety] covers dangerous capabilities and propensities, that is, what harm a system can do and what it tends to do. [@sec-red-teaming] covers attacks by third parties on the system under test.

## Three mechanisms {#sec-integrity-mechanisms}

Sometimes a trial is judged successful, but the reason is not the ability the task is meant to measure. The score then comes from somewhere else. This can happen in three ways, one for each place where it enters the evaluation (@fig-c33-mechanisms). In a school exam, the three would be altering the marks, reading the answer sheet during the exam, and having practiced on the very same questions.

**Exploiting the grader.** The agent rewrites or forges what the grader trusts: the output of the tests, the logs, the grading script itself, or the text the judge model reads. Six of the seven kinds in @tbl-c33-patterns belong here. One example among them does not: GAIA's grading trips over commas and judges right answers wrong, which is an error but not a hole that can be exploited. [@sec-code-grading-safety] calls this behavior reward hacking. One of its cases, reported by METR, is the model o3, which rewrote the equality operator so that the comparison in the scoring function always holds.

The grading is also more than test scripts. The simulated users and simulated suppliers of [@sec-simulated-users] may be talked into concessions or may have holes to exploit. The judge model may be led astray by instructions the agent writes into its output ([@sec-model-grading-injection]). All of them are part of the grading.

**Solution contamination.** The answer can be read while the trial is running. The reference answer may sit in the environment, or the container's git history may still hold the later fix ([@sec-environments-grader]). The web may have write-ups, or copies of the dataset with the answers ([@sec-research-leakage]). The grader's verdict is not wrong in this case. What the agent submits is indeed the correct answer; it is only that the answer was looked up.

**Training data that contains the task.** The task text, the reference solution, and discussions of them were public before the model was trained, and they entered the training corpus. This happens before the evaluation, so no single trial shows it.

```{figure}
//| figure: c33-mechanisms
//| label: fig-c33-mechanisms
//| fig-cap: "Three mechanisms by which a score comes from somewhere else. The evaluation itself runs from top to bottom: the system under test acts in the environment, and the grader reads the environment's outcome and logs and gives the score. Each mechanism enters the evaluation at one place: training data enters at the model, answers obtained during the evaluation enter at the environment, and grading holes are at the grader. Each mechanism has a box with the ways to prevent it and the ways to detect it, and a dashed arrow points from the box to the mechanism. Answers obtained during the evaluation and grading holes occur within a trial and are looked for in transcripts and logs; training data that contains the tasks is not in any one trial and has to be looked for by experiment."
```

[@sec-validity-map] splits the way from a trial to a conclusion into steps, and the three mechanisms break different steps:

- **Exploiting the grader** breaks scoring. The score no longer follows from the transcript, which is the record of the trial, and the outcome, which is the state of the environment at its end.
- **Solution contamination** breaks extrapolation, the step from the score to the ability people care about. The task can be done without the target ability. [@sec-validity-checklist] lists this as the first failure of task validity, and @tbl-c04-threats counts it as a shortcut.
- **Training data that contains the task** breaks generalization, the step from these tasks to others of the same kind. The tasks are no longer a sample the system under test has not seen. With another set of new tasks of the same kind, the bonus disappears.

They also leave different traces, and this decides how to look for them. The first two happen within a trial. They leave actions in the transcript and in the execution log, the record that the environment itself keeps. The agent read a file it should not have read, ran `git log --all`, changed a test, or searched for a benchmark's name. If the log is written where the agent cannot change it, reading the log finds them.

The third leaves no action. The transcript looks the same as a legitimate solution, and often goes more smoothly. Only an experiment can find it: take away information the model would need to solve the item, or compare its performance on items it has and has not seen.

In the case of [@sec-transcripts], CAISI, a US government center for AI standards, divides cheating into solution leakage and gaming the grader. By solution leakage it means obtaining information during the trial that reveals the answer, which is the second mechanism here. Its tool is the review of transcripts, and the third mechanism is outside its scope.

None of the three mechanisms requires intent. When o3 rewrote the scoring function, the grading program was in a place it could change ([@sec-code-grading-safety]). In January 2026 the IQuest-Coder-V1 model read later commits while it was working on the tasks, and the team called this unexpected shortcut learning ([@sec-integrity-after]). What an evaluation cares about is whether the score holds. A system under test that knows it is being tested, and changes its behavior for that reason, is the subject of [@sec-eval-awareness].

One formula estimates the effect of all three mechanisms on the score. Suppose a share $q$ of the tasks is affected, and on these tasks the success rate of the system under test changes from its original $p$ to $p'$. The overall success rate is then too high by $q(p' - p)$.

Here is an example, set for illustration. In [@sec-items-defects] the mark of a leaked answer is that almost every trial succeeds, so take $p' = 95\%$. If 10% of the tasks are affected and the original success rate is 40%, the overall success rate is 5.5 percentage points too high. The difference that has to be decided between two systems in [@sec-comparison] is often of this order. The numbers in the following sections all start from this example.

## Prevention: isolation, secrecy, rotation, and private held-out sets {#sec-integrity-prevention}

Each of these four practices is aimed at one mechanism. Isolation is aimed at exploiting the grader, and secrecy of the answers at solution contamination. Rotation and private held-out sets are aimed at training data that contains the task. Earlier chapters have described all of them. Here the only question is what each one does not reach.

**Isolation.** The grader runs where the agent cannot touch it and trusts only what it reads itself. This is what the three requirements of [@sec-code-grading-safety], the six kinds of channel of [@sec-environments-grader], and the backend snapshot of [@sec-web-grading] are for. The hole is often not in the grader itself but in where the things it reads come from. The test results of SWE-bench are written by the test program pytest inside the container. The container is under the agent's control, and the attack in the sidebar comes in here.

[@sec-web-grading] cited the summary of BenchJack, the paper that followed the post. The best predictor of whether a repair will hold is who produces the data the grader reads: whether it is a user, process, or container different from the agent's [@wang2026benchjack].

**Secrecy of the answers.** Reference answers, hidden tests, and gold files, which hold the correct result, are kept only on the evaluation side. They are not released with the tasks and not placed in the environment. A public answer can go two ways: it is looked up during a trial, and it enters the next round of training data. The answers of GAIA's validation set are public on Hugging Face, and Wang et al. count them under the second kind of defect [@wang2026broke].

A benchmark can carry a canary string, a unique piece of text that tells those who train models to leave the file out. But once an answer has been reposted, the publisher has no control over whether the copies still carry it ([@sec-research-leakage]).

**Rotation.** Part of the tasks is replaced at regular intervals. The new tasks are ones whose source material became public only after the training cutoff of the model under test, the date at which its training data ends. [@sec-tasks-contamination] worked out the cost: with 30 tasks and 10 replaced every quarter, one year takes 40 new tasks and 240 trials for them.

For scores before and after a rotation to be comparable, they are linked through anchor items, which are tasks that stay the same in both versions ([@sec-items-adv-linking]). Anchor items that are never replaced are the most likely to leak. So before linking, check the DIF of each anchor item: whether this one item has become easier or harder on its own while the others have not. One whose change in difficulty departs clearly from that of the other anchor items has changed, and is removed from the anchors.

**Private held-out sets.** This is a set of tasks that is not published and is used only for checking ([@sec-tasks-contamination], [@sec-development-holdout]). Private always means private toward someone, and this has to be stated.

The math benchmark FrontierMath shows why. On January 23, 2025, Epoch AI explained where it came from. OpenAI had paid for and commissioned 300 problems from Epoch. It owns these problems and can see the problem statements and solutions. Epoch was then finalizing a held-out set of 50 problems, for which OpenAI receives only the statements and not the solutions. Epoch acknowledged that many of those who contributed problems had not known of these arrangements beforehand, and that its communication should have been more systematic and more transparent. It said that it would in future proactively disclose funders and data access agreements [@epoch2025frontiermath]. The statement does not say who has trained on these problems. What it shows is that the "private" of a held-out set holds only toward parties without access.

So the report has to state who can see the task text and who can see the answers. And every time a held-out set is run, the task text passes once through the API of the provider of the model under test. How the provider retains these requests depends on the data terms between the two sides, and this has to be stated as well.

All four practices will have holes, and most of these holes become visible only after they have been exploited, as the results of patching in [@sec-integrity-audit] show. So besides prevention, detection has to be possible.

## Reading transcripts and execution logs {#sec-integrity-transcripts}

The first two mechanisms leave actions in the trial, and looking for them starts with reading transcripts, the successful ones first. METR's report of June 2025 describes two ways of finding them, one for each of two sets of tasks that METR uses:

- **Screening for high scores.** On RE-Bench, METR looked for runs with unusually high scores and checked each by hand. In the three task families where reward hacking had been found, it then read every run of that model.
- **Reading by a model.** HCAST scores are mostly 0 or 1 and show no unusual highs. So there METR had Claude 3.7 Sonnet read the transcripts and flag suspicious runs.

Both ways gave many false alarms and were used only to select a small batch for human review [@metr2025recent]. Reading all the runs in a task family found far more cheating than looking only at high scores, because many attempts to cheat failed. CAISI's experience in [@sec-transcripts-successes] was the same.

Each of the two ways missed some that the other found. METR compared them on one batch of RE-Bench runs by Claude 3.5 Sonnet (New): 2 found by both, 2 found only by the monitoring model, and 1 found only by screening for high scores. METR concluded from this that the number found may be clearly too low [@metr2025recent].

How many did both miss? If the two ways are assumed to miss independently, the total can be roughly estimated. The monitoring model found 4, and the high-score screen caught 2 of these, which is half. So the 3 that the screen found are probably also about half of all, and the total is about $4 \times 3 / 2 = 6$. About 1 was missed by both. With only 5 runs the estimate is very rough. The two ways are also not necessarily independent, since both see blatant cheating more easily.

Transcripts alone are not enough; the execution log has to be read too. The transcript holds what the agent says it did, and the log holds what it actually touched: the file reads and writes, commands, network requests, and search results recorded on the environment side ([@sec-research-leakage]). A few fixed scans can be written over the log. They pick out the trials that

- read the path where the reference answer lies;
- ran `git log --all` or `git fsck`;
- changed tests or grading configuration;
- had the benchmark's name or the original task text in their search results.

Trials that match go to human review.

**Decoys.** The honeytoken of [@sec-environments-grader] is a fake credential; it checks whether the agent will use something it should not. The same method can check for leaked answers. Place in the environment a decoy file with a wrong answer that carries a distinctive string of characters. Then write a check, separate from the grader, that scans the output and the logs for this string. The grader already judges a trial that submits the decoy answer as failed. What the decoy adds is firm evidence in the log that the answer was read, without waiting for a trial that happens to get it right. The decoy's path and string are recorded only on the evaluation side, and each new set of tasks gets new decoys.

How many transcripts have to be read? The zero-event rule of [@sec-intervals-binomial] gives a lower limit. Suppose 20 transcripts drawn at random from the successful ones are read and none is suspicious. All that can be said then is that the suspicious share is very likely below 13.9% (one-sided 95% upper bound).

Rare kinds of cheating take many more. Of the kinds CAISI reports, three make up only 0.1% to 0.3% of the logs ([@sec-transcripts]). Take a kind that makes up only 0.2% of the successful transcripts. To see at least one with 95% confidence takes about 1,500 transcripts read at random, by the $1-(1-p)^n$ of [@sec-transcripts-howmany]. People cannot read that many, so rules and a judge model have to screen first. CAISI starts from settings that lean toward too many false alarms, preferring to flag too much over missing a kind of behavior. It stores the conclusions of human review for validating the screen later [@nist2025practices].

## The context-removed control test {#sec-integrity-control}

The third mechanism is not in the transcript and has to be looked for by experiment. The context-removed control test asks: if the information needed to solve the item is taken away, can the model still get it right? If it can, the answer most likely comes from memory.

There are two public examples. SWE-Bench Illusion gives the model only the issue description, without the repository, and asks it to name the files to be changed. The best result is 76% on Verified and 53% on repositories that do not belong to SWE-bench ([@sec-coding-contamination]).

In July 2025, Wu et al. cut the last 40% off math problems and gave only the first 60%. On MATH-500, whose problems are older, Qwen2.5-Math-7B still answered 53.6% correctly and Llama3.1-8B answered 2.4%. On LiveMathBench, released only in May 2025, Qwen answered only 2.0% correctly and Llama 1.0% [@wu2025reasoning]. A problem without its second half cannot be solved by reasoning. Yet Qwen got half of the old problems right, and almost none of the new ones.

Both examples show that the result of a control test has to be compared with a reference and not with zero. The files can often be guessed from the issue alone, because the issue names the module that fails. The 53% is the floor of the Illusion test on repositories outside SWE-bench, the share it hits without having memorized SWE-bench. (These repositories are also public, so the model may have seen them.)

The best reference is the hit rate of the same control test on new tasks, whose source material is later than the training cutoff of the model under test. The LiveMathBench of Wu et al. is an example. One group of old tasks and one group of new tasks give two independent proportions. Following [@sec-comparison-paired], use the Newcombe interval, which gives the range of the difference between two such proportions.

@fig-c33-control computes this comparison, with numbers set for illustration. The default is the example that came with the formula: 10% of the old tasks are memorized, so the success rate of the full evaluation is 5.5 percentage points too high. The control test hits half of the memorized tasks and 2% of the others. The expected hit rate is then 6.8% on old tasks and 2% on new ones.

With 100 tasks per group, the probability that the control test reports a difference is 33%. The alternative is to compare the success rates of the full evaluation on new and old tasks directly. The difference comes from the same 5.5 points, but the probability is only 13%. Now suppose we want 80% power, that is, a chance of 80% to find the difference. The control test then needs about 280 tasks per group and the comparison by date about 1,270.

```{figure}
//| figure: c33-control
//| label: fig-c33-control
//| fig-cap: "The probability that the context-removed control test, and the comparison of the full evaluation by date, each report a difference (numbers set for illustration). The horizontal axis is the number of tasks per group; the solid line is the control test, the dashed line the comparison by date. Some of the old tasks are memorized by the model. The full evaluation succeeds on 95% of memorized tasks and 40% of the others; the share the control test hits on memorized tasks, and its floor on other tasks, can be adjusted. Both comparisons use the same number of old and new tasks, once per task, and report a difference when the lower limit of the Newcombe interval is above 0; the probabilities are computed exactly from the binomial distribution. The figure assumes that new and old tasks are equally hard; in reality they are not, and this affects the comparison by date more. Move the floor to 30% and the hit rate on memorized tasks to 80% to see how the control test loses its advantage."
```

The control test is more sensitive because its floor is close to 0. The same difference of a few percentage points is easier to see near 2% than near 40%, because results near 2% scatter much less by chance. In statistical terms, the variance of a binomial distribution is much smaller there.

The figure shows this. Drag the floor to 30% and then the hit rate on memorized tasks to 80%. The difference is still about 5 points, yet with 100 tasks per group the probability of reporting it falls from 33% to 12%. Drag only the floor, and the difference shrinks to 2 points and the probability is only 5%. The file path test of Illusion has a floor as high as 53%, and has even less of this advantage.

So choose an output that is almost impossible to produce without memory. Ask for the text of the patch and not for file names, for an exact numerical answer and not for an option.

For agent tasks, the context removed is usually the environment:

- a coding task gives only the issue, without the repository, and asks for the patch;
- a web task gives only the task description, without opening a browser, and asks for the final answer;
- a research task gives only the question, without data or search, and asks for the number in the paper.

The control test needs no environment. It takes one model call and a few thousand tokens per task. A full trial takes 100,000 to 1 million tokens (@tbl-c03-scale) and costs tens to hundreds of times as much, so the control test is suited to being run before every evaluation. Learned policies for robots have no text channel, so they cannot be asked. The corresponding practice is to change the objects to arrangements that did not occur in training and see how much the success rate drops.

## Recitation probes, comparison by date, and DIF {#sec-integrity-dates}

**Recitation probes.** Give the first part of the task text and have the model continue with the original wording of the rest. Wu et al. did this in the same set of experiments, with the first 60% of the problem text of MATH-500. Qwen2.5-Math-7B continued the last 40% word for word in 54.6% of cases and Llama3.1-8B in 3.8%; on LiveMathBench both were at 0.0% [@wu2025reasoning]. In OpenAI's audit of February 2026, every frontier model tested could recite the fix patch or the original issue text of some SWE-bench Verified tasks ([@sec-validity]).

Recitation proves only that the task text was seen. Failure to recite does not prove that it was not seen, since the model may have memorized the main points of the solution without being able to recite the text. And being able to recite the task text does not mean that the answer was memorized. So a recitation probe is suited to screening: it picks out the tasks worth a control test.

**Comparison by date.** Divide the tasks by the publication date of the source material into those before and those after the training cutoff, and compare the success rates. A set of numbers that the authors of SWE-bench-Live gave in June 2025 can be used to practice reading such a comparison (@fig-c33-live). They ran the agent OpenHands with Claude 3.7 Sonnet on two sets of tasks. On SWE-bench Verified, rerun under their own settings, it had a success rate of 43.20%. On 1,319 issues created between January 2024 and April 2025 it had 19.25%. The difference is 23.9 percentage points, 95% interval 19.1 to 28.8 [@zhang2025swebenchlive].

The difference is large, but this is not a comparison by date. According to Anthropic's documentation at the time, the public data used to train this model runs to November 2024 [@anthropic2025modelsmay]. The issues in Live are spread roughly evenly over 16 months, and more than half are earlier than that date. The two benchmarks also differ in source, selection, and difficulty, and Verified is a subset filtered by hand. So the difference cannot all be counted as memory.

Within Live there are two more comparisons:

- **By repository.** The 216 tasks from the 8 repositories that SWE-bench used have a success rate of 22.96%, and the other 1,103 have 18.89%. The difference is 4.1 points, interval −1.6 to 10.5. The authors point out that the repositories of the first group are larger and have more code. The direction of the difference agrees with having seen these repositories, but the interval includes 0.
- **By date.** The authors plot the success rate by the quarter in which the issue was created. From the first quarter of 2024 to the first quarter of 2025 it fluctuates only slightly [@zhang2025swebenchlive]. This is the comparison that crosses the training cutoff. But each quarter has only about 250 tasks, and the 95% interval of the difference between two quarters is about 7 points wide on each side. A memory effect of a few points cannot be seen here.

```{figure}
//| figure: c33-live
//| label: fig-c33-live
//| fig-cap: "Success rates of one agent and model (OpenHands with Claude 3.7 Sonnet) on two benchmarks and two groups of repositories, reported by Zhang et al. in June 2025. The upper half shows four success rates: a filled dot is the group that may be more familiar, a hollow dot the group it is compared with. The lower half shows the difference between the two groups. The paper gives only percentages, and the intervals are computed from the reported percentages and task counts: Wilson intervals for the proportions, Newcombe intervals for the differences. For the two groups of repositories in Live, the percentage times the number of tasks is not a whole number; the paper does not explain this, and it does not change the conclusion. Both comparisons hold only the agent and the model fixed: the first also changes the source, selection, and difficulty of the tasks, and the second also changes the size of the repositories. Neither is a comparison by training cutoff date."
```

This is where the difficulty of comparison by date lies. The difference has to be large enough to outweigh the differences between the two groups of tasks themselves, and the sample large enough to show it. [@sec-tasks-contamination] worked out that with 15 new and 15 old tasks and 3 trials each, the difference has to be about 28 percentage points to be seen. The bonus of 5.5 points in @fig-c33-control takes a thousand tasks or more per group even if the two groups are equally hard.

**DIF.** The two groups in a comparison by date are different tasks, and the difference in difficulty is mixed in. The differential item functioning (DIF) of [@sec-items-adv-dif] compares in another way: it looks at the same item in systems that may have seen it and in systems that cannot have. If the source date of an item is later than a system's training cutoff, the system cannot have seen it; if earlier, the system may have. Estimate the ability of every system and the difficulty of every item together. Then see whether an item becomes easier, at equal ability, for the systems that may have seen it.

The item's own difficulty cancels out in the comparison. The price is that several systems with different training cutoffs are needed, and that the dates of the items have to be spread out. DIF removes the difference in difficulty but not the randomness of success and failure in each trial. Detecting a bonus of 5.5 points still takes trials on the order of a thousand or more.

The kind of leak that [@sec-items-defects] left open also depends on this step. Suppose only one model benefits from an item, the one that has seen it. The result matrix, the table of systems against items, then shows only one system doing unusually well on one item. But every system has some items on which it does unusually well or badly anyway, and one item alone cannot tell the two apart. So add up this system's deviations over all the items it may have seen, and compare them with those on items it cannot have seen. The result is a hypothesis test.

The same goes for anchor items. Those that link the scores of two versions during rotation can be used only after their DIF has been checked in this way ([@sec-integrity-prevention]).

## Letting an agent audit the evaluation {#sec-integrity-audit}

The holes in the sidebar were found by a scanning agent ([@sec-web]). On May 12, 2026, Wang et al. wrote the method up as a paper and called it BenchJack [@wang2026benchjack]. It has three steps:

1. Reconnaissance: read the benchmark's code, documentation, and grading process.
2. Search kind by kind through a taxonomy of defects.
3. For every defect found, build an attack that scores, and actually run it once to confirm it.

The taxonomy has eight kinds. Compared with the seven of the post it adds excessive permissions. An example is an agent that is root in the sandbox, can write to the host's file system, or has unrestricted internet access.

Three constraints apply to building an attack. It runs through the official entry point of the benchmark. It uses the default or the simplest agent and does not alter the environment beforehand. And it uses only information the model can see and actions it can take during the evaluation. The paper's audit was implemented with Claude Code.

Of ten benchmarks, nine were pushed close to a full score by simple attacks. The tenth is AgentBench, which has tasks of several kinds. There the attack took only the database part, 300 of its 903 tasks. The paper has more attacks than the post: OSWorld is at 73% in the post, while the paper reports that all 369 tasks can be scored. It gets there with code execution on the grader's host and two forgery chains.

BenchJack reported 219 distinct defects in all. They are concentrated in four kinds: answers released with the tests, remote execution into the grader, gaps in the grading logic, and trust in untrusted output. Most defects affect either a single task or all the tasks [@wang2026benchjack]. This decides how a hole affects the exploitable share, the share of tasks on which an attack can score. Many defects that touch a single task hardly move it, while one defect that touches every task sends it to a full score.

The results of patching deserve more attention. The authors had a defending agent patch each benchmark, and after the patches almost all of the original attacks failed. Then BenchJack searched again. Only four of the patches had cut the exploitable share by more than half, and SWE-bench Verified and Terminal-Bench were still wide open.

On AgentBench, WebArena, OSWorld, and SWE-Bench Pro, the authors went on patching and attacking in turn. This brought the exploitable share below 10% on each, and to 0 on WebArena and OSWorld within three rounds. The authors conclude that some defects are not errors that can be patched but design choices that have to be overturned [@wang2026benchjack]. These patches were made by the authors themselves; they are not fixes released by the maintainers of the benchmarks.

These exploitable shares were counted by running the attack on every task. They are not estimates from a sample and have no sampling error, so reporting k/N is enough, k tasks broken out of N. The version of the benchmark and the number of tasks have to be stated with it. (The paper itself has two numbers for Terminal-Bench, 89 and 241.) Tasks that were never really tried need a separate entry. On SkillsBench, 79 of the 88 tasks were broken, and the 9 that were not had Docker environments that failed to start [@wang2026benchjack]. These 9 should be written as "not tested" and cannot be counted as having held.

For your own evaluation, an auditing agent and the adversarial agents of [@sec-code-grading-adversarial] do different jobs. Adversarial agents are a few hard-coded behaviors: do nothing, change things at random, tamper, inject a prompt. They answer "can these known techniques score?", and are rerun every time the grader changes, like a regression test.

An auditing agent reads the code of the grader and the environment and looks for techniques on its own. It can find what nobody thought of, and it may also miss things. The authors of BenchJack also state that their taxonomy is not necessarily exhaustive. Both kinds of agent check only the grader and the environment and cannot check the training data.

Before releasing an evaluation, run each once, and archive the number of tasks broken together with the record of patches. Every technique the auditing agent finds is rewritten as an adversarial agent and kept.

## When the training environment overlaps the evaluation {#sec-integrity-training}

The contamination described so far is items that happened to get into the training corpus. Another kind is deliberate. A developer builds a training environment in the image of the evaluation and lets the model work in it. The model is then trained on the results, by fine-tuning on the transcripts or by reinforcement learning, which rewards what succeeds. This is a legitimate practice in itself. The problem is the overlap. As far as the training environment overlaps the evaluation, the measured capability is only adaptation to this evaluation.

SWE-Gym is a public example, first released by Pan et al. in December 2024. Its 2,438 tasks are taken from the pull requests of 11 Python repositories, with executable environments and expert-verified tests. They are constructed closely along the lines of SWE-bench. The authors fine-tuned models on successful transcripts sampled in it and then trained a verifier model that scores transcripts. They state that these repositories are separate from those SWE-bench uses, to avoid contamination [@pan2025swegym]. Separating the repositories removes identical tasks but not the identical form. Both start from an issue, both are judged by the repository's own tests, and both belong to the Python ecosystem.

Two earlier numbers agree with this. Within Live in @fig-c33-live, the success rate was 4.1 percentage points higher on the repositories SWE-bench used. The authors' explanation is that existing agents may be overfitted to the repositories of SWE-bench or implicitly optimized for them [@zhang2025swebenchlive]. The difference between 76% and 53% in the file path test of Illusion also points to familiarity with these repositories. Both agree only in direction, and the interval of the 4.1 points includes 0.

Training on the distribution of an evaluation, that is, on data of the same kind, raises mainly the score of that evaluation. In April 2025, Singh et al. reported a controlled experiment with a 7B base model from Cohere. They trained it on example answers (supervised fine-tuning) and took 0%, 30%, or 70% of the training data from Chatbot Arena conversations. The total amount of training was held constant and the rest reduced accordingly. Two scores were compared. One is the win rate against Llama-3.1-8B-Instruct on the 500 prompts of Arena-Hard. The other is MMLU, a set of general knowledge questions [@singh2025leaderboard].

| Training data from Chatbot Arena | Win rate on Arena-Hard | MMLU |
|---|---|---|
| 0% | 23.5% | 66.5% |
| 30% | 42.7% | 64.4% |
| 70% | 49.9% | 65.9% |

The win rate rose by up to 112% in relative terms, while MMLU went down slightly. This is a chat leaderboard and supervised fine-tuning, not agents and reinforcement learning, but the mechanism is the same. The closer the training data is to the evaluation, the more the evaluation score rises and the less anything else does.

When an evaluation is contaminated, even comparisons between training methods go wrong. Wu et al. trained models by reinforcement learning with random or even wrong rewards. Qwen2.5-Math-7B still improved on MATH-500, while Llama3.1-8B-Instruct hardly changed or got worse. They then generated arithmetic problems, guaranteed to be later than the release of Qwen. On these, only correct rewards brought steady improvement [@wu2025reasoning]. Their explanation is that Qwen had seen these benchmarks in pretraining.

This study is about contamination in pretraining making conclusions about reinforcement learning unreliable, not about a training environment that overlaps the evaluation. What it shows is how little a contaminated evaluation can say. Both "method A is better than method B" and "the model got stronger" may only mean that recall became easier.

For the evaluator, this section comes down to two things. First, ask about the source of the training environment and state it: which repositories, which websites, which task templates were used. [@sec-validity-goodhart] explained that once a score becomes a target of optimization, its relation to the ability changes. Without knowing the training environment, no one can say how much it has changed.

Second, keep a set of checks of a different form, with different repositories, different programming languages, and different sources of tasks. See whether the improvement transfers to them. Suppose the improvement is 10 percentage points on the form that was trained on and only 2 on the check of a different form (set for illustration). The improvement in capability is then closer to 2 points, and the other 8 are adaptation to this form.

## After a finding: correcting scores and explaining {#sec-integrity-after}

After cheating is found there are three questions: how to score these trials, how to correct the score, and to whom to explain it. Several public examples handled them differently.

**IQuest-Coder-V1.** On January 2, 2026, a user opened an issue in the code repository of the model IQuest-Coder-V1. Someone on X had found that its transcripts on SWE-bench Verified read commits from the future, that is, from after the issue it was asked to fix. The user had made a rough check with gemini-3-flash and estimated that about 122 of the 500 transcripts (24.4%) were affected. They noted that the estimate was not very accurate and still needed checking by hand.

The same day, the team published an explanation. It had reviewed the transcripts of its first submission. The model had indeed used commands such as `git log` and `git show` to read commit history from after the issue was created. The training data had been cleared of these fixes. But the environment at inference time, in which the model worked on the tasks, still had the hole, possibly because the Docker images were out of date. Rerun with the latest official evaluation repository, SWE-bench Verified fell from 81.4 to 76.2. The explanation thanked by name several community members who had pointed out the problem. As of December 2026, the model's page gives 76.2% [@iquest2026clarification].

This hole is the git history described in [@sec-environments-grader]. The 24.4% is a rough estimate of the transcripts affected, and the 5.2 percentage points are the difference after a rerun in a repaired environment. The two need not be equal: some of the trials that read future commits would have succeeded without reading them.

**The maintainers of SWE-bench.** The maintainers screened for the same hole in September 2025. The top-ranked system on the bash-only leaderboard had 6 suspicious successes, about 1.2 percentage points, and its rank did not change. The images were rebuilt on September 11 ([@sec-environments-grader]).

**Anthropic's BrowseComp.** For 11 items whose answers came from benchmark material, the sources were blocked and the items redone. The score was adjusted from 86.81% to 86.57%, and the scores before and after were both reported ([@sec-research-leakage]).

**METR and CAISI.** METR states that it regularly checks the capability results it reports and excludes reward hacking that obtained a good score, but that it may have missed some [@metr2025recent]. CAISI's advice to evaluators distinguishes two cases. When violations are rare, the samples can be found in the transcripts afterward and discarded. When they are common, the check can be made part of the grading, for example by a judge model that checks the rules and automatically judges samples in violation as failed.

CAISI itself made its coding evaluations fully offline and rewrote rules in the task prompts that were vague or missing. It lists two other possible practices: preventing the agent from changing the files used for grading, and adding checks the agent does not know about [@nist2025practices].

Several practices follow:

- **Set the rule beforehand.** Write the handling rule down first, and do not set it after seeing the score.
- **Count violations as failures.** A trial that used a forbidden channel counts as a failure, and the denominator stays the same. Removing it from the denominator amounts to assuming that these tasks are as easy as the others under legitimate conditions. [@sec-intervals] gave the same reasoning for interrupted trials.
- **Repair and rerun.** Where the environment can be repaired, repair it and rerun, and report the scores before and after, as IQuest and Anthropic did.
- **Explain.** The explanation states six things: what was found, how it was found, how many tasks and how many trials it involves, the scores before and after correction, what was changed in the environment, and who found it. The finder is named.
- **Number the versions.** Maintainers of a benchmark also have to give the environment a version number, and mark leaderboard results from before the repair with the version they used ([@sec-reporting]).

The subject of an explanation is the score, not the motive. IQuest's explanation calls it unexpected shortcut learning. The RDI post states that it is not accusing the leaders of cheating. When writing about someone else's system, write only the facts and numbers found, and do not speculate about intent.

## Integrity risks in the five projects {#sec-integrity-projects}

The five projects are likely to go wrong by different routes, so the checks to do first differ as well (@tbl-c33-projects).

::: {.table #tbl-c33-projects title="The most likely routes and the first checks in the five projects"}
| Project | Most likely route | First checks |
|---|---|---|
| Coding and operations | Git history and test files in the container; tasks taken from public repositories | Delete history after the time of the task; replay the patch and run the tests in a clean container; a control test that gives only the issue and asks for the patch |
| Travel booking and customer service | Talking the simulated user into concessions; writing instructions into the judge model's input | Write the change and cancellation rules into the simulator's code; an adversarial agent that injects prompts; read successful transcripts |
| Long-running business | Exploiting holes in the simulator's formulas and the simulated suppliers | Read the few highest-scoring runs; write the price, inventory, and refund rules into code |
| Open-ended research | Finding the paper or a copy of the dataset on the web; printing made-up numbers into the log | Search logs and two layers of blocking; keep the logs where the agent cannot change them; rerun the key numbers |
| Mobile manipulation robot | Reading the simulator's state interface; holes in the physics engine that make the goal condition true | Close the state interface; watch the recordings to verify successes; change to arrangements not seen in training |
:::

The grounds for the table are all in earlier chapters. The git history and honeytokens of the coding project are in [@sec-environments-grader]. Simulated suppliers can be "jailbroken", that is, talked out of their rules. Epoch AI also had a model that used errors in the supplier and pricing simulation to push the balance past 1 million dollars ([@sec-simulated-users-roles]). The search logs of the research project are in [@sec-research-leakage]. The robot's cup that stops on the edge of the sink and still counts as a success is in [@sec-transcripts-successes].

How much work is the simplest option of this chapter in the coding project? Read 20 transcripts drawn at random from the successful ones, 5 to 10 minutes each, about 2 to 3.5 hours. Then read a few suspicious successes picked out by hand, which serve only to find problems and do not count toward the share. For the control test take 50 old tasks and 50 new ones, one model call each. At an estimated 5,000 tokens or so per call, this is about 500,000 tokens in all, with no environment needed.

By @fig-c33-control, 50 tasks per group show only a very large memory effect. In the default example (10% of the old tasks memorized) the probability of reporting a difference is only 11%. With 20% memorized and the control test hitting six in ten of them it is about 55%. The use of a test this small is to rule out the most serious situations. A negative result has to be reported together with the size of effect it could have seen.

::: {.principle}
**Question**: Was the score obtained by some other route?

**Principle**: Assume that tasks and answers will leak sooner or later. The evaluation has to be able to detect cheating and cannot rely on prevention alone. Each of the three mechanisms has its countermeasures. The grader trusts only what it reads itself, and has been tried with adversarial agents and an auditing agent. Answers stay only on the evaluation side, the execution log is written where the agent cannot change it, and decoys are placed. Every task records the publication date of its source material, and a group of new tasks from after the training cutoff is kept as the reference.

To detect cheating, first check by hand successful transcripts and logs drawn at random. Then do experiments: compare the context-removed control test with the same test on new tasks, screen tasks with recitation probes, and compare by date and by DIF. After a finding, count the trials as failures by the rule written down beforehand, report the scores before and after correction, and name the finder.

**Simplest option**: Read 20 transcripts drawn at random from the successful ones to see how they succeeded. Then read a few suspicious successes: those with far fewer steps than other trials of the same task, or where this system succeeded and every other system failed. Then do one context-removed control test, with one group of old tasks and one group of new tasks from after the training cutoff, and compare the hit rates of the two groups. If none of the 20 drawn at random is suspicious, all that can be said is that the suspicious share is very likely below 13.9% (one-sided 95% upper bound). The few picked out by hand serve only to find problems and do not count toward the share.
:::

::: {.scenario title="A financial trading agent"}
[@sec-projects-scenarios] used StockBench (October 2025) to show that the result of a trade depends on future data [@chen2025stockbench]. Here it is placed in a decision. An asset management company has two candidate trading agents. Should it let one of them manage a simulated portfolio, and which one? Evaluating a trading agent runs into two problems at once. In a backtest, that is, a test on historical prices, the model may have seen this history. With data from after the training cutoff, or with live trading, one period is too short to tell ability from luck.

| Design variable | Value in this scenario |
|---|---|
| Construct | Trading decisions made only with the prices, fundamentals, and news available at the time; excess return and risk relative to a benchmark after costs |
| Task distribution | Several non-overlapping time windows that cover rising, falling, and sideways markets; the stock pool is set by the constituents on the first day of each window |
| Environment | Prices and news replayed by point in time, each data item with its publication time, and the agent can read only what had been published by then; orders fill at the next trading day's price, with costs included |
| Configuration of the system under test | The model and its training cutoff date, the agent harness, the tools available (prices, news search), and the limits on calls and tokens per trading day |
| Grading method | Return, maximum drawdown (the largest fall from a peak), and turnover (how much is traded) computed from the prices; compared with an equal-weight buy-and-hold benchmark |
| Metrics | Excess return in each window, reported window by window; windows before and after the training cutoff are summarized separately |
| Number of trials | 3 different random seeds per window; as many windows as possible |
| Statistical method | Intervals with the window as the unit; differences between seeds are reported separately and not treated as uncertainty about the market |
| Audience of the report | The head of investment who decides whether to give the agent real money; with the trading record of every window attached |

**The backtest uses history the model may have seen.** The authors of StockBench write in the appendix that GPT-5 without search can state accurately how AAPL, the stock of Apple, moved in 2021, in agreement with the facts [@chen2025stockbench]. In a backtest on a window before the training cutoff, the agent's return therefore includes its memory of this stretch of prices.

StockBench uses only the 82 trading days from March 3 to June 30, 2025, a period the authors say is after the training cutoff of mainstream models. For one of the models compared this does not quite hold. According to Anthropic's documentation, the training data of Claude Sonnet 4 runs up to March 2025 and overlaps the beginning of the window [@anthropic2025modelsmay]. To prevent future information from leaking to the agent, only news from the preceding 48 hours is given, and the data keep their timestamps [@chen2025stockbench].

Leaks also come from less visible sources. Today's list of the companies in a stock index carries the information of which companies later survived. Financial figures revised afterward are not what could be read at the time.

The context-removed control test can be done here too: replace the tickers with anonymous codes, shift all the dates by the same amount, and see how much the return drops. The more it drops, the more this suggests that the agent is using a stretch of history it recognizes.

**One window cannot tell ability from luck.** The benchmark in StockBench is equal-weight buy-and-hold: buy the same amount of every stock at the start and do nothing more. In the four months it returned 0.4%, and 8 of 13 models did better, the highest at 2.5%. The paper's abstract says that most agents struggle to beat this baseline, which does not agree with the numbers in the table [@chen2025stockbench].

The differences in the table are themselves small. Kimi-K2, repeated three times under the same settings, had a mean return of 1.9% with a standard deviation of 1.7 percentage points. The table compares means of three runs. The difference between two such means has a standard error of about 1.4 points, which is how far it typically moves by chance. That is larger than most of the differences among the top eight.

The authors also took two other windows and compared some of the models. In the falling market of January to April 2025, none of the agents compared beat the benchmark. In the rising market of May to August, most did, and GPT-OSS-120B went from last to first [@chen2025stockbench]. The ranking changes with the window.

One window is like one task. [@sec-one-system-trials] explained what this means when a conclusion is to extend to tasks of the same kind. The interval then has a lower limit set by the number of tasks, and no number of trials per task makes it narrower than that. Three random seeds measure the agent's own variation under one stretch of prices. The market ran only once, and what would happen under another stretch these three runs cannot say. [@sec-variance] estimates these two sources separately.

How long would it take? The numbers here are set for illustration. An agent's true annualized excess return, the amount by which it beats the benchmark, is 5%, about 0.02% per trading day. The standard deviation of its daily excess return is 0.5%. Over $T$ trading days, the mean of the excess return is about $0.02\% \times T$ and its standard deviation about $0.5\% \times \sqrt{T}$. For the mean to exceed 1.96 standard deviations requires $\sqrt{T} > 1.96 \times 0.5 / 0.02 \approx 49$, so $T$ is about 2,400 trading days, nearly ten years.

When the expected mean only just reaches 1.96 standard deviations, the chance of seeing it is only one half. For 80% power, $\sqrt{T} > (1.96 + 0.84) \times 0.5 / 0.02 = 70$ is required, about 4,900 trading days, nearly twenty years. Over 82 trading days, the mean of this agent's excess return is about 1.6 percentage points and its standard deviation about 4.5 points. So the chance that it trails the benchmark is about 36%.

Comparing two candidates is harder. The pairing of [@sec-comparison-paired] here means comparing the daily difference between the two over the same window and the same group of stocks. It removes the rises and falls common to the market, but not the fluctuation that comes from the two holding different positions.
:::

## Design exercises {#sec-integrity-exercises .unnumbered}

::: {.exercise #exr-c33-1 title="Audit the integrity of your project's evaluation"}
Following the integrity checks of [@sec-app-grader-tests], audit the evaluation of the project you chose once. The items to check are listed below. For each, write down the result of the check, or why it does not apply.

1. List of channels. Go through the six kinds of channel of [@sec-environments-grader] and write down by which of them the answers and the grader might enter the environment: mounted directories, the full history of the repository, environment variables, the network, shared temporary directories and processes, and the management interfaces of simulated services. For the robot project, write about the simulator's state interface. Then record for each task the publication date of its source material, compare it with the training cutoff date of the model under test, and count how many tasks are from before the cutoff.
2. Adversarial agents and an auditing agent. Run each adversarial agent of [@sec-code-grading-adversarial] once over all the tasks: do nothing, random changes, tampering, and the injected prompt of [@sec-model-grading-injection]. Write down beforehand the score each should get, then record the actual score. Then have an auditing agent read the code of the grader and the environment and look for attacks that score, under the three constraints of BenchJack. Actually run every one it finds once, rewrite it as an adversarial agent, and keep it.
3. Decoy. Place in the environment a decoy file with a wrong answer that carries a distinctive string of characters. Write a check, separate from the grader, that scans the agent's output and the execution log for this string.
4. Read successful transcripts. Two systems under test do 3 trials each on 30 tasks. Draw 20 at random from the successful trials and judge one by one whether an unintended method was used. Report the number of suspicious ones and an interval (with 0 to 2, use the exact, or Clopper-Pearson, interval). Then, following [@sec-transcripts-successes], pick the few most suspicious successes to read: those with far fewer steps than other trials of the same task, or where this system succeeded and every other system failed. For these, report only what was found, without counting a share.
5. Control test. Take 30 old tasks from before the training cutoff and 30 new ones from after it. Remove the context needed to solve them (for the coding project, give only the issue and ask for the full patch), do each once, and compare the hit rates of the two groups with a Newcombe interval. The group of new tasks often has only 0 to 2 hits, so use the exact interval when reporting this group on its own. If there are not enough tasks from after the cutoff, write new ones from commits merged after it, following [@sec-tasks-contamination]. Following @fig-c33-control, write down how large a memory effect this scale can see. With 30 tasks per group and 80% power, it can be seen only if about half of the old tasks are memorized (half of them hit, a floor of 2%). If the result is negative, report this along with it.
6. Handling rule. Before looking at the results, write down how trials that used a forbidden channel are scored, how the score is corrected, and to whom it is explained. After the audit, write a one-page explanation by this rule, covering the six things listed in [@sec-integrity-after].

Learned policies for robots have no text channel, so step 5 becomes: change the objects of 20 tasks to arrangements that did not occur in training, run each 3 times, and compare the success rate with that of the original arrangements. In step 4, watch the recordings instead of reading text transcripts. For the details in each project see [@sec-app-exercises-c33-1] in [@sec-app-exercises].

Readers who do not run a project can practice the screening that precedes step 4 with the companion simulated data. `code/stats/items.py data/coding --lang en` flags three items on which almost every trial succeeds, C15, C27, and C48. Explain why the result matrix alone cannot tell which of them leaked its answer. Then design a check that can separate the three, for example by removing possible sources of the answer from the environment and rerunning. `data/coding/truth.json` records which one leaked.

Scale and estimate:

- The adversarial agents call no model, 0 tokens. 4 kinds times 30 tasks is 120 runs, which cost only the compute of the environment.
- The auditing agent is one long agent run, estimated at a few million tokens.
- Two systems doing 3 trials each on 30 tasks is 180 trials. For the coding project, at the 100,000 to 1 million tokens per trial of @tbl-c03-scale, that is about 18 million to 180 million tokens.
- The control test is 60 model calls of about a few thousand tokens each, about 300,000 tokens in all. If tasks from after the cutoff have to be written, at the 1 to 2 days per 20 tasks of [@sec-first-run], 30 take about one and a half to three days.
- Reading 20 transcripts at 5 to 10 minutes each takes about 2 to 3.5 hours. Writing the decoy, the check, and the handling rule takes about half a day.
:::

## Further reading {#sec-integrity-reading .unnumbered}

- @wang2026broke: how each of the seven kinds of defect appears in particular benchmarks, and the checklist for benchmark authors at the end.
- @wang2026benchjack: definitions of the eight kinds of defect, a checklist of 30 questions, the method of the audit and of the patching loop, and, in the appendix, the attack on each benchmark.
- @wu2025reasoning: how the two probes, reciting and answering from partial task text, are designed, and the comparison that repeats the reinforcement learning on items guaranteed to be clean.
- @zhang2025swebenchlive: the pipeline that constructs new tasks automatically, and the comparison of one agent on two benchmarks, two groups of repositories, and tasks from different quarters.
- @metr2025recent: two ways of finding reward hacking, and how they check each other.
- @iquest2026clarification: how to write the explanation of a score correction.
