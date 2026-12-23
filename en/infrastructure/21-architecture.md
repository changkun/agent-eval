---
status: done
synopsis: "An evaluation system has eight components. This chapter says what each takes in, what it hands on, and which versions it has to record, so that two numbers can still be compared months later. It explains why the benchmark, the agent harness, and the environment have to be kept separate, and what to do with old results when a hosted model is updated or retired. It then compares six existing frameworks and says when to build one component yourself."
---
# A Reference Architecture and the Choice of Framework {#sec-architecture}

::: {.case title="October 2025 · HAL's evaluation harness: hundreds of virtual machines, and things that cannot be pinned down"}
On October 13, 2025, 31 authors including Sayash Kapoor and Arvind Narayanan posted the paper on HAL (Holistic Agent Leaderboard) on arXiv; it was later published at ICLR 2026 [@kapoor2026holistic]. The contribution the paper lists first is an evaluation harness, the program that runs an evaluation. The authors write that before HAL, connecting one benchmark could take one person a week. One round of evaluation, run one trial after another, could take weeks.

They fixed an interface at each end. An agent only has to provide one Python function that takes tasks and returns results. Each benchmark hands over, by an agreed convention, its task data, the files it needs, its run constraints, and its grading program. The harness takes care of everything in between. It runs trials on the local machine, in Docker, or on Azure virtual machines. It records every model call with Weave and groups the calls by task, connects to the models of different providers through LiteLLM, and counts tokens and cost automatically. The authors wrote the program that manages hundreds of Azure virtual machines from scratch, and the paper calls it no small engineering effort. They say that evaluation time fell from weeks to hours as a result.

With this infrastructure they ran 21,730 trials on 9 models and 9 benchmarks, at a compute cost of about 40,000 dollars. Most evaluations were run only once, and there were no statistical tests. An appendix of the paper lists 12 obstacles they actually met, and several of them are beyond what a harness can solve. On the day DeepSeek R1 0528 was released, Together AI switched its DeepSeek R1 endpoint to the new model and kept the endpoint's name. The authors write that evaluations before and after the switch cannot be compared. Under OpenRouter's default settings, the same model may be served in FP4 precision this time and in FP8 the next, that is, with its parameters stored in 4 or in 8 bits. When an agent hit a rate limit (too many requests in a short time) without raising an error, the framework recorded the infrastructure error as a wrong answer. AssistantBench wrote the instruction not to guess an answer into the task itself. A defect in the logging library Weave held them up for months.

What happened later: the harness's code repository was archived as read-only on July 1, 2026, with a note that the leaderboard is no longer updated through it [@princeton2026halharness]. As of December 13, 2026, all four Claude models that appear in the paper have been retired on Anthropic's own API. For several of the OpenAI models, the deprecations page also lists shutdown dates [@anthropic2026deprecations; @openai2026deprecations].
:::

HAL's experience holds two lessons. One is that the components of an evaluation system can be built just once. Scheduling, recording, and cost tracking can be used again with another benchmark or another agent, and the authors treat this as the paper's main contribution. The other is that some things cannot be pinned down by any system. The inference provider, the company that runs the model, changes the model behind an endpoint. The precision varies from request to request, and models reach the end of their life and are retired. What the system can do is record these versions, so that people know which two numbers may be put side by side.

This chapter asks which components make up an evaluation system, what each has to record, and whether to build it yourself or use what exists. [@sec-first-run] got a first evaluation running with Inspect, and the exercises of Parts II and III have used the executor that comes with the chosen framework. This chapter takes apart the components behind that run and gives the comparison of frameworks that [@sec-first-run] left for here. [@sec-execution] covers how the execution layer is configured and extended, and [@sec-grading-pipeline] covers the grading pipeline. How evaluation enters the development process and continuous integration is the subject of [@sec-development].

## Eight components {#sec-architecture-components}

In the first run of [@sec-first-run], the reader's side saw only three things: one command, one log file, and one web page for viewing transcripts (the full records of trials). Behind the command, the framework did eight things. Once they are divided into eight components, it is possible to say what each takes in, what it hands on, and what it has to record. When one of them is replaced, it is also clear which others are affected.

**From task to trial.** The task registry holds the definitions of tasks and graders. A task with one word changed is a new version. The easiest version is a hash of the task's content, a short code that changes whenever the content does; who changed it and why are recorded separately. Scheduling and execution expands an evaluation run into individual trials, that is, the task set times the number of trials per task. (Comparing several systems under test means several evaluation runs.) It queues the trials under a concurrency cap, the largest number allowed to run at once, and enforces limits. It records how each trial ended by the rule of [@sec-environments], and redoes infrastructure errors once their cause has been found.

Environment provisioning builds a freshly reset instance from the environment specification in the task, and the system under test acts in it. The `environment.yaml` of [@sec-environments] is its input. The agent adapter calls the system under test through a uniform interface; the thin interface described in [@sec-system-config] is located here. It records every call, together with token usage and cost.

**From trial to conclusion.** The transcript store takes in the full transcript, the final-state snapshot, and the artifacts of every trial. It is append-only: new records are added, and old ones are never changed. The grading pipeline runs graders on read-only snapshots, for the reasons given in [@sec-code-grading]. After a grader is fixed, it regrades the stored snapshots, and the trials do not have to be redone. The result store holds trial rows and grade rows, each row with all of its versions. The analysis interface reads the result store and gives success rates with intervals and comparisons. It also lists which transcripts should be read. This is the subject of Part III.

The system under test is not among the eight components. [@sec-agent-vs-model] said that the evaluation harness is not part of the system under test. In @fig-c21-architecture, the evaluation harness is the eight components other than the system under test. The system under test touches only two of them: the adapter calls it, and it acts in the environment that environment provisioning built.

```{figure}
//| figure: c21-architecture
//| label: fig-c21-architecture
//| fig-cap: "A reference architecture of an evaluation system. Eight components, plus the system under test that the adapter calls; the arrows are the data that flow between them. Tasks go from the registry to the scheduler, the task input goes through the adapter to the system under test, the system acts in the environment, the transcript and the final-state snapshot enter the transcript store, the grading pipeline reads read-only snapshots, grade rows and trial records come together in the result store, and the analysis interface reads the result tables and also the raw transcripts (dashed line: for people who open the raw text when reading transcripts). Choose a component from the menu, or click its box: the box and the arrows into and out of it turn magenta, and its inputs, outputs, and versions to record are listed below. Switch the project, and the components that differ from the general design gain a line saying how this project has to build them."
```

Scheduling is often the first part that cannot keep up. In the companion simulated data ([@sec-projects]), the 240 trials of the long-running business project take about 4.2 hours each on average. Run one after another, they take about 1,009 hours, or 42 days; with 20 trials at a time, about two days. The 690 simulation trials of the robot project average 136 seconds. They take about 26 hours one after another, and about 3.3 hours in parallel on 8 simulator instances. HAL cut weeks to hours by the same means, spreading the trials over hundreds of virtual machines.

Parallelism has a price too. When many requests go out at once, the inference provider's rate limits make failures appear in batches. The silent rate-limit failures in HAL's appendix got mixed into the scores in this way. The scheduler therefore has to record infrastructure errors separately from the agent's failures ([@sec-variance]) and must not record them all as wrong answers.

## Keeping the benchmark, the agent harness, and the environment separate {#sec-architecture-separation}

Imagine a team that wants to know whether another agent harness would raise the success rate. The task instructions of the benchmark say not to guess an answer, a sentence that properly belongs in the harness's prompt. The team changes the harness, and the score changes. Part of the change comes from the harness itself and part from its reaction to that sentence, and there is no way to separate the two. This is not a made-up concern: HAL's authors met exactly this situation in AssistantBench. They write that the task instructions were improperly entangled with the agent harness, and that some models followed instructions of this kind too literally [@kapoor2026holistic].

AgentCompass, released by the Shanghai AI Laboratory in July 2026, takes separating them as the starting point of its design [@chen2026agentcompass]. It divides an evaluation into three independent parts.

- The benchmark is responsible for everything that concerns the data set. It reads the raw data into uniform task specifications, prepares the task materials, and computes the final score with an evaluate function.
- The harness wraps a language model into an agent that can interact. It organizes the prompts, maintains the state of the interaction, calls tools over many turns, and handles the differences between providers' interfaces. This is what this book calls the agent harness, not the evaluation harness.
- The environment provides an isolated place of execution. Through a uniform interface it runs commands, transfers files, handles text, and provides network services.

The interfaces among the three are fixed, so the benchmark's code never has to be rewritten. You can compare several harnesses on one benchmark, use one harness on different benchmarks, or evaluate one model under different modes of interaction.

What connects the three and makes the trials run is its runtime, an asynchronous scheduler based on asyncio. It hands out tasks under a concurrency cap and saves results as they come in. When an interrupted evaluation is resumed, it skips the tasks that are complete and redoes only those that met a retryable error. Each task leaves a versioned transcript. An analyzer marks problematic samples from the transcripts and attributes the errors to the model side, the environment side, or the framework side. The runtime plus the analyzer is roughly what this book calls the evaluation harness.

Version 3 of the paper, from July 2026, says it supports more than 20 benchmarks in five classes of capability and lists 8 representative built-in harnesses [@chen2026agentcompass]. As of December 2026, the description in the code repository gives four parts (with the model added), more than 50 benchmarks, and more than 10 harnesses. The code is open source under the Apache 2.0 license. The first stable version, 1.0.0, was released on September 30, and the latest is 1.1.3 of December 4 [@agentcompass2026repo].

The paper says that the scores of one model fluctuate clearly when the harness is changed. Its Table 3 gives the numbers [@chen2026agentcompass]:

- GPT-5.5 on SkillsBench scores 49.52 with OpenClaw and 56.08 with OpenHands.
- DeepSeek-V4-pro on SWE-bench Multilingual scores 72.44 with Mini-SWE-agent and 61.78 with OpenHands.
- Some hardly change: GLM-5.2 on SkillsBench scores 53.19 and 52.63.

Each of these scores is the average of three runs, without an interval, so a difference of a few points shows nothing. For how large a difference a harness can make, see the data cited in [@sec-system-config] and [@sec-comparison].

A rough calculation shows the benefit of separation. Set for illustration, at the order of magnitude of the AgentCompass paper: 20 benchmarks and 8 harnesses. When the three are entangled, every combination needs its own script, 160 in all. Once they are separate, each benchmark needs one adapter and each harness needs one adapter, 28 in all. The real effort also depends on how hard each adapter is, but the growth is different. The number of scripts grows with the product of the two numbers, and the number of adapters with their sum.

The architecture of this book differs from AgentCompass in one place. AgentCompass puts the evaluate function in the benchmark, so grading is part of the benchmark. This book makes the grading pipeline a component of its own and has it read the read-only snapshots in the transcript store. The purpose is regrading: when a grader has a mistake, it is fixed and the stored snapshots are regraded, and the trials do not have to be redone ([@sec-code-grading]).

As of December 2026, Harbor is designed in this way too. A task can have its verifier, the program that checks the result, run in a separate container that receives only the artifacts the agent left behind. A changed verifier can regrade the recorded artifacts without starting the agent's environment, and so without spending any more on the system under test [@harbor2026docs].

The frameworks give these parts different names. For how Inspect's names correspond to the terms of this book, see @tbl-c02-names; for those of Harbor and AgentCompass, see @tbl-c21-names.

::: {.table #tbl-c21-names title="The names used by Harbor and AgentCompass and the terms of this book"}
| This book | Harbor | AgentCompass |
|---|---|---|
| Task | task | task specification (TaskSpec) |
| Task set, benchmark | dataset | benchmark |
| Grader | verifier | evaluate function |
| Agent harness | agent | harness |
| Environment | sandbox | environment |
| Trial | trial | one execution of one sample |
| Evaluation run | job (can combine several agents and models) | one RunRequest |
| Transcript | trajectory (ATIF format) | trajectory |
:::

## The data model: four kinds of record and their versions {#sec-architecture-data}

A result number has to be traceable back to every trial. Every trial has to be traceable back to the version of the task, the environment, the system under test, and the grader that it used. This takes only four kinds of record and a few keys, the fields that identify a record (@fig-c21-records).

- A **task** is keyed by task id plus task version.
- A **trial** is keyed by trial id. It points to the task version it worked on and carries the whole configuration at run time: the items of the system under test (the list in [@sec-system-config]); the image, data snapshot, and seed of the environment; and the version of the evaluation harness. It also records which trial and which attempt it is, how it ended, and how many tokens, how much money, and how much time it used.
- There is one **transcript** per trial, keyed by trial id, with a format version, a content hash, and a manifest of artifacts.
- A **grade** is keyed by trial id, grader id, and grader version. One trial can have several grade rows: every fix of the grader adds one, and old rows are not changed.

As of December 2026, Inspect's logs also treat scores in this way: each score keeps its complete edit history, with the original score and every later edit [@aisi2026inspectai].

```{figure}
//| figure: c21-records
//| label: fig-c21-records
//| fig-cap: "The four kinds of record (task, trial, transcript, and grade) and their keys. One task version has many trials; one trial has one transcript and several grade rows. The buttons choose a change: 'Grader fixed', 'New model snapshot', 'Task corrected', or 'Image rebuilt'. Records that gain new rows are framed in magenta, and the changed fields are marked in magenta; the text below says what is added, what is kept, and what it would cost by the simulated data of the companion coding project (one image per code repository is an assumption set for illustration)."
```

Every result row carries five kinds of version: the task version, the digest of the environment image, the harness versions (one for the agent harness and one for the evaluation harness), the grader version, and the model snapshot. There is only one reason. For two numbers to be comparable, everything except the item under study has to be the same. If the versions are recorded, it is possible to check whether they are the same; if not, one can only guess.

For an image, record the digest (sha256), which is computed from the image's content, and not the tag. A tag can be pointed at a new image; a digest cannot ([@sec-environments]). A model snapshot is one fixed version of a model. For it, record two things: the model identifier written in the request and the model identifier returned by the API, which are not necessarily the same. When the endpoint HAL used changed its model, not even the endpoint's name changed. In that case the model identifier does not help. All that can be checked afterwards is the inference provider and the date of the call, so these have to go into the trial row as well.

**Record the ending as it was.** By the rule of [@sec-environments], a trial ended by a limit that also exists in deployment counts as a failure. A termination that the agent did not cause is an infrastructure error, and the trial is redone once the cause has been found. Frameworks have default classifications of their own, which do not necessarily agree with this rule.

As of December 2026, Harbor's documentation maps every kind of error to three switches: whether to retry, whether to grade, and whether the reward, the score that the verifier writes, counts. By default, an agent that times out is graded as usual and its reward counts. Running out of memory is marked as retryable, is not graded, and its reward does not count. Automatic retry is off by default, however (the default number of retries is 0), so the trial enters neither the numerator nor the denominator [@harbor2026errors]. If the same memory limit also exists in deployment, then by the rule of this book the trial should count as a failure. The defaults can be changed in the configuration. The safer practice is to record the original ending in the trial row, leave how to count it to the analysis, and state it in the report.

Below are one trial record and its two grade rows, set for illustration; the model name is a placeholder.

```yaml
# One row of the trial table (coding project, set for illustration)
trial_id: t-000317
task: {id: C17, version: 9f2c41e}
system:
  model_requested: provider/model-x
  model_returned: model-x-20260601
  provider: provider
  region: eu-west
  reasoning_effort: medium
  agent_harness:
    name: h1
    version: 2.4.0
environment:
  image: repo-r04@sha256:3b7e90c1…
  data_snapshot: 2026-11-01
  seed: 3
eval_harness:
  name: inspect-ai
  version: 0.3.297
trial: 3
# Attempt 1 was cut off by a rate limit,
# recorded as an infrastructure error, and redone
attempt: 2
# declared_done, time_limit,
# token_limit, memory_limit,
# or infra_error
ending: declared_done
usage:
  tokens_in: 1184022
  tokens_out: 41310
  cost_usd: 2.41
  price_table: 2026-11-01
  seconds: 655
transcript:
  file: logs/run-a.eval
  sample: C17
  epoch: 3
  sha256: 81d04f2a…
---
# Two rows of the grade table;
# the key is trial id + grader + grader version
- trial_id: t-000317
  grader: hidden-tests
  grader_version: "1.3"
  outcome: failure
# The regrade after the grader was fixed
- trial_id: t-000317
  grader: hidden-tests
  grader_version: "1.4"
  outcome: success
```

The `trials.csv` of the companion data has only the result and the counts of each trial, without version columns and without transcripts ([@sec-projects]). That is enough for the statistics exercises; a real result store has to add these columns to every row. With them, the cost of a change also becomes clear. In the simulated data of the companion coding project:

- If a grader is fixed, all 2,280 transcripts are regraded without calling the system under test. Redoing all the trials would take about 2.87 billion tokens.
- If the model snapshot is replaced, the 300 trials of one system under test have to be redone, about 310 million tokens for `M1-H1`.
- If one task is corrected, 35 trials of that task are redone over the 7 systems under test.
- If an image is rebuilt, every task that uses the image is redone.

@fig-c21-records lists which rows each change adds.

## When a hosted model changes {#sec-architecture-hosted}

[@sec-variance] covered how to detect drift, the slow or one-way movement of scores over time. The identifier of the model snapshot is fixed, and an anchor set, a group of tasks kept for this purpose, is re-measured regularly. This section covers what to do with the old numbers in the result store once a change has been detected or announced.

A hosted model is one that a provider runs and that you call through an API. It changes under one name in four ways.

1. The inference provider quietly replaces the model, as Together AI did in HAL's case, with the endpoint's name unchanged [@kapoor2026holistic].
2. The way of serving differs under one name. Under OpenRouter's default settings, two successive calls may land on services with different quantization precision [@kapoor2026holistic].
3. The interface changes. OpenAI removed the stop_keyword parameter for o3 and o4-mini, which left several agent harnesses unable to run [@kapoor2026holistic]. In the API version 2026-10-21, Anthropic removed temperature, top_p, and top_k, and setting them returns a 400 error [@anthropic2026deprecations].
4. The model is retired. As of December 2026, Anthropic's documentation states that requests to a model fail after it is retired, and that publicly released models get at least 60 days' notice before retirement. It also acknowledges that this takes away models that researchers need for ongoing and comparative research [@anthropic2026deprecations]. OpenAI's deprecations page states that generally available models get at least 6 months' notice [@openai2026deprecations].

HAL's own models show the fourth way. The paper names its models by month of release; the snapshot identifiers below were matched to them by month. The dates of the Claude models are from Anthropic's documentation, which states that they apply only to the platforms Anthropic operates itself [@anthropic2026deprecations]:

- Claude-3.7 Sonnet (February 2025) and Claude Opus 4.1 (August 2025) are the two Claude models among the 9 that HAL selected [@kapoor2026holistic]. They match claude-3-7-sonnet-20250219, retired on February 19, 2026, and claude-opus-4-1-20250805, retired on August 5, 2026.
- Claude Sonnet 4 (claude-sonnet-4-20250514) was used on Online-Mind2Web, where the authors did not run Opus 4.1 for budget reasons [@kapoor2026holistic]. It was retired on June 15, 2026.
- Claude Opus 4 also appears in the leaderboards in the appendix. It was retired on the same day.

The dates of the OpenAI models are from OpenAI's deprecations page [@openai2026deprecations]:

- o4-mini-2025-04-16 was shut down on October 23, 2026.
- For o3-2025-04-16 and gpt-5-2025-08-07 the page lists December 11, 2026 as the shutdown date.
- For gpt-4.1-2025-04-14 it lists January 14, 2027.

On the APIs of these two companies themselves, these HAL scores can no longer be reproduced on the original models, or soon will not be.

The four ways have the same consequence: the results from before the change cannot be continued. They are not void. They remain a faithful record of that version, but they have to stay in the result store with their version. They do not go into one comparison table with results of the new version. Systems that are still to be compared are redone on the new snapshot.

**Re-baselining.** There is a notice period before a retirement, and it is the only window in which the old and the new snapshot can both run. Within the window, run the old and the new snapshot once each on the same tasks of the anchor set, and pair the results task by task. This measures the change that the new snapshot brings. Record it in the result store as a bridge between the old and the new stretch of results. The bridge holds only for the system it was measured on, as @fig-c21-rebaseline shows with the companion simulated data.

Suppose that the old snapshot M1 of the coding project is to be retired and replaced by M2. The project runs the model with two agent harnesses, H1 and H2. On all 60 tasks with 5 trials each, the success rate changes as follows:

- With H1 it changes by −14.7 percentage points, with a 95% interval of −22.1 to −7.2.
- With H2 it changes by +7.9, with an interval of +0.4 to +15.5. The lower limit is close to 0, so this counts as a small improvement at most. Simulated data can be checked against the true values set when they were generated, and there this change is +1.7.

A 95% interval is a range computed by a method that covers the true value in about 95% of repeated evaluations ([@sec-intervals]). The conclusion does not rest on the number for H2. It rests on the difference between the two changes. Subtracted task by task (H1 minus H2), it averages −22.6 percentage points, with an interval of −31.8 to −13.4, far from 0. Using the bridge measured with H1 to convert old results obtained with H2 would be off by more than twenty percentage points.

```{figure}
//| figure: c21-rebaseline
//| label: fig-c21-rebaseline
//| fig-cap: "Measuring the change caused by a snapshot swap on an anchor set, before the old snapshot is retired (simulated data). Each row is the paired change in success rate when the old model snapshot M1 is replaced by M2, with one agent harness; the segment is the 95% interval on the tasks of the anchor set. The last row is the task-by-task difference of the two changes. Hollow circles are the estimates on all 60 tasks with 5 trials each. The anchor set takes the first several tasks and the first several trials of each; the buttons change both, and the project. The horizontal axis is fixed for each project, and the intervals narrow as the anchor set grows. In the coding project, the changes with the two harnesses point in opposite directions."
```

A small anchor set makes a coarse bridge. With only 20 tasks and 3 trials each, the change with H1 is −23.3, with an interval of −42.8 to −3.8, almost 40 percentage points wide. With H2 the interval is −9.6 to +21.3 and includes 0. [@sec-variance] calculated that an anchor set of 60 tasks with 1 trial each can only detect changes of about 14 percentage points or more. For a bridge, start from the change you want to detect, and work backward to the number of tasks and trials ([@sec-comparison]).

Hosted models are not found only in the system under test. The simulated user of the travel project and the judge model of the open-ended research project may also be hosted models. When the model of a simulated user is retired, the environment has changed. The simulated user has to be checked again as in [@sec-simulated-users], and then the trials redone. When a judge model is retired, it has to be recalibrated as in [@sec-model-grading], and then the stored transcripts are regraded; the trials do not have to be redone. An open-weight model that you deploy yourself can truly be fixed, by the digest of its weight files. The price is that you maintain the inference service yourself ([@sec-system-config]).

There are four things to do. Record in the trial row the requested and the returned model identifier, the inference provider, the region, and the date of the call. Follow the provider's retirement notices and treat them as work to be scheduled. On receiving a notice, schedule the re-baselining within the window. Keep the old results with their versions.

## Existing frameworks {#sec-architecture-frameworks}

Existing tools fall into two classes. One is open-source evaluation frameworks: Inspect, Harbor, HAL's evaluation harness, and AgentCompass. They are organized around tasks, environments, and trials, and they are good at running trials in batches in isolated environments. The other is evaluation and tracing platforms for application development: LangSmith and Langfuse. They are organized around traces from production, data sets, and experiments. They are good at turning records of production calls into data sets, organizing human review, and comparing two versions of an application. The two classes are moving closer: LangSmith already offers hosted sandboxes in which Harbor tasks can be run [@langchain2026langsmith]. All facts below were checked against each vendor's documentation of December 2026; for more frameworks and version details, see [@sec-app-frameworks].

**Inspect** is developed by the UK AI Security Institute and Meridian Labs, and it is what [@sec-first-run] used; as of December 2026, the latest version is 0.3.297 of December 9 [@aisi2026inspectai]. Besides its built-in agents, it can connect agents written elsewhere through its agent bridge. These can be Python agents that run in the same process, or agents written in any language that run in the sandbox, such as Claude Code and Codex CLI. The model calls of a connected agent are all intercepted and written to a transcript in the same format. Tools that the agent executes itself, such as a shell of its own, appear only in the model calls it reports.

Very long trials can turn on checkpoints. Inspect then periodically saves the agent's state, the files in the sandbox, and the event history, and a failed sample that is retried continues from the latest checkpoint. State in process memory and side effects on the outside are not included. Checkpoints need support from the agent harness. The built-in react() and deepagent() have it; an agent you write yourself has to call the checkpoint interface on every turn, as the documentation describes.

**Harbor** comes from the authors of Terminal-Bench and is open source under the Apache 2.0 license; as of December 2026, the latest version is 0.28.0 of December 3 [@harbor2026docs]. Its basic unit is the task: a directory that holds the instructions for the agent, the definition of the environment, and a verifier program that writes out a reward. A trial is one attempt of one agent at one task, and a job is a batch of trials.

Harbor comes with a set of agents already connected, from Claude Code, Codex, and OpenHands to mini-swe-agent. You can also write your own, either installed to run inside the task environment or acting from outside through the environment interface. Locally it uses Docker by default, and remotely it can run thousands of environments in parallel through services such as Daytona and Modal. Transcripts are stored as ATIF (Agent Trajectory Interchange Format), a JSON format shared across agents, currently at version 1.8. Since March 2026, the tasks and data sets published to its registry have all been versioned by digest, revision number, and optional tag.

**HAL's evaluation harness** is the code of the infrastructure in the sidebar. Its interface is the simplest: an agent is a Python function that returns results by task id. Before results are uploaded, transcripts are encrypted automatically, to keep the content of benchmarks from flowing into the training data of models [@princeton2026halharness]. The repository has been archived since July 1, 2026. It is suited to being read as a reference design, and not as the base of a new evaluation. **AgentCompass** was described in [@sec-architecture-separation].

**LangSmith** is LangChain's platform. It can be deployed in the cloud, as a hybrid, or self-hosted, where self-hosting is an add-on to the enterprise plan [@langchain2026langsmith]. An experiment in LangSmith is the evaluation result of one version of an application on one data set. Any change to the data set's examples automatically creates a new version. `num_repetitions` runs each example repeatedly. The interface shows the average of each score, and opening it shows the score of each run and the standard deviation. Its evaluators include human, code, judge model, and pairwise comparison. In an annotation queue, where items wait for people to grade them, you can specify a rubric and set how many reviewers each item needs.

**Langfuse** is an open-source platform based on OpenTelemetry, a common standard for traces, that you can deploy yourself (most simply with Docker Compose). Its code is released under the MIT license except for the ee directory, and it has belonged to ClickHouse since January 2026 [@langfuse2026docs]. Every addition, deletion, or change in a data set creates a new version, which can be retrieved by time. In an experiment, the SDK feeds the data set item by item into a task function that you write yourself. Cost has two sources, the amount reported with the call and the amount inferred from model prices. When both exist, the reported one takes precedence.

@tbl-c21-fw-agent, @tbl-c21-fw-grade, and @tbl-c21-fw-cost set these six tools side by side on six dimensions. They are not a ranking. The tables say only what each vendor's documentation states, and what the documentation does not mention is not necessarily impossible. When choosing, read them by the needs of your own project. The robot project, for example, looks at the isolation column first, and the open-ended research project at grading and collaboration.

::: {.table #tbl-c21-fw-agent title="Connecting agents, and isolation (as of December 2026, by each vendor's documentation)"}
| Framework | Connecting agents | Isolation |
|---|---|---|
| Inspect | Built-in agents and solvers you write; the agent bridge connects Python agents in the same process, or agents in any language in the sandbox | One sandbox instance per trial: Docker built in; extensions for Kubernetes, Modal, Daytona, Proxmox virtual machines, and others; running on the local machine gives no isolation |
| Harbor | A set of agents already connected; agents you write are installed to run in the environment, or act from outside through the environment interface | One isolated environment per trial: locally Docker (default), Podman, and others; remotely Daytona, Modal, and others |
| HAL's evaluation harness (archived) | One Python function that returns results by task id | Three levels: local machine, Docker, Azure virtual machine |
| AgentCompass | The harness is a separate layer: call the model directly, or use Claude Code, Codex, OpenHands, and others | Local process, Docker, remote sandbox |
| LangSmith | Traces your own application; an experiment calls the application from your own code | Has hosted sandboxes, which can run Harbor tasks |
| Langfuse | Traces your own application (OpenTelemetry); the SDK feeds the data set into your own task function | The documentation does not mention execution isolation |
:::

::: {.table #tbl-c21-fw-grade title="Extending graders, and transcript formats (as of December 2026, by each vendor's documentation)"}
| Framework | Extending graders | Transcript format |
|---|---|---|
| Inspect | Graders you write; existing logs can be regraded, and scores keep their edit history | `.eval` log (binary, usually about 1/8 the size of the JSON) or JSON |
| Harbor | The verifier is a script in the task that writes out a reward; it can run in a separate container and regrade recorded artifacts | ATIF 1.8, JSON: messages, reasoning, tool calls, observations, usage |
| HAL's evaluation harness (archived) | The benchmark provides a grading program by the agreed convention | Weave records every call, grouped by task; encrypted before upload |
| AgentCompass | The evaluate function in the benchmark; an analyzer looks for anomalies in the transcripts | Versioned transcript: reasoning, tool calls, environment feedback, tokens, and latency |
| LangSmith | Human, code, judge model, pairwise comparison, and others | Trace records |
| Langfuse | Judge model, annotation queue; scores you compute yourself can also be written through the API | Trace records (OpenTelemetry) |
:::

::: {.table #tbl-c21-fw-cost title="Cost tracking and team collaboration (as of December 2026, by each vendor's documentation)"}
| Framework | Cost tracking | Team collaboration |
|---|---|---|
| Inspect | Computed from tokens and prices you supply; the spend limit is not a hard limit | With logs on shared storage such as S3, several people can view logs in progress; can be packaged as static web pages; the documentation does not mention accounts or permissions |
| Harbor | Transcripts can carry tokens and cost (optional ATIF fields), and the viewer shows cost | Local viewer; job results can be uploaded to Harbor Hub for sharing |
| HAL's evaluation harness (archived) | Counts tokens and cost automatically, whatever the inference provider | Once took one command from evaluation to updating the leaderboard (results are no longer accepted); transcripts are encrypted and uploaded to Hugging Face Hub |
| AgentCompass | Records usage and latency; the documentation does not mention cost | The documentation does not mention it |
| LangSmith | Automatic for the main providers; custom prices and costs can be set | Cloud, hybrid, or self-hosted; annotation queues, with several reviewers per item if wanted |
| Langfuse | Prefers the reported cost, otherwise infers it from model prices | Cloud or self-hosted; annotation queues |
:::

**Exchanging task formats.** Inspect Harbor, from Meridian Labs, lets tasks in Harbor's format run directly in Inspect, for example `inspect eval inspect_harbor/terminal_bench_2`. As of December 2026, the latest version is 1.0.1 of December 8. Since 1.0.0 in September, it no longer depends on Harbor's code and reads the tasks with an adapter of its own [@meridian2026harbor]. The mapping is direct. A Harbor task becomes an Inspect sample, the instructions become the input, and the environment directory becomes the sandbox specification. The test script becomes the grader, and the reference solution becomes a solver used for self-checking.

This lowers the cost of changing frameworks, but the exchange is not complete. Multi-step tasks and Windows tasks fail with an error. MCP servers declared in a task are not handed to the agent, and skill directories are not copied over; these two only give a warning. The time limit a task sets for the agent is ignored. Errors are handled differently as well: Inspect by default stops the whole evaluation at the first sample that errors, while Harbor continues. To match Harbor, add `--no-fail-on-error`; samples that error are then written to the log and not counted in the accuracy. Before changing frameworks, check your own tasks against this list item by item.

## Three gaps {#sec-architecture-gaps}

The tools above leave three gaps.

**Tools for reading large numbers of transcripts.** The viewers that come with the frameworks show one trial at a time. Inspect View lists the samples, and you open one to read it; Harbor's viewer shows the transcript, reward, cost, and duration of one trial. By the estimate in [@sec-first-run], reading one transcript takes 6 to 12 minutes. One evaluation run of the companion coding project (one system under test, 60 tasks, 5 trials each) has 300 trials, and reading them all takes 30 to 60 hours. The 7 systems under test in the simulated data have 2,280 trials in all. Reading every one takes 228 to 456 hours, six to eleven weeks of full-time reading for one person.

What people read is therefore a sample ([@sec-transcripts]). Finding one class of behavior in all the transcripts needs another kind of tool. Inspect Scout, from Meridian Labs, checks transcripts in batches with scanners, programs that search each transcript with a judge model or for a text pattern. It can read records from Inspect, LangSmith, Harbor, Claude Code, and other sources, and its documentation states that the accuracy of a scanner can be tested against human-annotated examples [@meridian2026scout]. Transluce's Docent is a platform for analyzing agent behavior that you can deploy yourself [@transluce2026docent]; HAL used it to check 1,634 transcripts [@kapoor2026holistic]. Tools of this kind are recent. A scanner that uses a judge model has to be calibrated as in [@sec-model-grading]. For how to read and how to attribute, see [@sec-transcripts].

**Frameworks for robot evaluation.** None of the general frameworks this chapter looked at handles a simulator cluster, video, and the scheduling of real robots together. Harbor's viewer can play the recording `agent/recording.mp4` in a trial's directory, but the documentation states that Harbor does not generate this file [@harbor2026docs]. Inspect's checkpoints save the files in the sandbox and not side effects on the outside, so the state of a real robot is not included [@aisi2026inspectai].

What robotics has is systems that each solve one step. AutoEval makes evaluation on real robots mostly unattended, with learned policies that reset the scene and a classifier that judges success or failure ([@sec-environments-robot]). RoboArena spreads double-blind paired evaluation over real robots at 7 institutions [@atreya2025roboarena]. SIMPLER uses simulation to evaluate policies trained in the real world [@li2024simpler]. For now, you have to build the simulation scheduling, real-robot scheduling, and video storage of the robot project yourself.

**Frameworks released by Chinese institutions.** OpenCompass, from the Shanghai AI Laboratory, is an evaluation platform for large language models. Its paper describes it as one-stop, extensible, and supporting high concurrency, and the abstract does not mention agents [@arxiv2026opencompass]. The framework for agents is AgentCompass from the same institution, which was described above and is included in the three tables. For embodied intelligence, that is, robots and other agents with a body, there is FlagEval-Robo, released by the Beijing Academy of Artificial Intelligence (BAAI) in August 2026. It is an evaluation system that combines simulation with real robots, and it has published two leaderboards, one for simulation and one for real robots [@baai2026flagevalrobo]. The release article does not say whether readers can use it to run tasks of their own, so it is not included in the tables.

## Build your own or use what exists {#sec-architecture-build}

The default answer is to use what exists. The simplest option is an open-source framework plus a directory for transcripts. Each evaluation run gets a subdirectory that holds the framework's logs, a configuration file that states all the versions, and the output of the analysis scripts. The `code/first-run/` of [@sec-first-run] already looks like this. A reason to build has to be specific to one component. The existing framework may not be able to express the structure of the task, meet the isolation requirements, or carry the scale. The data may not be allowed to leave your hands, or the grading may need people. Whichever of these you meet, build only the one component that is missing and keep using the framework's for the rest (@tbl-c21-build).

HAL's numbers show both sides of this account [@kapoor2026holistic]. One side is the price of not sharing components. Before HAL, connecting one benchmark could take one person-week, so by a rough calculation their 9 benchmarks would take about 9 person-weeks. Once a uniform convention was fixed, each benchmark came down to a few hours. The other side is the price of building. They needed hundreds of virtual machines, some of them with GPUs, and no ready-made program to manage them existed at the time. So they wrote one for Azure virtual machines from scratch, which the paper calls no small engineering effort. For logging and model interfaces they used the existing Weave and LiteLLM, and a defect in Weave also held them up for months.

With an existing component, you wait for someone else to fix its defects; with one you built, the maintenance falls on you. HAL's repository was archived less than nine months after the paper was released, with a note that the team is now focusing on the reliability of agents [@princeton2026halharness]. To reach the same scale today, look first at the cloud sandbox services that Harbor and Inspect already connect to. Write your own only after confirming that they are not enough.

::: {.table #tbl-c21-build title="When to build only one component yourself"}
| Ask first | If the answer is no, build only |
|---|---|
| Can the structure of the task be expressed: multiple steps, multi-turn dialogue, simulated users, long horizons, physical scenes? | An environment plug-in or a task adapter. Example: the travel project writes the simulated user as part of the environment |
| Are isolation and hardware sufficient: network policy, GPU, Windows, real robots? | A sandbox plug-in; for real robots, separate scheduling and reset. Example: the robot project |
| Can the scale and duration be carried: concurrency, resuming after an interruption? | A connection to cloud sandboxes, with checkpoints and resume added. Example: a trial of the long-running business project takes several hours |
| May the transcripts be handed to the framework or platform, given any user data or internal code in them? | Self-host, or use only the open-source part |
| Can the grading do without people? | Connect an annotation queue, or build a grading queue. Example: expert grading in the open-ended research project |
:::

## Systems for the five projects {#sec-architecture-projects}

Switch the project in @fig-c21-architecture to see where the systems of the five projects are the same and where they differ.

The **coding and operations project** is closest to the default design of the frameworks. A task is a snapshot of a code repository plus hidden tests, the environment is an image fixed by digest, and grading runs the tests in a separate container. The task formats of Harbor and Inspect can both express this. What you have to add yourself is resources. The guaranteed allocation and the hard limit of [@sec-environments] are written into every task. How to count running out of memory is decided by the deployment, not by the framework's default.

The **travel project** adds a simulated user and a booking backend that can be reset, and both belong to environment provisioning ([@sec-simulated-users]). The simulated user is another model, and its snapshot, prompt version, and persona all have to go into the trial row. Harbor has a simulated user feature. The agent on the user's side receives the task instructions, the agent under test can learn the task only from the dialogue, and the verifier runs after the dialogue ends. As of December 2026, the side under test supports only six agents bridged through ACP, and one example in the documentation takes about 50 minutes [@harbor2026docs]. If the agent of your travel project is not among them, you have to write the simulated user yourself as part of the environment. Grading uses a judge model, and the calibration sample needs a version too ([@sec-model-grading]).

A trial of the **long-running business project** is very long. In the companion simulated data, the 240 trials average about 4.2 hours and 33 million tokens each. Of these, 12 were interrupted midway (8 by API rate limits, 4 by simulator errors). At the interruption they had on average reached day 179 of the business, with a median of day 206. These 12 trials used about 210 million tokens, 2.6% of all tokens. If they are redone from the start, all of this is wasted. With checkpoints, only the part after the last checkpoint is lost.

A checkpoint has to save everything needed to continue a trial: the agent's message history, the state of the simulator, and the state of the random number generator. Inspect's checkpoints save the agent's state and the files in the sandbox, and not state in process memory or side effects on the outside [@aisi2026inspectai]. The simulator therefore has to write its own state into the sandbox's file system or provide an interface for saving and restoring it. The agent harness of this project is one you write yourself, and it also has to call the checkpoint interface on every turn, as the documentation describes. Otherwise the agent's state is not saved even with checkpoints turned on. The trial row of a resumed trial has to state which checkpoint it continued from. The daily funds have to go into the store too; the `daily.csv` of the companion data is such a table.

Grading in the **open-ended research project** needs experts ([@sec-human-grading]). The grading pipeline has to have a queue for human grading. The queue assigns transcripts, records each expert's score and the version of the rubric used, and arranges a second expert when needed. The annotation queues of LangSmith and Langfuse provide this part, and building one yourself is not hard either. What matters is that the experts' grades and the judge model's grades are stored separately and that the judge model is calibrated against the experts' grades. The compute budget of each topic is enforced by the scheduler, and using it up is an ending at the limit.

The **robot project** differs most. The simulation part needs a simulator cluster, usually with GPUs; the 690 simulation trials of the companion simulated data take about 26 hours one after another. Each trial leaves a video. Set for illustration, recording a trial of about 136 seconds on average at 720p, 30 frames per second, and about 3 Mbit/s gives about 50 MB (136 × 3 ÷ 8 ≈ 51). One evaluation run (one policy on 30 tasks under nominal parameters, 5 times each, 150 trials in all) gives about 7.5 GB, and all 690 trials of the simulated data about 35 GB. The transcript store therefore has to be designed as object storage and cannot be just a log directory.

Simulation has seeds and can be reproduced. A real robot has no seed and no snapshot, and resetting depends on people or on a reset policy ([@sec-environments]). The scheduler has to queue the real robots, record the operator and the way of resetting, and alternate the policies being compared within the same time slot. For now you have to build all these parts yourself. For the task registry, the result store, and the analysis interface, the framework's can be used as they are.

::: {.principle}
**Question**: Which components make up an evaluation system, and should you build it yourself or use what exists?

**Principle**: The benchmark (tasks and graders), the agent harness, and the environment are kept separate, and the evaluation harness connects them. Grading is separated from execution and reads read-only snapshots, so that the stored transcripts can be regraded after a grader is fixed. Every result row carries the task version, the digest of the environment image, the versions of the two harnesses, the grader version, and the model snapshot (the requested and the returned identifier). The ending is recorded as it was, and how to count it is decided at analysis. When a hosted model has been replaced or is about to be retired, old results are kept with their versions, and systems that are still to be compared are redone on the new snapshot. Before the retirement, the change is measured by a paired comparison on an anchor set. Use an existing framework first; on meeting a specific limitation, build only the one component that is missing.

**Simplest option**: An existing open-source framework, plus a directory for transcripts: one subdirectory per evaluation run, with the framework's logs and a configuration file that states all the versions.
:::

## Design exercises {#sec-architecture-exercises .unnumbered}

::: {.exercise #exr-c21-1 title="Draw the evaluation system of your project"}
Draw the architecture of the evaluation system for the project you chose. Mark the inputs, outputs, and versions to record of each component, and write down the limitations of the framework you chose.

1. Draw it. Start from the eight components of @fig-c21-architecture and add or remove by project. Which components are the same as in the general design, and which have to take another form, such as a simulated user, a simulator cluster, checkpoints, or an expert grading queue?
2. Label it. For each component write the inputs, the outputs, and the versions to record; mark with arrows which component the data flow from and to.
3. Write one row of records. Following the example in this chapter, write a complete trial row and its grade rows for one trial of the project; for every field, be able to say which component writes it.
4. Choose a framework. Pick one from @tbl-c21-fw-agent to @tbl-c21-fw-cost, check the items that matter to the project in its documentation, and write down the version of the documentation and the date you consulted it. List what it cannot do, and decide by @tbl-c21-build the only component to build yourself.
5. Write a retirement plan. For each hosted model used in the system under test, the simulated user, or the judge model, write one sentence about what happens after a retirement notice. Say how large an anchor set and how many trials per task will be used within the window to re-baseline, and how large a change has to be detected.

For the emphasis in each project, see [@sec-app-exercises-c21-1] of [@sec-app-exercises].

Scale and estimate: a paper exercise that runs no agent, 0 tasks, 0 trials, 0 tokens; about 1 to 2 hours to read the documentation, and about 2 to 3 hours to draw and to write the records.
:::

## Further reading {#sec-architecture-reading .unnumbered}

- @kapoor2026holistic: what infrastructure it takes to run agent evaluations at scale, and in the appendix 12 obstacles actually met.
- @chen2026agentcompass: an evaluation framework that separates the benchmark, the harness, and the environment; how its runtime resumes, and how its analyzer classifies errors.
- @harbor2026docs: the task format, the classification of errors, separate verifiers and regrading, and the ATIF transcript format; how one framework documents each of these.
- @aisi2026inspectai: Inspect's documentation, the sections on the agent bridge, sandboxes, checkpoints, and logs.
- @meridian2026harbor: how Harbor tasks are mapped when they run in Inspect and what is not supported, which shows how the two frameworks differ.
- @anthropic2026deprecations: one provider's rules and dates for retiring models, and the costs it acknowledges.
