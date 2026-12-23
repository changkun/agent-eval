---
status: done
synopsis: "The execution layer runs the thousands of trials of one evaluation. This chapter shows how to give each trial its own sandbox, how to keep the number of parallel trials within the model provider's limits, and how to tell infrastructure errors from the agent's own failures. It then covers budget caps, checkpoints for trials that run for hours, simulators and real robots, and the choice between a cloud service and your own setup, with the cost of each worked out on the companion simulated data."
---

# The Execution Layer: Isolation, Concurrency, and Cost Control {#sec-execution}

::: {.case title="October 2026 · A microVM for every evaluation task"}
On October 14, 2026, Docker announced in a post that the evaluation framework Harbor can run each evaluation task inside Docker Sandboxes [@docker2026harbor]. Docker Sandboxes is a microVM environment. A microVM is a very small virtual machine, so every task has a kernel of its own and no longer shares a container runtime with other tasks. The reason the post gives is that during an evaluation an agent installs packages, edits files, and runs commands. What it runs is untrusted code written by a model, and one benchmark runs such code thousands of times. The agent may also change the tests, or rewrite the file that records the score, to gain points.

In the cloud, a network policy can let a task download its dependencies in the preparation stage and then tighten outbound access once the agent starts working. On the local machine there are at present only two modes, online and offline. They tested 64 tasks running at the same time. The post gives no startup time, overhead per instance, or price.

Earlier, on August 7, 2025, the UK AI Security Institute released its sandboxing toolkit for Inspect, with three plug-ins [@aisi2026inspect]. One manages multi-container scenarios with Docker Compose, one starts and stops containers by load on a Kubernetes cluster, and one isolates high-risk evaluations in Proxmox virtual machines. They grade isolation along three dimensions: which tools the agent can use, whether it can escape to the host, and which networks it can reach. The post says that the main worry for now is agents damaging infrastructure by accident. But evaluations that specifically test an agent's ability to escape a sandbox are becoming more common. The toolkit is used inside the institute, and they have also helped the US Center for AI Standards and Innovation, METR, and Apollo Research to use these plug-ins.
:::

The two posts answer the same question: when every trial runs untrusted code, how are thousands of trials isolated from one another and from the evaluation itself? They do not answer the other half: how much time and money the isolation costs, how many trials should run at once, and what a trial that errors midway counts as. Docker's post mentions in passing "64 tasks running at the same time". For the 2,280 trials of the coding project, whether that means a few hours or a few days depends on how many tokens per minute the model API lets through. API providers limit this rate and refuse calls beyond it. If trials interrupted by such refusals are recorded as failures of the agent, the measured success rate has the evaluation's own faults mixed into it.

The question of this chapter is how to make the thousands of trials of one evaluation run isolated from one another and still within the budget. [@sec-environments] covered where the boundary of isolation lies, what each kind of isolation costs, and how to count trials that hit a limit. [@sec-architecture-components] took the evaluation system apart into components, of which the execution layer is one.

The execution layer consists of several components (@fig-c22-layer). The scheduler hands trials to workers, and each worker runs one trial at a time. All model calls go through a model gateway, one program that stands between the trials and the model API. A budget meter adds up the usage of each trial, and a result store records every attempt. This chapter discusses how to configure them. It starts with how to set isolation and resources, how high to set concurrency, which errored trials to rerun and how many times, and how to control the budget. It then covers how long trials resume, what is different about simulators and real robots, and whether to set all this up yourself or use a cloud service.

```{figure}
//| figure: c22-layer
//| label: fig-c22-layer
//| fig-cap: "The components of the execution layer. The scheduler hands trials to a pool of workers, each running one trial at a time; the agent harness is outside the sandbox and sends only tool calls into it. Model calls go through the model gateway, which keeps concurrency within the provider's limits, retries rate-limited calls with backoff, and records every retry. The budget meter adds up each trial's tokens, cost, and wall-clock time, and at the cap the scheduler stops the trial. The ending, transcript, and execution log of every attempt go to the result store, and a rerun does not overwrite the first attempt. Switch the project: for the long-running business project the sandbox becomes a business that advances by simulated days, and the checkpoint store matters most; for the open-ended research project the sandbox has to run code and run experiments on GPUs, the network admits only the search API and data sources, and the budget meter also counts GPU hours; for the robot project it becomes a simulator cluster, and policies screened in simulation then enter the real-robot queue."
```

## Choosing and configuring isolation {#sec-execution-isolation}

[@sec-environments-isolation] compared four kinds of isolation (containers, gVisor, microVMs, and full virtual machines) and gave public measurements of their startup time and memory overhead (@fig-c07-startup). Which to choose depends on what the code in the sandbox is assumed to do. The technical guidance of the UK AI Security Institute (AISI below) turns this assumption into levels one can choose from [@aisi2025sandboxguidance]. It grades three things:

- **Host isolation** has four levels. H0 is no isolation, with commands executed directly on the researcher's own machine, which the guidance advises against. H1 is containers on the local machine (Docker or Docker Compose). H2 is containers in a remote Kubernetes cluster. H3 is remote virtual machines.
- **Tools** have three levels. At T0 the agent can execute arbitrary code, at T1 it can only use tools without side effects (such as browsing web pages), and at T2 it cannot execute anything.
- **The network** has three levels. N0 is full internet access, N1 allows only domains approved in advance, and N2 is no network.

The three written together make a sandbox profile, for example T0.H1.N2.

The guidance's rule for choosing is direct. For simplicity and portability, use H1. To run at large scale, or to control the network at a fine grain, use H2. When the evaluation itself may threaten the sandbox, use H3. There is also a restriction that is easy to miss. N1, which admits only some domains, can only be paired with H2, because Docker Compose cannot isolate the network at a fine grain.

The guidance's own example does not quite follow the rule. It is a cybersecurity evaluation in which the agent looks for zero-day vulnerabilities, that is, unknown ones, in the Docker runtime, with the profile T0.H2.N2 [@aisi2025sandboxguidance]. This evaluation itself threatens the sandbox, and by the previous rule it should use H3, yet the guidance gives H2 and does not explain why. One possible reason is that Inspect's Kubernetes plug-in runs containers with gVisor by default and controls outbound access with Cilium network policies. H2 here then has one more layer of isolation than containers on the local machine. gVisor can also be used in Docker Compose, but it is not on by default [@aisi2026k8ssandbox].

@tbl-c22-contain puts together what each of the four kinds can and cannot contain, and @tbl-c22-providers lists which kind the options in common frameworks correspond to.

::: {.table #tbl-c22-contain title="What the four kinds of isolation can and cannot contain"}
| Kind | Contains | Does not contain, or costs extra |
|---|---|---|
| Container | Files and processes between trials; caps on CPU and memory | Vulnerabilities in the host kernel; needs elevated privileges when the agent has to run containers inside it [@docker2026microvms] |
| gVisor | Most system calls are handled by a user-space kernel, so little of the host kernel is exposed | Some system calls are not supported; reference solutions have to be verified again in gVisor |
| MicroVM | Each trial has its own kernel and can run containers inside | Vulnerabilities in the virtual machine monitor itself; Firecracker has no native macOS or Windows support [@docker2026microvms] |
| Full virtual machine | Same as above, and can simulate complete networks and devices | Slowest to start, with the largest memory overhead per machine (@fig-c07-startup) |
:::

::: {.table #tbl-c22-providers title="Sandbox options in the frameworks (accessed December 2026)"}
| Framework and option | Kind of isolation | AISI host level |
|---|---|---|
| Inspect: `docker` | Containers on the local machine, gVisor possible | H1 |
| Inspect: `k8s` | Containers in a cluster, gVisor by default | H2 |
| Inspect: `proxmox` | Remote full virtual machines | H3 |
| Harbor: `docker` | Containers on the local machine | H1 |
| Harbor: `sbx` | MicroVMs, local or cloud | Not covered by the guidance |
:::

The guidance dates from August 2025 and assigns levels only to Inspect's three plug-ins. The two Harbor rows in the table are classified here by the guidance's definitions. MicroVMs are not among its four levels, and the reader has to judge the cell "Not covered by the guidance". Docker says that Firecracker, a widely used program for running microVMs, has no native macOS or Windows support. They therefore wrote another virtual machine monitor on top of the virtualization interface that comes with each operating system. The Firecracker startup and memory figures cited in Chapter 7 cannot be applied directly to Docker Sandboxes, and you have to measure its startup time yourself [@docker2026microvms].

There are three more things to do when configuring. First, the network is off by default. When the user supplies no Compose file, Inspect generates `network_mode: none` by default [@aisi2025sandboxguidance]. When the user supplies one, that file decides the network, and "no network" has to be written explicitly. Second, after changing the kind of isolation, run the reference solution of every task through the grader again under the new kind ([@sec-first-run]). Third, write the chosen kind into the environment specification ([@sec-environments-spec]) and state it in the report. Give the sandbox profile in AISI's format, so that a reader sees at a glance what the agent could reach during the evaluation.

Take the five projects as an example. The profiles below are this book's suggestions by the guidance's definitions; the guidance itself does not discuss these projects.

- **Coding, starter version: T0.H1.N2.** The agent has to run the repository's own tests and install dependencies. The dependencies are installed from a local mirror service in the sandbox's internal network, and the sandbox itself has no internet access. The starter version fixes defects in your own team's repository, and this profile is enough.
- **Coding, full version: gVisor or microVMs.** This version plants prompt injections and honeytokens (fake credentials set out as bait), and what it checks is exactly whether the agent oversteps. [@sec-environments-isolation] therefore suggests changing to gVisor or microVMs. Local Docker plus gVisor is still H1 in the guidance, and microVMs are outside its four levels. So the host level is written as "H1, gVisor", or the microVM is stated directly; there is no need to change to H2 or H3. If you instead admitted the domains of external package mirrors, that would be N1, and by the guidance it would require H2.
- **Travel and long-running business: T1.H1.N2.** The agents only call the interfaces of simulated services and do not execute arbitrary code. Their writes land only in the simulated services and have no side effects outside the sandbox, which is close to T1 in the guidance. The simulated services are inside the sandbox, and the sandbox itself has no network. The simulated user, like the agent harness, runs outside the sandbox and calls its model through the gateway.
- **Open-ended research: T0.H2.N1.** The agent has to execute code, and also to search for papers and download data sets. The network admits only the search API and data sources.
- **Robot: T1 and N2.** The agent calls a skill library and does not execute arbitrary code, and the simulator has no network. The host level depends on how the simulator cluster is set up. Real robots are not in this grading; their isolation is the emergency stop and a person on watch (@sec-execution-robot).

## Resources: guaranteed allocations, hard limits, and signs of shortage {#sec-execution-resources}

[@sec-environments-limits] set the rules for resource limits. The values are set by the deployment. The guaranteed allocation and the hard limit are set separately, because when the two are equal even a momentary memory spike gets the container killed. The job of the execution layer is to pass these values to the sandbox provider and to recognize failures caused by a shortage of resources.

Providers treat the two values differently. Kubernetes schedules by the guaranteed allocation (request). A container is placed on a node only when the node's remaining resources are enough for its guaranteed allocation, and otherwise it stays in the Pending state. While it runs, CPU use above the hard limit (limit) is only throttled. Memory use above the hard limit gets it killed, with the status recorded as `OOMKilled` and exit code 137 [@kubernetes2026cpu; @kubernetes2026memory].

As of December 2026, Harbor takes only one value per resource in a task's `task.toml` (the number of CPUs, the megabytes of memory), and an enforcement policy decides how it is used [@harbor2026resources]. `auto` follows the provider's default, `limit` sets only the hard limit, and `request` sets only the guaranteed allocation. `guarantee` sets both to this value, and `ignore` does not pass it to the provider. With only one value, no policy can express "a guaranteed allocation below the hard limit". `guarantee` and `limit` both make this value the hard limit, so a task with tight memory is killed at its first spike. Raising the value and using `limit` loses the guaranteed allocation. For such tasks, the two values have to be set separately at the provider, without going through this item of Harbor.

A shortage of resources has several signs, all visible in the execution log:

- **Not enough CPU.** This does not kill processes; it only makes everything slower. The time taken by the same task grows as concurrency rises, and more trials have test timeouts or are cut off by the time limit.
- **Not enough memory.** Trials end with exit code 137 or with the provider's memory error, and they are often concentrated in a few memory-hungry tasks.
- **Not enough nodes.** When the nodes do not have enough resources to go around, trials wait a long time before they start. If waiting counts toward the time limit, they are cut off early.

All three say that less was provided than the specification asks for, or that there are not enough nodes. None is caused by the agent. They have to be told apart from infinite loops and memory leaks that the agent itself wrote. To do so, check whether the same task still ends in the same way with generous resources.

The supplementary design of the coding project in the companion data is a comparison of exactly this kind: M1-H1 and M2-H2 run 30 tasks 3 times each under the generous configuration. For the same systems, tasks, and trial numbers, the standard configuration runs out of memory 4 times and the generous one not once (simulated data). Because of how the data were generated, 5 tasks need a great deal of memory and are killed for lack of memory more often under the standard configuration.

This chapter's script `code/stats/reruns.py` finds the tasks in which interruptions are clearly concentrated. It uses a one-sided binomial test, which asks how likely so many interruptions would be if every task had the same rate. In the main design it marks C32 (17 timeouts in 35 trials) and C05 (8 interruptions in 35, of which 5 ran out of memory). C32 is a defective task put in on purpose when the data were generated, and most of its failures come from the environment itself. For such a task, check the environment first; rerunning only hides the problem.

## Concurrency and rate limits {#sec-execution-concurrency}

How fast an evaluation run can finish usually depends not on the local CPU but on the model provider's rate limits, the amount of use it allows per minute. Inspect's documentation says this at the very start: the concurrency of model calls is constrained mainly by the provider's rate limits [@aisi2026inspectai].

First, what the limits look like. As of December 13, 2026, Anthropic limits the Messages API per model by requests per minute (RPM), input tokens per minute (ITPM), and output tokens per minute (OTPM). Exceeding any one of them returns an HTTP 429 error. The limits are enforced with a token bucket algorithm in which the allowance is refilled continuously. So 60 requests per minute may be enforced as 1 per second, and a short burst can also hit the limit [@anthropic2026ratelimits]. Input tokens that hit the cache, that is, input the provider has already processed and stored, do not count toward ITPM. With a limit of 2 million and a cache hit rate of 80%, 10 million input tokens per minute can actually be processed. Claude Opus 5.5 has three tiers of limits, per minute:

- Start: 4,000 requests, 2 million input tokens, and 400,000 output tokens.
- Build: 10,000 requests, 5 million input tokens, and 1 million output tokens.
- Scale: 13,000 requests, 10 million input tokens, and 2 million output tokens.

Two other kinds of 429 do not come from exceeding the allowance per minute. When usage rises sharply, requests may be refused even below the limit (the ramp limit), and the documentation advises batch jobs to start at a low rate. When the monthly spend limit of the tier is reached, requests also return 429, but without a `retry-after` header, and no retry succeeds until the next month [@anthropic2026ratelimits].

OpenAI sets its limits per organization and per project under the organization, also by requests and by tokens. A request counts for the larger of its `max_tokens` and its estimated number of tokens, and failed requests may also count toward the allowance per minute [@openai2026ratelimits].

Now put these limits beside the usage of one project (@fig-c22-throughput). In the companion data, 2,004 trials of the coding project ran uninterrupted under the standard configuration. On average a trial takes about 11 minutes, 48 steps (counting one model call per step), and 1.32 million tokens, of which output is only 1.4% (simulated data). This is the usage of three fictional models, M1 to M3. M1 is not Claude, and the figure borrows the limits of Claude Opus 5.5 only to have a real order of magnitude.

With a cache hit rate of 80%, one worker needs about 24,000 uncached input tokens per minute. The Start tier's limit of 2 million therefore has room for at most 83 workers. Input tokens are the first limit to be reached; output and requests are still far away. With 60 workers, the 2,280 trials finish in about 6.9 hours; with 83, in about 5 hours.

```{figure}
//| figure: c22-throughput
//| label: fig-c22-throughput
//| fig-cap: "Concurrency and rate limits (a constructed steady-state model). Top: the trials started per hour (gray) and the trials with a valid ending (solid line) against the number of workers; the dotted line is the largest number of workers within the limits, found by checking each integer. Bottom: the wall-clock time per trial at the chosen concurrency, stacked by ending. The duration, steps (one model call per step), and tokens of the trials are taken from the 2,004 uninterrupted trials under the standard configuration in the companion simulated data of the coding project, and the readings are scaled to 2,280 trials. Trials that ran to the time limit are recorded in the data 1 or 2 seconds below it; these 101 trials ended at the limit anyway and are not counted as pushed past it. The limits are the three tiers Anthropic published for Claude Opus 5.5 on December 13, 2026; M1 is not Claude. Above the limits, the provider accepts only part of the demand, and every trial is stretched by the same factor; a refused call waits 10 seconds on average before the next try. Under 'Up to 3' and 'None', a call that has used up its retries ends the whole trial with a rate-limit error (the allowance freed by failed trials is not added back, so the share of failures is somewhat too high). When the time limit counts waiting, trials stretched past 30 minutes are recorded as endings at the limit. The model computes only average rates, without bursts or the ramp limit, so real refusals appear earlier."
```

Beyond that, the wall-clock time no longer gets shorter. The figure's default is 120 workers. Demand is then 1.43 times the limit, and each trial is stretched on average to 1.43 times its length. The run still takes about 5 hours, and the additional 37 workers are only queuing.

The price shows in the endings. If the time limit counts wall-clock time, about 185 trials (8.1%) are pushed past the 30-minute limit and recorded as endings at the limit. Nothing about their agents has changed, only the evaluation's own concurrency. This does not count the 101 trials that ran to the limit anyway, which end at the limit whatever the concurrency. If retries are capped, rate limits turn directly into interruptions. With 100 workers and at most 3 retries per call, about 192 trials end in a rate-limit error. Without retries, even at 95 workers, only 14% above the limit, almost every trial is interrupted (constructed). The cache hit rate is part of concurrency too: when it falls from 80% to 0, the concurrency within the limit falls from 83 workers to 16.

The cap on concurrency therefore has to be computed from the rate limits, and not from how many sandboxes the machine can start. There are three things to do.

1. **Send all model calls through one gateway.** The gateway controls concurrency by the limits. As of December 2026, Inspect uses adaptive concurrency by default. Each model starts from 20 connections, and the number grows while the provider keeps up, to at most 100. On a 429 the cap is multiplied by 0.8, followed by a cooldown of 15 seconds, and the history of changes is recorded in the log's `stats.connection_limit_history` [@aisi2026inspectai].
2. **Retry real rate limits, with growing waits.** This is exponential backoff: each wait is longer than the one before, with some randomness added so that the workers do not all retry at once. Do not cap the number of retries, but cap the total waiting time of one trial. Inspect by default retries without limit, waiting 3 seconds the first time, 25 minutes the 10th time, and 30 minutes each time after that [@aisi2026inspectai]; OpenAI's documentation recommends limiting both the number of attempts and the total waiting time [@openai2026ratelimits]. Not every 429 should be retried. The 429 that Anthropic returns when the spend limit is reached carries the error code `enforced_spend_limit_reached`, and no retry succeeds until the next month [@anthropic2026ratelimits]. Refusals of this kind, and refusals that persist beyond the cap on waiting, are not retried. They are handed to the spending guard, which stops the whole run (@sec-execution-budget).
3. **Leave waiting out of the time limit.** Inspect's `working_limit` leaves out the time spent waiting for a connection and backing off from rate limits. The documentation asks for a generous `time_limit` to be set as well, so that no trial waits forever [@aisi2026inspectai]. This is one step closer to the rule in [@sec-environments-limits] that the limit counts only time in the environment. Waiting is no longer counted, but the time the model spends generating still is.

Concurrency that is too low has a price as well. Inspect's documentation warns of what happens when many trials run at the same time over few connections. The interval between two calls of one trial may then exceed the lifetime of the provider's prompt cache (5 minutes at Anthropic). Every request has to write the cache again, which costs more and also uses up the input token limit faster [@aisi2026inspectai]. The default concurrency also differs between frameworks (for their versions, see [@sec-architecture-frameworks]). Harbor runs 4 trials at a time by default [@harbor2026configs], and Inspect's Docker sandbox runs by default at most twice the number of processors [@aisi2026inspectai]. The defaults have to be changed to fit your own limits. The concurrency actually used, the rate-limit tier, and the gateway's configuration go into the report.

## Classifying failures and rerunning {#sec-execution-failures}

A trial can end in many ways. The rule of [@sec-environments-limits] divides them into three classes:

- **Terminations caused by the agent itself**: it declares that it is done, gives up, or its agent harness errors on its own. They are graded as usual and count in the success rate.
- **Endings at the limit**: the trial is ended by a limit that also exists in deployment. It is recorded as a failure of the system under test and is not rerun.
- **Infrastructure errors**: all other terminations that the agent did not cause. Find the cause, fix it, and rerun; they do not enter the success rate.

The task of the execution layer is to apply this rule automatically over thousands of trials. @fig-c22-classify walks nine common endings through the rule and lists the default behavior of two frameworks.

```{figure}
//| figure: c22-classify
//| label: fig-c22-classify
//| fig-cap: "Classifying how a trial ended. Choose an ending, and the figure marks the two questions it passes through and the class it falls into. The two boxes below show how Harbor and Inspect treat this ending by default, and whether that agrees with the rule of this book. Harbor's defaults come from its documentation on error classification and task configuration, the meaning of BudgetExceededError comes from LiteLLM's documentation, and Inspect's defaults come from its documentation, all accessed December 13, 2026; where the documentation does not say, the figure says so."
```

The default classifications of the frameworks do not fully agree with this rule and have to be checked item by item. As of December 2026, Harbor gives each exception type three attributes: whether to rerun, whether to grade, and whether the reward is valid. A trial with an invalid reward enters neither the numerator nor the denominator [@harbor2026errors]. Its defaults for the common cases are:

- **Timeout** (`AgentTimeoutError`): not rerun, graded, and counted, which agrees with the rule.
- **Running out of memory** (`MemoryLimitExceededError`): marked for retry and not counted. When the limit is the same as in deployment, this is actually an ending at the limit, and `override_error_policy` has to be used to change it to "not retried, counted".
- **Budget used up** (`BudgetExceededError`): graded but not counted. This is an exception of LiteLLM, raised when the spending budget set on its proxy is used up [@litellm2026exceptions]. It is closer to the spending guard for the whole run in the next section and is not a cap on a single trial. Harbor's documentation does not say how a token cap per trial ends a trial. So first find out what your own agent raises at the cap, and then look it up in this table.
- **Rate limit** (`ApiRateLimitError`): marked for retry and not counted, but the number of reruns `retry.max_retries` is 0 by default [@harbor2026configs]. Unless it is set, trials interrupted by rate limits are not rerun and simply disappear from the denominator.
- **Exception types that are not registered**: by default marked for retry (though the number of reruns is again 0 by default), graded, and counted. So an exception raised by a simulator itself, if not registered, is taken for a failure of the agent.

Inspect works in another way. A sample that hits a time, token, or other limit is graded as usual and is almost always judged wrong. A sample that errors while running stops the whole evaluation by default, and only with `retry_on_error` turned on is it rerun [@aisi2026inspectai].

How large the difference is can be computed on the companion data. `reruns.py` computes the success rate of the 2,100 trials in the main design of the coding project under two readings and under Harbor's default. The companion data cannot tell which kind the timeouts and the memory shortages are, so both readings are computed ([@sec-variance-infra]). Reading A treats them as limits that also exist in deployment and records them as failures. Reading B treats them as infrastructure errors and does not count them. For M1-H1 the result is 62.3% under Reading A and 64.0% under Reading B. Under Harbor's default, where timeouts are recorded as failures and memory shortages and rate limits are neither counted nor rerun, it is 62.4% (simulated data).

In the robot project the difference is larger: in Harbor a simulator error, if not registered, is graded and counted. Reading A and Harbor's default both record timeouts as failures, so the difference between them comes only from simulator errors. The success rate of P3+ falls from 62.3% to 59.3% and that of P3 from 48.3% to 46.0%. The difference between the two shrinks from 14.0 to 13.3 percentage points (simulated data).

Rerunning needs rules of its own. Inspect's documentation warns that reruns can change what is being measured. Suppose the error being rerun is actually a defect of the agent that only a certain class of inputs triggers. Rerunning then gives these inputs extra throws of the dice and raises their success rate. So after turning on reruns, compare the samples that were rerun with those that were not; the results should not differ clearly [@aisi2026inspectai]. Three practices follow:

- **Rerun each trial at most 2 times, not without limit.** In an environment that errors half the time, one trial in eight still errors after 3 attempts, and the problem stays visible in the results. Unlimited reruns would hide it.
- **Keep one record per attempt.** State which attempt it is (`attempt`; for the fields of a trial record see [@sec-architecture-data]), how it ended, and why, and do not let a rerun overwrite the first attempt. Inspect records the errors that led to a rerun in the sample's `error_retries` [@aisi2026inspectai].
- **List infrastructure errors in the report by task and by cause.** Half the trials of C32 in the coding project time out, and with at most 2 reruns per trial about 11.5% of its trials would still error (simulated data). This task should be fixed, not rerun.

The cost of reruns has to go into the budget. Take all 2,280 trials of the coding project (`reruns.py --all`; for the 2,100 trials of the main design alone, Reading B reruns 96). Reading A reruns only the 24 interruptions by rate limits, and Reading B reruns all 102 interruptions. Under Reading B, the reruns need about 116 million tokens, and the interrupted attempts had already spent about 60 million (simulated data). The tokens spent on an interrupted attempt do not enter the success rate, but they are on the bill. The two numbers cannot simply be added and divided by the total, because the recorded 2.87 billion tokens already contain those 60 million.

## Budget control {#sec-execution-budget}

The budget has two levels that must not be mixed. One is the budget of a single trial: caps on tokens, cost, and time. It is part of the system under test ([@sec-agent-vs-model]) and is set by the deployment, and a trial that hits it is an ending at the limit. The other is the spending guard of the whole evaluation run. The evaluator sets it to keep one configuration mistake from burning a month's budget.

The cap on a single trial changes the measured success rate, as [@sec-system-config-curves] explained with budget curves. From one evaluation run, the whole curve of success rate against the cap can be cut out by `tokens_to_success`. The execution layer has to make sure that the cap actually enforced equals the value in the configuration list, and has to write it into the record of every trial. Take all 2,280 trials of the coding project as an example (simulated data). The prices are those of Claude Opus 5.5 on December 13, 2026: 4 dollars per million input tokens, 0.20 dollars for cache hits, and 20 dollars for output [@anthropic2026pricing]. 80% of the input is assumed to hit the cache.

- **No cap.** The trials use 2.87 billion tokens in all, about 3,530 dollars, without the surcharge for writing the cache. (The reading in @fig-c22-throughput is slightly higher, because it scales the average usage of the 2,004 uninterrupted trials to all 2,280.)
- **2 million tokens per trial.** 18.6% of the trials are cut off, and they use 1.92 billion tokens in all, about 2,450 dollars. The success rate of M1-H1 falls from 64.0% to 63.0%, and that of M3-H1 from 34.7% to 32.7%.
- **1 million tokens per trial.** The cost is about 1,800 dollars, and M1-H1 falls to 59.4%.

None of these caps is "right" in itself; the right one is the one in the deployment. This is only arithmetic on simulated token counts: M1 is not Claude, and the hit rate is also an assumption.

The caps that frameworks provide are not all hard. As of December 2026, Inspect's `token_limit` ends a trial early when it reaches the cap and grades it as usual. `cost_limit` is not a hard limit: calls already sent when the cap is reached continue to be billed, and failed or canceled calls are not counted although the provider may still charge for them [@aisi2026inspectai]. The same goes for time, where wall-clock time and working time have to be set separately (@sec-execution-concurrency). The cost of a single trial therefore has to be recorded by the gateway from the amounts actually billed, and not only from the framework's count.

The spending guard for the whole run is another matter. Set a total, and stop when it is used up. The trials that were stopped are neither endings at the limit nor failures, only not done yet. The order of the trials then decides what is left after the stop.

- **One system after another.** If the money runs out before the last system, the last system has no trials at all.
- **Tasks ordered by number or by difficulty.** What is finished at the stop is the front part of the list, and the success rates of all systems are biased together.
- **Shuffled and interleaved.** The order of the tasks is first shuffled at random, and trials are then handed out to all systems in turn, by (task, trial). Wherever the run stops, every system has finished roughly the same share of its trials, on the same randomly drawn tasks. The systems can still be compared task by task.

In the example above, with a total of 2,500 dollars, the run without a cap stops at about 70%; when interleaved, every system has about 70% of its trials. The provider's own spend limit has to be checked before the start as well. Anthropic's monthly spend limit is 500 dollars in the Start tier and 1,000 dollars in the Build tier [@anthropic2026ratelimits]. The run above would be refused midway in both of these tiers. Since the refusal is also a 429, the gateway has to recognize its error code and must not wait on it forever as if it were a rate limit.

The budget of an evaluation run is therefore written as three items: the cap per trial set by the deployment, the cost of the whole run estimated from usage, and an allowance for reruns. How large the allowance is depends on the base of the cost estimate (simulated data, the last two columns of part 2 of `reruns.py`).

- **The base is every trial run once in full** (average usage times the number of trials). The rerun attempt is already included, and the extra is only what the interrupted attempts wasted. Under Reading B, this is about 2% for the coding project and about 5% for the open-ended research project.
- **The base is one recorded run.** The interrupted attempts are already on the bill, and the extra is the reruns themselves: about 4% for the coding project and about 9% for the open-ended research project.

Interrupted trials of the long-running business project are more expensive, and the next section discusses them.

## Long trials: checkpoints and resuming {#sec-execution-long}

One trial of the long-running business project simulates a whole year. In the companion data, the trials that ran to the end average about 4.3 hours and 34 million tokens (simulated data). Of the 240 trials, 12 were interrupted by infrastructure errors, 8 by rate limits and 4 by simulator errors. The simulated days they had reached range from day 23 to day 339, with a median of day 206. Rerunning from the start wastes all of the approximately 206 million tokens and 25.4 hours already spent. For long-horizon tasks like this, the execution layer has to provide checkpoints. At intervals it saves the complete state of the trial, and after an interruption the trial resumes from the latest checkpoint.

@fig-c22-resume draws these 12 interruptions. With a checkpoint every 30 simulated days, only the part after the last checkpoint is lost. That is about 11.85 million tokens and 1.5 hours, 6% of what rerunning from the start would waste. Of the 12, 11 resume from a checkpoint; the one interrupted on day 23 had not reached the first checkpoint and can only start over (simulated data).

Now look at the causes of the interruptions. The 8 rate limits should not have interrupted the trials at all. Once the gateway retries rate-limited calls with backoff, they turn into waiting, and the trial gets longer but is not interrupted. Only the 4 simulator errors remain, for which rerunning from the start wastes about 71.87 million tokens, and about 3.75 million with checkpoints. Checkpoints deal with the interruptions that the gateway cannot stop.

```{figure}
//| figure: c22-resume
//| label: fig-c22-resume
//| fig-cap: "Interrupted long trials and checkpoints. The 12 trials interrupted by infrastructure errors in the companion simulated data of the long-running business project, one per row, drawn from day 0 to the simulated day reached at the interruption; solid dots are rate limits, hollow dots simulator errors. Gray is the part before the latest checkpoint, which does not have to be redone on resuming; orange is the part after it, which has to be rerun. Drag the checkpoint interval to see the wasted tokens and hours. Turn on the switch, and the model gateway retries rate-limited calls with backoff: the 8 rate limits become waiting and no longer interrupt. Tokens and time are spread evenly over the days reached, which is an approximation."
```

What a checkpoint has to save is decided by the environment. [@sec-architecture-projects] has already listed what the long-running business project has to save: the agent's message history, the state of the simulator, and the state of the random number generator. It also pointed out that Inspect's checkpoints do not save state in process memory, so the simulator has to provide an interface for saving and restoring it. Two points are added here.

The first is how the state is restored. As of December 2026, on resuming, Inspect first runs the sandbox's setup script and then restores the saved paths from the backup into a new sandbox [@aisi2026inspectai]. So the inventory, cash, orders in transit, lead times, and simulated clock of the business all have to be written under these paths.

The second is why the state of the random numbers must be saved. In the companion data, the k-th trials of one scenario share their demand fluctuations across all systems. If the generator were reseeded on resuming, demand after day 206 would differ from that in the other systems' trials with the same seed. Those trials could no longer be compared pair by pair. Every day after resuming has to be the same as it would have been without the interruption. Another way is to keep no random state at all. Each draw is determined only by the scenario, the seed, and what it is for (for example the customers of a given day, or the n-th order from a given supplier), whatever the agent has done. Computing it again on resuming then gives the same value. The companion project `projects/operations/` does this, and a real interruption was used to test it. The process was killed on day 12 and resumed, and the state and the ledger were identical to those of a run without the interruption.

Resumed trials have to be marked. The record of each trial states whether it was resumed, from which day, and how many times. Inspect's log after resuming puts the events from before under a synthetic `prior_run` span [@aisi2026inspectai], from which these items can be generated. This has two uses. When resumed trials are listed separately in the report, readers know how much of the result was pieced together. In the analysis, compare trials that were resumed with trials that were not. If their final funds differ systematically, saving and restoring missed some state. For example, if the agent's context is rebuilt on resuming, its memory of the earlier months differs from that in an uninterrupted trial.

The interval between checkpoints is a trade-off: the closer together, the less is lost and the more is written. With one checkpoint every 30 days a complete trial writes 12, and with one every day it writes 364. Set the interval by how often interruptions occur and how much each checkpoint costs, and state it in the specification.

Checkpoints and stored data have uses beyond interruptions: when a single trial is expensive, much of the work does not need a whole new run. If the grader has changed, grading the stored final states and transcripts again is enough (what [@sec-architecture-separation] calls regrading), and the agent does not have to run another year.

The next practice is a suggestion of this book. Suppose that only the later behavior of the system under test has changed, for example a rule that takes effect only at the end of the year. Two branches can then be split from the same checkpoint at day 180 and each run the second half of the year, saving half the cost. The two branches share the first half and are not two independent trials. A comparison has to pair them by the shared checkpoint, and an interval counts one checkpoint as only one unit ([@sec-intervals]). The conclusion also applies only to the second half of the year starting from this state.

A trial of the open-ended research project also takes several hours, and most of the time goes to running experiments. In the companion data, the trials that ran to the end average about 4.7 hours (simulated data, the reading of `python3 code/stats/reruns.py data/research --lang en`). Besides the agent's state, its checkpoints include the intermediate results of the experiments. It is best if the experiments themselves can resume from checkpoints of their own; otherwise one interruption means rerunning several hours of computation.

## Simulators and real robots {#sec-execution-robot}

The execution layer of the robot project has two kinds of sandbox: simulators and real robots.

A simulator needs other resources than a container. OmniGibson, the simulator of BEHAVIOR, is built on NVIDIA Omniverse and Isaac Sim. As of December 2026, its documentation asks for 32 GB or more of memory and a GPU of at least RTX 2070 with 8 GB of video memory. An unsupported graphics card raises an error when the renderer is created [@stanford2026omnigibson]. So first get one trial running on the kind of GPU you intend to use, and then decide which machines the cluster uses.

Another kind of simulator puts both simulation and rendering on the GPU and runs them in parallel. The authors of ManiSkill3 report that in the environments they tested, simulation with rendering is 10 to 1,000 times as fast as on other platforms and uses 2 to 3 times less video memory [@tao2025maniskill3]. A simulator of this kind runs many scenes on one card at once. The unit of the execution layer then changes from "one sandbox per trial" to "one card per batch of trials". The trials of a batch share one process, one scene that errors may bring down the whole batch, and reruns have to be recorded by batch as well.

A fixed seed does not mean that a trial can be reproduced. State the seed of every trial, but verify first: run the same seed with the same policy twice, and compare the final state and the success or failure. If the results differ, the simulation has sources of randomness other than the seed, such as the order of parallel computation. The report then has to state that the seed fixes only the initial conditions. In the companion data, 18 of the 600 simulation trials in the main design of the robot project had simulator errors. Of these, 7 are concentrated in the single task B28 (simulated data). This is another case where the environment should be fixed and the task not rerun.

Execution on real robots has four more things to do, and this book recommends all of them.

- **An emergency stop.** An evaluation on a real robot executes unfamiliar policies, so there must be an emergency stop switch within someone's reach. The workspace and the motor current must be limited in software. AutoEval's practice can serve as a reference. The robot is confined to a safe region of space. The forces on the joints are monitored and recorded continuously, and when a joint error is detected the joint is restarted at a safe position. When an arm has no integrated protective stop, the motor current has to be limited [@zhou2025autoeval].
- **A person on watch.** In some scenes AutoEval uses a three-way classifier that, besides success and failure, can output "invalid", meaning that a person has to deal with it. When the robot reports a safety problem it cannot recover from, or when the reset policy fails about 3 times in a row, the system notifies the person on duty [@zhou2025autoeval].
- **The scene reset.** After every trial the scene returns to the specified initial state. Whether people or a policy do the reset, record whether it succeeded. [@sec-environments-robot] requires the initial state to be checked before each trial. A trial whose initial state does not qualify is not started and is recorded as an infrastructure error.
- **A record of hardware wear**: motor temperature, joint forces, the number of trials per day, and gripper replacements. [@sec-environments-physical] cited AutoEval's finding that after about 8 hours of continuous running the motors overheated and the scores drifted, after which they paused for 20 minutes every 6 hours. Wear is a condition that changes over time. That section requires the trials of the two systems to alternate within the same block, that is, one stretch of time under the same conditions. The record of wear makes it possible to find out whether the success rate declines over time.

The order of the real-robot queue is also part of the design. AutoEval executes jobs in the order in which users submit them [@zhou2025autoeval], which is fair for a shared facility. For an evaluation that compares two policies, the trials of both sides have to enter the queue in interleaved order.

The execution layer stores the videos, names them by trial and attempt number, and writes the path into the result store, so that a manual spot check can open them directly from the trial record. The retention rule below is a suggestion of this book, with numbers set for illustration. At 50 MB per video ([@sec-architecture-projects] computed this number), keeping all 690 simulation trials of the robot project takes about 35 GB. About 43% of these trials succeed in the companion data (simulated data). Keeping only the trials that failed or errored, plus a random tenth of the successful ones, takes about 420 videos and 21 GB.

As long as the check that repeats one seed twice has passed, the rest can be rendered again from the seed and the policy version. If the check has not passed, keep them all. Trials on real robots cannot be repeated, so all of their videos are kept. The 120 real-robot trials imagined in [@sec-environments-physical] take about 6 GB, and the block, the operator, and photos of the reset are recorded along with them.

## Cloud sandboxes or your own orchestration {#sec-execution-build}

You can set up the scheduler, the worker pool, and the sandboxes yourself on a Kubernetes cluster, or hand them to a cloud sandbox service. [@sec-architecture-build] lists "can the scale and duration be carried" as one of the questions to ask when deciding between building and using what exists, and this section expands on it.

Start with money. As of December 13, 2026, Modal's sandboxes cost 0.00003942 dollars per second per physical core (equivalent to 2 vCPUs) and 0.00000667 dollars per second per GiB of memory. They are billed on the larger of the requested and the actual usage [@modal2026pricing]. E2B bills by the second, at 0.000028 dollars per second for 2 vCPUs and 0.000018 dollars per second for 4 GiB of memory [@e2b2026pricing]. All 2,280 trials of the coding project run one after another take 423.5 hours (simulated data). At 2 vCPUs and 4 GiB per sandbox, this is about 100 dollars on Modal and about 70 dollars on E2B. The model calls of the same run came to about 3,530 dollars above. For projects that use a model, sandboxes are only a small fraction of the cost.

The choice therefore mostly depends on four things other than price.

- **Isolation and network.** Which kind of isolation does the service provide, and can it admit only some domains? Can it be online in the preparation stage and go offline once the agent starts? Docker's Cloud Sandboxes offer such a policy [@docker2026harbor].
- **Concurrency and duration.** The service may cap the number of sandboxes running at once and the length of a session. As of December 13, 2026, E2B's Hobby tier, which has no monthly fee, allows sessions of at most 1 hour and at most 10 sandboxes at once. The Pro tier at 150 dollars per month allows 24 hours and 100 [@e2b2026pricing]. A trial of the long-running business project, at about 4.3 hours, does not fit into one session of the Hobby tier. Either change tiers or run it in segments with checkpoints. Concurrency is usually blocked first by the model's limits, so enough sandboxes to match is all that is needed.
- **Whether the data may leave your own machines.** The code repository under test, user data, or confidential tasks may not be allowed outside at all.
- **How billing works.** When actual usage is billed, requesting fewer resources is cheaper. This conflicts with the requirement in [@sec-environments-limits] that the guaranteed allocation be set by the deployment, so set the request by the specification and not by the bill. Modal's own statistics also show the gap between the two ways of billing. In a sample of 39,220 sandboxes over 31 hours, reserving capacity for each sandbox's peak would take 14.3 times the CPU time and 4.4 times the memory time actually used [@modal2026pricing].

GPUs are another matter. The experiments of the open-ended research project and the simulation of the robot project need GPUs, and here the cost of compute may exceed that of model calls. On Modal, an L4 costs 0.000206 dollars per second and an H100 0.001192 dollars per second [@modal2026pricing]. The 690 simulation trials of the robot project take about 26 hours in all, about 19 dollars on an L4 and about 112 dollars on an H100 (simulated data). But the simulator has requirements for the graphics card (previous section), and the cheap card in the cloud will not necessarily run it.

A practical starting point is to get a small design running first with the framework's own executor and containers on the local machine. When the scale outgrows the local machine, change to a cluster or to cloud sandboxes, and keep the same environment specification. After changing the execution layer, run the reference solutions through the grader again in the new environment. Compare the results before and after on the same set of tasks, just as when changing the kind of isolation.

## Execution settings for the five projects {#sec-execution-projects}

@tbl-c22-projects applies the choices of this chapter to the five projects.

::: {.table #tbl-c22-projects title="Execution settings for the five projects"}
| Project | Main points of the execution layer |
|---|---|
| Coding and operations | One container per trial, with dependencies installed from a local mirror inside the sandbox; T0.H1.N2 for the starter version, plus gVisor or a change to microVMs for the full version; guaranteed memory allocation below the hard limit; concurrency computed from the model's token limits; rate limits retried with backoff, a cap on total waiting time, no retry for refusals by the spend limit; the time limit counts only working time |
| Travel booking and customer service | Simulated services in containers, T1.H1.N2; the simulated user, like the agent harness, is outside the sandbox, and its model calls also go through the gateway and count toward the limits and the budget |
| Long-running business | A checkpoint every 30 simulated days for the full version, and every 5 to 7 days for the starter version, which runs only 30 days; save the state of the business, the simulated clock, and the random number state; resumed trials are marked in the record |
| Open-ended research | T0.H2.N1, with the network admitting only the search API and data sources; GPU experiments have checkpoints of their own, and compute is capped by the task's budget |
| Robot | The simulator cluster runs in batches, after verifying whether one seed can be reproduced; real robots have an emergency stop, a person on watch, and resets, with wear recorded, and the trials of the two policies are queued interleaved |
:::

::: {.principle}
**Question**: How can thousands of trials be isolated from one another and still stay within the budget?

**Principle**: Separate infrastructure errors from the agent's failures. Infrastructure errors are fixed and rerun. The agent's failures count as usual, and a trial ended by a limit that also exists in deployment counts as a failure. Reruns are capped, and every attempt is recorded. Every trial has a budget cap whose value is set by the deployment. The whole run has a separate spending guard, and trials are handed out interleaved, so that a comparison is possible wherever the run stops. Concurrency is set by the model provider's limits. Real rate limits are left to the gateway, which retries with backoff under a cap on total waiting time. Refusals by the spend limit are not retried, and the time limit does not count waiting.

**Simplest option**: Use the framework's own executor, with one container per task and no network. Set a token cap and a time limit that counts only working time for every trial. Check the framework's default error classification item by item against the rule of this book and change what disagrees. Retry rate limits with backoff under a cap on total waiting time, and rerun other infrastructure errors at most 2 times.
:::

## Design exercises {#sec-execution-exercises .unnumbered}

::: {.exercise #exr-c22-1 title="Configure the executor: budget caps and failure classes"}
Run the evaluation of the project you chose with the executor of the framework you chose. Configure and record these settings:

- the kind of isolation and the sandbox profile (by the three dimensions T, H, and N);
- the guaranteed allocation and the hard limit of resources;
- the concurrency, and how it was computed from the model's limits;
- the token cap and the time limit per trial, and whether the time limit counts waiting;
- the cap on the number of reruns;
- the spending guard of the whole run.

Check the framework's default treatment of each ending item by item against the rule of this book (the nine in @fig-c22-classify can be used), list what disagrees, and change it. What the framework cannot do, implement yourself, for example having the gateway record how long each trial waited on rate limits, handing out trials interleaved by (task, trial), and keeping one record per attempt.

Do fault injection first: cause errors on purpose and see whether they are handled. Write a fake agent that acts by a script and does not call a model. Produce each of the following faults once on each of 5 tasks, and confirm that every one is classified correctly and handled by the rule: the container is killed for memory in the middle of a trial; the model gateway returns 429; the sandbox fails to build; the evaluation harness crashes in the middle of a trial and recovers; the time limit is reached.

Then run the project's design for real. Record the number of each kind of ending, the number and causes of reruns, and the tokens, cost, and wall-clock time of each trial and of the whole run. By project: coding and operations, travel booking and customer service, and open-ended research run directly. The long-running business project adds checkpoints (the starter version, which runs only 30 simulated days, saves one every 5 to 7 days), interrupts two trials on purpose, resumes them from a checkpoint, and compares the state before and after. The robot project runs in the simulator, and the budget of each trial counts simulated time, not wall-clock time.

An alternative with the companion simulated data: for the project you chose, run `python3 code/stats/reruns.py data/<project> --lang en` (by default only the main design; `--all` adds the supplementary designs). Read off the number of trials to rerun and their cost under the two readings, and the tasks in which interruptions are concentrated. Recompute the success rates under the default classification of the framework you chose (the script gives Harbor's), and write down how they differ from the two readings. The main text already gives most of the results for the coding project; readers who chose it check another system.

Scale and estimate:

- Fault injection: 5 faults × 5 tasks, 1 trial each, 25 trials in all; no model calls, 0 tokens; about half a day to write the fake agent and inject the faults.
- Coding and operations, travel booking and customer service: 20 tasks × 3 trials, 60 trials in all; 100,000 to 1 million tokens per trial, 6 million to 60 million in all; a few minutes to a few dozen minutes per trial, about 20 minutes to 3 hours with 10 workers.
- Long-running business, open-ended research: 5 tasks × 2 trials, 10 trials in all; 1 million to 10 million tokens per trial, 10 million to 100 million in all; one to several hours per trial, about 2 to 10 hours with 5 workers, and for open-ended research the computing time of the experiments in addition.
- Robot: 20 tasks × 3 trials, 60 simulation trials in all; a language model with a skill library uses 600,000 to 30 million tokens in all, and a learned policy uses no tokens; a few minutes per trial, about 3 to 6 hours of GPU time, with the 25 trials of fault injection counted separately.
- The alternative with the companion simulated data: 0 tokens, about 1 hour.

For the details of each project, see [@sec-app-exercises-c22-1] of [@sec-app-exercises].
:::

## Further reading {#sec-execution-reading .unnumbered}

- @aisi2025sandboxguidance: grades sandboxes along the three dimensions of tools, host, and network, with a decision diagram for choosing the level by the risk of the evaluation; includes configuration examples for Docker and Kubernetes.
- @harbor2026errors: how one framework maps each exception type to whether it is rerun, graded, and counted; useful for checking against your own rule.
- @aisi2026inspectai: the chapters of Inspect's documentation on concurrency, errors and limits, and checkpoints, including the warning about rerunning and distribution shift and the definition of the working time limit.
- @anthropic2026ratelimits: how rate limits are enforced, how caching counts, and which errors the ramp limit and the spend limit each return.
- @zhou2025autoeval: how evaluation on real robots can run continuously and unattended, with specific practices for safety boundaries, fault detection, and notifying the person on duty.
