---
status: done
synopsis: "The evaluation frameworks and tools this book mentions: evaluation frameworks and tracing platforms, tools for reading transcripts, robot evaluation, execution and sandboxes, scenario generation and benchmark audits, statistical analysis, and the companion code. Each entry states what the tool does, its maintainer and region, its license, and its status, checked against public pages as of December 16, 2026, and points to the chapters that discuss it."
---
# Catalog of Frameworks and Tools {#sec-app-frameworks}

Before choosing an evaluation framework, a few questions usually have to be answered: does it handle sandboxes, can the graders be replaced, can it repeat trials and does it give intervals, what is its license, and who maintains it now. This appendix lists in one place the tools that the text of this book mentions. Each entry states what the tool does, its maintainer and region, its license and status, and the section of the text that covers it. The entries are only for looking things up; the reasoning is in the chapters they point to.

What is included is software and services that readers can use to build, run, grade, read, or monitor an evaluation. The agent harnesses under test, inference providers, and inference engines are not included. For a project that is both a benchmark and evaluation code, only the code is listed here; the benchmark side is in [@sec-app-benchmarks]. The text also mentions some names outside this scope, such as harnesses under test, inference providers, and the judge models that come with a benchmark; the last section lists the common kinds among them and the reason they are not included.

Maintainers, licenses, versions, and statuses were all checked against public pages read on December 16, 2026: the latest commit on the default branch of the code repository, the latest version on PyPI, and the project's own documentation. The repositories, branches, and commits used are listed in [@sec-app-frameworks-record]. CAISI's transcript review tools and Clio have only an article or a paper, which gives no code repository; their license is given as 'not checked', and the rest of their entries rests on the sources cited in the text. 'Not documented' means that the documentation does not say, which is different from the tool being unable to do it; 'no license file' means that no license file was found in the repository.

The region is that of the maintainer on the day of the check, by the three tables of [@sec-governance-regions] or the maintainer's own pages. Where neither states it, the entry says 'Not stated'; a project hosted by an open-source foundation with participants from many countries says 'International'. Where a project has changed maintainers, the maintainer column gives the earlier one in parentheses. The regions in [@sec-app-benchmarks] follow another rule, the first affiliation of the first author when the benchmark was released, so one project may differ between the two places. RoboArena is an example: Appendix D gives North America, by the first affiliation of its first author; here the maintainers are researchers at several universities who state no region, so the entry says 'Not stated'. The tables rank nothing and do not judge which tool is better. Frameworks change quickly: before using one, open its repository from the verification record again.

::: {.table #tbl-app-e-counts title="Number of entries by group and region (as of December 16, 2026)"}
| Group | Entries | By region |
|---|---|---|
| Evaluation frameworks | 8 | China 2, Europe 2, North America 4 |
| Evaluation and tracing platforms | 4 | North America 3, International 1 |
| Tools for reading transcripts | 8 | Europe 1, North America 6, This book 1 |
| Robot evaluation | 8 | North America 7, Not stated 1 |
| Execution and sandboxes | 13 | China 1, Europe 2, North America 7, International 2, Not stated 1 |
| Scenario generation and benchmark audits | 6 | North America 5, Not stated 1 |
| Statistical analysis | 3 | Europe 1, North America 1, This book 1 |
| Companion code | 7 | This book 7 |
| All (each counted once) | 55 | China 3, Europe 6, North America 33, International 3, Not stated 3, This book 7 |
:::

@fig-app-e-catalogue filters these entries by group, region, function, and license, and each card links to the chapters that discuss the tool. Where the page does not run scripts, read the tables below; their content is the same.

```{figure}
//| figure: app-e-catalogue
//| label: fig-app-e-catalogue
//| fig-cap: "The entries of this appendix, which can be filtered by group, region, three functions, and an open license; all the conditions chosen hold at once. The data are the same as in the tables below and come from the same catalog: licenses, maintainers, and regions are as of December 16, 2026, and entries that rest on the text are marked as not checked. A function is recorded only where the documentation read or the text states it; one that is not recorded may still be possible. An open license means that the code listed is released under MIT or Apache-2.0; a commercial service that opens only its client does not count."
```

@tbl-app-e-functions shows which entries carry each of the three functions and the open license used for filtering.

::: {.table #tbl-app-e-functions title="Entries recorded under each filter (as of December 16, 2026)"}
| Filter | Entries |
|---|---|
| Reads transcripts | Inspect, Harbor, AgentCompass, LangSmith, Langfuse, Inspect View, Harbor's viewer, Inspect Scout, Docent, CAISI's transcript review tools, MAST, Clio, Companion transcript script |
| Reports intervals | Inspect, HiBayES, METR's eval-analysis-public, Companion statistics scripts, <code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">compare.py</span> <span class="nb">--gate</span></code> |
| Isolates trials | Inspect, Harbor, Inspect Harbor, HAL's evaluation harness, AgentCompass, LangSmith, Docker Engine (moby) and Docker Compose, Podman, Kubernetes, gVisor, Firecracker, Docker Sandboxes, Inspect's Kubernetes sandbox, Inspect's Proxmox sandbox, Modal, E2B, Daytona, <code><span class="nb">code</span>/<span class="nb">first-run</span></code> |
| Open license | Inspect, Harbor, Inspect Harbor, AgentCompass, OpenCompass, COMPL-AI, τ²-bench's grading code, Langfuse, W&B Weave, OpenTelemetry semantic conventions for generative AI, Inspect View, Harbor's viewer, Inspect Scout, Docent, AutoEval, RoboArena, SIMPLER, RobotArena ∞, WorldGym, OmniGibson (BEHAVIOR-1K), ManiSkill3, Habitat 3.0 (habitat-lab), Docker Engine (moby) and Docker Compose, Podman, Kubernetes, gVisor, Firecracker, Inspect's Kubernetes sandbox, Inspect's Proxmox sandbox, LiteLLM, Petri, Bloom, Reasoning Gym, verifiers and Environments Hub, SWE-smith, BenchJack, HiBayES |
:::

## Evaluation frameworks {#sec-app-frameworks-general}

Open-source frameworks organized around tasks, environments, and trials; they are good at running trials in batches in isolated environments ([@sec-architecture-frameworks]).

::: {.table #tbl-app-e-framework title="Evaluation frameworks (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| Inspect | Organizes an evaluation by tasks, solvers, and scorers; has built-in agents, and connects agents written elsewhere through the agent bridge; one sandbox instance per trial [@aisi2026inspectai]. See [@sec-first-run-inspect], [@sec-architecture-frameworks], and [@sec-execution-isolation] | Europe: UK AI Security Institute, Meridian Labs; MIT; latest commit December 16, 2026 |
| Harbor | A task is a directory: an instruction, an environment definition, and a verifier that writes a reward; a set of agents is already connected; runs locally on Docker, and remotely in parallel through cloud sandboxes; stores transcripts as ATIF [@harbor2026docs]. See [@sec-architecture-frameworks], [@sec-architecture-separation], and [@sec-execution-failures] | North America: The Terminal-Bench authors; Apache-2.0; latest commit December 16, 2026 |
| Inspect Harbor | Lets tasks in the Harbor format run in Inspect; multi-step tasks and Windows tasks are not supported, and a task's MCP servers and skill directories are not passed on [@meridian2026harbor]. See [@sec-architecture-frameworks] | North America: Meridian Labs; MIT; latest commit December 15, 2026 |
| HAL's evaluation harness | An agent is a Python function that returns results by task id; uses Weave to record calls and LiteLLM to reach models, and counts cost automatically; encrypts transcripts before upload [@princeton2026halharness]. See [@sec-architecture] and [@sec-architecture-frameworks] | North America: Princeton University and others; no license file; archived July 1, 2026 |
| AgentCompass | Splits benchmark, harness, and environment into three independent parts; the harness can call a model directly, or be an existing agent such as Claude Code, Codex, or OpenHands; <code><span class="nb">agentcompass</span> <span class="nb">view</span></code> shows transcripts step by step in a browser [@chen2026agentcompass; @agentcompass2026repo]. See [@sec-architecture-separation], [@sec-architecture-frameworks], and [@sec-governance-regions] | China: Shanghai AI Laboratory; Apache-2.0; latest commit December 16, 2026 |
| OpenCompass | An evaluation platform for large language models, connected to more than 100 datasets; the paper's abstract does not mention agents [@arxiv2026opencompass]. See [@sec-architecture-gaps] and [@sec-governance-regions] | China: Shanghai AI Laboratory; Apache-2.0; latest commit December 14, 2026 |
| COMPL-AI | An evaluation framework that maps its tests to the EU AI Act and the code of practice [@complai2024repo]. See [@sec-governance-regions] | Europe: ETH Zurich, INSAIT, LatticeFlow AI; Apache-2.0; latest commit November 19, 2026 |
| τ²-bench's grading code | Grades by replaying the agent's tool calls in the current environment code and comparing with the final state rebuilt from the reference transcript; the changelog states which scores can be compared, and <code><span class="nb">tau2</span> <span class="nb">evaluate-trajs</span></code> regrades [@sierra2026tau2changelog]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-grading-pipeline-regrade] | North America: Sierra; MIT; latest commit December 15, 2026 |
:::

## Evaluation and tracing platforms {#sec-app-frameworks-platforms}

Platforms and conventions organized around production traces, datasets, and experiments; they are good at turning production calls into datasets, organizing human review, and comparing two versions of an application ([@sec-architecture-frameworks], [@sec-tracing]).

::: {.table #tbl-app-e-platform title="Evaluation and tracing platforms (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| LangSmith | Tracing, versioned datasets, experiments, and annotation queues; evaluators are human, code, judge model, and pairwise comparison; online evaluators score traces at a sampling rate [@langchain2026langsmith; @langchain2026online]. See [@sec-architecture-frameworks], [@sec-tracing-graders], and [@sec-tracing-sampling] | North America: LangChain; commercial service, SDK under MIT; SDK 0.17.0 (December 16, 2026), old SDK repository archived November 11, 2026 |
| Langfuse | Tracing based on OpenTelemetry, versioned datasets, experiments, and annotation queues, and also online evaluation rules; can be self-hosted [@langfuse2026docs; @langfuse2026online]. See [@sec-architecture-frameworks], [@sec-tracing-graders], and [@sec-tracing-sampling] | North America: ClickHouse (since January 2026; before that, the independent company Langfuse); MIT (except the ee directory); latest commit December 15, 2026 |
| W&B Weave | A logging library that records model calls; HAL used it to record every call and group the calls by task, and one of its defects delayed HAL by several months [@kapoor2026holistic]. See [@sec-architecture] and [@sec-architecture-build] | North America: CoreWeave (Weights & Biases is now part of its CoreWeave Forge); Apache-2.0; latest commit December 11, 2026 |
| OpenTelemetry semantic conventions for generative AI | Specifies how an agent's turn, a model call, and a tool call are named in a trace and which attributes they carry; its first standalone version came in November 2026 [@otel2026genai]. See [@sec-tracing-model] | International: An open-source project under the CNCF; Apache-2.0; latest commit December 16, 2026 |
:::

## Functions of six tools compared {#sec-app-frameworks-functions}

Chapter 21 compares Inspect, Harbor, HAL's evaluation harness, AgentCompass, LangSmith, and Langfuse by how agents are connected, isolation, grader extensions, transcript format, cost accounting, and team collaboration (@tbl-c21-fw-agent, @tbl-c21-fw-grade, @tbl-c21-fw-cost). The three tables below compare the same six tools on six other points: how a task is defined, which kinds of graders there are, whether each task can have repeated trials and a fixed seed, whether intervals are given, whether online grading is possible, and whether stored transcripts can be regraded. The content follows the documentation of each tool on December 16, 2026.

::: {.table #tbl-app-e-fn-tasks title="Task definition and graders (as of December 16, 2026, by each tool's documentation)"}
| Framework | Task definition | Graders |
|---|---|---|
| Inspect | Tasks written in Python: dataset, solver, scorer; the sandbox is configured separately | Code; built-in judge model scorers (`model_graded_qa` and others); a score changed by a person keeps its edit history |
| Harbor | A task directory: instruction, environment, verifier; datasets are versioned | Verifier (code); `rewardkit` can be given judge models and agent judges; human grading not documented |
| HAL (archived) | The benchmark provides tasks and a grading program by convention | The benchmark's own grading program; judge models and human grading not documented |
| AgentCompass | The benchmark reads its raw data into a uniform task specification, with an `evaluate` function | The `evaluate` function (code); judge models and agent judges; human grading not documented |
| LangSmith | Examples in a dataset, where every change makes a new version; an experiment calls your own application | Human, code, judge model, pairwise comparison; annotation queues |
| Langfuse | A versioned dataset, which the SDK passes item by item to a task function you write | Judge models, annotation queues, scores you compute and write through the API |
:::

::: {.table #tbl-app-e-fn-stats title="Repeated trials and statistics (as of December 16, 2026, by each tool's documentation)"}
| Framework | Repeated trials and seeds | Statistics and intervals |
|---|---|---|
| Inspect | Repeats with `epochs`; the reducers include `mean`, `pass_at_k`, and `pass_k_k`; <code><span class="nb">--seed</span></code> works only with some inference providers | `stderr` (by cluster if wanted), `bootstrap_stderr`, `ci()` (t or bootstrap), `ci_wilson()` |
| Harbor | <code><span class="nb">-k</span></code> sets the number of attempts per task; seeds not documented | By default the mean reward over tasks, with a missing one counted as 0, which `metric.py` can change; intervals not documented |
| HAL (archived) | Not documented | Not documented |
| AgentCompass | `execution.attempts` sets k, and gives `avg@k`, `pass@k`, and `all@k`; seeds not documented | Mean weighted by sample or by category; intervals not documented |
| LangSmith | `num_repetitions` repeats each example and shows the mean and standard deviation; seeds not documented | Mean and standard deviation; intervals not documented |
| Langfuse | Not documented | Run-level evaluators compute the summary themselves (for example mean accuracy); intervals not documented |
:::

::: {.table #tbl-app-e-fn-online title="Production monitoring and regrading (as of December 16, 2026, by each tool's documentation)"}
| Framework | Production monitoring | Regrading existing transcripts |
|---|---|---|
| Inspect | Production monitoring not documented; while trials run, the experimental Sentinels can be attached to watch calls | <code><span class="nb">inspect</span> <span class="nb">score</span></code> regrades existing logs, and the scores keep their edit history |
| Harbor | Not documented | A changed verifier regrades the recorded artifacts without starting the agent's environment |
| HAL (archived) | Not documented | Not documented |
| AgentCompass | Not documented | <code><span class="nb">agentcompass</span> <span class="nb">summary</span></code> recomputes the summary from existing per-task results without running the grading again; regrading with a changed grader not documented |
| LangSmith | Online evaluators: grade a single run or a whole conversation, with a sampling rate that can be set | Pass the experiment's name or ID to `evaluate()` in place of the application under test; the new evaluators run on the transcripts the original experiment recorded, without running the application again (Python SDK only) |
| Langfuse | Online evaluation rules: grade a single operation or a whole trace, with an adjustable sampling rate | Batch evaluation: select past operations or traces and hand them to a judge model evaluator to grade afterward |
:::

## Tools for reading transcripts {#sec-app-frameworks-transcripts}

For how to sample, code, and attribute, see [@sec-transcripts]. A framework's own viewer reads one transcript at a time and suits manual spot checks. Scanners and analysis platforms search all transcripts for one kind of behavior; they are themselves judge models, and what they mark has to be tested against human annotation ([@sec-transcripts-assisted]).

::: {.table #tbl-app-e-transcripts title="Tools for reading transcripts (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| Inspect View | Inspect's own log viewer, for reading one trial at a time: conversation, scores, metadata, and the full list of events [@aisi2026inspectai]. See [@sec-first-run-inspect] and [@sec-architecture-gaps] | Europe: UK AI Security Institute, Meridian Labs; MIT; released with Inspect |
| Harbor's viewer | Harbor's own local web viewer, showing one trial's transcript, reward, cost, and duration [@harbor2026docs]. See [@sec-architecture-gaps] | North America: The Terminal-Bench authors; Apache-2.0; released with Harbor |
| Inspect Scout | Checks transcripts in bulk with scanners based on a judge model or on text patterns; reads records from Inspect, LangSmith, Harbor, Claude Code, and other sources; a scanner can be tested against human-annotated examples [@meridian2026scout; @aisi2026scoutpipeline]. See [@sec-architecture-gaps] and [@sec-transcripts-assisted] | North America: Meridian Labs; MIT; latest commit December 16, 2026 |
| Docent | A platform for analyzing agent behavior that uses language models to summarize, cluster, and search transcripts; HAL checked 1,634 transcripts with it [@transluce2025docent; @transluce2026docent; @kapoor2026holistic]. See [@sec-transcripts-assisted] and [@sec-architecture-gaps] | North America: Transluce; Apache-2.0; latest commit November 13, 2026 |
| CAISI's transcript review tools | A judge model reads each transcript against the known categories of cheating plus an 'other', and returns a confidence, a reason, and message numbers; the scores of three judge models are combined for the verdict [@nist2025reviewtools]. See [@sec-transcripts-assisted] and [@sec-integrity-transcripts] | North America: NIST CAISI; not checked; the procedure is in an article of November 2025 |
| MAST | A taxonomy of the failures of multi-agent systems, with a procedure in which a judge model annotates transcripts by its categories [@cemri2025mast]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-transcripts-coding] and [@sec-workflows-multi] | North America: UC Berkeley; no license file; latest commit July 23, 2025 |
| Clio | Has a model read production conversations, write summaries with private information removed, and cluster them; people see only the clustered results [@tamkin2024clio]. See [@sec-tracing-sampling] and [@sec-tracing-privacy] | North America: Anthropic; not checked; the procedure is in a paper of December 2024 |
| Companion transcript script | Reads the constructed, annotated transcripts of Chapter 19: `show` prints a transcript, `tally` summarizes a coding sheet, `compare` compares the coding of two readers (<code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">transcripts.py</span></code>). See [@sec-transcripts] | This book: companion code |
:::

::: {.table #tbl-app-e-transcripts-usage title="How to start using the tools for reading transcripts"}
| Tool | How to start |
|---|---|
| Inspect View | <code><span class="nb">inspect</span> <span class="nb">view</span></code> opens the viewer on local port 7575; it first lists the evaluation runs, a click on a run lists its trials, and a click on a trial opens its transcript |
| Harbor's viewer | <code><span class="nb">harbor</span> <span class="nb">view</span> ./<span class="nb">jobs</span></code> opens the local web viewer, to browse by job and trial |
| Inspect Scout | <code><span class="nb">scout</span> <span class="nb">scan</span> <span class="nb">scanner.py</span> <span class="nb">-T</span> ./<span class="nb">logs</span> <span class="nb">--model</span> <span class="nb">&lt;model&gt;</span></code> runs the scanner on a directory of logs; the results are read in Scout View |
| Docent | Deploy it locally by the self-hosting guide in the repository, then import transcripts with the Python SDK `docent` by the quickstart |
| CAISI's transcript review tools | The article gives the structure of the prompt and the rules for the verdict; build it on your own judge model from them |
| MAST | Take its failure categories as the start of a coding sheet, annotate a batch by hand, then extend with a judge model |
| Clio | The paper states how it samples and its four layers of privacy protection; build your own process from them |
| Companion transcript script | <code><span class="nb">python3</span> <span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">transcripts.py</span> <span class="nb">show</span> <span class="nb">--project</span> <span class="nb">travel</span> <span class="nb">--lang</span> <span class="nb">en</span></code>; add <code><span class="nb">--key</span></code> to print the annotations as well |
:::

## Robot evaluation {#sec-app-frameworks-robot}

No general framework yet handles simulator clusters, video, and the scheduling of real robots together ([@sec-architecture-gaps]); robot evaluation uses systems that each solve one part. The table below lists first the evaluation systems on real robots and in simulation, then the simulators.

::: {.table #tbl-app-e-robot title="Robot evaluation (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| AutoEval | Keeps real-robot evaluation largely unattended, with a learned reset policy and a classifier that judges success or failure [@zhou2025autoeval]. See [@sec-environments-robot] and [@sec-execution-robot] | North America: UC Berkeley; MIT; latest commit March 26, 2026, the project page says that four tasks are open until January 1, 2026, and that what follows is undecided |
| RoboArena | Spreads double-blind pairwise comparisons over the real robots of several institutions, then pools them into a ranking of policies [@atreya2025roboarena]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-human-grading-pairwise] and [@sec-extrapolation-directions] | Not stated: Researchers at several universities; MIT; latest commit April 28, 2026 |
| SIMPLER | Evaluates in simulation manipulation policies that were trained in the real world, and checks whether simulation and the real robot give the same ranking [@li2024simpler]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-environments-physical] and [@sec-extrapolation-why] | North America: UC San Diego, Stanford, UC Berkeley, Google DeepMind; MIT; latest commit September 30, 2026 |
| RobotArena ∞ | Turns real videos from robot datasets automatically into simulated environments for evaluating policies [@jangir2025robotarena]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-environments-physical], [@sec-extrapolation-why], and [@sec-extrapolation-directions] | North America: Carnegie Mellon University; MIT; latest commit March 20, 2026 |
| WorldGym | Evaluates policies with a learned world model as the environment [@quevedo2025worldgym]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-environments-robot] and [@sec-extrapolation-why] | North America: Stanford, NYU, Google DeepMind; MIT; latest commit October 22, 2026 |
| OmniGibson (BEHAVIOR-1K) | BEHAVIOR's simulator, built on NVIDIA Omniverse and Isaac Sim; needs a large memory and a discrete graphics card [@stanford2026omnigibson]. The BEHAVIOR Challenge 2026, held on it, is in [@sec-app-benchmarks]. See [@sec-execution-robot] and [@sec-environments-robot] | North America: Stanford Vision and Learning Lab; MIT; latest commit December 16, 2026 |
| ManiSkill3 | A robot simulator that puts simulation and rendering together on the GPU in parallel [@tao2025maniskill3]. See [@sec-execution-robot] | North America: UC San Diego, Hillbot; Apache-2.0; latest commit August 2, 2026 |
| Habitat 3.0 (habitat-lab) | A home simulation platform that can simulate humanoid avatars, with a tool for real people to control an avatar [@puig2023habitat]. See [@sec-simulated-users-bystanders] | North America: Meta; MIT; latest commit May 7, 2026 |
:::

## Frameworks from Chinese institutions {#sec-app-frameworks-china}

The entries released by institutions in China are gathered in the table below; their content is in the table of the group each belongs to. The table for China in [@sec-governance-regions] also lists evaluation organizations and benchmarks, which are in [@sec-app-regulation] and [@sec-app-benchmarks].

::: {.table #tbl-app-e-china title="Frameworks and tools released by Chinese institutions (as of December 16, 2026)"}
| Tool | Released by | Group and sections |
|---|---|---|
| AgentCompass | Shanghai AI Laboratory | Evaluation frameworks; see [@sec-architecture-separation], [@sec-architecture-frameworks], and [@sec-governance-regions] |
| OpenCompass | Shanghai AI Laboratory | Evaluation frameworks; see [@sec-architecture-gaps] and [@sec-governance-regions] |
| K2 Vendor Verifier | Moonshot AI | Execution and sandboxes; see [@sec-system-config-items] |
:::

## Execution and sandboxes {#sec-app-frameworks-execution}

For how to choose an isolation level, see [@sec-environments-isolation] and [@sec-execution-isolation]. The prices of cloud sandboxes change often; Chapter 22 gives those of December 13, 2026 ([@sec-execution-build]).

::: {.table #tbl-app-e-execution title="Execution and sandboxes (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| Docker Engine (moby) and Docker Compose | Containers, and orchestration files for several containers; Inspect and Harbor isolate trials with it by default on a local machine [@aisi2026inspectai; @harbor2026docs]. See [@sec-environments-isolation] and [@sec-execution-isolation] | North America: Docker, Inc.; Apache-2.0; latest commit December 15, 2026 |
| Podman | A container engine that needs no daemon, one of the isolation environments besides Docker that Harbor can use on a local machine [@harbor2026docs]. See [@sec-architecture-frameworks] | International: The CNCF-hosted Podman Container Tools project; most maintainers are at Red Hat (the repository was in the containers organization on GitHub); Apache-2.0; latest commit December 15, 2026 |
| Kubernetes | Container orchestration; Inspect's Kubernetes plugin builds a group of containers on it for each trial [@aisi2026k8ssandbox]. See [@sec-execution-isolation] and [@sec-execution-resources] | International: The Kubernetes project; Apache-2.0; latest commit December 9, 2026 |
| gVisor | A container runtime in which an application kernel running in user space intercepts and handles system calls, one layer of isolation more than an ordinary container [@gvisor2026what]. See [@sec-environments-isolation] and [@sec-execution-isolation] | North America: Google; Apache-2.0; latest commit December 16, 2026 |
| Firecracker | MicroVMs: emulates only a few devices, such as network and block devices, starts fast, and uses little memory [@agache2020firecracker]. See [@sec-environments-isolation] and [@sec-execution-isolation] | North America: Amazon Web Services; Apache-2.0; latest commit December 15, 2026 |
| Docker Sandboxes | MicroVM environments in which each task has its own kernel; Harbor can run each task in one [@docker2026harbor; @docker2026microvms]. See [@sec-execution-isolation] | North America: Docker, Inc.; command line and local computing free, cloud paid by use; by the documentation on that day |
| Inspect's Kubernetes sandbox | Builds a group of containers on Kubernetes for each trial, runs them with gVisor by default, and controls outside access with Cilium network policies [@aisi2026k8ssandbox]. See [@sec-execution-isolation] | Europe: UK AI Security Institute; MIT; latest commit December 14, 2026 |
| Inspect's Proxmox sandbox | Uses full virtual machines on Proxmox as Inspect's sandboxes [@aisi2026inspectai]. See [@sec-architecture-frameworks] and [@sec-execution] | Europe: UK AI Security Institute; MIT; latest commit December 9, 2026 |
| Modal | Cloud sandboxes billed by the second, on the larger of the requested amount and the actual use; Inspect and Harbor can both use it as a remote environment [@modal2026pricing]. See [@sec-execution-build] and [@sec-architecture-frameworks] | North America: Modal Labs, Inc.; commercial service, client under Apache-2.0; client 1.7.0 (December 1, 2026) |
| E2B | Cloud sandboxes billed by the second; the length of a session and the number of sandboxes running at once depend on the plan [@e2b2026pricing]. See [@sec-execution-build] | North America: FoundryLabs, Inc.; commercial service, repository under Apache-2.0, Python SDK under MIT; latest commit December 15, 2026 |
| Daytona | Cloud sandboxes, one of the remote environments of Inspect and Harbor [@aisi2026inspectai; @harbor2026docs]. See [@sec-architecture-frameworks] | North America: Daytona Platforms Inc.; commercial service, SDK under Apache-2.0, command-line tool under AGPL-3.0; latest commit of the SDK and the command-line tool December 15, 2026, core development private since June 2026, the original repository archived October 3, 2026 |
| LiteLLM | A library and proxy that call the models of many providers through one interface; the proxy can be given a spending budget, and raises `BudgetExceededError` when it is used up [@litellm2026exceptions]. See [@sec-architecture] and [@sec-execution-failures] | Not stated: BerriAI; MIT (except the enterprise directory); latest commit December 16, 2026 |
| K2 Vendor Verifier | The inference provider verification tool that Moonshot AI made for Kimi K2; uses 4,000 requests to check whether the tool calls each provider returns follow the format [@moonshot2025k2vv]. See [@sec-system-config-items] | China: Moonshot AI; no license file; latest commit February 14, 2026 |
:::

## Scenario generation and benchmark audits {#sec-app-frameworks-generation}

These tools use models or programs to generate scenarios, environments, and tasks in bulk, or, in the other direction, audit a benchmark. For how to test generated scenarios, see [@sec-safety-propensity]; for the problems that generated tasks bring, see [@sec-changing-subject-why].

::: {.table #tbl-app-e-generation title="Scenario generation and benchmark audits (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| Petri | Automated audits: a researcher writes a seed instruction; from it the auditing agent sets the system prompt of the model under test, plays the user, and makes up tool results on the spot; a judge model scores the conversation on several dimensions [@anthropic2025petri; @meridian2026petri]. See [@sec-safety-propensity] and [@sec-eval-awareness-realism] | North America: Meridian Labs (first released by Anthropic); MIT; latest commit December 15, 2026 |
| Bloom | Given a behavior to test, models generate scenarios and carry out conversations; a judge model gives each conversation a score for the presence of the behavior, and the scores are pooled into an elicitation rate [@anthropic2025bloom; @safetyresearch2025bloom]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-safety-propensity] | North America: Meridian Labs' petri_bloom (first released by Anthropic); MIT; latest commit of petri_bloom December 16, 2026, of the original repository May 7, 2026 |
| Reasoning Gym | More than 100 problem generators and verifiers that generate verifiable reasoning problems by program from parameters [@stojanovski2025reasoninggym]. See [@sec-changing-subject-now] and [@sec-changing-subject-why] | Not stated: The Open-Thought community; Apache-2.0; latest commit December 9, 2026 |
| verifiers and Environments Hub | verifiers is a library for writing training and evaluation environments; Environments Hub hosts these environments in one place, for training and also for producing evaluation reports [@primeintellect2025environments; @primeintellect2026verifiers]. See [@sec-changing-subject-now] | North America: Prime Intellect; MIT; latest commit December 16, 2026 |
| SWE-smith | First sets up a running environment for each real code repository, then synthesizes in it, in bulk, task instances that make the existing tests fail [@yang2025swesmith]. See [@sec-measurement-gap-directions] and [@sec-changing-subject-why] | North America: Stanford, Princeton, and others; MIT; latest commit March 21, 2026 |
| BenchJack | Has an auditing agent read a benchmark's grader and environment code and look for ways to exploit them [@wang2026benchjack]. See [@sec-integrity-audit] and [@sec-web-grading] | North America: UC Berkeley; Apache-2.0; latest commit May 25, 2026 |
:::

## Statistical analysis {#sec-app-frameworks-analysis}

Formulas, thresholds, and commands are in [@sec-app-stats]; the table below lists the analysis code that the text uses.

::: {.table #tbl-app-e-analysis title="Statistical analysis (as of December 16, 2026)"}
| Tool | What it does | Region: maintainer; license; status |
|---|---|---|
| HiBayES | Bayesian hierarchical models for analyzing evaluation results; the international joint testing report published in July 2025 used it for its statistics [@network2025jointreport]. See [@sec-governance-joint] | Europe: UK AI Security Institute; MIT; latest commit December 13, 2026 |
| METR's eval-analysis-public | The public analysis code of the time-horizon fits: a logistic regression on the logarithm of human time taken, weighted by task family [@metr2026evalanalysis]. Its benchmark side is in [@sec-app-benchmarks]. See [@sec-long-horizon-fit] | North America: METR; no license file; latest commit March 6, 2026 |
| Companion statistics scripts | Statistics scripts for intervals, allocation of trials, variance components, paired comparison, item analysis, grading agreement, and more; they read the companion simulated data or data prepared by the reader (<code><span class="nb">code</span>/<span class="nb">stats</span></code>). See [@sec-app-stats] | This book: companion code |
:::

## Companion code {#sec-app-frameworks-companion}

The companion code is under `code/` in the repository of this book, and the options of each script are in `code/README.md`. The statistics scripts read the companion simulated data, and can also read data that readers arrange in the same columns.

::: {.table #tbl-app-e-companion title="Companion code"}
| Code | What it does | Sections |
|---|---|---|
| <code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">transcripts.py</span></code> | Reads the constructed, annotated transcripts of Chapter 19: `show` prints a transcript, `tally` summarizes a coding sheet, `compare` compares the coding of two readers | [@sec-transcripts] |
| <code><span class="nb">code</span>/<span class="nb">first-run</span></code> | The complete example of the first run in Chapter 2, run with Inspect, with its own dependencies | [@sec-first-run-inspect] |
| <code><span class="nb">code</span>/<span class="nb">grader-tests</span></code> | The adversarial tests of graders in Chapter 10, on the tasks of Chapter 2 | [@sec-code-grading-adversarial] |
| <code><span class="nb">code</span>/<span class="nb">stats</span></code> | Statistics scripts for intervals, allocation of trials, variance components, paired comparison, item analysis, grading agreement, and more; they read the companion simulated data or data prepared by the reader | [@sec-app-stats] |
| <code><span class="nb">code</span>/<span class="nb">stats</span>/<span class="nb">compare.py</span> <span class="nb">--gate</span></code> | Regression gate: whether the new version is worse than a margin set beforehand on a fixed regression set; gives pass, block, or inconclusive | [@sec-development-gate] |
| <code><span class="nb">code</span>/<span class="nb">swebench</span>/<span class="nb">verified.py</span></code> | Item analysis on the public per-task results of SWE-bench Verified; the reader downloads the data from the public repository | [@sec-items-saturation] |
| <code><span class="nb">code</span>/<span class="nb">taubench</span>/<span class="nb">voice.py</span></code> | Downloads τ-bench's public per-task results and compares the two kinds of interaction, text and voice | [@sec-conversation-dif] |
:::

## Verification record {#sec-app-frameworks-record}

The public pages behind the maintainers, licenses, and statuses in the tables above were all opened on December 16, 2026, without logging in. Each row lists the code repositories read (the default branch and its latest commit on that day), the latest version on PyPI with its release date, or the project's documentation page. A viewer that comes with a framework was checked together with the framework and is not listed separately.

::: {.table #tbl-app-e-record title="Repositories and versions used for the check (December 16, 2026)"}
| Tool | Repository, branch, and latest commit; released version or page |
|---|---|
| Inspect | [`UKGovernmentBEIS/inspect_ai`](https://github.com/UKGovernmentBEIS/inspect_ai), `main`, commit `9c7d7cd` (December 16, 2026); PyPI [`inspect-ai`](https://pypi.org/project/inspect-ai/) 0.3.297 (December 9, 2026) |
| Harbor | [`harbor-framework/harbor`](https://github.com/harbor-framework/harbor), `main`, commit `3fec271` (December 16, 2026); PyPI [`harbor`](https://pypi.org/project/harbor/) 0.28.0 (December 3, 2026) |
| Inspect Harbor | [`meridianlabs-ai/inspect_harbor`](https://github.com/meridianlabs-ai/inspect_harbor), `main`, commit `6f7fdcb` (December 15, 2026); PyPI [`inspect-harbor`](https://pypi.org/project/inspect-harbor/) 1.0.1 (December 8, 2026) |
| HAL's evaluation harness | [`princeton-pli/hal-harness`](https://github.com/princeton-pli/hal-harness), `main`, commit `16bb03e` (July 1, 2026, archived July 1, 2026) |
| AgentCompass | [`open-compass/AgentCompass`](https://github.com/open-compass/AgentCompass), `main`, commit `65c3229` (December 16, 2026); PyPI [`agentcompass`](https://pypi.org/project/agentcompass/) 1.1.3 (December 4, 2026) |
| OpenCompass | [`open-compass/opencompass`](https://github.com/open-compass/opencompass), `main`, commit `c16cdff` (December 14, 2026); PyPI [`opencompass`](https://pypi.org/project/opencompass/) 0.5.5 (November 6, 2026) |
| COMPL-AI | [`compl-ai/compl-ai`](https://github.com/compl-ai/compl-ai), `main`, commit `2be9aad` (November 19, 2026) |
| τ²-bench's grading code | [`sierra-research/tau2-bench`](https://github.com/sierra-research/tau2-bench), `main`, commit `ac0d50e` (December 15, 2026); [Changelog 2.0.0 (October 19, 2026)](https://github.com/sierra-research/tau2-bench/blob/main/CHANGELOG.md) |
| LangSmith | [`langchain-ai/langsmith-python`](https://github.com/langchain-ai/langsmith-python), `main`, commit `ceed7ca` (December 16, 2026); [`langchain-ai/langsmith-sdk`](https://github.com/langchain-ai/langsmith-sdk), `main`, commit `290f06a` (October 16, 2026, archived November 11, 2026); PyPI [`langsmith`](https://pypi.org/project/langsmith/) 0.17.0 (December 16, 2026) |
| Langfuse | [`langfuse/langfuse`](https://github.com/langfuse/langfuse), `main`, commit `b113ad6` (December 15, 2026); PyPI [`langfuse`](https://pypi.org/project/langfuse/) 5.3.0 (December 2, 2026); [Announcement of joining ClickHouse](https://langfuse.com/blog/joining-clickhouse) |
| W&B Weave | [`wandb/weave`](https://github.com/wandb/weave), `master`, commit `b2b17e6` (December 11, 2026); PyPI [`weave`](https://pypi.org/project/weave/) 0.54.1 (November 5, 2026); [W&B home page](https://wandb.ai/site/) |
| OpenTelemetry semantic conventions for generative AI | [`open-telemetry/semantic-conventions-genai`](https://github.com/open-telemetry/semantic-conventions-genai), `main`, commit `45c88dc` (December 16, 2026) |
| Inspect Scout | [`meridianlabs-ai/inspect_scout`](https://github.com/meridianlabs-ai/inspect_scout), `main`, commit `c21dd56` (December 16, 2026); PyPI [`inspect-scout`](https://pypi.org/project/inspect-scout/) 0.7.1 (December 8, 2026) |
| Docent | [`TransluceAI/docent`](https://github.com/TransluceAI/docent), `main`, commit `731cbd3` (November 13, 2026); PyPI [`docent`](https://pypi.org/project/docent/) 0.1.88 (October 6, 2026) |
| MAST | [`multi-agent-systems-failure-taxonomy/MAST`](https://github.com/multi-agent-systems-failure-taxonomy/MAST), `main`, commit `a70542e` (July 23, 2025) |
| AutoEval | [`zhouzypaul/auto_eval`](https://github.com/zhouzypaul/auto_eval), `main`, commit `3ea3ff4` (March 26, 2026); [Project page](https://auto-eval.github.io/) |
| RoboArena | [`robo-arena/roboarena`](https://github.com/robo-arena/roboarena), `main`, commit `a07f93d` (April 28, 2026) |
| SIMPLER | [`simpler-env/SimplerEnv`](https://github.com/simpler-env/SimplerEnv), `main`, commit `eddb569` (September 30, 2026) |
| RobotArena ∞ | [`offjangir/RobotArena`](https://github.com/offjangir/RobotArena), `fix/stable_version_genesis`, commit `31ae600` (March 20, 2026) |
| WorldGym | [`world-model-eval/world-model-eval`](https://github.com/world-model-eval/world-model-eval), `master`, commit `738510d` (October 22, 2026) |
| OmniGibson (BEHAVIOR-1K) | [`StanfordVL/BEHAVIOR-1K`](https://github.com/StanfordVL/BEHAVIOR-1K), `main`, commit `7a0911b` (December 16, 2026) |
| ManiSkill3 | [`mani-skill/ManiSkill`](https://github.com/mani-skill/ManiSkill), `main`, commit `62ff3a5` (August 2, 2026); PyPI [`mani-skill`](https://pypi.org/project/mani-skill/) 3.0.1 (April 21, 2026) |
| Habitat 3.0 (habitat-lab) | [`facebookresearch/habitat-lab`](https://github.com/facebookresearch/habitat-lab), `main`, commit `0fb6f43` (May 7, 2026) |
| Docker Engine (moby) and Docker Compose | [`moby/moby`](https://github.com/moby/moby), `master`, commit `30f94a5` (December 14, 2026); [`docker/compose`](https://github.com/docker/compose), `main`, commit `f86abfd` (December 15, 2026) |
| Podman | [`podman-container-tools/podman`](https://github.com/podman-container-tools/podman), `main`, commit `afa4a28` (December 15, 2026); [Project home page](https://podman.io/) |
| Kubernetes | [`kubernetes/kubernetes`](https://github.com/kubernetes/kubernetes), `master`, commit `b63bb47` (December 9, 2026) |
| gVisor | [`gvisor/gvisor`](https://github.com/gvisor/gvisor), `master`, commit `84aee69` (December 16, 2026) |
| Firecracker | [`firecracker-microvm/firecracker`](https://github.com/firecracker-microvm/firecracker), `main`, commit `389b9d5` (December 15, 2026) |
| Docker Sandboxes | [Docker Sandboxes documentation](https://docs.docker.com/ai/sandboxes/) |
| Inspect's Kubernetes sandbox | [`UKGovernmentBEIS/inspect_k8s_sandbox`](https://github.com/UKGovernmentBEIS/inspect_k8s_sandbox), `main`, commit `981af3b` (December 14, 2026); PyPI [`inspect-k8s-sandbox`](https://pypi.org/project/inspect-k8s-sandbox/) 0.14.0 (October 9, 2026) |
| Inspect's Proxmox sandbox | [`UKGovernmentBEIS/inspect_proxmox_sandbox`](https://github.com/UKGovernmentBEIS/inspect_proxmox_sandbox), `main`, commit `d1d95ff` (December 9, 2026); PyPI [`inspect-proxmox-sandbox`](https://pypi.org/project/inspect-proxmox-sandbox/) 0.0.1 (April 1, 2025) |
| Modal | PyPI [`modal`](https://pypi.org/project/modal/) 1.7.0 (December 1, 2026) |
| E2B | [`e2b-dev/E2B`](https://github.com/e2b-dev/E2B), `main`, commit `9012acf` (December 15, 2026); PyPI [`e2b`](https://pypi.org/project/e2b/) 2.68.0 (December 14, 2026) |
| Daytona | [`daytona/clients`](https://github.com/daytona/clients), `main`, commit `c5511a9` (December 15, 2026); [`daytonaio/daytona`](https://github.com/daytonaio/daytona), `main`, commit `ec4c21b` (June 25, 2026, archived October 3, 2026); PyPI [`daytona`](https://pypi.org/project/daytona/) 2.13.0 (December 15, 2026) |
| LiteLLM | [`BerriAI/litellm`](https://github.com/BerriAI/litellm), `main`, commit `760de25` (December 16, 2026); PyPI [`litellm`](https://pypi.org/project/litellm/) 1.113.5 (December 15, 2026) |
| K2 Vendor Verifier | [`MoonshotAI/K2-Vendor-Verifier`](https://github.com/MoonshotAI/K2-Vendor-Verifier), `main`, commit `0bc5061` (February 14, 2026) |
| Petri | [`meridianlabs-ai/inspect_petri`](https://github.com/meridianlabs-ai/inspect_petri), `main`, commit `e7fbc42` (December 15, 2026); PyPI [`inspect-petri`](https://pypi.org/project/inspect-petri/) 3.2.0 (December 11, 2026) |
| Bloom | [`safety-research/bloom`](https://github.com/safety-research/bloom), `main`, commit `7a18428` (May 7, 2026); [`meridianlabs-ai/petri_bloom`](https://github.com/meridianlabs-ai/petri_bloom), `main`, commit `cccc0ce` (December 16, 2026); PyPI [`petri-bloom`](https://pypi.org/project/petri-bloom/) 0.2.7 (December 16, 2026) |
| Reasoning Gym | [`open-thought/reasoning-gym`](https://github.com/open-thought/reasoning-gym), `main`, commit `1ac2f63` (December 9, 2026); PyPI [`reasoning-gym`](https://pypi.org/project/reasoning-gym/) 0.1.25 (March 28, 2026) |
| verifiers and Environments Hub | [`PrimeIntellect-ai/verifiers`](https://github.com/PrimeIntellect-ai/verifiers), `main`, commit `7cee68d` (December 16, 2026); PyPI [`verifiers`](https://pypi.org/project/verifiers/) 0.5.1 (December 10, 2026) |
| SWE-smith | [`SWE-bench/SWE-smith`](https://github.com/SWE-bench/SWE-smith), `main`, commit `9b74ac0` (March 21, 2026); PyPI [`swesmith`](https://pypi.org/project/swesmith/) 0.0.9 (February 27, 2026) |
| BenchJack | [`benchjack/benchjack`](https://github.com/benchjack/benchjack), `main`, commit `22c554f` (May 25, 2026) |
| HiBayES | [`UKGovernmentBEIS/hibayes`](https://github.com/UKGovernmentBEIS/hibayes), `main`, commit `0c7a950` (December 13, 2026); PyPI [`hibayes`](https://pypi.org/project/hibayes/) 1.0.4 (December 13, 2026) |
| METR's eval-analysis-public | [`METR/eval-analysis-public`](https://github.com/METR/eval-analysis-public), `main`, commit `52cb829` (March 6, 2026) |
:::

## Not listed separately {#sec-app-frameworks-unlisted}

Several kinds of names that the text mentions but that fall outside the scope of this appendix, with examples of each kind that appear in the text.

::: {.table #tbl-app-e-unlisted title="Names mentioned in the text but not listed separately"}
| Name | Why it is not listed separately |
|---|---|
| Agent harnesses such as Claude Code, Codex CLI, OpenHands, OpenClaw, SWE-agent, mini-swe-agent, Agentless, SeeAct, and Browser-Use, and agent products such as Manus and Coze | Systems under test, not evaluation tools |
| Inference providers such as OpenRouter, Together AI, and Amazon Bedrock, and inference engines such as SGLang and vLLM | Part of the system under test ([@sec-system-config-items], [@sec-architecture-hosted]) |
| Injection detectors such as ProtectAI's classifier, LakeraGuard, PromptGuard, and PIGuard | Defenses that are evaluated, not evaluation tools ([@sec-red-teaming-safeguards]) |
| Arenas and leaderboards such as Chatbot Arena, Copilot Arena, and Agent Arena, and task sets such as LIBERO and RoboCasa | Benchmarks, see [@sec-app-benchmarks] |
| FlagEval-Robo of the Beijing Academy of Artificial Intelligence | The article that announced it describes an evaluation system and two leaderboards, one in simulation and one on real robots, and does not say whether readers can run their own tasks with it ([@sec-architecture-gaps]); as a benchmark, see [@sec-app-benchmarks] |
| WebJudge and other judge models that come with a benchmark | Part of the benchmark's grading, see [@sec-web-real] and [@sec-app-benchmarks] |
| GitHub Actions | A general continuous integration platform; the text mentions only that GitHub built its own evaluation pipeline with it ([@sec-development-tiers]) |
| Prolific and other recruitment platforms | Channels for recruiting participants and raters, not evaluation software ([@sec-no-ground-truth-progress]) |
| The China Academy of Information and Communications Technology, SuperCLUE, and other evaluation organizations | Evaluation organizations, see [@sec-app-regulation] |
| QEMU, Cloud Hypervisor | Appear only as the comparison in the measurements of Firecracker ([@sec-environments-isolation]) |
| The sandboxing guide of the UK AI Security Institute | A guide to choosing an isolation level, not a tool ([@sec-execution-isolation]) |
:::
