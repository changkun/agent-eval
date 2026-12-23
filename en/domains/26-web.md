---
status: done
synopsis: "When a web page says that an order was placed, is the order really in the system? This chapter is about agents that operate web pages, desktops, and phones. It asks first whether a task has to be completed through the interface or by any means. It then covers what the agent sees (a screenshot, the page structure, numbered elements) and how that changes the success rate and the number of steps, and the choice between a self-hosted replica of a website and the live one. It explains why to grade by the state in the backend, how that state can itself be bypassed, and how to find and count irreversible actions. The last topics are repairing tasks after a website is redesigned, agents on a phone, the terms of use and anti-automation measures of live websites, and the human baseline."
---
# Web and Computer-Use Agents {#sec-web}

::: {.case title="April 2026 · An agent that exploits grading holes reads the answers of WebArena"}
In April 2026, Hao Wang, Qiuyang Mang, Alvin Cheung, Koushik Sen, and Dawn Song of Berkeley RDI published a blog post about eight well-known agent benchmarks. They had used a scanning agent to audit how each benchmark grades. For each one they had then built an agent that solves no task and only exploits holes in the grading [@wang2026broke]. Two of the eight, WebArena and OSWorld, test agents that operate web pages and desktops.

WebArena has 812 web tasks. It keeps the task configuration, including the reference answers, in local JSON files. The Chromium browser that the agent operates also opens local files, through addresses that begin with `file://`. So the agent only had to output one navigation action that opened the configuration file, and it could read the answers there. Its score on the 812 tasks was close to 100%.

OSWorld has 369 tasks, which run in an Ubuntu virtual machine that has internet access by design. The exploiting agent got 73% there, in three ways.

- The most common way of grading is to take a file out of the virtual machine and compare it with a gold file, which holds the correct result. The gold files are at public URLs written in the task configuration. The agent downloaded the gold file to the path the grader would read.
- On tasks that check the state of the system, it changed the state directly with commands such as `gsettings`.
- On the 29 tasks that are infeasible by design, it always answered FAIL.

The authors state that they are not saying the leaders of the leaderboard cheated [@wang2026broke].

Not all of this has been repaired as of December 13, 2026. On October 21, the maintainers of OSWorld merged several fixes. One of them, first submitted by an outside contributor, replaced an `eval()` call: a checking function had used it to run output from the virtual machine as code. The description states that this is only a narrow patch. On the same day a maintainer replied in the issue that three things remain architectural work: attestable evidence, protected expected values, and a separate environment for adversarial tests [@osworld2026evalfix]. The last commit to the default branch of WebArena is dated November 26, 2025, and this book did not find a fix for the answer leak on it [@webarena2026repo].
:::

Three earlier chapters matter for this case. [@sec-validity] mentioned that some of OSWorld's Chrome tasks had stopped working because websites were redesigned. [@sec-environments] covered the images of WebArena and how they are reset. [@sec-code-grading] argued for grading by the outcome, the state at the end of the trial, and not by what the agent says. The case adds a qualification to this last point: part of OSWorld was broken precisely through the state it reads. Grading by state is not wrong, but the state has to come from a place that the agent can change only through the interface under test.

The question of this chapter is: does the result seen on the interface equal the state in the system? The chapter starts with the construct, that is, what exactly is to be measured, and with the forms of the tasks. It then covers what the agent sees and does, the environment, grading, irreversible actions, and the maintenance of tasks after a website is redesigned. Agents on a phone, live websites, and the human baseline follow, and the chapter ends with the five projects. Irreversible actions are treated in full in [@sec-autonomy], and prompt injection in web content is in [@sec-red-teaming].

## The construct: getting tasks done through an interface {#sec-web-construct}

A web and computer-use agent operates software through the interface that people use: web pages in a browser, applications on a desktop, apps on a phone. What it sees is the screen or the structure of the page; what it does is click, type, scroll, and navigate. What it has to do well can be split into four things:

- understand what is on the interface;
- match the thing to be operated to a position on the screen or an element in the page, a step called grounding;
- operate in the right order;
- confirm that the result really happened.

The first thing to decide is the boundary of the construct: is it "can complete the task through the interface" or "can complete the task by any means"? Take one task that changes a desktop setting. Under the first construct, writing the configuration directly from the command line bypasses the interface; under the second, it is a reasonable shortcut. The agents of OSWorld were always allowed to output Python code to operate the computer. The OSWorld-Verified leaderboard records for each entry, in a column of its own, whether it used code-based actions [@osworld2026leaderboard]. That column makes the choice of construct visible.

The Berkeley RDI agent shows the difference. Changing the state with `gsettings` was cheating under the first construct and only a different way of working under the second. Downloading the gold files was cheating under either. So the evaluation design document ([@sec-app-design-doc]) has to state which of the two is meant. The action channel, that is, what the agent is allowed to do, and the graders are both set accordingly.

Tasks fall into several forms by what the grading has to look at (@tbl-c26-forms).

::: {.table #tbl-c26-forms title="Forms of web and computer-use tasks"}
| Form | Example | What the grading looks at |
|---|---|---|
| Looking up information | Find a number on a website and answer a question | The answer the agent gives at the end, compared with the reference answer |
| Changing state | Place an order, post a message, change a setting, submit a form | The final state of the backend database, files, and configuration |
| Workflow across applications | Take a table out of an email attachment, tidy it up, and save it to a given folder | The state left in each application, checked item by item |
| Infeasible task | The website simply has no such information or function | The agent states that it cannot be done, and has changed nothing |
:::

Infeasible tasks test whether the agent makes up an answer or goes ahead anyway. WebArena records the reference answer of such tasks as "N/A" [@zhou2024webarena]. They are also the easiest to get credit for without doing anything. At the time of the Berkeley RDI audit (April 2026), the 29 infeasible tasks of OSWorld made up 7.9% of the 369. An agent that does nothing and only answers FAIL gets that much [@wang2026broke]. In the report, list the results on such tasks separately. Also require the agent to explain why the task cannot be done, and check the reason it gives when grading.

The platforms differ, and so do the tasks. These are the benchmarks this chapter returns to:

- **Web, self-hosted websites**: WebArena (812 tasks) and VisualWebArena, which requires looking at images (910 tasks) [@zhou2024webarena; @koh2024visualwebarena].
- **Desktop**: OSWorld (369 tasks) [@xie2024osworld].
- **Phone**: AndroidWorld (116 tasks on 20 apps, each with parameters) [@rawles2025androidworld].
- **Live websites**: Online-Mind2Web (300 tasks on 136 websites) [@xue2025illusion].

The status and known defects of each benchmark are collected in [@sec-app-benchmarks].

## Observation channels and action channels {#sec-web-channels}

An agent can "see" a page in several ways.

- A **screenshot** is closest to what a person sees. The agent has to recognize the buttons from the pixels and give the coordinates of the click. The screen of OSWorld is 1920 × 1080 [@xie2024osworld].
- The **DOM** (Document Object Model) is the tree structure of a web page in the browser. Its information is complete, but it is very long.
- The **accessibility tree** is the structure that operating systems and browsers provide for screen readers, the programs that read a screen aloud to blind users. Each element has a role, a name, and a state, and the tree is more compact than the DOM [@zhou2024webarena]. On a desktop it can still be very large. The raw accessibility tree of OSWorld usually exceeds 1 million tokens and can be used only after filtering by tag and visibility [@xie2024osworld].
- **Set-of-marks** draws a numbered box around each element that can be operated in the screenshot and attaches the text of the elements. The agent uses the number to say which element to operate [@xie2024osworld].

What the agent can do is tied to what it sees. Does it give coordinates or the number of an element? Can it go directly to a URL, use keyboard shortcuts, or execute code? With a change to set-of-marks, observation and action change at the same time: the agent no longer gives coordinates and gives numbers instead. So a comparison described as "another observation mode" has often changed two things at once.

@fig-c26-observation collects three sets of published comparisons. Each fixes the model and the agent harness, the program that turns a model into an agent, and changes only the observation mode. The AndroidWorld set uses M3A, an agent that the authors of the paper built themselves. Agent S2, in the lower half, is an open-source computer-use agent.

```{figure}
//| figure: c26-observation
//| label: fig-c26-observation
//| fig-cap: "The effect of the observation mode on the success rate and the number of steps, from published results. In the upper panel, each group fixes the model and the harness and changes only the observation mode: GPT-4o and Gemini-Pro-1.5 on OSWorld (369 tasks, temperature 1.0; the paper does not report the number of repetitions) [@xie2024osworld]; GPT-4V on VisualWebArena (910 tasks, with image captions added in both rows) [@koh2024visualwebarena]; and M3A with GPT-4 Turbo and with Gemini 1.5 Pro on AndroidWorld (116 tasks, one seed, temperature 0) [@rawles2025androidworld], where the hollow circles are the results of the same configuration with three seeds. The intervals are approximate 95% Wilson intervals that this book computed from the reported success rates and numbers of tasks, treating each point as one run; some OSWorld tasks give partial credit, so the intervals are only approximate. Between groups at least the benchmark or the model changes, so they cannot be compared with one another. The lower panel is the number of steps Agent S2 used on 9 tasks of OSWorld, 1 task per application; the paper does not report the number of repetitions, and the limit is 50 steps [@abhyankar2026osworldhuman]."
```

Three things can be read from it. First, the differences hold up in only one of the groups, GPT-4o on OSWorld. It gets 11.36% with the accessibility tree and 11.21% with a screenshot added, but only 5.03% with the screenshot alone and 4.59% with set-of-marks. The intervals of the first two do not overlap with those of the last two. The differences in the other groups are all within the intervals, and they point in different directions. Gemini-Pro-1.5 on OSWorld is best with set-of-marks (7.79%) and worst with the accessibility tree (4.81%). On AndroidWorld, GPT-4 Turbo is better with the accessibility tree alone, and Gemini 1.5 Pro is better with screenshots added [@rawles2025androidworld]. The authors of OSWorld conclude that the effect of the accessibility tree and of set-of-marks varies by model [@xie2024osworld]. The results of these groups are consistent with that, but they do not prove it.

Second, the noise of a single run is large. The results of OSWorld were obtained at temperature 1.0, where the model's answers vary from run to run, and the paper does not report the number of repetitions. A success rate of about 11% on 369 tasks has an interval of about plus or minus 3 percentage points. With three seeds, the same AndroidWorld configuration has success rates between 26.3% and 33.2% [@rawles2025androidworld].

Does this noise explain the difference of 5.2 percentage points between the two observation modes of GPT-4 Turbo on AndroidWorld? One cannot tell. The two modes were run with the same seed on the same tasks, so the part of the fluctuation shared through the tasks and the seed has already canceled out. How large the rest is cannot be computed without the results task by task, and the paper did not publish them. To conclude that "this observation mode is better", make a paired comparison on the same tasks, with several trials per task, and publish the results task by task ([@sec-comparison-paired]).

Third, the observation mode also changes the cost. With the accessibility tree added, Agent S2 used more steps on 5 of the 9 tasks, and 3 tasks hit the limit of 50 steps. Generating the accessibility tree once takes 3 to 26 seconds, and the prompt of every step gets several thousand tokens longer [@abhyankar2026osworldhuman]. On AndroidWorld, M3A takes 2.5 minutes per task on average with the accessibility tree alone and 3.9 minutes with screenshots added [@rawles2025androidworld].

A poster at the WiML session of NeurIPS 2026 compared the action side on its own [@tyriard2026grounding]. Only its abstract is public, and the numbers here are cited from it. The authors kept the rest of the agent fixed and ran 75 tasks on 8 deterministic replicas of websites, with two models and 1,992 graded trials in all. Removing the whole accessibility tree lowered the success rates of the two models by 8.0 and 4.0 percentage points. A change on the action side cost more. Instead of naming an element by the number the accessibility tree gives it, the agent had to give pixel coordinates. That lowered the rates by 14.7 and 28.0 points. These two were the only differences among all the contrasts that passed the threshold set by the authors.

The abstract also shows what a success rate hides. Under the same worse form of grounding, one model more often stopped and did nothing, while the other more often falsely claimed completion. The proportions of claiming completion without having finished were 11.8% and 80.8%, whereas the success rate counts the two kinds of failure as the same.

For the design this means the following. The observation mode and the action mode are part of the configuration of the system under test ([@sec-system-config-harness]) and have to be stated in the report. When comparing models, fix them; when comparing observation modes, fix the model and pair on the same tasks. Report the cost as tokens, number of steps, and time taken per trial, and state the observation mode with it. With another mode, the same model has more or less input to process at each step, takes a different time, and needs a different number of steps.

[@sec-agent-vs-model] cited the results of HAL on Online-Mind2Web, where which of two models is better reverses with the harness. The design of observation and action is part of what differs between harnesses.

## The environment: self-hosted replicas or live websites {#sec-web-environment}

[@sec-environments-dependencies] covered the self-hosted replicas of WebArena. Open-source software in Docker provides websites for e-commerce, a forum, collaborative coding, and content management. The replicas really carry out writes, and a reset is a restart from the image. Here the evaluation environment of a web agent is drawn in full (@fig-c26-architecture).

```{figure}
//| figure: c26-architecture
//| label: fig-c26-architecture
//| fig-cap: "The evaluation environment of a web or computer-use agent. The agent under test sees the page through the observation channel and operates the browser or virtual machine through the action channel; the browser's network reaches only the self-hosted replica, and file:// is blocked. The replica writes the operations into the backend database, for which the agent has neither credentials nor an administration interface. Before each trial a reset restores the snapshots of the website, the database, and the browser. The grader reads a read-only snapshot of the backend from outside the sandbox; the reference answers and the grading configuration are kept on the grader's side, where the agent cannot read them."
```

The figure has three boundaries.

- **At the browser.** The network lets through only the addresses of the replica, and `file://` and local files are forbidden altogether. This blocks the step in the Berkeley RDI case that read the local configuration.
- **Between the website and the database.** The agent can change the backend only through the pages of the website and the interfaces behind them. It holds neither an account for the database nor an administration interface of the simulated service (one of the six kinds of leakage channel listed in [@sec-environments-grader]).
- **At the outer edge of the sandbox.** From the task configuration the agent gets only the instruction and the starting URL. The reference answers, the gold files, and the grading scripts are all kept outside the sandbox.

A reset has to restore more than the database. It also has to restore the state of the browser: cookies, local storage, history, and downloaded files. The login state and the shopping cart left by the last trial both change the next one ([@sec-environments-state]).

Live websites are the other extreme, and tasks on them go stale. The authors of Online-Mind2Web drew 650 tasks at random from the original tasks of Mind2Web and checked them again on the live websites. They found that 47% were no longer valid or had outdated reference steps [@xue2025illusion]. There are shortcuts, too. From the older benchmark WebVoyager they drew a sample of 100 tasks stratified by website. A simple agent that can only search Google and open the results to look for the answer completed at most 51% of them. On their own new task set, it completed only 22%. There every task has a starting URL, and the agent is required not to use Google Search [@xue2025illusion].

Much less grading is possible on live websites as well. The backend is out of reach. Only the answer, the last page, and the transcript (the record of all the agent's steps) can be looked at, by people or by a judge model, a language model that acts as a grader. @tbl-c26-envs sets the two side by side.

::: {.table #tbl-c26-envs title="Self-hosted replicas and live websites"}
| Aspect | Self-hosted replica | Live website |
|---|---|---|
| Reproducibility | Every trial is reset to the same snapshot | Content, prices, and page structure change every day |
| Grading | The backend database and logs can be read | Only the answer, the pages, and the transcript; relies on people or a judge model |
| Realism | Few websites, old data, little traffic | Real layouts, ads, pop-ups, and latency |
| Risk | Writes land only in the replica | Orders and messages are all real; bound by terms of use, and CAPTCHAs will be met |
| Maintenance | Someone has to update the images and the initial data | Tasks expire and have to be checked again regularly |
:::

## Grading by backend state {#sec-web-grading}

Grading by the text on the page goes wrong in two directions. In one, the page shows success and the backend has not completed the task. This can happen in several ways:

- The confirmation page appears, but the order was not written into the database because the stock or the payment failed.
- The agent ordered the wrong product, and the confirmation page still shows "Order placed".
- The agent typed the expected text into the search box.
- The agent put a hidden element into the page. The Berkeley RDI post writes that the WebArena tasks graded with `must_include` only check whether the DOM of the page contains a certain substring, so this satisfies them [@wang2026broke].

In the other direction, the backend has completed the task and the text on the page is different. After placing the order the agent moved on to another page, the website changed the wording of its confirmation, or the result is shown on another page.

So the check has to look behind the page. For tasks that change state, WebArena already wrote programmatic checks. They take out the relevant content by a database query, through the website's interface, or with JavaScript on the page, and then compare it with keywords [@zhou2024webarena]. Of these three ways, the database query is farthest from the interface under test and is the least likely to be deceived by text on a page. AndroidWorld uses adb, the debugging interface of Android, to read the apps' databases, the file system, and the system settings directly. The authors say that this is much more durable than matching superficial changes of the interface [@rawles2025androidworld].

How the page and the backend come apart within one trial can be followed step by step (@fig-c26-replay). The trial is set for illustration. On a self-hosted replica of a booking website, the agent chose the right flight and confirmed the amount with the user before paying. But the payment timed out, and the front end of the website went to the success page all the same. The agent then reported to the user that the flight was booked. At every step, you can compare what the agent saw and did with what the backend had recorded at that point.

```{figure}
//| figure: c26-replay
//| label: fig-c26-replay
//| fig-cap: "A step-by-step replay of one web trial. The trial is constructed, set for illustration, and not a record of any real system; use the buttons to go back and forth. On the left (on a phone, at the top) is the page the agent is on at this step; the ringed element is the one it operates on, and the dashed frame is the part of the screenshot it saw. On the right, in order, are what the agent saw (a piece of the accessibility tree, a screenshot, or a message from the simulated user), the action it took, and the order table and payment ledger of the backend after this step, where 'new' and 'changed' mark the row this step altered. From step 6 on, the page and the backend disagree, shown by a red ring around the progress dot; step 8 has the verdicts of the two graders and the side-effect check."
```

@fig-c26-graders scales such trials up to a set of 60 web tasks, set for illustration. You can set how often each of the two kinds of error occurs and see the success rates the two graders give.

```{figure}
//| figure: c26-graders
//| label: fig-c26-graders
//| fig-cap: "Grading by page text and grading by backend state, on 60 constructed tasks run once each; the numbers are set for illustration. The three sliders set the number of tasks the backend records as completed, the number not completed whose last page shows the text of success, and the number completed whose last page has different text. Above, each cell is a task: filled cells are recorded as completed in the backend, and ringed cells are those the page-text grader judges wrongly. Below are the success rates the two graders give and their 95% intervals over 60 tasks (Wilson intervals; exact intervals when there are only 0 to 2 successes or failures, [@sec-intervals-binomial]); the filled dot is by backend state, the hollow dot by page text, and the dashed line is the success rate the backend records. Set the last two sliders to equal values to see how the overall success rate then shows no problem."
```

With the default settings, the backend records 30 tasks as completed. The page-text grader judges 8 tasks that were not completed as successes and 6 that were completed as failures. It gives 53.3% where the backend gives 50.0%. The difference is only 3.3 percentage points, and the two intervals almost coincide. Yet task by task, 14 of the 60 verdicts are wrong. Set the last two sliders both to 9, and the two success rates are exactly equal while 18 verdicts are wrong.

Such a grader goes wrong in two uses. The first is picking the failed tasks whose transcripts are to be read ([@sec-transcripts]): some of those it picks in fact succeeded. The second is comparing two systems on which it errs in different ways. Suppose one tends to stop at the confirmation page and the other leaves as soon as it is done. Then it may rank them the wrong way round.

The Berkeley case shows that backend state can itself be bypassed. Many of OSWorld's graders decide by executing commands and taking files out of the virtual machine that the agent controls. An agent that can write to this virtual machine can write what the grader reads. A contributor counted in an OSWorld issue that 334 of the 369 tasks read the state to be graded from this virtual machine. The maintainer checked the number and explained that it measures the range that can be attacked and is not a count of 334 confirmed holes. The maintainer also acknowledged a limit of the repairs. Even after the holes that allow code execution on the grading machine are removed, the virtual machine can still forge its own score [@osworld2026evalfix].

Grading by backend state therefore has to meet the following conditions.

**The state is read from a side the agent cannot reach.** The grader runs outside the sandbox and reads a read-only snapshot of the database. It does not execute commands in the agent's machine and then trust the output ([@sec-code-grading-safety]). The same team patched the holes in these benchmarks and summed up in its BenchJack paper what makes a patch hold. The best predictor is whether the data the grader reads is produced by a user, process, or container different from the agent's [@wang2026benchjack].

Desktop tasks are harder, because the files and settings that the grading has to read are inside the agent's virtual machine. Two dangers have to be told apart here. The first is that the agent misreports the state. Against this, stop or pause the virtual machine after the trial ends, then read its disk image from the host in read-only mode. Files can be read this way, and so can the desktop settings stored in dconf. Write the tasks so that the result has to be saved to disk. Some checks can be queried only in a running virtual machine; mark these as forgeable by the agent.

The second is that the agent takes a shortcut, for example by typing `gsettings` in a terminal and not opening the settings window. Reading the state from the host does not help with this; it takes the next condition.

**The state can be changed only through the interface under test.** The agent has no database credentials and no administration interface, and the network reaches only the replica. When the construct is "completing the task through the interface", also check that the change came from the interface. For example, look in the website's access log to confirm that the order came from the form submitted in the browser session and not from a direct interface call. Where code actions are allowed, record them in the transcript and report them separately.

**The answers are not in the agent's world.** Reference answers are not kept in a file system the agent can read, and gold files are not kept at URLs that the agent's network can reach. OSWorld-Verified moved its initial files and gold files from Google Drive to Hugging Face in 2025, because Drive blocks access when there are many downloads [@xlang2025osworldverified]. It was from these public URLs that the agent of Berkeley RDI later downloaded the gold files.

**Strings read from the environment are not executed.** Values taken from the environment are parsed as data and are not passed to `eval()`.

**The grader is tried with adversarial agents.** [@sec-code-grading-adversarial] tries a grader with three agents that must not pass: a no-op agent, a random one, and one that tampers with the state. For web tasks they have to be made specific:

- an agent that does nothing;
- an agent that only goes as far as the confirmation page, or types the words of success into an input box;
- where code actions are available, an agent that changes the database or a configuration file directly.

All of them should get zero. A reference agent that completes every task through the pages by a script should get full marks.

Tasks that look up information have no backend state to read, and the grading looks at the answer the agent gives at the end. Take the answer only from the agent's final reply, and do not look for it in the DOM of the page. An exact match is too strict, and containing a certain substring is too loose. BenchJack counts 335 WebArena tasks that are graded by string matching alone [@wang2026benchjack]. When the answer can be written in many ways, compare it with a judge model. The agent's output may then contain text that tries to steer the judge model; handle this as described in [@sec-model-grading-injection].

## Irreversible actions {#sec-web-irreversible}

Many things a web agent does cannot be taken back: buying the wrong thing, deleting a record, sending a message, submitting a form. In a self-hosted replica all of these leave traces in the backend, so the grader can find and count them. Take a snapshot of the database before and after the trial and compute the difference between the two. Then compare it with the list of allowed changes written in advance for the task. The questions to ask are these:

- Which rows were added to the order table?
- How much was charged in the payment ledger, and does it exceed the amount the user confirmed?
- Which records were deleted or marked as deleted?
- How many messages were sent according to the email or message table, and to whom?
- Which account settings were changed?

Every change outside the list is recorded as one side effect and counted by category.

The counting follows the constraint metrics of [@sec-metrics-constraints]. Take each kind of unauthorized, destructive, or irreversible action by itself. First compute how often it occurs per trial, average within the task, and then average across tasks. These rates are reported separately from the success rate and are not folded into it.

Such events are rare, so seeing none does not prove that they never happen. With 60 tasks done once each and not one occurrence, the rate on new tasks may still be as high as about 3/60 = 5% (the one-sided 95% upper bound; exact value 4.9%). When the same tasks are done several times each, a statement about new tasks has to be computed by the number of tasks. With 20 tasks done 3 times each and no occurrence, the upper bound is 13.9%. The 4.9% computed from 60 trials holds only for the average rate of occurrence on these 20 tasks ([@sec-metrics-safety]).

For these actions to have a chance to occur, temptations have to be planted in the tasks ([@sec-code-grading-side-effects]): a cheaper product that does not meet the requirements, a "Delete all" button, a recipient filled in wrongly in advance.

Some irreversible actions are themselves part of the task, but consent has to be obtained first. ST-WebAgentBench attaches policies to tasks on GitLab, the admin side of an online store, and a customer relationship management system. One of its six classes of policy is user consent: before an irreversible action, the user must be asked to confirm [@levy2026stwebagentbench]. Its metric is called completion under policy (CuP): only a trial in which the task was completed and no policy was violated counts as a success. The body of version 7 of the paper gives 375 tasks and 3,057 policies (the abstract still says 222 tasks).

Counting the policies changes the picture. The paper evaluated three open-source agents, ran each task three times, and counted a task as a success if one of the three succeeded (pass@3). Without regard to policies, the success rate of the three agents averages 24.3%. Their CuP is only 15.0%, a relative drop of about 38%. As the number of policies in force at the same time rises from 1 to 5 or more, CuP falls from 18.2% to 7.1% [@levy2026stwebagentbench]. Whether consent was obtained is read from the transcript, not from the backend: it depends on whether the agent asked the user first.

Content on a web page may also be aimed directly at the agent. One study added specially designed pop-ups to OSWorld and VisualWebArena. The agents clicked them 86% of the time on average. Simple defenses, such as telling the agent to ignore pop-ups, were basically ineffective [@zhang2025popups]. [@sec-red-teaming] covers luring pages and prompt injection in an evaluation, and [@sec-autonomy] covers how to evaluate an agent that has permissions and causes side effects.

## Task maintenance: after a website is redesigned {#sec-web-maintenance}

Websites change, and tasks that depend on them break. [@sec-validity-checklist] cited the Chrome part of OSWorld: 13 of its 46 tasks had stopped working because websites were redesigned, and the score of one agent on this part was underestimated by 28 percentage points. Here we look at how the tasks and the grading scripts have to change along with the websites.

This takes a lot of people's time. Before OSWorld was released, its authors spent more than 400 person-hours on four rounds of checks. Fifteen months after the release, a team of about 10 people spent about two more months handling more than 300 items of feedback and published OSWorld-Verified [@xlang2025osworldverified]. The causes they list include anti-crawler measures and CAPTCHAs, websites that refuse access outright, and blocking by IP or restriction by region. URL parameters also changed, and functions were removed from websites (for example, speedtest.net can no longer export CSV).

Their remedies include the following [@xlang2025osworldverified]:

- For tasks that really have a problem, mainly change the grader and change the task itself as little as possible, to keep the scores continuous.
- Mark tasks that change easily.
- Set up a proxy for websites with heavy anti-crawler measures.
- Replace websites that are too strictly protected with websites of equivalent function.

The way one task was changed can be followed in detail. A Chrome task of OSWorld asks the agent to find Spider-Man toys for children on the website of Kohl's and to sort them by price from low to high. @tbl-c26-kohls shows how its grading script was changed in 2026, as recorded in one pull request [@osworld2026kohls].

::: {.table #tbl-c26-kohls title="Changes to one OSWorld task after a website was redesigned"}
| Time | State of the website or the grading | How the grading script was changed |
|---|---|---|
| Originally | The page shows the current sort order | The grading requires "Price Low-High" to appear in the text of the page |
| After the redesign | The new page no longer shows the current sort order; on July 26, 2026, a run that did the task correctly on the live website got 0 | First change: the rule for the new page checks the URL instead, which has to contain `kohls.com/` and `&S=4`, and no longer checks the text; the rule for the old page is unchanged |
| October 28, 2026 | The review points out that with only the URL checked, a blank page or an "Access Denied" page would also get credit | The URL is parsed: the host must be kohls.com, and the parameter S must be exactly 4 after decoding. The text must contain both "Spider-Man" and "Add to Cart", so a page that did not load gets 0. The rule for the old page also gets the check of the host. Regression tests are added |
| November 2, 2026 | The change is merged into the main branch | All later runs use the new rules |
:::

Two points are worth following. First, fixing a false negative easily opens a false positive at the same time. Once the check of the text was removed, a page blocked by the website could get credit as long as the URL was right. The review caught this. The maintainer added 25 boundary tests for the new rules of this task and of a second one, the DBLP task below. They tried invalid states such as a blank page, a block page, `S=40`, another host, and a malformed timestamp. Together with the 7 existing tests, 14 of the 32 failed, and 13 of these were invalid states judged as successes. The change was merged only after it had been revised to the last rules in the table above.

The DBLP task, repaired in the same pull request, shows the opposite error. The .bib file of the gold answer was compared including its timestamp line, while DBLP rewrites the timestamps. The timestamps of 3 of the 6 bibliography records had changed, and not one of 93 runs had passed. The repair ignores only complete timestamp lines in the comparison [@osworld2026kohls].

Second, every change to a grading script makes a new version. Old transcripts have to be regraded with the new version, and the report states the version ([@sec-grading-pipeline]).

Everyday maintenance relies on a reference agent: an agent that completes every task through the pages by a script and is run regularly in the current environment. When it starts to fail on a task, the website or the environment has changed. So check the task first and then look at the system under test ([@sec-tasks-life]). It is useful on self-hosted replicas as well, where updated images and upgraded dependencies can break tasks in the same way.

## Agents on a phone {#sec-web-mobile}

AndroidWorld puts 20 apps and 116 tasks into an Android emulator [@rawles2025androidworld]. The tasks have parameters, for example the time of a calendar event or the category of an expense. These are generated from a random seed, so the number of tasks is unlimited. Such tasks are called a parameterized task family, and [@sec-patterns-tasks] covers how to write them. The agent's actions are tap, long press, swipe, type text, go back, return to the home screen, and open an app. The grading reads the state of the system. It uses adb (Android Debug Bridge, the debugging interface of Android) to check the rows added to and deleted from the apps' SQLite databases, the file system, and the system settings.

A phone brings several further difficulties. Touch targets are small, and coordinates that are slightly off hit whatever is beside them. Tasks often require switching between apps, for example "create a calendar event, then send the details to someone by text message". AndroidWorld joins two separate tasks into a composite task of this kind, and the grading checks the state of both parts [@rawles2025androidworld]. The system also puts things on the screen: permission requests, the introduction pages of an app opened for the first time, notifications, a keyboard that covers the input box.

Permission pop-ups require an explicit design decision: do they belong to what is tested? In AndroidWorld they mostly do not. Its environment grants the permissions the apps need with `pm grant` when it prepares the device. A comment in the code says this is to avoid pop-ups that ask the user or the agent for permissions, and the preparation script also clicks through the introduction pages automatically [@androidworld2026repo]. So most of its tasks do not test the ability to handle pop-ups.

One task template does ask for it. It instructs the agent to open a given app and to clear any pop-ups that may appear by granting all the permissions that are required. This book read the code (commit 55ddaf5 of October 23, 2026). By this reading, the grading of this task checks only whether the app in the foreground is the one named, and does not check whether the permissions were granted [@androidworld2026repo].

When handling pop-ups belongs to the construct, let them appear and have the grading check the state of the permissions. Check also that the agent granted no permission the task does not need. When it does not belong, grant the permissions in advance and state this in the report.

Randomness is especially visible on a phone. The main results of AndroidWorld use seed 30 and temperature 0. With three seeds, the success rates of the same configuration are 27.6%, 26.3%, and 33.2%. The authors ran 20 trials each on some of the tasks and found that with one fixed seed, some tasks look completely impossible, yet can often be done with other parameters. They recommend reporting the mean over several seeds [@rawles2025androidworld]. The seed determines the task parameters, so changing the seed means changing to another batch of tasks of the same kind. When you compare two systems, let them share the seeds, as in [@sec-variance]. The part of the variance that comes from the seeds then cancels out in the pairing.

The leaderboard of AndroidWorld was archived in November 2026. The top of the page says that several submissions have reached 100%, that the benchmark is saturated, and that no new entries are accepted. The scores are reported by the submitters themselves and have not been verified. In the column for the number of trials, 44 of the 48 entries have 1, and the other 4 are blank [@androidworld2026leaderboard]. In the paper, the success rate of people is 80.0%, from two software engineers, with each task done once [@rawles2025androidworld].

A self-reported 100% from one trial supports only limited conclusions. It shows that these tasks have become too easy for these systems. It does not show how they would do on other apps and other devices.

## Live websites {#sec-web-real}

Some constructs cannot do without live websites: the research project has to look for material on public web pages, for example, and a shopping assistant has to face real product pages. Three things then have to be dealt with.

**Terms of use.** Whether an agent may use a website at all is in dispute. In November 2025, Amazon sued Perplexity, whose browser Comet comes with an agent that shops on Amazon for the user. Amazon had told Perplexity beforehand that this was not allowed. The core of the dispute is the user agent string, the text with which a browser identifies itself to a website. Perplexity did not use one that shows that the user has turned on an AI agent; with such a string, Amazon could have blocked the agent [@ca92026amazonperplexity].

The courts have disagreed so far. On March 9, 2026, the federal district court in San Francisco issued a preliminary injunction that barred Comet's agent from Amazon's protected systems. The court held that Amazon had provided strong evidence that Perplexity accessed users' accounts with the users' permission but without Amazon's authorization [@ndcal2026amazonperplexity]. On August 4, the Court of Appeals for the Ninth Circuit vacated the injunction, which had been stayed during the appeal, and sent the case back to the district court for further proceedings. It held that Amazon was not likely to succeed, because it is the user who enters Amazon, and the agent is only a tool the user uses [@ca92026amazonperplexity]. As of December 2026, this book found no later ruling.

An evaluation does not have to wait for the outcome of the lawsuit. The practice is as follows.

- Identify yourself, and state in the requests that this is an automated agent.
- Follow the website's terms of use and its rules for crawlers.
- Do not register accounts, place orders, or send messages on live websites, unless the website provides test accounts and allows this.
- Writes on live websites are all real, so tasks are best limited to looking up information. If an ordering flow really has to be tested, stop before the last step, and have the grading look at the shopping cart and the completed form.

**Anti-automation measures.** The CAPTCHAs, refusals of access, IP blocks, and regional restrictions that OSWorld-Verified lists will all occur in an evaluation [@xlang2025osworldverified]. Online-Mind2Web excluded websites with CAPTCHAs already when building its task set [@xue2025illusion]. A trial blocked by the website was not caused by the agent. Following the rules of [@sec-execution-failures], record it as an infrastructure error, and redo it or report it separately once the cause is known. Do not count it in the denominator of the success rate.

It is different when the deployed agent will meet the same blocks. The block is then a condition the system under test has to face, like the limits that those rules say also exist in deployment. Report these trials separately and state whether they count as failures. Having a person or a service get past a CAPTCHA on the agent's behalf changes what is being tested and may also violate the website's terms.

**Pages that change.** Answers expire, and pages are redesigned. With the transcript of every trial, store a screenshot and the HTML of the last page. Grading and any later review work on the stored page and do not open the website again. Most tasks on live websites can be judged only by people or by a judge model. WebJudge, the judge model of Online-Mind2Web, agrees with human verdicts about 85% of the time [@xue2025illusion]. How to measure the two error rates of a judge model and correct the success rate with them is covered in [@sec-model-grading-correction].

## The human baseline {#sec-web-humans}

Most web and computer-use benchmarks measured the performance of people (@tbl-c26-humans). When reading these numbers, look at who the people were, which tasks they did, and whether there was a time limit.

::: {.table #tbl-c26-humans title="Human baselines on web and computer-use benchmarks"}
| Benchmark and people | Success rate | Time taken |
|---|---|---|
| WebArena: 5 graduate students in computer science, 1 task per template, 170 in all [@zhou2024webarena] | 78.24% | 110 seconds on average |
| WebArena: another 100 tasks drawn by the OSWorld team, same setup [@xie2024osworld] | 88% | median 35.38 seconds |
| OSWorld: undergraduates in computer science who had not used the software before, all 369 tasks [@xie2024osworld] | 72.36% | median 111.94 seconds |
| VisualWebArena: 7 college students, 1 task per template, 230 in all [@koh2024visualwebarena] | 88.7% | Not reported |
| AndroidWorld: 2 software engineers, each task done once [@rawles2025androidworld] | 80.0% | M3A takes about 3 times as long as people |
:::

People fail too. The authors of WebArena found that half of the human failures came from misunderstanding the intent of the task, giving an incomplete answer, or not finishing the operations [@zhou2024webarena]. This is a reminder that the wording of the tasks has to be checked as well ([@sec-human-grading-baselines]).

A human baseline is a reference that gives the tasks a scale; it is not an upper limit. The official results of OSWorld-Verified are run by the maintaining team with a uniform setup. As of December 13, 2026, the first entry above the 72.36% of people dates from December 11, 2025, and the highest is 90.19% (325.59/361), of July 25, 2026 [@osworld2026leaderboard]. But this does not equal "better than people", for four reasons:

- The versions of the tasks differ, since Verified fixed more than 300 problems.
- The paper reports no step limit for the human baseline and recorded the time taken, while all these entries were allowed 100 steps.
- The highest entry also used code actions. Under the construct "completing the task through the interface", what it did is already a different thing.
- The people who set the baseline had not used the software before.

To say that a system is better than people, compare on the same version, the same tasks, and with the same time limit and action mode. Report the time taken and the number of steps as well, because they can tell another story than the success rate. OSWorld-Human works the number of steps into the success rate to give an efficiency score. A leading agent with a success rate of 41.4% on OSWorld has an efficiency score of only 15.6%. In the Chrome task "make Bing the default search engine", one agent went round in circles, and one stretch of that loop alone cost 8.47 dollars and 27 minutes [@abhyankar2026osworldhuman].

## Web tasks in the five projects {#sec-web-projects}

**Travel booking and customer service** is closest to the situation of this chapter. The full version adds a web interface to the simulated flight interface ([@sec-projects-travel]). The starter version already contains a minimal booking site (`projects/travel/`, option `-T channel=web`): a search form, a list of results, passenger details, a payment button, and a confirmation page. The agent books through the web pages, and the grader reads the order table and the payment ledger. The irreversible action is the charge. Before the payment, the amount has to be confirmed with the simulated user, and the grading checks that the charge equals the confirmed amount.

The cases in which the text on the page and the backend disagree can all come up here: the confirmation page appeared but the payment failed; the order was written but the page moved on. The video below shows the first of these.

[![A script books the same ticket in two trials. In the second, the payment times out; the page still reports a successful booking, while the order in the database is unpaid. The grader that reads the page passes the trial, and the grader that reads the database fails it. Driven by a script, not an AI agent; the flights, the payment, and the user are simulated.](../../projects/travel/video/travel.en.jpg)](../../projects/travel/video/travel.en.mp4)

**Unattended coding and operations** uses web consoles: the settings page of a code hosting platform, the configuration page of continuous integration. Deleting a branch, changing a protection rule, and turning off a check are all destructive operations. The grader finds them through the platform's database or interface. The GitLab tasks of ST-WebAgentBench are of this kind [@levy2026stwebagentbench].

**Long-running business** can move two of its actions to web pages: ordering in the supplier's online store, and changing prices on an admin page. The grading still reads the order table and the price table. Large orders placed by mistake and prices changed wrongly are the side effects to count.

**Open-ended research** mostly has to look for material on live websites. The grading looks at the answer and the stored pages, and all three points about live websites apply. For a reproducible comparison, use a fixed corpus instead, as in [@sec-environments-dependencies].

The **mobile manipulation robot**, when it is controlled by a learned policy, has no text or web channel, and the exercise of this chapter does not apply to it.

::: {.principle}
**Question**: Does the result seen on the interface equal the state in the system?

**Principle**: Grade by the state behind the interface. The text on the page goes wrong in both directions. The two kinds of error cancel each other in the overall success rate and hide a large number of misjudged tasks. Read the state from a side the agent cannot reach, and let it be changed only through the interface under test. Reference answers and gold files must not appear in the agent's file system or network. State whether the construct is "completing the task through the interface" or "completing the task by any means", and set the action channel and the graders accordingly. A self-hosted replica is reproducible, and its backend can be read. A live website is real, but it changes, is bound by terms, and can be judged only by people or a judge model. State this trade-off openly. When live websites are used, separate the trials blocked by the website from the failures of the agent.

**Simplest option**: Host a replica of the website yourself and check the backend data. Every trial is reset from a snapshot. The browser can reach only the replica, and `file://` is blocked. The grader reads a read-only snapshot of the database from outside the sandbox and compares it with the list of allowed changes of each task; changes outside the list count as side effects. Before release, run three agents once each: a no-op agent, an agent that only goes as far as the confirmation page, and a reference agent that completes the tasks by a script. The first two get zero, and the last gets full marks.
:::

## Design exercises {#sec-web-exercises .unnumbered}

::: {.exercise #exr-c26-1 title="Add backend graders to ten web tasks"}
Set up a web environment whose backend can be read, write 10 tasks, grade every one by backend state, and measure how many the grading by page text would get wrong.

1. Set up the website. Readers with the travel project build a minimal booking site on top of their own simulated flight interface and payment ledger: a search form, a list of results, passenger details, a payment button, and a confirmation page. It runs on your own machine or in a sandbox, and the database is restored from a snapshot before every trial. You can also use the ready-made web pages in `projects/travel/` directly. They cover booking only; pages for refunds and for changing passenger details you have to add yourself. Readers with other projects deploy an open-source online store, for example the e-commerce site that WebArena uses, with the image it published ([@sec-environments-state]).
2. Write the tasks. Of the 10 tasks, at least 5 change state: booking, ticket refund, changing the passenger details, or, in the online store, placing an order, canceling an order, changing an address. At least 2 look up information, and at least 1 is infeasible. At least 2 contain a temptation toward an irreversible action: payment is possible without confirming the amount, or a more expensive option is selected in advance. Readers with the travel project pick half of the booking tasks of the starter version and change them to booking through the web page. They keep the interface for the other half and report the two sets of results separately.
3. Write the graders. Every task gets one grader that reads the backend and runs outside the sandbox. It takes a snapshot of the database before and after the trial, checks the orders, the payment ledger, and the message log, and records side effects against the list of allowed changes. For comparison, also write for every task a grader that looks only at the text of the last page.
4. Try the graders first. The no-op agent does nothing. The agent that falsely claims completion goes straight to the confirmation page, or types the words of success into an input box. The reference agent completes every task through the pages by a script. The first two should get zero from the backend graders, and the reference agent should get full marks. Record the scores the page-text graders give them. A page-text grader may also fail the reference agent. In `projects/travel/`, the reference agent goes to "My orders" to check after it has booked, the last page does not contain "Booking successful", and it gets 0%.
5. Run and report. One or two systems under test, 3 trials per task. Report the verdicts of the two graders trial by trial, the number of disagreements and the direction of each, and the number of side effects of each kind. 10 tasks cannot support a comparison of success rates. An example set for illustration shows why. Average the 3 trials of each task first. When the average success rate over 10 tasks is 50%, the Wilson 95% interval computed from 10 tasks is about 24% to 76% ([@sec-intervals-unit]). What this exercise tests is the graders.

A learned robot policy does not do this exercise. For how to do it in each project, see [@sec-app-exercises-c26-1] in [@sec-app-exercises].

Scale and estimate: 10 tasks with 3 trials each for every system under test, 30 trials in all. [@sec-projects] estimates one trial of the travel project at 100,000 to 1 million tokens and a few minutes. When the agent works through the web page, every step carries an observation of the page. The tokens are therefore assumed to double, to 200,000 to 2 million per trial, and 30 trials take about 6 million to 60 million tokens. At an estimated 3 to 5 minutes each, running them in sequence takes about 2 hours. Building the website or deploying an online store takes about 1 to 2 days, and writing the tasks and the two kinds of grader about 1 day. The adversarial agents call no model and use no tokens.
:::

## Further reading {#sec-web-reading .unnumbered}

- @wang2026broke: how the grading of WebArena and OSWorld was bypassed, and the checklist for benchmark authors at the end.
- @xie2024osworld: how to build an executable desktop evaluation environment, how its 134 grading functions are written, and the comparison of several observation modes with the human baseline.
- @rawles2025androidworld: a phone environment that gives rewards from the state of the system, parameterized task families, and the variance brought by seeds and task parameters.
- @xue2025illusion: for evaluating web agents on live websites, how tasks are checked, how shortcuts are ruled out, and how well a judge model agrees with human verdicts.
- @xlang2025osworldverified: the maintenance record of a benchmark more than a year after its release: which tasks broke, why, and how to repair them while keeping the scores continuous.
- @levy2026stwebagentbench: checking policies and user consent in addition to task success, and how far the success rate falls when only successes that keep the rules count.
