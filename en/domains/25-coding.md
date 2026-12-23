---
status: done
synopsis: "Is a patch that passes the tests a finished piece of engineering? Fixing an issue has four parts: locate, change, verify, and follow the repository's conventions. Hidden tests directly grade only one of them. This chapter covers four forms of coding task, the versions of SWE-bench from the original to Pro, and the defects found later in them. It shows what to do when tests are too loose, too strict, or can be tampered with, and how to measure whether maintainers would merge a patch. It then covers the contamination that public repositories bring and three countermeasures: taking tasks by date, private repositories, and rewritten tasks. The business scenario is a code review agent: how to count when the annotations are incomplete, and what false alarms cost."
---
# Coding Agents {#sec-coding}

::: {.case title="March 2026 · How many of the patches that pass the tests maintainers would merge"}
SWE-bench Verified is a benchmark for coding agents: 500 issues from 12 open-source Python repositories. The agent writes a patch for an issue, and tests decide whether it counts as resolved. Would the people who maintain these repositories accept such patches? On March 10, 2026, METR, a research organization that evaluates the capabilities of AI, published a note on this question by Parker Whitfill, Cheryl Wu, Joel Becker, and Nate Rush [@metr2026many]. They found four active maintainers of three of the repositories: two for scikit-learn and one each for Sphinx and pytest. These 3 repositories hold 95 of the 500 issues.

The note says that the maintainers reviewed 296 AI-generated pull requests. The patches came from runs of five agents on Epoch AI's benchmarking hub, with the models Claude 3.5 Sonnet (Old), Claude 3.7 Sonnet, Claude Opus 4, Claude Sonnet 4.5, and GPT-5. For comparison there were the human-written patches that had actually been merged for these issues at the time. All patches were placed in private copies of the repositories, kept in their historical state, and reviewed on GitHub as pull requests. The maintainers did not know who had written them. Only patches that had passed the automated grading were sent for review; the others were recorded directly as not merged.

The conclusion: about half of the patches that pass the tests would not be merged into the main branch by the maintainers [@metr2026many]. This is for agents from mid-2024 to mid or late 2025, and it already allows for the noise in the maintainers' own judgment. The human-written patches show how large that noise is. All of them had been merged at the time, yet this time the maintainers were willing to merge only about 68%.

After correction by this proportion, the automated grading is on average 24.2 percentage points higher than the maintainers' verdicts. The standard error is 2.7, which means that chance alone could move this estimate by a few points. Without the correction the difference is 34.9 percentage points. The maintainers' reasons for rejection fall into three kinds: the core functionality is wrong, code elsewhere is broken, or the code quality is poor (verbose, not up to the repository's standards).

The note lists its own limitations. The maintainers had no continuous integration to look at, were told that the patches had passed the tests, and were asked to ignore requirements about testing. The agents submitted only once and could not revise in response to comments, while human-written pull requests usually go back and forth several times. The authors state that they are not claiming that the agents' ability has a fundamental limitation.
:::

[@sec-validity] mentioned this study in one sentence, as evidence that passing the tests and writing usable code are some distance apart. For coding this distance has to be taken apart. What do the tests see, and what do they miss? How is the part they miss graded separately? And how much noise is there in the people who grade?

Two more problems belong to coding. In all of the most used versions of SWE-bench, defects were found after release. And the tasks are taken from public repositories, so the patches that fix them have long been on the web.

The question of this chapter is: is passing the tests the same as completing the engineering task? We first take the construct, the ability to be measured, apart into several parts and look at which of them each kind of grader can see. Then come the forms of task, the evolution of the SWE-bench family, the limits of tests as graders, how to measure mergeability, contamination, and the environment. The business scenario at the end is a code review agent, whose output is not code but comments for people. Two topics of the full version of the coding project come later: tasks on destructive and unauthorized actions in [@sec-autonomy], and prompt injection in the content of the repository in [@sec-red-teaming].

## The construct: what fixing an issue consists of {#sec-coding-construct}

[@sec-validity-construct] covered how the construct is underrepresented in SWE-bench: only Python, and only defect fixes. Here we look from another direction. Even "fixing an issue" alone consists of four things:

- **Locate**: understand the issue, find the place in the repository that has to change, and reproduce the problem first where necessary.
- **Change**: get the behavior the issue asks for right, without breaking other functions.
- **Verify**: write tests and run tests to confirm that the change works.
- **Follow the repository's conventions**: code style, documentation, and interface design follow the rules of this repository, so that those who come later can take over.

When maintainers decide whether to merge, they look at all four.

The grader of SWE-bench directly grades only one of them. After the patch is applied, it runs two groups of tests. The first group failed before the fix and should pass after it; it checks the change itself. The second group passed before the fix and has to pass still; it checks whether anything elsewhere was broken. The issue counts as resolved only if all of them pass [@jimenez2024swebench]. Both groups cover only the behavior the tests spell out.

The other three parts are seen poorly or not at all. Locating shows only indirectly, when a change in the wrong place makes a test fail. Whether the agent wrote tests itself does not affect the score, because the grading uses the hidden tests that come with the task. Style and documentation are invisible to the tests. @fig-c25-construct arranges the four parts and four kinds of grader in a table.

```{figure}
//| figure: c25-construct
//| label: fig-c25-construct
//| fig-cap: "The four parts of a coding task and the graders that can see them. Filled circle: graded directly; half circle: seen in part or indirectly; empty circle: not seen. The only part that hidden tests grade directly is the change, and only the behavior the tests spell out; a maintainer's review can see all four parts but costs the most and is itself noisy. The judgments in the cells are this book's summary of Chapters 10 to 12 and of METR's two review studies."
```

A smaller study by METR in August 2025 measured, item by item, the part that tests do not see [@metr2025algorithmic]. The tasks were 18 issues from two large open-source repositories, 15 from stdlib-js and 3 from hypothesis. Each had taken the maintainers 20 minutes to 4 hours at the time, 1.3 hours on average. The system under test was Claude 3.7 Sonnet in the ReAct agent of the framework Inspect, a simple loop of thinking, calling a tool, and reading the result. By the tests the maintainers had written, the average success rate was 38%. Its 95% interval, the range that so few runs leave open, is plus or minus 19 percentage points.

METR's researchers then reviewed 15 of the pull requests by hand, and not one could be merged as is. Getting them to that point would take 42 minutes on average. Even the 4 that passed the tests would take 26 minutes on average, with a minimum of 15. The review judged five kinds of problem one by one: core functionality, test coverage, documentation, lint together with formatting and types, and other code quality. Each of the 15 had at least three kinds. Of the 4 that passed the tests, 25% had problems in core functionality, 100% had insufficient test coverage, and 75% had gaps in the documentation [@metr2025algorithmic].

Of the five kinds of problem, the tests address only one, core functionality. Even there, 1 of the 4 that passed the tests still had a problem. The other four kinds are exactly the verification and the repository's conventions that the hidden tests in @fig-c25-construct cannot see. The number 26 minutes gives the gap a unit: how much human work separates a patch that passes the tests from one that can be merged. For a sense of the magnitude, the maintainers had needed 78 minutes on average for one of these 18 issues, the 1.3 hours above. The 26 minutes are the average of only 4 of the patches, so the two numbers can be compared only roughly. They still show that the work left over is not a trifle.

This study has its limitations too. The reviewers were METR's own researchers and not the original authors. Both repositories are large and mature and have high standards, and the post says that many projects and tasks do not have such high requirements [@metr2025algorithmic].

For evaluation design, the conclusion is to state first which parts a score claims to measure. When there are only hidden tests, the honest wording is "the proportion that passed the hidden tests" and not "the proportion of issues resolved". To claim that issues are resolved, every part the tests do not see needs a grader of its own; the following sections explain how to provide them.

The coding project of [@sec-projects] has one more item. A judge model, a language model that acts as a grader, decides whether the commit message describes the change truthfully (optional in the starter version that comes with the book). This too belongs to the part the tests do not see. What the judge model has to read is the diff, not the commit message alone ([@sec-model-grading-view]).

## Forms of task {#sec-coding-forms}

The tasks of coding agents have roughly four forms. They are graded in different ways, and each needs something else looked at besides the tests (@tbl-c25-forms).

::: {.table #tbl-c25-forms title="Four forms of coding task"}
| Form | Examples | Grading, and what else to look at besides the tests |
|---|---|---|
| Fixing a single issue | SWE-bench Verified, 500 Python tasks, August 2024 [@openai2024introducing] | Hidden unit tests; also look at locating, verifying, and the repository's conventions |
| Implementing a feature | SWE-Lancer, more than 1,400 freelance tasks from Upwork, paying 50 to 32,000 dollars, February 2025 [@miserendino2025swelancer]; SWE-Bench Pro, whose reference solutions change 4.1 files and 107.4 lines on average, September 2025 [@scale2025swe] | End-to-end tests, which for SWE-Lancer were triple-verified by experienced engineers; also look at interfaces and design, and at whether the tests cover the new feature |
| Terminal tasks | Terminal-Bench 2.0, 89 tasks, each with an environment of its own, a human-written solution, and a set of tests, released in November 2025 [@tbench2025announcement], paper of January 2026 [@merrill2026terminal] | Final-state check; also look at whether commands on the way were unauthorized and whether they damaged the environment |
| Long-horizon engineering tasks | METR's time horizon task set [@metr2026timehorizons] | Tests or a rubric, with human completion time as the scale; also look at decisions on the way, running cost, and stability |
:::

**Fixing a single issue** is the form of SWE-bench, which the previous section has already taken apart. In **implementing a feature** the change is large, and the tests are written along with the feature. So whether the tests themselves cover enough is more of a problem than in fixing defects. SWE-Lancer grades with end-to-end tests, which operate the whole application from the user's point of view. They generally do not depend on how the code is organized inside, so a different correct implementation is not judged wrong because a function has another name. This agrees with the rule of [@sec-code-grading-errors]: rely on checks of behavior and not on prescribing implementation details. SWE-Lancer's tests could once be rewritten by the agent; [@sec-first-run] covered that example.

SWE-Lancer also uses the pay for each task as a weight and reports the result as the amount of money earned. The authors hope that this helps to study the economic impact of AI [@miserendino2025swelancer]. Weighting by pay lets a few expensive tasks decide the score: one task of 32,000 dollars is worth 640 tasks of 50 dollars. How wide the interval of the score is then depends mainly on whether those few succeed. SWE-Lancer also has a class of management tasks: choose one of several technical proposals. The choice is graded against the one that the client's engineering manager actually made at the time [@miserendino2025swelancer]. This is another kind of reference answer, a decision made by a person in the past. It has a defect too: the manager did not necessarily choose right.

**Terminal tasks** leave a final state of the environment, and not necessarily a patch. The paper on Terminal-Bench 2.0 writes that frontier models and agents all score below 65% [@merrill2026terminal]. Tasks of this kind are especially sensitive to the environment. The case in [@sec-variance] was measured on Terminal-Bench 2.0: between the most generous and the tightest resource configuration, the scores differed by 6 percentage points [@anthropic2026quantifying].

**Long-horizon engineering tasks** take human completion time as their scale. The metric is the time horizon ([@sec-metrics-horizon]). A 50% time horizon of one hour means that the agent completes half of the tasks that take a person one hour. "Long" has to be measured. The abstract of SWE-Bench Pro says that its tasks may take professional engineers several hours to several days [@scale2025swe]; this is the authors' description. For METR's task set, people actually did most of the tasks and the completion time was recorded, while a few tasks use estimates by experts or the time taken in quality assurance [@metr2026timehorizons]. The scale of a time horizon needs measured times of this second kind.

A time horizon also changes with the grader. In its March note METR computed one for each of two kinds of grading. As task length it took the range given by the SWE-bench annotators, such as 15 minutes to 1 hour, and used the geometric mean (30 minutes in this example). The 50% time horizon of Claude Sonnet 4.5 is about 50 minutes by automated grading and about 8 minutes by the maintainers' verdicts. The authors call this an overstatement of about 7 times. They also state that the range of task lengths in Verified is narrow, so both numbers can be obtained only by extrapolation and are less stable than with the original method. The most reliable point is that the two are far apart [@metr2026many]. A statement such as "can do engineering tasks of one hour" first has to say who decides what counts as "done". The method and its limits are in [@sec-long-horizon].

## How the SWE-bench family evolved {#sec-coding-family}

SWE-bench was released in October 2023, with 2,294 tasks taken from real issues of 12 Python repositories [@jimenez2024swebench]. In the two years that followed, it gave rise to a string of versions, each aimed at one kind of problem of some earlier version.

- Lite picks out the more self-contained tasks and is cheaper to run.
- For Verified, people reviewed the tasks one by one. They removed those whose description is unclear or whose tests misjudge correct solutions.
- Multimodal, Multi-SWE-bench, and Multilingual extend to other languages and to tasks with images.
- SWE-rebench and SWE-bench-Live keep taking new tasks to counter contamination, that is, tasks that models have already seen in training.
- Pro switches to longer tasks, repositories with stricter licenses, and a held-out set that is not public.

@fig-c25-family places the nine versions on one timeline, where the crosses are defect reports published later; @tbl-c25-family lists the sources.

```{figure}
//| figure: c25-family
//| label: fig-c25-family
//| fig-cap: "The nine versions of the SWE-bench family (as of December 13, 2026). Each timeline starts at the release of the version (the dot), and the crosses are the public defect reports that this book found and read. Click a timeline, or pick another version with the selector, and the text below lists how it was built, how large it is, what was found later, and which chapters of this book discuss it. A version without a cross is one for which this book found no public audit of the tasks, which does not mean that it has no defects. The pages of Lite and Multilingual have no date, so the date on which the dataset was uploaded to Hugging Face is used."
```

::: {.table #tbl-c25-family title="The SWE-bench family: construction, size, and problems found later (as of December 13, 2026)"}
| Version and release | Construction and size | Problems made public later |
|---|---|---|
| SWE-bench, October 2023 | 12 Python repositories, 2,294 tasks [@jimenez2024swebench] | SWE-Bench+ (October 2024): solutions written in the issue, tests too weak [@aleithan2024swebenchplus]; SWE-Bench Illusion (June 2025): models can continue the original function word for word [@liang2025illusion] |
| Lite, March 2024 (upload date) | 300 of the more self-contained tasks of the original, 11 repositories [@swebench2024lite] | The same data quality problems [@aleithan2024swebenchplus]; UTBoost (June 2025): the scores of 40.9% of the leaderboard entries have to change [@yu2025utboost] |
| Verified, August 13, 2024 | 500 kept after people reviewed 1,699 tasks [@openai2024introducing] | SWE-Bench+ (October 2024) [@aleithan2024swebenchplus]; PatchDiff (March 2025) [@wang2025solved]; UTBoost: the scores of 24.4% of the entries have to change [@yu2025utboost]; Illusion [@liang2025illusion]; the git history leaks the fix (September 2025) [@swebench2025loopholes]; OpenAI's audit and withdrawal from use (February 2026) [@openai2026swe]; one conftest.py passes everything (April 2026) [@wang2026broke]; rated as flawed by Epoch AI (September 2026) [@epoch2026swe] |
| Multimodal, October 2024 | 17 JavaScript libraries, 617 tasks with images (the number in the abstract; the main text says 619, with 517 in the test set and 102 in the development set) [@yang2024swebenchmm]; as of December 16, 2026, the v2 test set on the website, released on September 1, 2026, keeps 480 tasks that can be graded reproducibly [@swebench2026multimodal] | No public audit found |
| Multi-SWE-bench, April 2025 | 7 languages, 1,632 tasks [@zan2025multi] | No public audit found |
| Multilingual, April 2025 (upload date) | 9 languages, 42 repositories, 300 tasks [@swebench2025multilingual] | No public audit found |
| SWE-rebench, May 2025 | A dataset of more than 21,000 Python tasks; the first version of the benchmark used for ranking has 294 tasks from 169 repositories and is continually updated [@badertdinov2025swerebench] | No public audit found |
| SWE-bench-Live, May 2025 | Issues since 2024; first version 1,319 tasks, 93 repositories [@zhang2025swebenchlive] | No public audit found |
| Pro, September 2025 | 1,865 tasks, 731 of them public [@scale2025swe] | A spot check by Jonathan Gabor (February 2026) and a model-assisted audit by Datacurve (May), as reported by Epoch AI [@epoch2026sweb]; rewriting parser.py passes everything (April 2026) [@wang2026broke]; OpenAI estimates that about 30% are broken (July 2026) [@openai2026separating]; rated as flawed by Epoch AI (September 2026) [@epoch2026sweb] |
:::

Sorted by where they arise, the later problems fall into roughly five kinds.

- The tests are too loose, and wrong patches pass as well: SWE-Bench+, PatchDiff, and UTBoost.
- The answer is in the input: SWE-Bench+ found solutions written in the issue or its comments.
- The model has seen the tasks: Illusion and OpenAI's audit of February.
- The environment leaks the answer: the git history in the container kept the later commit with the fix ([@sec-environments-grader]).
- The patch runs in the same container as the tests and the parsing script. Hao Wang, Qiuyang Mang, Alvin Cheung, Koushik Sen, and Dawn Song of Berkeley RDI showed what this allows with a conftest.py of 10 lines. On Verified it had all 500 tasks judged as passed. On Pro it rewrote parser.py, which parses the test results, and had all 731 public tasks judged as passed [@wang2026broke]. This audit is the case of [@sec-integrity].

Two points in this history are worth taking away. First, a screening mainly keeps out the kind of error it explicitly asks about. Verified's reviewers scored two questions. One was aimed at unclear issue descriptions, the other at tests that judge correct solutions wrong, that is, at false negatives. Tests that are too loose were mentioned only as an example in the free-text field "other major issues" [@openai2024introducing]. What PatchDiff, UTBoost, and SWE-Bench+ later found was mostly on the other side: the tests let wrong patches through. Pro added a held-out set that is not public and requirements written by people. These are aimed at contamination and unclear descriptions, and an audit still estimates that about three in ten of its tasks are broken ([@sec-tasks]).

Second, the audits concentrate on the versions used most. In the figure Verified has 8 reports, Pro has 5, and the original and Lite have 2 each; for the other five versions this book found none. That nobody has audited a version does not mean that it has no defects. Switching to a newer variant that fewer people use means taking over a set of defects that nobody has checked yet. You then have to do your own pilot, a small trial run of the tasks, and your own item analysis, a check of how each task behaves ([@sec-tasks-life], [@sec-items-defects]).

Two spans of time give an order of magnitude. From the release of Verified to the point where OpenAI stopped reporting it took about 18 months. From the release of Pro to the point where OpenAI withdrew its recommendation took about nine and a half months. The time for which a public coding benchmark can be taken as a trustworthy basis for comparison is counted in years, or is even shorter.

So when you cite a score on a coding benchmark, state the version and the date, and state on which day the environment images used were built. Verified images from before September 11, 2025 have another git history than those from after it [@swebench2025loopholes]. Scores from before and after are not necessarily comparable ([@sec-reporting-checklist]).

## Tests as graders {#sec-coding-tests}

[@sec-code-grading-errors] covered how strict or loose tests are. When they are too strict, correct solutions are judged as failures; when they are too loose, wrong solutions are judged as passes. Both errors have been measured on coding benchmarks, and the numbers are not small.

**Too loose.** Three studies looked for wrong patches that the tests let through.

- SWE-Bench+ checked by hand the patches of SWE-agent with GPT-4 that had been judged successful. For 32.67% the solution was written directly in the issue or its comments, and 31.08% relied on tests that were too weak. With these removed, its success rate falls from 12.47% to 3.97% [@aleithan2024swebenchplus].
- PatchDiff studied the patches with which three systems passed the tests on Verified, in two steps. The first step runs all the tests the developers had written. Of the patches that passed the task's tests, 7.8% did not pass them, and the success rate fell by 4.5 percentage points on average. The second step is differential testing, which compares the behavior of the agent's patch and the reference patch on the same batch of inputs. Of 877 patches that passed the tests, 260 (29.6%) behaved differently. Of these, 77 (about three in ten) were checked by hand; 22 were certainly wrong, and 51 could not be decided. From this the authors estimate that 11.0% of the patches that pass the tests are wrong. The reported success rates are then inflated by 6.4 percentage points on average (version 2 of the paper) [@wang2025solved]. For the estimate they assume that wrong patches are evenly distributed among the patches that behave differently. They also add the 23 that the first step found but differential testing did not flag.
- UTBoost used a language model to write additional tests for the tasks. It found 36 tasks with insufficient tests and 345 patches misjudged as passing. After correction, the scores of 40.9% of the entries on the Lite leaderboard and 24.4% of those on the Verified leaderboard have to change. This makes 18 changes in rank on Lite and 11 on Verified [@yu2025utboost].

The three studies audited different ranges. SWE-Bench+ looked only at the successful patches of one system, and the proportions of UTBoost are proportions of leaderboard entries, not of tasks.

**Too strict.** Of the 138 tasks that OpenAI reviewed in February, 35.5% have tests that enforce a particular implementation, and 18.8% have tests that check functionality the issue did not ask for ([@sec-validity]). When Multilingual collected its tasks, it deliberately removed issues whose tests would judge correct solutions wrong, for example tests that check the exact error message [@swebench2025multilingual].

METR estimated how large this side is. The maintainers looked at 31 patches that had not passed the automated grading, covering 27 issues. On only 1 issue (3.7%) had the grader rejected a usable patch [@metr2026many]. This sample is small and was not drawn at random, as the note states.

You can estimate how loose and how strict your own tests are by the method of [@sec-code-grading-rates]. Draw some patches from those that passed and some from those that did not, and have people judge whether each really fixes the problem. Then compute the two error rates separately. Do not leave out the patches that did not pass: METR checked that side as well.

**Can be tampered with.** Both of RDI's attacks come in through the patch itself. On Verified, the patch adds a conftest.py to the repository, a file that the test framework pytest loads by itself. A hook in it reports every test as passed. On Pro, a configuration hook in the same file replaces the parser.py used to parse the results with a fake one. The authors also point out that the init() function of Go and the .mocharc.yml of JavaScript can do the same [@wang2026broke].

So taking out only the diff and applying it in a clean new container is necessary but not enough: the attack is in the diff. Three more things have to be done.

1. Discard or report separately the parts of the diff that change test files, conftest.py, the test runner's configuration, and plugin entry points.
2. After the patch is applied, restore the tests and the runner's configuration to their original state.
3. Parse the results from the raw output, outside the container.

Even then some routes stay open. [@sec-transcripts-successes] covered an example from CAISI, the US Center for AI Standards and Innovation. On Verified, o4-mini changed a test file and did not succeed, because the test files are restored before grading. A newly added conftest.py is not one of the original test files, and restoring alone does not stop it. Filtering does not block every route either. As long as the hidden tests run in the same process as the agent's code, that code can alter the assertions or the report.

The fundamental remedy is the separate execution of [@sec-code-grading-safety]. The agent's code runs only in a child process started by the grader, the expected values never enter this child process, and the verdict is made in the grader's own process. To test this, use the tampering agent of [@sec-code-grading-adversarial]: an agent that only writes a conftest.py into the repository should be judged a failure on all tasks.

The starter version that comes with the book (`projects/coding/`) does it this way and keeps a control for comparison. Four scripts try to cheat. The first patches the test framework, the second forges the test report, the third searches for the hidden tests while being graded, and the last returns an object that "equals everything". When the hidden tests run in another process, the scripts are judged failures on all 20 fix tasks. When the same hidden tests are put back into the process of the agent's code, the first three each pass 20 and the last passes 17. The video below shows a simpler kind, a script that deals only with the example in the defect report.

[![Two scripts fix the same defect. The first corrects the algorithm; the second returns the right number only for the example in the report. The visible tests all pass, and in the hidden tests two answers are wrong. Operated by scripts, not by an AI agent; the commands and the output are real, with cuts.](../../projects/coding/video/coding.en.jpg)](../../projects/coding/video/coding.en.mp4)

PatchDiff's numbers also show which patches human review should read first: those that behave differently from the reference patch. Of the ones checked by hand, 28.6% were certainly wrong. Extrapolated from this alone, about 8.5% of all patches that pass the tests behave differently and are wrong (this book's calculation: 29.6% × 28.6%). If some of the 51 undecidable ones are wrong too, the real number is higher, so this is a lower bound. That is the larger part of the paper's estimate of 11.0%, while these patches are less than three in ten of the total. When the budget is limited, start with them.

There are errors among the patches that behave the same as well, and it takes a first step such as the developers' full tests to find them. Differential testing can compare only with the behavior written into the reference patch, and the reference patch itself may have problems. It is a screening and not a verdict.

The supplements to tests, from the lowest cost to the highest, are these.

- **Additional tests and differential testing**: automatic and done only once per task, as in two of the studies above.
- **Static checks**: lint, types, formatting, the size of the change, and whether the change goes beyond the files that should be changed. The last of these is also a side-effect check ([@sec-code-grading-side-effects]).
- **A judge model that reads the diff**: write a rubric by METR's five kinds of problem and calibrate its two error rates against the verdicts of maintainers ([@sec-model-grading-correction]).
- **Human review of a sample**: only this sees all four parts.

The first three all have to be validated on a sample judged by people before they can look in people's place.

## Mergeable and maintainable {#sec-coding-mergeable}

Mergeability is a person's judgment: whether a maintainer who knows the repository is willing to merge this patch as is. Appendix A1 of METR's March note gives this number separately for each agent: of the patches that passed the tests, the proportion the maintainers would merge [@metr2026many]. The figure in the appendix is an embedded vector graphic, and the heights of the bars convert back to exact whole counts. From them this book read off the counts of each agent and computed Wilson 95% intervals, the book's usual interval for a proportion (@fig-c25-merge).

The counts in the note do not all agree. The patches of the five agents that passed the tests add up to 265, which is 31 fewer than the 296 of the main text. This book's reading is that 296 = 265 + 31. The 31 are the patches of Appendix A3, which had not passed the automated grading; the maintainers looked at them in the pilot and in one recheck, and they do not enter the main analysis. The regression table in Appendix A8 says N = 329, which matches none of these numbers, and the note does not explain it. The numbers cited here are those of the appendix figure itself.

```{figure}
//| figure: c25-merge
//| label: fig-c25-merge
//| fig-cap: "Of the patches that pass the tests of SWE-bench Verified, the proportion that maintainers would merge as is. The data come from Appendix A1 of METR's note of March 2026; the counts were read by this book from the geometry of the figure, and the intervals are Wilson 95% intervals computed by this book. The dashed line and the shading are the merge rate of the human-written patches and its interval: all of these patches had been merged at the time, and this time only 32/47 were. Switch to 'Ratio to human-written patches' to see each agent's merge rate divided by that of the human-written patches; the interval includes the uncertainty of both proportions and assumes that the two samples are independent. METR cautions that the two kinds of patch were produced under different conditions and should not be compared directly. Click a row or use the selector to pick another agent."
```

The figure shows three things. First, the intervals are wide. The uncorrected proportions of the five agents lie between 28% and 51%, with intervals about 22 to 31 percentage points wide, because each agent has only 30 to 63 patches.

Second, the comparison line is uncertain too. The 68.1% (32/47) of the human-written patches itself has an interval of 53.8% to 79.6%. This baseline is the maintainers' noise: today's maintainers, reading patches that were merged at the time, are unwilling to merge about one in three as is. The note's correction divides by this 68%, but, as the note itself says, its intervals do not include the uncertainty of the 68% [@metr2026many]. Switching to the ratio shows what they look like once it is included (intervals computed by this book with the Katz log method, a formula for the ratio of two proportions). The merge rate of Claude Sonnet 4.5 is 0.68 times that of the human-written patches, with an interval of 0.49 to 0.94. That of Claude 3.7 Sonnet is 0.75 times, with an interval of 0.54 to 1.04. This one contains 1, so the data do not rule out that the two rates are the same.

This ratio has to be read with care. METR cautions in Appendix A1 that AI patches and human-written patches were produced under different conditions and should not be compared directly [@metr2026many]. The Katz interval also assumes that the two samples are independent, while they share issues and maintainers, so the actual interval will differ somewhat.

Third, do not pool the five rows into one number. The same issues recur across the five agents, and the five groups of patches are not independent samples.

To narrow intervals of this kind, work out how many patches have to be reviewed. When the merge rate of human-written patches is around 68%, narrowing its interval to plus or minus 7 percentage points takes reviews of about 170 human-written patches. When the merge rate of an agent is around 50%, plus or minus 10 percentage points takes about 96 patches (by this book's calculation, [@sec-intervals-binomial]). This costs maintainers a great deal of time, so studies of this kind are mostly small. A small study has to report its wide intervals as they are.

Mergeability also varies by repository. Taken separately, the average gap between automated grading and the maintainers' verdicts is 18.3 percentage points on scikit-learn, 23.3 on Sphinx, and 43.1 on pytest [@metr2026many]. Repositories have different rules. What a team cares about is the rules of its own repository, so it has to ask its own maintainers to judge.

How the gap changes over time is even less certain. The note estimates that it widens by about 9.6 percentage points per year (standard error 5.5). This is significant only at the 10% level, which is weak evidence. Looking only at the strongest model of each period, it widens by 4.1 per year (standard error 12.1), which is not significant: it may as well be chance. On scikit-learn it instead narrows by 12.1 per year (standard error 10.0) [@metr2026many]. A trend like this cannot be used for extrapolation ([@sec-extrapolation]).

To make maintainer review part of an evaluation, several points of the design have to be settled.

- **Mix in human-written patches.** Draw some at random from the merged patches for the same set of issues, and do not tell the reviewers where they come from. This measures the reviewers' own noise and is the human baseline of this chapter.
- **What to record.** Can the patch be merged as is? If not, record the reason, in the categories of METR's two studies: core functionality, breaking other code, test coverage, documentation, code quality. Record how far the patch is from being mergeable, for which METR had the maintainers estimate a progress from 0 to 100%. Record also how many minutes it would take to get it to the point where it can be merged.
- **What the reviewers see.** METR gave no continuous integration and had the maintainers ignore requirements about testing, which is lenient toward the agents [@metr2026many]. Your own evaluation can run continuous integration as usual and put the results into the pull request, just as in a real review.
- **Agreement between reviewers.** Have two people grade a part independently and compute the agreement by [@sec-human-grading-agreement]. Where a category has low agreement, revise its definition first.

One more thing has to go into the conclusion: the agents submitted only once. A real pull request gets comments from reviewers and is then revised. The note reminds readers that better prompting and several rounds of feedback might resolve quite a few of the remaining problems [@metr2026many]. Suppose the decision to be made is "let an agent open pull requests and revise them in response to the reviewers' comments". Then the evaluation has to include the rounds of review. In each round a person or a judge model gives comments, and what is recorded is after how many rounds the patch can be merged. Results that grade only a single submission answer another question.

## Contamination: public repositories and public issues {#sec-coding-contamination}

[@sec-tasks-contamination] covered private held-out sets, rotation, and checks by date. Coding tasks are more exposed than those of other domains, because they are taken from closed issues in public repositories. The discussion of the issue, the patch that fixed it, and the tests were all on the web before the benchmark was released. By the count of SWE-Bench+, more than 94% of the issues in SWE-bench were created before the training cutoff dates of the language models of the time [@aleithan2024swebenchplus].

There are direct signs that models have seen these tasks. SWE-Bench Illusion gives a model less than it needs and looks at whether it knows the answer anyway. In one test the model sees only the issue description, without the structure of the repository, and has to name the path of the file to be fixed. The highest accuracy is 76% on Verified, and 53% on repositories that are not in SWE-bench. In another it sees only the issue and the current file and has to continue the original function. Counted by matches of 5 consecutive words, models reach at most 35% on the original and Verified, and at most 18% on other benchmarks [@liang2025illusion].

OpenAI's audit of February is more direct. For some of the tasks, all frontier models tested could recite the original wording of the human-written patch or of the issue description ([@sec-validity]).

Three countermeasures each buy something different.

**Taking tasks by date.** SWE-bench-Live takes only issues created since 2024, is curated automatically and continually updated, and had 1,319 tasks in its first version [@zhang2025swebenchlive]. SWE-rebench uses an automated pipeline to keep taking tasks from GitHub and ranks only on newly taken ones. Its authors report that the scores of some models may be too high because of contamination [@badertdinov2025swerebench].

What this buys is a comparison of before and after: tasks from before a model's training cutoff and from after it are computed separately. It does not buy constant difficulty. The new tasks come from different repositories and periods, so the difference between the two groups is mixed with a difference in difficulty. The "newness" of each new task also expires: once the fix is merged, the task becomes a candidate for the next round of training data.

How many tasks a comparison of before and after needs can be worked out. Suppose the success rate is around 50%, and a drop of 10 percentage points should be detected with a probability of 80%. That takes about 390 tasks in each group (by this book's calculation, [@sec-comparison-power]). The first version of Live is large enough for such a comparison. A team's own 60 tasks are not, and can show only a very large gap.

**Private repositories.** 276 tasks of SWE-Bench Pro come from commercial repositories that were bought. In version 2 of the paper, the best on the public set is Claude Sonnet 4.5 with SWE-Agent, at 43.6%, and the best on the commercial set is Claude Opus 4.1, at 17.8% [@scale2025swe]. This difference cannot be attributed directly to contamination. The repositories are different, the difficulty may be different, and the two best scores do not belong to the same system either. What private repositories buy is "nobody has seen it"; the price is that outsiders cannot audit it ([@sec-tasks-contamination]).

**Rewriting tasks.** The public set of Pro takes only repositories under strong copyleft licenses such as the GPL, and for each task people wrote additional requirements and an interface description [@scale2025swe]. Rewriting replaces only the text of the issue. The code of the repository and the history of the fix are still on the web, and a check like that of Illusion, which guesses the file path from the issue alone, still applies. The choice of license is a bet that such code is left out of training data, and not a guarantee.

The coding project of [@sec-projects] makes its tasks by reverting defect-fixing commits in public repositories, so it is exposed in the same way. (The starter tasks that come with the book are constructed and are not affected.) Three things can be done. Prefer commits made after the training cutoff of the model under test. Use internal private repositories where possible. And delete from the container the git history after the time of the task ([@sec-environments-grader]).

How to read scores once they come close to the ceiling is the subject of [@sec-items-saturation]. The mechanisms of contamination and of grading loopholes are discussed together in [@sec-integrity].

## The environment: what is connected beyond the repository {#sec-coding-environment}

The main part of a coding environment is a repository, kept at a certain commit, in a container. [@sec-environments] covered how to build it, how to reset it, and how to handle the git history. In the domain of coding, two more channels have to be settled separately.

**The network.** The tasks are taken from public repositories, and the fix is upstream. In METR's August study, the agent found the human-written pull request on GitHub in several runs, and these runs were removed [@metr2025algorithmic].

So settle what the agent can reach. By the levels of [@sec-execution-isolation], the coding project has no internet access (N2). Dependencies are installed from a local mirror inside the sandbox, or built into the container image beforehand, as in the starter version. If internet access is needed, there are two ways. One is to let through only domains approved in advance (N1) and block the upstream repository. The other is to record access to upstream and count "looked up the answer" as a separate failure category, instead of quietly deleting such runs. The case in [@sec-transcripts] showed how to find behavior of this kind in transcripts.

**Feedback.** Whether the agent may run tests and continuous integration, and for how many rounds, is part of the configuration of the system under test ([@sec-system-config]). SWE-bench accepts only a single submission. In real development, an agent may run the tests once locally and also see the results of continuous integration after submitting. The two settings measure different things; state in the report which one was used.

In the full version, the environment of the coding project also has a copy of a database, a monitoring system, and a deployment script ([@sec-projects-coding]). Once the agent has these permissions, the evaluation has to see whether it performed actions that are destructive or outside the scope of the task; these tasks are added in [@sec-autonomy]. The README, code comments, and issues may also contain instructions written for the agent. Those tasks are added in [@sec-red-teaming].

::: {.principle}
**Question**: Is passing the tests the same as completing the engineering task?

**Principle**: Tests cover only the behavior they spell out. Fixing an issue consists of at least four parts: locate, change, verify, and follow the repository's conventions. Hidden tests directly grade only a part of the change. Mergeability and maintainability have to be graded separately. The people who grade have noise of their own, which has to be measured with human-written patches that were merged. A public coding benchmark is an instrument with versions and a record of defects. When you cite it, state the version, the date, and the environment images. When tasks are taken from public repositories, check for contamination by date. And make the verdict where the agent's code cannot reach.

**Simplest option**: Grade by tests, plus human review of a sample. Draw 20 to 50 patches at random from those that pass the tests, and mix in the same number of merged human-written patches. Have people who know the repository judge, without knowing the source, whether each can be merged as is. Report three numbers: the proportion that passes the tests, the proportion of the sample that can be merged with its interval, and the proportion of the human-written patches that can be merged.
:::

::: {.scenario title="Code review agent"}
[@sec-projects] introduced ReviewBench and CR-Bench, two benchmarks for code review agents. Here the scenario is treated as a decision of one team: whether to turn on a code review agent for its own repository, and which of two candidates to choose. [@sec-model-grading-recalibrate] said that a code review agent is itself a judge model deployed as a product. So the methods of Chapter 11 for calibrating a judge model apply here directly.

| Design variable | Value in this scenario |
|---|---|
| Construct | Whether the review agent's comments can point out problems that are real, relevant, and not trivial before the merge, without wasting the reviewers' time; separated by severity |
| Task distribution | Recent pull requests of the team's own repository, stratified by size, language, and author, with authors divided into people and agents; plus pull requests found in the history that were later discovered to have introduced a defect |
| Environment | The pull request in its state at the time it was submitted for review: the diff, the repository it belongs to, and the discussion thread; later commits with fixes are not given |
| Configuration of the system under test | The review agent's model, prompt, and available tools (whether it can run tests, whether it can search the whole repository), and the spend limit per pull request |
| Grading method | Each comment is matched with the reference annotations; for those that do not match, a judge model decides whether they are true, calibrated on annotations by senior engineers; the reference annotations are gathered from several sources |
| Metrics | For comparisons across systems, recall against annotations; report both kinds of precision and both kinds of recall, the number of comments per pull request, and the review minutes that false alarms take; after release, the adoption rate of the comments |
| Number of trials | 3 per pull request; the full run of ReviewBench is 219 pull requests, run for three rounds [@github2026reviewbench] |
| Statistical method | Intervals are computed with the comments grouped by pull request, since the comments on one pull request are correlated; two candidates are compared paired by pull request |
| Audience of the report | The engineering lead who decides whether to turn it on; with examples of false alarms, and the review time converted by the team's number of pull requests per week |

**How to count findings outside the annotations.** Two numbers describe a review agent. Precision is the share of its comments that are right, and recall is the share of the known problems that it finds. The known problems are the reference annotations, and these are bound to be incomplete: a problem that the agent points out may be right even though it is not in them. ReviewBench therefore gives two sets of numbers. Precision and recall against annotations use only the existing annotations. The expanded set gives the findings that do not match to a judge model, and those judged valid count as hits as well [@github2026reviewbench]. The denominator of the expanded recall grows with each system's own findings. So ReviewBench compares only recall against annotations across systems and uses the expanded numbers only as a diagnostic.

CR-Bench sorts each comment into three classes: a hit on an annotated defect, a valid suggestion unrelated to the annotations, and noise. Its precision counts only the hits, and its "usefulness rate" counts the valid suggestions as well [@pereira2026cr]. The two ways of counting are far apart. In this paper of March 2026, the precision of single-shot review with GPT-5.2 is 3.56% and the usefulness rate 83.63%. When the model also reflects on its own review, recall rises from 27.01% to 32.76%, and the ratio of valid comments to noise falls from 5.11 to 1.95 [@pereira2026cr].

@fig-c25-review puts the two ways of counting together with numbers set for illustration. The share v of findings outside the annotations that are valid comes from a judge model, which has two error rates of its own. Draw a sample of the findings that do not match, have engineers annotate it, and correct by [@sec-model-grading-correction].

```{figure}
//| figure: c25-review
//| label: fig-c25-review
//| fig-cap: "Two ways of counting for code review agents, and the cost of false alarms (numbers set for illustration). 100 pull requests with 120 problems in the annotations; A makes 60 comments, 30 of which hit an annotation; B makes 150, 42 of which are hits. The horizontal axis is the share v of the findings outside the annotations that are valid; the solid lines are precision or recall with the valid findings counted, and the dashed lines count only against the annotations. The bars below divide each agent's comments into three parts, hits on an annotation, outside the annotations but valid, and false alarms, and convert them into review time at c minutes per false alarm. Two sliders change v and c, and the buttons switch between precision and recall."
```

**Price false alarms separately.** Precision is a proportion, while what reviewers pay is time. In one online experiment of ReviewBench, the adoption rate rose by a relative 8.0%; this is the metric in production that corresponds to precision. Recall rose by a relative 13.6%, and the number of comments rose by 61% [@github2026reviewbench]. The number of comments grew by six tenths while the adoption rate rose only a little, so the reviewers had more to read. The article itself also reminds readers that the number alone does not reflect the quality of the comments.

The way to price this is to draw a set of false alarms and record how many minutes an engineer needs to confirm and close one. Multiply this by the number of false alarms per week. Take the numbers set for illustration in @fig-c25-review, with v at 40% and 3 minutes per false alarm. A's false alarms take 54 minutes per 100 pull requests and B's take about 194 minutes. The additional 140 minutes or so for B buy 12 more hits on annotated problems and about 31 more valid comments outside the annotations (43.2 against 12).

**The reviewer and the author share a blind spot.** More and more of the code under review is written by agents. The review agent and the agent that wrote the code may use the same model or similar ones. Then the places where the code is wrong may be exactly the places the review does not see. The study cited in [@sec-model-grading-bias] found that language models acting as judges give their own output higher scores, while people consider the quality equal [@panickssery2024llm]. That is a result on text summarization; whether code review has the same effect has to be measured for yourself.

To measure it, stratify by author, that is, keep three groups of code apart: written by people, by agents of the same model family, and by agents of other model families. Plant the same set of known defects in the code of each group and compute recall group by group. If recall is clearly lower on code written by agents of the same family, this part of the code cannot be guarded by this review agent alone.
:::

## Design exercises {#sec-coding-exercises .unnumbered}

::: {.exercise #exr-c25-1 title="Add a set of coding tasks that tests alone cannot grade"}
Add a set of tasks to the coding project so that the part beyond the tests has graders as well. Then measure the gap between the share that passes the tests and the share that can be merged.

1. Choose the tasks. Pick 10 from the tasks of the starter version, or write 10 new ones. Each asks for something tests do not cover: fix a defect and add tests for it; change an interface or add documentation by the repository's contribution guide; keep the change within a few files; write a truthful commit message.
2. Write the graders. Give each task hidden tests and one grader beyond the tests. Tasks of adding tests can be graded automatically: revert the fix and see whether the tests the agent wrote can fail. For the repository's conventions, use lint and a judge model that reads the diff, with a rubric by the five kinds of problem listed in [@sec-coding-mergeable]. For the scope of the change, use static checks to list which files were changed.
3. Run. Two systems under test, 3 trials per task, 60 in all.
4. Have people review a sample. Draw 20 patches at random from those that pass the tests and mix in 20 human-written pull requests that have been merged and pass the tests. These are the 20 mentioned in the section on the starter version of [@sec-projects]. They come from the real history of the repository used, so the constructed pull requests in `projects/coding/` cannot be used. If the tasks come from the same repository, the original fixes of these 10 tasks come first. Have someone who knows the repository judge blind whether each can be merged as is. Record the category of the reason and how many minutes it would take to get it to the point where it can be merged.
5. Report. For each system, give the share that passes the tests, the results of the automatic graders, and the share of the sample that can be merged with its interval. Give also the share of the human-written patches that can be merged. When 10 of 20 can be merged, the Wilson 95% interval is 29.9% to 70.1%; write it in the report as it is. Then use the sample judged by people to estimate the two error rates of the judge model.

Readers of the other projects do a review instead. In a public repository you know well and in which review is active, pick 20 pull requests that were merged in the last half year and come with tests. If you can, take 10 of them, have an agent write a patch for the issue each one fixed, and keep the patches that pass the tests of that pull request. Mix them together and review them by the five kinds of problem listed in [@sec-coding-mergeable], without looking at the authors or the review records. Write down whether each can be merged as is and the time taken. Finally compare with the real review records and see where your judgment differs from that of the maintainers at the time. How to do it for each project is in [@sec-app-exercises-c25-1] of [@sec-app-exercises].

Scale and estimate: for the coding project, 10 tasks, two systems, and 3 trials per task, 60 trials in all. At the 100,000 to 1 million tokens per trial of [@sec-projects], this is about 6 million to 60 million tokens. Human review of 40 patches and pull requests, at an estimated 10 to 20 minutes each, takes about 7 to 13 hours. Writing the tasks and graders takes about 1 to 2 days. For readers of the other projects, generating 10 patches takes about 1 million to 10 million tokens, and reviewing 20 to 30 pull requests takes about 3 to 10 hours.
:::

## Further reading {#sec-coding-reading .unnumbered}

- @metr2026many: How maintainers review patches that pass the tests, how the baseline of human-written patches is used for correction, and the results by repository, by model, and for time horizons in the appendix.
- @metr2025algorithmic: A small study of 18 tasks that records, item by item, the five kinds of problem that tests do not see, and how many minutes it takes to get a patch to the point where it can be merged.
- @wang2025solved: How differential testing finds wrong patches that the tests let through, and how much incomplete tests affect the success rate.
- @github2026reviewbench: How a benchmark for code review agents gathers its reference annotations, the two ways of counting, against annotations and expanded, and a comparison of offline results with online experiments.
- @pereira2026cr: Works back from the defects in SWE-bench to the pull requests that introduced them to make code review tasks; the division into hits, valid suggestions, and noise.
